import { getDb } from "@/lib/db/connection";
import { todayInZone } from "@/lib/domain/dates";
import type { CalendarEntry } from "@/lib/domain/calendar";
import { audienceFor } from "./announcements";
import { getSchool } from "./school";
import type { User } from "@/lib/types";

export class CalendarError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "CalendarError";
  }
}

interface EventRow {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string | null;
  location: string | null;
}

interface AssignmentRow {
  id: string;
  title: string;
  description: string;
  due_date: string;
  class_name: string;
  child_name: string | null;
}

function eventEntry(row: EventRow): CalendarEntry {
  const allDay = !row.starts_at.includes("T");
  return {
    uid: row.id,
    title: row.title,
    startsAt: row.starts_at,
    endsAt: allDay ? null : row.ends_at,
    allDay,
    location: row.location,
    description: null,
  };
}

/** A due date is an all-day item; the description says whose work it is. */
function assignmentEntry(row: AssignmentRow, childNames: string[] = []): CalendarEntry {
  const parts = [...childNames, row.class_name, row.description?.trim()].filter(
    (part): part is string => Boolean(part),
  );
  return {
    uid: row.id,
    title: row.title,
    startsAt: row.due_date,
    endsAt: null,
    allDay: true,
    location: null,
    description: parts.length > 0 ? parts.join(" · ") : null,
  };
}

/**
 * One entry per assignment, whatever the number of rows it came from: a parent
 * with two children in the same class gets two rows, and two VEVENTs sharing a
 * UID would make a calendar client drop one of the deadlines.
 */
function assignmentEntries(rows: AssignmentRow[]): CalendarEntry[] {
  const byAssignment = new Map<string, { row: AssignmentRow; childNames: Set<string> }>();
  for (const row of rows) {
    const group = byAssignment.get(row.id) ?? { row, childNames: new Set<string>() };
    if (row.child_name) group.childNames.add(row.child_name);
    byAssignment.set(row.id, group);
  }
  return [...byAssignment.values()].map((group) =>
    assignmentEntry(group.row, [...group.childNames].sort()),
  );
}

const EVENT_COLUMNS = "id, title, starts_at, ends_at, location";

/** School events the user may see that start today or later. */
function eventEntries(user: User, today: string): CalendarEntry[] {
  const rows = getDb()
    .prepare(
      `SELECT ${EVENT_COLUMNS} FROM events
       WHERE school_id = ? AND (audience = 'all' OR audience = ?) AND substr(starts_at, 1, 10) >= ?
       ORDER BY starts_at`,
    )
    .all(user.schoolId, audienceFor(user.role), today) as unknown as EventRow[];
  return rows.map(eventEntry);
}

const STUDENT_ASSIGNMENTS = `
  SELECT a.id, a.title, a.description, a.due_date, c.name AS class_name, NULL AS child_name
  FROM assignments a
  JOIN classes c ON c.id = a.class_id
  JOIN enrollments e ON e.class_id = a.class_id AND e.student_id = ?
  LEFT JOIN submissions s ON s.assignment_id = a.id AND s.student_id = ?
  WHERE a.status = 'published' AND (s.id IS NULL OR s.status = 'assigned')`;

const PARENT_ASSIGNMENTS = `
  SELECT a.id, a.title, a.description, a.due_date, c.name AS class_name, u.name AS child_name
  FROM guardian_links g
  JOIN users u ON u.id = g.student_id
  JOIN enrollments e ON e.student_id = g.student_id
  JOIN assignments a ON a.class_id = e.class_id
  JOIN classes c ON c.id = a.class_id
  LEFT JOIN submissions s ON s.assignment_id = a.id AND s.student_id = g.student_id
  WHERE g.parent_id = ? AND a.status = 'published' AND (s.id IS NULL OR s.status = 'assigned')`;

const TEACHER_ASSIGNMENTS = `
  SELECT a.id, a.title, a.description, a.due_date, c.name AS class_name, NULL AS child_name
  FROM assignments a
  JOIN classes c ON c.id = a.class_id
  WHERE c.teacher_id = ? AND a.status = 'published'`;

/**
 * Assignments the user may see, already filtered by ownership.
 * `dueFrom` keeps only work due today or later; `assignmentId` keeps one item.
 */
function assignmentRows(user: User, dueFrom: string | null, assignmentId: string | null): AssignmentRow[] {
  const db = getDb();
  if (user.role === "leader") return [];
  const base =
    user.role === "student" ? STUDENT_ASSIGNMENTS : user.role === "parent" ? PARENT_ASSIGNMENTS : TEACHER_ASSIGNMENTS;
  const params: string[] =
    user.role === "student" ? [user.id, user.id] : user.role === "parent" ? [user.id] : [user.id];

  let sql = base;
  if (dueFrom) {
    sql += " AND a.due_date >= ?";
    params.push(dueFrom);
  }
  if (assignmentId) {
    sql += " AND a.id = ?";
    params.push(assignmentId);
  }
  sql += " ORDER BY a.due_date, a.title";
  return db.prepare(sql).all(...params) as unknown as AssignmentRow[];
}

/**
 * The user's whole calendar: school events they may see plus the work that is
 * still open for them. The name is the school name; the time zone is the
 * school's own and is read by the caller from `getSchool`.
 */
export function calendarForUser(user: User): { name: string; entries: CalendarEntry[] } {
  const school = getSchool(user.schoolId);
  const today = todayInZone(school.timezone);
  return {
    name: school.name,
    entries: [...eventEntries(user, today), ...assignmentEntries(assignmentRows(user, today, null))],
  };
}

/**
 * One entry, or null when the item does not exist or the user may not see it,
 * so a 404 never reveals that someone else's item is there.
 */
export function calendarEntryForUser(
  user: User,
  kind: "event" | "assignment",
  id: string,
): CalendarEntry | null {
  if (kind === "event") {
    const row = getDb()
      .prepare(
        `SELECT ${EVENT_COLUMNS} FROM events
         WHERE id = ? AND school_id = ? AND (audience = 'all' OR audience = ?)`,
      )
      .get(id, user.schoolId, audienceFor(user.role)) as EventRow | undefined;
    return row ? eventEntry(row) : null;
  }
  if (typeof id !== "string" || id === "") return null;
  // Every linked child the assignment is still open for, so the file never
  // depends on which child the database happened to return first.
  const entries = assignmentEntries(assignmentRows(user, null, id));
  return entries.length > 0 ? entries[0] : null;
}
