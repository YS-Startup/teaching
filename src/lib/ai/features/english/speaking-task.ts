import { defineTool, list, record, s, type Infer } from "../tool";
import { TOPICS, englishNote, matchTopic, readEnglishInput, type EnglishInput, type TopicEntry } from "./common";

/**
 * 听说任务: a pair speaking task for a topic: the situation, the two roles,
 * sentence frames at the level of the class, a rubric and the errors a
 * Chinese learner is most likely to make. The situation, the rubric and the
 * errors are in Chinese; the roles and the frames are in English.
 */

const SHAPE = record({
  title: s(),
  situation: s(),
  /** The two roles, in English. */
  roles: list(),
  /** Sentence frames the students can use, in English. */
  frames: list(),
  rubric: list(record({ dimension: s(), lookFor: s() })),
  /** The errors to listen for, in Chinese. */
  errors: list(),
  checkNote: s(),
});

export type SpeakingTaskDraft = Infer<typeof SHAPE>;

export type SpeakingTaskInput = EnglishInput;

interface SpeakingEntry extends TopicEntry {
  title: string;
  situation: string;
  roles: string[];
  /** What the speakers should say, in Chinese. */
  points: string[];
  /** The language the task practises, in Chinese. */
  target: string;
  frames: { primary: string[]; junior: string[] };
  errors: string[];
}

const BANK: SpeakingEntry[] = [
  {
    ...TOPICS.school,
    title: "Welcome to Our School",
    situation: "新同学刚转到班里，对学校还不熟悉。班长带他参观校园，两人互相介绍学校生活。",
    roles: [
      "Student A: a new student who has just come to this class",
      "Student B: the class monitor who shows A around the school",
    ],
    points: ["学校有哪些场所", "学校生活的时间安排", "自己最喜欢的学科或活动"],
    target: "There be 句型和一般现在时",
    frames: {
      primary: [
        "Good morning! Welcome to our school.",
        "This is our classroom. It is big and bright.",
        "There is a playground behind the teaching building.",
        "How many English classes do you have in a week?",
        "My favourite subject is … because …",
      ],
      junior: [
        "Welcome to our school. Let me show you around.",
        "There are three buildings in our school: a teaching building, a library and a gym.",
        "Classes begin at eight, and we have four lessons in the morning.",
        "How do you like our school so far?",
        "My favourite subject is …, because the teacher always makes the lessons interesting.",
        "If you have any questions, you can ask me any time.",
      ],
    },
    errors: [
      "There have 的错误：There have a library in our school. 应改为 There is a library in our school.",
      "How many 的答语不完整：There are four. 最好说 There are four English classes.",
      "把“很喜欢”说成 very like：I very like English. 应改为 I like English very much.",
      "介绍场所时漏掉冠词：This is playground. 应改为 This is the playground. 或 This is our playground.",
    ],
  },
  {
    ...TOPICS.family,
    title: "A Family Photo",
    situation: "两人各带一张全家福，互相介绍自己的家庭成员和他们的职业、爱好，并说说家里最常一起做的一件事。",
    roles: ["Student A: a student who shows a photo of the family", "Student B: a classmate who asks about the people in the photo"],
    points: ["家庭成员及其称谓", "家人的职业或日常活动", "全家人常一起做的一件事"],
    target: "形容词性物主代词和一般现在时",
    frames: {
      primary: [
        "This is my family photo.",
        "This is my father. He is a …",
        "My mother is a … She works in a …",
        "My sister likes … She often …",
        "We often … together on Sundays.",
      ],
      junior: [
        "There are four people in my family: my parents, my sister and me.",
        "My father works as a … in a …, and he is always busy on weekdays.",
        "My mother is good at cooking. She makes the best dumplings in our family.",
        "What does your brother do in his free time?",
        "The person I admire most is …, because …",
        "Every weekend we …, which makes us closer.",
      ],
    },
    errors: [
      "物主代词用错：说自己的照片时用 This is her photo. 应改为 This is my photo. / This is our photo.",
      "职业前漏掉冠词：My father is doctor. 应改为 My father is a doctor.",
      "he 和 she 不分：My sister is a nurse. He works in a hospital. 应改为 She works in a hospital.",
      "疑问句语序错误：What your father do? 应改为 What does your father do?",
    ],
  },
  {
    ...TOPICS.shopping,
    title: "At the Shop",
    situation: "一人扮演顾客，要为家人或朋友买一件礼物；另一人扮演店员，询问需求、推荐商品并说明价格。最后两人商量决定买哪一件。",
    roles: ["Student A: a customer who wants to buy a present", "Student B: a shop assistant who helps the customer"],
    points: ["要买什么、送给谁", "商品的颜色、大小和价格", "最后买了什么、花了多少钱"],
    target: "询问价格和喜好的一般疑问句、How much 句型",
    frames: {
      primary: [
        "Good afternoon. Can I help you?",
        "I want to buy a … for my …",
        "What colour would you like?",
        "How much is it? It is … yuan.",
        "I will take it. Here is the money.",
      ],
      junior: [
        "I'm looking for a present for my … Could you give me some advice?",
        "What size does he wear?",
        "How much does this one cost? It's … yuan, but it's on sale today.",
        "It's a little too expensive for me. Do you have a cheaper one?",
        "I'll take this one. Can I pay by phone?",
        "If it doesn't fit, can I change it?",
      ],
    },
    errors: [
      "问价格误用 How many：How many is it? 应改为 How much is it?",
      "把“给你”说成 Give you. 应改为 Here you are.",
      "this 和 it 混用：How much is this? 回答用 It is twenty yuan.",
      "主谓不一致：These shoes is nice. 应改为 These shoes are nice.",
    ],
  },
  {
    ...TOPICS.weather,
    title: "The Weather Report",
    situation: "两人根据一周天气预报表，互相询问并说明每天的天气和温度，最后商量周末适合做什么活动。",
    roles: [
      "Student A: a student who has the weather report for the week",
      "Student B: a classmate who plans an activity for the weekend",
    ],
    points: ["每天的天气和温度", "天气变化的时间", "周末打算做什么"],
    target: "一般将来时（be going to / will）和询问天气的句型",
    frames: {
      primary: [
        "What's the weather like today?",
        "It is sunny / cloudy / rainy / windy.",
        "What will the weather be like tomorrow?",
        "It will be … tomorrow.",
        "Let's … this weekend.",
      ],
      junior: [
        "What's the weather like today? It's …, and the temperature is … degrees.",
        "The weather report says it will rain tomorrow, so we'd better take an umbrella.",
        "The temperature will drop to … degrees tonight, so put on your coat.",
        "What are you going to do this weekend if it is sunny?",
        "I think it's a good idea to …, because …",
        "If it rains, we can … instead.",
      ],
    },
    errors: [
      "询问天气用 How is the weather today? 课本句型是 What's the weather like today?",
      "一般将来时结构错误：It will be rain tomorrow. 应改为 It will rain tomorrow.",
      "be going to 后接动词 -ing：I am going to playing football. 应改为 I am going to play football.",
      "温度表达：It's 20 degree. 应改为 It's 20 degrees.",
    ],
  },
  {
    ...TOPICS.travel,
    title: "Planning a Trip",
    situation: "两人打算假期一起去旅行，互相询问想去的地方、交通方式、停留时间和要带的物品，最后商定行程。",
    roles: [
      "Student A: a student who wants to plan a holiday trip",
      "Student B: a friend who has just been to the place A wants to visit",
    ],
    points: ["想去的地方和原因", "交通方式和时间", "要带的物品和注意事项"],
    target: "一般过去时（谈过去的旅行）和一般将来时（谈计划）",
    frames: {
      primary: [
        "Where did you go last summer?",
        "I went to … with my …",
        "How did you get there? I went there by …",
        "What did you see there? I saw …",
        "I am going to … this summer.",
      ],
      junior: [
        "Have you ever been to …? I went there with my family two years ago.",
        "How did you get there? We took a train, and it took about … hours.",
        "What was the weather like when you were there?",
        "What should I take with me? You'd better take …, because …",
        "I'm going to spend … days there, and I can't wait.",
        "The place I want to visit most is …, because …",
      ],
    },
    errors: [
      "时态混用：I go to Xi'an last summer. 应改为 I went to Xi'an last summer.",
      "take 和 bring 混用：带去某地用 take，带回某地用 bring。",
      "问路上花的时间：How long did you get there? 应改为 How long did it take you to get there?",
      "cost、spend 和 pay 混用：I cost two hundred yuan on the ticket. 应改为 I spent two hundred yuan on the ticket.",
    ],
  },
  {
    ...TOPICS.hobbies,
    title: "Talking About Hobbies",
    situation: "两人互相询问各自的兴趣爱好、什么时候开始、为什么喜欢，并邀请对方一起参加一项活动。",
    roles: [
      "Student A: a student who talks about a favourite hobby",
      "Student B: a classmate who asks questions and invites A to join an activity",
    ],
    points: ["各自的兴趣爱好", "什么时候开始、为什么喜欢", "邀请对方一起做什么"],
    target: "like / love / enjoy 后接动词 -ing 形式和一般现在时",
    frames: {
      primary: [
        "What do you like doing in your free time?",
        "I like … / I love … / I enjoy …",
        "When did you start? I started … years ago.",
        "Why do you like it? Because it is …",
        "Would you like to … with me this Sunday?",
      ],
      junior: [
        "What are you interested in? I'm keen on …, and I've been doing it for … years.",
        "How did you get started? My father taught me when I was …",
        "What do you like most about it? It helps me relax after a busy day.",
        "Are you free this Saturday? Would you like to join us?",
        "I'd love to, but I have to … Maybe next time.",
        "Why don't we … together? That sounds like a good idea.",
      ],
    },
    errors: [
      "enjoy / like 后接动词原形：I enjoy play basketball. 应改为 I enjoy playing basketball.",
      "Would you like to 后接动词 -ing：Would you like to playing football? 应改为 Would you like to play football?",
      "回答邀请时答非所问：Would you like to join us? — Yes, I would. 肯定回答用 Yes, I'd love to.",
      "because 和 so 连用：Because it is fun, so I like it. 应去掉 so，或去掉 Because。",
    ],
  },
  {
    ...TOPICS.health,
    title: "Giving Health Advice",
    situation: "一人扮演身体不舒服的同学，另一人扮演朋友，询问症状、给出建议并说明理由。最后两人一起说出三条健康的生活习惯。",
    roles: ["Student A: a student who does not feel well", "Student B: a friend who gives advice"],
    points: ["哪里不舒服、持续了多久", "朋友给出的建议和理由", "三条健康的生活习惯"],
    target: "询问症状的 What's the matter 句型和提出建议的 should / had better 句型",
    frames: {
      primary: [
        "What's the matter?",
        "I have a headache / a cold / a toothache.",
        "You should … and …",
        "You'd better not …",
        "It's important to … every day.",
      ],
      junior: [
        "What's the matter with you? You look pale.",
        "I've had a headache since yesterday, and I feel tired.",
        "How long have you felt like this?",
        "You'd better see a doctor and take some medicine.",
        "It's important to keep a balanced diet and exercise regularly.",
        "If you keep staying up late, you'll feel even worse.",
      ],
    },
    errors: [
      "What's the matter 的答语用 I am headache. 应改为 I have a headache.",
      "should 后接带 to 的不定式：You should to drink more water. 应改为 You should drink more water.",
      "had better 的否定式：You had better not to eat too much candy. 应改为 You had better not eat too much candy.",
      "advice 是不可数名词：give you some advices. 应改为 give you some advice.",
    ],
  },
  {
    ...TOPICS.environment,
    title: "Protect Our Environment",
    situation: "两人围绕校园或社区的环境问题，互相说出发现的问题、原因和解决办法，并商量班级环保活动。",
    roles: [
      "Student A: a student who has found a waste problem at school",
      "Student B: a classmate who suggests what the class can do",
    ],
    points: ["存在的环境问题", "问题产生的原因", "解决办法和班级活动"],
    target: "情态动词 should / can 和被动语态的基本用法",
    frames: {
      primary: [
        "There is a lot of rubbish in the …",
        "We should … to keep our school clean.",
        "We can put the rubbish in the bin.",
        "Don't throw … on the ground.",
        "Let's … together.",
      ],
      junior: [
        "I've noticed that there is … in our school, and it makes the place look dirty.",
        "What do you think we should do about it?",
        "We could put up some posters to remind students to …",
        "Rubbish should be sorted into four groups before it is taken away.",
        "If everyone takes a small step, our school will become greener.",
        "Let's start with our own classroom.",
      ],
    },
    errors: [
      "情态动词后接带 to 的不定式：We should to save water. 应改为 We should save water.",
      "被动语态漏掉 be：Rubbish should sort. 应改为 Rubbish should be sorted.",
      "用 There have 表示“某处有”：There have much rubbish. 应改为 There is a lot of rubbish.",
      "everyone 作主语时动词仍用复数：Everyone should protects the earth. 应改为 Everyone should protect the earth.",
    ],
  },
  {
    ...TOPICS.technology,
    title: "Using Technology Wisely",
    situation: "一人想用手机或电脑查资料、做作业，另一人提醒合理使用电子产品，两人讨论好处、风险和约定。",
    roles: [
      "Student A: a student who wants to use a phone or a computer for study",
      "Student B: a friend who talks about the good and bad sides of technology",
    ],
    points: ["用电子产品做什么", "好处和风险", "约定怎么合理使用"],
    target: "现在完成时和表示建议的句型",
    frames: {
      primary: [
        "Can I use your computer? Sure. Here you are.",
        "I use the computer to …",
        "It is useful, but don't play games for too long.",
        "How long do you use it every day?",
        "I use it for … every day.",
      ],
      junior: [
        "Have you ever used the Internet to look for information?",
        "Yes, I have. It's convenient, but there is a lot of false information online.",
        "How long do you spend on the phone every day?",
        "I think we should agree on a time limit, because too much screen time is bad for our eyes.",
        "We can use technology to study, but we shouldn't let it replace our own thinking.",
        "Why don't we … instead of …?",
      ],
    },
    errors: [
      "现在完成时和一般过去时混用：I have used the computer yesterday. 有具体过去时间时应改为 I used the computer yesterday.",
      "spend 表示花时间时介词用 on：I spend two hours on my phone every day. 不能换成 for。",
      "use … to do 和 use … for 混用：I use the computer for look for information. 应改为 I use the computer to look for information.",
      "because 和 so 连用：Because it is useful, so I use it every day. 应去掉 so。",
    ],
  },
  {
    ...TOPICS.culture,
    title: "Introducing a Chinese Festival",
    situation: "一人扮演来中国学习的外国朋友，想了解中国的传统节日；另一人介绍一个节日的名称、时间、习俗和意义。",
    roles: [
      "Student A: a foreign student who wants to learn about Chinese festivals",
      "Student B: a Chinese student who introduces a festival",
    ],
    points: ["节日的名称和时间", "节日的主要习俗", "节日表达的意义"],
    target: "一般现在时、被动语态和 which 引导的定语从句",
    frames: {
      primary: [
        "What festival do you like best?",
        "I like the Spring Festival best.",
        "It is in January or February.",
        "Before the festival, we …",
        "On that day, we eat … and …",
      ],
      junior: [
        "Which Chinese festival are you most interested in?",
        "The Spring Festival is the most important festival in China, and it comes in January or February.",
        "Before the festival, people clean their houses and buy new clothes, because they want to sweep away bad luck.",
        "On New Year's Eve, families get together and have a big dinner.",
        "It's a festival which brings families together.",
        "What do people usually do at the Lantern Festival?",
      ],
    },
    errors: [
      "月份前误用 on：on January. 应改为 in January.",
      "节日名前漏掉 the：I like Spring Festival. 应改为 I like the Spring Festival.",
      "which 从句的谓语动词与先行词不一致：a festival which bring families together. 应改为 which brings。",
      "“在除夕”误用 in：in New Year's Eve. 应改为 on New Year's Eve.",
    ],
  },
];

/** What a topic the bank does not hold gets: a task at the right level, to be rewritten on the teacher's topic. */
const GENERAL: SpeakingEntry = {
  name: "通用示例",
  keys: [],
  title: "Talking About Your Day",
  situation: "两人互相询问今天做了什么、感觉如何、明天打算做什么，并互相提出一条建议。",
  roles: [
    "Student A: a student who talks about his or her day",
    "Student B: a classmate who asks questions and gives advice",
  ],
  points: ["今天做了什么", "感觉如何、为什么", "明天的打算和一条建议"],
  target: "一般过去时和一般将来时",
  frames: {
    primary: [
      "What did you do today?",
      "I … this morning. Then I …",
      "How did you feel? I felt … because …",
      "What are you going to do tomorrow?",
      "I am going to …",
    ],
    junior: [
      "What did you do today?",
      "I spent the morning …, and in the afternoon I …",
      "How did you feel about it? I felt …, because …",
      "What are you going to do tomorrow?",
      "I'm going to …, and I think I should …",
      "If you need help, you can ask me.",
    ],
  },
  errors: [
    "时态混用：I go to the park yesterday. 应改为 I went to the park yesterday.",
    "be going to 后接动词 -ing：I am going to playing football. 应改为 I am going to play football.",
    "because 和 so 连用：Because I was busy, so I did not go. 应去掉 so。",
    "主谓不一致：He go to school by bike. 应改为 He goes to school by bike.",
  ],
};

function demo(p: SpeakingTaskInput): SpeakingTaskDraft {
  const facts = readEnglishInput(p);
  const entry = matchTopic(facts.topic, BANK);
  const task = entry ?? GENERAL;
  const primary = facts.level === "primary";

  return {
    title: `听说任务：${task.name} · ${task.title}`,
    situation: `${task.situation}${
      primary
        ? "本任务适合小学：两人一组，每人轮流说 4—6 句话。"
        : "本任务适合初中：两人一组，完成 8—10 句话的对话，尽量使用从句和连接词。"
    }`,
    roles: task.roles,
    frames: task.frames[facts.level],
    rubric: [
      { dimension: "内容要点", lookFor: `是否说到了：${task.points.join("、")}。` },
      { dimension: "目标语言", lookFor: `是否用上了“${task.target}”，句型是否正确。` },
      {
        dimension: "发音与语调",
        lookFor: primary ? "语音基本正确，语调自然，音量能让同伴听清。" : "语音、语调基本正确，重音和连读自然，语速适中。",
      },
      { dimension: "交际互动", lookFor: "是否认真倾听并回应对方，是否使用礼貌用语，遇到困难时能否换一种说法。" },
    ],
    errors: task.errors,
    checkNote: englishNote({
      check:
        "请核对情境、角色和句型是否适合本年级，核对评价维度是否与本课目标一致；课堂使用前请先找两位教师试做一遍，句型中的省略号由学生自己补全。",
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

export const speakingTask = defineTool("speaking_task", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学英语教师起草一份两人一组的听说任务，主题、学段和年级由输入给出。除 roles 和 frames 用英语外，其余文字用简体中文。title 用“听说任务：中文主题名 · 英文标题”的形式；situation 写情境和分组要求；roles 写两个角色；frames 给出五到六个可以直接使用的句型，句型要符合输入给出的年级和学段；rubric 写三到四个评价维度，每个维度说明观察什么；errors 写四到五个学生最容易犯的错误，每个错误给出错句和改法。评价维度只评价表达，不打分、不排名。不要引用或编造任何教材、课标或试题的原文和编号，不要出现学生姓名。checkNote 提醒教师核对情境、句型和评价维度是否适合本年级，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "校园生活",
    subject: "English",
    subjectZh: "英语",
    gradeLevel: 7,
    stage: "初中",
    stageId: "junior",
    isEnglish: true,
    competencies: ["语言能力", "文化意识", "思维品质", "学习能力"],
    notes: "班里刚转来一名新同学，下周的口语课想用这个情境。",
  },
});
