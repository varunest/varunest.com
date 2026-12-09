import { expect, test } from "@playwright/test";

test("topics index shows a block per topic with count, date range and a link", async ({ page }) => {
  await page.goto("/topics");
  await expect(page.locator("h1")).toHaveText("Topics");
  const blocks = page.locator("section.topic");
  await expect(blocks).toHaveCount(2);
  const books = page.locator("section.topic", { has: page.getByRole("heading", { name: "Books" }) });
  await expect(books.locator(".topic-desc")).toHaveText("Reviews of books I've read.");
  await expect(books.locator(".topic-meta")).toHaveText("2 posts · 2022");
  // Description and meta are separate lines.
  const [desc, meta] = await Promise.all([books.locator(".topic-desc").boundingBox(), books.locator(".topic-meta").boundingBox()]);
  expect(meta!.y).toBeGreaterThanOrEqual(desc!.y + desc!.height - 1);
  await expect(books.getByRole("link", { name: /See all 2/ })).toHaveAttribute("href", "/topics/books");
  await expect(books.locator("a.post")).toHaveCount(2);
});

test("topic page lists its posts", async ({ page }) => {
  await page.goto("/topics/books");
  await expect(page.locator("h1")).toHaveText("Books");
  await expect(page.locator(".topic-desc")).toHaveText("Reviews of books I've read.");
  await expect(page.locator(".topic-meta")).toHaveText("2 posts · 2022");
  await expect(page.locator("a.post")).toHaveCount(2);
});

for (const topic of ["life", "engineering", "art"]) {
  test(`a topic with no posts is a 404: /topics/${topic}`, async ({ page }) => {
    const res = await page.goto(`/topics/${topic}`);
    expect(res?.status()).toBe(404);
  });
}
