---
description: Add a topic that posts can use
argument-hint: <topic name, and what it is for>
---
Follow the "Add a topic" checklist in `docs/workflow.md` for: $ARGUMENTS

Before changing anything, confirm these three with Varun and wait for his answer:

- **id**: lowercase, hyphenated, permanent (it becomes `/topics/<id>`).
- **name**: how it is shown, for example "Home lab".
- **description**: one line, in his voice, for example "Servers, tools and experiments at home."

Then use the `content-editor` agent to add exactly one `{ id, name, description }` line to `TOPICS` in `src/lib/topics.ts`, in the position Varun wants it shown. Nothing else needs editing: the page, chip and sitemap entry appear once a published post uses the topic.

Finally run `npm run test:unit` and `npm run build && npm run test:build`, and report the results. Remind Varun that the topic has no page until a post uses it.
