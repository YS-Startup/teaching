"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { AiError, SummaryList } from "@/components/ai/SummaryList";
import { useAiCall } from "@/components/ai/useAiCall";
import type { SpaceInstructionsDraft } from "@/lib/ai/features/space-instructions";
import type { SpaceProblemsDraft } from "@/lib/ai/features/space-problems";
import type { SpaceGuardrails, SpaceProblem } from "@/lib/types";

/** What every AI route returns: the draft, and which provider wrote it. */
interface AiResponse<T> {
  data: T;
  provider: string;
  model: string;
  fallback: boolean;
}

type Draft =
  | { kind: "instructions"; key: string; response: AiResponse<SpaceInstructionsDraft>; used: boolean }
  | { kind: "problems"; key: string; response: AiResponse<SpaceProblemsDraft>; used: boolean };

/**
 * Buttons that draft the coaching instructions and the reference problems of a space. They fill the form; nothing is saved until the teacher saves the space.
 *
 * A reply is shown only under the inputs it was made from: the draft carries
 * a key made of the class, the topic, the guardrails and what the teacher had
 * typed, and it is hidden as soon as any of those change.
 */
export function SpaceDrafts({
  classId,
  topic,
  guardrails,
  onInstructions,
  onProblems,
  title = "",
  instructions = "",
}: {
  classId: string;
  topic: string;
  guardrails: SpaceGuardrails;
  onInstructions: (text: string) => void;
  onProblems: (problems: SpaceProblem[]) => void;
  /** The space's title and instructions as typed so far, when the form has them. */
  title?: string;
  instructions?: string;
}) {
  const { t } = useLanguage();
  const instructionsCall = useAiCall<AiResponse<SpaceInstructionsDraft>>();
  const problemsCall = useAiCall<AiResponse<SpaceProblemsDraft>>();
  const [shown, setShown] = useState<Draft | null>(null);

  // The instructions are left out of the key: using a draft writes them into the form, and the draft
  // must stay on screen to show that it was used.
  const key = JSON.stringify([classId, title, topic, guardrails]);
  const result = shown && shown.key === key ? shown : null;
  const ready = classId !== "" && topic.trim().length >= 3;
  const busy = instructionsCall.busy || problemsCall.busy;

  function payload(): Record<string, unknown> {
    return { classId, title, topic, guardrails, instructions };
  }

  async function draftInstructions() {
    const response = await instructionsCall.run("/api/teacher/ai/space-instructions", payload());
    if (response) setShown({ kind: "instructions", key, response, used: false });
  }

  async function draftProblems() {
    const response = await problemsCall.run("/api/teacher/ai/space-problems", payload());
    if (response) setShown({ kind: "problems", key, response, used: false });
  }

  function markUsed() {
    setShown((current) => (current ? { ...current, used: true } : current));
  }

  const instructionsDraft = result?.kind === "instructions" ? result.response.data : null;
  const problemsDraft = result?.kind === "problems" ? result.response.data : null;

  return (
    <div className="space-y-3 rounded-md border border-line bg-surface-2 p-3">
      <p className="text-sm text-ink-2">{t("ai.space_drafts.hint")}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => void draftInstructions()} disabled={busy || !ready} aria-busy={instructionsCall.busy}>
          {t("ai.space_instructions.button")}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => void draftProblems()} disabled={busy || !ready} aria-busy={problemsCall.busy}>
          {t("ai.space_problems.button")}
        </Button>
      </div>
      <AiError message={instructionsCall.error ?? problemsCall.error} />

      {result && instructionsDraft ? (
        <DraftPanel title={t("ai.space_instructions.title")} note={t("ai.space_instructions.note")}>
          <ProviderNote provider={result.response.provider} model={result.response.model} fallback={result.response.fallback} />
          <p className="whitespace-pre-line text-sm text-ink">{instructionsDraft.instructions}</p>
          <SummaryList title={t("ai.space_instructions.rationale")} items={[instructionsDraft.rationale]} />
          <SummaryList title={t("ai.classroom.teacherNote")} items={[instructionsDraft.teacherNote]} />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              onClick={() => {
                onInstructions(instructionsDraft.instructions);
                markUsed();
              }}
            >
              {t("ai.space_instructions.use")}
            </Button>
            {result.used ? (
              <p role="status" className="text-sm text-good-ink">
                {t("ai.space_instructions.used")}
              </p>
            ) : null}
          </div>
          <RateDraft feature="space_instructions" />
        </DraftPanel>
      ) : null}

      {result && problemsDraft ? (
        <DraftPanel title={t("ai.space_problems.title")} note={t("ai.space_problems.note")}>
          <ProviderNote provider={result.response.provider} model={result.response.model} fallback={result.response.fallback} />
          <ol className="list-decimal space-y-3 pl-5 text-sm">
            {problemsDraft.problems.map((problem) => (
              <li key={problem.id}>
                <p className="font-medium text-ink">{problem.prompt}</p>
                <p className="text-ink-2">
                  <span className="font-medium text-ink">{t("ai.space_problems.keywords")}:</span>{" "}
                  {problem.keywords.join(", ")}
                </p>
                <SummaryList title={t("ai.space_problems.hints")} items={problem.hints} />
                <SummaryList title={t("ai.space_problems.steps")} items={problem.steps} />
                <p className="text-ink-2">
                  <span className="font-medium text-ink">{t("ai.space_problems.answer")}:</span> {problem.answer}
                </p>
              </li>
            ))}
          </ol>
          <SummaryList title={t("ai.classroom.teacherNote")} items={[problemsDraft.teacherNote]} />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              onClick={() => {
                onProblems(problemsDraft.problems);
                markUsed();
              }}
            >
              {t("ai.space_problems.use")}
            </Button>
            {result.used ? (
              <p role="status" className="text-sm text-good-ink">
                {t("ai.space_problems.used")}
              </p>
            ) : null}
          </div>
          <RateDraft feature="space_problems" />
        </DraftPanel>
      ) : null}
    </div>
  );
}
