import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test.describe("parent", () => {
  test("switches language and reads a child's page", async ({ page }) => {
    await signIn(page, "parent");
    await page.getByLabel("Language").selectOption("es");
    await expect(page.getByRole("heading", { name: "Tu familia" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");

    await page.getByLabel("Idioma").selectOption("en");
    await expect(page.getByRole("heading", { name: "Your family" })).toBeVisible();

    // The child's card, not the pending action that names the child too.
    await page.getByRole("link", { name: /^Maya Lin/ }).click();
    await expect(page.getByRole("heading", { name: "Maya Lin" })).toBeVisible();
    await expect(page.getByText("Last 20 school days")).toBeVisible();
  });

  test("asks for a plain-language explanation of a message", async ({ page }) => {
    // Wei Chen reads Chinese. The message about a "formative assessment" is in
    // the glossary of the offline provider, so it can be explained.
    await page.goto("/login");
    await page.getByLabel("Email").fill("wei.chen@example.com");
    await page.getByLabel("Password").fill("brightpath");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL("**/parent");
    await page.goto("/parent/messages");
    await page.getByRole("button", { name: "解释一下" }).first().click();
    await expect(page.getByText("通俗解释")).toBeVisible();
    await expect(page.getByText(/不是成绩/)).toBeVisible();
  });

  test("is told honestly when the offline provider cannot explain feedback", async ({ page }) => {
    await signIn(page, "parent");
    await page.goto("/parent/children/stu_maya");
    await page.getByRole("button", { name: "Explain this" }).first().click();
    await expect(page.getByText("Plain-language explanation", { exact: true })).toBeVisible();
    await expect(page.getByText("The offline demo provider cannot explain this text.")).toBeVisible();
    await expect(page.getByText("Questions you could ask the teacher").first()).toBeVisible();
  });

  test("reads a plain-language summary of the child's week", async ({ page }) => {
    await signIn(page, "parent");
    await page.goto("/parent/children/stu_maya");
    await page.getByRole("button", { name: "Summarise this week" }).click();

    await expect(page.getByText("Written by AI from the school's records. It is not a teacher's report.").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Going well" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Questions to ask the teacher" })).toBeVisible();
    await expect(page.getByText("How can we help at home?")).toBeVisible();
  });

  test("reports an absence", async ({ page }) => {
    await signIn(page, "parent");
    await page.goto("/parent/children/stu_leo");
    await page.getByLabel("Reason (required)").fill("Dental appointment in the morning.");
    await page.getByRole("button", { name: "Report an absence" }).click();
    await expect(page.getByText("Thank you. The office will confirm.")).toBeVisible();
    await expect(page.getByText("Dental appointment in the morning.")).toBeVisible();
  });

  test("reads a message in the family's language, with the original available", async ({ page }) => {
    // Rosa Martinez reads Spanish. Her inbox has a message translated from English.
    await page.goto("/login");
    await page.getByLabel("Email").fill("rosa.martinez@example.com");
    await page.getByLabel("Password").fill("brightpath");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL("**/parent");

    await page.goto("/parent/messages");
    await expect(page.getByText("Buenos días. Sofia ha faltado tres días este mes.")).toBeVisible();
    // Rosa's whole interface is in Spanish, including the translation label.
    await expect(page.getByText("Traducción automática").first()).toBeVisible();
    await page.getByRole("button", { name: "Ver original" }).first().click();
    await expect(page.getByText("Good morning. Sofia has been absent three days this month.")).toBeVisible();
  });

  test("replies to a teacher", async ({ page }) => {
    await signIn(page, "parent");
    await page.goto("/parent/messages");
    await page.getByLabel("Message (required)").fill("Thank you. We will practise at the weekend.");
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(page.getByText("Thank you. We will practise at the weekend.")).toBeVisible();
  });

  test("sees which AI tools the school has approved", async ({ page }) => {
    await signIn(page, "parent");
    await page.goto("/parent/ai-info");
    await expect(page.getByRole("cell", { name: /Homework Hint Bot/ })).toBeVisible();
    // A tool still under review, and one that was retired, are not on the family's list.
    await expect(page.getByText("Reading Level Checker")).toHaveCount(0);
    await expect(page.getByText("Flashcard Maker")).toHaveCount(0);
  });
});
