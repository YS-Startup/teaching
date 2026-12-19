import type { ReactNode } from "react";
import { cn } from "./cn";

export interface StatTileProps {
  label: string;
  value: string;
  caption?: ReactNode;
  /** The one number a view leads with: larger, proportional figures. */
  hero?: boolean;
}

/** A single headline number. Use instead of a one-bar chart. */
export function StatTile({ label, value, caption, hero = false }: StatTileProps) {
  return (
    <div className="bg-surface border border-line rounded-lg p-4">
      <p className="text-sm text-ink-2">{label}</p>
      <p className={cn("font-semibold text-ink mt-1", hero ? "text-4xl" : "text-3xl")}>{value}</p>
      {caption ? <p className="text-sm text-ink-2 mt-1">{caption}</p> : null}
    </div>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{children}</div>;
}
