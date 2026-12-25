# varunest.com

Source for [www.varunest.com](https://www.varunest.com), Varun Verma's portfolio and blog: Home `/`, About `/about`, all posts at `/blog` (each post at `/blog/<slug>`), and posts grouped by topic at `/topics` and `/topics/<topic>`. It is a static [Astro](https://astro.build) site served by Cloudflare Workers (static assets), with Giscus comments and Cloudflare Web Analytics.

## Requirements

- Node 24 (the `engines` field allows `>=22.23.4`)

## Run it

```bash
npm install
npm run dev        # dev server on http://localhost:4321
npm run build      # astro check + astro build, output in dist/
npm run preview    # serve dist/ locally
npm run cf:dev     # serve dist/ through wrangler dev (port 8787), applies _redirects
```

## Tests

```bash
npm test                                          # unit, build, build tests, drafts, then the main Playwright suite
npx playwright test -c playwright.cf.config.ts    # redirects, against wrangler dev (port 8787)
npx playwright test -c playwright.giscus.config.ts # comments, against a separate dist-giscus build (port 4323)
npm run test:gpu                                  # the nav lens, on a machine with a GPU
```

`npm test` runs `vitest` unit tests, a build, `vitest` build tests (feeds, pages, SEO metadata and structured data, sitemap, the `_redirects` file, drafts, scaffold, JS budget on the home page), `npm run test:drafts` (copies a draft fixture into the posts, builds into a temporary folder, removes the copy, and checks the draft appears nowhere in the output), and the Playwright suite in `tests/e2e` (including an axe accessibility sweep in light and dark). The redirect and Giscus suites use their own configs and are not part of `npm test`, so run all three before merging. The default Playwright run cannot draw the WebGL lens; after changing it, run `npm run test:gpu` on a machine with a GPU (see [docs/glass-lens.md](docs/glass-lens.md)).

### CI and the weekly check

- **Every pull request** (and every push to `master`) runs [`.github/workflows/ci.yml`](.github/workflows/ci.yml): unit tests, build, build tests, drafts, the main Playwright suite and the comments suite; the redirect and Worker suite through wrangler; and Lighthouse (mobile) on home, About, All posts and one post, with thresholds in [`.lighthouserc.json`](.lighthouserc.json). Accessibility and SEO below 100 fail the run. Performance below 90 only warns there, because the local preview server does not compress; production enforces it.
- **Every Monday** [`.github/workflows/weekly.yml`](.github/workflows/weekly.yml) checks the live site: pages, feeds, sitemap and robots answer 200, a legacy URL is one 301, the apex redirects to `www`, unknown paths are 404s, Lighthouse on production (Performance 90, Accessibility and SEO 100), and the external links in posts and projects. A failure opens or comments on one issue, "Weekly site check failed". It can also be run by hand from the Actions tab.
- **Dependabot** ([`.github/dependabot.yml`](.github/dependabot.yml)) opens grouped npm and Actions updates once a month. Major React updates are ignored (the lens is vendored against it).

Known test failures that are environmental, and the report every agent ends with, are in [docs/handoff.md](docs/handoff.md).

## Writing

```bash
npm run new:post -- "My title" --topic books   # creates src/content/posts/<slug>.md as a draft
npm run dev                                    # preview it, with a "Draft" chip, at http://localhost:4321/blog
npm run build                                  # then set draft: false and fill summary first
```

Topics are one line each in `src/lib/topics.ts` (id, name, description); a topic's page appears once a published post uses it. A post need not have a topic (`--topic` is optional). Drafts never reach a build. The steps, every frontmatter field and how to add a topic are in [docs/workflow.md](docs/workflow.md). Before a post is published it meets the editorial gate in [docs/style-guide.md](docs/style-guide.md); an article from anywhere but Varun's own typing goes through `/review-post`. Open follow-ups are in [docs/follow-ups.md](docs/follow-ups.md).

Comments are keyed by `commentsTerm`, which defaults to `blog/<slug>`. Posts that predate the `/blog/` URLs keep their old path in `commentsTerm` so their threads stay attached. Never change a published post's `commentsTerm` or `legacySlug`, and never rename a published slug without adding a redirect.

## Editing from the site

Signed in with GitHub, Varun can edit a post or the About bio on the page itself; Save commits the file to `master`. Setup, use and the safety rules are in [docs/editing.md](docs/editing.md).

## Projects

Edit `src/data/projects.json`, in display order: `id`, `name`, `kind` (e.g. "Open source"), `years`, a one-line `description`, `media` (`type` `image` with a file in `src/assets/projects/`, or `video` with a path under `public/`, such as `/projects/spark-button.webm`; always with `alt`, optionally `fit: "contain"`), the primary link (`href`, `linkLabel`), and optionally a GitHub `repo` whose star count is fetched at build time (`starsFallback` is used if GitHub is unreachable) and `featured` (no longer used). `src/lib/projects.ts` loads them for the list on About. Each project also has a post under the `projects` topic in `src/content/posts/`; home shows posts, not this list.

## Deploy

Pushing to `master` triggers Cloudflare Workers Builds: `npm run build`, then `npx wrangler deploy`. `wrangler.jsonc` names the Worker and serves `dist/` as static assets (`auto-trailing-slash`, `404-page`). Other branches get preview URLs. GitHub Actions only tests; it never deploys. Redirects live in `public/_redirects`, copied into `dist/` at build.

### Comments (Giscus)

Comments are GitHub Discussions in this repo's "Comments" category (Announcement format: only the owner starts threads, anyone signed in to GitHub can reply), shown through the Giscus app. `src/lib/giscus.ts` holds the public `repoId` and `categoryId`; blanking either removes the comments section.

## Manual steps (Cloudflare, GitHub, DNS)

1. **Create the Worker:** Cloudflare dashboard → Workers & Pages → Create → Import a repository → `varunest/varunest.com`. Build command `npm run build`; deploy command `npx wrangler deploy`; root directory `/`; production branch `master`. The committed `wrangler.jsonc` supplies the name and assets directory. Open the preview URL for the branch and check home, a topic, a post, `/atom.xml`, a redirect.
2. **Before touching DNS:** DNS → Records → screenshot or export the current `A`/`AAAA`/`CNAME` records for `varunest.com` and `www` (they point at the old server), for rollback.
3. **Custom domain:** Worker → Settings → Domains & Routes → Add custom domain `www.varunest.com`. Then Rules → Redirect Rules → create: when hostname equals `varunest.com`, dynamic redirect to `concat("https://www.varunest.com", http.request.uri.path)`, status 301, preserve query string. Ensure the apex has a proxied DNS record (orange cloud) so the rule fires.
4. **Analytics:** Analytics & Logs → Web Analytics → add site `www.varunest.com` (automatic setup on a proxied domain).
5. **Comments:** done. Discussions are on, the "Comments" category exists, the Giscus app is installed on this repo and the IDs are in `src/lib/giscus.ts`.
6. **Résumé:** replace `public/resume.pdf` with the current one.
7. **After a week:** if traffic and Search Console look normal, shut down the old server.

## Old links and redirects

Every URL the site has had answers with a single 301 to its current home (`public/_redirects`, tested by `tests/build/redirects-file.test.ts` and `tests/e2e/redirects.spec.ts`).

| Old URL | New behaviour |
|---|---|
| `varunest.com/*` | 301 to `https://www.varunest.com/*` (Cloudflare redirect rule) |
| `/<section>/<slug>` and `/<section>/<slug>/` (the 2026 section URLs: `/library`, `/workshop`, `/studio`, `/vault`, `/server-closet`, `/living-room`) | 301 to `/blog/<slug>` |
| `/library`, `/library/` | 301 to `/topics/books` |
| `/workshop`, `/workshop/`, `/studio`, `/studio/` | 301 to `/topics` |
| `/vault`, `/vault/` | 301 to `/topics/money` |
| `/server-closet`, `/living-room` (and with `/`) | 301 to `/topics` |
| `/blog/<slug>.html` (Jekyll) | 301 to `/blog/<slug>` |
| `/blog/a-biography-that-beautifully-captures-different-facets-of-jrd-tata's-life` (raw and `%27`, with or without `.html`) | 301 to `/blog/jrd-tata-biography-beyond-the-last-blue-mountain` |
| `/blog/a-professor's-reminisce-and-crux-of-his-teachings` (raw and `%27`, with or without `.html`) | 301 to `/blog/the-last-lecture-review` |
| `/blog/` | 301 to `/blog` |
| `/tag/book-review` | 301 to `/topics/books` |
| `/tag/investment` | 301 to `/topics/money` |
| `/tag/website`, `/tag/design`, `/tag/jekyll`, `/tag/art`, `/tag/procreate` | 301 to `/topics` |
| `/blog/reworking-website-and-setting-up-blog-using-jekyll`, `/blog/when-universe-stands-still` (also `.html`, and under `/workshop/` and `/studio/`) | 301 to `/blog` (the posts were removed) |
| `/tag/<tag>/` with the slash | Same targets |
| `/atom.xml`, `/rss.xml` | Same URLs; Atom entry ids are unchanged, so readers see no duplicates |
| `/resume.pdf` | Same URL |
| `/404` | Not-found page |
| `/404/` | 301 to `/404` |
| `/google66f372b7d00add35.html` | Kept, so Search Console verification survives |
| `/images/*` | Kept at the same paths (copied unchanged into `public/images/`); posts use optimised copies |
| Old favicons, `manifest.webmanifest`, `browserconfig.xml` | Replaced by new files at the same paths |
| `/client/bundle.js`, `/css/*`, `/images/fancybox/*` | Gone (404) |

## License

Copyright (c) Varun Verma.
