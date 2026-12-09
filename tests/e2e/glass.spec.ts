import { test, expect, type Page } from "@playwright/test";

// The liquid-glass lens tier: the nav lens is an enhancement only. Without WebGL2, under reduced
// motion or without JavaScript the nav keeps its frost and CSS highlight, and its links work.

const nav = "nav[data-glass-nav]";
const writing = `${nav} .links a[href="/blog"]`;

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}

/** Wait until the client:idle island has hydrated (or would have). */
async function hydrated(page: Page) {
  await page.waitForFunction(() => [...document.querySelectorAll("astro-island")].every((el) => !el.hasAttribute("ssr")));
}

test.describe("without WebGL2", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        if (type === "webgl2" || type === "webgl") return null;
        return (getContext as (...a: unknown[]) => unknown).call(this, type, ...rest);
      } as typeof getContext;
    });
  });

  test("no lens, the CSS highlight stays, nav links work and nothing errors", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/");
    await hydrated(page);
    await expect(page.locator("html")).not.toHaveAttribute("data-lens", /.*/);
    await expect(page.locator(`${nav} .slider`)).toBeVisible();
    await expect(page.locator(`${nav} canvas`)).toHaveCount(0);
    await page.locator(writing).click();
    await expect(page).toHaveURL(/\/blog$/);
    expect(errors).toEqual([]);
  });
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("no lens, nav links work and nothing errors", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/");
    await hydrated(page);
    await expect(page.locator("html")).not.toHaveAttribute("data-lens", /.*/);
    await expect(page.locator(`${nav} canvas`)).toHaveCount(0);
    await page.locator(writing).click();
    await expect(page).toHaveURL(/\/blog$/);
    expect(errors).toEqual([]);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("nav links work and the current section carries the highlight", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).not.toHaveAttribute("data-lens", /.*/);
    await page.locator(writing).click();
    await expect(page).toHaveURL(/\/blog$/);
    await expect(page.locator(writing)).toHaveAttribute("aria-current", "page");
  });
});

test.describe("with WebGL2", () => {
  test("the nav lens mounts, follows the hovered link, and links still navigate", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-lens", "on");
    // The lens canvas sits in the server-rendered links; the island renders no links of its own.
    await expect(page.locator(`${nav} .links > canvas`)).toHaveCount(1);
    await expect(page.locator(`${nav} a`)).toHaveCount(5);
    await expect(page.locator(`${nav} .slider`)).toBeHidden();
    await expect(page.locator(`${nav} a[aria-current] [data-glass-highlight]`)).toHaveCount(1);
    await page.locator(writing).hover();
    await expect(page.locator(`${writing} [data-glass-highlight]`)).toHaveCount(1);
    await page.locator(writing).click();
    await expect(page).toHaveURL(/\/blog$/);
    await expect(page.locator("html")).toHaveAttribute("data-lens", "on");
    expect(errors).toEqual([]);
  });

  test("a lens that animates slowly turns itself off and the frost returns", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-lens", "on");
    // Make every frame take ~45 ms from here on.
    await page.evaluate(() => {
      const busy = () => {
        const end = performance.now() + 45;
        while (performance.now() < end);
        requestAnimationFrame(busy);
      };
      requestAnimationFrame(busy);
    });
    const links = page.locator(`${nav} .links a`);
    for (let i = 0; i < 8 && (await page.locator("html").getAttribute("data-lens")); i++) {
      await links.nth(i % 4).hover();
      await page.waitForTimeout(300);
    }
    await expect(page.locator("html")).not.toHaveAttribute("data-lens", /.*/);
    await expect(page.locator(`${nav} .links > canvas`)).toHaveCount(0);
    await expect(page.locator(`${nav} .slider`)).toBeVisible();
    await page.locator(writing).click();
    await expect(page).toHaveURL(/\/blog$/);
  });

  test("buttons and chips keep their frost", async ({ page }) => {
    await page.goto("/blog");
    await expect(page.locator("html")).toHaveAttribute("data-lens", "on");
    await expect(page.locator(".chip").first()).toBeVisible();
    await expect(page.locator(".chip canvas, .btn canvas")).toHaveCount(0);
  });
});
