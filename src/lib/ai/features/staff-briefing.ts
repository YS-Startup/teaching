import { defineFeature } from "./define";
import { asCount, asNumber, asString, hasKeys, isObject, str, strArray, strings, times } from "./shared";

export interface StaffBriefingPolicy {
  aiEnabled: boolean;
  tutorGrades: number[];
  sessionLimitMinutes: number;
  retentionDays: number;
  approvedStatement: string;
}

export interface StaffBriefingUsage {
  sessions: number;
  minutes: number;
  students: number;
  aiActions: number;
  alerts: number;
}

/** The topic, the school's policy and its usage counts. No names. */
export interface StaffBriefingInput {
  topic: string;
  policy: StaffBriefingPolicy;
  usage: StaffBriefingUsage;
}

export interface StaffBriefingDraft {
  title: string;
  /** How long the briefing takes to give. */
  minutes: number;
  talkingPoints: string[];
  do: string[];
  dont: string[];
  question: string;
}

export function isStaffBriefingDraft(value: unknown): value is StaffBriefingDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["title", "minutes", "talkingPoints", "do", "dont", "question"]) &&
    str(value.title) &&
    typeof value.minutes === "number" &&
    Number.isInteger(value.minutes) &&
    strArray(value.talkingPoints) &&
    strArray(value.do) &&
    strArray(value.dont) &&
    str(value.question)
  );
}

function policyOf(value: unknown): StaffBriefingPolicy {
  const row = isObject(value) ? value : {};
  return {
    aiEnabled: row.aiEnabled === true,
    tutorGrades: Array.isArray(row.tutorGrades)
      ? row.tutorGrades.map((grade) => Math.round(asNumber(grade, 0))).filter((grade) => grade > 0)
      : [],
    sessionLimitMinutes: asCount(row.sessionLimitMinutes),
    retentionDays: asCount(row.retentionDays),
    approvedStatement: asString(row.approvedStatement).trim(),
  };
}

function usageOf(value: unknown): StaffBriefingUsage {
  const row = isObject(value) ? value : {};
  return {
    sessions: asCount(row.sessions),
    minutes: asCount(row.minutes),
    students: asCount(row.students),
    aiActions: asCount(row.aiActions),
    alerts: asCount(row.alerts),
  };
}

/** "a, b and c" */
function list(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** The first sentence of the statement, so a briefing can quote it without quoting the whole thing. */
function firstSentence(text: string): string {
  const match = text.match(/^[^.!?]+[.!?]/);
  return (match ? match[0] : text).trim();
}

interface Facts {
  policy: StaffBriefingPolicy;
  usage: StaffBriefingUsage;
}

interface Bank {
  match: RegExp;
  title: string;
  points: (facts: Facts) => string[];
  do: string[];
  dont: string[];
  question: string;
}

function policyLine(facts: Facts): string {
  const { policy } = facts;
  if (!policy.aiEnabled) return "In this school the policy has AI switched off.";
  const grades =
    policy.tutorGrades.length > 0 ? `grades ${list(policy.tutorGrades.map((grade) => String(grade)))}` : "no grade listed";
  const limit = policy.sessionLimitMinutes > 0 ? `, and a session lasts up to ${times(policy.sessionLimitMinutes, "minute")}` : "";
  return `In this school the study partner is open to ${grades}${limit}.`;
}

function usageLine(facts: Facts): string {
  const { usage } = facts;
  if (usage.sessions === 0) return "No study-partner session was recorded in the last 30 days.";
  return `In the last 30 days ${times(usage.students, "student")} used the study partner for ${times(usage.minutes, "minute")} across ${times(usage.sessions, "session")}.`;
}

function statementLine(facts: Facts): string {
  const statement = facts.policy.approvedStatement;
  return statement
    ? `The school's approved-use statement begins: "${firstSentence(statement)}"`
    : "The school has not yet published an approved-use statement, so say what you are doing instead.";
}

const BANKS: Bank[] = [
  {
    match: /guardrail|study partner|space|safety check|limit/i,
    title: "How the study partner's guardrails work",
    points: (facts) => [
      "The study partner works only inside a space a teacher has published. The space sets the topic, how far the coaching may go and how long a session may last.",
      "A safety check runs before any model call and can stop a turn.",
      policyLine(facts),
      usageLine(facts),
    ],
    do: [
      "Open one space on the screen and read its settings out loud.",
      "Ask each teacher which space they would open for their next topic.",
    ],
    dont: [
      "Do not say the study partner cannot be wrong. It is a model working inside guardrails.",
      "Do not promise a setting the space does not have.",
    ],
    question: "Which space setting would you change first, and why?",
  },
  {
    match: /statement|ai-use|ai use|declar/i,
    title: "AI-use statements",
    points: (facts) => [
      "A student attaches a short statement to their work saying where and how they used AI.",
      "The statement is in the student's own words. A teacher reads it with the work.",
      "The statement is not a score and never changes a mark.",
      `The audit log recorded ${times(facts.usage.aiActions, "AI action")} in the last 30 days.`,
    ],
    do: [
      "Show one real statement from a piece of work, with the name removed.",
      "Say what a good statement looks like: what was used, and for which part.",
    ],
    dont: [
      "Do not treat a statement as a confession or as evidence of cheating.",
      "Do not ask a student to write a statement for work they did alone.",
    ],
    question: "What would you want a student to write when they used AI on one question only?",
  },
  {
    match: /review|draft|approve|check/i,
    title: "Reviewing AI drafts",
    points: (facts) => [
      "Every AI draft is a draft. A person reads it, changes it and decides whether it is used.",
      "Nothing AI-written reaches a student or a family until an educator approves it.",
      statementLine(facts),
      `The audit log recorded ${times(facts.usage.aiActions, "AI action")} in the last 30 days.`,
    ],
    do: [
      "Show a draft that was wrong, and what the teacher changed.",
      "Name the person who approves each kind of draft.",
    ],
    dont: [
      "Do not approve a draft you have not read.",
      "Do not send a draft to a family that mentions a risk level, a behaviour incident or a score.",
    ],
    question: "What do you check first when a draft lands on your desk?",
  },
  {
    match: /famil|parent|home|talk/i,
    title: "Talking with families about AI",
    points: (facts) => [
      statementLine(facts),
      "Families see the approved-use statement and the list of approved tools. They do not see internal notes.",
      "A message to a family is drafted in the family's language and sent by a person.",
      usageLine(facts),
    ],
    do: [
      "Say plainly what the study partner does and what it does not do.",
      "Invite questions, and say who answers them.",
    ],
    dont: [
      "Do not promise that a family will see everything a tool does.",
      "Do not describe a student with a label when you write to a family.",
    ],
    question: "What question do families ask you most about AI?",
  },
  {
    match: /audit|log|record/i,
    title: "What the audit log shows",
    points: (facts) => [
      "Every AI action is written to the audit log: who asked, which feature, which provider, and whether the offline provider had to step in.",
      `In the last 30 days the log recorded ${times(facts.usage.aiActions, "AI action")} and ${times(facts.usage.alerts, "safety alert")}.`,
      policyLine(facts),
      "The log records what a tool was asked to do. It is not a record of what a student wrote.",
    ],
    do: [
      "Open the governance page and read one row out loud.",
      "Say who looks at the log, and how often.",
    ],
    dont: [
      "Do not read a count as a judgement about a teacher or a student.",
      "Do not share the log outside the school without checking what it holds.",
    ],
    question: "What would you want the log to tell you that it does not tell you today?",
  },
];

function demo(p: StaffBriefingInput): StaffBriefingDraft {
  const topic = asString(p.topic).trim();
  const facts: Facts = { policy: policyOf(p.policy), usage: usageOf(p.usage) };
  const bank = BANKS.find((entry) => entry.match.test(topic));

  if (!bank) {
    return {
      title: `Staff briefing: ${topic || "AI in our school"}`,
      minutes: 5,
      talkingPoints: [
        policyLine(facts),
        usageLine(facts),
        statementLine(facts),
        "The offline provider has no notes for this exact topic, so these points are general. Write the parts that are specific to your school.",
      ],
      do: ["Say what the tool does, who it is for and who checks its work.", "Leave time for one question."],
      dont: [
        "Do not claim that AI saves time or improves learning; nobody has measured that here.",
        "Do not name a student in a staff briefing about a tool.",
      ],
      question: "What do you want to know about this before you use it?",
    };
  }

  return {
    title: `Staff briefing: ${bank.title}`,
    minutes: 5,
    talkingPoints: bank.points(facts),
    do: bank.do,
    dont: bank.dont,
    question: bank.question,
  };
}

export const staffBriefing = defineFeature("staff_briefing", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["title", "minutes", "talkingPoints", "do", "dont", "question"],
    properties: {
      title: { type: "string" },
      minutes: { type: "integer" },
      talkingPoints: strings,
      do: strings,
      dont: strings,
      question: { type: "string" },
    },
  },
  instruction:
    "Draft a five-minute briefing for school staff on one topic. Give a title, the talking points in order, what to do, what not to do, and one question to ask the room. Use only the policy, the statement and the counts given. Do not name a student or a colleague, do not state a cause, and do not claim that AI saves time or improves learning.",
  validate: isStaffBriefingDraft,
  demo,
  sample: {
    topic: "how the study partner's guardrails work",
    policy: {
      aiEnabled: true,
      tutorGrades: [4, 5, 6, 7],
      sessionLimitMinutes: 20,
      retentionDays: 365,
      approvedStatement:
        "BrightPath's AI study partner may be used only inside spaces a teacher has published. Teachers review every AI draft before it reaches students or families.",
    },
    usage: { sessions: 12, minutes: 165, students: 8, aiActions: 50, alerts: 4 },
  },
});
