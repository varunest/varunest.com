# varunest.com

Varun Verma's portfolio and blog at https://www.varunest.com. It exists to show who he is, what he has built and what he writes about, and to be a piece of craft in its own right. Static Astro site on Cloudflare Workers; pushing `master` deploys it. The one piece of server code is the owner's editor (`worker/index.ts`): signed in with GitHub, Varun edits a post or the About bio on the page and Save commits it to `master`.

Pages: Home `/` (hero over a Bay Area skyline, the latest post, recent posts as cards), About `/about` (profile and experience), All posts `/blog` ("Writing" in the nav) and `/blog/<slug>`, Topics `/topics` and `/topics/<topic>`.

## Commands

```bash
npm run dev          # dev server, http://localhost:4321 (use the "site" preview config)
npm run build        # astro check + astro build → dist/
npm test             # unit, build, build tests, drafts, main Playwright suite
npx playwright test -c playwright.cf.config.ts      # redirects and the editor's Worker, through wrangler
npx playwright test -c playwright.giscus.config.ts  # comments
npm run test:gpu     # the nav lens, on a machine with a GPU
```

Run the first three test commands before proposing a merge, and `npm run test:gpu` after any change to the lens (see `docs/glass-lens.md`).

CI (`.github/workflows/ci.yml`) runs the same suites, the Worker suite and Lighthouse on every pull request. `.github/workflows/weekly.yml` checks the live site every Monday (pages, feeds, redirects, production Lighthouse, external links) and opens an issue when it fails. Dependabot opens grouped update PRs monthly.

## Standing rules

- **No invented biography.** Nothing about Varun's career, employers or opinions is written from guesswork. Facts come from `src/data/profile.ts`, `src/content/about.md`, or Varun in the conversation. The current role is shown as "Staff Engineer at Uber" and nothing more until he supplies more.
- **Never push or commit to `master` without Varun's say-so.** Work on a branch; he reviews the Cloudflare preview URL before merging. (Commits titled "content: edit … from the site" on `master` are Varun's own, made with the in-page editor.)
- **The editor stays narrow.** It reads and writes only post files and `src/content/about.md`, only for the GitHub account in `EDITOR_LOGIN`, and a visitor never downloads it. Its secrets live in Cloudflare, never in the repo. Read `docs/editing.md` before changing `worker/` or `wrangler.jsonc`.
- **URLs are permanent.** Moving or removing a page needs a single-hop 301 in `public/_redirects` and a test. Never change a post's `commentsTerm` or `legacySlug`: comments and feed readers key on them.
- **Progressive enhancement.** Every page works with JavaScript off and with WebGL2 unavailable. Indexable content is in the static HTML, never rendered by React (React is used only inside the nav lens, which is loaded on demand).
- **Motion respects `prefers-reduced-motion`.** Page changes cross-fade and the theme opens as a circle from the toggle (both are CSS view transitions; the opt-in is inline in `Base.astro`, the styling in `global.css`). Content enters with `.rise`; first-screen content uses `.rise.now` so it does not wait for script.
- **Glass with restraint.** CSS frost (`.glass`, `.btn`, `.chip`) everywhere; the one WebGL lens is the nav highlight, loaded by an inline gate only where it can run smoothly, falling back to frost. How it loads and when it turns off: `docs/glass-lens.md`. Text on glass meets WCAG AA in light and dark.
- **Design tokens only.** Fonts through `--head`/`--body`, colours through the palette in `src/styles/tokens.css`. Changing a typeface touches five files; `.claude/agents/calligraphy-expert.md` lists them.
- **Budgets on home:** eager JS ≤ 20 KB gzip, total first-party JS ≤ 180 KB gzip. Lighthouse mobile: Performance ≥ 90, Accessibility 100, SEO 100.
- One `h1` per page; every image has alt text.
- **Nothing is published below the editorial gate in `docs/style-guide.md` and the brand standard in `docs/brand-assets.md`.** Any article Varun did not type himself goes through `/review-post`; the review report goes in the PR. Every new image (hero, diagram, social card, project thumbnail, artwork) goes through `art-director`, and its checklist goes in the PR.

## Where things live

| What | Where |
|---|---|
| Posts | `src/content/posts/<slug>.md` |
| Topics | `src/lib/topics.ts` |
| Topic order, numbers, thumbnails | `src/lib/sequence.ts`, `src/components/posts/` (`TopicCarousel`, `PostCard`, `PostThumb`, `NumberedRow`, `TopicSeries`) |
| Projects | A post each under the `projects` topic (`src/content/posts/`), and the list on About from `src/data/projects.json` (media in `src/assets/projects/`, clips in `public/projects/`) |
| Home's latest and recent posts | `src/pages/index.astro`, `src/components/home/FeaturedPost.astro`, `src/components/posts/PostCard.astro` |
| Profile and experience | `src/data/profile.ts`, `src/content/about.md` |
| Site name, links | `src/lib/site.ts` |
| Tokens, glass CSS | `src/styles/` |
| Fonts | Headings: Verma Soft, our own cut (`src/assets/fonts/`, source and build in `design/fonts/verma-soft/`). Body: Schibsted Grotesk. `src/styles/tokens.css` (tokens, fallbacks), `src/styles/global.css` (imports), `package.json`, preloads in `src/layouts/Base.astro`, social-image fonts in `src/pages/og/[...slug].png.ts` |
| Home skyline | `src/components/home/Skyline.astro` (flat palette fills, no gradients; day in light, night in dark) |
| WebGL lens | `src/components/liquid-glass/` (vendored), `src/components/glass/`; how it works: `docs/glass-lens.md` |
| SEO | `src/lib/seo.ts`, `src/components/JsonLd.astro`, `src/pages/og/` |
| Redirects | `public/_redirects` |
| CI, Dependabot, Lighthouse thresholds | `.github/`, `.lighthouserc.json` |
| Voice, anti-slop checklist, publish gate | `docs/style-guide.md` |
| Brand assets: standard and checklist | `docs/brand-assets.md`; editable sources in `design/` (`design/templates/`, `design/posts/<slug>/`); rendered files in `src/assets/posts/<slug>/` and `src/assets/projects/` |
| Handoffs, order of work, report format, known test failures | `docs/handoff.md` |
| Open follow-ups | `docs/follow-ups.md` |
| In-page editor | `worker/index.ts` (sign-in and save endpoints under `/api/edit/`), `src/components/edit/editor.ts` (loaded only when signed in; gate in `src/layouts/Base.astro`), `src/lib/edit-file.ts`; setup and safety rules: `docs/editing.md` |

## Agents

Profiles are in `.claude/agents/`. Give each job to the agent that owns the files it touches, and finish with `qa-reviewer`.

| Job | Agent | Owns |
|---|---|---|
| Pages, layouts, routing, redirects, feeds, build and tooling, docs | `site-builder` | `src/pages/` (except `og/`), `src/layouts/`, `src/components/` (except `liquid-glass/`, `glass/`, `JsonLd.astro`), `src/lib/` (except `seo.ts`, `topics.ts`), `src/content.config.ts`, `scripts/`, `worker/`, `public/_redirects`, `astro.config.mjs`, `package.json` (except font packages), `tsconfig.json`, `wrangler.jsonc`, `README.md`, `CLAUDE.md`, `docs/` (except `glass-lens.md` and `brand-assets.md`), `.claude/`, `.github/`, `.lighthouserc.json` |
| Look, colour, glass, the lens, animation, effect performance | `glass-designer` | `src/styles/` (except the font tokens, fallbacks, imports and type scale), `src/components/liquid-glass/`, `src/components/glass/`, `docs/glass-lens.md` |
| Typefaces and the type scale | `calligraphy-expert` | Font tokens and fallbacks in `src/styles/tokens.css`, font imports and type scale in `src/styles/global.css`, font packages in `package.json`; asks `site-builder` for the `Base.astro` preloads and `seo-auditor` for the social-image fonts |
| Posts, projects, topics, profile text | `content-editor` | `src/content/`, `src/data/`, `src/lib/topics.ts`, `src/assets/` (except the rendered files `art-director` writes), `public/projects/`, `public/images/`, `public/resume.pdf`; places every image, writes its alt text and caption |
| Brand assets: post heroes, diagrams, social cards, project thumbnails, artwork; scores the checklist | `art-director` | `design/`, `docs/brand-assets.md`; writes the rendered files of assets it made into `src/assets/posts/<slug>/` and `src/assets/projects/` |
| Metadata, structured data, social images, sitemap, Lighthouse | `seo-auditor` | `src/lib/seo.ts`, `src/components/JsonLd.astro`, `src/pages/og/`, `public/robots.txt`, favicons, manifest and `og.png` in `public/` |
| Reviewing pages for hierarchy and motion; specifying animation and new UI (does not edit) | `ux-designer` | nothing; hands specs to `glass-designer` and `site-builder` |
| Editorial review of every post, the About text and any handed-over article: structure, headline, voice, slop, fact check (does not edit) | `editor-in-chief` | nothing; hands edits to `content-editor` and questions for Varun to the main session |
| Security review of the editor, `wrangler.jsonc`, CI workflows and secret handling (does not edit) | `security-reviewer` | nothing; hands findings to `site-builder` |
| Tests, accessibility, budgets, reviewing any change | `qa-reviewer` | `tests/`, `playwright*.config.ts`, `vitest.config.ts` |

Tests: every agent writes or updates the tests for its own change (even though the files are under `tests/`) and names them in its report; `qa-reviewer` reviews them.

Work handed over from another session or a folder goes through intake in `docs/handoff.md` (`/handoff`). Every agent ends with the report in `docs/handoff.md` and records follow-ups in `docs/follow-ups.md` (agents that edit nothing list them in the report, and the main session adds the rows). A red test not on the known-failures list there blocks.

Read-only reviewers run in parallel. Agents that edit different files can run in parallel, each in its own worktree. Two agents never edit the same file at once. `qa-reviewer` is always last.

Read `docs/workflow.md` before a maintenance job; it has a checklist for each. Shortcuts: `/new-post`, `/review-post`, `/handoff`, `/post-launch`, `/new-topic`, `/add-project`, `/site-check`.
