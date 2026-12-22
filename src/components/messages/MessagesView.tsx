"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { AiLabel, Card, CardHeader, EmptyState } from "@/components/ui/Card";
import { Banner } from "@/components/ui/Banner";
import { dateTime } from "@/lib/format";
import { LOCALE_NAMES, LOCALES, type Locale, type Role } from "@/lib/types";
import { ExplainButton } from "@/components/parent/ExplainButton";
import { ReplyDraft } from "@/components/ai/ReplyDraft";
import { GoodNews } from "@/components/ai/GoodNews";
import { ClassUpdate } from "@/components/ai/ClassUpdate";
import { ParentReplyHelp } from "@/components/parent/ParentReplyHelp";
import { ThreadSummary } from "@/components/parent/ThreadSummary";
import type { Contact, MessageView } from "@/lib/services/messages";
import type { CheckInFact } from "@/lib/ai/feature-tools";
import type { DictKey } from "@/lib/i18n/translate";

interface Viewer {
  id: string;
  role: Role;
  locale: Locale;
}

/** A draft that fills the composer. The sender reads and edits it before sending. */
export interface ComposerDraft {
  /** Set to write to someone other than the person already chosen. */
  recipientId?: string;
  studentId?: string | null;
  /** The recipient's name and role, for a person who is not in the composer's own list. */
  recipientName?: string;
  recipientRole?: Role;
  subject: string;
  body: string;
  /** The language the draft is written in, when it is not the sender's own. */
  locale: Locale | null;
}

function MessageCard({
  message,
  viewer,
  onTranslated,
  onReply,
}: {
  message: MessageView;
  viewer: Viewer;
  onTranslated: (id: string, text: string, locale: Locale) => void;
  onReply: (draft: ComposerDraft) => void;
}) {
  const { t } = useLanguage();
  const isRecipient = message.recipientId === viewer.id;
  const hasTranslation = Boolean(message.translatedBody) && message.targetLocale !== null;
  // A family reading in its own language sees the translation first.
  const preferTranslation =
    hasTranslation && isRecipient && message.targetLocale === viewer.locale && message.sourceLocale !== viewer.locale;
  const [showTranslation, setShowTranslation] = useState(preferTranslation);
  const showTranslated = hasTranslation && showTranslation;
  const primary = showTranslated ? message.translatedBody : message.body;
  const [translateBusy, setTranslateBusy] = useState(false);
  const [translateNote, setTranslateNote] = useState<string | null>(null);
  // A message the reader received, in another language, with no translation in the reader's own.
  const canTranslate =
    isRecipient && message.sourceLocale !== viewer.locale && message.targetLocale !== viewer.locale;

  /** Ask for a translation into the reader's language. The original is kept. */
  async function translate() {
    setTranslateBusy(true);
    setTranslateNote(null);
    try {
      const response = await fetch(`/api/messages/${message.id}/translate`, { method: "POST" });
      const payload = (await response.json().catch(() => null)) as
        | { data?: { text: string; targetLocale: Locale; available: boolean }; error?: { message?: string } }
        | null;
      if (!response.ok || !payload?.data) {
        setTranslateNote(payload?.error?.message ?? t("error.generic"));
        return;
      }
      if (!payload.data.available) {
        setTranslateNote(t("ai.translationUnavailable"));
        return;
      }
      onTranslated(message.id, payload.data.text, payload.data.targetLocale);
      setShowTranslation(true);
    } catch {
      setTranslateNote(t("error.generic"));
    } finally {
      setTranslateBusy(false);
    }
  }

  return (
    <li className="rounded-lg border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-ink">
          {message.isOwn ? `${t("common.signedInAs")} → ${message.recipientName}` : `${message.senderName} → ${message.recipientName}`}
        </p>
        <p className="text-xs text-ink-2">{dateTime(message.createdAt)}</p>
      </div>
      <p className="text-sm text-ink-2">
        {message.studentName ? `${message.studentName} · ` : ""}
        {message.subject}
      </p>
      {/* "AI draft" says the sender wrote the message with AI. A translation the reader asked for does not change that. */}
      {message.aiAssisted ? (
        <p className="mt-1">
          <AiLabel>{t("common.aiDraft")}</AiLabel>
        </p>
      ) : null}
      <p className="mt-2 whitespace-pre-wrap text-ink" lang={showTranslated ? message.targetLocale ?? undefined : message.sourceLocale}>
        {primary}
      </p>
      {hasTranslation ? (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {showTranslated ? (
            message.aiAssisted || message.readerTranslated ? (
              <AiLabel>{t("common.machineTranslation")}</AiLabel>
            ) : (
              // The school's own wording in the family's language, not a machine translation.
              <span className="inline-flex items-center rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium text-ink-2">
                {t("common.schoolTranslation")}
              </span>
            )
          ) : null}
          <button
            type="button"
            onClick={() => setShowTranslation((value) => !value)}
            className="min-h-9 rounded-md px-1 text-sm text-brand underline underline-offset-2"
          >
            {showTranslated ? t("common.showOriginal") : t("common.showTranslation")}
          </button>
        </div>
      ) : null}
      {canTranslate ? (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => void translate()}
            disabled={translateBusy}
            className="min-h-9 rounded-md px-1 text-sm text-brand underline underline-offset-2"
          >
            {t("ai.translateMessage")}
          </button>
        </div>
      ) : null}
      {translateNote ? (
        <p role="status" className="mt-2 text-sm text-ink-2">
          {translateNote}
        </p>
      ) : null}
      {isRecipient && !message.readAt ? (
        <p className="mt-2 text-xs font-medium text-brand-strong">{t("messages.unread")}</p>
      ) : null}
      {viewer.role === "parent" && isRecipient ? <ExplainButton text={message.body} /> : null}
      {viewer.role === "teacher" && isRecipient ? (
        <ReplyDraft
          messageId={message.id}
          senderName={message.senderName}
          senderRole={message.senderRole}
          subject={message.subject}
          studentId={message.studentId}
          onUse={onReply}
        />
      ) : null}
    </li>
  );
}

/** Two-way messages with the school, with AI help for clarity and translation. */
export function MessagesView({
  initialMessages,
  contacts,
  viewer,
  classes = [],
}: {
  initialMessages: MessageView[];
  contacts: Contact[];
  viewer: Viewer;
  /** A teacher's own classes, for a class update. */
  classes?: { id: string; name: string }[];
}) {
  const { t } = useLanguage();
  const [messages, setMessages] = useState(initialMessages);
  const [recipient, setRecipient] = useState(() =>
    contacts[0] ? `${contacts[0].id}|${contacts[0].studentId ?? ""}` : "",
  );
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [translation, setTranslation] = useState<{ text: string; locale: Locale } | null>(null);
  const [changes, setChanges] = useState<string[]>([]);
  const [targetLocale, setTargetLocale] = useState<Locale>(viewer.locale === "en" ? "es" : viewer.locale);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [facts, setFacts] = useState<CheckInFact[]>([]);
  const [draftLocale, setDraftLocale] = useState<Locale | null>(null);
  // True once a draft made with AI is in the composer, so the sent message says so.
  const [assisted, setAssisted] = useState(false);
  // The recipient a draft was made for. A draft made for one family is never sent to another.
  const [draftFor, setDraftFor] = useState<string | null>(null);
  // A recipient the composer's own list does not hold, such as a leader a teacher is replying to.
  const [extraRecipient, setExtraRecipient] = useState<{ key: string; label: string } | null>(null);

  /** Put a draft in the composer. Nothing is sent until the sender presses send. */
  function fillComposer(draft: ComposerDraft) {
    let key = recipient;
    if (draft.recipientId) {
      key = `${draft.recipientId}|${draft.studentId ?? ""}`;
      setRecipient(key);
      const known = contacts.some((contact) => `${contact.id}|${contact.studentId ?? ""}` === key);
      setExtraRecipient(
        !known && draft.recipientName
          ? { key, label: `${draft.recipientName} (${t(`role.${draft.recipientRole ?? "leader"}` as DictKey)})` }
          : null,
      );
    }
    setDraftFor(key);
    setSubject(draft.subject);
    setBody(draft.body);
    setDraftLocale(draft.locale);
    setAssisted(true);
    setFacts([]);
    setChanges([]);
    setTranslation(null);
    setStatus(null);
    setError(null);
  }

  /** One fact of a check-in draft, in the reader's language. */
  function describeFact(fact: CheckInFact): string {
    switch (fact.kind) {
      case "absent_days":
        return t("ai.fact.absent", { count: fact.days });
      case "late_days":
        return t("ai.fact.late", { count: fact.days });
      case "missing_work":
        return t("ai.fact.missing", { titles: fact.titles.join(", ") });
      case "due_soon":
        return t("ai.fact.due", { count: fact.count });
      case "tutor_minutes":
        return t("ai.fact.tutor", { count: fact.minutes });
      default:
        return t("ai.fact.onTrack");
    }
  }

  const selectedContact = contacts.find(
    (contact) => `${contact.id}|${contact.studentId ?? ""}` === recipient,
  );
  // A teacher can draft a check-in about a student they teach, in the family's language.
  const canCheckIn = viewer.role === "teacher" && Boolean(selectedContact?.studentId);

  function applyTranslation(id: string, text: string, locale: Locale) {
    setMessages((current) =>
      current.map((message) =>
        message.id === id ? { ...message, translatedBody: text, targetLocale: locale, readerTranslated: true } : message,
      ),
    );
  }

  // Opening the inbox marks unread messages as read.
  useEffect(() => {
    const unread = initialMessages.filter((message) => message.recipientId === viewer.id && !message.readAt);
    if (unread.length === 0) return;
    void Promise.all(
      unread.map((message) => fetch(`/api/messages/${message.id}/read`, { method: "POST" }).catch(() => null)),
    ).then(() => {
      setMessages((current) =>
        current.map((message) => (message.recipientId === viewer.id ? { ...message, readAt: message.readAt ?? new Date().toISOString() } : message)),
      );
    });
  }, [initialMessages, viewer.id]);

  async function callAi(action: "improve" | "translate") {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const response = await fetch("/api/messages/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, text: body, targetLocale }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { data?: { text: string; changes?: string[]; available?: boolean }; error?: { message?: string } }
        | null;
      if (!response.ok || !payload?.data) {
        setError(payload?.error?.message ?? t("error.generic"));
        return;
      }
      if (action === "improve") {
        setBody(payload.data.text);
        setChanges(payload.data.changes ?? []);
        setTranslation(null);
      } else if (payload.data.available) {
        setTranslation({ text: payload.data.text, locale: targetLocale });
      } else {
        setStatus(t("messages.translationUnavailable"));
      }
    } catch {
      setError(t("error.generic"));
    } finally {
      setBusy(false);
    }
  }

  /** Fill the message with a draft built from the student's attendance and work record. */
  async function draftCheckIn() {
    if (!selectedContact?.studentId) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const response = await fetch("/api/teacher/ai/check-in", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ studentId: selectedContact.studentId, recipientId: selectedContact.id }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { data?: { subject: string; body: string }; facts?: CheckInFact[]; error?: { message?: string } }
        | null;
      if (!response.ok || !payload?.data) {
        setError(payload?.error?.message ?? t("error.generic"));
        return;
      }
      setSubject(payload.data.subject);
      setBody(payload.data.body);
      setFacts(payload.facts ?? []);
      setDraftLocale(selectedContact.locale);
      setDraftFor(recipient);
      setAssisted(true);
      setChanges([]);
      setTranslation(null);
    } catch {
      setError(t("error.generic"));
    } finally {
      setBusy(false);
    }
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!recipient || !body.trim()) return;
    const [recipientId, studentId] = recipient.split("|");
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          recipientId,
          studentId: studentId || null,
          subject,
          body,
          translatedBody: translation?.text ?? null,
          targetLocale: translation?.locale ?? null,
          // A check-in is written in the family's language, and it is an AI draft until the teacher sends it.
          bodyLocale: draftLocale,
          aiAssisted: assisted || changes.length > 0 || Boolean(translation) || facts.length > 0,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!response.ok) {
        setError(payload?.error?.message ?? t("error.generic"));
        return;
      }
      const refreshed = await fetch("/api/messages");
      if (refreshed.ok) {
        const data = (await refreshed.json()) as { messages: MessageView[] };
        setMessages(data.messages);
      }
      setSubject("");
      setBody("");
      setTranslation(null);
      setChanges([]);
      setFacts([]);
      setDraftLocale(null);
      setAssisted(false);
      setDraftFor(null);
      setExtraRecipient(null);
      setStatus(t("messages.sent"));
    } catch {
      setError(t("error.generic"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <section aria-labelledby="inbox-heading" className="lg:col-span-3">
        <h2 id="inbox-heading" className="mb-3 text-lg font-semibold text-ink">
          {t("nav.messages")}
        </h2>
        {viewer.role === "parent" ? <ThreadSummary /> : null}
        {messages.length === 0 ? (
          <EmptyState title={t("common.noItems")} />
        ) : (
          <ul className="space-y-3">
            {messages.map((message) => (
              <MessageCard
                key={message.id}
                message={message}
                viewer={viewer}
                onTranslated={applyTranslation}
                onReply={fillComposer}
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="compose-heading" className="lg:col-span-2">
        <Card>
          <CardHeader title={<span id="compose-heading">{t("messages.compose")}</span>} />
          <form onSubmit={send} className="space-y-4">
            <Field label={t("messages.to")} htmlFor="recipient" required>
              <select
                id="recipient"
                value={recipient}
                onChange={(event) => {
                  const next = event.target.value;
                  setRecipient(next);
                  // A draft was written from the previous family's record or for the previous
                  // recipient: it must not be sent to this one, so it is cleared with its facts and language.
                  if (facts.length > 0 || (draftFor !== null && draftFor !== next)) {
                    setSubject("");
                    setBody("");
                    setTranslation(null);
                    setChanges([]);
                  }
                  setFacts([]);
                  setDraftLocale(null);
                  setAssisted(false);
                  setDraftFor(null);
                  setExtraRecipient(null);
                }}
                disabled={busy}
                className={inputClasses}
              >
                {extraRecipient ? <option value={extraRecipient.key}>{extraRecipient.label}</option> : null}
                {contacts.map((contact) => (
                  <option key={`${contact.id}|${contact.studentId ?? ""}`} value={`${contact.id}|${contact.studentId ?? ""}`}>
                    {contact.name} ({t(`role.${contact.role}` as DictKey)})
                    {contact.studentName ? ` · ${contact.studentName}` : ""}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("messages.subject")} htmlFor="subject">
              <input id="subject" value={subject} onChange={(event) => setSubject(event.target.value)} className={inputClasses} />
            </Field>
            <Field label={t("messages.body")} htmlFor="body" required>
              <textarea
                id="body"
                rows={5}
                value={body}
                lang={draftLocale ?? undefined}
                onChange={(event) => setBody(event.target.value)}
                className={inputClasses}
                required
              />
            </Field>

            <div className="flex flex-wrap items-end gap-2">
              {viewer.role === "teacher" ? (
                <Button variant="secondary" size="sm" onClick={() => void draftCheckIn()} disabled={busy || !canCheckIn}>
                  {t("ai.checkIn")}
                </Button>
              ) : null}
              {viewer.role === "teacher" && selectedContact?.studentId ? (
                <GoodNews
                  studentId={selectedContact.studentId}
                  recipientId={selectedContact.id}
                  onUse={fillComposer}
                />
              ) : null}
              {viewer.role === "parent" && selectedContact ? (
                <ParentReplyHelp
                  recipientLocale={selectedContact.locale}
                  recipientId={selectedContact.id}
                  studentId={selectedContact.studentId}
                  onUse={fillComposer}
                />
              ) : null}
              <Button variant="secondary" size="sm" onClick={() => callAi("improve")} disabled={busy || !body.trim()}>
                {t("messages.improve")}
              </Button>
              <div className="flex items-end gap-2">
                <Field label={t("common.language")} htmlFor="translate-to">
                  <select
                    id="translate-to"
                    value={targetLocale}
                    onChange={(event) => setTargetLocale(event.target.value as Locale)}
                    className="min-h-9 rounded-md border border-line bg-surface px-2 text-sm"
                  >
                    {LOCALES.map((code) => (
                      <option key={code} value={code}>
                        {LOCALE_NAMES[code]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Button variant="secondary" size="sm" onClick={() => callAi("translate")} disabled={busy || !body.trim()}>
                  {t("feature.translate")}
                </Button>
              </div>
            </div>

            {changes.length > 0 ? (
              <div className="rounded-md bg-surface-2 p-3 text-sm">
                <p className="font-medium text-ink">
                  <AiLabel>{t("common.aiDraft")}</AiLabel>
                </p>
                <ul className="mt-1 list-disc pl-5 text-ink-2">
                  {changes.map((change) => (
                    <li key={change}>{change}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {facts.length > 0 ? (
              <div className="rounded-md bg-surface-2 p-3 text-sm">
                <p className="font-medium text-ink">
                  <AiLabel>{t("common.aiDraft")}</AiLabel> {t("ai.checkInTitle")}
                </p>
                <p className="mt-1 text-ink-2">{t("ai.checkInNote")}</p>
                <p className="mt-2 font-medium text-ink">{t("ai.checkInFacts")}</p>
                <ul className="mt-1 list-disc pl-5 text-ink-2">
                  {facts.map((fact) => (
                    <li key={fact.kind}>{describeFact(fact)}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {translation ? (
              <div className="rounded-md bg-surface-2 p-3 text-sm">
                <p className="font-medium text-ink">
                  <AiLabel>{t("common.machineTranslation")}</AiLabel> {LOCALE_NAMES[translation.locale]}
                </p>
                <p className="mt-1 text-ink" lang={translation.locale}>
                  {translation.text}
                </p>
                <button
                  type="button"
                  onClick={() => setTranslation(null)}
                  className="mt-1 min-h-9 rounded-md px-1 text-brand underline underline-offset-2"
                >
                  {t("common.close")}
                </button>
              </div>
            ) : null}

            {viewer.role === "teacher" && classes.length > 0 ? <ClassUpdate classes={classes} /> : null}

            <Button type="submit" disabled={busy || !body.trim() || !recipient}>
              {t("common.send")}
            </Button>
            {status ? (
              <p role="status" className="text-sm text-good-ink">
                {status}
              </p>
            ) : null}
            {error ? (
              <Banner tone="critical" role="alert">
                {error}
              </Banner>
            ) : null}
          </form>
        </Card>
      </section>
    </div>
  );
}
