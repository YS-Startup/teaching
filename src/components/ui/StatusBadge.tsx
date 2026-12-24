"use client";

import {
  CircleAlert,
  CircleCheckBig,
  CircleDashed,
  CircleStop,
  Clock,
  Eye,
  FilePenLine,
  OctagonAlert,
  Radio,
  Send,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { cn } from "./cn";
import type { DictKey } from "@/lib/i18n/translate";

export type Tone = "good" | "warn" | "serious" | "critical" | "info" | "neutral";

const TONE_CLASSES: Record<Tone, string> = {
  good: "bg-good-soft text-good-ink",
  warn: "bg-warn-soft text-warn-ink",
  serious: "bg-serious-soft text-serious-ink",
  critical: "bg-critical-soft text-critical-ink",
  info: "bg-info-soft text-info-ink",
  neutral: "bg-surface-2 text-ink-2",
};

const ICON_CLASSES: Record<Tone, string> = {
  good: "text-good",
  warn: "text-warn",
  serious: "text-serious",
  critical: "text-critical",
  info: "text-info",
  neutral: "text-ink-2",
};

const STATUS: Record<string, { tone: Tone; icon: LucideIcon }> = {
  on_track: { tone: "good", icon: CircleCheckBig },
  watch: { tone: "warn", icon: TriangleAlert },
  concern: { tone: "critical", icon: OctagonAlert },
  assigned: { tone: "info", icon: CircleDashed },
  submitted: { tone: "info", icon: Send },
  graded: { tone: "good", icon: CircleCheckBig },
  draft: { tone: "neutral", icon: FilePenLine },
  published: { tone: "good", icon: CircleCheckBig },
  under_review: { tone: "warn", icon: Clock },
  retired: { tone: "neutral", icon: CircleStop },
  no_action: { tone: "neutral", icon: CircleDashed },
  action_taken: { tone: "good", icon: CircleCheckBig },
  active: { tone: "good", icon: Radio },
  ended: { tone: "neutral", icon: CircleStop },
  limit_reached: { tone: "warn", icon: Clock },
  open: { tone: "warn", icon: CircleAlert },
  acknowledged: { tone: "info", icon: Eye },
  resolved: { tone: "good", icon: CircleCheckBig },
  present: { tone: "good", icon: CircleCheckBig },
  absent: { tone: "critical", icon: OctagonAlert },
  late: { tone: "warn", icon: Clock },
  excused: { tone: "neutral", icon: FilePenLine },
  granted: { tone: "good", icon: CircleCheckBig },
  revoked: { tone: "neutral", icon: CircleStop },
  none: { tone: "neutral", icon: CircleDashed },
  pending: { tone: "warn", icon: Clock },
  approved: { tone: "good", icon: CircleCheckBig },
  monitoring: { tone: "info", icon: Eye },
  closed: { tone: "neutral", icon: CircleStop },
  high: { tone: "critical", icon: OctagonAlert },
  low: { tone: "warn", icon: TriangleAlert },
  // An agent's run, its steps and what it proposes.
  running: { tone: "info", icon: Radio },
  needs_approval: { tone: "warn", icon: Clock },
  done: { tone: "good", icon: CircleCheckBig },
  failed: { tone: "critical", icon: OctagonAlert },
  skipped: { tone: "neutral", icon: CircleDashed },
  superseded: { tone: "neutral", icon: FilePenLine },
  proposed: { tone: "warn", icon: Clock },
  rejected: { tone: "neutral", icon: CircleStop },
};

/**
 * A state with an icon and a word, never colour alone. `status` is the key
 * used by the dictionary (`status.*`) and by the tone table above.
 */
export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  const { t } = useLanguage();
  const entry = STATUS[status] ?? { tone: "neutral" as Tone, icon: CircleDashed };
  const Icon = entry.icon;
  const text = label ?? t(`status.${status}` as DictKey);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap",
        TONE_CLASSES[entry.tone],
        className,
      )}
    >
      <Icon aria-hidden="true" className={cn("h-3.5 w-3.5 shrink-0", ICON_CLASSES[entry.tone])} />
      {text}
    </span>
  );
}

export function toneClasses(tone: Tone): string {
  return TONE_CLASSES[tone];
}
