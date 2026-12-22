/**
 * One AI feature: what a model is asked to produce, how its answer is
 * checked, and how the offline provider answers the same request.
 *
 * A definition is pure data and functions. It reads no database and imports
 * no provider, so `src/lib/ai/features/index.ts` can collect every feature
 * and a provider can read one without an import cycle. Services gather the
 * facts and call `runFeature` in `src/lib/ai/feature-tools.ts`.
 */
export interface FeatureDefinition<Name extends string, Input, Output> {
  name: Name;
  /** JSON schema for structured output. Every property is required and no object takes extra properties. */
  schema: Record<string, unknown>;
  /** What the model is asked to do. The payload is sent to it as JSON. */
  instruction: string;
  /** Checks the shape of a provider's answer. */
  validate: (value: unknown) => value is Output;
  /** The offline provider's answer, composed from the same facts. */
  demo: (input: Input) => Output;
  /** A typical input. The registry test runs the offline provider on it and checks the answer against the schema. */
  sample: NoInfer<Input>;
}

/**
 * Define a feature. `Input` is read from the parameter of `demo` and `Output`
 * from its return type and from `validate`, so a feature file states its
 * types once, in the functions it already has to write. Type the parameter of
 * `demo` with the input type; `sample` is then checked against it.
 */
export function defineFeature<Name extends string, Input, Output>(
  name: Name,
  definition: Omit<FeatureDefinition<Name, Input, Output>, "name">,
): FeatureDefinition<Name, Input, Output> {
  return { name, ...definition };
}
