import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 口语交际: a speaking activity for a class: the situation, the topics,
 * what is required of the speaker, a rubric for the activity and the steps
 * it runs in. The rubric describes what is looked for in a turn; it gives
 * no mark. The offline provider holds the speaking topics a primary or
 * junior class practises most; for any other topic it gives a general
 * activity and says so.
 */

const SHAPE = record({
  /** 活动名称 */
  title: s(),
  /** 交际情境 */
  situation: s(),
  /** 话题 */
  topics: list(),
  /** 交际要求 */
  requirements: list(),
  /** 评价标准 */
  rubric: list(record({ dimension: s(), lookFor: s() })),
  /** 活动步骤 */
  steps: list(),
  checkNote: s(),
});

export type OralCommunicationDraft = Infer<typeof SHAPE>;

export interface OralCommunicationInput {
  /** The speaking topic, as the teacher typed it. */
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

interface Activity {
  match: RegExp;
  title: string;
  situation: string;
  topics: string[];
  requirements: string[];
  rubric: { dimension: string; lookFor: string }[];
}

/** The more specific topics first, so that “听故事讲故事” is a storytelling activity. */
const ACTIVITIES: Activity[] = [
  {
    match: /讲故事|故事会|民间故事|寓言|历史故事|童话|神话/,
    title: "讲故事",
    situation: "班级故事会：每人讲一个故事，讲清楚，让同学听得明白。",
    topics: ["讲一个民间故事。", "讲一个寓言故事，并说说它的道理。", "讲一个历史故事，说说故事里的人物。"],
    requirements: ["把故事的起因、经过和结果讲清楚。", "注意语气和表情，重要的地方可以放慢速度。", "用上表示先后顺序的词语，如“从前”“后来”“最后”。"],
    rubric: [
      { dimension: "内容", lookFor: "故事完整，主要情节讲清楚了。" },
      { dimension: "表达", lookFor: "声音响亮，语气、表情自然。" },
      { dimension: "条理", lookFor: "用了表示先后顺序的词语，层次清楚。" },
    ],
  },
  {
    match: /倾听|我说你做|听清|认真听/,
    title: "学会倾听",
    situation: "小组交流时，有的同学只顾自己说，没有听清别人的意见。",
    topics: ["听同学讲一件他最开心的事，听完说说你的感受。", "听一段话或一个通知，听后复述主要内容。", "听两位同学的不同意见，说说他们各自的理由。"],
    requirements: ["听的时候看着对方的眼睛，不插话，不做别的事。", "听清对方说的主要意思，听完再发表自己的意见。", "听不明白的地方，等对方说完再提问。"],
    rubric: [
      { dimension: "倾听", lookFor: "注意力在对方身上，不插话。" },
      { dimension: "理解", lookFor: "能说出对方的主要意思。" },
      { dimension: "回应", lookFor: "能针对对方的话说出自己的想法或提出问题。" },
    ],
  },
  {
    match: /自我介绍|介绍自己|名字里的故事/,
    title: "自我介绍",
    situation: "新学期班级里来了新同学，大家互相认识。",
    topics: ["向新同学介绍自己的名字、年龄和爱好。", "讲讲自己名字里的故事。", "说说自己最想让大家了解的一个特点。"],
    requirements: ["说话时看着对方的眼睛，音量适中。", "先说主要信息，再补充一两个细节。", "说完可以加一句“很高兴认识你”。"],
    rubric: [
      { dimension: "内容", lookFor: "主要信息清楚，有一两个具体细节。" },
      { dimension: "表达", lookFor: "声音响亮，语速适中，语句通顺。" },
      { dimension: "礼仪", lookFor: "有礼貌，能看着对方说话。" },
    ],
  },
  {
    match: /打电话|转述|通知/,
    title: "打电话",
    situation: "周末想约同学一起踢足球，需要打电话商量时间。",
    topics: ["打电话约同学一起做一件事。", "打电话向老师请假。", "把老师通知的事情转述给家长听。"],
    requirements: ["先问好、报上自己的名字，再说明打电话的目的。", "听清对方的话，不明白的地方及时问。", "结束前说“再见”，等对方先挂电话。"],
    rubric: [
      { dimension: "内容", lookFor: "把事情说清楚，时间、地点、人物交代明白。" },
      { dimension: "倾听", lookFor: "能听清并回应对方的话。" },
      { dimension: "礼仪", lookFor: "有问候、有告别，用语礼貌。" },
    ],
  },
  {
    match: /商量|请求|帮个忙|劝告|建议|安慰|请教|帮忙/,
    title: "学会商量",
    situation: "班级读书角的书不够分，几位同学想看同一本书。",
    topics: ["和同学商量一件事，各退一步。", "请同学帮一个忙，并说明原因。", "同学遇到不顺心的事时安慰他。"],
    requirements: ["先说清楚自己的想法和理由。", "认真听对方的意见，不打断，不强求。", "用“可以吗”“好不好”“我建议”等商量的语气。"],
    rubric: [
      { dimension: "表达", lookFor: "想法和理由说清楚了。" },
      { dimension: "倾听", lookFor: "能听对方的意见，并作出回应。" },
      { dimension: "态度", lookFor: "语气平和，尊重对方。" },
    ],
  },
  {
    match: /演讲|发言|即兴|国旗下|讲话/,
    title: "演讲",
    situation: "班级举行“我长大了”主题演讲，每人有三分钟时间。",
    topics: ["围绕一个主题发表三分钟演讲。", "就班级里的一件事提出自己的建议。", "在班会上即兴发言，说说自己的看法。"],
    requirements: ["观点明确，开头能吸引听众。", "用具体的事例支持自己的观点。", "结尾有总结或号召，注意语速和停顿。"],
    rubric: [
      { dimension: "观点", lookFor: "观点明确，有针对性。" },
      { dimension: "内容", lookFor: "有具体事例，能支持观点。" },
      { dimension: "表达", lookFor: "声音响亮，语速适中，有停顿和重音。" },
    ],
  },
  {
    match: /辩论|讨论|意见不同|看法不同|该不该/,
    title: "讨论与辩论",
    situation: "班级要决定春游的地点，大家各有各的想法。",
    topics: ["就“春游去哪里”开展讨论，达成一致。", "围绕一个话题进行辩论，正反双方各抒己见。", "意见不同时，说服对方或各退一步。"],
    requirements: ["先听清别人的观点和理由，再发表自己的看法。", "发言时先说观点，再说理由和事例。", "不进行人身攻击，不打断别人。"],
    rubric: [
      { dimension: "观点", lookFor: "观点明确，有理由和事例。" },
      { dimension: "倾听", lookFor: "能听清并回应对方的观点。" },
      { dimension: "态度", lookFor: "尊重不同意见，不强词夺理。" },
    ],
  },
  {
    match: /采访|访谈|调查/,
    title: "采访",
    situation: "学校要出一期校报，小记者要采访一位老师或同学。",
    topics: ["采访一位老师，请他谈谈教学中的故事。", "采访一位同学，请他说说自己的爱好。", "就一个校园问题采访几位同学，整理他们的意见。"],
    requirements: ["采访前拟好两到三个问题，问题要具体。", "提问时有礼貌，认真记录对方的回答。", "采访后整理记录，把有用的内容写下来。"],
    rubric: [
      { dimension: "问题", lookFor: "问题具体、恰当，围绕采访目的。" },
      { dimension: "倾听", lookFor: "认真听并记录，不随意打断。" },
      { dimension: "整理", lookFor: "能整理出采访的主要信息。" },
    ],
  },
  {
    match: /推荐|介绍|好书|电影/,
    title: "推荐与介绍",
    situation: "班级图书角要添新书，请同学推荐一本自己读过的书。",
    topics: ["向同学推荐一本好书。", "介绍一种自己熟悉的物品或一处景点。", "推荐一部电影或一个活动。"],
    requirements: ["说清楚推荐的是什么，它有什么特点。", "用一两个具体的事例说明它好在哪里。", "结尾说出自己的推荐理由或建议。"],
    rubric: [
      { dimension: "内容", lookFor: "对象的特点介绍清楚，有具体事例。" },
      { dimension: "条理", lookFor: "先介绍、再说明理由，层次清楚。" },
      { dimension: "表达", lookFor: "语言流畅，能引起听众的兴趣。" },
    ],
  },
  {
    match: /暑假|寒假|假期|分享|见闻|春游|秋游|游戏|活动|生活/,
    title: "分享我的生活",
    situation: "新学期开始，同学们互相说说假期里最难忘的一件事。",
    topics: ["说一件暑假里最难忘的事。", "说一次难忘的旅行或活动。", "介绍一种自己学会的新本领。"],
    requirements: ["按一定的顺序说清楚事情的起因、经过和结果。", "把最想告诉大家的那个场面说具体。", "注意语气和表情，让听众能听明白。"],
    rubric: [
      { dimension: "内容", lookFor: "事情完整，最精彩的场面说具体了。" },
      { dimension: "条理", lookFor: "用了表示先后顺序的词语，层次清楚。" },
      { dimension: "表达", lookFor: "声音响亮，语气自然，有表情。" },
    ],
  },
];

/** The steps any of the activities runs in. */
const STEPS = [
  "课前准备：教师说明交际情境和话题，学生思考自己要说什么。",
  "示范引路：教师或一段录音示范，再一起讨论“好在哪里”。",
  "小组练习：四人一组轮流说，其余同学当听众，练习倾听。",
  "全班交流：每组推选一名同学在全班说，同学和教师提出具体的建议。",
  "总结提升：对照评价标准回顾自己的表现，说说下次可以改进的一点。",
];

function demo(p: OralCommunicationInput): OralCommunicationDraft {
  const topic = asString(p.topic, "本次口语交际").trim() || "本次口语交际";
  const notes = asString(p.notes).trim();
  // The topic decides the activity; the notes are only read when the topic names none.
  const activity = ACTIVITIES.find((entry) => entry.match.test(topic)) ?? ACTIVITIES.find((entry) => entry.match.test(notes));

  if (activity) {
    return {
      title: activity.title,
      situation: activity.situation,
      topics: [...activity.topics],
      requirements: [...activity.requirements],
      rubric: activity.rubric.map((entry) => ({ ...entry })),
      steps: [...STEPS],
      checkNote: note(
        "请结合本单元口语交际的要求和本班学生的实际水平，调整话题、要求和评价标准；评价标准只描述表现，不给分数。",
        notes ? "离线提供方无法使用您填写的备注。" : "",
        DRAFT_NOTE,
      ),
    };
  }

  return {
    title: `《${topic.replace(/[《》]/g, "")}》`,
    situation: `围绕“${topic}”，创设一个真实的交际情境，让学生有话可说、有对象可交流。`,
    topics: [
      `说一说自己经历过的与“${topic}”有关的一件事。`,
      `说一说自己对“${topic}”的看法和理由。`,
      `就“${topic}”向同学提一个问题，并请他回答。`,
    ],
    requirements: [
      "说话时看着对方的眼睛，音量适中，语速不快不慢。",
      "把话说清楚、说完整，先说主要意思，再补充细节。",
      "认真听别人说，不插话，听完再发表自己的意见。",
    ],
    rubric: [
      { dimension: "表达", lookFor: "把主要意思说清楚了，语句通顺。" },
      { dimension: "倾听", lookFor: "认真听，不插话，能回应对方的话。" },
      { dimension: "礼仪", lookFor: "音量适中，有礼貌，尊重对方。" },
    ],
    steps: [...STEPS],
    checkNote: note(
      "离线提供方没有收录这个话题，以上是通用的口语交际活动；请结合本单元的要求和学生的实际生活，调整情境和话题。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnOralCommunication = defineCnFeature("cn_oral_communication", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学语文教师起草一份口语交际活动设计，输入是交际话题。用简体中文。title 写活动名称；situation 写一个真实的交际情境；topics 写三个话题；requirements 写三条对说话和倾听的要求；rubric 列出三个评价维度，每个维度写 dimension 和 lookFor，只描述表现，不给分数；steps 写活动的五个步骤。不得引用课标原文或条目编号；checkNote 提醒教师结合本单元要求调整，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "学会倾听",
    subject: "ELA",
    subjectZh: "语文",
    gradeLevel: 5,
    stage: "小学",
    competencies: ["文化自信", "语言运用", "思维能力", "审美创造"],
    notes: "",
  },
});
