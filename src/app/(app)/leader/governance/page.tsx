import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getSchool } from "@/lib/services/school";
import { listAuditLog, type AuditView } from "@/lib/services/leader";
import { listApprovedTools } from "@/lib/services/governance";
import { dateTime } from "@/lib/format";
import type { DictKey } from "@/lib/i18n/translate";
import { Button, inputClasses } from "@/components/ui/Button";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { PolicyForm } from "./PolicyForm";
import { ApprovedTools } from "./ApprovedTools";

const FEATURES = [
  "tutor",
  "lesson_plan",
  "quiz",
  "feedback",
  "improve_message",
  "translate",
  "explain",
  "announcement",
  "session_summary",
  "assignment_report",
  "feedback_check",
  "check_in",
  "child_summary",
  "differentiate",
  "support_plan",
  "session_recap",
  "policy",
];

export default async function LeaderGovernancePage({
  searchParams,
}: {
  searchParams: Promise<{ feature?: string; status?: string }>;
}) {
  const user = await requirePageUser(["leader"]);
  const { t } = await getPageContext(user);
  const params = await searchParams;
  const policy = getSchool(user.schoolId).policy;
  const audit = listAuditLog(user.schoolId, {
    feature: params.feature || undefined,
    status: params.status || undefined,
    limit: 100,
  });
  const statuses = [...new Set(audit.map((row) => row.status))].sort();

  const columns: Column<AuditView>[] = [
    { key: "when", header: t("common.when"), render: (row) => dateTime(row.createdAt) },
    {
      key: "actor",
      header: t("leader.auditActor"),
      render: (row) => (
        <span>
          {row.actorName ?? "–"}
          {row.actorRole ? <span className="text-ink-2"> · {t(`role.${row.actorRole}` as DictKey)}</span> : null}
        </span>
      ),
    },
    { key: "feature", header: t("leader.auditFeature"), render: (row) => t(`feature.${row.feature}` as DictKey) },
    { key: "status", header: t("leader.auditStatus"), render: (row) => row.status },
    {
      key: "summary",
      header: t("common.details"),
      render: (row) => (
        <span className="text-ink-2">
          {row.summary}
          {row.flags.length > 0 ? ` · ${row.flags.join(", ")}` : ""}
          {row.model ? ` · ${row.model}` : ""}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={t("nav.governance")} />

      <section aria-labelledby="policy-heading">
        <Card>
          <CardHeader title={<span id="policy-heading">{t("leader.policy")}</span>} />
          <PolicyForm initial={policy} />
        </Card>
      </section>

      <section aria-labelledby="tools-heading" className="mt-6">
        <Card>
          <CardHeader
            title={<span id="tools-heading">{t("tools.title")}</span>}
            description={t("tools.leaderIntro")}
          />
          <ApprovedTools tools={listApprovedTools(user.schoolId, true)} />
        </Card>
      </section>

      <section aria-labelledby="audit-heading" className="mt-6">
        <Card>
          <CardHeader title={<span id="audit-heading">{t("leader.audit")}</span>} />
          <form method="get" className="mb-4 flex flex-wrap items-end gap-3">
            <Field label={t("leader.auditFeature")} htmlFor="filter-feature">
              <select id="filter-feature" name="feature" defaultValue={params.feature ?? ""} className={inputClasses}>
                <option value="">{t("leader.allFeatures")}</option>
                {FEATURES.map((feature) => (
                  <option key={feature} value={feature}>
                    {t(`feature.${feature}` as DictKey)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("leader.auditStatus")} htmlFor="filter-status">
              <select id="filter-status" name="status" defaultValue={params.status ?? ""} className={inputClasses}>
                <option value="">{t("leader.allStatuses")}</option>
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </Field>
            <Button type="submit" variant="secondary">
              {t("leader.apply")}
            </Button>
          </form>
          <DataTable
            caption={t("leader.audit")}
            columns={columns}
            rows={audit}
            rowKey={(row) => row.id}
            empty={<EmptyState title={t("common.noItems")} />}
          />
        </Card>
      </section>
    </>
  );
}
