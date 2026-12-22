# Fifty more AI features

**Date:** 21 December 2026
**Status:** all fifty are designed and built. This document says what each feature does, what is sent to a model,
what a person decides, what each one is not, and how each one is built. §9 lists where the build differs from the
design. The ten features of [08-ai-features.md](./08-ai-features.md) and the seven built-in drafting tools are not
counted again here.

## 1. How the fifty were chosen

The three rules of the product requirements decide whether a feature can be built at all:

1. **AI drafts, people decide.** Nothing AI-generated reaches a student or a family until an educator approves it,
   except the study partner's own coaching turns, which run inside teacher-set guardrails.
2. **Support thinking, don't replace it.**
3. **Safety before the model.** The deterministic safety check runs before any model call and can stop the turn.

Two features sit alongside rule 1 rather than inside it, as two of the first ten did, and say so where they are shown:
a parent who asks for a summary, an activity, a translation or a progress note about their own child gets it at once,
labelled as written by AI and as not a teacher's report, because it restates only what the family can already see.
A reader who asks for a translation gets a machine translation at once, labelled.

Given that, the order is by: how serious the gap is that the feature closes, how strong the evidence is that the gap
matters ([01-research.md](./01-research.md), [07-tools-landscape.md](./07-tools-landscape.md)), and how many people it
reaches. The ranking is a judgement, not a measurement.

What the fifty add, in the words of the tools landscape: the largest measured teacher time savings are in
**preparation**, not grading; the one large measured harm is **answer-giving to students**; attendance outreach has the
most consistent association with outcomes; workflow automation (forms, routing) is where the larger time savings are
reported; and the gaps nobody fills are a complete substitute hand-off, plain-language interpretation for families,
and governance that is more than a checklist.

## 2. The fifty at a glance

| # | Feature | Tool | For | What the AI does | What a person decides |
|---|---|---|---|---|---|
| 1 | Explain your thinking | `self_explain` | Student | Checks that a student's own explanation names the steps, and asks about one that is missing | Nothing: it is a coaching turn in the transcript |
| 2 | Say it another way | `rephrase` | Student | Restates the study partner's last message in simpler words | Nothing: it is a coaching turn |
| 3 | What does this word mean? | `word_help` | Student | Explains one word from the task, in the topic, with an example | Nothing: it is a coaching turn |
| 4 | One thing I learned | `session_reflection` | Student | Asks one follow-up question about what the student says they learned | Nothing: it is a coaching turn, and the teacher reads it |
| 5 | A lesson in my language | `lesson_translate` | Student | Translates one AI literacy lesson | The student still answers the check, which is marked by the original lesson |
| 6 | Help me start | `stuck_starter` | Student, teacher | Asks one guiding question on an assignment question the teacher has opened to coaching | The teacher opens the assignment and sets how far the coaching may go |
| 7 | Exit ticket | `exit_ticket` | Teacher | Drafts two or three quick questions with answers | What is printed or used |
| 8 | Rubric for a task | `rubric_draft` | Teacher | Drafts marking criteria and what to look for | The criteria |
| 9 | Bilingual word list | `vocabulary_list` | Teacher | Drafts key words with plain meanings, examples and translations | Which words are used, and whether the translations are good enough to send home |
| 10 | Common misconceptions | `misconceptions` | Teacher | Lists likely misconceptions, how to spot them and a quick check | What to teach |
| 11 | Worked example | `worked_example` | Teacher | Writes a step-by-step example with what to say out loud | What is used in class |
| 12 | Reading passage | `reading_passage` | Teacher | Drafts a short passage with comprehension questions | Whether every fact is right, and whether to use it |
| 13 | Reading-level check | `readability_check` | Teacher | Explains the reading difficulty of a text and lists hard sentences and jargon | What to change |
| 14 | Word problems | `word_problems` | Teacher | Drafts problems in a real-life context, with answers and steps | Whether the arithmetic is right, and what is used |
| 15 | Discussion questions | `discussion_questions` | Teacher | Drafts open questions with follow-ups and what to listen for | Which questions are asked |
| 16 | Reteach practice | `reteach_practice` | Teacher | Drafts a short practice set from an assignment's gaps | What is published, and to whom |
| 17 | Parallel quiz | `quiz_variant` | Teacher | Drafts a second form of a quiz, same skills, different questions | What is published |
| 18 | Question quality check | `item_check` | Teacher | Flags ambiguity, giveaways, weak wrong options and reading level in a draft quiz | What to change before publishing |
| 19 | Plain-language instructions | `instructions_plain` | Teacher | Rewrites an assignment's instructions as clear steps, with a line for families | What is copied into the assignment |
| 20 | Student-friendly rubric | `student_rubric` | Teacher | Rewrites a rubric as "what I need to do" statements | What is shared with students |
| 21 | AI-use statements summary | `ai_use_summary` | Teacher | Groups a class's AI-use statements into themes, with no names | What to discuss with the class |
| 22 | Short-answer marking suggestion | `short_answer_score` | Teacher | Suggests a score for one answer the teacher judges, with the reason | The score |
| 23 | Conference talking points | `conference_points` | Teacher | Drafts what is going well, what to discuss and what to ask a family | What is said |
| 24 | Report comment | `report_comment` | Teacher | Drafts one paragraph on a student's term | The words that are sent |
| 25 | Study-partner problems | `space_problems` | Teacher | Drafts reference problems, hints, steps and answers for a space | What is saved in the space |
| 26 | Coaching instructions | `space_instructions` | Teacher | Drafts how the study partner should coach in a space | What is saved in the space |
| 27 | Cover lesson | `cover_lesson` | Teacher | Drafts a lesson a substitute can run, from the work still due | What is left for the substitute |
| 28 | Class study-partner use | `class_ai_use` | Teacher | Describes how a class uses the study partner and suggests adjustments | Whether to change a space |
| 29 | Teacher message into a session | `teacher_reply` | Teacher | Drafts a short message that moves a student's thinking forward | What is sent |
| 30 | Class update for families | `class_update` | Teacher | Drafts a short class update in the school's three languages | The words, and whether to send |
| 31 | Reply from rough notes | `reply_draft` | Teacher | Turns a teacher's notes into a clear reply in the family's language | What is sent |
| 32 | Good news message | `good_news` | Teacher | Drafts a positive message from specific facts | What is sent |
| 33 | Form draft | `form_draft` | Teacher, leader | Drafts a form's title, description and fields from a plain description | The fields, and whether to publish |
| 34 | Form responses summary | `form_summary` | Teacher, leader | Groups free-text answers into themes, with no names | What to follow up |
| 35 | Feedback translation | `translate` | Parent | Translates approved teacher feedback | Nothing: the original stays beside it |
| 36 | Form translation | `form_translation` | Parent | Translates a form's title, description and field labels | The family signs the original |
| 37 | Home learning ideas | `home_activities` | Parent | Suggests concrete activities tied to the child's current work | What to do at home |
| 38 | Help writing a reply | `parent_reply_help` | Parent | Turns a parent's notes into a clear reply in the school's language | What is sent |
| 39 | Progress over the term | `term_progress` | Parent | Explains the term so far in plain language | What to ask the teacher |
| 40 | Talking about AI | `ai_talk_guide` | Parent | Drafts conversation starters from the school's approved-use statement | What is said at home |
| 41 | Message thread summary | `thread_summary` | Parent, teacher | Summarises recent messages: what was agreed, what is to do | What to act on |
| 42 | Early-warning briefing | `ew_briefing` | Leader | Drafts a meeting briefing from the early-warning counts | What the team does |
| 43 | Equity review questions | `equity_questions` | Leader | Drafts the questions a team should ask about differences between groups | What is checked, and what is done |
| 44 | AI use report | `ai_use_report` | Leader | Drafts a one-page report on AI use for the board | What is published |
| 45 | Staff briefing | `staff_briefing` | Leader | Drafts a five-minute briefing for staff on one AI topic | What is said |
| 46 | Safety patterns | `safety_patterns` | Leader | Describes patterns in 30 days of alerts, with no excerpts or names | What the safeguarding team checks |
| 47 | Attendance outreach plan | `attendance_outreach` | Leader | Drafts an outreach plan and a first message for a flagged student | Who contacts the family, and what is sent |
| 48 | Support plan review | `intervention_review` | Leader | Compares a plan's goal with the record before and after it started | Whether the plan is working, and what changes |
| 49 | Family wording for a tool | `tool_family_summary` | Leader | Rewrites a tool's purpose and data in plain language for families | The words families see |
| 50 | Plain-language policy statement | `policy_statement` | Leader | Rewrites the approved-use statement and lists what a family would still not know | The statement the school publishes |

Two cross-cutting features are not in the table because no model writes anything for them:

- **AI features page** (`/ai-features`): every feature, what it does and who decides, for anyone signed in.
- **Draft rating**: two buttons under every draft, "Useful" and "Not useful", recorded in the audit log so a leader
  can see which features produce drafts people find unhelpful.

## 3. How each one is built

A feature is six files. The pattern is in `src/lib/ai/features/exit-ticket.ts`, `src/lib/services/ai/teacher-planning.ts`
(`draftExitTicket`), `src/app/api/teacher/ai/exit-ticket/route.ts`, `src/components/ai/MaterialsStudio.tsx`,
`src/lib/i18n/features/planning.ts` and the two test files `features-planning.test.ts` and `ai-planning.test.ts`.

**1. The feature file**, `src/lib/ai/features/<tool-name-with-dashes>.ts`. It exports the input and output types,
`is<Name>`, and one `defineFeature("<tool_name>", { schema, instruction, validate, demo, sample })`.

- Input and output are plain data: strings, numbers, booleans, arrays, objects. No student id, no email address, no
  full name, no date of birth, no address. A first name only where the draft speaks to or about that person.
- `schema`: `type: "object"`, `additionalProperties: false`, every property in `required`; the same for every
  nested object; arrays have `items`; fixed sets are `enum`. Do not use `minItems` or `maxLength`: the service and
  the validator enforce sizes.
- `validate`: built from `isObject`, `hasKeys`, `str`, `strArray` in `./shared`. It turns away extra keys at every
  level, not only missing ones.
- `instruction`: what to write, in which language, and what not to write (no invented facts, no labels, no
  comparisons between students, no causes, no claims about feelings).
- `demo`: the offline provider's answer. Deterministic: no network, no randomness, no clock. It reads the payload
  with `asString`, `asCount`, `asNumber`, `asStringArray`, so a malformed payload cannot throw, and it never throws
  for an unknown topic. It composes the answer from the facts it is given. Where it uses a bank of questions or
  words by topic and nothing matches, it returns a general answer and says so in the note field.
- `sample`: a realistic input. The registry test runs `demo(sample)` and checks the answer against the schema.
- Keep the exported name and the tool name as the area barrel has them.

**2. The service**, `src/lib/services/ai/<area>.ts`. One exported function per feature.

- Check the role, then the relationship, with a query that returns nothing for a person who is not allowed. A class
  or a student of another teacher is reported as `not_found`, so nothing about it leaks.
- Gather the smallest set of facts the feature needs. Text from the request is trimmed and capped.
- Call `runFeature("<tool_name>", input)` and return `audited(actor, "<tool_name>", result, summary)`, with any
  facts worked out by rule returned beside the draft.
- Write to the database only where the feature says so.

**3. The route**, `src/app/api/<role>/ai/<kebab-name>/route.ts`:
`export const POST = aiRoute([roles], async ({ user, body, params }) => { ... })`, with `text(body.x, max)` from
`@/lib/api` and `AiFeatureError("invalid", ...)` for bad input. `aiRoute` checks the session and role, counts the
request against the person's limit, parses the body and maps errors to statuses.

**4. The component**, in the props contract of its stub. A client component that uses `useAiCall`, `DraftPanel`,
`ProviderNote`, `RateDraft`, `SummaryList`, `CopyDraftButton`, `Field` and `Button`. It shows a reply that arrives
late only under the inputs it was made from. Every draft is labelled as AI and carries a note on who sees it.
Nothing is saved, published or sent without a deliberate press.

**5. The words**, `src/lib/i18n/features/<area>.ts`: `feature.<tool_name>`, `ai.<tool_name>.about`, and every key the
component uses, in English, Spanish and Chinese, with the same `{placeholders}`.

**6. The tests.** `src/tests/unit/features-<area>.test.ts` runs the offline provider through `demoProvider.runTool`
and checks the answers and the validator. `src/tests/integration/ai-<area>.test.ts` calls the route handler with
`apiRequest`: every role that must be turned away (401, 403, 404 for another teacher's class), the draft itself, the
audit row, that nothing was saved, and that neither the payload sent to the provider nor the draft contains a
student's full name.

### The studio pattern

Where a page offers several tools, one component holds one form and a list of tools. `MaterialsStudio` is the
pattern: a tool is an entry in a `TOOLS` array with its keys, endpoint, payload builder and a `render` function; the
studio holds the form, runs the selected tool, and shows one result in a `DraftPanel` with a `ProviderNote` and a
`RateDraft`. `AssignmentStudio`, `StudentStudio` and `BriefingsStudio` follow it.

### What every feature must not do

- Send a student's full name, email, date of birth or address to a provider. Send a first name only where the
  feature's table row in §5 says so.
- Send a risk level, a behaviour incident or a score as a fact to a family-facing draft.
- Write a draft that compares a student with another, labels a student, or states a cause the data does not show.
- Reach a student outside the study partner's guardrails. The five coaching turns (§4.1) run through the study
  partner's own provider call, with the same safety check, the same answer check and the same transcript.
- Decide anything. A feature returns a draft; the person decides.

## 4. The features

### 4.1 Student: six

Five of the six are coaching turns. A coaching turn is a study-partner turn with a different prompt, so it runs
through `provider.tutorReply` and not through `runFeature`, and it goes through the same pipeline as any other turn:

1. The session is active and belongs to the student.
2. `assessStudentMessage` runs on the text before anything is stored or sent. A safety concern gets the same fixed
   message and the same alert as an ordinary turn, and no model call is made for it.
3. The provider is called with the coaching prompt for the turn and the recent conversation.
4. `sanitizeTutorReply` runs on the reply, and `containsFinalAnswer` is checked against every problem in the space.
   A reply that states an answer is replaced by a safe line that asks the student what they have tried. A
   restatement may say what the message it restates already said.
5. The student's text (redacted) and the coach's reply are stored in the transcript with `meta.coach` set to the
   mode, the session counts are updated, and an audit row is written with the mode as its feature.

The coach writes in the student's language, never claims feelings, and never says it is checking anything.

**1. Explain your thinking (`self_explain`).** A button in the study partner, "Explain how I solved it", opens a
box. The student writes how they solved the problem; the coach says one thing the explanation makes clear and asks
about one step it leaves out. It is not a judgement and gives no score.

- Sent: the topic, the problem's question (not its answer or steps), the student's explanation, the grade, the
  student's first name, the language.
- Offline: it looks for the words and numbers of the problem's steps in the explanation. When they are
  all there it asks which step was hardest and why; otherwise it asks what the student did first and what
  they did next.
- Route: `POST /api/tutor/sessions/[id]/coach` with `{ mode: "self_explain", text }`.

**2. Say it another way (`rephrase`).** A button under the study partner's last message. The coach restates that
message in simpler words, keeps the meaning, adds nothing, and ends with the same question. No student text.

- Sent: the study partner's last message, the grade, the language. The answer check runs only when the original
  message did not contain the answer.
- Offline: swaps known formal words for plain ones and splits long sentences, and says what it did.
- Route: `POST /api/tutor/sessions/[id]/coach` with `{ mode: "rephrase" }`.

**3. What does this word mean? (`word_help`).** The student types one word from the task. The coach gives a
one-sentence meaning in the context of the topic and one example sentence. It does not solve or hint at the problem.

- Sent: the word, the topic, the problem's question (not its answer), the grade, the language.
- Offline: a small glossary by word; a word it does not hold is answered with a line that says so and suggests
  asking the teacher.
- Route: `POST /api/tutor/sessions/[id]/coach` with `{ mode: "word_help", text }`. A word is at most 40 characters
  and contains no digits.

**4. One thing I learned (`session_reflection`).** When the student ends a session that has at least two student
messages, a box asks for one sentence about what they learned. Writing one is optional: leaving it empty ends the
session at once. The coach asks one follow-up question, both are stored in the transcript before the recap, and
the session ends. The teacher reads both.

- Sent: the sentence, the topic, the grade, the language.
- Offline: a fixed follow-up question that quotes the sentence and asks for an example to explain at home.
- Route: `POST /api/tutor/sessions/[id]/end` with an optional `{ reflection }`.

**5. A lesson in my language (`lesson_translate`).** On the AI literacy page, "Read this lesson in my language"
translates one lesson: its title, its paragraphs, the check question and its options. Nothing is stored, and the
check is still marked against the original lesson.

- Sent: the lesson's English text, the target language.
- Offline: returns the English text with `available: false`; the page says the offline provider cannot translate.
- Feature file: `lesson-translate.ts`. Service: `src/lib/services/ai/student.ts`.
  Route: `POST /api/student/literacy/translate` with `{ lessonId }`. Component: on the AI literacy page.

**6. Help me start (`stuck_starter`).** A teacher opens an assignment to coaching and chooses how far it may go:
0 is off, 1 asks a guiding question, 2 may also give the question's own hint. A student working on a question
presses "Help me start" and may type what they have tried. The coach asks one guiding question and never states the
answer. The student's text is not stored, because the product keeps no draft history; the number of helps is in
the audit log.

- Sent: the question, the question's own hint when the level allows it, the student's text (redacted), the grade,
  the language. The answer is never sent; it is used only by the answer check.
- The answer check runs against the correct option's text or the first accepted answer, whichever the question has.
- At most five helps per question, counted from the audit log. The first two ask a guiding question; from the
  third, level 2 may add the hint.
- Schema: `assignments.starter_level INTEGER NOT NULL DEFAULT 0`, added by `ensureColumn` like the other late
  columns. Service: `src/lib/services/ai/student.ts`. Routes: `POST /api/student/assignments/[id]/starter` with
  `{ questionId, text }`, and `PATCH /api/teacher/assignments/[id]/coaching` with `{ level }` for the teacher of
  the class. Components: a toggle in the class page's assignment table, and a button in the assignment form.

### 4.2 Planning: nine

All nine are tools of `MaterialsStudio` on `/teacher/materials`. The form is the class, the topic and notes, or the
class and a pasted text for the one text tool. Each service function takes `{ classId, topic, notes }` or
`{ classId, text }`, checks the class is the teacher's own, and sends the class's subject and grade. Nothing is
saved or published; the teacher checks, prints or copies.

**7. Exit ticket (`exit_ticket`).** Built; it is the pattern.

**8. Rubric for a task (`rubric_draft`).** From a task title and a description, three or four criteria, each with
what to look for and a suggested number of points.

- Output: `{ title, criteria: [{ criterion, lookFor, points }], teacherNote }`.
- Offline: a bank by task type (writing, problem solving, project, presentation) and a general set when nothing
  matches.

**9. Bilingual word list (`vocabulary_list`).** Six to ten key words for a topic, each with a plain meaning, an
example sentence, and the word in Spanish and in Chinese.

- Output: `{ title, terms: [{ term, meaning, example, translations: [{ locale, term }] }], teacherNote }`.
- The translations are machine translations and the note says so; the teacher decides whether they are good enough
  to send home.
- Offline: a bank by topic with its translations; a topic it does not hold gets general study words and a note.

**10. Common misconceptions (`misconceptions`).** Three or four likely misconceptions, what a student says or does
that shows each one, and a quick question that finds out.

- Output: `{ items: [{ misconception, sign, check }], teacherNote }`.

**11. Worked example (`worked_example`).** One problem worked step by step. Each step says what the teacher would
say out loud and what to watch for.

- Output: `{ problem, steps: [{ step, say, watchFor }], answer, teacherNote }`.

**12. Reading passage (`reading_passage`).** A passage of 150 to 250 words on the topic at the grade's reading
level, with three comprehension questions and their answers.

- Output: `{ title, passage, questions: [{ prompt, answer }], teacherNote }`.
- The note must say to check every fact: a generated passage can state things that are not true.

**13. Reading-level check (`readability_check`).** The one text tool: the teacher pastes any text. The service
works out the figures by rule (sentences, words, mean sentence length, the share of sentences over 20 words, and a
Flesch–Kincaid grade estimate) and sends them with the text. The tool explains the figures, lists the hardest
sentences with plainer versions, and lists jargon with plain words.

- Output: `{ summary, hardSentences: [{ sentence, why, plainer }], jargon: [{ term, plain }], teacherNote }`.
- The summary and the note must say that the grade level is an estimate, not a placement.

**14. Word problems (`word_problems`).** Four problems in the context the teacher names (cooking, sport, travel),
each with its answer and the steps.

- Output: `{ title, problems: [{ prompt, answer, steps }], teacherNote }`.
- The note must say to check the arithmetic.

**15. Discussion questions (`discussion_questions`).** Four open questions on the topic or the text, each with a
follow-up and what to listen for.

- Output: `{ questions: [{ question, followUp, listenFor }], teacherNote }`.

### 4.3 Assessment: nine

**16. Reteach practice (`reteach_practice`).** From an assignment's gaps: a short practice set of three to five
questions with an answer key and a rubric, in the same question format as a quiz. The teacher edits it and
publishes it as a new assignment, or saves it as a draft.

- Sent: the assignment title, subject and grade, and for each question below 70% correct its prompt, the correct
  rate, the most common wrong answer and the teacher's explanation. No student's name or id.
- Output: `{ title, description, questions, rubric, teacherNote }`, where `questions` is the quiz question shape
  (`id`, `type`, `prompt`, `points`, `options`, `correctIndex`, `acceptedAnswers`, `hint`, `explanation`) and
  `rubric` is the rubric shape (`id`, `criterion`, `lookFor`).
- Service: `src/lib/services/ai/teacher-assessment.ts`. Route: `POST /api/teacher/assignments/[id]/reteach`.
  Component: `AssignmentStudio`, which posts the edited set to `POST /api/teacher/assignments` with
  `aiGenerated: true`.

**17. Parallel quiz (`quiz_variant`).** A second form of an existing quiz: the same skills and difficulty, with
different numbers, wording or contexts, and its own answer key.

- Sent: the assignment's questions with their answers and its rubric. These are the teacher's own material and
  carry no student data.
- Output: the same shape as reteach practice.
- Offline: it can only vary a question it has a bank entry for and reorder choices; it says so in the note and
  leaves a question it cannot vary unchanged and marked.
- Route: `POST /api/teacher/assignments/[id]/variant`. Component: `AssignmentStudio`, which publishes it the same
  way as reteach practice.

**18. Question quality check (`item_check`).** On the planner's quiz draft, before it is published. For each
question: ambiguity, a giveaway (the right answer is longer, more specific or differently formatted than the wrong
ones; the hint gives it away), a weak wrong option (implausible, a duplicate, "all of the above"), a reading level
above the grade, and a question the rubric does not cover.

- Sent: the draft's questions with their answers, the draft rubric, the grade.
- Output: `{ items: [{ questionId, prompt, issues: [{ kind, note, suggestion }], verdict }], overall, teacherNote }`
  with `kind` one of `ambiguity`, `giveaway`, `weak_distractor`, `reading_level`, `mismatch`.
- A rule-based check runs in the service on every question, so the clearest cases are caught whichever provider is
  in use; the model's issues are added to it, as the feedback wording check does.
- Route: `POST /api/teacher/ai/item-check` with `{ classId, questions, rubric }`; the questions are checked with
  `validateQuestions`. Component: a button in `PlannerForm`.

**19. Plain-language instructions (`instructions_plain`).** An assignment's instructions as short numbered steps a
student can follow, and one line that tells a family what the work is and when it is due.

- Sent: the title, the description, the question prompts, the grade.
- Output: `{ steps, familyNote, teacherNote }`.
- Route: `POST /api/teacher/assignments/[id]/instructions`. Component: `AssignmentStudio`, with a copy button.

**20. Student-friendly rubric (`student_rubric`).** A rubric rewritten as statements a student can check themselves.

- Sent: the assignment title and its rubric.
- Output: `{ title, items: [{ criterion, whatToDo }], teacherNote }`.
- Route: `POST /api/teacher/assignments/[id]/student-rubric`. Component: `AssignmentStudio`.

**21. AI-use statements summary (`ai_use_summary`).** What a class said about how it used AI on one assignment.

- Sent: the assignment title, the statements without names (at most 30, 200 characters each), and the counts the
  service works out by rule (none, checking, ideas, drafting, editing, other).
- Output: `{ overview, themes: [{ theme, count, example }], followUp, teacherNote }`. No student is named.
- Route: `POST /api/teacher/assignments/[id]/ai-use`. Component: `AssignmentStudio`.

**22. Short-answer marking suggestion (`short_answer_score`).** For one answer a rule could not mark: a suggested
score, the reason, what is missing, and how sure the suggestion is.

- Sent: the question, its points, the student's answer, the rubric, the grade.
- Output: `{ suggestedPoints, maxPoints, reason, missing, confidence }` with `confidence` one of `low`, `medium`,
  `high`.
- The service clamps the suggested points to the question's range. An empty answer gets zero and a fixed reason
  without a model call.
- The suggestion is never saved: the product has no per-item score, and the teacher decides.
- Route: `POST /api/teacher/submissions/[id]/score-suggestion` with `{ questionId }`. Component:
  `ShortAnswerScore`, under the answer on the grading page.

**23. Conference talking points (`conference_points`).** For one student of a class: what is going well, what to
discuss, questions to ask the family, and next steps to agree.

- Sent: the student's first name, the grade, the last 30 days of attendance counts, the work set in this teacher's
  classes (turned in, missing, due soon), up to three approved feedback comments, and minutes with the study
  partner. No risk level, behaviour or score.
- Output: `{ goingWell, toDiscuss, questionsToAsk, nextSteps, caution }`.
- Route: `POST /api/teacher/classes/[id]/conference-points` with `{ studentId }`. Component: `StudentStudio`.

**24. Report comment (`report_comment`).** One paragraph on a student's term in the school's language, a sentence
on strengths and a sentence on the next step.

- Sent: the same facts as conference points, and the subject.
- Output: `{ comment, strengths, nextStep, teacherNote }`.
- The service runs the feedback wording rules over the model's comment and revises or marks anything they flag, as
  the feedback check does, so the draft cannot carry deficit language, a label, a comparison or an absolute.
- Route: `POST /api/teacher/classes/[id]/report-comment` with `{ studentId }`. Component: `StudentStudio`.

### 4.4 Classroom: six

**25. Study-partner problems (`space_problems`).** Three reference problems for a space, each with keywords, hints,
worked steps and the answer, written for the space's guardrails.

- Sent: the space title and topic, the class's subject and grade, the guardrails, the teacher's instructions if any.
- Output: `{ problems: [{ id, prompt, keywords, hints, steps, answer }], teacherNote }`.
- The service checks the problems with `validateProblems` before returning them.
- Route: `POST /api/teacher/ai/space-problems` with `{ classId, title, topic, guardrails, instructions }`.
  Component: `SpaceDrafts`, which calls `onProblems`; the teacher saves the space to store them.

**26. Coaching instructions (`space_instructions`).** The instructions a space gives the study partner: how to
coach this topic, what language to use, what not to do.

- Sent: the same facts as the problems.
- Output: `{ instructions, rationale, teacherNote }`.
- Route: `POST /api/teacher/ai/space-instructions`. Component: `SpaceDrafts`, which calls `onInstructions`.

**27. Cover lesson (`cover_lesson`).** A 45-minute lesson a substitute can run, built from the work still due and
the spaces of a class.

- Sent: the class name, subject, grade and period, the work still due (titles, due dates, descriptions), the
  spaces (title, topic, instructions, guardrails, time limit) and the size of the roster. No student name, and no
  risk level, attendance, behaviour or grade.
- Output: `{ title, objective, timeline: [{ minutes, title, whatToDo }], whatToCollect, ifStudentsAreStuck, teacherNote }`.
- Route: `POST /api/teacher/classes/[id]/cover-lesson`. Component: `CoverLesson`, on the hand-off page.

**28. Class study-partner use (`class_ai_use`).** How a class used the study partner in the last 30 days, per
space: sessions, minutes, students using it, messages, answer requests, full solutions shown, help requests and
how far up the hint ladder sessions got. The tool describes the patterns and suggests adjustments to a space.

- Sent: those counts per space, with the space's title, topic and guardrails. No student name.
- Output: `{ overview, patterns: [{ pattern, detail }], suggestions, teacherNote }`.
- Route: `POST /api/teacher/classes/[id]/ai-use`. Component: `ClassAiUse`, on the class page.

**29. Teacher message into a session (`teacher_reply`).** A short message a teacher can send into a live session
that moves the student's thinking forward without giving the answer.

- Sent: the topic, the last eight turns of the transcript as stored, the current hint step, the guardrails.
- Output: `{ message, why }`.
- The service checks the draft with `containsFinalAnswer` against the space's problems and replaces it with a
  question if it states an answer.
- Route: `POST /api/tutor/sessions/[id]/teacher-reply`. Component: `TeacherReplyDraft`, in `TeacherJoin`.

**30. Class update for families (`class_update`).** A short update on what a class is learning and what is due,
in English, Spanish and Chinese, with the same content in each.

- Sent: the class name, subject and grade, the work set in the last 7 days and due in the next 14 days, the space
  topics, and a note from the teacher if there is one. Nothing about a student.
- Output: `{ subject, body: { en, es, zh }, teacherNote }`.
- The teacher edits the three versions and presses send. Sending posts one message to the primary guardian of
  each student in the class, in that guardian's language, marked as written with AI: the English text is the
  body and the guardian's language is stored as the translation.
- Routes: `POST /api/teacher/ai/class-update` with `{ classId, notes }` for the draft, and
  `POST /api/teacher/classes/[id]/update` with `{ subject, body }` to send, which returns `{ sent }`.
  Component: `ClassUpdate`, in the messages composer.

### 4.5 Family: four

**31. Reply from rough notes (`reply_draft`).** A teacher types what they want to say; the tool writes a clear,
warm reply in the language the family reads.

- Sent: the message the teacher received (personal details removed), the teacher's notes, the family's language,
  the teacher's name, the child's first name when the message is about a child.
- Output: `{ subject, body, changes }`.
- The draft may say only what the notes say. It makes no promise about a grade, a date or another teacher's class.
- Route: `POST /api/messages/[id]/reply-draft` with `{ notes }`; only the person who received the message may use
  it. Component: `ReplyDraft`, under the message; "Use this" fills the composer with the sender as the recipient.

**32. Good news message (`good_news`).** A positive message to a family from specific facts.

- Facts, and nothing else: approved feedback on the teacher's own assignments (up to two comments), the number
  of pieces of work turned in on time in the last 30 days, minutes with the study partner in the last 7 days with
  no request for an answer, and days present in the last 30.
- Sent: the parent's first name, the child's first name, the teacher's name, the language, and those facts. No
  risk level, behaviour or score.
- Output: `{ subject, body }`; the route returns the facts beside the draft, as the check-in does.
- With no positive fact in the record there is nothing to draft, and the route says so.
- Route: `POST /api/teacher/ai/good-news` with `{ studentId, recipientId }`. Component: `GoodNews`, in the
  messages composer.

**33. Form draft (`form_draft`).** From a plain description ("a field trip to the science museum, with consent, an
emergency number and a lunch choice"), a title, a description and the fields.

- Sent: the description and who the form is for. Nothing about a student.
- Output: `{ title, description, fields: [{ label, type, required }], teacherNote }`.
- The service checks the fields: at most ten, a label of at most 200 characters, a type of `text` or `checkbox`.
- Route: `POST /api/forms/ai/draft` with `{ prompt }`, for a teacher or a leader. Component: `FormDraft`, above
  the create form, which fills the form's fields.

**34. Form responses summary (`form_summary`).** The free-text answers of a form grouped into themes, with counts
and short examples, and what to follow up.

- Sent: the form's title, description and field labels, and the free-text answers with personal details removed
  (at most 200 answers, 300 characters each). Checkbox answers are counted by the service and sent as counts.
  No name of a student, a parent or a signature.
- Output: `{ overview, themes: [{ theme, count, examples }], followUp, teacherNote }`.
- Route: `POST /api/forms/[id]/summary`, for the staff who may see the form. Component: `FormSummary`, on the
  form's page.

### 4.6 Parent: seven

These reach the family at once (see §1). Each restates only what the family can already see, is labelled as
written by AI, and says it is not a teacher's report.

**35. Feedback translation (`translate`).** The approved teacher feedback on one piece of work, in the family's
language, beside the original.

- Sent: the approved feedback text. It runs on the existing `translate` tool and is not stored.
- Only approved feedback is translated; a draft is never sent or translated.
- Route: `POST /api/parent/children/[id]/feedback-translation` with `{ assignmentId }`. Component:
  `FeedbackTranslation`, under the feedback on the child's page. The offline provider's phrasebook gains the
  seeded feedback comments.

**36. Form translation (`form_translation`).** A form's title, description and field labels in the family's
language.

- Sent: those three things. Not stored.
- Output: `{ title, description, fields: [{ id, label }], available }`.
- The page shows the translation beside the original, labelled as a machine translation, and says that the
  family signs the original.
- Route: `POST /api/parent/forms/[id]/translate` with `{ studentId }`. Component: `FormTranslation`.

**37. Home learning ideas (`home_activities`).** Three concrete, low-preparation activities tied to the child's
current work and feedback, each with what to do, what to say and how long it takes.

- Sent: the child's first name, grade and language, the titles of work missing or due (up to five), up to two
  approved feedback comments, the study-partner topics.
- Output: `{ activities: [{ title, minutes, whatToDo, whatToSay, why }], reminder }`.
- Route: `POST /api/parent/children/[id]/home-activities`. Component: `HomeActivities`, on the child's page.

**38. Help writing a reply (`parent_reply_help`).** A parent types rough notes in their own language; the tool
writes a clear, polite reply in the language the teacher or leader reads.

- Sent: the notes, the recipient's language and role, the recipient's first name, the child's first name.
- Output: `{ subject, body, changes }`.
- Route: `POST /api/messages/ai/reply-help` with `{ recipientId, studentId, notes }`, allowed only where
  `canMessage` allows. Component: `ParentReplyHelp`, in the messages composer; "Use this" fills the composer.

**39. Progress over the term (`term_progress`).** The term so far in plain language: attendance, work, what the
feedback has been about, study-partner use, and what to ask the teacher.

- Sent: the child's first name, grade and language, the term's attendance counts, work turned in and missing,
  the average share by subject, up to four approved feedback comments, study-partner counts. No score for a
  single piece of work, and no comparison with any other child.
- Output: `{ headline, attendance, work, feedback, tutor, whatToAsk, reminder }`.
- Route: `POST /api/parent/children/[id]/term-progress`. Component: `TermProgress`, on the child's page.

**40. Talking about AI (`ai_talk_guide`).** Conversation starters for a parent, from the school's approved-use
statement and the tools the school has approved.

- Sent: the approved-use statement, the grades of the parent's children, the language, and the names and
  purposes of the approved tools.
- Output: `{ starters: [{ say, why }], dos, donts, checkHomework }`.
- Route: `POST /api/parent/ai-talk-guide`. Component: `AiTalkGuide`, on the AI information page.

**41. Message thread summary (`thread_summary`).** The family's recent messages with the school in four parts:
what they were about, what was agreed, what is to do, and what is still open.

- Sent: the last 20 messages the parent sent or received, with personal details removed, each with its sender's
  role and date.
- Output: `{ summary, agreed, toDo, openQuestions }`. Not stored.
- Route: `POST /api/messages/summary`. Component: `ThreadSummary`, above the inbox. The same service answers for
  a teacher's own messages.

### 4.7 Leader: nine

**42. Early-warning briefing (`ew_briefing`).** A short briefing for the weekly team meeting, from counts only.

- Sent: how many students are at each level, how many carry each factor, how many have an active plan, how many
  have been reviewed, how many have no review, and the same counts by grade. No name, no cause.
- Output: `{ headline, picture, changes, gaps, questions }`.
- Route: `POST /api/leader/ai/ew-briefing`. Component: `BriefingsStudio`.

**43. Equity review questions (`equity_questions`).** The questions a team should ask about differences between
program groups.

- Sent: for each group (all students, English learners, free or reduced-price meals, special education) the
  number of students, the chronic absence rate, the share on watch or concern, and the share of flagged students
  reviewed with no action. No name.
- Output: `{ observations, questions, whatToCheck, caution }`. An observation states a number and the group it
  belongs to; nothing states a cause or judges a group.
- Route: `POST /api/leader/ai/equity-questions`. Component: `BriefingsStudio`.

**44. AI use report (`ai_use_report`).** A one-page report for the board: how the school's AI tools were used,
what the audit log shows, what safety alerts arose, how the policy is set, and what to review.

- Sent: the last 30 days of study-partner sessions, minutes and students by grade, AI actions by feature and
  status, alerts by category and severity, the policy settings, and the number of approved tools.
- Output: `{ title, sections: [{ heading, body }], whatToReview }`.
- Route: `POST /api/leader/ai/ai-use-report`. Component: `BriefingsStudio`.

**45. Staff briefing (`staff_briefing`).** A five-minute briefing for staff on one topic: how the study partner's
guardrails work, reviewing AI drafts, talking with families about AI, AI-use statements, or what the audit log
shows.

- Sent: the topic, the school's policy settings and approved-use statement, and the school's usage counts.
- Output: `{ title, minutes, talkingPoints, do, dont, question }`.
- Route: `POST /api/leader/ai/staff-briefing` with `{ topic }`. Component: `BriefingsStudio`.

**46. Safety patterns (`safety_patterns`).** Patterns in 30 days of safety alerts, for the safeguarding team.

- Sent: counts by category, severity and status, by grade and by space title, and how many high-severity alerts
  have been open for more than one school day. No excerpt, no student name.
- Output: `{ overview, patterns: [{ pattern, detail }], questions, whatToCheck, caution }`.
- Route: `POST /api/leader/ai/safety-patterns`. Component: `SafetyPatterns`, on the safety page.

**47. Attendance outreach plan (`attendance_outreach`).** For a student flagged for attendance: who contacts the
family, when and what to ask, and a first message in the family's language.

- Sent: the grade, the attendance rate, the days absent and late in the last 30 days, how many were excused,
  whether the school has messaged the family in that time, and for the message the parent's first name, the
  child's first name, the leader's name and the language. No risk level, behaviour or score.
- Output: `{ steps: [{ when, who, what }], firstMessage: { subject, body }, caution }`.
- Route: `POST /api/leader/ai/attendance-outreach` with `{ studentId }`. Component: `AttendanceOutreach`, on the
  early-warning page.

**48. Support plan review (`intervention_review`).** Whether a support plan is working, from the record before
and after it started.

- Sent: the plan's tier, goal, strategy and start date, and the student's attendance rate, work completion and
  average in the 30 days before the plan and in the 30 days since. No name.
- Output: `{ status, changed, note, questions, caution }` with `status` one of `met`, `not_yet`, `unclear`.
- The review never changes the plan and never records a decision; an educator does that.
- Route: `POST /api/leader/ai/intervention-review` with `{ studentId }`. Component: `InterventionReview`.

**49. Family wording for a tool (`tool_family_summary`).** The purpose and the data of an approved tool, in plain
words for the family's list.

- Sent: the tool's name, the leader's description of its purpose, and the data it receives.
- Output: `{ purpose, dataShared, note }`. It adds no fact the leader did not write.
- Route: `POST /api/leader/ai/tool-family-summary` with `{ name, purpose, dataShared }`. Component:
  `ToolFamilySummary`, in the add-tool form.

**50. Plain-language policy statement (`policy_statement`).** The approved-use statement rewritten for families,
with a list of what a family would still not know from it.

- Sent: the current statement and the policy settings.
- Output: `{ statement, changes, gaps }`.
- Route: `POST /api/leader/ai/policy-statement`. Component: `PolicyStatement`, in the policy form; "Use this"
  replaces the statement field, and nothing is saved until the leader saves the policy.

## 5. What is sent to a model

Each tool is given the smallest set of facts it needs. No student's full name, email address, date of birth or
address is sent by any of them. A first name is sent only where the table says so.

| Tool | Sent | Not sent |
|---|---|---|
| `self_explain` | Topic, the problem's question, the student's explanation, grade, first name, language | The answer, the steps |
| `rephrase` | The study partner's last message, the problem's question when one is in play, grade, first name, language | Anything about the student beyond the grade |
| `word_help` | The word, the topic, the problem's question, grade, language | The answer |
| `session_reflection` | The student's sentence, topic, grade, language | The transcript |
| `lesson_translate` | The lesson's English text, the language | Progress, marks |
| `stuck_starter` | The question, its hint when allowed, the student's text, grade, language | The answer, the other questions |
| `exit_ticket`, `rubric_draft`, `misconceptions`, `worked_example`, `word_problems`, `discussion_questions` | Topic, subject, grade, notes | Anything about a student |
| `vocabulary_list` | The same | Anything about a student |
| `reading_passage` | The same | Anything about a student |
| `readability_check` | The text, subject, grade, the figures worked out by rule | Anything about a student |
| `reteach_practice` | Title, subject, grade, weak questions with their rates, wrong answers and explanations | Any student's name or id |
| `quiz_variant`, `item_check`, `student_rubric` | The teacher's questions, answers and rubric, grade | Any student's work |
| `instructions_plain` | Title, description, question prompts, grade | Any student's work |
| `ai_use_summary` | Title, statements without names, counts by rule | Who wrote which statement |
| `short_answer_score` | The question, its points, the answer, the rubric, grade | The student's name, the other answers |
| `conference_points`, `report_comment` | First name, grade, attendance counts, the teacher's own class work, approved feedback, study-partner minutes | Risk level, behaviour, scores |
| `space_problems`, `space_instructions` | Space title, topic, subject, grade, guardrails, instructions | Anything about a student |
| `cover_lesson` | Class, work still due, spaces, roster size | Student names, risk, attendance, behaviour, grades |
| `class_ai_use` | Counts per space, the space's settings | Student names |
| `teacher_reply` | Topic, the last turns as stored, hint step, guardrails | Anything not already in the transcript |
| `class_update` | Class, work set and due, space topics, the teacher's note | Anything about a student |
| `reply_draft` | The message received, the teacher's notes, language, names | Risk level, scores, other classes' work |
| `good_news` | Names, language, the positive facts | Risk level, behaviour, scores |
| `form_draft` | The description, the audience | Anything about a student |
| `form_summary` | Form text, free-text answers with personal details removed, checkbox counts | Names, signatures |
| `translate` (feedback) | The approved feedback | Who it was written for |
| `form_translation` | Form title, description, field labels | Answers, signatures |
| `home_activities` | First name, grade, language, work titles, approved feedback, topics | Scores |
| `parent_reply_help` | The notes, recipient's language and role, first names | Anything about the child's record |
| `term_progress` | First name, grade, language, term counts, averages by subject, approved feedback, study-partner counts | Single scores, other children |
| `ai_talk_guide` | The approved-use statement, children's grades, language, approved tools | Children's names |
| `thread_summary` | The last 20 messages with personal details removed, sender roles, dates | Names |
| `ew_briefing` | Counts by level, factor, plan, review and grade | Names, causes |
| `equity_questions` | Counts and rates by group | Names |
| `ai_use_report` | Usage, audit and alert counts, policy settings | Names, excerpts |
| `staff_briefing` | Topic, policy, usage counts | Names |
| `safety_patterns` | Alert counts by category, severity, status, grade and space | Excerpts, names |
| `attendance_outreach` | Grade, attendance counts, contact flag, names and language for the message | Risk level, behaviour, scores |
| `intervention_review` | The plan, the record before and after it | Name |
| `tool_family_summary` | Tool name, purpose, data | Internal notes |
| `policy_statement` | The statement, the policy settings | Names |

## 6. What changed in the platform

- **One file per feature.** A feature's schema, instruction, validator, offline answer and sample input live
  together in `src/lib/ai/features`. The registry in `src/lib/ai/features/index.ts` collects them; the providers
  read the registry, so adding a feature touches no provider file.
- **Services by area.** `src/lib/services/ai.ts` is now a barrel over `src/lib/services/ai/`: one file per area.
- **One route helper.** `aiRoute` in `src/lib/ai-route.ts` gives every AI endpoint the same order and a
  per-person limit of 60 requests in 10 minutes (`AI_RATE_LIMIT_PER_10_MIN`), kept in memory, so a stuck client
  cannot run up a provider bill.
- **Exact validators.** A validator built with `hasKeys` turns away an answer with a key the schema does not
  describe, as well as one that is missing a key.
- **Reference problems on a space.** A teacher can save reference problems on a study-partner space.
- **Words by area.** Each area's interface words live in `src/lib/i18n/features/<area>.ts`.
- **Audit filter.** The governance page's feature filter lists every feature from the registry.
- **One column.** `assignments.starter_level` is the only schema change.

## 7. Tests

| What | Where |
|---|---|
| Every feature: name, instruction, schema, offline answer against the schema, validator, words in three languages | `src/tests/unit/feature-registry.test.ts` |
| The offline answers and validators of an area | `src/tests/unit/features-<area>.test.ts` |
| Access, leaks, audit rows and side effects for the routes of an area | `src/tests/integration/ai-<area>.test.ts` |
| The coaching turns and the starter | `src/tests/integration/ai-student.test.ts` |
| The features in a browser | `e2e/*.spec.ts` |

## 8. What we are not claiming

- None of these features has been evaluated with students, teachers, parents or leaders. No claim is made that any
  of them saves time or improves learning.
- The offline provider answers from templates and small banks. It shows the shape of a draft; a real model writes
  better prose over the same facts, and writes on the exact topic where the offline provider has no bank.
- Generated reading passages and word problems can be wrong. The notes say so, and a teacher checks them.
- A reading-level estimate is a formula, not a placement.
- The coaching turns depend on a model's judgement for anything beyond their deterministic checks.
- The Claude provider path is exercised with a stand-in provider in the tests. It has not been run against
  Anthropic's API with this code (see [08-ai-features.md](./08-ai-features.md) §8).

## 9. Where the build differs from this design

Each of these was a decision made while building, where the design as written could not be followed exactly or
could be followed more safely. The feature sections above describe the design; this is what was built.

- **Stuck starter.** No rubric criterion is sent: the rubric belongs to the assignment, not to a question.
- **Coaching turns at the time limit.** The model's second look runs on what the student wrote, as it does on an
  ordinary turn at the limit. A provider that fails there has no second look.
- **Word help.** A reply is checked against every problem in the space, so an example sentence that happens to
  contain a problem's answer is replaced with a question. The offline word list spells its example numbers out to
  keep clear of that.
- **Reading passage.** The offline provider has five passages. A topic it does not hold gets a frame to fill in,
  not a passage, and the note says so.
- **Reading-level check.** The offline provider shortens a long sentence only at a joining word, and lists only
  the sentences it could shorten.
- **Rubric for a task.** The task's title and description are the topic and notes of the materials form; the form
  has no separate fields for them.
- **Reply from rough notes.** The subject of the message received is sent as well, with personal details removed,
  so that the reply stays on the thread. Names are removed from the message and the notes: the sender's whole
  name, and a child's full name, which becomes a first name. Seven-digit local phone numbers are redacted, which
  the platform's own pattern does not catch.
- **Good news.** A student the teacher does not teach is reported as not found, a recipient who is not the
  student's guardian is refused, and with no positive fact the route answers 400 without calling a provider.
- **Form responses summary.** The route answers 400 when a form has no written answers. Every name of any user in
  the school is removed from the answers, not only the names the platform's own pattern catches.
- **Form draft.** The checked fields are returned beside the draft, so the form is filled from what was checked.
- **Help writing a reply.** The list of what changed is in English, because the parent's own language is not sent.
- **Progress over the term.** Subject averages are stated as rounded percentages.
- **Early-warning briefing.** Only one day's counts exist, so the draft says it cannot say what changed and names
  what to compare with last week.
- **Support plan review.** The number of school days in each window is sent as well, so the draft can tell a thin
  window from a real one.
- **Staff briefing.** An unknown topic is flagged in a final talking point; the output has no note field.
- **Attendance outreach.** A student with no attendance factor gets 400. With no guardian on file the first
  message has no name in its greeting, and the response says so.
- **Plain-language policy statement.** Whether a safeguarding contact is set is sent as a yes or no, not the
  lead's name and email.
- **Study-partner problems and instructions.** The space title is optional on the routes; it falls back to the
  topic. "Use these problems" replaces the problems on the form rather than adding to them.
- **Teacher message into a session.** The last eight turns exclude the fixed system notices.
- **Class update.** Students with no primary guardian on file are skipped, and the send writes an audit row with
  status `sent`. The offline provider does not translate the subject, the topics, the work titles or the teacher's
  note, and says so.
- **Class study-partner use.** The counts per space are returned beside the draft and shown with it.
- **Report comment.** The language sent is the teacher's own, as the language the school reports in. The
  offline provider writes the comment in English only.
- **AI-use statements, wrong answers and short answers.** Names and personal details are taken out of
  what a student wrote with the same school-wide scrubber the family features use, not only with the
  platform's own patterns.

## 10. Considered and left out

| Idea | Why not |
|---|---|
| An AI-writing detector | A detector score is not evidence (07-tools-landscape §4) |
| Photo search or answer delivery | On the list of things to avoid (07-tools-landscape §8) |
| Practice questions sent straight to a student | It would reach a student without an educator's approval |
| A parent-facing summary of a tutor transcript | The school has not decided whether parents see transcripts or summaries |
| Drafts of IEP goals or accommodations | Goals, eligibility and services stay with the team; the product has no IEP record |
| Behaviour or attention scoring | On the list of things to avoid |
| A chatbot for students outside a teacher-set space | Rule 1 and rule 2 |

## 11. Review of 21 December 2026

Four independent reviews of the fifty features were run against the code, with throwaway probes, after they
were built: one over the classroom area, one over planning, family and leader, one over parent, student and
the platform pieces, and one over assessment. They raised thirty-two findings. All thirty-two were fixed the
same day. This section lists them by area, most serious first, so that the next reviewer does not find them
again.

**Student and platform**

- A coaching reply could state an answer when there was no reference problem to check it against: the
  check ran over an empty list and did nothing. It now falls back to the phrase check when the space has no
  problems, and a stuck starter on a question with no answer to check does the same.
- The word-help box accepted any run of letters, so a student could hand the study partner a sentence. It
  now takes at most three words, none of them "answer".
- "What you type here is not saved" had an exception: a safety concern stores a short excerpt for the
  safeguarding lead. The note now says so.
- A translated lesson could come back with a different number of options, and the check is marked by
  position. A translation whose options do not match the original is not used.
- The per-person limit did not cover the study partner's own turns. The session message and end routes now
  count against it.
- A request body of `null` gave a 500. It is now treated as an empty body.
- The parent reply help was a form inside the composer's form, so its button did nothing. It is a panel now.

**Classroom**

- Reference problems were never saved: the space routes dropped the field the form sent.
- A student could read the answer key: the reference problems had been added to the space view the student
  is sent.
- A drafted teacher message could state the final answer when the conversation named no problem. It is now
  checked against every problem in the space.
- The check on saved problems accepted duplicate ids and lists of any length.
- The class update's count hid the students who got nothing, and a failure part-way left some families with
  the update. It now returns the class size, says who was not reached, and sends in one transaction.
- "Use these instructions" hid its own draft; a new space kept the last space's problems; an unusable model
  answer was a 400 instead of the offline draft; a live session counted as no minutes.

**Assessment**

- Names still reached the provider in the AI-use summary and in a wrong answer: the removal used ASCII word
  boundaries and skipped short first names, so "Leo" and an accented or a Chinese name passed through. All
  three now use the school-wide scrubber.
- What a student wrote was scrubbed only of email addresses and long numbers. Statements, wrong answers and
  the short answer sent for a marking suggestion now go through the same scrubber as family text.
- The plain-language instructions counted only the questions sent (at most twelve), so a longer assignment
  was described wrongly. The real count is sent and used; a parallel quiz that was cut says so.
- The offline parallel quiz could change a question's format or points. A replacement now keeps both.
- The report comment was always English although the design said the school's language.
- The offline reteach set put the class's wrong answer into a question students would see.
- The offline student rubric turned "Has all the parts" into "I can ha all the parts".
- Publishing a set from the studio had no confirmation. It now names the class and takes a second press.

**Planning, family and leader**

- A good-news or reply draft stayed in the composer's message box when the recipient changed, and could be
  sent to another family. A draft is now tied to the recipient it was made for and is cleared when another
  is chosen.
- The reply draft sent another student's full name, because it removed only the sender's name and the
  child's surname. It now uses the school-wide scrubber.
- The form summary built a new pattern for every name in every answer, which took seconds in a school of
  realistic size. The names are compiled once per request.
- The offline safety-patterns draft called one category "most" on four alerts. With fewer than ten alerts
  it now says the counts are too small to compare.
- The offline support-plan review read a goal to reduce something as a floor to clear.
- The offline reading-level check could garble a sentence it had already split.
- Equity questions listed program groups from the whole database, not the school.

**After the first push.** CI on the first push of the fifty features failed. Two tests of the
talking-points and report-comment features depended on the runner's time zone, and the code behind them
took "today" from the server instead of the school and left the 30-day window open at the end. A sweep of
every new service, test and client component for the same fault found five more: the safety-patterns,
attendance-outreach and support-plan-review features, the child summary's week, the good-news count and the
absence form's default date. All of them now take today from the school's time zone and bound their windows.
Two older faults that made the same run red were fixed with them: the hand-off test dated its work from the
runner's date, and a tool's "Status saved." message could vanish when the page refreshed.

**Left as they are**

- Anyone signed in can rate any feature as many times as they like. A rating carries no weight; it is a
  count a leader can look at.
- The feedback draft of the first release still sends a student's answers as the student wrote them. The
  newer features that send what a student wrote scrub names first; changing the older one would change the
  words of every existing feedback draft.
