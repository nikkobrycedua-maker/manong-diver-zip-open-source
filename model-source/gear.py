"""The gear you check on deck. Each piece sits the way the game places it."""
import sys; sys.path.insert(0, '/home/user/blend')
from kit import *
from boat import cylinder
PI = math.pi
def oval(p, prof, sx, sy, mat, m=None, seg=56, k=2.6, nose=0.):
    """a rounded-square ring, swept from (scale, depth) steps; used for the mask frame, skirt and glass"""
    a = np.linspace(0, 2 * PI, seg + 1); c, s = np.cos(a), np.sin(a); x = np.sign(c) * np.abs(c) ** (2 / k); y = np.sign(s) * np.abs(s) ** (2 / k); y = y + nose * np.exp(-(x / .3) ** 2) * (y < 0); P = np.stack([np.stack([x * (sx + g), y * (sy + g), np.full_like(x, z)], 1) for g, z in prof]); d = np.r_[0, np.cumsum([math.hypot(b[0] - a_[0], b[1] - a_[1]) for a_, b in zip(prof, prof[1:])])]; per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[0], axis=0), axis=1))]; t = TILE.get(mat, (.5, .5)); p.grid(P, np.stack(np.broadcast_arrays(per[None] / t[0], d[:, None] / t[1]), -1), mat, m); return P
def plate(p, P, mat, m=None, flip=False):
    q = P[:-1]; f = tuple(range(len(q))); p.add(q, [f[::-1] if flip else f], q[:, :2] / .5, mat, m)
def hose(p, pts, r=.0105, m=None): p.tube(pts, r, 'rubber', 12, m=m, step=.02); q = np.asarray(pts, float); [p.tube([a, a + (b - a) / np.linalg.norm(b - a) * .045], r * 1.35, 'black', 12, m=m) for a, b in ((q[0], q[1]), (q[-1], q[-2]))]

def mask():
    p = Part('SM_Gear_Mask'); F = [(-.006, .012), (-.007, .02), (-.002, .026), (.006, .026), (.011, .02), (.011, .004), (.008, -.004), (-.004, -.004), (-.006, .012)]; oval(p, F, .082, .043, 'mask_yellow', nose=-.2); a = oval(p, [(-.0055, .015), (-.0055, .0151)], .082, .043, 'glass', nose=-.2); plate(p, a[1], 'glass'); plate(p, a[0], 'glass', flip=True)
    oval(p, [(-.005, .002), (.006, -.006), (.004, -.02), (-.002, -.034), (.0, -.045), (.009, -.05), (.012, -.0515), (.008, -.0525), (-.003, -.048), (-.005, -.034), (.001, -.02), (.001, -.006), (-.007, .002)], .082, .043, 'silicone', nose=-.25); p.tube([(0, -.022, .006), (0, -.036, .024), (0, -.052, .02), (0, -.058, -.004)], lambda d: .0165 + .004 * math.sin(min(1, d / .07) * PI), 'silicone', 16); p.box((.012, .03, .012), 'mask_yellow', X((0, .03, .017)), .003)
    for s in (-1, 1): p.box((.016, .026, .02), 'black', X((s * .099, .006, .004), (0, s * .5, 0)), .004); p.box((.008, .014, .02), 'black', X((s * .106, .006, -.012), (0, s * .2, 0)), .003); p.tube([(s * .107, -.007, -.004), (s * .107, .019, -.004)], .0035, 'chrome', 8)
    for y in (-.012, .012): # the strap splits in two at the back of the head
        t = np.linspace(0, 1, 30); q = np.stack([.108 * np.cos(t * PI) * (1 + .12 * np.sin(t * PI)), y * np.sin(t * PI) * 1.5 + .006 + 0 * t, -.012 - .15 * np.sin(t * PI)], 1); n = len(q); P = np.zeros((2, n, 3)); P[0] = q - [0, .009, 0]; P[1] = q + [0, .009, 0]; u = np.stack(np.broadcast_arrays(t[None] * .7, np.array([[0], [.04]])), -1); p.grid(P, u, 'silicone'); p.grid(P * [1.018, 1, 1] - [0, 0, .003], u, 'silicone', flip=True); [p.tube(P[k] * [1.009, 1, 1] - [0, 0, .0015], .0022, 'silicone', 6, step=.02) for k in (0, 1)]
    m = X((.128, 0, -.02)); p.tube([(0, -.075, .04), (.012, -.07, .02), (.018, -.03, .0), (.012, .08, -.01), (0, .25, -.02), (-.004, .3, -.022)], .0105, 'mask_yellow', 14, m=m); p.box((.03, .02, .012), 'silicone', m @ X((-.004, -.078, .05), (.4, 0, 0)), .005, 3); p.tube([(-.004, .29, -.022), (-.006, .335, -.024)], .0115, 'orange', 14, m=m); p.box((.02, .025, .012), 'silicone', m @ X((-.006, .03, -.005)), .003); return p

def tank():
    p = Part('SM_Gear_Tank'); cylinder(p, X(), 'tank_yellow', 1.15); [p.lathe([(.1072, y - .018), (.1085, y - .017), (.1085, y + .017), (.1072, y + .018)], 'webbing', None, 40) for y in (.3, .47)]; [p.box((.036, .044, .012), 'steel', X((.0, y, .112)), .003) for y in (.3, .47)]
    # harness plate with shoulder straps
    p.box((.17, .4, .012), 'steel', X((0, .4, -.118)), .005); [p.tube([(s * .06, .58, -.13), (s * .1, .62, -.17), (s * .125, .5, -.22), (s * .12, .3, -.2), (s * .085, .2, -.13)], .012, 'webbing', 10, squash=(.35, 1.9)) for s in (-1, 1)]; p.box((.05, .035, .014), 'black', X((.124, .43, -.222)), .004)
    # first stage, then the hoses, mouthpieces and gauge
    p.lathe([(.001, -.03), (.02, -.03), (.024, -.024), (.024, .02), (.028, .022), (.028, .034), (.02, .04), (.001, .04)], 'chrome', X((0, .785, .06), (PI / 2, 0, 0)), 26); p.box((.03, .036, .05), 'chrome', X((0, .785, .03)), .005); p.lathe([(.001, 0), (.015, 0), (.018, .004), (.018, .02), (.001, .022)], 'black', X((0, .785, -.016), (-PI / 2, 0, 0)), 20)
    def stage(m, c): p.lathe([(.001, -.022), (.026, -.022), (.034, -.014), (.036, .0), (.034, .012), (.03, .017), (.001, .018)], 'black', m, 30); p.lathe([(.001, .0), (.023, .0), (.025, .003), (.02, .007), (.001, .0085)], c, m @ X((0, .0165, 0)), 26); [p.box((.034, .002, .003), 'black', m @ X((0, .0245, z)), .001, 1) for z in (-.008, 0, .008)]; p.tube([(0, -.02, 0), (0, -.045, 0)], .0135, 'silicone', 14, m=m, squash=(1.5, .8)); p.box((.05, .006, .03), 'silicone', m @ X((0, -.047, 0)), .003); p.tube([(-.026, -.008, .018), (-.046, -.016, .026)], .012, 'black', 12, m=m); p.tube([(.026, -.008, .018), (.046, -.016, .026)], .012, 'black', 12, m=m); p.tube([(.03, 0, 0), (.046, 0, 0)], .011, 'chrome', 14, m=m)
    m1, m2 = X((.2, .34, .2), (PI / 2 - .35, .5, 0)), X((-.13, .09, .21), (.25, -.7, .1)); stage(m1, 'fin_teal'); stage(m2, 'mask_yellow'); e = lambda m: (m @ np.array([.046, 0, 0, 1]))[:3]
    a, b = e(m1), e(m2); d = (m1 @ [1, 0, 0, 0])[:3]; hose(p, [(.026, .79, .06), (.12, .81, .07), (.25, .72, .08), (.33, .52, .12), a + d * .06, a]); d = (m2 @ [1, 0, 0, 0])[:3]; hose(p, [(-.026, .785, .065), (-.13, .79, .09), (-.2, .6, .15), (-.17, .3, .2), (-.06, .13, .25), b + d * .05, b])
    hose(p, [(-.02, .77, .085), (-.07, .7, .15), (-.06, .45, .19), (.02, .22, .2), (.05, .12, .22)], .0085); m = X((.06, .07, .235), (1.15, .2, 0)); p.lathe([(.001, -.014), (.032, -.014), (.037, -.008), (.038, .008), (.034, .014), (.0305, .0145)], 'black', m, 36); p.disc(.031, 'gauge', m @ X((0, .0125, 0), (0, 0, 0)), 40, True); p.lathe([(.0305, .0135), (.02, .0165), (.001, .0175)], 'glass', m, 30); return p

def fins():
    p = Part('SM_Gear_Fins')
    for s in (-1, 1):
        m = X((s * .17, .035, 0), (0, s * .1, 0)); n, k = 34, 25; zz = np.linspace(-.02, .4, n); w = lambda z: .052 + .062 * S01((z + .02) / .22) - .02 * max(0, (z - .33) / .07) ** 2; P = np.zeros((n, k, 3)); uv = np.zeros((n, k, 2))
        for side in (1, -1):
            for i, z in enumerate(zz):
                for j, q in enumerate(np.linspace(-1, 1, k)):
                    rib = .0042 * max(0, math.cos(q * PI * 3.5)) ** 3 * (1 - S01((z - .26) / .14)); P[i, j] = (q * w(z), .012 * math.sin((z + .02) * 5) + side * (.0035 * (1 - .55 * (z / .4)) + rib) * (1 - abs(q) ** 14), z - .028 * (1 - q * q) * S01((z - .3) / .1) * -1); uv[i, j] = (q * .2, z / .5)
            p.grid(P, uv, 'fin_teal', m, flip=side > 0)
        for q in (-1, 1): p.tube([(q * w(z) * .985, .012 * math.sin((z + .02) * 5), z) for z in np.linspace(-.02, .375, 12)], lambda d: .0095 - .012 * d, 'silicone', 12, m=m, squash=(1.5, .8))
        # foot pocket, open at the heel
        t = np.linspace(-.24, .06, 20); a = np.linspace(-.15 * PI, 1.15 * PI, 23); Q = np.zeros((20, 23, 3)); u = np.zeros((20, 23, 2))
        for o, fl in ((0, 0), (-.005, 1)):
            for i, z in enumerate(t):
                f = (z + .24) / .3; cut = max(0, 1 - f / .42); hw = .051 + .009 * math.sin(f * PI) + o; hh = (.082 - .052 * f ** 1.4) + o
                for j, b in enumerate(a): b2 = PI / 2 + (b - PI / 2) * (1); y = math.sin(b2); lim = 1 - .72 * cut; y = min(y, lim) if y > 0 else y; Q[i, j] = (math.cos(b2) * hw * (1 if y < lim else 1), y * hh if y > 0 else y * .02, z); u[i, j] = (z / .5, b * .1)
            p.grid(Q, u, 'black', m, flip=not fl)
        p.box((.1, .014, .3), 'black', m @ X((0, -.008, -.09)), .006, 3, grain=2); [p.box((.09, .005, .008), 'silicone', m @ X((0, -.016, z)), .002) for z in np.linspace(-.22, .03, 10)]; p.tube([(-.054, .034, -.17), (-.056, .05, -.225), (-.03, .062, -.275), (0, .066, -.288), (.03, .062, -.275), (.056, .05, -.225), (.054, .034, -.17)], .009, 'silicone', 12, m=m, squash=(1.5, .45)); [p.box((.012, .024, .034), 'mask_yellow', m @ X((q * .058, .034, -.165)), .004) for q in (-1, 1)]; p.tube([(0, .06, -.286), (0, .07, -.31), (0, .05, -.318), (0, .045, -.292)], .004, 'silicone', 8, m=m); [p.box((.006, .003, .05), 'mask_yellow', m @ X((q * .012, .05 - .0, -.0), (.25, 0, 0)), .001) for q in (-1, 1)]
    return p
def S01(t): t = min(1, max(0, t)); return t * t * (3 - 2 * t)

def lamp():
    p = Part('SM_Gear_Torch'); m = X((0, 0, 0), (PI / 2, 0, 0)); p.lathe([(.001, -.105), (.026, -.105), (.031, -.1), (.031, -.082), (.029, -.08), (.029, .05), (.033, .056), (.047, .085), (.053, .1), (.053, .15), (.056, .153), (.056, .165), (.05, .168), (.0485, .16)], 'black', m, 40); p.lathe([(.0345, .054), (.049, .084), (.055, .1), (.0565, .102), (.0565, .146), (.0545, .148)], 'orange', m, 40); [p.box((.004, .036, .005), 'orange', m @ np.array(Matrix.Rotation(a, 4, 'Y')) @ X((.057, .125, 0)), .0015, 1) for a in np.linspace(0, 2 * PI, 20, endpoint=False)]
    [p.ring(.0295, .0016, 'rubber', m @ X((0, y, 0)), 32, 6) for y in np.linspace(-.07, .035, 15)]; p.lathe([(.0485, .16), (.034, .135), (.014, .118), (.001, .116)], 'chrome', m, 36); p.lathe([(.001, .118), (.007, .119), (.009, .124), (.005, .13), (.001, .131)], 'glow_white', m, 16); p.lathe([(.05, .159), (.03, .1625), (.001, .164)], 'glass', m, 36)
    p.tube(bend([(0, .025, -.088), (0, .082, -.075), (0, .088, .07), (0, .05, .108)], .03), .0115, 'orange', 14, raw=True, squash=(1, 1.25)); p.box((.016, .012, .03), 'jerry_red', X((0, .036, .03)), .004); p.ring(.014, .0025, 'steel', X((0, -.0, -.118), (0, 0, PI / 2)), 20, 7); p.tube([(0, -.01, -.128), (.02, -.03, -.16), (.05, -.034, -.17), (.075, -.032, -.13), (.06, -.033, -.09), (.02, -.034, -.1), (0, -.012, -.13)], .0035, 'rope_orange', 7); return p

def dome():
    p = Part('SM_Gear_Dome'); p.lathe([(.168 * math.cos(a), .03 + .168 * math.sin(a)) for a in np.linspace(-.35, PI / 2 - .001, 24)], 'glass', None, 48); p.lathe([(.15, -.07), (.19, -.07), (.198, -.062), (.198, -.04), (.19, -.032), (.172, -.03), (.166, -.022), (.15, -.022), (.15, -.07)], 'chrome', None, 56); p.ring(.176, .007, 'jerry_red', X((0, -.027, 0)), 56, 10)
    for a in np.linspace(0, 2 * PI, 12, endpoint=False): m = np.array(Matrix.Rotation(a, 4, 'Y')) @ X((.186, -.034, 0)); p.lathe([(.001, .011), (.0095, .011), (.0105, .009), (.0105, .0), (.0105, -.004)], 'steel', m, 6); p.box((.022, .012, .028), 'steel', np.array(Matrix.Rotation(a, 4, 'Y')) @ X((.2, -.05, 0)), .003)
    n, k = 22, 30; P = np.zeros((n, k, 3)); uv = np.zeros((n, k, 2))
    for o, fl in ((.178, 0), (.1735, 1)):
        for i, t in enumerate(np.linspace(.12, PI * .5, n)):
            for j, b in enumerate(np.linspace(PI * 1.02, PI * 1.98, k)): P[i, j] = (o * math.sin(t) * math.cos(b), .03 + o * math.cos(t), o * math.sin(t) * math.sin(b)); uv[i, j] = (b * .3, t * .3)
        p.grid(P, uv, 'pipe_yellow', flip=not fl)
    [p.tube([(s * .08, .175, -.07), (s * .08, .222, -.07)], .009, 'steel', 12) for s in (-1, 1)]; p.tube([(-.082, .22, -.07), (.082, .22, -.07)], .011, 'rubber', 14); return p

def claws():
    p = Part('SM_Gear_Claws')
    for s in (-1, 1):
        m = X((s * .13, 0, 0)); a = m @ X(r=(PI / 2, 0, 0)); p.lathe([(.04, -.12), (.062, -.12), (.066, -.114), (.066, -.1), (.058, -.095), (.052, -.03), (.056, -.026), (.056, -.012), (.03, -.006)], 'pipe_yellow', a, 36); p.lathe([(.04, -.128), (.06, -.128), (.06, -.12)], 'chrome', a, 36); [p.screw((s * .13 + .061 * math.cos(b), .061 * math.sin(b), -.107), (math.cos(b), math.sin(b), 0), .005) for b in np.linspace(0, 2 * PI, 10, endpoint=False)]; p.lathe([(.032, -.01), (.036, .0), (.036, .022), (.026, .03), (.001, .031)], 'steel', a, 28); p.box((.05, .026, .034), 'steel', m @ X((0, 0, .036)), .005)
        for q in (-1, 1):
            p.tube([(q * .018, -.017, .044), (q * .018, .017, .044)], .0065, 'chrome', 12, m=m); [p.box((.01, .006, .06), 'steel', m @ X((q * .032, y, .068), (0, q * .55, 0)), .002) for y in (-.011, .011)]; p.tube([(q * .044, 0, .088), (q * .054, 0, .12), (q * .04, 0, .155), (q * .008, 0, .182)], lambda d: .012 - .05 * max(0, d - .04) ** 1.0 * .9, 'chrome', 12, m=m, squash=(1, 1.35)); [p.box((.01, .02, .004), 'rubber', m @ X((q * (.047 - .22 * (z - .11) * (z > .11)), 0, z), (0, -q * .4, 0)), .001, 1) for z in np.linspace(.105, .165, 6)]; p.tube([(q * .03, 0, .02), (q * .05, 0, .06)], .0045, 'chrome', 10, m=m)
        hose(p, [(s * .13, .045, -.09), (s * .13, .085, -.06), (s * .13, .07, -.01), (s * .13, .03, .02)], .006)
    return p

def air():
    p = Part('SM_Gear_Air'); p.box((.38, .5, .16), 'cooler_white', X((0, .27, .02)), .03, 4); p.box((.4, .05, .185), 'pipe_yellow', X((0, .4, .02)), .012, 3); p.box((.4, .05, .185), 'pipe_yellow', X((0, .1, .02)), .012, 3)
    for s in (-1, 1): m = X((s * .09, .06, -.13)); p.lathe([(.001, 0), (.05, 0), (.058, .01), (.058, .36), (.05, .395), (.03, .415), (.018, .42), (.018, .45), (.001, .452)], 'tank_blue', m, 30); [p.lathe([(.0585, y), (.061, y + .001), (.061, y + .022), (.0585, y + .023)], 'steel', m, 30) for y in (.09, .29)]; hose(p, [(s * .09, .5, -.13), (s * .1, .56, -.1), (s * .12, .56, -.02), (s * .12, .5, .02)], .008)
    m = X((0, .245, .102), (PI / 2, 0, 0)); p.lathe([(.06, -.005), (.066, 0), (.066, .014), (.058, .018), (.055, .012)], 'chrome', m, 40); p.disc(.056, 'gauge', m @ X((0, .008, 0)), 40, True); p.lathe([(.056, .012), (.03, .016), (.001, .017)], 'glass', m, 32); [p.lathe([(.001, .014), (.011, .013), (.014, .006), (.014, -.004)], g, X((x, .33, .1), (PI / 2, 0, 0)), 18) for x, g in ((-.13, 'glow_green'), (-.09, 'glow_yellow'))]; m = X((.12, .33, .1), (PI / 2, 0, 0)); p.lathe([(.001, .03), (.022, .03), (.026, .025), (.026, .01), (.012, .008), (.012, -.004)], 'jerry_red', m, 10); p.tube(bend([(-.09, .5, .02), (-.09, .58, .02), (.09, .58, .02), (.09, .5, .02)], .035), .012, 'rubber', 14, raw=True); return p

def thrusters():
    p = Part('SM_Gear_Thrusters')
    for s in (-1, 1):
        m = X((s * .13, .02, 0), (PI / 2, 0, 0)); p.lathe([(.078, -.04), (.084, -.052), (.096, -.05), (.102, -.03), (.101, .02), (.095, .042), (.088, .046), (.08, .036), (.076, 0), (.078, -.04)], 'pipe_yellow', m, 48); p.lathe([(.001, -.052), (.012, -.048), (.024, -.03), (.026, .02), (.018, .04), (.001, .046)], 'black', m, 24); [p.box((.056, .006, .012), 'black', m @ np.array(Matrix.Rotation(a, 4, 'Y')) @ X((.05, -.036, 0)), .002) for a in np.linspace(0, 2 * PI, 3, endpoint=False)]
        for a in np.linspace(0, 2 * PI, 5, endpoint=False):
            P = np.zeros((9, 9, 3)); uv = np.zeros((9, 9, 2)); b = np.array(Matrix.Rotation(a, 4, 'Y'))
            for i, rr in enumerate(np.linspace(.022, .073, 9)):
                tw = .95 - 9 * (rr - .022); w = .014 + .014 * math.sin((i / 8) * PI * .8)
                for j, q in enumerate(np.linspace(-1, 1, 9)): P[i, j] = (rr, q * w * math.sin(tw), q * w * math.cos(tw)); uv[i, j] = (rr, q * .03)
            p.grid(P, uv, 'chrome', m @ b); p.grid(P + [0, .0016, 0], uv, 'chrome', m @ b, flip=True)
        hose(p, [(s * .13, -.075, -.01), (s * .1, -.09, -.05), (s * .04, -.06, -.06), (0, .0, -.03)], .006)
    p.box((.1, .045, .05), 'black', X((0, .02, 0)), .008, 3); [p.screw((x, .044, 0), r=.006) for x in (-.03, .03)]; return p

def battery():
    p = Part('SM_Gear_Battery'); p.box((.5, .32, .29), 'metal_teal', X((0, .175, 0)), .018, 3); p.box((.53, .045, .32), 'black', X((0, .352, 0)), .012, 3); p.box((.53, .03, .32), 'black', X((0, .016, 0)), .01, 3); [p.box((.05, .3, .012), 'black', X((x, .175, z)), .003) for x in (-.2, .2) for z in (-.148, .148)]; [p.box((.03, .05, .014), 'steel', X((x, .335, .165)), .003) for x in (-.2, .2)]
    q = np.array([(.03, .1), (-.045, -.015), (-.005, -.015), (-.03, -.1), (.045, .02), (.005, .02)]); v = np.stack([q[:, 0], q[:, 1] + .18, np.full(6, .1465)], 1); p.add(v, [(0, 1, 2, 5), (2, 3, 4, 5)], q, 'mask_yellow')
    for s, c in ((1, 'jerry_red'), (-1, 'silicone')): p.lathe([(.03, 0), (.03, .02), (.024, .024), (.02, .024)], c, X((s * .15, .372, 0)), 24); p.lathe([(.02, 0), (.02, .04), (.016, .046), (.001, .047)], 'brass', X((s * .15, .372, 0)), 22); hose(p, [(s * .15, .41, .01), (s * .15, .44, .05), (s * .19, .4, .15), (s * .24, .25, .19), (s * .22, .06, .2)], .0095)
    [p.box((.03, .03, .03), 'steel', X((s * .245, .385, 0)), .005) for s in (-1, 1)]; p.tube(bend([(-.245, .38, 0), (-.245, .5, 0), (.245, .5, 0), (.245, .38, 0)], .06), .012, 'steel', 14, raw=True); p.tube([(-.08, .5, 0), (.08, .5, 0)], .02, 'rubber', 16); return p

def sonar():
    p = Part('SM_Gear_Sonar'); p.box((.36, .26, .13), 'pipe_yellow', X((0, .03, 0)), .022, 4); [p.box((.045, .045, .145), 'silicone', X((x, y, 0)), .014, 3) for x in (-.165, .165) for y in (-.08, .14)]; p.box((.27, .185, .02), 'black', X((-.03, .04, .062)), .008, 3); p.box((.245, .162, .004), 'silicone', X((-.03, .04, .0735)), .0015); m = X((-.03, .04, .0762), (PI / 2, 0, 0)); [p.ring(.024 * i, .0011, 'glow_green', m, 48, 6) for i in (1, 2, 3)]; [p.tube([(0, 0, -.074), (0, 0, .074)], .0007, 'glow_green', 6, m=m @ np.array(Matrix.Rotation(a, 4, 'Y'))) for a in (0, PI / 2)]; p.tube([(0, 0, 0), (.06, 0, -.04)], .0016, 'glow_green', 6, m=m); [p.ball(.0045, 'glow_red', X((x, y, .077)), 10) for x, y in ((-.075, .075), (.0, .01), (-.06, .0))]
    for i, y in enumerate((.1, .055, .01)): p.lathe([(.001, .014), (.012, .014), (.014, .011), (.014, 0)], 'black', X((.137, y, .064), (PI / 2, 0, 0)), 20); p.box((.002, .003, .012), 'cooler_white', X((.137, y + .007, .0785)), .0005, 1)
    p.box((.034, .018, .012), 'jerry_red', X((.137, -.04, .066)), .003); p.tube(bend([(-.11, .155, -.01), (-.11, .215, -.01), (.11, .215, -.01), (.11, .155, -.01)], .03), .011, 'rubber', 14, raw=True); hose(p, [(.18, -.04, 0), (.23, -.05, .01), (.26, -.095, .05), (.2, -.1, .13), (.08, -.1, .16)], .007); return p

def seal():
    p = Part('SM_Gear_Seal'); p.lathe([(.176, 0), (.224, 0), (.228, .005), (.228, .02), (.222, .026), (.214, .026), (.21, .034), (.19, .034), (.186, .026), (.178, .026), (.174, .02), (.174, .005), (.176, 0)], 'silicone', None, 72); p.ring(.2, .0065, 'jerry_red', X((0, .036, 0)), 72, 12); [p.box((.02, .006, .012), 'silicone', np.array(Matrix.Rotation(a, 4, 'Y')) @ X((.2, .038, 0)), .002) for a in np.linspace(0, 2 * PI, 4, endpoint=False)]; return p

def flood():
    p = Part('SM_Gear_Flood'); p.box((.44, .04, .035), 'pipe_yellow', X((0, -.045, -.03)), .006, 3); [p.screw((x, -.0245, -.03), r=.006) for x in (-.2, -.07, .07, .2)]
    for x in (-.14, 0, .14):
        m = X((x, .03, .0), (PI / 2, 0, 0)); p.lathe([(.001, -.055), (.03, -.055), (.036, -.048), (.04, -.02), (.058, .03), (.062, .036), (.062, .066), (.058, .07), (.052, .068), (.052, .06)], 'black', m, 36); [p.lathe([(.044 + .012 * i / 5, -.03 + i * .009), (.052 + .012 * i / 5, -.029 + i * .009), (.052 + .012 * i / 5, -.026 + i * .009), (.044 + .012 * i / 5, -.025 + i * .009)], 'black', m, 32) for i in range(5)]; p.lathe([(.052, .06), (.036, .04), (.012, .03), (.001, .03)], 'chrome', m, 30); [p.lathe([(.001, .008), (.006, .007), (.008, .002), (.008, -.002)], 'glow_white', m @ X((.022 * math.cos(a) * k, .036, .022 * math.sin(a) * k)), 10) for a, k in [(0, 0)] + [(b, 1) for b in np.linspace(0, 2 * PI, 6, endpoint=False)]]; p.lathe([(.052, .062), (.03, .065), (.001, .066)], 'glass', m, 32); [p.box((.006, .075, .02), 'steel', X((x + s * .066, .0, 0)), .002) for s in (-1, 1)]; [p.lathe([(.001, .01), (.011, .009), (.012, 0)], 'steel', X((x + s * .068, .03, 0), (0, 0, -s * PI / 2)), 8) for s in (-1, 1)]
    hose(p, [(-.14, .03, -.055), (-.13, .05, -.09), (-.05, .02, -.1), (.02, -.03, -.09), (.05, -.045, -.05)], .006); return p
ALL = dict(mask=mask, tank=tank, fins=fins, lamp=lamp, dome=dome, claws=claws, air=air, thrusters=thrusters, battery=battery, sonar=sonar, seal=seal, flood=flood)
AT = dict(mask=(-1.95, .7, 0), fins=(-1.35, .06, 0), lamp=(-.75, .12, 0), tank=(-.25, 0, .1), dome=(.35, .08, 0), claws=(.85, .07, 0), air=(-1.6, 0, 1.2), thrusters=(-.95, .11, 1.2), battery=(-.25, 0, 1.2), sonar=(.45, .11, 1.2), seal=(1.0, 0, 1.2), flood=(1.4, .07, 0))
if __name__ == '__main__':
    reset()
    for k, f in ALL.items(): o = f().make(); print(k, sum(len(q.vertices) - 2 for q in o.data.polygons), 'triangles', [round(x, 3) for x in o.dimensions])
    bpy.ops.wm.save_as_mainfile(filepath='/home/user/blend/gear.blend')
