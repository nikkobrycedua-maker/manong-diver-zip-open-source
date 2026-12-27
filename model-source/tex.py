"""Makes every texture for the boat and gear with maths alone: colour (_c), normal (_n, OpenGL), and AO/roughness/metal (_r). All of them tile."""
import numpy as np, os
from scipy import ndimage as nd
from PIL import Image, ImageDraw, ImageFont
from concurrent.futures import ProcessPoolExecutor
O = '/home/user/blend/tex'

def noise(n, sx, sy, seed, m=None):
    """smooth noise that tiles; sx and sy are the blob sizes in pixels"""
    m = m or n; r = np.random.default_rng(seed).standard_normal((m, n)).astype(np.float32)
    fx, fy = np.fft.rfftfreq(n), np.fft.fftfreq(m)[:, None]
    f = np.fft.irfft2(np.fft.rfft2(r) * np.exp(-2 * np.pi ** 2 * ((fx * sx * .4) ** 2 + (fy * sy * .4) ** 2)), s=(m, n)).astype(np.float32)
    return (f - f.mean()) / (f.std() + 1e-9)
def fbm(n, sx, sy, seed, o=4, m=None):
    a = sum(noise(n, sx / 2 ** i, sy / 2 ** i, seed + i, m) * .5 ** i for i in range(o)); return a / a.std()
def S(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t[..., None]
def C(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)
def save(name, c, h, rough, metal=0., ao=None, k=1.):
    """h is height in pixels"""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * k
    l = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1); nrm = np.stack([-gx * l, gy * l, l], -1) * .5 + .5
    if ao is None: ao = np.clip(1 + (h - nd.gaussian_filter(h, 6, mode='wrap')) * .16 * k, .45, 1)
    orm = np.stack([np.broadcast_to(ao, h.shape), np.broadcast_to(rough, h.shape), np.broadcast_to(np.float32(metal), h.shape)], -1)
    for s, a in (('c', c), ('n', nrm), ('r', orm)): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{O}/{name}_{s}.jpg', quality=90, subsampling=0)

def grain(n, m, seed):
    """long wood grain along x: returns light/dark rings, fine fibres, pores"""
    y = np.arange(m, dtype=np.float32)[:, None] / m; w = fbm(n, n * .5, m * .10, seed, 3, m) * .035 + fbm(n, n * .12, m * .03, seed + 9, 2, m) * .006
    ring = .5 + .5 * np.sin(2 * np.pi * (y + w) * 26); fib = noise(n, n * .09, 1.6, seed + 20, m); pore = S(1.5, 2.6, noise(n, n * .03, 1.3, seed + 30, m)); return ring, fib, pore

def planks(name, tones, seed, wear=.5, n=2048, rows=8):
    """rows of planks stacked in v, each one its own board, so every board on the boat can look different"""
    m = n // rows; c = np.zeros((n, n, 3), np.float32); h = np.zeros((n, n), np.float32); r = np.zeros((n, n), np.float32)
    for i in range(rows):
        s = slice(i * m, (i + 1) * m); ring, fib, pore = grain(n, m, seed + i * 50); g = np.random.default_rng(seed + i); a, b = C(tones[i % len(tones)][0]), C(tones[i % len(tones)][1])
        k = np.clip(.5 + .34 * (ring - .5) * 2 * .7 + .16 * fib, 0, 1); q = mix(b, a, k) * (1 + .05 * fbm(n, 300, 60, seed + i + 7, 3, m))[..., None]; hh = 1.1 * ring + .75 * fib - 3.2 * pore
        yy, xx = np.mgrid[0:m, 0:n]
        for _ in range(g.integers(0, 3)): # knots
            kx, ky, kr = g.uniform(0, n), g.uniform(.25, .75) * m, g.uniform(9, 19); dx = (xx - kx + n / 2) % n - n / 2; d = np.sqrt((dx / 1.7) ** 2 + (yy - ky) ** 2) / kr; t = 1 - S(.75, 1.25, d); q = mix(q, b * .45 * (1 + .25 * np.sin(d * 14))[..., None], t * .9); hh = hh - 2.5 * t
        crack = S(2.35, 2.7, noise(n, n * .12, 2.2, seed + i + 77, m)); q = q * (1 - .62 * crack)[..., None]; hh = hh - 5 * crack
        e = np.minimum(yy, m - 1 - yy) / m; edge = 1 - S(0, .10, e + .02 * fbm(n, 90, 8, seed + i + 5, 2, m)); worn = np.clip(S(.0, 1.9, fbm(n, 420, 70, seed + i + 60, 4, m)) * wear + .28 * edge * wear, 0, 1)
        gy = q.mean(-1, keepdims=True) * np.array([1.06, 1.03, .98]); q = q + (gy * 1.12 - q) * (worn * .7)[..., None]; q = q * (1 - .3 * edge)[..., None]; c[s], h[s], r[s] = q, hh, .56 + .22 * worn + .05 * fib - .06 * ring
    save(name, c, h, np.clip(r, .3, .95), k=.55)

def paint(name, col, seed, wood=('8a6238', '5e3f22'), chip=1.9, n=1024, gloss=.34, metal=False):
    """paint over wood (or steel), chipped, scratched and stained by salt"""
    ring, fib, pore = grain(n, n, seed); big = fbm(n, 150, 60, seed + 1, 5); ch = S(chip, chip + .12, big + .38 * fbm(n, 24, 9, seed + 2, 4)); near = S(chip - .5, chip, big + .38 * fbm(n, 24, 9, seed + 2, 4))
    base = np.broadcast_to(C(col), (n, n, 3)) * (1 + .035 * fbm(n, 240, 240, seed + 3, 4) + .016 * fib)[..., None]; under = mix(C(wood[1]), C(wood[0]), np.clip(.5 + .35 * (ring - .5) * 1.4 + .16 * fib, 0, 1)) if not metal else mix(C('6d3a1e'), C('8f5a34'), S(-1, 1, fbm(n, 20, 20, seed + 4, 4)))
    fade = S(.2, 2.4, fbm(n, 90, 400, seed + 5, 4)); q = mix(base, base * .82 + .14, fade * .5); stain = S(.9, 2.6, fbm(n, 26, 330, seed + 6, 4)); q = q * (1 - .24 * stain)[..., None] * np.array([1, .985, .95]) ** stain[..., None]; q = mix(q, q * .72, near * .45); q = mix(q, under, ch)
    brush = noise(n, n * .1, 3.2, seed + 8) if not metal else fbm(n, 5, 5, seed + 8, 2) * .7; h = (1 - ch) * (2.1 + .16 * brush) + ch * (.4 * fib + .5 * ring) - .9 * (1 - ch) * S(2.1, 2.9, noise(n, 130, 1.5, seed + 9)); save(name, q, h, np.clip(gloss + .16 * fade + .22 * stain + .38 * ch + .05 * fbm(n, 60, 60, seed + 10, 3), .15, .95), k=.8)

def bamboo(n=1024, seed=5):
    """u runs along the cane; one joint per tile"""
    x = np.arange(n, dtype=np.float32)[None] / n; ring, fib, pore = grain(n, n, seed); d = np.abs((x - .5)); node = np.exp(-(d / .012) ** 2); dark = np.exp(-(d / .05) ** 2); b = fbm(n, 220, 90, seed + 2, 4)
    q = mix(C('c79f55'), C('e3c988'), np.clip(.5 + .2 * b + .13 * fib, 0, 1)); q = mix(q, C('9aa05a'), S(1.0, 2.6, fbm(n, 260, 120, seed + 3, 3)) * .5); spots = S(1.95, 2.5, fbm(n, 16, 9, seed + 4, 3)); q = mix(q, C('6b4a22'), np.clip(spots * .7 + np.broadcast_to(dark, (n, n)) * .42 + np.broadcast_to(node, (n, n)) * .35, 0, 1)); save('bamboo', q, .35 * fib - .6 * spots + 5 * np.exp(-((x - .488) / .006) ** 2) + 4 * np.exp(-((x - .512) / .006) ** 2) - 3 * np.exp(-((x - .5) / .004) ** 2) + np.zeros((n, 1), np.float32), np.clip(.4 + .14 * S(-1, 2, b) + .2 * spots, 0, 1), k=.6)

def simple(kind):
    n = 1024
    if kind == 'rubber': s = 11; f = fbm(n, 3, 3, s, 2); d = S(.3, 2.2, fbm(n, 130, 130, s + 5, 5)); save('rubber', mix(np.broadcast_to(C('15181a'), (n, n, 3)), C('4a4a45'), d * .42), .5 * f, np.clip(.62 + .2 * d + .03 * f, 0, 1), k=.35)
    if kind == 'steel': s = 21; f = noise(n, 160, 1.2, s); p = fbm(n, 70, 70, s + 3, 5); ru = S(2.2, 2.9, p + .4 * fbm(n, 9, 9, s + 4, 3)); save('steel', mix(np.broadcast_to(C('b9bec0'), (n, n, 3)) * (1 + .035 * f + .03 * p)[..., None], C('74452a'), ru * .85), .22 * f + .8 * ru * fbm(n, 5, 5, s + 7, 2), np.clip(.3 + .06 * p + .05 * f + .5 * ru, .12, 1), metal=1 - ru)
    if kind == 'brass': s = 31; f = noise(n, 160, 1.2, s); p = S(0, 2.4, fbm(n, 60, 60, s + 3, 5)); save('brass', mix(np.broadcast_to(C('d2a55a'), (n, n, 3)) * (1 + .03 * f)[..., None], C('6e5a34'), p * .6), .2 * f, np.clip(.24 + .3 * p, 0, 1), metal=1.)
    if kind == 'neoprene':
        y, x = np.mgrid[0:n, 0:n].astype(np.float32); p = 2 * np.pi * 128 / n; w = np.sin(x * p) * np.sin(y * p * .5) + .5 * np.sin((x + y) * p * .5); f = fbm(n, 90, 90, 41, 4); save('neoprene', np.broadcast_to(C('23282b'), (n, n, 3)) * (1 + .12 * w + .06 * f)[..., None], .5 * w, np.clip(.78 + .05 * f, 0, 1), k=.5)
    if kind == 'webbing':
        y, x = np.mgrid[0:n, 0:n].astype(np.float32); p = 2 * np.pi * 64 / n; w = np.maximum(np.sin(x * p + np.sin(y * p * .5) * 1.4), np.sin(y * p)); save('webbing', np.broadcast_to(C('26292b'), (n, n, 3)) * (1 + .22 * w + .05 * fbm(n, 60, 60, 51, 3))[..., None], 1.6 * w, np.float32(.82) + 0 * w, k=.6)
    if kind == 'canvas':
        y, x = np.mgrid[0:n, 0:n].astype(np.float32); p = 2 * np.pi * 256 / n; w = np.sin(x * p) * np.sin(y * p); f = fbm(n, 200, 120, 61, 5); st = S(1.0, 2.6, fbm(n, 60, 260, 62, 4)); u = (x / n * 2) % 1; e = S(.0, .006, np.minimum(u, 1 - u)); blue = (((x / n * 2) % 2) < 1).astype(np.float32); q = mix(np.broadcast_to(C('efe9d8'), (n, n, 3)), C('1d6f9e'), blue); q = q * (1 + .05 * w + .035 * f)[..., None]; q = mix(q, q * .74 * np.array([1., .97, .9]), st * .6); q = q * (1 - .18 * (1 - e))[..., None]; save('canvas', q, .45 * w + 1.2 * (1 - e) + .5 * f, np.clip(.8 + .05 * f, 0, 1), k=.5)
    if kind.startswith('rope'):
        n = 512; y, x = np.mgrid[0:n, 0:n].astype(np.float32) / n; tw = (x * 4 + y * 3) % 1; h = np.sqrt(np.clip(1 - (tw * 2 - 1) ** 2, 0, 1)); fibre = np.sin(2 * np.pi * ((x * 4 + y * 3) * 7 + (x * 40 - y * 10) * .5)); f = fbm(n, 60, 60, 71, 4); base = {'rope': 'cbb98d', 'rope_blue': '2c6fb0', 'rope_orange': 'd9702a', 'rope_white': 'e6e2d4'}[kind]; q = np.broadcast_to(C(base), (n, n, 3)) * (.42 + .6 * h + .09 * fibre + .06 * f)[..., None]; save(kind, q, 10 * h + .7 * fibre, np.float32(.84) + 0 * h, k=.7)

def plain(name, col, rough, seed, scr=1., n=512, metal=0.):
    f = fbm(n, 60, 60, seed, 4); s = S(2.0, 2.7, noise(n, 90, 1.2, seed + 3)) + S(2.0, 2.7, noise(n, 1.2, 60, seed + 4)); d = S(.5, 2.4, fbm(n, 120, 120, seed + 5, 5)); q = np.broadcast_to(C(col), (n, n, 3)) * (1 + .025 * f)[..., None]; q = mix(q, q * .7 + .12, np.clip(.5 * s * scr, 0, .6)); q = mix(q, q * .74, d * .45); save(name, q, -.5 * s * scr + .08 * fbm(n, 3, 3, seed + 8, 2), np.clip(rough + .22 * s * scr + .16 * d + .03 * f, .05, 1), metal=metal, k=.6)

def labels():
    """the painted name, tank label and gauge face, one image each"""
    F = lambda s: ImageFont.truetype('/home/user/blend/font/Bungee.ttf', s)
    im = Image.new('RGBA', (1024, 200), (255, 212, 58, 0)); d = ImageDraw.Draw(im); d.text((517, 108), 'MANONG', font=F(150), anchor='mm', fill=(160, 32, 26, 255), stroke_width=13, stroke_fill=(160, 32, 26, 255)); d.text((512, 102), 'MANONG', font=F(150), anchor='mm', fill=(255, 212, 58, 255)); a = np.asarray(im).astype(np.float32); w = S(2.5, 2.7, fbm(1024, 22, 14, 81, 5, 1024)[:200]); a[..., 3] *= 1 - w; Image.fromarray(a.astype(np.uint8)).save(f'{O}/name_c.png')
    n = 512; im = Image.new('RGB', (n, n), (236, 238, 230)); d = ImageDraw.Draw(im); c = n / 2
    d.pieslice((30, 30, n - 30, n - 30), 135, 189, fill=(205, 48, 38)); d.ellipse((66, 66, n - 66, n - 66), fill=(236, 238, 230))
    for i in range(0, 61): t = np.radians(135 + i * 4.5); r0 = 226; r1 = 180 if i % 10 == 0 else 202 if i % 5 == 0 else 212; d.line([c + r0 * np.cos(t), c + r0 * np.sin(t), c + r1 * np.cos(t), c + r1 * np.sin(t)], fill=(20, 24, 26), width=7 if i % 10 == 0 else 3)
    for i in range(0, 7): t = np.radians(135 + i * 45); d.text((c + 146 * np.cos(t), c + 146 * np.sin(t)), str(i * 50), font=F(36), anchor='mm', fill=(20, 24, 26))
    t = np.radians(135 + 41 * 4.5); d.line([c - 40 * np.cos(t), c - 40 * np.sin(t), c + 176 * np.cos(t), c + 176 * np.sin(t)], fill=(190, 30, 24), width=11); d.ellipse((c - 22, c - 22, c + 22, c + 22), fill=(20, 24, 26)); d.text((c, c + 96), 'BAR', font=F(34), anchor='mm', fill=(20, 24, 26)); im.save(f'{O}/gauge_c.jpg', quality=92)

JOBS = [(planks, 'deck', [('b98a58', '8a5d33'), ('a87a4b', '74502d'), ('c49a68', '966a3d'), ('9d7146', '6b4726'), ('b58d62', '805a36'), ('ad7c48', '7a4f2a'), ('bb9468', '8c6841'), ('a47d55', '704f30')], 100, .62), (planks, 'dark', [('6d4a2c', '40291a'), ('5e3f26', '382316'), ('775234', '472e1c'), ('654529', '3c2617')], 700, .3),
  (paint, 'white', 'e9e5d6', 200), (paint, 'teal', '137c86', 230), (paint, 'red', '9f2f27', 260), (paint, 'yellow', 'e0ae2a', 290), (paint, 'pipe_white', 'e8e6dc', 320, ('', ''), 2.0, 1024, .3, True), (paint, 'pipe_yellow', 'e3b02a', 350, ('', ''), 1.9, 1024, .3, True), (paint, 'tank_yellow', 'eab51e', 380, ('', ''), 2.45, 1024, .24, True), (paint, 'tank_blue', '2b6ea8', 410, ('', ''), 2.4, 1024, .26, True), (paint, 'tank_grey', 'c9ced0', 440, ('', ''), 2.4, 1024, .28, True), (paint, 'engine_green', '37604c', 470, ('', ''), 1.9, 1024, .36, True), (paint, 'metal_teal', '137c86', 480, ('', ''), 2.2, 1024, .34, True), (bamboo,), (labels,)] + \
  [(simple, k) for k in ('rubber', 'steel', 'brass', 'neoprene', 'webbing', 'canvas', 'rope', 'rope_blue', 'rope_orange', 'rope_white')] + \
  [(plain, 'black', '1c2023', .42, 501), (plain, 'orange', 'e8721c', .36, 511), (plain, 'fin_teal', '1296a0', .4, 521), (plain, 'cooler_blue', '2465a4', .42, 531), (plain, 'cooler_white', 'ebe9e0', .42, 541), (plain, 'mask_yellow', 'efbb22', .3, 551, .4), (plain, 'silicone', '16191c', .3, 561, .2), (plain, 'jerry_red', 'b52a22', .42, 571), (plain, 'chrome', 'd6dadb', .12, 581, .5, 512, 1.)]
def go(j): j[0](*j[1:]); return j[1] if len(j) > 1 else j[0].__name__
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as ex: print(*ex.map(go, JOBS))
