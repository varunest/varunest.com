---
description: Full team review of an article before it is published
argument-hint: <slug, or path to an incoming article or handoff folder>
---
Run the full team review for: $ARGUMENTS

Varun's standing rule: any article Varun did not type into this repo himself goes through this before `draft: false`. Read `docs/handoff.md`, `docs/style-guide.md` and `docs/brand-assets.md` first. Work on a branch. The post is `draft: true` until step 3 ends, then `draft: false` on the branch so every check sees the real page. Only merging to `master` publishes it, and the merge needs Varun's OK.

0. **Intake** per `docs/handoff.md`: write the brief, make the branch. For an incoming article, use the `content-editor` agent to import it with the scaffold (`npm run new:post -- "<title>" [--topic <id>]`), paste the text verbatim (no edits yet), put the images and clips in place (an incoming article's own images are never published as-is unless they pass the checklist in step 3b), and list every claim the author supplied and where each came from. For an existing slug, skip the import.
1. **Editorial review.** Run `editor-in-chief` on the post. It returns the scorecard, the claims table, slop hits, suggested edits (before → after) and the questions for Varun.
2. **Ask Varun.** Put every "needs Varun" question to him in one message, with the suggested title and summary alternatives, and wait for his answers. Claims he does not confirm are cut.
3. **Edit.** `content-editor` applies the edits Varun and `editor-in-chief` approved and the slop fixes. It checks every external link with `curl -sIL` and fixes or reports any that do not end in a 200. The title changes only with Varun's OK. It never touches `date`, `commentsTerm` or `legacySlug`, and never adds a claim.
   Then `content-editor` sets `draft: false` on the branch. A draft is left out of every build, so without this the test builds, the SEO check and the Cloudflare preview would not contain the post. This does not publish it: nothing is live until the branch is merged to `master`, and that waits for Varun (step 7).

   3b. **Assets.** `art-director` checks every image in the post against `docs/brand-assets.md`, makes or remakes any that fail (or recommends dropping one with nothing true to show), from sources in `design/`, in both themes, and scores the 12-point checklist for each. Every label comes from the post text or Varun. `content-editor` then places the files and writes the alt text and captions. A post with no images still gets a check of its social card (check 9).
4. **Parallel review, read-only.** At the same time, on the built page (`npm run build`, then `npx astro preview`):
   - `seo-auditor`: title, description, social image and JSON-LD for this post.
   - `ux-designer`: the post at 1280 and 375 px, light and dark: images, captions, clips, rhythm. It reviews every asset in both themes at 1280 and 375 px against the checklist in `docs/brand-assets.md` and says where it disagrees with `art-director`'s scores.
   - `calligraphy-expert`: only if the post uses new formatting or anything about type changes.
   
   4b. **Second editorial read.** When `seo-auditor` and `ux-designer` have reported, `editor-in-chief` reads the edited text again and returns the updated scorecard. It scores the SEO, Layout and "Media and brand" rows from their reports and `art-director`'s checklist, citing them, rather than judging those itself. Any checklist fail caps "Media and brand" at 3.
5. **Fix.** The owners fix what came back (`content-editor` for text, placement, alt and captions, `art-director` for the assets themselves, `site-builder` for layout and structure, `glass-designer` for look), following the parallel rule in `docs/handoff.md`. Record anything not fixed now in `docs/follow-ups.md`.
6. **QA.** `qa-reviewer` runs the full tests (`npm test`, which includes `npm run test:unit && npm run build && npm run test:build && npm run test:drafts`), reads the diff, checks the scorecard passes the gate in `docs/style-guide.md`, checks every image has a passing `art-director` checklist, and checks every follow-up is in `docs/follow-ups.md`.
7. **Publish.** Open the PR as a draft PR. Its body holds the review report: the scorecard, the `art-director` checklist for every image, the claims table, edits made (before → after), suggestions not made, slop hits, links checked, follow-ups, and the tests run with results, under **Fixed**, **Needs Varun** and **Follow-ups**. Show Varun the Cloudflare preview URL it gets. When he says publish, mark the PR ready for review. Merging it is what puts the post live, and it is merged only with Varun's OK, never by an agent on its own.

Stop at HOLD: if any row of the scorecard fails the gate, or a "needs Varun" claim is unanswered, the PR is not marked ready and is not merged, and you tell Varun what is blocking it. If the work is abandoned, set `draft: true` again before anything else is merged from the branch.
