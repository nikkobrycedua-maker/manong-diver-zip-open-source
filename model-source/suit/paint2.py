"""paint2.py : dark cast metal that repeats: fine sandy skin, light scratches, worn dull places. Its colour is neutral, the model's own colours tint it"""
import sys; sys.path.insert(0, '/home/user/suit'); sys.path.insert(0, '/home/user/blend')
import tex, numpy as np; from tex import noise, fbm, S, mix, C, save
from PIL import Image, ImageDraw
tex.O = '/home/user/suit2/tex'; N = 1024
def scratches(seed, n, lo, hi):
    r = np.random.default_rng(seed); im = Image.new('L', (N * 2, N * 2), 0); d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y, a, l, w = r.uniform(0, 2 * N), r.uniform(0, 2 * N), r.uniform(0, 6.28), r.exponential(70) + 10, r.choice([1, 1, 1, 2]); b = r.uniform(-.004, .004); q = [(x, y)]
        for i in range(8): a += b * l / 8; x += np.cos(a) * l / 4; y += np.sin(a) * l / 4; q.append((x, y))
        for ox in (-2 * N, 0, 2 * N):
            for oy in (-2 * N, 0, 2 * N): d.line([(u + ox, v + oy) for u, v in q], fill=int(r.uniform(lo, hi)), width=int(w))
    return np.asarray(im.resize((N, N), Image.LANCZOS), np.float32) / 255
g, p, st = fbm(N, 2, 2, 3, 2), fbm(N, 150, 150, 8, 4), S(.9, 2.8, fbm(N, 40, 160, 9, 4)); a, b = scratches(5, 120, 90, 230), scratches(6, 420, 40, 110); f = noise(N, 120, 1.3, 13)
c = np.broadcast_to(C('dcdee2'), (N, N, 3)) * (1 + .030 * g + .060 * p)[..., None]; c = mix(c, C('8a8780'), .26 * st); c = c * (1 + .55 * a + .22 * b)[..., None]
save('gun', np.clip(c, 0, 1), .12 * g - .45 * a - .15 * b, np.clip(.40 + .06 * p + .035 * g + .16 * st - .08 * a + .03 * f, .2, .85), metal=np.clip(.92 - .5 * st, 0, 1), k=.30)
