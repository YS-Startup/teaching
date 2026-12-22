"use client";

import { useId, useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field, describedBy } from "@/components/ui/Field";
import { AiError, SummaryList } from "@/components/ai/SummaryList";
import { CopyDraftButton, DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { useAiCall } from "@/components/ai/useAiCall";
import type { ComposerDraft } from "@/components/messages/MessagesView";
import type { ReplyDraft as Reply } from "@/lib/ai/features/reply-draft";
import type { Locale, Role } from "@/lib/types";

/** What the route returns: the draft, the address it is for, and which provider wrote it. */
interface ReplyResult {
  data: Reply;
  recipientId: string;
  studentId: string | null;
  locale: Locale;
  provider: string;
  model: string;
  fallback: boolean;
}

/** The draft with the message and the notes it was made from, so a late reply is not shown under others. */
interface ShownReply {
  messageId: string;
  notes: string;
  result: ReplyResult;
}

/**
 * Drafts a reply to a message a teacher received, from the teacher's rough
 * notes. onUse fills the composer, addressed to the sender about the same
 * student. Nothing is sent from here.
 */
export function ReplyDraft({
  messageId,
  senderName,
  senderRole,
  subject,
  studentId,
  onUse,
}: {
  messageId: string;
  senderName: string;
  senderRole: Role;
  subject: string;
  studentId: string | null;
  onUse: (draft: ComposerDraft) => void;
}) {
  const { t } = useLanguage();
  const notesId = useId();
  const [notes, setNotes] = useState("");
  const { busy, error, run } = useAiCall<ReplyResult>();
  const [shown, setShown] = useState<ShownReply | null>(null);
  const [used, setUsed] = useState(false);
  const result = shown && shown.messageId === messageId && shown.notes === notes ? shown.result : null;
  const hint = t("ai.reply_draft.notesHint");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const body = await run(`/api/messages/${encodeURIComponent(messageId)}/reply-draft`, { notes });
    if (body) {
      setShown({ messageId, notes, result: body });
      setUsed(false);
    }
  }

  function use() {
    if (!result) return;
    onUse({
      recipientId: result.recipientId,
      studentId: result.studentId ?? studentId,
      recipientName: senderName,
      recipientRole: senderRole,
      subject: result.data.subject,
      body: result.data.body,
      locale: result.locale,
    });
    setUsed(true);
  }

  return (
    <form onSubmit={submit} className="mt-3 space-y-3 rounded-md border border-line bg-surface-2 p-3">
      <div>
        <p className="text-sm font-medium text-ink">{t("ai.reply_draft.title")}</p>
        <p className="mt-1 text-sm text-ink-2">{t("ai.reply_draft.intro")}</p>
        <p className="mt-1 text-sm text-ink-2">
          {senderName}
          {subject ? ` · ${subject}` : ""}
        </p>
      </div>

      <Field label={t("ai.reply_draft.notes")} htmlFor={notesId} hint={hint} required>
        <textarea
          id={notesId}
          rows={3}
          maxLength={1500}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          disabled={busy}
          className={inputClasses}
          aria-describedby={describedBy(notesId, hint)}
          required
        />
      </Field>

      <Button type="submit" variant="secondary" size="sm" disabled={busy || notes.trim().length < 10} aria-busy={busy}>
        {t("ai.reply_draft.button")}
      </Button>
      <AiError message={error} />

      {result ? (
        <DraftPanel title={t("ai.reply_draft.title")} note={t("ai.reply_draft.note")}>
          <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
          <div>
            <h3 className="text-sm font-medium text-ink">{t("ai.reply_draft.subject")}</h3>
            <p className="mt-1 text-sm text-ink" lang={result.locale}>
              {result.data.subject}
            </p>
          </div>
          <div>
            <h3 className="text-sm font-medium text-ink">{t("ai.reply_draft.body")}</h3>
            <p className="mt-1 whitespace-pre-wrap text-sm text-ink" lang={result.locale}>
              {result.data.body}
            </p>
          </div>
          <SummaryList title={t("ai.reply_draft.changes")} items={result.data.changes} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={use}>
              {t("ai.reply_draft.use")}
            </Button>
            <CopyDraftButton text={`${result.data.subject}\n\n${result.data.body}`} />
          </div>
          {used ? (
            <p role="status" className="text-sm text-good-ink">
              {t("ai.reply_draft.used")}
            </p>
          ) : null}
          <RateDraft feature="reply_draft" />
        </DraftPanel>
      ) : null}
    </form>
  );
}
