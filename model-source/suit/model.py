"""model.py OUT.glb [--lite] : the heavy metal diving suit after the design sheet"""
import sys; sys.path.insert(0, '/home/user/suit2')
from kit2 import *
from kit2 import MESH
PI = math.pi; sg = lambda n: max(8, int(n * (.4 + .6 * DET))); A = lambda *a: np.array(a, float)
def mix(*parts): # (bone, share per place)
    W = np.zeros((len(parts[0][1]), len(NM)))
    for b, k in parts: W[:, IX[b]] += k
    return W
def torso(V): y = V[:, 1]; a, b, c = S(1.00, 1.12, y), S(1.15, 1.29, y), S(1.50, 1.57, y); return mix(('hips', 1 - a), ('spine', a * (1 - b)), ('chest', b * (1 - c)), ('neck', c))
def arm(V): y = V[:, 1]; a, b, c = S(1.49, 1.40, y), S(1.160 + .055, 1.160 - .055, y), S(.880 + .02, .880 - .02, y); return mix(('shoulderL', 1 - a), ('uarmL', a * (1 - b)), ('foreL', b * (1 - c)), ('handL', c))
def leg(V): y = V[:, 1]; a, b, c = S(.99, .89, y), S(.545 + .07, .545 - .07, y), S(.15 + .035, .15 - .035, y); return mix(('hips', 1 - a), ('thighL', a * (1 - b)), ('shinL', b * (1 - c)), ('footL', c))
def rows(R, n): # smooth lines through a few cross-sections
    q = np.array(R, float); t = np.linspace(0, len(q) - 1, n); i = np.clip(t.astype(int), 0, len(q) - 2); f = (t - i)[:, None]; g = lambda k: q[np.clip(k, 0, len(q) - 1)]; a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)

# ================= the black suit under the armour =================
CLOTH = A(.030, .031, .036)
def body(R, n, w, both, ribs=(), seg=28, x=0): # R: height, half width, half depth, middle z
    q = rows(R, int(n * (.45 + .55 * DET))); a = np.linspace(0, 2 * PI, sg(seg) + 1); k = np.ones(len(q)); C = np.tile(CLOTH, (len(q), len(a), 1))
    for y0, y1, h, p in ribs: u = S(y0, y0 + .02, q[:, 0]) * S(y1, y1 - .02, q[:, 0]); r = np.cos((q[:, 0] - y0) / p * 2 * PI); k += u * h * r; C *= (1 - .35 * u * (r < 0))[:, None, None]
    P = np.stack([x + (q[:, 1] * k)[:, None] * np.sin(a), np.broadcast_to(q[:, 0, None], (len(q), len(a))), q[:, 3, None] + (q[:, 2] * k)[:, None] * np.cos(a)], -1); P = np.concatenate([np.broadcast_to(P[:1].mean(1, keepdims=True), P[:1].shape), P, np.broadcast_to(P[-1:].mean(1, keepdims=True), P[:1].shape)]); C = np.concatenate([C[:1], C, C[-1:]]); grid(P, 'cloth', C, w, both, 60)
body([(1.565, .098, .095, .0), (1.53, .115, .10, -.005), (1.49, .175, .112, -.012), (1.42, .200, .132, -.012), (1.34, .190, .138, -.008), (1.25, .168, .128, -.006), (1.16, .152, .116, -.004), (1.09, .150, .114, -.002), (1.02, .166, .124, -.004), (.95, .180, .132, -.010), (.89, .150, .118, -.008), (.855, .07, .08, 0)], 46, torso, False, ribs=[(1.09, 1.25, .018, .032)], seg=36)
body([(1.515, .035, .04, -.012), (1.495, .062, .066, -.012), (1.450, .074, .076, -.012), (1.38, .066, .068, -.012), (1.28, .057, .060, -.012), (1.20, .053, .056, -.012), (1.165, .054, .056, -.012), (1.12, .054, .054, -.012), (1.02, .046, .048, -.012), (.93, .036, .038, -.012), (.885, .034, .036, -.012), (.85, .030, .032, -.012)], 58, arm, True, ribs=[(1.125, 1.215, .05, .018), (.868, .915, .06, .014)], x=SHO[0])
body([(.99, .070, .095, -.004), (.93, .096, .108, -.004), (.85, .097, .106, -.004), (.74, .088, .095, 0), (.63, .074, .080, .002), (.545, .068, .074, .002), (.48, .067, .075, -.008), (.40, .068, .078, -.014), (.30, .058, .064, -.010), (.21, .048, .052, -.004), (.15, .046, .050, 0), (.11, .044, .048, 0)], 66, leg, True, ribs=[(.50, .60, .045, .020), (.135, .19, .05, .015)], x=HIP[0])
# soft black panels on the belly
for i, (y0, y1, w) in enumerate(((1.246, 1.196, .098), (1.190, 1.142, .092), (1.136, 1.094, .088))):
    G = [[(x * w, y - (.006 if abs(x) < .1 else 0) * (y == y1), .1385 - .012 * i * .6 - .055 * abs(x) ** 2.2) for x in (.06, .55, 1)] for y in (y0, y1)]; plate(G, .012, col=A(.040, .042, .047), edge=A(.10, .105, .115), bone=torso, mesh='black', bevel=.0045)
    shell((0, 0, -.004), [(y0 - .004, .158), (y1 + .002, .154)], (52, 72, 92), .010, squash=(1.0, .80), col=A(.034, .035, .040), edge=A(.09, .094, .104), bone=torso, mesh='black', bevel=.004)

# ================= armour of the body =================
def front(cols, R, z=(0, .018, .07), k=None): # rows: height, half width, depth in the middle
    c = [-1, -.72, -.40, .40, .72, 1]; d = dict(zip((1, .72, .40), (z[2], z[1], z[0]))); return [[(a * w, y, zz - d[abs(a)] * (1 if k is None else k[i])) for a in c] for i, (y, w, zz) in enumerate(cols if R is None else R)]
plate(front(None, [(1.502, .122, .106), (1.464, .166, .134), (1.398, .190, .154), (1.316, .172, .158), (1.258, .120, .142)], (0, .014, .062)), .020, col=GUN, bone='chest', both=False, bevel=.0065)
slab([(-.038, -.005), (-.033, -.010), (.033, -.010), (.038, -.005), (.038, .005), (.033, .008), (-.033, .008), (-.038, .005)], -.002, .003, X((0, 1.448, .1385), (-.29, 0, 0)), .002, col=DARK, bone='chest', both=False); slab([(-.027, -.0035), (.027, -.0035), (.027, .0035), (-.027, .0035)], 0, .0042, X((0, 1.448, .1385), (-.29, 0, 0)), .001, mesh='black', col=BLACK, edge=BLACK, bone='chest', both=False)
shell((0, 0, -.006), [(1.415, .196), (1.36, .206), (1.29, .188), (1.245, .172)], (62, 82, 104, 124), .014, squash=(1, .82), col=DARK, bone='chest') # the ribs, beside the plate
for y in (1.375, 1.325): box((.004, .016, .046), X((.2065 - (.004 if y < 1.35 else 0), y, .008), (0, -.10, 0)), .0016, col=MID, bone='chest')
# the yoke: closed plates round the neck
an = np.arange(0, 360, 30); plate([[(w * math.sin(math.radians(a)), y + (.010 * abs(math.sin(math.radians(a))) if i == 0 else 0), z + d * math.cos(math.radians(a))) for a in an] for i, (y, w, d, z) in enumerate(((1.548, .112, .110, .004), (1.515, .150, .116, -.004), (1.478, .190, .120, -.010), (1.432, .208, .126, -.018)))], .012, close=True, col=DARK, bone='chest', both=False, bevel=.005)
lathe([(.100, -.022), (.122, -.022), (.126, -.018), (.126, -.004), (.119, .002), (.119, .010), (.126, .014), (.126, .024), (.120, .029), (.098, .029)], X((0, 1.556, .006), (.10, 0, 0)), col=MID, bone='neck', seg=44, both=False, edge=(2, 7)); lathe([(.1195, .001), (.123, .003), (.123, .009), (.1195, .011)], X((0, 1.556, .006), (.10, 0, 0)), 'black', BLACK, 'neck', 40, both=False)
# belt, buckle, pouches, and the plate below
def ring(y0, y1, w, d, z, t, mesh, col, seg=40, bone='hips', edge=EDGE): a = np.linspace(0, 2 * PI, sg(seg) + 1); q = [(y0, -.008), (y0, t - .002), (y0 - .002, t), (y1 + .002, t), (y1, t - .002), (y1, -.008)]; grid(np.stack([np.stack([(w + r) * np.sin(a), np.full(len(a), y), z + (d + r) * np.cos(a)], 1) for y, r in q]), mesh, col, bone, False, 30)
ring(1.092, 1.046, .164, .124, -.003, .012, 'black', A(.034, .035, .040))
slab([(-.036, -.022), (-.030, -.028), (.030, -.028), (.036, -.022), (.036, .022), (.030, .028), (-.030, .028), (-.036, .022)], -.004, .010, X((0, 1.069, .1345)), .003, col=SILVER, bone='hips', both=False); slab([(-.021, -.016), (.021, -.016), (.021, .016), (-.021, .016)], .008, .0135, X((0, 1.069, .1345)), .002, col=DARK, bone='hips', both=False); box((.007, .026, .005), X((0, 1.069, .1485)), .0015, col=SILVER, bone='hips', both=False)
for a, w, d in ((46, .056, .030), (82, .058, .030), (134, .060, .032)): r = math.radians(a); box((w, .058, d), X((.172 * math.sin(r), 1.066, -.003 + .132 * math.cos(r)), (0, math.atan2(math.sin(r) / .164, math.cos(r) / .124), 0)), .006, col=DARK if a > 50 else MID, bone='hips'); box((w * .72, .012, .006), X((.190 * math.sin(r), 1.079, -.003 + .150 * math.cos(r)), (0, math.atan2(math.sin(r) / .164, math.cos(r) / .124), 0)), .002, col=GUN, bone='hips')
plate([[(x * w, y, z - q) for x, q in ((-1, .034), (-.5, 0), (.5, 0), (1, .034))] for y, w, z in ((1.040, .078, .138), (.985, .092, .152), (.930, .066, .150), (.868, .030, .108))], .016, col=GUN, bone='hips', both=False, bevel=.0055)
plate([[(x * w, y, -z + q) for x, q in ((1, .030), (.5, 0), (-.5, 0), (-1, .030))] for y, w, z in ((1.038, .080, .132), (.985, .090, .146), (.925, .060, .140))], .014, col=A(.040, .042, .047), edge=A(.10, .105, .115), mesh='black', bone='hips', both=False)
shell((0, 0, -.006), [(1.036, .176), (.985, .192), (.955, .190)], (58, 80, 104, 126), .012, squash=(1, .74), col=DARK, bone='hips')

# ================= helmet =================
C = A(0, 1.690, .004); R3 = A(.150, .166, .160); UP0, DN, SIDE = 35, 29, 57 # the opening, in degrees
def ball(az, el, k=1.): az, el = np.radians(az), np.radians(el); return C + np.stack([np.cos(el) * np.sin(az), np.sin(el), np.cos(el) * np.cos(az)], -1) * R3 * (k if np.ndim(k) == 0 else np.asarray(k)[..., None])
def hole(t, g=0, p=3.6): # a rounded opening: angle t round it, g degrees wider
    c, s = np.cos(t), np.sin(t); r = (np.abs(c) ** p + np.abs(s) ** p) ** (-1 / p); return r * c * (SIDE + g), 3 + r * s * ((UP0 + DN) / 2 + g)
def inside(az, el, g=0, p=3.6): return (np.abs(az / (SIDE + g)) ** p + np.abs((el - 3) / ((UP0 + DN) / 2 + g)) ** p) < 1
n1, n2 = (72, 40) if DET == 1 else (40, 22); az, el = np.meshgrid(np.linspace(-180, 180, n1 + 1), np.linspace(90, -46, n2 + 1)); P = ball(az, el); keep = ~inside(az, el, 1.5)
def patch(P, ok, mesh, col, bone, angle=35):
    r, c = P.shape[:2]; F = [(i * c + j, i * c + j + 1, (i + 1) * c + j + 1, (i + 1) * c + j)[::-1] for i in range(r - 1) for j in range(c - 1) if ok[i:i + 2, j:j + 2].any()]; v, n, t = corners(P.reshape(-1, 3), F, angle); put(mesh, v, n, t, col, bone, False)
patch(P, keep, 'helmet', GUN, 'head')
def band(pts, nrm, prof, mesh, col, bone, both=False, close=True, edge=()): # a moulding along a line on the helmet: prof (sideways, out)
    pts, nrm = np.asarray(pts), nz(np.asarray(nrm)); T = nz(np.roll(pts, -1, 0) - np.roll(pts, 1, 0)) if close else nz(np.gradient(pts, axis=0)); sd = nz(np.cross(nrm, T)); G = np.stack([pts + sd * a + nrm * b for a, b in prof]); CC = np.tile(np.array(col, float), (*G.shape[:2], 1))
    for e in edge: CC[e] = np.array(EDGE) * .85
    if close: G = np.concatenate([G, G[:, :1]], 1); CC = np.concatenate([CC, CC[:, :1]], 1)
    v, n, t = corners(G.reshape(-1, 3), [(i * G.shape[1] + j, i * G.shape[1] + j + 1, (i + 1) * G.shape[1] + j + 1, (i + 1) * G.shape[1] + j) for i in range(len(G) - 1) for j in range(G.shape[1] - 1)], 28); c = nz(n * 0 + 1); a_ = v - C
    if (n * a_).sum() < 0: n = -n; t = t[:, ::-1]
    from scipy.spatial import cKDTree; put(mesh, v, n, t, CC.reshape(-1, 3)[cKDTree(G.reshape(-1, 3)).query(v)[1]], bone, both)
t = np.linspace(0, 2 * PI, 72 if DET == 1 else 40, endpoint=False); a_, e_ = hole(t, 3.2); p0 = ball(a_, e_); nn = (p0 - C) / R3 ** 2; band(p0, nn, [(-.0135, -.012), (-.0135, .007), (-.0100, .0115), (.0045, .0135), (.0085, .0105), (.0100, -.003), (.0100, -.016)], 'helmet', MID, 'head', edge=(2, 3))
a_, e_ = hole(t, .4); p0 = ball(a_, e_); band(p0, (p0 - C) / R3 ** 2, [(-.006, .004), (-.0045, .0075), (.0015, .0068), (.004, -.002)], 'rim', BLACK, 'head')
s_ = np.linspace(0, 1, 11 if DET == 1 else 8); tt = np.linspace(0, 2 * PI, 49 if DET == 1 else 33); a_, e_ = hole(tt, .6); G = np.stack([ball(a_ * s, 3 + (e_ - 3) * s, .985 + .022 * (1 - s ** 2)) for s in s_]); v, n, tr = corners(G.reshape(-1, 3), [(i * G.shape[1] + j, i * G.shape[1] + j + 1, (i + 1) * G.shape[1] + j + 1, (i + 1) * G.shape[1] + j) for i in range(len(s_) - 1) for j in range(G.shape[1] - 1)], 80)
if (n[:, 2]).sum() < 0: n = -n; tr = tr[:, ::-1]
put('visor', v, n, tr, A(1, 1, 1), 'head', False)
# the raised band over the top, the seam round the back, and the chin
e2 = np.linspace(UP0 + 9, 180 + 32, 34 if DET == 1 else 18); p0 = np.stack([ball(0, e) if e <= 90 else ball(180, 180 - e) for e in e2]); band(p0, (p0 - C) / R3 ** 2, [(-.042, -.006), (-.040, .0035), (-.034, .0060), (.034, .0060), (.040, .0035), (.042, -.006)], 'helmet', MID, 'head', close=False, edge=(2, 3))
a2 = np.linspace(SIDE + 14, 360 - SIDE - 14, 40 if DET == 1 else 22); p0 = ball(a2, np.full(len(a2), 34.)); band(p0, (p0 - C) / R3 ** 2, [(-.0035, .0002), (-.0015, .0022), (.0015, .0022), (.0035, .0002)], 'helmet', DARK, 'head', close=False)
p0 = ball(np.linspace(-180, 180, 48, endpoint=False), np.full(48, -36.)); band(p0, (p0 - C) / R3 ** 2 * [1, .3, 1], [(-.016, -.004), (-.014, .0075), (.012, .0095), (.015, .006), (.016, -.004)], 'helmet', DARK, 'head', edge=(2,))
# ears and lamps
m = to((.146, 1.700, -.030), (1, 0, 0)); lathe([(.050, -.012), (.050, .006), (.046, .011), (.034, .012), (.032, .018), (.026, .021), (1e-4, .021)], m, 'helmet', GUN, 'head', 30, edge=(2, 5)); lathe([(.012, .020), (.012, .024), (1e-4, .025)], m, 'helmet', SILVER, 'head', 14)
box((.030, .046, .060), X((.176, 1.712, .012), (0, .05, 0)), .007, mesh='helmet', col=DARK, bone='head'); m = X((.186, 1.712, .040), (PI / 2, 0, 0)); lathe([(1e-4, -.030), (.024, -.028), (.031, -.018), (.031, .022), (.036, .026), (.037, .046), (.034, .050), (.030, .049), (.0285, .040)], m, 'helmet', GUN, 'head', 30, edge=(5, 6)); lathe([(.0365, -.004), (.0365, .004)], m, 'helmet', BLACK, 'head', 24); lathe([(.0290, .0405), (.020, .0445), (1e-4, .0460)], m, 'lamp', A(1, 1, 1), 'head', 24)
# a small breathing port under the visor
for x in (.034,): lathe([(.0125, -.006), (.0125, .004), (.010, .006), (1e-4, .006)], to((x, 1.5895, .1235), (.22, -.30, 1)), 'helmet', DARK, 'head', 12)

# ================= shoulders and arms =================
s0 = A(*SHO); U = s0 - [0, ELB, 0]; Hd = U - [0, WRI, 0]
def dome(E, Z, ax, th, **k): plate([[(s0[0] + ax[0] * math.cos(math.radians(e)) * math.cos(math.radians(z)) + o[0], s0[1] + ax[1] * math.sin(math.radians(e)) + o[1], s0[2] + ax[2] * math.cos(math.radians(e)) * math.sin(math.radians(z))) for z in Z] for e, *o in E], th, **k)
dome([(80, 0, .004), (50, 0, .002), (18, 0, 0), (-10, .002, -.004)], (112, 72, 30, -30, -72, -112), (.116, .108, .122), .017, col=GUN, bone='padL', bevel=.0065)
dome([(-4, -.004, -.004), (-34, -.004, -.012), (-62, .016, -.010)], (92, 58, 22, -22, -58, -92), (.112, .102, .116), .014, col=MID, bone='padL', bevel=.005)
shell(s0, [(-.128, .076), (-.168, .077), (-.215, .069)], (48, 78, 108, 138), .011, col=DARK, bone='uarmL'); lathe([(.0635, -.004), (.0655, 0), (.0655, .012), (.0635, .016)], X(s0 - [0, .240, 0]), 'black', A(.040, .042, .047), 'uarmL', 24)
lathe([(.040, -.012), (.040, .010), (.035, .017), (.016, .019), (.014, .016), (1e-4, .016)], to(U + [.050, .0, -.010], (1, 0, -.25)), col=GUN, bone='foreL', seg=20, edge=(2,))
# forearm: a big outer shell, a smaller inner one, a dark gap between them
out = (-34, -8, 24, 66, 90, 114, 156, 190); dy = A(-.028, -.026, -.014, .010, .016, .010, -.014, -.026); shell(U, [(-.022 + dy, .066), (-.062 + dy * .5, .078), (-.150, .080), (-.218, .066), (-.238, .057)], out, .014, squash=(1, 1.02), col=GUN, bone='foreL', bevel=.0055)
shell(U, [(-.060, .068), (-.150, .070), (-.214, .058)], (212, 240, 270, 298, 312), .012, col=DARK, bone='foreL', bevel=.0045)
slab([(-.020, -.060), (.020, -.060), (.024, -.045), (.026, .040), (.018, .054), (-.018, .054), (-.026, .040), (-.024, -.045)], -.004, .007, X(U + [.0755, -.118, 0], (-.045, PI / 2, 0)) , .003, col=MID, bone='foreL'); lathe([(.046, .006), (.056, .004), (.059, -.001), (.059, -.014), (.055, -.019), (.044, -.020)], X(U - [0, .243, 0]), col=MID, bone='foreL', seg=26, edge=(2, 3)); lathe([(.050, .009), (.056, .007), (.056, .002), (.05, 0)], X(U - [0, .243, 0]), 'black', BLACK, 'foreL', 24)
sc = X(U + [0, -.112, .0795], (.0, 0, 0)); box((.066, .048, .012), sc, .004, mesh='black', col=A(.034, .035, .040), edge=A(.10, .105, .115), bone='foreL')
def pane(w, h, m, mesh, bone, both=True):
    V = np.array([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)]) @ m[:3, :3].T + m[:3, 3]; N = np.tile(m[:3, 2], (4, 1)); U = np.array([(0, 1), (1, 1), (1, 0), (0, 0)], float); F = np.array([(0, 1, 2), (0, 2, 3)]); c = np.ones((4, 3)); MESH.setdefault(mesh, []).append((V, N, F, c, np.tile(one(bone), (4, 1)), U))
    if both: k = np.array([-1, 1, 1.]); MESH[mesh].append((V * k, N * k, F[:, ::-1], c, np.tile(one(bone[:-1] + 'R'), (4, 1)), U * [-1, 1] + [1, 0]))
pane(.056, .036, sc @ X((0, 0, .0064)), 'screen', 'foreL')
# the hand: a joint, a block, and three claws
lathe([(1e-4, .012), (.030, .008), (.036, -.004), (.036, -.016), (.030, -.026), (1e-4, -.030)], X(Hd), 'black', A(.040, .042, .047), 'handL', 22); lathe([(.026, -.020), (.041, -.022), (.043, -.026), (.043, -.036), (.040, -.040), (.02, -.041)], X(Hd), col=MID, bone='handL', seg=24, edge=(2, 3))
solid([(x, y, z) for y, a, b in ((-.036, .030, .034), (-.060, .036, .040), (-.088, .024, .036)) for x, z in ((-a, -b), (a, -b), (a, b), (-a, b))] @ np.eye(3) + Hd, [(0, 1, 2, 3), (8, 9, 10, 11)[::-1]] + [(4 * r + j, 4 * r + (j + 1) % 4, 4 * r + 4 + (j + 1) % 4, 4 * r + 4 + j) for r in (0, 1) for j in range(4)], .005, col=GUN, bone='handL')
def claw(f, sx, z, k): # sx: which side of the hand; z: where across; k: size
    h = Q[f'claw{f}L']; e = Q[f'tip{f}L']; W0 = lambda q: A(sx * q[0], q[1], z + (z * .12 if q[1] < -.10 else 0)) + Hd
    lathe([(1e-4, -.0135), (.0125, -.0135), (.0125, .0135), (1e-4, .0135)], to(h, (0, 0, 1)), 'black', A(.09, .092, .10), 'handL', 14); lathe([(1e-4, -.0155), (.0065, -.0155), (.0065, .0155), (1e-4, .0155)], to(h, (0, 0, 1)), col=SILVER, bone='handL', seg=10)
    q = [(.019, -.071), (.037, -.077), (.069, -.104), (.066, -.122), (.049, -.124), (.021, -.092)]; V = [(*W0(a)[:2], W0(a)[2] + d) for d in (-.0095, .0095) for a in q]; n = len(q); solid(V, [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], .003, col=MID, bone=f'claw{f}L'); lathe([(1e-4, -.0125), (.0105, -.0125), (.0105, .0125), (1e-4, .0125)], to(e, (0, 0, 1)), 'black', A(.09, .092, .10), f'claw{f}L', 14)
    L = path([A(.052, -.100), A(.075, -.132), A(.080, -.168), A(.068, -.206), A(.040, -.240), A(.012, -.262)], .02 if DET == 1 else .035); L = A(.056, -.113) + (L - A(.056, -.113)) * k; T = nz(np.gradient(L, axis=0)); N = np.stack([-T[:, 1], T[:, 0]], 1); u = np.linspace(0, 1, len(L)); wd = .0235 * (1 - u ** 1.7) + .0006 + .003 * np.sin(PI * u); th = .0115 * (1 - u ** 2) + .0008; G = []
    for p, nn_, w, h_ in zip(L, N, wd, th): G.append([(*W0(p + nn_ * w * a)[:2], W0(p)[2] + b * h_) for a, b in ((.95, 0), (.35, 1), (-.70, .62), (-.95, 0), (-.70, -.62), (.35, -1))]) # a sharp back, a blunt inside
    G = np.array(G); c = 6; V = G.reshape(-1, 3); r = len(G); solid(V, [tuple(range(c)), tuple(range((r - 1) * c, r * c))] + [(i * c + j, i * c + (j + 1) % c, (i + 1) * c + (j + 1) % c, (i + 1) * c + j) for i in range(r - 1) for j in range(c)], .0022, col=A(.40, .41, .435), edge=A(.8, .81, .83), flat=26, bone=f'tip{f}L')
claw(1, 1, .026, 1.1); claw(2, 1, -.026, 1.1); claw(3, -1, 0., 1.08)

# ================= legs =================
h0 = A(*HIP); K0 = h0 - [0, KNE, 0]; F0 = K0 - [0, ANK, 0]
a = (-42, -14, 22, 62, 96, 130); shell(h0, [(A(-.118, -.092, -.062, -.030, -.024, -.052), .112), (A(-.150, -.130, -.110, -.085, -.080, -.100), A(.112, .121, .124, .122, .120, .114)), (-.235, A(.103, .113, .117, .116, .112, .106)), (A(-.292, -.318, -.330, -.316, -.300, -.285), A(.090, .098, .101, .101, .098, .092))], a, .016, squash=(1, 1.02), col=GUN, bone='thighL', bevel=.0065)
shell(h0, [(-.175, .101), (-.235, .098), (-.292, .089)], (150, 168, 192, 212), .010, col=A(.040, .042, .047), edge=A(.10, .105, .115), mesh='black', bone='thighL')
shell(h0, [(-.128, .1275), (-.148, .1285)], (30, 62, 94), .006, col=DARK, bone='thighL', bevel=.0025)
a = (-58, -26, 26, 58); shell(K0, [(A(.050, .064, .064, .050), .083), (.022, A(.092, .107, .107, .092)), (-.030, A(.091, .106, .106, .091)), (A(-.058, -.074, -.074, -.058), .086)], a, .016, col=MID, bone='kneeL', bevel=.006)
for s in (1, -1): lathe([(.036, -.010), (.036, .006), (.031, .012), (.014, .013), (.012, .010), (1e-4, .010)], to(K0 + [s * .068, .0, -.004], (s, 0, 0)), col=DARK, bone='kneeL', seg=20, edge=(2,)) if s > 0 or DET == 1 else None
a = (-78, -46, -16, 16, 46, 78); shell(K0, [(A(-.092, -.088, -.082, -.082, -.088, -.092), A(.076, .083, .088, .088, .083, .076)), (-.150, A(.082, .089, .095, .095, .089, .082)), (-.245, A(.070, .078, .086, .086, .078, .070)), (-.322, A(.060, .067, .076, .076, .067, .060))], a, .014, col=GUN, bone='shinL', bevel=.0055)
a = (98, 128, 162, 198, 232, 262); shell(K0 + [0, 0, -.010], [(A(-.070, -.058, -.050, -.050, -.058, -.070), .078), (-.120, A(.084, .090, .093, .093, .090, .084)), (-.190, A(.078, .084, .088, .088, .084, .078)), (-.262, .064)], a, .014, col=GUN, bone='shinL', bevel=.0055)
lathe([(.060, .012), (.0665, .010), (.0665, -.010), (.060, -.012)], X(K0 - [0, .325, 0]), 'black', A(.040, .042, .047), 'shinL', 24)
# boots
f = F0; prof = [(-.128, .040, .020, .060), (-.118, .050, .046, .088), (-.060, .054, .058, .092), (-.020, .054, .058, .090)]
def shoe(R, th, z0=.026, **k): plate([[(f[0] - w, z0, f[2] + z), (f[0] - w * .98, z0 + a, f[2] + z), (f[0] - w * .55, z0 + b, f[2] + z), (f[0] + w * .55, z0 + b, f[2] + z), (f[0] + w * .98, z0 + a, f[2] + z), (f[0] + w, z0, f[2] + z)] for z, w, a, b in R], th, **k)
G = rows([(-.112, .046, .100), (-.06, .052, .118), (.0, .054, .125), (.07, .056, .098), (.14, .057, .076), (.205, .046, .058)], 14); tn = np.linspace(0, 2 * PI, sg(20) + 1); grid(np.concatenate([np.broadcast_to(A(f[0], .05, f[2] - .112), (1, len(tn), 3)), np.stack([np.stack([f[0] + w * np.cos(tn), .022 + h_ * .5 + h_ * .5 * np.sin(tn), np.full(len(tn), f[2] + z)], 1) for z, w, h_ in G]), np.broadcast_to(A(f[0], .05, f[2] + .205), (1, len(tn), 3))]), 'cloth', CLOTH, 'footL', True, 60)
shoe([(-.130, .044, .018, .052), (-.116, .056, .050, .094), (-.070, .061, .062, .106), (-.024, .061, .058, .102)], .012, col=GUN, bone='footL', bevel=.0055)
shoe([(.052, .064, .042, .100), (.110, .067, .040, .080), (.148, .068, .036, .066)], .012, col=MID, bone='footL', bevel=.0055)
shoe([(.136, .071, .044, .076), (.190, .069, .040, .064), (.232, .056, .026, .040), (.246, .046, .012, .018)], .012, col=GUN, bone='footL', bevel=.006)
plate([[(f[0] + x * w, y, f[2] + z - q) for x, q in ((-1, .026), (-.45, 0), (.45, 0), (1, .026))] for y, w, z in ((f[1] + .062, .050, .078), (f[1] + .020, .058, .088), (f[1] - .020, .060, .096), (f[1] - .046, .060, .112))], .012, col=GUN, bone='footL', bevel=.005)
for s in (1, -1): lathe([(.036, -.014), (.036, .006), (.031, .012), (.015, .013), (.013, .010), (1e-4, .010)], to(F0 + [s * .056, -.002, -.006], (s, 0, 0)), col=MID, bone='footL', seg=20, edge=(2,))
o = [(-.046, -.130), (.046, -.130), (.060, -.112), (.064, .040), (.074, .140), (.070, .200), (.052, .246), (-.052, .246), (-.070, .200), (-.074, .140), (-.064, .040), (-.060, -.112)]; solid([(f[0] + x, y, f[2] + z) for y in (0, .028) for x, z in o], [tuple(range(12)), tuple(range(12, 24))] + [(i, (i + 1) % 12, 12 + (i + 1) % 12, 12 + i) for i in range(12)], .005, mesh='black', col=A(.05, .052, .056), edge=A(.12, .125, .13), bone='footL')
if DET == 1: [box((.120 if z < .1 else .130, .006, .014), X((f[0], .0, f[2] + z)), .002, mesh='black', col=BLACK, edge=BLACK, bone='footL') for z in np.linspace(-.10, .20, 7)]
lathe([(.0245, -.006), (.0245, .008), (.021, .010), (.019, .004), (1e-4, .003)], to(f + [0, -.098, -.128], (0, -.30, -1)), col=DARK, bone='footL', seg=18, edge=(1, 2)); lathe([(.0185, .0046), (1e-4, .0048)], to(f + [0, -.098, -.128], (0, -.30, -1)), 'glow', A(1, 1, 1), 'footL', 16)

# ================= the back: tank, hoses, thrusters =================
solid([(x, y, z) for y, w, d in ((1.190, .100, .028), (1.215, .125, .040), (1.455, .130, .040), (1.485, .105, .028)) for x, z in ((-w, -.150), (w, -.150), (w, -.150 - d), (-w, -.150 - d))], [(0, 1, 2, 3), (12, 13, 14, 15)] + [(4 * r + j, 4 * r + (j + 1) % 4, 4 * r + 4 + (j + 1) % 4, 4 * r + 4 + j) for r in range(3) for j in range(4)], .008, mesh='black', col=A(.040, .042, .047), edge=A(.10, .105, .115), bone='chest', both=False)
box((.20, .30, .05), X((0, 1.335, -.140)), .01, mesh='black', col=BLACK, edge=BLACK, bone='chest', both=False)
TK = X((0, 0, -.262)); lathe([(1e-4, 1.090), (.034, 1.092), (.058, 1.102), (.067, 1.122), (.067, 1.500), (.063, 1.528), (.049, 1.553), (.030, 1.566), (.022, 1.570)], TK, col=A(.50, .515, .54), bone='chest', seg=40, both=False, angle=50); lathe([(.024, 1.566), (.024, 1.580), (.018, 1.584), (.018, 1.602), (1e-4, 1.604)], TK, col=SILVER, bone='chest', seg=20, both=False)
for y in (1.180, 1.440): lathe([(.0665, y - .002), (.0715, y), (.0715, y + .036), (.0665, y + .038)], TK, 'black', A(.032, .033, .037), 'chest', 36, both=False); box((.034, .030, .010), X((0, y + .018, -.336)), .003, col=DARK, bone='chest', both=False); box((.058, .044, .055), X((.075, y + .018, -.215)), .006, col=DARK, bone='chest')
box((.044, .026, .030), X((0, 1.603, -.262)), .005, col=MID, bone='chest', both=False); lathe([(.0095, -.050), (.0095, .050)], to((0, 1.603, -.262), (1, 0, 0)), col=SILVER, bone='chest', seg=12, both=False); lathe([(1e-4, .050), (.0145, .050), (.0165, .053), (.0165, .066), (.0145, .069), (1e-4, .069)], to((0, 1.603, -.262), (1, 0, 0)), 'black', A(.08, .082, .09), 'chest', 14); lathe([(.008, .010), (.008, .022), (.016, .024), (.016, .034), (1e-4, .036)], X((0, 1.603, -.262)), col=DARK, bone='chest', seg=14, both=False)
def corr(p=.0125, r=.0165, d=.0032): return lambda q: r + d * (1 if (q / p) % 1 < .5 else -1) * 1.
def hose(pts, w, r=.0165, seg=12): # a ribbed hose
    p = path(pts, .00625 if DET == 1 else .0125); k = np.arange(len(p)); R_ = r + .0026 * np.where((k // (2 if DET == 1 else 1)) % 2 == 0, 1, -1); dd = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; tube(p, lambda q: np.interp(q, dd, R_), 'black', BLACK * 1 if False else A(.032, .033, .037), w, seg, raw=True, angle=60)
HP = [(.092, 1.588, .098), (.128, 1.566, .100), (.158, 1.545, .066), (.166, 1.556, .0), (.158, 1.560, -.070), (.135, 1.530, -.150), (.118, 1.485, -.195), (.108, 1.450, -.215)]
def hosew(V): z = V[:, 2] - (V[:, 1] - 1.56) * .3; k = S(.03, .09, z); return mix(('head', k * .85), ('neck', S(-.04, .05, z) * (1 - k * .85)), ('chest', (1 - S(-.04, .05, z)) * (1 - k * .85)))
hose(HP, hosew); lathe([(.021, -.008), (.0225, -.004), (.0225, .010), (.019, .013)], to((.092, 1.588, .098), (.75, -.45, .25)), 'helmet', MID, 'head', 16, edge=(1, 2)); lathe([(.022, -.010), (.022, .012), (.018, .015)], to((.107, 1.444, -.217), (.15, .75, .35)), col=MID, bone='chest', seg=16, edge=(1,))
# a thruster on each side of the pack: it pushes toward the feet
q = Q['thrusterL']; m = X(q); lathe([(1e-4, .128), (.022, .125), (.036, .114), (.042, .098), (.042, -.070), (.046, -.078), (.050, -.090), (.050, -.122), (.046, -.128), (.038, -.126), (.034, -.108), (.030, -.098)], m, col=GUN, bone='thrusterL', seg=30, edge=(7, 8)); lathe([(.0420, .040), (.0455, .042), (.0455, .074), (.0420, .076)], m, 'black', A(.032, .033, .037), 'thrusterL', 26); lathe([(.0420, -.044), (.0455, -.042), (.0455, -.018), (.0420, -.016)], m, 'black', A(.032, .033, .037), 'thrusterL', 26)
lathe([(.0315, -.099), (.018, -.103), (1e-4, -.104)], m, 'black', A(.02, .022, .026), 'thrusterL', 22); lathe([(.0355, -.121), (.0310, -.1035), (.0265, -.1025)], m, 'glow', A(.55, .55, .55), 'thrusterL', 24); lathe([(.0165, -.1045), (.010, -.1085), (1e-4, -.1100)], m, 'glow', A(1, 1, 1), 'thrusterL', 18)
box((.050, .030, .034), X(q + [-.050, .058, .020]), .005, col=DARK, bone='thrusterL'); box((.050, .030, .034), X(q + [-.050, -.030, .020]), .005, col=DARK, bone='thrusterL'); tube([q + [.030, .100, -.022], q + [.052, .060, -.040], q + [.056, 0, -.044], q + [.050, -.050, -.034], q + [.036, -.074, -.022]], .0065, 'black', A(.032, .033, .037), 'thrusterL', 8, .02)

# ================= what he sees when he looks down: a small panel under the chin =================
m0 = X((0, 1.5150, .158), (-1.02, 0, 0)); box((.200, .058, .020), m0, .006, mesh='inside', col=A(.034, .035, .040), edge=A(.22, .23, .25), bone='chest', both=False); pane(.090, .044, m0 @ X((0, 0, .0106)), 'panel', 'chest', False)
for s in (1, -1): q = m0 @ X((s * .073, 0, .009), (PI / 2, 0, 0)); lathe([(.0205, -.002), (.0205, .006), (.0175, .007), (.0168, .003), (1e-4, .003)], q, 'inside', SILVER, 'chest', 24, both=False)
