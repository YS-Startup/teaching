import { expect, test } from "@playwright/test";
import { expectNoHorizontalScroll, signIn, signOut } from "./helpers";

/**
 * The China tools in a browser: the hub, and one draft in each role. The
 * rules themselves are covered by the unit and integration tests.
 */
test.describe("the China tools", () => {
  test("teacher: opens the hub, drafts a standard alignment and a homework time estimate", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/teacher/china");
    await expect(page.getByRole("heading", { level: 1, name: "China teaching tools" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Lesson preparation" })).toBeVisible();
    await expectNoHorizontalScroll(page);

    await page.getByRole("link", { name: "Lesson preparation" }).click();
    await page.waitForURL("**/teacher/china/prep");
    await page.getByLabel("Topic (required)").fill("异分母分数加减法");
    await page.getByRole("button", { name: "Draft the alignment" }).click();
    await expect(page.getByText("Written with demo · demo-offline-v1")).toBeVisible();
    await expect(page.getByText("数感").first()).toBeVisible();
    await expect(page.getByText("An AI draft. It quotes no standard text: check every statement against the curriculum standard before you use it.")).toBeVisible();

    await page.goto("/teacher/china/homework");
    await page.getByRole("button", { name: "Estimate the time" }).click();
    await expect(page.getByText("Worked out by rule", { exact: true })).toBeVisible();
    await expect(page.getByText("Estimated total (minutes):")).toBeVisible();
  });

  test("every area lists its tools", async ({ page }) => {
    // The number of tools each area is designed to hold (docs/10-china-ai-features.md §2).
    const areas: Record<string, number> = {
      prep: 9,
      homework: 8,
      chinese: 9,
      stem: 7,
      english: 6,
      exam: 7,
      research: 6,
      homeroom: 10,
      family: 6,
    };
    await signIn(page, "teacher");
    await page.goto("/teacher/china");
    for (const [area, count] of Object.entries(areas)) {
      await page.goto(`/teacher/china/${area}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByLabel("What to draft (required)").locator("option")).toHaveCount(count);
      await expectNoHorizontalScroll(page);
    }

    await signOut(page);
    await signIn(page, "leader");
    await page.goto("/leader/china");
    for (const [area, count] of Object.entries({ compliance: 12, wellbeing: 4, region: 4 })) {
      await page.goto(`/leader/china/${area}`);
      await expect(page.getByLabel("What to draft (required)").locator("option")).toHaveCount(count);
      await expectNoHorizontalScroll(page);
    }

    await signOut(page);
    await signIn(page, "parent");
    await page.goto("/parent/china");
    await expect(page.getByLabel("What to draft (required)").locator("option")).toHaveCount(6);
  });

  test("parent: drafts homework guidance for their own child", async ({ page }) => {
    await signIn(page, "parent");
    await page.goto("/parent/china");
    await page.getByRole("button", { name: "Draft the guidance" }).click();
    await expect(page.getByText("Written by AI, not by a teacher. What the school sets for homework is the teacher's decision.")).toBeVisible();
    await expect(page.getByText("What to avoid", { exact: true })).toBeVisible();
  });

  test("leader: drafts the personal information notice", async ({ page }) => {
    await signIn(page, "leader");
    await page.goto("/leader/china");
    await page.getByRole("link", { name: "Compliance", exact: true }).click();
    await page.waitForURL("**/leader/china/compliance");
    await page.getByRole("button", { name: "Draft the notice" }).click();
    await expect(page.getByText("What is processed and why", { exact: true })).toBeVisible();
    await expect(page.getByText("Guardian consent", { exact: true })).toBeVisible();
  });
});
