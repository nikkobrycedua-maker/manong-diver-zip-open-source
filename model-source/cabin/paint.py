"""Every surface inside the submarine, made with maths alone. All of them tile. NAME_c.jpg: colour. NAME_d.jpg: relief to the right and up in red and green, roughness in blue."""
import sys; sys.path[:0] = ['./blend']
import numpy as np, os
from tex import noise, fbm, S, mix, C
from PIL import Image, ImageDraw
from scipy import ndimage as nd, spatial as sp
from concurrent.futures import ProcessPoolExecutor
N = 1024; O = './cab5/tex/'; g = lambda a, s: nd.gaussian_filter(a, s, mode='wrap')
def save(name, c, h, rough, k=1.): # h: height in pixels
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * k; l = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1); d = np.stack([-gx * l * .5 + .5, gy * l * .5 + .5, np.broadcast_to(rough, h.shape)], -1)
    if c.ndim == 2: c = np.repeat(c[..., None], 3, 2)
    for s, a, q in (('c', c, 86), ('d', d, 82)): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{O}{name}_{s}.jpg', quality=q, subsampling=0 if s == 'd' else 2)
def lines(n, seed, L=(40, 260), w=1, ang=None, spread=3.2, K=2): # thin scratches that run over the edges
    R = np.random.default_rng(seed); im = Image.new('L', (N * K, N * K), 0); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y = R.uniform(0, N, 2); a = R.uniform(0, spread) if ang is None else ang + R.normal(0, spread); l = R.uniform(*L); b = R.normal(0, .12); v = int(R.uniform(70, 255)); p = [(x + np.cos(a + b * t) * l * t, y + np.sin(a + b * t) * l * t) for t in np.linspace(0, 1, 8)]
        for ox in (-N, 0, N):
            for oy in (-N, 0, N): d.line([((u + ox) * K, (q + oy) * K) for u, q in p], fill=v, width=w)
    return np.asarray(im.resize((N, N), Image.LANCZOS), np.float32) / 255
def cells(n, seed): # distance to the nearest and second nearest of n points, and which one it is
    R = np.random.default_rng(seed); p = R.uniform(0, N, (n, 2)); q = np.concatenate([p + [a * N, b * N] for a in (-1, 0, 1) for b in (-1, 0, 1)]); y, x = np.mgrid[0:N, 0:N]; d, i = sp.cKDTree(q).query(np.stack([x, y], -1).reshape(-1, 2) + .5, k=2, workers=1); return d[:, 0].reshape(N, N).astype(np.float32), d[:, 1].reshape(N, N).astype(np.float32), (i[:, 0] % n).reshape(N, N)
def paint(): # enamel on steel: a little orange peel, scuffs, a few chips. Light grey, so that the model can give it any colour. 1 m
    peel = noise(N, 9, 9, 1) * .5 + noise(N, 4, 4, 2) * .25; big = fbm(N, 420, 420, 3); mid = fbm(N, 90, 90, 4); run = noise(N, 14, 260, 5); sc = lines(70, 6, (20, 150)); fine = lines(700, 7, (10, 80)); chip = S(3.05, 3.25, fbm(N, 26, 26, 8, 3)) ; ring = np.clip(g(chip, 1.6) * 2 - chip, 0, 1)
    c = .90 + .016 * big + .012 * mid - .020 * S(.6, 2.4, run) - .05 * sc - .012 * fine; c = np.repeat(c[..., None], 3, 2) * (1 - .05 * S(.3, 2.2, big + .5 * mid)[..., None] * np.array([.3, .7, 1.4])); c = mix(c, np.array([.30, .25, .21]), chip * .92); c = c * (1 - .25 * ring)[..., None]
    save('paint', c, .55 * peel - 3.2 * g(chip, .8) - .7 * sc, .40 + .05 * mid + .10 * S(.2, 2, big) + .16 * sc + .05 * fine + .35 * chip, .55)
def lining(): # painted insulation: thick soft paint, rolled on, with fibres under it. 1.2 m
    r = noise(N, 6, 6, 11) * .7 + noise(N, 14, 14, 12) * .9 + noise(N, 3, 3, 13) * .22; big = fbm(N, 460, 460, 14); mid = fbm(N, 70, 70, 15); drip = S(.9, 2.8, noise(N, 9, 330, 16) + .5 * noise(N, 300, 300, 17)); sm = S(1.1, 2.8, fbm(N, 130, 60, 18)); pin = S(2.9, 3.4, noise(N, 5, 5, 19))
    c = np.repeat((.90 + .018 * big + .014 * mid + .010 * r)[..., None], 3, 2); c = mix(c, np.array([.70, .63, .50]), .16 * drip); c = mix(c, np.array([.50, .47, .42]), .16 * sm); c = c * (1 - .35 * pin)[..., None]; save('lining', c, 1.15 * r - 1.6 * pin, .60 + .05 * mid + .08 * drip - .10 * sm, .6)
def steel(): # brushed steel. The grain runs across. .6 m
    f = noise(N, 300, 1.4, 21) * .6 + noise(N, 120, 1.1, 22) * .5 + noise(N, 40, 1.0, 23) * .3; big = fbm(N, 300, 200, 24); sc = lines(130, 25, (30, 260)); wipe = S(.5, 2.4, fbm(N, 180, 90, 26)); water = np.zeros((N, N), np.float32)
    d1, d2, i = cells(60, 27); rr = np.random.default_rng(28).uniform(6, 26, 60)[i]; water = np.exp(-((d1 - rr) / 1.3) ** 2) * (rr > 14)
    c = np.repeat((.62 + .022 * f + .018 * big + .06 * sc - .02 * wipe + .03 * water)[..., None], 3, 2) * np.array([1., 1.005, 1.012]); save('steel', c, .30 * f - .6 * sc, .34 + .035 * f + .07 * big * .6 + .10 * wipe + .12 * water + .06 * sc, .5)
def tread(): # tread plate: raised lozenges, bright where shoes pass, dark dirt between them. .36 m, 10 by 10
    q = 10; y, x = np.mgrid[0:N, 0:N].astype(np.float32) + .5; P = N / q; i, j = (x // P).astype(int), (y // P).astype(int); u, v = (x % P) / P - .5, (y % P) / P - .5; s = np.where((i + j) % 2 == 0, 1, -1); a, b = (u + s * v) * .7071, (u - s * v) * .7071; e = np.abs(a / .56) ** 2.0 + np.abs(b / .135) ** 1.6; top = S(1.12, .52, e); near = g(top, 5)
    big = fbm(N, 340, 340, 31); mid = fbm(N, 60, 60, 32); f = noise(N, 3, 3, 33); sc = lines(420, 34, (15, 150)); dirt = np.clip((near - top) * 1.5, 0, 1) * (1.0 + .35 * mid) + .25 * S(-.2, 2.2, big + .6 * mid)
    c = np.repeat((.50 + .15 * top + .022 * f + .02 * big + .10 * sc * (.4 + top))[..., None], 3, 2); c = mix(c, np.array([.15, .135, .115]), np.clip(dirt, 0, 1) * .80); save('tread', c, 5.2 * top + .25 * f - .5 * sc, np.clip(.46 - .12 * top * S(-1, 1.2, big) + .30 * np.clip(dirt, 0, 1) + .03 * f, .2, 1), .8)
def rubber(): # a mat with round studs, dust between them. .3 m, 12 by 12
    q = 12; y, x = np.mgrid[0:N, 0:N].astype(np.float32) + .5; P = N / q; d = np.hypot((x % P) - P / 2, (y % P) - P / 2) / P; top = S(.385, .315, d); near = g(top, 6); big = fbm(N, 330, 330, 41); mid = fbm(N, 55, 55, 42); f = noise(N, 2.4, 2.4, 43); sc = lines(260, 44, (10, 70)); dust = np.clip((near - top * .9) * 1.4, 0, 1) * (.8 + .35 * big) + .20 * S(0, 2, big + mid * .6)
    c = np.repeat((.062 + .012 * f * .5 + .03 * top + .028 * sc)[..., None], 3, 2); c = mix(c, np.array([.34, .31, .26]), np.clip(dust, 0, 1) * .42); save('rubber', c, 4.2 * top + .35 * f, np.clip(.74 - .12 * top + .16 * np.clip(dust, 0, 1) + .03 * f, 0, 1), .8)
def leather(): # soft grain with creases, shiny where people sit. .4 m
    d1, d2, i = cells(5200, 51); e = S(0, 4.2, d2 - d1); big = fbm(N, 260, 260, 52); mid = fbm(N, 50, 50, 53); cr = np.exp(-(np.abs(fbm(N, 150, 70, 54, 4)) / .045) ** 1.2) * S(-.2, 1.2, big); v = np.random.default_rng(55).normal(0, 1, 5200)[i]
    c = np.repeat((.80 + .012 * g(v.astype(np.float32), 1) + .03 * big + .02 * mid - .11 * (1 - e) - .10 * cr)[..., None], 3, 2); c = mix(c, np.array([1., .93, .84]), .22 * S(1.2, 2.6, fbm(N, 70, 70, 56))); save('leather', c, 2.3 * e + .5 * noise(N, 60, 60, 57) - 2.6 * g(cr, 1), np.clip(.50 + .10 * (1 - e) - .09 * S(0, 1.6, big) + .05 * mid * .6 + .1 * cr, 0, 1), .75)
def plastic(): # moulded plastic and crackle paint: a fine pebbled face. .25 m
    d1, d2, i = cells(16000, 61); e = S(0, 3.0, d2 - d1); big = fbm(N, 300, 300, 62); mid = fbm(N, 60, 60, 63); sm = S(.9, 2.4, fbm(N, 120, 70, 64)); sc = lines(110, 65, (15, 90)); dust = S(.8, 3.2, noise(N, 1.7, 1.7, 66)) * .5
    c = np.repeat((.84 + .03 * big + .02 * mid - .06 * (1 - e) + .07 * sc + .06 * dust)[..., None], 3, 2); save('plastic', c, 1.3 * e, np.clip(.56 + .05 * mid - .14 * sm + .08 * dust + .06 * sc, 0, 1), .6)
def weave(): # woven strap and cloth. .06 m
    q = 24; y, x = np.mgrid[0:N, 0:N].astype(np.float32) + .5; P = N / q; a, b = x / P, y / P; o = (np.floor(a) + np.floor(b)) % 2; h1 = np.sqrt(np.clip(1 - ((a % 1) * 2 - 1) ** 2 * .9, 0, 1)); h2 = np.sqrt(np.clip(1 - ((b % 1) * 2 - 1) ** 2 * .9, 0, 1)); h = np.where(o > 0, h1 * (.62 + .38 * h2), h2 * (.62 + .38 * h1)); f = noise(N, 26, 2.2, 71) * (o < 1) + noise(N, 2.2, 26, 72) * (o > 0); big = fbm(N, 300, 300, 73)
    c = np.repeat((.50 + .42 * h + .05 * f + .03 * big)[..., None], 3, 2); save('weave', c, 9 * h + .8 * f, np.clip(.86 - .10 * h + .03 * f, 0, 1), .55)
ALL = (paint, lining, steel, tread, rubber, leather, plastic, weave)
def one(f): f(); return f.__name__
if __name__ == '__main__':
    want = [f for f in ALL if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]]
    with ProcessPoolExecutor(4) as ex: print(list(ex.map(one, want)))
    os.system('ls -la ' + O)
