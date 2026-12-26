# Follow-ups

Every "Not changed", "Suggested" or follow-up item from a review lands here with an owner. Add a row when the review is written, not later (the main session adds rows for reviewers that edit nothing). Close a row by setting Status to "done" and linking the PR that fixed it. Rows that need Varun stay open until he answers.

Status is one of: open, in progress, needs Varun, done (PR link), won't fix (reason).

| Date | Source | Item | Owner | Status |
|---|---|---|---|---|
| 2026-12-25 | PR #42 (pokerfriends review) | Post hero image causes about 0.09 CLS on load: `.body img { width: auto }` drops the width/height ratio. | site-builder, glass-designer | open |
| 2026-12-25 | PR #42 | Body measure is about 97 characters per line on desktop (`68ch` of Geist); about 34em would read better. Site-wide. | calligraphy-expert, glass-designer | done (font and polish PR: the text column is 720px, 40em of 18px, about 80 characters) |
| 2026-12-25 | PR #42 | End of the pokerfriends post shows Paperplane twice (topic card and Older post). Decide whether that is right, then build it. | ux-designer, then site-builder | open |
| 2026-12-25 | PR #42 | `og:image:width`, `og:image:height`, `og:image:alt` and `article:published_time` are missing site-wide. | seo-auditor | open |
| 2026-12-25 | Workflow review | GitHub star counts are fetched without a token at build (`src/lib/github.ts`). The unauthenticated limit is 60 requests an hour, and on a miss the card silently shows `starsFallback`. | site-builder | open |
| 2026-12-25 | Workflow review | The briefs in `.claude/agents/ux-designer.md` and `.claude/agents/calligraphy-expert.md` say Varun is "aiming at agents, robotics and games companies". No source file says this. Varun to confirm or remove; do not remove without his answer. | site-builder | done (PR #44: Varun said remove it; he posts about whatever he is working on, in any domain) |
| 2026-12-25 | Workflow review | Cloudflare Workers Builds preview builds for Dependabot branches: confirm they see no secrets. Severity: low. | Varun, then security-reviewer | needs Varun |
| 2026-12-25 | Workflow review | `npm audit`: 9 existing advisories (5 high) via wrangler/miniflare (`ws`) and astro/svgo (`domutils`). Upgrade on its own branch. | site-builder | open |
| 2026-12-26 | Brand assets standard | Render script `scripts/render-assets`: renders `design/` sources to PNG (one render per asset) with Playwright, using the token values from `src/styles/tokens.css`. | site-builder, with art-director | open |
| 2026-12-26 | Brand assets standard | Test that every post image added after 2026-12-26 has a source in `design/` and is within the size limits in `docs/brand-assets.md`. | qa-reviewer | open |
| 2026-12-26 | Brand assets standard | Social image template in `src/pages/og/`: balanced titles of at most 3 lines; kicker and URL on one baseline. A post with a map or photo hero may use its own card instead (title left, picture right). | seo-auditor | open |
| 2026-12-26 | Brand assets standard | Dark-theme renders for post diagrams. Posts show one image in both themes today; needs a `<picture>` with `prefers-color-scheme` or a swap that follows the site theme toggle. | site-builder, with art-director | won't fix (no separate dark versions: Markdown images can't switch by theme and pale panels hold up on the dark page; PR #47) |
| 2026-12-26 | Brand assets standard | Home lab post images redone to `docs/brand-assets.md`. | art-director | done (https://github.com/varunest/varunest.com/pull/48) |
| 2026-12-26 | Brand assets standard | Contrast: `--line` is 1.4:1 (light) and 1.3:1 (dark) on `--card`, and light `--pop` is 2.8:1, all under the 3:1 that check 3 asks of strokes. Decide whether container strokes are exempt or need a darker stroke token. | ux-designer, glass-designer | done (https://github.com/varunest/varunest.com/pull/47) |
| 2026-12-26 | Brand assets standard | Label size: at 375 px a post image is 327 px wide, so 60 px labels on a 2400 px canvas show at about 8.2 px (secondary about 6.8 px), under check 7's 8.5 px. Settle the label sizes (about 2.6% of canvas width for 8.5 px) or the check. | ux-designer, art-director | done (https://github.com/varunest/varunest.com/pull/47) |
| 2026-12-26 | Type change (Verma Soft) | Every page downloads a 14 KB Schibsted subset for the → in links. A two-glyph subset is about 1 KB; decide whether to ship our own. Severity: low. | calligraphy-expert | open |
| 2026-12-26 | Touch-ups | The SparkButton picture (`src/assets/projects/spark-button.webp`, 386x286) opens on half a line of text and is upscaled on cards. Replace it with a sharper capture of the button, then drop its entry from `KEEP_BOTTOM` in `src/components/posts/PostThumb.astro`. | art-director, then site-builder | open |
| 2026-12-26 | Touch-ups | The About structured data links to the uncropped portrait, where the shirt ends along a circle; the pages crop it with CSS. Point `profilePageLd` at a cropped version. Severity: low. | seo-auditor | open |
