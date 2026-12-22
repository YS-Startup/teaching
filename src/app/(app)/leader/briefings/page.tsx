import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { PageHeader } from "@/components/ui/Card";
import { BriefingsStudio } from "@/components/ai/BriefingsStudio";

export default async function LeaderBriefingsPage() {
  const user = await requirePageUser(["leader"]);
  const { t } = await getPageContext(user);

  return (
    <>
      <PageHeader title={t("briefings.title")} description={t("briefings.subtitle")} />
      <BriefingsStudio />
    </>
  );
}
