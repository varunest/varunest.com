import { test, expect, type Page } from "@playwright/test";

test.use({ colorScheme: "light" });

const theme = (page: Page) => page.evaluate(() => document.documentElement.dataset.theme);
const toggle = "button#theme-toggle";

test("follows the device setting on first visit", async ({ page }) => {
  await page.goto("/");
  expect(await theme(page)).toBe("light");
});

test.describe("dark device", () => {
  test.use({ colorScheme: "dark" });
  test("starts dark", async ({ page }) => {
    await page.goto("/");
    expect(await theme(page)).toBe("dark");
  });
});

test("clicking toggles, and the choice survives reload", async ({ page }) => {
  await page.goto("/");
  await page.locator(toggle).click();
  await expect.poll(() => theme(page)).toBe("dark");
  await page.reload();
  await expect.poll(() => theme(page)).toBe("dark");
  await page.locator(toggle).click();
  await expect.poll(() => theme(page)).toBe("light");
});

test("Enter and Space toggle, and a themechange event fires", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    (window as any).seen = [];
    document.addEventListener("themechange", (e) => (window as any).seen.push((e as CustomEvent).detail.theme));
  });
  await page.locator(toggle).focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => theme(page)).toBe("dark");
  await page.keyboard.press("Space");
  await expect.poll(() => theme(page)).toBe("light");
  expect(await page.evaluate(() => (window as any).seen)).toEqual(["dark", "light"]);
});

test("the toggle has an accessible name", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Switch between light and dark" })).toBeVisible();
});

test("blocked localStorage still works and logs no errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() { throw new DOMException("blocked", "SecurityError"); },
    });
  });
  await page.goto("/");
  await page.locator(toggle).click();
  await expect.poll(() => theme(page)).toBe("dark");
  expect(errors).toEqual([]);
});

test("the nav fits without horizontal scroll at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  const nav = (await page.locator("nav[data-glass-nav]").boundingBox())!;
  expect(nav.x).toBeGreaterThanOrEqual(0);
  expect(nav.x + nav.width).toBeLessThanOrEqual(320);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the toggle is hidden", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(toggle)).toBeHidden();
  });
});

test("changing theme mid-transition still lands on the right theme", async ({ page }) => {
  await page.goto("/");
  // Two quick clicks: the second must not read a theme the first has not applied yet.
  await page.locator(toggle).click();
  await page.locator(toggle).click();
  await expect.poll(() => theme(page)).toBe("light");
  await page.locator(toggle).click();
  await expect.poll(() => theme(page)).toBe("dark");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme-wipe", /.*/, { timeout: 3000 });
});
