"use client";

import { useState } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { useLanguage } from "@/components/i18n/LanguageProvider";

/**
 * Two buttons under an AI draft: was it useful? The rating is recorded in
 * the audit log against the feature, so a leader can see which features
 * produce drafts people find unhelpful. It changes nothing about the draft.
 */
export function RateDraft({ feature }: { feature: string }) {
  const { t } = useLanguage();
  const [rated, setRated] = useState(false);
  const [busy, setBusy] = useState(false);

  async function rate(rating: "helpful" | "not_helpful") {
    setBusy(true);
    try {
      const response = await fetch("/api/ai/drafts/rate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ feature, rating }),
      });
      if (response.ok) setRated(true);
    } finally {
      setBusy(false);
    }
  }

  if (rated) {
    return (
      <p role="status" className="text-sm text-ink-2">
        {t("ai.rate.thanks")}
      </p>
    );
  }

  const button = "inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line bg-surface px-2 text-sm text-ink hover:bg-surface-2 disabled:opacity-60";
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-ink-2">
      <span>{t("ai.rate.question")}</span>
      <button type="button" onClick={() => void rate("helpful")} disabled={busy} className={button}>
        <ThumbsUp aria-hidden="true" className="h-4 w-4" />
        {t("ai.rate.helpful")}
      </button>
      <button type="button" onClick={() => void rate("not_helpful")} disabled={busy} className={button}>
        <ThumbsDown aria-hidden="true" className="h-4 w-4" />
        {t("ai.rate.notHelpful")}
      </button>
    </div>
  );
}
