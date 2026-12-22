import type { RubricCriterion } from "@/lib/types";
import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str } from "./shared";
import { readRubric } from "./reteach-practice";

export interface StudentRubricInput {
  assignmentTitle: string;
  rubric: RubricCriterion[];
}

export interface StudentRubricItem {
  /** The teacher's criterion, unchanged. */
  criterion: string;
  /** The same criterion as something the student can check themselves. */
  whatToDo: string;
}

export interface StudentRubricDraft {
  title: string;
  items: StudentRubricItem[];
  teacherNote: string;
}

export function isStudentRubricItem(value: unknown): value is StudentRubricItem {
  return isObject(value) && hasKeys(value, ["criterion", "whatToDo"]) && str(value.criterion) && str(value.whatToDo);
}

export function isStudentRubricDraft(value: unknown): value is StudentRubricDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["title", "items", "teacherNote"]) &&
    str(value.title) &&
    Array.isArray(value.items) &&
    value.items.every(isStudentRubricItem) &&
    str(value.teacherNote)
  );
}

/** Words that end in "s" without being a verb in the third person. */
const NOT_A_VERB = new Set(["has", "does", "this", "was", "always", "his", "its", "as", "is", "us", "yes", "thus", "plus"]);

/** The base form of a third-person singular verb: "explains" becomes "explain". */
function baseForm(word: string): string | null {
  const verb = word.charAt(0).toLowerCase() + word.slice(1);
  if (!/^[a-z]+$/.test(verb) || NOT_A_VERB.has(verb)) return null;
  if (/ies$/.test(verb)) return `${verb.slice(0, -3)}y`;
  if (/(ches|shes|sses|xes|zes)$/.test(verb)) return verb.slice(0, -2);
  if (/[^s]s$/.test(verb) && !/(ss|us|is)$/.test(verb)) return verb.slice(0, -1);
  return null;
}

/**
 * Turn one "look for" line into a statement a student can check. It is a
 * mechanical rewrite: a verb in the third person becomes "I can …", and a
 * line that does not start with one is quoted for the teacher to rewrite.
 */
function toStudentVoice(lookFor: string): { text: string; rewritten: boolean } {
  const text = lookFor.trim().replace(/[.]+$/, "");
  if (!text) return { text: "I need to ask my teacher what this means.", rewritten: false };
  const [first = "", ...rest] = text.split(/\s+/);
  const base = baseForm(first);
  if (!base) return { text: `I need to show: ${text}.`, rewritten: false };
  const remainder = rest
    .join(" ")
    .replace(/^or ([a-z]+s)\b/, (_match, verb: string) => `or ${baseForm(verb) ?? verb}`)
    .replace(/\bin own words\b/i, "in my own words");
  return { text: `I can ${base}${remainder ? ` ${remainder}` : ""}.`, rewritten: true };
}

function demo(p: StudentRubricInput): StudentRubricDraft {
  const title = asString(p.assignmentTitle, "this work").trim() || "this work";
  const rubric = readRubric(p.rubric);
  let unrewritten = 0;
  const items = rubric.map((criterion) => {
    const line = toStudentVoice(criterion.lookFor);
    if (!line.rewritten) unrewritten += 1;
    return { criterion: asString(criterion.criterion), whatToDo: line.text };
  });

  const teacherNote = [
    "These lines are your own rubric turned into statements a student can check. Read each one as a student would, and change any that sound unlike you.",
    unrewritten > 0
      ? `${unrewritten === 1 ? "One line could" : `${unrewritten} lines could`} not be turned into a statement and ${unrewritten === 1 ? "is" : "are"} marked for you to rewrite.`
      : "",
    "A rubric says what the work shows; it is not a promise of a grade.",
  ]
    .filter(Boolean)
    .join(" ");

  return { title: `${title}: what I need to do`, items, teacherNote };
}

export const studentRubric = defineFeature("student_rubric", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["title", "items", "teacherNote"],
    properties: {
      title: { type: "string" },
      items: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["criterion", "whatToDo"],
          properties: {
            criterion: { type: "string" },
            whatToDo: { type: "string" },
          },
        },
      },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Rewrite a marking rubric as statements a student can check themselves. Keep the teacher's criterion names and their order. For each one, write whatToDo as a first-person statement that begins “I can” or “I need to” and says what the student should do, in the plain words of the lookFor line: say what to do, not what a marker is looking for. Do not add a criterion, do not raise or lower the standard, and do not mention a grade, a score or a comparison with other students. Write in English, the language of the rubric. In teacherNote, say what the teacher should check before sharing it with students.",
  validate: isStudentRubricDraft,
  demo,
  sample: {
    assignmentTitle: "Equivalent fractions",
    rubric: [
      { id: "understanding", criterion: "Understanding", lookFor: "Explains the idea in own words." },
      { id: "working", criterion: "Working shown", lookFor: "Shows each step, not only the result." },
      { id: "accuracy", criterion: "Accuracy", lookFor: "Computes or names correctly." },
    ],
  },
});
