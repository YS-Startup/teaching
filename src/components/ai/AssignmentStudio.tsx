"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Banner } from "@/components/ui/Banner";
import { SummaryList } from "@/components/ai/SummaryList";
import { CopyDraftButton, DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { useAiCall } from "@/components/ai/useAiCall";
import { addDays, formatDate, todayISO } from "@/lib/domain/dates";
import type { DictKey } from "@/lib/i18n/translate";
import type { Locale, Question, RubricCriterion } from "@/lib/types";
import type { AiUseSummaryDraft } from "@/lib/ai/features/ai-use-summary";
import { DUE_DATE_PLACEHOLDER, type InstructionsPlainDraft } from "@/lib/ai/features/instructions-plain";
import type { PracticeDraft, PracticeQuestion } from "@/lib/ai/features/reteach-practice";
import type { StudentRubricDraft } from "@/lib/ai/features/student-rubric";

type Translate = (key: DictKey, vars?: Record<string, string | number>) => string;

interface AssignmentOption {
  id: string;
  title: string;
  status: string;
  submitted: number;
  assigned: number;
}

/** What every AI route of this studio returns: the draft, which provider wrote it, and facts worked out by rule. */
interface AiResponse {
  data: unknown;
  provider: string;
  model: string;
  fallback: boolean;
  /** Positions of the questions a second form left unchanged. */
  unchanged?: number[];
  /** The assignment's own due date, which is never sent to the provider. */
  dueDate?: string;
  statementCount?: number;
  shared?: number;
}

interface Tool {
  id: string;
  /** The feature name in the audit log, for the rating. */
  feature: string;
  titleKey: DictKey;
  introKey: DictKey;
  buttonKey: DictKey;
  noteKey: DictKey;
  /** The last segment of the route: /api/teacher/assignments/[id]/<path>. */
  path: string;
  /** True when the draft is a set of questions the teacher edits and then publishes. */
  editable?: boolean;
  /** Shows the draft. The server has checked the shape of `data`, so each tool names its own type. */
  render: (response: AiResponse, t: Translate, locale: Locale) => ReactNode;
}

function plainText(draft: PracticeDraft): string {
  return [
    draft.title,
    draft.description,
    ...draft.questions.map((question, index) => {
      const options =
        question.type === "multiple_choice"
          ? question.options.map((option, optionIndex) => `   ${optionIndex === question.correctIndex ? "*" : " "} ${option}`).join("\n")
          : `   Accepted: ${question.acceptedAnswers.join(", ")}`;
      return `${index + 1}. ${question.prompt}\n${options}`;
    }),
  ].join("\n\n");
}

const TOOLS: Tool[] = [
  {
    id: "reteach_practice",
    feature: "reteach_practice",
    titleKey: "ai.reteach_practice.title",
    introKey: "ai.reteach_practice.intro",
    buttonKey: "ai.reteach_practice.button",
    noteKey: "ai.reteach_practice.note",
    path: "reteach",
    editable: true,
    render: () => null,
  },
  {
    id: "quiz_variant",
    feature: "quiz_variant",
    titleKey: "ai.quiz_variant.title",
    introKey: "ai.quiz_variant.intro",
    buttonKey: "ai.quiz_variant.button",
    noteKey: "ai.quiz_variant.note",
    path: "variant",
    editable: true,
    render: () => null,
  },
  {
    id: "instructions_plain",
    feature: "instructions_plain",
    titleKey: "ai.instructions_plain.title",
    introKey: "ai.instructions_plain.intro",
    buttonKey: "ai.instructions_plain.button",
    noteKey: "ai.instructions_plain.note",
    path: "instructions",
    render: (response, t, locale) => {
      const data = response.data as InstructionsPlainDraft;
      // The due date is not sent to the provider; it is filled in here from the assignment's own date.
      const familyLine = data.familyNote.replace(
        DUE_DATE_PLACEHOLDER,
        response.dueDate ? formatDate(response.dueDate, locale) : DUE_DATE_PLACEHOLDER,
      );
      const plain = [...data.steps.map((step, index) => `${index + 1}. ${step}`), familyLine].join("\n");
      return (
        <>
          <div>
            <h3 className="text-sm font-medium text-ink">{t("ai.instructions_plain.steps")}</h3>
            <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm text-ink">
              {data.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
          <SummaryList title={t("ai.instructions_plain.familyNote")} items={[familyLine]} />
          <p className="text-sm text-ink-2">{t("ai.instructions_plain.dueDateNote")}</p>
          <SummaryList title={t("ai.teacherNote")} items={[data.teacherNote]} />
          <CopyDraftButton text={plain} />
        </>
      );
    },
  },
  {
    id: "student_rubric",
    feature: "student_rubric",
    titleKey: "ai.student_rubric.title",
    introKey: "ai.student_rubric.intro",
    buttonKey: "ai.student_rubric.button",
    noteKey: "ai.student_rubric.note",
    path: "student-rubric",
    render: (response, t) => {
      const data = response.data as StudentRubricDraft;
      const plain = [data.title, ...data.items.map((item) => `${item.criterion}: ${item.whatToDo}`)].join("\n");
      return (
        <>
          <p className="font-medium text-ink">{data.title}</p>
          <div>
            <h3 className="text-sm font-medium text-ink">{t("ai.student_rubric.whatToDo")}</h3>
            <ul className="mt-1 space-y-2">
              {data.items.map((item) => (
                <li key={item.criterion} className="rounded-md border border-line bg-surface p-2 text-sm">
                  <p className="font-medium text-ink">{item.criterion}</p>
                  <p className="mt-1 text-ink">{item.whatToDo}</p>
                </li>
              ))}
            </ul>
          </div>
          <SummaryList title={t("ai.teacherNote")} items={[data.teacherNote]} />
          <CopyDraftButton text={plain} />
        </>
      );
    },
  },
  {
    id: "ai_use_summary",
    feature: "ai_use_summary",
    titleKey: "ai.ai_use_summary.title",
    introKey: "ai.ai_use_summary.intro",
    buttonKey: "ai.ai_use_summary.button",
    noteKey: "ai.ai_use_summary.note",
    path: "ai-use",
    render: (response, t) => {
      const data = response.data as AiUseSummaryDraft;
      return (
        <>
          <SummaryList title={t("ai.overview")} items={[data.overview]} />
          <div>
            <h3 className="text-sm font-medium text-ink">{t("ai.ai_use_summary.themes")}</h3>
            <ul className="mt-1 space-y-2">
              {data.themes.map((theme) => (
                <li key={theme.theme} className="rounded-md border border-line bg-surface p-2 text-sm">
                  <p className="font-medium text-ink">
                    {theme.theme} · {theme.count}
                  </p>
                  {theme.example ? (
                    <p className="mt-1 text-ink-2">
                      <span className="font-medium text-ink">{t("ai.ai_use_summary.example")}:</span> “{theme.example}”
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
          <SummaryList title={t("ai.ai_use_summary.followUp")} items={data.followUp} />
          <SummaryList title={t("ai.teacherNote")} items={[data.teacherNote]} />
          {response.statementCount !== undefined && response.shared !== undefined ? (
            <p className="text-sm text-ink-2">
              {t("ai.ai_use_summary.shared", { shared: response.shared, count: response.statementCount })}
            </p>
          ) : null}
        </>
      );
    },
  },
];

/** A practice question as the assignments route stores it. */
function toQuestion(question: PracticeQuestion): Question {
  const base = {
    id: question.id,
    prompt: question.prompt,
    points: question.points,
    hint: question.hint,
    explanation: question.explanation,
  };
  return question.type === "multiple_choice"
    ? { ...base, type: "multiple_choice", options: question.options, correctIndex: question.correctIndex }
    : { ...base, type: "short_answer", acceptedAnswers: question.acceptedAnswers };
}

function QuestionEditor({
  question,
  index,
  unchanged,
  t,
  onChange,
}: {
  question: PracticeQuestion;
  index: number;
  unchanged: boolean;
  t: Translate;
  onChange: (patch: Partial<PracticeQuestion>) => void;
}) {
  const id = `studio-q-${index}`;
  return (
    <li className="space-y-2 rounded-md border border-line p-3">
      <p className="text-sm text-ink-2">
        {t(question.type === "multiple_choice" ? "assessment.type.multiple_choice" : "assessment.type.short_answer")}
      </p>
      {unchanged ? <p className="text-sm font-medium text-warn-ink">{t("assessment.unchanged")}</p> : null}
      <Field label={`${t("common.question")} ${index + 1}`} htmlFor={`${id}-prompt`}>
        <input
          id={`${id}-prompt`}
          value={question.prompt}
          onChange={(event) => onChange({ prompt: event.target.value })}
          className={inputClasses}
        />
      </Field>
      <Field label={t("assessment.points")} htmlFor={`${id}-points`}>
        <input
          id={`${id}-points`}
          type="number"
          min={1}
          max={10}
          value={question.points}
          onChange={(event) => onChange({ points: Number(event.target.value) })}
          className={inputClasses}
        />
      </Field>
      {question.type === "multiple_choice" ? (
        <>
          {question.options.map((option, optionIndex) => (
            <Field
              key={optionIndex}
              label={`${t("assessment.options")} ${optionIndex + 1}`}
              htmlFor={`${id}-option-${optionIndex}`}
            >
              <input
                id={`${id}-option-${optionIndex}`}
                value={option}
                onChange={(event) =>
                  onChange({ options: question.options.map((value, i) => (i === optionIndex ? event.target.value : value)) })
                }
                className={inputClasses}
              />
            </Field>
          ))}
          <Field label={t("common.correct")} htmlFor={`${id}-correct`}>
            <select
              id={`${id}-correct`}
              value={question.correctIndex}
              onChange={(event) => onChange({ correctIndex: Number(event.target.value) })}
              className={inputClasses}
            >
              {question.options.map((option, optionIndex) => (
                <option key={optionIndex} value={optionIndex}>
                  {optionIndex + 1}. {option}
                </option>
              ))}
            </select>
          </Field>
        </>
      ) : (
        <Field
          label={t("assessment.acceptedAnswers")}
          htmlFor={`${id}-accepted`}
          hint={t("assessment.acceptedAnswersHint")}
        >
          <input
            id={`${id}-accepted`}
            value={question.acceptedAnswers.join(", ")}
            onChange={(event) =>
              onChange({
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
      <Field label={t("assessment.hint")} htmlFor={`${id}-hint`}>
        <input
          id={`${id}-hint`}
          value={question.hint}
          onChange={(event) => onChange({ hint: event.target.value })}
          className={inputClasses}
        />
      </Field>
      <Field label={t("assessment.explanation")} htmlFor={`${id}-explanation`}>
        <textarea
          id={`${id}-explanation`}
          rows={2}
          value={question.explanation}
          onChange={(event) => onChange({ explanation: event.target.value })}
          className={inputClasses}
        />
      </Field>
    </li>
  );
}

function RubricEditor({
  rubric,
  t,
  onChange,
}: {
  rubric: RubricCriterion[];
  t: Translate;
  onChange: (next: RubricCriterion[]) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-ink">{t("assessment.rubric")}</legend>
      {rubric.map((criterion, index) => (
        <div key={`${index}-${criterion.id}`} className="grid gap-2 rounded-md border border-line p-3 sm:grid-cols-2">
          <Field label={t("assessment.criterion")} htmlFor={`studio-rubric-${index}-criterion`}>
            <input
              id={`studio-rubric-${index}-criterion`}
              value={criterion.criterion}
              onChange={(event) =>
                onChange(rubric.map((item, i) => (i === index ? { ...item, criterion: event.target.value } : item)))
              }
              className={inputClasses}
            />
          </Field>
          <Field label={t("assessment.lookFor")} htmlFor={`studio-rubric-${index}-lookFor`}>
            <input
              id={`studio-rubric-${index}-lookFor`}
              value={criterion.lookFor}
              onChange={(event) =>
                onChange(rubric.map((item, i) => (i === index ? { ...item, lookFor: event.target.value } : item)))
              }
              className={inputClasses}
            />
          </Field>
        </div>
      ))}
    </fieldset>
  );
}

/** The result, with the tool and the assignment it was made for, so a late reply is not shown under something else. */
interface Shown {
  toolId: string;
  assignmentId: string;
  response: AiResponse;
  /** The editable copy of a practice draft. */
  draft: PracticeDraft | null;
  dueDate: string;
  saved: string | null;
}

/**
 * One form for the assessment tools that work on an assignment. The teacher
 * picks a tool and an assignment and gets one draft at a time. A practice
 * draft can be edited here and then saved or published as a new assignment;
 * nothing is saved or published without a deliberate press.
 */
export function AssignmentStudio({
  classId,
  className,
  assignments,
}: {
  classId: string;
  /** Shown in the confirmation before a set is published to the class. */
  className?: string;
  assignments: AssignmentOption[];
}) {
  const { t, locale } = useLanguage();
  const router = useRouter();
  const [toolId, setToolId] = useState(TOOLS[0].id);
  const [assignmentId, setAssignmentId] = useState(
    assignments.find((assignment) => assignment.submitted > 0)?.id ?? assignments[0]?.id ?? "",
  );
  const { busy, error, run } = useAiCall<AiResponse>();
  const saving = useAiCall<{ id: string }>();
  const [shown, setShown] = useState<Shown | null>(null);
  // Publishing puts the work in front of every student in the class and cannot be undone, so it takes a second press.
  const [confirming, setConfirming] = useState(false);

  if (assignments.length === 0) {
    return <p className="mt-4 border-t border-line pt-4 text-sm text-ink-2">{t("assessment.noAssignments")}</p>;
  }

  const tool = TOOLS.find((entry) => entry.id === toolId) ?? TOOLS[0];
  const result = shown && shown.toolId === tool.id && shown.assignmentId === assignmentId ? shown : null;
  const draft = result?.draft ?? null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!assignmentId) return;
    const response = await run(`/api/teacher/assignments/${encodeURIComponent(assignmentId)}/${tool.path}`);
    if (!response) return;
    setShown({
      toolId: tool.id,
      assignmentId,
      response,
      draft: tool.editable ? (response.data as PracticeDraft) : null,
      dueDate: addDays(todayISO(), 7),
      saved: null,
    });
  }

  function updateDraft(patch: Partial<PracticeDraft>) {
    setShown((current) => (current && current.draft ? { ...current, draft: { ...current.draft, ...patch }, saved: null } : current));
  }

  function updateQuestion(index: number, patch: Partial<PracticeQuestion>) {
    setShown((current) =>
      current && current.draft
        ? {
            ...current,
            draft: {
              ...current.draft,
              questions: current.draft.questions.map((question, i) => (i === index ? { ...question, ...patch } : question)),
            },
            saved: null,
          }
        : current,
    );
  }

  async function save(status: "draft" | "published") {
    if (!shown || !draft) return;
    const body = await saving.run("/api/teacher/assignments", {
      classId,
      title: draft.title,
      description: draft.description,
      dueDate: shown.dueDate,
      questions: draft.questions.map(toQuestion),
      rubric: draft.rubric,
      status,
      aiGenerated: true,
    });
    if (!body) return;
    setShown((current) =>
      current ? { ...current, saved: status === "published" ? t("ai.published") : t("ai.savedDraft") } : current,
    );
    router.refresh();
  }

  return (
    <div className="mt-4 space-y-4 border-t border-line pt-4">
      <form onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("assessment.tool")} htmlFor="studio-tool">
            <select
              id="studio-tool"
              value={tool.id}
              onChange={(event) => setToolId(event.target.value)}
              disabled={busy}
              className={inputClasses}
            >
              {TOOLS.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {t(entry.titleKey)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("assessment.assignment")} htmlFor="studio-assignment">
            <select
              id="studio-assignment"
              value={assignmentId}
              onChange={(event) => setAssignmentId(event.target.value)}
              disabled={busy}
              className={inputClasses}
            >
              {assignments.map((assignment) => (
                <option key={assignment.id} value={assignment.id}>
                  {assignment.title} ·{" "}
                  {t("ai.submittedCount", { submitted: assignment.submitted, assigned: assignment.assigned })}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <p className="text-sm text-ink-2">{t(tool.introKey)}</p>
        <Button type="submit" variant="secondary" disabled={busy || !assignmentId} aria-busy={busy}>
          {t(tool.buttonKey)}
        </Button>
        {error ? (
          <p role="alert" className="text-sm text-[#b42318]">
            {error}
          </p>
        ) : null}
      </form>

      {result ? (
        <DraftPanel title={t(tool.titleKey)} note={t(tool.noteKey)}>
          <ProviderNote provider={result.response.provider} model={result.response.model} fallback={result.response.fallback} />
          {draft ? (
            <div className="space-y-4">
              <Field label={t("teacher.title2")} htmlFor="studio-title">
                <input
                  id="studio-title"
                  value={draft.title}
                  onChange={(event) => updateDraft({ title: event.target.value })}
                  className={inputClasses}
                />
              </Field>
              <Field label={t("common.details")} htmlFor="studio-description">
                <textarea
                  id="studio-description"
                  rows={2}
                  value={draft.description}
                  onChange={(event) => updateDraft({ description: event.target.value })}
                  className={inputClasses}
                />
              </Field>
              <ol className="space-y-3">
                {draft.questions.map((question, index) => (
                  <QuestionEditor
                    key={question.id || index}
                    question={question}
                    index={index}
                    unchanged={result.response.unchanged?.includes(index + 1) ?? false}
                    t={t}
                    onChange={(patch) => updateQuestion(index, patch)}
                  />
                ))}
              </ol>
              <RubricEditor rubric={draft.rubric} t={t} onChange={(rubric) => updateDraft({ rubric })} />
              <SummaryList title={t("ai.teacherNote")} items={[draft.teacherNote]} />
              <Field label={t("planner.dueDate")} htmlFor="studio-due" required>
                <input
                  id="studio-due"
                  type="date"
                  value={result.dueDate}
                  onChange={(event) => setShown((current) => (current ? { ...current, dueDate: event.target.value } : current))}
                  className={inputClasses}
                />
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => void save("draft")} disabled={saving.busy || Boolean(result.saved)}>
                  {t("planner.saveDraft")}
                </Button>
                <Button onClick={() => setConfirming(true)} disabled={saving.busy || Boolean(result.saved)}>
                  {t("planner.publish")}
                </Button>
                <CopyDraftButton text={plainText(draft)} />
              </div>
              {confirming ? (
                <div className="space-y-2">
                  <Banner tone="warn" role="note">
                    {t("assessment.confirmPublish", { title: draft.title, className: className ?? "" })}
                  </Banner>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={() => {
                        setConfirming(false);
                        void save("published");
                      }}
                      disabled={saving.busy}
                    >
                      {t("assessment.publishNow")}
                    </Button>
                    <Button variant="secondary" onClick={() => setConfirming(false)} disabled={saving.busy}>
                      {t("common.cancel")}
                    </Button>
                  </div>
                </div>
              ) : null}
              {saving.error ? (
                <p role="alert" className="text-sm text-[#b42318]">
                  {saving.error}
                </p>
              ) : null}
              {result.saved ? (
                <p role="status" className="text-sm text-good-ink">
                  {result.saved}
                </p>
              ) : null}
            </div>
          ) : (
            tool.render(result.response, t, locale)
          )}
          <RateDraft feature={tool.feature} />
        </DraftPanel>
      ) : null}
    </div>
  );
}
