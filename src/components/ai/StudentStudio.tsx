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
import type { FeedbackFlag } from "@/lib/domain/feedback-language";
import type { ConferencePointsDraft } from "@/lib/ai/features/conference-points";
import type { ReportCommentDraft } from "@/lib/ai/features/report-comment";

type Translate = (key: DictKey, vars?: Record<string, string | number>) => string;

interface StudentOption {
  id: string;
  name: string;
}

/** What every AI route of this studio returns: the draft, which provider wrote it, and any wording flags. */
interface AiResponse {
  data: unknown;
  provider: string;
  model: string;
  fallback: boolean;
  flags?: FeedbackFlag[];
}

interface Tool {
  id: string;
  /** The feature name in the audit log, for the rating. */
  feature: string;
  titleKey: DictKey;
  introKey: DictKey;
  buttonKey: DictKey;
  noteKey: DictKey;
  path: string;
  /** Shows the draft. The server has checked the shape of `data`, so each tool names its own type. */
  render: (response: AiResponse, t: Translate) => ReactNode;
}

function plainText(data: ConferencePointsDraft, t: Translate): string {
  const block = (title: string, items: string[]) =>
    items.length === 0 ? "" : `${title}\n${items.map((item) => `- ${item}`).join("\n")}`;
  return [
    block(t("ai.conference_points.goingWell"), data.goingWell),
    block(t("ai.conference_points.toDiscuss"), data.toDiscuss),
    block(t("ai.conference_points.questionsToAsk"), data.questionsToAsk),
    block(t("ai.conference_points.nextSteps"), data.nextSteps),
  ]
    .filter(Boolean)
    .join("\n\n");
}

const TOOLS: Tool[] = [
  {
    id: "conference_points",
    feature: "conference_points",
    titleKey: "ai.conference_points.title",
    introKey: "ai.conference_points.intro",
    buttonKey: "ai.conference_points.button",
    noteKey: "ai.conference_points.note",
    path: "conference-points",
    render: (response, t) => {
      const data = response.data as ConferencePointsDraft;
      return (
        <>
          <SummaryList title={t("ai.conference_points.goingWell")} items={data.goingWell} />
          <SummaryList title={t("ai.conference_points.toDiscuss")} items={data.toDiscuss} />
          <SummaryList title={t("ai.conference_points.questionsToAsk")} items={data.questionsToAsk} />
          <SummaryList title={t("ai.conference_points.nextSteps")} items={data.nextSteps} />
          <SummaryList title={t("ai.conference_points.caution")} items={[data.caution]} />
          <CopyDraftButton text={plainText(data, t)} />
        </>
      );
    },
  },
  {
    id: "report_comment",
    feature: "report_comment",
    titleKey: "ai.report_comment.title",
    introKey: "ai.report_comment.intro",
    buttonKey: "ai.report_comment.button",
    noteKey: "ai.report_comment.note",
    path: "report-comment",
    render: (response, t) => {
      const data = response.data as ReportCommentDraft;
      const flags = response.flags ?? [];
      const plain = [
        data.comment,
        `${t("ai.report_comment.strengths")}: ${data.strengths}`,
        `${t("ai.report_comment.nextStep")}: ${data.nextStep}`,
      ]
        .filter(Boolean)
        .join("\n\n");
      return (
        <>
          <p className="text-ink">{data.comment}</p>
          <SummaryList title={t("ai.report_comment.strengths")} items={[data.strengths]} />
          <SummaryList title={t("ai.report_comment.nextStep")} items={[data.nextStep]} />
          {flags.length > 0 ? (
            <div>
              <h3 className="text-sm font-medium text-ink">{t("ai.flags")}</h3>
              <p className="mt-1 text-sm text-ink-2">{t("ai.report_comment.flagged", { count: flags.length })}</p>
              <ul className="mt-1 space-y-2">
                {flags.map((flag) => (
                  <li key={`${flag.kind}-${flag.phrase}`} className="rounded-md border border-line bg-surface p-2 text-sm">
                    <p className="font-medium text-ink">
                      {t(`ai.flag.${flag.kind}` as DictKey)}: “{flag.phrase}”
                    </p>
                    <p className="mt-1 text-ink-2">{flag.why}</p>
                    <p className="mt-1 text-ink">{flag.suggestion}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <SummaryList title={t("ai.teacherNote")} items={[data.teacherNote]} />
          <CopyDraftButton text={plain} />
        </>
      );
    },
  },
];

/**
 * One form for the tools that work on one student of a class. The teacher
 * picks a tool and a student and gets one draft at a time to read, change or
 * copy. Nothing is saved or sent from here.
 */
export function StudentStudio({ classId, students }: { classId: string; students: StudentOption[] }) {
  const { t } = useLanguage();
  const [toolId, setToolId] = useState(TOOLS[0].id);
  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const { busy, error, run } = useAiCall<AiResponse>();
  // The result carries the tool and the student it was made for, so a reply
  // that arrives after the teacher has moved on is not shown under someone else.
  const [shown, setShown] = useState<{ toolId: string; studentId: string; response: AiResponse } | null>(null);

  if (students.length === 0) {
    return <p className="mt-4 border-t border-line pt-4 text-sm text-ink-2">{t("assessment.noStudents")}</p>;
  }

  const tool = TOOLS.find((entry) => entry.id === toolId) ?? TOOLS[0];
  const result = shown && shown.toolId === tool.id && shown.studentId === studentId ? shown.response : null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!studentId) return;
    const response = await run(`/api/teacher/classes/${encodeURIComponent(classId)}/${tool.path}`, { studentId });
    if (response) setShown({ toolId: tool.id, studentId, response });
  }

  return (
    <div className="mt-4 space-y-4 border-t border-line pt-4">
      <form onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("assessment.tool")} htmlFor="student-studio-tool">
            <select
              id="student-studio-tool"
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
          <Field label={t("assessment.student")} htmlFor="student-studio-student">
            <select
              id="student-studio-student"
              value={studentId}
              onChange={(event) => setStudentId(event.target.value)}
              disabled={busy}
              className={inputClasses}
            >
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <p className="text-sm text-ink-2">{t(tool.introKey)}</p>
        <Button type="submit" variant="secondary" disabled={busy || !studentId} aria-busy={busy}>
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
