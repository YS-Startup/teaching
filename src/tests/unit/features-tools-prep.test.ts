import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { standardAlignment, type StandardAlignmentDraft } from "@/lib/ai/features/prep/standard-alignment";
import { unitDesign, type UnitDesignDraft } from "@/lib/ai/features/prep/unit-design";
import { lessonDesign, type LessonDesignDraft } from "@/lib/ai/features/prep/lesson-design";
import { learningObjectives, type LearningObjectivesDraft } from "@/lib/ai/features/prep/learning-objectives";
import { keyPoints, type KeyPointsDraft } from "@/lib/ai/features/prep/key-points";
import { situationalTask, type SituationalTaskDraft } from "@/lib/ai/features/prep/situational-task";
import { interdisciplinary, type InterdisciplinaryDraft } from "@/lib/ai/features/prep/interdisciplinary";
import { inquiryLab, type InquiryLabDraft } from "@/lib/ai/features/prep/inquiry-lab";
import { lessonReflection, type LessonReflectionDraft } from "@/lib/ai/features/prep/lesson-reflection";

const run = async (payload: Record<string, unknown>) =>
  (await demoProvider.runTool("standard_alignment", payload)).data as StandardAlignmentDraft;

const BASE = {
  topic: "异分母分数加减法",
  subject: "Math",
  subjectZh: "数学",
  stage: "小学",
  gradeLevel: 5,
  competencies: ["数感", "量感", "符号意识", "运算能力", "几何直观", "空间观念", "推理意识"],
  notes: "",
};

describe("offline curriculum standard alignment", () => {
  it("explains each competency it is given, and says to check the standard", async () => {
    const draft = await run(BASE);
    expect(draft.topic).toBe("异分母分数加减法");
    expect(draft.competencies.map((entry) => entry.name)).toEqual(BASE.competencies.slice(0, 5));
    expect(draft.checkNote).toContain("前几条");
    expect(draft.competencies.every((entry) => entry.how.includes("异分母分数加减法"))).toBe(true);
    expect(draft.requirements.length).toBeGreaterThanOrEqual(3);
    expect(draft.teachingTips.length).toBeGreaterThanOrEqual(3);
    expect(draft.crossSubject.length).toBeGreaterThanOrEqual(2);
    expect(draft.checkNote).toContain("课程标准");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(standardAlignment.validate(draft)).toBe(true);
  });

  it("adds no competency of its own for a subject it does not hold, and says so", async () => {
    const draft = await run({ ...BASE, subject: "Calligraphy", subjectZh: "Calligraphy", competencies: [] });
    expect(draft.competencies).toEqual([]);
    expect(draft.checkNote).toContain("没有收录");
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await run({ ...BASE, notes: "学生在通分时容易直接把分子相加。" });
    expect(draft.checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = standardAlignment.demo({} as never);
    expect(standardAlignment.validate(draft)).toBe(true);
    expect(draft.competencies).toEqual([]);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = standardAlignment.demo(BASE);
    expect(standardAlignment.validate(undefined)).toBe(false);
    expect(standardAlignment.validate({ ...draft, extra: 1 })).toBe(false);
    expect(standardAlignment.validate({ ...draft, requirements: "one" })).toBe(false);
    expect(standardAlignment.validate({ ...draft, competencies: [{ name: "数感" }] })).toBe(false);
    expect(standardAlignment.validate({ ...draft, competencies: [{ name: "数感", how: "x", extra: 1 }] })).toBe(false);
  });
});

/* ------------------------------------------------------------------ the eight tools of this area */

/** What a teacher's class of Grade 5 maths gives a topic tool. */
const CLASS = {
  topic: "异分母分数加减法",
  subject: "Math",
  subjectZh: "数学",
  stage: "小学",
  gradeLevel: 5,
  competencies: ["数感", "量感", "符号意识", "运算能力", "几何直观", "空间观念", "推理意识"],
  notes: "",
};

/** A topic no entry of the bank holds. */
const UNHELD = { ...CLASS, topic: "折纸艺术" };

/** The offline provider's answer to a payload, cast to the draft type of the feature. */
const offline = async <T>(name: Parameters<typeof demoProvider.runTool>[0], payload: Record<string, unknown>) =>
  (await demoProvider.runTool(name, payload)).data as T;

describe("offline unit design", () => {
  const run = (payload: Record<string, unknown>) => offline<UnitDesignDraft>("unit_design", payload);

  it("plans three to five lessons, each with its own task and assessment", async () => {
    const draft = await run(CLASS);
    expect(draft.title).toContain("异分母分数加减法");
    expect(draft.lessons.length).toBeGreaterThanOrEqual(3);
    expect(draft.lessons.length).toBeLessThanOrEqual(5);
    for (const lesson of draft.lessons) {
      expect(lesson.period).toMatch(/^第\d课时$/);
      expect(lesson.title.length).toBeGreaterThan(0);
      expect(lesson.task.length).toBeGreaterThan(0);
      expect(lesson.assessment.length).toBeGreaterThan(0);
    }
    expect(draft.goals.length).toBeGreaterThanOrEqual(3);
    expect(draft.resources.length).toBeGreaterThanOrEqual(2);
    expect(draft.checkNote).toContain("教材");
    expect(draft.checkNote).toContain("分数");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(unitDesign.validate(draft)).toBe(true);
  });

  it("builds a general plan for a topic it does not hold, and says so", async () => {
    const draft = await run(UNHELD);
    expect(draft.title).toContain("折纸艺术");
    expect(draft.lessons).toHaveLength(4);
    expect(draft.theme).toContain("折纸艺术");
    expect(draft.checkNote).toContain("没有收录");
    expect(unitDesign.validate(draft)).toBe(true);
  });

  it("says when it could not use the teacher's notes", async () => {
    expect((await run({ ...CLASS, notes: "学生通分时直接把分子相加。" })).checkNote).toContain("备注");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = unitDesign.demo({} as never);
    expect(unitDesign.validate(draft)).toBe(true);
    expect(draft.lessons).toHaveLength(4);
    expect(draft.title).toBe("本课主题单元整体设计");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = unitDesign.demo(CLASS);
    const lesson = draft.lessons[0];
    expect(unitDesign.validate(undefined)).toBe(false);
    expect(unitDesign.validate({ ...draft, extra: 1 })).toBe(false);
    expect(unitDesign.validate({ ...draft, theme: undefined })).toBe(false);
    expect(unitDesign.validate({ ...draft, theme: 1 })).toBe(false);
    expect(unitDesign.validate({ ...draft, goals: "one" })).toBe(false);
    expect(unitDesign.validate({ ...draft, goals: [1] })).toBe(false);
    expect(unitDesign.validate({ ...draft, lessons: [{ period: "第1课时" }] })).toBe(false);
    expect(unitDesign.validate({ ...draft, lessons: [{ ...lesson, extra: 1 }] })).toBe(false);
    expect(unitDesign.validate({ ...draft, lessons: [{ ...lesson, task: null }] })).toBe(false);
  });
});

describe("offline lesson design", () => {
  const run = (payload: Record<string, unknown>) => offline<LessonDesignDraft>("lesson_design", payload);
  const total = (draft: LessonDesignDraft) => draft.steps.reduce((sum, step) => sum + step.minutes, 0);

  it("times the five stages of a lesson to the period it is given", async () => {
    const draft = await run({ ...CLASS, periodMinutes: 40 });
    expect(draft.title).toBe("异分母分数加减法");
    expect(draft.steps.map((step) => step.stage)).toEqual(["导入", "新授", "练习", "巩固", "小结"]);
    expect(draft.steps.every((step) => Number.isInteger(step.minutes) && step.minutes >= 1)).toBe(true);
    expect(total(draft)).toBe(40);
    expect(draft.steps[0].teacher).toContain("蛋糕");
    expect(draft.checkNote).toContain("40 分钟");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(lessonDesign.validate(draft)).toBe(true);

    const junior = await run({ ...CLASS, stage: "初中", gradeLevel: 8, periodMinutes: 45 });
    expect(total(junior)).toBe(45);
    expect(junior.checkNote).toContain("45 分钟");
  });

  it("leads with the key points and the difficulty that mention this lesson", async () => {
    const draft = await run({ ...CLASS, periodMinutes: 40 });
    expect(draft.keyPoints[0]).toContain("异分母分数加减法的算理");
    expect(draft.keyPoints.join("")).not.toContain("分数的含义");
    expect(draft.difficulties[0]).toContain("异分母");
    expect(draft.steps[1].teacher).toContain("异分母分数加减法的算理");

    const light = await run({ ...CLASS, topic: "光的反射", subject: "Science", subjectZh: "科学", periodMinutes: 40 });
    expect(light.keyPoints[0]).toContain("反射");
    expect(light.keyPoints.join("")).not.toContain("折射");
    // A topic with no lesson of its own in the bank keeps the whole family.
    const family = await run({ ...CLASS, topic: "分数", periodMinutes: 40 });
    expect(family.keyPoints).toHaveLength(3);
  });

  it("sets no written homework for grades 1 and 2", async () => {
    expect((await run({ ...CLASS, gradeLevel: 2, periodMinutes: 40 })).homework).toContain("不布置书面家庭作业");
    expect((await run({ ...CLASS, gradeLevel: 3, periodMinutes: 40 })).homework).not.toContain("不布置书面家庭作业");
  });

  it("builds a general lesson for a topic it does not hold, and says so", async () => {
    const draft = await run({ ...UNHELD, periodMinutes: 40 });
    expect(draft.title).toBe("折纸艺术");
    expect(total(draft)).toBe(40);
    expect(draft.steps[0].teacher).toContain("折纸艺术");
    expect(draft.checkNote).toContain("没有收录");
  });

  it("answers a malformed payload without throwing, and falls back to a 40-minute period", () => {
    const empty = lessonDesign.demo({} as never);
    expect(lessonDesign.validate(empty)).toBe(true);
    expect(total(empty)).toBe(40);
    expect(lessonDesign.demo({ ...CLASS, periodMinutes: "45" } as never).steps.reduce((sum, step) => sum + step.minutes, 0)).toBe(40);
    expect(lessonDesign.demo({ ...CLASS, periodMinutes: 5 } as never).steps.reduce((sum, step) => sum + step.minutes, 0)).toBe(40);
    expect(lessonDesign.demo({ ...CLASS, periodMinutes: 37 } as never).steps.reduce((sum, step) => sum + step.minutes, 0)).toBe(37);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = lessonDesign.demo({ ...CLASS, periodMinutes: 40 });
    const step = draft.steps[0];
    expect(lessonDesign.validate(undefined)).toBe(false);
    expect(lessonDesign.validate({ ...draft, extra: 1 })).toBe(false);
    expect(lessonDesign.validate({ ...draft, board: undefined })).toBe(false);
    expect(lessonDesign.validate({ ...draft, board: 1 })).toBe(false);
    expect(lessonDesign.validate({ ...draft, keyPoints: "one" })).toBe(false);
    expect(lessonDesign.validate({ ...draft, keyPoints: [1] })).toBe(false);
    expect(lessonDesign.validate({ ...draft, steps: [{ stage: "导入" }] })).toBe(false);
    expect(lessonDesign.validate({ ...draft, steps: [{ ...step, extra: 1 }] })).toBe(false);
    expect(lessonDesign.validate({ ...draft, steps: [{ ...step, minutes: 5.5 }] })).toBe(false);
    expect(lessonDesign.validate({ ...draft, steps: [{ ...step, minutes: "5" }] })).toBe(false);
  });
});

describe("offline learning objectives", () => {
  const run = (payload: Record<string, unknown>) => offline<LearningObjectivesDraft>("learning_objectives", payload);

  it("names only the competencies it is given, in order", async () => {
    const draft = await run(CLASS);
    expect(draft.objectives).toHaveLength(4);
    expect(draft.objectives.map((entry) => entry.competency)).toEqual(["数感", "量感", "符号意识", "运算能力"]);
    for (const entry of draft.objectives) {
      expect(entry.objective.length).toBeGreaterThan(0);
      expect(entry.criteria.length).toBeGreaterThan(0);
      expect(entry.method.length).toBeGreaterThan(0);
    }
    expect(learningObjectives.validate(draft)).toBe(true);

    const two = await run({ ...CLASS, competencies: ["数感", "运算能力"] });
    expect(two.objectives).toHaveLength(3);
    expect(two.objectives.every((entry) => ["数感", "运算能力"].includes(entry.competency))).toBe(true);
    expect(two.checkNote).toContain("按顺序");
  });

  it("writes a dash, and says so, when it is given no competencies", async () => {
    const draft = await run({ ...CLASS, subject: "Calligraphy", subjectZh: "Calligraphy", competencies: [] });
    expect(draft.objectives).toHaveLength(3);
    expect(draft.objectives.every((entry) => entry.competency === "—")).toBe(true);
    expect(draft.checkNote).toContain("核心素养");
    expect(draft.checkNote).toContain("—");
  });

  it("builds general objectives for a topic it does not hold, and says so", async () => {
    const draft = await run(UNHELD);
    expect(draft.objectives[0].objective).toContain("折纸艺术");
    expect(draft.checkNote).toContain("没有收录");
  });

  it("answers a malformed payload without throwing", () => {
    expect(learningObjectives.validate(learningObjectives.demo({} as never))).toBe(true);
    const odd = learningObjectives.demo({ ...CLASS, competencies: "数感" } as never);
    expect(odd.objectives.every((entry) => entry.competency === "—")).toBe(true);
    const mixed = learningObjectives.demo({ ...CLASS, competencies: ["数感", 3, "  "] } as never);
    expect(mixed.objectives.every((entry) => entry.competency === "数感")).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = learningObjectives.demo(CLASS);
    const objective = draft.objectives[0];
    expect(learningObjectives.validate(undefined)).toBe(false);
    expect(learningObjectives.validate({ ...draft, extra: 1 })).toBe(false);
    expect(learningObjectives.validate({ checkNote: "x" })).toBe(false);
    expect(learningObjectives.validate({ ...draft, checkNote: 1 })).toBe(false);
    expect(learningObjectives.validate({ ...draft, objectives: "one" })).toBe(false);
    expect(learningObjectives.validate({ ...draft, objectives: [{ objective: "能说出" }] })).toBe(false);
    expect(learningObjectives.validate({ ...draft, objectives: [{ ...objective, extra: 1 }] })).toBe(false);
    expect(learningObjectives.validate({ ...draft, objectives: [{ ...objective, method: 1 }] })).toBe(false);
  });
});

describe("offline key points", () => {
  const run = (payload: Record<string, unknown>) => offline<KeyPointsDraft>("key_points", payload);

  it("gives each difficulty a strategy and an activity, and the errors to expect", async () => {
    const draft = await run(CLASS);
    expect(draft.keyPoints[0]).toContain("异分母分数加减法的算理");
    expect(draft.difficulties).toHaveLength(1);
    expect(draft.difficulties[0].difficulty).toContain("异分母");
    for (const difficulty of draft.difficulties) {
      expect(difficulty.difficulty.length).toBeGreaterThan(0);
      expect(difficulty.strategy.length).toBeGreaterThan(0);
      expect(difficulty.activity.length).toBeGreaterThan(0);
    }
    expect(draft.commonErrors.length).toBeGreaterThanOrEqual(2);
    expect(draft.commonErrors[0]).toContain("通分");
    // A whole unit on the topic takes the whole family's key points and difficulties.
    const family = await run({ ...CLASS, topic: "分数" });
    expect(family.keyPoints).toHaveLength(3);
    expect(family.difficulties.length).toBeGreaterThanOrEqual(2);
    expect(draft.checkNote).toContain("重点");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(keyPoints.validate(draft)).toBe(true);
  });

  it("builds general key points for a topic it does not hold, and says so", async () => {
    const draft = await run(UNHELD);
    expect(draft.keyPoints[0]).toContain("折纸艺术");
    expect(draft.difficulties[0].difficulty).toContain("折纸艺术");
    expect(draft.checkNote).toContain("没有收录");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = keyPoints.demo({} as never);
    expect(keyPoints.validate(draft)).toBe(true);
    expect(draft.keyPoints[0]).toContain("本课主题");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = keyPoints.demo(CLASS);
    const difficulty = draft.difficulties[0];
    expect(keyPoints.validate(undefined)).toBe(false);
    expect(keyPoints.validate({ ...draft, extra: 1 })).toBe(false);
    expect(keyPoints.validate({ ...draft, keyPoints: undefined })).toBe(false);
    expect(keyPoints.validate({ ...draft, keyPoints: "one" })).toBe(false);
    expect(keyPoints.validate({ ...draft, keyPoints: [1] })).toBe(false);
    expect(keyPoints.validate({ ...draft, difficulties: [{ difficulty: "x" }] })).toBe(false);
    expect(keyPoints.validate({ ...draft, difficulties: [{ ...difficulty, extra: 1 }] })).toBe(false);
    expect(keyPoints.validate({ ...draft, difficulties: [{ ...difficulty, strategy: false }] })).toBe(false);
  });
});

describe("offline situations and driving tasks", () => {
  const run = (payload: Record<string, unknown>) => offline<SituationalTaskDraft>("situational_task", payload);

  it("opens with real situations and chains tasks that each have a product", async () => {
    const draft = await run(CLASS);
    expect(draft.situations.length).toBeGreaterThanOrEqual(2);
    expect(draft.situations[0]).toContain("蛋糕");
    expect(draft.drivingQuestions.length).toBeGreaterThanOrEqual(2);
    expect(draft.taskChain).toHaveLength(3);
    for (const task of draft.taskChain) {
      expect(task.task.length).toBeGreaterThan(0);
      expect(task.product.length).toBeGreaterThan(0);
    }
    expect(draft.scaffolds.length).toBeGreaterThanOrEqual(2);
    expect(draft.checkNote).toContain("情境");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(situationalTask.validate(draft)).toBe(true);
  });

  it("builds general situations for a topic it does not hold, and says so", async () => {
    const draft = await run(UNHELD);
    expect(draft.situations[0]).toContain("折纸艺术");
    expect(draft.taskChain).toHaveLength(3);
    expect(draft.checkNote).toContain("没有收录");
  });

  it("answers a malformed payload without throwing", () => {
    expect(situationalTask.validate(situationalTask.demo({} as never))).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = situationalTask.demo(CLASS);
    const task = draft.taskChain[0];
    expect(situationalTask.validate(undefined)).toBe(false);
    expect(situationalTask.validate({ ...draft, extra: 1 })).toBe(false);
    expect(situationalTask.validate({ ...draft, situations: undefined })).toBe(false);
    expect(situationalTask.validate({ ...draft, situations: "one" })).toBe(false);
    expect(situationalTask.validate({ ...draft, situations: [1] })).toBe(false);
    expect(situationalTask.validate({ ...draft, taskChain: [{ task: "x" }] })).toBe(false);
    expect(situationalTask.validate({ ...draft, taskChain: [{ ...task, extra: 1 }] })).toBe(false);
    expect(situationalTask.validate({ ...draft, taskChain: [{ ...task, product: 1 }] })).toBe(false);
  });
});

describe("offline cross-subject topic", () => {
  const run = (payload: Record<string, unknown>) => offline<InterdisciplinaryDraft>("interdisciplinary", payload);

  it("carries the class's subject with two others, in phases, with a rubric", async () => {
    const draft = await run({ ...CLASS, periods: 2 });
    expect(draft.title).toContain("异分母分数加减法");
    expect(draft.subjects[0]).toBe("数学");
    expect(draft.subjects).toHaveLength(3);
    expect(new Set(draft.subjects).size).toBe(3);
    expect(draft.tasks.map((task) => task.phase)).toEqual(["确定问题", "分科探究", "整合成果", "展示与评价"]);
    for (const task of draft.tasks) {
      expect(task.activity.length).toBeGreaterThan(0);
      expect(task.subject.length).toBeGreaterThan(0);
      expect(task.product.length).toBeGreaterThan(0);
    }
    expect(draft.rubric.length).toBeGreaterThanOrEqual(3);
    for (const row of draft.rubric) {
      expect(row.dimension.length).toBeGreaterThan(0);
      expect(row.lookFor.length).toBeGreaterThan(0);
    }
    expect(draft.periods).toBe(2);
    expect(draft.checkNote).toContain("10%");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(interdisciplinary.validate(draft)).toBe(true);
  });

  it("plans the number of periods it is given, between two and four", async () => {
    expect((await run({ ...CLASS, periods: 3 })).periods).toBe(3);
    expect((await run({ ...CLASS, periods: 4 })).periods).toBe(4);
    expect((await run({ ...CLASS, periods: 9 })).periods).toBe(2);
    expect((await run({ ...CLASS, periods: "3" })).periods).toBe(2);
  });

  it("builds a general plan for a topic it does not hold, and says so", async () => {
    const draft = await run({ ...UNHELD, periods: 2 });
    expect(draft.subjects[0]).toBe("数学");
    expect(draft.coreQuestion).toContain("折纸艺术");
    expect(draft.checkNote).toContain("没有收录");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = interdisciplinary.demo({} as never);
    expect(interdisciplinary.validate(draft)).toBe(true);
    expect(draft.periods).toBe(2);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = interdisciplinary.demo({ ...CLASS, periods: 2 });
    const task = draft.tasks[0];
    expect(interdisciplinary.validate(undefined)).toBe(false);
    expect(interdisciplinary.validate({ ...draft, extra: 1 })).toBe(false);
    expect(interdisciplinary.validate({ ...draft, periods: undefined })).toBe(false);
    expect(interdisciplinary.validate({ ...draft, periods: 2.5 })).toBe(false);
    expect(interdisciplinary.validate({ ...draft, periods: "2" })).toBe(false);
    expect(interdisciplinary.validate({ ...draft, subjects: "数学" })).toBe(false);
    expect(interdisciplinary.validate({ ...draft, subjects: [1] })).toBe(false);
    expect(interdisciplinary.validate({ ...draft, tasks: [{ phase: "确定问题" }] })).toBe(false);
    expect(interdisciplinary.validate({ ...draft, tasks: [{ ...task, extra: 1 }] })).toBe(false);
    expect(interdisciplinary.validate({ ...draft, tasks: [{ ...task, activity: 1 }] })).toBe(false);
  });
});

describe("offline inquiry design", () => {
  const run = (payload: Record<string, unknown>) => offline<InquiryLabDraft>("inquiry_lab", payload);

  it("designs an experiment for a topic taught in a laboratory, with safety notes to check", async () => {
    const draft = await run({ ...CLASS, topic: "串联电路", subject: "Science", subjectZh: "科学" });
    expect(draft.question.length).toBeGreaterThan(0);
    expect(draft.hypothesis.length).toBeGreaterThan(0);
    expect(draft.materials.length).toBeGreaterThanOrEqual(2);
    expect(draft.steps.length).toBeGreaterThanOrEqual(3);
    expect(draft.recordTable.length).toBeGreaterThanOrEqual(2);
    expect(draft.safety.length).toBeGreaterThanOrEqual(2);
    expect(draft.checkNote).toContain("实验室规则");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(inquiryLab.validate(draft)).toBe(true);
  });

  it("designs a source-based inquiry for a topic that is not an experiment, and says so", async () => {
    const draft = await run(CLASS);
    expect(draft.safety.length).toBeGreaterThan(0);
    expect(draft.checkNote).toContain("资料探究");
    expect(draft.checkNote).toContain("实验室规则");
  });

  it("never leaves the safety notes empty, whatever the topic", async () => {
    for (const payload of [CLASS, UNHELD, { topic: "光的反射", subject: "Science", subjectZh: "科学" }]) {
      const draft = await run(payload);
      expect(draft.safety.length).toBeGreaterThan(0);
      expect(draft.checkNote).toContain("实验室规则");
      expect(inquiryLab.validate(draft)).toBe(true);
    }
    expect((await run(UNHELD)).checkNote).toContain("没有收录");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = inquiryLab.demo({} as never);
    expect(inquiryLab.validate(draft)).toBe(true);
    expect(draft.safety.length).toBeGreaterThan(0);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = inquiryLab.demo(CLASS);
    const row = draft.recordTable[0];
    expect(inquiryLab.validate(undefined)).toBe(false);
    expect(inquiryLab.validate({ ...draft, extra: 1 })).toBe(false);
    expect(inquiryLab.validate({ ...draft, safety: undefined })).toBe(false);
    expect(inquiryLab.validate({ ...draft, safety: "none" })).toBe(false);
    expect(inquiryLab.validate({ ...draft, safety: [1] })).toBe(false);
    expect(inquiryLab.validate({ ...draft, question: 1 })).toBe(false);
    expect(inquiryLab.validate({ ...draft, recordTable: [{ item: "x" }] })).toBe(false);
    expect(inquiryLab.validate({ ...draft, recordTable: [{ ...row, extra: 1 }] })).toBe(false);
    expect(inquiryLab.validate({ ...draft, recordTable: [{ ...row, observation: 1 }] })).toBe(false);
  });
});

describe("offline lesson reflection", () => {
  const run = (payload: Record<string, unknown>) => offline<LessonReflectionDraft>("lesson_reflection", payload);

  it("drafts a reflection on the lesson, and says it has not seen the class", async () => {
    const draft = await run(CLASS);
    expect(draft.successes).toHaveLength(3);
    expect(draft.shortcomings).toHaveLength(3);
    expect(draft.improvements).toHaveLength(3);
    expect(draft.questions).toHaveLength(3);
    expect(draft.successes[0]).toContain("异分母分数加减法");
    expect(draft.checkNote).toContain("没有看到您的课堂");
    expect(draft.checkNote).toContain("AI 草稿");
    expect(lessonReflection.validate(draft)).toBe(true);
  });

  it("quotes nothing but the topic: no word of the notes, and so no student, reaches the draft", async () => {
    const notes = "Maya Lin 同学举手说没听懂，最后两道题没讲完。";
    const draft = await run({ ...CLASS, notes });
    const text = JSON.stringify(draft);
    expect(text).not.toContain("Maya");
    expect(text).not.toContain("Lin");
    expect(text).not.toContain("没讲完");
    expect(text).not.toContain("举手");
    expect(draft.checkNote).toContain("课堂记录");
    expect(draft.checkNote).toContain("不出现任何学生的姓名");
  });

  it("builds a general reflection for a topic it does not hold, and says so", async () => {
    const draft = await run(UNHELD);
    expect(draft.successes[0]).toContain("折纸艺术");
    expect(draft.shortcomings[0]).toContain("折纸艺术");
  });

  it("answers a malformed payload without throwing", () => {
    const draft = lessonReflection.demo({} as never);
    expect(lessonReflection.validate(draft)).toBe(true);
    expect(draft.successes[0]).toContain("本课主题");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = lessonReflection.demo(CLASS);
    expect(lessonReflection.validate(undefined)).toBe(false);
    expect(lessonReflection.validate({ ...draft, extra: 1 })).toBe(false);
    expect(lessonReflection.validate({ ...draft, successes: undefined })).toBe(false);
    expect(lessonReflection.validate({ ...draft, successes: "one" })).toBe(false);
    expect(lessonReflection.validate({ ...draft, successes: [1] })).toBe(false);
    expect(lessonReflection.validate({ ...draft, questions: null })).toBe(false);
    expect(lessonReflection.validate({ ...draft, checkNote: 1 })).toBe(false);
  });
});
