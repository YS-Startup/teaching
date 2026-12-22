import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { getFormForParent } from "@/lib/services/forms";
import { formatDate, formatDateTime } from "@/lib/domain/dates";
import { Banner } from "@/components/ui/Banner";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { SignForm } from "@/components/forms/SignForm";
import { ExplainButton } from "@/components/parent/ExplainButton";
import { FormTranslation } from "@/components/parent/FormTranslation";

export default async function ParentFormPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ studentId?: string }>;
}) {
  const user = await requirePageUser(["parent"]);
  const { locale, t } = await getPageContext(user);
  const { id } = await params;
  const { studentId } = await searchParams;
  if (!studentId) notFound();
  const detail = getFormForParent(user, id, studentId);
  if (!detail) notFound();

  const { form, fields, student, response } = detail;

  return (
    <>
      <Link
        href="/parent/forms"
        className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-brand underline underline-offset-2"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        {t("forms.yours")}
      </Link>
      <PageHeader
        title={form.title}
        description={`${t("forms.forChild", { child: student.name })} · ${t("forms.dueDate")} ${formatDate(form.dueDate, locale)}`}
      />

      <div className="mb-6">
        <FormTranslation formId={form.id} studentId={student.id} />
      </div>

      {form.description ? (
        <Card className="mb-6">
          <p className="text-ink">{form.description}</p>
          <ExplainButton text={form.description} />
        </Card>
      ) : null}

      {response ? (
        <section aria-labelledby="signed-record-heading" className="mb-6">
          <Card>
            <CardHeader
              title={<span id="signed-record-heading">{t("forms.record")}</span>}
              description={t("forms.signedOn", { date: formatDateTime(response.signedAt, locale) })}
            />
            <dl className="space-y-3">
              {fields.map((field) => {
                const value = response.answers[field.id];
                return (
                  <div key={field.id}>
                    <dt className="text-sm text-ink-2">{field.label}</dt>
                    <dd className="text-ink">
                      {field.type === "checkbox"
                        ? t(value === true ? "forms.answerYes" : "forms.answerNo")
                        : (typeof value === "string" && value) || "–"}
                    </dd>
                  </div>
                );
              })}
              <div>
                <dt className="text-sm text-ink-2">{t("forms.signedName")}</dt>
                <dd className="text-ink">{response.signedName}</dd>
              </div>
            </dl>
          </Card>
        </section>
      ) : null}

      {form.status === "published" ? (
        <section aria-labelledby="sign-form-heading">
          <Card>
            <CardHeader
              title={
                <span id="sign-form-heading">
                  {response ? t("forms.signAgain") : t("forms.needsSignature")}
                </span>
              }
            />
            <SignForm
              formId={form.id}
              studentId={student.id}
              studentName={student.name}
              fields={fields}
              answers={response?.answers ?? {}}
              signedName={response?.signedName ?? ""}
            />
          </Card>
        </section>
      ) : (
        <Banner tone="neutral">{t("forms.closedNote")}</Banner>
      )}
    </>
  );
}
