import { describe, expect, it } from "vitest";
import { checkDraft } from "@/lib/ai/agents/checks";
import { AGENT_IDS, AGENTS, agentSpec, agentsFor, MAX_TOOL_STEPS, toolStep } from "@/lib/ai/agents/registry";
import { AUDIT_FEATURES, FEATURE_DIRECTORY } from "@/lib/ai/directory";
import { FEATURES, type FeatureToolName } from "@/lib/ai/features";
import { TOOL_DESCRIPTORS } from "@/components/ai/tools";
import { en } from "@/lib/i18n/dictionaries/en";
import { es } from "@/lib/i18n/dictionaries/es";
import { zh } from "@/lib/i18n/dictionaries/zh";

/**
 * What must hold for every agent: it is for one role, it calls only tools
 * that exist and can be shown, a step builds only on steps that came before
 * it, and every word it needs is in all three languages.
 */

const DICTIONARIES = { en, es, zh } as Record<string, Record<string, string>>;
const registry = FEATURES as Record<string, { demo: (input: unknown) => unknown; sample: unknown } | undefined>;
const specs = AGENT_IDS.map((id) => AGENTS[id]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

describe("the agents", () => {
  it("are ten: five for a teacher, four for a school leader, one for a parent, and none for a student", () => {
    expect(AGENT_IDS).toHaveLength(10);
    expect(new Set(AGENT_IDS).size).toBe(10);
    expect(agentsFor("teacher").map((agent) => agent.id)).toEqual([
      "lesson_prep",
      "assignment_review",
      "exam_prep",
      "family_outreach",
      "student_support",
    ]);
    expect(agentsFor("leader").map((agent) => agent.id)).toEqual([
      "compliance_pack",
      "ai_governance",
      "safety_readiness",
      "equity_report",
    ]);
    expect(agentsFor("parent").map((agent) => agent.id)).toEqual(["family_support"]);
    expect(agentsFor("student")).toEqual([]);
  });

  it("knows only the agents that are registered", () => {
    for (const id of AGENT_IDS) expect(agentSpec(id)?.id).toBe(id);
    for (const name of ["nope", "toString", "constructor", "__proto__", "", null, 7]) {
      expect(agentSpec(name)).toBeUndefined();
    }
  });

  it.each(specs.map((spec) => [spec.id, spec] as const))("%s: calls tools that exist and can be shown", (_id, spec) => {
    expect(spec.tools.length).toBeGreaterThan(1);
    // A run may take a correction for a step, so the tools leave room under the budget.
    expect(spec.tools.length).toBeLessThanOrEqual(MAX_TOOL_STEPS - 2);
    for (const entry of spec.tools) {
      expect(registry[entry.tool], `${entry.tool} is not in the feature registry`).toBeDefined();
      // The class update has no studio description; the agent's page shows its three languages itself.
      if (entry.tool !== "class_update") {
        expect(TOOL_DESCRIPTORS[entry.tool], `${entry.tool} has no studio description`).toBeDefined();
      }
    }
  });

  it.each(specs.map((spec) => [spec.id, spec] as const))("%s: a step builds only on steps that come before it", (_id, spec) => {
    const seen = new Set<string>();
    for (const entry of spec.tools) {
      for (const earlier of entry.carry) {
        expect(seen.has(earlier), `${entry.tool} carries ${earlier}, which is not an earlier step`).toBe(true);
      }
      seen.add(entry.tool);
    }
    expect(new Set(spec.tools.map((entry) => entry.tool)).size).toBe(spec.tools.length);
  });

  it.each(specs.map((spec) => [spec.id, spec] as const))("%s: has its words in all three languages", (id, spec) => {
    const keys = [
      `agents.${id}.title`,
      `agents.${id}.intro`,
      `agents.${id}.reads`,
      `agents.${id}.proposes`,
      `feature.agent_${id}`,
      `ai.agent_${id}.about`,
      ...spec.tools.flatMap((entry) => [`feature.${entry.tool}`, `ai.${entry.tool}.about`]),
      ...spec.proposes.flatMap((kind) => [`agents.action.${kind}`, `agents.action.${kind}.about`]),
    ];
    for (const [locale, dict] of Object.entries(DICTIONARIES)) {
      for (const key of keys) {
        expect(dict[key], `${locale} is missing ${key}`).toBeTruthy();
        expect(dict[key], `${locale} has the key, not the words, for ${key}`).not.toBe(key);
      }
    }
  });

  it("says what each of the three proposed actions is, in all three languages", () => {
    const kinds = new Set(specs.flatMap((spec) => [...spec.proposes]));
    expect([...kinds].sort()).toEqual(["create_form_draft", "save_support_plan", "send_class_update"]);
    for (const kind of kinds) {
      for (const [locale, dict] of Object.entries(DICTIONARIES)) {
        expect(dict[`agents.action.${kind}`], `${locale} is missing the title of ${kind}`).toBeTruthy();
        expect(dict[`agents.action.${kind}.about`], `${locale} is missing the note of ${kind}`).toBeTruthy();
      }
    }
  });

  it("has a message for every check a tool of an agent can fail", () => {
    const ids = new Set<string>();
    for (const spec of specs) {
      for (const entry of spec.tools) {
        const feature = registry[entry.tool];
        if (!feature) continue;
        for (const check of checkDraft(entry.tool, feature.demo(feature.sample), undefined)) ids.add(check.id);
      }
    }
    // The checks that need a figure the service works out are named here as well.
    for (const id of ["lesson_minutes", "paper_minutes", "names_removed", "draft_note"]) ids.add(id);
    expect(ids.size).toBeGreaterThanOrEqual(7);
    for (const id of ids) {
      for (const [locale, dict] of Object.entries(DICTIONARIES)) {
        expect(dict[`agents.check.${id}`], `${locale} is missing agents.check.${id}`).toBeTruthy();
      }
    }
  });

  it("takes a step only from the agent's own tools", () => {
    for (const spec of specs) {
      expect(toolStep(spec, spec.tools[0].tool)?.tool).toBe(spec.tools[0].tool);
      expect(toolStep(spec, "lesson_plan")).toBeUndefined();
      expect(toolStep(spec, "toString")).toBeUndefined();
    }
  });

  it("has an offline answer for every tool that passes the checks that need no figure", () => {
    for (const spec of specs) {
      for (const entry of spec.tools) {
        const feature = registry[entry.tool] as { demo: (input: unknown) => unknown; sample: unknown };
        const answer = feature.demo(feature.sample);
        const failed = checkDraft(entry.tool, answer, undefined).filter((check) => !check.ok);
        expect(failed, `${entry.tool}: ${failed.map((check) => check.id).join(", ")}`).toEqual([]);
      }
    }
  });

  it("finds the offline lesson and exam plans add up", () => {
    const lesson = registry.lesson_design as { demo: (input: unknown) => unknown; sample: { periodMinutes: number } };
    const plan = lesson.demo(lesson.sample) as { steps: { minutes: number }[] };
    const minutes = plan.steps.reduce((sum, step) => sum + step.minutes, 0);
    expect(checkDraft("lesson_design", plan, { periodMinutes: lesson.sample.periodMinutes, stepMinutes: minutes })).toEqual([
      { id: "draft_note", ok: true, repairable: false },
      { id: "lesson_minutes", ok: true, repairable: false },
    ]);

    const paper = registry.exam_paper_plan as { demo: (input: unknown) => unknown; sample: { examMinutes: number } };
    const draft = paper.demo(paper.sample) as { sections: { count: number; pointsEach: number; minutes: number }[] };
    expect(checkDraft("exam_paper_plan", draft, { examMinutes: paper.sample.examMinutes }).every((check) => check.ok)).toBe(true);
    const blueprint = registry.exam_blueprint as { demo: (input: unknown) => unknown; sample: unknown };
    const table = blueprint.demo(blueprint.sample) as { rows: { points: number }[] };
    expect(isRecord(table)).toBe(true);
    expect(checkDraft("exam_blueprint", table, undefined).every((check) => check.ok)).toBe(true);
  });

  it("lists an agent in the feature catalogue, not as an audit feature of its own", () => {
    for (const id of AGENT_IDS) {
      expect(FEATURE_DIRECTORY.some((entry) => entry.feature === `agent_${id}`)).toBe(true);
      expect(AUDIT_FEATURES).not.toContain(`agent_${id}`);
    }
    // An agent's audit rows are its start, its tools, its finish and its actions.
    for (const feature of ["agent_start", "agent_finish", "agent_action"]) expect(AUDIT_FEATURES).toContain(feature);
  });

  it("names tools of the registry by their feature name", () => {
    for (const spec of specs) {
      for (const entry of spec.tools) {
        expect(Object.hasOwn(FEATURES, entry.tool), `${entry.tool} is not a feature`).toBe(true);
        expect((entry.tool as FeatureToolName) in FEATURES).toBe(true);
      }
    }
  });
});
