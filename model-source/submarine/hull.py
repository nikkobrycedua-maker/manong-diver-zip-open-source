"""The small submarine, model 01, after the maker's blueprint: 5.0 m long, 2.5 m wide, 2.0 m high. Metres; x to the pilot's left, y up, z to the front.
The Creator asked for a bigger one: everything here is in the blueprint's own metres and is made BIG times as large at the end (10 x 5 x 4 m), moved so that the floor inside is at y = -.98.
Each surface name says what it is made of; paint.py gives it its colour."""
import sys; sys.path[:0] = ['./sub5', './suit']
import kit, math, numpy as np
from kit import Part, X, bend
from mathutils import Matrix, Vector
PI = math.pi; BIG, MOVE = 2., np.array([0, .35, -.26]); big = lambda p: tuple(np.asarray(p, float) * BIG + MOVE); ZF, LOW, CY = 1.25, -1.13, -.30 # the front of the lamps, the lowest point, the height of the sill
AX = -.22 # height of the propeller's axis
def to(p, d): return np.array(Matrix.Translation(Vector(p)) @ Vector((0, 1, 0)).rotation_difference(Vector(d).normalized()).to_matrix().to_4x4())
def turn(a): return np.array(Matrix.Rotation(a, 4, 'Y'))
ZM = X(r=(PI / 2, 0, 0)) # a lathe along z: its height runs to the front
def pch(x, y, q):
    x, y, q = map(lambda v: np.asarray(v, float), (x, y, q)); h = np.diff(x); s = np.diff(y) / h; m = np.r_[s[0], [0 if a * b <= 0 else 2 * a * b / (a + b) for a, b in zip(s[:-1], s[1:])], s[-1]]; k = np.clip(np.searchsorted(x, q) - 1, 0, len(x) - 2); t = np.clip((q - x[k]) / h[k], 0, 1)
    return (2 * t ** 3 - 3 * t * t + 1) * y[k] + (t ** 3 - 2 * t * t + t) * h[k] * m[k] + (-2 * t ** 3 + 3 * t * t) * y[k + 1] + (t ** 3 - t * t) * h[k] * m[k + 1]
NOSE = .27
def cap(s, full, L, e): return full * np.clip(1 - np.clip((NOSE + L - s) / L, 0, 1) ** e, 0, 1) ** (1 / e)
def rx(s): s = np.asarray(s, float); return np.where(s < 1.5, cap(s, .80, 1.23, 2.05), pch([1.5, 3.1, 3.55, 3.9, 4.12], [.80, .80, .755, .635, .545], s))
def ru(s): s = np.asarray(s, float); return np.where(s < 1.5, cap(s, .80, 1.23, 2.05), pch([1.5, 1.95, 2.9, 3.5, 3.9, 4.12], [.80, .845, .845, .785, .665, .575], s))
def rd(s): s = np.asarray(s, float); return np.where(s < 1.35, cap(s, .83, 1.08, 2.7), pch([1.35, 2.9, 3.4, 3.9, 4.12], [.83, .83, .755, .535, .445], s))
def nn(s): return 2.0 + .32 * np.clip((np.asarray(s, float) - 1.2) / .7, 0, 1) - .30 * np.clip((np.asarray(s, float) - 3.3) / .8, 0, 1)
def skin(s, a, out=0.): # a point on the hull; a = 0 at the left sill, 90 degrees at the top
    s, a = np.broadcast_arrays(np.asarray(s, float), np.asarray(a, float)); n = nn(s); c, q = np.cos(a), np.sin(a); x = np.sign(c) * np.abs(c) ** (2 / n) * (rx(s) + out); y = np.where(q >= 0, np.abs(q) ** (2 / n) * (ru(s) + out), -np.abs(q) ** (2 / n) * (rd(s) + out)); return np.stack([x, CY + y, ZF - s], -1)
def rim(a): return 1.24 + .27 * np.clip(np.sin(a), 0, 1) ** .8 # where the glass ends: how far behind the front, by angle
def patch(p, s, a, out, mat, flip=False, m=None): # a piece of skin: s and a are tables of the same size
    P = skin(s, a, out); P = P.reshape(*np.shape(s), 3); uv = np.stack([np.asarray(s) * .6, np.asarray(a) * .5], -1); p.ref = (0, CY, -.9); p.grid(P, uv, mat, m, flip=flip); p.ref = None
def plate(p, s0, s1, a0, a1, mat, out=.018, n=(10, 8), taper=(0, 0), skew=0.): # a raised plate that follows the hull, with sloping sides
    S = np.linspace(s0, s1, n[0]); A = np.linspace(a0, a1, n[1]); e = .012; es = np.r_[s0 - e, S, s1 + e]; ea = np.r_[a0 - e / .8, A, a1 + e / .8]; s, a = np.meshgrid(es, ea, indexing='ij'); mid = (a0 + a1) / 2; f = np.clip((s - s0) / (s1 - s0), 0, 1); a = mid + (a - mid) * (1 - taper[0] * (1 - f) - taper[1] * f) + skew * f; o = np.full(s.shape, out); o[0] = o[-1] = -.004; o[:, 0] = o[:, -1] = -.004; patch(p, s, a, o, mat)
def sweep(p, C, N, B, prof, mat): # a frame along a closed curve: prof is a list of (along N, along B)
    P = np.array([[c + n * u + b * v for c, n, b in zip(C, N, B)] for u, v in prof]); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; uv = np.stack(np.broadcast_arrays(d[None], np.arange(len(prof))[:, None] * .05), -1); p.ref = C; p.grid(P, uv, mat); p.ref = None
def rimline(n=120): # the curve where glass meets metal: over the top along the ring, and round the front along the sill
    a = np.linspace(.0, PI, n); up = np.stack([rim(a), a], 1); s = np.linspace(1.24, NOSE + .004, n); q = [(b, PI) for b in s[1:]] + [(b, 0.) for b in s[::-1][1:]]; Q = np.r_[up, np.array(q)]; P = skin(Q[:, 0], Q[:, 1]); 
    # round the two corners, and space the points evenly
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, d[-1], 241); P = np.stack([np.interp(t, d, P[:, i]) for i in range(3)], 1)[:-1]
    for _ in range(26): P = P * .5 + (np.roll(P, 1, 0) + np.roll(P, -1, 0)) * .25
    return np.r_[P, P[:1]]
def frame(C):
    T = np.gradient(C, axis=0); T[0] = T[-1] = C[1] - C[-2]; T /= np.linalg.norm(T, axis=1)[:, None]; O = np.array([0, CY - .02, -.05]); N = C - O; N -= T * (N * T).sum(1)[:, None]; N /= np.linalg.norm(N, axis=1)[:, None]; B = np.cross(T, N); return N, B
def lamp(p, m): # the blueprint: .15 m across, .20 m long; its front looks along the lathe's axis
    p.lathe([(1e-5, -.10), (.045, -.10), (.055, -.09), (.058, -.04), (.066, -.035), (.066, .0), (.060, .005), (.060, .03), (.070, .042), (.075, .055), (.075, .10), (.069, .10), (.066, .082)], 'black', m, 40); p.lathe([(.0605, .008), (.0655, .010), (.0655, .027), (.0605, .029)], 'yellow', m, 36); p.lathe([(.069, .098), (.0755, .101), (.0765, .092), (.0765, .062), (.075, .058)], 'silver', m, 40); p.lathe([(.0665, .084), (.03, .078), (1e-5, .077)], 'glow_lamp', m, 28); [p.box((.006, .012, .05), 'silver', m @ turn(a) @ X((.067, -.018, 0), (PI / 2, 0, 0)), .002, 1) for a in np.linspace(0, 2 * PI, 8, endpoint=False)]
SIDE = [(s * 1.005, -.70, -1.62) for s in (1, -1)]; PR, PL = .245, 1.00 # the pods with the side thrusters: where, how thick, how long
HEAD = [(s * .775, -.68, ZF - .10) for s in (1, -1)]
def pod(p, c):
    m = X(c) @ ZM; r = PR; h = PL / 2; q = lambda *k: [(a * r, b * h) for a, b in k]; sg = 1 if c[0] > 0 else -1
    p.fix = True; p.lathe(q((.72, .60), (.74, .84), (.80, 1.0), (.93, 1.0), (.99, .94), (1.0, .82), (.97, .80)), 'silver', m, 56); p.lathe(q((.745, .82), (.70, .70), (.60, .60), (1e-5, .585)), 'black', m, 48); p.fix = False
    p.lathe(q((.975, .80), (1.0, .78), (1.0, .70), (.985, .69)), 'black', m, 56); p.lathe(q((.985, .69), (.995, .68), (.995, -.42), (.985, -.43)), 'podskin', m, 72)
    p.lathe(q((.98, -.42), (1.0, -.44), (1.0, -.52), (.96, -.56), (.93, -.70), (.86, -.80)), 'dark', m, 56); p.fix = True; p.lathe(q((.64, -.72), (.66, -.93), (.72, -1.0), (.82, -1.0), (.88, -.94), (.88, -.78)), 'silver', m, 48); p.fix = False
    p.lathe(q((.50, .595), (.30, .61), (1e-5, .615)), 'glow_pod', m, 28); p.lathe(q((.65, -.74), (.3, -.72), (1e-5, -.72)), 'black', m, 28)
    for e in (1, -1): k = X((c[0], c[1] + e * r * .33, c[2] - .72 * h)) @ ZM; p.lathe([(.062, .02), (.066, -.030), (.058, -.034), (.052, -.02)], 'silver', k, 28); p.lathe([(.053, -.022), (.03, -.034), (1e-5, -.038)], 'glow_pod', k, 24) # the light of a side thruster
    [p.box((.012, .052, .16), 'silver', m @ turn(a) @ X((.128, .325, 0), (0, PI / 2, 0)), .003, 1) for a in np.linspace(0, 2 * PI, 6, endpoint=False)] # vanes
    for z in (.30, -.05): p.lathe(q((.99, z + .02), (1.012, z + .015), (1.012, z - .015), (.99, z - .02)), 'dark', m, 64)
    p.box((.24, .13, .56), 'dark', X((c[0] - sg * .19, c[1] + .07, c[2] + .02), (0, 0, sg * .30)), .03, 3); p.box((.10, .16, .38), 'black', X((c[0] - sg * .24, c[1] - .02, c[2] - .05)), .02, 2); p.tube(bend([(c[0] - sg * .30, c[1] + .22, c[2] + .30), (c[0] - sg * .16, c[1] + .25, c[2] + .30), (c[0] - sg * .08, c[1] + .22, c[2] + .30)], .05, 6), .013, 'rubber', 10)
def nacelle(p, c): # the long housing beside the bow that carries a headlight
    sg = 1 if c[0] > 0 else -1; x, y, z = c; m = X((x, y, 0)) @ ZM
    lamp(p, X(c) @ ZM); f = z - .10
    p.lathe([(.066, f + .035), (.082, f + .03), (.088, f + .02), (.090, f - .15), (.084, f - .16)], 'yellow', m, 40); p.lathe([(.084, f - .15), (.118, f - .16), (.140, f - .18), (.152, f - .23), (.160, f - .38), (.160, f - .80), (.146, f - .92), (.108, f - 1.02), (.06, f - 1.06), (1e-5, f - 1.065)], 'dark', m, 48)
    for d in (.33, .62, .78): p.lathe([(.157, f - d + .012), (.165, f - d + .008), (.165, f - d - .008), (.157, f - d - .012)], 'black', m, 48)
    p.box((.24, .17, .62), 'dark', X((x - sg * .13, y + .01, f - .54), (0, 0, sg * .10)), .05, 4); p.box((.10, .05, .30), 'yellow', X((x + sg * .085, y + .125, f - .47), (0, 0, -sg * .62)), .014, 2); p.box((.05, .02, .16), 'black', X((x + sg * .155, y - .02, f - .50)), .004, 1); p.box((.12, .03, .10), 'yellow', X((x + sg * .02, y + .150, f - .235), (.2, 0, -sg * .1)), .010, 2)
    p.tube(bend([(x - sg * .02, y + .145, f - .66), (x - sg * .04, y + .22, f - .70), (x - sg * .10, y + .24, f - .82)], .05, 6), .011, 'rubber', 9)
def fin(p, m, h, c0, c1, sweep_, th=.045): # a fin that stands on the hull: yellow blade, dark root, silver front edge
    rows = [(0., c0, th), (.12 * h, c0 * .97, th * .95), (h * .985, c1, th * .55), (h, c1 * .94, th * .3)]; P = []
    for y, c, w in rows: t = np.linspace(0, 2 * PI, 33); k = np.cos(t); P.append(np.stack([np.sin(t) * w / 2 * (1 - .45 * k ** 2 * (k < 0)), np.full(33, y), k * c / 2 - sweep_ * y / h], 1))
    P = np.array(P); uv = P[..., [2, 1]]; p.ref = [(0, r[0], -sweep_ * r[0] / h) for r in rows]; p.grid(P, uv, 'finskin', m); p.add(P[-1][:-1], [tuple(range(32))], P[-1][:-1][:, [2, 0]], 'dark', m); p.ref = None; p.box((th * 1.9, .05, c0 * 1.1), 'dark', m @ X((0, .0, 0)), .012, 2)
HOUSE = (-1.72, .52, .30) # the raised housing with the hatch: middle z, half length, half width
HATCH = (0, .725, -1.75) # the middle of the hatch: .40 m wide, its lid .15 m thick
def hull():
    p = Part('hull'); D = kit.DET; na = int(150 * D) // 2 * 2; A = np.linspace(-PI / 2, 1.5 * PI, na + 1)
    # the shell behind the ring, and the tub under the glass
    f = np.linspace(0, 1, int(96 * D)); s0 = np.where(np.sin(A) >= 0, rim(np.clip(A, 0, PI)), 1.24); S = s0[None] + (4.12 - s0[None]) * f[:, None]; patch(p, S, np.broadcast_to(A[None], S.shape), 0, 'shell')
    f = np.linspace(0, 1, int(48 * D)) ** 1.0; B = np.linspace(-PI, 0, na // 2 + 1); z = NOSE + 1e-7 + (1.24 - NOSE) * (1 - np.cos(f * PI / 2)); S, Q = np.meshgrid(z, B, indexing='ij'); patch(p, S, Q, 0, 'shell')
    # the frame round the glass: a black seal, a dark rim, a silver edge
    C = rimline(); N, Bn = frame(C); sweep(p, C, N, Bn, [(-.045, .030), (.020, .034), (.036, .024), (.040, -.004), (.036, -.036), (.022, -.050), (-.02, -.055)], 'dark'); sweep(p, C, N, Bn, [(.034, .026), (.043, .018), (.045, .002), (.039, -.004)], 'silver'); sweep(p, C, N, Bn, [(-.045, .030), (-.032, .040), (.012, .040), (.020, .034)], 'rubber'); sweep(p, C, N, Bn, [(-.045, .030), (-.050, -.02), (-.045, -.055), (-.02, -.055)], 'black')
    for i in range(6, 240, 12): n, b, c = N[i], Bn[i], C[i]; p.screw(tuple(c + n * .038 - b * .020), tuple(n), .0075, 'silver')
    # bands round the hull
    ring = lambda s, w, o, mat, k=97: patch(p, *np.meshgrid(np.array([s - w - .006, s - w, s + w, s + w + .006]), np.linspace(-PI / 2, 1.5 * PI, k), indexing='ij'), np.array([-.004, o, o, -.004])[:, None], mat)
    ring(1.735, .062, .013, 'silver'); ring(3.60, .030, .012, 'black'); ring(3.98, .115, .022, 'dark'); ring(4.09, .018, .034, 'silver')
    for s in (1.735, 3.98):
        for a in np.linspace(0, 2 * PI, 28, endpoint=False): c = skin(s, a, .013 if s < 2 else .022); n = skin(s, a, .1) - c; p.screw(tuple(c), tuple(n), .0085, 'silver' if s > 2 else 'black')
    # raised plates: the spine, the shoulders and the sides
    for g in (0, 1):
        k = lambda a: a if not g else PI - a; two = lambda a, b: tuple(sorted((k(a), k(b))))
        plate(p, 1.93, 3.48, *two(1.03, 1.19), 'dark', .030, (18, 5)); plate(p, 3.62, 3.84, *two(.95, 1.30), 'yellow', .014, (6, 6)); plate(p, 2.06, 2.50, *two(-.12, .13), 'dark', .016, (6, 6)); plate(p, 2.12, 2.44, *two(-.07, .08), 'black', .021, (5, 5)); plate(p, 2.72, 3.44, *two(.27, .335), 'dark', .018, (8, 3)); plate(p, 1.88, 2.5, *two(-.62, -.30), 'dark', .034, (8, 7)); plate(p, 1.86, 3.35, *two(-.30, -.23), 'dark', .040, (14, 3))
        for q in (1.95, 2.13, 2.31): plate(p, q, q + .10, *two(.99, 1.10), 'black', .034, (3, 4)) # the dark air slots on the shoulders
    plate(p, 1.93, 2.38, 1.235, PI - 1.235, 'yellow', .020, (8, 9)); plate(p, 1.875, 1.915, 1.20, PI - 1.20, 'black', .03, (3, 10)); plate(p, 3.44, 3.57, 1.26, PI - 1.26, 'dark', .034, (4, 8))
    # the housing on top and the seat of the hatch
    z0, hl, hw = HOUSE; rows = [(.50, hl + .07, hw + .10), (.575, hl + .02, hw + .045), (.665, hl - .035, hw - .005), (.683, hl - .05, hw - .02)]; t = np.linspace(0, 2 * PI, 65); sq = lambda v, n: np.sign(v) * np.abs(v) ** (2 / n); P = np.array([[(sq(math.cos(a), 5.) * w, y, z0 + sq(math.sin(a), 5.) * l) for a in t] for y, l, w in rows]); uv = np.stack(np.broadcast_arrays(t[None] * .4, np.array([r[0] for r in rows])[:, None]), -1); p.ref = (0, .5, z0); p.grid(P, uv, 'house'); hole = np.array([(HATCH[0] + math.cos(a) * .215, .683, HATCH[2] + math.sin(a) * .215) for a in t]); p.ref = (0, .4, z0); p.grid(np.array([P[-1], hole]), np.stack([P[-1][:, [0, 2]], hole[:, [0, 2]]]), 'house'); p.ref = None
    m = X((HATCH[0], 0, HATCH[2])); p.fix = True; p.lathe([(.180, .40), (.180, .700), (.186, .712), (.206, .712), (.216, .702), (.216, .676)], 'silver', m, 52); p.fix = False; p.ring(.193, .008, 'rubber', m @ X((0, .714, 0)), 48, 8)
    for a in np.linspace(0, 2 * PI, 12, endpoint=False) + .13: p.screw((HATCH[0] + .236 * math.cos(a), .683, HATCH[2] + .236 * math.sin(a)), (0, 1, 0), .008, 'silver')
    [(p.box((.10, .045, .52), 'yellow', X((s * .272, .660, z0 + .02), (0, 0, -s * .50)), .014, 3), p.box((.03, .012, .30), 'black', X((s * .292, .674, z0 + .02), (0, 0, -s * .50)), .004, 1)) for s in (1, -1)]; p.box((.06, .035, .05), 'glow_nav', X((0, .706, z0 + hl - .13)), .012, 2); p.box((.12, .024, .09), 'black', X((0, .692, z0 + hl - .13)), .010, 2)
    p.lathe([(.022, .66), (.022, .74), (.012, .76), (.010, 1.02), (.0145, 1.03), (.0145, 1.13), (.007, 1.15), (1e-5, 1.152)], 'antenna', X((0, 0, z0 - .40)), 16) # the antenna stands higher than the 2.0 m, as in the drawing
    # tail: the motor, its struts and the duct
    m = X((0, AX, 0)) @ ZM; e = ZF - 4.12; p.lathe([(.50, e + .03), (.44, e - .02), (.30, e - .06), (.20, e - .10), (.17, e - .16), (.17, e - .34), (.15, e - .36)], 'black', m, 48); p.lathe([(.172, e - .17), (.186, e - .175), (.186, e - .215), (.172, e - .22)], 'silver', m, 40)
    Z0, Z1 = ZF - 5.0, ZF - 4.44; h = Z1 - Z0; p.fix = True; p.lathe([(.475, Z0 + .04), (.468, Z0 + h * .5), (.485, Z1 - .02), (.505, Z1), (.53, Z1 - .01), (.545, Z1 - .05), (.548, Z1 - .09)][::-1], 'black', m, 84);  p.lathe([(.546, Z0 + .10), (.545, Z0 + .05), (.525, Z0 + .008), (.505, Z0), (.485, Z0 + .012), (.475, Z0 + .04)][::-1], 'silver', m, 84); p.fix = False; p.ref = np.array([[0, AX, (Z0 + Z1) / 2]]); p.lathe([(.548, Z1 - .09), (.5485, (Z0 + Z1) / 2), (.548, Z0 + .10)], 'duct', m, 84); p.ref = None
    for a in np.linspace(0, 2 * PI, 8, endpoint=False): p.box((.03, .012, h * .62), 'black', X((0, AX, 0)) @ np.array(Matrix.Rotation(a + PI / 8, 4, 'Z')) @ X((0, .550, (Z0 + Z1) / 2 + .01)), .004, 1)
    for a in np.linspace(0, 2 * PI, 6, endpoint=False): r = np.array(Matrix.Rotation(a + PI / 6, 4, 'Z')); p.tube([(0, .36, e - .01), (0, .40, e - .12), (0, .49, e - .37)], .028, 'black', 12, m=X((0, AX, 0)) @ r); p.tube([(0, .17, e - .30), (0, .33, e - .335), (0, .48, e - .36)], .017, 'silver', 10, m=X((0, AX, 0)) @ r)
    p.lathe([(.10, e - .34), (.10, e - .40), (1e-5, e - .40)], 'black', m, 24)
    # fins: two up, two down, and a small one on the back
    for g in (1, -1):
        for ang, h0, c0, c1, sw in ((.72, .56, .36, .22, .38), (2.42, .50, .36, .20, .34)): r = np.array(Matrix.Rotation(-g * ang, 4, 'Z')); fin(p, X((0, CY + .03, ZF - 3.92)) @ r @ X((0, .57, 0)), h0, c0, c1, sw)
    fin(p, X((0, .50, ZF - 3.60)), .30, .24, .15, .13, .05)
    # the pods, the headlights, the sonar and the keel
    for c in SIDE: pod(p, c)
    for c in HEAD: nacelle(p, c)
    for sg in (1, -1): p.tube([(sg * .74, -.84, .28), (sg * .77, -.88, -.4), (sg * .76, -.86, -1.1)], .035, 'black', 14) # a guard rail between the headlight housing and the pod
    k = X((0, LOW + .075, ZF - .62), (PI + .12, 0, 0)); p.lathe([(.075, -.03), (.100, .0), (.100, .022), (.094, .03), (.080, .055)], 'dark', k, 44); p.lathe([(.080, .053), (.076, .068), (.062, .072), (.058, .066)], 'silver', k, 40); p.lathe([(.060, .066), (.045, .084), (.025, .092), (1e-5, .094)], 'glow_sonar', k, 32); [p.screw(tuple((k @ np.array([.0895 * math.cos(a), .034, .0895 * math.sin(a), 1]))[:3]), tuple(k[:3, 1]), .0055, 'silver') for a in np.linspace(0, 2 * PI, 10, endpoint=False)]
    p.box((.62, .05, 1.5), 'black', X((0, LOW + .012, -.95)), .02, 3); [p.box((.09, .045, 1.75), 'dark', X((sg * .36, LOW + .024, -.95)), .018, 3) for sg in (1, -1)]
    return p
def glass():
    p = Part('glass'); n = int(72 * kit.DET); A = np.linspace(.0, PI, n + 1); f = np.linspace(0, 1, int(40 * kit.DET)); S = NOSE + 1e-7 + (rim(A)[None] - NOSE) * (1 - np.cos(f[:, None] * PI / 2)); patch(p, S, np.broadcast_to(A[None], S.shape), -.012, 'glass'); return p
def lid(): # its hinge, at the back, is the origin. .40 m wide
    p = Part('lid'); m = X((0, 0, .235)); p.lathe([(.180, -.012), (.196, -.010), (.200, .0), (.200, .018), (.194, .026)], 'dark', m, 52); p.lathe([(.194, .026), (.188, .036), (.150, .052), (.146, .053)], 'hazard', m, 52); p.lathe([(.146, .053), (.140, .062), (.085, .076), (1e-5, .080)], 'dark', m, 48); p.lathe([(1e-5, -.03), (.150, -.03), (.172, -.022), (.180, -.012)], 'silver', m, 44); p.ring(.176, .007, 'rubber', m @ X((0, -.014, 0)), 44, 8); [p.lathe([(.011, .05), (.011, .062), (.006, .066), (1e-5, .066)], 'silver', m @ turn(a) @ X((.168, -.012, 0)), 10) for a in np.linspace(0, 2 * PI, 10, endpoint=False)]; p.box((.13, .034, .09), 'dark', X((0, .012, .012)), .010, 2); p.tube([(-.085, .0, -.012), (.085, .0, -.012)], .016, 'silver', 12); p.box((.05, .035, .03), 'glow_nav', m @ X((0, .035, .205)), .008, 2); return p
def wheel(): # the lock: a wheel on the lid that turns before the lid opens. Its middle is the origin
    p = Part('wheel'); p.ring(.086, .0095, 'black', X((0, .036, 0)), 40, 10); [p.tube([(0, .030, 0), (.045 * math.cos(a), .032, .045 * math.sin(a)), (.085 * math.cos(a), .036, .085 * math.sin(a))], .0075, 'black', 9) for a in np.linspace(0, 2 * PI, 6, endpoint=False)]; p.lathe([(.030, -.01), (.030, .034), (.022, .044), (1e-5, .046)], 'silver', None, 24); return p
def prop(): # the big propeller, made for radius 1; its axis is y
    p = Part('prop'); p.lathe([(1e-5, .44), (.06, .43), (.15, .34), (.20, .16), (.22, -.12), (.18, -.2), (1e-5, -.2)], 'black', None, 32); p.lathe([(.215, .02), (.232, .015), (.232, -.05), (.215, -.055)], 'silver', None, 32); p.lathe([(.001, .452), (.05, .442), (.085, .40)], 'glow_main', None, 20)
    for a in np.linspace(0, 2 * PI, 7, endpoint=False):
        P = np.zeros((12, 9, 3)); uv = np.zeros((12, 9, 2))
        for i, rr in enumerate(np.linspace(.18, .985, 12)):
            tw = 1.02 - .62 * (rr - .18) / .8; w = .15 + .10 * math.sin((i / 11) ** .8 * PI * .72)
            for j, q in enumerate(np.linspace(-1, 1, 9)): P[i, j] = (rr, q * w * math.sin(tw) + .02 * (1 - q * q), q * w * math.cos(tw) + .10 * rr * rr); uv[i, j] = (rr, q * .2)
        n = turn(a); p.fix = True; p.grid(P, uv, 'blade', n); p.grid(P - [0, .022, 0], uv, 'blade', n, flip=True); p.fix = False
    return p
def number(): # the white 01 on both sides, a skin over the hull
    p = Part('number'); w, h, s0 = .44, .33, 3.09
    for g in (1, -1):
        P = np.zeros((7, 9, 3)); uv = np.zeros((7, 9, 2))
        for i in range(7):
            for j in range(9): u, v = j / 8, i / 6; y = CY + .03 + (v - .5) * h; s = s0 + (u - .5) * w; q = (y - CY) / float(ru(s) if y > CY else rd(s)); a = math.asin(np.sign(q) * abs(q) ** (float(nn(s)) / 2)); P[i, j] = skin(s, a if g > 0 else PI - a, .004); uv[i, j] = (u if g > 0 else 1 - u, v)
        p.ref = (0, CY, -1.3); p.grid(P, uv, 'number'); p.ref = None
    return p
ALL = dict(hull=hull, glass=glass, lid=lid, wheel=wheel, prop=prop, number=number)
LID = (0, .722, HATCH[2] - .235); WHEEL = (0, .080, .235); PROP = (0, AX, ZF - 4.60)
