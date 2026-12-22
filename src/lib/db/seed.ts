import type { DatabaseSync } from "node:sqlite";
import { hashPassword } from "@/lib/auth/password";
import { demoModeEnabled } from "@/lib/demo";
import { addDays, lastSchoolDays, todayISO } from "@/lib/domain/dates";
import type {
  AttendanceStatus,
  Locale,
  Question,
  RubricCriterion,
  SchoolPolicy,
  SpaceGuardrails,
  SpaceProblem,
} from "@/lib/types";

/**
 * Fictional demo data for Maple Grove K-8 School. Dates are generated relative
 * to today so the demo is always current. The random parts use a fixed seed,
 * so every run produces the same school.
 */

export const DEMO_PASSWORD = "brightpath";
export const SCHOOL_ID = "sch_maple";

export const DEMO_ACCOUNTS = {
  student: "maya.lin@maplegrove.edu",
  teacher: "elena.rivera@maplegrove.edu",
  parent: "jordan.lin@example.com",
  leader: "sarah.chen@maplegrove.edu",
} as const;

const DEFAULT_POLICY: SchoolPolicy = {
  system: "cn-k12",
  tutorEnabledGrades: [4, 5, 6, 7],
  defaultSessionLimitMinutes: 20,
  retentionDays: 365,
  safeguardingLeadName: "Dr. Sarah Chen",
  safeguardingLeadEmail: DEMO_ACCOUNTS.leader,
  aiEnabled: true,
  approvedStatement:
    "BrightPath's AI study partner may be used only inside spaces a teacher has published. Teachers review every AI draft before it reaches students or families.",
};

const TEACHERS = [
  { id: "tch_rivera", name: "Elena Rivera", email: DEMO_ACCOUNTS.teacher },
  { id: "tch_okafor", name: "David Okafor", email: "david.okafor@maplegrove.edu" },
  { id: "tch_nair", name: "Priya Nair", email: "priya.nair@maplegrove.edu" },
  { id: "tch_becker", name: "Tom Becker", email: "tom.becker@maplegrove.edu" },
];

const STUDENTS: { id: string; name: string; grade: number; locale?: Locale }[] = [
  { id: "stu_aiden", name: "Aiden Brooks", grade: 4 },
  { id: "stu_sofia", name: "Sofia Martinez", grade: 4, locale: "es" },
  { id: "stu_noah", name: "Noah Kim", grade: 4 },
  { id: "stu_amara", name: "Amara Osei", grade: 4 },
  { id: "stu_chloe", name: "Chloe Dubois", grade: 4 },
  { id: "stu_lucas", name: "Lucas Petrov", grade: 4 },
  { id: "stu_maya", name: "Maya Lin", grade: 5 },
  { id: "stu_ethan", name: "Ethan Wright", grade: 5 },
  { id: "stu_zara", name: "Zara Ahmed", grade: 5 },
  { id: "stu_mateo", name: "Mateo Cruz", grade: 5 },
  { id: "stu_hannah", name: "Hannah Novak", grade: 5 },
  { id: "stu_kai", name: "Kai Nakamura", grade: 5 },
  { id: "stu_priya", name: "Priya Patel", grade: 6 },
  { id: "stu_owen", name: "Owen Gallagher", grade: 6 },
  { id: "stu_fatima", name: "Fatima Hassan", grade: 6 },
  { id: "stu_daniel", name: "Daniel Torres", grade: 6 },
  { id: "stu_ruby", name: "Ruby Chen", grade: 6, locale: "zh" },
  { id: "stu_ibrahim", name: "Ibrahim Diallo", grade: 6 },
  { id: "stu_leo", name: "Leo Lin", grade: 7 },
  { id: "stu_ava", name: "Ava Robinson", grade: 7 },
  { id: "stu_marcus", name: "Marcus Johnson", grade: 7 },
  { id: "stu_elena", name: "Elena Popov", grade: 7 },
  { id: "stu_samira", name: "Samira Khan", grade: 7 },
  { id: "stu_jack", name: "Jack O'Brien", grade: 7 },
];

const PARENTS = [
  {
    id: "par_jordan",
    name: "Jordan Lin",
    email: DEMO_ACCOUNTS.parent,
    children: ["stu_maya", "stu_leo"],
    locale: "en" as Locale,
  },
  {
    id: "par_rosa",
    name: "Rosa Martinez",
    email: "rosa.martinez@example.com",
    children: ["stu_sofia"],
    locale: "es" as Locale,
  },
  {
    id: "par_amina",
    name: "Amina Ahmed",
    email: "amina.ahmed@example.com",
    children: ["stu_zara"],
    locale: "en" as Locale,
  },
  {
    id: "par_kenji",
    name: "Kenji Kim",
    email: "kenji.kim@example.com",
    children: ["stu_noah"],
    locale: "en" as Locale,
  },
  {
    id: "par_wei",
    name: "Wei Chen",
    email: "wei.chen@example.com",
    children: ["stu_ruby"],
    locale: "zh" as Locale,
  },
  {
    id: "par_fatou",
    name: "Fatou Diallo",
    email: "fatou.diallo@example.com",
    children: ["stu_ibrahim"],
    locale: "en" as Locale,
  },
];

const LEADER = { id: "ldr_chen", name: "Dr. Sarah Chen", email: DEMO_ACCOUNTS.leader };

const CLASSES = [
  { id: "cls_g5math", name: "Grade 5 Math", subject: "Math", grade: 5, teacher: "tch_rivera", room: "204", period: "1" },
  { id: "cls_g5sci", name: "Grade 5 Science", subject: "Science", grade: 5, teacher: "tch_rivera", room: "204", period: "3" },
  { id: "cls_g5ela", name: "Grade 5 Reading & Writing", subject: "ELA", grade: 5, teacher: "tch_okafor", room: "118", period: "2" },
  { id: "cls_g4ela", name: "Grade 4 Reading & Writing", subject: "ELA", grade: 4, teacher: "tch_okafor", room: "118", period: "1" },
  { id: "cls_g7math", name: "Grade 7 Math", subject: "Math", grade: 7, teacher: "tch_nair", room: "302", period: "2" },
  { id: "cls_g6math", name: "Grade 6 Math", subject: "Math", grade: 6, teacher: "tch_nair", room: "302", period: "4" },
  { id: "cls_g7ss", name: "Grade 7 Social Studies", subject: "Social Studies", grade: 7, teacher: "tch_becker", room: "210", period: "3" },
  { id: "cls_g6ss", name: "Grade 6 Social Studies", subject: "Social Studies", grade: 6, teacher: "tch_becker", room: "210", period: "1" },
  { id: "cls_g4math", name: "Grade 4 Math", subject: "Math", grade: 4, teacher: "tch_becker", room: "210", period: "4" },
];

/** Program groups used only for equity breakdowns, never as risk inputs. */
const GROUPS: Record<string, string[]> = {
  ELL: ["stu_sofia", "stu_zara", "stu_mateo", "stu_fatima", "stu_ibrahim", "stu_samira"],
  SPED: ["stu_noah", "stu_chloe", "stu_owen"],
  FRPL: ["stu_aiden", "stu_noah", "stu_chloe", "stu_mateo", "stu_fatima", "stu_ibrahim", "stu_marcus"],
};

/** Days missed, as indices into the 60 school days (0 = oldest). */
const ABSENCES: Record<string, number[]> = {
  stu_noah: [3, 8, 12, 17, 20, 25, 29, 33, 38, 44, 57, 58, 59],
  stu_ibrahim: [5, 11, 16, 22, 27, 34, 40, 47, 53, 59],
  stu_chloe: [4, 13, 19, 26, 31, 39, 45, 55],
  stu_marcus: [6, 15, 24, 35, 48],
  stu_jack: [9, 21, 30, 42, 51],
  stu_owen: [14, 36],
  stu_aiden: [2, 28],
  stu_maya: [18],
  stu_leo: [10, 41],
  stu_sofia: [7, 23, 37, 50],
  stu_ethan: [32],
  stu_zara: [12],
  stu_kai: [46],
};
const EXCUSED: Record<string, number[]> = {
  stu_maya: [18],
  stu_leo: [10],
  stu_sofia: [7, 23],
  stu_noah: [3, 8],
};
const LATES: Record<string, number[]> = {
  stu_maya: [33],
  stu_marcus: [2, 19, 27, 44, 52],
  stu_jack: [5, 16, 29, 40, 56],
  stu_noah: [10, 30],
  stu_ibrahim: [20, 45],
  stu_ethan: [14, 49],
};

const NEXT_STEPS = [
  "keep writing each step so the reasoning is easy to follow.",
  "explain one answer out loud at home, in your own words.",
  "check the units or the key words before answering.",
  "draw a quick picture or number line for the next problem.",
  "ask for a hint before giving up on a hard item.",
];

function emailFor(name: string): string {
  return `${name.toLowerCase().replace(/['.]/g, "").replace(/\s+/g, ".")}@maplegrove.edu`;
}

function mc(
  id: string,
  prompt: string,
  options: string[],
  correctIndex: number,
  hint: string,
  explanation: string,
  points = 1,
): Question {
  return { id, type: "multiple_choice", prompt, points, options, correctIndex, hint, explanation };
}

function sa(
  id: string,
  prompt: string,
  acceptedAnswers: string[],
  hint: string,
  explanation: string,
  points = 2,
): Question {
  return { id, type: "short_answer", prompt, points, acceptedAnswers, hint, explanation };
}

const RUBRIC: RubricCriterion[] = [
  { id: "understanding", criterion: "Understanding", lookFor: "Explains the idea in own words." },
  { id: "working", criterion: "Working shown", lookFor: "Shows each step, not only the result." },
  { id: "accuracy", criterion: "Accuracy", lookFor: "Computes or names correctly." },
];

interface AssignmentSeed {
  id: string;
  classId: string;
  title: string;
  description: string;
  dueInDays: number;
  questions: Question[];
  /** Whether students have already submitted (past assignments). */
  completed: boolean;
}

const ASSIGNMENTS: AssignmentSeed[] = [
  {
    id: "asg_frac_add",
    classId: "cls_g5math",
    title: "Adding fractions with unlike denominators",
    description: "Find a common denominator, then add. Show each step.",
    dueInDays: 2,
    completed: false,
    questions: [
      mc("q1", "What is 1/2 + 1/4?", ["3/4", "2/6", "1/6", "2/4"], 0, "Rewrite 1/2 as fourths.", "1/2 = 2/4, and 2/4 + 1/4 = 3/4."),
      mc("q2", "What is 1/3 + 1/6?", ["1/2", "2/9", "2/6", "1/9"], 0, "Rewrite 1/3 as sixths.", "1/3 = 2/6, and 2/6 + 1/6 = 3/6 = 1/2."),
      sa("q3", "What is 3/4 − 1/4? Write your answer as a fraction.", ["1/2", "2/4"], "The denominators match, so subtract the numerators.", "3/4 − 1/4 = 2/4 = 1/2."),
      sa("q4", "A recipe needs 2/3 cup of flour. How much is needed for a double batch? Write your answer as a fraction.", ["4/3", "1 1/3", "1 and 1/3"], "Double means add the amount to itself: 2/3 + 2/3.", "2/3 + 2/3 = 4/3, which is 1 1/3."),
    ],
  },
  {
    id: "asg_frac_equiv",
    classId: "cls_g5math",
    title: "Equivalent fractions",
    description: "Name fractions that are equal in value.",
    dueInDays: -6,
    completed: true,
    questions: [
      mc("q1", "Which fraction is equivalent to 2/3?", ["4/6", "3/6", "2/6", "6/4"], 0, "Multiply the numerator and denominator by the same number.", "2/3 × 2/2 = 4/6."),
      mc("q2", "Which fraction is equivalent to 3/4?", ["6/8", "4/8", "6/4", "3/8"], 0, "Multiply both parts by 2.", "3/4 × 2/2 = 6/8."),
      sa("q3", "Write 5/10 in simplest form.", ["1/2"], "What number divides both 5 and 10?", "5/10 = 1/2."),
    ],
  },
  {
    id: "asg_frac_word",
    classId: "cls_g5math",
    title: "Fraction word problems",
    description: "Read carefully, draw a picture if it helps, and show your working.",
    dueInDays: 6,
    completed: false,
    questions: [
      mc("q1", "A pizza is cut into 8 slices. Sam eats 3 and Alex eats 2. What fraction is left?", ["3/8", "5/8", "2/8", "1/2"], 0, "First find how many slices were eaten.", "8 − 5 = 3 slices left, so 3/8."),
      sa("q2", "A ribbon is 1 metre long. Jo cuts off 1/4 metre, then 1/2 metre. How much is left? Write your answer as a fraction.", ["1/4"], "Add the two pieces cut off: 1/4 + 1/2.", "1/4 + 1/2 = 3/4, so 1 − 3/4 = 1/4."),
      mc("q3", "Which is greater: 2/5 or 1/2?", ["1/2", "2/5", "They are equal", "Cannot tell"], 0, "Rewrite 1/2 as fifths, or compare both to 0.5.", "1/2 = 0.5 and 2/5 = 0.4, so 1/2 is greater."),
    ],
  },
  {
    id: "asg_food_chains",
    classId: "cls_g5sci",
    title: "Food chains and energy",
    description: "How energy moves through an ecosystem.",
    dueInDays: 3,
    completed: false,
    questions: [
      mc("q1", "In a food chain, which organisms get energy directly from the Sun?", ["Producers", "Consumers", "Decomposers", "Predators"], 0, "Think about which organisms make their own food.", "Producers such as plants make food using sunlight."),
      mc("q2", "What happens to the rest of a food chain if the producers disappear?", ["It collapses, because producers are the energy source", "Nothing changes", "Only the predators are affected", "Decomposers grow"], 0, "Where does the energy for every other level come from?", "Every other level depends on the energy producers capture."),
      sa("q3", "Name one decomposer.", ["fungi", "fungus", "mushroom", "mushrooms", "bacteria", "worm", "worms", "earthworm", "earthworms"], "Think of something that breaks down dead leaves or wood.", "Fungi and bacteria are common decomposers."),
    ],
  },
  {
    id: "asg_eco_vocab",
    classId: "cls_g5sci",
    title: "Ecosystem vocabulary",
    description: "Match each word to its meaning.",
    dueInDays: -8,
    completed: true,
    questions: [
      mc("q1", "A species with too few members to replace itself is called…", ["endangered", "invasive", "a producer", "a decomposer"], 0, "The word describes a species at risk of disappearing.", "A species at risk of extinction is endangered."),
      mc("q2", "An organism that eats plants is a…", ["herbivore", "carnivore", "decomposer", "producer"], 0, "Think of the Latin root for plants.", "Herbivores eat plants."),
      sa("q3", "What do we call a place where an organism lives?", ["habitat", "a habitat"], "It starts with the letter h.", "A habitat is where an organism lives."),
    ],
  },
  {
    id: "asg_main_idea",
    classId: "cls_g5ela",
    title: "Finding the main idea",
    description: "Read the short article, then answer.",
    dueInDays: 1,
    completed: false,
    questions: [
      mc("q1", "What is the main idea of a paragraph?", ["What the paragraph is mostly about", "The first sentence", "A detail the author likes", "The longest sentence"], 0, "Ask which choice covers every sentence, not just one.", "The main idea is the point the whole paragraph supports."),
      mc("q2", "Which detail best supports the main idea “Regular sleep improves learning”?", ["Students who slept nine hours scored higher on a memory test", "The school has new beds", "Sleep is boring", "The test was on Monday"], 0, "Look for the detail that connects sleep to learning.", "The memory-test result is evidence that sleep helps learning."),
      mc("q3", "Where can you often find the main idea of a non-fiction article?", ["In the title, heading or first paragraph", "Only in the last word", "In the page number", "Nowhere"], 0, "Writers often state the point before the details.", "Titles, headings and opening paragraphs often state the main idea."),
    ],
  },
  {
    id: "asg_summary",
    classId: "cls_g5ela",
    title: "Writing a summary",
    description: "Summarise a text in three sentences.",
    dueInDays: -5,
    completed: true,
    questions: [
      mc("q1", "A good summary should…", ["give the main points in your own words", "copy the whole text", "list every detail", "add a new ending"], 0, "Think about what a reader who has not read the text needs.", "A summary gives the main points in your own words."),
      mc("q2", "How long is a three-sentence summary of a one-page text?", ["Three sentences", "Three pages", "One word", "The same length as the text"], 0, "The length is in the name.", "A three-sentence summary is three sentences."),
      sa("q3", "Which word means “to leave out details”?", ["omit", "include", "repeat", "expand"], "It starts with the letter o.", "To omit is to leave out."),
    ],
  },
  {
    id: "asg_g4_main",
    classId: "cls_g4ela",
    title: "Main idea and details",
    description: "Find the sentence that tells what the story is mostly about.",
    dueInDays: 4,
    completed: false,
    questions: [
      mc("q1", "A detail that supports the main idea is…", ["a fact or example that shows the idea is true", "the page number", "the title only", "a random sentence"], 0, "Which choice helps prove the idea?", "Supporting details are facts or examples."),
      mc("q2", "What is the main idea of a story about a dog who learns to fetch?", ["The dog learns a new skill through practice", "Dogs have fur", "The park is green", "It rained on Tuesday"], 0, "Pick the choice that covers the whole story.", "The story is mostly about the dog learning to fetch."),
    ],
  },
  {
    id: "asg_linear",
    classId: "cls_g7math",
    title: "Solving linear equations",
    description: "Solve for x. Show both steps.",
    dueInDays: 2,
    completed: false,
    questions: [
      mc("q1", "Solve 2x + 3 = 11.", ["4", "7", "14", "5"], 0, "Undo the + 3 first, then divide by 2.", "2x = 8, so x = 4."),
      mc("q2", "Which equation has x = 5 as its solution?", ["x + 4 = 9", "2x = 14", "x − 5 = 10", "3x = 18"], 0, "Substitute 5 for x in each equation.", "5 + 4 = 9."),
      sa("q3", "Solve 3x = 21. Write just the number.", ["7"], "Divide both sides by 3.", "21 ÷ 3 = 7."),
      mc("q4", "What is the first step to solve 4x − 2 = 10?", ["Add 2 to both sides", "Divide by 10", "Subtract 4", "Multiply by 2"], 0, "Undo the operation that is farthest from x.", "Adding 2 to both sides gives 4x = 12."),
    ],
  },
  {
    id: "asg_two_step",
    classId: "cls_g7math",
    title: "Two-step equations",
    description: "Practise the order of steps.",
    dueInDays: -7,
    completed: true,
    questions: [
      mc("q1", "Solve 5x − 4 = 21.", ["5", "3", "17", "25"], 0, "Add 4 to both sides, then divide by 5.", "5x = 25, so x = 5."),
      sa("q2", "Solve x/2 + 1 = 4. Write just the number.", ["6"], "Subtract 1, then multiply by 2.", "x/2 = 3, so x = 6."),
    ],
  },
  {
    id: "asg_ratios",
    classId: "cls_g6math",
    title: "Ratios and rates",
    description: "Write ratios in simplest form.",
    dueInDays: 5,
    completed: false,
    questions: [
      mc("q1", "What is 6:8 in simplest form?", ["3:4", "6:8", "2:3", "4:3"], 0, "Divide both numbers by their greatest common factor.", "6:8 ÷ 2 = 3:4."),
      sa("q2", "A car travels 120 km in 2 hours. What is its speed in km per hour? Write just the number.", ["60"], "Divide the distance by the time.", "120 ÷ 2 = 60."),
    ],
  },
  {
    id: "asg_primary",
    classId: "cls_g7ss",
    title: "Reading a primary source",
    description: "Who wrote it, when, and why it matters.",
    dueInDays: 3,
    completed: false,
    questions: [
      mc("q1", "A primary source is…", ["a record made by someone who was there", "a textbook written later", "a movie about the event", "an encyclopedia entry"], 0, "Think about who made the record and when.", "A primary source is created by a witness or participant."),
      mc("q2", "Why do historians check the author's point of view?", ["It shapes what the source says and leaves out", "It tells the page count", "It proves the source is false", "It is not important"], 0, "What might an author notice or miss?", "Point of view shapes what is included and how it is described."),
    ],
  },
  {
    id: "asg_ancient",
    classId: "cls_g6ss",
    title: "Ancient civilizations: geography",
    description: "How rivers and land shaped early societies.",
    dueInDays: 4,
    completed: false,
    questions: [
      mc("q1", "Why did early civilizations grow along rivers?", ["Rivers gave water for crops and a way to travel", "Rivers were warm", "Rivers had no floods", "Rivers were dry"], 0, "Think about what a growing society needs.", "Rivers provide water, fertile soil and transport."),
      mc("q2", "A civilization is…", ["a complex society with cities, laws and shared culture", "a single village", "a mountain range", "a trading trip"], 0, "Which choice describes a developed society?", "Civilizations have cities, organised government and shared culture."),
    ],
  },
  {
    id: "asg_g4_mult",
    classId: "cls_g4math",
    title: "Multi-digit multiplication",
    description: "Multiply using place value.",
    dueInDays: 3,
    completed: false,
    questions: [
      mc("q1", "What is 24 × 3?", ["72", "62", "27", "64"], 0, "Multiply the ones first, then the tens.", "20 × 3 = 60 and 4 × 3 = 12, so 72."),
      sa("q2", "What is 15 × 4? Write just the number.", ["60"], "10 × 4 = 40 and 5 × 4 = 20.", "40 + 20 = 60."),
    ],
  },
];

const GUARDRAILS_STRICT: SpaceGuardrails = {
  noDirectAnswers: true,
  workedExampleAfterAttempt: true,
  maxHintLevel: 3,
};
const GUARDRAILS_HINTS_ONLY: SpaceGuardrails = {
  noDirectAnswers: true,
  workedExampleAfterAttempt: false,
  maxHintLevel: 2,
};

const SPACES: {
  id: string;
  classId: string;
  title: string;
  topic: string;
  instructions: string;
  guardrails: SpaceGuardrails;
  limit: number;
  active: number;
  problems: SpaceProblem[];
}[] = [
  {
    id: "spc_fractions",
    classId: "cls_g5math",
    title: "Fractions: adding with unlike denominators",
    topic: "adding fractions with unlike denominators",
    instructions: "Ask the student to find a common denominator before adding. Use the pizza example if they need a picture.",
    guardrails: GUARDRAILS_STRICT,
    limit: 20,
    active: 1,
    problems: [
      {
        id: "p1",
        prompt: "What is 1/2 + 1/4?",
        keywords: ["1/2 + 1/4", "1/2+1/4", "half plus a quarter", "add 1/2 and 1/4"],
        hints: ["Rewrite 1/2 so that it has a denominator of 4.", "How many fourths are in one half?"],
        steps: ["1/2 = 2/4, because 2/4 is the same amount as 1/2.", "2/4 + 1/4 = 3/4."],
        answer: "3/4",
      },
      {
        id: "p2",
        prompt: "What is 1/3 + 1/6?",
        keywords: ["1/3 + 1/6", "1/3+1/6", "third plus a sixth"],
        hints: ["Rewrite 1/3 so that it has a denominator of 6.", "How many sixths are in one third?"],
        steps: ["1/3 = 2/6.", "2/6 + 1/6 = 3/6, and 3/6 simplifies to 1/2."],
        answer: "1/2",
      },
      {
        id: "p3",
        prompt: "What is 2/3 + 1/4?",
        keywords: ["2/3 + 1/4", "2/3+1/4", "two thirds plus a quarter"],
        hints: ["Find the least common denominator of 3 and 4.", "Rewrite both fractions with a denominator of 12."],
        steps: ["2/3 = 8/12 and 1/4 = 3/12.", "8/12 + 3/12 = 11/12."],
        answer: "11/12",
      },
    ],
  },
  {
    id: "spc_ecosystems",
    classId: "cls_g5sci",
    title: "Food chains and energy",
    topic: "food chains and energy flow in ecosystems",
    instructions: "Use the meadow example. Do not give the full answer; this space is for hints only.",
    guardrails: GUARDRAILS_HINTS_ONLY,
    limit: 15,
    active: 1,
    problems: [
      {
        id: "p1",
        prompt: "In a food chain, which organisms get energy directly from the Sun?",
        keywords: ["directly from the sun", "energy from the sun", "which organisms", "sun"],
        hints: ["Think about which organisms make their own food.", "Plants make food using sunlight. What is the word for that?"],
        steps: ["Producers such as plants make their own food using sunlight.", "Consumers get energy by eating producers or other consumers."],
        answer: "producers",
      },
      {
        id: "p2",
        prompt: "What happens to a food chain if the producers disappear?",
        keywords: ["producers disappear", "if the producers", "food chain if"],
        hints: ["Where does the energy for every other level come from?", "If the first level is gone, who has nothing to eat?"],
        steps: ["Producers are the energy source for the whole chain.", "Without producers, consumers have no energy, so the chain collapses."],
        answer: "it collapses",
      },
    ],
  },
  {
    id: "spc_mainidea",
    classId: "cls_g5ela",
    title: "Finding the main idea",
    topic: "finding the main idea of a text",
    instructions: "Ask the student to say what the text is mostly about in ten words or fewer before giving any hint.",
    guardrails: GUARDRAILS_STRICT,
    limit: 20,
    active: 1,
    problems: [
      {
        id: "p1",
        prompt: "What is the main idea of a paragraph?",
        keywords: ["main idea of a paragraph", "what is the main idea", "main idea"],
        hints: ["Ask which choice covers every sentence, not just one.", "A detail is small. The main idea is what the whole paragraph is about."],
        steps: ["Read each sentence and ask what it adds.", "The sentence that all the others support is the main idea."],
        answer: "what the paragraph is mostly about",
      },
    ],
  },
  {
    id: "spc_equations",
    classId: "cls_g7math",
    title: "Solving linear equations",
    topic: "solving linear equations",
    instructions: "Ask what operation is farthest from x and undo it first.",
    guardrails: GUARDRAILS_STRICT,
    limit: 25,
    active: 1,
    problems: [
      {
        id: "p1",
        prompt: "Solve 2x + 3 = 11.",
        keywords: ["2x + 3 = 11", "2x+3=11", "2x + 3"],
        hints: ["Undo the + 3 first.", "After subtracting 3, you have 2x = 8. What next?"],
        steps: ["Subtract 3 from both sides: 2x = 8.", "Divide both sides by 2: x = 4."],
        answer: "4",
      },
      {
        id: "p2",
        prompt: "Solve 4x − 2 = 10.",
        keywords: ["4x - 2 = 10", "4x-2=10", "4x − 2"],
        hints: ["Add 2 to both sides first.", "After adding 2, you have 4x = 12."],
        steps: ["Add 2 to both sides: 4x = 12.", "Divide both sides by 4: x = 3."],
        answer: "3",
      },
    ],
  },
  {
    id: "spc_g4math",
    classId: "cls_g4math",
    title: "Multiplication facts",
    topic: "multi-digit multiplication",
    instructions: "Ask the student to split the number into tens and ones before multiplying.",
    guardrails: GUARDRAILS_HINTS_ONLY,
    limit: 15,
    active: 1,
    problems: [
      {
        id: "p1",
        prompt: "What is 24 × 3?",
        keywords: ["24 x 3", "24 × 3", "24 times 3", "24*3"],
        hints: ["Split 24 into 20 and 4.", "What is 20 × 3, and what is 4 × 3?"],
        steps: ["20 × 3 = 60.", "4 × 3 = 12, and 60 + 12 = 72."],
        answer: "72",
      },
    ],
  },
  {
    id: "spc_mult_draft",
    classId: "cls_g5math",
    title: "Multiplication review (not open yet)",
    topic: "multi-digit multiplication",
    instructions: "Draft space for next week.",
    guardrails: GUARDRAILS_HINTS_ONLY,
    limit: 15,
    active: 0,
    problems: [],
  },
];

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isoAgo(days: number, hours = 0): string {
  return new Date(Date.now() - days * 86_400_000 - hours * 3_600_000).toISOString();
}

function isoAhead(days: number, hour = 15, minute = 30): string {
  const date = addDays(todayISO(), days);
  return `${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`;
}

function seed(db: DatabaseSync): void {
  const now = new Date().toISOString();
  const today = todayISO();
  const days = lastSchoolDays(60, today);
  const random = mulberry32(20261219);
  const passwordHash = hashPassword(DEMO_PASSWORD);

  const insertUser = db.prepare(
    "INSERT INTO users (id, school_id, sourced_id, email, password_hash, name, role, grade_level, locale, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const insertClass = db.prepare(
    "INSERT INTO classes (id, school_id, sourced_id, name, subject, grade_level, teacher_id, room, period) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const insertEnrollment = db.prepare("INSERT INTO enrollments (class_id, student_id) VALUES (?, ?)");
  const insertGuardian = db.prepare(
    "INSERT INTO guardian_links (parent_id, student_id, relationship, is_primary) VALUES (?, ?, ?, 1)",
  );
  const insertGroup = db.prepare("INSERT INTO student_groups (student_id, group_name) VALUES (?, ?)");
  const insertAttendance = db.prepare(
    "INSERT INTO attendance (student_id, date, status, note) VALUES (?, ?, ?, ?)",
  );
  const insertAssignment = db.prepare(
    "INSERT INTO assignments (id, class_id, title, description, subject, due_date, status, created_by, ai_generated, questions_json, rubric_json, created_at) VALUES (?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, ?, ?)",
  );
  const insertSubmission = db.prepare(
    "INSERT INTO submissions (id, assignment_id, student_id, answers_json, status, submitted_at, score, max_score, feedback, feedback_status, ai_draft, graded_by, graded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const insertSpace = db.prepare(
    "INSERT INTO tutor_spaces (id, class_id, title, topic, instructions, guardrails_json, problems_json, time_limit_minutes, active, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const insertSession = db.prepare(
    "INSERT INTO tutor_sessions (id, space_id, student_id, status, started_at, last_activity_at, ended_at, message_count, offload_attempts, help_requested, solutions_shown, duration_seconds) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const insertTutorMessage = db.prepare(
    "INSERT INTO tutor_messages (id, session_id, role, content, meta_json, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  );
  const insertMessage = db.prepare(
    "INSERT INTO messages (id, school_id, sender_id, recipient_id, student_id, subject, body, translated_body, source_locale, target_locale, ai_assisted, read_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const insertAnnouncement = db.prepare(
    "INSERT INTO announcements (id, school_id, author_id, audience, title, body, translations_json, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const insertEvent = db.prepare(
    "INSERT INTO events (id, school_id, title, starts_at, ends_at, location, audience) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  const insertAlert = db.prepare(
    "INSERT INTO safety_alerts (id, school_id, student_id, session_id, category, severity, excerpt, status, created_at, handled_by, handled_at, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const insertAudit = db.prepare(
    "INSERT INTO ai_audit_log (id, school_id, actor_id, actor_role, feature, provider, model, status, summary, flags_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const insertConsent = db.prepare(
    "INSERT INTO consents (student_id, scope, status, updated_by, updated_at) VALUES (?, 'ai_tutor', ?, ?, ?)",
  );
  const insertIntervention = db.prepare(
    "INSERT INTO interventions (id, student_id, tier, goal, strategy, status, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );

  // School and people
  db.prepare(
    "INSERT INTO schools (id, name, timezone, policy_json, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(SCHOOL_ID, "Maple Grove K-8 School", "America/Los_Angeles", JSON.stringify(DEFAULT_POLICY), now);

  for (const teacher of TEACHERS) {
    insertUser.run(teacher.id, SCHOOL_ID, `sis-${teacher.id}`, teacher.email, passwordHash, teacher.name, "teacher", null, "en", now);
  }
  for (const student of STUDENTS) {
    insertUser.run(student.id, SCHOOL_ID, `sis-${student.id}`, emailFor(student.name), passwordHash, student.name, "student", student.grade, student.locale ?? "en", now);
  }
  for (const parent of PARENTS) {
    insertUser.run(parent.id, SCHOOL_ID, `sis-${parent.id}`, parent.email, passwordHash, parent.name, "parent", null, parent.locale, now);
    for (const child of parent.children) insertGuardian.run(parent.id, child, "Parent");
  }
  insertUser.run(LEADER.id, SCHOOL_ID, `sis-${LEADER.id}`, LEADER.email, passwordHash, LEADER.name, "leader", null, "en", now);

  // Classes and enrolment
  const studentsByGrade = new Map<number, string[]>();
  for (const student of STUDENTS) {
    studentsByGrade.set(student.grade, [...(studentsByGrade.get(student.grade) ?? []), student.id]);
  }
  for (const cls of CLASSES) {
    insertClass.run(cls.id, SCHOOL_ID, `sis-${cls.id}`, cls.name, cls.subject, cls.grade, cls.teacher, cls.room, cls.period);
    for (const studentId of studentsByGrade.get(cls.grade) ?? []) {
      insertEnrollment.run(cls.id, studentId);
    }
  }

  for (const [group, members] of Object.entries(GROUPS)) {
    for (const studentId of members) insertGroup.run(studentId, group);
  }

  // Attendance: 60 school days
  for (const student of STUDENTS) {
    const absent = new Set(ABSENCES[student.id] ?? []);
    const excused = new Set(EXCUSED[student.id] ?? []);
    const late = new Set(LATES[student.id] ?? []);
    days.forEach((date, index) => {
      let status: AttendanceStatus = "present";
      if (absent.has(index)) status = excused.has(index) ? "excused" : "absent";
      else if (late.has(index)) status = "late";
      insertAttendance.run(student.id, date, status, null);
    });
  }

  // Assignments and submissions
  for (const assignment of ASSIGNMENTS) {
    const cls = CLASSES.find((item) => item.id === assignment.classId)!;
    const dueDate = addDays(today, assignment.dueInDays);
    const maxScore = assignment.questions.reduce((sum, question) => sum + question.points, 0);
    insertAssignment.run(
      assignment.id,
      assignment.classId,
      assignment.title,
      assignment.description,
      cls.subject,
      dueDate,
      cls.teacher,
      0,
      JSON.stringify(assignment.questions),
      JSON.stringify(RUBRIC),
      isoAgo(14),
    );
    const students = studentsByGrade.get(cls.grade) ?? [];
    for (const studentId of students) {
      const answers: Record<string, string> = {};
      const firstName = STUDENTS.find((student) => student.id === studentId)!.name.split(" ")[0];
      if (assignment.completed) {
        // Everyone has submitted; scores vary by a fixed pattern.
        let correct = 0;
        assignment.questions.forEach((question, index) => {
          const isRight = random() < (studentId === "stu_maya" || studentId === "stu_leo" ? 0.85 : 0.72);
          if (question.type === "multiple_choice") {
            const choice = isRight ? question.correctIndex! : (question.correctIndex! + 1) % question.options!.length;
            answers[question.id] = String(choice);
          } else {
            answers[question.id] = isRight ? question.acceptedAnswers![0] ?? "My answer" : "Not sure";
          }
          if (isRight) correct += question.points;
        });
        const feedback = `${firstName} showed a good understanding of ${assignment.title.toLowerCase()}. Next step: ${NEXT_STEPS[Math.floor(random() * NEXT_STEPS.length)]}`;
        insertSubmission.run(
          `sub_${assignment.id}_${studentId}`,
          assignment.id,
          studentId,
          JSON.stringify(answers),
          "graded",
          isoAgo(Math.abs(assignment.dueInDays) + 1),
          correct,
          maxScore,
          feedback,
          "approved",
          null,
          cls.teacher,
          isoAgo(Math.abs(assignment.dueInDays)),
        );
      } else if (studentId === "stu_maya" || studentId === "stu_leo") {
        // The demo students have not started these yet.
        insertSubmission.run(
          `sub_${assignment.id}_${studentId}`,
          assignment.id,
          studentId,
          "{}",
          "assigned",
          null,
          null,
          maxScore,
          null,
          "none",
          null,
          null,
          null,
        );
      } else {
        const roll = random();
        if (roll < 0.55) {
          // Submitted, waiting for the teacher.
          assignment.questions.forEach((question) => {
            answers[question.id] =
              question.type === "multiple_choice"
                ? String(random() < 0.7 ? question.correctIndex! : (question.correctIndex! + 1) % question.options!.length)
                : question.acceptedAnswers![0] ?? "My answer";
          });
          insertSubmission.run(
            `sub_${assignment.id}_${studentId}`,
            assignment.id,
            studentId,
            JSON.stringify(answers),
            "submitted",
            isoAgo(1, Math.floor(random() * 6)),
            null,
            maxScore,
            null,
            "none",
            null,
            null,
            null,
          );
        } else if (roll < 0.8) {
          insertSubmission.run(
            `sub_${assignment.id}_${studentId}`,
            assignment.id,
            studentId,
            "{}",
            "assigned",
            null,
            null,
            maxScore,
            null,
            "none",
            null,
            null,
            null,
          );
        } else {
          // Graded by the teacher, with an AI draft waiting for review.
          let correct = 0;
          assignment.questions.forEach((question) => {
            const isRight = random() < 0.7;
            if (question.type === "multiple_choice") {
              answers[question.id] = String(isRight ? question.correctIndex! : (question.correctIndex! + 1) % question.options!.length);
            } else {
              answers[question.id] = isRight ? question.acceptedAnswers![0] ?? "My answer" : "Not sure";
            }
            if (isRight) correct += question.points;
          });
          const draft = `${firstName} answered ${assignment.questions.length - 1} of ${assignment.questions.length} items correctly, including “${assignment.questions[0].prompt}”. Next step: revisit “${assignment.questions[1].prompt}”. ${assignment.questions[1].hint ?? ""}`.trim();
          insertSubmission.run(
            `sub_${assignment.id}_${studentId}`,
            assignment.id,
            studentId,
            JSON.stringify(answers),
            "graded",
            isoAgo(1, 5),
            correct,
            maxScore,
            null,
            "draft",
            draft,
            null,
            null,
          );
        }
      }
    }
  }

  // AI-use statements on a few submissions: one saying none was used, one describing real use,
  // and one on work that is still waiting for the demo teacher to grade.
  const setAiUseNote = db.prepare("UPDATE submissions SET ai_use_note = ? WHERE id = ?");
  setAiUseNote.run("None. I worked it out on my own.", "sub_asg_frac_equiv_stu_maya");
  setAiUseNote.run(
    "I asked the study partner what a producer is, then wrote the answers in my own words.",
    "sub_asg_eco_vocab_stu_maya",
  );
  const waiting = db
    .prepare(
      `SELECT s.id FROM submissions s
       JOIN assignments a ON a.id = s.assignment_id
       JOIN classes c ON c.id = a.class_id
       WHERE s.status = 'submitted' AND c.teacher_id = ?
       ORDER BY s.id LIMIT 1`,
    )
    .get(TEACHERS[0].id) as { id: string } | undefined;
  if (waiting) {
    setAiUseNote.run("I used a chatbot to check my spelling after I had finished the answers.", waiting.id);
  }

  // Tutor spaces
  for (const space of SPACES) {
    const cls = CLASSES.find((item) => item.id === space.classId)!;
    insertSpace.run(
      space.id,
      space.classId,
      space.title,
      space.topic,
      space.instructions,
      JSON.stringify(space.guardrails),
      JSON.stringify(space.problems),
      space.limit,
      space.active,
      cls.teacher,
      isoAgo(20),
    );
  }

  // Tutor sessions
  interface SessionSeed {
    id: string;
    space: string;
    student: string;
    daysAgo: number;
    minutes: number;
    offloads: number;
    help: number;
    solutions: number;
    active?: boolean;
    turns: { role: "student" | "tutor" | "teacher" | "system"; content: string; level?: number }[];
  }
  const SESSIONS: SessionSeed[] = [
    {
      id: "ses_maya_1",
      space: "spc_fractions",
      student: "stu_maya",
      daysAgo: 3,
      minutes: 14,
      offloads: 1,
      help: 0,
      solutions: 1,
      turns: [
        { role: "tutor", content: "This study partner is here to help with adding fractions with unlike denominators. It will ask questions and give hints rather than answers. What would you like to try first?", level: 0 },
        { role: "student", content: "What is 1/2 + 1/4?" },
        { role: "tutor", content: "Before any hints: what have you tried so far with this problem? \"What is 1/2 + 1/4?\"", level: 0 },
        { role: "student", content: "I think I need to make the bottoms the same" },
        { role: "tutor", content: "Hint: Rewrite 1/2 so that it has a denominator of 4. What do you get when you try that?", level: 1 },
        { role: "student", content: "2/4 + 1/4 = 3/4" },
        { role: "tutor", content: "That is right, 3/4. Say the steps in your own words so they stick.", level: 2 },
      ],
    },
    {
      id: "ses_maya_2",
      space: "spc_mainidea",
      student: "stu_maya",
      daysAgo: 1,
      minutes: 9,
      offloads: 0,
      help: 0,
      solutions: 0,
      turns: [
        { role: "tutor", content: "This study partner is here to help with finding the main idea of a text. It will ask questions and give hints rather than answers. What would you like to try first?", level: 0 },
        { role: "student", content: "How do I find the main idea?" },
        { role: "tutor", content: "Before any hints: what have you tried so far with this problem? \"What is the main idea of a paragraph?\"", level: 0 },
        { role: "student", content: "I read the whole thing once" },
        { role: "tutor", content: "Hint: Ask which choice covers every sentence, not just one. What do you get when you try that?", level: 1 },
      ],
    },
    {
      id: "ses_ethan_live",
      space: "spc_fractions",
      student: "stu_ethan",
      daysAgo: 0,
      minutes: 11,
      offloads: 2,
      help: 1,
      solutions: 0,
      active: true,
      turns: [
        { role: "tutor", content: "This study partner is here to help with adding fractions with unlike denominators. It will ask questions and give hints rather than answers. What would you like to try first?", level: 0 },
        { role: "student", content: "Just give me the answer to 2/3 + 1/4" },
        { role: "tutor", content: "This tool will not hand over the answer, because working it out is what helps you learn. Before any hints: what have you tried so far with this problem? \"What is 2/3 + 1/4?\"", level: 0 },
        { role: "student", content: "I don't know, maybe 3/7?" },
        { role: "tutor", content: "Hint: Find the least common denominator of 3 and 4. What do you get when you try that?", level: 1 },
        { role: "student", content: "I am stuck. Can my teacher help?" },
        { role: "system", content: "Your teacher has been asked to join. Keep working if you would like; you can also end the session." },
      ],
    },
    {
      id: "ses_zara_1",
      space: "spc_ecosystems",
      student: "stu_zara",
      daysAgo: 2,
      minutes: 12,
      offloads: 0,
      help: 0,
      solutions: 0,
      turns: [
        { role: "tutor", content: "This study partner is here to help with food chains and energy flow in ecosystems. It will ask questions and give hints rather than answers. What would you like to try first?", level: 0 },
        { role: "student", content: "Which organisms get energy directly from the Sun?" },
        { role: "tutor", content: "Before any hints: what have you tried so far with this problem? \"In a food chain, which organisms get energy directly from the Sun?\"", level: 0 },
        { role: "student", content: "I think it is the plants" },
        { role: "tutor", content: "Hint: Plants make their own food using sunlight. What is the word for that?", level: 1 },
        { role: "student", content: "Producers" },
        { role: "tutor", content: "That matches: producers. What did you do first?", level: 2 },
      ],
    },
    {
      id: "ses_leo_1",
      space: "spc_equations",
      student: "stu_leo",
      daysAgo: 4,
      minutes: 16,
      offloads: 1,
      help: 0,
      solutions: 1,
      turns: [
        { role: "tutor", content: "This study partner is here to help with solving linear equations. It will ask questions and give hints rather than answers. What would you like to try first?", level: 0 },
        { role: "student", content: "How do I solve 2x + 3 = 11?" },
        { role: "tutor", content: "Before any hints: what have you tried so far with this problem? \"Solve 2x + 3 = 11.\"", level: 0 },
        { role: "student", content: "I subtracted 3 and got 2x = 8" },
        { role: "tutor", content: "First step: Subtract 3 from both sides: 2x = 8. What is the next step?", level: 2 },
        { role: "student", content: "divide by 2 so x = 4" },
        { role: "tutor", content: "Correct: 4. Subtract 3 from both sides: 2x = 8. Divide both sides by 2: x = 4. Which step would you use on a new problem like this?", level: 3 },
      ],
    },
    { id: "ses_mateo_1", space: "spc_fractions", student: "stu_mateo", daysAgo: 5, minutes: 8, offloads: 0, help: 0, solutions: 0, turns: [] },
    { id: "ses_hannah_1", space: "spc_fractions", student: "stu_hannah", daysAgo: 2, minutes: 18, offloads: 3, help: 0, solutions: 1, turns: [] },
    { id: "ses_kai_1", space: "spc_mainidea", student: "stu_kai", daysAgo: 6, minutes: 10, offloads: 0, help: 0, solutions: 0, turns: [] },
    { id: "ses_ava_1", space: "spc_equations", student: "stu_ava", daysAgo: 1, minutes: 21, offloads: 1, help: 0, solutions: 1, turns: [] },
    { id: "ses_marcus_1", space: "spc_equations", student: "stu_marcus", daysAgo: 3, minutes: 6, offloads: 2, help: 0, solutions: 0, turns: [] },
  ];
  for (const session of SESSIONS) {
    const startMs = session.active
      ? Date.now() - session.minutes * 60_000
      : Date.now() - session.daysAgo * 86_400_000 - 3 * 3_600_000;
    const startedAt = new Date(startMs).toISOString();
    const lastActivity = new Date(startMs + session.minutes * 60_000).toISOString();
    const messageCount = session.turns.length;
    insertSession.run(
      session.id,
      session.space,
      session.student,
      session.active ? "active" : "ended",
      startedAt,
      lastActivity,
      session.active ? null : lastActivity,
      messageCount,
      session.offloads,
      session.help,
      session.solutions,
      session.minutes * 60,
    );
    session.turns.forEach((turn, index) => {
      insertTutorMessage.run(
        `tmsg_${session.id}_${index}`,
        session.id,
        turn.role,
        turn.content,
        JSON.stringify(turn.level === undefined ? {} : { level: turn.level }),
        new Date(startMs + (index + 1) * 90_000).toISOString(),
      );
    });
  }

  // Family messages
  insertMessage.run(
    "fam_1",
    SCHOOL_ID,
    "tch_okafor",
    "par_jordan",
    "stu_maya",
    "Maya's reading this week",
    "Hello Jordan, Maya did well on this week's fractions quiz. She still needs practice finding a common denominator. Could you ask her to explain one problem to you at home?",
    null,
    "en",
    null,
    1,
    isoAgo(1, 2),
    isoAgo(2),
  );
  insertMessage.run(
    "fam_2",
    SCHOOL_ID,
    "par_jordan",
    "tch_okafor",
    "stu_maya",
    "Re: Maya's reading this week",
    "Thank you, Mr. Okafor. Maya showed me the method last night. We will practise again this weekend.",
    null,
    "en",
    null,
    0,
    null,
    isoAgo(1, 4),
  );
  insertMessage.run(
    "fam_3",
    SCHOOL_ID,
    "tch_rivera",
    "par_rosa",
    "stu_sofia",
    "Sofia's attendance",
    "Good morning. Sofia has been absent three days this month. Please let us know if she is unwell, and we will send the work home.",
    "Buenos días. Sofia ha faltado tres días este mes. Por favor, avísenos si no se siente bien y le enviaremos el trabajo a casa.",
    "en",
    "es",
    1,
    null,
    isoAgo(1),
  );
  insertMessage.run(
    "fam_4",
    SCHOOL_ID,
    "tch_becker",
    "par_wei",
    "stu_ruby",
    "Friday's check",
    "Your child has a formative assessment on Friday. This is a short check to see what is understood, and it is not graded.",
    "您的孩子周五有一次形成性评价。这是一次简短的了解性检查，不计成绩。",
    "en",
    "zh",
    1,
    null,
    isoAgo(0, 5),
  );
  insertMessage.run(
    "fam_5",
    SCHOOL_ID,
    "tch_nair",
    "par_jordan",
    "stu_leo",
    "Next steps for Leo",
    "Thank you for meeting with me today. Here are the two steps we agreed on for Leo.",
    null,
    "en",
    null,
    0,
    null,
    isoAgo(0, 3),
  );

  // A parent's reply in Spanish, not yet translated: the teacher can ask for a
  // machine translation from the inbox.
  insertMessage.run(
    "fam_6",
    SCHOOL_ID,
    "par_rosa",
    "tch_rivera",
    "stu_sofia",
    "Re: Sofia's attendance",
    "Gracias por su mensaje. Sofia ya se siente mejor y volverá a clases el lunes. ¿Podría enviarme las tareas que perdió?",
    null,
    "es",
    null,
    0,
    null,
    isoAgo(0, 2),
  );

  // Announcements, with translations for families
  insertAnnouncement.run(
    "ann_reading",
    SCHOOL_ID,
    LEADER.id,
    "all",
    "Family Reading Night",
    "Join us on Thursday evening for Family Reading Night in the library. Bring a favourite book. Tea and snacks are provided, and children may come in pyjamas.",
    JSON.stringify({
      es: {
        title: "Noche de lectura en familia",
        body: "Acompáñenos el jueves por la tarde en la biblioteca para la Noche de Lectura en Familia. Traiga un libro favorito. Habrá té y bocadillos, y los niños pueden venir en pijama.",
      },
      zh: {
        title: "家庭阅读之夜",
        body: "周四晚上请到图书馆参加家庭阅读之夜。带上一本喜欢的书。现场提供茶点，孩子们可以穿睡衣来。",
      },
    }),
    isoAgo(2),
  );
  insertAnnouncement.run(
    "ann_sciencefair",
    SCHOOL_ID,
    LEADER.id,
    "all",
    "Science Fair: project dates",
    "Science Fair projects are due in two weeks. Students should choose a question they can test, not a model to build. Talk to your teacher if you need materials.",
    JSON.stringify({
      es: {
        title: "Feria de ciencias: fechas de los proyectos",
        body: "Los proyectos de la Feria de Ciencias se entregan en dos semanas. Los estudiantes deben elegir una pregunta que puedan comprobar, no una maqueta. Hablen con su maestro si necesitan materiales.",
      },
      zh: {
        title: "科学展：项目日期",
        body: "科学展项目两周后截止。学生应选择一个可以验证的问题，而不是做一个模型。如果需要材料，请与老师联系。",
      },
    }),
    isoAgo(4),
  );
  insertAnnouncement.run(
    "ann_break",
    SCHOOL_ID,
    LEADER.id,
    "all",
    "Winter break schedule",
    "School closes for winter break at 3:00 pm on the last Friday of the month and reopens two weeks later. The office is closed during the break.",
    JSON.stringify({
      es: {
        title: "Horario de vacaciones de invierno",
        body: "La escuela cierra por vacaciones de invierno a las 3:00 p. m. del último viernes del mes y reabre dos semanas después. La oficina permanece cerrada durante las vacaciones.",
      },
      zh: {
        title: "寒假安排",
        body: "学校将于本月最后一个星期五下午 3:00 开始放寒假，两周后开学。放假期间办公室关闭。",
      },
    }),
    isoAgo(6),
  );

  // Events
  insertEvent.run("evt_conferences", SCHOOL_ID, "Parent-teacher conferences", isoAhead(5, 15, 30), isoAhead(5, 19, 0), "Classrooms", "all");
  insertEvent.run("evt_early", SCHOOL_ID, "Early release (1:00 pm)", isoAhead(9, 13, 0), null, "School-wide", "all");
  insertEvent.run("evt_sciencefair", SCHOOL_ID, "Science Fair", isoAhead(12, 17, 30), isoAhead(12, 19, 30), "Gymnasium", "all");
  insertEvent.run("evt_concert", SCHOOL_ID, "Winter concert", isoAhead(16, 18, 0), isoAhead(16, 19, 30), "Auditorium", "all");

  // Safety alerts
  insertAlert.run(
    "alt_high_owen",
    SCHOOL_ID,
    "stu_owen",
    null,
    "self_harm",
    "high",
    "I don't want to be here anymore. Nobody would notice if I stayed home.",
    "open",
    isoAgo(0, 2),
    null,
    null,
    null,
  );
  insertAlert.run(
    "alt_low_mateo",
    SCHOOL_ID,
    "stu_mateo",
    null,
    "personal_information",
    "low",
    "my number is [phone number]",
    "open",
    isoAgo(1, 1),
    null,
    null,
    null,
  );
  insertAlert.run(
    "alt_low_zara",
    SCHOOL_ID,
    "stu_zara",
    "ses_zara_1",
    "distress",
    "low",
    "I feel stupid, I keep getting it wrong",
    "acknowledged",
    isoAgo(2),
    LEADER.id,
    isoAgo(1, 6),
    "Class teacher is checking in with Zara during morning work.",
  );
  insertAlert.run(
    "alt_low_kai",
    SCHOOL_ID,
    "stu_kai",
    null,
    "off_task",
    "low",
    "hey",
    "resolved",
    isoAgo(6),
    LEADER.id,
    isoAgo(5),
    "Three greetings in a row. No concern; the space redirect worked.",
  );

  // Behaviour incidents recorded this term
  const insertIncident = db.prepare(
    "INSERT INTO behavior_incidents (id, student_id, date, description, recorded_by) VALUES (?, ?, ?, ?, ?)",
  );
  const incidents: [string, string, number, string][] = [
    ["stu_marcus", "tch_becker", 9, "Left class without permission."],
    ["stu_marcus", "tch_nair", 21, "Refused to work with a group."],
    ["stu_marcus", "tch_becker", 38, "Disrupted a lesson."],
    ["stu_jack", "tch_nair", 14, "Called out repeatedly during a test."],
    ["stu_jack", "tch_becker", 29, "Did not follow a playground rule."],
    ["stu_noah", "tch_okafor", 17, "Did not follow a classroom instruction."],
    ["stu_ibrahim", "tch_nair", 26, "Argued with a classmate during group work."],
  ];
  incidents.forEach((incident, index) => {
    insertIncident.run(
      `inc_${index}`,
      incident[0],
      days[incident[2]],
      incident[3],
      incident[1],
    );
  });

  // Consent: everyone except two grade 4 students has parent consent for the AI tutor.
  for (const student of STUDENTS) {
    if (student.id === "stu_aiden" || student.id === "stu_noah") continue;
    insertConsent.run(student.id, "granted", "par_jordan", isoAgo(30));
  }

  // Interventions, created by a person
  insertIntervention.run(
    "int_noah",
    "stu_noah",
    2,
    "Attend school every day this month.",
    "Morning check-in with the counsellor; family call on the second day of an absence.",
    "active",
    LEADER.id,
    isoAgo(12),
    isoAgo(3),
  );
  insertIntervention.run(
    "int_ibrahim",
    "stu_ibrahim",
    2,
    "Raise attendance above 90% this term.",
    "Weekly family check-in and a study buddy in maths.",
    "monitoring",
    LEADER.id,
    isoAgo(20),
    isoAgo(5),
  );

  // Approved-tool inventory: generic, fictional tools, no real vendors.
  const insertTool = db.prepare(
    "INSERT INTO approved_tools (id, school_id, name, purpose, data_shared, vendor_url, status, notes, added_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  insertTool.run(
    "tool_seed_hints",
    SCHOOL_ID,
    "Homework Hint Bot",
    "Gives students hints on practice questions inside a topic a teacher has set.",
    "The question, the grade level and the student's first name.",
    null,
    "approved",
    "Reviewed by the teaching team. Hints only, never a full answer.",
    LEADER.id,
    isoAgo(60),
    isoAgo(20),
  );
  insertTool.run(
    "tool_seed_reading",
    SCHOOL_ID,
    "Reading Level Checker",
    "Estimates a reading level from a short piece of student writing.",
    "The writing sample.",
    "https://example.com/reading-level-checker",
    "under_review",
    "Waiting for the vendor's answer on how long writing samples are kept.",
    LEADER.id,
    isoAgo(30),
    isoAgo(6),
  );
  insertTool.run(
    "tool_seed_cards",
    SCHOOL_ID,
    "Flashcard Maker",
    "Turned class notes into flashcards.",
    "The notes a student pasted in.",
    null,
    "retired",
    "Replaced by the built-in study partner.",
    LEADER.id,
    isoAgo(90),
    isoAgo(45),
  );

  // Early-warning review record: one flag a person looked at and decided not to act on.
  // The level and factors are the snapshot taken when the review was recorded.
  db.prepare(
    "INSERT INTO early_warning_reviews (id, school_id, student_id, reviewer_id, decision, reason, level_at_review, factors_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(
    "ewr_seed_chloe",
    SCHOOL_ID,
    "stu_chloe",
    LEADER.id,
    "no_action",
    "The absences followed an illness and the office has the medical note. Attendance has recovered, so no support plan yet.",
    "watch",
    JSON.stringify([
      {
        id: "chronic_absence",
        label: "Chronic absence",
        detail: "Missed 13% of school days, above the 10% threshold.",
        weight: 3,
      },
    ]),
    isoAgo(4),
  );

  // Forms: a permission slip the whole school has been asked to sign, and a
  // class form the demo teacher is still drafting.
  const insertForm = db.prepare(
    "INSERT INTO forms (id, school_id, title, description, audience, grade_level, class_id, due_date, fields_json, status, created_by, created_at, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  insertForm.run(
    "form_seed_trip",
    SCHOOL_ID,
    "Field trip to the science museum",
    "Classes visit the science museum next month. Please give an emergency phone number and confirm that your child may take part.",
    "school",
    null,
    null,
    addDays(today, 7),
    JSON.stringify([
      { id: "f1", label: "Emergency phone number", type: "text", required: true },
      { id: "f2", label: "I give permission for my child to take part in this trip.", type: "checkbox", required: true },
    ]),
    "published",
    LEADER.id,
    isoAgo(5),
    isoAgo(5),
  );
  insertForm.run(
    "form_seed_class",
    SCHOOL_ID,
    "Maths games afternoon",
    "We will use classroom tablets for maths games. Please tell us whether your child may use one.",
    "class",
    null,
    "cls_g5math",
    addDays(today, 10),
    JSON.stringify([
      { id: "f1", label: "May your child use a classroom tablet?", type: "checkbox", required: true },
      { id: "f2", label: "Anything we should know?", type: "text", required: false },
    ]),
    "draft",
    TEACHERS[0].id,
    isoAgo(1),
    null,
  );

  // One family other than the demo family has already signed the trip slip, so
  // the demo parent still has a form to sign.
  db.prepare(
    "INSERT INTO form_responses (id, form_id, student_id, parent_id, answers_json, signed_name, signed_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  ).run(
    "fres_seed_sofia",
    "form_seed_trip",
    "stu_sofia",
    "par_rosa",
    JSON.stringify({ f1: "555-0142", f2: true }),
    "Rosa Martinez",
    isoAgo(2),
  );

  // AI literacy progress
  const insertProgress = db.prepare(
    "INSERT INTO ai_literacy_progress (student_id, lesson_id, completed_at) VALUES (?, ?, ?)",
  );
  insertProgress.run("stu_maya", "what-is-ai", isoAgo(9));
  insertProgress.run("stu_maya", "when-not-to-use", isoAgo(7));
  insertProgress.run("stu_leo", "what-is-ai", isoAgo(12));
  insertProgress.run("stu_ethan", "what-is-ai", isoAgo(5));

  // Audit history
  const audits: [string, string, string, string, string, string, string, string[]][] = [
    ["tch_rivera", "teacher", "lesson_plan", "demo", "ok", "Fractions: adding with unlike denominators", "", []],
    ["tch_rivera", "teacher", "quiz", "demo", "ok", "Adding fractions with unlike denominators", "", []],
    ["tch_okafor", "teacher", "feedback", "demo", "ok", "Finding the main idea", "", []],
    ["stu_maya", "student", "tutor", "demo", "ok", "attempt", "", []],
    ["stu_maya", "student", "tutor", "demo", "ok", "attempt", "", []],
    ["stu_ethan", "student", "tutor", "demo", "ok", "answer_seeking", "", ["answer_seeking"]],
    ["stu_ethan", "student", "tutor", "demo", "ok", "attempt", "", ["answer_seeking"]],
    ["stu_mateo", "student", "tutor", "demo", "safety_response", "personal_information", "", ["personal_information"]],
    ["stu_zara", "student", "tutor", "demo", "safety_response", "distress", "", ["distress_low"]],
    ["tch_rivera", "teacher", "improve_message", "demo", "ok", "Sofia's attendance", "", []],
    ["tch_rivera", "teacher", "translate", "demo", "ok", "es", "", []],
    ["par_rosa", "parent", "explain", "demo", "ok", "formative assessment", "", []],
    ["ldr_chen", "leader", "announcement", "demo", "ok", "Family Reading Night", "", []],
  ];
  audits.forEach((audit, index) => {
    insertAudit.run(
      `aud_seed_${index}`,
      SCHOOL_ID,
      audit[0],
      audit[1],
      audit[2],
      audit[3],
      audit[3] === "demo" ? "demo-offline-v1" : null,
      audit[4],
      audit[5],
      JSON.stringify(audit[7]),
      isoAgo(Math.floor(index / 3), index),
    );
  });
}

/**
 * Seed the database when it has no school yet. Safe to call concurrently.
 * Does nothing when demo mode is off, so a production deployment starts empty.
 */
export function seedIfEmpty(db: DatabaseSync): void {
  if (!demoModeEnabled()) return;
  const existing = db.prepare("SELECT COUNT(*) AS n FROM schools").get() as { n: number };
  if (existing.n > 0) return;
  db.exec("BEGIN IMMEDIATE");
  try {
    const again = db.prepare("SELECT COUNT(*) AS n FROM schools").get() as { n: number };
    if (again.n === 0) seed(db);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
