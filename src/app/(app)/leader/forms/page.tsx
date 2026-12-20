import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { listFormsForStaff } from "@/lib/services/forms";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { CreateForm } from "@/components/forms/CreateForm";
import { FormsTable } from "@/components/forms/FormsTable";

export default async function LeaderFormsPage() {
  const user = await requirePageUser(["leader"]);
  const { t } = await getPageContext(user);
  const forms = listFormsForStaff(user);

  return (
    <>
      <PageHeader title={t("forms.title")} description={t("forms.intro")} />

      <section aria-labelledby="forms-list-heading">
        <Card>
          <CardHeader title={<span id="forms-list-heading">{t("forms.title")}</span>} />
          <FormsTable forms={forms} basePath="/leader/forms" t={t} />
        </Card>
      </section>

      <section aria-labelledby="forms-new-heading" className="mt-6">
        <Card>
          <CardHeader title={<span id="forms-new-heading">{t("forms.new")}</span>} />
          <CreateForm role="leader" classes={[]} />
        </Card>
      </section>
    </>
  );
}
