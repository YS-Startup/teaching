import Link from "next/link";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { CN_AREAS, TEACHER_AREAS } from "@/components/ai/china";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";

/** The hub of the China teaching tools: one card for each area of a teacher's work. */
export default async function TeacherChinaPage() {
  const user = await requirePageUser(["teacher"]);
  const { t } = await getPageContext(user);

  return (
    <>
      <PageHeader title={t("china.hub.teacher.title")} description={t("china.hub.teacher.intro")} />
      <div className="grid gap-4 sm:grid-cols-2">
        {TEACHER_AREAS.map((id) => {
          const area = CN_AREAS[id];
          return (
            <Card key={id}>
              <CardHeader
                title={
                  <Link href={`/teacher/china/${id}`} className="text-brand hover:underline">
                    {t(area.titleKey)}
                  </Link>
                }
                description={t(area.descKey)}
              />
              <p className="text-sm text-ink-2">{t("china.studio.tools", { count: area.tools.length })}</p>
            </Card>
          );
        })}
      </div>
    </>
  );
}
