import Link from "next/link";
import type { ReactNode } from "react";
import { School } from "lucide-react";
import { LanguageProvider } from "@/components/i18n/LanguageProvider";
import { dictionaryFor, t as translate, type DictKey } from "@/lib/i18n/translate";
import { homeFor } from "@/lib/auth/user";
import { getSystem } from "@/lib/domain/systems";
import type { Locale, User } from "@/lib/types";
import { BottomNav } from "./BottomNav";
import { LanguageSwitch } from "./LanguageSwitch";
import { NavList } from "./NavList";
import { SignOutButton } from "./SignOutButton";

/**
 * The signed-in frame: skip link, top bar, navigation and the main landmark.
 * Desktop has a sidebar, tablets a row of tabs, phones a tab bar.
 */
export function AppShell({
  user,
  schoolName,
  locale,
  systemId,
  children,
}: {
  user: User;
  schoolName: string;
  locale: Locale;
  /** The school system the school runs on; it decides which tool entries the navigation shows. */
  systemId: string;
  children: ReactNode;
}) {
  const dict = dictionaryFor(locale);
  // Only the list of areas crosses to the client components: a system is mostly functions.
  const areas = getSystem(systemId).areas;
  const t = (key: DictKey) => translate(dict, key);

  return (
    <LanguageProvider locale={locale} dict={dict}>
      <div className="flex min-h-dvh flex-col">
        <a href="#main" className="skip-link">
          {t("nav.skip")}
        </a>

        <header className="sticky top-0 z-20 border-b border-line bg-surface print:hidden">
          <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-3 px-4">
            <Link href={homeFor(user.role)} className="flex min-h-11 items-center gap-2 font-semibold text-ink">
              <School aria-hidden="true" className="h-5 w-5 text-brand" />
              <span>{t("app.name")}</span>
              <span className="hidden font-normal text-ink-2 sm:inline">· {schoolName}</span>
            </Link>
            <div className="flex items-center gap-2">
              <LanguageSwitch />
              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium text-ink">{user.name}</p>
                <p className="text-xs text-ink-2">{t(`role.${user.role}` as DictKey)}</p>
              </div>
              <div className="hidden sm:block">
                <SignOutButton />
              </div>
            </div>
          </div>
          <nav aria-label={t("nav.primary")} className="hidden border-t border-line md:block lg:hidden">
            <NavList role={user.role} areas={areas} horizontal />
          </nav>
        </header>

        <div className="mx-auto flex w-full max-w-7xl flex-1">
          <aside className="hidden w-64 shrink-0 border-r border-line p-4 lg:block print:hidden">
            <nav aria-label={t("nav.primary")}>
              <NavList role={user.role} areas={areas} />
            </nav>
          </aside>
          <main id="main" tabIndex={-1} className="min-w-0 flex-1 p-4 pb-24 sm:p-6 md:pb-8">
            {children}
          </main>
        </div>

        <BottomNav role={user.role} areas={areas} />
      </div>
    </LanguageProvider>
  );
}
