import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { cnClassMeeting, type ClassMeetingDraft } from "@/lib/ai/features/cn/homeroom/class-meeting";
import { cnFlagSpeech, type FlagSpeechDraft } from "@/lib/ai/features/cn/homeroom/flag-speech";
import { cnClassRules, type ClassRulesDraft } from "@/lib/ai/features/cn/homeroom/class-rules";
import { cnHomeVisitOutline, type HomeVisitOutlineDraft } from "@/lib/ai/features/cn/homeroom/home-visit-outline";
import { cnBullyingLesson, type BullyingLessonDraft } from "@/lib/ai/features/cn/homeroom/bullying-lesson";
import { cnMentalHealthLesson, type MentalHealthLessonDraft } from "@/lib/ai/features/cn/homeroom/mental-health-lesson";
import { cnSafetyLesson, type SafetyLessonDraft } from "@/lib/ai/features/cn/homeroom/safety-lesson";
import { cnLaborEducation, type LaborEducationDraft } from "@/lib/ai/features/cn/homeroom/labor-education";
import { cnAestheticActivity, type AestheticActivityDraft } from "@/lib/ai/features/cn/homeroom/aesthetic-activity";
import { cnCultureEducation, type CultureEducationDraft } from "@/lib/ai/features/cn/homeroom/culture-education";

const run = async <T>(tool: string, payload: Record<string, unknown>) =>
  (await demoProvider.runTool(tool as Parameters<typeof demoProvider.runTool>[0], payload)).data as T;

const meeting = (payload: Record<string, unknown>) => run<ClassMeetingDraft>("cn_class_meeting", payload);
const speech = (payload: Record<string, unknown>) => run<FlagSpeechDraft>("cn_flag_speech", payload);
const rules = (payload: Record<string, unknown>) => run<ClassRulesDraft>("cn_class_rules", payload);
const visit = (payload: Record<string, unknown>) => run<HomeVisitOutlineDraft>("cn_home_visit_outline", payload);
const bullying = (payload: Record<string, unknown>) => run<BullyingLessonDraft>("cn_bullying_lesson", payload);
const mental = (payload: Record<string, unknown>) => run<MentalHealthLessonDraft>("cn_mental_health_lesson", payload);
const safety = (payload: Record<string, unknown>) => run<SafetyLessonDraft>("cn_safety_lesson", payload);
const labor = (payload: Record<string, unknown>) => run<LaborEducationDraft>("cn_labor_education", payload);
const aesthetic = (payload: Record<string, unknown>) => run<AestheticActivityDraft>("cn_aesthetic_activity", payload);
const culture = (payload: Record<string, unknown>) => run<CultureEducationDraft>("cn_culture_education", payload);

const CLASS = {
  subject: "Math",
  subjectZh: "数学",
  gradeLevel: 5,
  stage: "小学",
  competencies: ["数感", "量感", "符号意识", "运算能力"],
  notes: "",
};

/** Characters that are not white space: what a listener hears. */
const heard = (text: string) => text.replace(/\s/g, "").length;
const minutesOf = (stages: { minutes: number }[]) => stages.reduce((sum, stage) => sum + stage.minutes, 0);

const FEATURES = [
  cnClassMeeting,
  cnFlagSpeech,
  cnClassRules,
  cnHomeVisitOutline,
  cnBullyingLesson,
  cnMentalHealthLesson,
  cnSafetyLesson,
  cnLaborEducation,
  cnAestheticActivity,
  cnCultureEducation,
];

/** A feature of any input and output type, for the checks that hold for all of them. */
interface AnyFeature {
  name: string;
  instruction: string;
  sample: unknown;
  demo: (input: never) => unknown;
  validate: (value: unknown) => boolean;
}

const ALL: AnyFeature[] = FEATURES;

describe("the homeroom features", () => {
  it("asks for Simplified Chinese, a check note, and no article numbers", () => {
    for (const feature of ALL) {
      expect(feature.instruction, feature.name).toContain("简体中文");
      expect(feature.instruction, feature.name).toContain("checkNote");
      expect(feature.instruction, feature.name).not.toMatch(/第[一二三四五六七八九十百\d]+条/);
      expect(feature.instruction.length, feature.name).toBeGreaterThan(60);
    }
  });

  it("answers the same payload the same way every time", () => {
    for (const feature of ALL) {
      const first = JSON.stringify(feature.demo(feature.sample as never));
      const second = JSON.stringify(feature.demo(feature.sample as never));
      expect(second, feature.name).toBe(first);
      expect(feature.validate(feature.demo(feature.sample as never)), feature.name).toBe(true);
    }
  });

  it.each(ALL.map((feature) => feature.name))("%s turns away a wrong shape", (name) => {
    const feature = ALL.find((entry) => entry.name === name)!;
    const draft = feature.demo(feature.sample as never) as Record<string, unknown>;
    expect(feature.validate(undefined)).toBe(false);
    expect(feature.validate(null)).toBe(false);
    expect(feature.validate("a string")).toBe(false);
    expect(feature.validate([])).toBe(false);
    expect(feature.validate({})).toBe(false);
    expect(feature.validate({ ...draft, unexpected: true })).toBe(false);
    // One key missing, and one key of the wrong type, at the top level.
    const keys = Object.keys(draft);
    expect(feature.validate({ ...draft, [keys[0]]: undefined })).toBe(false);
    expect(feature.validate({ ...draft, [keys[0]]: 42 })).toBe(false);
  });

  it("takes the longest keyword, the last of equally long ones, and a topic inside a longer keyword", async () => {
    // The longest keyword wins: the lesson on the internet, not the general one on safety.
    const online = await safety({ topic: "网络安全", notes: "" });
    expect(online.mnemonic).toContain("密码");
    expect(online.checkNote).not.toContain("通用");
    // “暑假” and “安全” are as long as each other: the one that comes last, the head noun, wins.
    const safetyFirst = await meeting({ topic: "暑假安全", notes: "" });
    expect(safetyFirst.goals.join("")).toContain("安全风险");
    expect(safetyFirst.goals.join("")).not.toContain("假期和下学期");
    expect(safetyFirst.checkNote).not.toContain("通用流程");
    // The topic is part of a longer keyword.
    expect((await safety({ topic: "溺水", notes: "" })).mnemonic).toContain("私自下水不能行");
  });

  it("never takes a bank entry on a one-character keyword, and says that the answer is general", async () => {
    // Each of these holds a one-character keyword of an entry it has nothing to do with:
    // 书 (library books), 群 (online bullying), 礼 (etiquette) and 菜 (cooking).
    const rulesDraft = await rules({ topic: "书法", notes: "" });
    expect(rulesDraft.rules).toHaveLength(4);
    expect(rulesDraft.checkNote).toContain("通用条款");

    const bullyingDraft = await bullying({ topic: "群体", notes: "" });
    expect(bullyingDraft.goals.join("")).toContain("群体");
    expect(bullyingDraft.checkNote).toContain("通用");

    const cultureDraft = await culture({ ...CLASS, topic: "礼物", notes: "" });
    expect(cultureDraft.theme).toContain("礼物");
    expect(cultureDraft.checkNote).toContain("通用框架");

    const laborDraft = await labor({ ...CLASS, topic: "种菜", notes: "" });
    expect(laborDraft.tasks[0].task).toContain("种菜");
    expect(laborDraft.checkNote).toContain("通用框架");
  });
});

describe("offline class meeting", () => {
  it("runs a 35-minute meeting on a theme it holds", async () => {
    const draft = await meeting({ topic: "文明礼仪", notes: "" });
    expect(draft.title).toBe("“文明礼仪”主题班会");
    expect(draft.goals).toHaveLength(3);
    expect(draft.stages.map((stage) => stage.stage)).toEqual(["导入", "展开", "深化", "总结"]);
    expect(minutesOf(draft.stages)).toBeGreaterThanOrEqual(35);
    expect(minutesOf(draft.stages)).toBeLessThanOrEqual(40);
    expect(draft.stages.every((stage) => stage.content.length > 10 && stage.intent.length > 5)).toBe(true);
    expect(draft.preparation.length).toBeGreaterThanOrEqual(3);
    expect(draft.followUp).toContain("文明公约");
    expect(draft.cautions.length).toBeGreaterThanOrEqual(3);
    expect(draft.checkNote).toContain("时长");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(draft.checkNote).not.toContain("通用流程");
    expect(cnClassMeeting.validate(draft)).toBe(true);
  });

  it("composes a general meeting from a theme it does not hold, and says so", async () => {
    const draft = await meeting({ topic: "如何与同学相处", notes: "" });
    expect(draft.title).toContain("如何与同学相处");
    expect(minutesOf(draft.stages)).toBeGreaterThanOrEqual(35);
    expect(minutesOf(draft.stages)).toBeLessThanOrEqual(40);
    expect(draft.goals.join("")).toContain("如何与同学相处");
    expect(draft.checkNote).toContain("通用流程");
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await meeting({ topic: "文明礼仪", notes: "课间追逐打闹的比较多。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnClassMeeting.demo({ topic: 42, notes: null } as never);
    expect(cnClassMeeting.validate(draft)).toBe(true);
    expect(draft.title).toBe("“本主题”主题班会");
    expect(draft.stages).toHaveLength(4);
  });

  it("turns away a wrong shape at every level", () => {
    const draft = cnClassMeeting.demo({ topic: "文明礼仪", notes: "" });
    expect(cnClassMeeting.validate({ ...draft, goals: "one" })).toBe(false);
    expect(cnClassMeeting.validate({ ...draft, goals: [1] })).toBe(false);
    expect(cnClassMeeting.validate({ ...draft, stages: [{ stage: "导入" }] })).toBe(false);
    expect(cnClassMeeting.validate({ ...draft, stages: [{ ...draft.stages[0], minutes: "5" }] })).toBe(false);
    expect(cnClassMeeting.validate({ ...draft, stages: [{ ...draft.stages[0], minutes: 5.5 }] })).toBe(false);
    expect(cnClassMeeting.validate({ ...draft, stages: [{ ...draft.stages[0], extra: 1 }] })).toBe(false);
  });
});

describe("offline flag-raising speech", () => {
  it("writes a speech of two to three minutes on a theme it holds", async () => {
    const draft = await speech({ topic: "劳动最光荣", notes: "" });
    expect(draft.title).toBe("《劳动最光荣》");
    expect(draft.speech).toContain("老师们、同学们：");
    expect(draft.speech).toContain("环卫工人");
    expect(draft.speech).toContain("同学们，");
    expect(heard(draft.speech)).toBeGreaterThanOrEqual(400);
    expect(heard(draft.speech)).toBeLessThanOrEqual(600);
    expect(draft.minutes).toBeGreaterThanOrEqual(2);
    expect(draft.minutes).toBeLessThanOrEqual(3);
    expect(draft.closing).toContain("谢谢大家");
    expect(draft.checkNote).toContain("分钟");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnFlagSpeech.validate(draft)).toBe(true);
  });

  it("composes a real speech for any theme, and says when the theme is not one it holds", async () => {
    const draft = await speech({ topic: "如何与同学相处", notes: "" });
    expect(draft.speech).toContain("如何与同学相处");
    expect(draft.speech).toContain("先说认识");
    expect(draft.speech).toContain("再说行动");
    expect(heard(draft.speech)).toBeGreaterThanOrEqual(400);
    expect(heard(draft.speech)).toBeLessThanOrEqual(600);
    expect(draft.checkNote).toContain("通用稿");
  });

  it("keeps every theme it holds, and the general speech, inside two to three minutes", async () => {
    const themes = [
      "热爱祖国",
      "感恩父母",
      "劳动最光荣",
      "读书",
      "文明礼仪",
      "诚信",
      "垃圾分类",
      "交通安全",
      "团结同学",
      "为梦想奋斗",
      "科技与创新",
      "春节",
      "新学期",
      "毕业",
      "期末考试",
      "健康",
      "合理使用手机",
      "责任",
      "尊重他人",
      "如何与同学相处",
    ];
    for (const topic of themes) {
      const draft = await speech({ topic, notes: "" });
      expect(heard(draft.speech), topic).toBeGreaterThanOrEqual(400);
      expect(heard(draft.speech), topic).toBeLessThanOrEqual(600);
      expect(draft.minutes, topic).toBe(Math.max(2, Math.round(heard(draft.speech + draft.closing) / 200)));
    }
  });

  it("keeps a theme long enough to be a paragraph inside two to three minutes", async () => {
    // As long as a theme can be: the service takes 200 characters. One names a theme the bank
    // holds, the other names none, so the general speech is the one that is written.
    const themed = "安全".repeat(100);
    const general = "怎样把每天的课间十分钟过得既充实又有意义".repeat(10).slice(0, 200);
    expect(general).toHaveLength(200);
    for (const topic of [themed, general]) {
      const draft = await speech({ topic, notes: "" });
      expect(heard(draft.speech), topic.slice(0, 4)).toBeGreaterThanOrEqual(400);
      expect(heard(draft.speech), topic.slice(0, 4)).toBeLessThanOrEqual(600);
      expect(draft.minutes, topic.slice(0, 4)).toBeGreaterThanOrEqual(2);
      expect(draft.minutes, topic.slice(0, 4)).toBeLessThanOrEqual(3);
      expect(draft.minutes, topic.slice(0, 4)).toBe(Math.max(2, Math.round(heard(draft.speech + draft.closing) / 200)));
      // The theme is cut where the speech names it, so the speech is not the theme read out.
      expect(draft.speech).toContain("…》");
      expect(draft.speech).not.toContain(topic);
      expect(cnFlagSpeech.validate(draft)).toBe(true);
    }
    expect((await speech({ topic: themed, notes: "" })).speech).toContain("安全是学习和生活的前提");
    expect((await speech({ topic: general, notes: "" })).checkNote).toContain("通用稿");
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await speech({ topic: "读书", notes: "下周一由班长发言。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnFlagSpeech.demo({} as never);
    expect(cnFlagSpeech.validate(draft)).toBe(true);
    expect(draft.minutes).toBeGreaterThanOrEqual(2);
    expect(draft.minutes).toBeLessThanOrEqual(3);
  });

  it("turns away a wrong shape", () => {
    const draft = cnFlagSpeech.demo({ topic: "读书", notes: "" });
    expect(cnFlagSpeech.validate({ ...draft, speech: ["a"] })).toBe(false);
    expect(cnFlagSpeech.validate({ ...draft, minutes: "3" })).toBe(false);
    expect(cnFlagSpeech.validate({ ...draft, minutes: 2.5 })).toBe(false);
    expect(cnFlagSpeech.validate({ ...draft, closing: undefined })).toBe(false);
  });
});

describe("offline class rules", () => {
  it("adds the rules the topic names to the ones every class needs", async () => {
    const draft = await rules({ topic: "课间纪律", notes: "" });
    expect(draft.title).toBe("课间纪律");
    expect(draft.rules).toHaveLength(6);
    expect(draft.rules[0].rule).toContain("举手");
    expect(draft.rules.every((rule) => rule.agreement.length > 5 && rule.consequence.length > 5)).toBe(true);
    expect(draft.rewards.length).toBeGreaterThanOrEqual(3);
    expect(draft.implementation.length).toBeGreaterThanOrEqual(4);
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnClassRules.validate(draft)).toBe(true);
  });

  it("never punishes with a beating, a fine or public humiliation, and says so", async () => {
    for (const topic of ["课间纪律", "作业", "手机", "考试", "班级公约", "一个没有见过的主题"]) {
      const draft = await rules({ topic, notes: "" });
      const consequences = draft.rules.map((rule) => rule.consequence).join("");
      expect(consequences, topic).not.toContain("体罚");
      expect(consequences, topic).not.toContain("罚款");
      expect(consequences, topic).not.toContain("羞辱");
      const cautions = draft.cautions.join("");
      expect(cautions, topic).toContain("体罚");
      expect(cautions, topic).toContain("罚款");
      expect(cautions, topic).toContain("羞辱");
      expect(draft.checkNote, topic).toContain("体罚");
    }
  });

  it("gives the general rules for a topic it does not recognise, and says so", async () => {
    const draft = await rules({ topic: "如何与同学相处", notes: "" });
    expect(draft.rules).toHaveLength(4);
    expect(draft.checkNote).toContain("通用条款");
  });

  it("says when it could not use the notes that describe the class", async () => {
    const draft = await rules({ topic: "课间纪律", notes: "男生课间追逐打闹的比较多。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnClassRules.demo({ topic: [], notes: 7 } as never);
    expect(cnClassRules.validate(draft)).toBe(true);
    expect(draft.rules).toHaveLength(4);
  });

  it("turns away a wrong shape", () => {
    const draft = cnClassRules.demo({ topic: "课间纪律", notes: "" });
    expect(cnClassRules.validate({ ...draft, rules: [{ rule: "一条" }] })).toBe(false);
    expect(cnClassRules.validate({ ...draft, rules: [{ ...draft.rules[0], consequence: 1 }] })).toBe(false);
    expect(cnClassRules.validate({ ...draft, rules: [{ ...draft.rules[0], extra: "" }] })).toBe(false);
    expect(cnClassRules.validate({ ...draft, rewards: "一次表扬" })).toBe(false);
  });
});

describe("offline home visit outline", () => {
  it("asks and says what a visit for learning difficulties is about", async () => {
    const draft = await visit({ topic: "学习困难", notes: "" });
    expect(draft.title).toBe("“学习困难”家访提纲");
    expect(draft.purpose).toContain("学习");
    expect(draft.questions.length).toBeGreaterThanOrEqual(5);
    expect(draft.talkingPoints.length).toBeGreaterThanOrEqual(4);
    expect(draft.recordFields.length).toBeGreaterThanOrEqual(4);
    expect(draft.checkNote).toContain("隐私");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnHomeVisitOutline.validate(draft)).toBe(true);
  });

  it("always keeps the four cautions a home visit cannot do without", async () => {
    for (const topic of ["学习困难", "情绪状态", "家庭困难", "开学普访", "一个没有见过的主题"]) {
      const draft = await visit({ topic, notes: "" });
      const cautions = draft.cautions.join("");
      expect(cautions, topic).toContain("预约");
      expect(cautions, topic).toContain("两位教师同行");
      expect(cautions, topic).toContain("不在孩子面前");
      expect(cautions, topic).toContain("保护家庭隐私");
    }
  });

  it("gives a general outline for a reason it does not hold, and says so", async () => {
    const draft = await visit({ topic: "如何与同学相处", notes: "" });
    expect(draft.purpose).toContain("如何与同学相处");
    expect(draft.questions.length).toBeGreaterThanOrEqual(4);
    expect(draft.checkNote).toContain("通用提纲");
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await visit({ topic: "学习困难", notes: "作业经常不交。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnHomeVisitOutline.demo({} as never);
    expect(cnHomeVisitOutline.validate(draft)).toBe(true);
    expect(draft.cautions.length).toBeGreaterThanOrEqual(4);
  });

  it("turns away a wrong shape", () => {
    const draft = cnHomeVisitOutline.demo({ topic: "学习困难", notes: "" });
    expect(cnHomeVisitOutline.validate({ ...draft, questions: [null] })).toBe(false);
    expect(cnHomeVisitOutline.validate({ ...draft, purpose: 1 })).toBe(false);
    expect(cnHomeVisitOutline.validate({ ...draft, recordFields: undefined })).toBe(false);
  });
});

describe("offline anti-bullying lesson", () => {
  it("teaches one kind of bullying, and always says where to get help", async () => {
    const draft = await bullying({ topic: "起外号", notes: "" });
    expect(draft.title).toContain("起外号");
    expect(draft.goals).toHaveLength(3);
    expect(draft.goals.join("")).toContain("外号");
    expect(draft.signs.length).toBeGreaterThanOrEqual(6);
    expect(draft.steps.length).toBeGreaterThanOrEqual(5);
    expect(draft.activities.map((activity) => activity.stage)).toEqual(["导入", "认识", "聚焦", "演练", "约定"]);
    expect(draft.activities.every((activity) => activity.content.length > 10)).toBe(true);
    expect(draft.teacherNotes.length).toBeGreaterThanOrEqual(5);
    expect(draft.checkNote).toContain("求助渠道");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnBullyingLesson.validate(draft)).toBe(true);
  });

  it("names the places a student can turn to, whatever the topic", async () => {
    for (const topic of ["起外号", "网络欺凌", "孤立同学", "索要财物", "防欺凌教育", "一个没有见过的主题"]) {
      const draft = await bullying({ topic, notes: "" });
      expect(draft.channels.length, topic).toBeGreaterThanOrEqual(5);
      const channels = draft.channels.join("");
      expect(channels, topic).toContain("班主任");
      expect(channels, topic).toContain("心理辅导室");
      expect(channels, topic).toContain("德育处");
      expect(channels, topic).toContain("家长");
      expect(channels, topic).toContain("报警");
    }
  });

  it("gives a general lesson for a topic it does not hold, and says so", async () => {
    const draft = await bullying({ topic: "如何与同学相处", notes: "" });
    expect(draft.goals.join("")).toContain("如何与同学相处");
    expect(draft.activities).toHaveLength(5);
    expect(draft.checkNote).toContain("通用");
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await bullying({ topic: "起外号", notes: "有同学因此不愿意来上学。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnBullyingLesson.demo({ topic: {}, notes: [] } as never);
    expect(cnBullyingLesson.validate(draft)).toBe(true);
    expect(draft.channels.length).toBeGreaterThan(0);
  });

  it("turns away a wrong shape", () => {
    const draft = cnBullyingLesson.demo({ topic: "起外号", notes: "" });
    expect(cnBullyingLesson.validate({ ...draft, channels: "班主任" })).toBe(false);
    expect(cnBullyingLesson.validate({ ...draft, activities: [{ stage: "导入" }] })).toBe(false);
    expect(cnBullyingLesson.validate({ ...draft, activities: [{ ...draft.activities[0], content: 3 }] })).toBe(false);
  });
});

describe("offline mental health lesson", () => {
  it("runs a lesson on exam nerves, and says when to refer", async () => {
    const draft = await mental({ topic: "考试焦虑", notes: "" });
    expect(draft.title).toBe("“考试焦虑”心理健康教育课");
    expect(draft.goals).toHaveLength(3);
    expect(draft.activities.map((activity) => activity.stage)).toEqual(["暖身", "展开", "练习", "总结"]);
    expect(minutesOf(draft.activities)).toBeGreaterThanOrEqual(35);
    expect(minutesOf(draft.activities)).toBeLessThanOrEqual(40);
    expect(draft.techniques.length).toBeGreaterThanOrEqual(3);
    expect(draft.signs.length).toBeGreaterThanOrEqual(4);
    expect(draft.referral).toContain("心理辅导室");
    expect(draft.referral).toContain("专业人员");
    expect(draft.checkNote).toContain("不作任何诊断");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnMentalHealthLesson.validate(draft)).toBe(true);
  });

  it("never diagnoses and never says a student has a condition", async () => {
    for (const topic of ["考试焦虑", "情绪管理", "抑郁情绪", "睡眠", "毕业", "一个没有见过的主题"]) {
      const draft = await mental({ topic, notes: "" });
      const text = JSON.stringify(draft);
      expect(text, topic).not.toContain("患有");
      expect(text, topic).not.toContain("确诊");
      expect(text, topic).not.toContain("抑郁症");
      expect(text, topic).not.toContain("诊断为");
      expect(draft.referral, topic).toContain("心理辅导室");
      expect(draft.referral, topic).toContain("不作任何诊断");
    }
  });

  it("gives a general lesson for a topic it does not hold, and says so", async () => {
    const draft = await mental({ topic: "如何与同学相处", notes: "" });
    expect(draft.goals.join("")).toContain("如何与同学相处");
    expect(draft.checkNote).toContain("通用框架");
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await mental({ topic: "考试焦虑", notes: "期末前班里普遍比较紧张。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnMentalHealthLesson.demo({} as never);
    expect(cnMentalHealthLesson.validate(draft)).toBe(true);
    expect(draft.referral).toContain("心理辅导室");
    expect(minutesOf(draft.activities)).toBe(35);
  });

  it("turns away a wrong shape", () => {
    const draft = cnMentalHealthLesson.demo({ topic: "考试焦虑", notes: "" });
    expect(cnMentalHealthLesson.validate({ ...draft, referral: undefined })).toBe(false);
    expect(cnMentalHealthLesson.validate({ ...draft, activities: [{ ...draft.activities[0], minutes: "5" }] })).toBe(false);
    expect(cnMentalHealthLesson.validate({ ...draft, techniques: [1] })).toBe(false);
  });
});

describe("offline safety lesson", () => {
  it.each([
    ["交通安全", "一停二看三通过"],
    ["消防安全", "119"],
    ["防溺水", "不私自下水"],
    ["食品安全", "洗手"],
    ["用电安全", "触电"],
    ["防诈骗", "验证码"],
    ["地震", "课桌下"],
    ["踩踏", "握拳"],
    ["网络安全", "密码"],
  ])("teaches %s with its own points, cases and mnemonic", async (topic, expected) => {
    const draft = await safety({ topic, notes: "" });
    expect(draft.title).toContain(topic);
    expect(draft.goals).toHaveLength(3);
    expect(draft.points.length).toBeGreaterThanOrEqual(5);
    expect(draft.cases.length).toBeGreaterThanOrEqual(3);
    expect(draft.cases.every((entry) => entry.situation.length > 5 && entry.rightAction.length > 5)).toBe(true);
    expect(draft.activities.length).toBeGreaterThanOrEqual(3);
    expect(draft.mnemonic.length).toBeGreaterThan(10);
    expect(JSON.stringify(draft)).toContain(expected);
    expect(draft.checkNote).toContain("当地");
    expect(draft.checkNote).toContain("逐条核对");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(draft.checkNote).not.toContain("通用");
    expect(cnSafetyLesson.validate(draft)).toBe(true);
  });

  it("tells the specific kinds apart from a general safety topic", async () => {
    expect((await safety({ topic: "网络安全", notes: "" })).mnemonic).toContain("密码");
    expect((await safety({ topic: "用电安全", notes: "" })).mnemonic).toContain("湿手");
    expect((await safety({ topic: "安全", notes: "" })).checkNote).toContain("通用");
    expect((await safety({ topic: "校园安全", notes: "" })).checkNote).toContain("通用");
  });

  it("writes a general lesson for a kind of safety it does not hold, and says so", async () => {
    const draft = await safety({ topic: "防煤气中毒", notes: "" });
    expect(draft.title).toBe("防煤气中毒安全教育课");
    expect(draft.goals.join("")).toContain("防煤气中毒");
    expect(draft.points.length).toBeGreaterThanOrEqual(4);
    expect(draft.cases.length).toBeGreaterThanOrEqual(3);
    expect(draft.checkNote).toContain("当地主管部门");
    expect(draft.checkNote).toContain("通用");
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await safety({ topic: "交通安全", notes: "校门口正在修路。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnSafetyLesson.demo({ topic: null } as never);
    expect(cnSafetyLesson.validate(draft)).toBe(true);
    expect(draft.points.length).toBeGreaterThan(0);
    expect(draft.mnemonic.length).toBeGreaterThan(0);
  });

  it("turns away a wrong shape", () => {
    const draft = cnSafetyLesson.demo({ topic: "交通安全", notes: "" });
    expect(cnSafetyLesson.validate({ ...draft, cases: [{ situation: "一个情境" }] })).toBe(false);
    expect(cnSafetyLesson.validate({ ...draft, cases: [{ ...draft.cases[0], rightAction: null }] })).toBe(false);
    expect(cnSafetyLesson.validate({ ...draft, mnemonic: 1 })).toBe(false);
    expect(cnSafetyLesson.validate({ ...draft, points: undefined })).toBe(false);
  });
});

describe("offline labour education", () => {
  it("sets tasks for a primary class, with steps, a product and criteria", async () => {
    const draft = await labor({ ...CLASS, topic: "整理书包", notes: "" });
    expect(draft.title).toBe("“整理书包”劳动任务");
    expect(draft.tasks).toHaveLength(2);
    expect(draft.tasks[0].task).toBe("整理书包和书桌");
    expect(draft.tasks[0].steps.length).toBeGreaterThanOrEqual(4);
    expect(draft.tasks[0].product.length).toBeGreaterThan(5);
    expect(draft.tasks[0].criteria.length).toBeGreaterThanOrEqual(3);
    expect(draft.tasks[1].task).toBe("整理工具和场地");
    expect(draft.familyLink).toContain("家长");
    expect(draft.checkNote).toContain("小学");
    expect(draft.checkNote).toContain("安全");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnLaborEducation.validate(draft)).toBe(true);
  });

  it("never leaves the safety notes empty, and sets them for the stage", async () => {
    const primary = await labor({ ...CLASS, topic: "整理书包", notes: "" });
    expect(primary.safety.join("")).toContain("教师在场指导");
    const junior = await labor({ ...CLASS, stage: "初中", gradeLevel: 7, topic: "学做饭", notes: "" });
    expect(junior.safety.join("")).toContain("先由教师示范");
    expect(junior.safety.join("")).toContain("燃气");
    expect(junior.tasks[0].task).toBe("学做一道家常菜");
    for (const topic of ["整理书包", "教室值日", "社区服务", "一个没有见过的主题"]) {
      expect((await labor({ ...CLASS, topic, notes: "" })).safety.length, topic).toBeGreaterThan(0);
    }
  });

  it("gives a general task for a topic it does not hold, and says so", async () => {
    const draft = await labor({ ...CLASS, topic: "如何与同学相处", notes: "" });
    expect(draft.tasks[0].task).toContain("如何与同学相处");
    expect(draft.tasks).toHaveLength(2);
    expect(draft.checkNote).toContain("通用框架");
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await labor({ ...CLASS, topic: "整理书包", notes: "很多同学书包很乱。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnLaborEducation.demo({ stage: 5, competencies: null } as never);
    expect(cnLaborEducation.validate(draft)).toBe(true);
    expect(draft.safety.length).toBeGreaterThan(0);
    expect(draft.tasks).toHaveLength(2);
  });

  it("turns away a wrong shape", () => {
    const draft = cnLaborEducation.demo({ ...CLASS, topic: "整理书包", notes: "" });
    expect(cnLaborEducation.validate({ ...draft, tasks: [{ task: "一项" }] })).toBe(false);
    expect(cnLaborEducation.validate({ ...draft, tasks: [{ ...draft.tasks[0], steps: "第一步" }] })).toBe(false);
    expect(cnLaborEducation.validate({ ...draft, tasks: [{ ...draft.tasks[0], criteria: [1] }] })).toBe(false);
    expect(cnLaborEducation.validate({ ...draft, safety: undefined })).toBe(false);
  });
});

describe("offline aesthetic activity", () => {
  it("runs a calligraphy activity with stages, criteria and a display", async () => {
    const draft = await aesthetic({ ...CLASS, topic: "书法", notes: "" });
    expect(draft.title).toBe("“书法”美育活动");
    expect(draft.activities.map((activity) => activity.stage)).toEqual(["欣赏", "讲解", "创作", "展示评议"]);
    expect(draft.activities.every((activity) => activity.content.length > 10)).toBe(true);
    expect(draft.criteria.length).toBeGreaterThanOrEqual(3);
    expect(draft.display).toContain("展示栏");
    expect(draft.checkNote).toContain("场地");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnAestheticActivity.validate(draft)).toBe(true);
  });

  it("judges the work and the taking part, never the student", async () => {
    for (const topic of ["书法", "合唱", "剪纸", "摄影", "戏剧", "一个没有见过的主题"]) {
      const draft = await aesthetic({ ...CLASS, topic, notes: "" });
      const text = JSON.stringify(draft);
      expect(text, topic).not.toContain("评分");
      expect(text, topic).not.toContain("打分");
      expect(text, topic).not.toContain("排名");
      // No question asks which pupil, or which pupil's part, was best.
      expect(text, topic).not.toMatch(/(?:哪个|谁)[^，。？]{0,8}最(?:好|棒|优秀|差|佳|厉害)/);
    }
  });

  it("asks what made a scene work in a drama activity, and ranks no role", async () => {
    const draft = await aesthetic({ ...CLASS, topic: "戏剧", notes: "" });
    const showing = draft.activities.at(-1)!;
    expect(showing.stage).toBe("展示评议");
    expect(showing.content).toContain("这场戏哪里演得好");
    expect(showing.content).not.toContain("哪个角色");
    expect(showing.content).not.toContain("最好");
  });

  it("gives a general activity for a topic it does not hold, and says so", async () => {
    const draft = await aesthetic({ ...CLASS, topic: "如何与同学相处", notes: "" });
    expect(draft.activities).toHaveLength(4);
    expect(draft.activities[0].content).toContain("如何与同学相处");
    expect(draft.checkNote).toContain("通用框架");
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await aesthetic({ ...CLASS, topic: "书法", notes: "很多同学写字潦草。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnAestheticActivity.demo({} as never);
    expect(cnAestheticActivity.validate(draft)).toBe(true);
    expect(draft.activities).toHaveLength(4);
  });

  it("turns away a wrong shape", () => {
    const draft = cnAestheticActivity.demo({ ...CLASS, topic: "书法", notes: "" });
    expect(cnAestheticActivity.validate({ ...draft, activities: [{ stage: "欣赏" }] })).toBe(false);
    expect(cnAestheticActivity.validate({ ...draft, display: [] })).toBe(false);
    expect(cnAestheticActivity.validate({ ...draft, criteria: [{}] })).toBe(false);
  });
});

describe("offline traditional culture education", () => {
  it.each([
    "春节",
    "中秋节",
    "端午节",
    "重阳节",
    "二十四节气",
    "书法",
    "剪纸",
    "京剧",
    "经典诵读",
    "四大名著",
    "丝绸之路",
    "四大发明",
    "茶文化",
    "诗词",
    "传统礼仪",
    "十二生肖",
    "武术",
    "中医",
    "长城",
  ])("covers %s with a theme, works to look for, activities and values", async (topic) => {
    const draft = await culture({ ...CLASS, topic, notes: "" });
    expect(draft.title).toContain(topic);
    expect(draft.theme.length).toBeGreaterThan(10);
    expect(draft.classics.length).toBeGreaterThanOrEqual(2);
    expect(draft.activities).toHaveLength(4);
    expect(draft.values.length).toBeGreaterThanOrEqual(2);
    expect(draft.checkNote).toContain("逐字核对");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(draft.checkNote).not.toContain("通用框架");
    expect(cnCultureEducation.validate(draft)).toBe(true);
  });

  it("names works to look for, and never writes a quotation", async () => {
    for (const topic of ["春节", "中秋节", "端午节", "重阳节", "二十四节气", "书法", "京剧", "经典诵读", "四大名著"]) {
      const draft = await culture({ ...CLASS, topic, notes: "" });
      for (const work of draft.classics) {
        expect(work, `${topic}: ${work}`).toMatch(/^(查找|找一找|收集|查一查|选)/);
      }
      const text = JSON.stringify(draft);
      expect(text, topic).not.toContain("爆竹声中一岁除");
      expect(text, topic).not.toContain("明月几时有");
      expect(text, topic).not.toContain("独在异乡为异客");
    }
    expect((await culture({ ...CLASS, topic: "春节", notes: "" })).classics.join("")).toContain("《元日》");
  });

  it("has a primary class read what the teacher provides, and older pupils look it up", async () => {
    const primary = await culture({ ...CLASS, topic: "春节", notes: "" });
    expect(primary.activities[1].content).toContain("由教师提供");
    const junior = await culture({ ...CLASS, stage: "初中", gradeLevel: 7, topic: "春节", notes: "" });
    expect(junior.activities[1].content).toContain("分小组");
  });

  it("gives a general activity for a topic it does not hold, and says so", async () => {
    const draft = await culture({ ...CLASS, topic: "如何与同学相处", notes: "" });
    expect(draft.theme).toContain("如何与同学相处");
    expect(draft.classics.length).toBeGreaterThanOrEqual(2);
    expect(draft.checkNote).toContain("通用框架");
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await culture({ ...CLASS, topic: "中秋节", notes: "下周五是中秋节。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnCultureEducation.demo({ topic: 1, stage: null } as never);
    expect(cnCultureEducation.validate(draft)).toBe(true);
    expect(draft.classics.length).toBeGreaterThan(0);
    expect(draft.values.length).toBeGreaterThan(0);
  });

  it("turns away a wrong shape", () => {
    const draft = cnCultureEducation.demo({ ...CLASS, topic: "春节", notes: "" });
    expect(cnCultureEducation.validate({ ...draft, classics: [{ title: "元日" }] })).toBe(false);
    expect(cnCultureEducation.validate({ ...draft, activities: [{ ...draft.activities[0], content: 1 }] })).toBe(false);
    expect(cnCultureEducation.validate({ ...draft, values: undefined })).toBe(false);
  });
});
