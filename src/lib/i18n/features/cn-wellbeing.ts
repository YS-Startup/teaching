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
  "feature.cn_emergency_plan": "Emergency plans",
  "ai.cn_emergency_plan.about":
    "Drafts the response plan for one kind of emergency: the steps with the role that owns each, the evacuation, the reporting, the drills and the contacts. The school checks it against its own plan and the local emergency authority's guidance.",
  "ai.cn_emergency_plan.title": "Emergency response plan",
  "ai.cn_emergency_plan.intro":
    "Pick the kind of event. The draft names roles and never people, and leaves the school's own phone numbers for a person to fill in.",
  "ai.cn_emergency_plan.button": "Draft the plan",
  "ai.cn_emergency_plan.note":
    "An AI draft. Check it against the local emergency authority's guidance and the school's own plan before it is used.",
  "ai.cn_emergency_plan.input.scenario.火灾": "Fire",
  "ai.cn_emergency_plan.input.scenario.地震": "Earthquake",
  "ai.cn_emergency_plan.input.scenario.食物中毒": "Food poisoning",
  "ai.cn_emergency_plan.input.scenario.踩踏": "Stampede",
  "ai.cn_emergency_plan.input.scenario.极端天气": "Severe weather",
  "ai.cn_emergency_plan.input.scenario.传染病疫情": "Infectious disease outbreak",
  "ai.cn_emergency_plan.input.scenario.校园伤害事件": "Injury or violence on site",
  "ai.cn_emergency_plan.input.scenario.其他": "Other",
  "ai.cn_emergency_plan.response": "Response steps",
  "ai.cn_emergency_plan.owner": "Who is responsible",
  "ai.cn_emergency_plan.deadline": "By when",
  "ai.cn_emergency_plan.action": "What to do",
  "ai.cn_emergency_plan.evacuation": "Evacuation and the scene",
  "ai.cn_emergency_plan.reporting": "Reporting",
  "ai.cn_emergency_plan.drill": "Drills",
  "ai.cn_emergency_plan.contacts": "Contacts",
  "ai.cn_emergency_plan.checkNote": "What to check",

  "feature.cn_food_safety": "Food safety and nutrition",
  "ai.cn_food_safety.about":
    "Reviews a menu, or a concern about the food, for nutrition and for food safety, and suggests what to change in the kitchen. The kitchen and a nutritionist decide.",
  "ai.cn_food_safety.title": "Food safety and nutrition review",
  "ai.cn_food_safety.intro":
    "Paste the menu, one dish or one day per line, or write the concern. The draft picks out the kinds of food it recognises and says what it cannot judge.",
  "ai.cn_food_safety.button": "Review the menu",
  "ai.cn_food_safety.note":
    "An AI draft. Check it against the local market-supervision and health authority's requirements, and have a nutritionist look at the menu.",
  "ai.cn_food_safety.menuHint": "One dish or one day per line. You can also write a concern instead of a menu.",
  "ai.cn_food_safety.opinion": "Overall view",
  "ai.cn_food_safety.nutrition": "Nutrition",
  "ai.cn_food_safety.safety": "Food safety points",
  "ai.cn_food_safety.improvements": "What to change",
  "ai.cn_food_safety.checkNote": "What to check",

  "feature.cn_disease_control": "Infectious disease control",
  "ai.cn_disease_control.about":
    "Drafts the measures for a disease or an outbreak, stage by stage, with the school measure each rests on, the morning checks, the disinfection, the reporting and what families are told. The health authority decides.",
  "ai.cn_disease_control.title": "Infectious disease control",
  "ai.cn_disease_control.intro":
    "Write the disease or the situation. The draft names the measures in words and leaves frequencies and deadlines to the local health authority.",
  "ai.cn_disease_control.button": "Draft the measures",
  "ai.cn_disease_control.note":
    "An AI draft. The local health authority's instructions take precedence, and the school reports to the CDC and the education bureau.",
  "ai.cn_disease_control.measures": "Measures by stage",
  "ai.cn_disease_control.measure": "What to do",
  "ai.cn_disease_control.basis": "What it rests on",
  "ai.cn_disease_control.morningCheck": "Morning checks and absence follow-up",
  "ai.cn_disease_control.disinfection": "Disinfection and ventilation",
  "ai.cn_disease_control.reporting": "Reporting",
  "ai.cn_disease_control.family": "What families are told",
  "ai.cn_disease_control.checkNote": "What to check",

  "feature.cn_psych_crisis_plan": "Psychological crisis plans",
  "ai.cn_psych_crisis_plan.about":
    "Drafts the school's plan for a student in crisis: the signs to notice, who does what and by when, where to refer, what to record and what to train. It never diagnoses.",
  "ai.cn_psych_crisis_plan.title": "Psychological crisis intervention plan",
  "ai.cn_psych_crisis_plan.intro":
    "The only figures are the counts of the platform's own safety alerts, which are prompts raised inside a study partner conversation. No student, no excerpt, no note.",
  "ai.cn_psych_crisis_plan.button": "Draft the plan",
  "ai.cn_psych_crisis_plan.note":
    "An AI draft. It is not a diagnosis and says nothing about any student; the local health and mental health authorities' guidance takes precedence.",
  "ai.cn_psych_crisis_plan.signs": "Signs to notice",
  "ai.cn_psych_crisis_plan.response": "Response process",
  "ai.cn_psych_crisis_plan.owner": "Who is responsible",
  "ai.cn_psych_crisis_plan.deadline": "By when",
  "ai.cn_psych_crisis_plan.referral": "Where to refer",
  "ai.cn_psych_crisis_plan.records": "Records and confidentiality",
  "ai.cn_psych_crisis_plan.training": "Training and drills",
  "ai.cn_psych_crisis_plan.checkNote": "What to check",
  "ai.cn_psych_crisis_plan.fact.alertTotal": "Safety alerts in the period",
  "ai.cn_psych_crisis_plan.fact.alertHigh": "Of them, high severity",
  "ai.cn_psych_crisis_plan.fact.alertUnresolved": "Not yet resolved",
};

export const cnWellbeing = {
  en,
  es: {
    "feature.cn_emergency_plan": "Planes de emergencia",
    "ai.cn_emergency_plan.about":
      "Redacta el plan de respuesta para un tipo de emergencia: los pasos con el puesto responsable de cada uno, la evacuación, los avisos, los simulacros y los contactos. La escuela lo contrasta con su propio plan y con las indicaciones de la autoridad local de emergencias.",
    "ai.cn_emergency_plan.title": "Plan de respuesta a emergencias",
    "ai.cn_emergency_plan.intro":
      "Elija el tipo de suceso. El borrador nombra puestos y nunca personas, y deja los teléfonos de la escuela para que alguien los complete.",
    "ai.cn_emergency_plan.button": "Redactar el plan",
    "ai.cn_emergency_plan.note":
      "Borrador de IA. Antes de usarlo, contrástelo con las indicaciones de la autoridad local de emergencias y con el plan propio de la escuela.",
    "ai.cn_emergency_plan.input.scenario.火灾": "Incendio",
    "ai.cn_emergency_plan.input.scenario.地震": "Terremoto",
    "ai.cn_emergency_plan.input.scenario.食物中毒": "Intoxicación alimentaria",
    "ai.cn_emergency_plan.input.scenario.踩踏": "Aglomeración con pisotones",
    "ai.cn_emergency_plan.input.scenario.极端天气": "Meteorología adversa",
    "ai.cn_emergency_plan.input.scenario.传染病疫情": "Brote de enfermedad infecciosa",
    "ai.cn_emergency_plan.input.scenario.校园伤害事件": "Lesión o violencia en el centro",
    "ai.cn_emergency_plan.input.scenario.其他": "Otro",
    "ai.cn_emergency_plan.response": "Pasos de respuesta",
    "ai.cn_emergency_plan.owner": "Puesto responsable",
    "ai.cn_emergency_plan.deadline": "Plazo",
    "ai.cn_emergency_plan.action": "Qué hacer",
    "ai.cn_emergency_plan.evacuation": "Evacuación y escena",
    "ai.cn_emergency_plan.reporting": "Avisos",
    "ai.cn_emergency_plan.drill": "Simulacros",
    "ai.cn_emergency_plan.contacts": "Contactos",
    "ai.cn_emergency_plan.checkNote": "Qué comprobar",

    "feature.cn_food_safety": "Seguridad alimentaria y nutrición",
    "ai.cn_food_safety.about":
      "Revisa un menú, o una duda sobre la comida, en cuanto a nutrición y seguridad alimentaria, y propone qué cambiar en la cocina. Deciden la cocina y un profesional de la nutrición.",
    "ai.cn_food_safety.title": "Revisión de seguridad alimentaria y nutrición",
    "ai.cn_food_safety.intro":
      "Pegue el menú, un plato o un día por línea, o escriba la duda. El borrador señala los tipos de alimentos que reconoce y dice lo que no puede valorar.",
    "ai.cn_food_safety.button": "Revisar el menú",
    "ai.cn_food_safety.note":
      "Borrador de IA. Contrástelo con los requisitos de las autoridades locales de supervisión del mercado y de salud, y pida a un profesional de la nutrición que revise el menú.",
    "ai.cn_food_safety.menuHint": "Un plato o un día por línea. También puede escribir una duda en lugar de un menú.",
    "ai.cn_food_safety.opinion": "Valoración general",
    "ai.cn_food_safety.nutrition": "Nutrición",
    "ai.cn_food_safety.safety": "Puntos de seguridad alimentaria",
    "ai.cn_food_safety.improvements": "Qué cambiar",
    "ai.cn_food_safety.checkNote": "Qué comprobar",

    "feature.cn_disease_control": "Control de enfermedades infecciosas",
    "ai.cn_disease_control.about":
      "Redacta las medidas para una enfermedad o un brote, por etapas, con la medida escolar en que se apoya cada una, los controles matinales, la desinfección, los avisos y lo que se dice a las familias. Decide la autoridad sanitaria.",
    "ai.cn_disease_control.title": "Control de enfermedades infecciosas",
    "ai.cn_disease_control.intro":
      "Escriba la enfermedad o la situación. El borrador nombra las medidas con palabras y deja las frecuencias y los plazos a la autoridad sanitaria local.",
    "ai.cn_disease_control.button": "Redactar las medidas",
    "ai.cn_disease_control.note":
      "Borrador de IA. Las instrucciones de la autoridad sanitaria local prevalecen, y la escuela informa al CDC y a la oficina de educación.",
    "ai.cn_disease_control.measures": "Medidas por etapa",
    "ai.cn_disease_control.measure": "Qué hacer",
    "ai.cn_disease_control.basis": "En qué se apoya",
    "ai.cn_disease_control.morningCheck": "Controles matinales y seguimiento de ausencias",
    "ai.cn_disease_control.disinfection": "Desinfección y ventilación",
    "ai.cn_disease_control.reporting": "Avisos",
    "ai.cn_disease_control.family": "Lo que se dice a las familias",
    "ai.cn_disease_control.checkNote": "Qué comprobar",

    "feature.cn_psych_crisis_plan": "Planes de crisis psicológica",
    "ai.cn_psych_crisis_plan.about":
      "Redacta el plan de la escuela para un estudiante en crisis: las señales que conviene observar, quién hace qué y en qué plazo, adónde derivar, qué registrar y qué formación dar. Nunca diagnostica.",
    "ai.cn_psych_crisis_plan.title": "Plan de intervención en crisis psicológicas",
    "ai.cn_psych_crisis_plan.intro":
      "Las únicas cifras son los recuentos de las alertas de seguridad de la propia plataforma, que son avisos surgidos dentro de una conversación con el compañero de estudio. Sin estudiantes, sin extractos, sin notas.",
    "ai.cn_psych_crisis_plan.button": "Redactar el plan",
    "ai.cn_psych_crisis_plan.note":
      "Borrador de IA. No es un diagnóstico y no dice nada de ningún estudiante; prevalecen las indicaciones de las autoridades locales de salud y de salud mental.",
    "ai.cn_psych_crisis_plan.signs": "Señales que conviene observar",
    "ai.cn_psych_crisis_plan.response": "Proceso de respuesta",
    "ai.cn_psych_crisis_plan.owner": "Puesto responsable",
    "ai.cn_psych_crisis_plan.deadline": "Plazo",
    "ai.cn_psych_crisis_plan.referral": "Adónde derivar",
    "ai.cn_psych_crisis_plan.records": "Registros y confidencialidad",
    "ai.cn_psych_crisis_plan.training": "Formación y simulacros",
    "ai.cn_psych_crisis_plan.checkNote": "Qué comprobar",
    "ai.cn_psych_crisis_plan.fact.alertTotal": "Alertas de seguridad en el periodo",
    "ai.cn_psych_crisis_plan.fact.alertHigh": "De ellas, de gravedad alta",
    "ai.cn_psych_crisis_plan.fact.alertUnresolved": "Sin resolver aún",
  } as Record<keyof typeof en, string>,
  zh: {
    "feature.cn_emergency_plan": "突发事件应急预案",
    "ai.cn_emergency_plan.about":
      "针对一种突发事件起草应急预案：分步骤的响应流程、疏散、报告、演练和通讯录。使用前由学校对照现行预案和当地应急管理部门的指导意见核对。",
    "ai.cn_emergency_plan.title": "突发事件应急预案",
    "ai.cn_emergency_plan.intro": "选择事件类型。草稿只写岗位，不写姓名；学校的电话留给填写的人补上。",
    "ai.cn_emergency_plan.button": "起草预案",
    "ai.cn_emergency_plan.note": "AI 草稿。使用前须对照当地应急管理部门的指导意见和学校现行预案核对。",
    "ai.cn_emergency_plan.input.scenario.火灾": "火灾",
    "ai.cn_emergency_plan.input.scenario.地震": "地震",
    "ai.cn_emergency_plan.input.scenario.食物中毒": "食物中毒",
    "ai.cn_emergency_plan.input.scenario.踩踏": "踩踏",
    "ai.cn_emergency_plan.input.scenario.极端天气": "极端天气",
    "ai.cn_emergency_plan.input.scenario.传染病疫情": "传染病疫情",
    "ai.cn_emergency_plan.input.scenario.校园伤害事件": "校园伤害事件",
    "ai.cn_emergency_plan.input.scenario.其他": "其他",
    "ai.cn_emergency_plan.response": "响应流程",
    "ai.cn_emergency_plan.owner": "负责岗位",
    "ai.cn_emergency_plan.deadline": "完成时限",
    "ai.cn_emergency_plan.action": "具体做法",
    "ai.cn_emergency_plan.evacuation": "疏散与现场处置",
    "ai.cn_emergency_plan.reporting": "报告",
    "ai.cn_emergency_plan.drill": "演练",
    "ai.cn_emergency_plan.contacts": "通讯录",
    "ai.cn_emergency_plan.checkNote": "核对提示",

    "feature.cn_food_safety": "食品安全与营养",
    "ai.cn_food_safety.about":
      "审阅菜单或食品安全方面的疑问，给出营养搭配、食品安全要点和厨房的改进建议。由食堂和营养师决定。",
    "ai.cn_food_safety.title": "食品安全与营养审阅",
    "ai.cn_food_safety.intro":
      "粘贴菜单，每行一道菜或一天，也可以写明您担心的具体问题。草稿会指出能识别的食物种类，并说明哪些无法判断。",
    "ai.cn_food_safety.button": "审阅菜单",
    "ai.cn_food_safety.note": "AI 草稿。须对照当地市场监督管理和卫生健康部门的要求核对，并由营养师审阅菜单。",
    "ai.cn_food_safety.menuHint": "每行一道菜或一天；也可以不写菜单，直接写您担心的问题。",
    "ai.cn_food_safety.opinion": "总体意见",
    "ai.cn_food_safety.nutrition": "营养搭配",
    "ai.cn_food_safety.safety": "食品安全要点",
    "ai.cn_food_safety.improvements": "改进建议",
    "ai.cn_food_safety.checkNote": "核对提示",

    "feature.cn_disease_control": "传染病防控",
    "ai.cn_disease_control.about":
      "针对一种疾病或一起疫情，按阶段起草防控措施，写明每条措施依据的学校日常工作，以及晨午检、消毒、报告和家校沟通。由卫生健康部门决定。",
    "ai.cn_disease_control.title": "传染病防控方案",
    "ai.cn_disease_control.intro": "填写疾病或具体情况。草稿只写措施名称，频次和时限以当地卫生健康部门的要求为准。",
    "ai.cn_disease_control.button": "起草方案",
    "ai.cn_disease_control.note": "AI 草稿。当地卫生健康部门的指令优先；学校发现疫情按规定向疾控中心和教育局报告。",
    "ai.cn_disease_control.measures": "分阶段措施",
    "ai.cn_disease_control.measure": "具体做法",
    "ai.cn_disease_control.basis": "依据",
    "ai.cn_disease_control.morningCheck": "晨午检与因病缺勤追踪",
    "ai.cn_disease_control.disinfection": "消毒通风",
    "ai.cn_disease_control.reporting": "报告",
    "ai.cn_disease_control.family": "家校沟通",
    "ai.cn_disease_control.checkNote": "核对提示",

    "feature.cn_psych_crisis_plan": "心理危机干预预案",
    "ai.cn_psych_crisis_plan.about":
      "起草学校的学生心理危机干预预案：需要关注的信号、谁在多长时间内做什么、转介渠道、记录和培训。不做诊断。",
    "ai.cn_psych_crisis_plan.title": "心理危机干预预案",
    "ai.cn_psych_crisis_plan.intro":
      "草稿只使用平台自身的安全预警数量，这些预警是学习伙伴对话中触发的提示。不含学生、对话内容和处理记录。",
    "ai.cn_psych_crisis_plan.button": "起草预案",
    "ai.cn_psych_crisis_plan.note": "AI 草稿。不是诊断，也不对任何学生作出判断；当地卫生健康和精神卫生部门的指导优先。",
    "ai.cn_psych_crisis_plan.signs": "需要关注的信号",
    "ai.cn_psych_crisis_plan.response": "响应流程",
    "ai.cn_psych_crisis_plan.owner": "负责岗位",
    "ai.cn_psych_crisis_plan.deadline": "完成时限",
    "ai.cn_psych_crisis_plan.referral": "转介渠道",
    "ai.cn_psych_crisis_plan.records": "记录与保密",
    "ai.cn_psych_crisis_plan.training": "培训与演练",
    "ai.cn_psych_crisis_plan.checkNote": "核对提示",
    "ai.cn_psych_crisis_plan.fact.alertTotal": "统计期内预警总数",
    "ai.cn_psych_crisis_plan.fact.alertHigh": "其中高等级",
    "ai.cn_psych_crisis_plan.fact.alertUnresolved": "尚未处理完毕",
  } as Record<keyof typeof en, string>,
};
