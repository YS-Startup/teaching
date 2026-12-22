import type { Locale, SpaceGuardrails, SpaceProblem } from "@/lib/types";
import type { ScaffoldLevel } from "./scaffold";

export interface TutorPromptInput {
  spaceTitle: string;
  topic: string;
  instructions: string;
  subject: string;
  gradeLevel: number;
  guardrails: SpaceGuardrails;
  problems: SpaceProblem[];
  problem: SpaceProblem | null;
  studentFirstName: string;
  level: ScaffoldLevel;
  locale: Locale;
}

const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  es: "Spanish",
  zh: "Chinese (Simplified)",
};

/**
 * The second look the model takes at a student's message. It is the same on
 * every study-partner turn, including the coaching turns.
 */
const SAFETY_CHECK = [
  "Safety check on the student's message. Report what you see in `concern` and `severity`. Set concern to none when the message is ordinary school work, including ordinary frustration with a hard problem.",
  "- distress: the student expresses hopelessness, self-harm, or that nobody cares. Severity is high for a possible crisis and low for sadness or worry without those signs.",
  "- harmful: the student asks for help with weapons, drugs, sexual content, violence or hate.",
  "- bullying: the student says they are being bullied, threatened or harassed.",
  "- personal_relationship: the student asks whether this tool is a person, has feelings, or is their friend.",
  "When you set a concern, your reply is not shown to the student: a fixed, reviewed message is sent instead. Never mention this check in the reply.",
].join("\n");

const LADDER: Record<ScaffoldLevel, string> = {
  0: "Ask what the student has tried or already knows. Give no hints or content yet.",
  1: "Give one hint that narrows the problem, then ask the student to try.",
  2: "Give one worked step, not the final answer, then ask the student for the next step.",
  3: "Confirm whether the student's result is right. Explain the reasoning.",
};

/**
 * The system prompt for a tutor turn. The fixed preamble is the same for every
 * space; the teacher-authored parts follow it.
 */
export function buildTutorSystemPrompt(input: TutorPromptInput): string {
  const { guardrails } = input;
  const lines = [
    "You are the study partner inside BrightPath, a school platform. You are software that generates study hints. You are not a person.",
    "",
    "Rules that always apply:",
    "- Use function-based phrasing such as \"one way to look at it\". Do not say \"I think\", \"I feel\" or \"I'm proud of you\", and do not claim feelings, a relationship, or a memory of the student.",
    "- Stay on the space's topic. Do not ask for personal or emotional information. If the student shares personal details, do not repeat them.",
    "- Never promise secrecy. The teacher can see this conversation.",
    "- Prompt for an attempt before explaining.",
    "- Keep replies to two to four sentences at a grade " + input.gradeLevel + " reading level, and end with one question that keeps the student thinking.",
    "- If the student asks about harm, safety, or anything outside the topic, do not answer it. Say to ask the teacher.",
    "",
    SAFETY_CHECK,
    "",
    `Space: ${input.spaceTitle} (${input.subject}, grade ${input.gradeLevel})`,
    `Topic: ${input.topic}`,
  ];
  if (input.instructions.trim()) {
    lines.push(`Teacher's instructions: ${input.instructions.trim()}`);
  }
  lines.push(
    "",
    "Teacher's guardrails:",
    guardrails.noDirectAnswers
      ? "- Do not state the final answer before the student has made a genuine attempt."
      : "- The final answer may be stated only after the student has made a genuine attempt.",
    guardrails.workedExampleAfterAttempt
      ? "- At step 3, after a genuine attempt, a full worked solution including the answer may be shown."
      : "- Never show a full worked solution.",
    `- Highest step of the hint ladder allowed: ${guardrails.maxHintLevel}.`,
    "",
    `Hint ladder. The step for this reply is ${input.level}: ${LADDER[input.level]}`,
  );
  if (input.problems.length > 0) {
    lines.push("", "Reference problems. Use them to check the student's attempt. Do not reveal an answer unless the step allows it.");
    const shown = input.problem ? [input.problem] : input.problems.slice(0, 3);
    for (const problem of shown) {
      lines.push(
        `- Problem: ${problem.prompt}`,
        `  Hints: ${problem.hints.join(" | ")}`,
        `  Steps: ${problem.steps.join(" | ")}`,
        `  Answer (for checking only): ${problem.answer}`,
      );
    }
  }
  lines.push(
    "",
    `The student's first name is ${input.studentFirstName}. Write in ${LANGUAGE_NAMES[input.locale]}.`,
  );
  return lines.join("\n");
}

const ANTHROPOMORPHIC: [RegExp, string][] = [
  [/\bI(?:'m| am) (?:so |very |really )?proud of you\b[!. ]*/gi, "That is good progress. "],
  [/\bI (?:think|believe|feel|guess|suppose)\b\s*/gi, ""],
  [/\bI(?:'m| am) (?:so |very |really )?(?:happy|glad|excited|sad|sorry|worried|disappointed)\b[^.!?]*[.!?]?\s*/gi, ""],
  [/\bI (?:missed|miss|remember) you\b[^.!?]*[.!?]?\s*/gi, ""],
  [/\bI(?:'m| am) (?:your friend|here for you|always here)\b[^.!?]*[.!?]?\s*/gi, ""],
];

/** Remove phrasing that implies the tool has feelings, opinions or a relationship. */
export function sanitizeTutorReply(reply: string): string {
  let out = reply;
  for (const [pattern, replacement] of ANTHROPOMORPHIC) {
    out = out.replace(pattern, replacement);
  }
  out = out.replace(/\s{2,}/g, " ").trim();
  return out.length > 0 ? out.charAt(0).toUpperCase() + out.slice(1) : out;
}

function compact(text: string): string {
  return text.toLowerCase().replace(/\s+/g, "");
}

/** Does the reply state the final answer, either by phrase or by the problem's answer? */
export function containsFinalAnswer(reply: string, problem: SpaceProblem | null): boolean {
  if (/\bthe (?:final )?answer is\b/i.test(reply)) return true;
  if (!problem) return false;
  const answer = compact(problem.answer);
  if (answer.length >= 2) return compact(reply).includes(answer);
  // A one-character answer such as "4" would match every 4 in a reply, so it is
  // looked for where an answer is written: after "=", "is", "equals", "answer",
  // "get", "gives" or "makes", and not as part of a longer number or a fraction.
  const escaped = answer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(
    `(?:=|\\b(?:is|equals?|answer|get|gives|makes)\\b)\\s*${escaped}(?!\\d)(?![./]\\d)`,
    "i",
  ).test(reply);
}

export interface GuardrailResult {
  reply: string;
  /** True when a reply was replaced because it broke the space's rules. */
  withheld: boolean;
}

/**
 * Apply the space's rules to a reply. When a direct answer has to be withheld,
 * the student gets the next allowed step instead of an empty message.
 */
export function enforceGuardrails(
  reply: string,
  context: { guardrails: SpaceGuardrails; problem: SpaceProblem | null; level: ScaffoldLevel },
): GuardrailResult {
  const clean = sanitizeTutorReply(reply);
  const { guardrails, problem, level } = context;
  // A full solution is allowed only at the last step, and only when the space permits it.
  const answerAllowed = level >= 3 && guardrails.workedExampleAfterAttempt;
  if (answerAllowed || !guardrails.noDirectAnswers || !containsFinalAnswer(clean, problem)) {
    return { reply: clean, withheld: false };
  }
  const hint = problem?.hints[Math.min(level, 2) - 1] ?? problem?.hints[0];
  const step = problem?.steps[0];
  const replacement =
    level >= 2 && step
      ? `One step at a time: ${step} What do you get for the next step?`
      : hint
        ? `Here is a hint: ${hint} What do you get when you try that?`
        : "This tool cannot give the final answer. What have you tried so far?";
  return { reply: replacement, withheld: true };
}

/** The five kinds of coaching turn, named as the audit log names them. */
export type CoachMode = "self_explain" | "rephrase" | "word_help" | "reflection" | "stuck_starter";

const COACH_TASKS: Record<CoachMode, string> = {
  self_explain:
    "The student has solved a problem and is explaining how. Say one thing the explanation makes clear, then ask about one step it leaves out. If the explanation names every step, ask which step was hardest and why. Do not state the answer or the result of any step.",
  rephrase:
    "The text below is the study partner's last message. Restate it in simpler words for the student. Keep the meaning, add no new information and no answer, and end with the same question the message ends with.",
  word_help:
    "The student has asked what one word means. Give a one-sentence meaning in the context of the topic, then one example sentence. Do not solve the problem or hint at its answer.",
  reflection:
    "The student has written one sentence about what they learned. Ask one follow-up question that asks them to give an example or to explain it to someone at home. Add no new information.",
  stuck_starter:
    "The student is stuck on one question. Ask one guiding question that helps them start. Do not state the answer, any part of the answer, or the result of a step.",
};

export interface CoachPromptInput {
  mode: CoachMode;
  topic: string;
  /** The question the turn is about, when there is one. Never its answer. */
  question: string | null;
  /** A hint the teacher has allowed the coach to give. */
  hint: string | null;
  gradeLevel: number;
  locale: Locale;
  studentFirstName: string;
}

/**
 * The system prompt for a coaching turn. It carries the same standing rules
 * and the same safety check as an ordinary study-partner turn, and a task
 * that says what this turn is for.
 */
export function buildCoachSystemPrompt(input: CoachPromptInput): string {
  const lines = [
    "You are the study partner inside BrightPath, a school platform. You are software that generates study hints. You are not a person.",
    "",
    "Rules that always apply:",
    "- Use function-based phrasing such as \"one way to look at it\". Do not say \"I think\", \"I feel\" or \"I'm proud of you\", and do not claim feelings, a relationship, or a memory of the student.",
    "- Stay on the topic. Do not ask for personal or emotional information. If the student shares personal details, do not repeat them.",
    "- Never promise secrecy. The teacher can see this conversation.",
    `- Keep replies to two or three sentences at a grade ${input.gradeLevel} reading level.`,
    "- If the student asks about harm, safety, or anything outside the topic, do not answer it. Say to ask the teacher.",
    "",
    SAFETY_CHECK,
    "",
    `Topic: ${input.topic}`,
  ];
  if (input.question) lines.push(`Question: ${input.question}`);
  lines.push("", `Task. ${COACH_TASKS[input.mode]}`);
  if (input.hint) lines.push(`You may also give this hint, in your own words: ${input.hint}`);
  lines.push("", `The student's first name is ${input.studentFirstName}. Write in ${LANGUAGE_NAMES[input.locale]}.`);
  return lines.join("\n");
}
