import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * A feature tool when the Claude provider answers. A stand-in provider
 * returns whatever draft the test chooses, so the tests can show what happens
 * to a model's draft that the rules would not accept as it stands.
 */
const fake = vi.hoisted(() => ({ toolData: null as unknown, calls: 0 }));

vi.mock("@/lib/ai/providers", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ai/providers")>();
  return {
    ...actual,
    getAiProvider: () => ({
      name: "claude" as const,
      async tutorReply() {
        throw new Error("not used in this file");
      },
      async runTool() {
        fake.calls += 1;
        return { data: fake.toolData, model: "fake-model" };
      },
    }),
  };
});

import { POST as feedbackCheck } from "@/app/api/teacher/submissions/[id]/feedback/check/route";
import { getDb } from "@/lib/db/connection";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";

useTestDb();

const params = (id: string) => ({ params: Promise.resolve({ id }) });
const submissionId = "sub_asg_frac_equiv_stu_maya";
const comment = "Maya is careless and always rushes. She failed to show her working.";

const check = () =>
  feedbackCheck(
    apiRequest(`/api/teacher/submissions/${submissionId}/feedback/check`, {
      method: "POST",
      body: { feedback: comment },
      user: ACCOUNTS.teacher,
    }),
    params(submissionId),
  );

const storedFeedback = () =>
  getDb().prepare("SELECT feedback, feedback_status FROM submissions WHERE id = ?").get(submissionId);

beforeEach(() => {
  fake.calls = 0;
  fake.toolData = null;
});

describe("the feedback check with a model's answer", () => {
  it("keeps the rule flags and does not let the suggested revision put flagged wording back", async () => {
    fake.toolData = {
      flags: [{ kind: "tone", phrase: "always rushes", why: "Reads as a reprimand.", suggestion: "Say what happened this time." }],
      alignment: "The comment speaks to 1 of 3 rubric criteria.",
      // The model missed "careless" and "always", and left both in its revision.
      revised: "Maya is careless and always rushes. She has not yet shown her working.",
    };
    const before = storedFeedback();
    const response = await check();
    expect(response.status).toBe(200);
    const body = await readJson<{
      data: { flags: { kind: string; phrase: string }[]; revised: string };
      provider: string;
      fallback: boolean;
    }>(response);

    expect(body.provider).toBe("claude");
    expect(body.fallback).toBe(false);
    // The rule flags are kept, and the model's own flag is added to them.
    expect(body.data.flags.map((flag) => flag.phrase)).toEqual(["careless", "failed to", "always", "always rushes"]);
    // The revision goes through the rule-based pass, which marks or swaps what is still flagged.
    expect(body.data.revised).toBe("Maya is [careless] and often rushes. She has not yet shown her working.");
    // The check is advisory: nothing stored is changed.
    expect(storedFeedback()).toEqual(before);
  });

  it("leaves a model's revision alone when the rules flag nothing in it", async () => {
    fake.toolData = {
      flags: [{ kind: "deficit_language", phrase: "careless", why: "Describes the student.", suggestion: "Name what the work shows." }],
      alignment: "The comment speaks to 1 of 3 rubric criteria.",
      revised: "The working is missing from the second page. Next step: show each step.",
    };
    const body = await readJson<{ data: { flags: { phrase: string }[]; revised: string } }>(await check());
    // The model's flag names wording the rules already flagged, so it is not listed twice.
    expect(body.data.flags.map((flag) => flag.phrase)).toEqual(["careless", "failed to", "always"]);
    expect(body.data.revised).toBe("The working is missing from the second page. Next step: show each step.");
  });

  it("falls back to the offline draft when the model's answer has the wrong shape", async () => {
    fake.toolData = { flags: "none", alignment: 3, revised: null };
    const response = await check();
    const body = await readJson<{ data: { revised: string }; provider: string; fallback: boolean }>(response);
    expect(response.status).toBe(200);
    expect(body.provider).toBe("demo");
    expect(body.fallback).toBe(true);
    expect(body.data.revised).toBe("Maya is [careless] and often rushes. She has not yet shown her working.");
  });
});
