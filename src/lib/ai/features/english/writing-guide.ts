import { defineTool, list, record, s, type Infer } from "../tool";
import { TOPICS, englishNote, matchTopic, readEnglishInput, writingRange, type EnglishInput, type TopicEntry } from "./common";

/**
 * 书面表达指导: how to write one kind of text: an analysis of the task, an
 * outline, useful expressions, a rubric and a model text. The analysis and
 * the rubric are in Chinese; the outline, the expressions and the model are
 * in English. The offline provider holds the thirteen kinds of writing a
 * Chinese school sets, each with a model at primary level and one at junior
 * level. A model is there to be read for its structure and language, never
 * to be handed in as a student's own work.
 */

const SHAPE = record({
  title: s(),
  /** 审题: genre, person, tense and content, in Chinese. */
  analysis: list(),
  /** The plan of the text, in English. */
  outline: list(),
  /** Useful expressions, in English. */
  expressions: list(),
  rubric: list(record({ dimension: s(), lookFor: s() })),
  /** A model text, in English. */
  model: s(),
  checkNote: s(),
});

export type WritingGuideDraft = Infer<typeof SHAPE>;

export interface WritingGuideInput extends EnglishInput {
  /** The shortest and longest the model text should be, in words, worked out by rule from the stage. */
  minWords: number;
  maxWords: number;
}

interface WritingEntry extends TopicEntry {
  /** The kind of writing in English. */
  en: string;
  analysis: string[];
  outline: string[];
  expressions: string[];
  /** What the text must include, in Chinese. */
  content: string;
  /** The language it practises, in Chinese. */
  language: string;
  /** How the text is organised, in Chinese. */
  structure: string;
  model: { primary: string; junior: string };
}

const BANK: WritingEntry[] = [
  {
    name: "自我介绍",
    keys: ["自我介绍", "self-introduction", "introduce myself", "myself", "about me", "介绍自己"],
    en: "Self-introduction",
    analysis: [
      "体裁：记叙文，以第一人称 I 为主。",
      "内容：姓名、年龄、年级或学校、兴趣爱好、性格特点，可以加一句今后的打算。",
      "时态：一般现在时为主；谈过去的经历用一般过去时，谈打算用一般将来时。",
      "结构：先问候并介绍基本情况，再写爱好和特点，最后用一句话结尾。",
    ],
    outline: [
      "Greeting: Hello, everyone. My name is …",
      "Basic information: age, school, grade and class",
      "Hobbies and interests: what I like doing in my free time",
      "Personality: what kind of person I am, with an example",
      "Closing: what I hope to do in the future",
    ],
    expressions: [
      "My name is …, and I am … years old.",
      "I am a student in Grade … at … School.",
      "In my free time, I enjoy …",
      "I am good at …, and I am interested in …",
      "I hope to … in the future.",
    ],
    content: "姓名、年龄、学校或年级、兴趣爱好、性格特点和今后的打算",
    language: "一般现在时、be 动词和 like / enjoy / be good at 等表达",
    structure: "是否按“问候—基本情况—爱好与特点—结尾”组织，句子之间是否有过渡",
    model: {
      primary: `Hello, everyone. My name is Li Hua. I am twelve years old. I am a student in Grade Six at Hongxing Primary School. I have short black hair, and I wear glasses. I like reading books and playing badminton. I am good at drawing. My favourite subject is English, because I like talking with people from other countries. I am a kind boy, and I always help my classmates. I hope to make more friends here. Thank you.`,
      junior: `Hello, everyone. My name is Li Hua. I am thirteen years old, and I am in Grade Seven at No. 3 Middle School. I live with my parents and my little sister in a flat near my school.

I have many hobbies. In my free time, I enjoy reading science books and playing basketball with my classmates. I am not very good at basketball, but I run fast, and I never give up.

My friends say I am a patient and helpful person. I always try to help others when they are in trouble. In the future, I hope to become a doctor. Thank you.`,
    },
  },
  {
    name: "家庭与朋友",
    keys: ["家庭与朋友", "家庭", "家人", "朋友", "family", "friend", "friends", "my family", "best friend"],
    en: "Family and Friends",
    analysis: [
      "体裁：记叙文，介绍家人或朋友。",
      "内容：人物的外貌、职业或身份、性格、爱好，以及自己与他（她）的关系或一件难忘的事。",
      "时态：一般现在时为主；写过去的事用一般过去时。",
      "结构：先介绍人物基本情况，再写性格和爱好，最后写一件小事或自己的感受。",
    ],
    outline: [
      "Introduction: who the person is and how I know him or her",
      "Appearance and job: what he or she looks like and does",
      "Personality and hobbies: what he or she is like and likes",
      "A small story or an example",
      "Closing: how I feel about the person",
    ],
    expressions: [
      "There are … people in my family.",
      "My father is a …, and he works in …",
      "He / She is tall and thin, with short black hair.",
      "He / She is kind and patient, and he / she always …",
      "I love my family very much.",
    ],
    content: "人物的身份和外貌、性格和爱好、一件具体的事例、对人物的情感",
    language: "一般现在时、描写人物的形容词和 because 引导的原因状语从句",
    structure: "是否先介绍人物再展开事例，结尾是否表达了自己的感受",
    model: {
      primary: `There are four people in my family. They are my father, my mother, my sister and me. My father is tall. He is a doctor, and he works in a hospital. My mother is an English teacher. She is kind, and she often tells me stories. My sister is six years old. She has long black hair and big eyes. She likes dancing and singing. We often play games together on Sundays. I love my family very much.`,
      junior: `I would like to tell you about my best friend, Zhang Lei. We have been classmates for three years, and we sit next to each other.

Zhang Lei is a tall boy with short black hair. He is the most patient person I know. He is always ready to help others. Last term, I was ill for a week. He copied the notes for me every day and explained the maths problems after school. Thanks to his help, I did not fall behind.

Zhang Lei is also good at drawing. He drew a picture of our class for the school art show and won the first prize. I am lucky to have such a friend.`,
    },
  },
  {
    name: "校园生活",
    keys: ["校园生活", "校园", "学校生活", "school life", "school", "campus", "my school day", "学校"],
    en: "School Life",
    analysis: [
      "体裁：记叙文，介绍学校或校园生活。",
      "内容：学校的位置和环境、校园里的场所、每天的作息、喜欢的学科或活动。",
      "时态：一般现在时为主；写一次活动用一般过去时。",
      "结构：先介绍学校概况，再写一天的校园生活或一次活动，最后写感受。",
    ],
    outline: [
      "Introduction: the name and location of the school",
      "Places: classroom building, playground, library, garden",
      "A day at school: when classes begin, what subjects I have",
      "An activity I enjoy: a sports meeting, a club or a trip",
      "Closing: why I love my school",
    ],
    expressions: [
      "My school is a beautiful place.",
      "There are … in our school.",
      "Classes begin at …, and we have … lessons in the morning.",
      "My favourite subject is …, because …",
      "I love my school very much.",
    ],
    content: "学校的名称和位置、校园场所、校园生活或一次活动、自己的感受",
    language: "一般现在时、There be 句型和表示时间的介词短语",
    structure: "是否按“概况—场所—生活或活动—感受”展开，句子是否连贯",
    model: {
      primary: `My school is Hongxing Primary School. It is near a small park. There are twenty-four classes in our school. There is a big playground in front of the teaching building. We often play football there. There is also a library and a small garden. I like the garden best, because there are many beautiful flowers in it. Classes begin at eight o'clock. We have four lessons in the morning and two in the afternoon. I have English, maths, Chinese and science. I love my school.`,
      junior: `I study at No. 3 Middle School. It is a big school with about one thousand students. There is a wide playground and a tall teaching building. Behind the building, there is a small garden with many trees.

Our school life is busy but colourful. Classes begin at eight, and we have four lessons in the morning. In the afternoon, we have two lessons and an hour of activities. I am in the English club, and we meet every Friday to practise speaking.

Last month, we had a sports meeting. My classmates and I took part in the relay race. We did not win, but we were still happy, because we tried our best. I love my school life.`,
    },
  },
  {
    name: "兴趣爱好",
    keys: ["兴趣爱好", "爱好", "兴趣", "hobby", "hobbies", "interest", "my hobby"],
    en: "Hobbies and Interests",
    analysis: [
      "体裁：记叙文，介绍自己的兴趣爱好。",
      "内容：爱好是什么、什么时候开始、为什么喜欢、从中得到了什么。",
      "时态：一般现在时为主；写开始的时间用一般过去时。",
      "结构：先点明爱好，再写起因和经过，最后写收获或打算。",
    ],
    outline: [
      "Introduction: what my favourite hobby is",
      "How it started: when and how I began",
      "Why I like it: what makes it enjoyable",
      "What I have learned or gained",
      "Closing: a wish for the future",
    ],
    expressions: [
      "My favourite hobby is …",
      "I began to … when I was …",
      "I like it, because it makes me …",
      "It helps me to …",
      "I will keep … in the future.",
    ],
    content: "爱好是什么、开始的时间和原因、喜欢的理由、从中得到的收获",
    language: "一般现在时和一般过去时、like / enjoy / be interested in 后接动名词",
    structure: "是否按“点明爱好—起因—理由—收获”展开，结尾是否自然",
    model: {
      primary: `My favourite hobby is playing basketball. I began to play it when I was eight. My father taught me. At first, I could not throw the ball into the basket. I practised every day after school. Now I can play well, and I am in the school team. I like basketball, because it makes me strong and happy. I have many good friends in the team. I will keep playing it.`,
      junior: `Reading is my favourite hobby. I began to read storybooks when I was in Grade Three, and now I read for half an hour every day.

I like reading, because books open a door to a bigger world. Through books, I have visited deserts, climbed high mountains and met people who lived a thousand years ago. Reading also teaches me to think. When I meet a problem, I often remember a character in a book who never gave up.

Reading is not always easy. Some English books are difficult for me, but I keep a dictionary beside me and look up the new words. I believe that reading will be my lifelong friend.`,
    },
  },
  {
    name: "节日",
    keys: ["节日", "festivals", "festival", "holiday", "spring festival", "christmas", "春节", "中秋"],
    en: "Festivals",
    analysis: [
      "体裁：说明文或记叙文，介绍一个节日。",
      "内容：节日的名称、时间、由来（可略写）、主要习俗和意义。",
      "时态：一般现在时为主；写一次难忘的过节经历用一般过去时。",
      "结构：先介绍节日和时间，再写习俗，最后写意义或自己的感受。",
    ],
    outline: [
      "Introduction: the name of the festival and when it comes",
      "Customs: what people do before and during the festival",
      "Food: what people eat",
      "Meaning: why the festival is important",
      "Closing: how I feel about it",
    ],
    expressions: [
      "The Spring Festival is the most important festival in China.",
      "It comes in January or February.",
      "Before the festival, people usually …",
      "On that day, families get together and …",
      "It is a festival which brings families together.",
    ],
    content: "节日的名称和时间、节前的准备、节日当天的习俗和食物、节日的意义",
    language: "一般现在时、被动语态和 which 引导的定语从句",
    structure: "是否按“名称与时间—习俗—意义”展开，段落是否清晰",
    model: {
      primary: `The Spring Festival is the most important festival in China. It comes in January or February. Before the festival, my family clean the house and buy new clothes. On New Year's Eve, we have a big dinner. We eat dumplings, and my mother makes them with my grandma. After dinner, we watch the Spring Festival Gala on TV. The next morning, I get red packets from my parents and grandparents. I like the Spring Festival, because my family are all together.`,
      junior: `The Mid-Autumn Festival is one of the most important traditional festivals in China. It comes in September or October, when the moon is at its brightest and roundest.

Before the festival, people buy mooncakes and fruit. On that night, families get together to have dinner. After dinner, we go outside to look at the moon and eat mooncakes. My grandmother always tells us the story of Chang'e, who flew to the moon long ago. The story is not true, but I still love it.

The festival is not only about food. It is about family. That is why the Mid-Autumn Festival means so much to us.`,
    },
  },
  {
    name: "旅行",
    keys: ["旅行", "旅游", "travel", "trip", "journey", "a trip to"],
    en: "Travel",
    analysis: [
      "体裁：记叙文，写一次旅行或介绍一个想去的地方。",
      "内容：去了哪里、和谁、怎么去、看到了什么、吃了什么、感受如何。",
      "时态：写过去的旅行用一般过去时；写计划用一般将来时。",
      "结构：先交代时间、地点和人物，再写行程，最后写感受。",
    ],
    outline: [
      "Introduction: when, where and with whom",
      "How we got there: transport and how long it took",
      "What we saw and did: places and activities",
      "Food or people: something special",
      "Closing: how I felt about the trip",
    ],
    expressions: [
      "Last summer, I went to … with my …",
      "We went there by …, and it took us about … hours.",
      "We visited … and saw …",
      "The most impressive thing was …",
      "It was an unforgettable trip, and I hope to go there again.",
    ],
    content: "旅行的时间、地点和同行的人、交通方式、参观的内容、自己的感受",
    language: "一般过去时（不规则动词过去式）、It took us … to … 和感叹句",
    structure: "是否按时间顺序写，结尾是否表达感受或愿望",
    model: {
      primary: `Last summer, I went to the beach with my parents. We went there by train. It took us three hours. The sea was blue, and the sand was soft. I swam in the sea and built a big sandcastle with my father. My mother took many photos of us. We ate fresh fish and ice cream. I had a wonderful time. I hope to go to the beach again.`,
      junior: `Last summer holiday, I went to Hangzhou with my parents. We took the high-speed train, and it took us only an hour to get there.

On the first day, we walked around the West Lake. The lake was quiet and beautiful, and the willow trees were green. We took a boat and saw the Three Pools Mirroring the Moon.

On the second day, we visited a tea village in the hills. A farmer showed us how tea leaves are picked and made into tea. I learned that a cup of tea needs a lot of hard work.

The trip was short, but I learned a lot. I will never forget the beautiful lake and the kind people.`,
    },
  },
  {
    name: "环保",
    keys: ["环保", "环境保护", "environment", "protect the earth", "pollution", "green"],
    en: "Environmental Protection",
    analysis: [
      "体裁：议论文或说明文，谈环境问题和解决办法。",
      "内容：存在的环境问题、产生的原因、解决的办法、自己的行动。",
      "时态：一般现在时为主；提出建议用 should / can / had better。",
      "结构：先摆出问题，再分析原因，然后提出办法，最后呼吁行动。",
    ],
    outline: [
      "Introduction: the environmental problem around us",
      "Causes: why the problem happens",
      "Solutions: what schools and people can do",
      "My action: what I do in daily life",
      "Closing: a call to action",
    ],
    expressions: [
      "There is a serious problem with …",
      "The main reason is that …",
      "We should …, and we had better not …",
      "It is important for us to …",
      "If everyone takes action, our earth will be greener.",
    ],
    content: "环境问题的表现、原因、解决办法和自己的行动",
    language: "情态动词 should / can、被动语态和条件状语从句",
    structure: "是否按“问题—原因—办法—行动”展开，段与段之间是否有过渡",
    model: {
      primary: `Our city is beautiful, but there is a lot of rubbish in the park. Some people throw plastic bottles and bags on the ground. It makes the park dirty. We should put rubbish in the bin. We should also use cloth bags when we go shopping. At home, I turn off the lights when I leave a room. I save water, too. If everyone helps, our city will be clean and green.`,
      junior: `Every day, we throw away a lot of plastic. Plastic bags and bottles are convenient, but they can stay in the soil for hundreds of years. They make our rivers and seas dirty, and they are harmful to animals.

What can we do? First, we should carry a cloth bag when shopping instead of using plastic bags. Second, we can use a reusable water bottle. Third, we should sort our rubbish, so that some of it can be recycled.

I have started to do these things myself. I take my own bag to the supermarket, and I never leave the tap running. These are small actions, but if everyone does them, our earth will be much cleaner.`,
    },
  },
  {
    name: "志愿服务",
    keys: ["志愿服务", "志愿者", "志愿", "volunteer", "volunteering", "community service"],
    en: "Volunteering",
    analysis: [
      "体裁：记叙文，写一次志愿服务经历。",
      "内容：活动的时间、地点、内容、遇到的人或事、自己的收获。",
      "时态：一般过去时为主；写感受和打算用一般现在时或将来时。",
      "结构：先交代活动，再写经过，然后写遇到的困难或感动的事，最后写收获。",
    ],
    outline: [
      "Introduction: what the activity was and when it took place",
      "What we did: the work and the people we helped",
      "A difficulty or a touching moment",
      "What I learned: the value of helping others",
      "Closing: a wish to do more",
    ],
    expressions: [
      "Last month, I took part in a volunteer activity.",
      "We went to … to help …",
      "At first, I felt …, but soon I …",
      "It made me realise that …",
      "I hope to do more volunteer work in the future.",
    ],
    content: "志愿服务的时间、地点和内容、遇到的人或事、自己的收获和打算",
    language: "一般过去时、It made me realise that … 和不定式作目的状语",
    structure: "是否按“活动—经过—感受—收获”展开，叙事是否完整",
    model: {
      primary: `Last Sunday, I went to the community centre with my classmates. We were volunteers. We helped old people clean their rooms. I cleaned the windows with Tom. We worked for two hours. An old grandma gave us some sweets. She was very happy, and we were happy, too. I learned that helping others is a good thing. I want to be a volunteer again.`,
      junior: `Last month, I took part in a volunteer activity at the city library. My job was to help children find books and to keep the shelves in order.

At first, I was a little nervous, because I did not know where the books were. A librarian showed me how to use the computer to search for books. Soon I could help the children quickly. One little boy told me that he loved reading, and I helped him find three storybooks. He thanked me with a big smile.

That day I was tired, but I felt useful. I realised that a small act of kindness can make someone's day better. I hope to do more volunteer work in the future.`,
    },
  },
  {
    name: "书信",
    genre: true,
    keys: ["书信", "写信", "一封信", "英文信", "letter", "email", "e-mail", "pen pal", "penfriend", "pen friend"],
    en: "Letters and Emails",
    analysis: [
      "体裁：应用文（书信或电子邮件）。",
      "格式：称呼顶格写，结尾用 Yours, 或 Best wishes, 再署名；电子邮件可以写明主题。",
      "内容：先说明写信的目的，再写具体情况或请求，最后表达感谢、祝愿或期待回复。",
      "时态：一般现在时和一般将来时为主；提到过去的事用一般过去时。",
    ],
    outline: [
      "Salutation: Dear …,",
      "Opening: why I am writing",
      "Body: the details, questions or requests",
      "Closing: thanks, wishes or a hope to hear back",
      "Sign-off: Yours, / Best wishes, and the name",
    ],
    expressions: [
      "I am writing to tell you about …",
      "How are you? I hope you are fine.",
      "Could you please tell me …?",
      "Thank you for your letter.",
      "I am looking forward to hearing from you.",
      "Yours, / Best wishes,",
    ],
    content: "称呼、写信的目的、具体内容或请求、结尾的感谢和祝愿、署名",
    language: "一般现在时和一般将来时、Could you please …? 和 look forward to doing",
    structure: "是否包含称呼、正文、结尾和署名，段落是否清楚",
    model: {
      primary: `Dear Lily,

How are you? I am fine. Thank you for your letter. You asked about my school. I am in Grade Six now. My favourite subject is English. I have four English classes every week. After school, I play badminton with my friends. Do you like your new school? I miss you very much. Please write to me soon.

Best wishes,
Li Hua`,
      junior: `Dear Mr. Green,

I am writing to ask for some advice about my English study. I am in Grade Eight now, and I find English grammar difficult. I often make mistakes in my homework, and I am afraid of speaking English in class.

I have tried to remember the grammar rules, but I still forget them. Could you please tell me how to learn grammar well? I also want to improve my spoken English. Should I listen to English songs or watch English films?

Thank you for your time and help. I am looking forward to your reply.

Yours,
Li Hua`,
    },
  },
  {
    name: "通知",
    genre: true,
    keys: ["通知", "notice", "announcement", "lost and found", "招领", "寻物"],
    en: "Notices",
    analysis: [
      "体裁：应用文（通知）。",
      "格式：标题居中写 NOTICE；正文说明活动的时间、地点、对象和内容；落款写通知单位和日期。",
      "内容：什么活动、什么时间、在哪里、谁参加、要注意什么。",
      "时态：一般将来时为主；通知常用被动语态。",
    ],
    outline: [
      "Title: NOTICE",
      "What: the activity and who is invited",
      "When and where: the time, the place and the meeting point",
      "Requirements: what to bring or prepare",
      "Signature: the organiser and the date",
    ],
    expressions: [
      "There will be a … on …",
      "It will be held at …",
      "All the students of Grade … are welcome to take part in it.",
      "Please meet at … at …",
      "Don't forget to bring …",
      "For more information, please contact …",
    ],
    content: "通知的标题、活动的内容、时间、地点、参加对象和注意事项、落款",
    language: "一般将来时和被动语态、祈使句和 There will be … 句型",
    structure: "是否包含标题、正文和落款，信息是否齐全、条理是否清楚",
    model: {
      primary: `NOTICE

There will be a sports meeting in our school this Friday afternoon. All the students will take part in it. Please come to the playground at two o'clock. There will be many games. Come and cheer for your class! Wear your sports shoes, and bring some water. If it rains, we will meet in the gym.

The School Sports Committee
May 10th`,
      junior: `NOTICE

In order to enrich our school life, the English club will hold an English dubbing competition next Friday afternoon. The activity will be held in the school hall from three o'clock to five o'clock.

All the students of Grade Seven and Grade Eight are welcome to take part. Each group should have two or three members and prepare a two-minute dubbing of an English film. Please sign up with your English teacher before Wednesday.

The English Club
March 12th`,
    },
  },
  {
    name: "演讲稿",
    genre: true,
    keys: ["演讲稿", "演讲", "speech", "talk", "发言稿"],
    en: "Speeches",
    analysis: [
      "体裁：议论文或记叙文（演讲稿）。",
      "格式：开头有称呼（Dear teachers and classmates），结尾有致谢（Thank you!）。",
      "内容：先提出话题或观点，再举例说明，最后呼吁或提出希望。",
      "语言：多用第一人称 we / I，多用设问和感叹句，语气有感染力。",
    ],
    outline: [
      "Salutation: Dear teachers and classmates,",
      "Opening: the topic and why it matters",
      "Body: one or two examples or reasons",
      "Call to action: what we should do",
      "Closing: thanks",
    ],
    expressions: [
      "Today, I want to talk about …",
      "As we all know, …",
      "Let me tell you a story about …",
      "It is important for us to …",
      "Let's work together to …",
      "Thank you for listening!",
    ],
    content: "称呼、话题和观点、事例或理由、呼吁、致谢",
    language: "一般现在时、It is important for us to … 和 Let's … 祈使句",
    structure: "是否包含称呼、正文和致谢，观点是否明确，结尾是否有号召力",
    model: {
      primary: `Dear teachers and classmates,

Good morning! Today I want to talk about reading. Reading is very important. Books are our friends. They can take us to new places and teach us new things. Reading can also make us wise. I read a storybook every week. I learn a lot from it. Let us read more books and make reading a habit. Thank you for listening!`,
      junior: `Dear teachers and classmates,

Good morning. Today I would like to talk about the importance of helping others.

As we all know, everyone needs help sometimes. A small act of kindness can make a big difference. Last winter, I saw a classmate slip on the icy playground. Several students ran to help him up and carried him to the school nurse. It was a small thing, but I still remember it.

Helping others is not difficult. We can help our parents with the housework, help our classmates with their lessons, or volunteer in the community. Let us start today, with the people around us. Thank you for listening!`,
    },
  },
  {
    name: "读后感",
    genre: true,
    keys: ["读后感", "读书笔记", "book review", "reading response", "after reading", "review"],
    en: "Reading Response",
    analysis: [
      "体裁：议论文或记叙文（读后感）。",
      "内容：书名、作者（可略）、主要内容、印象最深的情节或人物、自己的感受和从中得到的启发。",
      "时态：介绍内容用一般现在时；写自己的经历和感受用一般过去时或一般现在时。",
      "结构：先介绍书的基本情况，再写内容和感受，最后写启发或推荐。",
    ],
    outline: [
      "Introduction: the name of the book and what it is about",
      "Main content: the story or the main character",
      "What impressed me most: a scene or an idea",
      "My feelings and what I learned",
      "Closing: why I recommend it",
    ],
    expressions: [
      "I have just read a book called …",
      "The book is about …",
      "The character I like best is …",
      "What impressed me most was that …",
      "It taught me that …",
      "I would like to recommend it to you.",
    ],
    content: "书名和主要内容、印象最深的人物或情节、自己的感受和启发、是否推荐",
    language: "一般现在时和一般过去时、what 引导的名词性从句和定语从句",
    structure: "是否按“介绍—内容—感受—启发”展开，感受是否联系实际",
    model: {
      primary: `I have just read a book called The Little Prince. It is about a little prince who travels to many planets. I like the little prince, because he is kind and he cares about his flower. What impressed me most was the fox. The fox told him that love means being responsible. I learned that we should care about the people we love. I would like to recommend this book to you.`,
      junior: `I have just read a book called The Old Man and the Sea. It was written by Ernest Hemingway. The story is about an old fisherman who goes to sea alone and catches a huge fish after a long struggle.

What impressed me most was the old man's attitude. Although he loses the fish to sharks on the way home, he never gives up. He says that a man can be destroyed but not defeated. These words made me think about my own life. When I meet difficulties, I often complain. Now I know that what matters is not the result, but whether I keep trying.

I would like to recommend this book to everyone who needs courage.`,
    },
  },
  {
    name: "图表作文",
    genre: true,
    keys: ["图表作文", "图表", "chart", "graph", "table", "statistics", "survey", "调查"],
    en: "Chart Essays",
    analysis: [
      "体裁：说明文（图表作文）。",
      "内容：先说明图表的主题和对象，再比较数据，指出最大和最小的项目，最后分析原因或提出建议。",
      "时态：一般现在时为主；描述调查或过去的数据用一般过去时。",
      "语言：常用 more than, less than, the most, the least, while, compared with 等表示比较和对比的词语。",
    ],
    outline: [
      "Introduction: what the chart shows and who took part",
      "Main data: the largest and smallest items, with numbers",
      "Comparison: the differences between groups",
      "Reason or advice: why it is so, or what we should do",
      "Closing: a summary or a suggestion",
    ],
    expressions: [
      "The chart shows the results of a survey about …",
      "According to the chart, … percent of the students …",
      "The number of … is the largest / the smallest.",
      "Compared with …, more students prefer …",
      "In my opinion, the main reason is that …",
      "It is a good idea for us to …",
    ],
    content: "图表的主题和对象、主要数据及其比较、原因分析或建议",
    language: "表示比较和对比的句型、百分数和数量的表达",
    structure: "是否先描述图表再分析，数据是否准确，结尾是否提出建议",
    model: {
      primary: `The chart shows how Grade Six students go to school. Fifty percent of the students go to school by bike. Thirty percent go by bus. Fifteen percent walk to school. Only five percent go by car. Most students like going by bike, because it is good for the environment and it is cheap. I think more students should walk or ride a bike.`,
      junior: `The chart shows how Grade Eight students spend their free time. Forty-five percent of the students do sports. Twenty-five percent like reading, and twenty percent like playing computer games. Only ten percent do housework.

Students who like sports say that it makes them strong and relaxed. Those who like reading say that books give them a bigger world. However, playing computer games for too long is bad for our eyes, and doing housework helps us learn to look after ourselves.

In my opinion, we should balance our free time. We can do sports and read books, and we should also help our parents at home.`,
    },
  },
];

/** What a kind of writing the bank does not hold gets: a narrative at the right level, to be rewritten on the teacher's task. */
const GENERAL: WritingEntry = {
  name: "记叙文",
  keys: [],
  en: "Narrative",
  analysis: [
    "体裁：记叙文，写一件难忘的事。",
    "内容：时间、地点、人物、起因、经过和结果，以及自己的感受。",
    "时态：一般过去时为主。",
    "结构：先交代背景，再写经过，最后写结果和感受。",
  ],
  outline: [
    "Introduction: when, where and who",
    "Beginning: what happened first",
    "Development: what happened next and how I felt",
    "Result: how it ended",
    "Closing: what I learned",
  ],
  expressions: ["Last …, I …", "At first, … Then, … Finally, …", "I felt …, because …", "It was an unforgettable experience.", "I learned that …"],
  content: "时间、地点和人物，事情的起因、经过和结果，自己的感受",
  language: "一般过去时和表示先后顺序的连接词（first, then, finally）",
  structure: "是否按时间顺序写，经过是否完整，结尾是否点题",
  model: {
    primary: `Last Sunday, I went to the park with my friend Tom. We rode bikes and played football. Suddenly, I fell off my bike and hurt my knee. Tom helped me get up and took me to the hospital. The doctor cleaned my knee and put a bandage on it. I said thank you to Tom. I learned that a good friend is a great help.`,
    junior: `I still remember the day when I first took part in an English speech competition. It was in Grade Seven, and I was very nervous. I could not remember the first sentence of my speech.

My English teacher, Miss Wang, saw this. She smiled at me and said, "Take a deep breath. You have practised hard, and I believe in you." I took a deep breath and began to speak. The first sentence came out, and then the rest followed. I finished my speech, and the audience clapped warmly.

I did not win the first prize, but I was no longer afraid of speaking in public. That day taught me that kind words can give a person great courage.`,
  },
};

function demo(p: WritingGuideInput): WritingGuideDraft {
  const facts = readEnglishInput(p);
  const entry = matchTopic(facts.topic, BANK);
  const kind = entry ?? GENERAL;
  const range = writingRange(facts.level);

  return {
    title: `书面表达指导：${kind.name}（${kind.en}）`,
    analysis: [
      ...kind.analysis,
      `篇幅：本工具建议${facts.level === "primary" ? "小学" : "初中"}写 ${range.min}—${range.max} 词，具体以本单元或考试的要求为准。`,
    ],
    outline: kind.outline,
    expressions: kind.expressions,
    rubric: [
      { dimension: "内容要点", lookFor: `是否写全了：${kind.content}。` },
      { dimension: "语言运用", lookFor: `是否正确使用了${kind.language}，单词拼写和标点是否正确。` },
      { dimension: "结构与衔接", lookFor: `${kind.structure}。` },
      { dimension: "书写与规范", lookFor: "书写是否工整，词间空格、大小写和标点是否符合规范。" },
    ],
    model: kind.model[facts.level],
    checkNote: englishNote({
      check:
        "请核对审题要点、提纲、表达和范文是否适合本年级，核对范文中的事实和语言是否准确；评价维度只用于修改和讲评，不打分、不排名；范文只用于讲解结构和语言，不能作为学生的作业或考试答案提交。",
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

export const writingGuide = defineTool("writing_guide", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学英语教师起草一份书面表达指导，文体、学段和年级由输入给出。除 outline、expressions 和 model 用英语外，其余文字用简体中文。title 用“书面表达指导：文体名称（英文名称）”的形式；analysis 写四到五条审题要点（体裁、人称、时态、内容和结构），并按输入给出的年级和学段说明篇幅；outline 写五点提纲；expressions 给出五到六个可以直接使用的表达；rubric 写四个评价维度，每个维度说明观察什么，评价只用于修改和讲评，不打分、不排名；model 是一篇英语范文，词汇和句型要符合输入给出的年级和学段，篇幅在输入给出的 minWords 和 maxWords 之间，不要写词数，范文中的事实要真实、可核查。范文只用于讲解结构和语言，不得作为学生的作业或考试答案。不要引用或编造任何教材、课标或试题的原文和编号，不要出现学生姓名。checkNote 提醒教师核对审题要点、提纲、表达和范文是否适合本年级，说明范文不能作为学生作业提交，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "环保",
    subject: "English",
    subjectZh: "英语",
    gradeLevel: 8,
    stage: "初中",
    stageId: "junior",
    isEnglish: true,
    competencies: ["语言能力", "文化意识", "思维品质", "学习能力"],
    notes: "期中考试书面表达是环保主题，要求写 100 词左右。",
    minWords: 80,
    maxWords: 120,
  },
});
