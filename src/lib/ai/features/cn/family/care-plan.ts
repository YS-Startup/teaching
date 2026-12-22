import { DRAFT_NOTE, asCount, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 特殊家庭关爱: what the school will do for a child whose family needs
 * support. The plan names roles, never people, and neither the title nor the
 * text labels the child or the family: it says what will be done, not what
 * the family is.
 */

const SHAPE = record({
  title: s(),
  /** 关爱措施: each measure, how often it happens and which role owns it. */
  measures: list(record({ measure: s(), frequency: s(), owner: s() })),
  /** 情感支持 */
  support: list(),
  /** 可提供的帮助 */
  resources: list(),
  /** 注意事项 */
  cautions: list(),
  checkNote: s(),
});

export type CarePlanDraft = Infer<typeof SHAPE>;

export interface CarePlanInput {
  studentFirstName: string;
  gradeLevel: number;
  stage: string;
  /** Attendance over the last 30 days. */
  attendance: { days: number; present: number; absent: number; late: number; excused: number };
  /** Work set in this teacher's classes over the last 30 days. */
  work: { turnedIn: number; missing: number; dueSoon: number };
  notes: string;
}

interface Measure {
  match: RegExp;
  measure: string;
  frequency: string;
  owner: string;
}

const BASE_MEASURES: Omit<Measure, "match">[] = [
  { measure: "与孩子谈心，了解近况和需要", frequency: "每周一次", owner: "班主任" },
  { measure: "与监护人联系，交流孩子在家和在校的情况", frequency: "每月一次", owner: "班主任" },
  { measure: "与心理教师交流孩子的情况", frequency: "每学期两次", owner: "心理教师" },
];

const MEASURES: Measure[] = [
  {
    match: /务工|外出|留守|祖辈|爷爷|奶奶|隔代/,
    measure: "帮助孩子与在外工作的父母保持联系",
    frequency: "每月两次",
    owner: "班主任",
  },
  {
    match: /经济|困难|资助|低保|收入/,
    measure: "了解家庭在学习和生活的实际需要，帮助申请学校的资助项目",
    frequency: "每学期一次",
    owner: "德育处",
  },
  {
    match: /病|健康|过敏|手术|住院/,
    measure: "关注孩子的身体状况，必要时调整在校活动",
    frequency: "每月一次",
    owner: "班主任",
  },
  {
    match: /情绪|心理|低落|焦虑|压力|不愿说话/,
    measure: "安排与心理教师谈心，提供情绪支持",
    frequency: "每两周一次",
    owner: "心理教师",
  },
  {
    match: /学习|作业|跟不上|基础|听不懂/,
    measure: "安排学科教师答疑和作业辅导",
    frequency: "每周一次",
    owner: "班主任",
  },
  {
    match: /单亲|重组|离异|丧亲|变故/,
    measure: "在家庭发生变动时多关注孩子的情绪变化",
    frequency: "每月一次",
    owner: "班主任",
  },
];

const SUPPORT = [
  "让孩子知道，遇到困难时可以找班主任、心理教师或学校里的任何一位老师。",
  "在班级里正常对待孩子，不因家庭情况区别对待，也不当着同学的面谈论。",
  "多肯定孩子做得好的地方，让孩子感到自己被看见。",
  "关注孩子的情绪变化，必要时请心理教师介入。",
];

const RESOURCES = [
  "学校的资助项目和减免政策，由德育处负责说明和办理。",
  "学校的心理辅导室和心理教师。",
  "学校的课后服务和托管安排。",
  "社区和街道的儿童关爱服务、青少年活动场所。",
];

const CAUTIONS = [
  "不在班级、班级群或家长面前说明孩子的家庭情况。",
  "不给孩子或家庭贴标签，不使用带有评价性的称呼。",
  "不把家庭情况作为批评孩子或解释孩子行为的依据。",
  "记录只保存在学校规定的地方，不外传，也不用于其他用途。",
];

function demo(p: CarePlanInput): CarePlanDraft {
  const name = asString(p.studentFirstName, "孩子").trim() || "孩子";
  const notes = asString(p.notes).trim();
  const attendance = (p.attendance ?? {}) as Partial<CarePlanInput["attendance"]>;
  const work = (p.work ?? {}) as Partial<CarePlanInput["work"]>;
  const away = asCount(attendance.absent) + asCount(attendance.late);
  const missing = asCount(work.missing);
  const matched = MEASURES.filter((entry) => entry.match.test(notes)).slice(0, 3);

  const measures = [...BASE_MEASURES, ...matched].map((entry) => ({
    measure: entry.measure,
    frequency: entry.frequency,
    owner: entry.owner,
  }));
  if (away > 0) {
    measures.push({ measure: "关注出勤，缺勤或迟到后及时了解原因", frequency: "每周一次", owner: "班主任" });
  }
  if (missing > 0) {
    measures.push({ measure: "了解作业完成情况，和孩子一起找出困难", frequency: "每周一次", owner: "班主任" });
  }

  return {
    title: `${name}同学关爱支持计划`,
    measures: measures.slice(0, 8),
    support: SUPPORT,
    resources: RESOURCES,
    cautions: CAUTIONS,
    checkNote: note(
      "本计划由 AI 起草，只供教师参考；请确认措施、频次和负责的岗位符合学校实际，并核对学校能够提供哪些帮助。",
      "计划不对孩子或家庭作任何评价，也不使用标签。",
      notes
        ? matched.length > 0
          ? "离线提供方无法使用您填写的备注的具体内容，只按其中的关键词选择了措施。"
          : "离线提供方无法使用您填写的备注，没有识别出具体情形，措施是通用写法，请按实际情况调整。"
        : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnCarePlan = defineCnFeature("cn_care_plan", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份关爱支持计划，对象是输入中的一名学生。用简体中文，语气平实、尊重。title 写“关爱支持计划”，不写任何评价孩子或家庭的词；measures 写四到八条学校可以做的具体措施，每条给出措施、频次和负责的岗位，owner 只能是班主任、心理教师、德育处这样的岗位，不得写任何人的姓名；support 写三到四条给孩子的情感支持；resources 写三到四条学校或社区可以提供的帮助种类；cautions 写四条注意事项，其中必须包括不公开孩子的家庭情况、不给孩子或家庭贴标签。不得给孩子或家庭贴标签，不得把孩子的情况归因于家庭，不得引用法律法规的条款编号；checkNote 说明计划只供教师参考，并说明这是 AI 草稿。",
  demo,
  sample: {
    studentFirstName: "Maya",
    gradeLevel: 5,
    stage: "小学",
    attendance: { days: 21, present: 19, absent: 1, late: 1, excused: 1 },
    work: { turnedIn: 6, missing: 2, dueSoon: 1 },
    notes: "孩子的父母在外地工作，平时由奶奶照看。",
  },
});
