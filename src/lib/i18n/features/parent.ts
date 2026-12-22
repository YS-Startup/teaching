/**
 * Interface words for the AI features of this area. English is the source of
 * truth; the other two dictionaries must define every key.
 *
 * Every feature in this area needs at least `feature.<tool_name>` (a short
 * label for the audit log and the AI features page) and `ai.<tool_name>.about`
 * (one sentence: what it does and who decides).
 */
const en = {
  "feature.feedback_translation": "Feedback translations",
  "ai.feedback_translation.about":
    "Translates the feedback a teacher has approved into the family's language. The original stays beside it and nothing is stored.",
  "ai.feedback_translation.button": "Translate this feedback",
  "ai.feedback_translation.note":
    "A machine translation of the teacher's own words. The feedback above is what the teacher wrote.",
  "ai.feedback_translation.unavailable":
    "There is no machine translation of this feedback in your language. The teacher's own words are above.",

  "feature.form_translation": "Form translations",
  "ai.form_translation.about":
    "Translates a form's title, description and questions into the family's language. The family signs the original form.",
  "ai.form_translation.title": "Read this form in your language",
  "ai.form_translation.intro":
    "A machine translation of the title, the description and the questions. Your signature goes on the original form, so read that before you sign.",
  "ai.form_translation.button": "Translate this form",
  "ai.form_translation.note": "A machine translation. The original form is the one you sign.",
  "ai.form_translation.fields": "Questions on the form",
  "ai.form_translation.unavailable": "There is no machine translation of this form in your language.",

  "feature.home_activities": "Home learning ideas",
  "ai.home_activities.about":
    "Suggests three short activities tied to the child's current work and feedback. The family decides what to do at home.",
  "ai.home_activities.title": "Ideas for home",
  "ai.home_activities.intro":
    "Three short activities tied to the work due and the teacher's feedback. Written by AI from what you can already see on this page.",
  "ai.home_activities.button": "Suggest activities",
  "ai.home_activities.minutes": "{count} min",
  "ai.home_activities.whatToDo": "What to do",
  "ai.home_activities.whatToSay": "What to say",
  "ai.home_activities.why": "Why it helps",
  "ai.home_activities.note": "An AI draft, not a teacher's instructions. You choose what to do at home.",

  "feature.parent_reply_help": "Help writing a reply",
  "ai.parent_reply_help.about":
    "Turns a parent's rough notes into a clear reply in the language the teacher or leader reads. The parent reads it and sends it.",
  "ai.parent_reply_help.title": "Help me write this",
  "ai.parent_reply_help.intro":
    "Write what you want to say in your own words. The reply is written in the language the recipient reads.",
  "ai.parent_reply_help.to": "Who is this reply to",
  "ai.parent_reply_help.notes": "Your notes",
  "ai.parent_reply_help.notesHint": "Everything the reply may say. The reply is written in {language}.",
  "ai.parent_reply_help.button": "Draft a reply",
  "ai.parent_reply_help.subject": "Subject",
  "ai.parent_reply_help.body": "Message",
  "ai.parent_reply_help.changes": "What changed, and what to check",
  "ai.parent_reply_help.use": "Use this reply",
  "ai.parent_reply_help.used": "The reply is in the message box. Read it before you send.",
  "ai.parent_reply_help.note":
    "An AI draft written in {language}. Read it, change it, then send. Nothing is sent from here.",

  "feature.term_progress": "Progress over the term",
  "ai.term_progress.about":
    "Explains the term so far in plain language, from what the family can already see. It is not a teacher's report.",
  "ai.term_progress.title": "The term so far",
  "ai.term_progress.intro": "Attendance, work, what the feedback has been about, and what to ask the teacher.",
  "ai.term_progress.button": "Explain the term",
  "ai.term_progress.attendance": "Attendance",
  "ai.term_progress.work": "Work",
  "ai.term_progress.feedback": "What the feedback has been about",
  "ai.term_progress.tutor": "Study partner",
  "ai.term_progress.whatToAsk": "What to ask the teacher",
  "ai.term_progress.note":
    "Written by AI from the school's records. It is not a teacher's report, and it decides nothing.",

  "feature.ai_talk_guide": "Talking about AI",
  "ai.ai_talk_guide.about":
    "Drafts conversation starters for home from the school's approved-use statement and the tools it has approved. The family decides what to say.",
  "ai.ai_talk_guide.title": "Talking about AI at home",
  "ai.ai_talk_guide.intro":
    "Conversation starters built from the school's approved-use statement and the tools the school has approved.",
  "ai.ai_talk_guide.button": "Suggest what to say",
  "ai.ai_talk_guide.say": "Try saying",
  "ai.ai_talk_guide.why": "Why",
  "ai.ai_talk_guide.dos": "Things that help",
  "ai.ai_talk_guide.donts": "Things to avoid",
  "ai.ai_talk_guide.checkHomework": "Looking at homework",
  "ai.ai_talk_guide.note":
    "An AI draft from the school's own statement. It is not the school's policy and not a teacher's advice.",

  "feature.thread_summary": "Message thread summaries",
  "ai.thread_summary.about":
    "Summarises the recent messages with the school: what was agreed, what is to do and what is still open. Nothing is sent or stored.",
  "ai.thread_summary.title": "Your recent messages",
  "ai.thread_summary.button": "Summarise my messages",
  "ai.thread_summary.summary": "What they were about",
  "ai.thread_summary.agreed": "Agreed",
  "ai.thread_summary.toDo": "To do",
  "ai.thread_summary.openQuestions": "Still open",
  "ai.thread_summary.note":
    "Written by AI from your own messages, with names removed. Check it against the messages below before you act on it.",
} as const;

export const parent = {
  en,
  es: {
    "feature.feedback_translation": "Traducciones de comentarios",
    "ai.feedback_translation.about":
      "Traduce al idioma de la familia los comentarios que el maestro ha aprobado. El original queda junto a la traducción y no se guarda nada.",
    "ai.feedback_translation.button": "Traducir estos comentarios",
    "ai.feedback_translation.note":
      "Traducción automática de las palabras del maestro. Los comentarios de arriba son los que escribió el maestro.",
    "ai.feedback_translation.unavailable":
      "No hay una traducción automática de estos comentarios en su idioma. Arriba están las palabras del maestro.",

    "feature.form_translation": "Traducciones de formularios",
    "ai.form_translation.about":
      "Traduce al idioma de la familia el título, la descripción y las preguntas de un formulario. La familia firma el formulario original.",
    "ai.form_translation.title": "Leer este formulario en su idioma",
    "ai.form_translation.intro":
      "Traducción automática del título, la descripción y las preguntas. Su firma va en el formulario original: léalo antes de firmar.",
    "ai.form_translation.button": "Traducir este formulario",
    "ai.form_translation.note": "Traducción automática. El formulario que usted firma es el original.",
    "ai.form_translation.fields": "Preguntas del formulario",
    "ai.form_translation.unavailable": "No hay una traducción automática de este formulario en su idioma.",

    "feature.home_activities": "Ideas para casa",
    "ai.home_activities.about":
      "Sugiere tres actividades breves relacionadas con el trabajo actual del niño y los comentarios del maestro. La familia decide qué hacer en casa.",
    "ai.home_activities.title": "Ideas para casa",
    "ai.home_activities.intro":
      "Tres actividades breves relacionadas con el trabajo pendiente y los comentarios del maestro. Escritas por IA a partir de lo que usted ya puede ver en esta página.",
    "ai.home_activities.button": "Sugerir actividades",
    "ai.home_activities.minutes": "{count} min",
    "ai.home_activities.whatToDo": "Qué hacer",
    "ai.home_activities.whatToSay": "Qué decir",
    "ai.home_activities.why": "Por qué ayuda",
    "ai.home_activities.note": "Borrador de IA, no instrucciones del maestro. Usted decide qué hacer en casa.",

    "feature.parent_reply_help": "Ayuda para escribir una respuesta",
    "ai.parent_reply_help.about":
      "Convierte las notas de una familia en una respuesta clara, en el idioma que lee el maestro o el directivo. La familia la lee y la envía.",
    "ai.parent_reply_help.title": "Ayúdeme a escribir esto",
    "ai.parent_reply_help.intro":
      "Escriba con sus palabras lo que quiere decir. La respuesta se redacta en el idioma que lee el destinatario.",
    "ai.parent_reply_help.to": "A quién va dirigida esta respuesta",
    "ai.parent_reply_help.notes": "Sus notas",
    "ai.parent_reply_help.notesHint": "Todo lo que la respuesta puede decir. La respuesta se redacta en {language}.",
    "ai.parent_reply_help.button": "Redactar una respuesta",
    "ai.parent_reply_help.subject": "Asunto",
    "ai.parent_reply_help.body": "Mensaje",
    "ai.parent_reply_help.changes": "Qué cambió y qué revisar",
    "ai.parent_reply_help.use": "Usar esta respuesta",
    "ai.parent_reply_help.used": "La respuesta está en el cuadro de mensaje. Léala antes de enviarla.",
    "ai.parent_reply_help.note":
      "Borrador de IA redactado en {language}. Léalo, cámbielo y luego envíelo. Desde aquí no se envía nada.",

    "feature.term_progress": "Avance del trimestre",
    "ai.term_progress.about":
      "Explica con palabras sencillas cómo va el trimestre, a partir de lo que la familia ya puede ver. No es un informe del maestro.",
    "ai.term_progress.title": "Cómo va el trimestre",
    "ai.term_progress.intro": "Asistencia, trabajo, de qué han tratado los comentarios y qué preguntar al maestro.",
    "ai.term_progress.button": "Explicar el trimestre",
    "ai.term_progress.attendance": "Asistencia",
    "ai.term_progress.work": "Trabajo",
    "ai.term_progress.feedback": "De qué han tratado los comentarios",
    "ai.term_progress.tutor": "Compañero de estudio",
    "ai.term_progress.whatToAsk": "Qué preguntar al maestro",
    "ai.term_progress.note":
      "Escrito por IA a partir de los registros de la escuela. No es un informe del maestro y no decide nada.",

    "feature.ai_talk_guide": "Hablar sobre la IA",
    "ai.ai_talk_guide.about":
      "Propone temas de conversación para casa a partir de la declaración de uso aprobado de la escuela y de las herramientas que ha aprobado. La familia decide qué decir.",
    "ai.ai_talk_guide.title": "Hablar sobre la IA en casa",
    "ai.ai_talk_guide.intro":
      "Temas de conversación construidos a partir de la declaración de uso aprobado de la escuela y de las herramientas que la escuela ha aprobado.",
    "ai.ai_talk_guide.button": "Sugerir qué decir",
    "ai.ai_talk_guide.say": "Pruebe a decir",
    "ai.ai_talk_guide.why": "Por qué",
    "ai.ai_talk_guide.dos": "Lo que ayuda",
    "ai.ai_talk_guide.donts": "Lo que conviene evitar",
    "ai.ai_talk_guide.checkHomework": "Al revisar la tarea",
    "ai.ai_talk_guide.note":
      "Borrador de IA a partir de la declaración de la escuela. No es la política de la escuela ni el consejo de un maestro.",

    "feature.thread_summary": "Resúmenes de mensajes",
    "ai.thread_summary.about":
      "Resume los mensajes recientes con la escuela: qué se acordó, qué hay que hacer y qué sigue abierto. No se envía ni se guarda nada.",
    "ai.thread_summary.title": "Sus mensajes recientes",
    "ai.thread_summary.button": "Resumir mis mensajes",
    "ai.thread_summary.summary": "De qué trataban",
    "ai.thread_summary.agreed": "Acordado",
    "ai.thread_summary.toDo": "Por hacer",
    "ai.thread_summary.openQuestions": "Sin responder",
    "ai.thread_summary.note":
      "Escrito por IA a partir de sus propios mensajes, sin nombres. Compruébelo con los mensajes de abajo antes de actuar.",
  } as Record<keyof typeof en, string>,
  zh: {
    "feature.feedback_translation": "反馈翻译",
    "ai.feedback_translation.about":
      "把老师已批准的反馈翻译成家庭使用的语言。原文保留在译文旁边，不保存任何内容。",
    "ai.feedback_translation.button": "翻译这条反馈",
    "ai.feedback_translation.note": "这是老师原话的机器翻译。上面的反馈才是老师写的原文。",
    "ai.feedback_translation.unavailable": "这条反馈没有您所用语言的机器翻译。上面的内容是老师的原话。",

    "feature.form_translation": "表单翻译",
    "ai.form_translation.about": "把表单的标题、说明和问题翻译成家庭使用的语言。家庭签署的仍是原始表单。",
    "ai.form_translation.title": "用您的语言阅读这份表单",
    "ai.form_translation.intro":
      "标题、说明和问题的机器翻译。您的签名签在原始表单上，签署前请阅读原文。",
    "ai.form_translation.button": "翻译这份表单",
    "ai.form_translation.note": "机器翻译。您签署的是原始表单。",
    "ai.form_translation.fields": "表单上的问题",
    "ai.form_translation.unavailable": "这份表单没有您所用语言的机器翻译。",

    "feature.home_activities": "居家学习建议",
    "ai.home_activities.about": "根据孩子目前的作业和反馈，提出三项简短的活动建议。由家庭决定在家做什么。",
    "ai.home_activities.title": "在家可以做什么",
    "ai.home_activities.intro": "三项与待交作业和老师反馈相关的简短活动。由 AI 根据您在本页已经能看到的内容写成。",
    "ai.home_activities.button": "提出活动建议",
    "ai.home_activities.minutes": "{count} 分钟",
    "ai.home_activities.whatToDo": "做什么",
    "ai.home_activities.whatToSay": "怎么说",
    "ai.home_activities.why": "为什么有帮助",
    "ai.home_activities.note": "这是 AI 草稿，不是老师的要求。在家做什么由您决定。",

    "feature.parent_reply_help": "写回信的帮助",
    "ai.parent_reply_help.about": "把家长的简短想法整理成清楚的回复，使用老师或管理者阅读的语言。由家长阅读后发送。",
    "ai.parent_reply_help.title": "帮我写这封信",
    "ai.parent_reply_help.intro": "用您自己的话写下想说的内容。回复会用收件人阅读的语言写成。",
    "ai.parent_reply_help.to": "这封回复写给谁",
    "ai.parent_reply_help.notes": "您的笔记",
    "ai.parent_reply_help.notesHint": "回复里可以说的一切。回复将用{language}写成。",
    "ai.parent_reply_help.button": "起草回复",
    "ai.parent_reply_help.subject": "主题",
    "ai.parent_reply_help.body": "正文",
    "ai.parent_reply_help.changes": "改了什么、需要核对什么",
    "ai.parent_reply_help.use": "使用这封回复",
    "ai.parent_reply_help.used": "回复已填入消息框。发送前请先阅读。",
    "ai.parent_reply_help.note": "这是用{language}写成的 AI 草稿。请先阅读、修改，再发送。这里不会发送任何内容。",

    "feature.term_progress": "本学期进展",
    "ai.term_progress.about": "根据家庭已经能看到的内容，用通俗语言说明本学期至今的情况。它不是教师的报告。",
    "ai.term_progress.title": "本学期至今",
    "ai.term_progress.intro": "出勤、作业、反馈主要讲了什么，以及可以向老师问什么。",
    "ai.term_progress.button": "说明本学期情况",
    "ai.term_progress.attendance": "出勤",
    "ai.term_progress.work": "作业",
    "ai.term_progress.feedback": "反馈主要讲了什么",
    "ai.term_progress.tutor": "学习伙伴",
    "ai.term_progress.whatToAsk": "可以向老师问什么",
    "ai.term_progress.note": "由 AI 根据学校记录写成。它不是教师的报告，也不做任何决定。",

    "feature.ai_talk_guide": "谈谈 AI",
    "ai.ai_talk_guide.about": "根据学校的批准使用声明和已批准的工具，为家庭起草聊天话题。由家庭决定说什么。",
    "ai.ai_talk_guide.title": "在家谈谈 AI",
    "ai.ai_talk_guide.intro": "根据学校的批准使用声明和学校已批准的工具整理的聊天话题。",
    "ai.ai_talk_guide.button": "建议聊些什么",
    "ai.ai_talk_guide.say": "可以这样说",
    "ai.ai_talk_guide.why": "为什么",
    "ai.ai_talk_guide.dos": "有帮助的做法",
    "ai.ai_talk_guide.donts": "要避免的做法",
    "ai.ai_talk_guide.checkHomework": "检查作业时",
    "ai.ai_talk_guide.note": "这是根据学校声明写成的 AI 草稿，不是学校的政策，也不是老师的建议。",

    "feature.thread_summary": "消息摘要",
    "ai.thread_summary.about": "总结最近与学校的消息：达成了什么、要做什么、还有什么没有回复。不发送也不保存任何内容。",
    "ai.thread_summary.title": "您最近的消息",
    "ai.thread_summary.button": "总结我的消息",
    "ai.thread_summary.summary": "这些消息讲了什么",
    "ai.thread_summary.agreed": "已达成",
    "ai.thread_summary.toDo": "待办",
    "ai.thread_summary.openQuestions": "尚未回复",
    "ai.thread_summary.note": "由 AI 根据您自己的消息写成，已去除姓名。采取行动前请对照下面的消息核实。",
  } as Record<keyof typeof en, string>,
};
