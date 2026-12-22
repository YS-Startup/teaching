"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { SummaryList } from "@/components/ai/SummaryList";
import { DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { useAiCall } from "@/components/ai/useAiCall";
import type { PolicyStatementDraft } from "@/lib/ai/features/policy-statement";

interface AiResponse {
  data: unknown;
  provider: string;
  model: string;
  fallback: boolean;
}

/**
 * Rewrites the approved-use statement in plain language and lists what a family
 * would still not know from it. "Use this" replaces the statement field;
 * nothing is saved until the leader saves the policy.
 */
export function PolicyStatement({
  statement,
  onUse,
}: {
  statement: string;
  onUse: (text: string) => void;
}) {
  const { t } = useLanguage();
  const { busy, error, run } = useAiCall<AiResponse>();
  const [shown, setShown] = useState<{ statement: string; response: AiResponse } | null>(null);
  // The statement the leader last filled from a draft, so the draft stays on
  // screen after it has been used and the field has changed to match it.
  const [used, setUsed] = useState<string | null>(null);

  const matches = shown ? shown.statement === statement || used === statement : false;
  const result = shown && matches ? shown.response : null;
  const data = result ? (result.data as PolicyStatementDraft) : null;
  const ready = statement.trim().length > 0;

  async function draft() {
    if (!ready) return;
    const response = await run("/api/leader/ai/policy-statement", { statement });
    if (response) {
      setUsed(null);
      setShown({ statement, response });
    }
  }

  function use() {
    if (!data) return;
    setUsed(data.statement);
    onUse(data.statement);
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-2">{t("ai.policy_statement.intro")}</p>
      <Button variant="secondary" size="sm" onClick={() => void draft()} disabled={busy || !ready} aria-busy={busy}>
        {t("ai.policy_statement.button")}
      </Button>
      {ready ? null : <p className="text-sm text-ink-2">{t("ai.policy_statement.needStatement")}</p>}
      {error ? (
        <p role="alert" className="text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}

      {result && data ? (
        <DraftPanel title={t("ai.policy_statement.title")} note={t("ai.policy_statement.note")}>
          <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
          <p className="text-sm text-ink">{data.statement}</p>
          <SummaryList title={t("ai.policy_statement.changes")} items={data.changes} />
          <SummaryList title={t("ai.policy_statement.gaps")} items={data.gaps} />
          <Button size="sm" onClick={use}>
            {t("ai.policy_statement.use")}
          </Button>
          <RateDraft feature="policy_statement" />
        </DraftPanel>
      ) : null}
    </div>
  );
}
