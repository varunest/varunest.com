import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
const text = files("dist").filter((f) => /\.(html|css|js|xml|txt|webmanifest)$/.test(f));
const pages = text.filter((f) => f.endsWith(".html") && !f.endsWith("google66f372b7d00add35.html"));
const css = text.filter((f) => /\.(css|html)$/.test(f)).map((f) => readFileSync(f, "utf8")).join("\n");
const faces = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]);
const face = (family: string) => faces.filter((f) => new RegExp(`font-family:\\s*["']?${family}["']?\\s*(;|$)`).test(f));

describe("fonts", () => {
  it.each(pages)("%s preloads the heading and body fonts, and the CSS uses the same files", (f) => {
    const links = [...readFileSync(f, "utf8").matchAll(/<link rel="preload" as="font" type="font\/woff2" crossorigin href="([^"]+)"/g)].map((m) => m[1]);
    expect(links).toEqual([expect.stringMatching(/\/VermaSoft\.[^/]+\.woff2$/), expect.stringMatching(/\/schibsted-grotesk-latin-wght-normal\.[^/]+\.woff2$/)]);
    for (const url of links) {
      expect(existsSync(join("dist", url)), url).toBe(true);
      // A preload the CSS doesn't ask for is a second download.
      expect(faces.some((rule) => rule.includes(url)), url).toBe(true);
    }
  });

  it("names no retired font anywhere", () => {
    for (const f of text) expect(/geist|newsreader/i.test(readFileSync(f, "utf8")), f).toBe(false);
  });

  it("swaps from a fallback with matched metrics", () => {
    for (const family of ["Verma Soft", "Schibsted Grotesk Variable"]) {
      expect(face(family).length, family).toBeGreaterThan(0);
      for (const rule of face(family)) expect(rule).toMatch(/font-display:\s*swap/);
    }
    for (const family of ["Verma Fallback", "Schibsted Fallback"]) {
      expect(face(family)[0], family).toMatch(/size-adjust/);
    }
  });

  it("has ₹ and → for the body in the Fontsource subsets", () => {
    const covers = (name: string, range: RegExp) => face("Schibsted Grotesk Variable").some((r) => r.includes(name) && range.test(r));
    expect(covers("latin-ext-wght-normal", /U\+20B9/i)).toBe(true);
    expect(covers("extra-wght-normal", /U\+2192/i)).toBe(true);
  });

  it("serves the OFL licence both faces come under", () => {
    const licence = readFileSync("dist/fonts/OFL.txt", "utf8");
    expect(licence).toBe(readFileSync("src/assets/fonts/VermaSoft-OFL.txt", "utf8"));
    expect(licence).toContain("SIL OPEN FONT LICENSE Version 1.1");
    expect(licence).toContain("The Schibsted-Grotesk Project Authors");
  });
});
