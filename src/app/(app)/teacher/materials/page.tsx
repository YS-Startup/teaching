import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { listTeacherClasses } from "@/lib/services/teacher";
import { PageHeader } from "@/components/ui/Card";
import { MaterialsStudio } from "@/components/ai/MaterialsStudio";

export default async function TeacherMaterialsPage() {
  const user = await requirePageUser(["teacher"]);
  const { t } = await getPageContext(user);
  const classes = listTeacherClasses(user.id).map((cls) => ({ id: cls.id, name: cls.name }));

  return (
    <>
      <PageHeader title={t("materials.title")} description={t("materials.subtitle")} />
      <MaterialsStudio classes={classes} />
    </>
  );
}
