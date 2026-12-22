import type { Locale, Role } from "@/lib/types";
import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str, strArray, strings } from "./shared";

/**
 * Help writing a reply. A parent types rough notes in their own language; the
 * tool writes a clear, polite reply in the language the teacher or leader
 * reads. The parent reads it, edits it and sends it; nothing is sent here.
 */

export interface ParentReplyHelpInput {
  /** The parent's rough notes: everything the reply may say. */
  notes: string;
  /** The language the recipient reads. */
  locale: Locale;
  /** The recipient's role, so the greeting and closing fit. */
  recipientRole: Role;
  recipientFirstName: string;
  /** The child's first name, or an empty string when the message is not about a child. */
  childFirstName: string;
}

export interface ParentReplyHelp {
  subject: string;
  body: string;
  /** What the draft did, and what the parent should check before sending. */
  changes: string[];
}

export function isParentReplyHelp(value: unknown): value is ParentReplyHelp {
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
  subject: (child: string) => string;
  greeting: (name: string) => string;
  opening: (child: string) => string;
  closing: (role: Role) => string;
  nothingToSay: string;
}

const TEMPLATES: Record<Locale, ReplyTemplates> = {
  en: {
    languageName: "English",
    subject: (child) => (child ? `About ${child}` : "Message from a parent"),
    greeting: (name) => (name ? `Hello ${name},` : "Hello,"),
    opening: (child) => (child ? `I am writing about ${child}.` : "I am writing to ask about something."),
    closing: (role) => (role === "leader" ? "Thank you for your help." : "Thank you for your time."),
    nothingToSay: "I have nothing to add yet.",
  },
  es: {
    languageName: "Spanish",
    subject: (child) => (child ? `Sobre ${child}` : "Mensaje de una familia"),
    greeting: (name) => (name ? `Hola ${name}:` : "Hola:"),
    opening: (child) => (child ? `Le escribo sobre ${child}.` : "Le escribo para hacer una consulta."),
    closing: (role) => (role === "leader" ? "Gracias por su ayuda." : "Gracias por su tiempo."),
    nothingToSay: "Todavía no tengo nada que añadir.",
  },
  zh: {
    languageName: "Chinese",
    subject: (child) => (child ? `关于${child}` : "家长来信"),
    greeting: (name) => (name ? `${name} 您好：` : "您好："),
    opening: (child) => (child ? `我就${child}的情况给您写信。` : "我写信想咨询一件事。"),
    closing: (role) => (role === "leader" ? "感谢您的帮助。" : "感谢您抽出时间。"),
    nothingToSay: "我暂时没有需要补充的内容。",
  },
};

/** Rough notes into sentences: bullets removed, a capital letter, a full stop. */
function tidyNotes(notes: string): string[] {
  return notes
    .split(/\n+|(?<=[.!?])\s+/)
    .map((line) => line.replace(/^\s*(?:[-*•–—]|\d+[.)])\s*/, "").replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((line) => {
      const sentence = line.charAt(0).toUpperCase() + line.slice(1);
      return /[.!?…]["'”’)]*$/.test(sentence) ? sentence : `${sentence}.`;
    });
}

function demo(p: ParentReplyHelpInput): ParentReplyHelp {
  const templates = TEMPLATES[p.locale] ?? TEMPLATES.en;
  const child = asString(p.childFirstName).trim();
  const recipient = asString(p.recipientFirstName).trim();
  const role = p.recipientRole;
  const sentences = tidyNotes(asString(p.notes));

  const body = [
    templates.greeting(recipient),
    "",
    templates.opening(child),
    sentences.length > 0 ? sentences.join(" ") : templates.nothingToSay,
    "",
    templates.closing(role),
  ].join("\n");

  // The changes are read by the parent, in English, as the mirrored teacher tool does.
  const changes: string[] = [];
  if (p.locale === "en" || !TEMPLATES[p.locale]) {
    changes.push("The reply says only what your notes say; nothing else was added.");
  } else {
    changes.push(
      `The greeting and closing are in ${templates.languageName}, and your notes are kept in the words you typed. A real model writes the whole reply in ${templates.languageName}.`,
    );
  }
  if (sentences.join(" ").split(/\s+/).length > 150) {
    changes.push("This reply is long. Short messages are read more often; cut what is not needed.");
  }
  changes.push("Read the whole reply before you send it.");

  return { subject: templates.subject(child), body, changes };
}

export const parentReplyHelp = defineFeature("parent_reply_help", {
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
    "Write a clear, polite reply from a parent or guardian to a teacher or school leader, in the given language. The reply may say only what the parent's notes say: add no fact, invent no reason, and make no promise about a grade, a date or another teacher's class. Do not mention a risk level, a behaviour incident or a score, do not compare the child with any other child, and do not say how anyone feels. Use the child's first name only when the notes are about that child. Keep it under 150 words. In changes, write in English: what you changed from the notes, and anything the parent should check before sending.",
  validate: isParentReplyHelp,
  demo,
  sample: {
    notes: "sofia was unwell but is better now. she will be back monday. could you send the work she missed",
    locale: "en",
    recipientRole: "teacher",
    recipientFirstName: "Elena",
    childFirstName: "Sofia",
  },
});
