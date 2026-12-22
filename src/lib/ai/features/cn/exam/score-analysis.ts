import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 成绩质量分析: what one piece of work shows about a class. The figures are
 * worked out by rule in the service and shown beside the draft, so the draft
 * states no figure of its own: the offline answer turns each question's
 * correct rate into one of three words by rule, and says what to do about it.
 * It never says why a question was answered wrongly.
 */

const SHAPE = record({
  overview: s(),
  /** 逐题分析: one row per question: the prompt, how the class did, and what to do. */
  items: list(record({ prompt: s(), judgement: s(), advice: s() })),
  /** 教学建议 */
  teaching: list(),
  checkNote: s(),
});

export type ScoreAnalysisDraft = Infer<typeof SHAPE>;

export interface ScoreAnalysisQuestion {
  prompt: string;
  points: number;
  /** Share of the turned-in answers a rule could mark that were right; null when none could be marked. */
  correctRate: number | null;
}

export interface ScoreAnalysisInput {
  title: string;
  /** The subject's name in Chinese, worked out by rule. */
  subjectZh: string;
  /** 小学, 初中 or 高中, worked out by rule from the grade. */
  stage: string;
  gradeLevel: number;
  assigned: number;
  submitted: number;
  averagePct: number | null;
  medianPct: number | null;
  passRate: number | null;
  excellenceRate: number | null;
  questions: ScoreAnalysisQuestion[];
  notes: string;
}

type Band = "掌握较好" | "基本掌握" | "需要重点讲评" | "待教师判阅";

/** The word for a correct rate: 0.85 and above, 0.7 to 0.85, below 0.7. */
function band(rate: number | null): Band {
  if (rate === null) return "待教师判阅";
  if (rate >= 0.85) return "掌握较好";
  if (rate >= 0.7) return "基本掌握";
  return "需要重点讲评";
}

const ADVICE: Record<Band, string> = {
  掌握较好: "课堂上请学生说一说思路即可，把时间留给需要重点讲评的题目。",
  基本掌握: "讲评时点拨容易出错的地方，再配一道同类题当堂巩固。",
  需要重点讲评: "安排专门时间讲评：先让学生独立订正，再共同归纳方法。",
  待教师判阅: "这道题无法由系统判分，请教师结合批改情况判断。",
};

/** The most questions one draft goes through; the rest are left for the teacher, and the note says so. */
const MAX_ITEMS = 40;

function demo(p: ScoreAnalysisInput): ScoreAnalysisDraft {
  const title = asString(p.title, "这次作业").trim() || "这次作业";
  const notes = asString(p.notes).trim();
  const all = Array.isArray(p.questions) ? p.questions : [];
  const given = all.slice(0, MAX_ITEMS);
  const leftOut = all.length - given.length;

  const items = given.map((question) => {
    const value = question?.correctRate;
    const rate = typeof value === "number" && Number.isFinite(value) ? value : null;
    const judgement = band(rate);
    return { prompt: asString(question?.prompt, "题目"), judgement, advice: ADVICE[judgement] };
  });
  // What the marks show is said of the questions a rule could mark only: a question still
  // waiting for the teacher says nothing about how well the class knows it.
  const judged = items.filter((item) => item.judgement !== "待教师判阅");
  const unjudged = items.length - judged.length;
  const good = judged.filter((item) => item.judgement === "掌握较好").length;
  const weak = judged.filter((item) => item.judgement === "需要重点讲评").length;

  return {
    overview:
      items.length === 0
        ? "这份作业没有可以统计的题目。"
        : judged.length === 0
          ? `“${title}”的班级整体情况以系统按规则算出的数据为准。逐题来看，这些题目都无法由系统判分，掌握情况需教师判阅后判断。`
          : `“${title}”的班级整体情况以系统按规则算出的数据为准。逐题来看，在系统已判分的题目中，${good * 2 >= judged.length ? "多数题目掌握较好" : "题目掌握情况不一"}${weak > 0 ? "，有题目需要重点讲评" : "，没有题目需要重点讲评"}${unjudged > 0 ? "；另有题目无法由系统判分，需教师判阅" : ""}。`,
    items,
    teaching: [
      judged.length === 0
        ? "没有可以由系统判分的题目，请教师先完成批改，再根据批改情况安排讲评。"
        : weak > 0
          ? "对需要重点讲评的题目，先让学生独立订正，再组织小组交流，最后由教师归纳方法。"
          : "各题掌握情况较好，讲评以学生互讲思路和适度拓展为主。",
      "讲评后安排一次同类题的跟进练习，检查是否真正掌握。",
      "讲评时关注题目本身，不在全班公布成绩排名，也不拿学生作比较。",
    ],
    checkNote: note(
      "及格线（60%）和优秀线（85%）是平台默认值，学校可自行设置；草稿对每道题的判断按正确率由规则得出（0.85 及以上为掌握较好，0.7 至 0.85 为基本掌握，低于 0.7 为需要重点讲评）。",
      "请教师结合批改情况核对每道题的判断是否合适。",
      leftOut > 0 ? `这份作业共有 ${all.length} 道题，草稿只逐题分析了前 ${MAX_ITEMS} 道，其余 ${leftOut} 道请教师补充分析。` : "",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnScoreAnalysis = defineCnFeature("cn_score_analysis", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一次作业或测验的“成绩质量分析”。用简体中文。输入中的 assigned、submitted、averagePct、medianPct、passRate、excellenceRate 和每道题的 correctRate 是系统按规则算出的；overview、items、teaching 中不要写出平均分、百分比、人数、题数等任何统计数字，这些数字显示在草稿旁边。items 为每道题写一行，最多写前 40 道：prompt 照录题目，judgement 只能是 掌握较好、基本掌握、需要重点讲评、待教师判阅 之一（correctRate 为 0.85 及以上写掌握较好，0.7 至 0.85 写基本掌握，低于 0.7 写需要重点讲评，没有 correctRate 写待教师判阅），advice 写一句具体的教学处理。overview 只就系统已判分的题目作判断，有题目无法判分时说明需教师判阅；teaching 写三条教学建议。不得推测学生为什么答错，不得排名或比较学生，不得写出学生姓名；checkNote 说明及格线和优秀线是平台默认值、学校可自行设置，以及还有多少道题没有分析，并说明这是 AI 草稿。",
  demo,
  sample: {
    title: "异分母分数加减法练习",
    subjectZh: "数学",
    stage: "小学",
    gradeLevel: 5,
    assigned: 6,
    submitted: 6,
    averagePct: 0.75,
    medianPct: 0.75,
    passRate: 0.83,
    excellenceRate: 0.33,
    questions: [
      { prompt: "1/2 + 1/4 = ?", points: 1, correctRate: 0.83 },
      { prompt: "1/3 + 1/6 = ?", points: 1, correctRate: 0.67 },
      { prompt: "3/4 − 1/4 = ? 写出计算过程。", points: 2, correctRate: 0.5 },
      { prompt: "一份食谱需要 2/3 杯面粉，做两份需要多少？写出过程。", points: 2, correctRate: null },
    ],
    notes: "",
  },
});
