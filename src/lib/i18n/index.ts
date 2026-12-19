import { cookies } from "next/headers";
import { isLocale, LOCALES, type Locale } from "@/lib/types";

export const LOCALE_COOKIE = "bp_locale";
export { DICTIONARIES, dictionaryFor, localized, t } from "./translate";
export type { Dict, DictKey } from "./translate";

/** The locale for the current request: cookie first, then the user's preference. */
export async function getRequestLocale(userLocale?: Locale | null): Promise<Locale> {
  const store = await cookies();
  const cookie = store.get(LOCALE_COOKIE)?.value;
  if (isLocale(cookie)) return cookie;
  if (userLocale && LOCALES.includes(userLocale)) return userLocale;
  return "en";
}
