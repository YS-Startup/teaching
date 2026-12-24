import { expect, test } from "@playwright/test";
import { expectNoA11yViolations, expectNoHorizontalScroll, signIn } from "./helpers";

/**
 * The AI agents in a browser: one run in each role that may start one, a
 * proposal that is decided by the person, and a run opened again from the
 * list. The rules themselves are covered by the unit and integration tests.
 *
 * A test may be retried after one that already started runs, so nothing here
 * depends on how many runs or forms exist before it.
 */
test.describe("the AI agents", () => {
  test("teacher: prepares a lesson, opens the run again, then decides on a family update", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/ai-agents");
    await expect(page.getByRole("heading", { level: 1, name: "AI agents" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Lesson preparation" }).first()).toBeVisible();
    await expectNoHorizontalScroll(page);

    await page.getByRole("link", { name: "Lesson preparation" }).first().click();
    await page.waitForURL("**/ai-agents/lesson_prep");
    await page.getByLabel("Topic (required)").fill("异分母分数加减法");
    await page.getByRole("button", { name: "Start the agent" }).click();

    await expect(page.getByText("Finished", { exact: true })).toBeVisible();
    await expect(page.getByText("Every check passed.")).toBeVisible();
    await expect(page.getByText("Agent model: demo · demo-offline-v1")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Curriculum standard alignment" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Lesson design" })).toBeVisible();
    await expect(page.getByText("数感").first()).toBeVisible();
    await expectNoHorizontalScroll(page);
    await expectNoA11yViolations(page);

    // Back to the form, and the run stays where it is.
    await page.getByRole("button", { name: "Start another run" }).click();
    await expect(page.getByLabel("Topic (required)")).toBeVisible();

    // The run is the teacher's own, and is opened again from the list.
    await page.goto("/ai-agents");
    const runs = page.getByRole("region", { name: "Your recent runs" });
    await runs.getByRole("link", { name: "Lesson preparation" }).first().click();
    await page.waitForURL(/\?run=run_/);
    await expect(page.getByRole("heading", { name: "Lesson design" })).toBeVisible();
    // Discarding asks first, and can be called off.
    await page.getByRole("button", { name: "Discard this run" }).click();
    await expect(page.getByRole("button", { name: "Discard it for good" })).toBeVisible();
    await page.getByRole("button", { name: "Keep this run" }).click();
    await expect(page.getByRole("button", { name: "Discard this run" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Lesson design" })).toBeVisible();

    // A run that proposes something stops and waits. Nothing is sent until the teacher decides.
    await page.goto("/ai-agents/family_outreach");
    await page.getByLabel("Topic (required)").fill("本周学习近况");
    await page.getByRole("button", { name: "Start the agent" }).click();
    await expect(page.getByText("Waiting for you", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Send this update to the families of the class" })).toBeVisible();
    await expect(page.getByLabel("Subject")).not.toHaveValue("");
    await page.getByRole("button", { name: "Reject" }).click();
    await expect(page.getByText("Rejected. Nothing was done.")).toBeVisible();
    await expect(page.getByText("Finished", { exact: true })).toBeVisible();
  });

  test("leader: drafts the compliance pack and creates the consent form as a draft", async ({ page }) => {
    await signIn(page, "leader");
    await page.goto("/ai-agents/compliance_pack");
    await page.getByRole("button", { name: "Start the agent" }).click();
    await expect(page.getByText("Waiting for you", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Create a draft consent form" })).toBeVisible();
    await page.getByRole("button", { name: "Approve" }).click();
    await expect(page.getByText("The draft form was created. Open Forms to review it.")).toBeVisible();

    await page.goto("/leader/forms");
    await expect(page.getByText("Maple Grove K-8 School学生个人信息处理监护人同意书").first()).toBeVisible();
  });

  test("parent: gets family support for their own child", async ({ page }) => {
    await signIn(page, "parent");
    await page.goto("/ai-agents/family_support");
    await page.getByLabel("Topic (required)").fill("作业拖拉");
    await page.getByRole("button", { name: "Start the agent" }).click();
    await expect(page.getByText("Finished", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Homework guidance for families" })).toBeVisible();
    await expect(page.getByText("Proposed actions")).toBeVisible();
    await expect(page.getByText("This agent proposes nothing. It only drafts.")).toBeVisible();
  });

  test("student: has no agents", async ({ page }) => {
    await signIn(page, "student");
    await page.goto("/ai-agents");
    await page.waitForURL("**/student");
    await expect(page.getByRole("link", { name: "AI agents" })).toHaveCount(0);
  });
});
