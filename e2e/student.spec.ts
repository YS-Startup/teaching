import { expect, test } from "@playwright/test";
import { signIn, signOut } from "./helpers";

test.describe("student", () => {
  test("turns in an assignment and sees the score", async ({ page }) => {
    await signIn(page, "student");
    await page.getByRole("link", { name: /Adding fractions with unlike denominators/ }).click();
    await expect(page).toHaveURL(/asg_frac_add$/);

    await page.getByRole("group", { name: /What is 1\/2 \+ 1\/4/ }).getByRole("radio", { name: "3/4" }).check();
    await page.getByRole("group", { name: /What is 1\/3 \+ 1\/6/ }).getByRole("radio", { name: "1/2" }).check();
    await page.getByLabel("Your answer 3").fill("1/2");
    await page.getByLabel("Your answer 4").fill("4/3");
    await page.getByRole("button", { name: "Turn in" }).click();

    await expect(page.getByText("6 / 6")).toBeVisible();
    await expect(page.getByText("Correct").first()).toBeVisible();
    // The turn-in form is gone: work can be submitted once.
    await expect(page.getByRole("button", { name: "Turn in" })).toHaveCount(0);
  });

  test("gets a hint, not the answer, from the study partner", async ({ page }) => {
    await signIn(page, "student");
    await page.goto("/student/tutor");
    await page.getByRole("button", { name: "Start a session" }).first().click();
    await page.waitForURL(/\/student\/tutor\/ses_/);

    // The tool says what it is before the first message.
    await expect(page.getByText("This is an AI study partner").first()).toBeVisible();

    await page.getByLabel("Type your thinking").fill("What is 1/2 + 1/4?");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText(/what have you tried/i)).toBeVisible();

    await page.getByLabel("Type your thinking").fill("I think I need to make the bottoms the same");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText(/^Hint:/)).toBeVisible();

    const log = page.getByRole("log", { name: "Conversation" });
    await expect(log).not.toContainText("The answer is");
    await expect(log).not.toContainText("3/4.");

    await page.getByRole("button", { name: "Ask my teacher" }).click();
    await expect(page.getByText("Your teacher has been asked to join")).toBeVisible();

    await page.getByRole("button", { name: "End session" }).click();
    // After some work, the student may write one sentence about what they learned, or end without writing.
    await expect(page.getByLabel("One thing I learned today")).toBeVisible();
    await page.getByRole("button", { name: "End without writing" }).click();
    // The student stays on the page to read a short recap of what they did. It states no answer.
    await expect(page.getByText("Session recap")).toBeVisible();
    await expect(log).toContainText("You worked on adding fractions with unlike denominators");
    await expect(log).not.toContainText("3/4");

    await page.getByRole("link", { name: "Back to the study partner" }).click();
    await expect(page).toHaveURL(/\/student\/tutor$/);
  });

  test("is told when a parent has not allowed the study partner", async ({ page }) => {
    // The parent turns it off for Maya.
    await signIn(page, "parent");
    await page.goto("/parent/ai-info");
    const row = page.getByRole("listitem").filter({ hasText: "Maya Lin" });
    await row.getByRole("button", { name: "Not allowed", exact: true }).click();
    await expect(row.getByRole("button", { name: "Not allowed", exact: true })).toHaveAttribute("aria-pressed", "true");
    await signOut(page);

    await signIn(page, "student");
    await expect(page.getByText("A parent or guardian has not given permission")).toBeVisible();
    await page.goto("/student/tutor");
    await expect(page.getByRole("button", { name: "Start a session" }).first()).toBeDisabled();

    // Put the permission back so later tests start from the seeded state.
    await signOut(page);
    await signIn(page, "parent");
    await page.goto("/parent/ai-info");
    const restored = page.getByRole("listitem").filter({ hasText: "Maya Lin" });
    await restored.getByRole("button", { name: "Allowed", exact: true }).click();
    await expect(restored.getByRole("button", { name: "Allowed", exact: true })).toHaveAttribute("aria-pressed", "true");
  });

  test("completes an AI literacy lesson", async ({ page }) => {
    await signIn(page, "student");
    await page.goto("/student/ai-literacy");
    const lesson = page.getByRole("listitem").filter({ hasText: "3. Check the answer" });
    await lesson.getByRole("radio", { name: /Check: 1\/2 is 2\/4/ }).check();
    await lesson.getByRole("button", { name: "Check my answer" }).click();
    await expect(lesson.getByText("That is right.")).toBeVisible();
    await expect(lesson.getByRole("button", { name: "Check my answer" })).toBeDisabled();
  });

  test("asks the study partner for word help and for simpler wording", async ({ page }) => {
    await signIn(page, "student");
    await page.goto("/student/tutor");
    await page.getByRole("button", { name: "Start a session" }).first().click();
    await page.waitForURL(/\/student\/tutor\/ses_/);
    const log = page.getByRole("log", { name: "Conversation" });

    // One ordinary turn, so there is a message from the study partner to restate.
    await page.getByLabel("Type your thinking").fill("What is 1/2 + 1/4?");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText(/what have you tried/i)).toBeVisible();

    await page.getByRole("button", { name: "What does this word mean?" }).click();
    await page.getByLabel("Type one word from the task.").fill("denominator");
    await page.getByRole("button", { name: "Ask the study partner" }).click();
    await expect(log).toContainText("bottom number");
    await expect(log).not.toContainText("3/4.");

    await page.getByRole("button", { name: "Say it another way" }).click();
    await expect(log).toContainText("Here is the same idea again:");
  });

  test("writes one thing learned as the session ends", async ({ page }) => {
    await signIn(page, "student");
    await page.goto("/student/tutor");
    await page.getByRole("button", { name: "Start a session" }).first().click();
    await page.waitForURL(/\/student\/tutor\/ses_/);

    await page.getByLabel("Type your thinking").fill("What is 1/2 + 1/4?");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText(/what have you tried/i)).toBeVisible();
    await page.getByLabel("Type your thinking").fill("I think I need to make the bottoms the same");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText(/^Hint:/)).toBeVisible();

    await page.getByRole("button", { name: "End session" }).click();
    await page.getByLabel("One thing I learned today").fill("I learned to find a common denominator.");
    await page.getByRole("button", { name: "Send and end" }).click();

    const log = page.getByRole("log", { name: "Conversation" });
    await expect(log).toContainText("I learned to find a common denominator.");
    await expect(log).toContainText("What is one example of adding fractions with unlike denominators");
    await expect(page.getByText("Session recap")).toBeVisible();
    await expect(log).not.toContainText("3/4.");
  });

  test("gets a guiding question, not the answer, on an assignment the teacher opened", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/teacher/classes/cls_g5math");
    // Work the first student test has not turned in yet.
    const row = page.getByRole("row", { name: /Fraction word problems/ });
    await row.getByLabel("Stuck starters").selectOption("1");
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.getByText("Saved.")).toBeVisible();
    await signOut(page);

    await signIn(page, "student");
    await page.goto("/student/assignments/asg_frac_word");
    const first = page.getByRole("group").first();
    await expect(first.getByRole("button", { name: "Help me start" })).toBeVisible();
    await first.getByRole("button", { name: "Help me start" }).click();
    await first.getByRole("button", { name: "Ask", exact: true }).click();
    await expect(first.getByText("What does the question ask you to find?")).toBeVisible();
    await expect(first.getByText("You can ask 4 more times on this question.")).toBeVisible();
    // A guiding question, not the answer to the first question.
    await expect(first).not.toContainText("The answer is");
  });
});
