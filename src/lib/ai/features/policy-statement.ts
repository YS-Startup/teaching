import { defineFeature } from "./define";
import { asCount, asNumber, asString, hasKeys, isObject, str, strArray, strings, times } from "./shared";
import { toPlainLanguage } from "./tool-family-summary";

export interface PolicyStatementSettings {
  aiEnabled: boolean;
  tutorGrades: number[];
  sessionLimitMinutes: number;
  retentionDays: number;
  /** Whether the policy names someone a family can contact. The name itself is not sent. */
  hasSafeguardingContact: boolean;
}

export interface PolicyStatementInput {
  statement: string;
  policy: PolicyStatementSettings;
}

export interface PolicyStatementDraft {
  statement: string;
  changes: string[];
  /** What a family would still not know from the statement. */
  gaps: string[];
}

export function isPolicyStatementDraft(value: unknown): value is PolicyStatementDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["statement", "changes", "gaps"]) &&
    str(value.statement) &&
    strArray(value.changes) &&
    strArray(value.gaps)
  );
}

function settingsOf(value: unknown): PolicyStatementSettings {
  const row = isObject(value) ? value : {};
  return {
    aiEnabled: row.aiEnabled === true,
    tutorGrades: Array.isArray(row.tutorGrades)
      ? row.tutorGrades.map((grade) => Math.round(asNumber(grade, 0))).filter((grade) => grade > 0)
      : [],
    sessionLimitMinutes: asCount(row.sessionLimitMinutes),
    retentionDays: asCount(row.retentionDays),
    hasSafeguardingContact: row.hasSafeguardingContact === true,
  };
}

/** "a, b and c" */
function list(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function demo(p: PolicyStatementInput): PolicyStatementDraft {
  const original = asString(p.statement).trim();
  const policy = settingsOf(p.policy);
  const rewritten = toPlainLanguage(original);
  const text = original.toLowerCase();

  const grades =
    policy.tutorGrades.length > 0 ? `grades ${list(policy.tutorGrades.map((grade) => String(grade)))}` : "no grade listed";
  const gaps: string[] = [];

  if (!/\bgrades?\b/.test(text)) {
    gaps.push(`It does not say which grades may use the study partner. The policy lists ${grades}.`);
  }
  if (!/\b(minutes?|hours?|limit)\b/.test(text)) {
    gaps.push(
      policy.sessionLimitMinutes > 0
        ? `It does not say how long a session may last. The policy sets ${times(policy.sessionLimitMinutes, "minute")}.`
        : "It does not say how long a session may last.",
    );
  }
  if (!/\b(keep|kept|retain|retained|retention|days?|months?|years?)\b/.test(text)) {
    gaps.push(
      policy.retentionDays > 0
        ? `It does not say how long transcripts are kept. The policy keeps them for ${times(policy.retentionDays, "day")}.`
        : "It does not say how long transcripts are kept.",
    );
  }
  if (!/\b(teachers?|review|reviewed|reviews|approve|approved|check|checks)\b/.test(text)) {
    gaps.push("It does not say who checks what the AI writes before it reaches a student or a family.");
  }
  if (!/\b(contact|email|call|phone|ask|asks|question|questions)\b/.test(text)) {
    gaps.push(
      policy.hasSafeguardingContact
        ? "It does not say who a family should contact with a question. The policy names a safeguarding lead."
        : "It does not say who a family should contact with a question.",
    );
  }
  if (!policy.aiEnabled && !/\b(switched off|turned off|not use|may not be used)\b/.test(text)) {
    gaps.push("AI is switched off in the policy, and the statement does not say so.");
  }
  if (gaps.length === 0) {
    gaps.push("A family would still not know what the tool does in a specific lesson; the statement is about the policy, not the day.");
  }

  return {
    statement: rewritten.text,
    changes: [
      ...rewritten.changes,
      rewritten.changes.length === 0
        ? "Nothing needed changing; the wording was already plain."
        : "Kept every fact as written; nothing was added.",
    ],
    gaps,
  };
}

export const policyStatement = defineFeature("policy_statement", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["statement", "changes", "gaps"],
    properties: {
      statement: { type: "string" },
      changes: strings,
      gaps: strings,
    },
  },
  instruction:
    "Rewrite a school's approved-use statement about AI in plain language for families. Keep every fact the school wrote and add none: do not invent what a tool does, who may use it or what is recorded. Use short sentences and everyday words. Then list what you changed and what a family would still not know from the statement, using the policy settings given.",
  validate: isPolicyStatementDraft,
  demo,
  sample: {
    statement:
      "BrightPath's AI study partner may be used only inside spaces a teacher has published. Teachers review every AI draft before it reaches students or families.",
    policy: {
      aiEnabled: true,
      tutorGrades: [4, 5, 6, 7],
      sessionLimitMinutes: 20,
      retentionDays: 365,
      hasSafeguardingContact: true,
    },
  },
});
