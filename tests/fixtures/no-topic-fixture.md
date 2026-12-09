---
title: Zebra fixture without a topic
date: 2019-05-05
summary: "A published fixture post with no topic, used only by the build test for topicless posts."
---
This file lives in `tests/fixtures/`. `npm run test:drafts` copies it into `src/content/posts/` for one
build into a temporary folder, then removes it. It has no `topic`, and checks that such a post still
gets a page, a place on home and in All posts, and neighbours by date.
