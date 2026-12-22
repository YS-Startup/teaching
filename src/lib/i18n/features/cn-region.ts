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
  "feature.cn_school_group_plan": "School group plans",
  "ai.cn_school_group_plan.about":
    "Drafts the plan a school group agrees on: the goals, who does what and when, what is shared and how the group judges whether it worked. The group's own meeting decides.",
  "ai.cn_school_group_plan.title": "School group support plan",
  "ai.cn_school_group_plan.intro":
    "The draft names the lead school, the member schools and the teaching research leaders as the bodies responsible, never individual teachers or students.",
  "ai.cn_school_group_plan.button": "Draft the plan",
  "ai.cn_school_group_plan.note":
    "An AI draft. The group's own charter and annual plan decide the measures, the timing and how the work is assessed.",
  "ai.cn_school_group_plan.notesHint":
    "Describe the group: how many schools, which stages and subjects, the staffing, and what you want to improve.",
  "ai.cn_school_group_plan.goals": "Goals",
  "ai.cn_school_group_plan.measures": "Measures",
  "ai.cn_school_group_plan.owner": "Who is responsible",
  "ai.cn_school_group_plan.timing": "When",
  "ai.cn_school_group_plan.expected": "Expected result",
  "ai.cn_school_group_plan.sharing": "What is shared",
  "ai.cn_school_group_plan.assessment": "How it is assessed",
  "ai.cn_school_group_plan.checkNote": "What to check",

  "feature.cn_rural_support": "Rural school support",
  "ai.cn_rural_support.about":
    "Drafts what a school or district does to support rural schools: the measures and who they reach, how the teaching visits work, the kinds of resources used and what to be careful about. The school decides.",
  "ai.cn_rural_support.title": "Rural education support",
  "ai.cn_rural_support.intro":
    "Resources are named by kind — the national platform, the provincial platform, the school's own materials — and never by address.",
  "ai.cn_rural_support.button": "Draft the support plan",
  "ai.cn_rural_support.note":
    "An AI draft. Fit it to the size, staffing and network conditions of the rural schools before it is used.",
  "ai.cn_rural_support.notesHint":
    "Describe the rural schools: their size, subjects, staffing, equipment and what you want to support.",
  "ai.cn_rural_support.measures": "Measures",
  "ai.cn_rural_support.target": "Who it reaches",
  "ai.cn_rural_support.method": "How it is done",
  "ai.cn_rural_support.visits": "Teaching visits and surveys",
  "ai.cn_rural_support.resources": "Kinds of resources",
  "ai.cn_rural_support.cautions": "What to be careful about",
  "ai.cn_rural_support.checkNote": "What to check",

  "feature.cn_ai_divide": "Digital divide assessments",
  "ai.cn_ai_divide.about":
    "From the school's own use of the study partner, drafts where the gaps are, what they risk, what the school could do and what the data cannot show. It states no cause the counts do not show.",
  "ai.cn_ai_divide.title": "Digital divide assessment",
  "ai.cn_ai_divide.intro":
    "The only figures are the school's own study partner use and the guardian consent counts. No student, no session, no reason for any gap.",
  "ai.cn_ai_divide.button": "Draft the assessment",
  "ai.cn_ai_divide.note":
    "An AI draft. It explains no cause and judges no student or teacher; the school decides what to do after asking the people concerned.",
  "ai.cn_ai_divide.assessment": "Overall assessment",
  "ai.cn_ai_divide.gaps": "Where the gaps are",
  "ai.cn_ai_divide.risks": "Risks",
  "ai.cn_ai_divide.advice": "What the school could do",
  "ai.cn_ai_divide.limits": "What these counts cannot show",
  "ai.cn_ai_divide.checkNote": "What to check",
  "ai.cn_ai_divide.fact.sessions": "Study partner sessions",
  "ai.cn_ai_divide.fact.students": "Students who used it",
  "ai.cn_ai_divide.fact.minutes": "Minutes in all",
  "ai.cn_ai_divide.fact.studentsInSchool": "Students in the school",
  "ai.cn_ai_divide.fact.granted": "Guardian consent granted",
  "ai.cn_ai_divide.fact.revoked": "Guardian consent withdrawn",
  "ai.cn_ai_divide.fact.none": "No answer yet",

  "feature.cn_migrant_report": "Migrant and left-behind children",
  "ai.cn_migrant_report.about":
    "Drafts the report a school writes about migrant children and children left behind, as a frame to be filled from the school's own records. The platform holds nothing about which students are either.",
  "ai.cn_migrant_report.title": "Migrant and left-behind children report",
  "ai.cn_migrant_report.intro":
    "The platform knows nothing about a student's migrant or left-behind status, and the draft infers nothing from attendance, marks or behaviour.",
  "ai.cn_migrant_report.button": "Draft the report",
  "ai.cn_migrant_report.note":
    "An AI draft. The numbers and the family circumstances must come from the school's own enrolment records and home visits, and the principal reviews it before it is sent.",
  "ai.cn_migrant_report.notesHint":
    "Write what the school knows from its own records and home visits. Do not type students' names.",
  "ai.cn_migrant_report.summary": "Summary",
  "ai.cn_migrant_report.situation": "The situation",
  "ai.cn_migrant_report.measures": "Measures",
  "ai.cn_migrant_report.advice": "Advice",
  "ai.cn_migrant_report.limits": "What the data cannot show",
  "ai.cn_migrant_report.checkNote": "What to check",
};

export const cnRegion = {
  en,
  es: {
    "feature.cn_school_group_plan": "Planes de grupos escolares",
    "ai.cn_school_group_plan.about":
      "Redacta el plan que acuerda un grupo de escuelas: los objetivos, quién hace qué y cuándo, qué se comparte y cómo se valora si ha funcionado. Decide la reunión del grupo.",
    "ai.cn_school_group_plan.title": "Plan de apoyo del grupo escolar",
    "ai.cn_school_group_plan.intro":
      "El borrador señala como responsables a la escuela cabecera, a las escuelas miembro y a los jefes de investigación docente, nunca a personas concretas.",
    "ai.cn_school_group_plan.button": "Redactar el plan",
    "ai.cn_school_group_plan.note":
      "Borrador de IA. El reglamento del grupo y su plan anual deciden las medidas, los plazos y la forma de valorar el trabajo.",
    "ai.cn_school_group_plan.notesHint":
      "Describa el grupo: cuántas escuelas, qué etapas y asignaturas, qué profesorado y qué quiere mejorar.",
    "ai.cn_school_group_plan.goals": "Objetivos",
    "ai.cn_school_group_plan.measures": "Medidas",
    "ai.cn_school_group_plan.owner": "Responsable",
    "ai.cn_school_group_plan.timing": "Cuándo",
    "ai.cn_school_group_plan.expected": "Resultado esperado",
    "ai.cn_school_group_plan.sharing": "Qué se comparte",
    "ai.cn_school_group_plan.assessment": "Cómo se valora",
    "ai.cn_school_group_plan.checkNote": "Qué comprobar",

    "feature.cn_rural_support": "Apoyo a escuelas rurales",
    "ai.cn_rural_support.about":
      "Redacta lo que una escuela o un distrito hace para apoyar a las escuelas rurales: las medidas y a quién llegan, cómo son las visitas docentes, qué tipos de recursos se usan y qué conviene cuidar. Decide la escuela.",
    "ai.cn_rural_support.title": "Apoyo a la educación rural",
    "ai.cn_rural_support.intro":
      "Los recursos se nombran por su tipo — la plataforma nacional, la plataforma provincial, los materiales propios de la escuela — y nunca por su dirección.",
    "ai.cn_rural_support.button": "Redactar el plan de apoyo",
    "ai.cn_rural_support.note":
      "Borrador de IA. Adáptelo al tamaño, al profesorado y a las condiciones de red de las escuelas rurales antes de usarlo.",
    "ai.cn_rural_support.notesHint":
      "Describa las escuelas rurales: tamaño, asignaturas, profesorado, equipamiento y qué quiere apoyar.",
    "ai.cn_rural_support.measures": "Medidas",
    "ai.cn_rural_support.target": "A quién llega",
    "ai.cn_rural_support.method": "Cómo se hace",
    "ai.cn_rural_support.visits": "Visitas docentes y salidas de campo",
    "ai.cn_rural_support.resources": "Tipos de recursos",
    "ai.cn_rural_support.cautions": "Qué conviene cuidar",
    "ai.cn_rural_support.checkNote": "Qué comprobar",

    "feature.cn_ai_divide": "Evaluaciones de la brecha digital",
    "ai.cn_ai_divide.about":
      "A partir del uso que la propia escuela hace del compañero de estudio, redacta dónde están las brechas, qué riesgos tienen, qué podría hacer la escuela y qué no pueden mostrar los datos. No afirma ninguna causa que los recuentos no muestren.",
    "ai.cn_ai_divide.title": "Evaluación de la brecha digital",
    "ai.cn_ai_divide.intro":
      "Las únicas cifras son el uso del compañero de estudio en la escuela y los recuentos de consentimiento de los tutores. Sin estudiantes, sin sesiones, sin razones de ninguna brecha.",
    "ai.cn_ai_divide.button": "Redactar la evaluación",
    "ai.cn_ai_divide.note":
      "Borrador de IA. No explica causas ni juzga a estudiantes o docentes; la escuela decide qué hacer después de preguntar a las personas afectadas.",
    "ai.cn_ai_divide.assessment": "Valoración general",
    "ai.cn_ai_divide.gaps": "Dónde están las brechas",
    "ai.cn_ai_divide.risks": "Riesgos",
    "ai.cn_ai_divide.advice": "Qué podría hacer la escuela",
    "ai.cn_ai_divide.limits": "Lo que estos recuentos no pueden mostrar",
    "ai.cn_ai_divide.checkNote": "Qué comprobar",
    "ai.cn_ai_divide.fact.sessions": "Sesiones del compañero de estudio",
    "ai.cn_ai_divide.fact.students": "Estudiantes que lo usaron",
    "ai.cn_ai_divide.fact.minutes": "Minutos en total",
    "ai.cn_ai_divide.fact.studentsInSchool": "Estudiantes del centro",
    "ai.cn_ai_divide.fact.granted": "Consentimiento del tutor concedido",
    "ai.cn_ai_divide.fact.revoked": "Consentimiento del tutor retirado",
    "ai.cn_ai_divide.fact.none": "Sin respuesta todavía",

    "feature.cn_migrant_report": "Niños migrantes y dejados atrás",
    "ai.cn_migrant_report.about":
      "Redacta el informe que una escuela escribe sobre los niños migrantes y los niños dejados atrás, como un marco que se rellena con los registros propios del centro. La plataforma no guarda qué estudiantes son unos u otros.",
    "ai.cn_migrant_report.title": "Informe sobre niños migrantes y dejados atrás",
    "ai.cn_migrant_report.intro":
      "La plataforma no sabe nada sobre la situación migratoria o de cuidado de un estudiante, y el borrador no infiere nada de la asistencia, las calificaciones o la conducta.",
    "ai.cn_migrant_report.button": "Redactar el informe",
    "ai.cn_migrant_report.note":
      "Borrador de IA. Las cifras y las circunstancias familiares deben salir de los registros de matrícula y de las visitas domiciliarias del centro, y la dirección lo revisa antes de enviarlo.",
    "ai.cn_migrant_report.notesHint":
      "Escriba lo que la escuela sabe por sus propios registros y visitas domiciliarias. No escriba nombres de estudiantes.",
    "ai.cn_migrant_report.summary": "Resumen",
    "ai.cn_migrant_report.situation": "La situación",
    "ai.cn_migrant_report.measures": "Medidas",
    "ai.cn_migrant_report.advice": "Consejos",
    "ai.cn_migrant_report.limits": "Lo que los datos no pueden mostrar",
    "ai.cn_migrant_report.checkNote": "Qué comprobar",
  } as Record<keyof typeof en, string>,
  zh: {
    "feature.cn_school_group_plan": "集团化办学帮扶",
    "ai.cn_school_group_plan.about":
      "起草集团内各校共同商定的帮扶计划：目标、谁在什么时候做什么、共享什么，以及如何评价成效。由集团会议决定。",
    "ai.cn_school_group_plan.title": "集团化办学帮扶计划",
    "ai.cn_school_group_plan.intro": "草稿中的责任主体只写牵头校、成员校和教研组长，不写具体教师或学生。",
    "ai.cn_school_group_plan.button": "起草计划",
    "ai.cn_school_group_plan.note": "AI 草稿。措施、时间安排和评价方式由集团章程和年度计划决定。",
    "ai.cn_school_group_plan.notesHint": "填写集团情况：学校数量、学段和学科、师资情况，以及希望改进的方面。",
    "ai.cn_school_group_plan.goals": "目标",
    "ai.cn_school_group_plan.measures": "措施",
    "ai.cn_school_group_plan.owner": "责任主体",
    "ai.cn_school_group_plan.timing": "时间安排",
    "ai.cn_school_group_plan.expected": "预期效果",
    "ai.cn_school_group_plan.sharing": "共享内容",
    "ai.cn_school_group_plan.assessment": "评估方式",
    "ai.cn_school_group_plan.checkNote": "核对提示",

    "feature.cn_rural_support": "乡村教育支持",
    "ai.cn_rural_support.about":
      "起草学校或区域支持乡村学校的方案：措施及对象、送教与调研的要求、资源种类和注意事项。由学校决定。",
    "ai.cn_rural_support.title": "乡村教育支持方案",
    "ai.cn_rural_support.intro": "资源只写种类——国家智慧教育平台、省级平台、校本资源——不写网址。",
    "ai.cn_rural_support.button": "起草支持方案",
    "ai.cn_rural_support.note": "AI 草稿。使用前须结合乡村学校的规模、师资和网络条件调整。",
    "ai.cn_rural_support.notesHint": "填写乡村学校情况：规模、学科、师资、设备，以及希望支持的内容。",
    "ai.cn_rural_support.measures": "措施",
    "ai.cn_rural_support.target": "对象",
    "ai.cn_rural_support.method": "实施方式",
    "ai.cn_rural_support.visits": "送教与调研",
    "ai.cn_rural_support.resources": "资源种类",
    "ai.cn_rural_support.cautions": "注意事项",
    "ai.cn_rural_support.checkNote": "核对提示",

    "feature.cn_ai_divide": "数字鸿沟评估",
    "ai.cn_ai_divide.about":
      "根据学校自身使用学习伙伴的情况，起草使用差异在哪里、有什么风险、学校可以做什么，以及这些数据不能说明什么。不写数据无法显示的原因。",
    "ai.cn_ai_divide.title": "数字鸿沟评估",
    "ai.cn_ai_divide.intro": "草稿只使用学校自身的学习伙伴使用次数和监护人同意统计。不含学生、不含对话记录，也不含任何差异的原因。",
    "ai.cn_ai_divide.button": "起草评估",
    "ai.cn_ai_divide.note": "AI 草稿。不解释原因，不评价学生或教师；学校在了解情况后决定怎么做。",
    "ai.cn_ai_divide.assessment": "总体判断",
    "ai.cn_ai_divide.gaps": "使用差异",
    "ai.cn_ai_divide.risks": "风险",
    "ai.cn_ai_divide.advice": "学校可以做的事",
    "ai.cn_ai_divide.limits": "这些数据不能说明什么",
    "ai.cn_ai_divide.checkNote": "核对提示",
    "ai.cn_ai_divide.fact.sessions": "学习伙伴使用次数",
    "ai.cn_ai_divide.fact.students": "使用过的学生数",
    "ai.cn_ai_divide.fact.minutes": "总时长（分钟）",
    "ai.cn_ai_divide.fact.studentsInSchool": "全校学生数",
    "ai.cn_ai_divide.fact.granted": "监护人已同意",
    "ai.cn_ai_divide.fact.revoked": "监护人已撤回",
    "ai.cn_ai_divide.fact.none": "尚未回复",

    "feature.cn_migrant_report": "随迁子女与留守儿童",
    "ai.cn_migrant_report.about":
      "起草学校关于随迁子女和留守儿童的专项报告，作为由学校自己的记录填写的框架。平台没有学生属于哪一类学生的信息。",
    "ai.cn_migrant_report.title": "随迁子女与留守儿童专项报告",
    "ai.cn_migrant_report.intro": "平台不知道学生是否为随迁子女或留守儿童，草稿也不从出勤、成绩或行为表现推断。",
    "ai.cn_migrant_report.button": "起草报告",
    "ai.cn_migrant_report.note": "AI 草稿。人数和家庭情况须来自学校自己的学籍记录和家访记录，报送前由校长审核。",
    "ai.cn_migrant_report.notesHint": "填写学校从自己的记录和家访中掌握的情况，不要填写学生姓名。",
    "ai.cn_migrant_report.summary": "概述",
    "ai.cn_migrant_report.situation": "基本情况",
    "ai.cn_migrant_report.measures": "措施",
    "ai.cn_migrant_report.advice": "建议",
    "ai.cn_migrant_report.limits": "这些数据不能说明什么",
    "ai.cn_migrant_report.checkNote": "核对提示",
  } as Record<keyof typeof en, string>,
};
