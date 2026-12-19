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
| S4 | AI literacy | Five short lessons with a one-question check each: what AI is, when not to use it, checking answers, privacy, fairness. Progress is saved. |
| S5 | Language | Interface language can be changed (English, Spanish, Chinese). |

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

### Parent

| ID | Feature | Acceptance criteria |
|---|---|---|
| P1 | Family dashboard | One card per child with attendance, work due, latest feedback. Announcements and upcoming events. Pending actions are at the top. |
| P2 | Child detail | Attendance rate and recent record, assignments with status and approved feedback, tutor activity summary (sessions, minutes, topics). |
| P3 | Messages | Two-way messaging with teachers. A message is shown in the parent's language with the original available. Machine translation is labelled. |
| P4 | Explain this | Select a school term or message and get a plain-language explanation in the parent's language. |
| P5 | Report an absence | Submit a date and reason; it appears in the child's attendance record as excused pending office review. |
| P6 | AI transparency and consent | A page stating what AI tools are used, what data they see, what they never do, and a consent switch for the AI tutor for children under 13. |

### School leader

| ID | Feature | Acceptance criteria |
|---|---|---|
| L1 | Dashboard | Attendance rate, chronic absenteeism, assignment completion, students on watch or concern, tutor use. An attendance trend, risk distribution, and breakdown by student group. Every chart has a table view. |
| L2 | Early warning | A list of students with a risk level and the factors behind it. An educator creates or updates an intervention (tier, goal, strategy). The system never creates one on its own. |
| L3 | Safety | Queue of alerts with category, severity, time and excerpt. Acknowledge or resolve with a note. Summary counts by category. |
| L4 | Governance | Policy settings: tutor availability by grade, default session limit, transcript retention days, safeguarding lead contact. An audit log of AI actions with filters. |
| L5 | Announcements | Publish an announcement to families, with translations, from the leader role. |

### Cross-cutting

| ID | Feature | Acceptance criteria |
|---|---|---|
| X1 | Accounts and access | Email and password sign-in, signed HTTP-only session cookie, role-based access on every page and API route. A user can only read data for their own role and relationship. |
| X2 | Audit | Every AI action is logged with actor, role, feature, provider, status and flags. |
| X3 | Responsive | Usable from 320px wide to desktop, with no horizontal scrolling of the page, and with the navigation reachable by keyboard. |
| X4 | Accessible | WCAG 2.2 AA: skip link, headings, labels, focus visible, 24px minimum targets, contrast, status not by colour alone, reduced motion respected. |
| X5 | AI provider | Works offline with a built-in deterministic provider for demos and tests; uses Claude when credentials are configured. Both sit behind one interface and the same safety pipeline. |

## Non-goals for v1

- Roster import from a student information system (the data model is OneRoster-shaped; import is
  **Later**).
- SMS, voice and push delivery. In-app messages and email-style records only.
- Real-time sockets. The tutor monitor polls.
- SSO (Clever, ClassLink, Google).
- Multiple schools or district roll-ups.
- Grading of long-form essays by AI. Short-answer and multiple-choice only.
- Any automated decision about a student. Risk flags are inputs to an educator's decision.

## Roadmap

1. OneRoster 1.2 roster import and LTI 1.3 launch.
2. SMS delivery and translation reviewed by humans.
3. SSO and district multi-school views.
4. Standards alignment for generated items using a state standards file.
5. A pilot evaluation with pre- and post-measures, designed with the school.

## Open questions for the school

- Which grades may use the tutor, and during which hours?
- Who is the safeguarding lead, and what is the agreed response time for high-severity alerts?
- How long should tutor transcripts be kept?
- Which languages do families read at home?
- Should parents see full tutor transcripts or summaries by default?
