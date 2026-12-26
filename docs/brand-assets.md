# Brand assets

The standard for every image made for varunest.com: post heroes, diagrams, social cards, project thumbnails and any artwork. `art-director` makes assets to it and scores the checklist; `ux-designer` reviews them; the score feeds the "Media and brand" row of the gate in `docs/style-guide.md`. An image that fails the checklist does not ship.

The reference for diagrams is the home lab post's transit map set (sources in `design/posts/home-lab-claude-code/`). Varun picked that style on 2026-12-26 after turning down flat illustration, 3D renders with card diagrams, and hand-drawn sketches. Don't bring those back without asking him.

## When an image is justified

- A real screenshot, photo or clip comes first.
- An information diagram only when the structure cannot be said in one sentence.
- A hero is optional. A post with nothing true to show uses the generated social card and no hero.
- Decorative illustration only if it meets the Illustration rules below. The home skyline (`src/components/home/Skyline.astro`) and the footer garden are the reference for illustration on this site: flat palette fills, fine detail, calm.

## Heroes

- A photo or a product screenshot of the real subject, or the post's own transit map in its simplest form. No drawn scenes (see Never), and no 3D renders.
- It still reads cropped to a square: post cards crop from the top and centre, so the subject sits in the middle 900×900 of a 1600×900 hero. A map hero keeps its deciding stop and its label there; its other labels stay inside the middle 1200 px, because Home crops it to 3:2, and may be cut in a small square.

## Palette

- Ground: `--card` or `--bg`, the exact hex, flat.
- `--ink` for labels and for strokes a reader needs (rings, shared lines, boundaries that carry meaning). `--soft` for secondary text and secondary strokes.
- `--line` only for grouping that a fill or position also shows. It is under 3:1 in both themes (table below), so it never carries meaning alone.
- `--primary` is the main colour. `--pop` is the one accent, for the single point the image exists to make. In light it is under 3:1, so it is never the only cue: pair it with an `--ink` stroke or a label.
- `--pop` or coral covers at most 5% of the canvas. Zones are grounds, not fills, and have no limit.
- No solid `--ink` blocks. No gradients or shadows.
- No `--pop2`, `--sky` or `--grass` fills in diagrams.
- Colours come only from `src/styles/tokens.css`, plus the two route colours in the diagram grammar.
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

- Diagrams use the site's fonts: Verma Soft (`src/assets/fonts/VermaSoft.woff2`, one weight) for place names (a machine, "My yes"), Schibsted Grotesk for everything else. Schibsted Grotesk 500 for labels, 400 in `--soft` for secondary text; no 600 or 700.
- Text at least 3% of canvas width: 72 px on 2400, 48 px on 1600. Secondary text the same size, told apart by `--soft`. At 375 px a post image shows about 310 px wide, so 72 px on 2400 lands at about 9.3 px.
- No title inside the image. The text around it, or a caption, introduces it.
- Sentence case. As few words as possible: at most 4 words per label, at most 40 words per image.

## Diagram grammar: the transit map

Architecture and process diagrams are drawn as transit maps. Units below are for a drawing 1200 wide, exported at 2× to 2400.

- **Lines** are 22 thick with a white casing of 6 on each side, run level, upright or at 45°, and turn in smooth curves. A line means one thing across the whole post, and a label or its stops say what.
- **Line colours:** `--primary` for a process, `--ink` for what several places share, and the two route colours, which exist only for maps: blue `#2348c7` (7.4:1 on `--card`) and coral `#cc3d1d` (4.9:1). Both pass AA as text on `--card`. Coral is for the exception, such as public access, and for the deciding stop.
- **Stops** are white circles with an `--ink` ring: radius 17 for a step or an app, 30 for a machine or a group of apps, stretched into a capsule where two lines meet. Where a line only begins or ends, use 17. The one stop where a person decides is radius 44 with a coral centre, once per map at most.
- **Zones** are flat `--pill` rectangles with square corners, for "inside the house" and the like. A zone is labelled, or the places inside it are. Text on a zone is `--ink` or `--soft`: `--primary` (4.4:1) and coral (4.2:1) fall short there.
- **Direction** is the reading order. Where it matters and isn't obvious, white chevrons sit inside the line.
- **Margins:** 60 to the edge for zones, about 100 for stops and labels.
- **Labels** sit beside or under their stop, never on a line.
- One idea per map. A sequence of one-word steps can be as long as the real one; otherwise at most 8 stops per line.
- No icons, no arrows between boxes, no cards.
- Every label comes from the post text or from Varun. A diagram never adds a fact.

## Illustration

Only when it is allowed at all (see "When an image is justified"):

- Same palette and stroke rules as diagrams.
- No toy proportions, no inflated rounded strokes.
- Nothing from the Never list.

## Social card

- The generated template in `src/pages/og/` is the default.
- A post with a map or photo hero may have its own card: a short title on the left, the picture on the right, 1200×630.
- Any other hand-made `ogImage` only when it is a real screenshot set into that template.
- The title is balanced and at most 3 lines.

## Technical

| Asset | Size | Format | Weight |
|---|---|---|---|
| Hero | 1600×900 | WebP or AVIF for photos, PNG for maps and screenshots | 250 KB |
| Diagram | 2400 wide, height to fit (2×), or SVG | PNG or SVG; WebP if it contains a photo | 150 KB |
| Social card | 1200×630 | PNG; WebP if it contains a photo (the build serves it as JPEG) | under 300 KB (`/post-launch`) |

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
- Colours outside the tokens and the two route colours.
- Anything but white space inside the margin.
- A private screenshot pushed without Varun's OK.

## Review checklist

`art-director` scores every asset; `ux-designer` checks the scores against screenshots. Each line is yes, no, or n/a with a reason. An n/a is not a no. For a real screenshot or photo, checks 3, 6 and 7 are n/a. For a real product screenshot check 8 is n/a too, but only if the text beside it makes the same point. Check 4 still applies to anything drawn on top of it. Check 4's contrast is judged on the 375 px screenshots.

1. It is a screenshot, a photo or a transit map, with nothing from the Never list.
2. Set side by side with the live home page and post page, it would look at home on the homepage.
3. Exact token and route colours; `--primary` or one route colour leads, coral or `--pop` at most 5% of the canvas.
4. WCAG AA on the light and the dark page (4.5:1 text, 3:1 for any stroke that carries meaning; `--line` and `--pop` per the Palette rules), and it fits the dark page.
5. Type as specified: fonts, weights, at least 3% of canvas width, few words.
6. Lines, stops and zones as specified; margins clear.
7. One idea; at most 8 stops per line unless it is a real sequence.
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
  - `design/templates/`: shared templates, once a second post needs one (none yet);
  - `design/posts/<slug>/`: one source per asset, or one file that draws the whole set.
- Rendered files go to `src/assets/posts/<slug>/` (project thumbnails to `src/assets/projects/`).
- Until `scripts/render-assets` exists (see `docs/follow-ups.md`), each post's folder has its own `export.mjs`, as in `design/posts/home-lab-claude-code/`.
