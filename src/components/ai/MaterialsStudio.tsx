"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { SummaryList } from "@/components/ai/SummaryList";
import { CopyDraftButton, DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { useAiCall } from "@/components/ai/useAiCall";
import type { DictKey } from "@/lib/i18n/translate";
import type { ExitTicketDraft } from "@/lib/ai/features/exit-ticket";
import type { RubricDraft } from "@/lib/ai/features/rubric-draft";
import type { VocabularyList } from "@/lib/ai/features/vocabulary-list";
import type { MisconceptionsDraft } from "@/lib/ai/features/misconceptions";
import type { WorkedExampleDraft } from "@/lib/ai/features/worked-example";
import type { ReadingPassageDraft } from "@/lib/ai/features/reading-passage";
import type { ReadabilityCheckDraft } from "@/lib/ai/features/readability-check";
import type { WordProblemsDraft } from "@/lib/ai/features/word-problems";
import type { DiscussionQuestionsDraft } from "@/lib/ai/features/discussion-questions";
import type { ReadabilityFigures } from "@/lib/domain/readability";

type Translate = (key: DictKey, vars?: Record<string, string | number>) => string;

/** What every AI route returns: the draft, and which provider wrote it. */
interface AiResponse {
  data: unknown;
  provider: string;
  model: string;
  fallback: boolean;
  /** Facts worked out by rule, returned beside the draft by the tools that have them. */
  figures?: ReadabilityFigures;
}

interface FormState {
  classId: string;
  topic: string;
  notes: string;
  text: string;
}

interface Tool {
  id: string;
  /** The feature name in the audit log, for the rating. */
  feature: string;
  titleKey: DictKey;
  introKey: DictKey;
  buttonKey: DictKey;
  noteKey: DictKey;
  endpoint: string;
  /** True when the tool works on pasted text instead of a topic. */
  needsText?: boolean;
  /** The request body, or null when the form is not ready. */
  payload: (form: FormState) => Record<string, unknown> | null;
  /**
   * Shows the draft. The server has already checked the shape of `data`
   * against the feature's validator, so each tool names its own type here.
   */
  render: (response: AiResponse, t: Translate) => ReactNode;
}

/** The request body of a topic tool, or null when the topic is too short. */
const topicPayload = (form: FormState): Record<string, unknown> | null =>
  form.topic.trim().length >= 3 ? { classId: form.classId, topic: form.topic, notes: form.notes } : null;

/** The name of a language in the language the page is being read in. */
function localeLabel(locale: "es" | "zh", t: Translate): string {
  return t(locale === "es" ? "ai.vocabulary_list.es" : "ai.vocabulary_list.zh");
}

/** A line of a draft with its label in front. */
function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p className="text-ink-2">
      <span className="font-medium text-ink">{label}:</span> {children}
    </p>
  );
}

/** What a teacher can do with a finished draft: copy it, or print the page. */
function DraftActions({ text }: { text: string }) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-wrap gap-2">
      <CopyDraftButton text={text} />
      <Button variant="secondary" size="sm" onClick={() => window.print()}>
        {t("planner.print")}
      </Button>
    </div>
  );
}

const TOOLS: Tool[] = [
  {
    id: "exit_ticket",
    feature: "exit_ticket",
    titleKey: "ai.exit_ticket.title",
    introKey: "ai.exit_ticket.intro",
    buttonKey: "ai.exit_ticket.button",
    noteKey: "ai.exit_ticket.note",
    endpoint: "/api/teacher/ai/exit-ticket",
    payload: (form) =>
      form.topic.trim().length >= 3 ? { classId: form.classId, topic: form.topic, notes: form.notes } : null,
    render: (response, t) => {
      const data = response.data as ExitTicketDraft;
      const plain = [
        data.title,
        ...data.questions.map(
          (question, index) =>
            `${index + 1}. ${question.prompt}\n${t("ai.exit_ticket.answer")}: ${question.answer}\n${t("ai.exit_ticket.lookFor")}: ${question.lookFor}`,
        ),
      ].join("\n\n");
      return (
        <>
          <p className="font-medium text-ink">{data.title}</p>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            {data.questions.map((question) => (
              <li key={question.prompt}>
                <p className="text-ink">{question.prompt}</p>
                <p className="text-ink-2">
                  <span className="font-medium text-ink">{t("ai.exit_ticket.answer")}:</span> {question.answer}
                </p>
                <p className="text-ink-2">
                  <span className="font-medium text-ink">{t("ai.exit_ticket.lookFor")}:</span> {question.lookFor}
                </p>
              </li>
            ))}
          </ol>
          <SummaryList title={t("ai.exit_ticket.sortInto")} items={data.sortInto} />
          <SummaryList title={t("ai.teacherNote")} items={[data.teacherNote]} />
          <div className="flex flex-wrap gap-2">
            <CopyDraftButton text={plain} />
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              {t("planner.print")}
            </Button>
          </div>
        </>
      );
    },
  },
  {
    id: "rubric_draft",
    feature: "rubric_draft",
    titleKey: "ai.rubric_draft.title",
    introKey: "ai.rubric_draft.intro",
    buttonKey: "ai.rubric_draft.button",
    noteKey: "ai.rubric_draft.note",
    endpoint: "/api/teacher/ai/rubric-draft",
    payload: topicPayload,
    render: (response, t) => {
      const data = response.data as RubricDraft;
      const total = data.criteria.reduce((sum, criterion) => sum + criterion.points, 0);
      const plain = [
        data.title,
        ...data.criteria.map(
          (criterion, index) =>
            `${index + 1}. ${criterion.criterion} (${criterion.points})\n${t("ai.rubric_draft.lookFor")}: ${criterion.lookFor}`,
        ),
        t("ai.rubric_draft.total", { points: total }),
        data.teacherNote,
      ].join("\n\n");
      return (
        <>
          <p className="font-medium text-ink">{data.title}</p>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            {data.criteria.map((criterion, index) => (
              <li key={`${index}-${criterion.criterion}`}>
                <p className="text-ink">{criterion.criterion}</p>
                <Labelled label={t("ai.rubric_draft.lookFor")}>{criterion.lookFor}</Labelled>
                <Labelled label={t("ai.rubric_draft.points")}>{criterion.points}</Labelled>
              </li>
            ))}
          </ol>
          <p className="text-sm text-ink-2">{t("ai.rubric_draft.total", { points: total })}</p>
          <SummaryList title={t("materials.teacherNote")} items={[data.teacherNote]} />
          <DraftActions text={plain} />
        </>
      );
    },
  },
  {
    id: "vocabulary_list",
    feature: "vocabulary_list",
    titleKey: "ai.vocabulary_list.title",
    introKey: "ai.vocabulary_list.intro",
    buttonKey: "ai.vocabulary_list.button",
    noteKey: "ai.vocabulary_list.note",
    endpoint: "/api/teacher/ai/vocabulary-list",
    payload: topicPayload,
    render: (response, t) => {
      const data = response.data as VocabularyList;
      const plain = [
        data.title,
        ...data.terms.map(
          (term, index) =>
            `${index + 1}. ${term.term}\n${t("ai.vocabulary_list.meaning")}: ${term.meaning}\n${t("ai.vocabulary_list.example")}: ${term.example}\n${term.translations.map((translation) => `${localeLabel(translation.locale, t)}: ${translation.term}`).join(" · ")}`,
        ),
        data.teacherNote,
      ].join("\n\n");
      return (
        <>
          <p className="font-medium text-ink">{data.title}</p>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            {data.terms.map((term, index) => (
              <li key={`${index}-${term.term}`}>
                <p className="text-ink">{term.term}</p>
                <Labelled label={t("ai.vocabulary_list.meaning")}>{term.meaning}</Labelled>
                <Labelled label={t("ai.vocabulary_list.example")}>{term.example}</Labelled>
                <p className="text-ink-2">
                  <span className="font-medium text-ink">{t("ai.vocabulary_list.translations")}:</span>{" "}
                  {term.translations
                    .map((translation) => `${localeLabel(translation.locale, t)}: ${translation.term}`)
                    .join(" · ")}
                </p>
              </li>
            ))}
          </ol>
          <SummaryList title={t("materials.teacherNote")} items={[data.teacherNote]} />
          <DraftActions text={plain} />
        </>
      );
    },
  },
  {
    id: "misconceptions",
    feature: "misconceptions",
    titleKey: "ai.misconceptions.title",
    introKey: "ai.misconceptions.intro",
    buttonKey: "ai.misconceptions.button",
    noteKey: "ai.misconceptions.note",
    endpoint: "/api/teacher/ai/misconceptions",
    payload: topicPayload,
    render: (response, t) => {
      const data = response.data as MisconceptionsDraft;
      const plain = [
        ...data.items.map(
          (item, index) =>
            `${index + 1}. ${item.misconception}\n${t("ai.misconceptions.sign")}: ${item.sign}\n${t("ai.misconceptions.check")}: ${item.check}`,
        ),
        data.teacherNote,
      ].join("\n\n");
      return (
        <>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            {data.items.map((item, index) => (
              <li key={`${index}-${item.misconception}`}>
                <p className="text-ink">{item.misconception}</p>
                <Labelled label={t("ai.misconceptions.sign")}>{item.sign}</Labelled>
                <Labelled label={t("ai.misconceptions.check")}>{item.check}</Labelled>
              </li>
            ))}
          </ol>
          <SummaryList title={t("materials.teacherNote")} items={[data.teacherNote]} />
          <DraftActions text={plain} />
        </>
      );
    },
  },
  {
    id: "worked_example",
    feature: "worked_example",
    titleKey: "ai.worked_example.title",
    introKey: "ai.worked_example.intro",
    buttonKey: "ai.worked_example.button",
    noteKey: "ai.worked_example.note",
    endpoint: "/api/teacher/ai/worked-example",
    payload: topicPayload,
    render: (response, t) => {
      const data = response.data as WorkedExampleDraft;
      const plain = [
        `${t("ai.worked_example.problem")}: ${data.problem}`,
        ...data.steps.map(
          (step, index) =>
            `${index + 1}. ${step.step}\n${t("ai.worked_example.say")}: ${step.say}\n${t("ai.worked_example.watchFor")}: ${step.watchFor}`,
        ),
        `${t("ai.worked_example.answer")}: ${data.answer}`,
        data.teacherNote,
      ].join("\n\n");
      return (
        <>
          <p className="font-medium text-ink">
            <span className="text-ink-2">{t("ai.worked_example.problem")}:</span> {data.problem}
          </p>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            {data.steps.map((step, index) => (
              <li key={`${index}-${step.step}`}>
                <p className="text-ink">{step.step}</p>
                <Labelled label={t("ai.worked_example.say")}>{step.say}</Labelled>
                <Labelled label={t("ai.worked_example.watchFor")}>{step.watchFor}</Labelled>
              </li>
            ))}
          </ol>
          <p className="text-sm text-ink">
            <span className="font-medium">{t("ai.worked_example.answer")}:</span> {data.answer}
          </p>
          <SummaryList title={t("materials.teacherNote")} items={[data.teacherNote]} />
          <DraftActions text={plain} />
        </>
      );
    },
  },
  {
    id: "reading_passage",
    feature: "reading_passage",
    titleKey: "ai.reading_passage.title",
    introKey: "ai.reading_passage.intro",
    buttonKey: "ai.reading_passage.button",
    noteKey: "ai.reading_passage.note",
    endpoint: "/api/teacher/ai/reading-passage",
    payload: topicPayload,
    render: (response, t) => {
      const data = response.data as ReadingPassageDraft;
      const plain = [
        data.title,
        data.passage,
        ...data.questions.map(
          (question, index) => `${index + 1}. ${question.prompt}\n${t("ai.reading_passage.answer")}: ${question.answer}`,
        ),
        data.teacherNote,
      ].join("\n\n");
      return (
        <>
          <p className="font-medium text-ink">{data.title}</p>
          <p className="whitespace-pre-line text-sm text-ink">{data.passage}</p>
          <h3 className="text-sm font-medium text-ink">{t("ai.reading_passage.questions")}</h3>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            {data.questions.map((question, index) => (
              <li key={`${index}-${question.prompt}`}>
                <p className="text-ink">{question.prompt}</p>
                <Labelled label={t("ai.reading_passage.answer")}>{question.answer}</Labelled>
              </li>
            ))}
          </ol>
          <SummaryList title={t("materials.teacherNote")} items={[data.teacherNote]} />
          <DraftActions text={plain} />
        </>
      );
    },
  },
  {
    id: "readability_check",
    feature: "readability_check",
    titleKey: "ai.readability_check.title",
    introKey: "ai.readability_check.intro",
    buttonKey: "ai.readability_check.button",
    noteKey: "ai.readability_check.note",
    endpoint: "/api/teacher/ai/readability-check",
    needsText: true,
    payload: (form) =>
      form.text.trim().length >= 20 ? { classId: form.classId, text: form.text } : null,
    render: (response, t) => {
      const data = response.data as ReadabilityCheckDraft;
      const figures = response.figures;
      const plain = [
        data.summary,
        ...data.hardSentences.map(
          (entry) =>
            `${entry.sentence}\n${t("ai.readability_check.why")}: ${entry.why}\n${t("ai.readability_check.plainer")}: ${entry.plainer}`,
        ),
        ...data.jargon.map((entry) => `${entry.term}: ${entry.plain}`),
        data.teacherNote,
      ].join("\n\n");
      return (
        <>
          <p className="text-sm text-ink">{data.summary}</p>
          {figures ? (
            <>
              <SummaryList
                title={t("ai.readability_check.figures")}
                items={[
                  `${t("ai.readability_check.sentences")}: ${figures.sentences}`,
                  `${t("ai.readability_check.words")}: ${figures.words}`,
                  `${t("ai.readability_check.meanSentenceLength")}: ${figures.meanSentenceLength}`,
                  `${t("ai.readability_check.longSentences")}: ${Math.round(figures.longSentenceShare * 100)}%`,
                  `${t("ai.readability_check.gradeEstimate")}: ${figures.gradeEstimate}`,
                ]}
              />
              <p className="text-sm text-ink-2">{t("ai.readability_check.figuresNote")}</p>
            </>
          ) : null}
          <div>
            <h3 className="text-sm font-medium text-ink">{t("ai.readability_check.hardSentences")}</h3>
            {data.hardSentences.length === 0 ? (
              <p className="mt-1 text-sm text-ink-2">{t("ai.readability_check.none")}</p>
            ) : (
              <ul className="mt-1 space-y-2 text-sm">
                {data.hardSentences.map((entry, index) => (
                  <li key={`${index}-${entry.sentence}`}>
                    <p className="text-ink">{entry.sentence}</p>
                    <Labelled label={t("ai.readability_check.why")}>{entry.why}</Labelled>
                    <Labelled label={t("ai.readability_check.plainer")}>{entry.plainer}</Labelled>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3 className="text-sm font-medium text-ink">{t("ai.readability_check.jargon")}</h3>
            {data.jargon.length === 0 ? (
              <p className="mt-1 text-sm text-ink-2">{t("ai.readability_check.none")}</p>
            ) : (
              <ul className="mt-1 space-y-1 text-sm">
                {data.jargon.map((entry, index) => (
                  <li key={`${index}-${entry.term}`}>
                    <span className="font-medium text-ink">{entry.term}</span>{" "}
                    <span className="text-ink-2">
                      {t("ai.readability_check.plain")}: {entry.plain}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <SummaryList title={t("materials.teacherNote")} items={[data.teacherNote]} />
          <DraftActions text={plain} />
        </>
      );
    },
  },
  {
    id: "word_problems",
    feature: "word_problems",
    titleKey: "ai.word_problems.title",
    introKey: "ai.word_problems.intro",
    buttonKey: "ai.word_problems.button",
    noteKey: "ai.word_problems.note",
    endpoint: "/api/teacher/ai/word-problems",
    payload: topicPayload,
    render: (response, t) => {
      const data = response.data as WordProblemsDraft;
      const plain = [
        data.title,
        ...data.problems.map(
          (problem, index) =>
            `${index + 1}. ${problem.prompt}\n${t("ai.word_problems.steps")}:\n${problem.steps.join("\n")}\n${t("ai.word_problems.answer")}: ${problem.answer}`,
        ),
        data.teacherNote,
      ].join("\n\n");
      return (
        <>
          <p className="font-medium text-ink">{data.title}</p>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            {data.problems.map((problem, index) => (
              <li key={`${index}-${problem.prompt}`}>
                <p className="text-ink">{problem.prompt}</p>
                <p className="text-ink-2">
                  <span className="font-medium text-ink">{t("ai.word_problems.steps")}:</span>
                </p>
                <ol className="list-decimal space-y-1 pl-5 text-ink-2">
                  {problem.steps.map((step, index) => (
                    <li key={`${index}-${step}`}>{step}</li>
                  ))}
                </ol>
                <Labelled label={t("ai.word_problems.answer")}>{problem.answer}</Labelled>
              </li>
            ))}
          </ol>
          <SummaryList title={t("materials.teacherNote")} items={[data.teacherNote]} />
          <DraftActions text={plain} />
        </>
      );
    },
  },
  {
    id: "discussion_questions",
    feature: "discussion_questions",
    titleKey: "ai.discussion_questions.title",
    introKey: "ai.discussion_questions.intro",
    buttonKey: "ai.discussion_questions.button",
    noteKey: "ai.discussion_questions.note",
    endpoint: "/api/teacher/ai/discussion-questions",
    payload: topicPayload,
    render: (response, t) => {
      const data = response.data as DiscussionQuestionsDraft;
      const plain = [
        ...data.questions.map(
          (question, index) =>
            `${index + 1}. ${question.question}\n${t("ai.discussion_questions.followUp")}: ${question.followUp}\n${t("ai.discussion_questions.listenFor")}: ${question.listenFor}`,
        ),
        data.teacherNote,
      ].join("\n\n");
      return (
        <>
          <ol className="list-decimal space-y-2 pl-5 text-sm">
            {data.questions.map((question, index) => (
              <li key={`${index}-${question.question}`}>
                <p className="text-ink">{question.question}</p>
                <Labelled label={t("ai.discussion_questions.followUp")}>{question.followUp}</Labelled>
                <Labelled label={t("ai.discussion_questions.listenFor")}>{question.listenFor}</Labelled>
              </li>
            ))}
          </ol>
          <SummaryList title={t("materials.teacherNote")} items={[data.teacherNote]} />
          <DraftActions text={plain} />
        </>
      );
    },
  },
];

/**
 * One form for drafting classroom materials. The teacher picks a tool, fills
 * the class and the topic (or pastes a text), and gets one draft at a time to
 * check, print or copy. Nothing is saved or published from here.
 */
export function MaterialsStudio({ classes }: { classes: { id: string; name: string }[] }) {
  const { t } = useLanguage();
  const [toolId, setToolId] = useState(TOOLS[0].id);
  const [form, setForm] = useState<FormState>({ classId: classes[0]?.id ?? "", topic: "", notes: "", text: "" });
  const { busy, error, run } = useAiCall<AiResponse>();
  // The result carries the tool and the form it was made from, so a reply that
  // arrives after the teacher has moved on is not shown under something else.
  const [shown, setShown] = useState<{ toolId: string; form: FormState; response: AiResponse } | null>(null);

  const tool = TOOLS.find((entry) => entry.id === toolId) ?? TOOLS[0];
  const sameForm = (a: FormState, b: FormState) =>
    a.classId === b.classId && a.topic === b.topic && a.notes === b.notes && a.text === b.text;
  const result = shown && shown.toolId === tool.id && sameForm(shown.form, form) ? shown.response : null;
  const ready = tool.payload(form) !== null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const payload = tool.payload(form);
    if (!payload) return;
    const response = await run(tool.endpoint, payload);
    if (response) setShown({ toolId: tool.id, form: { ...form }, response });
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="space-y-4 rounded-lg border border-line bg-surface p-4 print:hidden">
        <Field label={t("materials.tool")} htmlFor="materials-tool" required>
          <select
            id="materials-tool"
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
        <p className="text-sm text-ink-2">{t(tool.introKey)}</p>

        <Field label={t("planner.class")} htmlFor="materials-class" required>
          <select
            id="materials-class"
            value={form.classId}
            onChange={(event) => setForm({ ...form, classId: event.target.value })}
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

        {tool.needsText ? (
          <Field label={t("materials.text")} htmlFor="materials-text" hint={t("materials.textHint")} required>
            <textarea
              id="materials-text"
              rows={6}
              maxLength={6000}
              value={form.text}
              onChange={(event) => setForm({ ...form, text: event.target.value })}
              disabled={busy}
              className={inputClasses}
              required
            />
          </Field>
        ) : (
          <>
            <Field label={t("planner.topic")} htmlFor="materials-topic" required>
              <input
                id="materials-topic"
                value={form.topic}
                onChange={(event) => setForm({ ...form, topic: event.target.value })}
                disabled={busy}
                className={inputClasses}
                required
              />
            </Field>
            <Field label={t("planner.notes")} htmlFor="materials-notes">
              <textarea
                id="materials-notes"
                rows={2}
                maxLength={1000}
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
                disabled={busy}
                className={inputClasses}
              />
            </Field>
          </>
        )}

        <Button type="submit" disabled={busy || !form.classId || !ready} aria-busy={busy}>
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
          <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
          {tool.render(result, t)}
          <RateDraft feature={tool.feature} />
        </DraftPanel>
      ) : null}
    </div>
  );
}
