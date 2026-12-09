// The Worker in front of the static site, through wrangler (run with playwright.cf.config.ts):
// the editor's endpoints answer, and every other URL is still the static site.
import { expect, test } from "@playwright/test";

test("pages are still served as static files, with the 404 page for anything unknown", async ({ request }) => {
  const home = await request.get("/");
  expect(home.status()).toBe(200);
  expect(await home.text()).toContain("<h1");
  const missing = await request.get("/no-such-page");
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain("<h1");
});

test("the editor's endpoints refuse a visitor", async ({ request }) => {
  const me = await request.get("/api/edit/me");
  expect(me.status()).toBe(401);
  expect(me.headers()["cache-control"]).toBe("no-store");
  expect((await request.get("/api/edit/file?path=src/content/about.md")).status()).toBe(401);
  const put = await request.put("/api/edit/file", { headers: { origin: "http://localhost:8787" }, data: { path: "src/content/about.md", sha: "x", text: "x" } });
  expect(put.status()).toBe(401);
  expect((await request.put("/api/edit/file", { headers: { origin: "https://evil.example" }, data: {} })).status()).toBe(403);
});

test("sign-in starts at GitHub and comes back to this site", async ({ request }) => {
  const res = await request.get("/api/edit/login?to=/about", { maxRedirects: 0 });
  expect(res.status()).toBe(302);
  const to = new URL(res.headers().location);
  expect(to.origin + to.pathname).toBe("https://github.com/login/oauth/authorize");
  expect(to.searchParams.get("redirect_uri")).toBe("http://localhost:8787/api/edit/callback");
  expect(res.headers()["set-cookie"]).toContain("edit_state=");
});
