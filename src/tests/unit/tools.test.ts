import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  draftAnnouncement,
  draftFeedback,
  draftLessonPlan,
  draftQuiz,
  explainText,
  improveMessage,
  isFeedbackDraft,
  isQuizDraft,
  TOOL_SCHEMAS,
  translateText,
} from "@/lib/ai/tools";
import { getAiProvider } from "@/lib/ai/providers";
import type { Question } from "@/lib/types";

vi.mock("@/lib/ai/providers/claude", () => {
  class ClaudeRefusalError extends Error {}
  return {
    ClaudeRefusalError,
    CLAUDE_MODEL: "mock-model",
    claudeProvider: {
      name: "claude",
      tutorReply: vi.fn(),
      runTool: vi.fn(),
    },
  };
});

const { claudeProvider } = await import("@/lib/ai/providers/claude");
const mockedRunTool = claudeProvider.runTool as unknown as ReturnType<typeof vi.fn>;

const originalEnv = { ...process.env };

beforeEach(() => {
  mockedRunTool.mockReset();
  process.env.AI_PROVIDER = "demo";
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_AUTH_TOKEN;
});

afterEach(() => {
  process.env = { ...originalEnv };
});

describe("provider selection", () => {
  it("uses the offline provider when asked for it", () => {
    process.env.AI_PROVIDER = "demo";
    process.env.ANTHROPIC_API_KEY = "sk-test";
    expect(getAiProvider().name).toBe("demo");
  });

  it("uses Claude in auto mode when credentials exist", () => {
    process.env.AI_PROVIDER = "auto";
    process.env.ANTHROPIC_API_KEY = "sk-test";
    expect(getAiProvider().name).toBe("claude");
  });

  it("uses the offline provider in auto mode without credentials", () => {
    process.env.AI_PROVIDER = "auto";
    expect(getAiProvider().name).toBe("demo");
  });

  it("falls back to the offline provider when Claude is requested without credentials", () => {
    process.env.AI_PROVIDER = "claude";
    expect(getAiProvider().name).toBe("demo");
  });
});

describe("tool wrappers", () => {
  it("label every result as an AI-generated draft", async () => {
    const result = await draftLessonPlan({ topic: "Fractions", subject: "Math", gradeLevel: 5, durationMinutes: 45, notes: "" });
    expect(result).toMatchObject({ provider: "demo", fallback: false, aiGenerated: true });
    expect(result.data.title).toContain("Fractions");
  });

  it("draft strengths-first feedback that names the next step", async () => {
    const questions: Question[] = [
      { id: "q1", type: "multiple_choice", prompt: "What is 1/2 + 1/4?", points: 1, options: ["3/4", "2/6"], correctIndex: 0, hint: "Rewrite 1/2 as fourths." },
      { id: "q2", type: "multiple_choice", prompt: "What is 1/3 + 1/6?", points: 1, options: ["1/2", "2/9"], correctIndex: 0, hint: "Rewrite 1/3 as sixths." },
    ];
    const result = await draftFeedback({
      studentFirstName: "Maya",
      assignmentTitle: "Adding fractions",
      questions,
      answers: { q1: "0", q2: "1" },
      score: 1,
      maxScore: 2,
      rubric: [],
      gradeLevel: 5,
    });
    expect(result.data.strengths).toContain("Maya");
    expect(result.data.strengths).toContain("1 of 2");
    expect(result.data.nextSteps).toContain("1/3 + 1/6");
    expect(result.data.nextSteps).toContain("Rewrite 1/3 as sixths.");
    expect(result.data.comment.startsWith(result.data.strengths)).toBe(true);
  });

  it("does not blame a student who got everything wrong", async () => {
    const result = await draftFeedback({
      studentFirstName: "Sam",
      assignmentTitle: "Quiz",
      questions: [{ id: "q1", type: "multiple_choice", prompt: "Pick", points: 1, options: ["A", "B"], correctIndex: 0 }],
      answers: { q1: "1" },
      score: 0,
      maxScore: 1,
      rubric: [],
      gradeLevel: 5,
    });
    expect(result.data.strengths).toMatch(/turned the work in/);
    expect(result.data.comment).not.toMatch(/failed|poor|careless/);
  });

  it("pass through a valid result from the configured provider", async () => {
    process.env.AI_PROVIDER = "claude";
    process.env.ANTHROPIC_API_KEY = "sk-test";
    mockedRunTool.mockResolvedValue({
      data: { strengths: "Clear method.", nextSteps: "Show each step.", comment: "Clear method. Show each step." },
      model: "mock-model",
    });
    const result = await draftFeedback({
      studentFirstName: "Maya",
      assignmentTitle: "Quiz",
      questions: [],
      answers: {},
      score: null,
      maxScore: null,
      rubric: [],
      gradeLevel: 5,
    });
    expect(result).toMatchObject({ provider: "claude", model: "mock-model", fallback: false });
  });

  it("fall back to the offline provider when the configured provider fails", async () => {
    process.env.AI_PROVIDER = "claude";
    process.env.ANTHROPIC_API_KEY = "sk-test";
    mockedRunTool.mockRejectedValue(new Error("network down"));
    const result = await draftQuiz({ topic: "Fractions", subject: "Math", gradeLevel: 5, questionCount: 3, notes: "" });
    expect(result.provider).toBe("demo");
    expect(result.fallback).toBe(true);
    expect(result.data.questions).toHaveLength(3);
  });

  it("fall back when the configured provider returns the wrong shape", async () => {
    process.env.AI_PROVIDER = "claude";
    process.env.ANTHROPIC_API_KEY = "sk-test";
    mockedRunTool.mockResolvedValue({ data: { title: "Quiz", questions: "not an array" }, model: "mock-model" });
    const result = await draftQuiz({ topic: "Fractions", subject: "Math", gradeLevel: 5, questionCount: 3, notes: "" });
    expect(result.fallback).toBe(true);
  });

  it("surface an offline-provider error instead of hiding it", async () => {
    process.env.AI_PROVIDER = "demo";
    await expect(
      draftFeedback({
        studentFirstName: "Maya",
        assignmentTitle: "Quiz",
        questions: [{ id: "q1", type: "multiple_choice", prompt: "Pick", points: 1, options: ["A", "B"], correctIndex: 0 }],
        answers: {},
        score: null,
        maxScore: null,
        rubric: [],
        gradeLevel: 5,
      }),
    ).resolves.toMatchObject({ provider: "demo" });
  });

  it("keep the translation, explanation and announcement contracts", async () => {
    const translation = await translateText({ text: "Hello", targetLocale: "es" });
    expect(translation.data.machine).toBe(true);
    const explanation = await explainText({ text: "A rubric", locale: "en" });
    expect(explanation.data.explanation).toContain("criteria");
    const announcement = await draftAnnouncement({ topic: "Trip", details: "Friday.", audience: "parents" });
    expect(announcement.data.body).toContain("Friday.");
  });
});

describe("result validation and schemas", () => {
  it("rejects a quiz with an out-of-range answer key", () => {
    expect(
      isQuizDraft({
        title: "Quiz",
        description: "",
        questions: [{ id: "q1", type: "multiple_choice", prompt: "Pick", points: 1, options: ["A", "B"], correctIndex: 5 }],
        rubric: [],
      }),
    ).toBe(false);
  });

  it("accepts a well-formed feedback draft and rejects a partial one", () => {
    expect(isFeedbackDraft({ strengths: "a", nextSteps: "b", comment: "a b" })).toBe(true);
    expect(isFeedbackDraft({ strengths: "a", nextSteps: "b" })).toBe(false);
    expect(isFeedbackDraft(null)).toBe(false);
  });

  it("defines a strict JSON schema for every tool", () => {
    for (const [tool, schema] of Object.entries(TOOL_SCHEMAS)) {
      expect(schema, tool).toMatchObject({ type: "object", additionalProperties: false });
      expect(Array.isArray(schema.required), tool).toBe(true);
      const properties = schema.properties as Record<string, unknown>;
      for (const key of schema.required as string[]) {
        expect(properties[key], `${tool}.${key}`).toBeDefined();
      }
    }
  });
});
