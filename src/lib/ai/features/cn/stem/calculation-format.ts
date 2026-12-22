import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { clip, holds } from "./bank";

/**
 * 计算题规范与验算: the layout a calculation must be written in, where marks
 * are lost on it, how to check the answer and a model answer to show.
 *
 * The layout differs by kind of problem: arithmetic with the working shown,
 * an equation with one transformation per line, a physics or chemistry
 * calculation with 已知, 求, 解, 答 and units throughout. The offline provider
 * chooses by what the question contains and by the class's subject.
 */

const SHAPE = record({
  /** The question, as the teacher typed it. */
  problem: s(),
  /** 书写的规范步骤 */
  standardSteps: list(),
  /** 容易失分的地方 */
  lostPoints: list(),
  /** 验算方法 */
  verification: list(),
  /** A model answer. */
  example: s(),
  checkNote: s(),
});

export type CalculationFormatDraft = Infer<typeof SHAPE>;

export interface CalculationFormatInput {
  question: string;
  wrongAnswers: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  stage: string;
  notes: string;
}

/**
 * Words that show the question is an equation to be solved. The variable is
 * written without a space, and the question is matched with its spaces taken
 * out, so that “3x + 5 = 20，求x的值” and “求 x 的值” both match.
 */
const EQUATION_WORDS = ["方程", "未知数", "解方程", "求x", "x的值", "x="];

/** Words that show the question is a physics or chemistry calculation. */
const SCIENCE_WORDS = [
  "压强",
  "浮力",
  "欧姆",
  "电流",
  "电压",
  "电阻",
  "密度",
  "功率",
  "热量",
  "比热容",
  "机械效率",
  "杠杆",
  "滑轮",
  "重力",
  "摩擦力",
  "溶解度",
  "质量分数",
];

/** The subjects whose calculations are always written with 已知, 求, 解, 答. */
const SCIENCE_SUBJECTS = ["物理", "化学"];

interface Layout {
  steps: string[];
  lostPoints: string[];
  verification: string[];
  example: string;
}

const ARITHMETIC: Layout = {
  steps: [
    "把题目抄在作业本上，数字和符号不抄错。",
    "脱式计算：每一步写一个等号，等号上下对齐。",
    "按运算顺序计算：有括号先算括号里面的；没有括号先算乘除，后算加减。",
    "能简便计算的，先写出用运算律的过程，再算出结果。",
    "最后写出得数；题目有单位时，结果要带单位。",
  ],
  lostPoints: [
    "数字或运算符号抄错。",
    "运算顺序错：先算加减后算乘除，或忘记先算括号里面的。",
    "脱式计算漏写等号，或等号没有对齐。",
    "用乘法分配律时漏乘括号里的某一项。",
    "得数忘记写单位。",
  ],
  verification: [
    "把得数代回原题估计一下，看结果的数量级是否合理。",
    "用逆运算验算：加法用减法，减法用加法，乘法用除法，除法用乘法。",
    "换一种算法再算一遍，比较两次的结果是否一致。",
  ],
  example:
    "例：计算 25 × 32 × 125\n= 25 × (4 × 8) × 125\n= (25 × 4) × (8 × 125)\n= 100 × 1000\n= 100000",
};

const EQUATION: Layout = {
  steps: [
    "先写“解：”和原方程。",
    "每一步变形单独写一行，等号上下对齐。",
    "利用等式的性质：两边同时加或减同一个数，或者两边同时乘或除以同一个不为 0 的数。",
    "移项时把含未知数的项移到等号一边，常数项移到另一边，移项要变号。",
    "合并同类项，再把未知数的系数化为 1。",
    "最后检验：把结果代入原方程，看左右两边是否相等。",
  ],
  lostPoints: ["没有写“解”。", "一行里做了两种变形，或等号没有对齐。", "移项忘记变号。", "系数化为 1 时除错或乘错。", "求出结果后不检验。"],
  verification: [
    "把求出的未知数的值代入原方程，看左右两边是否相等。",
    "逐步检查每一次变形是否符合等式的性质。",
    "应用题还要看结果是否符合实际：人数、天数不能是小数或负数。",
  ],
  example:
    "例：解方程 3x + 5 = 20\n解：3x + 5 − 5 = 20 − 5\n3x = 15\n3x ÷ 3 = 15 ÷ 3\nx = 5\n检验：把 x = 5 代入原方程，左边 = 3 × 5 + 5 = 20，右边 = 20，左边等于右边，所以 x = 5 是原方程的解。",
};

/**
 * The layout of an equation as a primary class writes it: the properties of
 * equality, one step to a line. 移项 belongs to the junior stage, so it is
 * not named here.
 */
const PRIMARY_EQUATION: Layout = {
  steps: [
    "先写“解：”和原方程。",
    "每一步变形单独写一行，等号上下对齐。",
    "利用等式的性质：两边同时加或减同一个数，或者两边同时乘或除以同一个不为 0 的数。",
    "消去常数项：两边同时加或减同一个数，使含未知数的项留在等号一边。",
    "把未知数的系数化为 1：两边同时除以这个系数（不为 0）。",
    "最后检验：把结果代入原方程，看左右两边是否相等。",
  ],
  lostPoints: ["没有写“解”。", "一行里做了两种变形，或等号没有对齐。", "两边做的运算不相同。", "系数化为 1 时除错或乘错。", "求出结果后不检验。"],
  verification: [
    "把求出的未知数的值代入原方程，看左右两边是否相等。",
    "逐步检查每一次变形是否符合等式的性质。",
    "应用题还要看结果是否符合实际：人数、天数不能是小数或负数。",
  ],
  example:
    "例：解方程 3x + 5 = 20\n解：3x + 5 − 5 = 20 − 5\n3x = 15\n3x ÷ 3 = 15 ÷ 3\nx = 5\n检验：把 x = 5 代入原方程，左边 = 3 × 5 + 5 = 20，右边 = 20，左边等于右边，所以 x = 5 是原方程的解。",
};

const SCIENCE: Layout = {
  steps: [
    "先写“已知”，把题目给出的量用字母和单位写清楚（如 m = 54 g，V = 20 cm³）。",
    "再写“求”，写清题目要求的是哪个量。",
    "写“解”，先写出公式，再代入数据：公式 → 代入 → 结果。",
    "代入前统一单位；计算结果要带上单位。",
    "最后写“答”，用一句话回答题目。",
  ],
  lostPoints: [
    "没有写“已知”“求”“解”“答”，或把这几部分混成一段。",
    "只写数字不写单位，或代入前没有统一单位。",
    "不写公式，直接把数据凑在一起算。",
    "代入时把数据代错了位置。",
    "结果不写单位，或“答”没有回应题目问的问题。",
  ],
  verification: [
    "用公式的变形逆算一遍，例如用 m = ρV 检验 ρ = m ÷ V 的结果。",
    "检查单位是否统一，结果的单位是否正确。",
    "估计一下数量级，看结果是否合理。",
  ],
  example:
    "例：求一块金属的密度\n已知：m = 54 g，V = 20 cm³\n求：ρ\n解：ρ = m ÷ V = 54 g ÷ 20 cm³ = 2.7 g/cm³ = 2.7 × 10³ kg/m³\n答：这块金属的密度是 2.7 × 10³ kg/m³。",
};

function demo(p: CalculationFormatInput): CalculationFormatDraft {
  const question = asString(p.question, "题目").trim() || "题目";
  const wrong = asString(p.wrongAnswers).trim();
  const subjectZh = asString(p.subjectZh).trim();
  const notes = asString(p.notes).trim();

  // The equation words are matched against the question with its spaces taken out, so that "求 x 的值" matches.
  const kind = holds(question.replace(/\s+/g, ""), EQUATION_WORDS)
    ? "方程"
    : SCIENCE_SUBJECTS.includes(subjectZh) || holds(question, SCIENCE_WORDS)
      ? "理科计算"
      : "算术";
  // A primary class works an equation with the properties of equality, not with 移项.
  const layout =
    kind === "方程" ? (asString(p.stage).includes("小学") ? PRIMARY_EQUATION : EQUATION) : kind === "理科计算" ? SCIENCE : ARITHMETIC;

  return {
    problem: clip(question, 200),
    standardSteps: [...layout.steps],
    lostPoints: [
      ...layout.lostPoints,
      wrong ? `学生出现的错误答案：${clip(wrong, 80)}。请对照上面的规范，找出他们是在哪一步失分的。` : "",
    ].filter(Boolean),
    verification: [...layout.verification],
    example: layout.example,
    checkNote: note(
      `这份规范按“${kind}”类题目给出。请对照本班和本学科的书写要求核对格式（是否要求脱式、等号对齐、结果写单位），并确认例题中的每一步和单位都正确。`,
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnCalculationFormat = defineCnFeature("cn_calculation_format", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草计算题的书写规范与验算方法，题目由输入给出。用简体中文。problem 原样写出题目；standardSteps 按题目类型写出规范的书写步骤：算术题要写出脱式计算的过程，方程题每一步变形单独写一行，物理和化学计算题要写“已知、求、解、答”并带单位；lostPoints 写学生在这类题上容易失分的地方；verification 写两到三条验算方法；example 写一份完整的标准答案示范，格式与题目类型一致，每一步都要算对，单位不能错。不要改动题目中的数据，也不要给出题目本身的答案；例题可以另用一组简单的数据。不得引用或编造教材、课标的原文和条目编号。输入中的 stage 是学段（小学、初中、高中）：小学阶段不要使用移项等初中才学的方法，解方程一律写等式的性质。checkNote 提醒教师对照本班书写要求核对，并说明这是 AI 草稿。",
  demo,
  sample: {
    question: "一块金属的质量是 54 g，体积是 20 cm³，求它的密度。",
    wrongAnswers: "54 ÷ 20 = 2.7",
    subject: "Physics",
    subjectZh: "物理",
    gradeLevel: 8,
    stage: "初中",
    notes: "学生常忘记写单位。",
  },
});
