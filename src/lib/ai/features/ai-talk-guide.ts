import type { Locale } from "@/lib/types";
import { defineFeature } from "./define";
import { asCount, asString, hasKeys, isObject, str, strArray, strings } from "./shared";

/**
 * Talking about AI. Conversation starters for a parent, built from the
 * school's own approved-use statement and the tools the school has approved.
 * The family decides what is said at home.
 */

export interface AiTalkGuideInput {
  /** The school's approved-use statement. May be empty. */
  statement: string;
  /** The grades of this parent's children. No names. */
  grades: number[];
  /** The language the family reads. */
  locale: Locale;
  /** The tools the school has approved, by name and purpose. */
  tools: { name: string; purpose: string }[];
}

export interface AiTalkGuide {
  starters: { say: string; why: string }[];
  dos: string[];
  donts: string[];
  checkHomework: string[];
}

export function isAiTalkGuide(value: unknown): value is AiTalkGuide {
  return (
    isObject(value) &&
    hasKeys(value, ["starters", "dos", "donts", "checkHomework"]) &&
    Array.isArray(value.starters) &&
    value.starters.every(
      (starter) => isObject(starter) && hasKeys(starter, ["say", "why"]) && str(starter.say) && str(starter.why),
    ) &&
    strArray(value.dos) &&
    strArray(value.donts) &&
    strArray(value.checkHomework)
  );
}

interface GuideTemplates {
  statementSay: string;
  statementWhy: (statement: string | null) => string;
  noStatement: string;
  toolSay: (tool: string) => string;
  toolWhy: (tool: string, purpose: string | null) => string;
  noToolsSay: string;
  noToolsWhy: string;
  gradeSay: string;
  gradeWhy: (grades: string) => string;
  ownSay: string;
  ownWhy: string;
  wrongSay: string;
  wrongWhy: string;
  dos: (tools: string) => string[];
  donts: string[];
  checkHomework: string[];
}

const GUIDE: Record<Locale, GuideTemplates> = {
  en: {
    statementSay: "What does our school say about when AI may be used?",
    statementWhy: (statement) =>
      statement
        ? `The school's approved-use statement says: “${statement}”`
        : "The school has published an approved-use statement; read it together on the AI information page.",
    noStatement: "The school has not published an approved-use statement yet, so ask the teacher what is allowed.",
    toolSay: (tool) => `Have you used ${tool}? What did it do for you?`,
    toolWhy: (tool, purpose) =>
      purpose ? `The school has approved ${tool}: ${purpose}` : `The school has approved ${tool} for families.`,
    noToolsSay: "Which AI tools does our school allow?",
    noToolsWhy: "The school has not approved any tool for families yet, so ask the office before using one.",
    gradeSay: "What are you working on in class that AI could help with?",
    gradeWhy: (grades) =>
      `Your children are in grade ${grades}. The school's statement is the starting point; the class teacher can say what it means for their class.`,
    ownSay: "Which parts of your work should always be your own?",
    ownWhy: "A rule your child can say in their own words is easier to keep than one that is only on a page.",
    wrongSay: "What would you do if the AI got something wrong?",
    wrongWhy: "Checking an answer is the habit that matters, not the tool.",
    dos: (tools) => [
      "Ask what the tool did and what your child did.",
      "Ask to see the work before and after the tool was used.",
      tools ? `Ask which of the approved tools (${tools}) your child has used.` : "Ask which tools your child has used.",
      "Agree together when AI is not to be used.",
    ],
    donts: [
      "Do not treat an AI answer as a fact before it has been checked.",
      "Do not let work written by a tool be handed in as your child's own.",
      "Do not use a tool the school has not approved.",
    ],
    checkHomework: [
      "Ask your child to explain one answer in their own words.",
      "Look for work that is finished but cannot be explained.",
      "Ask which tool was used and what it wrote.",
    ],
  },
  es: {
    statementSay: "¿Qué dice nuestra escuela sobre cuándo se puede usar la IA?",
    statementWhy: (statement) =>
      statement
        ? `La declaración de uso aprobado de la escuela dice: “${statement}”`
        : "La escuela ha publicado una declaración de uso aprobado; léanla juntos en la página de información sobre IA.",
    noStatement: "La escuela todavía no ha publicado una declaración de uso aprobado, así que pregunte al maestro qué está permitido.",
    toolSay: (tool) => `¿Has usado ${tool}? ¿Qué hizo por ti?`,
    toolWhy: (tool, purpose) =>
      purpose ? `La escuela ha aprobado ${tool}: ${purpose}` : `La escuela ha aprobado ${tool} para las familias.`,
    noToolsSay: "¿Qué herramientas de IA permite nuestra escuela?",
    noToolsWhy: "La escuela todavía no ha aprobado ninguna herramienta para las familias; consulte en la oficina antes de usar una.",
    gradeSay: "¿Qué estás trabajando en clase en lo que la IA podría ayudarte?",
    gradeWhy: (grades) =>
      `Sus hijos están en ${grades}.º grado. La declaración de la escuela es el punto de partida; el maestro puede decir qué significa para su clase.`,
    ownSay: "¿Qué partes de tu trabajo deben ser siempre tuyas?",
    ownWhy: "Una regla que su hijo/a puede decir con sus propias palabras se cumple mejor que una que solo está escrita.",
    wrongSay: "¿Qué harías si la IA se equivocara?",
    wrongWhy: "Comprobar una respuesta es el hábito que importa, no la herramienta.",
    dos: (tools) => [
      "Pregunte qué hizo la herramienta y qué hizo su hijo/a.",
      "Pida ver el trabajo antes y después de usar la herramienta.",
      tools ? `Pregunte cuál de las herramientas aprobadas (${tools}) ha usado su hijo/a.` : "Pregunte qué herramientas ha usado su hijo/a.",
      "Acuerden juntos cuándo no se debe usar la IA.",
    ],
    donts: [
      "No tome una respuesta de la IA como un hecho sin comprobarla.",
      "No deje que un trabajo escrito por una herramienta se entregue como si fuera de su hijo/a.",
      "No use una herramienta que la escuela no haya aprobado.",
    ],
    checkHomework: [
      "Pídale a su hijo/a que le explique una respuesta con sus propias palabras.",
      "Fíjese en un trabajo terminado que no se puede explicar.",
      "Pregunte qué herramienta se usó y qué escribió.",
    ],
  },
  zh: {
    statementSay: "我们学校是怎么规定什么时候可以用 AI 的？",
    statementWhy: (statement) =>
      statement
        ? `学校的批准使用声明写道：“${statement}”`
        : "学校已发布批准使用声明，请在 AI 信息页和孩子一起阅读。",
    noStatement: "学校还没有发布批准使用声明，请向老师了解哪些做法是允许的。",
    toolSay: (tool) => `你用过${tool}吗？它帮你做了什么？`,
    toolWhy: (tool, purpose) => (purpose ? `学校已批准${tool}：${purpose}` : `学校已批准${tool}供家庭使用。`),
    noToolsSay: "我们学校允许使用哪些 AI 工具？",
    noToolsWhy: "学校还没有批准任何供家庭使用的工具，使用前请先咨询办公室。",
    gradeSay: "你现在学的哪些内容，AI 可以帮上忙？",
    gradeWhy: (grades) =>
      `您的孩子在上${grades}年级。学校的声明是起点，任课老师可以说明它对这个班意味着什么。`,
    ownSay: "你的作业里哪些部分必须是你自己做的？",
    ownWhy: "孩子能用自己的话说出来的规则，比只写在纸上的更容易遵守。",
    wrongSay: "如果 AI 答错了，你会怎么办？",
    wrongWhy: "重要的是核对答案的习惯，而不是工具本身。",
    dos: (tools) => [
      "问一问工具做了什么、孩子自己做了什么。",
      "请孩子给您看使用工具前后的作业。",
      tools ? `问一问孩子用过哪些已批准的工具（${tools}）。` : "问一问孩子用过哪些工具。",
      "一起约定哪些时候不能用 AI。",
    ],
    donts: [
      "不要在核对之前把 AI 的回答当成事实。",
      "不要把工具写的内容当作孩子自己的作业交上去。",
      "不要使用学校没有批准的工具。",
    ],
    checkHomework: [
      "请孩子用自己的话讲解一道题的答案。",
      "留意做完了却讲不清楚的作业。",
      "问一问用了什么工具、它写了什么。",
    ],
  },
};

function demo(p: AiTalkGuideInput): AiTalkGuide {
  const templates = GUIDE[p.locale] ?? GUIDE.en;
  const statement = asString(p.statement).trim();
  const grades = (Array.isArray(p.grades) ? p.grades : [])
    .map((grade) => asCount(grade))
    .filter((grade) => grade > 0);
  const tools = (Array.isArray(p.tools) ? p.tools : [])
    .filter(isObject)
    .map((tool) => ({ name: asString(tool.name).trim(), purpose: asString(tool.purpose).trim() }))
    .filter((tool) => tool.name !== "");
  // The school's own words are quoted only for a family reading English.
  const quote = p.locale === "en";

  const starters: { say: string; why: string }[] = [];
  if (statement) {
    starters.push({ say: templates.statementSay, why: templates.statementWhy(quote ? statement : null) });
  }
  for (const tool of tools.slice(0, 2)) {
    starters.push({
      say: templates.toolSay(tool.name),
      why: templates.toolWhy(tool.name, quote ? tool.purpose : null),
    });
  }
  if (tools.length === 0) {
    starters.push({ say: templates.noToolsSay, why: templates.noToolsWhy });
  }
  if (grades.length > 0) {
    starters.push({ say: templates.gradeSay, why: templates.gradeWhy(grades.join(", ")) });
  }
  starters.push({ say: templates.ownSay, why: templates.ownWhy });
  starters.push({ say: templates.wrongSay, why: templates.wrongWhy });

  const dos = templates.dos(tools.map((tool) => tool.name).join(", "));
  if (!statement) dos.unshift(templates.noStatement);

  return { starters, dos, donts: templates.donts, checkHomework: templates.checkHomework };
}

export const aiTalkGuide = defineFeature("ai_talk_guide", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["starters", "dos", "donts", "checkHomework"],
    properties: {
      starters: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["say", "why"],
          properties: { say: { type: "string" }, why: { type: "string" } },
        },
      },
      dos: strings,
      donts: strings,
      checkHomework: strings,
    },
  },
  instruction:
    "Write conversation starters for a parent or guardian to use at home with their child about AI, in the given language. Build them from the school's approved-use statement and the tools the school has approved: quote the school's own words where they are given, and invent no rule, no tool and no fact about the child. In dos and donts, say what helps and what to avoid, and in checkHomework how to look at homework without turning every evening into an investigation. Do not name a child, do not compare children, and do not suggest that a child has done something wrong.",
  validate: isAiTalkGuide,
  demo,
  sample: {
    statement:
      "BrightPath's AI study partner may be used only inside spaces a teacher has published. Teachers review every AI draft before it reaches students or families.",
    grades: [5, 7],
    locale: "en",
    tools: [
      {
        name: "Homework Hint Bot",
        purpose: "Gives students hints on practice questions inside a topic a teacher has set.",
      },
    ],
  },
});
