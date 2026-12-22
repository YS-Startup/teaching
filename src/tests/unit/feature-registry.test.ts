import { describe, expect, it } from "vitest";
import { AUDIT_FEATURES, COACH_FEATURES, FEATURE_DIRECTORY } from "@/lib/ai/directory";
import { FEATURES, type FeatureToolName } from "@/lib/ai/features";
import { en } from "@/lib/i18n/dictionaries/en";
import { es } from "@/lib/i18n/dictionaries/es";
import { zh } from "@/lib/i18n/dictionaries/zh";

/**
 * Checks that hold for every feature, so that a new one cannot skip them:
 * the registry key matches the tool name, the offline answer has the shape
 * the schema describes and passes the validator, the validator turns away a
 * wrong shape, and the dictionaries name the feature in all three languages.
 */

type Schema = Record<string, unknown>;

/** The part of JSON schema the features use: type, enum, required, properties, items. */
function matchesSchema(value: unknown, schema: Schema, path: string): string[] {
  const errors: string[] = [];
  const type = schema.type;
  const types = Array.isArray(type) ? (type as string[]) : typeof type === "string" ? [type] : [];
  const actual =
    value === null ? "null" : Array.isArray(value) ? "array" : typeof value === "number" && Number.isInteger(value) ? "integer" : typeof value;
  if (types.length > 0 && !types.includes(actual) && !(actual === "integer" && types.includes("number"))) {
    return [`${path}: expected ${types.join(" or ")}, got ${actual}`];
  }
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
    errors.push(`${path}: ${JSON.stringify(value)} is not one of ${JSON.stringify(schema.enum)}`);
  }
  if (actual === "array") {
    const items = schema.items as Schema | undefined;
    if (items) {
      (value as unknown[]).forEach((item, index) => {
        errors.push(...matchesSchema(item, items, `${path}[${index}]`));
      });
    }
  }
  if (actual === "object") {
    const record = value as Record<string, unknown>;
    const properties = (schema.properties ?? {}) as Record<string, Schema>;
    for (const key of (schema.required ?? []) as string[]) {
      if (!(key in record)) errors.push(`${path}: missing ${key}`);
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(record)) {
        if (!(key in properties)) errors.push(`${path}: unexpected ${key}`);
      }
    }
    for (const [key, property] of Object.entries(properties)) {
      if (key in record) errors.push(...matchesSchema(record[key], property, `${path}.${key}`));
    }
  }
  return errors;
}

const names = Object.keys(FEATURES) as FeatureToolName[];

/** The offline answer to the sample input, with the registry's union of types widened. */
function offlineAnswer(name: FeatureToolName): unknown {
  const feature = FEATURES[name];
  return (feature.demo as (input: unknown) => unknown)(feature.sample);
}

describe("the feature registry", () => {
  it("has a tool for every planned feature", () => {
    // The eight of the first release, the 44 of the fifty that run as tools,
    // and the 94 of the hundred China features that run as tools. The other
    // six China features are coaching turns and have no entry here.
    expect(names.length).toBe(146);
    for (const name of names) {
      expect(FEATURES[name].name).toBe(name);
    }
  });

  it.each(names)("%s is implemented, not a stub", (name) => {
    const feature = FEATURES[name];
    expect(feature.instruction).not.toBe("TODO");
    expect(feature.instruction.length).toBeGreaterThan(60);
    expect((feature.schema.required as string[]).length).toBeGreaterThan(0);
    expect(feature.sample).toBeTypeOf("object");
  });

  it.each(names)("%s: the offline answer fits the schema and the validator", (name) => {
    const feature = FEATURES[name];
    const answer = offlineAnswer(name);
    expect(matchesSchema(answer, feature.schema, name)).toEqual([]);
    expect(feature.validate(answer)).toBe(true);
  });

  it.each(names)("%s: the validator turns away a wrong shape", (name) => {
    const feature = FEATURES[name];
    expect(feature.validate(undefined)).toBe(false);
    expect(feature.validate(null)).toBe(false);
    expect(feature.validate("a string")).toBe(false);
    expect(feature.validate([])).toBe(false);
    expect(feature.validate({})).toBe(false);
    expect(feature.validate({ todo: true })).toBe(false);
    expect(feature.validate({ ...(offlineAnswer(name) as object), unexpected: true })).toBe(false);
  });
});

describe("the feature directory", () => {
  const features = FEATURE_DIRECTORY.map((entry) => entry.feature);

  it("lists every tool and every coaching turn once", () => {
    expect(new Set(features).size).toBe(features.length);
    for (const name of names) expect(features).toContain(name);
    for (const name of COACH_FEATURES) expect(features).toContain(name);
  });

  it("gives every feature a label and a one-line description in every language", () => {
    for (const feature of [...features, ...AUDIT_FEATURES]) {
      for (const [locale, dict] of Object.entries({ en, es, zh })) {
        const label = dict[`feature.${feature}` as keyof typeof en];
        expect(label, `${locale} label for ${feature}`).toBeTruthy();
        expect(label).not.toBe(`feature.${feature}`);
      }
    }
    for (const feature of features) {
      for (const [locale, dict] of Object.entries({ en, es, zh })) {
        const about = dict[`ai.${feature}.about` as keyof typeof en];
        expect(about, `${locale} description for ${feature}`).toBeTruthy();
        expect(about).not.toBe(`ai.${feature}.about`);
      }
    }
  });
});
