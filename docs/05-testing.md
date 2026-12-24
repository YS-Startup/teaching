# Testing strategy

## 1. Layers

| Layer | Tool | What it proves | Runs against |
|---|---|---|---|
| Unit | Vitest | Pure logic is correct: safety rules, hint ladder, time limits, scoring, attendance, early warning, session tokens, translations, both AI providers' deterministic parts. | Functions, no database |
| Integration | Vitest | API routes behave correctly with a real database: authentication, role and relationship checks, state changes, safety escalation, approval workflow, audit logging. | Route handlers + temporary SQLite file + demo AI provider |
| End-to-end | Playwright (Chromium) | A person can complete each role's main task in a real browser, on phone and desktop layouts, with no automated accessibility violations. | Production build (standalone server), seeded database |

The AI provider is always the offline demo provider in automated tests, so results are
deterministic and no test spends tokens or needs a network.

## 2. Commands

```bash
npm run test:unit          # unit tests
npm run test:integration   # integration tests
npm run test               # both, as Vitest runs them together
npm run test:e2e           # builds the app, starts it on port 3100, runs Playwright
npm run test:all           # everything
npm run typecheck          # tsc --noEmit
```

Playwright uses the Chromium build already installed on this machine (revision 1243, matching
`@playwright/test` 1.63). On another machine, run `npx playwright install chromium` once.

## 3. Unit tests (`src/tests/unit`)

| File | Covers |
|---|---|
| `safety.test.ts` | Personal-information detection and redaction; harmful-content categories; distress detection and severity; answer-seeking detection; false-positive cases (for example "my phone number is a prime number" must not be treated as personal data). |
| `guardrails.test.ts` | System prompt assembly from a space's settings; capping the scaffold level; removal of anthropomorphic phrasing; refusal to pass a final answer when the space forbids it. |
| `scaffold.test.ts` | Hint-ladder transitions: no attempt → question; attempt → hint; hint tried → worked step; full solution only when the space allows it after an attempt. |
| `session.test.ts` | Soft nudge near the limit; hard stop at the limit; the effective limit after a teacher's extension; duration accounting. |
| `grades.test.ts` | Scoring of multiple-choice and short-answer items; mastery by subject; completion rate. |
| `attendance.test.ts` | Attendance rate, chronic absence at more than 10% missed, consecutive absences, trend. |
| `auth.test.ts` | Password hashing and verification; token signing, expiry and tampering. |
| `i18n.test.ts` | Every key exists in all three dictionaries; interpolation; fallback to English. |
| `demo-provider.test.ts` | Deterministic tutor replies per ladder state; each teacher tool returns the expected shape. |
| `tools.test.ts` | Feedback drafts follow the rubric and the strengths-first structure; translation and plain-language output shape. |
| `calendar.test.ts` | iCalendar output: text escaping, line folding (including multi-byte text), all-day end dates, wall-time-to-UTC conversion across daylight-saving changes, fallback for an unknown time zone. |
| `feature-registry.test.ts` | Every AI feature: its name, instruction and schema; the offline answer to the sample input fits the schema and passes the validator; the validator turns away a wrong shape, including an extra key; every feature has a label and a one-line description in all three languages. |
| `features-<area>.test.ts` | The offline answers and the validators of one area: planning, assessment, classroom, family, parent, leader, student; and `features-tools-<area>.test.ts` for each of the thirteen tool areas. |
| `systems.test.ts` | The school systems: the Chinese K-12 system's stages, subjects and competencies, its homework limits and question-time estimate; the registry and its fallback; the wording rules for Chinese drafts about a student. |
| `tools-wiring.test.ts` | Every tool of the hundred is wired end to end: a registry entry, a studio descriptor, a route on disk, sections that match its schema, and labels in all three languages. |
| `names.test.ts` | The given name of a Chinese name written with or without a space; the name scrubber with Chinese names. |
| `ai-route.test.ts` | The AI route helper: session and role, method, body and route parameters, domain errors, and the per-person request limit. |
| `agents-registry.test.ts` | The ten agents: their roles, that every tool they call exists (and has a studio description, except the class update's own view), that a step builds only on earlier steps, every word in three languages, the offline answers pass the checks, and the agent catalogue entries are not audit features. |
| `agents-core.test.ts` | The notes a step is given and what earlier drafts pass on; the checks and the words they give the model; the system prompt, brief and tool declarations; the offline core on Pi's faux provider; the live core's configuration and its fallback to the offline core when the live stream fails, throws or stalls. |

## 4. Integration tests (`src/tests/integration`)

Each test file gets a fresh temporary database, seeded with the demo school.

| File | Covers |
|---|---|
| `auth.test.ts` | Login with correct and wrong password; cookie attributes; `/api/auth/me`; logout; a student cannot read teacher or leader routes; a parent cannot read another family's child. |
| `student-assignments.test.ts` | Listing, submitting once, score calculation, draft feedback hidden, approved feedback visible. |
| `tutor.test.ts` | Consent gate for under-13 students; starting a session in an active space only; a normal turn advances the ladder; an answer-seeking turn is counted and not answered; personal information is redacted; a distress message creates a high-severity alert and returns the supportive reply without calling the provider; the hard time limit ends the session; a teacher extends the limit with a recorded reason; help request is recorded; a teacher can read the transcript and post a message. |
| `teacher-workflow.test.ts` | Lesson-plan and quiz drafts are created and labelled; an assignment is published; a feedback draft is generated, edited, approved, and only then visible to the student; the audit log records each step. |
| `parent.test.ts` | Overview lists only linked children; absence report is recorded; consent grant and revoke changes whether the child can start a tutor session; explain returns plain language; a message is translated and stored with the original. |
| `leader.test.ts` | Overview metrics match the seeded data; early-warning list includes factors, and an on-track student stays on track; interventions are created only by a person; safety alerts can be acknowledged and resolved; policy changes apply (grade availability, session limit); audit log filters. |
| `calendar.test.ts` | An unauthenticated request is refused; a student's and a parent's calendars hold their own items and no one else's; a single-item download for another family's assignment is refused; response headers. |
| `forms.test.ts` | A teacher can create a form only for their own class and a leader for the school or a grade; a parent sees only published forms for linked children; reading or signing for another family's child is refused; required fields and the attestation are enforced; a closed form refuses a response; completion counts, reminders to non-responders only, CSV export with the formula-injection guard; the pending-actions list. |
| `governance.test.ts` | Only a leader can add or change an approved tool, and families never see its notes; a leader or teacher can record an early-warning review with a reason, but not for an on-track student; the latest review appears with the flag and in the overview counts. |
| `ai-use.test.ts` | The AI-use statement is stored with a submission, limited to 500 characters counted in code points, hidden before the work is turned in, and visible to the teacher and the linked parent. |
| `handoff.test.ts` | A teacher gets the hand-off for their own class and not for another teacher's; the payload carries no risk, attendance, behaviour, grade, contact or answer-key data. |
| `ai-features.test.ts` | The first ten AI features: who is turned away, what the draft says, the audit row, and that nothing is saved. |
| `ai-features-with-claude.test.ts` | What happens to a model's draft when the rules would not accept it as it stands. |
| `tutor-second-look.test.ts` | The model's second look at a student message, at the time limit too, and the recap fallback. |
| `ai-<area>.test.ts` | The routes of one area (planning, assessment, classroom, family, parent, leader, student): who is turned away, what the provider is sent, the draft, the audit row, and that nothing was saved or sent. For the student area: the coaching turns and the stuck starter with a stand-in provider. `ai-tools-<area>.test.ts` does the same for the thirteen tool areas, and `ai-tools-shared.test.ts` for the facts they are given. |
| `ai-agents.test.ts` | Who may start each agent; a run step by step on the Pi loop with the offline model; the tools each agent offers; the audit rows; that no student's full name is sent or stored; the three proposals with approve, reject and a refused edit; that a run belongs to the person who started it; the limits; retention; the relationship re-checked at each turn. |
| `ai-agents-model.test.ts` | With a scripted model on Pi's faux provider: tools in the model's order, a tool not offered and one called twice, the model's note and carried text, corrections and their budget, the tool budget with refused and unoffered calls, a model that stops before a required tool or fails, the offline fallback and its audit row, a draft, note or summary with names and contact details, the one-step lock. |

## 5. End-to-end tests (`e2e`)

| Spec | Journey |
|---|---|
| `auth.spec.ts` | Sign in and sign out as each role; wrong password shows an error; a student visiting a teacher URL is redirected. |
| `student.spec.ts` | Dashboard → open an assignment → answer and submit → see the score. Start a tutor session, receive a hint (not an answer) after an attempt, ask for help, end the session. |
| `teacher.spec.ts` | Generate a quiz draft, publish it; open a submission, generate feedback, edit it, approve it; check the tutor monitor shows the session; print a substitute hand-off for a class, and not for a class another teacher owns. |
| `parent.spec.ts` | Switch language, read a child's page, send a message, toggle AI consent; see which AI tools the school has approved. |
| `leader.spec.ts` | Read the dashboard, open early warning, create an intervention, acknowledge a safety alert, change a policy setting; add an AI tool to the inventory and retire it; record a decision about a flagged student. |
| `calendar.spec.ts` | A parent downloads the family calendar as an .ics file and one event on its own; a student cannot download another class's assignment; a signed-out visitor gets 401. |
| `forms.spec.ts` | A parent signs a permission slip and the leader sees the signature and the CSV export; a response is refused until every required answer and the attestation are given; a teacher publishes a class form and closes it again; another family's form is not found. |
| `responsive.spec.ts` | At 320×568, 390×844, 768×1024 and 1280×800: no horizontal page scroll, navigation reachable, primary content visible, tables rendered as cards on phones. Also the tab bar and its "More" sheet, the sidebar at desktop, the tab row at tablet, the current-page marker, and the skip link by keyboard. |
| `accessibility.spec.ts` | axe-core scan of each main page per role (WCAG 2.2 A and AA rules), plus skip link, one `h1`, labelled controls. |
| `ai-features.spec.ts` | One or two flows for each area of the fifty features: a draft reaches the page, is labelled as AI, and does nothing until a person acts. |
| `tools.spec.ts` | The tool hubs and studios: a draft in each role, and every area listing the tools it was designed to hold. |
| `agents.spec.ts` | One agent run in each role that may start one, a proposal decided by the person, and that a student has no agents. |

E2E runs with one worker so that tests share a seeded database in a predictable order. Tests create
their own records (for example a new assignment) rather than depending on another test's changes. The database
is deleted by `e2e/reset-db.mjs` as the first step of the server command, so every run starts from the same
seeded school. The server runs in production mode with `DEMO_MODE=1`, so the tests exercise the same
standalone build the container runs.

## 6. Test data

The seed (`src/lib/db/seed.ts`) creates one fictional school, Maple Grove K-8, with 24 students in
grades 4-7, four teachers, parents, a principal, 60 school days of attendance, assignments,
submissions, tutor spaces and sessions, messages, announcements, events, a few safety alerts and
an audit history. It also seeds three AI-use statements, two forms (a published school-wide permission
slip with one signed response, and a teacher's draft class form), three approved tools and one
early-warning review. Dates are generated relative to today so the demo is always current.

Demo accounts (password `brightpath` for all):

| Role | Email |
|---|---|
| Student (grade 5) | `maya.lin@maplegrove.edu` |
| Teacher | `elena.rivera@maplegrove.edu` |
| Parent (two children) | `jordan.lin@example.com` |
| Principal | `sarah.chen@maplegrove.edu` |

## 7. What the tests do not prove

- They do not evaluate the quality of Claude's replies. That needs a reviewed evaluation set and
  human judgement, which this release does not include.
- The safety classifier is keyword- and pattern-based. The tests show that the known cases are
  caught and that obvious false positives are not; they do not show coverage of new phrasing.
- Automated accessibility checks catch a subset of issues. Testing with screen readers and with
  real users is still required.
