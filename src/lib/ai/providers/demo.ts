import type { Locale, Question, RubricCriterion, SpaceProblem } from "@/lib/types";
import { gradeAnswer } from "@/lib/domain/grades";
import { containsFinalAnswer } from "../guardrails";
import { attemptIsCorrect } from "../problems";
import type {
  AnnouncementDraft,
  AnnouncementInput,
  ExplainInput,
  Explanation,
  FeedbackDraft,
  FeedbackInput,
  ImprovedMessage,
  ImproveMessageInput,
  LessonPlanDraft,
  LessonPlanInput,
  QuizDraft,
  QuizInput,
  BuiltInToolName,
  ToolName,
  TranslateInput,
  Translation,
} from "../tools";
import { demoCoachReply } from "./demo-coach";
import { DEMO_FEATURE_TOOLS } from "./demo-features";
import { DEMO_MODEL } from "./model";
import type { AiProvider, ToolRunResult, TutorReplyInput, TutorReplyOutput } from "./types";

export { DEMO_MODEL };

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/* ------------------------------------------------------------------ tutor */

/**
 * A worked step for the student. When the step would give the answer away,
 * the last hint is used instead, so a hints-only space stays hints-only.
 */
function safeStep(problem: SpaceProblem, index: number): string {
  const step = problem.steps[index] ?? problem.steps[0];
  if (containsFinalAnswer(step, problem)) {
    return problem.hints[problem.hints.length - 1] ?? problem.hints[0] ?? "What have you tried so far?";
  }
  return step;
}

function tutorReply(input: TutorReplyInput): TutorReplyOutput {
  // A coaching turn has its own replies; they are coaching, not the hint ladder.
  if (input.mode) return demoCoachReply(input);
  const { level, problem, guardrails, topic } = input;
  const name = input.studentFirstName;
  let reply: string;

  if (!problem) {
    const generic: Record<number, string> = {
      0: `Before any hints: what do you already know about ${topic}, ${name}?`,
      1: `One way to start is to write down what the question is asking. Which part of ${topic} feels least clear?`,
      2: "Take the first part only and say what you would do with it. What comes next?",
      3: "Explain the steps in your own words. Which step would you check first?",
    };
    reply = generic[level];
  } else if (attemptIsCorrect(input.message, problem)) {
    const confirmations: Record<number, string> = {
      0: `You wrote ${problem.answer}, and that is right. How did you work it out?`,
      1: `That matches: ${problem.answer}. What did you do first?`,
      2: `That is right, ${problem.answer}. Say the steps in your own words so they stick.`,
      3: `Correct: ${problem.answer}. ${problem.steps.join(" ")} Which step would you use on a new problem like this?`,
    };
    reply = confirmations[level];
  } else {
    switch (level) {
      case 0:
        reply = `Before any hints: what have you tried so far with this problem? "${problem.prompt}"`;
        break;
      case 1:
        reply = `Hint: ${problem.hints[0]} What do you get when you try that?`;
        break;
      case 2:
        reply = `First step: ${safeStep(problem, 0)} What is the next step?`;
        break;
      default:
        reply = guardrails.workedExampleAfterAttempt
          ? `Here is the full working: ${problem.steps.join(" ")} That gives ${problem.answer}. Which step was the hardest?`
          : `Try this step: ${safeStep(problem, 1)} What do you get? If it is still stuck, ask the teacher to join.`;
    }
  }
  // The offline provider has no second look at the message: the deterministic
  // safety checks are the whole of it.
  return { reply, model: DEMO_MODEL, concern: null };
}

/* ------------------------------------------------------------- lesson plan */

function lessonPlan(p: LessonPlanInput): LessonPlanDraft {
  const minutes = clamp(Math.round(asNumber(p.durationMinutes, 45)), 20, 120);
  const warm = Math.max(3, Math.round(minutes * 0.15));
  const main = Math.round(minutes * 0.45);
  const practice = Math.round(minutes * 0.25);
  const exit = Math.max(3, minutes - warm - main - practice);
  const topic = asString(p.topic, "the topic");
  const subject = asString(p.subject, "the subject").toLowerCase();
  const grade = asNumber(p.gradeLevel, 5);
  const notes = asString(p.notes).trim();

  return {
    title: `${topic} (grade ${grade} ${subject})`,
    objective: `Students will be able to explain ${topic.toLowerCase()} in their own words and apply it to a new ${subject} problem, showing each step.`,
    materials: [
      "Board or projector",
      "Student notebooks and pencils",
      `Practice sheet: ${topic}`,
      "Exit tickets",
    ],
    warmUp: `${warm} min. Show one short example of ${topic.toLowerCase()} with a mistake in it. Ask pairs to find the mistake and say why.`,
    activities: [
      {
        minutes: main,
        title: "Guided instruction",
        description: `Model ${topic.toLowerCase()} step by step and think aloud. Check understanding with two questions before moving on.${notes ? ` Teacher notes: ${notes}` : ""}`,
      },
      {
        minutes: practice,
        title: "Guided practice in pairs",
        description: `Pairs solve three ${topic.toLowerCase()} problems. Circulate, and note two common errors to address with the class.`,
      },
    ],
    differentiation: {
      support: "Give a worked example and a three-step checklist. Pair with a supportive partner and accept spoken answers.",
      extension: "Ask students to write their own problem on the topic, swap with a classmate, and solve it.",
    },
    exitTicket: `${exit} min. Two questions on ${topic.toLowerCase()}. Collect before students leave and sort into "got it" and "needs another look".`,
  };
}

/* -------------------------------------------------------------------- quiz */

type BankQuestion = Omit<Question, "id">;

const QUIZ_BANK: { match: RegExp; questions: BankQuestion[] }[] = [
  {
    match: /fraction|denominator|numerator/,
    questions: [
      {
        type: "multiple_choice",
        prompt: "What is 1/2 + 1/4?",
        points: 1,
        options: ["3/4", "2/6", "1/6", "2/4"],
        correctIndex: 0,
        hint: "Rewrite 1/2 with a denominator of 4.",
        explanation: "1/2 = 2/4, and 2/4 + 1/4 = 3/4.",
      },
      {
        type: "multiple_choice",
        prompt: "Which fraction is equivalent to 2/3?",
        points: 1,
        options: ["4/6", "3/6", "2/6", "6/4"],
        correctIndex: 0,
        hint: "Multiply the numerator and the denominator by the same number.",
        explanation: "2/3 × 2/2 = 4/6.",
      },
      {
        type: "short_answer",
        prompt: "What is 3/4 − 1/4? Write your answer as a fraction.",
        points: 2,
        acceptedAnswers: ["1/2", "2/4", "0.5"],
        hint: "The denominators are the same, so subtract the numerators.",
        explanation: "3/4 − 1/4 = 2/4 = 1/2.",
      },
      {
        type: "multiple_choice",
        prompt: "Which is the least common denominator of 1/3 and 1/6?",
        points: 1,
        options: ["6", "3", "9", "12"],
        correctIndex: 0,
        hint: "List the multiples of 3 and of 6. What is the smallest number in both lists?",
        explanation: "6 is the smallest number that both 3 and 6 divide into.",
      },
      {
        type: "short_answer",
        prompt: "A recipe needs 2/3 cup of flour. How much is needed for a double batch? Write your answer as a fraction.",
        points: 2,
        acceptedAnswers: ["4/3", "1 1/3", "1 and 1/3"],
        hint: "Double means add the amount to itself: 2/3 + 2/3.",
        explanation: "2/3 + 2/3 = 4/3, which is 1 1/3.",
      },
    ],
  },
  {
    match: /ecosystem|food chain|habitat|producer|consumer/,
    questions: [
      {
        type: "multiple_choice",
        prompt: "In a food chain, which organisms get energy directly from the Sun?",
        points: 1,
        options: ["Producers", "Consumers", "Decomposers", "Predators"],
        correctIndex: 0,
        hint: "Think about which organisms make their own food.",
        explanation: "Producers such as plants make food using sunlight.",
      },
      {
        type: "multiple_choice",
        prompt: "What happens to the rest of a food chain if the producers disappear?",
        points: 1,
        options: [
          "It collapses, because producers are the energy source",
          "Nothing changes",
          "Only the predators are affected",
          "Decomposers grow",
        ],
        correctIndex: 0,
        hint: "Where does the energy for every other level come from?",
        explanation: "Every other level depends on the energy producers capture.",
      },
      {
        type: "short_answer",
        prompt: "Name one decomposer.",
        points: 2,
        acceptedAnswers: ["fungi", "fungus", "mushroom", "mushrooms", "bacteria", "worm", "worms", "earthworm", "earthworms"],
        hint: "Think of something that breaks down dead leaves or wood.",
        explanation: "Fungi and bacteria are common decomposers.",
      },
      {
        type: "multiple_choice",
        prompt: "A species with too few members to replace itself is called…",
        points: 1,
        options: ["endangered", "invasive", "a producer", "a decomposer"],
        correctIndex: 0,
        hint: "The word describes a species at risk of disappearing.",
        explanation: "A species at risk of extinction is endangered.",
      },
    ],
  },
  {
    match: /main idea|reading|comprehension|non-?fiction/,
    questions: [
      {
        type: "multiple_choice",
        prompt: "What is the main idea of a paragraph?",
        points: 1,
        options: [
          "What the paragraph is mostly about",
          "The first sentence",
          "A detail the author likes",
          "The longest sentence",
        ],
        correctIndex: 0,
        hint: "Ask which choice covers every sentence, not just one.",
        explanation: "The main idea is the point the whole paragraph supports.",
      },
      {
        type: "multiple_choice",
        prompt: "Which detail best supports the main idea “Regular sleep improves learning”?",
        points: 1,
        options: [
          "Students who slept nine hours scored higher on a memory test",
          "The school has new beds",
          "Sleep is boring",
          "The test was on Monday",
        ],
        correctIndex: 0,
        hint: "Look for the detail that connects sleep to learning.",
        explanation: "The memory-test result is evidence that sleep helps learning.",
      },
      {
        type: "short_answer",
        prompt: "Write the main idea of the text in one sentence.",
        points: 2,
        acceptedAnswers: [],
        hint: "Say what the text is mostly about in ten words or fewer.",
      },
      {
        type: "multiple_choice",
        prompt: "Where can you often find the main idea of a non-fiction article?",
        points: 1,
        options: [
          "In the title, heading or first paragraph",
          "Only in the last word",
          "In the page number",
          "Nowhere",
        ],
        correctIndex: 0,
        hint: "Writers often state the point before the details.",
        explanation: "Titles, headings and opening paragraphs often state the main idea.",
      },
    ],
  },
  {
    match: /linear equation|equation|solve for x/,
    questions: [
      {
        type: "multiple_choice",
        prompt: "Solve 2x + 3 = 11.",
        points: 1,
        options: ["4", "7", "14", "5"],
        correctIndex: 0,
        hint: "Undo the + 3 first, then divide by 2.",
        explanation: "2x = 8, so x = 4.",
      },
      {
        type: "multiple_choice",
        prompt: "Which equation has x = 5 as its solution?",
        points: 1,
        options: ["x + 4 = 9", "2x = 14", "x − 5 = 10", "3x = 18"],
        correctIndex: 0,
        hint: "Substitute 5 for x in each equation.",
        explanation: "5 + 4 = 9.",
      },
      {
        type: "short_answer",
        prompt: "Solve 3x = 21. Write just the number.",
        points: 2,
        acceptedAnswers: ["7"],
        hint: "Divide both sides by 3.",
        explanation: "21 ÷ 3 = 7.",
      },
      {
        type: "multiple_choice",
        prompt: "What is the first step to solve 4x − 2 = 10?",
        points: 1,
        options: ["Add 2 to both sides", "Divide by 10", "Subtract 4", "Multiply by 2"],
        correctIndex: 0,
        hint: "Undo the operation that is farthest from x.",
        explanation: "Adding 2 to both sides gives 4x = 12.",
      },
    ],
  },
];

function genericQuestions(topic: string): BankQuestion[] {
  return [
    {
      type: "multiple_choice",
      prompt: `Which is the best first step when you get stuck on a ${topic.toLowerCase()} problem?`,
      points: 1,
      options: [
        "Skip it and come back later",
        "Write down what you know and what the question asks",
        "Ask for the answer",
        "Guess",
      ],
      correctIndex: 1,
      hint: "Think about what helps you see the problem clearly.",
      explanation: "Writing down what is known and what is asked makes the next step visible.",
    },
    {
      type: "short_answer",
      prompt: `In one sentence, explain ${topic.toLowerCase()} in your own words.`,
      points: 2,
      acceptedAnswers: [],
      hint: "Start with “It is when…” or “It means…”.",
    },
    {
      type: "multiple_choice",
      prompt: `Which habit shows strong understanding of ${topic.toLowerCase()}?`,
      points: 1,
      options: [
        "Copying the answer without reading it",
        "Explaining each step to someone else",
        "Finishing as fast as possible",
        "Memorising the page number",
      ],
      correctIndex: 1,
      hint: "Understanding shows when you can explain it.",
      explanation: "Explaining a step in your own words shows understanding.",
    },
  ];
}

function quiz(p: QuizInput): QuizDraft {
  const topic = asString(p.topic, "the topic");
  const grade = asNumber(p.gradeLevel, 5);
  const count = clamp(Math.round(asNumber(p.questionCount, 4)), 2, 8);
  const bank = QUIZ_BANK.find((entry) => entry.match.test(topic.toLowerCase()));
  const source = bank ? [...bank.questions, ...genericQuestions(topic)] : genericQuestions(topic);
  const questions: Question[] = source.slice(0, count).map((question, index) => ({
    ...question,
    id: `q${index + 1}`,
  }));
  const rubric: RubricCriterion[] = [
    { id: "understanding", criterion: "Understanding", lookFor: "Explains the idea in own words." },
    { id: "working", criterion: "Working shown", lookFor: "Shows each step, not only the result." },
    { id: "accuracy", criterion: "Accuracy", lookFor: "Computes or names correctly." },
  ];
  return {
    title: `${topic} check (grade ${grade})`,
    description: `Short check on ${topic.toLowerCase()}. ${asString(p.notes).trim()}`.trim(),
    questions,
    rubric,
  };
}

/* ---------------------------------------------------------------- feedback */

function feedback(p: FeedbackInput): FeedbackDraft {
  const name = p.studentFirstName || "The student";
  const graded = p.questions.map((question) => ({
    question,
    correct: gradeAnswer(question, p.answers[question.id]),
  }));
  const right = graded.filter((item) => item.correct === true);
  const wrong = graded.filter((item) => item.correct === false);
  const review = graded.filter((item) => item.correct === null);

  const strengths =
    right.length > 0
      ? `${name} answered ${right.length} of ${graded.length} items correctly${right[0].question.prompt ? `, including “${right[0].question.prompt}”` : ""}.`
      : `${name} turned the work in and attempted ${graded.length - wrong.length === 0 ? "every" : "the"} item${graded.length === 1 ? "" : "s"}.`;
  const nextSteps =
    wrong.length > 0
      ? `Next step: revisit “${wrong[0].question.prompt}”. ${wrong[0].question.hint ?? wrong[0].question.explanation ?? "Review the class notes and try again."}`
      : review.length > 0
        ? "Next step: talk through the short-answer item together so the reasoning is clear."
        : "Next step: try an extension problem and explain the steps out loud.";
  return { strengths, nextSteps, comment: `${strengths} ${nextSteps}` };
}

/* --------------------------------------------------------- message clarity */

const JARGON: [RegExp, string][] = [
  [/\butilize\b/gi, "use"],
  [/\bcommence\b/gi, "start"],
  [/\bprior to\b/gi, "before"],
  [/\bsubsequent to\b/gi, "after"],
  [/\bin order to\b/gi, "to"],
  [/\bpertaining to\b/gi, "about"],
  [/\bendeavor\b/gi, "try"],
  [/\bassist\b/gi, "help"],
  [/\bconsequently\b/gi, "so"],
  [/\bapproximately\b/gi, "about"],
  [/\bmathematics\b/gi, "math"],
  [/\bplease be advised that\b/gi, ""],
  [/\bkindly\b/gi, "please"],
];

function improveMessage(p: ImproveMessageInput): ImprovedMessage {
  let text = asString(p.draft).trim();
  const changes: string[] = [];

  for (const [pattern, replacement] of JARGON) {
    if (pattern.test(text)) {
      text = text.replace(pattern, replacement);
      changes.push(`Replaced formal wording with “${replacement || "plain wording"}”.`);
    }
  }

  const sentences = text.split(/(?<=[.!?])\s+/);
  const long = sentences.filter((sentence) => sentence.split(/\s+/).length > 26).length;
  if (long > 0) {
    text = sentences
      .map((sentence) =>
        sentence.split(/\s+/).length > 26
          ? sentence.replace(/,\s+(and|but|so)\s+/, ". ")
          : sentence,
      )
      .join(" ");
    changes.push(`Split ${long} long sentence${long === 1 ? "" : "s"} in two.`);
  }

  if (!/^(hello|hi|good (morning|afternoon|evening)|dear)\b/i.test(text)) {
    const body = text.trim();
    text = `Hello,\n\n${body.charAt(0).toUpperCase()}${body.slice(1)}`;
    changes.push("Added a greeting.");
  }
  if (!/\?|\bplease (reply|let (me|us) know|contact)\b/i.test(text)) {
    text = `${text}\n\nPlease reply to this message if you have any questions.`;
    changes.push("Added a clear next step for the family.");
  }
  text = text.replace(/[ \t]{2,}/g, " ").trim();
  if (text.split(/\s+/).length > 150) {
    changes.push("This message is long. Families read short messages best; aim for 150 words or fewer.");
  }
  return { text, changes: changes.length > 0 ? changes : ["No changes needed."] };
}

/* ------------------------------------------------------------- translation */

function key(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

const PHRASEBOOK: Record<string, Partial<Record<Locale, string>>> = {
  [key(
    "Hello Jordan, Maya did well on this week's fractions quiz. She still needs practice finding a common denominator. Could you ask her to explain one problem to you at home?",
  )]: {
    es: "Hola Jordan, a Maya le fue bien en el examen de fracciones de esta semana. Todavía necesita practicar cómo encontrar un denominador común. ¿Podría pedirle que le explique un problema en casa?",
    zh: "Jordan 您好，Maya 这周的分数测验表现不错。她还需要练习寻找公分母。您能在家里请她给您讲解一道题吗？",
  },
  [key(
    "Good morning. Sofia has been absent three days this month. Please let us know if she is unwell, and we will send the work home.",
  )]: {
    es: "Buenos días. Sofia ha faltado tres días este mes. Por favor, avísenos si no se siente bien y le enviaremos el trabajo a casa.",
    zh: "早上好。Sofia 这个月缺勤三天。如果她身体不适，请告诉我们，我们会把作业送到家里。",
  },
  [key(
    "Your child has a formative assessment on Friday. This is a short check to see what is understood, and it is not graded.",
  )]: {
    es: "Su hijo/a tiene una evaluación formativa el viernes. Es una comprobación breve de lo que se ha entendido y no lleva calificación.",
    zh: "您的孩子周五有一次形成性评价。这是一次简短的了解性检查，不计成绩。",
  },
  [key("Thank you for meeting with me today. Here are the two steps we agreed on for Leo.")]:
    {
      es: "Gracias por reunirse conmigo hoy. Estos son los dos pasos que acordamos para Leo.",
      zh: "感谢您今天与我见面。以下是我们为 Leo 商定的两个步骤。",
    },
  // A parent's reply in Spanish, for the teacher's side of the conversation.
  [key(
    "Gracias por su mensaje. Sofia ya se siente mejor y volverá a clases el lunes. ¿Podría enviarme las tareas que perdió?",
  )]: {
    en: "Thank you for your message. Sofia is feeling better and will be back in class on Monday. Could you send me the work she missed?",
  },
  // The approved teacher feedback a family can open, so that a family reading
  // another language can ask for it in translation.
  [key(
    "Maya showed a good understanding of ecosystem vocabulary. Next step: ask for a hint before giving up on a hard item.",
  )]: {
    es: "Maya mostró una buena comprensión del vocabulario de los ecosistemas. Siguiente paso: pedir una pista antes de rendirse ante una pregunta difícil.",
    zh: "Maya 对生态系统词汇理解得很好。下一步：遇到难题时先求助提示，不要轻易放弃。",
  },
  [key(
    "Maya showed a good understanding of equivalent fractions. Next step: draw a quick picture or number line for the next problem.",
  )]: {
    es: "Maya mostró una buena comprensión de las fracciones equivalentes. Siguiente paso: dibujar una imagen rápida o una recta numérica para el siguiente problema.",
    zh: "Maya 对等值分数理解得很好。下一步：做下一道题时画一个简单的图或数轴。",
  },
  [key(
    "Maya showed a good understanding of writing a summary. Next step: check the units or the key words before answering.",
  )]: {
    es: "Maya mostró una buena comprensión de cómo escribir un resumen. Siguiente paso: revisar las unidades o las palabras clave antes de responder.",
    zh: "Maya 对如何写摘要理解得很好。下一步：作答前先检查单位或关键词。",
  },
  [key(
    "Leo showed a good understanding of two-step equations. Next step: explain one answer out loud at home, in your own words.",
  )]: {
    es: "Leo mostró una buena comprensión de las ecuaciones de dos pasos. Siguiente paso: explicar una respuesta en voz alta en casa, con sus propias palabras.",
    zh: "Leo 对两步方程理解得很好。下一步：在家用自己的话大声讲解一道题的答案。",
  },
  [key(
    "Zara showed a good understanding of ecosystem vocabulary. Next step: check the units or the key words before answering.",
  )]: {
    es: "Zara mostró una buena comprensión del vocabulario de los ecosistemas. Siguiente paso: revisar las unidades o las palabras clave antes de responder.",
    zh: "Zara 对生态系统词汇理解得很好。下一步：作答前先检查单位或关键词。",
  },
  [key(
    "Zara showed a good understanding of equivalent fractions. Next step: explain one answer out loud at home, in your own words.",
  )]: {
    es: "Zara mostró una buena comprensión de las fracciones equivalentes. Siguiente paso: explicar una respuesta en voz alta en casa, con sus propias palabras.",
    zh: "Zara 对等值分数理解得很好。下一步：在家用自己的话大声讲解一道题的答案。",
  },
  [key(
    "Zara showed a good understanding of writing a summary. Next step: keep writing each step so the reasoning is easy to follow.",
  )]: {
    es: "Zara mostró una buena comprensión de cómo escribir un resumen. Siguiente paso: seguir escribiendo cada paso para que el razonamiento sea fácil de seguir.",
    zh: "Zara 对如何写摘要理解得很好。下一步：继续把每一步都写出来，这样推理过程一目了然。",
  },
};

function translate(p: TranslateInput): Translation {
  const text = asString(p.text).trim();
  const match = PHRASEBOOK[key(text)]?.[p.targetLocale];
  return {
    text: match ?? "",
    targetLocale: p.targetLocale,
    machine: true,
    available: Boolean(match),
  };
}

/* -------------------------------------------------------------- explanation */

interface GlossaryEntry {
  match: RegExp;
  en: { explanation: string; examples: string[]; questionsToAsk: string[] };
  es: { explanation: string; examples: string[]; questionsToAsk: string[] };
  zh: { explanation: string; examples: string[]; questionsToAsk: string[] };
}

const GLOSSARY: GlossaryEntry[] = [
  {
    match: /formative assessment/i,
    en: {
      explanation: "A short check during learning to see what a student understands. It is not a grade. It helps the teacher decide what to teach next.",
      examples: ["A quick quiz at the end of a lesson", "A teacher listening to a student explain a problem"],
      questionsToAsk: ["What did my child understand well?", "What will you work on next?"],
    },
    es: {
      explanation: "Una comprobación breve durante el aprendizaje para ver qué entiende el estudiante. No es una calificación. Ayuda al maestro a decidir qué enseñar después.",
      examples: ["Un cuestionario corto al final de la clase", "Un maestro escuchando a un estudiante explicar un problema"],
      questionsToAsk: ["¿Qué entendió bien mi hijo/a?", "¿Qué van a trabajar después?"],
    },
    zh: {
      explanation: "在学习过程中进行的简短检查，用来了解学生理解了什么。它不是成绩，而是帮助老师决定下一步教什么。",
      examples: ["课堂结束时的小测验", "老师听学生讲解一道题"],
      questionsToAsk: ["我的孩子哪些内容理解得好？", "接下来你们会学习什么？"],
    },
  },
  {
    match: /summative assessment/i,
    en: {
      explanation: "A test or project at the end of a unit that is graded. It shows what a student has learned over a longer period.",
      examples: ["An end-of-unit test", "A final science project"],
      questionsToAsk: ["How is the grade calculated?", "Can my child retake it if needed?"],
    },
    es: {
      explanation: "Un examen o proyecto al final de una unidad que sí lleva calificación. Muestra lo que el estudiante aprendió durante un periodo largo.",
      examples: ["Un examen de fin de unidad", "Un proyecto final de ciencias"],
      questionsToAsk: ["¿Cómo se calcula la calificación?", "¿Puede repetirlo si es necesario?"],
    },
    zh: {
      explanation: "单元结束时的考试或项目，会计入成绩。它反映学生在一段时间内的学习成果。",
      examples: ["单元测验", "期末科学项目"],
      questionsToAsk: ["成绩是怎样计算的？", "如果需要，孩子可以重考吗？"],
    },
  },
  {
    match: /\bIEP\b|individualized education program/i,
    en: {
      explanation: "A written plan for a student who receives special education services. It lists goals and the support the school will give.",
      examples: ["Extra time on tests", "Speech or reading support"],
      questionsToAsk: ["What are the goals for this year?", "How will we know the plan is working?"],
    },
    es: {
      explanation: "Un plan escrito para un estudiante que recibe servicios de educación especial. Indica las metas y el apoyo que dará la escuela.",
      examples: ["Más tiempo en los exámenes", "Apoyo de habla o lectura"],
      questionsToAsk: ["¿Cuáles son las metas de este año?", "¿Cómo sabremos si el plan funciona?"],
    },
    zh: {
      explanation: "为接受特殊教育服务的学生制定的书面计划，列出目标以及学校将提供的支持。",
      examples: ["考试时延长时间", "言语或阅读支持"],
      questionsToAsk: ["今年的目标是什么？", "我们怎样知道计划是否有效？"],
    },
  },
  {
    match: /504 plan/i,
    en: {
      explanation: "A plan that gives a student with a health or learning need classroom accommodations, so they can learn on equal terms.",
      examples: ["Sitting near the teacher", "A quiet place for tests"],
      questionsToAsk: ["Which accommodations are in the plan?", "When will we review it?"],
    },
    es: {
      explanation: "Un plan que da adaptaciones en el aula a un estudiante con una necesidad de salud o aprendizaje, para que pueda aprender en igualdad de condiciones.",
      examples: ["Sentarse cerca del maestro", "Un lugar tranquilo para los exámenes"],
      questionsToAsk: ["¿Qué adaptaciones incluye el plan?", "¿Cuándo lo revisaremos?"],
    },
    zh: {
      explanation: "为有健康或学习需求的学生提供课堂便利的方案，使他们能够平等地学习。",
      examples: ["坐在靠近老师的位置", "在安静的环境中考试"],
      questionsToAsk: ["方案里有哪些便利措施？", "我们什么时候复查？"],
    },
  },
  {
    match: /MTSS|multi-?tiered|tier 2|tier 3/i,
    en: {
      explanation: "A way schools organise support in levels. Every student gets the regular classroom (tier 1). Some get extra small-group help (tier 2). A few get intensive one-to-one support (tier 3).",
      examples: ["A reading group three times a week", "A weekly check-in with a specialist"],
      questionsToAsk: ["Which level is my child at, and why?", "How long will the extra support last?"],
    },
    es: {
      explanation: "Una forma de organizar el apoyo por niveles. Todos reciben la clase normal (nivel 1). Algunos reciben ayuda extra en grupos pequeños (nivel 2). Pocos reciben apoyo intensivo individual (nivel 3).",
      examples: ["Un grupo de lectura tres veces por semana", "Una reunión semanal con un especialista"],
      questionsToAsk: ["¿En qué nivel está mi hijo/a y por qué?", "¿Cuánto durará el apoyo extra?"],
    },
    zh: {
      explanation: "学校按层级安排支持的方式。所有学生都接受常规课堂（第一层），部分学生获得小组额外辅导（第二层），少数学生接受一对一强化支持（第三层）。",
      examples: ["每周三次的阅读小组", "每周与专业人员的一次沟通"],
      questionsToAsk: ["我的孩子在哪一层，为什么？", "额外支持会持续多久？"],
    },
  },
  {
    match: /chronic(ally)? absent/i,
    en: {
      explanation: "Missing more than 10% of school days for any reason, including illness and excused days. It is a warning sign, not a judgement about the family.",
      examples: ["18 days missed in a 180-day year", "Missing one day every two weeks"],
      questionsToAsk: ["What is getting in the way of attendance?", "What support can the school offer?"],
    },
    es: {
      explanation: "Faltar a más del 10% de los días de clase por cualquier motivo, incluida una enfermedad o una falta justificada. Es una señal de alerta, no un juicio sobre la familia.",
      examples: ["18 días de 180", "Faltar un día cada dos semanas"],
      questionsToAsk: ["¿Qué impide la asistencia?", "¿Qué apoyo puede ofrecer la escuela?"],
    },
    zh: {
      explanation: "因任何原因（包括生病和请假）缺勤超过上学天数的 10%。这是警示信号，并不是对家庭的评判。",
      examples: ["一学年 180 天中缺勤 18 天", "每两周缺勤一天"],
      questionsToAsk: ["出勤遇到了什么困难？", "学校可以提供哪些支持？"],
    },
  },
  {
    match: /rubric/i,
    en: {
      explanation: "A list of the criteria a teacher uses to judge work, with a description of what good work looks like. Students should see it before they start.",
      examples: ["Clear explanation: 3 points", "Shows each step: 2 points"],
      questionsToAsk: ["Can I see the rubric before my child starts?", "Which criterion needs the most work?"],
    },
    es: {
      explanation: "Una lista de criterios que el maestro usa para evaluar el trabajo, con una descripción de cómo es un buen trabajo. Los estudiantes deben verla antes de empezar.",
      examples: ["Explicación clara: 3 puntos", "Muestra cada paso: 2 puntos"],
      questionsToAsk: ["¿Puedo ver la rúbrica antes de que empiece mi hijo/a?", "¿Qué criterio necesita más trabajo?"],
    },
    zh: {
      explanation: "老师评价作业所依据的标准清单，并说明好的作业是什么样的。学生应在开始前看到它。",
      examples: ["解释清晰：3 分", "展示每个步骤：2 分"],
      questionsToAsk: ["孩子开始前我能看到评分标准吗？", "哪一项最需要加强？"],
    },
  },
  {
    match: /exit ticket/i,
    en: {
      explanation: "A one- or two-question check at the end of a lesson. The teacher uses it to see who understood and who needs another look.",
      examples: ["Two maths questions before the bell", "A sentence explaining today's idea"],
      questionsToAsk: ["How did my child do on the exit ticket?", "What happens if they did not get it?"],
    },
    es: {
      explanation: "Una comprobación de una o dos preguntas al final de la clase. El maestro la usa para ver quién entendió y quién necesita repasar.",
      examples: ["Dos preguntas de matemáticas antes de salir", "Una frase que explique la idea del día"],
      questionsToAsk: ["¿Cómo le fue a mi hijo/a?", "¿Qué pasa si no lo entendió?"],
    },
    zh: {
      explanation: "课堂结束时的一两道检查题。老师用它了解谁理解了、谁需要再讲一遍。",
      examples: ["下课前的两道数学题", "用一句话解释今天学的概念"],
      questionsToAsk: ["我的孩子完成得怎么样？", "如果没懂，接下来会怎样？"],
    },
  },
  {
    match: /accommodation/i,
    en: {
      explanation: "A change in how a student is taught or tested, so a disability or need does not get in the way of showing what they know. The work itself is not made easier.",
      examples: ["Extra time", "Text read aloud"],
      questionsToAsk: ["Which accommodations does my child use?", "How do they help?"],
    },
    es: {
      explanation: "Un cambio en cómo se enseña o evalúa a un estudiante, para que una discapacidad o necesidad no le impida demostrar lo que sabe. El trabajo no se hace más fácil.",
      examples: ["Más tiempo", "Leer el texto en voz alta"],
      questionsToAsk: ["¿Qué adaptaciones usa mi hijo/a?", "¿Cómo le ayudan?"],
    },
    zh: {
      explanation: "在教学或考试方式上作出调整，使残障或特殊需求不妨碍学生展示所学。作业本身并不会因此变简单。",
      examples: ["延长时间", "朗读题目"],
      questionsToAsk: ["我的孩子使用了哪些便利措施？", "这些措施有什么帮助？"],
    },
  },
  {
    match: /English learner|\bELL\b|\bEL\b|multilingual/,
    en: {
      explanation: "A student who is still learning English. The school gives extra language support while they learn the same subjects as everyone else.",
      examples: ["Bilingual word lists", "A partner to talk through ideas with"],
      questionsToAsk: ["What language support is my child getting?", "How can we help at home in our home language?"],
    },
    es: {
      explanation: "Un estudiante que todavía está aprendiendo inglés. La escuela le da apoyo adicional de idioma mientras aprende las mismas materias que los demás.",
      examples: ["Listas de palabras bilingües", "Un compañero para conversar sobre las ideas"],
      questionsToAsk: ["¿Qué apoyo de idioma recibe mi hijo/a?", "¿Cómo podemos ayudar en casa en nuestro idioma?"],
    },
    zh: {
      explanation: "仍在学习英语的学生。学校在他们学习与其他同学相同科目的同时，提供额外的语言支持。",
      examples: ["双语词汇表", "一起讨论想法的伙伴"],
      questionsToAsk: ["我的孩子获得了哪些语言支持？", "我们在家可以用母语怎样帮助？"],
    },
  },
];

function explain(p: ExplainInput): Explanation {
  const text = asString(p.text);
  const locale: Locale = p.locale;
  const hits = GLOSSARY.filter((entry) => entry.match.test(text)).slice(0, 2);
  if (hits.length === 0) {
    return {
      explanation:
        "The offline demo provider cannot explain this text. With the Claude provider enabled, this returns a plain-language explanation in your language.",
      examples: [],
      questionsToAsk: [
        "What does this mean for my child?",
        "What can we do at home to help?",
      ],
    };
  }
  const parts = hits.map((entry) => entry[locale]);
  return {
    explanation: parts.map((part) => part.explanation).join(" "),
    examples: parts.flatMap((part) => part.examples),
    questionsToAsk: parts.flatMap((part) => part.questionsToAsk),
  };
}

/* ----------------------------------------------------------- announcement */

function announcement(p: AnnouncementInput): AnnouncementDraft {
  const topic = asString(p.topic, "School update").trim();
  const details = asString(p.details).trim();
  return {
    title: topic,
    body: `${details}\n\nPlease contact the school office if you have any questions.`.trim(),
  };
}

/* ---------------------------------------------------------------- provider */

const TOOLS: Record<BuiltInToolName, (payload: Record<string, unknown>) => unknown> = {
  lesson_plan: (payload) => lessonPlan(payload as unknown as LessonPlanInput),
  quiz: (payload) => quiz(payload as unknown as QuizInput),
  feedback: (payload) => feedback(payload as unknown as FeedbackInput),
  improve_message: (payload) => improveMessage(payload as unknown as ImproveMessageInput),
  translate: (payload) => translate(payload as unknown as TranslateInput),
  explain: (payload) => explain(payload as unknown as ExplainInput),
  announcement: (payload) => announcement(payload as unknown as AnnouncementInput),
};

const ALL_TOOLS: Record<ToolName, (payload: Record<string, unknown>) => unknown> = {
  ...TOOLS,
  ...DEMO_FEATURE_TOOLS,
};

export const demoProvider: AiProvider = {
  name: "demo",
  async tutorReply(input: TutorReplyInput): Promise<TutorReplyOutput> {
    return tutorReply(input);
  },
  async runTool(tool: ToolName, payload: Record<string, unknown>): Promise<ToolRunResult> {
    return { data: ALL_TOOLS[tool](payload), model: DEMO_MODEL };
  },
};
