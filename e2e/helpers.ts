import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export const ACCOUNTS = {
  student: { button: "Student · Maya Lin", home: "/student" },
  teacher: { button: "Teacher · Elena Rivera", home: "/teacher" },
  parent: { button: "Parent or guardian · Jordan Lin", home: "/parent" },
  leader: { button: "School leader · Dr. Sarah Chen", home: "/leader" },
} as const;

export type Role = keyof typeof ACCOUNTS;

/** Sign in through the login page's demo-account button. */
export async function signIn(page: Page, role: Role): Promise<void> {
  await page.goto("/login");
  await page.getByRole("button", { name: ACCOUNTS[role].button }).click();
  await page.waitForURL(`**${ACCOUNTS[role].home}`);
}

export async function signOut(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/login");
}

/** The page itself must never scroll sideways (WCAG 1.4.10 reflow). */
export async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

/** Automated check of WCAG 2.2 A and AA rules. A floor, not a substitute for people. */
export async function expectNoA11yViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const summary = results.violations.map(
    (violation) => `${violation.id} (${violation.nodes.length}): ${violation.nodes[0]?.html.slice(0, 160)}`,
  );
  expect(summary).toEqual([]);
}

export const PAGES: Record<Role, string[]> = {
  student: ["/student", "/student/assignments", "/student/assignments/asg_frac_add", "/student/tutor", "/student/ai-literacy", "/ai-features"],
  teacher: ["/teacher", "/teacher/classes/cls_g5math", "/teacher/classes/cls_g5math/handoff", "/teacher/planner", "/teacher/materials", "/teacher/grading", "/teacher/tutor", "/teacher/messages", "/teacher/forms", "/teacher/forms/form_seed_class", "/teacher/tools", "/teacher/tools/prep", "/teacher/tools/homework", "/teacher/tools/chinese", "/teacher/tools/stem", "/teacher/tools/english", "/teacher/tools/exam", "/teacher/tools/research", "/teacher/tools/homeroom", "/teacher/tools/home-school", "/ai-agents", "/ai-agents/lesson_prep", "/ai-features"],
  parent: ["/parent", "/parent/children/stu_maya", "/parent/messages", "/parent/ai-info", "/parent/forms", "/parent/forms/form_seed_trip?studentId=stu_maya", "/parent/family-education", "/ai-agents", "/ai-agents/family_support", "/ai-features"],
  leader: ["/leader", "/leader/early-warning", "/leader/safety", "/leader/governance", "/leader/briefings", "/leader/announcements", "/leader/forms", "/leader/forms/form_seed_trip", "/leader/operations", "/leader/operations/compliance", "/leader/operations/wellbeing", "/leader/operations/region", "/ai-agents", "/ai-agents/compliance_pack", "/ai-features"],
};
