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

  test("drafts a support plan from the factors, and decides for themselves", async ({ page }) => {
    await signIn(page, "leader");
    await page.goto("/leader/early-warning");
    const student = page.getByRole("main").getByRole("listitem").filter({ hasText: "No support plan yet" }).first();
    // Exact, so a review note that happens to contain the words is not matched as well.
    await student.getByText("No support plan yet", { exact: true }).click();
    await student.getByRole("button", { name: "Draft with AI" }).click();

    // The draft fills the fields and says what it is; nothing is saved until the leader saves.
    await expect(student.getByLabel("Goal (required)")).not.toHaveValue("");
    await expect(student.getByText("The factors show what the data says, not why.")).toBeVisible();
    await expect(student.getByText("Support plan saved.")).toHaveCount(0);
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
    // The policy's own Save, not the one beside each tool in the inventory.
    await page.getByRole("region", { name: "AI policy" }).getByRole("button", { name: "Save" }).click();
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

  test("adds an AI tool to the inventory and retires it", async ({ page }) => {
    await signIn(page, "leader");
    await page.goto("/leader/governance");
    await page.getByLabel("Tool name (required)").fill("Homework Helper Pilot");
    await page.getByLabel("What it is for (required)").fill("Practice quizzes for grade 6 maths.");
    await page.getByLabel("Data shared").fill("First name, grade, quiz answers");
    await page.getByLabel("Internal notes").fill("Pilot with one class in the spring.");
    await page.getByRole("button", { name: "Add a tool" }).click();
    await expect(page.getByText("Tool added.")).toBeVisible();

    const row = page.getByRole("row").filter({ hasText: "Homework Helper Pilot" });
    await expect(row).toBeVisible();
    // Retired tools are shown first, so the row stays after the save and the confirmation can be
    // read. With them hidden, the row leaves the list the moment the save is confirmed, and the
    // confirmation is on screen too briefly to wait for.
    await page.getByLabel("Show retired tools").check();
    await row.getByLabel("Change status").selectOption("retired");
    // Choosing is not saving: nothing is written until Save.
    await expect(row.getByText("Status saved.")).toHaveCount(0);
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.getByText("Status saved.")).toBeVisible();
    // A retired tool leaves the list until the leader asks to see it.
    await page.getByLabel("Show retired tools").uncheck();
    await expect(row).toHaveCount(0);
    await page.getByLabel("Show retired tools").check();
    await expect(row).toBeVisible();
  });

  test("records a decision about a flagged student", async ({ page }) => {
    await signIn(page, "leader");
    await page.goto("/leader/early-warning");
    const student = page.getByRole("main").getByRole("listitem").filter({ hasText: "Noah Kim" });
    await student.getByText("Record a review").click();
    await student.getByLabel("Reason for the decision (required)").fill("Called home; a support plan starts on Monday.");
    await student.getByRole("button", { name: "Record decision" }).click();
    await expect(student.getByText("Review recorded.")).toBeVisible();
    await expect(student.getByText("Called home; a support plan starts on Monday.")).toBeVisible();
  });
});
