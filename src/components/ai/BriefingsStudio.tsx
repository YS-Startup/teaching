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
import type { EwBriefingDraft } from "@/lib/ai/features/ew-briefing";
import type { EquityQuestionsDraft } from "@/lib/ai/features/equity-questions";
import type { AiUseReportDraft } from "@/lib/ai/features/ai-use-report";
import type { StaffBriefingDraft } from "@/lib/ai/features/staff-briefing";

type Translate = (key: DictKey, vars?: Record<string, string | number>) => string;

/** What every AI route returns: the draft, and which provider wrote it. */
interface AiResponse {
  data: unknown;
  provider: string;
  model: string;
  fallback: boolean;
  /** Only the AI use report names the school beside the draft. */
  schoolName?: string;
}

interface FormState {
  topic: string;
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
  /** True for the one tool that needs a topic as well. */
  needsTopic?: boolean;
  payload: (form: FormState) => Record<string, unknown>;
  /**
   * Shows the draft. The server has already checked the shape of `data`
   * against the feature's validator, so each tool names its own type here.
   */
  render: (response: AiResponse, t: Translate) => ReactNode;
}

/** The five topics a staff briefing can be about. The value is what the provider is given. */
const TOPICS: { value: string; labelKey: DictKey }[] = [
  { value: "how the study partner's guardrails work", labelKey: "ai.staff_briefing.topic.guardrails" },
  { value: "AI-use statements", labelKey: "ai.staff_briefing.topic.statements" },
  { value: "reviewing AI drafts", labelKey: "ai.staff_briefing.topic.reviewing" },
  { value: "talking with families about AI", labelKey: "ai.staff_briefing.topic.families" },
  { value: "what the audit log shows", labelKey: "ai.staff_briefing.topic.audit" },
];

const TOOLS: Tool[] = [
  {
    id: "ew_briefing",
    feature: "ew_briefing",
    titleKey: "ai.ew_briefing.title",
    introKey: "ai.ew_briefing.intro",
    buttonKey: "ai.ew_briefing.button",
    noteKey: "ai.ew_briefing.note",
    endpoint: "/api/leader/ai/ew-briefing",
    payload: () => ({}),
    render: (response, t) => {
      const data = response.data as EwBriefingDraft;
      const plain = [
        data.headline,
        data.picture,
        `${t("ai.ew_briefing.changes")}: ${data.changes.join(" ")}`,
        `${t("ai.ew_briefing.gaps")}: ${data.gaps.join(" ")}`,
        `${t("ai.ew_briefing.questions")}: ${data.questions.join(" ")}`,
      ].join("\n\n");
      return (
        <>
          <p className="font-medium text-ink">{data.headline}</p>
          <SummaryList title={t("ai.ew_briefing.picture")} items={[data.picture]} />
          <SummaryList title={t("ai.ew_briefing.changes")} items={data.changes} />
          <SummaryList title={t("ai.ew_briefing.gaps")} items={data.gaps} />
          <SummaryList title={t("ai.ew_briefing.questions")} items={data.questions} />
          <CopyDraftButton text={plain} />
        </>
      );
    },
  },
  {
    id: "equity_questions",
    feature: "equity_questions",
    titleKey: "ai.equity_questions.title",
    introKey: "ai.equity_questions.intro",
    buttonKey: "ai.equity_questions.button",
    noteKey: "ai.equity_questions.note",
    endpoint: "/api/leader/ai/equity-questions",
    payload: () => ({}),
    render: (response, t) => {
      const data = response.data as EquityQuestionsDraft;
      const plain = [
        `${t("ai.equity_questions.observations")}: ${data.observations.join(" ")}`,
        `${t("ai.equity_questions.questions")}: ${data.questions.join(" ")}`,
        `${t("ai.equity_questions.whatToCheck")}: ${data.whatToCheck.join(" ")}`,
        data.caution,
      ].join("\n\n");
      return (
        <>
          <SummaryList title={t("ai.equity_questions.observations")} items={data.observations} />
          <SummaryList title={t("ai.equity_questions.questions")} items={data.questions} />
          <SummaryList title={t("ai.equity_questions.whatToCheck")} items={data.whatToCheck} />
          <SummaryList title={t("ai.equity_questions.caution")} items={[data.caution]} />
          <CopyDraftButton text={plain} />
        </>
      );
    },
  },
  {
    id: "ai_use_report",
    feature: "ai_use_report",
    titleKey: "ai.ai_use_report.title",
    introKey: "ai.ai_use_report.intro",
    buttonKey: "ai.ai_use_report.button",
    noteKey: "ai.ai_use_report.note",
    endpoint: "/api/leader/ai/ai-use-report",
    payload: () => ({}),
    render: (response, t) => {
      const data = response.data as AiUseReportDraft;
      const plain = [
        data.title,
        ...data.sections.map((section) => `${section.heading}\n${section.body}`),
        `${t("ai.ai_use_report.whatToReview")}: ${data.whatToReview.join(" ")}`,
      ].join("\n\n");
      return (
        <>
          {response.schoolName ? <p className="text-sm text-ink-2">{response.schoolName}</p> : null}
          <p className="font-medium text-ink">{data.title}</p>
          {data.sections.map((section) => (
            <div key={section.heading}>
              <h3 className="text-sm font-medium text-ink">{section.heading}</h3>
              <p className="mt-1 text-sm text-ink">{section.body}</p>
            </div>
          ))}
          <SummaryList title={t("ai.ai_use_report.whatToReview")} items={data.whatToReview} />
          <CopyDraftButton text={plain} />
        </>
      );
    },
  },
  {
    id: "staff_briefing",
    feature: "staff_briefing",
    titleKey: "ai.staff_briefing.title",
    introKey: "ai.staff_briefing.intro",
    buttonKey: "ai.staff_briefing.button",
    noteKey: "ai.staff_briefing.note",
    endpoint: "/api/leader/ai/staff-briefing",
    needsTopic: true,
    payload: (form) => ({ topic: form.topic }),
    render: (response, t) => {
      const data = response.data as StaffBriefingDraft;
      const plain = [
        data.title,
        `${t("ai.staff_briefing.minutes", { minutes: data.minutes })}`,
        data.talkingPoints.join("\n"),
        `${t("ai.staff_briefing.do")}: ${data.do.join(" ")}`,
        `${t("ai.staff_briefing.dont")}: ${data.dont.join(" ")}`,
        `${t("ai.staff_briefing.question")}: ${data.question}`,
      ].join("\n\n");
      return (
        <>
          <p className="font-medium text-ink">{data.title}</p>
          <p className="text-sm text-ink-2">{t("ai.staff_briefing.minutes", { minutes: data.minutes })}</p>
          <SummaryList title={t("ai.staff_briefing.talkingPoints")} items={data.talkingPoints} />
          <SummaryList title={t("ai.staff_briefing.do")} items={data.do} />
          <SummaryList title={t("ai.staff_briefing.dont")} items={data.dont} />
          <SummaryList title={t("ai.staff_briefing.question")} items={[data.question]} />
          <CopyDraftButton text={plain} />
        </>
      );
    },
  },
];

/**
 * One form for the leader's briefings: the early-warning briefing, the equity
 * review questions, the AI use report and the staff briefing. The leader picks
 * a tool, fills the one field a staff briefing needs, and gets one draft at a
 * time to check, copy or take to a meeting. Nothing is saved, published or
 * sent from here.
 */
export function BriefingsStudio(_props: Record<string, never>) {
  const { t } = useLanguage();
  const [toolId, setToolId] = useState(TOOLS[0].id);
  const [form, setForm] = useState<FormState>({ topic: TOPICS[0].value });
  const { busy, error, run } = useAiCall<AiResponse>();
  // The result carries the tool and the form it was made from, so a reply that
  // arrives after the leader has moved on is not shown under something else.
  const [shown, setShown] = useState<{ toolId: string; form: FormState; response: AiResponse } | null>(null);

  const tool = TOOLS.find((entry) => entry.id === toolId) ?? TOOLS[0];
  const sameForm = (a: FormState, b: FormState) => a.topic === b.topic;
  const result = shown && shown.toolId === tool.id && sameForm(shown.form, form) ? shown.response : null;
  const ready = !tool.needsTopic || form.topic.trim().length >= 3;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    const response = await run(tool.endpoint, tool.payload(form));
    if (response) setShown({ toolId: tool.id, form: { ...form }, response });
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="space-y-4 rounded-lg border border-line bg-surface p-4 print:hidden">
        <Field label={t("ai.briefings.tool")} htmlFor="briefings-tool" required>
          <select
            id="briefings-tool"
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

        {tool.needsTopic ? (
          <Field label={t("ai.staff_briefing.topic")} htmlFor="briefings-topic" required>
            <select
              id="briefings-topic"
              value={form.topic}
              onChange={(event) => setForm({ topic: event.target.value })}
              disabled={busy}
              className={inputClasses}
            >
              {TOPICS.map((topic) => (
                <option key={topic.value} value={topic.value}>
                  {t(topic.labelKey)}
                </option>
              ))}
            </select>
          </Field>
        ) : null}

        <Button type="submit" disabled={busy || !ready} aria-busy={busy}>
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
