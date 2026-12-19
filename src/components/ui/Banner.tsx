import type { ReactNode } from "react";
import { cn } from "./cn";
import type { Tone } from "./StatusBadge";

const BANNER: Record<Tone, string> = {
  good: "bg-good-soft text-good-ink border-good",
  warn: "bg-warn-soft text-warn-ink border-warn",
  serious: "bg-serious-soft text-serious-ink border-serious",
  critical: "bg-critical-soft text-critical-ink border-critical",
  info: "bg-info-soft text-info-ink border-info",
  neutral: "bg-surface-2 text-ink border-line",
};

/** A short notice: AI disclosure, a time-limit nudge, a safety message. */
export function Banner({
  tone = "info",
  title,
  children,
  role = "status",
  className,
}: {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  role?: "status" | "alert" | "note";
  className?: string;
}) {
  return (
    <div role={role} className={cn("rounded-md border-l-4 p-3 text-sm", BANNER[tone], className)}>
      {title ? <p className="font-semibold">{title}</p> : null}
      {children ? <div className={cn(Boolean(title) && "mt-1")}>{children}</div> : null}
    </div>
  );
}
