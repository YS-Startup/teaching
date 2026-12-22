import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { joinLines, recordLines } from "./notes";

/**
 * 听评课记录: the record an observer keeps of a lesson they watched, drafted
 * from the observer's own notes. It sets down what was seen and heard under
 * the six dimensions a school observes a lesson by, and the questions the
 * observer wants to raise. It describes the lesson; it does not judge the
 * teacher, and it adds nothing the record does not hold.
 */

const SHAPE = record({
  title: s(),
  overview: s(),
  /** 亮点 */
  highlights: list(),
  /** 建议 */
  suggestions: list(),
  /** 六个观察维度: what was seen, and what to look at next time. */
  dimensions: list(record({ dimension: s(), observation: s(), suggestion: s() })),
  /** 听课中的疑问 */
  questions: list(),
  checkNote: s(),
});

export type LessonObservationDraft = Infer<typeof SHAPE>;

export interface LessonObservationInput {
  /** 听课的课题。 */
  topic: string;
  /** 听课记录：看到和听到的内容。 */
  notes: string;
}

interface Dimension {
  dimension: string;
  keys: RegExp;
  advice: string;
}

const DIMENSIONS: Dimension[] = [
  {
    dimension: "教学目标",
    keys: /目标|课标|核心素养|要求|达成|三维/,
    advice: "可核对本课目标是否在导入和小结中前后呼应。",
  },
  {
    dimension: "教学内容",
    keys: /内容|教材|知识点|例题|文本|素材|练习|习题|资源|重难点/,
    advice: "可核对内容的取舍和重难点的处理是否与目标一致。",
  },
  {
    dimension: "教学方法",
    keys: /方法|方式|策略|讲授|演示|合作|小组|探究|情境|引导|任务|环节|设计/,
    advice: "可核对方法是否留出学生思考、表达和练习的时间。",
  },
  {
    dimension: "课堂互动",
    keys: /互动|提问|回答|举手|讨论|交流|反馈|评价|关注|巡视|参与|发言/,
    advice: "可核对互动是否覆盖不同层次的学生。",
  },
  {
    dimension: "教学效果",
    keys: /效果|掌握|理解|完成|正确|检测|当堂|生成|收获/,
    advice: "可核对当堂练习或检测的反馈是否与目标对应。",
  },
  {
    dimension: "教学基本功",
    keys: /基本功|语言|教态|板书|普通话|语速|节奏|时间|组织|指令|课件|教具|仪态/,
    advice: "可核对板书、语言和课堂节奏是否服务于教学内容。",
  },
];

/** Which dimension a line belongs to when it fits more than one: the one it says most about, then this order. */
const PRIORITY = [0, 4, 3, 2, 1, 5];

/** What an observer of this kind of lesson usually looks at, added to the advice of one dimension. */
const LESSON_TYPES: { match: RegExp; label: string; dimension: string; tip: string }[] = [
  {
    match: /实验|操作|演示/,
    label: "实验课",
    dimension: "教学内容",
    tip: "实验课还可核对器材准备、操作规范和安全提示是否落实。",
  },
  {
    match: /复习|总复习|专题/,
    label: "复习课",
    dimension: "教学内容",
    tip: "复习课还可核对知识结构是否梳理清楚，练习是否分层。",
  },
  {
    match: /习题|练习课|讲评|试卷/,
    label: "习题讲评课",
    dimension: "教学方法",
    tip: "讲评课还可核对错因分析是否到位，是否留出同类题的迁移练习。",
  },
  {
    match: /作文|写作|习作/,
    label: "写作课",
    dimension: "课堂互动",
    tip: "写作课还可核对是否有当堂的写、评、改环节。",
  },
  {
    match: /阅读|古诗|文言|课文|文本/,
    label: "阅读课",
    dimension: "教学内容",
    tip: "阅读课还可核对文本解读是否留有学生自己读、说、议的时间。",
  },
  {
    match: /听说|口语|对话|朗读/,
    label: "听说课",
    dimension: "课堂互动",
    tip: "听说课还可核对开口的机会是否覆盖到大部分学生。",
  },
  {
    match: /计算|解题|应用题|几何|函数|方程/,
    label: "数学课",
    dimension: "教学方法",
    tip: "数学课还可核对例题示范与学生独立练习的时间比例。",
  },
  {
    match: /公开课|示范课|展示课|观摩/,
    label: "公开课",
    dimension: "教学基本功",
    tip: "公开课还可核对时间把控与临场生成的处理。",
  },
  {
    match: /体育|运动|队列/,
    label: "体育课",
    dimension: "教学内容",
    tip: "体育课还可核对场地器材安全和运动负荷。",
  },
  {
    match: /音乐|美术|艺术/,
    label: "艺术课",
    dimension: "教学效果",
    tip: "艺术课还可核对作品或表现的展示与评价方式。",
  },
  {
    match: /信息|编程|计算机/,
    label: "信息科技课",
    dimension: "教学方法",
    tip: "信息科技课还可核对操作示范与学生动手的时间。",
  },
  {
    match: /劳动|实践|项目/,
    label: "实践课",
    dimension: "教学内容",
    tip: "实践课还可核对任务步骤、工具使用和安全要求。",
  },
];

const QUESTION = /[？?]$|疑问|待确认|不清楚/;
const HIGHLIGHT = /亮点|优点|做得好|效果好|有效|成功|精彩|扎实|清晰|充分|到位|恰当|明确|突出|流畅|生动/;
const SUGGESTION = /建议|不妨|若能|改进|不足|欠缺|有待|希望|应当|需要|如果.{0,8}(更|再|多|少)|可以.{0,6}(更|再|多|少)/;

/** The dimension a line says most about, or -1 when it names none. */
function dimensionOf(line: string): number {
  let best = -1;
  let bestCount = 0;
  for (const index of PRIORITY) {
    const count = line.match(new RegExp(DIMENSIONS[index].keys.source, "g"))?.length ?? 0;
    if (count > bestCount) {
      best = index;
      bestCount = count;
    }
  }
  return best;
}

function demo(payload: LessonObservationInput): LessonObservationDraft {
  const p = (payload ?? {}) as LessonObservationInput;
  const topic = asString(p.topic, "本课课题").trim() || "本课课题";
  const record = recordLines(asString(p.notes));

  const highlights: string[] = [];
  const suggestions: string[] = [];
  const questions: string[] = [];
  const other: string[] = [];
  const seen: string[][] = DIMENSIONS.map(() => []);

  for (const line of record) {
    if (QUESTION.test(line)) {
      questions.push(line);
      continue;
    }
    let marked = false;
    if (HIGHLIGHT.test(line)) {
      highlights.push(line);
      marked = true;
    }
    if (SUGGESTION.test(line)) {
      suggestions.push(line);
      marked = true;
    }
    const index = dimensionOf(line);
    if (index >= 0) seen[index].push(line);
    else if (!marked) other.push(line);
  }

  const type = LESSON_TYPES.find((entry) => entry.match.test(topic));
  const dimensions = DIMENSIONS.map((entry, index) => ({
    dimension: entry.dimension,
    observation: seen[index].length > 0 ? joinLines(seen[index]) : "记录中未涉及该维度",
    suggestion: type && type.dimension === entry.dimension ? `${entry.advice}${type.tip}` : entry.advice,
  }));

  const silent = DIMENSIONS.filter((_, index) => seen[index].length === 0).map((entry) => entry.dimension);
  const empty = [
    highlights.length === 0 ? "亮点" : "",
    suggestions.length === 0 ? "建议" : "",
    questions.length === 0 ? "疑问" : "",
  ].filter(Boolean);

  return {
    title: `听评课记录：${topic}`,
    overview: note(
      `本记录围绕“${topic}”一课，整理观察内容共 ${record.length} 条，按六个维度归类如下。`,
      other.length > 0 ? `未归入具体维度的记录：${joinLines(other)}` : "",
    ),
    highlights,
    suggestions,
    dimensions,
    questions,
    checkNote: note(
      "本记录只描述看到和听到的内容，不评价授课教师本人；评课时请以本记录为依据，由教研组共同讨论。",
      record.length > 0
        ? "离线提供方只能按关键词把记录归入各栏目和维度，无法理解内容，请逐条核对归类是否准确。"
        : "备注为空，各栏目没有内容可整理。",
      silent.length > 0 ? `记录中未涉及${silent.join("、")}，相应维度已注明，请补充观察后再用。` : "",
      empty.length > 0 ? `备注中未记录${empty.join("、")}，相应栏目为空。` : "",
      type
        ? `建议一栏已按“${type.label}”的常见观察点补充，请结合本课实际取舍。`
        : "离线提供方没有该课型的常见观察点，建议一栏为通用写法。",
      DRAFT_NOTE,
    ),
  };
}

export const cnLessonObservation = defineCnFeature("cn_lesson_observation", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师整理一份听评课记录，输入是听课课题和听课记录。用简体中文，语言平实。overview 概述本次听课记录的整理范围；highlights 写记录中写明的亮点；suggestions 写记录中写明的建议；dimensions 按教学目标、教学内容、教学方法、课堂互动、教学效果、教学基本功六个维度分别写观察到的内容和后续建议，记录中没有涉及某个维度时，observation 写“记录中未涉及该维度”；questions 写听课中的疑问。只能整理记录中写到的内容，不得增加记录中没有的观察、评价和建议，不得对授课教师本人作评价。checkNote 提醒核对记录与实际课堂是否一致，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "六年级下册《圆的周长》新授课",
    notes: [
      "教师先用生活中的圆形物体引入，学生举例积极。",
      "亮点：教学目标在导入和小结中前后呼应，重难点把握准确。",
      "教材中的例题处理得当，圆的周长与生活的联系讲得清楚。",
      "学生在小组活动中用滚动和绕绳两种方法测量圆的周长，记录认真。",
      "教师巡视时关注到后排学生，个别指导及时。",
      "建议：探究环节时间偏紧，可以把测量方法的交流再留出两分钟。",
      "板书结构清晰，圆的周长公式推导过程完整。",
      "当堂练习五题，学生完成情况较好。",
      "课堂提问多集中在少数学生身上，其他学生发言机会少。",
      "圆的周长与直径的关系，学生是否都自己发现了？",
    ].join("\n"),
  },
});
