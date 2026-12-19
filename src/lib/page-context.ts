import { getRequestLocale } from "@/lib/i18n";
import { dictionaryFor, t as translate, type Dict, type DictKey } from "@/lib/i18n/translate";
import type { Locale, User } from "@/lib/types";

export interface PageContext {
  locale: Locale;
  dict: Dict;
  t: (key: DictKey, vars?: Record<string, string | number>) => string;
}

/** Language for a Server Component: cookie first, then the user's preference. */
export async function getPageContext(user: User): Promise<PageContext> {
  const locale = await getRequestLocale(user.locale);
  const dict = dictionaryFor(locale);
  return { locale, dict, t: (key, vars) => translate(dict, key, vars) };
}
