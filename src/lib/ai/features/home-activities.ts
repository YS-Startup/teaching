import type { Locale } from "@/lib/types";
import { defineFeature } from "./define";
import { asCount, asString, asStringArray, hasKeys, isObject, str } from "./shared";

/**
 * Home learning ideas. Three concrete, low-preparation activities tied to the
 * work the child has due and the feedback the teacher has approved. The family
 * decides what to do at home; nothing here is a teacher's instruction.
 */

export interface HomeActivitiesInput {
  childFirstName: string;
  gradeLevel: number | null;
  /** The language the family reads. */
  locale: Locale;
  /** Titles of work that is missing or due, up to five. */
  work: string[];
  /** Approved feedback the family can already read, up to two. */
  feedback: { title: string; comment: string }[];
  /** The topics the child's study-partner spaces cover. */
  topics: string[];
}

export interface HomeActivity {
  title: string;
  minutes: number;
  whatToDo: string;
  whatToSay: string;
  why: string;
}

export interface HomeActivities {
  activities: HomeActivity[];
  reminder: string;
}

export function isHomeActivities(value: unknown): value is HomeActivities {
  return (
    isObject(value) &&
    hasKeys(value, ["activities", "reminder"]) &&
    Array.isArray(value.activities) &&
    value.activities.every(
      (activity) =>
        isObject(activity) &&
        hasKeys(activity, ["title", "minutes", "whatToDo", "whatToSay", "why"]) &&
        str(activity.title) &&
        typeof activity.minutes === "number" &&
        Number.isFinite(activity.minutes) &&
        str(activity.whatToDo) &&
        str(activity.whatToSay) &&
        str(activity.why),
    ) &&
    str(value.reminder)
  );
}

interface HomeTemplates {
  work: (child: string, title: string) => Omit<HomeActivity, "minutes">;
  feedback: (child: string, title: string, comment: string | null) => Omit<HomeActivity, "minutes">;
  topic: (child: string, topic: string) => Omit<HomeActivity, "minutes">;
  general: ((child: string) => Omit<HomeActivity, "minutes">)[];
  reminder: (child: string) => string;
}

const HOME: Record<Locale, HomeTemplates> = {
  en: {
    work: (child, title) => ({
      title: `Talk through “${title}”`,
      whatToDo: `Sit with ${child} and read the task for “${title}” together. Ask what the task is asking for, then ask ${child} to say the first step out loud before writing anything.`,
      whatToSay: "Tell me what this task wants you to do. What is the first step?",
      why: "Saying a task back in their own words is the quickest way to see whether it has been understood.",
    }),
    feedback: (child, title, comment) => ({
      title: `Try one example from the feedback on “${title}”`,
      whatToDo: comment
        ? `Read the teacher's comment together: “${comment}” Then ask ${child} to show you one question where that applies.`
        : `Read the teacher's comment on “${title}” together, then ask ${child} to show you one question where it applies.`,
      whatToSay: "The teacher asked for this. Show me what that looks like on one question.",
      why: "The comment is the teacher's next step. One example is enough to see whether it has landed.",
    }),
    topic: (child, topic) => ({
      title: `Find ${topic} at home`,
      whatToDo: `Look for one real example of ${topic} in the kitchen, the street or a book, and ask ${child} to explain how it works.`,
      whatToSay: `Where can we see ${topic} in real life? How would you explain it to someone else?`,
      why: `The class is working on ${topic}. A real example makes an idea concrete.`,
    }),
    general: [
      (child) => ({
        title: "Teach me one thing",
        whatToDo: `Ask ${child} to tell you one thing they learned this week, with no screen in front of them.`,
        whatToSay: "What is one thing you learned this week? Teach me.",
        why: "Explaining something to someone else is how it sticks.",
      }),
      (child) => ({
        title: "Ten minutes of reading together",
        whatToDo: `Read anything ${child} chooses for ten minutes, then ask about one part that was interesting.`,
        whatToSay: "What did you like about that part? Why?",
        why: "Short, regular reading matters more than one long session.",
      }),
      (child) => ({
        title: "Plan the next piece of work",
        whatToDo: `Ask ${child} which piece of work to do first and when, and write the plan down together.`,
        whatToSay: "What will you do first, and when?",
        why: "A plan made together is easier to keep than one made for them.",
      }),
    ],
    reminder: (child) =>
      `These are ideas written by AI from what you can already see on this page. They are not a teacher's instructions, and you decide what ${child} does at home.`,
  },
  es: {
    work: (child, title) => ({
      title: `Hablar sobre “${title}”`,
      whatToDo: `Siéntese con ${child} y lean juntos la consigna de “${title}”. Pregunte qué pide la tarea y luego pídale a ${child} que diga en voz alta el primer paso antes de escribir nada.`,
      whatToSay: "Dime qué te pide esta tarea. ¿Cuál es el primer paso?",
      why: "Repetir una tarea con sus propias palabras es la forma más rápida de ver si se ha entendido.",
    }),
    feedback: (child, title, comment) => ({
      title: `Probar un ejemplo de los comentarios sobre “${title}”`,
      whatToDo: comment
        ? `Lean juntos el comentario del maestro: “${comment}” Luego pídale a ${child} que le muestre una pregunta donde eso se aplique.`
        : `Lean juntos el comentario del maestro sobre “${title}” y luego pídale a ${child} que le muestre una pregunta donde se aplique.`,
      whatToSay: "El maestro pidió esto. Muéstrame cómo se ve en una pregunta.",
      why: "El comentario es el siguiente paso que pidió el maestro. Un ejemplo basta para ver si se entendió.",
    }),
    topic: (child, topic) => ({
      title: `Buscar ${topic} en casa`,
      whatToDo: `Busquen un ejemplo real de ${topic} en la cocina, en la calle o en un libro, y pídale a ${child} que explique cómo funciona.`,
      whatToSay: `¿Dónde vemos ${topic} en la vida real? ¿Cómo se lo explicarías a otra persona?`,
      why: `En clase están trabajando ${topic}. Un ejemplo real hace concreta una idea.`,
    }),
    general: [
      (child) => ({
        title: "Enséñame algo",
        whatToDo: `Pídale a ${child} que le cuente una cosa que aprendió esta semana, sin pantallas delante.`,
        whatToSay: "¿Qué aprendiste esta semana? Enséñamelo.",
        why: "Explicar algo a otra persona es la forma de que se quede.",
      }),
      (child) => ({
        title: "Diez minutos de lectura juntos",
        whatToDo: `Lean diez minutos lo que ${child} elija y luego pregúntele por una parte que le haya interesado.`,
        whatToSay: "¿Qué te gustó de esa parte? ¿Por qué?",
        why: "Leer poco y con regularidad importa más que una sesión larga.",
      }),
      (child) => ({
        title: "Planificar la próxima tarea",
        whatToDo: `Pregúntele a ${child} qué trabajo hará primero y cuándo, y anoten juntos el plan.`,
        whatToSay: "¿Qué vas a hacer primero y cuándo?",
        why: "Un plan acordado juntos se cumple mejor que uno decidido por otros.",
      }),
    ],
    reminder: (child) =>
      `Son ideas escritas por IA a partir de lo que usted ya puede ver en esta página. No son instrucciones del maestro, y usted decide qué hace ${child} en casa.`,
  },
  zh: {
    work: (child, title) => ({
      title: `一起聊聊《${title}》`,
      whatToDo: `和${child}坐在一起，读一读《${title}》的要求。问一问这项作业要做什么，再请${child}在动笔之前把第一步说出来。`,
      whatToSay: "跟我说说这项作业要你做什么。第一步是什么？",
      why: "用自己的话把任务说一遍，是最快看出孩子是否理解的方法。",
    }),
    feedback: (child, title, comment) => ({
      title: `用《${title}》的反馈试一道题`,
      whatToDo: comment
        ? `一起读老师的反馈：“${comment}” 然后请${child}找出一道可以用上这条反馈的题目做给您看。`
        : `一起读老师对《${title}》的反馈，然后请${child}找出一道可以用上这条反馈的题目做给您看。`,
      whatToSay: "老师提出了这一点。找一道题给我看看它是怎么用的。",
      why: "这条反馈是老师提出的下一步。一个例子就足以看出孩子是否领会。",
    }),
    topic: (child, topic) => ({
      title: `在家找一找${topic}`,
      whatToDo: `在厨房、街上或书里找一个${topic}的真实例子，请${child}讲一讲它是怎么回事。`,
      whatToSay: `我们在生活中哪里能看到${topic}？你会怎么给别人讲？`,
      why: `班上正在学习${topic}。真实的例子能让抽象的概念变得具体。`,
    }),
    general: [
      (child) => ({
        title: "教我一样东西",
        whatToDo: `请${child}讲一讲这周学到的一样东西，不要看屏幕。`,
        whatToSay: "这周你学到了什么？教教我。",
        why: "把学到的东西讲给别人听，才记得牢。",
      }),
      (child) => ({
        title: "一起读十分钟",
        whatToDo: `读${child}自己选的读物十分钟，然后问一问哪一部分有意思。`,
        whatToSay: "你喜欢哪一部分？为什么？",
        why: "每天读一点，比偶尔读很久更有效。",
      }),
      (child) => ({
        title: "定下一步的计划",
        whatToDo: `请${child}说出先做哪一项作业、什么时候做，然后一起写下来。`,
        whatToSay: "你打算先做什么？什么时候做？",
        why: "一起定下的计划，比别人替孩子定的更容易做到。",
      }),
    ],
    reminder: (child) =>
      `这些是 AI 根据您在本页已经能看到的内容写的建议，不是老师的要求；${child}在家做什么由您决定。`,
  },
};

/** The order ideas are offered in: what is due first, then the feedback, then the class topic. */
function demo(p: HomeActivitiesInput): HomeActivities {
  const templates = HOME[p.locale] ?? HOME.en;
  const child = asString(p.childFirstName, "your child").trim() || "your child";
  const grade = asCount(p.gradeLevel);
  // A short activity for a younger child, a slightly longer one for an older one.
  const minutes = grade > 0 && grade <= 5 ? 10 : 15;
  const work = asStringArray(p.work).map((title) => title.trim()).filter(Boolean);
  const feedback = (Array.isArray(p.feedback) ? p.feedback : [])
    .filter(isObject)
    .map((item) => ({ title: asString(item.title).trim(), comment: asString(item.comment).trim() }))
    .filter((item) => item.title !== "");
  const topics = asStringArray(p.topics).map((topic) => topic.trim()).filter(Boolean);
  // The school's own words are quoted only when the family reads English;
  // otherwise the activity names the comment instead of repeating it in another language.
  const quote = p.locale === "en";

  const ideas: Omit<HomeActivity, "minutes">[] = [];
  if (work[0]) ideas.push(templates.work(child, work[0]));
  if (feedback[0]) ideas.push(templates.feedback(child, feedback[0].title, quote ? feedback[0].comment : null));
  if (topics[0]) ideas.push(templates.topic(child, topics[0]));
  if (work[1]) ideas.push(templates.work(child, work[1]));
  if (feedback[1]) ideas.push(templates.feedback(child, feedback[1].title, quote ? feedback[1].comment : null));
  if (topics[1]) ideas.push(templates.topic(child, topics[1]));
  for (const general of templates.general) {
    if (ideas.length >= 3) break;
    ideas.push(general(child));
  }

  return {
    activities: ideas.slice(0, 3).map((idea) => ({ ...idea, minutes })),
    reminder: templates.reminder(child),
  };
}

export const homeActivities = defineFeature("home_activities", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["activities", "reminder"],
    properties: {
      activities: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["title", "minutes", "whatToDo", "whatToSay", "why"],
          properties: {
            title: { type: "string" },
            minutes: { type: "number" },
            whatToDo: { type: "string" },
            whatToSay: { type: "string" },
            why: { type: "string" },
          },
        },
      },
      reminder: { type: "string" },
    },
  },
  instruction:
    "Suggest three concrete, low-preparation activities a family can do at home with their child, in the given language. Tie each activity to the work that is due, the teacher's approved feedback or the topic the class is studying, and say what to do, what to say and why it helps. Use no material the family would have to buy, and keep each one to a quarter of an hour or less. Use only the facts provided: invent no fact, do not judge the child, do not compare the child with anyone else, and do not promise a result. In reminder, say that these are AI suggestions and not a teacher's instructions.",
  validate: isHomeActivities,
  demo,
  sample: {
    childFirstName: "Maya",
    gradeLevel: 5,
    locale: "en",
    work: ["Adding fractions with unlike denominators", "Finding the main idea"],
    feedback: [
      {
        title: "Equivalent fractions",
        comment: "Maya showed a good understanding of equivalent fractions. Next step: draw a quick picture or number line for the next problem.",
      },
    ],
    topics: ["adding fractions with unlike denominators"],
  },
});
