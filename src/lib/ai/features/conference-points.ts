import { defineFeature } from "./define";
import { asCount, asNumber, asString, asStringArray, hasKeys, isObject, str, strArray, times } from "./shared";

/**
 * What one student's term looks like to this teacher, in counts and in the
 * teacher's own approved words. No risk level, no behaviour record, no score.
 */
export interface StudentTermFacts {
  studentFirstName: string;
  gradeLevel: number;
  /** Attendance in the last 30 days. */
  attendance: { present: number; absent: number; late: number; excused: number };
  /** Work set in this teacher's classes. */
  work: { turnedIn: number; missing: number; dueSoon: number };
  /** Up to three feedback comments the teacher has already approved. */
  feedback: string[];
  /** Minutes with the study partner, in this teacher's spaces. */
  studyPartnerMinutes: number;
}

export interface ConferencePointsDraft {
  goingWell: string[];
  toDiscuss: string[];
  questionsToAsk: string[];
  nextSteps: string[];
  /** What the points do not show, so that nobody treats them as a judgement. */
  caution: string;
}

export function isConferencePointsDraft(value: unknown): value is ConferencePointsDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["goingWell", "toDiscuss", "questionsToAsk", "nextSteps", "caution"]) &&
    strArray(value.goingWell) &&
    strArray(value.toDiscuss) &&
    strArray(value.questionsToAsk) &&
    strArray(value.nextSteps) &&
    str(value.caution)
  );
}

/** Read the facts from an untyped payload. A missing count is zero. */
export function readStudentTermFacts(value: unknown): StudentTermFacts {
  const facts = isObject(value) ? value : {};
  const attendance = isObject(facts.attendance) ? facts.attendance : {};
  const work = isObject(facts.work) ? facts.work : {};
  return {
    studentFirstName: asString(facts.studentFirstName),
    gradeLevel: asNumber(facts.gradeLevel, 5),
    attendance: {
      present: asCount(attendance.present),
      absent: asCount(attendance.absent),
      late: asCount(attendance.late),
      excused: asCount(attendance.excused),
    },
    work: {
      turnedIn: asCount(work.turnedIn),
      missing: asCount(work.missing),
      dueSoon: asCount(work.dueSoon),
    },
    feedback: asStringArray(facts.feedback).slice(0, 3),
    studyPartnerMinutes: asCount(facts.studyPartnerMinutes),
  };
}

export function shorten(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`;
}

/** "1 piece of work" / "3 pieces of work". */
function pieces(count: number): string {
  return `${count} ${count === 1 ? "piece of work" : "pieces of work"}`;
}

function demo(p: StudentTermFacts): ConferencePointsDraft {
  const facts = readStudentTermFacts(p);
  const name = facts.studentFirstName.trim() || "The student";
  const { present, absent, late, excused } = facts.attendance;
  const { turnedIn, missing, dueSoon } = facts.work;
  const minutes = facts.studyPartnerMinutes;
  const feedback = facts.feedback.map((comment) => shorten(comment, 160)).filter(Boolean);
  const days = present + absent + late + excused;

  const goingWell: string[] = [];
  if (turnedIn > 0) goingWell.push(`${name} has turned in ${pieces(turnedIn)} set in your classes.`);
  if (days > 0 && present + late >= days * 0.9) {
    goingWell.push(`${name} has been at school on ${present + late} of the last ${times(days, "school day")}.`);
  }
  if (minutes > 0) goingWell.push(`${name} has spent ${times(minutes, "minute")} with the study partner.`);
  for (const comment of feedback) goingWell.push(`Your own comment: “${comment}”`);
  if (goingWell.length === 0) {
    goingWell.push("There is little on the record yet, so start by asking what has been going well.");
  }

  const toDiscuss: string[] = [];
  if (missing > 0) toDiscuss.push(`${pieces(missing)} set in your classes ${missing === 1 ? "is" : "are"} past due.`);
  if (dueSoon > 0) toDiscuss.push(`${pieces(dueSoon)} ${dueSoon === 1 ? "is" : "are"} due in the next week.`);
  if (absent > 0 || late > 0) {
    const parts = [absent > 0 ? times(absent, "absence") : "", late > 0 ? times(late, "late arrival") : ""].filter(Boolean);
    toDiscuss.push(`In the last 30 days: ${parts.join(" and ")}.`);
  }
  if (minutes === 0) toDiscuss.push(`${name} has not used the study partner in your classes.`);
  if (toDiscuss.length === 0) {
    toDiscuss.push("Nothing in the counts needs discussing. Ask the family what they would like to talk about.");
  }

  const questionsToAsk: string[] = [];
  if (missing > 0) questionsToAsk.push(`What does ${name} say about the work that is past due?`);
  if (absent > 0 || late > 0) questionsToAsk.push("Is there anything about getting to school that the school could help with?");
  questionsToAsk.push(`What does ${name} say about the work in your classes?`);
  if (minutes > 0) questionsToAsk.push(`What does ${name} say about using the study partner?`);
  questionsToAsk.push("What would you like to know from the school this term?");

  const nextSteps: string[] = [];
  if (missing > 0) nextSteps.push("Agree which work will be completed, and by when.");
  if (dueSoon > 0) nextSteps.push("Agree a time and a place for the work due next week.");
  if (minutes === 0) nextSteps.push("Agree whether to open a study-partner space for this class.");
  nextSteps.push("Agree one thing the school will do, and one thing the family will do.");

  const caution =
    "These points are built from counts and your own approved comments. They show what happened, not why. Ask the student and the family before you decide what it means.";

  return { goingWell, toDiscuss, questionsToAsk, nextSteps, caution };
}

export const conferencePoints = defineFeature("conference_points", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["goingWell", "toDiscuss", "questionsToAsk", "nextSteps", "caution"],
    properties: {
      goingWell: { type: "array", items: { type: "string" } },
      toDiscuss: { type: "array", items: { type: "string" } },
      questionsToAsk: { type: "array", items: { type: "string" } },
      nextSteps: { type: "array", items: { type: "string" } },
      caution: { type: "string" },
    },
  },
  instruction:
    "Draft talking points for a meeting between a teacher and a student's family. Use only the facts given: the student's first name, the attendance counts for the last 30 days, the counts of work turned in, past due and due soon, the teacher's own approved comments, and the minutes spent with the study partner. In goingWell, name what the record shows going well, quoting the approved comments where they help. In toDiscuss, name what the counts show that needs talking about, without saying why it happened. In questionsToAsk, write open questions for the family that invite them to explain what the counts cannot. In nextSteps, write things the teacher and the family could agree, not things the family must do. Write in English, in plain words, and address the family as “you”. Use no score, no risk level, no behaviour, no comparison with other students, no label for the student, no cause the facts do not show, and no claim about what the student feels or intends. In caution, say in one sentence what these points do not show.",
  validate: isConferencePointsDraft,
  demo,
  sample: {
    studentFirstName: "Maya",
    gradeLevel: 5,
    attendance: { present: 19, absent: 0, late: 1, excused: 1 },
    work: { turnedIn: 2, missing: 0, dueSoon: 3 },
    feedback: ["Maya showed a good understanding of equivalent fractions. Next step: keep writing each step so the reasoning is easy to follow."],
    studyPartnerMinutes: 23,
  },
});
