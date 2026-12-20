import { describe, expect, it } from "vitest";
import { GET as listTools, POST as addTool } from "@/app/api/leader/tools/route";
import { PATCH as patchTool } from "@/app/api/leader/tools/[id]/route";
import { GET as listReviews, POST as recordReview } from "@/app/api/leader/early-warning/reviews/route";
import { GET as earlyWarning } from "@/app/api/leader/early-warning/route";
import { GET as overview } from "@/app/api/leader/overview/route";
import { getDb } from "@/lib/db/connection";
import { listApprovedToolsForFamilies } from "@/lib/services/governance";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";

useTestDb();

const params = (id: string) => ({ params: Promise.resolve({ id }) });

interface ToolBody {
  id: string;
  name: string;
  purpose: string;
  dataShared: string;
  vendorUrl: string | null;
  status: string;
  notes: string | null;
  addedByName: string;
  createdAt: string;
  updatedAt: string;
}

interface ReviewBody {
  id: string;
  studentId: string;
  studentName: string;
  decision: string;
  reason: string;
  reviewerName: string;
  createdAt: string;
  levelAtReview: string;
}

/** A second school with one student, so school scoping can be checked. */
function seedOtherSchool(): void {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare("INSERT INTO schools (id, name, timezone, policy_json, created_at) VALUES (?, ?, ?, ?, ?)").run(
    "sch_other",
    "Other School",
    "America/Los_Angeles",
    "{}",
    now,
  );
  db.prepare(
    "INSERT INTO users (id, school_id, email, password_hash, name, role, grade_level, locale, created_at) VALUES (?, ?, ?, ?, ?, 'student', 5, 'en', ?)",
  ).run("stu_other", "sch_other", "other.student@example.com", "x", "Other Student", now);
  db.prepare(
    "INSERT INTO approved_tools (id, school_id, name, purpose, data_shared, vendor_url, status, notes, added_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(
    "tool_other",
    "sch_other",
    "Other School Tool",
    "Used at another school.",
    "",
    null,
    "approved",
    "Not visible to Maple Grove.",
    "stu_other",
    now,
    now,
  );
}

describe("approved-tool inventory", () => {
  it("needs a signed-in leader", async () => {
    expect((await listTools(apiRequest("/api/leader/tools"))).status).toBe(401);
    expect((await addTool(apiRequest("/api/leader/tools", { method: "POST", body: { name: "x", purpose: "y" } }))).status).toBe(401);
    expect((await patchTool(apiRequest("/api/leader/tools/tool_seed_hints", { method: "PATCH", body: { status: "retired" } }), params("tool_seed_hints"))).status).toBe(401);

    const tool = { name: "Practice Coach", purpose: "Gives feedback on practice sentences." };
    expect((await listTools(apiRequest("/api/leader/tools", { user: ACCOUNTS.teacher }))).status).toBe(403);
    expect((await addTool(apiRequest("/api/leader/tools", { method: "POST", user: ACCOUNTS.parent, body: tool }))).status).toBe(403);
    expect((await addTool(apiRequest("/api/leader/tools", { method: "POST", user: ACCOUNTS.student, body: tool }))).status).toBe(403);
    expect(
      (await patchTool(apiRequest("/api/leader/tools/tool_seed_hints", { method: "PATCH", user: ACCOUNTS.teacher, body: { status: "retired" } }), params("tool_seed_hints"))).status,
    ).toBe(403);
  });

  it("lists the seeded tools and leaves retired ones out unless asked", async () => {
    const response = await listTools(apiRequest("/api/leader/tools", { user: ACCOUNTS.leader }));
    expect(response.status).toBe(200);
    const { tools } = await readJson<{ tools: ToolBody[] }>(response);
    expect(tools.map((tool) => tool.name)).toEqual(["Homework Hint Bot", "Reading Level Checker"]);
    expect(tools.every((tool) => tool.status !== "retired")).toBe(true);
    expect(tools[0]).toMatchObject({
      id: "tool_seed_hints",
      status: "approved",
      addedByName: "Dr. Sarah Chen",
      notes: "Reviewed by the teaching team. Hints only, never a full answer.",
    });
    // Plain objects, so a page or a client component can receive them.
    expect(Object.getPrototypeOf(tools[0])).toBe(Object.prototype);

    const withRetired = await listTools(apiRequest("/api/leader/tools?retired=1", { user: ACCOUNTS.leader }));
    const all = await readJson<{ tools: ToolBody[] }>(withRetired);
    expect(all.tools.map((tool) => tool.status).sort()).toEqual(["approved", "retired", "under_review"]);
  });

  it("lets a leader add a tool", async () => {
    const created = await addTool(
      apiRequest("/api/leader/tools", {
        method: "POST",
        user: ACCOUNTS.leader,
        body: {
          name: "Practice Coach",
          purpose: "Gives feedback on practice sentences.",
          dataShared: "The sentence a student typed.",
          vendorUrl: "https://example.com/practice-coach",
          notes: "Approved for grades 5 to 7.",
        },
      }),
    );
    expect(created.status).toBe(201);
    const { id } = await readJson<{ id: string }>(created);
    expect(id).toMatch(/^tool_/);

    const { tools } = await readJson<{ tools: ToolBody[] }>(
      await listTools(apiRequest("/api/leader/tools", { user: ACCOUNTS.leader })),
    );
    const added = tools.find((tool) => tool.id === id)!;
    expect(added).toMatchObject({
      name: "Practice Coach",
      purpose: "Gives feedback on practice sentences.",
      dataShared: "The sentence a student typed.",
      vendorUrl: "https://example.com/practice-coach",
      status: "approved",
      notes: "Approved for grades 5 to 7.",
      addedByName: "Dr. Sarah Chen",
    });
  });

  it("refuses a tool that is missing fields, too long, or has a link that is not http(s)", async () => {
    const cases: Record<string, unknown>[] = [
      { purpose: "Gives feedback." },
      { name: "  ", purpose: "Gives feedback." },
      { name: "Practice Coach" },
      { name: "x".repeat(121), purpose: "Gives feedback." },
      { name: "Practice Coach", purpose: "y".repeat(501) },
      { name: "Practice Coach", purpose: "Gives feedback.", dataShared: "z".repeat(501) },
      { name: "Practice Coach", purpose: "Gives feedback.", notes: "z".repeat(501) },
      { name: "Practice Coach", purpose: "Gives feedback.", vendorUrl: "example.com/practice" },
      { name: "Practice Coach", purpose: "Gives feedback.", vendorUrl: "javascript:alert(1)" },
      { name: "Practice Coach", purpose: "Gives feedback.", vendorUrl: "ftp://example.com/x" },
      { name: "Practice Coach", purpose: "Gives feedback.", status: "deleted" },
      { name: 42, purpose: "Gives feedback." },
    ];
    for (const body of cases) {
      const response = await addTool(apiRequest("/api/leader/tools", { method: "POST", user: ACCOUNTS.leader, body }));
      expect(response.status, JSON.stringify(body).slice(0, 60)).toBe(400);
    }
    const count = getDb().prepare("SELECT COUNT(*) AS n FROM approved_tools").get() as { n: number };
    expect(count.n).toBe(3);
  });

  it("lets a leader update a tool and never deletes it", async () => {
    const before = getDb().prepare("SELECT updated_at FROM approved_tools WHERE id = 'tool_seed_reading'").get() as {
      updated_at: string;
    };
    const response = await patchTool(
      apiRequest("/api/leader/tools/tool_seed_reading", {
        method: "PATCH",
        user: ACCOUNTS.leader,
        body: { status: "approved", notes: "Vendor confirmed writing samples are deleted after 30 days." },
      }),
      params("tool_seed_reading"),
    );
    expect(response.status).toBe(200);
    const { tool } = await readJson<{ tool: ToolBody }>(response);
    expect(tool).toMatchObject({
      id: "tool_seed_reading",
      status: "approved",
      notes: "Vendor confirmed writing samples are deleted after 30 days.",
      // Fields that were not sent are untouched.
      name: "Reading Level Checker",
      vendorUrl: "https://example.com/reading-level-checker",
    });
    expect(tool.updatedAt > before.updated_at).toBe(true);

    // Retiring keeps the record.
    const retired = await patchTool(
      apiRequest("/api/leader/tools/tool_seed_reading", { method: "PATCH", user: ACCOUNTS.leader, body: { status: "retired" } }),
      params("tool_seed_reading"),
    );
    expect(retired.status).toBe(200);
    const rows = getDb().prepare("SELECT status FROM approved_tools WHERE id = 'tool_seed_reading'").all() as unknown as { status: string }[];
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "retired" });

    // The other fields change too, and an empty string clears the link.
    const edited = await patchTool(
      apiRequest("/api/leader/tools/tool_seed_hints", {
        method: "PATCH",
        user: ACCOUNTS.leader,
        body: { name: "Homework Hint Bot (grades 4 to 7)", dataShared: "The question and the grade level.", vendorUrl: null, notes: "" },
      }),
      params("tool_seed_hints"),
    );
    expect(edited.status).toBe(200);
    expect((await readJson<{ tool: ToolBody }>(edited)).tool).toMatchObject({
      name: "Homework Hint Bot (grades 4 to 7)",
      purpose: "Gives students hints on practice questions inside a topic a teacher has set.",
      dataShared: "The question and the grade level.",
      vendorUrl: null,
      notes: null,
      status: "approved",
    });
  });

  it("validates an update", async () => {
    for (const body of [
      {},
      { status: "deleted" },
      { name: "x".repeat(121) },
      { vendorUrl: "javascript:alert(1)" },
      { name: 42 },
    ]) {
      const response = await patchTool(
        apiRequest("/api/leader/tools/tool_seed_hints", { method: "PATCH", user: ACCOUNTS.leader, body }),
        params("tool_seed_hints"),
      );
      expect(response.status, JSON.stringify(body).slice(0, 40)).toBe(400);
    }
  });

  it("does not touch a tool in another school or an unknown id", async () => {
    seedOtherSchool();
    const other = await patchTool(
      apiRequest("/api/leader/tools/tool_other", { method: "PATCH", user: ACCOUNTS.leader, body: { status: "retired" } }),
      params("tool_other"),
    );
    expect(other.status).toBe(404);
    const unknown = await patchTool(
      apiRequest("/api/leader/tools/tool_missing", { method: "PATCH", user: ACCOUNTS.leader, body: { status: "retired" } }),
      params("tool_missing"),
    );
    expect(unknown.status).toBe(404);
    const row = getDb().prepare("SELECT status FROM approved_tools WHERE id = 'tool_other'").get() as { status: string };
    expect(row.status).toBe("approved");

    // The other school's tool is left out of the leader's list, retired ones
    // included, and out of what families see.
    const { tools } = await readJson<{ tools: ToolBody[] }>(
      await listTools(apiRequest("/api/leader/tools?retired=1", { user: ACCOUNTS.leader })),
    );
    expect(tools.map((tool) => tool.id)).not.toContain("tool_other");
    expect(tools.map((tool) => tool.name)).not.toContain("Other School Tool");
    expect(listApprovedToolsForFamilies("sch_maple").map((tool) => tool.id)).not.toContain("tool_other");
  });

  it("shows families only the approved tools, and never the internal notes", async () => {
    const tools = listApprovedToolsForFamilies("sch_maple");
    expect(tools.map((tool) => tool.name)).toEqual(["Homework Hint Bot"]);
    // Still under review: not something a family should read as approved.
    expect(tools.map((tool) => tool.id)).not.toContain("tool_seed_reading");
    for (const tool of tools) {
      expect(Object.keys(tool).sort()).toEqual(["dataShared", "id", "name", "purpose", "status"]);
      expect(tool).not.toHaveProperty("notes");
      expect(tool).not.toHaveProperty("vendorUrl");
      expect(tool.status).toBe("approved");
    }
  });
});

describe("early-warning review record", () => {
  it("needs a signed-in educator", async () => {
    expect((await listReviews(apiRequest("/api/leader/early-warning/reviews"))).status).toBe(401);
    expect((await recordReview(apiRequest("/api/leader/early-warning/reviews", { method: "POST", body: { studentId: "stu_zara", decision: "no_action", reason: "x" } }))).status).toBe(401);

    expect((await listReviews(apiRequest("/api/leader/early-warning/reviews", { user: ACCOUNTS.teacher }))).status).toBe(403);
    expect((await listReviews(apiRequest("/api/leader/early-warning/reviews", { user: ACCOUNTS.parent }))).status).toBe(403);
    const review = { studentId: "stu_zara", decision: "no_action", reason: "Scores are rising again." };
    expect((await recordReview(apiRequest("/api/leader/early-warning/reviews", { method: "POST", user: ACCOUNTS.parent, body: review }))).status).toBe(403);
    expect((await recordReview(apiRequest("/api/leader/early-warning/reviews", { method: "POST", user: ACCOUNTS.student, body: review }))).status).toBe(403);
  });

  it("lets a leader and a teacher record a decision with its reason", async () => {
    const byLeader = await recordReview(
      apiRequest("/api/leader/early-warning/reviews", {
        method: "POST",
        user: ACCOUNTS.leader,
        body: { studentId: "stu_marcus", decision: "action_taken", reason: "Behaviour plan agreed with the year team." },
      }),
    );
    expect(byLeader.status).toBe(201);
    const byTeacher = await recordReview(
      apiRequest("/api/leader/early-warning/reviews", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: { studentId: "stu_zara", decision: "no_action", reason: "Scores dipped during a long illness and are rising again." },
      }),
    );
    expect(byTeacher.status).toBe(201);

    const rows = getDb()
      .prepare("SELECT student_id, reviewer_id, decision, reason, level_at_review, factors_json FROM early_warning_reviews WHERE id != 'ewr_seed_chloe' ORDER BY student_id")
      .all() as unknown as {
      student_id: string;
      reviewer_id: string;
      decision: string;
      reason: string;
      level_at_review: string;
      factors_json: string;
    }[];
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      student_id: "stu_marcus",
      reviewer_id: "ldr_chen",
      decision: "action_taken",
      reason: "Behaviour plan agreed with the year team.",
      level_at_review: "concern",
    });
    expect(rows[1]).toMatchObject({
      student_id: "stu_zara",
      reviewer_id: "tch_rivera",
      decision: "no_action",
      level_at_review: "watch",
    });

    // The snapshot keeps the factors the flag was built from, and nothing about
    // which groups a student belongs to.
    const factors = JSON.parse(rows[0].factors_json) as { id: string }[];
    expect(factors.map((factor) => factor.id)).toContain("behavior_cluster");
    expect(rows[0].factors_json).not.toMatch(/ELL|FRPL|SPED/);
  });

  it("refuses an on-track student, a missing reason and an unknown decision", async () => {
    const post = (body: unknown, user = ACCOUNTS.leader) =>
      recordReview(apiRequest("/api/leader/early-warning/reviews", { method: "POST", user, body }));

    expect((await post({ studentId: "stu_maya", decision: "no_action", reason: "Nothing to review." })).status).toBe(400);
    expect((await post({ studentId: "stu_zara", decision: "no_action", reason: "   " })).status).toBe(400);
    expect((await post({ studentId: "stu_zara", decision: "no_action" })).status).toBe(400);
    expect((await post({ studentId: "stu_zara", decision: "no_action", reason: "x".repeat(501) })).status).toBe(400);
    expect((await post({ studentId: "stu_zara", decision: "maybe", reason: "Scores are rising again." })).status).toBe(400);

    const count = getDb().prepare("SELECT COUNT(*) AS n FROM early_warning_reviews").get() as { n: number };
    expect(count.n).toBe(1);
  });

  it("does not touch a student in another school or an unknown student", async () => {
    seedOtherSchool();
    const other = await recordReview(
      apiRequest("/api/leader/early-warning/reviews", {
        method: "POST",
        user: ACCOUNTS.leader,
        body: { studentId: "stu_other", decision: "no_action", reason: "Not our student." },
      }),
    );
    expect(other.status).toBe(404);
    const unknown = await recordReview(
      apiRequest("/api/leader/early-warning/reviews", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: { studentId: "stu_missing", decision: "no_action", reason: "No such student." },
      }),
    );
    expect(unknown.status).toBe(404);
  });

  it("shows the latest review under each flagged student", async () => {
    const seeded = await readJson<{
      students: { studentId: string; latestReview: { decision: string; reason: string; reviewerName: string; levelAtReview: string } | null }[];
    }>(await earlyWarning(apiRequest("/api/leader/early-warning", { user: ACCOUNTS.leader })));
    const chloe = seeded.students.find((student) => student.studentId === "stu_chloe")!;
    expect(chloe.latestReview).toMatchObject({
      decision: "no_action",
      reviewerName: "Dr. Sarah Chen",
      levelAtReview: "watch",
    });
    expect(chloe.latestReview?.reason).toContain("medical note");
    const zara = seeded.students.find((student) => student.studentId === "stu_zara")!;
    expect(zara.latestReview).toBeNull();

    await recordReview(
      apiRequest("/api/leader/early-warning/reviews", {
        method: "POST",
        user: ACCOUNTS.leader,
        body: { studentId: "stu_chloe", decision: "action_taken", reason: "Second look: a morning check-in starts this week." },
      }),
    );

    const updated = await readJson<{
      students: { studentId: string; latestReview: { decision: string; reason: string; reviewerName: string; createdAt: string } | null }[];
    }>(await earlyWarning(apiRequest("/api/leader/early-warning", { user: ACCOUNTS.leader })));
    const chloeAgain = updated.students.find((student) => student.studentId === "stu_chloe")!;
    expect(chloeAgain.latestReview).toMatchObject({
      decision: "action_taken",
      reason: "Second look: a morning check-in starts this week.",
      reviewerName: "Dr. Sarah Chen",
    });
  });

  it("lists the school's reviews, newest first", async () => {
    const response = await listReviews(apiRequest("/api/leader/early-warning/reviews", { user: ACCOUNTS.leader }));
    expect(response.status).toBe(200);
    const { reviews } = await readJson<{ reviews: ReviewBody[] }>(response);
    expect(reviews).toHaveLength(1);
    expect(reviews[0]).toMatchObject({
      id: "ewr_seed_chloe",
      studentId: "stu_chloe",
      studentName: "Chloe Dubois",
      decision: "no_action",
      reviewerName: "Dr. Sarah Chen",
      levelAtReview: "watch",
    });

    await recordReview(
      apiRequest("/api/leader/early-warning/reviews", {
        method: "POST",
        user: ACCOUNTS.leader,
        body: { studentId: "stu_chloe", decision: "action_taken", reason: "A morning check-in starts this week." },
      }),
    );
    const after = await readJson<{ reviews: ReviewBody[] }>(
      await listReviews(apiRequest("/api/leader/early-warning/reviews?limit=1", { user: ACCOUNTS.leader })),
    );
    expect(after.reviews).toHaveLength(1);
    expect(after.reviews[0].decision).toBe("action_taken");
  });

  it("counts the latest decision per student in the overview", async () => {
    const read = async () =>
      readJson<{ reviews: { noAction: number; actionTaken: number }; equity: { group: string; reviewedNoAction: number }[] }>(
        await overview(apiRequest("/api/leader/overview", { user: ACCOUNTS.leader })),
      );

    const seeded = await read();
    expect(seeded.reviews).toEqual({ noAction: 1, actionTaken: 0 });
    const equity = new Map(seeded.equity.map((row) => [row.group, row.reviewedNoAction]));
    expect(equity.get("All students")).toBe(1);
    expect(equity.get("FRPL")).toBe(1);
    expect(equity.get("SPED")).toBe(1);
    expect(equity.get("ELL")).toBe(0);

    // A second review for the same student replaces the first in the counts.
    await recordReview(
      apiRequest("/api/leader/early-warning/reviews", {
        method: "POST",
        user: ACCOUNTS.leader,
        body: { studentId: "stu_chloe", decision: "action_taken", reason: "A morning check-in starts this week." },
      }),
    );
    await recordReview(
      apiRequest("/api/leader/early-warning/reviews", {
        method: "POST",
        user: ACCOUNTS.teacher,
        body: { studentId: "stu_marcus", decision: "no_action", reason: "The year team is already working with him." },
      }),
    );

    const after = await read();
    expect(after.reviews).toEqual({ noAction: 1, actionTaken: 1 });
    // Chloe is no longer counted; Marcus, who is in FRPL only, is.
    const afterEquity = new Map(after.equity.map((row) => [row.group, row.reviewedNoAction]));
    expect(afterEquity.get("All students")).toBe(1);
    expect(afterEquity.get("FRPL")).toBe(1);
    expect(afterEquity.get("SPED")).toBe(0);
    expect(afterEquity.get("ELL")).toBe(0);
  });
});
