import { DRAFT_NOTE, asString, defineTool, list, note, record, s, type Infer } from "../tool";

/**
 * 随迁子女与留守儿童专项: the report a school writes about migrant
 * children and children left behind. The platform holds nothing about which
 * students are either, so the draft is a frame to be filled from the
 * school's own records: the input says so, `limits` says so again, and
 * nothing in the draft infers a child's status from attendance, marks or
 * behaviour.
 */

const SHAPE = record({
  title: s(),
  /** 概述 */
  summary: s(),
  /** 基本情况 */
  situation: list(),
  /** 措施 */
  measures: list(),
  /** 建议 */
  advice: list(),
  /** 数据局限 */
  limits: s(),
  checkNote: s(),
});

export type MobileStudentsReportDraft = Infer<typeof SHAPE>;

export interface MobileStudentsReportInput {
  schoolName: string;
  /** What the platform holds about migrant or left-behind status, in the service's own words. */
  platformNote: string;
  /** What the leader knows from the school's own records and home visits. */
  notes: string;
}

const SITUATION: string[] = [
  "随迁子女情况：全校随迁子女 ______ 人，年级分布 ______（请依据学校学籍记录填写）。",
  "留守儿童情况：全校留守儿童 ______ 人，由祖辈或其他亲属照护的 ______ 人（请依据家访记录填写）。",
  "入学与转学：随迁子女入学、转学手续的办理情况 ______。",
  "监护与照护：监护人不在身边的学生的照护安排和联系方式 ______。",
  "学习与生活：学业、行为和情绪方面需要关注的情况 ______（写事实，不写标签）。",
  "家校联系：与监护人沟通的频次和方式 ______。",
];

const MEASURES: string[] = [
  "建立随迁子女和留守儿童台账，由班主任和德育处共同维护，每学期更新一次。",
  "入学保障：随迁子女入学手续一次办结，不因户籍设置额外条件。",
  "结对关爱：安排教师与留守儿童结对，每月谈心一次，每学期家访一次。",
  "课后服务：优先安排课后服务和校内托管，解决接送和照护困难。",
  "心理支持：班主任和心理教师关注情绪变化，需要时转介专业机构。",
  "家校沟通：与实际监护人保持联系，重要事项同时告知父母。",
  "部门联动：与民政、妇联、街道等部门对接，为困境家庭争取支持。",
];

const ADVICE: string[] = [
  "报告中的数字须由学校依据学籍和家访记录核对后填写，不得估算。",
  "不根据出勤、成绩或行为表现推断学生是否为随迁子女或留守儿童。",
  "不在公开场合或班级群点名，不给学生贴标签。",
  "涉及家庭情况的信息注意保密，对外报送前由校长审核。",
  "每学期复看措施落实情况，形成下一学期的改进计划。",
];

const NO_PLATFORM_DATA = "平台不保存学生是否为随迁子女或留守儿童的信息，也没有可以推断这一身份的数据。";

function demo(p: MobileStudentsReportInput): MobileStudentsReportDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const platformNote = asString(p.platformNote, NO_PLATFORM_DATA).trim() || NO_PLATFORM_DATA;
  const notes = asString(p.notes).trim();

  return {
    title: `${schoolName}随迁子女与留守儿童专项报告`,
    summary: `${schoolName}本报告的框架依据学校自己的学籍记录和家访记录起草。${platformNote}报告中的各项人数和具体情况须由学校核对后填写。`,
    situation: SITUATION,
    measures: MEASURES,
    advice: ADVICE,
    limits: `${platformNote}本报告没有使用出勤、成绩或行为记录推断任何学生的身份。报告中的人数、年级分布和家庭情况须由学校依据自己的学籍和家访记录填写。`,
    checkNote: note(
      "本报告为 AI 草稿，框架是固定模板，没有使用您填写的情况说明；人数和具体情况须由学校依据学籍和家访记录核对后填写。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const mobileStudentsReport = defineTool("mobile_students_report", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学学校管理者起草一份随迁子女与留守儿童专项报告，情况由输入给出。用简体中文，语言平实。summary 用一段话概述；situation 列出需要填写的基本情况，留出空格由学校依据自己的记录填写；measures 写七条左右学校采取的措施；advice 写四到五条建议，包括数字须核对、不推断学生身份、不贴标签；limits 写明输入给出的 platformNote，即平台没有学生是否为随迁子女或留守儿童的信息，并说明不得从出勤、成绩或行为推断。不得出现任何学生的姓名，不得写出任何学生的家庭情况。checkNote 说明人数须由学校核对，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    platformNote: NO_PLATFORM_DATA,
    notes: "学校本学期有随迁子女 12 人、留守儿童 9 人；课后服务报名已满，部分学生由祖辈接送。",
  },
});
