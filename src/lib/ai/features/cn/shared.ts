/**
 * What the China features share: the definition helper that turns a shape
 * into a feature, the defensive readers the offline answers use because they
 * are handed an untyped payload, and the sentence every draft ends with.
 */
import { defineFeature, type FeatureDefinition } from "../define";
import { schemaOf, validator, type Infer, type Shape } from "./shape";

export { asCount, asNumber, asString, asStringArray } from "../shared";
export {
  bool,
  int,
  list,
  num,
  oneOf,
  record,
  s,
  schemaOf,
  validator,
  type Infer,
  type Shape,
} from "./shape";

/**
 * The sentence every China draft carries: it is a draft, and a person checks
 * it before use. A feature adds what in particular to check in its own note.
 */
export const DRAFT_NOTE = "以上为 AI 草稿，使用前请核对。";

/** Join the parts of a note, skipping the empty ones. */
export function note(...parts: (string | false | null | undefined)[]): string {
  return parts.filter((part): part is string => Boolean(part && part.trim())).join("");
}

/** The lines of a textarea, trimmed, without the empty ones. */
export function lines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * Define a China feature. `Input` is read from the parameter of `demo` and
 * `Output` from the shape, so a feature file states each type once, and a
 * `demo` whose answer does not fit the shape does not compile.
 */
export function defineCnFeature<const Name extends string, Input, S extends Shape>(
  name: Name,
  body: {
    shape: S;
    instruction: string;
    demo: (input: Input) => Infer<S>;
    sample: NoInfer<Input>;
  },
): FeatureDefinition<Name, Input, Infer<S>> {
  return defineFeature(name, {
    schema: schemaOf(body.shape),
    instruction: body.instruction,
    validate: validator<Infer<S>>(body.shape),
    demo: body.demo,
    sample: body.sample,
  });
}
