import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const rules = readFileSync("dist/_redirects", "utf8")
  .split("\n")
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#"))
  .map((l) => {
    const [from, to, code, ...rest] = l.split(/\s+/);
    return { line: l, from, to, code, rest };
  });

/** What Cloudflare (html_handling auto-trailing-slash) serves for a path without a hop. */
function servedFile(path: string): string | null {
  const p = decodeURIComponent(path);
  if (p === "/") return "dist/index.html";
  if (p.endsWith("/")) return existsSync(`dist${p}index.html`) ? `dist${p}index.html` : null;
  if (existsSync(`dist${p}.html`)) return `dist${p}.html`;
  if (existsSync(`dist${p}`) && !existsSync(`dist${p}/index.html`)) return `dist${p}`;
  return null;
}

describe("_redirects", () => {
  it("has rules, each a well-formed 301", () => {
    expect(rules.length).toBeGreaterThan(40);
    for (const r of rules) {
      expect(r.from, r.line).toMatch(/^\//);
      expect(r.to, r.line).toMatch(/^\//);
      expect(r.code, r.line).toBe("301");
      expect(r.rest, r.line).toEqual([]);
    }
  });
  it.each(rules.map((r) => [r.from, r.to]))("%s → %s lands on a built page in one hop", (_from, to) => {
    expect(servedFile(to), `${to} is not served directly from dist/`).not.toBeNull();
  });
  it("no target is itself a source, and no source is listed twice", () => {
    const sources = new Set(rules.map((r) => r.from));
    expect(sources.size).toBe(rules.length);
    for (const r of rules) expect(sources.has(r.to), r.line).toBe(false);
  });
  it("no source is a live page", () => {
    for (const r of rules) {
      if (r.from.endsWith(".html") || r.from.endsWith("/")) continue;
      expect(servedFile(r.from), r.line).toBeNull();
    }
  });
  it("covers every URL of the removed posts, rooms and tags", () => {
    const sources = new Set(rules.map((r) => r.from));
    for (const p of [
      "/blog/reworking-website-and-setting-up-blog-using-jekyll",
      "/blog/reworking-website-and-setting-up-blog-using-jekyll.html",
      "/workshop/reworking-website-and-setting-up-blog-using-jekyll",
      "/workshop/reworking-website-and-setting-up-blog-using-jekyll/",
      "/blog/when-universe-stands-still",
      "/blog/when-universe-stands-still.html",
      "/studio/when-universe-stands-still",
      "/studio/when-universe-stands-still/",
      "/workshop",
      "/workshop/",
      "/studio",
      "/studio/",
      ...["website", "design", "jekyll", "art", "procreate"].flatMap((t) => [`/tag/${t}`, `/tag/${t}/`]),
    ]) expect(sources.has(p), p).toBe(true);
  });
  it("covers every old room post and room", () => {
    const sources = new Set(rules.map((r) => r.from));
    for (const p of [
      "/library/the-last-lecture-review",
      "/library/jrd-tata-biography-beyond-the-last-blue-mountain",
      "/vault/organizing-budget-and-systematic-investment-planning",
      "/library",
      "/vault",
      "/server-closet",
      "/living-room",
    ]) {
      expect(sources.has(p), p).toBe(true);
      expect(sources.has(`${p}/`), `${p}/`).toBe(true);
    }
  });
});
