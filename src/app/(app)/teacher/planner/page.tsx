import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { listTeacherClasses } from "@/lib/services/teacher";
import { addDays, todayISO } from "@/lib/domain/dates";
import { PageHeader } from "@/components/ui/Card";
import { PlannerForm } from "./PlannerForm";
import { DifferentiateForm } from "./DifferentiateForm";

export default async function TeacherPlannerPage() {
  const user = await requirePageUser(["teacher"]);
  const { t } = await getPageContext(user);
  const classes = listTeacherClasses(user.id).map((cls) => ({ id: cls.id, name: cls.name }));

  return (
    <>
      <PageHeader title={t("planner.title")} description={t("planner.subtitle")} />
      <PlannerForm classes={classes} defaultDueDate={addDays(todayISO(), 7)} />
      <div className="mt-8">
        <DifferentiateForm classes={classes} />
      </div>
    </>
  );
}
