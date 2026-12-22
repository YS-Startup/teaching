import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 电子产品使用约定: a family agreement on screens. It is shown to the family
 * at once, labelled as written by AI and not a teacher's report, because it
 * restates nothing beyond the child's name, grade and stage. A consequence is
 * never a punishment that shames the child.
 */

const SHAPE = record({
  title: s(),
  /** 约定条款: each clause and the reason for it. */
  clauses: list(record({ clause: s(), reason: s() })),
  tips: list(),
  /** 违反约定时怎么办 */
  consequences: list(),
  reminder: s(),
  checkNote: s(),
});

export type ScreenTimePactDraft = Infer<typeof SHAPE>;

export interface ScreenTimePactInput {
  childFirstName: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中. */
  stage: string;
  notes: string;
}

/** The minutes a day the draft suggests, by stage. The family decides. */
function suggestedMinutes(stage: string): number {
  if (stage === "初中") return 45;
  if (stage === "高中") return 60;
  return 30;
}

function demo(p: ScreenTimePactInput): ScreenTimePactDraft {
  const name = asString(p.childFirstName, "孩子").trim() || "孩子";
  const stage = asString(p.stage, "小学").trim() || "小学";
  const notes = asString(p.notes).trim();
  const minutes = suggestedMinutes(stage);

  return {
    title: `${name}家的电子产品使用约定`,
    clauses: [
      {
        clause: `每天使用电子产品的总时长建议不超过 ${minutes} 分钟，具体由全家商量后确定并写下来。`,
        reason: "有明确的时间边界，孩子更容易自己停下来，也少了每天的争执。",
      },
      {
        clause: "吃饭、做作业和睡前半小时不使用电子产品。",
        reason: "吃饭时看屏幕影响食欲和交流；睡前使用屏幕会推迟入睡。",
      },
      {
        clause: "使用前先说清楚做什么：查资料、听音乐、和同学联系，或者娱乐；不做的事也一起写下来。",
        reason: "有明确用途时，屏幕是工具；没有约定时，屏幕容易变成消磨时间。",
      },
      {
        clause: "孩子使用电子产品时，家长尽量知道孩子在做什么；家长自己也不在饭桌上刷手机。",
        reason: "约定对全家都适用，孩子更愿意遵守。",
      },
      {
        clause: "作业由孩子自己完成，查资料可以用电子产品，但不让它代写。",
        reason: "代写会让作业失去练习的意义。",
      },
    ],
    tips: [
      "把充电器放在客厅或公共区域，设备不在卧室过夜。",
      "约定写下来，贴在冰箱或书房，全家都能看到。",
      "孩子想要更多时间时，一起讨论条件，而不是临时放宽。",
      "家长自己遵守同样的约定，是最好的示范。",
    ],
    consequences: [
      "如果超过了约定的时间，先一起看看是哪一项超时，再把第二天的时间减少同样的时长。",
      "如果约定反复做不到，就一起调整约定本身，而不是先责备孩子。",
      "不使用讽刺、羞辱或拿孩子和别人比较的方式处理违反约定的情况。",
    ],
    reminder: "这份约定由全家一起商量，孩子也参与；约定的目的是让孩子学会管理时间，不是惩罚孩子。",
    checkNote: note(
      "以上内容由 AI 生成，不是教师的报告；约定的时长和时段是建议值，请和孩子商量后确定。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnScreenTimePact = defineCnFeature("cn_screen_time_pact", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学生的家长起草一份家庭电子产品使用约定。用简体中文，语气温暖、具体。title 写约定的名称；clauses 写四到五条约定，每条给出约定内容和这样约定的理由，约定由全家共同商定，不要写成单方面的禁令；tips 写四条帮助约定落实的做法；consequences 写三条违反约定时的处理办法，这些办法只能是调整时间和重新商量，不得包含任何羞辱、讽刺、责骂或拿孩子与别人比较的惩罚；reminder 用一两句话说明约定的目的是让孩子学会管理时间。不得诊断或评价孩子；checkNote 说明这是 AI 生成而非教师的报告，并说明这是 AI 草稿。",
  demo,
  sample: {
    childFirstName: "Maya",
    gradeLevel: 5,
    stage: "小学",
    notes: "",
  },
});
