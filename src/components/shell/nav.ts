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
import type { DictKey } from "@/lib/i18n/translate";
import type { Role } from "@/lib/types";

export interface NavItem {
  href: string;
  labelKey: DictKey;
  icon: LucideIcon;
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
    { href: "/teacher/china", labelKey: "nav.chinaTeacher", icon: Languages },
    { href: "/ai-features", labelKey: "nav.aiFeatures", icon: Sparkles },
  ],
  parent: [
    { href: "/parent", labelKey: "nav.family", icon: House },
    { href: "/parent/messages", labelKey: "nav.messages", icon: Mail },
    { href: "/parent/ai-info", labelKey: "nav.aiInfo", icon: Info },
    { href: "/parent/forms", labelKey: "nav.forms", icon: FileText },
    { href: "/parent/china", labelKey: "nav.chinaParent", icon: Languages },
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
    { href: "/leader/china", labelKey: "nav.chinaLeader", icon: Languages },
    { href: "/ai-features", labelKey: "nav.aiFeatures", icon: Sparkles },
  ],
};

/** How many destinations sit in the mobile tab bar before the rest go under "More". */
export const MOBILE_TABS = 4;

export function isActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  // Only the role's home page uses exact matching, so it does not stay active on every page.
  return href.split("/").length > 2 && pathname.startsWith(`${href}/`);
}
