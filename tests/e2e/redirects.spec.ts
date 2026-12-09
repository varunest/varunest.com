import { test, expect } from "@playwright/test";
import http from "node:http";

const BASE = "http://localhost:8787";
const BIO = "a-biography-that-beautifully-captures-different-facets-of-jrd-tata";
const PROF = "a-professor";

// Sends the request path exactly as written (no client-side encoding).
function raw(path: string): Promise<{ status: number; location?: string; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request(BASE + path, { method: "GET" }, (res) => {
      let body = "";
      res.on("data", (c) => (body += c));
      res.on("end", () => resolve({ status: res.statusCode ?? 0, location: res.headers.location, body }));
    });
    req.on("error", reject);
    req.end();
  });
}

const JRD = "/blog/jrd-tata-biography-beyond-the-last-blue-mountain";
const LL = "/blog/the-last-lecture-review";
const JEKYLL = "/blog/reworking-website-and-setting-up-blog-using-jekyll";
const BUDGET = "/blog/organizing-budget-and-systematic-investment-planning";
const ART = "/blog/when-universe-stands-still";
const redirects: [string, string][] = [
  // Old Jekyll post URLs
  [`/blog/${BIO}'s-life`, JRD],
  [`/blog/${BIO}%27s-life`, JRD],
  [`/blog/${BIO}'s-life.html`, JRD],
  [`/blog/${BIO}%27s-life.html`, JRD],
  [`/blog/${PROF}'s-reminisce-and-crux-of-his-teachings`, LL],
  [`/blog/${PROF}%27s-reminisce-and-crux-of-his-teachings`, LL],
  [`/blog/${PROF}'s-reminisce-and-crux-of-his-teachings.html`, LL],
  [`/blog/${PROF}%27s-reminisce-and-crux-of-his-teachings.html`, LL],
  [`${JEKYLL}.html`, JEKYLL],
  [`${BUDGET}.html`, BUDGET],
  [`${ART}.html`, ART],
  ["/blog/", "/blog"],
  // Room post URLs, with and without the trailing slash
  ["/library/jrd-tata-biography-beyond-the-last-blue-mountain", JRD],
  ["/library/the-last-lecture-review", LL],
  ["/library/the-last-lecture-review/", LL],
  ["/workshop/reworking-website-and-setting-up-blog-using-jekyll", JEKYLL],
  ["/workshop/reworking-website-and-setting-up-blog-using-jekyll/", JEKYLL],
  ["/vault/organizing-budget-and-systematic-investment-planning", BUDGET],
  ["/studio/when-universe-stands-still", ART],
  ["/studio/when-universe-stands-still/", ART],
  // Rooms
  ["/library", "/topics/books"],
  ["/library/", "/topics/books"],
  ["/workshop", "/topics/engineering"],
  ["/studio", "/topics/art"],
  ["/vault", "/topics/money"],
  ["/vault/", "/topics/money"],
  ["/server-closet", "/topics"],
  ["/living-room", "/topics"],
  // Tags
  ["/tag/book-review/", "/topics/books"],
  ["/tag/book-review", "/topics/books"],
  ["/tag/art/", "/topics/art"],
  ["/tag/art", "/topics/art"],
  ["/tag/procreate/", "/topics/art"],
  ["/tag/investment/", "/topics/money"],
  ["/tag/investment", "/topics/money"],
  ["/tag/website/", "/topics/engineering"],
  ["/tag/design", "/topics/engineering"],
  ["/tag/jekyll/", "/topics/engineering"],
  ["/404/", "/404"],
];

for (const [from, to] of redirects) {
  test(`301 ${from} → ${to} → 200`, async () => {
    const res = await raw(from);
    expect(res.status).toBe(301);
    expect(new URL(res.location!, BASE).pathname).toBe(to);
    // One hop: the target answers 200 itself.
    expect((await raw(to)).status).toBe(200);
  });
}

for (const path of [
  "/",
  "/blog",
  JRD,
  LL,
  JEKYLL,
  BUDGET,
  ART,
  "/topics",
  "/topics/books",
  "/atom.xml",
  "/resume.pdf",
  "/images/varun.jpg",
  "/images/posts/last_lecture.jpeg",
  "/favicon.ico",
  "/og.png",
  "/manifest.webmanifest",
]) {
  test(`200 ${path}`, async ({ request }) => {
    const res = await request.get(BASE + path, { maxRedirects: 0 });
    expect(res.status()).toBe(200);
  });
}

// html_handling auto-trailing-slash answers /x.html with a 307 to /x; a _redirects 200 rewrite
// does not override it. The verification file therefore resolves to 200 only after one hop.
test("google verification file resolves to 200 (one 307 hop)", async ({ request }) => {
  const first = await request.get(BASE + "/google66f372b7d00add35.html", { maxRedirects: 0 });
  expect(first.status()).toBe(307);
  const res = await request.get(BASE + "/google66f372b7d00add35.html");
  expect(res.status()).toBe(200);
  expect(await res.text()).toContain("google-site-verification");
});

test("unknown path gives the 404 page", async ({ request }) => {
  const res = await request.get(BASE + "/nope", { maxRedirects: 0 });
  expect(res.status()).toBe(404);
  expect(await res.text()).toContain("That page isn't here");
});
