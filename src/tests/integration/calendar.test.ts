import { describe, expect, it } from "vitest";
import { GET as calendar } from "@/app/api/calendar/route";
import { getDb } from "@/lib/db/connection";
import { addDays, todayISO } from "@/lib/domain/dates";
import { ACCOUNTS, apiRequest, readJson, useTestDb } from "../helpers";

useTestDb();

const get = (query = "", user?: { id: string; role: "student" | "teacher" | "parent" | "leader" }) =>
  calendar(apiRequest(`/api/calendar${query}`, { user }));

/** Physical lines with folded continuations joined back together. */
function lines(body: string): string[] {
  const out: string[] = [];
  for (const physical of body.split("\r\n")) {
    if (physical === "") continue;
    if (physical.startsWith(" ") && out.length > 0) out[out.length - 1] += physical.slice(1);
    else out.push(physical);
  }
  return out;
}

function summaries(body: string): string[] {
  return lines(body)
    .filter((line) => line.startsWith("SUMMARY:"))
    .map((line) => line.slice("SUMMARY:".length));
}

function uids(body: string): string[] {
  return lines(body)
    .filter((line) => line.startsWith("UID:"))
    .map((line) => line.slice("UID:".length).replace("@brightpath.local", ""));
}

function assignmentIdsFor(parentId: string): string[] {
  const rows = getDb()
    .prepare(
      `SELECT DISTINCT a.id FROM assignments a
       JOIN enrollments e ON e.class_id = a.class_id
       JOIN guardian_links g ON g.student_id = e.student_id
       WHERE g.parent_id = ?`,
    )
    .all(parentId) as unknown as { id: string }[];
  return rows.map((row) => row.id).sort();
}

function addTeachersOnlyEvent(): string {
  const id = "evt_staff_only";
  getDb()
    .prepare("INSERT INTO events (id, school_id, title, starts_at, ends_at, location, audience) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run(id, "sch_maple", "Staff professional development", `${addDays(todayISO(), 3)}T08:30:00`, null, "Library", "teachers");
  return id;
}

describe("calendar export", () => {
  it("refuses a request with no session", async () => {
    const response = await get();
    expect(response.status).toBe(401);
    const body = await readJson<{ error: { code: string } }>(response);
    expect(body.error.code).toBe("unauthenticated");
  });

  it("sends the file headers", async () => {
    const response = await get("", ACCOUNTS.student);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/calendar; charset=utf-8");
    expect(response.headers.get("content-disposition")).toBe('attachment; filename="brightpath.ics"');
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("gives a student their open assignments and the school events", async () => {
    const response = await get("", ACCOUNTS.student);
    const body = await response.text();
    const ids = uids(body);
    expect(ids).toContain("evt_conferences");
    expect(ids).toContain("asg_frac_add");
    expect(ids).toContain("asg_main_idea");
    // Work already handed in is not on the calendar.
    expect(ids).not.toContain("asg_frac_equiv");
    // Neither is another grade's work.
    expect(ids).not.toContain("asg_linear");
    expect(summaries(body)).toContain("Parent-teacher conferences");
    expect(summaries(body)).toContain("Adding fractions with unlike denominators");
    expect(lines(body)[0]).toBe("BEGIN:VCALENDAR");
    expect(lines(body)).toContain("PRODID:-//BrightPath//K-12//EN");
    expect(lines(body)).toContain("X-WR-CALNAME:Maple Grove K-8 School");
    // A due date is an all-day item. The date comes from the seeded row rather
    // than a second read of the clock, so a run that crosses midnight is stable.
    const seeded = getDb().prepare("SELECT due_date FROM assignments WHERE id = 'asg_frac_add'").get() as { due_date: string };
    expect(lines(body)).toContain("DTSTART;VALUE=DATE:" + seeded.due_date.replace(/-/g, ""));
  });

  it("gives a parent both children's work and nothing from another family", async () => {
    const response = await get("", ACCOUNTS.parent);
    const body = await response.text();
    const ids = uids(body);
    const allowed = assignmentIdsFor(ACCOUNTS.parent.id);
    expect(allowed).toContain("asg_frac_add");
    expect(allowed).toContain("asg_linear");
    for (const id of ids) {
      if (id.startsWith("asg_")) expect(allowed).toContain(id);
    }
    expect(ids).toContain("asg_frac_add");
    expect(ids).toContain("asg_linear");
    expect(ids).not.toContain("asg_g4_main");
    // The description says whose work it is.
    const descriptions = lines(body).filter((line) => line.startsWith("DESCRIPTION:"));
    expect(descriptions.some((line) => line.includes("Maya Lin") && line.includes("Grade 5 Math"))).toBe(true);
    expect(descriptions.some((line) => line.includes("Leo Lin") && line.includes("Grade 7 Math"))).toBe(true);
  });

  it("keeps one entry per assignment when siblings share a class", async () => {
    // A second child of the same family, in Maya's class, and work nobody has
    // started, so the outcome does not depend on the seed's random submissions.
    getDb()
      .prepare("INSERT INTO guardian_links (parent_id, student_id, relationship, is_primary) VALUES (?, ?, ?, 1)")
      .run(ACCOUNTS.parent.id, "stu_ethan", "Parent");
    getDb()
      .prepare(
        `INSERT INTO assignments (id, class_id, title, description, subject, due_date, status, created_by, ai_generated, questions_json, rubric_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'published', ?, 0, '[]', '[]', ?)`,
      )
      .run(
        "asg_sibling",
        "cls_g5math",
        "Shared class work",
        "One entry for both siblings.",
        "Math",
        addDays(todayISO(), 3),
        "tch_rivera",
        new Date().toISOString(),
      );

    const body = await (await get("", ACCOUNTS.parent)).text();
    const ids = uids(body);
    // Two children, one class: one VEVENT per assignment, and no UID twice.
    expect(ids.filter((id) => id === "asg_sibling")).toHaveLength(1);
    expect(new Set(ids).size).toBe(ids.length);
    const description = lines(body).find(
      (line) => line.startsWith("DESCRIPTION:") && line.includes("One entry for both siblings."),
    );
    expect(description).toContain("Maya Lin");
    expect(description).toContain("Ethan Wright");
    expect(description).toContain("Grade 5 Math");

    // The single-item export says the same thing, whichever child the page is for.
    const single = await (await get("?assignment=asg_sibling", ACCOUNTS.parent)).text();
    expect(uids(single)).toEqual(["asg_sibling"]);
    const singleDescription = lines(single).find((line) => line.startsWith("DESCRIPTION:"));
    expect(singleDescription).toContain("Maya Lin");
    expect(singleDescription).toContain("Ethan Wright");
  });

  it("gives a teacher only their own classes", async () => {
    const response = await get("", ACCOUNTS.teacher);
    const ids = uids(await response.text());
    expect(ids).toContain("asg_frac_add");
    expect(ids).toContain("asg_food_chains");
    expect(ids).not.toContain("asg_main_idea");
    expect(ids).not.toContain("asg_linear");
  });

  it("gives a leader the school events only", async () => {
    const ids = uids(await (await get("", ACCOUNTS.leader)).text());
    expect(ids).toContain("evt_conferences");
    expect(ids.some((id) => id.startsWith("asg_"))).toBe(false);
  });

  it("exports one event", async () => {
    const response = await get("?event=evt_conferences", ACCOUNTS.parent);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toBe('attachment; filename="brightpath-event.ics"');
    const body = await response.text();
    expect(uids(body)).toEqual(["evt_conferences"]);
    expect(lines(body).filter((line) => line === "BEGIN:VEVENT")).toHaveLength(1);
  });

  it("exports one assignment", async () => {
    const response = await get("?assignment=asg_frac_add", ACCOUNTS.student);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toBe('attachment; filename="brightpath-assignment.ics"');
    const body = await response.text();
    expect(uids(body)).toEqual(["asg_frac_add"]);
    expect(summaries(body)).toEqual(["Adding fractions with unlike denominators"]);
  });

  it("hides another family's assignment", async () => {
    expect((await get("?assignment=asg_g4_main", ACCOUNTS.parent)).status).toBe(404);
    expect((await get("?assignment=asg_g4_main", ACCOUNTS.student)).status).toBe(404);
  });

  it("hides another teacher's assignment", async () => {
    expect((await get("?assignment=asg_linear", ACCOUNTS.teacher)).status).toBe(404);
    expect((await get("?assignment=asg_frac_add", ACCOUNTS.otherTeacher)).status).toBe(404);
  });

  it("hides an assignment that has already been handed in", async () => {
    expect((await get("?assignment=asg_frac_equiv", ACCOUNTS.student)).status).toBe(404);
    // The family of that student does not see it either.
    expect((await get("?assignment=asg_frac_equiv", ACCOUNTS.parent)).status).toBe(404);
  });

  it("hides an event for another audience", async () => {
    const id = addTeachersOnlyEvent();
    expect((await get(`?event=${id}`, ACCOUNTS.parent)).status).toBe(404);
    expect((await get(`?event=${id}`, ACCOUNTS.student)).status).toBe(404);
    expect((await get(`?event=${id}`, ACCOUNTS.teacher)).status).toBe(200);
    // It is not in the parent's whole calendar either.
    expect(uids(await (await get("", ACCOUNTS.parent)).text())).not.toContain(id);
  });

  it("hides an event that does not exist", async () => {
    expect((await get("?event=evt_nothing", ACCOUNTS.leader)).status).toBe(404);
  });

  it("refuses to export an event and an assignment at once", async () => {
    const response = await get("?event=evt_conferences&assignment=asg_frac_add", ACCOUNTS.student);
    expect(response.status).toBe(400);
    const body = await readJson<{ error: { code: string } }>(response);
    expect(body.error.code).toBe("invalid");
  });

  it("serves any signed-in role", async () => {
    for (const account of [ACCOUNTS.student, ACCOUNTS.teacher, ACCOUNTS.parent, ACCOUNTS.leader]) {
      expect((await get("", account)).status).toBe(200);
    }
  });
});
