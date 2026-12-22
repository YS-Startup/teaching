import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { CN_AREAS, LEADER_AREAS, type CnAreaId } from "@/components/ai/china";
import { ChinaStudio } from "@/components/ai/china/ChinaStudio";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";

/** One area of the China compliance tools, in the studio every tool shares. */
export default async function LeaderChinaAreaPage({ params }: { params: Promise<{ area: string }> }) {
  const user = await requirePageUser(["leader"]);
  const { t } = await getPageContext(user);
  const { area } = await params;
  if (!LEADER_AREAS.includes(area as CnAreaId)) notFound();
  const entry = CN_AREAS[area as CnAreaId];

  return (
    <>
      <PageHeader
        title={t(entry.titleKey)}
        description={t(entry.descKey)}
        action={
          <ButtonLink href="/leader/china" variant="secondary" size="sm">
            {t("china.studio.back")}
          </ButtonLink>
        }
      />
      <ChinaStudio tools={entry.tools} />
    </>
  );
}
