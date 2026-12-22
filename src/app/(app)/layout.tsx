import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth/server";
import { getRequestLocale } from "@/lib/i18n";
import { getSchool } from "@/lib/services/school";
import { AppShell } from "@/components/shell/AppShell";

/** Every signed-in page shares this frame. Role checks happen in each page. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const locale = await getRequestLocale(user.locale);
  const school = getSchool(user.schoolId);
  return (
    <AppShell user={user} schoolName={school.name} locale={locale} systemId={school.policy.system}>
      {children}
    </AppShell>
  );
}
