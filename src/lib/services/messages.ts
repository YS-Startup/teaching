import { getDb, newId, nowIso } from "@/lib/db/connection";
import { findUserById } from "@/lib/auth/user";
import { isLocale, type Locale, type Role, type User } from "@/lib/types";

export class MessageError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "MessageError";
  }
}

export interface MessageView {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: Role;
  recipientId: string;
  recipientName: string;
  studentId: string | null;
  studentName: string | null;
  subject: string;
  body: string;
  translatedBody: string | null;
  sourceLocale: Locale;
  targetLocale: Locale | null;
  aiAssisted: boolean;
  /** True when the reader asked for the translation, rather than the sender sending one. */
  readerTranslated: boolean;
  readAt: string | null;
  createdAt: string;
  isOwn: boolean;
}

interface MessageRow {
  id: string;
  sender_id: string;
  sender_name: string;
  sender_role: Role;
  recipient_id: string;
  recipient_name: string;
  student_id: string | null;
  student_name: string | null;
  subject: string;
  body: string;
  translated_body: string | null;
  source_locale: string;
  target_locale: string | null;
  ai_assisted: number;
  reader_translated: number;
  read_at: string | null;
  created_at: string;
}

const MESSAGE_SELECT = `
  SELECT m.*, s.name AS sender_name, s.role AS sender_role, r.name AS recipient_name, st.name AS student_name
  FROM messages m
  JOIN users s ON s.id = m.sender_id
  JOIN users r ON r.id = m.recipient_id
  LEFT JOIN users st ON st.id = m.student_id`;

function mapMessage(row: MessageRow, viewerId: string): MessageView {
  return {
    id: row.id,
    senderId: row.sender_id,
    senderName: row.sender_name,
    senderRole: row.sender_role,
    recipientId: row.recipient_id,
    recipientName: row.recipient_name,
    studentId: row.student_id,
    studentName: row.student_name,
    subject: row.subject,
    body: row.body,
    translatedBody: row.translated_body,
    sourceLocale: isLocale(row.source_locale) ? row.source_locale : "en",
    targetLocale: isLocale(row.target_locale) ? row.target_locale : null,
    aiAssisted: row.ai_assisted === 1,
    readerTranslated: row.reader_translated === 1,
    readAt: row.read_at,
    createdAt: row.created_at,
    isOwn: row.sender_id === viewerId,
  };
}

export function listMessages(user: User, limit = 50): MessageView[] {
  const rows = getDb()
    .prepare(
      `${MESSAGE_SELECT} WHERE m.sender_id = ? OR m.recipient_id = ? ORDER BY m.created_at DESC LIMIT ?`,
    )
    .all(user.id, user.id, limit) as unknown as MessageRow[];
  return rows.map((row) => mapMessage(row, user.id));
}

export function getMessage(user: User, messageId: string): MessageView | null {
  const row = getDb()
    .prepare(`${MESSAGE_SELECT} WHERE m.id = ? AND (m.sender_id = ? OR m.recipient_id = ?)`)
    .get(messageId, user.id, user.id) as MessageRow | undefined;
  return row ? mapMessage(row, user.id) : null;
}

/**
 * May `sender` message `recipientId` about `studentId`?
 * Teachers reach the parents of their own students; parents reach their own
 * children's teachers; leaders reach any teacher or parent in the school.
 */
export function canMessage(sender: User, recipientId: string, studentId: string | null): boolean {
  const db = getDb();
  const recipient = findUserById(recipientId);
  if (!recipient || recipient.schoolId !== sender.schoolId) return false;

  if (sender.role === "leader") {
    return recipient.role === "teacher" || recipient.role === "parent";
  }
  if (sender.role === "teacher") {
    if (recipient.role === "leader") return true;
    if (recipient.role !== "parent" || !studentId) return false;
    return Boolean(
      db
        .prepare(
          `SELECT 1 AS ok FROM guardian_links g
           JOIN enrollments e ON e.student_id = g.student_id
           JOIN classes c ON c.id = e.class_id
           WHERE g.parent_id = ? AND g.student_id = ? AND c.teacher_id = ?`,
        )
        .get(recipientId, studentId, sender.id),
    );
  }
  if (sender.role === "parent") {
    if (recipient.role === "leader") return true;
    if (recipient.role !== "teacher" || !studentId) return false;
    return Boolean(
      db
        .prepare(
          `SELECT 1 AS ok FROM guardian_links g
           JOIN enrollments e ON e.student_id = g.student_id
           JOIN classes c ON c.id = e.class_id
           WHERE g.parent_id = ? AND g.student_id = ? AND c.teacher_id = ?`,
        )
        .get(sender.id, studentId, recipientId),
    );
  }
  return false;
}

export interface Contact {
  id: string;
  name: string;
  role: Role;
  studentId: string | null;
  studentName: string | null;
  /** The language this person reads, so a draft for them is written in it. */
  locale: Locale;
}

export function listContacts(user: User): Contact[] {
  const db = getDb();
  const map = (
    rows: { id: string; name: string; role: Role; student_id: string | null; student_name: string | null; locale: string }[],
  ): Contact[] =>
    rows.map((row) => ({
      id: row.id,
      name: row.name,
      role: row.role,
      studentId: row.student_id,
      studentName: row.student_name,
      locale: isLocale(row.locale) ? row.locale : "en",
    }));

  if (user.role === "teacher") {
    return map(
      db
        .prepare(
          `SELECT DISTINCT p.id, p.name, p.role, p.locale, st.id AS student_id, st.name AS student_name
           FROM classes c
           JOIN enrollments e ON e.class_id = c.id
           JOIN users st ON st.id = e.student_id
           JOIN guardian_links g ON g.student_id = st.id
           JOIN users p ON p.id = g.parent_id
           WHERE c.teacher_id = ? ORDER BY st.name, p.name`,
        )
        .all(user.id) as never,
    );
  }
  if (user.role === "parent") {
    return map(
      db
        .prepare(
          `SELECT DISTINCT t.id, t.name, t.role, t.locale, st.id AS student_id, st.name AS student_name
           FROM guardian_links g
           JOIN users st ON st.id = g.student_id
           JOIN enrollments e ON e.student_id = st.id
           JOIN classes c ON c.id = e.class_id
           JOIN users t ON t.id = c.teacher_id
           WHERE g.parent_id = ? ORDER BY st.name, t.name`,
        )
        .all(user.id) as never,
    );
  }
  if (user.role === "leader") {
    return map(
      db
        .prepare(
          "SELECT id, name, role, locale, NULL AS student_id, NULL AS student_name FROM users WHERE school_id = ? AND role IN ('teacher','parent') ORDER BY role, name",
        )
        .all(user.schoolId) as never,
    );
  }
  return [];
}

export interface SendMessageInput {
  recipientId: string;
  studentId: string | null;
  subject: string;
  body: string;
  translatedBody?: string | null;
  targetLocale?: Locale | null;
  aiAssisted?: boolean;
  /** The language the body is written in, when it is not the sender's own. */
  bodyLocale?: Locale | null;
}

export function sendMessage(sender: User, input: SendMessageInput): { id: string } {
  if (!input.body?.trim()) throw new MessageError("invalid", "Write a message before sending.");
  if (!canMessage(sender, input.recipientId, input.studentId ?? null)) {
    throw new MessageError("forbidden", "You cannot message this person about this student.");
  }
  const id = newId("fam");
  getDb()
    .prepare(
      `INSERT INTO messages (id, school_id, sender_id, recipient_id, student_id, subject, body, translated_body, source_locale, target_locale, ai_assisted, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      sender.schoolId,
      sender.id,
      input.recipientId,
      input.studentId ?? null,
      input.subject?.trim() ?? "",
      input.body.trim().slice(0, 4000),
      input.translatedBody?.trim() || null,
      input.bodyLocale ?? sender.locale,
      input.targetLocale ?? null,
      input.aiAssisted ? 1 : 0,
      nowIso(),
    );
  return { id };
}

export function markRead(user: User, messageId: string): boolean {
  const result = getDb()
    .prepare("UPDATE messages SET read_at = ? WHERE id = ? AND recipient_id = ? AND read_at IS NULL")
    .run(nowIso(), messageId, user.id);
  return result.changes > 0;
}
