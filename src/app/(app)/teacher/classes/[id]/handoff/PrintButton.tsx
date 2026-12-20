"use client";

import { Printer } from "lucide-react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { Button } from "@/components/ui/Button";

/** Prints the hand-off. Hidden on the printout itself. */
export function PrintButton() {
  const { t } = useLanguage();
  return (
    <Button onClick={() => window.print()} className="print:hidden">
      <Printer aria-hidden="true" className="h-4 w-4" />
      {t("handoff.print")}
    </Button>
  );
}
