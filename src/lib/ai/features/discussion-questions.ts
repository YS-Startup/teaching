import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str } from "./shared";

export interface DiscussionQuestionsInput {
  topic: string;
  subject: string;
  gradeLevel: number;
  /** May be empty. */
  notes: string;
}

export interface DiscussionQuestion {
  question: string;
  followUp: string;
  listenFor: string;
}

export interface DiscussionQuestionsDraft {
  questions: DiscussionQuestion[];
  teacherNote: string;
}

export function isDiscussionQuestionsDraft(value: unknown): value is DiscussionQuestionsDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["questions", "teacherNote"]) &&
    Array.isArray(value.questions) &&
    value.questions.every(
      (question) =>
        isObject(question) &&
        hasKeys(question, ["question", "followUp", "listenFor"]) &&
        str(question.question) &&
        str(question.followUp) &&
        str(question.listenFor),
    ) &&
    str(value.teacherNote)
  );
}

const FRACTIONS: DiscussionQuestion[] = [
  {
    question: "Why do the denominators have to be the same before we add fractions?",
    followUp: "What would happen if we added the tops and the bottoms anyway? Try it with 1/3 and 1/6.",
    listenFor: "A reason about the size of the parts, not only \"that is the rule\".",
  },
  {
    question: "Is 1/6 bigger or smaller than 1/3? How do you know without calculating?",
    followUp: "What if the numerators were different, as in 5/6 and 1/3?",
    listenFor: "An explanation that uses the size of the parts, or a drawing.",
  },
  {
    question: "Where do you meet fractions outside the classroom?",
    followUp: "Which one is easiest to compare, and which is hardest?",
    listenFor: "A specific example, such as a recipe, a time or a length.",
  },
  {
    question: "How would you explain to a younger student why 2/4 and 1/2 are the same?",
    followUp: "What picture or object would you use?",
    listenFor: "An explanation that shows the same amount cut into a different number of parts.",
  },
];

const ECOSYSTEMS: DiscussionQuestion[] = [
  {
    question: "Where does the energy in a pond food chain come from?",
    followUp: "What would the chain look like at night?",
    listenFor: "The sun, through the producers, rather than from the biggest animal.",
  },
  {
    question: "What would happen to the pond if one living thing in the food chain disappeared?",
    followUp: "Which other living things would notice first?",
    listenFor: "A chain of consequences, with a reason for each step.",
  },
  {
    question: "Is a decomposer a consumer? Explain.",
    followUp: "What would the pond look like without decomposers?",
    listenFor: "A reasoned answer that says what each one does; accept either side when it is argued.",
  },
  {
    question: "Why might a pond with very few plants struggle to support many fish?",
    followUp: "What could a pond like that do to recover?",
    listenFor: "A link from the plants to the food and the oxygen in the water.",
  },
];

const WATER_CYCLE: DiscussionQuestion[] = [
  {
    question: "Where does the water in a puddle go on a sunny day?",
    followUp: "How could we test that in the classroom?",
    listenFor: "Evaporation as a change into a gas that cannot be seen.",
  },
  {
    question: "What makes a cloud form?",
    followUp: "Why do clouds form high in the air rather than at ground level?",
    listenFor: "Water vapour cooling into drops.",
  },
  {
    question: "Is the water we drink today the same water that was on Earth long ago?",
    followUp: "What makes you say that?",
    listenFor: "A reasoned answer that uses the cycle; accept uncertainty when it is explained.",
  },
  {
    question: "What might happen to the cycle if the climate gets warmer?",
    followUp: "Which part of the cycle would change first, do you think?",
    listenFor: "A claim with a reason, and an honest \"I do not know\" where it applies.",
  },
];

const READING: DiscussionQuestion[] = [
  {
    question: "What is this text mostly about, and how do you know?",
    followUp: "Which sentence in the text best shows that?",
    listenFor: "A sentence that covers the whole text, with a reason.",
  },
  {
    question: "Which detail in the text is most important, and why?",
    followUp: "What would the text lose without it?",
    listenFor: "A reason that links the detail to the main idea.",
  },
  {
    question: "Is there anything in the text that you are not sure is true?",
    followUp: "How could we find out?",
    listenFor: "A specific doubt and a way to check it.",
  },
  {
    question: "Who is the text written for, and what makes you think so?",
    followUp: "How would the text change for a younger reader?",
    listenFor: "Evidence from the words of the text, not only a guess.",
  },
];

const EQUATIONS: DiscussionQuestion[] = [
  {
    question: "Why must we do the same thing to both sides of an equation?",
    followUp: "What does the equation look like if we do not?",
    listenFor: "The idea of balance or equality, not only \"that is the rule\".",
  },
  {
    question: "How do you decide which step to do first?",
    followUp: "What goes wrong if you divide before you subtract in 2x + 3 = 11?",
    listenFor: "A reason that refers to undoing the last operation.",
  },
  {
    question: "How do you know whether your answer is right?",
    followUp: "What would you do if the check did not work?",
    listenFor: "Putting the answer back into the original equation.",
  },
  {
    question: "When is it worth using a letter for an unknown number instead of guessing?",
    followUp: "Can you think of a problem where guessing is quicker?",
    listenFor: "A comparison of the two methods with a reason.",
  },
];

const BANKS: { match: RegExp; questions: DiscussionQuestion[] }[] = [
  { match: /fraction|denominator|numerator/, questions: FRACTIONS },
  { match: /ecosystem|food chain|habitat|producer|consumer/, questions: ECOSYSTEMS },
  { match: /water cycle|evaporat|condensat|precipitat/, questions: WATER_CYCLE },
  { match: /main idea|reading|comprehension|non-?fiction/, questions: READING },
  { match: /linear equation|equation|solve for x|algebra|variable/, questions: EQUATIONS },
];

function generalQuestions(topic: string): DiscussionQuestion[] {
  return [
    {
      question: `What do you think is the most important thing to understand about ${topic}, and why?`,
      followUp: "Who has a different idea, or a reason to pick something else?",
      listenFor: "A reason, not only a choice.",
    },
    {
      question: `Where have you seen ${topic} outside school?`,
      followUp: "What made you notice it?",
      listenFor: "A specific example rather than \"everywhere\".",
    },
    {
      question: `What is one thing about ${topic} that is easy to get wrong?`,
      followUp: "How would you help someone avoid it?",
      listenFor: "A mistake they can describe, not a general warning.",
    },
    {
      question: `If you had to explain ${topic} to a younger student in two sentences, what would you say?`,
      followUp: "What would you leave out, and why?",
      listenFor: "They say what matters and what can wait.",
    },
  ];
}

function demo(p: DiscussionQuestionsInput): DiscussionQuestionsDraft {
  const topic = asString(p.topic, "the topic").trim() || "the topic";
  const notes = asString(p.notes).trim();
  const bank = BANKS.find((entry) => entry.match.test(topic.toLowerCase()));

  const teacherNote = [
    "Choose the questions that fit your class; you do not have to ask all four.",
    bank
      ? "The offline provider took these from its bank for this topic."
      : "The offline provider has no bank for this topic, so these questions are general.",
    notes ? "It cannot use the notes you typed; the Claude provider writes questions on the exact text or lesson." : "",
  ]
    .filter(Boolean)
    .join(" ");

  return { questions: bank ? bank.questions : generalQuestions(topic), teacherNote };
}

export const discussionQuestions = defineFeature("discussion_questions", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["questions", "teacherNote"],
    properties: {
      questions: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["question", "followUp", "listenFor"],
          properties: {
            question: { type: "string" },
            followUp: { type: "string" },
            listenFor: { type: "string" },
          },
        },
      },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Write four open questions for a class discussion on this topic. Each question needs a follow-up question and a note on what to listen for in the answers. A question must have more than one good answer, must not have a right answer the teacher is looking for, and must not put any student on the spot. Write in English. In teacherNote, say what the teacher should check before asking the questions.",
  validate: isDiscussionQuestionsDraft,
  demo,
  sample: {
    topic: "adding fractions with unlike denominators",
    subject: "Math",
    gradeLevel: 5,
    notes: "The class has just met common denominators.",
  },
});
