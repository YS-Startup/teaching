import Link from "next/link";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getSystem } from "@/lib/domain/systems";
import { getSchool } from "@/lib/services/school";
import { TOOL_AREAS, TEACHER_AREAS } from "@/components/ai/tools";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";

/** The hub of the teaching tools: one card for each area of a teacher's work the school's system has. */
export default async function TeacherToolsPage() {
  const user = await requirePageUser(["teacher"]);
  const { t } = await getPageContext(user);
  const system = getSystem(getSchool(user.schoolId).policy.system);
  const areas = TEACHER_AREAS.filter((id) => system.areas.teacher.includes(id));

  return (
    <>
      <PageHeader title={t("tools.hub.teacher.title")} description={t("tools.hub.teacher.intro")} />
      <div className="grid gap-4 sm:grid-cols-2">
        {areas.map((id) => {
          const area = TOOL_AREAS[id];
          return (
            <Card key={id}>
              <CardHeader
                title={
                  <Link href={`/teacher/tools/${id}`} className="text-brand hover:underline">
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
