# Miel d'Or: 3D jars and plants, rendered with Blender (Cycles, CPU).
#   blender -b -P scene.py -- <data dir> <out dir> <item,item,...> [quality 0..1] [threads]
# Items: jar:<honey>, or a plant name (see PROPS).
import bpy, math, random, sys, os, json
from mathutils import Vector, Matrix, Euler, noise

argv = sys.argv[sys.argv.index("--") + 1:]
DATA, OUT, ITEMS = argv[0], argv[1], argv[2].split(",")
Q = float(argv[3]) if len(argv) > 3 else 1.0
THREADS = int(argv[4]) if len(argv) > 4 else 4
HONEYS = json.load(open(os.path.join(DATA, "honeys.json")))
os.makedirs(OUT, exist_ok=True)


# ---------- helpers ----------
def lin(c):
    if isinstance(c, str):
        c = c.lstrip("#")
        c = [int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)]
        c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return tuple(c)


def mix(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(a[i] * (1 - t) + b[i] * t for i in range(3))


def smooth(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name, color=(0.8, 0.8, 0.8), rough=0.5, attr=False, **kw):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree.nodes
    b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*lin(color), 1)
    b.inputs["Roughness"].default_value = rough
    for k, v in kw.items():
        key = k.replace("_", " ")
        for i in b.inputs:
            if i.name.lower() == key.lower():
                i.default_value = v if not isinstance(v, str) else (*lin(v), 1)
    if attr:
        a = n.new("ShaderNodeVertexColor")
        a.layer_name = "Col"
        m.node_tree.links.new(a.outputs["Color"], b.inputs["Base Color"])
    return m


def leafmat(name, rough=0.42, trans=0.35, coat=0.0):
    """Vertex-coloured surface that also lets light through (leaves, petals)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    n, l = nt.nodes, nt.links
    b = n["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.15
    a = n.new("ShaderNodeVertexColor")
    a.layer_name = "Col"
    l.new(a.outputs["Color"], b.inputs["Base Color"])
    t = n.new("ShaderNodeBsdfTranslucent")
    l.new(a.outputs["Color"], t.inputs["Color"])
    mx = n.new("ShaderNodeMixShader")
    mx.inputs[0].default_value = trans
    l.new(b.outputs[0], mx.inputs[1])
    l.new(t.outputs[0], mx.inputs[2])
    l.new(mx.outputs[0], n["Material Output"].inputs["Surface"])
    return m


def mesh(name, verts, faces, material, cols=None, shade=True, sub=0, solid=0.0, parent=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    if cols:
        c = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
        for i, x in enumerate(cols):
            c.data[i].color = (*x, 1)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    if material:
        me.materials.append(material)
    if shade:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if solid:
        s = ob.modifiers.new("solid", "SOLIDIFY")
        s.thickness = solid
        s.offset = 0
    if sub:
        s = ob.modifiers.new("sub", "SUBSURF")
        s.levels = s.render_levels = sub
    if parent:
        ob.parent = parent
    return ob


def empty(name="grp", parent=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    e = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(e)
    e.location, e.rotation_euler, e.scale = loc, rot, (scale,) * 3
    e.parent = parent
    return e


def instance(ob, parent, loc, rot, scale=1.0):
    o = bpy.data.objects.new(ob.name, ob.data)
    for m in ob.modifiers:
        k = o.modifiers.new(m.name, m.type)
        for p in ("levels", "render_levels", "thickness", "offset"):
            if hasattr(m, p):
                setattr(k, p, getattr(m, p))
    bpy.context.collection.objects.link(o)
    o.parent, o.location, o.rotation_euler = parent, loc, rot
    o.scale = scale if isinstance(scale, tuple) else (scale,) * 3
    return o


def grid(nu, nv, f, name, material, **kw):
    """f(u, v) -> (Vector, colour) with u in 0..1 and v in -1..1"""
    vs, cs = [], []
    for i in range(nu + 1):
        for j in range(nv + 1):
            p, c = f(i / nu, j / nv * 2 - 1)
            vs.append(p)
            cs.append(c)
    fs = [(i * (nv + 1) + j, i * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j)
          for i in range(nu) for j in range(nv)]
    return mesh(name, vs, fs, material, cs, **kw)


def lathe(profile, seg, name, material, cols=None, **kw):
    vs, fs, cs = [], [], []
    for i, (r, z) in enumerate(profile):
        for s in range(seg):
            a = 2 * math.pi * s / seg
            vs.append((r * math.cos(a), r * math.sin(a), z))
            if cols:
                cs.append(cols(r, z, a))
    n = len(profile)
    for i in range(n - 1):
        for s in range(seg):
            t = (s + 1) % seg
            fs.append((i * seg + s, i * seg + t, (i + 1) * seg + t, (i + 1) * seg + s))
    return mesh(name, vs, fs, material, cs or None, **kw)


def tube(paths, radius, material, name="tube", parent=None, taper=True, res=3):
    """Many thin tubes in a single curve object. paths: list of point lists."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = res
    cu.use_fill_caps = True
    for pts in paths:
        s = cu.splines.new("NURBS")
        s.points.add(len(pts) - 1)
        for i, p in enumerate(pts):
            k = 1.0 if not taper else 1.0 - 0.55 * i / (len(pts) - 1)
            r = p[3] if len(p) > 3 else k
            s.points[i].co = (p[0], p[1], p[2], 1)
            s.points[i].radius = r
        s.order_u = min(4, len(pts))
        s.use_endpoint_u = True
    cu.materials.append(material)
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    o.parent = parent
    return o


def blob(r, name, material, seg=24, rings=14, f=None, cols=None, **kw):
    vs, fs, cs = [], [], []
    for i in range(rings + 1):
        th = math.pi * i / rings
        for s in range(seg):
            a = 2 * math.pi * s / seg
            d = Vector((math.sin(th) * math.cos(a), math.sin(th) * math.sin(a), math.cos(th)))
            vs.append(f(d) if f else d * r)
            if cols:
                cs.append(cols(d))
    for i in range(rings):
        for s in range(seg):
            t = (s + 1) % seg
            fs.append((i * seg + s, (i + 1) * seg + s, (i + 1) * seg + t, i * seg + t))
    return mesh(name, vs, fs, material, cs or None, **kw)


# ---------- light, camera, render ----------
def area(loc, target, size, power, color="#ffffff", sy=None):
    li = bpy.data.lights.new("a", "AREA")
    li.energy, li.color = power, lin(color)
    li.shape, li.size, li.size_y = "RECTANGLE", size, sy or size
    o = bpy.data.objects.new("a", li)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = False
    return o


def flag(loc, size, color=(0.02, 0.015, 0.01)):
    """Dark card beside the jar: gives the glass its dark edges."""
    m = mat("flag", color, 1)
    s = size
    o = mesh("flag", [(0, -s[0], -s[1]), (0, s[0], -s[1]), (0, s[0], s[1]), (0, -s[0], s[1])], [(0, 1, 2, 3)], m, shade=False)
    o.location = loc
    o.visible_camera = False
    o.visible_shadow = False
    o.visible_diffuse = False
    return o


def world(color, strength):
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    b = w.node_tree.nodes["Background"]
    b.inputs[0].default_value = (*color, 1)
    b.inputs[1].default_value = strength


def camera(loc, target, lens=85, ortho=None):
    c = bpy.data.cameras.new("c")
    c.lens = lens
    if ortho:
        c.type, c.ortho_scale = "ORTHO", ortho
    o = bpy.data.objects.new("c", c)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = o


def render(path, w, h, samples, look="AgX - Medium High Contrast", exposure=0.0):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.render.threads_mode, s.render.threads = "FIXED", THREADS
    s.cycles.samples = max(16, int(samples * Q))
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.02
    s.cycles.use_denoising = True
    s.cycles.denoiser = "OPENIMAGEDENOISE"
    s.cycles.max_bounces = 16
    s.cycles.transmission_bounces = 14
    s.cycles.transparent_max_bounces = 12
    s.cycles.volume_bounces = 0
    s.cycles.caustics_refractive = True
    s.cycles.sample_clamp_indirect = 6
    s.render.film_transparent = True
    s.cycles.film_transparent_glass = False
    s.render.resolution_x, s.render.resolution_y = int(w * math.sqrt(Q) if Q < 1 else w), int(h * math.sqrt(Q) if Q < 1 else h)
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = "Standard"
    s.view_settings.look = "None"
    s.view_settings.exposure = exposure
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("DONE", path, flush=True)


# ---------- the jar ----------
N = 288  # points around


def hexring(r, z, hexness, corner=0.12):
    """Rounded hexagon (flat side towards -Y) blending to a circle when hexness = 0."""
    out = []
    ap = r * math.cos(math.pi / 6)
    for i in range(N):
        a = 2 * math.pi * i / N - math.pi / 2
        # distance to a rounded hexagon along this direction
        k = (a + math.pi / 2 + math.pi / 6) % (math.pi / 3) - math.pi / 6
        flat = ap / math.cos(k)
        p = 26
        soft = ((1 / flat) ** p + (1 / (r * (1 - corner * 0.42))) ** p) ** (-1 / p)
        d = soft * hexness + r * 0.93 * (1 - hexness)
        out.append((d * math.cos(a), d * math.sin(a), z))
    return out


def loft(rings, name, material, cap_start=False, cap_end=False, uv=None, **kw):
    vs = [v for r in rings for v in r]
    fs = []
    for i in range(len(rings) - 1):
        for s in range(N):
            t = (s + 1) % N
            fs.append((i * N + s, i * N + t, (i + 1) * N + t, (i + 1) * N + s))
    if cap_start:
        fs.append(tuple(reversed(range(N))))
    if cap_end:
        fs.append(tuple(range((len(rings) - 1) * N, len(rings) * N)))
    return mesh(name, vs, fs, material, **kw)


def profile(offset):
    """(radius, z, hexness) of the jar wall, moved inwards by offset."""
    p = []
    R = 1.0 - offset
    for i in range(7):  # heel
        a = math.pi / 2 * i / 6
        p.append((R - 0.13 + 0.13 * math.sin(a), 0.13 - 0.13 * math.cos(a) + offset * 0.9 * (1 - i / 6), 1))
    for i in range(1, 9):
        p.append((R, 0.13 + (1.72 - 0.13) * i / 8, 1))
    for i in range(1, 12):  # shoulder: hexagon becomes round neck
        t = i / 11
        e = t * t * (3 - 2 * t)
        p.append((R + (0.80 - offset - R) * e, 1.72 + 0.27 * t, 1 - e))
    p.append((0.80 - offset, 2.28, 0))
    return p


def honeymat(h):
    m = bpy.data.materials.new("honey")
    m.use_nodes = True
    nt = m.node_tree
    n, l = nt.nodes, nt.links
    n.remove(n["Principled BSDF"])
    g = n.new("ShaderNodeBsdfGlass")
    g.inputs["IOR"].default_value = 1.49
    g.inputs["Roughness"].default_value = 0.0
    v = n.new("ShaderNodeVolumeAbsorption")
    # h["T"] = share of red, green and blue light left after 2 units of honey
    k = [-math.log(t) / 2 for t in h["T"]]
    d = max(k)
    v.inputs["Color"].default_value = (*[1 - x / d for x in k], 1)
    v.inputs["Density"].default_value = d
    l.new(g.outputs[0], n["Material Output"].inputs["Surface"])
    l.new(v.outputs[0], n["Material Output"].inputs["Volume"])
    return m


def build_jar(key, parent=None):
    h = HONEYS[key]
    grp = empty("jar", parent)
    glass = bpy.data.materials.new("glass")
    glass.use_nodes = True
    n = glass.node_tree.nodes
    n.remove(n["Principled BSDF"])
    g = n.new("ShaderNodeBsdfGlass")
    g.inputs["IOR"].default_value = 1.5
    g.inputs["Roughness"].default_value = 0
    glass.node_tree.links.new(g.outputs[0], n["Material Output"].inputs["Surface"])
    outer = [hexring(*p) for p in profile(0)]
    inner = [hexring(*p) for p in profile(0.055)]
    ob = loft(outer + list(reversed(inner)), "glass", glass, cap_start=True, cap_end=True, parent=grp)
    # honey: a hair larger than the inside of the glass, so there is no air gap
    lvl = 2.02
    rings = [p for p in profile(0.052) if p[1] < lvl]
    last = rings[-1]
    rings.append((0.80 - 0.052, lvl, 0))
    rings += [(0.70, lvl - 0.018, 0), (0.4, lvl - 0.024, 0), (0.1, lvl - 0.024, 0)]
    loft([hexring(*p) for p in rings], "honey", honeymat(h), cap_start=True, cap_end=True, parent=grp)
    # a few air bubbles under the surface
    rnd = random.Random(key)
    air = bpy.data.materials.new("air")
    air.use_nodes = True
    an = air.node_tree.nodes
    an.remove(an["Principled BSDF"])
    ag = an.new("ShaderNodeBsdfGlass")
    ag.inputs["IOR"].default_value = 1 / 1.49
    air.node_tree.links.new(ag.outputs[0], an["Material Output"].inputs["Surface"])
    bub = blob(1, "bub", air, 16, 10, parent=grp)
    bub.scale = (0.001,) * 3
    for _ in range(16):
        a, r = rnd.uniform(math.pi * 1.05, math.pi * 1.95), rnd.uniform(0.5, 0.74)
        instance(bub, grp, (r * math.cos(a), r * math.sin(a), rnd.uniform(1.62, 1.97)), (0, 0, 0), rnd.uniform(0.008, 0.024))
    # lid: gold, rounded edge, fine vertical knurling
    gold = mat("gold", "#E2A33A", 0.24, Metallic=1.0)
    prof = [(0.0, 2.44), (0.72, 2.44), (0.80, 2.435), (0.845, 2.415), (0.868, 2.38), (0.872, 2.34)]
    prof += [(0.872, 2.12), (0.885, 2.105), (0.885, 2.075), (0.87, 2.06), (0.84, 2.06), (0.84, 2.3)]
    seg = 240
    vs, fs = [], []
    for r, z in prof:
        for s in range(seg):
            a = 2 * math.pi * s / seg
            k = 0.0055 * math.cos(a * 60) if 2.1 < z < 2.36 and r > 0.86 else 0
            vs.append(((r + k) * math.cos(a), (r + k) * math.sin(a), z))
    for i in range(len(prof) - 1):
        for s in range(seg):
            t = (s + 1) % seg
            fs.append((i * seg + s, i * seg + t, (i + 1) * seg + t, (i + 1) * seg + s))
    lid = mesh("lid", vs, fs, gold, parent=grp)
    b = lid.modifiers.new("b", "BEVEL")
    b.width, b.segments, b.limit_method = 0.008, 2, "ANGLE"
    # paper label wrapped over the three visible faces
    pm = bpy.data.materials.new("label")
    pm.use_nodes = True
    pn = pm.node_tree.nodes
    tx = pn.new("ShaderNodeTexImage")
    tx.image = bpy.data.images.load(os.path.join(DATA, "labels", key + ".png"))
    pm.node_tree.links.new(tx.outputs[0], pn["Principled BSDF"].inputs["Base Color"])
    pn["Principled BSDF"].inputs["Roughness"].default_value = 0.62
    z0, z1 = 0.42, 1.50
    half = int(N * 0.25)
    ring = hexring(1.006, 0, 1)
    pts = [ring[(i) % N] for i in range(-half, half + 1)]
    # arc length along the ring, 0 at the middle of the front face
    acc = [0.0]
    for i in range(1, len(pts)):
        acc.append(acc[-1] + (Vector(pts[i]) - Vector(pts[i - 1])).length)
    mid = acc[half]
    vs, fs, uvs = [], [], []
    face = 1.0 * 1.0
    for z, v in ((z0, 0.0), (z1, 1.0)):
        for i, p in enumerate(pts):
            vs.append((p[0], p[1], z))
            uvs.append((0.5 + (acc[i] - mid) / (3 * face), v))
    k = len(pts)
    fs = [(i, i + 1, k + i + 1, k + i) for i in range(k - 1)]
    lab = mesh("label", vs, fs, pm, solid=0.006, parent=grp)
    uv = lab.data.uv_layers.new(name="UVMap")
    for poly in lab.data.polygons:
        for li in poly.loop_indices:
            uv.data[li].uv = uvs[lab.data.loops[li].vertex_index]
    return grp


def studio(bg, power=1.0, warm="#fff1dc"):
    """Bright soft backdrop behind the jar (seen only through the glass), darker on the sides."""
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    tc = n.new("ShaderNodeTexCoord")
    dot = n.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = (0, 0.985, 0.17)
    ramp = n.new("ShaderNodeValToRGB")
    e = ramp.color_ramp.elements
    c = lin(bg)
    e[0].position, e[0].color = 0.30, (*mix(c, (0, 0, 0), 0.34), 1)
    e[1].position, e[1].color = 0.97, (*[x * 1.12 for x in mix(c, (1, 1, 1), 0.80)], 1)
    m = e.new(0.72)
    m.color = (*mix(c, (1, 0.96, 0.88), 0.62), 1)
    mp = n.new("ShaderNodeMapRange")
    mp.inputs[1].default_value, mp.inputs[2].default_value = -1, 1
    l.new(tc.outputs["Generated"], dot.inputs[0])
    l.new(dot.outputs["Value"], mp.inputs[0])
    l.new(mp.outputs[0], ramp.inputs[0])
    l.new(ramp.outputs[0], n["Background"].inputs[0])
    n["Background"].inputs[1].default_value = 1.0
    area((-4.4, -4.4, 4.4), (0, 0, 1.1), 1.5, 190 * power, warm, 4.6)
    area((4.8, -2.2, 2.6), (0, 0, 1.1), 0.7, 70 * power, "#ffffff", 4.6)
    o = area((0.2, 4.6, 3.2), (0, 0, 1.3), 3.4, 160 * power, "#fff1d6", 2.0)
    o.visible_transmission = False
    area((0, -1.2, 7), (0, 0, 1), 2.4, 80 * power, "#ffffff")
    f = area((1.2, -7, 0.6), (0, 0, 0.9), 4.5, 215 * power, "#fff6ea", 3)  # front fill: keeps the label clean
    f.visible_glossy = f.visible_transmission = False


def jar_scene(key):
    reset()
    h = HONEYS[key]
    g = build_jar(key)
    g.rotation_euler = (0, 0, math.radians(13))
    studio(h["bg"])
    camera((0, -11.6, 2.05), (0, 0, 1.215), 126)
    render(os.path.join(OUT, f"jar-{key}.png"), 900, 1116, 110)


# ---------- plants ----------
def leaf(L, W, colA, colB, material, bend=0.25, fold=0.18, a=0.85, b=0.9, veins=9, three=False, wave=0.0, twist=0.0,
         edge=None, nu=54, nv=22, seed=0, parent=None, curve=0.0):
    A, B = lin(colA), lin(colB)
    E = lin(edge) if edge else None

    def f(u, v):
        w = W * (math.sin(math.pi * min(1, max(0, u)) ** a) ** b) + 0.004
        x = v * w
        mid = math.exp(-(v * 16) ** 2)
        if three:
            sv = math.exp(-((abs(v) - 0.48 * math.sin(math.pi * u) ** 0.4) * 20) ** 2)
        else:
            sv = (0.5 + 0.5 * math.cos((u * veins - abs(v) * 1.5) * 2 * math.pi)) ** 14
        z = fold * abs(x) - bend * u * u * L * 0.6 + bend * 0.25 * u * L
        z += wave * math.sin(u * 9 + seed) * abs(v) * w
        z -= 0.012 * L * mid + 0.004 * L * sv
        n = noise.noise(Vector((u * 5 + seed, v * 2, seed)))
        c = mix(A, B, max(mid * 0.9, sv * 0.35) + 0.22 * n)
        if E:
            c = mix(c, E, smooth(0.8, 1.0, abs(v)) * 0.7)
        y = u * L
        px = x + curve * u * u * L
        if twist:
            t = twist * u
            px, z = px * math.cos(t) - z * math.sin(t), px * math.sin(t) + z * math.cos(t)
        return Vector((px, y, z)), c

    return grid(nu, nv, f, "leaf", material, solid=0.008 * L, parent=parent)


def plant_light(scale=1.0):
    world((1, 1, 1), 0.55)
    area((-3.5, -3.0, 5.5), (0, 0, 0), 2.4, 330 * scale, "#fff3df")
    area((4.5, 0.5, 3.0), (0, 0, 0), 2.0, 120 * scale, "#ffffff", 3)
    area((0.5, 4.5, -1.5), (0, 0, 0), 3.0, 150 * scale, "#fff6e4")


def top_camera(size, tilt=0):
    camera((0, -12 * math.sin(tilt), 12 * math.cos(tilt)), (0, 0, 0), 85, ortho=size)


def plant(name, size, w, h, build, samples=72, tilt=0.35, light=1.0):
    reset()
    plant_light(light)
    root = empty("root")
    build(root)
    top_camera(size, tilt)
    render(os.path.join(OUT, f"{name}.png"), w, h, samples)


def jujube(parent, loc, rot, s, seed=0):
    red, dark, tan = lin("#8E2A12"), lin("#4A1108"), lin("#C98A3E")

    def f(d):
        r = 1 + 0.035 * noise.noise(d * 2.2 + Vector((seed, 0, 0))) + 0.012 * noise.noise(d * 9 + Vector((seed, 1, 0)))
        p = Vector((d.x * 0.72, d.y * 0.72, d.z * 0.94)) * r
        k = max(0, d.z - 0.93) / 0.07
        p.z -= 0.12 * k * k * (3 - 2 * k)
        return p

    def c(d):
        n = noise.noise(d * 3.1 + Vector((seed * 3, 0, 0)))
        s2 = noise.noise(d * 16 + Vector((seed, 4, 0)))
        x = mix(red, dark, 0.35 + 0.6 * n)
        x = mix(x, tan, smooth(0.35, 0.6, s2) * 0.4)
        return mix(x, tan, smooth(0.93, 1.0, d.z) * 0.8)

    m = mat("juj", rough=0.3, attr=True, Coat_Weight=0.55, Coat_Roughness=0.12, Subsurface_Weight=0.08)
    g = empty("juj", parent, loc, rot, s)
    blob(1, "jujube", m, 72, 44, f, c, parent=g)
    tube([[(0, 0, 0.78), (0.02, 0, 1.0), (0.1, 0.03, 1.25)]], 0.035, mat("st", "#7A5A2B", 0.7), parent=g)
    return g


def b_jujube_a(r):
    lm = leafmat("jl", 0.28, 0.25, 0.5)
    jujube(r, (-0.42, -0.25, 0.15), (0.5, 1.0, 0.4), 0.72, 1)
    jujube(r, (0.62, -0.42, 0.0), (0.9, -0.75, 0.2), 0.66, 5)
    for i, (x, y, rot, L) in enumerate([(-0.1, 0.45, 0.5, 1.5), (0.35, 0.35, -0.75, 1.35), (-0.45, 0.35, 1.55, 1.15)]):
        e = empty("e", r, (x, y, 0.25 - i * 0.12), (0.1, 0.1 * i, rot))
        leaf(L, L * 0.33, "#3E7A22", "#A9CF6C", lm, three=True, bend=0.28, seed=i, parent=e)
    tube([[(-0.2, 0.05, 0.5), (0.1, 0.45, 0.35), (0.3, 0.75, 0.2), (0.35, 1.25, 0.1)]], 0.04, mat("st2", "#6B4A25", 0.7), parent=r)


def b_jujube_b(r):
    jujube(r, (0, 0, 0), (0.75, 0.55, 0.2), 1.0, 9)


def b_jujube_c(r):
    e = empty("e", r, (0, -0.95, 0), (0.15, 0.25, 0.1))
    leaf(1.95, 0.62, "#4A8A28", "#B7D97A", leafmat("jl", 0.28, 0.3, 0.5), three=True, bend=0.3, parent=e)


def petal_flower(parent, n, L, W, colA, colB, material, tilt=0.25, a=0.8, b=0.7, cup=0.25, layers=1, jitter=0.06, seed=0, notch=0.0, bend=0.1):
    rnd = random.Random(seed)
    A, B = lin(colA), lin(colB)
    for k in range(layers):
        for i in range(n):
            def f(u, v, s=rnd.random() * 9):
                w = W * (math.sin(math.pi * min(1, 0.04 + u * 0.93) ** a) ** b)
                y = u * L * (1 - notch * (1 - abs(v)) * smooth(0.75, 1, u) * 0.4)
                z = cup * (v * v) * w - bend * u * u * L + 0.03 * L * math.sin(v * 7 + s) * u
                gr = 0.5 + 0.5 * math.cos(v * 22)
                c = mix(A, B, (1 - u) ** 2 * 0.9 + gr * 0.08)
                return Vector((v * w, y, z)), c
            ang = 2 * math.pi * (i + 0.5 * k) / n + rnd.uniform(-jitter, jitter)
            e = empty("pe", parent, (0, 0, 0.02 * k), (0, 0, 0))
            e.rotation_euler = (Matrix.Rotation(ang, 3, "Z") @ Matrix.Rotation(tilt + 0.16 * k + rnd.uniform(-jitter, jitter), 3, "X")).to_euler()
            grid(26, 12, f, "petal", material, solid=0.012 * L, parent=e)


def b_blossom(r, leaves=True):
    lm = leafmat("ol", 0.25, 0.2, 0.7)
    if leaves:
        for i, (rot, L) in enumerate([(2.2, 2.0), (-2.0, 1.85), (0.35, 1.75)]):
            e = empty("e", r, (0, 0, -0.35), (0.12, 0, rot))
            leaf(L, L * 0.27, "#1F5A2A", "#7DB35A", lm, bend=0.18, veins=10, seed=i, parent=e)
    pm = leafmat("op", 0.45, 0.3)
    petal_flower(r, 5, 1.05, 0.30, "#FFFFFF", "#F4F0DA", pm, tilt=0.5, a=0.9, b=0.6, cup=0.5, seed=3, bend=0.28)
    sm = mat("sta", "#FFFDF0", 0.5)
    ym = mat("ant", "#F0A81C", 0.6)
    ps, rnd = [], random.Random(4)
    ant = blob(1, "an", ym, 12, 8, parent=r)
    ant.scale = (0.001,) * 3
    for i in range(20):
        a = 2 * math.pi * i / 20
        x, y = math.cos(a), math.sin(a)
        t = rnd.uniform(0.2, 0.26)
        ps.append([(x * 0.12, y * 0.12, 0), (x * 0.16, y * 0.16, 0.25), (x * t, y * t, 0.52 + rnd.uniform(-0.05, 0.05))])
        instance(ant, r, ps[-1][-1], (rnd.random(), rnd.random(), 0), (0.032, 0.032, 0.062))
    tube(ps, 0.026, sm, parent=r)
    blob(0.1, "pistil", mat("pi", "#D9E08A", 0.4), 16, 10, parent=r).location = (0, 0, 0.6)


def b_orange_slice(r):
    import numpy as np
    n = 1024
    y, x = np.mgrid[-1:1:n * 1j, -1:1:n * 1j]
    rad, ang = np.hypot(x, y), np.arctan2(y, x)
    rng = np.random.default_rng(3)
    seg = 10
    k = (ang / (2 * np.pi) * seg + 0.13) % 1
    side = np.minimum(k, 1 - k) * 2 * np.pi / seg * rad
    pulp = np.stack([np.full_like(x, c) for c in lin("#FF7A0A")], -1)
    light = np.array(lin("#FFB04A"))
    # juice sacs: streaks that follow the radius
    s = np.sin(ang * 90 + 6 * np.sin(rad * 14)) * np.sin(rad * 24 + np.sin(ang * 34) * 3)
    pulp = pulp + (light - pulp) * (np.clip(s, 0, 1) * 0.6)[..., None]
    pith = np.array(lin("#FFE9BE"))
    rind = np.array(lin("#F4760C"))
    d = np.minimum(np.minimum(side - 0.012, 0.84 - rad), rad - 0.09)
    m = np.clip(d / 0.02 + 0.5, 0, 1)[..., None]
    col = pith * (1 - m) + pulp * m
    q = np.clip((rad - 0.925) / 0.02, 0, 1)[..., None]
    col = col * (1 - q) + rind * q
    img = bpy.data.images.new("slice", n, n, float_buffer=True)
    img.colorspace_settings.name = "Linear Rec.709"
    img.pixels.foreach_set(np.concatenate([col, np.ones((n, n, 1))], -1).astype("f").ravel())
    hgt = bpy.data.images.new("bump", n, n, float_buffer=True)
    hgt.colorspace_settings.name = "Non-Color"
    hh = (np.clip(d / 0.05, 0, 1) * 0.6 + np.clip(s, 0, 1) * 0.4 * m[..., 0])[..., None]
    hgt.pixels.foreach_set(np.concatenate([hh.repeat(3, -1), np.ones((n, n, 1))], -1).astype("f").ravel())
    mt = mat("slice", rough=0.22, Subsurface_Weight=0.35, Subsurface_Scale=0.12, Coat_Weight=0.5, Coat_Roughness=0.1)
    nt = mt.node_tree
    t1, t2 = nt.nodes.new("ShaderNodeTexImage"), nt.nodes.new("ShaderNodeTexImage")
    t1.image, t2.image = img, hgt
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.5
    bp.inputs["Distance"].default_value = 0.05
    b = nt.nodes["Principled BSDF"]
    nt.links.new(t1.outputs[0], b.inputs["Base Color"])
    nt.links.new(t2.outputs[0], bp.inputs["Height"])
    nt.links.new(bp.outputs[0], b.inputs["Normal"])
    g = empty("sl", r, (0, 0, 0), (0.35, 0.42, 0.3))
    prof = [(0.0, 0.11), (0.5, 0.11), (0.93, 0.11), (0.985, 0.09), (1.0, 0.05), (1.0, -0.05), (0.985, -0.09), (0.93, -0.11), (0, -0.11)]
    o = lathe(prof, 128, "slice", mt, parent=g)
    uv = o.data.uv_layers.new(name="UVMap")
    for li, lo in enumerate(o.data.loops):
        c = o.data.vertices[lo.vertex_index].co
        uv.data[li].uv = (c.x * 0.5 + 0.5, c.y * 0.5 + 0.5)


def b_petal(col, col2):
    def b(r):
        A, B = lin(col), lin(col2)
        g = empty("g", r, (0, -0.8, 0), (0.2, 0.35, 0.15))

        def f(u, v):
            w = 0.55 * (math.sin(math.pi * min(1, 0.05 + u * 0.92) ** 0.9) ** 0.65)
            z = 0.5 * v * v * w - 0.35 * u * u + 0.12 * math.sin(u * 4 + v)
            return Vector((v * w, u * 1.7, z)), mix(A, B, (1 - u) ** 2 + 0.08 * math.cos(v * 26))
        grid(40, 18, f, "petal", leafmat("p", 0.45, 0.35), solid=0.012, parent=g)
    return b


def b_euca_a(r):
    lm = leafmat("el", 0.5, 0.22)
    sm = mat("es", "#9A4A3A", 0.55)
    path = [(0.15, -1.7, 0), (0.0, -0.8, 0.08), (0.05, 0.1, 0.1), (0.35, 1.0, 0.05), (0.6, 1.6, 0)]
    tube([path], 0.045, sm, parent=r)
    rnd = random.Random(2)
    pts = [(-0.02, -1.15), (0.0, -0.6), (0.02, -0.05), (0.14, 0.45), (0.32, 0.92), (0.5, 1.32)]
    for i, (x, y) in enumerate(pts):
        L = 1.02 - i * 0.11
        for s in (1, -1):
            e = empty("e", r, (x, y, 0.08), (rnd.uniform(-0.1, 0.25), rnd.uniform(-0.25, 0.25), -s * rnd.uniform(1.0, 1.35) - 0.12))
            leaf(L, L * 0.43, "#5E9583", "#BFDCCB", lm, bend=rnd.uniform(0.05, 0.3), fold=0.12, a=0.8, b=0.62, veins=7, edge="#C08A78", seed=i * 2 + s, parent=e)
    e = empty("e", r, (0.6, 1.55, 0.02), (0.1, 0, -0.35))
    leaf(0.5, 0.17, "#7FB09B", "#CBE3D3", lm, parent=e)


def b_euca_b(r):
    e = empty("e", r, (-0.35, -1.25, 0), (0.1, 0.3, 0.05))
    leaf(2.6, 0.32, "#4F8B74", "#B5D6C2", leafmat("el", 0.45, 0.25), bend=0.12, fold=0.1, a=0.75, b=0.8, veins=16, curve=0.16, edge="#B9806C", parent=e)


def b_euca_c(r):
    """Eucalyptus flower: a woody cup and hundreds of cream filaments."""
    g = empty("g", r, (0, -0.35, 0), (-0.75, 0.2, 0))
    prof = [(0.0, -0.85), (0.1, -0.8), (0.2, -0.6), (0.36, -0.25), (0.4, 0.0), (0.34, 0.03), (0.2, 0.0), (0, -0.02)]
    lathe(prof, 48, "cup", mat("cup", "#6E9A6C", 0.5), parent=g)
    rnd = random.Random(7)
    ps, tips = [], []
    for i in range(330):
        a = rnd.uniform(0, 2 * math.pi)
        o = rnd.uniform(0.12, 1.18)
        L = rnd.uniform(0.85, 1.15)
        d = Vector((math.cos(a) * math.sin(o), math.sin(a) * math.sin(o), math.cos(o)))
        s = Vector((math.cos(a) * 0.32, math.sin(a) * 0.32, 0.0))
        m = s + Vector((d.x * 0.3, d.y * 0.3, 0.45)) * L
        e = s + d * L
        ps.append([tuple(s), tuple(m), tuple(e)])
        tips.append(e)
    tube(ps, 0.009, mat("fil", "#FFF8D8", 0.5), parent=g, res=1)
    an = blob(1, "an", mat("an", "#F3C93E", 0.6), 8, 6, parent=g)
    an.scale = (0.001,) * 3
    for t in tips:
        instance(an, g, t, (0, 0, 0), 0.022)


def lavender(parent, loc, rot, s, seed):
    rnd = random.Random(seed)
    g = empty("lav", parent, loc, rot, s)
    A, B = lin("#6A4BB5"), lin("#3D2A7A")
    cm = mat("cal", rough=0.6, attr=True, Sheen_Weight=0.4)
    bud = blob(1, "bud", cm, 14, 10, lambda d: Vector((d.x * (0.85 - 0.25 * d.z), d.y * (0.85 - 0.25 * d.z), d.z * 1.9)),
               lambda d: mix(A, B, 0.5 - 0.5 * d.z), parent=g)
    bud.scale = (0.001,) * 3
    pm = leafmat("lp", 0.5, 0.35)
    P, P2 = lin("#A68BEA"), lin("#7A5AD0")
    pet = grid(8, 6, lambda u, v: (Vector((v * 0.5 * math.sin(math.pi * (0.12 + 0.8 * u)) ** 0.6, u, -0.35 * u * u + 0.2 * v * v)), mix(P2, P, u)), "pt", pm, parent=g)
    pet.scale = (0.001,) * 3
    tube([[(0, 0, -2.2), (0.05, 0, -1), (0, 0.02, 0.2), (0.02, 0, 1.75)]], 0.035, mat("ls", "#6C9258", 0.6), parent=g)
    zs = [-0.35, 0.18, 0.42, 0.66, 0.88, 1.09, 1.28, 1.45, 1.6, 1.72]
    for i, z in enumerate(zs):
        n = 9 if i < 7 else 6
        R = 0.13 if i < 7 else 0.07
        for j in range(n):
            a = 2 * math.pi * (j + 0.5 * (i % 2)) / n + rnd.uniform(-0.15, 0.15)
            o = 0.85 - i * 0.055 + rnd.uniform(-0.1, 0.1)
            q = Euler((0, o, a), "XYZ")
            p = Vector((math.cos(a) * R, math.sin(a) * R, z + rnd.uniform(-0.03, 0.03)))
            k = rnd.uniform(0.062, 0.08) * (1 - 0.03 * i)
            instance(bud, g, p + Vector((math.cos(a), math.sin(a), 0.5)) * 0.06, q, k)
            if rnd.random() < 0.55:
                tip = p + Vector((math.cos(a) * math.sin(o), math.sin(a) * math.sin(o), math.cos(o))) * 0.25
                for w in range(4):
                    qq = Euler((0.5, 0, a - math.pi / 2 + (w - 1.5) * 0.8), "XYZ")
                    instance(pet, g, tip, qq, rnd.uniform(0.09, 0.13))
    lm = leafmat("ll", 0.6, 0.2)
    for s2 in (1, -1):
        e = empty("e", g, (0, 0, -1.55), (0, 0, 0))
        e.rotation_euler = (Matrix.Rotation(s2 * 0.5, 3, "Y") @ Matrix.Rotation(math.pi / 2, 3, "X")).to_euler()
        leaf(1.1, 0.055, "#7C9F74", "#B7CDA8", lm, bend=0.15, b=0.5, parent=e, nu=24, nv=6)
    return g


def b_lav_a(r):
    lavender(r, (-0.25, 0, 0.1), (math.radians(-90) + 0.12, 0, 0.14), 1.0, 1)
    lavender(r, (0.42, -0.35, -0.2), (math.radians(-90) - 0.05, 0, -0.26), 0.88, 2)


def b_lav_b(r):
    lavender(r, (0, 0.15, 0), (math.radians(-90) + 0.1, 0, -0.12), 1.0, 6)


def b_lav_c(r):
    pm = leafmat("lf", 0.45, 0.4)
    g = empty("g", r, (0, 0, 0), (0.35, 0.2, 0.4))
    petal_flower(g, 5, 1.0, 0.42, "#B49BF0", "#6B49C4", pm, tilt=0.35, a=0.95, b=0.55, cup=0.3, seed=8, notch=1.0)
    blob(0.16, "c", mat("cc", "#4A2F98", 0.6), 20, 12, parent=g).location = (0, 0, 0.06)


def b_thyme(r):
    rnd = random.Random(5)
    lm = leafmat("tl", 0.5, 0.2)
    pm = leafmat("tp", 0.5, 0.35)
    sm = mat("ts", "#8A5A3C", 0.7)
    P, P2 = lin("#F0B7DA"), lin("#C46BAA")
    pet = grid(8, 6, lambda u, v: (Vector((v * 0.5 * math.sin(math.pi * (0.12 + 0.8 * u)) ** 0.6, u, -0.3 * u * u + 0.2 * v * v)), mix(P2, P, u)), "pt", pm, parent=r)
    pet.scale = (0.001,) * 3
    lf = leaf(1, 0.27, "#4E7F45", "#A9C68A", lm, bend=0.2, nu=18, nv=8, veins=4, parent=r)
    lf.scale = (0.001,) * 3
    for (x0, lean, L, sd) in [(-0.1, -0.28, 3.1, 1), (0.05, 0.12, 3.3, 2), (0.15, 0.5, 2.6, 3)]:
        path = [(x0 * 0.5 + lean * t * t * L * 0.5, -1.6 + t * L, 0.1 * math.sin(t * 5 + sd)) for t in [i / 7 for i in range(8)]]
        tube([path], 0.03, sm, parent=r)
        steps = 15
        for i in range(2, steps):
            t = i / steps
            j = t * 7
            k = int(j)
            p = Vector(path[k]).lerp(Vector(path[min(7, k + 1)]), j - k)
            sz = 0.36 * (1 - 0.45 * t)
            tw = (i % 2) * math.pi / 2
            for s in (0, math.pi):
                e = Euler((0.35, tw * 0.6, (math.pi / 2 - 0.55) * (1 if s else -1) - lean * 0.6), "XYZ")
                instance(lf, r, p, e, sz)
            if t > 0.62:
                for _ in range(4):
                    c = p + Vector((rnd.uniform(-0.2, 0.2), rnd.uniform(-0.08, 0.1), rnd.uniform(0.05, 0.25)))
                    a0, sc = rnd.uniform(0, 6), rnd.uniform(0.1, 0.15)
                    tl = Euler((rnd.uniform(-0.5, 0.5), rnd.uniform(-0.6, 0.6), 0))
                    for w in range(5):
                        q = tl.to_matrix() @ Euler((0.35, 0, a0 + w * 2 * math.pi / 5)).to_matrix()
                        instance(pet, r, c, q.to_euler(), sc)


def b_thistle(r):
    g = empty("g", r, (0, -0.3, 0), (math.radians(-90) + 0.35, 0.05, 0.1))
    rnd = random.Random(9)
    A, B = lin("#5E8B5A"), lin("#A7C48E")
    bm = mat("tb", "#4F7A50", 0.6)
    blob(1, "bulb", bm, 40, 24, lambda d: Vector((d.x * 0.62, d.y * 0.62, d.z * 0.66)), parent=g)
    lm = leafmat("th", 0.5, 0.15)
    sc = grid(10, 6, lambda u, v: (Vector((v * 0.5 * (1 - u) ** 0.8, u, 0.35 * u * u + 0.12 * (1 - v * v))), mix(A, B, u * 0.7 + 0.3 * abs(v))), "sc", lm, solid=0.03, parent=g)
    sc.scale = (0.001,) * 3
    for i in range(150):
        z = 0.72 - 1.55 * i / 150
        rr = math.sqrt(max(0, 1 - z * z))
        a = i * 2.39996
        d = Vector((rr * math.cos(a), rr * math.sin(a), z))
        p = Vector((d.x * 0.62, d.y * 0.62, d.z * 0.66))
        up = (Vector((0, 0, 1)) - d * d.z).normalized()
        side = up.cross(d).normalized()
        M = Matrix((side, up, d)).transposed()
        instance(sc, g, p * 0.99, (M @ Euler((0.3, 0, 0)).to_matrix()).to_euler(), 0.24 + 0.05 * rnd.random())
    ps = []
    for i in range(620):
        a, q = rnd.uniform(0, 2 * math.pi), math.sqrt(rnd.random())
        s = Vector((math.cos(a) * 0.4 * q, math.sin(a) * 0.4 * q, 0.42))
        o = q * 0.95 + rnd.uniform(-0.12, 0.12)
        L = rnd.uniform(0.95, 1.2)
        d = Vector((math.cos(a) * math.sin(o), math.sin(a) * math.sin(o), math.cos(o)))
        ps.append([tuple(s), tuple(s + Vector((d.x * 0.25, d.y * 0.25, 0.5)) * L), tuple(s + d * L * 1.05)])
    tube(ps[:310], 0.013, mat("tf1", "#C158C9", 0.5, Sheen_Weight=0.3), parent=g, res=1)
    tube(ps[310:], 0.013, mat("tf2", "#8E3FB4", 0.5, Sheen_Weight=0.3), parent=g, res=1)
    tube([[(0, 0, -0.6), (0.03, 0, -1.2), (0.12, 0.05, -2.1)]], 0.075, mat("ts2", "#6E935F", 0.6), parent=g, taper=False)


def daisy(parent, loc, rot, s, seed, colA="#FFFFFF", colB="#EDEBDD", n=19, W=0.17, ctr="#F6B21A"):
    g = empty("d", parent, loc, rot, s)
    petal_flower(g, n, 1.12, W, colA, colB, leafmat("dp", 0.5, 0.35), tilt=0.12, a=0.72, b=0.5, cup=0.35, layers=2, jitter=0.07, seed=seed, bend=0.12)
    cm = mat("dc", ctr, 0.6)
    k = blob(1, "k", cm, 10, 7, parent=g)
    k.scale = (0.001,) * 3
    for i in range(230):
        q = math.sqrt(i / 230)
        a = i * 2.39996
        instance(k, g, (q * 0.36 * math.cos(a), q * 0.36 * math.sin(a), 0.07 + 0.13 * (1 - q * q)), (0, 0, 0), 0.03 + 0.008 * q)
    return g


def b_daisy(r):
    daisy(r, (0, 0, 0), (0.25, 0.3, 0.1), 1.0, 3)


def b_poppy(r):
    A, D = lin("#E8331F"), lin("#A3140F")
    K = lin("#1C0B12")
    pm = leafmat("pp", 0.45, 0.45)
    g = empty("g", r, (0, 0, 0), (0.2, -0.28, 0.2))
    for i in range(4):
        def f(u, v, s=i * 3.7):
            w = 0.98 * math.sin(math.pi * min(1, 0.03 + 0.72 * u)) ** 0.75
            cr = 0.05 * noise.noise(Vector((v * 6, u * 3, s))) + 0.035 * math.sin(v * 19 + s) * u
            y = u * 1.18 * (1 - 0.2 * v * v * u)
            z = 0.42 * v * v * w * u + 0.55 * u * u * 0.6 + cr * (0.3 + u)
            c = mix(A, D, 0.45 * (0.5 + 0.5 * math.cos(v * 38 + s)) * (1 - u * 0.6))
            return Vector((v * w, y, z)), mix(K, c, smooth(0.16, 0.36, u))
        e = empty("e", g, (0, 0, 0.05 * (i % 2)), (0, 0, 0))
        e.rotation_euler = (Matrix.Rotation(i * math.pi / 2 + 0.1, 3, "Z") @ Matrix.Rotation(0.12 + 0.2 * (i % 2), 3, "X")).to_euler()
        grid(44, 40, f, "pet", pm, solid=0.008, parent=e)
    lathe([(0, 0.02), (0.13, 0.05), (0.17, 0.2), (0.15, 0.3), (0.19, 0.33), (0.0, 0.37)], 24, "pod", mat("pod", "#8AA05A", 0.5), parent=g)
    rnd = random.Random(3)
    an = blob(1, "an", mat("anb", "#22101E", 0.5), 8, 6, parent=g)
    an.scale = (0.001,) * 3
    ps = []
    for i in range(90):
        a, q = rnd.uniform(0, 6.283), rnd.uniform(0.26, 0.46)
        t = (math.cos(a) * q, math.sin(a) * q, rnd.uniform(0.2, 0.34))
        ps.append([(math.cos(a) * 0.12, math.sin(a) * 0.12, 0.05), (math.cos(a) * q * 0.8, math.sin(a) * q * 0.8, 0.14), t])
        instance(an, g, t, (0, 0, 0), (0.024, 0.024, 0.032))
    tube(ps, 0.007, mat("fl", "#2A1420", 0.5), parent=g, res=1)


def b_blueflower(r):
    g = empty("g", r, (0, 0, 0), (0.3, 0.25, 0.3))
    petal_flower(g, 11, 1.1, 0.34, "#5A7BF0", "#3A2FB5", leafmat("bp", 0.45, 0.35), tilt=0.3, a=1.35, b=0.75, cup=0.6, layers=2, jitter=0.14, seed=5, notch=1.4)
    rnd = random.Random(8)
    ps = [[(math.cos(a) * 0.08, math.sin(a) * 0.08, 0), (math.cos(a) * q * 0.6, math.sin(a) * q * 0.6, 0.25), (math.cos(a) * q, math.sin(a) * q, 0.45)]
          for a, q in [(rnd.uniform(0, 6.283), rnd.uniform(0.05, 0.3)) for _ in range(60)]]
    tube(ps, 0.018, mat("bs", "#7A3FC0", 0.5), parent=g, res=1)


PROPS = {  # name: (frame size, width px, height px, builder)
    "jujubier-a": (3.5, 620, 620, b_jujube_a), "jujubier-b": (2.4, 420, 420, b_jujube_b), "jujubier-c": (2.4, 420, 420, b_jujube_c),
    "oranger-a": (4.2, 640, 640, b_blossom), "oranger-b": (2.3, 520, 520, b_orange_slice), "oranger-c": (2.1, 380, 380, b_petal("#FFFFFF", "#F6E7C4")),
    "eucalyptus-a": (4.0, 640, 640, b_euca_a), "eucalyptus-b": (3.0, 520, 520, b_euca_b), "eucalyptus-c": (2.7, 480, 480, b_euca_c),
    "lavande-a": (4.5, 660, 660, b_lav_a), "lavande-b": (4.6, 600, 600, b_lav_b), "lavande-c": (2.5, 380, 380, b_lav_c),
    "montagne-a": (3.9, 640, 640, b_thyme), "montagne-b": (3.6, 560, 560, b_thistle), "montagne-c": (2.6, 420, 420, b_daisy),
    "fleurs-a": (2.8, 560, 560, b_poppy), "fleurs-b": (2.6, 520, 520, b_daisy), "fleurs-c": (2.7, 460, 460, b_blueflower),
}

for it in ITEMS:
    if it.startswith("jar:"):
        jar_scene(it[4:])
    elif it in PROPS:
        s, w, h, fn = PROPS[it]
        plant(it, s, w, h, fn)
