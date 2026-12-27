# a quick look at the shape: rays that walk to the skin
import numpy as np, sys, importlib
sys.path.insert(0, __file__.rpartition('/')[0] or '.'); import shape as S
from PIL import Image
def look(eye, at, wide, W=420, H=420, f=S.cat, steps=70):
    eye = np.array(eye, float); at = np.array(at, float); d = at - eye; far = np.linalg.norm(d); d /= far; r = np.cross(d, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, d)
    x, y = np.meshgrid((np.arange(W) + .5) / W - .5, .5 - (np.arange(H) + .5) / H); o = eye + (x * wide)[..., None] * r + (y * wide * H / W)[..., None] * u; o = o.reshape(-1, 3).astype('f4'); t = np.zeros(len(o), 'f4'); live = np.arange(len(o)); d = d.astype('f4')
    for i in range(steps):
        e = f(o[live] + t[live, None] * d); t[live] += np.clip(e, -1, 6) * .85; live = live[(np.abs(e) > .02) & (t[live] < far * 2)]
        if not len(live): break
    hit = t < far * 2; img = np.full((len(o), 3), .82); p = o[hit] + t[hit, None] * d; n = S.grad(f, p); l = np.array([-.35, .75, .55]); l = l / np.linalg.norm(l); k = np.clip(n @ l, 0, 1) * .75 + .25 * (n[:, 1] * .5 + .5); rim = np.clip(-(n @ d), 0, 1); img[hit] = (k * .9 * (.55 + .45 * rim))[:, None] * [1, .97, .93]
    return Image.fromarray((np.clip(img, 0, 1) ** (1 / 1.6) * 255).astype('u1').reshape(H, W, 3))
if __name__ == '__main__':
    which = sys.argv[1]; V = {'body': [((60, 21, -6), (0, 18, -8), 66), ((0, 21, 60), (0, 19, 0), 46), ((-45, 30, 45), (0, 19, -2), 58), ((0, 21, -80), (0, 19, 0), 46)], 'head': [((0, 29, 60), (0, 29, 20), 14), ((40, 29, 20), (0, 29, 19), 15), ((-28, 33, 48), (0, 29, 20), 14.5), ((0, 23, 50), (0, 28, 21), 14)]}[which]
    
    from multiprocessing import Pool
    with Pool(4) as P: ims = P.starmap(look, [(e, a, w, 400, 350) for e, a, w in V]); o = Image.new('RGB', (800, 700)); [o.paste(im, ((i % 2) * 400, (i // 2) * 350)) for i, im in enumerate(ims)]; o.save(sys.argv[2])
