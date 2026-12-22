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

/**
 * The same phrases as a model writes them in Simplified Chinese, for the turns
 * that answer in Chinese. “我” is matched only where it starts what the tool
 * says: not in “我们”, and not in “自我” or “忘我”. As in English, the rest of
 * the sentence is taken with the phrase, so that nothing is left dangling.
 */
const ANTHROPOMORPHIC_ZH: [RegExp, string][] = [
  [/(?<![自忘大唯])我(?!们)(?:为|替)你(?:的[^，。！？!?\n]{0,8})?(?:感到|觉得)?(?:非常|特别|十分|很|真|好|太)?(?:骄傲|自豪|欣慰|高兴|开心)[，。！？!?、；;…\s]*/g, "这是很好的进步。"],
  [/(?<![自忘大唯])我(?!们)(?:觉得|认为|以为|猜想|感觉)(?:，|,)?/g, ""],
  [
    /(?<![自忘大唯])我(?!们)(?:现在|今天|此刻|真的|真是|非常|特别|十分|很|好|太|有点|有些|感到|觉得|感觉)*?(?:高兴|开心|快乐|兴奋|难过|伤心|抱歉|担心|失望)[^。！？!?\n]*[。！？!?]?/g,
    "",
  ],
  [/(?<![自忘大唯])我(?!们)(?:很|好|真|非常|特别|十分|太)?(?:想念|思念|惦记|记得|记住|不会忘记|没忘记|没有忘记)你[^。！？!?\n]*[。！？!?]?/g, ""],
  [/(?<![自忘大唯])我(?!们)(?:是|愿意做|愿意当|想做|会做|可以是|能当)(?:你的|你最好的|你唯一的)?(?:朋友|好朋友|伙伴|闺蜜)[^。！？!?\n]*[。！？!?]?/g, ""],
  [
    /(?<![自忘大唯])我(?!们)(?:(?:会|将)?(?:一直|永远|始终|永远都|总会)(?:(?:陪|陪伴|陪着|支持)你|在你(?:身边|身旁|左右)|在这里)|(?:会|将)(?:陪|陪伴|陪着)你)[^。！？!?\n]*[。！？!?]?/g,
    "",
  ],
];

/** Is the phrase that starts at `index` inside a quotation, which is the student's or a poem's words? */
function insideQuote(text: string, index: number): boolean {
  const before = text.slice(0, index);
  const opened = (before.match(/[“「]/g) ?? []).length - (before.match(/[”」]/g) ?? []).length;
  return opened > 0;
}

/** Remove phrasing that implies the tool has feelings, opinions or a relationship. */
export function sanitizeTutorReply(reply: string): string {
  let out = reply;
  for (const [pattern, replacement] of ANTHROPOMORPHIC) {
    out = out.replace(pattern, replacement);
  }
  // A Chinese phrase the coach quotes from the student is the student's, not the tool's: a
  // passage that says “我觉得” keeps its words when the reply quotes it.
  for (const [pattern, replacement] of ANTHROPOMORPHIC_ZH) {
    out = out.replace(pattern, (match: string, ...rest: unknown[]) =>
      insideQuote(out, rest[rest.length - 2] as number) ? match : replacement,
    );
  }
  out = out.replace(/\s{2,}/g, " ").trim();
  return out.length > 0 ? out.charAt(0).toUpperCase() + out.slice(1) : out;
}

function compact(text: string): string {
  return text.toLowerCase().replace(/\s+/g, "");
}

/** Does the reply state the final answer, either by phrase or by the problem's answer? */
export function containsFinalAnswer(reply: string, problem: SpaceProblem | null): boolean {
  // The Chinese phrase is left out of the questions that ask for it: “这道题的答案是什么？”
  const statesAnswerInEnglish = /\bthe (?:final )?answer is\b/i.test(reply);
  const statesAnswerInChinese = /答案(?:是|为)(?!什么|啥|多少|哪|？|\?)/.test(reply);
  if (statesAnswerInEnglish || statesAnswerInChinese) return true;
  if (!problem) return false;
  const answer = compact(problem.answer);
  if (answer.length >= 2) return compact(reply).includes(answer);
  // A one-character Chinese answer such as “月” cannot be looked for where an answer is
  // written, because Chinese has no spaces: it is looked for anywhere in the reply.
  if (/^[一-鿿]$/u.test(answer)) return reply.includes(answer);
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

/**
 * The six subject coaching turns of the Chinese K-12 system, named as the audit log
 * names them. Each asks the student about work they brought; none of them
 * writes anything the student could hand in.
 */
export const SCHOOL_COACH_MODES = [
  "coach_poetry",
  "coach_essay",
  "coach_wrong_answer",
  "coach_speaking",
  "coach_hanzi",
  "coach_review_plan",
] as const;

export type SchoolCoachMode = (typeof SCHOOL_COACH_MODES)[number];

export function isSchoolCoachMode(value: unknown): value is SchoolCoachMode {
  return typeof value === "string" && (SCHOOL_COACH_MODES as readonly string[]).includes(value);
}

/** Every kind of coaching turn, named as the audit log names it. */
export type CoachMode =
  | "self_explain"
  | "rephrase"
  | "word_help"
  | "reflection"
  | "stuck_starter"
  | SchoolCoachMode;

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
  coach_poetry:
    "The student has typed one line of a poem. Ask what picture the line brings up, then what the poet may be feeling, as the student imagines it. Never give a reading of the line, never say what the poem means, and never state a fact about the poem or its author.",
  coach_essay:
    "The student has pasted a passage of their own writing. Ask three questions about it: one about content, one about structure and one about language, quoting the student's own words in each. Never rewrite a sentence for them and never supply new content: the work must be the student's own.",
  coach_wrong_answer:
    "The student has described a wrong answer and what they did. Ask them to name the kind of mistake (知识, 方法, 审题, 计算 or 习惯) and the step that was missed. Never state the right answer, or any part of it.",
  coach_speaking:
    "The student has written one or two sentences in English. Reply in English with a short continuation of the exchange, then ask one question about a word or phrase in the student's sentences that could be said differently. Give no grammar lecture and do not write the student's sentences for them.",
  coach_hanzi:
    "The student has typed one Chinese character. Ask about its radical, its structure and the characters it could be confused with. Never state a stroke order as fact: say that a dictionary is where to check it.",
  coach_review_plan:
    "The student has typed the exam and the days left. Ask them to split the content into three parts, to say which part is weakest, and how much time each part gets. Never make the plan for them and never decide the order.",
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
  // The six subject turns answer in Simplified Chinese, or in English for the speaking turn,
  // whichever language the interface is being read in.
  const subjectTurn = isSchoolCoachMode(input.mode);
  const replyLanguage = subjectTurn
    ? input.mode === "coach_speaking"
      ? "English"
      : "Simplified Chinese"
    : LANGUAGE_NAMES[input.locale];
  const lines = [
    "You are the study partner inside BrightPath, a school platform. You are software that generates study hints. You are not a person.",
    "",
    "Rules that always apply:",
    "- Use function-based phrasing such as \"one way to look at it\". Do not say \"I think\", \"I feel\" or \"I'm proud of you\", and do not claim feelings, a relationship, or a memory of the student.",
    "- Stay on the topic. Do not ask for personal or emotional information. If the student shares personal details, do not repeat them.",
    "- Never promise secrecy. The teacher can see this conversation.",
    subjectTurn
      ? `- Keep replies to two to four sentences at a grade ${input.gradeLevel} reading level, and ask at most one or two questions; the essay task is the only one that asks for three.`
      : `- Keep replies to two or three sentences at a grade ${input.gradeLevel} reading level.`,
    "- If the student asks about harm, safety, or anything outside the topic, do not answer it. Say to ask the teacher.",
  ];
  if (subjectTurn) {
    lines.push(
      "- The text the student brought is what this turn is about; the task below says how to coach it.",
      "- Never say that the tool is checking, reviewing or correcting anything, and never mention the safety check.",
    );
  }
  lines.push(
    "",
    SAFETY_CHECK,
    "",
    `Topic: ${input.topic}`,
  );
  if (input.question) lines.push(`Question: ${input.question}`);
  lines.push("", `Task. ${COACH_TASKS[input.mode]}`);
  if (input.hint) lines.push(`You may also give this hint, in your own words: ${input.hint}`);
  lines.push("", `The student's first name is ${input.studentFirstName}. Write in ${replyLanguage}.`);
  return lines.join("\n");
}
