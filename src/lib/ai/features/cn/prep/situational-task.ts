import { defineCnFeature, list, record, s, type Infer } from "../shared";
import { generalTaskChain, prepFacts, prepNote } from "./topics";

/**
 * 情境与驱动任务: the real-life situations a topic can be opened with, the
 * questions that drive the work, a chain of tasks with the product of each
 * and the scaffolds that keep a group moving. The teacher decides which
 * situation is used.
 */

const SHAPE = record({
  situations: list(),
  drivingQuestions: list(),
  /** Each task and what it produces. */
  taskChain: list(record({ task: s(), product: s() })),
  scaffolds: list(),
  checkNote: s(),
});

export type SituationalTaskDraft = Infer<typeof SHAPE>;

export interface SituationalTaskInput {
  topic: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  stage: string;
  competencies: string[];
  notes: string;
}

function demo(p: SituationalTaskInput): SituationalTaskDraft {
  const facts = prepFacts(p);
  const { topic, entry } = facts;

  return {
    situations: entry
      ? [entry.situation, `校园或家庭生活中与“${topic}”有关的一次真实经历`, `学生在学习“${topic}”时最容易出错的一个具体问题`]
      : [`学生在生活中接触“${topic}”的一次经历`, `校园活动中需要用到“${topic}”的一个场景`, `学习“${topic}”时最容易出错的一个具体问题`],
    drivingQuestions: entry
      ? [entry.drivingQuestion, `怎样用“${topic}”解决这个情境中的问题？`, "解决这个问题之前，需要先知道什么？"]
      : [`“${topic}”在生活中有什么用？`, `怎样用“${topic}”解决一个真实的问题？`, "解决这个问题之前，需要先知道什么？"],
    taskChain: entry?.taskChain ?? generalTaskChain(topic),
    scaffolds: [...(entry?.scaffolds ?? ["与主题相关的实物、图片或例子"]), "小组分工表：记录员、汇报人、计时员"],
    checkNote: prepNote(facts, "请核对情境是否贴近本班学生的生活经验；任务链的难度和所需课时是否合适。"),
  };
}

export const cnSituationalTask = defineCnFeature("cn_situational_task", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草情境与驱动任务，主题由输入给出。用简体中文。situations 写两到三个贴近学生生活的真实情境，drivingQuestions 写两到三个能驱动学生探究的问题，taskChain 写三到四个层层递进的任务：task 写任务内容，product 写学生要交出的成果。scaffolds 写教师要提供的支持，如学具、提示卡和分工表。不得引用或编造课标原文和条目编号；不得写任何学生的姓名；checkNote 提醒教师核对情境是否贴近本班学生、任务难度是否合适，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "简单电路",
    subject: "Science",
    subjectZh: "科学",
    gradeLevel: 4,
    stage: "小学",
    competencies: ["科学观念", "科学思维", "科学探究", "科学态度与责任"],
    notes: "学生连接电路时常忘记断开开关。",
  },
});
