import { redirect } from "next/navigation";
import Link from "next/link";
import { School } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/server";
import { homeFor } from "@/lib/auth/user";
import { getRequestLocale } from "@/lib/i18n";
import { dictionaryFor } from "@/lib/i18n/translate";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/db/seed";
import { demoModeEnabled } from "@/lib/demo";
import { LanguageProvider } from "@/components/i18n/LanguageProvider";
import { LanguageSwitch } from "@/components/shell/LanguageSwitch";
import { LoginForm, type DemoAccount } from "./LoginForm";

const ACCOUNTS: DemoAccount[] = [
  { role: "student", email: DEMO_ACCOUNTS.student, name: "Maya Lin" },
  { role: "teacher", email: DEMO_ACCOUNTS.teacher, name: "Elena Rivera" },
  { role: "parent", email: DEMO_ACCOUNTS.parent, name: "Jordan Lin" },
  { role: "leader", email: DEMO_ACCOUNTS.leader, name: "Dr. Sarah Chen" },
];

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));
  const locale = await getRequestLocale();
  const dict = dictionaryFor(locale);
  // The demo sign-in buttons are shown only when the demo school is loaded.
  const accounts = demoModeEnabled() ? ACCOUNTS : [];

  return (
    <LanguageProvider locale={locale} dict={dict}>
      <div className="flex min-h-dvh flex-col">
        <a href="#main" className="skip-link">
          {dict["nav.skip"]}
        </a>
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-3 px-4">
            <Link href="/" className="flex min-h-11 items-center gap-2 font-semibold text-ink">
              <School aria-hidden="true" className="h-5 w-5 text-brand" />
              {dict["app.name"]}
            </Link>
            <LanguageSwitch />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:py-12">
          <LoginForm accounts={accounts} demoPassword={DEMO_PASSWORD} />
        </main>
      </div>
    </LanguageProvider>
  );
}
