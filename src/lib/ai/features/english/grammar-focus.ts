import { defineTool, list, record, s, type Infer } from "../tool";
import { englishNote, matchTopic, readEnglishInput, type EnglishInput, type TopicEntry } from "./common";

/**
 * 语法专项: a grammar point explained in Chinese, with English examples,
 * practice items with their answers and a Chinese explanation of each, and
 * the errors to expect. The offline provider holds the fifteen grammar
 * points a Chinese school teaches in the compulsory years; a point it does
 * not hold gets a general lesson on sentence patterns and a note that says
 * so. The depth of a grammar point differs from grade to grade, so the
 * teacher decides what to teach from it.
 */

const SHAPE = record({
  title: s(),
  explanation: s(),
  /** Example sentences, in English. */
  examples: list(),
  /** Each practice item: the sentence with a blank, the answer in English, and why, in Chinese. */
  practice: list(record({ prompt: s(), answer: s(), explanation: s() })),
  /** The errors to expect, in Chinese. */
  errors: list(),
  checkNote: s(),
});

export type GrammarFocusDraft = Infer<typeof SHAPE>;

export type GrammarFocusInput = EnglishInput;

interface GrammarEntry extends TopicEntry {
  /** The name of the point in English. */
  en: string;
  explanation: string;
  examples: string[];
  practice: { prompt: string; answer: string; explanation: string }[];
  errors: string[];
}

const BANK: GrammarEntry[] = [
  {
    name: "一般现在时",
    keys: ["一般现在时", "present simple", "simple present", "present tense", "现在时"],
    en: "Present Simple",
    explanation:
      "一般现在时表示经常性、习惯性的动作，或客观事实和真理。构成：主语是第三人称单数（he, she, it 等）时，动词加 -s 或 -es；其他主语用动词原形。否定句和疑问句借助助动词 don't / doesn't，助动词之后的动词用原形。常用时间状语：every day, often, usually, sometimes, on Sundays。",
    examples: [
      "I get up at six thirty every morning.",
      "She goes to school by bike.",
      "My father does not work on Sundays.",
      "Does your brother like playing football?",
    ],
    practice: [
      { prompt: "My sister ______ (go) to the library every Saturday.", answer: "goes", explanation: "主语 my sister 是第三人称单数，一般现在时动词加 -es。" },
      { prompt: "Tom and I ______ (be) in the same class.", answer: "are", explanation: "主语是复数，be 动词用 are。" },
      { prompt: "He ______ (not like) milk, but he likes orange juice.", answer: "doesn't like", explanation: "第三人称单数的否定用 doesn't，其后动词用原形。" },
      { prompt: "______ your father ______ (work) in a hospital?", answer: "Does; work", explanation: "一般现在时的一般疑问句用 Does 开头，后面的实义动词用原形。" },
    ],
    errors: [
      "第三人称单数后的动词漏加 -s：He go to school at seven. 应改为 He goes to school at seven.",
      "助动词后动词仍加 -s：She doesn't likes music. 应改为 She doesn't like music.",
      "be 动词与实义动词连用：I am go to school every day. 应改为 I go to school every day.",
      "疑问句语序错误：Does he likes English? 应改为 Does he like English?",
    ],
  },
  {
    name: "现在进行时",
    keys: ["现在进行时", "present continuous", "present progressive", "进行时"],
    en: "Present Continuous",
    explanation:
      "现在进行时表示说话此刻正在进行的动作，或现阶段一直在做的事。构成：be（am / is / are）+ 动词的 -ing 形式。否定句在 be 动词后加 not，疑问句把 be 动词提到主语前。常用时间状语：now, at the moment；祈使句 Look! 和 Listen! 也提示动作正在发生。",
    examples: [
      "Look! The children are playing football on the playground.",
      "I am reading an English story now.",
      "She is not watching TV at the moment.",
      "What are you doing?",
    ],
    practice: [
      { prompt: "Listen! Someone ______ (sing) in the next room.", answer: "is singing", explanation: "Listen! 提示动作正在发生；someone 看作单数，be 动词用 is。" },
      { prompt: "They ______ (have) a picnic in the park now.", answer: "are having", explanation: "主语 they 用 are；have 的 -ing 形式是 having。" },
      { prompt: "My mother ______ (not cook) now. She is talking on the phone.", answer: "isn't cooking", explanation: "否定句在 be 动词后加 not，动词仍用 -ing 形式。" },
      { prompt: "What ______ you ______ (do) at the moment?", answer: "are; doing", explanation: "特殊疑问句中 be 动词提前，动词用 -ing 形式。" },
    ],
    errors: [
      "漏掉 be 动词：He running on the playground. 应改为 He is running on the playground.",
      "be 动词与主语不一致：They is playing basketball. 应改为 They are playing basketball.",
      "动词 -ing 形式拼写错误：swiming, writting, puting. 应改为 swimming, writing, putting（双写尾字母）。",
      "把表示此刻的句子写成一般现在时：He plays football now. 应改为 He is playing football now.",
    ],
  },
  {
    name: "一般过去时",
    keys: ["一般过去时", "past simple", "simple past", "past tense", "过去时"],
    en: "Past Simple",
    explanation:
      "一般过去时表示过去某个时间发生的动作或存在的状态。构成：动词用过去式，规则动词加 -ed，不规则动词要单独记（如 go → went, see → saw, have → had）。否定句和疑问句借助助动词 didn't，其后动词用原形。be 动词的过去式是 was / were。常用时间状语：yesterday, last week, two days ago, in 2020。",
    examples: [
      "I visited my grandparents last weekend.",
      "We went to the zoo yesterday.",
      "She did not go to school yesterday, because she was ill.",
      "Did you see the film last night?",
    ],
    practice: [
      { prompt: "We ______ (go) to the Great Wall last summer.", answer: "went", explanation: "last summer 是过去时间，go 的过去式是 went。" },
      { prompt: "My brother ______ (be) very happy yesterday.", answer: "was", explanation: "主语是单数，be 动词的过去式用 was。" },
      { prompt: "Lily ______ (not do) her homework last night.", answer: "didn't do", explanation: "过去时的否定用 didn't，其后动词用原形。" },
      { prompt: "______ you ______ (take) any photos on the trip?", answer: "Did; take", explanation: "一般过去时的疑问句用 Did 开头，后面的动词用原形。" },
    ],
    errors: [
      "过去式与原形混用：I didn't went to the park. 应改为 I didn't go to the park.",
      "不规则动词过去式记错：buyed, goed, seeed. 应改为 bought, went, saw.",
      "be 动词过去式用错：They was at home yesterday. 应改为 They were at home yesterday.",
      "忘记用过去式：I visit my grandma yesterday. 应改为 I visited my grandma yesterday.",
    ],
  },
  {
    name: "现在完成时",
    keys: ["现在完成时", "present perfect", "完成时"],
    en: "Present Perfect",
    explanation:
      "现在完成时表示过去发生的动作对现在造成的影响，或从过去持续到现在的动作。构成：have / has + 动词的过去分词。否定句在 have / has 后加 not，疑问句把 have / has 提到主语前。常与 already, just, yet, ever, never, since, for 等连用；for 后接一段时间，since 后接过去的时间点。有具体过去时间（yesterday, last week）时用一般过去时，不用现在完成时。",
    examples: [
      "I have finished my homework, so I can go out to play.",
      "She has lived in this city for ten years.",
      "Have you ever been to Shanghai?",
      "He has not read the book yet.",
    ],
    practice: [
      { prompt: "My uncle ______ (buy) a new car. He is driving it now.", answer: "has bought", explanation: "buy 的过去分词是 bought；动作的结果现在仍然存在，用现在完成时。" },
      { prompt: "They have known each other ______ 2015.", answer: "since", explanation: "since 后接过去的时间点；for 后接一段时间。" },
      { prompt: "I ______ (not see) him for a long time.", answer: "haven't seen", explanation: "for a long time 表示持续到现在的一段时间，用现在完成时；see 的过去分词是 seen。" },
      { prompt: "______ you ever ______ (try) Chinese food?", answer: "Have; tried", explanation: "ever 常用于现在完成时的疑问句，try 的过去分词是 tried。" },
    ],
    errors: [
      "过去分词写成过去式：I have went to Beijing. 应改为 I have been to Beijing.",
      "与具体过去时间连用：I have seen the film yesterday. 应改为 I saw the film yesterday.",
      "since 与 for 混用：He has worked here since five years. 应改为 He has worked here for five years.",
      "have been to 与 have gone to 混用：have been to 表示“去过、人已回来”，have gone to 表示“去了、人还在那里”。",
    ],
  },
  {
    name: "一般将来时",
    keys: ["一般将来时", "future simple", "simple future", "future tense", "将来时", "be going to", "will"],
    en: "Future Simple",
    explanation:
      "一般将来时表示将来某个时间将要发生的动作或存在的状态。构成：will + 动词原形；be going to + 动词原形（表示计划、打算，或根据已有迹象作出的判断）。否定句在 will 后加 not（won't），或在 be 动词后加 not。疑问句把 will 或 be 动词提到主语前。常用时间状语：tomorrow, next week, in two days, in the future。",
    examples: [
      "I will call you tomorrow morning.",
      "We are going to visit the museum this Saturday.",
      "It will not rain this afternoon.",
      "Where will you go for the summer holiday?",
    ],
    practice: [
      { prompt: "Look at the dark clouds. It ______ (rain) soon.", answer: "is going to rain", explanation: "根据眼前的迹象作出判断，用 be going to。" },
      { prompt: "My parents ______ (go) to Beijing next week. They have bought the tickets.", answer: "are going to go", explanation: "已经买好票，说明是计划好的事，用 be going to；will go 也对。" },
      { prompt: "He ______ (not come) to the party tomorrow.", answer: "won't come", explanation: "一般将来时的否定用 won't，其后动词用原形。" },
      { prompt: "What ______ you ______ (do) this Sunday?", answer: "are; going to do", explanation: "询问计划用 be going to，后接动词原形；will; do 也对。" },
    ],
    errors: [
      "be going to 后接动词 -ing：I am going to playing football. 应改为 I am going to play football.",
      "will 后动词加 -s：She will goes to Shanghai. 应改为 She will go to Shanghai.",
      "be 动词与主语不一致：They is going to have a picnic. 应改为 They are going to have a picnic.",
      "时间状语与时态不符：I go to Beijing tomorrow. 应改为 I am going to Beijing tomorrow. 或 I will go to Beijing tomorrow.",
    ],
  },
  {
    name: "被动语态",
    keys: ["被动语态", "passive voice", "passive"],
    en: "Passive Voice",
    explanation:
      "被动语态表示主语是动作的承受者。构成：be + 及物动词的过去分词。be 动词的形式随时态和主语变化：一般现在时用 am / is / are，一般过去时用 was / were，一般将来时用 will be，现在完成时用 have / has been。含有情态动词时用“情态动词 + be + 过去分词”。注意：不及物动词（如 happen, appear, take place）没有被动语态。",
    examples: [
      "English is spoken in many countries.",
      "The bridge was built in 1998.",
      "The classroom will be cleaned this afternoon.",
      "The work must be finished before Friday.",
    ],
    practice: [
      { prompt: "Chinese ______ (speak) by more and more people now.", answer: "is spoken", explanation: "主语 Chinese 是动作的承受者，一般现在时的被动语态是 is / are + 过去分词。" },
      { prompt: "The window ______ (break) by the boy yesterday.", answer: "was broken", explanation: "yesterday 是过去时间，被动语态用 was / were + 过去分词。" },
      { prompt: "A new library ______ (build) in our school next year.", answer: "will be built", explanation: "next year 是将来时间，用 will be + 过去分词。" },
      { prompt: "The bike ______ (not repair) yet.", answer: "hasn't been repaired", explanation: "yet 常与现在完成时连用，被动语态是 has / have been + 过去分词。" },
    ],
    errors: [
      "漏掉 be 动词：The room cleaned every day. 应改为 The room is cleaned every day.",
      "be 动词与主语不一致：These books is written by Lu Xun. 应改为 These books are written by Lu Xun.",
      "过去分词写成过去式：The bridge was builded in 1990. 应改为 The bridge was built in 1990.",
      "不及物动词用被动：An accident was happened yesterday. 应改为 An accident happened yesterday.",
    ],
  },
  {
    name: "情态动词",
    keys: ["情态动词", "modal", "modal verb", "can", "must", "should", "may"],
    en: "Modal Verbs",
    explanation:
      "情态动词表示能力、许可、请求、义务、建议和推测等语气，不能单独作谓语，后面要接动词原形，没有人称和数的变化。can 表示能力或请求；may 表示许可或推测；must 表示必须或肯定的推测；should 表示建议；had better 表示“最好”。否定式直接在情态动词后加 not（can't, shouldn't, mustn't）。含有情态动词的一般疑问句把情态动词提到主语前。",
    examples: [
      "She can play the piano very well.",
      "May I use your dictionary?",
      "You should listen to the teacher carefully.",
      "We must not be late for school.",
    ],
    practice: [
      { prompt: "He ______ (swim) very fast. He is in the school swimming team.", answer: "can swim", explanation: "表示能力用 can，后接动词原形。" },
      { prompt: "You look tired. You ______ (go) to bed early tonight.", answer: "should go", explanation: "提出建议用 should，后接动词原形。" },
      { prompt: "— Must I hand in the homework today? — No, you ______.", answer: "needn't", explanation: "must 的否定回答用 needn't 或 don't have to，表示“不必”；mustn't 表示“禁止”。" },
      { prompt: "You'd better ______ (not stay) up late.", answer: "not stay", explanation: "had better 的否定式是 had better not，后接动词原形。" },
    ],
    errors: [
      "情态动词后加 to：You should to drink more water. 应改为 You should drink more water.",
      "情态动词后动词加 -s：He can plays basketball. 应改为 He can play basketball.",
      "must 的否定回答误用 mustn't：Must I go now? — No, you mustn't. 表示“不必”应用 needn't。",
      "把 can 的否定写成 don't can 或 cannotn't：应写作 can't 或 cannot。",
    ],
  },
  {
    name: "宾语从句",
    keys: ["宾语从句", "object clause"],
    en: "Object Clause",
    explanation:
      "宾语从句在句中作宾语，起连接作用的词有 that（无意义，常可省略）、whether / if（是否）、疑问词 who, what, where, when, why, how 等。注意三点：一是陈述语序，即“连接词 + 主语 + 谓语”；二是时态，主句是现在时，从句按需要选择时态，主句是过去时，从句一般用相应的过去时（客观真理除外）；三是 that 和 what 不能同时使用。",
    examples: [
      "I think that he is a good teacher.",
      "Could you tell me where the library is?",
      "She asked whether I had finished my homework.",
      "Do you know what time the meeting starts?",
    ],
    practice: [
      { prompt: "Could you tell me ______ the nearest bus stop is?", answer: "where", explanation: "从句缺少地点状语，用 where；注意从句用陈述语序。" },
      { prompt: "He said that he ______ (go) to Xi'an the day before.", answer: "had gone", explanation: "主句是过去时，从句用相应的过去时；过去的过去用过去完成时 had gone。" },
      { prompt: "I don't know ______ he will come tomorrow.", answer: "whether / if", explanation: "表示“是否”，用 whether 或 if；后面有 or not 时通常用 whether。" },
      { prompt: "She asked me ______ I liked the book.", answer: "whether / if", explanation: "表示“是否”，用 whether 或 if。" },
    ],
    errors: [
      "从句语序错误：Could you tell me where is the library? 应改为 Could you tell me where the library is?",
      "that 与 what 重复：He said that what he did it. 应改为 He said what he did.",
      "时态不一致：He said he will come yesterday. 应改为 He said he would come.",
      "if 与 whether 混用：I don't know if or not he will come. 后面有 or not 时用 whether。",
    ],
  },
  {
    name: "定语从句",
    keys: ["定语从句", "relative clause", "attributive clause", "who", "which"],
    en: "Relative Clause",
    explanation:
      "定语从句修饰一个名词（先行词），关系词既连接主从句，又在从句中充当成分。关系代词 who / whom 指人，which 指物，that 指人或物；关系副词 where 表示地点，when 表示时间，why 表示原因。关系代词在从句中作宾语时可以省略。当先行词被 the only, the first, the best、序数词或形容词最高级修饰，或先行词是 all, everything, nothing 等不定代词时，关系代词常用 that。",
    examples: [
      "The girl who is wearing a red coat is my sister.",
      "The book that I bought yesterday is very interesting.",
      "This is the house where I was born.",
      "I still remember the day when we first met.",
    ],
    practice: [
      { prompt: "The man ______ is standing at the gate is our new English teacher.", answer: "who / that", explanation: "先行词 the man 指人，关系代词在从句中作主语，用 who 或 that。" },
      { prompt: "The film ______ we saw last night was very moving.", answer: "that / which", explanation: "先行词 the film 指物，关系代词在从句中作宾语，用 that 或 which，也可以省略。" },
      { prompt: "This is the school ______ my mother works.", answer: "where", explanation: "先行词 the school 在从句中作地点状语，用 where。" },
      { prompt: "I still remember the day ______ we went to the Great Wall.", answer: "when", explanation: "先行词 the day 在从句中作时间状语，用 when。" },
    ],
    errors: [
      "关系词重复：The boy who he is sitting there is Tom. 应改为 The boy who is sitting there is Tom.",
      "where 与 which 混用：This is the city which I live. 应改为 This is the city where I live. 或 This is the city which I live in.",
      "which 指人：The teacher which teaches us English is Miss Li. 应改为 who / that。",
      "关系副词后仍用完整主谓：the house where he lives there. 应去掉 there。",
    ],
  },
  {
    name: "状语从句",
    keys: ["状语从句", "adverbial clause", "if", "when", "because", "although", "unless"],
    en: "Adverbial Clause",
    explanation:
      "状语从句修饰主句的动作或状态，常见的有时间状语从句（when, while, as, before, after, until, as soon as）、条件状语从句（if, unless）、原因状语从句（because, since, as）、让步状语从句（although, though）和目的状语从句（so that）。时间和条件状语从句遵循“主将从现”：主句用一般将来时，从句用一般现在时表示将来。although / though 不与 but 连用，because 不与 so 连用。",
    examples: [
      "I will call you as soon as I arrive in Beijing.",
      "If it rains tomorrow, we will stay at home.",
      "Although he is young, he knows a lot about computers.",
      "He got up early so that he could catch the first bus.",
    ],
    practice: [
      { prompt: "We will go for a picnic if it ______ (not rain) tomorrow.", answer: "doesn't rain", explanation: "条件状语从句中用一般现在时表示将来，不用 will。" },
      { prompt: "She was reading a book ______ her mother was cooking.", answer: "while", explanation: "两个动作同时进行，且都是持续性动作，用 while。" },
      { prompt: "______ he is only ten, he can look after himself well.", answer: "Although / Though", explanation: "表示让步，用 Although 或 Though；注意不能与 but 连用。" },
      { prompt: "I will wait for you ______ you come back.", answer: "until", explanation: "表示“直到……为止”，用 until。" },
    ],
    errors: [
      "主将从现掌握不好：If it will rain tomorrow, we will stay at home. 应改为 If it rains tomorrow, we will stay at home.",
      "although 与 but 连用：Although it was cold, but he went swimming. 应去掉 but。",
      "because 与 so 连用：Because he was ill, so he didn't come. 应去掉 so。",
      "until 用在肯定句中时主句谓语要用延续性动词：He will come back until six. 应改为 He won't come back until six.",
    ],
  },
  {
    name: "非谓语动词",
    keys: ["非谓语动词", "非谓语", "不定式", "动名词", "分词", "infinitive", "gerund", "participle", "non-finite"],
    en: "Non-finite Verbs",
    explanation:
      "非谓语动词在句中不作谓语，常见的有三种：动词不定式（to do）、动名词（doing）和分词（现在分词 doing / 过去分词 done）。不定式常表示目的或将来的动作；动名词常表示习惯性、抽象的动作；现在分词表示主动或正在进行的动作，过去分词表示被动或已完成的动作。常见搭配：want / decide / hope / plan / would like + to do；enjoy / finish / practise / mind / keep + doing；make / let sb. do。",
    examples: [
      "I want to go to the library this afternoon.",
      "She enjoys listening to music in her free time.",
      "The boy sitting by the window is my brother.",
      "The window broken by the storm has been repaired.",
    ],
    practice: [
      { prompt: "Would you like ______ (come) to my birthday party?", answer: "to come", explanation: "would like 后接动词不定式。" },
      { prompt: "He finished ______ (read) the story and returned the book.", answer: "reading", explanation: "finish 后接动名词。" },
      { prompt: "The girl ______ (wear) a blue dress is my cousin.", answer: "wearing", explanation: "现在分词短语作后置定语，表示主动、正在进行的动作。" },
      { prompt: "The problem ______ (discuss) at the meeting is very important.", answer: "discussed", explanation: "过去分词作后置定语，表示被动：问题被讨论。" },
    ],
    errors: [
      "enjoy / finish 后接不定式：I enjoy to play football. 应改为 I enjoy playing football.",
      "want / decide 后接动名词：I want going home. 应改为 I want to go home.",
      "分词与被修饰词的关系判断错误：the boy dressing a blue coat. 应改为 the boy wearing a blue coat.",
      "make / let 后接带 to 的不定式：The teacher made him to clean the blackboard. 应改为 made him clean the blackboard.",
    ],
  },
  {
    name: "名词性从句",
    keys: ["名词性从句", "noun clause", "主语从句", "表语从句", "同位语从句"],
    en: "Noun Clause",
    explanation:
      "名词性从句在句中起名词的作用，包括主语从句、宾语从句、表语从句和同位语从句。连接词有 that（无意义）、whether / if（是否）、疑问词 what, who, which, where, when, why, how 等。that 引导的从句作主语时常用 It 作形式主语（It is … that …）；what 在从句中充当主语、宾语或表语，不能与 that 同时使用；whether 可用于所有名词性从句，if 一般只用于宾语从句。",
    examples: [
      "What he said at the meeting surprised everyone.",
      "It is important that we learn from each other.",
      "The problem is that we do not have enough time.",
      "The news that our team won the match made us excited.",
    ],
    practice: [
      { prompt: "______ he told us yesterday was a surprise.", answer: "What", explanation: "从句缺少主语，表示“所……的事”，用 What。" },
      { prompt: "It is clear ______ the earth moves around the sun.", answer: "that", explanation: "It 作形式主语，that 引导真正的主语从句。" },
      { prompt: "The question is ______ we can finish the work on time.", answer: "whether", explanation: "表语从句表示“是否”，用 whether。" },
      { prompt: "We were surprised at the news ______ the old man had won the race.", answer: "that", explanation: "同位语从句说明 news 的具体内容，用 that。" },
    ],
    errors: [
      "what 与 that 重复：What that he said surprised us. 应改为 What he said surprised us.",
      "形式主语后误加不定式：It is important that we to learn. 应改为 It is important that we learn.",
      "表语从句误用 if：The question is if we can go. 应改为 whether we can go.",
      "同位语从句与定语从句混淆：the news which our team won the match. 同位语从句用 that，which 在从句中不充当成分。",
    ],
  },
  {
    name: "形容词比较级和最高级",
    keys: ["形容词比较级和最高级", "比较级", "最高级", "comparative", "superlative"],
    en: "Comparative and Superlative",
    explanation:
      "形容词比较级用于两者之间的比较，常见结构：比较级 + than，not as / so + 原级 + as，the + 比较级, the + 比较级（越……越……），比较级 + and + 比较级（越来越……）。最高级用于三者或三者以上的比较，结构是 the + 最高级 + in / of 范围。构成：一般直接加 -er / -est；重读闭音节双写尾字母加 -er / -est；辅音字母加 y 结尾变 y 为 i 加 -er / -est；多音节词前加 more / most；不规则变化 good → better → best, bad → worse → worst, many / much → more → most, little → less → least, far → farther / further → farthest / furthest。",
    examples: [
      "This box is heavier than that one.",
      "The weather is getting warmer and warmer.",
      "He is the tallest boy in our class.",
      "The film is not as interesting as the book.",
    ],
    practice: [
      { prompt: "My room is ______ (big) than yours.", answer: "bigger", explanation: "big 是重读闭音节，双写 g 再加 -er。" },
      { prompt: "This is ______ (good) film I have ever seen.", answer: "the best", explanation: "I have ever seen 提示用最高级；good 的最高级是 best，前面要加 the。" },
      { prompt: "The more you practise, ______ (good) your English will be.", answer: "the better", explanation: "the + 比较级, the + 比较级 结构；good 的比较级是 better。" },
      { prompt: "Tom is not as ______ (tall) as his brother.", answer: "tall", explanation: "not as … as 结构中用形容词原级。" },
    ],
    errors: [
      "比较级重复：more bigger, more taller. 应改为 bigger, taller。",
      "最高级前漏掉 the：He is tallest in our class. 应改为 He is the tallest in our class.",
      "比较对象不对等：My hair is longer than you. 应改为 My hair is longer than yours.",
      "不规则变化记错：gooder, badder, littler. 应改为 better, worse, less。",
    ],
  },
  {
    name: "冠词",
    keys: ["冠词", "article", "articles", "定冠词", "不定冠词"],
    en: "Articles",
    explanation:
      "冠词分为不定冠词 a / an 和定冠词 the。a 用于辅音音素开头的词前，an 用于元音音素开头的词前（an hour, an umbrella, an honest man）。the 表示特指、双方都知道的人或物、上文提到过的事物、独一无二的事物（the sun, the moon）、序数词和最高级前、乐器名称前（play the piano）。一日三餐、球类运动、星期、月份、季节等前一般不加冠词。",
    examples: [
      "She is an English teacher.",
      "The book on the desk is mine.",
      "I usually play the piano after school, and I play football with my friends.",
      "He waited for an hour, and then the bus came.",
    ],
    practice: [
      { prompt: "There is ______ umbrella in my schoolbag.", answer: "an", explanation: "umbrella 以元音音素开头，用 an。" },
      { prompt: "______ sun rises in the east.", answer: "The", explanation: "表示独一无二的事物用 the。" },
      { prompt: "My father likes playing ______ basketball, and my sister likes playing ______ violin.", answer: "不填; the", explanation: "球类运动前不加冠词，乐器名称前要加 the。" },
      { prompt: "It took us ______ hour to get there.", answer: "an", explanation: "hour 中的 h 不发音，以元音音素开头，用 an。" },
    ],
    errors: [
      "a 与 an 混用：a umbrella, a hour, an university. 应改为 an umbrella, an hour, a university（university 以辅音音素开头）。",
      "乐器前漏掉 the：She plays piano. 应改为 She plays the piano.",
      "球类运动前多加了 the：play the football. 应改为 play football.",
      "表示“一位英语老师”时漏掉冠词：She is English teacher. 应改为 She is an English teacher.",
    ],
  },
  {
    name: "介词",
    keys: ["介词", "preposition", "prepositions", "介词短语", "in on at"],
    en: "Prepositions",
    explanation:
      "介词表示时间、地点、方向、方式等关系。表示时间：in + 年 / 月 / 季节 / 一天中的时间段（in 2024, in May, in summer, in the morning），on + 具体某一天或其一部分（on Monday, on May 1st, on a cold morning），at + 具体时刻或固定短语（at 7:30, at noon, at night）。表示地点：in 表示在空间内部或大地点，on 表示在物体表面，at 表示在某一点或小地点。表示方式：by + 交通工具（by bus, by bike），on foot。固定搭配：be good at, be interested in, look forward to, get to, arrive in / at, be afraid of。",
    examples: [
      "Classes begin at eight o'clock in the morning.",
      "We usually go to school by bike, but sometimes on foot.",
      "The picture is on the wall, and the cat is under the chair.",
      "She is interested in Chinese history.",
    ],
    practice: [
      { prompt: "My birthday is ______ May 1st, and my sister's birthday is ______ May.", answer: "on; in", explanation: "具体某一天前用 on，月份前用 in。" },
      { prompt: "The plane will arrive ______ Beijing at seven ______ the evening.", answer: "in; in", explanation: "到达大地点用 arrive in；in the evening 是固定搭配。" },
      { prompt: "He usually goes to school ______ bike, but yesterday he went ______ foot.", answer: "by; on", explanation: "by + 交通工具（不加冠词）；步行是 on foot。" },
      { prompt: "My brother is good at ______ (play) basketball.", answer: "playing", explanation: "be good at 中的 at 是介词，后面接动名词。" },
    ],
    errors: [
      "时间介词混用：in Monday, on May, at the morning. 应改为 on Monday, in May, in the morning。",
      "arrive 后直接接地点：arrive Beijing. 应改为 arrive in Beijing 或 arrive at the station。",
      "by + 交通工具中间加冠词：by a bus, by the bike. 应改为 by bus, by bike。",
      "look forward to 后接动词原形：I look forward to see you. 应改为 I look forward to seeing you。",
    ],
  },
];

/** What a grammar point the bank does not hold gets: a general lesson, to be rewritten on the teacher's point. */
const GENERAL: GrammarEntry = {
  name: "句子成分与基本句型",
  keys: [],
  en: "Sentence Patterns",
  explanation:
    "英语句子的基本成分有主语、谓语、宾语、表语、定语、状语和补语。常见的五种基本句型是：① 主语 + 谓语（不及物动词）；② 主语 + 谓语 + 宾语；③ 主语 + 系动词 + 表语；④ 主语 + 谓语 + 间接宾语 + 直接宾语；⑤ 主语 + 谓语 + 宾语 + 宾语补足语。下面的例句依次对应这五种句型。分析句子时先找谓语动词，再确定主语和宾语，遇到长句先划分意群。",
  examples: [
    "The children laughed.",
    "I like English.",
    "The soup tastes good.",
    "My father gave me a new bike.",
    "We found the door open.",
  ],
  practice: [
    { prompt: "Find the subject and the verb: The little boy in a blue coat is my brother.", answer: "Subject: The little boy in a blue coat; verb: is", explanation: "主语可以是一个词组；in a blue coat 是介词短语作后置定语。" },
    { prompt: "The flowers ______ (smell) nice.", answer: "smell", explanation: "smell 在这里作系动词，后面接形容词作表语。" },
    { prompt: "My mother made me ______ (clean) my room.", answer: "clean", explanation: "make sb. do sth. 中用不带 to 的不定式作宾语补足语。" },
    { prompt: "He gave ______ (I) a book.", answer: "me", explanation: "give sb. sth. 中间接宾语用代词宾格。" },
  ],
  errors: [
    "把系动词后面的表语写成副词：The soup tastes well. 应改为 The soup tastes good.",
    "make / let / have sb. do 中误加 to：made me to clean. 应改为 made me clean.",
    "双宾语顺序颠倒：He gave a book me. 应改为 He gave me a book. 或 He gave a book to me.",
    "把 there be 句型与 have 混用：There have a book on the desk. 应改为 There is a book on the desk.",
  ],
};

function demo(p: GrammarFocusInput): GrammarFocusDraft {
  const facts = readEnglishInput(p);
  const entry = matchTopic(facts.topic, BANK);
  const point = entry ?? GENERAL;

  return {
    title: `语法专项：${point.name}（${point.en}）`,
    explanation: point.explanation,
    examples: point.examples,
    practice: point.practice,
    errors: point.errors,
    checkNote: englishNote({
      check:
        "请对照教材和本年级的教学要求，核对讲解的深度、例句和练习是否适合本年级；每个练习的答案和解析请逐题核对，例句中的语法现象不要超出本课的要求。",
      topic: facts.topic,
      subject: facts.subject,
      subjectZh: facts.subjectZh,
      isEnglish: facts.isEnglish,
      senior: facts.senior,
      notes: facts.notes,
      matched: Boolean(entry),
    }),
  };
}

export const grammarFocus = defineTool("grammar_focus", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学英语教师起草一份语法专项讲解，语法点、学段和年级由输入给出。除 examples 和 practice 中的 prompt、answer 用英语外，其余文字用简体中文。title 用“语法专项：语法点名称（英文名称）”的形式；explanation 讲解该语法点的构成、用法和注意事项，讲解的深度要符合输入给出的年级和学段；examples 给出四到五个例句；practice 给出四道练习，prompt 是带空格的英语句子，explanation 说明原因；errors 写出四到五个学生最容易犯的错误，每个错误给出错句和改法。语法讲解以通行的教学语法为准，不要引用或编造任何教材、课标或试题的原文和编号，不要出现学生姓名。checkNote 提醒教师对照教材核对讲解的深度、例句和每道练习的答案，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "一般现在时",
    subject: "English",
    subjectZh: "英语",
    gradeLevel: 5,
    stage: "小学",
    stageId: "primary",
    isEnglish: true,
    competencies: ["语言能力", "文化意识", "思维品质", "学习能力"],
    notes: "学生对第三人称单数加 -s 还不熟。",
  },
});
