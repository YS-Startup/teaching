import { DRAFT_NOTE, asCount, asString, asStringArray, defineTool, list, note, record, s, type Infer } from "../tool";

/**
 * 综合素质评价评语: the termly comment on one student across the five
 * dimensions of the comprehensive quality evaluation. The platform holds
 * attendance, work and the feedback a teacher has approved, and nothing
 * about a student's character, art or labour, so a dimension the record
 * does not cover is written as 暂无记录 and left for the teacher. The draft
 * describes what the record shows: no mark, no comparison, no label, no
 * cause.
 */

const SHAPE = record({
  /** 评语 */
  comment: s(),
  /** 五个维度: each dimension and the evidence for it from the record. */
  dimensions: list(record({ dimension: s(), evidence: s() })),
  /** 建议 */
  suggestion: s(),
  checkNote: s(),
});

export type HolisticCommentDraft = Infer<typeof SHAPE>;

export interface HolisticCommentInput {
  /** The student's first name only. */
  studentFirstName: string;
  /** 小学, 初中 or 高中, worked out by rule from the grade. */
  stage: string;
  gradeLevel: number;
  /** Attendance over the last 30 days. */
  attendance: { days: number; present: number; absent: number; late: number; excused: number };
  /** Work set in this teacher's classes that was due in the last 30 days or is due in the next 30. */
  work: { turnedIn: number; missing: number };
  /** Up to three approved feedback comments, in the teacher's own words. */
  feedback: string[];
  /** The dimensions the record covers. A dimension that is not listed has no evidence to write. */
  covered: string[];
  notes: string;
}

const DIMENSIONS = ["思想品德", "学业水平", "身心健康", "艺术素养", "劳动与社会实践"] as const;

const NO_RECORD = "暂无记录";

function demo(p: HolisticCommentInput): HolisticCommentDraft {
  const name = asString(p.studentFirstName, "这位同学").trim() || "这位同学";
  const notes = asString(p.notes).trim();
  const attendance: Partial<HolisticCommentInput["attendance"]> = p.attendance ?? {};
  const work: Partial<HolisticCommentInput["work"]> = p.work ?? {};
  const days = asCount(attendance.days);
  const present = asCount(attendance.present);
  const absent = asCount(attendance.absent);
  const late = asCount(attendance.late);
  const excused = asCount(attendance.excused);
  const turnedIn = asCount(work.turnedIn);
  const missing = asCount(work.missing);
  const feedback = asStringArray(p.feedback).slice(0, 3);
  const covered = new Set(asStringArray(p.covered));

  const study =
    turnedIn > 0 || missing > 0
      ? `近 30 天到期并已提交 ${turnedIn} 项${missing > 0 ? `，逾期未交 ${missing} 项` : ""}。` +
        (feedback.length > 0 ? `老师已批准的反馈：${feedback.map((entry) => `“${entry}”`).join("；")}。` : "暂无老师已批准的反馈。")
      : NO_RECORD;
  const health =
    days > 0
      ? `近 30 天出勤记录 ${days} 天，其中出勤 ${present} 天${absent > 0 ? `、缺勤 ${absent} 天` : ""}${late > 0 ? `、迟到 ${late} 次` : ""}${excused > 0 ? `、请假 ${excused} 天` : ""}。`
      : NO_RECORD;
  const evidenceFor = (dimension: string): string => {
    if (!covered.has(dimension)) return NO_RECORD;
    if (dimension === "学业水平") return study;
    if (dimension === "身心健康") return health;
    return NO_RECORD;
  };

  const workLine =
    turnedIn > 0
      ? `近 30 天到期并已提交 ${turnedIn} 项${missing > 0 ? `，另有 ${missing} 项逾期未交` : ""}`
      : "平台上还没有提交作业的记录";
  const attendanceLine =
    days > 0
      ? `出勤记录 ${days} 天，其中出勤 ${present} 天${absent > 0 ? `、缺勤 ${absent} 天` : ""}${late > 0 ? `、迟到 ${late} 次` : ""}${excused > 0 ? `、请假 ${excused} 天` : ""}`
      : "暂无出勤记录";
  // The approved feedback is quoted inside the 学业水平 evidence, and only where the record holds
  // work to put it beside: the comment mentions it only when it is actually shown.
  const feedbackShown = covered.has("学业水平") && (turnedIn > 0 || missing > 0) && feedback.length > 0;

  return {
    comment: `${name}同学在平台上的学习记录显示：${workLine}；${attendanceLine}。${feedbackShown ? "老师已批准的反馈见下方各维度的记录。" : ""}平台记录只反映出勤和作业情况，其他方面的表现请老师结合日常观察补充。`,
    dimensions: DIMENSIONS.map((dimension) => ({ dimension, evidence: evidenceFor(dimension) })),
    suggestion:
      missing > 0
        ? `建议${name}同学遇到学习困难时主动和老师说明，一起商量完成作业的办法。`
        : turnedIn > 0
          ? `建议${name}同学继续保持完成并提交作业。`
          : `建议${name}同学按老师的要求完成并提交作业。`,
    checkNote: note(
      "评语只描述平台记录中的出勤、作业和老师已批准的反馈，不含成绩、排名或与同学的比较；请老师补充平台没有记录的思想品德、艺术素养和劳动与社会实践等内容。",
      "作业数统计的是到期日在近 30 天内和未来 30 天内的作业，平台没有记录是否按时提交。",
      feedbackShown ? "引用的是老师已批准的反馈原文。" : "",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const holisticComment = defineTool("holistic_comment", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学班主任起草一名学生的学期“综合素质评价评语”。用简体中文，语气客观、温和。dimensions 固定列出五个维度：思想品德、学业水平、身心健康、艺术素养、劳动与社会实践；只有输入 covered 中列出的维度可以写 evidence，evidence 只陈述输入给出的出勤、作业和老师已批准的反馈等事实，引用反馈时照录原文，其余维度必须写“暂无记录”，不得推测或编造。comment 用一段话概括记录中能看到的情况；suggestion 写一条具体、可行的建议。不得写成绩、分数、排名、等级或与同学的比较，不得给学生贴标签，不得推测原因，不得引用任何政策文件的条目编号；checkNote 提醒教师补充平台没有记录的维度，并说明这是 AI 草稿。",
  demo,
  sample: {
    studentFirstName: "Maya",
    stage: "小学",
    gradeLevel: 5,
    attendance: { days: 20, present: 18, absent: 0, late: 1, excused: 1 },
    work: { turnedIn: 12, missing: 1 },
    feedback: ["能按要求写出每一步计算过程。", "读题时可以把关键信息圈出来。"],
    covered: ["学业水平", "身心健康"],
    notes: "",
  },
});
