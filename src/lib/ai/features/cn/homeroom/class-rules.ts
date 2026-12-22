import { DRAFT_NOTE, asString, defineCnFeature, list, note, record, s, type Infer } from "../shared";
import { NOTES_UNUSED, pick, topicOf } from "./offline";

/**
 * 班级公约: the rules a class agrees on, with what the class agrees to do
 * and what follows when a rule is broken. What follows is always
 * educational: it never includes corporal punishment, a fine or public
 * humiliation, and the cautions say so. The offline answer holds the rules
 * every class needs and adds the ones the topic names; it cannot read the
 * notes that describe the class.
 */

const SHAPE = record({
  title: s(),
  /** 条款: each rule, what the class agrees to do, and what follows when it is broken. */
  rules: list(record({ rule: s(), agreement: s(), consequence: s() })),
  rewards: list(),
  implementation: list(),
  cautions: list(),
  checkNote: s(),
});

export type ClassRulesDraft = Infer<typeof SHAPE>;

export interface ClassRulesInput {
  topic: string;
  /** What the teacher knows about the class. Only a model reads this. */
  notes: string;
}

interface Rule {
  rule: string;
  agreement: string;
  consequence: string;
}

interface Focus {
  keys: string[];
  rules: Rule[];
}

/** The rules every class needs, whatever the topic. */
const BASE_RULES: Rule[] = [
  {
    rule: "尊重同学和老师",
    agreement: "说话有礼貌，不起外号，不嘲笑别人的缺点；见到老师主动问好。",
    consequence: "第一次由教师或班委私下提醒，说明错在哪里；再次发生时，请他自己想一个补救办法（如向对方道歉），并在班会上就事论事、不点名。",
  },
  {
    rule: "按时到校，课前做好准备",
    agreement: "早读前到校，铃声响之前进教室；课桌上只放本节课要用的东西。",
    consequence: "迟到的同学课后说明原因并补上耽误的内容；连续迟到时，班主任与家长联系，一起找原因。",
  },
  {
    rule: "保持教室和校园整洁",
    agreement: "不乱扔垃圾，自己的东西自己收拾；离开教室时关灯、关窗、关电扇。",
    consequence: "发现垃圾随手捡起；没收拾好的由本人整理好再离开，不让别人替他收拾。",
  },
  {
    rule: "认真上好每一节课",
    agreement: "上课专心听讲，积极思考，不做与课堂无关的事；有问题先举手。",
    consequence: "影响课堂秩序时，教师先提醒，课后单独谈话；不因一次违纪就否定一个同学。",
  },
];

const FOCUSES: Focus[] = [
  {
    keys: ["纪律", "课堂", "规矩", "规则", "课间"],
    rules: [
      {
        rule: "课堂发言先举手，不随意插话",
        agreement: "有问题先举手，等老师请到再发言；别人发言时认真听，不打断。",
        consequence: "第一次由任课教师当场提醒；反复出现时，课后由班主任单独谈话，一起想一个提醒自己的办法。",
      },
      {
        rule: "课间文明休息",
        agreement: "课间在教室内外安静活动，不追逐打闹，不在走廊踢球，不在楼梯上打闹。",
        consequence: "违反时先停下，再由班委说明危险在哪里；造成损失的，一起商量怎么弥补。",
      },
    ],
  },
  {
    keys: ["作业", "学习", "学业"],
    rules: [
      {
        rule: "作业独立、按时完成",
        agreement: "当天的作业当天完成，不抄袭，不让别人代写；不会的题先自己想，再问老师或同学。",
        consequence: "没按时交的，当天补交并说明原因；教师课后单独辅导，不在全班点名批评。",
      },
    ],
  },
  {
    keys: ["卫生", "值日", "清洁", "环境"],
    rules: [
      {
        rule: "值日认真负责",
        agreement: "值日生按分工完成扫地、擦黑板、摆桌椅、倒垃圾；放学前检查门窗和电灯。",
        consequence: "没做好的由值日小组当天补做，并一起商量怎么改进分工；连续几次没做好，由班主任和小组一起找原因。",
      },
    ],
  },
  {
    keys: ["文明", "礼仪", "礼貌"],
    rules: [
      {
        rule: "文明用语，礼貌待人",
        agreement: "说话不带脏字，不起外号，不嘲笑同学；见到老师主动问好，借用东西先征得同意。",
        consequence: "出现时由教师或班委私下提醒，并请他向对方道歉；不把过错公开，不让全班讨论某个同学的过错。",
      },
    ],
  },
  {
    keys: ["安全", "交通", "平安"],
    rules: [
      {
        rule: "把安全放在第一位",
        agreement: "不在危险的地方玩耍，不带危险物品进校园，上下楼梯靠右行，集会时按秩序排队。",
        consequence: "发现危险行为立即制止并说明原因；造成伤害的，先处理伤情，再一起分析原因、商量怎么防止再发生。",
      },
    ],
  },
  {
    keys: ["网络", "手机", "电子产品", "上网", "游戏"],
    rules: [
      {
        rule: "合理使用手机和网络",
        agreement: "手机进校园后交由老师统一保管，放学后取回；不沉迷网络游戏，不在班级群里发布不当内容。",
        consequence: "违反时由班主任与家长联系，说明情况并商量办法；手机由家长保管一段时间后，视情况恢复。",
      },
    ],
  },
  {
    keys: ["体育", "两操", "运动", "锻炼", "做操"],
    rules: [
      {
        rule: "认真做好两操和体育锻炼",
        agreement: "眼保健操和广播体操认真做，不敷衍；体育课和课外活动穿合适的鞋服，听从老师安排。",
        consequence: "做得不认真的，由体育委员提醒并请他跟着再做一遍；不公开排名，不让同学难堪。",
      },
    ],
  },
  {
    keys: ["团结", "合作", "集体", "友爱"],
    rules: [
      {
        rule: "互相帮助，不排挤任何同学",
        agreement: "同学有困难时主动帮忙，不拉帮结派，不孤立、不排挤任何同学。",
        consequence: "出现排挤时，教师分别了解情况并单独谈话，帮助同学恢复关系；不让双方当面对质。",
      },
    ],
  },
  {
    keys: ["诚信", "守信", "考试", "作弊"],
    rules: [
      {
        rule: "诚信应考",
        agreement: "考试独立作答，不抄袭、不传纸条、不夹带资料；不替别人作弊，也不让别人抄自己的答案。",
        consequence: "按学校的考试纪律处理，并由班主任与家长联系；处理时对事不对人，不给同学贴标签。",
      },
    ],
  },
  {
    keys: ["节约", "粮食", "光盘", "水电", "勤俭"],
    rules: [
      {
        rule: "爱惜粮食，节约水电",
        agreement: "打饭按需取用，不剩饭剩菜；离开教室随手关灯、关电扇，节约用水。",
        consequence: "剩饭较多时由值日生提醒，并一起商量打饭的份量；不搞惩罚性措施。",
      },
    ],
  },
  {
    keys: ["图书", "阅读", "读书", "书"],
    rules: [
      {
        rule: "爱护图书角的图书",
        agreement: "借书登记，按时归还；不折页、不涂画，损坏时主动说明并一起修补。",
        consequence: "损坏的图书由借书的同学和老师一起修补；丢失的，由家长和学校商量补购办法，不当众追究。",
      },
    ],
  },
];

function demo(p: ClassRulesInput): ClassRulesDraft {
  const topic = topicOf(p.topic);
  const notes = asString(p.notes).trim();
  const focus = pick(topic, FOCUSES);
  const named = /公约|规则|约定|守则|纪律/.test(topic);

  return {
    title: named ? topic : `“${topic}”班级公约`,
    rules: [...(focus ? focus.rules : []), ...BASE_RULES],
    rewards: [
      "对遵守公约的同学，以具体的肯定为主：班会上的口头表扬、班级荣誉、家校沟通中的正面反馈。",
      "奖励以集体荣誉为主（如流动红旗、小组积分），避免只用个人排名给同学施加压力。",
      "奖励不与金钱挂钩，不搞物质攀比；可以是一本好书、一次当“一日班长”的机会。",
      "奖励的办法由全班共同商定，公开透明，让每位同学都有争取的机会。",
    ],
    implementation: [
      "公约由全班同学共同讨论、逐条表决通过后再定稿，不搞“老师说了算”。",
      "定稿后张贴在教室显眼的位置，并请每位同学签名或写下自己的一条承诺。",
      "由班委和值日班长负责日常提醒，班主任每周小结一次，做到的及时表扬。",
      "公约试行两周后再讨论修订一次；确实做不到的条款要改，而不是只罚不做。",
      "把公约发给家长，让家里也知道并配合，尤其是作息、手机和作业方面的约定。",
    ],
    cautions: [
      "违反公约的处理必须是教育性的：不得体罚或变相体罚，不得罚款，不得在全班或家长群里羞辱、讽刺、孤立学生。",
      "不把学生的违规记录公开张贴或排名，不给同学贴“差生”“捣蛋鬼”之类的标签。",
      "涉及家庭困难、身体状况或情绪问题的行为，先了解原因，不急于按公约处理。",
      "同一件事的处理要前后一致；对事不对人，不因成绩好坏区别对待。",
    ],
    checkNote: note(
      "请结合本班实际逐条讨论后再定稿；涉及处理办法的条款，请对照学校的规章制度和禁止体罚、变相体罚的要求核对。",
      focus ? "" : `离线提供方没有从“${topic}”中认出侧重点，以上是每班都需要的通用条款，请按本班情况补充。`,
      notes ? NOTES_UNUSED : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnClassRules = defineCnFeature("cn_class_rules", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学班主任起草一份班级公约，主题和班级情况由输入给出。用简体中文，语气平实、具体。rules 写五到七条，每条写明条款名称、全班约定的具体做法，以及违反时的处理办法；处理办法必须是教育性的，目的是让同学明白错在哪里并改正，不得体罚或变相体罚，不得罚款，不得在全班或家长群里羞辱、讽刺、孤立学生。rewards 写三四条奖励办法，implementation 写公约如何讨论、通过、执行和修订，cautions 写三四条注意事项，其中必须写明不得体罚、不得罚款、不得公开羞辱学生。不得引用或编造文件原文和条目编号；checkNote 提醒教师结合本班实际逐条讨论后再定稿，并说明这是 AI 草稿。",
  demo,
  sample: { topic: "课间纪律", notes: "班里最近课间追逐打闹的比较多，男生尤其明显。" },
});
