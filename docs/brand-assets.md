# Brand assets

The standard for every image made for varunest.com: post heroes, diagrams, social cards, project thumbnails and any artwork. `art-director` makes assets to it and scores the checklist; `ux-designer` reviews them; the score feeds the "Media and brand" row of the gate in `docs/style-guide.md`. An image that fails the checklist does not ship.

These rules come from the home lab redo (sources in `design/posts/home-lab-claude-code/`). Varun approved those images on 2026-12-26 (PR #48).

## When an image is justified

- A real screenshot, photo or clip comes first.
- An information diagram only when the structure cannot be said in one sentence.
- A hero is optional. A post with nothing true to show uses the generated social card and no hero.
- Decorative illustration only if it meets the Illustration rules below. The home skyline (`src/components/home/Skyline.astro`) and the footer garden are the reference for illustration on this site: flat palette fills, fine detail, calm.

## Heroes

- A realistic picture of the real subject: a studio-style 3D render, a photo or a product screenshot. No drawn scenes (see Never).
- A render sits on a plain pale green backdrop from the tokens, with one `--pop` detail.
- It still reads cropped to a square: post cards crop from the top and centre, so the subject sits in the middle 900×900 of a 1600×900 hero.

## Palette

- Ground: `--card` or `--bg`, the exact hex, flat. A hero render uses its pale green backdrop instead.
- `--ink` for labels and for strokes a reader needs (connectors, arrows, boundaries that carry meaning). `--soft` for secondary text and secondary strokes.
- `--line` only for grouping that a fill or position also shows. It is under 3:1 in both themes (table below), so it never carries meaning alone.
- `--primary` is the main colour. `--pop` is the one accent, for the single point the image exists to make. In light it is under 3:1, so it is never the only cue: pair it with an `--ink` stroke or a label.
- `--pop` fill covers at most 5% of the canvas. All fills together cover at most 15% (card grounds excluded).
- No solid `--ink` blocks. No gradients or shadows.
- No `--pop2`, `--sky` or `--grass` fills in diagrams.
- Colours come only from `src/styles/tokens.css`.
- One render per asset, no separate dark version: Markdown images cannot switch by theme, and pale panels hold up on the dark page. Every image is checked on the dark page too, for contrast and fit.

Contrast against `--card` (light tokens, which every image is drawn in):

| Token | Light | Use |
|---|---|---|
| `--ink` | 15.1:1 | labels, meaningful strokes |
| `--soft` | 6.4:1 | secondary text and strokes |
| `--primary` | 5.2:1 | main colour: strokes, fills |
| `--pop` | 2.8:1 | the one accent, never the only cue |
| `--line` | 1.4:1 | grouping only |

On `--bg` the values drop slightly (`--soft` 5.9:1, `--primary` 4.8:1); every meaningful token still passes.

## Type

- Diagrams are built like the site's own UI: Verma Soft (`src/assets/fonts/VermaSoft.woff2`, one weight) for card names, Schibsted Grotesk for everything else. Schibsted Grotesk 400 for labels, 500 for emphasis; no 600 or 700.
- Text at least 3% of canvas width: 72 px on 2400, 48 px on 1600. Secondary text the same size, told apart by `--soft`. At 375 px a post image shows about 325 px wide, so 72 px on 2400 lands at about 9.8 px.
- No title inside the image. The caption is the title.
- Sentence case. As few words as possible: at most 4 words per label, at most 40 words per image.

## Diagram grammar

- Canvas 2400 px wide; the height follows the content. 120 px margins, 24 px grid.
- Nodes are white (`--card`) cards with a hairline edge, like the site's cards.
- On 2400: dividers 3 px, connecting lines and arrows 6–7 px, in `--ink` (or `--primary` when that line is the point). Scale proportionally on other widths.
- Corner radius 64 px on 2400 for cards inside the image. A post shows the image about 812 px wide on desktop, so that lands at about 22 px, the site's `--radius`. The post rounds the image itself.
- One arrow style: a connector-weight line with an open chevron about 36 px across on 2400.
- At most 8 nodes. A list inside a card counts as one node. A sequence can be longer when each step is one or two words. One idea per diagram, read left to right or top to bottom.
- No icons, unless it is a real product logo, credited.
- Every label comes from the post text or from Varun. A diagram never adds a fact.

## Illustration

Only when it is allowed at all (see "When an image is justified"):

- Same palette and stroke rules as diagrams.
- No toy proportions, no inflated rounded strokes.
- Nothing from the Never list.

## Social card

- The generated template in `src/pages/og/` is the default.
- A post with a rendered hero may have its own card: a short title on the left, the render on the right, 1200×630.
- Any other hand-made `ogImage` only when it is a real screenshot set into that template.
- The title is balanced and at most 3 lines.

## Technical

| Asset | Size | Format | Weight |
|---|---|---|---|
| Hero | 1600×900 | WebP or AVIF for renders and photos, PNG for screenshots | 250 KB |
| Diagram | 2400 wide, height to fit (2×), or SVG | PNG or SVG; WebP if it contains a render or photo | 150 KB |
| Social card | 1200×630 | PNG; WebP if it contains a render or photo (the build serves it as JPEG) | under 300 KB (`/post-launch`) |

- Width and height are set on every image.
- Alt text and captions follow `docs/style-guide.md` (Media).
- Credits and licences for anything that is not Varun's.
- The repo and its previews are public. A screenshot of a private system (home network, dashboards, addresses, names) needs Varun's OK before it is pushed.

## Set consistency

Every image in a post comes from one template, with the same margins, strokes and type sizes.

## Never

- Drawn houses, suns or moons, hills, chimneys, badges, tick marks or icon scenes.
- Clip-art devices or documents, fake text bars, LEDs or ports.
- Emoji.
- Gradients, drop shadows.
- Text on `--pop` or `--pop2`.
- Off-token colours.
- Anything inside the margin.
- A private screenshot pushed without Varun's OK.

## Review checklist

`art-director` scores every asset; `ux-designer` checks the scores against screenshots. Each line is yes, no, or n/a with a reason. An n/a is not a no. For a real screenshot or photo, checks 3, 6 and 7 are n/a. For a real product screenshot check 8 is n/a too, but only if the text beside it makes the same point. Check 4 still applies to anything drawn on top of it. Check 4's contrast is judged on the 375 px screenshots.

1. It is a realistic hero, a screenshot, a photo or an information diagram, with nothing from the Never list.
2. Set side by side with the live home page and post page, it would look at home on the homepage.
3. Exact token colours; `--primary` main, one `--pop` accent, at most 5% of the canvas.
4. WCAG AA on the light and the dark page (4.5:1 text, 3:1 for any stroke that carries meaning; `--line` and `--pop` per the Palette rules), and it fits the dark page.
5. Type as specified: fonts, weights, at least 3% of canvas width, few words.
6. Cards, dividers, lines and radius as specified; one arrow style; margins clear.
7. At most 8 nodes (a list in a card is one), one idea.
8. At 375 px every label is at least 9 px on screen, checked by screenshot.
9. A hero reads cropped to a square.
10. Consistent with the post's other images.
11. Social card per the template or the hero card rule.
12. Sizes, format, weight, width and height.
13. Alt text, caption, credits.
14. No private system shown without Varun's OK.
15. An editable source in `design/` that re-renders to the shipped file.

**Any "no" on 1, 2, 3, 4, 5, 8, 14 or 15 fails. Two "no"s on the others fail.** A failed asset is remade or dropped; it is never shipped as-is. That includes images that arrive with a handed-over article.

The scores go in the PR as a table: asset, then 1–15, then pass or fail.

## Sources and rendering

- Editable sources live in `design/`:
  - `design/templates/`: shared SVG or HTML+CSS templates that use the token values;
  - `design/posts/<slug>/`: one source per asset.
- Rendered files go to `src/assets/posts/<slug>/` (project thumbnails to `src/assets/projects/`).
- Until `scripts/render-assets` exists (see `docs/follow-ups.md`), `art-director` renders with Playwright by hand and says how in its report.
