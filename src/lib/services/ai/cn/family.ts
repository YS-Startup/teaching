import { runFeature } from "@/lib/ai/feature-tools";
import type { User } from "@/lib/types";
import { audited } from "../core";
import { LIMITS, ownStudent, requireTeacher } from "./shared";

/**
 * The school-and-family tools for a teacher. Four of them work on what the
 * teacher typed and read nothing from the database; two are about one student
 * of the teacher's own class and use only the counts and the approved
 * feedback the teacher can already see. Nothing is saved, sent or published.
 */

/** How long the notes of a tool that takes no class may be. */
const FREE_NOTES = 2000;

export async function draftParentMeeting(teacher: User, input: { topic: string; notes: string }) {
  requireTeacher(teacher, "起草家长会方案");
  const result = await runFeature("cn_parent_meeting", {
    topic: input.topic.trim(),
    notes: input.notes.trim().slice(0, FREE_NOTES),
  });
  return audited(teacher, "cn_parent_meeting", result, input.topic.trim());
}

export async function draftGroupNotice(teacher: User, input: { topic: string; notes: string }) {
  requireTeacher(teacher, "起草班级群通知");
  const result = await runFeature("cn_group_notice", {
    topic: input.topic.trim(),
    notes: input.notes.trim().slice(0, FREE_NOTES),
  });
  return audited(teacher, "cn_group_notice", result, input.topic.trim());
}

export async function draftParentTalk(teacher: User, input: { topic: string; notes: string }) {
  requireTeacher(teacher, "起草家长沟通话术");
  const result = await runFeature("cn_parent_talk", {
    topic: input.topic.trim(),
    notes: input.notes.trim().slice(0, FREE_NOTES),
  });
  return audited(teacher, "cn_parent_talk", result, input.topic.trim());
}

/**
 * 家庭教育指导: advice for one family, for the teacher to decide whether to
 * send. The work counts are returned beside the draft, so the teacher sees
 * the figures the advice rests on.
 */
export async function draftFamilyEduAdvice(teacher: User, input: { classId: string; studentId: string; notes: string }) {
  requireTeacher(teacher, "起草家庭教育指导建议");
  const student = ownStudent(teacher, input.classId, input.studentId);
  const result = await runFeature("cn_family_edu_advice", {
    studentFirstName: student.firstName,
    gradeLevel: student.gradeLevel,
    stage: student.stage,
    work: student.work,
    feedback: student.feedback,
    notes: input.notes.trim().slice(0, LIMITS.notes),
  });
  const output = audited(teacher, "cn_family_edu_advice", result, student.firstName);
  return {
    ...output,
    figures: {
      turnedIn: student.work.turnedIn,
      missing: student.work.missing,
      dueSoon: student.work.dueSoon,
    },
  };
}

/**
 * 特殊家庭关爱: what the school will do for a child whose family needs
 * support. No risk level and no behaviour incident is gathered: the plan is
 * built from the counts the teacher can already see and from what the teacher
 * typed.
 */
export async function draftCarePlan(teacher: User, input: { classId: string; studentId: string; notes: string }) {
  requireTeacher(teacher, "起草关爱支持计划");
  const student = ownStudent(teacher, input.classId, input.studentId);
  const result = await runFeature("cn_care_plan", {
    studentFirstName: student.firstName,
    gradeLevel: student.gradeLevel,
    stage: student.stage,
    attendance: student.attendance,
    work: student.work,
    notes: input.notes.trim().slice(0, LIMITS.notes),
  });
  const output = audited(teacher, "cn_care_plan", result, student.firstName);
  return {
    ...output,
    figures: {
      days: student.attendance.days,
      present: student.attendance.present,
      absent: student.attendance.absent,
      late: student.attendance.late,
      excused: student.attendance.excused,
      turnedIn: student.work.turnedIn,
      missing: student.work.missing,
      dueSoon: student.work.dueSoon,
    },
  };
}

export async function draftAfterSchoolService(teacher: User, input: { topic: string; notes: string }) {
  requireTeacher(teacher, "起草课后服务方案");
  const result = await runFeature("cn_after_school_service", {
    topic: input.topic.trim(),
    notes: input.notes.trim().slice(0, FREE_NOTES),
  });
  return audited(teacher, "cn_after_school_service", result, input.topic.trim());
}
