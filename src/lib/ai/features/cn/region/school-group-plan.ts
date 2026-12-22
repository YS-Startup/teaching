import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 集团化办学帮扶: the plan a lead school and its member schools agree on —
 * what they aim at, who does what and when, what is shared, and how the
 * group judges whether it worked. `owner` is one of the three bodies the
 * group works through — 牵头校, 成员校, 教研组长 — and never a person's name.
 */

const SHAPE = record({
  title: s(),
  /** 目标 */
  goals: list(),
  /** 措施: each measure with the body that owns it, when it runs and what it should show. */
  measures: list(record({ measure: s(), owner: s(), timing: s(), expected: s() })),
  /** 共享内容 */
  sharing: list(),
  /** 评估方式 */
  assessment: s(),
  checkNote: s(),
});

export type SchoolGroupPlanDraft = Infer<typeof SHAPE>;

export interface SchoolGroupPlanInput {
  /** The school the leader belongs to; the lead school of the group. */
  schoolName: string;
  /** The group's schools, stages and subjects, and what the leader wants to improve. */
  notes: string;
}

const GOALS: string[] = [
  "统一集团内各校的教学常规和备课要求，发挥牵头校的示范作用。",
  "通过联合教研、师徒结对和课堂开放，提升成员校教师的专业能力。",
  "共享优质课程资源，缩小校际差距，让每个学生都能受益。",
  "建立集团内质量监测和反馈机制，形成可持续的帮扶机制。",
];

const MEASURES: { measure: string; owner: string; timing: string; expected: string }[] = [
  {
    measure: "联合教研：围绕同一单元开展教学设计和作业设计研讨，形成集团共享的成果。",
    owner: "教研组长",
    timing: "每月一次，学期初排定计划",
    expected: "形成可用的教学设计和作业设计，成员校教师能独立使用。",
  },
  {
    measure: "师徒结对：牵头校骨干教师与成员校青年教师结对，定期听课、评课和磨课。",
    owner: "牵头校",
    timing: "每学期 8 次以上",
    expected: "青年教师能独立完成单元教学设计，课堂组织能力有所提升。",
  },
  {
    measure: "课堂开放与跟岗：成员校教师到牵头校跟岗，牵头校教师到成员校送教。",
    owner: "牵头校",
    timing: "每学期各一次",
    expected: "带回可用的教学方法和班级管理经验，并在本校落地。",
  },
  {
    measure: "作业与命题共享：统一作业设计、单元测试和命题规范。",
    owner: "教研组长",
    timing: "每单元一次",
    expected: "成员校作业质量和命题水平提高，作业时长符合规定。",
  },
  {
    measure: "学情诊断与帮扶：统一学情分析口径，针对薄弱学科制定帮扶方案。",
    owner: "成员校",
    timing: "每学期两次",
    expected: "薄弱学科的教学改进有明确抓手，改进效果可跟踪。",
  },
  {
    measure: "管理与制度共建：统一教学常规、听评课制度和教师培训计划。",
    owner: "牵头校",
    timing: "学期初制定，学期末修订",
    expected: "集团内学校运行有共同标准，衔接更顺畅。",
  },
];

const SHARING: string[] = [
  "共享教学设计、课件和作业设计资源库，按学科和单元归档。",
  "共享命题和评价工具，统一评分口径。",
  "共享教师培训课程和讲座资源。",
  "共享班级管理和德育工作经验，如班主任工作手册。",
  "共享平台使用经验和数据口径；不共享学生个人信息。",
];

function demo(p: SchoolGroupPlanInput): SchoolGroupPlanDraft {
  const schoolName = asString(p.schoolName, "牵头校").trim() || "牵头校";
  const notes = asString(p.notes).trim();

  return {
    title: `${schoolName}牵头集团化办学帮扶计划`,
    goals: GOALS,
    measures: MEASURES,
    sharing: SHARING,
    assessment:
      "学期末由牵头校组织集团评估：一看成员校教师参与教研和培训的次数，二看成员校课堂教学和作业质量的改进，三看学生对教学变化的反馈，四看集团内资源使用的广度。评估以改进为目的，不对学校和教师排名；结果用于调整下一学期的帮扶重点。",
    checkNote: note(
      "请结合集团内各校的规模、学段、学科和师资情况调整目标与措施；措施中的次数和时间为建议值，以集团章程和年度计划为准。",
      "责任主体只写牵头校、成员校和教研组长，如需落实到人，请在定稿时另行填写。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnSchoolGroupPlan = defineCnFeature("cn_school_group_plan", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学学校管理者起草一份集团化办学帮扶计划，集团情况由输入给出。用简体中文，语言简洁、可执行。goals 写三到四条集团目标；measures 写四到六条具体措施，每条写明做法（measure）、责任主体（owner）、时间安排（timing）和预期效果（expected），owner 只写牵头校、成员校或教研组长，不得写教师或学生的姓名；sharing 写集团内共享的内容；assessment 用一段话说明如何评估帮扶效果，明确不对学校和教师排名。不得引用政策文件的条文编号，不得编造数据；checkNote 提醒结合各校实际调整，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    notes: "集团由三所学校组成：牵头校为九年一贯制学校，另有两所成员校，教师以青年教师为主，数学和英语学科较弱。",
  },
});
