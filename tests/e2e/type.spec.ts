import { expect, test } from "@playwright/test";

const first = (family: string) => family.split(",")[0].replaceAll('"', "").trim();

for (const path of ["/", "/blog/home-lab-claude-code"]) {
  test(`${path}: headings are Verma Soft, the rest is Schibsted Grotesk, and both load`, async ({ page }) => {
    await page.goto(path);
    const family = (selector: string) => page.locator(selector).first().evaluate((e) => getComputedStyle(e).fontFamily);
    for (const s of ["h1", "h2", ".nav .brand"]) expect(first(await family(s)), s).toBe("Verma Soft");
    for (const s of ["body", "main p", ".nav .links a"]) expect(first(await family(s)), s).toBe("Schibsted Grotesk Variable");
    const loaded = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replaceAll('"', ""));
    });
    expect(loaded).toContain("Verma Soft");
    expect(loaded).toContain("Schibsted Grotesk Variable");
  });
}

test("the hero headline is two lines on a laptop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const lines = await page.locator(".hero h1").evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)));
  expect(lines).toBe(2);
});

test("with reduced motion, a button does not move under the pointer", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator(".btn.primary").hover();
  await expect(page.locator(".btn.primary")).toHaveCSS("transform", "none");
});
