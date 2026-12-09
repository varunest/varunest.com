# Editing the site from the site

Signed in, Varun sees an **Edit this page** button on every post and on About. It opens the page's
text in place (title, summary and the Markdown body of a post; the bio on About). **Save** commits
the file to `master` on GitHub, the site rebuilds, and the change is live in a minute or two.
Nobody else sees the button, and a visitor's browser never downloads the editor.

## One-time setup (Varun does this; it needs his GitHub and Cloudflare accounts)

1. **Create a GitHub App.** GitHub → Settings → Developer settings → GitHub Apps → New GitHub App.
   - Homepage URL: `https://www.varunest.com`
   - Callback URL: `https://www.varunest.com/api/edit/callback`
   - Webhook: untick **Active**.
   - Repository permissions → **Contents: Read and write**. Nothing else.
   - Where can this app be installed: **Only on this account**.
   - Optional: under "Optional features", opt out of **User-to-server token expiration** to stay
     signed in for 30 days. Left on, GitHub ends the sign-in after 8 hours and the editor asks you
     to sign in again (one click).
   - Create it, then **Generate a new client secret**. Keep the Client ID and the secret for step 3.
2. **Install the app on this repository only.** On the app's page → Install App → your account →
   **Only select repositories** → `varunest.com`. The sign-in can then write to this repository and
   no other.
3. **Give Cloudflare the three secrets.** From the repo folder, each command asks for the value:

   ```bash
   npx wrangler secret put GITHUB_CLIENT_ID
   ```

   ```bash
   npx wrangler secret put GITHUB_CLIENT_SECRET
   ```

   ```bash
   npx wrangler secret put SESSION_SECRET
   ```

   `SESSION_SECRET` is any long random string, for example the output of `openssl rand -base64 32`.
   (The same three can be added in the Cloudflare dashboard: the Worker → Settings → Variables and
   Secrets → type "Secret".) They are never written in the repo.
4. **Sign in.** Open `https://www.varunest.com/api/edit/login`. GitHub asks once to authorise the
   app, then you are back on the site with the Edit button on posts and About.

Who may edit, the repository and the branch are plain settings in `wrangler.jsonc`
(`EDITOR_LOGIN`, `EDIT_REPO`, `EDIT_BRANCH`).

## Using it

- **Edit this page** loads the file's latest text from GitHub (not the possibly older text on the
  page). Change the title, summary or text; the text is Markdown, so images, links and clips keep
  their syntax.
- **Save** (or Cmd/Ctrl+S) makes one commit, "content: edit `<file>` from the site". The title and
  summary change on the page at once; the text shows after the rebuild. Refresh in a minute or two.
- **Cancel** puts the page back. Leaving with unsaved changes asks first.
- If the file changed on GitHub while you were editing, the save is refused and your text stays on
  screen: copy it, reload, and edit again.
- If the sign-in has expired, the message has a link that signs you in again in a new tab; come
  back and press Save.
- **Sign out** removes the button from this browser.
- A post that exists only on a branch that is not merged yet cannot be edited: the editor reads and
  writes `master`.
- What it does not edit: a post's date, topic, tags or images, the home page text, topics,
  projects and experience. Those are still changed in the repo.

## How it works

| Piece | Where |
|---|---|
| Endpoints: sign-in, session, read and save | `worker/index.ts`, routed by `run_worker_first: ["/api/*"]` in `wrangler.jsonc`; every other URL is a static file |
| The gate | an inline script in `src/layouts/Base.astro`: only when the `editor` cookie is present and the page has `data-edit-path` does it import the editor |
| The editor | `src/components/edit/editor.ts`, built as its own file (see `astro.config.mjs`) |
| What part of a file is editable | `src/lib/edit-file.ts`: only the `title:` and `summary:` lines and the body change; every other line is kept |
| Which page is which file | `data-edit-path` on the post `<article>` (`src/layouts/Post.astro`) and on the bio (`src/pages/about.astro`); `data-edit="title|summary|body"` marks what the fields replace |

Sign-in is GitHub's web flow. The Worker checks the account is `EDITOR_LOGIN`, then keeps that
account's GitHub token encrypted (AES-GCM, keyed by `SESSION_SECRET`) in an `HttpOnly`, `Secure`,
`SameSite=Strict` cookie scoped to `/api/edit`. A second cookie, `editor=1`, holds no secret and
only tells the page to load the editor. A save is GitHub's "update file" call made with that token,
so GitHub itself decides whether it is allowed.

## Safety rules (keep these true when changing it)

- Only the account in `EDITOR_LOGIN` gets a session; it is checked at sign-in and on every request.
- Only `src/content/posts/<slug>.md(x)` and `src/content/about.md` can be read or written
  (`editablePath`). Never widen this to code, config or workflow files.
- Requests that change anything must come from the site itself (the `Origin` check).
- A post must keep its frontmatter block, so a save cannot break the build in the obvious way. A
  save that does break the build leaves the live site as it was; fix the file on GitHub.
- No secret in the repo, in `vars`, or in the page. The token never reaches page JavaScript.
- Nothing about the editor is in a visitor's page beyond the small gate script and the
  `data-edit-*` attributes; `/api/` is disallowed in `robots.txt`.

## Turning it off

Delete the three secrets (`npx wrangler secret delete <NAME>`), or uninstall the GitHub App. The
endpoints then answer "Editing is not set up" and nobody can sign in. The site is unaffected.

## Tests

- `tests/unit/edit-worker.test.ts`: the endpoints with GitHub stubbed (who gets in, what can be
  read and written, cross-site and malformed requests).
- `tests/unit/edit-file.test.ts`: reading and rewriting a file, including every real post.
- `tests/e2e/edit.spec.ts`: the editor in a browser with the endpoints mocked, and that a visitor
  downloads and sees nothing.
- `tests/e2e/worker.spec.ts` (with `playwright.cf.config.ts`): the real Worker through wrangler.
