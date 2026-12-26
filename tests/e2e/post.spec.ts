import { expect, test } from "@playwright/test";

test("a book review shows meta, rating, topic link, topic neighbours and comments", async ({ page }) => {
  await page.goto("/blog/the-last-lecture-review");
  await expect(page.locator("h1")).toContainText("A professor's reminisce");
  await expect(page.locator("article time")).toContainText("2022");
  await expect(page.locator("article")).toContainText(/\d+ min read/);
  await expect(page.locator("article .rating")).toContainText("5/5");
  await expect(page.locator("article header a.kicker")).toHaveAttribute("href", "/topics/books");
  await expect(page.locator("article header .dek")).toContainText("Book review");
  // Newest book review: one topic card, for the other book; by date, the posts either side of it.
  const topic = page.getByRole("navigation", { name: "More in Books" });
  await expect(topic.locator("a")).toHaveCount(1);
  await expect(topic.locator("a")).toHaveAttribute("href", "/blog/jrd-tata-biography-beyond-the-last-blue-mountain");
  await expect(topic.locator("a")).toContainText("Previous in Books");
  await expect(topic.locator("a .meta")).toHaveText("Post 1 of 2");
  const dated = page.getByRole("navigation", { name: "Posts by date" });
  await expect(dated.locator("a[rel=prev]")).toHaveAttribute("href", "/blog/jrd-tata-biography-beyond-the-last-blue-mountain");
  await expect(dated.locator("a[rel=prev]")).toContainText("Older post");
  await expect(dated.locator("a[rel=next]")).toHaveAttribute("href", "/blog/paperplane");
  await expect(dated.locator("a[rel=next]")).toContainText("Newer post");
  await expect(page.locator("#comments")).toBeVisible();
});

test("the end of a post offers its topic neighbours as cards, then the other posts by date", async ({ page }) => {
  await page.goto("/blog/videoder");
  const topic = page.getByRole("navigation", { name: "More in Projects" });
  // Older on the left, newer on the right, each with a thumbnail and its number in the topic.
  expect(await topic.locator("a").evaluateAll((as) => as.map((a) => [a.getAttribute("href"), a.querySelector(".meta")!.textContent]))).toEqual([
    ["/blog/the-glowing-loader", "Post 3 of 6"],
    ["/blog/paperplane", "Post 5 of 6"],
  ]);
  for (const card of await topic.locator("a").all()) expect(await card.locator("img.thumb, .frame, .tile").count()).toBe(1);
  const [prev, next] = [(await topic.locator("a.prev").boundingBox())!, (await topic.locator("a.next").boundingBox())!];
  expect(prev.x).toBeLessThan(next.x);
  // By date, across every topic: always both, even when one is also a topic card.
  const dated = page.getByRole("navigation", { name: "Posts by date" });
  expect(await dated.locator("a").evaluateAll((as) => as.map((a) => [a.getAttribute("href"), a.getAttribute("rel")]))).toEqual([
    ["/blog/the-glowing-loader", "prev"],
    ["/blog/organizing-budget-and-systematic-investment-planning", "next"],
  ]);
  await expect(dated.locator("a[rel=prev]")).toContainText("17 June 2018");
  await expect(dated.locator("a[rel=next]")).toContainText("4 March 2021");
  // rel=prev and rel=next belong to the date links only.
  await expect(page.locator("article a[rel=prev]")).toHaveCount(1);
  await expect(page.locator("article a[rel=next]")).toHaveCount(1);
  // The topic block comes first, and both sit between the post and the comments.
  const order = await page.evaluate(() => [...document.querySelectorAll("article nav.pager, #comments")].map((e) => e.getAttribute("aria-label") ?? e.id));
  expect(order).toEqual(["More in Projects", "Posts by date", "comments"]);
});

test("the older and newer post are offered even when they are also the topic neighbours", async ({ page }) => {
  await page.goto("/blog/spark-button");
  const hrefs = (name: string) => page.getByRole("navigation", { name }).locator("a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(await hrefs("More in Projects")).toEqual(["/blog/android-photo-filters", "/blog/the-glowing-loader"]);
  expect(await hrefs("Posts by date")).toEqual(["/blog/android-photo-filters", "/blog/the-glowing-loader"]);
});

test("a post alone in its topic has no topic box and offers the posts either side by date", async ({ page }) => {
  await page.goto("/blog/organizing-budget-and-systematic-investment-planning");
  await expect(page.locator(".rating")).toHaveCount(0);
  await expect(page.locator("nav.series")).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: /^More in/ })).toHaveCount(0);
  const dated = page.getByRole("navigation", { name: "Posts by date" });
  expect(await dated.locator("a").evaluateAll((as) => as.map((a) => [a.getAttribute("href"), a.getAttribute("rel")]))).toEqual([
    ["/blog/videoder", "prev"],
    ["/blog/jrd-tata-biography-beyond-the-last-blue-mountain", "next"],
  ]);
  await dated.locator("a[rel=next]").click();
  await expect(page).toHaveURL(/jrd-tata-biography/);
});

test("the newest and the oldest post say so where the missing link would be", async ({ page }) => {
  await page.goto("/blog/home-lab-claude-code");
  const dated = page.getByRole("navigation", { name: "Posts by date" });
  await expect(dated.locator("a")).toHaveCount(1);
  await expect(dated.locator("a[rel=prev]")).toHaveAttribute("href", "/blog/pokerfriends");
  await expect(dated.locator("p.end")).toHaveText("This is the newest post");
  await expect(page.locator("article a[rel=next]")).toHaveCount(0);
  await page.goto("/blog/android-photo-filters");
  await expect(dated.locator("a")).toHaveCount(1);
  await expect(dated.locator("a[rel=next]")).toHaveAttribute("href", "/blog/spark-button");
  await expect(dated.locator("p.end")).toHaveText("This is the oldest post");
});

test.describe("post navigation on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test("stacks in one column, older first, without sideways scroll", async ({ page }) => {
    await page.goto("/blog/videoder");
    const ys = await page.locator("article nav.pager a").evaluateAll((as) => as.map((a) => Math.round(a.getBoundingClientRect().top)));
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
    expect(new Set(ys).size).toBe(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    for (const a of await page.locator("article nav.pager a").all()) expect((await a.boundingBox())!.height).toBeGreaterThanOrEqual(56);
  });
});

test("the topic box says where the post sits and lists every post in the topic, newest first", async ({ page }) => {
  await page.goto("/blog/the-last-lecture-review");
  const box = page.locator("nav.series");
  await expect(box.locator("summary")).toContainText("Books · Post 2 of 2");
  await expect(box.locator("ol")).toBeHidden();
  await box.locator("summary").click();
  expect(await box.locator("ol a").evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual([
    "/blog/the-last-lecture-review",
    "/blog/jrd-tata-biography-beyond-the-last-blue-mountain",
  ]);
  await expect(box.locator("ol a[aria-current=true]")).toHaveAttribute("href", "/blog/the-last-lecture-review");
  await expect(box.locator("a.all")).toHaveAttribute("href", "/topics/books");
  await box.locator("ol a").last().click();
  await expect(page).toHaveURL(/jrd-tata-biography/);
  await expect(page.locator("nav.series summary")).toContainText("Post 1 of 2");
});

test.describe("post images", () => {
  for (const width of [1280, 375]) {
    test(`fit the text column at ${width}px; a review's cover sits beside the text only when wide`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const slug of ["jrd-tata-biography-beyond-the-last-blue-mountain", "the-last-lecture-review", "organizing-budget-and-systematic-investment-planning"]) {
        await page.goto(`/blog/${slug}`);
        const body = (await page.locator("article .body").boundingBox())!;
        for (const img of await page.locator("article .body img").all()) {
          await img.scrollIntoViewIfNeeded();
          const b = (await img.boundingBox())!;
          expect(b.x).toBeGreaterThanOrEqual(body.x - 1);
          expect(b.x + b.width).toBeLessThanOrEqual(body.x + body.width + 1);
          // No line of text shares a row with an image unless it is the floated cover.
          expect(await img.evaluate((el) => getComputedStyle(el).display)).toBe("block");
        }
      }
      await page.goto("/blog/jrd-tata-biography-beyond-the-last-blue-mountain");
      const cover = page.locator("article .body img").first();
      await expect(cover).toHaveCSS("float", width > 600 ? "right" : "none");
      const [c, body] = [(await cover.boundingBox())!, (await page.locator("article .body").boundingBox())!];
      if (width > 600) expect(Math.round(c.x + c.width)).toBe(Math.round(body.x + body.width));
      else expect(Math.abs(c.x + c.width / 2 - (body.x + body.width / 2))).toBeLessThan(2);
    });
  }
});

test.describe("a post with clips", () => {
  test("uses its own link-preview card and plays its clips muted while on screen", async ({ page }) => {
    await page.goto("/blog/pokerfriends");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /^https:\/\/www\.varunest\.com\/_astro\/og-1200x630\.[^/]+\.jpg$/);
    // Chat apps drop link previews over about 300 KB.
    const og = new URL((await page.locator('meta[property="og:image"]').getAttribute("content"))!);
    const card = await page.request.get(og.pathname);
    expect(card.ok()).toBe(true);
    expect((await card.body()).length).toBeLessThan(300_000);
    const clips = page.locator(".body video[data-autoplay]");
    await expect(clips).toHaveCount(3);
    for (const clip of await clips.all()) {
      await expect(clip).toHaveAttribute("controls", "");
      await expect(clip).toHaveAttribute("poster", /\/posts\/pokerfriends\/.+-poster\.jpg$/);
      expect(await clip.getAttribute("aria-label")).toBeTruthy();
    }
    const first = clips.first();
    await first.scrollIntoViewIfNeeded();
    await expect.poll(() => first.evaluate((v: HTMLVideoElement) => !v.paused && v.muted)).toBe(true);
    await expect(page.locator(".body")).toContainText("licensed stock footage from Mixkit");
  });

  test("a clip the reader paused stays paused when scrolled away and back", async ({ page }) => {
    await page.goto("/blog/pokerfriends");
    const first = page.locator(".body video[data-autoplay]").first();
    await first.scrollIntoViewIfNeeded();
    await expect.poll(() => first.evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true);
    await first.evaluate((v: HTMLVideoElement) => v.pause());
    await page.locator("article h2").nth(1).scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 1200));
    await page.waitForTimeout(300);
    await first.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    expect(await first.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
    // Playing it again hands it back to the scroll: away pauses it, back plays it.
    await first.evaluate((v: HTMLVideoElement) => v.play());
    await page.evaluate(() => window.scrollBy(0, 1500));
    await expect.poll(() => first.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
    await first.scrollIntoViewIfNeeded();
    await expect.poll(() => first.evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true);
  });

  test("unmuting a playing clip does not count as a pause: it keeps playing, with sound, and still follows the scroll", async ({ page }) => {
    await page.goto("/blog/pokerfriends");
    const first = page.locator(".body video[data-autoplay]").first();
    await first.scrollIntoViewIfNeeded();
    await expect.poll(() => first.evaluate((v: HTMLVideoElement) => !v.paused && v.muted)).toBe(true);
    await first.evaluate((v: HTMLVideoElement) => { v.muted = false; v.volume = 0.5; });
    await page.waitForTimeout(300);
    expect(await first.evaluate((v: HTMLVideoElement) => !v.paused && !v.muted)).toBe(true);
    await page.evaluate(() => window.scrollBy(0, 1500));
    await expect.poll(() => first.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
    await first.scrollIntoViewIfNeeded();
    await expect.poll(() => first.evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true);
    // The other clips still start muted.
    const last = page.locator(".body video[data-autoplay]").last();
    await last.scrollIntoViewIfNeeded();
    await expect.poll(() => last.evaluate((v: HTMLVideoElement) => !v.paused && v.muted)).toBe(true);
  });

  for (const [width, height] of [[1280, 720], [1440, 900], [390, 844]]) {
    test(`at ${width}x${height} each clip's box has the clip's own shape and fits the screen`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/blog/pokerfriends");
      const body = (await page.locator("article .body").boundingBox())!;
      for (const clip of await page.locator(".body video[width][height]").all()) {
        await clip.scrollIntoViewIfNeeded();
        const b = (await clip.boundingBox())!;
        const ratio = Number(await clip.getAttribute("width")) / Number(await clip.getAttribute("height"));
        expect(Math.abs(b.width / b.height - ratio) / ratio).toBeLessThan(0.02);
        expect(b.height).toBeLessThanOrEqual(height * 0.7 + 1);
        expect(b.width).toBeLessThanOrEqual(body.width + 1);
      }
    });
  }

  test("italic-only lines read as captions, and lists and rules are styled", async ({ page }) => {
    await page.goto("/blog/pokerfriends");
    const caption = page.locator(".body p:has(> em:only-child)").first();
    await expect(caption).toHaveCSS("font-size", "15px");
    await expect(caption).toHaveCSS("text-align", "center");
    const clip = (await page.locator(".body video").first().boundingBox())!;
    const cap = (await caption.boundingBox())!;
    expect(cap.y - (clip.y + clip.height)).toBeLessThan(28);
    await expect(page.locator(".body p").filter({ hasText: "I play a lot of poker" })).toHaveCSS("font-size", "18px");
    await expect(page.locator(".body hr")).toHaveCSS("border-top-style", "solid");
    await expect(page.locator(".body li + li").first()).toHaveCSS("margin-top", /^10\.8px$/);
  });

  test.describe("under reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("the clips stay on their posters", async ({ page }) => {
      await page.goto("/blog/pokerfriends");
      const first = page.locator(".body video[data-autoplay]").first();
      await first.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      expect(await first.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
    });
  });
});

test.describe("the reading progress line", () => {
  test("shows on a wide screen and is absent on a phone", async ({ page }) => {
    await page.goto("/blog/pokerfriends");
    await expect(page.locator(".progress")).toHaveCSS("display", "block");
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator(".progress")).toHaveCSS("display", "none");
  });
});

test.describe("the home lab post", () => {
  for (const width of [1280, 390]) {
    test(`at ${width}px every image has its full box before its file arrives`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      // Never answered, so the images stay loading; an aborted one would show its alt text instead.
      await page.route(/\.webp$/, () => {});
      await page.goto("/blog/home-lab-claude-code", { waitUntil: "domcontentloaded" });
      const boxes = await page.locator("article .body img").evaluateAll((els) => els.map((e) => ({ loaded: (e as HTMLImageElement).naturalWidth, ratio: Number(e.getAttribute("width")) / Number(e.getAttribute("height")), w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height, column: e.closest(".body")!.clientWidth })));
      expect(boxes).toHaveLength(5);
      for (const { loaded, ratio, w, h, column } of boxes) {
        expect(loaded).toBe(0);
        expect(w).toBeGreaterThan(column * 0.9);
        expect(Math.abs(w / h - ratio)).toBeLessThan(0.05);
      }
    });
  }

  test("a tall image still fills 80% of the screen's height, border included", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 844 });
    await page.goto("/blog/pokerfriends");
    const tall = page.locator('article .body img[src*="-phone"]');
    await expect(tall).toHaveCount(2);
    for (const img of await tall.all()) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
      expect(Math.abs((await img.boundingBox())!.height - 844 * 0.8)).toBeLessThan(0.5);
    }
  });

  test("code in a block is the block's size, not shrunk twice", async ({ page }) => {
    await page.goto("/blog/home-lab-claude-code");
    await expect(page.locator("article pre code")).toHaveCSS("font-size", "14.5px");
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator("article pre code")).toHaveCSS("font-size", "13px");
    expect(await page.locator("article pre").evaluate((p) => p.scrollWidth - p.clientWidth)).toBeLessThanOrEqual(0);
  });
});
