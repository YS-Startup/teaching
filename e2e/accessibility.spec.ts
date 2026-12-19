import { expect, test } from "@playwright/test";
import { expectNoA11yViolations, PAGES, signIn, type Role } from "./helpers";

test.describe("accessibility", () => {
  for (const role of Object.keys(PAGES) as Role[]) {
    test(`${role}: pages pass automated WCAG 2.2 A and AA checks`, async ({ page }) => {
      await signIn(page, role);
      for (const path of PAGES[role]) {
        await page.goto(path);
        await expectNoA11yViolations(page);
      }
    });
  }

  test("public pages pass automated checks", async ({ page }) => {
    for (const path of ["/", "/login"]) {
      await page.goto(path);
      await expectNoA11yViolations(page);
    }
  });

  test("a live tutor session passes automated checks", async ({ page }) => {
    await signIn(page, "student");
    await page.goto("/student/tutor");
    await page.getByRole("button", { name: "Start a session" }).first().click();
    await page.waitForURL(/\/student\/tutor\/ses_/);
    await expectNoA11yViolations(page);
  });

  test("structure: one first-level heading, a skip link and labelled controls", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/teacher/planner");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("link", { name: "Skip to main content" })).toHaveCount(1);
    await expect(page.getByRole("main")).toHaveCount(1);

    // Every form control on the page has an accessible name.
    const unnamed = await page.locator("input, select, textarea").evaluateAll((controls) =>
      controls
        .filter((control) => {
          const element = control as HTMLInputElement;
          if (element.type === "hidden") return false;
          const byLabel = element.labels && element.labels.length > 0;
          return !byLabel && !element.getAttribute("aria-label") && !element.getAttribute("aria-labelledby");
        })
        .map((control) => (control as HTMLElement).outerHTML.slice(0, 120)),
    );
    expect(unnamed).toEqual([]);
  });
});
