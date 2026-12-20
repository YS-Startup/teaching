import { expect, test } from "@playwright/test";
import { signIn, signOut } from "./helpers";

test.describe("teacher", () => {
  test("drafts a quiz with AI, edits it and publishes it to the class", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/teacher/planner");
    await page.getByLabel("Topic (required)").fill("Adding fractions");
    await page.getByRole("button", { name: "Generate draft" }).click();

    await expect(page.getByText("AI-generated draft. Review before use.")).toBeVisible();
    await page.getByLabel("Title").fill("Fractions check");
    await page.getByRole("button", { name: "Publish to class" }).click();
    await expect(page.getByText("Published", { exact: true })).toBeVisible();

    // A student sees the published quiz, without its answer key.
    await signOut(page);
    await signIn(page, "student");
    await page.goto("/student/assignments");
    await page.getByRole("link", { name: /Fractions check/ }).click();
    await expect(page.getByRole("group", { name: /What is 1\/2 \+ 1\/4/ })).toBeVisible();
    await expect(page.getByText("The answer is")).toHaveCount(0);
  });

  test("edits AI feedback before releasing it", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/teacher/grading");
    await expect(page.getByRole("heading", { name: "Feedback drafts to review" })).toBeVisible();
    await page.getByRole("link", { name: /AI draft/ }).first().click();

    await page.getByRole("button", { name: "Generate AI draft" }).click();
    const feedback = page.getByRole("textbox", { name: "Teacher feedback" });
    await expect(feedback).not.toHaveValue("");
    await feedback.fill("Clear method. Next step: write the denominator on every line.");
    await page.getByRole("button", { name: "Approve and release" }).click();

    await expect(page.getByText("Feedback approved and released.")).toBeVisible();
    await expect(feedback).toHaveValue("Clear method. Next step: write the denominator on every line.");
  });

  test("joins a student's tutor session from the monitor", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/teacher/tutor");
    await expect(page.getByRole("cell", { name: "Ethan Wright" })).toBeVisible();
    await page.getByRole("row", { name: /Ethan Wright/ }).getByRole("link", { name: "Open" }).click();
    await expect(page).toHaveURL(/ses_ethan_live$/);

    await page.getByLabel("Send a message to the student").fill("Try drawing a rectangle split into four parts.");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("log", { name: "Conversation" })).toContainText(
      "Try drawing a rectangle split into four parts.",
    );

    // The teacher can extend the time limit, with a reason that is recorded.
    await page.getByLabel("Reason (recorded)").fill("Ethan is close to finishing the problem.");
    await page.getByRole("button", { name: "Give more time" }).click();
    await expect(page.getByRole("log", { name: "Conversation" })).toContainText(
      "Your teacher has given you 10 more minutes",
    );
  });

  test("creates a tutor space and pauses it", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/teacher/tutor");
    const create = page.locator("details").filter({ hasText: "New space" }).first();
    await create.locator("summary").click();
    await create.getByLabel("Title (required)").fill("Word problems");
    await create.getByLabel("Topic (required)").fill("fraction word problems");
    await create.getByRole("button", { name: "New space" }).click();
    await expect(page.getByText("Word problems", { exact: true })).toBeVisible();

    const space = page.getByRole("listitem").filter({ hasText: "Word problems" });
    await space.getByRole("button", { name: "Paused" }).click();
    await expect(space.getByText("Paused", { exact: true })).toBeVisible();
  });

  test("sends a family message with an AI clarity pass", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/teacher/messages");
    await page.getByLabel("Message (required)").fill("Please be advised that we will utilize the time prior to the break in order to review fractions.");
    await page.getByRole("button", { name: "Improve clarity" }).click();
    await expect(page.getByLabel("Message (required)")).toHaveValue(/^Hello,\s+We will use the time before the break/);
    await page.getByLabel("Subject").fill("Fractions practice");
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(page.getByText("Message sent.")).toBeVisible();
  });

  test("prints a substitute hand-off for a class", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/teacher/classes/cls_g5math");
    await page.getByRole("link", { name: "Substitute hand-off" }).click();
    await expect(page).toHaveURL(/\/teacher\/classes\/cls_g5math\/handoff$/);

    await expect(page.getByRole("heading", { level: 1, name: "Grade 5 Math" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Study partner spaces" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Work still due" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Roster" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "Maya Lin" })).toBeVisible();

    // Work that is still due is shown with its questions and hints, but never with the
    // worked explanation a student sees after turning the work in.
    await expect(page.getByText("Adding fractions with unlike denominators").first()).toBeVisible();
    await expect(page.getByText("Rewrite 1/2 as fourths.").first()).toBeVisible();
    const body = await page.locator("main").innerText();
    expect(body).not.toContain("1/2 = 2/4, and 2/4 + 1/4 = 3/4");

    // A class another teacher owns is not there.
    await page.goto("/teacher/classes/cls_g7math/handoff");
    await expect(page.getByText("Page not found")).toBeVisible();
  });
});
