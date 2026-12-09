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

  test("title uses the site's separator", async ({ page }) => {
    await expect(page).toHaveTitle("About | Varun Verma");
  });

  test("external project links open in a new tab, like Home's", async ({ page }) => {
    const rows = page.locator(".projects a.row");
    await expect(rows).toHaveCount(5);
    for (const row of await rows.all()) {
      if (/^https?:/.test((await row.getAttribute("href")) ?? "")) {
        await expect(row).toHaveAttribute("target", "_blank");
        await expect(row).toHaveAttribute("rel", /noopener/);
      }
    }
  });

  test("timeline has four items", async ({ page }) => {
    await expect(page.locator(".timeline > li")).toHaveCount(4);
  });

  test("does not link to the resume and has no TODO", async ({ page }) => {
    await expect(page.locator('a[href*="resume.pdf"]')).toHaveCount(0);
    expect(await page.locator("body").innerText()).not.toContain("TODO");
  });
});
