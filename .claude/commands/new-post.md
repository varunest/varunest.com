---
description: Publish a new blog post
argument-hint: <title, topic, and the draft text or a path to it>
---
Follow the "Publish a post" checklist in `docs/workflow.md` for: $ARGUMENTS

Use the `content-editor` agent to create the post file, then the `qa-reviewer` agent to check the build. If the topic, title, or summary is missing, ask Varun for it before writing anything. Show Varun the built post in the browser preview before proposing a commit.
