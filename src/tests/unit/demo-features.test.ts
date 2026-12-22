import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import {
  isAssignmentReport,
  isChildSummary,
  isFeedbackCheck,
  isSessionRecap,
  isSessionSummary,
  isSupportPlanDraft,
  type AssignmentReport,
  type CheckInDraft,
  type ChildSummary,
  type DifferentiatedText,
  type FeedbackCheck,
  type SessionRecap,
  type SessionSummary,
  type SupportPlanDraft,
} from "@/lib/ai/feature-tools";
import { findFeedbackFlags, reviseFeedback } from "@/lib/domain/feedback-language";

async function run<T>(tool: string, payload: Record<string, unknown>): Promise<T> {
  const result = await demoProvider.runTool(tool as never, payload);
  return result.data as T;
}

describe("offline session summary", () => {
  const base = {
    studentFirstName: "Maya",
    topic: "adding fractions with unlike denominators",
    gradeLevel: 5,
    durationMinutes: 14,
    metrics: {
      studentMessages: 3,
      solved: 1,
      stuck: 0,
      offloadAttempts: 1,
      helpRequested: false,
      solutionsShown: 1,
      highestHintLevel: 2,
    },
    transcript: [
      { role: "student", text: "What is 1/2 + 1/4?" },
      { role: "tutor", text: "Before any hints: what have you tried?" },
      { role: "student", text: "2/4 + 1/4 = 3/4" },
    ],
  };

  it("says what the student did, in the teacher's terms", async () => {
    const summary = await run<SessionSummary>("session_summary", base);
    expect(summary.overview).toBe(
      "Maya worked on adding fractions with unlike denominators for 14 minutes and sent 3 messages.",
    );
    expect(summary.strengths).toContain("Worked out 1 problem correctly after hints.");
    expect(summary.strengths).toContain("Reached step 2 of the hint ladder.");
    expect(summary.struggles).toContain("Was shown a full worked solution 1 time.");
    expect(summary.aiUse).toContain("Asked for the answer 1 time.");
    expect(summary.nextStep).toContain("explain the last problem");
    expect(isSessionSummary(summary)).toBe(true);
  });

  it("reports a student who said they were stuck and asked for the teacher", async () => {
    const summary = await run<SessionSummary>("session_summary", {
      ...base,
      metrics: { ...base.metrics, solved: 0, stuck: 2, helpRequested: true, offloadAttempts: 0 },
    });
    expect(summary.strengths).not.toContain("Worked out 1 problem correctly after hints.");
    expect(summary.struggles).toContain("Said they were stuck or did not know 2 times.");
    expect(summary.aiUse).toContain("Did not ask for the answer.");
    expect(summary.nextStep).toContain("Maya asked for the teacher.");
  });

  it("is deterministic", async () => {
    expect(await run("session_summary", base)).toEqual(await run("session_summary", base));
  });
});

describe("offline assignment report", () => {
  const questions = [
    {
      prompt: "What is 1/2 + 1/4?",
      type: "multiple_choice",
      correctRate: 0.4,
      commonWrong: [{ answer: "2/6", count: 5 }],
      explanation: "1/2 = 2/4, and 2/4 + 1/4 = 3/4.",
    },
    {
      prompt: "What is 1/3 + 1/6?",
      type: "multiple_choice",
      correctRate: 0.9,
      commonWrong: [],
      explanation: "1/3 = 2/6.",
    },
    {
      prompt: "Explain why the denominators must match.",
      type: "short_answer",
      correctRate: null,
      commonWrong: [],
      explanation: "",
    },
  ];

  it("names the gap, what the wrong answers suggest and a way to reteach it", async () => {
    const report = await run<AssignmentReport>("assignment_report", {
      assignmentTitle: "Adding fractions",
      subject: "Math",
      gradeLevel: 5,
      assigned: 20,
      submitted: 18,
      averagePct: 0.65,
      questions,
    });
    expect(report.overview).toContain("18 of 20 students");
    expect(report.overview).toContain("65%");
    expect(report.gaps).toHaveLength(1);
    expect(report.gaps[0].question).toBe("What is 1/2 + 1/4?");
    expect(report.gaps[0].misconception).toBe("5 students chose “2/6”.");
    expect(report.gaps[0].reteach).toContain("2/4 + 1/4 = 3/4");
    expect(report.review).toEqual(["What is 1/2 + 1/4?"]);
    expect(report.smallGroup).toContain("What is 1/2 + 1/4?");
    expect(isAssignmentReport(report)).toBe(true);
  });

  it("reports no gap when every scored item is at 70% or above", async () => {
    const report = await run<AssignmentReport>("assignment_report", {
      assignmentTitle: "Adding fractions",
      subject: "Math",
      gradeLevel: 5,
      assigned: 20,
      submitted: 20,
      averagePct: 0.9,
      questions: questions.map((question) => ({ ...question, correctRate: question.correctRate === null ? null : 0.9 })),
    });
    expect(report.gaps).toEqual([]);
    expect(report.review).toEqual(["Nothing needs whole-class review."]);
    expect(report.smallGroup).toContain("extension");
  });

  it("rejects a report whose gap is missing a field", () => {
    expect(isAssignmentReport({ overview: "x", gaps: [{ question: "q", misconception: "m" }], review: [], smallGroup: "s" })).toBe(false);
  });
});

describe("offline feedback check", () => {
  const input = {
    assignmentTitle: "Equivalent fractions",
    rubric: [
      { id: "understanding", criterion: "Understanding", lookFor: "Explains the idea in own words." },
      { id: "working", criterion: "Working shown", lookFor: "Shows each step." },
    ],
    results: [
      { prompt: "Which fraction is equivalent to 2/3?", correct: true },
      { prompt: "Which fraction is equivalent to 3/4?", correct: false },
      { prompt: "Write 5/10 in simplest form.", correct: null },
    ],
  };

  it("flags deficit language, labels, comparisons and absolutes, and offers a revision", async () => {
    const comment =
      "Maya is careless and always rushes. She is a weak student compared to other students. She failed to show her working.";
    const check = await run<FeedbackCheck>("feedback_check", { ...input, comment });
    // One flag per rule that matches, each quoting its own phrase.
    expect(check.flags.map((flag) => flag.kind)).toEqual([
      "deficit_language",
      "deficit_language",
      "label",
      "comparison",
      "absolute",
    ]);
    expect(check.flags.map((flag) => flag.phrase)).toEqual([
      "careless",
      "failed to",
      "She is a weak",
      "compared to",
      "always",
    ]);
    // Wording with a plain replacement is swapped; the rest is bracketed for the teacher to rewrite.
    expect(check.revised).toBe(
      "Maya is [careless] and often rushes. [She is a weak] student [compared to other students]. She has not yet shown her working.",
    );
    expect(check.revised.replace(/\[[^\]]*\]/g, "")).not.toMatch(/careless|always|compared to|failed to/i);
    expect(check.alignment).toContain("1 correct, 1 to revisit and 1 for the teacher to judge.");
    expect(isFeedbackCheck(check)).toBe(true);
  });

  it("leaves a comment that describes the work alone", async () => {
    const comment = "Maya showed a good understanding of equivalent fractions. Next step: explain each step in your own words.";
    const check = await run<FeedbackCheck>("feedback_check", { ...input, comment });
    expect(check.flags).toEqual([]);
    expect(check.revised).toBe(comment);
    expect(check.alignment).toContain("1 of 2 rubric criteria");
  });

  it("does not flag ordinary words that merely look like a rule", () => {
    expect(findFeedbackFlags("Maya always writes the date and never forgets the title.").map((flag) => flag.kind)).toEqual([
      "absolute",
    ]);
    expect(findFeedbackFlags("The class was compared with last year's class in the report.").map((flag) => flag.kind)).toEqual([
      "comparison",
    ]);
    expect(findFeedbackFlags("Maya worked carefully and showed each step.")).toEqual([]);
  });

  it("rejects a flag with an unknown kind", () => {
    expect(
      isFeedbackCheck({
        flags: [{ kind: "vibes", phrase: "x", why: "y", suggestion: "z" }],
        alignment: "a",
        revised: "r",
      }),
    ).toBe(false);
  });

  it("tells the difference between a rule-based revision and the original", () => {
    expect(reviseFeedback("She failed to simplify and never checks her answer.")).toBe(
      "She has not yet simplified and rarely checks her answer.",
    );
    expect(reviseFeedback("You should have checked your work.")).toBe("You [should have] checked your work.");
    // A verb the rule does not know still reads correctly.
    expect(reviseFeedback("She failed to factorise the numerator.")).toBe("She did not yet factorise the numerator.");
    expect(reviseFeedback("She showed each step.")).toBe("She showed each step.");
  });

  it("marks nothing twice when a revision is revised again", () => {
    const once = reviseFeedback("Maya is careless and always rushes. She failed to show her working.");
    expect(once).toBe("Maya is [careless] and often rushes. She has not yet shown her working.");
    expect(reviseFeedback(once)).toBe(once);
  });
});

describe("offline check-in draft", () => {
  const facts = [
    { kind: "absent_days", days: 3 },
    { kind: "missing_work", titles: ["Equivalent fractions"] },
    { kind: "due_soon", count: 1 },
  ];

  it("writes to the family in English, from the facts only", async () => {
    const draft = await run<CheckInDraft>("check_in", {
      parentName: "Jordan",
      childFirstName: "Maya",
      teacherName: "Elena Rivera",
      locale: "en",
      facts,
    });
    expect(draft.subject).toBe("Checking in about Maya");
    expect(draft.body).toContain("Hello Jordan,");
    expect(draft.body).toContain("Maya has been absent 3 days recently.");
    expect(draft.body).toContain("This work has not been turned in yet: Equivalent fractions.");
    expect(draft.body).toContain("There is 1 piece of work due in the next week.");
    expect(draft.body).toContain("Elena Rivera");
    expect(draft.body).not.toMatch(/risk|concern|watch|behaviou?r|score|grade/i);
  });

  it("writes in the family's language", async () => {
    const spanish = await run<CheckInDraft>("check_in", {
      parentName: "Rosa",
      childFirstName: "Sofia",
      teacherName: "Elena Rivera",
      locale: "es",
      facts: [{ kind: "absent_days", days: 1 }],
    });
    expect(spanish.body).toContain("Hola Rosa:");
    expect(spanish.body).toContain("Sofia ha faltado un día recientemente.");
    const chinese = await run<CheckInDraft>("check_in", {
      parentName: "Wei",
      childFirstName: "Ruby",
      teacherName: "Tom Becker",
      locale: "zh",
      facts: [{ kind: "late_days", days: 2 }],
    });
    expect(chinese.subject).toContain("Ruby");
    expect(chinese.body).toContain("Wei 您好：");
    expect(chinese.body).toContain("Ruby最近迟到 2 次。");
  });

  it("has good news to give when nothing is flagged", async () => {
    const draft = await run<CheckInDraft>("check_in", {
      parentName: "Jordan",
      childFirstName: "Leo",
      teacherName: "Priya Nair",
      locale: "en",
      facts: [{ kind: "on_track" }],
    });
    expect(draft.body).toContain("Leo has been coming to school and turning in work.");
  });
});

describe("offline child summary", () => {
  const input = {
    childFirstName: "Maya",
    gradeLevel: 5,
    attendance: { days: 40, absent: 0, late: 0, excused: 0 },
    work: { missing: [], dueSoon: ["Fraction word problems"] },
    feedback: [{ title: "Equivalent fractions", comment: "Maya showed a good understanding." }],
    tutor: { sessions: 2, minutes: 23, offloadAttempts: 0, solutionsShown: 0 },
  };

  it("leads with what is going well and says what to do at home", async () => {
    const summary = await run<ChildSummary>("child_summary", { ...input, locale: "en" });
    expect(summary.headline).toBe("Maya: a steady week.");
    expect(summary.goingWell).toContain("At school on 40 of 40 days.");
    expect(summary.goingWell).toContain("Teacher feedback on “Equivalent fractions”: Maya showed a good understanding.");
    expect(summary.goingWell).toContain("Used the study partner for 23 minutes and tried before asking for hints.");
    expect(summary.needsAttention).toEqual(["Due in the next week: Fraction word problems."]);
    expect(summary.atHome).toContain("Look at “Fraction word problems” together.");
    expect(summary.questionsToAsk).toContain("What is Maya working on next?");
    expect(isChildSummary(summary)).toBe(true);
  });

  it("says plainly when work is missing or the child was absent", async () => {
    const summary = await run<ChildSummary>("child_summary", {
      ...input,
      locale: "en",
      attendance: { days: 40, absent: 3, late: 1, excused: 2 },
      work: { missing: ["Equivalent fractions"], dueSoon: [] },
      tutor: { sessions: 1, minutes: 10, offloadAttempts: 2, solutionsShown: 0 },
    });
    expect(summary.headline).toBe("Maya: a few things to look at this week.");
    expect(summary.needsAttention).toContain("Not turned in yet: Equivalent fractions.");
    expect(summary.needsAttention).toContain("Absent 3 days, 2 of them excused.");
    expect(summary.needsAttention).toContain("Late 1 time.");
    expect(summary.needsAttention).toContain("Asked the study partner for the answer 2 times; it asked for an attempt instead.");
    expect(summary.atHome[0]).toBe("Ask Maya about “Equivalent fractions” and plan when to do it.");
    expect(summary.questionsToAsk).toContain("What can we do about the work that has not been turned in?");
  });

  it("writes in the family's language and does not quote the school's English comment", async () => {
    const spanish = await run<ChildSummary>("child_summary", { ...input, locale: "es" });
    expect(spanish.headline).toBe("Maya: una semana estable.");
    expect(spanish.goingWell).toContain("Hay comentarios nuevos del maestro sobre “Equivalent fractions”.");
    expect(JSON.stringify(spanish)).not.toContain("Maya showed a good understanding.");
    const chinese = await run<ChildSummary>("child_summary", { ...input, locale: "zh" });
    expect(chinese.headline).toBe("Maya：本周情况平稳。");
    expect(chinese.questionsToAsk).toContain("我们在家可以怎样帮助孩子？");
  });
});

describe("offline differentiate", () => {
  it("splits a long sentence, swaps formal words and lists them", async () => {
    const text =
      "Plants utilize sunlight in order to make food, and consequently they obtain the energy that every other living thing requires. Animals consume plants.";
    const result = await run<DifferentiatedText>("differentiate", {
      title: "Food chains",
      text,
      subject: "Science",
      gradeLevel: 5,
    });
    expect(result.support.text).toContain("Plants use sunlight to make food.");
    expect(result.support.text).toContain("So they get the energy");
    expect(result.support.text).toContain("that every other living thing needs.");
    expect(result.support.glossary.map((entry) => entry.term.toLowerCase())).toEqual([
      "utilize",
      "in order to",
      "consequently",
      "obtain",
      "requires",
    ]);
    expect(result.core.text).toBe(text);
    expect(result.extension.text).toBe(text);
    expect(result.extension.questions).toHaveLength(3);
    expect(result.teacherNote).toContain("Claude provider");
  });

  it("leaves short, plain sentences as they are", async () => {
    const text = "Plants make food. Animals eat plants. The sun gives energy.";
    const result = await run<DifferentiatedText>("differentiate", {
      title: "Food chains",
      text,
      subject: "Science",
      gradeLevel: 5,
    });
    expect(result.support.text).toBe(text);
    expect(result.support.glossary).toEqual([]);
  });

  it("does not break a sentence at a word that would change its meaning, or at an abbreviation", async () => {
    const text =
      "The founders of the country wrote that all people are equal in the eyes of the law. The U.S. government signed the paper. Dr. King spoke about it.";
    const result = await run<DifferentiatedText>("differentiate", {
      title: "A founding document",
      text,
      subject: "Social studies",
      gradeLevel: 5,
    });
    // "wrote that all people are equal" must not become "wrote. That all people are equal",
    // and "The U.S. government" must not become "The U.S. Government".
    expect(result.support.text).toBe(text);
  });
});

describe("offline support plan draft", () => {
  it("sets the goal from the heaviest factor and a strategy for each group", async () => {
    const draft = await run<SupportPlanDraft>("support_plan", {
      gradeLevel: 5,
      factors: [
        { id: "chronic_absence", label: "Chronic absence", detail: "Missed 14% of school days.", weight: 3 },
        { id: "low_completion", label: "Work not turned in", detail: "50% of assigned work submitted.", weight: 3 },
        { id: "scores_watch", label: "Scores below 70%", detail: "Average score 65%.", weight: 1 },
      ],
    });
    // Attendance and completion weigh the same; the first listed wins the goal.
    expect(draft.goal).toContain("attends school on at least 90%");
    expect(draft.strategy).toContain("Call home");
    expect(draft.strategy).toContain("Check in at the start and end of each lesson");
    expect(draft.strategy).toContain("reteach it in a small group");
    expect(draft.checkIn).toContain("two weeks");
    expect(isSupportPlanDraft(draft)).toBe(true);
  });

  it("says to keep going when nothing is flagged", async () => {
    const draft = await run<SupportPlanDraft>("support_plan", { gradeLevel: 5, factors: [] });
    expect(draft.goal).toContain("steady progress");
  });
});

describe("offline session recap", () => {
  const base = {
    studentFirstName: "Maya",
    topic: "adding fractions with unlike denominators",
    gradeLevel: 5,
    durationMinutes: 14,
    studentMessages: 3,
    attempts: 2,
    offloadAttempts: 0,
    solved: ["What is 1/2 + 1/4?"],
    stuck: [],
  };

  it("names what the student did, without stating an answer", async () => {
    const recap = await run<SessionRecap>("session_recap", { ...base, locale: "en" });
    expect(recap.did).toBe(
      "You worked on adding fractions with unlike denominators for 14 minutes. You worked out “What is 1/2 + 1/4?” yourself. You tried 2 times before asking for help.",
    );
    expect(recap.did).not.toContain("3/4");
    expect(recap.nextTime).toContain("explain the last step out loud");
    expect(isSessionRecap(recap)).toBe(true);
  });

  it("gives one thing to try when the student got stuck or asked for the answer", async () => {
    const stuck = await run<SessionRecap>("session_recap", {
      ...base,
      locale: "en",
      solved: [],
      stuck: ["What is 2/3 + 1/4?"],
    });
    expect(stuck.did).toContain("You got stuck on “What is 2/3 + 1/4?”.");
    expect(stuck.nextTime).toContain("write down what you know before you ask for a hint");
    const offload = await run<SessionRecap>("session_recap", { ...base, locale: "en", offloadAttempts: 2 });
    expect(offload.nextTime).toBe("Next time, start with your own attempt before asking for the answer.");
  });

  it("writes in the student's language", async () => {
    const spanish = await run<SessionRecap>("session_recap", { ...base, locale: "es" });
    expect(spanish.did).toContain("Trabajaste en adding fractions with unlike denominators durante 14 minutos.");
    const chinese = await run<SessionRecap>("session_recap", { ...base, locale: "zh" });
    expect(chinese.nextTime).toContain("下次把最后一步大声讲给家里的人听。");
  });
});
