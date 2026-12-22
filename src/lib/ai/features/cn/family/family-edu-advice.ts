import { DRAFT_NOTE, asCount, asString, asStringArray, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 家庭教育指导: advice for one family, drafted for the teacher to decide
 * whether to send. Each piece of advice names a law or a guideline in words,
 * never by article, and the check note says to check the wording against the
 * current text.
 */

const SHAPE = record({
  title: s(),
  /** 指导建议: each aspect, what to do at home, and the law or guideline it rests on. */
  advice: list(record({ aspect: s(), practice: s(), basis: s() })),
  /** 常见误区 */
  misconceptions: list(),
  /** 家庭活动 */
  activities: list(),
  checkNote: s(),
});

export type FamilyEduAdviceDraft = Infer<typeof SHAPE>;

export interface FamilyEduAdviceInput {
  studentFirstName: string;
  gradeLevel: number;
  stage: string;
  /** Work set in this teacher's classes over the last 30 days. */
  work: { turnedIn: number; missing: number; dueSoon: number };
  /** Up to three approved feedback comments the teacher has already released. */
  feedback: string[];
  notes: string;
}

interface Aspect {
  match: RegExp;
  aspect: string;
  practice: string;
  basis: string;
}

const ASPECTS: Aspect[] = [
  {
    match: /作业|拖拉|磨蹭|不交|没写/,
    aspect: "作业与学习习惯",
    practice: "和孩子一起定一个固定的作业时间和结束时间；孩子遇到困难时先问“你是怎么想的”，不直接给答案。",
    basis: "《家庭教育促进法》要求父母或者其他监护人培养孩子良好的学习习惯。",
  },
  {
    match: /手机|电子产品|游戏|网络|平板|屏幕/,
    aspect: "电子产品的使用",
    practice: "全家一起约定使用的时间、内容和放置的地方；约定对家长同样适用。",
    basis: "《未成年人保护法》对网络保护、防止未成年人沉迷提出了要求。",
  },
  {
    match: /睡眠|睡觉|熬夜|作息/,
    aspect: "睡眠与作息",
    practice: "固定睡觉和起床的时间，睡前半小时不看屏幕；作业没写完也按时休息，第二天再和老师说明。",
    basis: "《家庭教育促进法》要求父母或者其他监护人合理安排孩子学习、休息和娱乐的时间。",
  },
  {
    match: /情绪|焦虑|低落|压力|心理|哭/,
    aspect: "情绪与心理健康",
    practice: "先听孩子说完，再谈想法；情绪持续不好时，可以联系班主任或学校的心理教师。",
    basis: "《未成年人保护法》要求家庭和学校关注未成年人的心理健康。",
  },
  {
    match: /阅读|看书|课外书|读书/,
    aspect: "阅读习惯",
    practice: "每天留出一段固定的阅读时间，读完后和孩子聊一聊读到的内容，不追问读了多少页。",
    basis: "《家庭教育促进法》要求父母或者其他监护人引导孩子养成良好的阅读习惯。",
  },
  {
    match: /运动|体育|体质|近视|视力|户外/,
    aspect: "运动与视力",
    practice: "每天保证一定的户外活动；读写时保持正确姿势，用眼一段时间后抬头远眺。",
    basis: "《家庭教育促进法》要求父母或者其他监护人保证孩子必要的户外活动和体育锻炼。",
  },
  {
    match: /人工智能|生成式|AI/i,
    aspect: "生成式人工智能的使用",
    practice: "和孩子一起商量可以用它做什么、不可以做什么；作业由孩子自己完成，不让工具代写。",
    basis: "《中小学生成式人工智能使用指南（2025年版）》对各学段学生的使用提出了要求。",
  },
];

const BASE_ADVICE = {
  aspect: "亲子沟通与陪伴",
  practice: "每天留出一点时间听孩子说学校里的事，先听不评价；家里的规则和孩子一起商量。",
  basis: "《家庭教育促进法》规定父母或者其他监护人应当承担家庭教育的主体责任。",
};

const MISCONCEPTIONS = [
  "教育孩子是学校的事，把孩子交给老师就行了。",
  "孩子成绩不理想，就是因为不够努力。",
  "说一次孩子不听，就要用更严厉的办法。",
  "别人家的孩子能做到，自家孩子也应该做到。",
];

const ACTIVITIES = [
  "每周一次家庭会议：全家一起定一件本周要做的事，下周回顾。",
  "一起做一件家务或做一顿饭，边做边聊。",
  "睡前留出十分钟聊天时间，只听不说教。",
];

function demo(p: FamilyEduAdviceInput): FamilyEduAdviceDraft {
  const name = asString(p.studentFirstName, "孩子").trim() || "孩子";
  const notes = asString(p.notes).trim();
  const work = (p.work ?? {}) as Partial<FamilyEduAdviceInput["work"]>;
  const missing = asCount(work.missing);
  const feedback = asStringArray(p.feedback).slice(0, 3);
  const matched = ASPECTS.filter((entry) => entry.match.test(notes)).slice(0, 3);

  const advice = [
    BASE_ADVICE,
    ...matched.map((entry) => ({ aspect: entry.aspect, practice: entry.practice, basis: entry.basis })),
  ];
  if (missing > 0 && !matched.some((entry) => entry.aspect === "作业与学习习惯")) {
    advice.push({
      aspect: "作业与学习习惯",
      practice: "最近有作业没有按时提交。先和孩子一起看看是哪一项、卡在哪里，再一起定一个固定的作业时间。",
      basis: "《家庭教育促进法》要求父母或者其他监护人培养孩子良好的学习习惯。",
    });
  }
  if (feedback.length > 0) {
    advice.push({
      aspect: "配合老师的反馈",
      practice: `老师已经给了反馈：${feedback.join("；")}。请和孩子一起看一遍，只挑一两条在家练习。`,
      basis: "《家庭教育促进法》要求父母或者其他监护人配合学校教育，共同做好孩子的教育。",
    });
  }

  return {
    title: `关于${name}同学的家庭教育指导建议`,
    advice: advice.slice(0, 6),
    misconceptions: MISCONCEPTIONS,
    activities: ACTIVITIES,
    checkNote: note(
      "本建议由 AI 起草，只供教师参考，是否发给家长由教师决定；请核对法律和指南的表述，以现行文本为准。",
      notes
        ? matched.length > 0
          ? "离线提供方无法使用您填写的备注的具体内容，只按其中的关键词选择了建议。"
          : "离线提供方无法使用您填写的备注，没有识别出具体问题，建议是通用写法，请结合孩子的情况调整。"
        : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnFamilyEduAdvice = defineCnFeature("cn_family_edu_advice", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份给家长的家庭教育指导建议，对象是输入中的一名学生。用简体中文，语气温暖、具体，不评价孩子。title 写建议的名称；advice 写三到六条建议，每条给出方面、在家里可以做的具体做法和依据，basis 只能用文字写出法律或指南的名称，例如《家庭教育促进法》《未成年人保护法》《中小学生成式人工智能使用指南（2025年版）》，不得引用条款编号，也不得编造原文；可以结合输入中孩子的作业情况和老师已批准的反馈；misconceptions 写三到四条常见误区；activities 写三条可以在家里做的活动。不得给孩子下结论、贴标签或比较孩子；checkNote 说明建议只供教师参考、是否发给家长由教师决定，并说明这是 AI 草稿。",
  demo,
  sample: {
    studentFirstName: "Maya",
    gradeLevel: 5,
    stage: "小学",
    work: { turnedIn: 6, missing: 2, dueSoon: 1 },
    feedback: ["Keep writing each step so the reasoning is easy to follow."],
    notes: "家长反映孩子在家写作业磨蹭，晚上睡得晚。",
  },
});
