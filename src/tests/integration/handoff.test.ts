import { describe, expect, it } from "vitest";
import { getDb } from "@/lib/db/connection";
import { findUserById } from "@/lib/auth/user";
import { addDays, todayInZone } from "@/lib/domain/dates";
import { en } from "@/lib/i18n/dictionaries/en";
import { t } from "@/lib/i18n/translate";
import { getSchool } from "@/lib/services/school";
import { createAssignment, getClassHandoff, type ClassHandoff } from "@/lib/services/teacher";
import { createSpace } from "@/lib/services/tutor";
import type { Question, SpaceGuardrails } from "@/lib/types";
import { useTestDb } from "../helpers";

useTestDb();

const TEACHER = "tch_rivera";
const OTHER_TEACHER = "tch_nair";
const CLASS = "cls_g5math";

/** Every key anywhere in the payload, so a field added by accident is caught. */
function allKeys(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) {
    for (const item of value) allKeys(item, found);
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      found.push(key);
      allKeys(item, found);
    }
  }
  return found;
}

function seededRoster(classId: string): string[] {
  return (
    getDb()
      .prepare("SELECT u.name FROM enrollments e JOIN users u ON u.id = e.student_id WHERE e.class_id = ? ORDER BY u.name")
      .all(classId) as unknown as { name: string }[]
  ).map((row) => row.name);
}

describe("substitute hand-off", () => {
  it("gives the teacher the class, its open spaces, the work still due and the roster", () => {
    const handoff = getClassHandoff(TEACHER, CLASS);
    expect(handoff).not.toBeNull();
    const data = handoff as ClassHandoff;

    expect(data.class).toEqual({
      id: CLASS,
      name: "Grade 5 Math",
      subject: "Math",
      gradeLevel: 5,
      room: "204",
      period: "1",
    });

    // Only this class's spaces, and only the ones open to students.
    expect(data.spaces.map((space) => space.id)).toEqual(["spc_fractions"]);
    expect(data.spaces[0]).toMatchObject({
      title: "Fractions: adding with unlike denominators",
      topic: "adding fractions with unlike denominators",
      timeLimitMinutes: 20,
    });
    expect(data.spaces[0].instructions.length).toBeGreaterThan(20);

    // Published work due today or later; the past-due assignment is left out.
    expect(data.assignments.map((assignment) => assignment.id)).toEqual(["asg_frac_add", "asg_frac_word"]);
    const first = data.assignments[0];
    expect(first.title).toBe("Adding fractions with unlike denominators");
    // The hand-off reports the due date the assignment was seeded with; reading
    // it from the row keeps the check stable if the run crosses midnight.
    const seededDue = getDb().prepare("SELECT due_date FROM assignments WHERE id = 'asg_frac_add'").get() as {
      due_date: string;
    };
    expect(first.dueDate).toBe(seededDue.due_date);
    expect(first.description.length).toBeGreaterThan(10);
    expect(first.questions).toHaveLength(4);
    expect(first.questions[0]).toMatchObject({
      id: "q1",
      type: "multiple_choice",
      prompt: "What is 1/2 + 1/4?",
      points: 1,
      options: ["3/4", "2/6", "1/6", "2/4"],
    });
    expect(first.questions[2].options).toEqual([]);
    expect(first.rubric.map((criterion) => criterion.criterion)).toEqual([
      "Understanding",
      "Working shown",
      "Accuracy",
    ]);

    // Names only, alphabetical.
    const names = data.roster.map((student) => student.name);
    expect(names).toEqual(seededRoster(CLASS));
    expect(names).toEqual([...names].sort());
    expect(names.length).toBeGreaterThan(0);
    expect(data.roster.every((student) => Object.keys(student).sort().join() === "id,name")).toBe(true);
  });

  it("returns null for another teacher's class and for a class that does not exist", () => {
    expect(getClassHandoff(TEACHER, "cls_g5ela")).toBeNull(); // taught by tch_okafor
    expect(getClassHandoff(OTHER_TEACHER, CLASS)).toBeNull();
    expect(getClassHandoff(TEACHER, "cls_does_not_exist")).toBeNull();
  });

  it("carries no risk, attendance, behaviour, grade or contact fields", () => {
    const handoff = getClassHandoff(TEACHER, CLASS) as ClassHandoff;
    const forbidden = new Set([
      "risk",
      "riskLevel",
      "level",
      "factors",
      "onTrack",
      "watch",
      "concern",
      "attendance",
      "attendanceRate",
      "chronicallyAbsent",
      "consecutiveAbsences",
      "behavior",
      "behaviour",
      "behaviorIncidents",
      "completionRate",
      "averagePct",
      "grade",
      "grades",
      "score",
      "maxScore",
      "feedback",
      "email",
      "phone",
      "contact",
      "address",
      "guardian",
      "parent",
      "parentName",
      "locale",
      "aiUseNote",
      "submission",
      "submissions",
    ]);
    const keys = allKeys(handoff);
    expect(keys.filter((key) => forbidden.has(key))).toEqual([]);

    // Nothing in the payload leaks a student's email or the risk wording.
    const serialized = JSON.stringify(handoff);
    expect(serialized).not.toContain("@maplegrove.edu");
    expect(serialized).not.toContain("@example.com");
    for (const word of ["risk", "attendance", "behavio", "score", "email", "phone"]) {
      expect(serialized.toLowerCase()).not.toContain(word);
    }
  });

  it("gives questions without correctIndex, acceptedAnswers or explanation", () => {
    const handoff = getClassHandoff(TEACHER, CLASS) as ClassHandoff;
    const stored = JSON.parse(
      (getDb().prepare("SELECT questions_json FROM assignments WHERE id = ?").get("asg_frac_add") as { questions_json: string })
        .questions_json,
    ) as Question[];
    expect(stored.some((question) => question.correctIndex !== undefined)).toBe(true);
    expect(stored.some((question) => (question.acceptedAnswers?.length ?? 0) > 0)).toBe(true);
    expect(stored.some((question) => question.explanation !== undefined)).toBe(true);

    for (const assignment of handoff.assignments) {
      for (const question of assignment.questions) {
        expect(Object.keys(question).sort()).toEqual(["hint", "id", "options", "points", "prompt", "type"]);
      }
    }
    const serialized = JSON.stringify(handoff);
    expect(serialized).not.toContain("correctIndex");
    expect(serialized).not.toContain("acceptedAnswers");
    expect(serialized).not.toContain("explanation");
  });

  it("describes the study partner's guardrails in words", () => {
    const handoff = getClassHandoff(TEACHER, CLASS) as ClassHandoff;
    const guardrails = handoff.spaces[0].guardrails;
    expect(guardrails.length).toBe(3);
    for (const guardrail of guardrails) {
      const sentence = t(en, guardrail.labelKey, guardrail.vars);
      expect(sentence.length).toBeGreaterThan(20);
      expect(sentence).not.toBe(guardrail.labelKey);
      expect(sentence).not.toMatch(/\{|\}|true|false|undefined/);
    }
    expect(guardrails.map((guardrail) => guardrail.labelKey)).toEqual([
      "handoff.guardrail.noDirectAnswers",
      "handoff.guardrail.workedExample",
      "handoff.guardrail.hintStep",
    ]);
    expect(t(en, "handoff.guardrail.hintStep", guardrails[2].vars)).toContain("3 of 3");
  });

  it("promises a worked solution only when the space reaches the last hint step", () => {
    const teacher = findUserById(TEACHER)!;
    // The tutor never reaches step 3 of the ladder here, so it can never show
    // a full worked solution, whatever the checkbox says.
    const guardrails: SpaceGuardrails = {
      noDirectAnswers: true,
      workedExampleAfterAttempt: true,
      maxHintLevel: 2,
    };
    createSpace(teacher, {
      classId: CLASS,
      title: "Subtracting fractions",
      topic: "subtracting fractions with unlike denominators",
      instructions: "Ask what the student has tried before any hint.",
      guardrails,
      timeLimitMinutes: 20,
      active: true,
    });

    const handoff = getClassHandoff(TEACHER, CLASS) as ClassHandoff;
    const space = handoff.spaces.find((candidate) => candidate.title === "Subtracting fractions")!;
    expect(space.guardrails.map((guardrail) => guardrail.labelKey)).toEqual([
      "handoff.guardrail.noDirectAnswers",
      "handoff.guardrail.noWorkedExample",
      "handoff.guardrail.hintStep",
    ]);
    expect(t(en, space.guardrails[1].labelKey)).toBe("It never shows a full worked solution.");
    expect(t(en, space.guardrails[2].labelKey, space.guardrails[2].vars)).toContain("2 of 3");
  });

  it("says the teacher allowed direct answers when the space has no such limit", () => {
    const teacher = findUserById(TEACHER)!;
    const guardrails: SpaceGuardrails = {
      noDirectAnswers: false,
      workedExampleAfterAttempt: true,
      maxHintLevel: 3,
    };
    createSpace(teacher, {
      classId: CLASS,
      title: "Multiplying fractions",
      topic: "multiplying fractions",
      instructions: "Ask what the student has tried before any hint.",
      guardrails,
      timeLimitMinutes: 20,
      active: true,
    });

    const handoff = getClassHandoff(TEACHER, CLASS) as ClassHandoff;
    const space = handoff.spaces.find((candidate) => candidate.title === "Multiplying fractions")!;
    expect(space.guardrails[0].labelKey).toBe("handoff.guardrail.directAnswersAllowed");
    expect(t(en, space.guardrails[0].labelKey)).toBe("The teacher has allowed it to state the final answer.");
  });

  it("leaves out drafts and work that is already past due", () => {
    const teacher = findUserById(TEACHER)!;
    // The hand-off lists work due from today in the SCHOOL's time zone, which is not the runner's.
    const today = todayInZone(getSchool(teacher.schoolId).timezone);
    const question: Question = {
      id: "q1",
      type: "multiple_choice",
      prompt: "What is 2 + 2?",
      points: 1,
      options: ["3", "4"],
      correctIndex: 1,
    };
    createAssignment(teacher, {
      classId: CLASS,
      title: "Draft for next week",
      description: "",
      dueDate: addDays(today, 3),
      questions: [question],
      rubric: [],
      status: "draft",
      aiGenerated: false,
    });
    createAssignment(teacher, {
      classId: CLASS,
      title: "Already due yesterday",
      description: "",
      dueDate: addDays(today, -1),
      questions: [question],
      rubric: [],
      status: "published",
      aiGenerated: false,
    });
    createAssignment(teacher, {
      classId: CLASS,
      title: "Due today",
      description: "",
      dueDate: today,
      questions: [question],
      rubric: [],
      status: "published",
      aiGenerated: false,
    });

    const titles = (getClassHandoff(TEACHER, CLASS) as ClassHandoff).assignments.map(
      (assignment) => assignment.title,
    );
    expect(titles).toContain("Due today");
    expect(titles).not.toContain("Draft for next week");
    expect(titles).not.toContain("Already due yesterday");
    expect(titles).not.toContain("Equivalent fractions"); // seeded, six days past due
  });
});
