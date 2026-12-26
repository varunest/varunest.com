// Site-wide finish: the full-width skyline, sentence-case labels, card pictures, hover, code colours,
// the text column and the phone rows.
import { expect, test, type Page } from "@playwright/test";

const POST = "/blog/home-lab-claude-code";

for (const width of [390, 768, 1280, 1920]) {
  test(`the skyline runs the full width at ${width}px without sideways scroll`, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    await page.goto("/");
    const r = await page.evaluate(() => {
      const water = document.querySelector(".skyline .water")!.getBoundingClientRect();
      window.scrollTo(200, 0);
      return { left: water.left, right: water.right, client: document.documentElement.clientWidth, body: document.body.scrollWidth - document.body.clientWidth, x: window.scrollX };
    });
    expect(r.left).toBeLessThanOrEqual(0);
    expect(r.right).toBeGreaterThanOrEqual(r.client);
    expect(r.body).toBeLessThanOrEqual(0);
    expect(r.x).toBe(0);
  });
}

for (const path of ["/", "/blog", "/topics", "/topics/projects", "/about", POST]) {
  test(`${path} sets no label in tracked capitals`, async ({ page }) => {
    await page.goto(path);
    const bad = await page.locator("main *").evaluateAll((els) => els.filter((e) => {
      const cs = getComputedStyle(e);
      return cs.textTransform === "uppercase" || parseFloat(cs.letterSpacing) > 0;
    }).map((e) => e.className || e.tagName));
    expect(bad).toEqual([]);
  });
}

test("card pictures are 16:9", async ({ page }) => {
  await page.goto("/");
  for (const thumb of await page.locator("#recent a.card .thumb").all()) {
    const b = (await thumb.boundingBox())!;
    expect(Math.abs(b.width / b.height - 16 / 9)).toBeLessThan(0.02);
  }
});

test("a card lifts on hover, and its title takes the accent on hover and keyboard focus", async ({ page }) => {
  await page.goto("/");
  const accent = await page.locator("#recent .kicker").first().evaluate((e) => getComputedStyle(e).color);
  for (const card of [page.locator("a.feature"), page.locator("#recent a.card").first()]) {
    const title = card.locator("h3");
    await card.hover();
    await expect(title).toHaveCSS("color", accent);
    await expect.poll(() => card.evaluate((e) => getComputedStyle(e).translate)).toBe("0px -4px");
    await page.mouse.move(0, 0);
    await expect(title).not.toHaveCSS("color", accent);
    await page.keyboard.press("Tab");
    await card.focus();
    await expect(title).toHaveCSS("color", accent);
  }
});

test("the theme button's icon is a drawing, and stays one after a click", async ({ page }) => {
  await page.goto("/");
  const button = page.locator("#theme-toggle");
  await button.click();
  await expect(button.locator("span[aria-hidden=true] svg")).toHaveCount(1);
  expect((await button.innerText()).trim()).toBe("");
});

/** The lowest contrast of any run of text in the page's code blocks and inline code. */
const codeContrast = (page: Page) => page.evaluate(() => {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const lum = (css: string) => {
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const out: number[] = [];
  for (const box of document.querySelectorAll("article pre, article :not(pre) > code")) {
    const bg = lum(getComputedStyle(box).backgroundColor);
    for (const e of [box, ...box.querySelectorAll("span")]) out.push(ratio(lum(getComputedStyle(e).color), bg));
  }
  return { runs: out.length, min: Math.min(...out), bg: lum(getComputedStyle(document.querySelector("article pre")!).backgroundColor) };
});

for (const js of [true, false]) {
  for (const scheme of ["light", "dark"] as const) {
    test.describe(`code blocks, ${scheme}, JavaScript ${js ? "on" : "off"}`, () => {
      test.use({ javaScriptEnabled: js, colorScheme: scheme });
      test("follow the theme and meet AA contrast", async ({ page }) => {
        await page.goto(POST);
        const c = await codeContrast(page);
        expect(c.runs).toBeGreaterThan(5);
        expect(c.min).toBeGreaterThanOrEqual(4.5);
        if (scheme === "light") expect(c.bg).toBeGreaterThan(0.9);
        else expect(c.bg).toBeLessThan(0.05);
      });
    });
  }
}

test("a post's text column is 720px on a wide screen", async ({ page }) => {
  await page.goto(POST);
  expect((await page.locator("article .body").boundingBox())!.width).toBe(720);
});

test("on a phone a row leads with its text and keeps the summary to two lines", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/blog");
  const row = page.locator("a.post.has-thumb").first();
  const [text, thumb, summary] = [(await row.locator(".text").boundingBox())!, (await row.locator(".thumb").boundingBox())!, (await row.locator("p").boundingBox())!];
  expect(thumb.x).toBeGreaterThan(text.x + text.width);
  expect([thumb.width, thumb.height]).toEqual([64, 64]);
  expect(summary.height).toBeLessThan(15.5 * 1.6 * 2 + 1);
});

test("the 404 message is centred", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/404");
  const off = await page.locator("h1").evaluate((h) => {
    // Against <body>, whose width leaves out the space kept for the scrollbar.
    const centre = (el: Element) => { const box = el.getBoundingClientRect(); return box.left + box.width / 2; };
    return Math.abs(centre(h) - centre(document.body));
  });
  expect(off).toBeLessThan(2);
});

test("with reduced motion, hovering a card moves nothing", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const card of ["a.feature", "#recent a.card"]) {
    const link = page.locator(card).first();
    await link.hover();
    await expect(link).toHaveCSS("translate", "none");
    await expect(link.locator("img").first()).toHaveCSS("scale", "none");
  }
  await page.locator("a.feature").hover();
  await expect(page.locator("a.feature .go i")).toHaveCSS("translate", "none");
});

test("on a phone the rail on a topic page runs from the first number to the last", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/topics/projects");
  const rail = (li: Element) => {
    const s = getComputedStyle(li, "::after");
    return { top: parseFloat(s.top), height: parseFloat(s.height) };
  };
  const rows = page.locator("li:has(> a.post .no)");
  expect((await rows.first().evaluate(rail)).top).toBe(14);
  expect((await rows.last().evaluate(rail)).height).toBe(14);
});
