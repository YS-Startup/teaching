import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { NOTES_UNUSED, pick, topicOf } from "./offline";

/**
 * 美育活动: an activity in aesthetic education, with the stages of the
 * activity, what the class looks for in the work and how it is shown. The
 * offline answer holds the activities a school usually runs and composes a
 * general one from the topic for anything else. The criteria judge the work
 * and the taking part, never the student.
 */

const SHAPE = record({
  title: s(),
  /** 环节: each stage of the activity and what happens in it. */
  activities: list(record({ stage: s(), content: s() })),
  criteria: list(),
  display: s(),
  checkNote: s(),
});

export type AestheticActivityDraft = Infer<typeof SHAPE>;

export interface AestheticActivityInput {
  topic: string;
  /** The class's subject as the school stores it. */
  subject: string;
  /** The subject's name in Chinese, worked out by rule. */
  subjectZh: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中, worked out by rule from the grade. */
  stage: string;
  /** The subject's core competencies, worked out by rule. Empty when the subject is not in the table. */
  competencies: string[];
  notes: string;
}

interface Activity {
  keys: string[];
  stages: { stage: string; content: string }[];
  criteria: string[];
  display: string;
}

const ACTIVITIES: Activity[] = [
  {
    keys: ["书法", "毛笔", "硬笔", "写字", "楷书", "字"],
    stages: [
      { stage: "欣赏", content: "展示几幅不同书体的作品图片（由教师提供），请同学说说看到了什么、有什么感受。" },
      { stage: "讲解", content: "教师示范基本笔画以及坐姿、握笔方法，同学跟着做一遍。" },
      { stage: "创作", content: "每位同学写一幅字（一个字或一句诗），教师巡视指导，鼓励同学注意字的结构和笔画。" },
      { stage: "展示评议", content: "把作品贴在展示栏，请同学互相说说喜欢哪一幅、为什么，并提出一条改进建议。" },
    ],
    criteria: [
      "能说出自己写的是什么字、想表达什么。",
      "写字时坐姿和握笔正确，笔画基本规范。",
      "在评议时尊重同学的表达，不贬低、不比较。",
      "能根据建议修改一次自己的作品。",
    ],
    display: "把作品贴在教室的展示栏，注明班级；是否署名由同学自己决定。",
  },
  {
    keys: ["绘画", "美术", "水彩", "国画", "素描", "画"],
    stages: [
      { stage: "欣赏", content: "展示不同题材和画法的作品图片，请同学说说每幅画给自己印象最深的地方。" },
      { stage: "讲解", content: "教师示范构图、配色和基本笔法，同学用简单的线条和颜色试一试。" },
      { stage: "创作", content: "每位同学画一幅画，主题自定或由教师给出；教师巡视，鼓励同学用自己的方式表达。" },
      { stage: "展示评议", content: "把作品展示出来，请同学说说从别人的画里看到了什么，并提出一条建议。" },
    ],
    criteria: [
      "画面完整，能看出想表现的内容。",
      "用色和构图有自己的想法，不照搬别人的作品。",
      "作画过程专注，能坚持完成。",
      "评议时尊重同学的表达，能根据建议修改一次。",
    ],
    display: "把作品贴在教室或走廊的展示栏，注明班级；可以请作者写一句创作说明。",
  },
  {
    keys: ["合唱", "音乐", "歌", "唱歌", "声乐"],
    stages: [
      { stage: "欣赏", content: "听一遍合唱作品，请同学说说听到了什么、有什么感受。" },
      { stage: "讲解", content: "教师讲解气息、咬字和声部配合的基本要求，分声部练习。" },
      { stage: "排练", content: "全班分声部排练，注意音准、节奏和声音的整齐；教师逐句指导。" },
      { stage: "展示评议", content: "完整演唱一遍，请同学说说哪里配合得好、哪里还可以改进。" },
    ],
    criteria: [
      "能按声部准确演唱，音准和节奏基本正确。",
      "声音整齐，能听出和其他声部的配合。",
      "排练时专注，能听取指挥和同伴的建议。",
      "能说出这次排练中改进最大的一处。",
    ],
    display: "在班会、家长会或学校活动中演唱，或录成音频在班级里分享。",
  },
  {
    keys: ["京剧", "戏曲", "脸谱", "唱腔", "昆曲", "地方戏", "曲艺"],
    stages: [
      { stage: "欣赏", content: "观看一段京剧或其他地方戏的片段，请同学说说看到了什么、听到了什么。" },
      { stage: "讲解", content: "教师或请来的老师讲解行当、脸谱和基本动作，并做示范。" },
      { stage: "体验", content: "同学跟着学几个基本动作或一段唱腔，分组练习。" },
      { stage: "展示评议", content: "各组展示学到的片段，请同学说说哪个动作最像、为什么。" },
    ],
    criteria: [
      "能说出戏曲的一个基本特点（如行当、脸谱、唱腔）。",
      "体验时认真模仿，能完成一两个基本动作。",
      "欣赏时专注，尊重演员和同学的表演。",
      "能说出这次体验中印象最深的一点。",
    ],
    display: "在班级活动中展示学到的片段，或把脸谱作品贴在展示栏。",
  },
  {
    keys: ["舞蹈", "跳舞", "民族舞", "形体"],
    stages: [
      { stage: "欣赏", content: "观看一段舞蹈视频，请同学说说动作和音乐有什么关系。" },
      { stage: "讲解", content: "教师示范基本步伐和手位，讲解节奏和身体的配合。" },
      { stage: "排练", content: "全班或分组学习一个简单的舞蹈片段，注意节奏和整齐。" },
      { stage: "展示评议", content: "分组展示，请同学说说哪个动作最整齐、哪里可以改进。" },
    ],
    criteria: [
      "能跟上音乐的节奏完成基本动作。",
      "动作基本整齐，能与同伴配合。",
      "排练时专注，愿意接受指导。",
      "能说出这次活动中自己的一个进步。",
    ],
    display: "在班会或学校活动中表演，或录成视频在班级里分享。",
  },
  {
    keys: ["剪纸", "窗花", "民间艺术", "非遗", "陶艺", "泥塑", "编织"],
    stages: [
      { stage: "欣赏", content: "展示剪纸或其他民间艺术的作品图片，请同学说说看到了什么图案、有什么寓意。" },
      { stage: "讲解", content: "教师示范基本折法和剪法，讲解对称和纹样的规律。" },
      { stage: "创作", content: "每位同学做一件作品，教师巡视指导，注意用剪安全。" },
      { stage: "展示评议", content: "把作品贴在窗户或展示栏，请同学说说喜欢哪一件、为什么。" },
    ],
    criteria: [
      "能说出作品的图案和想表达的寓意。",
      "纹样基本对称、完整，作品牢固。",
      "使用剪刀等工具时注意安全，用完放回原处。",
      "评议时尊重同学的作品，能提出一条建议。",
    ],
    display: "把作品贴在教室窗户或展示栏，注明班级和作者（是否署名由同学自己决定）。",
  },
  {
    keys: ["摄影", "拍照", "摄像", "影像"],
    stages: [
      { stage: "欣赏", content: "展示一组校园摄影作品，请同学说说每张照片最打动自己的地方。" },
      { stage: "讲解", content: "教师讲解构图、光线和主题的基本方法，同学用手机或相机试拍几张。" },
      { stage: "创作", content: "每位同学拍摄一组照片，主题自定或由教师给出；不拍摄同学的正脸和私人空间。" },
      { stage: "展示评议", content: "把照片投屏展示，请同学说说从照片里看到了什么，并提出一条建议。" },
    ],
    criteria: [
      "照片有明确的主题，能看出想表现什么。",
      "构图和光线基本合理。",
      "拍摄时尊重他人，不拍他人的正脸和私人空间。",
      "能根据建议重拍或修改一张照片。",
    ],
    display: "把照片打印或投屏在班级展示，注明拍摄者和主题。",
  },
  {
    keys: ["朗诵", "诗歌", "诗词", "朗读", "演讲"],
    stages: [
      { stage: "欣赏", content: "听一遍朗诵作品，请同学说说听到了什么、有什么感受。" },
      { stage: "讲解", content: "教师讲解停顿、重音和情感的处理，示范一段。" },
      { stage: "练习", content: "每位同学选择一段作品练习，注意吐字、停顿和情感；同桌互相提建议。" },
      { stage: "展示评议", content: "请几位同学在全班朗诵，请同学说说谁的朗诵最打动自己、为什么。" },
    ],
    criteria: [
      "吐字清楚，停顿和重音基本正确。",
      "能体会作品的感情，朗诵时有相应的语气。",
      "练习时专注，能听取同桌的建议。",
      "评议时尊重同学的表达，不嘲笑。",
    ],
    display: "在班会或学校活动中朗诵，或把录音在班级里分享。",
  },
  {
    keys: ["器乐", "乐器", "古筝", "二胡", "钢琴", "笛子"],
    stages: [
      { stage: "欣赏", content: "听一段器乐演奏，请同学说说听到了什么、想到了什么。" },
      { stage: "讲解", content: "教师或请来的老师介绍乐器的构造和基本演奏方法，并做示范。" },
      { stage: "体验", content: "同学在指导下尝试演奏几个简单的音或一段旋律。" },
      { stage: "展示评议", content: "请几位同学演奏，请同学说说听到了什么、哪里可以改进。" },
    ],
    criteria: [
      "能说出乐器的一个基本特点。",
      "体验时认真，能按指导完成基本动作。",
      "欣赏时专注，尊重演奏的同学。",
      "能说出这次体验中印象最深的一点。",
    ],
    display: "在班会或学校活动中演奏，或把演奏录音在班级里分享。",
  },
  {
    keys: ["环境", "盆景", "插花", "园艺", "美化", "校园"],
    stages: [
      { stage: "观察", content: "请同学在校园里走一走，说说哪些地方美、哪些地方可以更美。" },
      { stage: "设计", content: "分组设计一个美化方案（位置、植物、材料、谁来维护），画出草图。" },
      { stage: "实施", content: "在教师指导下布置和种植，注意安全，不破坏原有的绿化。" },
      { stage: "展示评议", content: "各组介绍自己的设计，全班评议并确定维护分工。" },
    ],
    criteria: [
      "设计有明确的位置和主题，考虑了安全和维护。",
      "实施时分工合作，不破坏原有的绿化和设施。",
      "能说出设计理由和预期的效果。",
      "维护分工明确，能坚持一段时间。",
    ],
    display: "在校园或教室展示成果，注明班级和设计小组，并安排值日维护。",
  },
  {
    keys: ["戏剧", "表演", "课本剧", "影视", "动画"],
    stages: [
      { stage: "欣赏", content: "观看一段课本剧或戏剧片段，请同学说说人物和情节。" },
      { stage: "讲解", content: "教师讲解角色、台词和舞台调度的基本方法，同学分组确定角色。" },
      { stage: "排练", content: "分组排练，注意台词、表情和走位；教师巡视指导。" },
      { stage: "展示评议", content: "各组表演，请同学说说这场戏哪里演得好、为什么，并提出一条改进建议。" },
    ],
    criteria: [
      "台词清楚，能表现出角色的特点。",
      "表演时与同伴配合，舞台走位基本合理。",
      "排练时专注，能听取建议。",
      "评议时尊重同学的表演，不嘲笑。",
    ],
    display: "在班会或学校活动中表演，或把录像在班级里分享。",
  },
];

const GENERAL_CRITERIA = [
  "能说出自己作品想表达的意思，并说出用了什么方法。",
  "在欣赏和评议时尊重同学的表达，不贬低、不比较。",
  "愿意尝试，过程中遇到困难能坚持完成。",
  "能根据别人的建议修改一次自己的作品。",
];

function demo(p: AestheticActivityInput): AestheticActivityDraft {
  const topic = topicOf(p.topic);
  const stage = asString(p.stage).trim() || "小学";
  const notes = asString(p.notes).trim();
  const activity = pick(topic, ACTIVITIES);
  const older = stage === "初中" || stage === "高中";

  return {
    title: /活动|课/.test(topic) ? topic : `“${topic}”美育活动`,
    activities: activity
      ? activity.stages
      : [
          { stage: "欣赏", content: `收集与“${topic}”有关的作品（图片、视频或实物），请同学说说看到了什么、有什么感受。` },
          { stage: "讲解", content: "教师示范基本的方法和要领，同学用简单的材料试一试。" },
          {
            stage: "创作",
            content: older
              ? `个人或小组完成一件与“${topic}”有关的作品，教师巡视指导，鼓励同学用自己的方式表达。`
              : `在教师指导下，每位同学完成一件与“${topic}”有关的作品，教师鼓励同学用自己的方式表达。`,
          },
          { stage: "展示评议", content: "把作品展示出来，请同学互相说说喜欢哪一件、为什么，并提出一条改进建议。" },
        ],
    criteria: activity ? activity.criteria : GENERAL_CRITERIA,
    display: activity
      ? activity.display
      : "把作品在教室或校园的展示栏展出，注明班级和作者（是否署名由同学自己决定），并请作者写一句创作说明。",
    checkNote: note(
      `活动按${stage}学段设计，请结合本校的场地、器材和师资条件调整；涉及校外参观、购买材料或使用器材的，请按学校的规定报批。`,
      activity ? "" : `离线提供方没有“${topic}”的现成设计，以上是通用框架，请结合本校条件补充。`,
      notes ? NOTES_UNUSED : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnAestheticActivity = defineCnFeature("cn_aesthetic_activity", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学班主任起草一份美育活动设计，主题、班级学科和学段由输入给出。用简体中文，步骤具体、可操作。activities 按顺序写四个环节（欣赏、讲解、创作或排练、展示评议），每个环节写明名称和具体做什么；criteria 写三四条评价要点，评价的是作品和参与情况，不给任何学生打分或排名；display 用一两句话写成果怎样展示。不得比较学生或贬低学生的作品，不得引用或编造作品原文和条目编号；checkNote 提醒教师结合本校场地、器材和师资条件调整，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "书法",
    subject: "Math",
    subjectZh: "数学",
    gradeLevel: 5,
    stage: "小学",
    competencies: ["数感", "量感", "符号意识", "运算能力"],
    notes: "班里很多同学写字潦草，想借书法活动让他们静下心来。",
  },
}
);
