/**
 * Database schema. The shape follows OneRoster 1.2 (school, class, user, enrollment)
 * so a roster import can be added later without a migration.
 */
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS schools (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'America/Los_Angeles',
  policy_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  sourced_id TEXT UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student','teacher','parent','leader')),
  grade_level INTEGER,
  locale TEXT NOT NULL DEFAULT 'en',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_users_school_role ON users(school_id, role);

CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  sourced_id TEXT UNIQUE,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  grade_level INTEGER NOT NULL,
  teacher_id TEXT NOT NULL REFERENCES users(id),
  room TEXT,
  period TEXT
);
CREATE INDEX IF NOT EXISTS idx_classes_teacher ON classes(teacher_id);

CREATE TABLE IF NOT EXISTS enrollments (
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (class_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_enrollments_student ON enrollments(student_id);

CREATE TABLE IF NOT EXISTS guardian_links (
  parent_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  relationship TEXT NOT NULL DEFAULT 'Parent',
  is_primary INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (parent_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_guardian_student ON guardian_links(student_id);

CREATE TABLE IF NOT EXISTS student_groups (
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  group_name TEXT NOT NULL,
  PRIMARY KEY (student_id, group_name)
);

CREATE TABLE IF NOT EXISTS assignments (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL,
  due_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft','published')) DEFAULT 'draft',
  created_by TEXT NOT NULL REFERENCES users(id),
  ai_generated INTEGER NOT NULL DEFAULT 0,
  questions_json TEXT NOT NULL DEFAULT '[]',
  rubric_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_assignments_class ON assignments(class_id, status);

CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  answers_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL CHECK (status IN ('assigned','submitted','graded')) DEFAULT 'assigned',
  submitted_at TEXT,
  score REAL,
  max_score REAL,
  feedback TEXT,
  feedback_status TEXT NOT NULL CHECK (feedback_status IN ('none','draft','approved')) DEFAULT 'none',
  ai_draft TEXT,
  -- The student's own statement of where and how AI was used, set when the work is turned in.
  ai_use_note TEXT,
  graded_by TEXT REFERENCES users(id),
  graded_at TEXT,
  UNIQUE (assignment_id, student_id)
);
CREATE INDEX IF NOT EXISTS idx_submissions_student ON submissions(student_id, status);
CREATE INDEX IF NOT EXISTS idx_submissions_assignment ON submissions(assignment_id);

CREATE TABLE IF NOT EXISTS tutor_spaces (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  topic TEXT NOT NULL,
  instructions TEXT NOT NULL DEFAULT '',
  guardrails_json TEXT NOT NULL,
  problems_json TEXT NOT NULL DEFAULT '[]',
  time_limit_minutes INTEGER NOT NULL DEFAULT 20,
  active INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_spaces_class ON tutor_spaces(class_id, active);

CREATE TABLE IF NOT EXISTS tutor_sessions (
  id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL REFERENCES tutor_spaces(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('active','ended','limit_reached')) DEFAULT 'active',
  started_at TEXT NOT NULL,
  last_activity_at TEXT NOT NULL,
  ended_at TEXT,
  message_count INTEGER NOT NULL DEFAULT 0,
  offload_attempts INTEGER NOT NULL DEFAULT 0,
  help_requested INTEGER NOT NULL DEFAULT 0,
  solutions_shown INTEGER NOT NULL DEFAULT 0,
  teacher_override_reason TEXT,
  /** Minutes a teacher has added to the space's limit for this session. */
  extra_minutes INTEGER NOT NULL DEFAULT 0,
  duration_seconds INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_sessions_space ON tutor_sessions(space_id, status);
CREATE INDEX IF NOT EXISTS idx_sessions_student ON tutor_sessions(student_id, started_at);

CREATE TABLE IF NOT EXISTS tutor_messages (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES tutor_sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('student','tutor','teacher','system')),
  content TEXT NOT NULL,
  meta_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tutor_messages_session ON tutor_messages(session_id, created_at);

CREATE TABLE IF NOT EXISTS attendance (
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('present','absent','late','excused')),
  note TEXT,
  PRIMARY KEY (student_id, date)
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id),
  recipient_id TEXT NOT NULL REFERENCES users(id),
  student_id TEXT REFERENCES users(id),
  subject TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  translated_body TEXT,
  source_locale TEXT NOT NULL DEFAULT 'en',
  target_locale TEXT,
  ai_assisted INTEGER NOT NULL DEFAULT 0,
  -- 1 when the reader asked for the translation, rather than the sender sending one.
  reader_translated INTEGER NOT NULL DEFAULT 0,
  read_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_recipient ON messages(recipient_id, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id, created_at);

CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id),
  audience TEXT NOT NULL CHECK (audience IN ('all','parents','teachers','students')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  translations_json TEXT NOT NULL DEFAULT '{}',
  published_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  starts_at TEXT NOT NULL,
  ends_at TEXT,
  location TEXT,
  audience TEXT NOT NULL DEFAULT 'all'
);

CREATE TABLE IF NOT EXISTS safety_alerts (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id TEXT REFERENCES tutor_sessions(id) ON DELETE SET NULL,
  category TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('low','high')),
  excerpt TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('open','acknowledged','resolved')) DEFAULT 'open',
  created_at TEXT NOT NULL,
  handled_by TEXT REFERENCES users(id),
  handled_at TEXT,
  notes TEXT
);
CREATE INDEX IF NOT EXISTS idx_alerts_school ON safety_alerts(school_id, status, severity);

CREATE TABLE IF NOT EXISTS ai_audit_log (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  actor_id TEXT,
  actor_role TEXT,
  feature TEXT NOT NULL,
  provider TEXT NOT NULL,
  model TEXT,
  status TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  flags_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_school ON ai_audit_log(school_id, created_at);

CREATE TABLE IF NOT EXISTS consents (
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scope TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('granted','revoked')),
  updated_by TEXT REFERENCES users(id),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (student_id, scope)
);

CREATE TABLE IF NOT EXISTS interventions (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tier INTEGER NOT NULL CHECK (tier IN (1,2,3)),
  goal TEXT NOT NULL,
  strategy TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active','monitoring','closed')) DEFAULT 'active',
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_interventions_student ON interventions(student_id, status);

CREATE TABLE IF NOT EXISTS behavior_incidents (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  description TEXT NOT NULL,
  recorded_by TEXT NOT NULL REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_incidents_student ON behavior_incidents(student_id, date);

CREATE TABLE IF NOT EXISTS absence_reports (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  reason TEXT NOT NULL,
  reported_by TEXT NOT NULL REFERENCES users(id),
  status TEXT NOT NULL CHECK (status IN ('pending','approved')) DEFAULT 'pending',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_literacy_progress (
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  completed_at TEXT NOT NULL,
  PRIMARY KEY (student_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS approved_tools (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  purpose TEXT NOT NULL,
  data_shared TEXT NOT NULL DEFAULT '',
  vendor_url TEXT,
  status TEXT NOT NULL CHECK (status IN ('approved','under_review','retired')) DEFAULT 'approved',
  notes TEXT,
  added_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_approved_tools_school ON approved_tools(school_id, status);

CREATE TABLE IF NOT EXISTS agent_runs (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  agent TEXT NOT NULL,
  actor_id TEXT NOT NULL REFERENCES users(id),
  actor_role TEXT NOT NULL,
  -- What the person typed to start the run, with personal details taken out.
  goal TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  -- The ids of the class, assignment or student the run works on.
  target_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL CHECK (status IN ('running','needs_approval','done','failed')) DEFAULT 'running',
  provider TEXT NOT NULL DEFAULT '',
  model TEXT,
  -- The tools the run may call, by rule, in the agent's order.
  plan_json TEXT NOT NULL DEFAULT '{"tools":[]}',
  -- The Pi agent transcript: what the model has seen and written, as JSON.
  transcript_json TEXT NOT NULL DEFAULT '[]',
  -- Tool calls the model made that did not run; they count toward the run's tool budget.
  blocked_calls INTEGER NOT NULL DEFAULT 0,
  summary TEXT NOT NULL DEFAULT '',
  error TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_agent_runs_actor ON agent_runs(actor_id, created_at);

CREATE TABLE IF NOT EXISTS agent_steps (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES agent_runs(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  -- 'repair' is a second run of a tool, asked for by a check that failed.
  kind TEXT NOT NULL CHECK (kind IN ('tool','repair')),
  tool TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('done','skipped','failed','superseded')),
  provider TEXT NOT NULL DEFAULT '',
  model TEXT,
  fallback INTEGER NOT NULL DEFAULT 0,
  -- The notes the step was given: the person's, the model's note for the call, and what earlier steps produced.
  notes TEXT NOT NULL DEFAULT '',
  data_json TEXT,
  figures_json TEXT NOT NULL DEFAULT '{}',
  checks_json TEXT NOT NULL DEFAULT '[]',
  -- Why a step was skipped or failed.
  message TEXT NOT NULL DEFAULT '',
  started_at TEXT NOT NULL,
  ended_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_agent_steps_run ON agent_steps(run_id, position);

CREATE TABLE IF NOT EXISTS agent_actions (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES agent_runs(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  -- Exactly what would happen if a person approved it.
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('proposed','approved','rejected')) DEFAULT 'proposed',
  result_json TEXT,
  decided_by TEXT REFERENCES users(id),
  decided_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_agent_actions_run ON agent_actions(run_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_agent_actions_run_kind ON agent_actions(run_id, kind);

CREATE TABLE IF NOT EXISTS early_warning_reviews (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reviewer_id TEXT NOT NULL REFERENCES users(id),
  decision TEXT NOT NULL CHECK (decision IN ('no_action','action_taken')),
  reason TEXT NOT NULL,
  level_at_review TEXT NOT NULL CHECK (level_at_review IN ('watch','concern')),
  factors_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ew_reviews_student ON early_warning_reviews(student_id, created_at);

CREATE TABLE IF NOT EXISTS forms (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  audience TEXT NOT NULL CHECK (audience IN ('school','grade','class')),
  grade_level INTEGER,
  class_id TEXT REFERENCES classes(id) ON DELETE CASCADE,
  due_date TEXT NOT NULL,
  fields_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL CHECK (status IN ('draft','published','closed')) DEFAULT 'draft',
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  published_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_forms_school ON forms(school_id, status);

CREATE TABLE IF NOT EXISTS form_responses (
  id TEXT PRIMARY KEY,
  form_id TEXT NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  answers_json TEXT NOT NULL DEFAULT '{}',
  signed_name TEXT NOT NULL,
  signed_at TEXT NOT NULL,
  UNIQUE (form_id, student_id, parent_id)
);
CREATE INDEX IF NOT EXISTS idx_form_responses_form ON form_responses(form_id);
`;
