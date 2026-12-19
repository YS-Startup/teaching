"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { relativeTime } from "@/lib/format";
import type { MonitorRow } from "@/lib/services/tutor";

const POLL_MS = 10_000;

/** Live view of the teacher's students in tutor sessions. Polls every 10 seconds. */
export function MonitorTable({ initial }: { initial: MonitorRow[] }) {
  const { t } = useLanguage();
  const [rows, setRows] = useState(initial);

  useEffect(() => {
    const timer = setInterval(async () => {
      const response = await fetch("/api/teacher/tutor/monitor").catch(() => null);
      if (!response?.ok) return;
      const body = (await response.json()) as { sessions: MonitorRow[] };
      setRows(body.sessions);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, []);

  const columns: Column<MonitorRow>[] = [
    { key: "student", header: t("tutor.student"), render: (row) => <span className="font-medium text-ink">{row.studentName}</span> },
    { key: "space", header: t("nav.spaces"), render: (row) => row.spaceTitle },
    { key: "status", header: t("common.status"), render: (row) => <StatusBadge status={row.status} /> },
    { key: "last", header: t("teacher.lastActivity"), render: (row) => relativeTime(row.lastActivityAt) },
    { key: "messages", header: t("tutor.messages"), render: (row) => String(row.messageCount), align: "right" },
    { key: "offloads", header: t("tutor.offloads"), render: (row) => String(row.offloadAttempts), align: "right" },
    { key: "solutions", header: t("tutor.solutions"), render: (row) => String(row.solutionsShown), align: "right" },
    {
      key: "help",
      header: t("teacher.helpRequests"),
      render: (row) => (row.helpRequested ? <StatusBadge status="open" label={t("status.open")} /> : <span className="text-ink-2">–</span>),
    },
    {
      key: "open",
      header: t("common.actions"),
      render: (row) => (
        <Link href={`/teacher/tutor/${row.sessionId}`} className="text-brand underline underline-offset-2">
          {t("common.open")}
        </Link>
      ),
    },
  ];

  return (
    <DataTable
      caption={t("teacher.monitor")}
      columns={columns}
      rows={rows}
      rowKey={(row) => row.sessionId}
      empty={<EmptyState title={t("common.noItems")} />}
    />
  );
}
