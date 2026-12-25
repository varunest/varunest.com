import { test, expect } from "@playwright/test";

const pages = ["/", "/about", "/blog", "/topics", "/topics/books", "/topics/projects", "/blog/the-last-lecture-review", "/blog/home-lab-claude-code", "/blog/android-photo-filters"];

test.use({ viewport: { width: 320, height: 640 } });

for (const path of pages) {
  test(`${path} does not scroll sideways at 320px`, async ({ page }) => {
    await page.goto(path);
    const { scroll, client } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(scroll).toBeLessThanOrEqual(client);
  });
}
