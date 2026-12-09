// Drafts never reach a build. Copies a draft fixture into the posts collection, builds into a temp
// folder, removes the copy (always, even if the build fails) and checks the draft's slug appears
// nowhere in the output: no page, no social image, no feed or sitemap entry, no topic page.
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

const removeCopy = () => rmSync(COPY, { force: true });
process.once("exit", removeCopy);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

beforeAll(() => {
  if (existsSync(COPY)) throw new Error(`${COPY} already exists; remove it and rerun.`);
  copyFileSync(FIXTURE, COPY);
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
  });
});
