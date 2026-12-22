/**
 * Interface words for the AI features of this area. English is the source of
 * truth; the other two dictionaries must define every key.
 *
 * Every feature in this area needs at least `feature.<tool_name>` (a short
 * label for the audit log and the AI features page) and `ai.<tool_name>.about`
 * (one sentence: what it does and who decides).
 */
const en = {
  "feature.self_explain": "Self-explanation checks",
  "ai.self_explain.about":
    "Asks the student to explain how they solved a problem, and asks about one step they left out. It gives no score.",
  "feature.rephrase": "Simpler wording",
  "ai.rephrase.about": "Restates the study partner's last message in simpler words, without adding anything.",
  "feature.word_help": "Word help",
  "ai.word_help.about": "Explains one word from the task, in the topic, with an example. It does not hint at the answer.",
  "feature.session_reflection": "Session reflections",
  "ai.session_reflection.about":
    "Asks one follow-up question about what the student says they learned. The teacher reads both.",
  "feature.lesson_translate": "Lessons in my language",
  "ai.lesson_translate.about": "Translates one AI literacy lesson. The check is still marked against the original lesson.",
  "feature.stuck_starter": "Stuck starters",
  "ai.stuck_starter.about":
    "Asks one guiding question on an assignment the teacher has opened to coaching. It never states the answer.",

  "coach.note": "The study partner is software. It asks questions; it does not give answers.",
  "coach.selfExplain": "Explain how I solved it",
  "coach.selfExplainLabel": "How did you solve it? Write it in your own words.",
  "coach.rephrase": "Say it another way",
  "coach.wordHelp": "What does this word mean?",
  "coach.wordHelpLabel": "Type one word from the task.",
  "coach.ask": "Ask the study partner",
  "coach.cancel": "Cancel",
  "coach.reflectionTitle": "One thing I learned today",
  "coach.reflectionLabel": "Write one sentence. You can also end the session without writing.",
  "coach.reflectionSend": "Send and end",
  "coach.reflectionSkip": "End without writing",

  "starter.button": "Help me start",
  "starter.label": "What have you tried so far? (optional)",
  "starter.ask": "Ask",
  "starter.close": "Close",
  "starter.note":
    "The study partner will ask you a question to help you start. It does not give answers. What you type here is not saved, unless the study partner is worried about your safety and tells the safeguarding lead.",
  "starter.left": "You can ask {count} more times on this question.",
  "starter.teacher.label": "Stuck starters",
  "starter.teacher.hint": "Lets students ask for one guiding question on each question. It never gives an answer.",
  "starter.teacher.off": "Off",
  "starter.teacher.question": "Guiding question",
  "starter.teacher.hintLevel": "Question and hint",
  "starter.teacher.saved": "Saved.",

  "lessonTranslate.button": "Read this lesson in my language",
  "lessonTranslate.unavailable": "The offline provider cannot translate this lesson, so it is shown in English.",
  "lessonTranslate.original": "Show the original English",
  "lessonTranslate.note": "Machine translation. The quick check is the same as in the original lesson.",
} as const;

export const student = {
  en,
  es: {
    "feature.self_explain": "Comprobación de la explicación",
    "ai.self_explain.about":
      "Pide al estudiante que explique cómo resolvió un problema y pregunta por un paso que dejó fuera. No da ninguna puntuación.",
    "feature.rephrase": "Palabras más sencillas",
    "ai.rephrase.about": "Repite el último mensaje del compañero de estudio con palabras más sencillas, sin añadir nada.",
    "feature.word_help": "Ayuda con palabras",
    "ai.word_help.about": "Explica una palabra de la tarea, dentro del tema, con un ejemplo. No da pistas sobre la respuesta.",
    "feature.session_reflection": "Reflexiones de la sesión",
    "ai.session_reflection.about":
      "Hace una pregunta de seguimiento sobre lo que el estudiante dice que aprendió. El maestro lee ambas cosas.",
    "feature.lesson_translate": "Lecciones en mi idioma",
    "ai.lesson_translate.about": "Traduce una lección de alfabetización en IA. La comprobación se califica con la lección original.",
    "feature.stuck_starter": "Ayuda para empezar",
    "ai.stuck_starter.about":
      "Hace una pregunta orientadora sobre una tarea que el maestro abrió a la ayuda. Nunca da la respuesta.",

    "coach.note": "El compañero de estudio es un programa. Hace preguntas; no da respuestas.",
    "coach.selfExplain": "Explicar cómo lo resolví",
    "coach.selfExplainLabel": "¿Cómo lo resolviste? Escríbelo con tus propias palabras.",
    "coach.rephrase": "Dilo de otra manera",
    "coach.wordHelp": "¿Qué significa esta palabra?",
    "coach.wordHelpLabel": "Escribe una palabra de la tarea.",
    "coach.ask": "Preguntar al compañero de estudio",
    "coach.cancel": "Cancelar",
    "coach.reflectionTitle": "Una cosa que aprendí hoy",
    "coach.reflectionLabel": "Escribe una frase. También puedes terminar la sesión sin escribir.",
    "coach.reflectionSend": "Enviar y terminar",
    "coach.reflectionSkip": "Terminar sin escribir",

    "starter.button": "Ayúdame a empezar",
    "starter.label": "¿Qué has intentado hasta ahora? (opcional)",
    "starter.ask": "Preguntar",
    "starter.close": "Cerrar",
    "starter.note":
      "El compañero de estudio te hará una pregunta para ayudarte a empezar. No da respuestas. Lo que escribas aquí no se guarda, salvo que el compañero de estudio se preocupe por tu seguridad y avise al responsable de protección.",
    "starter.left": "Puedes preguntar {count} veces más sobre esta pregunta.",
    "starter.teacher.label": "Ayuda para empezar",
    "starter.teacher.hint": "Permite que los estudiantes pidan una pregunta orientadora en cada pregunta. Nunca da la respuesta.",
    "starter.teacher.off": "Desactivada",
    "starter.teacher.question": "Pregunta orientadora",
    "starter.teacher.hintLevel": "Pregunta y pista",
    "starter.teacher.saved": "Guardado.",

    "lessonTranslate.button": "Leer esta lección en mi idioma",
    "lessonTranslate.unavailable": "El proveedor sin conexión no puede traducir esta lección, así que se muestra en inglés.",
    "lessonTranslate.original": "Mostrar el original en inglés",
    "lessonTranslate.note": "Traducción automática. La comprobación rápida es la misma que en la lección original.",
  } as Record<keyof typeof en, string>,
  zh: {
    "feature.self_explain": "讲解检查",
    "ai.self_explain.about": "请学生讲解自己是怎么解出来的，并追问一个漏掉的步骤。不打分。",
    "feature.rephrase": "换一种说法",
    "ai.rephrase.about": "用更简单的话重述学习伙伴的上一条消息，不添加任何内容。",
    "feature.word_help": "词语帮助",
    "ai.word_help.about": "结合主题解释任务中的一个词，并举一个例子。不会提示答案。",
    "feature.session_reflection": "会话反思",
    "ai.session_reflection.about": "针对学生说的收获再问一个跟进问题。教师能看到这两部分。",
    "feature.lesson_translate": "用我的语言看课程",
    "ai.lesson_translate.about": "翻译一节 AI 素养课程。检测仍按原课程判定。",
    "feature.stuck_starter": "起步帮助",
    "ai.stuck_starter.about": "针对教师已开启辅导的作业，提出一个引导性问题。绝不会说出答案。",

    "coach.note": "学习伙伴是程序。它只提问，不给答案。",
    "coach.selfExplain": "讲讲我是怎么解出来的",
    "coach.selfExplainLabel": "你是怎么解出来的？用自己的话写一写。",
    "coach.rephrase": "换一种说法",
    "coach.wordHelp": "这个词是什么意思？",
    "coach.wordHelpLabel": "输入任务中的一个词。",
    "coach.ask": "问学习伙伴",
    "coach.cancel": "取消",
    "coach.reflectionTitle": "今天学到的一样东西",
    "coach.reflectionLabel": "写一句话。也可以不写，直接结束。",
    "coach.reflectionSend": "发送并结束",
    "coach.reflectionSkip": "不写，直接结束",

    "starter.button": "帮我开始",
    "starter.label": "到目前为止你尝试了什么？（可不填）",
    "starter.ask": "提问",
    "starter.close": "关闭",
    "starter.note": "学习伙伴会问一个问题来帮你开始。它不给答案。你在这里输入的内容不会保存，除非学习伙伴担心你的安全并告知安全负责人。",
    "starter.left": "这道题你还可以再问 {count} 次。",
    "starter.teacher.label": "起步帮助",
    "starter.teacher.hint": "让学生在每道题上请求一个引导性问题。绝不会给出答案。",
    "starter.teacher.off": "关闭",
    "starter.teacher.question": "引导性问题",
    "starter.teacher.hintLevel": "问题和提示",
    "starter.teacher.saved": "已保存。",

    "lessonTranslate.button": "用我的语言读这节课",
    "lessonTranslate.unavailable": "离线提供方无法翻译这节课，因此显示英文原文。",
    "lessonTranslate.original": "显示英文原文",
    "lessonTranslate.note": "机器翻译。课后小检测与原课程相同。",
  } as Record<keyof typeof en, string>,
};
