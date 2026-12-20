import Link from "next/link";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { shortDate } from "@/lib/format";
import type { DictKey } from "@/lib/i18n/translate";
import type { StaffFormView } from "@/lib/services/forms";

export type Translate = (key: DictKey, vars?: Record<string, string | number>) => string;

/** Who a form is addressed to, in words. */
export function audienceLabel(form: StaffFormView | { audience: string; gradeLevel: number | null; className: string | null }, t: Translate): string {
  if (form.audience === "grade") {
    return `${t("forms.audience.grade")}: ${t("common.grade")} ${form.gradeLevel ?? ""}`.trim();
  }
  if (form.audience === "class") {
    return `${t("forms.audience.class")}: ${form.className ?? ""}`.trim();
  }
  return t("forms.audience.school");
}

/** The staff list of forms, with how many families have signed each one. */
export function FormsTable({
  forms,
  basePath,
  t,
}: {
  forms: StaffFormView[];
  basePath: string;
  t: Translate;
}) {
  const columns: Column<StaffFormView>[] = [
    {
      key: "title",
      header: t("forms.name"),
      render: (form) => (
        <span>
          <Link
            href={`${basePath}/${form.id}`}
            className="font-medium text-brand underline underline-offset-2"
          >
            {form.title}
          </Link>
          {form.description ? <span className="block text-ink-2">{form.description}</span> : null}
        </span>
      ),
    },
    { key: "audience", header: t("forms.audience"), render: (form) => audienceLabel(form, t) },
    { key: "dueDate", header: t("forms.dueDate"), render: (form) => shortDate(form.dueDate) },
    { key: "status", header: t("common.status"), render: (form) => <StatusBadge status={form.status} /> },
    {
      key: "expected",
      header: t("forms.expected"),
      align: "right",
      render: (form) => String(form.expected),
    },
    {
      key: "responded",
      header: t("forms.responded"),
      align: "right",
      render: (form) => `${form.responded} / ${form.expected}`,
    },
    { key: "createdBy", header: t("forms.createdBy"), render: (form) => form.createdByName },
  ];

  return (
    <DataTable
      caption={t("forms.title")}
      columns={columns}
      rows={forms}
      rowKey={(form) => form.id}
      empty={<EmptyState title={t("forms.empty")} />}
    />
  );
}
