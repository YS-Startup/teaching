"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { addDays, todayISO } from "@/lib/domain/dates";
import { FormDraft } from "@/components/ai/FormDraft";

const MAX_FIELDS = 10;
const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

interface DraftField {
  key: number;
  label: string;
  type: "text" | "checkbox";
  required: boolean;
}

/**
 * Create a form. A leader addresses the whole school or one grade; a teacher
 * addresses one of their own classes. The form can be saved as a draft or
 * published straight away.
 */
export function CreateForm({
  role,
  classes,
}: {
  role: "leader" | "teacher";
  classes: { id: string; name: string }[];
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const statusRef = useRef<"draft" | "published">("draft");
  const nextKey = useRef(1);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [audience, setAudience] = useState(role === "leader" ? "school" : "class");
  const [gradeLevel, setGradeLevel] = useState(5);
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [dueDate, setDueDate] = useState(addDays(todayISO(), 7));
  const [fields, setFields] = useState<DraftField[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  // Focus follows the field list: a new field takes focus, and removing a field
  // leaves it on the button that adds one, never on the document body.
  const [focusKey, setFocusKey] = useState<number | null>(null);
  useEffect(() => {
    if (focusKey === null) return;
    document.getElementById(`form-field-label-${focusKey}`)?.focus();
    setFocusKey(null);
  }, [focusKey]);

  function addField() {
    if (fields.length >= MAX_FIELDS) return;
    const key = nextKey.current;
    nextKey.current += 1;
    setFields([...fields, { key, label: "", type: "text", required: false }]);
    setFocusKey(key);
  }

  function updateField(key: number, patch: Partial<DraftField>) {
    setFields(fields.map((field) => (field.key === key ? { ...field, ...patch } : field)));
  }

  function removeField(key: number) {
    setFields(fields.filter((field) => field.key !== key));
    requestAnimationFrame(() => document.getElementById("form-add-field")?.focus());
  }

  function submitWith(status: "draft" | "published") {
    statusRef.current = status;
    formRef.current?.requestSubmit();
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch("/api/forms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          audience,
          gradeLevel: audience === "grade" ? gradeLevel : null,
          classId: audience === "class" ? classId : null,
          dueDate,
          fields: fields.map((field) => ({
            label: field.label,
            type: field.type,
            required: field.required,
          })),
          status: statusRef.current,
        }),
      });
      const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!response.ok) {
        setError(body?.error?.message ?? t("error.generic"));
        return;
      }
      setTitle("");
      setDescription("");
      setFields([]);
      setSaved(true);
      router.refresh();
    } catch {
      setError(t("error.generic"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <FormDraft
        onUse={(draft) => {
          setTitle(draft.title);
          setDescription(draft.description);
          setFields(
            draft.fields.slice(0, MAX_FIELDS).map((field) => ({
              key: nextKey.current++,
              label: field.label,
              type: field.type,
              required: field.required,
            })),
          );
        }}
      />
      <form ref={formRef} onSubmit={onSubmit} className="space-y-3">
      <Field label={t("forms.name")} htmlFor="form-title" required>
        <input
          id="form-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className={inputClasses}
          required
        />
      </Field>
      <Field label={t("forms.description")} htmlFor="form-description">
        <textarea
          id="form-description"
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className={inputClasses}
        />
      </Field>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("forms.audience")} htmlFor="form-audience">
          <select
            id="form-audience"
            value={audience}
            onChange={(event) => setAudience(event.target.value)}
            className={inputClasses}
          >
            {role === "leader" ? (
              <>
                <option value="school">{t("forms.audience.school")}</option>
                <option value="grade">{t("forms.audience.grade")}</option>
              </>
            ) : (
              <option value="class">{t("forms.audience.class")}</option>
            )}
          </select>
        </Field>
        {audience === "grade" ? (
          <Field label={t("forms.grade")} htmlFor="form-grade">
            <select
              id="form-grade"
              value={gradeLevel}
              onChange={(event) => setGradeLevel(Number(event.target.value))}
              className={inputClasses}
            >
              {GRADES.map((grade) => (
                <option key={grade} value={grade}>
                  {t("common.grade")} {grade}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
        {audience === "class" ? (
          <Field label={t("forms.class")} htmlFor="form-class">
            <select
              id="form-class"
              value={classId}
              onChange={(event) => setClassId(event.target.value)}
              className={inputClasses}
            >
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
        <Field label={t("forms.dueDate")} htmlFor="form-due" required>
          <input
            id="form-due"
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            className={inputClasses}
            required
          />
        </Field>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-medium text-ink">{t("forms.fields")}</h3>
        {fields.map((field, index) => (
          <fieldset key={field.key} className="rounded-md border border-line p-3">
            <legend className="px-1 text-sm font-medium text-ink">
              {t("forms.fieldLabel")} {index + 1}
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("forms.fieldLabel")} htmlFor={`form-field-label-${field.key}`} required>
                <input
                  id={`form-field-label-${field.key}`}
                  value={field.label}
                  onChange={(event) => updateField(field.key, { label: event.target.value })}
                  className={inputClasses}
                  required
                />
              </Field>
              <Field label={t("forms.fieldType")} htmlFor={`form-field-type-${field.key}`}>
                <select
                  id={`form-field-type-${field.key}`}
                  value={field.type}
                  onChange={(event) => updateField(field.key, { type: event.target.value as DraftField["type"] })}
                  className={inputClasses}
                >
                  <option value="text">{t("forms.fieldType.text")}</option>
                  <option value="checkbox">{t("forms.fieldType.checkbox")}</option>
                </select>
              </Field>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <label
                htmlFor={`form-field-required-${field.key}`}
                className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink"
              >
                <input
                  id={`form-field-required-${field.key}`}
                  type="checkbox"
                  checked={field.required}
                  onChange={(event) => updateField(field.key, { required: event.target.checked })}
                  className="h-4 w-4"
                />
                <span>{t("forms.fieldRequired")}</span>
              </label>
              <Button variant="ghost" size="sm" onClick={() => removeField(field.key)}>
                {t("forms.removeField")}
              </Button>
            </div>
          </fieldset>
        ))}
        <Button id="form-add-field" variant="secondary" size="sm" onClick={addField} disabled={fields.length >= MAX_FIELDS}>
          {t("forms.addField")}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
        <Button type="button" size="sm" disabled={busy || !title.trim()} onClick={() => submitWith("draft")}>
          {t("forms.saveDraft")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={busy || !title.trim()}
          onClick={() => submitWith("published")}
        >
          {t("forms.publishNow")}
        </Button>
        {saved ? (
          <p role="status" className="text-sm text-good-ink">
            {t("forms.created")}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-[#b42318]">
            {error}
          </p>
        ) : null}
      </div>
      </form>
    </>
  );
}
