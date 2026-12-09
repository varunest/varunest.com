import { expect, test } from "@playwright/test";

test("a book review shows meta, rating, topic link, topic neighbours and comments", async ({ page }) => {
  await page.goto("/blog/the-last-lecture-review");
  await expect(page.locator("h1")).toContainText("A professor's reminisce");
  await expect(page.locator("article time")).toContainText("2022");
  await expect(page.locator("article")).toContainText(/\d+ min read/);
  await expect(page.locator("article .rating")).toContainText("5/5");
  await expect(page.locator("article header a.kicker")).toHaveAttribute("href", "/topics/books");
  await expect(page.locator("article header .dek")).toContainText("Book review");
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

test("a post without a rating shows none and has no pager or topic box when alone in its topic", async ({ page }) => {
  await page.goto("/blog/organizing-budget-and-systematic-investment-planning");
  await expect(page.locator(".rating")).toHaveCount(0);
  await expect(page.locator("nav.pager")).toHaveCount(0);
  await expect(page.locator("nav.series")).toHaveCount(0);
});

test("the topic box says where the post sits and lists every post in the topic, oldest first", async ({ page }) => {
  await page.goto("/blog/the-last-lecture-review");
  const box = page.locator("nav.series");
  await expect(box.locator("summary")).toContainText("Books · Post 2 of 2");
  await expect(box.locator("ol")).toBeHidden();
  await box.locator("summary").click();
  expect(await box.locator("ol a").evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual([
    "/blog/jrd-tata-biography-beyond-the-last-blue-mountain",
    "/blog/the-last-lecture-review",
  ]);
  await expect(box.locator("ol a[aria-current=true]")).toHaveAttribute("href", "/blog/the-last-lecture-review");
  await expect(box.locator("a.all")).toHaveAttribute("href", "/topics/books");
  await box.locator("ol a").first().click();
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
