import Link from "next/link";
import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { listFormsForParent } from "@/lib/services/forms";
import { formatDate } from "@/lib/domain/dates";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default async function ParentFormsPage() {
  const user = await requirePageUser(["parent"]);
  const { locale, t } = await getPageContext(user);
  // What still needs a signature comes first.
  const entries = listFormsForParent(user).sort((a, b) => Number(a.responded) - Number(b.responded));

  return (
    <>
      <PageHeader title={t("forms.yours")} description={t("forms.familyIntro")} />

      <section aria-labelledby="family-forms-heading">
        <Card>
          <CardHeader title={<span id="family-forms-heading">{t("forms.yours")}</span>} />
          {entries.length === 0 ? (
            <EmptyState title={t("forms.noForms")} />
          ) : (
            <ul className="space-y-3">
              {entries.map((entry) => (
                <li
                  key={`${entry.formId}:${entry.studentId}`}
                  className="rounded-md border border-line p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-ink">{entry.title}</p>
                      <p className="text-sm text-ink-2">
                        {t("forms.forChild", { child: entry.studentName })} · {t("forms.dueDate")}{" "}
                        {formatDate(entry.dueDate, locale)}
                      </p>
                    </div>
                    <StatusBadge
                      status={entry.responded ? "approved" : "pending"}
                      label={t(entry.responded ? "forms.signed" : "forms.needsSignature")}
                    />
                  </div>
                  <p className="mt-2">
                    <Link
                      href={`/parent/forms/${entry.formId}?studentId=${entry.studentId}`}
                      aria-describedby={`family-form-${entry.formId}-${entry.studentId}`}
                      className="text-brand underline underline-offset-2"
                    >
                      {t(entry.responded ? "forms.record" : "forms.sign")}
                    </Link>
                    {/* Several links share one label, so each names its form and child as a description. */}
                    <span id={`family-form-${entry.formId}-${entry.studentId}`} className="sr-only">
                      {t("forms.forChild", { child: entry.studentName })} · {entry.title}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </>
  );
}
