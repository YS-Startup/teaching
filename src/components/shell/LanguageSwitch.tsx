"use client";

import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/lib/types";

const COOKIE = "bp_locale";

/** Switch the interface language. Saves a cookie, and the user's preference when signed in. */
export function LanguageSwitch() {
  const { locale, t } = useLanguage();
  const router = useRouter();

  async function onChange(next: Locale) {
    document.cookie = `${COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale: next }),
    }).catch(() => undefined);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="language" className="sr-only">
        {t("common.language")}
      </label>
      <select
        id="language"
        value={locale}
        onChange={(event) => onChange(event.target.value as Locale)}
        className="min-h-11 rounded-md border border-line bg-surface px-2 py-1 text-sm text-ink"
      >
        {LOCALES.map((code) => (
          <option key={code} value={code}>
            {LOCALE_NAMES[code]}
          </option>
        ))}
      </select>
    </div>
  );
}
