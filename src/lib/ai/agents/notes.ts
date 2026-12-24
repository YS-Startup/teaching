/**
 * The pure parts of an agent's run that sit outside the Pi agent loop: what
 * an earlier step passes on to the next tool, how a tool's notes are put
 * together, and the deterministic summary the offline model ends a run with.
 */

/** The longest note the model may give one tool call. */
export const TOOL_NOTE_MAX = 200;
/** The longest notes a tool of the hundred takes. */
export const NOTES_LIMIT = 1000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** One value as a line of text. */
function plain(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "是" : "否";
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(plain).filter(Boolean).join("；");
  return Object.entries(value)
    .map(([key, entry]) => `${key}=${plain(entry)}`)
    .join("，");
}

/**
 * What an earlier draft says, in a few lines, so that the next step can
 * build on it. The note about what to check is left out: it is about the
 * earlier draft, not about this one.
 */
export function digest(data: unknown, max = 400): string {
  if (!isRecord(data)) return "";
  const lines = Object.entries(data)
    .filter(([key]) => key !== "checkNote")
    .map(([key, value]) => ({ key, text: plain(value) }))
    .filter((line) => line.text !== "")
    .map((line) => `${line.key}：${line.text}`);
  const text = lines.join("\n");
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

/** The text passed from earlier steps to this one. */
export function carryText(parts: readonly { tool: string; data: unknown }[]): string {
  return parts
    .map((part) => {
      const text = digest(part.data);
      return text ? `【前面步骤 ${part.tool} 的草稿要点】\n${text}` : "";
    })
    .filter(Boolean)
    .join("\n");
}

/**
 * The notes one step is given, within a length: what the person typed, then
 * the note the model gave this tool call, then what earlier steps produced.
 * The person's own words come first and are never cut to make room for the
 * rest; the model's note and the carried text share what is left.
 */
export function composeNotes(person: string, toolNote: string, carry: string, limit = NOTES_LIMIT): string {
  const own = person.trim().slice(0, limit);
  const room = Math.max(0, limit - own.length - 1);
  const rest = [toolNote.trim(), carry.trim()].filter(Boolean).join("\n").slice(0, room);
  return [own, rest].filter(Boolean).join("\n");
}

export interface SummaryStep {
  tool: string;
  /** "done" for a draft that stands, including one a correction replaced; "skipped" for a step that was not run. */
  status: string;
}

/**
 * The summary the offline model writes when the run has finished: what was
 * drafted, what was not run, what needs a person's eye. `label` gives a
 * tool its name in the language of the school's system.
 */
export function summarizeRun(
  steps: readonly SummaryStep[],
  issues: number,
  proposals: number,
  label: (tool: string) => string,
): string {
  const done = steps.filter((entry) => entry.status === "done");
  const skipped = steps.length - done.length;
  const parts = [
    done.length > 0 ? `本次运行完成 ${done.length} 步：${done.map((entry) => label(entry.tool)).join("、")}。` : "本次运行没有完成任何一步。",
  ];
  if (skipped > 0) parts.push(`有 ${skipped} 步没有执行。`);
  parts.push(issues > 0 ? `有 ${issues} 处需要您核对。` : "各项检查均通过。");
  if (proposals > 0) parts.push(`有 ${proposals} 项操作等待您决定。`);
  return parts.join("");
}
