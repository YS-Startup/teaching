import Link from "next/link";
import { redirect } from "next/navigation";
import { Bot, Check, School, Settings, ShieldCheck, Users } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/server";
import { homeFor } from "@/lib/auth/user";
import { getRequestLocale } from "@/lib/i18n";
import { dictionaryFor, t as translate, type DictKey } from "@/lib/i18n/translate";
import { LanguageProvider } from "@/components/i18n/LanguageProvider";
import { LanguageSwitch } from "@/components/shell/LanguageSwitch";
import { ButtonLink } from "@/components/ui/Button";

const ROLE_CARDS: { icon: typeof Bot; role: DictKey; text: DictKey }[] = [
  { icon: Bot, role: "role.student", text: "landing.student" },
  { icon: Users, role: "role.teacher", text: "landing.teacher" },
  { icon: School, role: "role.parent", text: "landing.parent" },
  { icon: Settings, role: "role.leader", text: "landing.leader" },
];

export default async function LandingPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));
  const locale = await getRequestLocale();
  const dict = dictionaryFor(locale);
  const t = (key: DictKey) => translate(dict, key);

  return (
    <LanguageProvider locale={locale} dict={dict}>
      <div className="flex min-h-dvh flex-col">
        <a href="#main" className="skip-link">
          {t("nav.skip")}
        </a>
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-3 px-4">
            <p className="flex items-center gap-2 font-semibold text-ink">
              <School aria-hidden="true" className="h-5 w-5 text-brand" />
              {t("app.name")}
            </p>
            <div className="flex items-center gap-2">
              <LanguageSwitch />
              <ButtonLink href="/login" size="sm">
                {t("landing.signIn")}
              </ButtonLink>
            </div>
          </div>
        </header>

        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:py-16">
          <h1 className="max-w-3xl text-3xl font-semibold text-ink sm:text-4xl">{t("landing.title")}</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-2">{t("landing.subtitle")}</p>
          <div className="mt-6">
            <ButtonLink href="/login">{t("landing.signIn")}</ButtonLink>
          </div>

          <section aria-labelledby="roles-heading" className="mt-12">
            <h2 id="roles-heading" className="sr-only">
              {t("nav.menu")}
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2">
              {ROLE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <li key={card.role} className="rounded-lg border border-line bg-surface p-4">
                    <p className="flex items-center gap-2 font-semibold text-ink">
                      <Icon aria-hidden="true" className="h-5 w-5 text-brand" />
                      {t(card.role)}
                    </p>
                    <p className="mt-2 text-sm text-ink-2">{t(card.text)}</p>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="safety-heading" className="mt-12 max-w-2xl">
            <h2 id="safety-heading" className="flex items-center gap-2 text-xl font-semibold text-ink">
              <ShieldCheck aria-hidden="true" className="h-5 w-5 text-good" />
              {t("landing.safetyTitle")}
            </h2>
            <ul className="mt-4 space-y-3">
              {(["landing.safety1", "landing.safety2", "landing.safety3", "landing.safety4"] as DictKey[]).map((key) => (
                <li key={key} className="flex gap-3 text-ink">
                  <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-good" />
                  <span>{t(key)}</span>
                </li>
              ))}
            </ul>
          </section>
        </main>

        <footer className="border-t border-line bg-surface">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-ink-2">
            <p>{t("landing.footer")}</p>
            <Link href="/login" className="text-brand underline underline-offset-2">
              {t("landing.signIn")}
            </Link>
          </div>
        </footer>
      </div>
    </LanguageProvider>
  );
}
