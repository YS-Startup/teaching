import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { NOTES_UNUSED, pick, topicOf } from "./offline";

/**
 * 家访提纲: what a homeroom teacher asks and says when visiting a family at
 * home. The offline answer holds an outline for the usual reasons for a
 * visit and composes a general one from the topic for anything else. The
 * cautions are the same in every answer: make an appointment, go in pairs,
 * do not raise sensitive matters in front of the child, and keep the
 * family's privacy.
 */

const SHAPE = record({
  title: s(),
  purpose: s(),
  questions: list(),
  talkingPoints: list(),
  recordFields: list(),
  cautions: list(),
  checkNote: s(),
});

export type HomeVisitOutlineDraft = Infer<typeof SHAPE>;

export interface HomeVisitOutlineInput {
  topic: string;
  notes: string;
}

interface Visit {
  keys: string[];
  purpose: string;
  questions: string[];
  talkingPoints: string[];
}

const VISITS: Visit[] = [
  {
    keys: ["常规", "开学", "新生", "普访", "初次", "第一次"],
    purpose: "与家长建立联系，了解孩子在家里的基本情况，听取家长对学校的期望。",
    questions: [
      "孩子在家里最愿意做什么？最近有没有什么让他高兴或烦恼的事？",
      "孩子的作息和饮食习惯是怎样的？晚上一般几点睡觉？",
      "家里对孩子的学习有什么期望？有没有需要学校配合的地方？",
    ],
    talkingPoints: [
      "介绍学校的作息、作业和校规，让家长知道学校的做法和理由。",
      "说说孩子在学校的优点和适应情况，先让家长放心。",
      "了解家里的联系方式和沟通习惯，约定以后怎么联系。",
    ],
  },
  {
    keys: ["学业", "成绩", "作业", "学习困难", "跟不上", "偏科", "退步"],
    purpose: "了解孩子在家学习的实际情况，和家长一起找原因、商量可以做的调整。",
    questions: [
      "孩子在家做作业时，是什么时间、什么环境下做的？一般需要多久？",
      "遇到不会的题，孩子会怎么办？会不会主动问？",
      "孩子最近对哪门学科最有兴趣，对哪门最没有信心？",
      "家里有没有关注过孩子的作业和成绩？通常是怎么说的？",
    ],
    talkingPoints: [
      "把成绩的变化如实告诉家长，同时说明孩子的努力和已有的进步，不只谈分数。",
      "不把原因归结为孩子“不用功”或家长“不负责”，一起找具体可以改的地方。",
      "商量一两件家里能做的事（如固定的作业时间、安静的角落），不一次提太多要求。",
    ],
  },
  {
    keys: ["行为", "纪律", "习惯", "违纪", "表现", "打架", "违规"],
    purpose: "就孩子在校的具体行为与家长沟通，听取家长的看法，共同约定改进的办法。",
    questions: [
      "孩子在家里有没有类似的行为？家长以前是怎么处理的？",
      "孩子最近有没有什么心事，或者家里发生了什么事？",
      "孩子平时和谁最亲近？遇到事情愿意跟谁说？",
    ],
    talkingPoints: [
      "只说具体发生的事，不给孩子的性格或品行下结论，不给孩子贴标签。",
      "先听家长的说法和困难，再一起商量办法；不要让家长觉得学校在告状。",
      "把改进的目标定小一点、具体一点，并约定回访的时间。",
    ],
  },
  {
    keys: ["情绪", "心理", "心情", "厌学", "状态", "沉默", "低落"],
    purpose: "了解孩子近期的情绪状态和可能的原因，商量家里可以怎样支持，必要时联系学校的心理辅导室。",
    questions: [
      "孩子最近在家里的情绪怎么样？有没有说不想上学或不愿意说话的时候？",
      "这种情况持续多久了？有没有明显的变化？",
      "家里最近有没有发生什么变化（搬家、家人住院、父母争吵等）？",
      "孩子有没有说过让自己担心的话？",
    ],
    talkingPoints: [
      "先表达关心，不把孩子的情绪问题说成“矫情”或“想太多”。",
      "不在家访时给孩子的情绪状态下结论或作诊断，只描述观察到的情况。",
      "说明学校的心理辅导室可以提供帮助，必要时一起商量转介；如有安全风险，立即按学校的流程处理。",
    ],
  },
  {
    keys: ["缺席", "生病", "健康", "身体", "请假", "受伤"],
    purpose: "了解孩子缺席或身体不适的原因，关心恢复的情况，商量返校后的安排。",
    questions: [
      "孩子这次生病或受伤的情况怎么样？医生有没有说要休息多久？",
      "在家休息期间，学习上有没有需要学校配合的地方？",
      "返校后孩子在生活和学习上需要什么照顾？",
    ],
    talkingPoints: [
      "先关心孩子的身体，再谈学习。",
      "把学校的要求（请假手续、复课证明）说清楚，不让家长为难。",
      "商量返校后的补课和照顾办法，让家长知道学校会接住孩子。",
    ],
  },
  {
    keys: ["家庭困难", "资助", "贫困", "留守", "单亲", "离异", "特殊", "困难"],
    purpose: "了解家庭的实际困难，介绍学校可以提供的帮助，商量具体的支持办法。",
    questions: [
      "家里目前最困难的是什么？孩子最需要的是什么？",
      "孩子平时由谁照顾？照顾的人有没有需要学校配合的地方？",
      "孩子知道家里的情况吗？他自己是怎么想的？",
    ],
    talkingPoints: [
      "以尊重的态度了解情况，不评判家庭，不让孩子因为家庭情况被区别对待。",
      "把学校现有的资助和帮助渠道如实介绍给家长，不承诺学校做不到的事。",
      "不在孩子面前谈家庭困难，也不在班级里公开任何一名同学的家庭情况。",
    ],
  },
  {
    keys: ["毕业", "升学", "志愿", "中考", "高考", "出路"],
    purpose: "和家长一起分析孩子的升学选择和准备情况，商量接下来的安排。",
    questions: [
      "孩子自己对升学有什么想法？家里是怎么考虑的？",
      "孩子目前在学习上最担心的是什么？",
      "在志愿和学校选择上，家里有没有已经了解的信息？",
    ],
    talkingPoints: [
      "把学校的升学安排和时间节点说清楚，让家长心里有数。",
      "尊重孩子和家庭的意愿，不替家庭作决定，只提供信息和建议。",
      "提醒家长关注孩子的身体和情绪，升学不是唯一的目标。",
    ],
  },
  {
    keys: ["进步", "表扬", "优点", "优秀", "表现好", "闪光"],
    purpose: "向家长反馈孩子在校的进步和优点，了解这些变化在家里的表现。",
    questions: [
      "孩子在家里有没有表现出类似的变化？",
      "孩子最近对什么最感兴趣？有没有主动说起学校的事？",
      "家里有没有什么想对学校说的？",
    ],
    talkingPoints: [
      "把孩子的进步说具体：做了什么、有什么变化，而不是笼统地夸。",
      "请家长也说说孩子在家里的优点，让家校看到的是同一个孩子。",
      "提醒家长不要把表扬变成新的压力，孩子需要的是被看见，而不是被比较。",
    ],
  },
  {
    keys: ["网络", "手机", "电子产品", "上网", "游戏"],
    purpose: "了解孩子在家使用电子产品的情况，和家长商量一致的做法。",
    questions: [
      "孩子在家每天用手机或电脑多久？主要用来做什么？",
      "家里对使用电子产品有没有约定？执行得怎么样？",
      "孩子有没有因为电子产品的事和家里发生争执？",
    ],
    talkingPoints: [
      "先了解情况，不把责任推给家庭，也不把问题简单归因于“手机”。",
      "和家里商量一致的规则：时间、场合、内容，并请家长一起执行。",
      "提醒家长以身作则，并关注孩子使用电子产品背后的需要（陪伴、放松、成就感）。",
    ],
  },
];

const COMMON_QUESTIONS = [
  "孩子在家最愿意做什么？最近有没有什么让他高兴或烦恼的事？",
  "您觉得孩子最近最大的变化是什么？",
  "关于孩子的学习和生活，您最希望学校知道的是什么？",
];

const COMMON_TALKING_POINTS = [
  "先说孩子的优点和进步，再谈需要改进的地方。",
  "多听家长的说法，不急着下结论，不把孩子的表现归因于家长或家庭。",
  "一次家访只谈一两个重点，不把问题一次全部抛出。",
];

const RECORD_FIELDS = [
  "家访的时间、地点和参与人员",
  "家访的目的和主要内容",
  "家长对孩子的描述和家里的情况（尽量用原话，不加评价）",
  "双方商定的做法、由谁负责和回访时间",
  "需要学校跟进的事项",
];

const CAUTIONS = [
  "家访前先与家长电话或微信预约，征得同意后再确定时间，不搞突然到访。",
  "尽量由两位教师同行（班主任和任课教师或年级组长），既是对教师的保护，也是对家庭的尊重。",
  "不在孩子面前谈论敏感问题（如家庭矛盾、父母离异、经济困难、孩子的过错），需要谈时请孩子回避或另约时间。",
  "保护家庭隐私：家访记录只存放在学校指定的地方，不在办公室、走廊或家长群里议论，不向无关人员透露。",
  "家访时间不宜过长，以一小时左右为宜；不收受家长的礼品或现金。",
  "不在家访中承诺学校无法做到的事（如分班、评优、特殊照顾）。",
];

function demo(p: HomeVisitOutlineInput): HomeVisitOutlineDraft {
  const topic = topicOf(p.topic);
  const notes = asString(p.notes).trim();
  const visit = pick(topic, VISITS);

  return {
    title: `“${topic}”家访提纲`,
    purpose: visit
      ? visit.purpose
      : `围绕“${topic}”与家长沟通：了解孩子在家的情况，听取家长的看法，商量家校可以一起做的事。`,
    questions: [
      ...(visit ? visit.questions : [`关于“${topic}”，孩子在家里是怎么说的、怎么做的？`]),
      ...COMMON_QUESTIONS,
    ],
    talkingPoints: [
      ...(visit ? visit.talkingPoints : [`把学校在“${topic}”方面的做法和理由说清楚，听听家长的意见。`]),
      ...COMMON_TALKING_POINTS,
    ],
    recordFields: RECORD_FIELDS,
    cautions: CAUTIONS,
    checkNote: note(
      "请结合本班和这位学生家庭的实际情况调整问题；家访记录涉及家庭隐私，请按学校规定妥善保管。",
      visit ? "" : `离线提供方没有“${topic}”的现成提纲，以上是通用提纲，请按本次家访的目的补充。`,
      notes ? NOTES_UNUSED : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnHomeVisitOutline = defineCnFeature("cn_home_visit_outline", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学班主任起草一份家访提纲，家访的目的由输入给出。用简体中文，语气具体、得体。purpose 用一两句话写这次家访的目的；questions 写五到七个要问家长的问题，多用开放式提问；talkingPoints 写三到五条要向家长说明或商量的要点；recordFields 写家访记录应包含的项目；cautions 必须写明：家访前先预约并征得家长同意、尽量由两位教师同行、不在孩子面前谈论敏感问题、保护家庭隐私。不得给孩子贴标签，不得把孩子的表现归因于家长或家庭，不得引用或编造文件原文和条目编号；checkNote 提醒教师结合家庭实际调整问题并妥善保管记录，并说明这是 AI 草稿。",
  demo,
  sample: { topic: "学习困难", notes: "孩子最近作业经常不交，课堂上注意力不集中。" },
});
