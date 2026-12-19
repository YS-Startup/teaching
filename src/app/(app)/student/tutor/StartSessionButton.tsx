"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";

/** Opens a tutor session in a space, then goes to the conversation. */
export function StartSessionButton({ spaceId, disabled }: { spaceId: string; disabled?: boolean }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/tutor/sessions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ spaceId }),
      });
      const body = (await response.json()) as { sessionId?: string; error?: { message?: string } };
      if (!response.ok || !body.sessionId) {
        setError(body.error?.message ?? t("error.generic"));
        setBusy(false);
        return;
      }
      router.push(`/student/tutor/${body.sessionId}`);
    } catch {
      setError(t("error.generic"));
      setBusy(false);
    }
  }

  return (
    <div>
      <Button onClick={start} disabled={busy || disabled} aria-busy={busy} size="sm">
        {t("tutor.start")}
      </Button>
      {error ? (
        <p role="alert" className="mt-2 text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
