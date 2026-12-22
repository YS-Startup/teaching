import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 亲子沟通: what to say to a child about the topic the parent typed. It is
 * shown to the family at once, labelled as written by AI and not a teacher's
 * report. The phrases are sentences a parent can say; nothing here judges the
 * child.
 */

const SHAPE = record({
  title: s(),
  /** 可以说的话 */
  phrases: list(),
  /** 怎样听 */
  listening: list(),
  /** 孩子的情绪 */
  emotions: list(),
  /** 不要说的话 */
  avoid: list(),
  checkNote: s(),
});

export type ParentChildTalkDraft = Infer<typeof SHAPE>;

export interface ParentChildTalkInput {
  childFirstName: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中. */
  stage: string;
  /** What the parent wants to talk about, in their own words. */
  topic: string;
  notes: string;
}

interface Talk {
  match: RegExp;
  phrases: string[];
  emotions: string[];
}

const TALKS: Talk[] = [
  {
    match: /成绩|考试|分数|排名|退步/,
    phrases: [
      "“{name}，这次考试你自己觉得怎么样？”",
      "“不管考得怎么样，我都想知道你哪里觉得难。”",
      "“我们一起看看错在哪里，下次怎么改。”",
    ],
    emotions: [
      "孩子可能担心让家长失望：先说“考不好也没关系，我更关心你怎么想”。",
      "孩子可能自己也着急：先认同他的感受，再一起找办法。",
    ],
  },
  {
    match: /作业|拖拉|磨蹭|没写/,
    phrases: [
      "“{name}，今天的作业有什么需要我帮忙的吗？”",
      "“你自己安排先做哪一项，我帮你看时间。”",
      "“写不完也没关系，我们一起看看是哪一项花的时间多。”",
    ],
    emotions: [
      "孩子可能觉得作业太多太难：先问哪一部分最难，再一起想办法。",
      "孩子可能想拖延：不要贴“懒”的标签，先一起定一个可以开始的小步骤。",
    ],
  },
  {
    match: /手机|游戏|电子产品|网络|屏幕/,
    phrases: [
      "“{name}，这个游戏哪里好玩？说给我听听。”",
      "“我们一起定一个时间，到点我提醒你，你自己收起来。”",
      "“如果你觉得时间不够，我们可以商量，但约定要一起遵守。”",
    ],
    emotions: [
      "孩子可能觉得被控制：把规则变成全家共同的约定，而不是单方面的命令。",
      "孩子可能正玩得投入：提前五分钟提醒，比到点直接拿走更容易接受。",
    ],
  },
  {
    match: /同学|朋友|被欺负|孤立|欺凌|交往/,
    phrases: [
      "“{name}，今天在学校和谁一起玩了？”",
      "“如果有人让你不舒服，你可以告诉我，这不是你的错。”",
      "“需要的话，我可以和老师一起想办法。”",
    ],
    emotions: [
      "孩子可能害怕被说“你也有问题”：先站在孩子这边，再一起了解情况。",
      "孩子可能不想说：不要逼问，告诉他你随时都在。",
    ],
  },
  {
    match: /情绪|难过|低落|生气|发火|焦虑/,
    phrases: [
      "“{name}，我看得出你今天不太开心，愿意说说吗？”",
      "“生气是可以的，但打人、摔东西不可以。”",
      "“我在这儿，等你准备好了再说。”",
    ],
    emotions: [
      "孩子可能只是需要被听见：先听完，再问“你希望我怎么做”。",
      "孩子可能说不清自己的感受：可以问他“是不是有点委屈”，帮他给情绪命名。",
    ],
  },
  {
    match: /青春期|叛逆|顶嘴|独立/,
    phrases: [
      "“{name}，你希望我把你当成大人还是小孩？”",
      "“这件事我们可以商量，但有些底线不能变。”",
      "“我尊重你的想法，也请你听听我的担心。”",
    ],
    emotions: [
      "孩子可能想被当作大人：给他选择权，同时说清边界。",
      "孩子可能用顶嘴保护自己：先不要急着压下去，等双方平静后再谈。",
    ],
  },
  {
    match: /撒谎|隐瞒|不说|骗/,
    phrases: [
      "“{name}，不管发生了什么，我都可以听你说。”",
      "“我更在意你为什么不敢告诉我，而不是这件事本身。”",
      "“说真话不会让我不爱你，但我们要一起把问题解决。”",
    ],
    emotions: [
      "孩子可能害怕被骂：先说“谢谢你告诉我”，再谈事情。",
      "孩子可能不知道怎么说：给他一点时间，不逼他当场承认。",
    ],
  },
  {
    match: /不愿上学|逃学|厌学|不想去学校/,
    phrases: [
      "“{name}，去学校有什么让你难受的事吗？”",
      "“我们先不急着下结论，一起找找原因。”",
      "“需要的话，我陪你和老师聊一聊。”",
    ],
    emotions: [
      "孩子可能害怕被贴上“逃学”的标签：先了解发生了什么，再谈规则。",
      "孩子可能真的遇到了困难：把他的感受放在前面，必要时联系老师或学校的心理老师。",
    ],
  },
  {
    match: /零花钱|消费|买|钱/,
    phrases: [
      "“{name}，你想买这个，是因为它有什么用吗？”",
      "“我们可以一起算一算，这个月的钱怎么安排。”",
      "“这次买不买由你决定，但要先说清楚理由。”",
    ],
    emotions: [
      "孩子可能只是想要和同学一样：先听理由，再一起讨论办法。",
      "孩子可能害怕被拒绝后被嘲笑：把讨论放在私下，不在别人面前批评。",
    ],
  },
  {
    match: /犯错|错误|闯祸|弄坏/,
    phrases: [
      "“{name}，先说说你觉得发生了什么。”",
      "“做错了可以改，但你要自己承担该承担的部分。”",
      "“我和你一起想怎么补救。”",
    ],
    emotions: [
      "孩子可能已经知道自己错了：不用再强调他的错误，先谈补救。",
      "孩子可能害怕被责罚：把错误和人分开，不说“你就是这样的人”。",
    ],
  },
];

const LISTENING = [
  "先听孩子说完，不打断，也不急着讲道理。",
  "用点头和“嗯”“然后呢”表示你在听。",
  "听完后复述一遍你听到的内容，确认没有理解错。",
  "如果孩子不想说，先告诉他你随时都在，不追问。",
];

const AVOID = [
  "不说“你总是……”“你从来不……”。",
  "不拿孩子和别人比较。",
  "不在情绪激动时讲道理，先冷静下来。",
  "不把孩子的秘密告诉别人。",
];

function demo(p: ParentChildTalkInput): ParentChildTalkDraft {
  const name = asString(p.childFirstName, "孩子").trim() || "孩子";
  const topic = asString(p.topic, "这件事").trim() || "这件事";
  const notes = asString(p.notes).trim();
  const found = TALKS.find((entry) => entry.match.test(topic));
  const phrases = (found?.phrases ?? [
    "“{name}，关于{topic}，我想听听你的想法。”",
    "“你怎么想比结果更重要。”",
    "“需要我帮忙的话，随时告诉我。”",
  ]).map((phrase) => phrase.replace("{name}", () => name).replace("{topic}", () => topic));
  const emotions = found?.emotions ?? [
    "孩子可能还在观察你的态度：先让他感到安全，再谈具体的事。",
    "孩子可能有自己的想法没说出口：多问一句“你还有什么想说的吗”。",
  ];

  return {
    title: `和${name}聊“${topic}”`,
    phrases,
    listening: LISTENING,
    emotions,
    avoid: AVOID,
    checkNote: note(
      "以上内容由 AI 生成，不是教师的报告；孩子的情况各不相同，请结合孩子的性格和当时的情境调整。",
      found ? "" : `离线提供方没有收录“${topic}”这个话题的现成内容，给出的是通用说法，请结合孩子的实际情况调整。`,
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnParentChildTalk = defineCnFeature("cn_parent_child_talk", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学生的家长起草一份亲子沟通建议，话题由输入的 topic 给出。用简体中文，语气温暖、具体。title 写这次谈话的名称；phrases 写三句家长可以直接说给孩子听的话，可以直接称呼孩子的名字；listening 写四条倾听的做法；emotions 写两条孩子可能有的情绪和对应的回应方式；avoid 写四条不要说的话或不要做的事。不得评价、诊断或给孩子贴标签，不得拿孩子和别人比较；checkNote 说明这是 AI 生成而非教师的报告，并说明这是 AI 草稿。",
  demo,
  sample: {
    childFirstName: "Maya",
    gradeLevel: 5,
    stage: "小学",
    topic: "这次考试没考好",
    notes: "",
  },
});
