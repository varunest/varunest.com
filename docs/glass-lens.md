# The liquid-glass lens

## What it is

The nav's highlight becomes a refracting WebGL2 lens. It comes from [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass) (MIT), vendored in `src/components/liquid-glass/`; that folder's README lists the local changes.

When you hover or focus a nav link, the lens travels to it. On the way it swells into clear glass that bends and magnifies the nav's own labels, with a bevel, a shadow and a rim that reflects the page around the nav. Once it lands it hands back to a flat highlight pill.

On the site's flat background the lens is only visible while it travels, roughly 0.3–0.5 s per hop. At rest it looks the same as the CSS highlight. It does not refract the page content that scrolls under the nav.

Every other surface (`.glass`, `.btn`, `.chip`) is CSS frost only.

## Colour rules the lens depends on

The library was written for click-to-select controls; the nav uses it for hover. These keep it clean, and each was a visible bug on 2026-12-09:

- **The highlight colour is opaque (`--pill`).** The lens takes the highlight's background and drops its alpha, so a translucent white became a solid white pill in dark mode.
- **`--pill` differs from the nav's own colour in both themes.** White on a white nav made the landed lens invisible until the flat highlight popped back.
- **`light={false}` on `GlassLens`.** With the cursor light and landing glow on, the lens stayed lit (pale, label washed out) for as long as the pointer rested on a link.
- **Only the link under the highlight is inked.** `Header.astro` marks it `data-on`; nav links have no colour transition while the lens is on, because the lens reads the label colour and would catch it mid-fade.
- **The nav has its own denser background (`--nav`)**, so page text scrolling beneath does not read through it in dark mode.

To look at the lens frame by frame, drive a GPU Chromium with Playwright (`--enable-gpu --ignore-gpu-blocklist --use-angle=metal`), hover a link and screenshot the nav at 80, 200, 320 and 450 ms in both themes.

## How it loads

| Piece | Where |
|---|---|
| Gate | An inline script in `src/components/Header.astro`, under 1 KB gzip. It is generated from `lensRules()` in `src/components/glass/supports.ts`, which is the only copy of the rules. |
| Lens chunk | `/_astro/lens.[hash].js` (React, react-dom and the lens, about 103 KB gzip). It is built from `src/components/glass/mount.tsx` by the plugin in `astro.config.mjs`. |
| Island | `src/components/glass/GlassNav.tsx`. It portals the lens into the server-rendered nav and never renders links. |

The steps:

1. The gate waits for idle time: `requestIdleCallback`, or 200 ms after `load` in browsers without it (Safari).
2. It checks the rules. If any fails, **nothing more is requested**.
3. If all pass, it imports the lens chunk. A failed import (for example a stale hash after a deploy) is swallowed, and the frost stays.
4. The island starts the engine (shader compile and link) in an idle task. If that one task takes over 200 ms, the lens stays off and the engine is disposed.
5. Otherwise the lens mounts and sets `html[data-lens="on"]`. All lens CSS is scoped under that attribute.

## Where it runs and where it does not

| Condition | Result |
|---|---|
| JavaScript off | Frost; the current link carries the highlight |
| `prefers-reduced-motion: reduce` | Frost, nothing downloaded |
| Save-Data on | Frost, nothing downloaded |
| No WebGL2, or `failIfMajorPerformanceCaveat` refuses the context | Frost, nothing downloaded |
| Software renderer: the name matches `swiftshader`, `llvmpipe`, `softpipe`, `software` or `basic render` | Frost, nothing downloaded |
| Shader compile and link take over 200 ms in one task | Frost; the engine is disposed |
| More than 10 frames over 32 ms in the lens's first 2 s of motion (the runtime guard) | The lens turns itself off, the engine is disposed and the CSS highlight returns |
| Anything else (a hardware GPU) | The lens runs |

## Measurements (spike, 2026-12-09)

These were taken on `/blog/organizing-budget-and-systematic-investment-planning`:

- **Setup:** Playwright Chromium, 390×844 at DPR 3, CPU throttled 4× with CDP.
- **Load:** a `longtask` observer was in place from page start.
- **Scroll:** the full page over 3 s, with rAF intervals recorded.
- **Nav travel:** 6 hover hops over 3.2 s.
- **Renderers:**
  - SwiftShader: default headless.
  - Metal GPU: `--enable-gpu --use-angle=metal --ignore-gpu-blocklist` on an Apple M2 Pro.
- **Builds:**
  - base: no lens.
  - nav: the nav lens.
  - nav + btn/chip: the nav lens plus clear glass on `.btn` and `.chip`. This build was measured and not shipped.

Long tasks: the ~70 ms task in every row is the page's own load.

| Build | Renderer | Runs | Longest task (ms) | Scroll: % frames > 32 ms | Travel: % frames > 32 ms | Longest travel frame (ms) |
|---|---|---|---|---|---|---|
| base | SwiftShader | 3 cold | 67, 70, 100 | 0, 0, 0 | 1.6, 8.5, 2.1 | 33, 34, 33 |
| nav | SwiftShader | 3 cold | 73, 72, 72 | 0, 0, 0 | 8.3, 8.6, 13.9 | 2950, 2650, 2800 |
| nav + btn/chip | SwiftShader | 3 cold | 2839, 2744, 2670 | 0, 0, 0 | 2.1, 1.6, 1.1 | 50, 67, 50 |
| nav + btn/chip | SwiftShader | 3 warm | 2926, 2772, 3845 | 0.6, 1.7, 0 | 1.1, 22.2, 6.2 | n/a |
| base | Metal GPU | 5 cold + 3 warm | 68 to 73 | 0 | 0.5 | n/a |
| nav | Metal GPU | 5 cold + 3 warm | 72 to 81, one run 315 | 0 | 1.1 | n/a |
| nav + btn/chip | Metal GPU | 5 cold + 3 warm | 70 to 75 | 0 | 0.5 to 1.1 | n/a |

The very first GPU run of all had one 1450 ms task.

Where the time goes:

- **SwiftShader:** the cost is the engine's first WebGL draw, plus its copy into the 2D canvas. A CPU profile puts 2.75–2.85 s of self time in the draw function, inside the engine's rAF frame. React hydration itself took under 20 ms.
- **GPU outliers (315 and 1450 ms):** these look like cold shader compilation in `createEngine()`.

Verdicts:

- **Nav:** inconclusive. It passes on the GPU, and its only failure on software rendering is in the WebGL raster path. It ships behind the gate and the guards.
- **`.btn` / `.chip`:** fail. They cause a long task of several seconds straight after hydration on software rendering. They stay frost.

Software renderers are now refused by the gate, so they never download the lens.

JS on home, gzip:

| What | Bytes |
|---|---|
| Eager inline scripts | about 2.5 KB, of which the gate is about 0.5 KB |
| Lens chunk | about 103 KB, loaded only when the gate says yes |
| Budget for everything home can load | 184,320 |

## Tests

| Command | What runs |
|---|---|
| `npm run test:e2e` (default, headless SwiftShader) | The frost paths: no WebGL2, reduced motion, SwiftShader, and no JS. It also runs the gate's yes path with the renderer name spoofed as a GPU: the chunk is requested, the lens mounts, links navigate, and Save-Data blocks the request. |
| `npm run test:gpu` (sets `PW_GPU=1` and launches Chromium with the platform GPU) | The lens-on tests: hover travel, the 200 ms warm-up limit, and the slow-frame guard (the frost returns and the engine schedules no more frames). |

Run `npm run test:gpu` on a machine with a GPU after any change to the lens. The GPU tests are skipped by default because CI-like headless machines have no GPU.

## Known gaps

- **One long stall slips past the guard.** A single multi-second first-draw stall on a slow *hardware* GPU is not caught by the frame guard. It counts as one slow frame (the guard needs more than 10) and uses up the 2 s window. Software renderers are refused up front; slow hardware is not.
- **Upstream CSS is global.** The vendored `GLASS_CSS` (from `glass-layer.tsx`, injected by `GlassStyles` in the lens) is added unscoped, not under `html[data-lens]`. It targets only `data-glass-*` attributes and `@keyframes glass-*`, and declares an `@layer components`. Nothing else on the site uses any of these.
- **Browsers that hide the renderer name** fall back on the performance-caveat probe alone.
