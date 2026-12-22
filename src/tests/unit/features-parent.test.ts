import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { isFormTranslation, type FormTranslation } from "@/lib/ai/features/form-translation";
import { isHomeActivities, type HomeActivities } from "@/lib/ai/features/home-activities";
import { isParentReplyHelp, type ParentReplyHelp } from "@/lib/ai/features/parent-reply-help";
import { isTermProgress, type TermProgress } from "@/lib/ai/features/term-progress";
import { isAiTalkGuide, type AiTalkGuide } from "@/lib/ai/features/ai-talk-guide";
import { isThreadSummary, type ThreadSummary } from "@/lib/ai/features/thread-summary";
import { isTranslation, type Translation } from "@/lib/ai/tools";

/**
 * The offline answers of the parent area, and the validators that check a
 * provider's answer before a family sees it.
 */

async function run<T>(tool: Parameters<typeof demoProvider.runTool>[0], payload: Record<string, unknown>): Promise<T> {
  const result = await demoProvider.runTool(tool, payload);
  return result.data as T;
}

const TRIP = {
  title: "Field trip to the science museum",
  description:
    "Classes visit the science museum next month. Please give an emergency phone number and confirm that your child may take part.",
  fields: [
    { id: "f1", label: "Emergency phone number" },
    { id: "f2", label: "I give permission for my child to take part in this trip." },
  ],
};

describe("offline form translation", () => {
  it("translates a form it knows and keeps the field ids", async () => {
    const draft = await run<FormTranslation>("form_translation", { ...TRIP, locale: "es" });
    expect(draft.available).toBe(true);
    expect(draft.title).toBe("Excursión al museo de ciencias");
    expect(draft.fields.map((field) => field.id)).toEqual(["f1", "f2"]);
    expect(draft.fields[0].label).toBe("Número de teléfono de emergencia");
    expect(isFormTranslation(draft)).toBe(true);
  });

  it("returns nothing at all when one part has no translation", async () => {
    const draft = await run<FormTranslation>("form_translation", {
      title: "Choir rehearsal",
      description: "",
      fields: [{ id: "f1", label: "Emergency phone number" }],
      locale: "zh",
    });
    expect(draft).toEqual({ title: "", description: "", fields: [], available: false });
    expect(isFormTranslation(draft)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = { title: "t", description: "d", fields: [{ id: "f1", label: "l" }], available: true };
    expect(isFormTranslation(draft)).toBe(true);
    expect(isFormTranslation({ ...draft, extra: 1 })).toBe(false);
    expect(isFormTranslation({ ...draft, fields: [{ id: "f1" }] })).toBe(false);
    expect(isFormTranslation({ ...draft, fields: [{ id: "f1", label: "l", type: "text" }] })).toBe(false);
    expect(isFormTranslation({ ...draft, available: "yes" })).toBe(false);
  });
});

describe("offline home activities", () => {
  const facts = {
    childFirstName: "Maya",
    gradeLevel: 5,
    locale: "en",
    work: ["Adding fractions with unlike denominators", "Finding the main idea"],
    feedback: [
      {
        title: "Equivalent fractions",
        comment: "Maya showed a good understanding of equivalent fractions. Next step: draw a quick picture.",
      },
    ],
    topics: ["adding fractions with unlike denominators"],
  };

  it("ties three activities to the work, the feedback and the topic", async () => {
    const draft = await run<HomeActivities>("home_activities", facts);
    expect(draft.activities).toHaveLength(3);
    expect(draft.activities[0].title).toContain("Adding fractions with unlike denominators");
    expect(draft.activities[1].whatToDo).toContain("draw a quick picture");
    expect(draft.activities[2].title).toContain("adding fractions with unlike denominators");
    // A younger child gets the shorter activity.
    expect(draft.activities.every((activity) => activity.minutes === 10)).toBe(true);
    expect(draft.reminder).toContain("not a teacher's instructions");
    expect(isHomeActivities(draft)).toBe(true);
  });

  it("does not quote the school's English comment for a family reading another language", async () => {
    const draft = await run<HomeActivities>("home_activities", { ...facts, locale: "es" });
    expect(draft.activities[1].whatToDo).not.toContain("draw a quick picture");
    expect(draft.activities[1].whatToDo).toContain("comentario del maestro");
    expect(draft.reminder).toContain("No son instrucciones del maestro");
  });

  it("offers general activities when it is given nothing, and never throws", async () => {
    const draft = await run<HomeActivities>("home_activities", {});
    expect(draft.activities).toHaveLength(3);
    expect(isHomeActivities(draft)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const activity = { title: "t", minutes: 10, whatToDo: "d", whatToSay: "s", why: "w" };
    const draft = { activities: [activity], reminder: "r" };
    expect(isHomeActivities(draft)).toBe(true);
    expect(isHomeActivities({ ...draft, extra: 1 })).toBe(false);
    expect(isHomeActivities({ ...draft, activities: [{ ...activity, minutes: "10" }] })).toBe(false);
    expect(isHomeActivities({ ...draft, activities: [{ ...activity, extra: 1 }] })).toBe(false);
    expect(isHomeActivities({ activities: [], reminder: 1 })).toBe(false);
  });
});

describe("offline parent reply help", () => {
  it("writes in the recipient's language and keeps the parent's own words", async () => {
    const draft = await run<ParentReplyHelp>("parent_reply_help", {
      notes: "sofia is better now. she will be back monday",
      locale: "en",
      recipientRole: "teacher",
      recipientFirstName: "Elena",
      childFirstName: "Sofia",
    });
    expect(draft.subject).toBe("About Sofia");
    expect(draft.body).toContain("Hello Elena,");
    expect(draft.body).toContain("I am writing about Sofia.");
    expect(draft.body).toContain("Sofia is better now. She will be back monday.");
    expect(draft.body.trimEnd().endsWith("Thank you for your time.")).toBe(true);
    expect(draft.changes.join(" ")).toContain("only what your notes say");
    expect(isParentReplyHelp(draft)).toBe(true);
  });

  it("says when it could not translate the notes into the recipient's language", async () => {
    const draft = await run<ParentReplyHelp>("parent_reply_help", {
      notes: "gracias por su mensaje",
      locale: "es",
      recipientRole: "leader",
      recipientFirstName: "Sarah",
      childFirstName: "",
    });
    expect(draft.subject).toBe("Mensaje de una familia");
    expect(draft.body).toContain("Hola Sarah:");
    expect(draft.body).toContain("Gracias por su mensaje.");
    expect(draft.body).toContain("Gracias por su ayuda.");
    expect(draft.changes.join(" ")).toContain("Spanish");
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = { subject: "s", body: "b", changes: ["c"] };
    expect(isParentReplyHelp(draft)).toBe(true);
    expect(isParentReplyHelp({ ...draft, extra: 1 })).toBe(false);
    expect(isParentReplyHelp({ subject: "s", body: "b", changes: [1] })).toBe(false);
  });
});

describe("offline term progress", () => {
  const facts = {
    childFirstName: "Maya",
    gradeLevel: 5,
    locale: "en",
    attendance: { days: 60, present: 58, absent: 2, late: 1, excused: 1 },
    work: { assigned: 6, turnedIn: 3, missing: ["Adding fractions with unlike denominators"] },
    subjects: [
      { subject: "Math", averageShare: 0.85 },
      { subject: "Science", averageShare: 0.8 },
    ],
    feedback: [
      {
        title: "Equivalent fractions",
        comment: "Maya showed a good understanding of equivalent fractions. Next step: draw a quick picture or number line for the next problem.",
      },
    ],
    tutor: { sessions: 3, minutes: 42, offloadAttempts: 1, solutionsShown: 0 },
  };

  it("explains the term from the counts, the averages and the approved feedback", async () => {
    const draft = await run<TermProgress>("term_progress", facts);
    expect(draft.headline).toContain("3 of 6 pieces");
    expect(draft.attendance).toContain("58 of 60 days");
    expect(draft.attendance).toContain("1 of them excused");
    // An average share by subject, never a mark for one piece of work.
    expect(draft.work).toContain("Math 85%");
    expect(draft.work).toContain("Science 80%");
    expect(draft.feedback).toContain("draw a quick picture or number line for the next problem.");
    expect(draft.tutor).toContain("42 minutes in 3 sessions");
    expect(draft.whatToAsk).toContain("What can we do about the work that has not been turned in?");
    expect(draft.reminder).toContain("not a teacher's report");
    expect(isTermProgress(draft)).toBe(true);
  });

  it("says so plainly when there is nothing to report, and never throws", async () => {
    const draft = await run<TermProgress>("term_progress", {});
    expect(draft.headline).toContain("No work has been set");
    expect(draft.attendance).toContain("no attendance record");
    expect(draft.feedback).toContain("no approved feedback");
    expect(draft.tutor).toContain("not used the study partner");
    expect(isTermProgress(draft)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = {
      headline: "h",
      attendance: "a",
      work: "w",
      feedback: "f",
      tutor: "t",
      whatToAsk: ["q"],
      reminder: "r",
    };
    expect(isTermProgress(draft)).toBe(true);
    expect(isTermProgress({ ...draft, extra: 1 })).toBe(false);
    expect(isTermProgress({ ...draft, whatToAsk: "q" })).toBe(false);
    expect(isTermProgress({ ...draft, reminder: undefined })).toBe(false);
  });
});

describe("offline talking about AI", () => {
  const facts = {
    statement: "The study partner may be used only inside spaces a teacher has published.",
    grades: [5, 7],
    locale: "en",
    tools: [{ name: "Homework Hint Bot", purpose: "Gives hints on practice questions." }],
  };

  it("builds starters from the school's statement and its approved tools", async () => {
    const draft = await run<AiTalkGuide>("ai_talk_guide", facts);
    expect(draft.starters[0].why).toContain("only inside spaces a teacher has published");
    expect(draft.starters.some((starter) => starter.say.includes("Homework Hint Bot"))).toBe(true);
    expect(draft.starters.some((starter) => starter.why.includes("grade 5, 7"))).toBe(true);
    expect(draft.dos.join(" ")).toContain("Homework Hint Bot");
    expect(draft.donts.length).toBeGreaterThan(0);
    expect(draft.checkHomework.length).toBeGreaterThan(0);
    expect(isAiTalkGuide(draft)).toBe(true);
  });

  it("says what is missing when the school has published no statement and approved no tool", async () => {
    const draft = await run<AiTalkGuide>("ai_talk_guide", { statement: "", grades: [], tools: [], locale: "zh" });
    expect(draft.dos[0]).toContain("还没有发布批准使用声明");
    expect(draft.starters.some((starter) => starter.why.includes("还没有批准任何"))).toBe(true);
    expect(isAiTalkGuide(draft)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = { starters: [{ say: "s", why: "w" }], dos: ["d"], donts: ["n"], checkHomework: ["c"] };
    expect(isAiTalkGuide(draft)).toBe(true);
    expect(isAiTalkGuide({ ...draft, extra: 1 })).toBe(false);
    expect(isAiTalkGuide({ ...draft, starters: [{ say: "s" }] })).toBe(false);
    expect(isAiTalkGuide({ ...draft, dos: "d" })).toBe(false);
  });
});

describe("offline thread summary", () => {
  const messages = [
    {
      role: "teacher",
      fromMe: false,
      date: "2026-12-19T15:00:00.000Z",
      subject: "Reading this week",
      body: "The student did well on this week's quiz. Could you ask them to explain one problem at home?",
    },
    {
      role: "parent",
      fromMe: true,
      date: "2026-12-19T18:00:00.000Z",
      subject: "Re: Reading this week",
      body: "Thank you. We will practise again this weekend.",
    },
    {
      role: "teacher",
      fromMe: false,
      date: "2026-12-20T09:00:00.000Z",
      subject: "Friday's check",
      body: "There is a short check on Friday. Is the student able to come?",
    },
  ];

  it("separates what was agreed, what is to do and what is still open", async () => {
    const draft = await run<ThreadSummary>("thread_summary", { locale: "en", messages });
    expect(draft.summary).toContain("In the last 3 messages, 2 came from the school and 1 from you");
    expect(draft.summary).toContain("Reading this week");
    expect(draft.agreed).toEqual(["We will practise again this weekend."]);
    expect(draft.toDo).toEqual(["Could you ask them to explain one problem at home?"]);
    // The first question was answered; the last one has not been.
    expect(draft.openQuestions).toEqual(["Is the student able to come?"]);
    expect(isThreadSummary(draft)).toBe(true);
  });

  it("says so when there are no messages, and never throws", async () => {
    const draft = await run<ThreadSummary>("thread_summary", { locale: "es", messages: [] });
    expect(draft).toEqual({
      summary: "Todavía no hay mensajes para resumir.",
      agreed: [],
      toDo: [],
      openQuestions: [],
    });
    expect(isThreadSummary(draft)).toBe(true);
  });

  it("turns away an answer of the wrong shape", () => {
    const draft = { summary: "s", agreed: [], toDo: [], openQuestions: [] };
    expect(isThreadSummary(draft)).toBe(true);
    expect(isThreadSummary({ ...draft, extra: 1 })).toBe(false);
    expect(isThreadSummary({ ...draft, toDo: "t" })).toBe(false);
  });
});

describe("offline feedback translation", () => {
  const comment =
    "Maya showed a good understanding of equivalent fractions. Next step: draw a quick picture or number line for the next problem.";

  it("translates a seeded approved comment into the family's language", async () => {
    const draft = await run<Translation>("translate", { text: comment, targetLocale: "es" });
    expect(draft.available).toBe(true);
    expect(draft.machine).toBe(true);
    expect(draft.text).toContain("fracciones equivalentes");
    expect(isTranslation(draft)).toBe(true);
  });

  it("holds no translation for feedback it has never seen", async () => {
    const draft = await run<Translation>("translate", { text: "Some other comment.", targetLocale: "zh" });
    expect(draft).toEqual({ text: "", targetLocale: "zh", machine: true, available: false });
  });
});
