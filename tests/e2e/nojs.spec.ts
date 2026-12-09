import { test, expect } from "@playwright/test";

const pages = ["/", "/about", "/blog", "/topics", "/topics/books", "/blog/the-last-lecture-review"];

test.use({ javaScriptEnabled: false });

for (const path of pages) {
  test.describe(path, () => {
    test("every nav link works", async ({ page, request }) => {
      await page.goto(path);
      const hrefs = await page.locator("nav[aria-label='Main'] a").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
      expect([...new Set(hrefs)].sort()).toEqual(["/", "/about", "/blog", "/topics"]);
      for (const href of new Set(hrefs)) expect((await request.get(href)).status(), href).toBe(200);
    });

    test("all .rise content is visible", async ({ page }) => {
      await page.goto(path);
      for (const el of await page.locator(".rise").all()) await expect(el).toHaveCSS("opacity", "1");
    });
  });
}

test("the post lists are visible", async ({ page }) => {
  for (const path of ["/blog", "/topics", "/topics/books"]) {
    await page.goto(path);
    const links = page.locator("main a[href^='/blog/']");
    expect(await links.count(), path).toBeGreaterThan(0);
    await expect(links.first(), path).toBeVisible();
  }
});
