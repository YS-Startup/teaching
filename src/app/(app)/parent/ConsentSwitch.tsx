"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";

/** Allow or stop the AI study partner for one child. */
export function ConsentSwitch({ studentId, granted }: { studentId: string; granted: boolean }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  async function set(next: boolean) {
    setBusy(true);
    setSaved(false);
    await fetch("/api/parent/consent", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ studentId, granted: next }),
    }).catch(() => undefined);
    setBusy(false);
    setSaved(true);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div role="group" aria-label={t("parent.consent")} className="inline-flex rounded-md border border-line">
        <button
          type="button"
          onClick={() => set(true)}
          disabled={busy}
          aria-pressed={granted}
          className={`min-h-11 rounded-l-md px-4 py-2 text-sm font-medium ${
            granted ? "bg-brand text-white" : "bg-surface text-ink hover:bg-surface-2"
          }`}
        >
          {t("status.granted")}
        </button>
        <button
          type="button"
          onClick={() => set(false)}
          disabled={busy}
          aria-pressed={!granted}
          className={`min-h-11 rounded-r-md px-4 py-2 text-sm font-medium ${
            !granted ? "bg-brand text-white" : "bg-surface text-ink hover:bg-surface-2"
          }`}
        >
          {t("status.revoked")}
        </button>
      </div>
      {saved ? (
        <p role="status" className="text-sm text-good-ink">
          {t("parent.consentSaved")}
        </p>
      ) : null}
    </div>
  );
}
