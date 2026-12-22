import type { Locale } from "@/lib/types";
import { defineFeature } from "./define";
import { asString, asStringArray, hasKeys, isObject, str, strArray, times } from "./shared";

/**
 * Form responses summary. The free-text answers a form collected, grouped
 * into themes with counts and short examples, and what to follow up. No name
 * of a student, a parent or a signature is ever part of the input.
 */

export interface CheckboxCount {
  label: string;
  /** Families that ticked the box. */
  ticked: number;
  /** Families that answered the question, ticked or not. */
  answered: number;
}

export interface FormSummaryInput {
  title: string;
  description: string;
  /** The form's field labels, in order. */
  fields: string[];
  /** The free-text answers, personal details removed, at most 200 of at most 300 characters. */
  answers: string[];
  /** Tick-box answers, counted by the service. */
  checkboxCounts: CheckboxCount[];
}

export interface FormSummaryTheme {
  theme: string;
  count: number;
  /** One or two short answers from the theme, as they were written. */
  examples: string[];
}

export interface FormSummary {
  overview: string;
  themes: FormSummaryTheme[];
  followUp: string[];
  teacherNote: string;
}

function isTheme(value: unknown): value is FormSummaryTheme {
  return (
    isObject(value) &&
    hasKeys(value, ["theme", "count", "examples"]) &&
    str(value.theme) &&
    typeof value.count === "number" &&
    Number.isFinite(value.count) &&
    strArray(value.examples)
  );
}

export function isFormSummary(value: unknown): value is FormSummary {
  return (
    isObject(value) &&
    hasKeys(value, ["overview", "themes", "followUp", "teacherNote"]) &&
    str(value.overview) &&
    Array.isArray(value.themes) &&
    value.themes.every(isTheme) &&
    strArray(value.followUp) &&
    str(value.teacherNote)
  );
}

interface ThemeBank {
  id: string;
  match: RegExp;
  /** Whether a person has to read these answers and decide what to do. */
  followUp: boolean;
  names: Record<Locale, string>;
}

/** The first theme whose words appear in an answer takes it. Order matters. */
const THEMES: ThemeBank[] = [
  {
    id: "empty",
    match: /^(?:none|n\/a|na|no|nothing|nil|ninguno|nada|无|没有|-|\.+)?$/i,
    followUp: false,
    names: { en: "Nothing to add", es: "Sin nada que añadir", zh: "无补充内容" },
  },
  {
    id: "health",
    match:
      /allerg|diet|medic|asthma|epipen|inhaler|gluten|nut|food|health|doctor|alerg|asma|comida|salud|过敏|饮食|药物|哮喘|食物|健康|医生/i,
    followUp: true,
    names: { en: "Health, allergies and diet", es: "Salud, alergias y alimentación", zh: "健康、过敏与饮食" },
  },
  {
    id: "permission",
    match: /permission|consent|may |allowed|agree|approve|sign|permiso|autoriz|consentimiento|acuerdo|许可|同意|批准/i,
    followUp: false,
    names: { en: "Permission and consent", es: "Permiso y consentimiento", zh: "许可与同意" },
  },
  {
    id: "contact",
    match:
      /phone|number|call|contact|emergency|reach|tel[eé]fono|n[uú]mero|llam|contacto|emergencia|电话|号码|联系|紧急/i,
    followUp: false,
    names: { en: "Contact and emergency details", es: "Datos de contacto y emergencia", zh: "联系方式与紧急情况" },
  },
  {
    id: "transport",
    match:
      /bus|transport|pick ?up|drop ?off|collect|late|early|arriv|leave|traffic|autob[uú]s|transporte|recog|tarde|temprano|llegar|salir|tr[aá]fico|校车|交通|接送|迟到|早到|到达|离开/i,
    followUp: true,
    names: { en: "Transport and timing", es: "Transporte y horarios", zh: "交通与时间" },
  },
  {
    id: "money",
    match:
      /cost|pay|fee|money|price|\$|refund|free|costo|pagar|tarifa|dinero|precio|reembolso|gratis|费用|付款|钱|价格|免费|退款/i,
    followUp: true,
    names: { en: "Cost and payment", es: "Costos y pagos", zh: "费用与付款" },
  },
  {
    id: "concerns",
    match:
      /concern|worried|problem|issue|unhappy|complain|not happy|unfair|upset|preocup|inquiet|problema|queja|infeliz|injusto|molest|担心|问题|投诉|不满|不公平/i,
    followUp: true,
    names: { en: "Concerns", es: "Inquietudes", zh: "顾虑" },
  },
  {
    id: "questions",
    match:
      /\?|question|when|where|what|how|why|pregunta|cu[aá]ndo|d[oó]nde|qu[eé]|c[oó]mo|por qu[eé]|问|什么时候|哪里|什么|怎么|为什么/i,
    followUp: true,
    names: { en: "Questions about the form", es: "Preguntas sobre el formulario", zh: "关于表单的问题" },
  },
  {
    id: "thanks",
    match:
      /thank|great|lovely|happy|pleased|love|appreciat|wonderful|gracias|excelente|encant|feliz|contento|aprecio|maravill|谢谢|感谢|太好了|喜欢|满意/i,
    followUp: false,
    names: { en: "Thanks and positive comments", es: "Agradecimientos y comentarios positivos", zh: "感谢与正面反馈" },
  },
];

const OTHER: Record<Locale, string> = { en: "Other answers", es: "Otras respuestas", zh: "其他回答" };

interface SummaryTemplates {
  overview: (answers: number, themes: number, largest: FormSummaryTheme | null) => string;
  followUp: (count: number, theme: string) => string;
  nothingToFollowUp: string;
  note: string;
}

const TEMPLATES: Record<Locale, SummaryTemplates> = {
  en: {
    overview: (answers, themes, largest) =>
      `${times(answers, "written answer")} ${answers === 1 ? "was" : "were"} grouped into ${times(themes, "theme")}.${
        largest ? ` The largest theme is "${largest.theme}" (${largest.count}).` : ""
      }`,
    followUp: (count, theme) => `Read the ${times(count, "answer")} under "${theme}" and decide who to contact.`,
    nothingToFollowUp: "Nothing in these answers needs following up.",
    note: "The offline provider groups answers by the words in them, so a theme can hold an answer that reads differently. Read the answers before you act. No name was sent with them.",
  },
  es: {
    overview: (answers, themes, largest) =>
      `${answers === 1 ? "Se agrupó" : "Se agruparon"} ${answers === 1 ? "una respuesta escrita" : `${answers} respuestas escritas`} en ${themes === 1 ? "un tema" : `${themes} temas`}.${
        largest ? ` El tema más amplio es "${largest.theme}" (${largest.count}).` : ""
      }`,
    followUp: (count, theme) =>
      `Lea ${count === 1 ? "la respuesta" : `las ${count} respuestas`} de "${theme}" y decida a quién contactar.`,
    nothingToFollowUp: "Ninguna de estas respuestas requiere seguimiento.",
    note: "El proveedor sin conexión agrupa las respuestas por las palabras que contienen, por lo que un tema puede incluir una respuesta que se lee de otra manera. Lea las respuestas antes de actuar. No se envió ningún nombre con ellas.",
  },
  zh: {
    overview: (answers, themes, largest) =>
      `已将 ${answers} 条书面回答归入 ${themes} 个主题。${largest ? `最大的主题是“${largest.theme}”（${largest.count} 条）。` : ""}`,
    followUp: (count, theme) => `请阅读“${theme}”下的 ${count} 条回答，并决定与谁联系。`,
    nothingToFollowUp: "这些回答中没有需要跟进的内容。",
    note: "离线服务按回答中的词语分组，因此同一主题下可能有读起来并不相同的回答。采取行动前请先阅读原回答。回答中未附带任何姓名。",
  },
};

/** The language of the form's own words: the answers may be in any language. */
function languageOf(text: string): Locale {
  if (/[㐀-鿿]/.test(text)) return "zh";
  if (/[áéíóúüñ¿¡]/i.test(text)) return "es";
  return "en";
}

function shortExample(answer: string): string {
  const clean = answer.replace(/\s+/g, " ").trim();
  return clean.length <= 120 ? clean : `${clean.slice(0, 119).trimEnd()}…`;
}

function demo(payload: FormSummaryInput): FormSummary {
  // The provider is handed an untyped payload: nothing here may throw.
  const p = payload ?? ({} as FormSummaryInput);
  const language = languageOf(
    [asString(p.title), asString(p.description), ...asStringArray(p.fields)].join(" "),
  );
  const templates = TEMPLATES[language];
  const answers = asStringArray(p.answers)
    .map((answer) => answer.trim())
    .filter(Boolean);

  const grouped = new Map<string, string[]>();
  const names = new Map<string, string>();
  for (const answer of answers) {
    const bank = THEMES.find((entry) => entry.match.test(answer));
    const id = bank ? bank.id : "other";
    names.set(id, bank ? bank.names[language] : OTHER[language]);
    grouped.set(id, [...(grouped.get(id) ?? []), answer]);
  }

  const themes: FormSummaryTheme[] = [...grouped.entries()].map(([id, list]) => ({
    theme: names.get(id) ?? OTHER[language],
    count: list.length,
    examples: list.slice(0, 2).map(shortExample),
  }));
  themes.sort((a, b) => b.count - a.count || a.theme.localeCompare(b.theme));

  const followUp: string[] = [];
  for (const entry of THEMES) {
    if (!entry.followUp) continue;
    const count = grouped.get(entry.id)?.length ?? 0;
    if (count > 0) followUp.push(templates.followUp(count, entry.names[language]));
  }
  const other = grouped.get("other")?.length ?? 0;
  if (other > 0) followUp.push(templates.followUp(other, OTHER[language]));
  if (followUp.length === 0) followUp.push(templates.nothingToFollowUp);

  const largest = themes.length > 0 ? themes[0] : null;
  return {
    overview: templates.overview(answers.length, themes.length, largest),
    themes,
    followUp,
    teacherNote: templates.note,
  };
}

export const formSummary = defineFeature("form_summary", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["overview", "themes", "followUp", "teacherNote"],
    properties: {
      overview: { type: "string" },
      themes: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["theme", "count", "examples"],
          properties: {
            theme: { type: "string" },
            count: { type: "number" },
            examples: { type: "array", items: { type: "string" } },
          },
        },
      },
      followUp: { type: "array", items: { type: "string" } },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Summarise the written answers a school form collected, in the language of the form's title and labels. Group the answers into a few themes that name what families actually wrote, with the number of answers in each and one or two short examples quoted as they were written. Do not name or guess at any student, parent or family, do not add a cause the answers do not state, and do not judge an answer. In followUp, list what a member of staff should read and act on. In teacherNote, say what the person should check before acting.",
  validate: isFormSummary,
  demo,
  sample: {
    title: "Field trip to the science museum",
    description: "Classes visit the science museum next month.",
    fields: ["Emergency phone number", "I give permission for my child to take part in this trip."],
    answers: ["[phone number]", "She is allergic to peanuts.", "Thank you for organising this."],
    checkboxCounts: [{ label: "I give permission for my child to take part in this trip.", ticked: 1, answered: 1 }],
  },
});
