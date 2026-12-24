"use client";

import { SummaryList } from "@/components/ai/SummaryList";
import type { DictKey } from "@/lib/i18n/translate";
import type { StudioSection, StudioTool } from "./types";

/**
 * How a draft is shown from a tool's description: one field under its
 * label. The studio of the tools and the page of an agent's run both read a
 * draft through these, so a draft looks the same wherever it appears.
 */

export type Translate = (key: DictKey, vars?: Record<string, string | number>) => string;

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** A value as one line of text, for copying and for a heading. */
export function plain(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "✓" : "✗";
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(plain).join("；");
  return Object.values(value).map(plain).join("｜");
}

/** A value in the draft: lists are shown as lists, anything else as text. */
export function Value({ value }: { value: unknown }) {
  if (Array.isArray(value)) {
    return (
      <ul className="list-disc pl-5">
        {value.map((item, index) => (
          <li key={index}>
            <Value value={item} />
          </li>
        ))}
      </ul>
    );
  }
  if (isRecord(value)) return <Value value={Object.values(value)} />;
  return <>{plain(value)}</>;
}

/** One field of the draft, shown under its label. */
export function Section({ section, data, t }: { section: StudioSection; data: Record<string, unknown>; t: Translate }) {
  const value = data[section.key];
  if (value === undefined) return null;
  const title = t(section.labelKey);

  if (section.kind === "text") {
    if (!section.preserveLines) return <SummaryList title={title} items={[plain(value)]} />;
    return (
      <div>
        <h3 className="text-sm font-medium text-ink">{title}</h3>
        <p className="mt-1 whitespace-pre-line text-sm text-ink">{plain(value)}</p>
      </div>
    );
  }
  if (section.kind === "list") {
    const items = Array.isArray(value) ? value.map(plain) : [plain(value)];
    if (!section.preserveLines) return <SummaryList title={title} items={items} empty={t("tools.studio.none")} />;
    return (
      <div>
        <h3 className="text-sm font-medium text-ink">{title}</h3>
        {items.length === 0 ? (
          <p className="mt-1 text-sm text-ink-2">{t("tools.studio.none")}</p>
        ) : (
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink">
            {items.map((item, index) => (
              <li key={index} className="whitespace-pre-line">
                {item}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  const records = Array.isArray(value) ? value.filter(isRecord) : [];
  const fields = section.fields ?? [];
  return (
    <div>
      <h3 className="text-sm font-medium text-ink">{title}</h3>
      {records.length === 0 ? (
        <p className="mt-1 text-sm text-ink-2">{t("tools.studio.none")}</p>
      ) : (
        <ol className="mt-1 list-decimal space-y-2 pl-5 text-sm">
          {records.map((record, index) => (
            <li key={index}>
              {fields.map((field, position) => {
                const cell = record[field.key];
                if (cell === undefined) return null;
                if (position === 0) {
                  return (
                    <p key={field.key} className="text-ink">
                      {plain(cell)}
                    </p>
                  );
                }
                return (
                  <p key={field.key} className="text-ink-2">
                    <span className="font-medium text-ink">{t(field.labelKey)}:</span> <Value value={cell} />
                  </p>
                );
              })}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** The draft as plain text, for the copy button. */
export function draftText(tool: StudioTool, data: Record<string, unknown>, t: Translate): string {
  const parts: string[] = [];
  for (const section of tool.sections) {
    const value = data[section.key];
    if (value === undefined) continue;
    const label = t(section.labelKey);
    if (section.kind === "text") {
      parts.push(`${label}：${plain(value)}`);
    } else if (section.kind === "list") {
      const items = Array.isArray(value) ? value : [value];
      parts.push(items.length === 0 ? `${label}：无` : `${label}：\n${items.map((item) => `· ${plain(item)}`).join("\n")}`);
    } else {
      const records = Array.isArray(value) ? value.filter(isRecord) : [];
      const lines = records.map((record, index) =>
        `${index + 1}. ${(section.fields ?? [])
          .map((field) => {
            const cell = record[field.key];
            return cell === undefined ? "" : `${t(field.labelKey)}：${plain(cell)}`;
          })
          .filter(Boolean)
          .join("；")}`,
      );
      parts.push(lines.length === 0 ? `${label}：无` : `${label}：\n${lines.join("\n")}`);
    }
  }
  return parts.join("\n\n");
}
