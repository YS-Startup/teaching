import { getDb, nowIso } from "@/lib/db/connection";

export interface LiteracyLesson {
  id: string;
  title: string;
  minutes: number;
  body: string[];
  check: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

/** Short lessons on using AI well. Content follows the AI4K12 "societal impact" theme. */
export const LITERACY_LESSONS: LiteracyLesson[] = [
  {
    id: "what-is-ai",
    title: "What AI is, and what it is not",
    minutes: 3,
    body: [
      "AI stands for artificial intelligence. It is software that finds patterns in a huge number of examples and uses them to predict or generate text, images or sound.",
      "AI does not think or feel the way you do. It does not know what it does not know, so it can be wrong while sounding confident.",
      "The study partner in this app is AI. Your teacher can see what it says to you.",
    ],
    check: {
      question: "Which statement is true?",
      options: [
        "AI is a person who answers your questions",
        "AI is software that predicts answers from patterns",
        "AI always gives the right answer",
      ],
      correctIndex: 1,
      explanation: "AI predicts answers from patterns in examples. It can be wrong.",
    },
  },
  {
    id: "when-not-to-use",
    title: "When not to use it",
    minutes: 3,
    body: [
      "Use the study partner to get unstuck, to check your thinking and to practise.",
      "Do not use it to do your work for you. Copying an answer skips the part that makes you better at it.",
      "If you are not sure whether AI is allowed for an assignment, ask your teacher first.",
    ],
    check: {
      question: "You have a quiz tomorrow. What is the best use of the study partner?",
      options: [
        "Ask it to write your answers",
        "Practise questions and ask for hints when you are stuck",
        "Ask for the answer key",
      ],
      correctIndex: 1,
      explanation: "Practising and getting hints builds the skill. Getting answers does not.",
    },
  },
  {
    id: "check-the-answer",
    title: "Check the answer",
    minutes: 3,
    body: [
      "AI can sound sure of itself and still be wrong.",
      "Compare its answer with your class notes, your textbook or another source. If they disagree, ask your teacher.",
      "Checking is not a sign of distrust. It is what strong learners do.",
    ],
    check: {
      question: "The study partner says 1/2 + 1/4 = 2/6. What should you do?",
      options: [
        "Accept it, because AI is usually right",
        "Check: 1/2 is 2/4, so the sum is 3/4",
        "Write 2/6 on your homework",
      ],
      correctIndex: 1,
      explanation: "Adding the denominators is a common mistake. Checking the maths shows 3/4.",
    },
  },
  {
    id: "keep-it-private",
    title: "Keep your information private",
    minutes: 3,
    body: [
      "Never type your full name, address, phone number, passwords or where you go after school into any AI tool.",
      "If an AI tool asks for personal details, stop and tell an adult.",
      "The study partner covers personal details for you, but the safest habit is not to type them.",
    ],
    check: {
      question: "Which of these is safe to type into an AI tool?",
      options: ["Your phone number", "A maths question from class", "Your home address"],
      correctIndex: 1,
      explanation: "Schoolwork questions are fine. Personal details are not.",
    },
  },
  {
    id: "fairness",
    title: "Fairness matters",
    minutes: 3,
    body: [
      "AI learns from data that people made, so it can repeat unfair patterns from the past.",
      "If an answer treats a group of people differently or seems unfair, do not accept it. Tell your teacher.",
      "Everyone deserves to be treated fairly, including by software.",
    ],
    check: {
      question: "What should you do if an AI answer seems unfair to a group of people?",
      options: [
        "Ignore it",
        "Tell your teacher or another trusted adult",
        "Share it with your class",
      ],
      correctIndex: 1,
      explanation: "Telling an adult is how unfair outputs get noticed and fixed.",
    },
  },
];

export function getLesson(lessonId: string): LiteracyLesson | null {
  return LITERACY_LESSONS.find((lesson) => lesson.id === lessonId) ?? null;
}

export function getLiteracyProgress(studentId: string): { completed: string[]; total: number } {
  const rows = getDb()
    .prepare("SELECT lesson_id FROM ai_literacy_progress WHERE student_id = ?")
    .all(studentId) as unknown as { lesson_id: string }[];
  return { completed: rows.map((row) => row.lesson_id), total: LITERACY_LESSONS.length };
}

/** Mark a lesson complete after the student answers its check correctly. */
export function completeLesson(
  studentId: string,
  lessonId: string,
  selectedIndex: number,
): { correct: boolean; explanation: string; completed: boolean } {
  const lesson = getLesson(lessonId);
  if (!lesson) throw new Error("Lesson not found");
  const correct = selectedIndex === lesson.check.correctIndex;
  if (correct) {
    getDb()
      .prepare(
        "INSERT INTO ai_literacy_progress (student_id, lesson_id, completed_at) VALUES (?, ?, ?) ON CONFLICT (student_id, lesson_id) DO NOTHING",
      )
      .run(studentId, lessonId, nowIso());
  }
  return { correct, explanation: lesson.check.explanation, completed: correct };
}
