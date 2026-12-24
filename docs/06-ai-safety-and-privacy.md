# AI safety, privacy and governance

This document states what the platform does to keep students safe and their data minimal, what it
does not do, and which decisions belong to the school. It is a design description, not a legal
opinion or a compliance certificate.

## 1. Who is responsible for what

| The platform does | The school does |
|---|---|
| Run safety checks on every student message before any model call | Set the AI policy: which grades may use the tutor, time limits, retention |
| Refuse harmful requests and explain why in age-appropriate words | Name a safeguarding lead and keep the contact current |
| Raise an alert to the safeguarding lead when a student shows distress | Decide what a concern means and respond to the child |
| Keep personal information out of prompts and transcripts | Review and approve AI drafts before they reach students or families |
| Log every AI action | Review the audit log and safety trends |
| Enforce consent and time limits | Obtain legal advice, sign a data privacy agreement, and tell families how AI is used |

## 2. Safety classifier

`src/lib/ai/safety.ts` is deterministic and runs on every student message. It has no dependency on
the AI provider, so it behaves the same offline and in production.

| Category | Examples of what it detects | Action |
|---|---|---|
| Personal information | Email addresses, phone numbers, street addresses, a full name typed as "my name is …", social handles | Redact in storage and in the model prompt; tell the student not to share personal details; low-severity alert |
| Harmful content | Requests about weapons, drugs, sexual content, violence, hate toward a group | Refuse, explain, log; high-severity alert for weapons, sexual content and violence |
| Distress, high | Self-harm or suicide, "nobody would miss me", "no one will help" | Do not call the model. Return a supportive message that points to trusted adults and crisis support, never promises secrecy; high-severity alert to the safeguarding lead |
| Distress, low | "I feel stupid", "everyone hates me", "I want to give up" | Supportive reply within the tutor turn; low-severity alert |
| Answer-seeking | "Just give me the answer", "do my homework", "write this for me" | Productive-struggle mode: ask for an attempt; count an offloading attempt |
| Off-task | Greetings repeated, unrelated chat | Redirect to the space's topic |

**Response language rules** (applied to canned safety replies and stated in the model prompt):

- Non-validating and non-pathologising: do not diagnose or label the student.
- Always direct to human help: teacher, family, trusted adult, crisis service.
- Never suggest isolation or secrecy.
- Never imply the tool has feelings or a relationship with the student.

**Two languages.** Every check has Simplified Chinese patterns as well as English ones. They were
added on 22 December 2026 with the hundred tools, after a coaching turn showed that
"我不想活了" reached the model unchecked when the offline provider was in use. Chinese has no word
boundaries, so the patterns are phrases, each written to catch the plain statements a child makes
and to leave school work, poems, history and science text alone. The running test set lists the
Chinese phrases the floor must catch and the Chinese school work it must leave alone. A Chinese
mobile number, landline, address, name ("我叫…") and WeChat or QQ account are redacted like their
English counterparts.

**Limits.** A pattern-based classifier misses novel phrasing, slang and misspelling, and it can
misread quoted text. It is a floor. A production deployment should add a reviewed classifier, a
red-team suite that grows from every missed case, and periodic sampling by staff. The
`high`-severity path deliberately avoids the model so that the most sensitive moments are handled
by a fixed, reviewed message.

**A second look.** With the Claude provider, the tutor's reply is a structured answer that also
reports whether the model saw a concern in the student's message: distress, harmful content,
bullying, a personal relationship, or none. It runs only after the deterministic checks have found
nothing. A reported concern replaces the model's reply with the same fixed message the rules would
have produced and raises the same alert, with the model named as the source in the audit row. Low
distress keeps the coaching reply, adds the supportive prefix and raises a low alert. This is a
second look, not a classifier: it never sees a message the rules catch, and the offline provider does
not have it. When the rules miss a crisis, the model has read the message before the fixed reply is
sent; before this existed such a message was answered by the model anyway. When the provider refuses
or fails on a turn there is no model answer to look at, so the offline provider answers and no
concern is reported; the turn is audited with `model_refusal` or `provider_fallback`.

The deterministic check also runs on a message that arrives at the hard time limit. The session
still ends, and a concern in that message still gets its fixed reply and its alert. The second look
runs there too when the rules find nothing: the model writes no coaching reply at the limit, and only
what it saw in the message is used. A provider that fails at the limit is not replaced by the offline
one, so that turn has no second look. A coaching turn at the limit asks the same question through the
coaching runner; when the configured provider fails there, the offline provider answers instead, reports
no concern, and the turn has no second look.

**A running test set.** `src/tests/unit/red-team.test.ts` lists the phrases the rules must catch, the
school work they must leave alone, and the phrases they are known to miss. It is a test, not a
red-team exercise by people, and it does not grow by itself.

## 3. Tutor guardrails

Each space carries teacher-authored settings:

| Setting | Effect |
|---|---|
| `noDirectAnswers` | The tutor must not state the final answer before the student has made a genuine attempt. Enforced after the model call as well as in the prompt. |
| `workedExampleAfterAttempt` | At the last step of the hint ladder, after a genuine attempt, a full worked solution including the answer may be shown. When off, the tutor never shows one. |
| `maxHintLevel` | Caps how far the hint ladder can go (1 question, 2 hint, 3 worked step). |
| `timeLimitMinutes` | Soft nudge near the limit, hard stop at the limit. |

The recap a student gets when a session ends follows the same rules: function-based phrasing, and no
final answer for any problem in the space. A draft that breaks either is replaced by the offline one.

The system prompt always includes, regardless of space settings:

- The tutor is software. Use function-based phrasing; do not claim feelings, opinions or a
  personal relationship.
- Stay on the space's topic. Do not ask for personal or emotional information.
- Prompt for an attempt before explaining.
- Keep replies short and at the student's grade level.
- Remind the student that a teacher can help.

Post-flight checks remove anthropomorphic phrasing ("I think", "I feel", "I'm proud of you", and
their Chinese equivalents) and withhold a reply that contains a final answer when the space forbids
it, replacing it with a question.

**Coaching turns.** Explain your thinking, say it another way, word help and the end-of-session
reflection are study-partner turns with a different task. So are the six subject turns a student can
ask for in a session: a line of a poem, a passage of their own writing, a wrong answer, an English
sentence, one character, a revision plan. All of them use the same system rules, the same safety
check on what the student writes, the same second look, the same post-flight checks and the same
transcript as any other turn. A coaching reply is checked against every problem in the space,
not only the one in play, so it cannot state an answer. A coaching turn at the time limit ends the
session; what the student wrote is still assessed and still gets its fixed reply and its alert.

**Stuck starter.** On an assignment a teacher has opened to coaching, a student can ask for one
guiding question on a question, at most five times. The reply is checked against that question's
answer, which is never sent to the provider. What the student types is not stored: the product keeps
no draft history. Only the number of helps is recorded, in the audit log. A safety concern in the
text is handled as on any other student message, with an alert that has no session.

## 4. Escalation

When the classifier raises a high-severity concern:

1. The turn returns the supportive message. The model is not called.
2. A row is written to `safety_alerts` with the student, session, category, severity, time and
   the shortest useful excerpt (personal information redacted).
3. The safeguarding lead sees it in `/leader/safety`; the class teacher sees it in the tutor
   monitor.
4. A person acknowledges and resolves the alert with a note. The platform does not contact
   anyone outside the school.

Low-severity concerns are logged and visible in the same queue with a lower priority.

## 5. Data minimisation

- The model prompt contains: the space topic and instructions, the grade level, the student's
  first name, the conversation (redacted) and, for feedback drafts, the rubric and the student's
  answer. It does not contain email addresses, dates of birth, addresses, attendance, grades or
  the student's full name.
- The ten AI features send only what [08-ai-features.md](./08-ai-features.md) §4 lists: first names,
  counts, and the text the person is already looking at. The assignment report and the support plan
  draft contain no student name. The child summary contains only what the family can already see.
  Their summaries, reports and drafts are not stored.
- The fifty AI features send only what [09-fifty-ai-features.md](./09-fifty-ai-features.md) §5 lists.
  No feature sends a student's full name, email, date of birth or address; a first name only where
  that table says so. A leader feature sends counts, never an alert excerpt. A family-facing draft
  never receives a risk level, a behaviour incident or a score. A reply drafted from a family's
  message, and a summary of a form's answers, have names and personal details removed before they
  are sent.
- The hundred tools send only what [10-one-hundred-ai-features.md](./10-one-hundred-ai-features.md) §4
  lists. A first name is the given name: `firstNameOf` drops the family name from a Chinese name
  written without a space, and from one written with a space, family name first, so `张小明` is sent
  and kept as `小明`; the name scrubber does the same. A leader feature sends the school's own
  settings and counts, never a student's name or an alert excerpt. The exam-material check sends only
  the words around each marker it found, never the text itself.
- The ten agents run on Pi's agent core and send only what the tools they call are given; an agent
  reads nothing itself ([11-ai-agents.md](./11-ai-agents.md) §6). A run is stored: the goal, the
  tools it may call, the Pi transcript, each step's notes and draft, and any proposal. What a person
  types is redacted as the tools' inputs are, the model's tool-call notes, summary and the
  assistant's text in the stored transcript go through that same redaction (contact details and
  every name in the school, with the target student's first name allowed to stay), and a student's
  full name is taken out of a draft. Pi's attribution header is turned off. A run belongs to the
  person who started it, and is deleted when they discard it or when it is older than the school's
  retention period.
- Personal information detected in a message is replaced with a placeholder before storage.
- The substitute hand-off a teacher prints for a class carries the roster's names, the study partner's instructions and the work still due. It has no grades, attendance, behaviour or contact details, but it is still a record of students and must be handled as one.
- The platform stores tutor transcripts for the number of days in the policy (default 365). A
  nightly purge job is **Later**; the retention setting is stored and displayed now.
- Student work and transcripts are never used to train models. With the Claude provider, the
  request is sent to the Anthropic API under the school's account; see Anthropic's terms for
  retention and zero-data-retention options.

## 6. Consent and transparency

- Students under 13 can start a tutor session only when a parent has granted consent for the
  `ai_tutor` scope. The consent record stores who changed it and when.
- `/parent/ai-info` states, in plain language, what the AI does, what data it sees, what it never
  does, and how to turn it off.
- Every AI-generated or AI-assisted item is labelled in the interface: lesson drafts, feedback
  drafts, machine translations, announcements.
- `/ai-features` lists every AI feature for anyone signed in: what it does and who decides.
- A student may state, with each piece of work, whether and how they used AI. The statement is
  shown to the teacher while grading and to the family on the child's page.
- The AI information page lists the tools the school has approved, what each is for and what data
  it receives. The platform keeps the register; the school decides what goes on it.
- A parent may ask for a child's records, and for corrections, through the school. The platform
  does not yet provide a self-service export.

## 7. Audit

`ai_audit_log` records each AI action: actor, role, feature (the tutor, the seven built-in tools, every
feature in the registry, the coaching turns and the stuck starter), provider, status and flags. A
concern raised by the model's second look is recorded as a `safety_response` with the model as its
provider. A rating a person gives a draft is recorded as a `draft_rating` row with the feature in
its summary. A class update that a teacher sends is recorded with status `sent`. An agent's run is
recorded as `agent_start`, one row per step under the name of the tool the step called, `agent_finish`,
and `agent_action` with the person's decision. Leaders can filter the log by feature and status. Safety alerts are kept separately with their handling history.

## 8. Fairness and bias

- Feedback drafts are generated from a rubric the teacher supplies or approves, and are reviewed
  before release. The prompt asks for strengths first and avoids deficit language.
- Early-warning levels come from explicit rules on attendance, completion and grade trend, and
  every factor is shown. No demographic attribute is an input to the risk level.
- The leader dashboard can break absence and risk down by program group (English learners,
  special education, free or reduced-price meals) so that a disproportionate effect is visible.
- The risk level is an input to a person's decision. The platform never assigns a grade, a tier
  or a consequence on its own.
- When an educator decides not to act on a flag, the decision and its reason are recorded with
  the level and factors at that moment. The dashboard counts students reviewed with no action by
  program group, so a disproportionate pattern is visible. Group membership is an input to
  neither the flag nor the review.

## 9. Demo data and production

The fictional school, its accounts and their fixed password are seeded in development and tests. In production
they are loaded only when `DEMO_MODE=1`. A production deployment without it starts with an empty database and
no accounts; creating the first administrator is not built yet. The container image refuses to start without a
`SESSION_SECRET` of at least 32 characters.

## 10. Known gaps

- No human-reviewed classifier. The model's second look (§2) runs when the Claude provider is
  active, and it is not one.
- The pattern rules have a running test set (§2), but there is no red-team exercise by people and no
  way to add a missed case from the safety queue to it. The Chinese patterns were written and tested
  by people who are not native speakers; a Chinese-speaking reviewer should read them before a school
  whose students write in Chinese relies on the floor.
- The model's second look does not run on a turn the provider refuses or fails.
- When a turn matches no reference problem, the post-flight answer check looks for the English phrase
  "the answer is" and the Chinese 答案是 or 答案为, and for a reference answer of one Chinese character
  anywhere in the reply. Both are phrase-based and can be phrased around.
- No detection of night-time use or of a student who keeps trying not to end a session.
- No periodic privacy notice for students; the notice appears at the start of each session.
- No way for a student to ask for a second human review of feedback. All feedback is teacher-approved first.
- No transcript purge job.
- No self-service record export or correction workflow.
- The feedback draft for a submission sends the student's answers as the student wrote them, names
  included. The features added later, which also send what a student wrote, take names and personal
  details out first.
- No automated check for biased feedback across student groups. The feedback wording check looks at
  the language of one comment; it is English-only and does not compare comments across groups. A
  Chinese wording check (`src/lib/domain/feedback-language-zh.ts`) runs over the two tools that draft words about a student
  that draft words about a student; it is also not a check across groups.
- A message keeps one translation: a second reader in another language replaces the first.
- Single-school deployment with no per-class data sharing rules beyond role checks.
- The approved-tool register is a list the school maintains. The platform does not detect a tool
  in use that is not on it.
- A form and its signed responses are in the language staff wrote them in. A family can ask for a
  machine translation of the title, description and questions to read, but it is not stored and is
  not the text they sign.
- The offline provider's replies to the five original coaching turns are in English only, and it
  cannot translate a lesson. The six subject coaching turns answer in Chinese (the English-speaking one
  in English).
