"""The box trainer of the home page, modelled in code (centimetres); no photo is used.
   pip install bpy shapely numpy pillow pyoidn
   python cover/render.py inside  inside.png  1000 576 36     what the camera in the box sees, shown on the screen
   python cover/render.py outside outside.png 1800 1440 130 inside.png     a still of the whole scene, on a clear background
   python cover/model.py  inside.png 2048 72 800     writes js/cover-model.js, the model that turns on the page
   The words on the box are in word('TA LAPCRAFT', ...). img/cover-*.webp is the first view of js/cover.js, saved from the canvas."""
import sys, os
MODEL = sys.argv[1] == 'model'; OUTSIDE = MODEL or sys.argv[1] == 'outside'; OUT = os.path.abspath(sys.argv[2]); RW, RH, SPP = map(int, sys.argv[3:6])     # MODEL: lighter meshes for the browser
import bpy, bmesh, math, numpy as np
from math import sin, cos, pi, radians as rad
from mathutils import Vector as V, Matrix as M, Quaternion as Q
from shapely.geometry import LineString, Polygon, Point, box as sbox
from shapely.ops import unary_union

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; COL = S.collection

# ---------------------------------------------------------------- materials
def srgb(h):
    c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c) + (1,)
def pr(name, col, rough=.4, metal=0, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(col) if isinstance(col, str) else col
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m
def bump(m, scale, strength, dist=.02, detail=3):
    t = m.node_tree; n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
    c = t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'], n.inputs['Vector'])
    b = t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = dist
    t.links.new(n.outputs[0], b.inputs['Height']); t.links.new(b.outputs[0], t.nodes['Principled BSDF'].inputs['Normal']); return m
def smudge(m, lo, hi, scale=.12):          # uneven gloss: nothing real is perfectly polished
    t = m.node_tree; n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 8; n.inputs['Roughness'].default_value = .65
    c = t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'], n.inputs['Vector'])
    r = t.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = .35; r.inputs[2].default_value = .7; r.inputs[3].default_value = lo; r.inputs[4].default_value = hi
    t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], t.nodes['Principled BSDF'].inputs['Roughness']); return m

def opal():                                 # milky acrylic: white, glossy, lets light through
    m = smudge(pr('opal', 'f3f6f8', .12, Coat_Weight=.4, Coat_Roughness=.03), .07, .2); t = m.node_tree; b = t.nodes['Principled BSDF']; o = t.nodes['Material Output']
    tr = t.nodes.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value = (.93, .97, 1, 1); x = t.nodes.new('ShaderNodeMixShader'); x.inputs[0].default_value = .46
    t.links.new(b.outputs[0], x.inputs[1]); t.links.new(tr.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], o.inputs[0]); return m
OPAL = opal()
BOARD = smudge(pr('board', 'eef1f3', .3, Coat_Weight=.2, Coat_Roughness=.12), .24, .42)
EDGE = pr('edge', 'dfe4e8', .5)
PORT = pr('port', '1478e0', .34, Subsurface_Weight=.15, Subsurface_Radius=(.05, .15, .5), Subsurface_Scale=.6)
PORTD = pr('portd', '0b4aa0', .5)
STEEL = smudge(pr('steel', 'c9ced2', .22, 1), .16, .34, .5)
BLACK = smudge(pr('shaft', '15181b', .34, Coat_Weight=.3, Coat_Roughness=.2), .28, .44, .4)
PLA = pr('white plastic', 'f1f2f1', .3, Subsurface_Weight=.2, Subsurface_Radius=(.5, .5, .5), Subsurface_Scale=.25)
KB = pr('knob blue', '1a66c8', .4); KC = pr('knob coral', 'f0563d', .4); KG = pr('knob teal', '0c6b62', .42)
BRASS = pr('brass', 'c79a4a', .28, 1); GOLD = pr('gold', 'd9ab3a', .35, 1)
CABLE = pr('cable', '0e1012', .5); WCABLE = pr('white cable', 'e6e8ea', .45)
CASE = pr('case', 'eceef0', .3); CAP = pr('cap', '14171a', .3, Coat_Weight=.5); RED = pr('red', 'd8202a', .35); GREEN = pr('green', '35ff6a', .4, Emission_Color=(.1, 1, .25, 1), Emission_Strength=9)
POLE = smudge(pr('pole', '101316', .3, .3, Coat_Weight=.5), .22, .4, .3); BEZ = pr('bezel', '0b0d0f', .28, Coat_Weight=.3)
SIL = bump(pr('silicone', 'ee8f86', .36, Subsurface_Weight=.55, Subsurface_Radius=(1, .35, .25), Subsurface_Scale=.35, Coat_Weight=.35, Coat_Roughness=.22), 9, .12, .02)
DEEP = pr('deep', 'c9433f', .4, Subsurface_Weight=.4, Subsurface_Radius=(1, .2, .15), Subsurface_Scale=.3)
THREAD = pr('thread', '5b2bb0', .5)
WALL = pr('wall', '0d4a96', .85)

# ---------------------------------------------------------------- shapes
def link(o, mat=None, smooth=None, mw=None, bevel=0, seg=3):
    COL.objects.link(o)
    if mat: o.data.materials.append(mat)
    if mw is not None: o.matrix_world = mw
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = rad(40)
    if smooth is not None and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
        if smooth < 180:
            bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=rad(smooth)); o.select_set(False)
    return o
def me(name, v, f): m = bpy.data.meshes.new(name); m.from_pydata([tuple(p) for p in v], [], f); m.update(); return m
def plate(poly, th, mat, mw, r=.06):       # flat sheet cut from a shapely outline, edges softly rounded. local z = thickness, 0..th
    c = bpy.data.curves.new('plate', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = th / 2 - r; c.bevel_depth = r; c.bevel_resolution = 0 if MODEL else 2; c.offset = -r
    for g in (poly.geoms if hasattr(poly, 'geoms') else [poly]):
        for ring in [g.exterior, *g.interiors]:
            P = list(ring.simplify(.012 if MODEL else .004).coords)[:-1]; s = c.splines.new('POLY'); s.points.add(len(P) - 1)
            for q, p in zip(s.points, P): q.co = (p[0], p[1], 0, 1)
            s.use_cyclic_u = True
    o = bpy.data.objects.new('plate', c); link(o, mat, mw=mw @ M.Translation((0, 0, th / 2))); o['tex'] = 1; return o
def rrect(w, h, r, cx=0, cy=0): return sbox(cx - w / 2 + r, cy - h / 2 + r, cx + w / 2 - r, cy + h / 2 - r).buffer(r, 24)
def lathe(prof, mat, mw, n=96, smooth=50, flute=None):
    v = []; f = []; k = len(prof)
    if MODEL: n = 60 if flute else max(12, int(n * .42))
    for i in range(n):
        a = 2 * pi * i / n
        for (r, z) in prof: q = r * (1 + (flute(a, z) if flute else 0)); v.append((q * cos(a), q * sin(a), z))
    out = sum(prof[j][0] * prof[(j + 1) % k][1] - prof[(j + 1) % k][0] * prof[j][1] for j in range(k)) > 0       # keep the outside out
    for i in range(n):
        for j in range(k - 1): a = i * k + j; b = (i + 1) % n * k + j; f.append((a, b, b + 1, a + 1) if out else (a, a + 1, b + 1, b))
    return link(bpy.data.objects.new('lathe', me('l', v, f)), mat, smooth, mw)
def cyl(r, a, b, mat, r2=None, n=48, bev=0):
    a = V(a); b = V(b); L = (b - a).length; r2 = r if r2 is None else r2; e = min(bev, L / 3)
    prof = [(0, 0), (r - e, 0), (r, e), (r2, L - e), (r2 - e, L), (0, L)] if e else [(0, 0), (r, 0), (r2, L), (0, L)]
    return lathe(prof, mat, M.Translation(a) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4(), n, 40)
def block(w, d, h, mat, mw, bev=.2, seg=4):
    v = [(x * w / 2, y * d / 2, z * h) for x in (-1, 1) for y in (-1, 1) for z in (0, 1)]
    return link(bpy.data.objects.new('blk', me('b', v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])), mat, 40, mw, bev, 2 if MODEL else seg)
def wire(pts, r, mat, mw=None, cyc=False, radii=None, res=16, typ='NURBS', asmesh=False):
    c = bpy.data.curves.new('wire', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 2 if MODEL and not asmesh else 6; c.use_fill_caps = True; c.resolution_u = 5 if MODEL and not asmesh else res
    s = c.splines.new(typ); s.points.add(len(pts) - 1)
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = radii[i] if radii else 1
    if typ == 'NURBS': s.order_u = min(4, len(pts)); s.use_endpoint_u = not cyc
    s.use_cyclic_u = cyc; o = bpy.data.objects.new('wire', c); return link(o, mat, mw=mw if mw is not None else M())
def molded(parts, mat, mw, vox=.075, it=6):         # tubes melted into one moulded piece
    dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new()
    for o in parts:
        bpy.context.view_layer.update(); m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); m.transform(o.matrix_world); bm.from_mesh(m); bpy.data.objects.remove(o)
    m = bpy.data.meshes.new('mold'); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new('mold', m); m.materials.clear(); link(o, mat, mw=mw)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox; r.use_smooth_shade = True; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = it
    if MODEL: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = .065
    return o
def sph(r, p, mat=None, sc=(1, 1, 1)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=r); m = bpy.data.meshes.new('s'); bm.to_mesh(m); bm.free()
    return link(bpy.data.objects.new('sph', m), mat, 180, M.Translation(p) @ M.Diagonal((*sc, 1)))
def frame(o, x, y): x = V(x).normalized(); y = V(y).normalized(); z = x.cross(y); return M.Translation(o) @ M((x, y, z)).transposed().to_4x4()

# ---------------------------------------------------------------- the box
A = rad(23); W = 15.6; HF = 10.8; LEN = 29.5
TOPF = frame((0, 0, HF), (1, 0, 0), (0, cos(A), sin(A)))          # u right, v up the slope, n out
def top(u, v, n=0): return TOPF @ V((u, v, n))
PL, PR, PC = (-7.6, 8.4), (7.6, 8.4), (0, 4.6)
def port(mw, s=1):
    lathe([(0, -.62), (.2, -.62), (.24, -.5), (.95, -.34), (1.12, -.1), (1.2, .26), (1.32, .36), (1.5, .38), (1.95, .3), (2.18, .14), (2.24, .02), (2.2, 0), (1.3, 0), (1.3, -.7), (0, -.7)], PORT, mw @ M.Scale(s, 4), 96, 60)
    lathe([(0, -.6), (.23, -.6), (.23, -.52), (0, -.52)], PORTD, mw @ M.Scale(s, 4), 32)

# letters cut right through the front, drawn as single strokes so that no piece falls out
def arc(cx, cy, rx, ry, a0, a1, n=20): return [(cx + rx * cos(rad(a0 + (a1 - a0) * i / n)), cy + ry * sin(rad(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
H = 4.4
GL = {'L': (2.0, [[(0, H), (0, 0), (2.0, 0)]]),
      'A': (2.9, [[(0, 0), (1.45, H), (2.9, 0)], [(1.2, 1.25), (1.7, 1.25)]]),
      'P': (2.1, [[(0, 0), (0, H)] , [(0, H), (.95, H)] + arc(.95, H - 1.15, 1.15, 1.15, 90, -90) + [(.8, H - 2.3)]]),
      'C': (2.7, [arc(1.55, H / 2, 1.55, H / 2, 52, 308, 40)]),
      'R': (2.2, [[(0, 0), (0, H)], [(0, H), (.95, H)] + arc(.95, H - 1.15, 1.15, 1.15, 90, -90) + [(.85, H - 2.3), (2.15, 0)]]),
      'F': (1.9, [[(0, 0), (0, H), (1.9, H)], [(0, H - 2.1), (1.5, H - 2.1)]]),
      'T': (2.3, [[(0, H), (2.3, H)], [(1.15, H), (1.15, 0)]])}
def word(w, gap=.92, k=1, r=.27):
    x = 0; L = []
    for ch in w:
        if ch == ' ': x += 1.5; continue
        wd, st = GL[ch]; L += [LineString([(x + a, b) for a, b in s]) for s in st]; x += wd + gap
    x -= gap; return unary_union([LineString([(a * k, b * k) for a, b in l.coords]).buffer(r, 10) for l in L]), x * k
txt, tw = word('TA LAPCRAFT', k=.835, r=.29)
from shapely.affinity import translate
front = rrect(2 * W, HF - .75, .25, 0, (HF + .55) / 2).difference(translate(txt, -tw / 2, 3.75))
TH = .42
plate(front, TH, OPAL, frame((0, 0, 0), (1, 0, 0), (0, 0, 1)))                                                       # front, faces -y
tp = rrect(2 * W, LEN, .9, 0, LEN / 2 - .1)
for p in (PL, PR, PC): tp = tp.difference(Point(p).buffer(1.32, 32))
tp = tp.difference(rrect(4.6, 4.6, .4, 0, 21.6))
plate(tp, TH, OPAL, TOPF)
for u, v in (PL, PR, PC): port(TOPF @ M.Translation((u, v, TH)))
INLAY = pr('inlay', '0f66d6', .3); t = INLAY.node_tree; tr = t.nodes.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value = srgb('2f8dff'); x = t.nodes.new('ShaderNodeMixShader'); x.inputs[0].default_value = .6
t.links.new(t.nodes['Principled BSDF'].outputs[0], x.inputs[1]); t.links.new(tr.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], t.nodes['Material Output'].inputs[0])
plate(rrect(tw + 1.4, 5.2, .3, 0, 5.6), .15, INLAY, frame((0, .17, 0), (1, 0, 0), (0, 0, 1)), .03)
# slanted side walls
def yz(v, n=0): p = top(0, v, n); return p.y, p.z
t0, t1 = yz(12.2, -.02), yz(23, -.02); st = Polygon([t0, t1, (33.6, .62), (22.8, .62)]); cc = st.centroid
pc = (cc.x - 1.0, cc.y + 1.6)
for s in (-1, 1):
    mw = frame((s * (W - 1.0) - (TH if s > 0 else 0) * 1, 0, 0), (0, 1, 0), (0, 0, 1))
    plate(st.difference(Point(pc).buffer(1.32, 32)), TH, OPAL, mw)
    port(frame((s * (W - 1.0) + (0 if s > 0 else 0), pc[0], pc[1]), (0, 1, 0), (0, 0, 1)) if s > 0 else frame((-(W - 1.0), pc[0], pc[1]), (0, -1, 0), (0, 0, 1)))
# floor in two folding halves
fl = rrect(2 * W + 2.2, 45, 1.6, 0, 20.5); slot = rrect(6.5, 2.6, .4, 0, 7)
plate(fl.difference(slot).intersection(sbox(-30, -10, 30, 19.95)), .55, OPAL, M.Translation((0, 0, .03)), .05); plate(fl.intersection(sbox(-30, 20.05, 30, 60)), .55, OPAL, M.Translation((0, 0, .03)), .05)
# hinges, screws
def screw(mw): lathe([(0, .1), (.1, .1), (.17, .06), (.2, 0), (.2, -.05)], STEEL, mw, 24); lathe([(0, .104), (.07, .104)], CAP, mw, 6)
def hinge(mw, w=3.4, a=90):       # local: x along the pin, leaf 1 along +y, leaf 2 turned by a
    cyl(.34, mw @ V((-w / 2, 0, .3)), mw @ V((w / 2, 0, .3)), PORT, bev=.06)
    for q in (M(), M.Translation((0, 0, .3)) @ M.Rotation(rad(a), 4, 'X') @ M.Translation((0, 0, -.3))):
        plate(rrect(w, 1.5, .2, 0, .8), .3, PORT, mw @ q, .06)
        for i in (-1, 1): screw(mw @ q @ M.Translation((i * 1.0, .95, .3)))
for s in (-1, 1):
    hinge(frame((s * 10.6, .55, .6), (1, 0, 0), (0, 1, 0)), 3, -270)
    cyl(.36, (s * 10.6 - 1.7, -.12, HF + .02), (s * 10.6 + 1.7, -.12, HF + .02), PORT, bev=.07)
    plate(rrect(3.4, 1.5, .2, 0, -.75), .22, PORT, frame((s * 10.6, .02, HF), (1, 0, 0), (0, 0, 1)) @ M.Translation((0, 0, -.5)), .05)
    for i in (-.9, .9):
        screw(frame((s * 10.6 + i, -TH, HF - 1.0), (1, 0, 0), (0, 0, 1))); screw(frame((s * 10.6 + i, -TH, 1.5), (1, 0, 0), (0, 0, 1)))
        screw(TOPF @ M.Translation((s * 10.6 + i, 1.4, TH))); screw(TOPF @ M.Translation((s * (W - 1.2), 17.6 + i, TH)))

# ---------------------------------------------------------------- camera on top, light underneath
CV = 21.6; CF = TOPF @ M.Translation((0, CV, TH))
block(5.2, 5.2, 5.0, CASE, CF, .5, 5)['tex'] = 1; block(5.3, 5.3, 1.7, CAP, CF @ M.Translation((0, 0, 4.6)), .55, 5); block(5.7, 5.7, .35, CASE, CF, .15)
ct = CF @ M.Translation((0, 0, 6.3))
for x, y in ((.95, -1.2), (.95, -.1), (.95, -2.0), (.1, -1.2), (1.8, -1.2)): cyl(.27, ct @ V((x, y - .2 + .35, -.05)), ct @ V((x, y - .2 + .35, .22)), RED, bev=.05)
cyl(.11, ct @ V((-1.6, -1.6, -.05)), ct @ V((-1.6, -1.6, .08)), GREEN)
block(2.3, 1.2, 2.6, CABLE, ct @ M.Translation((.5, 1.35, 0)), .18); cyl(.5, ct @ V((-1.4, .9, 0)), ct @ V((-1.4, .9, 2.0)), CABLE, bev=.1)
tx = bpy.data.curves.new('t', 'FONT'); tx.body = 'HD CAMERA'; tx.size = .62; tx.align_x = 'CENTER'; tx.extrude = .004; o = bpy.data.objects.new('t', tx); link(o, pr('ink', '3a4248', .6), mw=CF @ M.Translation((0, -2.605, 2.2)) @ M.Rotation(pi / 2, 4, 'X'))
under = TOPF @ M.Translation((0, CV, 0))
cyl(1.5, under @ V((0, 0, .4)), under @ V((0, 0, -1.2)), CAP, bev=.1)
RINGL = lathe([(1.75, -.35), (2.5, -.35), (2.5, 0), (1.75, 0)], pr('led', 'ffffff', .4, Emission_Color=(.93, .97, 1, 1), Emission_Strength=14), under, 64)

# ---------------------------------------------------------------- silicone pad
def seg_d(X, Y, P):
    d = np.full(X.shape, 1e9)
    for (ax, ay), (bx, by) in zip(P[:-1], P[1:]):
        vx, vy = bx - ax, by - ay; t = np.clip(((X - ax) * vx + (Y - ay) * vy) / (vx * vx + vy * vy + 1e-12), 0, 1); d = np.minimum(d, np.hypot(X - ax - t * vx, Y - ay - t * vy))
    return d
PADC = V((0, 27.2, .58)); PW, PD, PH = 17, 12.5, 1.15
def smoothline(P, n=80):
    P = np.array(P, float); t = np.linspace(0, len(P) - 1, n); out = []
    for u in t:
        i = min(int(u), len(P) - 2); f = u - i; p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        out.append(tuple(.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3)))
    return out
CUT = smoothline([(.2, -2.6), (.05, -1), (.15, .6), (0, 2.2)])
def height(X, Y):
    q = np.hypot(np.maximum(np.abs(X) - PW / 2 + .8, 0), np.maximum(np.abs(Y) - PD / 2 + .8, 0)); h = PH - .28 * np.clip(q / .8, 0, 1) ** 3
    def tube(P, r, sink=.35): d = seg_d(X, Y, P); return np.where(d < r, np.sqrt(np.maximum(r * r - d * d, 0)) - sink * r, 0)
    s = tube(smoothline([(3.4, -4.2), (5.2, -3.4), (4.0, -1.8), (5.6, -.4), (4.2, 1.2), (5.8, 2.6), (4.6, 4.4)]), .62)
    s = np.maximum(s, tube(smoothline([(-6.8, -4.3), (-5.6, -2.8), (-6.4, -1.2), (-5.4, .2)]), .5)); s = np.maximum(s, tube(arc(-5.2, 3.1, 1.7, 1.15, 0, 360, 48), .42)); h = h + s
    d = seg_d(X, Y, CUT); taper = np.clip((Y + 2.9) / 1.2, 0, 1) * np.clip((2.5 - Y) / 1.2, 0, 1)
    h = h + .16 * np.exp(-((d - .42) / .3) ** 2) * taper - .62 * np.exp(-(d / .2) ** 2) * taper
    d = seg_d(X, Y, smoothline([(-3.2, -3.6), (-2.4, -2.4), (-2.9, -1.0)])); return h - .4 * np.exp(-(d / .13) ** 2) + .08 * np.exp(-((d - .3) / .22) ** 2)
nx, ny = (101, 75) if MODEL else (341, 251); gx, gy = np.meshgrid(np.linspace(-PW / 2, PW / 2, nx), np.linspace(-PD / 2, PD / 2, ny))
rc = .8; cx = np.clip(gx, -PW / 2 + rc, PW / 2 - rc); cy = np.clip(gy, -PD / 2 + rc, PD / 2 - rc); dx, dy = gx - cx, gy - cy; k = np.maximum(np.hypot(dx, dy) / np.maximum(np.maximum(abs(dx), abs(dy)), 1e-9), 1); PX, PY = cx + dx / k, cy + dy / k
hz = height(PX, PY); vv = [(PX[j, i], PY[j, i], hz[j, i]) for j in range(ny) for i in range(nx)]; ff = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]
rim = [i for i in range(nx)] + [(j + 1) * nx - 1 for j in range(1, ny)] + [(ny - 1) * nx + i for i in range(nx - 2, -1, -1)] + [j * nx for j in range(ny - 2, 0, -1)]; b0 = len(vv)
vv += [(vv[i][0], vv[i][1], 0) for i in rim]; nr = len(rim); ff += [(rim[(i + 1) % nr], rim[i], b0 + i, b0 + (i + 1) % nr) for i in range(nr)]
PADM = M.Translation(PADC); link(bpy.data.objects.new('pad', me('pad', vv, ff)), SIL, 40, PADM)['tex'] = 1
def pad(x, y, dz=0): return PADC + V((x, y, float(height(np.array([[x]]), np.array([[y]]))[0, 0]) + dz))
wire([PADC + V((x, y, PH - .42)) for x, y in CUT], .13, DEEP)

# ---------------------------------------------------------------- instruments
VIEW = V((.50, -.75, .42))
def tool(kind, tip, through, roll=0, knob=KB, L=31.5, shaft=None, opening=.12, jaw_roll=0):
    tip = V(tip); d = (V(through) - tip).normalized(); up = V((0, 0, 1)); y = (up - d * up.dot(d)).normalized(); x = y.cross(d)
    if roll is None:
        r = math.atan2(VIEW.dot(y), VIEW.dot(x)); g = -(cos(r) * y - sin(r) * x); r += pi if g.z > 0 else 0; roll = math.degrees(r)
    mw = M.Translation(tip) @ M((x, y, d)).transposed().to_4x4() @ M.Rotation(rad(roll), 4, 'Z'); jw = M.Translation(tip) @ M((x, y, d)).transposed().to_4x4() @ M.Rotation(rad(jaw_roll), 4, 'Z'); sh = shaft or BLACK
    hg = 1.7; cyl(.25, mw @ V((0, 0, hg + .55)), mw @ V((0, 0, L)), sh, n=40); cyl(.24, mw @ V((0, 0, hg - .1)), mw @ V((0, 0, hg + .6)), STEEL, n=40, bev=.04)
    for s in (-1, 1):
        q = jw @ M.Translation((0, 0, hg)) @ M.Rotation(-s * opening, 4, 'Y')
        if kind == 'driver':
            wire([(s * .12, 0, .1), (s * .13, 0, -.5), (s * .11, 0, -1.1), (s * .085, 0, -1.66)], .155, STEEL, q, radii=[1, 1.05, .9, .6]); block(.05, .15, 1.0, GOLD, q @ M.Translation((s * .03, 0, -1.6)), .01, 1)
        else: wire([(s * .12, 0, .1), (s * .14, 0, -.5), (s * .1, .1, -1.1), (s * .05, .3, -1.7)], .15, STEEL, q, radii=[1, .95, .7, .38])
    n = 10; fl = lambda a, z: .07 * cos(n * a) * min(1, max(0, (z - .1) * 3)) * min(1, max(0, (2.0 - z) * 3))
    lathe([(0, -.05), (.42, -.05), (.62, .1), (.86, .5), (1.0, 1.2), (1.0, 1.8), (.86, 2.05), (0, 2.05)], knob, mw @ M.Translation((0, 0, L - .1)), 120, 50, fl)
    B = mw @ M.Translation((0, 0, L + 1.7))
    if kind == 'driver':                                    # steel, two sprung arms in line with the shaft
        P = [wire([(0, 0, 0), (0, 0, 1.2), (0, 0, 2.6)], .8, STEEL, radii=[1, 1.05, .9])]
        for s, l in ((-1, 0), (1, .5)):
            P.append(wire([(0, s * .3, 1.6), (0, s * 1.5, 3.2), (0, s * 2.3, 6), (0, s * 2.35, 9), (0, s * 1.5, 11.4), (0, s * 1.7, 12.6 + l)], .52, STEEL, radii=[1.2, 1.15, 1, 1, .95, .8])); P.append(sph(.44, (0, s * 1.68, 12.6 + l)))
        P.append(wire([(0, -.5, 3.0), (0, .3, 6.6), (0, .9, 9.6)], .16, STEEL)); molded(P, STEEL, B, .07, 5); return mw
    P = [wire([(0, 0, 0), (0, .02, 1.4), (0, .05, 3.0), (0, -.1, 4.5)], 1.0, PLA, radii=[.88, 1.04, 1.1, .92]), sph(.92, (0, -.1, 4.5))]
    P.append(wire([(0, -.2, 1.9), (0, -1.6, 1.7), (0, -2.9, 1.45)], .7, PLA, radii=[1.25, .95, .75]))                 # finger grip
    P.append(wire([(0, -5.4 + 2.75 * cos(a), 1.35 + 1.28 * sin(a) + .10 * (2.75 * cos(a))) for a in np.linspace(0, 2 * pi, 17)[:-1]], .5, PLA, cyc=True))
    P.append(wire([(0, -7.9, .95), (0, -8.9, .7), (0, -9.7, .0), (0, -10.0, -.7)], .42, PLA, radii=[1.05, 1, .85, .7])); P.append(sph(.3, (0, -10.0, -.7)))
    P.append(wire([(0, 0, 3.9), (0, -.55, 5.4), (0, -1.15, 6.5)], .62, PLA, radii=[1.25, .95, .8]))                     # thumb ring
    P.append(wire([(0, -2.0 + 1.42 * cos(a), 7.5 + 1.42 * sin(a)) for a in np.linspace(0, 2 * pi, 15)[:-1]], .5, PLA, cyc=True))
    molded(P, PLA, B, .075, 7)
    cyl(.62, B @ V((-1.12, -.05, 3.3)), B @ V((1.12, -.05, 3.3)), PLA, bev=.1); cyl(.26, B @ V((-1.17, -.05, 3.3)), B @ V((1.17, -.05, 3.3)), STEEL, bev=.05)
    cyl(.34, B @ V((0, .8, 2.2)), B @ V((0, 1.5, 2.45)), PLA, bev=.06); cyl(.17, B @ V((0, 1.4, 2.42)), B @ V((0, 3.0, 2.95)), BRASS, bev=.05); return mw

ND = 1.3; surf = PH; NC = PADC + V((1.8, .15, surf + .30))        # the needle goes through both lips of the cut
npt = lambda a: NC + ND * (cos(rad(a)) * V((1, 0, 0)) + sin(rad(a)) * V((0, .78, -.62)))
wire([npt(a) for a in np.linspace(5, -196, 40)], .07, STEEL, radii=[1] * 32 + [.95, .9, .8, .65, .5, .35, .2, .08])
tR = npt(-32) + V((-.05, .1, .0)); tL = pad(-.62, .55, .04)
RT = tool('dissector', tR if not OUTSIDE else pad(5.5, -1.2, .1), top(*PR, .1), None, KC, L=30.5, opening=.06, jaw_roll=80)
LT = tool('dissector', tL, top(*PL, .1), None, KB, L=30.0, opening=.22, jaw_roll=20)
T0 = npt(5); wire([T0, T0 + V((.1, .3, .0)), pad(3.7, .9, .1), pad(4.4, -.6, .1), pad(3.6, -2.4, .08), pad(1.8, -3.9, .06), pad(-.4, -4.6, .06), pad(-1.8, -5.2, .06), pad(-2.2, -6.0, .06), PADC + V((-2.6, -7.2, .3)), PADC + V((-1.2, -9.0, .06)), PADC + V((1.6, -9.8, .06))], .055, THREAD)
for y in (-2.0, -1.35): # two stitches already in
    wire([pad(-.75, y - 5e-3, -.12), pad(-.6, y, .07), PADC + V((.1, y, PH + .22)), pad(.75, y, .07), pad(.9, y, -.12)], .055, THREAD)
    wire([pad(.75, y, .05), pad(.95, y + .12, .16), pad(.85, y + .22, .05), pad(.68, y + .1, .12), pad(.86, y - .08, .14), pad(1.35, y - .25, .07)], .055, THREAD)

# ---------------------------------------------------------------- the trolley top, spare instruments, pole and screen
bw, bk = 25.5, 18.5; bd = Polygon([(-bw, -14), (bw, -14), (bk, 52), (-bk, 52)]).buffer(-6).buffer(6, 32)
HOLD = [(-20.6, -1.4), (-21.6, -8.0), (20.6, -1.4), (21.6, -8.0)]
for p in HOLD: bd = bd.difference(Point(p).buffer(1.45, 32))
plate(bd, 3.0, BOARD, M.Translation((0, 0, -3)), .22)
for x, y in HOLD: port(M.Translation((x, y, 0)))
SP = []
def spare(i, kind, lean, roll, knob, out):
    x, y = HOLD[i]; b = V((x, y, 0)); d = V(lean).normalized(); L = out + 3.2; return tool(kind, b - d * (L - out), b, roll, knob, L=L, shaft=STEEL if kind == 'driver' else None)
PX0, PY0 = -10, 45.5; XX = PX0
cyl(1.25, (PX0, PY0, 0), (PX0, PY0, 40), POLE); lathe([(0, 1.0), (1.6, 1.0), (1.75, .9), (1.8, .5), (4.4, .45), (4.6, .3), (4.6, 0), (0, 0)], POLE, M.Translation((PX0, PY0, 0)))
for a in range(4): screw(M.Translation((PX0 + 3.3 * cos(pi / 4 + a * pi / 2), PY0 + 3.3 * sin(pi / 4 + a * pi / 2), .45)) @ M.Scale(1.6, 4))
MW, MH = 37.5, 21.6
def monitor(img=None, strength=1.0, z=47, tilt=6, yaw=0, y=42.5):
    global MONM; mw = MONM = M.Translation((PX0, y, z)) @ M.Rotation(rad(yaw), 4, 'Z') @ M.Rotation(rad(90 - tilt), 4, 'X')    # local z faces the user
    block(MW + 1.1, MH + 1.1, 1.3, BEZ, mw @ M.Translation((0, 0, -1.3)), .35, 4); block(14, 10, 1.6, BEZ, mw @ M.Translation((0, 0, -2.8)), .4); cyl(1.1, mw @ V((0, 0, -2.6)), (PX0, PY0, z), POLE)
    o = link(bpy.data.objects.new('screen', me('screen', [(-MW / 2, -MH / 2, .02), (MW / 2, -MH / 2, .02), (MW / 2, MH / 2, .02), (-MW / 2, MH / 2, .02)], [(0, 1, 2, 3)])), None, None, mw)
    uv = o.data.uv_layers.new(); 
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = c
    m = pr('screen', '050607', .12, Emission_Strength=strength); o.data.materials.append(m); t = m.node_tree
    if img: n = t.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(img); t.links.new(n.outputs[0], t.nodes['Principled BSDF'].inputs['Emission Color'])
    return o
# cables
CT = lambda x, y, z: tuple(ct @ V((x, y, z)))
wire([CT(.5, 1.35, 2.5), CT(.5, 1.35, 5), CT(.6, 2.5, 9.5), (1.0 + XX * .1, 32, 36), (1.4 + XX * .4, 37, 31), (1.7 + XX * .85, 41, 25), (1.7 + XX, 44.2, 22), (1.8 + XX, 44.6, 18), (2.6 + XX, 45.6, 9), (6.4 + XX, 46.4, 3.4), (6.6 + XX, 46.5, 1), (6.6 + XX, 46.5, -2.6)], .36, CABLE)
wire([CT(-1.4, .9, 1.9), CT(-1.4, .9, 4), CT(-2.2, 2.2, 7), (-3.2 + XX * .15, 31, 30.5), (-3.2 + XX * .6, 38, 26), (-1.7 + XX, 43.6, 21), (-1.7 + XX, 44.4, 16), (-2.2 + XX, 45.3, 9), (-5.8 + XX, 46.4, 3.2), (-6.4 + XX, 46.5, .8), (-6.4 + XX, 46.5, -2.6)], .22, CABLE)
wire([tuple(under @ V((2.2, .5, -.3))), tuple(under @ V((4.2, 3, -.35))), tuple(under @ V((6.5, 6.8, -.4))), (8.2, 30, 16), (9.0, 36, 8), (9, 41, 3), (9, 43, .8), (9, 43, -2.6)], .14, WCABLE)
for z in (18, 24.5): lathe([(1.27, -.5), (1.5, -.5), (1.5, .5), (1.27, .5)], CABLE, M.Translation((PX0, PY0, z)))

for x, y in ((PX0 + 6.6, 46.5), (PX0 - 6.4, 46.5), (9, 43)): lathe([(.1, .1), (.6, .16), (.95, .14), (1.05, 0), (1.0, -.05)], CABLE, M.Translation((x, y, 0)), 40)

# ---------------------------------------------------------------- light and room
def area(p, to, w, h, power, col=(1, 1, 1), spread=180):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = w; l.size_y = h; l.energy = power; l.color = col; l.spread = rad(spread); o = bpy.data.objects.new('a', l); COL.objects.link(o)
    o.matrix_world = M.Translation(p) @ (V(to) - V(p)).to_track_quat('-Z', 'Y').to_matrix().to_4x4(); return o
def camera(p, to, lens, fstop=None, focus=None, shift=(0, 0)):
    c = bpy.data.cameras.new('c'); c.lens = lens; c.clip_start = .1; c.clip_end = 2000; o = bpy.data.objects.new('c', c); COL.objects.link(o); o.matrix_world = M.Translation(p) @ (V(to) - V(p)).to_track_quat('-Z', 'Y').to_matrix().to_4x4()
    c.shift_x, c.shift_y = shift
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = (V(focus) - V(p)).dot((V(to) - V(p)).normalized())
    S.camera = o; return o
def go(path, w, h, spp, look=None, exposure=0, vt='AgX', thr=.02, clear=False):
    S.render.film_transparent = clear; S.render.image_settings.color_mode = 'RGBA' if clear else 'RGB'; S.render.engine = 'CYCLES'; c = S.cycles; c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = thr; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 10; c.transmission_bounces = 8; c.diffuse_bounces = 5; c.glossy_bounces = 5; c.sample_clamp_indirect = 8; c.caustics_reflective = c.caustics_refractive = False
    S.render.resolution_x = w; S.render.resolution_y = h; S.render.resolution_percentage = 100; S.render.filepath = path; S.render.image_settings.file_format = 'PNG'; S.view_settings.view_transform = vt; S.view_settings.exposure = exposure
    if look: S.view_settings.look = look
    bpy.ops.render.render(write_still=True)
wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True
def world(c, s, gloss=None):
    t = wd.node_tree; b = t.nodes['Background']; b.inputs[0].default_value = srgb(c); b.inputs[1].default_value = s
    if gloss:
        g = t.nodes.new('ShaderNodeBackground'); r = t.nodes.new('ShaderNodeValToRGB'); q = t.nodes.new('ShaderNodeTexCoord'); x = t.nodes.new('ShaderNodeSeparateXYZ'); lp = t.nodes.new('ShaderNodeLightPath'); mx = t.nodes.new('ShaderNodeMixShader'); mr = t.nodes.new('ShaderNodeMapRange')
        t.links.new(q.outputs['Generated'], x.inputs[0]); t.links.new(x.outputs['Z'], mr.inputs[0]); mr.inputs[1].default_value = -.3; mr.inputs[2].default_value = 1; t.links.new(mr.outputs[0], r.inputs[0])
        e = r.color_ramp.elements; e[0].color = srgb('07162e'); e[1].color = srgb('d9e8ff'); m = r.color_ramp.elements.new(.45); m.color = srgb('2d5f9e'); g.inputs[1].default_value = gloss
        t.links.new(r.outputs[0], g.inputs[0]); t.links.new(lp.outputs['Is Glossy Ray'], mx.inputs[0]); t.links.new(b.outputs[0], mx.inputs[1]); t.links.new(g.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], t.nodes['World Output'].inputs[0])

if not OUTSIDE:
    world('cfe0f0', .25); c = top(0, CV, -2.2); camera(c, c + TOPF.to_3x3() @ V((0, 0, -1)), 27); area((0, 5, 60), (0, 20, 0), 60, 40, 60000)
    RINGL.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 26
    go(OUT, RW, RH, SPP, 'AgX - Medium High Contrast', .2); sys.exit()
world('2a62b0', .13, .7)
RINGL.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 130
spare(1, 'driver', (-.30, -.2, 1), None, KB, 5.5); spare(0, 'dissector', (-.24, .1, 1), None, KG, 5.5); spare(2, 'dissector', (.3, .05, 1), None, KG, 5.5)
monitor(os.path.abspath(sys.argv[6]), 1.35, z=38.5, yaw=16, tilt=4)
area((-52, 42, 104), (-2, 14, 17), 26, 44, 8.2e4, (1, .98, .95))        # window light: mirrors in the lid as in a product photo
area((-26, 74, 100), (0, 14, 17), 12, 44, 3.5e4, (.9, .96, 1))
area((-70, -44, 58), (0, 4, 6), 22, 22, 4.2e4, (1, .965, .91))         # key, left
area((84, 34, 44), (5, 15, 10), 12, 80, 1.6e5, (.5, .74, 1))             # cool rim, right
area((40, -130, 30), (0, 0, 10), 90, 40, .9e4, (.7, .85, 1))            # weak fill
if not MODEL:
    camera((70, -108, 52), (-3.5, 13, 16.5), 58, .032, (0, 0, 10)); go(OUT, RW, RH, SPP, 'AgX - Medium High Contrast', .1, clear=True)
