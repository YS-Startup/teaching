"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";

/** Open or pause a space for students. */
export function SpaceToggle({ spaceId, active }: { spaceId: string; active: boolean }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    await fetch(`/api/teacher/spaces/${spaceId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ active: !active }),
    }).catch(() => undefined);
    setBusy(false);
    router.refresh();
  }

  return (
    <Button variant="secondary" size="sm" onClick={toggle} disabled={busy} aria-busy={busy}>
      {active ? t("teacher.paused") : t("teacher.active")}
    </Button>
  );
}
