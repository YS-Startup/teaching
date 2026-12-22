import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { NOTES_UNUSED, pick, topicOf } from "./offline";

/**
 * 防欺凌教育: a lesson on bullying, for a class or a grade. The offline
 * answer knows the kinds of bullying a school deals with and composes a
 * general lesson from the topic for anything else. Every answer names where
 * a student can get help, and it never asks a student to face it alone.
 */

const SHAPE = record({
  title: s(),
  goals: list(),
  /** 表现: what a student who is being bullied may show. */
  signs: list(),
  /** 做法: what a student should do. */
  steps: list(),
  /** 环节: each stage of the lesson and what happens in it. */
  activities: list(record({ stage: s(), content: s() })),
  /** 求助渠道: where a student can get help. Never empty. */
  channels: list(),
  teacherNotes: list(),
  checkNote: s(),
});

export type BullyingLessonDraft = Infer<typeof SHAPE>;

export interface BullyingLessonInput {
  topic: string;
  notes: string;
}

interface Kind {
  keys: string[];
  goal: string;
  signs: string[];
  steps: string[];
  /** The activity the lesson turns on. */
  activity: string;
}

const KINDS: Kind[] = [
  {
    keys: ["肢体", "打人", "推搡", "打架", "殴打", "身体"],
    goal: "知道肢体欺凌的表现，知道被打、被推搡时如何自护和求助。",
    signs: ["不愿意参加体育活动或课间活动，总想待在教室或老师身边。", "对某个同学或某个地方表现出明显的害怕，找理由绕开。"],
    steps: [
      "被推搡或被打时，尽快离开现场，到教室、办公室等有老师的地方，不要和对方硬碰硬。",
      "如果被围住无法离开，尽量保护头部和腹部，大声呼救，引起周围人的注意。",
    ],
    activity: "请两位同学演示“被推搡时如何离开并求助”，再请同学说说：为什么不能硬碰硬？",
  },
  {
    keys: ["言语", "外号", "嘲笑", "辱骂", "骂人", "语言"],
    goal: "知道起外号、嘲笑和辱骂也是欺凌，学会表达自己的感受和边界。",
    signs: ["听到某些称呼时情绪明显变化，或向老师、家长说不想去学校。", "开始学着说脏话或用难听的话回击别人。"],
    steps: [
      "明确告诉对方：我不喜欢这个称呼，请不要这样叫我。",
      "不要用同样难听的话还击，那只会让冲突升级；把事情告诉老师或家长。",
    ],
    activity: "请同学说说被起外号时的感受，再一起讨论：哪些话是玩笑，哪些话已经越过了界限？",
  },
  {
    keys: ["网络", "网上", "社交媒体", "群", "论坛"],
    goal: "知道网络欺凌同样会伤害人，学会保留证据和求助。",
    signs: ["突然不愿使用手机或电脑，或上网后情绪明显变差。", "在班级群或社交平台上被多人嘲讽，或被排除在群聊之外。"],
    steps: [
      "保留证据：截图保存聊天记录、帖子和评论，不要转发或扩散。",
      "不参与围攻，不点赞、不起哄；把情况告诉家长和老师，必要时向平台举报。",
    ],
    activity: "展示一段模拟的网络对话（由教师编写，不使用真实案例），请同学找出其中属于欺凌的地方。",
  },
  {
    keys: ["社交", "孤立", "排斥", "小团体", "冷落"],
    goal: "知道孤立和排挤同学也是欺凌，学会接纳和帮助被孤立的同学。",
    signs: ["被同学排除在集体活动之外，课间和放学后总是一个人。", "突然和原来的好朋友疏远，或说“没人跟我玩”。"],
    steps: [
      "主动走近被孤立的同学，邀请他一起活动；一个人被接纳，就少一分伤害。",
      "不跟着小团体排挤任何人；看到有人被孤立时，告诉老师。",
    ],
    activity: "开展“换位思考”活动：请同学说说“如果被全班冷落的是我，我会怎么想”，再讨论可以怎么做。",
  },
  {
    keys: ["财物", "勒索", "抢夺", "索要", "藏东西", "零花钱"],
    goal: "知道索要、抢夺和藏匿同学财物属于欺凌，学会拒绝和求助。",
    signs: ["文具、零花钱、饭卡经常不见，或被同学“借”走后不还。", "不敢带东西到学校，或不愿意让家长知道东西丢了。"],
    steps: [
      "不要把贵重物品和大额现金带到学校；遇到索要财物的，坚决拒绝并立即告诉老师。",
      "不要因为害怕而答应对方的条件，也不要独自去追讨；把情况告诉家长和老师，必要时报警。",
    ],
    activity: "请同学讨论：如果有人要“借”你的零花钱并且不许告诉别人，你会怎么办？分小组给出做法并说明理由。",
  },
];

const COMMON_SIGNS = [
  "身上出现不明原因的伤痕、淤青，或衣服、文具经常损坏、丢失。",
  "突然不愿上学、迟到早退增多，或找理由请假。",
  "情绪低落、易怒、沉默寡言，睡眠和食欲变差。",
  "成绩突然下降，注意力不集中，作业经常没完成。",
  "不愿参加集体活动，或总想一个人待着。",
  "回家后情绪反常，不愿谈学校的事，或突然不愿使用手机。",
];

const COMMON_STEPS = [
  "保持冷静，尽量不要单独和对方在一起，迅速离开现场，到人多、安全的地方。",
  "坚定地说“不”，让对方知道自己不愿意；不要用同样的方式还手。",
  "第一时间告诉老师（班主任或任课教师）或家长，不要自己扛着，也不要因为害怕而隐瞒。",
  "保留证据：记下时间、地点和对方的言行；有网络欺凌时保存截图，不要转发。",
  "不要因为怕丢脸而独自解决，也不要答应对方“不许告诉别人”的要求。",
];

const CHANNELS = [
  "班主任和任课教师：可以直接到办公室找老师，或写纸条交给老师。",
  "学校心理辅导室：可以预约个别辅导，情绪难受时也可以先去那里坐一会儿。",
  "学校德育处或年级组：班主任不在时，可以找德育处的老师。",
  "家长：回家告诉父母或监护人，让他们和学校一起处理。",
  "报警：遇到殴打、勒索等可能违法的情况，或人身安全受到威胁时，拨打 110。",
  "学校公布的举报电话或“悄悄话”信箱（以学校实际设置为准）。",
];

const TEACHER_NOTES = [
  "不要在全班面前追问受欺凌学生的细节，避免二次伤害；了解情况时单独、耐心、不诱导。",
  "不要让双方“当面对质”或简单握手言和；先保护受欺凌的学生，再分别了解情况。",
  "对欺凌者要教育也要有边界：明确这种行为不可接受，同时了解行为背后的原因，必要时联系家长和心理辅导室。",
  "关注旁观者：沉默和起哄会助长欺凌，要让全班知道“不旁观”也是一种帮助。",
  "情况严重、持续，或涉及人身伤害、财物勒索的，及时向德育处和学校领导报告，按学校的规定处理；涉嫌违法犯罪的，报警并通知家长。",
  "谈话记录要如实、简要，存放在学校指定的位置，不外传。",
];

function demo(p: BullyingLessonInput): BullyingLessonDraft {
  const topic = topicOf(p.topic);
  const notes = asString(p.notes).trim();
  const kind = pick(topic, KINDS);
  const named = /欺凌|教育/.test(topic);

  return {
    title: named ? topic : `“${topic}”防欺凌教育`,
    goals: [
      "知道什么是欺凌，能分辨欺凌与一般矛盾、玩笑的区别。",
      kind ? kind.goal : `知道遇到“${topic}”时应该怎么做，并能说出来。`,
      "愿意在看到欺凌时不做旁观者，在保证自身安全的前提下提供帮助。",
    ],
    signs: [...(kind ? kind.signs : []), ...COMMON_SIGNS],
    steps: [...(kind ? kind.steps : []), ...COMMON_STEPS],
    activities: [
      {
        stage: "导入",
        content: "播放或讲述一个欺凌案例（隐去真实姓名），请同学说说：主人公遇到了什么？如果是你，会怎么做？",
      },
      {
        stage: "认识",
        content:
          "请同学列举哪些行为属于欺凌（打人、起外号、散布谣言、孤立同学、索要财物、在网上攻击他人），再一起区分“开玩笑”和“欺凌”：以对方是否愿意、是否受到伤害为准。",
      },
      {
        stage: "聚焦",
        content: kind
          ? kind.activity
          : `围绕“${topic}”分组讨论：它和欺凌有什么关系？遇到这种情况可以怎么做？每组汇报一条做法。`,
      },
      {
        stage: "演练",
        content: "分小组进行角色扮演：一人扮演被欺凌者，一人扮演旁观者，一人扮演老师，练习“拒绝—离开—求助”三步，再互换角色。",
      },
      {
        stage: "约定",
        content: "全班共同约定：不欺凌、不旁观、不起哄；看到欺凌时，在保证自身安全的前提下制止或求助；一起写下防欺凌承诺并签名。",
      },
    ],
    channels: CHANNELS,
    teacherNotes: TEACHER_NOTES,
    checkNote: note(
      "请结合本校实际补充求助渠道（如心理辅导室的位置、学校的举报电话），并核对活动内容是否适合本班年龄；涉及具体事件的处理，请按学校的规定和程序进行。",
      kind ? "" : `离线提供方没有“${topic}”的专门内容，以上是通用的防欺凌课框架，请按本校情况补充。`,
      notes ? NOTES_UNUSED : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnBullyingLesson = defineCnFeature("cn_bullying_lesson", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学班主任起草一份防欺凌教育课的设计，主题由输入给出。用简体中文，语气坚定而温和。goals 写三条目标；signs 写五六条受欺凌学生可能出现的表现；steps 写五六条学生遇到欺凌时应该怎么做；activities 按顺序写四五个环节，每个环节写明名称和具体做什么；channels 必须写明学生可以求助的渠道，至少包括班主任、学校心理辅导室、德育处、家长和报警；teacherNotes 写五六条给教师的提醒。不得让受欺凌学生当众陈述细节，不得让双方当面对质，不得给任何学生贴标签，不得引用或编造文件原文和条目编号；checkNote 提醒教师结合本校实际补充求助渠道，并说明这是 AI 草稿。",
  demo,
  sample: { topic: "起外号", notes: "班里最近有同学因为被起外号不愿意来上学。" },
});
