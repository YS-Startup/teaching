"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Banner } from "@/components/ui/Banner";
import { Field } from "@/components/ui/Field";
import { AiLabel } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SummaryList } from "@/components/ai/SummaryList";
import { DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { useAiCall } from "@/components/ai/useAiCall";
import type { ItemCheck } from "@/lib/ai/features/item-check";
import type { LessonPlanDraft, QuizDraft } from "@/lib/ai/tools";
import type { Question } from "@/lib/types";

type Tool = "quiz" | "lesson_plan";

interface ItemCheckResponse {
  data: ItemCheck;
  provider: string;
  model: string;
  fallback: boolean;
}

/**
 * Draft a lesson plan or a quiz. The model produces a draft; the teacher
 * edits it here; only "Publish to class" makes it visible to students.
 */
export function PlannerForm({
  classes,
  defaultDueDate,
}: {
  classes: { id: string; name: string }[];
  defaultDueDate: string;
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const [tool, setTool] = useState<Tool>("quiz");
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [topic, setTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [duration, setDuration] = useState(45);
  const [count, setCount] = useState(4);
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [quiz, setQuiz] = useState<QuizDraft | null>(null);
  const [lesson, setLesson] = useState<LessonPlanDraft | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const checking = useAiCall<ItemCheckResponse>();
  // The item check, with the exact draft it was run on, so that a reply is
  // only shown under the questions it was made for.
  const [itemCheck, setItemCheck] = useState<{ draftKey: string; response: ItemCheckResponse } | null>(null);

  const draftKey = quiz ? `${classId}:${JSON.stringify(quiz.questions)}:${JSON.stringify(quiz.rubric)}` : "";
  const shownCheck = itemCheck && itemCheck.draftKey === draftKey ? itemCheck.response : null;

  async function request(url: string, payload: unknown): Promise<Record<string, unknown> | null> {
    setBusy(true);
    setError(null);
    setSaved(null);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
      if (!response.ok) {
        setError((body?.error as { message?: string } | undefined)?.message ?? t("error.generic"));
        return null;
      }
      return body;
    } catch {
      setError(t("error.generic"));
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function generate(event: FormEvent) {
    event.preventDefault();
    const body = await request(`/api/teacher/ai/${tool === "quiz" ? "quiz" : "lesson-plan"}`, {
      classId,
      topic,
      notes,
      durationMinutes: duration,
      questionCount: count,
    });
    if (!body) return;
    setAiNote(`${body.provider} · ${body.model}`);
    if (tool === "quiz") {
      setQuiz(body.data as QuizDraft);
      setLesson(null);
    } else {
      setLesson(body.data as LessonPlanDraft);
      setQuiz(null);
    }
  }

  async function saveQuiz(status: "draft" | "published") {
    if (!quiz) return;
    const body = await request("/api/teacher/assignments", {
      classId,
      title: quiz.title,
      description: quiz.description,
      dueDate,
      questions: quiz.questions,
      rubric: quiz.rubric,
      status,
      aiGenerated: true,
    });
    if (!body) return;
    setSaved(status === "published" ? t("status.published") : t("status.draft"));
    router.refresh();
  }

  function updateQuestion(index: number, patch: Partial<Question>) {
    setQuiz((current) =>
      current
        ? { ...current, questions: current.questions.map((question, i) => (i === index ? { ...question, ...patch } : question)) }
        : current,
    );
  }

  /** Check the draft's questions before they are published. Advisory: nothing is changed. */
  async function checkItems() {
    if (!quiz) return;
    const key = draftKey;
    const body = await checking.run("/api/teacher/ai/item-check", {
      classId,
      questions: quiz.questions,
      rubric: quiz.rubric,
    });
    if (body) setItemCheck({ draftKey: key, response: body });
  }

  return (
    <div className="space-y-8">
      <form onSubmit={generate} className="space-y-4 rounded-lg border border-line bg-surface p-4">
        <fieldset>
          <legend className="text-sm font-medium text-ink">{t("planner.tool")}</legend>
          <div className="mt-1 flex flex-wrap gap-4">
            {(["quiz", "lesson_plan"] as Tool[]).map((value) => (
              <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="tool"
                  value={value}
                  checked={tool === value}
                  onChange={() => setTool(value)}
                  className="h-4 w-4"
                />
                <span className="text-ink">{value === "quiz" ? t("planner.quiz") : t("planner.lessonPlan")}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("planner.class")} htmlFor="planner-class" required>
            <select id="planner-class" value={classId} onChange={(event) => setClassId(event.target.value)} className={inputClasses}>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("planner.topic")} htmlFor="planner-topic" required>
            <input
              id="planner-topic"
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              className={inputClasses}
              required
            />
          </Field>
        </div>

        <Field label={t("planner.notes")} htmlFor="planner-notes">
          <textarea id="planner-notes" rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} className={inputClasses} />
        </Field>

        {tool === "quiz" ? (
          <Field label={t("planner.questions")} htmlFor="planner-count">
            <input
              id="planner-count"
              type="number"
              min={2}
              max={8}
              value={count}
              onChange={(event) => setCount(Number(event.target.value))}
              className={inputClasses}
            />
          </Field>
        ) : (
          <Field label={t("planner.duration")} htmlFor="planner-duration">
            <input
              id="planner-duration"
              type="number"
              min={20}
              max={120}
              value={duration}
              onChange={(event) => setDuration(Number(event.target.value))}
              className={inputClasses}
            />
          </Field>
        )}

        <Button type="submit" disabled={busy || !topic.trim()} aria-busy={busy}>
          {t("planner.generate")}
        </Button>
        {error ? (
          <Banner tone="critical" role="alert">
            {error}
          </Banner>
        ) : null}
      </form>

      {quiz ? (
        <section aria-labelledby="quiz-draft-heading" className="space-y-4 rounded-lg border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="quiz-draft-heading" className="text-lg font-semibold text-ink">
              {t("planner.quiz")}
            </h2>
            <p className="text-sm text-ink-2">
              <AiLabel>{t("common.aiDraft")}</AiLabel> {aiNote}
            </p>
          </div>
          <Banner tone="info">{t("common.aiGenerated")}</Banner>

          <Field label={t("teacher.title2")} htmlFor="quiz-title">
            <input
              id="quiz-title"
              value={quiz.title}
              onChange={(event) => setQuiz({ ...quiz, title: event.target.value })}
              className={inputClasses}
            />
          </Field>
          <Field label={t("common.details")} htmlFor="quiz-description">
            <textarea
              id="quiz-description"
              rows={2}
              value={quiz.description}
              onChange={(event) => setQuiz({ ...quiz, description: event.target.value })}
              className={inputClasses}
            />
          </Field>

          <ol className="space-y-4">
            {quiz.questions.map((question, index) => (
              <li key={question.id} className="rounded-md border border-line p-3">
                <Field label={`${t("common.question")} ${index + 1}`} htmlFor={`q-${index}-prompt`}>
                  <input
                    id={`q-${index}-prompt`}
                    value={question.prompt}
                    onChange={(event) => updateQuestion(index, { prompt: event.target.value })}
                    className={inputClasses}
                  />
                </Field>
                {question.type === "multiple_choice" && question.options ? (
                  <div className="mt-3 space-y-2">
                    {question.options.map((option, optionIndex) => (
                      <div key={optionIndex} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`correct-${index}`}
                          checked={question.correctIndex === optionIndex}
                          onChange={() => updateQuestion(index, { correctIndex: optionIndex })}
                          aria-label={`${t("common.correct")}: ${t("common.question")} ${index + 1}, ${t("common.answer")} ${optionIndex + 1}`}
                          className="h-4 w-4 shrink-0"
                        />
                        <input
                          value={option}
                          aria-label={`${t("common.question")} ${index + 1}, ${t("common.answer")} ${optionIndex + 1}`}
                          onChange={(event) =>
                            updateQuestion(index, {
                              options: question.options!.map((value, i) => (i === optionIndex ? event.target.value : value)),
                            })
                          }
                          className={inputClasses}
                        />
                      </div>
                    ))}
                    <p className="text-xs text-ink-2">{t("common.correct")}</p>
                  </div>
                ) : (
                  <Field label={t("common.answer")} htmlFor={`q-${index}-accepted`} hint={t("common.optional")}>
                    <input
                      id={`q-${index}-accepted`}
                      value={(question.acceptedAnswers ?? []).join(", ")}
                      onChange={(event) =>
                        updateQuestion(index, {
                          acceptedAnswers: event.target.value
                            .split(",")
                            .map((value) => value.trim())
                            .filter(Boolean),
                        })
                      }
                      className={inputClasses}
                    />
                  </Field>
                )}
              </li>
            ))}
          </ol>

          <div className="space-y-2">
            <p className="text-sm text-ink-2">{t("ai.item_check.intro")}</p>
            <Button variant="secondary" onClick={() => void checkItems()} disabled={checking.busy || busy} aria-busy={checking.busy}>
              {t("ai.item_check.button")}
            </Button>
            {checking.error ? (
              <p role="alert" className="text-sm text-[#b42318]">
                {checking.error}
              </p>
            ) : null}
            {shownCheck ? (
              <DraftPanel title={t("ai.item_check.title")} note={t("ai.item_check.note")}>
                <ProviderNote provider={shownCheck.provider} model={shownCheck.model} fallback={shownCheck.fallback} />
                <SummaryList title={t("ai.item_check.overall")} items={[shownCheck.data.overall]} />
                <div>
                  <h3 className="text-sm font-medium text-ink">{t("ai.item_check.issues")}</h3>
                  <ul className="mt-1 space-y-2">
                    {shownCheck.data.items.map((item) => (
                      <li key={item.questionId} className="rounded-md border border-line bg-surface p-2 text-sm">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <p className="font-medium text-ink">{item.prompt}</p>
                          <StatusBadge
                            status={item.verdict === "ready" ? "graded" : "watch"}
                            label={t(item.verdict === "ready" ? "ai.item_check.ready" : "ai.item_check.revise")}
                          />
                        </div>
                        {item.issues.length > 0 ? (
                          <ul className="mt-2 space-y-2">
                            {item.issues.map((issue) => (
                              <li key={`${issue.kind}-${issue.note}`}>
                                <p className="text-ink">
                                  <span className="font-medium text-ink">{t(`ai.item_check.kind.${issue.kind}`)}:</span> {issue.note}
                                </p>
                                <p className="text-ink-2">
                                  <span className="font-medium text-ink">{t("ai.item_check.suggestion")}:</span> {issue.suggestion}
                                </p>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
                <SummaryList title={t("ai.teacherNote")} items={[shownCheck.data.teacherNote]} />
                <RateDraft feature="item_check" />
              </DraftPanel>
            ) : null}
          </div>

          <Field label={t("planner.dueDate")} htmlFor="quiz-due" required>
            <input id="quiz-due" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className={inputClasses} />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => saveQuiz("draft")} disabled={busy}>
              {t("planner.saveDraft")}
            </Button>
            <Button onClick={() => saveQuiz("published")} disabled={busy}>
              {t("planner.publish")}
            </Button>
          </div>
          {saved ? (
            <p role="status" className="text-sm text-good-ink">
              {saved}
            </p>
          ) : null}
        </section>
      ) : null}

      {lesson ? (
        <section aria-labelledby="lesson-draft-heading" className="space-y-4 rounded-lg border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="lesson-draft-heading" className="text-lg font-semibold text-ink">
              {t("planner.lessonPlan")}
            </h2>
            <p className="text-sm text-ink-2">
              <AiLabel>{t("common.aiDraft")}</AiLabel> {aiNote}
            </p>
          </div>
          <Banner tone="info">{t("common.aiGenerated")}</Banner>

          <Field label={t("teacher.title2")} htmlFor="lesson-title">
            <input id="lesson-title" value={lesson.title} onChange={(event) => setLesson({ ...lesson, title: event.target.value })} className={inputClasses} />
          </Field>
          <Field label={t("planner.objective")} htmlFor="lesson-objective">
            <textarea id="lesson-objective" rows={2} value={lesson.objective} onChange={(event) => setLesson({ ...lesson, objective: event.target.value })} className={inputClasses} />
          </Field>
          <Field label={t("planner.materials")} htmlFor="lesson-materials">
            <textarea
              id="lesson-materials"
              rows={3}
              value={lesson.materials.join("\n")}
              onChange={(event) => setLesson({ ...lesson, materials: event.target.value.split("\n").filter(Boolean) })}
              className={inputClasses}
            />
          </Field>
          <Field label={t("planner.warmUp")} htmlFor="lesson-warmup">
            <textarea id="lesson-warmup" rows={2} value={lesson.warmUp} onChange={(event) => setLesson({ ...lesson, warmUp: event.target.value })} className={inputClasses} />
          </Field>

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium text-ink">{t("planner.activities")}</legend>
            {lesson.activities.map((activity, index) => (
              <div key={index} className="rounded-md border border-line p-3">
                <p className="font-medium text-ink">{activity.title}</p>
                <p className="mt-1 text-sm text-ink-2">
                  {activity.minutes} {t("common.minutes")} · {activity.description}
                </p>
              </div>
            ))}
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={`${t("planner.differentiation")}: ${t("planner.support")}`} htmlFor="lesson-support">
              <textarea
                id="lesson-support"
                rows={3}
                value={lesson.differentiation.support}
                onChange={(event) => setLesson({ ...lesson, differentiation: { ...lesson.differentiation, support: event.target.value } })}
                className={inputClasses}
              />
            </Field>
            <Field label={`${t("planner.differentiation")}: ${t("planner.extension")}`} htmlFor="lesson-extension">
              <textarea
                id="lesson-extension"
                rows={3}
                value={lesson.differentiation.extension}
                onChange={(event) => setLesson({ ...lesson, differentiation: { ...lesson.differentiation, extension: event.target.value } })}
                className={inputClasses}
              />
            </Field>
          </div>
          <Field label={t("planner.exitTicket")} htmlFor="lesson-exit">
            <textarea id="lesson-exit" rows={2} value={lesson.exitTicket} onChange={(event) => setLesson({ ...lesson, exitTicket: event.target.value })} className={inputClasses} />
          </Field>
          <Button variant="secondary" onClick={() => window.print()}>
            {t("planner.print")}
          </Button>
        </section>
      ) : null}
    </div>
  );
}
