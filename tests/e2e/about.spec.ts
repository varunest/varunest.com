import { test, expect } from "@playwright/test";

test.describe("/about", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/about");
  });

  test("has one h1 and the subtitle", async ({ page }) => {
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText("Varun Verma");
    await expect(page.locator(".subtitle")).toContainText("Staff Engineer at Uber");
  });

  test("sections appear in order", async ({ page }) => {
    await expect(page.locator("main h2")).toHaveText(["Experience", "Projects and open source", "Skills", "Education"]);
  });

  test("timeline has four items", async ({ page }) => {
    await expect(page.locator(".timeline > li")).toHaveCount(4);
  });

  test("does not link to the resume and has no TODO", async ({ page }) => {
    await expect(page.locator('a[href*="resume.pdf"]')).toHaveCount(0);
    expect(await page.locator("body").innerText()).not.toContain("TODO");
  });
});
