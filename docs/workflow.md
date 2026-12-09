# Maintaining varunest.com

Checklists for the recurring jobs. Each names the agent that does it (profiles in `.claude/agents/`), the files involved and the checks that must pass. Rules that apply to all of them are in `CLAUDE.md`.

Every job runs on a branch, ends with `qa-reviewer`, and is shown to Varun in the browser before a commit or pull request is proposed. Merging to `master` deploys.

## Publish a post (`/new-post`)

Agent: `content-editor`, then `qa-reviewer`.

1. Get from Varun: title, the text, the topic, a one-sentence summary. Ask for what is missing.
2. Create `src/content/posts/<slug>.md`. The slug is short, lowercase, hyphenated, and permanent.
3. Frontmatter: `title`, `date`, `summary` (50–160 characters), `topic`, optional `tags`, `image`. Leave `commentsTerm` and `legacySlug` out for new posts.
4. Images go in `src/assets/posts/`, referenced relatively, each with alt text.
5. Light edit only: typos, broken Markdown, links. Keep his voice.
6. `npm run test:unit && npm run build && npm run test:build`.
7. Check in the browser: the post page, `/blog`, its topic page, and Latest writing on home, in light and dark.
8. `qa-reviewer` runs `npm test`.

A post in a topic that had no posts creates that topic's page automatically.

## Add a project (`/add-project`)

Agent: `content-editor`, then `qa-reviewer`.

1. Get from Varun: name, link, one-sentence description, year, what kind of thing it is, and one image or a short clip.
2. Image into `src/assets/projects/`; clip (muted `.webm`, under 1 MB) into `public/projects/`. Write alt text.
3. Add the entry to `src/data/projects.json`. Position in the file is position on the page. `featured: true` makes it a wide card; keep it to two.
4. For an open-source repo set `repo` and `starsFallback` so the star count shows.
5. `npm run build && npm run test:build`, then `npx playwright test tests/e2e/home.spec.ts` (update the expected project order in that test).
6. Check home and About in the browser at desktop and phone width.

## Update the profile

Agent: `content-editor`, then `seo-auditor` if the title or employer changed.

1. Only from what Varun provides. Ask rather than infer dates, titles or scope.
2. Experience, skills, education: `src/data/profile.ts`. Bio prose: `src/content/about.md`. Home intro: `src/components/home/Hero.astro` (`site-builder`).
3. If the job title or employer changed, `seo-auditor` updates `personLd()` in `src/lib/seo.ts` and the page descriptions.
4. If Varun supplies a new résumé, replace `public/resume.pdf` and ask whether to link it from About.
5. `npm run test:unit && npm run build && npm run test:build`, update `tests/unit/profile.test.ts` to the new facts, check `/about` in the browser.

## Change the design

Agent: `glass-designer` for look and motion, `site-builder` for structure, then `qa-reviewer`.

1. Agree what changes with Varun first; show a mockup or a before/after for anything he will notice.
2. Fonts and colours change in `src/styles/tokens.css` only.
3. A new WebGL lens is measured before it ships (see `glass-designer`), and has a frost fallback.
4. `npm test`. The axe sweep must pass in both themes; budgets must hold.
5. Check every page type in the browser: light and dark, desktop and 375 px, and once with reduced motion.

## Move or remove a page

Agent: `site-builder`, then `seo-auditor`.

1. Add the 301 to `public/_redirects` (one hop to a page that exists) and a case to `tests/e2e/redirects.spec.ts`.
2. For a post, leave `commentsTerm` as it was so its comments follow it.
3. `npm test` and `npx playwright test -c playwright.cf.config.ts`.

## Monthly health check (`/site-check`)

Agents: `qa-reviewer` and `seo-auditor` in parallel. Report only; fix nothing without asking.

1. `npm outdated` and `npm audit`: list what is behind and anything with a security advisory. Upgrades are a separate job on their own branch.
2. `npm test` and the two extra Playwright configs.
3. Full SEO audit (see `seo-auditor`), including Lighthouse on home, About and one post.
4. External links in posts and projects: list any that no longer resolve.
5. The X timeline on the live home page: does it render posts, or only the follow-button fallback? If it has shown only the fallback for two checks running, recommend removing the section (delete the `<XTimeline />` line in `src/pages/index.astro`).
6. GitHub star counts on project cards match the repos within reason; update `starsFallback` values.
7. Upstream `bilalgursen/liquid-glass`: note fixes worth pulling into the vendored copy.

## Things that have bitten us

Keep tests for these, and check them when reviewing:

- The official X timeline renders blank for visitors not signed in to X. The fallback after 5 seconds is the common case, not the edge case.
- Giscus ties a thread to a term. Posts that predate the `/blog/` URLs carry their old path in `commentsTerm`.
- Old links exist in several shapes (`/blog/<legacy-slug>`, `.html`, `%27` for apostrophes, `/tag/<tag>/`, `/<room>/<slug>`). All must still land.
- `docs/superpowers/` is ignored by git on Varun's machine; design docs and plans there are local only.
