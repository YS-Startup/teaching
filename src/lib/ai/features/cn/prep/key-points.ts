import { defineCnFeature, list, record, s, type Infer } from "../shared";
import { aboutTopic, generalDifficulties, prepFacts, prepNote } from "./topics";

/**
 * 重难点突破: what to teach, where the difficulty lies, how to get through
 * it and the errors to expect. The teacher decides what is taught and how.
 */

const SHAPE = record({
  keyPoints: list(),
  /** Each difficulty with the way through it and the activity that does it. */
  difficulties: list(record({ difficulty: s(), strategy: s(), activity: s() })),
  commonErrors: list(),
  checkNote: s(),
});

export type KeyPointsDraft = Infer<typeof SHAPE>;

export interface KeyPointsInput {
  topic: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  stage: string;
  competencies: string[];
  notes: string;
}

function demo(p: KeyPointsInput): KeyPointsDraft {
  const facts = prepFacts(p);
  const { topic, entry } = facts;

  return {
    // The bank holds the whole topic the lesson belongs to: lead with the points and the difficulties that mention this lesson.
    keyPoints: entry ? aboutTopic(topic, entry.keyPoints, (point) => point) : [`${topic}的基本概念`, `${topic}的基本方法或步骤`, `${topic}的运用条件`],
    difficulties: entry ? aboutTopic(topic, entry.difficulties, (item) => item.difficulty) : generalDifficulties(topic),
    commonErrors: entry?.errors ?? ["概念理解不准确，停留在字面", "步骤不完整，缺少必要的说明", "在新的情境中不会迁移运用"],
    checkNote: prepNote(facts, "请核对重点、难点和易错点是否与本课教学内容一致；突破难点的活动要结合本班实际调整。"),
  };
}

export const cnKeyPoints = defineCnFeature("cn_key_points", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份重难点突破方案，主题由输入给出。用简体中文。keyPoints 写本课的三到四条重点，difficulties 写一至三条难点：difficulty 写难点是什么，strategy 写突破的思路，activity 写具体的课堂活动。commonErrors 写学生容易出现的两到三条错误。不得引用或编造课标原文和条目编号；不得写任何学生的姓名；checkNote 提醒教师核对重点、难点和易错点，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "食物链和食物网",
    subject: "Science",
    subjectZh: "科学",
    gradeLevel: 5,
    stage: "小学",
    competencies: ["科学观念", "科学思维", "科学探究", "科学态度与责任"],
    notes: "学生常把箭头画反。",
  },
});
