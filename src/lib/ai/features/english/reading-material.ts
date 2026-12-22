import { defineTool, list, oneOf, record, s, type Infer } from "../tool";
import { TOPICS, englishNote, matchTopic, readEnglishInput, type EnglishInput, type TopicEntry } from "./common";

/**
 * 阅读理解材料: a reading passage on a topic at the level of the class, with
 * questions of four kinds, their answers, an explanation of each answer in
 * Chinese, and a short glossary. The passage and the questions are in
 * English. The offline provider holds one passage for each of ten topics at
 * each of two levels: 80 to 150 words in primary and 150 to 250 in junior
 * secondary. Every fact in a passage is the teacher's to check, so no passage
 * invents a study: the one made-up example says what it is in its first
 * lines, and the others tell a story or state what the teacher can look up.
 */

/** The four kinds of question. The shape takes no other word. */
export const READING_KINDS = ["细节理解", "词义猜测", "推理判断", "主旨大意"] as const;

const SHAPE = record({
  title: s(),
  passage: s(),
  /** Each question: what is asked, its kind, the answer in English, and why, in Chinese. */
  questions: list(record({ prompt: s(), kind: oneOf(READING_KINDS), answer: s(), explanation: s() })),
  glossary: list(record({ word: s(), meaning: s() })),
  checkNote: s(),
});

export type ReadingMaterialDraft = Infer<typeof SHAPE>;

type ReadingKind = ReadingMaterialDraft["questions"][number]["kind"];

export interface ReadingMaterialInput extends EnglishInput {
  /** The shortest and longest the passage may be, in words, worked out by rule from the stage. */
  minWords: number;
  maxWords: number;
}

interface Passage {
  title: string;
  passage: string;
  questions: { prompt: string; kind: ReadingKind; answer: string; explanation: string }[];
  glossary: { word: string; meaning: string }[];
}

interface ReadingEntry extends TopicEntry {
  primary: Passage;
  junior: Passage;
}

const BANK: ReadingEntry[] = [
  {
    ...TOPICS.school,
    primary: {
      title: "The New Library",
      passage: `Our school has a new library. It opened on the first day of this term. It is on the second floor of the teaching building, next to the art room. The library is big and bright. There are about six thousand books in it. Students can borrow two books at a time and keep them for two weeks. There are also thirty desks by the windows. Students can sit there and read after lunch. Miss Chen is the librarian. She is kind, and she always helps students find the books they need. The library is open from eight o'clock to five o'clock every school day. Many students go there every day, because it is quiet and comfortable.`,
      questions: [
        {
          prompt: "Where is the school library?",
          kind: "细节理解",
          answer: "It is on the second floor of the teaching building, next to the art room.",
          explanation: "答案在第二、三句：on the second floor of the teaching building, next to the art room。",
        },
        {
          prompt: "How many books can a student borrow at a time, and for how long?",
          kind: "细节理解",
          answer: "A student can borrow two books at a time and keep them for two weeks.",
          explanation: "注意 at a time（一次）和 for two weeks（两周）两个短语。",
        },
        {
          prompt: "What does the word 'borrow' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'take a book from the library and give it back later'.",
          explanation: "从 keep them for two weeks 和图书馆借书的常识可以推断，borrow 意为“借入、借用”。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "It is mainly about the new library of the school.",
          explanation: "全文围绕学校新图书馆的位置、藏书、借阅规则和开放时间展开。",
        },
      ],
      glossary: [
        { word: "borrow", meaning: "借入；借用" },
        { word: "librarian", meaning: "图书馆管理员" },
        { word: "comfortable", meaning: "舒适的" },
      ],
    },
    junior: {
      title: "The School Garden Club",
      passage: `Every Wednesday afternoon, a group of students at Green Tree Middle School meet in the school garden. They are members of the Garden Club, and they have kept the garden for three years.

The garden is not large. It is a strip of land behind the gym, about twenty metres long and five metres wide. In spring, the students grow tomatoes, beans and carrots. In autumn, they plant cabbages and radishes. They water the plants, pull out the weeds and watch the vegetables grow week by week.

Last month, the club harvested its first crop of tomatoes. The students were excited. Some of the tomatoes were small and green, but most of them were red and sweet. Instead of taking the vegetables home, the club gave them to the school kitchen, so that every student could taste them at lunch.

"Working in the garden teaches us patience," says Lin Tao, the club's president. "You cannot hurry a tomato. You can only water it, wait and take care of it." The club now has more than forty members, and new students are welcome to join at the beginning of each term.`,
      questions: [
        {
          prompt: "How long has the Garden Club kept the school garden?",
          kind: "细节理解",
          answer: "For three years.",
          explanation: "第一段最后一句：they have kept the garden for three years。",
        },
        {
          prompt: "What does the club do with the vegetables it harvests?",
          kind: "细节理解",
          answer: "It gives them to the school kitchen, so that every student can taste them at lunch.",
          explanation: "第三段最后一句：Instead of taking the vegetables home, the club gave them to the school kitchen。",
        },
        {
          prompt: "What does the word 'harvested' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'picked the vegetables from the garden when they were ready to eat'.",
          explanation: "从 its first crop of tomatoes 和 tomatoes were red and sweet 可以推断，harvest 意为“收获、收割”。",
        },
        {
          prompt: "Why does Lin Tao say that working in the garden teaches patience?",
          kind: "推理判断",
          answer: "Because plants grow slowly and cannot be hurried; the students can only take care of them and wait.",
          explanation: "从 You cannot hurry a tomato. You can only water it, wait and take care of it. 可以推出：植物生长需要时间，急不得。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "It is mainly about a school garden club and what its members learn from growing vegetables.",
          explanation: "全文介绍园艺社的活动和收获，以及学生在劳动中的体会。",
        },
      ],
      glossary: [
        { word: "strip", meaning: "条状地带；一条" },
        { word: "weeds", meaning: "杂草" },
        { word: "harvested", meaning: "收获；收割" },
        { word: "patience", meaning: "耐心" },
      ],
    },
  },
  {
    ...TOPICS.family,
    primary: {
      title: "A Sunday with My Family",
      passage: `Sunday is my favourite day, because my family are all at home. In the morning, my father makes breakfast. He is good at cooking noodles. My mother cleans the house, and my sister helps her water the flowers. I feed our cat, Mimi. She is three years old, and she likes fish very much.

After breakfast, we often go to the park near our home. My father and I play badminton, and my sister rides her bike. My mother sits on a chair and reads a book. At noon, we have lunch in a small restaurant. My sister and I always order fish, because we both like it.

In the evening, we watch a film together. I like Sundays very much.`,
      questions: [
        {
          prompt: "Who makes breakfast on Sunday?",
          kind: "细节理解",
          answer: "The writer's father does.",
          explanation: "第一段第二句：my father makes breakfast。",
        },
        {
          prompt: "What does the family do after breakfast?",
          kind: "细节理解",
          answer: "They go to the park near their home.",
          explanation: "第二段第一句：we often go to the park near our home。",
        },
        {
          prompt: "What does the word 'feed' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'give food to the cat'.",
          explanation: "从 I feed our cat, Mimi 和后文 She likes fish very much 可以推断，feed 意为“喂（食）”。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "It is mainly about what the family does on Sundays.",
          explanation: "全文按早、中、晚的顺序写一家人在星期天的活动。",
        },
      ],
      glossary: [
        { word: "feed", meaning: "喂（食）" },
        { word: "badminton", meaning: "羽毛球" },
        { word: "order", meaning: "点（菜）" },
      ],
    },
    junior: {
      title: "Grandma's Vegetable Garden",
      passage: `My grandmother lives in a small village. Although she is seventy years old, she still works in her vegetable garden every morning. The garden is behind her house, and it is full of green vegetables all year round.

Grandma never buys vegetables from the market. She says the vegetables in her garden are fresher and taste better. She also grows them without using any chemicals, because she wants to keep the soil clean. In spring, she plants beans and potatoes. In summer, she picks tomatoes and cucumbers. In autumn, she collects cabbages and radishes. Even in winter, she has some green vegetables, because she covers them with a plastic sheet to keep them warm.

Every summer holiday, I go to stay with her for two weeks. I help her water the plants and pull out the weeds. At first, I thought the work was tiring. After a few days, I began to enjoy it. Grandma taught me that food does not come from the supermarket; it comes from hard work. Now, whenever I eat a tomato, I think of her garden and her smiling face.`,
      questions: [
        {
          prompt: "Why doesn't Grandma buy vegetables from the market?",
          kind: "细节理解",
          answer: "Because she thinks the vegetables in her garden are fresher and taste better.",
          explanation: "第二段第二句：the vegetables in her garden are fresher and taste better。",
        },
        {
          prompt: "What does Grandma do in winter to keep her vegetables warm?",
          kind: "细节理解",
          answer: "She covers them with a plastic sheet.",
          explanation: "第二段最后一句：she covers them with a plastic sheet to keep them warm。",
        },
        {
          prompt: "What does the word 'tiring' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'making one feel very tired'.",
          explanation: "从 At first, I thought the work was tiring. After a few days, I began to enjoy it. 的对比可以推断，tiring 意为“累人的、令人疲劳的”。",
        },
        {
          prompt: "What did the writer learn from Grandma?",
          kind: "推理判断",
          answer: "That food comes from hard work, not just from the supermarket.",
          explanation: "第三段：Grandma taught me that food does not come from the supermarket; it comes from hard work.",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "Grandma's vegetable garden and what the writer learned from working in it.",
          explanation: "全文先写奶奶的菜园，再写作者在菜园里的劳动和体会。",
        },
      ],
      glossary: [
        { word: "chemicals", meaning: "化学品；农药" },
        { word: "soil", meaning: "土壤" },
        { word: "plastic sheet", meaning: "塑料薄膜" },
        { word: "tiring", meaning: "累人的；令人疲劳的" },
      ],
    },
  },
  {
    ...TOPICS.shopping,
    primary: {
      title: "A Present for Mum",
      passage: `Tomorrow is my mother's birthday. I want to buy a present for her, but I only have fifty yuan. I go to the shop near my school after class.

The shop has many nice things. A red scarf is thirty yuan. It is beautiful, but my mother already has a red scarf. A blue umbrella is forty-five yuan. It is useful, but my mother has two umbrellas. Then I see a small plant. It is only fifteen yuan. The shop assistant says it is easy to keep. It needs water twice a week and a sunny window.

I buy the plant. I think my mother will like it, because she loves flowers. I also write a card for her. I am sure she will smile.`,
      questions: [
        {
          prompt: "How much money does the writer have?",
          kind: "细节理解",
          answer: "Fifty yuan.",
          explanation: "第一段：I only have fifty yuan。",
        },
        {
          prompt: "Why doesn't the writer buy the scarf or the umbrella?",
          kind: "细节理解",
          answer: "Because the writer's mother already has a red scarf and two umbrellas.",
          explanation: "第二段：my mother already has a red scarf；my mother has two umbrellas。",
        },
        {
          prompt: "What does the phrase 'easy to keep' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'easy to take care of'.",
          explanation: "keep 在这里指“养活、养护（植物）”，从后文 It needs water twice a week and a sunny window 可以推断。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "Choosing a birthday present for the writer's mother.",
          explanation: "全文写作者在商店里比较几样礼物，最后决定买一盆植物。",
        },
      ],
      glossary: [
        { word: "present", meaning: "礼物" },
        { word: "scarf", meaning: "围巾" },
        { word: "umbrella", meaning: "雨伞" },
      ],
    },
    junior: {
      title: "The Little Shop at the Corner",
      passage: `Mr. Wang runs a small shop at the corner of our street. The shop is only a few square metres, but it sells almost everything: rice, oil, salt, soap, umbrellas and even children's stickers. Mr. Wang opened the shop twenty years ago, and he knows every family in the neighbourhood.

The shop is not as busy as it used to be. A large supermarket opened two kilometres away three years ago, and many people do their weekly shopping there. However, Mr. Wang is not worried. "People come to me when they need a bottle of soy sauce or a battery at nine o'clock at night," he says. "The supermarket is cheaper for big things, but I am closer, and I can give my customers what they want at once."

Mr. Wang also delivers goods to elderly people who live alone. He never charges them for the delivery. Every evening, a few neighbours stand in front of his shop and chat. In a way, the shop is not only a place to buy things. It is also a place where people meet.

Last month, Mr. Wang's shop was named a "Model Shop" by the local government. He was very happy, but he said the best reward was the smile on his customers' faces.`,
      questions: [
        {
          prompt: "How long has Mr. Wang run his shop?",
          kind: "细节理解",
          answer: "For twenty years.",
          explanation: "第一段：Mr. Wang opened the shop twenty years ago。",
        },
        {
          prompt: "Why is the shop not as busy as before?",
          kind: "细节理解",
          answer: "Because a large supermarket opened two kilometres away three years ago, and many people do their weekly shopping there.",
          explanation: "第二段第二句说明了原因。",
        },
        {
          prompt: "What does the word 'delivers' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'takes goods to people's homes'.",
          explanation: "从 to elderly people who live alone 和 never charges them for the delivery 可以推断，deliver 意为“送货上门”。",
        },
        {
          prompt: "Why do neighbours stand in front of the shop every evening?",
          kind: "推理判断",
          answer: "Because the shop is also a place where people meet and chat, not only a place to buy things.",
          explanation: "第三段：a few neighbours stand in front of his shop and chat；the shop is not only a place to buy things。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "A small corner shop that is still important to its neighbourhood.",
          explanation: "全文写小店的历史、面临的竞争和它在街坊生活中的作用。",
        },
      ],
      glossary: [
        { word: "neighbourhood", meaning: "街区；邻里" },
        { word: "soy sauce", meaning: "酱油" },
        { word: "delivers", meaning: "送货；递送" },
        { word: "reward", meaning: "回报；奖励" },
      ],
    },
  },
  {
    ...TOPICS.weather,
    primary: {
      title: "Four Seasons",
      passage: `There are four seasons in a year. They are spring, summer, autumn and winter.

In spring, the weather gets warm. The trees turn green, and the flowers come out. My family often go for a walk in the park. In summer, it is hot and sunny. I like eating ice cream, and I love swimming with my friends. We can also see beautiful flowers in the garden.

In autumn, it is cool and windy. The leaves on the trees turn yellow and red. Farmers are busy in the fields, because it is the harvest time. In winter, it is cold. Sometimes it snows, and we can make a snowman in the school playground.

My favourite season is autumn, because the weather is neither hot nor cold, and there are many kinds of fruit.`,
      questions: [
        {
          prompt: "What is the weather like in spring?",
          kind: "细节理解",
          answer: "It gets warm.",
          explanation: "第二段第一句：In spring, the weather gets warm。",
        },
        {
          prompt: "Why are farmers busy in autumn?",
          kind: "细节理解",
          answer: "Because it is the harvest time.",
          explanation: "第三段：Farmers are busy in the fields, because it is the harvest time。",
        },
        {
          prompt: "What does the word 'snows' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'snow falls from the sky'.",
          explanation: "从 we can make a snowman 可以推断，snow 作动词意为“下雪”。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "The four seasons and what the writer likes about each of them.",
          explanation: "全文按春、夏、秋、冬的顺序写四季的天气和活动。",
        },
      ],
      glossary: [
        { word: "season", meaning: "季节" },
        { word: "harvest", meaning: "收获；收割" },
        { word: "neither … nor …", meaning: "既不……也不……" },
      ],
    },
    junior: {
      title: "The Weather and Our Mood",
      passage: `Here is a made-up example for a reading lesson. It is not a real study.

Imagine that the students of Class Two keep a weather diary for a few weeks. Every day, they write down the weather and how they feel. They are not trying to prove anything. They just want to notice how the weather changes their mood.

Why might the weather have such a strong influence on us? One possible reason is light. On sunny days, there is more light, and some scientists believe that our body produces more of a chemical called serotonin, which makes us feel good. Another possible reason is that bad weather stops us from going outside. When we stay indoors all day, we move less and meet fewer people, so we may feel bored and lonely.

However, the weather is not the only thing that matters. A walk with a friend in the rain can be fun, too. With good friends, even a rainy day can be a bright day.`,
      questions: [
        {
          prompt: "What do the students of Class Two write down in their diaries every day?",
          kind: "细节理解",
          answer: "The weather and how they feel.",
          explanation: "第二段第二句：they write down the weather and how they feel。",
        },
        {
          prompt: "What do some scientists believe about our body on sunny days?",
          kind: "细节理解",
          answer: "They believe that our body produces more of a chemical called serotonin, which makes us feel good.",
          explanation: "第三段：some scientists believe that our body produces more of a chemical called serotonin。这是一种看法，课前请对照可靠资料核实。",
        },
        {
          prompt: "What does the word 'influence' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'an effect on how we feel'.",
          explanation: "从 the weather have such a strong influence on us 和后文对原因的解释可以推断，influence 意为“影响”。",
        },
        {
          prompt: "Why may people feel bored and lonely on rainy days?",
          kind: "推理判断",
          answer: "Because bad weather stops them from going outside; they move less and meet fewer people.",
          explanation: "第三段最后一句：When we stay indoors all day, we move less and meet fewer people, so we may feel bored and lonely.",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "How the weather may affect our mood, and some possible reasons.",
          explanation: "全文先提出天气可能影响心情，再解释两个可能的原因，最后补充朋友的作用。",
        },
      ],
      glossary: [
        { word: "mood", meaning: "心情；情绪" },
        { word: "influence", meaning: "影响" },
        { word: "indoors", meaning: "在室内" },
        { word: "serotonin", meaning: "血清素（人体内的一种化学物质）" },
      ],
    },
  },
  {
    ...TOPICS.travel,
    primary: {
      title: "A Trip to the Great Wall",
      passage: `Last Saturday, my parents and I went to the Great Wall. We got up early and took a bus at seven o'clock. The bus ride took about two hours.

The Great Wall is very long. It looks like a huge dragon on the mountains. There were many people that day. We climbed for an hour. I was tired, but I did not stop. My father said, "The Great Wall is very old. People began to build it more than two thousand years ago." I was surprised.

On the wall, we took many photos. We came home at five o'clock. It was a long day, but I was very happy.`,
      questions: [
        {
          prompt: "How did the family get to the Great Wall?",
          kind: "细节理解",
          answer: "They took a bus.",
          explanation: "第一段：We got up early and took a bus at seven o'clock。",
        },
        {
          prompt: "How long did the bus ride take?",
          kind: "细节理解",
          answer: "About two hours.",
          explanation: "第一段最后一句：The bus ride took about two hours。",
        },
        {
          prompt: "What does the word 'climbed' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'went up the wall or the mountain'.",
          explanation: "从 We climbed for an hour. I was tired, but I did not stop. 可以推断，climb 意为“爬、攀登”。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "A family trip to the Great Wall.",
          explanation: "全文按时间顺序写一家人去长城的一天。",
        },
      ],
      glossary: [
        { word: "huge", meaning: "巨大的" },
        { word: "dragon", meaning: "龙" },
        { word: "climb", meaning: "爬；攀登" },
      ],
    },
    junior: {
      title: "A Night Train to Lijiang",
      passage: `Last summer, my father and I took a night train to Lijiang, a small town in Yunnan. We left at nine o'clock in the evening, and the train arrived at seven the next morning. I had never slept on a train before, so I was a little worried. However, the trip turned out to be wonderful.

The train was not fast, but it was comfortable. I sat by the window and watched the lights of the cities pass by. At midnight, the train crossed a long bridge. Under the bridge, there was a wide river, and the moon was shining on the water. It was the most beautiful view I had ever seen.

I slept for about six hours. When I woke up, the sun was rising behind the mountains. The air smelled fresh, and the fields were green. A farmer was working near the railway, and he waved at the train. I waved back.

In Lijiang, we walked on the old stone streets and visited a small lake. The water in the lake was so clear that we could see the fish swimming. We stayed there for three days. It was the best journey of my life, and I still remember that night on the train.`,
      questions: [
        {
          prompt: "How long did the train journey take?",
          kind: "细节理解",
          answer: "About ten hours, from nine in the evening to seven the next morning.",
          explanation: "第一段：We left at nine o'clock in the evening, and the train arrived at seven the next morning。",
        },
        {
          prompt: "What did the writer see when the train crossed a bridge at midnight?",
          kind: "细节理解",
          answer: "A wide river with the moon shining on the water.",
          explanation: "第二段：Under the bridge, there was a wide river, and the moon was shining on the water。",
        },
        {
          prompt: "What does the word 'view' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'the scene that the writer could see'.",
          explanation: "从前面看到的月光下的河面可以推断，view 意为“景色、视野”。",
        },
        {
          prompt: "How did the writer feel about sleeping on the train?",
          kind: "推理判断",
          answer: "He was worried at first, but he found the trip wonderful and slept well.",
          explanation: "从 I was a little worried. However, the trip turned out to be wonderful. 和 I slept for about six hours. 可以推出。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "A night train journey to Lijiang that the writer still remembers.",
          explanation: "全文写去丽江的夜班火车和旅途中的见闻，结尾点明这是作者最难忘的旅程。",
        },
      ],
      glossary: [
        { word: "arrived", meaning: "到达" },
        { word: "comfortable", meaning: "舒适的" },
        { word: "view", meaning: "景色；视野" },
        { word: "journey", meaning: "旅程" },
      ],
    },
  },
  {
    ...TOPICS.hobbies,
    primary: {
      title: "My Favourite Hobby",
      passage: `My name is Wang Tao. I am twelve years old. I have many hobbies, but my favourite one is playing chess.

I learned to play chess from my grandfather when I was seven. At first, I always lost, because I did not think before I moved. My grandfather told me, "Think twice before you move." Now I think carefully, and I sometimes win.

I play chess with my classmates every Tuesday and Thursday afternoon in the school activity room. Last month, I took part in a chess game at school. I did not win the first prize, but I got a small prize. My father says chess is good for my brain, and I agree. It teaches me to be patient.`,
      questions: [
        {
          prompt: "Who taught Wang Tao to play chess?",
          kind: "细节理解",
          answer: "His grandfather.",
          explanation: "第二段第一句：I learned to play chess from my grandfather。",
        },
        {
          prompt: "Why did he always lose at first?",
          kind: "细节理解",
          answer: "Because he did not think before he moved.",
          explanation: "第二段：At first, I always lost, because I did not think before I moved。",
        },
        {
          prompt: "What does the word 'prize' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'a reward given to someone who does well in a game'.",
          explanation: "从 I did not win the first prize, but I got a small prize 可以推断，prize 意为“奖、奖品”。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "Wang Tao's favourite hobby, playing chess, and what he has learned from it.",
          explanation: "全文写王涛学下棋的经历和下棋带给他的收获。",
        },
      ],
      glossary: [
        { word: "chess", meaning: "国际象棋" },
        { word: "lost", meaning: "输；失败" },
        { word: "patient", meaning: "有耐心的" },
      ],
    },
    junior: {
      title: "The Old Man and the Piano",
      passage: `Mr. Li is seventy-two years old. He lives alone in a small flat near our school. Every afternoon, people in the neighbourhood can hear the piano from his window. He has played the piano for more than fifty years, and he still practises for an hour every day.

Mr. Li was once a music teacher. After he retired, he began to teach children in the community for free. He has taught more than two hundred children, and many of them have gone on to study music. However, he never talks about these things. "Music is for everyone," he always says. "You do not need to be talented. You only need to enjoy it."

Two years ago, Mr. Li started a small concert in the community hall every month. The listeners are mostly old people. They sit quietly, close their eyes and listen. Some of them cannot see well, but they say the music makes them feel young again.

Mr. Li's hands are not as quick as before. Sometimes he makes a mistake, and then he smiles and plays the piece again. The neighbours do not mind. They say the small mistakes make the music warmer. For the old man, the piano is not a way to show off. It is a friend that has stayed with him all his life.`,
      questions: [
        {
          prompt: "How long has Mr. Li played the piano?",
          kind: "细节理解",
          answer: "For more than fifty years.",
          explanation: "第一段：He has played the piano for more than fifty years。",
        },
        {
          prompt: "How much does he charge the children he teaches?",
          kind: "细节理解",
          answer: "Nothing. He teaches them for free.",
          explanation: "第二段：he began to teach children in the community for free。",
        },
        {
          prompt: "What does the word 'retired' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'stopped working because of old age'.",
          explanation: "从 After he retired, he began to teach children 和他已经七十二岁可以推断，retire 意为“退休”。",
        },
        {
          prompt: "Why do the neighbours not mind Mr. Li's mistakes?",
          kind: "推理判断",
          answer: "Because they think the small mistakes make the music warmer, and they enjoy his playing.",
          explanation: "最后一段：The neighbours do not mind. They say the small mistakes make the music warmer。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "An old piano teacher who brings music to his neighbours.",
          explanation: "全文写李先生退休后免费教孩子、每月办音乐会，以及邻居对他的喜爱。",
        },
      ],
      glossary: [
        { word: "flat", meaning: "公寓" },
        { word: "retired", meaning: "退休" },
        { word: "talented", meaning: "有天赋的" },
        { word: "show off", meaning: "炫耀" },
      ],
    },
  },
  {
    ...TOPICS.health,
    primary: {
      title: "Keep Healthy",
      passage: `How can we keep healthy? Here are some easy ways.

First, eat well. We should eat more fruit and vegetables, and less junk food. Do not eat too much candy. It is bad for our teeth.

Second, drink enough water. We should drink about six to eight glasses of water every day. Do not drink a lot of sweet drinks.

Third, do sports. Running, swimming and playing ball games are all good. Try to exercise for an hour every day.

Fourth, sleep well. Children need about ten hours of sleep every night. Go to bed early and get up early.

Finally, be happy. A good mood is good for our health, too. Talk to your parents or teachers when you have a problem.`,
      questions: [
        {
          prompt: "How much water should we drink every day?",
          kind: "细节理解",
          answer: "About six to eight glasses.",
          explanation: "第三段：We should drink about six to eight glasses of water every day。",
        },
        {
          prompt: "How long should we exercise every day?",
          kind: "细节理解",
          answer: "For an hour.",
          explanation: "第四段：Try to exercise for an hour every day。",
        },
        {
          prompt: "What does the phrase 'junk food' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'food that is not good for our health'.",
          explanation: "从 eat more fruit and vegetables, and less junk food 和 Do not eat too much candy 可以推断，junk food 指“垃圾食品”。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "Some easy ways to keep healthy.",
          explanation: "全文用 First、Second、Third、Fourth、Finally 列出五条健康建议。",
        },
      ],
      glossary: [
        { word: "healthy", meaning: "健康的" },
        { word: "junk food", meaning: "垃圾食品" },
        { word: "exercise", meaning: "锻炼；运动" },
        { word: "mood", meaning: "心情" },
      ],
    },
    junior: {
      title: "The Importance of Breakfast",
      passage: `Many students skip breakfast before school. Some say they have no time, and others say they are not hungry in the morning. However, doctors say that breakfast is the most important meal of the day, especially for children and teenagers.

Doctors also say that students who eat breakfast every day pay more attention in class and feel less tired before lunch. Students who do not eat breakfast often feel hungry by ten o'clock and find it difficult to concentrate.

Why does breakfast matter so much? After a night's sleep, the body has used up most of its energy. A good breakfast gives the brain the energy it needs. It does not have to be a big meal. A glass of milk, an egg and a piece of bread are enough. Fruit is a good choice, too.

Doctors suggest that students should get up a little earlier and leave about fifteen minutes for breakfast. The simplest advice is the best: eat something before you leave home.`,
      questions: [
        {
          prompt: "Why do some students skip breakfast?",
          kind: "细节理解",
          answer: "Some have no time, and others are not hungry in the morning.",
          explanation: "第一段第二句：Some say they have no time, and others say they are not hungry in the morning。",
        },
        {
          prompt: "What do doctors say about students who do not eat breakfast?",
          kind: "细节理解",
          answer: "They often feel hungry by ten o'clock and find it difficult to concentrate.",
          explanation: "第二段最后一句说明了不吃早餐的学生的情况。",
        },
        {
          prompt: "What does the word 'concentrate' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'pay close attention to something'.",
          explanation: "从 find it difficult to concentrate 与前文 pay more attention in class 的对比可以推断，concentrate 意为“集中注意力”。",
        },
        {
          prompt: "Why does the writer say that breakfast does not have to be a big meal?",
          kind: "推理判断",
          answer: "Because a glass of milk, an egg and a piece of bread are enough to give the brain the energy it needs.",
          explanation: "第三段：It does not have to be a big meal. A glass of milk, an egg and a piece of bread are enough。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "Why breakfast is important for students, and what a good breakfast looks like.",
          explanation: "全文先写学生不吃早餐的现象，再写早餐的重要性和简单的早餐搭配。",
        },
      ],
      glossary: [
        { word: "skip", meaning: "不吃；略去" },
        { word: "teenagers", meaning: "青少年" },
        { word: "concentrate", meaning: "集中注意力" },
        { word: "energy", meaning: "能量；精力" },
      ],
    },
  },
  {
    ...TOPICS.environment,
    primary: {
      title: "Our Green School",
      passage: `Our school is a green school. There are many trees and flowers in it. In front of the teaching building, there is a small garden. In the garden, there are two tall trees and a lot of yellow flowers.

The students in our school love the environment. We never throw rubbish on the ground. We put it in the bin. Every Friday afternoon, we clean our classroom and the school yard. We also plant trees on Tree Planting Day in March.

Last term, our class made a small vegetable garden behind the classroom. We grew tomatoes and beans. We watered them every day. In June, we picked many tomatoes. They were very sweet. Our teacher says a green school is a healthy school. Do you agree?`,
      questions: [
        {
          prompt: "What is in front of the teaching building?",
          kind: "细节理解",
          answer: "A small garden with two tall trees and a lot of yellow flowers.",
          explanation: "第一段：there is a small garden. In the garden, there are two tall trees and a lot of yellow flowers。",
        },
        {
          prompt: "When do the students plant trees?",
          kind: "细节理解",
          answer: "On Tree Planting Day in March.",
          explanation: "第二段：We also plant trees on Tree Planting Day in March。",
        },
        {
          prompt: "What does the word 'grew' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'planted the vegetables and took care of them until they were ready'.",
          explanation: "从 We grew tomatoes and beans. We watered them every day. In June, we picked many tomatoes. 可以推断，grow 在这里意为“种植”。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "What the students of a green school do to protect the environment.",
          explanation: "全文写绿色学校的环境和学生保护环境的做法。",
        },
      ],
      glossary: [
        { word: "environment", meaning: "环境" },
        { word: "rubbish", meaning: "垃圾" },
        { word: "grew", meaning: "种植；生长" },
      ],
    },
    junior: {
      title: "The Plastic Problem",
      passage: `Plastic is useful. It is light, strong and cheap, so we use it to make bags, bottles, boxes and many other things. However, plastic has become a serious problem for the environment.

Most plastic does not rot. A plastic bottle can stay in the soil or in the sea for hundreds of years. Every year, millions of tonnes of plastic waste enter the oceans. Sea animals sometimes eat plastic because they think it is food. Scientists have found plastic in the stomachs of fish, birds and even whales.

The problem is not plastic itself, but the way we use it. Many people use a plastic bag for a few minutes and then throw it away. A simple change is to carry a cloth bag when shopping. Another change is to use a reusable water bottle instead of buying a new one every day. These small actions can greatly reduce the amount of plastic waste.

In our city, supermarkets no longer give away free plastic bags. Students in our school have also started a "No Plastic Bottle" week. At first, some students found it difficult, but after a week, most of them got used to carrying their own bottles. Protecting the environment does not always need big actions. It starts with the small choices we make every day.`,
      questions: [
        {
          prompt: "Why is plastic useful?",
          kind: "细节理解",
          answer: "Because it is light, strong and cheap.",
          explanation: "第一段：It is light, strong and cheap。",
        },
        {
          prompt: "What have scientists found in the stomachs of fish, birds and whales?",
          kind: "细节理解",
          answer: "Plastic.",
          explanation: "第二段最后一句：Scientists have found plastic in the stomachs of fish, birds and even whales。",
        },
        {
          prompt: "What does the word 'rot' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'break down naturally and disappear'.",
          explanation: "从后文 A plastic bottle can stay in the soil or in the sea for hundreds of years 可以推断，rot 意为“腐烂、降解”。",
        },
        {
          prompt: "What does the writer think is the real problem?",
          kind: "推理判断",
          answer: "Not plastic itself, but the way people use it, using it once and throwing it away.",
          explanation: "第三段第一句：The problem is not plastic itself, but the way we use it。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "The plastic problem and the small actions people can take to reduce plastic waste.",
          explanation: "全文先写塑料污染的严重性，再写人们可以采取的减塑行动。",
        },
      ],
      glossary: [
        { word: "rot", meaning: "腐烂；降解" },
        { word: "waste", meaning: "废物；浪费" },
        { word: "reusable", meaning: "可重复使用的" },
        { word: "reduce", meaning: "减少" },
      ],
    },
  },
  {
    ...TOPICS.technology,
    primary: {
      title: "A Robot Helper",
      passage: `Hi, everyone. I am a robot. My name is Robo. I work in a hospital. I am not a doctor, but I help the doctors and nurses.

Every morning, I carry medicines from the pharmacy to the wards. I can carry a lot of things, and I never get tired. I also clean the floors. I do not need to sleep, and I do not need to eat. I work all day.

Nurses can call me by my name, and I go to them. I have a screen on my face. Doctors can see the patients' names on it. I can also play songs for the children in the hospital. The children like me very much.

I am not clever like a doctor, but I am happy to help. Do you want a robot helper at home?`,
      questions: [
        {
          prompt: "Where does Robo work?",
          kind: "细节理解",
          answer: "In a hospital.",
          explanation: "第一段：I work in a hospital。",
        },
        {
          prompt: "What does Robo do every morning?",
          kind: "细节理解",
          answer: "He carries medicines from the pharmacy to the wards.",
          explanation: "第二段第一句：I carry medicines from the pharmacy to the wards。",
        },
        {
          prompt: "What does the word 'tired' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'needing rest'.",
          explanation: "从 I can carry a lot of things, and I never get tired 和后文 I do not need to sleep 可以推断，tired 意为“疲倦的、累的”。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "A robot that helps doctors and nurses in a hospital.",
          explanation: "全文以机器人的口吻介绍它在医院里做的工作。",
        },
      ],
      glossary: [
        { word: "robot", meaning: "机器人" },
        { word: "medicine", meaning: "药；药物" },
        { word: "ward", meaning: "病房" },
        { word: "clever", meaning: "聪明的" },
      ],
    },
    junior: {
      title: "The Library Robot",
      passage: `Have you ever met a robot in a library? In our city library, there is a robot called Xiaotu. It helps readers find the books they want.

The robot is about one metre tall. It has a screen on its head and two wheels at the bottom. When a reader says the name of a book, the robot searches the system and shows the shelf number on its screen. Then it leads the reader to the shelf. It can also answer simple questions, such as "Where is the reading room?" and "How do I borrow a book?"

The robot is popular with children. They like to talk with it and take photos with it. However, it cannot do everything. It cannot understand questions that are too long or too complicated. When this happens, it says, "Sorry, I do not understand. Please ask the librarian."

The librarian, Ms. Zhao, says the robot is helpful, but it does not take her place. "A robot can find a book in a few seconds," she says. "But it cannot recommend a book that fits a child's interests, or notice that a child is worried about something. That is what a human librarian does." The robot and the librarian work together, and the library is now a more friendly place than before.`,
      questions: [
        {
          prompt: "How tall is the robot?",
          kind: "细节理解",
          answer: "About one metre.",
          explanation: "第二段第一句：The robot is about one metre tall。",
        },
        {
          prompt: "What does the robot do when it cannot understand a question?",
          kind: "细节理解",
          answer: "It says sorry and asks the reader to ask the librarian.",
          explanation: "第三段：it says, \"Sorry, I do not understand. Please ask the librarian.\"",
        },
        {
          prompt: "What does the word 'recommend' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'suggest a book that is suitable for someone'.",
          explanation: "从 a book that fits a child's interests 可以推断，recommend 意为“推荐”。",
        },
        {
          prompt: "Why can't the robot take the librarian's place?",
          kind: "推理判断",
          answer: "Because it cannot recommend books that fit a child's interests or notice a child's worries, as a human librarian can.",
          explanation: "最后一段引用图书管理员的话说明了机器人做不到的事。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "A library robot that helps readers, and what it cannot do.",
          explanation: "全文介绍图书馆机器人的功能和局限，以及它与管理员的配合。",
        },
      ],
      glossary: [
        { word: "shelf", meaning: "书架；搁板" },
        { word: "complicated", meaning: "复杂的" },
        { word: "recommend", meaning: "推荐" },
        { word: "take her place", meaning: "取代她的位置" },
      ],
    },
  },
  {
    ...TOPICS.culture,
    primary: {
      title: "The Mid-Autumn Festival",
      passage: `The Mid-Autumn Festival is an important festival in China. It comes in September or October. On that night, the moon is big and round. Families get together and eat mooncakes. Mooncakes are round, like the full moon. They are sweet and delicious. Some have nuts inside, and some have egg yolks.

My grandmother tells me a story about the festival. Long ago, a brave man called Hou Yi shot down nine suns in the sky. His wife, Chang'e, ate a special medicine and flew to the moon. People say she is still there. I do not know whether the story is true, but I like it.

After dinner, we go outside and look at the moon. My mother says, "The moon is brightest tonight." I think the festival is about family.`,
      questions: [
        {
          prompt: "When does the Mid-Autumn Festival come?",
          kind: "细节理解",
          answer: "In September or October.",
          explanation: "第一段第二句：It comes in September or October。",
        },
        {
          prompt: "What do families do on that night?",
          kind: "细节理解",
          answer: "They get together and eat mooncakes.",
          explanation: "第一段：Families get together and eat mooncakes。",
        },
        {
          prompt: "What does the word 'round' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'shaped like a circle'.",
          explanation: "从 like the full moon 可以推断，round 意为“圆的”。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "The Mid-Autumn Festival and its customs.",
          explanation: "全文写中秋节的时间、习俗、传说和团圆的意义。",
        },
      ],
      glossary: [
        { word: "festival", meaning: "节日" },
        { word: "delicious", meaning: "美味的" },
        { word: "brave", meaning: "勇敢的" },
      ],
    },
    junior: {
      title: "Tea in China",
      passage: `Tea is the second most popular drink in the world, after water. China is the home of tea, and people there have drunk it for thousands of years.

There are many kinds of Chinese tea. Green tea is the most common. It is not processed very much, so it keeps its green colour and fresh taste. Black tea is fully processed and tastes stronger. Oolong tea is between the two. Different kinds of tea are grown in different parts of China, because tea plants need the right climate and soil.

Drinking tea is not only a way to keep healthy. It is also a way to show respect and friendship. When guests come to a Chinese home, the host usually serves a cup of tea, and hands the cup to the guest with both hands to show respect.

Tea is also part of daily life. Many people drink a cup of tea in the morning to wake up, and some drink it after a heavy meal. In some places, people even cook dishes with tea leaves. Tea is not just a drink in China. It is a part of the culture.`,
      questions: [
        {
          prompt: "Which kind of tea is the most common in China?",
          kind: "细节理解",
          answer: "Green tea.",
          explanation: "第二段：Green tea is the most common。",
        },
        {
          prompt: "Why are different kinds of tea grown in different parts of China?",
          kind: "细节理解",
          answer: "Because tea plants need the right climate and soil.",
          explanation: "第二段最后一句：because tea plants need the right climate and soil。",
        },
        {
          prompt: "What does the word 'serves' probably mean?",
          kind: "词义猜测",
          answer: "It probably means 'gives the guest a cup of tea'.",
          explanation: "从 the host usually serves a cup of tea 和后文 hands the cup to the guest 可以推断，serve 意为“端上、招待”。",
        },
        {
          prompt: "What does the writer mean by saying that tea is not just a drink?",
          kind: "推理判断",
          answer: "That tea is also a way to show respect and friendship, and a part of Chinese culture.",
          explanation: "第三段和最后一句：It is also a way to show respect and friendship；It is a part of the culture。",
        },
        {
          prompt: "What is the passage mainly about?",
          kind: "主旨大意",
          answer: "Tea in China: its kinds, its role in daily life and its place in the culture.",
          explanation: "全文介绍中国茶的种类、待客的礼节和茶在日常生活中的地位。",
        },
      ],
      glossary: [
        { word: "processed", meaning: "加工；处理" },
        { word: "climate", meaning: "气候" },
        { word: "respect", meaning: "尊重" },
        { word: "host", meaning: "主人" },
      ],
    },
  },
];

/** What a topic the bank does not hold gets: a passage at the right level, to be rewritten on the teacher's topic. */
const GENERAL: { primary: Passage; junior: Passage } = {
  primary: {
    title: "A Busy Saturday",
    passage: `Saturday is a busy day for me. In the morning, I have an English class from nine to eleven. My teacher is Miss Lin. She often plays games with us, and I like her class very much.

After class, I go home and have lunch. In the afternoon, I do my homework first. Then I go to the park with my friend Tom. We ride bikes and play football there. We always have a good time.

In the evening, I read a book for half an hour. I am reading a story about a brave little dog. Before bed, I pack my schoolbag for Monday. I am busy, but I am happy.`,
    questions: [
      {
        prompt: "How long is the English class on Saturday morning?",
        kind: "细节理解",
        answer: "Two hours, from nine to eleven.",
        explanation: "第一段：I have an English class from nine to eleven。",
      },
      {
        prompt: "What does the writer do in the park?",
        kind: "细节理解",
        answer: "He rides a bike and plays football with Tom.",
        explanation: "第二段：We ride bikes and play football there。",
      },
      {
        prompt: "What does the word 'pack' probably mean?",
        kind: "词义猜测",
        answer: "It probably means 'put my school things into my schoolbag'.",
        explanation: "从 I pack my schoolbag for Monday 可以推断，pack 意为“收拾、装好（书包）”。",
      },
      {
        prompt: "What is the passage mainly about?",
        kind: "主旨大意",
        answer: "What the writer does on a busy Saturday.",
        explanation: "全文按上午、下午、晚上的顺序写作者星期六的活动。",
      },
    ],
    glossary: [
      { word: "pack", meaning: "收拾；装好" },
      { word: "brave", meaning: "勇敢的" },
      { word: "schoolbag", meaning: "书包" },
    ],
  },
  junior: {
    title: "A Letter to My New Teacher",
    passage: `Dear Miss Wang,

I am writing to tell you something about myself before the new term begins. I am thirteen years old, and I will be in Grade Eight this September.

My favourite subject is English. I like reading English stories, and I often write short stories in English. However, I am not good at grammar, and I sometimes make mistakes in my homework. I hope you can give me some advice.

In my free time, I play basketball with my classmates. I am not tall, but I run fast. I also help my mother with the housework every weekend, because she is busy with her work.

In the new term, I want to improve my English. I plan to read one English story every week and keep a diary in English. I also want to join the school basketball team, because I want to keep fit and make new friends.

I am looking forward to meeting you in September.

Yours,
Li Hua`,
    questions: [
      {
        prompt: "Why is Li Hua writing this letter?",
        kind: "细节理解",
        answer: "To tell his new teacher something about himself before the new term begins.",
        explanation: "第一段：I am writing to tell you something about myself before the new term begins。",
      },
      {
        prompt: "What is Li Hua weak at in English?",
        kind: "细节理解",
        answer: "Grammar. He sometimes makes mistakes in his homework.",
        explanation: "第二段：I am not good at grammar, and I sometimes make mistakes in my homework。",
      },
      {
        prompt: "What does the phrase 'keep fit' probably mean?",
        kind: "词义猜测",
        answer: "It probably means 'stay healthy and in good shape'.",
        explanation: "从 I want to join the school basketball team, because I want to keep fit 可以推断，keep fit 意为“保持健康、保持体形”。",
      },
      {
        prompt: "What does Li Hua plan to do to improve his English?",
        kind: "推理判断",
        answer: "He plans to read one English story every week and keep a diary in English.",
        explanation: "第四段直接写出了计划：read one English story every week and keep a diary in English。",
      },
      {
        prompt: "What is the letter mainly about?",
        kind: "主旨大意",
        answer: "Li Hua's introduction of himself and his plans for the new term.",
        explanation: "全文介绍了自己的学习情况、课余生活和新学期的打算。",
      },
    ],
    glossary: [
      { word: "grammar", meaning: "语法" },
      { word: "housework", meaning: "家务" },
      { word: "keep fit", meaning: "保持健康" },
      { word: "keep a diary", meaning: "记日记" },
    ],
  },
};

function demo(p: ReadingMaterialInput): ReadingMaterialDraft {
  const facts = readEnglishInput(p);
  const entry = matchTopic(facts.topic, BANK);
  const passage = (entry ?? GENERAL)[facts.level];

  return {
    title: `${entry ? entry.name : "通用示例"} · ${passage.title}`,
    passage: passage.passage,
    questions: passage.questions,
    glossary: passage.glossary,
    checkNote: englishNote({
      check:
        "请逐句核对语篇中的每一个事实（时间、地点、数字、人物、事件和引用的说法）是否真实无误，核对词汇、句型和篇幅是否符合本年级的难度，核对每道题的答案和解析；语篇中的传说和故事只作阅读材料，不要当作史实讲授。",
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

export const readingMaterial = defineTool("reading_material", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学英语教师起草一份阅读理解材料，主题、学段和年级由输入给出。除 passage 和 questions 中的 prompt、answer 用英语外，其余文字用简体中文。title 用“中文主题名 · 英文标题”的形式；passage 是一篇英语短文，词汇和句型要符合输入给出的年级和学段，篇幅要在输入给出的 minWords 和 maxWords 之间，不要写词数；questions 给出四到五道题，kind 只能是“细节理解、词义猜测、推理判断、主旨大意”之一，explanation 说明答案的依据；glossary 给出三到五个语篇中的生词，word 用英语，meaning 是中文释义。语篇中的事实要真实、可核查，不要虚构研究、数据或引文；确需使用假设的例子时，须在语篇开头写明这是假设的例子，不给统计数字，也不加引语；不要引用或编造任何教材、课标或试题的原文和编号，不要出现学生姓名。checkNote 提醒教师核对语篇中的每一个事实、核对语篇的难度和篇幅、核对每道题的答案和解析，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "环境",
    subject: "English",
    subjectZh: "英语",
    gradeLevel: 8,
    stage: "初中",
    stageId: "junior",
    isEnglish: true,
    competencies: ["语言能力", "文化意识", "思维品质", "学习能力"],
    notes: "单元主题是环保，想训练词义猜测和推理判断。",
    minWords: 150,
    maxWords: 250,
  },
});
