import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { TOOL_AREAS, TEACHER_AREAS, LEADER_AREAS, FAMILY_EDUCATION_TOOLS } from "@/components/ai/tools";
import { FEATURES, TOOL_FEATURE_NAMES } from "@/lib/ai/features";
import { listSystems } from "@/lib/domain/systems";
import { en } from "@/lib/i18n/dictionaries/en";
import { es } from "@/lib/i18n/dictionaries/es";
import { zh } from "@/lib/i18n/dictionaries/zh";
import type { StudioTool } from "@/components/ai/tools/types";

/**
 * Holds the tools together end to end, so that a feature cannot be
 * registered without a way to reach it, or shown with a label that does not
 * exist: every feature in the registry has one descriptor and one route, every
 * section a descriptor shows is a field the feature's schema declares, and
 * every label is defined in all three languages.
 */

type Schema = Record<string, unknown>;

const DICTIONARIES = { en, es, zh } as Record<string, Record<string, string>>;
const tools: StudioTool[] = [...Object.values(TOOL_AREAS).flatMap((area) => area.tools), ...FAMILY_EDUCATION_TOOLS];
const registered = TOOL_FEATURE_NAMES;
/** The registry by name. The keys are known at compile time; a descriptor names one as a string. */
const registry = FEATURES as Record<string, { schema: Schema } | undefined>;

function properties(schema: Schema): Record<string, Schema> {
  return (schema.properties ?? {}) as Record<string, Schema>;
}

describe("every tool is wired end to end", () => {
  it("has one descriptor for every registered feature, and none twice", () => {
    const described = tools.map((tool) => tool.feature);
    expect(new Set(described).size).toBe(described.length);
    expect([...described].sort()).toEqual([...registered].sort());
  });

  it.each(tools.map((tool) => [tool.id, tool] as const))("%s: is a feature of the registry", (_id, tool) => {
    expect(registry[tool.feature], `${tool.feature} is not in the feature registry`).toBeDefined();
  });

  it.each(tools.map((tool) => [tool.id, tool] as const))("%s: has a route at its endpoint", (_id, tool) => {
    const file = path.join("src", "app", tool.endpoint, "route.ts");
    expect(fs.existsSync(file), `${tool.endpoint} has no route file`).toBe(true);
    const source = fs.readFileSync(file, "utf8");
    expect(source).toContain("export const POST = aiRoute(");
    expect(source).toContain(`@/lib/services/ai`);
  });

  it.each(tools.map((tool) => [tool.id, tool] as const))("%s: shows sections the feature's schema declares", (_id, tool) => {
    const schema = registry[tool.feature]?.schema as Schema;
    const fields = properties(schema);
    expect(tool.sections.length).toBeGreaterThan(0);
    for (const section of tool.sections) {
      const field = fields[section.key];
      expect(field, `${tool.feature}.${section.key} is not in the schema`).toBeDefined();
      if (section.kind === "text") {
        // A paragraph: a string, or a single number or flag shown as one.
        expect(["string", "integer", "number", "boolean"]).toContain(field.type);
      } else if (section.kind === "list") {
        expect(field.type).toBe("array");
        expect((field.items as Schema).type).toBe("string");
      } else {
        expect(field.type).toBe("array");
        const item = (field.items as Schema) ?? {};
        const itemFields = properties(item);
        expect((section.fields ?? []).length, `${tool.feature}.${section.key} has no fields`).toBeGreaterThan(0);
        for (const part of section.fields ?? []) {
          expect(itemFields[part.key], `${tool.feature}.${section.key}.${part.key} is not in the schema`).toBeDefined();
        }
      }
    }
  });

  it.each(tools.map((tool) => [tool.id, tool] as const))("%s: names every label in all three languages", (_id, tool) => {
    const keys = [
      tool.titleKey,
      tool.introKey,
      tool.buttonKey,
      tool.noteKey,
      ...tool.inputs.flatMap((input) => [input.labelKey, input.hintKey, ...(input.options ?? []).map((option) => option.labelKey)]),
      ...tool.sections.flatMap((section) => [section.labelKey, ...(section.fields ?? []).map((field) => field.labelKey)]),
      ...(tool.facts ?? []).map((fact) => fact.labelKey),
    ].filter((key) => typeof key === "string") as string[];
    for (const [locale, dict] of Object.entries(DICTIONARIES)) {
      for (const key of keys) {
        expect(dict[key], `${locale} is missing ${key}`).toBeTruthy();
      }
    }
  });

  it("lets every school system reach every area it says it has content for", () => {
    // A system names its areas by the name used in the address. A page refuses
    // an area its system does not list, so a name that drifts apart here shows
    // a hub link that leads nowhere.
    for (const system of listSystems()) {
      for (const id of system.areas.teacher) {
        expect(TEACHER_AREAS, `${system.id}: ${id} is not on a teacher's hub`).toContain(id);
        expect(TOOL_AREAS[id as keyof typeof TOOL_AREAS], `${system.id}: ${id} has no tools`).toBeDefined();
      }
      for (const id of system.areas.leader) {
        expect(LEADER_AREAS, `${system.id}: ${id} is not on a leader's hub`).toContain(id);
        expect(TOOL_AREAS[id as keyof typeof TOOL_AREAS], `${system.id}: ${id} has no tools`).toBeDefined();
      }
      for (const id of system.areas.parent) {
        const page = path.join("src", "app", "(app)", "parent", id, "page.tsx");
        expect(fs.existsSync(page), `${system.id}: a parent has no page for ${id}`).toBe(true);
      }
    }
  });
});
