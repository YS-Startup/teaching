import { DRAFT_NOTE, asString, defineCnFeature, int, list, note, record, s, type Infer } from "../shared";

/**
 * 家长会方案: a parent-meeting plan for the theme the teacher typed. The
 * agenda is timed, the talking points are about the class as a whole, and the
 * draft never announces a ranking or compares children.
 */

const SHAPE = record({
  title: s(),
  /** 会议议程: each stage, its minutes and what is said in it. */
  agenda: list(record({ item: s(), minutes: int(), content: s() })),
  /** 发言要点 */
  talkingPoints: list(),
  /** 互动环节 */
  interaction: list(),
  /** 会后跟进 */
  followUp: list(),
  checkNote: s(),
});

export type ParentMeetingDraft = Infer<typeof SHAPE>;

export interface ParentMeetingInput {
  /** The theme of the meeting, in the teacher's words. */
  topic: string;
  notes: string;
}

interface Theme {
  /** What a teacher types when the meeting is about this theme; absent for the general answer. */
  match?: RegExp;
  focus: string;
  content: string;
  points: string[];
  interaction: string[];
}

/** A theme in the table. Every one is matched on what the teacher types; only the general answer has no pattern. */
type ThemeEntry = Theme & { match: RegExp };

const THEMES: ThemeEntry[] = [
  {
    match: /开学|新学期|起始|一年级|初一|高一/,
    focus: "新学期的要求与家校配合",
    content: "介绍本学期的作息、课程安排和班级常规，说明家校联系的方式，让家长知道遇到问题找谁。",
    points: ["本学期的作息、课程和班级常规。", "家校联系的方式：什么情况找班主任，什么情况找任课教师。", "孩子进入新阶段可能出现的不适应，以及家长可以做什么。"],
    interaction: ["请每位家长写下最想了解的一个问题，会后统一答复。", "请两三位家长分享孩子假期里的一件小事。"],
  },
  {
    match: /期中|学期中|阶段/,
    focus: "半学期的情况与接下来的重点",
    content: "回顾半学期以来班级的学习和活动情况，说明下半学期的重点和需要家长配合的地方。",
    points: ["半学期以来班级的整体情况，包括出勤、作业和活动。", "下半学期的学习重点和需要家长配合的事项。", "遇到问题时，家长可以通过什么方式联系老师。"],
    interaction: ["分组讨论：孩子在家学习时最常见的困难是什么。", "请家长提出希望学校改进的一两件事。"],
  },
  {
    match: /期末|学期末|总结|评语|放假/,
    focus: "学期总结与假期安排",
    content: "总结一学期的班级工作，说明假期安排和安全提示，和家长一起商量下一学期可以改进的地方。",
    points: ["一学期以来班级的整体收获和需要继续努力的地方。", "假期的时间安排、安全提示和需要家长配合的事。", "下一学期希望家长继续支持的几件事。"],
    interaction: ["请家长写下对孩子假期生活的两点期待。", "请两三位家长分享家庭里有效的做法。"],
  },
  {
    match: /毕业|升学|中考|高考|小升初|初三|高三/,
    focus: "升学阶段的准备与支持",
    content: "说明升学阶段的时间安排和学校的要求，和家长一起商量怎样在生活和学习上支持孩子。",
    points: ["这一阶段的重要时间节点和学校的安排。", "家长可以提供的支持：作息、饮食、情绪和资料准备。", "遇到压力时，孩子和家长可以向谁求助。"],
    interaction: ["请家长写下自己最担心的一件事，会后单独交流。", "分组分享：家里怎样做能让孩子更安心。"],
  },
  {
    match: /习惯|养成|自律|专注|自觉/,
    focus: "学习习惯的培养",
    content: "和家长交流孩子学习习惯的现状，介绍可以在家里坚持的几件小事。",
    points: ["好习惯是怎样形成的：固定的时间、固定的地点、可以坚持的小目标。", "家长可以做的三件事：陪伴、示范、肯定。", "出现反复时怎样处理，不把一次失误当成习惯。"],
    interaction: ["请家长写下一个打算在本月坚持的家庭小习惯。", "分组交流：家里怎样安排写作业的时间。"],
  },
  {
    match: /安全|交通|防溺水|消防|用电|急救/,
    focus: "安全教育与家庭防范",
    content: "结合季节和学校的要求，讲清楚需要家长配合的安全事项和遇到紧急情况的处理办法。",
    points: ["上下学交通、防溺水、消防和用电安全的要求。", "遇到紧急情况时，孩子和家长应该怎么做。", "学校的安全管理和接送安排。"],
    interaction: ["现场演练或演示一个求助场景。", "请家长会后检查一遍家里的安全隐患。"],
  },
  {
    match: /心理|情绪|青春期|成长|压力/,
    focus: "孩子的情绪与心理健康",
    content: "帮助家长了解这个年龄阶段孩子的心理特点，知道哪些信号需要重视，遇到问题向谁求助。",
    points: ["这个阶段孩子的心理特点，以及家长常见的困惑。", "家庭里可以做的情绪支持：倾听、陪伴、不急着讲道理。", "需要重视的信号，以及学校和校外可以求助的渠道。"],
    interaction: ["角色扮演：孩子说“不想去学校”时，家长可以怎样回应。", "请家长写下自己最想对孩子说的一句话。"],
  },
  {
    match: /手机|电子产品|网络|游戏|屏幕/,
    focus: "电子产品的使用约定",
    content: "和家长一起商量电子产品使用的规则，让规则由全家共同遵守。",
    points: ["孩子使用电子产品时常见的几种情况。", "约定怎么定：时间、内容、放在哪里。", "违反了约定怎么办：不羞辱、不比较，先调整约定。"],
    interaction: ["分组起草一份家庭电子产品使用约定。", "请两三位家长分享家里有效的做法。"],
  },
  {
    match: /阅读|课外书|整本书|读书/,
    focus: "阅读习惯与家庭阅读",
    content: "介绍学校阅读的要求和推荐书目，和家长商量怎样在家里把阅读坚持下来。",
    points: ["本学期孩子的阅读情况和学校的阅读要求。", "家庭阅读的做法：固定时间、亲子共读、聊一聊读到的内容。", "怎样为孩子选书：不追数量，看孩子的兴趣和理解。"],
    interaction: ["现场一起读一小段，然后请家长说说怎么和孩子聊这段内容。", "请家长推荐一本孩子喜欢的书。"],
  },
  {
    match: /作业|双减|负担|时间管理/,
    focus: "作业与时间管理",
    content: "说明学校的作业安排和双减要求，和家长商量怎样帮助孩子管理作业时间。",
    points: ["各科作业的安排和完成时间的要求。", "家长可以怎样帮忙：一起定时间、提醒而不是代劳。", "作业太多或太少时，怎样和老师沟通。"],
    interaction: ["请家长写下孩子写作业时最常见的两个困难。", "分组讨论：约定的作业时间到了还没写完怎么办。"],
  },
  {
    match: /体质|体育|近视|视力|健康|运动/,
    focus: "体质健康与视力保护",
    content: "介绍学校的体育活动和视力保护要求，和家长一起商量家里的作息和用眼习惯。",
    points: ["学校的体育活动安排和每天的户外活动时间。", "读写姿势、用眼时间和视力检查的安排。", "家里可以做的：规律作息、户外活动、少看屏幕。"],
    interaction: ["请家长和孩子一起定一个每天户外活动的时间。", "现场做一遍眼保健操。"],
  },
  {
    match: /劳动|家务|自理/,
    focus: "劳动教育与生活自理",
    content: "说明学校劳动教育的安排，鼓励家长让孩子在家里承担力所能及的家务。",
    points: ["学校的劳动教育安排和孩子的表现。", "家里可以让孩子承担的家务，以及怎样放手。", "劳动中的安全提醒。"],
    interaction: ["请家长写下本周打算让孩子承担的两件家务。", "分组交流：孩子做家务时家长最不放心的是什么。"],
  },
  {
    match: /资助|困难|关爱|帮扶/,
    focus: "家庭支持与关爱",
    content: "说明学校的资助政策和关爱措施，让家长知道遇到困难时可以怎样向学校求助。",
    points: ["学校的资助项目和申请方式。", "孩子在学习和生活中遇到困难时，可以找谁。", "学校对家庭隐私的保护。"],
    interaction: ["会后安排单独沟通的时间和方式。"],
  },
  {
    match: /欺凌|同伴|同学关系|交友|交往/,
    focus: "同伴交往与防欺凌",
    content: "帮助家长了解孩子同伴交往的情况，知道遇到欺凌时孩子和家长应该怎么做。",
    points: ["孩子同伴交往中常见的情况和信号。", "遇到欺凌时孩子应该怎么做、家长应该怎么做。", "学校处理这类问题的流程和联系方式。"],
    interaction: ["角色扮演：孩子说“同学不跟我玩”时，家长可以怎样回应。", "请家长写下想对孩子说的一句支持的话。"],
  },
];

function themeFor(topic: string): Theme | undefined {
  return THEMES.find((entry) => entry.match.test(topic));
}

function demo(p: ParentMeetingInput): ParentMeetingDraft {
  const topic = asString(p.topic, "本次家长会").trim() || "本次家长会";
  const notes = asString(p.notes).trim();
  const found = themeFor(topic);
  const theme: Theme = found ?? {
    focus: `关于“${topic}”的交流`,
    content: `围绕“${topic}”介绍班级的情况，听取家长的意见，商量需要家长配合的事项。`,
    points: [`“${topic}”在班级里的整体情况。`, "家长关心的主要问题和学校的回应。", "需要家长配合的事项和联系方式。"],
    interaction: ["请家长写下最想了解的一个问题，会后统一答复。", "分组交流各自的看法。"],
  };

  return {
    title: topic.includes("家长会") ? `${topic}方案` : `${topic}家长会方案`,
    agenda: [
      { item: "签到与领取材料", minutes: 10, content: "家长签到，领取会议材料；班主任在门口迎接。" },
      { item: "班级整体情况", minutes: 15, content: "介绍班级出勤、作业和活动开展的整体情况，只讲整体，不点名、不排名次。" },
      { item: theme.focus, minutes: 25, content: theme.content },
      { item: "任课教师交流", minutes: 15, content: "请任课教师说明本学科的学习要求，回应家长关心的问题。" },
      { item: "家长交流与答疑", minutes: 15, content: "家长提问，班主任和任课教师现场答复；涉及个别孩子的问题，会后单独沟通。" },
      { item: "总结与后续安排", minutes: 10, content: "小结本次会议，说明需要家长配合的事项和下次联系的时间。" },
    ],
    talkingPoints: [
      ...theme.points,
      "只讲班级整体情况，不公布成绩排名，不点名比较孩子。",
      "涉及个别孩子的情况，会后单独沟通，不在会议上公开。",
    ],
    interaction: theme.interaction,
    followUp: [
      "会后整理家长提出的共性问题，在班级群统一答复。",
      "需要单独沟通的家长，另约时间电话或面谈。",
      "把会议要点发到班级群，方便没有到场的家长查看。",
      "一周内了解家长对会议的反馈，调整下一次的内容。",
    ],
    checkNote: note(
      "请结合本班实际情况核对议程和时间；会上不公布排名，也不点名比较孩子。",
      found ? "" : `离线提供方没有收录“${topic}”这个主题的现成内容，议程是通用写法，请按本班实际补充。`,
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnParentMeeting = defineCnFeature("cn_parent_meeting", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学班主任起草一份家长会方案，主题由输入的 topic 给出。用简体中文，语气务实、尊重家长。title 写会议名称；agenda 按顺序列出六个环节，每个环节给出名称、分钟数和具体内容，分钟数合计 90 分钟左右；talkingPoints 写四到五条发言要点，其中必须有一条说明只讲班级整体情况、不公布排名、不点名比较孩子；interaction 写两到三个可以让家长参与的环节；followUp 写三到四条会后要做的事。不得公布或暗示成绩排名，不得点名比较孩子，不得引用法律法规或文件的条款编号；checkNote 提醒教师结合本班实际核对议程和时间，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "期中家长会",
    notes: "这学期换了数学老师，家长比较关心作业量。",
  },
});
