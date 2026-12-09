# liquid-glass (vendored subset)

Copied from https://github.com/bilalgursen/liquid-glass, `src/components/liquid-glass/`.
I copied it at commit `54339a38f2c8df4fd52243ece1e813cc4eeeaa86` (2026-12-08). It is under the MIT licence; see `LICENSE`.

## Files

| File | Change from upstream |
|---|---|
| `engine.ts` | `dispose()` added, marked `varunest.com`. It aborts one `AbortController` signal that every window and document listener now uses, disconnects the theme observers, cancels the frame loop, loses the WebGL context and clears the singleton. The site calls it when the lens turns itself off and on unmount. |
| `dom-snapshot.ts` | none |
| `glass-layer.tsx` | none. Kept because `glass-lens.tsx` imports `GlassStyles` from it. |
| `glass-lens.tsx` | Three optional props, marked `varunest.com`. `options` is a CSS selector for the options; the default is still radios and tabs. `press={false}` skips the press and drag handlers, so the options can be plain nav links that navigate on click. `light={false}` turns off the cursor light and the landing glow, so a lens that follows hover hands back to the flat highlight the moment it lands. A theme switch (`class` or `data-theme` on `<html>`, or the OS scheme) re-reads the lens's colours at once, also marked `varunest.com`: upstream read them only when the selection moved, so the first lens after a switch painted its label in the old theme's ink. |

## Site notes

- **Tailwind:** none is used. Tailwind classes appear only in the `GlassSwap` and `GlassReveal` helpers in `glass-layer.tsx`, which the site does not import.
- **Where it is used:** the site's wrapper is `src/components/glass/`. Its entry, `mount.tsx`, is built as the `lens` chunk by the plugin in `astro.config.mjs`. Only the inline gate in `Header.astro` imports that chunk.
- **Measurements, where the lens runs and known gaps:** see `docs/glass-lens.md`.
