import { test, expect } from "@playwright/test";

test.describe("home", () => {
  test("hero has the heading and the role eyebrow", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator(".hero .eyebrow")).toHaveText("Staff Engineer at Uber");
  });

  test("the Bay Area skyline sits behind the hero as decoration", async ({ page }) => {
    await page.goto("/");
    const sky = page.locator(".hero svg.skyline");
    await expect(sky).toHaveCount(1);
    await expect(sky).toHaveAttribute("aria-hidden", "true");
    await expect(sky).toHaveCSS("pointer-events", "none");
    // Flat fills only: the standing rule is no gradients in the background.
    await expect(sky.locator("linearGradient, radialGradient")).toHaveCount(0);
    const [s, h] = [(await sky.boundingBox())!, (await page.locator(".hero").boundingBox())!];
    expect(Math.round(s.y + s.height)).toBe(Math.round(h.y + h.height));
    // Where they overlap, the text and buttons are stacked above the artwork.
    await expect(page.locator(".hero .text")).toHaveCSS("z-index", "1");
  });

  test("projects are five cards in order, linking out", async ({ page }) => {
    await page.goto("/");
    const cards = page.locator("a.card");
    await expect(cards.locator("h3")).toHaveText(["Paperplane", "Videoder", "PhotoFilters", "Spark Button", "Glowing Loader"]);
    await expect(cards.first()).toHaveAttribute("href", "https://paperplane.varunest.com");
    for (const card of await cards.all()) {
      const href = (await card.getAttribute("href")) ?? "";
      if (/^https?:/.test(href)) await expect(card).toHaveAttribute("rel", /noopener/);
    }
  });

  test("latest writing lists the three newest posts and links to the archive", async ({ page }) => {
    await page.goto("/");
    const section = page.locator("section", { has: page.getByRole("heading", { name: "Latest writing" }) });
    const posts = section.locator("a.post");
    await expect(posts).toHaveCount(3);
    expect(await posts.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual([
      "/blog/the-last-lecture-review",
      "/blog/jrd-tata-biography-beyond-the-last-blue-mountain",
      "/blog/organizing-budget-and-systematic-investment-planning",
    ]);
    await expect(section.locator('a[href="/blog"]')).toHaveCount(1);
    await expect(section.locator('a[href="/blog"]')).toHaveText("All posts →");
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });
    test("the hero, five cards and three posts are all in the HTML", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator("a.card")).toHaveCount(5);
      for (const card of await page.locator("a.card").all()) await expect(card).toBeVisible();
      await expect(page.locator("a.post")).toHaveCount(3);
      for (const post of await page.locator("a.post").all()) await expect(post).toBeVisible();
    });
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("hovering a card does not lift it, and no video plays once the grid is in view", async ({ page }) => {
      await page.goto("/");
      const card = page.locator("a.card").first();
      await card.scrollIntoViewIfNeeded();
      await card.hover();
      await expect.poll(() => card.evaluate((el) => getComputedStyle(el).translate)).toMatch(/^(none|0px|0px 0px)$/);
      await expect.poll(() => card.evaluate((el) => getComputedStyle(el, "::after").opacity)).toBe("0");
      const playing = () => page.evaluate(() => [...document.querySelectorAll("video")].filter((v) => !v.paused).length);
      await expect.poll(playing).toBe(0);
    });
  });

  test("home embeds nothing from X", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", (r) => { if (/twitter\.com|twimg\.com/.test(r.url())) requests.push(r.url()); });
    await page.goto("/");
    await page.locator("footer").scrollIntoViewIfNeeded();
    await page.waitForLoadState("networkidle");
    expect(requests).toEqual([]);
    await expect(page.locator("#x-timeline, .twitter-timeline")).toHaveCount(0);
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 375, height: 812 } });

    test("no horizontal scroll and cards in one column", async ({ page }) => {
      await page.goto("/");
      const overflow = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        main: document.querySelector("main")!.scrollWidth - document.querySelector("main")!.clientWidth,
      }));
      expect(overflow).toEqual({ doc: 0, main: 0 });
      const boxes = await page.locator("a.card").evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ x: Math.round(r.x), w: Math.round(r.width) })));
      expect(boxes).toHaveLength(5);
      for (const b of boxes) expect(b).toEqual(boxes[0]);
    });
  });
});
