"use client";

import { useId, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Banner } from "@/components/ui/Banner";
import { Field } from "@/components/ui/Field";
import { DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { AiError, SummaryList } from "@/components/ai/SummaryList";
import { useAiCall } from "@/components/ai/useAiCall";
import type { ClassUpdateDraft } from "@/lib/ai/features/class-update";
import { LOCALES, type Locale } from "@/lib/types";

interface DraftResponse {
  data: ClassUpdateDraft;
  provider: string;
  model: string;
  fallback: boolean;
}

/** The draft as the teacher has edited it, with the inputs it was made from. */
interface Shown {
  key: string;
  classId: string;
  response: DraftResponse;
  subject: string;
  body: Record<Locale, string>;
  /** How many families it went to, once it has been sent. */
  sent: number | null;
  /** How many students the class has, once it has been sent. */
  students: number;
}

/**
 * Drafts a class update for families, in the school languages, and sends it to the guardians of one class after the teacher reviews it.
 *
 * The teacher edits all three versions; nothing is sent until the send is
 * confirmed. The draft is tied to the class and the note it was made from, so
 * a late reply is not shown under other inputs. It is placed inside the
 * message composer, so it uses no form of its own.
 */
export function ClassUpdate({ classes }: { classes: { id: string; name: string }[] }) {
  const { t } = useLanguage();
  const uid = useId();
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [notes, setNotes] = useState("");
  const [confirming, setConfirming] = useState(false);
  const draftCall = useAiCall<DraftResponse>();
  const sendCall = useAiCall<{ sent: number; students: number }>();
  const [shown, setShown] = useState<Shown | null>(null);

  const key = `${classId}|${notes}`;
  const result = shown && shown.key === key ? shown : null;
  const className = classes.find((cls) => cls.id === classId)?.name ?? "";
  const busy = draftCall.busy || sendCall.busy;
  const bodyLabel: Record<Locale, string> = {
    en: t("ai.class_update.english"),
    es: t("ai.class_update.spanish"),
    zh: t("ai.class_update.chinese"),
  };
  const ready =
    result !== null &&
    result.subject.trim() !== "" &&
    LOCALES.every((locale) => result.body[locale].trim() !== "");

  async function draft() {
    const response = await draftCall.run("/api/teacher/ai/class-update", { classId, notes });
    if (!response) return;
    setConfirming(false);
    setShown({
      key,
      classId,
      response,
      subject: response.data.subject,
      body: { ...response.data.body },
      sent: null,
      students: 0,
    });
  }

  async function send() {
    if (!result) return;
    const response = await sendCall.run(`/api/teacher/classes/${encodeURIComponent(result.classId)}/update`, {
      subject: result.subject,
      body: result.body,
    });
    if (response) {
      setConfirming(false);
      setShown({ ...result, sent: response.sent, students: response.students });
    }
  }

  function edit(patch: Partial<Pick<Shown, "subject">> & { body?: Record<Locale, string> }) {
    setShown((current) => (current ? { ...current, ...patch } : current));
  }

  return (
    <div className="space-y-3 rounded-md border border-line bg-surface-2 p-3">
      <p className="text-sm font-medium text-ink">{t("ai.class_update.title")}</p>
      <p className="text-sm text-ink-2">{t("ai.class_update.intro")}</p>
      <Field label={t("ai.class_update.class")} htmlFor={`${uid}-class`}>
        <select
          id={`${uid}-class`}
          value={classId}
          onChange={(event) => setClassId(event.target.value)}
          disabled={busy}
          className={inputClasses}
        >
          {classes.map((cls) => (
            <option key={cls.id} value={cls.id}>
              {cls.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t("ai.class_update.notes")} htmlFor={`${uid}-notes`} hint={t("ai.class_update.notesHint")}>
        <textarea
          id={`${uid}-notes`}
          rows={2}
          maxLength={500}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          aria-describedby={`${uid}-notes-hint`}
          disabled={busy}
          className={inputClasses}
        />
      </Field>
      <Button variant="secondary" size="sm" onClick={() => void draft()} disabled={busy || !classId} aria-busy={draftCall.busy}>
        {t("ai.class_update.button")}
      </Button>
      <AiError message={draftCall.error} />

      {result ? (
        <DraftPanel title={t("ai.class_update.title")} note={t("ai.class_update.note")}>
          <ProviderNote provider={result.response.provider} model={result.response.model} fallback={result.response.fallback} />
          <Field label={t("ai.class_update.subject")} htmlFor={`${uid}-subject`}>
            <input
              id={`${uid}-subject`}
              value={result.subject}
              maxLength={200}
              onChange={(event) => edit({ subject: event.target.value })}
              // Enter in this box must not send the message being composed around it.
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault();
              }}
              disabled={result.sent !== null}
              className={inputClasses}
            />
          </Field>
          {LOCALES.map((locale) => (
            <Field key={locale} label={bodyLabel[locale]} htmlFor={`${uid}-body-${locale}`}>
              <textarea
                id={`${uid}-body-${locale}`}
                rows={8}
                maxLength={4000}
                lang={locale}
                value={result.body[locale]}
                onChange={(event) => edit({ body: { ...result.body, [locale]: event.target.value } })}
                disabled={result.sent !== null}
                className={inputClasses}
              />
            </Field>
          ))}
          <SummaryList title={t("ai.classroom.teacherNote")} items={[result.response.data.teacherNote]} />
          <p className="text-sm text-ink-2">{t("ai.class_update.sendNote")}</p>

          {result.sent !== null ? (
            <p role="status" className="text-sm text-good-ink">
              {result.sent === 0
                ? t("ai.class_update.none")
                : result.sent === 1
                  ? t("ai.class_update.sentOne")
                  : t("ai.class_update.sent", { count: result.sent })}
              {result.sent < result.students ? ` ${t("ai.class_update.skipped", { count: result.students - result.sent })}` : ""}
            </p>
          ) : confirming ? (
            <div className="space-y-2">
              <Banner tone="warn" role="note">
                {t("ai.class_update.confirm", { className })}
              </Banner>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => void send()} disabled={sendCall.busy} aria-busy={sendCall.busy}>
                  {t("ai.class_update.sendNow")}
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setConfirming(false)} disabled={sendCall.busy}>
                  {t("common.cancel")}
                </Button>
              </div>
            </div>
          ) : (
            <Button size="sm" onClick={() => setConfirming(true)} disabled={!ready}>
              {t("ai.class_update.send")}
            </Button>
          )}
          <AiError message={sendCall.error} />
          <RateDraft feature="class_update" />
        </DraftPanel>
      ) : null}
    </div>
  );
}
