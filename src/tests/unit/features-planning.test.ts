import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { isExitTicketDraft, type ExitTicketDraft } from "@/lib/ai/features/exit-ticket";
import { rubricDraft, isRubricDraft, type RubricDraft } from "@/lib/ai/features/rubric-draft";
import { vocabularyList, isVocabularyList, type VocabularyList } from "@/lib/ai/features/vocabulary-list";
import { misconceptions, isMisconceptionsDraft, type MisconceptionsDraft } from "@/lib/ai/features/misconceptions";
import { workedExample, isWorkedExampleDraft, type WorkedExampleDraft } from "@/lib/ai/features/worked-example";
import { readingPassage, isReadingPassageDraft, type ReadingPassageDraft } from "@/lib/ai/features/reading-passage";
import { readabilityCheck, isReadabilityCheckDraft, type ReadabilityCheckDraft } from "@/lib/ai/features/readability-check";
import { wordProblems, isWordProblemsDraft, type WordProblemsDraft } from "@/lib/ai/features/word-problems";
import {
  discussionQuestions,
  isDiscussionQuestionsDraft,
  type DiscussionQuestionsDraft,
} from "@/lib/ai/features/discussion-questions";
import { readabilityFigures, splitSentences, words } from "@/lib/domain/readability";

async function run(payload: Record<string, unknown>): Promise<ExitTicketDraft> {
  const result = await demoProvider.runTool("exit_ticket", payload);
  return result.data as ExitTicketDraft;
}

describe("offline exit ticket", () => {
  it("takes questions from its bank for a topic it knows", async () => {
    const draft = await run({
      topic: "Adding fractions with unlike denominators",
      subject: "Math",
      gradeLevel: 5,
      notes: "",
    });
    expect(draft.title).toBe("Exit ticket: Adding fractions with unlike denominators");
    expect(draft.questions).toHaveLength(2);
    expect(draft.questions[0].answer).toBe("1/2");
    expect(draft.sortInto).toHaveLength(3);
    expect(draft.teacherNote).toContain("bank for this topic");
    expect(draft.teacherNote).not.toContain("notes you typed");
    expect(isExitTicketDraft(draft)).toBe(true);
  });

  it("asks general questions for a topic it has no bank for, and says so", async () => {
    const draft = await run({ topic: "the water cycle", subject: "Science", gradeLevel: 4, notes: "" });
    expect(draft.questions).toHaveLength(3);
    expect(draft.questions[0].prompt).toContain("the water cycle");
    expect(draft.teacherNote).toContain("no bank for this topic");
  });

  it("says when it could not use the teacher's notes", async () => {
    const draft = await run({ topic: "ecosystems", subject: "Science", gradeLevel: 5, notes: "Food webs." });
    expect(draft.teacherNote).toContain("notes you typed");
  });

  it("turns away an answer of the wrong shape", () => {
    expect(isExitTicketDraft(undefined)).toBe(false);
    const draft = { title: "x", questions: [], sortInto: [], teacherNote: "y" };
    expect(isExitTicketDraft(draft)).toBe(true);
    // A key the schema does not describe, and a question that is missing a field.
    expect(isExitTicketDraft({ ...draft, extra: 1 })).toBe(false);
    expect(isExitTicketDraft({ ...draft, questions: [{ prompt: "p", answer: "a" }] })).toBe(false);
    expect(isExitTicketDraft({ ...draft, questions: [{ prompt: "p", answer: "a", lookFor: "l", extra: 1 }] })).toBe(false);
  });
});

const TOPIC_PAYLOAD = { subject: "Math", gradeLevel: 5 };

describe("offline rubric", () => {
  const draft = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("rubric_draft", { ...TOPIC_PAYLOAD, ...payload })).data as RubricDraft;

  it("takes criteria from its bank for a kind of task it knows", async () => {
    const result = await draft({ topic: "A paragraph about a place that matters", notes: "" });
    expect(result.title).toBe("Rubric: A paragraph about a place that matters");
    expect(result.criteria).toHaveLength(4);
    expect(result.criteria[0].criterion).toBe("A clear main idea");
    expect(result.criteria.every((criterion) => criterion.points > 0)).toBe(true);
    expect(result.teacherNote).toContain("bank for a writing task");
    expect(result.teacherNote).toContain("14 points");
    expect(isRubricDraft(result)).toBe(true);
  });

  it("writes general criteria for a task it has no bank for, and says so", async () => {
    const result = await draft({ topic: "the Romans", subject: "History", notes: "" });
    expect(result.criteria[0].criterion).toBe("Understanding of the Romans");
    expect(result.teacherNote).toContain("no bank for this kind of task");
  });

  it("takes a math task as problem solving", async () => {
    const result = await draft({ topic: "the water cycle", notes: "" });
    expect(result.criteria[0].criterion).toBe("Understanding the problem");
    expect(result.teacherNote).toContain("bank for a problem-solving task");
  });

  it("turns away an answer of the wrong shape", () => {
    const result = { title: "x", criteria: [{ criterion: "c", lookFor: "l", points: 2 }], teacherNote: "n" };
    expect(isRubricDraft(result)).toBe(true);
    expect(isRubricDraft(undefined)).toBe(false);
    expect(isRubricDraft({ ...result, extra: 1 })).toBe(false);
    expect(isRubricDraft({ ...result, criteria: [{ criterion: "c", lookFor: "l" }] })).toBe(false);
    expect(isRubricDraft({ ...result, criteria: [{ criterion: "c", lookFor: "l", points: 2, extra: 1 }] })).toBe(false);
    // Points are a whole number.
    expect(isRubricDraft({ ...result, criteria: [{ criterion: "c", lookFor: "l", points: 2.5 }] })).toBe(false);
    expect(isRubricDraft({ ...result, criteria: [{ criterion: "c", lookFor: "l", points: "2" }] })).toBe(false);
  });
});

describe("offline vocabulary list", () => {
  const draft = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("vocabulary_list", { ...TOPIC_PAYLOAD, ...payload })).data as VocabularyList;

  it("takes words with Spanish and Chinese translations from its bank", async () => {
    const result = await draft({ topic: "adding fractions with unlike denominators", notes: "" });
    expect(result.terms).toHaveLength(6);
    expect(result.terms.map((term) => term.term)).toContain("denominator");
    for (const term of result.terms) {
      expect(term.translations.map((translation) => translation.locale)).toEqual(["es", "zh"]);
      expect(term.translations.every((translation) => translation.term.length > 0)).toBe(true);
    }
    const denominator = result.terms.find((term) => term.term === "denominator");
    expect(denominator?.translations).toEqual([
      { locale: "es", term: "denominador" },
      { locale: "zh", term: "分母" },
    ]);
    expect(result.teacherNote).toContain("machine translations");
    expect(result.teacherNote).toContain("bank for this topic");
    expect(isVocabularyList(result)).toBe(true);
  });

  it("gives general study words for a topic it has no bank for, and says so", async () => {
    const result = await draft({ topic: "the Romans", notes: "Trade routes." });
    expect(result.terms).toHaveLength(6);
    expect(result.terms.map((term) => term.term)).toContain("explain");
    expect(result.teacherNote).toContain("no words for this topic");
    expect(result.teacherNote).toContain("notes you typed");
  });

  it("turns away an answer of the wrong shape", () => {
    const term = {
      term: "t",
      meaning: "m",
      example: "e",
      translations: [{ locale: "es", term: "x" }],
    };
    const result = { title: "x", terms: [term], teacherNote: "n" };
    expect(isVocabularyList(result)).toBe(true);
    expect(isVocabularyList(undefined)).toBe(false);
    expect(isVocabularyList({ ...result, extra: 1 })).toBe(false);
    expect(isVocabularyList({ ...result, terms: [{ ...term, extra: 1 }] })).toBe(false);
    // A language the school does not offer, and a translation with an extra key.
    expect(isVocabularyList({ ...result, terms: [{ ...term, translations: [{ locale: "fr", term: "x" }] }] })).toBe(false);
    expect(
      isVocabularyList({ ...result, terms: [{ ...term, translations: [{ locale: "es", term: "x", extra: 1 }] }] }),
    ).toBe(false);
  });
});

describe("offline misconceptions", () => {
  const draft = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("misconceptions", { ...TOPIC_PAYLOAD, ...payload })).data as MisconceptionsDraft;

  it("lists misconceptions with a sign and a check from its bank", async () => {
    const result = await draft({ topic: "ecosystems", notes: "" });
    expect(result.items).toHaveLength(3);
    expect(result.items[0].sign).toContain("soil");
    expect(result.items.every((item) => item.check.startsWith("Ask"))).toBe(true);
    expect(result.teacherNote).toContain("not statements about any student");
    expect(result.teacherNote).toContain("bank for this topic");
    expect(isMisconceptionsDraft(result)).toBe(true);
  });

  it("writes general misconceptions for a topic it has no bank for", async () => {
    const result = await draft({ topic: "the Romans", notes: "" });
    expect(result.items).toHaveLength(3);
    expect(result.items[0].misconception).toContain("the Romans");
    expect(result.teacherNote).toContain("no bank for this topic");
  });

  it("turns away an answer of the wrong shape", () => {
    const result = { items: [{ misconception: "m", sign: "s", check: "c" }], teacherNote: "n" };
    expect(isMisconceptionsDraft(result)).toBe(true);
    expect(isMisconceptionsDraft(undefined)).toBe(false);
    expect(isMisconceptionsDraft({ ...result, extra: 1 })).toBe(false);
    expect(isMisconceptionsDraft({ ...result, items: [{ misconception: "m", sign: "s" }] })).toBe(false);
    expect(isMisconceptionsDraft({ ...result, items: [{ misconception: "m", sign: "s", check: "c", extra: 1 }] })).toBe(
      false,
    );
  });
});

describe("offline worked example", () => {
  const draft = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("worked_example", { ...TOPIC_PAYLOAD, ...payload })).data as WorkedExampleDraft;

  it("works a problem step by step from its bank", async () => {
    const result = await draft({ topic: "adding fractions with unlike denominators", notes: "" });
    expect(result.problem).toBe("Add 1/3 and 1/6.");
    expect(result.steps).toHaveLength(4);
    expect(result.steps.every((step) => step.say.length > 0 && step.watchFor.length > 0)).toBe(true);
    expect(result.answer).toBe("1/2");
    expect(result.teacherNote).toContain("bank for this topic");
    expect(isWorkedExampleDraft(result)).toBe(true);
  });

  it("solves the equation in its bank correctly", async () => {
    const result = await draft({ topic: "linear equations", notes: "" });
    expect(result.problem).toBe("Solve 2x + 3 = 11.");
    expect(result.steps[1].say).toContain("2x = 8");
    expect(result.answer).toBe("x = 4");
  });

  it("gives a general example for a topic it has no bank for", async () => {
    const result = await draft({ topic: "the Romans", notes: "" });
    expect(result.problem).toContain("the Romans");
    expect(result.steps).toHaveLength(3);
    expect(result.teacherNote).toContain("no bank for this topic");
  });

  it("turns away an answer of the wrong shape", () => {
    const result = {
      problem: "p",
      steps: [{ step: "s", say: "y", watchFor: "w" }],
      answer: "a",
      teacherNote: "n",
    };
    expect(isWorkedExampleDraft(result)).toBe(true);
    expect(isWorkedExampleDraft(undefined)).toBe(false);
    expect(isWorkedExampleDraft({ ...result, extra: 1 })).toBe(false);
    expect(isWorkedExampleDraft({ ...result, steps: [{ step: "s", say: "y" }] })).toBe(false);
    expect(isWorkedExampleDraft({ ...result, steps: [{ step: "s", say: "y", watchFor: "w", extra: 1 }] })).toBe(false);
  });
});

describe("offline reading passage", () => {
  const draft = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("reading_passage", { ...TOPIC_PAYLOAD, ...payload })).data as ReadingPassageDraft;

  it("writes a passage of 150 to 250 words from its bank, with questions", async () => {
    const result = await draft({ topic: "ecosystems", notes: "" });
    expect(result.title).toBe("Reading passage: ecosystems");
    expect(words(result.passage).length).toBeGreaterThanOrEqual(150);
    expect(words(result.passage).length).toBeLessThanOrEqual(250);
    expect(result.questions).toHaveLength(3);
    expect(result.questions.every((question) => question.answer.length > 0)).toBe(true);
    expect(result.teacherNote).toContain("Check every fact");
    expect(result.teacherNote).toContain("bank for this topic");
    expect(isReadingPassageDraft(result)).toBe(true);
  });

  it("keeps every passage in its bank within 150 to 250 words", async () => {
    for (const topic of [
      "adding fractions",
      "ecosystems",
      "the water cycle",
      "linear equations",
      "reading for the main idea",
    ]) {
      const result = await draft({ topic, notes: "" });
      expect(words(result.passage).length, topic).toBeGreaterThanOrEqual(150);
      expect(words(result.passage).length, topic).toBeLessThanOrEqual(250);
      expect(result.teacherNote, topic).toContain("bank for this topic");
    }
  });

  it("gives a frame to fill in for a topic it has no passage for, and says so", async () => {
    const result = await draft({ topic: "the Romans", notes: "Trade routes." });
    expect(result.passage).toContain("[Paragraph 1");
    expect(result.questions).toHaveLength(4);
    expect(result.teacherNote).toContain("Check every fact");
    expect(result.teacherNote).toContain("no passage for this topic");
    expect(result.teacherNote).toContain("notes you typed");
  });

  it("turns away an answer of the wrong shape", () => {
    const result = { title: "x", passage: "p", questions: [{ prompt: "q", answer: "a" }], teacherNote: "n" };
    expect(isReadingPassageDraft(result)).toBe(true);
    expect(isReadingPassageDraft(undefined)).toBe(false);
    expect(isReadingPassageDraft({ ...result, extra: 1 })).toBe(false);
    expect(isReadingPassageDraft({ ...result, questions: [{ prompt: "q" }] })).toBe(false);
    expect(isReadingPassageDraft({ ...result, questions: [{ prompt: "q", answer: "a", extra: 1 }] })).toBe(false);
  });
});

describe("reading figures", () => {
  const text =
    "Plants make their own food. They use sunlight, water and air. Animals cannot make food in this way, so they depend on plants.";

  it("counts sentences and words, and splits on sentence ends only", () => {
    expect(splitSentences("One. Two! Three? 4.5 is a number.")).toEqual([
      "One.",
      "Two!",
      "Three?",
      "4.5 is a number.",
    ]);
    const figures = readabilityFigures(text);
    expect(figures.sentences).toBe(3);
    expect(figures.words).toBe(23);
    expect(figures.meanSentenceLength).toBe(7.7);
    expect(figures.longSentenceShare).toBe(0);
    expect(figures.gradeEstimate).toBeGreaterThan(0);
  });

  it("counts the sentences that run past 20 words", () => {
    const long = `${"word ".repeat(21)}end. Short one.`;
    const figures = readabilityFigures(long);
    expect(figures.sentences).toBe(2);
    expect(figures.longSentenceShare).toBe(0.5);
  });

  it("has zeroes for an empty text", () => {
    expect(readabilityFigures("   ")).toEqual({
      sentences: 0,
      words: 0,
      meanSentenceLength: 0,
      longSentenceShare: 0,
      gradeEstimate: 0,
    });
  });

  it("is what the feature's sample input says it is", () => {
    expect(readabilityFigures(readabilityCheck.sample.text)).toEqual(readabilityCheck.sample.figures);
  });
});

describe("offline reading-level check", () => {
  const text =
    "The plants in a pond make their own food from sunlight, and the animals in the pond depend on them for their energy. Before you start, you should utilize the ruler and determine the length of the leaf. It is approximately 4 cm long.";

  const draft = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("readability_check", payload)).data as ReadabilityCheckDraft;

  it("explains the figures, shortens a long sentence and names the jargon", async () => {
    const result = await draft({ text, subject: "Science", gradeLevel: 5, figures: readabilityFigures(text) });
    expect(result.summary).toContain("3 sentences");
    expect(result.summary).toContain("an estimate from a formula, not a placement");
    expect(result.summary).toContain("The class is in grade 5.");
    expect(result.hardSentences).toHaveLength(1);
    expect(result.hardSentences[0].sentence).toContain("make their own food");
    expect(result.hardSentences[0].why).toContain("23 words");
    expect(result.hardSentences[0].plainer).toBe(
      "The plants in a pond make their own food from sunlight. The animals in the pond depend on them for their energy.",
    );
    expect(result.jargon.map((entry) => entry.term)).toEqual(["utilize", "approximately", "determine"]);
    expect(result.jargon[0].plain).toBe("use");
    expect(result.teacherNote).toContain("an estimate, not a placement");
    expect(isReadabilityCheckDraft(result)).toBe(true);
  });

  it("lists no hard sentences and no jargon for a short plain text", async () => {
    const plain = "Bees visit flowers. They carry pollen. Apples depend on this.";
    const result = await draft({ text: plain, subject: "Science", gradeLevel: 5, figures: readabilityFigures(plain) });
    expect(result.hardSentences).toEqual([]);
    expect(result.jargon).toEqual([]);
    expect(result.teacherNote).toContain("lists 0 of the 0 long sentences");
  });

  it("works out the figures itself when the payload has none", async () => {
    const result = await draft({ text });
    expect(result.summary).toContain("3 sentences");
    expect(isReadabilityCheckDraft(result)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const result = {
      summary: "s",
      hardSentences: [{ sentence: "x", why: "w", plainer: "p" }],
      jargon: [{ term: "t", plain: "p" }],
      teacherNote: "n",
    };
    expect(isReadabilityCheckDraft(result)).toBe(true);
    expect(isReadabilityCheckDraft(undefined)).toBe(false);
    expect(isReadabilityCheckDraft({ ...result, extra: 1 })).toBe(false);
    expect(isReadabilityCheckDraft({ ...result, hardSentences: [{ sentence: "x", why: "w" }] })).toBe(false);
    expect(isReadabilityCheckDraft({ ...result, jargon: [{ term: "t", plain: "p", extra: 1 }] })).toBe(false);
  });
});

describe("offline word problems", () => {
  const draft = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("word_problems", { ...TOPIC_PAYLOAD, ...payload })).data as WordProblemsDraft;

  it("writes four fraction problems in the context the teacher names", async () => {
    const result = await draft({ topic: "adding fractions", notes: "Use a cooking context." });
    expect(result.title).toBe("Word problems: adding fractions");
    expect(result.problems).toHaveLength(4);
    expect(result.problems[0].prompt).toContain("A baker");
    expect(result.problems[0].answer).toBe("1/2 of the tray");
    expect(result.problems[0].steps).toHaveLength(3);
    expect(result.teacherNote).toContain("Check the arithmetic");
    expect(result.teacherNote).toContain("cooking setting");
    expect(isWordProblemsDraft(result)).toBe(true);
  });

  it("writes equation problems whose steps reach the answer", async () => {
    const result = await draft({ topic: "linear equations", notes: "Sport." });
    expect(result.problems).toHaveLength(4);
    expect(result.problems[0].prompt).toContain("A coach");
    expect(result.problems.map((problem) => problem.answer)).toEqual(["x = 5", "x = 4", "x = 12", "x = 6"]);
    expect(result.problems[0].steps.at(-1)).toContain("x = 5");
  });

  it("writes whole-number problems in an everyday setting when no context is named", async () => {
    const result = await draft({ topic: "the Romans", notes: "" });
    expect(result.problems).toHaveLength(4);
    expect(result.problems.map((problem) => problem.answer)).toEqual([
      "55 pencils",
      "12 pencils each",
      "65 pencils",
      "63 pencils",
    ]);
    expect(result.teacherNote).toContain("found no context");
  });

  it("turns away an answer of the wrong shape", () => {
    const result = {
      title: "x",
      problems: [{ prompt: "p", answer: "a", steps: ["s"] }],
      teacherNote: "n",
    };
    expect(isWordProblemsDraft(result)).toBe(true);
    expect(isWordProblemsDraft(undefined)).toBe(false);
    expect(isWordProblemsDraft({ ...result, extra: 1 })).toBe(false);
    expect(isWordProblemsDraft({ ...result, problems: [{ prompt: "p", answer: "a" }] })).toBe(false);
    expect(isWordProblemsDraft({ ...result, problems: [{ prompt: "p", answer: "a", steps: [1] }] })).toBe(false);
  });
});

describe("offline discussion questions", () => {
  const draft = async (payload: Record<string, unknown>) =>
    (await demoProvider.runTool("discussion_questions", { ...TOPIC_PAYLOAD, ...payload })).data as DiscussionQuestionsDraft;

  it("takes questions with a follow-up and what to listen for from its bank", async () => {
    const result = await draft({ topic: "adding fractions with unlike denominators", notes: "" });
    expect(result.questions).toHaveLength(4);
    expect(result.questions[0].question).toContain("denominators");
    expect(result.questions.every((question) => question.followUp.length > 0 && question.listenFor.length > 0)).toBe(
      true,
    );
    expect(result.teacherNote).toContain("bank for this topic");
    expect(isDiscussionQuestionsDraft(result)).toBe(true);
  });

  it("writes general questions for a topic it has no bank for", async () => {
    const result = await draft({ topic: "the Romans", notes: "Trade routes." });
    expect(result.questions).toHaveLength(4);
    expect(result.questions[0].question).toContain("the Romans");
    expect(result.teacherNote).toContain("no bank for this topic");
    expect(result.teacherNote).toContain("notes you typed");
  });

  it("turns away an answer of the wrong shape", () => {
    const result = {
      questions: [{ question: "q", followUp: "f", listenFor: "l" }],
      teacherNote: "n",
    };
    expect(isDiscussionQuestionsDraft(result)).toBe(true);
    expect(isDiscussionQuestionsDraft(undefined)).toBe(false);
    expect(isDiscussionQuestionsDraft({ ...result, extra: 1 })).toBe(false);
    expect(isDiscussionQuestionsDraft({ ...result, questions: [{ question: "q", followUp: "f" }] })).toBe(false);
    expect(isDiscussionQuestionsDraft({ ...result, questions: [{ question: "q", followUp: "f", listenFor: "l", extra: 1 }] })).toBe(false);
  });
});

describe("the offline planning tools", () => {
  const tools = [
    { name: "rubric_draft", feature: rubricDraft, validate: isRubricDraft },
    { name: "vocabulary_list", feature: vocabularyList, validate: isVocabularyList },
    { name: "misconceptions", feature: misconceptions, validate: isMisconceptionsDraft },
    { name: "worked_example", feature: workedExample, validate: isWorkedExampleDraft },
    { name: "reading_passage", feature: readingPassage, validate: isReadingPassageDraft },
    { name: "readability_check", feature: readabilityCheck, validate: isReadabilityCheckDraft },
    { name: "word_problems", feature: wordProblems, validate: isWordProblemsDraft },
    { name: "discussion_questions", feature: discussionQuestions, validate: isDiscussionQuestionsDraft },
  ] as const;

  it.each(tools)("$name answers its sample input with a valid draft", async ({ name, feature, validate }) => {
    const result = await demoProvider.runTool(name, { ...(feature.sample as unknown as Record<string, unknown>) });
    expect(validate(result.data)).toBe(true);
  });

  it.each(tools)("$name answers an empty or malformed payload without throwing", async ({ name, validate }) => {
    for (const payload of [{}, { topic: 42, notes: null, subject: [], gradeLevel: "five", text: 7, figures: "none" }]) {
      const result = await demoProvider.runTool(name, payload);
      expect(validate(result.data)).toBe(true);
    }
  });

  it.each(tools)("$name is the same answer every time", async ({ name, feature }) => {
    const first = await demoProvider.runTool(name, { ...(feature.sample as unknown as Record<string, unknown>) });
    const second = await demoProvider.runTool(name, { ...(feature.sample as unknown as Record<string, unknown>) });
    expect(second.data).toEqual(first.data);
  });
});
