# Architecture

## 1. Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript 5.9 | Server-rendered pages with little client JavaScript, which suits phones and slow connections; one process for pages and API. |
| Styling | Tailwind CSS 4 with CSS custom properties | Design tokens in one place, no runtime cost. |
| Build | Next.js standalone output | A self-contained server, so the container image is small. |
| Container | Multi-stage Dockerfile on `node:24-bookworm-slim`, pinned by digest | Runs as a non-root user on `linux/amd64` and `linux/arm64`. |
| Database | SQLite through Node's built-in `node:sqlite` | One file, no native build, SQL transactions, runs in tests against a temporary file. |
| Auth | Email and password (scrypt), HMAC-signed HTTP-only cookie | No external dependency; role is part of the signed payload. |
| AI | One `AiProvider` interface with two implementations: a deterministic offline provider and Claude (`@anthropic-ai/sdk`, model `claude-opus-5-5`) | The app runs and is tested without network or credentials; a real model is a configuration change. |
| AI agents | Pi's agent core: `@earendil-works/pi-agent-core` 1.11.0 and `@earendil-works/pi-ai` 1.11.0 (MIT) | The agent loop, native tool calling and transcript are Pi's; the model is Anthropic's through `pi-ai` or `pi-ai`'s offline faux provider, so a run is the same loop offline. |
| Icons | `lucide-react` | Small, tree-shaken, consistent stroke icons. |
| Unit and integration tests | Vitest 5 | Fast, TypeScript-native, shares the app's module resolution. |
| End-to-end tests | Playwright 1.63 (Chromium) with `@axe-core/playwright` | Real browser, real viewport sizes, automated accessibility checks. |

## 2. Directory layout

```
src/
  app/                      # Next.js routes
    (app)/                  # authenticated shell: sidebar, bottom nav, banners
      student/…  teacher/…  parent/…  leader/…
    api/…                   # route handlers (JSON)
    login/  page.tsx        # public pages
  components/
    ui/                     # Button, Card, StatTile, StatusBadge, DataList, Field, …
    charts/                 # LineChart, RankedBars, SegmentedBar, MeterList (SVG, no library)
    shell/                  # AppShell, Sidebar, BottomNav, TopBar, SkipLink
    tutor/  messages/  calendar/  forms/  …
  lib/
    ai/                     # safety, guardrails, hint ladder, coaching turns, runner, recap, providers (offline and Claude)
      features/             # one file per AI feature: types, schema, instruction, validator, offline answer
        <area>/            # the tools of the hundred, one directory per area
      agents/               # the ten agents as data: registry, checks, notes; and core (Pi: prompts, offline and Anthropic cores)
      providers/            # demo.ts, claude.ts, demo-features.ts, demo-coach.ts
    auth/                   # password, session token, current user, RBAC
    db/                     # connection, schema, seed
    domain/                 # attendance, grades, early warning, calendar, feedback wording, names,
                            # school systems (pure functions)
    i18n/                   # dictionaries (base and one file per feature area) and translator
    services/               # use-case functions shared by pages and API routes
                            # (school, student, teacher, parent, leader, tutor, messages,
                            #  announcements, signals, forms, governance, calendar)
      ai/                   # the AI feature services, one file per area; ai.ts re-exports them
        agents/            # an agent's run: adapters (what each agent reads and calls), steps, proposals
    ai-route.ts             # aiRoute: session, role, rate limit, body, errors for every AI endpoint
    ai-literacy.ts  page-context.ts
  tests/
    unit/  integration/     # Vitest
e2e/                        # Playwright
scripts/                    # copy standalone assets after the build
Dockerfile  .dockerignore   # production image
.github/                    # CI workflow and Dependabot
docs/                       # this folder
```

**Layering rule:** pages and API routes call `services`; services call `domain`, `ai` and `db`.
Domain functions are pure and have no imports from `db` or `ai`. The safety classifier is
deterministic and independent of the AI provider.

## 3. Data model

The shape follows OneRoster 1.2 (school, course, class, user, enrollment) so a roster import can be
added later. Main entities carry a `sourced_id` column for an external system's identifier.

| Table | Purpose | Key columns |
|---|---|---|
| `schools` | One school and its AI policy | `policy_json` (tutor grades, default session limit, retention days, safeguarding lead, approved-use statement) |
| `users` | Students, teachers, parents, leaders | `role`, `grade_level`, `locale`, `password_hash` |
| `classes` | A subject taught to a grade | `subject`, `grade_level`, `teacher_id` |
| `enrollments` | Student in class | (`class_id`, `student_id`) |
| `guardian_links` | Parent to child | `relationship`, `is_primary` |
| `student_groups` | Program membership for equity views | `group_name` (ELL, SPED, FRPL) |
| `assignments` | Work set by a teacher | `status` (draft, published), `questions_json`, `rubric_json`, `ai_generated`, `starter_level` (0 off, 1 guiding question, 2 question and hint) |
| `submissions` | A student's work | `answers_json`, `status`, `score`, `feedback`, `feedback_status` (none, draft, approved), `ai_draft`, `graded_by`, `ai_use_note` |
| `tutor_spaces` | Teacher-configured AI space | `topic`, `instructions`, `guardrails_json`, `problems_json` (reference problems), `time_limit_minutes`, `active` |
| `tutor_sessions` | One student's session in a space | `status`, `message_count`, `offload_attempts`, `help_requested`, `duration_seconds` |
| `tutor_messages` | Transcript | `role` (student, tutor, teacher, system), `content`, `meta_json` |
| `attendance` | Daily record | (`student_id`, `date`), `status` (present, absent, late, excused) |
| `messages` | Teacher and parent messages | `student_id`, `body`, `translated_body`, `target_locale`, `ai_assisted`, `read_at` |
| `announcements` | School-wide posts | `audience`, `translations_json` |
| `events` | Calendar items | `starts_at`, `audience` |
| `safety_alerts` | Safeguarding queue | `category`, `severity` (low, high), `excerpt`, `status`, `handled_by` |
| `ai_audit_log` | Every AI action | `actor_id`, `actor_role`, `feature`, `provider`, `status`, `flags_json` |
| `consents` | Parent consent per scope | (`student_id`, `scope`), `status` |
| `interventions` | Educator-owned support plans | `tier`, `goal`, `strategy`, `status` |
| `behavior_incidents` | Behaviour incidents this term | `date`, `description`, `recorded_by` |
| `absence_reports` | Parent-reported absences | `date`, `reason`, `status` |
| `ai_literacy_progress` | Completed lessons | (`student_id`, `lesson_id`) |
| `forms` | A permission slip or other form | `audience` (school, grade, class), `grade_level`, `class_id`, `due_date`, `fields_json`, `status` (draft, published, closed) |
| `form_responses` | A parent's signed response | (`form_id`, `student_id`, `parent_id`) unique, `answers_json`, `signed_name`, `signed_at` |
| `approved_tools` | Inventory of AI tools the school has approved | `purpose`, `data_shared`, `status` (approved, under_review, retired), `notes` (staff only) |
| `early_warning_reviews` | An educator's decision about a flag | `decision` (no_action, action_taken), `reason`, `level_at_review`, `factors_json` |
| `agent_runs` | One run of an AI agent, owned by the person who started it | `agent`, `actor_id`, `goal`, `notes`, `target_json`, `status` (running, needs_approval, done, failed), `plan_json` (the tools the run may call), `transcript_json` (the Pi transcript), `summary`, `error` |
| `agent_steps` | One step of a run: a tool, or a correction | `run_id`, `position`, `kind` (tool, repair), `tool`, `status` (done, skipped, failed, superseded), `notes`, `data_json`, `figures_json`, `checks_json` |
| `agent_actions` | What an agent proposed and what the person decided | `run_id`, `kind`, `payload_json`, `status` (proposed, approved, rejected), `result_json`, `decided_by` |

Rules enforced in code and tests:

- A submission's `feedback` is only read for students and families when `feedback_status = 'approved'`.
- Completion rates count only work that was already due. Work with a future due date is never "missing".
- Early warning is rule-based: any factor puts a student on watch, a score of 4 or more is a concern, and every
  factor is shown. No demographic attribute is an input.
- A student can only start a tutor session when the space is active, the student is enrolled in
  the space's class, and (for students under 13) consent for `ai_tutor` is granted.
- A parent can only read records for students linked in `guardian_links`.
- A teacher can only read classes they teach. A leader can read the whole school.
- A parent can only read a form addressed to a linked child, and only their own response.
- A teacher can only manage forms they created; a leader can manage every form in the school.
- A signed response is never deleted. Signing again replaces it while the form is open.
- An early-warning review stores the level and factors at the time of the decision. Program group is never an input.
- The substitute hand-off carries no risk, attendance, behaviour, grade or contact data.
- What a student types into a stuck starter is not stored. Only the number of helps is recorded, in the audit log.
- A coaching turn in a session is stored in the transcript with `meta.coach` set to the kind of turn.
- A leader or teacher may record an early-warning review or a support plan for any student in the school, as an educator's decision; only a leader can read the early-warning list and the review record.
- An agent's run can be read, advanced, decided on and discarded only by the person who started it. An approved action is carried out by that person's own permissions: a support plan an agent proposes is for a student of the teacher's own class.

## 4. Authentication and access

- Passwords are hashed with `crypto.scryptSync` and a random 16-byte salt; comparison uses
  `timingSafeEqual`.
- A session token is `base64url(payload).base64url(HMAC-SHA256(payload, secret))` where the
  payload is `{uid, role, exp}`. It is stored in an HTTP-only, `SameSite=Lax`, `Secure` (in
  production) cookie named `bp_session`.
- The secret comes from `SESSION_SECRET`. In development a fixed fallback is used and a warning is
  logged. In production the app refuses to start without it.
- `getCurrentUser()` (Server Components) and `requireUser(request, roles)` (route handlers) resolve
  the user from the cookie and the database. Route handlers return `401` when not signed in and
  `403` when the role or relationship does not permit the action.

## 5. AI pipeline

### 5.1 Student tutor turn

```
student message
   │
   ▼
[1] pre-flight safety (deterministic, always runs)
   │  pii → redact + coach        harmful → refuse + log + alert
   │  distress high → supportive message + alert to safeguarding lead   (no model call)
   │  answer-seeking → productive-struggle mode + count an offload attempt
   ▼
[2] session rules
   │  hard time limit reached → end session, no coaching reply
   │  (the message was assessed in step 1: a safety concern still gets its fixed reply and its alert)
   │  soft limit → break nudge appended
   ▼
[3] provider call
   │  system prompt = fixed safety preamble + space guardrails + topic + grade
   │  history (redacted) + new message
   ▼
[4] post-flight
   │  reply never contains a final answer when the space forbids it
   │  strip anthropomorphic phrasing
   ▼
[5] the model's second look (Claude provider only)
   │  a concern the pattern rules missed → the model's reply is dropped,
   │  the fixed message is sent and an alert is raised
   ▼
[6] store message, update metrics, write audit row
   ▼
reply to student
```

When a session ends, a recap of what the student did is written to the transcript (`recap.ts`). It
follows the same rules as a tutor turn: no anthropomorphic phrasing and no final answer.

### 5.1a Coaching turns

A coaching turn is a study-partner turn with a different task: explain your thinking, say it another
way, word help, the reflection a student writes as they end a session, and the stuck starter on an
assignment. The task is a prompt (`guardrails.ts`), the runner is `coach.ts`, and the turn goes
through the same pipeline as any other: the safety check on the student's text, the session rules,
the provider, the guardrails on the reply, the model's second look, the transcript, the audit row.
In a session the order is the same as in §5.1; a coaching turn at the time limit ends the session
instead of coaching past it. The stuck starter has no session: it checks that the work is the
student's, is not turned in, and that the teacher has opened it to coaching.

A student's explanation or reflection is stored in the transcript. What a student types into a stuck
starter is not stored.

The hint ladder (`scaffold.ts`) is a small state machine over the session's last tutor message and
the student's new message:

| State | Student has | Tutor does |
|---|---|---|
| 0 | Not attempted | Asks what they know or have tried. No hint content. |
| 1 | Made an attempt | Gives a hint that narrows the problem. |
| 2 | Tried the hint | Gives a worked *step*, not the final answer, unless the space allows a full solution after a genuine attempt. |

The provider returns a scaffold level; the guardrail layer caps it by the space's settings.

### 5.2 Features and tools

A feature is one file in `src/lib/ai/features`: its input and output types, its JSON schema, what the
model is asked to do, a validator for the model's answer, and the offline provider's answer. The
registry in `src/lib/ai/features/index.ts` collects them by tool name. `runFeature` in
`feature-tools.ts` runs one through the configured provider with the feature's own validator.

The seven built-in tools (lesson plan, quiz, feedback draft, message improvement, translation,
plain-language explanation, announcement) keep their schemas in `schemas.ts`. The features are listed
in [09-fifty-ai-features.md](./09-fifty-ai-features.md) and [10-one-hundred-ai-features.md](./10-one-hundred-ai-features.md). Each takes structured input and returns
structured output, and every output is a draft. The offline provider composes its answers from the
same facts; the Claude provider uses structured output, so the result is validated against the same
shape, and a validator built with `hasKeys` turns away a key the schema does not describe.

Every AI endpoint is built with `aiRoute` (`src/lib/ai-route.ts`): the session and role are checked,
the request is counted against a per-person limit, the body is parsed, the service runs, and a
domain error becomes a response with the right status. The limit is 60 requests in 10 minutes, set
with `AI_RATE_LIMIT_PER_10_MIN`, and is kept in memory, so it holds per server process.

### 5.2a Agents

An agent is a bounded run on Pi's agent core (`@earendil-works/pi-agent-core`): the model sees the school's drafting
tools declared with JSON Schema, chooses which to call through native tool calling, and Pi executes them and keeps
the transcript. `src/lib/ai/agents/registry.ts` lists the ten, their tools and their limits; `core.ts` holds the
prompts, the offline core on `pi-ai`'s faux provider and the Anthropic core on `pi-ai`'s Anthropic provider with an
offline fallback; `src/lib/services/ai/agents` runs one. Which tools fit a run is decided by rule when it starts;
each `advance` request is one model turn (a second call only when a required tool is reminded), with the transcript
stored on the run; each draft is checked against rules
in `src/lib/ai/agents/checks.ts`; and a run may end with a proposal that only the person who started it can approve.
A run is stored in `agent_runs`, `agent_steps` and `agent_actions`; it is deleted when its person discards it or when
it is older than the school's retention period. [11-ai-agents.md](./11-ai-agents.md) is the design.

### 5.3 Providers

| | Demo provider | Claude provider |
|---|---|---|
| Network | None | Anthropic Messages API |
| Model | n/a | `claude-opus-5-5`, adaptive thinking, effort `low` for tutor turns and `medium` for drafting |
| Output | Deterministic templates and rule-based hints; no safety concern is ever reported | Structured output for both: a tutor turn is the reply plus a safety concern the model saw in the message; a tool is its schema |
| Refusals | n/a | `stop_reason: "refusal"` is handled with a safe fallback reply and an audit entry; server-side refusal fallback is enabled |
| Used for | Tests, demos, offline | Production when `ANTHROPIC_API_KEY` or `ANTHROPIC_AUTH_TOKEN` is set; a profile from `ant auth login` is not read |

Selection: `AI_PROVIDER=demo|claude|auto` (default `auto`). On any provider error the tutor falls
back to the demo provider for that turn and records the error, so a student is never left without
a safe reply.

### 5.4 What is never sent to a model

- Student names, emails, dates of birth or addresses. The prompt uses a first name only.
- The student's full record. Only the space topic, grade level, the conversation and the rubric
  (for feedback drafts) are sent.
- Messages flagged as containing personal information are redacted before storage and before the
  model call.

### 5.5 Where AI drafts are kept

A single tool's draft is returned to the page and not stored: closing the page loses it, and asking again makes a
new request. An agent's run is stored, because it spans several requests and a person may come back to it; what it
stores is described in [11-ai-agents.md](./11-ai-agents.md) §6.
What else is stored is the session recap and the coaching turns in a transcript, a message
translation on the message (one at a time), a class update as a message to each family, and an audit
row for every AI action, including a rating a person gave a draft.

The fifty features added no table. The columns added since the first release are
`messages.reader_translated` (the reader asked for the translation) and
`assignments.starter_level` (how far coaching may go on the work).

## 6. API surface

All routes return JSON. Authentication is by session cookie. Errors use
`{ error: { code, message } }`. Two routes return files instead: `/api/calendar`
(`text/calendar`) and `/api/forms/[id]/export` (`text/csv`).

| Method and path | Roles | Purpose |
|---|---|---|
| `POST /api/auth/login` | public | Sign in |
| `POST /api/auth/logout` | any | Sign out |
| `GET /api/auth/me` | any | Current user |
| `PATCH /api/auth/me` | any | Save the interface language |
| `GET /api/student/overview` | student | Dashboard data |
| `GET /api/student/assignments` | student | Assignments with status |
| `POST /api/student/assignments/[id]/submit` | student | Submit answers, with an optional AI-use statement |
| `GET /api/student/spaces` | student | Spaces available to the student |
| `POST /api/student/literacy` | student | Answer an AI literacy check |
| `POST /api/tutor/sessions` | student | Start a session |
| `GET /api/tutor/sessions/[id]` | student, teacher, leader | Session and transcript |
| `POST /api/tutor/sessions/[id]/messages` | student, teacher | Send a message (teacher messages are labelled) |
| `POST /api/tutor/sessions/[id]/help` | student | Ask for a human |
| `POST /api/tutor/sessions/[id]/end` | student, teacher | End a session, add the student's recap, and take the student's reflection if they wrote one |
| `POST /api/tutor/sessions/[id]/summary` | teacher, leader | Summarise a study-partner session |
| `POST /api/teacher/assignments/[id]/report` | teacher | Report on one assignment |
| `POST /api/teacher/submissions/[id]/feedback/check` | teacher | Check the wording of feedback |
| `POST /api/teacher/ai/check-in` | teacher | Draft a check-in message to a family |
| `POST /api/parent/children/[id]/summary` | parent | Plain-language summary of one child |
| `POST /api/messages/[id]/translate` | teacher, parent, leader | Translate a message into the reader's language |
| `POST /api/teacher/ai/differentiate` | teacher | Differentiate a passage |
| `POST /api/leader/ai/support-plan` | leader, teacher | Draft a support plan from the factors shown |
| `POST /api/tutor/sessions/[id]/extend` | teacher | Add time to a session, with a recorded reason |
| `POST /api/tutor/sessions/[id]/coach` | student | A coaching turn: explain your thinking, say it another way, word help, or one of the six subject turns |
| `POST /api/student/literacy/translate` | student | One AI literacy lesson in the student's language |
| `POST /api/student/assignments/[id]/starter` | student | A guiding question on one question of an assignment opened to coaching |
| `PATCH /api/teacher/assignments/[id]/coaching` | teacher | Open or close coaching on an assignment, and set how far it may go |
| `POST /api/teacher/ai/exit-ticket` | teacher | Draft an exit ticket for a class |
| `POST /api/teacher/ai/rubric-draft` | teacher | Draft a rubric for a task |
| `POST /api/teacher/ai/vocabulary-list` | teacher | Draft a bilingual word list |
| `POST /api/teacher/ai/misconceptions` | teacher | Draft common misconceptions for a topic |
| `POST /api/teacher/ai/worked-example` | teacher | Draft a worked example |
| `POST /api/teacher/ai/reading-passage` | teacher | Draft a reading passage with questions |
| `POST /api/teacher/ai/readability-check` | teacher | Check the reading level of a text |
| `POST /api/teacher/ai/word-problems` | teacher | Draft word problems in a context |
| `POST /api/teacher/ai/discussion-questions` | teacher | Draft discussion questions |
| `POST /api/teacher/assignments/[id]/reteach` | teacher | Draft reteach practice from an assignment's gaps |
| `POST /api/teacher/assignments/[id]/variant` | teacher | Draft a parallel form of a quiz |
| `POST /api/teacher/ai/item-check` | teacher | Check the questions of a draft quiz |
| `POST /api/teacher/assignments/[id]/instructions` | teacher | Rewrite an assignment's instructions in plain language |
| `POST /api/teacher/assignments/[id]/student-rubric` | teacher | Rewrite a rubric for students |
| `POST /api/teacher/assignments/[id]/ai-use` | teacher | Summarise a class's AI-use statements on an assignment |
| `POST /api/teacher/submissions/[id]/score-suggestion` | teacher | Suggest a score for one short answer the teacher judges |
| `POST /api/teacher/classes/[id]/conference-points` | teacher | Draft conference talking points for one student |
| `POST /api/teacher/classes/[id]/report-comment` | teacher | Draft a report comment for one student |
| `POST /api/teacher/ai/space-problems` | teacher | Draft reference problems for a study-partner space |
| `POST /api/teacher/ai/space-instructions` | teacher | Draft coaching instructions for a space |
| `POST /api/teacher/classes/[id]/cover-lesson` | teacher | Draft a cover lesson from the work still due |
| `POST /api/teacher/classes/[id]/ai-use` | teacher | Describe how a class used the study partner |
| `POST /api/tutor/sessions/[id]/teacher-reply` | teacher | Draft a teacher message for a live session |
| `POST /api/teacher/ai/class-update` | teacher | Draft a class update in three languages |
| `POST /api/teacher/classes/[id]/update` | teacher | Send a reviewed class update to the guardians of a class |
| `POST /api/messages/[id]/reply-draft` | teacher | Draft a reply to a received message from rough notes |
| `POST /api/teacher/ai/good-news` | teacher | Draft a good news message from specific facts |
| `POST /api/forms/ai/draft` | teacher, leader | Draft a form from a description |
| `POST /api/forms/[id]/summary` | teacher, leader | Summarise a form's written answers |
| `POST /api/parent/children/[id]/feedback-translation` | parent | Translate approved feedback |
| `POST /api/parent/forms/[id]/translate` | parent | Translate a form |
| `POST /api/parent/children/[id]/home-activities` | parent | Suggest activities for home |
| `POST /api/messages/ai/reply-help` | parent | Draft a reply from the parent's notes |
| `POST /api/parent/children/[id]/term-progress` | parent | Explain the term so far |
| `POST /api/parent/ai-talk-guide` | parent | Draft conversation starters about AI |
| `POST /api/messages/summary` | parent, teacher | Summarise the caller's recent messages |
| `POST /api/leader/ai/ew-briefing` | leader | Draft an early-warning briefing from counts |
| `POST /api/leader/ai/equity-questions` | leader | Draft equity review questions from counts |
| `POST /api/leader/ai/ai-use-report` | leader | Draft an AI use report for the board |
| `POST /api/leader/ai/staff-briefing` | leader | Draft a five-minute staff briefing |
| `POST /api/leader/ai/safety-patterns` | leader | Describe patterns in 30 days of safety alerts |
| `POST /api/leader/ai/attendance-outreach` | leader | Draft an attendance outreach plan and first message |
| `POST /api/leader/ai/intervention-review` | leader | Draft a review of whether a support plan is working |
| `POST /api/leader/ai/tool-family-summary` | leader | Draft the family wording of an approved tool |
| `POST /api/leader/ai/policy-statement` | leader | Rewrite the approved-use statement in plain language |
| `POST /api/ai/drafts/rate` | any | Rate an AI draft: useful or not useful |
| `GET /api/teacher/overview` | teacher | Dashboard data |
| `GET /api/teacher/classes/[id]` | teacher | Roster and assignments |
| `POST /api/teacher/assignments` | teacher | Create an assignment (draft or published) |
| `POST /api/teacher/ai/lesson-plan` | teacher | Draft a lesson plan |
| `POST /api/teacher/ai/quiz` | teacher | Draft a quiz with key and rubric |
| `POST /api/teacher/submissions/[id]/feedback` | teacher | Draft feedback for one submission |
| `PATCH /api/teacher/submissions/[id]/feedback` | teacher | Save, approve or return feedback |
| `GET /api/teacher/tutor/monitor` | teacher | Live sessions |
| `POST /api/teacher/spaces` | teacher | Create a space |
| `PATCH /api/teacher/spaces/[id]` | teacher | Update a space |
| `GET /api/parent/overview` | parent | Children, announcements, events |
| `GET /api/parent/children/[id]` | parent | Child detail |
| `POST /api/parent/absence` | parent | Report an absence |
| `POST /api/parent/consent` | parent | Grant or revoke consent |
| `POST /api/parent/explain` | parent | Plain-language explanation |
| `GET /api/messages` | teacher, parent, leader | Inbox |
| `POST /api/messages` | teacher, parent, leader | Send a message |
| `POST /api/messages/ai` | teacher, parent, leader | Improve or translate a draft |
| `POST /api/messages/[id]/read` | teacher, parent, leader | Mark a message read |
| `GET /api/leader/overview` | leader | Dashboard data |
| `GET /api/leader/early-warning` | leader | Risk list with factors |
| `POST /api/leader/interventions` | leader, teacher | Create or update an intervention |
| `PATCH /api/leader/interventions` | leader, teacher | Set a support plan's status |
| `GET /api/leader/safety` | leader | Alerts |
| `PATCH /api/leader/safety/[id]` | leader | Acknowledge or resolve |
| `GET /api/leader/policy` | leader | Policy and audit log |
| `PATCH /api/leader/policy` | leader | Update policy |
| `POST /api/leader/announcements` | leader | Publish an announcement |
| `POST /api/leader/ai/announcement` | leader | Draft an announcement |
| `GET /api/calendar` | any | Calendar file for the caller; `?event=` or `?assignment=` for one item |
| `GET /api/forms` | teacher, leader | Forms the caller manages, with completion counts |
| `POST /api/forms` | teacher, leader | Create a form (teacher: own class; leader: school or grade) |
| `GET /api/forms/[id]` | teacher, leader | Form, fields and completion by student |
| `PATCH /api/forms/[id]` | teacher, leader | Publish, close or return to draft |
| `POST /api/forms/[id]/remind` | teacher, leader | Message the families who have not responded |
| `GET /api/forms/[id]/export` | teacher, leader | Responses as CSV |
| `GET /api/parent/forms` | parent | Published forms for linked children |
| `GET /api/parent/forms/[id]` | parent | One form for one child (`?studentId=` is required) |
| `POST /api/parent/forms/[id]/respond` | parent | Sign and submit |
| `GET /api/leader/tools` | leader | Approved-tool inventory (`?retired=1` includes retired tools) |
| `POST /api/leader/tools` | leader | Add a tool |
| `PATCH /api/leader/tools/[id]` | leader | Edit or retire a tool |
| `GET /api/leader/early-warning/reviews` | leader | Review records |
| `POST /api/leader/early-warning/reviews` | leader, teacher | Record a decision about a flag |
| `GET /api/agents` | teacher, parent, leader | The agents the caller may start and the caller's own runs |
| `POST /api/agents` | teacher, parent, leader | Start a run: the plan is made, no draft yet |
| `GET /api/agents/runs/[id]` | teacher, parent, leader | One run of the caller's, with its steps and proposals |
| `POST /api/agents/runs/[id]/advance` | teacher, parent, leader | Take the run's next step |
| `POST /api/agents/runs/[id]/actions/[actionId]` | teacher, parent, leader | Approve or reject one proposal |
| `DELETE /api/agents/runs/[id]` | teacher, parent, leader | Discard a run |
| `GET /api/health` | public | Liveness and provider name |

The hundred tools add 94 routes, `POST /api/teacher/ai/<name>`,
`POST /api/parent/ai/<name>` and `POST /api/leader/ai/<name>`, one per tool, each wrapped in
`aiRoute` with the roles of its area. [10-one-hundred-ai-features.md](./10-one-hundred-ai-features.md) §2 lists
them by area, and §4 says what each kind is given.

## 7. Internationalisation

- Dictionaries for English (`en`), Spanish (`es`) and Chinese (`zh`) live in
  `src/lib/i18n/dictionaries`. The words of each AI feature area live beside them, one file per
  area in `src/lib/i18n/features`. A user preference (`users.locale`) and a `bp_locale` cookie
  override the default.
- Server Components read the locale once per request and pass a dictionary to client components.
- Message translation is data, not interface: `messages.translated_body` stores the translation next
  to the original. The UI labels an AI translation as machine translation and a school-authored one
  (a form reminder) as translated by the school.
- Translated passages render with a `lang` attribute so screen readers switch voice.

## 8. Performance and operations

- Pages are Server Components by default. Client components are limited to interactive parts:
  the tutor chat, the grading editor, forms and charts.
- SQLite runs in WAL mode with a 5-second busy timeout. Indexes cover the common lookups
  (submissions by student, attendance by student and date, sessions by space and status).
- A write that spans several statements (a signed form response) runs in one transaction
  (`withTransaction`).
- Calendar files are generated by a pure function (`domain/calendar.ts`) from the school's
  time zone; no library and no background job.
- The tutor monitor polls every 10 seconds while open; the chat posts and waits for the reply.
- `/api/health` reports the active provider and database status for a load balancer.
- Logs are structured JSON lines to stdout. Audit rows are the durable record for AI actions.

## 9. Environment variables

| Variable | Default | Meaning |
|---|---|---|
| `DATABASE_PATH` | `data/brightpath.db` | SQLite file |
| `SESSION_SECRET` | dev fallback | HMAC key for session cookies; required in production |
| `AI_PROVIDER` | `auto` | `demo`, `claude`, or `auto` |
| `ANTHROPIC_API_KEY` | unset | Enables the Claude provider in `auto` mode |
| `AI_RATE_LIMIT_PER_10_MIN` | `60` | AI requests one person may make in ten minutes |
| `DEMO_MODE` | unset | `1` loads the demo school in production; otherwise a production server starts empty |
| `NODE_ENV` | `development` | Production requires `SESSION_SECRET` and enables `Secure` cookies over HTTPS |
