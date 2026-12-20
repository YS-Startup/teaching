import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test.describe("calendar export", () => {
  test("a parent downloads the family calendar as an .ics file", async ({ page }) => {
    await signIn(page, "parent");
    await expect(page.getByRole("link", { name: "Add to calendar" }).first()).toBeVisible();

    const all = await page.request.get("/api/calendar");
    expect(all.status()).toBe(200);
    expect(all.headers()["content-type"]).toContain("text/calendar");
    expect(all.headers()["content-disposition"]).toContain('filename="brightpath.ics"');
    const body = await all.text();
    expect(body.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(body.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
    expect(body).toContain("SUMMARY:Parent-teacher conferences");
    expect(body).toContain("SUMMARY:Science Fair");
    // The demo parent's own children, and no one else's.
    expect(body).toContain("Maya Lin");
    expect(body).not.toContain("Sofia Martinez");
  });

  test("one event downloads on its own, and an unknown one is refused", async ({ page }) => {
    await signIn(page, "parent");
    const one = await page.request.get("/api/calendar?event=evt_sciencefair");
    expect(one.status()).toBe(200);
    expect(one.headers()["content-disposition"]).toContain('filename="brightpath-event.ics"');
    const body = await one.text();
    expect(body).toContain("SUMMARY:Science Fair");
    expect(body).not.toContain("SUMMARY:Winter concert");

    expect((await page.request.get("/api/calendar?event=evt_missing")).status()).toBe(404);
    expect((await page.request.get("/api/calendar?event=evt_sciencefair&assignment=asg_frac_add")).status()).toBe(400);
  });

  test("a student cannot download another class's assignment", async ({ page }) => {
    await signIn(page, "student");
    // Solving linear equations is set for grade 7; Maya is in grade 5.
    expect((await page.request.get("/api/calendar?assignment=asg_linear")).status()).toBe(404);

    const own = await page.request.get("/api/calendar?assignment=asg_frac_add");
    expect(own.status()).toBe(200);
    expect(await own.text()).toContain("UID:asg_frac_add@brightpath.local");
  });

  test("a signed-out visitor gets nothing", async ({ page }) => {
    await page.goto("/login");
    expect((await page.request.get("/api/calendar")).status()).toBe(401);
  });
});
