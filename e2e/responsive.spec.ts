import { expect, test } from "@playwright/test";
import { expectNoHorizontalScroll, PAGES, signIn, type Role } from "./helpers";

const VIEWPORTS = [
  { name: "small phone", width: 320, height: 568 },
  { name: "phone", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1280, height: 800 },
];

test.describe("responsive layout", () => {
  for (const viewport of VIEWPORTS) {
    for (const role of Object.keys(PAGES) as Role[]) {
      test(`${viewport.name} (${viewport.width}px): ${role} pages fit`, async ({ page }) => {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await signIn(page, role);
        for (const path of PAGES[role]) {
          await page.goto(path);
          await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
          await expectNoHorizontalScroll(page);
        }
      });
    }
  }

  test("phone: tab bar, More sheet with focus handling, stacked tables", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page, "leader");

    // Exactly one navigation is exposed: the tab bar.
    const nav = page.getByRole("navigation", { name: "Primary" });
    await expect(nav).toHaveCount(1);
    await expect(nav.getByRole("link", { name: "Dashboard" })).toBeVisible();

    const more = page.getByRole("button", { name: "More" });
    await more.click();
    const sheet = page.getByRole("dialog", { name: "Menu" });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole("link", { name: "Announcements" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);
    await expect(more).toBeFocused();

    // A data table becomes a stack of cards, not a sideways scroll.
    await page.goto("/leader/governance");
    const display = await page
      .locator("table.data-table tbody td")
      .first()
      .evaluate((cell) => getComputedStyle(cell).display);
    expect(display).toBe("flex");
    await expectNoHorizontalScroll(page);
  });

  test("desktop: sidebar is shown, tab bar is hidden, current page is marked", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await signIn(page, "student");
    const nav = page.getByRole("navigation", { name: "Primary" });
    await expect(nav).toHaveCount(1);
    await expect(nav.getByRole("link", { name: "Assignments" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("button", { name: "More" })).toHaveCount(0);

    await nav.getByRole("link", { name: "Assignments" }).click();
    await expect(nav.getByRole("link", { name: "Assignments" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current", "page");
  });

  test("tablet: navigation is a row of tabs under the top bar", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await signIn(page, "teacher");
    const nav = page.getByRole("navigation", { name: "Primary" });
    await expect(nav).toHaveCount(1);
    await expect(nav.getByRole("link", { name: "Planner" })).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test("keyboard: the skip link reaches the main content", async ({ page }) => {
    await signIn(page, "student");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main")).toBeFocused();
  });
});
