"""Turns the scene of render.py into js/cover-model.js, the box that can be turned on the home page.
   python cover/model.py inside.png 2048 160 1200        picture of the screen, size of the light picture, samples for it, samples for the points
   The soft light and shadows are worked out once here and stored with the model; the browser only adds the reflections, which move as you turn it."""
import sys, os, json, base64, io, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); SCREEN, TS, S1, S2 = os.path.abspath(sys.argv[1]), *map(int, sys.argv[2:5])
sys.argv = ['render.py', 'model', '/tmp/x', '1', '1', '1', SCREEN]; exec(open(os.path.join(HERE, 'render.py')).read())
import numpy as np, pyoidn
from PIL import Image
C = bpy.context; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .1
S.render.engine = 'CYCLES'; cy = S.cycles; cy.device = 'CPU'; cy.max_bounces = 10; cy.diffuse_bounces = 5; cy.transmission_bounces = 8; cy.sample_clamp_indirect = 8; cy.caustics_reflective = cy.caustics_refractive = False; cy.use_adaptive_sampling = False

# ---- every piece as a plain mesh in world space, sorted into two bodies
C.view_layer.update(); dg = C.evaluated_depsgraph_get(); body = {'tex': [], 'pts': []}
METAL = {'steel': 'c9ced2', 'brass': 'c79a4a', 'gold': 'd9ab3a'}
for o in [o for o in S.objects if o.type in ('MESH', 'CURVE', 'FONT') and o.name != 'screen']:
    m = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); m.transform(o.matrix_world); n = bpy.data.objects.new('p', m); COL.objects.link(n)
    big = o.get('tex') and max(o.dimensions) > 9 or o.get('tex') and o.data.materials[0].name == 'case'; body['tex' if big else 'pts'].append(n); bpy.data.objects.remove(o)
def join(L):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; C.view_layer.objects.active = L[0]; bpy.ops.object.join(); return C.view_layer.objects.active
T, P = join(body['tex']), join(body['pts'])
def drop(o, f):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[q for q in bm.faces if f(q)], context='FACES'); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
drop(T, lambda q: q.normal.z < -.9 and (q.calc_center_median().z < -2.7 or abs(q.calc_center_median().z) < .15 or abs(q.calc_center_median().z - .58) < .02))      # undersides nobody can see
drop(P, lambda q: False)
for o in (T, P):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); C.view_layer.objects.active = o
    if o is T:
        for q in o.data.polygons: q.use_smooth = True
        bpy.ops.object.shade_smooth_by_angle(angle=rad(38))
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=rad(60), island_margin=.0035, area_weight=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
print('triangles', len(T.data.polygons), len(P.data.polygons), 'points', len(P.data.vertices), flush=True)

# ---- light
WHAT = {'DIRECT', 'INDIRECT', 'DIFFUSE', 'TRANSMISSION', 'EMIT'}
img = bpy.data.images.new('light', TS, TS, float_buffer=True, alpha=True); img.colorspace_settings.name = 'Linear Rec.709'
for m in T.data.materials: t = m.node_tree; n = t.nodes.new('ShaderNodeTexImage'); n.image = img; t.nodes.active = n
def bake(o, spp, **k): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); C.view_layer.objects.active = o; cy.samples = spp; bpy.ops.object.bake(type='COMBINED', pass_filter=WHAT, use_clear=True, **k)
bake(T, S1, target='IMAGE_TEXTURES', margin=0)
a = np.array(img.pixels[:], np.float32).reshape(TS, TS, 4); cov = a[..., 3] > .5; rgb = a[..., :3].copy()
def spread(rgb, cov, n):                # colour just outside each piece, so that edges stay clean
    for _ in range(n):
        s = np.zeros_like(rgb); w = np.zeros(cov.shape, np.float32)
        for d in ((0, 1), (0, -1), (1, 0), (-1, 0)): c = np.roll(cov, d, (0, 1)); s += np.roll(rgb, d, (0, 1)) * c[..., None]; w += c
        new = ~cov & (w > 0); rgb[new] = (s[new] / w[new][:, None]); cov = cov | new
    return rgb
rgb = spread(rgb, cov, 5)
def denoise(x):
    x = np.ascontiguousarray(x, np.float32); out = np.zeros_like(x); d = pyoidn.Device(); d.commit(); f = pyoidn.Filter(d, 'RTLightmap')
    f.set_image(pyoidn.OIDN_IMAGE_COLOR, x, pyoidn.OIDN_FORMAT_FLOAT3, x.shape[1], x.shape[0]); f.set_image(pyoidn.OIDN_IMAGE_OUTPUT, out, pyoidn.OIDN_FORMAT_FLOAT3, x.shape[1], x.shape[0]); f.commit(); f.execute(); return out
try: rgb = denoise(rgb)
except Exception as e: print('no denoise', repr(e), flush=True)
def shown(x):                            # linear light -> what the camera look makes of it, 8 bit
    h, w = x.shape[:2]; i = bpy.data.images.new('v', w, h, float_buffer=True, alpha=False); i.colorspace_settings.name = 'Linear Rec.709'; i.pixels = np.dstack([x, np.ones((h, w), np.float32)]).ravel().tolist(); S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGB'; i.save_render('/tmp/v.png', scene=S); bpy.data.images.remove(i); return np.array(Image.open('/tmp/v.png').convert('RGB'))[::-1]
atlas = shown(rgb); wd.light_settings.distance = 45
def ao(o, spp, **k): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); C.view_layer.objects.active = o; cy.samples = spp; bpy.ops.object.bake(type='AO', use_clear=True, **k)
ao(T, 32, target='IMAGE_TEXTURES', margin=0); a = np.array(img.pixels[:], np.float32).reshape(TS, TS, 4); cov = a[..., 3] > .5; oc = spread(a[..., :3].copy(), cov, 5); oc = denoise(oc)[..., 0]
at = P.data.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); P.data.color_attributes.active_color = at
bake(P, S2, target='VERTEX_COLORS'); vc = np.zeros(len(P.data.vertices) * 4, np.float32); at.data.foreach_get('color', vc); vc = vc.reshape(-1, 4)[:, :3]
w = 512; h = -(-len(vc) // w); q = np.zeros((h * w, 3), np.float32); q[:len(vc)] = vc; vc8 = shown(q.reshape(h, w, 3)).reshape(-1, 3)[:len(vc)]
ao(P, 128, target='VERTEX_COLORS'); vo = np.zeros(len(P.data.vertices) * 4, np.float32); at.data.foreach_get('color', vo); vo = np.round(np.clip(vo.reshape(-1, 4)[:, :1], 0, 1) * 15) * 17; vc8 = np.hstack([vc8, vo])

# ---- pack
def corners(o):
    m = o.data; n = len(m.loops); vi = np.zeros(n, np.int32); m.loops.foreach_get('vertex_index', vi); co = np.zeros(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', co); no = np.zeros(n * 3, np.float32); m.corner_normals.foreach_get('vector', no); mi = np.zeros(len(m.polygons), np.int32); m.polygons.foreach_get('material_index', mi)
    return vi, co.reshape(-1, 3), no.reshape(-1, 3), np.repeat(mi, 3)
BIN = []; META = {'k': 64, 'g': []}
def put(x): x = x.tobytes(); off = sum(map(len, BIN)); BIN.append(x + b'\0' * (-len(x) % 4)); return off
def group(name, pos, nor, ext, kind):
    k = META['k']; p = np.round(np.stack([pos[:, 0], pos[:, 2], -pos[:, 1]], 1) / k * 32767).astype(np.int16); n = np.round(np.stack([nor[:, 0], nor[:, 2], -nor[:, 1]], 1) * 127).astype(np.int8)
    row = np.concatenate([p.astype(np.int32), n.astype(np.int32), ext.astype(np.int32)], 1); u, inv = np.unique(row, axis=0, return_inverse=True); inv = inv.ravel()
    pad = np.zeros((len(u), 1)); I = inv.astype(np.uint16 if len(u) < 65536 else np.uint32); e = u[:, 6:].astype(np.uint16 if kind == 'uv' else np.uint8); 
    META['g'].append({'n': name, 'kind': kind, 'v': len(u), 'i': len(I), 'w': I.itemsize, 'p': put(np.hstack([u[:, :3], pad]).astype(np.int16)), 'q': put(np.hstack([u[:, 3:6], pad]).astype(np.int8)), 'e': put(e), 'x': put(I)}); print(name, len(u), len(I) // 3, flush=True)
vi, co, no, mi = corners(T); uv = np.zeros(len(vi) * 2, np.float32); T.data.uv_layers.active.data.foreach_get('uv', uv); uv = np.clip(np.round(uv.reshape(-1, 2) * 65535), 0, 65535); names = [m.name for m in T.data.materials]
for g, L in (('gloss', ('opal', 'inlay')), ('satin', ('board', 'case')), ('skin', ('silicone',))): s = np.isin(mi, [i for i, x in enumerate(names) if x in L]); group(g, co[vi[s]], no[s], uv[s], 'uv')
vi, co, no, mi = corners(P); names = [m.name for m in P.data.materials]; print(names, flush=True)
met = np.array([x in METAL for x in names]); hexc = np.array([[int(METAL.get(x, '000000')[i:i + 2], 16) for i in (0, 2, 4)] for x in names]); s = met[mi]
group('metal', co[vi[s]], no[s], np.hstack([hexc[mi[s]], vo[vi[s]]]), 'rgb'); group('plain', co[vi[~s]], no[~s], vc8[vi[~s]], 'rgb')
def webp(im, q): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); print('webp', im.size, len(b.getvalue()) // 1024, 'KB', flush=True); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
META['screen'] = [[round(float(c), 3) for c in (p[0], p[2], -p[1])] for p in (MONM @ V((x * MW / 2, y * MH / 2, .02)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)))]
scr = np.array(Image.open(SCREEN).convert('RGB').resize((800, 461), Image.LANCZOS), np.float32) / 255; lin = np.where(scr <= .04045, scr / 12.92, ((scr + .055) / 1.055) ** 2.4) * 1.35
js = '/* The turning cover, made by cover/model.py. Decoration only: no lesson uses it. */\nwindow.COVER_MODEL=' + json.dumps({**META, 'bin': base64.b64encode(b''.join(BIN)).decode(), 'light': webp(Image.fromarray(atlas[::-1]), 82), 'open': webp(Image.fromarray((np.clip(oc, 0, 1) * 255).astype(np.uint8)[::-1]).resize((TS // 2, TS // 2), Image.LANCZOS).convert('RGB'), 60), 'pic': webp(Image.fromarray(shown(lin.astype(np.float32)[::-1])[::-1]), 84)}, separators=(',', ':')) + ';\n'
open(os.path.join(HERE, '../js/cover-model.js'), 'w').write(js); print('file', len(js) // 1024, 'KB')
