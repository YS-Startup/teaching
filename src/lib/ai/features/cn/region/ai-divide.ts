import { DRAFT_NOTE, asCount, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 数字鸿沟评估: what the school's own use of the study partner says about
 * who it reaches and who it does not, what that risks, and what the school
 * could do. The counts show how often the tool was used; they do not show
 * why, so the draft says so and `limits` names what the counts cannot tell
 * anyone — whether a student has a device at home, for one.
 */

const SHAPE = record({
  title: s(),
  /** 总体判断 */
  assessment: s(),
  /** 使用差异 */
  gaps: list(),
  /** 风险 */
  risks: list(),
  /** 建议 */
  advice: list(),
  /** 数据局限 */
  limits: s(),
  checkNote: s(),
});

export type AiDivideDraft = Infer<typeof SHAPE>;

export interface AiDivideGrade {
  grade: number;
  sessions: number;
  students: number;
  minutes: number;
}

export interface AiDivideUsage {
  sessions: number;
  students: number;
  minutes: number;
  byGrade: AiDivideGrade[];
}

export interface AiDivideConsent {
  /** Students in the school. */
  students: number;
  granted: number;
  revoked: number;
  /** Students whose guardian has not answered. */
  none: number;
}

export interface AiDivideInput {
  schoolName: string;
  /** Days the counts cover. */
  periodDays: number;
  /** Study-partner use in the school's own spaces. Counts only. */
  usage: AiDivideUsage;
  /** Guardian answers on the study partner. Counts only. */
  consent: AiDivideConsent;
  notes: string;
}

const RISKS: string[] = [
  "把使用次数的差异直接归因于家庭条件或学生意愿，可能误判；数据不能说明原因。",
  "监护人尚未回复同意的学生没有使用授权，需要逐个了解情况，不能当作学生不愿意使用。",
  "只统计学习伙伴的使用，不能反映学生在其他工具或线下资源上的学习情况。",
  "把使用次数当作评价学生或教师的指标，会带来新的不公平。",
  "设备、网络和在校时间等条件是否影响使用，需要向学生和家长了解，不能从数据推断。",
];

const ADVICE: string[] = [
  "逐年级、逐班了解使用少的原因：先问学生和教师，再决定措施。",
  "对没有使用授权的学生，由班主任逐个联系监护人，说明用途和同意方式。",
  "在校内安排固定的设备和时段，供没有条件的学生使用。",
  "对使用较少的年级，检查学习伙伴空间是否开放、内容是否与教学进度匹配。",
  "提供纸质和线下的替代学习材料，不把平台使用作为唯一的学习方式。",
  "定期复看使用数据，关注变化；不以排名方式公布，不作为评价依据。",
];

function demo(p: AiDivideInput): AiDivideDraft {
  const schoolName = asString(p.schoolName, "本校").trim() || "本校";
  const periodDays = asCount(p.periodDays) || 30;
  const usage = (p.usage ?? {}) as Partial<AiDivideUsage>;
  const consent = (p.consent ?? {}) as Partial<AiDivideConsent>;
  const sessions = asCount(usage.sessions);
  const students = asCount(usage.students);
  const minutes = asCount(usage.minutes);
  const inSchool = asCount(consent.students);
  const granted = asCount(consent.granted);
  const revoked = asCount(consent.revoked);
  const none = asCount(consent.none);
  const grades = (Array.isArray(usage.byGrade) ? usage.byGrade : [])
    .map((entry) => ({
      grade: asCount(entry?.grade),
      sessions: asCount(entry?.sessions),
      students: asCount(entry?.students),
      minutes: asCount(entry?.minutes),
    }))
    .filter((entry) => entry.grade > 0);
  const notes = asString(p.notes).trim();

  const gaps: string[] = [];
  if (sessions === 0) {
    gaps.push(`近 ${periodDays} 天全校没有学习伙伴使用记录。`);
  } else if (grades.length === 0) {
    gaps.push(`近 ${periodDays} 天全校共 ${sessions} 次、${students} 人、${minutes} 分钟，平台没有按年级的明细。`);
  } else {
    for (const entry of grades) gaps.push(`${entry.grade} 年级：${entry.sessions} 次、${entry.students} 人、${entry.minutes} 分钟。`);
    if (grades.length === 1) {
      gaps.push(`近 ${periodDays} 天只有 ${grades[0].grade} 年级有使用记录，其他年级没有记录。`);
    } else {
      const sorted = [...grades].sort((a, b) => b.sessions - a.sessions);
      const most = sorted[0];
      const least = sorted[sorted.length - 1];
      gaps.push(
        `使用次数最多的是 ${most.grade} 年级（${most.sessions} 次），最少的是 ${least.grade} 年级（${least.sessions} 次）；差异的原因需要逐项了解。`,
      );
    }
  }
  if (inSchool > students) gaps.push(`${inSchool - students} 名学生近 ${periodDays} 天没有使用记录。`);
  if (none > 0) gaps.push(`${none} 名学生的监护人尚未回复同意，这些学生目前没有学习伙伴的使用授权。`);
  if (revoked > 0) gaps.push(`${revoked} 名学生的监护人已撤回同意。`);

  return {
    title: `${schoolName}数字鸿沟评估`,
    assessment: `近 ${periodDays} 天，全校 ${inSchool} 名学生中有 ${students} 人使用过学习伙伴，共 ${sessions} 次、${minutes} 分钟；监护人同意 ${granted} 人、撤回 ${revoked} 人、尚未回复 ${none} 人。使用情况的差异需要逐项了解，本评估不推断原因，也不评价任何学生或教师。`,
    gaps,
    risks: RISKS,
    advice: ADVICE,
    limits: `这些数据只能说明学习伙伴在近 ${periodDays} 天的使用次数、人数和时长，不能说明学生家中是否有设备或网络、家长是否知情、学生是否在校外使用过其他工具，也不能说明使用差异的原因。统计只包含有使用记录的年级，没有使用记录的年级不会出现在明细中。使用次数不代表学习效果。`,
    checkNote: note(
      "本评估只使用平台自身的使用次数和监护人同意统计，不含学生个人信息；结论须结合学校实际了解的情况，不得据此推断原因或评价学生。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnAiDivide = defineCnFeature("cn_ai_divide", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学学校管理者起草一份数字鸿沟评估，输入是平台自身的使用次数和监护人同意统计。用简体中文。assessment 用一段话概括使用情况；gaps 列出各年级的使用差异和没有使用授权的学生数；risks 写出三四条风险，并明确不得把使用差异归因于家庭条件、学生意愿或教师态度等数据不能说明的原因；advice 给出四条以上学校可以做的事；limits 写明这些数据不能说明什么，例如学生家中是否有设备或网络。不得出现任何学生的姓名，不得评价学生或教师，不得把使用次数当作学习效果。checkNote 说明结论须结合学校实际了解的情况，并说明这是 AI 草稿。",
  demo,
  sample: {
    schoolName: "Maple Grove K-8 School",
    periodDays: 30,
    usage: {
      sessions: 42,
      students: 18,
      minutes: 310,
      byGrade: [
        { grade: 5, sessions: 20, students: 8, minutes: 150 },
        { grade: 6, sessions: 14, students: 6, minutes: 110 },
        { grade: 7, sessions: 8, students: 4, minutes: 50 },
      ],
    },
    consent: { students: 40, granted: 26, revoked: 2, none: 12 },
    notes: "七年级本学期学习伙伴空间开放时间较短。",
  },
});
