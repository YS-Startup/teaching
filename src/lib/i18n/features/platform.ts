/**
 * Words shared by every AI feature, and the one-line descriptions of the
 * features that were already in the product. Each area of new features has a
 * file of its own beside this one; English is the source of truth and the
 * other two dictionaries must define every key.
 */
const en = {
  "ai.rate.question": "Was this draft useful?",
  "ai.rate.helpful": "Useful",
  "ai.rate.notHelpful": "Not useful",
  "ai.rate.thanks": "Thank you. Your rating was recorded.",
  "ai.copy": "Copy",
  "ai.copied": "Copied.",
  "ai.published": "Published to the class.",
  "ai.savedDraft": "Saved as a draft.",
  "ai.provider": "Written with {provider} · {model}",
  "ai.fallback": "The configured model did not answer. The offline provider wrote this draft.",

  "ai.directory.title": "AI features",
  "ai.directory.intro":
    "Every AI feature in BrightPath, what it does and who decides. A person reviews every draft before it is used.",
  "ai.directory.student": "For students",
  "ai.directory.teacher": "For teachers",
  "ai.directory.parent": "For parents and guardians",
  "ai.directory.leader": "For school leaders",

  "nav.materials": "Materials",
  "nav.briefings": "Briefings",
  "nav.aiFeatures": "AI features",
  "materials.title": "Materials",
  "materials.subtitle":
    "Draft exit tickets, rubrics, word lists, worked examples and more. You review and edit before anything reaches students.",
  "briefings.title": "Briefings",
  "briefings.subtitle":
    "One-click drafts for meetings: early warning, equity, AI use and staff briefings. Each is a draft for a person to check.",

  "feature.draft_rating": "Draft ratings",
  "teacher.problems": "Reference problems",

  "ai.tutor.about":
    "A study partner that hints inside a space the teacher sets up. It does not state an answer before the student has tried.",
  "ai.lesson_plan.about": "Drafts a lesson plan from a topic. The teacher edits it; nothing is published.",
  "ai.quiz.about": "Drafts a quiz with an answer key and a rubric. The teacher edits it and chooses whether to publish it.",
  "ai.feedback.about": "Drafts feedback on one student's work. Only the teacher's own text is released, and only when the teacher approves it.",
  "ai.improve_message.about": "Rewrites a message for clarity. The sender reads the result before sending.",
  "ai.translate.about": "Translates a message. The original is always kept and the translation is labelled as a machine translation.",
  "ai.explain.about": "Explains a school term or message in plain language, in the family's language. It is not a teacher's report.",
  "ai.announcement.about": "Drafts a school announcement. A leader edits it and publishes it.",
  "ai.session_summary.about": "Summarises one study-partner session for the teacher. The student and the family never see it.",
  "ai.assignment_report.about": "Finds the gaps in one assignment and suggests a reteach. No student is named in the draft.",
  "ai.feedback_check.about": "Flags wording in draft feedback that describes the student rather than the work. It never changes what is stored.",
  "ai.check_in.about": "Drafts a message to a family from the attendance and work record. The teacher reads it and sends it.",
  "ai.child_summary.about": "Explains the child's week in plain language, from what the family can already see. It is not a teacher's report.",
  "ai.differentiate.about": "Adapts a passage at three levels. Nothing is saved; the teacher copies what they want.",
  "ai.support_plan.about": "Drafts the goal and strategy of a support plan from the factors shown. An educator saves it, or writes their own.",
  "ai.session_recap.about": "Tells the student what they did in a session and one thing to try next. It states no answer.",
} as const;

export const platform = {
  en,
  es: {
    "ai.rate.question": "¿Le resultó útil este borrador?",
    "ai.rate.helpful": "Útil",
    "ai.rate.notHelpful": "No útil",
    "ai.rate.thanks": "Gracias. Su valoración quedó registrada.",
    "ai.copy": "Copiar",
    "ai.copied": "Copiado.",
    "ai.published": "Publicado para la clase.",
    "ai.savedDraft": "Guardado como borrador.",
    "ai.provider": "Redactado con {provider} · {model}",
    "ai.fallback": "El modelo configurado no respondió. El proveedor sin conexión redactó este borrador.",

    "ai.directory.title": "Funciones de IA",
    "ai.directory.intro":
      "Todas las funciones de IA de BrightPath, qué hacen y quién decide. Una persona revisa cada borrador antes de usarlo.",
    "ai.directory.student": "Para estudiantes",
    "ai.directory.teacher": "Para maestros",
    "ai.directory.parent": "Para padres y tutores",
    "ai.directory.leader": "Para líderes escolares",

    "nav.materials": "Materiales",
    "nav.briefings": "Informes",
    "nav.aiFeatures": "Funciones de IA",
    "materials.title": "Materiales",
    "materials.subtitle":
      "Borradores de tickets de salida, rúbricas, listas de palabras, ejemplos resueltos y más. Usted revisa y edita antes de que algo llegue a los estudiantes.",
    "briefings.title": "Informes",
    "briefings.subtitle":
      "Borradores en un clic para reuniones: alerta temprana, equidad, uso de IA e informes para el personal. Cada uno es un borrador que una persona debe revisar.",

    "feature.draft_rating": "Valoraciones de borradores",
    "teacher.problems": "Problemas de referencia",

    "ai.tutor.about":
      "Un compañero de estudio que da pistas dentro de un espacio que el maestro configura. No da la respuesta antes de que el estudiante lo intente.",
    "ai.lesson_plan.about": "Redacta un plan de clase a partir de un tema. El maestro lo edita; no se publica nada.",
    "ai.quiz.about": "Redacta un cuestionario con clave de respuestas y rúbrica. El maestro lo edita y decide si lo publica.",
    "ai.feedback.about": "Redacta comentarios sobre el trabajo de un estudiante. Solo se publica el texto del maestro, y solo cuando él lo aprueba.",
    "ai.improve_message.about": "Reescribe un mensaje para que sea más claro. El remitente lee el resultado antes de enviarlo.",
    "ai.translate.about": "Traduce un mensaje. Siempre se conserva el original y la traducción se etiqueta como traducción automática.",
    "ai.explain.about": "Explica un término o mensaje escolar con palabras sencillas, en el idioma de la familia. No es un informe del maestro.",
    "ai.announcement.about": "Redacta un anuncio escolar. Un líder lo edita y lo publica.",
    "ai.session_summary.about": "Resume una sesión del compañero de estudio para el maestro. El estudiante y la familia nunca lo ven.",
    "ai.assignment_report.about": "Detecta las lagunas de una tarea y sugiere cómo repasarlas. El borrador no nombra a ningún estudiante.",
    "ai.feedback_check.about": "Señala la redacción que describe al estudiante en lugar del trabajo. Nunca cambia lo que está guardado.",
    "ai.check_in.about": "Redacta un mensaje para una familia a partir de la asistencia y el trabajo. El maestro lo lee y lo envía.",
    "ai.child_summary.about": "Explica la semana del niño con palabras sencillas, a partir de lo que la familia ya puede ver. No es un informe del maestro.",
    "ai.differentiate.about": "Adapta un texto a tres niveles. No se guarda nada; el maestro copia lo que quiere.",
    "ai.support_plan.about": "Redacta la meta y la estrategia de un plan de apoyo a partir de los factores mostrados. Un educador lo guarda o escribe el suyo.",
    "ai.session_recap.about": "Dice al estudiante qué hizo en una sesión y una cosa para probar la próxima vez. No da ninguna respuesta.",
  } as Record<keyof typeof en, string>,
  zh: {
    "ai.rate.question": "这份草稿对您有帮助吗？",
    "ai.rate.helpful": "有帮助",
    "ai.rate.notHelpful": "没有帮助",
    "ai.rate.thanks": "谢谢。您的评价已记录。",
    "ai.copy": "复制",
    "ai.copied": "已复制。",
    "ai.published": "已发布给班级。",
    "ai.savedDraft": "已保存为草稿。",
    "ai.provider": "由 {provider} · {model} 生成",
    "ai.fallback": "已配置的模型没有响应。这份草稿由离线提供方生成。",

    "ai.directory.title": "AI 功能",
    "ai.directory.intro": "BrightPath 的全部 AI 功能：它做什么、由谁决定。每一份草稿在使用前都由人审核。",
    "ai.directory.student": "面向学生",
    "ai.directory.teacher": "面向教师",
    "ai.directory.parent": "面向家长和监护人",
    "ai.directory.leader": "面向学校管理者",

    "nav.materials": "教学材料",
    "nav.briefings": "简报",
    "nav.aiFeatures": "AI 功能",
    "materials.title": "教学材料",
    "materials.subtitle": "起草退出卡、评分标准、词汇表、带讲解的例题等。您先审核和修改，然后才交给学生。",
    "briefings.title": "简报",
    "briefings.subtitle": "一键生成会议草稿：预警、公平性、AI 使用情况和教师简报。每一份都是草稿，需要由人核实。",

    "feature.draft_rating": "草稿评价",
    "teacher.problems": "参考题目",

    "ai.tutor.about": "学习伙伴在教师设定的空间内给出提示。学生没有尝试之前，它不会说出答案。",
    "ai.lesson_plan.about": "根据主题起草一份教案。教师修改后使用；不会自动发布。",
    "ai.quiz.about": "起草一份带答案和评分标准的小测验。教师修改后决定是否发布。",
    "ai.feedback.about": "为一名学生的作业起草反馈。只有教师自己的文字会被发布，而且要由教师批准。",
    "ai.improve_message.about": "把消息改写得更清楚。发送前由发送人阅读。",
    "ai.translate.about": "翻译消息。原文始终保留，译文标注为机器翻译。",
    "ai.explain.about": "用通俗语言解释学校术语或消息，使用家庭的语言。它不是教师的报告。",
    "ai.announcement.about": "起草一份学校公告。由管理者修改并发布。",
    "ai.session_summary.about": "为教师总结一次学习伙伴会话。学生和家庭看不到。",
    "ai.assignment_report.about": "找出一份作业中的薄弱点并建议如何重教。草稿中不出现学生姓名。",
    "ai.feedback_check.about": "标出反馈草稿中描述学生而非作业的措辞。它不会更改已保存的内容。",
    "ai.check_in.about": "根据出勤和作业记录为家庭起草消息。由教师阅读后发送。",
    "ai.child_summary.about": "根据家庭已经能看到的内容，用通俗语言说明孩子这一周的情况。它不是教师的报告。",
    "ai.differentiate.about": "把一段文本改编为三个难度层次。不保存任何内容，教师自行复制所需部分。",
    "ai.support_plan.about": "根据所示因素起草支持计划的目标和策略。由教育工作者保存，或自行撰写。",
    "ai.session_recap.about": "告诉学生这次会话做了什么，以及下次可以尝试的一件事。不给出任何答案。",
  } as Record<keyof typeof en, string>,
};
