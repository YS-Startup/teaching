"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";

/** Which provider and model wrote a draft, and whether the offline provider had to step in. */
export function ProviderNote({
  provider,
  model,
  fallback = false,
}: {
  provider: string;
  model: string;
  fallback?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <p className="text-sm text-ink-2">
      {t("ai.provider", { provider, model })}
      {fallback ? ` ${t("ai.fallback")}` : ""}
    </p>
  );
}
