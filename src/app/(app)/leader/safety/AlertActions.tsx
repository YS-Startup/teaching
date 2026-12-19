"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import type { AlertStatus } from "@/lib/types";

/** Acknowledge or resolve a safety alert, with a note for the record. */
export function AlertActions({ alertId, status }: { alertId: string; status: AlertStatus }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  async function act(action: "acknowledge" | "resolve") {
    setBusy(true);
    await fetch(`/api/leader/safety/${alertId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, notes }),
    }).catch(() => undefined);
    setBusy(false);
    router.refresh();
  }

  if (status === "resolved") return null;

  return (
    <div className="mt-3 space-y-2">
      <label htmlFor={`notes-${alertId}`} className="block text-sm font-medium text-ink">
        {t("leader.notes")} <span className="font-normal text-ink-2">({t("common.optional")})</span>
      </label>
      <input
        id={`notes-${alertId}`}
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        className={inputClasses}
      />
      <div className="flex flex-wrap gap-2">
        {status === "open" ? (
          <Button size="sm" variant="secondary" onClick={() => act("acknowledge")} disabled={busy}>
            {t("leader.acknowledge")}
          </Button>
        ) : null}
        <Button size="sm" onClick={() => act("resolve")} disabled={busy}>
          {t("leader.resolve")}
        </Button>
      </div>
    </div>
  );
}
