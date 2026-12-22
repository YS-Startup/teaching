import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Banner } from "@/components/ui/Banner";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { dateTime, shortDate } from "@/lib/format";
import type { StaffFormDetail, StaffFormStudent } from "@/lib/services/forms";
import { FormActions } from "./FormActions";
import { FormSummary } from "@/components/ai/FormSummary";
import { audienceLabel, type Translate } from "./FormsTable";

/** One form as staff see it: what it asks, who has signed and what to do next. */
export function FormDetail({
  detail,
  basePath,
  t,
}: {
  detail: StaffFormDetail;
  basePath: string;
  t: Translate;
}) {
  const { form } = detail;

  const columns: Column<StaffFormStudent>[] = [
    { key: "student", header: t("forms.student"), render: (row) => row.name },
    { key: "grade", header: t("common.grade"), render: (row) => (row.grade === null ? "–" : String(row.grade)) },
    { key: "parent", header: t("forms.parent"), render: (row) => row.parentName ?? "–" },
    {
      key: "responded",
      header: t("forms.responded"),
      render: (row) => (
        <StatusBadge
          status={row.responded ? "approved" : "pending"}
          label={t(row.responded ? "forms.signed" : "forms.notSigned")}
        />
      ),
    },
    { key: "signedName", header: t("forms.signedName"), render: (row) => row.signedName ?? "–" },
    { key: "signedAt", header: t("forms.signedAt"), render: (row) => (row.signedAt ? dateTime(row.signedAt) : "–") },
  ];

  return (
    <>
      <Link
        href={basePath}
        className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-brand underline underline-offset-2"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        {t("forms.back")}
      </Link>
      <PageHeader
        title={form.title}
        description={form.description || undefined}
        action={<StatusBadge status={form.status} />}
      />

      {form.status === "draft" ? (
        <Banner tone="neutral" className="mb-4">
          {t("forms.draftNote")}
        </Banner>
      ) : null}
      {form.status === "closed" ? (
        <Banner tone="neutral" className="mb-4">
          {t("forms.closedNote")}
        </Banner>
      ) : null}

      <Card>
        <CardHeader
          title={<span id="form-summary-heading">{t("forms.title")}</span>}
          description={`${audienceLabel(form, t)} · ${t("forms.dueDate")} ${shortDate(form.dueDate)} · ${t("forms.createdBy")} ${form.createdByName}`}
        />
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-ink-2">{t("forms.expected")}</dt>
            <dd className="text-2xl font-semibold text-ink">{detail.expected}</dd>
          </div>
          <div>
            <dt className="text-sm text-ink-2">{t("forms.responded")}</dt>
            <dd className="text-2xl font-semibold text-ink">{detail.responded}</dd>
          </div>
        </dl>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <FormActions formId={form.id} status={form.status} />
          <a
            href={`/api/forms/${encodeURIComponent(form.id)}/export`}
            download
            className={buttonClasses("secondary", "sm")}
          >
            {t("forms.export")}
          </a>
        </div>
        <FormSummary formId={form.id} />
      </Card>

      <section aria-labelledby="form-fields-heading" className="mt-6">
        <Card>
          <CardHeader title={<span id="form-fields-heading">{t("forms.fields")}</span>} />
          {detail.fields.length === 0 ? (
            <p className="text-ink-2">{t("common.none")}</p>
          ) : (
            <ol className="list-inside list-decimal space-y-1 text-ink">
              {detail.fields.map((field) => (
                <li key={field.id}>
                  {field.label}
                  <span className="text-ink-2">
                    {" "}
                    · {t(field.type === "checkbox" ? "forms.fieldType.checkbox" : "forms.fieldType.text")}
                    {field.required ? ` · ${t("forms.fieldRequired")}` : ""}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </section>

      <section aria-labelledby="form-completion-heading" className="mt-6">
        <Card>
          <CardHeader title={<span id="form-completion-heading">{t("forms.completionTable")}</span>} />
          <DataTable
            caption={t("forms.completionTable")}
            columns={columns}
            rows={detail.students}
            rowKey={(row) => row.id}
          />
        </Card>
      </section>
    </>
  );
}
