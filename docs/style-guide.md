# Style guide and the editorial gate

What a piece on varunest.com must meet before it is published. `editor-in-chief` reviews against this; `content-editor` applies the fixes. The site carries Varun's name, so a piece that does not pass waits.

This guide describes style only. It says nothing about what Varun thinks or has done; those facts come from `src/data/profile.ts`, `src/content/about.md`, `src/data/projects.json` or Varun himself.

## Voice

Taken from the published posts (`pokerfriends`, `paperplane`, `the-last-lecture-review`, `organizing-budget-and-systematic-investment-planning`).

- **First person.** "I play", "I made", "I chose". The writer is in the piece, saying what he did and why.
- **Plain and concrete.** Name the thing: the product, the tool, the number, the screen. "Everyone sits down with 1,000 play coins", not "users receive a starting balance".
- **Short declarative sentences.** Most sentences say one thing. A long sentence is fine when it lists real items.
- **Links woven into sentences.** "you can try it at [poker.varunest.com](…)", "[available on youtube](…)". No "click here", no bare URLs, no link dumps at the end.
- **Short section headings.** Two to four words, plain: "What it does", "How it's built", "What I learned", "Try it". Sentence case.
- **Bold lead-ins only with substance.** A bold label starts a paragraph that then says something specific ("**Made for phones.** Almost everyone in my family plays on their phone…").
- **Plain endings.** End on what the reader can do next or a simple closing line. No summary of the piece, no moral.
- **Honest about limits.** Say what is unfinished or not real ("a few things are still being fixed", "the numbers used are placeholders").

## Anti-slop checklist

Every hit is fixed, or kept with a one-line reason in the review. Give the line number.

1. **Filler openers:** "In today's…", "Have you ever…", "Let's dive in", "In this post I will…", "Picture this".
2. **Slop words:** delve, tapestry, landscape, realm, robust, seamless, leverage, unlock, elevate, game-changer, testament, navigate (when not about maps or menus), "it's worth noting", "at the end of the day".
3. **Stacked hedges:** "might potentially", "could arguably", "somewhat fairly". One hedge, where it is true, or none.
4. **Reflexive triplets:** three adjectives or three clauses in a row out of habit ("fast, simple and powerful"). Keep a list of three only when there are three real things.
5. **Em-dashes:** more than one per 300 words. Use a full stop, a comma, a colon or brackets.
6. **False contrasts:** "not X, but Y", "it's not just X, it's Y", "this isn't about X. It's about Y."
7. **Generic conclusions:** "In conclusion", "Ultimately", "journey", "the future is bright", "only time will tell", "exciting times ahead".
8. **Quotable closers:** a paragraph that ends on a short line written to be quoted ("And that changes everything.").
9. **Empty bold-label lists:** bullets of "**Label:** vague phrase" that say nothing specific.
10. **Unsourced superlatives:** best, fastest, first, only, world-class, without a source.
11. **Claims without a source:** numbers, dates, product facts or quotes with no source the reviewer can name.
12. **Invented biography:** anything about Varun's career, employers, roles, family, feelings or opinions that is not in the repo files or confirmed by Varun.
13. **Passive voice that hides who acted:** "mistakes were made", "it was decided". Say who.
14. **Repeated sentence openers:** three or more sentences in a paragraph, or consecutive paragraphs, starting the same way ("I…", "This…", "So…").

## Headline and summary

- **Title:** specific about what the post is. No clickbait, no question-bait, no "you won't believe". Ideally 60 characters or fewer, so " | Varun Verma" still fits in a search result. Sentence case, as in the existing posts. A published post's title changes only with Varun's OK.
- **Summary:** exactly one sentence, 50–160 characters. It says what the reader gets from the post, in plain words. It becomes the meta description and the text in lists and feeds, so it must stand on its own.

## Media

Every image meets `docs/brand-assets.md`: when an image is justified, palette, type, diagram rules, sizes and the 12-point checklist. `art-director` makes or checks every asset and scores it; `ux-designer` reviews it: one render, checked on the light and dark page at 1280 and 375 px, and compared side by side with the live home page and a post page ("would this look at home on the homepage?").

- **Alt text** says what the image shows and why it is there ("The table on the flop: seven players in video tiles…"). Not "image" or "screenshot".
- **Captions** for anything the reader needs explained: a short italic line on its own under the image or clip.
- **Clips** are muted, have a poster, and stay under the sizes in `docs/workflow.md` (project clips under 1 MB).
- **Rights:** anything not made by Varun is credited, with its licence (see the stock-footage note at the end of `pokerfriends`). If the licence is unknown, the image does not ship.

## The publish gate

`editor-in-chief` scores every row 1–5 with a one-line reason. On its first read it leaves SEO, Layout and "Media and brand" blank. On the second read (`/review-post` step 4b), after `art-director`, `seo-auditor` and `ux-designer` have reported, it fills those three rows from their reports and cites them.

| Row | What 5 means |
|---|---|
| Accuracy | Every claim has a source; nothing about Varun is unconfirmed |
| Voice | Reads like the published posts; nothing generic |
| Clarity and structure | Clear purpose, opening says what it is, sections in order, plain ending |
| Headline and summary | Meet the rules above |
| Slop-free | No unjustified hit on the checklist |
| Media and brand | Every image passes the `art-director` checklist in `docs/brand-assets.md` and `ux-designer`'s review; alt text, captions and credits are right. Any checklist fail caps this row at 3 |
| Links | Every link resolves and goes where its text says |
| SEO | Title, description, social image and structured data are right (`seo-auditor`) |
| Layout | Reads well at 1280 and 375 px, light and dark (`ux-designer`) |

**Publish only when every row is 4 or more, and Accuracy and Voice are 5.** Any "needs Varun" claim still unanswered means HOLD, unless Varun agrees to cut the claim.
