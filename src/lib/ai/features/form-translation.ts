import type { Locale } from "@/lib/types";
import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str } from "./shared";

/**
 * Form translation. A form's title, description and field labels in the
 * family's language, so that a family can read what it is being asked to
 * sign. Nothing is stored and the family signs the original.
 */

export interface FormTranslationInput {
  title: string;
  /** May be empty: many forms have no description. */
  description: string;
  fields: { id: string; label: string }[];
  /** The language the family reads. */
  locale: Locale;
}

export interface FormTranslation {
  title: string;
  description: string;
  /** The same field ids as the original, so the page can show each beside its own label. */
  fields: { id: string; label: string }[];
  /** False when no complete translation could be written; the text is then empty. */
  available: boolean;
}

export function isFormTranslation(value: unknown): value is FormTranslation {
  return (
    isObject(value) &&
    hasKeys(value, ["title", "description", "fields", "available"]) &&
    str(value.title) &&
    str(value.description) &&
    Array.isArray(value.fields) &&
    value.fields.every(
      (field) => isObject(field) && hasKeys(field, ["id", "label"]) && str(field.id) && str(field.label),
    ) &&
    typeof value.available === "boolean"
  );
}

/** The offline provider's phrasebook is keyed on wording, not punctuation or case. */
function key(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/** The seeded form a family is asked to sign, in the other two languages. */
const PHRASES: Record<string, Partial<Record<Locale, string>>> = {
  [key("Field trip to the science museum")]: {
    es: "Excursión al museo de ciencias",
    zh: "参观科学博物馆",
  },
  [key(
    "Classes visit the science museum next month. Please give an emergency phone number and confirm that your child may take part.",
  )]: {
    es: "Las clases visitarán el museo de ciencias el próximo mes. Por favor, indique un número de teléfono de emergencia y confirme que su hijo/a puede participar.",
    zh: "各班将于下个月参观科学博物馆。请提供一个紧急联系电话，并确认您的孩子可以参加。",
  },
  [key("Emergency phone number")]: {
    es: "Número de teléfono de emergencia",
    zh: "紧急联系电话",
  },
  [key("I give permission for my child to take part in this trip.")]: {
    es: "Doy permiso para que mi hijo/a participe en esta excursión.",
    zh: "我同意我的孩子参加这次参观。",
  },
};

function lookup(text: string, locale: Locale): string {
  return PHRASES[key(text)]?.[locale] ?? "";
}

function demo(p: FormTranslationInput): FormTranslation {
  const locale = p.locale;
  const title = asString(p.title).trim();
  const description = asString(p.description).trim();
  const raw: unknown[] = Array.isArray(p.fields) ? (p.fields as unknown[]) : [];
  const fields = raw
    .filter(isObject)
    .map((field) => ({ id: asString(field.id), label: asString(field.label).trim() }))
    .filter((field) => field.id !== "" && field.label !== "");

  const translatedTitle = lookup(title, locale);
  const translatedDescription = description ? lookup(description, locale) : "";
  const translatedFields = fields.map((field) => ({ id: field.id, label: lookup(field.label, locale) }));
  // A half-translated form is worse than none: a family might sign something
  // it could not read in full. Everything is returned, or nothing is.
  const complete =
    translatedTitle !== "" &&
    translatedFields.every((field) => field.label !== "") &&
    (description === "" || translatedDescription !== "");

  return complete
    ? { title: translatedTitle, description: translatedDescription, fields: translatedFields, available: true }
    : { title: "", description: "", fields: [], available: false };
}

export const formTranslation = defineFeature("form_translation", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["title", "description", "fields", "available"],
    properties: {
      title: { type: "string" },
      description: { type: "string" },
      fields: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["id", "label"],
          properties: { id: { type: "string" }, label: { type: "string" } },
        },
      },
      available: { type: "boolean" },
    },
  },
  instruction:
    "Translate the form's title, description and field labels into the given language, for a family who is being asked to sign the form. Translate the meaning exactly: add nothing, leave nothing out, and keep the wording plain. Return the same field ids, in the same order. If you cannot translate every part faithfully, set available to false and return empty text and no fields, rather than a partial translation.",
  validate: isFormTranslation,
  demo,
  sample: {
    title: "Field trip to the science museum",
    description:
      "Classes visit the science museum next month. Please give an emergency phone number and confirm that your child may take part.",
    fields: [
      { id: "f1", label: "Emergency phone number" },
      { id: "f2", label: "I give permission for my child to take part in this trip." },
    ],
    locale: "es",
  },
});
