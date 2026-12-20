import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { listFormsForStaff } from "@/lib/services/forms";
import { listTeacherClasses } from "@/lib/services/teacher";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { CreateForm } from "@/components/forms/CreateForm";
import { FormsTable } from "@/components/forms/FormsTable";

export default async function TeacherFormsPage() {
  const user = await requirePageUser(["teacher"]);
  const { t } = await getPageContext(user);
  const forms = listFormsForStaff(user);
  const classes = listTeacherClasses(user.id).map((item) => ({ id: item.id, name: item.name }));

  return (
    <>
      <PageHeader title={t("forms.title")} description={t("forms.intro")} />

      <section aria-labelledby="forms-list-heading">
        <Card>
          <CardHeader title={<span id="forms-list-heading">{t("forms.title")}</span>} />
          <FormsTable forms={forms} basePath="/teacher/forms" t={t} />
        </Card>
      </section>

      <section aria-labelledby="forms-new-heading" className="mt-6">
        <Card>
          <CardHeader title={<span id="forms-new-heading">{t("forms.new")}</span>} />
          <CreateForm role="teacher" classes={classes} />
        </Card>
      </section>
    </>
  );
}
