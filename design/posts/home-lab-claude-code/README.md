# Home lab artwork

Sources for the pictures in `src/content/posts/home-lab-claude-code.md`.

- `render.py` models the NAS and the Raspberry Pi and renders them with Blender's Cycles. It needs `pip install bpy==5.3.1`. Arguments: output path, width, height, samples, camera (`x,y,z,targetX,targetY,targetZ,lens`), what to show (`n` for the NAS, `p` for the Pi, `np` for both) and exposure. `SX` and `SY` shift the frame; `CUT=1` makes the background transparent.
  - Hero: `SX=-.055 SY=-.01 python render.py hero.png 1600 900 110 "3.4,-12.5,4.7,.28,-.45,.68,74" np .22`
  - `card-background.png`: `SX=-.27 SY=-.015 python render.py card-background.png 1200 630 90 "3.4,-12.5,4.7,.28,-.45,.68,58" np .22`
  - `nas-cut.png`: `CUT=1 python render.py nas.png 1100 800 90 "2.6,-11,3.4,0,0,.88,88" n .1`, then `python soften.py nas.png nas-cut.png` (needs Pillow) to soften the shadow.
  - `pi-cut.png`: `CUT=1 python render.py pi.png 900 640 90 "1.1,-3.2,2.1,.07,0,.13,92" p -.1`, then `soften.py` in the same way.
- The diagrams and the link-preview card are the `.html` files, styled by `base.css` with the site's colours and fonts. Export them with `node design/posts/home-lab-claude-code/export.mjs`.
- `nas-cut`, `pi-cut` and `card-background` are kept as WebP (quality 95). The hero, `what-runs-where` and the link-preview card contain renders, so they ship as WebP (quality 92 for the hero, 86 for the other two). The two plain diagrams ship as PNG.
- Run the `python` commands from this folder. To convert a PNG, run this from the repo root: `node -e 'require("sharp")(process.argv[1]).webp({ quality: +process.argv[3] }).toFile(process.argv[2])' in.png out.webp 95`.
- `homepage-dashboard-2400x1142.png` is a trimmed rebuild of Varun's dashboard, supplied by the home lab project. Its source is not kept here.
