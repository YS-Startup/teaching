"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button, inputClasses } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, describedBy } from "@/components/ui/Field";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { dateTime } from "@/lib/format";
import type { ApprovedToolStatus, ApprovedToolView } from "@/lib/services/governance";
import { ToolFamilySummary } from "@/components/ai/ToolFamilySummary";

const STATUSES: ApprovedToolStatus[] = ["approved", "under_review", "retired"];

/** Status of one tool. Changing it saves straight away. */
function ToolStatusControl({ tool }: { tool: ApprovedToolView }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [status, setStatus] = useState<ApprovedToolStatus>(tool.status);
  const [savedStatus, setSavedStatus] = useState<ApprovedToolStatus>(tool.status);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // The page refreshes after a save and passes the new status down. Following it here keeps the
  // "Status saved." message on screen; remounting this control would take the message away
  // before a person, or a slow reader, had seen it.
  useEffect(() => {
    setStatus(tool.status);
    setSavedStatus(tool.status);
  }, [tool.status]);

  // The select holds a draft. Nothing is written until Save, so moving through
  // the options with the keyboard never changes the school's record.
  async function save() {
    const next = status;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch(`/api/leader/tools/${encodeURIComponent(tool.id)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!response.ok) {
        setError(body?.error?.message ?? t("error.generic"));
        return;
      }
      setSavedStatus(next);
      setSaved(true);
      router.refresh();
    } catch {
      setError(t("error.generic"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <StatusBadge status={savedStatus} />
      <Field label={t("tools.changeStatus")} htmlFor={`tool-status-${tool.id}`}>
        <select
          id={`tool-status-${tool.id}`}
          value={status}
          disabled={busy}
          onChange={(event) => {
            setStatus(event.target.value as ApprovedToolStatus);
            setSaved(false);
          }}
          className={inputClasses}
        >
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {t(`status.${value}`)}
            </option>
          ))}
        </select>
      </Field>
      <Button size="sm" variant="secondary" disabled={busy || status === savedStatus} onClick={save}>
        {t("common.save")}
      </Button>
      {saved ? (
        <p role="status" className="text-sm text-good-ink">
          {t("tools.statusSaved")}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-[#b42318]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Add a tool to the inventory. A leader decides what the school has reviewed. */
function AddToolForm() {
  const { t } = useLanguage();
  const router = useRouter();
  const [name, setName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [dataShared, setDataShared] = useState("");
  const [vendorUrl, setVendorUrl] = useState("");
  const [status, setStatus] = useState<ApprovedToolStatus>("approved");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch("/api/leader/tools", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, purpose, dataShared, vendorUrl, status, notes }),
      });
      const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!response.ok) {
        setError(body?.error?.message ?? t("error.generic"));
        return;
      }
      setName("");
      setPurpose("");
      setDataShared("");
      setVendorUrl("");
      setStatus("approved");
      setNotes("");
      setSaved(true);
      router.refresh();
    } catch {
      setError(t("error.generic"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-3 border-t border-line pt-4">
      <h3 className="text-sm font-medium text-ink">{t("tools.add")}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("tools.name")} htmlFor="tool-name" required>
          <input id="tool-name" value={name} onChange={(event) => setName(event.target.value)} className={inputClasses} required />
        </Field>
        <Field label={t("tools.status")} htmlFor="tool-status">
          <select
            id="tool-status"
            value={status}
            onChange={(event) => setStatus(event.target.value as ApprovedToolStatus)}
            className={inputClasses}
          >
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {t(`status.${value}`)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label={t("tools.purpose")} htmlFor="tool-purpose" required>
        <textarea id="tool-purpose" rows={2} value={purpose} onChange={(event) => setPurpose(event.target.value)} className={inputClasses} required />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("tools.dataShared")} htmlFor="tool-data">
          <input id="tool-data" value={dataShared} onChange={(event) => setDataShared(event.target.value)} className={inputClasses} />
        </Field>
        <Field label={t("tools.vendorUrl")} htmlFor="tool-url" hint={t("tools.urlHint")}>
          <input
            id="tool-url"
            type="url"
            value={vendorUrl}
            onChange={(event) => setVendorUrl(event.target.value)}
            aria-describedby={describedBy("tool-url", t("tools.urlHint"))}
            className={inputClasses}
          />
        </Field>
      </div>
      <Field label={t("tools.notes")} htmlFor="tool-notes">
        <textarea id="tool-notes" rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} className={inputClasses} />
      </Field>
      <ToolFamilySummary
        name={name}
        purpose={purpose}
        dataShared={dataShared}
        onUse={(draft) => {
          setPurpose(draft.purpose);
          setDataShared(draft.dataShared);
        }}
      />
      <Button type="submit" size="sm" disabled={busy || !name.trim() || !purpose.trim()}>
        {t("tools.add")}
      </Button>
      {saved ? (
        <p role="status" className="text-sm text-good-ink">
          {t("tools.added")}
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

/** The school's inventory of AI tools, with the retired ones behind a checkbox. */
export function ApprovedTools({ tools }: { tools: ApprovedToolView[] }) {
  const { t } = useLanguage();
  const [showRetired, setShowRetired] = useState(false);
  const rows = showRetired ? tools : tools.filter((tool) => tool.status !== "retired");

  const columns: Column<ApprovedToolView>[] = [
    {
      key: "name",
      header: t("tools.name"),
      render: (tool) => (
        <span>
          <span className="font-medium text-ink">{tool.name}</span>
          {tool.notes ? <span className="block text-ink-2">{tool.notes}</span> : null}
        </span>
      ),
    },
    { key: "purpose", header: t("tools.purpose"), render: (tool) => <span className="text-ink-2">{tool.purpose}</span> },
    { key: "dataShared", header: t("tools.dataShared"), render: (tool) => tool.dataShared || "–" },
    { key: "status", header: t("tools.status"), render: (tool) => <ToolStatusControl key={tool.id} tool={tool} /> },
    { key: "addedBy", header: t("tools.addedBy"), render: (tool) => tool.addedByName },
    { key: "addedOn", header: t("tools.addedOn"), render: (tool) => dateTime(tool.createdAt) },
  ];

  return (
    <>
      <label className="mb-3 flex min-h-11 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={showRetired}
          onChange={(event) => setShowRetired(event.target.checked)}
          className="h-4 w-4"
        />
        <span className="text-ink">{t("tools.showRetired")}</span>
      </label>
      <DataTable
        caption={t("tools.title")}
        columns={columns}
        rows={rows}
        rowKey={(tool) => tool.id}
        empty={<EmptyState title={t("tools.empty")} />}
      />
      <AddToolForm />
    </>
  );
}
