import { DRAFT_NOTE, asNumber, asString, asStringArray, defineCnFeature, list, note, record, s, type Infer } from "../shared";

/**
 * 家庭作业辅导: how a parent can help with homework without doing it for
 * the child. It is shown to the family at once, labelled as written by AI
 * and not a teacher's report, because it restates only what the family can
 * already see about their own child.
 */

const SHAPE = record({
  principles: list(),
  /** 具体做法: each step and how to do it. */
  practices: list(record({ step: s(), how: s() })),
  avoid: list(),
  encouragement: list(),
  checkNote: s(),
});

export type HomeworkCoachDraft = Infer<typeof SHAPE>;

export interface HomeworkCoachInput {
  childFirstName: string;
  gradeLevel: number;
  /** 小学, 初中 or 高中. */
  stage: string;
  /** The Double Reduction limit for the grade in minutes, or null where none is set. */
  capMinutes: number | null;
  /** Titles of the work the child has due, soonest first. */
  work: string[];
  /** Approved teacher feedback the family can already see. */
  feedback: string[];
  notes: string;
}

function demo(p: HomeworkCoachInput): HomeworkCoachDraft {
  const name = asString(p.childFirstName, "孩子").trim() || "孩子";
  const grade = Math.max(1, Math.round(asNumber(p.gradeLevel, 5)));
  const cap = typeof p.capMinutes === "number" ? p.capMinutes : null;
  const work = asStringArray(p.work).slice(0, 5);
  const feedback = asStringArray(p.feedback).slice(0, 2);
  const notes = asString(p.notes).trim();

  return {
    principles: [
      "陪伴而不是代劳：作业由孩子自己完成，家长只提供安静的环境和必要的提醒。",
      "关注过程而不是只看对错：先问孩子是怎么想的，再看结果。",
      "让作业在约定的时间内结束：超时比做不完更消耗学习兴趣。",
    ],
    practices: [
      {
        step: "开始前",
        how:
          work.length > 0
            ? `和孩子一起看一遍今天的作业（${work.join("、")}），让孩子自己说出先做哪一项、每项大约需要多久。`
            : "和孩子一起回忆今天有哪些作业，让孩子自己安排先后顺序。",
      },
      {
        step: "进行中",
        how: "孩子遇到困难时，先问“你读题时知道了什么？”“你试过什么方法？”，不要直接给出答案或解题步骤。",
      },
      {
        step: "完成后",
        how:
          feedback.length > 0
            ? `请孩子对照老师的反馈（${feedback.join("；")}）自己检查一遍，再由家长看一眼是否完成，不代为批改。`
            : "请孩子自己检查一遍：题目是否读完整、步骤是否写清楚、有没有漏题。",
      },
      {
        step: "时间",
        how:
          cap === null
            ? "约定一个结束时间，到点就停，第二天让孩子带着问题去问老师。"
            : cap === 0
              ? "这个年级不布置书面家庭作业；如果学校有练习任务，应在校内完成。"
              : `各科作业合计不超过 ${cap} 分钟。如果超过，和孩子一起找出最耗时的一项，并告诉老师。`,
      },
    ],
    avoid: [
      "不要替孩子做题或直接告诉答案。",
      "不要在孩子做题时反复催促或批评。",
      "不要把作业与手机、电视或其他奖励反复交换条件。",
      "不要在班级群里比较孩子的作业情况。",
    ],
    encouragement: [
      `“${name}，我看到你今天自己安排了顺序，这很好。”`,
      "“这道题有点难，你愿意再试一次，我很高兴。”",
      "“做完了，你自己检查一遍吧，我陪着你。”",
    ],
    checkNote: note(
      "以上内容由 AI 生成，不是教师的报告；各科作业时间以学校和老师的安排为准。",
      notes ? "离线提供方无法使用您填写的备注。" : "",
      DRAFT_NOTE,
    ),
  };
}

export const cnHomeworkCoach = defineCnFeature("cn_homework_coach", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学学生的家长起草一份家庭作业辅导建议。用简体中文，语气温暖、具体。principles 写三条原则；practices 分“开始前、进行中、完成后、时间”四步，每步给出可操作的做法，可以结合输入中孩子当前的作业和老师已批准的反馈；avoid 写四条家长应避免的做法；encouragement 写三句可以直接说给孩子听的鼓励语。所有建议都不能替孩子做题或直接给答案；checkNote 说明这是 AI 生成而非教师的报告，并说明这是 AI 草稿。",
  demo,
  sample: {
    childFirstName: "Maya",
    gradeLevel: 5,
    stage: "小学",
    capMinutes: 60,
    work: ["Adding fractions with unlike denominators", "Fraction word problems"],
    feedback: ["Keep writing each step so the reasoning is easy to follow."],
    notes: "",
  },
});
