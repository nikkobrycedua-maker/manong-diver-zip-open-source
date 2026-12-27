# The shape of Sam as one function: how far is a point from his skin (in centimetres, below 0 is inside).
# x: his left, y: up, z: the way he looks. He stands square, with his mouth a little open, so that the jaw can close.
import numpy as np
from scipy.interpolate import PchipInterpolator
F = np.float32
def L(p): return np.sqrt((p * p).sum(-1))
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def rot(ax, a): # degrees
    a = np.radians(a); c, s = np.cos(a), np.sin(a)
    return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax], F)
def ell(p, c, r, R=None):
    q = p - np.array(c, F)
    if R is not None: q = q @ R
    r = np.array(r, F); k0 = L(q / r); k1 = L(q / (r * r)); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def cone(p, a, b, r1, r2): # a rounded cone from a to b
    a = np.array(a, F); b = np.array(b, F); u = b - a; l = float(np.sqrt(u @ u)); u = u / l; q = p - a; y = q @ u; x = L(q - y[..., None] * u); s = (r1 - r2) / l; c = np.sqrt(1 - s * s)
    t = np.clip(y + x * s / c, 0, l).astype(F); return (np.sqrt(x * x + (y - t) ** 2) - (r1 + (r2 - r1) * t / l) * 1.0).astype(F)
# the trunk: z, middle, half width, half height
TR = np.array([[-18.9, 20.4, .3, .3], [-18.2, 20.3, 2.2, 2.6], [-16, 19.7, 4.2, 5.3], [-12, 19.4, 5.0, 6.3], [-7, 19.4, 5.0, 6.2], [-2, 19.0, 5.2, 6.5], [4, 18.8, 5.4, 6.8], [8.5, 19.2, 5.2, 6.6], [11.5, 20.2, 4.2, 5.4], [13.4, 21.0, 2.6, 3.4], [14.6, 21.4, .3, .4]])
tr = [PchipInterpolator(TR[:, 0], TR[:, i]) for i in (1, 2, 3)]
def trunk(p):
    z = np.clip(p[..., 2], TR[0, 0], TR[-1, 0]); yc, a, b = [t(z).astype(F) for t in tr]; x, y = p[..., 0], p[..., 1] - yc
    up = np.where(y > 0, .93, 1.0) # the back is a little flatter than the belly
    b = b * up; k = np.sqrt((x / a) ** 2 + (y / b) ** 2); d = (k - 1) * np.minimum(a, b); s = np.sqrt((x / (a * a)) ** 2 + (y / (b * b)) ** 2); d2 = k * (k - 1) / np.maximum(s, 1e-5); d = np.where(k > .4, d2, d); out = np.abs(p[..., 2] - z); return np.where(out > 0, np.sqrt(np.maximum(d, 0) ** 2 + out ** 2), d * .9).astype(F)
HEAD = np.array([0, 28.2, 17.0], F); HS = 1.12; JAW = np.array([0, -1.15, 2.5], F); OPEN = 17.0
EYE = np.array([1.80, 1.0, 4.70], F); ER = .97
def mir(p): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q
def jaw_shape(q): # q: from the head, mirrored, with the mouth closed
    d = cone(q, (1.75, -1.7, 2.5), (.42, -2.12, 5.45), 1.05, .76); d = smin(d, ell(q, (0, -2.12, 5.62), (1.02, .74, .95)), .5); return smin(d, ell(q, (0, -1.95, 3.8), (1.5, .8, 2.0)), .8)
def cavity(h): R = rot('x', 9); return ell(h, (0, -1.72, 4.85), (1.5, .42, 2.15), R)
def head(p):
    h = (p - HEAD) / HS; q = mir(h)
    d = ell(q, (0, 1.35, 1.5), (3.45, 3.1, 3.75)); d = smin(d, ell(q, (0, 1.75, 3.5), (2.5, 1.95, 2.1)), 1.0)
    d = smin(d, ell(q, (2.35, -.35, 2.8), (1.9, 2.15, 2.35)), 1.1); d = smin(d, ell(q, (2.55, .75, 3.3), (1.0, 1.35, 1.75)), .8); d = smin(d, ell(q, (1.55, 2.2, 4.0), (1.3, .75, 1.3)), 1.0)
    d = smin(d, cone(q, (0, 1.1, 4.45), (0, -.2, 6.3), 1.3, .9), .8)
    d = smin(d, ell(q, (.96, -1.18, 5.98), (1.26, .90, 1.08)), .45) # whisker pads
    d = smin(d, ell(q, (1.95, -.75, 4.6), (1.1, 1.15, 1.6)), .8)
    d = smin(d, ell(q, (0, -.52, 6.86), (.74, .46, .42)), .2) # the nose
    # the lower jaw, turned open
    j = (h - JAW) @ rot('x', OPEN).T.T + JAW; dj = jaw_shape(mir(j)); k = .12 + .9 * np.clip((4.9 - h[..., 2]) / 2.2, 0, 1); d = smin(d, dj, k)
    d = smax(d, -cavity(h), .12)
    d = smax(d, -cone(q, (0, -.98, 7.42), (0, -1.75, 7.1), .10, .10), .16) # the line under the nose
    d = smax(d, -ell(q, (.40, -.58, 7.24), (.19, .13, .3), rot('z', -28)), .06) # nostrils
    # room for the eyes
    d = smax(d, -(L(q - EYE) - (ER + .02)), .10)
    return d * HS
def leg_front(q):
    d = ell(q, (3.35, 19.3, 9.8), (2.1, 5.3, 3.9), rot('x', -16)); d = smin(d, cone(q, (3.35, 17.6, 11.6), (3.45, 12.9, 8.3), 2.5, 1.9), 1.2)
    d = smin(d, cone(q, (3.45, 12.9, 8.3), (3.15, 5.0, 9.7), 1.85, 1.18), .8); d = smin(d, cone(q, (3.15, 5.0, 9.7), (3.15, 1.9, 10.4), 1.22, 1.3), .5); return paw(q, d, 3.15, 11.0, 1.12)
def paw(q, d, x, z, s):
    d = smin(d, ell(q, (x, 1.35, z), (1.62 * s, 1.28, 1.95)), .5)
    for dx, dz in ((-1.12, 1.15), (-.40, 1.75), (.40, 1.75), (1.12, 1.15)): d = smin(d, ell(q, (x + dx * s, .86, z + dz), (.60 * s, .80, 1.02)), .13)
    return smax(d, .06 - q[..., 1], .25)
def leg_back(q):
    d = ell(q, (3.35, 16.8, -11.8), (2.25, 6.0, 4.9), rot('x', 14)); d = smin(d, cone(q, (3.6, 13.0, -9.2), (3.4, 6.9, -15.3), 2.5, 1.15), 1.2)
    d = smin(d, ell(q, (3.4, 7.0, -15.9), (.85, .95, .85)), .5); d = smin(d, cone(q, (3.4, 6.7, -15.4), (3.4, 1.8, -13.6), 1.08, 1.12), .5); return paw(q, d, 3.4, -12.7, 1.06)
TAIL = [(0, 22.4, -17.4), (0, 21.2, -20.8), (0, 19.8, -24.1), (0, 18.5, -27.5), (0, 17.5, -31.0), (0, 16.8, -34.5), (0, 16.4, -38.0), (0, 16.2, -41.5), (0, 16.2, -45.0)]
def tail(p):
    r = [1.5, 1.2, 1.08, 1.02, .98, .95, .92, .88, .68]; d = None
    for i in range(8): e = cone(p, TAIL[i], TAIL[i + 1], r[i], r[i + 1]); d = e if d is None else smin(d, e, .25)
    return d
def near(p, c, r, f): # a part is only worked out for the points around it
    l = L(p - np.array(c, F)) - r; o = np.maximum(l, 3).astype(F); m = l < 3
    if m.any(): o[m] = f(p[m])
    return o
def neck(p): return smin(cone(p, (0, 22.2, 11.0), (0, 27.6, 16.0), 4.6, 3.5), ell(p, (0, 20.6, 12.0), (3.9, 4.6, 3.3)), 1.6)
def cat(p):
    p = p.astype(F); q = mir(p); b = near(p, (0, 20, -1.5), 18.5, trunk)
    b = smin(b, near(p, (0, 23.5, 13), 10.5, neck), 2.2); b = smin(b, near(q, (3.3, 12.5, 10), 13, leg_front), 1.1); b = smin(b, near(q, (3.4, 11.5, -12.5), 13, leg_back), 1.1); b = smin(b, near(p, (0, 18.5, -31), 15, tail), 1.2)
    return smin(b, near(p, (0, 29.3, 20.5), 8.6, head), 1.3 * np.clip((20.5 - p[..., 2]) / 3, .15, 1)).astype(F)
def grad(f, p, e=.03):
    k = np.array([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], F); g = sum(k[i] * f(p + k[i] * e)[..., None] for i in range(4)); return g / np.maximum(L(g)[..., None], 1e-9)
