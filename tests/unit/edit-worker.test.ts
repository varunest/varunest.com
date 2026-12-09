// The editor's endpoints, called directly with GitHub stubbed: who gets in, what can be read and
// written, and what a visitor or another site gets instead.
import { afterEach, describe, expect, it, vi } from "vitest";
import worker, { editablePath, seal, unseal, type Env } from "../../worker/index";

const ORIGIN = "https://www.varunest.com";
const env: Env = {
  ASSETS: { fetch: async () => new Response("static", { status: 200 }) },
  EDITOR_LOGIN: "varunest",
  EDIT_REPO: "varunest/varunest.com",
  EDIT_BRANCH: "master",
  GITHUB_CLIENT_ID: "client-id",
  GITHUB_CLIENT_SECRET: "client-secret",
  SESSION_SECRET: "a long random secret for tests",
};
const POST = "src/content/posts/paperplane.md";
const TEXT = "---\ntitle: \"Paperplane\"\n---\n\nHello — ₹ and “quotes”.\n";
const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");

const call = (path: string, init: RequestInit & { cookie?: string } = {}) => {
  const headers = new Headers(init.headers);
  if (init.cookie) headers.set("cookie", init.cookie);
  return worker.fetch(new Request(ORIGIN + path, { ...init, headers }), env);
};
const sessionCookie = async (login = "varunest", expires = Date.now() / 1000 + 3600) =>
  `edit_session=${await seal({ token: "gh-token", login, expires }, env.SESSION_SECRET!)}`;
const setCookies = (r: Response) => r.headers.getSetCookie();

/** Stubs fetch with one handler per GitHub URL prefix; records what was sent. */
function stubGitHub(routes: Record<string, (req: { url: string; init: RequestInit }) => Response>) {
  const calls: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal("fetch", async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = String(input);
    calls.push({ url, init });
    const hit = Object.keys(routes).find((k) => url.startsWith(k));
    if (!hit) throw new Error(`Unexpected request to ${url}`);
    return routes[hit]({ url, init });
  });
  return calls;
}
afterEach(() => vi.unstubAllGlobals());

describe("routing", () => {
  it("serves everything outside /api/edit/ as a static file", async () => {
    for (const path of ["/", "/blog/paperplane", "/api", "/api/editor"]) expect(await (await call(path)).text()).toBe("static");
  });
  it("says so when the secrets are not set, instead of failing", async () => {
    const res = await worker.fetch(new Request(ORIGIN + "/api/edit/me"), { ...env, SESSION_SECRET: undefined });
    expect(res.status).toBe(503);
  });
  it("never lets a response be cached", async () => {
    expect((await call("/api/edit/me")).headers.get("cache-control")).toBe("no-store");
  });
});

describe("editable paths", () => {
  it("allows posts and the About bio only", () => {
    expect(editablePath("src/content/posts/paperplane.md")).toBe(true);
    expect(editablePath("src/content/posts/a-post-2.mdx")).toBe(true);
    expect(editablePath("src/content/about.md")).toBe(true);
    for (const bad of [
      "wrangler.jsonc", "worker/index.ts", "src/lib/topics.ts", "src/content/posts/../../../wrangler.jsonc", "src/content/posts/a/b.md",
      "src/content/posts/.md", "src/content/posts/a.md/../x", "/src/content/about.md", "src/content/posts/A.md", ".github/workflows/x.yml", "", null, 7,
    ]) expect(editablePath(bad), String(bad)).toBe(false);
  });
});

describe("sign-in", () => {
  it("sends the browser to GitHub with a one-time state kept in a cookie", async () => {
    const res = await call("/api/edit/login?to=/blog/paperplane");
    expect(res.status).toBe(302);
    const to = new URL(res.headers.get("location")!);
    expect(to.origin + to.pathname).toBe("https://github.com/login/oauth/authorize");
    expect(to.searchParams.get("client_id")).toBe("client-id");
    expect(to.searchParams.get("redirect_uri")).toBe(`${ORIGIN}/api/edit/callback`);
    const [cookie] = setCookies(res);
    expect(cookie).toContain(`edit_state=${to.searchParams.get("state")}.`);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Secure/);
  });

  async function finish(login: string, to = "/blog/paperplane") {
    const start = await call(`/api/edit/login?to=${encodeURIComponent(to)}`);
    const state = new URL(start.headers.get("location")!).searchParams.get("state")!;
    const calls = stubGitHub({
      "https://github.com/login/oauth/access_token": () => Response.json({ access_token: "gh-token" }),
      "https://api.github.com/user": () => Response.json({ login }),
    });
    const res = await call(`/api/edit/callback?code=abc&state=${state}`, { cookie: setCookies(start)[0].split(";")[0] });
    return { res, calls };
  }

  it("gives the owner a session and returns to the page they came from", async () => {
    const { res, calls } = await finish("Varunest");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/blog/paperplane");
    expect(JSON.parse(String(calls[0].init.body))).toMatchObject({ client_id: "client-id", client_secret: "client-secret", code: "abc" });
    const set = setCookies(res);
    const session = set.find((c) => c.startsWith("edit_session="))!;
    expect(session).toMatch(/HttpOnly/);
    expect(session).toMatch(/SameSite=Strict/);
    expect(session).not.toContain("gh-token"); // encrypted, not readable
    expect(set.find((c) => c.startsWith("editor=1"))).not.toMatch(/HttpOnly/); // the page reads this one
    expect(await unseal(session.split(";")[0].split("=")[1], env.SESSION_SECRET!)).toMatchObject({ token: "gh-token", login: "Varunest" });
  });

  it("refuses anyone else, with no session", async () => {
    const { res } = await finish("someone-else");
    expect(res.status).toBe(403);
    expect(setCookies(res).some((c) => c.startsWith("edit_session=") || c.startsWith("editor=1"))).toBe(false);
  });

  it("refuses a callback whose state does not match the cookie", async () => {
    const start = await call("/api/edit/login");
    const calls = stubGitHub({});
    const res = await call("/api/edit/callback?code=abc&state=forged", { cookie: setCookies(start)[0].split(";")[0] });
    expect(res.status).toBe(400);
    expect(calls).toEqual([]);
    expect((await call("/api/edit/callback?code=abc&state=x")).status).toBe(400);
  });

  it("only ever returns to a path on this site", async () => {
    for (const to of ["https://evil.example/", "//evil.example", "/\\evil.example"]) {
      const { res } = await finish("varunest", to);
      expect(res.headers.get("location")).toBe("/");
    }
  });
});

describe("the session", () => {
  it("answers who is signed in", async () => {
    const res = await call("/api/edit/me", { cookie: await sessionCookie() });
    expect(await res.json()).toEqual({ login: "varunest", branch: "master" });
  });
  it("is refused when missing, forged, expired, sealed with another secret or for another account", async () => {
    const other = `edit_session=${await seal({ token: "t", login: "varunest", expires: Date.now() / 1000 + 60 }, "another secret")}`;
    for (const cookie of [undefined, "edit_session=garbage", await sessionCookie("varunest", Date.now() / 1000 - 1), other, await sessionCookie("someone-else")]) {
      const res = await call("/api/edit/me", { cookie });
      expect(res.status, String(cookie)).toBe(401);
      expect(setCookies(res).some((c) => c.startsWith("editor=;"))).toBe(true); // the page stops showing the editor
    }
  });
  it("signs out by clearing both cookies", async () => {
    const res = await call("/api/edit/logout", { method: "POST", headers: { origin: ORIGIN }, cookie: await sessionCookie() });
    expect(res.status).toBe(200);
    expect(setCookies(res).map((c) => c.split(";")[0])).toEqual(["edit_session=", "editor="]);
  });
});

describe("reading a file", () => {
  it("returns the text and its sha from the deploy branch", async () => {
    const calls = stubGitHub({ "https://api.github.com/repos/": () => Response.json({ sha: "abc123", content: b64(TEXT).replace(/(.{20})/g, "$1\n") }) });
    const res = await call(`/api/edit/file?path=${POST}`, { cookie: await sessionCookie() });
    expect(await res.json()).toEqual({ path: POST, sha: "abc123", text: TEXT, branch: "master" });
    expect(calls[0].url).toBe(`https://api.github.com/repos/varunest/varunest.com/contents/${POST}?ref=master`);
    expect(new Headers(calls[0].init.headers).get("authorization")).toBe("Bearer gh-token");
  });
  it("needs a session and an editable path", async () => {
    const calls = stubGitHub({});
    expect((await call(`/api/edit/file?path=${POST}`)).status).toBe(401);
    expect((await call("/api/edit/file?path=wrangler.jsonc", { cookie: await sessionCookie() })).status).toBe(400);
    expect(calls).toEqual([]);
  });
  it("ends the session when GitHub no longer accepts the token", async () => {
    stubGitHub({ "https://api.github.com/repos/": () => new Response("{}", { status: 401 }) });
    const res = await call(`/api/edit/file?path=${POST}`, { cookie: await sessionCookie() });
    expect(res.status).toBe(401);
    expect(setCookies(res).some((c) => c.startsWith("edit_session=;"))).toBe(true);
  });
});

describe("saving a file", () => {
  const put = async (body: unknown, extra: { cookie?: string; origin?: string | null; type?: string } = {}) => {
    const headers: Record<string, string> = { "content-type": extra.type ?? "application/json" };
    if (extra.origin !== null) headers.origin = extra.origin ?? ORIGIN;
    return call("/api/edit/file", { method: "PUT", headers, body: typeof body === "string" ? body : JSON.stringify(body), cookie: "cookie" in extra ? extra.cookie : await sessionCookie() });
  };

  it("commits the new text to the deploy branch with the sha it was opened at", async () => {
    const calls = stubGitHub({ "https://api.github.com/repos/": () => Response.json({ content: { sha: "new456" }, commit: { html_url: "https://github.com/varunest/varunest.com/commit/1" } }) });
    const res = await put({ path: POST, sha: "abc123", text: TEXT });
    expect(await res.json()).toEqual({ path: POST, sha: "new456", commit: "https://github.com/varunest/varunest.com/commit/1", branch: "master" });
    expect(calls[0].url).toBe(`https://api.github.com/repos/varunest/varunest.com/contents/${POST}`);
    expect(calls[0].init.method).toBe("PUT");
    const sent = JSON.parse(String(calls[0].init.body));
    expect(sent).toMatchObject({ sha: "abc123", branch: "master", message: "content: edit paperplane.md from the site" });
    expect(Buffer.from(sent.content, "base64").toString("utf8")).toBe(TEXT);
  });

  it("refuses without a session, from another site, or for a file outside the content", async () => {
    const calls = stubGitHub({});
    expect((await put({ path: POST, sha: "a", text: TEXT }, { cookie: undefined })).status).toBe(401);
    expect((await put({ path: POST, sha: "a", text: TEXT }, { origin: "https://evil.example" })).status).toBe(403);
    expect((await put({ path: POST, sha: "a", text: TEXT }, { origin: null })).status).toBe(403);
    expect((await put({ path: "worker/index.ts", sha: "a", text: TEXT })).status).toBe(400);
    expect((await put({ path: "src/content/posts/../about.md", sha: "a", text: TEXT })).status).toBe(400);
    expect(calls).toEqual([]);
  });

  it("refuses text that would break the build or is not what it expects", async () => {
    const calls = stubGitHub({});
    expect((await put({ path: POST, sha: "a", text: "no frontmatter here" })).status).toBe(400);
    expect((await put({ path: POST, sha: "a", text: "   " })).status).toBe(400);
    expect((await put({ path: POST, text: TEXT })).status).toBe(400);
    expect((await put("not json")).status).toBe(400);
    expect((await put({ path: POST, sha: "a", text: TEXT }, { type: "text/plain" })).status).toBe(415);
    expect((await put({ path: POST, sha: "a", text: "---\nt: 1\n---\n" + "x".repeat(300_001) })).status).toBe(413);
    expect(calls).toEqual([]);
  });

  it("lets the About bio be saved without frontmatter", async () => {
    stubGitHub({ "https://api.github.com/repos/": () => Response.json({ content: { sha: "s" }, commit: { html_url: "u" } }) });
    expect((await put({ path: "src/content/about.md", sha: "a", text: "I'm Varun." })).status).toBe(200);
  });

  it("reports a conflict when the file changed on GitHub, and a refusal when the token cannot write", async () => {
    stubGitHub({ "https://api.github.com/repos/": () => new Response("{}", { status: 409 }) });
    expect((await put({ path: POST, sha: "stale", text: TEXT })).status).toBe(409);
    stubGitHub({ "https://api.github.com/repos/": () => new Response("{}", { status: 403 }) });
    expect((await put({ path: POST, sha: "a", text: TEXT })).status).toBe(403);
  });
});
