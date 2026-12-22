/**
 * One declaration of a China feature's output that yields three things that
 * must agree: the TypeScript type, the JSON schema the model is asked to fill,
 * and the check on the model's answer. Writing the three by hand, as the
 * earlier features do, is where a schema and its validator drift apart.
 *
 * The shapes are deliberately small: strings, numbers, booleans, a fixed set
 * of words, lists, and records with exactly the fields named. No optional
 * fields and no extra fields, which is what the model providers require and
 * what the feature registry test checks.
 */

export type Shape =
  | { readonly kind: "string" }
  | { readonly kind: "number" }
  | { readonly kind: "integer" }
  | { readonly kind: "boolean" }
  | { readonly kind: "enum"; readonly values: readonly string[] }
  | { readonly kind: "list"; readonly item: Shape }
  | { readonly kind: "record"; readonly fields: { readonly [key: string]: Shape } };

/** The TypeScript type a shape describes. */
export type Infer<S extends Shape> = S extends { kind: "string" }
  ? string
  : S extends { kind: "number" | "integer" }
    ? number
    : S extends { kind: "boolean" }
      ? boolean
      : S extends { kind: "enum"; values: infer V extends readonly string[] }
        ? V[number]
        : S extends { kind: "list"; item: infer I extends Shape }
          ? Infer<I>[]
          : S extends { kind: "record"; fields: infer F extends { readonly [key: string]: Shape } }
            ? { [K in keyof F]: Infer<F[K]> }
            : never;

export const s = (): { readonly kind: "string" } => ({ kind: "string" });
export const num = (): { readonly kind: "number" } => ({ kind: "number" });
export const int = (): { readonly kind: "integer" } => ({ kind: "integer" });
export const bool = (): { readonly kind: "boolean" } => ({ kind: "boolean" });

/** One of a fixed set of words. */
export function oneOf<const V extends readonly string[]>(values: V): { readonly kind: "enum"; readonly values: V } {
  return { kind: "enum", values };
}

/** A list of strings. */
export function list(): { readonly kind: "list"; readonly item: { readonly kind: "string" } };
/** A list of `item`. */
export function list<I extends Shape>(item: I): { readonly kind: "list"; readonly item: I };
export function list(item: Shape = s()): { kind: "list"; item: Shape } {
  return { kind: "list", item };
}

/** An object with exactly these fields, all required. */
export function record<const F extends { readonly [key: string]: Shape }>(
  fields: F,
): { readonly kind: "record"; readonly fields: F } {
  return { kind: "record", fields };
}

/** The JSON schema for structured output. No size limits: the service and the validator enforce those. */
export function schemaOf(shape: Shape): Record<string, unknown> {
  switch (shape.kind) {
    case "string":
      return { type: "string" };
    case "number":
      return { type: "number" };
    case "integer":
      return { type: "integer" };
    case "boolean":
      return { type: "boolean" };
    case "enum":
      return { type: "string", enum: [...shape.values] };
    case "list":
      return { type: "array", items: schemaOf(shape.item) };
    case "record":
      return {
        type: "object",
        additionalProperties: false,
        required: Object.keys(shape.fields),
        properties: Object.fromEntries(Object.entries(shape.fields).map(([key, field]) => [key, schemaOf(field)])),
      };
  }
}

/** Does the value have exactly the shape described? */
export function isShape(value: unknown, shape: Shape): boolean {
  switch (shape.kind) {
    case "string":
      return typeof value === "string";
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "integer":
      return typeof value === "number" && Number.isInteger(value);
    case "boolean":
      return typeof value === "boolean";
    case "enum":
      return typeof value === "string" && shape.values.includes(value);
    case "list":
      return Array.isArray(value) && value.every((item) => isShape(item, shape.item));
    case "record": {
      if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
      const keys = Object.keys(shape.fields);
      const actual = Object.keys(value);
      if (actual.length !== keys.length || !keys.every((key) => key in value)) return false;
      const fields = shape.fields;
      return keys.every((key) => isShape((value as Record<string, unknown>)[key], fields[key]));
    }
  }
}

/** A type guard for the shape, for a feature's `validate`. */
export function validator<T>(shape: Shape): (value: unknown) => value is T {
  return (value): value is T => isShape(value, shape);
}
