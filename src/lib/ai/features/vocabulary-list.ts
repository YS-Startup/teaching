import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str } from "./shared";

export interface VocabularyListInput {
  topic: string;
  subject: string;
  gradeLevel: number;
  /** May be empty. */
  notes: string;
}

export type TranslationLocale = "es" | "zh";

export interface TermTranslation {
  locale: TranslationLocale;
  term: string;
}

export interface VocabularyTerm {
  term: string;
  meaning: string;
  example: string;
  translations: TermTranslation[];
}

export interface VocabularyList {
  title: string;
  terms: VocabularyTerm[];
  teacherNote: string;
}

function isTranslation(value: unknown): value is TermTranslation {
  return (
    isObject(value) &&
    hasKeys(value, ["locale", "term"]) &&
    (value.locale === "es" || value.locale === "zh") &&
    str(value.term)
  );
}

export function isVocabularyList(value: unknown): value is VocabularyList {
  return (
    isObject(value) &&
    hasKeys(value, ["title", "terms", "teacherNote"]) &&
    str(value.title) &&
    Array.isArray(value.terms) &&
    value.terms.every(
      (term) =>
        isObject(term) &&
        hasKeys(term, ["term", "meaning", "example", "translations"]) &&
        str(term.term) &&
        str(term.meaning) &&
        str(term.example) &&
        Array.isArray(term.translations) &&
        term.translations.every(isTranslation),
    ) &&
    str(value.teacherNote)
  );
}

interface BankTerm {
  term: string;
  meaning: string;
  example: string;
  es: string;
  zh: string;
}

const FRACTIONS: BankTerm[] = [
  {
    term: "fraction",
    meaning: "a number that says how many parts of a whole you have",
    example: "Three quarters is a fraction.",
    es: "fracción",
    zh: "分数",
  },
  {
    term: "numerator",
    meaning: "the top number of a fraction; it says how many parts you have",
    example: "In 3/4, the numerator is 3.",
    es: "numerador",
    zh: "分子",
  },
  {
    term: "denominator",
    meaning: "the bottom number of a fraction; it says how many equal parts the whole is cut into",
    example: "In 3/4, the denominator is 4.",
    es: "denominador",
    zh: "分母",
  },
  {
    term: "equivalent",
    meaning: "equal in value, even when the numbers look different",
    example: "1/2 and 2/4 are equivalent fractions.",
    es: "equivalente",
    zh: "等价的",
  },
  {
    term: "common denominator",
    meaning: "a denominator that two fractions share, so that they can be added or compared",
    example: "Rewrite 1/3 and 1/6 with a common denominator of 6.",
    es: "denominador común",
    zh: "公分母",
  },
  {
    term: "simplify",
    meaning: "to write a fraction with the smallest numbers that give the same value",
    example: "Simplify 3/6 to 1/2.",
    es: "simplificar",
    zh: "化简",
  },
];

const ECOSYSTEMS: BankTerm[] = [
  {
    term: "producer",
    meaning: "a living thing that makes its own food, such as a plant",
    example: "A water plant is a producer in a pond.",
    es: "productor",
    zh: "生产者",
  },
  {
    term: "consumer",
    meaning: "a living thing that gets its energy by eating other living things",
    example: "A fish is a consumer.",
    es: "consumidor",
    zh: "消费者",
  },
  {
    term: "decomposer",
    meaning: "a living thing that breaks down dead plants and animals",
    example: "Bacteria are decomposers in the soil.",
    es: "descomponedor",
    zh: "分解者",
  },
  {
    term: "habitat",
    meaning: "the place where a plant or an animal lives",
    example: "A pond is the habitat of a frog.",
    es: "hábitat",
    zh: "栖息地",
  },
  {
    term: "food chain",
    meaning: "a line of living things, each one eaten by the next",
    example: "Algae, insect, fish and heron make a food chain.",
    es: "cadena alimentaria",
    zh: "食物链",
  },
  {
    term: "energy",
    meaning: "what living things need to grow and move; in a food chain it passes from the sun to plants and then to animals",
    example: "The energy in a food chain starts as sunlight.",
    es: "energía",
    zh: "能量",
  },
];

const WATER_CYCLE: BankTerm[] = [
  {
    term: "evaporation",
    meaning: "the change from liquid water to water vapour, a gas you cannot see",
    example: "A puddle disappears by evaporation on a sunny day.",
    es: "evaporación",
    zh: "蒸发",
  },
  {
    term: "condensation",
    meaning: "the change from water vapour back to tiny drops of liquid water",
    example: "Drops on the outside of a cold glass are condensation.",
    es: "condensación",
    zh: "凝结",
  },
  {
    term: "precipitation",
    meaning: "water that falls from a cloud as rain, snow, sleet or hail",
    example: "Rain is the most common kind of precipitation.",
    es: "precipitación",
    zh: "降水",
  },
  {
    term: "runoff",
    meaning: "rain water that flows over the land into streams and rivers",
    example: "Runoff carries water from the hillside to the river.",
    es: "escorrentía",
    zh: "径流",
  },
  {
    term: "collection",
    meaning: "the gathering of water in rivers, lakes and the sea",
    example: "Collection is the last step before the water evaporates again.",
    es: "acumulación",
    zh: "汇集",
  },
  {
    term: "groundwater",
    meaning: "water that soaks into the ground and is stored under the surface",
    example: "Some rain becomes groundwater.",
    es: "agua subterránea",
    zh: "地下水",
  },
];

const READING: BankTerm[] = [
  {
    term: "main idea",
    meaning: "what a text is mostly about",
    example: "The main idea of the passage is that bees help the plants we eat.",
    es: "idea principal",
    zh: "中心思想",
  },
  {
    term: "detail",
    meaning: "one fact in a text that supports the main idea",
    example: "The detail about apples shows why bees matter.",
    es: "detalle",
    zh: "细节",
  },
  {
    term: "evidence",
    meaning: "something in the text that shows a claim is true",
    example: "Find one piece of evidence for your answer.",
    es: "evidencia",
    zh: "证据",
  },
  {
    term: "summary",
    meaning: "a short statement of the most important points of a text",
    example: "Write a summary of the passage in two sentences.",
    es: "resumen",
    zh: "摘要",
  },
  {
    term: "inference",
    meaning: "something the text does not say directly but the reader can work out from it",
    example: "It is an inference that the heron is hungry.",
    es: "inferencia",
    zh: "推断",
  },
  {
    term: "conclusion",
    meaning: "what a reader decides is true after reading the evidence",
    example: "My conclusion is that the pond is healthy.",
    es: "conclusión",
    zh: "结论",
  },
];

const EQUATIONS: BankTerm[] = [
  {
    term: "equation",
    meaning: "a statement that two expressions are equal",
    example: "2x + 3 = 11 is an equation.",
    es: "ecuación",
    zh: "方程",
  },
  {
    term: "variable",
    meaning: "a letter that stands for a number that is not known yet",
    example: "x is the variable in 2x + 3 = 11.",
    es: "variable",
    zh: "变量",
  },
  {
    term: "solution",
    meaning: "the value of the variable that makes the equation true",
    example: "The solution of 2x + 3 = 11 is x = 4.",
    es: "solución",
    zh: "解",
  },
  {
    term: "inverse operation",
    meaning: "the operation that undoes another one, such as subtracting to undo adding",
    example: "Subtracting 3 is the inverse operation of adding 3.",
    es: "operación inversa",
    zh: "逆运算",
  },
  {
    term: "coefficient",
    meaning: "the number that a variable is multiplied by",
    example: "The coefficient of x in 2x + 3 is 2.",
    es: "coeficiente",
    zh: "系数",
  },
  {
    term: "linear equation",
    meaning: "an equation in which the variable is not squared or cubed, so its graph is a straight line",
    example: "2x + 3 = 11 is a linear equation.",
    es: "ecuación lineal",
    zh: "一次方程",
  },
];

const STUDY_WORDS: BankTerm[] = [
  {
    term: "explain",
    meaning: "to say how or why something happens, so that someone else understands it",
    example: "Explain your answer in one sentence.",
    es: "explicar",
    zh: "解释",
  },
  {
    term: "example",
    meaning: "one real case that shows what a word or an idea means",
    example: "Give an example of the idea.",
    es: "ejemplo",
    zh: "例子",
  },
  {
    term: "compare",
    meaning: "to say how two things are alike and how they are different",
    example: "Compare the two answers.",
    es: "comparar",
    zh: "比较",
  },
  {
    term: "predict",
    meaning: "to say what you think will happen, and why",
    example: "Predict what will happen if the plants are removed.",
    es: "predecir",
    zh: "预测",
  },
  {
    term: "reason",
    meaning: "why you think something is true",
    example: "Give a reason for your choice.",
    es: "razón",
    zh: "理由",
  },
  {
    term: "summarise",
    meaning: "to say the most important points of something in a few words",
    example: "Summarise the lesson in two sentences.",
    es: "resumir",
    zh: "总结",
  },
];

const BANKS: { match: RegExp; terms: BankTerm[] }[] = [
  { match: /fraction|denominator|numerator/, terms: FRACTIONS },
  { match: /ecosystem|food chain|habitat|producer|consumer/, terms: ECOSYSTEMS },
  { match: /water cycle|evaporat|condensat|precipitat/, terms: WATER_CYCLE },
  { match: /main idea|reading|comprehension|non-?fiction/, terms: READING },
  { match: /linear equation|equation|solve for x|algebra|variable/, terms: EQUATIONS },
];

function withTranslations(terms: BankTerm[]): VocabularyTerm[] {
  return terms.map((term) => ({
    term: term.term,
    meaning: term.meaning,
    example: term.example,
    translations: [
      { locale: "es" as const, term: term.es },
      { locale: "zh" as const, term: term.zh },
    ],
  }));
}

function demo(p: VocabularyListInput): VocabularyList {
  const topic = asString(p.topic, "the topic").trim() || "the topic";
  const notes = asString(p.notes).trim();
  const bank = BANKS.find((entry) => entry.match.test(topic.toLowerCase()));

  const teacherNote = [
    "The translations are machine translations, not the school's own: check that they are right for your class and good enough to send home before you use them.",
    bank
      ? "The offline provider took these words from its bank for this topic."
      : "The offline provider has no words for this topic, so these are general study words; replace them with the words of your lesson.",
    notes ? "It cannot use the notes you typed; the Claude provider writes words for the exact lesson." : "",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    title: `Word list: ${topic}`,
    terms: withTranslations(bank ? bank.terms : STUDY_WORDS),
    teacherNote,
  };
}

export const vocabularyList = defineFeature("vocabulary_list", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["title", "terms", "teacherNote"],
    properties: {
      title: { type: "string" },
      terms: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["term", "meaning", "example", "translations"],
          properties: {
            term: { type: "string" },
            meaning: { type: "string" },
            example: { type: "string" },
            translations: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: ["locale", "term"],
                properties: {
                  locale: { type: "string", enum: ["es", "zh"] },
                  term: { type: "string" },
                },
              },
            },
          },
        },
      },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Draft a bilingual word list for one topic: six to ten key words a student needs to talk and write about it. For each word give a plain meaning that a student in this grade can understand, one example sentence, and the word in Spanish and in Simplified Chinese, each marked with its locale (\"es\" or \"zh\"). Write the meanings and examples in English. Do not invent a translation you are unsure of: leave the translation empty instead. In teacherNote, say that the translations are machine translations and that the teacher decides whether they are good enough to send home.",
  validate: isVocabularyList,
  demo,
  sample: {
    topic: "adding fractions with unlike denominators",
    subject: "Math",
    gradeLevel: 5,
    notes: "The class is new to common denominators.",
  },
});
