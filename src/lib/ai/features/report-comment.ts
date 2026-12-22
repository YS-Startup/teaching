import type { Locale } from "@/lib/types";
import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str, times } from "./shared";
import { readStudentTermFacts, shorten, type StudentTermFacts } from "./conference-points";

export interface ReportCommentInput extends StudentTermFacts {
  subject: string;
  /** The language the school writes its reports in. */
  locale: Locale;
}

export interface ReportCommentDraft {
  /** One paragraph on the student's term. */
  comment: string;
  /** One sentence on what is going well. */
  strengths: string;
  /** One sentence on the next step. */
  nextStep: string;
  teacherNote: string;
}

export function isReportCommentDraft(value: unknown): value is ReportCommentDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["comment", "strengths", "nextStep", "teacherNote"]) &&
    str(value.comment) &&
    str(value.strengths) &&
    str(value.nextStep) &&
    str(value.teacherNote)
  );
}

/** Split an approved comment into what it says went well and the next step it names. */
function fromFeedback(comment: string): { strengths: string; nextStep: string } {
  const text = shorten(comment, 400);
  const marker = /next step\s*:/i.exec(text);
  const before = (marker ? text.slice(0, marker.index) : text).trim();
  const after = marker ? text.slice(marker.index + marker[0].length).trim() : "";
  const sentence = (text: string) => {
    const clean = text.trim();
    if (!clean) return "";
    const ended = /[.!?]$/.test(clean) ? clean : `${clean}.`;
    return ended.charAt(0).toUpperCase() + ended.slice(1);
  };
  return { strengths: sentence(before), nextStep: sentence(after) };
}

function demo(p: ReportCommentInput): ReportCommentDraft {
  const facts = readStudentTermFacts(p);
  const name = facts.studentFirstName.trim() || "The student";
  const subject = asString(p.subject, "the subject").trim() || "the subject";
  const { present, absent, late, excused } = facts.attendance;
  const { turnedIn, missing } = facts.work;
  const days = present + absent + late + excused;
  const set = turnedIn + missing;

  // A short subject name such as ELA keeps its capitals; a longer one reads as a word.
  const subjectName = subject.length <= 4 && subject === subject.toUpperCase() ? subject : subject.toLowerCase();

  const sentences: string[] = [];
  if (days > 0) {
    sentences.push(
      `In ${subjectName} this term, ${name} was at school on ${present + late} of the last ${times(days, "school day")}${
        absent > 0 ? `, with ${times(absent, "absence")}` : ""
      }.`,
    );
  } else {
    sentences.push(`${name} has studied ${subjectName} this term.`);
  }
  if (set > 0) {
    sentences.push(
      missing > 0
        ? `${name} turned in ${turnedIn} of the ${set} pieces of work set, and ${missing === 1 ? "one piece is" : `${missing} pieces are`} still to hand in.`
        : `${name} turned in every piece of work set so far.`,
    );
  }
  if (facts.studyPartnerMinutes > 0) {
    sentences.push(`${name} spent ${times(facts.studyPartnerMinutes, "minute")} with the study partner.`);
  }

  const quoted = facts.feedback.map(fromFeedback).find((part) => part.strengths || part.nextStep);
  const strengths =
    quoted?.strengths ||
    (set > 0 && missing === 0
      ? `${name} has handed in the work set so far.`
      : "There is not enough on the record yet to name a strength.");
  const nextStep =
    quoted?.nextStep ||
    (missing > 0
      ? `The next step is to hand in the ${missing === 1 ? "piece" : `${missing} pieces`} of work still due.`
      : "The next step is to keep explaining each answer in your own words.");

  const comment = [...sentences, strengths, nextStep].join(" ");
  const teacherNote = [
    "The offline provider wrote this from counts and your own approved comments. It says what the record shows, not why.",
    "Read it, and change any sentence that is not true of this student.",
    p.locale === "en" ? "" : "It writes the comment in English only, whatever language the school reports in.",
  ]
    .filter(Boolean)
    .join(" ");

  return { comment, strengths, nextStep, teacherNote };
}

export const reportComment = defineFeature("report_comment", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["comment", "strengths", "nextStep", "teacherNote"],
    properties: {
      comment: { type: "string" },
      strengths: { type: "string" },
      nextStep: { type: "string" },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Draft a report comment on one student's term: one paragraph of three to five sentences in comment, one sentence on strengths, and one sentence on the next step. Use only the facts given: the student's first name, the subject, the attendance counts for the last 30 days, the counts of work turned in, past due and due soon, the teacher's own approved comments, and the minutes spent with the study partner. Where an approved comment says what went well or names a next step, build on the teacher's own words rather than replacing them. Write in the given language (en is English, es is Spanish, zh is Simplified Chinese), in the plain language of a school report, and speak about the student by first name. Use no score, no risk level, no behaviour, no comparison with other students, no label for the student, no cause the facts do not show, no claim about what the student feels, and no absolute such as always or never. Say what the record shows, not what it means. In teacherNote, say what the teacher should check before the words are sent.",
  validate: isReportCommentDraft,
  demo,
  sample: {
    studentFirstName: "Maya",
    gradeLevel: 5,
    subject: "Math",
    locale: "en",
    attendance: { present: 19, absent: 0, late: 1, excused: 1 },
    work: { turnedIn: 2, missing: 0, dueSoon: 3 },
    feedback: ["Maya showed a good understanding of equivalent fractions. Next step: keep writing each step so the reasoning is easy to follow."],
    studyPartnerMinutes: 23,
  },
});
