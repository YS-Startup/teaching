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

**Limits.** A pattern-based classifier misses novel phrasing, slang and misspelling, and it can
misread quoted text. It is a floor. A production deployment should add a reviewed classifier, a
red-team suite that grows from every missed case, and periodic sampling by staff. The
`high`-severity path deliberately avoids the model so that the most sensitive moments are handled
by a fixed, reviewed message.

## 3. Tutor guardrails

Each space carries teacher-authored settings:

| Setting | Effect |
|---|---|
| `noDirectAnswers` | The tutor must not state the final answer before the student has made a genuine attempt. Enforced after the model call as well as in the prompt. |
| `workedExampleAfterAttempt` | At the last step of the hint ladder, after a genuine attempt, a full worked solution including the answer may be shown. When off, the tutor never shows one. |
| `maxHintLevel` | Caps how far the hint ladder can go (1 question, 2 hint, 3 worked step). |
| `timeLimitMinutes` | Soft nudge near the limit, hard stop at the limit. |

The system prompt always includes, regardless of space settings:

- The tutor is software. Use function-based phrasing; do not claim feelings, opinions or a
  personal relationship.
- Stay on the space's topic. Do not ask for personal or emotional information.
- Prompt for an attempt before explaining.
- Keep replies short and at the student's grade level.
- Remind the student that a teacher can help.

Post-flight checks remove anthropomorphic phrasing ("I think", "I feel", "I'm proud of you") and
withhold a reply that contains a final answer when the space forbids it, replacing it with a
question.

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
- A student may state, with each piece of work, whether and how they used AI. The statement is
  shown to the teacher while grading and to the family on the child's page.
- The AI information page lists the tools the school has approved, what each is for and what data
  it receives. The platform keeps the register; the school decides what goes on it.
- A parent may ask for a child's records, and for corrections, through the school. The platform
  does not yet provide a self-service export.

## 7. Audit

`ai_audit_log` records each AI action: actor, role, feature (tutor, lesson plan, quiz, feedback,
message, translation, explanation, announcement), provider, status and flags. Leaders can filter
the log by feature and status. Safety alerts are kept separately with their handling history.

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

- No human-reviewed classifier beyond the pattern rules.
- No detection of night-time use or of a student who keeps trying not to end a session.
- No periodic privacy notice for students; the notice appears at the start of each session.
- No way for a student to ask for a second human review of feedback. All feedback is teacher-approved first.
- No red-team suite as a running test set.
- No transcript purge job.
- No self-service record export or correction workflow.
- No automated check for biased feedback across student groups.
- Single-school deployment with no per-class data sharing rules beyond role checks.
- The approved-tool register is a list the school maintains. The platform does not detect a tool
  in use that is not on it.
- A form and its signed responses are shown in the language staff wrote them in. Families can
  ask for an explanation in their own language, but there is no translated form.
