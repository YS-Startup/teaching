import type { StudioTool } from "./types";

const notes = { name: "notes", labelKey: "tools.input.notes", kind: "textarea", maxLength: 1000, rows: 2, hintKey: "tools.studio.notesHint" } as const;

const scenarios = ["火灾", "地震", "食物中毒", "踩踏", "极端天气", "传染病疫情", "校园伤害事件", "其他"] as const;

/** The safety and health tools. */
export const WELLBEING_TOOLS: StudioTool[] = [
  {
    id: "emergency-plan",
    feature: "emergency_plan",
    titleKey: "ai.emergency_plan.title",
    introKey: "ai.emergency_plan.intro",
    buttonKey: "ai.emergency_plan.button",
    noteKey: "ai.emergency_plan.note",
    endpoint: "/api/leader/ai/emergency-plan",
    inputs: [
      {
        name: "scenario",
        labelKey: "tools.input.scenario",
        kind: "select",
        required: true,
        options: scenarios.map((value) => ({ value, labelKey: `ai.emergency_plan.input.scenario.${value}` as const })),
      },
      notes,
    ],
    sections: [
      { key: "title", labelKey: "tools.input.title", kind: "text" },
      {
        key: "response",
        labelKey: "ai.emergency_plan.response",
        kind: "records",
        fields: [
          { key: "step", labelKey: "ai.emergency_plan.response" },
          { key: "owner", labelKey: "ai.emergency_plan.owner" },
          { key: "deadline", labelKey: "ai.emergency_plan.deadline" },
          { key: "action", labelKey: "ai.emergency_plan.action" },
        ],
      },
      { key: "evacuation", labelKey: "ai.emergency_plan.evacuation", kind: "list" },
      { key: "reporting", labelKey: "ai.emergency_plan.reporting", kind: "list" },
      { key: "drill", labelKey: "ai.emergency_plan.drill", kind: "list" },
      { key: "contacts", labelKey: "ai.emergency_plan.contacts", kind: "list" },
      { key: "checkNote", labelKey: "ai.emergency_plan.checkNote", kind: "text" },
    ],
  },
  {
    id: "food-safety",
    feature: "food_safety",
    titleKey: "ai.food_safety.title",
    introKey: "ai.food_safety.intro",
    buttonKey: "ai.food_safety.button",
    noteKey: "ai.food_safety.note",
    endpoint: "/api/leader/ai/food-safety",
    inputs: [
      {
        name: "menu",
        labelKey: "tools.input.menu",
        kind: "textarea",
        required: true,
        maxLength: 6000,
        rows: 6,
        hintKey: "ai.food_safety.menuHint",
      },
    ],
    sections: [
      { key: "title", labelKey: "tools.input.title", kind: "text" },
      { key: "opinion", labelKey: "ai.food_safety.opinion", kind: "text" },
      { key: "nutrition", labelKey: "ai.food_safety.nutrition", kind: "list" },
      { key: "safety", labelKey: "ai.food_safety.safety", kind: "list" },
      { key: "improvements", labelKey: "ai.food_safety.improvements", kind: "list" },
      { key: "checkNote", labelKey: "ai.food_safety.checkNote", kind: "text" },
    ],
  },
  {
    id: "disease-control",
    feature: "disease_control",
    titleKey: "ai.disease_control.title",
    introKey: "ai.disease_control.intro",
    buttonKey: "ai.disease_control.button",
    noteKey: "ai.disease_control.note",
    endpoint: "/api/leader/ai/disease-control",
    inputs: [{ name: "scenario", labelKey: "tools.input.scenario", kind: "text", required: true, maxLength: 200 }, notes],
    sections: [
      { key: "title", labelKey: "tools.input.title", kind: "text" },
      {
        key: "measures",
        labelKey: "ai.disease_control.measures",
        kind: "records",
        fields: [
          { key: "stage", labelKey: "ai.disease_control.measures" },
          { key: "measure", labelKey: "ai.disease_control.measure" },
          { key: "basis", labelKey: "ai.disease_control.basis" },
        ],
      },
      { key: "morningCheck", labelKey: "ai.disease_control.morningCheck", kind: "list" },
      { key: "disinfection", labelKey: "ai.disease_control.disinfection", kind: "list" },
      { key: "reporting", labelKey: "ai.disease_control.reporting", kind: "list" },
      { key: "family", labelKey: "ai.disease_control.family", kind: "list" },
      { key: "checkNote", labelKey: "ai.disease_control.checkNote", kind: "text" },
    ],
  },
  {
    id: "psych-crisis-plan",
    feature: "psych_crisis_plan",
    titleKey: "ai.psych_crisis_plan.title",
    introKey: "ai.psych_crisis_plan.intro",
    buttonKey: "ai.psych_crisis_plan.button",
    noteKey: "ai.psych_crisis_plan.note",
    endpoint: "/api/leader/ai/psych-crisis-plan",
    inputs: [notes],
    sections: [
      { key: "title", labelKey: "tools.input.title", kind: "text" },
      { key: "signs", labelKey: "ai.psych_crisis_plan.signs", kind: "list" },
      {
        key: "response",
        labelKey: "ai.psych_crisis_plan.response",
        kind: "records",
        fields: [
          { key: "step", labelKey: "ai.psych_crisis_plan.response" },
          { key: "owner", labelKey: "ai.psych_crisis_plan.owner" },
          { key: "deadline", labelKey: "ai.psych_crisis_plan.deadline" },
        ],
      },
      { key: "referral", labelKey: "ai.psych_crisis_plan.referral", kind: "list" },
      { key: "records", labelKey: "ai.psych_crisis_plan.records", kind: "list" },
      { key: "training", labelKey: "ai.psych_crisis_plan.training", kind: "list" },
      { key: "checkNote", labelKey: "ai.psych_crisis_plan.checkNote", kind: "text" },
    ],
    facts: [
      { key: "alertTotal", labelKey: "ai.psych_crisis_plan.fact.alertTotal" },
      { key: "alertHigh", labelKey: "ai.psych_crisis_plan.fact.alertHigh" },
      { key: "alertUnresolved", labelKey: "ai.psych_crisis_plan.fact.alertUnresolved" },
    ],
  },
];
