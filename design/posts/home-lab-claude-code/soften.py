"""Softens the shadow of a cut-out render towards its edges: python soften.py in.png out.png"""

import math
import sys

from PIL import Image, ImageChops, ImageFilter

image = Image.open(sys.argv[1]).convert("RGBA")
w, h = image.size
alpha = image.getchannel("A")

# An ellipse around the object: full shadow in the middle, none at the edge. Drawn small, then scaled up.
fade = Image.new("L", (w // 4, h // 4))
px = fade.load()
for y in range(h // 4):
    for x in range(w // 4):
        r = math.hypot((x * 4 - w / 2) / (w * 0.5), (y * 4 - h * 0.56) / (h * 0.46))
        px[x, y] = int(255 * 0.62 * max(0, min(1, (1 - r) / 0.45)))
shadow = ImageChops.multiply(alpha, fade.resize((w, h)))

# The object keeps its own alpha, including the soft pixels along its outline.
solid = alpha.point(lambda v: 255 if v >= 253 else 0).filter(ImageFilter.MaxFilter(3))
image.putalpha(Image.composite(alpha, shadow, solid))
image.save(sys.argv[2])
