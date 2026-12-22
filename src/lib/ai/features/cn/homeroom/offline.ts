/**
 * What the offline answers of the homeroom features share: reading the topic
 * a person typed without trusting the payload, and finding the bank entry
 * whose keywords the topic names. Nothing here touches a network, a clock or
 * a random number, so the same payload always gives the same answer.
 */
import { asString } from "../shared";

/** The topic the person typed, trimmed, or a neutral stand-in when the payload holds none. */
export function topicOf(value: unknown): string {
  return asString(value).trim() || "本主题";
}

/** What a check note says when the offline answer could not read the notes the person typed. */
export const NOTES_UNUSED = "离线提供方无法使用您填写的备注。";

/** An entry of a bank of the topics this work is usually about. */
export interface BankEntry {
  /** The words that name this topic. */
  keys: readonly string[];
}

/**
 * The entry for a topic, or undefined when the bank holds none.
 *
 * A keyword inside the topic wins, and the longest keyword wins, so that
 * “网络安全” goes to the entry on the internet rather than to a general one
 * on safety. When several keywords are equally long, the one that comes last
 * in the topic wins: “暑假安全” is about safety, not about the end of term.
 * When the topic is itself part of a longer keyword (“溺水” for “防溺水”)
 * the shortest keyword that holds it wins, which is the most general entry
 * the topic fits.
 *
 * A keyword of one character is never matched. It names too much: “书” would
 * take “书法” to the rules on library books, “群” would take “群体” to the
 * lesson on online bullying, “菜” would take “种菜” to the cooking task. A
 * topic such as those gets the general answer, and the check note says so.
 */
export function pick<T extends BankEntry>(topic: string, bank: readonly T[]): T | undefined {
  let best: T | undefined;
  let bestLength = 0;
  let bestAt = -1;
  for (const entry of bank) {
    for (const key of entry.keys) {
      if (key.length < 2) continue;
      const at = topic.lastIndexOf(key);
      if (at < 0) continue;
      if (key.length > bestLength || (key.length === bestLength && at > bestAt)) {
        best = entry;
        bestLength = key.length;
        bestAt = at;
      }
    }
  }
  if (best || topic.length < 2) return best;
  for (const entry of bank) {
    for (const key of entry.keys) {
      if (key.length < 2) continue;
      if (key.includes(topic) && (!best || key.length < bestLength)) {
        best = entry;
        bestLength = key.length;
      }
    }
  }
  return best;
}
