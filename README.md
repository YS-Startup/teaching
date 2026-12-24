# BrightPath — an AI-assisted K-12 school platform

BrightPath is a web platform for one K-12 school. It gives **students** a guarded AI study partner, **teachers**
drafting tools they stay in charge of, **parents** a clear view of each child in their own language, and **school
leaders** early warning, safety alerts and AI governance.

Three rules shape every feature:

- **AI drafts, people decide.** Nothing AI-generated reaches a student or a family until an educator approves it.
- **Support thinking, don't replace it.** The study partner hints; it does not hand over answers.
- **Safety before the model.** A deterministic safety check runs on every student message before any model call.

The school, people and messages in the demo are fictional. No claim is made that this software improves learning.

A school runs on a **school system**: the curriculum standards, homework limits, subjects, rules for students'
use of AI and language its tools work in. The first system is Chinese K-12. On it a school is offered a further
hundred AI features, 94 drafting tools and six coaching turns (备课, 作业, 语文, 数学与科学, 英语, 考试与评价, 教研, 班主任, 家校沟通, 家庭教育, 合规, 安全与健康, 区域与公平):
lesson preparation against the curriculum standards, homework within the system's limits, the subjects as they are
taught, examinations, the homeroom teacher's work, and the documents a school needs to show its AI use is lawful.
They are reached from **Teaching tools**, **Family education** and **School operations** in the navigation, and
every draft is written in the language of the school's system.
See [One hundred more AI features](docs/10-one-hundred-ai-features.md).

Ten **AI agents** sit on top of those tools, on the **Pi agent core** (https://pi.dev): the model sees the school's
drafting tools declared as tools, calls them, reads each draft and stops with a pack to review. It never sends, saves
or publishes on its own: three of the ten end by proposing one action, which happens only when the person who started
the run approves it. Offline, the same agent loop runs with Pi's offline model. They are reached from **AI agents**
in the navigation, for teachers, parents and leaders. See [Ten AI agents](docs/11-ai-agents.md).

## Quick start

Requirements: Node.js 24 or later (the app uses the built-in `node:sqlite`), and npm.

```bash
npm install
npm run dev        # http://localhost:3000
```

The database is created on first use and seeded with the demo school in development. Sign in with a demo
account (the sign-in page has a button for each; the password is `brightpath`):

| Role | Email | What to look at |
|---|---|---|
| Student, grade 5 | `maya.lin@maplegrove.edu` | Assignments, the study partner, AI literacy |
| Teacher | `elena.rivera@maplegrove.edu` | Feedback drafts to approve, tutor monitor, planner, family messages |
| Parent | `jordan.lin@example.com` | Two children, messages, AI consent |
| Principal | `sarah.chen@maplegrove.edu` | Dashboard, early warning, safety alerts, AI policy, audit log |

Other seeded accounts show more of the same flows in other languages: `rosa.martinez@example.com` (Spanish),
`wei.chen@example.com` (Chinese).

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Development server on port 3000 |
| `npm run build` / `npm start` | Production build and server (the standalone server in `.next/standalone`) |
| `npm run typecheck` | TypeScript, no emit |
| `npm run test:unit` | Unit tests (Vitest) |
| `npm run test:integration` | Integration tests against a temporary SQLite database |
| `npm test` | Both of the above |
| `npm run test:e2e` | Builds the app, starts it on port 3100 and runs Playwright (Chromium) |
| `npm run test:all` | Everything |

The end-to-end run uses the Chromium build that matches `@playwright/test` 1.63. On another machine, run
`npx playwright install chromium` once.

## AI provider

The app works offline with a built-in, deterministic provider, so the demo and every test run without a network
or an API key. With Claude, a tutor turn is a structured answer that also reports whether the model saw a safety
concern the pattern rules missed; the reply is then replaced by a fixed message and an alert is raised
(see `docs/06-ai-safety-and-privacy.md`). To use a real model, set `ANTHROPIC_API_KEY` or `ANTHROPIC_AUTH_TOKEN`; with `AI_PROVIDER=auto`
(the default) the app then uses Claude through the official Anthropic SDK, model `claude-opus-5-5`. Those two
variables are the only way to enable it: a profile from `ant auth login` is not read, and with
`AI_PROVIDER=claude` and neither variable set the app logs a warning and stays on the offline provider. If the
provider fails on a turn, the offline provider answers that turn and the fallback is recorded.

| Variable | Default | Meaning |
|---|---|---|
| `DATABASE_PATH` | `data/brightpath.db` | SQLite file |
| `SESSION_SECRET` | development fallback | Key for session cookies; required in production |
| `DEMO_MODE` | unset | `1` loads the demo school and its sign-in buttons in production; without it a production server starts empty |
| `AI_PROVIDER` | `auto` | `demo`, `claude`, or `auto` |
| `AI_RATE_LIMIT_PER_10_MIN` | `60` | AI requests one person may make in ten minutes; kept in memory, so it holds per server process |
| `ANTHROPIC_API_KEY` | unset | Enables Claude in `auto` mode |
| `CLAUDE_MODEL` | `claude-opus-5-5` | Model for the Claude provider |

Copy `.env.example` to `.env.local` to set them.

## Docker

```bash
docker build -t brightpath .
docker run --rm -p 3000:3000 \
  -e SESSION_SECRET="$(openssl rand -hex 32)" \
  -e DEMO_MODE=1 \
  -v brightpath-data:/app/data \
  brightpath
```

The image runs as an unprivileged user and supports `linux/amd64` and `linux/arm64`. The application is
built on the machine that runs the build, so `docker build --platform` is supported only for the host's own
architecture. It refuses to start
without a `SESSION_SECRET` of at least 32 characters. Without `DEMO_MODE=1` it starts with an empty database
and no accounts; the app has no first-run administrator flow yet. The database lives in `/app/data`; mount a
volume there to keep it.

## Continuous integration

`.github/workflows/ci.yml` runs on pushes to `main`, version tags and pull requests:

1. **test** — typecheck, unit and integration tests.
2. **e2e** — Playwright in Chromium.
3. **image** — builds the container, checks that it refuses to start without a secret, starts it and checks
   the health endpoint and the sign-in page.
4. **publish** — after the first three pass, builds `linux/amd64` and `linux/arm64`, pushes the image to
   `ghcr.io/ys-startup/teaching`, and runs the pushed image on both architectures. This job runs only for
   `main`, `v*` tags, or a manual run with "publish" ticked.

Actions are pinned to commit SHAs; Dependabot keeps the pins and the npm dependencies current.

## Layout

```
docs/            research, requirements, architecture, design system, testing, safety and privacy
src/app/         pages (App Router) and API route handlers
src/components/  UI kit, charts, shell, tutor, message, calendar and form components
src/lib/ai/      one file per AI feature (features/; the tools of the hundred are in features/<area>/), safety
                 classifier, guardrails, hint ladder, coaching turns, providers (offline and Claude), and
                 agents/ (the ten agents as data, their checks and notes, and their Pi core)
src/lib/auth/    passwords, session tokens, access control
src/lib/db/      schema, connection, seeded demo school
src/lib/domain/  attendance, grades, early warning, calendar, readability, names, and school systems
                 (systems/): stages, subjects, competencies, homework limits, one file per system (pure functions)
src/lib/i18n/    English, Spanish and Chinese dictionaries, and one file of words per feature area
src/lib/services/use-case functions shared by pages and API routes; the AI feature services are in ai/
src/tests/       unit and integration tests
e2e/             Playwright specs
```

## Documentation

1. [Research: AI platforms for K-12 schools](docs/01-research.md) — what the sources say and the decision each finding drove
2. [Product requirements](docs/02-prd.md) — personas, features, acceptance criteria, non-goals, roadmap
3. [Architecture](docs/03-architecture.md) — stack, data model, AI pipeline, API surface
4. [Design system](docs/04-design-system.md) — responsive rules, tokens, components, charts, accessibility checklist
5. [Testing strategy](docs/05-testing.md) — what each layer proves and how to run it
6. [AI safety, privacy and governance](docs/06-ai-safety-and-privacy.md) — responsibilities, classifier, escalation, data minimisation, gaps
7. [Tools landscape](docs/07-tools-landscape.md) — what other products automate for each role, in the US and in Chinese K-12, and what the evidence says
8. [Top ten AI features](docs/08-ai-features.md) — the ten features added after the first release, what each sends to a model, and what each is not
9. [Fifty more AI features](docs/09-fifty-ai-features.md) — the fifty features added for students, teachers, parents and leaders: what each does, what it sends, who decides, and how each is built
10. [One hundred more AI features](docs/10-one-hundred-ai-features.md) — the school system the tools run on, why the hundred were chosen, what each does, what it sends, who decides, and how each is built
11. [Ten AI agents](docs/11-ai-agents.md) — what an agent is, the ten, how a run works and what bounds it, the three proposals, what is stored, and the limits

## Known limits

- The safety classifier is pattern-based. It is a floor, not a complete classifier.
- A real deployment needs a data privacy agreement, a district AI policy, a named safeguarding lead and legal review.
- Tutor transcripts are kept for the number of days in the policy, but the purge job is not built yet. An
  agent's run past that period is deleted when someone opens the agents page, not by a job.
- AI literacy lessons are in English only; the interface and safety messages are translated. A student
  reading in another language can ask for a lesson in that language, which the offline provider cannot do.
- The offline provider's replies to the five original coaching turns (word help, a restatement, the stuck
  starter and the others) are in English only. The six subject coaching turns answer in Simplified Chinese
  (the English-speaking one in English).
- The tools write their drafts in the language of the school's system, whichever language the interface is read
  in. The policy and curriculum facts of the Chinese system (`src/lib/domain/systems/cn-k12.ts`) were written from
  the official texts as read on 20 December 2026 and must be checked against the current text before a school
  relies on a draft.
- A compliance draft is not legal advice. For a school on the Chinese system, the Personal Information Protection
  Law, the Minors Online Protection Regulations and the education-app filing rules need a reviewer qualified in
  Chinese law.
- A single tool's draft is not stored: closing the page loses it, and asking again makes a new request. An
  agent's run is stored, so that a person can come back to it and decide on what it proposed.
- An agent's steps advance one model turn per request from the browser, and there is no background worker. A page
  closed mid-run leaves the run unfinished; one left taking turns for more than 20 minutes is closed when its person
  comes back to it.
- The agents' loop is Pi's and the same offline or with a configured model; the configured (Anthropic) model path is
  tested for configuration, fallback and with a scripted model, not against the live API from the build machine.
- The per-person limit on AI requests is kept in memory, so it holds per server process and resets on restart.
- One school per deployment. Roster import, SMS delivery and single sign-on are on the roadmap.
