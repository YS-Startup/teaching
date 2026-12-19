"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Banner } from "@/components/ui/Banner";
import type { Question } from "@/lib/types";

/** Answer the questions and turn the work in once. */
export function AssignmentForm({
  assignmentId,
  questions,
}: {
  assignmentId: string;
  questions: Question[];
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/student/assignments/${assignmentId}/submit`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ answers }),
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
        </fieldset>
      ))}
      {error ? <Banner tone="critical" role="alert">{error}</Banner> : null}
      <Button type="submit" disabled={busy} aria-busy={busy}>
        {t("student.turnIn")}
      </Button>
    </form>
  );
}
