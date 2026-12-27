"""The bangka: hull, deck, outriggers, rails, canopy and everything standing on it."""
import sys; sys.path.insert(0, '/home/user/blend')
import kit; from kit import *
DECK, GX, GZ = 1.12, 1.6, -1.25
# x, half width, keel height, top edge height
ST = np.array([[-9.55, .03, 1.02, 1.62], [-9.2, .16, .62, 1.55], [-8.6, .34, .16, 1.46], [-7.6, .56, -.22, 1.26], [-6.2, .74, -.52, 1.045], [-4, .83, -.68, 1.03], [-1, .86, -.74, 1.03], [2, .84, -.7, 1.03], [5.8, .7, -.5, 1.045], [7, .58, -.28, 1.24], [8.4, .38, .12, 1.56], [9.4, .19, .72, 1.82], [10.1, .07, 1.36, 2.04], [10.45, .025, 1.86, 2.18]])
def st(x):
    i = np.clip(np.searchsorted(ST[:, 0], x) - 1, 0, len(ST) - 2); x0, x1 = ST[i, 0], ST[i + 1, 0]; t = (x - x0) / (x1 - x0); g = lambda k: ((ST[min(k + 1, len(ST) - 1)] - ST[max(k - 1, 0)]) / (ST[min(k + 1, len(ST) - 1), 0] - ST[max(k - 1, 0), 0]))[1:] * (x1 - x0); a, b = ST[i, 1:], ST[i + 1, 1:]; return (2 * t ** 3 - 3 * t ** 2 + 1) * a + (t ** 3 - 2 * t ** 2 + t) * g(i) + (3 * t ** 2 - 2 * t ** 3) * b + (t ** 3 - t ** 2) * g(i + 1)
def skin(x, u, out=0.):
    """u goes from the keel (0) to the top edge (1); out pushes away from the planks"""
    w, k, t = st(x); w = max(w, .012); a = u * math.pi / 2; return np.array([w * math.sin(a) ** .78 + out * math.sin(a) ** .4, k + (t - k) * (1 - math.cos(a) ** .92) - out * math.cos(a) * .7])

def hull():
    p = Part('SM_Bangka_Hull'); xs = np.r_[np.linspace(-9.55, -8, 14), np.linspace(-7.8, 8, 54), np.linspace(8.15, 10.45, 22)]
    B = [(0, .3, 'red'), (.3, .44, 'red'), (.44, .58, 'teal'), (.58, .7, 'teal'), (.7, .81, 'teal'), (.81, .88, 'yellow'), (.88, 1, 'white')] # planks that overlap, bottom to top
    for sgn in (1, -1):
        for u0, u1, mat in B:
            us = [u0 - .012, u0 - .012, u0, *np.linspace(u0 + .01, u1, 5)] if u0 else list(np.linspace(0, u1, 6)); P = np.zeros((len(us), len(xs), 3)); uv = np.zeros((len(us), len(xs), 2)); off = RNG.uniform(0, 1, 2)
            for j, x in enumerate(xs):
                L = 0; last = None
                for i, u in enumerate(us): o = (0 if i == 0 else .015 if i < 4 else .015 - .013 * (u - u0) / (u1 - u0)) if u0 else .002; z, y = skin(x, max(u, 0), o); q = np.array([x, y, sgn * z]); L += 0 if last is None else np.linalg.norm(q - last); last = q; P[i, j] = q; uv[i, j] = (x / 1.6 + off[0], L / 1.6 + off[1])
            p.grid(P, uv, mat, flip=sgn < 0)
        P = np.zeros((4, len(xs), 3)); uv = np.zeros((4, len(xs), 2)) # inside, seen past the deck
        for j, x in enumerate(xs):
            for i, u in enumerate((1, .9, .8, .7)): z, y = skin(x, u); P[i, j] = (x, y, sgn * max(z - .03, .004)); uv[i, j] = (x / 4, (i + .5) / 8)
        p.grid(P, uv, 'dark', flip=sgn < 0); f = lambda u, o, xx: [(x, skin(x, u, o)[1], sgn * skin(x, u, o)[0]) for x in xx]
        p.tube(f(1, .012, xs[::3]), .036, 'dark', 10, step=.12, squash=(.8, 1.15)); p.tube(f(.845, .03, xs[2:-2:3]), .017, 'dark', 8, step=.12)
        for x in np.arange(-8.4, 9.2, .42):
            for u in (.47, .61, .73, .9): z, y = skin(x, u, .013); p.screw((x, y, sgn * z), (0, .1, sgn), .007)
    xs2 = np.linspace(-9.5, 10.42, 60); p.tube([(x, st(x)[1] - .035, 0) for x in xs2], .05, 'dark', 8, step=.15, squash=(1.3, .7)); p.tube([(9.35, .62, 0), (10.02, 1.22, 0), (10.5, 1.86, 0), (10.78, 2.42, 0), (10.86, 2.6, 0)], lambda d: .062 - .013 * d, 'dark', 10, squash=(1.3, .7)); p.tube([(-9.35, .72, 0), (-9.6, 1.1, 0), (-9.72, 1.62, 0), (-9.76, 1.8, 0)], .055, 'dark', 10, squash=(1.2, .7))
    for x0, x1 in ((5.72, 9.6), (-9.1, -6.08)): # covered bow and stern
        xx = np.linspace(x0, x1, 22); P = np.zeros((22, 9, 3)); uv = np.zeros((22, 9, 2))
        for i, x in enumerate(xx):
            w, _, t = st(x)
            for j, q in enumerate(np.linspace(-1, 1, 9)): P[i, j] = (x, t - .025 + .05 * (1 - q * q), q * w); uv[i, j] = (x / 1.6, q * w / 1.6)
        p.grid(P, uv, 'white')
    p.box((.03, .3, 1.26), 'white', X((5.735, .97, 0)), .006, grain=2); p.box((.03, .3, 1.32), 'white', X((-6.09, .97, 0)), .006, grain=2)
    p.ring(.16, .02, 'steel', X((8.5, 1.66, 0), (math.pi / 2, 0, 0)), 26, 8); p.lathe([(.03, 0), (.03, .16), (.05, .17), (.05, .2), (0.001, .21)], 'steel', X((7.7, 1.5, .1)), 14); p.lathe([(.03, 0), (.03, .16), (.05, .17), (.05, .2), (0.001, .21)], 'steel', X((7.7, 1.5, -.1)), 14); return p

def deck():
    p = Part('SM_Bangka_Deck'); k = 0
    for i in range(11):
        z = -1.45 + i * .29; cuts = [-6.0] + sorted(RNG.choice([-4.5, -3, -1.5, 0, 1.5, 3, 4.5], 2, replace=False).tolist()) + [5.65]
        for a, b in zip(cuts, cuts[1:]):
            p.box((b - a - .006, .038, .277), 'deck', X(((a + b) / 2, DECK - .019 + RNG.uniform(-.0025, .0025), z + RNG.uniform(-.002, .002)), (RNG.uniform(-.006, .006), 0, 0)), .005, 2, strip=k * 3 % 8); k += 1
            for x in np.arange(-6, 6, 1.5):
                if a - .01 <= x <= b + .01:
                    for e in (-.09, .09): p.screw((np.clip(x, a + .035, b - .035), DECK + .0005, z + e), r=.0065)
    for x in np.arange(-6, 5.7, 1.5): p.box((.09, .11, 3.24), 'dark', X((np.clip(x, -5.92, 5.58), DECK - .096, 0)), .008, grain=2)
    for s in (-1, 1): p.box((11.75, .13, .045), 'white', X((-.17, DECK - .055, s * 1.625)), .01); p.box((11.75, .035, .075), 'dark', X((-.17, DECK + .012, s * 1.62)), .009)
    for x in np.arange(-5.2, 5.4, 2.1):
        for s in (-1, 1): p.tube([(x, DECK - .15, s * 1.5), (x, .72, s * .84)], .032, 'bamboo', 10)
    return p

def cane(p, pts, r, seg=14, taper=.12, seed=0, sq=None):
    """bamboo: a slight bulge at every joint, lined up with the picture"""
    L = np.linalg.norm(np.diff(np.asarray(pts, float), axis=0), axis=1).sum(); p.tube(pts, lambda d: r * (1 - taper * d / L) * (1 + .055 * math.exp(-((((d / .42) % 1) - .5) / .035) ** 2)), 'bamboo', seg, step=.05, squash=sq)
def outriggers():
    p = Part('SM_Bangka_Outriggers')
    for s in (-1, 1):
        A = [(-7.6, .42, s * 5.32), (-6, .12, s * 5.45), (-3, .05, s * 5.5), (2, .05, s * 5.5), (5.6, .2, s * 5.44), (7.9, .72, s * 5.26)]; B = [(-7.2, .62, s * 5.21), (-5.5, .25, s * 5.33), (-2.5, .19, s * 5.36), (2, .19, s * 5.36), (5, .32, s * 5.32), (6.8, .69, s * 5.2)]; cane(p, A, .115); cane(p, B, .075); qa, qb = smooth(A, .05), smooth(B, .05)
        for x in np.arange(-6.4, 6.9, 1.25): a = np.array([np.interp(x, qa[:, 0], qa[:, k]) for k in range(3)]); b = np.array([np.interp(x, qb[:, 0], qb[:, k]) for k in range(3)]); t = np.array([1, (np.interp(x + .1, qa[:, 0], qa[:, 1]) - np.interp(x - .1, qa[:, 0], qa[:, 1])) / .2, 0]); p.lash(a * .6 + b * .4, t, .158, 'rope_blue' if int(x * 4) % 2 else 'rope_orange', 5, .009)
        for i, x in enumerate((-4.8, 0, 4.4)):
            cane(p, [(x, .97, -.2 * s), (x, 1.03, s * 1.4), (x, 1.02, s * 2.6), (x, .84, s * 3.9), (x, .5, s * 4.9), (x, .16, s * 5.52)], .062); cane(p, [(x + .13, .93, s * .2), (x + .13, .99, s * 1.5), (x + .13, .95, s * 2.7), (x + .12, .72, s * 3.9), (x + .1, .4, s * 4.8)], .046)
            p.lash((x + .06, 1.02, s * 1.7), (0, 0, 1), .12, 'rope', 7, .01); p.lash((x + .06, .93, s * 3.1), (0, -.15, 1), .118, 'rope', 6, .01); p.lash((x + .03, .3, s * 5.16), (0, -.6, 1), .1, 'rope_blue', 7, .01); p.lash((x, .16, s * 5.46), (1, 0, 0), .165, 'rope_orange', 9, .01)
        cane(p, [(-5.2, 1.1, s * 2.35), (-2, 1.12, s * 2.4), (2, 1.12, s * 2.4), (4.9, 1.09, s * 2.35)], .042)
        for x in (-4.8, 0, 4.4): p.lash((x + .05, 1.07, s * 2.38), (1, 0, 1), .078, 'rope', 6, .008)
        for x0, x1 in ((-4.8, 0), (0, 4.4)): p.tube([(x0, .99, s * 2.1), ((x0 + x1) / 2, .52, s * 3.6), (x1, .3, s * 5.2)], .007, 'rope_white', 6, step=.12)
    return p

def pipe(p, pts, r, mat): p.tube(pts, r, mat, 14, step=None if len(pts) < 3 else .06)
def rails():
    p = Part('SM_Bangka_Rails')
    def run(x0, x1, z):
        n = max(1, round((x1 - x0) / 1.35))
        for x in np.linspace(x0, x1, n + 1):
            pipe(p, [(x, DECK, z), (x, DECK + (.8 if x0 < x < x1 else .55), z)], .021, 'pipe_white'); p.lathe([(.055, 0), (.055, .008), (.03, .012), (.03, .035), (.022, .037)], 'steel', X((x, DECK, z)), 20)
            for a in range(4): p.screw((x + .042 * math.cos(a * 1.57 + .78), DECK + .009, z + .042 * math.sin(a * 1.57 + .78)), r=.006)
            for y in ((.42, .8) if x0 < x < x1 else (.42,)): p.ball(.031, 'pipe_yellow' if y > .5 else 'pipe_white', X((x, DECK + y, z)), 14)
        pipe(p, [(x0, DECK + .42, z), (x1, DECK + .42, z)], .017, 'pipe_white'); s = -1 if z < 0 else 1; p.tube(bend([(x0, DECK + .5, z), (x0, DECK + .8, z), (x1, DECK + .8, z), (x1, DECK + .5, z)], .09), .0235, 'pipe_yellow', 14, raw=True)
    run(-5.9, GX - .65, -1.56); run(GX + .65, 5.4, -1.56); run(-5.9, 5.4, 1.56)
    for s in (-.65, .65): pipe(p, [(GX + s, DECK, -1.56), (GX + s, DECK + 1.02, -1.56), (GX + s, DECK + 1.1, -1.6), (GX + s, DECK + 1.06, -1.7), (GX + s, DECK + .3, -1.74), (GX + s * .55, DECK - .1, -1.76), (GX + s * .46, -1.0, -1.76)], .021, 'steel'); p.lash((GX + s, DECK + .85, -1.56), (0, 1, 0), .027, 'rope_white', 14, .006)
    for i in range(6): y = DECK - .3 - i * .3; p.box((.6, .028, .075), 'steel', X((GX, y, -1.76)), .008); [p.box((.02, .006, .07), 'rubber', X((GX + q, y + .016, -1.76)), .002) for q in np.linspace(-.24, .24, 9)]
    # tyres hung over the side, on ropes
    for x, s in ((-4.2, 1), (-1.4, 1), (3.6, 1), (-3.2, -1), (3.4, -1)):
        m = X((x, .72, s * 1.74), (math.pi / 2, .1 * s, 0)); p.lathe([(.16, -.05), (.17, -.075), (.24, -.088), (.29, -.075), (.305, -.05), (.308, 0), (.305, .05), (.29, .075), (.24, .088), (.17, .075), (.16, .05), (.2, .0), (.16, -.05)], 'rubber', m, 40); [p.box((.02, .1, .012), 'rubber', np.array(Matrix(m) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Translation((.31, 0, 0))), .003) for a in np.linspace(0, 6.28, 30, endpoint=False)]; p.tube([(x - .03, 1.0, s * 1.75), (x - .02, 1.2, s * 1.68), (x, DECK + .42, s * 1.585)], .009, 'rope', 7); p.tube([(x + .03, 1.0, s * 1.75), (x + .02, 1.2, s * 1.68), (x, DECK + .42, s * 1.585)], .009, 'rope', 7); p.lash((x, DECK + .42, s * 1.56), (1, 0, 0), .024, 'rope', 5, .008)
    return p

def canopy():
    p = Part('SM_Bangka_Canopy'); X0, X1, Y = -6.05, .62, DECK + 2.3
    for x in (-5.6, -2.7, .2):
        for z in (-1.45, 1.45): cane(p, [(x, DECK, z), (x + RNG.uniform(-.03, .03), DECK + 1.2, z), (x, Y + .06, z)], .036); p.lash((x, DECK + .8, z + .03 * np.sign(z)), (0, 1, 0), .052, 'rope', 6, .007); p.lash((x, Y - .02, z), (0, 1, .5), .055, 'rope_blue', 6, .007)
        cane(p, [(x, Y, -1.8), (x, Y + .2, -.9), (x, Y + .28, 0), (x, Y + .2, .9), (x, Y, 1.8)], .03)
    for z, y in ((-1.45, .08), (0, .29), (1.45, .08)): cane(p, [(X0, Y + y - .04, z), (-2.7, Y + y - .04, z), (X1, Y + y - .04, z)], .026)
    nx, nz = (90, 56) if kit.DET == 1 else (56, 34); xs, zs = np.linspace(X0, X1, nx), np.linspace(-1.93, 1.93, nz); P = np.zeros((nx, nz, 3)); uv = np.zeros((nx, nz, 2)); w = np.zeros((nx, nz)); r = np.random.default_rng(3)
    for _ in range(26): a = r.uniform(0, 6.28); f = r.uniform(2, 9); w += np.sin(xs[:, None] * f * math.cos(a) + zs[None] * f * math.sin(a) + r.uniform(0, 6)) / f
    for i, x in enumerate(xs):
        s = min(abs(x - q) for q in (-5.6, -2.7, .2)) / 1.45; sag = .075 * (1 - (1 - min(s, 1)) ** 2) * (1 if -5.6 < x < .2 else 0)
        for j, z in enumerate(zs): q = z / 1.8; e = max(0, abs(z) - 1.76); P[i, j] = (x, Y + .04 + .28 * (1 - q * q) - sag * (1 - .55 * abs(q) ** 3) + .014 * w[i, j] - 1.5 * e * (1 + .35 * math.sin(x * 7.3)) + .012 * math.sin(x * 21) * e * 6, z - np.sign(z) * e * .55); uv[i, j] = (x / 1.3, z / 1.3)
    p.grid(P, uv, 'canvas'); p.grid(P - np.array([0, .007, 0]), uv, 'canvas', flip=True)
    for j in (0, -1): p.tube(P[::3, j] + np.array([0, .002, 0]), .008, 'rope_white', 7, step=.08)
    for i in (0, -1): p.tube(P[i, ::3] + np.array([0, -.002, 0]), .008, 'rope_white', 7, step=.08)
    for s, j in ((-1, 3), (1, nz - 4)):
        for x in np.arange(-5.9, .6, .54): i = int((x - X0) / (X1 - X0) * (nx - 1)); q = P[i, j]; p.lathe([(.008, 0), (.018, 0), (.018, .003), (.008, .003)], 'brass', X((q[0], q[1] + .002, q[2]), (s * .35, 0, 0)), 14); p.tube([q, q + [.03, -.08, -s * .12], (x + .02, Y + .02, s * 1.47)], .004, 'rope_white', 5)
    # a string of flags from the canopy to the bow
    f = lambda x: np.array([x, DECK + 2.36 - .13 * (x - .2) - .34 * math.sin((x - .2) / 9.4 * math.pi) + .5 * max(0, x - 6.4) ** 1.2 * .16, 0.]); p.tube([f(x) for x in np.arange(.2, 9.7, .5)], .006, 'rope_white', 6, step=.1); cane(p, [(9.6, 1.86, 0), (9.62, 2.6, 0), (9.6, DECK + 2.36 - .13 * 9.4 + .55 + .5, 0)], .028)
    for i, x in enumerate(np.arange(.55, 9.3, .4)):
        c = ('red', 'yellow', 'teal', 'white', 'cooler_blue')[i % 5]; a = r.uniform(-.5, .5); n = 7 if kit.DET == 1 else 4; Q = np.zeros((n, n, 3)); u = np.zeros((n, n, 2))
        for k in range(n):
            t = k / (n - 1); half = .13 * (1 - t) + .002
            for j in range(n): q = (j / (n - 1) * 2 - 1) * half; base = f(x + q); Q[k, j] = base + [0, -.27 * t, .05 * math.sin(t * 2.6 + a * 3) * (t + .1) + a * .12 * t + .018 * math.sin(q * 34 + i)]; u[k, j] = (q, t * .27)
        p.grid(Q, u * .6 + i * .13, c); p.grid(Q + [0, 0, -.0015], u * .6 + i * .13, c, flip=True)
    return p

def bench():
    p = Part('SM_Bangka_Bench')
    for i, z in enumerate((.92, 1.125, 1.33)): p.box((3.0, .036, .196), 'deck', X((-.9, DECK + .5, z)), .007, strip=(2, 6, 4)[i]); [p.screw((x, DECK + .5185, z + e), r=.007) for x in (-2.2, -.9, .4) for e in (-.06, .06)]
    for x in (-2.2, -.9, .4): p.box((.07, .07, .58), 'dark', X((x, DECK + .447, 1.125)), .007, grain=2); [p.box((.07, .42, .07), 'dark', X((x, DECK + .21, z)), .007, grain=1) for z in (.9, 1.35)]
    p.box((2.7, .07, .035), 'dark', X((-.9, DECK + .16, 1.35)), .006); return p

def cylinder(p, m, paint, s=1.):
    """a dive tank with its boot, valve and net"""
    m = np.asarray(m) @ X(s=s); t = np.linspace(0, math.pi / 2, 9); p.lathe([(.0915, .02), (.0915, .5)] + [(.028 + .0635 * math.cos(a), .5 + .085 * math.sin(a)) for a in t[1:]] + [(.028, .61)], paint, m, 36); p.lathe([(.001, 0), (.09, 0), (.099, .008), (.1, .06), (.0985, .1), (.0925, .102)], 'black', m, 36); p.lathe([(.0922, .33), (.0935, .331), (.0935, .355), (.0922, .356)], 'black', m, 36)
    p.lathe([(.024, .6), (.024, .625), (.031, .626), (.031, .655), (.02, .66), (.02, .705), (.016, .712), (.001, .713)], 'chrome', m, 22); p.tube([(0, .68, 0), (.045, .68, 0)], .013, 'chrome', 14, m=m); k = [(.024 + .0035 * (i % 2), 0) for i in range(24)]; p.lathe([(.001, 0), (.02, 0), (.025, .004), (.026, .024), (.02, .03), (.001, .03)], 'rubber', m @ X((.045, .68, 0), (0, 0, -math.pi / 2)), 20); [p.box((.004, .024, .006), 'rubber', m @ X((.045, .68, 0), (0, 0, -math.pi / 2)) @ np.array(Matrix.Rotation(a, 4, 'Y')) @ X((.026, .015, 0)), .0015, 1) for a in np.linspace(0, 6.28, 14, endpoint=False)]
    p.box((.022, .03, .022), 'chrome', m @ X((0, .68, .02)), .003); p.disc(.007, 'black', m @ X((0, .68, .0315), (math.pi / 2, 0, 0)), 14)

def props():
    p = Part('SM_Bangka_Props')
    # rack with four tanks
    for i, c in enumerate(('tank_yellow', 'tank_grey', 'tank_yellow', 'tank_blue')): cylinder(p, X((-4.2 + i * .32, DECK, 1.25), (0, i * 1.3 - .6, 0)), c)
    for y in (.2, .46):
        p.box((1.6, .07, .035), 'dark', X((-3.72, DECK + y, 1.12)), .006); p.box((1.6, .07, .035), 'dark', X((-3.72, DECK + y, 1.38)), .006)
    for x in (-4.5, -2.94): [p.box((.05, .56, .05), 'dark', X((x, DECK + .28, z)), .006, grain=1) for z in (1.12, 1.38)]; p.box((.04, .06, .3), 'dark', X((x, DECK + .46, 1.25)), .005, grain=2)
    p.tube([(-4.5, DECK + .5, 1.1), (-4.05, DECK + .47, 1.09), (-3.6, DECK + .49, 1.095), (-2.94, DECK + .5, 1.1)], .008, 'rope_orange', 7)
    # ice box
    m = X((3.4, DECK, 1.15), (0, .06, 0)); p.box((.72, .4, .46), 'cooler_blue', m @ X((0, .21, 0)), .035, 4); p.box((.76, .075, .5), 'cooler_white', m @ X((0, .445, 0)), .022, 4); p.box((.6, .02, .35), 'cooler_white', m @ X((0, .487, 0)), .008, 2); [p.box((.1, .035, .02), 'cooler_white', m @ X((x, .4, .255)), .005) for x in (-.22, .22)]; [p.tube([(s * .37, .3, -.13), (s * .43, .31, -.12), (s * .43, .31, .12), (s * .37, .3, .13)], .013, 'cooler_white', 10, m=m) for s in (-1, 1)]; p.box((.05, .07, .02), 'steel', m @ X((0, .41, -.258)), .004); [p.box((.09, .02, .07), 'rubber', m @ X((x, .008, z)), .004) for x in (-.27, .27) for z in (-.15, .15)]
    # engine under a slatted box, with its exhaust
    m = X((-5.2, DECK, -.72)); [p.box((1.05, .1, .032), 'engine_green', m @ X((0, .08 + i * .125, s * .4)), .006) for i in range(5) for s in (-1, 1)]; [p.box((.032, .1, .8), 'engine_green', m @ X((s * .52, .08 + i * .125, 0)), .006, grain=2) for i in range(5) for s in (-1, 1)]; [p.box((.05, .66, .05), 'dark', m @ X((a * .48, .33, b * .365)), .005, grain=1) for a in (-1, 1) for b in (-1, 1)]; [p.box((.265, .034, .9), 'engine_green', m @ X((-.405 + i * .27, .69, 0), (0, 0, 0)), .008, grain=2) for i in range(4)]
    p.box((.75, .36, .4), 'black', m @ X((0, .26, 0)), .03, 3); p.lathe([(.12, 0), (.15, .01), (.15, .05), (.12, .06), (.03, .06)], 'steel', m @ X((-.45, .3, 0), (0, 0, math.pi / 2)), 26); [p.box((.03, .006, .2), 'steel', m @ X((x, .712, .1)), .002) for x in (-.3, .3)]
    p.tube([(-.1, .3, -.2), (-.12, .55, -.24), (-.2, .74, -.26), (-.22, 1.3, -.27), (-.27, 1.42, -.28), (-.4, 1.46, -.3)], .036, 'steel', 16, m=m); p.lathe([(.062, 0), (.066, .02), (.066, .3), (.062, .32), (.036, .335)], 'steel', m @ X((-.208, .88, -.265), (0, 0, .03)), 24); p.lathe([(.001, .0), (.13, 0), (.13, .003), (.04, .012), (.038, .03)], 'steel', m @ X((-.205, .708, -.26)), 24)
    # coil of rope: one long line, laid turn over turn
    t = np.linspace(0, 9 * 2 * math.pi, 330); L = t / (2 * math.pi); R = .255 - .028 * (np.floor(L / 3) % 2) + .009 * np.sin(t * 1.7); y = .02 + .03 * np.clip(np.floor(L / 1.5) + S01((L / 1.5) % 1), 0, 9) * .8; p.tube(np.stack([R * np.cos(t) * (1 + .03 * np.sin(L)), y, R * np.sin(t)], 1), .017, 'rope', 9, m=X((4.7, DECK, -.9)), step=.035); p.tube([(.25, .15, 0), (.33, .06, .12), (.42, .018, .3), (.3, .018, .5), (.1, .018, .58), (-.1, .018, .52)], .017, 'rope', 9, m=X((4.7, DECK, -.9)))
    # life ring on the rail
    m = X((2.95, DECK + .62, 1.5), (math.pi / 2, 0, 0)); n = 8
    for i in range(n): a0 = i / n * 2 * math.pi; a = np.linspace(a0, a0 + 2 * math.pi / n, 9); p.tube(np.stack([.28 * np.cos(a), 0 * a, .28 * np.sin(a)], 1), .068, 'orange' if i % 2 else 'cooler_white', 18, step=.03, m=m, squash=(1, .82), caps=False)
    for i in range(4): a0 = i * math.pi / 2 + .39; a = np.linspace(a0, a0 + math.pi / 2, 9); b = np.sin((a - a0) * 2) * .05; p.tube(np.stack([(.352 + b) * np.cos(a), 0 * a, (.352 + b) * np.sin(a)], 1), .006, 'rope_white', 7, step=.03, m=m); p.lash((.28 * math.cos(a0), 0, .28 * math.sin(a0)), (-math.sin(a0), 0, math.cos(a0)), .071, 'webbing', 3, .007) if 0 else None
    p.tube([(2.95, DECK + .8, 1.56), (2.95, DECK + .92, 1.5), (2.95, DECK + .9, 1.44)], .008, 'rope_white', 6)
    # fuel can
    m = X((-4.35, DECK, -1.2), (0, .25, 0)); p.box((.34, .36, .17), 'jerry_red', m @ X((0, .185, 0)), .035, 4); [p.box((.3, .018, .012), 'jerry_red', m @ X((0, .2, s * .084), (0, 0, q)), .004) for s in (-1, 1) for q in (.78, -.78)]; p.tube([(-.12, .36, 0), (-.11, .42, 0), (.03, .43, 0), (.05, .36, 0)], .015, 'jerry_red', 12, m=m); p.lathe([(.026, 0), (.026, .03), (.032, .032), (.032, .055), (.001, .057)], 'black', m @ X((.12, .36, 0)), 20)
    # anchor made of bent bars, the kind fishermen weld themselves
    m = X((5.05, DECK + .04, .62), (math.pi / 2, 0, .3)); p.tube([(0, -.32, 0), (0, .42, 0)], .02, 'steel', 12, m=m); p.ring(.045, .01, 'steel', m @ X((0, .46, 0), (math.pi / 2, 0, 0)), 20, 8); [p.tube([(0, -.3, 0), (.07 * math.cos(a), -.35, .07 * math.sin(a)), (.17 * math.cos(a), -.3, .17 * math.sin(a)), (.23 * math.cos(a), -.17, .23 * math.sin(a))], lambda d: .015 - .02 * max(0, d - .22), 'steel', 10, m=m) for a in (0, 1.57, 3.14, 4.71)]
    # slatted fish crate and a net basket
    m = X((4.35, DECK, 1.18), (0, -.12, 0)); [p.box((.5, .055, .014), 'deck', m @ X((0, .05 + i * .075, s * .17)), .003) for i in range(4) for s in (-1, 1)]; [p.box((.014, .055, .34), 'deck', m @ X((s * .25, .05 + i * .075, 0)), .003, grain=2) for i in range(4) for s in (-1, 1)]; [p.box((.03, .31, .03), 'dark', m @ X((a * .23, .155, b * .15)), .003, grain=1) for a in (-1, 1) for b in (-1, 1)]; p.box((.48, .012, .32), 'deck', m @ X((0, .02, 0)), .003)
    return p
def S01(t): return t * t * (3 - 2 * t)

def sign():
    p = Part('SM_Bangka_Name')
    for s in (-1, 1):
        n = 26; xs = np.linspace(5.6, 7.75, n); P = np.zeros((2, n, 3)); uv = np.zeros((2, n, 2))
        for i, u in enumerate((.61, .8)):
            for j, x in enumerate(xs): z, y = skin(x, u, .0185); P[i, j] = (x, y, s * z); uv[i, j] = ((j / (n - 1)) if s > 0 else 1 - j / (n - 1), i)
        p.grid(P, uv, 'name', flip=s < 0)
    return p
ALL = dict(hull=hull, deck=deck, outriggers=outriggers, rails=rails, canopy=canopy, bench=bench, props=props, sign=sign)
if __name__ == '__main__':
    import time; t0 = time.time(); reset(); obs = [f().make() for f in ALL.values()]
    for o in obs: print(o.name, len(o.data.polygons), sum(len(q.vertices) - 2 for q in o.data.polygons), 'triangles')
    print('built', round(time.time() - t0, 1)); bpy.ops.wm.save_as_mainfile(filepath='/home/user/blend/boat.blend')
