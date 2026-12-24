/**
 * Interface words for the AI agents. English is the source of truth; the
 * other two dictionaries must define every key.
 *
 * The drafts an agent produces are written in the language of the school's
 * system, whichever language the interface is read in. These words are the
 * interface's own.
 */
const en = {
  "nav.agents": "AI agents",

  "agents.hub.title": "AI agents",
  "agents.hub.intro":
    "An agent takes a goal and a model calls the school's drafting tools, choosing which to use from what each draft says; every draft is checked against the school's rules. It stops with a pack for you to review. It sends, saves and publishes nothing on its own: anything it proposes, you approve.",
  "agents.hub.runs": "Your recent runs",
  "agents.hub.noRuns": "No runs yet.",
  "agents.hub.steps": "{count} steps",
  "agents.hub.back": "All agents",
  "agents.hub.reads": "What it reads",
  "agents.hub.proposes": "What it may propose",
  "agents.hub.stepsLabel": "Tools it may call",
  "agents.start": "Start the agent",

  "agents.lesson_prep.title": "Lesson preparation",
  "agents.lesson_prep.intro":
    "Give a topic and a class. The agent aligns the topic with the curriculum standards, sets the objectives, finds the key points, designs the lesson to the period and drafts tiered homework.",
  "agents.lesson_prep.reads":
    "The class's subject, grade and stage, the length of the period and the homework limit. No student.",
  "agents.lesson_prep.proposes": "Nothing. It only drafts.",

  "agents.assignment_review.title": "Assignment review",
  "agents.assignment_review.intro":
    "Pick an assignment the class has turned in. The agent analyses the marks, plans the lesson that goes over the work and, when a question was widely missed, looks at why and drafts practice on it.",
  "agents.assignment_review.reads":
    "The assignment's questions and the class's marks, worked out by rule. No student's name and no student's answer.",
  "agents.assignment_review.proposes": "Nothing. It only drafts.",

  "agents.exam_prep.title": "Exam preparation",
  "agents.exam_prep.intro":
    "Give the scope of an exam. The agent drafts the blueprint, the structure of the paper, the revision plan and a session on exam stress.",
  "agents.exam_prep.reads": "The class's subject, grade and stage, and the length of the exam. No student.",
  "agents.exam_prep.proposes": "Nothing. It only drafts.",

  "agents.family_outreach.title": "Family update",
  "agents.family_outreach.intro":
    "Give a class and a topic. The agent drafts an update for families in the school's three languages and a short notice for the class group. It proposes sending the update; you decide.",
  "agents.family_outreach.reads":
    "The work set and due in the class and the topics of its study-partner spaces. No student.",
  "agents.family_outreach.proposes": "Sending the update to the families of the class.",

  "agents.student_support.title": "Student support",
  "agents.student_support.intro":
    "Pick a student of your class and say what you want to talk about. The agent drafts a care plan, guidance for the family, what to say to the parent and an outline for a home visit. It proposes a support plan; the goal is yours to write.",
  "agents.student_support.reads":
    "The student's first name, attendance and work counts for 30 days, and approved feedback. No mark and no risk level.",
  "agents.student_support.proposes": "Saving a support plan for the student.",

  "agents.compliance_pack.title": "Compliance pack",
  "agents.compliance_pack.intro":
    "The agent drafts the privacy notice, the guardian consent form, the impact assessment and the audit of minors' protection from the school's own settings. It proposes a draft consent form; a qualified person reviews it.",
  "agents.compliance_pack.reads":
    "The school's settings, the kinds of information the platform holds and counts from the audit log. No student.",
  "agents.compliance_pack.proposes": "Creating a draft consent form for the whole school.",

  "agents.ai_governance.title": "AI governance",
  "agents.ai_governance.intro":
    "The agent drafts the school's rules for using generative AI, how AI-written content is labelled, the anti-addiction plan and the data-security plan, from the audit log and the school's settings.",
  "agents.ai_governance.reads":
    "The school's settings, and counts and feature names from the audit log. No student and no message.",
  "agents.ai_governance.proposes": "Nothing. It only drafts.",

  "agents.safety_readiness.title": "Safety and health",
  "agents.safety_readiness.intro":
    "Name a situation. The agent drafts the psychological crisis plan from the alert counts, the emergency plan and the disease-control plan.",
  "agents.safety_readiness.reads":
    "The school's name and the number of safety alerts by kind. No alert text and no student.",
  "agents.safety_readiness.proposes": "Nothing. It only drafts.",

  "agents.equity_report.title": "District and equity",
  "agents.equity_report.intro":
    "Describe the school's situation. The agent drafts the digital-divide assessment from usage and consent counts, and the reports on migrant and left-behind children, rural support and school groups.",
  "agents.equity_report.reads":
    "The school's name, study-partner usage and consent counts, and what you typed. No student.",
  "agents.equity_report.proposes": "Nothing. It only drafts.",

  "agents.family_support.title": "Family support",
  "agents.family_support.intro":
    "Pick your child and say what you want help with. The agent drafts ways to help with homework, what to say to your child, a sleep and eye-care routine and, around exams, support for exam season.",
  "agents.family_support.reads":
    "Your child's first name and grade, the work due and the teacher's approved feedback. No mark.",
  "agents.family_support.proposes": "Nothing. It only drafts.",

  "agents.run.plan": "Tools it may call",
  "agents.run.goal": "Goal",
  "agents.run.notes": "What you typed",
  "agents.run.summary": "Summary",
  "agents.run.issues": "Needs your attention",
  "agents.run.noIssues": "Every check passed.",
  "agents.run.discard": "Discard this run",
  "agents.run.discarded": "The run was discarded.",
  "agents.run.continue": "Continue the run",
  "agents.run.newRun": "Start another run",
  "agents.run.confirmDiscard": "Discard it for good",
  "agents.run.keep": "Keep this run",
  "agents.form.noChildren": "No children are linked to your account yet.",
  "agents.run.working": "Working…",
  "agents.run.given": "What this step was told",
  "agents.run.figures": "Worked out by rule",
  "agents.run.correction": "Correction",
  "agents.run.replaced": "Replaced by a corrected draft",
  "agents.run.plannedWith": "Agent model: {provider} · {model}",

  "status.running": "Running",
  "status.needs_approval": "Waiting for you",
  "status.done": "Done",
  "agents.run.finished": "Finished",
  "status.failed": "Stopped",
  "status.skipped": "Skipped",
  "status.superseded": "Replaced",
  "status.proposed": "Proposed",
  "status.rejected": "Rejected",

  "agents.check.draft_note": "The draft does not carry the notice saying it is an AI draft.",
  "agents.check.lesson_minutes": "The lesson's steps add up to {minutes} minutes; the period is {period} minutes.",
  "agents.check.blueprint_total": "The blueprint's marks add up to {total}; the paper is designed for 100.",
  "agents.check.paper_minutes": "The paper's parts add up to {minutes} minutes; the exam lasts {exam} minutes.",
  "agents.check.paper_marks": "The paper's parts add up to {total} marks; the paper is designed for 100.",
  "agents.check.update_languages": "The update is not written in all three languages.",
  "agents.check.names_removed": "A student's name was taken out of the draft.",

  "agents.action.title": "Proposed actions",
  "agents.action.none": "This agent proposes nothing. It only drafts.",
  "agents.action.noneThisRun": "This run proposed nothing.",
  "agents.action.approve": "Approve",
  "agents.action.reject": "Reject",
  "agents.action.rejected": "Rejected. Nothing was done.",
  "agents.action.send_class_update": "Send this update to the families of the class",
  "agents.action.send_class_update.about":
    "Each family receives the message in its own language, under the same subject line. Nothing is sent until you approve.",
  "agents.action.save_support_plan": "Save a support plan for this student",
  "agents.action.save_support_plan.about":
    "The strategy is filled in from the care plan. Write the goal yourself: a goal for a student is an educator's decision.",
  "agents.action.create_form_draft": "Create a draft consent form",
  "agents.action.create_form_draft.about":
    "The form is a draft addressed to the whole school and is sent to nobody. A qualified person reviews it before anything is published; a form's audience cannot be changed afterwards.",
  "agents.action.subject": "Subject",
  "agents.action.body.en": "Message in English",
  "agents.action.body.es": "Message in Spanish",
  "agents.action.body.zh": "Message in Chinese",
  "agents.action.tier": "Tier",
  "agents.action.goal": "Goal",
  "agents.action.strategy": "Strategy",
  "agents.action.formTitle": "Title",
  "agents.action.formDescription": "Description",
  "agents.action.dueDate": "Due date",
  "agents.action.fields": "Questions on the form",
  "agents.action.sent": "Sent to {sent} of {students} families.",
  "agents.action.planSaved": "The support plan was saved.",
  "agents.action.planReplaced": "The existing support plan was replaced.",
  "agents.action.replaces": "The plan this would replace",
  "agents.action.formCreated": "The draft form was created. Open Forms to review it.",

  "feature.agent_lesson_prep": "Lesson preparation agent",
  "feature.agent_assignment_review": "Assignment review agent",
  "feature.agent_exam_prep": "Exam preparation agent",
  "feature.agent_family_outreach": "Family update agent",
  "feature.agent_student_support": "Student support agent",
  "feature.agent_compliance_pack": "Compliance pack agent",
  "feature.agent_ai_governance": "AI governance agent",
  "feature.agent_safety_readiness": "Safety and health agent",
  "feature.agent_equity_report": "District and equity agent",
  "feature.agent_family_support": "Family support agent",
  "feature.agent_start": "Agent runs started",
  "feature.agent_finish": "Agent summaries",
  "feature.agent_action": "Agent actions",

  "ai.agent_lesson_prep.about":
    "Works through a lesson's preparation: the standards, the objectives, the key points, the lesson and the homework. Every draft is for the teacher to check.",
  "ai.agent_assignment_review.about":
    "Reviews an assignment the class has turned in: the marks, the lesson that goes over the work, and practice on a question that was widely missed. No student is named.",
  "ai.agent_exam_prep.about":
    "Drafts the blueprint, the structure of the paper, the revision plan and a session on exam stress for a scope the teacher names.",
  "ai.agent_family_outreach.about":
    "Drafts an update for families in three languages and a notice for the class group. It sends the update only if the teacher approves it.",
  "ai.agent_student_support.about":
    "Drafts a care plan, guidance for the family, what to say to a parent and a home-visit outline for one student of the teacher's class. It saves a support plan only if the teacher writes the goal and approves it.",
  "ai.agent_compliance_pack.about":
    "Drafts the privacy notice, the consent form, the impact assessment and the minors' audit from the school's settings. It creates a draft form only if a leader approves it; a qualified person reviews it.",
  "ai.agent_ai_governance.about":
    "Drafts the school's rules for generative AI, the labelling scheme, the anti-addiction plan and the data-security plan from the audit log.",
  "ai.agent_safety_readiness.about":
    "Drafts the psychological crisis plan, the emergency plan and the disease-control plan for a situation a leader names. It sees alert counts only.",
  "ai.agent_equity_report.about":
    "Drafts the digital-divide assessment and the reports on migrant and left-behind children, rural support and school groups, from counts and what the leader types.",
  "ai.agent_family_support.about":
    "Drafts homework guidance, what to say to a child, a sleep and eye-care routine and exam-season support for a parent's own child. It is written by AI, not a teacher.",
} as const;

export const agents = {
  en,
  es: {
    "nav.agents": "Agentes de IA",

    "agents.hub.title": "Agentes de IA",
    "agents.hub.intro":
      "Un agente recibe un objetivo y un modelo llama a las herramientas de redacción de la escuela, eligiendo cuáles usar según lo que dice cada borrador; cada borrador se comprueba con las reglas de la escuela. Se detiene y le entrega un conjunto para que usted lo revise. No envía, guarda ni publica nada por su cuenta: todo lo que propone, usted lo aprueba.",
    "agents.hub.runs": "Sus ejecuciones recientes",
    "agents.hub.noRuns": "Todavía no hay ejecuciones.",
    "agents.hub.steps": "{count} pasos",
    "agents.hub.back": "Todos los agentes",
    "agents.hub.reads": "Qué lee",
    "agents.hub.proposes": "Qué puede proponer",
    "agents.hub.stepsLabel": "Herramientas que puede usar",
    "agents.start": "Iniciar el agente",

    "agents.lesson_prep.title": "Preparación de clases",
    "agents.lesson_prep.intro":
      "Indique un tema y una clase. El agente alinea el tema con los estándares curriculares, fija los objetivos, encuentra los puntos clave, diseña la clase ajustada al tiempo de la sesión y redacta tareas por niveles.",
    "agents.lesson_prep.reads":
      "La asignatura, el grado y la etapa de la clase, la duración de la sesión y el límite de tareas. Ningún estudiante.",
    "agents.lesson_prep.proposes": "Nada. Solo redacta.",

    "agents.assignment_review.title": "Revisión de una tarea",
    "agents.assignment_review.intro":
      "Elija una tarea que la clase ya haya entregado. El agente analiza las calificaciones, planifica la clase de repaso y, cuando una pregunta falló en general, analiza por qué y redacta práctica sobre ella.",
    "agents.assignment_review.reads":
      "Las preguntas de la tarea y las calificaciones de la clase, calculadas por regla. Ningún nombre de estudiante ni respuesta de un estudiante.",
    "agents.assignment_review.proposes": "Nada. Solo redacta.",

    "agents.exam_prep.title": "Preparación de exámenes",
    "agents.exam_prep.intro":
      "Indique el alcance de un examen. El agente redacta la tabla de especificaciones, la estructura del examen, el plan de repaso y una sesión sobre el estrés ante los exámenes.",
    "agents.exam_prep.reads": "La asignatura, el grado y la etapa de la clase, y la duración del examen. Ningún estudiante.",
    "agents.exam_prep.proposes": "Nada. Solo redacta.",

    "agents.family_outreach.title": "Comunicación con las familias",
    "agents.family_outreach.intro":
      "Indique una clase y un tema. El agente redacta una actualización para las familias en los tres idiomas de la escuela y un aviso breve para el grupo de la clase. Propone enviar la actualización; usted decide.",
    "agents.family_outreach.reads":
      "Las tareas puestas y pendientes de la clase y los temas de sus espacios de estudio. Ningún estudiante.",
    "agents.family_outreach.proposes": "Enviar la actualización a las familias de la clase.",

    "agents.student_support.title": "Apoyo a un estudiante",
    "agents.student_support.intro":
      "Elija a un estudiante de su clase y diga de qué quiere hablar. El agente redacta un plan de atención, orientaciones para la familia, qué decir a la familia y un guion para la visita domiciliaria. Propone un plan de apoyo; la meta la escribe usted.",
    "agents.student_support.reads":
      "El nombre de pila del estudiante, la asistencia y la entrega de tareas de 30 días, y los comentarios ya aprobados. Ninguna calificación ni nivel de riesgo.",
    "agents.student_support.proposes": "Guardar un plan de apoyo para el estudiante.",

    "agents.compliance_pack.title": "Documentación de cumplimiento",
    "agents.compliance_pack.intro":
      "El agente redacta el aviso de privacidad, el formulario de consentimiento del tutor, la evaluación de impacto y la auditoría de protección de menores a partir de la configuración de la escuela. Propone un formulario de consentimiento en borrador; lo revisa una persona cualificada.",
    "agents.compliance_pack.reads":
      "La configuración de la escuela, los tipos de información que guarda la plataforma y recuentos del registro de auditoría. Ningún estudiante.",
    "agents.compliance_pack.proposes": "Crear un formulario de consentimiento en borrador para toda la escuela.",

    "agents.ai_governance.title": "Gobernanza de la IA",
    "agents.ai_governance.intro":
      "El agente redacta las normas de la escuela para usar IA generativa, cómo se etiqueta el contenido escrito por IA, el plan contra la adicción y el plan de seguridad de datos, a partir del registro de auditoría y de la configuración de la escuela.",
    "agents.ai_governance.reads":
      "La configuración de la escuela, y recuentos y nombres de funciones del registro de auditoría. Ningún estudiante ni mensaje.",
    "agents.ai_governance.proposes": "Nada. Solo redacta.",

    "agents.safety_readiness.title": "Seguridad y salud",
    "agents.safety_readiness.intro":
      "Nombre una situación. El agente redacta el plan de crisis psicológicas a partir del recuento de alertas, el plan de emergencia y el plan de control de enfermedades.",
    "agents.safety_readiness.reads":
      "El nombre de la escuela y el número de alertas de seguridad por tipo. Ningún texto de alerta ni estudiante.",
    "agents.safety_readiness.proposes": "Nada. Solo redacta.",

    "agents.equity_report.title": "Distrito y equidad",
    "agents.equity_report.intro":
      "Describa la situación de la escuela. El agente redacta la evaluación de la brecha digital a partir de los recuentos de uso y consentimiento, y los informes sobre niños migrantes y dejados atrás, el apoyo rural y los grupos escolares.",
    "agents.equity_report.reads":
      "El nombre de la escuela, los recuentos de uso del compañero de estudio y de consentimientos, y lo que usted escriba. Ningún estudiante.",
    "agents.equity_report.proposes": "Nada. Solo redacta.",

    "agents.family_support.title": "Apoyo a la familia",
    "agents.family_support.intro":
      "Elija a su hijo y diga en qué necesita ayuda. El agente redacta formas de ayudar con las tareas, qué decir a su hijo, una rutina de sueño y cuidado de la vista y, cerca de los exámenes, apoyo para la época de exámenes.",
    "agents.family_support.reads":
      "El nombre de pila y el grado de su hijo, las tareas pendientes y los comentarios que el maestro ya aprobó. Ninguna calificación.",
    "agents.family_support.proposes": "Nada. Solo redacta.",

    "agents.run.plan": "Herramientas que puede usar",
    "agents.run.goal": "Objetivo",
    "agents.run.notes": "Lo que usted escribió",
    "agents.run.summary": "Resumen",
    "agents.run.issues": "Requiere su atención",
    "agents.run.noIssues": "Todas las comprobaciones pasaron.",
    "agents.run.discard": "Descartar esta ejecución",
    "agents.run.discarded": "La ejecución se descartó.",
    "agents.run.continue": "Continuar la ejecución",
    "agents.run.newRun": "Iniciar otra ejecución",
    "agents.run.confirmDiscard": "Descartarla definitivamente",
    "agents.run.keep": "Conservar esta ejecución",
    "agents.form.noChildren": "Todavía no hay niños vinculados a su cuenta.",
    "agents.run.working": "Trabajando…",
    "agents.run.given": "Qué se indicó a este paso",
    "agents.run.figures": "Calculado por regla",
    "agents.run.correction": "Corrección",
    "agents.run.replaced": "Sustituido por un borrador corregido",
    "agents.run.plannedWith": "Modelo del agente: {provider} · {model}",

    "status.running": "En curso",
    "status.needs_approval": "Espera su decisión",
    "status.done": "Hecho",
    "agents.run.finished": "Finalizada",
    "status.failed": "Detenida",
    "status.skipped": "Omitido",
    "status.superseded": "Sustituido",
    "status.proposed": "Propuesta",
    "status.rejected": "Rechazada",

    "agents.check.draft_note": "El borrador no lleva el aviso de que es un borrador de IA.",
    "agents.check.lesson_minutes": "Los pasos de la clase suman {minutes} minutos; la sesión dura {period} minutos.",
    "agents.check.blueprint_total": "Los puntos de la tabla suman {total}; el examen se diseña para 100.",
    "agents.check.paper_minutes": "Las partes del examen suman {minutes} minutos; el examen dura {exam} minutos.",
    "agents.check.paper_marks": "Las partes del examen suman {total} puntos; el examen se diseña para 100.",
    "agents.check.update_languages": "La actualización no está escrita en los tres idiomas.",
    "agents.check.names_removed": "Se quitó del borrador el nombre de un estudiante.",

    "agents.action.title": "Acciones propuestas",
    "agents.action.none": "Este agente no propone nada. Solo redacta.",
    "agents.action.noneThisRun": "Esta ejecución no propuso nada.",
    "agents.action.approve": "Aprobar",
    "agents.action.reject": "Rechazar",
    "agents.action.rejected": "Rechazada. No se hizo nada.",
    "agents.action.send_class_update": "Enviar esta actualización a las familias de la clase",
    "agents.action.send_class_update.about":
      "Cada familia recibe el mensaje en su propio idioma, con el mismo asunto. No se envía nada hasta que usted lo apruebe.",
    "agents.action.save_support_plan": "Guardar un plan de apoyo para este estudiante",
    "agents.action.save_support_plan.about":
      "La estrategia se rellena a partir del plan de atención. Escriba usted la meta: la meta de un estudiante es una decisión del educador.",
    "agents.action.create_form_draft": "Crear un formulario de consentimiento en borrador",
    "agents.action.create_form_draft.about":
      "El formulario es un borrador dirigido a toda la escuela y no se envía a nadie. Una persona cualificada lo revisa antes de publicar nada; el destinatario de un formulario no se puede cambiar después.",
    "agents.action.subject": "Asunto",
    "agents.action.body.en": "Mensaje en inglés",
    "agents.action.body.es": "Mensaje en español",
    "agents.action.body.zh": "Mensaje en chino",
    "agents.action.tier": "Nivel",
    "agents.action.goal": "Meta",
    "agents.action.strategy": "Estrategia",
    "agents.action.formTitle": "Título",
    "agents.action.formDescription": "Descripción",
    "agents.action.dueDate": "Fecha límite",
    "agents.action.fields": "Preguntas del formulario",
    "agents.action.sent": "Enviado a {sent} de {students} familias.",
    "agents.action.planSaved": "El plan de apoyo se guardó.",
    "agents.action.planReplaced": "Se reemplazó el plan de apoyo existente.",
    "agents.action.replaces": "El plan que reemplazaría",
    "agents.action.formCreated": "El formulario en borrador se creó. Abra Formularios para revisarlo.",

    "feature.agent_lesson_prep": "Agente de preparación de clases",
    "feature.agent_assignment_review": "Agente de revisión de tareas",
    "feature.agent_exam_prep": "Agente de preparación de exámenes",
    "feature.agent_family_outreach": "Agente de comunicación con familias",
    "feature.agent_student_support": "Agente de apoyo al estudiante",
    "feature.agent_compliance_pack": "Agente de documentación de cumplimiento",
    "feature.agent_ai_governance": "Agente de gobernanza de la IA",
    "feature.agent_safety_readiness": "Agente de seguridad y salud",
    "feature.agent_equity_report": "Agente de distrito y equidad",
    "feature.agent_family_support": "Agente de apoyo a la familia",
    "feature.agent_start": "Ejecuciones de agentes iniciadas",
    "feature.agent_finish": "Resúmenes de agentes",
    "feature.agent_action": "Acciones de agentes",

    "ai.agent_lesson_prep.about":
      "Prepara una clase paso a paso: los estándares, los objetivos, los puntos clave, la clase y las tareas. Cada borrador es para que el maestro lo revise.",
    "ai.agent_assignment_review.about":
      "Revisa una tarea que la clase entregó: las calificaciones, la clase de repaso y práctica sobre una pregunta que falló en general. No nombra a ningún estudiante.",
    "ai.agent_exam_prep.about":
      "Redacta la tabla de especificaciones, la estructura del examen, el plan de repaso y una sesión sobre el estrés ante los exámenes para el alcance que indique el maestro.",
    "ai.agent_family_outreach.about":
      "Redacta una actualización para las familias en tres idiomas y un aviso para el grupo de la clase. Envía la actualización solo si el maestro lo aprueba.",
    "ai.agent_student_support.about":
      "Redacta un plan de atención, orientaciones para la familia, qué decir a una familia y un guion de visita domiciliaria para un estudiante de la clase del maestro. Guarda un plan de apoyo solo si el maestro escribe la meta y lo aprueba.",
    "ai.agent_compliance_pack.about":
      "Redacta el aviso de privacidad, el formulario de consentimiento, la evaluación de impacto y la auditoría de menores a partir de la configuración de la escuela. Crea un formulario en borrador solo si un directivo lo aprueba; lo revisa una persona cualificada.",
    "ai.agent_ai_governance.about":
      "Redacta las normas de la escuela sobre IA generativa, el esquema de etiquetado, el plan contra la adicción y el plan de seguridad de datos a partir del registro de auditoría.",
    "ai.agent_safety_readiness.about":
      "Redacta el plan de crisis psicológicas, el plan de emergencia y el plan de control de enfermedades para la situación que nombre un directivo. Solo ve recuentos de alertas.",
    "ai.agent_equity_report.about":
      "Redacta la evaluación de la brecha digital y los informes sobre niños migrantes y dejados atrás, el apoyo rural y los grupos escolares, a partir de recuentos y de lo que escriba el directivo.",
    "ai.agent_family_support.about":
      "Redacta orientaciones para las tareas, qué decir a un hijo, una rutina de sueño y cuidado de la vista y apoyo en época de exámenes para el hijo de un padre. Está escrito por IA, no por un maestro.",
  } as Record<keyof typeof en, string>,
  zh: {
    "nav.agents": "AI 智能体",

    "agents.hub.title": "AI 智能体",
    "agents.hub.intro":
      "智能体接受一个目标，由模型调用学校的起草工具：它看每一份草稿，决定下一步用哪个工具，并用规则检查每一份草稿，最后停下来把成果交给您审阅。它不会自行发送、保存或发布任何内容：凡是需要执行的，都由您批准。",
    "agents.hub.runs": "你最近的运行",
    "agents.hub.noRuns": "还没有运行。",
    "agents.hub.steps": "{count} 步",
    "agents.hub.back": "全部智能体",
    "agents.hub.reads": "它会读取",
    "agents.hub.proposes": "它可能提出",
    "agents.hub.stepsLabel": "可调用的工具",
    "agents.start": "启动智能体",

    "agents.lesson_prep.title": "备课",
    "agents.lesson_prep.intro":
      "填写主题并选择班级。智能体可调用课标对齐、学习目标、重难点、课时教学设计和分层作业等工具。",
    "agents.lesson_prep.reads": "班级的学科、年级和学段，课时长度和作业时长上限。不读取任何学生信息。",
    "agents.lesson_prep.proposes": "无。它只起草。",

    "agents.assignment_review.title": "作业讲评",
    "agents.assignment_review.intro":
      "选择一份学生已提交的作业。智能体分析成绩、设计讲评课；如果某道题错得较多，再分析错因并出变式练习。",
    "agents.assignment_review.reads": "作业题目和按规则算出的班级成绩。不读取学生姓名和学生作答。",
    "agents.assignment_review.proposes": "无。它只起草。",

    "agents.exam_prep.title": "备考",
    "agents.exam_prep.intro": "填写考试范围。智能体可调用双向细目表、试卷结构、备考计划和考前心理辅导活动等工具。",
    "agents.exam_prep.reads": "班级的学科、年级和学段，以及考试时长。不读取任何学生信息。",
    "agents.exam_prep.proposes": "无。它只起草。",

    "agents.family_outreach.title": "家校沟通",
    "agents.family_outreach.intro":
      "选择班级并填写主题。智能体用学校的三种语言起草给家长的班级近况和一条班级群通知，并提出发送近况，由您决定。",
    "agents.family_outreach.reads": "班级近期布置和待交的作业，以及学习空间的主题。不读取任何学生信息。",
    "agents.family_outreach.proposes": "把班级近况发送给班里学生的家长。",

    "agents.student_support.title": "学生支持",
    "agents.student_support.intro":
      "选择班上一名学生，写下想谈的事。智能体起草关爱支持计划、家庭教育指导、家长沟通话术和家访提纲，并提出保存一份支持计划，目标由您来写。",
    "agents.student_support.reads": "学生的名字、30 天出勤和作业情况、已批准的反馈。不读取成绩和风险等级。",
    "agents.student_support.proposes": "为该学生保存一份支持计划。",

    "agents.compliance_pack.title": "合规材料",
    "agents.compliance_pack.intro":
      "智能体根据学校自己的设置，起草个人信息保护告知书、监护人同意书、影响评估和未成年人保护合规审计，并提出创建一份同意书表单草稿，由具备资质的人员审核。",
    "agents.compliance_pack.reads": "学校的设置、平台保存的信息种类和审计日志中的数量。不读取任何学生信息。",
    "agents.compliance_pack.proposes": "为全校创建一份监护人同意书表单草稿。",

    "agents.ai_governance.title": "AI 治理",
    "agents.ai_governance.intro":
      "智能体根据审计日志和学校设置，起草生成式 AI 使用规范、AI 生成内容标识方案、防沉迷方案和数据安全方案。",
    "agents.ai_governance.reads": "学校的设置，以及审计日志中的数量和功能名称。不读取学生信息和任何消息。",
    "agents.ai_governance.proposes": "无。它只起草。",

    "agents.safety_readiness.title": "安全与健康",
    "agents.safety_readiness.intro": "填写一种情境。智能体根据安全提醒的数量，起草心理危机干预预案、突发事件应急预案和传染病防控方案。",
    "agents.safety_readiness.reads": "学校名称和各类安全提醒的数量。不读取提醒内容和学生信息。",
    "agents.safety_readiness.proposes": "无。它只起草。",

    "agents.equity_report.title": "区域与公平",
    "agents.equity_report.intro":
      "填写学校的情况。智能体根据使用和同意情况，起草数字鸿沟评估，以及随迁子女与留守儿童、乡村教育支持和集团化办学帮扶的报告。",
    "agents.equity_report.reads": "学校名称、学习伙伴使用情况和监护人同意情况，以及您填写的内容。不读取任何学生信息。",
    "agents.equity_report.proposes": "无。它只起草。",

    "agents.family_support.title": "家庭支持",
    "agents.family_support.intro":
      "选择孩子，写下希望得到哪方面的帮助。智能体起草作业辅导建议、亲子沟通话术、睡眠与护眼作息；临近考试时，还会起草备考期的家庭支持。",
    "agents.family_support.reads": "孩子的名字和年级、待交作业和老师已批准的反馈。不读取成绩。",
    "agents.family_support.proposes": "无。它只起草。",

    "agents.run.plan": "可调用的工具",
    "agents.run.goal": "目标",
    "agents.run.notes": "您填写的内容",
    "agents.run.summary": "小结",
    "agents.run.issues": "需要您核对",
    "agents.run.noIssues": "各项检查均通过。",
    "agents.run.discard": "丢弃这次运行",
    "agents.run.discarded": "运行已丢弃。",
    "agents.run.continue": "继续运行",
    "agents.run.newRun": "开始另一次运行",
    "agents.run.confirmDiscard": "确认丢弃",
    "agents.run.keep": "保留这次运行",
    "agents.form.noChildren": "你的账号下还没有关联的孩子。",
    "agents.run.working": "正在执行…",
    "agents.run.given": "这一步得到的说明",
    "agents.run.figures": "按规则算出",
    "agents.run.correction": "修正",
    "agents.run.replaced": "已由修正后的草稿替换",
    "agents.run.plannedWith": "智能体模型：{provider} · {model}",

    "status.running": "进行中",
    "status.needs_approval": "等待您决定",
    "status.done": "已完成",
    "agents.run.finished": "已完成",
    "status.failed": "已停止",
    "status.skipped": "已跳过",
    "status.superseded": "已替换",
    "status.proposed": "待决定",
    "status.rejected": "已拒绝",

    "agents.check.draft_note": "草稿没有带上“AI 草稿”的说明。",
    "agents.check.lesson_minutes": "各环节合计 {minutes} 分钟，课时为 {period} 分钟。",
    "agents.check.blueprint_total": "细目表各行分值合计 {total} 分，试卷按 100 分设计。",
    "agents.check.paper_minutes": "各部分建议用时合计 {minutes} 分钟，考试时长为 {exam} 分钟。",
    "agents.check.paper_marks": "各部分分值合计 {total} 分，试卷按 100 分设计。",
    "agents.check.update_languages": "近况没有同时用三种语言写好。",
    "agents.check.names_removed": "草稿中一名学生的姓名已被去掉。",

    "agents.action.title": "提出的操作",
    "agents.action.none": "这个智能体不提出任何操作，只起草。",
    "agents.action.noneThisRun": "这次运行没有提出操作。",
    "agents.action.approve": "批准",
    "agents.action.reject": "拒绝",
    "agents.action.rejected": "已拒绝，未执行任何操作。",
    "agents.action.send_class_update": "把这份近况发送给班里的家长",
    "agents.action.send_class_update.about": "每位家长收到的是自己语言的正文，主题行相同。在您批准之前不会发送。",
    "agents.action.save_support_plan": "为这名学生保存支持计划",
    "agents.action.save_support_plan.about": "支持措施已按关爱支持计划填好。目标请您自己写：学生的目标是教育工作者的决定。",
    "agents.action.create_form_draft": "创建同意书表单草稿",
    "agents.action.create_form_draft.about": "表单是面向全校的草稿，不会发给任何人。发布前由具备资质的人员审核；表单创建后不能更改适用对象。",
    "agents.action.subject": "主题",
    "agents.action.body.en": "英文正文",
    "agents.action.body.es": "西班牙文正文",
    "agents.action.body.zh": "中文正文",
    "agents.action.tier": "支持层级",
    "agents.action.goal": "支持目标",
    "agents.action.strategy": "支持措施",
    "agents.action.formTitle": "标题",
    "agents.action.formDescription": "说明",
    "agents.action.dueDate": "截止日期",
    "agents.action.fields": "表单题目",
    "agents.action.sent": "已发送给 {students} 个家庭中的 {sent} 个。",
    "agents.action.planSaved": "支持计划已保存。",
    "agents.action.planReplaced": "已替换原有的支持计划。",
    "agents.action.replaces": "将被替换的现有计划",
    "agents.action.formCreated": "表单草稿已创建。请到“表单”中查看。",

    "feature.agent_lesson_prep": "备课智能体",
    "feature.agent_assignment_review": "作业讲评智能体",
    "feature.agent_exam_prep": "备考智能体",
    "feature.agent_family_outreach": "家校沟通智能体",
    "feature.agent_student_support": "学生支持智能体",
    "feature.agent_compliance_pack": "合规材料智能体",
    "feature.agent_ai_governance": "AI 治理智能体",
    "feature.agent_safety_readiness": "安全与健康智能体",
    "feature.agent_equity_report": "区域与公平智能体",
    "feature.agent_family_support": "家庭支持智能体",
    "feature.agent_start": "智能体运行",
    "feature.agent_finish": "智能体小结",
    "feature.agent_action": "智能体操作",

    "ai.agent_lesson_prep.about": "逐步完成一节课的备课：课标、目标、重难点、教学设计和作业。每份草稿都由教师核对后使用。",
    "ai.agent_assignment_review.about": "讲评一份已提交的作业：成绩、讲评课，以及针对错得较多的一题的练习。不出现学生姓名。",
    "ai.agent_exam_prep.about": "按教师填写的范围，起草双向细目表、试卷结构、备考计划和考前心理辅导活动。",
    "ai.agent_family_outreach.about": "用三种语言起草给家长的班级近况和班级群通知。只有教师批准后才会发送。",
    "ai.agent_student_support.about": "为教师班上一名学生起草关爱支持计划、家庭教育指导、家长沟通话术和家访提纲。只有教师写好目标并批准后，才会保存支持计划。",
    "ai.agent_compliance_pack.about": "根据学校设置起草个人信息保护告知书、同意书、影响评估和未成年人保护审计。只有管理者批准后才会创建表单草稿，并由具备资质的人员审核。",
    "ai.agent_ai_governance.about": "根据审计日志，起草生成式 AI 使用规范、标识方案、防沉迷方案和数据安全方案。",
    "ai.agent_safety_readiness.about": "针对管理者填写的情境，起草心理危机干预预案、突发事件应急预案和传染病防控方案。只读取安全提醒的数量。",
    "ai.agent_equity_report.about": "根据数量统计和管理者填写的情况，起草数字鸿沟评估以及随迁子女与留守儿童、乡村教育支持和集团化办学帮扶的报告。",
    "ai.agent_family_support.about": "为家长自己的孩子起草作业辅导、亲子沟通、睡眠与护眼作息和备考期支持。内容由 AI 撰写，不是老师的报告。",
  } as Record<keyof typeof en, string>,
};
