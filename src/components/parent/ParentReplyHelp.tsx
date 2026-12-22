"use client";

import { useEffect, useId, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field, describedBy } from "@/components/ui/Field";
import { AiError, SummaryList } from "@/components/ai/SummaryList";
import { CopyDraftButton, DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { useAiCall } from "@/components/ai/useAiCall";
import type { ComposerDraft } from "@/components/messages/MessagesView";
import type { Contact } from "@/lib/services/messages";
import type { ParentReplyHelp as Reply } from "@/lib/ai/features/parent-reply-help";
import { LOCALE_NAMES, type Locale } from "@/lib/types";

/** What the route returns: the draft, who it is addressed to, and which provider wrote it. */
interface ReplyResult {
  data: Reply;
  recipientId: string;
  studentId: string | null;
  locale: Locale;
  provider: string;
  model: string;
  fallback: boolean;
}

/** The draft with the recipient and the notes it was made from, so a late reply is not shown under others. */
interface ShownReply {
  key: string;
  notes: string;
  result: ReplyResult;
}

/**
 * Turns a parent's rough notes into a clear reply in the language the teacher
 * or leader reads. "Use this reply" fills the composer through `onUse`;
 * nothing is sent from here.
 */
export function ParentReplyHelp({
  recipientLocale,
  onUse,
  recipientId,
  studentId,
}: {
  recipientLocale: Locale;
  onUse: (draft: ComposerDraft) => void;
  /** Given by the composer when it knows who is selected; otherwise the parent picks here. */
  recipientId?: string;
  studentId?: string | null;
}) {
  const { t } = useLanguage();
  const notesId = useId();
  const toId = useId();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [choice, setChoice] = useState("");
  const { busy, error, run } = useAiCall<ReplyResult>();
  const [shown, setShown] = useState<ShownReply | null>(null);
  const [used, setUsed] = useState(false);

  // Without a recipient from the composer, the parent chooses who the reply is
  // for from the people they may message, so the draft is never addressed to
  // someone they did not pick.
  useEffect(() => {
    if (recipientId) return;
    let cancelled = false;
    void fetch("/api/messages")
      .then((response) => (response.ok ? (response.json() as Promise<{ contacts?: Contact[] }>) : null))
      .then((body) => {
        if (!cancelled && body?.contacts) setContacts(body.contacts);
      })
      .catch(() => null);
    return () => {
      cancelled = true;
    };
  }, [recipientId]);

  useEffect(() => {
    if (recipientId || choice !== "" || contacts.length === 0) return;
    const preferred = contacts.find((contact) => contact.locale === recipientLocale) ?? contacts[0];
    setChoice(`${preferred.id}|${preferred.studentId ?? ""}`);
  }, [choice, contacts, recipientId, recipientLocale]);

  const selected = contacts.find((contact) => `${contact.id}|${contact.studentId ?? ""}` === choice);
  const to = recipientId ?? selected?.id ?? "";
  const about = recipientId ? (studentId ?? null) : (selected?.studentId ?? null);
  const language = recipientId ? recipientLocale : (selected?.locale ?? recipientLocale);
  const key = `${to}|${about ?? ""}`;
  const result = shown && shown.key === key && shown.notes === notes ? shown.result : null;
  const hint = t("ai.parent_reply_help.notesHint", { language: LOCALE_NAMES[language] });

  async function submit() {
    if (!to) return;
    const body = await run("/api/messages/ai/reply-help", { recipientId: to, studentId: about, notes });
    if (body) {
      setShown({ key, notes, result: body });
      setUsed(false);
    }
  }

  function use() {
    if (!result) return;
    onUse({
      recipientId: result.recipientId,
      studentId: result.studentId,
      subject: result.data.subject,
      body: result.data.body,
      locale: result.locale,
    });
    setUsed(true);
  }

  return (
    <div className="w-full basis-full">
      <Button variant="secondary" size="sm" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        {t("ai.parent_reply_help.title")}
      </Button>

      {open ? (
        // A panel, not a form: this sits inside the composer's own form, and a form inside a form is not valid.
        <div className="mt-2 space-y-3 rounded-md border border-line bg-surface-2 p-3">
          <p className="text-sm text-ink-2">{t("ai.parent_reply_help.intro")}</p>

          {recipientId ? null : (
            <Field label={t("ai.parent_reply_help.to")} htmlFor={toId} required>
              <select
                id={toId}
                value={choice}
                onChange={(event) => setChoice(event.target.value)}
                disabled={busy || contacts.length === 0}
                className={inputClasses}
              >
                {contacts.map((contact) => (
                  <option key={`${contact.id}|${contact.studentId ?? ""}`} value={`${contact.id}|${contact.studentId ?? ""}`}>
                    {contact.name}
                    {contact.studentName ? ` · ${contact.studentName}` : ""}
                  </option>
                ))}
              </select>
            </Field>
          )}

          <Field label={t("ai.parent_reply_help.notes")} htmlFor={notesId} hint={hint} required>
            <textarea
              id={notesId}
              rows={3}
              maxLength={2000}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              disabled={busy}
              className={inputClasses}
              aria-describedby={describedBy(notesId, hint)}
            />
          </Field>

          <Button onClick={() => void submit()} variant="secondary" size="sm" disabled={busy || !to || notes.trim().length < 5} aria-busy={busy}>
            {t("ai.parent_reply_help.button")}
          </Button>
          <AiError message={error} />

          {result ? (
            <DraftPanel
              title={t("ai.parent_reply_help.title")}
              note={t("ai.parent_reply_help.note", { language: LOCALE_NAMES[result.locale] })}
            >
              <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
              <div>
                <h3 className="text-sm font-medium text-ink">{t("ai.parent_reply_help.subject")}</h3>
                <p className="mt-1 text-sm text-ink" lang={result.locale}>
                  {result.data.subject}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-medium text-ink">{t("ai.parent_reply_help.body")}</h3>
                <p className="mt-1 whitespace-pre-wrap text-sm text-ink" lang={result.locale}>
                  {result.data.body}
                </p>
              </div>
              <SummaryList title={t("ai.parent_reply_help.changes")} items={result.data.changes} />
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={use}>
                  {t("ai.parent_reply_help.use")}
                </Button>
                <CopyDraftButton text={`${result.data.subject}\n\n${result.data.body}`} />
              </div>
              {used ? (
                <p role="status" className="text-sm text-good-ink">
                  {t("ai.parent_reply_help.used")}
                </p>
              ) : null}
              <RateDraft feature="parent_reply_help" />
            </DraftPanel>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
