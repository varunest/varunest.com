import { test, expect } from "@playwright/test";

test.describe("home", () => {
  test("hero has the heading and the role eyebrow", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText("Focused on building, guided by curiosity.");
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

  test("the newest post is featured under Latest, with a link to its topic", async ({ page }) => {
    await page.goto("/");
    const latest = page.locator("#latest");
    await expect(latest.getByRole("heading", { name: "Latest", level: 2 })).toBeVisible();
    const feature = latest.locator("a.feature");
    await expect(feature).toHaveCount(1);
    await expect(feature).toHaveAttribute("href", "/blog/home-lab-claude-code");
    await expect(feature.locator("h3")).toContainText("My home lab runs on pull requests");
    await expect(feature.locator(".meta b")).toHaveText("Home lab");
    await expect(feature.locator(".media img")).toHaveCount(1);
    await expect(feature.locator(".media img")).toHaveAttribute("alt", "");
    await expect(latest.locator('a[href="/topics/home-lab"]')).toHaveText("More in Home lab →");
  });

  test("recent posts are cards with a thumbnail and topic, newest first, without the featured one", async ({ page }) => {
    await page.goto("/");
    const recent = page.locator("#recent");
    await expect(recent.getByRole("heading", { name: "Recent posts", level: 2 })).toBeVisible();
    const cards = recent.locator("ul.grid > li > a.card");
    expect(await cards.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual([
      "/blog/pokerfriends",
      "/blog/paperplane",
      "/blog/the-last-lecture-review",
      "/blog/jrd-tata-biography-beyond-the-last-blue-mountain",
      "/blog/organizing-budget-and-systematic-investment-planning",
      "/blog/videoder",
      "/blog/the-glowing-loader",
      "/blog/spark-button",
      "/blog/android-photo-filters",
    ]);
    for (const card of await cards.all()) expect(await card.locator("img.thumb, .frame, .tile").count()).toBe(1);
    expect(await cards.locator(".kicker").allTextContents()).toEqual(["Projects", "Projects", "Books", "Books", "Money", "Projects", "Projects", "Projects", "Projects"]);
    await expect(recent.locator('a[href="/blog"]')).toHaveText("All 10 posts →");
  });

  test("home has no projects section", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#projects, [data-project-grid]")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Projects", level: 2 })).toHaveCount(0);
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });
    test("the hero, the featured post and the recent cards are all in the HTML", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator("a.feature")).toBeVisible();
      await expect(page.locator("#recent a.card")).toHaveCount(9);
      for (const card of await page.locator("#recent a.card").all()) await expect(card).toBeVisible();
    });
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("hovering a card or the featured post does not lift it", async ({ page }) => {
      await page.goto("/");
      for (const el of [page.locator("a.feature"), page.locator("#recent a.card").first()]) {
        await el.scrollIntoViewIfNeeded();
        await el.hover();
        await expect.poll(() => el.evaluate((e) => getComputedStyle(e).translate)).toMatch(/^(none|0px|0px 0px)$/);
      }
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
      // ≤ 0, not 0: with classic scrollbars, `scrollbar-gutter: stable` makes the difference negative.
      expect(overflow.doc).toBeLessThanOrEqual(0);
      expect(overflow.main).toBeLessThanOrEqual(0);
      const boxes = await page.locator("a.feature, #recent a.card").evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ x: Math.round(r.x), w: Math.round(r.width) })));
      expect(boxes).toHaveLength(10);
      for (const b of boxes) expect(b).toEqual(boxes[0]);
    });
  });
});
