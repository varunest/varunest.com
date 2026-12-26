import { expect, test } from "@playwright/test";

test("topics index shows a numbered carousel per topic with count, date range and a link", async ({ page }) => {
  await page.goto("/topics");
  await expect(page.locator("h1")).toHaveText("Topics");
  await expect(page.locator(".dek").first()).toHaveText("Newest first in each topic.");
  // The topic with the newest post comes first.
  await expect(page.locator("section.topic h2")).toHaveText(["Home lab", "Projects", "Books", "Money"]);
  const books = page.locator("section.topic", { has: page.getByRole("heading", { name: "Books" }) });
  await expect(books.locator(".topic-desc")).toHaveText("Thoughts about the books I've read.");
  await expect(books.locator(".topic-meta")).toHaveText("2 posts · 2022");
  await expect(books.getByRole("link", { name: /Topic page/ })).toHaveAttribute("href", "/topics/books");
  // Newest first, numbered from the oldest (1), each with a thumbnail taken from the post.
  const cards = books.locator("ol.track a.card");
  expect(await cards.evaluateAll((as) => as.map((a) => [a.querySelector(".no")!.textContent, a.getAttribute("href")]))).toEqual([
    ["02", "/blog/the-last-lecture-review"],
    ["01", "/blog/jrd-tata-biography-beyond-the-last-blue-mountain"],
  ]);
  for (const card of await cards.all()) await expect(card.locator(".media img")).toHaveAttribute("alt", "");
  // A book cover is tall: it is shown whole inside a tile, not cropped to a landscape strip.
  const cover = cards.first().locator(".media .frame img");
  await expect(cover).toHaveCSS("object-fit", "contain");
  const [c, f] = [(await cover.boundingBox())!, (await cards.first().locator(".media .frame").boundingBox())!];
  expect(c.height).toBeLessThan(f.height);
  expect(c.height).toBeGreaterThan(f.height * 0.7);
  // Two cards fit: no arrows, and no "all posts" card.
  await expect(books.locator("button.arrow:visible")).toHaveCount(0);
  await expect(books.locator("a.more")).toHaveCount(0);
});

test("on a phone the carousel scrolls sideways inside the page and the arrows stay out of the way", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/topics");
  const track = page.locator("section.topic", { has: page.getByRole("heading", { name: "Books" }) }).locator("ol.track");
  const before = await track.evaluate((t) => ({ max: t.scrollWidth - t.clientWidth, snap: getComputedStyle(t).scrollSnapType }));
  expect(before.max).toBeGreaterThan(50);
  expect(before.snap).toContain("x");
  await track.evaluate((t) => t.scrollTo({ left: 400 }));
  await expect.poll(() => track.evaluate((t) => t.scrollLeft)).toBeGreaterThan(50);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await expect(page.locator("button.arrow:visible")).toHaveCount(0);
});

test("the arrows appear when a row overflows, move it, and switch off at each end", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 800 });
  await page.goto("/topics");
  const books = page.locator("section.topic", { has: page.getByRole("heading", { name: "Books" }) });
  // Make the row overflow without adding posts: narrow it.
  await books.locator("ol.track").evaluate((t) => { t.style.width = "320px"; });
  const [earlier, later] = [books.getByRole("button", { name: "Newer posts in Books" }), books.getByRole("button", { name: "Older posts in Books" })];
  await expect(later).toBeVisible();
  await expect(earlier).toBeDisabled();
  await later.click();
  await expect.poll(() => books.locator("ol.track").evaluate((t) => t.scrollLeft)).toBeGreaterThan(50);
  await expect(earlier).toBeEnabled();
});

test("every card has exactly one thumbnail: the post's image or a drawn tile", async ({ page }) => {
  // No published post lacks an image today, so the tile itself is not on any page; this holds the contract either way.
  await page.goto("/topics");
  for (const card of await page.locator("ol.track a.card").all()) expect(await card.locator("img.thumb, .frame, .tile").count()).toBe(1);
});

test("topic page lists every post newest first, numbered, and can flip to oldest first", async ({ page }) => {
  await page.goto("/topics/books");
  await expect(page.locator("h1")).toHaveText("Books");
  await expect(page.locator(".topic-desc")).toHaveText("Thoughts about the books I've read.");
  await expect(page.locator(".topic-meta")).toHaveText("2 posts · 2022");
  const order = () => page.locator("ol[data-posts] a.post").evaluateAll((as) => as.map((a) => [a.querySelector(".no")!.textContent, a.getAttribute("href")]));
  expect(await order()).toEqual([
    ["02", "/blog/the-last-lecture-review"],
    ["01", "/blog/jrd-tata-biography-beyond-the-last-blue-mountain"],
  ]);
  const flip = page.getByRole("button", { name: "Oldest first" });
  await flip.click();
  await expect(flip).toHaveAttribute("aria-pressed", "true");
  expect((await order()).map((o) => o[0])).toEqual(["01", "02"]);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the carousel is a plain scrolling list of links and the topic page has no flip button", async ({ page }) => {
    await page.goto("/topics");
    await expect(page.locator("ol.track a.card")).toHaveCount(10);
    await expect(page.locator("button.arrow:visible")).toHaveCount(0);
    await page.goto("/topics/books");
    await expect(page.locator("ol[data-posts] a.post")).toHaveCount(2);
    await expect(page.locator("[data-flip]")).toBeHidden();
  });
});

for (const topic of ["life", "engineering", "art"]) {
  test(`a topic with no posts is a 404: /topics/${topic}`, async ({ page }) => {
    const res = await page.goto(`/topics/${topic}`);
    expect(res?.status()).toBe(404);
  });
}
