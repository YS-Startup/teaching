"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { useLanguage } from "@/components/i18n/LanguageProvider";

/** Copy the text of a draft to the clipboard. */
export function CopyDraftButton({ text }: { text: string }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be refused; the text stays selectable on the page.
    }
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-line bg-surface px-2 text-sm text-ink hover:bg-surface-2"
    >
      {copied ? <Check aria-hidden="true" className="h-4 w-4 text-good" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
      {copied ? t("ai.copied") : t("ai.copy")}
    </button>
  );
}
