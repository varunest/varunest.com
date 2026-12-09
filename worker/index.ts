// The site's one piece of server code: the endpoints behind the owner's in-page editor.
// Everything that is not under /api/edit/ is the static site, served untouched.
//
//   GET  /api/edit/login?to=/path   start GitHub sign-in
//   GET  /api/edit/callback         finish it; only EDITOR_LOGIN gets a session
//   GET  /api/edit/me               who is signed in (401 if nobody)
//   POST /api/edit/logout
//   GET  /api/edit/file?path=...    read a content file from GitHub
//   PUT  /api/edit/file             save it as a commit on EDIT_BRANCH
//
// The session is the owner's own GitHub token, encrypted in an HttpOnly cookie, so a save is a
// commit GitHub itself authorises. Only post files and the About bio can be read or written.
// Setup (the GitHub App and the secrets) is in docs/editing.md.

export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  /** The only GitHub account that may edit. */
  EDITOR_LOGIN?: string;
  /** "owner/name" of the repository the site is built from. */
  EDIT_REPO?: string;
  /** The branch a save commits to: the one that deploys. */
  EDIT_BRANCH?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  /** Any long random string; encrypts the session cookie. */
  SESSION_SECRET?: string;
}

const PREFIX = "/api/edit/";
const SESSION = "edit_session";
const STATE = "edit_state";
/** Readable by the page (not HttpOnly, holds no secret): tells it to load the editor. */
const MARKER = "editor";
const MONTH = 60 * 60 * 24 * 30;
const MAX_BYTES = 300_000;

/** The files the editor may touch: a post, or the About bio. */
export function editablePath(path: unknown): path is string {
  return typeof path === "string" && (path === "src/content/about.md" || /^src\/content\/posts\/[a-z0-9][a-z0-9-]*\.mdx?$/.test(path));
}

const json = (body: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });

const fail = (status: number, error: string, headers: HeadersInit = {}) => json({ error }, status, headers);

function cookies(request: Request): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (request.headers.get("cookie") ?? "").split(/;\s*/)) {
    const at = part.indexOf("=");
    if (at > 0) out[part.slice(0, at)] = part.slice(at + 1);
  }
  return out;
}

function setCookie(name: string, value: string, opts: { maxAge: number; path: string; httpOnly?: boolean; sameSite: "Lax" | "Strict" }): string {
  return `${name}=${value}; Path=${opts.path}; Max-Age=${opts.maxAge}; Secure; SameSite=${opts.sameSite}${opts.httpOnly === false ? "" : "; HttpOnly"}`;
}

const signedOut = () => [
  setCookie(SESSION, "", { maxAge: 0, path: "/api/edit", sameSite: "Strict" }),
  setCookie(MARKER, "", { maxAge: 0, path: "/", sameSite: "Lax", httpOnly: false }),
];

function withCookies(response: Response, list: string[]): Response {
  const out = new Response(response.body, response);
  for (const c of list) out.headers.append("set-cookie", c);
  return out;
}

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function key(secret: string): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}

interface Session {
  token: string;
  login: string;
  /** Unix seconds after which the session is ignored. */
  expires: number;
}

export async function seal(session: Session, secret: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new TextEncoder().encode(JSON.stringify(session));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(secret), data));
  const out = new Uint8Array(iv.length + sealed.length);
  out.set(iv);
  out.set(sealed, iv.length);
  return b64url(out);
}

export async function unseal(value: string | undefined, secret: string): Promise<Session | null> {
  if (!value) return null;
  try {
    const bytes = unb64url(value);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12) }, await key(secret), bytes.slice(12));
    const session = JSON.parse(new TextDecoder().decode(plain)) as Session;
    return typeof session.token === "string" && typeof session.login === "string" && session.expires > Date.now() / 1000 ? session : null;
  } catch {
    return null; // tampered with, or sealed under another secret
  }
}

const sameLogin = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Base64 of UTF-8 text, as GitHub's contents API wants it, and back. */
function toBase64(text: string): string {
  let binary = "";
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
}
const fromBase64 = (b64: string) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));

function github(path: string, token: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`https://api.github.com${path}`, {
    ...init,
    headers: { accept: "application/vnd.github+json", authorization: `Bearer ${token}`, "user-agent": "site-editor", "x-github-api-version": "2022-11-28", ...init.headers },
  });
}

type Ready = Required<Pick<Env, "EDITOR_LOGIN" | "EDIT_REPO" | "EDIT_BRANCH" | "GITHUB_CLIENT_ID" | "GITHUB_CLIENT_SECRET" | "SESSION_SECRET">>;

function configured(env: Env): Ready | null {
  const { EDITOR_LOGIN, EDIT_REPO, EDIT_BRANCH, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, SESSION_SECRET } = env;
  if (!EDITOR_LOGIN || !EDIT_REPO || !EDIT_BRANCH || !GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET || !SESSION_SECRET) return null;
  return { EDITOR_LOGIN, EDIT_REPO, EDIT_BRANCH, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, SESSION_SECRET };
}

/** Only a path on this site: never an open redirect. */
const safeReturn = (to: string | null) => (to && /^\/(?!\/)[^\\]*$/.test(to) ? to : "/");

async function login(url: URL, env: Ready): Promise<Response> {
  const state = b64url(crypto.getRandomValues(new Uint8Array(18)));
  const to = safeReturn(url.searchParams.get("to"));
  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  authorize.searchParams.set("redirect_uri", `${url.origin}${PREFIX}callback`);
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("allow_signup", "false");
  return new Response(null, {
    status: 302,
    headers: {
      location: authorize.toString(),
      "cache-control": "no-store",
      // Lax, not Strict: it must come back with the redirect from github.com.
      "set-cookie": setCookie(STATE, `${state}.${encodeURIComponent(to)}`, { maxAge: 600, path: "/api/edit", sameSite: "Lax" }),
    },
  });
}

async function callback(request: Request, url: URL, env: Ready): Promise<Response> {
  const clearState = setCookie(STATE, "", { maxAge: 0, path: "/api/edit", sameSite: "Lax" });
  const [state, to = ""] = (cookies(request)[STATE] ?? "").split(".");
  const code = url.searchParams.get("code");
  if (!code || !state || url.searchParams.get("state") !== state) return fail(400, "Sign-in did not complete. Start again from /api/edit/login.", { "set-cookie": clearState });

  const exchange = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json", "user-agent": "site-editor" },
    body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: `${url.origin}${PREFIX}callback` }),
  });
  const token = exchange.ok ? ((await exchange.json()) as { access_token?: string }).access_token : undefined;
  if (!token) return fail(502, "GitHub did not complete the sign-in.", { "set-cookie": clearState });

  const who = await github("/user", token);
  const user = who.ok ? ((await who.json()) as { login?: string }) : {};
  if (!user.login || !sameLogin(user.login, env.EDITOR_LOGIN)) return fail(403, "Only the owner of this site can edit it.", { "set-cookie": clearState });

  const session = await seal({ token, login: user.login, expires: Math.floor(Date.now() / 1000) + MONTH }, env.SESSION_SECRET);
  return withCookies(new Response(null, { status: 302, headers: { location: safeReturn(decodeURIComponent(to)), "cache-control": "no-store" } }), [
    clearState,
    setCookie(SESSION, session, { maxAge: MONTH, path: "/api/edit", sameSite: "Strict" }),
    setCookie(MARKER, "1", { maxAge: MONTH, path: "/", sameSite: "Lax", httpOnly: false }),
  ]);
}

async function readFile(url: URL, session: Session, env: Ready): Promise<Response> {
  const path = url.searchParams.get("path");
  if (!editablePath(path)) return fail(400, "That file cannot be edited from the site.");
  const res = await github(`/repos/${env.EDIT_REPO}/contents/${path}?ref=${encodeURIComponent(env.EDIT_BRANCH)}`, session.token);
  if (res.status === 401) return withCookies(fail(401, "Your sign-in has expired."), signedOut());
  if (res.status === 404) return fail(404, `${path} is not on the ${env.EDIT_BRANCH} branch yet.`);
  if (!res.ok) return fail(502, `GitHub answered ${res.status}.`);
  const file = (await res.json()) as { sha: string; content: string };
  return json({ path, sha: file.sha, text: fromBase64(file.content), branch: env.EDIT_BRANCH });
}

async function writeFile(request: Request, session: Session, env: Ready): Promise<Response> {
  if (!(request.headers.get("content-type") ?? "").startsWith("application/json")) return fail(415, "Send JSON.");
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return fail(413, "That is too large to save from the site.");
  let body: { path?: unknown; sha?: unknown; text?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, "Send JSON.");
  }
  const { path, sha, text } = body;
  if (!editablePath(path)) return fail(400, "That file cannot be edited from the site.");
  if (typeof sha !== "string" || typeof text !== "string" || !text.trim()) return fail(400, "Nothing to save.");
  // A post must keep its frontmatter block, or the next build fails.
  if (path !== "src/content/about.md" && !/^---\r?\n[\s\S]*?\r?\n---(\r?\n|$)/.test(text)) return fail(400, "A post must start with its frontmatter block.");

  const res = await github(`/repos/${env.EDIT_REPO}/contents/${path}`, session.token, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: `content: edit ${path.split("/").pop()} from the site`, content: toBase64(text), sha, branch: env.EDIT_BRANCH }),
  });
  if (res.status === 401) return withCookies(fail(401, "Your sign-in has expired."), signedOut());
  if (res.status === 409 || res.status === 422) return fail(409, "This file changed on GitHub since you opened it. Copy your text, reload and try again.");
  if (res.status === 403 || res.status === 404) return fail(403, "GitHub refused the save: this sign-in cannot write to the repository.");
  if (!res.ok) return fail(502, `GitHub answered ${res.status}.`);
  const saved = (await res.json()) as { content: { sha: string }; commit: { html_url: string } };
  return json({ path, sha: saved.content.sha, commit: saved.commit.html_url, branch: env.EDIT_BRANCH });
}

export async function handleEdit(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const route = url.pathname.slice(PREFIX.length);
  const ready = configured(env);
  if (!ready) return fail(503, "Editing is not set up on this deployment.");

  // A browser sends Origin on every request that can change something; another site's is refused.
  if (request.method !== "GET" && request.headers.get("origin") !== url.origin) return fail(403, "Cross-site request refused.");

  if (route === "login" && request.method === "GET") return login(url, ready);
  if (route === "callback" && request.method === "GET") return callback(request, url, ready);
  if (route === "logout" && request.method === "POST") return withCookies(json({ ok: true }), signedOut());

  const session = await unseal(cookies(request)[SESSION], ready.SESSION_SECRET);
  if (!session || !sameLogin(session.login, ready.EDITOR_LOGIN)) return withCookies(fail(401, "Not signed in."), signedOut());

  if (route === "me" && request.method === "GET") return json({ login: session.login, branch: ready.EDIT_BRANCH });
  if (route === "file" && request.method === "GET") return readFile(url, session, ready);
  if (route === "file" && request.method === "PUT") return writeFile(request, session, ready);
  return fail(404, "No such endpoint.");
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname.startsWith(PREFIX)) return handleEdit(request, env);
    return env.ASSETS.fetch(request);
  },
};
