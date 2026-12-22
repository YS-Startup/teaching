import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 监护人责任清单: what a guardian is expected to do under the Family
 * Education Promotion Law. It is shown to the family at once, labelled as
 * written by AI and not a teacher's report. Each duty names the law in words
 * and never by article; the check note says the law's own text governs.
 */

const SHAPE = record({
  title: s(),
  /** 监护人责任: each duty, what it looks like at home, and the law it rests on. */
  duties: list(record({ duty: s(), practice: s(), basis: s() })),
  misconceptions: list(),
  resources: list(),
  checkNote: s(),
});

export type FamilyEduDutiesDraft = Infer<typeof SHAPE>;

export interface FamilyEduDutiesInput {
  childFirstName: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中. */
  stage: string;
  notes: string;
}

const DUTIES = [
  {
    duty: "承担家庭教育的主体责任",
    practice: "父母或者其他监护人应当承担家庭教育的主体责任。可以把家庭的教育安排写下来，全家一起遵守。",
    basis: "《家庭教育促进法》规定父母或者其他监护人应当承担家庭教育的主体责任。",
  },
  {
    duty: "培养良好的习惯",
    practice: "在日常生活中培养孩子的学习、生活和行为习惯，比如固定的作息、自己的事情自己做。",
    basis: "《家庭教育促进法》要求父母或者其他监护人培养孩子良好的学习、生活和行为习惯。",
  },
  {
    duty: "合理安排时间",
    practice: "合理安排孩子学习、休息、娱乐和体育锻炼的时间，不额外加重孩子的学习负担。",
    basis: "《家庭教育促进法》要求父母或者其他监护人合理安排孩子学习、休息、娱乐和体育锻炼的时间。",
  },
  {
    duty: "关注身心健康",
    practice: "保证孩子的睡眠、运动和户外活动，关注孩子的情绪变化，有需要时及时寻求帮助。",
    basis: "《家庭教育促进法》要求父母或者其他监护人关注孩子的身心健康。",
  },
  {
    duty: "尊重孩子的人格",
    practice: "不因性别、身体状况、智力等歧视孩子，不实施家庭暴力，不用侮辱、咒骂的方式教育孩子。",
    basis: "《家庭教育促进法》要求父母或者其他监护人尊重孩子的人格，不得实施家庭暴力。",
  },
  {
    duty: "配合学校教育",
    practice: "与学校保持联系，了解孩子在校的情况，参加学校组织的家庭教育活动，配合学校的教育安排。",
    basis: "《家庭教育促进法》要求家庭与学校密切配合，共同做好孩子的教育。",
  },
];

const MISCONCEPTIONS = [
  "孩子上学以后，教育就是学校的事。",
  "只要给孩子吃饱穿暖，就算尽到了责任。",
  "孩子不听话，打一顿就好了。",
  "家里大人说了算，孩子不需要被征求意见。",
];

const RESOURCES = [
  "学校的家长学校和家庭教育讲座。",
  "班主任和任课教师：孩子在校的情况可以向他们了解。",
  "社区的家庭教育指导站和儿童活动场所。",
  "教育部门发布的家庭教育指导手册和正规科普读物。",
];

function demo(p: FamilyEduDutiesInput): FamilyEduDutiesDraft {
  const name = asString(p.childFirstName, "孩子").trim() || "孩子";
  const notes = asString(p.notes).trim();

  return {
    title: `监护人责任清单（${name}同学）`,
    duties: DUTIES,
    misconceptions: MISCONCEPTIONS,
    resources: RESOURCES,
    checkNote: note(
      "以上内容由 AI 生成，不是教师的报告；本清单是一般性的梳理，不构成法律意见，具体责任以《家庭教育促进法》原文和学校的要求为准。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnFamilyEduDuties = defineCnFeature("cn_family_edu_duties", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学生的家长起草一份监护人责任清单。用简体中文，语气平实、尊重。title 写清单的名称；duties 写五到六条监护人的责任，每条给出责任、在家里可以怎么做和依据，basis 只能用文字写出《家庭教育促进法》的名称并概括它对家庭的要求，不得引用条款编号，也不得编造原文；misconceptions 写三到四条常见误区；resources 写三到四条可以求助或学习的渠道。不得指责家长，不得引用条款编号；checkNote 说明本清单不构成法律意见、以法律原文为准，并说明这是 AI 生成而非教师的报告。",
  demo,
  sample: {
    childFirstName: "Maya",
    gradeLevel: 5,
    stage: "小学",
    notes: "",
  },
});
