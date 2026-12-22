import Link from "next/link";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { listAlerts } from "@/lib/services/leader";
import { dateTime } from "@/lib/format";
import type { DictKey } from "@/lib/i18n/translate";
import { Banner } from "@/components/ui/Banner";
import { Card, EmptyState, PageHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AlertActions } from "./AlertActions";
import { SafetyPatterns } from "@/components/ai/SafetyPatterns";

export default async function LeaderSafetyPage() {
  const user = await requirePageUser(["leader"]);
  const { t } = await getPageContext(user);
  const alerts = listAlerts(user.schoolId);

  return (
    <>
      <PageHeader title={t("nav.safety")} />
      <Banner tone="info" className="mb-6">
        {t("leader.safeguardingNote")}
      </Banner>

      <div className="mb-6">
        <SafetyPatterns />
      </div>

      {alerts.length === 0 ? (
        <EmptyState title={t("common.noItems")} />
      ) : (
        <ul className="space-y-4">
          {alerts.map((alert) => (
            <li key={alert.id}>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-ink">
                      {alert.studentName}{" "}
                      <span className="text-sm font-normal text-ink-2">
                        · {t("common.grade")} {alert.gradeLevel}
                      </span>
                    </h2>
                    <p className="text-sm text-ink-2">
                      {t(`alert.${alert.category}` as DictKey)} · {dateTime(alert.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={alert.severity} label={alert.severity === "high" ? "High" : "Low"} />
                    <StatusBadge status={alert.status} />
                  </div>
                </div>
                <p className="mt-3 rounded-md bg-surface-2 p-3 text-ink">“{alert.excerpt}”</p>
                {alert.notes ? (
                  <p className="mt-2 text-sm text-ink-2">
                    <span className="font-medium text-ink">{t("leader.notes")}:</span> {alert.notes}
                  </p>
                ) : null}
                {alert.handledBy ? (
                  <p className="mt-1 text-sm text-ink-2">
                    <Link href="/leader/governance" className="text-brand underline underline-offset-2">
                      {t("leader.audit")}
                    </Link>
                  </p>
                ) : null}
                <AlertActions alertId={alert.id} status={alert.status} />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
