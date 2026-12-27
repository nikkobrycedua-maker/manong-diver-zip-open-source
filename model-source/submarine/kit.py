"""Small modelling kit. Everything is in game space: x forward, y up, z to the right, metres. UVs are in metres divided by the size of each surface's tile."""
import bpy, numpy as np, math
from mathutils import Matrix, Vector, Euler
TEX = './blend/tex/'
TILE = dict(deck=(4.0, 1), dark=(4.0, 1), white=(1.6, 1.6), teal=(1.6, 1.6), red=(1.6, 1.6), yellow=(1.6, 1.6), bamboo=(.42, .42), canvas=(1.3, 1.3), rope=(.14, .1), rope_blue=(.14, .1), rope_orange=(.14, .1), rope_white=(.14, .1), rubber=(.6, .6), neoprene=(.16, .16), webbing=(.12, .12), steel=(.7, .7), brass=(.3, .3))
RNG = np.random.default_rng(7)
DET = 1. # how finely round things are cut; lower for the web version

def material(name):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; b = N['Principled BSDF']
    if name == 'glass': b.inputs['Base Color'].default_value = (.82, .95, .97, 1); b.inputs['Roughness'].default_value = .04; b.inputs['Alpha'].default_value = .22; b.inputs['IOR'].default_value = 1.5; m.surface_render_method = 'BLENDED'; return m
    if name.startswith('glow'): c = dict(glow_white=(1, .97, .88), glow_green=(.2, 1, .55), glow_red=(1, .25, .12), glow_yellow=(1, .75, .15), glow_teal=(.35, 1, .9))[name]; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = 3; return m
    def img(s, data):
        n = N.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(TEX + s, check_existing=True)
        if data: n.image.colorspace_settings.name = 'Non-Color'
        return n
    if name in ('name', 'gauge'):
        c = img('name_c.png' if name == 'name' else 'gauge_c.jpg', 0); L.new(c.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .45
        if name == 'name': L.new(c.outputs['Alpha'], b.inputs['Alpha'])
        return m
    c, n, r = img(name + '_c.jpg', 0), img(name + '_n.jpg', 1), img(name + '_r.jpg', 1); L.new(c.outputs['Color'], b.inputs['Base Color']); nm = N.new('ShaderNodeNormalMap'); L.new(n.outputs['Color'], nm.inputs['Color']); L.new(nm.outputs['Normal'], b.inputs['Normal']); s = N.new('ShaderNodeSeparateColor'); L.new(r.outputs['Color'], s.inputs['Color']); L.new(s.outputs['Green'], b.inputs['Roughness']); L.new(s.outputs['Blue'], b.inputs['Metallic']); return m

def X(p=(0, 0, 0), r=(0, 0, 0), s=1.):
    s = (s, s, s) if np.isscalar(s) else s; return np.array(Matrix.LocRotScale(Vector(p), Euler(r, 'XYZ'), Vector(s)))

class Part:
    """collects faces, then becomes one object with one slot per surface"""
    def __init__(s, name): s.hint, s.ref = {}, None; s.name, s.V, s.F, s.U, s.M, s.n, s.mats, s.tf, s.G, s.g, s.fix = name, [], [], [], [], 0, [], np.eye(4), [], 0, False
    def add(s, v, f, uv, mat, m=None):
        """v (n,3); f list of index tuples; uv per vertex (n,2) or a list per face corner"""
        v = np.asarray(v, float); m = s.tf @ (np.eye(4) if m is None else m); v = v @ m[:3, :3].T + m[:3, 3]; flip = np.linalg.det(m[:3, :3]) < 0
        if mat not in s.mats: s.mats.append(mat)
        k = s.mats.index(mat); uv = np.asarray(uv, float) if not isinstance(uv, list) else uv
        for i, q in enumerate(f): c = uv[i] if isinstance(uv, list) else [uv[j] for j in q]; q = [j + s.n for j in q]; s.F.append(q[::-1] if flip else q); s.U += list(c)[::-1] if flip else list(c); s.M.append(k); s.G.append(-1 - s.g if s.fix else s.g)
        if s.ref is not None: q = np.atleast_2d(np.asarray(s.ref, float)); q = q @ m[:3, :3].T + m[:3, 3]; s.hint[s.g] = np.stack([q[:, 0], -q[:, 2], q[:, 1]], 1)
        s.g += 1
        s.V.append(v); s.n += len(v)
    def grid(s, P, uv, mat, m=None, wrap=False, flip=False):
        """P is (rows, cols, 3)"""
        r, c = P.shape[:2]; f = []
        for i in range(r - 1):
            for j in range(c - 1): a = i * c + j; q = (a, a + 1, a + c + 1, a + c); f.append(q[::-1] if flip else q)
        s.add(P.reshape(-1, 3), f, uv.reshape(-1, 2), mat, m)
    def box(s, d, mat, m=None, bevel=.004, seg=2, grain=0, strip=None):
        """a board or block with rounded edges. grain: the axis the wood runs along. strip: which board of the planks picture to use"""
        s.ref = (0, 0, 0)
        seg = seg if DET == 1 else 1; d = np.asarray(d, float); h = d / 2; b = min(bevel, h.min() * .95); o = [i for i in range(3) if i != grain]; tl = TILE.get(mat, (.8, .8)); off = RNG.uniform(0, 1, 2); st = RNG.integers(0, 8) if strip is None else strip
        a = [k / seg * math.pi / 2 for k in range(seg + 1)]; ring = []
        for (cx, cy, st0) in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
            for t in a: ring.append((cx * (h[o[0]] - b) + b * math.cos(t + st0 * math.pi / 2), cy * (h[o[1]] - b) + b * math.sin(t + st0 * math.pi / 2)))
        ring.append(ring[0]); ring = np.array(ring); per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))]; n = len(ring); L = [(-h[grain], b * .9), (-h[grain] + b * .3, b * .3), (-h[grain] + b, 0), (h[grain] - b, 0), (h[grain] - b * .3, b * .3), (h[grain], b * .9)]
        P = np.zeros((len(L), n, 3)); uv = np.zeros((len(L), n, 2))
        for i, (g, ins) in enumerate(L):
            P[i, :, grain] = g; k = 1 - ins / np.maximum(np.abs(ring), 1e-6); P[i][:, o] = np.sign(ring) * np.maximum(np.abs(ring) - ins, 0); uv[i, :, 0] = g / tl[0] + off[0]
            wide = max(d[o[0]], d[o[1]])
            if mat in ('deck', 'dark'): q = (ring[:, 0] if d[o[0]] >= d[o[1]] else ring[:, 1]) / wide + .5; uv[i, :, 1] = 1 - (st + .04 + .92 * np.clip(q, 0, 1)) / 8
            else: uv[i, :, 1] = per / tl[1] + off[1]
        sw = (grain == 1); s.grid(P, uv, mat, m, flip=not sw)
        for e, fl in ((0, not sw), (-1, sw)):
            q = P[e][:-1]; u = np.stack([q[:, o[0]] / tl[0] * .3 + off[0], (1 - (st + .5 + .4 * q[:, o[1]] / max(wide, 1e-6)) / 8) if mat in ('deck', 'dark') else q[:, o[1]] / tl[1] + off[1]], 1); s.add(q, [tuple(range(n - 1))[::-1] if fl else tuple(range(n - 1))], u, mat, m)
        s.ref = None
    def tube(s, pts, r, mat, seg=14, step=None, caps=True, m=None, close=False, squash=None, raw=False):
        """a round bar along a smooth path; r is a number, or a function of the distance along it"""
        seg = seg if DET == 1 else max(5, int(seg * DET)); step = step if DET == 1 else (step or .04) / DET if step or len(pts) > 2 else None; p = smooth(pts, step or .04, close) if (len(pts) > 2 or step) and not raw else np.asarray(pts, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; T = np.gradient(p, axis=0)
        if close: T[0] = T[-1] = p[1] - p[-2]
        T /= np.linalg.norm(T, axis=1)[:, None]; up = np.array([0, 1, 0.]) if abs(T[0][1]) < .9 else np.array([1., 0, 0]); N = []; n0 = np.cross(np.cross(T[0], up), T[0])
        for t in T: n0 = n0 - t * n0.dot(t); n0 /= np.linalg.norm(n0); N.append(n0)
        N = np.array(N); B = np.cross(T, N); a = np.linspace(0, 2 * math.pi, seg + 1); R = np.array([r(q) for q in d]) if callable(r) else np.full(len(d), float(r)); sx, sy = squash or (1, 1); tl = TILE.get(mat, (.6, .6)); off = RNG.uniform(0, 1, 2)
        P = p[:, None] + (N[:, None] * (np.cos(a) * sx)[None, :, None] + B[:, None] * (np.sin(a) * sy)[None, :, None]) * R[:, None, None]; rr = R.mean(); vs = max(1, round(2 * math.pi * rr / tl[1])) if 2 * math.pi * rr > tl[1] * .6 else 2 * math.pi * rr / tl[1]
        uv = np.stack(np.broadcast_arrays(d[:, None] / tl[0] + off[0], a[None] / (2 * math.pi) * vs + off[1]), -1); s.ref = p; s.grid(P, uv, mat, m); s.ref = p[[len(p) // 2]]
        if caps and not close:
            for e, fl in ((0, 1), (-1, 0)): q = P[e][:-1]; u = np.stack([(q - p[e]) @ N[e] / tl[0], (q - p[e]) @ B[e] / tl[1]], 1) + off; s.add(q, [tuple(range(seg))[::-1] if fl else tuple(range(seg))], u, mat, m)
        s.ref = None
    def lathe(s, prof, mat, m=None, seg=32, arc=2 * math.pi):
        """spins a profile of (radius, height) points around y"""
        seg = seg if DET == 1 else max(8, int(seg * (.35 + .65 * DET))); q = np.asarray(prof, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; a = np.linspace(0, arc, seg + 1); tl = TILE.get(mat, (.5, .5)); off = RNG.uniform(0, 1, 2); rr = q[:, 0].max(); vs = max(1, round(2 * math.pi * rr / tl[0])); P = np.stack([q[:, None, 0] * np.cos(a), np.broadcast_to(q[:, None, 1], (len(q), seg + 1)), -q[:, None, 0] * np.sin(a)], -1); uv = np.stack(np.broadcast_arrays(a[None] / (2 * math.pi) * vs + off[0], d[:, None] / tl[1] + off[1]), -1); s.grid(P, uv, mat, m, flip=True)
    def ball(s, r, mat, m=None, seg=20): s.lathe([(max(1e-5, r * math.sin(t)), -r * math.cos(t)) for t in np.linspace(0, math.pi, seg // 2 + 1)], mat, m, seg)
    def ring(s, R, r, mat, m=None, seg=40, sides=12, arc=2 * math.pi):
        a = np.linspace(0, arc, seg + 1); c = np.stack([R * np.cos(a), 0 * a, R * np.sin(a)], 1); s.tube(c, r, mat, sides, m=m, close=arc > 6.28, step=2 * math.pi * R / seg)
    def disc(s, r, mat, m=None, seg=32, full=False):
        a = np.linspace(0, 2 * math.pi, seg, endpoint=False); v = np.stack([r * np.cos(a), 0 * a, r * np.sin(a)], 1); s.add(v, [tuple(range(seg))[::-1]], np.stack([.5 + .5 * np.cos(a), .5 - .5 * np.sin(a)], 1) if full else v[:, [0, 2]] / TILE.get(mat, (.5, .5))[0], mat, m)
    def screw(s, p, n=(0, 1, 0), r=.006, mat='steel'):
        n = Vector(n); m = np.array(Matrix.Translation(Vector(p)) @ Vector((0, 1, 0)).rotation_difference(n).to_matrix().to_4x4()); s.lathe([(r, -r * .3), (r, r * .25), (r * .72, r * .55), (1e-5, r * .62)] if DET == 1 else [(r, 0), (r * .8, r * .5), (1e-5, r * .6)], mat, m, 8)
    def lash(s, p, axis, r, mat='rope', turns=6, w=.011, cross=None):
        """rope wound round a joint"""
        ax = Vector(axis).normalized(); q = Vector((1, 0, 0)).rotation_difference(ax).to_matrix().to_4x4(); m = np.array(Matrix.Translation(Vector(p)) @ q); t = np.linspace(0, turns * 2 * math.pi, turns * (18 if DET == 1 else 9)); x = (t / (2 * math.pi) - turns / 2) * w * 1.9; s.tube(np.stack([x, r * np.cos(t), r * np.sin(t)], 1), w, mat, 6 if DET == 1 else 8, m=m, raw=True)
    def make(s, angle=38, decimate=None):
        V = np.concatenate(s.V); W = np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1); me = bpy.data.meshes.new(s.name); me.from_pydata(W.tolist(), [], s.F); u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', np.asarray(s.U, np.float32).ravel()); me.polygons.foreach_set('material_index', s.M); face_out(me, np.array(s.G), s.hint)
        for k in s.mats: me.materials.append(material(k))
        import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(angle)); me.validate(); o = bpy.data.objects.new(s.name, me); bpy.context.collection.objects.link(o); return o

EXTRA = None # more shapes that block the view when deciding which side is out
def face_out(me, G, hint={}, faces=14, rays=9):
    """turns every piece so its faces look toward the open side: rays from both sides, and the side that sees further wins"""
    from mathutils.bvhtree import BVHTree
    n = len(me.polygons); nv = len(me.vertices); co = np.zeros(nv * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); vs, ps = co.tolist(), [tuple(p.vertices) for p in me.polygons]; tree = BVHTree.FromPolygons(vs + EXTRA[0], ps + [tuple(i + nv for i in q) for q in EXTRA[1]]) if EXTRA else BVHTree.FromPolygons(vs, ps); C, N, A = np.zeros(n * 3), np.zeros(n * 3), np.zeros(n)
    me.polygons.foreach_get('center', C); me.polygons.foreach_get('normal', N); me.polygons.foreach_get('area', A); C, N = C.reshape(-1, 3), N.reshape(-1, 3); rng = np.random.default_rng(5); order = np.argsort(G, kind='stable'); cut = np.flatnonzero(np.diff(G[order])) + 1; flip = np.zeros(n, bool)
    for ids in np.split(order, cut):
        if G[ids[0]] in hint:
            q = hint[G[ids[0]]]; c = C[ids]; k = q[np.argmin(((c[:, None] - q[None]) ** 2).sum(-1), 1)] if len(q) > 1 else q[0]
            if (A[ids] * (N[ids] * (c - k)).sum(1)).sum() < 0: flip[ids] = True
            continue
        w = A[ids]; ok = w > 1e-12
        if not ok.any() or G[ids[0]] < 0: continue
        ids2 = ids[ok]; w = w[ok] / w[ok].sum(); pick = rng.choice(ids2, min(faces, len(ids2)), replace=False, p=w) if len(ids2) > faces else ids2; sc = [0., 0.]
        for f in pick:
            c, nn = Vector(C[f]), Vector(N[f]); d = rng.normal(size=(rays, 3)); d /= np.linalg.norm(d, axis=1)[:, None]
            for q in d:
                v = nn * 1.02 + Vector(q)
                for k, sg in ((0, 1), (1, -1)): h = tree.ray_cast(c + nn * (sg * 2e-5), v * sg, 3.); sc[k] += 3. if h[0] is None else h[3]
        if sc[1] > sc[0]: flip[ids] = True
    if flip.any(): import bmesh; bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.reverse_faces(bm, faces=[bm.faces[i] for i in np.flatnonzero(flip)]); bm.to_mesh(me); bm.free()

def smooth(pts, step, close=False):
    """a smooth line through the points, cut into even steps"""
    p = np.asarray(pts, float)
    if close and np.linalg.norm(p[0] - p[-1]) < 1e-6: p = p[:-1]
    q = np.vstack([p[-1:], p, p[:2]]) if close else np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for i in range(1, len(q) - 2):
        n = max(2 if DET == 1 else 1, int(np.linalg.norm(q[i + 1] - q[i]) / step) + 1); t = np.linspace(0, 1, n, endpoint=False)[:, None]; a, b, c, d = q[i - 1:i + 3]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(out + [q[-2:-1] if not close else p[:1]])

def bend(pts, r, n=7):
    """straight runs of pipe with round corners"""
    p = [np.asarray(q, float) for q in pts]; out = [p[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        u, v = (a - b) / np.linalg.norm(a - b), (c - b) / np.linalg.norm(c - b); k = min(r, .48 * np.linalg.norm(a - b), .48 * np.linalg.norm(c - b)); s, e = b + u * k, b + v * k; out += [(1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e for t in np.linspace(0, 1, n)]
    return np.array(out + [p[-1]])

def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def export(path, objs):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_image_format='AUTO', export_tangents=False)

def shoot(path, eye, look, fov=50, size=(960, 540), samples=40, sun=(48, 35), sea=True, bg=None):
    """a still picture with sun and sky, to check the model by eye"""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.render.resolution_x, s.render.resolution_y = size; s.render.filepath = path; s.render.image_settings.file_format = 'JPEG'; s.view_settings.view_transform = 'AgX'; s.cycles.max_bounces = 5; s.render.threads_mode = 'AUTO'
    if not s.world:
        w = s.world = bpy.data.worlds.new('w'); w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; g = N.new('ShaderNodeTexSky')
        g.sun_elevation = math.radians(sun[0]); g.sun_rotation = math.radians(sun[1]); g.sun_disc = False; L.new(g.outputs[0], N['Background'].inputs[0]); N['Background'].inputs[1].default_value = .1
        l = bpy.data.lights.new('sun', 'SUN'); l.energy = 3.4; l.angle = .01; o = bpy.data.objects.new('sun', l); o.rotation_euler = (math.radians(90 - sun[0]), 0, math.radians(sun[1])); s.collection.objects.link(o)
        if sea:
            me = bpy.data.meshes.new('sea'); me.from_pydata([(-300, -300, 0), (300, -300, 0), (300, 300, 0), (-300, 300, 0)], [], [(0, 1, 2, 3)]); q = bpy.data.objects.new('sea', me); m = bpy.data.materials.new('seaM'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.004, .07, .1, 1); b.inputs['Roughness'].default_value = .06; n = m.node_tree.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 260; n.inputs['Detail'].default_value = 6; u = m.node_tree.nodes.new('ShaderNodeBump'); u.inputs['Distance'].default_value = .12; tc = m.node_tree.nodes.new('ShaderNodeTexCoord'); mp = m.node_tree.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.004, .004, .004); m.node_tree.links.new(tc.outputs['Object'], mp.inputs[0]); m.node_tree.links.new(mp.outputs[0], n.inputs[0]); m.node_tree.links.new(n.outputs[0], u.inputs['Height']); m.node_tree.links.new(u.outputs[0], b.inputs['Normal']); me.materials.append(m); s.collection.objects.link(q)
    c = bpy.data.cameras.new('c'); c.angle = math.radians(fov); c.clip_start = .01; o = bpy.data.objects.new('c', c); s.collection.objects.link(o); f = lambda p: Vector((p[0], -p[2], p[1])); o.location = f(eye); o.rotation_euler = (f(look) - f(eye)).to_track_quat('-Z', 'Y').to_euler(); s.camera = o; bpy.ops.render.render(write_still=True)
