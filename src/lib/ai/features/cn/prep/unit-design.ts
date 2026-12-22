import { defineCnFeature, list, record, s, type Infer } from "../shared";
import { generalTaskChain, prepFacts, prepNote } from "./topics";

/**
 * 大单元整体设计: the plan for a whole unit on a theme. The offline answer
 * turns the topic into four lessons, each with its own task and assessment,
 * and a unit assessment. The teacher decides which plan is taught.
 */

const SHAPE = record({
  title: s(),
  theme: s(),
  goals: list(),
  coreTask: s(),
  /** One lesson (课时) each: its title, what the class does and how it is checked. */
  lessons: list(record({ period: s(), title: s(), task: s(), assessment: s() })),
  unitAssessment: s(),
  resources: list(),
  checkNote: s(),
});

export type UnitDesignDraft = Infer<typeof SHAPE>;

export interface UnitDesignInput {
  /** The unit's theme. */
  topic: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  stage: string;
  competencies: string[];
  notes: string;
}

function demo(p: UnitDesignInput): UnitDesignDraft {
  const facts = prepFacts(p);
  const { topic, entry, subjectZh } = facts;
  const titles = entry?.lessonTitles ?? [`${topic}的初步认识`, `${topic}的重点突破`, `${topic}的运用`, `${topic}的整理与拓展`];
  const chain = entry?.taskChain ?? generalTaskChain(topic);
  const first = entry?.difficulties[0];

  return {
    title: `${topic}单元整体设计`,
    theme: entry
      ? `围绕“${topic}”，${entry.about}；把${titles.join("、")}连成一条主线，让学生在真实情境中学习和运用。`
      : `围绕“${topic}”，从初步认识到重点突破，再到运用和整理，把相关内容连成一条主线。`,
    goals: [
      `能说出${titles[0]}，并举出例子。`,
      `能完成${titles[1]}，并说明理由。`,
      `能运用${titles[2]}解决实际问题。`,
      `能对“${topic}”的相关内容进行整理，并提出自己的问题。`,
    ],
    coreTask: entry
      ? `以“${entry.situation}”为情境，完成任务：${chain[2].task}，形成“${chain[2].product}”。`
      : `以学生熟悉的生活情境为背景，完成一个需要综合运用“${topic}”的任务，并形成一份作品。`,
    lessons: [
      {
        period: "第1课时",
        title: titles[0],
        task: entry
          ? `结合“${entry.situation}”，组织学生观察、举例，初步认识${titles[0]}。`
          : `从学生熟悉的生活情境引入，组织学生观察和举例，初步认识${titles[0]}。`,
        assessment: `能用自己的话说出${titles[0]}，并举出一个正确的例子。`,
      },
      {
        period: "第2课时",
        title: titles[1],
        task: first
          ? `围绕‘${first.difficulty}’开展活动：${first.activity}。`
          : `围绕“${topic}”的重点开展讲解和练习，结合直观演示突破难点。`,
        assessment: entry
          ? `当堂练习中能独立完成基础题；教师巡视记录典型错误，如“${entry.errors[0]}”。`
          : "当堂练习中能独立完成基础题，教师巡视记录典型错误。",
      },
      {
        period: "第3课时",
        title: titles[2],
        task: `完成任务：${chain[1].task}，在练习中纠正典型错误。`,
        assessment: `以“${chain[1].product}”为依据，评价学生能否把所学用到新的情境中。`,
      },
      {
        period: "第4课时",
        title: titles[3],
        task: `围绕核心任务开展综合活动：${chain[2].task}。`,
        assessment: `按单元评价标准展示和互评“${chain[2].product}”，教师汇总。`,
      },
    ],
    unitAssessment: `课堂观察、当堂练习和作品评价相结合：每课时有当堂反馈，单元结束以“${chain[2].product}”和一份单元练习为主要依据，重点看学生能否把所学用到新的情境中。`,
    resources: [`${subjectZh}教材和配套练习`, ...(entry?.scaffolds ?? ["与主题相关的实物或图片"]), "多媒体课件和实物投影"],
    checkNote: prepNote(facts, "请对照教材和本班教学计划核对：课时安排、重点内容和评价方式是否与实际一致。"),
  };
}

export const cnUnitDesign = defineCnFeature("cn_unit_design", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份大单元整体设计，单元主题由输入给出。用简体中文。title 写单元名称，theme 用一两句话说明这个单元的主线，goals 写三到四条单元目标，coreTask 写一个贯穿单元的核心任务。lessons 写三到五个课时，每个课时的 period 写“第几课时”，title 写课时主题，task 写这一课时的主要任务，assessment 写这一课时怎样检查。unitAssessment 写单元评价方式，resources 写所需资源。不得引用或编造课标原文和条目编号；不得写任何学生的姓名；checkNote 提醒教师对照教材和教学计划核对，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "分数的初步认识",
    subject: "Math",
    subjectZh: "数学",
    gradeLevel: 3,
    stage: "小学",
    competencies: ["数感", "量感", "符号意识", "运算能力", "几何直观"],
    notes: "学生在分蛋糕时习惯说“半个”，还没有平均分的意识。",
  },
});
