---
description: Take in work handed over from another session and run it through the team
argument-hint: <path, PR, or pasted brief>
---
Take in this handoff: $ARGUMENTS

1. **Intake** per `docs/handoff.md`: read everything that came with it, write the brief (source, what is asked, files and assets, facts it relies on, open questions), make a branch, and classify it (article, design, structure, mixed). Ask Varun the open questions before work starts.
2. **Articles** (a post or About text) go to `/review-post`. A mixed handoff sends its article part there and the rest through the steps below.
3. **Plan by owner.** List each change with the agent that owns its files (table in `CLAUDE.md`) and the files it will touch. Note which can run in parallel (no shared files, each in its own worktree) and which must wait.
4. **Design first.** `ux-designer` reviews anything a visitor will see before it is built, and its spec goes to the owners.
5. **Build.** The owners implement and write the tests for their change. Any new image (hero, diagram, social card, project thumbnail, artwork), including images that came with the handoff, goes through `art-director` to `docs/brand-assets.md`; images that fail its checklist are remade or dropped, never shipped as-is.
6. **Parallel review, read-only**, by the reviewers the change calls for: `ux-designer` (anything visible, and every new image against the checklist in `docs/brand-assets.md`), `seo-auditor` (pages, metadata, URLs), `security-reviewer` (when `worker/`, `wrangler.jsonc`, the editor, `.github/` or secrets changed), `editor-in-chief` (any text a visitor reads).
7. **Fix.** Owners fix what came back. Anything left goes in `docs/follow-ups.md` with an owner.
8. **QA.** `qa-reviewer` last.
9. **PR.** Show Varun the preview and open the PR with **Fixed**, **Needs Varun** and **Follow-ups** sections, each agent's report from `docs/handoff.md`, and the `art-director` checklist for every new image. Do not merge.
