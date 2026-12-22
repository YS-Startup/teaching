import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 备考期家庭支持: how a family can carry a child through exam season. It is
 * shown to the family at once, labelled as written by AI and not a teacher's
 * report. The signs to act on are signs, not a diagnosis.
 */

const SHAPE = record({
  title: s(),
  /** 具体支持 */
  support: list(),
  /** 稳定情绪 */
  calm: list(),
  /** 作息安排 */
  routine: list(),
  avoid: list(),
  /** 需要重视的信号 */
  signs: list(),
  checkNote: s(),
});

export type ExamFamilySupportDraft = Infer<typeof SHAPE>;

export interface ExamFamilySupportInput {
  childFirstName: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中. */
  stage: string;
  notes: string;
}

function demo(p: ExamFamilySupportInput): ExamFamilySupportDraft {
  const name = asString(p.childFirstName, "孩子").trim() || "孩子";
  const stage = asString(p.stage, "小学").trim() || "小学";
  const notes = asString(p.notes).trim();

  return {
    title: `${name}备考期的家庭支持`,
    support: [
      "帮孩子把复习任务拆成每天的小块，一起定一个可以完成的时间表。",
      "保证孩子的睡眠和三餐，不因为考试减少运动和休息。",
      "孩子需要时，帮忙整理资料、打印或提醒时间；复习什么由孩子自己安排。",
      stage === "高中"
        ? "高中阶段复习的节奏由孩子自己把握，家长可以多问一句“需要我做什么”。"
        : "每天问一句“今天复习了什么”，只听不评价，不追问分数。",
    ],
    calm: [
      "家长先稳住自己的情绪，孩子对考试的态度很大程度上来自家里。",
      "少问“复习得怎么样了”，多问“今天累不累”。",
      "考试当天不追问结果，先让孩子放松下来。",
    ],
    routine: [
      "保持平时的作息，不在考前突然熬夜或加量。",
      "考试当天提前准备好文具和证件，前一晚和孩子一起检查一遍。",
      "考试期间饮食清淡，不吃平时不常吃的东西。",
    ],
    avoid: [
      "不说“这次一定要考好”“考不好就完了”。",
      "不在孩子复习时反复进出房间、不断送东西或提醒。",
      "不把成绩和奖励、惩罚或零花钱挂钩。",
      "不在亲友面前谈论孩子的成绩。",
    ],
    signs: [
      "连续几天睡不好，或者食欲明显下降。",
      "情绪持续低落，或者一提到考试就哭、发火。",
      "说出“没用”“不想考了”这类话。",
      "出现持续的身体不适。",
      "如果出现以上情况，请及时与班主任或学校的心理老师联系，必要时寻求专业帮助。",
    ],
    checkNote: note(
      "以上内容由 AI 生成，不是教师的报告；以上是一般性的建议，不是对孩子的评价。如果孩子出现持续的情绪或身体不适，请寻求专业帮助。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnExamFamilySupport = defineCnFeature("cn_exam_family_support", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学生的家长起草一份备考期的家庭支持建议。用简体中文，语气温暖、具体。title 写建议的名称；support 写四条具体的支持做法；calm 写三条帮助孩子稳定情绪的做法；routine 写三条作息和考试当天的安排；avoid 写四条应避免的做法；signs 写四到五条需要重视的信号，并在最后一条说明出现这些情况时及时与班主任或学校的心理老师联系，必要时寻求专业帮助。不得诊断孩子，不得评价孩子，不得把成绩和奖励挂钩；checkNote 说明这是 AI 生成而非教师的报告，并说明这是 AI 草稿。",
  demo,
  sample: {
    childFirstName: "Maya",
    gradeLevel: 5,
    stage: "小学",
    notes: "",
  },
});
