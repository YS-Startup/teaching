import { asCount, defineCnFeature, int, list, record, s, type Infer } from "../shared";
import { generalTaskChain, prepFacts, prepLinks, prepNote } from "./topics";

/**
 * 跨学科主题学习: a theme carried by two other subjects beside the class's
 * own, with a core question, phased tasks, a rubric and the lessons it
 * takes. The number of periods is worked out by rule in the service from
 * the stage (2 in primary, 3 in junior secondary, 4 in senior) and sent
 * with the request, so the plan is not left to the model alone. The
 * teachers decide the topic and the tasks.
 */

const SHAPE = record({
  title: s(),
  subjects: list(),
  coreQuestion: s(),
  /** Each phase: what is done, by which subject, and what it produces. */
  tasks: list(record({ phase: s(), activity: s(), subject: s(), product: s() })),
  rubric: list(record({ dimension: s(), lookFor: s() })),
  periods: int(),
  checkNote: s(),
});

export type InterdisciplinaryDraft = Infer<typeof SHAPE>;

export interface InterdisciplinaryInput {
  /** The theme. */
  topic: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  stage: string;
  competencies: string[];
  /** How many periods the plan takes, worked out by rule from the stage. */
  periods: number;
  notes: string;
}

function demo(p: InterdisciplinaryInput): InterdisciplinaryDraft {
  const facts = prepFacts(p);
  const { topic, entry, subjectZh } = facts;
  const [first, second] = prepLinks(facts);
  const chain = entry?.taskChain ?? generalTaskChain(topic);
  const keyPoint = entry?.keyPoints[0] ?? `${topic}的基本内容`;
  const given = asCount(p.periods);
  const periods = given >= 2 && given <= 4 ? given : 2;

  return {
    title: `“${topic}”跨学科主题学习`,
    subjects: [subjectZh, first.subject, second.subject],
    coreQuestion: entry?.drivingQuestion ?? `怎样把“${topic}”和其他学科的知识结合起来，解决一个真实问题？`,
    tasks: [
      {
        phase: "确定问题",
        activity: `以“${entry?.situation ?? `一个与${topic}有关的真实问题`}”为情境，各科教师共同提出问题，明确要解决什么。`,
        subject: subjectZh,
        product: "问题清单和分工表",
      },
      {
        phase: "分科探究",
        activity: `在${subjectZh}课上学习${keyPoint}；在${first.subject}课上${first.angle}；在${second.subject}课上${second.angle}。`,
        subject: `${subjectZh}、${first.subject}、${second.subject}`,
        product: "各科的学习记录或作品",
      },
      {
        phase: "整合成果",
        activity: `小组把各科所学合在一起，完成任务：${chain[2].task}。`,
        subject: "各科",
        product: chain[2].product,
      },
      {
        phase: "展示与评价",
        activity: "各组展示成果，其他小组按评价量表提问和评价。",
        subject: "各科",
        product: "展示和评价记录",
      },
    ],
    rubric: [
      { dimension: "问题意识", lookFor: "能说清要解决的问题，并提出自己的疑问" },
      { dimension: "学科知识", lookFor: `能正确运用${subjectZh}、${first.subject}和${second.subject}的相关知识` },
      { dimension: "合作与表达", lookFor: "小组成员分工明确，展示时表达清楚、能回答提问" },
      { dimension: "成果质量", lookFor: "成果完整，能说明思路和依据" },
    ],
    periods,
    checkNote: prepNote(
      facts,
      "2022 年课程标准要求跨学科主题学习不少于各学科课时的 10%；请与各科教师共同核对主题、任务、课时和评价量表是否可行。",
    ),
  };
}

export const cnInterdisciplinary = defineCnFeature("cn_interdisciplinary", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份跨学科主题学习方案，主题由输入给出。用简体中文。title 写方案名称，subjects 写参与的三到四个学科（其中包括输入给出的学科），coreQuestion 写一个贯穿各学科的核心问题。tasks 按“确定问题、分科探究、整合成果、展示与评价”等阶段写任务：phase 写阶段，activity 写做什么，subject 写由哪个学科承担，product 写这一阶段的成果。rubric 写三到五条评价量表：dimension 写评价维度，lookFor 写具体看什么。periods 必须等于输入给出的 periods。2022 年课程标准要求跨学科主题学习不少于各学科课时的 10%，可以用文字说明，不要引用条目编号。不得引用或编造课标原文；不得写任何学生的姓名；checkNote 提醒教师与各科教师共同核对，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "校园池塘的生态",
    subject: "Science",
    subjectZh: "科学",
    gradeLevel: 5,
    stage: "小学",
    competencies: ["科学观念", "科学思维", "科学探究", "科学态度与责任"],
    periods: 2,
    notes: "学校有一块小池塘，可以带学生观察。",
  },
});
