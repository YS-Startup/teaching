import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test.describe("school leader", () => {
  test("reads the dashboard and its table views", async ({ page }) => {
    await signIn(page, "leader");
    await expect(page.getByRole("heading", { name: "School overview" })).toBeVisible();
    await expect(page.getByText("Attendance rate").first()).toBeVisible();

    // Every chart has a table view with the same numbers.
    const tableButtons = page.getByRole("button", { name: "Table view" });
    expect(await tableButtons.count()).toBe(4);
    await tableButtons.first().click();
    await expect(page.getByRole("table").first()).toBeVisible();
    await page.getByRole("button", { name: "Chart view" }).first().click();
  });

  test("creates a support plan for a flagged student", async ({ page }) => {
    await signIn(page, "leader");
    await page.goto("/leader/early-warning");
    await expect(page.getByText("The system flags students. A person decides what support to give.").first()).toBeVisible();

    const first = page.getByRole("main").getByRole("listitem").filter({ hasText: "No support plan yet" }).first();
    await first.getByText("No support plan yet").click();
    await first.getByLabel("Goal (required)").fill("Attend every day this month.");
    await first.getByLabel("Strategy (required)").fill("Morning check-in with the counsellor.");
    await first.getByRole("button", { name: "Save support plan" }).click();
    await expect(page.getByText("Support plan saved.")).toBeVisible();
  });

  test("acknowledges a safety alert with a note", async ({ page }) => {
    await signIn(page, "leader");
    await page.goto("/leader/safety");
    // Find the alert by the student, not by position: the list reorders once it is handled.
    const alert = page.getByRole("main").getByRole("listitem").filter({ hasText: "Owen Gallagher" });
    await expect(alert).toContainText("High");
    await alert.getByLabel("Note (optional)").fill("Meeting with Owen's teacher today.");
    await alert.getByRole("button", { name: "Acknowledge" }).click();
    await expect(alert).toContainText("Acknowledged");
    await expect(alert).toContainText("Meeting with Owen's teacher today.");
  });

  test("changes the AI policy and sees it in the audit log", async ({ page }) => {
    await signIn(page, "leader");
    await page.goto("/leader/governance");
    await page.getByLabel("Default session limit (minutes)").fill("25");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Policy saved.")).toBeVisible();

    await page.getByLabel("Feature", { exact: true }).selectOption("policy");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByRole("cell", { name: "Policy changes" }).first()).toBeVisible();
  });

  test("publishes an announcement", async ({ page }) => {
    await signIn(page, "leader");
    await page.goto("/leader/announcements");
    await page.getByLabel("Topic").fill("Sports day");
    await page.getByLabel("Notes for the draft").fill("Sports day is on Friday. Bring water and a hat.");
    await page.getByRole("button", { name: "Draft with AI" }).click();
    await expect(page.getByLabel("Title (required)")).toHaveValue("Sports day");
    await page.getByRole("button", { name: "Publish" }).click();
    await expect(page.getByRole("status")).toContainText("Published announcements");
    await expect(page.getByText("Sports day is on Friday.").first()).toBeVisible();
  });
});
