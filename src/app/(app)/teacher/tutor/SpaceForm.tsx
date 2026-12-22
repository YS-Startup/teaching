"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import type { SpaceGuardrails, SpaceProblem } from "@/lib/types";
import type { SpaceView } from "@/lib/services/tutor";
import { SpaceDrafts } from "@/components/ai/SpaceDrafts";

/**
 * Create a tutor space, or edit an existing one. The teacher decides the
 * topic, the guardrails and the time limit.
 */
export function SpaceForm({ classes, space }: { classes: { id: string; name: string }[]; space?: SpaceView }) {
  const { t } = useLanguage();
  const router = useRouter();
  const editing = Boolean(space);
  // Several forms can be on one page, so every control needs its own id.
  const id = space ? `space-${space.id}` : "space-new";
  const [classId, setClassId] = useState(space?.classId ?? classes[0]?.id ?? "");
  const [title, setTitle] = useState(space?.title ?? "");
  const [topic, setTopic] = useState(space?.topic ?? "");
  const [instructions, setInstructions] = useState(space?.instructions ?? "");
  const [limit, setLimit] = useState(space?.timeLimitMinutes ?? 20);
  const [noDirectAnswers, setNoDirectAnswers] = useState(space?.guardrails.noDirectAnswers ?? true);
  const [workedExample, setWorkedExample] = useState(space?.guardrails.workedExampleAfterAttempt ?? false);
  const [maxHintLevel, setMaxHintLevel] = useState<1 | 2 | 3>(space?.guardrails.maxHintLevel ?? 3);
  const [problems, setProblems] = useState<SpaceProblem[]>(space?.problems ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    const guardrails: SpaceGuardrails = { noDirectAnswers, workedExampleAfterAttempt: workedExample, maxHintLevel };
    try {
      const response = await fetch(editing ? `/api/teacher/spaces/${space!.id}` : "/api/teacher/spaces", {
        method: editing ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          classId,
          title,
          topic,
          instructions,
          guardrails,
          problems,
          timeLimitMinutes: limit,
          active: editing ? space!.active : true,
        }),
      });
      const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!response.ok) {
        setError(body?.error?.message ?? t("error.generic"));
        return;
      }
      if (!editing) {
        setTitle("");
        setTopic("");
        setInstructions("");
        setProblems([]);
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError(t("error.generic"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("planner.class")} htmlFor={`${id}-class`} required>
          <select id={`${id}-class`} value={classId} onChange={(event) => setClassId(event.target.value)} className={inputClasses}>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("teacher.title2")} htmlFor={`${id}-title`} required>
          <input id={`${id}-title`} value={title} onChange={(event) => setTitle(event.target.value)} className={inputClasses} required />
        </Field>
      </div>
      <Field label={t("planner.topic")} htmlFor={`${id}-topic`} required>
        <input id={`${id}-topic`} value={topic} onChange={(event) => setTopic(event.target.value)} className={inputClasses} required />
      </Field>
      <Field label={t("planner.notes")} htmlFor={`${id}-instructions`}>
        <textarea id={`${id}-instructions`} rows={2} value={instructions} onChange={(event) => setInstructions(event.target.value)} className={inputClasses} />
      </Field>
      <SpaceDrafts
        classId={classId}
        topic={topic}
        title={title}
        instructions={instructions}
        guardrails={{ noDirectAnswers, workedExampleAfterAttempt: workedExample, maxHintLevel }}
        onInstructions={setInstructions}
        onProblems={setProblems}
      />
      <div className="space-y-2">
        <p className="text-sm text-ink-2">
          {t("teacher.problems")}: {problems.length}
        </p>
        {problems.length === 0 ? (
          <p className="text-sm text-ink-2">{t("ai.space_problems.none")}</p>
        ) : (
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            {problems.map((problem, index) => (
              <li key={`${problem.id}-${index}`} className="flex flex-wrap items-start justify-between gap-2">
                <span className="text-ink">{problem.prompt}</span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setProblems(problems.filter((_, position) => position !== index))}
                  aria-label={t("ai.space_problems.removeOne", { number: index + 1 })}
                >
                  {t("ai.space_problems.remove")}
                </Button>
              </li>
            ))}
          </ol>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("tutor.limit")} htmlFor={`${id}-limit`}>
          <input id={`${id}-limit`} type="number" min={5} max={60} value={limit} onChange={(event) => setLimit(Number(event.target.value))} className={inputClasses} />
        </Field>
        <Field label={t("teacher.hintDepth")} htmlFor={`${id}-hint-level`}>
          <select
            id={`${id}-hint-level`}
            value={maxHintLevel}
            onChange={(event) => setMaxHintLevel(Number(event.target.value) as 1 | 2 | 3)}
            className={inputClasses}
          >
            <option value={1}>1</option>
            <option value={2}>2</option>
            <option value={3}>3</option>
          </select>
        </Field>
      </div>
      <div className="space-y-1">
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" checked={noDirectAnswers} onChange={(event) => setNoDirectAnswers(event.target.checked)} className="h-4 w-4" />
          <span className="text-ink">{t("teacher.noDirectAnswers")}</span>
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" checked={workedExample} onChange={(event) => setWorkedExample(event.target.checked)} className="h-4 w-4" />
          <span className="text-ink">{t("teacher.workedExample")}</span>
        </label>
      </div>
      <Button type="submit" disabled={busy || !title.trim() || !topic.trim()}>
        {editing ? t("common.save") : t("teacher.newSpace")}
      </Button>
      {saved ? (
        <p role="status" className="text-sm text-good-ink">
          {t("parent.consentSaved")}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}
    </form>
  );
}
