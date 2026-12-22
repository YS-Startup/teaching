import Link from "next/link";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getSystem } from "@/lib/domain/systems";
import { getSchool } from "@/lib/services/school";
import { TOOL_AREAS, LEADER_AREAS } from "@/components/ai/tools";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";

/** The hub of the school-operations tools: one card for each area of a leader's work the school's system has. */
export default async function LeaderOperationsPage() {
  const user = await requirePageUser(["leader"]);
  const { t } = await getPageContext(user);
  const system = getSystem(getSchool(user.schoolId).policy.system);
  const areas = LEADER_AREAS.filter((id) => system.areas.leader.includes(id));

  return (
    <>
      <PageHeader title={t("tools.hub.leader.title")} description={t("tools.hub.leader.intro")} />
      <div className="grid gap-4 sm:grid-cols-2">
        {areas.map((id) => {
          const area = TOOL_AREAS[id];
          return (
            <Card key={id}>
              <CardHeader
                title={
                  <Link href={`/leader/operations/${id}`} className="text-brand hover:underline">
                    {t(area.titleKey)}
                  </Link>
                }
                description={t(area.descKey)}
              />
              <p className="text-sm text-ink-2">{t("tools.studio.tools", { count: area.tools.length })}</p>
            </Card>
          );
        })}
      </div>
    </>
  );
}
