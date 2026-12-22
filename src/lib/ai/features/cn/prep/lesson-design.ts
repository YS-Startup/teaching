import { asNumber, defineCnFeature, int, list, record, s, type Infer } from "../shared";
import { aboutTopic, generalDifficulties, generalTaskChain, prepFacts, prepNote, sentence } from "./topics";

/**
 * 课时教学设计: one lesson, timed. The length of the period is worked out by
 * rule in the service (40 minutes in primary, 45 otherwise) and sent with
 * the request; the offline answer splits it between the five stages of a
 * lesson by rule, so the minutes of the steps always add up to the period.
 */

const SHAPE = record({
  title: s(),
  goals: list(),
  keyPoints: list(),
  difficulties: list(),
  preparation: list(),
  /** 导入, 新授, 练习, 巩固, 小结: what each stage does and how long it takes. */
  steps: list(record({ stage: s(), minutes: int(), teacher: s(), students: s(), intent: s() })),
  board: s(),
  homework: s(),
  reflectionPrompts: list(),
  checkNote: s(),
});

export type LessonDesignDraft = Infer<typeof SHAPE>;

export interface LessonDesignInput {
  /** The lesson's title. */
  topic: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  stage: string;
  competencies: string[];
  /** The length of one period in minutes, worked out by rule. */
  periodMinutes: number;
  notes: string;
}

/** The stages of a lesson and the share of the period each takes. */
const STAGES = [
  { stage: "导入", share: 0.125 },
  { stage: "新授", share: 0.375 },
  { stage: "练习", share: 0.25 },
  { stage: "巩固", share: 0.175 },
  { stage: "小结", share: 0.075 },
] as const;

/** Split a period into whole minutes by rule; the teaching stage takes up whatever the rounding leaves over. */
function splitMinutes(total: number): number[] {
  const parts = STAGES.map((stage) => Math.max(1, Math.round(total * stage.share)));
  parts[1] += total - parts.reduce((sum, part) => sum + part, 0);
  return parts;
}

function demo(p: LessonDesignInput): LessonDesignDraft {
  const facts = prepFacts(p);
  const { topic, entry, subjectZh } = facts;
  const given = asNumber(p.periodMinutes, 40);
  const total = Number.isInteger(given) && given >= 20 && given <= 60 ? given : 40;
  const minutes = splitMinutes(total);
  // The bank holds the whole topic the lesson belongs to: lead with the points, the difficulty and the error that mention this lesson.
  const keyPoints = entry ? aboutTopic(topic, entry.keyPoints, (point) => point) : [`${topic}的基本概念`, `${topic}的基本方法或步骤`, `${topic}的运用条件`];
  const difficulties = entry ? aboutTopic(topic, entry.difficulties, (item) => item.difficulty) : generalDifficulties(topic);
  const error = entry ? aboutTopic(topic, entry.errors, (item) => item)[0] : "";
  const main = keyPoints[0];
  const chain = entry?.taskChain ?? generalTaskChain(topic);
  const support = (entry?.scaffolds ?? ["必要的提示和例子"])[0];

  return {
    title: topic,
    goals: [
      `能说出${main}。`,
      `能运用${keyPoints[1] ?? main}解决实际问题。`,
      `能对“${topic}”相关的说法提出自己的问题或判断。`,
    ],
    keyPoints,
    difficulties: difficulties.map((item) => item.difficulty),
    preparation: [
      `${subjectZh}教材、练习和板书设计`,
      ...(entry?.scaffolds ?? ["与主题相关的实物或图片"]),
      "课前了解学生对前置内容的掌握情况",
    ],
    steps: [
      {
        stage: "导入",
        minutes: minutes[0],
        teacher: entry
          ? `出示情境：${sentence(entry.situation)}提出问题：${entry.drivingQuestion}`
          : `从学生熟悉的生活情境引入“${topic}”，提出一个需要解决的问题。`,
        students: "观察、思考，说出自己已有的经验和想法",
        intent: "从熟悉的情境出发，唤起已有经验，明确本课要解决的问题",
      },
      {
        stage: "新授",
        minutes: minutes[1],
        teacher: `讲解并演示${main}，结合板书梳理要点。`,
        students: `跟着演示动手做一做，用自己的话说出${main}。`,
        intent: "让重点落在学生自己的操作和表达上，而不是只听不讲",
      },
      {
        stage: "练习",
        minutes: minutes[2],
        teacher: error
          ? `出示针对性练习，巡视指导，重点纠正“${error}”这类错误。`
          : "出示针对性练习，巡视指导，记录学生的典型错误。",
        students: "独立完成练习，同桌互相检查并说明理由",
        intent: "在练习中暴露并纠正典型错误",
      },
      {
        stage: "巩固",
        minutes: minutes[3],
        teacher: `布置任务：${chain[1].task}；提供${support}作为支持。`,
        students: `小组合作完成任务，形成“${chain[1].product}”并展示`,
        intent: "把所学用到新的情境中，检验是否真正理解",
      },
      {
        stage: "小结",
        minutes: minutes[4],
        teacher: "请学生说说今天学到了什么，补充并梳理板书，布置作业",
        students: "回顾、提问，完成当堂检测",
        intent: "让学生自己梳理知识，形成结构化的认识",
      },
    ],
    board: `${topic}｜${keyPoints.join("；")}${error ? `｜注意：${error}` : ""}`,
    // The Double Reduction rule for the grade, applied to what the draft may set.
    homework:
      facts.gradeLevel <= 2
        ? "一、二年级不布置书面家庭作业：本课作业改为课内巩固练习，在课上完成并当面反馈。"
        : "完成课后练习中的基础题；用一句话写下今天最难理解的地方，下节课交流。",
    reflectionPrompts: error
      ? [
          "本节课的目标是否达成？哪些学生的表现说明达成了？",
          `“${error}”这类错误是否在课上得到了纠正？`,
          "哪个环节用时最多，是否值得？",
          "下一次可以怎样调整？",
        ]
      : [
          "本节课的目标是否达成？哪些学生的表现说明达成了？",
          "学生的典型错误是什么，是否在课上得到了纠正？",
          "哪个环节用时最多，是否值得？",
          "下一次可以怎样调整？",
        ],
    checkNote: prepNote(facts, `各环节时间之和为 ${total} 分钟，与本课课时长度一致；请核对教学环节、板书、练习和作业是否适合本班。`),
  };
}

export const cnLessonDesign = defineCnFeature("cn_lesson_design", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份课时教学设计，课题由输入给出，本课课时长度为输入给出的 periodMinutes 分钟。用简体中文。goals 写三条学习目标，keyPoints 写本课的重点，difficulties 写本课的难点，preparation 写课前准备。steps 按导入、新授、练习、巩固、小结的顺序写教学环节：stage 写环节名称，minutes 必须是整数，所有环节的 minutes 相加必须等于 periodMinutes，teacher 写教师做什么，students 写学生做什么，intent 写这个环节的意图。board 写板书设计，homework 写课后作业（输入的 gradeLevel 为 1 或 2 年级时不布置书面家庭作业，改为课内巩固练习），reflectionPrompts 写课后反思的问题。不得引用或编造课标原文和条目编号；不得写任何学生的姓名；checkNote 提醒教师核对各环节时间、板书和作业，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "异分母分数加减法",
    subject: "Math",
    subjectZh: "数学",
    gradeLevel: 5,
    stage: "小学",
    competencies: ["数感", "量感", "符号意识", "运算能力", "几何直观", "推理意识"],
    periodMinutes: 40,
    notes: "学生在通分时容易直接把分子相加。",
  },
});
