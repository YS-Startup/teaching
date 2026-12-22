import { lines } from "../shared";

/**
 * Reading the record a teacher typed into a China research tool: the notes
 * are the minutes of a meeting, a lesson observation, a teacher's own facts
 * or a self-check. The offline provider can only sort those lines by the
 * words they contain, so the helpers here change nothing but the shape of
 * the text: no line is rewritten, and none is added.
 */

/** The lines of a record, without the empty ones, the bullets and the numbering. */
export function recordLines(text: string): string[] {
  return lines(text)
    .map((line) => line.replace(/^[\s\-·•*、]+/, "").replace(/^[一二三四五六七八九十\d]+[、.．)）]\s*/, "").trim())
    .filter(Boolean);
}

/** Several record lines as one sentence, ending in a full stop. */
export function joinLines(parts: string[]): string {
  const joined = parts
    .map((part) => part.trim().replace(/[。；;，,、]+$/, ""))
    .filter(Boolean)
    .join("；");
  return joined ? `${joined}。` : "";
}
