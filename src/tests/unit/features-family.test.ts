import { describe, expect, it } from "vitest";
import { demoProvider } from "@/lib/ai/providers/demo";
import { isReplyDraft, type ReplyDraft } from "@/lib/ai/features/reply-draft";
import { isGoodNewsDraft, type GoodNewsDraft } from "@/lib/ai/features/good-news";
import { isFormDraft, type FormDraft } from "@/lib/ai/features/form-draft";
import { isFormSummary, type FormSummary } from "@/lib/ai/features/form-summary";

/**
 * The offline answers of the family area, and the checks on a provider's
 * answer. Every answer is composed from the facts it is given, so a malformed
 * payload must not throw.
 */

async function run<T>(tool: string, payload: Record<string, unknown>): Promise<T> {
  const result = await demoProvider.runTool(tool as never, payload);
  return result.data as T;
}

/** The offline provider is handed whatever the caller sent: nothing may throw. */
async function survivesNull(tool: string, isValid: (value: unknown) => boolean): Promise<void> {
  const result = await demoProvider.runTool(tool as never, null as never);
  expect(isValid(result.data)).toBe(true);
}

describe("offline reply from rough notes", () => {
  const notes = "glad she is feeling better\n- i will send the work she missed\nshe can hand it in when she is back";

  it("writes the notes as a clear reply in the family's language", async () => {
    const draft = await run<ReplyDraft>("reply_draft", {
      receivedMessage: "Gracias por su mensaje. Volverá el lunes.",
      receivedSubject: "Re: Sofia's attendance",
      notes,
      language: "es",
      teacherName: "Elena Rivera",
      childFirstName: "Sofia",
    });
    expect(draft.subject).toBe("Re: Sofia's attendance");
    expect(draft.body).toContain("Hola:");
    expect(draft.body).toContain("Gracias por su mensaje sobre Sofia.");
    // Each note becomes a sentence: a capital letter, a full stop, no bullet.
    expect(draft.body).toContain("Glad she is feeling better. I will send the work she missed.");
    expect(draft.body).toContain("She can hand it in when she is back.");
    expect(draft.body).not.toContain("-");
    expect(draft.body.endsWith("Elena Rivera")).toBe(true);
    expect(isReplyDraft(draft)).toBe(true);
  });

  it("says only what the notes say, and says what it could not do", async () => {
    const draft = await run<ReplyDraft>("reply_draft", {
      receivedMessage: "Hello",
      receivedSubject: "",
      notes,
      language: "es",
      teacherName: "Elena Rivera",
      childFirstName: "Sofia",
    });
    expect(draft.subject).toBe("Sobre Sofia");
    expect(draft.body).not.toContain("Sofia showed");
    expect(draft.changes.join(" ")).toContain("Spanish");
    expect(draft.changes.join(" ")).toContain("your notes are kept in the words you typed");
    expect(draft.changes.join(" ")).not.toContain("Personal details");
  });

  it("lists a line that promises a grade, a date or another teacher's class", async () => {
    const draft = await run<ReplyDraft>("reply_draft", {
      receivedMessage: "Call me on [phone number].",
      receivedSubject: "Re: Reading",
      notes: "her grade will be an A this term. i will send the work by Friday. Ms. Nair is covering my class",
      language: "en",
      teacherName: "Elena Rivera",
      childFirstName: "Maya",
    });
    const changes = draft.changes.join("\n");
    expect(changes).toContain("a promise about a grade");
    expect(changes).toContain("a promise about a date");
    expect(changes).toContain("another teacher's class");
    expect(changes).toContain("Personal details in the message you received were replaced");
    // The line is kept for the teacher to judge; the offline provider does not rewrite it.
    expect(draft.body).toContain("Her grade will be an A this term.");
  });

  it("does not split a sentence at an abbreviation", async () => {
    const draft = await run<ReplyDraft>("reply_draft", {
      receivedMessage: "",
      receivedSubject: "",
      notes: "ask Mr. Okafor for the reading list",
      language: "en",
      teacherName: "Elena Rivera",
      childFirstName: "",
    });
    expect(draft.body).toContain("Ask Mr. Okafor for the reading list.");
    expect(draft.body).toContain("Thank you for your message.");
    expect(draft.subject).toBe("Reply");
  });

  it("answers a payload with nothing in it, and turns away a wrong shape", async () => {
    await survivesNull("reply_draft", isReplyDraft);
    const draft = await run<ReplyDraft>("reply_draft", {});
    expect(isReplyDraft(draft)).toBe(true);
    expect(draft.body).toContain("nothing to add");
    expect(isReplyDraft(undefined)).toBe(false);
    expect(isReplyDraft({ subject: "s", body: "b" })).toBe(false);
    expect(isReplyDraft({ subject: "s", body: "b", changes: [] })).toBe(true);
    expect(isReplyDraft({ subject: "s", body: "b", changes: [], extra: 1 })).toBe(false);
    expect(isReplyDraft({ subject: "s", body: "b", changes: [1] })).toBe(false);
  });
});

describe("offline good news", () => {
  const facts = [
    { kind: "feedback", comments: ["Maya showed a good understanding of equivalent fractions."] },
    { kind: "on_time_work", count: 2 },
    { kind: "study_partner_minutes", minutes: 9 },
    { kind: "days_present", days: 20 },
  ];

  it("writes one sentence for each fact, in the family's language", async () => {
    const draft = await run<GoodNewsDraft>("good_news", {
      parentName: "Rosa",
      childFirstName: "Sofia",
      teacherName: "Elena Rivera",
      locale: "es",
      facts,
    });
    expect(draft.subject).toBe("Buenas noticias sobre Sofia");
    expect(draft.body).toContain("Hola Rosa:");
    expect(draft.body).toContain("Maya showed a good understanding of equivalent fractions.");
    expect(draft.body).toContain("2 tareas a tiempo");
    expect(draft.body).toContain("9 minutos");
    expect(draft.body).toContain("20 días");
    expect(isGoodNewsDraft(draft)).toBe(true);
  });

  it("leaves out a fact of zero rather than turn it into praise", async () => {
    const draft = await run<GoodNewsDraft>("good_news", {
      parentName: "Jordan",
      childFirstName: "Maya",
      teacherName: "Elena Rivera",
      locale: "en",
      facts: [
        { kind: "on_time_work", count: 0 },
        { kind: "study_partner_minutes", minutes: 0 },
        { kind: "days_present", days: 3 },
      ],
    });
    expect(draft.body).toContain("Maya was present 3 days in the last 30 days.");
    expect(draft.body).not.toContain("on time");
    expect(draft.body).not.toContain("study partner");
    expect(draft.body).not.toContain("Good news about Maya.");
  });

  it("writes no praise when the record holds no positive fact", async () => {
    const draft = await run<GoodNewsDraft>("good_news", {
      parentName: "Jordan",
      childFirstName: "Maya",
      teacherName: "Elena Rivera",
      locale: "en",
      facts: [],
    });
    expect(draft.body).toContain("There is nothing in Maya's record to write about yet.");
    expect(draft.body).not.toContain("good news");
  });

  it("answers a payload with nothing in it, and turns away a wrong shape", async () => {
    await survivesNull("good_news", isGoodNewsDraft);
    const draft = await run<GoodNewsDraft>("good_news", { facts: "none", locale: "fr" });
    expect(isGoodNewsDraft(draft)).toBe(true);
    expect(isGoodNewsDraft(undefined)).toBe(false);
    expect(isGoodNewsDraft({ subject: "s" })).toBe(false);
    expect(isGoodNewsDraft({ subject: "s", body: "b", extra: 1 })).toBe(false);
  });
});

describe("offline form draft", () => {
  it("takes fields from its bank and keeps the staff member's own words", async () => {
    const draft = await run<FormDraft>("form_draft", {
      prompt: "a field trip to the science museum, with consent, an emergency number and a lunch choice",
      audience: "the families of one class",
    });
    expect(draft.title).toBe("Field trip to the science museum");
    expect(draft.description).toContain("This form is for the families of one class.");
    expect(draft.fields).toEqual([
      { label: "I give permission for my child to take part.", type: "checkbox", required: true },
      { label: "Emergency phone number", type: "text", required: true },
      { label: "Lunch choice", type: "text", required: false },
      { label: "Food allergies or dietary needs", type: "text", required: false },
    ]);
    expect(draft.teacherNote).toContain("permission, emergency contact, lunch and diet");
    expect(isFormDraft(draft)).toBe(true);
  });

  it("asks for a field in the staff member's own words when it has no bank for it", async () => {
    const draft = await run<FormDraft>("form_draft", {
      prompt: "the spring concert, and how many seats a family needs",
      audience: "families across the school",
    });
    expect(draft.title).toBe("Spring concert");
    expect(draft.fields).toEqual([{ label: "How many seats a family needs", type: "text", required: false }]);
    expect(draft.teacherNote).toContain("no bank for this description");
    expect(draft.teacherNote).toContain("One field came from your own words.");
  });

  it("never drafts more than ten fields, whatever the description names", async () => {
    const draft = await run<FormDraft>("form_draft", {
      prompt: [
        "the summer fair",
        "consent",
        "an emergency number",
        "a lunch choice",
        "medical needs",
        "who will collect your child",
        "photos",
        "the fee",
        "what to bring",
        "anything else",
        "the family's favourite song",
        "a second phone number",
      ].join(", with "),
      audience: "families across the school",
    });
    expect(draft.fields).toHaveLength(10);
  });

  it("answers a payload with nothing in it, and turns away a wrong shape", async () => {
    await survivesNull("form_draft", isFormDraft);
    const draft = await run<FormDraft>("form_draft", {});
    expect(isFormDraft(draft)).toBe(true);
    expect(draft.fields).toEqual([]);
    expect(draft.teacherNote).toContain("no bank for this description");
    expect(isFormDraft(undefined)).toBe(false);
    const good = { title: "t", description: "d", fields: [], teacherNote: "n" };
    expect(isFormDraft(good)).toBe(true);
    expect(isFormDraft({ ...good, extra: 1 })).toBe(false);
    expect(isFormDraft({ ...good, fields: [{ label: "l", type: "text" }] })).toBe(false);
    expect(isFormDraft({ ...good, fields: [{ label: "l", type: "date", required: false }] })).toBe(false);
    expect(isFormDraft({ ...good, fields: [{ label: "l", type: "text", required: false, extra: 1 }] })).toBe(false);
  });
});

describe("offline form responses summary", () => {
  const base = {
    title: "Field trip to the science museum",
    description: "Classes visit the science museum next month.",
    fields: ["Emergency phone number", "I give permission for my child to take part in this trip."],
  };

  it("groups the answers into themes with counts and examples, largest first", async () => {
    const summary = await run<FormSummary>("form_summary", {
      ...base,
      answers: [
        "[phone number]",
        "She is allergic to peanuts.",
        "He cannot eat gluten.",
        "Thank you for organising this.",
        "What should my child wear?",
      ],
      checkboxCounts: [{ label: "I give permission for my child to take part in this trip.", ticked: 3, answered: 4 }],
    });
    expect(summary.themes[0]).toEqual({
      theme: "Health, allergies and diet",
      count: 2,
      examples: ["She is allergic to peanuts.", "He cannot eat gluten."],
    });
    const names = summary.themes.map((theme) => theme.theme);
    expect(names).toContain("Contact and emergency details");
    expect(names).toContain("Thanks and positive comments");
    expect(names).toContain("Questions about the form");
    expect(summary.overview).toContain("5 written answers were grouped into 4 themes.");
    expect(summary.overview).toContain('The largest theme is "Health, allergies and diet" (2).');
    expect(summary.followUp.join(" ")).toContain("Health, allergies and diet");
    expect(summary.followUp.join(" ")).toContain("Questions about the form");
    // Nothing has to be read for a thank-you.
    expect(summary.followUp.join(" ")).not.toContain("Thanks and positive comments");
    expect(isFormSummary(summary)).toBe(true);
  });

  it("puts an answer it cannot place in one theme and asks for it to be read", async () => {
    const summary = await run<FormSummary>("form_summary", {
      ...base,
      answers: ["We will be away that week.", "none"],
      checkboxCounts: [],
    });
    const other = summary.themes.find((theme) => theme.theme === "Other answers");
    expect(other).toEqual({ theme: "Other answers", count: 1, examples: ["We will be away that week."] });
    expect(summary.themes.map((theme) => theme.theme)).toContain("Nothing to add");
    expect(summary.followUp).toEqual(['Read the 1 answer under "Other answers" and decide who to contact.']);
  });

  it("writes the themes in the language of the form", async () => {
    const summary = await run<FormSummary>("form_summary", {
      title: "科学博物馆参观",
      description: "",
      fields: ["紧急联系电话"],
      answers: ["[phone number]", "孩子对花生过敏。"],
      checkboxCounts: [],
    });
    expect(summary.themes.map((theme) => theme.theme)).toContain("健康、过敏与饮食");
    expect(summary.overview).toContain("已将 2 条书面回答归入 2 个主题。");
    expect(summary.teacherNote).toContain("离线服务");
  });

  it("answers a payload with nothing in it, and turns away a wrong shape", async () => {
    await survivesNull("form_summary", isFormSummary);
    const summary = await run<FormSummary>("form_summary", { answers: "none" });
    expect(isFormSummary(summary)).toBe(true);
    expect(summary.themes).toEqual([]);
    expect(summary.followUp).toEqual(["Nothing in these answers needs following up."]);
    expect(isFormSummary(undefined)).toBe(false);
    const good = { overview: "o", themes: [], followUp: [], teacherNote: "n" };
    expect(isFormSummary(good)).toBe(true);
    expect(isFormSummary({ ...good, extra: 1 })).toBe(false);
    expect(isFormSummary({ ...good, themes: [{ theme: "t", count: 1 }] })).toBe(false);
    expect(isFormSummary({ ...good, themes: [{ theme: "t", count: "1", examples: [] }] })).toBe(false);
    expect(isFormSummary({ ...good, themes: [{ theme: "t", count: 1, examples: [], extra: 1 }] })).toBe(false);
  });
});
