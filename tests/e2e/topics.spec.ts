import { expect, test } from "@playwright/test";

test("topics index shows a block per topic with count, date range and a link", async ({ page }) => {
  await page.goto("/topics");
  await expect(page.locator("h1")).toHaveText("Topics");
  const blocks = page.locator("section.topic");
  await expect(blocks).toHaveCount(4);
  const books = page.locator("section.topic", { has: page.getByRole("heading", { name: "Books" }) });
  await expect(books).toContainText("Reviews of books I've read.");
  await expect(books).toContainText("2 posts");
  await expect(books).toContainText("2022");
  await expect(books.getByRole("link", { name: /See all 2/ })).toHaveAttribute("href", "/topics/books");
  await expect(books.locator("a.post")).toHaveCount(2);
  const eng = page.locator("section.topic", { has: page.getByRole("heading", { name: "Engineering" }) });
  await expect(eng).toContainText("1 post");
});

test("topic page lists its posts", async ({ page }) => {
  await page.goto("/topics/books");
  await expect(page.locator("h1")).toHaveText("Books");
  await expect(page.locator("a.post")).toHaveCount(2);
});

test("a topic with no posts is a 404", async ({ page }) => {
  const res = await page.goto("/topics/life");
  expect(res?.status()).toBe(404);
});
