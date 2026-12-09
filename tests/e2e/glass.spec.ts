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

/**
 * Makes the gate believe it has a hardware renderer: the SwiftShader context answers to a GPU's
 * name. (The performance-caveat probe already passes in headless Chromium.)
 */
const hardwareRenderer = () => {
  const getParameter = WebGL2RenderingContext.prototype.getParameter;
  WebGL2RenderingContext.prototype.getParameter = function (this: WebGL2RenderingContext, p: number) {
    if (p === 0x9246) return "ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro, Unspecified Version)";
    return getParameter.call(this, p);
  };
};

/** Counts requestAnimationFrame calls made from the lens chunk (the engine's frame loop). */
const countLensFrames = () => {
  const w = window as unknown as { __lensFrames: number };
  w.__lensFrames = 0;
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = function (cb: FrameRequestCallback) {
    if (/\/_astro\/lens\./.test(new Error().stack ?? "")) w.__lensFrames++;
    return raf.call(window, cb);
  };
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

test.describe("the gate's yes path (renderer name spoofed as a GPU)", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(hardwareRenderer);
  });

  test("the lens chunk is requested, the lens mounts and links still navigate", async ({ page }) => {
    const scripts = collectScripts(page);
    const errors = collectErrors(page);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-lens", "on");
    expect(scripts.some((u) => /\/_astro\/lens\./.test(u))).toBe(true);
    await expect(page.locator(`${nav} .links > canvas`)).toHaveCount(1);
    await expect(page.locator(`${nav} a`)).toHaveCount(5);
    // No hover: a lens travel would pay SwiftShader's multi-second first draw.
    await page.locator(writing).dispatchEvent("click");
    await expect(page).toHaveURL(/\/blog$/);
    expect(errors).toEqual([]);
  });

  test("with Save-Data on, no lens code is requested", async ({ page }) => {
    const scripts = collectScripts(page);
    const errors = collectErrors(page);
    await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }));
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
    // Clicked, the lens stays on the link while the page loads, even when the pointer leaves.
    await page.evaluate(() => { (window as any).__stop = (e: Event) => e.preventDefault(); document.addEventListener("click", (window as any).__stop); });
    await page.locator(writing).click();
    await page.mouse.move(5, 600);
    await page.waitForTimeout(400);
    await expect(page.locator(`${writing} [data-glass-highlight]`)).toHaveCount(1);
    await page.evaluate(() => document.removeEventListener("click", (window as any).__stop));
    await page.locator(writing).click();
    await expect(page).toHaveURL(/\/blog$/);
    await expect(page.locator("html")).toHaveAttribute("data-lens", "on");
    expect(errors).toEqual([]);
  });

  test("after a theme switch, the lens paints the label in the new theme's ink", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/blog");
    await expect(page.locator("html")).toHaveAttribute("data-lens", "on");
    await page.locator("#theme-toggle").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.waitForTimeout(800);
    const about = page.locator(`${nav} .links a`, { hasText: "About" });
    await about.hover();
    // Landed, but the lens still draws over the link (the flat highlight is hidden while it does).
    const links = page.locator(`${nav} .links`);
    await expect(links).toHaveAttribute("data-glass-moving", "");
    await expect(links).not.toHaveAttribute("data-glass-traveling", "", { timeout: 1000 });
    await expect(links).toHaveAttribute("data-glass-moving", "");
    const b = (await about.boundingBox())!;
    // The middle of the label: its letters, away from the lens's rim.
    const png = await page.screenshot({ clip: { x: b.x + b.width * 0.2, y: b.y + b.height * 0.3, width: b.width * 0.6, height: b.height * 0.4 } });
    const light = await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = document.createElement("canvas");
      [c.width, c.height] = [img.width, img.height];
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2] > 170) n++;
      return n;
    }, `data:image/png;base64,${png.toString("base64")}`);
    // Light letters on the dark pill; the old theme's ink would leave none.
    expect(light).toBeGreaterThan(20);
  });

  test("a shader that takes over 200 ms to link keeps the lens off", async ({ page }) => {
    await page.addInitScript(countLensFrames);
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
    // The engine was disposed: pointer moves wake no frame loop.
    await page.evaluate(() => {
      (window as unknown as { __lensFrames: number }).__lensFrames = 0;
    });
    for (let i = 0; i < 10; i++) await page.mouse.move(100 + i * 40, 40, { steps: 3 });
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => (window as unknown as { __lensFrames: number }).__lensFrames)).toBe(0);
  });

  test("a lens that animates slowly turns itself off, the frost returns and the engine stops", async ({ page }) => {
    await page.addInitScript(countLensFrames);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-lens", "on");
    // Make every frame take ~45 ms from here on.
    await page.evaluate(() => {
      const w = window as unknown as { __busy: boolean };
      w.__busy = true;
      const busy = () => {
        if (!w.__busy) return;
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
    // The engine was disposed: mouse moves (which used to wake its frame loop) schedule nothing.
    await page.evaluate(() => {
      (window as unknown as { __busy: boolean }).__busy = false;
    });
    await page.waitForTimeout(200);
    await page.evaluate(() => {
      (window as unknown as { __lensFrames: number }).__lensFrames = 0;
    });
    for (let i = 0; i < 10; i++) {
      await page.mouse.move(100 + i * 40, 30 + (i % 2) * 20, { steps: 3 });
      await page.waitForTimeout(50);
    }
    expect(await page.evaluate(() => (window as unknown as { __lensFrames: number }).__lensFrames)).toBe(0);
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
