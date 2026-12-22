import type { ChinaTool } from "./types";

const notes = { name: "notes", labelKey: "china.input.notes", kind: "textarea", maxLength: 1000, rows: 2, hintKey: "china.studio.notesHint" } as const;

const scenarios = ["火灾", "地震", "食物中毒", "踩踏", "极端天气", "传染病疫情", "校园伤害事件", "其他"] as const;

/** The safety and health tools. */
export const WELLBEING_TOOLS: ChinaTool[] = [
  {
    id: "emergency-plan",
    feature: "cn_emergency_plan",
    titleKey: "ai.cn_emergency_plan.title",
    introKey: "ai.cn_emergency_plan.intro",
    buttonKey: "ai.cn_emergency_plan.button",
    noteKey: "ai.cn_emergency_plan.note",
    endpoint: "/api/leader/ai/cn/emergency-plan",
    inputs: [
      {
        name: "scenario",
        labelKey: "china.input.scenario",
        kind: "select",
        required: true,
        options: scenarios.map((value) => ({ value, labelKey: `ai.cn_emergency_plan.input.scenario.${value}` as const })),
      },
      notes,
    ],
    sections: [
      { key: "title", labelKey: "china.input.title", kind: "text" },
      {
        key: "response",
        labelKey: "ai.cn_emergency_plan.response",
        kind: "records",
        fields: [
          { key: "step", labelKey: "ai.cn_emergency_plan.response" },
          { key: "owner", labelKey: "ai.cn_emergency_plan.owner" },
          { key: "deadline", labelKey: "ai.cn_emergency_plan.deadline" },
          { key: "action", labelKey: "ai.cn_emergency_plan.action" },
        ],
      },
      { key: "evacuation", labelKey: "ai.cn_emergency_plan.evacuation", kind: "list" },
      { key: "reporting", labelKey: "ai.cn_emergency_plan.reporting", kind: "list" },
      { key: "drill", labelKey: "ai.cn_emergency_plan.drill", kind: "list" },
      { key: "contacts", labelKey: "ai.cn_emergency_plan.contacts", kind: "list" },
      { key: "checkNote", labelKey: "ai.cn_emergency_plan.checkNote", kind: "text" },
    ],
  },
  {
    id: "food-safety",
    feature: "cn_food_safety",
    titleKey: "ai.cn_food_safety.title",
    introKey: "ai.cn_food_safety.intro",
    buttonKey: "ai.cn_food_safety.button",
    noteKey: "ai.cn_food_safety.note",
    endpoint: "/api/leader/ai/cn/food-safety",
    inputs: [
      {
        name: "menu",
        labelKey: "china.input.menu",
        kind: "textarea",
        required: true,
        maxLength: 6000,
        rows: 6,
        hintKey: "ai.cn_food_safety.menuHint",
      },
    ],
    sections: [
      { key: "title", labelKey: "china.input.title", kind: "text" },
      { key: "opinion", labelKey: "ai.cn_food_safety.opinion", kind: "text" },
      { key: "nutrition", labelKey: "ai.cn_food_safety.nutrition", kind: "list" },
      { key: "safety", labelKey: "ai.cn_food_safety.safety", kind: "list" },
      { key: "improvements", labelKey: "ai.cn_food_safety.improvements", kind: "list" },
      { key: "checkNote", labelKey: "ai.cn_food_safety.checkNote", kind: "text" },
    ],
  },
  {
    id: "disease-control",
    feature: "cn_disease_control",
    titleKey: "ai.cn_disease_control.title",
    introKey: "ai.cn_disease_control.intro",
    buttonKey: "ai.cn_disease_control.button",
    noteKey: "ai.cn_disease_control.note",
    endpoint: "/api/leader/ai/cn/disease-control",
    inputs: [{ name: "scenario", labelKey: "china.input.scenario", kind: "text", required: true, maxLength: 200 }, notes],
    sections: [
      { key: "title", labelKey: "china.input.title", kind: "text" },
      {
        key: "measures",
        labelKey: "ai.cn_disease_control.measures",
        kind: "records",
        fields: [
          { key: "stage", labelKey: "ai.cn_disease_control.measures" },
          { key: "measure", labelKey: "ai.cn_disease_control.measure" },
          { key: "basis", labelKey: "ai.cn_disease_control.basis" },
        ],
      },
      { key: "morningCheck", labelKey: "ai.cn_disease_control.morningCheck", kind: "list" },
      { key: "disinfection", labelKey: "ai.cn_disease_control.disinfection", kind: "list" },
      { key: "reporting", labelKey: "ai.cn_disease_control.reporting", kind: "list" },
      { key: "family", labelKey: "ai.cn_disease_control.family", kind: "list" },
      { key: "checkNote", labelKey: "ai.cn_disease_control.checkNote", kind: "text" },
    ],
  },
  {
    id: "psych-crisis-plan",
    feature: "cn_psych_crisis_plan",
    titleKey: "ai.cn_psych_crisis_plan.title",
    introKey: "ai.cn_psych_crisis_plan.intro",
    buttonKey: "ai.cn_psych_crisis_plan.button",
    noteKey: "ai.cn_psych_crisis_plan.note",
    endpoint: "/api/leader/ai/cn/psych-crisis-plan",
    inputs: [notes],
    sections: [
      { key: "title", labelKey: "china.input.title", kind: "text" },
      { key: "signs", labelKey: "ai.cn_psych_crisis_plan.signs", kind: "list" },
      {
        key: "response",
        labelKey: "ai.cn_psych_crisis_plan.response",
        kind: "records",
        fields: [
          { key: "step", labelKey: "ai.cn_psych_crisis_plan.response" },
          { key: "owner", labelKey: "ai.cn_psych_crisis_plan.owner" },
          { key: "deadline", labelKey: "ai.cn_psych_crisis_plan.deadline" },
        ],
      },
      { key: "referral", labelKey: "ai.cn_psych_crisis_plan.referral", kind: "list" },
      { key: "records", labelKey: "ai.cn_psych_crisis_plan.records", kind: "list" },
      { key: "training", labelKey: "ai.cn_psych_crisis_plan.training", kind: "list" },
      { key: "checkNote", labelKey: "ai.cn_psych_crisis_plan.checkNote", kind: "text" },
    ],
    facts: [
      { key: "alertTotal", labelKey: "ai.cn_psych_crisis_plan.fact.alertTotal" },
      { key: "alertHigh", labelKey: "ai.cn_psych_crisis_plan.fact.alertHigh" },
      { key: "alertUnresolved", labelKey: "ai.cn_psych_crisis_plan.fact.alertUnresolved" },
    ],
  },
];
