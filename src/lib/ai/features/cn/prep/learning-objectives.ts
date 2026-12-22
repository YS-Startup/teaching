import { asStringArray, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { aboutTopic, generalTaskChain, prepFacts, prepNote } from "./topics";

/**
 * 学习目标与评价标准: objectives that name a competency, the criteria that
 * show it and how to check it. The subject's core competencies are worked
 * out by rule and sent with the request; the offline answer takes them in
 * order and never writes one of its own.
 */

const SHAPE = record({
  /** Each objective, the competency it shows, the criteria that show it and how to check it. */
  objectives: list(record({ objective: s(), competency: s(), criteria: s(), method: s() })),
  checkNote: s(),
});

export type LearningObjectivesDraft = Infer<typeof SHAPE>;

export interface LearningObjectivesInput {
  topic: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  stage: string;
  /** The subject's core competencies, worked out by rule. Empty when the subject is not in the table. */
  competencies: string[];
  notes: string;
}

function demo(p: LearningObjectivesInput): LearningObjectivesDraft {
  const facts = prepFacts(p);
  const { topic, entry } = facts;
  const given = asStringArray(p.competencies)
    .map((name) => name.trim())
    .filter(Boolean);
  const points = entry ? aboutTopic(topic, entry.keyPoints, (point) => point) : [`${topic}的基本概念`, `${topic}的基本方法`, `${topic}的运用`];
  const chain = entry?.taskChain ?? generalTaskChain(topic);
  const count = given.length >= 4 ? 4 : 3;
  // The offline provider cannot judge which competency fits best: it takes the list in order, and cycles when the list is short.
  const pick = (index: number) => (given.length === 0 ? "—" : given[index % given.length]);

  const objectives = [
    {
      objective: `能说出${points[0]}，并举出例子。`,
      competency: pick(0),
      criteria: `能用自己的话准确说出${points[0]}，举出的例子符合要求。`,
      method: "课堂提问和当堂练习",
    },
    {
      objective: `能运用${points[1] ?? points[0]}解决实际问题，并说明理由。`,
      competency: pick(1),
      criteria: `在新的情境中能正确运用${points[1] ?? points[0]}，过程完整、理由清楚。`,
      method: "当堂练习和同桌互查",
    },
    {
      objective: `能对“${topic}”相关的说法提出问题或作出判断。`,
      competency: pick(2),
      criteria: "能提出一个有依据的问题或判断，不只是重复结论。",
      method: "小组讨论和口头表达",
    },
  ];
  if (count === 4) {
    objectives.push({
      objective: `能与同伴合作完成任务：${chain[2].task}。`,
      competency: pick(3),
      criteria: `能完成“${chain[2].product}”，并在展示时说清思路。`,
      method: "作品评价和展示",
    });
  }

  return {
    objectives,
    checkNote: note(
      "请核对每条目标是否与本课教学内容一致；评价标准要能被观察到，不写“理解”“掌握”这类无法直接检验的词。",
      given.length === 0 ? "输入中没有该学科的核心素养，草案的素养一栏填“—”，请对照课标补充。" : "",
      given.length > 0 && given.length < count ? "离线提供方无法判断哪条核心素养最贴合，只按顺序取用输入给出的核心素养。" : "",
      prepNote(facts, ""),
    ),
  };
}

export const cnLearningObjectives = defineCnFeature("cn_learning_objectives", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草学习目标与评价标准，主题由输入给出。用简体中文。objectives 写三到四条目标：objective 写学生要能做到什么，competency 只能填写输入给出的核心素养之一（输入的 competencies 为空时填“—”），不要写出输入中没有的素养名称，criteria 写能观察到的评价标准，method 写怎样检查。不得引用或编造课标原文和条目编号；不得写任何学生的姓名；checkNote 提醒教师核对目标、素养和评价标准，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "光的反射",
    subject: "Science",
    subjectZh: "科学",
    gradeLevel: 8,
    stage: "初中",
    competencies: ["科学观念", "科学思维", "科学探究", "科学态度与责任"],
    notes: "学生常把入射角画成入射光线与镜面的夹角。",
  },
});
