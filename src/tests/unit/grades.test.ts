import { describe, expect, it } from "vitest";
import {
  averagePct,
  completionRate,
  gradeAnswer,
  masteryBySubject,
  percentOf,
  questionsForStudent,
  scoreSubmission,
  scoreTrend,
} from "@/lib/domain/grades";
import type { Question } from "@/lib/types";

const mc = (id: string, correctIndex: number): Question => ({
  id,
  type: "multiple_choice",
  prompt: `Question ${id}`,
  points: 1,
  options: ["A", "B", "C", "D"],
  correctIndex,
  hint: "hint",
  explanation: "because",
});

const sa = (id: string, acceptedAnswers: string[], points = 2): Question => ({
  id,
  type: "short_answer",
  prompt: `Question ${id}`,
  points,
  acceptedAnswers,
});

describe("grading one answer", () => {
  it("grades multiple choice by index", () => {
    expect(gradeAnswer(mc("q1", 2), "2")).toBe(true);
    expect(gradeAnswer(mc("q1", 2), "1")).toBe(false);
    expect(gradeAnswer(mc("q1", 2), "")).toBe(false);
    expect(gradeAnswer(mc("q1", 2), undefined)).toBe(false);
    expect(gradeAnswer(mc("q1", 2), "two")).toBe(false);
  });

  it("accepts short answers regardless of case, spacing and a full stop", () => {
    const question = sa("q2", ["1/2", "2/4"]);
    expect(gradeAnswer(question, "1/2")).toBe(true);
    expect(gradeAnswer(question, "  2 / 4.  ")).toBe(true);
    expect(gradeAnswer(question, "1/3")).toBe(false);
  });

  it("leaves an open-ended answer for the teacher", () => {
    expect(gradeAnswer(sa("q3", []), "Because plants make food.")).toBeNull();
  });
});

describe("scoring a submission", () => {
  it("adds up earned and possible points", () => {
    const questions = [mc("q1", 0), mc("q2", 1), sa("q3", ["7"])];
    const result = scoreSubmission(questions, { q1: "0", q2: "3", q3: "7" });
    expect(result.score).toBe(3);
    expect(result.maxScore).toBe(4);
    expect(result.breakdown).toEqual([
      { questionId: "q1", correct: true, earned: 1, possible: 1 },
      { questionId: "q2", correct: false, earned: 0, possible: 1 },
      { questionId: "q3", correct: true, earned: 2, possible: 2 },
    ]);
  });

  it("marks unanswered items as wrong", () => {
    const result = scoreSubmission([mc("q1", 0)], {});
    expect(result.score).toBe(0);
    expect(result.breakdown[0].correct).toBe(false);
  });

  it("reports which items need a teacher", () => {
    const result = scoreSubmission([sa("q1", [])], { q1: "My idea" });
    expect(result.breakdown[0].correct).toBeNull();
  });
});

describe("class measures", () => {
  it("computes percentages safely", () => {
    expect(percentOf(3, 4)).toBe(0.75);
    expect(percentOf(null, 4)).toBeNull();
    expect(percentOf(3, 0)).toBeNull();
  });

  it("computes completion, clamped to the range", () => {
    expect(completionRate(10, 7)).toBe(0.7);
    expect(completionRate(0, 0)).toBe(1);
    expect(completionRate(10, 12)).toBe(1);
  });

  it("averages percentages, ignoring empty sets", () => {
    expect(averagePct([{ score: 1, maxScore: 2 }, { score: 3, maxScore: 4 }])).toBe(0.625);
    expect(averagePct([])).toBeNull();
    expect(averagePct([{ score: 0, maxScore: 0 }])).toBeNull();
  });

  it("groups mastery by subject, highest first", () => {
    const mastery = masteryBySubject([
      { subject: "Math", score: 3, maxScore: 4 },
      { subject: "Science", score: 1, maxScore: 4 },
      { subject: "Math", score: 1, maxScore: 4 },
    ]);
    expect(mastery).toEqual([
      { subject: "Math", pct: 0.5, count: 2 },
      { subject: "Science", pct: 0.25, count: 1 },
    ]);
  });

  it("compares recent scores with earlier ones for a trend", () => {
    const rising = [0.5, 0.5, 0.7, 0.7].map((pct, index) => ({ date: `2026-01-0${index + 1}`, pct }));
    const falling = [0.8, 0.8, 0.6, 0.6].map((pct, index) => ({ date: `2026-01-0${index + 1}`, pct }));
    expect(scoreTrend(rising)).toBe("improving");
    expect(scoreTrend(falling)).toBe("declining");
    expect(scoreTrend([{ date: "2026-01-01", pct: 0.5 }, { date: "2026-01-02", pct: 0.5 }])).toBe("steady");
  });
});

describe("what a student may see", () => {
  it("strips the answer key, accepted answers and explanations", () => {
    const safe = questionsForStudent([mc("q1", 1), sa("q2", ["7"])]);
    expect(safe[0]).toEqual({ id: "q1", type: "multiple_choice", prompt: "Question q1", points: 1, options: ["A", "B", "C", "D"] });
    expect(safe[1]).not.toHaveProperty("acceptedAnswers");
  });
});
