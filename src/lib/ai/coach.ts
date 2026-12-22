import type { Locale, SpaceProblem } from "@/lib/types";
import { buildCoachSystemPrompt, containsFinalAnswer, sanitizeTutorReply, type CoachMode } from "./guardrails";
import { demoProvider, getAiProvider } from "./providers";
import type { TutorConcern } from "./providers/types";

/**
 * One coaching turn: a study-partner turn with a different task. The five
 * kinds are explain-your-thinking, say-it-another-way, word help, the
 * end-of-session reflection and the stuck starter on an assignment. The six
 * China kinds coach what a student brought: a line of a poem, a passage of
 * their own writing, a wrong answer, an English sentence, one character or
 * an exam to revise for.
 *
 * This module is the part that does not touch the database: it builds the
 * prompt, calls the provider, and applies the same two checks as an ordinary
 * turn to the reply: nothing that claims feelings, and no final answer. The
 * session, the safety check on the student's text, the transcript and the
 * audit row are handled by the caller.
 */

export interface CoachInput {
  mode: CoachMode;
  /** What the turn is about: the student's text, or for rephrase the study partner's last message. */
  text: string;
  topic: string;
  /** The question the turn is about, when there is one. Its answer is never sent to the provider. */
  question: string | null;
  /** A hint the teacher has allowed the coach to give. */
  hint: string | null;
  gradeLevel: number;
  locale: Locale;
  studentFirstName: string;
  /** Every problem whose answer the reply must not state. */
  problems: SpaceProblem[];
  /** True when the text being restated already stated an answer, so the restatement may too. */
  answerAllowed?: boolean;
}

export interface CoachResult {
  reply: string;
  provider: string;
  model: string;
  /** True when the configured provider failed and the offline provider answered. */
  fallback: boolean;
  /** True when the reply was replaced because it stated an answer. */
  withheld: boolean;
  /** The model's second look at the student's text, when it took one. */
  concern: TutorConcern | null;
}

/** What the student gets instead of a reply that stated an answer. */
const WITHHELD: Record<CoachMode, string> = {
  self_explain: "This tool cannot state the answer. Say the steps in your own words: what did you do first?",
  rephrase: "This tool cannot state the answer here. What does the question ask you to find?",
  word_help: "This tool cannot state the answer. Which part of the question is the word in?",
  reflection: "This tool cannot state the answer. What is one thing you can explain to someone at home?",
  stuck_starter: "This tool cannot give the answer. What does the question ask you to find?",
  // The six China turns answer in Simplified Chinese, and the speaking turn in English.
  cn_coach_poetry: "这里不能说出诗句的意思。请先说说：读这一句时，你眼前出现了怎样的画面？",
  cn_coach_essay: "这里不能替你改写句子。请回到自己的原文：哪一句最能说明你想表达的意思？",
  cn_coach_wrong_answer: "这里不能说出正确答案。请先判断：这道题错在哪一类（知识、方法、审题、计算、习惯）？",
  cn_coach_speaking: "This tool cannot state the answer here. Which word from the question could you use in your next sentence?",
  cn_coach_hanzi: "这里不能说出答案。请先说说：这个字的部首是什么？",
  cn_coach_review_plan: "这里不能替你定计划。请先说说：这次要复习的内容可以分成哪三部分？",
};

function statesAnswer(reply: string, problems: SpaceProblem[]): boolean {
  // With no problem to check against, the phrase check is all there is, and it must still run.
  if (problems.length === 0) return containsFinalAnswer(reply, null);
  return problems.some((problem) => containsFinalAnswer(reply, problem));
}

export async function runCoachTurn(input: CoachInput): Promise<CoachResult> {
  const request = {
    systemPrompt: buildCoachSystemPrompt(input),
    history: [],
    message: input.text,
    level: 0 as const,
    // The offline provider's coaching replies use the problem's steps; the Claude provider does not read this field.
    problem: input.problems.length === 1 ? input.problems[0] : null,
    guardrails: { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 1 as const },
    topic: input.topic,
    studentFirstName: input.studentFirstName,
    mode: input.mode,
    hint: input.hint,
  };

  const configured = getAiProvider();
  let providerName = configured.name;
  let model = "";
  let rawReply: string;
  let concern: TutorConcern | null = null;
  let fallback = false;
  try {
    const result = await configured.tutorReply(request);
    rawReply = result.reply;
    concern = result.concern;
    model = result.model;
    if (!rawReply.trim()) throw new Error("The provider returned an empty coaching reply.");
  } catch (error) {
    // The offline provider has nothing to fall back to: a failure there is a bug, not a fallback.
    if (configured.name === "demo") throw error;
    // The student still gets a reply that follows the rules.
    const result = await demoProvider.tutorReply(request);
    rawReply = result.reply;
    providerName = "demo";
    model = result.model;
    fallback = true;
  }

  let reply = sanitizeTutorReply(rawReply);
  let withheld = false;
  if (!input.answerAllowed && statesAnswer(reply, input.problems)) {
    reply = WITHHELD[input.mode];
    withheld = true;
  }
  return { reply, provider: providerName, model, fallback, withheld, concern };
}
