---
description: Check a post after it goes live, and draft links and share text for Varun
argument-hint: <slug>
---
Run the after-launch check for `/blog/$ARGUMENTS`, after the PR is merged and the deploy has finished. Report only: change nothing, post nothing.

Use `seo-auditor` for steps 1–3, then `content-editor` for steps 4–5.

1. **Live everywhere.** Fetch, from `https://www.varunest.com`:
   - `/blog/<slug>`: 200, the title and summary match the file.
   - `/rss.xml` and `/atom.xml`: the post is an entry, with the right link.
   - `/sitemap-index.xml` and the sitemap it points to: the post's URL is listed.
2. **Social image.** Read `og:image` from the live page. A post with `ogImage` in its frontmatter gets a 1200x630 JPEG built from that file (under `/_astro/`); any other post gets the generated card at `/og/blog/<slug>.png` (`src/pages/og/[...slug].png.ts`). Check it answers 200 with an image content type, and is under 300 KB. A post with `ogImage` must be a JPEG.
3. **Tags.** `og:title`, `og:description`, `og:url`, `og:image`, `twitter:card` and the canonical are present and point at the live URL.
4. **Internal links.** Suggest one or two places where older posts could link to this one, and one or two older posts this one could link to. Quote the sentence and the proposed link text. Varun approves before anything is edited.
5. **Share text.** Draft a short post for LinkedIn and one for X, from the post's `summary` and title only, with the URL. Add no claim that is not in the summary. Varun posts them himself.

End with the report in `docs/handoff.md`. Anything wrong goes in `docs/follow-ups.md` with an owner.
