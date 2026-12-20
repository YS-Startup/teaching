"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import type { FormStatus } from "@/lib/types";

/** Publish or close a form, and remind the families who have not answered. */
export function FormActions({ formId, status }: { formId: string; status: FormStatus }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function call(path: string, method: string, body?: unknown): Promise<Record<string, unknown> | null> {
    setBusy(true);
    setError(null);
    setSaved(null);
    try {
      const response = await fetch(path, {
        method,
        headers: body === undefined ? undefined : { "content-type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const payload = (await response.json().catch(() => null)) as
        | { error?: { message?: string }; sent?: number }
        | null;
      if (!response.ok) {
        setError(payload?.error?.message ?? t("error.generic"));
        return null;
      }
      router.refresh();
      return (payload ?? {}) as Record<string, unknown>;
    } catch {
      setError(t("error.generic"));
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(next: FormStatus) {
    const result = await call(`/api/forms/${encodeURIComponent(formId)}`, "PATCH", { status: next });
    if (result) setSaved(t("forms.statusSaved"));
  }

  async function remind() {
    const result = await call(`/api/forms/${encodeURIComponent(formId)}/remind`, "POST");
    if (result) setSaved(t("forms.reminded", { count: Number(result.sent ?? 0) }));
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {status !== "published" ? (
        <Button size="sm" disabled={busy} onClick={() => changeStatus("published")}>
          {t("forms.publish")}
        </Button>
      ) : null}
      {status !== "closed" ? (
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => changeStatus("closed")}>
          {t("forms.close")}
        </Button>
      ) : null}
      {status === "published" ? (
        <Button size="sm" variant="secondary" disabled={busy} onClick={remind}>
          {t("forms.remind")}
        </Button>
      ) : null}
      {saved ? (
        <p role="status" className="text-sm text-good-ink">
          {saved}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
