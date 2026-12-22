# One hundred more AI features

**Date:** 22 December 2026
**Status:** designed; §5 records what was built. The ten features of [08-ai-features.md](./08-ai-features.md), the
fifty of [09-fifty-ai-features.md](./09-fifty-ai-features.md) and the seven built-in drafting tools are not counted
again here.

## 1. Why these hundred

The first sixty features cover the work every school shares: planning, materials, assessment, the classroom, the
family, the school's own oversight. What they leave out is the work that depends on how a school system runs: the
curriculum standards a lesson is aligned to, the limit on the homework a grade may be set, the subjects as they
are taught, the examinations, the homeroom teacher's work, the documents a school must be able to show, and the
rules for students' use of AI at each stage.

BrightPath treats those as facts about a **school system**, not as features of a country. A school runs on one
system, chosen in its policy. The system supplies the stages and their names, the subjects, the competencies its
curriculum standards name, the homework and sleep guidance, the rules for students' use of AI, and the language
the tools draft in. The tools are written against that interface (`src/lib/domain/systems`); none of them knows
a country. The system also decides which areas of tools a school is offered: the navigation, the hubs and the area pages
list only those areas. The endpoints are not gated by area; every tool that ships belongs to an area of the
first system, so a second system will need that check when it ships.

The first system shipped is Chinese K-12 (中国中小学, `cn-k12`), and it is what the hundred were written for. Its
curriculum standards, its homework limits and its rules for AI in schools are the ones
[07-tools-landscape.md](./07-tools-landscape.md) §7 documents, and meeting them is what makes the product usable
in a Chinese school. A second system is a data file and the content to go with it, not a second product.

The hundred follow the three rules the product already follows:

1. **AI drafts, people decide.** Nothing AI-generated reaches a student or a family until an educator approves it,
   except a parent's own request about their own child, which restates only what that family can already see and
   is labelled as written by AI, and the study partner's coaching turns, which run inside teacher-set guardrails.
2. **Support thinking, don't replace it.**
3. **Safety before the model.** The deterministic safety check runs before any model call and can stop the turn.

What the hundred add, for a school on the Chinese system:

- **Compliance a school can show.** The system's rules ask teachers not to put exam material or personal
  information into AI tools, not to let students submit AI-generated homework, and to require students to declare
  how they used AI; it treats information about children under 14 as sensitive; education apps must be filed;
  AI-generated content must be labelled; online products for minors need an anti-addiction design and an annual
  compliance audit. A school needs drafts of these documents and checks, not a blank page.
- **The curriculum as it is taught.** The 2022 curriculum standards organise every subject around core
  competencies (核心素养) and ask for unit-level design, cross-subject topics and inquiry.
- **Homework within the limit.** Written homework is capped at 60 minutes a day for grades 3 to 6 and 90 for
  junior secondary, with none for grades 1 and 2. A tool that estimates the time an assignment takes, against
  the cap, is the first thing a head of year asks for.
- **The examinations.** The two-way specification table, the score analysis, the exam review and the
  comprehensive quality comment are the documents a school produces each term.
- **The homeroom teacher's work.** Class meetings, the assembly speech, class rules, home visits,
  anti-bullying, mental health, safety, labour, aesthetic and traditional culture education.
- **Equity.** School groups, rural schools, migrant and left-behind children, and the digital divide.

The order of the areas follows the school year: prepare, set work, teach the subjects, examine, research, run the
class, work with families; then the student, the parent, the leader's compliance, safety and district work.
The ranking inside an area is a judgement, not a measurement.

What is deliberately not built, because the law and the evidence are against it: photo search or any feature that
delivers an answer to a student; scoring a student's essay or character with AI; facial-recognition attendance;
a detector that claims to tell whether work was written by AI; any feature that ranks students publicly.

## 2. The hundred at a glance

Scopes: **T** topic (class, topic, notes) · **X** text (class, pasted text, notes) · **Q** question (class, a
question and the wrong answers seen) · **A** assignment (one of the teacher's assignments) · **S** student (a
student of the teacher's class) · **C** child (the parent's own child) · **F** free (topic and notes, no class) ·
**L** leader (a school leader; the school's own settings and counts).

| # | Tool | 名称 | Scope | What the AI drafts | What a person decides |
|---|---|---|---|---|---|
| 1 | `standard_alignment` | 课标对齐 | T | Which core competencies a topic shows, what students should be able to do, teaching tips, links to other subjects | The wording, against the standard's own text |
| 2 | `unit_design` | 大单元整体设计 | T | A unit's theme, goals, core task, lesson-by-lesson plan with assessment, and resources | The plan that is taught |
| 3 | `lesson_design` | 课时教学设计 | T | One lesson: goals, key points and difficulties, preparation, timed teaching steps, board plan, homework, reflection prompts | What is used in class |
| 4 | `learning_objectives` | 学习目标与评价标准 | T | Objectives that name a competency, the criteria that show each one and how to check it | The objectives |
| 5 | `key_points` | 重难点突破 | T | Key points, each difficulty with a strategy and an activity, and the errors to expect | What to teach and how |
| 6 | `situational_task` | 情境与驱动任务 | T | Real-life situations, driving questions, a chain of tasks with products, and scaffolds | Which situation is used |
| 7 | `interdisciplinary` | 跨学科主题学习 | T | A cross-subject topic: subjects, core question, phased tasks, a rubric and the lessons it takes | The topic and the tasks |
| 8 | `inquiry_lab` | 实验探究设计 | T | An inquiry: question, hypothesis, materials, steps, a record table, safety notes, error analysis | Whether it is safe and sound |
| 9 | `lesson_reflection` | 教学反思 | T | From the teacher's notes of what happened: what worked, what did not, what to change, what to ask | What is kept |
| 10 | `homework_time` | 作业时长估算 | A | How long each question should take and whether the total fits the grade's limit; what to cut if not | What to change |
| 11 | `homework_tiered` | 分层作业设计 | T | Basic, intermediate and extension tasks for a topic, and how to assess them | What is assigned to whom |
| 12 | `homework_weekly` | 周作业计划 | T + minutes other subjects set | A week of homework with the minutes each day, checked against the cap | The week's plan |
| 13 | `homework_quality` | 作业质量检查 | A | Repetition, time, wording, answer leaks, difficulty and values in a draft assignment, with fixes | What to change before publishing |
| 14 | `wrong_answer_analysis` | 错题归因 | Q | The kinds of error behind wrong answers, with the signs and the evidence; what the correction must show; what to reteach | The cause the teacher accepts |
| 15 | `variant_practice` | 变式练习 | Q | Varied versions of one question, each with what changed, the answer and the steps | What is assigned |
| 16 | `holiday_homework` | 假期实践作业 | T | Practice tasks for a holiday, each with a product, criteria and time; safety notes; a note for families | What goes home |
| 17 | `homework_review` | 作业讲评稿 | A | From the class's results: what to review, typical errors with their cause and fix, follow-up practice, a timed plan | What is said in class |
| 18 | `poetry_teaching` | 古诗词教学 | X | Reading guidance, images and their meaning, the feeling, glosses, background to verify, questions, how to recite | Every fact, and what is taught |
| 19 | `classical_text` | 文言文疏通 | X | Key words, particles, sentence translations, where to punctuate, the gist, questions | Every gloss against a dictionary |
| 20 | `essay_rubric` | 作文评分量表 | T | Dimensions with weight and three levels of performance, and how to use the scale | The criteria |
| 21 | `essay_feedback` | 作文批改建议 | X | For one essay: strengths, comments on passages, a summary comment, revision advice, problem sentences. No score | The words that are written on the work |
| 22 | `essay_prompt` | 作文命题 | T | A title, material, requirements, angles and what the marking will look for | The prompt |
| 23 | `hanzi_teaching` | 汉字书写指导 | X | For each character: pinyin, radical, structure, the common mistake, how to write it, words; a dictation list | Every character against a dictionary |
| 24 | `words_review` | 字词句基础 | T | Polyphonic characters, synonyms and antonyms, collocations, model sentences, pitfalls | What is practised |
| 25 | `whole_book` | 整本书阅读 | T | Guide questions, a staged reading plan, note-taking tasks, discussion activities, assessment | The plan |
| 26 | `oral_communication` | 口语交际 | T | A speaking situation, topics, requirements, a rubric and the steps of the activity | What is used |
| 27 | `math_solutions` | 一题多解 | Q | Several solutions to one problem with steps and the key idea of each, the methods used, pitfalls | Which solutions are shown |
| 28 | `math_modeling` | 数学建模与综合实践 | T | A real problem, the modelling steps, the product, assessment points, materials | The project |
| 29 | `concept_map` | 知识结构梳理 | T | A knowledge outline, the relations between concepts, example directions, confusable pairs | The structure that is taught |
| 30 | `formula_cards` | 公式定理卡片 | T | Cards with the expression, the conditions, the pitfalls, a memory aid and an example | Every formula against the textbook |
| 31 | `science_phenomenon` | 生活中的科学 | T | Everyday phenomena with the principle, the application and a way to open the lesson; questions; misconceptions | Every scientific claim |
| 32 | `calculation_format` | 计算题规范与验算 | Q | The standard layout of the working, where marks are lost, how to check the answer, a model | What is insisted on |
| 33 | `question_types` | 题型归纳 | T | Question types with what they test, a solution template, an example and a variation | The summary that is given out |
| 34 | `listening_script` | 听力材料 | T | A listening script, questions with options, answers and the skill each tests, recording notes | Every word before it is recorded |
| 35 | `speaking_task` | 听说任务 | T | A speaking situation, roles, sentence frames, a rubric, the errors to listen for | The task |
| 36 | `reading_material` | 阅读理解材料 | T | A passage, questions of several kinds with answers and explanations, a glossary | Every fact and the level |
| 37 | `grammar_focus` | 语法专项 | T | A grammar point explained in Chinese, examples, practice with answers, the errors to expect | What is taught |
| 38 | `writing_guide` | 书面表达指导 | T | Analysis of the task, an outline, useful expressions, a rubric, a model paragraph | What is given to the class |
| 39 | `vocab_memory` | 词汇助记 | T | Words with phonetics, meaning, a memory aid, an example and a collocation | The list |
| 40 | `exam_blueprint` | 双向细目表 | T | A table of knowledge points by ability level, question type, marks and difficulty, with a summary | The blueprint |
| 41 | `exam_paper_plan` | 试卷结构设计 | T | Sections with question type, count, marks and time, the difficulty mix and the timing | The paper |
| 42 | `score_analysis` | 成绩质量分析 | A | From the class's marks: an overview, a judgement on each question, teaching advice. The figures are worked out by rule | What the analysis says |
| 43 | `exam_review` | 试卷讲评设计 | A | Goals, the questions to focus on with the likely cause and a method, follow-up practice, a timed plan | What is reviewed |
| 44 | `holistic_comment` | 综合素质评价评语 | S | A comment on a student's term across the five dimensions, the evidence for each, one suggestion | The words that go in the record |
| 45 | `exam_prep_plan` | 中高考备考计划 | T | Stages with goals, tasks and checks; the points to cover; strategies; looking after wellbeing | The plan |
| 46 | `exam_stress` | 考前心理辅导 | F | A session: goals, timed activities, calming techniques, signs to watch for, when to refer | What is run |
| 47 | `collective_prep` | 集体备课纪要 | F | From the discussion: topics, points made, what was agreed, who does what by when, follow-up | The minutes |
| 48 | `lesson_observation` | 听评课记录 | F | From the observer's notes: an overview, what was done well, suggestions, the standard dimensions, questions | What is said to the teacher |
| 49 | `research_topic` | 小课题研究方案 | F | A research question, why it matters, methods, staged steps with outcomes, feasibility | The topic |
| 50 | `title_statement` | 职称述职报告 | F | From the teacher's own facts: a statement, teaching, research, service, shortcomings, outlook | Every claim, which must be true |
| 51 | `ethics_prompt` | 师德师风自查 | F | A checklist with reminders, risks, commitments and the prohibitions to keep in mind | What is signed |
| 52 | `teacher_ai_literacy` | 教师AI素养自评 | F | Against the teacher digital literacy standard: where the teacher is now, advice, a path, kinds of resources | The plan |
| 53 | `class_meeting` | 主题班会设计 | F | A class meeting: goals, timed stages, preparation, follow-up, cautions | What is run |
| 54 | `flag_speech` | 国旗下讲话 | F | A short flag-raising speech with an estimate of its length | The words that are spoken |
| 55 | `class_rules` | 班级公约 | F | Rules with the agreement and what follows if it is broken, rewards, how to introduce them, cautions | The rules |
| 56 | `home_visit_outline` | 家访提纲 | F | The purpose, questions, talking points, what to record, cautions | What is asked |
| 57 | `bullying_lesson` | 防欺凌教育 | F | Goals, the signs of bullying, what a student should do, activities, where to get help, notes for the teacher | What is taught |
| 58 | `mental_health_lesson` | 心理健康教育课 | F | Goals, timed activities, techniques, signs to watch for, when to refer. No diagnosis | What is run |
| 59 | `safety_lesson` | 安全教育课 | F | Goals, knowledge points, cases with the right action, activities, a mnemonic | Every safety claim |
| 60 | `labor_education` | 劳动教育任务 | T | Labour tasks with steps, product and criteria, safety notes, a link to home | What is done |
| 61 | `aesthetic_activity` | 美育活动 | T | An aesthetic activity with stages, assessment points and how it is shown | What is run |
| 62 | `culture_education` | 中华优秀传统文化教育 | T | A cultural theme, classics to look for, activities, the values it carries | Every classical reference |
| 63 | `parent_meeting` | 家长会方案 | F | An agenda with times, talking points, an interactive part, follow-up | What is said |
| 64 | `group_notice` | 班级群通知 | F | A class-group notice, a short version, reminders and the etiquette of a class group | What is posted |
| 65 | `parent_talk` | 家长沟通话术 | F | For a difficult conversation: the goal, an opening, the facts, empathy, suggestions, a close, what not to say | What is said |
| 66 | `family_edu_advice` | 家庭教育指导 | S | Advice for one family, with the practice, the basis, the misconceptions and activities | What is sent |
| 67 | `care_plan` | 特殊家庭关爱 | S | Measures with frequency and owner, emotional support, kinds of help, cautions. No label for the child | What the school does |
| 68 | `after_school_service` | 课后服务方案 | F | Goals, a timetable of courses with content and who teaches them, safety, the rule on fees, assessment | The programme |
| 69 | `homework_coach` | 家庭作业辅导 | C | How to help without doing it for the child: principles, four steps, what to avoid, things to say | What is done at home |
| 70 | `screen_time_pact` | 电子产品使用约定 | C | A family agreement on screens, each clause with its reason, tips, what follows if it is broken | The agreement |
| 71 | `sleep_eye_care` | 睡眠与护眼 | C | A daily routine, eye-care habits, the home environment, when to see a doctor | What changes at home |
| 72 | `parent_child_talk` | 亲子沟通 | C + topic | Phrases to use, how to listen, what to do with strong feelings, what not to say | What is said |
| 73 | `exam_family_support` | 备考期家庭支持 | C | How to support a child through exams: practical help, calming, routine, what to avoid, signs to act on | What the family does |
| 74 | `family_edu_duties` | 监护人责任清单 | C | The duties of a guardian under the Family Education Promotion Law, with practices and the misconceptions | What the family does |
| 75 | `coach_poetry` | 古诗品读 | Student | In the study partner: asks what images a line brings up and what the poet may be feeling; never gives the reading | Nothing: it is a coaching turn |
| 76 | `coach_essay` | 作文修改 | Student | Asks the student about content, structure and language in a passage of their own; never rewrites it | Nothing: it is a coaching turn |
| 77 | `coach_wrong_answer` | 错题反思 | Student | Asks the student to find the kind of mistake and the step that was missed | Nothing: it is a coaching turn |
| 78 | `coach_speaking` | 英语口语 | Student | Continues a short English exchange and asks about one thing that could be said differently | Nothing: it is a coaching turn |
| 79 | `coach_hanzi` | 汉字书写 | Student | Asks about the radical, the structure and the look-alike characters of one character | Nothing: it is a coaching turn |
| 80 | `coach_review_plan` | 复习计划 | Student | Asks the student to break an exam and the days left into parts | Nothing: it is a coaching turn |
| 81 | `privacy_notice` | 个人信息保护告知书 | L | The notice to families about the information the platform holds: purposes, necessity, retention, rights, guardian consent, contact | The text, with legal review |
| 82 | `guardian_consent` | 监护人同意书 | L | A consent form for students under 14: each item with purpose, scope and period; how to withdraw | The text, with legal review |
| 83 | `privacy_impact_assessment` | 个人信息保护影响评估 | L | The processing activities with their necessity, the risks with level and measure, a conclusion | The assessment, with legal review |
| 84 | `app_filing` | 教育APP备案材料 | L | The list of filing materials with their points and status, a statement, common questions | What is filed |
| 85 | `ai_labeling` | AI生成内容标识方案 | L | Where AI-generated content is labelled, how the label is written, a checklist | The scheme |
| 86 | `algorithm_filing` | 算法与生成式AI备案 | L | The filing materials, a description of the algorithm, the safety assessment points | What is filed |
| 87 | `data_security` | 数据安全与出境 | L | Data classes and levels with examples and measures, cross-border assessment, storage, a checklist | The measures |
| 88 | `minor_audit` | 未成年人保护合规审计 | L | From the platform's own records: an audit of each requirement, with status and conclusion, and fixes | The findings |
| 89 | `anti_addiction` | 防沉迷与青少年模式 | L | Measures with their basis, time limits, parent controls, the messages shown | The design |
| 90 | `tool_whitelist` | 进校园应用审核意见 | L | A review of a tool against the school's criteria, with fixes and a verdict | Whether the tool is admitted |
| 91 | `ai_use_rules` | 生成式AI使用规范 | L | A school rule on generative AI: the rule, what students and teachers must do, prohibitions, the declaration | The rule that is published |
| 92 | `exam_material_check` | 试题保密检查 | L | Whether a text looks like exam material, what gave it away, what to do. The detection is by rule | What is done with the text |
| 93 | `emergency_plan` | 突发事件应急预案 | L | A response plan: steps with owner, deadline and action; evacuation; reporting; drills; contacts | The plan |
| 94 | `food_safety` | 食品安全与营养 | L | A review of a menu or a concern: nutrition, safety points, improvements | What changes in the kitchen |
| 95 | `disease_control` | 传染病防控 | L | Measures by stage with their basis, morning checks, disinfection, reporting, what families are told | The measures, with the health authority |
| 96 | `psych_crisis_plan` | 心理危机干预预案 | L | Signs, a response process with owner and deadline, referral routes, records, training. No diagnosis | The plan |
| 97 | `school_group_plan` | 集团化办学帮扶 | L | Goals, measures with owner, timing and expected result, what is shared, how it is assessed | The plan |
| 98 | `rural_support` | 乡村教育支持 | L | Measures with who they reach and how, teaching visits, kinds of resources, cautions | The support |
| 99 | `ai_divide` | 数字鸿沟评估 | L | From the school's own usage: where the gaps are, the risks, advice, and the limits of the data | What the school does |
| 100 | `mobile_students_report` | 随迁子女与留守儿童专项 | L | A report on migrant and left-behind children: the situation, measures, advice, the limits of the data | What is reported |

Two cross-cutting pieces are not in the table because no model writes anything for them: the **hubs**
(`/teacher/tools`, `/parent/family-education`, `/leader/operations`), which list each area and hold the studio every tool is
shown in, and the **audit rows** every tool writes, which the governance page filters by feature like any other.

## 3. How each one is built

A feature is six files. The pattern is in `src/lib/ai/features/prep/standard-alignment.ts` (a topic tool),
`src/lib/ai/features/homework/homework-time.ts` (an assignment tool), `src/lib/ai/features/compliance/privacy-notice.ts`
(a leader's tool) and `src/lib/ai/features/family-education/homework-coach.ts` (a parent's tool), with their services in
`src/lib/services/ai/tools/`, their routes under `src/app/api/<role>/ai/`, their descriptors in
`src/components/ai/tools/`, their words in `src/lib/i18n/features/tools-<area>.ts` and their tests.

**1. The feature file**, `src/lib/ai/features/<area>/<kebab-name>.ts`. It exports the input interface, the
output type, and one `defineTool("<tool_name>", { shape, instruction, demo, sample })`.

- `shape` is one declaration of the output, built from `s()` (string), `num()`, `int()`, `bool()`,
  `oneOf([...])`, `list()` (a list of strings) and `list(record({ … }))`. It gives the TypeScript type, the JSON
  schema the model is asked to fill and the check on the model's answer, so the three cannot drift apart. Every
  field is required and no object takes extra fields. Do not add size limits: the service and the validator
  enforce those.
- Input and output are plain data: strings, numbers, booleans, arrays, objects. No student id, no email address,
  no full name, no date of birth, no address. A first name only where the draft speaks to or about that person.
- `instruction`: what to write, in the language of the school's system, and what not to write. It ends by asking for the check
  note that says what to verify and that the draft is AI-generated.
- `demo`: the offline provider's answer, in that language, composed from the facts it is given. Deterministic: no
  network, no randomness, no clock. It reads the payload with `asString`, `asNumber`, `asCount`,
  `asStringArray`, so a malformed payload cannot throw, and it never throws for an unknown topic. Where it uses
  a bank by subject or topic and nothing matches, it returns a general answer and says so in the check note.
- `sample`: a realistic input. The registry test runs `demo(sample)` and checks the answer against the schema.
- Every feature's output ends with a `checkNote` that includes `DRAFT_NOTE` ("以上为 AI 草稿，使用前请核对。").

**2. The service**, `src/lib/services/ai/tools/<area>.ts`. One exported function per feature.

- Check the role with `requireTeacher`, `requireLeader` or `requireParent`, then the relationship with
  `ownClass`, `ownAssignment`, `ownStudent` or `ownChild`, which report anything that is not the person's own as
  `not_found`.
- Gather the smallest set of facts the feature needs, with `topicInput`, `textInput` or `questionInput`. Text
  from the request is trimmed and capped. Facts worked out by rule (minutes, caps, rates, counts) are computed
  here, sent with the request, and returned beside the draft as `figures`.
- The facts that depend on how a school system runs (the stage, the subject's name, the competencies, the
  homework cap, the sleep hours) come from `systemOf(schoolId)`, which reads the school's policy; a feature never
  works them out for itself.
- Call `runFeature("<tool_name>", input)` and return `audited(actor, "<tool_name>", result, summary)`.
- Write to the database only where the feature's row in §2 says so. None of the hundred saves anything.

**3. The route**, `src/app/api/<role>/ai/<kebab-name>/route.ts`:
`export const POST = aiRoute([roles], async ({ user, body }) => { ... })`, with `text(body.x, max)` from
`@/lib/api` and `AiFeatureError("invalid", …)` for bad input.

**4. The descriptor**, in `src/components/ai/tools/<area>.ts`: an entry in the area's `TOOLS` array naming the
feature, its endpoint, its scope, its inputs and the sections of its output. `ToolsStudio` renders any tool from
that description; no feature has a component of its own. Every draft is labelled as AI and carries a note on who
sees it. Nothing is saved, published or sent from the studio.

**5. The words**, `src/lib/i18n/features/tools-<area>.ts`: `feature.<tool_name>`, `ai.<tool_name>.about`, and every
key the descriptor uses (`.title`, `.intro`, `.button`, `.note`, `.input.<name>`, `.<section>`, `.fact.<key>`), in
English, Spanish and Chinese, with the same `{placeholders}`. The drafts are in the language of the school's system,
whichever language the interface is read in.

**6. The tests.** `src/tests/unit/features-tools-<area>.test.ts` runs the offline provider through
`demoProvider.runTool` and checks the answers and the validator. `src/tests/integration/ai-tools-<area>.test.ts`
calls the route handler with `apiRequest`: every role that must be turned away (401, 403, 404 for another
teacher's class or another family's child), the draft itself, the figures, the audit row, that nothing was saved,
and that the payload sent to the provider holds no full name.

### What every tool must not do

- Send a student's full name, email, date of birth or address to a provider. Send a first name only where §2
  says the draft is about that person.
- Send a risk level, a behaviour incident or a mark for one piece of work to a family-facing draft.
- Score a student. `essay_feedback` gives comments and never a mark; `holistic_comment` describes and never
  grades. The Chinese system's guidance asks teachers not to use AI output directly to evaluate students.
- Write a draft that compares a student with another, labels a student, or states a cause the data does not show.
  `findFeedbackFlagsZh` and `reviseFeedbackZh` run over `essay_feedback` and `holistic_comment` before the
  draft is returned.
- Diagnose a mental health condition, or claim to detect one. The mental health features name signs and say when
  to refer.
- Quote a law, a standard or a policy by article number, or invent a quotation. Compliance drafts name the law in
  words and say that a qualified person must review the text.
- State a fact about a poem, a historical figure, a classical text or a scientific principle that the teacher has
  not checked. The check note says what to verify.
- Reach a student outside the study partner's guardrails. The six coaching turns (§5.11) run through the study
  partner's own provider call, with the same safety check, the same answer check and the same transcript.
- Decide anything. A feature returns a draft; the person decides.

## 4. What is sent, by scope

| Scope | Sent to the provider | Never sent |
|---|---|---|
| T | The topic, the notes, the class's subject (as stored, and in the system's language), grade, stage, and the competencies the system's standards name, worked out by rule | Any student's name, the class name, the teacher's name |
| X | The pasted text, the notes, the class's subject, grade and stage | The same |
| Q | The question, the wrong answers the teacher typed, the notes, the class's subject, grade and stage | The right answer |
| A | The assignment's title, description and questions (with answers, where the tool needs them), per-question rates and common wrong answers worked out by rule, the class's subject, grade and stage | Any student's name or id, a student's answers |
| S | The student's first name, grade and stage, attendance and work counts for 30 days, up to three approved feedback comments, study-partner minutes | A risk level, a behaviour incident, a mark, a group |
| C | The child's first name, grade, stage and homework cap, the titles of work due, up to two approved feedback comments | A mark, a comparison with any other child |
| F | The topic and notes the person typed | Anything from the database |
| L | The school's name and settings, counts from the audit log, alerts and consents, the text the leader typed | A student's name, an alert excerpt, a message |

## 5. The features, by area

Each area's section says, for every feature, what it does, what it is given, what a person decides and what it is
not. The facts a feature is given are the smallest set it needs, as §4 says; the figures a service works out by
rule are returned beside the draft and shown in the studio.

### 5.1 Lesson preparation (备课)

Nine tools for the work a Chinese teacher does before a lesson. Every one takes a class, a topic and the teacher's
notes, and returns a draft in Simplified Chinese for the teacher to read. Nothing is saved, published or sent, and
no student's name leaves the school in any of them.

#### 课标对齐 `standard_alignment`

Explains which core competencies a topic can show, what students should be able to do, teaching tips and links to
other subjects. It is given the topic, the notes, and the class's subject, grade and stage; the competencies are
worked out by rule from the subject and stage. The teacher decides the wording, against the standard's own text. It
quotes no standard and gives no article or item number.

#### 大单元整体设计 `unit_design`

Plans a whole unit on a theme: the theme, goals, a core task, three to five lessons each with its own task and
assessment, the unit assessment and the resources. It is given the theme, the notes and the class's subject, grade
and stage. The teacher decides the plan that is taught. It is not a substitute for the textbook's unit, and it does
not know the school's calendar.

#### 课时教学设计 `lesson_design`

Plans one lesson: goals, key points and difficulties, preparation, the five stages of a lesson with the minutes
each takes, the board plan, the homework and the reflection prompts. It is given the lesson's title, the notes, the
class's subject, grade and stage, and the length of the period, which the service works out by rule (40 minutes in
primary, 45 otherwise) and returns beside the draft as a figure; the minutes of the steps add up to it. The teacher
decides what is used in class. The homework it drafts sets no written homework for grades 1 and 2, where the Double
Reduction rules do not allow it.

#### 学习目标与评价标准 `learning_objectives`

Drafts three or four objectives; each names a core competency, the criteria that show it and how to check it. It is
given the topic, the notes and the class's subject, grade and stage, with the subject's core competencies worked out
by rule. The competency of each objective is one of those the class's subject gives, or a dash when the subject is
not in the table. The teacher decides the objectives. It does not write objectives without something observable to
check them against.

#### 重难点突破 `key_points`

Lists the key points, each difficulty with a strategy and a classroom activity, and the errors to expect. It is
given the topic, the notes and the class's subject, grade and stage. The teacher decides what to teach and how. It
does not know the class, so it cannot say which error this class actually makes.

#### 情境与驱动任务 `situational_task`

Drafts real-life situations, driving questions, a chain of tasks with the product of each and the scaffolds that
keep a group moving. It is given the topic, the notes and the class's subject, grade and stage. The teacher decides
which situation is used. The situations are suggestions, not accounts of anything that happened in the class.

#### 跨学科主题学习 `interdisciplinary`

Plans a theme carried by two other subjects beside the class's own: the subjects, a core question, tasks in four
phases, a rubric and the number of periods. It is given the theme, the notes and the class's subject, grade and
stage; the number of periods is worked out by rule from the stage (2 in primary, 3 in junior secondary, 4 in senior)
and returned beside the draft as a figure. The teachers of the subjects decide the topic, the tasks and the rubric.
The note says, in words, that the 2022 standards ask for at least a tenth of lesson time to go to cross-subject
topics; it does not quote the standard, and it cannot know the school's timetable.

#### 实验探究设计 `inquiry_lab`

Designs an inquiry: the question, the hypothesis, the materials, the steps, a record table, the safety notes, where
the errors come from and what to do next. It is given the topic, the notes and the class's subject, grade and stage.
For a topic taught in a laboratory it designs an experiment; for any other topic it designs an inquiry through
observation, measurement, survey or sources. The safety notes are never empty, and the check note says to check
them against the school's own laboratory rules before anything is done. The teacher decides whether the inquiry is
safe and sound; the tool cannot see the school's laboratory or its rules.

#### 教学反思 `lesson_reflection`

From the teacher's notes of what happened in a lesson, drafts what worked, what did not, what to change and what to
ask. It is given the lesson's title, the notes of the lesson and the class's subject, grade and stage. The notes are
required: without them there is nothing to reflect on. The teacher decides what is kept. The draft names no
student; where a student is meant it says only "some students". The offline provider has not seen the lesson, so
its answer is a list of points to review rather than a judgement of the class.

### 5.2 Homework (作业)

The eight tools of this area set and review work against the Double Reduction limits: the minutes a piece of
homework takes, the tiers it is set in, the week it belongs to, the quality of a draft, the errors behind wrong
answers, the variants of a question, the practice that goes home for a holiday, and what to say when the class
gets it back. Every draft is in Simplified Chinese and is checked by the teacher before it is used; nothing is
saved, published, assigned or sent.

#### 作业时长估算 `homework_time`

Given one of the teacher's own assignments, this estimates how long each question should take a student in that
grade, from what is printed on it: the words to read, the kind of answer and the points. The minutes and the
grade's limit are worked out by rule and shown beside the draft; the draft only explains each estimate and says
what to cut when the total is over. The teacher decides what to change. It is an estimate for planning, not a
measurement of any student, and it never changes the numbers the rule worked out.

#### 分层作业设计 `homework_tiered`

Given a class and a topic, this drafts three sets of tasks: basic tasks every student does, intermediate tasks
most students do, and optional extension tasks, with a line on how each set is assessed. The tiers belong to the
work and never to a child: the draft names sets of tasks and says nothing about which student is in which tier,
and the teacher decides who gets which. For grades 1 and 2 the note reminds the teacher that no written homework
is set at home. It does not label, group or rank students, and the teacher is the one who assigns the tasks.

#### 周作业计划 `homework_weekly`

Given a class, a topic and the minutes other subjects have already set for the day, this drafts a week of
homework from Monday to Friday with the minutes each day takes this subject, the total for all subjects and
whether that total is inside the grade's limit. The limit, what is left for this subject and the number of days
that run over are worked out by rule and returned beside the draft. When nothing is left for homework at home,
the plan becomes practice done in school. The teacher decides the week's plan; the minutes are estimates from
the amount of work, not measurements.

#### 作业质量检查 `homework_quality`

Given one of the teacher's own assignments, this checks the draft before it is published. A rule check finds the
plain cases — the same prompt twice, more minutes than the grade allows, a prompt too short to read, a hint that
gives the answer away, a question with no explanation — and those issues are shown beside the draft and added to
it whichever provider wrote the answer. The draft adds what a rule cannot judge: whether the difficulty is right
and whether the questions carry the right values. The answers stay in the service and are not sent to the model.
The teacher decides what to change.

#### 错题归因 `wrong_answer_analysis`

Given a class, one question and the wrong answers the teacher has seen, this drafts the kinds of error that may
lie behind them, what a student's own correction must show, what to teach again and what to do next. The right
answer is never sent and no count of students is sent, so the draft says how common a kind of error looks in
words and never in numbers. The causes are the ones this kind of question usually produces, for the teacher to
confirm against the students' working; it does not judge a student or state a cause the data does not show.

#### 变式练习 `variant_practice`

Given a class and one question, this drafts three or four variants that change the data, a condition, the
direction of the question or extend it, each with what changed, its answer, the steps and a level. The answers
and steps are written for the teacher, and the note asks the teacher to work every variant through before it is
assigned. It does not assign anything and it does not write a variant it cannot answer: when the offline
provider does not hold the topic, it names the directions a variant can take and says so.

#### 假期实践作业 `holiday_homework`

Given a class and a holiday or theme, this drafts practice tasks with what the child makes, what good work looks
like and how long it should take, with safety notes and a note for the family. For grades 1 and 2 it sets
practice and talking tasks only and says that nothing is to be written down. The teacher decides what goes
home; anything the draft says about a custom, a scientific principle or a number should be checked before it
leaves the school.

#### 作业讲评稿 `homework_review`

Given one of the teacher's own assignments and what the class turned in, this drafts what to say in class: what
to focus on, typical errors with a likely cause and a fix, follow-up practice and a timed plan for the lesson.
Each question's prompt, correct rate and most common wrong options are sent; no student's name and no student's
answer is sent, and the tool refuses to draft anything until some work has been turned in. A cause it gives for
an error is a guess from the pattern of wrong answers, so the note asks the teacher to look at the students'
work first. The teacher decides what is said in class.

### 5.3 Chinese language (语文)

Nine tools for the Chinese language subject. Each takes one of the teacher's classes, and either a
topic or a text the teacher pastes, and returns a draft in Simplified Chinese for the teacher to read. Nothing is
saved, published or sent, and no student's name leaves the school in any of them. This is the subject where a wrong
fact does the most damage, so every draft says what to check, and the offline answers hold small banks that were
checked by hand.

#### 古诗词教学 `poetry_teaching`

Drafts how to teach one poem: the title and author, reading guidance with the rhythm, the images and what each
means, the feeling, word glosses, the background, questions for the class and how to recite it. It is given the
poem's title or its lines, the notes, and the class's subject, grade and stage. The offline provider holds ten
well-known primary and junior poems and takes one from the bank only when the pasted text holds one of its lines;
a title alone does not say which poem is meant, so it names the poem it assumes and gives questions that work for
any poem; for a poem it does not hold it invents no gloss and no background and says the poem is not in its bank.
The background says what is not known rather than filling the gap. The teacher checks every gloss and every fact
against the textbook, and decides what is taught.

#### 文言文疏通 `classical_text`

Drafts what a passage of classical Chinese needs: key words, the particles and their uses with an example from the
text, sentence translations, where the punctuation goes, the gist and questions. It is given the passage, with or
without punctuation, the notes, and the class's subject, grade and stage. The offline provider holds the eight
particles every junior text leans on and ten classic sentences; for any other text it gives the method (what to
look for in the words, how to judge a particle, the 留、替、调、补、删 of translation, how to punctuate) and says
the text is not in its bank. The teacher checks every gloss, every use of a particle and every translation against
a dictionary and the textbook's notes.

#### 作文评分量表 `essay_rubric`

Drafts the criteria an essay is judged on: four dimensions, each with a weight and what excellent, pass and
developing work looks like, and how to use the scale. It is given the essay title or the genre, the notes, and the
class's subject, grade and stage. The offline provider holds a rubric for each of the eight genres a school writes
in (narrative, argument, expository, imaginative, response to a text, letter, speech, material-based) and says so
when the genre is not named. The scale describes work and scores no one: the weights show how much each dimension
matters, and the draft says in words that it is not converted into a mark. The teacher decides the criteria.

#### 作文批改建议 `essay_feedback`

For one student's essay, drafts what is already done, a comment on the first sentence of each paragraph, a summary
comment, revision advice by aspect and the sentences that are too long, each with what is wrong and how to fix
it. It is given the essay, the title and requirements the teacher typed, and the class's subject, grade and stage;
the paragraphs, sentences, characters and long sentences are counted by rule in the service, sent with the request
and returned beside the draft. It gives no score, no grade and no comparison with anyone. The wording rules of
`feedback-language-zh` run over every line the model wrote, except the sentences quoted from the essay, before the
draft is returned, and what they flag is marked in the text and returned with the draft. The teacher writes the
comments on the work.

#### 作文命题 `essay_prompt`

Drafts a writing prompt: a title, a short material, the requirements, three angles to write from and what the
marking will look for. It is given the theme or the unit's writing topic, the notes, and the class's subject, grade
and stage. The material is an original description of a situation, never a quotation. The offline provider holds
the themes a primary or junior class writes on most; for any other theme it gives a general frame built from the
topic and says so. It sets no word count of its own: the draft says the count follows the grade's requirement.

#### 汉字书写指导 `hanzi_teaching`

For each character, drafts the pinyin, the radical, the structure, the common mistake, how to write it and words it
makes, then a dictation list and practice tasks. It is given the characters or words the teacher pasted, the notes,
and the class's subject, grade and stage; the service extracts the distinct characters by rule (at most twelve for
one draft) and returns how many there were beside the draft. The offline provider holds the characters of the eight
most-taught poems that have one plain reading, each checked by hand; a character it does not hold is said to be
not held and left to a dictionary. The teacher checks every character against a dictionary before teaching it.

#### 字词句基础 `words_review`

Drafts a review of the basics: polyphonic characters with their readings and an example, synonyms and antonyms,
collocations, model sentences and the pitfalls. It is given the focus (for example polyphonic characters), or a
lesson or unit name, the notes, and the class's subject, grade and stage. The offline provider holds a general bank
and gives the most entries to the focus named in the topic; a lesson it does not hold gets a general review and a
check note that says so. The teacher decides what is practised, and checks every reading, synonym, antonym and
collocation against the textbook and a dictionary.

#### 整本书阅读 `whole_book`

Drafts a plan for reading one book with a class: guide questions, a staged plan with the chapters or weeks each
stage covers and its task, note-taking tasks, discussion activities and how the reading is assessed. It is given
the book's title, the notes, and the class's subject, grade and stage. The offline provider holds eighteen books a
primary or junior class reads most, with the chapter ranges of a common edition; for any other book the plan is in
weeks without chapter names, and the check note says so. The assessment sets no score. The teacher checks the
chapter ranges against the copy the students hold, and decides the plan.

#### 口语交际 `oral_communication`

Drafts a speaking activity: the situation, three topics, what is required of the speaker and the listener, a
rubric that describes what to look for, and the steps the activity runs in. It is given the speaking topic, the
notes, and the class's subject, grade and stage. The offline provider holds the topics a primary or junior class
practises most (storytelling, listening, introducing oneself, phoning, asking and persuading, speaking, discussing
and debating, interviewing, recommending, sharing one's life); for any other topic it gives a general activity and
says so. The rubric gives no mark. The teacher decides what is used.

### 5.4 Maths and science (数学与科学)

**一题多解 `math_solutions`.** The teacher pastes one maths problem and, if they have them, the wrong
answers they have seen in the class. The draft gives two or three solutions to the problem, each with its idea,
its steps and the key that makes it work, names the methods they use — 数形结合, 分类讨论, 方程思想, 转化, 假设,
列表, 枚举 and the like — and lists where students lose marks, including the wrong answers the teacher typed.
The teacher decides which solutions are shown, and must work every one through with the numbers of the question
before it reaches a class: the draft gives routes, not answers. It is not a solver, and it never marks a student's
work.

**数学建模与综合实践 `math_modeling`.** Given a topic, the draft sets out a project a class can run: the real
problem, five steps from asking the question to showing the product, what the class makes, the assessment points
and the materials. Every number in it comes from the class's own measuring and collecting, so nothing in the draft
is a figure about the school. The teacher decides whether the project is safe and doable — tools, place, electricity,
allergies — and what is actually run. It is not a lesson plan and it schedules nothing.

**知识结构梳理 `concept_map`.** Given a topic, the draft gives an indented outline of it, the relations between
its concepts, example directions and the pairs students confuse. The outline can be handed out as it stands. The
teacher decides the structure that is taught and checks every concept, formula and example against the textbook
the class uses; editions differ in wording and in the order of topics. It quotes no textbook or standard text.

**公式定理卡片 `formula_cards`.** Given a topic, the draft makes one card per formula or theorem: the
expression with what each letter stands for, the conditions it holds under, the mistakes students make with it, a
way to remember it and a small worked example. A formula without its conditions is the usual source of mistakes,
so the conditions are part of the card. The teacher checks every card against the textbook before it is used.
It holds the formulas of primary and junior maths and science and invents none.

**生活中的科学 `science_phenomenon`.** Given a science topic, the draft gives everyday phenomena that show it,
each with the principle behind it, where the principle is applied and a way to open the lesson, with questions to
ask and the misconceptions to expect. The teacher checks every scientific claim — cause and effect, numbers and
units — and the safety of anything that is demonstrated. It is not an experiment design and it does not replace a
demonstration the teacher has not run.

**计算题规范与验算 `calculation_format`.** The teacher pastes one calculation. The draft gives the layout the
working must be written in — arithmetic with the steps shown, an equation with one transformation per line, or a
physics or chemistry calculation with 已知, 求, 解, 答 and units throughout — where marks are lost on it, how to
check the answer, and a model answer. The teacher decides what is insisted on in the class and checks the model
answer line by line. It does not answer the teacher's question: the model is a separate, simple example.

**题型归纳 `question_types`.** Given a topic, the draft lists the kinds of question it is asked in, each with
what it tests, a template a student can follow, one worked example and one variation, and what to review. The
teacher decides what is given out, checks every example and answer, and changes the numbers to suit the class.
It is a revision summary, not a test paper, and it sets no work.

### 5.5 English (英语)

The six tools of this area draft material for a school's English lessons. The material itself is in
English, at the level of the class's stage; the notes for the teacher are in Simplified Chinese. Each tool is given
the topic the teacher typed (in English or in Chinese), the class's subject, grade and stage, the subject's core
competencies and the notes; no student's name is gathered. The topic is matched to a bank of the ten topics the
compulsory-education textbooks share (school, family, shopping, weather, travel, hobbies, health, environment,
technology, culture), each at primary and at junior secondary level. A topic outside the bank gets a general
answer at the right level, and the check note says that the offline provider does not hold that topic. A class in
senior secondary gets the junior material and a note that says so. A class stored as "ELA" is read as an English
class.

#### Listening script (`listening_script`)

Drafts a listening script for a topic, multiple-choice questions with their answers and the skill each one tests
(detail, main idea, inference, numbers and time, or attitude), and notes for recording it: speed, voices, how many
times to read, the pauses and a trial reading. The words in the script, the reading time at the speed for the
stage and the number of questions are worked out by rule and shown beside the draft. The teacher decides what is
recorded: every word of the script is checked first, and the facts and health claims in it are checked against a
reliable source. It is not a recording and not an exam paper.

#### Speaking task (`speaking_task`)

Drafts a pair speaking task for a topic: the situation, the two roles, sentence frames at the level of the class,
a rubric of three or four dimensions, and the errors a Chinese learner is most likely to make, each with the wrong
sentence and the fix. The rubric looks at what the students say and how they say it; it never gives a mark or a
rank. The teacher decides whether the task is used in class and what the class is assessed on. It is not a test
and not a score.

#### Reading material (`reading_material`)

Drafts a reading passage of 80 to 150 words in primary and 150 to 250 in junior secondary, questions of four kinds
(detail, word meaning, inference, main idea) with an English answer and a Chinese explanation of each, and a
glossary. The length the stage calls for, the length of the passage that comes back and whether it is within the
range are worked out by rule. The teacher decides what is used: every fact in the passage is checked, along with
the level of its words and sentences and the answers. A story or legend in a passage is reading material, not
history.

#### Grammar focus (`grammar_focus`)

Explains a grammar point in Chinese, with English examples, practice items with their answers and a Chinese note
on each, and the errors to expect. The offline provider holds the fifteen points the compulsory years teach, from
the present simple to prepositions; any other point gets a general lesson on sentence patterns. The teacher
decides how deep to go, because the same point is taught at different depths in different grades. It does not
replace the textbook, and it quotes no textbook or standard.

#### Guided writing (`writing_guide`)

Drafts a writing guide for one kind of text: an analysis of the task in Chinese, an English outline, useful
English expressions, a rubric in Chinese and a model text in English. The offline provider holds thirteen kinds
of writing, from a self-introduction to a chart essay, each with a model at primary and at junior secondary level;
the length of the model and the length suggested for the stage are worked out by rule. The teacher decides what
is given to the class. The model is there to be read for its structure and language; it is never to be handed in
as a student's work, and the rubric is for revision, not for marks.

#### Vocabulary memory (`vocab_memory`)

Drafts a short list of five or six words for a topic at the level of the class. Each word has its phonetic
transcription (British IPA), its part of speech, its Chinese meaning, a memory aid in Chinese, an English example
and a collocation, and the draft ends with five steps for going over the list. The teacher decides the list: every
transcription, meaning and example is checked against a dictionary. The memory aids are ways to remember a word;
the few that say where a word came from are to be checked like the rest.

### 5.6 Exams and evaluation (考试与评价)

The seven tools in this area draft the documents a school produces each term. None of them ranks students, none
states a cause the marks do not show, and none lets a model be the only source of a number a rule can work out: every
figure a rule can compute is worked out in the service, sent with the request and shown beside the draft. Nothing is
saved, published or sent.

**双向细目表 `exam_blueprint`.** Drafts the two-way specification table of an exam: knowledge points by ability
level (了解, 理解, 掌握, 运用), question type, marks and difficulty (易, 中, 难), with a summary of how the marks fall. It
is given the scope the teacher named, the class's subject, grade and stage, and the subject's core competencies. The
offline answer draws the knowledge points from a bank of the scopes each subject's teachers most often examine; a scope
the bank does not hold is answered with general rows and the check note says so. The rows add up to 100 marks. The
teacher decides the blueprint: whether every knowledge point belongs to the exam's scope, and whether the levels and
difficulty are right against the textbook and the curriculum standard. It quotes no standard text.

**试卷结构设计 `exam_paper_plan`.** Drafts the parts of a paper: each part's question type, number of questions,
marks each and the minutes suggested for it, with the difficulty mix and the pace of the paper. It is given the scope
the teacher named and the class's subject, grade and stage. The length of the exam is worked out by rule from the
stage (60 minutes in primary, 90 in junior secondary, 120 in senior), sent with the request and returned beside the
draft; the offline answer shares exactly that many minutes out over the parts. The teacher decides the paper, and
adjusts the total marks, the number of questions and the length of the exam to what the school actually sets. The
offline answer designs a 100-mark paper; it is not the school's own paper.

**成绩质量分析 `score_analysis`.** Drafts what one piece of work shows about a class: an overview, a judgement on
each question (掌握较好, 基本掌握, 需要重点讲评 or 待教师判阅) with what to do about it, and teaching advice. It is given
the class's figures from the work turned in, worked out by rule, with no student's name and no student's answers. It
needs work turned in: with none it refuses. The figures are shown beside the draft, which states no figure of its own.
The offline answer turns each question's correct rate into a word by rule (0.85 and above, 0.7 to 0.85, below 0.7). The
pass line (60%) and the excellence line (85%) are the platform's defaults, and the check note says that a school may
set its own. The teacher decides what the analysis says. It does not say why an answer was wrong, and it ranks nobody.

**试卷讲评设计 `exam_review`.** Drafts the plan of the lesson that goes over a piece of work: goals, the questions
to focus on with what the marks show and how to go over each, follow-up practice, and a timed plan for one class
period. It is given, per question, the prompt, the correct rate, the wrong options chosen most often and the
discrimination index, all worked out by rule, and it needs work turned in. The questions to focus on are those under
70% correct. The marks show which answers were wrong, never why, so the offline answer says for each question that
the cause is for the teacher to confirm, and reports only what the answers show. The teacher decides what is
reviewed and why students answered as they did. The draft makes no judgement about the cause of an error.

**综合素质评价评语 `holistic_comment`.** Drafts a termly comment on one student of the teacher's class across the five
dimensions of the comprehensive quality evaluation (思想品德, 学业水平, 身心健康, 艺术素养, 劳动与社会实践), with the
evidence for each and one suggestion. It is given the student's first name, grade and stage, attendance and work
counts for the last 30 days, and up to three approved feedback comments; the service works out which dimensions the
record covers (work and approved feedback for 学业水平, attendance for 身心健康) and sends that list. Only a covered
dimension carries evidence, quoted from the record; the others are written as 暂无记录. The wording of the comment and
the suggestion goes through the same deterministic check as feedback, and the flags are returned beside the draft. The
teacher decides the words that go in the record and fills in what the platform does not hold. The draft carries no
mark, no comparison, no label, no risk level and no cause.

**中高考备考计划 `exam_prep_plan`.** Drafts the plan for the last stretch before the entrance exam: four rounds
with their period, goal, tasks and check, the points to cover, revision strategies and what to do to look after
wellbeing. It is given the subject and the exam the teacher named, with the class's subject, grade and stage. The
offline answer holds the usual points of each subject's 中考 and 高考; a subject or an exam it does not hold is
answered in general terms and the check note says so, as it does when the topic names a subject or an exam that does
not match the class. Looking after wellbeing is never left empty. The teacher decides the plan, against the region's
own exam guide and the school's pace. It promises no result.

**考前心理辅导 `exam_stress`.** Drafts a session for students before or after an exam: goals, timed activities for
one class period, techniques students can use, signs to watch for and when to refer. It is given the topic and the
notes the teacher typed and nothing else: the service reads no class and no student. The offline answer holds
sessions for the topics teachers most often name (anxiety, sleep, how students feel after a result, tiredness from
revision) and a general one for anything else. The referral line is always present and says to turn to the school's
心理辅导室 or to a professional when a student stays distressed. The teacher decides what is run. The draft diagnoses
nothing and claims nothing about any student's condition.

### 5.7 Teaching research (教研与教师发展)

The six tools of this area are the documents of a school's teaching-research group (教研组) and of a
teacher's own professional life. All six are the same shape: a topic, and the notes the teacher types. Nothing is
read from the database — no class, no student, no other teacher — and nothing is saved. Each returns a draft in
Simplified Chinese that a person reads, corrects and decides what to do with.

#### 集体备课纪要 (collective preparation minutes) `collective_prep`

Drafts the minutes of a collective preparation meeting from the record of the discussion. The teacher pastes what
was discussed; the draft sorts the lines into the agenda, the points made, what was agreed, who does what by when,
and what follows. A duty names the person only when the record names one; otherwise it names a role (主备教师,
教研组长, 备课组), and a duty with no deadline in the record says so rather than inventing one. The group decides
what the minutes say: the draft records the discussion, it does not settle it, and it adds no agenda, duty or
deadline the record does not hold. When the record names no agenda, the draft offers the agenda a group usually
works through for that kind of lesson and says in the check note that this is a template to be rewritten.

#### 听评课记录 (lesson observation record) `lesson_observation`

Drafts the record an observer keeps of a lesson, from the observer's own notes. The draft sets out an overview,
the highlights and suggestions the observer wrote, the six dimensions a school observes a lesson by (教学目标,
教学内容, 教学方法, 课堂互动, 教学效果, 教学基本功) with what was seen under each, and the questions the observer
wants to raise. A dimension the record does not reach says so. The record describes what was seen and heard; it
does not judge the teacher, and the offline provider only sorts the observer's lines by the words they contain.
What is said to the teacher afterwards is the observer's decision, and the teaching-research group's.

#### 小课题研究方案 (small research topic plan) `research_topic`

Turns a classroom topic and the background behind it into a plan: the research question, why it matters, two or
three methods, the three stages with their tasks and outcomes, the expected results and a note on feasibility.
The plan is a draft for the group to discuss and for the school to approve; the question, the methods and the
steps are settled by people. It quotes no policy document or standard by article, and states no conclusion as
settled.

#### 职称述职报告 (title review statement) `title_statement`

Drafts the statement a teacher makes when applying for a professional title or a post, from the teacher's own
account of their work. Every list in the draft is built from the lines the teacher typed: teaching, research,
service, shortcomings. Nothing is added that the notes do not state, because a claim in a title application has to
be true and backed by evidence. Where the notes are silent — no shortcomings, no plans — the draft says so instead
of writing something for the teacher. The teacher decides, and checks every claim against their own records
before signing.

#### 师德师风自查 (professional ethics self-check) `ethics_prompt`

Drafts a self-check against the professional ethics expected of a Chinese teacher: a checklist with a reminder
for each item and where the teacher says they stand, the risks and commitments the teacher wrote, and the things
a teacher must not do (有偿补课, 体罚或变相体罚, 收受礼品礼金, 歧视学生, 泄露学生隐私 and the rest). An item the notes
do not speak of is marked 需改进, never 已做到: a self-check that passes itself is worth nothing. The school sets
its own code, so the check note says to check the list against the school's 师德师风承诺书; what is signed is the
teacher's decision.

#### 教师AI素养自评 (teacher AI literacy self-assessment) `teacher_ai_literacy`

Sorts how a teacher uses digital and AI tools now into the five dimensions of the 2022 teacher digital literacy
standard (数字化意识, 数字技术知识与技能, 数字化应用, 数字社会责任, 专业发展), with advice for each, a staged path
and the kinds of resources that can help. The current state of a dimension says only what the notes say; where
the notes are silent the draft writes 备注中未提及 rather than filling the gap. The resources are kinds —
training courses, teaching-research activities, platform manuals — and never a link. The teacher checks the
dimension names against the standard and decides the plan.

### 5.8 Homeroom teacher (班主任、德育与心育)

The ten tools of this area draft the work a 班主任 does around the class: the class meeting, the Monday flag-raising
speech, the class rules, the home visit, and the lessons in anti-bullying, mental health, safety, labour, aesthetics
and traditional culture that the 2022 curriculum standards ask for. Seven of them read nothing from the database and
work on the topic the teacher types; the three lessons in labour, aesthetics and traditional culture work on one of
the teacher's own classes and add its subject, grade, stage and core competencies. Every draft is in Simplified
Chinese, ends with a note saying what to check, and is shown to the teacher alone. Nothing is saved, published or
sent, and no draft names a student.

**主题班会设计 `class_meeting`.** Drafts a class meeting for a theme the teacher types: three goals, four timed
stages with what happens in each and what it is for, what to prepare, how to follow up and what to be careful about.
The stages take 35 minutes, the length of a class meeting in most schools. The offline provider holds a plan for the
themes a class meeting is usually about, from the first day of term and manners to exam nerves and leaving school; a
theme it does not hold gets a general plan built from the theme, and the check note says so. The teacher decides what
is run. It singles no student out, and it is not a record of anything that happened in the class.

**国旗下讲话 `flag_speech`.** Drafts a two-to-three-minute speech for the flag-raising ceremony and says how long
it takes to read. The offline provider composes a real speech from the theme: a greeting, an opening, two points, a
line for the students and the closing words; the minutes are worked out from the length of what it wrote, at about
200 characters a minute. It holds a speech for the themes usually spoken about, such as the motherland, gratitude,
labour, reading, safety and the new term, and writes a general one for anything else. The speaker decides what is
said. It quotes nobody and invents no quotation; the check note asks for any fact in it to be verified before it is
read out.

**班级公约 `class_rules`.** Drafts the rules a class agrees on, with what the class agrees to do and what follows
when a rule is broken, the rewards, how to put the rules in place and what to be careful about. The teacher types
what the rules are about and describes the class in the notes; the offline provider adds the rules that the topic
names to the four every class needs, and cannot read the notes. What follows a broken rule is always educational: a
reminder, a conversation, making it right. The cautions say, and the instruction forbids, corporal punishment,
fines and public humiliation. The class and the teacher decide the rules. It is not a disciplinary record.

**家访提纲 `home_visit_outline`.** Drafts what to ask and say on a home visit: the purpose, the questions, the
points to talk about, what the record should hold and the cautions. The teacher types why they are visiting. The
offline provider holds an outline for the usual reasons, from a first visit and learning difficulties to low mood,
absence and family hardship, and writes a general one for anything else. Every answer keeps four cautions: make an
appointment first, go with a second teacher, do not raise sensitive matters in front of the child, and keep the
family's privacy. The teacher decides what is asked. It names no student, labels no family, and is not a home visit
record.

**防欺凌教育 `bullying_lesson`.** Drafts a lesson on bullying: the goals, the signs a student who is being
bullied may show, what a student should do, five stages of the lesson, where to get help and notes for the teacher.
The teacher types the kind of bullying or the theme. The offline provider knows hitting, name-calling, online
bullying, leaving a classmate out and taking money or property, and writes a general lesson for anything else. Every
answer names where a student can get help: the homeroom teacher, the school's counselling room, the moral education
office, parents and the police. The teacher decides what is taught. It never asks a student to face it alone, never
has the two sides confront each other, and is not a report on any real incident.

**心理健康教育课 `mental_health_lesson`.** Drafts a lesson in mental health education: the goals, four timed
activities, the techniques to practise, the signs to watch for and when to refer. The teacher types the theme. The
offline provider holds a lesson for the themes a school teaches, from managing feelings and exam nerves to
friendships, setbacks, sleep and leaving school, and writes a general one for anything else. It diagnoses nothing
and says of no student that they have a condition; it names signs and always says to turn to the school's 心理辅导室
or to a professional, and to act at once when safety is at risk. The teacher decides what is run, and the check note
asks for the school's counsellor to look over it first.

**安全教育课 `safety_lesson`.** Drafts a lesson on one kind of safety: the goals, the points every student needs
to know, cases with the right action, activities and a mnemonic. The teacher types the kind of safety. The offline
provider holds road, fire, drowning, food, electricity, fraud, earthquake, crowd-crush and online safety, and writes
a general lesson for any other kind. The check note asks the teacher to check every safety claim, emergency number
and case against what the local authority and the school currently say. The teacher decides what is taught. It is
not a substitute for the school's safety procedures, and it holds no drill record.

**劳动教育任务 `labor_education`.** Drafts labour tasks for one of the teacher's own classes: the task, its steps,
what it produces and how it is judged, then a second task that puts the tools and the place back in order, the safety
notes and what the family can do at home. The teacher types the theme; the class's stage sets the last safety line.
The offline provider holds the tasks a school usually sets, from class duty and tidying a school bag to growing
plants, cooking, crafts, volunteering and mending books, and writes a general one for anything else. The safety notes
are never empty. The teacher decides what is done. The criteria judge the task, never a student, and it is not a
record of who did what.

**美育活动 `aesthetic_activity`.** Drafts an activity in aesthetic education for one of the teacher's own classes:
four stages from looking to showing, what to look for in the work and how it is shown. The teacher types the theme.
The offline provider holds calligraphy, painting, choir, opera, dance, paper-cutting, photography, recitation,
instruments, the school grounds and drama, and writes a general activity for anything else. The criteria judge the
work and the taking part, never the student, and no work is ranked. The teacher decides what is run. It is not an
art grade.

**中华优秀传统文化教育 `culture_education`.** Drafts a traditional-culture activity for one of the teacher's own
classes: what the theme is about, the works or kinds of works to look for, four stages of the activity and the
values the theme carries. The teacher types the theme. The offline provider covers the Spring Festival, Mid-Autumn,
Dragon Boat and Double Ninth festivals, the twenty-four solar terms, calligraphy, paper-cutting, opera, reading the
classics, the four classic novels, the Silk Road, the four inventions, tea, porcelain, poetry, etiquette, the zodiac,
martial arts, Chinese medicine and cultural heritage sites, and writes a general activity for anything else. It
names a work or a kind of work and never writes a quotation; the check note asks the teacher to verify every title,
author, attribution and quotation against an authoritative edition. The teacher decides what is taught.

### 5.9 School and family (家校沟通)

The six tools a teacher uses to work with families. Four of them read nothing from the database: they draft from what the
teacher types. Two are about one student of the teacher's own class and use only the counts and the approved feedback the
teacher can already see. Nothing is saved, sent or published; the teacher decides what is said and what goes out.

#### Parent meeting plan

`parent_meeting` drafts a 90-minute agenda for the theme the teacher types, with what to say in each part, the points
to make, ways for parents to take part and what to follow up afterwards. The offline provider holds prepared content for
the themes a head of year actually types, from the start of term to exams, safety, screens, reading and exams; for a
theme it does not hold it writes a general agenda and says so. The draft never announces a ranking and never compares
children: one talking point says so in words, and anything about an individual child is left to a private conversation.
The teacher checks the agenda against the class and the school's time, and decides what is said.

#### Class group notice

`group_notice` turns the matter the teacher wants to announce into a notice for the class group, a short version, three
reminders for families and the etiquette of a class group. The etiquette list is the same five rules every time: no
rankings in the group, no naming and criticising a child in the group, no flooding the group, private matters stay
private, and an important notice gets a reply. The offline provider lists the teacher's notes as they were typed and says
it could not draft from them, so nothing is invented. The teacher checks the time, the place and what families must do,
and decides what is posted.

#### What to say to a parent

`parent_talk` drafts a difficult conversation: the goal, an opening line, the facts, three sentences that show
understanding, suggestions, a close and what not to say. The topic is the purpose of the call and the notes are the
situation the teacher observed. The facts are the notes and nothing else: the offline provider restates each line and
adds no cause of its own, and when nothing was recorded the list is empty and the check note says so. The teacher checks
every fact against what they saw and decides what is said.

#### Family education guidance

`family_edu_advice` drafts advice for the family of one student of the teacher's class: each piece of advice has an
aspect, a practice to try at home and the law or guideline it rests on, named in words and never by article, with the
misconceptions to drop and three activities. It is given the student's first name, grade and stage, the counts of work
turned in, not turned in and still due over the last 30 days, and up to three approved feedback comments the teacher has
already released; those counts come back beside the draft as figures. The offline provider chooses advice from keywords in
the notes and says it could not use the notes themselves. The draft is for the teacher, not for the family: the teacher
checks the wording of the law or guideline against the current text and decides whether anything is sent.

#### Care and support plan

`care_plan` drafts what the school will do for a child whose family needs support: measures with how often they happen
and which role owns them, emotional support for the child, the kinds of help the school or the community can offer, and
the cautions. The title is neutral and neither the title nor the text labels the child or the family. The owner of a
measure is a role, such as the head of year, the school counsellor or the student affairs office, never a person's name.
It is given the student's first name, grade and stage, the attendance and work counts for 30 days and what the teacher
typed; no risk level, behaviour incident or mark is gathered. The teacher checks the measures against what the school
can really offer and decides what the school does.

#### After-school service plan

`after_school_service` drafts the programme a school runs after classes: three goals, a weekly timetable of courses
with what each does and who teaches it, four safety points, the rule on taking part and fees, and how the programme is
assessed. The teacher of a course is a role, such as a school teacher, a visiting teacher or a volunteer, never a name.
The rule on fees is the same in every draft: taking part is voluntary, any charge follows the local rules and is
published, and taking part is never tied to marks or prizes. The teacher checks the timetable against the rooms, the
staff and the local rules, and decides the programme.

### 5.10 Family education (家庭教育)

The tools a parent uses at home. Each one is about the parent's own child and restates only what that family can already
see: the child's first name, grade and stage, and for the homework tool the work due and the approved feedback. Each draft
is shown at once and labelled as written by AI and not a teacher's report. Nothing is saved, and nothing is shared with
the school. The family decides what to do.

#### Helping with homework

`homework_coach` drafts how a parent can help with homework without doing it for the child: three principles, four
steps (before, during, after and on time), what to avoid, and three things to say. It is given the child's first name,
grade and stage, the Double Reduction limit for the grade, the titles of the work due and the approved feedback the
family can already see. The limit is the one for the grade (none in grades 1 and 2, 60 minutes in grades 3 to 6, 90 in
junior secondary), and the draft says so rather than inventing a time. It never gives an answer or a step of a
solution. The family decides what is done at home.

#### A family agreement on screens

`screen_time_pact` drafts an agreement for the family on phones, tablets and computers: four or five clauses, each
with the reason for it, tips that help the agreement hold, what follows if it is broken, and a closing reminder that the
point is to help the child manage time. The minutes a day are a suggestion worked out from the child's stage, and the
draft says the family agrees the number. A consequence is never a punishment that shames the child: the draft only
offers adjusting the time the next day and renegotiating the agreement, and says in words that sarcasm, humiliation and
comparison are not used. The family reads it, agrees the times with the child and decides what to adopt.

#### Sleep and looking after the eyes

`sleep_eye_care` drafts a routine through the day, four habits that protect the eyes, four things about the home
environment, and when to see a doctor. The hours of sleep come from the Ministry's sleep-management notice by rule, ten
in primary, nine in junior secondary and eight in senior secondary, and are sent with the request and returned beside the
draft; the bedtime in the routine is the wake time minus those hours, so it is arithmetic a person can check. The check
note says this is general guidance and that a doctor advises on a child's eyes. It is not a diagnosis and it does not
replace an examination.

#### Talking with your child

`parent_child_talk` drafts three sentences a parent can say to their child about the topic they typed, how to listen,
two feelings the child may have and how to respond, and what not to say. The offline provider holds prepared words for
the topics a parent actually raises, from marks and homework to friends, strong feelings, lying, refusing school and
mistakes; for a topic it does not hold it writes general words and says so. Nothing in it judges or labels the child. The
parent adapts the words to their own child and decides what is said.

#### Supporting your child through exams

`exam_family_support` drafts how a family can carry a child through exam season: practical help, ways to stay calm,
the routine to keep, what to avoid and the signs that mean it is time to ask for help. It says not to tie marks to
rewards, punishment or pocket money, and not to discuss the child's marks in front of relatives. The signs are signs,
not a diagnosis; the last of them says to contact the head of year or the school counsellor, and to seek professional
help when it is needed. The family decides what to change at home.

#### The duties of a guardian

`family_edu_duties` sets out what a guardian is expected to do under the Family Education Promotion Law: each duty
with what it looks like at home and the law named in words, never by article, the misconceptions to drop and where to
turn for help. The check note says the list is a general summary, not legal advice, and that the law's own text governs.
It is a starting point for a family, not a compliance document for the school.

### 5.11 Student: the six coaching turns

Features 75 to 80 of `docs/10-one-hundred-ai-features.md`. Each is a coaching turn in the study
partner, inside a space a teacher published. The coach asks about work the student brought; it
never writes anything the student could hand in.

| Feature | Name | The student types | The coach asks | It never |
| --- | --- | --- | --- | --- |
| `coach_poetry` | 古诗品读 | One line of a poem, up to 80 characters | What picture the line brings up, and what the poet may be feeling | Gives a reading, or says what the poem means |
| `coach_essay` | 作文修改 | A passage of their own writing, up to 600 characters | Three questions, on content, structure and language, quoting the student's words | Rewrites a sentence, or supplies content |
| `coach_wrong_answer` | 错题反思 | A wrong answer and what they did, up to 300 characters | The kind of mistake (知识, 方法, 审题, 计算, 习惯) and the step that was missed | States the right answer |
| `coach_speaking` | 英语口语 | One or two English sentences, up to 200 characters, with Latin letters | A short continuation in English, then one question about a word that could be said differently | Lectures on grammar |
| `coach_hanzi` | 汉字书写 | Exactly one Chinese character | Its radical, its structure, and the characters it could be confused with | States a stroke order as fact |
| `coach_review_plan` | 复习计划 | The exam and the days left, up to 100 characters | To split the content into three parts and say which is weakest | Makes the plan |

#### How a turn runs

It is an ordinary study-partner turn with a different task, and nothing in the pipeline is
separate for it:

1. The limit of the mode is checked in `coachInSession` (`src/lib/services/ai/student.ts`), before
   anything is stored or sent. The student is told what to type, in Chinese.
2. `handleCoachTurn` runs the deterministic safety check on the text, stores the redacted text,
   calls the provider with the coaching prompt, applies the answer check to the reply, writes the
   transcript with `meta.coach` set to the mode, and writes the audit row with the mode as its
   feature.
3. The prompt (`buildCoachSystemPrompt`) asks a configured model for Simplified Chinese (English
   for the speaking turn), two to four sentences, at most one or two questions (three for the
   essay turn), no claim of feelings, and no statement that the tool is checking anything.

The offline provider's replies are in `src/lib/ai/providers/demo-coach.ts`. They are
deterministic, never throw and never name the student. The character turn holds a hand-checked
bank of common characters (two parts, radical, structure, a look-alike); for a character that is
not in the bank it says so and sends the student to a dictionary.

#### Where things are

- `src/lib/ai/guardrails.ts`: `SCHOOL_COACH_MODES`, the six tasks, the prompt rules
- `src/lib/ai/coach.ts`: the withheld line of each mode
- `src/lib/ai/providers/demo-coach.ts`: the offline replies
- `src/lib/services/ai/student.ts`: the limits, and `SessionCoachMode`
- `src/app/api/tutor/sessions/[id]/coach/route.ts`: accepts the six modes
- `src/app/(app)/student/tutor/[sessionId]/TutorChat.tsx`: the buttons and the labelled boxes
- `src/lib/i18n/features/student.ts`: the words, in English, Spanish and Chinese
- `src/lib/ai/directory.ts`: `COACH_FEATURES`
- Tests: `src/tests/unit/guardrails.test.ts`, `src/tests/unit/demo-provider.test.ts`,
  `src/tests/integration/tutor.test.ts`

#### Known limits

- The answer check also looks at words the coach quotes from the student, so a reply is withheld
  when the words it quotes hold the answer to a problem in the space. The essay reply quotes three
  sentences of the passage, each cut to 24 characters; the speaking reply quotes one word; the
  poetry reply quotes at most one character of the line, for this reason.
- A Chinese phrase the safety patterns do not hold is caught only by the model's second look, and
  not at all when the offline provider answers. The Chinese patterns were written by people who are
  not native speakers; §6 says what that means.

### 5.12 Compliance (合规与治理)

Eleven drafts that help a school run its use of AI in line with Chinese law and policy, plus the privacy
notice that was built first. Every one is written for a school leader, is drafted in Simplified Chinese from
the platform's own records and settings, and ends with a note saying what to check. None of them is legal
advice: each names the law or measure in words, quotes no article, and says that a person qualified in the
law must review the text before it is used. Nothing is saved, published, filed or sent.

#### 个人信息保护告知书 (privacy_notice)

Drafts the notice to families about the personal information the platform holds. It is given the school
name, the kinds of information the platform holds and what each is used for, how long study-partner
transcripts are kept, whether the school has students under 14 and the school's contact. A person qualified
in the law decides the wording before it is given to anyone. It is not a privacy policy for the platform
itself, and it does not replace the school's own records of what it processes.

#### 监护人同意书 (guardian_consent)

Drafts the consent form for the personal information of students under 14. It is given the same facts as the
notice, so the items are the platform's own purposes, each with who sees the information and how long it is
kept, and it says how a guardian withdraws consent. The school decides the text and when a guardian is
asked to sign. It is not a record that consent was given: the platform's own consent records are what show
that.

#### 个人信息保护影响评估 (privacy_impact_assessment)

Drafts the assessment of what processing students' personal information means for the people it is about:
each activity with its purpose, the information it needs and why it is necessary, then each risk with a
level and a measure, and a conclusion. The activities are the platform's own; the levels follow the
school's settings, such as whether it has students under 14 and how long transcripts are kept. The school
decides the assessment. It is not a filing, and it does not show that the measures are in place.

#### 教育APP备案材料 (app_filing)

Drafts the list of materials for filing an education app, each with what to prepare and whether it is
ready, a statement for the school to sign, and the questions to ask the operator or the authority. It is
given the app's name, its purpose and the leader's notes; nothing is marked as ready unless the notes say
so. The school files the app itself on the province's education-app filing system. It is not a filing, and
it does not check the materials.

#### AI生成内容标识方案 (ai_labeling)

Drafts where AI-generated content appears in this school and how it is labelled: the visible labels, the
labels kept in the file, the wording to use and a checklist. It is given the features the audit log shows in
use over the last 30 days, as names and counts, so the scheme names the places where a label is actually
needed. The school decides the scheme. It does not check that anything has been labelled, and it cannot say
which pages of the platform can carry a label.

#### 算法与生成式AI备案 (algorithm_filing)

Drafts the materials for filing the platform's algorithm, a description of what the algorithm does and the
safety assessment points. It is given the service's name, its purpose, whether the school has switched the
AI features on and the grades open to the study partner. The school or the platform's operator files them.
It is not a filing, and the description is written from what the platform does, not from the operator's own
technical documents.

#### 数据安全与出境 (data_security)

Drafts the classes of data the school holds with their level, examples and measures, what must be confirmed
about cross-border transfer, the storage measures and a checklist. The platform cannot tell where the
school hosts its data, so the storage and cross-border items are written as things to confirm. The school
confirms each one. The draft does not show that any measure is in place, and it does not decide whether
data leaves the country.

#### 未成年人保护合规审计 (minor_audit)

Audits the requirements for protecting minors against the platform's own records: the audit log, the safety
alerts and the consent records, as counts only, together with the school's settings. Each requirement gets
a basis, a status and what the records show, and anything that is not met gets a line in the fixes. A
requirement the records cannot show is marked 待核实 and never 符合, so the audit cannot be read as a clean
bill of health. The school decides the findings; it does not replace the school's own check or an
inspection.

#### 防沉迷与青少年模式 (anti_addiction)

Drafts the measures that keep students from spending too long in the study partner, each with its basis and
what is actually done, the time rules, what a guardian can do and the messages shown to students. It is
given the school's session limit and the grades open to the study partner. The school decides the design.
The draft says where the platform does not yet do something, and it does not show that a measure is
enforced.

#### 进校园应用审核意见 (tool_whitelist)

Reviews a tool the school is thinking of letting in against seven dimensions: filing, personal information
protection, protection of minors, content and values, fees, necessity for teaching, and data security. It
is given the tool's name, its purpose, what data it would get and the leader's notes. The verdict is
补充材料后再审 unless the notes say the tool is filed and its data handling is known, because the school
has to check the filing itself. The school decides whether the tool is admitted.

#### 生成式AI使用规范 (ai_use_rules)

Drafts the school rule on generative AI: the rule itself, what students and teachers must do, what is
prohibited, and the declaration a student writes on submitted work about how AI was used. It is given the
grades open to the study partner, the school's approved statement and the three stage rules of the 2025
guideline. The prohibitions always include copying generated content as homework or an exam answer, using
AI in an exam, and putting exam material or personal information into an AI tool. The school publishes the
rule it decides on.

#### 试题保密检查 (exam_material_check)

Checks whether a text the leader is about to put into an AI tool looks like exam material. The detection is
by rule: the markers of a paper, a numbered section heading, a page marker. The risk is worked out by rule
too and set on the draft, so the model cannot change it. Only the words around each marker are sent to the
provider, never the whole text, and the text is not stored. With no marker the draft still says the text may
be exam material and that the person decides what is done with it.

### 5.13 Safety and health (安全与健康)

#### 突发事件应急预案 `emergency_plan`

For a school leader, this drafts the response plan for one kind of event — fire, earthquake, food
poisoning, a stampede, severe weather, an infectious disease outbreak, an injury or violence on
site, or anything else the leader types. It is given the school's name, the kind of event and the
leader's notes, and returns the response steps with the role that owns each, the deadline and the
action, together with the evacuation and scene handling, the reporting, the drills and the contacts.
A person decides the plan: the routes, the phone numbers and the deadlines are the school's own,
and the draft says to check them against the local emergency authority's guidance and the school's
existing plan. It names roles and never people, holds a plan for each of the eight kinds of event,
and says so when the offline provider has none for what was typed. It is not a substitute for the
school's own plan, and it does not file anything with anyone.

#### 食品安全与营养 `food_safety`

For a school leader, this reviews a menu, or a concern about the food, and returns an overall
opinion, the nutrition points, the food safety points and what to change in the kitchen. It is
given the school's name and the text the leader typed — the menu, or the worry. The offline answer
reads the kinds of food it recognises from that text and says plainly what it cannot judge. A
person decides what changes in the kitchen; the check note says to check the draft against the local
market-supervision and health authority's requirements and to have a nutritionist look at the menu.
It computes no calories or portions, quotes no standard by article, and is not a food safety
inspection.

#### 传染病防控 `disease_control`

For a school leader, this drafts the measures for a disease or an outbreak, stage by stage — daily
prevention, a case found, an outbreak, recovery and return to school — and for each measure names
in words the school practice it rests on: 晨午检, 因病缺勤追踪, 消毒通风, or reporting to the CDC
and the education bureau. It is given the school's name, the situation the leader typed and the
notes. A person decides the measures, with the health authority: frequencies, concentrations and
reporting deadlines are the local authority's, and the check note says that the local health
authority's instructions take precedence and that the school reports to 疾控 and 教育局. It never
cites an article of a law or regulation, never names a student, and never invents a concentration
or a deadline.

#### 心理危机干预预案 `psych_crisis_plan`

For a school leader, this drafts the school's plan for a student in crisis: the signs to notice,
who does what and by when, where to refer, what to record and what to train. It is given the
school's name, the leader's notes, and the counts of the platform's own safety alerts for the last
30 days — how many in all, how many of high severity, how many still open, and how many in each
category. Nothing else: no student, no excerpt of a conversation, no handling note. A person
decides the plan, and the check note says the local health and mental health authorities' guidance
takes precedence. It diagnoses nothing and claims nothing about any student; the alert counts are
prompts raised inside a study partner conversation, and the draft says so. The referral list is
never empty and always names the school's 心理辅导室, a 医疗机构 and the local 精神卫生中心.

### 5.14 District and equity (区域与公平)

#### 集团化办学帮扶 `school_group_plan`

For a school leader, this drafts the plan a school group agrees on: the goals, the measures with
the body responsible, the timing and the expected result, what the group shares, and how it judges
whether the work helped. It is given the school's name and the leader's notes describing the
group. A person decides the plan — the group's own charter and annual plan settle the measures,
the timing and the assessment, and the check note says so. The responsible body is always 牵头校,
成员校 or 教研组长, never a teacher or a student, and the assessment is for improvement rather
than for ranking schools or teachers. It is not a substitute for the group's own meeting.

#### 乡村教育支持 `rural_support`

For a school leader, this drafts what a school or a district does to support rural schools: the
measures with who they reach and how, the teaching visits and surveys, the kinds of resources to
use, and what to be careful about. It is given the school's name and the leader's notes about the
rural schools. A person decides the support, fitting it to the size, staffing and network
conditions of the schools concerned. Resources are named by kind — 国家智慧教育平台, 省级平台,
校本资源, paper and local resources — and never by address, so the draft cannot go stale when a
link changes. It quotes no policy by article and collects no data from anyone.

#### 数字鸿沟评估 `ai_divide`

For a school leader, this drafts where the gaps are in the school's own use of the study partner,
what those gaps risk, what the school could do, and what the data cannot show. It is given the
school's name, the leader's notes, the counts of study partner sessions, students and minutes for
the last 30 days with the same counts by grade, and the counts of guardian consent granted,
withdrawn and not yet answered. A person decides what the school does, after asking the students
and teachers concerned. The draft states no cause for any gap, because the counts do not show one,
and `limits` says what the counts cannot show — whether a student has a device or a network at
home, for one. It names no student, judges no student or teacher, and is not a measure of learning.

#### 随迁子女与留守儿童专项 `mobile_students_report`

For a school leader, this drafts the report a school writes about migrant children and children
left behind: the summary, the situation to be filled in, the measures the school takes, the advice
and the limits of the data. It is given the school's name, the leader's notes from the school's own
records and home visits, and a note saying that the platform holds nothing about which students are
migrant or left behind. A person decides what is reported: the numbers and family circumstances
come from the school's own enrolment records and home visits, and the principal reviews it before
it is sent. The draft infers nothing about a child's status from attendance, marks or behaviour,
names no student, and says in `limits` what the platform does not hold. It is not a register of
students and files nothing with anyone.

## 6. Where the build differs from the design

Every feature in §2 is built, with the route, the studio entry, the three-language words and the tests the pattern
requires: 94 tools and six coaching turns, 100 in all. These are the differences from what §2 and §3 describe.

**The hundred**

- **`homework_weekly`.** A day's `totalMinutes` is the whole day's homework, this subject's plus the minutes
  other subjects have set, so `withinCap` and `overCapDays` compare it with the grade's cap, not with the
  remaining minutes. Comparing with the remaining minutes would count other subjects' homework twice.
- **`interdisciplinary`.** The number of periods is worked out by rule and shown as a figure, not as a section.
- **`lesson_design`.** The length of the period is sent as a fact and shown as a figure. In grades 1 and 2 the
  homework line is practice done in class, since those grades have no written homework.
- **`lesson_reflection`.** The notes are required: there is nothing to reflect on without them.
- **`inquiry_lab`.** A topic with no experiment in it gets an inquiry from sources rather than a laboratory plan.
- **`homework_quality`.** The issues the service finds by rule are added to the model's, so the clearest cases
  are caught whichever provider answers.
- **`hanzi_teaching` and `essay_feedback`.** Both return figures worked out by rule (the characters found,
  and the paragraph, sentence and character counts).
- **English.** An English or ELA class is sent as 英语 with the English core competencies, because the Chinese
  system's subject table reads ELA as 语文. Senior secondary is given the junior material with a note. The seeded school has
  no English class, so the integration tests insert three.
- **`exam_blueprint`.** The level and difficulty are plain strings; the allowed words are stated in the
  instruction, not enforced by the validator. The offline paper is designed for 100 marks.
- **`holistic_comment`.** The attendance, work and feedback counts are returned as figures beside the draft.
- **Teaching research.** The offline answers do read the notes, sorting their lines by keyword, and say so.
- **School and family.** The notice and the talking-points tools list the teacher's notes as they were typed and
  say that the offline provider could not draft from them. Where lines were dropped or cut, the note says so.
- **`screen_time_pact`.** The offline answer suggests 30, 45 or 60 minutes by stage, as a figure the family agrees.
- **Student.** The essay turn asks its three questions, one each on content, structure and language; the other five
  ask one or two. The six modes are named in the pipeline's own turn type.
- **`exam_material_check`.** Only the words around each marker are sent to the provider, never the whole text:
  sending exam material to a model would defeat the tool. The risk level and the hits are set by the rule.
- **`data_security`.** No law is named beyond those in the list below; 《数据安全法》 is not named.
- **`ai_use_rules`.** An empty statement falls back to the school's saved approved-use statement.
- **`rural_support` and `mobile_students_report`.** Both take a required notes field, which §2 did not name.

**The platform**

- **One product, not a China edition.** The tools were first built under China-specific names and paths. They
  were renamed, and the facts they depend on moved behind the school system, so that nothing in the product
  frames them as a separate edition. The prompts and the offline answers are the Chinese system's content and
  still name its standards and rules, as content for that system should.
- **The safety floor speaks Chinese.** The deterministic checks in `src/lib/ai/safety.ts` had English patterns
  only, so a student writing in Chinese was protected only by the model's second look, and not at all with the
  offline provider. Every check now has Simplified Chinese patterns, tested against phrases it must catch and
  schoolwork it must leave alone.
- **A Chinese name is reduced to its given name.** Every place that sent the part of a name before the first
  space now uses `firstNameOf`, which drops the family name from a name written without a space (and from one
  written with a space, family name first). The name scrubber does the same.
- **The audit log's excerpt** is the redacted text, as before; a Chinese mobile number, address, name or account
  is redacted with the rest.

**Reviewed.** Every area was read by a reviewer who had not written it, and who ran the offline answers and the
services against concrete inputs. The six reviews found 68 defects; each was fixed and covered by a test. They
were of these kinds:

- **Privacy.** A Chinese name written without a space was sent whole; text a teacher pasted (an essay headed
  with a student's name) was sent without the scrubbing every other service applies; a test checked for a name
  with a space and so passed whatever was sent.
- **Safety.** The Chinese crisis patterns flagged ordinary sentences ("不要活在别人的眼里", "我想离开这里") and
  missed plain ones ("活着有什么意思", "我吃了安眠药"); phone numbers written with separators and the tail of an
  address survived redaction; the reply checks were English-only.
- **Content.** A wrong statement in a worked solution, an inverted rule for writing a character, a poem or a
  classical text matched by its title alone, a passage that invented a study, a bank entry used for the wrong
  subject.
- **Claims a draft makes.** A notice promising a deletion the platform does not perform, a self-check that
  marked a stated failure as done, counts labelled with a period the query did not apply, lines dropped
  silently while the note said the text was listed as written, a figure the model was left to produce that a
  rule could compute.

The reviewers are not native Chinese speakers and not lawyers. The banks were checked by hand, entry by entry
or by wide sampling, not against a dictionary; a Chinese-speaking teacher and a reviewer qualified in Chinese
law should read the content and the compliance drafts before a school relies on them.

**Not built, deliberately:** photo search or any feature that hands a student an answer; a score for a student's
essay; facial-recognition attendance; a detector of AI-written work; any public ranking of students. The reasons
are in §1.

## 7. What we are not claiming

- The policy and curriculum facts in `src/lib/domain/systems/cn-k12.ts` were written from the published texts as read on
  20 December 2026. A school must check them against the current official text before relying on a draft.
- A compliance draft is not legal advice. The Personal Information Protection Law, the Minors Online Protection
  Regulations and the education-app filing rules need a reviewer qualified in Chinese law.
- The offline provider's answers are templates over the facts it is given. A configured model writes better
  prose over the same facts; it can also be wrong, which is why every draft is checked by a person.
- Nothing here is evidence that BrightPath improves learning or saves time in any school. No such study
  has been run.
