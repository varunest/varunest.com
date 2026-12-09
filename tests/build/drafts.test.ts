import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const dir = "src/content/posts";
const drafts = readdirSync(dir)
  .filter((f) => /\.mdx?$/.test(f) && /^draft:\s*true\s*$/m.test(readFileSync(`${dir}/${f}`, "utf8")))
  .map((f) => f.replace(/\.mdx?$/, ""));

describe("drafts", () => {
  it("never reach dist/ (no page, feed entry or sitemap entry)", () => {
    const feeds = readFileSync("dist/atom.xml", "utf8") + readFileSync("dist/rss.xml", "utf8");
    const sitemap = readdirSync("dist").filter((f) => /^sitemap.*\.xml$/.test(f)).map((f) => readFileSync(`dist/${f}`, "utf8")).join("");
    for (const slug of drafts) {
      expect(existsSync(`dist/blog/${slug}.html`), slug).toBe(false);
      expect(feeds, slug).not.toContain(slug);
      expect(sitemap, slug).not.toContain(slug);
    }
  });
  it("no published page carries a Draft chip", () => {
    for (const f of ["dist/index.html", "dist/blog.html", "dist/topics.html"]) {
      expect(readFileSync(f, "utf8"), f).not.toContain('class="chip draft');
    }
  });
});
