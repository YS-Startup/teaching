import type { DictKey } from "@/lib/i18n/translate";

/**
 * How a China tool is described to the studio that shows it. A tool is data,
 * not code: the studio holds the form, calls the endpoint and shows the
 * draft, so every tool in an area looks and behaves the same.
 */

/** One field of the form. The name is the key in the request body. */
export interface StudioInput {
  name: string;
  labelKey: DictKey;
  kind: "text" | "textarea" | "number" | "select";
  required?: boolean;
  maxLength?: number;
  rows?: number;
  min?: number;
  max?: number;
  /** For a select: what the person picks from. */
  options?: { value: string; labelKey: DictKey }[];
  hintKey?: DictKey;
}

/**
 * One field of the draft. `text` is a paragraph, `list` is a list of
 * sentences, and `records` is a numbered list of objects whose fields are
 * named in `fields`: the first is the heading of the record and the rest are
 * labelled lines under it.
 */
export interface StudioSection {
  key: string;
  labelKey: DictKey;
  kind: "text" | "list" | "records";
  fields?: { key: string; labelKey: DictKey }[];
  /**
   * Keep the line breaks and the indentation inside each item, for an
   * outline or a worked answer that is laid out line by line.
   */
  preserveLines?: boolean;
}

/** A figure the service worked out by rule and returned beside the draft. */
export interface StudioFact {
  key: string;
  labelKey: DictKey;
}

export interface ChinaTool {
  id: string;
  /** The feature name in the audit log, for the rating. */
  feature: string;
  titleKey: DictKey;
  introKey: DictKey;
  buttonKey: DictKey;
  /** Who sees the draft and what the person must decide. */
  noteKey: DictKey;
  endpoint: string;
  /**
   * What the tool works on, chosen above the form: a class, an assignment
   * of a class, a student of a class, the parent's own child, or nothing.
   */
  scope?: "class" | "assignment" | "student" | "child";
  inputs: StudioInput[];
  sections: StudioSection[];
  facts?: StudioFact[];
}
