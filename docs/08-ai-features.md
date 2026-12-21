# Top ten AI features

**Date:** 21 December 2026
**Status:** all ten are designed and built. This document says what each one does, what is sent to a
model, what a person decides, and what each one is not.

The ten are new. The product already had the study partner and seven drafting tools (lesson plan, quiz,
feedback draft, message clarity, translation, plain-language explanation, announcement); those are
described in [02-prd.md](./02-prd.md) and [03-architecture.md](./03-architecture.md) and are not counted
again here.

## 1. How the ten were chosen

Three rules from the product requirements decide whether a feature can be built at all:

1. **AI drafts, people decide.** Nothing AI-generated reaches a student or a family until an educator
   approves it, except the study partner's own coaching turns, which run inside teacher-set guardrails.
2. **Support thinking, don't replace it.**
3. **Safety before the model.** The deterministic safety check runs before any model call and can stop
   the turn.

Two of the ten sit alongside rule 1 rather than inside it, and say so where they are shown. A parent
who asks for a summary of their own child's page gets it at once, as with the existing "Explain this":
it is labelled as written by AI and as not a teacher's report, and it restates only what the family
can already see. A reader who asks for a translation of a message gets a machine translation at
once, labelled. Neither creates a fact or a decision. A school that wants an educator to approve
either before a family sees it needs a change to the product, not to the wording.

Given that, the order below is by: how serious the gap is that the feature closes (safety first), how
strong the evidence is that the gap matters ([01-research.md](./01-research.md),
[07-tools-landscape.md](./07-tools-landscape.md)), and how many people it reaches. The ranking is a
judgement, not a measurement.

## 2. The ten at a glance

| # | Feature | For | What the AI does | What a person decides |
|---|---|---|---|---|
| 1 | A second look at every student message | Student | Reports a safety concern the pattern rules missed | The safeguarding lead reviews every alert |
| 2 | Session summary | Teacher, leader | Summarises one study-partner session | Whether to act on the next step |
| 3 | Assignment report | Teacher | Finds the gaps in one assignment and suggests a reteach | What to reteach, and with whom |
| 4 | Feedback wording check | Teacher | Flags deficit language, labels, comparisons and absolutes | What is released |
| 5 | Check-in draft to a family | Teacher | Drafts a message from the attendance and work record | What is sent |
| 6 | Child summary | Parent | Explains the child's week in plain language | What to do at home |
| 7 | Message translation for the reader | Teacher, parent, leader | Translates a message into the reader's language | Nothing: the original is kept and shown |
| 8 | Differentiate a passage | Teacher | Adapts a text at three levels | What is used in class |
| 9 | Support plan draft | Leader, teacher | Drafts a goal and strategy from the factors shown | The tier, the goal, the strategy |
| 10 | Session recap | Student | Says what the student did and one thing to try next | Nothing: it is a coaching turn |

## 3. The features

### 3.1 A second look at every student message

**The gap.** The safety classifier is pattern-based. It misses misspellings, other languages and
phrasing that is not in its patterns. [06-ai-safety-and-privacy.md](./06-ai-safety-and-privacy.md) §10
listed that as the first known gap, and the Department for Education's standards ask for detection
across languages and misspellings.

**What it does.** With the Claude provider, a tutor turn is now a structured answer: the reply, plus
whether the model saw a concern in the student's message (`distress`, `harmful`, `bullying`,
`personal_relationship` or `none`) and a severity. The deterministic checks still run
first and are unchanged. When they find nothing and the model reports a concern:

- the model's reply is not shown to the student;
- the student gets the same fixed, reviewed message the rules would have produced;
- the same alert goes to the safeguarding lead, with the model named as its source in the audit row.

Low-severity distress keeps the coaching reply, adds the supportive prefix and raises a low alert.

**What it is not.** It is not a classifier and not a replacement for the rules. A message the rules
catch never reaches the model. The offline provider reports no concern, so the demo and the tests run
the rules alone. When the provider refuses or fails on a turn there is no model answer to look at:
the offline provider answers that turn, no concern is reported, and the turn is audited with
`model_refusal` or `provider_fallback`.

**The honest limit.** When the rules miss a crisis, the model has read the message before the fixed
reply is sent. Before this feature such a message was answered by the model anyway, so nothing new is
exposed; the reply is now the reviewed one instead.

**Where.** `src/lib/ai/providers/types.ts`, `src/lib/ai/providers/claude.ts`, `src/lib/ai/guardrails.ts`,
`src/lib/ai/tutor.ts`. The phrases the rules catch, and the ones they are known to miss, are a running
test set in `src/tests/unit/red-team.test.ts`.

### 3.2 Session summary for the teacher

One click on a session gives the teacher an overview, what went well, where the student got stuck, how
they used the study partner (tried first, or asked for the answer), and one next step. The study that
found teachers wanted a one-click summary is cited in [01-research.md](./01-research.md) §2.

The summary is for the teacher of the class. The API also allows a school leader, though no leader
page lists sessions yet. The student and the family never see it. It is not stored: closing the page
loses it, and a new click makes a new request.

**Where.** `POST /api/tutor/sessions/[id]/summary`, `src/app/(app)/teacher/tutor/[sessionId]/SessionSummary.tsx`.

### 3.3 Assignment report

For one assignment, the report says how many students have turned it in, which questions fell below 70%
correct, what the most common wrong answers suggest, and an idea for reteaching each gap.

No student is named in the draft. The list of students to check in with is worked out beside it by the
same rule for everyone (under 60% of the points a rule could score) and shown with that rule stated. The
evidence that such summaries change what teachers do, and not what students score, is in
[07-tools-landscape.md](./07-tools-landscape.md) §2.

**Where.** `POST /api/teacher/assignments/[id]/report`, `src/components/ai/AssignmentReport.tsx`.

### 3.4 Feedback wording check

Before releasing feedback, the teacher can check its wording. The check looks for language that
describes the student rather than the work, labels them, compares them with other students, states an
absolute, or reads as a reprimand. Each flag quotes the phrase, says why it matters and suggests a
replacement. The check also says how the comment fits the rubric, and offers a revision.

A rule-based check always runs, so the clearest cases are caught whichever provider is in use; the
model's flags are added to it. The revision from the offline provider swaps wording that has a plain
replacement ("failed to show" becomes "has not yet shown") and puts the rest in square brackets for the
teacher to rewrite. The check never changes the stored feedback and never blocks approval: the teacher
decides.

The rules are English. Feedback written in another language is checked by the model only.

**Where.** `src/lib/domain/feedback-language.ts`, `POST /api/teacher/submissions/[id]/feedback/check`,
`src/app/(app)/teacher/grading/[submissionId]/FeedbackEditor.tsx`.

### 3.5 Check-in draft to a family

From the teacher's messages page, one click drafts a short message to a family about one student, in
the family's language. The draft may say only what is in the facts list shown beside it:

- days absent and days late in the last 30 days;
- up to three pieces of work not turned in;
- how many pieces of work are due in the next week;
- minutes with the study partner in the last 7 days.

If there is nothing to report, the draft says the student has been coming to school and turning in
work. A risk level, a behaviour incident and a score are never facts, and the words never appear. The
teacher reads the draft, edits it and sends it. Attendance outreach is the family-engagement practice
with the most consistent association with outcomes in [07-tools-landscape.md](./07-tools-landscape.md) §6.

**Where.** `POST /api/teacher/ai/check-in`, `src/components/messages/MessagesView.tsx`.

### 3.6 Child summary for a parent

A plain-language summary of the child's week, in the parent's language, built from what the parent can
already see on the child's page: attendance, work missing or due, up to two pieces of feedback the
teacher has approved, and study-partner use. It gives things to do at home and questions to ask the
teacher. It is labelled as written by AI and says it is not a teacher's report. It compares the child
with nobody. It reaches the parent at once, without an educator approving it: see §1.

**Where.** `POST /api/parent/children/[id]/summary`, `src/components/parent/ChildSummary.tsx`.

### 3.7 Message translation for the reader

A message in another language now has a "Translate into my language" button for the person who
received it. The translation is stored beside the original, labelled as a machine translation, and the
original is one click away. Before, only the sender could translate, so a parent writing in Spanish
reached a teacher who reads English with no translation at all.

One translation is kept per message: asking again in another language replaces it. With the offline
provider, a message it does not hold says so and nothing is stored. Only the person who received a
message can ask for a translation. A translation the reader asked for does not mark the message as
one the sender wrote with AI, and does not remove that mark from a message the sender did write with
AI.

**Where.** `POST /api/messages/[id]/translate`, `src/components/messages/MessagesView.tsx`.

### 3.8 Differentiate a passage

The teacher pastes a passage and gets three versions: a supported version with shorter sentences,
plainer words and a glossary; the core text; and an extension with questions that ask for evidence and
reasoning. A note says what changed and what to check. Nothing is saved or published. The Washington
district study in [01-research.md](./01-research.md) §1 found differentiation used most by teachers of
English learners and special-education students.

The offline provider can only split long sentences and swap known formal words, and says so in the
note. The tools landscape warns that no adapter changes reading level without risking meaning, so the
original is always shown beside the result.

**Where.** `POST /api/teacher/ai/differentiate`, `src/app/(app)/teacher/planner/DifferentiateForm.tsx`.

### 3.9 Support plan draft

On the early-warning page, "Draft with AI" fills the goal and strategy of a support plan from the
factors shown, and adds how to check whether the plan is working. The factors show what the data says,
not why, and the draft says so. The draft never creates a plan: an educator saves it, or writes their
own. A student with no flagged factor has nothing to draft from.

**Where.** `POST /api/leader/ai/support-plan`,
`src/app/(app)/leader/early-warning/InterventionForm.tsx`.

### 3.10 Session recap for the student

When a session ends, the student gets two sentences: what they did, and one thing to try next time.
It is a coaching turn, so it follows the study partner's rules: no claims of feelings, and no final
answer for any problem in the space. A draft that breaks either rule is replaced by the offline one,
and then by one that names no problem. The recap is stored in the transcript, so the teacher sees
exactly what the student saw.

A recap is made when the student or the teacher ends a session that has at least two student messages,
or when the time limit ends it. It is made once. A session that ends at the time limit on a message
that raised a safety concern gets no recap.

**Where.** `src/lib/ai/recap.ts`, `POST /api/tutor/sessions/[id]/end`.

## 4. What is sent to a model

Each tool is given the smallest set of facts it needs. No student's full name, email address, date
of birth or address is sent by any of them. The check-in draft sends the teacher's name, which signs
the message.

| Tool | Sent | Not sent |
|---|---|---|
| Tutor turn | Unchanged: topic, instructions, grade, first name, the redacted conversation | The concern field is added to the reply |
| Session summary | First name, topic, grade, minutes, counts, the transcript as stored (last 40 turns, 600 characters each) | Class, attendance, grades |
| Assignment report | Title, subject, grade, how many turned in, each question's correct rate, up to two common wrong answers, the teacher's explanation | Any student's name or id |
| Feedback check | The comment, the rubric, whether each item was correct | The student's name |
| Check-in draft | Parent's first name, child's first name, teacher's name, language, the facts above | Risk level, behaviour, scores |
| Child summary | Child's first name, grade, language, attendance counts, work titles, approved feedback, study-partner counts | Scores |
| Translation | The message body | Sender and recipient names |
| Differentiate | The passage, subject, grade | Anything about a student |
| Support plan draft | Grade, the factors with their weights | The student's name, program group |
| Session recap | First name, topic, grade, language, minutes, counts, the prompts of problems solved or stuck on | The answers |

## 5. What changed in the platform

- **Almost nothing new is stored.** No table was added. The session recap is a message in the
  transcript. A message translation uses columns that already existed, plus one new flag,
  `messages.reader_translated`, which says the reader asked for the translation; an existing database
  gets the column added when it is next opened.
- **Audit.** Every feature writes an audit row with its own feature name, the provider, the model and
  the status. The governance page can filter on each.
- **The import cycle is gone.** The tool schemas and the tool runner moved to `src/lib/ai/schemas.ts`
  and `src/lib/ai/run.ts`, so a provider can read a schema without importing the runner, which imports
  the providers.
- **Interface.** Each control is labelled in English, Spanish and Chinese, and every draft is
  labelled as AI. The explanations the offline wording rules attach to a flag are English only.

## 6. How the offline provider answers

The offline provider composes each draft from the same facts a model would be given: the session
summary from the session's own counts, the assignment report from the correct rates, the check-in
from the facts list, and so on. It is deterministic and needs no network,
so the demo and every test run without credentials. Its wording is plain because it comes from
templates; a real model writes better prose over the same facts.

## 7. Tests

| What | Where |
|---|---|
| The offline answers for all eight new tools, and the validators | `src/tests/unit/demo-features.test.ts` |
| The phrases the safety rules catch, must leave alone, and are known to miss | `src/tests/unit/red-team.test.ts` |
| Access, leaks, audit rows and side effects for every new route | `src/tests/integration/ai-features.test.ts` |
| The second look and the recap fallback, with a stand-in provider | `src/tests/integration/tutor-second-look.test.ts` |
| The features in a browser | `e2e/teacher.spec.ts`, `e2e/parent.spec.ts`, `e2e/leader.spec.ts`, `e2e/student.spec.ts` |

## 8. What we are not claiming

- None of these features has been evaluated with students or teachers. No claim is made that any of
  them improves learning, and the assignment report's evidence is about completion, not scores.
- The second look depends on a model's judgement. It will sometimes raise an alert for a message that
  was not a concern; a person reviews every alert. It will also miss things the rules miss, and it
  does not run on a turn the provider refuses or fails.
- The wording rules are a floor, as the safety rules are.
- The check-in's facts come from the school's record, which can be wrong or out of date. The teacher
  sees them before sending.
- In Spanish and Chinese, the child summary quotes work titles in the language the school wrote them.
- The summaries, reports and drafts are not stored, so each request calls the provider again.

## 9. Considered and left out

| Idea | Why not |
|---|---|
| Translating forms for families | Still a gap. It needs a stored translation per form and a decision on which text a family signs. |
| AI literacy lessons in the student's language | It is translation of existing content, not a new capability, and it belongs with the lessons. |
| A leader's report on AI use | The dashboard and the audit log already carry the numbers. |
| Practice questions generated for a student from their mistakes | It would reach a student without an educator's approval, which rule 1 forbids. |
| An AI-writing detector | The tools landscape's finding is that a detector score is not evidence. |
| Photo search or answer delivery | On the list of things to avoid in [07-tools-landscape.md](./07-tools-landscape.md) §8. |
