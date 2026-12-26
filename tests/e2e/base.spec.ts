import { test, expect } from "@playwright/test";

for (const path of ["/", "/about", "/blog"]) {
  test(`${path} has a flat background: no colour field, no body gradient`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator(".field")).toHaveCount(0);
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundImage)).toBe("none");
  });
}

test("home has the canonical URL", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://www.varunest.com/");
});

test("home keeps the Google site verification meta tag", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('meta[name="google-site-verification"]')).toHaveAttribute("content", "FZuwNujwyxt3ri-debC9SRIUo1rTda-I9G384-govWY");
});

test.describe("theme without JavaScript", () => {
  test.use({ javaScriptEnabled: false, colorScheme: "dark" });
  test("dark OS theme gives the Slate background", async ({ page }) => {
    await page.goto("/");
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).toBe("rgb(21, 23, 28)");
  });
});

test.describe("light theme without JavaScript", () => {
  test.use({ javaScriptEnabled: false, colorScheme: "light" });
  test("light OS theme gives the Tide background", async ({ page }) => {
    await page.goto("/");
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).toBe("rgb(241, 247, 245)");
  });
});

test("the footer garden is decoration under the links and never widens the page", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto("/about");
  const garden = page.locator("footer .garden");
  await expect(garden).toHaveAttribute("aria-hidden", "true");
  await expect(garden).toHaveCSS("pointer-events", "none");
  const [g, links] = [(await garden.boundingBox())!, (await page.locator("footer nav").boundingBox())!];
  expect(g.y).toBeGreaterThanOrEqual(links.y + links.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test("footer links", async ({ page }) => {
  await page.goto("/");
  const hrefs = await page.locator("footer a").evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).getAttribute("href")));
  expect(hrefs).toContain("mailto:mailvarunest@gmail.com");
  expect(hrefs).toContain("/rss.xml");
  expect(hrefs).toContain("https://github.com/varunest");
  expect(hrefs).toContain("https://www.linkedin.com/in/varunest");
  expect(hrefs).toContain("https://x.com/varunest");
  expect(hrefs).not.toContain("/resume.pdf");
});

const nav = "nav[data-glass-nav]";

test("the main nav has the brand, four section links and the theme toggle", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(nav)).toHaveAttribute("aria-label", "Main");
  await expect(page.locator(`${nav} .brand`)).toHaveAttribute("href", "/");
  const links = page.locator(`${nav} .links a`);
  await expect(links).toHaveText(["Home", "Writing", "Topics", "About"]);
  expect(await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(["/", "/blog", "/topics", "/about"]);
  await expect(page.locator(`${nav} button#theme-toggle`)).toBeVisible();
});

for (const [path, section] of [
  ["/", "Home"],
  ["/blog", "Writing"],
  ["/blog/the-last-lecture-review", "Writing"],
  ["/topics", "Topics"],
  ["/topics/books", "Topics"],
] as const) {
  test(`${path} marks ${section} as the current section`, async ({ page }) => {
    await page.goto(path);
    const current = page.locator(`${nav} .links a[aria-current="page"]`);
    await expect(current).toHaveCount(1);
    await expect(current).toHaveText(section);
  });
}

test("the nav links navigate", async ({ page }) => {
  await page.goto("/");
  await page.locator(`${nav} .links a`, { hasText: "Writing" }).click();
  await expect(page).toHaveURL(/\/blog$/);
  await expect(page.locator("h1")).toHaveText("All posts");
  await page.locator(`${nav} .links a`, { hasText: "Topics" }).click();
  await expect(page).toHaveURL(/\/topics$/);
  await expect(page.locator("h1")).toHaveText("Topics");
});

test("the highlight rests on the current section and follows the pointer", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/blog");
  const slider = page.locator(`${nav} .slider`);
  const box = async (sel: string) => (await page.locator(sel).boundingBox())!;
  await expect(slider).toHaveClass(/\bon\b/);
  // The slider sits on whole pixels (offsetLeft) and link widths depend on the font, so allow under a pixel.
  const gap = async (link: string) => Math.abs((await box(`${nav} .slider`)).x - (await box(link)).x);
  await expect.poll(() => gap(`${nav} a[aria-current]`)).toBeLessThan(1);
  await page.locator(`${nav} .links a`, { hasText: "About" }).hover();
  await expect.poll(() => gap(`${nav} .links a:has-text("About")`)).toBeLessThan(1);
});

test("the skip link is first and moves focus to the main content", async ({ page }) => {
  await page.goto("/blog");
  await page.keyboard.press("Tab");
  const skip = page.locator("a.skip");
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
  await expect(page.locator("main#main")).toBeFocused();
});

test("only the link under the highlight is inked, also after a detour to the theme toggle", async ({ page }) => {
  await page.goto("/");
  const link = (name: string) => page.locator(`${nav} .links a`, { hasText: name });
  const color = (name: string) => link(name).evaluate((a) => getComputedStyle(a).color);
  const ink = await page.evaluate(() => { const p = document.createElement("p"); p.style.color = "var(--ink)"; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; });
  await expect.poll(() => color("Home")).toBe(ink);
  await link("About").hover();
  await expect.poll(() => color("About")).toBe(ink);
  await expect.poll(() => color("Home")).not.toBe(ink);
  await page.locator("#theme-toggle").hover();
  await expect.poll(() => color("Home")).toBe(ink);
  await expect.poll(() => color("About")).not.toBe(ink);
  await link("Topics").hover();
  await expect.poll(() => color("Topics")).toBe(ink);
  await expect.poll(() => color("Home")).not.toBe(ink);
});

test("after a click, the highlight stays on the clicked link while the next page loads", async ({ page }) => {
  await page.goto("/");
  // Stop the navigation after the nav has seen the click: the page stays as it is between click and arrival.
  await page.evaluate(() => document.addEventListener("click", (e) => e.preventDefault()));
  const about = page.locator(`${nav} .links a`, { hasText: "About" });
  await about.click();
  await page.mouse.move(5, 600);
  await page.waitForTimeout(400);
  await expect(about).toHaveAttribute("data-on", "");
  await expect(page.locator(`${nav} .links a[aria-current]`)).not.toHaveAttribute("data-on", "");
  // The highlight comes to rest under the clicked link (it springs a little after the press).
  const offset = async () => {
    const [s, a] = await Promise.all([page.locator(`${nav} .slider`).boundingBox(), about.boundingBox()]);
    return Math.abs(s!.x + s!.width / 2 - (a!.x + a!.width / 2));
  };
  await expect.poll(offset).toBeLessThan(1);
});

test("a modified click (new tab) leaves the highlight to return to the current section", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.addEventListener("click", (e) => e.preventDefault()));
  const about = page.locator(`${nav} .links a`, { hasText: "About" });
  await about.click({ modifiers: ["ControlOrMeta"] });
  await page.mouse.move(5, 600);
  await expect(page.locator(`${nav} .links a[aria-current]`)).toHaveAttribute("data-on", "");
});

test("moving between pages opts in to a view transition, and never under reduced motion", async ({ page }) => {
  const optedIn = () =>
    page.evaluate(() =>
      [...document.styleSheets].some((sheet) => {
        const walk = (rules: CSSRuleList): boolean =>
          [...rules].some((r) => r.constructor.name === "CSSViewTransitionRule" || (r instanceof CSSMediaRule && matchMedia(r.conditionText).matches && walk(r.cssRules)));
        try { return walk(sheet.cssRules); } catch { return false; }
      }),
    );
  await page.goto("/");
  expect(await optedIn()).toBe(true);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.locator(`${nav} .links a`, { hasText: "Topics" }).click();
  await expect(page).toHaveURL(/\/topics$/);
  await page.locator(`${nav} .links a`, { hasText: "About" }).click();
  await expect(page).toHaveURL(/\/about$/);
  expect(errors).toEqual([]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await optedIn()).toBe(false);
});

test("first-screen content on home does not wait for the reveal script", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero h1")).toHaveClass(/\bnow\b/);
  await expect(page.locator(".hero h1")).toHaveCSS("opacity", "1");
});

test("the dark nav is dense enough that page text does not read through it", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const alpha = await page.locator(nav).evaluate((n) => Number(getComputedStyle(n).backgroundColor.match(/[\d.]+(?=\)$)/)?.[0] ?? 1));
  expect(alpha).toBeGreaterThanOrEqual(0.75);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("nav links work, the current item is highlighted, and .rise content is visible", async ({ page }) => {
    await page.goto("/blog");
    const current = page.locator(`${nav} a[aria-current="page"]`);
    const bg = await current.evaluate((a) => getComputedStyle(a).backgroundColor);
    expect(bg).not.toBe("rgba(0, 0, 0, 0)");
    await page.evaluate(() => {
      const el = document.createElement("p");
      el.className = "rise";
      el.id = "probe";
      el.textContent = "probe";
      document.querySelector("main")!.append(el);
    });
    expect(await page.locator("#probe").evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    await page.locator(`${nav} .links a`, { hasText: "Topics" }).click();
    await expect(page).toHaveURL(/\/topics$/);
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test(".rise content is visible without scrolling into view", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => {
      const el = document.createElement("p");
      el.className = "rise";
      el.id = "probe";
      el.textContent = "probe";
      el.style.marginTop = "3000px";
      document.querySelector("main")!.append(el);
    });
    expect(await page.locator("#probe").evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  });
});
