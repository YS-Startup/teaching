"use client";

import { useId, useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field, describedBy } from "@/components/ui/Field";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { AiError, SummaryList } from "@/components/ai/SummaryList";
import { DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { useAiCall } from "@/components/ai/useAiCall";
import type { FormDraft as Draft, FormDraftField } from "@/lib/ai/features/form-draft";

/** What the route returns: the draft, the fields checked by the service, and which provider wrote it. */
interface FormDraftResult {
  data: Draft;
  fields: FormDraftField[];
  provider: string;
  model: string;
  fallback: boolean;
}

/** The draft with the description it was made from, so a late reply is not shown under another. */
interface ShownDraft {
  prompt: string;
  result: FormDraftResult;
}

/**
 * Drafts a form from a plain description. onUse fills the create-form
 * fields; nothing is created from here.
 */
export function FormDraft({
  onUse,
}: {
  onUse: (draft: {
    title: string;
    description: string;
    fields: { label: string; type: "text" | "checkbox"; required: boolean }[];
  }) => void;
}) {
  const { t } = useLanguage();
  const promptId = useId();
  const [prompt, setPrompt] = useState("");
  const { busy, error, run } = useAiCall<FormDraftResult>();
  const [shown, setShown] = useState<ShownDraft | null>(null);
  const [used, setUsed] = useState(false);
  const result = shown && shown.prompt === prompt ? shown.result : null;
  const hint = t("ai.form_draft.promptHint");

  const columns: Column<FormDraftField>[] = [
    { key: "label", header: t("ai.form_draft.fields"), render: (field) => field.label },
    {
      key: "type",
      header: t("ai.form_draft.type"),
      render: (field) => t(field.type === "checkbox" ? "ai.form_draft.type.checkbox" : "ai.form_draft.type.text"),
    },
    {
      key: "required",
      header: t("ai.form_draft.mustAnswer"),
      render: (field) => t(field.required ? "ai.form_draft.required" : "ai.form_draft.optional"),
    },
  ];

  async function submit(event: FormEvent) {
    event.preventDefault();
    const body = await run("/api/forms/ai/draft", { prompt });
    if (body) {
      setShown({ prompt, result: body });
      setUsed(false);
    }
  }

  function use() {
    if (!result) return;
    onUse({
      title: result.data.title,
      description: result.data.description,
      fields: result.fields.map((field) => ({ label: field.label, type: field.type, required: field.required })),
    });
    setUsed(true);
  }

  return (
    <form onSubmit={submit} className="mb-4 space-y-3 rounded-lg border border-line bg-surface p-4">
      <div>
        <p className="text-sm font-medium text-ink">{t("ai.form_draft.title")}</p>
        <p className="mt-1 text-sm text-ink-2">{t("ai.form_draft.intro")}</p>
      </div>

      <Field label={t("ai.form_draft.prompt")} htmlFor={promptId} hint={hint} required>
        <textarea
          id={promptId}
          rows={2}
          maxLength={1000}
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          disabled={busy}
          className={inputClasses}
          aria-describedby={describedBy(promptId, hint)}
          required
        />
      </Field>

      <Button type="submit" variant="secondary" size="sm" disabled={busy || prompt.trim().length < 10} aria-busy={busy}>
        {t("ai.form_draft.button")}
      </Button>
      <AiError message={error} />

      {result ? (
        <DraftPanel title={t("ai.form_draft.title")} note={t("ai.form_draft.note")}>
          <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
          <p className="font-medium text-ink">{result.data.title}</p>
          <p className="text-sm text-ink">{result.data.description}</p>
          <DataTable
            caption={t("ai.form_draft.fields")}
            columns={columns}
            rows={result.fields}
            rowKey={(field) => field.label}
            empty={<p className="text-sm text-ink-2">{t("ai.form_draft.noFields")}</p>}
          />
          <SummaryList title={t("ai.form_draft.check")} items={[result.data.teacherNote]} />
          <Button size="sm" onClick={use}>
            {t("ai.form_draft.use")}
          </Button>
          {used ? (
            <p role="status" className="text-sm text-good-ink">
              {t("ai.form_draft.used")}
            </p>
          ) : null}
          <RateDraft feature="form_draft" />
        </DraftPanel>
      ) : null}
    </form>
  );
}
