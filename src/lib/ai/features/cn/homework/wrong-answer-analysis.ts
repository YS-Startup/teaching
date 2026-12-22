import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { findQuestion } from "./topics";

/**
 * 错题归因: what kinds of error lie behind the wrong answers a teacher has
 * seen on one question, what a student's own correction must show, and what
 * to teach again. The right answer is never sent, and no count is sent, so
 * the draft says how common a kind of error looks in words and never in
 * numbers, and it never claims to have seen a student's working: the causes
 * are the ones this question usually produces, for the teacher to confirm.
 */

const SHAPE = record({
  /** 原因: each kind of error, how common it looks, what it looks like and what shows it. */
  causes: list(record({ kind: s(), share: s(), sign: s(), evidence: s() })),
  /** What the student's own correction must show. */
  correction: list(),
  /** What to teach again. */
  teaching: list(),
  /** What to do after the correction. */
  followUp: list(),
  checkNote: s(),
});

export type WrongAnswerDraft = Infer<typeof SHAPE>;

export interface WrongAnswerInput {
  question: string;
  /** The wrong answers the teacher has seen, in their words. May be empty. */
  wrongAnswers: string;
  subjectZh: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中. */
  stage: string;
  notes: string;
}

const NUMERIC = ["数学", "科学", "物理", "化学"];

/**
 * True when the answer is what adding the numerators and the denominators of
 * the two fractions in the question gives: the error every teacher of
 * fractions sees, and the one case the offline answer can point at exactly.
 */
function addsParts(question: string, answer: string): boolean {
  const parts = [...question.matchAll(/(\d+)\s*\/\s*(\d+)/g)].map((match) => ({ top: Number(match[1]), bottom: Number(match[2]) }));
  const given = /^\s*(\d+)\s*\/\s*(\d+)\s*$/.exec(answer);
  if (parts.length !== 2 || !given) return false;
  const [first, second] = parts;
  if (first.bottom === second.bottom) return false;
  return Number(given[1]) === first.top + second.top && Number(given[2]) === first.bottom + second.bottom;
}

/** What a student shows when the cause is of this kind. */
const SIGNS: Record<string, string> = {
  知识性错误: "对概念或公式记错、用错",
  方法性错误: "思路不对，或步骤颠倒",
  审题失误: "漏看条件、看错问题，或把题目里的单位、数量关系看错",
  计算失误: "方法是对的，计算、抄写或单位换算出错",
  习惯性错误: "只写结果不写过程，或书写、标点不规范",
};

function demo(p: WrongAnswerInput): WrongAnswerDraft {
  const question = asString(p.question, "这道题").trim() || "这道题";
  const subjectZh = asString(p.subjectZh, "").trim();
  const notes = asString(p.notes).trim();
  const wrong = asString(p.wrongAnswers)
    .split(/[\n；;、,，]+/)
    .map((answer) => answer.trim())
    .filter(Boolean)
    .slice(0, 5);
  const quoted = wrong.map((answer) => `“${answer}”`).join("、");
  const bank = findQuestion(question);
  const look = bank?.commonError.look ?? "看学生的草稿里是不是概念或公式用错了";
  const classic = wrong.find((answer) => addsParts(question, answer));

  const firstKind = bank?.commonError.kind ?? "知识性错误";
  const numeric = NUMERIC.includes(subjectZh);
  // Three different kinds, most likely first. A 计算失误 is offered only where there is arithmetic to do.
  const order = numeric
    ? ["审题失误", "计算失误", "习惯性错误", "方法性错误", "知识性错误"]
    : ["审题失误", "习惯性错误", "方法性错误", "知识性错误"];
  const rest = order.filter((kind) => kind !== firstKind);
  const secondKind = rest[0];
  const lastKind = rest[1];

  return {
    causes: [
      {
        kind: firstKind,
        share: "较多",
        sign: bank?.commonError.sign ?? "对概念或公式记错、用错",
        evidence: classic
          ? `错答“${classic}”正是把两个分数的分子和分母分别相加的结果，说明学生没有先通分。`
          : wrong.length > 0
            ? `您提供的错答是${quoted}。请对照学生的解题过程确认：${look}。`
            : `没有提供错答，请对照学生的解题过程确认：${look}。`,
      },
      {
        kind: secondKind,
        share: "部分",
        sign: SIGNS[secondKind],
        evidence:
          wrong.length > 0
            ? `如果错答${quoted}与这一类相符，请对照学生的解题过程确认。`
            : "请对照学生的解题过程确认。",
      },
      {
        kind: lastKind,
        share: "较少",
        sign: SIGNS[lastKind],
        evidence: "请对照学生的解题过程确认是否属于这一类。",
      },
    ],
    correction: [
      "把题目完整抄在订正本上，不要只写答案。",
      "用一句话写出自己原来错在哪里。",
      "写出正确的解题过程，每一步都写清楚。",
      `再找一道同类题（${bank ? bank.name : "同一知识点"}）做一遍，并自己检查。`,
    ],
    teaching: bank?.reteach ?? [
      "回到这道题考查的基本概念和基本方法，再讲一遍。",
      "先请做对的同学说说思路，再请做错的同学复述一遍。",
    ],
    followUp: bank?.followUp ?? ["订正后做两道同类题。", "下节课用一道同类题当堂检查。"],
    checkNote: note(
      "这几类原因在这类题目中比较常见，不是对这次错答的判定；share 只是提示先看哪一类，不代表人数或比例。请对照学生的解题过程确认。",
      bank ? `离线提供方是按题目内容判断知识点的（“${bank.name}”），请先确认这道题是否属于它。` : "",
      "涉及概念、公式和科学原理的表述请对照教材核对。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnWrongAnswerAnalysis = defineCnFeature("cn_wrong_answer_analysis", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师分析一道题的错因。用简体中文。输入里的 question 是题目，wrongAnswers 是教师看到的错误答案（可能为空），没有正确答案，也没有人数。causes 写两到四条原因：kind 写 知识性错误、方法性错误、审题失误、计算失误、习惯性错误 之一，share 只能用“较多”“部分”“较少”这类词，不能写人数或百分比，sign 写这类错误在学生作业里的表现，evidence 写错答或解题过程中能支持这一判断的具体表现。correction 写学生自己订正时必须写出的内容，teaching 写课堂上要重新讲的内容，followUp 写订正之后要做什么。不要判断某个学生，不要比较学生，不要把没有依据的原因写成结论。不得引用或编造课标、文件原文和条目编号；checkNote 提醒教师对照学生的解题过程确认，并说明这是 AI 草稿。",
  demo,
  sample: {
    question: "计算 1/2 + 1/4，写出过程。",
    wrongAnswers: "2/6\n2/5",
    subjectZh: "数学",
    gradeLevel: 5,
    stage: "小学",
    notes: "错的学生大多没有写通分的过程。",
  },
});
