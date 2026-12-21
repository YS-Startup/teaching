"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";

export interface AiCall<T> {
  busy: boolean;
  error: string | null;
  /** POST to an AI route. Resolves to the parsed body, or null when the call failed. */
  run: (url: string, payload?: unknown) => Promise<T | null>;
  clearError: () => void;
}

/**
 * Call an AI route and hold the loading and error state. Every result is a
 * draft: the component that uses this shows it for a person to review.
 */
export function useAiCall<T>(): AiCall<T> {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(url: string, payload?: unknown): Promise<T | null> {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: payload === undefined ? undefined : { "content-type": "application/json" },
        body: payload === undefined ? undefined : JSON.stringify(payload),
      });
      const body = (await response.json().catch(() => null)) as (T & { error?: { message?: string } }) | null;
      if (!response.ok || body === null) {
        setError(body?.error?.message ?? t("error.generic"));
        return null;
      }
      return body;
    } catch {
      setError(t("error.generic"));
      return null;
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, run, clearError: () => setError(null) };
}
