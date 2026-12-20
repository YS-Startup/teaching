import { getDb, newId, nowIso, withTransaction } from "@/lib/db/connection";
import { formatDate, isIsoDate } from "@/lib/domain/dates";
import { dictionaryFor, t } from "@/lib/i18n/translate";
import { isLocale, type FormAudience, type FormField, type FormStatus, type User } from "@/lib/types";
import { sendMessage } from "./messages";

/**
 * School forms a family reads and signs: permission slips, emergency
 * contacts, anything that needs a parent's signature and a record of who
 * signed. Nothing here decides anything about a student; it keeps the form,
 * the signature and who has not answered yet.
 */
export class FormsError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "FormsError";
  }
}

const FORM_STATUSES: FormStatus[] = ["draft", "published", "closed"];
const AUDIENCES: FormAudience[] = ["school", "grade", "class"];
const MAX_FIELDS = 10;
const MAX_ANSWER = 1000;
const MAX_TITLE = 200;
const MAX_DESCRIPTION = 2000;
const MAX_FIELD_LABEL = 200;
const MAX_SIGNED_NAME = 120;

interface FormRow {
  id: string;
  school_id: string;
  title: string;
  description: string;
  audience: FormAudience;
  grade_level: number | null;
  class_id: string | null;
  due_date: string;
  fields_json: string;
  status: FormStatus;
  created_by: string;
  created_at: string;
  published_at: string | null;
}

interface StaffFormRow extends FormRow {
  created_by_name: string;
  class_name: string | null;
}

interface ExpectedStudent {
  id: string;
  name: string;
  grade_level: number | null;
}

export interface FormInput {
  title: string;
  description?: string;
  audience: string;
  gradeLevel?: number | null;
  classId?: string | null;
  dueDate: string;
  fields?: { label: string; type: string; required?: boolean }[];
  status?: string;
}

export interface StaffFormView {
  id: string;
  title: string;
  description: string;
  audience: FormAudience;
  gradeLevel: number | null;
  classId: string | null;
  className: string | null;
  dueDate: string;
  status: FormStatus;
  fieldCount: number;
  createdByName: string;
  createdAt: string;
  publishedAt: string | null;
  /** Students the form is addressed to. */
  expected: number;
  /** Distinct students with at least one signature. */
  responded: number;
}

export interface StaffFormStudent {
  id: string;
  name: string;
  grade: number | null;
  responded: boolean;
  signedName: string | null;
  signedAt: string | null;
  parentName: string | null;
}

export interface StaffFormDetail {
  form: Omit<StaffFormView, "expected" | "responded" | "fieldCount">;
  fields: FormField[];
  expected: number;
  responded: number;
  students: StaffFormStudent[];
}

export interface ParentFormEntry {
  formId: string;
  title: string;
  description: string;
  dueDate: string;
  status: FormStatus;
  studentId: string;
  studentName: string;
  responded: boolean;
  signedAt: string | null;
}

export interface FormAnswers {
  [fieldId: string]: string | boolean;
}

export interface ParentFormDetail {
  form: { id: string; title: string; description: string; dueDate: string; status: FormStatus };
  fields: FormField[];
  student: { id: string; name: string; gradeLevel: number | null };
  response: { answers: FormAnswers; signedName: string; signedAt: string } | null;
}

/* ------------------------------------------------------------------ helpers */

function requireStaff(actor: User): void {
  if (actor.role !== "leader" && actor.role !== "teacher") {
    throw new FormsError("forbidden", "Only an educator can manage forms.");
  }
}

function requiredText(value: unknown, max: number, label: string): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) throw new FormsError("invalid", `${label} is required.`);
  if (text.length > max) {
    throw new FormsError("invalid", `${label} must be ${max} characters or fewer.`);
  }
  return text;
}

function optionalText(value: unknown, max: number, label: string): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length > max) {
    throw new FormsError("invalid", `${label} must be ${max} characters or fewer.`);
  }
  return text;
}

/** The stored field list, read back defensively: a bad row must not break a page. */
function parseFields(json: string): FormField[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const fields: FormField[] = [];
  parsed.forEach((raw, index) => {
    if (!raw || typeof raw !== "object") return;
    const candidate = raw as Partial<FormField>;
    const label = typeof candidate.label === "string" ? candidate.label : "";
    if (!label) return;
    fields.push({
      id: typeof candidate.id === "string" && candidate.id ? candidate.id : `f${index + 1}`,
      label,
      type: candidate.type === "checkbox" ? "checkbox" : "text",
      required: candidate.required === true,
    });
  });
  return fields;
}

/** A new form's fields: ids are assigned in order, whatever the caller sent. */
function normalizeFields(value: unknown): FormField[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new FormsError("invalid", "Fields must be a list.");
  if (value.length > MAX_FIELDS) {
    throw new FormsError("invalid", `A form can have at most ${MAX_FIELDS} fields.`);
  }
  return value.map((raw, index) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new FormsError("invalid", `Field ${index + 1} is not a field.`);
    }
    const candidate = raw as { label?: unknown; type?: unknown; required?: unknown };
    const label = requiredText(candidate.label, MAX_FIELD_LABEL, `Field ${index + 1} label`);
    if (candidate.type !== "text" && candidate.type !== "checkbox") {
      throw new FormsError("invalid", "A field is either text or a tick box.");
    }
    return { id: `f${index + 1}`, label, type: candidate.type, required: candidate.required === true };
  });
}

/** Every student a form is addressed to. */
function expectedStudents(form: FormRow): ExpectedStudent[] {
  const db = getDb();
  if (form.audience === "class") {
    if (!form.class_id) return [];
    return db
      .prepare(
        `SELECT u.id, u.name, u.grade_level FROM users u
         JOIN enrollments e ON e.student_id = u.id
         WHERE e.class_id = ? AND u.role = 'student' ORDER BY u.name COLLATE NOCASE`,
      )
      .all(form.class_id) as unknown as ExpectedStudent[];
  }
  if (form.audience === "grade") {
    if (form.grade_level === null) return [];
    return db
      .prepare(
        `SELECT id, name, grade_level FROM users
         WHERE school_id = ? AND role = 'student' AND grade_level = ? ORDER BY name COLLATE NOCASE`,
      )
      .all(form.school_id, form.grade_level) as unknown as ExpectedStudent[];
  }
  return db
    .prepare(
      "SELECT id, name, grade_level FROM users WHERE school_id = ? AND role = 'student' ORDER BY name COLLATE NOCASE",
    )
    .all(form.school_id) as unknown as ExpectedStudent[];
}

/**
 * Distinct students in the audience who have signed. A student who signed and
 * then left the audience is not counted, so the summary and the table of
 * expected students always agree.
 */
function respondedCount(form: FormRow, expected: ExpectedStudent[]): number {
  const expectedIds = new Set(expected.map((student) => student.id));
  const rows = getDb()
    .prepare("SELECT DISTINCT student_id FROM form_responses WHERE form_id = ?")
    .all(form.id) as unknown as { student_id: string }[];
  return rows.filter((row) => expectedIds.has(row.student_id)).length;
}

function loadForm(schoolId: string, formId: string): FormRow | undefined {
  return getDb()
    .prepare("SELECT * FROM forms WHERE id = ? AND school_id = ?")
    .get(formId, schoolId) as unknown as FormRow | undefined;
}

/** The form a member of staff may manage, or undefined when it is not theirs. */
function loadManagedForm(actor: User, formId: string): FormRow | undefined {
  const form = loadForm(actor.schoolId, formId);
  if (!form) return undefined;
  if (actor.role === "teacher" && form.created_by !== actor.id) return undefined;
  return form;
}

function isLinked(parentId: string, studentId: string): boolean {
  return Boolean(
    getDb()
      .prepare("SELECT 1 AS ok FROM guardian_links WHERE parent_id = ? AND student_id = ?")
      .get(parentId, studentId),
  );
}

function toStaffView(row: StaffFormRow, expected: number, responded: number): StaffFormView {
  // Database rows have a null prototype; copy into a plain object so the value
  // can be passed to a page or a client component.
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    audience: row.audience,
    gradeLevel: row.grade_level,
    classId: row.class_id,
    className: row.class_name ?? null,
    dueDate: row.due_date,
    status: row.status,
    fieldCount: parseFields(row.fields_json).length,
    createdByName: row.created_by_name,
    createdAt: row.created_at,
    publishedAt: row.published_at,
    expected,
    responded,
  };
}

/* -------------------------------------------------------------------- staff */

/**
 * Create a form. A leader addresses the whole school or one grade; a teacher
 * addresses one of their own classes.
 */
export function createForm(actor: User, input: FormInput): { id: string } {
  requireStaff(actor);
  const title = requiredText(input.title, MAX_TITLE, "Title");
  const description = optionalText(input.description, MAX_DESCRIPTION, "Description");
  if (!isIsoDate(input.dueDate)) throw new FormsError("invalid", "Enter a due date as YYYY-MM-DD.");

  const audience = input.audience;
  if (!AUDIENCES.includes(audience as FormAudience)) {
    throw new FormsError("invalid", "Audience must be the whole school, one grade or one class.");
  }

  let gradeLevel: number | null = null;
  let classId: string | null = null;
  if (actor.role === "leader") {
    if (audience === "grade") {
      const grade = input.gradeLevel;
      if (typeof grade !== "number" || !Number.isInteger(grade) || grade < 1 || grade > 12) {
        throw new FormsError("invalid", "Choose the grade the form is for.");
      }
      gradeLevel = grade;
    } else if (audience !== "school") {
      throw new FormsError("invalid", "A school leader can send a form to the whole school or to one grade.");
    }
  } else {
    if (audience !== "class") {
      throw new FormsError("invalid", "A teacher can send a form to one of their own classes.");
    }
    classId = typeof input.classId === "string" ? input.classId.trim() : "";
    if (!classId) throw new FormsError("invalid", "Choose the class the form is for.");
    // A class the teacher does not teach is reported as missing, so its existence does not leak.
    const taught = getDb()
      .prepare("SELECT id FROM classes WHERE id = ? AND teacher_id = ? AND school_id = ?")
      .get(classId, actor.id, actor.schoolId);
    if (!taught) throw new FormsError("not_found", "Class not found.");
  }

  const status = input.status === undefined || input.status === null ? "draft" : input.status;
  if (status !== "draft" && status !== "published") {
    throw new FormsError("invalid", "A new form is either a draft or published.");
  }
  const fields = normalizeFields(input.fields);

  const id = newId("form");
  const now = nowIso();
  getDb()
    .prepare(
      `INSERT INTO forms (id, school_id, title, description, audience, grade_level, class_id, due_date, fields_json, status, created_by, created_at, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      actor.schoolId,
      title,
      description,
      audience,
      gradeLevel,
      classId,
      input.dueDate,
      JSON.stringify(fields),
      status,
      actor.id,
      now,
      status === "published" ? now : null,
    );
  return { id };
}

/** Publish or close a form. The creator or a leader; a teacher manages only their own. */
export function setFormStatus(actor: User, formId: string, status: string): { status: FormStatus } {
  requireStaff(actor);
  if (!FORM_STATUSES.includes(status as FormStatus)) {
    throw new FormsError("invalid", "Status must be draft, published or closed.");
  }
  const form = loadManagedForm(actor, formId);
  if (!form) throw new FormsError("not_found", "Form not found.");

  const next = status as FormStatus;
  // The first publication is kept as the date the form went out.
  const publishedAt = next === "published" ? (form.published_at ?? nowIso()) : form.published_at;
  getDb()
    .prepare("UPDATE forms SET status = ?, published_at = ? WHERE id = ? AND school_id = ?")
    .run(next, publishedAt, formId, actor.schoolId);
  return { status: next };
}

/** A leader sees every form in the school; a teacher sees the ones they created. */
export function listFormsForStaff(actor: User): StaffFormView[] {
  requireStaff(actor);
  const db = getDb();
  const rows = (
    actor.role === "leader"
      ? db
          .prepare(
            `SELECT f.*, u.name AS created_by_name, c.name AS class_name
             FROM forms f JOIN users u ON u.id = f.created_by LEFT JOIN classes c ON c.id = f.class_id
             WHERE f.school_id = ? ORDER BY f.due_date DESC, f.created_at DESC`,
          )
          .all(actor.schoolId)
      : db
          .prepare(
            `SELECT f.*, u.name AS created_by_name, c.name AS class_name
             FROM forms f JOIN users u ON u.id = f.created_by LEFT JOIN classes c ON c.id = f.class_id
             WHERE f.school_id = ? AND f.created_by = ? ORDER BY f.due_date DESC, f.created_at DESC`,
          )
          .all(actor.schoolId, actor.id)
  ) as unknown as StaffFormRow[];

  return rows.map((row) => {
    const expected = expectedStudents(row);
    return toStaffView(row, expected.length, respondedCount(row, expected));
  });
}

/** One form with its fields and one row per student it is addressed to. */
export function getFormForStaff(actor: User, formId: string): StaffFormDetail | null {
  if (actor.role !== "leader" && actor.role !== "teacher") return null;
  const db = getDb();
  const row = db
    .prepare(
      `SELECT f.*, u.name AS created_by_name, c.name AS class_name
       FROM forms f JOIN users u ON u.id = f.created_by LEFT JOIN classes c ON c.id = f.class_id
       WHERE f.id = ? AND f.school_id = ?`,
    )
    .get(formId, actor.schoolId) as unknown as StaffFormRow | undefined;
  if (!row) return null;
  if (actor.role === "teacher" && row.created_by !== actor.id) return null;

  const expected = expectedStudents(row);
  const responses = db
    .prepare(
      `SELECT r.student_id, r.signed_name, r.signed_at, p.name AS parent_name
       FROM form_responses r JOIN users p ON p.id = r.parent_id
       WHERE r.form_id = ? ORDER BY r.signed_at DESC, r.rowid DESC`,
    )
    .all(formId) as unknown as { student_id: string; signed_name: string; signed_at: string; parent_name: string }[];
  const latest = new Map<string, { signed_name: string; signed_at: string; parent_name: string }>();
  for (const response of responses) {
    if (!latest.has(response.student_id)) latest.set(response.student_id, response);
  }

  const guardians = db
    .prepare(
      `SELECT g.student_id, p.name AS parent_name FROM guardian_links g
       JOIN users p ON p.id = g.parent_id
       JOIN users st ON st.id = g.student_id
       WHERE st.school_id = ? ORDER BY p.name COLLATE NOCASE`,
    )
    .all(actor.schoolId) as unknown as { student_id: string; parent_name: string }[];
  const guardianNames = new Map<string, string[]>();
  for (const guardian of guardians) {
    guardianNames.set(guardian.student_id, [
      ...(guardianNames.get(guardian.student_id) ?? []),
      guardian.parent_name,
    ]);
  }

  const students: StaffFormStudent[] = expected.map((student) => {
    const response = latest.get(student.id);
    return {
      id: student.id,
      name: student.name,
      grade: student.grade_level,
      responded: Boolean(response),
      signedName: response?.signed_name ?? null,
      signedAt: response?.signed_at ?? null,
      parentName: response?.parent_name ?? guardianNames.get(student.id)?.join(", ") ?? null,
    };
  });

  return {
    form: {
      id: row.id,
      title: row.title,
      description: row.description,
      audience: row.audience,
      gradeLevel: row.grade_level,
      classId: row.class_id,
      className: row.class_name ?? null,
      dueDate: row.due_date,
      status: row.status,
      createdByName: row.created_by_name,
      createdAt: row.created_at,
      publishedAt: row.published_at,
    },
    fields: parseFields(row.fields_json),
    expected: expected.length,
    // Counted over the rows shown below, so a signature from a student who has
    // since left the audience cannot make the summary disagree with the table.
    responded: students.filter((student) => student.responded).length,
    students,
  };
}

/** One in-app message to each linked parent of every student who has not signed. */
export function sendFormReminders(actor: User, formId: string): { sent: number } {
  requireStaff(actor);
  const form = loadManagedForm(actor, formId);
  if (!form) throw new FormsError("not_found", "Form not found.");
  // A family can only open a published form, so a reminder about a draft or a
  // closed form would ask them to sign something they cannot read.
  if (form.status !== "published") {
    throw new FormsError("invalid", "Reminders can only be sent for a published form.");
  }

  const db = getDb();
  const answered = new Set(
    (
      db.prepare("SELECT DISTINCT student_id FROM form_responses WHERE form_id = ?").all(formId) as unknown as {
        student_id: string;
      }[]
    ).map((row) => row.student_id),
  );
  const sourceLocale = isLocale(actor.locale) ? actor.locale : "en";

  // All or nothing: a failure part-way through must not leave some families
  // reminded and others not.
  return withTransaction(() => {
    let sent = 0;
    for (const student of expectedStudents(form)) {
      if (answered.has(student.id)) continue;
      const parents = db
        .prepare(
          `SELECT p.id, p.locale FROM guardian_links g JOIN users p ON p.id = g.parent_id
           WHERE g.student_id = ? ORDER BY p.name COLLATE NOCASE`,
        )
        .all(student.id) as unknown as { id: string; locale: string }[];
      for (const parent of parents) {
        const path = `/parent/forms/${encodeURIComponent(form.id)}?studentId=${encodeURIComponent(student.id)}`;
        const targetLocale = isLocale(parent.locale) ? parent.locale : "en";
        const needsTranslation = targetLocale !== sourceLocale;
        sendMessage(actor, {
          recipientId: parent.id,
          studentId: student.id,
          subject: form.title,
          body: t(dictionaryFor(sourceLocale), "forms.reminderBody", {
            title: form.title,
            child: student.name,
            date: formatDate(form.due_date, sourceLocale),
            link: path,
          }),
          // The family reads the reminder in its own language; the message view
          // shows the translation when it is addressed to that locale.
          translatedBody: needsTranslation
            ? t(dictionaryFor(targetLocale), "forms.reminderBody", {
                title: form.title,
                child: student.name,
                date: formatDate(form.due_date, targetLocale),
                link: path,
              })
            : null,
          targetLocale: needsTranslation ? targetLocale : null,
        });
        sent += 1;
      }
    }
    return { sent };
  });
}

/**
 * One row per signed response. Every cell is quoted and any cell that a
 * spreadsheet would read as a formula is neutralised with a leading apostrophe.
 */
export function exportFormResponsesCsv(actor: User, formId: string): string {
  requireStaff(actor);
  const form = loadManagedForm(actor, formId);
  if (!form) throw new FormsError("not_found", "Form not found.");

  const fields = parseFields(form.fields_json);
  const rows = getDb()
    .prepare(
      `SELECT st.name AS student_name, st.grade_level, p.name AS parent_name, r.signed_name, r.signed_at, r.answers_json
       FROM form_responses r
       JOIN users st ON st.id = r.student_id
       JOIN users p ON p.id = r.parent_id
       WHERE r.form_id = ?
       ORDER BY st.name COLLATE NOCASE, p.name COLLATE NOCASE`,
    )
    .all(formId) as unknown as {
    student_name: string;
    grade_level: number | null;
    parent_name: string;
    signed_name: string;
    signed_at: string;
    answers_json: string;
  }[];

  const lines = [
    ["student", "grade", "parent", "signed_name", "signed_at", ...fields.map((field) => field.label)],
  ];
  for (const row of rows) {
    let answers: FormAnswers = {};
    try {
      const parsed = JSON.parse(row.answers_json) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) answers = parsed as FormAnswers;
    } catch {
      answers = {};
    }
    lines.push([
      row.student_name,
      row.grade_level === null ? "" : String(row.grade_level),
      row.parent_name,
      row.signed_name,
      row.signed_at,
      ...fields.map((field) => {
        const value = answers[field.id];
        if (field.type === "checkbox") return value === true ? "yes" : "no";
        return typeof value === "string" ? value : "";
      }),
    ]);
  }
  return `${lines.map((cells) => cells.map(csvCell).join(",")).join("\n")}\n`;
}

function csvCell(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

/* ------------------------------------------------------------------- family */

/**
 * The forms this family is asked to sign: one entry per child the form is
 * addressed to. A form that has been closed stays on the list once this parent
 * has signed it, so the signed record does not disappear.
 */
export function listFormsForParent(parent: User): ParentFormEntry[] {
  const db = getDb();
  const children = db
    .prepare(
      `SELECT u.id, u.name FROM users u
       JOIN guardian_links g ON g.student_id = u.id
       WHERE g.parent_id = ? ORDER BY u.name COLLATE NOCASE`,
    )
    .all(parent.id) as unknown as { id: string; name: string }[];
  if (children.length === 0) return [];

  const responses = db
    .prepare("SELECT form_id, student_id, signed_at FROM form_responses WHERE parent_id = ?")
    .all(parent.id) as unknown as { form_id: string; student_id: string; signed_at: string }[];
  const signed = new Map<string, string>();
  for (const response of responses) {
    signed.set(`${response.form_id}:${response.student_id}`, response.signed_at);
  }

  const forms = db
    .prepare("SELECT * FROM forms WHERE school_id = ? ORDER BY due_date DESC, created_at DESC")
    .all(parent.schoolId) as unknown as FormRow[];

  const entries: ParentFormEntry[] = [];
  for (const form of forms) {
    const audience = new Set(expectedStudents(form).map((student) => student.id));
    for (const child of children) {
      if (!audience.has(child.id)) continue;
      const signedAt = signed.get(`${form.id}:${child.id}`) ?? null;
      if (form.status !== "published" && !signedAt) continue;
      entries.push({
        formId: form.id,
        title: form.title,
        description: form.description,
        dueDate: form.due_date,
        status: form.status,
        studentId: child.id,
        studentName: child.name,
        responded: signedAt !== null,
        signedAt,
      });
    }
  }
  return entries;
}

/** The form as this parent may read it for one of their children, or null. */
export function getFormForParent(parent: User, formId: string, studentId: string): ParentFormDetail | null {
  if (!isLinked(parent.id, studentId)) return null;
  const db = getDb();
  const form = loadForm(parent.schoolId, formId);
  if (!form) return null;
  const student = db
    .prepare("SELECT id, name, grade_level FROM users WHERE id = ? AND role = 'student'")
    .get(studentId) as unknown as ExpectedStudent | undefined;
  if (!student) return null;
  if (!expectedStudents(form).some((candidate) => candidate.id === studentId)) return null;

  const row = db
    .prepare(
      "SELECT answers_json, signed_name, signed_at FROM form_responses WHERE form_id = ? AND student_id = ? AND parent_id = ?",
    )
    .get(formId, studentId, parent.id) as unknown as
    | { answers_json: string; signed_name: string; signed_at: string }
    | undefined;
  if (form.status !== "published" && !row) return null;

  let answers: FormAnswers = {};
  if (row) {
    try {
      const parsed = JSON.parse(row.answers_json) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) answers = parsed as FormAnswers;
    } catch {
      answers = {};
    }
  }

  return {
    form: {
      id: form.id,
      title: form.title,
      description: form.description,
      dueDate: form.due_date,
      status: form.status,
    },
    fields: parseFields(form.fields_json),
    student: { id: student.id, name: student.name, gradeLevel: student.grade_level },
    response: row ? { answers, signedName: row.signed_name, signedAt: row.signed_at } : null,
  };
}

function validateAnswers(fields: FormField[], answers: unknown): FormAnswers {
  if (fields.length === 0) return {};
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
    throw new FormsError("invalid", "Answers must be sent with the form.");
  }
  const source = answers as Record<string, unknown>;
  const clean: FormAnswers = {};
  for (const field of fields) {
    const raw = source[field.id];
    if (field.type === "checkbox") {
      const ticked = raw === true;
      if (field.required && !ticked) {
        throw new FormsError("invalid", `Tick "${field.label}" to continue.`);
      }
      clean[field.id] = ticked;
      continue;
    }
    const text = typeof raw === "string" ? raw.trim() : "";
    if (field.required && !text) throw new FormsError("invalid", `"${field.label}" is required.`);
    if (text.length > MAX_ANSWER) {
      throw new FormsError("invalid", `"${field.label}" must be ${MAX_ANSWER} characters or fewer.`);
    }
    clean[field.id] = text;
  }
  return clean;
}

/**
 * Sign a form for one child. Signing again replaces the answers and the
 * signature and moves the date of signature, so there is one record per
 * parent, child and form.
 */
export function submitFormResponse(
  parent: User,
  formId: string,
  studentId: string,
  answers: unknown,
  signedName: string,
  attested: unknown,
): { id: string; signedAt: string } {
  // A child of another family, or a form this family cannot see, is reported as
  // missing so that nothing about them leaks.
  if (!isLinked(parent.id, studentId)) throw new FormsError("not_found", "Form not found.");
  const form = loadForm(parent.schoolId, formId);
  if (!form) throw new FormsError("not_found", "Form not found.");
  if (!expectedStudents(form).some((student) => student.id === studentId)) {
    throw new FormsError("not_found", "Form not found.");
  }
  // A draft is reported as missing, exactly as a read of it would be, so signing
  // cannot reveal that an unpublished form exists for this child.
  if (form.status === "draft") throw new FormsError("not_found", "Form not found.");
  if (form.status !== "published") {
    throw new FormsError("form_closed", "This form is not accepting signatures.");
  }

  const fields = parseFields(form.fields_json);
  const clean = validateAnswers(fields, answers);
  if (attested !== true) {
    throw new FormsError("invalid", "Confirm that you are this child's parent or guardian.");
  }
  const name = typeof signedName === "string" ? signedName.trim() : "";
  if (name.length < 2 || name.length > MAX_SIGNED_NAME) {
    throw new FormsError("invalid", `Type your full name, between 2 and ${MAX_SIGNED_NAME} characters.`);
  }

  const now = nowIso();
  return withTransaction((db) => {
    db.prepare(
      `INSERT INTO form_responses (id, form_id, student_id, parent_id, answers_json, signed_name, signed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (form_id, student_id, parent_id) DO UPDATE SET
         answers_json = excluded.answers_json,
         signed_name = excluded.signed_name,
         signed_at = excluded.signed_at`,
    ).run(newId("fres"), formId, studentId, parent.id, JSON.stringify(clean), name, now);
    const row = db
      .prepare("SELECT id FROM form_responses WHERE form_id = ? AND student_id = ? AND parent_id = ?")
      .get(formId, studentId, parent.id) as { id: string };
    return { id: row.id, signedAt: now };
  });
}
