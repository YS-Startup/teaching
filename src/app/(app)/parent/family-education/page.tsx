import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getSystem } from "@/lib/domain/systems";
import { getSchool } from "@/lib/services/school";
import { listChildren } from "@/lib/services/parent";
import { FAMILY_EDUCATION_TOOLS } from "@/components/ai/tools";
import { ToolsStudio } from "@/components/ai/tools/ToolsStudio";
import { PageHeader } from "@/components/ui/Card";

/** The family-education tools for a parent or guardian, when the school's system has them. */
export default async function ParentFamilyEducationPage() {
  const user = await requirePageUser(["parent"]);
  const { t } = await getPageContext(user);
  const system = getSystem(getSchool(user.schoolId).policy.system);
  if (!system.areas.parent.includes("family-education")) notFound();

  return (
    <>
      <PageHeader title={t("tools.hub.parent.title")} description={t("tools.hub.parent.intro")} />
      <ToolsStudio tools={FAMILY_EDUCATION_TOOLS} children={listChildren(user.id)} />
    </>
  );
}
