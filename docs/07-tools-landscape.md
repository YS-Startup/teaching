# Tools landscape: automating tasks for students, teachers, parents and school leaders

**Date:** 20 December 2026
**Method:** Exa deep research. Five Exa Agent runs (students, teachers, parents, school leaders, Chinese K-12),
each given a task list and a structured output schema, each ran 60 searches and stopped at its iteration limit.
Four further `web_search_exa` searches looked for independent evidence on time saved, Chinese policy and
school workflow automation. The claims the recommendations rest on were then re-checked against primary
sources (see the "Checked" column in §2 and the policy table in §7).

This document is a map of what other products do, task by task. It does not change the product requirements;
§8 lists candidates for the roadmap.

## 1. How to read this document

**Evidence grade** after each tool:

| Grade | Meaning |
|---|---|
| **I** | Independent study (randomised, quasi-experimental or peer-reviewed) |
| **C** | Case study published by the vendor or a customer |
| **V** | Vendor claim only |
| **–** | No outcome evidence found |

Most tools are graded **V**. That is the main finding: the market is large, the measured evidence is small.
A blank or low grade is not a judgement that a product is bad; it means no outcome evidence was found.

Other limits:

- No product was trialled. Prices are what the vendor's page listed when the research ran; confirm before use.
- Compliance labels (FERPA, COPPA, SOC 2 and so on) are the vendor's own statements, not a legal review.
- Where a vendor page could not be read, the tool is left out rather than described from memory.
- The research runs' citation lists were not read in full; each tool links to its source pages.
- A fact-check pass on 20 December 2026 re-opened the source for every figure, price, date and policy
  statement, and a sample of the descriptive rows, and corrected what did not match.

---

## 2. What the independent evidence says about speed and quality

Eleven studies and surveys were found that measure time, quality or learning rather than describe features.
"Checked" means the source's own abstract or summary was read by the author on 20 December 2026, not the full
report. The other rows had their figures confirmed by the fact-check pass on the same day, which also did
not read the full reports.

| Study | Design | Time | Quality or learning | Checked |
|---|---|---|---|---|
| [EEF/NFER, ChatGPT for KS3 science lesson preparation](https://www.nfer.ac.uk/publications/chatgpt-in-lesson-preparation-a-teacher-choices-trial) (Dec 2024) | RCT, 68 schools, 259 teachers | Preparation 81.5 → 56.2 min a week (−31%) | No detectable difference in resource quality (30 resources reviewed) | ✓ |
| [EEF/NFER, Oak's Aila lesson assistant](https://www.nfer.ac.uk/publications/lesson-planning-using-ai-lesson-assistant-aila-a-teacher-choices-trial/) (Oct 2026) | RCT, 108 schools, 464 KS2 teachers | Preparation 3.3 → 2.5 h a week (−49 min) | Quality no worse; use fell over the trial and covered 7% of lessons | ✓ |
| [Appel, Fervers & Piepenburg 2026](https://doi.org/10.1016/j.caeo.2026.100427) | Preregistered RCT, 204 German adult-education teachers | Preparation time −34%; prior AI training adds −21% | Materials rated higher by blinded experts | ✓ |
| [Gallup 2025](https://static.waltonfamilyfoundation.org/df/fb/eba12807470a9402d7433cc47dba/teaching-for-tomorrow-unlocking-six-weeks-a-year-with-ai-report.pdf) (RAND panel, 2,232 US teachers) | Survey, self-report | Weekly AI users say 5.9 h a week; monthly users 2.9 h | Of those who use AI for grading, 57% say it improved | |
| [NPR/Ipsos 2026](https://www.ipsos.com/sites/default/files/ct/news/documents/2026-06/NPR-Ipsos%20Education%20AI%20Topline%202026.pdf) (545 US teachers; time and quality figures are among the 62% who use AI at work, N=339) | Survey, self-report | 34% save 1–2 h a week, 22% save 3 h or more, 14% save none | 72% say materials improved a little or a lot | |
| [Estonia AI Leap, spring 2026](https://tihupe.ee/wp-content/uploads/2026/08/AI-Leap-Teacher-Programme-Survey-Report-English.pdf) (723 teachers) | Survey, self-report | 1.8 h a week on average | – | |
| [World Bank, Lima](https://documents1.worldbank.org/curated/en/099309210012625906/pdf/IDU-c261aadb-6c32-48af-a07c-9cff5e86c716.pdf) | RCT, 390 schools, 1,269 teachers | No time saved on any of seven core tasks | Teachers wrote better prompts and were better at spotting weak output | ✓ |
| [Strömberg, Lei & Wu 2026, China](https://cepr.org/publications/dp21577) | Panel of 26,811 students over 30 months, difference-in-differences | Homework time 64 → 45 min (−30%) | Homework scores +18%, monthly exams −20% within six months, entrance exams −18% and −24% after two years; losses concentrated among the roughly 80% of users whose behaviour looked like outsourcing | ✓ |
| [ASSISTments](https://journals.sagepub.com/doi/10.1177/2332858416673968) | RCT, 2,850 grade-7 students, 43 schools | – | Positive mathematics effect (WWC reviewed) | |
| [Zearn Math](https://www.evidenceforessa.org/program/zearn-math/) | Three studies, 22,575 students | – | Average effect size +0.08 | |
| [TeachFX](https://doi.org/10.1016/j.compedu.2024.105183) | Preregistered RCT, 224 Utah maths and science teachers | – | Focusing questions +20%; other teaching practices unchanged (both groups already used TeachFX; the treatment added one feedback insight) | |

What follows from this table:

1. **Teacher time savings from AI are real but modest, and they are in preparation, not grading.** The two UK
   trials that reported minutes found 25 and 49 minutes a week; a German trial with adult-education teachers
   found a 34% reduction. Self-reported savings of roughly two to six hours a week (1.8 in Estonia) come
   from surveys and are not confirmed by any trial.
2. **Training changes how the time is saved, not whether work gets better.** In the German trial, training
   added a further 21% time reduction; in Lima, training produced no time saving at all but measurably better
   prompting and judgement. A tool that assumes an untrained teacher is the problem will disappoint.
3. **Answer-giving to students is the one place with a large measured harm.** The Chinese panel study is a
   working paper, not peer-reviewed, and its entrance-exam estimates are weaker than its monthly-exam
   estimates. But its pattern is consistent: students who adopted generative AI finished homework faster and
   scored higher on it, while their closed-book exam scores fell by about a fifth within six months. The
   losses were concentrated among the roughly 80% of users whose behaviour looked like outsourcing. The
   students who kept taking about as long as before lost little.
4. **The design question is being tested directly.** A [registered trial in rural Hunan](https://www.socialscienceregistry.org/trials/20058)
   assigns 80 third- and fourth-grade classes to direct-answer AI, guided-inquiry AI, parent checking or
   control. It has no results yet (the intervention runs in 2027). Its guided-inquiry arm asks two or three
   step-by-step questions before revealing a solution, which is the principle behind BrightPath's hint ladder.
5. **Workflow automation, not AI, is where the larger time savings are reported** (forms, routing, approvals,
   scheduling). The figures are vendor case studies (§5, §6), not trials.

---

## 3. Students

Thirteen tasks, with the tools that address each. The grade is for the tool, not the task.

| Task | Tools | What they automate | Grade |
|---|---|---|---|
| Track assignments, deadlines and study time | [myHomework](https://myhomeworkapp.com/) (free; $4.99 a year; age 13+); [MyStudyLife](https://mystudylife.com/) (free; MSL+ $39.99 a year; builds a timetable from a photo); [Google Classroom with Calendar and Tasks](https://edu.google.com/intl/en_US/workspace-for-education/products/classroom/) (free for schools) | One place for due dates, reminders and a calendar | V |
| Take notes in class and from readings | [OneNote Class Notebook](https://www.microsoft.com/en-us/education/products/onenote); [Google Keep](https://workspace.google.com/products/keep/); [Joplin](https://joplinapp.org/) (open source; offline OCR search) | Searchable typed, handwritten and photographed notes; teacher-distributed materials | V |
| Read and access texts | [Immersive Reader](https://learn.microsoft.com/en-us/azure/ai-services/immersive-reader/overview) (free in Microsoft products); [Bookshare](https://www.bookshare.org/) (free for qualifying US students); [Learning Ally](https://learningally.org/schools-districts/) ($135 a year per family); [Read&Write](https://website-us.texthelp.com/products/read-and-write-education/why-read-and-write/); [CommonLit](https://www.commonlit.org/); [ReadWorks](https://www.readworks.org/) (free) | Read-aloud with highlighting, adjustable text, braille-compatible books, levelled passages | V (ReadWorks lists several studies by outside institutions) |
| Study and memorise | [Anki](https://apps.ankiweb.net/) (open source); [RemNote](https://www.remnote.com/pricing); [Knowt](https://knowt.com/) | Spaced-repetition scheduling; notes turned into cards and practice tests | – to V |
| Mathematics | [ASSISTments](https://ies.ed.gov/ncee/wwc/Study/86375); [Desmos / Amplify Classroom](https://amplify.com/classroom/); [GeoGebra](https://www.geogebra.org/about) (free); [Zearn Math](https://about.zearn.org/research) (K–8); [XtraMath](https://xtramath.org/home/pricing/); [Khan Academy](https://www.khanacademy.org/) (free); [Symbolab](https://www.symbolab.com/) (13+, 16+ in the EEA and UK) | Hints and immediate feedback, visual models, adaptive practice, worked steps | ASSISTments and Zearn **I**; the rest V |
| Writing, editing and citation | [Google Docs Voice Typing](https://support.google.com/docs/answer/4492226?hl=en); [Grammarly](https://www.grammarly.com/); [Quill.org](https://www.quill.org/) (free); [NoRedInk](https://www.noredink.com/); [Zotero](https://www.zotero.org/) (open source); [LanguageTool](https://languagetool.org/) (open-source core) | Dictation, sentence-level feedback, targeted grammar practice, citations from source metadata | – to V |
| Learn a language | [Read Along by Google](https://readalong.google/); [Languagenut](https://www.languagenut.com/en-us/); [Google Translate](https://translate.google.com/about/) | Reading-aloud feedback, assigned vocabulary practice, translation for access | – to V |
| Learn to code | [Scratch](https://scratch.mit.edu/) (free, ages 8–16); [Code.org](https://code.org/) (free); [MakeCode for micro:bit](https://makecode.microbit.org/) (free, with simulator) | Syntax-free start, instant execution, hardware simulation | – to V |
| Science simulations and lab work | [PhET](https://phet.colorado.edu/) (free); [CODAP](https://codap.concord.org/) (free, open source); [SageModeler](https://sagemodeler.concord.org/) (free, open source); [Labster](https://www.labster.com/) | Variable manipulation without apparatus, linked data and graphs, systems models | – to V |
| Group projects and presentations | [Google Docs, Sheets and Slides](https://edu.google.com/intl/all_us/workspace-for-education/editions/education-fundamentals/); [Canva Education](https://www.canva.com/education/schools/) (free for schools); [Microsoft Teams for Education](https://support.microsoft.com/en-us/teams/education/true-teamwork-in-microsoft-teams); [Moodle](https://moodle.org/) (open source); [Trello](https://trello.com/en/education) | Co-editing without version email, templates, task boards, group submission | – to V |
| Accessibility and assistive technology | [NVDA](https://www.nvaccess.org/) (free, open source); [Apple VoiceOver, Spoken Content and Dictation](https://www.apple.com/accessibility/); [Google Drive scanning and OCR](https://support.google.com/drive/answer/176692?hl=en) | Screen reading, speech input, paper to searchable text | – to V |
| Exam preparation, college and career | [Bluebook](https://satsuite.collegeboard.org/practice/practice-tests/bluebook) (free official SAT practice); [BigFuture](https://bigfuture.collegeboard.org/) (free); [Common App](https://www.commonapp.org/); [Xello](https://xello.world/); [SchooLinks](https://www.schoolinks.com/) | Timed adaptive practice, exploration checklists, reusable application data | V |
| Understand and use AI responsibly | [Day of AI](https://dayofai.org/curriculum-resources) (free); [Experience AI](https://experience-ai.org/) (free); [Common Sense Education AI lessons](https://www.commonsense.org/education/); [Gemini for Education](https://edu.google.com/intl/all_us/workspace-for-education/editions/education-fundamentals/); [ChatGPT Study Mode](https://openai.com/index/chatgpt-study-mode/) | Ready-made lessons on verification, bias, privacy and disclosure; guided rather than answer-first AI | V |

Notes for students:

- **Start with what the school already has.** The free and open-source set covers most needs: Anki, Joplin,
  Zotero, Scratch, PhET, CODAP, SageModeler, NVDA, ReadWorks, Khan Academy. Adding another vendor account is
  a data-protection decision, not only a study decision.
- **Age limits are real.** myHomework requires 13 for an account; Symbolab requires 13, 16 or 18 by region;
  Trello's terms bar anyone under 16; Grammarly needs a school or family arrangement. A tool being suitable for a 15-year-old is not permission
  for a 10-year-old to hold an account.
- **No tool solves the hard parts.** Nothing reliably pulls every assignment from every source into one
  plan; no adapter changes reading level without risking meaning; no note-taking tool shows that a lesson
  was understood; no AI tutor is free of invented facts.

---

## 4. Teachers

| Task | Tools | What they automate | Grade |
|---|---|---|---|
| Lesson planning and standards alignment | [Planbook](https://www.planbook.com/) ($16–20 a teacher a year); [Common Planner](https://www.commonplanner.com/p/pricing/) (free; Pro $5.99 a month) | Copy, move and bump lessons; attach resources; search standards; plan review and standards reports for the school | V |
| Find and adapt curriculum content | [OpenStax K12](https://openstax.org/k12) (free); [CK-12](https://www.ck12.org/teacher/) (free); [ReadWorks](https://about.readworks.org/reading-passages.html) (free); [OER Commons Open Author](https://www.oercommons.org/authoring/open-author-overview/) (free) | Searchable open textbooks, remix and resequence, reading-level and audio variants, accessibility check | V (ReadWorks lists several outside studies) |
| Create worksheets, quizzes, tests and rubrics | [Formative](https://www.formative.com/plans) ($249 a teacher a year); [Wayground, formerly Quizizz](https://quizizz.com/home/quiz-maker) (free); [Kahoot!](https://kahoot.com/schools/plans/) (free; $3–19 a month); [RubiStar](https://rubistar.4teachers.org/) (free) | Activities from a prompt or a PDF, auto-grading, rubrics, live and self-paced delivery, reports | V |
| Differentiate for multilingual learners and students with disabilities | [Newsela ELA and Luna](https://newsela.com/products/ela) (Lite free; 40+ languages); [Microsoft Reading Coach and Immersive Reader](https://www.microsoft.com/en-us/education/blog/2025/01/an-educators-guide-to-reading-coach/) (free); [Bookshare](https://www.bookshare.org/educators-and-schools) | Five reading levels, paragraph translation, read-aloud, decoding supports, accessible textbooks | V |
| IEP and 504 documentation and progress monitoring | [Frontline Special Education Management](https://frontlineeducation.com/insights/esped-now-part-of-frontline-education); [EmbraceIEP, now Everway](https://www.everway.com/products/embrace-iep-software/); [Goalbook Toolkit](https://goalbook.com/) | Joint editing, required-field alerts, timeline reminders, draft goals for review, e-signatures, reports | V |
| Grading and feedback | [Gradescope](https://gradescope.com/); [CoGrader](https://cograder.com/) (free up to 150 submissions a month); [Turnitin Feedback Studio](https://turnitin.com/) | Scan or photo upload, rubric application, grouping of similar answers, draft comments, export to the gradebook | V (CoGrader claims 80% less grading time and 98.3% of 1,764 STAAR scripts within one point of official raters) |
| Attendance | [TeacherKit](https://teacherkit.net/); [Gosfem](https://gosfem.com/) (open source); [BearCheck](https://bearcheck.com/) (QR check-in) | Roster, exceptions, period attendance | – to V |
| Behaviour and classroom management | [ClassDojo](https://classdojo.com/districts) (free); [Roshni](https://roshniapp.in/) (open source, MIT) | Dated observations, points, family updates with translation (ClassDojo); class-level patterns (Roshni, which never contacts or scores students) | V |
| Gradebook and data entry | [PowerSchool](https://powerschool.com/); [iGradePlus](https://igradeplus.com/) (free for teachers); [Moodle](https://moodle.com/) (open source) | Weighting and categories, roster sync, missing-score flags, reports | V |
| Report cards and progress reports | [Gradelink](https://gradelink.com/); [ProgressBook](https://www.progressbook.com/); [Infinite Campus](https://infinitecampus.com/) | Collect approved grades and attendance, apply school rules, produce family-facing reports | – to V |
| Family communication and translation | [TalkingPoints](https://talkingpts.org/) (150+ languages, text-first); [SchoolStatus Connect](https://schoolstatus.com/products/connect) (130+ languages, SIS-triggered notices); [Bloomz](https://bloomz.com/) (250+ languages) | Audience selection from SIS data, two-way messaging, translation, absence notices, logs | V |
| Grouping and intervention tracking | [Panorama Student Success](https://panoramaed.com/); [FastBridge](https://renaissance.com/products/assessment/fastbridge); [eduCLIMBER](https://www.renaissance.com/products/actionable-insights/educlimber/) | Combine academic, behaviour and attendance data; screening; progress monitoring; tier suggestions | V |
| Detect AI-written or plagiarised work | [Turnitin AI Writing Report](https://guides.turnitin.com/hc/en-us/articles/22774058814093-Using-the-AI-Writing-Report); [GPTZero](https://gptzero.me/educators) (free 10,000 words a month); [Copyleaks](https://copyleaks.com/academic-integrity) | Similarity matches, AI-likelihood scores, highlighted passages, LMS workflows | V |
| Substitute plans and hand-off | [Frontline Absence Management](https://www.frontlineeducation.com/school-hcm-software/absence-management/substitute-management-system/) | Absence request, ranked substitute dispatch, lesson plans attached to the absence | V |
| Permission slips, forms, field trips | [SchoolStatus Forms & Flows, formerly Operoo](https://www.operoo.com/); [Permission Click](https://permissionclick.com/products/school-edition/); [Jotform](https://www.jotform.com/education/) (free; 50% education discount); [Google Forms](https://workspace.google.com/products/forms/) (free) | Templates, e-signature, payments, reminders to non-responders, approval routing, offline emergency access | V (Jotform **C**: Anaheim Union reports 40 hours a week of clerical work saved) |
| Scheduling and calendar | [Google Calendar appointment schedules](https://support.google.com/calendar/answer/11608416) (free); [SignUpGenius](https://www.signupgenius.com/how-to-use/schools) (free; $8.99–44.99 a month) | Published availability, booking without double-booking, volunteer slots, reminders | V |
| Professional development and AI literacy | [Google AI Educator Series](https://edu.google.com/intl/ALL_us/learning-center/google-ai-educator-series/) (free); [Microsoft Learn: AI for educators](https://learn.microsoft.com/en-us/training/paths/ai-education/) (free); [ISTE+ASCD AI Deep Dive for Educators](https://legacy.iste.org/courses/ai-deep-dive-for-educators) ($186 member, $249 non-member); [Code.org AI 101](https://code.org/en-US/professional-learning/artificial-intelligence-101) (free); [Common Sense AI Basics](https://www.commonsense.org/education/training/ai-basics-for-k-12-teachers) (free) | Short self-paced modules with prompt templates and completion records | – to V |
| Presentation and interactive whiteboards | [Lumio by SMART](https://smarttech.com/lumio) (free plan); [Nearpod](https://nearpod.com/); [Pear Deck](https://peardeck.com/); [BigBlueButton](https://bigbluebutton.org/) (open source); [OpenBoard](https://www.openboard.ch/en) (open source, GPLv3) | Import slides or PDFs and add polls, quizzes and drawing; student responses from any browser; saved work | – to V |
| Devices and classroom technology | [Google Admin console and ChromeOS](https://edu.google.com/intl/ALL_us/chromebooks/overview/); [Microsoft Intune for Education](https://learn.microsoft.com/en-us/intune-education/what-is-intune-for-education); [Veyon](https://veyon.io/) (open source); [classroom.cloud](https://classroom.cloud/) | Enrolment, policies, app deployment, lost-device lock; temporary teacher controls during a lesson | – to V |

Notes for teachers:

- **AI detection is not evidence.** A 2023 Stanford study ([Liang et al., *Patterns*](https://doi.org/10.1016/j.patter.2023.100779))
  found an average 61.3% false-positive rate on a non-native-English sample across seven detectors. Turnitin says
  it keeps its document-level false-positive rate under 1% and shows no score for papers scoring 1–19%, which
  it calls less reliable. Use drafts, version history and conversation. This is a reason to record process
  evidence, not to buy a detector.
- **IEP and 504 tools organise and draft; they do not decide.** Goals, eligibility, placement and services
  stay with the team. The same is true of standards alignment in a planner: a standards tag is not proof
  that a lesson fits.
- **QR and location attendance collects location and network data** (BearCheck) and excludes students
  without a phone. That is a privacy and equity decision before it is a convenience.
- **The substitute hand-off has no complete tool.** Dispatch platforms fill the absence; the plan, the
  accommodations, the emergency procedures and the access permissions still have to be assembled by hand.

---

## 5. Parents and families

Most operational tools here are bought by the school or district. A parent cannot replace the school's
attendance, payment, grade or emergency system. Two tools sit outside that: [Cozi Max](https://www.cozi.com/compare-plans/)
and [Ohai.ai](https://www.ohai.ai/features/ai-email-management/) read forwarded school emails, PDFs and
flyers and turn them into family calendar events and tasks (both **V**). They work because school
communication is not machine-readable.

| Task | Tools | What they automate | Grade |
|---|---|---|---|
| Receive and reply to school messages | [SchoolStatus Connect](https://schoolstatus.com/products/connect); the messaging platforms in §4 | Text, email, app and phone delivery; translation; replies; logs | V |
| Report an absence or late arrival | [SchoolPass](https://schoolpass.com/); [SchoolMessenger SafeArrival](https://uc.powerschool-docs.com/communicate-safearrival/latest/safearrival-for-families-faq) (web or toll-free telephone, no app) | Parent submits once; office record updates; confirmations; follow-up on unexplained absence | V (SchoolPass claims 85% fewer administrative hours for schedule changes) |
| View attendance, grades, assignments and feedback | [Infinite Campus Campus Parent](https://www.infinitecampus.com/parents-and-students) | One portal for attendance, grades, assignments and schedules | V |
| Understand school language in plain words | [Understood](https://www.understood.org/en/articles/iep-terms-to-know) (free library); [Gemini Notebook](https://support.google.com/gemininotebook/answer/16179559?hl=en) (source-grounded answers with citations) | Definitions of IEP, 504, standards and report-card terms; explanation of an uploaded document | – to V |
| Forms, permission slips, health information, e-signature | [SchoolStatus Forms & Flows](https://operoo.com/) (130+ languages); [FinalForms](https://finalforms.com/) | Mobile forms, signatures, conditional fields, reminders, approval routing, emergency access | V |
| Pay fees, lunch accounts, dues, donations | [MySchoolBucks](https://www.myschoolbucks.com/); [Cheddar Up](https://cheddarup.com/) (pay by link, no account or app) | Balances, automatic top-up, forms and waivers combined with payment, receipts, exports | V |
| Track buses | [Here Comes the Bus / Synovia](https://synovia.com/); [BusWhere](https://buswhere.com/); [SafeStop](https://safestopapp.com/) | Live location, arrival alerts, route changes; Synovia adds ridership scans | V |
| Calendars, events, volunteering, conferences | [SignUpGenius](https://signupgenius.com/); [PTC Wizard](https://ptcwizard.com/); [K12NET](https://www.k12net.com); [PTCfast](https://www.ptcfast.com/features.php) ($60 a semester for a school, or $5 a teacher per semester, whichever is less; no parent account) | Slots published by the school; families book by link; confirmations, reminders, side-by-side schedules for several children | V |
| Support homework and study at home | [Khan Academy Parent Dashboard and Khanmigo for Parents](https://support.khanacademy.org/hc/en-us/articles/360039664491-What-can-I-do-from-the-Khan-Academy-Parent-Dashboard) ($4 a month, US only); [Google Classroom guardian summaries](https://support.google.com/edu/classroom/answer/6388136?hl=en) (email, no login) | Missing and upcoming work by email; progress and activity; assignment recommendations | – to V |
| Find tutoring, after-school and summer programmes | [Tutor.com](https://www.tutor.com/students) (free through a school or library; else from $39.99 a month on its pricing page, $34.99 in its FAQ); [Learn To Be](https://www.learntobe.org/) (free); [Brainfuse HelpNow](https://home.brainfuse.com/libraries/helpnow/) (free with a library card); [ActivityHero](https://www.activityhero.com/) | On-demand sessions (Tutor.com, Brainfuse); matching by grade, subject and availability (Learn To Be); search by location, price and financial aid (ActivityHero) | V |
| Special education rights | [Parent Center Hub](https://www.parentcenterhub.org/parental-rights/) (free); [Wrightslaw](https://www.wrightslaw.com/info/iep.index.htm) (free) | Plain-language rights, procedural safeguards, state dispute routes | – |
| Emergencies, weather, safety | [SchoolMessenger](https://powerschool.com/solutions/communication); [Finalsite](https://finalsite.com/); [Raptor Alert](https://raptortech.com/) | Multi-channel alerts (SchoolMessenger, Finalsite); emergency alerting (Raptor Alert); anonymous tip line (SchoolMessenger Quick Tip) | V |
| Surveys and decision-making | [ThoughtExchange](https://thoughtexchange.com/); [Panorama Education](https://panoramaed.com/); [Qualtrics](https://www.qualtrics.com/education/k-12/) | Collect, categorise and analyse family input | V (Qualtrics **C**) |
| Education records and data privacy | [US Department of Education Student Privacy Policy Office](https://studentprivacy.ed.gov/legal-basics); [Common Sense Privacy Evaluations](https://privacy.commonsense.org/) | Rights and the 45-day deadline; searchable privacy ratings for edtech products | – to V |
| School devices and family tech support | [Google Family Link](https://support.google.com/families/answer/7101025?hl=en); [Microsoft Family Safety](https://www.microsoft.com/en-us/microsoft-365/family-safety); [Incident IQ](https://www.incidentiq.com/product/school-help-desk-software) (district); [LearnPlatform](https://www.instructure.com/learnplatform) (district) | Schedules, app approval, content filters, location; helpdesk tickets with device and roster context | V |

Notes for parents:

- **The no-download path matters.** SafeArrival by telephone, PTCfast by link, Classroom summaries by email
  and Cheddar Up by link all work without an app or an account. Bus tracking and device controls need an
  account, and most need an app.
- **Family Link cannot manage a school Google account**, and Microsoft Family Safety limits mobile screen
  time to Android. Family tools supplement school policy; they do not override it.
- **The gaps are interpretive, not operational.** No reviewed tool explains a specific school's report card
  or IEP in plain language, navigates an individual special-education case, or gathers records from every
  district. Reference libraries explain terms; they do not act.

---

## 6. School leaders

Four cross-cutting resources that are frameworks, checklists and one open-source observation tool:
[Teach (World Bank/UNESCO)](https://www.unesco.org/sdg4education2030/en/knowledge-hub/strengthening-teaching-quality-scale-through-classroom-observation-and-contextualised-teacher) for classroom observation at scale,
the [CoSN K-12 Gen AI Maturity Tool](https://www.cosn.org/the-gen-ai-maturity-model-organizational-assessment-readiness-and-planning-tool/),
the [SREB AI Tool Procurement Checklist](https://www.sreb.org/publication/ai-tool-procurement-implementation-and-evaluation-checklist) and the
[Common Sense AI Toolkit for school districts](https://www.commonsense.org/education/AI-toolkit-for-school-districts).

| Task | Tools | What they automate | Grade |
|---|---|---|---|
| Dashboards and school analytics | [Aeries Analytics](https://aeries.com/aeries-sis/aeries-analytics/); [Mindex Advanced Analytics](https://www.mindex.com/advanced-analytics) ([case study](https://www.mindex.com/advanced-analytics/saratoga-springs)); [Edsby Student Analytics](https://www.edsby.com/k12-student-analytics/); [Metabase](https://www.metabase.com/pricing) (open source) | Connectors across SIS, assessment and attendance; role-based drill-down; alerts; exports | V (Mindex **C**) |
| Early warning, MTSS, intervention tracking | [eduCLIMBER](https://www.illuminateed.com/blog/2021/05/leveraging-an-early-warning-system-within-a-data-driven-mtss/); [Branching Minds](https://www.branchingminds.com/); [Sown To Grow](https://www.sowntogrow.com/research-and-impact) | Weighted thresholds, on- and off-track tags, intervention records, progress review, student check-ins | **C** (Sown To Grow: a quasi-experimental study of 26,763 students, reported on the vendor's own page) |
| Attendance and chronic absenteeism | [SchoolStatus Attend](https://schoolstatus.com/products/attend); [ParentSquare Attendance Plus](https://www.parentsquare.com/resources/case-studies/nuview-union-school-district-from-undelivered-mail-to-94-9-attendance/); [RaaWee](https://raaweek12.com/deer-park-isd-2-2/) | Threshold letters, personalised outreach, two-way replies, conference booking, case notes, celebration messages | V (SchoolStatus claims 25% less chronic absence in year one); ParentSquare **C** (92.7% → 94.9%) |
| Behaviour, discipline, restorative practice | [PBIS Rewards](https://www.pbisrewards.com/blog/heart-first-framework-clint-isd/); [Navigate360 Suite360](https://info.navigate360.com/hubfs/Navigate360%20Content%20PDFs/K12/Case%20Studies/Nav360-K12-CS-070622-Escambia%20County%20School%20District-FL.pdf); [HighFive, formerly BehaviorFlip](https://www.alicedealmiddleschool.org/community-updates/behaviorflip) | Mobile logging, positive recognition, tiered alerts, restorative lessons, repair plans, trend dashboards | V; Navigate360 **C**; HighFive **–** |
| Teacher observation, evaluation, coaching | [Coach Digital](https://edskills.org/coach-digital/) (open source, MIT); [TeachFX](https://doi.org/10.1016/j.compedu.2024.105183); [SchoolStatus Inspire](https://www.schoolstatus.com/products/inspire); [Edthena Observation Copilot](https://www.edthena.com/streamline-observations-observation-copilot/) | Timestamped notes, rubric alignment, draft feedback for review, coaching-cycle history | TeachFX **I** for one added feedback feature; Edthena **C** (post-observation work per teacher 3 hours → 20–30 minutes) |
| Master scheduling, bells, rooms | [Timely Schools](https://www.timelyschools.com/case-study-south-fayette-township/); [Aurora Timetable](https://timetable-software.com/) (open source); [FET](https://github.com/fet-project/fet) (open source, AGPLv3); [aSc Timetables](https://www.asctimetables.com/) | Constraint-based schedule generation, conflict explanation, scenario comparison, room and lunch rotation | **C** (97% of core requests met) to **–** |
| Staffing, substitutes, hiring | [Swing Education](https://swingeducation.com/case-study/driving-better-fill-rates-with-a-one-stop-substitute-management-partner/); [Spur AMS](https://spureducation.com/absence-management.html) ($1 a student a year plus $500, capped at $19,000); [Course Scheduling System](https://github.com/begin0808/Course_Scheduling_System) (open source, Taiwan); [ApplicantStack](https://www.applicantstack.com/); [Nimble](https://hirenimble.com/); [Red Rover](https://redroverk12.com/) | Ranked dispatch, certification filters, escalation, timesheets, vacancy tracking | V (Swing **C**) |
| Budget, finance, purchasing, grants | [Spendwise](https://www.spendwise.com/case-studies/two-rivers-public-charter-school); [OpenEduCat](https://openeducat.org/feature-purchase/) (open source, LGPLv3); [Salesforce for San Marcos Unified](https://elevation.solutions/resources/san-marcos-unified-school-district-salesforce-operations/); [Skyward](https://skyward.com/products/school-erp); [Tyler School ERP Pro](https://www.tylertech.com/products/school-erp-pro); [Euna Grants](https://eunasolutions.com/solutions/grants) | Requisitions, budget encumbrance, approval routing, PO matching, grant balances, audit trails | **C** (approval one month → three days; grant reporting 8 hours a week saved) to V |
| Compliance reporting and data submission | [Ed-Fi ODS/API](https://github.com/Ed-Fi-Alliance-OSS/Ed-Fi-ODS/tree/main) (open source, Apache 2.0); [Thinklytics for Florida DOE](https://thinklytics.com/case-studies/florida-doe-education-analytics); [Ohio CCIP](https://education.ohio.gov/Topics/Federal-Programs/School-and-District-Supports/Systems-for-District-Planning-Reporting-and-Budget); [Infinite Campus](https://www.infinitecampus.com/); [Aeries](https://aeries.com/) | Extracts, validation at ingestion, error feedback to the source, certification, submission | **C** (IPEDS reporting cost $1.9M → $210,000; IPEDS cycle 8 weeks → 3 days) to **–** |
| SIS, LMS and assessment integration | [Illuminate DnA](https://www.illuminateed.com/partners/interoperability-open-standards/); [Pear Assessment](https://www.peardeck.com/customer-stories/how-pear-assessment-delivers-actionable-insights-to-drive-student-growth-at-denver-school-of-science-and-technology) | Scheduled imports and exports, SFTP and API exchange, roster and result sync | V (Pear **C**) |
| Safety, emergency response, visitors | [Raptor VisitorSafe](https://raptortech.com/wp-content/uploads/2021/02/Newtown-Public-Schools-Case-Study.pdf); [SchoolPass](https://www.schoolpass.com/) | ID screening, badges, live occupancy, one-touch alert, guardian reunification | **C** (reunification drills four times faster) to V |
| District communication and engagement | [Granicus EngagementHQ](https://granicus.com/success-stories/a-more-fitting-way-to-reach-families-how-beaufort-county-school-district-built-a-blueprint-for-connection/); [ParentSquare](https://www.parentsquare.com/resources/case-studies/watertown-city-school-district-3x-parent-engagement-and-a-complete-survey-turnaround/); [Edsby](https://www.edsby.com/greater-essex-county-district-school-board/customers/) | Segmented multilingual messages, consultation hubs, participation data, forms and calendars | **C** |
| Board reports and improvement planning | [Simbli](https://eboardsolutions.com/wp-content/uploads/2021/06/Case-Study-Carroll-County-Schools.pdf); [Plan4Learning](https://www.806technologies.com/plan4learning/) ($600–900 a plan) | Plan templates, approvals, evidence and funding links, board packets, public posting | **C** to V |
| Vetting, approving and governing AI tools | [LearnPlatform](https://www.instructure.com/learnplatform); [Lightspeed Insight](https://www.lightspeedsystems.com/products/lightspeed-digital-insight/); [1EdTech TrustEd Apps](https://www.1edtech.org/certification/data-privacy) | Request and review workflow, usage and spend tracking, unapproved-tool detection, DPA and approval records, public inventories | V (Lightspeed **C**: Denver reports $300,000 saved) |
| Professional development and AI literacy | [Google AI Educator Series](https://edu.google.com/intl/ALL_us/learning-center/google-ai-educator-series/); [Teachie](https://teachie.app/); [Pedagogue](https://pedagogue.io/); [ZeroBlue](https://zeroblueai.com/); [Microsoft Learn](https://learn.microsoft.com/en-us/training/courses/ai-education) | Role-based modules, completion evidence, refreshed responsible-use content | V |
| Facilities and work orders | [FMX](https://gofmx.com/); [Q Ware CMMS](https://qwarecmms.com/); [SchoolDude](https://explore.schooldude.com/rs/583-IUG-201/images/ExecutiveBriefForNM-State-Alliance.pdf) | Intake, routing, preventive maintenance, asset history, dashboards | V (FMX customers report 80% fewer tickets; SchoolDude **C**, FY 2015 data) |
| Transportation and nutrition | [Synovia](https://synovia.com/); [Edulog](https://edulog.com/); [Gaia](https://gaiak12.com/); [Harris School Nutrition](https://harrisschoolsolutions.com/) | Live routing and ridership, driver checks, menus, compliance, meal counts | V |
| HR, onboarding, credentials | [Edpursuit](https://www.edpursuit.ai/); [EduCompli](https://educompli.io/); [Verifent](https://verifent.com/) | Screening, credential and renewal alerts, e-signature packets, verification | V (Verifent **C**) |
| Enrollment and registration | [SchoolMint Enroll](https://schoolmint.com/); [K-12 Online](https://k12online.us/); [Avela](https://avela.org/); [Gibbon](https://gibbonedu.org/) (open source) | Applications, document collection, lotteries, waitlists, deposits, SIS export | V (Avela claims 80% faster processing) |

Notes for leaders:

- **The largest reported savings are in back-office workflow**, and every figure is a vendor case study:
  IPEDS reporting ($1.9M → $210,000 a year), purchase approvals (one month → three days), reunification
  drills (four times faster). None is a controlled comparison.
- **Attendance outreach shows the most consistent associations with outcomes** (chronic absence down 25% in
  one district, attendance 92.7% → 94.9% in another). These are before-and-after district figures; the
  districts also changed practice. The mechanism, personalised and translated contact, is what BrightPath
  already assumes.
- **AI governance is checklists and inventories, not automated approval.** LearnPlatform and Lightspeed Insight
  record decisions and 1EdTech publishes certifications; the legal, procurement and instructional review
  stays with people.
- **Open-source building blocks exist for the data-heavy tasks**: Metabase (BI), FET and Aurora (timetables),
  Ed-Fi ODS (exchange), Gibbon and OpenEduCat (administration), Coach Digital (observation). Each needs
  hosting, integration and student-data governance work.

---

## 7. Chinese K-12 (中国中小学)

### 7.1 The policy frame

National policy encourages AI in schools and governs it at the same time. Each document below was read on
20 December 2026 at the page linked, except where the row says otherwise.

| Document | Date | Status | What it requires or says |
|---|---|---|---|
| [关于加强中小学人工智能教育的通知](http://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202412/t20241202_1165500.html) (Ministry of Education) | 2 Dec 2024 | Administrative guidance | Age-staged AI curriculum, cross-subject integration, teacher training, national resources, rural support |
| [中小学人工智能通识教育指南（2025年版）](https://basic.sd.smartedu.cn/?r=portal%2Frai%2Frai) (full text reproduced on a provincial platform) and [中小学生成式人工智能使用指南（2025年版）](https://www.cse.edu.cn/index/detail.html?category=148&id=4242) (教育部基础教育教学指导委员会) | 12 May 2025 | Guidance, not legislation | **Primary pupils must not use open-ended generation alone**; junior-secondary pupils may analyse generated content; senior-secondary pupils may use it for inquiry. Teachers should avoid using AI output directly to evaluate students, and must not put personal information or exam material into AI tools. Students should not copy AI-generated content into homework or use AI in exams. Education bureaus should keep a "white list" of approved tools |
| [教师生成式人工智能应用指引（第一版）](https://www.cse.edu.cn/index/detail.html?category=31&id=4743) (教育部教师队伍建设专家指导委员会) | 27 Nov 2025 | Guidance, not legislation | Primary pupils should not use generative AI independently. Teachers must not let students submit AI-generated homework, and should require students to declare in their submitted work where and how they used AI |
| [关于加快推进教育数字化的意见](http://www.moe.gov.cn/srcsite/A01/s7048/202504/t20250416_1187476.html) (教办〔2025〕3号, nine departments) | 11 Apr 2025 | Policy direction | National platform as the hub; education large models; algorithm and model filing; lifecycle data protection; minors' personal information audits |
| ["人工智能+教育"行动计划](http://www.moe.gov.cn/srcsite/A16/s3342/202604/t20260410_1433240.html) (教科信〔2026〕1号, five departments) | 2 Apr 2026 | Policy direction, targets to 2030 | AI education for all school stages; teacher support before, during and after class (人机共创备课, 智能批改、答疑和辅导); a national AI application evaluation system with selected tools published on the national platform; safety: filing, assessment, monitoring, and prevention of fraud, academic cheating, exam-driven pressure and privacy leaks |
| [双减](https://www.gov.cn/zhengce/2021-07/24/content_5627132.htm) and the [education-app notice](http://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202112/t20211213_586971.html) | Jul 2021, Dec 2021 | Binding policy direction | Written homework capped at 60 minutes a day for grades 3–6 and 90 minutes for junior secondary; photo-search answer apps (拍照搜题) restricted |
| [未成年人网络保护条例](https://www.gov.cn/zhengce/zhengceku/202310/content_6911289.htm) (State Council Order 766) | In force 1 Jan 2024 | Binding regulation | Online-education products must suit minors' age and cognitive development; protect minors' information; avoid unnecessary processing; annual compliance audits; address addiction |
| [个人信息保护法](http://www.npc.gov.cn/npc/c2/c30834/202108/t20210820_313088.html) (PIPL) | In force 1 Nov 2021 | Law | Information about children under 14 is sensitive personal information: specific purpose, necessity, strict safeguards, guardian consent, dedicated rules, impact assessment for high-risk processing |
| [儿童个人信息网络保护规定](https://www.gov.cn/zhengce/2019-10/08/content_5728947.htm) (CAC Order 4) | In force 1 Oct 2019 | Binding regulation | Prominent guardian notice and consent, purpose limitation, minimal access, deletion on withdrawal, incident notification |
| [教育移动互联网应用程序备案](http://www.moe.gov.cn/srcsite/A16/s3342/201911/t20191122_409333.html) | Nov 2019 | Administrative measure | Education apps must be filed; schools should choose filed apps. [Beijing's 2024 local rules](https://www.beijing.gov.cn/zhengce/zhengcefagui/202410/t20241029_3930108.html) add: no charges to students or parents, no link between app use and grades or awards, a documented scientific, ethical and safety justification (论证) for apps collecting biometric data such as facial images |
| [人脸识别技术应用安全管理办法](https://www.cac.gov.cn/2025-03/21/c_1744174262156096.htm) (国家互联网信息办公室、公安部令第19号) | In force 1 Jun 2025 | Binding regulation | Specific purpose and necessity, impact assessment, special rules for children; where an equivalent non-face method exists, facial recognition must not be the only option |

Provincial curriculum requirements (class periods, 课时, of AI general education a year; a period is about 40–45 minutes):

| Province | Primary | Junior secondary | Source |
|---|---|---|---|
| Beijing, from autumn 2025 | At least 8 periods a year, all grades | 8 | [Beijing 2025–2027 plan](https://www.beijing.gov.cn/zhengce/zhengcefagui/202503/t20250310_4029667.html) |
| Guangdong | Grades 1–4: 6; grades 5–6: 10 | 10 | [Guangdong notice](https://edu.gd.gov.cn/gkmlpt/content/4/4694/post_4694716.html) |
| Shandong | Grades 1–2: 6; grades 3–6: 8 | 8 | [Shandong outline](http://edu.shandong.gov.cn/art/2026/7/30/art_107055_10348130.html) |

### 7.2 The tools

Prices are in yuan and are what the page showed when the research ran; many pages were undated.

**Platforms and classroom**

| Tool | Who uses it | What it automates | Grade | Price seen |
|---|---|---|---|---|
| [国家中小学智慧教育平台](https://basic.smartedu.cn/) (National Smart Education Platform) | Students, teachers, parents | Curriculum resources, after-school services, homework, error review; AI-generated exercises in some maths subjects | V (the parent 国家智慧教育公共服务平台 as a whole: 164 million registered users by April 2025; reach, not learning) | Free |
| [之江汇教育广场](https://www.zjer.cn/) (Zhejiang) and [上海智慧教育平台（微校）](https://www.sh.smartedu.cn/) (Shanghai) | Schools, districts, teachers, students | Provincial and municipal resources, unified sign-in, application marketplaces, open APIs, student portfolios | V | Not published |
| [语小元](https://www.tsinghua.edu.cn/info/1176/126089.htm) (Tsinghua Affiliated Primary School) | Primary Chinese-language teachers | Draft unit lesson plans from textbook units, refined by dialogue | V (2,400 experimental schools) | Not published |
| [希沃 Seewo](https://www.seewo.com/product/application): 希沃白板, 希沃易课堂, 希沃AI教学空间 | Teachers, students, administrators | Cloud lessonware, classroom activities and answer statistics, lesson preparation, differentiated practice, learning analytics | V | AI lesson preparation ¥12 a month or ¥98 a year |
| [鸿合 HiteVision](https://www.honghe-tech.com/index/EducationSolution/index.html): 智慧教室, π6, AI智慧屏 | Schools, teachers, students | Lesson preparation, recorded classes, parent communication, adaptive assessment, classroom behaviour, emotion and attention analysis | V | Quotation |
| [班级优化大师](https://care.seewo.com/policy/service) (Seewo) | Teachers, parents | Class management, student feedback, assignments, parent notification, reports | – | ¥12 a month listed on an undated page |
| [一起作业](https://www.17zuoye.com/) (17zuoye) | Primary teachers, students, parents | Homework distribution and checking, oral-language scoring, question-paper generation, knowledge-point diagnosis, parent reports | C | Core homework service free |
| [翼鸥 ClassIn](https://www.classin.com) | Schools, teachers, students | Live and hybrid classes, interactive boards, breakout groups, assignments, recordings, attendance, AI summaries | V | International: $99–299 a teacher a month; China: ¥98–119 a month |
| [钉钉 DingTalk](https://page.dingtalk.com/wow/dingtalk/act/newsch) 家校通讯录 / 未来校园 | Administrators, teachers, parents, students | Directories, notices, homework, surveys, payments, timetables, attendance, leave, dismissal, bus and health reporting, visitor access | C | Not published |
| [企业微信 WeCom](https://work.weixin.qq.com/wework_admin/industry_solution/education) 教育通讯录 | Teachers, parents, administrators | Verified parent enrolment, class groups, announcements, approvals, home-visit reports, appointments; parents receive notices in WeChat without installing WeCom | C | Not published |
| [问卷星](https://www.wjx.cn/) (Sojump) | Schools, teachers, parents | Surveys, online exams, registration, check-in, evaluations, payments, Excel and SPSS export | V | Free; ¥2,999 and ¥12,000 a year for business plans |
| [校宝 SchoolPal](https://www.xiaobaoonline.com/products/sis.html), [School365](https://www.school365.org.cn/), [希悦](https://seiue.com/) | Private and international schools | Admissions, finance, academic affairs, course selection, flexible scheduling, assessment | V | Not published |

**Student and family tools**

| Tool | What it automates | Grade | Price seen |
|---|---|---|---|
| [作业帮](https://zyb.zuoyebang.com/) (Homework Helper) | Photo question search and explanation, arithmetic marking, practice recommendations, wrong-answer storage | – | ¥20 a month, ¥56 for three months, ¥198 a year (undated page) |
| [猿辅导](https://horizon.yuanfudao.com/) (Yuanfudao) | Diagnostics, dynamic exercise recommendations, learning reports, study paths; includes 小猿口算 | – | 小猿 1-to-1: ¥3,200 list for 40 lessons |
| [学而思随时问 / 小思AI](https://www.tal.com/zh-cn/news/detail/1862) (TAL) | Photo question answering, step-by-step explanations, Socratic follow-ups, homework checking, essay correction, wrong-answer management | V | App free; T6 device ¥6,899–11,999 |
| [小猿口算 / 小猿AI](https://www.xiaoyuankousuan.com/faq) | Photo marking across 100+ question types, error analysis, essay correction, adaptive practice, class assignment management | – | ¥25 a month, ¥228 a year |
| [错题星](https://apps.apple.com/cn/app/id1602483511), [小牛错题本](https://apps.apple.com/cn/app/id6474232623) | Wrong-answer notebooks, similar-practice generation, worksheet scanning and splitting, printable practice sets | – | ¥19–25 a month; ¥99 for six months (小牛错题本), ¥178–388 a year (错题星) |
| [讯飞星火](https://xinghuo.xfyun.cn/) (iFLYTEK Spark) | Maths and knowledge questions, photo problem solving, voice dialogue; the 讯飞AI学习机 that runs on the same model adds essay correction and tiered maths recommendations | **I** (one small quasi-experiment, 103 grade-7 students, six weeks) | Free quota; K-12 price not published |
| [豆包](https://www.doubao.com/) (Doubao) | Homework explanation, language practice, writing, document and image questions | **I**, weak ([one peer-reviewed survey study](https://doi.org/10.1109/icaie64856.2025.11158429), 40 learners, two months) | Free tier; ¥68–500 a month (App Store listing) |
| [千问](https://apps.apple.com/cn/app/id6466733523) (Qwen) and [千问智学](https://apps.apple.com/cn/app/id6749571440) (formerly 夸克学习) | AI tutoring, photo question solving, homework correction, weakness diagnosis, essay coaching, mistake notebooks; teacher lesson plans and courseware | V | 千问 Go ¥19–128 a month; 千问智学 free |
| [文心](https://xiaoyan.baidu.com/) (ERNIE Bot, formerly 文心一言 / 文小言) | Search, writing, document questions | – | Free since April 2025; **the app store listing is rated 18+** |

### 7.3 What the evidence and the criticism say

- **No listed tool has independent causal evidence of improving achievement.** The one independent study
  found ([Spark-assisted Python teaching](https://www.mdpi.com/2079-8954/13/7/555), 103 grade-7 students) is a
  small, short, non-randomised comparison whose authors caution against a causal reading. The 豆包 study in
  the table is a self-report survey. Platform statistics count users, visits and API calls, not learning.
- **The strongest result is negative.** The [panel study of 26,811 students](https://cepr.org/publications/dp21577)
  (§2) found faster, higher-scoring homework alongside lower exam scores after AI adoption, concentrated
  among students whose behaviour looked like outsourcing. It is a working paper (CEPR Discussion Paper
  21577; also an SSRN preprint and an NBER conference paper), and it studies general-purpose chatbots, not
  a guarded school tutor.
- **Smaller studies point the same way.** A [survey of about 63 Ningbo high-school students](https://www.atlantis-press.com/article/125969932)
  (2021, published 2022) found 13% had copied answers from photo-search apps and 9.7% showed dependence; a
  [2024 questionnaire study of 129 students](https://doi.org/10.1051/shsconf/202420901015) reported copying,
  reduced effort and overdependence. Both are small, self-reported samples.
- **Platforms can add work.** A [2025 review](https://pdf.hanspub.org/ae_1169440.pdf), citing a 2023 national survey,
  describes teachers switching among national, provincial, municipal, district and school platforms with
  overlapping functions and doing "digital trace" work. A [survey of 28,808 students and 3,562 teachers in
  Jiangxi](https://www.mdpi.com/2071-1050/15/12/9759) (fielded 2021) found associations between smart homework
  and completion and engagement, and 9% of users reporting anxiety, with small screens and operational
  difficulty among the causes.
- **Equity is a live concern.** A [2026 mixed-methods study](https://doi.org/10.1108/aeds-01-2026-0006) reported larger
  gains in urban and well-resourced schools than in rural or migrant-serving schools. The Ministry of
  Education's [May 2025 White Paper on China's Smart Education](https://wdec.smartedu.cn/doc/2025/White%20Paper%20on%20China%E2%80%99s%20Smart%20Education.pdf)
  acknowledges AI-divide, privacy and algorithmic-bias risks.
- **Privacy terms are more specific than in many US products, and vary.** 讯飞星火 requires guardian consent
  for under-14 users; 豆包 has a minor mode and China storage; 千问智学 states China storage and guardian
  consent for minors; [班级优化大师's privacy policy](https://care.seewo.com/agreement/android/privacy) covers
  facial information, guardian consent and deletion. These are policy statements, not audits.

### 7.4 What a BrightPath-style platform would need to work in China

BrightPath's existing design matches the direction of the 2025 guidelines in part: primary students work
inside teacher-published spaces (not alone with open-ended generation), teachers approve AI feedback,
announcements and family messages before they reach students, and the tutor hints rather than answers. Tutor
replies reach the student at once and are visible to the teacher afterwards in the monitor. The additional
requirements would be:

1. Mandarin-first interface and content. The app already ships a Chinese interface; its lessons and demo content are English.
2. Hosting and storage in China, with PIPL consent flows for under-14 students. The app already records
   guardian consent for the tutor (for students in grade 7 and below, treated as under 13); the threshold
   would have to rise to under 14.
3. Education-app filing, and (for Beijing) no charges to families and no link between use and grades.
4. Chinese AI-literacy lessons aligned to the provincial requirements (8 class periods a year in Beijing).
   The app has five such lessons in English.
5. A student declaration of AI use on submitted work, which the November 2025 teacher guideline asks teachers
   to require. Built (S6).
6. No photo-search or answer-delivery feature, and no facial-recognition attendance.
7. An approved-tool list that a school can publish, matching the "white list" the guideline asks
   education bureaus to keep. Built (L7, P9).

---

## 8. What this suggests for BrightPath

These are candidates for the roadmap, not decisions. Each names the feature it would extend.

**Status (20 December 2026):** items 3, 4, 7, 8 and 9 are built; see [02-prd.md](./02-prd.md)
(S6, S7, T8, T9, P7 to P10, L6 to L8). Items 5, 6 and 10 are deferred, with the reasons in the PRD
roadmap. In section 7.4, items 5 and 7 are built as well.

**Already aligned, now better evidenced**

1. The hint ladder follows the same principle as the guided-inquiry arm of the registered Hunan trial, and the
   China panel study is consistent with it (S3). Neither is a result for BrightPath: the trial has no results
   yet. Together they are a stronger citation for the "no direct answers" default than the policy arguments
   in [01-research.md](./01-research.md).
2. Teacher approval of AI feedback and family messages (T4, T7) matches US state guidance and China's 2025
   guideline. Tutor replies are not approved in advance, and should not be described as if they were.

**Candidates to add**

3. **Calendar export for events and due dates** (P1, S1). A `.ics` download on every event and assignment
   makes school communication machine-readable. Cozi and Ohai work because it is not.
4. **Forms, permission slips and e-signature with completion tracking** (P1, L5). P1 asks for pending actions
   at the top; the family dashboard now lists them. A form with a signature and a "remind only the
   non-responders" button is the pattern the dedicated school-forms products have.
5. **Conference and office-hour booking by link, without a parent account** (P1). The PTCfast pattern.
6. **A no-app path for reporting an absence** (P5). SafeArrival works by telephone; BrightPath's report form
   needs a signed-in parent account on the web.
7. **A substitute hand-off export** (T3, T5). Built as a printable page with the space instructions, the
   work still due and the roster. BrightPath stores no lesson plan, and accommodations and emergency notes
   would have to be captured first. No product does this end to end.
8. **An approved-tool inventory on the governance page, and a record of staff overriding an early-warning
   flag** (L2, L4). Both were gaps listed in [01-research.md](./01-research.md) and are now built.
   LearnPlatform, Lightspeed Insight and 1EdTech TAMS show what districts expect to see.
9. **A "How I used AI" field on submissions** (S2). China's November 2025 teacher guideline asks teachers to
   require students to declare where and how they used AI.
10. **Process evidence instead of detection** (T6). Do not build an AI detector. Attempts, hint level
    reached, offloading counts and the tutor transcript are already recorded; draft history is not, and
    would have to be added.

**What to avoid**

11. Photo-search or answer-delivery features, behaviour or attention scoring from cameras, location-based
    or facial attendance, and treating a detector score as evidence.
12. Claims about time saved. The two trials that reported minutes found 25 and 49 minutes a week in
    lesson preparation. Say that, or say nothing.

---

## 9. Gaps where no good tool was found

| Role | Gap |
|---|---|
| Student | Nothing reliably gathers every assignment from every source into one plan; no reading-level adapter preserves meaning for every textbook; no child-safe unattended note-taker; no tutor that is free of invented facts |
| Teacher | No complete substitute hand-off; no tool verifies that a lesson fits a standard; AI-writing detection is unreliable; drafting a document does not check its educational or legal adequacy |
| Parent | No school-specific plain-language interpreter of report cards or IEPs; no individualised special-education navigation; no unified records access; no proof that family feedback changes decisions |
| Leader | No end-to-end autonomy in any task; dashboards surface correlations, not causes; AI governance is checklists, not systems; every large back-office saving is a vendor case study |

## 10. What we are not claiming

- This is a survey of other products and policies. It is not evidence that BrightPath saves time or
  improves learning.
- A vendor claim is reported as a claim. The case-study figures are the vendors' own.
- The Chinese sources are official documents and vendor pages, read through automated translation for
  some of them. Legal interpretation needs a Chinese-qualified reviewer.
- Prices were current when the pages were read and will change.
