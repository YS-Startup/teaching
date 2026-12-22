import type { QualityIssue } from "@/lib/ai/features/homework/homework-quality";
import { runFeature } from "@/lib/ai/feature-tools";
import type { Question, User } from "@/lib/types";
import { AiFeatureError, audited } from "../core";
import { assignmentStats, ownAssignment, ownClass, questionInput, requireTeacher, topicInput, systemOf } from "./shared";

/**
 * 作业时长估算: how long an assignment should take the grade, and whether
 * that fits the Double Reduction limit. The minutes are worked out by rule
 * and returned beside the draft, so the teacher sees the numbers the
 * explanation is about. Nothing is saved or published.
 */
export async function estimateHomeworkTime(teacher: User, input: { assignmentId: string; notes: string }) {
  requireTeacher(teacher, "估算作业时长");
  const assignment = ownAssignment(teacher, input.assignmentId);
  if (assignment.questions.length === 0) throw new AiFeatureError("invalid", "这份作业还没有题目。");
  const system = systemOf(teacher.schoolId);

  const questions = assignment.questions.map((question) => ({
    prompt: question.prompt,
    type: question.type,
    points: question.points,
    minutes: system.estimateQuestionMinutes(question, assignment.gradeLevel),
  }));
  const totalMinutes = Math.round(questions.reduce((sum, question) => sum + question.minutes, 0) * 2) / 2;
  const capMinutes = system.homeworkCapMinutes(assignment.gradeLevel);

  const result = await runFeature("homework_time", {
    title: assignment.title,
    subjectZh: assignment.subjectZh,
    gradeLevel: assignment.gradeLevel,
    capMinutes,
    totalMinutes,
    questions,
    notes: input.notes.trim().slice(0, 1000),
  });
  const output = audited(teacher, "homework_time", result, assignment.title);
  return {
    ...output,
    figures: {
      totalMinutes,
      capMinutes,
      /** null where no limit is set for the stage. */
      withinCap: capMinutes === null ? null : totalMinutes <= capMinutes,
      questionMinutes: questions.map((question) => question.minutes),
    },
  };
}

/**
 * 分层作业设计: basic, intermediate and optional tasks for one topic. The
 * tiers belong to the work, not to a student: the draft names the sets of
 * tasks and the teacher decides who gets which. Nothing is saved.
 */
export async function draftHomeworkTiered(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "设计分层作业");
  const cls = ownClass(teacher, input.classId);
  const topic = topicInput(cls, input);
  const result = await runFeature("homework_tiered", topic);
  return audited(teacher, "homework_tiered", result, topic.topic);
}

/**
 * 周作业计划: a week of homework for one topic, inside what the grade may
 * still be given. The cap, what other subjects have already set and what is
 * left for this subject are worked out here and sent with the request, and
 * returned beside the draft with the number of days the plan runs over the
 * limit. Nothing is saved.
 */
export async function draftWeeklyHomeworkPlan(
  teacher: User,
  input: { classId: string; topic: string; otherMinutes: number; notes: string },
) {
  requireTeacher(teacher, "制定周作业计划");
  const cls = ownClass(teacher, input.classId);
  const topic = topicInput(cls, input);
  const otherMinutes = Number.isFinite(input.otherMinutes) ? Math.min(180, Math.max(0, Math.round(input.otherMinutes))) : 0;
  const capMinutes = systemOf(teacher.schoolId).homeworkCapMinutes(cls.gradeLevel);
  const availableMinutes = capMinutes === null ? null : Math.max(0, capMinutes - otherMinutes);

  const result = await runFeature("homework_weekly", { ...topic, capMinutes, otherMinutes, availableMinutes });
  const output = audited(teacher, "homework_weekly", result, topic.topic);
  const days = Array.isArray(result.data.days) ? result.data.days : [];
  return {
    ...output,
    figures: {
      capMinutes,
      otherMinutes,
      availableMinutes,
      /**
       * Days whose total for all subjects is over the grade's limit; null
       * where no limit is set. Counted by rule from this subject's minutes
       * plus what other subjects have set, not from the draft's own total.
       */
      overCapDays: capMinutes === null ? null : days.filter((day) => day.minutes + otherMinutes > capMinutes).length,
    },
  };
}

/** What a question looks like once the words and the punctuation are taken out. */
function fingerprint(prompt: string): string {
  return prompt.replace(/\s+/g, "").replace(/\p{P}/gu, "").toLowerCase();
}

/**
 * Whether a hint gives the answer away. Only an answer of two characters or
 * more is looked for: a one-character answer turns up in almost any hint by
 * chance, and a false alarm would send the teacher after a good question.
 */
function leaksAnswer(question: Question): boolean {
  const hint = (question.hint ?? "").toLowerCase().replace(/\s+/g, "");
  if (!hint) return false;
  const answers = [
    question.type === "multiple_choice" ? question.options?.[question.correctIndex ?? -1] : question.acceptedAnswers?.[0],
  ].filter((answer): answer is string => typeof answer === "string" && answer.trim().length >= 2);
  return answers.some((answer) => hint.includes(answer.toLowerCase().replace(/\s+/g, "")));
}

/** The problems with a draft assignment that a rule can find, in the shape a draft's issue has. */
function ruleIssuesFor(
  questions: Question[],
  facts: { title: string; totalMinutes: number; capMinutes: number | null; capRule: string },
): QualityIssue[] {
  const issues: QualityIssue[] = [];

  const seen = new Map<string, number>();
  for (const question of questions) {
    const key = fingerprint(question.prompt);
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  const reported = new Set<string>();
  for (const question of questions) {
    const key = fingerprint(question.prompt);
    const times = seen.get(key) ?? 0;
    if (times > 1 && !reported.has(key)) {
      reported.add(key);
      issues.push({
        prompt: question.prompt,
        kind: "重复",
        note: `这道题在本作业中出现了 ${times} 次，考查的是同一个知识点。`,
        suggestion: "保留最典型的一道，其余换成考查其他知识点的题目。",
      });
    }
  }

  if (facts.capMinutes !== null && facts.totalMinutes > facts.capMinutes) {
    issues.push({
      prompt: facts.title,
      kind: "超时",
      note:
        facts.capMinutes === 0
          ? `按规则估算，这份作业约需 ${facts.totalMinutes} 分钟；${facts.capRule}`
          : `按规则估算，这份作业约需 ${facts.totalMinutes} 分钟，超过了该年级各科合计 ${facts.capMinutes} 分钟的上限。`,
      suggestion:
        facts.capMinutes === 0
          ? "把这份作业改为校内巩固练习，或改成口头和实践任务。"
          : "删去考查同一知识点的重复题，或把需要较长作答的题目移到课内完成。",
    });
  }

  for (const question of questions) {
    if (question.prompt.trim().length < 4) {
      issues.push({
        prompt: question.prompt,
        kind: "表述",
        note: "题干不足 4 个字，学生可能看不懂题目要求。",
        suggestion: "把题目要求写完整，说明已知什么、要做什么。",
      });
    }
    if (leaksAnswer(question)) {
      issues.push({
        prompt: question.prompt,
        kind: "答案泄漏",
        note: "提示里出现了这道题的正确答案，学生不看题就能作答。",
        suggestion: "把提示改成引导学生思考的一句话，不要出现答案。",
      });
    }
    if (!question.explanation?.trim()) {
      issues.push({
        prompt: question.prompt,
        kind: "表述",
        note: "这道题没有解析，学生订正时没有依据。",
        suggestion: "补一句解析，说明为什么是这个答案。",
      });
    }
  }

  return issues;
}

/**
 * 作业质量检查: what is wrong with a draft assignment before it is
 * published. The rule check runs here, is sent with the request and is
 * returned beside the draft, and every issue it found that the draft left
 * out is added back to the draft: the clearest cases are caught whichever
 * provider answered. The answers stay here: the model is sent the questions
 * without them. Nothing is saved.
 */
export async function checkHomeworkQuality(teacher: User, input: { assignmentId: string; notes: string }) {
  requireTeacher(teacher, "检查作业质量");
  const assignment = ownAssignment(teacher, input.assignmentId);
  if (assignment.questions.length === 0) throw new AiFeatureError("invalid", "这份作业还没有题目。");

  const system = systemOf(teacher.schoolId);
  const questions = assignment.questions.map((question) => ({
    prompt: question.prompt,
    type: question.type,
    points: question.points,
    options: question.options ?? [],
    hint: question.hint ?? "",
    hasExplanation: Boolean(question.explanation?.trim()),
  }));
  const totalMinutes = Math.round(questions.reduce((sum, question) => sum + system.estimateQuestionMinutes(question, assignment.gradeLevel), 0) * 2) / 2;
  const capMinutes = system.homeworkCapMinutes(assignment.gradeLevel);
  const ruleIssues = ruleIssuesFor(assignment.questions, {
    title: assignment.title,
    totalMinutes,
    capMinutes,
    capRule: system.homeworkCapRule(assignment.gradeLevel),
  });

  const result = await runFeature("homework_quality", {
    title: assignment.title,
    subjectZh: assignment.subjectZh,
    gradeLevel: assignment.gradeLevel,
    capMinutes,
    totalMinutes,
    questions,
    ruleIssues,
    notes: input.notes.trim().slice(0, 1000),
  });

  const issues = [...result.data.issues];
  for (const issue of ruleIssues) {
    if (!issues.some((existing) => existing.prompt === issue.prompt && existing.kind === issue.kind && existing.note === issue.note)) {
      issues.push(issue);
    }
  }
  const output = audited(teacher, "homework_quality", result, assignment.title);
  return {
    ...output,
    data: { ...result.data, issues },
    figures: {
      questionCount: questions.length,
      totalMinutes,
      capMinutes,
      ruleIssueCount: ruleIssues.length,
      /** What the rule check found, whether or not the draft repeated it. */
      ruleIssues,
    },
  };
}

/**
 * 错题归因: the kinds of error behind the wrong answers a teacher has seen
 * on one question. The question and the wrong answers the teacher typed are
 * sent; the right answer is not known here and no count is sent, so the
 * draft speaks of how common a kind of error looks, never of how many
 * students made it. Nothing is saved.
 */
export async function analyzeWrongAnswers(
  teacher: User,
  input: { classId: string; question: string; wrongAnswers: string; notes: string },
) {
  requireTeacher(teacher, "分析错题原因");
  const cls = ownClass(teacher, input.classId);
  const { question, wrongAnswers, subjectZh, gradeLevel, stage, notes } = questionInput(cls, input);
  const result = await runFeature("wrong_answer_analysis", { question, wrongAnswers, subjectZh, gradeLevel, stage, notes });
  return audited(teacher, "wrong_answer_analysis", result, cls.subject);
}

/**
 * 变式练习: three or four versions of one question, each with its answer
 * and steps for the teacher. Nothing is saved.
 */
export async function draftVariantPractice(teacher: User, input: { classId: string; question: string; notes: string }) {
  requireTeacher(teacher, "出变式练习");
  const cls = ownClass(teacher, input.classId);
  const { question, subjectZh, gradeLevel, stage, notes } = questionInput(cls, input);
  const result = await runFeature("variant_practice", { question, subjectZh, gradeLevel, stage, notes });
  return audited(teacher, "variant_practice", result, cls.subject);
}

/**
 * 假期实践作业: practice tasks for a holiday or a theme, with what the
 * child makes, what good work looks like, safety notes and a note for the
 * family. Nothing is saved.
 */
export async function draftHolidayHomework(teacher: User, input: { classId: string; topic: string; notes: string }) {
  requireTeacher(teacher, "设计假期实践作业");
  const cls = ownClass(teacher, input.classId);
  const topic = topicInput(cls, input);
  const result = await runFeature("holiday_homework", topic);
  return audited(teacher, "holiday_homework", result, topic.topic);
}

/**
 * 作业讲评稿: what to say in class about one assignment, from what the
 * class did. Each question's prompt, correct rate and common wrong answers
 * are sent; no student's name and no student's answer is. Nothing is saved.
 */
export async function draftHomeworkReview(teacher: User, input: { assignmentId: string; notes: string }) {
  requireTeacher(teacher, "起草作业讲评稿");
  const assignment = ownAssignment(teacher, input.assignmentId);
  const stats = assignmentStats(assignment);
  if (stats.submitted === 0) throw new AiFeatureError("invalid", "还没有学生提交这份作业。");

  const questions = stats.questions.map((question) => ({
    prompt: question.prompt,
    correctRate: question.correctRate,
    commonWrong: question.commonWrong.map((entry) => entry.answer),
  }));
  const result = await runFeature("homework_review", {
    title: assignment.title,
    subjectZh: assignment.subjectZh,
    gradeLevel: assignment.gradeLevel,
    questions,
    notes: input.notes.trim().slice(0, 1000),
  });
  const output = audited(teacher, "homework_review", result, assignment.title);
  return {
    ...output,
    figures: {
      assigned: stats.assigned,
      submitted: stats.submitted,
      averagePct: stats.averagePct,
      /** Questions fewer than 70% of the class got right. */
      weakQuestionCount: stats.questions.filter((question) => question.correctRate !== null && question.correctRate < 0.7).length,
    },
  };
}
