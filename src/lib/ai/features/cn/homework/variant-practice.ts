import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { findQuestion } from "./topics";

/**
 * 变式练习: three or four versions of one question for the teacher to pick
 * from. Each version changes the data, a condition, the direction of the
 * question or extends it, and carries its own answer and steps, because a
 * variant a teacher has not worked through is not ready to hand out. The
 * offline answer uses the bank for the topic the question belongs to; for a
 * question the bank does not hold it can only name the directions a variant
 * can take, and says so.
 */

const SHAPE = record({
  title: s(),
  /** 变式: the varied question, what changed, its answer, the steps and its level. */
  variants: list(record({ prompt: s(), change: s(), answer: s(), steps: list(), level: s() })),
  checkNote: s(),
});

export type VariantPracticeDraft = Infer<typeof SHAPE>;

export interface VariantPracticeInput {
  question: string;
  subjectZh: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中. */
  stage: string;
  notes: string;
}

function demo(p: VariantPracticeInput): VariantPracticeDraft {
  const question = asString(p.question, "这道题").trim() || "这道题";
  const notes = asString(p.notes).trim();
  const bank = findQuestion(question);

  const variants = bank
    ? bank.variants
    : [
        {
          prompt: "换数据：把原题中的数据换成另一组，条件不变。",
          change: "只换数据",
          answer: "答案随所换的数据而定，离线提供方无法计算。",
          steps: ["先按原题的方法列出算式。", "代入新的数据。", "算出结果，并检查单位。"],
          level: "基础",
        },
        {
          prompt: "改条件：给原题增加或改变一个条件，再解一遍。",
          change: "增加或改变一个条件",
          answer: "答案随新的条件而定，离线提供方无法计算。",
          steps: ["先说清新的条件是什么。", "看原来的方法是否还适用。", "重新列式并计算。"],
          level: "提高",
        },
        {
          prompt: "反过来问：把原题的问题和已知条件对调，再解一遍。",
          change: "把问题和条件对调",
          answer: "答案随新的问法而定，离线提供方无法计算。",
          steps: ["找出已知和所求。", "判断原来的数量关系能不能反过来用。", "重新列式并计算。"],
          level: "拓展",
        },
      ];

  return {
    title: bank ? `“${bank.name}”变式练习` : "这道题的变式练习",
    variants,
    checkNote: note(
      "每一道变式在布置之前，请教师自己先做一遍，核对答案和步骤。",
      bank
        ? `离线提供方是按“${bank.name}”这个知识点给出的变式，没有照原题逐字改写；请对照原题调整。`
        : "离线提供方没有收录这类题目，无法给出变式的具体题目和答案；这里给出的是变式可以走的三个方向，请教师自己出题并算出答案。",
      "题目中的数据和科学、文学表述请对照教材核对。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnVariantPractice = defineCnFeature("cn_variant_practice", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师就一道题出变式练习。用简体中文。variants 写三到四道变式：每道写明 prompt（变式题目本身）、change（相对原题改了什么：换数据、改条件、改变提问方向或适当延伸）、answer（这道变式的答案）、steps（解题步骤，两到四步）和 level（基础、提高或拓展）。变式的答案和步骤必须正确、完整，能直接给教师看。不得引用或编造课标、文件原文和条目编号；checkNote 提醒教师在布置前把每道变式自己做一遍，并说明这是 AI 草稿。",
  demo,
  sample: {
    question: "计算 1/2 + 1/4，写出过程。",
    subjectZh: "数学",
    gradeLevel: 5,
    stage: "小学",
    notes: "",
  },
});
