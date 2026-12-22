"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { SummaryList } from "@/components/ai/SummaryList";
import { DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { useAiCall } from "@/components/ai/useAiCall";
import type { ToolFamilySummaryDraft } from "@/lib/ai/features/tool-family-summary";

interface AiResponse {
  data: unknown;
  provider: string;
  model: string;
  fallback: boolean;
}

interface FormFields {
  name: string;
  purpose: string;
  dataShared: string;
}

function sameFields(a: FormFields, b: FormFields): boolean {
  return a.name === b.name && a.purpose === b.purpose && a.dataShared === b.dataShared;
}

/**
 * Drafts the family-facing wording of a tool from what the leader has typed in
 * the add-tool form. "Use this" fills the form's own fields; nothing is saved
 * until the leader saves the form.
 */
export function ToolFamilySummary({
  name,
  purpose,
  dataShared,
  onUse,
}: {
  name: string;
  purpose: string;
  dataShared: string;
  onUse: (draft: { purpose: string; dataShared: string }) => void;
}) {
  const { t } = useLanguage();
  const { busy, error, run } = useAiCall<AiResponse>();
  const [shown, setShown] = useState<{ fields: FormFields; response: AiResponse } | null>(null);
  // The fields the leader last filled from a draft, so the draft stays on
  // screen after it has been used and the form has changed to match it.
  const [used, setUsed] = useState<FormFields | null>(null);

  const fields: FormFields = { name, purpose, dataShared };
  const matches = shown ? sameFields(shown.fields, fields) || (used !== null && sameFields(used, fields)) : false;
  const result = shown && matches ? shown.response : null;
  const data = result ? (result.data as ToolFamilySummaryDraft) : null;
  const ready = name.trim().length >= 2 && purpose.trim().length >= 10;

  async function draft() {
    if (!ready) return;
    const response = await run("/api/leader/ai/tool-family-summary", { name, purpose, dataShared });
    if (response) {
      setUsed(null);
      setShown({ fields: { ...fields }, response });
    }
  }

  function use() {
    if (!data) return;
    setUsed({ name, purpose: data.purpose, dataShared: data.dataShared });
    onUse({ purpose: data.purpose, dataShared: data.dataShared });
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-2">{t("ai.tool_family_summary.intro")}</p>
      <Button variant="secondary" size="sm" onClick={() => void draft()} disabled={busy || !ready} aria-busy={busy}>
        {t("ai.tool_family_summary.button")}
      </Button>
      {ready ? null : <p className="text-sm text-ink-2">{t("ai.tool_family_summary.needFields")}</p>}
      {error ? (
        <p role="alert" className="text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}

      {result && data ? (
        <DraftPanel title={t("ai.tool_family_summary.title")} note={t("ai.tool_family_summary.note")}>
          <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
          <SummaryList title={t("ai.tool_family_summary.purpose")} items={[data.purpose]} />
          <SummaryList
            title={t("ai.tool_family_summary.dataShared")}
            items={[data.dataShared]}
            empty={t("ai.tool_family_summary.noData")}
          />
          <SummaryList title={t("ai.tool_family_summary.draftNote")} items={[data.note]} />
          <Button size="sm" onClick={use}>
            {t("ai.tool_family_summary.use")}
          </Button>
          <RateDraft feature="tool_family_summary" />
        </DraftPanel>
      ) : null}
    </div>
  );
}
