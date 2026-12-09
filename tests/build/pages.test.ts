import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const posts = [
  "reworking-website-and-setting-up-blog-using-jekyll",
  "organizing-budget-and-systematic-investment-planning",
  "when-universe-stands-still",
  "jrd-tata-biography-beyond-the-last-blue-mountain",
  "the-last-lecture-review",
];

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? htmlFiles(p) : p.endsWith(".html") ? [p] : [];
  });
}
const pages = htmlFiles("dist").filter((f) => !f.endsWith("google66f372b7d00add35.html"));

describe("routes", () => {
  it("builds home, the archive and the topics index", () => {
    for (const f of ["index.html", "blog.html", "topics.html", "404.html"]) expect(existsSync(`dist/${f}`), f).toBe(true);
  });
  it.each(posts)("builds blog/%s.html", (slug) => {
    expect(existsSync(`dist/blog/${slug}.html`)).toBe(true);
  });
  it("builds a page for each topic with posts and none for empty topics", () => {
    for (const t of ["books", "engineering", "money", "art"]) expect(existsSync(`dist/topics/${t}.html`), t).toBe(true);
    for (const t of ["home-lab", "life"]) expect(existsSync(`dist/topics/${t}.html`), t).toBe(false);
  });
  it("builds nothing under the old rooms or tags", () => {
    for (const d of ["library", "workshop", "studio", "vault", "server-closet", "living-room", "tag", "lab"]) {
      expect(existsSync(`dist/${d}`), d).toBe(false);
      expect(existsSync(`dist/${d}.html`), d).toBe(false);
    }
  });
});

describe("every page", () => {
  it.each(pages)("%s has exactly one h1 and a canonical link", (f) => {
    const html = readFileSync(f, "utf8");
    expect(html.match(/<h1[\s>]/g) ?? []).toHaveLength(1);
    expect(html).toMatch(/<link rel="canonical" href="https:\/\/www\.varunest\.com\/[^"]*"/);
  });
  it.each(pages)("%s has no internal links to old room or tag urls", (f) => {
    const html = readFileSync(f, "utf8");
    expect(html).not.toMatch(/href="\/(library|workshop|studio|vault|server-closet|living-room|tag)(\/|")/);
  });
  it.each(pages)("%s has the main nav with four links, one theme toggle and no Jekyll leftovers", (f) => {
    const html = readFileSync(f, "utf8");
    const nav = html.match(/<nav class="nav glass" data-glass-nav aria-label="Main">([\s\S]*?)<\/nav>/)?.[1] ?? "";
    expect([...nav.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1])).toEqual(["/", "/", "/blog", "/topics", "/about"]);
    expect(nav).toContain('id="theme-toggle"');
    expect(html).not.toContain("{:target");
    expect(html).not.toContain("<!--break-->");
  });
});

describe("nav marks the current section", () => {
  const current = (f: string) =>
    [...readFileSync(f, "utf8").matchAll(/<a href="([^"]+)" aria-current="page"/g)].map((m) => m[1]);
  it.each([
    ["dist/index.html", ["/"]],
    ["dist/blog.html", ["/blog"]],
    ["dist/blog/the-last-lecture-review.html", ["/blog"]],
    ["dist/topics.html", ["/topics"]],
    ["dist/topics/books.html", ["/topics"]],
    ["dist/404.html", []],
  ])("%s", (f, expected) => expect(current(f)).toEqual(expected));
});

describe("comments", () => {
  it("every post has a comments section wired to the real repo, keyed by its term", () => {
    const terms: Record<string, string> = {
      "reworking-website-and-setting-up-blog-using-jekyll": "workshop/reworking-website-and-setting-up-blog-using-jekyll",
      "organizing-budget-and-systematic-investment-planning": "vault/organizing-budget-and-systematic-investment-planning",
      "when-universe-stands-still": "studio/when-universe-stands-still",
      "jrd-tata-biography-beyond-the-last-blue-mountain": "library/jrd-tata-biography-beyond-the-last-blue-mountain",
      "the-last-lecture-review": "library/the-last-lecture-review",
    };
    for (const s of posts) {
      const html = readFileSync(`dist/blog/${s}.html`, "utf8").replaceAll("&quot;", '"');
      expect(html).toContain('id="comments"');
      expect(html).toContain('"repoId":"MDEwOlJlcG9zaXRvcnkxMDYyMDkxODg="');
      expect(html).toContain('"categoryId":"DIC_kwDOBlSfpM4DLyA7"');
      expect(html).toContain('"mapping":"specific"');
      expect(html).toContain(`data-term="${terms[s]}"`);
    }
  });
});
