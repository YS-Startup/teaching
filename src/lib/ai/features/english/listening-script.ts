import { defineTool, list, note, oneOf, record, s, type Infer } from "../tool";
import {
  TOPICS,
  answersOutsideOptions,
  countWords,
  englishNote,
  matchTopic,
  readEnglishInput,
  recordingSeconds,
  recordingSpeed,
  type EnglishInput,
  type TopicEntry,
} from "./common";

/**
 * 听力材料: a listening script for a topic, with multiple-choice questions,
 * their answers and the skill each question tests, and notes for recording
 * it. The script and the questions are in English; the recording notes are
 * in Chinese. The offline provider holds one script for each of ten topics
 * at each of two levels; a topic it does not hold gets a general script and
 * a note that says so. Nothing is recorded here: every word is checked
 * before it is read.
 */

/** The five skills a question can test. The shape takes no other word. */
export const LISTENING_SKILLS = ["细节理解", "主旨大意", "推理判断", "数字与时间", "观点态度"] as const;

const SHAPE = record({
  title: s(),
  script: s(),
  /** Each question: what is asked, the options, the right one, and the skill it tests. */
  questions: list(record({ prompt: s(), options: list(), answer: s(), skill: oneOf(LISTENING_SKILLS) })),
  /** 录音提示: speed, voices, how many times to read, the pauses, and a trial reading. */
  recording: list(),
  checkNote: s(),
});

export type ListeningScriptDraft = Infer<typeof SHAPE>;

type ListeningSkill = ListeningScriptDraft["questions"][number]["skill"];

export interface ListeningScriptInput extends EnglishInput {
  /** How fast the recording is read, in words a minute, worked out by rule from the stage. */
  wordsPerMinute: number;
}

interface Script {
  title: string;
  script: string;
  questions: { prompt: string; options: string[]; answer: string; skill: ListeningSkill }[];
}

interface ListeningEntry extends TopicEntry {
  primary: Script;
  junior: Script;
}

const BANK: ListeningEntry[] = [
  {
    ...TOPICS.school,
    primary: {
      title: "A Day at School",
      script: `M: Hi, Lily. What time do you get to school?
W: Hi, Tom. I get to school at 7:40. Classes start at 8:00.
M: Do you have lunch at school?
W: Yes. I have lunch at school with my friends. After lunch, we play on the playground.
M: What do you do after school?
W: I go to the school library. I read books there for half an hour.`,
      questions: [
        {
          prompt: "When does Lily get to school?",
          options: ["At 7:00.", "At 7:40.", "At 8:00."],
          answer: "At 7:40.",
          skill: "数字与时间",
        },
        {
          prompt: "Where does Lily have lunch?",
          options: ["At home.", "At school.", "In the library."],
          answer: "At school.",
          skill: "细节理解",
        },
        {
          prompt: "What does Lily do after school?",
          options: ["She plays football.", "She reads books in the library.", "She goes home at once."],
          answer: "She reads books in the library.",
          skill: "细节理解",
        },
        {
          prompt: "How long does Lily read in the library?",
          options: ["Half an hour.", "An hour.", "Two hours."],
          answer: "Half an hour.",
          skill: "数字与时间",
        },
      ],
    },
    junior: {
      title: "A New Student",
      script: `W: Good morning. You are new here, aren't you? I'm Wang Mei from Class Two.
M: Good morning, Wang Mei. Yes, I am. My name is Alex. I came to this school last week.
W: Welcome, Alex. How do you like our school so far?
M: I like it. The teachers are kind, and the playground is much bigger than the one at my old school. But I still get lost in the teaching building.
W: Don't worry. The building is not easy to find your way around at first. Which subject do you like best?
M: English. I want to join the English club, but I don't know how.
W: The club meets every Friday afternoon in Room 302. I can take you there this week.`,
      questions: [
        {
          prompt: "How long has Alex been at this school?",
          options: ["For about a week.", "For about a month.", "For a term."],
          answer: "For about a week.",
          skill: "数字与时间",
        },
        {
          prompt: "What does Alex think of the playground?",
          options: ["It is too small.", "It is bigger than the one at his old school.", "It is closed."],
          answer: "It is bigger than the one at his old school.",
          skill: "细节理解",
        },
        {
          prompt: "What can we learn about Alex?",
          options: ["He is not sure of his way around the school.", "He has no friends at school.", "He does not like his teachers."],
          answer: "He is not sure of his way around the school.",
          skill: "推理判断",
        },
        {
          prompt: "When and where does the English club meet?",
          options: ["Every Friday afternoon in Room 302.", "Every Wednesday morning in Room 203.", "Every Friday morning in the library."],
          answer: "Every Friday afternoon in Room 302.",
          skill: "数字与时间",
        },
        {
          prompt: "What is the dialogue mainly about?",
          options: ["A new student's first days at a school.", "A school trip to the playground.", "How to learn English well."],
          answer: "A new student's first days at a school.",
          skill: "主旨大意",
        },
      ],
    },
  },
  {
    ...TOPICS.family,
    primary: {
      title: "My Family",
      script: `W: Look, Tom. This is a photo of my family.
M: Who is the tall man, Lily?
W: He is my father. He is a doctor. He works in a hospital.
M: Is the little girl your sister?
W: Yes, she is. Her name is Lucy. She is six. She likes dancing.
M: What does your mother do?
W: She is an English teacher. She teaches in a middle school.
M: Do you often play together?
W: Yes. Every Sunday we go to the park near my home.`,
      questions: [
        {
          prompt: "What is Lily's father's job?",
          options: ["A doctor.", "A teacher.", "A driver."],
          answer: "A doctor.",
          skill: "细节理解",
        },
        {
          prompt: "How old is Lucy?",
          options: ["Four.", "Six.", "Eight."],
          answer: "Six.",
          skill: "数字与时间",
        },
        {
          prompt: "Where does Lily's mother work?",
          options: ["In a hospital.", "In a middle school.", "In a park."],
          answer: "In a middle school.",
          skill: "细节理解",
        },
        {
          prompt: "What does the family do every Sunday?",
          options: ["They go to the park.", "They watch a film.", "They visit grandma."],
          answer: "They go to the park.",
          skill: "细节理解",
        },
      ],
    },
    junior: {
      title: "A Weekend with Grandma",
      script: `M: Hi, Lily. You look happy. What's up?
W: My grandma is coming to stay with us this weekend.
M: That's great. Does she live far from your home?
W: Not very far. She lives in a small town about an hour's drive from here. But she doesn't like city life, so she only comes to see us once a month.
M: What are you going to do together?
W: On Saturday morning we're going to the market. She always buys fresh vegetables there. In the afternoon, I'm going to teach her how to make a video call on her phone.
M: She doesn't know how to make video calls?
W: No. She says the buttons are too small. But I think she can learn. She's going to call my cousin in Shanghai on Sunday.`,
      questions: [
        {
          prompt: "How often does Lily's grandma come to the city?",
          options: ["Once a week.", "Once a month.", "Twice a year."],
          answer: "Once a month.",
          skill: "细节理解",
        },
        {
          prompt: "How far is grandma's home from Lily's home?",
          options: ["About ten minutes' walk.", "About an hour's drive.", "About three hours by train."],
          answer: "About an hour's drive.",
          skill: "数字与时间",
        },
        {
          prompt: "What is Lily going to teach grandma to do?",
          options: ["To cook vegetables.", "To make a video call.", "To send a short message."],
          answer: "To make a video call.",
          skill: "细节理解",
        },
        {
          prompt: "Why doesn't grandma make video calls herself?",
          options: ["The buttons on the phone are too small.", "She has no phone.", "There is no network in her town."],
          answer: "The buttons on the phone are too small.",
          skill: "细节理解",
        },
        {
          prompt: "What can we learn about grandma from the dialogue?",
          options: ["She prefers the quiet life in her town.", "She is too old to learn new things.", "She wants to move to the city."],
          answer: "She prefers the quiet life in her town.",
          skill: "推理判断",
        },
      ],
    },
  },
  {
    ...TOPICS.shopping,
    primary: {
      title: "At the Bookshop",
      script: `M: Good afternoon. Can I help you?
W: Yes, please. I want a storybook for my brother. He is eight.
M: What kind of books does he like?
W: He likes animals. Do you have any books about pandas?
M: Yes. This one is about pandas. It is twenty yuan.
W: Good. I also need two notebooks and a pen.
M: The notebooks are five yuan each, and the pen is three yuan.
W: OK. Here is the money.`,
      questions: [
        {
          prompt: "Who is the storybook for?",
          options: ["Her brother.", "Her sister.", "Her classmate."],
          answer: "Her brother.",
          skill: "细节理解",
        },
        {
          prompt: "How much is the storybook?",
          options: ["Three yuan.", "Five yuan.", "Twenty yuan."],
          answer: "Twenty yuan.",
          skill: "数字与时间",
        },
        {
          prompt: "How many notebooks does she want?",
          options: ["One.", "Two.", "Three."],
          answer: "Two.",
          skill: "数字与时间",
        },
        {
          prompt: "How much does she pay for everything?",
          options: ["Twenty-eight yuan.", "Thirty-three yuan.", "Twenty-three yuan."],
          answer: "Thirty-three yuan.",
          skill: "数字与时间",
        },
      ],
    },
    junior: {
      title: "A Raincoat for the Trip",
      script: `W: Good morning. I'm looking for a raincoat for our school trip to the mountain. The weather report says it will rain this weekend.
M: What size do you wear?
W: Size M, please. Do you have a blue one? Blue is my favourite colour.
M: Yes, here you are. It's 128 yuan. It's light and easy to carry.
W: It's nice, but a bit expensive. Is there a cheaper one?
M: This yellow one is on sale. It's 88 yuan, but it's a little heavier.
W: Let me think. The trip is on Saturday, and the rain is only light rain. I'll take the yellow one. Can I pay by phone?
M: Sure. If it doesn't fit, you can change it within seven days.`,
      questions: [
        {
          prompt: "Why does the girl want to buy a raincoat?",
          options: ["She is going on a school trip and it may rain.", "She has lost her old raincoat.", "She wants a present for her mother."],
          answer: "She is going on a school trip and it may rain.",
          skill: "细节理解",
        },
        {
          prompt: "How much is the blue raincoat?",
          options: ["88 yuan.", "128 yuan.", "128 dollars."],
          answer: "128 yuan.",
          skill: "数字与时间",
        },
        {
          prompt: "Why does she choose the yellow raincoat?",
          options: ["It is cheaper.", "It is lighter.", "It is her favourite colour."],
          answer: "It is cheaper.",
          skill: "推理判断",
        },
        {
          prompt: "How many days can she change the raincoat?",
          options: ["Three days.", "Five days.", "Seven days."],
          answer: "Seven days.",
          skill: "数字与时间",
        },
        {
          prompt: "What does the weather report say about the weekend?",
          options: ["It will be sunny.", "It will rain heavily.", "There will be light rain."],
          answer: "There will be light rain.",
          skill: "细节理解",
        },
      ],
    },
  },
  {
    ...TOPICS.weather,
    primary: {
      title: "The Weather Today",
      script: `Good morning, boys and girls. Here is the weather report for today. It is sunny and warm this morning. In the afternoon, it will be cloudy and windy. The wind will be strong, so please close the windows. It may rain in the evening. Remember to take your umbrella when you go home. The temperature is 12 degrees in the morning and 18 degrees in the afternoon. Have a nice day!`,
      questions: [
        {
          prompt: "What is the weather like this morning?",
          options: ["Sunny and warm.", "Rainy and cold.", "Snowy."],
          answer: "Sunny and warm.",
          skill: "细节理解",
        },
        {
          prompt: "What will the weather be like in the afternoon?",
          options: ["Sunny.", "Cloudy and windy.", "Rainy."],
          answer: "Cloudy and windy.",
          skill: "细节理解",
        },
        {
          prompt: "What should the students take when they go home?",
          options: ["A hat.", "An umbrella.", "A coat."],
          answer: "An umbrella.",
          skill: "细节理解",
        },
        {
          prompt: "What is the temperature in the afternoon?",
          options: ["12 degrees.", "18 degrees.", "8 degrees."],
          answer: "18 degrees.",
          skill: "数字与时间",
        },
      ],
    },
    junior: {
      title: "A Changeable Week",
      script: `W: Have you heard the weather report, Tom? It says the weather will change a lot this week.
M: Really? What's it going to be like?
W: Today is still hot, about 33 degrees. But a cold front is coming tonight, and tomorrow the temperature will drop to 20 degrees.
M: That's a big change. Will it rain?
W: Yes, heavy rain is expected tomorrow morning, with strong wind. The rain will stop by Friday, and the weekend will be sunny and cool.
M: Then our football match on Saturday is still on. But I need to find my jacket tonight.
W: Me too. I put my umbrella in my bag already. It's better to be prepared.`,
      questions: [
        {
          prompt: "What is the temperature today?",
          options: ["20 degrees.", "23 degrees.", "33 degrees."],
          answer: "33 degrees.",
          skill: "数字与时间",
        },
        {
          prompt: "When will the heavy rain come?",
          options: ["Tonight.", "Tomorrow morning.", "On Friday."],
          answer: "Tomorrow morning.",
          skill: "细节理解",
        },
        {
          prompt: "What will the weather be like at the weekend?",
          options: ["Hot and sunny.", "Sunny and cool.", "Rainy and windy."],
          answer: "Sunny and cool.",
          skill: "细节理解",
        },
        {
          prompt: "What can we learn from the dialogue?",
          options: ["The two students have got ready for the change.", "They do not care about the weather.", "They will cancel the football match."],
          answer: "The two students have got ready for the change.",
          skill: "推理判断",
        },
        {
          prompt: "What does the girl advise?",
          options: ["To be prepared for the change.", "To stay at home.", "To take a day off."],
          answer: "To be prepared for the change.",
          skill: "观点态度",
        },
      ],
    },
  },
  {
    ...TOPICS.travel,
    primary: {
      title: "A Trip to the Zoo",
      script: `M: Hi, Lily. Where did you go yesterday?
W: I went to the zoo with my parents.
M: How did you get there?
W: We went there by bus. It took us forty minutes.
M: What animals did you see?
W: I saw pandas, monkeys and elephants. The pandas were my favourite. They were eating bamboo.
M: Did you take any photos?
W: Yes. I took many photos. Look, this is a photo of a baby panda.`,
      questions: [
        {
          prompt: "Where did Lily go yesterday?",
          options: ["To the zoo.", "To the park.", "To the museum."],
          answer: "To the zoo.",
          skill: "细节理解",
        },
        {
          prompt: "How did Lily get there?",
          options: ["By car.", "By bus.", "By bike."],
          answer: "By bus.",
          skill: "细节理解",
        },
        {
          prompt: "How long did the bus ride take?",
          options: ["Ten minutes.", "Forty minutes.", "An hour."],
          answer: "Forty minutes.",
          skill: "数字与时间",
        },
        {
          prompt: "What were the pandas doing?",
          options: ["They were eating bamboo.", "They were sleeping.", "They were climbing trees."],
          answer: "They were eating bamboo.",
          skill: "细节理解",
        },
      ],
    },
    junior: {
      title: "A Trip to Xi'an",
      script: `M: Hi, Lily. I haven't seen you for a few days. Were you away?
W: Yes. My family went to Xi'an for the May Day holiday. We were there for four days.
M: Xi'an is an old city. What did you visit?
W: We visited the Terracotta Army on the first day. It was amazing. There are thousands of figures, and each one has a different face. My dad said the figures were made more than two thousand years ago.
M: Did you try the local food?
W: Of course. We tried the noodles and the dumplings. The noodles were delicious, but I found them a little too sour for me.
M: What did you like best?
W: The bike ride on the city wall. It was a sunny morning, and we could see the whole city from the top. I'd like to go back again.`,
      questions: [
        {
          prompt: "How long did Lily's family stay in Xi'an?",
          options: ["For two days.", "For four days.", "For a week."],
          answer: "For four days.",
          skill: "数字与时间",
        },
        {
          prompt: "What did Lily visit on the first day?",
          options: ["The Terracotta Army.", "The city wall.", "A museum."],
          answer: "The Terracotta Army.",
          skill: "细节理解",
        },
        {
          prompt: "What did Lily think of the local noodles?",
          options: ["They were too sweet.", "They were delicious but a little too sour.", "They were too hot."],
          answer: "They were delicious but a little too sour.",
          skill: "观点态度",
        },
        {
          prompt: "What did Lily like best?",
          options: ["The bike ride on the city wall.", "The dumplings.", "The Terracotta Army."],
          answer: "The bike ride on the city wall.",
          skill: "细节理解",
        },
        {
          prompt: "What can we learn about the Terracotta Army from the dialogue?",
          options: ["The figures look different from each other.", "The figures all look the same.", "The figures are made of stone."],
          answer: "The figures look different from each other.",
          skill: "细节理解",
        },
      ],
    },
  },
  {
    ...TOPICS.hobbies,
    primary: {
      title: "My Favourite Hobby",
      script: `Hello, everyone. My name is Lily. I am eleven years old. I have many hobbies, but my favourite hobby is painting. I paint every Saturday morning. I like painting animals, especially birds. My bird pictures are on the wall of our classroom. My friend Tom likes playing basketball. He plays it after school every day. What about you? What is your favourite hobby?`,
      questions: [
        {
          prompt: "What is Lily's favourite hobby?",
          options: ["Painting.", "Playing basketball.", "Singing."],
          answer: "Painting.",
          skill: "细节理解",
        },
        {
          prompt: "When does Lily paint?",
          options: ["Every Saturday morning.", "Every Sunday afternoon.", "Every day after school."],
          answer: "Every Saturday morning.",
          skill: "数字与时间",
        },
        {
          prompt: "What does Lily like painting?",
          options: ["Flowers.", "Birds.", "Trees."],
          answer: "Birds.",
          skill: "细节理解",
        },
        {
          prompt: "What is Tom's hobby?",
          options: ["Playing basketball.", "Playing football.", "Swimming."],
          answer: "Playing basketball.",
          skill: "细节理解",
        },
      ],
    },
    junior: {
      title: "The School Music Club",
      script: `M: Hi, Lily. I heard you joined the music club last term. Is that true?
W: Yes. I've been in the club for about three months. I play the guitar.
M: How do you like it? I think playing the guitar is hard.
W: It was hard at first. My fingers hurt, and I couldn't change the chords quickly. But I practised for half an hour every day, and now I can play several songs.
M: Do you play in the school show?
W: Yes. We're going to play at the New Year's party. I'm a little nervous because I've never played in front of so many people.
M: Don't worry. You'll be fine. I can come and help you practise this weekend if you like.
W: That would be great. Let's meet on Saturday morning.`,
      questions: [
        {
          prompt: "How long has Lily been in the music club?",
          options: ["For about three weeks.", "For about three months.", "For a year."],
          answer: "For about three months.",
          skill: "数字与时间",
        },
        {
          prompt: "What instrument does Lily play?",
          options: ["The piano.", "The guitar.", "The violin."],
          answer: "The guitar.",
          skill: "细节理解",
        },
        {
          prompt: "How did Lily improve?",
          options: ["She practised for half an hour every day.", "She took a lesson every week.", "She only watched videos."],
          answer: "She practised for half an hour every day.",
          skill: "细节理解",
        },
        {
          prompt: "Why is Lily a little nervous?",
          options: ["She has never played in front of so many people.", "She cannot play any songs.", "She will play alone."],
          answer: "She has never played in front of so many people.",
          skill: "细节理解",
        },
        {
          prompt: "What does Tom offer to do?",
          options: ["To help Lily practise this weekend.", "To play the guitar for her.", "To join the club."],
          answer: "To help Lily practise this weekend.",
          skill: "细节理解",
        },
      ],
    },
  },
  {
    ...TOPICS.health,
    primary: {
      title: "Healthy Habits",
      script: `M: Lily, it's seven o'clock. It's time for breakfast.
W: I'm not hungry, Dad. I want to sleep a little longer.
M: No, Lily. Breakfast is important. You need energy for your classes.
W: OK. What can I have?
M: Milk, eggs and some bread. And remember: eat fruit every day, and drink eight glasses of water.
W: I know, Dad. I drink water at school. I also play sports for an hour every day.
M: Good girl. And don't eat too much candy. It's bad for your teeth.`,
      questions: [
        {
          prompt: "Why doesn't Lily want to have breakfast?",
          options: ["She is not hungry.", "She has a stomachache.", "She is late for school."],
          answer: "She is not hungry.",
          skill: "细节理解",
        },
        {
          prompt: "What does Dad advise Lily to have for breakfast?",
          options: ["Milk, eggs and bread.", "Rice and fish.", "Noodles and meat."],
          answer: "Milk, eggs and bread.",
          skill: "细节理解",
        },
        {
          prompt: "How much water should Lily drink every day?",
          options: ["Two glasses.", "Five glasses.", "Eight glasses."],
          answer: "Eight glasses.",
          skill: "数字与时间",
        },
        {
          prompt: "How long does Lily play sports every day?",
          options: ["Half an hour.", "An hour.", "Two hours."],
          answer: "An hour.",
          skill: "数字与时间",
        },
        {
          prompt: "Why shouldn't Lily eat too much candy?",
          options: ["It's bad for her teeth.", "It is too sweet.", "It is expensive."],
          answer: "It's bad for her teeth.",
          skill: "细节理解",
        },
      ],
    },
    junior: {
      title: "A Visit to the Doctor",
      script: `W: Good morning, Dr. Li. I'm not feeling well today.
M: Good morning. What's the matter?
W: I have a headache, and I feel very tired. I couldn't sleep well last night.
M: Let me take your temperature. Hmm, it's 37.8 degrees. That's a little high. How long have you felt like this?
W: Since yesterday evening. I had a lot of homework, and I stayed up until eleven o'clock.
M: I see. You need to rest. Take this medicine three times a day after meals, and drink plenty of warm water. Don't stay up late again.
W: OK. Thank you, doctor. Do I need to come back?
M: Come back in three days if you don't feel better. And next time, finish your homework earlier and sleep for at least nine hours a night.`,
      questions: [
        {
          prompt: "What is wrong with the girl?",
          options: ["She has a headache and feels tired.", "She has a toothache.", "She hurt her leg."],
          answer: "She has a headache and feels tired.",
          skill: "细节理解",
        },
        {
          prompt: "What is her temperature?",
          options: ["36.5 degrees.", "37.8 degrees.", "38.5 degrees."],
          answer: "37.8 degrees.",
          skill: "数字与时间",
        },
        {
          prompt: "Why did she sleep badly?",
          options: ["She stayed up late doing homework.", "She watched a film.", "She drank too much water."],
          answer: "She stayed up late doing homework.",
          skill: "细节理解",
        },
        {
          prompt: "How often should she take the medicine?",
          options: ["Once a day.", "Twice a day.", "Three times a day."],
          answer: "Three times a day.",
          skill: "数字与时间",
        },
        {
          prompt: "What does the doctor advise her to do?",
          options: [
            "To rest, drink warm water and not stay up late.",
            "To do more exercise.",
            "To eat more candy.",
          ],
          answer: "To rest, drink warm water and not stay up late.",
          skill: "细节理解",
        },
      ],
    },
  },
  {
    ...TOPICS.environment,
    primary: {
      title: "Keep Our School Clean",
      script: `Good morning, boys and girls. Today is Clean-Up Day at our school. After lunch, each class will clean its own classroom. Please bring a small cloth from home. Our class will clean the playground and the school garden, too. Remember: don't throw rubbish on the ground. Put it in the bin. We can also help the environment at home. Turn off the lights when you leave a room, and save water. Let's make our school green and clean!`,
      questions: [
        {
          prompt: "When is Clean-Up Day?",
          options: ["Today.", "Tomorrow.", "Next Monday."],
          answer: "Today.",
          skill: "细节理解",
        },
        {
          prompt: "What should the students bring from home?",
          options: ["A small cloth.", "A broom.", "A bag."],
          answer: "A small cloth.",
          skill: "细节理解",
        },
        {
          prompt: "Where should rubbish go?",
          options: ["In the bin.", "On the ground.", "In the desk."],
          answer: "In the bin.",
          skill: "细节理解",
        },
        {
          prompt: "What can students do at home to help the environment?",
          options: ["Turn off the lights and save water.", "Use more plastic bags.", "Take a car to school."],
          answer: "Turn off the lights and save water.",
          skill: "细节理解",
        },
      ],
    },
    junior: {
      title: "A Rubbish-Sorting Morning",
      script: `W: Hi, Tom. You were at the community centre this morning, weren't you?
M: Yes. I joined a rubbish-sorting activity with my classmates. A worker from the community taught us how to sort rubbish into four groups.
W: Four groups? I thought there were only two: recyclable and other rubbish.
M: In our city, there are four: recyclable, kitchen waste, harmful waste and other rubbish. The most difficult part is kitchen waste. Many people still put plastic bags in it.
W: What did you do there?
M: We stood at the gate of the community and helped people sort their rubbish. Some people didn't know the rules, so we explained them. In two hours, we helped more than sixty families.
W: That's a meaningful activity. Will you go again?
M: Yes, next month. The community wants more students to help.`,
      questions: [
        {
          prompt: "How many groups of rubbish are there in Tom's city?",
          options: ["Two.", "Three.", "Four."],
          answer: "Four.",
          skill: "数字与时间",
        },
        {
          prompt: "Which group do people find most difficult?",
          options: ["Kitchen waste.", "Recyclable rubbish.", "Harmful waste."],
          answer: "Kitchen waste.",
          skill: "细节理解",
        },
        {
          prompt: "What did Tom and his classmates do at the gate?",
          options: [
            "They helped people sort rubbish and explained the rules.",
            "They sold rubbish.",
            "They cleaned the streets.",
          ],
          answer: "They helped people sort rubbish and explained the rules.",
          skill: "细节理解",
        },
        {
          prompt: "How many families did they help in two hours?",
          options: ["About sixteen.", "More than sixty.", "About a hundred."],
          answer: "More than sixty.",
          skill: "数字与时间",
        },
        {
          prompt: "What does the girl think of the activity?",
          options: ["It is meaningful.", "It is boring.", "It is a waste of time."],
          answer: "It is meaningful.",
          skill: "观点态度",
        },
      ],
    },
  },
  {
    ...TOPICS.technology,
    primary: {
      title: "My New Computer",
      script: `M: Hi, Lily. Is that a new computer?
W: Yes, it is. My grandpa gave it to me for my birthday.
M: What do you use it for?
W: I use it to look for information for my science project. I also draw pictures on it.
M: Do you play games on it?
W: Only on Saturdays. My mother says I can't play computer games on school days.
M: How long can you play on Saturdays?
W: For an hour. After that, I go out and play with my friends.`,
      questions: [
        {
          prompt: "Who gave Lily the computer?",
          options: ["Her grandpa.", "Her mother.", "Her uncle."],
          answer: "Her grandpa.",
          skill: "细节理解",
        },
        {
          prompt: "What does Lily use the computer for?",
          options: ["Looking for information and drawing pictures.", "Playing games all day.", "Watching films."],
          answer: "Looking for information and drawing pictures.",
          skill: "细节理解",
        },
        {
          prompt: "When can Lily play computer games?",
          options: ["Every day.", "Only on Saturdays.", "Only on Sundays."],
          answer: "Only on Saturdays.",
          skill: "细节理解",
        },
        {
          prompt: "How long can Lily play games on Saturdays?",
          options: ["For an hour.", "For two hours.", "For half an hour."],
          answer: "For an hour.",
          skill: "数字与时间",
        },
      ],
    },
    junior: {
      title: "A Robot in the Library",
      script: `W: Have you seen the new robot in our school library, Tom?
M: Yes, I saw it yesterday. It's small, about the size of a basketball. What does it do?
W: It helps students find books. You tell it the name of a book, and it shows you the shelf on its screen. It can also answer simple questions about the library.
M: That's cool. Does it work well?
W: Mostly. But yesterday it couldn't understand my question about the history books. A teacher told me the robot can only answer questions in a quiet voice, so I should speak slowly and clearly.
M: So it's not as smart as a librarian.
W: Not yet. But the librarian says the robot saves her a lot of time, because it can help twenty students at the same time. She still helps students with difficult questions.`,
      questions: [
        {
          prompt: "How big is the robot?",
          options: ["About the size of a basketball.", "About the size of a desk.", "As tall as a student."],
          answer: "About the size of a basketball.",
          skill: "细节理解",
        },
        {
          prompt: "What can the robot do?",
          options: [
            "It can help students find books and answer simple questions.",
            "It can clean the library.",
            "It can read books aloud to students.",
          ],
          answer: "It can help students find books and answer simple questions.",
          skill: "细节理解",
        },
        {
          prompt: "Why couldn't the robot understand the girl's question yesterday?",
          options: ["She didn't speak slowly and clearly.", "The robot was broken.", "The library was too noisy."],
          answer: "She didn't speak slowly and clearly.",
          skill: "细节理解",
        },
        {
          prompt: "How many students can the robot help at the same time?",
          options: ["Two.", "Twelve.", "Twenty."],
          answer: "Twenty.",
          skill: "数字与时间",
        },
        {
          prompt: "What can we learn from the dialogue?",
          options: [
            "The robot cannot replace the librarian for difficult questions.",
            "The robot will replace the librarian soon.",
            "Students do not like the robot.",
          ],
          answer: "The robot cannot replace the librarian for difficult questions.",
          skill: "推理判断",
        },
      ],
    },
  },
  {
    ...TOPICS.culture,
    primary: {
      title: "The Spring Festival",
      script: `Hello, everyone. I'm Lily. Today I want to tell you about the Spring Festival. It is the most important festival in China. It comes in January or February. Before the festival, my family cleans the house and buys new clothes. On New Year's Eve, we have a big dinner. We eat dumplings in the north of China. Children get red packets from their parents and grandparents. The next morning, we visit our relatives and say, "Happy New Year!"`,
      questions: [
        {
          prompt: "When does the Spring Festival come?",
          options: ["In January or February.", "In May.", "In October."],
          answer: "In January or February.",
          skill: "数字与时间",
        },
        {
          prompt: "What do people do before the festival?",
          options: ["They clean the house and buy new clothes.", "They go to the beach.", "They plant trees."],
          answer: "They clean the house and buy new clothes.",
          skill: "细节理解",
        },
        {
          prompt: "What do children get at the festival?",
          options: ["Red packets.", "New books.", "Candles."],
          answer: "Red packets.",
          skill: "细节理解",
        },
        {
          prompt: "What do people do on New Year's morning?",
          options: ["They visit their relatives.", "They go to school.", "They go to bed."],
          answer: "They visit their relatives.",
          skill: "细节理解",
        },
      ],
    },
    junior: {
      title: "A Foreign Friend at the Lantern Festival",
      script: `M: Hi, Lily. I saw you at the Lantern Festival show last night. Who was the tall boy with you?
W: That was Jack, my new classmate. He came to China last year. His father works in our city.
M: Did he enjoy the show?
W: Very much. He had never seen so many lanterns before. He was surprised that people write riddles on the lanterns and guess them.
M: Did he guess any of the riddles?
W: He tried, but he couldn't guess any. He said the riddles were too difficult for him. However, he loved the sweet rice balls. He ate a whole bowl.
M: What did he say about the festival?
W: He said it was the most beautiful festival he had ever seen. He wants to learn more about Chinese culture, so I'm going to lend him a book about Chinese festivals.`,
      questions: [
        {
          prompt: "How long has Jack been in China?",
          options: ["For about a year.", "For about a month.", "For three years."],
          answer: "For about a year.",
          skill: "数字与时间",
        },
        {
          prompt: "What surprised Jack?",
          options: [
            "People write riddles on the lanterns and guess them.",
            "There were so many people.",
            "The lanterns were made of paper.",
          ],
          answer: "People write riddles on the lanterns and guess them.",
          skill: "细节理解",
        },
        {
          prompt: "Why couldn't Jack guess the riddles?",
          options: ["They were too difficult for him.", "He couldn't read Chinese.", "He was too tired."],
          answer: "They were too difficult for him.",
          skill: "细节理解",
        },
        {
          prompt: "What did Jack think of the festival?",
          options: [
            "It was the most beautiful festival he had ever seen.",
            "It was too noisy.",
            "It was just so-so.",
          ],
          answer: "It was the most beautiful festival he had ever seen.",
          skill: "观点态度",
        },
        {
          prompt: "What is Lily going to do?",
          options: [
            "To lend Jack a book about Chinese festivals.",
            "To teach Jack Chinese.",
            "To invite Jack to her home.",
          ],
          answer: "To lend Jack a book about Chinese festivals.",
          skill: "细节理解",
        },
      ],
    },
  },
];

/** What a topic the bank does not hold gets: a script at the right level, to be rewritten on the teacher's topic. */
const GENERAL: { primary: Script; junior: Script } = {
  primary: {
    title: "A Weekend Plan",
    script: `M: Hi, Lily. What are you going to do this Saturday?
W: I'm going to the park with my parents. We're going to have a picnic there.
M: That sounds nice. What's the weather going to be like?
W: The weather report says it will be sunny and warm.
M: Great. What time will you leave home?
W: At nine o'clock. Would you like to come with us?
M: Yes, I'd love to. I can bring some fruit.
W: Wonderful. See you on Saturday morning.`,
    questions: [
      {
        prompt: "Where is Lily going this Saturday?",
        options: ["To the park.", "To the zoo.", "To the library."],
        answer: "To the park.",
        skill: "细节理解",
      },
      {
        prompt: "What is the weather going to be like?",
        options: ["Sunny and warm.", "Rainy.", "Cold and windy."],
        answer: "Sunny and warm.",
        skill: "细节理解",
      },
      {
        prompt: "What time will Lily leave home?",
        options: ["At eight o'clock.", "At nine o'clock.", "At ten o'clock."],
        answer: "At nine o'clock.",
        skill: "数字与时间",
      },
      {
        prompt: "What will Tom bring?",
        options: ["Some fruit.", "Some bread.", "Some drinks."],
        answer: "Some fruit.",
        skill: "细节理解",
      },
    ],
  },
  junior: {
    title: "A Book to Share",
    script: `M: Hi, Lily. What are you reading?
W: It's a book about a young doctor in a small town. I borrowed it from the school library last week.
M: Is it interesting?
W: Yes. The story is simple, but it made me think about what a good doctor should do. I finished it in three days.
M: Can I borrow it when you finish?
W: Of course. But I have to return it to the library by Friday. I can lend you another book by the same writer. It's about a girl who travels across the country alone.
M: That sounds even more interesting. How long can I keep it?
W: Two weeks. Take your time, and tell me what you think of it when you finish.`,
    questions: [
      {
        prompt: "Where did Lily get the book?",
        options: ["From the school library.", "From a bookshop.", "From her sister."],
        answer: "From the school library.",
        skill: "细节理解",
      },
      {
        prompt: "How long did it take Lily to finish the book?",
        options: ["One day.", "Three days.", "A week."],
        answer: "Three days.",
        skill: "数字与时间",
      },
      {
        prompt: "When must Lily return the book?",
        options: ["By Friday.", "By Monday.", "By the end of the month."],
        answer: "By Friday.",
        skill: "细节理解",
      },
      {
        prompt: "What is the other book about?",
        options: [
          "A girl who travels across the country alone.",
          "A young doctor in a big city.",
          "A boy who learns to play the piano.",
        ],
        answer: "A girl who travels across the country alone.",
        skill: "细节理解",
      },
      {
        prompt: "How long can Tom keep the book?",
        options: ["Two days.", "Two weeks.", "Two months."],
        answer: "Two weeks.",
        skill: "数字与时间",
      },
    ],
  },
};

/** True when the script holds a number, a time or a day that the reader should say slowly the second time. */
const NUMBER_WORDS =
  /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|sixty|hundred|half|quarter|o'clock|monday|tuesday|wednesday|thursday|friday|saturday|sunday|degrees)\b/i;

function demo(p: ListeningScriptInput): ListeningScriptDraft {
  const facts = readEnglishInput(p);
  const entry = matchTopic(facts.topic, BANK);
  const script = (entry ?? GENERAL)[facts.level];
  const words = countWords(script.script);
  const speed = recordingSpeed(facts.level);
  const seconds = recordingSeconds(words, facts.level);
  const dialogue = /^(M|W): /m.test(script.script);
  // No shape can check that an answer is one of its options, so a question that fails it is named in the note.
  const offOptions = answersOutsideOptions(script.questions);

  return {
    title: `${entry ? entry.name : "通用示例"} · ${script.title}`,
    script: script.script,
    questions: script.questions,
    recording: [
      `语速：按每分钟约 ${speed} 词朗读，吐字清晰，句末用降调；全文约 ${words} 词，约 ${seconds} 秒。`,
      dialogue
        ? "声音：对话用两个声音，男声读 M，女声读 W；说话人之间不要抢话。"
        : "声音：独白用一个声音，语调自然，不要读得像念课文。",
      facts.level === "primary"
        ? "遍数：整段读两遍，第一遍只听，第二遍边听边做题；每句之间停顿稍长。"
        : "遍数：整段读两遍，第一遍只听，第二遍边听边做题；语速接近正常交际语速。",
      `停顿：每道题后停顿 ${facts.level === "primary" ? 5 : 8} 秒，留出涂写答案的时间。`,
      NUMBER_WORDS.test(script.script)
        ? "重读：数字、时间和地点在第二遍放慢重读，其余关键词只读一遍，不要重复。"
        : "重读：关键词只读一遍，不要重复，避免学生靠重复猜答案。",
      "试读：录音前完整试读一遍，核对停顿位置、连读和数字的读法。",
    ],
    checkNote: englishNote({
      check: note(
        "请逐词核对录音稿的英语是否正确、自然，核对每道题的答案是否唯一、选项是否有干扰项；脚本中的事实（时间、地点、数字）和健康常识请对照可靠资料核实，录音前请完整试读一遍。",
        offOptions.length ? `第 ${offOptions.join("、")} 题的答案不在选项中，请先改正再使用。` : "",
      ),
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

export const listeningScript = defineTool("listening_script", {
  shape: SHAPE,
  instruction:
    "你为一位中国中小学英语教师起草一份听力材料，主题、学段和年级由输入给出。除 script 和 questions 中的 prompt、options、answer 用英语外，其余文字用简体中文。title 用“中文主题名 · 英文标题”的形式；script 是录音稿，用英语，词汇和句型要符合输入给出的年级和学段，对话用“M: ”和“W: ”标明说话人，每句一行；questions 给出四到五道选择题，prompt、options 和 answer 用英语，options 只写选项内容、不写 A/B/C/D，answer 必须与 options 中的某一项完全一致，skill 用简体中文填写，且只能是“细节理解、主旨大意、推理判断、数字与时间、观点态度”之一；recording 写录音提示：语速（按输入给出的 wordsPerMinute）和大致的朗读时间（用“约”表示）、声音、遍数、停顿、重读和试读要求。不要引用或编造任何教材、课标或试题的原文和编号，不要出现学生姓名。checkNote 提醒教师逐词核对录音稿、核对每道题的答案和选项、核实脚本中的事实，并说明这是 AI 草稿。",
  demo,
  sample: {
    topic: "校园生活",
    subject: "English",
    subjectZh: "英语",
    gradeLevel: 5,
    stage: "小学",
    stageId: "primary",
    isEnglish: true,
    competencies: ["语言能力", "文化意识", "思维品质", "学习能力"],
    notes: "学生刚学完 There be 句型，想多练数字和时间。",
    wordsPerMinute: 100,
  },
});
