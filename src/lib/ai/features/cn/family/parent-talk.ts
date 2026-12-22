import { DRAFT_NOTE, asString, defineCnFeature, lines, list, note, record, s, type Infer } from "../shared";

/**
 * 家长沟通话术: what to say in a difficult conversation with a parent. The
 * topic is the purpose of the call and the notes are the situation. `facts`
 * restates the notes and nothing else, so the draft never states a cause the
 * teacher did not write down.
 */

const SHAPE = record({
  title: s(),
  goal: s(),
  opening: s(),
  /** 事实: only what the notes say. */
  facts: list(),
  empathy: list(),
  suggestions: list(),
  closing: s(),
  /** 避免说的话 */
  avoid: list(),
  checkNote: s(),
});

export type ParentTalkDraft = Infer<typeof SHAPE>;

export interface ParentTalkInput {
  /** The purpose of the call, in the teacher's words. */
  topic: string;
  /** The situation as the teacher observed it. */
  notes: string;
}

interface Purpose {
  match: RegExp;
  goal: string;
  suggestions: string[];
  avoid: string[];
}

const PURPOSES: Purpose[] = [
  {
    match: /成绩|学习|考试|退步|跟不上|基础/,
    goal: "让家长了解孩子目前的学习情况，一起找出家里可以支持孩子的一两件事。",
    suggestions: [
      "先说清楚孩子在学校做了什么、做到了什么，再谈需要改进的地方。",
      "把问题说具体：哪一门、哪一类作业、在什么时间出现。",
      "和家长一起确定一件家里可以做的事，比如每天看一眼作业是否完成。",
      "约定两周后再联系，说说进展。",
    ],
    avoid: ["不说“你家孩子就是不努力”这类评价。", "不承诺提高多少分。"],
  },
  {
    match: /作业|不交|拖拉|磨蹭|没写/,
    goal: "了解孩子在家写作业的情况，和家长一起商量一个可以坚持的做法。",
    suggestions: [
      "问一问孩子在家写作业的时间和环境，听家长说说困难。",
      "把学校的作业要求说清楚：什么时候交、怎样算完成。",
      "一起定一个固定的作业时间和结束时间，到点就停。",
      "约定一周后再联系，看做法是否有效。",
    ],
    avoid: ["不把没交作业的原因直接归到家长身上。", "不在群里说孩子没交作业。"],
  },
  {
    match: /出勤|迟到|缺勤|请假|旷课|早退/,
    goal: "了解孩子出勤情况背后的实际困难，商量怎样保证孩子按时到校。",
    suggestions: [
      "先说清楚学校看到的情况：哪几天、什么时间。",
      "问一问家里在出门时间上有什么困难，不急着下结论。",
      "一起定一个可行的作息安排，必要时说明学校的请假手续。",
      "一周后确认情况有没有改善。",
    ],
    avoid: ["不把缺勤直接说成孩子或家长不重视。", "不在班级群里点名说缺勤。"],
  },
  {
    match: /纪律|行为|课堂|打架|违反|校规|吵/,
    goal: "把孩子在学校的具体行为告诉家长，一起商量怎样帮助孩子改进。",
    suggestions: [
      "只说具体的行为和发生的时间，不评价孩子的性格。",
      "说明学校的处理方式和已经做过的工作。",
      "请家长说说孩子在家的表现，一起找可以替代的做法。",
      "约定一段时间后再沟通进展。",
    ],
    avoid: ["不用“问题学生”“总是惹事”这样的说法。", "不把责任推给家长。"],
  },
  {
    match: /情绪|心理|低落|不愿上学|厌学|焦虑|哭/,
    goal: "让家长知道学校看到的情况，一起商量怎样给孩子稳定的支持。",
    suggestions: [
      "先说观察到的情况：什么时候、什么表现，持续了多久。",
      "建议家长先听孩子说，不急着讲道理或追问原因。",
      "介绍学校的心理教师和可以求助的渠道，由家长决定是否使用。",
      "约定保持联系，有新情况及时沟通。",
    ],
    avoid: ["不对孩子的情况下任何诊断或结论。", "不说“孩子想太多”这类话。"],
  },
  {
    match: /同学|同伴|朋友|欺凌|被欺负|孤立|交往/,
    goal: "把同伴交往中发生的事告诉家长，一起商量怎样保护孩子。",
    suggestions: [
      "把事情经过说清楚：谁、什么时候、在哪里、发生了什么。",
      "说明学校已经采取的措施和接下来的安排。",
      "请家长告诉孩子：遇到这样的事不是他的错，可以告诉老师和家长。",
      "约定几天后反馈情况。",
    ],
    avoid: ["不把孩子之间的矛盾说成双方都有错，除非确实如此。", "不在群里讨论这件事。"],
  },
  {
    match: /手机|电子产品|游戏|网络/,
    goal: "和家长一起商量电子产品使用的规则，让规则由全家共同遵守。",
    suggestions: [
      "先听家长说说孩子在家的使用情况，不急着给建议。",
      "介绍学校关于手机和电子产品的规定，说明理由。",
      "建议全家一起定约定：时间、内容、放在哪里。",
      "约定一段时间后再交流。",
    ],
    avoid: ["不要求家长用没收或打骂的方式处理。", "不把使用电子产品直接说成孩子的问题。"],
  },
  {
    match: /身体|健康|生病|过敏|受伤/,
    goal: "让家长知道孩子在校的身体情况，商量在校期间怎样照顾孩子。",
    suggestions: [
      "说明学校观察到的情况和已经采取的措施。",
      "请家长提供必要的健康信息和医生的建议。",
      "一起商量体育课、课间活动和饮食上需要注意的地方。",
      "说明学校在紧急情况下的处理流程。",
    ],
    avoid: ["不对孩子的健康状况下结论。", "不要求家长提供与在校照顾无关的健康信息。"],
  },
  {
    match: /家庭|经济|困难|资助|变故/,
    goal: "让家长知道学校可以提供哪些支持，商量怎样减轻孩子的负担。",
    suggestions: [
      "先说明学校的资助项目和申请方式，让家长知道可以怎样求助。",
      "强调孩子在学校不会被区别对待，也不会被同学知道。",
      "一起商量孩子在校期间可以减少哪些负担。",
      "约定由固定的老师负责联系，不让家长反复说明情况。",
    ],
    avoid: ["不追问与支持无关的家庭细节。", "不在任何场合谈论家庭情况。"],
  },
  {
    match: /配合|沟通|家长会|联系|家校/,
    goal: "和家长对齐家校沟通的方式，让以后的联系更顺畅。",
    suggestions: [
      "说明学校联系家长的方式和时间，避免打扰家长的工作。",
      "问一问家长更方便的联系渠道。",
      "把需要家长配合的事项说清楚，说明每一项的理由。",
      "约定下次沟通的时间和内容。",
    ],
    avoid: ["不把沟通不畅的责任推给家长。", "不在群里公开讨论沟通方式的问题。"],
  },
];

const GENERAL_AVOID = [
  "不在班级群里谈孩子的情况。",
  "不给孩子贴标签，也不用“总是”“从来不”这样的说法。",
  "不在没有依据的情况下断定原因。",
  "不承诺学校做不到的事。",
];

function demo(p: ParentTalkInput): ParentTalkDraft {
  const topic = asString(p.topic, "孩子的情况").trim() || "孩子的情况";
  const all = lines(asString(p.notes));
  const facts = all.slice(0, 10).map((line) => line.slice(0, 200));
  const dropped = all.length - facts.length;
  const cut = all.slice(0, 10).some((line) => line.length > 200);
  const hasFacts = facts.length > 0;
  const purpose = PURPOSES.find((entry) => entry.match.test(topic));

  return {
    title: `与家长沟通：${topic}`,
    goal: purpose?.goal ?? `围绕“${topic}”与家长沟通，说明学校看到的情况，听取家长的看法，一起确定下一步。`,
    opening: `“您好，我是孩子的班主任。打扰您几分钟，想和您聊一聊关于${topic}的事。”`,
    facts,
    empathy: [
      "我理解您听到这件事时可能会有些担心。",
      "您比我更了解孩子在家里的样子，也请您说说您的看法。",
      "今天的目标是一起想办法，不是要追究谁的责任。",
    ],
    suggestions: purpose?.suggestions ?? [
      "把学校看到的情况说清楚，再听家长说说家里的情况。",
      "一起确定一件家里可以做的事。",
      "约定下次联系的时间。",
    ],
    closing: "今天说的几点，我们一起记下来；过两周我再和您联系，说说进展。您有需要，随时私信我。",
    avoid: [...GENERAL_AVOID, ...(purpose?.avoid ?? [])],
    checkNote: note(
      "facts 只复述了您填写的备注，没有补充原因；请确认每一条都与事实一致。",
      hasFacts
        ? "离线提供方无法使用您填写的备注进行推演，只把备注原样列为事实，没有补充任何原因。"
        : "尚未填写情况记录，facts 为空，请在通话前写下您观察到的事实。",
      dropped > 0 ? `备注共有 ${all.length} 行，这里只列出了前 ${facts.length} 行，其余 ${dropped} 行没有列出。` : "",
      cut ? "有较长的条目被截断到 200 个字，请核对原文。" : "",
      purpose ? "" : `离线提供方没有收录“${topic}”这类沟通目的的现成话术，建议是通用写法，请按实际情况调整。`,
      DRAFT_NOTE,
    ),
  };
}

export const cnParentTalk = defineCnFeature("cn_parent_talk", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学班主任起草一次与家长沟通的话术，topic 是沟通的目的，notes 是班主任观察到的情况。用简体中文，语气尊重、务实。title 写这次沟通的名称；goal 写这次沟通想达到的目标；opening 写一句开场白；facts 只复述 notes 中写到的具体情况，一条一条列出，不得增加 notes 中没有的事实，也不得推断原因，notes 为空时 facts 为空数组；empathy 写三句表达理解的话；suggestions 写三到四条具体的建议；closing 写结束语；avoid 写四到六条不要说或不要做的事，其中必须包括不在班级群里谈孩子的情况、不给孩子贴标签、不在没有依据时断定原因。不得比较孩子，不得下诊断或结论，不得引用法律法规的条款编号；checkNote 说明 facts 只复述了备注，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "孩子最近作业拖拉",
    notes: "这周有三次数学作业没有按时交。\n课堂上做题时经常走神，需要提醒两次。",
  },
});
