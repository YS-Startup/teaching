import { describe, expect, it } from "vitest";
import {
  aiUseStageRule,
  coreCompetencies,
  estimateQuestionMinutes,
  homeworkCapMinutes,
  homeworkCapRule,
  percentOfPeriod,
  stageOf,
  STAGE_NAMES,
  subjectNameZh,
  textLoad,
} from "@/lib/domain/china";
import { findFeedbackFlagsZh, reviseFeedbackZh } from "@/lib/domain/feedback-language-zh";

describe("stages and subjects", () => {
  it("names the stage a grade belongs to", () => {
    expect(stageOf(1)).toBe("primary");
    expect(stageOf(6)).toBe("primary");
    expect(stageOf(7)).toBe("junior");
    expect(stageOf(9)).toBe("junior");
    expect(stageOf(10)).toBe("senior");
    expect(STAGE_NAMES[stageOf(5)]).toBe("小学");
    expect(STAGE_NAMES[stageOf(8)]).toBe("初中");
  });

  it("gives a subject its Chinese name and keeps a name it does not hold", () => {
    expect(subjectNameZh("Math")).toBe("数学");
    expect(subjectNameZh("  ela ")).toBe("语文");
    expect(subjectNameZh("Social Studies")).toBe("道德与法治");
    expect(subjectNameZh("物理")).toBe("物理");
    expect(subjectNameZh("Calligraphy")).toBe("Calligraphy");
  });

  it("holds the core competencies of the subjects in the table, by stage", () => {
    expect(coreCompetencies("Math", "primary")).toContain("数感");
    expect(coreCompetencies("Math", "junior")).toContain("抽象能力");
    expect(coreCompetencies("Math", "junior")).not.toContain("数感");
    expect(coreCompetencies("ELA", "primary")).toEqual(["文化自信", "语言运用", "思维能力", "审美创造"]);
    expect(coreCompetencies("English", "junior")).toEqual(["语言能力", "文化意识", "思维品质", "学习能力"]);
    expect(coreCompetencies("Calligraphy", "primary")).toEqual([]);
  });
});

describe("the Double Reduction limits", () => {
  it("sets no written homework for grades 1 and 2, 60 minutes for grades 3 to 6 and 90 for junior secondary", () => {
    expect(homeworkCapMinutes(1)).toBe(0);
    expect(homeworkCapMinutes(2)).toBe(0);
    expect(homeworkCapMinutes(3)).toBe(60);
    expect(homeworkCapMinutes(6)).toBe(60);
    expect(homeworkCapMinutes(7)).toBe(90);
    expect(homeworkCapMinutes(9)).toBe(90);
    expect(homeworkCapMinutes(10)).toBeNull();
    expect(homeworkCapRule(2)).toContain("不布置书面家庭作业");
    expect(homeworkCapRule(5)).toContain("60");
    expect(homeworkCapRule(11)).toContain("高中");
  });
});

describe("estimating how long a question takes", () => {
  it("counts Chinese characters as half a word each", () => {
    expect(textLoad("异分母分数")).toBe(2.5);
    // Four words: a fraction such as 1/2 counts as one.
    expect(textLoad("What is 1/2 + 1/4?")).toBe(4);
  });

  it("gives a short multiple-choice question less time than a long written one", () => {
    const choice = { type: "multiple_choice", prompt: "1/2 + 1/4 = ?", points: 1, options: ["3/4", "2/6", "1/6", "2/4"] };
    const written = {
      type: "short_answer",
      prompt: "一份食谱需要 2/3 杯面粉，做两份需要多少？请写出完整的计算过程和答案。",
      points: 3,
    };
    const choiceMinutes = estimateQuestionMinutes(choice, 5);
    const writtenMinutes = estimateQuestionMinutes(written, 5);
    expect(choiceMinutes).toBeGreaterThanOrEqual(0.5);
    expect(writtenMinutes).toBeGreaterThan(choiceMinutes);
    // A younger class reads more slowly.
    expect(estimateQuestionMinutes(written, 2)).toBeGreaterThan(writtenMinutes);
    // Whole or half minutes, never zero.
    expect((choiceMinutes * 2) % 1).toBe(0);
  });

  it("reads as a share of a class period", () => {
    expect(percentOfPeriod(20, "primary")).toBe(50);
    expect(percentOfPeriod(45, "junior")).toBe(100);
  });
});

describe("what a stage may do with a generative tool", () => {
  it("keeps primary pupils from using open-ended generation alone", () => {
    expect(aiUseStageRule("primary")).toContain("不应独立使用");
    expect(aiUseStageRule("junior")).toContain("分析");
    expect(aiUseStageRule("senior")).toContain("探究");
  });
});

describe("the wording rules for Chinese drafts about a student", () => {
  it("flags wording that labels, compares, states an absolute or describes the student", () => {
    expect(findFeedbackFlagsZh("这次作业书写认真，步骤清楚。")).toEqual([]);
    const flags = findFeedbackFlagsZh("这个学生很笨，总是马虎，不如其他同学。");
    expect(flags.map((flag) => flag.kind).sort()).toEqual(["absolute", "comparison", "deficit_language", "label"]);
    expect(flags.every((flag) => flag.phrase.length > 0 && flag.suggestion.length > 0)).toBe(true);
  });

  it("puts a flagged phrase in brackets for the teacher to rewrite, and leaves the rest alone", () => {
    expect(reviseFeedbackZh("步骤写得很清楚，但计算总是出错。")).toBe("步骤写得很清楚，但计算【总是】出错。");
    expect(reviseFeedbackZh("思路正确，书写工整。")).toBe("思路正确，书写工整。");
  });
});
