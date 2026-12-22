import type { SpaceProblem } from "@/lib/types";
import { DEMO_MODEL } from "./model";
import type { TutorReplyInput, TutorReplyOutput } from "./types";

/**
 * The offline provider's answers to the coaching turns: explain your
 * thinking, say it another way, word help, the end-of-session reflection and
 * the stuck starter. Deterministic, with no network, in English only, as the
 * rest of the offline study partner is.
 */

const PLAIN_WORDS: [RegExp, string][] = [
  [/\bconsequently\b/gi, "so"],
  [/\bnevertheless\b/gi, "still"],
  [/\bdemonstrates\b/gi, "shows"],
  [/\bapproximately\b/gi, "about"],
  [/\butilize\b/gi, "use"],
  [/\butilizes\b/gi, "uses"],
  [/\bobtain\b/gi, "get"],
  [/\bobtains\b/gi, "gets"],
  [/\brequire\b/gi, "need"],
  [/\brequires\b/gi, "needs"],
  [/\btransform\b/gi, "change"],
  [/\btransforms\b/gi, "changes"],
  [/\bsignificant\b/gi, "important"],
  [/\bcomponent\b/gi, "part"],
  [/\badditional\b/gi, "more"],
  [/\bassist\b/gi, "help"],
  [/\bcommence\b/gi, "start"],
  [/\bsubsequent to\b/gi, "after"],
  [/\bprior to\b/gi, "before"],
  [/\bin order to\b/gi, "to"],
  [/\ba large number of\b/gi, "many"],
];

const STOP_WORDS = new Set(["the", "and", "for", "with", "that", "this", "from", "then", "into", "each", "only"]);

function contentWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((word) => word.length >= 4 && !STOP_WORDS.has(word));
}

function clip(text: string, max = 120): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`;
}

/** Split a long sentence at a joining word near the middle, so each part stays a sentence. */
function splitLongSentence(sentence: string): string {
  const words = sentence.trim().split(/\s+/);
  if (words.length <= 14) return sentence.trim();
  const joiners = /^(and|but|so|because|which|while|although|however)$/i;
  for (let offset = 0; offset < words.length; offset += 1) {
    for (const index of [Math.floor(words.length / 2) + offset, Math.floor(words.length / 2) - offset]) {
      if (index <= 2 || index >= words.length - 2) continue;
      const word = words[index].replace(/^[^a-z]+|[^a-z]+$/gi, "");
      if (!joiners.test(word)) continue;
      const head = words.slice(0, index).join(" ").replace(/[,;]\s*$/, "");
      const rest = words.slice(index).filter((word, position) => !(position === 0 && /^and$/i.test(word)));
      const tail = rest.join(" ");
      return `${head}. ${tail.charAt(0).toUpperCase()}${tail.slice(1)}`;
    }
  }
  return sentence.trim();
}

function plainify(text: string): string {
  let out = text
    .split(/(?<=[.!?])\s+/)
    .map(splitLongSentence)
    .join(" ");
  for (const [pattern, plain] of PLAIN_WORDS) out = out.replace(pattern, plain);
  return out.replace(/(^|[.!?]\s+)([a-z])/g, (_match, before: string, letter: string) => before + letter.toUpperCase());
}

interface WordEntry {
  match: RegExp;
  meaning: string;
  example: string;
}

const WORD_GLOSSARY: WordEntry[] = [
  { match: /^numerator$/i, meaning: "The top number in a fraction. It says how many parts you have.", example: "In three quarters, the numerator is three." },
  { match: /^denominator$/i, meaning: "The bottom number in a fraction. It says how many equal parts make one whole.", example: "In three quarters, the denominator is four." },
  { match: /^common denominator$/i, meaning: "A denominator two or more fractions can share, so they can be added or compared.", example: "Six is a common denominator for one third and one sixth." },
  { match: /^equivalent$/i, meaning: "Equal in value, even when the numbers look different.", example: "One half and two quarters are equivalent fractions." },
  { match: /^fraction$/i, meaning: "A number that names parts of a whole.", example: "Three quarters means three of four equal parts." },
  { match: /^producer$/i, meaning: "A living thing that makes its own food, such as a plant.", example: "A pond plant is a producer." },
  { match: /^consumer$/i, meaning: "A living thing that gets energy by eating other living things.", example: "A fish that eats insects is a consumer." },
  { match: /^decomposer$/i, meaning: "A living thing that breaks down dead plants and animals.", example: "Fungi and bacteria are decomposers." },
  { match: /^habitat$/i, meaning: "The place where a plant or animal lives and finds what it needs.", example: "A pond is a habitat for frogs." },
  { match: /^food chain$/i, meaning: "The order in which living things eat one another, so energy passes along.", example: "Plant, insect, frog and heron make a food chain." },
  { match: /^energy$/i, meaning: "What living things need to grow and move. It comes from food.", example: "Producers capture energy from sunlight." },
  { match: /^ecosystem$/i, meaning: "A habitat and all the living things in it, and how they depend on one another.", example: "A pond is one ecosystem." },
  { match: /^main idea$/i, meaning: "What a text is mostly about, not one detail of it.", example: "The main idea of the article is that sleep helps learning." },
  { match: /^detail$/i, meaning: "One fact in a text that supports the main idea.", example: "The number of hours the students slept is a detail." },
  { match: /^evidence$/i, meaning: "Facts from a text that show an idea is right.", example: "The test scores are evidence that sleep helps." },
  { match: /^summary$/i, meaning: "A short retelling of a text in your own words.", example: "A summary says the main idea in one or two sentences." },
  { match: /^variable$/i, meaning: "A letter that stands for a number you do not know yet.", example: "In two x plus three equals eleven, x is the variable." },
  { match: /^equation$/i, meaning: "A statement that two amounts are equal, with an equals sign.", example: "Two x plus three equals eleven is an equation." },
  { match: /^solution$/i, meaning: "The value of the variable that makes an equation true.", example: "The value of x that makes both sides equal is the solution." },
  { match: /^coefficient$/i, meaning: "The number that multiplies a variable.", example: "In two x, the coefficient is two." },
  { match: /^factor$/i, meaning: "A whole number that divides another number exactly.", example: "Three and four are factors of twelve." },
  { match: /^multiple$/i, meaning: "A number you get by multiplying a number by a whole number.", example: "Six and nine are multiples of three." },
  { match: /^product$/i, meaning: "The answer to a multiplication.", example: "The product of three and four is twelve." },
  { match: /^quotient$/i, meaning: "The answer to a division.", example: "The quotient of twelve divided by three is four." },
  { match: /^sum$/i, meaning: "The answer to an addition.", example: "The sum of one third and one sixth is one half." },
  { match: /^difference$/i, meaning: "The answer to a subtraction.", example: "The difference between three quarters and one quarter is one half." },
  { match: /^estimate$/i, meaning: "A close guess at an answer, found quickly.", example: "An estimate for ninety-eight plus one hundred and three is about two hundred." },
];

// The examples spell their numbers out, so that an example is never taken for a problem's answer.

/** Does the explanation name this step, by one of its words or one of its numbers? */
function namesStep(text: string, step: string): boolean {
  const lower = text.toLowerCase();
  if (contentWords(step).some((word) => lower.includes(word))) return true;
  return (step.match(/\d+\/\d+|\d+(?:\.\d+)?/g) ?? []).some((number) => lower.includes(number));
}

function selfExplain(text: string, problem: SpaceProblem | null): string {
  const steps = problem?.steps ?? [];
  const named = steps.filter((step) => namesStep(text, step)).length;
  if (steps.length > 0 && named === steps.length) {
    return "The explanation names each step. Which step would you change if the numbers were different?";
  }
  return "The explanation says how you got there. What did you do first, and what did you do next?";
}

function rephrase(text: string): string {
  const plain = plainify(text);
  return plain === text ? `Here is the same idea again: ${text}` : `In other words: ${plain}`;
}

function wordHelp(word: string): string {
  const entry = WORD_GLOSSARY.find((candidate) => candidate.match.test(word));
  if (!entry) {
    return `The offline provider does not have a meaning for “${word}”. Look for a smaller word inside it, or ask your teacher what it means.`;
  }
  return `${word}: ${entry.meaning} For example: ${entry.example}`;
}

function starter(text: string, hint: string | null | undefined): string {
  const lead = text ? `You said: “${clip(text)}”. ` : "";
  return `${lead}What does the question ask you to find? Write down what you know before you try.${hint ? ` Hint: ${hint}` : ""}`;
}

export function demoCoachReply(input: TutorReplyInput): TutorReplyOutput {
  const text = input.message.trim();
  let reply: string;
  switch (input.mode) {
    case "self_explain":
      reply = selfExplain(text, input.problem);
      break;
    case "rephrase":
      reply = rephrase(text);
      break;
    case "word_help":
      reply = wordHelp(text);
      break;
    case "reflection":
      reply = `You wrote: “${clip(text)}”. What is one example of ${input.topic} you could explain to someone at home?`;
      break;
    case "stuck_starter":
      reply = starter(text, input.hint);
      break;
    default:
      reply = "What have you tried so far?";
  }
  // Whether the reply states an answer is decided once, for every provider, by the coaching runner.
  return { reply, model: DEMO_MODEL, concern: null };
}
