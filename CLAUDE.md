# varunest.com

Varun Verma's portfolio and blog at https://www.varunest.com. It exists to show who he is, what he has built and what he writes about, and to be a piece of craft in its own right. Static Astro site on Cloudflare Workers; pushing `master` deploys it.

Pages: Home `/` (projects, latest writing, X timeline), About `/about` (profile and experience), Writing `/blog` and `/blog/<slug>`, Topics `/topics` and `/topics/<topic>`.

## Commands

```bash
npm run dev          # dev server, http://localhost:4321 (use the "site" preview config)
npm run build        # astro check + astro build → dist/
npm test             # unit, build, build tests, main Playwright suite
npx playwright test -c playwright.cf.config.ts      # redirects, through wrangler
npx playwright test -c playwright.giscus.config.ts  # comments
```

Run all three test commands before proposing a merge.

## Standing rules

- **No invented biography.** Nothing about Varun's career, employers or opinions is written from guesswork. Facts come from `src/data/profile.ts`, `src/content/about.md`, or Varun in the conversation. The current role is shown as "Staff Engineer at Uber" and nothing more until he supplies more.
- **Never push or commit to `master` without Varun's say-so.** Work on a branch; he reviews the Cloudflare preview URL before merging.
- **URLs are permanent.** Moving or removing a page needs a single-hop 301 in `public/_redirects` and a test. Never change a post's `commentsTerm` or `legacySlug`: comments and feed readers key on them.
- **Progressive enhancement.** Every page works with JavaScript off and with WebGL2 unavailable. Indexable content is in the static HTML, never rendered by React.
- **Motion respects `prefers-reduced-motion`.**
- **Glass with restraint.** CSS frost (`.glass`) by default; WebGL lenses only on small controls, falling back to frost. Text on glass meets WCAG AA in light and dark.
- **Design tokens only.** Fonts through `--head`/`--body`, colours through the palette in `src/styles/tokens.css`.
- **Budgets on home:** eager JS ≤ 20 KB gzip, total first-party JS ≤ 180 KB gzip. Lighthouse mobile: Performance ≥ 90, Accessibility 100, SEO 100.
- One `h1` per page; every image has alt text.

## Where things live

| What | Where |
|---|---|
| Posts | `src/content/posts/<slug>.md` |
| Topics | `src/lib/topics.ts` |
| Projects | `src/data/projects.json` (media in `src/assets/projects/`, clips in `public/projects/`) |
| Profile and experience | `src/data/profile.ts`, `src/content/about.md` |
| Site name, links | `src/lib/site.ts` |
| Tokens, glass CSS | `src/styles/` |
| WebGL lenses | `src/components/liquid-glass/` (vendored), `src/components/glass/` |
| SEO | `src/lib/seo.ts`, `src/components/JsonLd.astro`, `src/pages/og/` |
| Redirects | `public/_redirects` |

## Agents

Profiles are in `.claude/agents/`. Give each job to the agent that owns the files it touches, and finish with `qa-reviewer`.

| Job | Agent |
|---|---|
| Pages, layouts, routing, redirects, feeds | `site-builder` |
| Look, fonts, glass, animation, effect performance | `glass-designer` |
| Posts, projects, topics, profile text | `content-editor` |
| Metadata, structured data, sitemap, Lighthouse | `seo-auditor` |
| Tests, accessibility, budgets, reviewing any change | `qa-reviewer` |

Agents that edit different files can run in parallel, each in its own worktree. Two agents never edit the same file at once.

Read `docs/workflow.md` before a maintenance job; it has a checklist for each. Shortcuts: `/new-post`, `/new-topic`, `/add-project`, `/site-check`.
