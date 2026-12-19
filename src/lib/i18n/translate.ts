import type { Locale } from "@/lib/types";
import { en, type Dict, type DictKey } from "./dictionaries/en";
import { es } from "./dictionaries/es";
import { zh } from "./dictionaries/zh";

export const DICTIONARIES: Record<Locale, Dict> = { en, es, zh };
export type { Dict, DictKey } from "./dictionaries/en";

/** Replace `{name}` placeholders. Missing keys fall back to English, then to the key. */
export function t(dict: Dict, key: DictKey, vars: Record<string, string | number> = {}): string {
  let text: string = dict[key] || en[key] || key;
  for (const [name, value] of Object.entries(vars)) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}

export function dictionaryFor(locale: Locale): Dict {
  return DICTIONARIES[locale] ?? en;
}

/** Pick the best available translation for a passage. */
export function localized<T>(locale: Locale, english: T, translations: Partial<Record<Locale, T>>): T {
  return translations[locale] ?? english;
}
