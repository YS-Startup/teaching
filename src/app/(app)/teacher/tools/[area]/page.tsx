import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getSystem } from "@/lib/domain/systems";
import { getSchool } from "@/lib/services/school";
import { listTeacherAssignments, listTeacherStudents } from "@/lib/services/ai";
import { listTeacherClasses } from "@/lib/services/teacher";
import { TOOL_AREAS, TEACHER_AREAS, type ToolsAreaId } from "@/components/ai/tools";
import { ToolsStudio } from "@/components/ai/tools/ToolsStudio";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";

/** One area of the teaching tools, in the studio every tool shares. */
export default async function TeacherToolsAreaPage({ params }: { params: Promise<{ area: string }> }) {
  const user = await requirePageUser(["teacher"]);
  const { t } = await getPageContext(user);
  const { area } = await params;
  const system = getSystem(getSchool(user.schoolId).policy.system);
  if (!TEACHER_AREAS.includes(area as ToolsAreaId) || !system.areas.teacher.includes(area)) notFound();
  const entry = TOOL_AREAS[area as ToolsAreaId];

  return (
    <>
      <PageHeader
        title={t(entry.titleKey)}
        description={t(entry.descKey)}
        action={
          <ButtonLink href="/teacher/tools" variant="secondary" size="sm">
            {t("tools.studio.back")}
          </ButtonLink>
        }
      />
      <ToolsStudio
        tools={entry.tools}
        classes={listTeacherClasses(user.id).map((cls) => ({ id: cls.id, name: cls.name }))}
        assignments={listTeacherAssignments(user.id)}
        students={listTeacherStudents(user.id)}
      />
    </>
  );
}
