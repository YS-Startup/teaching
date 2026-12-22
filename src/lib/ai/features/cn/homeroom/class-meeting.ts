import { DRAFT_NOTE, asString, defineCnFeature, int, list, note, record, s, type Infer } from "../shared";
import { NOTES_UNUSED, pick, topicOf } from "./offline";

/**
 * 主题班会设计: a class meeting for a topic the homeroom teacher names. The
 * offline answer holds a plan for the topics a class meeting is usually
 * about and composes a general plan from the topic for anything else. The
 * stages of every plan take 35 minutes, the length of a class meeting in
 * most schools, so the teacher can run it as it stands.
 */

const SHAPE = record({
  title: s(),
  goals: list(),
  /** 环节: each stage of the meeting, how long it takes, what happens and what it is for. */
  stages: list(record({ stage: s(), minutes: int(), content: s(), intent: s() })),
  preparation: list(),
  followUp: s(),
  cautions: list(),
  checkNote: s(),
});

export type ClassMeetingDraft = Infer<typeof SHAPE>;

export interface ClassMeetingInput {
  topic: string;
  notes: string;
}

interface Meeting {
  keys: string[];
  /** What the meeting is to make the class understand, in one sentence. */
  focus: string;
  /** The activity the meeting is built around. */
  activity: string;
  /** What the class agrees by the end. */
  outcome: string;
  /** What the teacher does after the meeting. */
  followUp: string;
}

const MEETINGS: Meeting[] = [
  {
    keys: ["开学", "新学期", "第一课", "开学典礼"],
    focus: "明确新学期的目标，知道班级共同的约定。",
    activity: "请每位同学写下一个新学期最想改掉的小习惯和最想做好的一件事，贴在教室的“新学期心愿墙”上，再请三位同学读出自己的心愿。",
    outcome: "全班共同确定新学期的两三条班级约定。",
    followUp: "一周后利用晨会请同学说说心愿的进展，学期末再回看一次。",
  },
  {
    keys: ["文明", "礼仪", "礼貌", "行为规范"],
    focus: "知道校园里的基本礼仪，能判断哪些做法是文明的。",
    activity: "出示几组校园情境（课间追逐、排队打饭、见到老师问好、借用物品），请同学分小组表演正确的做法，并说出理由。",
    outcome: "全班归纳出几条校园文明礼仪的共同约定。",
    followUp: "把约定写成班级文明公约张贴在教室，由值日班长每天提醒，两周后小结。",
  },
  {
    keys: ["诚信", "守信", "作弊", "说谎"],
    focus: "理解诚信的含义，知道说谎和作弊会让自己失去什么。",
    activity: "讲一个“狼来了”式的故事或一个身边的真实事例（隐去姓名），请同学讨论：主人公的做法错在哪里，如果是自己会怎么做。",
    outcome: "全班作出“诚信应考、言行一致”的承诺。",
    followUp: "在下次测验前重温承诺，测验后请同学说说自己是否做到了。",
  },
  {
    keys: ["感恩", "感谢", "孝亲", "孝敬"],
    focus: "体会父母和老师的付出，学会用具体的方式表达感谢。",
    activity: "请同学回忆一件家人或老师为自己做的小事，写在纸条上，再请几位同学读出来；然后每人写一句想说的话，或定下一件这周要做的小事。",
    outcome: "每人确定一件本周内要做的感恩小事。",
    followUp: "一周后请同学分享自己做了什么、对方有什么反应。",
  },
  {
    keys: ["责任", "担当", "负责", "岗位"],
    focus: "知道自己在班级和家庭中承担的角色，把责任落实到具体的事。",
    activity: "把班级事务列出来（黑板报、图书角、关灯、值日、收发作业），请同学认领，并说出自己打算怎么做。",
    outcome: "形成一份“人人有岗位”的班级责任表。",
    followUp: "两周后检查岗位的履职情况：做得好的在班内表扬，没做好的同学一起找原因、想办法。",
  },
  {
    keys: ["团结", "合作", "集体", "凝聚力", "团队"],
    focus: "体会合作的重要性，学会在集体中分工、倾听和互相支持。",
    activity: "开展一个需要合作才能完成的小游戏（如“两人三足”、搭纸塔、传声筒），先不说明要领，玩完后请同学说说成功和失败的原因。",
    outcome: "总结出合作的几条要领，写在黑板报上。",
    followUp: "把要领用在一次班级集体活动（如运动会、合唱）中，活动后回看效果。",
  },
  {
    keys: ["节约", "光盘", "粮食", "勤俭", "浪费"],
    focus: "知道粮食和资源来之不易，养成节约的习惯。",
    activity: "用图片或数据展示一粒米从播种到餐桌的过程，请同学说一说自己一天浪费过什么，再讨论可行的做法。",
    outcome: "全班约定“光盘行动”的具体做法。",
    followUp: "连续一周统计班级午餐的剩饭情况，一周后公布并对比。",
  },
  {
    keys: ["垃圾分类", "环保", "低碳", "分类"],
    focus: "知道常见垃圾的分类方法，并能在校园和家里做到。",
    activity: "把写有垃圾名称的卡片分给各组，请各组在规定时间内投到对应的“垃圾桶”里，再一起核对，讨论容易分错的几类。",
    outcome: "明确班级垃圾分类的办法和监督岗位。",
    followUp: "在教室设置分类垃圾桶，由环保小组每天检查，一个月后小结。",
  },
  {
    keys: ["网络", "手机", "电子产品", "上网", "防沉迷", "游戏"],
    focus: "知道网络带来的便利和风险，学会合理使用电子产品。",
    activity: "请同学说出自己用手机或上网做得最多的一件事，再一起讨论：哪些做法让自己受益，哪些做法影响了学习和休息。",
    outcome: "全班共同约定使用电子产品的时间和场合。",
    followUp: "一周后请同学对照约定自查，班主任私下与有困难的同学一起想办法。",
  },
  {
    keys: ["理想", "梦想", "目标", "信念", "志向"],
    focus: "把长远的理想和当下的努力联系起来。",
    activity: "请每位同学写下一个自己将来想做的事，再倒推：为了那件事，现在每天可以做什么。请几位同学分享，全班互相补充建议。",
    outcome: "每人确定一个本学期的小目标和每周的行动。",
    followUp: "每月利用班会回看目标，必要时调整。",
  },
  {
    keys: ["挫折", "抗挫", "失败", "困难", "逆商"],
    focus: "学会面对挫折，把失败当成可以学习的经验。",
    activity: "请同学说说一次“没做好”的经历和当时的感受，再一起讨论：当时可以做什么，下一次可以怎么改。",
    outcome: "总结出面对挫折的三步：接受、找原因、再试一次。",
    followUp: "遇到同学受挫时，班里同学用这三步互相提醒。",
  },
  {
    keys: ["毕业", "升学", "离别", "中考", "高考", "告别"],
    focus: "回顾共同走过的时光，明确接下来的方向。",
    activity: "展示班级几年来的照片或作品，请同学写一句给同学或老师的话，念出来或贴在纪念册上。",
    outcome: "全班写下一句对未来的约定。",
    followUp: "把纪念册整理成册，在毕业典礼上展示。",
  },
  {
    keys: ["期末", "总结", "复习", "假期", "暑假", "寒假"],
    focus: "回顾一学期的收获和不足，确定假期和下学期的打算。",
    activity: "请每位同学填写一张“我学会了……我还想学……”的卡片，再分组交流，全班汇总班级共同的收获。",
    outcome: "每人确定假期里要完成的两件事。",
    followUp: "下学期开学初请同学说说假期计划的完成情况。",
  },
  {
    keys: ["情绪", "心情", "生气", "愤怒", "压力"],
    focus: "认识自己的情绪，学会用合适的方式表达和调节。",
    activity: "请同学用词语形容最近一次“生气”或“难过”的感受，再分组讨论：当时可以怎么做，哪些做法会伤害别人。",
    outcome: "全班约定几种不伤害别人的情绪表达方式。",
    followUp: "在教室设置“心情角”，同学可以写下心情，班主任每周查看并私下回应。",
  },
  {
    keys: ["尊重", "平等", "差异", "多元", "包容", "歧视"],
    focus: "学会尊重与自己不同的人，看到每个人的长处。",
    activity: "开展“优点轰炸”活动：请每位同学说说同桌或小组成员的一个优点，再讨论：别人和自己不一样时，可以怎么相处。",
    outcome: "全班约定不嘲笑、不起外号、不排挤任何同学。",
    followUp: "把活动延续到日常：每周班会留出两分钟，请同学说出身边同学的一个善意举动。",
  },
  {
    keys: ["爱国", "祖国", "国旗", "国歌", "国家"],
    focus: "了解国旗、国歌的含义，把热爱祖国落实到日常的学习和行动中。",
    activity: "请同学课前查找国旗的设计和含义，课上分享；再讨论：作为学生，可以用哪些行动表达对祖国的热爱。",
    outcome: "全班约定升旗时庄重行礼、唱好国歌，并说出自己能做到的两件小事。",
    followUp: "在升旗仪式和重大纪念日前后，请同学说说自己的行动和感受。",
  },
  {
    keys: ["纪律", "课堂", "规矩", "规则", "课间"],
    focus: "理解纪律对每个人的意义，愿意共同维护课堂和课间秩序。",
    activity: "请同学分组表演“老师不在时的教室”，再讨论：哪些行为影响了别人，纪律是为了谁。",
    outcome: "全班共同修订课堂和课间纪律的几条约定。",
    followUp: "由值日班长记录一周的情况，班会时对照约定小结，不点名批评个人。",
  },
  {
    keys: ["读书", "阅读", "书香", "图书"],
    focus: "分享读书的收获，养成阅读的习惯。",
    activity: "请两三位同学推荐一本自己读过的书，说说书里最让自己难忘的一个片段；再请每人写下一本想读的书。",
    outcome: "全班形成一份共读书单和每天阅读的时间约定。",
    followUp: "一个月后开展一次读书交流会，请同学说说读完后的感受。",
  },
  {
    keys: ["安全", "平安", "自我保护", "防拐"],
    focus: "知道身边常见的安全风险，掌握基本的自护和求助方法。",
    activity: "把同学分成小组，每组认领一种风险（交通、用电、防拐骗、防欺凌），说出一条规则和一个遇到危险时的做法，再向全班汇报。",
    outcome: "全班归纳出一份安全提醒清单，张贴在教室。",
    followUp: "一周后请同学说说自己在生活中用到了哪一条。",
  },
  {
    keys: ["劳动", "值日", "劳动光荣", "爱劳动"],
    focus: "体会劳动的价值，愿意承担班级和家里的劳动。",
    activity: "请同学说说自己做过的一项劳动和做完后的感受，再一起讨论：班级里哪些劳动需要有人做，怎么分工才公平。",
    outcome: "全班确定值日岗位和轮换办法。",
    followUp: "两周后小结值日情况，请同学说说劳动中遇到的问题和改进办法。",
  },
];

function demo(p: ClassMeetingInput): ClassMeetingDraft {
  const topic = topicOf(p.topic);
  const notes = asString(p.notes).trim();
  const meeting = pick(topic, MEETINGS);

  return {
    title: `“${topic}”主题班会`,
    goals: [
      `理解“${topic}”的含义，能说出身边的一两个例子。`,
      meeting ? meeting.focus : `围绕“${topic}”形成班级共同的认识和做法。`,
      "愿意在集体中说出自己的想法，并在会后把约定的事做下去。",
    ],
    stages: [
      {
        stage: "导入",
        minutes: 5,
        content: `用一个小故事、一段视频或一张图片引入“${topic}”，请两三位同学说说自己的第一反应。`,
        intent: "引起兴趣，引出主题，让同学带着问题进入班会。",
      },
      {
        stage: "展开",
        minutes: 12,
        content: meeting
          ? meeting.activity
          : `把全班分成四到六人小组，各组围绕“${topic}”提出一个身边的问题或例子，写在纸条上，再由各组代表说给大家听。`,
        intent: "让每位同学都参与，在具体的情境中理解主题。",
      },
      {
        stage: "深化",
        minutes: 12,
        content: `围绕“${topic}”分组讨论：这样做对谁有好处、可能会遇到什么困难、我们可以怎么解决；每组推选一名代表发言，其他组补充。`,
        intent: "把感受变成判断，学习倾听不同的意见并互相补充。",
      },
      {
        stage: "总结",
        minutes: 6,
        content: `${meeting ? meeting.outcome : `全班就“${topic}”归纳出两三条共同的做法。`}班主任小结，肯定同学的发言，并把约定说清楚。`,
        intent: "形成班级共识，明确会后要做的具体行动。",
      },
    ],
    preparation: [
      "提前一周确定班会主题和主持人（可由班委担任），写好班会流程。",
      "准备与主题有关的图片、短视频或故事，课前检查设备能否正常播放。",
      "把教室桌椅调整为便于小组讨论的形式，或安排到操场、报告厅。",
      "提前请两三位同学准备发言或情景表演，不临时点名让同学难堪。",
    ],
    followUp: meeting
      ? meeting.followUp
      : `一周后利用晨会或班会回看“${topic}”约定的执行情况，听听同学遇到了什么困难。`,
    cautions: [
      "不点名批评任何同学，不让同学在全班面前暴露自己的隐私或难处。",
      "不把班会开成说教训话：留足时间让同学说，发言以自愿为主。",
      "涉及同学家庭或个人经历的内容，课前先征得同意，课上不追问细节。",
      "对同学提出的真实困难，会后单独跟进，不在班会上公开处理。",
    ],
    checkNote: note(
      "请核对各环节的时长是否适合本班实际，并结合本班情况调整活动内容。",
      meeting ? "" : `离线提供方没有“${topic}”的现成设计，以上是通用流程，请按本班情况补充。`,
      notes ? NOTES_UNUSED : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnClassMeeting = defineCnFeature("cn_class_meeting", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学班主任起草一份主题班会设计，主题由输入给出。用简体中文，写得像一位有经验的班主任，语气具体、朴实。goals 写三条班会目标；stages 按时间顺序写四个左右的环节，每个环节写明名称、大致分钟数、具体做什么和这个环节的意图，全班合计 35 到 40 分钟；preparation 写会前要准备的事；followUp 用一两句话写会后如何跟进；cautions 写三四条组织班会时要注意的事。不得点名批评学生，不得让任何学生在全班面前暴露隐私或难处，不得引用或编造文件原文和条目编号；checkNote 提醒教师核对时长和活动内容是否适合本班，并说明这是 AI 草稿。",
  demo,
  sample: { topic: "文明礼仪", notes: "班里最近课间追逐打闹的比较多。" },
});
