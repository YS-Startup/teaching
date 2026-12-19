import { expect, test } from "@playwright/test";
import { ACCOUNTS, signIn, signOut, type Role } from "./helpers";

test.describe("sign in", () => {
  test("signs in and out as each role", async ({ page }) => {
    for (const role of Object.keys(ACCOUNTS) as Role[]) {
      await signIn(page, role);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`${ACCOUNTS[role].home}$`));
      await signOut(page);
    }
  });

  test("shows an error for a wrong password", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("maya.lin@maplegrove.edu");
    await page.getByLabel("Password").fill("wrong-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator("form").getByRole("alert")).toContainText("do not match an account");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("sends an anonymous visitor to the sign-in page", async ({ page }) => {
    await page.goto("/student");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("keeps a student out of teacher pages", async ({ page }) => {
    await signIn(page, "student");
    await page.goto("/teacher/grading");
    await expect(page).toHaveURL(/\/student$/);
  });

  test("keeps a parent out of leader pages", async ({ page }) => {
    await signIn(page, "parent");
    await page.goto("/leader/safety");
    await expect(page).toHaveURL(/\/parent$/);
  });

  test("does not show a signed-in user the sign-in page", async ({ page }) => {
    await signIn(page, "leader");
    await page.goto("/login");
    await expect(page).toHaveURL(/\/leader$/);
  });
});
