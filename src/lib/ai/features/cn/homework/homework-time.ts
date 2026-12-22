import { DRAFT_NOTE, asNumber, asString, asStringArray, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 作业时长估算: whether an assignment fits the Double Reduction limit for
 * the grade. The minutes are worked out by rule in the service and returned
 * beside the draft; the model only explains each estimate and says what to
 * change when the total is over the limit. It never changes the numbers.
 */

const SHAPE = record({
  summary: s(),
  /** One line per question: why it takes the time the rule gave it. */
  items: list(record({ prompt: s(), basis: s() })),
  /** What to change when the total is over the limit; empty when it is within. */
  advice: list(),
  checkNote: s(),
});

export type HomeworkTimeDraft = Infer<typeof SHAPE>;

export interface HomeworkTimeQuestion {
  prompt: string;
  type: string;
  points: number;
  /** Minutes the rule gives this question. */
  minutes: number;
}

export interface HomeworkTimeInput {
  title: string;
  subjectZh: string;
  gradeLevel: number;
  /** The Double Reduction limit for the grade in minutes, or null where none is set. */
  capMinutes: number | null;
  /** Total minutes the rule gives the whole assignment. */
  totalMinutes: number;
  questions: HomeworkTimeQuestion[];
  notes: string;
}

function demo(p: HomeworkTimeInput): HomeworkTimeDraft {
  const title = asString(p.title, "本次作业").trim() || "本次作业";
  const grade = Math.max(1, Math.round(asNumber(p.gradeLevel, 5)));
  const cap = typeof p.capMinutes === "number" ? p.capMinutes : null;
  const total = asNumber(p.totalMinutes, 0);
  const all = Array.isArray(p.questions) ? p.questions : [];
  const questions = all.slice(0, 20);
  const notes = asString(p.notes).trim();
  const over = cap !== null && total > cap;

  const summary =
    cap === null
      ? `按规则估算，“${title}”约需 ${total} 分钟。这个年级没有规定具体分钟数，请结合其他学科的作业量判断是否合理。`
      : cap === 0
        ? `按规则估算，“${title}”约需 ${total} 分钟。双减规定一、二年级不布置书面家庭作业，这项作业应改为校内巩固练习。`
        : over
          ? `按规则估算，“${title}”约需 ${total} 分钟，超过了该年级各科合计 ${cap} 分钟的上限。`
          : `按规则估算，“${title}”约需 ${total} 分钟，在该年级各科合计 ${cap} 分钟的上限之内；还要加上其他学科的作业时间。`;

  return {
    summary,
    items: questions.map((question) => ({
      prompt: asString(question?.prompt, "题目"),
      basis:
        asString(question?.type) === "multiple_choice"
          ? `选择题：读题和选项约 ${asNumber(question?.minutes, 0)} 分钟，按选项数量估算。`
          : `填空或简答题：读题约 ${asNumber(question?.minutes, 0)} 分钟，按 ${asNumber(question?.points, 1)} 分的作答量估算。`,
    })),
    advice: over
      ? [
          "删去考查同一知识点的重复题，保留最典型的一道。",
          "把需要较长作答的题目移到课内完成，或改为选做题。",
          "与其他学科教师核对当天的作业总量，各科合计不超过上限。",
        ]
      : [],
    checkNote: note(
      "时长是按读题字数、题型和分值估算的，不是实测；学生之间的差异可能很大。",
      all.length > questions.length ? `这份作业共 ${all.length} 道题，这里只逐题说明了前 ${questions.length} 道。` : "",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnHomeworkTime = defineCnFeature("cn_homework_time", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师说明一次作业的预计完成时间。用简体中文。输入中的 minutes、totalMinutes 和 capMinutes 是系统按规则算出的，不要改动，也不要重新计算。summary 用一两句话说明总时长与上限的关系；items 为每道题写一句依据（读题量、题型、分值）；如果总时长超过上限，advice 给出三条具体的调整建议，否则 advice 为空数组。checkNote 说明时长是估算而非实测，并说明这是 AI 草稿。",
  demo,
  sample: {
    title: "异分母分数加减法练习",
    subjectZh: "数学",
    gradeLevel: 5,
    capMinutes: 60,
    totalMinutes: 7.5,
    questions: [
      { prompt: "1/2 + 1/4 = ?", type: "multiple_choice", points: 1, minutes: 1.5 },
      { prompt: "1/3 + 1/6 = ?", type: "multiple_choice", points: 1, minutes: 1.5 },
      { prompt: "3/4 − 1/4 = ? 写出计算过程。", type: "short_answer", points: 2, minutes: 2.5 },
      { prompt: "一份食谱需要 2/3 杯面粉，做两份需要多少？写出过程。", type: "short_answer", points: 2, minutes: 2 },
    ],
    notes: "",
  },
});
