import { ENDS_WITH_QUESTION, QUESTION_START, STRONG_MARKERS } from "./scaffold";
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

/**
 * Does the message state the problem's answer as the student's own answer?
 * A question that merely quotes the problem ("What is 1/2 + 1/4?") does not,
 * even though it contains the text of another problem's answer.
 */
export function statesAnswer(message: string, problem: SpaceProblem): boolean {
  if (!attemptIsCorrect(message, problem)) return false;
  const text = message.trim();
  if (ENDS_WITH_QUESTION.test(text)) return false;
  if (QUESTION_START.test(text) && !STRONG_MARKERS.test(text) && !text.includes("=")) return false;
  return true;
}

/** Is the problem named in the text, by any of its keywords? */
export function mentionsProblem(problem: SpaceProblem, text: string): boolean {
  const haystack = ` ${compact(text)} `;
  return problem.keywords.some((keyword) => {
    const needle = ` ${compact(keyword)} `;
    return needle.trim().length > 0 && haystack.includes(needle);
  });
}

export interface ConversationTurn {
  role: string;
  content: string;
}

interface Span {
  start: number;
  end: number;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Where `needle` appears in `text`, ignoring case and the spaces between its words. */
function occurrences(text: string, needle: string): Span[] {
  const tokens = needle.trim().split(/\s+/).filter(Boolean).map(escapeRegExp);
  if (tokens.length === 0) return [];
  const pattern = new RegExp(tokens.join("\\s*"), "gi");
  const found: Span[] = [];
  let match = pattern.exec(text);
  while (match !== null) {
    found.push({ start: match.index, end: match.index + match[0].length });
    if (match[0].length === 0) pattern.lastIndex += 1;
    match = pattern.exec(text);
  }
  return found;
}

function distance(a: Span, b: Span): number {
  if (a.start < b.end && b.start < a.end) return 0;
  return Math.min(Math.abs(a.start - b.end), Math.abs(b.start - a.end));
}

/** The numbers and fractions in a problem's prompt, such as "1/2" and "1/4". */
function promptNumbers(problem: SpaceProblem): string[] {
  return problem.prompt.match(/\d+\/\d+|\d+(?:\.\d+)?/g) ?? [];
}

/**
 * The problems a student's messages answer correctly, in the order first
 * solved. A message can state more than one problem's answer, because one
 * answer sometimes appears inside another problem ("1/2 + 1/4" contains
 * "1/2"), so a problem is counted only when the message is about it:
 *
 * 1. when the message names problems, an answer counts for the problem whose
 *    name is nearest to it, and only if no other named problem is as near;
 * 2. otherwise the problem the previous turn was about counts when the message
 *    states its answer;
 * 3. otherwise an answer written as the result of a sum counts for a problem
 *    when the message also uses a number from that problem's prompt, and no
 *    other problem's answer is written as a result.
 *
 * The last rule is a fallback for a bare "2/4 + 1/4 = 3/4" after a hint that
 * does not repeat the problem. With nothing to go on, a wrong answer to one
 * problem that happens to equal another problem's answer is still not told
 * apart from a right one.
 */
export function solvedProblems(problems: SpaceProblem[], turns: ConversationTurn[]): SpaceProblem[] {
  const solved = new Map<string, SpaceProblem>();
  turns.forEach((turn, index) => {
    if (turn.role !== "student") return;
    const message = turn.content;

    // Where each problem's name appears, and which problem is nearest to each answer.
    const names = problems.map((problem) => ({
      problem,
      spans: problem.keywords.flatMap((keyword) => occurrences(message, keyword)),
    }));
    const named = names.filter((entry) => entry.spans.length > 0);
    if (named.length > 0) {
      for (const entry of named) {
        if (!statesAnswer(message, entry.problem)) continue;
        const solvedHere = occurrences(message, entry.problem.answer).some((answer) => {
          const nearest = named
            .map((other) => ({
              problem: other.problem,
              distance: Math.min(...other.spans.map((span) => distance(answer, span))),
            }))
            .sort((a, b) => a.distance - b.distance);
          if (nearest.length === 1) return true;
          // As near to another problem's name, or nearer: the answer is not this problem's alone.
          return nearest[0].problem === entry.problem && nearest[1].distance > nearest[0].distance;
        });
        if (solvedHere) solved.set(entry.problem.id, entry.problem);
      }
      return;
    }

    const before = turns[index - 1]?.content ?? "";
    const inPlay = selectProblem(problems, `${before} ${message}`);
    if (inPlay) {
      if (statesAnswer(message, inPlay)) solved.set(inPlay.id, inPlay);
      return;
    }

    // What follows each "=" in the message.
    const results = message.split("=").slice(1);
    const asResult = problems.filter(
      (problem) =>
        statesAnswer(message, problem) &&
        results.some((part) => attemptIsCorrect(part, problem)) &&
        promptNumbers(problem).some((number) => message.includes(number)),
    );
    if (asResult.length === 1) solved.set(asResult[0].id, asResult[0]);
  });
  return [...solved.values()];
}
