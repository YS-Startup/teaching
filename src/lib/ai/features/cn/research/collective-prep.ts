import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { recordLines } from "./notes";

/**
 * 集体备课纪要: the minutes of a teaching-research group's collective
 * preparation meeting, drafted from the record of the discussion. The notes
 * are that record: what was discussed, what people said, what was agreed and
 * who does what by when. The minutes set down what was said; they do not
 * decide it, and they add no agenda, duty or deadline the record does not hold.
 */

const SHAPE = record({
  title: s(),
  /** 议题 */
  topics: list(),
  /** 发言要点 */
  points: list(),
  /** 达成的一致意见 */
  consensus: list(),
  /** 分工: what is to be done, by which role or person, by when. */
  duties: list(record({ item: s(), owner: s(), due: s() })),
  /** 后续安排 */
  followUp: list(),
  checkNote: s(),
});

export type CollectivePrepDraft = Infer<typeof SHAPE>;

export interface CollectivePrepInput {
  /** 本次集体备课的主题。 */
  topic: string;
  /** 讨论记录：议题、发言、共识、分工和后续安排。 */
  notes: string;
}

/** The agenda a group most often works through for a kind of lesson, used only when the record names no agenda. */
const AGENDA: { match: RegExp; label: string; topics: string[] }[] = [
  {
    match: /新授|新课|新授课|第一课时/,
    label: "新授课",
    topics: ["本课教学目标与重难点的确定", "教学环节与时间分配", "例题、练习与作业的分工"],
  },
  {
    match: /复习|总复习|专题复习|期末复习/,
    label: "复习课",
    topics: ["复习范围与知识清单", "典型例题与易错题的取舍", "分层练习与过关标准"],
  },
  {
    match: /习题|练习课|讲评|试卷|作业/,
    label: "习题与作业",
    topics: ["练习题的选择与改编", "批改与反馈方式", "错题的归因与后续安排"],
  },
  {
    match: /实验|操作|演示/,
    label: "实验课",
    topics: ["实验目标与器材准备", "实验步骤与安全要求", "实验记录与结论的写法"],
  },
  {
    match: /公开课|示范课|展示课|观摩/,
    label: "公开课",
    topics: ["公开课的教学设计思路", "课堂观察的重点与分工", "课后评议的要点"],
  },
  {
    match: /单元|整体|大单元|项目/,
    label: "单元整体设计",
    topics: ["单元整体目标与课时安排", "各课时之间的衔接", "单元评价与作业设计"],
  },
  {
    match: /作文|写作|习作|阅读|古诗|文言|识字|写字/,
    label: "语文教学",
    topics: ["文本解读与教学重点", "读写结合的活动设计", "评价标准与批改方式"],
  },
  {
    match: /听说|口语|对话|朗读/,
    label: "听说教学",
    topics: ["情境与语料的选择", "听说活动的组织方式", "评价方式与个别辅导"],
  },
  {
    match: /计算|解题|应用题|几何|函数|方程/,
    label: "数学教学",
    topics: ["例题与练习的梯度", "解题思路的呈现方式", "常见错误的预防与纠正"],
  },
  {
    match: /分层|学困|后进|辅导|转化/,
    label: "分层与辅导",
    topics: ["学情分析与分层目标", "辅导内容与时间安排", "进步的评价方式"],
  },
  {
    match: /衔接|入学|开学/,
    label: "衔接教学",
    topics: ["衔接阶段的学生特点", "习惯培养的重点", "家校配合的方式"],
  },
  {
    match: /劳动|实践|综合实践/,
    label: "实践教学",
    topics: ["任务目标与真实情境", "实施步骤与安全", "成果展示与评价"],
  },
];

const GENERAL_AGENDA = ["教学目标与重难点", "教学环节与练习安排", "作业与后续工作"];

const TOPIC_LINE = /^(议题|主题|中心议题)[^：:]{0,4}[：:]\s*/;
const DUTY = /负责|承担|分工|牵头|交由|由.{1,10}(负责|完成|整理|准备|命制|撰写|汇总|上传|提供)/;
const CONSENSUS = /共识|一致|同意|确定|决定|统一|达成|商定/;
const FOLLOW_UP = /跟进|后续|下次|复查|回头|待办|补充|再议|延期|下一次|会后/;

/** Words that stand in front of a name in a record and are not part of it. */
const BEFORE_NAME = [
  "班主任",
  "组长",
  "教师",
  "主任",
  "年级组",
  "备课组",
  "教研组",
  "体育",
  "音乐",
  "美术",
  "英语",
  "数学",
  "语文",
  "物理",
  "化学",
  "生物",
  "历史",
  "地理",
  "政治",
  "信息",
  "科学",
  "劳动",
  "心理",
  "今天",
  "明天",
  "昨天",
  "后天",
  "本周",
  "下周",
  "会上",
  "会议",
  "这项",
  "这件事",
  "工作",
  "任务",
  "决定",
  "同意",
  "安排",
  "确认",
  "讨论",
  "教研组长",
  "备课组长",
  "年级组长",
  "主备教师",
  "任课教师",
  "科任教师",
  "全体",
  "各位",
  "所有",
  "每位",
  "青年",
  "骨干",
  "实习",
  "交由",
  "交给",
  "由",
  "请",
  "让",
  "和",
  "与",
  "及",
  "以及",
  "并",
  "同时",
  "另外",
];

const DUE = /(本|下|这)?周[一二三四五六日天末](前|之前|内|下班前)?|\d{1,2}月\d{1,2}日(前|之前)?|月底|月初|学期末|期末|下周|本周|两周内|一周内|三天内|会后|散会前|当天|次日|\d{1,2}天内/;

/** The person a line names, when it names one; empty when it only names a role. */
function personIn(line: string): string {
  const match = /([\u4e00-\u9fa5]{1,6}老师)/.exec(line);
  if (!match) return "";
  let name = match[1];
  // A role or a lead-in in front of the name is not part of it: keep what follows the last one.
  // A single character is only stripped at the start, so that a name such as 王和 is not cut.
  for (let cut = true; cut; ) {
    cut = false;
    for (const word of BEFORE_NAME) {
      const at = name.indexOf(word);
      if (at < 0 || at + word.length >= name.length) continue;
      if (word.length === 1 && at !== 0) continue;
      name = name.slice(at + word.length);
      cut = true;
      break;
    }
  }
  // More than three characters before 老师 is not a name this can read with confidence.
  return name.length >= 3 && name.length <= 5 ? name : "";
}

/** Who a line hands the work to: the person it names, else the role it names, else the teacher who prepared the lesson. */
function ownerOf(line: string): string {
  const named = personIn(line);
  if (named) return named;
  const handed = /(?:由|交由|请|让)([\u4e00-\u9fa5]{2,5}?)(?:负责|牵头|承担|完成|整理|准备)/.exec(line);
  if (handed && !/^(备课组|教研组|教研组长|备课组长|年级组|全体|各位|大家|组内)/.test(handed[1])) return handed[1];
  if (/组长/.test(line)) return "教研组长";
  if (/备课组|教研组|组内|集体/.test(line)) return "备课组";
  return "主备教师";
}

/** The deadline a line states, or a note that it states none. */
function dueOf(line: string): string {
  const match = DUE.exec(line);
  return match ? match[0] : "备注中未注明期限";
}

function demo(payload: CollectivePrepInput): CollectivePrepDraft {
  const p = (payload ?? {}) as CollectivePrepInput;
  const topic = asString(p.topic, "本次备课主题").trim() || "本次备课主题";
  const record = recordLines(asString(p.notes));

  const topics: string[] = [];
  const points: string[] = [];
  const consensus: string[] = [];
  const duties: { item: string; owner: string; due: string }[] = [];
  const followUp: string[] = [];

  for (const line of record) {
    if (TOPIC_LINE.test(line)) topics.push(line.replace(TOPIC_LINE, "") || line);
    else if (DUTY.test(line)) duties.push({ item: line, owner: ownerOf(line), due: dueOf(line) });
    else if (CONSENSUS.test(line)) consensus.push(line);
    else if (FOLLOW_UP.test(line)) followUp.push(line);
    else points.push(line);
  }

  const agenda = AGENDA.find((entry) => entry.match.test(topic));
  const agendaUsed = topics.length === 0;
  const missing = [
    points.length === 0 ? "发言要点" : "",
    consensus.length === 0 ? "一致意见" : "",
    duties.length === 0 ? "分工" : "",
    followUp.length === 0 ? "后续安排" : "",
  ].filter(Boolean);
  const undated = duties.filter((duty) => duty.due === "备注中未注明期限").length;

  return {
    title: `集体备课纪要：${topic}`,
    topics: agendaUsed ? (agenda ? agenda.topics : GENERAL_AGENDA) : topics,
    points,
    consensus,
    duties,
    followUp,
    checkNote: note(
      "纪要只记录讨论中说过的话，不替教研组作决定；请核对议题、一致意见、分工和期限是否与实际讨论一致。",
      agendaUsed
        ? agenda
          ? `备注中未写明议题，议题一栏按“${agenda.label}”的常见框架填写，请按本次讨论的实际内容改写。`
          : "备注中未写明议题，离线提供方也没有该主题的常见框架，议题一栏为通用写法，请按本次讨论的实际内容改写。"
        : "",
      missing.length > 0 ? `备注中未记录${missing.join("、")}，相应栏目为空，请补充后再用。` : "",
      undated > 0 ? `分工中有 ${undated} 项未注明期限，请补充。` : "",
      record.length > 0
        ? "离线提供方只能按关键词把备注分到各栏目，无法理解内容，请逐条核对归类。"
        : "备注为空，各栏目没有内容可整理。",
      DRAFT_NOTE,
    ),
  };
}

export const cnCollectivePrep = defineCnFeature("cn_collective_prep", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教研组整理一份集体备课纪要，输入是备课主题和讨论记录。用简体中文，语言平实。topics 列出本次讨论的议题；points 概括各位教师的发言要点；consensus 写讨论中达成的一致意见；duties 逐项写明要做的事、由谁负责和完成期限，owner 写备注中出现的姓名或岗位（如主备教师、教研组长、备课组），备注中没有写明由谁负责时写“待定”，due 写备注中的期限，备注中没有写明期限时写“待定”；followUp 写后续安排。只能整理记录中写到的内容，不得增加记录中没有的议题、意见、分工和期限，不得替教研组作决定。checkNote 提醒核对纪要与实际讨论是否一致，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "五年级下册《分数的意义和性质》单元复习课",
    notes: [
      "议题：复习范围与知识清单",
      "议题：典型例题与易错题的取舍",
      "张老师：学生在通分和约分时仍然混淆，练习里这类题要多留两题。",
      "李老师：复习课时间紧，建议先梳理知识结构，再做两组分层练习。",
      "一致同意复习课按“知识梳理—分层练习—当堂过关”三个环节进行。",
      "由张老师负责整理本单元知识清单和易错题，周五前完成。",
      "由备课组统一命制当堂过关练习，下周三前完成。",
      "会后请教研组长复查练习的难度和题量。",
      "下次教研时交流各班过关情况。",
    ].join("\n"),
  },
});
