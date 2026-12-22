import { DRAFT_NOTE, asNumber, asString, defineCnFeature, list, note, oneOf, record, s, type Infer } from "../shared";

/**
 * 作业质量检查: what is wrong with a draft assignment before it is published.
 * The plain cases are found by rule in the service and sent with the request
 * — the same prompt twice, more minutes than the grade allows, a prompt too
 * short to read, a hint that gives the answer away, a question with no
 * explanation — so they are caught whichever provider answers. The model adds
 * what a rule cannot judge: whether the difficulty is right and whether the
 * questions carry the right values. The right answers are not sent: the
 * service sees them, the model does not.
 */

const KINDS = ["重复", "超时", "表述", "答案泄漏", "难度", "价值导向"] as const;

const ISSUE = record({
  prompt: s(),
  kind: oneOf(KINDS),
  note: s(),
  suggestion: s(),
});

const SHAPE = record({
  overall: s(),
  strengths: list(),
  issues: list(ISSUE),
  checkNote: s(),
});

export type HomeworkQualityDraft = Infer<typeof SHAPE>;

/** One problem with a question, as the draft and the rule check both state it. */
export type QualityIssue = HomeworkQualityDraft["issues"][number];

export interface HomeworkQualityQuestion {
  prompt: string;
  type: string;
  points: number;
  options: string[];
  hint: string;
  /** Whether the question carries an explanation for the student to correct with. */
  hasExplanation: boolean;
}

export interface HomeworkQualityInput {
  title: string;
  subjectZh: string;
  gradeLevel: number;
  /** The Double Reduction limit for the grade in minutes, or null where none is set. */
  capMinutes: number | null;
  /** Minutes the rule gives the whole assignment. */
  totalMinutes: number;
  questions: HomeworkQualityQuestion[];
  /** What the rule check found, in the same shape as a draft issue. */
  ruleIssues: QualityIssue[];
  notes: string;
}

function demo(p: HomeworkQualityInput): HomeworkQualityDraft {
  const title = asString(p.title, "这份作业").trim() || "这份作业";
  const cap = typeof p.capMinutes === "number" ? p.capMinutes : null;
  const total = asNumber(p.totalMinutes, 0);
  const questions = Array.isArray(p.questions) ? p.questions : [];
  const notes = asString(p.notes).trim();
  const withinCap = cap === null || total <= cap;

  // Only the issues the rule check states in the shape a draft uses; a payload
  // that hands over anything else is ignored rather than passed on.
  const given: unknown = p.ruleIssues;
  const all: QualityIssue[] = [];
  for (const issue of Array.isArray(given) ? given : []) {
    if (typeof issue !== "object" || issue === null) continue;
    const fields = issue as Record<string, unknown>;
    const kind = asString(fields.kind);
    if (!(KINDS as readonly string[]).includes(kind)) continue;
    all.push({
      prompt: asString(fields.prompt),
      kind: kind as QualityIssue["kind"],
      note: asString(fields.note),
      suggestion: asString(fields.suggestion),
    });
  }
  // The answer lists at most 30 and the service adds the rest, so a longer list is reported as a partial one.
  const issues = all.slice(0, 30);
  const truncated = all.length > issues.length;

  const overall =
    `“${title}”共 ${questions.length} 道题，按规则估算约需 ${total} 分钟` +
    (cap === null
      ? "；这个年级没有规定具体分钟数。"
      : cap === 0
        ? "；双减规定一、二年级不布置书面家庭作业。"
        : withinCap
          ? `，在该年级各科合计 ${cap} 分钟的上限之内。`
          : `，超过了该年级各科合计 ${cap} 分钟的上限。`) +
    (truncated
      ? `规则检查发现的问题较多，这里列出前 ${issues.length} 处，请修改后再发布。`
      : issues.length > 0
        ? `规则检查发现 ${issues.length} 处问题，请修改后再发布。`
        : "规则检查没有发现明显问题。");

  const strengths: string[] = [];
  if (questions.length > 0 && questions.every((question) => question?.hasExplanation === true)) {
    strengths.push("每道题都有解析，学生订正时有依据。");
  }
  if (!truncated && !issues.some((issue) => issue.kind === "重复")) strengths.push("没有发现完全重复的题目。");
  if (!truncated && !issues.some((issue) => issue.kind === "答案泄漏")) strengths.push("提示里没有直接出现正确答案。");
  if (cap !== null && cap > 0 && withinCap) strengths.push(`预计用时 ${total} 分钟，在该年级 ${cap} 分钟的上限之内。`);
  if (strengths.length === 0) strengths.push("题目已经成形，修改下面的问题后就可以发布。");

  return {
    overall,
    strengths,
    issues,
    checkNote: note(
      "规则检查只能发现最明显的问题（重复、超时、表述、答案泄漏）；难度是否合适、题目是否传递正确的价值导向，需要教师自己判断。",
      "题目中的数据和科学、文学表述请对照教材核对。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnHomeworkQuality = defineCnFeature("cn_homework_quality", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师检查一份作业草稿的质量。用简体中文。输入中的 ruleIssues 是系统按规则查出的问题，totalMinutes 和 capMinutes 是系统按规则算出的，不要改动，也不要重新计算。overall 用一两句话说明总体情况；strengths 写两到三条做得好的地方；issues 在 ruleIssues 的基础上补充系统查不出的问题（难度是否合适、题目是否传递正确的价值导向），每条写明 prompt、kind、note 和 suggestion，kind 只能是 重复、超时、表述、答案泄漏、难度、价值导向 之一，不要重复 ruleIssues 里已有的问题。不得引用或编造课标、文件原文和条目编号；checkNote 提醒教师规则检查的局限，并说明这是 AI 草稿。",
  demo,
  sample: {
    title: "异分母分数加减法练习",
    subjectZh: "数学",
    gradeLevel: 5,
    capMinutes: 60,
    totalMinutes: 7.5,
    questions: [
      { prompt: "1/2 + 1/4 = ?", type: "multiple_choice", points: 1, options: ["3/4", "2/6", "1/6", "2/4"], hint: "把 1/2 化成四分之几。", hasExplanation: true },
      { prompt: "1/3 + 1/6 = ?", type: "multiple_choice", points: 1, options: ["1/2", "2/9", "2/6", "1/9"], hint: "把 1/3 化成六分之几。", hasExplanation: true },
      { prompt: "3/4 − 1/4 = ? 写出计算过程。", type: "short_answer", points: 2, options: [], hint: "分母相同，分子相减。", hasExplanation: true },
    ],
    ruleIssues: [
      {
        prompt: "1/3 + 1/6 = ?",
        kind: "答案泄漏",
        note: "提示里出现了这道题的正确答案，学生不看题就能作答。",
        suggestion: "把提示改成引导学生思考的一句话，不要出现答案。",
      },
    ],
    notes: "",
  },
});
