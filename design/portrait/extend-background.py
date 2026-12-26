"""Extends the portrait's yellow background into the white corners outside its circle.

    git show ae42949:src/assets/portrait.webp > original.webp
    python extend-background.py original.webp src/assets/portrait.webp

Needs Pillow, numpy and scipy. Only the white corners and the circle's antialiased edge change; the file is lossless so
every other pixel stays as it was.
"""

import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

src = Image.open(sys.argv[1])
a = np.asarray(src.convert("RGB")).astype(float)
h, w, _ = a.shape


def channels(fn):
    return np.dstack([fn(a[:, :, c]) for c in range(3)])


# Outside the circle: everything except the largest shape left once the near-white corners are removed.
light, _ = nd.label(a.min(2) > 200)
corners = np.isin(light, list({light[0, 0], light[0, -1], light[-1, 0], light[-1, -1]} - {0}))
shapes, _ = nd.label(~corners)
out = shapes != 1 + np.argmax(np.bincount(shapes.ravel())[1:])
d = nd.distance_transform_edt(~out)

# The fill: the clean yellow just inside the edge, averaged at three scales, with a trace of grain.
yellow = (a[:, :, 0] > 240) & (abs(a[:, :, 1] - 208) < 12) & (a[:, :, 2] < 80)
ring = nd.binary_erosion(yellow, iterations=3) & (d > 10) & (d < 26)
fill = np.empty_like(a)
fill[:] = a[ring].mean(0)
for s in (160, 80, 40):
    weight = nd.gaussian_filter(ring.astype(float), s)
    near = channels(lambda c: nd.gaussian_filter(c * ring, s) / np.maximum(weight, 1e-12))
    t = np.clip(weight / 0.02, 0, 1)[..., None]
    fill = near * t + fill * (1 - t)
fill = np.dstack([nd.gaussian_filter(fill[:, :, c], 12) for c in range(3)])
grain = nd.gaussian_filter(np.random.default_rng(1).standard_normal((h, w)), 0.9)
fill += (grain / grain.std())[..., None] * 0.35

# Where the edge is yellow, fade into the original over a few pixels.
beside_yellow = nd.binary_dilation(yellow & (d > 6) & (d < 30), iterations=8) & (d < 14)
drawn = (nd.minimum_filter(a[:, :, 0], 5) < 205) & (d > 0)
k = np.where(out, 1, np.clip((13 - d) / 7, 0, 1) * (beside_yellow & ~drawn))

# Where the edge is the shirt, swap only the white share of its antialiased pixels for yellow.
at = nd.distance_transform_edt(~((d > 6) & (d < 9)), return_indices=True)[1]
shirt = channels(lambda c: nd.uniform_filter(c, 3))[at[0], at[1]].mean(2)
white = 1 - np.clip((255 - a.mean(2)) / np.maximum(255 - shirt, 1), 0, 1)
white = np.where(white > 0.08, white, 0)[..., None]
edge = (d > 0) & (d <= 3) & (k < 1) & (shirt < 130)
r = np.where(edge[..., None], a - 255 * white + fill * white, a)
r = r * (1 - k[..., None]) + fill * k[..., None]

# The last light specks where the shoulder lines meet the edge.
speck = (d <= 9) & (r[:, :, 2] > 120) & (r.min(2) > 95) & (r[:, :, 0] > 150)
speck = nd.binary_dilation(speck) & (d <= 9) & (r.mean(2) > 75)
r = np.where(speck[..., None], fill, r)

image = Image.fromarray(np.clip(np.rint(r), 0, 255).astype("uint8"))
image.save(sys.argv[2], lossless=True, quality=100, method=6, icc_profile=src.info.get("icc_profile"))
