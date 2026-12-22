/**
 * Interface words for the AI features of this area. English is the source of
 * truth; the other two dictionaries must define every key.
 *
 * Every feature in this area needs at least `feature.<tool_name>` (a short
 * label for the audit log and the AI features page) and `ai.<tool_name>.about`
 * (one sentence: what it does and who decides).
 */
const en = {
  "feature.ew_briefing": "Early-warning briefings",
  "ai.ew_briefing.about":
    "Drafts a briefing for the weekly team meeting from the early-warning counts. The team decides what to do; no student is named and no cause is given.",
  "ai.ew_briefing.title": "Early-warning briefing",
  "ai.ew_briefing.intro": "A short briefing for the weekly team meeting, from the school's counts.",
  "ai.ew_briefing.button": "Draft briefing",
  "ai.ew_briefing.note": "An AI draft for the team meeting. Only the leader sees it until someone takes it to the meeting.",
  "ai.ew_briefing.picture": "The picture",
  "ai.ew_briefing.changes": "What to compare with last week",
  "ai.ew_briefing.gaps": "Gaps in the record",
  "ai.ew_briefing.questions": "Questions for the team",

  "feature.equity_questions": "Equity review questions",
  "ai.equity_questions.about":
    "Drafts the questions a team should ask about differences between program groups, from counts and rates. Nothing in the draft states a cause or judges a group; the team decides what to check and what to do.",
  "ai.equity_questions.title": "Equity review questions",
  "ai.equity_questions.intro": "The questions a team should ask about differences between program groups.",
  "ai.equity_questions.button": "Draft questions",
  "ai.equity_questions.note": "An AI draft from counts only. It states numbers with the group they belong to, and nothing more.",
  "ai.equity_questions.observations": "What the counts show",
  "ai.equity_questions.questions": "Questions to ask",
  "ai.equity_questions.whatToCheck": "What to check first",
  "ai.equity_questions.caution": "Before you act",

  "feature.ai_use_report": "AI use reports",
  "ai.ai_use_report.about":
    "Drafts a one-page report for the board on how the school's AI tools were used, what the audit log shows and what to review. A person checks every figure before it is published.",
  "ai.ai_use_report.title": "AI use report",
  "ai.ai_use_report.intro": "A one-page report for the board: use, the audit log, alerts, the policy and the tool inventory.",
  "ai.ai_use_report.button": "Draft report",
  "ai.ai_use_report.note": "An AI draft for the board. Check every figure before it is published.",
  "ai.ai_use_report.whatToReview": "What to review",

  "feature.staff_briefing": "Staff briefings",
  "ai.staff_briefing.about":
    "Drafts a five-minute briefing for staff on one AI topic, from the school's policy and usage counts. The leader decides what is said.",
  "ai.staff_briefing.title": "Staff briefing",
  "ai.staff_briefing.intro": "A five-minute briefing for staff on one topic.",
  "ai.staff_briefing.button": "Draft briefing",
  "ai.staff_briefing.note": "An AI draft for the leader to give. Nothing is sent to staff.",
  "ai.staff_briefing.talkingPoints": "Talking points",
  "ai.staff_briefing.do": "Do",
  "ai.staff_briefing.dont": "Do not",
  "ai.staff_briefing.question": "Question for the room",
  "ai.staff_briefing.minutes": "About {minutes} minutes",
  "ai.staff_briefing.topic": "Topic",
  "ai.staff_briefing.topic.guardrails": "How the study partner's guardrails work",
  "ai.staff_briefing.topic.statements": "AI-use statements",
  "ai.staff_briefing.topic.reviewing": "Reviewing AI drafts",
  "ai.staff_briefing.topic.families": "Talking with families about AI",
  "ai.staff_briefing.topic.audit": "What the audit log shows",

  "feature.safety_patterns": "Safety patterns",
  "ai.safety_patterns.about":
    "Describes patterns in 30 days of safety alerts from counts only, with no excerpt and no name. The safeguarding team decides what to check.",
  "ai.safety_patterns.title": "Safety patterns",
  "ai.safety_patterns.intro":
    "Patterns in the safety alerts of the last 30 days, from counts only. No excerpt and no student name is sent.",
  "ai.safety_patterns.button": "Draft patterns",
  "ai.safety_patterns.note": "An AI draft for the safeguarding team. It cannot say what a student wrote.",
  "ai.safety_patterns.patterns": "Patterns",
  "ai.safety_patterns.questions": "Questions for the team",
  "ai.safety_patterns.whatToCheck": "What to check",
  "ai.safety_patterns.caution": "Before you act",

  "feature.attendance_outreach": "Attendance outreach plans",
  "ai.attendance_outreach.about":
    "Drafts an outreach plan and a first message in the family's language for a student flagged for attendance. Nothing is sent: a person decides who contacts the family and what is sent.",
  "ai.attendance_outreach.title": "Attendance outreach plan",
  "ai.attendance_outreach.intro":
    "Who contacts the family, when and what to ask, with a first message in the family's language.",
  "ai.attendance_outreach.button": "Draft outreach plan",
  "ai.attendance_outreach.note": "An AI draft. Nothing is sent until a person sends it.",
  "ai.attendance_outreach.steps": "The plan",
  "ai.attendance_outreach.message": "First message",
  "ai.attendance_outreach.subject": "Subject",
  "ai.attendance_outreach.caution": "Before you send",
  "ai.attendance_outreach.noContact":
    "No family contact is on file for this student, so the message has no name in its greeting. Check who the school should write to before you send it.",

  "feature.intervention_review": "Support plan reviews",
  "ai.intervention_review.about":
    "Compares a support plan's goal with the record before and after it started. It never changes the plan and never records a decision; an educator does that.",
  "ai.intervention_review.title": "Support plan review",
  "ai.intervention_review.intro":
    "Compares the record in the 30 days before the plan with the record since it started.",
  "ai.intervention_review.button": "Draft review",
  "ai.intervention_review.note": "An AI draft for the leader. It changes nothing and records no decision.",
  "ai.intervention_review.status": "Status",
  "ai.intervention_review.status.met": "Goal met",
  "ai.intervention_review.status.not_yet": "Not yet met",
  "ai.intervention_review.status.unclear": "Unclear",
  "ai.intervention_review.days": "{days} days since the plan started",
  "ai.intervention_review.changed": "What changed",
  "ai.intervention_review.draftNote": "How this draft read the record",
  "ai.intervention_review.questions": "Questions for the team",
  "ai.intervention_review.caution": "Before you decide",

  "feature.tool_family_summary": "Family wording for a tool",
  "ai.tool_family_summary.about":
    "Rewrites a tool's purpose and the data it receives in plain words for the family's list. It adds no fact the leader did not write, and nothing is saved until the leader saves the form.",
  "ai.tool_family_summary.title": "Family wording",
  "ai.tool_family_summary.intro": "The purpose and the data of this tool, in plain words for families.",
  "ai.tool_family_summary.button": "Draft family wording",
  "ai.tool_family_summary.note": "An AI draft. It fills the form only when you choose to use it.",
  "ai.tool_family_summary.purpose": "Purpose, for families",
  "ai.tool_family_summary.dataShared": "What it receives, for families",
  "ai.tool_family_summary.noData": "Nothing is written for this line yet.",
  "ai.tool_family_summary.draftNote": "Note",
  "ai.tool_family_summary.use": "Use this",
  "ai.tool_family_summary.needFields": "Write the tool's name and what it is for first.",

  "feature.policy_statement": "Plain-language policy statements",
  "ai.policy_statement.about":
    "Rewrites the approved-use statement in plain language and lists what a family would still not know from it. The leader decides what the school publishes.",
  "ai.policy_statement.title": "Plain-language statement",
  "ai.policy_statement.intro":
    "The approved-use statement in plain words, with what a family would still not know from it.",
  "ai.policy_statement.button": "Draft plain-language statement",
  "ai.policy_statement.note": "An AI draft. Nothing is saved until you save the policy.",
  "ai.policy_statement.changes": "What changed",
  "ai.policy_statement.gaps": "What a family would still not know",
  "ai.policy_statement.use": "Use this",
  "ai.policy_statement.needStatement": "Write an approved-use statement first.",

  "ai.briefings.tool": "What to draft",
} as const;

export const leader = {
  en,
  es: {
    "feature.ew_briefing": "Informes de alerta temprana",
    "ai.ew_briefing.about":
      "Redacta un informe para la reunión semanal del equipo a partir de los recuentos de alerta temprana. El equipo decide qué hacer; no se nombra a ningún estudiante ni se da una causa.",
    "ai.ew_briefing.title": "Informe de alerta temprana",
    "ai.ew_briefing.intro": "Un informe breve para la reunión semanal del equipo, a partir de los recuentos de la escuela.",
    "ai.ew_briefing.button": "Redactar informe",
    "ai.ew_briefing.note": "Borrador de IA para la reunión de equipo. Solo lo ve la dirección hasta que alguien lo lleva a la reunión.",
    "ai.ew_briefing.picture": "El panorama",
    "ai.ew_briefing.changes": "Qué comparar con la semana pasada",
    "ai.ew_briefing.gaps": "Vacíos en el registro",
    "ai.ew_briefing.questions": "Preguntas para el equipo",

    "feature.equity_questions": "Preguntas de revisión de equidad",
    "ai.equity_questions.about":
      "Redacta las preguntas que un equipo debería hacerse sobre las diferencias entre grupos de programas, a partir de recuentos y tasas. El borrador no afirma ninguna causa ni juzga a ningún grupo; el equipo decide qué comprobar y qué hacer.",
    "ai.equity_questions.title": "Preguntas de revisión de equidad",
    "ai.equity_questions.intro": "Las preguntas que un equipo debería hacerse sobre las diferencias entre grupos de programas.",
    "ai.equity_questions.button": "Redactar preguntas",
    "ai.equity_questions.note": "Borrador de IA hecho solo con recuentos. Indica cifras con el grupo al que pertenecen, y nada más.",
    "ai.equity_questions.observations": "Lo que muestran los recuentos",
    "ai.equity_questions.questions": "Preguntas que hacer",
    "ai.equity_questions.whatToCheck": "Qué comprobar primero",
    "ai.equity_questions.caution": "Antes de actuar",

    "feature.ai_use_report": "Informes de uso de IA",
    "ai.ai_use_report.about":
      "Redacta un informe de una página para la junta sobre cómo se usaron las herramientas de IA de la escuela, qué muestra el registro de auditoría y qué revisar. Una persona comprueba cada cifra antes de publicarlo.",
    "ai.ai_use_report.title": "Informe de uso de IA",
    "ai.ai_use_report.intro": "Un informe de una página para la junta: uso, registro de auditoría, alertas, política e inventario de herramientas.",
    "ai.ai_use_report.button": "Redactar informe",
    "ai.ai_use_report.note": "Borrador de IA para la junta. Compruebe cada cifra antes de publicarlo.",
    "ai.ai_use_report.whatToReview": "Qué revisar",

    "feature.staff_briefing": "Informes para el personal",
    "ai.staff_briefing.about":
      "Redacta un informe de cinco minutos para el personal sobre un tema de IA, a partir de la política de la escuela y sus recuentos de uso. La dirección decide qué se dice.",
    "ai.staff_briefing.title": "Informe para el personal",
    "ai.staff_briefing.intro": "Un informe de cinco minutos para el personal sobre un tema.",
    "ai.staff_briefing.button": "Redactar informe",
    "ai.staff_briefing.note": "Borrador de IA para que lo dé la dirección. No se envía nada al personal.",
    "ai.staff_briefing.talkingPoints": "Puntos a tratar",
    "ai.staff_briefing.do": "Sí conviene",
    "ai.staff_briefing.dont": "No conviene",
    "ai.staff_briefing.question": "Pregunta para el grupo",
    "ai.staff_briefing.minutes": "Unos {minutes} minutos",
    "ai.staff_briefing.topic": "Tema",
    "ai.staff_briefing.topic.guardrails": "Cómo funcionan los límites del compañero de estudio",
    "ai.staff_briefing.topic.statements": "Declaraciones de uso de IA",
    "ai.staff_briefing.topic.reviewing": "Revisar borradores de IA",
    "ai.staff_briefing.topic.families": "Hablar con las familias sobre la IA",
    "ai.staff_briefing.topic.audit": "Qué muestra el registro de auditoría",

    "feature.safety_patterns": "Patrones de seguridad",
    "ai.safety_patterns.about":
      "Describe patrones en 30 días de alertas de seguridad usando solo recuentos, sin extractos ni nombres. El equipo de protección decide qué comprobar.",
    "ai.safety_patterns.title": "Patrones de seguridad",
    "ai.safety_patterns.intro":
      "Patrones en las alertas de seguridad de los últimos 30 días, solo con recuentos. No se envía ningún extracto ni el nombre de ningún estudiante.",
    "ai.safety_patterns.button": "Redactar patrones",
    "ai.safety_patterns.note": "Borrador de IA para el equipo de protección. No puede decir qué escribió un estudiante.",
    "ai.safety_patterns.patterns": "Patrones",
    "ai.safety_patterns.questions": "Preguntas para el equipo",
    "ai.safety_patterns.whatToCheck": "Qué comprobar",
    "ai.safety_patterns.caution": "Antes de actuar",

    "feature.attendance_outreach": "Planes de contacto por asistencia",
    "ai.attendance_outreach.about":
      "Redacta un plan de contacto y un primer mensaje en el idioma de la familia para un estudiante señalado por su asistencia. No se envía nada: una persona decide quién contacta a la familia y qué se envía.",
    "ai.attendance_outreach.title": "Plan de contacto por asistencia",
    "ai.attendance_outreach.intro":
      "Quién contacta a la familia, cuándo y qué preguntar, con un primer mensaje en el idioma de la familia.",
    "ai.attendance_outreach.button": "Redactar plan de contacto",
    "ai.attendance_outreach.note": "Borrador de IA. No se envía nada hasta que una persona lo envía.",
    "ai.attendance_outreach.steps": "El plan",
    "ai.attendance_outreach.message": "Primer mensaje",
    "ai.attendance_outreach.subject": "Asunto",
    "ai.attendance_outreach.caution": "Antes de enviar",
    "ai.attendance_outreach.noContact":
      "No hay ningún contacto familiar registrado para este estudiante, así que el mensaje no lleva nombre en el saludo. Compruebe a quién debe escribir la escuela antes de enviarlo.",

    "feature.intervention_review": "Revisiones de planes de apoyo",
    "ai.intervention_review.about":
      "Compara la meta de un plan de apoyo con el registro anterior y posterior a su inicio. Nunca cambia el plan ni registra una decisión; eso lo hace un educador.",
    "ai.intervention_review.title": "Revisión del plan de apoyo",
    "ai.intervention_review.intro":
      "Compara el registro de los 30 días anteriores al plan con el registro desde que empezó.",
    "ai.intervention_review.button": "Redactar revisión",
    "ai.intervention_review.note": "Borrador de IA para la dirección. No cambia nada ni registra una decisión.",
    "ai.intervention_review.status": "Estado",
    "ai.intervention_review.status.met": "Meta alcanzada",
    "ai.intervention_review.status.not_yet": "Aún no alcanzada",
    "ai.intervention_review.status.unclear": "Sin aclarar",
    "ai.intervention_review.days": "{days} días desde que empezó el plan",
    "ai.intervention_review.changed": "Qué cambió",
    "ai.intervention_review.draftNote": "Cómo leyó el registro este borrador",
    "ai.intervention_review.questions": "Preguntas para el equipo",
    "ai.intervention_review.caution": "Antes de decidir",

    "feature.tool_family_summary": "Texto para familias sobre una herramienta",
    "ai.tool_family_summary.about":
      "Reescribe con palabras sencillas el propósito de una herramienta y los datos que recibe, para la lista que ven las familias. No añade ningún dato que la dirección no haya escrito, y no se guarda nada hasta que la dirección guarda el formulario.",
    "ai.tool_family_summary.title": "Texto para familias",
    "ai.tool_family_summary.intro": "El propósito y los datos de esta herramienta, con palabras sencillas para las familias.",
    "ai.tool_family_summary.button": "Redactar texto para familias",
    "ai.tool_family_summary.note": "Borrador de IA. Solo rellena el formulario si usted decide usarlo.",
    "ai.tool_family_summary.purpose": "Propósito, para las familias",
    "ai.tool_family_summary.dataShared": "Qué recibe, para las familias",
    "ai.tool_family_summary.noData": "Todavía no hay nada escrito en esta línea.",
    "ai.tool_family_summary.draftNote": "Nota",
    "ai.tool_family_summary.use": "Usar esto",
    "ai.tool_family_summary.needFields": "Escriba primero el nombre de la herramienta y para qué sirve.",

    "feature.policy_statement": "Declaraciones de política en lenguaje sencillo",
    "ai.policy_statement.about":
      "Reescribe la declaración de uso aprobado en lenguaje sencillo y enumera lo que una familia seguiría sin saber por ella. La dirección decide qué publica la escuela.",
    "ai.policy_statement.title": "Declaración en lenguaje sencillo",
    "ai.policy_statement.intro":
      "La declaración de uso aprobado con palabras sencillas, con lo que una familia seguiría sin saber por ella.",
    "ai.policy_statement.button": "Redactar declaración sencilla",
    "ai.policy_statement.note": "Borrador de IA. No se guarda nada hasta que usted guarda la política.",
    "ai.policy_statement.changes": "Qué cambió",
    "ai.policy_statement.gaps": "Qué seguiría sin saber una familia",
    "ai.policy_statement.use": "Usar esto",
    "ai.policy_statement.needStatement": "Escriba primero una declaración de uso aprobado.",

    "ai.briefings.tool": "Qué redactar",
  } as Record<keyof typeof en, string>,
  zh: {
    "feature.ew_briefing": "早期预警简报",
    "ai.ew_briefing.about":
      "根据早期预警的统计数字，为每周的团队会议起草一份简报。由团队决定怎么做；不点名任何学生，也不给出原因。",
    "ai.ew_briefing.title": "早期预警简报",
    "ai.ew_briefing.intro": "根据学校的统计数字，为每周团队会议准备的一份简短简报。",
    "ai.ew_briefing.button": "起草简报",
    "ai.ew_briefing.note": "供团队会议使用的 AI 草稿。在有人把它带到会议之前，只有校领导能看到。",
    "ai.ew_briefing.picture": "整体情况",
    "ai.ew_briefing.changes": "与上周相比要看什么",
    "ai.ew_briefing.gaps": "记录中的缺口",
    "ai.ew_briefing.questions": "给团队的问题",

    "feature.equity_questions": "公平性审视问题",
    "ai.equity_questions.about":
      "根据人数和比率，起草团队应当就各项目群体之间的差异提出的问题。草稿不说明原因，也不评价任何群体；由团队决定要核查什么、做什么。",
    "ai.equity_questions.title": "公平性审视问题",
    "ai.equity_questions.intro": "团队应当就各项目群体之间的差异提出的问题。",
    "ai.equity_questions.button": "起草问题",
    "ai.equity_questions.note": "仅依据统计数字的 AI 草稿。它只陈述数字及其所属的群体，仅此而已。",
    "ai.equity_questions.observations": "统计数字显示了什么",
    "ai.equity_questions.questions": "要提的问题",
    "ai.equity_questions.whatToCheck": "先核查什么",
    "ai.equity_questions.caution": "采取行动之前",

    "feature.ai_use_report": "AI 使用报告",
    "ai.ai_use_report.about":
      "为董事会起草一页报告，说明学校的 AI 工具如何使用、审计日志显示了什么，以及需要复核什么。发布前由人核对每一个数字。",
    "ai.ai_use_report.title": "AI 使用报告",
    "ai.ai_use_report.intro": "给董事会的一页报告：使用情况、审计日志、警报、政策和工具清单。",
    "ai.ai_use_report.button": "起草报告",
    "ai.ai_use_report.note": "给董事会的 AI 草稿。发布前请核对每一个数字。",
    "ai.ai_use_report.whatToReview": "需要复核什么",

    "feature.staff_briefing": "教职工简报",
    "ai.staff_briefing.about":
      "根据学校的政策和使用统计，为教职工起草一份关于某个 AI 主题的五分钟简报。由校领导决定讲什么。",
    "ai.staff_briefing.title": "教职工简报",
    "ai.staff_briefing.intro": "就一个主题为教职工准备的五分钟简报。",
    "ai.staff_briefing.button": "起草简报",
    "ai.staff_briefing.note": "供校领导宣读的 AI 草稿。不会发送给教职工。",
    "ai.staff_briefing.talkingPoints": "谈话要点",
    "ai.staff_briefing.do": "应当做",
    "ai.staff_briefing.dont": "不应当做",
    "ai.staff_briefing.question": "向全场提的问题",
    "ai.staff_briefing.minutes": "约 {minutes} 分钟",
    "ai.staff_briefing.topic": "主题",
    "ai.staff_briefing.topic.guardrails": "学习伙伴的防护规则如何运作",
    "ai.staff_briefing.topic.statements": "AI 使用说明",
    "ai.staff_briefing.topic.reviewing": "审阅 AI 草稿",
    "ai.staff_briefing.topic.families": "与家庭谈 AI",
    "ai.staff_briefing.topic.audit": "审计日志显示了什么",

    "feature.safety_patterns": "安全模式",
    "ai.safety_patterns.about":
      "仅依据统计数字描述 30 天内安全警报中的模式，不含任何摘录和姓名。由安全保护团队决定要核查什么。",
    "ai.safety_patterns.title": "安全模式",
    "ai.safety_patterns.intro": "过去 30 天安全警报中的模式，仅依据统计数字。不会发送任何摘录或学生姓名。",
    "ai.safety_patterns.button": "起草模式",
    "ai.safety_patterns.note": "供安全保护团队使用的 AI 草稿。它无法说明学生写了什么。",
    "ai.safety_patterns.patterns": "模式",
    "ai.safety_patterns.questions": "给团队的问题",
    "ai.safety_patterns.whatToCheck": "要核查什么",
    "ai.safety_patterns.caution": "采取行动之前",

    "feature.attendance_outreach": "出勤联系计划",
    "ai.attendance_outreach.about":
      "为因出勤被标记的学生起草一份联系计划和一条用家庭语言写成的首条消息。不会发送任何内容：由人决定谁联系家庭、发送什么。",
    "ai.attendance_outreach.title": "出勤联系计划",
    "ai.attendance_outreach.intro": "谁联系家庭、何时联系、问些什么，并附一条用家庭语言写成的首条消息。",
    "ai.attendance_outreach.button": "起草联系计划",
    "ai.attendance_outreach.note": "AI 草稿。在有人发送之前不会发出任何内容。",
    "ai.attendance_outreach.steps": "计划",
    "ai.attendance_outreach.message": "首条消息",
    "ai.attendance_outreach.subject": "主题",
    "ai.attendance_outreach.caution": "发送之前",
    "ai.attendance_outreach.noContact": "这名学生没有登记的家庭联系人，因此消息的称呼中没有姓名。发送前请确认学校应当写给谁。",

    "feature.intervention_review": "支持计划复盘",
    "ai.intervention_review.about":
      "把支持计划的目标与计划开始前后的记录作比较。它从不修改计划，也不记录任何决定；这些由教育工作者来做。",
    "ai.intervention_review.title": "支持计划复盘",
    "ai.intervention_review.intro": "把计划开始前 30 天的记录与开始以来的记录作比较。",
    "ai.intervention_review.button": "起草复盘",
    "ai.intervention_review.note": "供校领导参考的 AI 草稿。它不改动任何内容，也不记录决定。",
    "ai.intervention_review.status": "状态",
    "ai.intervention_review.status.met": "目标已达成",
    "ai.intervention_review.status.not_yet": "尚未达成",
    "ai.intervention_review.status.unclear": "尚不明确",
    "ai.intervention_review.days": "计划开始已 {days} 天",
    "ai.intervention_review.changed": "发生了哪些变化",
    "ai.intervention_review.draftNote": "这份草稿如何解读记录",
    "ai.intervention_review.questions": "给团队的问题",
    "ai.intervention_review.caution": "作决定之前",

    "feature.tool_family_summary": "工具的家庭说明",
    "ai.tool_family_summary.about":
      "把工具的用途和它接收的数据改写成通俗的话，供家庭查看清单。它不添加校领导没有写过的任何事实；在校领导保存表单之前不会保存任何内容。",
    "ai.tool_family_summary.title": "家庭说明",
    "ai.tool_family_summary.intro": "用通俗的话说明这个工具的用途和数据。",
    "ai.tool_family_summary.button": "起草家庭说明",
    "ai.tool_family_summary.note": "AI 草稿。只有您选择使用时，它才会填入表单。",
    "ai.tool_family_summary.purpose": "用途（给家庭看）",
    "ai.tool_family_summary.dataShared": "它接收什么（给家庭看）",
    "ai.tool_family_summary.noData": "这一行还没有写任何内容。",
    "ai.tool_family_summary.draftNote": "说明",
    "ai.tool_family_summary.use": "使用这一版",
    "ai.tool_family_summary.needFields": "请先填写工具的名称和用途。",

    "feature.policy_statement": "通俗语言政策声明",
    "ai.policy_statement.about":
      "把核准使用声明改写成通俗语言，并列出家庭仅凭它仍无法知道的事。由校领导决定学校发布什么。",
    "ai.policy_statement.title": "通俗语言声明",
    "ai.policy_statement.intro": "用通俗的话改写核准使用声明，并列出家庭仅凭它仍无法知道的事。",
    "ai.policy_statement.button": "起草通俗声明",
    "ai.policy_statement.note": "AI 草稿。在您保存政策之前不会保存任何内容。",
    "ai.policy_statement.changes": "改了什么",
    "ai.policy_statement.gaps": "家庭仍无法知道什么",
    "ai.policy_statement.use": "使用这一版",
    "ai.policy_statement.needStatement": "请先写一份核准使用声明。",

    "ai.briefings.tool": "起草什么",
  } as Record<keyof typeof en, string>,
};
