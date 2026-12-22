"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { TeacherReplyDraft } from "@/components/ai/TeacherReplyDraft";

/**
 * The teacher side of a live session: send a message to the student, or give
 * more time with a reason that is recorded. Two separate forms, side by side
 * in the page.
 */
export function TeacherJoin({ sessionId }: { sessionId: string }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [minutes, setMinutes] = useState(10);
  const [reason, setReason] = useState("");
  const [extendError, setExtendError] = useState<string | null>(null);

  async function post(url: string, payload: unknown): Promise<string | null> {
    setBusy(true);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
        return body?.error?.message ?? t("error.generic");
      }
      return null;
    } catch {
      return t("error.generic");
    } finally {
      setBusy(false);
    }
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    setError(null);
    const failure = await post(`/api/tutor/sessions/${sessionId}/messages`, { content: text });
    if (failure) {
      setError(failure);
      return;
    }
    setText("");
    router.refresh();
  }

  async function extend(event: FormEvent) {
    event.preventDefault();
    if (!reason.trim()) return;
    setExtendError(null);
    const failure = await post(`/api/tutor/sessions/${sessionId}/extend`, { minutes, reason });
    if (failure) {
      setExtendError(failure);
      return;
    }
    setReason("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={send} className="space-y-3">
        <Field label={t("tutor.teacherMessage")} htmlFor="teacher-message">
          <textarea
            id="teacher-message"
            rows={3}
            value={text}
            onChange={(event) => setText(event.target.value)}
            className={inputClasses}
          />
        </Field>
        {/* The draft fills the box above; the teacher still presses send. */}
        <div className="border-t border-line pt-3">
          <TeacherReplyDraft sessionId={sessionId} onUse={setText} />
        </div>
        <Button type="submit" disabled={busy || !text.trim()}>
          {t("common.send")}
        </Button>
        {error ? (
          <p role="alert" className="text-sm text-[#b42318]">
            {error}
          </p>
        ) : null}
      </form>

      <form onSubmit={extend} className="space-y-3 border-t border-line pt-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("tutor.extendMinutes")} htmlFor="extend-minutes">
            <input
              id="extend-minutes"
              type="number"
              min={1}
              max={30}
              value={minutes}
              onChange={(event) => setMinutes(Number(event.target.value))}
              className={inputClasses}
            />
          </Field>
          <Field label={t("tutor.extendReason")} htmlFor="extend-reason" required>
            <input
              id="extend-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className={inputClasses}
              required
            />
          </Field>
        </div>
        <Button type="submit" variant="secondary" disabled={busy || !reason.trim()}>
          {t("tutor.extend")}
        </Button>
        {extendError ? (
          <p role="alert" className="text-sm text-[#b42318]">
            {extendError}
          </p>
        ) : null}
      </form>
    </div>
  );
}
