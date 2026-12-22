import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str } from "./shared";

/**
 * Form draft. From a plain description of a form ("a field trip to the
 * science museum, with consent, an emergency number and a lunch choice") the
 * tool drafts a title, a description and the fields a family is asked for.
 * Nothing about a student is involved: the description is about the form.
 */

export interface FormDraftInput {
  /** What the form is for, in the staff member's own words. */
  prompt: string;
  /** Who the form is for, for example "the families of one class". */
  audience: string;
}

export interface FormDraftField {
  label: string;
  type: "text" | "checkbox";
  required: boolean;
}

export interface FormDraft {
  title: string;
  description: string;
  fields: FormDraftField[];
  /** What the person should check before the form is saved or published. */
  teacherNote: string;
}

function isField(value: unknown): value is FormDraftField {
  return (
    isObject(value) &&
    hasKeys(value, ["label", "type", "required"]) &&
    str(value.label) &&
    (value.type === "text" || value.type === "checkbox") &&
    typeof value.required === "boolean"
  );
}

export function isFormDraft(value: unknown): value is FormDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["title", "description", "fields", "teacherNote"]) &&
    str(value.title) &&
    str(value.description) &&
    Array.isArray(value.fields) &&
    value.fields.every(isField) &&
    str(value.teacherNote)
  );
}

interface BankEntry {
  topic: string;
  match: RegExp;
  fields: FormDraftField[];
}

/** What a form usually asks a family for, by the words staff use for it. */
const BANK: BankEntry[] = [
  {
    topic: "permission",
    match: /consent|permission|may (?:take|go|attend|join|use|take part)|agree|allow/,
    fields: [{ label: "I give permission for my child to take part.", type: "checkbox", required: true }],
  },
  {
    topic: "emergency contact",
    match: /emergency|phone|contact number|number to call|who to call/,
    fields: [{ label: "Emergency phone number", type: "text", required: true }],
  },
  {
    topic: "lunch and diet",
    match: /lunch|meal|food|diet|allerg/,
    fields: [
      { label: "Lunch choice", type: "text", required: false },
      { label: "Food allergies or dietary needs", type: "text", required: false },
    ],
  },
  {
    topic: "medical needs",
    match: /medical|medication|health|asthma|epipen|inhaler/,
    fields: [{ label: "Medical needs we should know about", type: "text", required: false }],
  },
  {
    topic: "collection and transport",
    match: /pick ?up|drop ?off|transport|bus|collect|who will/,
    fields: [{ label: "Who will collect your child?", type: "text", required: false }],
  },
  {
    topic: "photos",
    match: /photo|image|picture|video|media/,
    fields: [
      { label: "I give permission for photos of my child to be used by the school.", type: "checkbox", required: false },
    ],
  },
  {
    topic: "cost",
    match: /fee|cost|pay|payment|money|\$|contribution/,
    fields: [{ label: "I agree to pay the fee for this activity.", type: "checkbox", required: false }],
  },
  {
    topic: "what to bring",
    match: /t-?shirt|uniform|size|equipment|gear|swim|bring/,
    fields: [{ label: "What does your child need to bring?", type: "text", required: false }],
  },
  {
    topic: "anything else",
    match: /comment|question|anything else|note|message|let us know/,
    fields: [{ label: "Anything else we should know?", type: "text", required: false }],
  },
];

const MAX_FIELDS = 10;

/** The description split into the things it names: the first is what the form is about. */
function clauses(prompt: string): string[] {
  return prompt
    .split(/[,;\n]+|\s+(?:and|with|plus|including)\s+/i)
    .map((clause) => clause.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function sentence(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const capitalized = clean.charAt(0).toUpperCase() + clean.slice(1);
  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

/** A clause as a field label: no leading article or filler word, a capital letter. */
function labelFor(clause: string): string {
  const clean = clause
    .replace(/^(?:please\s+)?(?:also\s+)?(?:ask(?:ing)? for\s+|include\s+|with\s+)?(?:(?:a|an|the|some|any)\s+)?/i, "")
    .replace(/[.]+$/, "")
    .trim();
  const text = clean || clause.trim();
  const label = text.charAt(0).toUpperCase() + text.slice(1);
  return label.length > 200 ? `${label.slice(0, 199).trimEnd()}…` : label;
}

function titleFor(clause: string): string {
  const label = labelFor(clause);
  if (label.length <= 80) return label;
  const cut = label.slice(0, 80);
  return `${cut.slice(0, cut.lastIndexOf(" ")).trimEnd()}…`;
}

function demo(payload: FormDraftInput): FormDraft {
  // The provider is handed an untyped payload: nothing here may throw.
  const p = payload ?? ({} as FormDraftInput);
  const prompt = asString(p.prompt).replace(/\s+/g, " ").trim();
  const audience = asString(p.audience).trim();
  const parts = clauses(prompt);
  const about = parts[0] ?? "the form";
  const rest = parts.slice(1);

  const fields: FormDraftField[] = [];
  const labels = new Set<string>();
  const topics: string[] = [];
  const add = (field: FormDraftField): boolean => {
    if (fields.length >= MAX_FIELDS || labels.has(field.label)) return false;
    labels.add(field.label);
    fields.push(field);
    return true;
  };

  // The whole description is read against the bank, so "consent" is picked up
  // wherever it appears, and the topics are named in the note.
  const lower = prompt.toLowerCase();
  for (const entry of BANK) {
    if (!entry.match.test(lower)) continue;
    let added = false;
    for (const field of entry.fields) added = add(field) || added;
    if (added) topics.push(entry.topic);
  }
  // A clause the bank does not know becomes a field in the staff member's own words.
  const own: string[] = [];
  for (const clause of rest) {
    if (BANK.some((entry) => entry.match.test(clause.toLowerCase()))) continue;
    if (/^(?:please|thanks|thank you)$/i.test(clause)) continue;
    const label = labelFor(clause);
    if (add({ label, type: "text", required: false })) own.push(label);
  }

  const title = titleFor(about);
  const description = [
    audience ? `This form is for ${audience}.` : "",
    "Please complete the fields below.",
    sentence(prompt),
  ]
    .filter(Boolean)
    .join(" ")
    .slice(0, 2000);

  const teacherNote = [
    "Check every field against what the school needs before you save or publish the form: a family signs what it says.",
    topics.length > 0
      ? `The offline provider took fields from its bank for: ${topics.join(", ")}.`
      : "The offline provider has no bank for this description, so every field comes from your own words.",
    own.length > 0 ? `${own.length === 1 ? "One field" : `${own.length} fields`} came from your own words.` : "",
    "A real model writes fields for the exact description.",
  ]
    .filter(Boolean)
    .join(" ");

  return { title, description, fields, teacherNote };
}

export const formDraft = defineFeature("form_draft", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["title", "description", "fields", "teacherNote"],
    properties: {
      title: { type: "string" },
      description: { type: "string" },
      fields: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["label", "type", "required"],
          properties: {
            label: { type: "string" },
            type: { type: "string", enum: ["text", "checkbox"] },
            required: { type: "boolean" },
          },
        },
      },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Draft a school form for families from the description: a title, a short description in plain language, and the fields to ask for. Ask only for what the description names. A field is either text or a tick box; a consent, permission or agreement is a tick box, and anything the family must give for the form to be complete is required. Do not ask for a student's date of birth, address, medical record or any detail the description does not name, and write nothing about any student. In teacherNote, say what the person should check before the form is published.",
  validate: isFormDraft,
  demo,
  sample: {
    prompt: "a field trip to the science museum, with consent, an emergency number and a lunch choice",
    audience: "the families of one class",
  },
});
