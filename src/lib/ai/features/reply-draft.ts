import type { Locale } from "@/lib/types";
import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str, strArray, strings } from "./shared";

/**
 * Reply from rough notes. The teacher types what they want to say; the tool
 * writes it as a clear reply in the language the family reads. The draft may
 * say only what the notes say.
 */

export interface ReplyDraftInput {
  /** The message the teacher received, with personal details removed. */
  receivedMessage: string;
  /** Its subject, with personal details removed. May be empty. */
  receivedSubject: string;
  /** The teacher's rough notes: everything the reply may say. */
  notes: string;
  /** The language the family reads. */
  language: Locale;
  teacherName: string;
  /** The child's first name, or an empty string when the message is not about a child. */
  childFirstName: string;
}

export interface ReplyDraft {
  subject: string;
  body: string;
  /** What the draft did, and what the teacher should check before sending. */
  changes: string[];
}

export function isReplyDraft(value: unknown): value is ReplyDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["subject", "body", "changes"]) &&
    str(value.subject) &&
    str(value.body) &&
    strArray(value.changes)
  );
}

interface ReplyTemplates {
  languageName: string;
  /** Put before the subject of the message received, when it has none. */
  replyPrefix: string;
  /** The subject when the message received had none. */
  subject: (child: string) => string;
  greeting: string;
  opening: (child: string) => string;
  closing: (teacher: string) => string;
  nothingToSay: string;
}

const TEMPLATES: Record<Locale, ReplyTemplates> = {
  en: {
    languageName: "English",
    replyPrefix: "Re: ",
    subject: (child) => (child ? `About ${child}` : "Reply"),
    greeting: "Hello,",
    opening: (child) => (child ? `Thank you for your message about ${child}.` : "Thank you for your message."),
    closing: (teacher) => `Please reply to this message if you have any questions.\n\n${teacher}`,
    nothingToSay: "I have nothing to add yet.",
  },
  es: {
    languageName: "Spanish",
    replyPrefix: "Re: ",
    subject: (child) => (child ? `Sobre ${child}` : "Respuesta"),
    greeting: "Hola:",
    opening: (child) => (child ? `Gracias por su mensaje sobre ${child}.` : "Gracias por su mensaje."),
    closing: (teacher) => `Por favor responda a este mensaje si tiene alguna pregunta.\n\n${teacher}`,
    nothingToSay: "Todavía no tengo nada que añadir.",
  },
  zh: {
    languageName: "Chinese",
    replyPrefix: "回复：",
    subject: (child) => (child ? `关于${child}` : "回复"),
    greeting: "您好：",
    opening: (child) => (child ? `感谢您关于${child}的来信。` : "感谢您的来信。"),
    closing: (teacher) => `如有任何疑问，请回复此消息。\n\n${teacher}`,
    nothingToSay: "我暂时没有需要补充的内容。",
  },
};

/** Rough notes into sentences: bullets removed, a capital letter, a full stop. */
function tidyNotes(notes: string): string[] {
  return notes
    // A full stop after an abbreviation such as "Mr." does not end a sentence.
    .split(/\n+|(?<!\b(?:Mr|Mrs|Ms|Mx|Dr|St|Prof)\.)(?<=[.!?])\s+/)
    .map((line) => line.replace(/^\s*(?:[-*•–—]|\d+[.)])\s*/, "").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((line) => {
      const sentence = line.charAt(0).toUpperCase() + line.slice(1);
      return /[.!?…]["'”’)]*$/.test(sentence) ? sentence : `${sentence}.`;
    });
}

/**
 * Lines that a family-facing reply should not carry without the teacher
 * looking at them: a promise about a grade, a promise about a date, or a
 * claim about another teacher's class. The offline provider does not rewrite
 * such a line, because it cannot know what the teacher meant; it lists it.
 */
const PROMISES: { match: RegExp; what: string }[] = [
  {
    match:
      /\b(?:grade|grades|mark|marks|score|scores|points?|test|exam|quiz|assignment|homework)\b[^.?!]*\b(?:will|going to|gonna|guarantee|promise|expect)\b/i,
    what: "a promise about a grade",
  },
  {
    match: /\b(?:i promise|we promise|i guarantee|you have my word)\b/i,
    what: "a promise",
  },
  {
    match:
      /\b(?:i|we)\s+(?:will|'ll|shall|can)\b[^.?!]*\b(?:by|before|on)\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|next week|the \d{1,2}(?:st|nd|rd|th)?)\b/i,
    what: "a promise about a date",
  },
  {
    match: /\b(?:mr|mrs|ms|mx|miss)\.?\s+[a-z][a-z'’-]+/i,
    what: "another teacher's class",
  },
  {
    match: /\b(?:another|other)\s+(?:teacher|class)\b/i,
    what: "another teacher's class",
  },
];

function demo(payload: ReplyDraftInput): ReplyDraft {
  // The provider is handed an untyped payload: nothing here may throw.
  const p = payload ?? ({} as ReplyDraftInput);
  const templates = TEMPLATES[p.language] ?? TEMPLATES.en;
  const child = asString(p.childFirstName).trim();
  const teacher = asString(p.teacherName).trim();
  const received = asString(p.receivedSubject).trim().slice(0, 200);
  const sentences = tidyNotes(asString(p.notes));

  const body = [
    templates.greeting,
    "",
    templates.opening(child),
    sentences.length > 0 ? sentences.join(" ") : templates.nothingToSay,
    "",
    templates.closing(teacher),
  ].join("\n");

  const changes: string[] = [];
  if (p.language === "en" || !TEMPLATES[p.language]) {
    changes.push("The reply says only what your notes say; nothing else was added.");
  } else {
    changes.push(
      `The greeting and closing are in ${templates.languageName}, and your notes are kept in the words you typed. A real model writes the whole reply in ${templates.languageName}.`,
    );
  }
  if (/\[(?:email|phone number|address|name)\]/.test(asString(p.receivedMessage))) {
    changes.push("Personal details in the message you received were replaced with placeholders.");
  }
  for (const sentence of sentences) {
    const promise = PROMISES.find((entry) => entry.match.test(sentence));
    if (promise) changes.push(`Check this line before you send: it may be ${promise.what}. "${sentence}"`);
  }
  changes.push("Read the whole reply before you send it.");

  // A subject that already says it is a reply is kept as it is.
  const subject = received
    ? /^(?:re|respuesta|回复)\s*[:：]/i.test(received)
      ? received
      : `${templates.replyPrefix}${received}`
    : templates.subject(child);

  return { subject, body, changes };
}

export const replyDraft = defineFeature("reply_draft", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["subject", "body", "changes"],
    properties: {
      subject: { type: "string" },
      body: { type: "string" },
      changes: strings,
    },
  },
  instruction:
    "Write a clear, warm reply from a teacher to the person who sent the message, in the given language. The reply may say only what the teacher's notes say: add no fact, invent no reason, and make no promise about a grade, a date or another teacher's class. Do not mention a risk level, a behaviour incident or a score, do not compare the child with any other child, and do not say how anyone feels. Use the child's first name only when the notes are about that child. Keep it under 150 words. In changes, write in English: what you changed from the notes, and any line the teacher should check before sending.",
  validate: isReplyDraft,
  demo,
  sample: {
    receivedMessage:
      "Thank you for your message. [name] is feeling better and will be back at school on Monday. Could you send the work she missed?",
    receivedSubject: "Re: Sofia's attendance",
    notes: "glad she is feeling better. i will send the work she missed. she can hand it in when she is back",
    language: "es",
    teacherName: "Elena Rivera",
    childFirstName: "Sofia",
  },
});
