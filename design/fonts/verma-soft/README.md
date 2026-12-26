# Verma Soft

The heading face of varunest.com: one weight, roman only. It is a display cut of [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk), which sets the body, so the two share proportions and spacing.

| | |
|---|---|
| Base | Schibsted Grotesk 1.100, from `@fontsource-variable/schibsted-grotesk` 6.0.0 (the `latin` file, plus ₹ from `latin-ext` and ← → from `extra`) |
| Shipped file | `src/assets/fonts/VermaSoft.woff2`, 288 glyphs; pages and social images both read it |
| Licence | SIL Open Font License 1.1, no Reserved Font Name: `src/assets/fonts/VermaSoft-OFL.txt`, served at `/fonts/OFL.txt` |

## What is changed

- The weight is fixed at 580.
- Every outward corner is softened; inward corners stay crisp.
- The points of V v W w A are rounded and overshoot the line by 22 units of 2048.
- The dots (i, j, full stop, colon and so on) are true circles.
- ₹ ← → are merged in, so headings need no second file for them.

Advance widths, kerning, accents and the OpenType figures (`tnum`, `pnum`, `frac`) are Schibsted's own.

## Rebuild

From the repository root, after `npm ci`, with Python 3.13:

```bash
python3 -m venv /tmp/verma-soft && /tmp/verma-soft/bin/pip install -r design/fonts/verma-soft/requirements.txt
/tmp/verma-soft/bin/python design/fonts/verma-soft/build.py --check   # compare with the shipped file
/tmp/verma-soft/bin/python design/fonts/verma-soft/build.py           # write it
```

The build is byte-for-byte repeatable. It stops if Fontsource ships a different version of Schibsted Grotesk; pass `--any-source` to redraw from the new one, then look at every heading before shipping it. `--wght` and `--r` change the weight and the corner radius.

If advance widths change, recompute the `Verma Fallback` metrics in `src/styles/tokens.css`: `size-adjust` is the width of sample text in the face over its width in Arial; `ascent-override` is 2000/2048 and `descent-override` 528/2048, each divided by that ratio.
