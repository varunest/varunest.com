import { expect, test } from "@playwright/test";

test("a book review shows meta, rating, topic link, topic neighbours and comments", async ({ page }) => {
  await page.goto("/blog/the-last-lecture-review");
  await expect(page.locator("h1")).toContainText("A professor's reminisce");
  await expect(page.locator("article time")).toContainText("2022");
  await expect(page.locator("article")).toContainText(/\d+ min read/);
  await expect(page.locator("article .rating")).toContainText("5/5");
  await expect(page.locator("article header a.chip")).toHaveAttribute("href", "/topics/books");
  // newest book review: only a previous neighbour, and it is the other book.
  await expect(page.locator("nav.pager a[rel=prev]")).toHaveAttribute("href", "/blog/jrd-tata-biography-beyond-the-last-blue-mountain");
  await expect(page.locator("nav.pager a[rel=next]")).toHaveCount(0);
  await expect(page.locator("#comments")).toBeVisible();
});

test("neighbours stay within the topic", async ({ page }) => {
  await page.goto("/blog/jrd-tata-biography-beyond-the-last-blue-mountain");
  await expect(page.locator("nav.pager a[rel=next]")).toHaveAttribute("href", "/blog/the-last-lecture-review");
  await expect(page.locator("nav.pager a[rel=prev]")).toHaveCount(0);
});

test("a post without a rating shows none and has no pager when alone in its topic", async ({ page }) => {
  await page.goto("/blog/organizing-budget-and-systematic-investment-planning");
  await expect(page.locator(".rating")).toHaveCount(0);
  await expect(page.locator("nav.pager")).toHaveCount(0);
});
