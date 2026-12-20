import { expect, test } from "@playwright/test";
import { signIn, signOut } from "./helpers";

test.describe("forms", () => {
  test("a parent signs a permission slip, and the leader sees it", async ({ page }) => {
    await signIn(page, "parent");
    // The family dashboard lists what needs attention, one item per child.
    const pending = page.getByRole("link", { name: 'Sign "Field trip to the science museum" for Maya Lin' });
    await expect(pending).toBeVisible();
    await pending.click();
    await expect(page).toHaveURL(/\/parent\/forms\/form_seed_trip\?studentId=stu_maya/);

    await page.getByLabel("Emergency phone number (required)").fill("555-0199");
    await page.getByLabel("I give permission for my child to take part in this trip. (required)").check();
    await page.getByLabel("Signed by (required)").fill("Jordan Lin");
    // The attestation names the child it is for.
    await page.getByLabel(/I am the parent or guardian of/).check();
    await page.getByRole("button", { name: "Sign and submit" }).click();

    await expect(page.getByText("Thank you. Your signature has been recorded.")).toBeVisible();
    const record = page.getByRole("region", { name: "Your signed record" });
    await expect(record.getByRole("heading", { name: "Your signed record" })).toBeVisible();
    await expect(record.getByText("555-0199")).toBeVisible();
    await expect(record.getByText("Jordan Lin")).toBeVisible();

    // The same form for the other child is still waiting.
    await page.goto("/parent");
    await expect(page.getByRole("link", { name: 'Sign "Field trip to the science museum" for Maya Lin' })).toHaveCount(0);
    await expect(page.getByRole("link", { name: 'Sign "Field trip to the science museum" for Leo Lin' })).toBeVisible();

    await signOut(page);
    await signIn(page, "leader");
    await page.goto("/leader/forms");
    await page.getByRole("link", { name: "Field trip to the science museum" }).click();
    const row = page.getByRole("row").filter({ hasText: "Maya Lin" });
    await expect(row).toContainText("Signed");
    await expect(row).toContainText("Jordan Lin");

    const csv = await page.request.get("/api/forms/form_seed_trip/export");
    expect(csv.status()).toBe(200);
    expect(csv.headers()["content-type"]).toContain("text/csv");
    expect(csv.headers()["content-disposition"]).toContain('filename="form-form_seed_trip-responses.csv"');
    const body = await csv.text();
    expect(body).toContain('"student","grade","parent","signed_name","signed_at","Emergency phone number"');
    expect(body).toContain('"Maya Lin","5","Jordan Lin","Jordan Lin"');
    expect(body).toContain('"555-0199"');
  });

  test("a form is not sent until every required answer and the attestation are given", async ({ page }) => {
    await signIn(page, "parent");
    await page.goto("/parent/forms/form_seed_trip?studentId=stu_leo");
    const record = page.getByRole("region", { name: "Your signed record" });
    await page.getByRole("button", { name: "Sign and submit" }).click();
    // The browser holds the empty required fields, so nothing is sent.
    await expect(page).toHaveURL(/studentId=stu_leo/);
    await expect(record).toHaveCount(0);

    await page.getByLabel("Emergency phone number (required)").fill("555-0198");
    await page.getByLabel("I give permission for my child to take part in this trip. (required)").check();
    await page.getByLabel("Signed by (required)").fill("Jordan Lin");
    // The attestation is still missing, and the form is still not sent.
    await page.getByRole("button", { name: "Sign and submit" }).click();
    await expect(record).toHaveCount(0);
  });

  test("a teacher publishes a class form and closes it again", async ({ page }) => {
    await signIn(page, "teacher");
    await page.goto("/teacher/forms");
    await page.getByRole("link", { name: "Maths games afternoon" }).click();
    await expect(page.getByText("This form is a draft. Families cannot see it until you publish it.")).toBeVisible();

    await page.getByRole("button", { name: "Publish" }).click();
    await expect(page.getByText("Status saved.")).toBeVisible();
    await expect(page.getByText("This form is a draft.")).toHaveCount(0);

    await page.getByRole("button", { name: "Close the form" }).click();
    await expect(page.getByText("This form is closed. Families can no longer sign it.")).toBeVisible();
  });

  test("a parent cannot open another family's form", async ({ page }) => {
    await signIn(page, "parent");
    // Sofia's form record belongs to another family.
    await page.goto("/parent/forms/form_seed_trip?studentId=stu_sofia");
    await expect(page.getByText("Page not found")).toBeVisible();
    expect((await page.request.get("/api/parent/forms/form_seed_trip?studentId=stu_sofia")).status()).toBe(404);
  });
});
