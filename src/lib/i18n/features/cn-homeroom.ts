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
 *
 * The topic and notes of every tool use the shared `china.input.*` labels, so
 * no input keys are needed here; `.topicHint` is the hint under the topic
 * field. The drafts themselves are always Simplified Chinese.
 */
const en = {
  "feature.cn_class_meeting": "Class meeting design",
  "ai.cn_class_meeting.about":
    "Drafts a class meeting for a topic: goals, timed stages, preparation, follow-up and cautions. The teacher decides what is run.",
  "ai.cn_class_meeting.title": "Class meeting design",
  "ai.cn_class_meeting.intro":
    "Type the theme of the meeting. The draft is built for a 35-minute meeting; change the stages to suit your class.",
  "ai.cn_class_meeting.button": "Draft the class meeting",
  "ai.cn_class_meeting.note":
    "An AI draft for the teacher only. It names no student and singles no one out; check the timing and the activities before you run it.",
  "ai.cn_class_meeting.topicHint": "For example: the first day of term, manners, honesty, gratitude, safety.",
  "ai.cn_class_meeting.goals": "Goals",
  "ai.cn_class_meeting.stages": "Stages",
  "ai.cn_class_meeting.minutes": "Minutes",
  "ai.cn_class_meeting.content": "What happens",
  "ai.cn_class_meeting.intent": "What it is for",
  "ai.cn_class_meeting.preparation": "Preparation",
  "ai.cn_class_meeting.followUp": "Follow-up",
  "ai.cn_class_meeting.cautions": "Cautions",
  "ai.cn_class_meeting.checkNote": "What to check",

  "feature.cn_flag_speech": "Flag-raising speech",
  "ai.cn_flag_speech.about":
    "Drafts a two-to-three-minute speech for the flag-raising ceremony and says how long it takes to read. The speaker decides what is said.",
  "ai.cn_flag_speech.title": "Flag-raising speech",
  "ai.cn_flag_speech.intro":
    "Type the theme of the speech. The draft is 400 to 600 characters, the length of two to three minutes at the pace a speech is read at.",
  "ai.cn_flag_speech.button": "Draft the speech",
  "ai.cn_flag_speech.note":
    "An AI draft. The words are yours to change; check the length, the tone and any fact before it is read out.",
  "ai.cn_flag_speech.topicHint": "For example: the motherland, gratitude, labour, reading, safety, the new term.",
  "ai.cn_flag_speech.speech": "Speech",
  "ai.cn_flag_speech.minutes": "Minutes",
  "ai.cn_flag_speech.closing": "Closing words",
  "ai.cn_flag_speech.checkNote": "What to check",

  "feature.cn_class_rules": "Class rules",
  "ai.cn_class_rules.about":
    "Drafts the rules a class agrees on, with what follows when one is broken, the rewards and how to put them in place. The class and the teacher decide the rules.",
  "ai.cn_class_rules.title": "Class rules",
  "ai.cn_class_rules.intro":
    "Type what the rules are about and describe the class in the notes. What follows a broken rule is always educational.",
  "ai.cn_class_rules.button": "Draft the class rules",
  "ai.cn_class_rules.note":
    "An AI draft. The rules are the class's to discuss and pass; the consequences never include corporal punishment, fines or public humiliation.",
  "ai.cn_class_rules.topicHint": "For example: class rules, break-time behaviour, homework, class duty, phones.",
  "ai.cn_class_rules.rules": "Rules",
  "ai.cn_class_rules.agreement": "What the class agrees",
  "ai.cn_class_rules.consequence": "What follows if it is broken",
  "ai.cn_class_rules.rewards": "Rewards",
  "ai.cn_class_rules.implementation": "How to put them in place",
  "ai.cn_class_rules.cautions": "Cautions",
  "ai.cn_class_rules.checkNote": "What to check",

  "feature.cn_home_visit_outline": "Home visit outline",
  "ai.cn_home_visit_outline.about":
    "Drafts what to ask and say on a home visit: the purpose, the questions, what to talk about, what to record and the cautions. The teacher decides what is asked.",
  "ai.cn_home_visit_outline.title": "Home visit outline",
  "ai.cn_home_visit_outline.intro":
    "Type why you are visiting. Make an appointment first, go with another teacher, and keep the family's privacy.",
  "ai.cn_home_visit_outline.button": "Draft the outline",
  "ai.cn_home_visit_outline.note":
    "An AI draft for the teacher only. It names no student and labels no family; keep the record where the school says it belongs.",
  "ai.cn_home_visit_outline.topicHint":
    "For example: a first visit, learning difficulties, behaviour, low mood, absence, family hardship.",
  "ai.cn_home_visit_outline.purpose": "Purpose",
  "ai.cn_home_visit_outline.questions": "Questions to ask",
  "ai.cn_home_visit_outline.talkingPoints": "What to talk about",
  "ai.cn_home_visit_outline.recordFields": "What to record",
  "ai.cn_home_visit_outline.cautions": "Cautions",
  "ai.cn_home_visit_outline.checkNote": "What to check",

  "feature.cn_bullying_lesson": "Anti-bullying lesson",
  "ai.cn_bullying_lesson.about":
    "Drafts a lesson on bullying: the signs, what a student should do, the activities, where to get help and notes for the teacher. The teacher decides what is taught.",
  "ai.cn_bullying_lesson.title": "Anti-bullying lesson",
  "ai.cn_bullying_lesson.intro":
    "Type the kind of bullying or the theme of the lesson. The draft always says where a student can get help.",
  "ai.cn_bullying_lesson.button": "Draft the lesson",
  "ai.cn_bullying_lesson.note":
    "An AI draft. Add the help channels your school actually has, and handle any real incident by the school's own procedure.",
  "ai.cn_bullying_lesson.topicHint":
    "For example: name-calling, hitting, online bullying, leaving a classmate out, taking money.",
  "ai.cn_bullying_lesson.goals": "Goals",
  "ai.cn_bullying_lesson.signs": "Signs to watch for",
  "ai.cn_bullying_lesson.steps": "What a student should do",
  "ai.cn_bullying_lesson.activities": "Stages",
  "ai.cn_bullying_lesson.content": "What happens",
  "ai.cn_bullying_lesson.channels": "Where to get help",
  "ai.cn_bullying_lesson.teacherNotes": "Notes for the teacher",
  "ai.cn_bullying_lesson.checkNote": "What to check",

  "feature.cn_mental_health_lesson": "Mental health lesson",
  "ai.cn_mental_health_lesson.about":
    "Drafts a lesson in mental health education: goals, timed activities, techniques, the signs to watch for and when to refer. It never diagnoses. The teacher decides what is run.",
  "ai.cn_mental_health_lesson.title": "Mental health lesson",
  "ai.cn_mental_health_lesson.intro":
    "Type the theme of the lesson. The draft teaches feelings and how to look after them, and always says when to turn to the school's counselling room or a professional.",
  "ai.cn_mental_health_lesson.button": "Draft the lesson",
  "ai.cn_mental_health_lesson.note":
    "An AI draft. It makes no diagnosis and says no student has a condition; have the school's counsellor look over the activities before you use them.",
  "ai.cn_mental_health_lesson.topicHint":
    "For example: managing feelings, exam nerves, friendships, confidence, setbacks, sleep.",
  "ai.cn_mental_health_lesson.goals": "Goals",
  "ai.cn_mental_health_lesson.activities": "Stages",
  "ai.cn_mental_health_lesson.minutes": "Minutes",
  "ai.cn_mental_health_lesson.content": "What happens",
  "ai.cn_mental_health_lesson.techniques": "Techniques to practise",
  "ai.cn_mental_health_lesson.signs": "Signs to watch for",
  "ai.cn_mental_health_lesson.referral": "When to refer",
  "ai.cn_mental_health_lesson.checkNote": "What to check",

  "feature.cn_safety_lesson": "Safety lesson",
  "ai.cn_safety_lesson.about":
    "Drafts a lesson on one kind of safety: the points, cases with the right action, activities and a mnemonic. The teacher checks every safety claim.",
  "ai.cn_safety_lesson.title": "Safety lesson",
  "ai.cn_safety_lesson.intro":
    "Type the kind of safety. The draft holds the kinds a school teaches and writes a general lesson for any other.",
  "ai.cn_safety_lesson.button": "Draft the lesson",
  "ai.cn_safety_lesson.note":
    "An AI draft. Check every safety claim and emergency number against what the local authority and your school currently say.",
  "ai.cn_safety_lesson.topicHint":
    "For example: road safety, fire safety, drowning, food safety, electricity, fraud, earthquakes, crowding, online safety.",
  "ai.cn_safety_lesson.goals": "Goals",
  "ai.cn_safety_lesson.points": "What students need to know",
  "ai.cn_safety_lesson.cases": "Cases",
  "ai.cn_safety_lesson.rightAction": "The right action",
  "ai.cn_safety_lesson.activities": "Activities",
  "ai.cn_safety_lesson.mnemonic": "Mnemonic",
  "ai.cn_safety_lesson.checkNote": "What to check",

  "feature.cn_labor_education": "Labour education tasks",
  "ai.cn_labor_education.about":
    "Drafts labour tasks for a class with their steps, product, criteria and safety notes, and what the family can do at home. The teacher decides what is done.",
  "ai.cn_labor_education.title": "Labour education tasks",
  "ai.cn_labor_education.intro":
    "Choose a class and type the theme. The tasks are set for the class's stage, and the safety notes are never empty.",
  "ai.cn_labor_education.button": "Draft the tasks",
  "ai.cn_labor_education.note":
    "An AI draft. Check the difficulty against your pupils and confirm every safety measure before the tools are used.",
  "ai.cn_labor_education.topicHint":
    "For example: class duty, tidying a school bag, growing plants, cooking, crafts, volunteering.",
  "ai.cn_labor_education.tasks": "Tasks",
  "ai.cn_labor_education.steps": "Steps",
  "ai.cn_labor_education.product": "What it produces",
  "ai.cn_labor_education.criteria": "How it is judged",
  "ai.cn_labor_education.safety": "Safety",
  "ai.cn_labor_education.familyLink": "What the family can do",
  "ai.cn_labor_education.checkNote": "What to check",

  "feature.cn_aesthetic_activity": "Aesthetic activity",
  "ai.cn_aesthetic_activity.about":
    "Drafts an activity in aesthetic education: the stages, what the class looks for and how the work is shown. The teacher decides what is run.",
  "ai.cn_aesthetic_activity.title": "Aesthetic activity",
  "ai.cn_aesthetic_activity.intro":
    "Choose a class and type the theme. The criteria judge the work and the taking part, never a student.",
  "ai.cn_aesthetic_activity.button": "Draft the activity",
  "ai.cn_aesthetic_activity.note":
    "An AI draft. Fit it to the space, materials and staff your school has, and ask before anything is bought or taken off site.",
  "ai.cn_aesthetic_activity.topicHint":
    "For example: calligraphy, painting, choir, opera, dance, paper-cutting, photography, recitation.",
  "ai.cn_aesthetic_activity.activities": "Stages",
  "ai.cn_aesthetic_activity.content": "What happens",
  "ai.cn_aesthetic_activity.criteria": "What to look for",
  "ai.cn_aesthetic_activity.display": "How it is shown",
  "ai.cn_aesthetic_activity.checkNote": "What to check",

  "feature.cn_culture_education": "Traditional culture education",
  "ai.cn_culture_education.about":
    "Drafts a traditional-culture activity: the theme, the works to look for, the activities and the values it carries. The teacher checks every classical reference.",
  "ai.cn_culture_education.title": "Traditional culture education",
  "ai.cn_culture_education.intro":
    "Choose a class and type the theme. The draft names works and kinds of works to look for; it never writes a quotation.",
  "ai.cn_culture_education.button": "Draft the activity",
  "ai.cn_culture_education.note":
    "An AI draft. Check every title, author, attribution and quotation against an authoritative edition before you use it.",
  "ai.cn_culture_education.topicHint":
    "For example: Spring Festival, Mid-Autumn, Dragon Boat, the solar terms, calligraphy, paper-cutting, opera, the four classic novels.",
  "ai.cn_culture_education.theme": "Theme",
  "ai.cn_culture_education.classics": "Works to look for",
  "ai.cn_culture_education.activities": "Stages",
  "ai.cn_culture_education.content": "What happens",
  "ai.cn_culture_education.values": "Values it carries",
  "ai.cn_culture_education.checkNote": "What to check",
};

export const cnHomeroom = {
  en,
  es: {
    "feature.cn_class_meeting": "Diseño de reunión de clase",
    "ai.cn_class_meeting.about":
      "Redacta una reunión de clase sobre un tema: objetivos, etapas con tiempo, preparación, seguimiento y precauciones. El maestro decide qué se hace.",
    "ai.cn_class_meeting.title": "Diseño de reunión de clase",
    "ai.cn_class_meeting.intro":
      "Escriba el tema de la reunión. El borrador está pensado para una reunión de 35 minutos; ajuste las etapas a su clase.",
    "ai.cn_class_meeting.button": "Redactar la reunión",
    "ai.cn_class_meeting.note":
      "Borrador de IA solo para el maestro. No nombra a ningún estudiante; compruebe la duración y las actividades antes de realizarla.",
    "ai.cn_class_meeting.topicHint": "Por ejemplo: primer día de curso, modales, honestidad, gratitud, seguridad.",
    "ai.cn_class_meeting.goals": "Objetivos",
    "ai.cn_class_meeting.stages": "Etapas",
    "ai.cn_class_meeting.minutes": "Minutos",
    "ai.cn_class_meeting.content": "Qué se hace",
    "ai.cn_class_meeting.intent": "Para qué sirve",
    "ai.cn_class_meeting.preparation": "Preparación",
    "ai.cn_class_meeting.followUp": "Seguimiento",
    "ai.cn_class_meeting.cautions": "Precauciones",
    "ai.cn_class_meeting.checkNote": "Qué comprobar",

    "feature.cn_flag_speech": "Discurso de izamiento de bandera",
    "ai.cn_flag_speech.about":
      "Redacta un discurso de dos o tres minutos para la ceremonia de izamiento de bandera e indica cuánto tarda en leerse. Quien habla decide qué se dice.",
    "ai.cn_flag_speech.title": "Discurso de izamiento de bandera",
    "ai.cn_flag_speech.intro":
      "Escriba el tema del discurso. El borrador tiene entre 400 y 600 caracteres, la duración de dos o tres minutos al ritmo de lectura en voz alta.",
    "ai.cn_flag_speech.button": "Redactar el discurso",
    "ai.cn_flag_speech.note":
      "Borrador de IA. Las palabras son suyas para cambiarlas; compruebe la duración, el tono y cualquier dato antes de leerlo.",
    "ai.cn_flag_speech.topicHint": "Por ejemplo: la patria, gratitud, trabajo, lectura, seguridad, el nuevo curso.",
    "ai.cn_flag_speech.speech": "Discurso",
    "ai.cn_flag_speech.minutes": "Minutos",
    "ai.cn_flag_speech.closing": "Palabras finales",
    "ai.cn_flag_speech.checkNote": "Qué comprobar",

    "feature.cn_class_rules": "Normas de clase",
    "ai.cn_class_rules.about":
      "Redacta las normas que una clase acuerda, con lo que ocurre cuando se incumplen, los premios y cómo ponerlas en práctica. La clase y el maestro deciden las normas.",
    "ai.cn_class_rules.title": "Normas de clase",
    "ai.cn_class_rules.intro":
      "Escriba de qué tratan las normas y describa la clase en las notas. Lo que sigue a una norma incumplida es siempre educativo.",
    "ai.cn_class_rules.button": "Redactar las normas",
    "ai.cn_class_rules.note":
      "Borrador de IA. Las normas las debate y aprueba la clase; las consecuencias nunca incluyen castigos corporales, multas ni humillación pública.",
    "ai.cn_class_rules.topicHint": "Por ejemplo: normas de clase, comportamiento en el recreo, tareas, limpieza, móviles.",
    "ai.cn_class_rules.rules": "Normas",
    "ai.cn_class_rules.agreement": "Lo que la clase acuerda",
    "ai.cn_class_rules.consequence": "Qué ocurre si se incumple",
    "ai.cn_class_rules.rewards": "Premios",
    "ai.cn_class_rules.implementation": "Cómo ponerlas en práctica",
    "ai.cn_class_rules.cautions": "Precauciones",
    "ai.cn_class_rules.checkNote": "Qué comprobar",

    "feature.cn_home_visit_outline": "Guion de visita domiciliaria",
    "ai.cn_home_visit_outline.about":
      "Redacta qué preguntar y qué decir en una visita domiciliaria: el propósito, las preguntas, los puntos a tratar, qué registrar y las precauciones. El maestro decide qué se pregunta.",
    "ai.cn_home_visit_outline.title": "Guion de visita domiciliaria",
    "ai.cn_home_visit_outline.intro":
      "Escriba el motivo de la visita. Concierte antes una cita, acuda con otro docente y proteja la privacidad de la familia.",
    "ai.cn_home_visit_outline.button": "Redactar el guion",
    "ai.cn_home_visit_outline.note":
      "Borrador de IA solo para el maestro. No nombra a ningún estudiante ni etiqueta a ninguna familia; guarde el registro donde indique el centro.",
    "ai.cn_home_visit_outline.topicHint":
      "Por ejemplo: primera visita, dificultades de aprendizaje, conducta, ánimo bajo, ausencias, dificultades familiares.",
    "ai.cn_home_visit_outline.purpose": "Propósito",
    "ai.cn_home_visit_outline.questions": "Preguntas",
    "ai.cn_home_visit_outline.talkingPoints": "Qué tratar",
    "ai.cn_home_visit_outline.recordFields": "Qué registrar",
    "ai.cn_home_visit_outline.cautions": "Precauciones",
    "ai.cn_home_visit_outline.checkNote": "Qué comprobar",

    "feature.cn_bullying_lesson": "Clase contra el acoso",
    "ai.cn_bullying_lesson.about":
      "Redacta una clase sobre el acoso: las señales, qué debe hacer un estudiante, las actividades, dónde pedir ayuda y notas para el maestro. El maestro decide qué se enseña.",
    "ai.cn_bullying_lesson.title": "Clase contra el acoso",
    "ai.cn_bullying_lesson.intro":
      "Escriba el tipo de acoso o el tema de la clase. El borrador siempre indica dónde puede pedir ayuda un estudiante.",
    "ai.cn_bullying_lesson.button": "Redactar la clase",
    "ai.cn_bullying_lesson.note":
      "Borrador de IA. Añada los canales de ayuda que su centro tiene de verdad y trate cualquier caso real según el procedimiento del centro.",
    "ai.cn_bullying_lesson.topicHint":
      "Por ejemplo: apodos, golpes, acoso en línea, excluir a un compañero, pedir dinero.",
    "ai.cn_bullying_lesson.goals": "Objetivos",
    "ai.cn_bullying_lesson.signs": "Señales a las que estar atento",
    "ai.cn_bullying_lesson.steps": "Qué debe hacer un estudiante",
    "ai.cn_bullying_lesson.activities": "Etapas",
    "ai.cn_bullying_lesson.content": "Qué se hace",
    "ai.cn_bullying_lesson.channels": "Dónde pedir ayuda",
    "ai.cn_bullying_lesson.teacherNotes": "Notas para el maestro",
    "ai.cn_bullying_lesson.checkNote": "Qué comprobar",

    "feature.cn_mental_health_lesson": "Clase de salud mental",
    "ai.cn_mental_health_lesson.about":
      "Redacta una clase de educación para la salud mental: objetivos, actividades con tiempo, técnicas, señales a las que estar atento y cuándo derivar. Nunca diagnostica. El maestro decide qué se hace.",
    "ai.cn_mental_health_lesson.title": "Clase de salud mental",
    "ai.cn_mental_health_lesson.intro":
      "Escriba el tema de la clase. El borrador enseña las emociones y cómo cuidarlas, y siempre dice cuándo acudir al gabinete de orientación del centro o a un profesional.",
    "ai.cn_mental_health_lesson.button": "Redactar la clase",
    "ai.cn_mental_health_lesson.note":
      "Borrador de IA. No diagnostica ni afirma que ningún estudiante tenga un trastorno; pida al orientador del centro que revise las actividades.",
    "ai.cn_mental_health_lesson.topicHint":
      "Por ejemplo: manejo de emociones, nervios ante los exámenes, amistades, confianza, fracasos, sueño.",
    "ai.cn_mental_health_lesson.goals": "Objetivos",
    "ai.cn_mental_health_lesson.activities": "Etapas",
    "ai.cn_mental_health_lesson.minutes": "Minutos",
    "ai.cn_mental_health_lesson.content": "Qué se hace",
    "ai.cn_mental_health_lesson.techniques": "Técnicas para practicar",
    "ai.cn_mental_health_lesson.signs": "Señales a las que estar atento",
    "ai.cn_mental_health_lesson.referral": "Cuándo derivar",
    "ai.cn_mental_health_lesson.checkNote": "Qué comprobar",

    "feature.cn_safety_lesson": "Clase de seguridad",
    "ai.cn_safety_lesson.about":
      "Redacta una clase sobre un tipo de seguridad: los puntos, casos con la actuación correcta, actividades y una regla mnemotécnica. El maestro comprueba cada afirmación de seguridad.",
    "ai.cn_safety_lesson.title": "Clase de seguridad",
    "ai.cn_safety_lesson.intro":
      "Escriba el tipo de seguridad. El borrador incluye los que se trabajan en un centro y redacta una clase general para cualquier otro.",
    "ai.cn_safety_lesson.button": "Redactar la clase",
    "ai.cn_safety_lesson.note":
      "Borrador de IA. Compruebe cada afirmación de seguridad y cada teléfono de emergencia con lo que dicen hoy la autoridad local y su centro.",
    "ai.cn_safety_lesson.topicHint":
      "Por ejemplo: seguridad vial, incendios, ahogamientos, alimentos, electricidad, estafas, terremotos, aglomeraciones, seguridad en línea.",
    "ai.cn_safety_lesson.goals": "Objetivos",
    "ai.cn_safety_lesson.points": "Lo que hay que saber",
    "ai.cn_safety_lesson.cases": "Casos",
    "ai.cn_safety_lesson.rightAction": "La actuación correcta",
    "ai.cn_safety_lesson.activities": "Actividades",
    "ai.cn_safety_lesson.mnemonic": "Regla mnemotécnica",
    "ai.cn_safety_lesson.checkNote": "Qué comprobar",

    "feature.cn_labor_education": "Tareas de educación para el trabajo",
    "ai.cn_labor_education.about":
      "Redacta tareas de trabajo para una clase con sus pasos, su producto, sus criterios y sus notas de seguridad, y qué puede hacer la familia en casa. El maestro decide qué se hace.",
    "ai.cn_labor_education.title": "Tareas de educación para el trabajo",
    "ai.cn_labor_education.intro":
      "Elija una clase y escriba el tema. Las tareas se ajustan a la etapa de la clase y las notas de seguridad nunca están vacías.",
    "ai.cn_labor_education.button": "Redactar las tareas",
    "ai.cn_labor_education.note":
      "Borrador de IA. Ajuste la dificultad a su alumnado y confirme cada medida de seguridad antes de usar las herramientas.",
    "ai.cn_labor_education.topicHint":
      "Por ejemplo: limpieza del aula, ordenar la mochila, cultivar plantas, cocinar, manualidades, voluntariado.",
    "ai.cn_labor_education.tasks": "Tareas",
    "ai.cn_labor_education.steps": "Pasos",
    "ai.cn_labor_education.product": "Qué produce",
    "ai.cn_labor_education.criteria": "Cómo se valora",
    "ai.cn_labor_education.safety": "Seguridad",
    "ai.cn_labor_education.familyLink": "Qué puede hacer la familia",
    "ai.cn_labor_education.checkNote": "Qué comprobar",

    "feature.cn_aesthetic_activity": "Actividad de educación estética",
    "ai.cn_aesthetic_activity.about":
      "Redacta una actividad de educación estética: las etapas, en qué fijarse y cómo se muestra el trabajo. El maestro decide qué se hace.",
    "ai.cn_aesthetic_activity.title": "Actividad de educación estética",
    "ai.cn_aesthetic_activity.intro":
      "Elija una clase y escriba el tema. Los criterios valoran el trabajo y la participación, nunca al estudiante.",
    "ai.cn_aesthetic_activity.button": "Redactar la actividad",
    "ai.cn_aesthetic_activity.note":
      "Borrador de IA. Ajústela al espacio, los materiales y el personal de su centro, y pida permiso antes de comprar o salir del centro.",
    "ai.cn_aesthetic_activity.topicHint":
      "Por ejemplo: caligrafía, pintura, coro, ópera, danza, recorte de papel, fotografía, recitación.",
    "ai.cn_aesthetic_activity.activities": "Etapas",
    "ai.cn_aesthetic_activity.content": "Qué se hace",
    "ai.cn_aesthetic_activity.criteria": "En qué fijarse",
    "ai.cn_aesthetic_activity.display": "Cómo se muestra",
    "ai.cn_aesthetic_activity.checkNote": "Qué comprobar",

    "feature.cn_culture_education": "Educación en cultura tradicional",
    "ai.cn_culture_education.about":
      "Redacta una actividad de cultura tradicional: el tema, las obras que hay que buscar, las actividades y los valores que transmite. El maestro comprueba cada referencia clásica.",
    "ai.cn_culture_education.title": "Educación en cultura tradicional",
    "ai.cn_culture_education.intro":
      "Elija una clase y escriba el tema. El borrador nombra obras y tipos de obras que hay que buscar; nunca escribe una cita.",
    "ai.cn_culture_education.button": "Redactar la actividad",
    "ai.cn_culture_education.note":
      "Borrador de IA. Compruebe cada título, autor, atribución y cita con una edición autorizada antes de usarlo.",
    "ai.cn_culture_education.topicHint":
      "Por ejemplo: Fiesta de Primavera, Medio Otoño, Barco del Dragón, los términos solares, caligrafía, recorte de papel, ópera, las cuatro novelas clásicas.",
    "ai.cn_culture_education.theme": "Tema",
    "ai.cn_culture_education.classics": "Obras que buscar",
    "ai.cn_culture_education.activities": "Etapas",
    "ai.cn_culture_education.content": "Qué se hace",
    "ai.cn_culture_education.values": "Valores que transmite",
    "ai.cn_culture_education.checkNote": "Qué comprobar",
  } as Record<keyof typeof en, string>,
  zh: {
    "feature.cn_class_meeting": "主题班会设计",
    "ai.cn_class_meeting.about": "围绕一个主题起草班会设计：目标、分环节的安排、会前准备、会后跟进和注意事项。由教师决定采用哪些内容。",
    "ai.cn_class_meeting.title": "主题班会设计",
    "ai.cn_class_meeting.intro": "填写班会主题。草稿按 35 分钟的班会设计，可以按本班情况调整各环节。",
    "ai.cn_class_meeting.button": "起草班会设计",
    "ai.cn_class_meeting.note": "AI 草稿，只供教师查看。草稿不点名任何学生；使用前请核对时长和活动内容。",
    "ai.cn_class_meeting.topicHint": "例如：开学第一课、文明礼仪、诚信、感恩、安全。",
    "ai.cn_class_meeting.goals": "班会目标",
    "ai.cn_class_meeting.stages": "班会环节",
    "ai.cn_class_meeting.minutes": "分钟",
    "ai.cn_class_meeting.content": "具体做什么",
    "ai.cn_class_meeting.intent": "这个环节的意图",
    "ai.cn_class_meeting.preparation": "会前准备",
    "ai.cn_class_meeting.followUp": "会后跟进",
    "ai.cn_class_meeting.cautions": "注意事项",
    "ai.cn_class_meeting.checkNote": "核对提示",

    "feature.cn_flag_speech": "国旗下讲话",
    "ai.cn_flag_speech.about": "起草一篇两到三分钟的国旗下讲话，并估算朗读时长。由讲话人决定讲什么。",
    "ai.cn_flag_speech.title": "国旗下讲话",
    "ai.cn_flag_speech.intro": "填写讲话主题。草稿约 400 到 600 字，按讲话的语速约两到三分钟。",
    "ai.cn_flag_speech.button": "起草讲话",
    "ai.cn_flag_speech.note": "AI 草稿。文字由您自行修改；念出之前请核对时长、语气和其中的事实。",
    "ai.cn_flag_speech.topicHint": "例如：热爱祖国、感恩、劳动、读书、安全、新学期。",
    "ai.cn_flag_speech.speech": "讲话正文",
    "ai.cn_flag_speech.minutes": "时长（分钟）",
    "ai.cn_flag_speech.closing": "结束语",
    "ai.cn_flag_speech.checkNote": "核对提示",

    "feature.cn_class_rules": "班级公约",
    "ai.cn_class_rules.about": "起草班级公约：条款、约定、违反时的处理、奖励和实施办法。由全班和教师共同决定。",
    "ai.cn_class_rules.title": "班级公约",
    "ai.cn_class_rules.intro": "填写公约的侧重点，并在备注里描述班级情况。违反公约的处理办法始终是教育性的。",
    "ai.cn_class_rules.button": "起草班级公约",
    "ai.cn_class_rules.note": "AI 草稿。公约须由全班讨论通过；处理办法不含体罚、罚款和公开羞辱。",
    "ai.cn_class_rules.topicHint": "例如：班级公约、课间纪律、作业、值日、手机使用。",
    "ai.cn_class_rules.rules": "公约条款",
    "ai.cn_class_rules.agreement": "全班约定",
    "ai.cn_class_rules.consequence": "违反时的处理",
    "ai.cn_class_rules.rewards": "奖励办法",
    "ai.cn_class_rules.implementation": "实施办法",
    "ai.cn_class_rules.cautions": "注意事项",
    "ai.cn_class_rules.checkNote": "核对提示",

    "feature.cn_home_visit_outline": "家访提纲",
    "ai.cn_home_visit_outline.about": "起草家访提纲：目的、要问的问题、要谈的要点、记录项目和注意事项。由教师决定问什么。",
    "ai.cn_home_visit_outline.title": "家访提纲",
    "ai.cn_home_visit_outline.intro": "填写家访的原因。家访前请先预约，尽量两位教师同行，并保护家庭隐私。",
    "ai.cn_home_visit_outline.button": "起草家访提纲",
    "ai.cn_home_visit_outline.note": "AI 草稿，只供教师查看。草稿不点名任何学生，不给任何家庭贴标签；记录请按学校规定妥善保管。",
    "ai.cn_home_visit_outline.topicHint": "例如：开学普访、学习困难、行为习惯、情绪状态、缺席、家庭困难。",
    "ai.cn_home_visit_outline.purpose": "家访目的",
    "ai.cn_home_visit_outline.questions": "要问的问题",
    "ai.cn_home_visit_outline.talkingPoints": "要谈的要点",
    "ai.cn_home_visit_outline.recordFields": "记录项目",
    "ai.cn_home_visit_outline.cautions": "注意事项",
    "ai.cn_home_visit_outline.checkNote": "核对提示",

    "feature.cn_bullying_lesson": "防欺凌教育",
    "ai.cn_bullying_lesson.about": "起草防欺凌教育课：表现、学生的做法、活动环节、求助渠道和教师提醒。由教师决定教什么。",
    "ai.cn_bullying_lesson.title": "防欺凌教育",
    "ai.cn_bullying_lesson.intro": "填写欺凌的种类或课程主题。草稿始终写明学生可以向哪里求助。",
    "ai.cn_bullying_lesson.button": "起草教育课",
    "ai.cn_bullying_lesson.note": "AI 草稿。请补充本校实际设置的求助渠道；遇到具体事件，请按学校的规定和程序处理。",
    "ai.cn_bullying_lesson.topicHint": "例如：起外号、推搡打架、网络欺凌、孤立同学、索要财物。",
    "ai.cn_bullying_lesson.goals": "教学目标",
    "ai.cn_bullying_lesson.signs": "需要留意的表现",
    "ai.cn_bullying_lesson.steps": "学生应该怎么做",
    "ai.cn_bullying_lesson.activities": "课堂环节",
    "ai.cn_bullying_lesson.content": "具体做什么",
    "ai.cn_bullying_lesson.channels": "求助渠道",
    "ai.cn_bullying_lesson.teacherNotes": "给教师的提醒",
    "ai.cn_bullying_lesson.checkNote": "核对提示",

    "feature.cn_mental_health_lesson": "心理健康教育课",
    "ai.cn_mental_health_lesson.about": "起草心理健康教育课：目标、分环节的活动、调节方法、需要关注的表现和转介时机。不作任何诊断。由教师决定采用哪些内容。",
    "ai.cn_mental_health_lesson.title": "心理健康教育课",
    "ai.cn_mental_health_lesson.intro": "填写课程主题。草稿教的是情绪和如何照顾自己，并始终写明何时应联系学校心理辅导室或专业人员。",
    "ai.cn_mental_health_lesson.button": "起草教育课",
    "ai.cn_mental_health_lesson.note": "AI 草稿。草稿不作诊断，也不说任何学生患有某种疾病；使用前请心理辅导老师审阅活动内容。",
    "ai.cn_mental_health_lesson.topicHint": "例如：情绪管理、考试焦虑、同伴交往、自信、挫折、睡眠。",
    "ai.cn_mental_health_lesson.goals": "教学目标",
    "ai.cn_mental_health_lesson.activities": "课堂环节",
    "ai.cn_mental_health_lesson.minutes": "分钟",
    "ai.cn_mental_health_lesson.content": "具体做什么",
    "ai.cn_mental_health_lesson.techniques": "可以练习的方法",
    "ai.cn_mental_health_lesson.signs": "需要关注的表现",
    "ai.cn_mental_health_lesson.referral": "何时转介",
    "ai.cn_mental_health_lesson.checkNote": "核对提示",

    "feature.cn_safety_lesson": "安全教育课",
    "ai.cn_safety_lesson.about": "起草某一类安全的教育课：知识点、情境与正确做法、活动和口诀。由教师核对每一条安全知识。",
    "ai.cn_safety_lesson.title": "安全教育课",
    "ai.cn_safety_lesson.intro": "填写安全的种类。草稿收录了学校常讲的几类，其他主题会写成通用课。",
    "ai.cn_safety_lesson.button": "起草安全课",
    "ai.cn_safety_lesson.note": "AI 草稿。请对照当地主管部门和学校最新发布的安全提示，核对每一条安全知识和应急电话。",
    "ai.cn_safety_lesson.topicHint": "例如：交通安全、消防安全、防溺水、食品安全、用电安全、防诈骗、地震、踩踏、网络安全。",
    "ai.cn_safety_lesson.goals": "教学目标",
    "ai.cn_safety_lesson.points": "必须知道的知识",
    "ai.cn_safety_lesson.cases": "情境案例",
    "ai.cn_safety_lesson.rightAction": "正确做法",
    "ai.cn_safety_lesson.activities": "课堂活动",
    "ai.cn_safety_lesson.mnemonic": "记忆口诀",
    "ai.cn_safety_lesson.checkNote": "核对提示",

    "feature.cn_labor_education": "劳动教育任务",
    "ai.cn_labor_education.about": "为一个班级起草劳动任务：步骤、成果、评价要点和安全要求，以及家里可以怎样配合。由教师决定做什么。",
    "ai.cn_labor_education.title": "劳动教育任务",
    "ai.cn_labor_education.intro": "选择班级并填写主题。任务按班级学段设计，安全要求不会为空。",
    "ai.cn_labor_education.button": "起草劳动任务",
    "ai.cn_labor_education.note": "AI 草稿。请结合学生实际调整难度，并在使用工具前逐一确认安全措施。",
    "ai.cn_labor_education.topicHint": "例如：教室值日、整理书包、种植养护、学做家常菜、手工制作、社区服务。",
    "ai.cn_labor_education.tasks": "劳动任务",
    "ai.cn_labor_education.steps": "步骤",
    "ai.cn_labor_education.product": "成果",
    "ai.cn_labor_education.criteria": "评价要点",
    "ai.cn_labor_education.safety": "安全要求",
    "ai.cn_labor_education.familyLink": "家里的配合",
    "ai.cn_labor_education.checkNote": "核对提示",

    "feature.cn_aesthetic_activity": "美育活动",
    "ai.cn_aesthetic_activity.about": "起草美育活动：活动环节、评价要点和展示方式。由教师决定开展什么。",
    "ai.cn_aesthetic_activity.title": "美育活动",
    "ai.cn_aesthetic_activity.intro": "选择班级并填写主题。评价要点针对作品和参与情况，不针对学生本人。",
    "ai.cn_aesthetic_activity.button": "起草美育活动",
    "ai.cn_aesthetic_activity.note": "AI 草稿。请结合本校的场地、器材和师资调整；购买材料或校外活动请先按学校规定报批。",
    "ai.cn_aesthetic_activity.topicHint": "例如：书法、绘画、合唱、戏曲、舞蹈、剪纸、摄影、朗诵。",
    "ai.cn_aesthetic_activity.activities": "活动环节",
    "ai.cn_aesthetic_activity.content": "具体做什么",
    "ai.cn_aesthetic_activity.criteria": "评价要点",
    "ai.cn_aesthetic_activity.display": "成果展示",
    "ai.cn_aesthetic_activity.checkNote": "核对提示",

    "feature.cn_culture_education": "中华优秀传统文化教育",
    "ai.cn_culture_education.about": "起草传统文化教育活动：主题、要查找的作品、活动环节和蕴含的价值。由教师核对每一处经典引用。",
    "ai.cn_culture_education.title": "中华优秀传统文化教育",
    "ai.cn_culture_education.intro": "选择班级并填写主题。草稿只写要查找的作品和资料的种类，不写出任何原文。",
    "ai.cn_culture_education.button": "起草教育活动",
    "ai.cn_culture_education.note": "AI 草稿。使用前请对照权威版本核对每一处作品名称、作者、出处和引文。",
    "ai.cn_culture_education.topicHint": "例如：春节、中秋、端午、二十四节气、书法、剪纸、京剧、四大名著。",
    "ai.cn_culture_education.theme": "主题",
    "ai.cn_culture_education.classics": "要查找的作品和资料",
    "ai.cn_culture_education.activities": "活动环节",
    "ai.cn_culture_education.content": "具体做什么",
    "ai.cn_culture_education.values": "蕴含的价值",
    "ai.cn_culture_education.checkNote": "核对提示",
  } as Record<keyof typeof en, string>,
};
