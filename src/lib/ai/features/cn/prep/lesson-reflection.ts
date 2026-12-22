import { DRAFT_NOTE, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { aboutTopic, generalDifficulties, prepFacts } from "./topics";

/**
 * 教学反思: a reflection on a lesson, from the teacher's own notes of what
 * happened. The offline provider has not seen the lesson, so its answer is
 * a list of points to review rather than a judgement of the class, and it
 * quotes nothing but the topic: no note, and so no student's name, reaches
 * the draft.
 */

const SHAPE = record({
  successes: list(),
  shortcomings: list(),
  improvements: list(),
  questions: list(),
  checkNote: s(),
});

export type LessonReflectionDraft = Infer<typeof SHAPE>;

export interface LessonReflectionInput {
  /** The lesson's title. */
  topic: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  stage: string;
  competencies: string[];
  /** What happened in the lesson, in the teacher's words. */
  notes: string;
}

function demo(p: LessonReflectionInput): LessonReflectionDraft {
  const facts = prepFacts(p);
  const { topic, entry, notes } = facts;
  // What the bank holds that is closest to this lesson; the topic itself when it holds nothing.
  const point = entry ? aboutTopic(topic, entry.keyPoints, (item) => item)[0] : `${topic}的基本内容`;
  const difficulty = entry ? aboutTopic(topic, entry.difficulties, (item) => item.difficulty)[0] : generalDifficulties(topic)[0];
  const error = entry ? aboutTopic(topic, entry.errors, (item) => item)[0] : "学生的典型错误";

  return {
    // The offline provider never saw the lesson, so every line is something to check against
    // the teacher's record, not something it knows happened.
    successes: [
      `“${topic}”的情境导入是否贴近学生生活，学生是否愿意参与？`,
      `对${point}的讲解是否结合了直观演示，学生能否说出要点？`,
      "当堂练习的覆盖面是否合适，是否及时发现了学生的问题？",
    ],
    shortcomings: [
      `‘${difficulty.difficulty}’这一难点是否仍有学生理解不牢固？`,
      `练习时间是否偏紧，“${error}”这类错误是否纠正得充分？`,
      "小组活动时间是否偏长，汇报环节是否仓促？",
    ],
    improvements: [
      `新授环节先安排‘${difficulty.activity}’，给学生更多动手的时间。`,
      "练习分层布置：基础题当堂完成，挑战题留给学有余力的学生。",
      "小结环节让学生自己梳理板书，教师只作补充。",
    ],
    questions: [
      `怎样让‘${difficulty.difficulty}’的突破更有层次？`,
      "怎样在有限的课时里兼顾不同水平的学生？",
      `下一次讲“${topic}”时，哪一个环节最值得保留？`,
    ],
    checkNote: note(
      `离线提供方没有看到您的课堂：以上是按“${topic}”拟的回顾提纲，每一条都要对照您的课堂记录确认或改写，不是对您这节课的评价。`,
      "草稿不出现任何学生的姓名。",
      notes ? "离线提供方无法使用您填写的课堂记录。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnLessonReflection = defineCnFeature("cn_lesson_reflection", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一份教学反思，课题由输入给出，notes 是教师记录的课堂实际情况。用简体中文。successes 写这节课做得好的地方，shortcomings 写不足，improvements 写下次怎样改，questions 写还需要思考的问题。所有内容必须以 notes 为依据，没有写进 notes 的事不要写；notes 为空时写一份可供逐条对照的回顾提纲。不得出现任何学生的姓名、学号或能识别到个人的信息，涉及个别学生时只写“个别学生”“部分学生”；不对教师本人作评价；不得引用或编造课标原文和条目编号；checkNote 提醒教师逐条对照实际课堂增删，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "异分母分数加减法",
    subject: "Math",
    subjectZh: "数学",
    gradeLevel: 5,
    stage: "小学",
    competencies: ["数感", "量感", "符号意识", "运算能力", "几何直观", "推理意识"],
    notes: "用圆形分数盘演示通分，学生能看出 1/2 加 1/4 是 3/4；练习时间不够，最后两道题没讲完。",
  },
});
