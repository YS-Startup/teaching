# Research: AI platforms for K-12 schools

**Date:** 19 December 2026
**Method:** Web research with the Exa MCP tools (`web_search_exa`). Six searches were run across
eight question areas. This document records what the sources say, then the design decisions each
finding drove. Every "Design decision" line is implemented somewhere in this repository; the last
column points to it.

A later round (20 December 2026) surveyed the tools on the market task by task, for each role and for Chinese
K-12. It is in [07-tools-landscape.md](./07-tools-landscape.md).

Searches run:

| # | Question | Query |
|---|---|---|
| 1 | What features do K-12 AI platforms offer each role, and what works? | `AI platform for K-12 schools features for students teachers parents administrators 2026 best practices` |
| 2 | What privacy and safety rules apply? | `K-12 AI student data privacy COPPA FERPA guardrails age-appropriate AI school vendor requirements 2025 2026` |
| 3 | What do teacher AI tools actually do? | `AI tools for K-12 teachers lesson planning grading feedback differentiation MagicSchool Brisk Khanmigo SchoolAI features` |
| 4 | What does good family engagement look like? | `parent engagement platform K-12 school family communication portal mobile first multilingual translation best practices` |
| 5 | What do school leaders need? | `school leader dashboard AI analytics MTSS early warning chronic absenteeism K-12 principal data dashboard best practices 2026` |
| 6 | How should a student-facing tutor behave? | `student-facing AI tutor design K-12 Socratic guardrails productive struggle safety escalation teacher visibility AI literacy students` |
| 7 | What are the accessibility and responsive requirements? | `accessible responsive web design K-12 school portal WCAG 2.2 mobile-first low bandwidth Chromebooks families accessibility requirements` |
| 8 | How do teachers review AI output? | `teacher human-in-the-loop AI grading feedback rubric bias teacher AI literacy framework TeachAI 2026 guidance` |
| 9 | What should students learn about AI? | `AI literacy framework K-12 students AI4K12 five big ideas ISTE AI literacy competencies 2026 state requirements` |
| 10 | How do platforms connect to school systems? | `OneRoster 1.2 LTI 1.3 Ed-Fi data model K-12 SIS LMS integration rostering SSO Clever ClassLink standards` |

---

## 1. What the evidence says about AI in K-12

**The evidence is growing but mixed, and it favours "support" over "substitute".**

- Stanford SCALE's November 2026 review of 52 causal studies finds AI is more promising when
  students use it for *learning support* than for *producing work*; offloading academic tasks can
  reduce learning. AI tools often improve students' perceived experience and confidence without
  improving outcomes. For educators, AI saves planning time, increases the quantity and quality of
  feedback, and helps teachers encourage assignment completion, but effects depend on how the tool
  is designed and used.
  ([SCALE, The Evidence Base on AI in K-12, Nov 2026](https://scale.stanford.edu/sites/default/files/The%20Evidence%20Base%20on%20AI%20in%20K-12%20November%202026%20Review.pdf))
- One study in the review found students were more likely to start and complete assignments when
  teachers received AI summaries of assignment reports (overview, completion rate, learning gaps,
  students needing support, recommended concepts to review). Class scores did not improve. (Same source.)
- Bellwether's interviews with ed-tech developers find near-universal agreement that tools should
  preserve *productive struggle*, that teachers are "essential partners, not inefficiencies to
  automate away", and that developers should measure behaviour change rather than logins.
  ([Bellwether, Built for Learning, Jan 2026](https://bellwether.org/wp-content/uploads/2025/12/BuiltForLearning_Bellwether_January2026.pdf))
- A 12-district Washington State study (2,891 teachers, 412,304 messages by Dec 2025) found lesson
  planning dominated usage (60-99% in every district), and that teachers serving more English
  learners or special-education students used differentiation and student-profile features more.
  The association with reading gains was small (0.025 SD) and preliminary.
  ([Colleague AI mid-year report](https://www.colleague.ai/wp-content/uploads/2026/04/midyear_report.pdf))

**Design decisions**

| Decision | Evidence | Where |
|---|---|---|
| The student tutor coaches and hints; it does not do the work. Offloading attempts are counted and shown to the teacher. | SCALE; Bellwether; DfE standards (§3) | `src/lib/ai/safety.ts`, `src/lib/ai/scaffold.ts` |
| Teacher tools produce *drafts*; nothing reaches students or families without educator approval. | SCALE; TeachAI; CPS playbook (§4) | `src/lib/ai/tools.ts`, teacher review queue |
| We measure behaviour (attempts, hint level reached, offloading, completion), not just logins. | Bellwether | Tutor session metrics, leader dashboard |

## 2. What each role needs

### Students

- Socratic tutoring with hints rather than answers (Khanmigo), inside teacher-configured spaces with
  live teacher visibility (SchoolAI "Spaces" and "Mission Control").
  ([OpenAI: SchoolAI](https://openai.com/index/schoolai/), [comparison of seven classroom tools](https://goodlisticle.com/blog/ai-software-for-classroom-use))
- Microsoft's "Learning by Design" whitepaper describes *productive struggle* as a design
  principle: when a learner pushes for a finished answer, the agent redirects to what the learner
  can do, leads with questions, and gives process-oriented feedback.
- A 2026 classroom study found teacher-authored "no direct answers" constraints cut the tutor's
  answer-giving rate from 16.2% to 7.7%. Teachers wanted lightweight monitoring signals (status,
  last activity, message count) and a one-click conversation summary, plus a "join" moment when a
  student asks for help.
  ([Teacher-Authored Prompts for Configuring Student-AI Dialogue](https://arxiv.org/html/2604.16738v1))

**Design decisions**

| Decision | Evidence | Where |
|---|---|---|
| Teachers author each Space's topic, instructions, guardrails and time limit. | arXiv study | `tutor_spaces` table, `/teacher/tutor` |
| A three-step hint ladder: ask for an attempt, then a hint, then a worked step only after a genuine attempt. | DfE; Microsoft; Bellwether | `src/lib/ai/scaffold.ts` |
| Monitor shows status, last activity, message count, offloading attempts and help requests. | arXiv study | `/teacher/tutor` |
| Students can ask for a human ("Ask my teacher") at any time. | arXiv study; DfE | Tutor UI, `help_requested` flag |

### Teachers

- The market splits into teacher-facing tools that generate materials for review (MagicSchool,
  Brisk, Eduaide, Diffit) and student-facing tools that run inside teacher-set boundaries
  (Khanmigo, SchoolAI, Curipod). Teacher-facing tools need output checking; student-facing tools
  need policy, a data privacy agreement and conversation monitoring.
  ([comparison](https://goodlisticle.com/blog/ai-software-for-classroom-use))
- MagicSchool: 80+ teacher tools, "Student Rooms" where teachers choose which tools students see,
  and a stated position that AI supports thinking rather than doing it for students.
  ([MagicSchool](https://www.magicschool.ai/magicschool))
- Brisk: feedback stays hidden from students until the teacher approves it; differentiation into
  three reading levels and 50+ languages; "Inspect Writing" shows the writing process rather than
  only the product. ([Brisk](https://www.briskteaching.com/solutions/teachers))
- Chicago Public Schools' playbook: treat every output as a rough draft; the teacher is a "critical
  editor"; watch for deficit-based language and historical bias in rubrics and feedback.
  ([CPS Instructional GenAI Playbook](https://www.cps.edu/globalassets/cps-pages/initiatives/ai-guidebook/instructional-genai-playbook.pdf))
- TeachAI sample guidance: AI must not supplant educators; humans review all AI-generated content.
  ([TeachAI](https://www.teachai.org/teachai-sample-guidance-ai-guidance-for-schools-toolkit))
- TeacherMatic's SAFE framework: AI drafts roughly 80% of feedback, the educator reviews and
  decides the rest; the educator's judgement is final; AI-assisted and human-added comments are
  visually distinguished; platform-level logging for administrators.
  ([SAFE framework](https://teachermatic.com/wp-content/uploads/2026/05/SAFE_Framework_V1.pdf))
- A Manitoba report-card assistant (CLARA) required teacher review, edit and approval of every
  comment, with a rationale in plain language; teachers mostly used it to refine their own writing.
  ([LRSD case study](https://c21canada.org/wp-content/uploads/2026/05/MB-LRSD-PDF-AIUseCase-2026.pdf))

**Design decisions**

| Decision | Evidence | Where |
|---|---|---|
| AI feedback is a draft with status `draft` → `approved`; students only see approved feedback. | Brisk; SAFE; CLARA | `submissions.feedback_status`, `/teacher/grading` |
| Drafts are labelled "AI draft", and the teacher's edited text is what is stored as feedback. | SAFE | Grading UI, audit log |
| Lesson plans, quizzes and rubrics are generated as editable drafts. | MagicSchool; Eduaide | `/teacher/planner` |
| Feedback is rubric-aligned, strengths first, then next steps. | British Council checklist; Brisk "Glow & Grow" | `src/lib/ai/tools.ts` |

### Parents and families

- Families want communication triggered by what is happening to their child, not only broadcasts.
  ([Edves](https://www.edves.com/solutions/parent-engagement/))
- Phones are the most common device; two-way text should be the default; translation should be
  K-12 contextualised with human support; tools should explain educational terms for families with
  limited literacy or unfamiliarity with the school system.
  ([TalkingPoints guide](https://talkingpts.org/wp-content/uploads/2025/08/TalkingPoints-_A_Guide_to_Universal_Family_Engagement.pdf))
- ParentSquare: 190+ language translation, delivery by text, email or app, AI-assisted message
  clarity, and accessibility built in (alt text, contrast, assistive technology).
  ([ParentSquare](https://www.parentsquare.com/solutions/reach-every-family/))
- Bloomz organises everything around the student, supports multi-student households under one
  login, and surfaces pending actions (unsigned forms, un-RSVPed events).
  ([Bloomz](https://www.bloomz.com/product-family-engagement))
- An IES-described study found a text-messaging family outreach programme reduced expected chronic
  absence from 20.5%; the guide warns that automatic translation can contain errors.
  ([IES](https://ies.ed.gov/ies/2025/01/how-text-message-parents-reduce-chronic-absence-using-evidence-based-approach))
- The PTA's guide recommends two-way messaging, customisable notification frequency, translation,
  mobile-responsive access and friction reducers (no download required).
  ([PTA](https://www.pta.org/docs/default-source/files/cfe/2021/collaboration-guide_essential-tech-family-school-communication.pdf))

**Design decisions**

| Decision | Evidence | Where |
|---|---|---|
| Family view is organised per child; one login for several children. | Bloomz | `/parent`, `/parent/child/[id]` |
| Every message can be translated for the family's language; the original is kept. | TalkingPoints; ParentSquare | `messages.body_translated`, `/parent/messages` |
| "Explain this" turns school language into plain language in the family's language. | TalkingPoints (Ed101) | `/parent`, `src/lib/ai/tools.ts` |
| Automatic translation is labelled as machine translation and is editable by staff. | IES caveat | Message UI |
| No app download; mobile-first web; thumb-sized targets. | PTA; TalkingPoints | Design system |

### School leaders

- Principals need three things from a dashboard: real-time data without IT help, role-based
  permissions, and SIS integration. The first dashboard to build is an early warning system using
  chronic absenteeism (more than 10% of days missed), grade velocity over 2-4 weeks, behaviour
  clustering and course-failure risk from completion rates.
  ([Pulse](https://www.pulseconnect.us/blog/resources-data-dashboards-for-principals/))
- Otus describes an MTSS "momentum" dashboard (who is not growing despite intervention, who is ready
  for less support), an attendance-and-achievement dashboard, and a student growth dashboard.
  ([Otus](https://otus.com/resources/blog/5-custom-dashboards-school-leaders-can-create-using-ai))
- Doowii's framing: the goal is not to let AI decide what a number means or what should happen to a
  student, but to help authorised teams investigate a question, inspect the data and methodology,
  and apply professional judgement.
  ([Doowii](https://www.doowii.io/k-12/ai-data-analytics))
- School Improvement Lab: "Use AI to flag students, but let educators lead"; pilot one area first.
  ([MTSS and AI](https://schoolimprovementlab.com/how-schools-use-ai-part-5-ai-for-mtss/))
- Panorama's buyer's guide asks whether administrators can track AI engagement, filter by role,
  school or grade, export data, and audit AI-generated content.
  ([Panorama AI Buyer's Guide](https://go.panoramaed.com/hubfs/AI%20Buyers%20Guide.pdf))
- A county office's implementation guide defines an AI steering team, a decision flow (intake,
  pre-screen, pilot, review, scale), readiness rubrics, and sample dashboard metrics for access,
  engagement, learning outcomes and staff adoption.
  ([Riverside County Office of Education](https://www.rcoe.us/media/dxwdzc31/aidistrictguidebooklet.pdf))

**Design decisions**

| Decision | Evidence | Where |
|---|---|---|
| Early warning uses transparent rules (attendance, completion, grade trend, behaviour) and shows every contributing factor. No black-box score. | Doowii; Pulse | `src/lib/domain/early-warning.ts` |
| The system suggests a tier; only an educator can create an intervention. | School Improvement Lab | `/leader/early-warning` |
| Every chart has a table view; numbers can be filtered and exported. | Panorama | Chart components |
| An AI usage and audit view shows adoption by role and feature. | Panorama; RCOE | `/leader`, `/leader/governance` |

## 3. Safety, privacy and compliance

- The UK Department for Education's generative AI product safety standards are the most specific
  public requirements for learner-facing AI. They expect products to:
  - prevent access to harmful content throughout a conversation, across languages, misspellings
    and devices, and adjust filtering by age and need;
  - alert local supervisors to harmful content and to disclosures that indicate a safeguarding
    issue, and signpost the user to support;
  - not give final answers or full worked examples by default, but use progressive disclosure,
    prompt learners for input first, and show a full solution only after a genuine attempt;
  - track when learners offload thinking to the system;
  - avoid anthropomorphising the product (no "I think", no implied feelings or personhood), never
    undermine real-world support networks, never promise secrecy, and not elicit personal or
    emotional disclosures;
  - include default time limits, break prompts and hard limits that a learner cannot bypass;
  - detect distress (self-harm, isolation phrases such as "no one will help", night-time use) and
    respond with tiered actions: signposting, then a safeguarding flag to the school's lead;
  - keep contact details for the institution's safeguarding lead and allow easy updates.
  ([DfE generative AI product safety standards](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards))
- An implementation guide for those standards describes the escalation path: tutor responds safely
  and points to a trusted adult; the service alerts the designated safeguarding lead with a pupil
  reference, category, severity, time and the shortest necessary excerpt; the school, not the
  supplier, decides what the concern means.
  ([EdTechLab](https://edtechlab.co.uk/building-ai-tutors-to-the-dfe-generative-ai-safety-standards.html))
- FERPA gives parents and eligible students the right to inspect and amend education records and
  restricts disclosure; COPPA requires verifiable parental consent for children under 13 and data
  minimisation, and lets schools consent on parents' behalf only for an educational purpose with no
  commercial use. The Family Policy Forum's guide tells providers to collect no more than necessary
  and to treat student work as an education record.
  ([FPF EdTech Guide to Student Privacy](https://fpf.org/wp-content/uploads/2026/05/2025-EdTech-Guide-1.pdf))
- Maryland's framework (Feb 2026) requires data minimisation, no personally identifiable
  information in generative tools unless approved, documented human oversight of any AI-supported
  decision affecting students, transparency with families about what tools are used and what data
  is collected, and vendor limits on data use, retention and model training.
  ([Maryland AI guidance](https://msde.prod.maryland.gov/media/17950))
- California: student input to AI tools is part of the education record and can be inspected and
  corrected by parents; PII should only enter closed systems; companion-chatbot law (SB 243)
  requires crisis protocols, disclosure that the user is talking to AI, and content filtering.
  ([California Department of Education](https://www.cde.ca.gov/ci/pl/documents/aiguidance.pdf))
- Idaho's framework: ask vendors how data is used, whether it trains models, retention and
  deletion; require a data privacy agreement.
  ([Idaho framework](https://www.sde.idaho.gov/wp-content/uploads/2026/08/Generative-Artificial-Intelligence-in-Education-Framework.pdf))
- Oklahoma's guidance calls for review protocols, override mechanisms and audit trails for
  AI-generated content. ([Oklahoma guidance](https://oklahoma.gov/content/dam/ok/en/osde/ai-and-digital-learning/Guidance%20and%20Considerations%20for%20Using%20Artificial%20Intelligence%20in%20Oklahoma%20K-12%20Schools%202.0.pdf))

**Design decisions**

| Decision | Evidence | Where |
|---|---|---|
| A deterministic safety classifier runs on every student message *before* any model call. High-severity distress never reaches the model; it returns a supportive, non-secret-keeping message and raises an alert. | DfE; SB 243 | `src/lib/ai/safety.ts`, `src/lib/ai/tutor.ts` |
| Safety alerts go to the school's safeguarding lead with category, severity, time and a short excerpt; the school decides. | EdTechLab | `safety_alerts`, `/leader/safety` |
| The tutor uses function-based phrasing ("This tool can…"), never claims feelings, and reminds students it is software. | DfE | `src/lib/ai/guardrails.ts` |
| Session time limits: a soft nudge, then a hard stop the student cannot bypass; teachers can override with a recorded reason. | DfE | `src/lib/ai/session.ts` |
| PII is detected and redacted before storage or model calls; students are told not to share personal details. | Maryland; COPPA | `src/lib/ai/safety.ts` |
| Parent consent gates the AI tutor for under-13 students; parents can see what AI does and revoke consent. | COPPA; California | `consents`, `/parent/ai-info` |
| Every AI action is written to an audit log (who, feature, provider, status, flags). | Oklahoma; Maryland | `ai_audit_log`, `/leader/governance` |
| Data retention is a policy setting; the seeded default is 365 days for tutor transcripts. | Idaho; Maryland | `/leader/governance` |

## 4. Accessibility and responsive design

- WCAG 2.2 is the current W3C recommendation. Relevant criteria: reflow at 320 CSS pixels wide
  without two-dimensional scrolling (1.4.10), text resizable to 200% (1.4.4), visible focus (2.4.7),
  focus not obscured (2.4.11), target size minimum 24×24 CSS pixels (2.5.8), language of parts
  (3.1.2). A responsive page must conform at every viewport size it presents.
  ([WCAG 2.2](https://www.w3.org/TR/WCAG22/))
- The US ADA Title II rule requires public school district web content and mobile apps to meet
  WCAG 2.1 Level AA, with deadlines of 24 April 2026 (populations of 50,000 or more) and 24 April
  2027 (under 50,000). It covers portals, LMS, forms and third-party content the district uses.
  ([Federal Register](https://www.federalregister.gov/documents/2024/04/24/2024-07758/nondiscrimination-on-the-basis-of-disability-accessibility-of-web-information-and-services-of-state),
  [LACOE guidance](https://www.lacoe.edu/content/dam/lacoeedu/documents/newsroom/accessibility/LACOE_Accessibility-Guidance-Document_2026-27.pdf))
- District guidance lists the practical checks: logical heading structure, descriptive links, alt
  text, contrast, not relying on colour alone, properly labelled form fields with visible labels,
  keyboard operation, visible focus, and usable mobile and enlarged-text layouts.
  ([LACOE](https://www.lacoe.edu/content/dam/lacoeedu/documents/newsroom/accessibility/LACOE_Accessibility-Guidance-Document_2026-27.pdf),
  [South Carolina Department of Education](https://ed.sc.gov/edtech/district-websites/federal-a11y/summary/))
- School sites are used heavily on phones by parents checking one fact between tasks. The advice:
  one responsive site, thumb-sized tap targets, fast on a bad connection, tap-to-call, search,
  and survival at 200% zoom. Avoid carousels, auto-playing media, and a separate mobile site.
  ([school website checklist](https://www.appypie.com/blog/school-website-checklist))

**Design decisions**

| Decision | Evidence | Where |
|---|---|---|
| Mobile-first, one responsive site, tested from 320px wide to desktop. | WCAG 1.4.10; checklist | Layout, Playwright responsive tests |
| Minimum 24×24px targets (44px for primary navigation), visible focus ring, skip link, labelled forms. | WCAG 2.2; LACOE | Design system, axe tests |
| Pages render on the server with little client JavaScript so they load on slow connections. | Checklist | Next.js Server Components |
| Status is never shown by colour alone: every state has an icon and a text label. | WCAG; LACOE | Status components |
| Tables become stacked lists on small screens. | WCAG 1.4.10 | Data list component |
| UI language can be switched; translated passages carry a `lang` attribute. | WCAG 3.1.2 | `src/lib/i18n` |

## 5. AI literacy

- AI4K12 organises national guidelines around five big ideas (perception; representation and
  reasoning; learning; natural interaction; societal impact) with progressions for K-2, 3-5, 6-8
  and 9-12. ([AI4K12](https://ai4k12.org/gradeband-progression-charts/))
- Louisiana's competencies for grades 3-5 expect students to use AI as a supporting tool rather
  than a final answer, check outputs against known facts, understand that AI has no thoughts or
  feelings, and identify what personal information should not be shared. Grades 6-8 add evaluating
  outputs for accuracy and bias.
  ([Louisiana AI competencies](https://doe.louisiana.gov/docs/default-source/academics/louisiana-artificial-intelligence-(ai)-competencies-for-k-12-education.pdf))
- EducAIte gives students feedback on how they asked, and flags when a student shares something
  they should not (PII, social-emotional concerns).
  ([EducAIte](https://www.educaitelearning.com/))

**Design decisions**

| Decision | Evidence | Where |
|---|---|---|
| Short AI literacy lessons in the student app: what AI is, when not to use it, checking answers, privacy, bias. | AI4K12; Louisiana | `/student/ai-literacy` |
| The tutor gives in-context coaching on prompts and warns when personal information is typed. | EducAIte | Tutor UI |

## 6. Interoperability (future integration)

- OneRoster 1.2 is the rostering standard between a student information system and platforms:
  organisations, courses, classes, users, enrollments and demographics, with `sourcedId` as the
  interoperability key and support for users with multiple roles.
  ([OneRoster v1.2 guide](https://standards.1edtech.org/oneroster/guides/standards/v1p2/impl))
- LTI Advantage (LTI 1.3) provides secure launch from an LMS, names and roles, deep linking and
  assignment and gradebook services; teachers can override imported scores.
  ([1EdTech](https://www.imsglobal.org/about/k12/oneroster-and-lti-advantage))
- The Ed-Fi Alliance serves a OneRoster v1.2 API from an Ed-Fi data store.
  ([Ed-Fi OneRoster](https://docs.ed-fi.org/reference/oneroster/))

**Design decision:** the data model follows OneRoster's shape (school, course, class, user,
enrollment, with a stable external `sourcedId` column on the main entities) so a roster import can
be added without a migration. Integration itself is on the roadmap, not in this release.

---

## Verification pass (19 December 2026)

After the first build, four further Exa searches re-checked the findings above against current sources.
The expectations the design relies on still hold. The pass also surfaced points the first round missed.

| Area | Re-checked against | Result |
|---|---|---|
| Student-facing AI | [DfE product safety standards](https://www.gov.uk/government/publications/generative-ai-product-safety-standards/generative-ai-product-safety-standards), published 19 January 2026 | Unchanged: progressive disclosure, attempt first, full solution only after a genuine attempt, offloading tracked, hard time limits a teacher can override with a recorded reason, distress detection with a tiered response, safeguarding lead contact, no model training on personal data. New: a privacy notice for learners at regular intervals in age-appropriate language, and a data protection impact assessment. |
| Teacher review of AI | [DC OSSE model policy](https://osse.dc.gov/sites/default/files/dc/sites/osse/page_content/attachments/LEA%20AI%20Model%20Policy%20Booklet%20Sept%202026.pdf) (Sept 2026); [Oklahoma guidance v3](https://oklahoma.gov/content/dam/ok/en/osde/ai-and-digital-learning/Guidance%20for%20Using%20AI%20in%20Oklahoma%20Schools%20v.3.pdf); [Maryland guidance](https://msde.prod.maryland.gov/media/25025); [Utah rule R277-334-6](https://adminrules.utah.gov/Rule/3087/55/8148/undefined) | Confirmed: educators review and refine; no independent AI grading; no student identifiers or demographics in prompts; students may ask a human for further feedback. New: Utah requires an inventory of approved tools and written parent notification of intended use; Oklahoma bars AI as the primary basis for grading, discipline, promotion or placement; DC requires AI literacy training before staff use. |
| Family engagement | [TalkingPoints guide](https://talkingpts.org/wp-content/uploads/2025/08/TalkingPoints-_A_Guide_to_Universal_Family_Engagement.pdf); [TalkingPoints FAQ](https://talkingpts.org/faq/); [2025 attendance and behaviour study](https://talkingpts.org/wp-content/uploads/2026/01/TalkingPoints-Attendance-Behavior-Improvement-Study-2025.pdf) | Confirmed: phone-first, two-way, K-12 contextualised translation with human review, tools that explain school terms. New: no more than three general messages a week, 150 words or fewer, a grade 5 reading level; generic machine translation stumbles on education jargon. The 2025 study is correlational: more positive messages went with slightly better attendance (r = .09) and fewer suspensions (r = -.03), and academic effects were limited. |
| School leaders | [Illinois ISBE guidance](https://www.isbe.net/Documents/AIGuidance.pdf); [Wisconsin DPI guidance](https://dpi.wi.gov/imt/ai-guidance/academic-support-faculty/specialized-applications); [Panorama](https://go.panoramaed.com/hubfs/Improving%20Student%20Attendance%20with%20Data%20Analytics%20(1).pdf); [Doowii](https://www.doowii.io/k-12/ai-data-analytics) | Confirmed: AI flags, educators decide; a flag must show its data sources; review for bias. New: districts should record when staff override a flag and monitor disparate impact; a school at 95% average attendance can still have one student in four chronically absent. |

One further item to watch: California's AB 1159 (2026) rewrites the state's pupil online privacy law. Its
detail was not read for this project.

### What changed after the verification pass

- The teacher's override of the hard time limit, with a recorded reason, is now implemented
  (`POST /api/tutor/sessions/[id]/extend`).
- The message-clarity tool now says when a draft is over 150 words.
- The gaps the pass exposed are listed in [06-ai-safety-and-privacy.md](./06-ai-safety-and-privacy.md) §10:
  no periodic learner privacy notice, no detection of night-time use or reluctance to end a session, and
  no way for a student to ask for a second human review of feedback. Two gaps named then are now built:
  the approved-tool inventory and the record of staff decisions about early-warning flags
  ([02-prd.md](./02-prd.md), L7 and L8).

## What we are not claiming

- The research above describes what other products and policies say. It is not evidence that this
  platform improves learning. No efficacy study has been run on BrightPath.
- The seeded school, students and messages are fictional demo data.
- Compliance statements describe design intent (data minimisation, consent, audit, retention).
  A real deployment needs a signed data privacy agreement, a district AI policy and legal review.
