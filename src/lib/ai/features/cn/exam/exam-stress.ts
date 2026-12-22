import { DRAFT_NOTE, asString, defineCnFeature, int, list, note, record, s, type Infer } from "../shared";

/**
 * 考前心理辅导: a session for students before or after an exam. It names
 * what to do and what to watch for; it never says that a student has a
 * condition, and it always says where to turn when distress does not pass.
 * The teacher types the topic and notes only: nothing from the database
 * reaches this tool.
 */

const SHAPE = record({
  title: s(),
  /** 辅导目标 */
  goals: list(),
  /** 活动流程: the stages of the session, the minutes each takes and what is done. */
  activities: list(record({ stage: s(), minutes: int(), content: s() })),
  /** 调节方法 */
  techniques: list(),
  /** 需要关注的信号 */
  signs: list(),
  /** 转介 */
  referral: s(),
  checkNote: s(),
});

export type ExamStressDraft = Infer<typeof SHAPE>;

export interface ExamStressInput {
  /** What the session is about, in the teacher's words. */
  topic: string;
  notes: string;
}

interface Session {
  goals: string[];
  activities: { stage: string; minutes: number; content: string }[];
  techniques: string[];
  signs: string[];
}

const GENERAL: Session = {
  goals: [
    "认识考试前出现紧张、担心是常见的反应，学会用具体的方法调节。",
    "学会把注意力放回当下能做的事，减少对结果的反复担心。",
    "知道遇到持续的情绪困扰时可以向谁求助。",
  ],
  activities: [
    { stage: "导入：说出我的感受", minutes: 5, content: "请每位同学用一个词写下此刻对考试的感觉，不署名；教师不评价，只说明紧张是常见的反应。" },
    { stage: "认识紧张", minutes: 8, content: "结合学生写下的词，讲解适度紧张有助于集中注意力，过度紧张时身体和想法会出现哪些信号。" },
    { stage: "呼吸放松练习", minutes: 10, content: "带领全班做腹式呼吸：吸气四拍、屏息两拍、呼气六拍，重复三组，练习时提示把注意力放在呼吸上。" },
    { stage: "把担心写下来", minutes: 10, content: "请学生写下最担心的一件事，再写下一件现在就能做的小事；同桌互相分享，教师不追问细节。" },
    { stage: "小结与约定", minutes: 7, content: "每人写下一句对自己的提醒，约定考前每天做一次呼吸练习；说明可以求助的老师和心理辅导室。" },
    { stage: "课后延伸", minutes: 5, content: "布置一周的练习：每天睡前做三组呼吸，记录自己的睡眠和情绪变化。" },
  ],
  techniques: [
    "腹式呼吸：吸气时腹部鼓起，呼气比吸气慢而长，每次三到五分钟。",
    "把担心写成具体的问题，再写下一步能做的最小行动。",
    "考前保持平时的作息，不在考前一夜临时改变习惯。",
    "做题卡住时先放下，做几次呼吸，再回到会做的题目上。",
    "把注意力放在当下的任务上，而不是反复想结果。",
  ],
  signs: [
    "持续失眠或食欲明显改变。",
    "情绪低落、易怒，或不愿与同学、家人交流。",
    "反复说头疼、肚子疼等身体不适。",
    "对考试表现出强烈的回避，或过度自责。",
    "提到不想上学，或觉得自己没有用。",
  ],
};

const SESSIONS: { keys: string[]; session: Session }[] = [
  {
    keys: ["焦虑", "紧张", "压力", "担心", "害怕", "恐惧"],
    session: {
      goals: ["认识考前焦虑的常见表现，减少对焦虑本身的担心。", "学会用呼吸和肌肉放松的方法缓解紧张。", "掌握考场上出现紧张时的应急调节方法。"],
      activities: [
        { stage: "导入：我的紧张从哪里来", minutes: 5, content: "请同学匿名写下最近一次感到紧张的时刻和当时的身体反应。" },
        { stage: "认识焦虑", minutes: 8, content: "讲解焦虑时身体和想法的变化，说明适度紧张与过度紧张的区别。" },
        { stage: "呼吸与肌肉放松", minutes: 12, content: "带领做腹式呼吸和渐进式肌肉放松：先绷紧再放松肩、臂、腿各部位。" },
        { stage: "考场上的三分钟", minutes: 10, content: "练习考场应急方法：停笔、放下、慢呼吸三次，再看下一道题。" },
        { stage: "小组分享", minutes: 6, content: "小组交流各自有效的方法，教师不追问个人经历。" },
        { stage: "小结", minutes: 4, content: "每人写下一句提醒自己的话，说明可以求助的老师和心理辅导室。" },
      ],
      techniques: [
        "腹式呼吸：慢吸气、慢呼气，每次三到五分钟。",
        "渐进式肌肉放松：依次绷紧再放松肩、臂、手、腿、脚。",
        "考场应急三步：停笔、放下、慢呼吸三次。",
        "把担心的事写下来，再写一件现在就能做的小事。",
        "积极的自我对话：提醒自己“先做会做的题”。",
      ],
      signs: ["持续失眠或食欲明显改变。", "情绪低落、易怒，或不愿与同学、家人交流。", "反复说头疼、肚子疼等身体不适。", "考试前反复请假或要求回家。", "对考试表现出强烈的回避，或过度自责。"],
    },
  },
  {
    keys: ["失眠", "睡眠", "睡不着", "熬夜", "休息"],
    session: {
      goals: ["认识睡眠对记忆和情绪的影响。", "学会在考前保持规律作息，减少睡前刺激。", "掌握躺下后放松身体和呼吸的方法。"],
      activities: [
        { stage: "导入：我的睡眠", minutes: 5, content: "请同学匿名写下最近一周的入睡时间和睡醒后的感受。" },
        { stage: "睡眠与考试", minutes: 8, content: "讲解睡眠不足对注意力、记忆和情绪的影响。" },
        { stage: "睡前放松练习", minutes: 12, content: "练习睡前身体扫描：从脚到头依次放松各部位，配合慢呼吸。" },
        { stage: "作息调整计划", minutes: 10, content: "每人制定考前一周的作息表，写明晚上停止学习的时间和睡前做的事。" },
        { stage: "分享与答疑", minutes: 6, content: "小组交流作息表，教师解答关于睡眠的常见疑问。" },
        { stage: "小结", minutes: 4, content: "约定按作息表执行，说明可以求助的老师和心理辅导室。" },
      ],
      techniques: [
        "每天固定时间起床，即使前一晚没睡好也按时起床。",
        "睡前半小时停止学习，把灯调暗，不看屏幕。",
        "躺下后做身体扫描和慢呼吸，不强迫自己入睡。",
        "白天安排适量运动，睡前不喝含咖啡因的饮料。",
        "如果躺了很久仍清醒，可以起身安静地坐一会儿，有困意再上床。",
      ],
      signs: ["连续多日入睡困难或早醒。", "白天持续困倦，注意力明显下降。", "因为担心睡眠而更加焦虑。", "情绪低落或易怒。", "食欲明显改变。"],
    },
  },
  {
    keys: ["考后", "成绩", "失利", "失败", "挫折", "难过", "沮丧", "公布"],
    session: {
      goals: ["接纳考试后的各种情绪，学会与情绪相处。", "把注意力从结果转向可以改进的具体做法。", "学会在情绪低落时主动求助。"],
      activities: [
        { stage: "导入：此刻的心情", minutes: 5, content: "请同学用一个词写下此刻的心情，不署名，教师不评价。" },
        { stage: "情绪没有对错", minutes: 8, content: "讲解考后出现失落、懊恼是常见的反应，情绪本身没有对错。" },
        { stage: "我的收获", minutes: 10, content: "请同学写下一件这次考试中做得好的事，再写下一件可以改进的事。" },
        { stage: "换个角度看结果", minutes: 10, content: "小组讨论一次考试能说明什么、不能说明什么，教师总结。" },
        { stage: "求助与支持", minutes: 8, content: "介绍可以求助的人：老师、家长、心理辅导室，练习一句求助的话。" },
        { stage: "小结", minutes: 4, content: "每人写下一件接下来要做的小事。" },
      ],
      techniques: [
        "允许自己有情绪，不急着压下去。",
        "把感受和想法写下来，写完再决定和谁说。",
        "和信任的人谈一谈，不独自承受。",
        "安排一次运动或散步，让身体先放松下来。",
        "把注意力转到下一步能做的一件小事上。",
      ],
      signs: ["考后情绪低落持续两周以上没有缓解。", "不愿谈论考试，或看到试卷就情绪激动。", "食欲或睡眠明显改变。", "把自己关起来，不愿与人交流。", "流露出自我否定的话。"],
    },
  },
  {
    keys: ["倦怠", "疲劳", "疲惫", "厌学", "效率", "复习", "冲刺"],
    session: {
      goals: ["认识疲劳的信号，学会主动休息。", "掌握劳逸结合的复习节奏。", "学会把大任务拆小，找回掌控感。"],
      activities: [
        { stage: "导入：我的能量条", minutes: 5, content: "请同学给自己的精力打分，并写下一个最近的疲劳信号。" },
        { stage: "疲劳的信号", minutes: 8, content: "讲解持续疲劳对注意力、记忆和情绪的影响。" },
        { stage: "主动休息练习", minutes: 10, content: "练习学习一段时间后起身活动的安排，演示几种课间放松动作。" },
        { stage: "拆解任务", minutes: 12, content: "把今天的复习任务拆成三件小事，每件写明完成的标准。" },
        { stage: "分享", minutes: 6, content: "小组交流拆分任务的方法，教师点评。" },
        { stage: "小结", minutes: 4, content: "约定每天留出休息时间，说明可以求助的老师和心理辅导室。" },
      ],
      techniques: [
        "学习一段时间后起身活动，远眺和喝水。",
        "把大任务拆成三件小事，每件写明完成的标准。",
        "保证睡眠，不靠熬夜补进度。",
        "每天安排适量运动，帮助恢复精力。",
        "和同学结伴复习，互相讲解不懂的地方。",
      ],
      signs: ["持续疲惫，休息后也难以恢复。", "注意力难以集中，复习效率明显下降。", "对学习表现出抵触或无所谓的态度。", "情绪易怒或低落。", "睡眠和食欲明显改变。"],
    },
  },
];

const REFERRAL =
  "如果学生持续出现上述表现，或痛苦明显影响学习和生活，应及时转介学校心理辅导室，必要时由专业人员提供帮助。本活动不作出任何诊断，也不判断学生是否患有某种疾病。";

function demo(p: ExamStressInput): ExamStressDraft {
  const topic = asString(p.topic, "考前心理调适").trim() || "考前心理调适";
  const notes = asString(p.notes).trim();
  const own = SESSIONS.find((entry) => entry.keys.some((key) => topic.includes(key)));
  const session = own?.session ?? GENERAL;

  return {
    title: `${topic}心理辅导活动设计`,
    goals: session.goals,
    activities: session.activities,
    techniques: session.techniques,
    signs: session.signs,
    referral: REFERRAL,
    checkNote: note(
      "本方案是心理辅导活动的设计，不是诊断或治疗；活动流程按一课时 45 分钟安排，请按实际课时调整。",
      "如果学生持续出现明显痛苦，请按转介说明联系学校心理辅导室或专业人员。",
      own ? "" : "离线提供方没有收录这个主题，使用了通用的考前心理辅导方案，请结合主题调整。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnExamStress = defineCnFeature("cn_exam_stress", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学教师起草一次“考前心理辅导”活动的设计，主题由输入的 topic 给出。用简体中文，语气温和、具体。goals 写三条辅导目标；activities 写活动流程，每个环节写名称（stage）、分钟数（minutes，整数）和做法（content）；techniques 写学生可以自己使用的调节方法；signs 写教师需要关注的表现；referral 必须写明：学生持续出现明显痛苦时，应转介学校心理辅导室，必要时由专业人员提供帮助。不得对任何学生作出诊断，不得声称能判断学生是否患有某种疾病，不得点名或描述具体学生，不得引用政策文件的条目编号；checkNote 说明这是活动设计而非诊断或治疗，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "考前焦虑",
    notes: "班里最近有几位同学说一考试就睡不着。",
  },
});
