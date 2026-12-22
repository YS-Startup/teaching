import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { listChildren } from "@/lib/services/parent";
import { PARENT_TOOLS } from "@/components/ai/china";
import { ChinaStudio } from "@/components/ai/china/ChinaStudio";
import { PageHeader } from "@/components/ui/Card";

/** The family-education tools for a parent or guardian. */
export default async function ParentChinaPage() {
  const user = await requirePageUser(["parent"]);
  const { t } = await getPageContext(user);

  return (
    <>
      <PageHeader title={t("china.hub.parent.title")} description={t("china.hub.parent.intro")} />
      <ChinaStudio tools={PARENT_TOOLS} children={listChildren(user.id)} />
    </>
  );
}
