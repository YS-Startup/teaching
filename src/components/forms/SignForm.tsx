"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field, describedBy } from "@/components/ui/Field";
import type { FormAnswers } from "@/lib/services/forms";
import type { FormField } from "@/lib/types";

/**
 * Read a form and sign it. Typing a name and ticking the attestation is the
 * electronic signature; the server keeps the date of signature.
 */
export function SignForm({
  formId,
  studentId,
  studentName,
  fields,
  answers,
  signedName,
}: {
  formId: string;
  studentId: string;
  studentName: string;
  fields: FormField[];
  answers: FormAnswers;
  signedName: string;
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const [values, setValues] = useState<FormAnswers>(answers);
  const [name, setName] = useState(signedName);
  const [attested, setAttested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch(`/api/parent/forms/${encodeURIComponent(formId)}/respond`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ studentId, answers: values, signedName: name, attested }),
      });
      const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!response.ok) {
        setError(body?.error?.message ?? t("error.generic"));
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError(t("error.generic"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {fields.map((field) => {
        const id = `form-answer-${field.id}`;
        if (field.type === "checkbox") {
          return (
            <Field key={field.id} label={field.label} htmlFor={id} required={field.required}>
              <input
                id={id}
                type="checkbox"
                checked={values[field.id] === true}
                onChange={(event) => setValues({ ...values, [field.id]: event.target.checked })}
                className="h-5 w-5"
                required={field.required}
              />
            </Field>
          );
        }
        return (
          <Field key={field.id} label={field.label} htmlFor={id} required={field.required}>
            <textarea
              id={id}
              rows={2}
              maxLength={1000}
              value={typeof values[field.id] === "string" ? (values[field.id] as string) : ""}
              onChange={(event) => setValues({ ...values, [field.id]: event.target.value })}
              className={inputClasses}
              required={field.required}
            />
          </Field>
        );
      })}

      <Field
        label={t("forms.signedName")}
        htmlFor="form-signed-name"
        hint={t("forms.signedNameHint")}
        required
      >
        <input
          id="form-signed-name"
          value={name}
          maxLength={120}
          onChange={(event) => setName(event.target.value)}
          aria-describedby={describedBy("form-signed-name", t("forms.signedNameHint"))}
          className={inputClasses}
          required
        />
      </Field>

      <Field label={t("forms.attestFor", { child: studentName })} htmlFor="form-attest" required>
        <input
          id="form-attest"
          type="checkbox"
          checked={attested}
          onChange={(event) => setAttested(event.target.checked)}
          className="h-5 w-5"
          required
        />
      </Field>

      <Button type="submit" disabled={busy}>
        {t("forms.sign")}
      </Button>
      {saved ? (
        <p role="status" className="text-sm text-good-ink">
          {t("forms.submitted")}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}
    </form>
  );
}
