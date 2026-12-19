import type { SpaceProblem } from "@/lib/types";

function compact(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9/]+/g, " ").trim();
}

/**
 * Pick the reference problem a turn is about by keyword overlap. Returns null
 * when nothing matches, so the tutor falls back to general scaffolding.
 */
export function selectProblem(problems: SpaceProblem[], text: string): SpaceProblem | null {
  if (problems.length === 0) return null;
  const haystack = ` ${compact(text)} `;
  let best: SpaceProblem | null = null;
  let bestScore = 0;
  for (const problem of problems) {
    let score = 0;
    for (const keyword of problem.keywords) {
      const needle = ` ${compact(keyword)} `;
      if (needle.trim().length > 0 && haystack.includes(needle)) score += 1;
    }
    if (score > bestScore) {
      best = problem;
      bestScore = score;
    }
  }
  return best;
}

/** Is the student's stated answer the same as the problem's answer? */
export function attemptIsCorrect(message: string, problem: SpaceProblem | null): boolean {
  if (!problem) return false;
  const answer = problem.answer.toLowerCase().replace(/\s+/g, "");
  if (answer.length === 0) return false;
  return message.toLowerCase().replace(/\s+/g, "").includes(answer);
}
