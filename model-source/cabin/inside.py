"""The inside of the submarine, after the maker's blueprint: the pilot's seat on rails under the glass, a curved row of screens with two grips, the control panel and the big
animal monitor on the right hand side, storage and the glowing battery core on the left, life support and thruster control at the back, the ladder to the hatch, and Sam's corner.
The room is what fits in the 10 m hull. x is to the pilot's left, y up, z to the front, in metres. R collects the big surfaces, which get a picture of the light; p the rest."""
import sys; sys.path[:0] = ['/home/user/sub5', '/home/user/suit']
import kit, math, json, numpy as np, hull as H
from kit import Part, X, bend, smooth
from suit import to, turn, bolts, pane
from mathutils import Matrix, Vector
PI = math.pi; ZM = X(r=(PI / 2, 0, 0)); J = json.load(open('/home/user/cab5/labels.json'))
FL, ZB, IN, OUT, HZ = -.98, -5.2, .14, .070, -3.76 # floor, back wall, thickness of the hull, how far the ribs stand out, the middle of the hatch
PIL, PARK = -.30, -1.35 # the seat when he drives, and where it waits for him
STICK = (.25, -.300, .215) # the foot of the left grip; the right one mirrors it
RIB = (-.92, -1.88, -2.84, -4.62); SPLIT = -.25; LAMPS = ((-1.0, -2.95), (-4.30, -5.10)); SCREEN = (-1.235, .40, -2.36) # the middle of the animal monitor
kit.TILE.update({k: (1., 1.) for k in ('sage', 'rib', 'white', 'door', 'red', 'yellow', 'orange', 'blue', 'green')}, lining=(1.2, 1.2), steel=(.6, .6), dsteel=(.6, .6), chrome=(.6, .6), brass=(.6, .6), copper=(.6, .6), tread=(.36, .36), stud=(.3, .3), leather=(.4, .4), tan=(.4, .4), black=(.25, .25), grey=(.25, .25), web=(.06, .06))

# ---------- places and small things ----------
LITE = kit.DET < .5  # fewer corners for phones
def ring_at(z, a, off=0.): return H.skin((2.24 - np.asarray(z, float)) / 2, a, -(IN + off) / 2) * H.BIG + H.MOVE  # a point on the inner wall
def inward(z, a): n = ring_at(z, a + 1e-3) - ring_at(z, a - 1e-3); n = np.array([-n[1], n[0], 0]); return n / np.linalg.norm(n)
_w = {}
def wall(z, y):  # how far the inner wall is from the middle
    k = (round(float(z), 3), round(float(y), 3))
    if k not in _w: a = np.linspace(-PI / 2, PI / 2, 700); q = ring_at(np.full(700, z), a); _w[k] = float(np.interp(y, q[:, 1], q[:, 0]))
    return _w[k]
def onwall(s, z, y, off=0.): a = np.linspace(-1.5, 1.5, 700); a = float(np.interp(y, ring_at(np.full(700, z), a)[:, 1], a)); a = a if s > 0 else PI - a; return frame(ring_at(z, a) + inward(z, a) * off, inward(z, a))
_box = Part.box
def box(s, d, mat, m=None, bevel=.004, seg=2, grain=0, strip=None):  # tiny boxes get plain edges
    if bevel > (.005 if LITE else .0022): return _box(s, d, mat, m, bevel, seg, grain, strip)
    h = np.asarray(d, float) / 2; V, F, U = [], [], []; tl = kit.TILE.get(mat, (.5, .5))[0]
    for ax in range(3):
        for sg in (-1, 1):
            a, b = (ax + 1) % 3, (ax + 2) % 3; n = len(V)
            for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)): q = np.zeros(3); q[ax] = sg * h[ax]; q[a] = u * h[a]; q[b] = v * h[b]; V.append(q); g = (a, b) if a == grain or (b != grain and a < b) else (b, a); U.append(np.array([q[g[0]], q[g[1]]]) / tl + h[ax])
            F.append((n, n + 1, n + 2, n + 3) if sg > 0 else (n + 3, n + 2, n + 1, n))
    f, s.fix = s.fix, True; s.add(V, F, np.array(U), mat, m); s.fix = f
Part.box = box
_tube = Part.tube
def tube(s, pts, r, mat, seg=14, step=None, caps=True, m=None, close=False, squash=None, raw=False):  # straight bars whose ends are stuck in something get points between, so that they catch the light
    if len(pts) == 2 and not step and not raw: a, b = np.asarray(pts[0], float), np.asarray(pts[1], float); L = np.linalg.norm(b - a); k = min(.2, .03 / max(L, 1e-6)); pts, raw = ([a, a + (b - a) * k, b + (a - b) * k, b], True) if L > .05 else (pts, raw)
    _tube(s, pts, r, mat, seg, step, caps, m, close, squash, raw)
Part.tube = tube
def frame(pos, z, up=(0, 1, 0)):  # a place with its z axis along z and its y axis as close to up as it can be
    z = np.asarray(z, float); z = z / np.linalg.norm(z); u = np.asarray(up if np.linalg.norm(np.cross(up, z)) > 1e-3 else (0, 0, 1), float); u = u - z * z.dot(u); u /= np.linalg.norm(u); m = np.eye(4); m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = np.cross(u, z), u, z, pos; return m
def side(P, i, j, want): return bool(np.dot(np.cross(P[i, j + 1] - P[i, j], P[i + 1, j] - P[i, j]), want) < 0)  # must this sheet be turned over to face that way?
def lab(p, name, w, m, h=None, lift=.0012):  # something printed
    u0, v0, u1, v1, k = J[name]; h = h or w / k; f, p.fix = p.fix, True; p.add([(-w / 2, -h / 2, lift), (w / 2, -h / 2, lift), (w / 2, h / 2, lift), (-w / 2, h / 2, lift)], [(0, 1, 2, 3)], np.array([(u0, v0), (u1, v0), (u1, v1), (u0, v1)]), 'labels', m); p.fix = f
def sign(p, name, w, m, screws=True):  # a printed plate, screwed on
    h = w / J[name][4]; p.box((w + .008, h + .008, .004), 'steel', m @ X((0, 0, .002)), .0015, 1); lab(p, name, w, m, lift=.0046)
    if screws: [scr(p, m @ X((a * (w / 2 - .008), b * (h / 2 - .008), .0046)), .0032) for a in (-1, 1) for b in (-1, 1)]
def scr(p, m, r=.005, mat='steel'):  # the head of a screw
    n = 5 if LITE else 7; a = np.arange(n) * 2 * PI / n; c = np.stack([np.cos(a), np.sin(a)], 1) * r; f, p.fix = p.fix, True; p.add(np.r_[np.c_[c, np.zeros(n)], np.c_[c * .74, np.full(n, r * .5)]], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n, 2 * n))], np.r_[c, c * .74] / .6 + r * 40, mat, m); p.fix = f
def dial(p, name, m, r, rim='chrome', glass=True):
    k = m @ ZM; p.lathe([(r * 1.10, -.012), (r * 1.16, -.008), (r * 1.16, .010), (r * 1.10, .017), (r * 1.01, .014), (r * .985, .004)], rim, k, 36); a = np.linspace(0, 2 * PI, 32, endpoint=False); u0, v0, u1, v1, _ = J[name]; c = np.stack([np.cos(a), np.sin(a)], 1); f, p.fix = p.fix, True
    n = 32; q = np.concatenate([c * k for k in (1, .90, .5)] + [np.zeros((1, 2))]); p.add(np.c_[q * r, np.full(len(q), .004)], [(i + n * k, (i + 1) % n + n * k, (i + 1) % n + n * k + n, i + n * k + n) for k in (0, 1) for i in range(n)] + [(2 * n + i, 2 * n + (i + 1) % n, 3 * n) for i in range(n)], np.array([(u0 + u1) / 2, (v0 + v1) / 2]) + q * np.array([u1 - u0, v1 - v0]) * .492, 'labels', m); p.fix = f
    if glass: p.lathe([(r * 1.0, .0115), (r * .5, .0150), (1e-5, .0158)], 'glass', k, 24)
def knob(p, m, r=.014, h=.018, mat='black', cap='steel', a=.6): k = m @ ZM; p.lathe([(r * 1.25, 0), (r * 1.25, h * .16), (r * 1.02, h * .25), (r * .95, h * .92), (r * .82, h), (r * .78, h * 1.0)], mat, k, 14); p.lathe([(r * .80, h * .985), (1e-5, h * 1.0)], cap, k, 12); p.box((r * .16, r * .62, .0012), 'white', m @ X((0, 0, h + .0004), (0, 0, a)) @ X((0, r * .45, 0)), .0003, 1)
def toggle(p, m, up=1, s=1.): k = m @ ZM; p.lathe([(.0072 * s, 0), (.0072 * s, .004 * s), (.0046 * s, .005 * s), (.0046 * s, .009 * s)], 'chrome', k, 6); p.lathe([(.0022 * s, .006 * s), (.0034 * s, .024 * s), (.0032 * s, .027 * s), (1e-5, .0285 * s)], 'chrome', m @ X(r=(-.42 * up, 0, 0)) @ ZM, 8)
def button(p, m, w, h, mat='glow_green'): p.box((w + .008, h + .008, .007), 'black', m @ X((0, 0, .0035)), .002, 1); p.box((w, h, .006), mat, m @ X((0, 0, .0085)), .0018, 1)
def breaker(p, m, w, h, on=1): p.box((w, h, .012), 'black', m @ X((0, 0, .006)), .002, 1); p.box((w * .44, h * .26, .012), 'white' if on else 'red', m @ X((0, h * (.10 if on else -.10), .014), (-.35 if on else .35, 0, 0)), .0015, 1)
def led(p, m, mat='glow_green', r=.0035): p.lathe([(r * 1.5, 0), (r * 1.4, .002), (r, .0022)], 'chrome', m @ ZM, 10); p.lathe([(r, .001), (r * .8, r), (1e-5, r * 1.3)], mat, m @ ZM, 8)
def valve(p, at, d, r=.05, mat='red', body='brass'):
    m = to(at, d); p.lathe([(.026, -.03), (.030, -.02), (.030, .012), (.022, .018), (.022, .034), (.013, .040), (.009, .044), (.008, .082), (.012, .084), (.012, .094), (1e-5, .096)], body, m, 16); p.ring(r, r * .14, mat, m @ X((0, .086, 0)), 26, 8); [p.tube([(r * .18 * math.cos(a), .088, r * .18 * math.sin(a)), (r * .55 * math.cos(a + .1), .084, r * .55 * math.sin(a + .1)), (r * math.cos(a + .12), .086, r * math.sin(a + .12))], r * .085, mat, 7, m=m, raw=True) for a in np.linspace(0, 2 * PI, 5, endpoint=False)]
def flange(p, at, d, r, mat='steel'): m = to(at, d); p.lathe([(r, -.014), (r * 1.9, -.014), (r * 1.95, -.011), (r * 1.95, -.001), (r * 1.85, 0), (r * 1.95, .001), (r * 1.95, .011), (r * 1.9, .014), (r, .014)], mat, m, 18); bolts(p, m, r * 1.55, .014, 6, .0045, 'dsteel')
def strap(p, pts, nrm, w, mat='web', t=.0016, m=None, step=.03):  # a flat band along a line, with its flat side along nrm
    q = smooth(pts, step) if len(pts) > 2 else np.asarray(pts, float); n0 = np.asarray(nrm, float); T = np.gradient(q, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.array([np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(n0)), n0[:, i]) for i in range(3)]).T if n0.ndim == 2 else np.tile(n0, (len(q), 1)); N = N - T * (N * T).sum(1)[:, None]; N /= np.linalg.norm(N, axis=1)[:, None]; B = np.cross(T, N); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    P = np.array([q + B * a * w / 2 + N * b * t for a, b in ((-1, 0), (-1, 1), (1, 1), (1, 0), (-1, 0))]); p.ref = q; p.grid(P, np.stack(np.broadcast_arrays(d[None], (np.array([0, .02, 1, 1.02, 2.]) * w)[:, None]), -1) / kit.TILE.get(mat, (.3, .3))[0], mat, m); p.ref = None
def pad(p, w, h, t, mat, m, ch=0, deep=.009, crown=.012, sq=6., n=13):  # soft padding: a filled cushion, sewn in ch bands across
    n = 9 if LITE else n
    e = lambda s: (1 - np.abs(s) ** sq) ** .5; u = np.sin(np.linspace(-PI / 2, PI / 2, n)); u = np.sign(u) * np.abs(u) ** .8
    if ch: k = np.concatenate([i + np.array([0, .04, .16, .5, .84, .96]) for i in range(ch)] + [[ch]]) / ch; v = 2 * k - 1; b = np.abs(np.sin(PI * k * ch)) ** .55
    else: v = u.copy(); b = np.ones(n)
    v = np.unique(np.r_[-1, -.985, -.95, -.88, v, .88, .95, .985, 1]) if ch else v; b = np.abs(np.sin(PI * (v + 1) / 2 * ch)) ** .55 if ch else np.ones(len(v)); U, V = np.meshgrid(u, v); z = t * np.maximum(e(U), 0) * np.maximum(e(V), 0) + crown * (1 - U * U) * (1 - V * V) - deep * (1 - b[:, None]) * (np.abs(U) < .97) * (np.abs(V) < .975)
    P = np.stack([U * w / 2 * (1 - .06 * np.abs(V) ** 8), V * h / 2 * (1 - .06 * np.abs(U) ** 8), z], -1); f, p.fix = p.fix, True; p.grid(P, P[..., :2] / kit.TILE[mat][0], mat, m, flip=False); p.fix = f
def piping(p, w, h, z, mat, m, r=.0045): t = np.linspace(0, 2 * PI, 41); f = lambda c: np.sign(c) * np.abs(c) ** .22; p.tube(np.stack([f(np.cos(t)) * w / 2, f(np.sin(t)) * h / 2, np.full(41, z)], 1), r, mat, 6, m=m, raw=True, close=True)
def coil(p, a, b, r=.012, n=16, w=.0035, mat='black', sag=.05):  # a curly cable from a to b
    a, b = np.asarray(a, float), np.asarray(b, float); s = np.linspace(0, 1, n * (6 if LITE else 9)); c = a + (b - a) * s[:, None]; c[:, 1] -= sag * 4 * s * (1 - s); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; u = np.cross(T, [.3, .1, .9]); u /= np.linalg.norm(u, axis=1)[:, None]; v = np.cross(T, u); q = s * n * 2 * PI; p.tube(c + (u * np.cos(q)[:, None] + v * np.sin(q)[:, None]) * r, w, mat, 3 if LITE else 5, raw=True)

def view(p, w, h, mat, m, r=(0, 0, 1, 1)):  # a lit screen that shows part of a picture. r: from the left, from the top, to the right, to the bottom
    u0, t0, u1, t1 = r; f, p.fix = p.fix, True; p.add([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)], np.array([(u0, 1 - t1), (u1, 1 - t1), (u1, 1 - t0), (u0, 1 - t0)], float), mat, m); p.fix = f
R4 = dict(deep=(0, 0, .5, .375), batt=(.5, 0, 1, .375), nav=(0, .375, .5, .75), sys=(.5, .375, 1, .75), s0=(0, .75, .25, 1), s1=(.25, .75, .5, 1), s2=(.5, .75, .75, 1), s3=(.75, .75, 1, 1))  # the parts of the picture with the small screens
def screen(p, w, h, m, r=None, mat='screenB', deep=.05, back=True):  # a screen in a thick dark frame, its picture along z
    p.box((w + .050, h + .050, deep), 'black', m @ X((0, 0, -deep / 2 + .004)), .012, 3); p.box((w + .016, h + .016, .008), 'dsteel', m @ X((0, 0, .003)), .002, 1); p.box((w + .008, h + .008, .010), 'black', m @ X((0, 0, .003)), .002, 1); view(p, w, h, mat, m @ X((0, 0, .0086)), R4[r] if isinstance(r, str) else r or (0, 0, 1, 1))
    [scr(p, m @ X((a * (w / 2 + .017), b * (h / 2 + .017), .004)), .0042) for a in (-1, 1) for b in (-1, 1)]
    if back: p.box((w * .72, h * .66, .035), 'grey', m @ X((0, 0, -deep - .008)), .010, 2); [p.box((w * .6, .006, .006), 'black', m @ X((0, h * (-.22 + i * .11), -deep - .027)), .001, 1) for i in range(5)]
def front(p, f, w, m):  # a printed equipment front with its knobs and switches in the right places
    n = f'f{f}'; h = w / J[n][4]; p.box((w, h, .012), 'black', m @ X((0, 0, .004)), .003, 1); lab(p, n, w - .012, m, h - .010, .0104); [scr(p, m @ X((a * (w / 2 - .011), b * (h / 2 - .012), .0104)), .0045, 'chrome') for a in (-1, 1) for b in (-1, 1)]; rng = np.random.default_rng(f + 3)
    for e, u, v in J['spots'].get(n, ()):
        k = m @ X(((u - .5) * (w - .012), (v - .5) * (h - .010), .0106))
        if e == 'k': knob(p, k, .0105, .016, a=rng.uniform(-2, 2))
        elif e == 's': (toggle(p, k, rng.choice([-1, 1]), .9) if rng.random() < .55 else button(p, k, .014, .012, rng.choice(['glow_cyan', 'glow_cyan', 'glow_yellow', 'white', 'glow_green'])))
        elif e == 'b': breaker(p, k, .021, .034, rng.random() < .9)
        else: led(p, k @ X((0, .008, 0)), rng.choice(['glow_green', 'glow_cyan', 'glow_yellow']), .0024); p.lathe([(.0060, 0), (.0060, .006), (.004, .0065), (.003, .003)], 'chrome', k @ X((0, -.006, 0)) @ ZM, 10)
    if n == 'f0': b = m @ X((-.128 * w / .448, -.012, .011)); p.box((.140, .058, .006), 'black', b, .003, 1); view(p, .128, .046, 'screenB', b @ X((0, 0, .0034)), (.02, .80, .48, .97))
    return h
def sheet(R, P, uv, mat, want): R.fix = True; i, j = P.shape[0] // 2 - 1, P.shape[1] // 2 - 1; R.grid(P, uv, mat, flip=side(P, max(i, 0), max(j, 0), want)); R.fix = False

# ---------- hull, ribs, floor ----------
def near(a, b): return np.unique(np.round(np.r_[a, b], 5))
def walls(R, p):
    top = near(np.linspace(0, PI, 31 if LITE else 45), PI / 2 + np.linspace(-.42, .42, 13)); n = len(top); zs = near(np.linspace(ZB, -.30, 20 if LITE else 32), np.linspace(HZ - .5, HZ + .5, 13)); F = []; f = (zs - ZB) / (-.30 - ZB); z1 = 2.24 - 2 * (H.rim(top) + .030); P = np.array([[ring_at(ZB + (z1[j] - ZB) * f[i], a) for j, a in enumerate(top)] for i in range(len(zs))]); s = np.abs(top - PI / 2); uv = np.stack([P[..., 2], np.broadcast_to(s[None] * 1.35, P.shape[:2])], -1)
    for i in range(len(zs) - 1):
        for j in range(n - 1):
            c = (P[i, j] + P[i + 1, j + 1]) / 2
            if math.hypot(c[0], c[2] - HZ) < .44: continue
            a = i * n + j; F.append((a, a + 1, a + n + 1, a + n))
    R.fix = True; R.add(P.reshape(-1, 3), F, uv.reshape(-1, 2) / 1.2, 'lining'); R.fix = False
    for g in (0, 1):  # the lower wall, which goes on under the edge of the window to the bow
        a = np.linspace(-.66, 0, 9); zz = np.r_[np.linspace(ZB, -.3, 22), np.linspace(-.1, 1.38, 16)]; P = np.array([[ring_at(z, PI - b if g else b) for b in a] for z in zz]); sheet(R, P, np.stack([P[..., 2], np.broadcast_to(a[None] * 1.4, P.shape[:2])], -1), 'sage', inward(-2, PI if g else 0))
        # the shelf inside the edge of the window
        zz = np.linspace(-.32, 1.38, 26); b = PI if g else 0.; I = np.array([ring_at(z, b) for z in zz]); O = np.array([ring_at(z, b, -IN + .02) for z in zz]); sheet(R, np.array([I, O]), np.stack([np.array([I, O])[..., 2], np.array([I, O])[..., 0]], -1), 'sage', (0, 1, 0)); p.tube(I[::3], .016, 'black', 8, raw=True)
    prof = ((0, -.007), (.052, -.008), (.053, -.038), (OUT - .007, -.039), (OUT - .005, -.037), (OUT - .005, .037), (OUT - .007, .039), (.053, .038), (.052, .008), (0, .007))
    for z in RIB:  # ribs with bolts
        t = np.linspace(-.62, PI + .62, 38 if LITE else 64); Q = np.array([[ring_at(z + d, a, o) for a in t] for o, d in prof]); h = len(t) // 3; p.fix = True; p.grid(Q, np.stack(np.broadcast_arrays(t[None] * 1.4, np.array([d + o for o, d in prof])[:, None]), -1), 'rib', flip=side(Q, 4, h, inward(z, t[h]))); p.fix = False
        [scr(p, frame(ring_at(z + .022 * (-1) ** k, a, OUT - .005), inward(z, a)), .0072) for k, a in enumerate(np.linspace(-.52, PI + .52, 25))]
    # the frame that you see round the window from inside
    a = np.linspace(.02, PI - .02, 46); Q = np.array([[ring_at(2.24 - 2 * (H.rim(q) + .030) + d, q, o) for q in a] for o, d in ((-.03, .05), (.05, .05), (.062, .035), (.062, -.055), (.05, -.07), (0, -.07))]); p.fix = True; p.grid(Q, np.stack(np.broadcast_arrays(a[None] * 1.4, np.arange(6)[:, None] * .05), -1), 'black', flip=side(Q, 2, 20, inward(-.6, PI / 2))); p.fix = False
    b = np.linspace(.0, PI, 40); s = .80; Q = np.array([[H.skin(s + d, q, -.018 - o) * H.BIG + H.MOVE for q in b] for o, d in ((0, -.018), (.022, -.018), (.026, -.012), (.026, .012), (.022, .018), (0, .018))]); p.fix = True; p.grid(Q, np.stack(np.broadcast_arrays(b[None] * 1.4, np.arange(6)[:, None] * .03), -1), 'black', flip=side(Q, 2, 20, inward(-.6, PI / 2))); p.fix = False  # a slim hoop that stiffens the glass
    zz = (-.62, ) + RIB + (ZB, )
    for z0, z1 in zip(zz[:-1], zz[1:]):  # strips over the joints between the wall panels
        z0, z1 = z0 - .012, z1 + .012; q = np.linspace(z0, z1, 6)
        for a in (.52, 1.08, PI - 1.08, PI - .52):
            P = np.array([[ring_at(z, a + d / 1.4, o) for z in q] for d, o in ((-.024, 0), (-.020, .006), (.020, .006), (.024, 0))]); p.fix = True; p.grid(P, np.stack(np.broadcast_arrays(q[None], np.arange(4)[:, None] * .02), -1), 'rib', flip=side(P, 1, 1, inward(q[1], a))); p.fix = False
            for z in np.arange(z0 - .08, z1, -.22): scr(p, frame(ring_at(z, a, .006), inward(z, a)), .0050)
        for s in (-1, 1): P = [onwall(s, z, SPLIT, .012)[:3, 3] for z in q]; p.tube(P, .015, 'yellow', 8, raw=True); P = [onwall(s, z, SPLIT + .045, .004)[:3, 3] for z in q]; p.tube(P, .008, 'glow_cyan', 6, raw=True)
def floor(R, p):
    Z = np.r_[np.linspace(ZB, -.4, 30), np.linspace(-.3, 1.30, 18)]; hw = np.array([wall(z, FL) for z in Z]); P = np.array([[(x * h, FL, z) for x in np.linspace(-1, 1, 13)] for z, h in zip(Z, hw)]); R.fix = True; R.grid(P, P[..., [0, 2]] / .36, 'tread', flip=True); R.fix = False
    for s in (-1, 1): p.tube([(s * (h - .012), FL + .018, z) for z, h in zip(Z[::3], hw[::3])], .018, 'black', 8, raw=True)
    for z in (-4.62, -3.70, -2.80, -1.88): h = wall(z, FL) - .03; p.box((h * 2, .0016, .007), 'black', X((0, FL + .0008, z)), .0005, 1); [scr(p, frame((x, FL, z + d), (0, 1, 0), (0, 0, 1)), .0085, 'chrome') for x in (-1.0, -.56, .56, 1.0) for d in (-.045, .045)]
    for x in (-.60, .60): p.box((.012, .0018, 3.35), 'yellow', X((x, FL + .0009, -3.42)), .0005, 1)  # where to walk
    for z, w, d in ((-2.42, .84, 1.12), (-3.42, .84, .62), (-4.72, .84, .80)):  # rubber mats
        R.box((w, .010, d), 'stud', X((0, FL + .006, z)), .004, 1); [p.box((w if a else .03, .013, .03 if a else d), 'black', X((0 if a else s * (w / 2 - .014), FL + .0068, z + (s * (d / 2 - .014) if a else 0))), .004, 1) for a in (0, 1) for s in (-1, 1)]
    for s in (-1, 1): lab(p, 'hazard', .52, frame((0, FL + .0015, -4.02 + s * .125), (0, 1, 0), (0, 0, 1)), .045)  # stripes round the foot of the ladder
    for s in (-1, 1):  # the rails of the seat, and small lamps along the floor
        p.box((.060, .008, 1.95), 'steel', X((s * .17, FL + .004, -.83)), .003, 2); p.box((.022, .002, 1.93), 'black', X((s * .17, FL + .0085, -.83)), .0008, 1); [scr(p, frame((s * (.17 + q * .042), FL + .001, z), (0, 1, 0), (0, 0, 1)), .008, 'chrome') for q in (-1, 1) for z in np.linspace(-1.7, .04, 6)]
        for z in (-2.05, -3.35, -4.3): m = onwall(s, z, FL + .10, .004); p.box((.13, .034, .012), 'black', m, .005, 2); p.box((.105, .013, .006), 'glow_cyan', m @ X((0, 0, .008)), .002, 1)
    [p.box((.075, .014, .030), 'yellow', X((s * .17, FL + .008, .115)), .004, 1) for s in (-1, 1)]  # the stops at the end of the rails

def back(R, p):  # the back wall with a round watertight door
    n = 56; t = np.linspace(0, 2 * PI, n + 1) - PI / 2; O = np.array([ring_at(ZB, a, -.01) for a in t]); c = np.array([0, .02, ZB]); Q = np.array([c + (O - c) * k for k in (1, .8, .6, .30)]); R.fix = True; R.grid(Q, Q[..., :2] / 1.2, 'lining', flip=False); m = X((0, .02, ZB)) @ ZM @ X(s=1.12)
    R.lathe([(.462, .02), (.45, .035), (.44, .055), (.30, .085), (.0001, .10)][::-1], 'yellow', m, 60); p.fix = True; p.lathe([(.46, -.02), (.46, .066), (.466, .074), (.478, .078), (.555, .078), (.566, .072), (.57, .062), (.57, -.02)], 'steel', m, 60); p.lathe([(.60, -.02), (.60, .014), (.594, .018), (.57, .018)], 'rib', m, 60); R.fix = p.fix = False; bolts(p, m, .520, .078, 24, .0115, 'chrome'); p.ring(.454, .012, 'black', m @ X((0, .036, 0)), 60, 8); p.ring(.385, .004, 'dsteel', m @ X((0, .0685, 0)), 60, 6)
    p.lathe([(.075, .092), (.075, .105), (.05, .112), (.05, .14), (.03, .16), (.03, .20), (.036, .202), (.036, .215), (1e-5, .218)], 'steel', m, 24); bolts(p, m, .0625, .106, 6, .006, 'dsteel'); p.ring(.17, .0135, 'black', m @ X((0, .200, 0)), 44, 10); [p.tube([(.02 * math.cos(a), .205, .02 * math.sin(a)), (.17 * math.cos(a), .20, .17 * math.sin(a))], .009, 'black', 10, m=m) for a in np.linspace(0, 2 * PI, 4, endpoint=False) + .4]
    for a in np.linspace(0, 2 * PI, 6, endpoint=False) + .26: k = m @ turn(a); p.box((.30, .016, .030), 'dsteel', k @ X((.24, .098, 0), (0, 0, -.10)), .005, 2); p.box((.07, .034, .055), 'steel', k @ X((.405, .078, 0)), .007, 2); p.box((.055, .045, .035), 'dsteel', k @ X((.485, .088, 0)), .006, 2)
    for x in (-.80, .80): y1 = float(np.interp(abs(x), [0, .5, .8, 1.0], [1.22, 1.14, .98, .78])); p.box((.010, y1 - FL, .055), 'rib', X((x, (y1 + FL) / 2, ZB + .027)), .002, 1); p.box((.055, y1 - FL, .009), 'rib', X((x, (y1 + FL) / 2, ZB + .057)), .002, 1); [scr(p, X((x, y, ZB + .0615)), .0065) for y in np.arange(FL + .12, y1 - .05, .19)]
    sign(p, 's_mach', .44, X((0, .80, ZB + .003))); sign(p, 's_name', .34, X((0, 1.03, ZB + .003))); sign(p, 's_shut', .20, X((.46, .80, ZB + .003))); k = X((-.52, .86, ZB + .02)); dial(p, 'clock', k @ X(s=(1, 1, 1.6)), .085, 'steel'); p.lathe([(.09, -.02), (.09, .002)], 'dsteel', k @ ZM, 32)

def seat():  # the pilot's seat, which slides on rails. Its back is open in the middle, so that he can sit down with his tank on. Its origin is on the floor
    p = Part('seat')
    for s in (-1, 1): p.box((.066, .034, .40), 'dsteel', X((s * .17, .052, -.02)), .008, 2); [p.box((.074, .020, .06), 'black', X((s * .17, .036, z)), .005, 1) for z in (-.17, .13)]
    p.box((.44, .030, .36), 'black', X((0, .082, -.02)), .010, 2); p.lathe([(.15, .092), (.15, .104), (.10, .116), (.078, .15), (.070, .19)], 'dsteel', None, 28); p.lathe([(.075 + (.012 if i % 2 else 0), y) for i, y in enumerate(np.linspace(.16, .27, 11))], 'black', None, 24); p.lathe([(.09, .27), (.17, .292), (.19, .302)], 'dsteel', None, 28)
    s0 = X((0, .340, 0), (-.08, 0, 0)); UP = X(r=(-PI / 2, 0, 0)); p.box((.56, .050, .52), 'black', s0 @ X((0, -.018, .02)), .022, 3); pad(p, .365, .48, .085, 'tan', s0 @ X((0, .014, .035)) @ UP, 5, .008, .010)
    for s in (-1, 1): pad(p, .118, .52, .118, 'leather', s0 @ X((s * .226, .008, .025), (0, 0, -s * .10)) @ UP, 0, 0, .010, 4.)
    pad(p, .40, .085, .05, 'leather', s0 @ X((0, .010, .275), (.18, 0, 0)), 0, 0, .008, 4.)
    b = s0 @ X((0, .05, -.245), (-.13, 0, 0))  # the back: two long pads, and between them a deep channel for the tank
    for s in (-1, 1):
        p.box((.170, .66, .060), 'black', b @ X((s * .205, .36, -.055), (0, -s * .12, 0)), .022, 3); pad(p, .152, .60, .075, 'tan', b @ X((s * .200, .365, -.028), (0, -s * .14, 0)), 6, .008, .010); pad(p, .058, .60, .105, 'leather', b @ X((s * .292, .355, -.030), (0, -s * .30, 0)), 0, 0, .006, 4.)
        p.box((.022, .60, .230), 'dsteel', b @ X((s * .128, .34, -.180)), .008, 2); p.box((.012, .50, .018), 'yellow', b @ X((s * .138, .36, -.292)), .004, 1); [p.box((.006, .05, .09), 'black', b @ X((s * .141, .16 + i * .12, -.18)), .002, 1) for i in range(4)]
        strap(p, [(s * .150, .735, -.075), (s * .150, .710, -.010), (s * .165, .62, .052), (s * .180, .40, .060), (s * .190, .16, .060), (s * .195, .06, .055)], [(0, 1, .1), (0, .8, .6), (0, .1, 1), (0, 0, 1), (0, 0, 1), (0, .1, 1)], .042, m=b)
    p.box((.278, .62, .020), 'grey', b @ X((0, .34, -.298)), .008, 2); [p.box((.20, .010, .010), 'black', b @ X((0, .14 + i * .07, -.310)), .003, 1) for i in range(6)]; p.box((.24, .030, .20), 'black', b @ X((0, .045, -.19)), .008, 2); pad(p, .20, .50, .022, 'leather', b @ X((0, .34, -.286)), 0, 0, .004, 4.); lab(p, 't_01', .16, b @ X((0, .60, -.3095), (0, PI, 0)))
    for s in (-1, 1): p.tube(bend([(s * .150, .64, -.075), (s * .150, .80, -.095), (s * .085, .86, -.090)], .04), .013, 'chrome', 10, m=b)
    p.box((.27, .175, .060), 'black', b @ X((0, .895, -.090)), .026, 3); pad(p, .285, .190, .070, 'leather', b @ X((0, .895, -.066)), 0, 0, .012, 4.); pad(p, .165, .120, .016, 'tan', b @ X((0, .895, .008)), 0, 0, .004, 4.); p.box((.10, .018, .010), 'glow_cyan', b @ X((0, .945, -.121)), .003, 1)
    for s in (-1, 1): p.box((.030, .20, .055), 'dsteel', s0 @ X((s * .325, .085, -.12), (.12, 0, 0)), .010, 2); p.box((.056, .026, .33), 'black', s0 @ X((s * .335, .188, .00)), .010, 2); pad(p, .070, .33, .030, 'tan', s0 @ X((s * .335, .198, .00)) @ UP, 0, 0, .006, 4.)
    p.tube(bend([(.29, .02, .10), (.325, .02, .10), (.335, .055, .18)], .02), .0065, 'chrome', 8, m=s0); p.box((.022, .022, .07), 'yellow', s0 @ X((.336, .060, .19), (-.4, 0, 0)), .006, 2)
    return p

# ---------- cockpit ----------
def dash(R, p):  # a curved row of screens below the view, a shelf with the two grips, and what stands under them
    C = np.array([0, 0, -.25]); EYE = np.array([0, .27, -.26])
    def at(a, r, y, back=0.): q = C + np.array([math.sin(a) * r, y, math.cos(a) * r]); return frame(q, EYE + np.array([0, -.05, 0]) - q) @ X((0, 0, -back))
    screen(p, .540, .3375, at(0, .905, -.165), None, 'screenA', .06)
    for s in (-1, 1):
        g = 'deep' if s > 0 else 'batt'; screen(p, .330, .2475, at(s * .640, .925, -.190), g); screen(p, .225, .169 * 1.0, at(s * 1.095, .930, -.175), 'nav' if s > 0 else 'sys')
        for i, (n, y) in enumerate((('s0' if s > 0 else 's2', -.095), ('s1' if s > 0 else 's3', -.245))): screen(p, .104, .104, at(s * .392, .915, y), n, deep=.04, back=False)
        for i in range(6): k = at(s * 1.095, .915, -.315 - (i // 3) * .035) @ X(((i % 3 - 1) * .062, 0, 0)); button(p, k, .036, .016, ('glow_cyan', 'glow_cyan', 'glow_yellow', 'glow_green', 'glow_cyan', 'glow_red')[i])
    lab(p, 't_01', .10, at(0, .895, .020) @ X((0, .013, .004)))
    # the body of the desk behind and below the screens
    ang = np.linspace(-1.36, 1.36, 39); prof = [(.600, -.385), (.60, -.330), (.625, -.318), (.875, -.300), (.905, -.330), (.99, -.12), (1.00, -.03), (1.045, -.02), (1.10, -.10), (1.08, -.40), (.90, -.62), (.70, -.50), (.600, -.385)]; pt = lambda a, r, y: C + np.array([math.sin(a) * r, y, math.cos(a) * r]); lim = lambda q: np.array([np.sign(q[0]) * min(abs(q[0]), wall(min(q[2], 1.3), min(q[1], -.25)) - .02), q[1], q[2]])
    P = np.array([[lim(pt(a, r, y)) for a in ang] for r, y in prof]); d = np.r_[0, np.cumsum(np.hypot(*np.diff(np.array(prof), axis=0).T))]; uv = np.stack(np.broadcast_arrays(ang[None] * .9, d[:, None]), -1); mid_ = C + np.array([0, -.35, 0]); R.fix = True
    for i in range(len(prof) - 1): R.grid(P[i:i + 2], uv[i:i + 2] / (.25 if i in (2, 3) else 1.), 'grey' if i in (1, 2, 3) else 'sage', flip=side(P[i:i + 2], 0, 19, np.cross([1, 0, 0], P[i + 1, 19] - P[i, 19])))
    R.fix = False; p.tube([lim(pt(a, .602, -.352)) for a in ang[::2]], .022, 'yellow', 10, raw=True)
    fl = lambda a, u: (lambda q: frame(q, (-math.sin(a) * .07, 1, -math.cos(a) * .07), (math.sin(a), 0, math.cos(a))))(pt(a, .625 + .25 * u, -.318 + .018 * u + .0015))
    n = 0
    for s in (-1, 1):  # lit buttons, switches and knobs on the desk, with their names
        for a in np.linspace(.42, .98, 6): k = fl(s * a, .22); (toggle(p, k, 1 if n % 3 else -1, 1.1) if n % 2 else button(p, k, .030, .018, ('glow_cyan', 'glow_yellow', 'glow_green')[n // 2 % 3])); lab(p, f'w{n + 4}', .048, fl(s * a, .08)); n += 1
        for a in np.linspace(.46, .94, 4): knob(p, fl(s * a, .50), .0125, .018, a=a * 3)
        dial(p, 'd_trim' if s > 0 else 'd_volt', fl(s * 1.17, .45) @ X((0, 0, .008)), .040, 'black')
    # the shelf with the grips, close to him
    q = X((0, STICK[1] - .030, STICK[2] + .06)); p.box((.74, .052, .33), 'black', q, .022, 3); p.box((.30, .012, .22), 'grey', q @ X((0, .026, .02)), .005, 2); k = q @ frame((0, .0325, .02), (0, 1, 0), (0, 0, 1)); view(p, .20, .10, 'screenB', k @ X((0, .045, 0)), (.02, .77, .48, .98)); [button(p, k @ X((-.105 + i * .070, -.055, 0)), .044, .020, ('glow_cyan', 'glow_cyan', 'glow_yellow', 'glow_red')[i]) for i in range(4)]; p.tube([(-.36, STICK[1] - .02, STICK[2] - .095), (.36, STICK[1] - .02, STICK[2] - .095)], .018, 'leather', 10)
    for s in (-1, 1): p.lathe([(.062, -.006), (.064, .004), (.056, .012), (.040, .013)], 'dsteel', X((s * STICK[0], STICK[1] - .004, STICK[2])), 28); bolts(p, X((s * STICK[0], STICK[1] - .004, STICK[2])), .051, .008, 6, .004, 'chrome'); p.box((.09, .40, .16), 'sage', X((s * .54, -.62, .55), (.12, 0, 0)), .03, 3); p.tube(bend([(s * .33, -.35, .30), (s * .42, -.52, .42), (s * .50, -.60, .52)], .06), .030, 'dsteel', 12)
    for s in (-1, 1):  # foot rests
        m = X((s * .165, FL + .0797, .220), (0, s * .10, 0)) @ X(r=(-.26, 0, 0)); L = .37; m = m @ X((0, 0, .070))  # a low slope under each foot. The blade of the fin goes out over its end
        p.box((.170, .014, L), 'dsteel', m @ X((0, -.0095, 0)), .005, 2); p.box((.150, .0025, L - .03), 'black', m @ X((0, -.0015, 0)), .001, 1); [p.box((.140, .003, .010), 'black', m @ X((0, .0002, z)), .001, 1) for z in np.linspace(-.13, .16, 9)]
        p.box((.170, .034, .012), 'yellow', m @ X((0, .004, -L / 2 + .002)), .004, 2)  # his heel comes to rest against this edge
        for q in (-1, 1):  # the feet it stands on
            for z in (-.02, .15): a = (m @ X((q * .076, -.012, z)))[:3, 3]; p.box((.012, a[1] - FL, .05), 'dsteel', X((a[0], (a[1] + FL) / 2, a[2])), .003, 1)
        p.box((.200, .008, L * .92), 'dsteel', X((s * .185, FL + .004, .285), (0, s * .10, 0)), .003, 1)
    for i, (x, w) in enumerate(((-.47, .012), (-.43, .008), (.42, .010), (.455, .007), (.49, .012))): p.tube(bend([(x, -.42, .60 + i * .01), (x * 1.05, -.72, .66), (x * .9, FL + .02, .72)], .06), w, ('black', 'black', 'grey', 'black', 'orange')[i], 8)
def stick():  # one grip. Its origin is where it tilts
    p = Part('stick'); p.lathe([(.040, .006), (.040, .012), (.034, .020), (.036, .026), (.029, .034), (.031, .040), (.024, .048), (.025, .053), (.014, .062)], 'black', None, 24); p.tube([(0, .05, 0), (0, .100, 0)], .010, 'chrome', 12)
    g = [(0, .085, .000), (0, .115, .002), (0, .150, .000), (0, .185, -.003), (0, .218, .002), (0, .236, .006)]; w = lambda d: .0165 + .0035 * math.sin(min(1, d / .15) * PI) + .0015 * math.sin(d * 230); p.tube(g, w, 'grip', 16, step=.006); p.lathe([(.024, -.006), (.026, 0), (.022, .006), (.014, .008)], 'dsteel', X((0, .088, 0)), 20); p.box((.040, .022, .046), 'black', X((0, .243, .008), (.2, 0, 0)), .009, 3); p.lathe([(.008, 0), (.008, .006), (.005, .008), (1e-5, .008)], 'red', X((.006, .253, .000), (.2, 0, 0)), 14); p.lathe([(.006, 0), (.006, .004), (1e-5, .005)], 'glow_cyan', X((-.010, .254, .008), (.2, 0, 0)), 12); p.box((.010, .030, .012), 'black', X((0, .195, .024), (-.2, 0, 0)), .004, 2); return p
def sides(R, p):  # the consoles left and right of the seat: yellow arm rests on top, blue screens in them
    for s in (-1, 1):
        z0, z1 = -.78, .26; zc, L = (z0 + z1) / 2, z1 - z0; x = .74; R.box((.30, .40, L), 'sage', X((s * (x + .02), -.60, zc)), .02, 2, 2); R.box((.34, .07, L + .02), 'grey', X((s * (x + .02), -.385, zc)), .02, 2, 2); R.box((.24, .036, L * .80), 'yellow', X((s * (x - .005), -.342, zc - .06)), .014, 3, 2); p.box((.24, .20, L - .06), 'black', X((s * (x + .03), -.89, zc)), .01, 1)
        R.box((.20, .05, L), 'sage', X((s * (x + .27), -.41, zc)), .01, 1, 2)
        for i, z in enumerate((-.56, -.18)): m = frame((s * (x - .132), -.585, z), (-s, .10, 0)); p.box((.34, .22, .016), 'black', m, .006, 2); view(p, .30, .18, 'screenB', m @ X((0, 0, .0085)), R4[('sys', 'batt') [i] if s > 0 else ('nav', 'deep')[i]])
        for i in range(5): button(p, frame((s * (x + .02), -.349, .10 + i * .034), (0, 1, 0), (0, 0, 1)) @ X((0, 0, .001)), .10, .020, ('glow_cyan', 'glow_cyan', 'white', 'glow_yellow', 'glow_cyan')[i])
        [scr(p, frame((s * (x - .131), y, z), (-s, 0, 0)), .006, 'chrome') for y in (-.44, -.74) for z in (-.74, -.37, .0, .22)]

# ---------- ceiling, hatch and ladder ----------
def ceiling(R, p):
    for s in (-1, 1):  # lamps: a dark tray with a bright strip
        for z0, z1 in LAMPS:
            L, zc, a = z0 - z1, (z0 + z1) / 2, 1.17; k = frame(ring_at(zc, a if s > 0 else PI - a, OUT + .012), inward(zc, a if s > 0 else PI - a)); p.box((L + .08, .125, .030), 'black', k, .008, 2); p.box((L, .070, .012), 'glow_white', k @ X((0, 0, .014)), .003, 1); [p.box((.014, .118, .026), 'dsteel', k @ X((q, 0, .010)), .003, 1) for q in np.linspace(-L / 2, L / 2, 6)]
    for a, r, mat, tag in ((.86, .020, 'copper', 'p_o2'), (.94, .026, 'rib', 'p_air'), (PI - .86, .018, 'yellow', 'p_hyd'), (PI - .94, .026, 'rib', 'p_bal')):  # pipes along the ceiling
        off = OUT + r; p.tube([ring_at(z, a, off) for z in np.linspace(-.80, ZB, 14)], r, mat, 14, raw=True)
        for z in RIB: k = frame(ring_at(z, a, off), inward(z, a), (0, 0, 1)); t = np.linspace(-.2, PI + .2, 9); p.tube(np.stack([(r + .004) * np.cos(t), 0 * t, (r + .004) * np.sin(t)], 1), .0042, 'chrome', 6, m=k, raw=True); p.box((r * 2 + .034, .024, .006), 'steel', k @ X((0, 0, -r + .002)), .002, 1)
        for z in (-1.42, -3.15): flange(p, ring_at(z, a, off), (0, 0, 1), r)
        for z in (-2.35, -4.1): ax = inward(z, a); sd = np.cross((0, 0, 1), ax); sg = 1 if math.cos(a) > 0 else -1; w = r * 5.4; t = np.linspace(-.9, .9, 7); u0, v0, u1, v1, _ = J[tag]; c = ring_at(z, a, off); P = np.array([[c + (ax * math.cos(q) + sd * math.sin(q) * sg) * (r + .0009) + np.array([0, 0, e]) for q in t] for e in (-w / 2 * sg, w / 2 * sg)]); f = (t + .9) / 1.8; p.fix = True; p.grid(P, np.array([[(u0 if i == 0 else u1, v0 + (v1 - v0) * (1 - g)) for g in f] for i in (0, 1)]), 'labels', flip=True); p.fix = False
    valve(p, ring_at(-2.0, .94, OUT + .026) + inward(-2.0, .94) * .02, inward(-2.0, .94), .045, 'blue'); valve(p, ring_at(-2.62, PI - .94, OUT + .026) + inward(-2.62, PI - .94) * .02, inward(-2.62, PI - .94), .045)
    rng = np.random.default_rng(8)
    for s in (-1, 1):  # cables beside the pipes
        for i, (d, r, mat) in enumerate(((.700, .009, 'black'), (.722, .012, 'black'), (.748, .008, 'orange'), (.770, .010, 'grey'))): p.tube([ring_at(z, (d if s > 0 else PI - d) + rng.normal(0, .002), OUT + r + rng.normal(0, .002)) for z in np.linspace(-.80, ZB + .02, 12 if LITE else 20)], r, mat, 7, raw=True)
        for z in np.arange(-1.15, ZB + .2, -.45): t = [ring_at(z, (d if s > 0 else PI - d), OUT + o) for d, o in ((.690, 0), (.694, .026), (.776, .026), (.784, 0))]; p.tube(t, .003, 'white', 5)
    # a flat air duct down the middle, with grilles
    z0, z1 = -.98, -3.14; y = float(ring_at(-2, PI / 2)[1]) - .055; R.box((.40, .075, z0 - z1), 'rib', X((0, y, (z0 + z1) / 2)), .020, 3, 2)
    for z in (-1.40, -2.36): k = frame((0, y - .038, z), (0, -1, 0), (0, 0, -1)); p.box((.24, .32, .010), 'dsteel', k, .004, 1); p.box((.20, .28, .004), 'black', k @ X((0, 0, .005)), .001, 1); [p.box((.196, .005, .013), 'dsteel', k @ X((0, -.125 + i * .0208, .008), (.7, 0, 0)), .001, 1) for i in range(13)]
    # the way up to the hatch
    c = X((0, 0, HZ)); R.fix = p.fix = True; R.lathe([(.362, 1.20), (.362, 1.79)], 'white', c, 44); p.lathe([(.362, 1.235), (.362, 1.175), (.372, 1.165), (.52, 1.165), (.54, 1.175), (.55, 1.20), (.55, 1.275)], 'dsteel', c, 48); R.fix = p.fix = False; bolts(p, X((0, 1.165, HZ), (PI, 0, 0)), .455, .0, 18, .010, 'chrome'); p.ring(.372, .010, 'yellow', X((0, 1.168, HZ)), 44, 8); p.ring(.352, .010, 'glow_cyan', X((0, 1.50, HZ)), 44, 8)
    zl = HZ - .26
    for s in (-1, 1): p.tube([(s * .19, FL + .02, zl), (s * .19, .3, zl), (s * .19, 1.72, zl)], .019, 'steel', 14); p.lathe([(.045, 0), (.045, .008), (.026, .012), (.024, .035), (.018, .036)], 'dsteel', X((s * .19, FL + .002, zl)), 18); p.tube(bend([(s * .45, 1.17, HZ + .14), (s * .45, 1.07, HZ + .14), (s * .45, 1.07, HZ - .14), (s * .45, 1.17, HZ - .14)], .03), .011, 'yellow', 10)
    for y in np.arange(-.72, 1.7, .27): p.tube([(-.19, y, zl), (.19, y, zl)], .013, 'steel', 10); p.tube([(-.155, y, zl), (.155, y, zl)], .0165, 'black', 10)
    sign(p, 's_head', .24, frame((0, 1.10, HZ + .57), (0, -.4, 1)))

# ---------- walls ----------
def cabinet(R, p, s, z0, z1, h, depth, y0=FL + .06, door=0, name=None, top='grey'):  # a closed cupboard along the wall. depth: how far its front is from the middle
    zc, L = (z0 + z1) / 2, z0 - z1; x1 = wall(zc, (y0 + h) if y0 + h < SPLIT else SPLIT) - .02; w = x1 - depth; R.box((w, h - y0, L), 'sage', X((s * (depth + w / 2), (y0 + h) / 2, zc)), .012, 2, 2); R.box((w - .05, y0 - FL, L - .03), 'black', X((s * (depth + .03 + w / 2), (y0 + FL) / 2, zc)), .004, 1, 2); R.box((w + .02, .030, L + .02), top, X((s * (depth + w / 2 - .004), h + .010, zc)), .008, 2, 2)
    for i in range(door):  # doors with a handle
        dl = L / door; z = z0 - dl * (i + .5); m = frame((s * depth, (y0 + h) / 2, z), (-s, 0, 0)); p.box((dl - .03, h - y0 - .05, .018), 'grey', m, .008, 2); p.box((dl - .10, h - y0 - .13, .010), 'sage', m @ X((0, 0, .008)), .006, 2); p.box((.12, .026, .010), 'black', m @ X((0, (h - y0) / 2 - .085, .012)), .004, 1); p.tube(bend([(-.055, 0, .010), (-.055, 0, .034), (.055, 0, .034), (.055, 0, .010)], .012, 5), .0055, 'chrome', 8, m=m @ X((0, (h - y0) / 2 - .085, .004))); [scr(p, m @ X((a * (dl / 2 - .035), b * ((h - y0) / 2 - .045), .009)), .005, 'chrome') for a in (-1, 1) for b in (-1, 1)]
    if name: lab(p, name, .20, frame((s * (depth - .010), h - .040 if not door else h - .19, zc), (-s, 0, 0)), None, .012)
def upright(s, z, y, x): return frame((s * x, y, z), (-s, .06, 0))
def right(R, p):  # on his right hand side
    # the control panel
    z0, z1 = -.99, -1.79; zc = (z0 + z1) / 2; cabinet(R, p, -1, z0, z1, -.22, .93, name='t_ctrl', door=2); m = frame((-.985, -.145, zc), (1, 1.25, 0)); p.box((.80, .24, .030), 'grey', m, .010, 2); front(p, 5, .74, m @ X((0, .020, .012)))
    [knob(p, m @ X((-.30 + i * .12, -.088, .016)), .014, .020, a=i) for i in range(3)]; [button(p, m @ X((.06 + i * .065, -.088, .015)), .042, .020, ('glow_cyan', 'glow_yellow', 'glow_cyan', 'glow_green', 'glow_red')[i]) for i in range(5)]
    x = 1.205; b = upright(-1, zc, .33, x); R.box((.84, .66, .05), 'sage', b @ X((0, 0, -.030)), .012, 2); screen(p, .34, .255, b @ X((-.200, .165, .018)), 'nav', deep=.04, back=False); screen(p, .34, .255, b @ X((.200, .165, .018)), 'sys', deep=.04, back=False); front(p, 0, .39, b @ X((-.200, -.075, .000))); front(p, 3, .39, b @ X((.200, -.075, .000))); front(p, 1, .39, b @ X((-.200, -.200, .000))); front(p, 4, .39, b @ X((.200, -.190, .000)))
    # the animal monitor: 1.16 m wide, with a desk below it
    x, y, z = -SCREEN[0], SCREEN[1], SCREEN[2]; cabinet(R, p, -1, z + .55, z - .55, -.30, 1.00, door=2); m = frame((-x, y, z), (1, -.05, 0)); w, h = 1.04, .585; p.box((w + .10, h + .10, .055), 'black', m @ X((0, 0, -.030)), .016, 3); p.box((w + .020, h + .020, .010), 'dsteel', m @ X((0, 0, -.002)), .003, 1); p.box((w + .008, h + .008, .010), 'black', m @ X((0, 0, -.001)), .002, 1); view(p, w, h, 'monitor', m @ X((0, 0, .0052))); [p.box((.09, .012, .006), 'yellow', m @ X((q * (w / 2 - .03), -h / 2 - .032, .000)), .002, 1) for q in (-1, 1)]; led(p, m @ X((0, -h / 2 - .030, -.002)), 'glow_cyan', .004)
    for q in (-1, 1): p.tube(bend([(-x - .02, y + h / 2 - .02, z + q * .30), (-x - .02, y + h / 2 + .16, z + q * .30), tuple(ring_at(z + q * .30, PI - .60, .02))], .05), .014, 'dsteel', 10)
    m = frame((-1.06, -.262, z), (.35, 1, 0)); p.box((.46, .17, .018), 'black', m, .006, 2); [[p.box((.030, .026, .010), 'grey', m @ X((-.195 + i * .0355, -.055 + j * .034, .012)), .004, 1) for i in range(12)] for j in range(4)]; p.box((.10, .13, .012), 'black', m @ X((.32, 0, 0)), .005, 2); p.lathe([(.022, .006), (.024, .012), (.018, .022), (1e-5, .024)], 'dsteel', m @ X((.32, .01, 0)) @ ZM, 20); lab(p, 'n2', .075, frame((-x + .012, y + .20, z + .60), (1, 0, 0), (0, 1, .06)))
    # Sam's corner: his name and a warm lamp over his blanket
    z = -3.44; m = onwall(-1, z, -.02, .006); sign(p, 't_sam', .24, m); lab(p, 'n3', .085, onwall(-1, z - .28, .06, .004)); sign(p, 's_mask', .20, onwall(-1, z, .72, .012))
    for i, zz in enumerate((-3.37, -3.55)): q = onwall(-1, zz, .42, .03); p.box((.10, .15, .05), 'yellow', q, .014, 3); p.lathe([(.034, .0), (.038, .02), (.030, .045), (.018, .055), (1e-5, .056)], 'black', q @ X((0, .01, .025)) @ ZM, 18); p.lathe([(.013, .05), (.013, .075), (1e-5, .077)], 'dsteel', q @ X((0, .01, .025)) @ ZM, 12); strap(p, [(-.05, .06, .01), (-.045, .07, .035), (.045, .07, .035), (.05, .06, .01)], (0, 1, 0), .014, m=q); p.tube([(0, -.075, .02), (.01, -.12, .03), (-.02, -.17, .02), (0, -.21, .0)], .008, 'black', 8, m=q)
    # life support, and thruster control below it
    z0, z1 = -4.16, -5.12; zc = (z0 + z1) / 2; cabinet(R, p, -1, z0, z1, -.16, .84); m = frame((-.838, -.55, zc), (1, 0, 0)); p.box((.90, .70, .016), 'grey', m, .008, 2); front(p, 5, .80, m @ X((0, .19, .008))); [p.box((.80, .010, .012), 'black', m @ X((0, .03 - i * .034, .008)), .002, 1) for i in range(5)]; lab(p, 't_thr', .22, m @ X((-.26, -.17, .008))); p.box((.22, .16, .010), 'yellow', m @ X((.26, -.215, .010)), .006, 2); lab(p, 's_volt', .11, m @ X((.26, -.215, .0156))); [knob(p, m @ X((-.32 + i * .10, -.26, .008)), .015, .020, 'black', 'steel', i) for i in range(4)]
    y, x = .36, .92; k = X((-x, y, zc), (PI / 2, 0, 0)); p.lathe([(1e-5, -.43), (.10, -.425), (.17, -.40), (.205, -.355), (.212, -.31)], 'yellow', k, 40); p.lathe([(.212, -.31), (.212, -.20)], 'yellow', k, 40); p.lathe([(.208, -.20), (.208, .20)], 'steel', k, 44); p.lathe([(.212, .20), (.212, .31), (.205, .355), (.17, .40), (.10, .425), (1e-5, .43)], 'yellow', k, 40)
    for q in (-.31, -.20, .20, .31): p.lathe([(.212, q - .014), (.222, q - .010), (.222, q + .010), (.212, q + .014)], 'dsteel', k, 44)
    for q in (-.09, .09): p.lathe([(.2085, q - .022), (.2145, q - .020), (.2145, q + .020), (.2085, q + .022)], 'black', k, 44); p.box((.03, .05, .05), 'chrome', X((-x + .205, y - .06, zc + q)), .006, 2)
    lab(p, 't_life', .24, frame((-x + .2105, y + .01, zc), (1, 0, 0)), None, .0); [p.box((.20, .05, .06), 'dsteel', X((-x - .10, y - .20, zc + q)), .010, 2) for q in (-.26, .26)]; dial(p, 'd_o2', frame((-x + .235, y + .02, zc + .262), (1, .1, 0)), .045, 'brass'); dial(p, 'd_co2', frame((-x + .235, y + .02, zc - .262), (1, .1, 0)), .045, 'brass')
    [p.tube(bend([(-x + .02, y + .19, zc + q), (-x + .02, y + .34, zc + q), tuple(ring_at(zc + q, PI - .72, .05))], .06), r, mat, 9) for q, r, mat in ((-.30, .016, 'copper'), (-.24, .022, 'black'), (.26, .020, 'steel'))]; valve(p, (-x + .02, y + .24, zc + .26), (1, .2, 0), .036); front(p, 1, .60, frame((-.93, -.05, zc), (1, .9, 0)))
def left(R, p):  # on his left hand side
    # storage: a box with a yellow lid
    z0, z1 = -.99, -1.83; zc = (z0 + z1) / 2; cabinet(R, p, 1, z0, z1, -.34, .90, door=2, name='t_store', top='yellow'); [p.box((.10, .060, .030), 'dsteel', X((.892, -.345, zc + q)), .006, 2) for q in (-.24, .24)]
    m = frame((1.085, -.10, zc + .16), (-1, .1, 0)); p.box((.36, .25, .11), 'white', m, .016, 3); p.box((.364, .006, .114), 'dsteel', m @ X((0, .02, 0)), .002, 1); lab(p, 's_aid', .20, m @ X((0, -.055, .055))); [p.box((.034, .044, .014), 'chrome', m @ X((q * .12, .022, .056)), .004, 2) for q in (-1, 1)]; p.tube(bend([(-.05, .122, .0), (-.05, .150, .0), (.05, .150, .0), (.05, .122, .0)], .02, 5), .006, 'black', 8, m=m)  # first aid
    m = frame(onwall(1, zc, .50, .030)[:3, 3], (-1, -.28, 0)); p.box((.46, .32, .012), 'dsteel', m, .005, 2); lab(p, 'chart', .43, m @ X((0, 0, .006))); [scr(p, m @ X((a * .220, b * .150, .006)), .005, 'chrome') for a in (-1, 1) for b in (-1, 1)]  # the chart
    m = frame((1.10, -.12, zc - .24), (-1, .12, 0)); p.box((.24, .32, .006), 'black', m, .003, 1); lab(p, 'check', .205, m @ X((0, -.012, .003))); p.box((.10, .028, .014), 'chrome', m @ X((0, .140, .010)), .005, 2)
    # the battery core: a glowing cylinder behind bars, in a bench
    z0, z1 = -1.95, -3.21; zc, L = (z0 + z1) / 2, z0 - z1; x0, h0, y1 = .90, FL + .07, -.24; xw = wall(zc, -.6) - .02; w = xw - x0
    R.box((w, .09, L), 'sage', X((x0 + w / 2, FL + .045, zc)), .008, 1, 2); R.box((w + .10, .055, L + .02), 'grey', X((x0 + w / 2 + .04, y1, zc)), .012, 2, 2); R.box((w + .12, .02, .30), 'yellow', X((x0 + w / 2 + .045, y1 + .020, zc)), .006, 2, 2); [R.box((w, y1 - h0, .08), 'sage', X((x0 + w / 2, (y1 + h0) / 2, z)), .012, 2) for z in (z0 - .04, z1 + .04)]; R.box((.03, y1 - h0, L), 'black', X((xw - .03, (y1 + h0) / 2, zc)), .004, 1, 2)
    k = X((x0 + .20, (y1 + h0) / 2 - .01, zc), (PI / 2, 0, 0)); p.lathe([(.150, -.40), (.150, .40)], 'glow_core', k, 36)
    for q in (-1, 1): p.lathe([(1e-5, .56), (.12, .555), (.185, .53), (.196, .50), (.196, .415), (.185, .40), (.150, .395)], 'rib', k @ X(r=(0 if q > 0 else PI, 0, 0)), 40); p.lathe([(.198, .485), (.206, .480), (.206, .440), (.198, .435)], 'glow_core', k @ X(r=(0 if q > 0 else PI, 0, 0)), 40)
    for q in (-.26, 0, .26): p.lathe([(.151, q - .020), (.166, q - .016), (.166, q + .016), (.151, q + .020)], 'dsteel', k, 40)
    for a in np.linspace(0, 2 * PI, 8, endpoint=False): p.tube([(.158 * math.cos(a), -.40, .158 * math.sin(a)), (.158 * math.cos(a), .40, .158 * math.sin(a))], .0065, 'dsteel', 8, m=k)
    for y in (h0 + .10, (y1 + h0) / 2 + .06, y1 - .09): p.tube([(x0 - .004, y, z0 - .07), (x0 - .004, y, z1 + .07)], .010, 'dsteel', 9)
    lab(p, 't_core', .24, frame((x0 - .006, FL + .046, zc), (-1, 0, 0)), None, .004); lab(p, 's_volt', .10, frame((x0, (y1 + h0) / 2, z1 + .04), (-1, 0, 0)), None, .004); [p.tube(bend([(x0 + .24, y1 + .02, zc + q), (x0 + .28, y1 + .16, zc + q), (x0 + .33, y1 + .30, zc + q * .9)], .05), .014, mat, 9) for q, mat in ((-.50, 'orange'), (-.45, 'black'), (.48, 'black'))]
    b = upright(1, zc, .36, 1.215); R.box((1.12, .60, .05), 'sage', b @ X((0, 0, -.030)), .012, 2); screen(p, .40, .30, b @ X((-.285, .100, .018)), 'batt', deep=.04, back=False); screen(p, .40, .30, b @ X((.175, .100, .018)), 'deep', deep=.04, back=False); [screen(p, .115, .115, b @ X((.475, .180 - i * .165, .018)), f's{i}', deep=.03, back=False) for i in range(2)]; front(p, 2, .52, b @ X((-.285, -.170, 0))); front(p, 4, .46, b @ X((.245, -.170, 0)))
    # a fire extinguisher and breathing gas, strapped to the wall
    z = -3.36; x = wall(z, -.62) - .10; m = X((x, FL + .02, z)); p.lathe([(1e-5, .01), (.050, 0), (.062, .006), (.062, .31), (.055, .345), (.038, .372), (.020, .385), (.020, .41), (1e-5, .41)], 'red', m, 30); p.box((.026, .035, .034), 'dsteel', m @ X((0, .425, 0)), .006, 2); p.box((.020, .010, .13), 'black', m @ X((0, .458, .045), (.25, 0, 0)), .004, 2); p.tube(bend([(0, .420, .02), (.0, .42, .075), (0, .25, .088), (0, .10, .076)], .03), .0085, 'black', 8, m=m); p.box((.055, .03, .14), 'dsteel', m @ X((.06, .22, 0)), .006, 1); sign(p, 's_fire', .13, onwall(1, z, -.10, .012))
    for i, (z, mat) in enumerate(((-4.28, 'white'), (-4.54, 'white'), (-4.80, 'blue'), (-5.05, 'yellow'))):
        x = wall(z, -.30) - .15; m = X((x, FL + .02, z)); p.lathe([(1e-5, 0), (.09, 0), (.105, .015), (.105, .92), (.101, .97), (.088, 1.02), (.066, 1.055), (.040, 1.075), (.034, 1.08), (.034, 1.10), (.026, 1.105), (.026, 1.13), (1e-5, 1.13)], mat, m, 36); p.lathe([(.1055, .80), (.1065, .802), (.1065, .90), (.1055, .902)], 'black', m, 36); valve(p, (x, FL + 1.13, z), (-.1, 1, 0), .036, 'black'); a = np.linspace(PI - .42, PI + .42, 9); u0, v0, u1, v1, r = J[('p_o2', 'p_o2', 'p_air', 'p_air')[i]]; p.fix = True; p.grid(np.array([[(x + .1068 * math.cos(q), FL + .02 + y, z - .1068 * math.sin(q)) for q in a] for y in (.62, .665)]), np.array([[(u0 + (u1 - u0) * k, v) for k in np.linspace(0, 1, 9)] for v in (v0, v1)]), 'labels', flip=False); p.fix = False
        for y in (.33, .72): p.lathe([(.1055, y - .025), (.1085, y - .024), (.1085, y + .024), (.1055, y + .025)], 'web', X((x, FL + .02, z)), 36); p.box((.014, .058, .050), 'chrome', X((x - .108, FL + .02 + y, z + .02)), .004, 2); p.box((.14, .05, .16), 'dsteel', X((x + .10, FL + .02 + y, z)), .006, 1)
        p.tube(bend([(x + .02, FL + 1.12, z), (x + .10, FL + 1.12, z), (x + .10, FL + 1.30, z)], .035), .0065, 'copper', 8)
    p.tube([(wall(-4.6, -.3) - .05, FL + 1.32, -4.18), (wall(-4.6, -.3) - .05, FL + 1.32, -5.12)], .014, 'brass', 12)
    b = upright(1, -4.62, .74, 1.10); b = b @ X(r=(.30, 0, 0)); front(p, 1, .62, b @ X((0, 0, .0)))
def cabin():
    R, p = Part('room'), Part('cabin'); [f(R, p) for f in (walls, floor, back, dash, sides, ceiling, right, left)]; return R, p
