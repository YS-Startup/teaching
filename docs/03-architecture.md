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
    ai/                     # safety, guardrails, hint ladder, tools and feature tools, schemas, runner, recap, providers (offline and Claude)
    auth/                   # password, session token, current user, RBAC
    db/                     # connection, schema, seed
    domain/                 # attendance, grades, early warning, calendar, feedback wording (pure functions)
    i18n/                   # dictionaries and translator
    services/               # use-case functions shared by pages and API routes
                            # (school, student, teacher, parent, leader, tutor, messages,
                            #  announcements, signals, forms, governance, calendar, ai)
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
| `assignments` | Work set by a teacher | `status` (draft, published), `questions_json`, `rubric_json`, `ai_generated` |
| `submissions` | A student's work | `answers_json`, `status`, `score`, `feedback`, `feedback_status` (none, draft, approved), `ai_draft`, `graded_by`, `ai_use_note` |
| `tutor_spaces` | Teacher-configured AI space | `topic`, `instructions`, `guardrails_json`, `time_limit_minutes`, `active` |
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
- A leader or teacher may record an early-warning review or a support plan for any student in the school, as an educator's decision; only a leader can read the early-warning list and the review record.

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

The hint ladder (`scaffold.ts`) is a small state machine over the session's last tutor message and
the student's new message:

| State | Student has | Tutor does |
|---|---|---|
| 0 | Not attempted | Asks what they know or have tried. No hint content. |
| 1 | Made an attempt | Gives a hint that narrows the problem. |
| 2 | Tried the hint | Gives a worked *step*, not the final answer, unless the space allows a full solution after a genuine attempt. |

The provider returns a scaffold level; the guardrail layer caps it by the space's settings.

### 5.2 Teacher and leader tools

`tools.ts` and `feature-tools.ts` expose one function per tool: lesson plan, quiz, feedback draft,
message improvement, translation, plain-language explanation, announcement, and the eight feature tools
(session summary, assignment report, feedback check, check-in, child summary, differentiate, support
plan, session recap). Each takes structured input and returns structured output. All outputs are
drafts. The demo provider composes its answers from the same facts; the Claude provider uses structured
outputs so the result is validated against the same shape. The schemas are in `schemas.ts` and the
runner in `run.ts`, so a provider can read a schema without a cycle through the runner.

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

Session summaries, assignment reports, feedback checks, check-in drafts, child summaries,
differentiated passages and support-plan drafts are returned to the page and not stored: closing the
page loses them, and asking again makes a new request. The session recap is a tutor message in the
transcript. A message translation is stored on the message, which keeps one translation at a time. The
top ten AI features added no table and one column, `messages.reader_translated`, which says the reader
asked for a translation rather than the sender sending one.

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
| `POST /api/tutor/sessions/[id]/end` | student, teacher | End a session and add the student's recap |
| `POST /api/tutor/sessions/[id]/summary` | teacher, leader | Summarise a study-partner session |
| `POST /api/teacher/assignments/[id]/report` | teacher | Report on one assignment |
| `POST /api/teacher/submissions/[id]/feedback/check` | teacher | Check the wording of feedback |
| `POST /api/teacher/ai/check-in` | teacher | Draft a check-in message to a family |
| `POST /api/parent/children/[id]/summary` | parent | Plain-language summary of one child |
| `POST /api/messages/[id]/translate` | teacher, parent, leader | Translate a message into the reader's language |
| `POST /api/teacher/ai/differentiate` | teacher | Differentiate a passage |
| `POST /api/leader/ai/support-plan` | leader, teacher | Draft a support plan from the factors shown |
| `POST /api/tutor/sessions/[id]/extend` | teacher | Add time to a session, with a recorded reason |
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
| `GET /api/health` | public | Liveness and provider name |

## 7. Internationalisation

- Dictionaries for English (`en`), Spanish (`es`) and Chinese (`zh`) live in
  `src/lib/i18n/dictionaries`. A user preference (`users.locale`) and a `bp_locale` cookie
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
| `DEMO_MODE` | unset | `1` loads the demo school in production; otherwise a production server starts empty |
| `NODE_ENV` | `development` | Production requires `SESSION_SECRET` and enables `Secure` cookies over HTTPS |
