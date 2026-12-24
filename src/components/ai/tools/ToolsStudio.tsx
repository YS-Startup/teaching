"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { SummaryList } from "@/components/ai/SummaryList";
import { CopyDraftButton, DraftPanel } from "@/components/ai/DraftPanel";
import { ProviderNote } from "@/components/ai/ProviderNote";
import { RateDraft } from "@/components/ai/RateDraft";
import { useAiCall } from "@/components/ai/useAiCall";
import { draftText, isRecord, plain, Section, type Translate } from "./DraftView";
import type { StudioTool, StudioInput } from "./types";

/** One control of the form. */
function Control({
  input,
  id,
  value,
  onChange,
  disabled,
  t,
}: {
  input: StudioInput;
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  t: Translate;
}) {
  const shared = {
    id,
    value,
    disabled,
    required: input.required,
    className: inputClasses,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
  };
  if (input.kind === "textarea") {
    return <textarea {...shared} rows={input.rows ?? 4} maxLength={input.maxLength ?? 6000} />;
  }
  if (input.kind === "select") {
    return (
      <select {...shared}>
        {(input.options ?? []).map((option) => (
          <option key={option.value} value={option.value}>
            {t(option.labelKey)}
          </option>
        ))}
      </select>
    );
  }
  return (
    <input
      {...shared}
      type={input.kind === "number" ? "number" : "text"}
      min={input.min}
      max={input.max}
      maxLength={input.kind === "number" ? undefined : (input.maxLength ?? 200)}
    />
  );
}

/**
 * The studio every tool is shown in. One form, one tool at a time, one
 * draft to check. Nothing is saved, published or sent from here: the draft
 * is shown for a person to copy, print or act on.
 */
/** What every AI route returns: the draft, which provider wrote it, and any figures worked out by rule. */
interface AiResponse {
  data: unknown;
  provider: string;
  model: string;
  fallback: boolean;
  figures?: Record<string, unknown>;
}

interface Props {
  tools: StudioTool[];
  classes?: { id: string; name: string }[];
  assignments?: { id: string; classId: string; title: string }[];
  students?: { id: string; classId: string; name: string }[];
  children?: { id: string; name: string }[];
}

export function ToolsStudio({ tools, classes = [], assignments = [], students = [], children = [] }: Props) {
  const { t } = useLanguage();
  const [toolId, setToolId] = useState(tools[0]?.id ?? "");
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [itemId, setItemId] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const { busy, error, run } = useAiCall<AiResponse>();
  // The result carries the tool and the form it was made from, so a reply that
  // arrives after the person has moved on is not shown under something else.
  const [shown, setShown] = useState<{
    toolId: string;
    classId: string;
    itemId: string;
    values: Record<string, string>;
    response: AiResponse;
  } | null>(null);

  const tool = tools.find((entry) => entry.id === toolId) ?? tools[0];
  const scope = tool?.scope;
  const items =
    scope === "assignment"
      ? assignments.filter((entry) => entry.classId === classId).map((entry) => ({ id: entry.id, name: entry.title }))
      : scope === "student"
        ? students.filter((entry) => entry.classId === classId).map((entry) => ({ id: entry.id, name: entry.name }))
        : scope === "child"
          ? children
          : [];
  // An item that belongs to the class just chosen, or the first one.
  const currentItem = items.some((entry) => entry.id === itemId) ? itemId : (items[0]?.id ?? "");

  const needsClass = scope === "class" || scope === "assignment" || scope === "student";
  const ready =
    Boolean(tool) &&
    (!needsClass || Boolean(classId)) &&
    (scope === undefined || scope === "class" || Boolean(currentItem)) &&
    tool.inputs.every((input) => !input.required || (values[input.name] ?? "").trim() !== "");

  const sameValues = (a: Record<string, string>, b: Record<string, string>) =>
    tool.inputs.every((input) => (a[input.name] ?? "") === (b[input.name] ?? ""));
  const result =
    shown && tool && shown.toolId === tool.id && shown.classId === classId && shown.itemId === currentItem && sameValues(shown.values, values)
      ? shown.response
      : null;

  function payload(): Record<string, unknown> {
    const body: Record<string, unknown> = {};
    for (const input of tool.inputs) {
      const raw = (values[input.name] ?? "").trim();
      if (input.kind === "number") {
        const parsed = Number(raw);
        if (raw !== "" && Number.isFinite(parsed)) body[input.name] = parsed;
      } else if (raw !== "") {
        body[input.name] = raw;
      }
    }
    if (needsClass) body.classId = classId;
    if (scope === "assignment") body.assignmentId = currentItem;
    if (scope === "student") body.studentId = currentItem;
    if (scope === "child") body.studentId = currentItem;
    return body;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!tool || !ready) return;
    const response = await run(tool.endpoint, payload());
    if (response) setShown({ toolId: tool.id, classId, itemId: currentItem, values: { ...values }, response });
  }

  if (!tool) return null;
  const data = isRecord(result?.data) ? result.data : {};

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="space-y-4 rounded-lg border border-line bg-surface p-4 print:hidden">
        <Field label={t("tools.studio.tool")} htmlFor="tools-tool" required>
          <select
            id="tools-tool"
            value={tool.id}
            onChange={(event) => setToolId(event.target.value)}
            disabled={busy}
            className={inputClasses}
          >
            {tools.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {t(entry.titleKey)}
              </option>
            ))}
          </select>
        </Field>
        <p className="text-sm text-ink-2">{t(tool.introKey)}</p>
        <p className="text-sm text-ink-2">{t("tools.studio.language")}</p>

        {needsClass ? (
          <Field label={t("tools.studio.class")} htmlFor="tools-class" required>
            <select
              id="tools-class"
              value={classId}
              onChange={(event) => setClassId(event.target.value)}
              disabled={busy}
              className={inputClasses}
            >
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </Field>
        ) : null}

        {scope === "assignment" || scope === "student" || scope === "child" ? (
          <Field
            label={t(scope === "assignment" ? "tools.studio.assignment" : scope === "student" ? "tools.studio.student" : "tools.studio.child")}
            htmlFor="tools-item"
            required
          >
            {items.length === 0 ? (
              <p className="text-sm text-ink-2">
                {t(scope === "assignment" ? "tools.studio.noAssignments" : "tools.studio.noStudents")}
              </p>
            ) : (
              <select
                id="tools-item"
                value={currentItem}
                onChange={(event) => setItemId(event.target.value)}
                disabled={busy}
                className={inputClasses}
              >
                {items.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
        ) : null}

        {tool.inputs.map((input) => {
          const id = `tools-${tool.id}-${input.name}`;
          return (
            <Field
              key={input.name}
              label={t(input.labelKey)}
              htmlFor={id}
              hint={input.hintKey ? t(input.hintKey) : undefined}
              required={input.required}
            >
              <Control
                input={input}
                id={id}
                value={values[input.name] ?? ""}
                onChange={(next) => setValues({ ...values, [input.name]: next })}
                disabled={busy}
                t={t}
              />
            </Field>
          );
        })}

        <Button type="submit" disabled={busy || !ready} aria-busy={busy}>
          {t(tool.buttonKey)}
        </Button>
        {error ? (
          <p role="alert" className="text-sm text-[#b42318]">
            {error}
          </p>
        ) : null}
      </form>

      {result ? (
        <DraftPanel title={t(tool.titleKey)} note={t(tool.noteKey)}>
          <ProviderNote provider={result.provider} model={result.model} fallback={result.fallback} />
          {tool.facts && result.figures ? (
            <SummaryList
              title={t("tools.studio.facts")}
              items={tool.facts
                .filter((fact) => result.figures?.[fact.key] !== undefined)
                .map((fact) => `${t(fact.labelKey)}: ${plain(result.figures?.[fact.key])}`)}
            />
          ) : null}
          {tool.sections.map((section) => (
            <Section key={section.key} section={section} data={data} t={t} />
          ))}
          <div className="flex flex-wrap gap-2">
            <CopyDraftButton text={draftText(tool, data, t)} />
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              {t("tools.studio.print")}
            </Button>
          </div>
          <RateDraft feature={tool.feature} />
        </DraftPanel>
      ) : null}
    </div>
  );
}

export type { ReactNode };
