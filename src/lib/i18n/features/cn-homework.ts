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
  "feature.cn_homework_time": "Homework time estimates",
  "ai.cn_homework_time.about":
    "Estimates how long an assignment takes the grade and whether it fits the Double Reduction limit. The minutes are worked out by rule; the teacher decides what to change.",
  "ai.cn_homework_time.title": "Homework time estimate",
  "ai.cn_homework_time.intro":
    "The minutes are estimated from what is printed on each question: the words to read, the kind of answer and the points. The limit is the Double Reduction cap for the grade, for all subjects together.",
  "ai.cn_homework_time.button": "Estimate the time",
  "ai.cn_homework_time.note": "An AI draft about an estimate, not a measurement. Check the estimate against your own class before you change the work.",
  "ai.cn_homework_time.summary": "Summary",
  "ai.cn_homework_time.items": "Question by question",
  "ai.cn_homework_time.basis": "Why",
  "ai.cn_homework_time.advice": "What to change",
  "ai.cn_homework_time.checkNote": "What to check",
  "ai.cn_homework_time.fact.totalMinutes": "Estimated total (minutes)",
  "ai.cn_homework_time.fact.capMinutes": "Limit for the grade (minutes)",
  "ai.cn_homework_time.fact.withinCap": "Within the limit",

  "feature.cn_homework_tiered": "Tiered homework design",
  "ai.cn_homework_tiered.about":
    "Drafts basic, intermediate and optional tasks for a topic and how to assess them. The tiers belong to the work, not to a student; the teacher decides who gets which.",
  "ai.cn_homework_tiered.title": "Tiered homework",
  "ai.cn_homework_tiered.intro":
    "Three sets of tasks for one topic: every student does the first, most do the second and the third is optional.",
  "ai.cn_homework_tiered.button": "Draft the tiers",
  "ai.cn_homework_tiered.note":
    "An AI draft. It names sets of tasks, never levels of student: decide yourself who does which, and never give a tier as a name to a child.",
  "ai.cn_homework_tiered.basic": "For every student",
  "ai.cn_homework_tiered.intermediate": "For most students",
  "ai.cn_homework_tiered.extension": "Optional",
  "ai.cn_homework_tiered.assessment": "How to assess",
  "ai.cn_homework_tiered.checkNote": "What to check",

  "feature.cn_homework_weekly": "Weekly homework plan",
  "ai.cn_homework_weekly.about":
    "Drafts a week of homework for a topic with the minutes each day, checked against the grade's limit after what other subjects have set. The teacher decides the plan.",
  "ai.cn_homework_weekly.title": "Weekly homework plan",
  "ai.cn_homework_weekly.intro":
    "Enter the minutes other subjects have already set for the day. The limit for the grade, what is left for this subject and the days that run over are worked out by rule.",
  "ai.cn_homework_weekly.button": "Draft the week",
  "ai.cn_homework_weekly.note":
    "An AI draft about estimates, not measurements. Check the minutes against your own class before you set the work.",
  "ai.cn_homework_weekly.days": "The week",
  "ai.cn_homework_weekly.content": "Work",
  "ai.cn_homework_weekly.minutes": "Minutes for this subject",
  "ai.cn_homework_weekly.totalMinutes": "Minutes for all subjects",
  "ai.cn_homework_weekly.withinCap": "Within the limit",
  "ai.cn_homework_weekly.advice": "What to change",
  "ai.cn_homework_weekly.checkNote": "What to check",
  "ai.cn_homework_weekly.fact.capMinutes": "Limit for the grade (minutes)",
  "ai.cn_homework_weekly.fact.otherMinutes": "Set by other subjects (minutes)",
  "ai.cn_homework_weekly.fact.availableMinutes": "Left for this subject (minutes)",
  "ai.cn_homework_weekly.fact.overCapDays": "Days over the limit",

  "feature.cn_homework_quality": "Homework quality check",
  "ai.cn_homework_quality.about":
    "Checks a draft assignment for repetition, time, wording, answer leaks, difficulty and values, with a fix for each problem. The teacher decides what to change before publishing.",
  "ai.cn_homework_quality.title": "Homework quality check",
  "ai.cn_homework_quality.intro":
    "The rule check finds repeated prompts, more minutes than the grade allows, prompts too short to read, hints that give the answer away and questions with no explanation. The draft adds what a rule cannot judge: difficulty and values.",
  "ai.cn_homework_quality.button": "Check the assignment",
  "ai.cn_homework_quality.note":
    "An AI draft. The rule check finds only the plain cases; whether the difficulty is right and the values are sound is yours to judge.",
  "ai.cn_homework_quality.overall": "Overall",
  "ai.cn_homework_quality.strengths": "What is already good",
  "ai.cn_homework_quality.issues": "Issues",
  "ai.cn_homework_quality.kind": "Kind",
  "ai.cn_homework_quality.issueNote": "What is wrong",
  "ai.cn_homework_quality.suggestion": "What to change",
  "ai.cn_homework_quality.checkNote": "What to check",
  "ai.cn_homework_quality.fact.questionCount": "Questions",
  "ai.cn_homework_quality.fact.totalMinutes": "Estimated total (minutes)",
  "ai.cn_homework_quality.fact.capMinutes": "Limit for the grade (minutes)",
  "ai.cn_homework_quality.fact.ruleIssueCount": "Issues found by rule",

  "feature.cn_wrong_answer_analysis": "Wrong-answer analysis",
  "ai.cn_wrong_answer_analysis.about":
    "Drafts the kinds of error behind the wrong answers seen on one question, what a student's own correction must show and what to teach again. The teacher accepts the cause.",
  "ai.cn_wrong_answer_analysis.title": "Wrong-answer analysis",
  "ai.cn_wrong_answer_analysis.intro":
    "Paste the question and the wrong answers you have seen. The right answer and any count of students are not sent, so the draft speaks of kinds of error, never of how many students made them.",
  "ai.cn_wrong_answer_analysis.button": "Analyse the errors",
  "ai.cn_wrong_answer_analysis.note":
    "An AI draft. The causes are the ones this kind of question usually produces: check them against what your students actually wrote.",
  "ai.cn_wrong_answer_analysis.causes": "Kinds of error",
  "ai.cn_wrong_answer_analysis.share": "How common",
  "ai.cn_wrong_answer_analysis.sign": "What it looks like",
  "ai.cn_wrong_answer_analysis.evidence": "What shows it",
  "ai.cn_wrong_answer_analysis.correction": "What the correction must show",
  "ai.cn_wrong_answer_analysis.teaching": "What to teach again",
  "ai.cn_wrong_answer_analysis.followUp": "What to do next",
  "ai.cn_wrong_answer_analysis.checkNote": "What to check",

  "feature.cn_variant_practice": "Varied practice",
  "ai.cn_variant_practice.about":
    "Drafts three or four versions of one question, each with what changed, its answer and the steps. The teacher decides what is assigned.",
  "ai.cn_variant_practice.title": "Varied practice",
  "ai.cn_variant_practice.intro":
    "Paste the question. Each variant changes the data, a condition, the direction of the question or extends it.",
  "ai.cn_variant_practice.button": "Draft the variants",
  "ai.cn_variant_practice.note": "An AI draft for the teacher. Work every variant through yourself before you assign it.",
  "ai.cn_variant_practice.variants": "Variants",
  "ai.cn_variant_practice.change": "What changed",
  "ai.cn_variant_practice.answer": "Answer",
  "ai.cn_variant_practice.steps": "Steps",
  "ai.cn_variant_practice.level": "Level",
  "ai.cn_variant_practice.checkNote": "What to check",

  "feature.cn_holiday_homework": "Holiday practice homework",
  "ai.cn_holiday_homework.about":
    "Drafts practice tasks for a holiday or a theme, each with a product, criteria and time, with safety notes and a note for families. The teacher decides what goes home.",
  "ai.cn_holiday_homework.title": "Holiday practice homework",
  "ai.cn_holiday_homework.intro":
    "The topic is the holiday or the theme. Grades 1 and 2 get practice and talking tasks only, because they have no written homework.",
  "ai.cn_holiday_homework.button": "Draft the tasks",
  "ai.cn_holiday_homework.note":
    "An AI draft. Check the time, the safety notes and anything it says about a custom or a scientific principle before it goes home.",
  "ai.cn_holiday_homework.tasks": "Tasks",
  "ai.cn_holiday_homework.product": "What the child makes",
  "ai.cn_holiday_homework.criteria": "What good work looks like",
  "ai.cn_holiday_homework.minutes": "Minutes",
  "ai.cn_holiday_homework.safety": "Safety notes",
  "ai.cn_holiday_homework.familyNote": "For the family",
  "ai.cn_holiday_homework.checkNote": "What to check",

  "feature.cn_homework_review": "Homework review script",
  "ai.cn_homework_review.about":
    "Drafts what to say in class about one assignment, from the class's results: what to focus on, typical errors with a likely cause and a fix, follow-up practice and a timed plan. The teacher decides what is said.",
  "ai.cn_homework_review.title": "Homework review script",
  "ai.cn_homework_review.intro":
    "Built from each question's correct rate and the wrong options chosen most often. No student's name and no student's answer is sent.",
  "ai.cn_homework_review.button": "Draft the review",
  "ai.cn_homework_review.note":
    "An AI draft. A cause it gives for an error is a guess from the pattern of wrong answers: look at the students' work before the class hears it.",
  "ai.cn_homework_review.focus": "What to focus on",
  "ai.cn_homework_review.errors": "Typical errors",
  "ai.cn_homework_review.cause": "Likely cause",
  "ai.cn_homework_review.fix": "How to put it right",
  "ai.cn_homework_review.practice": "Follow-up practice",
  "ai.cn_homework_review.flow": "The lesson",
  "ai.cn_homework_review.minutes": "Minutes",
  "ai.cn_homework_review.checkNote": "What to check",
  "ai.cn_homework_review.fact.assigned": "Students set the work",
  "ai.cn_homework_review.fact.submitted": "Turned in",
  "ai.cn_homework_review.fact.averagePct": "Average",
  "ai.cn_homework_review.fact.weakQuestionCount": "Questions below 70%",
};

export const cnHomework = {
  en,
  es: {
    "feature.cn_homework_time": "Estimación del tiempo de tareas",
    "ai.cn_homework_time.about":
      "Estima cuánto tarda una tarea en el grado y si cabe en el límite de la doble reducción. Los minutos se calculan por regla; el maestro decide qué cambiar.",
    "ai.cn_homework_time.title": "Estimación del tiempo de la tarea",
    "ai.cn_homework_time.intro":
      "Los minutos se estiman a partir de lo impreso en cada pregunta: las palabras que hay que leer, el tipo de respuesta y los puntos. El límite es el tope de la doble reducción para el grado, para todas las asignaturas juntas.",
    "ai.cn_homework_time.button": "Estimar el tiempo",
    "ai.cn_homework_time.note": "Borrador de IA sobre una estimación, no una medición. Compruébelo con su propia clase antes de cambiar la tarea.",
    "ai.cn_homework_time.summary": "Resumen",
    "ai.cn_homework_time.items": "Pregunta por pregunta",
    "ai.cn_homework_time.basis": "Por qué",
    "ai.cn_homework_time.advice": "Qué cambiar",
    "ai.cn_homework_time.checkNote": "Qué comprobar",
    "ai.cn_homework_time.fact.totalMinutes": "Total estimado (minutos)",
    "ai.cn_homework_time.fact.capMinutes": "Límite del grado (minutos)",
    "ai.cn_homework_time.fact.withinCap": "Dentro del límite",

    "feature.cn_homework_tiered": "Diseño de tareas por niveles",
    "ai.cn_homework_tiered.about":
      "Redacta tareas básicas, intermedias y opcionales para un tema y cómo evaluarlas. Los niveles pertenecen a la tarea, no al estudiante; el maestro decide quién hace cada una.",
    "ai.cn_homework_tiered.title": "Tareas por niveles",
    "ai.cn_homework_tiered.intro":
      "Tres grupos de tareas para un tema: todos hacen el primero, la mayoría hace el segundo y el tercero es opcional.",
    "ai.cn_homework_tiered.button": "Redactar los niveles",
    "ai.cn_homework_tiered.note":
      "Borrador de IA. Nombra grupos de tareas, nunca niveles de estudiante: decida usted quién hace cada una y no use nunca un nivel como nombre para un niño.",
    "ai.cn_homework_tiered.basic": "Para todos los estudiantes",
    "ai.cn_homework_tiered.intermediate": "Para la mayoría",
    "ai.cn_homework_tiered.extension": "Opcional",
    "ai.cn_homework_tiered.assessment": "Cómo evaluar",
    "ai.cn_homework_tiered.checkNote": "Qué comprobar",

    "feature.cn_homework_weekly": "Plan semanal de tareas",
    "ai.cn_homework_weekly.about":
      "Redacta una semana de tareas para un tema con los minutos de cada día, comprobados con el límite del grado después de lo que han fijado otras asignaturas. El maestro decide el plan.",
    "ai.cn_homework_weekly.title": "Plan semanal de tareas",
    "ai.cn_homework_weekly.intro":
      "Indique los minutos que otras asignaturas ya han fijado para el día. El límite del grado, lo que queda para esta asignatura y los días que se pasan se calculan por regla.",
    "ai.cn_homework_weekly.button": "Redactar la semana",
    "ai.cn_homework_weekly.note":
      "Borrador de IA sobre estimaciones, no mediciones. Compruebe los minutos con su propia clase antes de fijar las tareas.",
    "ai.cn_homework_weekly.days": "La semana",
    "ai.cn_homework_weekly.content": "Tarea",
    "ai.cn_homework_weekly.minutes": "Minutos de esta asignatura",
    "ai.cn_homework_weekly.totalMinutes": "Minutos de todas las asignaturas",
    "ai.cn_homework_weekly.withinCap": "Dentro del límite",
    "ai.cn_homework_weekly.advice": "Qué cambiar",
    "ai.cn_homework_weekly.checkNote": "Qué comprobar",
    "ai.cn_homework_weekly.fact.capMinutes": "Límite del grado (minutos)",
    "ai.cn_homework_weekly.fact.otherMinutes": "Fijado por otras asignaturas (minutos)",
    "ai.cn_homework_weekly.fact.availableMinutes": "Queda para esta asignatura (minutos)",
    "ai.cn_homework_weekly.fact.overCapDays": "Días por encima del límite",

    "feature.cn_homework_quality": "Control de calidad de la tarea",
    "ai.cn_homework_quality.about":
      "Revisa un borrador de tarea: repetición, tiempo, redacción, pistas que dan la respuesta, dificultad y valores, con una corrección para cada problema. El maestro decide qué cambiar antes de publicar.",
    "ai.cn_homework_quality.title": "Control de calidad de la tarea",
    "ai.cn_homework_quality.intro":
      "La comprobación por regla encuentra enunciados repetidos, más minutos de los que permite el grado, enunciados demasiado cortos, pistas que dan la respuesta y preguntas sin explicación. El borrador añade lo que una regla no puede juzgar: dificultad y valores.",
    "ai.cn_homework_quality.button": "Revisar la tarea",
    "ai.cn_homework_quality.note":
      "Borrador de IA. La comprobación por regla solo encuentra los casos evidentes; la dificultad y los valores los juzga usted.",
    "ai.cn_homework_quality.overall": "En general",
    "ai.cn_homework_quality.strengths": "Lo que ya está bien",
    "ai.cn_homework_quality.issues": "Problemas",
    "ai.cn_homework_quality.kind": "Tipo",
    "ai.cn_homework_quality.issueNote": "Qué falla",
    "ai.cn_homework_quality.suggestion": "Qué cambiar",
    "ai.cn_homework_quality.checkNote": "Qué comprobar",
    "ai.cn_homework_quality.fact.questionCount": "Preguntas",
    "ai.cn_homework_quality.fact.totalMinutes": "Total estimado (minutos)",
    "ai.cn_homework_quality.fact.capMinutes": "Límite del grado (minutos)",
    "ai.cn_homework_quality.fact.ruleIssueCount": "Problemas encontrados por regla",

    "feature.cn_wrong_answer_analysis": "Análisis de errores",
    "ai.cn_wrong_answer_analysis.about":
      "Redacta los tipos de error que hay detrás de las respuestas incorrectas de una pregunta, qué debe mostrar la corrección del estudiante y qué volver a enseñar. El maestro acepta la causa.",
    "ai.cn_wrong_answer_analysis.title": "Análisis de errores",
    "ai.cn_wrong_answer_analysis.intro":
      "Pegue la pregunta y las respuestas incorrectas que ha visto. No se envía la respuesta correcta ni ningún recuento de estudiantes, así que el borrador habla de tipos de error, nunca de cuántos estudiantes los cometieron.",
    "ai.cn_wrong_answer_analysis.button": "Analizar los errores",
    "ai.cn_wrong_answer_analysis.note":
      "Borrador de IA. Las causas son las que suele producir este tipo de pregunta: contrástelas con lo que escribieron sus estudiantes.",
    "ai.cn_wrong_answer_analysis.causes": "Tipos de error",
    "ai.cn_wrong_answer_analysis.share": "Cuán frecuente",
    "ai.cn_wrong_answer_analysis.sign": "Cómo se ve",
    "ai.cn_wrong_answer_analysis.evidence": "Qué lo muestra",
    "ai.cn_wrong_answer_analysis.correction": "Qué debe mostrar la corrección",
    "ai.cn_wrong_answer_analysis.teaching": "Qué volver a enseñar",
    "ai.cn_wrong_answer_analysis.followUp": "Qué hacer después",
    "ai.cn_wrong_answer_analysis.checkNote": "Qué comprobar",

    "feature.cn_variant_practice": "Práctica variada",
    "ai.cn_variant_practice.about":
      "Redacta tres o cuatro versiones de una pregunta, cada una con qué cambió, su respuesta y los pasos. El maestro decide qué se asigna.",
    "ai.cn_variant_practice.title": "Práctica variada",
    "ai.cn_variant_practice.intro":
      "Pegue la pregunta. Cada variante cambia los datos, una condición, el sentido de la pregunta o la amplía.",
    "ai.cn_variant_practice.button": "Redactar las variantes",
    "ai.cn_variant_practice.note": "Borrador de IA para el maestro. Resuelva usted cada variante antes de asignarla.",
    "ai.cn_variant_practice.variants": "Variantes",
    "ai.cn_variant_practice.change": "Qué cambió",
    "ai.cn_variant_practice.answer": "Respuesta",
    "ai.cn_variant_practice.steps": "Pasos",
    "ai.cn_variant_practice.level": "Nivel",
    "ai.cn_variant_practice.checkNote": "Qué comprobar",

    "feature.cn_holiday_homework": "Tareas prácticas de vacaciones",
    "ai.cn_holiday_homework.about":
      "Redacta tareas prácticas para unas vacaciones o un tema, cada una con un producto, criterios y tiempo, con notas de seguridad y una nota para las familias. El maestro decide qué se lleva a casa.",
    "ai.cn_holiday_homework.title": "Tareas prácticas de vacaciones",
    "ai.cn_holiday_homework.intro":
      "El tema son las vacaciones o la temática. Los grados 1 y 2 reciben solo tareas prácticas y orales, porque no tienen tareas escritas.",
    "ai.cn_holiday_homework.button": "Redactar las tareas",
    "ai.cn_holiday_homework.note":
      "Borrador de IA. Compruebe el tiempo, las notas de seguridad y todo lo que diga sobre una costumbre o un principio científico antes de enviarlo a casa.",
    "ai.cn_holiday_homework.tasks": "Tareas",
    "ai.cn_holiday_homework.product": "Qué hace el niño",
    "ai.cn_holiday_homework.criteria": "Cómo es un buen trabajo",
    "ai.cn_holiday_homework.minutes": "Minutos",
    "ai.cn_holiday_homework.safety": "Notas de seguridad",
    "ai.cn_holiday_homework.familyNote": "Para la familia",
    "ai.cn_holiday_homework.checkNote": "Qué comprobar",

    "feature.cn_homework_review": "Guion de repaso de la tarea",
    "ai.cn_homework_review.about":
      "Redacta qué decir en clase sobre una tarea, a partir de los resultados de la clase: en qué centrarse, errores típicos con una causa probable y una corrección, práctica de seguimiento y un plan con tiempos. El maestro decide qué se dice.",
    "ai.cn_homework_review.title": "Guion de repaso de la tarea",
    "ai.cn_homework_review.intro":
      "Se construye con la tasa de aciertos de cada pregunta y las opciones incorrectas más elegidas. No se envía el nombre de ningún estudiante ni sus respuestas.",
    "ai.cn_homework_review.button": "Redactar el repaso",
    "ai.cn_homework_review.note":
      "Borrador de IA. La causa que da para un error es una suposición a partir del patrón de respuestas: mire los trabajos de los estudiantes antes de decirlo en clase.",
    "ai.cn_homework_review.focus": "En qué centrarse",
    "ai.cn_homework_review.errors": "Errores típicos",
    "ai.cn_homework_review.cause": "Causa probable",
    "ai.cn_homework_review.fix": "Cómo corregirlo",
    "ai.cn_homework_review.practice": "Práctica de seguimiento",
    "ai.cn_homework_review.flow": "La clase",
    "ai.cn_homework_review.minutes": "Minutos",
    "ai.cn_homework_review.checkNote": "Qué comprobar",
    "ai.cn_homework_review.fact.assigned": "Estudiantes con la tarea",
    "ai.cn_homework_review.fact.submitted": "Entregadas",
    "ai.cn_homework_review.fact.averagePct": "Promedio",
    "ai.cn_homework_review.fact.weakQuestionCount": "Preguntas por debajo del 70%",
  } as Record<keyof typeof en, string>,
  zh: {
    "feature.cn_homework_time": "作业时长估算",
    "ai.cn_homework_time.about":
      "估算一份作业在该年级需要多长时间，是否符合双减规定的上限。分钟数按规则计算，由教师决定如何调整。",
    "ai.cn_homework_time.title": "作业时长估算",
    "ai.cn_homework_time.intro": "分钟数根据每道题的读题字数、题型和分值估算。上限是双减对该年级各科合计的规定。",
    "ai.cn_homework_time.button": "估算时长",
    "ai.cn_homework_time.note": "AI 草稿。估算不是实测，调整作业前请结合本班实际情况判断。",
    "ai.cn_homework_time.summary": "总体情况",
    "ai.cn_homework_time.items": "逐题说明",
    "ai.cn_homework_time.basis": "依据",
    "ai.cn_homework_time.advice": "调整建议",
    "ai.cn_homework_time.checkNote": "核对提示",
    "ai.cn_homework_time.fact.totalMinutes": "预计总时长（分钟）",
    "ai.cn_homework_time.fact.capMinutes": "该年级上限（分钟）",
    "ai.cn_homework_time.fact.withinCap": "是否在上限内",

    "feature.cn_homework_tiered": "分层作业设计",
    "ai.cn_homework_tiered.about":
      "为一个主题起草基础、提高和选做任务，并说明如何评价。分层属于作业，不属于学生；由教师决定谁做哪一组。",
    "ai.cn_homework_tiered.title": "分层作业设计",
    "ai.cn_homework_tiered.intro": "一个主题三组任务：每位学生都做第一组，大多数学生做第二组，第三组选做。",
    "ai.cn_homework_tiered.button": "起草分层作业",
    "ai.cn_homework_tiered.note": "AI 草稿。草案只写任务分组，不写学生的层级：由您决定谁做哪一组，不要把层级名称用在学生身上。",
    "ai.cn_homework_tiered.basic": "每位学生都做",
    "ai.cn_homework_tiered.intermediate": "大多数学生做",
    "ai.cn_homework_tiered.extension": "选做",
    "ai.cn_homework_tiered.assessment": "评价方式",
    "ai.cn_homework_tiered.checkNote": "核对提示",

    "feature.cn_homework_weekly": "周作业计划",
    "ai.cn_homework_weekly.about":
      "为一个主题起草一周的作业，写明每天的分钟数，并按该年级的上限和其他学科已布置的时间核对。由教师决定计划。",
    "ai.cn_homework_weekly.title": "周作业计划",
    "ai.cn_homework_weekly.intro": "请填写其他学科当天已布置的分钟数。该年级的上限、本学科还能用的时间和超上限的天数由系统按规则算出。",
    "ai.cn_homework_weekly.button": "起草周计划",
    "ai.cn_homework_weekly.note": "AI 草稿。分钟数是估算，不是实测；布置前请结合本班实际核对。",
    "ai.cn_homework_weekly.days": "一周安排",
    "ai.cn_homework_weekly.content": "作业内容",
    "ai.cn_homework_weekly.minutes": "本学科分钟数",
    "ai.cn_homework_weekly.totalMinutes": "各科合计分钟数",
    "ai.cn_homework_weekly.withinCap": "是否在上限内",
    "ai.cn_homework_weekly.advice": "调整建议",
    "ai.cn_homework_weekly.checkNote": "核对提示",
    "ai.cn_homework_weekly.fact.capMinutes": "该年级上限（分钟）",
    "ai.cn_homework_weekly.fact.otherMinutes": "其他学科已布置（分钟）",
    "ai.cn_homework_weekly.fact.availableMinutes": "本学科可用（分钟）",
    "ai.cn_homework_weekly.fact.overCapDays": "超上限的天数",

    "feature.cn_homework_quality": "作业质量检查",
    "ai.cn_homework_quality.about":
      "检查一份作业草稿中的重复、超时、表述、答案泄漏、难度和价值导向问题，并给出修改办法。由教师决定发布前改什么。",
    "ai.cn_homework_quality.title": "作业质量检查",
    "ai.cn_homework_quality.intro":
      "规则检查能发现重复的题目、超过该年级上限的时长、过短的题干、泄漏答案的提示和没有解析的题目；草稿再补充规则判断不了的内容：难度和价值导向。",
    "ai.cn_homework_quality.button": "检查这份作业",
    "ai.cn_homework_quality.note": "AI 草稿。规则检查只能发现最明显的问题；难度是否合适、价值导向是否正确，需要您自己判断。",
    "ai.cn_homework_quality.overall": "总体情况",
    "ai.cn_homework_quality.strengths": "做得好的地方",
    "ai.cn_homework_quality.issues": "问题",
    "ai.cn_homework_quality.kind": "类型",
    "ai.cn_homework_quality.issueNote": "问题说明",
    "ai.cn_homework_quality.suggestion": "修改建议",
    "ai.cn_homework_quality.checkNote": "核对提示",
    "ai.cn_homework_quality.fact.questionCount": "题目数",
    "ai.cn_homework_quality.fact.totalMinutes": "预计总时长（分钟）",
    "ai.cn_homework_quality.fact.capMinutes": "该年级上限（分钟）",
    "ai.cn_homework_quality.fact.ruleIssueCount": "规则查出的问题数",

    "feature.cn_wrong_answer_analysis": "错题归因",
    "ai.cn_wrong_answer_analysis.about":
      "起草一道题错答背后的几类原因、学生订正要写出什么，以及课堂上要重新讲什么。由教师确定原因。",
    "ai.cn_wrong_answer_analysis.title": "错题归因",
    "ai.cn_wrong_answer_analysis.intro":
      "请粘贴题目和您看到的错误答案。正确答案和学生人数都不会发送，所以草稿只说错误的类型，不说有多少学生错。",
    "ai.cn_wrong_answer_analysis.button": "分析错因",
    "ai.cn_wrong_answer_analysis.note": "AI 草稿。原因这类题常见，请对照学生实际写的过程再确认。",
    "ai.cn_wrong_answer_analysis.causes": "错误类型",
    "ai.cn_wrong_answer_analysis.share": "常见程度",
    "ai.cn_wrong_answer_analysis.sign": "表现",
    "ai.cn_wrong_answer_analysis.evidence": "依据",
    "ai.cn_wrong_answer_analysis.correction": "订正要写出的内容",
    "ai.cn_wrong_answer_analysis.teaching": "重新讲的内容",
    "ai.cn_wrong_answer_analysis.followUp": "后续做法",
    "ai.cn_wrong_answer_analysis.checkNote": "核对提示",

    "feature.cn_variant_practice": "变式练习",
    "ai.cn_variant_practice.about": "起草一道题的三到四个变式，每个变式写明改了什么、答案和解题步骤。由教师决定布置哪一道。",
    "ai.cn_variant_practice.title": "变式练习",
    "ai.cn_variant_practice.intro": "请粘贴题目。每个变式会换数据、改条件、改变提问方向或适当延伸。",
    "ai.cn_variant_practice.button": "起草变式",
    "ai.cn_variant_practice.note": "AI 草稿，仅供教师使用。布置前请把每个变式自己做一遍。",
    "ai.cn_variant_practice.variants": "变式",
    "ai.cn_variant_practice.change": "改了什么",
    "ai.cn_variant_practice.answer": "答案",
    "ai.cn_variant_practice.steps": "解题步骤",
    "ai.cn_variant_practice.level": "层次",
    "ai.cn_variant_practice.checkNote": "核对提示",

    "feature.cn_holiday_homework": "假期实践作业",
    "ai.cn_holiday_homework.about":
      "为假期或主题起草实践任务，每项写明成果、评价标准和用时，并附安全提示和给家长的话。由教师决定什么带回家。",
    "ai.cn_holiday_homework.title": "假期实践作业",
    "ai.cn_holiday_homework.intro": "主题是假期或主题名称。一、二年级只有实践和口头任务，因为这个年级不布置书面作业。",
    "ai.cn_holiday_homework.button": "起草实践作业",
    "ai.cn_holiday_homework.note": "AI 草稿。发给学生之前，请核对用时、安全提示，以及涉及习俗和科学原理的表述。",
    "ai.cn_holiday_homework.tasks": "任务",
    "ai.cn_holiday_homework.product": "成果",
    "ai.cn_holiday_homework.criteria": "评价标准",
    "ai.cn_holiday_homework.minutes": "用时（分钟）",
    "ai.cn_holiday_homework.safety": "安全提示",
    "ai.cn_holiday_homework.familyNote": "给家长的话",
    "ai.cn_holiday_homework.checkNote": "核对提示",

    "feature.cn_homework_review": "作业讲评稿",
    "ai.cn_homework_review.about":
      "根据全班完成情况起草一份作业讲评稿：讲评重点、典型错误及其可能原因和纠正办法、后续练习和分环节的课时安排。由教师决定讲什么。",
    "ai.cn_homework_review.title": "作业讲评稿",
    "ai.cn_homework_review.intro": "依据每道题的正确率和最常被选的错误选项起草。不发送学生姓名，也不发送学生的作答。",
    "ai.cn_homework_review.button": "起草讲评稿",
    "ai.cn_homework_review.note": "AI 草稿。草稿给出的错误原因是从错误答案的分布推测的，讲给学生听之前请先看学生的作业。",
    "ai.cn_homework_review.focus": "讲评重点",
    "ai.cn_homework_review.errors": "典型错误",
    "ai.cn_homework_review.cause": "可能原因",
    "ai.cn_homework_review.fix": "纠正办法",
    "ai.cn_homework_review.practice": "后续练习",
    "ai.cn_homework_review.flow": "课时安排",
    "ai.cn_homework_review.minutes": "分钟",
    "ai.cn_homework_review.checkNote": "核对提示",
    "ai.cn_homework_review.fact.assigned": "布置人数",
    "ai.cn_homework_review.fact.submitted": "提交人数",
    "ai.cn_homework_review.fact.averagePct": "平均得分率",
    "ai.cn_homework_review.fact.weakQuestionCount": "正确率低于 70% 的题数",
  } as Record<keyof typeof en, string>,
};
