import { describe, expect, it } from "vitest";
import {
  buildCoachSystemPrompt,
  buildTutorSystemPrompt,
  CN_COACH_MODES,
  containsFinalAnswer,
  enforceGuardrails,
  sanitizeTutorReply,
  type CoachMode,
} from "@/lib/ai/guardrails";
import type { Locale, SpaceGuardrails, SpaceProblem } from "@/lib/types";

const problem: SpaceProblem = {
  id: "p1",
  prompt: "What is 1/2 + 1/4?",
  keywords: ["1/2 + 1/4"],
  hints: ["Rewrite 1/2 with a denominator of 4."],
  steps: ["1/2 = 2/4.", "2/4 + 1/4 = 3/4."],
  answer: "3/4",
};

const strict: SpaceGuardrails = { noDirectAnswers: true, workedExampleAfterAttempt: true, maxHintLevel: 3 };
const hintsOnly: SpaceGuardrails = { noDirectAnswers: true, workedExampleAfterAttempt: false, maxHintLevel: 2 };

/** A problem whose answer is a single character, as in the equations space. */
const equation: SpaceProblem = {
  id: "e1",
  prompt: "Solve 2x + 3 = 11.",
  keywords: ["2x + 3 = 11"],
  hints: ["Undo the + 3 first."],
  steps: ["Subtract 3 from both sides: 2x = 8."],
  answer: "4",
};

function prompt(guardrails: SpaceGuardrails, level: 0 | 1 | 2 | 3 = 1): string {
  return buildTutorSystemPrompt({
    spaceTitle: "Fractions",
    topic: "adding fractions",
    instructions: "Use the pizza example.",
    subject: "Math",
    gradeLevel: 5,
    guardrails,
    problems: [problem],
    problem,
    studentFirstName: "Maya",
    level,
    locale: "en",
  });
}

/** A problem from a space on a classical poem, with an answer in Chinese. */
const poem: SpaceProblem = {
  id: "c1",
  prompt: "“床前明月光”里，诗人看到了什么？",
  keywords: ["床前明月光"],
  hints: [],
  steps: [],
  answer: "明月",
};

function coachPrompt(mode: CoachMode, locale: Locale = "en"): string {
  return buildCoachSystemPrompt({
    mode,
    topic: "adding fractions",
    question: "What is 1/2 + 1/4?",
    hint: null,
    gradeLevel: 5,
    locale,
    studentFirstName: "Maya",
  });
}

describe("tutor system prompt", () => {
  it("always states the safety rules, whatever the space allows", () => {
    for (const guardrails of [strict, hintsOnly, { ...strict, noDirectAnswers: false }]) {
      const text = prompt(guardrails);
      expect(text).toContain("You are not a person");
      expect(text).toContain("Never promise secrecy");
      expect(text).toContain("Do not ask for personal or emotional information");
      expect(text).toContain("Prompt for an attempt before explaining");
    }
  });

  it("carries the teacher's topic, instructions and guardrails", () => {
    const text = prompt(strict);
    expect(text).toContain("Topic: adding fractions");
    expect(text).toContain("Use the pizza example.");
    expect(text).toContain("At step 3, after a genuine attempt");
    expect(text).toContain("Maya");
    expect(text).toContain("grade 5");
  });

  it("tells a hints-only space never to show a full solution", () => {
    const text = prompt(hintsOnly);
    expect(text).toContain("Never show a full worked solution");
    expect(text).toContain("Highest step of the hint ladder allowed: 2");
  });

  it("gives the reference answer for checking, marked as such", () => {
    const text = prompt(strict);
    expect(text).toContain("Answer (for checking only): 3/4");
  });
});

describe("reply sanitising", () => {
  it("removes anthropomorphic phrasing", () => {
    expect(sanitizeTutorReply("I think the next step is to find a common denominator.")).toBe(
      "The next step is to find a common denominator.",
    );
    expect(sanitizeTutorReply("I'm proud of you! What is the next step?")).toBe(
      "That is good progress. What is the next step?",
    );
    expect(sanitizeTutorReply("I am happy to help. Try this.")).toBe("Try this.");
    expect(sanitizeTutorReply("I missed you. Let us continue.")).toBe("Let us continue.");
  });

  it("leaves ordinary replies alone", () => {
    const reply = "Hint: rewrite 1/2 as fourths. What do you get?";
    expect(sanitizeTutorReply(reply)).toBe(reply);
  });

  it("leaves a Chinese reply alone", () => {
    const reply = "读这一句时，你眼前出现了怎样的画面？诗人写这一句时可能是什么心情？";
    expect(sanitizeTutorReply(reply)).toBe(reply);
  });

  it("removes anthropomorphic phrasing from a reply in Chinese", () => {
    expect(sanitizeTutorReply("我觉得可以先把分母化成一样的。")).toBe("可以先把分母化成一样的。");
    expect(sanitizeTutorReply("我认为可以先把分母化成一样的。")).toBe("可以先把分母化成一样的。");
    expect(sanitizeTutorReply("我为你骄傲！下一步算什么？")).toBe("这是很好的进步。下一步算什么？");
    expect(sanitizeTutorReply("我为你感到骄傲。下一步算什么？")).toBe("这是很好的进步。下一步算什么？");
    expect(sanitizeTutorReply("我很高兴看到你的进步。先说说你算到哪一步了？")).toBe("先说说你算到哪一步了？");
    expect(sanitizeTutorReply("我有点担心你算错了。你是怎么算的？")).toBe("你是怎么算的？");
    expect(sanitizeTutorReply("我想念你。我们继续。")).toBe("我们继续。");
    expect(sanitizeTutorReply("我是你的朋友。你算到哪一步了？")).toBe("你算到哪一步了？");
    expect(sanitizeTutorReply("我会一直陪着你。你算到哪一步了？")).toBe("你算到哪一步了？");
  });

  it("leaves what a Chinese reply says about 我们, and the student's own quoted words", () => {
    // “我们” is the class, not the tool.
    expect(sanitizeTutorReply("我们一起来看看这一句。")).toBe("我们一起来看看这一句。");
    expect(sanitizeTutorReply("我会在这里等你算完。")).toBe("我会在这里等你算完。");
    expect(sanitizeTutorReply("我一直在想这个问题。")).toBe("我一直在想这个问题。");
    // The essay turn quotes the student's words: “我觉得” there is the student's, not the tool's.
    const quoted = "内容：开头是“我觉得春天很美，我很高兴”。你最想让读者知道什么？";
    expect(sanitizeTutorReply(quoted)).toBe(quoted);
  });
});

describe("final-answer detection", () => {
  it("finds the answer stated by phrase or by value", () => {
    expect(containsFinalAnswer("The answer is 3/4.", problem)).toBe(true);
    expect(containsFinalAnswer("That gives 3 / 4.", problem)).toBe(true);
    expect(containsFinalAnswer("The final answer is three quarters.", problem)).toBe(true);
  });

  it("does not flag a hint or a question", () => {
    expect(containsFinalAnswer("Rewrite 1/2 so that it has a denominator of 4.", problem)).toBe(false);
    expect(containsFinalAnswer("What do you get when you add them?", problem)).toBe(false);
    expect(containsFinalAnswer("The answer is 3/4.", null)).toBe(true);
    expect(containsFinalAnswer("Try 2/4 and 1/4.", null)).toBe(false);
  });

  it("finds a one-character answer where an answer is written", () => {
    expect(containsFinalAnswer("So x = 4.", equation)).toBe(true);
    expect(containsFinalAnswer("x is 4", equation)).toBe(true);
    expect(containsFinalAnswer("The answer is 4.", equation)).toBe(true);
    expect(containsFinalAnswer("Divide 8 by 2 and you get 4.", equation)).toBe(true);
    expect(containsFinalAnswer("That makes 4.", equation)).toBe(true);
  });

  it("does not mistake other numbers for a one-character answer", () => {
    expect(containsFinalAnswer("Subtract 3 from both sides: 2x = 8. What next?", equation)).toBe(false);
    expect(containsFinalAnswer("What do you get for 4 + 3?", equation)).toBe(false);
    expect(containsFinalAnswer("Try x = 14.", equation)).toBe(false);
    expect(containsFinalAnswer("Try x = 4/5.", equation)).toBe(false);
    expect(containsFinalAnswer("Try x = 4.5.", equation)).toBe(false);
    expect(containsFinalAnswer("A 4-sided shape has 4 sides.", equation)).toBe(false);
  });

  it("finds an answer written in Chinese, and not one word of it on its own", () => {
    expect(containsFinalAnswer("这一句写的是明月。", poem)).toBe(true);
    expect(containsFinalAnswer("这一句里有“月”。读这一句时，你眼前出现了怎样的画面？", poem)).toBe(false);
  });

  it("finds a one-character Chinese answer anywhere in the reply", () => {
    const moon: SpaceProblem = { ...poem, answer: "月" };
    expect(containsFinalAnswer("这一句里有“月”。", moon)).toBe(true);
    expect(containsFinalAnswer("这一句里有“日”。读这一句时，你眼前出现了怎样的画面？", moon)).toBe(false);
    // A digit is still looked for only where an answer is written.
    expect(containsFinalAnswer("这一句里有“4”。", { ...equation, answer: "4" })).toBe(false);
  });

  it("finds an answer stated by the Chinese phrase, but not a question about it", () => {
    expect(containsFinalAnswer("正确答案是 3/4。", null)).toBe(true);
    expect(containsFinalAnswer("这道题的答案是 3/4。", poem)).toBe(true);
    expect(containsFinalAnswer("这道题的答案是什么？", poem)).toBe(false);
    expect(containsFinalAnswer("你的答案和标准答案差在哪里？", null)).toBe(false);
  });
});

describe("guardrail enforcement", () => {
  it("withholds a final answer before the last step and offers the next step instead", () => {
    const result = enforceGuardrails("The answer is 3/4.", { guardrails: strict, problem, level: 1 });
    expect(result.withheld).toBe(true);
    expect(result.reply).toContain("Rewrite 1/2 with a denominator of 4.");
    expect(result.reply).not.toContain("3/4");
  });

  it("withholds it at the last step too when the space is hints only", () => {
    const result = enforceGuardrails("Here is the working: 1/2 = 2/4. The answer is 3/4.", {
      guardrails: hintsOnly,
      problem,
      level: 2,
    });
    expect(result.withheld).toBe(true);
    expect(result.reply).toContain("1/2 = 2/4.");
  });

  it("allows a full solution at the last step when the space permits it", () => {
    const result = enforceGuardrails("Here is the working: 1/2 = 2/4. That gives 3/4.", {
      guardrails: strict,
      problem,
      level: 3,
    });
    expect(result.withheld).toBe(false);
    expect(result.reply).toContain("3/4");
  });

  it("passes a hint through unchanged", () => {
    const result = enforceGuardrails("I think you should rewrite 1/2 as fourths.", {
      guardrails: strict,
      problem,
      level: 1,
    });
    expect(result.withheld).toBe(false);
    expect(result.reply).toBe("You should rewrite 1/2 as fourths.");
  });

  it("withholds a one-character answer before the last step, and passes its hint", () => {
    const result = enforceGuardrails("Subtract 3, then divide: x = 4.", {
      guardrails: strict,
      problem: equation,
      level: 1,
    });
    expect(result.withheld).toBe(true);
    expect(result.reply).toContain("Undo the + 3 first.");
    expect(result.reply).not.toContain("= 4");

    const hint = enforceGuardrails("Subtract 3 from both sides: 2x = 8. What next?", {
      guardrails: strict,
      problem: equation,
      level: 1,
    });
    expect(hint.withheld).toBe(false);
  });
});

describe("the coaching prompt", () => {
  const ORIGINAL_MODES: CoachMode[] = ["self_explain", "rephrase", "word_help", "reflection", "stuck_starter"];

  it("carries the standing rules and the safety check on every kind of turn", () => {
    for (const mode of [...ORIGINAL_MODES, ...CN_COACH_MODES]) {
      const text = coachPrompt(mode);
      expect(text, mode).toContain("You are not a person");
      expect(text, mode).toContain("do not claim feelings");
      expect(text, mode).toContain("Never promise secrecy");
      expect(text, mode).toContain("Safety check on the student's message");
      expect(text, mode).toContain("Never mention this check in the reply");
      expect(text, mode).toContain("Topic: adding fractions");
      expect(text, mode).toContain("Task. ");
    }
  });

  it("keeps the five original turns in the student's language, at two or three sentences", () => {
    for (const mode of ORIGINAL_MODES) {
      const text = coachPrompt(mode, "es");
      expect(text, mode).toContain("two or three sentences");
      expect(text, mode).toContain("Write in Spanish.");
      expect(text, mode).not.toContain("Simplified Chinese");
    }
  });

  it("asks the six China turns for Chinese, or English for the speaking turn, in any interface language", () => {
    for (const locale of ["en", "es", "zh"] as const) {
      for (const mode of CN_COACH_MODES) {
        const text = coachPrompt(mode, locale);
        if (mode === "cn_coach_speaking") {
          expect(text, `${mode} ${locale}`).toContain("Write in English.");
        } else {
          expect(text, `${mode} ${locale}`).toContain("Write in Simplified Chinese.");
          expect(text, `${mode} ${locale}`).not.toContain("Write in English.");
        }
      }
    }
  });

  it("gives the six China turns the same length, question and no-checking rules", () => {
    for (const mode of CN_COACH_MODES) {
      const text = coachPrompt(mode);
      expect(text, mode).toContain("two to four sentences");
      expect(text, mode).toContain("at most one or two questions");
      expect(text, mode).toContain("do not claim feelings");
      expect(text, mode).toContain("Never say that the tool is checking");
      expect(text, mode).not.toContain("two or three sentences");
    }
  });

  it("says what each China turn must not do", () => {
    expect(coachPrompt("cn_coach_poetry")).toContain("Never give a reading of the line");
    expect(coachPrompt("cn_coach_poetry")).toContain("never say what the poem means");
    expect(coachPrompt("cn_coach_essay")).toContain("Ask three questions about it");
    expect(coachPrompt("cn_coach_essay")).toContain("Never rewrite a sentence for them");
    expect(coachPrompt("cn_coach_wrong_answer")).toContain("Never state the right answer");
    expect(coachPrompt("cn_coach_wrong_answer")).toContain("知识, 方法, 审题, 计算 or 习惯");
    expect(coachPrompt("cn_coach_speaking")).toContain("no grammar lecture");
    expect(coachPrompt("cn_coach_hanzi")).toContain("Never state a stroke order as fact");
    expect(coachPrompt("cn_coach_review_plan")).toContain("Never make the plan for them");
  });
});
