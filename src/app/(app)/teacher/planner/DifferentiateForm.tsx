"use client";

import { useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { AiDraftHeading, AiError, SummaryList } from "@/components/ai/SummaryList";
import { useAiCall } from "@/components/ai/useAiCall";
import type { DifferentiatedText } from "@/lib/ai/feature-tools";

/**
 * Adapt a passage at three levels. The result is shown beside the original
 * and nothing is saved: the teacher copies what they want into their own
 * materials.
 */
export function DifferentiateForm({ classes }: { classes: { id: string; name: string }[] }) {
  const { t } = useLanguage();
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [passage, setPassage] = useState("");
  const { busy, error, run } = useAiCall<{ data: DifferentiatedText }>();
  // The result carries the class and passage it was made for, so a reply that
  // arrives after the teacher has moved on is not shown under something else.
  const [shown, setShown] = useState<{ data: DifferentiatedText; classId: string; passage: string } | null>(null);
  const result = shown && shown.classId === classId && shown.passage === passage ? shown.data : null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const body = await run("/api/teacher/ai/differentiate", { classId, text: passage });
    if (body) setShown({ data: body.data, classId, passage });
  }

  return (
    <section aria-labelledby="differentiate-heading" className="space-y-4 rounded-lg border border-line bg-surface p-4">
      <h2 id="differentiate-heading" className="text-lg font-semibold text-ink">
        {t("ai.differentiate")}
      </h2>
      <p className="text-sm text-ink-2">{t("ai.differentiateIntro")}</p>
      <form onSubmit={submit} className="space-y-4">
        <Field label={t("planner.class")} htmlFor="diff-class" required>
          <select
            id="diff-class"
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
        <Field label={t("ai.passage")} htmlFor="diff-passage" required>
          <textarea
            id="diff-passage"
            rows={6}
            maxLength={6000}
            value={passage}
            onChange={(event) => setPassage(event.target.value)}
            disabled={busy}
            className={inputClasses}
            required
          />
        </Field>
        <Button type="submit" disabled={busy || !classId || passage.trim().length < 20} aria-busy={busy}>
          {t("ai.differentiate")}
        </Button>
        <AiError message={error} />
      </form>

      {result ? (
        <div role="status" className="space-y-4 border-t border-line pt-4">
          <AiDraftHeading title={t("ai.differentiate")} note={t("common.aiGenerated")} />
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="rounded-md border border-line p-3">
              <h3 className="text-sm font-medium text-ink">{t("ai.support")}</h3>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm text-ink">{result.support.text}</p>
              {result.support.glossary.length > 0 ? (
                <>
                  <h4 className="mt-3 text-sm font-medium text-ink">{t("ai.glossary")}</h4>
                  <dl className="mt-1 space-y-1 text-sm">
                    {result.support.glossary.map((entry) => (
                      <div key={entry.term}>
                        <dt className="inline font-medium text-ink">{entry.term}: </dt>
                        <dd className="inline text-ink-2">{entry.meaning}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              ) : null}
            </div>
            <div className="rounded-md border border-line p-3">
              <h3 className="text-sm font-medium text-ink">{t("ai.core")}</h3>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm text-ink">{result.core.text}</p>
            </div>
            <div className="rounded-md border border-line p-3">
              <h3 className="text-sm font-medium text-ink">{t("ai.extension")}</h3>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm text-ink">{result.extension.text}</p>
              {result.extension.questions.length > 0 ? (
                <>
                  <h4 className="mt-3 text-sm font-medium text-ink">{t("ai.extensionQuestions")}</h4>
                  <ol className="mt-1 list-decimal pl-5 text-sm text-ink">
                    {result.extension.questions.map((question) => (
                      <li key={question}>{question}</li>
                    ))}
                  </ol>
                </>
              ) : null}
            </div>
          </div>
          <SummaryList title={t("ai.teacherNote")} items={[result.teacherNote]} />
        </div>
      ) : null}
    </section>
  );
}
