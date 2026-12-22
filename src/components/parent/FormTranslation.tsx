"use client";

import { useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";
import { AiLabel, Card, CardHeader } from "@/components/ui/Card";
import { DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { AiError } from "@/components/ai/SummaryList";
import { useAiCall } from "@/components/ai/useAiCall";
import type { FormTranslation as Translation } from "@/lib/ai/features/form-translation";

interface TranslationResult {
  data: Translation;
  provider: string;
  model: string;
  fallback: boolean;
}

/**
 * A form's title, description and field labels in the family's language,
 * shown beside the original on this page and labelled as a machine
 * translation. The family signs the original; nothing is stored here.
 */
export function FormTranslation({ formId, studentId }: { formId: string; studentId: string }) {
  const { t, locale } = useLanguage();
  const { busy, error, run } = useAiCall<TranslationResult>();
  // Held with the form and child it was made for, so a late reply is not shown under another form.
  const [shown, setShown] = useState<{ key: string; result: TranslationResult } | null>(null);
  const key = `${formId}|${studentId}`;

  async function translate() {
    const body = await run(`/api/parent/forms/${encodeURIComponent(formId)}/translate`, { studentId });
    if (body) setShown({ key, result: body });
  }

  const result = shown && shown.key === key ? shown.result : null;

  return (
    <Card>
      <CardHeader
        title={<span id="form-translation-heading">{t("ai.form_translation.title")}</span>}
        description={t("ai.form_translation.intro")}
      />
      <Button variant="secondary" onClick={() => void translate()} disabled={busy} aria-busy={busy}>
        {t("ai.form_translation.button")}
      </Button>
      <AiError message={error} />
      {result && !result.data.available ? (
        <p role="status" className="mt-3 text-sm text-ink-2">
          {t("ai.form_translation.unavailable")}
        </p>
      ) : null}
      {result && result.data.available ? (
        <div className="mt-3" lang={locale}>
          <DraftPanel title={t("ai.form_translation.title")} note={t("ai.form_translation.note")}>
            <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
            <p className="font-medium text-ink">
              <AiLabel>{t("common.machineTranslation")}</AiLabel> {result.data.title}
            </p>
            {result.data.description ? <p className="text-sm text-ink">{result.data.description}</p> : null}
            {result.data.fields.length > 0 ? (
              <div>
                <h3 className="text-sm font-medium text-ink">{t("ai.form_translation.fields")}</h3>
                <ul className="mt-1 list-disc pl-5 text-sm text-ink">
                  {result.data.fields.map((field) => (
                    <li key={field.id}>{field.label}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            <RateDraft feature="form_translation" />
          </DraftPanel>
        </div>
      ) : null}
    </Card>
  );
}
