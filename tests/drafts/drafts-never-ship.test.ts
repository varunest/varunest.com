// Two fixture posts, one build. Copies them into the posts collection, builds into a temp folder and
// removes the copies (always, even if the build fails).
// 1. Drafts never reach a build: the draft's slug appears nowhere in the output: no page, no social
//    image, no feed or sitemap entry, no topic page.
// 2. A published post without a topic is a full post: its own page, on home and All posts, in the
//    feeds and sitemap, with neighbours by date, and under no topic.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const SLUG = "draft-fixture-never-ships";
const FIXTURE = join("tests/fixtures", `${SLUG}.md`);
const COPY = join("src/content/posts", `${SLUG}.md`);
const VITEST_ENV = /^(NODE_ENV|MODE|DEV|PROD|SSR|BASE_URL|TEST|VITEST.*)$/;
const out = mkdtempSync(join(tmpdir(), "varunest-drafts-"));

const LOOSE = "no-topic-fixture";
const LOOSE_FIXTURE = join("tests/fixtures", `${LOOSE}.md`);
const LOOSE_COPY = join("src/content/posts", `${LOOSE}.md`);

const removeCopy = () => { rmSync(COPY, { force: true }); rmSync(LOOSE_COPY, { force: true }); };
process.once("exit", removeCopy);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

beforeAll(() => {
  for (const f of [COPY, LOOSE_COPY]) if (existsSync(f)) throw new Error(`${f} already exists; remove it and rerun.`);
  copyFileSync(FIXTURE, COPY);
  copyFileSync(LOOSE_FIXTURE, LOOSE_COPY);
  try {
    // Vitest exports its own import.meta.env (NODE_ENV=test, MODE, DEV=1, ...) into process.env; the
    // child build would inherit them and run as a dev build, which shows drafts. Build as `npm run build` does.
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !VITEST_ENV.test(k)));
    execFileSync("npx", ["astro", "build"], { env: { ...env, ASTRO_OUT_DIR: out }, stdio: "pipe" });
  } finally {
    removeCopy();
  }
}, 300_000);

afterAll(() => {
  removeCopy();
  rmSync(out, { recursive: true, force: true });
});

describe("a draft post", () => {
  it("is valid content that the build accepted, and the build is complete", () => {
    expect(readFileSync(FIXTURE, "utf8")).toMatch(/^draft: true$/m);
    expect(existsSync(join(out, "index.html"))).toBe(true);
    expect(existsSync(join(out, "blog/the-last-lecture-review.html"))).toBe(true);
  });

  it("has no file of its own (page or social image)", () => {
    expect(files(out).filter((f) => f.includes(SLUG))).toEqual([]);
  });

  it("is mentioned in no page, feed or sitemap", () => {
    const text = files(out).filter((f) => /\.(html|xml|json|txt|js)$/.test(f));
    expect(text.some((f) => f.endsWith("atom.xml"))).toBe(true);
    expect(text.some((f) => f.endsWith("rss.xml"))).toBe(true);
    expect(text.some((f) => /sitemap.*\.xml$/.test(f))).toBe(true);
    for (const f of text) {
      const body = readFileSync(f, "utf8");
      expect(body.includes(SLUG), f).toBe(false);
      expect(body.includes("Draft fixture that never ships"), f).toBe(false);
    }
  });

  it("does not create a page for its otherwise empty topic", () => {
    expect(existsSync(join(out, "topics/engineering.html"))).toBe(false);
  });

  it("leaves the posts folder as it was", () => {
    expect(existsSync(COPY)).toBe(false);
    expect(existsSync(LOOSE_COPY)).toBe(false);
  });
});

describe("a published post without a topic", () => {
  const html = (path: string) => readFileSync(join(out, path), "utf8");
  const TITLE = "Zebra fixture without a topic";

  it("has its own page, with no topic label and no topic box", () => {
    const page = html(`blog/${LOOSE}.html`);
    expect(page).toContain(TITLE);
    expect(page).not.toMatch(/class="kicker[^"]*"/);
    expect(page).not.toMatch(/<nav[^>]*data-series/);
    expect(page).not.toMatch(/aria-label="More in /);
  });

  it("links to the posts either side of it by date", () => {
    const nav = html(`blog/${LOOSE}.html`).match(/<nav[^>]*aria-label="Posts by date"[\s\S]*?<\/nav>/)?.[0] ?? "";
    // Dated between TheGlowingLoader (2018) and Videoder (2020).
    expect(nav).toMatch(/href="\/blog\/the-glowing-loader"[^>]*rel="prev"|rel="prev"[^>]*href="\/blog\/the-glowing-loader"/);
    expect(nav).toMatch(/href="\/blog\/videoder"[^>]*rel="next"|rel="next"[^>]*href="\/blog\/videoder"/);
  });

  it("is on home and All posts, in the feeds and the sitemap", () => {
    expect(html("index.html")).toContain(`/blog/${LOOSE}`);
    expect(html("blog.html")).toContain(`/blog/${LOOSE}`);
    expect(html("atom.xml")).toContain(`/blog/${LOOSE}`);
    expect(html("rss.xml")).toContain(`/blog/${LOOSE}`);
    expect(files(out).filter((f) => /sitemap.*\.xml$/.test(f)).some((f) => readFileSync(f, "utf8").includes(`/blog/${LOOSE}`))).toBe(true);
  });

  it("is under no topic", () => {
    for (const f of files(join(out, "topics")).concat(join(out, "topics.html"))) expect(readFileSync(f, "utf8").includes(LOOSE), f).toBe(false);
  });
});
