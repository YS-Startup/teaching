import type { Locale, Role } from "@/lib/types";
import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str, strArray, strings, times } from "./shared";

/**
 * Message thread summary. The family's recent messages with the school in
 * four parts: what they were about, what was agreed, what is to do and what
 * is still open. Nothing is stored and nothing is sent.
 */

export interface ThreadMessage {
  /** The sender's role. The sender's name is never sent. */
  role: Role;
  /** True when the person reading the summary wrote this message. */
  fromMe: boolean;
  /** An ISO date, oldest message first. */
  date: string;
  /** The subject, with personal details removed. May be empty. */
  subject: string;
  /** The body, with personal details removed. */
  body: string;
}

export interface ThreadSummaryInput {
  /** The language the reader reads. */
  locale: Locale;
  /** The last messages, oldest first. */
  messages: ThreadMessage[];
}

export interface ThreadSummary {
  summary: string;
  agreed: string[];
  toDo: string[];
  openQuestions: string[];
}

export function isThreadSummary(value: unknown): value is ThreadSummary {
  return (
    isObject(value) &&
    hasKeys(value, ["summary", "agreed", "toDo", "openQuestions"]) &&
    str(value.summary) &&
    strArray(value.agreed) &&
    strArray(value.toDo) &&
    strArray(value.openQuestions)
  );
}

interface ThreadTemplates {
  none: string;
  summary: (count: number, fromSchool: number, fromMe: number, subjects: string) => string;
  noSubjects: string;
}

const THREAD: Record<Locale, ThreadTemplates> = {
  en: {
    none: "There are no messages to summarise yet.",
    summary: (count, fromSchool, fromMe, subjects) =>
      `In the last ${times(count, "message")}, ${fromSchool} came from the school and ${fromMe} from you. They were about ${subjects}.`,
    noSubjects: "your child's week",
  },
  es: {
    none: "Todavía no hay mensajes para resumir.",
    summary: (count, fromSchool, fromMe, subjects) =>
      `En los últimos ${count} mensajes, ${fromSchool} vinieron de la escuela y ${fromMe} de usted. Trataban sobre ${subjects}.`,
    noSubjects: "la semana de su hijo/a",
  },
  zh: {
    none: "目前还没有可以总结的消息。",
    summary: (count, fromSchool, fromMe, subjects) =>
      `最近的 ${count} 条消息中，${fromSchool} 条来自学校，${fromMe} 条来自您。内容涉及${subjects}。`,
    noSubjects: "孩子这一周的情况",
  },
};

/** A sentence that says what the two sides settled on. */
const AGREED = /\b(agree|agreed|agreement|we will|we'll|i will|i'll|we are going to|we plan to)\b/i;
/** A sentence that asks the other side to do something. */
const ASKED = /\b(please|could you|can you|would you|let us know|let me know|send|bring|reply)\b/i;

/** Sentences of a message, without a full stop after an abbreviation such as "Mr.". */
function sentencesOf(body: string): string[] {
  return body
    .split(/(?<!\b(?:Mr|Mrs|Ms|Mx|Dr|St|Prof)\.)(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.replace(/\s+/g, " ").trim())
    .filter((sentence) => sentence.length > 0);
}

function demo(p: ThreadSummaryInput): ThreadSummary {
  const templates = THREAD[p.locale] ?? THREAD.en;
  const raw: unknown[] = Array.isArray(p.messages) ? (p.messages as unknown[]) : [];
  const messages = raw
    .filter(isObject)
    .map((message) => ({
      role: message.role as Role,
      fromMe: message.fromMe === true,
      date: asString(message.date),
      subject: asString(message.subject).trim(),
      body: asString(message.body).trim(),
    }))
    .filter((message) => message.body !== "");

  if (messages.length === 0) {
    return { summary: templates.none, agreed: [], toDo: [], openQuestions: [] };
  }

  const subjects = [...new Set(messages.map((message) => message.subject).filter(Boolean))].slice(0, 4);
  const fromMe = messages.filter((message) => message.fromMe).length;

  const agreed: string[] = [];
  const toDo: string[] = [];
  const openQuestions: string[] = [];

  messages.forEach((message, index) => {
    // A question is still open when the other side has not written since.
    const answered = messages.slice(index + 1).some((later) => later.fromMe !== message.fromMe);
    for (const sentence of sentencesOf(message.body)) {
      if (AGREED.test(sentence) && !agreed.includes(sentence)) agreed.push(sentence);
      if (!message.fromMe && ASKED.test(sentence) && !toDo.includes(sentence)) toDo.push(sentence);
      if (sentence.endsWith("?") && !answered && !openQuestions.includes(sentence)) openQuestions.push(sentence);
    }
  });

  return {
    summary: templates.summary(
      messages.length,
      messages.length - fromMe,
      fromMe,
      subjects.length > 0 ? subjects.join(", ") : templates.noSubjects,
    ),
    agreed: agreed.slice(0, 5),
    toDo: toDo.slice(0, 5),
    openQuestions: openQuestions.slice(0, 5),
  };
}

export const threadSummary = defineFeature("thread_summary", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["summary", "agreed", "toDo", "openQuestions"],
    properties: {
      summary: { type: "string" },
      agreed: strings,
      toDo: strings,
      openQuestions: strings,
    },
  },
  instruction:
    "Summarise the recent messages between a family and their school, in the given language, in four parts. In summary, say in one or two sentences what the messages were about. In agreed, list what the two sides settled on. In toDo, list what the reader has been asked to do. In openQuestions, list the questions that have not been answered yet. Use only what the messages say: add no fact, no promise and no judgement about the child, and do not name anyone. If a part has nothing in it, leave that list empty.",
  validate: isThreadSummary,
  demo,
  sample: {
    locale: "en",
    messages: [
      {
        role: "teacher",
        fromMe: false,
        date: "2026-12-19T15:00:00.000Z",
        subject: "Reading this week",
        body: "Hello, the student did well on this week's quiz. Could you ask them to explain one problem at home?",
      },
      {
        role: "parent",
        fromMe: true,
        date: "2026-12-19T18:00:00.000Z",
        subject: "Re: Reading this week",
        body: "Thank you. We will practise again this weekend.",
      },
    ],
  },
});
