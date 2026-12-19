"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";

/** Turn a school message or term into plain language, in the family's language. */
export function ExplainButton({ text }: { text: string }) {
  const { t } = useLanguage();
  const [result, setResult] = useState<{ explanation: string; examples: string[]; questionsToAsk: string[] } | null>(null);
  const [busy, setBusy] = useState(false);

  async function explain() {
    setBusy(true);
    try {
      const response = await fetch("/api/parent/explain", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (response.ok) {
        const body = (await response.json()) as { data: { explanation: string; examples: string[]; questionsToAsk: string[] } };
        setResult(body.data);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-2">
      <Button variant="ghost" size="sm" onClick={explain} disabled={busy} aria-busy={busy} aria-expanded={Boolean(result)}>
        {t("parent.explain")}
      </Button>
      {result ? (
        <div className="mt-2 rounded-md border border-line bg-surface-2 p-3 text-sm" role="status">
          <p className="font-medium text-ink">{t("parent.explainTitle")}</p>
          <p className="mt-1 text-ink">{result.explanation}</p>
          {result.examples.length > 0 ? (
            <ul className="mt-2 list-disc pl-5 text-ink-2">
              {result.examples.map((example) => (
                <li key={example}>{example}</li>
              ))}
            </ul>
          ) : null}
          {result.questionsToAsk.length > 0 ? (
            <>
              <p className="mt-2 font-medium text-ink">{t("parent.questionsToAsk")}</p>
              <ul className="mt-1 list-disc pl-5 text-ink-2">
                {result.questionsToAsk.map((question) => (
                  <li key={question}>{question}</li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
