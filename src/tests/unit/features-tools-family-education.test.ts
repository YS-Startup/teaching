import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { examFamilySupport, type ExamFamilySupportDraft } from "@/lib/ai/features/family-education/exam-family-support";
import { familyEduDuties, type FamilyEduDutiesDraft } from "@/lib/ai/features/family-education/family-edu-duties";
import { parentChildTalk, type ParentChildTalkDraft } from "@/lib/ai/features/family-education/parent-child-talk";
import { screenTimePact, type ScreenTimePactDraft } from "@/lib/ai/features/family-education/screen-time-pact";
import { sleepEyeCare, type SleepEyeCareDraft } from "@/lib/ai/features/family-education/sleep-eye-care";

const CHILD = { childFirstName: "Maya", gradeLevel: 5, stage: "小学", notes: "" };
/** Every parent's tool says the same thing: it is written by AI, not by a teacher. */
const NOT_A_REPORT = "不是教师的报告";

describe("offline screen time agreement", () => {
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("screen_time_pact", payload)).data as ScreenTimePactDraft;

  it("gives each clause a reason and never shames the child", async () => {
    const draft = await run(CHILD);
    expect(draft.title).toContain("Maya");
    expect(draft.clauses.length).toBeGreaterThanOrEqual(4);
    expect(draft.clauses.every((entry) => entry.clause.length > 0 && entry.reason.length > 0)).toBe(true);
    expect(draft.clauses[0].clause).toContain("30 分钟");
    expect(draft.tips.length).toBeGreaterThanOrEqual(3);
    expect(draft.consequences.length).toBeGreaterThanOrEqual(3);
    const consequences = draft.consequences.join("");
    expect(consequences).toContain("调整约定");
    expect(consequences).toContain("不使用讽刺、羞辱");
    expect(draft.reminder).toContain("不是惩罚孩子");
    expect(draft.checkNote).toContain(NOT_A_REPORT);
    expect(screenTimePact.validate(draft)).toBe(true);
  });

  it("suggests a longer time for an older child", async () => {
    const junior = await run({ ...CHILD, gradeLevel: 8, stage: "初中" });
    expect(junior.clauses[0].clause).toContain("45 分钟");
    const senior = await run({ ...CHILD, gradeLevel: 11, stage: "高中" });
    expect(senior.clauses[0].clause).toContain("60 分钟");
  });

  it("says when it could not use the parent's notes", async () => {
    const draft = await run({ ...CHILD, notes: "孩子晚上偷偷玩手机。" });
    expect(draft.checkNote).toContain("无法使用您填写的备注");
    expect(draft.checkNote).toContain("AI 草稿");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = screenTimePact.demo({ childFirstName: null, stage: 7 } as never);
    expect(screenTimePact.validate(draft)).toBe(true);
    expect(draft.clauses[0].clause).toContain("30 分钟");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = screenTimePact.demo(CHILD);
    expect(screenTimePact.validate(undefined)).toBe(false);
    expect(screenTimePact.validate({ ...draft, extra: 1 })).toBe(false);
    const { reminder, ...withoutReminder } = draft;
    expect(reminder).toBeTruthy();
    expect(screenTimePact.validate(withoutReminder)).toBe(false);
    expect(screenTimePact.validate({ ...draft, tips: "一条" })).toBe(false);
    expect(screenTimePact.validate({ ...draft, clauses: [{ clause: "每天 30 分钟" }] })).toBe(false);
    expect(screenTimePact.validate({ ...draft, clauses: [{ clause: "每天 30 分钟", reason: "有边界", extra: 1 }] })).toBe(false);
  });
});

describe("offline sleep and eye care", () => {
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("sleep_eye_care", payload)).data as SleepEyeCareDraft;

  it("works the bedtime out from the hours of sleep it is given", async () => {
    const draft = await run({ ...CHILD, sleepHours: 10 });
    expect(draft.title).toContain("Maya");
    expect(draft.routine).toHaveLength(6);
    expect(draft.routine[0].time).toBe("7:00");
    expect(draft.routine.at(-1)?.time).toBe("21:00");
    expect(draft.routine.at(-1)?.advice).toContain("10 小时");
    // The steps run towards bedtime, not away from it.
    expect(draft.routine.map((step) => step.time)).toEqual(["7:00", "放学后", "晚餐后", "20:00", "20:30", "21:00"]);
    expect(draft.eyeCare.length).toBeGreaterThanOrEqual(3);
    expect(draft.environment.length).toBeGreaterThanOrEqual(3);
    expect(draft.seekHelp).toContain("医生");
    expect(draft.checkNote).toContain(NOT_A_REPORT);
    expect(draft.checkNote).toContain("医生的诊断和建议");
    expect(sleepEyeCare.validate(draft)).toBe(true);
  });

  it("keeps the hours it is given for an older child", async () => {
    const junior = await run({ ...CHILD, gradeLevel: 8, stage: "初中", sleepHours: 9 });
    expect(junior.routine[0].time).toBe("6:40");
    expect(junior.routine.at(-1)?.time).toBe("21:40");
    const senior = await run({ ...CHILD, gradeLevel: 11, stage: "高中", sleepHours: 8 });
    expect(senior.routine[0].time).toBe("6:20");
    expect(senior.routine.at(-1)?.time).toBe("22:20");
  });

  it("says when it could not use the parent's notes", async () => {
    const draft = await run({ ...CHILD, sleepHours: 10, notes: "孩子睡前要看一会儿书。" });
    expect(draft.checkNote).toContain("无法使用您填写的备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = sleepEyeCare.demo({ sleepHours: "ten", stage: null } as never);
    expect(sleepEyeCare.validate(draft)).toBe(true);
    expect(draft.routine).toHaveLength(6);
    expect(draft.routine.at(-1)?.time).toBe("21:00");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = sleepEyeCare.demo({ ...CHILD, sleepHours: 10 });
    expect(sleepEyeCare.validate(undefined)).toBe(false);
    expect(sleepEyeCare.validate({ ...draft, extra: 1 })).toBe(false);
    const { seekHelp, ...withoutSeekHelp } = draft;
    expect(seekHelp).toBeTruthy();
    expect(sleepEyeCare.validate(withoutSeekHelp)).toBe(false);
    expect(sleepEyeCare.validate({ ...draft, eyeCare: "一条" })).toBe(false);
    expect(sleepEyeCare.validate({ ...draft, routine: [{ time: "21:00" }] })).toBe(false);
    expect(sleepEyeCare.validate({ ...draft, routine: [{ time: 2100, advice: "睡觉" }] })).toBe(false);
  });
});

describe("offline words for talking with a child", () => {
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("parent_child_talk", payload)).data as ParentChildTalkDraft;

  it("gives words to say for a topic it holds, and names the child", async () => {
    const draft = await run({ ...CHILD, topic: "这次考试没考好" });
    expect(draft.title).toBe("和Maya聊“这次考试没考好”");
    expect(draft.phrases).toHaveLength(3);
    expect(draft.phrases.some((phrase) => phrase.includes("Maya"))).toBe(true);
    expect(draft.listening.length).toBeGreaterThanOrEqual(3);
    expect(draft.emotions).toHaveLength(2);
    expect(draft.avoid).toContain("不拿孩子和别人比较。");
    expect(draft.checkNote).toContain(NOT_A_REPORT);
    expect(parentChildTalk.validate(draft)).toBe(true);
  });

  it("answers a topic it does not hold in general words, and says so", async () => {
    const draft = await run({ ...CHILD, topic: "暑假怎么安排" });
    expect(draft.phrases[0]).toContain("暑假怎么安排");
    expect(draft.checkNote).toContain("没有收录");
  });

  it("says when it could not use the parent's notes", async () => {
    const draft = await run({ ...CHILD, topic: "作业拖拉", notes: "每天写到十点。" });
    expect(draft.checkNote).toContain("无法使用您填写的备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = parentChildTalk.demo({ topic: null, childFirstName: null } as never);
    expect(parentChildTalk.validate(draft)).toBe(true);
    expect(draft.phrases).toHaveLength(3);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = parentChildTalk.demo({ ...CHILD, topic: "作业拖拉" });
    expect(parentChildTalk.validate(undefined)).toBe(false);
    expect(parentChildTalk.validate({ ...draft, extra: 1 })).toBe(false);
    const { listening, ...withoutListening } = draft;
    expect(listening.length).toBeGreaterThan(0);
    expect(parentChildTalk.validate(withoutListening)).toBe(false);
    expect(parentChildTalk.validate({ ...draft, phrases: "一句" })).toBe(false);
    expect(parentChildTalk.validate({ ...draft, title: 1 })).toBe(false);
  });
});

describe("offline support through exam season", () => {
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("exam_family_support", payload)).data as ExamFamilySupportDraft;

  it("names signs to act on and never ties marks to rewards", async () => {
    const draft = await run(CHILD);
    expect(draft.title).toContain("Maya");
    expect(draft.support).toHaveLength(4);
    expect(draft.calm.length).toBeGreaterThanOrEqual(3);
    expect(draft.routine.length).toBeGreaterThanOrEqual(3);
    expect(draft.avoid).toContain("不把成绩和奖励、惩罚或零花钱挂钩。");
    expect(draft.signs.at(-1)).toContain("班主任");
    expect(draft.checkNote).toContain(NOT_A_REPORT);
    expect(examFamilySupport.validate(draft)).toBe(true);
  });

  it("gives an older child more room", async () => {
    const senior = await run({ ...CHILD, gradeLevel: 11, stage: "高中" });
    expect(senior.support.at(-1)).toContain("高中");
    const primary = await run(CHILD);
    expect(primary.support.at(-1)).toContain("今天复习了什么");
  });

  it("says when it could not use the parent's notes", async () => {
    const draft = await run({ ...CHILD, notes: "孩子最近睡不好。" });
    expect(draft.checkNote).toContain("无法使用您填写的备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = examFamilySupport.demo({} as never);
    expect(examFamilySupport.validate(draft)).toBe(true);
    expect(draft.signs.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = examFamilySupport.demo(CHILD);
    expect(examFamilySupport.validate(undefined)).toBe(false);
    expect(examFamilySupport.validate({ ...draft, extra: 1 })).toBe(false);
    const { signs, ...withoutSigns } = draft;
    expect(signs.length).toBeGreaterThan(0);
    expect(examFamilySupport.validate(withoutSigns)).toBe(false);
    expect(examFamilySupport.validate({ ...draft, support: "一条" })).toBe(false);
    expect(examFamilySupport.validate({ ...draft, signs: [{ sign: "失眠" }] })).toBe(false);
  });
});

describe("offline duties of a guardian", () => {
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("family_edu_duties", payload)).data as FamilyEduDutiesDraft;

  it("names the Family Education Promotion Law in words, never by article", async () => {
    const draft = await run(CHILD);
    expect(draft.title).toContain("Maya");
    expect(draft.duties.length).toBeGreaterThanOrEqual(5);
    expect(draft.duties.every((entry) => entry.basis.includes("《家庭教育促进法》"))).toBe(true);
    expect(JSON.stringify(draft)).not.toMatch(/第[零一二三四五六七八九十百千\d]+条/);
    expect(draft.misconceptions.length).toBeGreaterThanOrEqual(3);
    expect(draft.resources.length).toBeGreaterThanOrEqual(3);
    expect(draft.checkNote).toContain(NOT_A_REPORT);
    expect(draft.checkNote).toContain("不构成法律意见");
    expect(familyEduDuties.validate(draft)).toBe(true);
  });

  it("says when it could not use the parent's notes", async () => {
    const draft = await run({ ...CHILD, notes: "想多了解学校的要求。" });
    expect(draft.checkNote).toContain("无法使用您填写的备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = familyEduDuties.demo({ childFirstName: 3, notes: null } as never);
    expect(familyEduDuties.validate(draft)).toBe(true);
    expect(draft.duties.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = familyEduDuties.demo(CHILD);
    expect(familyEduDuties.validate(undefined)).toBe(false);
    expect(familyEduDuties.validate({ ...draft, extra: 1 })).toBe(false);
    const { misconceptions, ...withoutMisconceptions } = draft;
    expect(misconceptions.length).toBeGreaterThan(0);
    expect(familyEduDuties.validate(withoutMisconceptions)).toBe(false);
    expect(familyEduDuties.validate({ ...draft, duties: "一条" })).toBe(false);
    expect(familyEduDuties.validate({ ...draft, duties: [{ duty: "主体责任", practice: "写下来" }] })).toBe(false);
    expect(familyEduDuties.validate({ ...draft, duties: [{ duty: "主体责任", practice: "写下来", basis: "法律", extra: 1 }] })).toBe(false);
  });
});
