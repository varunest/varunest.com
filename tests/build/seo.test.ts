import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? htmlFiles(p) : p.endsWith(".html") ? [p] : [];
  });
}
const pages = htmlFiles("dist").filter((f) => !f.endsWith("google66f372b7d00add35.html"));
const read = (f: string) => readFileSync(f, "utf8");
const decode = (s: string) => s.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&#x27;", "'").replaceAll("&lt;", "<");
const meta = (html: string, re: RegExp) => decode(html.match(re)?.[1] ?? "");
const titleOf = (html: string) => meta(html, /<title>([^<]*)<\/title>/);
const descriptionOf = (html: string) => meta(html, /<meta name="description" content="([^"]*)"/);

/** Posts' titles may pass 60 characters only because Varun's titles are never truncated; then the <title> is exactly the post title. */
function postTitleOf(f: string): string | undefined {
  const html = read(f);
  return f.startsWith(join("dist", "blog") + "/") ? decode(html.match(/<h1[^>]*>([^<]*)<\/h1>/)?.[1] ?? "") : undefined;
}

function jsonLd(html: string): Record<string, any>[] {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const parsed = JSON.parse(m[1]);
    return Array.isArray(parsed) ? parsed : [parsed];
  });
}
const types = (f: string) => jsonLd(read(f)).map((d) => d["@type"]).sort();

const indexable = pages.filter((f) => !f.endsWith("404.html"));

describe("metadata on every page", () => {
  it("has a unique title, under 60 characters unless it is a post's own long title", () => {
    const titles = pages.map((f) => titleOf(read(f)));
    expect(new Set(titles).size).toBe(titles.length);
    for (const f of pages) {
      const title = titleOf(read(f));
      expect(title, f).not.toBe("");
      const postTitle = postTitleOf(f);
      if (title.length > 60) expect(title, f).toBe(postTitle);
    }
  });
  it.each(pages)("%s has a 50 to 160 character description", (f) => {
    const d = descriptionOf(read(f));
    expect(d.length).toBeGreaterThanOrEqual(50);
    expect(d.length).toBeLessThanOrEqual(160);
  });
  it.each(indexable)("%s has a canonical on www.varunest.com and an og:image that exists", (f) => {
    const html = read(f);
    expect(html).toMatch(/<link rel="canonical" href="https:\/\/www\.varunest\.com\//);
    const img = html.match(/<meta property="og:image" content="https:\/\/www\.varunest\.com(\/[^"]+)"/)?.[1];
    expect(img, "og:image").toBeTruthy();
    expect(existsSync(join("dist", img!)), img).toBe(true);
    expect(html).toContain(`<meta name="twitter:image" content="https://www.varunest.com${img}"`);
  });
  it("gives each indexable page its own social image", () => {
    const imgs = indexable
      .filter((f) => !f.includes(join("dist", "topics") + "/"))
      .map((f) => read(f).match(/og:image" content="([^"]+)"/)?.[1]);
    expect(new Set(imgs).size).toBe(imgs.length);
  });
  it("keeps the Search Console verification, feeds and file", () => {
    const html = read("dist/index.html");
    expect(html).toContain('name="google-site-verification"');
    expect(html).toContain('href="/rss.xml"');
    expect(html).toContain('href="/atom.xml"');
    expect(existsSync("dist/google66f372b7d00add35.html")).toBe(true);
  });
});

describe("structured data", () => {
  it("home: Person and WebSite", () => expect(types("dist/index.html")).toEqual(["Person", "WebSite"]));
  it("about: ProfilePage whose main entity is the Person", () => {
    expect(types("dist/about.html")).toEqual(["ProfilePage"]);
    const [ld] = jsonLd(read("dist/about.html"));
    expect(ld.mainEntity).toMatchObject({ "@type": "Person", jobTitle: "Staff Engineer", worksFor: { name: "Uber" } });
  });
  it("posts: BlogPosting and BreadcrumbList", () => {
    for (const f of htmlFiles("dist/blog")) {
      expect(types(f), f).toEqual(["BlogPosting", "BreadcrumbList"]);
      const posting = jsonLd(read(f)).find((d) => d["@type"] === "BlogPosting")!;
      expect(existsSync(join("dist", new URL(posting.image).pathname))).toBe(true);
    }
  });
  it("topic pages: BreadcrumbList", () => {
    for (const f of htmlFiles("dist/topics")) expect(types(f), f).toEqual(["BreadcrumbList"]);
  });
});

describe("social images", () => {
  it("are 1200 by 630 PNGs", () => {
    for (const p of ["home", "about", "blog", "topics", "blog/the-last-lecture-review"]) {
      const buf = readFileSync(`dist/og/${p}.png`);
      expect(buf.subarray(1, 4).toString()).toBe("PNG");
      expect([buf.readUInt32BE(16), buf.readUInt32BE(20)]).toEqual([1200, 630]);
    }
  });
});

describe("no leftovers", () => {
  it.each(pages)("%s has no TODO", (f) => expect(read(f)).not.toContain("TODO"));
});
