import { test, expect } from "@playwright/test";

const X_SCRIPT = /platform\.twitter\.com/;

test.describe("home", () => {
  test.beforeEach(async ({ page }) => {
    // Keep the suite off the network: X's script never loads in tests.
    await page.route(X_SCRIPT, (route) => route.abort());
  });

  test("hero has the heading and the role eyebrow", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator(".hero .eyebrow")).toHaveText("Staff Engineer at Uber");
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
  });

  test("X timeline falls back to a follow link when the widget does not load, without changing height", async ({ page }) => {
    await page.goto("/");
    const frame = page.locator("#x-timeline");
    await frame.scrollIntoViewIfNeeded();
    const before = (await frame.boundingBox())!.height;
    await page.waitForTimeout(5500);
    const follow = frame.locator('a[href="https://x.com/varunest"]');
    await expect(follow).toHaveText("Follow @varunest on X");
    const after = (await frame.boundingBox())!.height;
    expect(after).toBe(before);
  });

  test("the fallback still appears when the widget leaves a 10px-tall iframe", async ({ page }) => {
    await page.goto("/");
    const frame = page.locator("#x-timeline");
    await frame.scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      const f = document.createElement("iframe");
      f.style.cssText = "display:block;height:10px;width:100%;border:0";
      document.querySelector("#x-timeline .xscroll")!.append(f);
    });
    await page.waitForTimeout(5500);
    await expect(frame.locator('a[href="https://x.com/varunest"]')).toHaveText("Follow @varunest on X");
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });
    test("the hero, five cards, three posts and the X link are all in the HTML", async ({ page }) => {
      await page.goto("/");
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator("a.card")).toHaveCount(5);
      for (const card of await page.locator("a.card").all()) await expect(card).toBeVisible();
      await expect(page.locator("a.post")).toHaveCount(3);
      for (const post of await page.locator("a.post").all()) await expect(post).toBeVisible();
      const link = page.locator('#x-timeline a[href="https://twitter.com/varunest"], #x-timeline a[href="https://x.com/varunest"]');
      await expect(link.first()).toBeVisible();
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

  test("X script is requested only once the section nears the viewport", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 600 });
    const requests: string[] = [];
    page.on("request", (r) => { if (X_SCRIPT.test(r.url())) requests.push(r.url()); });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(requests).toEqual([]);
    await page.locator("#x-timeline").scrollIntoViewIfNeeded();
    await expect.poll(() => requests.length).toBeGreaterThan(0);
    expect(requests[0]).toBe("https://platform.twitter.com/widgets.js");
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

    test("writing comes before the X timeline", async ({ page }) => {
      await page.goto("/");
      const writing = await page.locator("a.post").first().boundingBox();
      const x = await page.locator("#x-timeline").boundingBox();
      expect(writing!.y).toBeLessThan(x!.y);
    });
  });
});
