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
npm test                                          # unit, build, then the main Playwright suite
npx playwright test -c playwright.cf.config.ts    # redirects, against wrangler dev (port 8787)
npx playwright test -c playwright.giscus.config.ts # comments, against a separate dist-giscus build (port 4323)
```

`npm test` runs `vitest` unit tests, a build, `vitest` build tests (feeds, pages, sitemap, the `_redirects` file, scaffold, JS budget on the home page), and the Playwright suite in `tests/e2e` (including an axe accessibility sweep in light and dark). The redirect and Giscus suites use their own configs and are not part of `npm test`, so run all three before merging.

## Topics

Every post has exactly one topic. Topics are defined once in `src/lib/topics.ts` (id, name, one-line description), in display order: Engineering, Books, Money, Art, Home lab, Life. A topic with no published posts has no page and is not listed. Adding a topic is one entry in `TOPICS`.

## Add a post

Create `src/content/posts/<slug>.md` (or `.mdx`). It lives at `/blog/<slug>`. Put images in `src/assets/posts/` and reference them relatively so Astro optimises them.

```md
---
title: My post title
date: 2026-11-22
summary: One sentence, used for the description, post lists and feeds.
topic: engineering     # engineering | books | money | art | home-lab | life
rating: 5/5            # optional (book reviews)
image: ../../assets/posts/art.jpg   # optional: artwork, shown as a thumbnail in lists
medium: Digital painting, Procreate # optional: the artwork's medium
tags:                  # optional, free-form
- book-review
legacySlug: old-slug   # optional, only for posts that existed under another URL (keeps the feed id)
commentsTerm: old/path # optional, only for posts whose comments thread has another name
draft: false           # optional, default false; true hides it
---

Body in Markdown.
```

- Publishing the first post in an empty topic gives that topic its page.
- `legacySlug` keeps the post's original Atom id; the redirect itself lives in `public/_redirects`.
- Comments are keyed by `commentsTerm`, which defaults to `blog/<slug>`. The five posts that lived under the old rooms keep their old path (for example `library/the-last-lecture-review`) so their threads stay attached. Never change a published post's `commentsTerm` or `legacySlug`.
- `draft: true` keeps the post out of the site, the topic lists, the sitemap and the feeds.
- Do not rename a published slug without adding a redirect.

## Projects

Edit `src/data/projects.json`, in display order: `id`, `name`, `kind` (e.g. "Open source"), `years`, a one-line `description`, `media` (`type` `image` with a file in `src/assets/projects/`, or `video` with a path under `public/`, such as `/projects/spark-button.webm`; always with `alt`, optionally `fit: "contain"`), the primary link (`href`, `linkLabel`), and optionally a GitHub `repo` whose star count is fetched at build time (`starsFallback` is used if GitHub is unreachable) and `featured: true` for a wide card. `src/lib/projects.ts` loads them.

## Deploy

Pushing to `master` triggers Cloudflare Workers Builds: `npm run build`, then `npx wrangler deploy`. `wrangler.jsonc` names the Worker and serves `dist/` as static assets (`auto-trailing-slash`, `404-page`). Other branches get preview URLs. Redirects live in `public/_redirects`, copied into `dist/` at build.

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
| `/<room>/<slug>` and `/<room>/<slug>/` (the 2026 house of rooms) | 301 to `/blog/<slug>` |
| `/library`, `/library/` | 301 to `/topics/books` |
| `/workshop`, `/workshop/` | 301 to `/topics/engineering` |
| `/studio`, `/studio/` | 301 to `/topics/art` |
| `/vault`, `/vault/` | 301 to `/topics/money` |
| `/server-closet`, `/living-room` (and with `/`) | 301 to `/topics` |
| `/blog/<slug>.html` (Jekyll) | 301 to `/blog/<slug>` |
| `/blog/a-biography-that-beautifully-captures-different-facets-of-jrd-tata's-life` (raw and `%27`, with or without `.html`) | 301 to `/blog/jrd-tata-biography-beyond-the-last-blue-mountain` |
| `/blog/a-professor's-reminisce-and-crux-of-his-teachings` (raw and `%27`, with or without `.html`) | 301 to `/blog/the-last-lecture-review` |
| `/blog/` | 301 to `/blog` |
| `/tag/book-review` | 301 to `/topics/books` |
| `/tag/art`, `/tag/procreate` | 301 to `/topics/art` |
| `/tag/investment` | 301 to `/topics/money` |
| `/tag/website`, `/tag/design`, `/tag/jekyll` | 301 to `/topics/engineering` |
| `/tag/<tag>/` with the slash | Same targets |
| `/atom.xml`, `/rss.xml` | Same URLs; Atom entry ids are unchanged, so readers see no duplicates |
| `/resume.pdf` | Same URL |
| `/404`, `/404/` | Not-found page |
| `/google66f372b7d00add35.html` | Kept, so Search Console verification survives |
| `/images/*` | Kept at the same paths (copied unchanged into `public/images/`); posts use optimised copies |
| Old favicons, `manifest.webmanifest`, `browserconfig.xml` | Replaced by new files at the same paths |
| `/client/bundle.js`, `/css/*`, `/images/fancybox/*` | Gone (404) |

## License

Copyright (c) Varun Verma.
