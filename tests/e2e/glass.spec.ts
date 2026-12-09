import { test, expect, type Page } from "@playwright/test";

// The liquid-glass lens tier: the nav lens is an enhancement only. An inline gate in the header
// loads the island (React + lens) on idle, and only where a hardware WebGL2 context exists, motion
// is welcome and data is not being saved. Everywhere else no lens code is requested and the nav
// keeps its frost and CSS highlight.
//
// Default headless Chromium renders WebGL with SwiftShader, which the gate refuses: those runs
// check the frost path. The lens itself needs a GPU; its tests run only with PW_GPU=1, which
// launches Chromium with the platform GPU (Metal on macOS). They are skipped by default because
// CI-like headless machines have no GPU.

const nav = "nav[data-glass-nav]";
const writing = `${nav} .links a[href="/blog"]`;
const GPU = !!process.env.PW_GPU;
const GPU_ARGS = ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])];
// The whole file runs on the GPU when asked: the frost tests below then prove the gate, not SwiftShader, says no.
if (GPU) test.use({ launchOptions: { args: GPU_ARGS } });

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}

/** Every first-party JavaScript file the page asks for (the site's pages otherwise ship only inline scripts). */
function collectScripts(page: Page): string[] {
  const urls: string[] = [];
  page.on("request", (r) => {
    const url = new URL(r.url());
    if (/^localhost$|^127\./.test(url.hostname) && (r.resourceType() === "script" || /\.m?js$/.test(url.pathname))) urls.push(r.url());
  });
  return urls;
}

/** Give the idle gate time to decide (and the island time to load, had it said yes). */
async function settle(page: Page) {
  await page.evaluate(() => new Promise((done) => ("requestIdleCallback" in window ? requestIdleCallback(() => setTimeout(done, 300)) : setTimeout(done, 300))));
  await page.waitForLoadState("networkidle");
}

const noWebGL = () => {
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
    if (type === "webgl2" || type === "webgl") return null;
    return (getContext as (...a: unknown[]) => unknown).call(this, type, ...rest);
  } as typeof getContext;
};

/** The frost path: no lens, no lens code downloaded, the CSS highlight and links work. */
async function expectFrost(page: Page, scripts: string[], errors: string[]) {
  await page.goto("/");
  await settle(page);
  await expect(page.locator("html")).not.toHaveAttribute("data-lens", /.*/);
  await expect(page.locator(`${nav} canvas`)).toHaveCount(0);
  await expect(page.locator(`${nav} .slider`)).toBeVisible();
  expect(scripts).toEqual([]);
  await page.locator(writing).click();
  await expect(page).toHaveURL(/\/blog$/);
  expect(errors).toEqual([]);
}

test("without WebGL2 no lens code is requested and the frost stays", async ({ page }) => {
  const scripts = collectScripts(page);
  const errors = collectErrors(page);
  await page.addInitScript(noWebGL);
  await expectFrost(page, scripts, errors);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("no lens code is requested and the frost stays", async ({ page }) => {
    const scripts = collectScripts(page);
    const errors = collectErrors(page);
    await expectFrost(page, scripts, errors);
  });
});

test.describe("default renderer (software WebGL)", () => {
  test.skip(GPU, "this run has a GPU");
  test("SwiftShader is refused: no lens code is requested and the frost stays", async ({ page }) => {
    const scripts = collectScripts(page);
    const errors = collectErrors(page);
    await expectFrost(page, scripts, errors);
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

test.describe("GPU lens", () => {
  test.skip(!GPU, "set PW_GPU=1 on a machine with a GPU");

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

  test("with Save-Data on, no lens code is requested", async ({ page }) => {
    const scripts = collectScripts(page);
    const errors = collectErrors(page);
    await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }));
    await expectFrost(page, scripts, errors);
  });

  test("a shader that takes over 200 ms to link keeps the lens off", async ({ page }) => {
    await page.addInitScript(() => {
      const link = WebGL2RenderingContext.prototype.linkProgram;
      WebGL2RenderingContext.prototype.linkProgram = function (this: WebGL2RenderingContext, program: WebGLProgram) {
        const end = performance.now() + 250;
        while (performance.now() < end);
        return link.call(this, program);
      };
    });
    const scripts = collectScripts(page);
    await page.goto("/");
    await settle(page);
    await page.waitForTimeout(500);
    expect(scripts.some((u) => /\/_astro\/lens\./.test(u))).toBe(true);
    await expect(page.locator("html")).not.toHaveAttribute("data-lens", /.*/);
    await expect(page.locator(`${nav} canvas`)).toHaveCount(0);
    await expect(page.locator(`${nav} .slider`)).toBeVisible();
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
