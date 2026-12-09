import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? htmlFiles(p) : p.endsWith(".html") ? [p] : [];
  });
}
function pngFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? pngFiles(p) : p.endsWith(".png") ? [p] : [];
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
      // Topic pages share the topics image on purpose.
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

function expectBuiltUrl(url: string) {
  expect(url).toMatch(/^https:\/\/www\.varunest\.com(\/|$)/);
  const path = new URL(url).pathname;
  expect(existsSync(path === "/" ? "dist/index.html" : `dist${path}.html`) || existsSync(`dist${path}`), url).toBe(true);
}

describe("structured data", () => {
  it("home: Person and WebSite", () => expect(types("dist/index.html")).toEqual(["Person", "WebSite"]));
  it("about: ProfilePage whose main entity is the Person", () => {
    expect(types("dist/about.html")).toEqual(["ProfilePage"]);
    const [ld] = jsonLd(read("dist/about.html"));
    expect(ld.mainEntity).toMatchObject({ "@type": "Person", jobTitle: "Staff Engineer", worksFor: { name: "Uber" } });
  });
  it("home: Person is a Staff Engineer at Uber", () => {
    const person = jsonLd(read("dist/index.html")).find((d) => d["@type"] === "Person")!;
    expect(person.jobTitle).toBe("Staff Engineer");
    expect(person.worksFor.name).toBe("Uber");
  });
  it("posts: BlogPosting and BreadcrumbList that match the page", () => {
    const files = htmlFiles("dist/blog");
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const html = read(f);
      expect(types(f), f).toEqual(["BlogPosting", "BreadcrumbList"]);
      const lds = jsonLd(html);
      const posting = lds.find((d) => d["@type"] === "BlogPosting")!;
      expect(existsSync(join("dist", new URL(posting.image).pathname))).toBe(true);
      expect(posting.headline, f).toBe(decode(html.match(/<h1[^>]*>([^<]*)<\/h1>/)![1]));
      expect(posting.datePublished.slice(0, 10), f).toBe(html.match(/<time datetime="(\d{4}-\d{2}-\d{2})/)![1]);
      const crumbs = lds.find((d) => d["@type"] === "BreadcrumbList")!.itemListElement;
      for (const c of crumbs) expectBuiltUrl(c.item);
    }
  });
  it("topic pages: BreadcrumbList with built urls", () => {
    const files = htmlFiles("dist/topics");
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      expect(types(f), f).toEqual(["BreadcrumbList"]);
      for (const c of jsonLd(read(f))[0].itemListElement) expectBuiltUrl(c.item);
    }
  });
});

describe("social images", () => {
  it("are 1200 by 630 PNGs", () => {
    const pngs = pngFiles("dist/og");
    expect(pngs.length).toBeGreaterThan(0);
    for (const p of pngs) {
      const buf = readFileSync(p);
      expect(buf.subarray(1, 4).toString()).toBe("PNG");
      expect([buf.readUInt32BE(16), buf.readUInt32BE(20)]).toEqual([1200, 630]);
    }
  });
});

describe("no leftovers", () => {
  it("scans some pages", () => expect(pages.length).toBeGreaterThan(0));
  it.each(pages)("%s has no TODO", (f) => expect(read(f)).not.toContain("TODO"));
});
