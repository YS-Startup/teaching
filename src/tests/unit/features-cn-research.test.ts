import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import type { FeatureToolName } from "@/lib/ai/features";
import { cnCollectivePrep, type CollectivePrepDraft } from "@/lib/ai/features/cn/research/collective-prep";
import { cnLessonObservation, type LessonObservationDraft } from "@/lib/ai/features/cn/research/lesson-observation";
import { cnResearchTopic, type ResearchTopicDraft } from "@/lib/ai/features/cn/research/research-topic";
import { cnTitleStatement, type TitleStatementDraft } from "@/lib/ai/features/cn/research/title-statement";
import { cnEthicsPrompt, type EthicsPromptDraft } from "@/lib/ai/features/cn/research/ethics-prompt";
import { cnTeacherAiLiteracy, type TeacherAiLiteracyDraft } from "@/lib/ai/features/cn/research/teacher-ai-literacy";

/**
 * The offline answers of the six teaching-research tools, and the checks on
 * the shape of an answer. Each tool works from a topic and the notes a
 * teacher typed, so each is tried with a topic its bank holds, a topic it
 * does not, and a payload that is not a payload.
 */

const offline = async <T>(name: FeatureToolName, payload: Record<string, unknown>) => (await demoProvider.runTool(name, payload)).data as T;

/** A topic no entry of any bank holds. */
const UNKNOWN = "班会课";

/* ------------------------------------------------------------ 集体备课纪要 */

const PREP = {
  topic: "五年级下册《分数的意义和性质》单元复习课",
  notes: [
    "议题：复习范围与知识清单",
    "议题：典型例题与易错题的取舍",
    "张老师：学生在通分和约分时仍然混淆，练习里这类题要多留两题。",
    "李老师：复习课时间紧，建议先梳理知识结构，再做两组分层练习。",
    "一致同意复习课按“知识梳理—分层练习—当堂过关”三个环节进行。",
    "由张老师负责整理本单元知识清单和易错题，周五前完成。",
    "由备课组统一命制当堂过关练习，下周三前完成。",
    "会后请教研组长复查练习的难度和题量。",
    "下次教研时交流各班过关情况。",
  ].join("\n"),
};

describe("offline collective preparation minutes", () => {
  const run = (payload: Record<string, unknown>) => offline<CollectivePrepDraft>("cn_collective_prep", payload);

  it("sorts the record into agenda, points, agreement, duties and follow-up", async () => {
    const draft = await run(PREP);
    expect(draft.title).toBe(`集体备课纪要：${PREP.topic}`);
    expect(draft.topics).toEqual(["复习范围与知识清单", "典型例题与易错题的取舍"]);
    expect(draft.points).toHaveLength(2);
    expect(draft.consensus).toEqual(["一致同意复习课按“知识梳理—分层练习—当堂过关”三个环节进行。"]);
    expect(draft.duties).toEqual([
      { item: "由张老师负责整理本单元知识清单和易错题，周五前完成。", owner: "张老师", due: "周五前" },
      { item: "由备课组统一命制当堂过关练习，下周三前完成。", owner: "备课组", due: "下周三前" },
    ]);
    expect(draft.followUp).toHaveLength(2);
    expect(draft.checkNote).toContain("不替教研组作决定");
    expect(draft.checkNote).toContain("关键词");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnCollectivePrep.validate(draft)).toBe(true);
  });

  it("takes the agenda from the bank when the record names none, and says so", async () => {
    const draft = await run({ ...PREP, notes: "张老师：通分和约分学生还容易混淆。" });
    expect(draft.topics).toHaveLength(3);
    expect(draft.topics[0]).toContain("复习");
    expect(draft.checkNote).toContain("常见框架");
    expect(draft.points).toEqual(["张老师：通分和约分学生还容易混淆。"]);
  });

  it("writes a general agenda for a topic it does not hold, and says so", async () => {
    const draft = await run({ topic: UNKNOWN, notes: "" });
    expect(draft.title).toBe(`集体备课纪要：${UNKNOWN}`);
    expect(draft.topics).toEqual(["教学目标与重难点", "教学环节与练习安排", "作业与后续工作"]);
    expect(draft.points).toEqual([]);
    expect(draft.duties).toEqual([]);
    expect(draft.checkNote).toContain("通用写法");
    expect(draft.checkNote).toContain("备注为空");
    expect(cnCollectivePrep.validate(draft)).toBe(true);
  });

  it("says when a duty has no deadline, and names the person only when the record does", async () => {
    const draft = await run({ topic: "作文讲评课", notes: "由王老师整理本次习作中的共性问题。" });
    expect(draft.duties[0].owner).toBe("王老师");
    expect(draft.duties[0].due).toBe("备注中未注明期限");
    expect(draft.checkNote).toContain("未注明期限");
    const role = await run({ topic: "作文讲评课", notes: "由主备教师整理本次习作中的共性问题。" });
    expect(role.duties[0].owner).toBe("主备教师");
  });

  it("answers a malformed payload without throwing", () => {
    for (const payload of [{}, { topic: 1, notes: 2 }, { topic: null, notes: ["一行"] }, undefined]) {
      const draft = cnCollectivePrep.demo(payload as never);
      expect(cnCollectivePrep.validate(draft)).toBe(true);
      expect(draft.duties).toEqual([]);
    }
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnCollectivePrep.demo(PREP);
    const duty = draft.duties[0];
    expect(cnCollectivePrep.validate(undefined)).toBe(false);
    expect(cnCollectivePrep.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnCollectivePrep.validate({ ...draft, points: undefined })).toBe(false);
    expect(cnCollectivePrep.validate({ ...draft, title: 1 })).toBe(false);
    expect(cnCollectivePrep.validate({ ...draft, points: "one" })).toBe(false);
    expect(cnCollectivePrep.validate({ ...draft, points: [1] })).toBe(false);
    expect(cnCollectivePrep.validate({ ...draft, duties: [{ item: "整理", owner: "备课组" }] })).toBe(false);
    expect(cnCollectivePrep.validate({ ...draft, duties: [{ ...duty, extra: 1 }] })).toBe(false);
    expect(cnCollectivePrep.validate({ ...draft, duties: [{ ...duty, due: null }] })).toBe(false);
    expect(cnCollectivePrep.validate({ ...draft, duties: [duty, "one"] })).toBe(false);
  });
});

/* -------------------------------------------------------------- 听评课记录 */

const LESSON = {
  topic: "六年级下册《圆的周长》新授课",
  notes: [
    "教师先用生活中的圆形物体引入，学生举例积极。",
    "亮点：教学目标在导入和小结中前后呼应，重难点把握准确。",
    "教材中的例题处理得当，圆的周长与生活的联系讲得清楚。",
    "学生在小组活动中用滚动和绕绳两种方法测量圆的周长，记录认真。",
    "教师巡视时关注到后排学生，个别指导及时。",
    "建议：探究环节时间偏紧，可以把测量方法的交流再留出两分钟。",
    "板书结构清晰，圆的周长公式推导过程完整。",
    "当堂练习五题，学生完成情况较好。",
    "课堂提问多集中在少数学生身上，其他学生发言机会少。",
    "圆的周长与直径的关系，学生是否都自己发现了？",
  ].join("\n"),
};

describe("offline lesson observation record", () => {
  const run = (payload: Record<string, unknown>) => offline<LessonObservationDraft>("cn_lesson_observation", payload);

  it("sorts the record into the six dimensions, the highlights, the suggestions and the questions", async () => {
    const draft = await run(LESSON);
    expect(draft.title).toBe(`听评课记录：${LESSON.topic}`);
    expect(draft.overview).toContain("共 10 条");
    expect(draft.dimensions.map((entry) => entry.dimension)).toEqual([
      "教学目标",
      "教学内容",
      "教学方法",
      "课堂互动",
      "教学效果",
      "教学基本功",
    ]);
    expect(draft.dimensions.every((entry) => entry.observation !== "记录中未涉及该维度")).toBe(true);
    expect(draft.highlights.length).toBeGreaterThanOrEqual(2);
    expect(draft.suggestions).toHaveLength(1);
    expect(draft.questions).toEqual(["圆的周长与直径的关系，学生是否都自己发现了？"]);
    expect(draft.checkNote).toContain("不评价授课教师本人");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnLessonObservation.validate(draft)).toBe(true);
  });

  it("says which dimensions the record does not reach", async () => {
    const draft = await run({ topic: "三年级《倍的认识》", notes: "教师先复习了上节课的内容。" });
    const silent = draft.dimensions.filter((entry) => entry.observation === "记录中未涉及该维度");
    expect(silent.map((entry) => entry.dimension)).toContain("教学目标");
    expect(draft.checkNote).toContain("记录中未涉及教学目标");
    expect(draft.checkNote).toContain("备注中未记录亮点");
    expect(draft.highlights).toEqual([]);
  });

  it("adds the observation points of a kind of lesson it holds, and none for one it does not", async () => {
    const lab = await run({ topic: "五年级科学《光的传播》实验课", notes: "学生分组完成实验，记录认真。" });
    expect(lab.dimensions.find((entry) => entry.dimension === "教学内容")?.suggestion).toContain("安全");
    expect(lab.checkNote).toContain("实验课");
    const other = await run({ topic: UNKNOWN, notes: "学生听得很认真。" });
    expect(other.checkNote).toContain("通用写法");
    expect(cnLessonObservation.validate(other)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    for (const payload of [{}, { topic: 1, notes: 2 }, { topic: null, notes: ["一行"] }, undefined]) {
      const draft = cnLessonObservation.demo(payload as never);
      expect(cnLessonObservation.validate(draft)).toBe(true);
      expect(draft.dimensions).toHaveLength(6);
      expect(draft.questions).toEqual([]);
    }
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnLessonObservation.demo(LESSON);
    const dimension = draft.dimensions[0];
    expect(cnLessonObservation.validate(undefined)).toBe(false);
    expect(cnLessonObservation.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnLessonObservation.validate({ ...draft, overview: undefined })).toBe(false);
    expect(cnLessonObservation.validate({ ...draft, overview: 1 })).toBe(false);
    expect(cnLessonObservation.validate({ ...draft, highlights: "one" })).toBe(false);
    expect(cnLessonObservation.validate({ ...draft, highlights: [1] })).toBe(false);
    expect(cnLessonObservation.validate({ ...draft, dimensions: [{ dimension: "教学目标" }] })).toBe(false);
    expect(cnLessonObservation.validate({ ...draft, dimensions: [{ ...dimension, extra: 1 }] })).toBe(false);
    expect(cnLessonObservation.validate({ ...draft, dimensions: [{ ...dimension, observation: null }] })).toBe(false);
    expect(cnLessonObservation.validate({ ...draft, dimensions: [dimension, "one"] })).toBe(false);
  });
});

/* ---------------------------------------------------------- 小课题研究方案 */

const RESEARCH = {
  topic: "小学中段语文作业设计的分层与反馈方式",
  notes: [
    "同一份作业，基础弱的学生做不完，基础好的学生不够做。",
    "教师批改量大，反馈往往只有对错，学生不知道下一步怎么改。",
    "上学期尝试过分层作业，但分层标准和反馈方式没有固定下来。",
  ].join("\n"),
};

describe("offline small research topic plan", () => {
  const run = (payload: Record<string, unknown>) => offline<ResearchTopicDraft>("cn_research_topic", payload);

  it("frames the question, the methods, the stages and the outcomes, and uses the background", async () => {
    const draft = await run(RESEARCH);
    expect(draft.title).toBe(`小课题研究方案：${RESEARCH.topic}`);
    expect(draft.question).toContain(RESEARCH.topic);
    expect(draft.question).toContain("作业");
    expect(draft.significance).toContain("同一份作业，基础弱的学生做不完，基础好的学生不够做");
    expect(draft.methods.length).toBeGreaterThanOrEqual(3);
    expect(draft.steps.map((step) => step.stage)).toEqual(["准备阶段", "实施阶段", "总结阶段"]);
    expect(draft.steps.every((step) => step.task.length > 0 && step.outcome.length > 0)).toBe(true);
    expect(draft.outcomes.length).toBeGreaterThanOrEqual(3);
    expect(draft.feasibility).toContain("日常教学");
    expect(draft.checkNote).toContain("教研组");
    expect(draft.checkNote).toContain("作业设计");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnResearchTopic.validate(draft)).toBe(true);
  });

  it("writes a general plan for a topic it does not hold, and says so", async () => {
    const draft = await run({ topic: UNKNOWN, notes: "学生在折纸时总是折歪。" });
    expect(draft.question).toContain(UNKNOWN);
    expect(draft.methods).toHaveLength(3);
    expect(draft.checkNote).toContain("通用写法");
    expect(cnResearchTopic.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    for (const payload of [{}, { topic: 1, notes: 2 }, { topic: null, notes: ["一行"] }, undefined]) {
      const draft = cnResearchTopic.demo(payload as never);
      expect(cnResearchTopic.validate(draft)).toBe(true);
      expect(draft.steps).toHaveLength(3);
      expect(draft.significance).not.toContain("本课题的提出基于以下情况");
    }
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnResearchTopic.demo(RESEARCH);
    const step = draft.steps[0];
    expect(cnResearchTopic.validate(undefined)).toBe(false);
    expect(cnResearchTopic.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnResearchTopic.validate({ ...draft, question: undefined })).toBe(false);
    expect(cnResearchTopic.validate({ ...draft, question: 1 })).toBe(false);
    expect(cnResearchTopic.validate({ ...draft, methods: "one" })).toBe(false);
    expect(cnResearchTopic.validate({ ...draft, methods: [1] })).toBe(false);
    expect(cnResearchTopic.validate({ ...draft, steps: [{ stage: "准备阶段" }] })).toBe(false);
    expect(cnResearchTopic.validate({ ...draft, steps: [{ ...step, extra: 1 }] })).toBe(false);
    expect(cnResearchTopic.validate({ ...draft, steps: [{ ...step, outcome: null }] })).toBe(false);
  });
});

/* ------------------------------------------------------------ 职称述职报告 */

const STATEMENT = {
  topic: "一级教师",
  notes: [
    "近三年承担五年级两个班的语文教学，每周 12 课时，作业全批全改。",
    "指导学生参加区级作文竞赛，有两名学生获奖。",
    "参与区级课题《小学语文读写结合的实践研究》，已结题。",
    "在区级教研活动中执教公开课一节。",
    "担任班主任五年，组织班级读书会和文化活动。",
    "指导两名青年教师备课和上课。",
    "不足：教学论文写得少，课题成果的整理不够及时。",
    "今后：继续做好读写结合的研究，争取形成可推广的做法。",
  ].join("\n"),
};

describe("offline title statement", () => {
  const run = (payload: Record<string, unknown>) => offline<TitleStatementDraft>("cn_title_statement", payload);

  it("builds every list from the teacher's own lines and adds nothing", async () => {
    const draft = await run(STATEMENT);
    expect(draft.title).toBe("述职报告：一级教师");
    expect(draft.statement).toContain("一级教师");
    expect(draft.teaching).toEqual([STATEMENT.notes.split("\n")[0]]);
    expect(draft.research).toHaveLength(3);
    expect(draft.service).toHaveLength(2);
    expect(draft.shortcomings).toEqual(["不足：教学论文写得少，课题成果的整理不够及时。"]);
    expect(draft.outlook).toContain("继续做好读写结合的研究");
    const listed = [...draft.teaching, ...draft.research, ...draft.service, ...draft.shortcomings];
    expect(listed).toHaveLength(STATEMENT.notes.split("\n").length - 1);
    expect(listed.every((line) => STATEMENT.notes.includes(line))).toBe(true);
    expect(draft.checkNote).toContain("必须真实");
    expect(draft.checkNote).toContain("材料佐证");
    expect(draft.checkNote).toContain("未写明类别");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnTitleStatement.validate(draft)).toBe(true);
  });

  it("writes a general opening for a post it does not hold, and says so", async () => {
    const draft = await run({ topic: UNKNOWN, notes: "承担两个班的教学。" });
    expect(draft.statement).toContain(UNKNOWN);
    expect(draft.checkNote).toContain("通用写法");
    expect(draft.shortcomings).toEqual([]);
    expect(draft.checkNote).toContain("备注中未写不足");
    expect(cnTitleStatement.validate(draft)).toBe(true);
  });

  it("answers a malformed payload without throwing", () => {
    for (const payload of [{}, { topic: 1, notes: 2 }, { topic: null, notes: ["一行"] }, undefined]) {
      const draft = cnTitleStatement.demo(payload as never);
      expect(cnTitleStatement.validate(draft)).toBe(true);
      expect(draft.teaching).toEqual([]);
      expect(draft.outlook).toBe("备注中未写今后打算，请补充。");
    }
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnTitleStatement.demo(STATEMENT);
    expect(cnTitleStatement.validate(undefined)).toBe(false);
    expect(cnTitleStatement.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnTitleStatement.validate({ ...draft, statement: undefined })).toBe(false);
    expect(cnTitleStatement.validate({ ...draft, statement: 1 })).toBe(false);
    expect(cnTitleStatement.validate({ ...draft, teaching: "one" })).toBe(false);
    expect(cnTitleStatement.validate({ ...draft, teaching: [1] })).toBe(false);
    expect(cnTitleStatement.validate({ ...draft, research: [null] })).toBe(false);
  });
});

/* ------------------------------------------------------------ 师德师风自查 */

const ETHICS = {
  topic: "2026 年春季学期 班主任",
  notes: [
    "本学期承担三年级班主任和语文教学，按课表上课，没有随意调课。",
    "有偿补课和收受礼品礼金的情况没有发生，一直坚持廉洁从教。",
    "坚持在语文课中进行德育引导，不只关注分数。",
    "衣着得体，课堂上不使用手机处理私人事务。",
    "坚持参加教研组活动和业务学习，本学期完成两次培训。",
    "班里排座位和评优评先按学生表现和民主评议，没有因家庭背景区别对待。",
    "学生信息和家庭情况只在必要范围内使用，不在群里公开成绩排名。",
    "曾在家长群里点名批评过一名学生，事后意识到不妥，已向家长和学生道歉。",
    "风险：期末工作忙的时候，容易在家长沟通中急躁。",
    "承诺：今后在班级群里只表扬具体表现，问题个别沟通。",
  ].join("\n"),
};

describe("offline professional ethics self-check", () => {
  const run = (payload: Record<string, unknown>) => offline<EthicsPromptDraft>("cn_ethics_prompt", payload);
  const statusOf = (draft: EthicsPromptDraft, item: string) => draft.checklist.find((entry) => entry.item === item)?.status;

  it("marks an item the notes do not speak of as needing work, never as done", async () => {
    const draft = await run(ETHICS);
    expect(draft.title).toBe(`师德师风自查：${ETHICS.topic}`);
    expect(draft.checklist).toHaveLength(11);
    expect(statusOf(draft, "爱岗敬业")).toBe("已做到");
    expect(statusOf(draft, "廉洁从教")).toBe("已做到");
    expect(statusOf(draft, "为人师表")).toBe("已做到");
    expect(statusOf(draft, "保护学生隐私")).toBe("需改进");
    expect(statusOf(draft, "关爱学生")).toBe("需改进");
    expect(draft.risks).toHaveLength(2);
    expect(draft.commitments).toHaveLength(1);
    expect(draft.prohibitions.some((line) => line.includes("有偿补课"))).toBe(true);
    expect(draft.prohibitions.some((line) => line.includes("体罚"))).toBe(true);
    expect(draft.checkNote).toContain("承诺书");
    expect(draft.checkNote).toContain("备注中未涉及关爱学生");
    expect(draft.checkNote).toContain("班主任");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnEthicsPrompt.validate(draft)).toBe(true);
  });

  it("marks an item the notes call not applicable, and adds no item for a post it does not hold", async () => {
    const draft = await run({ topic: UNKNOWN, notes: "本学期没有承担班主任工作，班级管理方面不适用。" });
    expect(draft.checklist).toHaveLength(10);
    expect(draft.checklist.every((entry) => entry.status === "需改进")).toBe(true);
    expect(draft.checkNote).toContain("通用版本");
    expect(draft.checkNote).toContain("备注中未写风险点");
    expect(cnEthicsPrompt.validate(draft)).toBe(true);

    const none = await run({ topic: UNKNOWN, notes: "本学期没有承担班主任工作，班级管理方面不适用；本学期没有收费项目，收费方面不适用。" });
    expect(none.checklist.filter((entry) => entry.status === "不适用").length).toBeGreaterThanOrEqual(1);
  });

  it("answers a malformed payload without throwing", () => {
    for (const payload of [{}, { topic: 1, notes: 2 }, { topic: null, notes: ["一行"] }, undefined]) {
      const draft = cnEthicsPrompt.demo(payload as never);
      expect(cnEthicsPrompt.validate(draft)).toBe(true);
      expect(draft.checklist).toHaveLength(10);
      expect(draft.checklist.every((entry) => entry.status === "需改进")).toBe(true);
      expect(draft.prohibitions.length).toBeGreaterThanOrEqual(5);
    }
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnEthicsPrompt.demo(ETHICS);
    const entry = draft.checklist[0];
    expect(cnEthicsPrompt.validate(undefined)).toBe(false);
    expect(cnEthicsPrompt.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnEthicsPrompt.validate({ ...draft, risks: undefined })).toBe(false);
    expect(cnEthicsPrompt.validate({ ...draft, risks: "one" })).toBe(false);
    expect(cnEthicsPrompt.validate({ ...draft, risks: [1] })).toBe(false);
    expect(cnEthicsPrompt.validate({ ...draft, checklist: [{ item: "爱岗敬业" }] })).toBe(false);
    expect(cnEthicsPrompt.validate({ ...draft, checklist: [{ ...entry, extra: 1 }] })).toBe(false);
    expect(cnEthicsPrompt.validate({ ...draft, checklist: [{ ...entry, status: "已通过" }] })).toBe(false);
    expect(cnEthicsPrompt.validate({ ...draft, checklist: [{ ...entry, status: null }] })).toBe(false);
  });
});

/* --------------------------------------------------------- 教师AI素养自评 */

const LITERACY = {
  topic: "小学语文教学",
  notes: [
    "平时用平台布置和批改作业，作文批改会先让 AI 起草意见，再逐篇修改。",
    "会做课件和简单的表格统计，但视频剪辑和数据分析工具不熟。",
    "担心 AI 生成的评价不够准确，给学生的反馈会先自己核对一遍。",
    "在使用工具时不输入学生姓名和家庭情况，AI 生成的内容会标注。",
    "参加过学校组织的一次数字化培训，还没有形成固定的研修计划。",
    "想学习如何用 AI 辅助备课和命题，但不知道从哪里入手。",
  ].join("\n"),
};

describe("offline teacher AI literacy self-assessment", () => {
  const run = (payload: Record<string, unknown>) => offline<TeacherAiLiteracyDraft>("cn_teacher_ai_literacy", payload);

  it("sorts the notes into the five dimensions and says what the notes do not reach", async () => {
    const draft = await run(LITERACY);
    expect(draft.title).toBe(`教师AI素养自评：${LITERACY.topic}`);
    expect(draft.dimensions.map((entry) => entry.dimension)).toEqual([
      "数字化意识",
      "数字技术知识与技能",
      "数字化应用",
      "数字社会责任",
      "专业发展",
    ]);
    expect(draft.dimensions.every((entry) => entry.current !== "备注中未提及")).toBe(true);
    expect(draft.dimensions.find((entry) => entry.dimension === "数字化应用")?.current).toContain("作文批改");
    expect(draft.dimensions.find((entry) => entry.dimension === "数字化应用")?.advice).toContain("语文教学");
    expect(draft.path).toHaveLength(4);
    expect(draft.resources.length).toBeGreaterThanOrEqual(4);
    expect(draft.resources.some((line) => line.includes("http") || line.includes("www"))).toBe(false);
    expect(draft.checkNote).toContain("教师数字素养");
    expect(draft.checkNote).toContain("不写具体网址");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(cnTeacherAiLiteracy.validate(draft)).toBe(true);
  });

  it("marks a dimension the notes are silent on, and a line it cannot place", async () => {
    const draft = await run({ topic: UNKNOWN, notes: "平时用平台布置作业。" });
    expect(draft.dimensions.filter((entry) => entry.current === "备注中未提及")).toHaveLength(4);
    expect(draft.checkNote).toContain("备注未涉及的维度已注明");
    expect(draft.checkNote).toContain("通用写法");
    expect(draft.path[0]).toContain("数字化意识");
    expect(cnTeacherAiLiteracy.validate(draft)).toBe(true);

    const stray = await run({ topic: UNKNOWN, notes: "今天天气很好。" });
    expect(stray.checkNote).toContain("未能归入任何维度");
  });

  it("answers a malformed payload without throwing", () => {
    for (const payload of [{}, { topic: 1, notes: 2 }, { topic: null, notes: ["一行"] }, undefined]) {
      const draft = cnTeacherAiLiteracy.demo(payload as never);
      expect(cnTeacherAiLiteracy.validate(draft)).toBe(true);
      expect(draft.dimensions).toHaveLength(5);
      expect(draft.dimensions.every((entry) => entry.current === "备注中未提及")).toBe(true);
    }
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = cnTeacherAiLiteracy.demo(LITERACY);
    const entry = draft.dimensions[0];
    expect(cnTeacherAiLiteracy.validate(undefined)).toBe(false);
    expect(cnTeacherAiLiteracy.validate({ ...draft, extra: 1 })).toBe(false);
    expect(cnTeacherAiLiteracy.validate({ ...draft, path: undefined })).toBe(false);
    expect(cnTeacherAiLiteracy.validate({ ...draft, path: "one" })).toBe(false);
    expect(cnTeacherAiLiteracy.validate({ ...draft, path: [1] })).toBe(false);
    expect(cnTeacherAiLiteracy.validate({ ...draft, dimensions: [{ dimension: "数字化意识" }] })).toBe(false);
    expect(cnTeacherAiLiteracy.validate({ ...draft, dimensions: [{ ...entry, extra: 1 }] })).toBe(false);
    expect(cnTeacherAiLiteracy.validate({ ...draft, dimensions: [{ ...entry, current: null }] })).toBe(false);
  });
});
