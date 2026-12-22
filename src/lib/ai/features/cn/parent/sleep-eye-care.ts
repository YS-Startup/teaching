import { DRAFT_NOTE, asNumber, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 睡眠与护眼: a daily routine built from the hours of sleep the Ministry's
 * sleep-management notice asks for at the child's stage. The hours are
 * worked out by rule in the service and sent as a fact, so the bedtime is
 * arithmetic rather than something a model guesses. It is general guidance:
 * a doctor, not this draft, advises on a child's eyes.
 */

const SHAPE = record({
  title: s(),
  /** 作息安排: each point in the day and what to do then. */
  routine: list(record({ time: s(), advice: s() })),
  eyeCare: list(),
  environment: list(),
  seekHelp: s(),
  checkNote: s(),
});

export type SleepEyeCareDraft = Infer<typeof SHAPE>;

export interface SleepEyeCareInput {
  childFirstName: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中. */
  stage: string;
  /** Hours of sleep a night the sleep-management notice asks for at this stage. */
  sleepHours: number;
  notes: string;
}

/** A time of day as `7:00`, from minutes since midnight. */
function clock(minutes: number): string {
  const inDay = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${Math.floor(inDay / 60)}:${String(inDay % 60).padStart(2, "0")}`;
}

function demo(p: SleepEyeCareInput): SleepEyeCareDraft {
  const name = asString(p.childFirstName, "孩子").trim() || "孩子";
  const stage = asString(p.stage, "小学").trim() || "小学";
  const notes = asString(p.notes).trim();
  // The service sends the hours; a payload without them falls back to the stage's own figure.
  const fallback = stage === "初中" ? 9 : stage === "高中" ? 8 : 10;
  const hours = Math.min(12, Math.max(6, asNumber(p.sleepHours, fallback)));
  const wake = stage === "初中" ? 6 * 60 + 40 : stage === "高中" ? 6 * 60 + 20 : 7 * 60;
  const bed = wake - hours * 60;

  return {
    title: `${name}的作息与护眼建议`,
    routine: [
      { time: clock(wake), advice: "起床后拉开窗帘，洗漱、吃早饭，让身体醒过来。" },
      { time: "放学后", advice: "先到户外活动或运动半小时以上，再开始写作业。" },
      { time: "晚餐后", advice: "写作业和阅读时打开台灯，保持正确坐姿。" },
      { time: clock(bed - 60), advice: "洗漱、整理书包，不再做作业。" },
      { time: clock(bed - 30), advice: "不看屏幕，调暗灯光，可以听一段舒缓的音乐或聊聊天。" },
      { time: clock(bed), advice: `熄灯睡觉，保证每天 ${hours} 小时睡眠。` },
    ],
    eyeCare: [
      "读写时保持“一尺一拳一寸”：眼睛离书本一尺，胸口离桌一拳，手指离笔尖一寸。",
      "每读写 20 分钟左右，抬头远眺 20 秒以上，让眼睛休息。",
      "每天尽量保证 2 小时左右的户外活动。",
      "不在昏暗的灯光下看书，也不在行驶的车厢里看书或看屏幕。",
    ],
    environment: [
      "读写桌面光线充足，台灯放在写字手的对侧，避免手影。",
      "桌椅高度合适：坐下时双脚能着地，眼睛略高于书本。",
      "屏幕与眼睛保持一臂左右的距离，亮度与周围环境接近。",
      "卧室里不放电子产品，睡前把设备放在客厅。",
    ],
    seekHelp: "如果孩子经常眯眼、揉眼、凑近看书，说看不清黑板，或者出现眼痛、头痛，请及时带孩子到正规医院检查；视力的问题以医生的意见为准。",
    checkNote: note(
      "以上内容由 AI 生成，不是教师的报告；这是一般性的作息建议，孩子眼睛的问题请以医生的诊断和建议为准。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnSleepEyeCare = defineCnFeature("cn_sleep_eye_care", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学生的家长起草一份作息与护眼建议。用简体中文，语气温暖、具体。title 写建议的名称；routine 按一天的顺序写六个时间点，每个时间点给出时间或时段和具体的做法，其中最后一个时间点是熄灯睡觉的时间，起床时间减去输入中的 sleepHours 得出，不要改动 sleepHours；eyeCare 写四条护眼习惯；environment 写四条家庭环境方面的建议；seekHelp 写清楚哪些情况需要带孩子看医生，并说明以医生的意见为准。不得诊断孩子的眼睛或身体状况，不得引用法律法规或文件的条款编号；checkNote 说明这是一般性建议、眼睛的问题以医生的诊断和建议为准，并说明这是 AI 生成而非教师的报告。",
  demo,
  sample: {
    childFirstName: "Maya",
    gradeLevel: 5,
    stage: "小学",
    sleepHours: 10,
    notes: "",
  },
});
