---
title: Draft fixture that never ships
date: 2099-01-01
summary: ""
topic: engineering
draft: true
---
This file lives in `tests/fixtures/`. `npm run test:drafts` copies it into `src/content/posts/` for one
build into a temporary folder, then removes it, and checks that nothing in that build mentions it.
Dated in the future and in a topic with no posts, so a leak would show on home, /blog and a new topic page.
