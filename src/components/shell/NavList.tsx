"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { cn } from "@/components/ui/cn";
import type { SystemAreas } from "@/lib/domain/systems";
import type { Role } from "@/lib/types";
import { isActive, NAV, navFor } from "./nav";

export function navLinkClasses(active: boolean): string {
  return cn(
    "flex min-h-11 items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
    active ? "bg-brand-soft text-brand-strong" : "text-ink hover:bg-surface-2",
  );
}

/** Sidebar list for desktop and the horizontal row for tablets. */
export function NavList({ role, areas, horizontal = false }: { role: Role; areas?: SystemAreas; horizontal?: boolean }) {
  const pathname = usePathname();
  const { t } = useLanguage();
  return (
    <ul className={cn(horizontal ? "flex gap-1 overflow-x-auto px-4 py-1" : "space-y-1")}>
      {(areas ? navFor(role, areas) : NAV[role]).map((item) => {
        const Icon = item.icon;
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href} className={cn(horizontal && "shrink-0")}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(navLinkClasses(active), horizontal && "whitespace-nowrap")}
            >
              <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
              {t(item.labelKey)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
