import { defineFeature } from "./define";
import { asString, hasKeys, isObject, str } from "./shared";

export interface ReadingPassageInput {
  topic: string;
  subject: string;
  gradeLevel: number;
  /** May be empty. */
  notes: string;
}

export interface PassageQuestion {
  prompt: string;
  answer: string;
}

export interface ReadingPassageDraft {
  title: string;
  passage: string;
  questions: PassageQuestion[];
  teacherNote: string;
}

export function isReadingPassageDraft(value: unknown): value is ReadingPassageDraft {
  return (
    isObject(value) &&
    hasKeys(value, ["title", "passage", "questions", "teacherNote"]) &&
    str(value.title) &&
    str(value.passage) &&
    Array.isArray(value.questions) &&
    value.questions.every(
      (question) =>
        isObject(question) &&
        hasKeys(question, ["prompt", "answer"]) &&
        str(question.prompt) &&
        str(question.answer),
    ) &&
    str(value.teacherNote)
  );
}

interface BankPassage {
  passage: string;
  questions: PassageQuestion[];
}

const FRACTIONS: BankPassage = {
  passage: [
    "A baker is cutting a tray of 12 buns into equal shares. She gives one third of the tray to the morning customers and one sixth of the tray to the school next door.",
    "The tray is one whole. To share it fairly, each part must be the same size. One third of the tray is 4 buns, and one sixth of the tray is 2 buns.",
    "The baker wants to know how much of the tray has gone. She cannot add one third and one sixth as they are, because the parts are not the same size. She changes one third into two sixths. Now both fractions describe sixths of the tray, so she can add them: two sixths plus one sixth is three sixths.",
    "Three sixths is the same amount as one half. So half of the tray has gone, and half is left.",
    "Fractions are useful whenever a whole is cut into equal parts. The bottom number, the denominator, says how many parts the whole is cut into. The top number, the numerator, says how many of those parts you have. Two fractions can be added only when their denominators are the same.",
  ].join("\n\n"),
  questions: [
    {
      prompt: "How many buns is one third of the tray, and how many is one sixth?",
      answer: "4 buns and 2 buns.",
    },
    {
      prompt: "Why does the baker change one third into two sixths before she adds?",
      answer: "So that both fractions describe parts of the same size, which is the only way they can be added.",
    },
    {
      prompt: "How much of the tray is left, and how do you know?",
      answer: "Half is left, because three sixths is one half, and one whole minus one half is one half.",
    },
  ],
};

const ECOSYSTEMS: BankPassage = {
  passage: [
    "A pond is a small ecosystem, and it works like a much larger one. Sunlight reaches the water, and the plants in the pond use it to make their own food. Because they make food from sunlight instead of eating other living things, the plants are called producers. Algae and water weeds are the producers of a pond.",
    "The animals in a pond cannot make food from sunlight, so they eat other living things. An insect larva nibbles the algae. A small fish eats the larva. A heron eats the small fish. Each of these animals is a consumer, and the line from algae to insect to fish to heron is a food chain.",
    "When a plant or an animal dies, decomposers such as bacteria break it down. The nutrients go back into the water and the mud, and the plants use them again.",
    "Producers, consumers and decomposers depend on one another. If the plants disappeared, the insects would have less to eat, then the fish, then the heron. If the decomposers stopped working, dead plants and animals would pile up. A pond stays healthy when all three are at work.",
  ].join("\n\n"),
  questions: [
    {
      prompt: "Why are the plants in a pond called producers?",
      answer: "Because they make their own food, using sunlight, instead of eating other living things.",
    },
    {
      prompt: "What would happen to the fish if the algae disappeared? Say why.",
      answer: "The insects would have less to eat, so there would be fewer insects for the fish to eat, and the fish would have less food.",
    },
    {
      prompt: "What do decomposers do, and why does the pond need them?",
      answer: "They break down dead plants and animals and return nutrients to the water and the mud, where the plants use them again.",
    },
  ],
};

const WATER_CYCLE: BankPassage = {
  passage: [
    "The water in a pond does not stay there. On a warm day the sun heats the surface, and some of the liquid water turns into water vapour, a gas you cannot see. This change is called evaporation. The vapour rises into the air.",
    "High in the air the vapour cools down. Cool water vapour turns back into tiny drops of liquid water, and these drops make up a cloud. This change is called condensation. A cloud is not made of smoke or air; it is made of very small water drops.",
    "When the drops in a cloud join together and grow too heavy to stay up, they fall. This is precipitation: rain, snow, sleet or hail, depending on how cold the air is.",
    "Water that falls on the land runs downhill into streams and rivers, soaks into the ground, or collects in lakes and the sea. From there it evaporates again, and the cycle starts over. The same water has been going round for millions of years, so the water in a glass today may once have fallen as rain on a very different place.",
  ].join("\n\n"),
  questions: [
    {
      prompt: "What happens to liquid water when the sun heats it?",
      answer: "It evaporates: it turns into water vapour, a gas, and rises into the air.",
    },
    {
      prompt: "What is a cloud made of?",
      answer: "Very small drops of liquid water, formed when water vapour cools and condenses.",
    },
    {
      prompt: "After rain falls on the land, where can the water go?",
      answer: "It can run into streams and rivers, soak into the ground, or collect in lakes and the sea, and from there it evaporates again.",
    },
  ],
};

const EQUATIONS: BankPassage = {
  passage: [
    "A school garden club is planting rows of seedlings. Each row holds the same number of seedlings, and the club has 3 seedlings left over. They plant 4 rows and use 55 seedlings in all.",
    "To find out how many seedlings are in a row, we can write an equation. Let x stand for the number of seedlings in one row. Four rows hold 4x seedlings, and the 3 left over make 55: 4x + 3 = 55.",
    "An equation says that the two sides are equal, like a balance. Whatever we do to one side we must do to the other, or the balance tips. To get x on its own, we first take 3 away from both sides: 4x = 52. Then we divide both sides by 4: x = 13.",
    "So each row holds 13 seedlings. We can check by putting 13 back where x was: 4 × 13 + 3 = 52 + 3 = 55. The answer fits the story.",
    "Algebra is useful when a number is hidden but the total is known. A letter stands for the number we do not know yet, and each step undoes one of the operations in the story.",
  ].join("\n\n"),
  questions: [
    {
      prompt: "What does x stand for in this passage?",
      answer: "The number of seedlings in one row.",
    },
    {
      prompt: "Why do we take 3 away from both sides of the equation?",
      answer: "To get x on its own while keeping both sides equal: 4x + 3 - 3 = 55 - 3, so 4x = 52.",
    },
    {
      prompt: "How can you check that 13 seedlings in each row is right?",
      answer: "Put 13 back into the story: 4 × 13 + 3 = 55, which matches the total.",
    },
  ],
};

const READING: BankPassage = {
  passage: [
    "A town library is more than a room of books. It lends books, of course, but it also lends tools, seeds and sewing machines, and it runs a homework club after school. Anyone who lives in the town can join for free.",
    "The library keeps the cost low by sharing things that people would otherwise buy and use only a few times a year. A ladder is used for one afternoon and then stands in a cupboard for the rest of the year. Shared from a library, the same ladder serves dozens of households.",
    "People who use the library are not only borrowers. Some volunteers read with younger children, and some run the seed collection, swapping seeds each spring so that gardeners can try new plants without buying packets.",
    "The library is also a place to be when it is raining. It has tables, wifi and a kettle, and nobody has to buy anything to sit down.",
    "A library like this is a shared resource: it belongs to everyone in the town, and it works because many people look after it.",
  ].join("\n\n"),
  questions: [
    {
      prompt: "What is the main idea of this passage?",
      answer: "A town library is a shared resource that offers far more than books, and it works because the town looks after it.",
    },
    {
      prompt: "Why does the writer mention a ladder?",
      answer: "As an example of something that is bought, used rarely, and is better shared by many households.",
    },
    {
      prompt: "What is one thing the passage says you can do at the library without paying?",
      answer: "Any one of: join for free, borrow a book or a tool, use the homework club, sit at a table, use the wifi.",
    },
  ],
};

const BANKS: { match: RegExp; passage: BankPassage }[] = [
  { match: /fraction|denominator|numerator/, passage: FRACTIONS },
  { match: /ecosystem|food chain|habitat|producer|consumer/, passage: ECOSYSTEMS },
  { match: /water cycle|evaporat|condensat|precipitat/, passage: WATER_CYCLE },
  { match: /linear equation|equation|solve for x|algebra|variable/, passage: EQUATIONS },
  { match: /main idea|reading|comprehension|non-?fiction/, passage: READING },
];

function framePassage(topic: string): BankPassage {
  return {
    passage: [
      `[Paragraph 1: start with the main idea. Say what ${topic} is and why someone would care about it.]`,
      "[Paragraph 2: explain how it works, one step at a time, in order.]",
      "[Paragraph 3: give one real example, with a detail that shows it happening.]",
      "[Paragraph 4: close with what the example shows about the topic.]",
    ].join("\n\n"),
    questions: [
      {
        prompt: "What is the main idea of the passage? Write it in one sentence.",
        answer: "A sentence that covers the whole passage, not one detail.",
      },
      {
        prompt: "Which detail in the passage best supports that main idea?",
        answer: "Any detail the student can justify; look for a reason, not only a choice.",
      },
      {
        prompt: `What is one thing the passage says about ${topic} that you did not know before?`,
        answer: "Any accurate statement from the passage.",
      },
      {
        prompt: "What is one question the passage leaves unanswered?",
        answer: "Any question that the passage does not answer.",
      },
    ],
  };
}

function demo(p: ReadingPassageInput): ReadingPassageDraft {
  const topic = asString(p.topic, "the topic").trim() || "the topic";
  const notes = asString(p.notes).trim();
  const grade = typeof p.gradeLevel === "number" && Number.isFinite(p.gradeLevel) ? p.gradeLevel : 0;
  const bank = BANKS.find((entry) => entry.match.test(topic.toLowerCase()));
  const content = bank ? bank.passage : framePassage(topic);

  const teacherNote = [
    "Check every fact: a generated passage can state things that are not true.",
    bank
      ? "The offline provider took this passage from its bank for this topic. It is written at one level, so read it against your class and cut or explain any words that are too hard."
      : "The offline provider has no passage for this topic, so this is a frame to fill in, not a finished passage. The questions work with any text you write in it.",
    grade > 0 ? `The class is in grade ${grade}.` : "",
    notes ? "It cannot use the notes you typed; the Claude provider writes a passage for the exact lesson." : "",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    title: `Reading passage: ${topic}`,
    passage: content.passage,
    questions: content.questions,
    teacherNote,
  };
}

export const readingPassage = defineFeature("reading_passage", {
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["title", "passage", "questions", "teacherNote"],
    properties: {
      title: { type: "string" },
      passage: { type: "string" },
      questions: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["prompt", "answer"],
          properties: {
            prompt: { type: "string" },
            answer: { type: "string" },
          },
        },
      },
      teacherNote: { type: "string" },
    },
  },
  instruction:
    "Write a short reading passage of 150 to 250 words on this topic, at the reading level of a student in this grade, with three comprehension questions and their answers. Write only what you are sure is true: do not invent facts, names, dates or numbers, and choose a topic you can write about accurately. Write in English. In teacherNote, say that the teacher must check every fact, because a generated passage can state things that are not true.",
  validate: isReadingPassageDraft,
  demo,
  sample: {
    topic: "ecosystems",
    subject: "Science",
    gradeLevel: 5,
    notes: "The class has looked at one food chain in a pond.",
  },
});
