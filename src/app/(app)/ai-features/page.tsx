import { requirePageUser } from "@/lib/auth/server";
import { getPageContext } from "@/lib/page-context";
import { FEATURE_DIRECTORY } from "@/lib/ai/directory";
import { Card, CardHeader, PageHeader } from "@/components/ui/Card";
import type { DictKey } from "@/lib/i18n/translate";
import type { Role } from "@/lib/types";

const SECTIONS: { role: Role; titleKey: DictKey }[] = [
  { role: "student", titleKey: "ai.directory.student" },
  { role: "teacher", titleKey: "ai.directory.teacher" },
  { role: "parent", titleKey: "ai.directory.parent" },
  { role: "leader", titleKey: "ai.directory.leader" },
];

/** Every AI feature, what it does and who decides, for anyone signed in. */
export default async function AiFeaturesPage() {
  const user = await requirePageUser(["student", "teacher", "parent", "leader"]);
  const { t } = await getPageContext(user);

  return (
    <>
      <PageHeader title={t("ai.directory.title")} description={t("ai.directory.intro")} />
      <div className="space-y-6">
        {SECTIONS.map((section) => {
          const entries = FEATURE_DIRECTORY.filter((entry) => entry.roles.includes(section.role));
          return (
            <section key={section.role} aria-labelledby={`ai-${section.role}-heading`}>
              <Card>
                <CardHeader title={<span id={`ai-${section.role}-heading`}>{t(section.titleKey)}</span>} />
                <dl className="space-y-3">
                  {entries.map((entry) => (
                    <div key={entry.feature} className="border-b border-line pb-3 last:border-b-0 last:pb-0">
                      <dt className="font-medium text-ink">{t(`feature.${entry.feature}` as DictKey)}</dt>
                      <dd className="mt-1 text-sm text-ink-2">{t(`ai.${entry.feature}.about` as DictKey)}</dd>
                    </div>
                  ))}
                </dl>
              </Card>
            </section>
          );
        })}
      </div>
    </>
  );
}
