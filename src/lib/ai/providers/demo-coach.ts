import type { SpaceProblem } from "@/lib/types";
import { DEMO_MODEL } from "./model";
import type { TutorReplyInput, TutorReplyOutput } from "./types";

/**
 * The offline provider's answers to the coaching turns: explain your
 * thinking, say it another way, word help, the end-of-session reflection and
 * the stuck starter, in English, as the rest of the offline study partner is;
 * and the six China turns, in Simplified Chinese (the speaking turn in
 * English). Deterministic, with no network.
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

/* ------------------------------------------------- the six China turns */

/**
 * The offline replies to the six China coaching turns. They ask about what
 * the student brought and never supply a reading, a rewrite, a right answer
 * or a plan. The student's first name is never used, and no reply throws,
 * whatever the text.
 */

/** Things a line of classical poetry often names. One is pointed at; none is interpreted. */
const POETRY_IMAGES = new Set(
  "月山水风雪花鸟云雨夜日春秋柳草树江河海星灯烟霜露雁马酒窗船桥竹梅菊莲燕莺蛙蝉鱼鹤鸥鹭帆舟钟笛琴剑镜帘烛杯泪城关塞沙冰霞影光声歌舞啼鸣泉溪湖岸岭峰原野林枝叶荷桃李杏梨松枫桐蜂蝶猿虎鸡鸭鹅牛羊兔犬蛇龙车鼓旗尘漠虹色音曲雾".split(""),
);

function poetry(text: string): string {
  const image = [...text].find((char) => POETRY_IMAGES.has(char));
  const lead = image ? `这一句里有“${image}”。` : "先不急着看解释。";
  return `${lead}读这一句时，你眼前出现了怎样的画面？诗人写这一句时可能是什么心情？`;
}

/** Words that often stand in for a more exact one: they pick the sentence the language question quotes. */
const VAGUE_WORDS = [
  "很",
  "非常",
  "特别",
  "真的",
  "然后",
  "接着",
  "我觉得",
  "许多",
  "很多",
  "一些",
  "东西",
  "事情",
  "高兴",
  "开心",
  "难过",
  "漂亮",
  "好看",
];

function quote(text: string, max = 24): string {
  return `“${clip(text, max)}”`;
}

function vagueScore(sentence: string): number {
  return VAGUE_WORDS.filter((word) => sentence.includes(word)).length * 100 + [...sentence].length;
}

function essay(text: string): string {
  const sentences = text
    .split(/[。！？!?；;\n]+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  if (sentences.length === 0) {
    return "这一段还看不出内容。你最想让读者知道什么？这一段可以分成几层意思，先写哪一层？哪个词可以换成更准确的说法？";
  }
  const first = quote(sentences[0]);
  // With several sentences the first and the last are quoted; with one, the same sentence is.
  const structure =
    sentences.length === 1
      ? `结构：这一段只有${first}一句。它可以分成几层意思？先写哪一层？`
      : `结构：结尾是${quote(sentences[sentences.length - 1])}。这几层意思的顺序，怎么排读起来更清楚？`;
  // The first sentence with the most general words, or the longest one.
  const language = sentences.reduce((best, sentence) => (vagueScore(sentence) > vagueScore(best) ? sentence : best));
  return `内容：开头是${first}。你最想让读者知道什么？${structure}语言：${quote(language)}这一句里，哪个词可以换成更准确的说法？`;
}

function wrongAnswer(): string {
  return "先别急着看答案。这道题错在哪一类：知识、方法、审题、计算，还是习惯？再回想一下，是哪一步漏掉了，或者想错了？";
}

/** Everyday topics: one sentence that keeps the exchange going when the student's sentence is about one. */
const SPEAKING_TOPICS: [RegExp, string][] = [
  [/\b(?:football|basketball|soccer|volleyball|tennis|swim|swimming|run|running|sport|sports|exercise)\b/i, "Sport is something many people enjoy talking about."],
  [/\b(?:music|song|songs|guitar|piano|drum|drums|violin|sing|singing|band)\b/i, "Music is a topic with a lot to share."],
  [/\b(?:food|eat|eating|cook|cooking|meal|breakfast|lunch|dinner|pizza|noodles|rice)\b/i, "Food is an easy topic to keep talking about."],
  [/\b(?:school|class|classes|teacher|teachers|homework|exam|exams|test|subject|english|math|history)\b/i, "School life gives you plenty to talk about."],
  [/\b(?:family|parents|parent|father|mother|dad|mum|mom|brother|sister|grandma|grandpa)\b/i, "Family is a topic most people have something to say about."],
  [/\b(?:book|books|read|reading|story|stories|novel)\b/i, "Books give you a lot to talk about."],
  [/\b(?:film|films|movie|movies|watch|watching|tv|television)\b/i, "Movies and TV are easy to keep a conversation going on."],
  [/\b(?:weekend|holiday|holidays|vacation|travel|trip|camp|camping)\b/i, "Trips and holidays make for a good conversation."],
  [/\b(?:dog|dogs|cat|cats|pet|pets|animal|animals)\b/i, "Animals are a favorite topic for many people."],
  [/\b(?:weather|rain|rainy|snow|snowy|sunny|wind|windy)\b/i, "The weather always gives you something to say."],
  [/\b(?:friend|friends|game|games|computer)\b/i, "Games with friends are a good thing to describe."],
];

/** General words a speaker can often replace with a more exact one. */
const GENERAL_ENGLISH = new Set([
  "good",
  "bad",
  "nice",
  "big",
  "small",
  "very",
  "really",
  "lot",
  "lots",
  "thing",
  "things",
  "stuff",
  "happy",
  "sad",
  "fun",
  "like",
  "love",
  "hate",
  "go",
  "went",
  "do",
  "did",
  "make",
  "made",
  "get",
  "got",
  "say",
  "said",
  "walk",
  "run",
  "eat",
  "play",
  "see",
  "look",
  "great",
  "cool",
  "okay",
  "ok",
  "interesting",
  "important",
  "beautiful",
  "pretty",
]);

function speaking(text: string): string {
  const topic = SPEAKING_TOPICS.find(([pattern]) => pattern.test(text))?.[1] ?? "That is a clear start to the exchange.";
  const words = text.match(/[A-Za-z']+/g) ?? [];
  // A general word if there is one; otherwise the longest word, and the first of those.
  const general = words.find((word) => GENERAL_ENGLISH.has(word.toLowerCase()));
  const longest = words.reduce((best, word) => (word.length > best.length ? word : best), words[0] ?? "");
  const word = clip(general ?? longest, 24);
  if (!word) return `${topic} Which word in your sentence would you like to say in another way?`;
  const question = general
    ? `The word “${word}” is a general one: which more exact word could take its place?`
    : `One word to look at is “${word}”: how else could you say it in that sentence?`;
  return `${topic} ${question}`;
}

/**
 * Common characters, each checked by hand: the two parts it is written
 * with, its radical (one of the two parts), its structure and a character it
 * is easily confused with. A character that is not here is sent to a
 * dictionary.
 */
type HanziStructure = "左右" | "上下" | "半包围" | "全包围";

const HANZI_ROWS: [string, string, string, string, HanziStructure, string][] = [
  ["明", "日", "月", "日", "左右", "朋"],
  ["休", "亻", "木", "亻", "左右", "体"],
  ["妈", "女", "马", "女", "左右", "吗"],
  ["吗", "口", "马", "口", "左右", "妈"],
  ["好", "女", "子", "女", "左右", "如"],
  ["晴", "日", "青", "日", "左右", "睛"],
  ["睛", "目", "青", "目", "左右", "晴"],
  ["清", "氵", "青", "氵", "左右", "晴"],
  ["请", "讠", "青", "讠", "左右", "清"],
  ["情", "忄", "青", "忄", "左右", "晴"],
  ["棵", "木", "果", "木", "左右", "颗"],
  ["课", "讠", "果", "讠", "左右", "棵"],
  ["河", "氵", "可", "氵", "左右", "何"],
  ["何", "亻", "可", "亻", "左右", "河"],
  ["喝", "口", "曷", "口", "左右", "渴"],
  ["渴", "氵", "曷", "氵", "左右", "喝"],
  ["住", "亻", "主", "亻", "左右", "往"],
  ["往", "彳", "主", "彳", "左右", "住"],
  ["他", "亻", "也", "亻", "左右", "地"],
  ["地", "土", "也", "土", "左右", "他"],
  ["池", "氵", "也", "氵", "左右", "他"],
  ["找", "扌", "戈", "扌", "左右", "我"],
  ["孩", "子", "亥", "子", "左右", "该"],
  ["姐", "女", "且", "女", "左右", "组"],
  ["妹", "女", "未", "女", "左右", "味"],
  ["浇", "氵", "尧", "氵", "左右", "烧"],
  ["烧", "火", "尧", "火", "左右", "浇"],
  ["钟", "钅", "中", "钅", "左右", "种"],
  ["种", "禾", "中", "禾", "左右", "钟"],
  ["话", "讠", "舌", "讠", "左右", "活"],
  ["活", "氵", "舌", "氵", "左右", "话"],
  ["歌", "哥", "欠", "欠", "左右", "哥"],
  ["唱", "口", "昌", "口", "左右", "晶"],
  ["听", "口", "斤", "口", "左右", "近"],
  ["吹", "口", "欠", "口", "左右", "欢"],
  ["红", "纟", "工", "纟", "左右", "江"],
  ["江", "氵", "工", "氵", "左右", "红"],
  ["抱", "扌", "包", "扌", "左右", "跑"],
  ["玩", "王", "元", "王", "左右", "完"],
  ["放", "方", "攵", "攵", "左右", "防"],
  ["鸭", "甲", "鸟", "鸟", "左右", "鸦"],
  ["鸦", "牙", "鸟", "鸟", "左右", "鸭"],
  ["灯", "火", "丁", "火", "左右", "打"],
  ["打", "扌", "丁", "扌", "左右", "灯"],
  ["校", "木", "交", "木", "左右", "郊"],
  ["桥", "木", "乔", "木", "左右", "骄"],
  ["汽", "氵", "气", "氵", "左右", "气"],
  ["字", "宀", "子", "宀", "上下", "学"],
  ["花", "艹", "化", "艹", "上下", "化"],
  ["草", "艹", "早", "艹", "上下", "早"],
  ["早", "日", "十", "日", "上下", "草"],
  ["爸", "父", "巴", "父", "上下", "吧"],
  ["吧", "口", "巴", "口", "左右", "爸"],
  ["完", "宀", "元", "宀", "上下", "玩"],
  ["忘", "亡", "心", "心", "上下", "忙"],
  ["忙", "忄", "亡", "忄", "左右", "忘"],
  ["蓝", "艹", "监", "艹", "上下", "篮"],
  ["篮", "竹", "监", "竹", "上下", "蓝"],
  ["星", "日", "生", "日", "上下", "早"],
  ["雷", "雨", "田", "雨", "上下", "雪"],
  ["雪", "雨", "彐", "雨", "上下", "雷"],
  ["芽", "艹", "牙", "艹", "上下", "牙"],
  ["景", "日", "京", "日", "上下", "影"],
  ["园", "囗", "元", "囗", "全包围", "圆"],
  ["圆", "囗", "员", "囗", "全包围", "园"],
  ["国", "囗", "玉", "囗", "全包围", "园"],
  ["远", "元", "辶", "辶", "半包围", "园"],
  ["近", "斤", "辶", "辶", "半包围", "听"],
  ["间", "门", "日", "门", "半包围", "问"],
  ["问", "门", "口", "门", "半包围", "间"],
  ["闪", "门", "人", "门", "半包围", "问"],
  ["医", "匚", "矢", "匚", "半包围", "区"],
];

export const HANZI_BANK: Record<string, { parts: [string, string]; radical: string; structure: HanziStructure; similar: string }> =
  Object.fromEntries(
    HANZI_ROWS.map(([char, first, second, radical, structure, similar]) => [
      char,
      { parts: [first, second] as [string, string], radical, structure, similar },
    ]),
  );

function hanzi(text: string): string {
  const characters = [...text.trim()].filter((char) => /[\u4e00-\u9fa5]/.test(char));
  if (characters.length !== 1) {
    return "一次只问一个字。请输入一个汉字，再来问它的部首、结构和形近字。";
  }
  const char = characters[0];
  const entry = HANZI_BANK[char];
  if (!entry) {
    return "这个字不在离线字表里，请先查字典。它的部首是什么？是什么结构？有没有和它长得很像、容易写混的字？笔顺也以字典为准。";
  }
  const [first, second] = entry.parts;
  const other = entry.structure === "左右" ? "上下" : "左右";
  // The radical is asked for as a choice between the two parts, and the structure as a choice too:
  // the bank is there to ask a question the student can answer, not to give the answer.
  return `“${char}”由“${first}”和“${second}”组成。它的部首是“${first}”还是“${second}”？是${entry.structure}结构还是${other}结构？它和“${entry.similar}”长得很像，写的时候哪里最容易混？笔顺以字典为准。`;
}

function reviewPlan(): string {
  return "先别急着排时间表。把这次要复习的内容分成三部分，哪一部分最弱？每天给这三部分各留多少时间？先说最弱的那一部分怎么安排。";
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
    case "cn_coach_poetry":
      reply = poetry(text);
      break;
    case "cn_coach_essay":
      reply = essay(text);
      break;
    case "cn_coach_wrong_answer":
      reply = wrongAnswer();
      break;
    case "cn_coach_speaking":
      reply = speaking(text);
      break;
    case "cn_coach_hanzi":
      reply = hanzi(text);
      break;
    case "cn_coach_review_plan":
      reply = reviewPlan();
      break;
    default:
      reply = "What have you tried so far?";
  }
  // Whether the reply states an answer is decided once, for every provider, by the coaching runner.
  return { reply, model: DEMO_MODEL, concern: null };
}
