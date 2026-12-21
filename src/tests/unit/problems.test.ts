import { describe, expect, it } from "vitest";
import { mentionsProblem, solvedProblems, statesAnswer } from "@/lib/ai/problems";
import type { SpaceProblem } from "@/lib/types";

/** The three problems of the seeded fractions space. */
const problems: SpaceProblem[] = [
  {
    id: "p1",
    prompt: "What is 1/2 + 1/4?",
    keywords: ["1/2 + 1/4", "1/2+1/4", "half plus a quarter", "add 1/2 and 1/4"],
    hints: ["Rewrite 1/2 so that it has a denominator of 4."],
    steps: ["1/2 = 2/4."],
    answer: "3/4",
  },
  {
    id: "p2",
    prompt: "What is 1/3 + 1/6?",
    keywords: ["1/3 + 1/6", "1/3+1/6", "third plus a sixth"],
    hints: ["Rewrite 1/3 so that it has a denominator of 6."],
    steps: ["1/3 = 2/6."],
    answer: "1/2",
  },
  {
    id: "p3",
    prompt: "What is 2/3 + 1/4?",
    keywords: ["2/3 + 1/4", "2/3+1/4", "two thirds plus a quarter"],
    hints: ["Find the least common denominator of 3 and 4."],
    steps: ["2/3 = 8/12 and 1/4 = 3/12."],
    answer: "11/12",
  },
];

const ids = (turns: { role: string; content: string }[]): string[] =>
  solvedProblems(problems, turns).map((problem) => problem.id);

describe("stating an answer", () => {
  it("is a statement that contains the answer", () => {
    expect(statesAnswer("2/4 + 1/4 = 3/4", problems[0])).toBe(true);
    expect(statesAnswer("I got 3/4", problems[0])).toBe(true);
    expect(statesAnswer("I think it is 3/4", problems[0])).toBe(true);
  });

  it("is not a question, even one that quotes the problem", () => {
    expect(statesAnswer("What is 1/2 + 1/4?", problems[0])).toBe(false);
    expect(statesAnswer("Is it 3/4?", problems[0])).toBe(false);
    // "1/2" is the answer to the second problem, and this question contains it.
    expect(statesAnswer("What is 1/2 + 1/4?", problems[1])).toBe(false);
  });
});

describe("naming a problem", () => {
  it("matches the problem's own wording", () => {
    expect(mentionsProblem(problems[0], "I think 1/2 + 1/4 = 3/4")).toBe(true);
    expect(mentionsProblem(problems[1], "I think 1/2 + 1/4 = 3/4")).toBe(false);
    expect(mentionsProblem(problems[2], "what is two thirds plus a quarter?")).toBe(true);
  });
});

describe("the problems a conversation solved", () => {
  it("counts a problem once, when the student states its answer", () => {
    expect(
      ids([
        { role: "tutor", content: "This study partner is here to help with adding fractions." },
        { role: "student", content: "What is 1/2 + 1/4?" },
        { role: "tutor", content: "Before any hints: what have you tried so far with this problem? \"What is 1/2 + 1/4?\"" },
        { role: "student", content: "I think I need to make the bottoms the same" },
        { role: "tutor", content: "Hint: Rewrite 1/2 so that it has a denominator of 4. What do you get?" },
        { role: "student", content: "2/4 + 1/4 = 3/4" },
        { role: "student", content: "3/4" },
      ]),
    ).toEqual(["p1"]);
  });

  it("does not count another problem whose answer merely appears in the working", () => {
    // "1/2" is the second problem's answer, and it is part of this sum.
    expect(ids([{ role: "student", content: "I think 1/2 + 1/4 = 3/4" }])).toEqual(["p1"]);
    expect(ids([{ role: "student", content: "1/2 = 2/4, and 2/4 + 1/4 = 3/4" }])).toEqual(["p1"]);
  });

  it("ties an answer to the problem named nearest to it", () => {
    // The student finishes the first problem and turns to the second. "1/2" sits inside the first
    // problem's name; it is not the answer to the second problem, which the message also names.
    expect(ids([{ role: "student", content: "1/2 + 1/4 = 3/4, now I need help with 1/3 + 1/6" }])).toEqual(["p1"]);
    expect(ids([{ role: "student", content: "1/3 + 1/6 is hard, I did 1/2 + 1/4 already" }])).toEqual([]);
    // Each sum has its own problem named next to it.
    expect(
      ids([{ role: "student", content: "For 1/3 + 1/6 I got 3/4, and for 1/2 + 1/4 I got 3/4" }]),
    ).toEqual(["p1"]);
    // A question that quotes the problem, then the answer.
    expect(ids([{ role: "student", content: "What is 1/2 + 1/4? I got 3/4" }])).toEqual(["p1"]);
    expect(ids([{ role: "student", content: "What is 1/2 + 1/4? I need help with 1/3 + 1/6" }])).toEqual([]);
  });

  it("does not count a wrong answer to a problem the message names", () => {
    // The student is answering the second problem and gets it wrong. "3/4" is the first problem's answer.
    const turns = [
      { role: "tutor", content: "For \"What is 1/3 + 1/6?\", rewrite 1/3 as sixths. What do you get?" },
      { role: "student", content: "1/3 + 1/6 = 3/4" },
    ];
    expect(ids(turns)).toEqual([]);
    expect(ids([{ role: "student", content: "1/2 + 1/4 = 1/2" }])).toEqual([]);
    // A second sum whose result is another problem's answer does not take the credit away
    // from the problem that was solved, and earns none for itself.
    expect(ids([{ role: "student", content: "2/4 + 1/4 = 3/4, and 3/4 - 1/4 = 1/2" }])).toEqual(["p1"]);
  });

  it("uses the previous turn when the message names no problem", () => {
    const turns = [
      { role: "tutor", content: "Before any hints: what have you tried so far with this problem? \"What is 2/3 + 1/4?\"" },
      { role: "student", content: "I got 11/12 because 1/2 of the class" },
    ];
    expect(ids(turns)).toEqual(["p3"]);
    // With nothing to go on, two answers in one message and no problem named: nothing is counted.
    expect(ids(turns.slice(1))).toEqual([]);
  });

  it("needs a number from the problem's own prompt before the result rule applies", () => {
    // The student is answering the second problem in sixths, wrongly, with the first problem's answer.
    const turns = [
      { role: "tutor", content: "Rewrite 1/3 so that it has a denominator of 6." },
      { role: "student", content: "2/6 + 1/6 = 3/4" },
    ];
    expect(ids(turns)).toEqual([]);
    expect(ids(turns.slice(1))).toEqual([]);
    // Asked as a question, correct working is not an answer turned in.
    expect(ids([{ role: "student", content: "Is 2/4 + 1/4 = 3/4 right?" }])).toEqual([]);
  });

  it("counts nothing for a bare answer when nothing says which problem it is for", () => {
    expect(ids([{ role: "student", content: "I got 3/4" }])).toEqual([]);
    expect(
      ids([
        { role: "tutor", content: "What do you get for 1/2 + 1/4?" },
        { role: "student", content: "I got 3/4" },
      ]),
    ).toEqual(["p1"]);
  });

  it("counts each problem a message names", () => {
    expect(
      ids([{ role: "student", content: "For 1/3 + 1/6 I got 1/2, and for 1/2 + 1/4 I got 3/4" }]),
    ).toEqual(["p1", "p2"]);
  });

  it("counts nothing for questions", () => {
    expect(ids([{ role: "student", content: "What is 1/2 + 1/4?" }, { role: "student", content: "Is it 3/4?" }])).toEqual([]);
  });
});
