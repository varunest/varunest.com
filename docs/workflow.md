# Maintaining varunest.com

Checklists for the recurring jobs. Each names the agent that does it (profiles in `.claude/agents/`), the files involved and the checks that must pass. Rules that apply to all of them are in `CLAUDE.md`.

Every job runs on a branch, ends with `qa-reviewer`, and is shown to Varun in the browser before a commit or pull request is proposed. Merging to `master` deploys. CI runs on every pull request and must be green, apart from the known failures in `docs/handoff.md`. Every agent ends with the report in `docs/handoff.md`, and every follow-up goes in `docs/follow-ups.md`.

## Publish a post (`/new-post`)

An article that Varun did not type into this repo himself (a handoff, a file, another session) goes through `/review-post` instead. Every post meets the gate in `docs/style-guide.md`. The review's order, in short: intake, `editor-in-chief` first read, Varun's answers, `content-editor` edits, then `draft: false` on the branch (a draft is left out of every build, so the test builds, the SEO check and the Cloudflare preview would otherwise not contain the post), `art-director` on every image, the parallel read-only review (`seo-auditor`, `ux-designer`, `calligraphy-expert` if type is involved), the second `editor-in-chief` read once their reports are in, fixes, `qa-reviewer`, then a draft PR whose preview URL goes to Varun. When he says publish, the PR is marked ready; it is merged only with his OK, and the merge is what puts the post live.

Agent: `content-editor`, `art-director` for any new image, then `editor-in-chief`, then `qa-reviewer`. You can also do the text yourself; any new image still goes through `art-director` (see `docs/brand-assets.md`).

You need Node and the repo installed (`npm install`). Everything runs from the repo folder.

1. **Create the file.** Pick the topic id, if the post has one; `--topic` is optional (the list is in `src/lib/topics.ts`; today `projects`, `engineering`, `books`, `money`, `art`, `home-lab`, `life`), then run:

   ```bash
   npm run new:post -- "My title" --topic books
   ```

   This writes `src/content/posts/<slug>.md` as a draft and prints its path and final URL. The slug comes from the title (lowercase, hyphens, at most 60 characters) and is permanent. The command refuses if the topic is missing or unknown, or if the file already exists. Add `--publish` to start with `draft: false`; the build then fails until you fill `summary` (step 4).
2. **Write.** Replace the placeholder line with the post, in Markdown. Light edit only: typos, broken Markdown, links; keep his voice. Images go in `src/assets/posts/<slug>/`, referenced relatively (`![Alt text](../../assets/posts/<slug>/name.png)`), each with alt text. Every new image meets `docs/brand-assets.md`: `art-director` makes or checks it from a source in `design/posts/<slug>/` and scores the checklist, which goes in the PR.
3. **Preview the draft.** Run `npm run dev` and open http://localhost:4321/blog. Drafts show up there with a "Draft" chip, on `/blog`, its topic page and on home (Latest or Recent posts), and at `/blog/<slug>`. A production build never includes a draft.
4. **Fill `summary`.** One sentence, 50–160 characters. It becomes the search-engine description and the text in post lists and feeds. The build fails on a published post with an empty summary. `editor-in-chief` reviews the draft and offers alternatives before Varun approves the summary.
5. **Publish.** Change `draft: true` to `draft: false` (or delete the line).
6. **Check.** `npm run test:unit && npm run build && npm run test:build && npm run test:drafts`, then look at the post page, `/blog`, its topic page and home (it becomes the Latest post), in light and dark. `qa-reviewer` runs `npm test`.
7. **Merge.** Work is on a branch. Open a pull request, look at the Cloudflare preview URL it gets, and merge only with Varun's OK. Merging to `master` deploys the site: the post goes live, appears in `/blog`, its topic page, the sitemap, `rss.xml` and `atom.xml`, and gets a comments section.

A post in a topic that had no posts creates that topic's page automatically.

### Frontmatter reference

| Field | Required | Meaning | Example |
|---|---|---|---|
| `title` | yes | Page heading and link text | `The Last Lecture` |
| `date` | yes | Publication date, `YYYY-MM-DD`; sets order and year grouping | `2026-12-09` |
| `summary` | yes, unless `draft: true` | One sentence, 50-160 characters; the search description | `A professor's last talk, and what it taught me about time.` |
| `topic` | no | One topic id from `src/lib/topics.ts`. A post without one is on home, All posts and the feeds, but on no topic page | `books` |
| `tags` | no | Free-form labels shown under the post | `[book-review]` |
| `draft` | no (default `false`) | `true` keeps it out of builds; visible in `npm run dev` | `true` |
| `rating` | no | Book reviews: shown as "Rating 5/5" | `5/5` |
| `image` | no | Artwork posts: thumbnail in lists | `../../assets/posts/art.jpg` |
| `medium` | no | Artwork posts: how it was made | `Digital painting, Procreate` |
| `legacySlug` | no, old posts only | The post's old URL slug, keeps its feed id. Never change | `old-slug` |
| `commentsTerm` | no, old posts only | Names the comments thread. Never change or add to a published post | `library/the-last-lecture-review` |

### How a post page lays itself out

- **Images** each stand on their own line, centred, no wider than the text. Put an image in its own paragraph or at the start of one.
- **Book reviews** (a post with `rating`): make the cover the first thing in the body. It sits to the right of the opening text on a wide screen and centred above it on a phone.
- **Thumbnails:** home, topic carousels and topic pages use the post's `image`, else the first image in its body, else a drawn tile with the post's number. Nothing to set.
- **Numbers:** a topic's posts are numbered by date, oldest is 1, and listed newest first on `/topics`, the topic page and the topic box. Changing a post's `date` renumbers its topic.
- **Topic box:** when a topic has two or more posts, each shows "Topic · Post N of M" under its header, opening to the full list (newest first), Nothing to set: it follows `topic` and `date`.
- **End of a post:** cards for the previous and next post in its topic (older on the left, newer on the right), then "Older post / Newer post" by date across all posts. Older/Newer is always there, even when the same post is also a topic card; the newest and oldest post say so on the empty side. A post with no topic, or alone in its topic, gets only Older/Newer, as cards.
- The `summary` is shown under the title as well as in lists and search results.

## Take in a handoff (`/handoff`)

Work handed over from another Claude session, a pull request or a folder on Varun's Mac.

1. Intake per `docs/handoff.md`: the brief (source, what is asked, files and assets, facts it relies on, open questions), a branch, and the class (article, design, structure, mixed).
2. Articles go to `/review-post`. Other work is planned by owner (table in `CLAUDE.md`); `ux-designer` reviews anything visible before it is built.
3. Owners build. Any new image, including images that came with the handoff, goes through `art-director` to `docs/brand-assets.md`; one that fails the checklist is remade or dropped. Then the relevant reviewers read in parallel: `ux-designer` (every new image against the checklist too), `seo-auditor`, `security-reviewer` (editor, `wrangler.jsonc`, `.github/`, secrets), `editor-in-chief` (any text a visitor reads).
4. Owners fix; anything left goes in `docs/follow-ups.md`. `qa-reviewer` last.
5. PR with **Fixed**, **Needs Varun** and **Follow-ups**, and each agent's report.

## After a post goes live (`/post-launch`)

Agents: `seo-auditor`, then `content-editor`. Report only.

1. The live post, `rss.xml`, `atom.xml` and the sitemap all list it.
2. Its social image answers and is under 300 KB (a JPEG when the post sets `ogImage`); the Open Graph and X tags are present.
3. One or two internal links to and from older posts, suggested for Varun to approve.
4. Share text for LinkedIn and X drafted from the summary only. Varun posts them himself.

## Fix text in a post or the About bio

Varun can do this himself on the live site: sign in at `/api/edit/login`, press **Edit this page**, change the text, Save. It is one commit to `master`. See `docs/editing.md`. Anything else about a post (date, topic, tags, images) is still edited in its file.

## Add a topic (`/new-topic`)

Agent: `content-editor`. Add one only when a post does not fit any existing topic, or Varun asks; fewer, broader topics read better.

1. Agree the id (lowercase, hyphenated, permanent: it is the URL `/topics/<id>`), the display name, and a one-line description.
2. Add one line to the `TOPICS` list in `src/lib/topics.ts`, in the order you want it shown:

   ```ts
   { id: "games", name: "Games", description: "Games I'm making and playing." },
   ```

   Nothing else changes. The type of valid topics, the post scaffold's error message and the schema all read this list.
3. The topic's page, its chip on `/blog`, its block on `/topics` and its sitemap entry appear automatically once a published post uses it. A topic with no published posts has no page and is not listed.
4. `npm run test:unit && npm run build && npm run test:build`.

## Add a project (`/add-project`)

Agent: `art-director` for the image or thumbnail, `content-editor`, then `qa-reviewer`.

1. Get from Varun: name, link, one-sentence description, year, what kind of thing it is, and one image or a short clip.
2. `art-director` makes or checks the image to `docs/brand-assets.md` and renders it into `src/assets/projects/`; its checklist goes in the PR. Clip (muted `.webm`, under 1 MB) into `public/projects/`. Write alt text.
3. Add the entry to `src/data/projects.json`. Position in the file is position in the list on About.
4. For an open-source repo set `repo` and `starsFallback` so the star count shows.
5. Write its post: `src/content/posts/<slug>.md` with `topic: projects`, `image` set to a picture in `src/assets/projects/` (it is the thumbnail on home and in the Projects carousel), and a `date` Varun confirms (the repository's creation date for open source). A clip goes in the body as a `<video controls muted loop playsinline preload="none" poster="…">` with `.webm` and `.mp4` sources. Only facts from Varun, `projects.json`, `profile.ts` or the repository.
6. `npm run build && npm run test:build` (add the post to the expected lists in `tests/build/sitemap.test.ts` and `tests/build/feeds.test.ts`), then `npx playwright test tests/e2e/home.spec.ts` (update the expected posts).
7. Check the post, home and About in the browser at desktop and phone width.

## Update the profile

Agent: `content-editor`, then `seo-auditor` if the title or employer changed.

1. Only from what Varun provides. Ask rather than infer dates, titles or scope.
2. Experience, skills, education: `src/data/profile.ts`. Bio prose: `src/content/about.md`. Home intro: `src/components/home/Hero.astro` (`site-builder`).
3. If the job title or employer changed, `seo-auditor` updates `personLd()` in `src/lib/seo.ts` and the page descriptions.
4. If Varun supplies a new résumé, replace `public/resume.pdf` and ask whether to link it from About.
5. `npm run test:unit && npm run build && npm run test:build`, update `tests/unit/profile.test.ts` to the new facts, check `/about` in the browser.

## Change the design

Agent: `glass-designer` for look and motion, `calligraphy-expert` for type, `site-builder` for structure, then `qa-reviewer`.

1. Agree what changes with Varun first; show a mockup or a before/after for anything he will notice. A change to the palette or type also changes the rules for brand assets: update `docs/brand-assets.md` (`art-director`) and re-render the templates in `design/templates/`.
2. Colours change in the palette in `src/styles/tokens.css` only. Changing a typeface touches five places, all of which must change together:
   - `src/styles/tokens.css`: `--head` / `--body`, the `@font-face` for Verma Soft and the metric-matched fallback `@font-face` rules;
   - `src/styles/global.css`: the Fontsource `@import`s;
   - `package.json`: the font packages;
   - `src/layouts/Base.astro`: the font preload links;
   - `src/pages/og/[...slug].png.ts`: the font files read for social images.

   Body text is 18px in posts. Headings are Verma Soft, the site's own cut of Schibsted Grotesk (`src/assets/fonts/`; source, build and licence in `design/fonts/verma-soft/`); everything else is Schibsted Grotesk. Font weight: about 90 KB of font files on every page: Verma Soft 29 KB, Schibsted Grotesk roman 46 KB, and its 14 KB symbol file for the → in links; a page with italic text adds 49 KB, one with ₹ in the body adds 20 KB.
3. A new WebGL lens is measured before it ships (see `glass-designer`), and has a frost fallback. After changing the nav lens or anything in `src/components/glass/` or `src/components/liquid-glass/`, run `npm run test:gpu` on a machine with a GPU; the default run cannot draw the lens. See `docs/glass-lens.md`.
4. `npm test`. The axe sweep must pass in both themes; budgets must hold.
5. Check every page type in the browser: light and dark, desktop and 375 px, and once with reduced motion.

## Move or remove a page

Agent: `site-builder`, then `seo-auditor`.

1. Add the 301 to `public/_redirects` (one hop to a page that exists) and a case to `tests/e2e/redirects.spec.ts`.
2. For a post, leave `commentsTerm` as it was so its comments follow it.
3. `npm test` and `npx playwright test -c playwright.cf.config.ts`.

## Monthly health check (`/site-check`)

Agents: `qa-reviewer` and `seo-auditor` in parallel. Report only; fix nothing without asking.

The smoke test of the live site, the external link check and production Lighthouse now run every week in GitHub Actions (`.github/workflows/weekly.yml`); a failure opens the issue "Weekly site check failed". The monthly check reads the last four weekly runs and that issue, and goes through the open rows in `docs/follow-ups.md`. If there was no weekly run in the last 14 days, flag it: GitHub disables a scheduled workflow after 60 days without activity in the repo, and re-enabling it (Actions tab, Weekly site check, Enable workflow) is Varun's call.

1. `npm outdated` and `npm audit`: list what is behind and anything with a security advisory. Upgrades are a separate job on their own branch.
2. `npm test` and the two extra Playwright configs.
3. Full SEO audit (see `seo-auditor`). Lighthouse and external links: read the weekly results rather than running them again, unless they failed.
4. Open Dependabot pull requests: list them; font updates go to `calligraphy-expert`.
5. GitHub star counts on project cards match the repos within reason; update `starsFallback` values.
6. Upstream `bilalgursen/liquid-glass`: note fixes worth pulling into the vendored copy.

## Things that have bitten us

Keep tests for these, and check them when reviewing:

- X's embedded timeline was removed in December 2026: X rate-limits it (HTTP 429) and shows it blank to visitors not signed in. Do not bring it back without checking it renders signed-out from a fresh network.
- Giscus ties a thread to a term. Posts that predate the `/blog/` URLs carry their old path in `commentsTerm`.
- Old links exist in several shapes (`/blog/<legacy-slug>`, `.html`, `%27` for apostrophes, `/tag/<tag>/`, `/<section>/<slug>` from the 2026 site). All must still land.
- `docs/superpowers/` is ignored by git on Varun's machine; design docs and plans there are local only.
