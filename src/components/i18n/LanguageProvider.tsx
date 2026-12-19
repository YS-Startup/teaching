"use client";

import { createContext, useContext, type ReactNode } from "react";
import { t as translate, type Dict, type DictKey } from "@/lib/i18n/translate";
import type { Locale } from "@/lib/types";

interface LanguageValue {
  locale: Locale;
  dict: Dict;
  t: (key: DictKey, vars?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageValue | null>(null);

/** Gives client components the dictionary for the request's language. */
export function LanguageProvider({
  locale,
  dict,
  children,
}: {
  locale: Locale;
  dict: Dict;
  children: ReactNode;
}) {
  const value: LanguageValue = {
    locale,
    dict,
    t: (key, vars) => translate(dict, key, vars),
  };
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageValue {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useLanguage must be used inside LanguageProvider");
  return value;
}
