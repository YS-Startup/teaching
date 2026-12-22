# Product requirements: BrightPath K-12

BrightPath is a web platform for one K-12 school. It gives students a guarded AI study partner,
gives teachers drafting and review tools, gives parents a clear view of their child and a
two-way line to the school, and gives school leaders early-warning and governance views. The
research behind these requirements is in [01-research.md](./01-research.md).

## Principles

1. **AI drafts, people decide.** No AI output reaches a student or a family without an educator
   approving it, except the tutor's own coaching turns, which run inside teacher-set guardrails.
2. **Support thinking, don't replace it.** The tutor hints before it tells. Attempts to offload
   work are counted, not served.
3. **Safety before the model.** A deterministic safety check runs before any model call and can
   stop the turn.
4. **Minimum data.** Collect what the feature needs. Redact personal information before it is
   stored or sent to a model.
5. **Transparent to families.** Parents can see what AI is used, what it does, and can say no.
6. **Works on the phone in a family's hand.** Mobile-first, accessible, fast on a slow connection.

## Personas

| Persona | Example (seeded) | What they need most |
|---|---|---|
| Student, grades 4-8 | Maya Lin, grade 5 | Know what is due, get unstuck without being handed answers, see feedback |
| Teacher | Ms. Elena Rivera, grade 5 maths and science | Less prep and marking time, visibility into student AI use, quick family contact |
| Parent / guardian | Jordan Lin, two children | One place per child, plain language, own language, a way to reply |
| School leader | Dr. Sarah Chen, principal | Who needs help now, whether AI is used safely and fairly, policy controls |

## Goals and success measures

| Goal | Measure | Seeded baseline |
|---|---|---|
| Students get help without answer-giving | Share of tutor turns where a full solution was shown | Target under 10% |
| Teachers spend less time on first drafts | Share of feedback drafts approved with or without edits | Target above 70% |
| Families are reached | Share of families with a delivered message in their language | Target above 95% |
| Leaders act early | Share of "concern" students with an educator-owned intervention | Target above 80% |
| Safety is handled | Share of high-severity alerts acknowledged within one school day | Target 100% |

These are product targets, not study results.

---

## Features

Status key: **v1** = in this release. **Later** = roadmap.

### Student

| ID | Feature | Acceptance criteria |
|---|---|---|
| S1 | Dashboard | Shows assignments due soon, recent approved feedback, active tutor spaces, school announcements. Empty states explain what to do next. |
| S2 | Assignments | List by class. Open an assignment, answer multiple-choice and short-answer questions, submit once, see the score for auto-scored items and the teacher's approved feedback. Draft feedback is never visible. |
| S3 | AI study partner ("Spaces") | Start a session only in a space the teacher has published, and only with parent consent for students under 13. The tutor asks for an attempt, gives a hint, and shows a worked step only after a genuine attempt when the space allows it. It never states a final answer as the first response when "no direct answers" is on. |
| S3a | Safety in the tutor | Personal details are flagged and redacted. Harmful requests are refused with an age-appropriate explanation. Distress raises an alert to the safeguarding lead and returns a supportive message that points to trusted adults and never promises secrecy. |
| S3b | Healthy use | A soft nudge near the time limit, a hard stop at the limit that the student cannot bypass, a reminder that the tutor is software, and an "Ask my teacher" button at any time. |
| S3c | Second look at a message | With the Claude provider, the tutor reports a safety concern that the pattern rules missed. The model's reply is then not shown: the student gets the same fixed message the rules produce, and the safeguarding lead gets the same alert. A message the rules catch never reaches the model. |
| S4 | AI literacy | Five short lessons with a one-question check each: what AI is, when not to use it, checking answers, privacy, fairness. Progress is saved. |
| S5 | Language | Interface language can be changed (English, Spanish, Chinese). |
| S6 | AI-use statement | When turning work in, a student may state whether and how they used AI (optional, at most 500 characters). It is stored with the submission, shown to the teacher while grading and to the family on the child's page, and is not returned before the work is turned in. |
| S7 | Calendar | "Add to calendar" on each assignment not yet turned in, and one download for everything still ahead: school events and assignments due today or later. The file holds only that student's own items. |
| S8 | Session recap | When a session with at least two student messages ends, the student sees two sentences: what they did and one thing to try next time. The recap states no final answer and is in the transcript the teacher reads. A session that ends at the time limit on a message that raised a safety concern gets no recap. |
| S9 | Explain your thinking | In a session, the student writes how they solved the problem. The study partner says one thing the explanation makes clear and asks about one step it leaves out. It gives no score and states no answer. The safety check runs on the explanation first. |
| S10 | Say it another way | The study partner restates its last message in simpler words and adds nothing. The restatement never states an answer the original did not. |
| S11 | Word help | The student types one word from the task and gets a one-sentence meaning in the topic and an example. The study partner does not hint at the answer. |
| S12 | Session reflection | When ending a session with at least two student messages, the student may write one sentence about what they learned. The study partner asks one follow-up question, and both are in the transcript. It is optional. A reflection that raises a safety concern gets the fixed message, an alert and no recap. |
| S13 | A lesson in my language | An AI literacy lesson can be read in the student's language. Nothing is stored, and the check is still marked against the original lesson. |
| S14 | Stuck starter | On an assignment the teacher has opened to coaching, the student can ask for one guiding question on a question, at most five times. The reply never states the answer, what the student types is not stored, and only the number of helps is recorded. |

### Teacher

| ID | Feature | Acceptance criteria |
|---|---|---|
| T1 | Dashboard | Classes, a review queue of AI feedback drafts, students flagged for support, tutor help requests. |
| T2 | Class page | Roster with attendance, completion and early-warning status (icon + label). Assignments with submission counts. |
| T3 | Planner | Generate a lesson plan draft, or a quiz draft with an answer key and rubric, from topic, grade, subject and notes. Edit, save as draft, publish. AI-generated items are labelled. |
| T4 | Grading and feedback | Open a submission, generate a rubric-aligned feedback draft, edit it, approve it. Students see only approved feedback. The teacher's text is what is stored. Every step is logged. |
| T5 | Tutor spaces | Create and edit a space: topic, instructions, guardrails (no direct answers, worked example after attempt, hint depth), time limit, active or paused. |
| T6 | Tutor monitor | See each session's status, last activity, message count, offloading attempts and help requests. Read the transcript. Send a teacher message into a session. |
| T7 | Family messages | Compose a message to a parent, optionally improve clarity and tone with AI, translate, then send. The teacher reviews the final text before sending. |
| T8 | Forms | Create a form for a class: title, description, due date, up to ten text or checkbox fields. See who has responded, publish or close, remind only the families who have not responded, download the responses as CSV. A teacher manages only their own forms. |
| T9 | Substitute hand-off | A printable page for a class with the tutor space instructions, the work still due and the roster. It carries no risk, attendance, behaviour, grade or contact data. |
| T10 | Calendar | "Add to calendar" on each published assignment in a class list. The whole-calendar download holds the teacher's own classes' work due today or later and the school's events; a leader's holds the events only. |
| T11 | Session summary | One click on a session gives an overview, what went well, where the student got stuck, how they used the study partner, and one next step. For the teacher of the class; the API also allows a leader. The student and the family never see it. |
| T12 | Assignment report | For one assignment: how many turned it in, which questions fell below 70% correct, what the common wrong answers suggest, and a reteach idea. The draft names no student; the students to check in with are listed by a fixed rule shown with the list. |
| T13 | Feedback wording check | Before release, flags deficit language, labels, comparisons and absolutes, each with the phrase, the reason and a suggestion; says how the comment fits the rubric; offers a revision. Advisory: it never changes the stored feedback and never blocks approval. |
| T14 | Differentiate a passage | Three versions of a pasted text: a supported version with a glossary, the core text, and an extension with questions. A note says what changed. Nothing is saved. |
| T15 | Check-in draft | Drafts a short message to a family in their language from the attendance and work record, and shows the facts it used. A risk level, a behaviour incident and a score are never included. The teacher sends it. |
| T16 | Materials | One page drafts, for a class: an exit ticket, a rubric, a bilingual word list, common misconceptions, a worked example, a reading passage, a reading-level check, word problems and discussion questions. Nothing is saved. |
| T17 | Reteach practice | From an assignment's gaps, a short practice set with an answer key and a rubric. The teacher edits it and publishes it as a new assignment, or saves it as a draft. No student is named in the draft. |
| T18 | Parallel quiz | A second form of a quiz: the same skills, different questions. The teacher edits it and publishes it. |
| T19 | Question quality check | On the planner's draft quiz: ambiguity, giveaways, weak wrong options, reading level and rubric cover. A rule-based check always runs. Nothing in the quiz is changed. |
| T20 | Plain-language instructions | An assignment's instructions as short steps, with one line for a family. The teacher sees it; students see it only if the teacher copies it in. |
| T21 | Student-friendly rubric | A rubric rewritten as statements a student can check themselves. |
| T22 | AI-use statements summary | A class's AI-use statements on one assignment, grouped into themes, with no names. |
| T23 | Short-answer marking suggestion | For one answer a rule could not mark: a suggested score, the reason, what is missing and how sure it is. It is never saved, and the teacher decides the score. |
| T24 | Conference talking points | For one student: what is going well, what to discuss, what to ask the family and what to agree. No risk level, behaviour or score. |
| T25 | Report comment | One paragraph on a student's term, passed through the feedback wording rules. It is not saved or sent. |
| T26 | Study-partner problems | Three reference problems, with hints, steps and answers, for a space. The teacher checks every answer and saves the space. |
| T27 | Coaching instructions | Drafted instructions for a space. The teacher edits them and saves the space. |
| T28 | Cover lesson | A 45-minute lesson a substitute can run, from the work still due and the open spaces. It carries no student name. |
| T29 | Class study-partner use | How a class used the study partner in the last 30 days, per space, with suggested adjustments. It is written from counts. |
| T30 | Teacher message into a session | A short draft message for a live session. It never states an answer, and the teacher sends it. |
| T31 | Class update for families | A short update in English, Spanish and Chinese. The teacher edits all three and confirms; one message then goes to the primary guardian of each student, in that guardian's language, marked as written with AI. |
| T32 | Reply from rough notes | A reply to a family message, in the family's language, saying only what the teacher's notes say. It fills the composer; the teacher sends it. |
| T33 | Good news message | A positive message from specific facts, listed beside the draft. With no positive fact in the record there is nothing to draft. |
| T34 | Form draft | A form's title, description and fields from a plain description. It fills the create form; the person saves or publishes. |
| T35 | Form responses summary | The free-text answers of a form grouped into themes, with names and personal details removed. |

### Parent

| ID | Feature | Acceptance criteria |
|---|---|---|
| P1 | Family dashboard | One card per child with attendance, work due, latest feedback. Announcements and upcoming events. Pending actions are at the top. |
| P2 | Child detail | Attendance rate and recent record, assignments with status and approved feedback, tutor activity summary (sessions, minutes, topics). |
| P3 | Messages | Two-way messaging with teachers. A message is shown in the parent's language with the original available. Machine translation is labelled; a school-authored translation, such as a form reminder, is labelled as the school's. |
| P4 | Explain this | Select a school term or message and get a plain-language explanation in the parent's language. |
| P5 | Report an absence | Submit a date and reason; it appears in the child's attendance record as excused pending office review. |
| P6 | AI transparency and consent | A page stating what AI tools are used, what data they see, what they never do, and a consent switch for the AI tutor for children under 13. |
| P7 | Pending actions | The family dashboard lists what needs the parent: unread messages, forms awaiting signature, absence reports awaiting the office, and a child under 13 with no AI consent decision. |
| P8 | Forms | Read and sign a form for a child: answer the fields, type a name, tick the attestation. A signed form shows who signed and when. Signing again replaces the earlier response while the form is open. |
| P9 | Approved AI tools | The AI information page lists the tools the school has approved, what each is for, what data it receives, and marks each as approved. Tools still under review and tools that were retired are not on the family's list. Internal notes are never shown. |
| P10 | Calendar | "Add to calendar" on each event and on each assignment for a child. |
| P11 | Child summary | A plain-language summary of the child's week in the parent's language, built from what the parent can already see: attendance, work due, approved feedback and study-partner use. Labelled as AI and as not a teacher's report. |
| P12 | Message translation on request | A message in another language can be translated into the reader's language. The translation is labelled as a machine translation and the original stays one click away. |
| P13 | Feedback translation | Approved teacher feedback in the family's language, labelled as a machine translation, beside the original. A draft is never translated, and nothing is stored. |
| P14 | Form translation | A form's title, description and field labels in the family's language. The family signs the original. |
| P15 | Home learning ideas | Three short activities tied to the child's current work and feedback. Labelled as written by AI and as not a teacher's instructions. |
| P16 | Help writing a reply | The parent's rough notes turned into a clear reply in the language the recipient reads. It fills the composer; the parent sends it. |
| P17 | Progress over the term | The term so far in plain language: attendance, work, what the feedback has been about, study-partner use, and what to ask. No score for a single piece of work and no comparison with another child. |
| P18 | Talking about AI | Conversation starters built from the school's approved-use statement and the tools it has approved. |
| P19 | Message thread summary | The family's last 20 messages in four parts: what they were about, what was agreed, what is to do and what is still open. Not stored. |

### School leader

| ID | Feature | Acceptance criteria |
|---|---|---|
| L1 | Dashboard | Attendance rate, chronic absenteeism, assignment completion, students on watch or concern, tutor use. An attendance trend, risk distribution, and breakdown by student group. Every chart has a table view. |
| L2 | Early warning | A list of students with a risk level and the factors behind it. An educator creates or updates an intervention (tier, goal, strategy). The system never creates one on its own. |
| L3 | Safety | Queue of alerts with category, severity, time and excerpt. Acknowledge or resolve with a note. Summary counts by category. |
| L4 | Governance | Policy settings: tutor availability by grade, default session limit, transcript retention days, safeguarding lead contact. An audit log of AI actions with filters. |
| L5 | Announcements | Publish an announcement to families, with translations, from the leader role. |
| L6 | Forms | Create a school-wide or grade form. Completion view by student, reminders to non-responders, CSV export. |
| L7 | Approved AI tools | An inventory of AI tools the school has approved, is reviewing or has retired, with purpose, data shared, status and internal notes. A tool is retired, never deleted. |
| L8 | Early-warning reviews | A leader records a decision about a flagged student from the early-warning list (no action, or action taken) with a reason; a teacher may record one through the API, as for support plans. The latest decision appears with the flag, and the dashboard counts students reviewed with no action by program group so a disproportionate pattern is visible. |
| L9 | Support plan draft | Drafts a goal, a strategy and a check-in from the factors shown, and says that the factors show what the data says, not why. The draft never creates a plan; an educator saves it. |
| L10 | Briefings | One page drafts an early-warning briefing, equity review questions, an AI use report for the board and a five-minute staff briefing. All are written from counts; none names a student or states a cause. |
| L11 | Safety patterns | Patterns in 30 days of alerts by category, severity, grade and space, with no excerpt and no name. |
| L12 | Attendance outreach plan | For a student flagged for attendance: who contacts the family, when and what to ask, and a first message in the family's language. Nothing is sent. |
| L13 | Support plan review | Whether a plan is working, from the record in the 30 days before it and since. It changes nothing and records no decision. |
| L14 | Family wording for a tool | An approved tool's purpose and data in plain words for the family's list. It fills the add-tool form. |
| L15 | Plain-language policy statement | The approved-use statement rewritten for families, with what a family would still not know from it. It fills the policy form; nothing is saved until the leader saves the policy. |

### Cross-cutting

| ID | Feature | Acceptance criteria |
|---|---|---|
| X1 | Accounts and access | Email and password sign-in, signed HTTP-only session cookie, role-based access on every page and API route. A user can only read data for their own role and relationship. |
| X2 | Audit | Every AI action is logged with actor, role, feature, provider, status and flags. |
| X3 | Responsive | Usable from 320px wide to desktop, with no horizontal scrolling of the page, and with the navigation reachable by keyboard. |
| X4 | Accessible | WCAG 2.2 AA: skip link, headings, labels, focus visible, 24px minimum targets, contrast, status not by colour alone, reduced motion respected. |
| X5 | AI provider | Works offline with a built-in deterministic provider for demos and tests; uses Claude when credentials are configured. Both sit behind one interface and the same safety pipeline. |
| X6 | AI features page | Every AI feature, what it does and who decides, for anyone signed in. |
| X7 | Draft rating | Two buttons under every draft, "Useful" and "Not useful". The rating is an audit row a leader can filter on. It changes nothing about the draft. |
| X8 | AI request limit | Each person may make 60 AI requests in ten minutes (`AI_RATE_LIMIT_PER_10_MIN`). The count is kept in memory, so it holds per server process. |

## Non-goals for v1

- Roster import from a student information system (the data model is OneRoster-shaped; import is
  **Later**).
- SMS, voice and push delivery. In-app messages and email-style records only.
- Real-time sockets. The tutor monitor polls.
- SSO (Clever, ClassLink, Google).
- Multiple schools or district roll-ups.
- Grading of long-form essays by AI. Short-answer and multiple-choice only.
- Any automated decision about a student. Risk flags are inputs to an educator's decision.
- Public links that work without signing in (conference booking, absence reporting).
- Draft history for student work. A student turns work in once.

## Roadmap

1. OneRoster 1.2 roster import and LTI 1.3 launch.
2. SMS delivery and translation reviewed by humans.
3. Conference booking and absence reporting without an account: tokenised links a family can open without
   signing in. This needs the delivery channel in item 2 and a public, rate-limited surface the platform
   does not have yet.
4. SSO and district multi-school views.
5. Standards alignment for generated items using a state standards file.
6. A pilot evaluation with pre- and post-measures, designed with the school.
7. Draft history for student work, if the school moves from single submission to drafts.

## What came from the tools landscape

[07-tools-landscape.md](./07-tools-landscape.md) surveyed the tools on the market task by task. Five of its
roadmap candidates are built: calendar export (S7, P10), the AI-use statement (S6), forms with e-signature
and completion tracking (T8, P7, P8, L6), the approved-tool inventory and early-warning review record
(L7, L8, P9), and the substitute hand-off (T9). Three were deferred:

| Candidate | Why not now |
|---|---|
| Conference booking by link without a parent account | Needs an unauthenticated, tokenised public surface; every route requires a signed-in session today |
| Absence reporting without an account | The same, and it needs SMS or email to deliver the link |
| Draft history as process evidence | Students turn work in once, so there are no drafts to keep |

## What came from the top ten AI features

Ten AI features were designed and built on 21 December 2026 and are described in
[08-ai-features.md](./08-ai-features.md): S3c, S8, T11 to T15, P11, P12 and L9. None of them is
evaluated with students or teachers, and no claim is made that any of them improves learning.

## What came from the fifty AI features

Fifty more AI features were designed and built on 21 December 2026 and are described in
[09-fifty-ai-features.md](./09-fifty-ai-features.md): S9 to S14, T16 to T35, P13 to P19, L10 to L15, and the
cross-cutting X6 to X8. They add one column, `assignments.starter_level`, and no table. None of them is
evaluated with students, teachers, parents or leaders, and no claim is made that any of them saves time or
improves learning.

## What came from the hundred tools

One hundred more AI features were designed and built on 22 December 2026 and are described in
[10-one-hundred-ai-features.md](./10-one-hundred-ai-features.md): 94 drafting tools and six coaching turns, in
fourteen areas. They are written against a school system rather than a country; the first system is Chinese
K-12. They add no table and no column, and one field to the school's policy, `system`. They rest on three changes
to the platform: Simplified Chinese patterns in the safety check, a given-name rule for Chinese names, and
Chinese wording rules for drafts about a student. None of them is evaluated with students, teachers, parents or
leaders, and no claim is made that any of them saves time or improves learning.

## Open questions for the school

- Which grades may use the tutor, and during which hours?
- Who is the safeguarding lead, and what is the agreed response time for high-severity alerts?
- How long should tutor transcripts be kept?
- Which languages do families read at home?
- Should parents see full tutor transcripts or summaries by default?
