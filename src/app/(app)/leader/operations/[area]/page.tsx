import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getSystem } from "@/lib/domain/systems";
import { getSchool } from "@/lib/services/school";
import { TOOL_AREAS, LEADER_AREAS, type ToolsAreaId } from "@/components/ai/tools";
import { ToolsStudio } from "@/components/ai/tools/ToolsStudio";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";

/** One area of the school-operations tools, in the studio every tool shares. */
export default async function LeaderOperationsAreaPage({ params }: { params: Promise<{ area: string }> }) {
  const user = await requirePageUser(["leader"]);
  const { t } = await getPageContext(user);
  const { area } = await params;
  const system = getSystem(getSchool(user.schoolId).policy.system);
  if (!LEADER_AREAS.includes(area as ToolsAreaId) || !system.areas.leader.includes(area)) notFound();
  const entry = TOOL_AREAS[area as ToolsAreaId];

  return (
    <>
      <PageHeader
        title={t(entry.titleKey)}
        description={t(entry.descKey)}
        action={
          <ButtonLink href="/leader/operations" variant="secondary" size="sm">
            {t("tools.studio.back")}
          </ButtonLink>
        }
      />
      <ToolsStudio tools={entry.tools} />
    </>
  );
}
