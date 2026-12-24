import {
  BookOpen,
  Bot,
  ClipboardList,
  FileText,
  House,
  Info,
  Languages,
  LayoutDashboard,
  Lightbulb,
  Mail,
  Megaphone,
  NotebookPen,
  Presentation,
  Settings,
  ShieldAlert,
  Sparkles,
  SquareCheckBig,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import type { SystemAreas } from "@/lib/domain/systems";
import type { DictKey } from "@/lib/i18n/translate";
import type { Role } from "@/lib/types";

export interface NavItem {
  href: string;
  labelKey: DictKey;
  icon: LucideIcon;
  /** Set when the entry exists only for a school whose system has tools for this role. */
  needs?: "teacher" | "parent" | "leader";
}

/** One level of navigation per role. */
export const NAV: Record<Role, NavItem[]> = {
  student: [
    { href: "/student", labelKey: "nav.dashboard", icon: LayoutDashboard },
    { href: "/student/assignments", labelKey: "nav.assignments", icon: ClipboardList },
    { href: "/student/tutor", labelKey: "nav.tutor", icon: Bot },
    { href: "/student/ai-literacy", labelKey: "nav.aiLiteracy", icon: Lightbulb },
    { href: "/ai-features", labelKey: "nav.aiFeatures", icon: Sparkles },
  ],
  teacher: [
    { href: "/teacher", labelKey: "nav.dashboard", icon: LayoutDashboard },
    { href: "/teacher/planner", labelKey: "nav.planner", icon: NotebookPen },
    { href: "/teacher/materials", labelKey: "nav.materials", icon: BookOpen },
    { href: "/teacher/grading", labelKey: "nav.grading", icon: SquareCheckBig },
    { href: "/teacher/tutor", labelKey: "nav.spaces", icon: Bot },
    { href: "/teacher/messages", labelKey: "nav.messages", icon: Mail },
    { href: "/teacher/forms", labelKey: "nav.forms", icon: FileText },
    { href: "/teacher/tools", labelKey: "nav.teachingTools", icon: Languages, needs: "teacher" },
    { href: "/ai-agents", labelKey: "nav.agents", icon: Bot },
    { href: "/ai-features", labelKey: "nav.aiFeatures", icon: Sparkles },
  ],
  parent: [
    { href: "/parent", labelKey: "nav.family", icon: House },
    { href: "/parent/messages", labelKey: "nav.messages", icon: Mail },
    { href: "/parent/ai-info", labelKey: "nav.aiInfo", icon: Info },
    { href: "/parent/forms", labelKey: "nav.forms", icon: FileText },
    { href: "/parent/family-education", labelKey: "nav.familyEducation", icon: Languages, needs: "parent" },
    { href: "/ai-agents", labelKey: "nav.agents", icon: Bot },
    { href: "/ai-features", labelKey: "nav.aiFeatures", icon: Sparkles },
  ],
  leader: [
    { href: "/leader", labelKey: "nav.dashboard", icon: LayoutDashboard },
    { href: "/leader/early-warning", labelKey: "nav.earlyWarning", icon: TriangleAlert },
    { href: "/leader/safety", labelKey: "nav.safety", icon: ShieldAlert },
    { href: "/leader/governance", labelKey: "nav.governance", icon: Settings },
    { href: "/leader/briefings", labelKey: "nav.briefings", icon: Presentation },
    { href: "/leader/announcements", labelKey: "nav.announcements", icon: Megaphone },
    { href: "/leader/forms", labelKey: "nav.forms", icon: FileText },
    { href: "/leader/operations", labelKey: "nav.operations", icon: Languages, needs: "leader" },
    { href: "/ai-agents", labelKey: "nav.agents", icon: Bot },
    { href: "/ai-features", labelKey: "nav.aiFeatures", icon: Sparkles },
  ],
};

/** The entries for a role, without those the school's system has no tools for. */
export function navFor(role: Role, areas: SystemAreas): NavItem[] {
  return NAV[role].filter((item) => !item.needs || areas[item.needs].length > 0);
}

/** How many destinations sit in the mobile tab bar before the rest go under "More". */
export const MOBILE_TABS = 4;

export function isActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  // Only the role's home page uses exact matching, so it does not stay active on every page.
  // The agents' hub is the exception: it stays active on an agent's page.
  return (href.split("/").length > 2 || href === "/ai-agents") && pathname.startsWith(`${href}/`);
}
