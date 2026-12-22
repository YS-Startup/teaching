import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { cnAfterSchoolService, type AfterSchoolServiceDraft } from "@/lib/ai/features/cn/family/after-school-service";
import { cnCarePlan, type CarePlanDraft } from "@/lib/ai/features/cn/family/care-plan";
import { cnFamilyEduAdvice, type FamilyEduAdviceDraft } from "@/lib/ai/features/cn/family/family-edu-advice";
import { cnGroupNotice, type GroupNoticeDraft } from "@/lib/ai/features/cn/family/group-notice";
import { cnParentMeeting, type ParentMeetingDraft } from "@/lib/ai/features/cn/family/parent-meeting";
import { cnParentTalk, type ParentTalkDraft } from "@/lib/ai/features/cn/family/parent-talk";

/** A law or guideline named in words. No article numbers, ever. */
const NAMED_IN_WORDS = /《家庭教育促进法》|《未成年人保护法》|《中小学生成式人工智能使用指南（2025年版）》/;
const ARTICLE_NUMBER = /第[零一二三四五六七八九十百千\d]+条/;

describe("offline parent meeting plan", () => {
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("cn_parent_meeting", payload)).data as ParentMeetingDraft;

  it("times the agenda and never announces a ranking", async () => {
    const draft = await run({ topic: "期中家长会", notes: "" });
    expect(draft.title).toBe("期中家长会方案");
    expect(draft.agenda).toHaveLength(6);
    expect(draft.agenda.reduce((sum, entry) => sum + entry.minutes, 0)).toBe(90);
    expect(draft.agenda[2].item).toBe("半学期的情况与接下来的重点");
    expect(draft.agenda.every((entry) => Number.isInteger(entry.minutes))).toBe(true);
    expect(draft.talkingPoints.some((point) => point.includes("不公布成绩排名"))).toBe(true);
    expect(draft.interaction.length).toBeGreaterThanOrEqual(1);
    expect(draft.followUp.length).toBeGreaterThanOrEqual(3);
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnParentMeeting.validate(draft)).toBe(true);
  });

  it("answers a theme it does not hold with a general agenda, and says so", async () => {
    const draft = await run({ topic: "班级图书角建设", notes: "" });
    expect(draft.title).toBe("班级图书角建设家长会方案");
    expect(draft.agenda[2].item).toContain("班级图书角建设");
    expect(draft.checkNote).toContain("没有收录");
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await run({ topic: "期末家长会", notes: "这学期换了数学老师。" });
    expect(draft.checkNote).toContain("无法使用您填写的备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnParentMeeting.demo({} as never);
    expect(cnParentMeeting.validate(draft)).toBe(true);
    expect(draft.agenda).toHaveLength(6);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnParentMeeting.demo({ topic: "开学家长会", notes: "" });
    expect(cnParentMeeting.validate(undefined)).toBe(false);
    expect(cnParentMeeting.validate({ ...draft, extra: 1 })).toBe(false);
    const { checkNote, ...withoutNote } = draft;
    expect(checkNote).toBeTruthy();
    expect(cnParentMeeting.validate(withoutNote)).toBe(false);
    expect(cnParentMeeting.validate({ ...draft, agenda: "one" })).toBe(false);
    expect(cnParentMeeting.validate({ ...draft, title: 3 })).toBe(false);
    expect(cnParentMeeting.validate({ ...draft, agenda: [{ item: "签到" }] })).toBe(false);
    expect(cnParentMeeting.validate({ ...draft, agenda: [{ item: "签到", minutes: "10", content: "x" }] })).toBe(false);
    expect(cnParentMeeting.validate({ ...draft, agenda: [{ item: "签到", minutes: 1.5, content: "x" }] })).toBe(false);
    expect(cnParentMeeting.validate({ ...draft, agenda: [{ item: "签到", minutes: 10, content: "x", extra: 1 }] })).toBe(false);
  });
});

describe("offline class group notice", () => {
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("cn_group_notice", payload)).data as GroupNoticeDraft;

  it("lists what the teacher typed and keeps the five rules of a class group", async () => {
    const draft = await run({
      topic: "周五运动会",
      notes: "周五上午 8:30 在学校操场举行运动会。\n请给孩子穿运动鞋。\n家长可以自愿到场观看。",
    });
    expect(draft.notice).toContain("各位家长");
    expect(draft.notice).toContain("1. 周五上午 8:30 在学校操场举行运动会。");
    expect(draft.notice).toContain("3. 家长可以自愿到场观看。");
    expect(draft.shortVersion).toContain("周五运动会");
    expect(draft.reminders).toHaveLength(3);
    expect(draft.etiquette).toHaveLength(5);
    const rules = draft.etiquette.join("");
    expect(rules).toContain("排名");
    expect(rules).toContain("点名批评");
    expect(rules).toContain("刷屏");
    expect(rules).toContain("隐私");
    expect(rules).toContain("回复");
    expect(draft.checkNote).toContain("只把备注按原文逐条列出");
    expect(cnGroupNotice.validate(draft)).toBe(true);
  });

  it("asks for the matter when none was typed", async () => {
    const draft = await run({ topic: "周五运动会", notes: "  " });
    expect(draft.notice).toContain("请在此补充");
    expect(draft.checkNote).toContain("尚未填写");
    expect(draft.etiquette).toHaveLength(5);
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnGroupNotice.demo({ notes: 42, topic: null } as never);
    expect(cnGroupNotice.validate(draft)).toBe(true);
    expect(draft.notice).toContain("请在此补充");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnGroupNotice.demo({ topic: "周五运动会", notes: "周五上午 8:30 集合。" });
    expect(cnGroupNotice.validate(undefined)).toBe(false);
    expect(cnGroupNotice.validate({ ...draft, extra: 1 })).toBe(false);
    const { etiquette, ...withoutEtiquette } = draft;
    expect(etiquette).toHaveLength(5);
    expect(cnGroupNotice.validate(withoutEtiquette)).toBe(false);
    expect(cnGroupNotice.validate({ ...draft, notice: 7 })).toBe(false);
    expect(cnGroupNotice.validate({ ...draft, etiquette: "一条" })).toBe(false);
    expect(cnGroupNotice.validate({ ...draft, etiquette: [1, 2] })).toBe(false);
  });
});

describe("offline words for talking with a parent", () => {
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("cn_parent_talk", payload)).data as ParentTalkDraft;

  it("restates the notes as facts and adds no cause", async () => {
    const draft = await run({
      topic: "孩子最近作业拖拉",
      notes: "这周有三次数学作业没有按时交。\n课堂上做题时经常走神。",
    });
    expect(draft.facts).toEqual(["这周有三次数学作业没有按时交。", "课堂上做题时经常走神。"]);
    expect(draft.title).toContain("孩子最近作业拖拉");
    expect(draft.opening).toContain("班主任");
    expect(draft.empathy).toHaveLength(3);
    expect(draft.suggestions.length).toBeGreaterThanOrEqual(3);
    expect(draft.avoid).toContain("不在班级群里谈孩子的情况。");
    expect(draft.checkNote).toContain("只复述");
    expect(draft.checkNote).toContain("没有补充任何原因");
    expect(cnParentTalk.validate(draft)).toBe(true);
  });

  it("invents nothing when no situation was recorded", async () => {
    const draft = await run({ topic: "孩子最近作业拖拉", notes: "" });
    expect(draft.facts).toEqual([]);
    expect(draft.checkNote).toContain("尚未填写");
  });

  it("answers a purpose it does not hold in general words, and says so", async () => {
    const draft = await run({ topic: "换座位", notes: "孩子想换到靠窗的位置。" });
    expect(draft.facts).toEqual(["孩子想换到靠窗的位置。"]);
    expect(draft.goal).toContain("换座位");
    expect(draft.checkNote).toContain("没有收录");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnParentTalk.demo({ notes: 7 } as never);
    expect(cnParentTalk.validate(draft)).toBe(true);
    expect(draft.facts).toEqual([]);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnParentTalk.demo({ topic: "出勤", notes: "这周迟到两次。" });
    expect(cnParentTalk.validate(undefined)).toBe(false);
    expect(cnParentTalk.validate({ ...draft, extra: 1 })).toBe(false);
    const { facts, ...withoutFacts } = draft;
    expect(facts).toHaveLength(1);
    expect(cnParentTalk.validate(withoutFacts)).toBe(false);
    expect(cnParentTalk.validate({ ...draft, facts: "一次" })).toBe(false);
    expect(cnParentTalk.validate({ ...draft, closing: [] })).toBe(false);
  });
});

describe("offline family education guidance", () => {
  const BASE = {
    studentFirstName: "Maya",
    gradeLevel: 5,
    stage: "小学",
    work: { turnedIn: 6, missing: 2, dueSoon: 1 },
    feedback: ["Keep writing each step so the reasoning is easy to follow."],
    notes: "",
  };
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("cn_family_edu_advice", payload)).data as FamilyEduAdviceDraft;

  it("gives advice with a basis named in words and no article number", async () => {
    const draft = await run(BASE);
    expect(draft.title).toContain("Maya");
    expect(draft.advice.length).toBeGreaterThanOrEqual(2);
    expect(draft.advice.every((entry) => NAMED_IN_WORDS.test(entry.basis))).toBe(true);
    expect(JSON.stringify(draft)).not.toMatch(ARTICLE_NUMBER);
    expect(draft.misconceptions.length).toBeGreaterThanOrEqual(3);
    expect(draft.activities).toHaveLength(3);
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnFamilyEduAdvice.validate(draft)).toBe(true);
  });

  it("chooses advice from the concerns in the notes", async () => {
    const sleep = await run({ ...BASE, notes: "孩子晚上总是熬夜，早上起不来。" });
    expect(sleep.advice.map((entry) => entry.aspect)).toContain("睡眠与作息");
    const phone = await run({ ...BASE, notes: "孩子放学后一直玩手机。" });
    expect(phone.advice.map((entry) => entry.aspect)).toContain("电子产品的使用");
  });

  it("adds advice about work not turned in and about the teacher's own feedback", async () => {
    const draft = await run(BASE);
    const aspects = draft.advice.map((entry) => entry.aspect);
    expect(aspects).toContain("作业与学习习惯");
    expect(aspects).toContain("配合老师的反馈");
    expect(draft.advice.find((entry) => entry.aspect === "配合老师的反馈")?.practice).toContain("Keep writing each step");
    const withNothingDue = await run({ ...BASE, work: { turnedIn: 6, missing: 0, dueSoon: 0 }, feedback: [] });
    expect(withNothingDue.advice.map((entry) => entry.aspect)).toEqual(["亲子沟通与陪伴"]);
  });

  it("says when it could not identify a concern in the notes", async () => {
    const draft = await run({ ...BASE, notes: "孩子最近不太爱说话。" });
    expect(draft.checkNote).toContain("没有识别出具体问题");
    expect(draft.checkNote).toContain("无法使用您填写的备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnFamilyEduAdvice.demo({ work: null, feedback: null, notes: null } as never);
    expect(cnFamilyEduAdvice.validate(draft)).toBe(true);
    expect(draft.advice).toHaveLength(1);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnFamilyEduAdvice.demo(BASE);
    expect(cnFamilyEduAdvice.validate(undefined)).toBe(false);
    expect(cnFamilyEduAdvice.validate({ ...draft, extra: 1 })).toBe(false);
    const { activities, ...withoutActivities } = draft;
    expect(activities).toHaveLength(3);
    expect(cnFamilyEduAdvice.validate(withoutActivities)).toBe(false);
    expect(cnFamilyEduAdvice.validate({ ...draft, advice: "一条" })).toBe(false);
    expect(cnFamilyEduAdvice.validate({ ...draft, advice: [{ aspect: "陪伴", practice: "聊天" }] })).toBe(false);
    expect(cnFamilyEduAdvice.validate({ ...draft, advice: [{ aspect: "陪伴", practice: "聊天", basis: "法", extra: 1 }] })).toBe(false);
  });
});

describe("offline care and support plan", () => {
  const BASE = {
    studentFirstName: "Maya",
    gradeLevel: 5,
    stage: "小学",
    attendance: { days: 21, present: 19, absent: 1, late: 1, excused: 1 },
    work: { turnedIn: 6, missing: 2, dueSoon: 1 },
    notes: "",
  };
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("cn_care_plan", payload)).data as CarePlanDraft;

  it("names roles, never people, and labels nobody", async () => {
    const draft = await run(BASE);
    expect(draft.title).toBe("Maya同学关爱支持计划");
    expect(draft.measures.length).toBeGreaterThanOrEqual(3);
    expect(draft.measures.every((entry) => ["班主任", "心理教师", "德育处"].includes(entry.owner))).toBe(true);
    expect(draft.measures.every((entry) => entry.frequency.length > 0)).toBe(true);
    expect(draft.cautions).toContain("不给孩子或家庭贴标签，不使用带有评价性的称呼。");
    const text = JSON.stringify(draft);
    expect(text).not.toContain("留守");
    expect(text).not.toContain("贫困");
    expect(text).not.toContain("单亲");
    expect(text).not.toContain("Maya Lin");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnCarePlan.validate(draft)).toBe(true);
  });

  it("adds measures from the counts and from what the teacher typed", async () => {
    const draft = await run({ ...BASE, notes: "孩子的父母在外地工作，平时由奶奶照看。" });
    const measures = draft.measures.map((entry) => entry.measure).join("");
    expect(measures).toContain("帮助孩子与在外工作的父母保持联系");
    expect(measures).toContain("关注出勤");
    expect(measures).toContain("了解作业完成情况");
    const quiet = await run({ ...BASE, attendance: { days: 21, present: 21, absent: 0, late: 0, excused: 0 }, work: { turnedIn: 6, missing: 0, dueSoon: 0 } });
    expect(quiet.measures.map((entry) => entry.measure).join("")).not.toContain("关注出勤");
  });

  it("says when it could not identify a situation in the notes", async () => {
    const draft = await run({ ...BASE, notes: "孩子最近不太爱说话。" });
    expect(draft.checkNote).toContain("没有识别出具体情形");
    expect(draft.checkNote).toContain("无法使用您填写的备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnCarePlan.demo({ attendance: null, work: null, notes: null } as never);
    expect(cnCarePlan.validate(draft)).toBe(true);
    expect(draft.measures).toHaveLength(3);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnCarePlan.demo(BASE);
    expect(cnCarePlan.validate(undefined)).toBe(false);
    expect(cnCarePlan.validate({ ...draft, extra: 1 })).toBe(false);
    const { resources, ...withoutResources } = draft;
    expect(resources.length).toBeGreaterThan(0);
    expect(cnCarePlan.validate(withoutResources)).toBe(false);
    expect(cnCarePlan.validate({ ...draft, measures: "一条" })).toBe(false);
    expect(cnCarePlan.validate({ ...draft, measures: [{ measure: "谈心", frequency: "每周" }] })).toBe(false);
    expect(cnCarePlan.validate({ ...draft, measures: [{ measure: "谈心", frequency: "每周", owner: 1 }] })).toBe(false);
  });
});

describe("offline after-school service plan", () => {
  const run = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("cn_after_school_service", payload)).data as AfterSchoolServiceDraft;

  it("fills a timetable with roles and states the rule on fees", async () => {
    const draft = await run({ topic: "体育和科技", notes: "" });
    expect(draft.title).toBe("体育和科技课后服务方案");
    expect(draft.schedule).toHaveLength(5);
    expect(draft.schedule[0].course).toBe("作业辅导");
    expect(draft.schedule.map((entry) => entry.course)).toContain("体育活动");
    expect(draft.schedule.map((entry) => entry.course)).toContain("科技活动");
    expect(draft.schedule.every((entry) => ["本校教师", "外聘教师", "志愿者"].includes(entry.staff))).toBe(true);
    expect(draft.safety.length).toBeGreaterThanOrEqual(3);
    expect(draft.fees).toContain("自愿参加");
    expect(draft.fees).toContain("当地");
    expect(draft.fees).toContain("不得与学业成绩、评优评先和各类奖励挂钩");
    expect(draft.assessment).toContain("不把参加课后服务的情况计入学科成绩");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnAfterSchoolService.validate(draft)).toBe(true);
  });

  it("answers a kind of service it does not hold with a general timetable, and says so", async () => {
    const draft = await run({ topic: "课后托管", notes: "" });
    expect(draft.title).toBe("课后托管方案");
    expect(draft.checkNote).toContain("没有收录");
    expect(draft.schedule).toHaveLength(5);
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await run({ topic: "阅读", notes: "图书馆周二下午可以用。" });
    expect(draft.schedule.map((entry) => entry.course)).toContain("阅读活动");
    expect(draft.checkNote).toContain("无法使用您填写的备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = cnAfterSchoolService.demo({} as never);
    expect(cnAfterSchoolService.validate(draft)).toBe(true);
    expect(draft.schedule).toHaveLength(5);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnAfterSchoolService.demo({ topic: "体育", notes: "" });
    expect(cnAfterSchoolService.validate(undefined)).toBe(false);
    expect(cnAfterSchoolService.validate({ ...draft, extra: 1 })).toBe(false);
    const { fees, ...withoutFees } = draft;
    expect(fees).toBeTruthy();
    expect(cnAfterSchoolService.validate(withoutFees)).toBe(false);
    expect(cnAfterSchoolService.validate({ ...draft, fees: 0 })).toBe(false);
    expect(cnAfterSchoolService.validate({ ...draft, schedule: "周一" })).toBe(false);
    expect(cnAfterSchoolService.validate({ ...draft, schedule: [{ slot: "周一", course: "体育", content: "x" }] })).toBe(false);
    expect(cnAfterSchoolService.validate({ ...draft, schedule: [{ slot: "周一", course: "体育", content: "x", staff: "外聘教师", extra: 1 }] })).toBe(false);
  });
});
