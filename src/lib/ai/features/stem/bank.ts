/**
 * What the offline answers of the maths and science tools share: a bank is a
 * list of entries, each identified by the words a teacher actually types,
 * and the reader that finds the entry for a topic or a question.
 *
 * A bank entry holds only what is sure: the usual structure of a kind of
 * problem, a formula with its conditions, a phenomenon with its principle.
 * The offline provider never works a problem out, because a wrong formula or
 * a wrong unit in a draft is worse than no draft at all.
 */

/** One entry of a bank: the words that identify it, and what it holds. */
export interface BankEntry<T> {
  /** A word or phrase of the topic. Matched in the order the entries are listed. */
  keys: readonly string[];
  value: T;
}

/** The text a draft echoes back, on one line and clipped, so a long paste does not fill the draft. */
export function clip(text: string, max = 120): string {
  const one = text.replace(/\s+/g, " ").trim();
  return one.length > max ? `${one.slice(0, max)}…` : one;
}

/**
 * The entry whose words best fit the text, or nothing when no entry matches.
 * An entry that matches more words, or longer ones, wins: “三角形的面积”
 * belongs to the area entry rather than to the angle entry it also mentions.
 * Two entries that fit equally well are told apart by the order of the bank.
 */
export function pick<T>(bank: readonly BankEntry<T>[], text: string): T | undefined {
  const haystack = text.trim().toLowerCase();
  if (haystack === "") return undefined;
  let best: T | undefined;
  let bestScore = 0;
  for (const entry of bank) {
    const score = entry.keys.reduce((sum, key) => sum + (haystack.includes(key.toLowerCase()) ? key.length : 0), 0);
    if (score > bestScore) {
      best = entry.value;
      bestScore = score;
    }
  }
  return best;
}

/** Does the text hold any of these words? */
export function holds(text: string, words: readonly string[]): boolean {
  const haystack = text.trim().toLowerCase();
  return words.some((word) => haystack.includes(word.toLowerCase()));
}

/** The words of a list, without the ones that repeat. */
export function distinct(words: readonly string[]): string[] {
  return [...new Set(words)];
}
