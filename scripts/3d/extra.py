# Honeycomb, dipper, gift box, honey "gems" and the bee. Same arguments as scene.py.
import os, sys
exec(open(os.path.join(sys.argv[sys.argv.index("--") + 1], "scene.py")).read())
AMBER = {"T": [.93, .44, .015]}


def comb(parent, cells, r=0.36, depth=0.62, seed=1, honey=AMBER):
    rnd = random.Random(seed)
    wax = mat("wax", "#E8A233", 0.42, Subsurface_Weight=0.7, Subsurface_Scale=0.25, Subsurface_Radius=(1.0, 0.45, 0.12), Coat_Weight=0.25)
    hm = mat("hf", "#E07C06", 0.08, Subsurface_Weight=0.55, Subsurface_Scale=0.3, Subsurface_Radius=(1.0, 0.4, 0.05), Coat_Weight=1.0, Coat_Roughness=0.04)
    vs, fs, hv, hf = [], [], [], []
    M = 24
    def ring(cx, cy, rad, z, rnds):
        out = []
        for i in range(M):
            a = 2 * math.pi * i / M
            k = (a + math.pi / 6) % (math.pi / 3) - math.pi / 6
            d = rad * math.cos(math.pi / 6) / math.cos(k)
            d = d * (1 - rnds) + rad * 0.93 * rnds
            out.append((cx + d * math.cos(a), cy + d * math.sin(a), z))
        return out
    for (cx, cy) in cells:
        t = rnd.uniform(-0.03, 0.03)
        b = len(vs)
        # outer wall, rounded lip, inner wall
        for rr, z, q in ((r * 0.998, -depth, 0), (r * 0.998, t - 0.03, 0), (r * 0.975, t + 0.012, 0), (r * 0.91, t + 0.02, 0.1), (r * 0.865, t - 0.01, 0.2), (r * 0.85, -depth * 0.8, 0.25)):
            vs += ring(cx, cy, rr, z, q)
        for i in range(5):
            for s in range(M):
                fs.append((b + i * M + s, b + i * M + (s + 1) % M, b + (i + 1) * M + (s + 1) % M, b + (i + 1) * M + s))
        fs.append(tuple(b + s for s in reversed(range(M))))
        if rnd.random() < 0.94:
            lv = t - rnd.uniform(0.02, 0.07)
            b = len(hv)
            prof = [(r * 0.845, -depth * 0.78), (r * 0.862, lv), (r * 0.72, lv + 0.035), (r * 0.4, lv + 0.055), (r * 0.08, lv + 0.06)]
            for rr, z in prof:
                hv += ring(cx, cy, rr, z, 0.35)
            for i in range(len(prof) - 1):
                for s in range(M):
                    hf.append((b + i * M + s, b + i * M + (s + 1) % M, b + (i + 1) * M + (s + 1) % M, b + (i + 1) * M + s))
            hf.append(tuple(b + s for s in reversed(range(M))))
            hf.append(tuple(b + (len(prof) - 1) * M + s for s in range(M)))
    mesh("wax", vs, fs, wax, parent=parent)
    mesh("fill", hv, hf, hm, parent=parent)


def drip(parent, x, y, z, w, L, m, seed=0):
    """A thread of honey hanging down, with a drop at the end."""
    prof = [(0.0004, 0)]  # closed at the top, or the honey has no colour
    for i in range(40):
        t = i / 39
        neck = w * (1 - smooth(0, 0.35, t)) + w * 0.30
        drop = w * 0.62 * math.exp(-((t - 0.86) / 0.10) ** 2)
        r = (neck * (1 - smooth(0.9, 1.0, t)) + drop) * math.sqrt(max(0, 1 - max(0, (t - 0.9) / 0.1) ** 2)) + 0.0005
        prof.append((r, -L * t))
    o = lathe(prof[::-1], 32, "drip", mat("hd", "#EFA023", 0.07, Subsurface_Weight=0.35, Subsurface_Scale=0.12, Subsurface_Radius=(1.0, 0.7, 0.2), Coat_Weight=1.0, Coat_Roughness=0.03), parent=parent)
    o.location = (x, y, z)
    return o


def soft_world(a=(1, 0.97, 0.92), s=0.8):
    world(a, s)


def b_rayon():
    reset()
    r = 0.36
    cells = []
    for i in range(-6, 7):
        for j in range(-5, 6):
            x, y = i * r * 1.5, (j + 0.5 * (i % 2)) * r * math.sqrt(3)
            if (x / 1.85) ** 2 + (y / 1.35) ** 2 < 1 + 0.35 * noise.noise(Vector((x * 1.3, y * 1.3, 2))):
                cells.append((x, y))
    g = empty("g", None, (0, 0, 0), (math.radians(52), 0, math.radians(-10)))
    comb(g, cells)
    h = honeymat({"T": [t ** 20 for t in AMBER["T"]]})
    for x, y, z, w, L in ((-0.75, -0.55, -0.55, 0.12, 0.85), (0.35, -0.62, -0.72, 0.15, 1.05), (1.05, -0.45, -0.45, 0.09, 0.6)):
        drip(None, x, y, z, w, L, h)
    studio("#FFC94A", 1.15)
    camera((0, -12, 1.6), (0, 0, -0.28), 85, ortho=4.5)
    render(os.path.join(OUT, "rayon.png"), 1000, 910, 110)


def b_dipper():
    reset()
    g = empty("g", None, (0, 0, 0), (0, math.radians(-34), 0))
    wood = mat("wood", "#C98B4B", 0.5)
    prof = [(0, -1.02), (0.2, -1.0), (0.34, -0.9)]
    for i in range(7):
        z = -0.86 + i * 0.2
        R = 0.52 - 0.10 * abs(i - 3) / 3
        prof += [(R - 0.05, z), (R, z + 0.03), (R, z + 0.08), (R - 0.05, z + 0.11), (0.26, z + 0.125), (0.26, z + 0.18)]
    prof += [(0.2, 0.62), (0.12, 0.72), (0.105, 1.2), (0.1, 3.6), (0.15, 3.7), (0.15, 3.85), (0.06, 3.95), (0, 3.96)]
    lathe(prof, 96, "wood", wood, parent=g)
    # coat of honey: a smooth shell over the head
    h = honeymat({"T": [t ** 0.45 for t in AMBER["T"]]})
    def cf(d):
        n = 0.035 * noise.noise(d * 2.4)
        a = 0.012 * math.cos(d.z * 24)
        return Vector((d.x * (0.565 + n + a), d.y * (0.565 + n + a), -0.27 + d.z * (0.86 + n)))
    blob(1, "coat", h, 96, 90, cf, parent=g)
    bottom = g.matrix_basis @ Vector((0, 0, -1.02))
    b = Matrix.Rotation(math.radians(-34), 3, "Y") @ Vector((0, 0, -0.95))
    drip(None, b.x + 0.02, b.y, b.z + 0.26, 0.17, 1.72, honeymat({"T": [t ** 11 for t in AMBER["T"]]}))
    studio("#F3A82F", 1.1)
    camera((0, -12, 1.2), (-0.55, 0, 0.45), 85, ortho=6.0)
    render(os.path.join(OUT, "cuillere.png"), 860, 1032, 110)


def b_gem(key):
    reset()
    prof = []
    for i in range(13):
        a = math.pi / 2 * i / 12
        prof.append((0.72 + 0.26 * math.sin(a), -0.26 * math.cos(a)))
    for i in range(1, 13):
        a = math.pi / 2 * i / 12
        prof.append((0.72 + 0.26 * math.cos(a), 0.26 * math.sin(a)))
    prof += [(0.4, 0.285), (0.05, 0.29)]
    prof = [(0.05, -0.27), (0.4, -0.265)] + prof
    h = dict(HONEYS[key])
    h["T"] = [t ** 4.2 for t in h["T"]]  # thinner piece: stronger tint so the shade stays true
    loft([hexring(r, z, 1, 0.26) for r, z in prof], "gem", honeymat(h), cap_start=True, cap_end=True).rotation_euler = (0, 0, 0)
    world((1, 1, 1), 0.55)
    # light card under the piece: bright in the middle, so the honey glows from inside
    card = bpy.data.materials.new("card")
    card.use_nodes = True
    n, l = card.node_tree.nodes, card.node_tree.links
    n.remove(n["Principled BSDF"])
    tc, gr, rp, em = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeTexGradient"), n.new("ShaderNodeValToRGB"), n.new("ShaderNodeEmission")
    gr.gradient_type = "SPHERICAL"
    rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = (0.30, 0.27, 0.24, 1), (1, 1, 1, 1)
    rp.color_ramp.elements[1].position = 0.75
    em.inputs[1].default_value = 1.35
    l.new(tc.outputs["Object"], gr.inputs[0]); l.new(gr.outputs[0], rp.inputs[0]); l.new(rp.outputs[0], em.inputs[0]); l.new(em.outputs[0], n["Material Output"].inputs["Surface"])
    c = mesh("card", [(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [(0, 1, 2, 3)], card, shade=False)
    c.scale, c.location, c.visible_camera = (1.7, 1.7, 1), (0.15, -0.2, -1.0), False
    area((-3, 3.2, 5), (0, 0, 0), 1.2, 160, "#ffffff", 2.6)
    area((3.4, -2, 4), (0, 0, 0), 0.6, 60, "#ffffff", 2.4)
    top_camera(2.12, 0.0)
    render(os.path.join(OUT, f"gem-{key}.png"), 400, 400, 90)


def b_coffret():
    reset()
    for i, k in enumerate(("jujubier", "lavande", "oranger")):
        j = build_jar(k)
        j.location = ((i - 1) * 2.02, 0.1 if i != 1 else 0, 0.08)
        j.rotation_euler = (0, 0, math.radians((-9, 4, 15)[i]))
    kraft = mat("kraft", "#8A2F1B", 0.7)
    ivory = mat("ivory", "#FFF1D6", 0.6)
    W, Dp, Hh, t = 3.22, 1.12, 0.40, 0.05
    def box(x0, x1, y0, y1, z0, z1, m):
        v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
        f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        o = mesh("box", v, f, m, shade=False)
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments = 0.018, 3
    box(-W, W, -Dp, Dp, -0.02, 0.05, kraft)
    box(-W, W, -Dp - t, -Dp + t, -0.02, Hh, kraft)
    box(-W, W, Dp - t, Dp + t, -0.02, Hh, kraft)
    box(-W - t, -W + t, -Dp, Dp, -0.02, Hh, kraft)
    box(W - t, W + t, -Dp, Dp, -0.02, Hh, kraft)
    studio("#D9674A", 1.25)
    camera((0, -16, 3.0), (0, 0, 1.02), 79)
    render(os.path.join(OUT, "coffret.png"), 1240, 628, 110)


def b_bee(yaws):
    reset()
    bee_dir = os.path.join(os.path.dirname(DATA.rstrip("/")), "bee-dl")
    bpy.ops.import_scene.gltf(filepath=os.path.join(bee_dir, "bee.glb"))
    obs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]
    lo = Vector([min(p[i] for p in pts) for i in range(3)])
    hi = Vector([max(p[i] for p in pts) for i in range(3)])
    size = max(hi - lo)
    root = empty("bee")
    tops = [o for o in bpy.context.scene.objects if o.parent is None and o is not root]
    fit = empty("fit", root)
    for o in tops:
        o.parent = fit
    fit.scale = (1 / size,) * 3
    fit.location = -(lo + hi) / 2 / size
    half = (hi - lo) / 2 / size
    print("BEE half", tuple(half), "faces", sum(len(o.data.polygons) for o in obs))
    w = bpy.data.materials.new("wing")
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    n.remove(n["Principled BSDF"])
    tx = n.new("ShaderNodeTexImage")
    tx.image = bpy.data.images.load(os.path.join(bee_dir, "wing.png"))
    bw = n.new("ShaderNodeRGBToBW")
    mr = n.new("ShaderNodeMapRange")
    mr.inputs[1].default_value, mr.inputs[2].default_value = 0.012, 0.22
    op = n.new("ShaderNodeMath")
    op.operation = "MULTIPLY"
    oi = n.new("ShaderNodeObjectInfo")
    tr, em, mx = n.new("ShaderNodeBsdfTransparent"), n.new("ShaderNodeEmission"), n.new("ShaderNodeMixShader")
    em.inputs[1].default_value = 1.5
    l.new(tx.outputs[0], bw.inputs[0]); l.new(bw.outputs[0], mr.inputs[0]); l.new(mr.outputs[0], op.inputs[0])
    l.new(oi.outputs["Alpha"], op.inputs[1]); l.new(op.outputs[0], mx.inputs[0])
    l.new(tx.outputs[0], em.inputs[0]); l.new(tr.outputs[0], mx.inputs[1]); l.new(em.outputs[0], mx.inputs[2])
    l.new(mx.outputs[0], n["Material Output"].inputs["Surface"])
    hinge = (0, half.y - 2 * half.y * 0.66, half.z * 0.80)
    for side in (1, -1):
        for span, sweep, lift in ((0.80, 0.42, 0.02), (0.56, 0.95, -0.01)):
            for flap, alpha in ((0.42, 0.9), (0.72, 0.42), (0.16, 0.42), (0.95, 0.2), (-0.05, 0.2)):
                hgt = span * 9 / 16
                x0, x1 = -span * 0.03, span * 0.97
                v = [(x0, -hgt / 2, 0), (x1, -hgt / 2, 0), (x1, hgt / 2, 0), (x0, hgt / 2, 0)]
                o = mesh("wing", v, [(0, 1, 2, 3)], w, shade=False, parent=root)
                uv = o.data.uv_layers.new()
                for li, c in enumerate(((0, 1), (1, 1), (1, 0), (0, 0))):
                    uv.data[li].uv = c
                o.color = (1, 1, 1, alpha)
                R = Matrix.Rotation(sweep, 4, "Z") @ Matrix.Rotation(-flap, 4, "Y")
                S = Matrix.Diagonal((side, 1, 1, 1))
                o.matrix_basis = Matrix.Translation((hinge[0] + side * 0.03, hinge[1], hinge[2] + lift)) @ S @ R
    world((1, 1, 1), 0.7)
    area((-3, -3.5, 5), (0, 0, 0), 2.2, 330, "#fff0d6")
    area((4, 1.5, 2.5), (0, 0, 0), 1.6, 190, "#ffffff")
    camera((0, -10, 3.2), (0, 0, 0.06), 85, ortho=1.75)
    for y in yaws:
        root.rotation_euler = (0, 0, math.radians(90 - y))
        render(os.path.join(OUT, f"bee-{y}.png"), 400, 400, 80)


for it in ITEMS:
    if it == "rayon": b_rayon()
    elif it == "cuillere": b_dipper()
    elif it == "coffret": b_coffret()
    elif it.startswith("gem:"): b_gem(it[4:])
    elif it.startswith("bee"): b_bee([int(x) for x in it.split(":")[1].split("/")])
