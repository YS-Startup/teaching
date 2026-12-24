# Ten AI agents on the Pi agent core

**Date:** 23 December 2026
**Status:** designed and built; §8 records the tests. The ten features of [08-ai-features.md](./08-ai-features.md), the
fifty of [09-fifty-ai-features.md](./09-fifty-ai-features.md) and the hundred of
[10-one-hundred-ai-features.md](./10-one-hundred-ai-features.md) are not counted again here: an agent calls those tools
and adds nothing to what they draft.

## 1. What an agent is, and what it is not

The 160 features that came before are single requests. A person fills in a form, one tool writes one draft, the person
copies it. The work between the tools, the order, what to do when a figure does not add up, is the person's.

An **agent** takes a goal instead of a form and does that work in an agent loop. It runs on **Pi** (https://pi.dev,
Earendil Works' open-source agent harness, MIT):

- `@earendil-works/pi-agent-core` is the loop. The model sees the school's drafting tools declared with JSON Schema,
  chooses which to call through native tool calling, and Pi executes the calls, returns their results to the model and
  keeps the transcript. Pi's hooks decide what may run and when the loop stops.
- `@earendil-works/pi-ai` is the model layer. With a Claude credential the loop's model is Anthropic's
  `claude-opus-5-5` (or `CLAUDE_MODEL`); without one it is Pi's offline faux provider, in the same loop.

So the order of steps is the model's decision, not a plan written up front: it sees each draft and picks the next tool,
or stops. It is not a new kind of model call and it has no tool of its own: every draft is written by a tool that
already existed, with the checks on who may call it and the same facts. What is new is the Pi run around the calls.

**A person decides everything that leaves the page.** An agent never sends, saves or publishes on its own. Three of
them end by proposing one action; it happens only when the person who started the run approves it, under that person's
own name.

## 2. The ten at a glance

Five are a teacher's, four a school leader's, one a parent's. There is none for a student: the study partner is the
only AI a student talks to, it works inside one space a teacher has set up, and nothing in it runs on its own.

| Agent | For | Works on | Tools it may call, by rule (the offline model takes them in this order) | May propose |
|---|---|---|---|---|
| Lesson preparation `lesson_prep` | teacher | a class and a topic | curriculum standard alignment → learning objectives → key points → lesson design → tiered homework | — |
| Assignment review `assignment_review` | teacher | an assignment the class has turned in | score analysis → exam review → wrong-answer analysis → variant practice (the last two only when a rule finds a question the class got wrong, with the wrong choices on record) | — |
| Exam preparation `exam_prep` | teacher | a class and a topic | blueprint → paper structure → revision plan → a session on exam stress | — |
| Family update `family_outreach` | teacher | a class and a topic | class update in three languages → class group notice | sending the update to the families of the class |
| Student support `student_support` | teacher | a student of the teacher's class and a topic | care plan → family education guidance → what to say to the parent → home-visit outline | saving a support plan (the goal is the educator's to write) |
| Compliance pack `compliance_pack` | leader | the school | privacy notice → guardian consent → impact assessment → minors' audit | creating a draft consent form |
| AI governance `ai_governance` | leader | the school | rules for generative AI → labelling scheme → anti-addiction plan → data-security plan | — |
| Safety and health `safety_readiness` | leader | the school and a situation | psychological crisis plan → emergency plan → disease-control plan | — |
| District and equity `equity_report` | leader | the school and what the leader types | digital-divide assessment → migrant and left-behind children → rural support → school groups | — |
| Family support `family_support` | parent | the parent's own child and a topic | homework guidance → what to say to the child → sleep and eye care → exam-season support (the last only when the topic is about exams) | — |

Two rules remove a tool: a grade whose school system sets no written homework is offered no tiered-homework tool, and
a parent whose topic is not about exams is offered no exam-season tool.

## 3. How a run works

```
the person's goal, with personal details taken out
   │
   ▼
[1] start     who may, what the run works on, which tools fit (by rule)
   │          no model is called; the goal is the first message of the transcript
   ▼
[2] advance   one model turn, one request (repeat until the run stops)
   │  Pi Agent built from the stored transcript, with the run's tools declared
   │  the model calls a tool (native tool calling) or answers with the summary
   │  each call runs through the tool's own service: facts, draft, checks, step kept
   │  Pi returns the draft and the check verdict to the model as the tool result
   │  the loop stops after the turn, the transcript is kept for the next request
   ▼
[3] finish    the model's summary (or the deterministic one), what needs attention,
   │          the proposals
   ▼
[4] decide    a person approves or rejects each proposal; an approved one happens at once
```

**The model.** With a Claude credential the agent's model is Anthropic's through `pi-ai`:
`claude-opus-5-5` unless `CLAUDE_MODEL` names another, reached with `ANTHROPIC_API_KEY` or `ANTHROPIC_AUTH_TOKEN`
(Bearer). `pi-ai` reads no `ANTHROPIC_BASE_URL` itself, so the app passes it as the model's base URL, as the drafting
provider's SDK does. Effort is `low` for choosing tools. Without a credential, or with `AI_PROVIDER=demo`, the model is
`pi-ai`'s offline faux provider: a scripted assistant message per request, written by the app from the run's steps
(the next tool the rules allowed, a tool again after a failed figure, or the deterministic summary). Runs use the same
`Agent` loop either way. A configured model that fails, is refused or takes longer than 60 seconds (counted over the
whole stream, not only until the response headers) is answered by the offline model for that turn, as a drafting tool
falls back to the offline provider. The finish row is recorded as `fallback` when the offline model answered any turn
of the run.

**One turn per request.** Each advance request lets the loop take one model turn: Pi executes the tool calls of that
turn (several calls in one message run one at a time), and the hook after the turn ends the loop. The transcript (Pi's
messages: system prompt with the tool declarations, the person's goal, the assistant's tool calls and text, the tool
results) is stored on the run, and the next request continues from it. No request waits on more than one model call,
except when the model stopped before a required tool and is reminded, which makes a second call in the same request.
A person watches the steps arrive. There is no background worker: a run left taking turns for more than 20 minutes is
closed when its person comes back to it. A run waiting for a decision is not closed by time; it stays until the
person decides or discards it.

**What is passed on.** A tool call may carry the model's `note` (one sentence on what to emphasise); the tool is
given what the person typed first, then that note, then what earlier drafts said (the lesson design is given what the
objectives and the key points said). The earlier drafts come from the agent's tool list in `registry.ts`, not from the
model's choice. The offline drafting provider does not read notes, and the offline model writes no note.

**What is checked.** The checks are rules, not opinions:

| Check | On | When it fails |
|---|---|---|
| The draft says it is an AI draft | every tool of the hundred | shown to the person |
| The lesson's steps add up to the period | lesson design | the result tells the model the two figures; it may call the tool once more |
| The blueprint's marks add up to 100 | exam blueprint | the same |
| The paper's parts add up to the exam's minutes, and to 100 marks | paper structure | the same |
| The update is written in all three languages | class update | shown to the person |
| A student's full name was in the draft | every draft | the name is taken out, the model and the person are told |

**What a run may spend.** At most 8 tool calls including corrections, one correction per tool and two per run, 20
minutes from the start, and three runs taking turns per person (a run waiting for a decision does not use one of the
three). Every tool call the model makes is charged to the budget, including one that is refused or names a tool the
run does not have; a call beyond a limit is blocked before it runs and the model is told why, and a run that reaches
the budget ends. A run also uses the per-person AI request limit, one request per advance.

**Required tools.** A tool the agent marks required is asked for. If the model stops with text before calling one,
it is reminded once in the same request ("还有必须调用的工具没有调用：…"); if it still does not call it, the run ends
with the gap noted in the summary and the tool left pending in the list.

**When a step fails.** A tool that says its input is wrong for it is recorded and passed over, and the model sees that
it was not run. Anything else stops the run, with the reason, so that a person looks at it. The run re-checks the
person's role, the school's settings and the relationship to the class, assignment or student at every step, not only
when it starts: a class that is no longer the person's own stops the run there.

## 4. What an agent may not do

- **Reach data a tool could not be given.** An agent reads nothing itself. Each tool call runs through the tool's own
  service, which gathers the smallest set of facts that tool needs.
- **Call a tool outside its own list.** Only the tools the rules allowed for this run are declared to the model; one
  it names anyway gets an error result, and nothing runs. Pi validates each call's arguments against the tool's schema
  before it runs.
- **Call a tool twice.** After a completed call another call of the same tool is blocked, unless the last draft failed
  a check that can be put right and the correction budget is not spent.
- **Score, label or compare a student.** The tools it calls do none of these, and the checks add none.
- **Send, save or publish.** Only the three proposals in §5 can change anything, and only with a person's approval.
- **Run for a student, or when the school has switched AI features off.**
- **Outlive its person or its school.** A run belongs to the person who started it. Nobody else, a leader included,
  can read it, advance it or decide on it. It is deleted when that person discards it, and when it is older than the
  school's retention period. One left taking turns for more than 20 minutes is closed; one waiting for a decision
  waits.

## 5. The three proposals

| Proposal | From | What a person sees and may change | What happens when it is approved |
|---|---|---|---|
| Send the class update | Family update | the subject, and the message in each of the school's three languages | one message to the primary guardian of each student in the class, each in that family's language under the same subject line, marked as written with AI |
| Save a support plan | Student support | the tier, the goal and the strategy. The strategy is filled in from the care plan; the goal is empty. When the student already has a plan that is not closed, the proposal shows it | a support plan for the student, recorded under the teacher's name; it replaces the plan shown |
| Create a draft consent form | Compliance pack | the title, the description, the due date; the consent items are the form's tick boxes. A form's audience cannot be changed after it is created | a form in `draft`, addressed to the whole school, sent to nobody |

A proposal keeps to the fields it has: a page cannot add an audience, a status, another class or another student to
it, and it cannot say what a support plan would replace. An approved action happens once, and what it does and the
record of the decision are written together. One that fails, because what was typed is not valid, stays proposed and
can be corrected.

## 6. What is sent, and what is kept

**Sent to a model.** What the supplied drafting tools are already given, and nothing more: the facts in
[10-one-hundred-ai-features.md](./10-one-hundred-ai-features.md) §4. The agent's model is given the run's system
prompt (the agent's name and purpose in the language of the school's system, and the rules of §4), the tool
declarations (each tool's one-line description and its optional `note` argument), and the transcript: the brief (goal,
facts, what the person typed), the drafts it has received and its own earlier messages. With a configured model the
request goes to Anthropic's API through `pi-ai`; the offline model answers inside the process and sends nothing.
`pi-agent-core` normally identifies itself with an attribution header; the app turns it off (`attribution: null`), so
no third-party attribution is sent.

**Kept.** Three tables: `agent_runs` (the goal, the tools the run may call, the transcript, the summary),
`agent_steps` (each step's notes, draft, figures and checks) and `agent_actions` (the proposal, the decision and its
result). A run is the first AI feature that stores its drafts; a single tool still stores nothing. What is stored is
what was sent and what was drafted, with these rules:

- what a person types goes through the same redaction as the tools' inputs: contact details and every name in the
  school are taken out, except that the student a run is about keeps a first name;
- a student's full name is taken out of a draft; a first name stays where a draft speaks about that student;
- the model's summary, its tool-call notes and the assistant's text in the stored transcript go through the same
  redaction as a person's own text (contact details and every name in the school, with the target student's first
  name allowed to stay) before they are kept or passed to a tool;
- the transcript is otherwise kept as Pi holds it, including the model's thinking blocks. A thinking block carries a
  signature its provider binds, so it is not rewritten; it was written from scrubbed input and names no student.

**Forgotten.** A run is deleted when its person discards it. Runs older than the school's retention period, the
setting for study-partner transcripts, are deleted when their person lists or opens a run. There is no background
job; the same is true of transcripts today.

## 7. Where things are

| What | Where |
|---|---|
| The ten agents as data: role, scope, tools, what each may propose, the limits | `src/lib/ai/agents/registry.ts` |
| The checks, and the words a failed check says to the model | `src/lib/ai/agents/checks.ts` |
| What is passed from one step to the next, how notes are composed, the summary | `src/lib/ai/agents/notes.ts` |
| The Pi core: the prompts and tool declarations, the offline faux core, the Anthropic core, the fallback | `src/lib/ai/agents/core.ts` |
| What each agent does with the school's data | `src/lib/services/ai/agents/adapters.ts` |
| The run on the Pi loop: start, advance, finish, decide, read, discard | `src/lib/services/ai/agents/index.ts` |
| The three tables | `src/lib/services/ai/agents/store.ts`, `src/lib/db/schema.ts` |
| The routes | `src/app/api/agents/…` |
| The pages | `src/app/(app)/ai-agents/`, `src/components/ai/agents/AgentStudio.tsx` |
| The words, in three languages | `src/lib/i18n/features/agents.ts` |
| The Pi packages (exact versions, kept external to the Next bundle) | `package.json`, `next.config.ts` |

`@earendil-works/pi-agent-core` 1.11.0 and `@earendil-works/pi-ai` 1.11.0 (MIT; Node 22.19 or later; this app needs
Node 24). `pi-ai` carries the provider SDKs it supports, and `serverExternalPackages` keeps both packages as they are
in the standalone server instead of bundling them into a route.

## 8. Tests

- `src/tests/unit/agents-registry.test.ts`: ten agents for the right roles, every tool in the registry (the class
  update has its own three-language view instead of a studio description), a step builds only on earlier steps, every
  word in three languages, and the offline answers pass the checks.
- `src/tests/unit/agents-core.test.ts`: the notes a step is given, the checks and their words to the model, the
  system prompt and brief, the tool declarations, the offline core answering through Pi's faux provider, the live
  core's configuration (model, base URL, `CLAUDE_MODEL`) and its fallback to the offline core when the live stream
  fails, throws or stalls past its deadline; a successful stream is replayed unchanged.
- `src/tests/integration/ai-agents.test.ts`: who may start each agent, a run step by step on the Pi loop with the
  offline model, the tools each agent offers, the audit rows, that no student's full name is sent or stored (an
  assignment's title and questions included), the three proposals with approve, reject and a refused edit, that a
  run belongs to its person, the limits (three runs taking turns, a run left for more than 20 minutes, a run whose
  class or student is no longer the person's), retention, a step that is passed over, finishing a run whose answer
  was stored without a finish, and every agent run to the end.
- `src/tests/integration/ai-agents-model.test.ts`: with a scripted model on Pi's faux provider: tools called in the
  model's order, a tool not offered and a tool called twice, the model's note and the carried text, a correction and
  its budget, the tool budget with refused and unoffered calls, a failure left for the person, a draft, note and
  summary with names and contact details taken out, a model that stops before a required tool (the reminder and the
  gap), a model error and the offline fallback with its `fallback` audit row, the one-step lock, and the audit rows.
- `e2e/agents.spec.ts`: one run in each role in a browser, a run opened again from the list, a proposal decided, and
  that a student has no agents.

The model tests use Pi's faux provider in place of the configured model. The Anthropic path is built with `pi-ai`'s
provider and its configuration and fallback are covered, but it has not been exercised against a real endpoint from
the build machine: the credentials there point at a gateway that does not serve Claude.

## 9. What we are not claiming

- An agent's drafts are the same drafts the tools write, with the same limits: the Chinese content and the compliance
  drafts still need a Chinese-speaking teacher and a reviewer qualified in Chinese law.
- Nothing here is evidence that an agent saves time in a school. No such study has been run.
- A correction asks a model for arithmetic that adds up. It does not make a draft correct.

## 10. Known limits

- **A run waits for its page.** Steps advance one turn per request from the browser, and there is no background
  worker. A page closed mid-run leaves the run unfinished; when its person comes back to the agents page or opens the
  run, one left taking turns for more than 20 minutes is closed as stopped. A run waiting for a decision is not
  closed by time.
- **The offline model does not read notes.** With no model configured, each tool is drafted from the facts alone, the
  notes carry nothing one step to the next, and the model's "script" is the app's deterministic playbook: it does not
  choose an order from the goal the way a model does.
- **Only figures are corrected.** A draft that is weak, off-topic or wrong in a way no rule sees is shown as it is.
- **The consent form is for the whole school.** A form's audience cannot be changed after it is created, so a leader
  who needs a grade-scoped consent form creates it as a new form.
- **The support plan is for the teacher's own class.** The existing support-plan draft lets a teacher draft a plan
  for any student in the school; an agent's proposal does not. That question is still open for the draft.
- **Agents are not gated by the school system's areas.** Like the tools' endpoints, every agent is available to
  every school; a second school system will need that check.
- **One process.** The lock that stops two turns of one run at once, and the AI request limit, are kept in memory.
- **A model's tool choice is bounded to the run's tools, not planned up front.** There is no "here is the plan
  before it runs" view: the list shows the tools the run may call and which have been called. A model can still
  choose an order a teacher would not; the checks and the person's review are the guard.
- **What an agent says when something goes wrong** is in the language of the school's system, as the tools' own
  messages are.
- **A run is not removed when its person is deleted.** The platform does not delete people yet.
- **Pi is a large dependency.** `pi-ai` carries SDKs for providers this app does not use; only the Anthropic provider
  is registered.

## 11. Considered and left out

- **An agent for students.** The study partner's guardrails are the strictest in the product, and an agent that
  runs a loop would sit outside them.
- **An agent that grades.** Feedback on a class's work, one submission at a time, is the teachers' most frequent
  AI job. It is a different shape, many drafts for many students, and it touches the rule that a person writes every
  word a student receives. It is the first thing to add next, with its own design.
- **Scheduled runs.** "Draft the class update every Friday" needs a scheduler, a way to review a run nobody is
  watching, and a rule for drafts that wait.
- **A model that could call any of the 160 tools.** An agent's model chooses among the tools its definition and the
  rules allow for this run; opening all the features to it would need its own design.
- **Anything that acts without approval.**
