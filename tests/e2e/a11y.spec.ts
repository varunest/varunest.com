import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const pages = ["/", "/about", "/blog", "/topics", "/topics/books", "/blog/the-last-lecture-review", "/blog/home-lab-claude-code", "/blog/organizing-budget-and-systematic-investment-planning", "/404"];

for (const theme of ["light", "dark"] as const) {
  test.describe(`${theme} theme`, () => {
    test.use({ colorScheme: theme });
    for (const path of pages) {
      test(`${path} has no axe violations`, async ({ page }) => {
        await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
        await page.goto(path);
        expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(theme);
        // Let entrance transitions finish: axe would read mid-fade text colours. Looping decoration
        // (the skyline's bridge lights at night) never finishes and is not text, so it is not waited for.
        await page.waitForFunction(() =>
          document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getComputedTiming().iterations === Infinity),
        );
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
      });
    }
  });
}
