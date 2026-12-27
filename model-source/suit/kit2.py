"""Tools for the metal suit: plates with a light, worn edge, round parts, hoses, and one skeleton for all of it. Metres, y up, z forward, +x is his left."""
import bpy, bmesh, math, json, struct, sys, time, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
LITE = '--lite' in sys.argv; DET = .5 if LITE else 1.; T0 = time.time()
nz = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))

# ---------- the skeleton: name, parent, place ----------
SHO, ELB, WRI = (.232, 1.450, -.012), .290, .280; HIP, KNE, ANK = (.112, .945, 0.), .400, .395
J = [('root', None, (0, 0, 0)), ('hips', 'root', (0, .985, 0)), ('spine', 'hips', (0, 1.09, -.01)), ('chest', 'spine', (0, 1.24, -.01)), ('neck', 'chest', (0, 1.525, -.005)), ('head', 'neck', (0, 1.585, .0))]
for s, k in (('L', 1), ('R', -1)):
    x, y, z = SHO; h = (k * x, y - ELB - WRI, z)
    J += [('shoulder' + s, 'chest', (k * .07, 1.47, -.01)), ('uarm' + s, 'shoulder' + s, (k * x, y, z)), ('pad' + s, 'shoulder' + s, (k * x, y, z)), ('fore' + s, 'uarm' + s, (k * x, y - ELB, z)), ('hand' + s, 'fore' + s, h)]
    for i, (dx, dz) in enumerate(((.026, .026), (.026, -.026), (-.026, 0))): J += [(f'claw{i + 1}{s}', 'hand' + s, (h[0] + k * dx, h[1] - .080, h[2] + dz)), (f'tip{i + 1}{s}', f'claw{i + 1}{s}', (h[0] + k * (dx + (.030 if i < 2 else -.030)), h[1] - .113, h[2] + dz * 1.12))]
    x, y, z = HIP; J += [('thigh' + s, 'hips', (k * x, y, z)), ('knee' + s, 'thigh' + s, (k * x, y - KNE, z)), ('shin' + s, 'thigh' + s, (k * x, y - KNE, z)), ('foot' + s, 'shin' + s, (k * x, y - KNE - ANK, z)), ('thruster' + s, 'chest', (k * .158, 1.33, -.235))]
NM = [j[0] for j in J]; IX = {n: i for i, n in enumerate(NM)}; PA = {j[0]: j[1] for j in J}; Q = {j[0]: np.array(j[2], float) for j in J}
def one(b): w = np.zeros(len(NM)); w[IX[b]] = 1; return w

# ---------- what is collected ----------
MESH = {} # name -> list of (V, N, F, colour, weights)
def corners(V, F, angle=35):
    """smooth inside a surface, sharp where two faces meet at more than the angle. gives new vertices, normals and triangles"""
    F = [tuple(f) for f in F]; fn = []; ar = []
    for f in F:
        n = np.zeros(3); p = V[list(f)]
        for i in range(len(f)): n += np.cross(p[i], p[(i + 1) % len(f)])
        l = np.linalg.norm(n); fn.append(n / max(l, 1e-15)); ar.append(l)
    fn = np.array(fn); key = np.unique(np.round(V, 5), axis=0, return_inverse=True)[1].reshape(-1); at = {}
    for i, f in enumerate(F):
        for v in f: at.setdefault(key[v], []).append(i)
    c = math.cos(math.radians(angle)); out = {}; VV = []; NN = []; T = []
    for i, f in enumerate(F):
        if ar[i] < 1e-12: continue
        ids = []
        for v in f:
            g = [j for j in at[key[v]] if fn[j] @ fn[i] > c]; n = (fn[g] * np.array([ar[j] for j in g])[:, None]).sum(0); n /= max(np.linalg.norm(n), 1e-12); k = (key[v], *np.round(n, 2))
            if k not in out: out[k] = len(VV); VV.append(V[v]); NN.append(n)
            ids.append(out[k])
        T += [(ids[0], ids[a], ids[a + 1]) for a in range(1, len(ids) - 1) if len({ids[0], ids[a], ids[a + 1]}) == 3]
    return np.array(VV), np.array(NN), np.array(T, int)
def put(mesh, V, N, F, col, w, both=True):
    """adds a piece. w: weights for one bone name, an array, or a function of places. both: the same again on the other side"""
    V = np.asarray(V, float); W = np.tile(one(w), (len(V), 1)) if isinstance(w, str) else w(V) if callable(w) else np.asarray(w); C = np.tile(np.asarray(col, float), (len(V), 1)) if np.ndim(col) == 1 else np.asarray(col); MESH.setdefault(mesh, []).append((V, N, F, C, W))
    if both:
        m = np.array([-1, 1, 1.]); X = [IX[n[:-1] + ({'L': 'R', 'R': 'L'}[n[-1]])] if n[-1] in 'LR' else IX[n] for n in NM]; MESH[mesh].append((V * m, N * m, F[:, ::-1], C, W[:, X]))

# ---------- plates ----------
GUN, DARK, MID, SILVER, EDGE, BLACK = (.215, .222, .244), (.105, .110, .123), (.275, .284, .31), (.58, .60, .63), (.60, .62, .65), (.030, .031, .035)
RNG = np.random.default_rng(4)
def solid(V, F, bevel=.005, col=GUN, bone='chest', mesh='metal', both=True, edge=EDGE, flat=14, m=None, wear=.62, seg=1):
    """a closed block with flat faces: its edges are cut off, and the cut shows bare metal"""
    V = np.asarray(V, float); V = V if m is None else V @ m[:3, :3].T + m[:3, 3]; bm = bmesh.new(); vs = [bm.verts.new(v) for v in V]
    for f in F:
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    for f in bm.faces: f.material_index = 0
    E = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(flat)]
    if bevel: bmesh.ops.bevel(bm, geom=E, offset=bevel, offset_type='OFFSET', segments=seg, profile=.5, affect='EDGES', clamp_overlap=True, material=1)
    bm.verts.index_update(); bm.normal_update(); P = np.array([v.co[:] for v in bm.verts]); vn = np.zeros((len(P), 3)); an = np.zeros((len(P), 3))
    for f in bm.faces:
        n = np.array(f.normal) * f.calc_area()
        for v in f.verts: an[v.index] += n; vn[v.index] += n * (f.material_index == 0)
    k = np.linalg.norm(vn, axis=1) < 1e-12; vn[k] = an[k]; vn = nz(vn); out = [{}, {}]; VV, NN, CC, T = [], [], [], []; sd = RNG.uniform(0, 9, 3); col, edge = np.array(col), np.array(edge)
    for f in bm.faces:
        mi = f.material_index; ids = []
        for v in f.verts:
            if v.index not in out[mi]:
                out[mi][v.index] = len(VV); p = P[v.index]; VV.append(p); NN.append(vn[v.index]); q = wear * min(1, max(0, .55 + .34 * (math.sin(p[0] * 61 + sd[0]) + math.sin(p[1] * 47 + sd[1]) + math.sin(p[2] * 53 + sd[2])))); CC.append(col * (1 - q) + edge * q if mi else col)
            ids.append(out[mi][v.index])
        T += [(ids[0], ids[a], ids[a + 1]) for a in range(1, len(ids) - 1)]
    bm.free(); put(mesh, np.array(VV), np.array(NN), np.array(T, int), np.array(CC), bone, both)
def plate(G, th=.016, close=False, **k):
    """a bent sheet of metal. G: rows x columns x 3, the outside. It is made thick toward the inside"""
    G = np.asarray(G, float); r, c = G.shape[:2]
    def fn(i, j): # the way out at a corner
        a = G[min(i + 1, r - 1), j] - G[max(i - 1, 0), j]; b = G[i, (j + 1) % c if close else min(j + 1, c - 1)] - G[i, (j - 1) % c if close else max(j - 1, 0)]; return nz(np.cross(a, b))
    N = np.array([[fn(i, j) for j in range(c)] for i in range(r)]); mid = G.reshape(-1, 3).mean(0); N *= np.sign((N * (G - mid)).sum() + 1e-9); I = G - N * th; V = np.concatenate([G.reshape(-1, 3), I.reshape(-1, 3)]); o = r * c; F = []; cc = c if close else c - 1
    for i in range(r - 1):
        for j in range(cc): a, b = i * c + j, i * c + (j + 1) % c; F += [(a, b, b + c, a + c), (o + a, o + a + c, o + b + c, o + b)]
    for i, e in ((0, 0), (r - 1, 1)):
        for j in range(cc): a, b = i * c + j, i * c + (j + 1) % c; F.append((a, o + a, o + b, b) if not e else (a, b, o + b, o + a))
    if not close:
        for i in range(r - 1): a, b = i * c, (i + 1) * c; F += [(a, b, o + b, o + a), (a + c - 1, o + a + c - 1, o + b + c - 1, b + c - 1)]
    solid(V, F, **k)
def shell(at, rows, angs, th=.016, squash=(1, 1), **k):
    """a plate round a limb. rows: (height, radius) from top to bottom, each a number or one per angle; angle 0 is the front, 90 his outer side"""
    a = np.radians(np.asarray(angs, float)); G = np.zeros((len(rows), len(a), 3))
    for i, q in enumerate(rows):
        y, r = np.broadcast_to(q[0], a.shape), np.broadcast_to(q[1], a.shape); cx, cz = q[2:4] if len(q) > 2 else (0, 0); G[i] = np.stack([at[0] + cx + r * np.sin(a) * squash[0], at[1] + y, at[2] + cz + r * np.cos(a) * squash[1]], 1)
    plate(G, th, **k)
def box(d, m, bevel=.005, **k): h = np.array(d) / 2; V = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]) * h; solid(V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], bevel, m=m, **k)
def slab(outline, z0, z1, m, bevel=.004, **k): # a flat piece cut out of sheet, the outline in x and y
    q = np.asarray(outline, float); n = len(q); V = np.concatenate([np.c_[q, np.full(n, z0)], np.c_[q, np.full(n, z1)]]); solid(V, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], bevel, m=m, **k)

# ---------- round parts ----------
def X(p=(0, 0, 0), r=(0, 0, 0), s=1.):
    from mathutils import Matrix, Euler; s = (s,) * 3 if np.isscalar(s) else s; return np.array(Matrix.LocRotScale(Vector(p), Euler(r, 'XYZ'), Vector(s)))
def to(p, d): from mathutils import Matrix; return np.array(Matrix.Translation(Vector(p)) @ Vector((0, 1, 0)).rotation_difference(Vector(d).normalized()).to_matrix().to_4x4())
def grid(P, mesh, col, bone, both=True, angle=35, flip=False, m=None):
    r, c = P.shape[:2]; V = P.reshape(-1, 3); V = V if m is None else V @ m[:3, :3].T + m[:3, 3]; F = []
    for i in range(r - 1):
        for j in range(c - 1): a = i * c + j; q = (a, a + 1, a + c + 1, a + c); F.append(q[::-1] if flip else q)
    v, n, t = corners(V, F, angle); w = bone
    if np.ndim(col) == 3: from scipy.spatial import cKDTree; col = np.asarray(col).reshape(-1, 3)[cKDTree(V).query(v)[1]]
    put(mesh, v, n, t, col, w, both)
def lathe(prof, m=None, mesh='metal', col=GUN, bone='chest', seg=28, both=True, angle=30, squash=(1, 1), rib=None, edge=None):
    """spins (radius, height) points round y. edge: rows that show bare metal"""
    seg = max(8, int(seg * (.45 + .55 * DET))); q = np.asarray(prof, float); a = np.linspace(0, 2 * math.pi, seg + 1); o = 1 if rib is None else rib(a); P = np.stack([q[:, None, 0] * np.sin(a) * o * squash[0], np.broadcast_to(q[:, None, 1], (len(q), seg + 1)), q[:, None, 0] * np.cos(a) * o * squash[1]], -1); up = q[-1, 1] > q[0, 1]
    C = np.tile(np.array(col, float), (*P.shape[:2], 1))
    if edge is not None: C[list(edge)] = np.array(EDGE) * .8
    grid(P, mesh, C, bone, both, angle, flip=False, m=m)
def path(pts, step):
    p = np.asarray(pts, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for i in range(1, len(q) - 2):
        n = max(1, int(np.linalg.norm(q[i + 1] - q[i]) / step + .5)); t = np.linspace(0, 1, n, endpoint=False)[:, None]; a, b, c, d = q[i - 1:i + 3]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(out + [p[-1:]])
def tube(pts, r, mesh='black', col=BLACK, bone='chest', seg=10, step=.02, both=True, m=None, caps=True, raw=False, squash=(1, 1), angle=40, start=(0, 1, 0)):
    """a bar or hose along a line. r: a number, or a function of the distance along it"""
    seg = max(5, int(seg * (.5 + .5 * DET))); p = np.asarray(pts, float) if raw else path(pts, step); T = nz(np.gradient(p, axis=0)); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; n0 = np.array(start, float); n0 = n0 if abs(n0 @ T[0]) < .9 else np.array([1., 0, 0]); N = []
    for t in T: n0 = nz(n0 - t * (n0 @ t)); N.append(n0)
    N = np.array(N); B = np.cross(T, N); a = np.linspace(0, 2 * math.pi, seg + 1); R = np.array([r(q) for q in d]) if callable(r) else np.full(len(d), float(r)); P = p[:, None] + (N[:, None] * (np.cos(a) * squash[0])[None, :, None] + B[:, None] * (np.sin(a) * squash[1])[None, :, None]) * R[:, None, None]
    if caps: P = np.concatenate([np.broadcast_to(p[:1, None], (1, seg + 1, 3)), P, np.broadcast_to(p[-1:, None], (1, seg + 1, 3))])
    grid(P, mesh, col, bone, both, angle, m=m)

# ---------- light in the corners, and the file ----------
def shade(rays=40, far=.30):
    """how much open water every corner of the suit sees"""
    V, F, o = [], [], 0
    for k, L in MESH.items():
        if k in ('visor', 'inside', 'screen', 'panel'): continue
        for v, n, f, c, w in L: V.append(v); F.append(f + o); o += len(v)
    V, F = np.concatenate(V), np.concatenate(F); tree = BVHTree.FromPolygons(V.tolist(), F.tolist()); g = np.random.default_rng(1); D = nz(g.normal(size=(rays, 3)))
    for k, L in MESH.items():
        if k in ('screen', 'panel'): continue
        for i, (v, n, f, c, w) in enumerate(L):
            u, ix = np.unique(np.round(np.c_[v, n], 3), axis=0, return_inverse=True); ix = ix.reshape(-1); a = np.zeros(len(u))
            for j, q in enumerate(u):
                p, nn = q[:3], q[3:]; d = D * np.where(D @ nn < 0, -1, 1)[:, None]; e = 0.; tot = 0.; o_ = Vector(p + nn * .0015)
                for z in d: k_ = z @ nn; tot += k_; h = tree.ray_cast(o_, Vector(z), far); e += k_ * (1 if h[0] is None else (h[3] / far) ** .7 * .6)
                a[j] = e / tot
            L[i] = (v, n, f, c * (.30 + .70 * a[ix])[:, None], w)
def boxmap(v, n, size=.5):
    k = np.abs(n).argmax(1); return np.where((k == 0)[:, None], v[:, [2, 1]], np.where((k == 1)[:, None], v[:, [0, 2]], v[:, :2])) / size
def save(path_, extras):
    bin_ = bytearray(); views, acc = [], []
    def put_(a, t, ct, target=None, mm=False, norm=False):
        while len(bin_) % 4: bin_.append(0)
        views.append({'buffer': 0, 'byteOffset': len(bin_), 'byteLength': a.nbytes, **({'target': target} if target else {})}); bin_.extend(a.tobytes()); d = {'bufferView': len(views) - 1, 'componentType': ct, 'count': len(a), 'type': t}
        if norm: d['normalized'] = True
        if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        acc.append(d); return len(acc) - 1
    nodes = [{'name': n, 'translation': [float(v) for v in (Q[n] - (Q[PA[n]] if PA[n] else 0))], **({'children': c} if (c := [IX[m] for m in NM if PA[m] == n]) else {})} for n in NM]; ib = np.tile(np.eye(4, dtype=np.float32), (len(NM), 1, 1)); ib[:, 3, :3] = -np.array([Q[n] for n in NM]); skin = {'joints': list(range(len(NM))), 'skeleton': 0, 'inverseBindMatrices': put_(ib.reshape(-1, 16).astype(np.float32), 'MAT4', 5126)}; meshes, top, tot = [], [0], 0
    for name, L in MESH.items():
        o = 0; V, N, F, C, W = [], [], [], [], []
        U = []
        for v, n, f, c, w, *u in L: V.append(v); N.append(n); F.append(f + o); C.append(c); W.append(w); U.append(u[0] if u else boxmap(v, n)); o += len(v)
        V, N, F, C, W, U = map(np.concatenate, (V, N, F, C, W, U)); key = np.round(np.c_[V * 1e4, N * 60, U * 2000, C * 250, W * 100]).astype(np.int64); _, i0, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); V, N, C, W, U, F = V[i0], N[i0], C[i0], W[i0], U[i0], inv.reshape(-1)[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
        k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-9); wi = np.floor(w * 255 + .5).astype(int); wi[:, 0] += 255 - wi.sum(1); k = np.where(wi > 0, k, 0); c4 = np.ones((len(V), 4), np.uint16) * 65535; c4[:, :3] = np.round(C.clip(0, 1) * 65535); tot += len(F)
        at = {'POSITION': put_(V.astype(np.float32), 'VEC3', 5126, 34962, mm=True), 'NORMAL': put_(nz(N).astype(np.float32), 'VEC3', 5126, 34962), 'TEXCOORD_0': put_(U.astype(np.float32), 'VEC2', 5126, 34962), 'COLOR_0': put_(c4, 'VEC4', 5123, 34962, norm=True), 'JOINTS_0': put_(k.astype(np.uint8), 'VEC4', 5121, 34962), 'WEIGHTS_0': put_(wi.astype(np.uint8), 'VEC4', 5121, 34962, norm=True)}; idx = F.reshape(-1).astype(np.uint16 if len(V) < 65535 else np.uint32)
        meshes.append({'name': 'm_' + name, 'primitives': [{'attributes': at, 'indices': put_(idx, 'SCALAR', 5123 if idx.dtype == np.uint16 else 5125, 34963), 'material': len(meshes)}]}); nodes.append({'name': 'm_' + name, 'mesh': len(meshes) - 1, 'skin': 0}); top.append(len(nodes) - 1); print(f'  {name}: {len(V)} corners, {len(F)} triangles')
    while len(bin_) % 4: bin_.append(0)
    js = {'asset': {'version': '2.0', 'generator': 'Manong Diver suit'}, 'scene': 0, 'scenes': [{'nodes': top, 'extras': extras}], 'nodes': nodes, 'meshes': meshes, 'materials': [{'name': m['name'][2:]} for m in meshes], 'skins': [skin], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}]}; j = json.dumps(js, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(path_, 'wb').write(struct.pack('<III', 0x46546c67, 2, 28 + len(j) + len(bin_)) + struct.pack('<II', len(j), 0x4e4f534a) + j + struct.pack('<II', len(bin_), 0x4e4942) + bin_); print('triangles', tot, 'bytes', len(bin_), 'seconds', round(time.time() - T0, 1))
