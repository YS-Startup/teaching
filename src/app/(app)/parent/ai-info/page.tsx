import { Check, X } from "lucide-react";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { listChildren } from "@/lib/services/parent";
import { getSchool } from "@/lib/services/school";
import { getConsent } from "@/lib/services/tutor";
import { listApprovedToolsForFamilies, type FamilyToolView } from "@/lib/services/governance";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ConsentSwitch } from "../ConsentSwitch";
import { AiTalkGuide } from "@/components/parent/AiTalkGuide";

export default async function ParentAiInfoPage() {
  const user = await requirePageUser(["parent"]);
  const { t } = await getPageContext(user);
  const children = listChildren(user.id);
  const policy = getSchool(user.schoolId).policy;
  const tools = listApprovedToolsForFamilies(user.schoolId);

  const toolColumns: Column<FamilyToolView>[] = [
    { key: "name", header: t("tools.name"), render: (tool) => <span className="font-medium text-ink">{tool.name}</span> },
    { key: "purpose", header: t("tools.purpose"), render: (tool) => <span className="text-ink-2">{tool.purpose}</span> },
    { key: "dataShared", header: t("tools.dataShared"), render: (tool) => tool.dataShared || "–" },
    { key: "status", header: t("tools.status"), render: (tool) => <StatusBadge status={tool.status} /> },
  ];

  return (
    <>
      <PageHeader title={t("aiInfo.title")} />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader title={t("aiInfo.what")} />
          <p className="text-ink">{t("aiInfo.whatBody")}</p>
        </Card>
        <Card>
          <CardHeader title={t("aiInfo.data")} />
          <p className="text-ink">{t("aiInfo.dataBody")}</p>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title={t("aiInfo.never")} />
        <ul className="space-y-3">
          {(["aiInfo.never1", "aiInfo.never2", "aiInfo.never3", "aiInfo.never4"] as const).map((key, index) => (
            <li key={key} className="flex gap-3 text-ink">
              {index < 2 ? (
                <X aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-critical" />
              ) : (
                <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-good" />
              )}
              <span>{t(key)}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="mt-6">
        <CardHeader title={t("aiInfo.statement")} />
        <p className="text-ink">{policy.approvedStatement}</p>
        <p className="mt-2 text-sm text-ink-2">
          {t("leader.safeguardingLead")}: {policy.safeguardingLeadName} ({policy.safeguardingLeadEmail})
        </p>
      </Card>

      <div className="mt-6">
        <AiTalkGuide />
      </div>

      <Card className="mt-6">
        <CardHeader title={t("tools.title")} description={t("tools.familyIntro")} />
        <DataTable
          caption={t("tools.title")}
          columns={toolColumns}
          rows={tools}
          rowKey={(tool) => tool.id}
          empty={<EmptyState title={t("tools.empty")} />}
        />
      </Card>

      <Card className="mt-6">
        <CardHeader title={t("parent.consent")} description={t("aiInfo.off")} />
        <ul className="space-y-4">
          {children.map((child) => (
            <li key={child.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4 last:border-b-0">
              <span className="font-medium text-ink">{child.name}</span>
              <ConsentSwitch studentId={child.id} granted={getConsent(child.id) === "granted"} />
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
