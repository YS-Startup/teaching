import { getDb } from "@/lib/db/connection";
import { redactPii } from "@/lib/ai/safety";
import { chineseGivenName } from "@/lib/domain/names";

/**
 * Taking names out of text other people wrote, before it is sent to a
 * provider. Several features need the same thing: the names of everyone in
 * the school, matched as whole words, in one pass.
 */

/** Takes the names out of text someone else wrote. */
export type NameScrubber = (text: string) => string;

function escapeForPattern(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Scripts written without spaces between words: a name has no word boundary around it there. */
const NO_BOUNDARY = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/**
 * Compile the names of a list of people into one pattern, so that the cost
 * does not grow with the size of the school. Every part of a name is
 * matched: a person whose first name may stay is reduced to that first name
 * ("Sofia Martinez" becomes "Sofia"); anyone else becomes "[name]", surname
 * and given name alike. `overrides` gives a whole name its own replacement,
 * such as "the teacher".
 */
export function nameScrubber(
  people: { name: string; keepFirst: boolean }[],
  overrides: Map<string, string> = new Map(),
): NameScrubber {
  const replacements = new Map<string, string>();
  for (const person of people) {
    const full = person.name.trim().replace(/\s+/g, " ").toLowerCase();
    const own = overrides.get(full);
    const chinese = chineseGivenName(person.name);
    if (chinese) {
      // Every spelling of a Chinese name: as stored, without spaces, and the given name alone.
      for (const spelling of [full, person.name.replace(/\s+/g, "").toLowerCase(), chinese]) {
        if (!replacements.has(spelling)) replacements.set(spelling, own ?? (person.keepFirst ? chinese : "[name]"));
      }
      continue;
    }
    const parts = person.name.trim().split(/\s+/).filter((part) => part.length > 1);
    if (parts.length === 0) continue;
    const [first, ...rest] = parts;
    if (!replacements.has(full)) {
      // A first name that is the whole name (one token) is not a name that may stay: only a
      // name with a part left out may be kept.
      const keep = person.keepFirst && first.toLowerCase() !== full;
      replacements.set(full, own ?? (keep ? first : "[name]"));
    }
    // A part of a name takes the whole name's replacement when it has one ("Mr. Okafor" becomes
    // "the teacher"), so that a role word reads the same wherever the name is used.
    for (const part of rest) {
      if (!replacements.has(part.toLowerCase())) replacements.set(part.toLowerCase(), own ?? "[name]");
    }
    if (!person.keepFirst && !replacements.has(first.toLowerCase())) {
      replacements.set(first.toLowerCase(), own ?? "[name]");
    }
  }
  // Longest first, so that a full name is matched before the parts it is made of.
  const alternatives = [...replacements.keys()]
    .sort((a, b) => b.length - a.length)
    .map((key) =>
      NO_BOUNDARY.test(key)
        ? escapeForPattern(key)
        : `(?<![\\p{L}\\p{N}])${escapeForPattern(key)}(?![\\p{L}\\p{N}])`,
    );
  if (alternatives.length === 0) return (text) => text;
  const pattern = new RegExp(`(?:${alternatives.join("|")})`, "giu");
  return (text) => text.replace(pattern, (match) => replacements.get(match.toLowerCase()) ?? "[name]");
}

/** Every name in the school, with one person's first name kept. */
export function schoolScrubber(
  schoolId: string,
  keepFirstOf: string | null = null,
  overrides?: Map<string, string>,
): NameScrubber {
  const rows = getDb()
    .prepare("SELECT id, name FROM users WHERE school_id = ?")
    .all(schoolId) as unknown as { id: string; name: string }[];
  return nameScrubber(
    rows.map((row) => ({ name: row.name, keepFirst: row.id === keepFirstOf })),
    overrides,
  );
}

/**
 * A local phone number written without an area code ("555-0142"). The safety
 * check asks for an area code so that it never redacts a sum or a date, so
 * these are covered here.
 */
export const LOCAL_PHONE = /(?<![\d-])\d{3}[-.\s]\d{4}(?![\d-])/g;

/**
 * Text a model wrote (a tool-call note, a summary, the assistant's text in
 * the stored transcript) made safe to keep and pass on: contact details and
 * every name in the school are taken out, except that one person's first name
 * may stay. The same redaction as a person's own text.
 */
export function modelTextScrubber(schoolId: string, keepFirstOf: string | null = null): (text: string) => string {
  const scrub = schoolScrubber(schoolId, keepFirstOf);
  return (text) => scrub(redactPii(text).text).replace(LOCAL_PHONE, "[phone number]");
}

/** Text from a family or a student, ready to be sent: details removed, one line, capped. */
export function cleanText(text: string, scrub: NameScrubber, max: number): string {
  return scrub(redactPii(text).text.replace(LOCAL_PHONE, "[phone number]"))
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}
