import { getDb } from "@/lib/db/connection";
import { firstNameOf } from "@/lib/domain/names";
import { findUserById } from "@/lib/auth/user";
import { addDays, todayInZone } from "@/lib/domain/dates";
import { draftChildSummary, runFeature } from "@/lib/ai/feature-tools";
import { translateText } from "@/lib/ai/tools";
import { listApprovedToolsForFamilies } from "../governance";
import { getFormForParent } from "../forms";
import { canMessage, getMessage, listMessages } from "../messages";
import { getChildDetail, listChildren } from "../parent";
import { getSchool } from "../school";
import type { AttendanceStatus, Role, User } from "@/lib/types";
import { AiFeatureError, audited } from "./core";
import { cleanText, schoolScrubber } from "./names";


/**
 * A plain-language summary of a child for their parent or guardian, in the
 * family's language. It is built from what the family can already see on the
 * child's page: the week's attendance, work due, approved feedback and study-partner use.
 */
export async function summarizeChild(parent: User, studentId: string) {
  if (parent.role !== "parent") {
    throw new AiFeatureError("forbidden", "Only a parent or guardian can ask for this summary.");
  }
  const detail = getChildDetail(parent.id, studentId);
  if (!detail) throw new AiFeatureError("not_found", "Child not found.");
  const today = todayInZone(getSchool(parent.schoolId).timezone);
  const toDo = detail.assignments.filter((assignment) => assignment.status === "assigned");
  const recent = detail.tutor.sessions.filter((session) => session.startedAt >= `${addDays(today, -7)}T00:00:00.000Z`);
  // The summary is about the week, so the attendance it reports is the week's
  // (today and the six days before), not the term's. The child's page shows the
  // last 20 school days, which covers it.
  const week = detail.attendance.recent.filter(
    (record) => record.date >= addDays(today, -6) && record.date <= today,
  );
  const daysWith = (status: AttendanceStatus): number =>
    week.filter((record) => record.status === status).length;

  const result = await draftChildSummary({
    childFirstName: firstNameOf(detail.child.name),
    gradeLevel: detail.child.gradeLevel,
    locale: parent.locale,
    attendance: {
      days: week.length,
      absent: daysWith("absent") + daysWith("excused"),
      late: daysWith("late"),
      excused: daysWith("excused"),
    },
    work: {
      missing: toDo
        .filter((assignment) => assignment.dueDate < today)
        .map((assignment) => assignment.title),
      dueSoon: toDo
        .filter((assignment) => assignment.dueDate >= today && assignment.dueDate <= addDays(today, 7))
        .map((assignment) => assignment.title),
    },
    feedback: detail.assignments
      .filter((assignment) => assignment.feedback)
      .slice(0, 2)
      .map((assignment) => ({ title: assignment.title, comment: assignment.feedback as string })),
    tutor: {
      sessions: recent.length,
      minutes: detail.tutor.minutes7d,
      offloadAttempts: detail.tutor.offloadAttempts7d,
      solutionsShown: detail.tutor.solutionsShown7d,
    },
  });
  return audited(parent, "child_summary", result, firstNameOf(detail.child.name));
}


/**
 * Translate a message for the person who received it, into their own
 * language. The translation is stored beside the original and labelled as a
 * machine translation. `reader_translated` says the reader asked for it, which
 * is what tells a machine translation from one the school wrote itself.
 * `ai_assisted` is not touched: it says the sender wrote the message with AI.
 * A message already in the reader's language is left alone.
 */
export async function translateMessage(user: User, messageId: string) {
  const message = getMessage(user, messageId);
  if (!message) throw new AiFeatureError("not_found", "Message not found.");
  // Only the reader's request replaces the stored translation. The sender
  // composes in their own language and translates before sending.
  if (message.recipientId !== user.id) {
    throw new AiFeatureError("forbidden", "Only the person who received a message can translate it.");
  }
  if (message.sourceLocale === user.locale) {
    throw new AiFeatureError("invalid", "This message is already in your language.");
  }
  if (message.translatedBody && message.targetLocale === user.locale) {
    return {
      data: { text: message.translatedBody, targetLocale: user.locale, machine: true as const, available: true },
      provider: "none",
      model: "stored",
      fallback: false,
      cached: true,
    };
  }
  const result = await translateText({ text: message.body, targetLocale: user.locale });
  if (result.data.available) {
    // `ai_assisted` is left alone: it says the sender wrote the message with AI.
    getDb()
      .prepare("UPDATE messages SET translated_body = ?, target_locale = ?, reader_translated = 1 WHERE id = ?")
      .run(result.data.text, user.locale, messageId);
  }
  audited(user, "translate", result, `${message.sourceLocale} → ${user.locale}`);
  return { ...result, cached: false };
}

/* ------------------------------------------------------------ the seven new features */

/** What a draft may call a child, a teacher or a parent, in place of a name. */
const ROLE_WORD: Record<Role, string> = {
  student: "the student",
  teacher: "the teacher",
  parent: "the parent",
  leader: "the school office",
};

function firstName(name: string): string {
  return firstNameOf(name);
}

function requireParent(user: User): void {
  if (user.role !== "parent") {
    throw new AiFeatureError("forbidden", "Only a parent or guardian can ask for this.");
  }
}

/**
 * Translate the approved teacher feedback on one piece of a child's work into
 * the family's language. It runs on the `translate` tool and is not stored:
 * the original stays where it is and the page shows the translation beside it.
 * A draft the teacher has not approved is never translated, and is reported
 * as missing so that nothing about it leaks.
 */
export async function translateFeedback(parent: User, studentId: string, assignmentId: string) {
  requireParent(parent);
  const detail = getChildDetail(parent.id, studentId);
  if (!detail) throw new AiFeatureError("not_found", "Child not found.");
  const assignment = detail.assignments.find((entry) => entry.id === assignmentId);
  if (!assignment || !assignment.feedback || assignment.feedbackStatus !== "approved") {
    throw new AiFeatureError("not_found", "Feedback not found.");
  }
  const result = await translateText({ text: assignment.feedback, targetLocale: parent.locale });
  return audited(parent, "feedback_translation", result, `${assignment.title} → ${parent.locale}`);
}

/**
 * A form's title, description and field labels in the family's language. The
 * family still signs the original: nothing is stored and no answer is sent.
 */
export async function translateFormForParent(parent: User, formId: string, studentId: string) {
  requireParent(parent);
  const detail = getFormForParent(parent, formId, studentId);
  if (!detail) throw new AiFeatureError("not_found", "Form not found.");
  const result = await runFeature("form_translation", {
    title: detail.form.title,
    description: detail.form.description,
    fields: detail.fields.map((field) => ({ id: field.id, label: field.label })),
    locale: parent.locale,
  });
  return audited(parent, "form_translation", result, detail.form.title);
}

/**
 * Three concrete activities for home, tied to the work the child has due, the
 * feedback the teacher has approved and the topics of the child's study
 * partner. Nothing is saved; the family decides what to do.
 */
export async function draftHomeActivities(parent: User, studentId: string) {
  requireParent(parent);
  const detail = getChildDetail(parent.id, studentId);
  if (!detail) throw new AiFeatureError("not_found", "Child not found.");
  const toDo = detail.assignments
    .filter((assignment) => assignment.status === "assigned")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const feedback = detail.assignments.filter(
    (assignment) => assignment.feedback && assignment.feedbackStatus === "approved",
  );
  const topics = [...new Set(detail.tutor.sessions.map((session) => session.topic))].filter(Boolean);

  const result = await runFeature("home_activities", {
    childFirstName: firstName(detail.child.name),
    gradeLevel: detail.child.gradeLevel,
    locale: parent.locale,
    work: toDo.slice(0, 5).map((assignment) => assignment.title),
    feedback: feedback
      .slice(0, 2)
      .map((assignment) => ({ title: assignment.title, comment: assignment.feedback as string })),
    topics: topics.slice(0, 5),
  });
  return audited(parent, "home_activities", result, firstName(detail.child.name));
}

/**
 * Turn a parent's rough notes into a clear reply in the language the
 * recipient reads. It is allowed only where the parent may message that
 * person about that child, and it sends nothing: the parent reads the draft
 * and sends it from the composer.
 */
export async function helpWriteReply(
  parent: User,
  input: { recipientId: string; studentId: string | null; notes: string },
) {
  requireParent(parent);
  const notes = input.notes.trim().slice(0, 2000);
  if (notes.length < 5) {
    throw new AiFeatureError("invalid", "Write a few words about what you want to say.");
  }
  if (!canMessage(parent, input.recipientId, input.studentId)) {
    throw new AiFeatureError("forbidden", "You cannot message this person about this student.");
  }
  const recipient = findUserById(input.recipientId);
  if (!recipient) throw new AiFeatureError("not_found", "Recipient not found.");

  let childFirstName = "";
  if (input.studentId) {
    // The child's own record is not read: only that this parent is linked to them.
    const child = getDb()
      .prepare(
        `SELECT u.name FROM users u JOIN guardian_links g ON g.student_id = u.id
         WHERE u.id = ? AND g.parent_id = ? AND u.role = 'student'`,
      )
      .get(input.studentId, parent.id) as { name: string } | undefined;
    if (!child) throw new AiFeatureError("not_found", "Child not found.");
    childFirstName = firstName(child.name);
  }

  const result = await runFeature("parent_reply_help", {
    notes,
    locale: recipient.locale,
    recipientRole: recipient.role,
    recipientFirstName: firstName(recipient.name),
    childFirstName,
  });
  const output = audited(parent, "parent_reply_help", result, `${recipient.role} → ${recipient.locale}`);
  return { ...output, recipientId: recipient.id, studentId: input.studentId, locale: recipient.locale };
}

/**
 * The term so far in plain language. It restates what the family can already
 * see on the child's page: attendance counts, work turned in and missing, the
 * average share of marks by subject, approved feedback and study-partner use.
 * No mark for a single piece of work and no comparison with any other child.
 */
export async function explainTermProgress(parent: User, studentId: string) {
  requireParent(parent);
  const detail = getChildDetail(parent.id, studentId);
  if (!detail) throw new AiFeatureError("not_found", "Child not found.");
  const today = todayInZone(getSchool(parent.schoolId).timezone);
  const assignments = detail.assignments;

  // An average share by subject, never a mark for one piece of work.
  const bySubject = new Map<string, { share: number; count: number }>();
  for (const assignment of assignments) {
    if (assignment.score === null || assignment.maxScore === null || assignment.maxScore <= 0) continue;
    const entry = bySubject.get(assignment.subject) ?? { share: 0, count: 0 };
    entry.share += assignment.score / assignment.maxScore;
    entry.count += 1;
    bySubject.set(assignment.subject, entry);
  }

  const tutor = getDb()
    .prepare(
      `SELECT COUNT(*) AS sessions, COALESCE(SUM(duration_seconds), 0) AS seconds,
              COALESCE(SUM(offload_attempts), 0) AS offloads, COALESCE(SUM(solutions_shown), 0) AS solutions
       FROM tutor_sessions WHERE student_id = ?`,
    )
    .get(studentId) as { sessions: number; seconds: number; offloads: number; solutions: number };

  const result = await runFeature("term_progress", {
    childFirstName: firstName(detail.child.name),
    gradeLevel: detail.child.gradeLevel,
    locale: parent.locale,
    attendance: {
      days: detail.attendance.summary.total,
      present: detail.attendance.summary.present,
      absent: detail.attendance.summary.absent,
      late: detail.attendance.summary.late,
      excused: detail.attendance.summary.excused,
    },
    work: {
      assigned: assignments.length,
      turnedIn: assignments.filter((assignment) => assignment.status !== "assigned").length,
      missing: assignments
        .filter((assignment) => assignment.status === "assigned" && assignment.dueDate < today)
        .slice(0, 5)
        .map((assignment) => assignment.title),
    },
    subjects: [...bySubject.entries()].map(([subject, entry]) => ({
      subject,
      averageShare: entry.share / entry.count,
    })),
    feedback: assignments
      .filter((assignment) => assignment.feedback && assignment.feedbackStatus === "approved")
      .slice(0, 4)
      .map((assignment) => ({ title: assignment.title, comment: assignment.feedback as string })),
    tutor: {
      sessions: tutor.sessions,
      minutes: Math.round(tutor.seconds / 60),
      offloadAttempts: tutor.offloads,
      solutionsShown: tutor.solutions,
    },
  });
  return audited(parent, "term_progress", result, firstName(detail.child.name));
}

/**
 * Conversation starters about AI, from the school's own approved-use statement
 * and the tools the school has approved. Only the grades of the children are
 * sent: no name, no record.
 */
export async function draftAiTalkGuide(parent: User) {
  requireParent(parent);
  const statement = getSchool(parent.schoolId).policy.approvedStatement;
  const grades = listChildren(parent.id)
    .map((child) => child.gradeLevel)
    .filter((grade): grade is number => grade !== null);
  const tools = listApprovedToolsForFamilies(parent.schoolId).map((tool) => ({
    name: tool.name,
    purpose: tool.purpose,
  }));
  const result = await runFeature("ai_talk_guide", {
    statement,
    grades,
    locale: parent.locale,
    tools,
  });
  return audited(parent, "ai_talk_guide", result, `${tools.length} approved tools`);
}

/**
 * The reader's recent messages with the school in four parts: what they were
 * about, what was agreed, what is to do and what is still open. Every name in
 * the school is taken out before anything is sent: the people on a message
 * become role words, everyone else becomes a placeholder. Nothing is stored.
 * The same function answers for a teacher's own messages.
 */
export async function summarizeMessageThread(user: User) {
  if (user.role !== "parent" && user.role !== "teacher") {
    throw new AiFeatureError("forbidden", "Only a parent or a teacher can summarise their messages.");
  }
  const messages = listMessages(user, 20).reverse();

  const roles = new Map<string, string>();
  const remember = (id: string): void => {
    const person = findUserById(id);
    if (person) roles.set(person.name.trim().toLowerCase(), ROLE_WORD[person.role]);
  };

  const payload = messages.map((message) => {
    remember(message.senderId);
    remember(message.recipientId);
    if (message.studentId) remember(message.studentId);
    return {
      role: message.senderRole,
      fromMe: message.isOwn,
      date: message.createdAt,
      subject: message.subject,
      body: message.body,
    };
  });

  const scrub = schoolScrubber(user.schoolId, null, roles);
  const result = await runFeature("thread_summary", {
    locale: user.locale,
    messages: payload.map((message) => ({
      ...message,
      subject: cleanText(message.subject, scrub, 200),
      body: cleanText(message.body, scrub, 800),
    })),
  });
  return audited(user, "thread_summary", result, `${messages.length} messages`);
}
