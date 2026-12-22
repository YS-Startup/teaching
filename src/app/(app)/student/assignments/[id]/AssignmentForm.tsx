"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Banner } from "@/components/ui/Banner";
import { Field, describedBy } from "@/components/ui/Field";
import { AI_USE_NOTE_MAX, type Question } from "@/lib/types";
import { StuckStarter } from "@/components/student/StuckStarter";

/** Answer the questions and turn the work in once. */
export function AssignmentForm({
  assignmentId,
  questions,
  coaching = 0,
}: {
  assignmentId: string;
  questions: Question[];
  /** How far coaching may go on this work: 0 off, 1 a guiding question, 2 a question and its hint. */
  coaching?: number;
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [aiUseNote, setAiUseNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    // The same rule the server applies: at most 500 characters once trimmed, counted in code points.
    if ([...aiUseNote.trim()].length > AI_USE_NOTE_MAX) {
      setNoteError(t("aiUse.tooLong", { count: AI_USE_NOTE_MAX }));
      return;
    }
    setNoteError(null);
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/student/assignments/${assignmentId}/submit`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ answers, aiUseNote }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
        setError(body?.error?.message ?? t("error.generic"));
        setBusy(false);
        return;
      }
      router.refresh();
    } catch {
      setError(t("error.generic"));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {questions.map((question, index) => (
        <fieldset key={question.id} className="rounded-lg border border-line bg-surface p-4">
          <legend className="px-1 font-medium text-ink">
            {index + 1}. {question.prompt}{" "}
            <span className="text-sm font-normal text-ink-2">
              ({question.points === 1 ? t("common.point") : t("common.points", { count: question.points })})
            </span>
          </legend>
          {question.type === "multiple_choice" && question.options ? (
            <div className="mt-3 space-y-1">
              {question.options.map((option, optionIndex) => (
                <label key={option} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md px-2 py-2 hover:bg-surface-2">
                  <input
                    type="radio"
                    name={question.id}
                    value={optionIndex}
                    checked={answers[question.id] === String(optionIndex)}
                    onChange={() => setAnswers((current) => ({ ...current, [question.id]: String(optionIndex) }))}
                    className="mt-1 h-4 w-4 shrink-0"
                  />
                  <span className="text-ink">{option}</span>
                </label>
              ))}
            </div>
          ) : (
            <div className="mt-3">
              <label htmlFor={question.id} className="sr-only">
                {t("common.answer")} {index + 1}
              </label>
              <textarea
                id={question.id}
                rows={3}
                value={answers[question.id] ?? ""}
                onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))}
                className={inputClasses}
              />
            </div>
          )}
          {coaching > 0 ? <StuckStarter assignmentId={assignmentId} questionId={question.id} /> : null}
        </fieldset>
      ))}
      <Field
        label={t("aiUse.label")}
        htmlFor="ai-use-note"
        hint={t("aiUse.hint")}
        error={noteError ?? undefined}
      >
        <textarea
          id="ai-use-note"
          rows={3}
          value={aiUseNote}
          onChange={(event) => {
            setAiUseNote(event.target.value);
            setNoteError(null);
          }}
          aria-invalid={noteError ? true : undefined}
          aria-describedby={describedBy("ai-use-note", t("aiUse.hint"), noteError ?? undefined)}
          className={inputClasses}
        />
      </Field>
      {error ? <Banner tone="critical" role="alert">{error}</Banner> : null}
      <Button type="submit" disabled={busy} aria-busy={busy}>
        {t("student.turnIn")}
      </Button>
    </form>
  );
}
