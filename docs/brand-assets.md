# Brand assets

The standard for every image made for varunest.com: post heroes, diagrams, social cards, project thumbnails and any artwork. `art-director` makes assets to it and scores the checklist; `ux-designer` reviews them; the score feeds the "Media and brand" row of the gate in `docs/style-guide.md`. An image that fails the checklist does not ship.

The home lab thread is settling the rules for the redone images; where they differ, this file is updated to match them.

## When an image is justified

- A real screenshot, photo or clip comes first.
- An information diagram only when the structure cannot be said in one sentence.
- A hero is optional. A post with nothing true to show uses the generated social card and no hero.
- Decorative illustration only if it meets the Illustration rules below. The home skyline (`src/components/home/Skyline.astro`) and the footer garden are the reference for illustration on this site: flat palette fills, fine detail, calm.

## Palette

- Ground: `--card` or `--bg`, the exact hex, flat.
- `--ink` for labels and for strokes a reader needs (connectors, arrows, boundaries that carry meaning). `--soft` for secondary text and secondary strokes.
- `--line` only for grouping that a fill or position also shows. It is under 3:1 in both themes (table below), so it never carries meaning alone.
- One accent per image: `--primary` by default, for an accent stroke or fill. `--pop` only as an area marker for the single point the image exists to make, and in light never the only cue: pair it with an `--ink` stroke or a label.
- Accent fill covers at most 5% of the canvas. All fills together cover at most 15%.
- No solid `--ink` blocks. No gradients or shadows.
- No `--pop2`, `--sky` or `--grass` fills in diagrams.
- Colours come only from `src/styles/tokens.css`.
- Light and dark renders, each from the matching token set. Screenshots are exempt.

Contrast against `--card` (from `src/styles/tokens.css`):

| Token | Light | Dark | Use |
|---|---|---|---|
| `--ink` | 15.1:1 | 13.9:1 | labels, meaningful strokes |
| `--soft` | 6.4:1 | 7.1:1 | secondary text and strokes |
| `--primary` | 5.2:1 | 9.0:1 | accent stroke or fill |
| `--pop` | 2.8:1 | 6.7:1 | area marker, never the only cue in light |
| `--line` | 1.4:1 | 1.3:1 | grouping only |

On `--bg` the light values drop slightly (`--soft` 5.9:1, `--primary` 4.8:1); every meaningful token still passes.

## Type

- Geist only: 400 for labels, 500 for emphasis. No 600 or 700. No Newsreader in diagrams.
- Labels at 2.6% of canvas width or more: 64 px on 2400, 44 px on 1600. Secondary text the same size, told apart by `--soft`. At 375 px a post image shows about 325 px wide (inside its 1 px border), so a 64 px label lands at about 8.7 px on a diagram. Use 44 px on a 1600 hero to stay clear of check 7's 8.5 px.
- No title inside the image. The caption is the title.
- Sentence case. At most 4 words per label, at most 40 words per image.

## Diagram grammar

- Canvas 2400×1350, 120 px margins, 24 px grid.
- Strokes scale with the canvas, so they survive a phone: on 2400, 6 px in `--ink` for connectors and arrows and 4 px for containers (on 1600, 4 px and 3 px), in `--ink` or `--soft` when the boundary carries meaning, in `--line` only when a fill or position also shows the grouping.
- Corner radius 28 px for containers inside the image (the post rounds the image itself).
- One arrow style: a connector-weight line with an open chevron about 36 px across on 2400.
- At most 8 labelled nodes. One idea per diagram, read left to right or top to bottom.
- No icons, unless it is a real product logo, credited.
- Every label comes from the post text or from Varun. A diagram never adds a fact.

## Illustration

Only when it is allowed at all (see "When an image is justified"):

- Same palette and stroke rules as diagrams.
- No toy proportions, no inflated rounded strokes.
- Nothing from the Never list.

## Social card

- The generated template in `src/pages/og/` is the default.
- A hand-made `ogImage` only when it is a real screenshot set into that template, or it meets this standard in full.
- The title is balanced and at most 3 lines.

## Technical

| Asset | Size | Format | Weight |
|---|---|---|---|
| Hero | 1600×900 | PNG for flat art, WebP or AVIF for photos | 150 KB flat art, 250 KB photos |
| Diagram | 2400×1350 (2×) or SVG | PNG or SVG | 150 KB |
| Social card | 1200×630 | per `src/pages/og/` | under 300 KB (`/post-launch`) |

- Width and height are set on every image.
- Alt text and captions follow `docs/style-guide.md` (Media).
- Credits and licences for anything that is not Varun's.

## Set consistency

Every image in a post comes from one template, with the same margins, strokes and type sizes.

## Never

- Sun or moon discs, hills, houses, chimneys.
- Check badges or tick marks.
- Clip-art devices or documents, fake text bars, LEDs or ports.
- Emoji.
- Gradients, drop shadows.
- Text on `--pop` or `--pop2`.
- Off-token colours.
- Anything inside the margin.
- Diagrams in light only.

## Review checklist

`art-director` scores every asset; `ux-designer` checks the scores against screenshots. Each line is yes, no, or n/a with a reason. An n/a is not a no. For a real screenshot, photo or clip, checks 2, 3, 5, 6 and 12 are n/a; check 3's contrast still applies to anything drawn on top of it. Check 3's 3:1 is judged on the 375 px screenshot, not on the canvas.

1. It is a screenshot, a photo or an information diagram, with no decoration (or an illustration that meets its rules).
2. Exact token colours; one accent, at most 5% of the canvas.
3. Light and dark renders, each WCAG AA (4.5:1 text, 3:1 for any stroke that carries meaning; `--line` and `--pop` per the Palette rules).
4. Type as specified.
5. Strokes and radius as specified for the canvas, one arrow style, margins clear.
6. At most 8 nodes, one idea.
7. At 375 px every label is at least 8.5 px on screen, checked by screenshot.
8. Consistent with the post's other images.
9. Social card per the template.
10. Sizes, format, weight, width and height.
11. Alt text, caption, credits.
12. An editable source in `design/` that re-renders to the shipped file.

**Any "no" on 1–4, 7 or 12 fails. Two "no"s on the others fail.** A failed asset is remade or dropped; it is never shipped as-is. That includes images that arrive with a handed-over article.

The scores go in the PR as a table: asset, then 1–12, then pass or fail.

## Sources and rendering

- Editable sources live in `design/`:
  - `design/templates/`: shared SVG or HTML+CSS templates that use the token values;
  - `design/posts/<slug>/`: one source per asset.
- Rendered files go to `src/assets/posts/<slug>/` (project thumbnails to `src/assets/projects/`).
- Until `scripts/render-assets` exists (see `docs/follow-ups.md`), `art-director` renders with Playwright by hand and says how in its report.
- Posts show one image in both themes today. Dark renders are made and kept in `design/` now; showing them on the site is a follow-up.
