#!/usr/bin/env python3
"""Builds Verma Soft, the site's heading face, from Schibsted Grotesk (SIL OFL 1.1). See README.md.

  python design/fonts/verma-soft/build.py              write the shipped file
  python design/fonts/verma-soft/build.py --out FILE   write it somewhere else, to compare
  python design/fonts/verma-soft/build.py --check      rebuild in memory and compare with the shipped file

The same inputs and versions always give the same bytes."""
import argparse, hashlib, io, math, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.basePen import decomposeQuadraticSegment
from fontTools.pens.ttGlyphPen import TTGlyphPen
import pathops

ROOT = Path(__file__).resolve().parents[3]
SRC = ROOT / 'node_modules/@fontsource-variable/schibsted-grotesk/files'
SHIPPED = ROOT / 'src/assets/fonts/VermaSoft.woff2'
# The exact files of @fontsource-variable/schibsted-grotesk 6.0.0 (Schibsted Grotesk 1.100).
SHA256 = {
    'latin': 'c3d28e415a65f0111b8450ec71ee2873b772c9f308b434c6238e6c5475399f70',
    'latin-ext': 'd723c38d7a6bb50c802f2427a1f265a30cdec6d44a27626be2cf800207e35c2d',
    'extra': '06781dbd9ad823cf9bd677fc5c0e8d96af970269da159423dacd270f28ff246e',
}

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('--wght', type=float, default=580)
ap.add_argument('--r', type=float, default=52, help='trim length at a 90 degree corner, units of 2048')
ap.add_argument('--out', type=Path, default=SHIPPED, help='file to write (default: the shipped one)')
ap.add_argument('--check', action='store_true', help='write nothing; fail if the shipped file differs')
ap.add_argument('--any-source', action='store_true', help='build from another version of Schibsted Grotesk')
a = ap.parse_args()
VERTEX_BOTTOM = {'V', 'v', 'W', 'w'}
VERTEX_TOP = {'A', 'Agrave', 'Aacute', 'Acircumflex', 'Atilde', 'Adieresis', 'Aring'}
OVERSHOOT = 22
CORNER_DEG = 25

def inst(sub):
    data = (SRC / f'schibsted-grotesk-{sub}-wght-normal.woff2').read_bytes()
    if hashlib.sha256(data).hexdigest() != SHA256[sub] and not a.any_source:
        sys.exit(f'{sub}: not the Schibsted Grotesk 6.0.0 file this cut was drawn from (--any-source to build anyway)')
    # recalcTimestamp=False keeps the source's modified date, so rebuilds are byte-identical.
    return instantiateVariableFont(TTFont(io.BytesIO(data), recalcTimestamp=False), {'wght': a.wght}, inplace=False)

def flat(gs, name):
    """Overlap-free contours as lists of (p0, ctrl|None, p1)."""
    p = pathops.Path(); gs[name].draw(p.getPen(glyphSet=gs)); p.simplify(fix_winding=True, keep_starting_points=False)
    rec = RecordingPen(); p.draw(rec)
    out, cur, pt, start = [], [], None, None
    for op, args in rec.value:
        if op == 'moveTo': cur, pt, start = [], args[0], args[0]
        elif op == 'lineTo':
            if args[0] != pt: cur.append((pt, None, args[0])); pt = args[0]
        elif op == 'qCurveTo':
            if args[-1] is None:                         # contour with no on-curve point
                o = args[:-1]; pt = start = ((o[-1][0]+o[0][0])/2, (o[-1][1]+o[0][1])/2); cur = []; args = (*o, start)
            for c, e in decomposeQuadraticSegment(args): cur.append((pt, c, e)); pt = e
        elif op == 'curveTo': sys.exit('cubic curve in ' + name)
        elif op in ('closePath', 'endPath'):
            if pt != start: cur.append((pt, None, start))
            if cur: out.append([(s[2], s[1], s[0]) for s in reversed(cur)])   # Skia winds the other way: fill on the right
    return out

sub_ = lambda p, q: (p[0]-q[0], p[1]-q[1])
def unit(v): l = math.hypot(*v) or 1; return (v[0]/l, v[1]/l)
def tan_in(s): return unit(sub_(s[2], s[1] if s[1] and s[1] != s[2] else s[0]))
def tan_out(s): return unit(sub_(s[1] if s[1] and s[1] != s[0] else s[2], s[0]))
lerp = lambda p, q, t: (p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t)
def at(s, t): return lerp(s[0], s[2], t) if not s[1] else lerp(lerp(s[0], s[1], t), lerp(s[1], s[2], t), t)
def seglen(s, n=24):
    if not s[1]: return math.dist(s[0], s[2])
    P = [at(s, i/n) for i in range(n+1)]; return sum(math.dist(P[i], P[i+1]) for i in range(n))
def split(s, t):
    m = at(s, t)
    if not s[1]: return (s[0], None, m), (m, None, s[2])
    return (s[0], lerp(s[0], s[1], t), m), (m, lerp(s[1], s[2], t), s[2])
def t_at(s, d):
    lo, hi = 0, 1
    for _ in range(24):
        mid = (lo+hi)/2
        if seglen(split(s, mid)[0]) < d: lo = mid
        else: hi = mid
    return (lo+hi)/2
def trim_start(run, d):
    run = list(run)
    while run and seglen(run[0]) <= d + 1 and len(run) > 1: d -= seglen(run.pop(0))
    if d > .5: run[0] = split(run[0], t_at(run[0], d))[1]
    return run
rev = lambda run: [(s[2], s[1], s[0]) for s in reversed(run)]
def trim_end(run, d): return rev(trim_start(rev(run), d))

def soften(contour, R, apex=None):
    """Round every convex corner. apex(p) -> True marks a flat vertex that becomes one continuous arc."""
    n = len(contour); corners = []
    for i in range(n):
        u, v = tan_in(contour[i-1]), tan_out(contour[i])
        ang = math.degrees(math.atan2(u[0]*v[1]-u[1]*v[0], u[0]*v[0]+u[1]*v[1]))
        if abs(ang) > CORNER_DEG: corners.append((i, ang))
    if not corners: return contour, 0
    runs = []
    for k, (i, ang) in enumerate(corners):
        j = corners[(k+1) % len(corners)][0]
        idx = [(i+m) % n for m in range(((j-i) % n) or n)]
        runs.append([contour[m] for m in idx])
    L = [sum(map(seglen, r)) for r in runs]
    want = []
    for k, (i, ang) in enumerate(corners):
        p = contour[i][0]
        if ang > 0: want.append(0)                       # concave: stay crisp
        elif apex and apex(p): want.append(1e4)          # full arc over the flat
        else: want.append(R * min(1.25, max(.55, math.tan(math.radians(-ang)/2)) ))
    m = len(corners); d_out, d_in = [0]*m, [0]*m
    for k in range(m):
        prev = (k-1) % m
        # share each run between its two corners; keep both trims of a corner equal so the arc is symmetric
        def cap(run, me, other): return L[run]*(.5 if want[me] >= 1e4 and want[other] >= 1e4 else .46 if want[other] else .8)
        t = min(want[k], cap(k, k, (k+1) % m), cap(prev, k, prev))
        d_out[k] = d_in[k] = t
    out = []
    for k in range(m):
        r = runs[k]; nxt = (k+1) % m; corner = contour[corners[nxt][0]][0]
        full = d_out[k] + d_in[nxt] > L[k] - 2
        if full:
            q = at(r[0], .5) if len(r) == 1 else r[len(r)//2][0]
            r = [(q, None, q)]
        else:
            if d_out[k]: r = trim_start(r, d_out[k])
            if d_in[nxt]: r = trim_end(r, d_in[nxt])
        out.append((r, corner if d_in[nxt] else None))
    res = []
    for k, (r, corner) in enumerate(out):
        res += [s for s in r if s[0] != s[2]]
        if corner:
            res.append((r[-1][2], corner, out[(k+1) % m][0][0][0]))
    return res, sum(1 for w in want if w)

def circle(cx, cy, r, n=8):
    k = r / math.cos(math.pi/n); P = lambda t, q: (cx+q*math.cos(t), cy-q*math.sin(t))   # clockwise
    return [(P(2*math.pi*i/n, r), P(2*math.pi*(i+.5)/n, k), P(2*math.pi*(i+1)/n, r)) for i in range(n)]

def bbox(c): xs = [p[0] for s in c for p in (s[0], s[2])]; ys = [p[1] for s in c for p in (s[0], s[2])]; return min(xs), min(ys), max(xs), max(ys)

def to_glyph(contours):
    pen = TTGlyphPen(None); q = lambda p: (round(p[0]), round(p[1]))
    for c in contours:
        pts = [(q(s[0]), None if s[1] is None else q(s[1]), q(s[2])) for s in c]
        pts = [s for s in pts if s[0] != s[2]]
        if len(pts) < 2: continue
        pen.moveTo(pts[0][0])
        for j, (p, c_, e) in enumerate(pts):
            if c_ is None:
                if j < len(pts)-1: pen.lineTo(e)
            else: pen.qCurveTo(c_, e)
        pen.closePath()
    return pen.glyph()

font = inst('latin'); gs = font.getGlyphSet()
order = font.getGlyphOrder(); shapes = {n: flat(gs, n) for n in order}
adv = {n: font['hmtx'][n][0] for n in order}
extra_cmap = {}
for sub, chars in (('latin-ext', '\u20b9'), ('extra', '\u2192\u2190')):
    f = inst(sub); g = f.getGlyphSet(); cm = f.getBestCmap()
    for ch in chars:
        if ord(ch) not in cm: sys.exit(f'{sub}: no U+{ord(ch):04X}')
        n = 'uni%04X' % ord(ch); shapes[n] = flat(g, cm[ord(ch)]); adv[n] = f['hmtx'][cm[ord(ch)]][0]; extra_cmap[ord(ch)] = n

report = {}; CAP = font['OS/2'].sCapHeight
for n, cs in shapes.items():
    new = []
    for c in cs:
        x0, y0, x1, y1 = bbox(c); w, h = x1-x0, y1-y0
        has_corner = any(abs(math.degrees(math.atan2(*(lambda u, v: (u[0]*v[1]-u[1]*v[0], u[0]*v[0]+u[1]*v[1]))(tan_in(c[i-1]), tan_out(c[i]))))) > CORNER_DEG for i in range(len(c)))
        area = sum(s[0][0]*s[2][1]-s[2][0]*s[0][1] for s in c)
        if not has_corner and area < 0 and 150 < w < 480 and abs(w-h) < 16:
            new.append(circle((x0+x1)/2, (y0+y1)/2, (w+h)/4)); report.setdefault('dot', []).append(n); continue
        apex = None
        if n in VERTEX_BOTTOM:
            mv = lambda p: (p[0], p[1]-OVERSHOOT) if p and abs(p[1]) < 1 else p
            c = [tuple(mv(p) for p in s) for s in c]; apex = lambda p: abs(p[1]+OVERSHOOT) < 1
        if n in VERTEX_TOP and h > 1300:
            top = CAP; mv = lambda p: (p[0], p[1]+OVERSHOOT) if p and abs(p[1]-top) < 1 else p
            c = [tuple(mv(p) for p in s) for s in c]; apex = lambda p: abs(p[1]-top-OVERSHOOT) < 1
        s, k = soften(c, a.r, apex); new.append(s)
        if k: report.setdefault('soft', set()).add(n)
        if apex: report.setdefault('apex', set()).add(n)
    shapes[n] = new

order = order + [n for n in extra_cmap.values()]
font.setGlyphOrder(order)
for n in order:
    font['glyf'].glyphs[n] = to_glyph(shapes[n])
font['glyf'].glyphOrder = order
for n in order:
    g = font['glyf'][n]; g.recalcBounds(font['glyf']); font['hmtx'].metrics[n] = (adv[n], getattr(g, 'xMin', 0) if g.numberOfContours else 0)
for t in font['cmap'].tables:
    if t.isUnicode(): t.cmap.update(extra_cmap)
for tag in ('prep', 'fpgm', 'cvt ', 'STAT', 'gvar', 'MVAR', 'HVAR'):
    if tag in font: del font[tag]

FAM, W = 'Verma Soft', int(a.wght)
nm = font['name']; old_copy = nm.getDebugName(0); nm.names = []
for i, s in {0: old_copy + '. Modifications: Verma Soft, 2026, a display cut derived from Schibsted Grotesk.', 1: FAM, 2: 'Regular', 3: f'1.000;VermaSoft-{W}', 4: FAM, 5: 'Version 1.000', 6: 'VermaSoft',
             10: 'Derived from Schibsted Grotesk 1.100 with softened terminals, rounded apexes and circular dots.',
             13: 'This Font Software is licensed under the SIL Open Font License, Version 1.1. This license is available with a FAQ at: https://openfontlicense.org', 14: 'https://openfontlicense.org'}.items():
    nm.setName(s, i, 3, 1, 0x409)
font['OS/2'].usWeightClass = W; font['head'].macStyle = 0; font['OS/2'].fsSelection = (font['OS/2'].fsSelection & ~0x21) | 0x40
print(len(order), 'glyphs; dots:', len(report.get('dot', [])), 'softened:', len(report['soft']), 'apexes:', ' '.join(sorted(report['apex'])))

font.flavor = 'woff2'
buf = io.BytesIO(); font.save(buf); data = buf.getvalue()
if a.check:
    same = SHIPPED.exists() and SHIPPED.read_bytes() == data
    print('same' if same else 'DIFFERENT', SHIPPED)
    sys.exit(0 if same else 1)
a.out.parent.mkdir(parents=True, exist_ok=True); a.out.write_bytes(data)
print(a.out, len(data), 'bytes')
