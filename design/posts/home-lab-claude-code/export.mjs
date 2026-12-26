// Draws maps.mjs into src/assets/posts/home-lab/: node design/posts/home-lab-claude-code/export.mjs
import { chromium } from "@playwright/test";
import { rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { maps } from "./maps.mjs";

const here = fileURLToPath(new URL("./", import.meta.url));
const out = fileURLToPath(new URL("../../../src/assets/posts/home-lab/", import.meta.url));
const html = `${here}.export.html`;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  for (const [name, width, height, scale, draw] of maps) {
    writeFileSync(html, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="base.css"><svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${draw().join("")}</svg>`);
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    await page.goto(`file://${html}`);
    await page.evaluate(() => document.fonts.ready);
    await sharp(await page.screenshot()).png({ palette: true }).toFile(`${out}${name}-${width * scale}x${height * scale}.png`);
    await page.close();
  }
} finally {
  await browser.close();
  rmSync(html, { force: true });
}
