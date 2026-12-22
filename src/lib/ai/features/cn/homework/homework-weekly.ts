import { DRAFT_NOTE, asCount, asNumber, asString, defineCnFeature, list, note, record, s, bool, int, type Infer } from "../shared";
import { findTopic } from "./topics";

/**
 * 周作业计划: a week of homework for one topic, Monday to Friday, with the
 * minutes each day takes. The cap, what other subjects have already set and
 * what is left for this subject are worked out by rule in the service and
 * sent with the request, so the draft plans inside the Double Reduction
 * limit instead of guessing it. When nothing is left, the plan becomes
 * practice done in school, which is what grades 1 and 2 are meant to have.
 */

const SHAPE = record({
  title: s(),
  /** One record a day, Monday to Friday. */
  days: list(
    record({
      day: s(),
      content: s(),
      /** Minutes this subject sets for the day. */
      minutes: int(),
      /** This subject's minutes plus what other subjects have already set. */
      totalMinutes: int(),
      /** False when the day's total is over the grade's limit. */
      withinCap: bool(),
    }),
  ),
  advice: list(),
  checkNote: s(),
});

export type HomeworkWeeklyDraft = Infer<typeof SHAPE>;

export interface HomeworkWeeklyInput {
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
  /** The Double Reduction limit for the grade in minutes, or null where none is set. */
  capMinutes: number | null;
  /** Minutes other subjects have already set for the day. */
  otherMinutes: number;
  /** What this subject may still add: the cap less what other subjects set. Null where no cap is set. */
  availableMinutes: number | null;
}

const DAYS = ["星期一", "星期二", "星期三", "星期四", "星期五"];

function demo(p: HomeworkWeeklyInput): HomeworkWeeklyDraft {
  const topic = asString(p.topic, "本课主题").trim() || "本课主题";
  const grade = Math.max(1, Math.round(asNumber(p.gradeLevel, 5)));
  const notes = asString(p.notes).trim();
  const cap = typeof p.capMinutes === "number" ? p.capMinutes : null;
  const other = asCount(p.otherMinutes);
  const available =
    typeof p.availableMinutes === "number" && Number.isFinite(p.availableMinutes) ? Math.max(0, Math.round(p.availableMinutes)) : null;
  const bank = findTopic(topic);
  const plan = bank?.week ?? [
    { content: `复习“${topic}”的基本内容，完成 2 道基础题。`, minutes: 10 },
    { content: `“${topic}”的练习 3 道，写出过程。`, minutes: 12 },
    { content: `一道“${topic}”的应用题，写出列式和答案。`, minutes: 15 },
    { content: `“${topic}”的练习 2 道，并自己检查。`, minutes: 12 },
    { content: "订正本周错题，讲一道题给家人听。", minutes: 8 },
  ];
  // Nothing left for homework at home: the work becomes practice done in school.
  const inSchool = available !== null && available <= 0;

  const days = DAYS.map((day, index) => {
    const item = plan[index % plan.length] ?? { content: `“${topic}”的练习。`, minutes: 10 };
    const minutes = inSchool ? 0 : available === null ? item.minutes : Math.min(item.minutes, available);
    const totalMinutes = minutes + other;
    return {
      day,
      content: inSchool ? `校内巩固练习：${item.content}` : item.content,
      minutes,
      totalMinutes,
      withinCap: cap === null ? true : totalMinutes <= cap,
    };
  });

  const advice: string[] = [];
  if (cap === null) advice.push("这个年级没有规定具体分钟数，请结合学生的实际用时调整每天的题量。");
  if (cap === 0) advice.push("一、二年级不布置书面家庭作业：这些内容安排在校内巩固练习中完成。");
  if (cap !== null && cap > 0 && other > cap) {
    advice.push(`其他学科当天已布置 ${other} 分钟，超过了该年级 ${cap} 分钟的上限；请与其他学科教师协商削减，本学科不再增加书面作业。`);
  }
  if (cap !== null && cap > 0 && other <= cap && available !== null && available < 10) {
    advice.push(`其他学科已占用 ${other} 分钟，本学科只剩 ${available} 分钟；请把内容压缩到最典型的一两道题。`);
  }
  if (advice.length === 0) advice.push("每天的作业量在上限之内；如果学生实际用时明显更长，请减少题量。");

  return {
    title: `“${topic}”一周作业计划`,
    days,
    advice,
    checkNote: note(
      "分钟数是按题量估算的，不是实测；请核对每天的分钟数与本班实际是否相符。",
      cap === null
        ? "这个年级没有规定作业分钟数，本计划按题量估算安排，请结合其他学科的作业量判断。"
        : `本计划按 ${grade} 年级的上限和本学科可用的分钟数安排。`,
      "题目中的数据和科学、文学表述请对照教材核对。",
      bank ? "" : "离线提供方没有收录这个主题，草案是按主题名称套用的通用写法，请结合本课内容改写。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnHomeworkWeekly = defineCnFeature("cn_homework_weekly", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师制定一周（星期一至星期五）的作业计划。用简体中文。输入中的 capMinutes、otherMinutes 和 availableMinutes 是系统按规则算出的：capMinutes 是该年级各科合计的上限，otherMinutes 是其他学科当天已布置的分钟数，availableMinutes 是本学科还能使用的分钟数；不要改动，也不要重新计算。days 每天一条：day 写星期，content 写当天的作业内容，minutes 写本学科的分钟数（不超过 availableMinutes），totalMinutes 写 minutes + otherMinutes，withinCap 表示 totalMinutes 是否不超过 capMinutes（没有上限时写 true）。availableMinutes 为 0 时，content 写在校内完成的巩固练习，minutes 写 0。advice 写两到三条调整建议。不得引用或编造课标、文件原文和条目编号；checkNote 提醒教师核对每天的分钟数，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "异分母分数加减法",
    subject: "Math",
    subjectZh: "数学",
    stage: "小学",
    gradeLevel: 5,
    competencies: ["数感", "量感", "符号意识", "运算能力", "几何直观", "空间观念", "推理意识", "数据意识", "模型意识", "应用意识", "创新意识"],
    notes: "",
    capMinutes: 60,
    otherMinutes: 30,
    availableMinutes: 30,
  },
});
