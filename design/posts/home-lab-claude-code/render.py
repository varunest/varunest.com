import bpy, math, sys, random
from mathutils import Vector

random.seed(4)
out, W, H, samples, view = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene


def lin(h):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1]


def mat(n, col, rough=0.5, metal=0, emit=0, bump=0, coat=0):
    m = bpy.data.materials.new(n)
    m.use_nodes = True
    nt = m.node_tree
    b = next(x for x in nt.nodes if x.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = lin(col)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = lin(col)
        b.inputs["Emission Strength"].default_value = emit
    if bump:
        t = nt.nodes.new("ShaderNodeTexNoise")
        t.inputs["Scale"].default_value = 260
        t.inputs["Detail"].default_value = 3
        u = nt.nodes.new("ShaderNodeBump")
        u.inputs["Strength"].default_value = bump
        u.inputs["Distance"].default_value = 0.004
        c = nt.nodes.new("ShaderNodeTexCoord")
        nt.links.new(c.outputs["Object"], t.inputs["Vector"])
        nt.links.new(t.outputs[0], u.inputs["Height"])
        nt.links.new(u.outputs[0], b.inputs["Normal"])
    return m


M = dict(
    body=mat("body", "#34393c", 0.4, 0.8, bump=0.25),
    tray=mat("tray", "#20292b", 0.5, 0.3, bump=0.25),
    slat=mat("slat", "#2c3638", 0.45, 0.5),
    hole=mat("hole", "#05080a", 0.9),
    chrome=mat("chrome", "#a9b1b2", 0.3, 1),
    gold=mat("gold", "#d9b25a", 0.3, 1),
    pcb=mat("pcb", "#0b5a50", 0.38, 0.0, coat=0.4),
    chip=mat("chip", "#14181a", 0.45),
    chip2=mat("chip2", "#23292b", 0.55),
    white=mat("white", "#e9ece8", 0.5),
    cream=mat("cream", "#d9d3c0", 0.6),
    cable=mat("cable", "#e8583a", 0.45),
    clear=mat("clear", "#c3cbc9", 0.25),
    led=mat("led", "#8ff0d8", 0.4, emit=5),
    ledw=mat("ledw", "#ffffff", 0.4, emit=3),
    rubber=mat("rubber", "#101415", 0.8),
    floor=mat("floor", "#d0ebe3", 0.75),
    silk=mat("silk", "#dfe9e6", 0.6),
    cap=mat("cap", "#a08a6a", 0.5),
    blue=mat("blue", "#1f6fc2", 0.5),
)


def par(o, p):
    if p:
        o.parent = p
    return o


def box(c, s, m, bev=0.0, p=None, seg=4, rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c)
    o = bpy.context.object
    o.scale = s
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if rot:
        o.rotation_euler = rot
    if bev:
        b = o.modifiers.new("b", "BEVEL")
        b.width = bev
        b.segments = seg
        b.limit_method = "ANGLE"
        for f in o.data.polygons:
            f.use_smooth = True
        w = o.modifiers.new("w", "WEIGHTED_NORMAL")
    o.data.materials.append(M[m])
    return par(o, p)


def cyl(c, r, d, m, rot=(0, 0, 0), p=None, bev=0, v=48):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, location=c, rotation=rot, vertices=v)
    o = bpy.context.object
    if bev:
        b = o.modifiers.new("b", "BEVEL")
        b.width = bev
        b.segments = 3
        b.limit_method = "ANGLE"
    for f in o.data.polygons:
        f.use_smooth = len(f.vertices) == 4
    o.data.materials.append(M[m])
    return par(o, p)


def empty(loc, rz):
    e = bpy.data.objects.new("e", None)
    S.collection.objects.link(e)
    e.location = loc
    e.rotation_euler = (0, 0, rz)
    return e


FR = (math.pi / 2, 0, 0)


def nas(loc, rz):
    e = empty(loc, rz)
    w, d, h = 2.57, 1.78, 1.78
    z = 0.06
    # shell: a sleeve around a recessed front
    t = 0.055
    box((0, 0, z + h - t / 2), (w, d, t), "body", 0.022, e)
    box((0, 0, z + t / 2), (w, d, t), "body", 0.022, e)
    for s in (-1, 1):
        box((s * (w / 2 - t / 2), 0, z + h / 2), (t, d, h), "body", 0.022, e)
    box((0, 0.06, z + h / 2), (w - 0.08, d - 0.14, h - 0.08), "tray", 0.01, e)
    f = -d / 2 + 0.02
    n = 4
    gap = 0.022
    iw = w - 2 * t - 0.05
    tw = (iw - gap * (n - 1)) / n
    th = 1.3
    tz = z + h - t - 0.03 - th / 2
    for i in range(n):
        x = -iw / 2 + tw / 2 + i * (tw + gap)
        # tray frame
        fr = 0.052
        box((x - tw / 2 + fr / 2, f + 0.03, tz - 0.075), (fr, 0.09, th - 0.33), "tray", 0.01, e)
        box((x + tw / 2 - fr / 2, f + 0.03, tz - 0.075), (fr, 0.09, th - 0.33), "tray", 0.01, e)
        box((x, f + 0.03, tz - th / 2 + 0.045), (tw, 0.09, 0.09), "tray", 0.01, e)
        box((x, f + 0.03, tz + th / 2 - 0.12), (tw, 0.09, 0.24), "tray", 0.01, e)
        box((x, f + 0.075, tz), (tw - 0.05, 0.02, th - 0.1), "hole", 0, e)
        k = 17
        z0 = tz - th / 2 + 0.09
        z1 = tz + th / 2 - 0.24
        for j in range(k):
            box((x, f + 0.035, z0 + (j + 0.5) * (z1 - z0) / k), (tw - 2 * fr + 0.01, 0.05, (z1 - z0) / k * 0.52), "slat", 0.005, e, 2)
        # latch
        box((x, f - 0.018, tz + th / 2 - 0.12), (tw * 0.56, 0.012, 0.085), "hole", 0.004, e, 2)
        box((x, f - 0.026, tz + th / 2 - 0.108), (tw * 0.5, 0.022, 0.05), "body", 0.008, e, 3)
        cyl((x + tw / 2 - 0.075, f - 0.017, tz - th / 2 + 0.045), 0.011, 0.012, "led", FR, e)
    bz = z + t + 0.13
    box((0, f + 0.03, bz), (iw, 0.09, 0.24), "body", 0.012, e)
    cyl((-iw / 2 + 0.16, f - 0.018, bz), 0.062, 0.02, "tray", FR, e, 0.005)
    cyl((-iw / 2 + 0.16, f - 0.028, bz), 0.05, 0.02, "body", FR, e, 0.005)
    cyl((-iw / 2 + 0.16, f - 0.04, bz), 0.009, 0.006, "ledw", FR, e)
    for i in range(3):
        cyl((-iw / 2 + 0.34 + i * 0.07, f - 0.017, bz), 0.009, 0.006, "led", FR, e)
    # ports at right: SD slot, usb-c, usb-a
    box((iw / 2 - 0.2, f - 0.012, bz), (0.17, 0.02, 0.075), "chrome", 0.006, e, 2)
    box((iw / 2 - 0.2, f - 0.02, bz), (0.15, 0.02, 0.055), "hole", 0, e)
    box((iw / 2 - 0.2, f - 0.024, bz + 0.012), (0.13, 0.018, 0.016), "white", 0, e)
    box((iw / 2 - 0.4, f - 0.012, bz), (0.105, 0.02, 0.042), "chrome", 0.02, e)
    box((iw / 2 - 0.4, f - 0.02, bz), (0.088, 0.02, 0.026), "hole", 0.012, e)
    box((iw / 2 - 0.64, f - 0.013, bz), (0.26, 0.02, 0.03), "hole", 0, e)
    for x in (-1, 1):
        for y in (-1, 1):
            cyl((x * (w / 2 - 0.24), y * (d / 2 - 0.2), 0.03), 0.11, 0.06, "rubber", (0, 0, 0), e, 0.01)
    return e


def pi(loc, rz):
    e = empty(loc, rz)
    w, d = 0.85, 0.56
    z = 0.13
    t = 0.014
    T = z + t / 2
    box((0, 0, z), (w, d, t), "pcb", 0.004, e, 2)
    for x in (-0.39, 0.19):
        for y in (-0.245, 0.245):
            cyl((x, y, T + 0.0005), 0.031, 0.002, "gold", (0, 0, 0), e)
            cyl((x, y, T + 0.006), 0.024, 0.014, "chrome", (0, 0, 0), e, 0.004)
            cyl((x, y, z / 2), 0.022, z, "chrome", (0, 0, 0), e, v=6)
    # GPIO
    gx = -0.1
    box((gx, 0.245, T + 0.0125), (0.508, 0.05, 0.025), "chip", 0.003, e, 2)
    for i in range(20):
        for j in (0, 1):
            box((gx - 0.2413 + i * 0.0254, 0.2323 + j * 0.0254, T + 0.045), (0.0064, 0.0064, 0.085), "gold", 0.001, e, 1)
    # soc, ram, rp1, pmic, wifi can
    box((-0.1, 0.0, T + 0.006), (0.17, 0.17, 0.012), "pcb", 0.002, e)
    box((-0.1, 0, T + 0.018), (0.145, 0.145, 0.016), "chrome", 0.006, e)
    box((0.055, 0.02, T + 0.007), (0.1, 0.13, 0.014), "chip", 0.002, e)
    box((0.2, -0.02, T + 0.006), (0.115, 0.115, 0.012), "chip", 0.002, e)
    box((-0.33, 0.11, T + 0.01), (0.12, 0.1, 0.02), "chrome", 0.006, e)
    box((-0.3, -0.08, T + 0.005), (0.06, 0.06, 0.01), "chip", 0.001, e)

    # usb stacks & ethernet at +x
    def usb(y, inner):
        box((0.36, y, T + 0.08), (0.175, 0.132, 0.156), "chrome", 0.006, e)
        for zz in (0.045, 0.115):
            box((0.447, y, T + zz), (0.006, 0.112, 0.052), "hole", 0, e)
            box((0.448, y, T + zz + 0.01), (0.008, 0.095, 0.016), inner, 0, e)

    usb(-0.005, "blue")
    usb(0.175, "chip2")
    box((0.345, -0.185, T + 0.0675), (0.21, 0.16, 0.135), "chrome", 0.006, e)
    box((0.45, -0.185, T + 0.062), (0.004, 0.12, 0.1), "hole", 0, e)
    # power, hdmi along -y
    box((-0.31, -0.255, T + 0.016), (0.09, 0.075, 0.032), "chrome", 0.014, e)
    box((-0.31, -0.293, T + 0.016), (0.07, 0.004, 0.017), "hole", 0.006, e)
    for x in (-0.165, -0.03):
        box((x, -0.255, T + 0.016), (0.068, 0.075, 0.032), "chrome", 0.005, e)
        box((x, -0.293, T + 0.016), (0.052, 0.004, 0.018), "hole", 0.003, e)
    for x in (0.06, 0.115):
        box((x, -0.17, T + 0.02), (0.03, 0.19, 0.04), "cream", 0.003, e)
        box((x + 0.012, -0.17, T + 0.041), (0.01, 0.19, 0.008), "chip", 0.001, e)
    box((-0.405, 0.0, T + 0.013), (0.03, 0.12, 0.026), "cream", 0.003, e)
    for _ in range(70):
        x, y = random.uniform(-0.38, 0.24), random.uniform(-0.2, 0.2)
        if any(
            abs(x - a) < b and abs(y - c) < f
            for a, b, c, f in (
                (-0.1, 0.1, 0, 0.1),
                (0.055, 0.06, 0.02, 0.075),
                (0.2, 0.065, -0.02, 0.065),
                (-0.33, 0.07, 0.11, 0.06),
                (-0.3, 0.04, -0.08, 0.04),
                (0.0875, 0.05, -0.17, 0.11),
                (-0.1, 0.27, 0.245, 0.035),
            )
        ):
            continue
        s = random.choice(((0.012, 0.006), (0.006, 0.012), (0.016, 0.009)))
        box((x, y, T + 0.003), (*s, 0.006), random.choice(("cap", "chip", "silk")), 0, e)
    for x, y, a, b in ((-0.1, 0.206, 0.5, 0.002), (-0.1, -0.092, 0.18, 0.002), (-0.1, 0.092, 0.18, 0.002), (0.2, 0.05, 0.12, 0.002)):
        box((x, y, T + 0.0004), (a, b, 0.001), "silk", 0, e)
    cyl((-0.385, -0.13, T + 0.004), 0.007, 0.006, "led", (0, 0, 0), e)
    return e


def cable(pts, r=0.028, m="cable"):
    c = bpy.data.curves.new("c", "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = r
    c.bevel_resolution = 8
    c.resolution_u = 32
    s = c.splines.new("NURBS")
    s.points.add(len(pts) - 1)
    for q, p in zip(s.points, pts):
        q.co = (*p, 1)
    s.use_endpoint_u = True
    s.order_u = 4
    o = bpy.data.objects.new("c", c)
    S.collection.objects.link(o)
    c.materials.append(M[m])
    return o


def plug(p, rz):
    e = empty(p, rz)
    box((0.09, 0, 0), (0.2, 0.116, 0.09), "clear", 0.01, e)
    box((0.24, 0, 0), (0.13, 0.09, 0.08), "cable", 0.02, e)
    return e


# seamless backdrop
v = []
f = []
R = 2.5
yb = 6
prof = [(-14, 0)] + [(yb + R * math.sin(a), R - R * math.cos(a)) for a in [i * math.pi / 2 / 24 for i in range(25)]] + [(yb + R, 16)]
for y, z in prof:
    v += [(-22, y, z), (22, y, z)]
for i in range(len(prof) - 1):
    f.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
m = bpy.data.meshes.new("bg")
m.from_pydata(v, [], f)
o = bpy.data.objects.new("bg", m)
S.collection.objects.link(o)
m.materials.append(M["floor"])
for q in m.polygons:
    q.use_smooth = True


def light(loc, tgt, size, power, col=(1, 1, 1), sy=None):
    l = bpy.data.lights.new("l", "AREA")
    l.energy = power
    l.size = size
    l.color = col
    if sy:
        l.shape = "RECTANGLE"
        l.size_y = sy
    o = bpy.data.objects.new("l", l)
    S.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


light((-4.5, -3.2, 5.2), (0, 0, 0.6), 3.2, 520, (1, 0.97, 0.93))
light((5.5, -2.5, 3.2), (0, 0, 0.7), 2.6, 130, (0.88, 0.96, 1))
light((1, 4.2, 5), (0, 0, 1), 4, 260)
light((0, -7, 2.2), (0, 0, 0.9), 5, 75, sy=1.2)
wd = bpy.data.worlds.new("w")
S.world = wd
wd.use_nodes = True
bg = next(n for n in wd.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs[0].default_value = lin("#e2f2ee")
bg.inputs[1].default_value = 0.62
cx, cy, cz, tx, ty, tz, lens = [float(a) for a in view.split(",")][:7]
who = sys.argv[6]
if "n" in who:
    nas((-0.62 if "p" in who else 0, 0, 0), math.radians(-17))
if "p" in who:
    P = (1.12, -1.75, 0) if "n" in who else (0, 0, 0)
    rz = math.radians(-20)
    pi(P, rz)
    a = Vector((math.cos(rz), math.sin(rz), 0))
    n = Vector((-a.y, a.x, 0))
    q = Vector(P) + a * 0.45 - n * 0.185
    q.z = 0.2
    if "n" in who:
        plug(q, rz)
        s = q + a * 0.3
        cable(
            [
                s,
                s + a * 0.18,
                s + a * 0.4 + Vector((0, 0.02, -0.12)),
                (2.75, -2.1, 0.03),
                (2.95, -1.0, 0.03),
                (2.4, 0.1, 0.03),
                (1.5, 0.75, 0.03),
                (0.6, 1.3, 0.1),
                (0.2, 1.3, 0.35),
            ]
        )
cam = bpy.data.cameras.new("c")
co = bpy.data.objects.new("c", cam)
S.collection.objects.link(co)
S.camera = co
co.location = (cx, cy, cz)
co.rotation_euler = (Vector((tx, ty, tz)) - Vector((cx, cy, cz))).to_track_quat("-Z", "Y").to_euler()
cam.lens = lens
import os

cam.shift_x = float(os.environ.get("SX", 0))
cam.shift_y = float(os.environ.get("SY", 0))
if os.environ.get("CUT"):
    bpy.data.objects["bg"].is_shadow_catcher = True
    S.render.film_transparent = True
cam.dof.use_dof = True
cam.dof.focus_distance = (Vector((tx, ty - 0.8, tz)) - co.location).length
cam.dof.aperture_fstop = 5.6 if "n" in who else 11
S.render.engine = "CYCLES"
C = S.cycles
C.device = "CPU"
C.samples = samples
C.use_adaptive_sampling = True
C.adaptive_threshold = 0.02
C.use_denoising = True
C.max_bounces = 6
S.render.resolution_x = W
S.render.resolution_y = H
S.render.filepath = out
S.render.image_settings.file_format = "PNG"
S.view_settings.view_transform = "AgX"
S.view_settings.look = "AgX - Medium High Contrast"
S.view_settings.exposure = 0.35
if len(sys.argv) > 7:
    S.view_settings.exposure = float(sys.argv[7])
bpy.ops.render.render(write_still=True)
