import { expect, test } from "@playwright/test";

test.describe("blog archive", () => {
  test("lists all posts grouped by year, newest first", async ({ page }) => {
    await page.goto("/blog");
    await expect(page.locator("h1")).toHaveText("All posts");
    await expect(page.getByText("5 posts", { exact: true })).toBeVisible();
    await expect(page.locator("section[data-year-group] h2")).toHaveText(["2022", "2021", "2018"]);
    await expect(page.locator("a.post")).toHaveCount(5);
  });

  test("topic chips link to topic pages for topics with posts", async ({ page }) => {
    await page.goto("/blog");
    const hrefs = await page.locator("[data-topic-chips] a.chip").evaluateAll((els) => els.map((e) => e.getAttribute("href")));
    expect(hrefs.sort()).toEqual(["/topics/art", "/topics/books", "/topics/engineering", "/topics/money"]);
  });

  test("with JS, a chip filters in place, hides empty years, and toggles back", async ({ page }) => {
    await page.goto("/blog");
    const books = page.getByRole("button", { name: "Books" });
    await books.click();
    await expect(books).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/\/blog$/);
    await expect(page.locator("a.post:visible")).toHaveCount(2);
    await expect(page.locator("section[data-year-group]:visible h2")).toHaveText(["2022"]);
    await expect(page.getByText("5 posts", { exact: true })).toBeVisible();
    await books.click();
    await expect(books).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("a.post:visible")).toHaveCount(5);
    await expect(page.locator("section[data-year-group]:visible")).toHaveCount(3);
  });

  test.describe("without JS", () => {
    test.use({ javaScriptEnabled: false });
    test("chips stay plain links and navigate to the topic page", async ({ page }) => {
      await page.goto("/blog");
      const chips = page.locator("[data-topic-chips] a.chip");
      for (const chip of await chips.all()) {
        await expect(chip).not.toHaveAttribute("role", /.*/);
        await expect(chip).not.toHaveAttribute("aria-pressed", /.*/);
      }
      await page.locator("[data-topic-chips] a.chip", { hasText: "Books" }).click();
      await expect(page).toHaveURL(/\/topics\/books$/);
    });
  });
});
