import { defineFeature } from "./define";
import { asCount, asString, hasKeys, isObject, percent, str, strArray, strings, times } from "./shared";

export interface AssignmentReportInput {
  assignmentTitle: string;
  subject: string;
  gradeLevel: number;
  assigned: number;
  submitted: number;
  /** Mean score on auto-scored items, as a share, or null when none are scored. */
  averagePct: number | null;
  questions: {
    prompt: string;
    type: "multiple_choice" | "short_answer";
    /** Share of turned-in work that answered this correctly; null when the teacher judges it. */
    correctRate: number | null;
    commonWrong: { answer: string; count: number }[];
    explanation: string;
  }[];
}

/** What one assignment shows about the class. No student is named. */
export interface AssignmentReport {
  overview: string;
  gaps: { question: string; misconception: string; reteach: string }[];
  review: string[];
  smallGroup: string;
}

export function isAssignmentReport(value: unknown): value is AssignmentReport {
  return (
    isObject(value) &&
    hasKeys(value, ["overview", "gaps", "review", "smallGroup"]) &&
    str(value.overview) &&
    Array.isArray(value.gaps) &&
    value.gaps.every(
      (gap) =>
        isObject(gap) &&
        hasKeys(gap, ["question", "misconception", "reteach"]) &&
        str(gap.question) &&
        str(gap.misconception) &&
        str(gap.reteach),
    ) &&
    strArray(value.review) &&
    str(value.smallGroup)
  );
}

function demo(p: AssignmentReportInput): AssignmentReport {
  const submitted = asCount(p.submitted);
  const assigned = asCount(p.assigned);
  const questions = Array.isArray(p.questions) ? p.questions : [];
  const scored = questions.filter((q) => typeof q.correctRate === "number");
  const average = typeof p.averagePct === "number" ? p.averagePct : null;
  const weak = scored
    .filter((q) => (q.correctRate as number) < 0.7)
    .sort((a, b) => (a.correctRate as number) - (b.correctRate as number));

  const gaps = weak.slice(0, 3).map((q) => {
    const wrong = Array.isArray(q.commonWrong) ? q.commonWrong : [];
    const top = wrong[0];
    return {
      question: asString(q.prompt),
      misconception: top
        ? `${times(asCount(top.count), "student")} chose “${asString(top.answer)}”.`
        : `Only ${percent(q.correctRate as number)} answered this correctly.`,
      reteach: asString(q.explanation) || "Work one example together, then let students try a second.",
    };
  });

  return {
    overview: `${submitted} of ${assigned} students have turned this in${
      average === null ? "." : `, with an average of ${percent(average)} on the scored items.`
    }`,
    gaps,
    review: weak.length > 0 ? weak.slice(0, 3).map((q) => asString(q.prompt)) : ["Nothing needs whole-class review."],
    smallGroup: weak[0]
      ? `Start a small group on “${asString(weak[0].prompt)}” with the students listed below.`
      : "No item fell below 70% correct. Use the time for extension work.",
  };
}

export const assignmentReport = defineFeature("assignment_report", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["overview", "gaps", "review", "smallGroup"],
    properties: {
      overview: { type: "string" },
      gaps: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["question", "misconception", "reteach"],
          properties: {
            question: { type: "string" },
            misconception: { type: "string" },
            reteach: { type: "string" },
          },
        },
      },
      review: strings,
      smallGroup: { type: "string" },
    },
  },
  instruction:
    "Write a short report on one assignment for the teacher, from the class's results. Identify a learning gap only where the correct rate is low, say what the wrong answers suggest, and give a concrete reteach idea. Do not name students. Describe this assignment only; do not claim the class has improved or fallen behind.",
  validate: isAssignmentReport,
  demo,
  sample: {
    assignmentTitle: "Equivalent fractions",
    subject: "Math",
    gradeLevel: 5,
    assigned: 20,
    submitted: 18,
    averagePct: 0.62,
    questions: [
      {
        prompt: "Which fraction is equivalent to 2/3?",
        type: "multiple_choice",
        correctRate: 0.45,
        commonWrong: [{ answer: "3/6", count: 6 }],
        explanation: "2/3 × 2/2 = 4/6.",
      },
      {
        prompt: "What is 1/2 + 1/4?",
        type: "multiple_choice",
        correctRate: 0.85,
        commonWrong: [],
        explanation: "1/2 = 2/4, and 2/4 + 1/4 = 3/4.",
      },
    ],
  },
});
