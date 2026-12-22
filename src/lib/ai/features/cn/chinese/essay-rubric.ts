import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 作文评分量表: the dimensions a piece of writing is judged on, the weight of
 * each, and what excellent, pass and developing work looks like in each. The
 * scale describes work; it does not score a student. The offline provider
 * holds a rubric for each of the eight genres a school writes in, and says
 * so when the genre in the topic or the notes is not one of them.
 */

const SHAPE = record({
  title: s(),
  /** 评分维度: each dimension, its weight, and three levels of performance. */
  dimensions: list(record({ dimension: s(), weight: s(), excellent: s(), pass: s(), developing: s() })),
  /** 使用方法 */
  scoring: s(),
  checkNote: s(),
});

export type EssayRubricDraft = Infer<typeof SHAPE>;

export interface EssayRubricInput {
  /** The essay title, or the genre the teacher typed. */
  topic: string;
  subject: string;
  subjectZh: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中. */
  stage: string;
  /** The subject's core competencies, worked out by rule. */
  competencies: string[];
  notes: string;
}

type Dimension = [dimension: string, weight: string, excellent: string, pass: string, developing: string];

interface Genre {
  name: string;
  match: RegExp;
  dimensions: Dimension[];
}

/** The genre a school writes in most, and the one an unrecognised topic falls back to. */
const NARRATIVE: Dimension[] = [
  ["选材与立意", "25%", "选材真实具体，能从平凡的小事中写出自己的感受，中心明确。", "选材较真实，有明确的中心，但感受写得不够深入。", "选材笼统，或与中心关系不大，中心不够明确。"],
  ["结构与条理", "25%", "按事情发展的顺序写，起因、经过和结果清楚，段落分明，过渡自然。", "顺序基本清楚，段落分明，个别地方衔接生硬。", "顺序混乱，段落之间缺少衔接。"],
  ["细节与描写", "30%", "能通过动作、语言、神态、心理和环境描写，把关键的场面写具体。", "有少量描写，主要以叙述为主，场面不够具体。", "以概括叙述为主，缺少具体描写。"],
  ["语言与书写", "20%", "语句通顺，用词准确，标点正确，书写工整。", "语句基本通顺，有少量错别字和标点错误，书写较工整。", "语句不够通顺，错别字和标点错误较多，书写潦草。"],
];

const GENRES: Genre[] = [
  {
    name: "读后感",
    match: /读后感|有感|读.{0,8}后/,
    dimensions: [
      ["读与感的结合", "30%", "简要介绍原文内容，感点明确，能紧扣原文展开。", "有介绍也有感想，但两者结合不够紧密。", "以复述原文为主，或感想与原文脱节。"],
      ["感受与思考", "35%", "感受真实、具体，有自己的思考和联系实际的例子。", "感受较真实，思考不够深入，联系实际较少。", "感受空泛，缺少具体事例。"],
      ["结构与条理", "20%", "引、议、联、结层次清楚，段落分明。", "层次基本清楚，个别段落衔接生硬。", "层次不清，段落之间缺少衔接。"],
      ["语言与书写", "15%", "语言流畅，有感染力，标点正确，书写工整。", "语言通顺，有少量语病，书写较工整。", "语病较多，书写潦草。"],
    ],
  },
  {
    name: "材料作文",
    match: /材料作文|材料/,
    dimensions: [
      ["审题与立意", "35%", "准确把握材料的含义，立意明确、深刻，能从材料出发。", "基本把握材料的含义，立意明确，但不够深入。", "偏离材料的含义，立意不明确。"],
      ["内容与材料", "30%", "内容具体，能恰当引用或化用材料，并有自己的拓展。", "能引用材料，拓展较少，内容较具体。", "照抄材料，或内容与材料脱节。"],
      ["结构与条理", "20%", "结构完整，层次清楚，段落之间衔接自然。", "结构基本完整，个别地方衔接生硬。", "结构不完整，层次不清。"],
      ["语言与书写", "15%", "语言流畅，标点正确，书写工整。", "语言通顺，有少量错别字，书写较工整。", "语病较多，书写潦草。"],
    ],
  },
  {
    name: "书信",
    match: /书信|写信|一封信|给.{1,12}的(一封)?信|给.{1,12}写(一封)?信/,
    dimensions: [
      ["格式与对象", "25%", "称呼、问候、正文、祝语、署名和日期齐全，格式正确，语气符合对象身份。", "格式基本正确，个别要素缺失或位置不当。", "格式错误较多，缺少必要要素。"],
      ["内容与情感", "35%", "内容具体，有明确的事由和真实的情感，能打动读者。", "内容较具体，情感较真实，但略显空泛。", "内容空泛，缺少真情实感。"],
      ["结构与条理", "20%", "一事一段或按主次安排，条理清楚，段落分明。", "条理基本清楚，个别段落衔接生硬。", "条理不清，段落混乱。"],
      ["语言与书写", "20%", "语言得体、流畅，标点正确，书写工整。", "语言通顺，语气基本得体，有少量错别字。", "语言不够得体，错别字较多，书写潦草。"],
    ],
  },
  {
    name: "演讲稿",
    match: /演讲|发言稿|讲话稿|国旗下/,
    dimensions: [
      ["主题与观点", "25%", "主题鲜明，观点明确，有针对性和现实意义。", "主题明确，观点基本清楚，针对性一般。", "主题不鲜明，观点模糊。"],
      ["内容与说服力", "30%", "内容具体，有事例和道理，能打动听众。", "有具体内容，但事例较少，说服力一般。", "内容空泛，缺少事例。"],
      ["结构与听众", "25%", "开头有吸引力，主体层次清楚，结尾有号召力，能与听众互动。", "结构完整，结尾有总结，与听众互动较少。", "结构不完整，缺少开头或结尾。"],
      ["语言与口吻", "20%", "语言口语化，有气势，句式有变化，适合朗读。", "语言通顺，口语化程度一般。", "语言书面化或不通顺，不适合朗读。"],
    ],
  },
  {
    name: "议论文",
    match: /议论文|议论|论说|论点/,
    dimensions: [
      ["观点与立论", "30%", "观点明确、正确，有自己独立的思考，中心论点鲜明。", "观点明确，基本正确，但缺少独立思考。", "观点模糊，或前后不一致。"],
      ["论据与论证", "35%", "论据典型、恰当，能结合事例和道理分析，论证有条理。", "有论据，但以罗列事例为主，分析不足。", "论据与观点脱节，或只有观点没有论据。"],
      ["结构与逻辑", "20%", "提出问题、分析问题、解决问题层次清楚，段落之间有逻辑联系。", "基本分清层次，个别段落衔接不够。", "层次不清，段落之间缺少逻辑联系。"],
      ["语言与书写", "15%", "语言准确、简洁，有说服力，标点正确，书写工整。", "语言通顺，有少量语病，书写较工整。", "语病较多，书写潦草。"],
    ],
  },
  {
    name: "说明文",
    match: /说明文|说明/,
    dimensions: [
      ["说明对象与特征", "25%", "说明对象明确，能抓住事物的特征，介绍准确。", "对象明确，特征基本清楚，个别地方不够准确。", "对象不明确，特征不清楚。"],
      ["说明方法与条理", "35%", "恰当运用举例子、列数字、作比较、打比方等方法，按一定顺序说明，条理清楚。", "能使用一两种说明方法，顺序基本清楚。", "说明方法单一或不当，条理不清。"],
      ["语言与准确性", "25%", "语言准确、平实，必要处有生动的说明，限制性词语使用恰当。", "语言基本准确，个别表述不够严密。", "表述不准确，容易引起误解。"],
      ["结构与书写", "15%", "结构完整，段落分明，标点正确，书写工整。", "结构基本完整，书写较工整。", "结构不完整，书写潦草。"],
    ],
  },
  {
    name: "想象作文",
    match: /想象|童话|科幻|创编/,
    dimensions: [
      ["想象与创意", "35%", "想象奇特而合理，有独创性，能引起读者的兴趣。", "想象较丰富，但有模仿的痕迹，合理性不足。", "想象贫乏，或脱离现实、逻辑混乱。"],
      ["情节与结构", "25%", "情节完整，有起因、经过和结果，叙述有条理。", "情节基本完整，个别地方衔接生硬。", "情节不完整，叙述混乱。"],
      ["形象与描写", "20%", "能通过语言、动作和心理描写，使形象具体可感。", "形象较清楚，描写不够具体。", "形象模糊，缺少描写。"],
      ["语言与书写", "20%", "语言生动，语句通顺，标点正确，书写工整。", "语言通顺，有少量错别字，书写较工整。", "语句不够通顺，错别字较多，书写潦草。"],
    ],
  },
  {
    name: "记叙文",
    match: /记叙文|叙事|写事|写人|写景|状物|故事/,
    dimensions: NARRATIVE,
  },
];

function demo(p: EssayRubricInput): EssayRubricDraft {
  const topic = asString(p.topic, "本次习作").trim() || "本次习作";
  const stage = asString(p.stage, "小学").trim() || "小学";
  const notes = asString(p.notes).trim();
  // The title decides the genre; the notes are only read when the title names none.
  const inTitle = GENRES.find((entry) => entry.match.test(topic));
  const inNotes = inTitle ? undefined : GENRES.find((entry) => entry.match.test(notes));
  const genre = inTitle ?? inNotes;
  const name = genre?.name ?? "记叙文";
  // A word such as 议论 in a longer title is a guess at the genre, so the note names the word it was read from.
  const readFrom = inTitle ? "题目" : "备注";
  const word = genre ? ((inTitle ? topic : notes).match(genre.match)?.[0] ?? "") : "";

  return {
    title: `${topic === name ? name : `《${topic.replace(/[《》]/g, "")}》`}作文评分量表（${name}）`,
    dimensions: (genre?.dimensions ?? NARRATIVE).map(([dimension, weight, excellent, pass, developing]) => ({
      dimension,
      weight,
      excellent,
      pass,
      developing,
    })),
    scoring: `本量表按${stage}习作教学的要求起草。使用时先通读全文，再按各维度逐项对照“优秀”“合格”“尚需努力”三档，写出具体评语；权重只表示各维度的重要程度，本量表不直接换算成分数，是否评分、如何折算由教师按学校要求决定。`,
    checkNote: note(
      genre ? "请结合本单元的习作要求和本班学生的实际水平，调整各维度的表述和权重。" : "",
      genre
        ? `文体是按${readFrom}中的“${word}”判断为${name}的；如果本次习作不是${name}，请按相应文体的要求调整。`
        : "没有识别出文体，暂按记叙文起草；如果本次习作是其他文体，请按相应文体的要求调整。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnEssayRubric = defineCnFeature("cn_essay_rubric", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学语文教师起草一份作文评分量表，输入是作文题目或文体。用简体中文。title 写题目和文体；dimensions 列出四个左右的评分维度，每个维度写 dimension（名称）、weight（权重，合计为 100%）、excellent（优秀）、pass（合格）、developing（尚需努力）三档的具体表现，描述的是作文而不是学生；scoring 说明怎样使用这份量表，并说明量表本身不直接换算成分数。不得引用课标原文或条目编号；checkNote 提醒教师结合本单元习作要求调整，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "那一刻，我长大了",
    subject: "ELA",
    subjectZh: "语文",
    gradeLevel: 5,
    stage: "小学",
    competencies: ["文化自信", "语言运用", "思维能力", "审美创造"],
    notes: "记叙文，写一件事。",
  },
});
