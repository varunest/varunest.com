---
description: Publish a new blog post
argument-hint: <title, topic, and the draft text or a path to it>
---
Follow the "Publish a post" checklist in `docs/workflow.md` for: $ARGUMENTS

If the text did not come from Varun typing it now (a handoff, a file, another session), stop and run `/review-post` instead.

If the title or text is missing, ask Varun for it before writing anything. A topic is optional: topic ids are listed in `src/lib/topics.ts`; if none fits, ask Varun whether to leave it without a topic or add one with `/new-topic`.

1. Use the `content-editor` agent. It creates the file with the scaffold, not by hand: `npm run new:post -- "<title>" [--topic <topic>]` (draft by default; `--publish` only if Varun wants it live now). It then pastes in his text, lightly edited, and drafts a `summary` of 50-160 characters.
2. Run the `editor-in-chief` agent on the draft. Give Varun its verdict, scorecard, suggested edits and the summary alternatives along with the drafted summary, for him to approve.
3. Show Varun the draft with `npm run dev` (drafts appear there with a "Draft" chip).
4. When he approves, set `draft: false` and run the `qa-reviewer` agent to check the build.
5. Show the built post in the browser preview before proposing a commit.
