import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { listTeacherAssignments, listTeacherStudents } from "@/lib/services/ai";
import { listTeacherClasses } from "@/lib/services/teacher";
import { CN_AREAS, TEACHER_AREAS, type CnAreaId } from "@/components/ai/china";
import { ChinaStudio } from "@/components/ai/china/ChinaStudio";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";

/** One area of the China teaching tools, in the studio every tool shares. */
export default async function TeacherChinaAreaPage({ params }: { params: Promise<{ area: string }> }) {
  const user = await requirePageUser(["teacher"]);
  const { t } = await getPageContext(user);
  const { area } = await params;
  if (!TEACHER_AREAS.includes(area as CnAreaId)) notFound();
  const entry = CN_AREAS[area as CnAreaId];

  return (
    <>
      <PageHeader
        title={t(entry.titleKey)}
        description={t(entry.descKey)}
        action={
          <ButtonLink href="/teacher/china" variant="secondary" size="sm">
            {t("china.studio.back")}
          </ButtonLink>
        }
      />
      <ChinaStudio
        tools={entry.tools}
        classes={listTeacherClasses(user.id).map((cls) => ({ id: cls.id, name: cls.name }))}
        assignments={listTeacherAssignments(user.id)}
        students={listTeacherStudents(user.id)}
      />
    </>
  );
}
