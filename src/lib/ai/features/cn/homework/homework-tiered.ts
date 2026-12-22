import { DRAFT_NOTE, asNumber, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { findTopic } from "./topics";

/**
 * 分层作业设计: three sets of tasks for one topic. Every student does the
 * first set, most do the second, the third is optional. The tiers belong to
 * the work, never to a student: the draft says what each set is for and
 * leaves it to the teacher to decide who gets which, so no tier is ever used
 * as a label for a child.
 */

const SHAPE = record({
  title: s(),
  /** 基础任务: every student does these. */
  basic: list(),
  /** 提高任务: most students do these. */
  intermediate: list(),
  /** 拓展任务: optional. */
  extension: list(),
  /** How the three sets are assessed. */
  assessment: s(),
  checkNote: s(),
});

export type HomeworkTieredDraft = Infer<typeof SHAPE>;

export interface HomeworkTieredInput {
  topic: string;
  /** The class's subject as the school stores it. */
  subject: string;
  /** The subject's name in Chinese, worked out by rule. */
  subjectZh: string;
  /** 小学, 初中 or 高中, worked out by rule from the grade. */
  stage: string;
  gradeLevel: number;
  /** The subject's core competencies, worked out by rule. */
  competencies: string[];
  notes: string;
}

function demo(p: HomeworkTieredInput): HomeworkTieredDraft {
  const topic = asString(p.topic, "本课主题").trim() || "本课主题";
  const grade = Math.max(1, Math.round(asNumber(p.gradeLevel, 5)));
  const notes = asString(p.notes).trim();
  const bank = findTopic(topic);

  return {
    title: `“${topic}”分层作业`,
    basic: bank?.basic ?? [
      `完成“${topic}”的基础练习 3 道，写出每一步。`,
      `用自己的话说出“${topic}”是什么。`,
      "把课堂上的例题重做一遍，并检查过程是否写全。",
    ],
    intermediate: bank?.intermediate ?? [
      `完成“${topic}”的练习 3 道，其中至少一道要写出理由。`,
      `把“${topic}”用在一个新的情境里，并说明是怎么想的。`,
      "找出自己最容易错的一步，写出检查的方法。",
    ],
    extension: bank?.extension ?? [
      `自己编一道关于“${topic}”的题，交换给同学做，并帮同学批改。`,
      `查一查“${topic}”在生活中用在哪里，写两句话。`,
    ],
    assessment:
      bank?.assessment ??
      `基础任务看是否做对、过程是否写全；提高任务看能否说出理由；拓展任务看能否自己提出问题。三类任务都只记录完成情况。`,
    checkNote: note(
      "分层是作业的分层，不是对学生的分层：哪些任务给哪些学生由教师决定，草案里不写学生的层级。",
      grade <= 2 ? "双减规定一、二年级不布置书面家庭作业：这些任务应在校内完成，或改成口头和实践任务。" : "",
      "题目中的数据和科学、文学表述请对照教材核对。",
      bank ? "" : "离线提供方没有收录这个主题，草案是按主题名称套用的通用写法，请结合本课内容改写。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnHomeworkTiered = defineCnFeature("cn_homework_tiered", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师设计一个主题的分层作业。用简体中文。basic 是每位学生都要完成的基础任务，intermediate 是大多数学生完成的提高任务，extension 是选做的拓展任务，各写两到四条；assessment 用一两句话说明三类任务分别看什么。只能写任务，不能把层级写成对学生的评价或标签，也不要出现“基础层学生”“提高层学生”这类说法。不得引用或编造课标、文件原文和条目编号；checkNote 提醒教师分层属于作业而不属于学生，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "异分母分数加减法",
    subject: "Math",
    subjectZh: "数学",
    stage: "小学",
    gradeLevel: 5,
    competencies: ["数感", "量感", "符号意识", "运算能力", "几何直观", "空间观念", "推理意识", "数据意识", "模型意识", "应用意识", "创新意识"],
    notes: "学生在通分时容易直接把分子相加。",
  },
});
