# Follow-ups

Every "Not changed", "Suggested" or follow-up item from a review lands here with an owner. Add a row when the review is written, not later (the main session adds rows for reviewers that edit nothing). Close a row by setting Status to "done" and linking the PR that fixed it. Rows that need Varun stay open until he answers.

Status is one of: open, in progress, needs Varun, done (PR link), won't fix (reason).

| Date | Source | Item | Owner | Status |
|---|---|---|---|---|
| 2026-12-25 | PR #42 (pokerfriends review) | Post hero image causes about 0.09 CLS on load: `.body img { width: auto }` drops the width/height ratio. | site-builder, glass-designer | open |
| 2026-12-25 | PR #42 | Body measure is about 97 characters per line on desktop (`68ch` of Geist); about 34em would read better. Site-wide. | calligraphy-expert, glass-designer | open |
| 2026-12-25 | PR #42 | End of the pokerfriends post shows Paperplane twice (topic card and Older post). Decide whether that is right, then build it. | ux-designer, then site-builder | open |
| 2026-12-25 | PR #42 | `og:image:width`, `og:image:height`, `og:image:alt` and `article:published_time` are missing site-wide. | seo-auditor | open |
| 2026-12-25 | Workflow review | GitHub star counts are fetched without a token at build (`src/lib/github.ts`). The unauthenticated limit is 60 requests an hour, and on a miss the card silently shows `starsFallback`. | site-builder | open |
| 2026-12-25 | Workflow review | The briefs in `.claude/agents/ux-designer.md` and `.claude/agents/calligraphy-expert.md` say Varun is "aiming at agents, robotics and games companies". No source file says this. Varun to confirm or remove; do not remove without his answer. | site-builder | done (PR #44: Varun said remove it; he posts about whatever he is working on, in any domain) |
| 2026-12-25 | Workflow review | Cloudflare Workers Builds preview builds for Dependabot branches: confirm they see no secrets. Severity: low. | Varun, then security-reviewer | needs Varun |
| 2026-12-25 | Workflow review | `npm audit`: 9 existing advisories (5 high) via wrangler/miniflare (`ws`) and astro/svgo (`domutils`). Upgrade on its own branch. | site-builder | open |
