import { getDb, newId, nowIso } from "@/lib/db/connection";
import { ValidationError } from "./school";
import type { Audience, Locale, Role, User } from "@/lib/types";

export interface AnnouncementView {
  id: string;
  title: string;
  body: string;
  authorName: string;
  audience: Audience;
  publishedAt: string;
  translations: Partial<Record<Locale, { title: string; body: string }>>;
}

export interface EventView {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  location: string | null;
  audience: string;
}

export function audienceFor(role: Role): Audience {
  if (role === "parent") return "parents";
  if (role === "teacher") return "teachers";
  if (role === "student") return "students";
  return "all";
}

export function listAnnouncements(schoolId: string, role: Role, limit = 10): AnnouncementView[] {
  const rows = getDb()
    .prepare(
      `SELECT a.id, a.title, a.body, a.audience, a.published_at, a.translations_json, u.name AS author_name
       FROM announcements a JOIN users u ON u.id = a.author_id
       WHERE a.school_id = ? AND (a.audience = 'all' OR a.audience = ?)
       ORDER BY a.published_at DESC LIMIT ?`,
    )
    .all(schoolId, audienceFor(role), limit) as unknown as {
    id: string;
    title: string;
    body: string;
    audience: Audience;
    published_at: string;
    translations_json: string;
    author_name: string;
  }[];
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body,
    authorName: row.author_name,
    audience: row.audience,
    publishedAt: row.published_at,
    translations: JSON.parse(row.translations_json) as AnnouncementView["translations"],
  }));
}

/** Announcements for a family: those addressed to everyone or to parents. */
export function listFamilyAnnouncements(schoolId: string, limit = 10): AnnouncementView[] {
  const rows = getDb()
    .prepare(
      `SELECT a.id, a.title, a.body, a.audience, a.published_at, a.translations_json, u.name AS author_name
       FROM announcements a JOIN users u ON u.id = a.author_id
       WHERE a.school_id = ? AND a.audience IN ('all', 'parents')
       ORDER BY a.published_at DESC LIMIT ?`,
    )
    .all(schoolId, limit) as unknown as {
    id: string;
    title: string;
    body: string;
    audience: Audience;
    published_at: string;
    translations_json: string;
    author_name: string;
  }[];
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    body: row.body,
    authorName: row.author_name,
    audience: row.audience,
    publishedAt: row.published_at,
    translations: JSON.parse(row.translations_json) as AnnouncementView["translations"],
  }));
}

export function listEvents(schoolId: string, limit = 8): EventView[] {
  const rows = getDb()
    .prepare(
      "SELECT id, title, starts_at, ends_at, location, audience FROM events WHERE school_id = ? ORDER BY starts_at LIMIT ?",
    )
    .all(schoolId, limit) as unknown as {
    id: string;
    title: string;
    starts_at: string;
    ends_at: string | null;
    location: string | null;
    audience: string;
  }[];
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    location: row.location,
    audience: row.audience,
  }));
}

export interface PublishAnnouncementInput {
  audience: Audience;
  title: string;
  body: string;
  translations?: Partial<Record<Locale, { title: string; body: string }>>;
}

export function publishAnnouncement(author: User, input: PublishAnnouncementInput): { id: string } {
  if (!input.title?.trim() || !input.body?.trim()) {
    throw new ValidationError("A title and a message are required.");
  }
  const id = newId("ann");
  getDb()
    .prepare(
      "INSERT INTO announcements (id, school_id, author_id, audience, title, body, translations_json, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    )
    .run(
      id,
      author.schoolId,
      author.id,
      input.audience,
      input.title.trim(),
      input.body.trim(),
      JSON.stringify(input.translations ?? {}),
      nowIso(),
    );
  return { id };
}
