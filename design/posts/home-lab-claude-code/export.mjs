// Exports the diagrams and the link-preview card: node design/posts/home-lab-claude-code/export.mjs
import { chromium } from "@playwright/test";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = fileURLToPath(new URL("./", import.meta.url));
const out = fileURLToPath(new URL("../../../src/assets/posts/home-lab/", import.meta.url));
const pages = [
  ["what-runs-where", 2400, 1890, "webp"],
  ["private-by-default", 2400, 1290, "png"],
  ["how-a-change-ships", 2400, 1540, "png"],
  ["og", 1200, 630, "webp"],
];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
for (const [name, width, height, type] of pages) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`file://${here}${name}.html`);
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot();
  const file = `${out}${name}-${width}x${height}`;
  if (type === "webp") await sharp(png).webp({ quality: 86 }).toFile(`${file}.webp`);
  else await sharp(png).png({ palette: true }).toFile(`${file}.png`);
}
await browser.close();
