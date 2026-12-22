"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { cn } from "@/components/ui/cn";
import type { SystemAreas } from "@/lib/domain/systems";
import type { Role } from "@/lib/types";
import { isActive, MOBILE_TABS, NAV, navFor } from "./nav";
import { navLinkClasses } from "./NavList";
import { LanguageSwitch } from "./LanguageSwitch";
import { SignOutButton } from "./SignOutButton";

/**
 * Mobile navigation: up to four destinations in a tab bar, the rest under
 * "More". The sheet traps focus, closes on Escape, and returns focus to the
 * button that opened it.
 */
export function BottomNav({ role, areas }: { role: Role; areas?: SystemAreas }) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const items = areas ? navFor(role, areas) : NAV[role];
  const tabs = items.length > MOBILE_TABS ? items.slice(0, MOBILE_TABS) : items;
  const overflow = items.length > MOBILE_TABS ? items.slice(MOBILE_TABS) : [];
  const [open, setOpen] = useState(false);
  const moreRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const first = sheetRef.current?.querySelector<HTMLElement>("a, button, select");
    first?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        moreRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !sheetRef.current) return;
      const focusable = [...sheetRef.current.querySelectorAll<HTMLElement>("a, button, select")];
      if (focusable.length === 0) return;
      const firstItem = focusable[0];
      const lastItem = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function close() {
    setOpen(false);
    moreRef.current?.focus();
  }

  return (
    <>
      <nav
        aria-label={t("nav.primary")}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
      >
        <ul className="flex">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href} className="flex-1">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-xs font-medium",
                    active ? "text-brand-strong" : "text-ink-2",
                  )}
                >
                  <Icon aria-hidden="true" className="h-5 w-5" />
                  <span className="truncate">{t(item.labelKey)}</span>
                </Link>
              </li>
            );
          })}
          {overflow.length > 0 ? (
            <li className="flex-1">
              <button
                ref={moreRef}
                type="button"
                aria-expanded={open}
                aria-controls="more-sheet"
                onClick={() => setOpen((value) => !value)}
                className={cn(
                  "flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 py-1.5 text-xs font-medium",
                  open ? "text-brand-strong" : "text-ink-2",
                )}
              >
                <Menu aria-hidden="true" className="h-5 w-5" />
                <span>{t("nav.more")}</span>
              </button>
            </li>
          ) : null}
        </ul>
      </nav>

      {open ? (
        <div className="fixed inset-0 z-40 md:hidden print:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={close} aria-hidden="true" />
          <div
            id="more-sheet"
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label={t("nav.menu")}
            className="absolute inset-x-0 bottom-0 rounded-t-lg bg-surface p-4 pb-8 shadow-lg"
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-lg font-semibold text-ink">{t("nav.menu")}</p>
              <button
                type="button"
                onClick={close}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-md text-ink-2 hover:bg-surface-2"
              >
                <X aria-hidden="true" className="h-5 w-5" />
                <span className="sr-only">{t("common.close")}</span>
              </button>
            </div>
            <ul className="space-y-1">
              {overflow.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link href={item.href} className={navLinkClasses(isActive(pathname, item.href))}>
                      <Icon aria-hidden="true" className="h-5 w-5" />
                      {t(item.labelKey)}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <LanguageSwitch />
              <SignOutButton />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
