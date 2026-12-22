/**
 * Interface words for the China features of this area. English is the source
 * of truth; the other two dictionaries must define every key.
 *
 * Every feature in this area needs `feature.<tool_name>` (a short label for
 * the audit log and the AI features page), `ai.<tool_name>.about` (one
 * sentence: what it does and who decides), and the keys its tool descriptor
 * in `src/components/ai/china/` uses: `.title`, `.intro`, `.button`, `.note`,
 * one `.input.<name>` per input that is not a shared one, one `.<section>`
 * per output section and one `.fact.<key>` per figure worked out by rule.
 */
const en = {
  "feature.cn_homework_coach": "Homework guidance for families",
  "ai.cn_homework_coach.about":
    "Suggests how a parent can support homework without doing it for the child. It restates what the family can already see, and is not a teacher's report.",
  "ai.cn_homework_coach.title": "Helping with homework at home",
  "ai.cn_homework_coach.intro":
    "Ideas for before, during and after homework, with what to avoid and a few sentences you can say to your child.",
  "ai.cn_homework_coach.button": "Draft the guidance",
  "ai.cn_homework_coach.note": "Written by AI, not by a teacher. What the school sets for homework is the teacher's decision.",
  "ai.cn_homework_coach.principles": "Principles",
  "ai.cn_homework_coach.practices": "What to do",
  "ai.cn_homework_coach.how": "How",
  "ai.cn_homework_coach.avoid": "What to avoid",
  "ai.cn_homework_coach.encouragement": "Things you can say",
  "ai.cn_homework_coach.checkNote": "Please note",

  "feature.cn_screen_time_pact": "Screen time agreements",
  "ai.cn_screen_time_pact.about":
    "Drafts a family agreement on screens, each clause with its reason, tips, and what follows if it is broken. It is written by AI, not a teacher; the family decides the agreement.",
  "ai.cn_screen_time_pact.title": "A family agreement on screens",
  "ai.cn_screen_time_pact.intro":
    "Clauses with the reason for each, tips that help the agreement hold, and what to do when it does not. Nothing here shames the child.",
  "ai.cn_screen_time_pact.button": "Draft the agreement",
  "ai.cn_screen_time_pact.note": "Written by AI, not by a teacher. The times are suggestions; agree them with your child.",
  "ai.cn_screen_time_pact.clauses": "Clauses",
  "ai.cn_screen_time_pact.reason": "Why",
  "ai.cn_screen_time_pact.tips": "Tips",
  "ai.cn_screen_time_pact.consequences": "If the agreement is broken",
  "ai.cn_screen_time_pact.reminder": "Reminder",
  "ai.cn_screen_time_pact.checkNote": "Please note",

  "feature.cn_sleep_eye_care": "Sleep and eye care",
  "ai.cn_sleep_eye_care.about":
    "Drafts a daily routine built on the hours of sleep the sleep-management notice asks for at your child's stage, with eye-care habits and when to see a doctor. It is general guidance written by AI, not a teacher's report.",
  "ai.cn_sleep_eye_care.title": "Sleep and looking after the eyes",
  "ai.cn_sleep_eye_care.intro":
    "A routine through the day, habits that protect the eyes, what the home should look like and when to see a doctor. The bedtime is worked out from the hours of sleep for the stage.",
  "ai.cn_sleep_eye_care.button": "Draft the routine",
  "ai.cn_sleep_eye_care.note": "Written by AI, not by a teacher. A doctor, not this draft, advises on your child's eyes.",
  "ai.cn_sleep_eye_care.routine": "Routine",
  "ai.cn_sleep_eye_care.advice": "What to do",
  "ai.cn_sleep_eye_care.eyeCare": "Looking after the eyes",
  "ai.cn_sleep_eye_care.environment": "At home",
  "ai.cn_sleep_eye_care.seekHelp": "When to see a doctor",
  "ai.cn_sleep_eye_care.checkNote": "Please note",
  "ai.cn_sleep_eye_care.fact.sleepHours": "Hours of sleep a night for this stage",

  "feature.cn_parent_child_talk": "Talking with your child",
  "ai.cn_parent_child_talk.about":
    "Drafts sentences a parent can say to their child about a topic, how to listen, what to do with strong feelings and what not to say. It is written by AI, not a teacher; the parent decides what is said.",
  "ai.cn_parent_child_talk.title": "Talking with your child",
  "ai.cn_parent_child_talk.intro":
    "Type what you want to talk about; the draft gives you words to start with, how to listen and what to leave out.",
  "ai.cn_parent_child_talk.button": "Draft the words",
  "ai.cn_parent_child_talk.note": "Written by AI, not by a teacher. Every child is different; adapt the words to yours.",
  "ai.cn_parent_child_talk.phrases": "Things you can say",
  "ai.cn_parent_child_talk.listening": "How to listen",
  "ai.cn_parent_child_talk.emotions": "Your child's feelings",
  "ai.cn_parent_child_talk.avoid": "What not to say",
  "ai.cn_parent_child_talk.checkNote": "Please note",

  "feature.cn_exam_family_support": "Supporting a child through exams",
  "ai.cn_exam_family_support.about":
    "Drafts how a family can support a child through exam season: practical help, calm, routine, what to avoid and signs to act on. It is written by AI, not a teacher; the family decides what to do.",
  "ai.cn_exam_family_support.title": "Supporting your child through exams",
  "ai.cn_exam_family_support.intro":
    "Practical help, ways to stay calm, the routine to keep, what to avoid and the signs that mean it is time to ask for help.",
  "ai.cn_exam_family_support.button": "Draft the support",
  "ai.cn_exam_family_support.note": "Written by AI, not by a teacher. If your child is unwell or distressed for more than a few days, ask for help.",
  "ai.cn_exam_family_support.support": "Practical support",
  "ai.cn_exam_family_support.calm": "Staying calm",
  "ai.cn_exam_family_support.routine": "Routine",
  "ai.cn_exam_family_support.avoid": "What to avoid",
  "ai.cn_exam_family_support.signs": "Signs to act on",
  "ai.cn_exam_family_support.checkNote": "Please note",

  "feature.cn_family_edu_duties": "The duties of a guardian",
  "ai.cn_family_edu_duties.about":
    "Drafts the duties of a guardian under the Family Education Promotion Law, each with a practice and the law named in words, and the common misconceptions. It is written by AI, not a teacher, and is not legal advice.",
  "ai.cn_family_edu_duties.title": "The duties of a guardian",
  "ai.cn_family_edu_duties.intro":
    "What a guardian is expected to do, what each duty looks like at home, the misconceptions to drop and where to turn for help.",
  "ai.cn_family_edu_duties.button": "Draft the list",
  "ai.cn_family_edu_duties.note": "Written by AI, not by a teacher. It is not legal advice; the law's own text governs.",
  "ai.cn_family_edu_duties.duties": "Duties",
  "ai.cn_family_edu_duties.practice": "What it looks like at home",
  "ai.cn_family_edu_duties.basis": "Basis",
  "ai.cn_family_edu_duties.misconceptions": "Common misconceptions",
  "ai.cn_family_edu_duties.resources": "Where to turn",
  "ai.cn_family_edu_duties.checkNote": "Please note",
};

export const cnParent = {
  en,
  es: {
    "feature.cn_homework_coach": "Orientación sobre tareas para familias",
    "ai.cn_homework_coach.about":
      "Sugiere cómo acompañar las tareas sin hacerlas por el niño. Repite lo que la familia ya puede ver y no es un informe del maestro.",
    "ai.cn_homework_coach.title": "Ayudar con las tareas en casa",
    "ai.cn_homework_coach.intro":
      "Ideas para antes, durante y después de las tareas, con lo que conviene evitar y algunas frases que puede decir a su hijo.",
    "ai.cn_homework_coach.button": "Redactar la orientación",
    "ai.cn_homework_coach.note": "Escrito por IA, no por un maestro. Lo que la escuela pide de tarea lo decide el maestro.",
    "ai.cn_homework_coach.principles": "Principios",
    "ai.cn_homework_coach.practices": "Qué hacer",
    "ai.cn_homework_coach.how": "Cómo",
    "ai.cn_homework_coach.avoid": "Qué evitar",
    "ai.cn_homework_coach.encouragement": "Frases que puede decir",
    "ai.cn_homework_coach.checkNote": "Tenga en cuenta",

    "feature.cn_screen_time_pact": "Acuerdos sobre pantallas",
    "ai.cn_screen_time_pact.about":
      "Redacta un acuerdo familiar sobre el uso de pantallas, cada cláusula con su motivo, consejos y qué hacer si se incumple. Está escrito por IA, no por un maestro; la familia decide el acuerdo.",
    "ai.cn_screen_time_pact.title": "Acuerdo familiar sobre pantallas",
    "ai.cn_screen_time_pact.intro":
      "Cláusulas con el motivo de cada una, consejos para que el acuerdo se cumpla y qué hacer cuando no se cumple. Nada de esto humilla al niño.",
    "ai.cn_screen_time_pact.button": "Redactar el acuerdo",
    "ai.cn_screen_time_pact.note": "Escrito por IA, no por un maestro. Los tiempos son sugerencias; acuérdelos con su hijo.",
    "ai.cn_screen_time_pact.clauses": "Cláusulas",
    "ai.cn_screen_time_pact.reason": "Por qué",
    "ai.cn_screen_time_pact.tips": "Consejos",
    "ai.cn_screen_time_pact.consequences": "Si se incumple el acuerdo",
    "ai.cn_screen_time_pact.reminder": "Recordatorio",
    "ai.cn_screen_time_pact.checkNote": "Tenga en cuenta",

    "feature.cn_sleep_eye_care": "Sueño y cuidado de la vista",
    "ai.cn_sleep_eye_care.about":
      "Redacta una rutina diaria basada en las horas de sueño que pide la normativa de sueño para la etapa de su hijo, con hábitos de cuidado de la vista y cuándo ir al médico. Es orientación general escrita por IA, no un informe del maestro.",
    "ai.cn_sleep_eye_care.title": "El sueño y el cuidado de la vista",
    "ai.cn_sleep_eye_care.intro":
      "Una rutina a lo largo del día, hábitos que protegen la vista, cómo debe estar la casa y cuándo ir al médico. La hora de acostarse se calcula a partir de las horas de sueño de la etapa.",
    "ai.cn_sleep_eye_care.button": "Redactar la rutina",
    "ai.cn_sleep_eye_care.note": "Escrito por IA, no por un maestro. Quien orienta sobre la vista de su hijo es el médico, no este borrador.",
    "ai.cn_sleep_eye_care.routine": "Rutina",
    "ai.cn_sleep_eye_care.advice": "Qué hacer",
    "ai.cn_sleep_eye_care.eyeCare": "Cuidar la vista",
    "ai.cn_sleep_eye_care.environment": "En casa",
    "ai.cn_sleep_eye_care.seekHelp": "Cuándo ir al médico",
    "ai.cn_sleep_eye_care.checkNote": "Tenga en cuenta",
    "ai.cn_sleep_eye_care.fact.sleepHours": "Horas de sueño por noche en esta etapa",

    "feature.cn_parent_child_talk": "Hablar con su hijo",
    "ai.cn_parent_child_talk.about":
      "Redacta frases que un padre puede decir a su hijo sobre un tema, cómo escuchar, qué hacer con las emociones fuertes y qué no decir. Está escrito por IA, no por un maestro; el padre decide qué se dice.",
    "ai.cn_parent_child_talk.title": "Hablar con su hijo",
    "ai.cn_parent_child_talk.intro":
      "Escriba de qué quiere hablar; el borrador le da palabras para empezar, cómo escuchar y qué dejar fuera.",
    "ai.cn_parent_child_talk.button": "Redactar las palabras",
    "ai.cn_parent_child_talk.note": "Escrito por IA, no por un maestro. Cada niño es distinto; adapte las palabras al suyo.",
    "ai.cn_parent_child_talk.phrases": "Frases que puede decir",
    "ai.cn_parent_child_talk.listening": "Cómo escuchar",
    "ai.cn_parent_child_talk.emotions": "Las emociones de su hijo",
    "ai.cn_parent_child_talk.avoid": "Qué no decir",
    "ai.cn_parent_child_talk.checkNote": "Tenga en cuenta",

    "feature.cn_exam_family_support": "Acompañar a su hijo en época de exámenes",
    "ai.cn_exam_family_support.about":
      "Redacta cómo puede una familia acompañar a su hijo en época de exámenes: ayuda práctica, calma, rutina, qué evitar y señales que requieren actuar. Está escrito por IA, no por un maestro; la familia decide qué hacer.",
    "ai.cn_exam_family_support.title": "Acompañar a su hijo en los exámenes",
    "ai.cn_exam_family_support.intro":
      "Ayuda práctica, formas de mantener la calma, la rutina que conviene conservar, qué evitar y las señales que indican que hay que pedir ayuda.",
    "ai.cn_exam_family_support.button": "Redactar el acompañamiento",
    "ai.cn_exam_family_support.note": "Escrito por IA, no por un maestro. Si su hijo está enfermo o angustiado durante más de unos días, pida ayuda.",
    "ai.cn_exam_family_support.support": "Apoyo práctico",
    "ai.cn_exam_family_support.calm": "Mantener la calma",
    "ai.cn_exam_family_support.routine": "Rutina",
    "ai.cn_exam_family_support.avoid": "Qué evitar",
    "ai.cn_exam_family_support.signs": "Señales que requieren actuar",
    "ai.cn_exam_family_support.checkNote": "Tenga en cuenta",

    "feature.cn_family_edu_duties": "Los deberes del tutor legal",
    "ai.cn_family_edu_duties.about":
      "Redacta los deberes del tutor legal según la Ley de Promoción de la Educación Familiar, cada uno con una práctica y la ley nombrada con palabras, y los errores frecuentes. Está escrito por IA, no por un maestro, y no es asesoramiento jurídico.",
    "ai.cn_family_edu_duties.title": "Los deberes del tutor legal",
    "ai.cn_family_edu_duties.intro":
      "Qué se espera de un tutor legal, cómo se ve cada deber en casa, los errores frecuentes que conviene dejar atrás y dónde pedir ayuda.",
    "ai.cn_family_edu_duties.button": "Redactar la lista",
    "ai.cn_family_edu_duties.note": "Escrito por IA, no por un maestro. No es asesoramiento jurídico; prevalece el texto de la ley.",
    "ai.cn_family_edu_duties.duties": "Deberes",
    "ai.cn_family_edu_duties.practice": "Cómo se ve en casa",
    "ai.cn_family_edu_duties.basis": "Base",
    "ai.cn_family_edu_duties.misconceptions": "Errores frecuentes",
    "ai.cn_family_edu_duties.resources": "Dónde acudir",
    "ai.cn_family_edu_duties.checkNote": "Tenga en cuenta",
  } as Record<keyof typeof en, string>,
  zh: {
    "feature.cn_homework_coach": "家庭作业辅导",
    "ai.cn_homework_coach.about": "建议家长怎样辅导作业而不代劳。内容只复述家庭已经能看到的信息，不是教师的报告。",
    "ai.cn_homework_coach.title": "家庭作业辅导",
    "ai.cn_homework_coach.intro": "作业开始前、进行中、完成后可以怎么做，以及应避免的做法和几句可以说给孩子听的话。",
    "ai.cn_homework_coach.button": "生成辅导建议",
    "ai.cn_homework_coach.note": "由 AI 生成，不是教师写的。学校布置什么作业由教师决定。",
    "ai.cn_homework_coach.principles": "原则",
    "ai.cn_homework_coach.practices": "具体做法",
    "ai.cn_homework_coach.how": "怎么做",
    "ai.cn_homework_coach.avoid": "应避免",
    "ai.cn_homework_coach.encouragement": "可以说的话",
    "ai.cn_homework_coach.checkNote": "请注意",

    "feature.cn_screen_time_pact": "电子产品使用约定",
    "ai.cn_screen_time_pact.about": "起草一份家庭电子产品使用约定，每条约定说明理由，并给出落实建议和违反约定时的处理办法。内容由 AI 生成，不是教师写的；约定由家庭决定。",
    "ai.cn_screen_time_pact.title": "电子产品使用约定",
    "ai.cn_screen_time_pact.intro": "每条约定都说明理由，并给出让约定能够坚持的建议，以及约定没做到时怎么办。这里没有任何羞辱孩子的做法。",
    "ai.cn_screen_time_pact.button": "生成约定",
    "ai.cn_screen_time_pact.note": "由 AI 生成，不是教师写的。时长只是建议值，请和孩子商量后确定。",
    "ai.cn_screen_time_pact.clauses": "约定条款",
    "ai.cn_screen_time_pact.reason": "理由",
    "ai.cn_screen_time_pact.tips": "落实建议",
    "ai.cn_screen_time_pact.consequences": "违反约定时",
    "ai.cn_screen_time_pact.reminder": "提醒",
    "ai.cn_screen_time_pact.checkNote": "请注意",

    "feature.cn_sleep_eye_care": "睡眠与护眼",
    "ai.cn_sleep_eye_care.about": "根据睡眠管理通知对该学段要求的睡眠时间，起草一份作息安排，并给出护眼习惯和就医提示。这是一般性建议，由 AI 生成，不是教师的报告。",
    "ai.cn_sleep_eye_care.title": "睡眠与护眼",
    "ai.cn_sleep_eye_care.intro": "一天的作息安排、保护视力的习惯、家庭环境应该怎样，以及什么情况下要看医生。就寝时间按该学段的睡眠时长算出。",
    "ai.cn_sleep_eye_care.button": "生成作息建议",
    "ai.cn_sleep_eye_care.note": "由 AI 生成，不是教师写的。孩子眼睛的问题以医生的意见为准。",
    "ai.cn_sleep_eye_care.routine": "作息安排",
    "ai.cn_sleep_eye_care.advice": "怎么做",
    "ai.cn_sleep_eye_care.eyeCare": "护眼习惯",
    "ai.cn_sleep_eye_care.environment": "家庭环境",
    "ai.cn_sleep_eye_care.seekHelp": "什么情况下看医生",
    "ai.cn_sleep_eye_care.checkNote": "请注意",
    "ai.cn_sleep_eye_care.fact.sleepHours": "该学段每天需要的睡眠时长（小时）",

    "feature.cn_parent_child_talk": "亲子沟通",
    "ai.cn_parent_child_talk.about": "起草家长可以对孩子说的话、怎样倾听、怎样应对强烈情绪以及不要说的话。内容由 AI 生成，不是教师写的；说什么由家长决定。",
    "ai.cn_parent_child_talk.title": "亲子沟通",
    "ai.cn_parent_child_talk.intro": "填写想聊的话题，草稿会给出开口的话、倾听的做法和应该避开的话。",
    "ai.cn_parent_child_talk.button": "生成沟通建议",
    "ai.cn_parent_child_talk.note": "由 AI 生成，不是教师写的。每个孩子都不一样，请结合自己的孩子调整。",
    "ai.cn_parent_child_talk.phrases": "可以说的话",
    "ai.cn_parent_child_talk.listening": "怎样倾听",
    "ai.cn_parent_child_talk.emotions": "孩子的情绪",
    "ai.cn_parent_child_talk.avoid": "不要说的话",
    "ai.cn_parent_child_talk.checkNote": "请注意",

    "feature.cn_exam_family_support": "备考期家庭支持",
    "ai.cn_exam_family_support.about": "起草备考期家庭可以提供的支持：具体帮助、稳定情绪、作息、应避免的做法和需要重视的信号。内容由 AI 生成，不是教师写的；怎么做由家庭决定。",
    "ai.cn_exam_family_support.title": "备考期家庭支持",
    "ai.cn_exam_family_support.intro": "具体的帮助、保持平稳情绪的做法、应该保持的作息、应避免的做法，以及需要求助的信号。",
    "ai.cn_exam_family_support.button": "生成支持建议",
    "ai.cn_exam_family_support.note": "由 AI 生成，不是教师写的。如果孩子连续几天情绪低落或身体不适，请及时求助。",
    "ai.cn_exam_family_support.support": "具体支持",
    "ai.cn_exam_family_support.calm": "稳定情绪",
    "ai.cn_exam_family_support.routine": "作息安排",
    "ai.cn_exam_family_support.avoid": "应避免",
    "ai.cn_exam_family_support.signs": "需要重视的信号",
    "ai.cn_exam_family_support.checkNote": "请注意",

    "feature.cn_family_edu_duties": "监护人责任清单",
    "ai.cn_family_edu_duties.about": "梳理《家庭教育促进法》下监护人的责任，每条给出在家怎么做和依据（法律只用文字写出名称），并列出常见误区。内容由 AI 生成，不是教师写的，也不构成法律意见。",
    "ai.cn_family_edu_duties.title": "监护人责任清单",
    "ai.cn_family_edu_duties.intro": "监护人应当做哪些事、每项责任在家怎样落实、应当放下的常见误区，以及可以求助的渠道。",
    "ai.cn_family_edu_duties.button": "生成清单",
    "ai.cn_family_edu_duties.note": "由 AI 生成，不是教师写的。本清单不构成法律意见，以法律原文为准。",
    "ai.cn_family_edu_duties.duties": "监护人责任",
    "ai.cn_family_edu_duties.practice": "在家怎么做",
    "ai.cn_family_edu_duties.basis": "依据",
    "ai.cn_family_edu_duties.misconceptions": "常见误区",
    "ai.cn_family_edu_duties.resources": "可以求助的渠道",
    "ai.cn_family_edu_duties.checkNote": "请注意",
  } as Record<keyof typeof en, string>,
};
