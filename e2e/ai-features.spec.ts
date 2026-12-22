import { expect, test } from "@playwright/test";
import { signIn, signOut } from "./helpers";

/**
 * The fifty AI features in a browser. One or two flows per area, enough to
 * show that a draft reaches the page, is labelled, and does nothing until a
 * person acts. The rules themselves are covered by the unit and integration
 * tests.
 */
test.describe("the fifty AI features", () => {
  test("teacher: drafts an exit ticket, rates it, and moves to another tool", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/teacher/materials");
    await page.getByLabel("Topic (required)").fill("Adding fractions with unlike denominators");
    await page.getByRole("button", { name: "Draft exit ticket" }).click();

    await expect(page.getByText("Exit ticket: Adding fractions with unlike denominators")).toBeVisible();
    await expect(page.getByText("An AI draft. Check every answer before you use it.")).toBeVisible();
    await expect(page.getByText("Written with demo · demo-offline-v1")).toBeVisible();
    await expect(page.getByText("Add 1/3 + 1/6. Show your working.")).toBeVisible();

    await page.getByRole("button", { name: "Useful", exact: true }).click();
    await expect(page.getByText("Thank you. Your rating was recorded.")).toBeVisible();

    // The draft of the first tool is not shown under the second.
    await page.getByLabel("What to draft").selectOption({ label: "Common misconceptions" });
    await expect(page.getByText("Exit ticket: Adding fractions with unlike denominators")).toHaveCount(0);
    await page.getByRole("button", { name: "Draft misconceptions" }).click();
    await expect(page.getByText("What you might see").first()).toBeVisible();
  });

  test("teacher: drafts a reply and a good news message into the composer without sending", async ({ page }) => {
    // A parent writes first, so the teacher has a message to reply to about a student they teach.
    await signIn(page, "parent");
    await page.goto("/parent/messages");
    await page.getByLabel("To (required)").selectOption({ label: "Elena Rivera (Teacher) · Maya Lin" });
    await page.getByLabel("Message (required)").fill("Maya will be away on Friday for a family event.");
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(page.getByText("Message sent.")).toBeVisible();
    await signOut(page);

    await signIn(page, "teacher");
    await page.goto("/teacher/messages");
    const body = page.getByLabel("Message (required)");
    const reply = page.getByRole("listitem").filter({ hasText: "Maya will be away on Friday" });
    await reply.getByLabel("Your rough notes (required)").fill("Thank you for letting me know. I will set the work aside for Maya.");
    await reply.getByRole("button", { name: "Draft a reply" }).click();
    await reply.getByRole("button", { name: "Use this reply" }).click();
    await expect(body).toHaveValue(/Thank you for letting me know/);
    await expect(page.getByText("The reply is in the message box. Read it before you send.")).toBeVisible();
    // Nothing was sent.
    await expect(page.getByText("Message sent.")).toHaveCount(0);

    // The draft was made for one family. Choosing another clears it, so it cannot be sent to them.
    const to = page.getByLabel("To (required)");
    const options = await to.locator("option").evaluateAll((items) => items.map((item) => (item as HTMLOptionElement).value));
    const current = await to.inputValue();
    const other = options.find((value) => value !== current);
    await to.selectOption(other ?? "");
    await expect(body).toHaveValue("");

    // A good news message about a student the teacher teaches.
    const maya = await to.locator("option", { hasText: "Maya Lin" }).first().getAttribute("value");
    await to.selectOption(maya ?? "");
    await page.getByRole("button", { name: "Draft good news" }).click();
    await page.getByRole("button", { name: "Use this message" }).click();
    await expect(body).not.toHaveValue("");
    await expect(page.getByText("The facts in this draft")).toBeVisible();
  });

  test("teacher: drafts a class update and stops at the confirmation", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/teacher/messages");
    await page.getByLabel("Note for families").fill("We are starting fractions this week.");
    await page.getByRole("button", { name: "Draft the update" }).click();

    await expect(page.getByText("An AI draft. Read all three versions before you send.")).toBeVisible();
    await expect(page.getByLabel("English")).toHaveValue(/fractions/);
    await page.getByRole("button", { name: "Send to families" }).click();
    await expect(page.getByText(/It cannot be taken back/)).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByText(/It cannot be taken back/)).toHaveCount(0);
  });

  test("teacher: a form draft fills the form and saves nothing", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/teacher/forms");
    await page.getByLabel("What is the form for?").fill("A trip to the science museum, with consent and an emergency number.");
    await page.getByRole("button", { name: "Draft the form" }).click();
    await page.getByRole("button", { name: "Fill the form with this draft" }).click();

    await expect(page.getByLabel("Title (required)")).not.toHaveValue("");
    await expect(page.getByText("The fields are filled in. Check them before you save.")).toBeVisible();
    await expect(page.getByText("Form created.")).toHaveCount(0);
  });

  test("teacher: describes the class's study-partner use and drafts a cover lesson", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/teacher/classes/cls_g5math");
    await page.getByRole("button", { name: "Describe the last 30 days" }).click();
    await expect(page.getByText("How the class uses the study partner").first()).toBeVisible();
    await expect(page.getByText("Counts for the last 30 days")).toBeVisible();

    await page.goto("/teacher/classes/cls_g5math/handoff");
    await page.getByRole("button", { name: "Draft a cover lesson" }).click();
    await expect(page.getByText("Check the timings and the work against your class before you leave it.")).toBeVisible();
    await expect(page.getByText("Timeline").first()).toBeVisible();
  });

  test("teacher: drafts reference problems for a new space without saving it", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/teacher/tutor");
    const create = page.locator("details").filter({ hasText: "New space" }).first();
    await create.locator("summary").click();
    await create.getByLabel("Title (required)").fill("Drafted space");
    await create.getByLabel("Topic (required)").fill("adding fractions");
    await create.getByRole("button", { name: "Draft reference problems" }).click();
    await create.getByRole("button", { name: "Use these problems" }).click();

    await expect(create.getByText("Reference problems: 3")).toBeVisible();
    await expect(create.getByText("The problems are on the form. Save the space to store them.")).toBeVisible();
    await expect(page.getByText("Drafted space", { exact: true })).toHaveCount(0);
  });

  test("teacher: drafts a message into a live session without sending it", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/teacher/tutor/ses_ethan_live");
    await page.getByRole("button", { name: "Draft a message" }).click();
    await page.getByRole("button", { name: "Put it in the message box" }).click();

    const box = page.getByLabel("Send a message to the student");
    await expect(box).not.toHaveValue("");
    await expect(page.getByText("The draft is in the message box. Edit it if you want, then send it.")).toBeVisible();
  });

  test("parent: asks for ideas for home and for the term so far", async ({ page }) => {
    await signIn(page, "parent");
    await page.goto("/parent/children/stu_maya");

    await page.getByRole("button", { name: "Suggest activities" }).click();
    await expect(page.getByText("Ideas for home").first()).toBeVisible();
    await expect(page.getByText("An AI draft, not a teacher's instructions. You choose what to do at home.")).toBeVisible();
    await expect(page.getByText("What to do").first()).toBeVisible();

    await page.getByRole("button", { name: "Explain the term" }).click();
    await expect(page.getByText("The term so far").first()).toBeVisible();
    await expect(page.getByText("What to ask the teacher").first()).toBeVisible();
  });

  test("parent: summarises messages and drafts a reply without sending", async ({ page }) => {
    await signIn(page, "parent");
    await page.goto("/parent/messages");

    await page.getByRole("button", { name: "Summarise my messages" }).click();
    await expect(page.getByText("Your recent messages").first()).toBeVisible();
    await expect(page.getByText(/Check it against the messages below before you act on it/)).toBeVisible();

    await page.getByRole("button", { name: "Help me write this" }).click();
    await page.getByLabel("Your notes (required)").fill("Thank you. Maya will bring the form back on Monday.");
    await page.getByRole("button", { name: "Draft a reply" }).click();
    await page.getByRole("button", { name: "Use this reply" }).click();
    await expect(page.getByLabel("Message (required)")).toHaveValue(/Maya will bring the form back on Monday/);
    await expect(page.getByText("Message sent.")).toHaveCount(0);
  });

  test("parent: asks what to say about AI at home", async ({ page }) => {
    await signIn(page, "parent");
    await page.goto("/parent/ai-info");
    await page.getByRole("button", { name: "Suggest what to say" }).click();
    await expect(page.getByText("Talking about AI at home").first()).toBeVisible();
    await expect(page.getByText("Try saying").first()).toBeVisible();
  });

  test("leader: drafts briefings and safety patterns", async ({ page }) => {
    await signIn(page, "leader");
    await page.goto("/leader/briefings");
    await page.getByLabel("What to draft").selectOption({ label: "Early-warning briefing" });
    await page.getByRole("button", { name: "Draft briefing" }).click();
    await expect(page.getByText("The picture").first()).toBeVisible();
    await expect(page.getByText("Questions for the team").first()).toBeVisible();

    await page.getByLabel("What to draft").selectOption({ label: "Staff briefing" });
    await page.getByRole("button", { name: "Draft briefing" }).click();
    await expect(page.getByText("Talking points").first()).toBeVisible();

    await page.goto("/leader/safety");
    await page.getByRole("button", { name: "Draft patterns" }).click();
    await expect(page.getByText("Safety patterns").first()).toBeVisible();
  });

  test("leader: drafts an outreach plan for a student flagged for attendance", async ({ page }) => {
    await signIn(page, "leader");
    await page.goto("/leader/early-warning");
    const student = page.getByRole("main").getByRole("listitem").filter({ hasText: "Chronic absence" }).first();
    await student.getByRole("button", { name: "Draft outreach plan" }).click();
    await expect(student.getByText("The plan").first()).toBeVisible();
    await expect(student.getByText("An AI draft. Nothing is sent until a person sends it.")).toBeVisible();
  });

  test("leader: rewrites the policy statement and a tool's family wording without saving", async ({ page }) => {
    await signIn(page, "leader");
    await page.goto("/leader/governance");

    // The seeded statement is already plain, so the draft may read the same. What matters here is that
    // nothing is saved until the leader saves the policy.
    await page.getByRole("button", { name: "Draft plain-language statement" }).click();
    await expect(page.getByRole("heading", { name: "What a family would still not know" })).toBeVisible();
    await page.getByRole("button", { name: "Use this" }).first().click();
    await expect(page.getByText("Policy saved.")).toHaveCount(0);

    const purpose = page.getByLabel("What it is for (required)");
    const purposeBefore = await purpose.inputValue();
    await page.getByLabel("Tool name (required)").fill("Reading Partner");
    await purpose.fill("Utilizes speech synthesis in order to provide accommodations for learners.");
    await page.getByRole("button", { name: "Draft family wording" }).click();
    await page.getByRole("button", { name: "Use this" }).last().click();
    await expect(purpose).not.toHaveValue(purposeBefore);
    await expect(page.getByText("Tool added.")).toHaveCount(0);
  });

  test("leader: sees the draft rating in the audit log", async ({ page }) => {
    await signIn(page, "leader");
    await page.goto("/leader/governance");
    await page.getByLabel("Feature", { exact: true }).selectOption("draft_rating");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByRole("cell", { name: "Draft ratings" }).first()).toBeVisible();
    await expect(page.getByRole("cell", { name: /exit_ticket/ }).first()).toBeVisible();
  });

  test("student: reads what every AI feature does", async ({ page }) => {
    await signIn(page, "student");
    await page.goto("/ai-features");
    await expect(page.getByRole("heading", { name: "For students" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "For teachers" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "For parents and guardians" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "For school leaders" })).toBeVisible();
    await expect(page.getByText("Exit tickets").first()).toBeVisible();
  });
});
