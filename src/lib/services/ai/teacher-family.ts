import { getDb } from "@/lib/db/connection";
import { firstNameOf } from "@/lib/domain/names";
import { findUserById } from "@/lib/auth/user";
import { addDays, todayInZone } from "@/lib/domain/dates";
import { draftCheckIn, runFeature, type CheckInFact } from "@/lib/ai/feature-tools";
import type { FormDraftField } from "@/lib/ai/features/form-draft";
import type { GoodNewsFact } from "@/lib/ai/features/good-news";
import { canMessage, getMessage } from "../messages";
import { getFormForStaff } from "../forms";
import { getSchool } from "../school";
import { isLocale, type AttendanceStatus, type User } from "@/lib/types";
import { AiFeatureError, audited } from "./core";
import { cleanText, schoolScrubber } from "./names";


function checkInFacts(studentId: string, teacherId: string, today: string): CheckInFact[] {
  const db = getDb();
  const since = addDays(today, -30);
  const attendance = db
    .prepare("SELECT status, COUNT(*) AS n FROM attendance WHERE student_id = ? AND date >= ? GROUP BY status")
    .all(studentId, since) as unknown as { status: AttendanceStatus; n: number }[];
  const count = (statuses: AttendanceStatus[]): number =>
    attendance
      .filter((row) => statuses.includes(row.status))
      .reduce((sum, row) => sum + row.n, 0);
  const absent = count(["absent", "excused"]);
  const late = count(["late"]);

  // Only the work set in this teacher's own classes. A message from one
  // teacher that names another teacher's assignment cannot be explained or
  // checked by the person sending it.
  const work = (from: string, to: string, limit: number) =>
    db
      .prepare(
        `SELECT a.title, a.due_date FROM submissions s
         JOIN assignments a ON a.id = s.assignment_id
         JOIN classes c ON c.id = a.class_id
         WHERE s.student_id = ? AND c.teacher_id = ? AND s.status = 'assigned' AND a.status = 'published'
           AND a.due_date >= ? AND a.due_date <= ?
         ORDER BY a.due_date LIMIT ?`,
      )
      .all(studentId, teacherId, from, to, limit) as unknown as { title: string; due_date: string }[];
  // Work due today is still due, not missing: it is counted as due soon.
  const missing = work("0000-01-01", addDays(today, -1), 3).map((row) => row.title);
  const dueSoon = work(today, addDays(today, 7), 100).length;

  const tutor = db
    .prepare(
      "SELECT COALESCE(SUM(duration_seconds), 0) AS seconds FROM tutor_sessions WHERE student_id = ? AND started_at >= ?",
    )
    .get(studentId, `${addDays(today, -7)}T00:00:00.000Z`) as { seconds: number };
  const minutes = Math.round(tutor.seconds / 60);

  const facts: CheckInFact[] = [];
  if (absent > 0) facts.push({ kind: "absent_days", days: absent });
  if (late > 0) facts.push({ kind: "late_days", days: late });
  if (missing.length > 0) facts.push({ kind: "missing_work", titles: missing });
  if (dueSoon > 0) facts.push({ kind: "due_soon", count: dueSoon });
  if (minutes > 0) facts.push({ kind: "tutor_minutes", minutes });
  if (facts.length === 0) facts.push({ kind: "on_track" });
  return facts;
}

/**
 * Draft a short message to a family about one student, in the family's
 * language, from the attendance record and the work set in the teacher's own
 * classes. The draft may say only what
 * is in the returned facts: no risk level, no behaviour, no score. The
 * teacher reads and edits it, then sends it from the messages page.
 */
export async function draftCheckInMessage(teacher: User, studentId: string, recipientId: string) {
  if (teacher.role !== "teacher") {
    throw new AiFeatureError("forbidden", "Only a teacher can draft a check-in.");
  }
  // The draft reads a student's record, so two things must hold whoever the
  // recipient is: the teacher teaches the student, and the recipient is the
  // student's parent or guardian. `canMessage` alone is not enough, because it
  // lets a teacher write to any leader in the school about anything.
  const db = getDb();
  const teaches = db
    .prepare(
      `SELECT 1 AS ok FROM enrollments e JOIN classes c ON c.id = e.class_id
       WHERE e.student_id = ? AND c.teacher_id = ? AND c.school_id = ?`,
    )
    .get(studentId, teacher.id, teacher.schoolId);
  if (!teaches) throw new AiFeatureError("forbidden", "You do not teach this student.");
  const guardian = db
    .prepare("SELECT 1 AS ok FROM guardian_links WHERE parent_id = ? AND student_id = ?")
    .get(recipientId, studentId);
  if (!guardian) {
    throw new AiFeatureError("forbidden", "This person is not the student's parent or guardian.");
  }
  if (!canMessage(teacher, recipientId, studentId)) {
    throw new AiFeatureError("forbidden", "You cannot message this family about this student.");
  }
  const student = findUserById(studentId);
  const recipient = findUserById(recipientId);
  if (!student || student.role !== "student" || !recipient) {
    throw new AiFeatureError("not_found", "Student not found.");
  }
  const today = todayInZone(getSchool(teacher.schoolId).timezone);
  const facts = checkInFacts(studentId, teacher.id, today);

  const result = await draftCheckIn({
    parentName: firstNameOf(recipient.name),
    childFirstName: firstNameOf(student.name),
    teacherName: teacher.name,
    locale: recipient.locale,
    facts,
  });
  const output = audited(teacher, "check_in", result, `${firstNameOf(student.name)} → ${recipient.name}`);
  return { ...output, facts };
}

/* --------------------------------------------------- text written by others */

function firstName(name: string): string {
  return firstNameOf(name);
}

/* --------------------------------------------------------------- reply draft */

/**
 * Turn a teacher's rough notes into a clear reply to a message the teacher
 * received, in the language the family reads. Only the person who received
 * the message may use it, and the reply is addressed to the sender about the
 * same student. The message itself goes to the provider with personal
 * details removed and with no name of the person who wrote it. Nothing is
 * sent: the draft fills the message box for the teacher to read and edit.
 */
export async function draftReplyFromNotes(teacher: User, messageId: string, notes: string) {
  if (teacher.role !== "teacher") {
    throw new AiFeatureError("forbidden", "Only a teacher can draft a reply.");
  }
  const message = getMessage(teacher, messageId);
  if (!message) throw new AiFeatureError("not_found", "Message not found.");
  if (message.recipientId !== teacher.id) {
    throw new AiFeatureError("forbidden", "Only the person who received a message can draft a reply to it.");
  }
  if (!canMessage(teacher, message.senderId, message.studentId)) {
    throw new AiFeatureError("forbidden", "You cannot reply to this message.");
  }
  const wanted = notes.trim();
  if (wanted.length < 10) {
    throw new AiFeatureError("invalid", "Write what you want to say in a few words first.");
  }

  const sender = findUserById(message.senderId);
  const student = message.studentId ? findUserById(message.studentId) : null;
  if (!sender) throw new AiFeatureError("not_found", "Message not found.");
  const child = student && student.role === "student" ? student : null;
  // No name in the school reaches the provider in text the family or the
  // teacher wrote: the child keeps a first name, which the draft is allowed
  // to use, and everyone else becomes a placeholder.
  const scrub = schoolScrubber(teacher.schoolId, child?.id ?? null);
  const locale = isLocale(sender.locale) ? sender.locale : "en";

  const result = await runFeature("reply_draft", {
    // The message and its subject were written by someone else: no name of
    // the person who wrote them goes out.
    receivedMessage: cleanText(message.body, scrub, 2000),
    receivedSubject: cleanText(message.subject, scrub, 200),
    notes: cleanText(wanted, scrub, 1500),
    language: locale,
    teacherName: teacher.name,
    childFirstName: child ? firstName(child.name) : "",
  });
  const output = audited(teacher, "reply_draft", result, `Reply to ${sender.name}`);
  return { ...output, recipientId: message.senderId, studentId: message.studentId, locale };
}

/* ----------------------------------------------------------------- good news */

/** The positive facts in the record, and nothing else. A fact of zero is left out. */
function goodNewsFacts(studentId: string, teacherId: string, today: string): GoodNewsFact[] {
  const db = getDb();
  // Feedback the teacher wrote and approved on their own assignments. A
  // comment from another teacher's class cannot be explained by this teacher.
  const comments = (
    db
      .prepare(
        `SELECT s.feedback FROM submissions s
         JOIN assignments a ON a.id = s.assignment_id
         JOIN classes c ON c.id = a.class_id
         WHERE s.student_id = ? AND c.teacher_id = ? AND s.feedback_status = 'approved'
           AND s.feedback IS NOT NULL AND TRIM(s.feedback) <> ''
         ORDER BY s.graded_at DESC, s.rowid DESC LIMIT 2`,
      )
      .all(studentId, teacherId) as unknown as { feedback: string }[]
  ).map((row) => row.feedback);

  const onTime = db
    .prepare(
      `SELECT COUNT(*) AS n FROM submissions s
       JOIN assignments a ON a.id = s.assignment_id
       JOIN classes c ON c.id = a.class_id
       WHERE s.student_id = ? AND c.teacher_id = ? AND s.submitted_at IS NOT NULL
         AND s.submitted_at >= ? AND substr(s.submitted_at, 1, 10) <= a.due_date`,
    )
    .get(studentId, teacherId, `${addDays(today, -30)}T00:00:00.000Z`) as { n: number };

  // Time with the study partner in which the student did not ask for answers.
  const tutor = db
    .prepare(
      `SELECT COALESCE(SUM(duration_seconds), 0) AS seconds FROM tutor_sessions
       WHERE student_id = ? AND started_at >= ? AND offload_attempts = 0`,
    )
    .get(studentId, `${addDays(today, -7)}T00:00:00.000Z`) as { seconds: number };

  const present = db
    .prepare("SELECT COUNT(*) AS n FROM attendance WHERE student_id = ? AND date >= ? AND date <= ? AND status = 'present'")
    .get(studentId, addDays(today, -30), today) as { n: number };

  const facts: GoodNewsFact[] = [];
  if (comments.length > 0) facts.push({ kind: "feedback", comments });
  if (onTime.n > 0) facts.push({ kind: "on_time_work", count: onTime.n });
  const minutes = Math.round(tutor.seconds / 60);
  if (minutes > 0) facts.push({ kind: "study_partner_minutes", minutes });
  if (present.n > 0) facts.push({ kind: "days_present", days: present.n });
  return facts;
}

/**
 * Draft a positive message to a family from specific facts in the record:
 * approved feedback on the teacher's own assignments, work turned in on
 * time, study-partner time with no request for an answer, and days present.
 * No risk level, behaviour incident or score is read or sent. With no
 * positive fact there is nothing to draft, and the caller is told so rather
 * than given invented praise.
 */
export async function draftGoodNewsMessage(teacher: User, studentId: string, recipientId: string) {
  if (teacher.role !== "teacher") {
    throw new AiFeatureError("forbidden", "Only a teacher can draft a good news message.");
  }
  const db = getDb();
  // A student of another teacher is reported as missing, so nothing about them leaks.
  const teaches = db
    .prepare(
      `SELECT 1 AS ok FROM enrollments e JOIN classes c ON c.id = e.class_id
       WHERE e.student_id = ? AND c.teacher_id = ? AND c.school_id = ?`,
    )
    .get(studentId, teacher.id, teacher.schoolId);
  if (!teaches) throw new AiFeatureError("not_found", "Student not found.");
  const guardian = db
    .prepare("SELECT 1 AS ok FROM guardian_links WHERE parent_id = ? AND student_id = ?")
    .get(recipientId, studentId);
  if (!guardian) {
    throw new AiFeatureError("forbidden", "This person is not the student's parent or guardian.");
  }
  if (!canMessage(teacher, recipientId, studentId)) {
    throw new AiFeatureError("forbidden", "You cannot message this family about this student.");
  }
  const student = findUserById(studentId);
  const recipient = findUserById(recipientId);
  if (!student || student.role !== "student" || !recipient) {
    throw new AiFeatureError("not_found", "Student not found.");
  }

  const today = todayInZone(getSchool(teacher.schoolId).timezone);
  const facts = goodNewsFacts(studentId, teacher.id, today);
  if (facts.length === 0) {
    throw new AiFeatureError(
      "invalid",
      "There is nothing positive in this student's record to write about yet, so there is nothing to draft.",
    );
  }

  // Feedback is the teacher's own words about this child; a full name in it
  // is reduced to the first name, which the message may use.
  const scrub = schoolScrubber(teacher.schoolId, studentId);
  const withNames = facts.map((fact) =>
    fact.kind === "feedback"
      ? { ...fact, comments: fact.comments.map((comment) => cleanText(comment, scrub, 300)) }
      : fact,
  );

  const result = await runFeature("good_news", {
    parentName: firstName(recipient.name),
    childFirstName: firstName(student.name),
    teacherName: teacher.name,
    locale: recipient.locale,
    facts: withNames,
  });
  const output = audited(teacher, "good_news", result, `${firstName(student.name)} → ${recipient.name}`);
  return { ...output, facts: withNames, locale: recipient.locale };
}

/* ----------------------------------------------------------------- form draft */

const MAX_FORM_FIELDS = 10;
const MAX_FIELD_LABEL = 200;

/** The fields a provider drafted, held to what a form may hold. */
function checkedFields(fields: FormDraftField[]): FormDraftField[] {
  return fields
    .map((field) => ({
      label: field.label.trim().slice(0, MAX_FIELD_LABEL),
      type: field.type === "checkbox" ? ("checkbox" as const) : ("text" as const),
      required: field.required === true,
    }))
    .filter((field) => field.label.length > 0)
    .slice(0, MAX_FORM_FIELDS);
}

/**
 * Draft a form's title, description and fields from a plain description. The
 * provider is given the description and who the form is for, and nothing
 * about any student. Nothing is created: the draft fills the create-form
 * fields for the person to check, edit and save.
 */
export async function draftFormFromDescription(actor: User, prompt: string) {
  if (actor.role !== "teacher" && actor.role !== "leader") {
    throw new AiFeatureError("forbidden", "Only an educator can draft a form.");
  }
  const description = prompt.trim();
  if (description.length < 10) {
    throw new AiFeatureError("invalid", "Describe the form in at least 10 characters.");
  }
  const audience = actor.role === "teacher" ? "the families of one class" : "families across the school";
  const result = await runFeature("form_draft", { prompt: description.slice(0, 1000), audience });
  const fields = checkedFields(result.data.fields);
  const output = audited(actor, "form_draft", result, result.data.title.slice(0, 80));
  return { ...output, fields };
}

/* --------------------------------------------------------------- form summary */

/**
 * Group the written answers a form collected into themes, with counts and
 * short examples, and what to follow up. The answers go to the provider with
 * personal details and every name in the school removed; signatures are never
 * read. Nothing is saved and no family is contacted.
 */
export async function summarizeFormResponses(actor: User, formId: string) {
  if (actor.role !== "teacher" && actor.role !== "leader") {
    throw new AiFeatureError("forbidden", "Only an educator can summarise a form's answers.");
  }
  const detail = getFormForStaff(actor, formId);
  if (!detail) throw new AiFeatureError("not_found", "Form not found.");

  const db = getDb();
  // No name of anyone in the school leaves in text a family wrote.
  const scrub = schoolScrubber(actor.schoolId);

  // One response per student: the latest, as the form's page shows it.
  const expected = new Set(detail.students.map((student) => student.id));
  const rows = db
    .prepare("SELECT student_id, answers_json FROM form_responses WHERE form_id = ? ORDER BY signed_at DESC, rowid DESC")
    .all(formId) as unknown as { student_id: string; answers_json: string }[];
  const seen = new Set<string>();
  const answers: string[] = [];
  const counts = new Map<string, { ticked: number; answered: number }>();
  for (const row of rows) {
    if (!expected.has(row.student_id) || seen.has(row.student_id)) continue;
    seen.add(row.student_id);
    let parsed: unknown;
    try {
      parsed = JSON.parse(row.answers_json);
    } catch {
      continue;
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) continue;
    const given = parsed as Record<string, unknown>;
    for (const field of detail.fields) {
      const value = given[field.id];
      if (field.type === "checkbox") {
        if (typeof value !== "boolean") continue;
        const count = counts.get(field.id) ?? { ticked: 0, answered: 0 };
        count.answered += 1;
        if (value) count.ticked += 1;
        counts.set(field.id, count);
      } else if (typeof value === "string" && value.trim()) {
        if (answers.length < 200) answers.push(cleanText(value, scrub, 300));
      }
    }
  }
  if (answers.length === 0) {
    throw new AiFeatureError("invalid", "This form has no written answers to summarise yet.");
  }

  const result = await runFeature("form_summary", {
    title: detail.form.title,
    description: detail.form.description,
    fields: detail.fields.map((field) => field.label),
    answers,
    checkboxCounts: detail.fields
      .filter((field) => field.type === "checkbox")
      .map((field) => ({
        label: field.label,
        ticked: counts.get(field.id)?.ticked ?? 0,
        answered: counts.get(field.id)?.answered ?? 0,
      })),
  });
  const output = audited(actor, "form_summary", result, detail.form.title.slice(0, 80));
  return { ...output, responses: seen.size, answers: answers.length };
}
