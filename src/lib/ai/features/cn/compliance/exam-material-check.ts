import { DRAFT_NOTE, asString, defineCnFeature, list, note, oneOf, record, s, type Infer } from "../shared";

/**
 * 试题保密检查: whether a text the leader is about to put into an AI tool
 * looks like exam material. The detection is by rule in the service, which
 * sends the hits and the risk it worked out; the draft explains each hit and
 * says what to do. With no hit the draft still says the text may be exam
 * material and that the person decides.
 */

const RISKS = ["高", "中", "低"] as const;
type Risk = (typeof RISKS)[number];

const SHAPE = record({
  /** 风险等级: worked out by rule, never by the model. */
  risk: oneOf(RISKS),
  /** 命中片段: what gave the text away, and why. */
  hits: list(record({ snippet: s(), reason: s() })),
  /** 处理建议 */
  actions: list(),
  checkNote: s(),
});

export type ExamMaterialCheckDraft = Infer<typeof SHAPE>;

export interface ExamMaterialHit {
  /** The words around the match, as they appear in the text. */
  snippet: string;
  /** Why this looks like exam material. */
  reason: string;
}

export interface ExamMaterialCheckInput {
  /** The hits the rule found; empty when the text holds none of the markers. */
  hits: ExamMaterialHit[];
  /** The risk the rule worked out: 高, 中 or 低. */
  risk: string;
}

function readHits(value: unknown): ExamMaterialHit[] {
  if (!Array.isArray(value)) return [];
  const hits: ExamMaterialHit[] = [];
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) continue;
    const fields = entry as Record<string, unknown>;
    const snippet = asString(fields.snippet).trim();
    if (!snippet) continue;
    hits.push({
      snippet,
      reason: asString(fields.reason).trim() || `“${snippet}”是试卷的常见标记，说明这段文字可能是试题或试卷的一部分。`,
    });
  }
  return hits.slice(0, 20);
}

function demo(p: ExamMaterialCheckInput): ExamMaterialCheckDraft {
  const hits = readHits(p.hits);
  const given = asString(p.risk);
  const risk: Risk = (RISKS as readonly string[]).includes(given)
    ? (given as Risk)
    : hits.length >= 2
      ? "高"
      : hits.length === 1
        ? "中"
        : "低";

  const actions =
    risk === "高"
      ? [
          "不要把这段文字输入任何 AI 工具。",
          "如果确需使用，请先删去试卷标记、题号和考生信息，只保留需要讨论的题目内容。",
          "如需把试题用于教学或命题，请按学校试题保密规定办理审批和交接。",
          "已经输入过 AI 工具的，按学校规定报告并评估影响。",
          "这段文字是否属于试题、怎么处理，由您决定。",
        ]
      : risk === "中"
        ? [
            "先确认这段文字是否属于试题或试卷。",
            "如属于试题，请按试题保密规定处理，不要输入 AI 工具。",
            "如不属于试题，可删去相关标记后再使用。",
            "这段文字是否属于试题、怎么处理，由您决定。",
          ]
        : [
            "没有发现试卷的常见标记，但这不能说明这段文字不是试题。",
            "这段文字仍可能是考试材料，请先确认它的来源和用途。",
            "如涉及试题，请按试题保密规定处理，不要输入 AI 工具。",
            "这段文字是否属于试题、怎么处理，由您决定。",
          ];

  return {
    risk,
    hits: hits.map((hit) => ({ snippet: hit.snippet, reason: hit.reason })),
    actions,
    checkNote: note(
      "检查按规则进行，只识别试卷的常见标记，不能判断一段文字是否属于试题；是否属于试题、怎么处理，须由学校按试题保密规定决定。本工具不保存您输入的文字。",
      "《中小学生生成式人工智能使用指南（2025年版）》要求教师不要把考试材料输入 AI 工具。",
      DRAFT_NOTE,
    ),
  };
}

export const cnExamMaterialCheck = defineCnFeature("cn_exam_material_check", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学校长说明一段文字为什么像试题，并给出处理建议。用简体中文。risk 必须原样填写输入给出的风险等级，只能是“高”“中”或“低”；hits 逐条说明输入给出的命中片段为什么像试题，片段必须原样使用，不得增删或编造；actions 写明下一步怎么做，没有命中时也要说明这段文字仍可能是考试材料，由人判断。不得引用具体法条编号；checkNote 提醒检查按规则进行、不能判断文字是否属于试题，并说明这是 AI 草稿。",
  demo,
  sample: {
    hits: [
      { snippet: "……密封线内不要答题……", reason: "出现“密封线”，这是试卷卷面的常见标记。" },
      { snippet: "一、选择题", reason: "出现“一、”这样的分节标题，是试卷的常见写法。" },
    ],
    risk: "高",
  },
});
