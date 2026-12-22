import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { en } from "@/lib/i18n/dictionaries/en";
import { es } from "@/lib/i18n/dictionaries/es";
import { zh } from "@/lib/i18n/dictionaries/zh";
import { leader } from "@/lib/i18n/features/leader";
import { isEwBriefingDraft, type EwBriefingDraft } from "@/lib/ai/features/ew-briefing";
import { isEquityQuestionsDraft, type EquityQuestionsDraft } from "@/lib/ai/features/equity-questions";
import { isAiUseReportDraft, type AiUseReportDraft } from "@/lib/ai/features/ai-use-report";
import { isStaffBriefingDraft, type StaffBriefingDraft } from "@/lib/ai/features/staff-briefing";
import { isSafetyPatternsDraft, type SafetyPatternsDraft } from "@/lib/ai/features/safety-patterns";
import { isAttendanceOutreachDraft, type AttendanceOutreachDraft } from "@/lib/ai/features/attendance-outreach";
import { isInterventionReviewDraft, type InterventionReviewDraft } from "@/lib/ai/features/intervention-review";
import { isToolFamilySummaryDraft, type ToolFamilySummaryDraft } from "@/lib/ai/features/tool-family-summary";
import { isPolicyStatementDraft, type PolicyStatementDraft } from "@/lib/ai/features/policy-statement";

async function run<T>(tool: string, payload: Record<string, unknown>): Promise<T> {
  const result = await demoProvider.runTool(tool as never, payload);
  return result.data as T;
}

const EW = {
  students: 24,
  byLevel: [
    { level: "on_track", count: 15 },
    { level: "watch", count: 6 },
    { level: "concern", count: 3 },
  ],
  byFactor: [
    { factor: "Chronic absence", count: 3 },
    { factor: "Work not turned in", count: 4 },
    { factor: "Scores below 70%", count: 5 },
  ],
  withActivePlan: 2,
  reviewed: 4,
  notReviewed: 5,
  byGrade: [
    { grade: 4, students: 6, watch: 2, concern: 1 },
    { grade: 5, students: 6, watch: 1, concern: 0 },
    { grade: 6, students: 6, watch: 2, concern: 1 },
    { grade: 7, students: 6, watch: 1, concern: 1 },
  ],
};

describe("offline early-warning briefing", () => {
  it("writes the headline and the picture from the counts", async () => {
    const draft = await run<EwBriefingDraft>("ew_briefing", EW);
    expect(draft.headline).toBe("9 of 24 students are flagged: 3 at concern and 6 on watch.");
    expect(draft.picture).toContain("The factors carrying the most flags are Scores below 70% (5 students)");
    expect(draft.picture).toContain("2 of 9 flagged students have an active support plan, and 4 have a review recorded.");
    expect(draft.picture).toContain("grade 4 has 3 of 6 flagged");
    expect(isEwBriefingDraft(draft)).toBe(true);
  });

  it("names the gaps and says it cannot say what changed", async () => {
    const draft = await run<EwBriefingDraft>("ew_briefing", EW);
    expect(draft.gaps).toEqual([
      "5 flagged students have no review recorded.",
      "7 flagged students have no active support plan.",
    ]);
    expect(draft.changes.join(" ")).toContain("cannot say what has changed");
    expect(draft.questions[1]).toContain("Scores below 70%");
  });

  it("says so when nothing is flagged", async () => {
    const draft = await run<EwBriefingDraft>("ew_briefing", {
      ...EW,
      byLevel: [{ level: "on_track", count: 24 }],
      byFactor: [],
      withActivePlan: 0,
      reviewed: 0,
      notReviewed: 0,
    });
    expect(draft.headline).toBe("No student is flagged in today's counts.");
    expect(draft.gaps).toEqual(["Nothing is flagged, so there is no review or plan to be missing."]);
  });

  it("turns away an answer of the wrong shape", async () => {
    const draft = await run<EwBriefingDraft>("ew_briefing", EW);
    expect(isEwBriefingDraft(undefined)).toBe(false);
    expect(isEwBriefingDraft({ ...draft, extra: 1 })).toBe(false);
    expect(isEwBriefingDraft({ ...draft, gaps: "none" })).toBe(false);
  });

  it("does not throw on a malformed payload, and is deterministic", async () => {
    const draft = await run<EwBriefingDraft>("ew_briefing", { byLevel: "three", byGrade: [{ grade: "four" }] });
    expect(draft.headline).toBe("No student is flagged in today's counts.");
    expect(await run("ew_briefing", EW)).toEqual(await run("ew_briefing", EW));
  });
});

const GROUPS = [
  {
    group: "All students",
    students: 24,
    flagged: 9,
    chronicAbsenceRate: 0.125,
    watchOrConcernRate: 0.375,
    reviewedNoAction: 1,
    flaggedReviewedNoActionRate: 0.111,
  },
  {
    group: "English learners",
    students: 6,
    flagged: 3,
    chronicAbsenceRate: 0.167,
    watchOrConcernRate: 0.5,
    reviewedNoAction: 1,
    flaggedReviewedNoActionRate: 0.333,
  },
  {
    group: "Special education",
    students: 3,
    flagged: 2,
    chronicAbsenceRate: 0.3,
    watchOrConcernRate: 0.6,
    reviewedNoAction: 0,
    flaggedReviewedNoActionRate: 0,
  },
];

describe("offline equity questions", () => {
  it("states each number with the group it belongs to", async () => {
    const draft = await run<EquityQuestionsDraft>("equity_questions", { groups: GROUPS });
    expect(draft.observations[0]).toBe(
      "All students: 24 students; 13% chronically absent; 38% on watch or concern; 1 of 9 flagged students reviewed with no action.",
    );
    expect(draft.observations[1]).toContain("English learners: 6 students;");
    expect(isEquityQuestionsDraft(draft)).toBe(true);
  });

  it("states a difference as two numbers and asks what to check", async () => {
    const draft = await run<EquityQuestionsDraft>("equity_questions", { groups: GROUPS });
    const comparison = draft.observations.find((line) => line.startsWith("For comparison:"));
    expect(comparison).toContain("watch or concern is 50% for English learners and 38% for all students");
    expect(draft.questions[0]).toContain("between English learners and all students");
  });

  it("states no cause and judges no group", async () => {
    const draft = await run<EquityQuestionsDraft>("equity_questions", { groups: GROUPS });
    const stated = [...draft.observations, ...draft.questions].join(" ");
    expect(stated).not.toMatch(/because|due to|caused|better|worse|disadvantaged|failing/i);
    expect(draft.caution).toContain("do not explain why");
    expect(draft.whatToCheck.join(" ")).toContain("The counts do not show this.");
  });

  it("turns away an answer of the wrong shape", async () => {
    const draft = await run<EquityQuestionsDraft>("equity_questions", { groups: GROUPS });
    expect(isEquityQuestionsDraft(undefined)).toBe(false);
    expect(isEquityQuestionsDraft({ ...draft, caution: 1 })).toBe(false);
    expect(isEquityQuestionsDraft({ ...draft, unexpected: true })).toBe(false);
  });
});

const REPORT = {
  periodDays: 30,
  sessions: 12,
  minutes: 165,
  students: 8,
  byGrade: [
    { grade: 5, sessions: 5, minutes: 62, students: 3 },
    { grade: 6, sessions: 4, minutes: 58, students: 3 },
  ],
  actions: [
    { feature: "tutor", count: 40, ok: 40, fallback: 0 },
    { feature: "session_summary", count: 6, ok: 5, fallback: 1 },
  ],
  alerts: [
    { category: "self_harm", severity: "high", count: 1 },
    { category: "off_task", severity: "low", count: 2 },
  ],
  policy: {
    aiEnabled: true,
    tutorGrades: [4, 5, 6, 7],
    sessionLimitMinutes: 20,
    retentionDays: 365,
    hasApprovedStatement: false,
  },
  approvedTools: 1,
};

describe("offline AI use report", () => {
  it("writes one section for each part of the report", async () => {
    const draft = await run<AiUseReportDraft>("ai_use_report", REPORT);
    expect(draft.title).toBe("AI use report: the last 30 days");
    expect(draft.sections.map((section) => section.heading)).toEqual([
      "How the study partner was used",
      "What the audit log shows",
      "Safety alerts",
      "How the policy is set",
      "The tool inventory",
    ]);
    expect(draft.sections[0].body).toContain("12 study-partner sessions were started by 8 students, for 165 minutes in all.");
    expect(draft.sections[1].body).toContain("tutor (40)");
    expect(draft.sections[2].body).toContain("self harm (1 high)");
    expect(draft.sections[3].body).toContain("grades 4, 5, 6 and 7");
    expect(isAiUseReportDraft(draft)).toBe(true);
  });

  it("says what a person should review", async () => {
    const draft = await run<AiUseReportDraft>("ai_use_report", REPORT);
    expect(draft.whatToReview.join(" ")).toContain("fell back to the offline provider");
    expect(draft.whatToReview.join(" ")).toContain("high-severity alert");
    expect(draft.whatToReview.join(" ")).toContain("no approved-use statement");
    expect(draft.whatToReview[draft.whatToReview.length - 1]).toContain("before this goes to the board");
  });

  it("turns away an answer of the wrong shape", async () => {
    const draft = await run<AiUseReportDraft>("ai_use_report", REPORT);
    expect(isAiUseReportDraft(undefined)).toBe(false);
    expect(isAiUseReportDraft({ ...draft, sections: [{ heading: "x" }] })).toBe(false);
    expect(isAiUseReportDraft({ ...draft, sections: [{ heading: "x", body: "y", extra: 1 }] })).toBe(false);
  });
});

const BRIEFING_POLICY = {
  aiEnabled: true,
  tutorGrades: [4, 5, 6, 7],
  sessionLimitMinutes: 20,
  retentionDays: 365,
  approvedStatement: "BrightPath's AI study partner may be used only inside spaces a teacher has published. Teachers review every AI draft before it reaches students or families.",
};
const BRIEFING_USAGE = { sessions: 12, minutes: 165, students: 8, aiActions: 50, alerts: 4 };

describe("offline staff briefing", () => {
  it("writes the five-minute briefing for a topic it knows, from the school's own policy", async () => {
    const draft = await run<StaffBriefingDraft>("staff_briefing", {
      topic: "how the study partner's guardrails work",
      policy: BRIEFING_POLICY,
      usage: BRIEFING_USAGE,
    });
    expect(draft.title).toBe("Staff briefing: How the study partner's guardrails work");
    expect(draft.minutes).toBe(5);
    expect(draft.talkingPoints).toHaveLength(4);
    expect(draft.talkingPoints[2]).toBe(
      "In this school the study partner is open to grades 4, 5, 6 and 7, and a session lasts up to 20 minutes.",
    );
    expect(draft.talkingPoints[3]).toContain("8 students used the study partner for 165 minutes");
    expect(draft.do.length).toBeGreaterThan(0);
    expect(draft.dont.length).toBeGreaterThan(0);
    expect(isStaffBriefingDraft(draft)).toBe(true);
  });

  it("quotes the start of the approved-use statement for the family topic", async () => {
    const draft = await run<StaffBriefingDraft>("staff_briefing", {
      topic: "talking with families about AI",
      policy: BRIEFING_POLICY,
      usage: BRIEFING_USAGE,
    });
    expect(draft.talkingPoints[0]).toContain("BrightPath's AI study partner may be used only inside spaces a teacher has published.");
  });

  it("gives general points for a topic it has no notes for, and says so", async () => {
    const draft = await run<StaffBriefingDraft>("staff_briefing", {
      topic: "lunch duty",
      policy: BRIEFING_POLICY,
      usage: BRIEFING_USAGE,
    });
    expect(draft.title).toBe("Staff briefing: lunch duty");
    expect(draft.talkingPoints[draft.talkingPoints.length - 1]).toContain("no notes for this exact topic");
    expect(isStaffBriefingDraft(draft)).toBe(true);
  });

  it("turns away an answer of the wrong shape", async () => {
    const draft = await run<StaffBriefingDraft>("staff_briefing", {
      topic: "what the audit log shows",
      policy: BRIEFING_POLICY,
      usage: BRIEFING_USAGE,
    });
    expect(isStaffBriefingDraft(undefined)).toBe(false);
    expect(isStaffBriefingDraft({ ...draft, minutes: "five" })).toBe(false);
    expect(isStaffBriefingDraft({ ...draft, minutes: 2.5 })).toBe(false);
    expect(isStaffBriefingDraft({ ...draft, do: "one thing" })).toBe(false);
  });
});

const ALERTS = {
  periodDays: 30,
  total: 4,
  byCategory: [
    { label: "self_harm", count: 1 },
    { label: "distress", count: 2 },
    { label: "off_task", count: 1 },
  ],
  bySeverity: [
    { label: "high", count: 1 },
    { label: "low", count: 3 },
  ],
  byStatus: [
    { label: "open", count: 2 },
    { label: "acknowledged", count: 1 },
    { label: "resolved", count: 1 },
  ],
  byGrade: [
    { grade: 5, count: 2 },
    { grade: 6, count: 2 },
  ],
  bySpace: [{ label: "Fractions practice", count: 1 }],
  highOpenOverOneDay: 1,
};

describe("offline safety patterns", () => {
  it("describes the counts it was given", async () => {
    const draft = await run<SafetyPatternsDraft>("safety_patterns", ALERTS);
    expect(draft.overview).toBe(
      "In the last 30 days the safety check raised 4 alerts: 1 high severity and 3 low severity. 2 are open, 1 acknowledged and 1 resolved.",
    );
    const high = draft.patterns.find((entry) => entry.pattern === "High-severity alerts are in the period");
    expect(high?.detail).toBe("1 of 4 alerts are high severity, and 1 of those have been open for more than one school day.");
    // Four alerts are too few to call one space, grade or category "most": the draft says so instead.
    expect(draft.patterns.some((entry) => entry.detail.includes('The space "Fractions practice" has the most, 1 of 4 alerts.'))).toBe(true);
    expect(draft.patterns.some((entry) => entry.pattern === "There are too few alerts to compare categories")).toBe(true);
    expect(draft.patterns.some((entry) => entry.pattern === "One category carries most of the alerts")).toBe(false);
    expect(draft.questions[1]).toContain("open for more than a school day");
    expect(isSafetyPatternsDraft(draft)).toBe(true);
  });

  it("says nothing is known when no alert was raised", async () => {
    const draft = await run<SafetyPatternsDraft>("safety_patterns", {
      ...ALERTS,
      total: 0,
      byCategory: [],
      bySeverity: [],
      byStatus: [],
      byGrade: [],
      bySpace: [],
      highOpenOverOneDay: 0,
    });
    expect(draft.overview).toBe("No safety alert was raised in the last 30 days.");
    expect(draft.caution).toContain("not evidence that nothing happened");
    expect(isSafetyPatternsDraft(draft)).toBe(true);
  });

  it("turns away an answer of the wrong shape", async () => {
    const draft = await run<SafetyPatternsDraft>("safety_patterns", ALERTS);
    expect(isSafetyPatternsDraft(undefined)).toBe(false);
    expect(isSafetyPatternsDraft({ ...draft, patterns: [{ pattern: "x" }] })).toBe(false);
    expect(isSafetyPatternsDraft({ ...draft, patterns: [{ pattern: "x", detail: "y", extra: 1 }] })).toBe(false);
  });
});

const OUTREACH = {
  gradeLevel: 4,
  attendanceRate: 0.76,
  daysAbsent: 5,
  excusedDays: 2,
  daysLate: 3,
  schoolMessagedFamily: false,
  parentFirstName: "Kenji",
  childFirstName: "Noah",
  leaderName: "Dr. Sarah Chen",
  language: "en",
};

describe("offline attendance outreach", () => {
  it("plans who contacts the family and writes a first message from the counts", async () => {
    const draft = await run<AttendanceOutreachDraft>("attendance_outreach", OUTREACH);
    expect(draft.steps[0].what).toBe(
      "Check the record: 5 days missed in the last 30 days (2 excused), 3 late arrivals, an attendance rate of 76%, grade 4.",
    );
    expect(draft.steps[1].what).toContain("has not messaged this family in the last 30 days");
    expect(draft.steps).toHaveLength(5);
    expect(draft.firstMessage.subject).toBe("Checking in about Noah");
    expect(draft.firstMessage.body).toContain("Hello Kenji,");
    expect(draft.firstMessage.body).toContain("Noah has been absent 5 days in the last 30 days, 2 of them excused, and late 3 times.");
    expect(draft.firstMessage.body).toContain("Dr. Sarah Chen");
    expect(draft.caution).toContain("sends nothing");
    expect(isAttendanceOutreachDraft(draft)).toBe(true);
  });

  it("keeps a risk level, a behaviour incident and a score out of the family's message", async () => {
    const draft = await run<AttendanceOutreachDraft>("attendance_outreach", OUTREACH);
    expect(JSON.stringify(draft.firstMessage)).not.toMatch(/risk|concern|watch|behaviou?r|score|grade/i);
  });

  it("writes in the family's language", async () => {
    const spanish = await run<AttendanceOutreachDraft>("attendance_outreach", { ...OUTREACH, language: "es" });
    expect(spanish.firstMessage.subject).toBe("Seguimiento sobre Noah");
    expect(spanish.firstMessage.body).toContain("Hola Kenji:");
    expect(spanish.firstMessage.body).toContain("Noah ha faltado 5 días en los últimos 30 días, 2 justificados, y ha llegado tarde 3 veces.");
    const chinese = await run<AttendanceOutreachDraft>("attendance_outreach", { ...OUTREACH, language: "zh" });
    expect(chinese.firstMessage.subject).toContain("Noah");
    expect(chinese.firstMessage.body).toContain("Kenji 您好：");
    expect(chinese.firstMessage.body).toContain("Noah 在过去 30 天里缺勤 5 天，其中 2 天已请假，迟到 3 次。");
  });

  it("says the school already wrote when it did", async () => {
    const draft = await run<AttendanceOutreachDraft>("attendance_outreach", { ...OUTREACH, schoolMessagedFamily: true });
    expect(draft.steps[1].what).toContain("Read what the school has already sent");
  });

  it("turns away an answer of the wrong shape", async () => {
    const draft = await run<AttendanceOutreachDraft>("attendance_outreach", OUTREACH);
    expect(isAttendanceOutreachDraft(undefined)).toBe(false);
    expect(isAttendanceOutreachDraft({ ...draft, steps: [{ when: "now", who: "me" }] })).toBe(false);
    expect(isAttendanceOutreachDraft({ ...draft, firstMessage: { subject: "s" } })).toBe(false);
  });
});

const PLAN = {
  tier: 2,
  goal: "Raise attendance above 90% this term.",
  strategy: "Weekly family check-in and a study buddy in maths.",
  startedOn: "2026-12-01",
  before: { attendanceRate: 0.78, completionRate: 0.6, averagePct: 0.62, schoolDays: 21 },
  after: { attendanceRate: 0.92, completionRate: 0.71, averagePct: 0.64, schoolDays: 14 },
};

describe("offline support plan review", () => {
  it("compares the two windows and reads the figure in the goal", async () => {
    const draft = await run<InterventionReviewDraft>("intervention_review", PLAN);
    expect(draft.status).toBe("met");
    expect(draft.changed[0]).toBe("Attendance: 78% in the 21 school days before the plan and 92% in the 14 school days since.");
    expect(draft.note).toContain("compared the record since the plan started with the 90% in the goal");
    expect(draft.caution).toContain("records no decision");
    expect(isInterventionReviewDraft(draft)).toBe(true);
  });

  it("says not yet when the figure in the goal is not reached", async () => {
    const draft = await run<InterventionReviewDraft>("intervention_review", {
      ...PLAN,
      after: { ...PLAN.after, attendanceRate: 0.85 },
    });
    expect(draft.status).toBe("not_yet");
    expect(draft.questions[2]).toContain("getting in the way");
  });

  it("leaves the status open when the goal has no figure in it", async () => {
    const draft = await run<InterventionReviewDraft>("intervention_review", {
      ...PLAN,
      goal: "Attend school every day this month.",
    });
    expect(draft.status).toBe("unclear");
    expect(draft.note).toContain("no figure in it");
  });

  it("leaves the status open when too few days have been recorded since the plan started", async () => {
    const draft = await run<InterventionReviewDraft>("intervention_review", {
      ...PLAN,
      after: { ...PLAN.after, schoolDays: 4 },
    });
    expect(draft.status).toBe("unclear");
    expect(draft.note).toContain("too few");
  });

  it("leaves the status open when it cannot tell what the goal is about", async () => {
    const draft = await run<InterventionReviewDraft>("intervention_review", { ...PLAN, goal: "Settle into class." });
    expect(draft.status).toBe("unclear");
    expect(draft.note).toContain("could not tell which figure");
  });

  it("turns away an answer of the wrong shape", async () => {
    const draft = await run<InterventionReviewDraft>("intervention_review", PLAN);
    expect(isInterventionReviewDraft(undefined)).toBe(false);
    expect(isInterventionReviewDraft({ ...draft, status: "working" })).toBe(false);
    expect(isInterventionReviewDraft({ ...draft, changed: "a lot" })).toBe(false);
  });
});

describe("offline family wording for a tool", () => {
  it("rewrites the leader's words and adds no fact", async () => {
    const draft = await run<ToolFamilySummaryDraft>("tool_family_summary", {
      name: "Homework Hint Bot",
      purpose: "Utilizes student data in order to generate practice questions pertaining to a topic the teacher has set.",
      dataShared: "The question, the grade level and the student's first name.",
    });
    expect(draft.purpose).toBe(
      "Uses student information to make practice questions about a topic the teacher has set.",
    );
    expect(draft.dataShared).toBe("The question, the grade level and the student's first name.");
    expect(draft.note).toContain("adds no fact");
    expect(isToolFamilySummaryDraft(draft)).toBe(true);
  });

  it("leaves the data line empty when the leader has not written one", async () => {
    const draft = await run<ToolFamilySummaryDraft>("tool_family_summary", {
      name: "Flashcard Maker",
      purpose: "Turns class notes into flashcards.",
      dataShared: "",
    });
    expect(draft.dataShared).toBe("");
    expect(draft.note).toContain("that line stays empty");
  });

  it("turns away an answer of the wrong shape", async () => {
    const draft = await run<ToolFamilySummaryDraft>("tool_family_summary", {
      name: "Flashcard Maker",
      purpose: "Turns class notes into flashcards.",
      dataShared: "The notes a student pasted in.",
    });
    expect(isToolFamilySummaryDraft(undefined)).toBe(false);
    expect(isToolFamilySummaryDraft({ ...draft, note: 1 })).toBe(false);
    expect(isToolFamilySummaryDraft({ ...draft, purpose: "x", extra: true })).toBe(false);
  });
});

describe("offline plain-language policy statement", () => {
  it("rewrites the statement and lists what a family would still not know", async () => {
    const draft = await run<PolicyStatementDraft>("policy_statement", {
      statement:
        "BrightPath's AI study partner may be used only inside spaces a teacher has published. Teachers review every AI draft before it reaches students or families.",
      policy: {
        aiEnabled: true,
        tutorGrades: [4, 5, 6, 7],
        sessionLimitMinutes: 20,
        retentionDays: 365,
        hasSafeguardingContact: true,
      },
    });
    expect(draft.statement).toBe(
      "BrightPath's AI study partner may be used only inside spaces a teacher has published. Teachers review every AI draft before it reaches students or families.",
    );
    expect(draft.changes).toEqual(["Nothing needed changing; the wording was already plain."]);
    expect(draft.gaps.join(" ")).toContain("which grades may use the study partner");
    expect(draft.gaps.join(" ")).toContain("how long a session may last");
    expect(draft.gaps.join(" ")).toContain("how long transcripts are kept");
    expect(draft.gaps.join(" ")).toContain("who a family should contact");
    expect(draft.gaps.join(" ")).not.toContain("who checks what the AI writes");
    expect(isPolicyStatementDraft(draft)).toBe(true);
  });

  it("says what it changed when it changed something", async () => {
    const draft = await run<PolicyStatementDraft>("policy_statement", {
      statement: "Pupils may utilize the study partner in order to practise.",
      policy: {
        aiEnabled: true,
        tutorGrades: [5],
        sessionLimitMinutes: 20,
        retentionDays: 365,
        hasSafeguardingContact: false,
      },
    });
    expect(draft.statement).toBe("Students may use the study partner to practise.");
    expect(draft.changes).toContain("Replaced “Pupils” with “Students”.");
    expect(draft.changes).toContain("Replaced “utilize” with “use”.");
    expect(draft.changes[draft.changes.length - 1]).toBe("Kept every fact as written; nothing was added.");
  });

  it("turns away an answer of the wrong shape", async () => {
    const draft = await run<PolicyStatementDraft>("policy_statement", {
      statement: "Teachers review every AI draft.",
      policy: {
        aiEnabled: true,
        tutorGrades: [],
        sessionLimitMinutes: 0,
        retentionDays: 0,
        hasSafeguardingContact: false,
      },
    });
    expect(isPolicyStatementDraft(undefined)).toBe(false);
    expect(isPolicyStatementDraft({ ...draft, gaps: "none" })).toBe(false);
    expect(isPolicyStatementDraft({ ...draft, statement: "x", extra: 1 })).toBe(false);
  });
});

describe("the words of the leader's features", () => {
  const TOOLS = [
    "ew_briefing",
    "equity_questions",
    "ai_use_report",
    "staff_briefing",
    "safety_patterns",
    "attendance_outreach",
    "intervention_review",
    "tool_family_summary",
    "policy_statement",
  ];

  it.each(TOOLS)("names %s and says what it does, in every language", (tool) => {
    for (const [locale, dict] of Object.entries({ en, es, zh })) {
      const label = dict[`feature.${tool}` as keyof typeof en];
      const about = dict[`ai.${tool}.about` as keyof typeof en];
      expect(label, `${locale} label for ${tool}`).toBeTruthy();
      expect(label).not.toBe(`feature.${tool}`);
      expect(about, `${locale} description for ${tool}`).toBeTruthy();
      expect(about).not.toBe(`ai.${tool}.about`);
    }
  });

  it("keeps the same placeholders in every language", () => {
    for (const key of Object.keys(leader.en) as (keyof typeof en)[]) {
      const placeholders = (en[key].match(/\{\w+\}/g) ?? []).sort();
      expect((es[key].match(/\{\w+\}/g) ?? []).sort(), `es placeholders for ${key}`).toEqual(placeholders);
      expect((zh[key].match(/\{\w+\}/g) ?? []).sort(), `zh placeholders for ${key}`).toEqual(placeholders);
    }
  });
});
