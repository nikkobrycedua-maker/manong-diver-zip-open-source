"""paint.py WORKDIR OUT SIZE : the paint of the submarine: yellow over charcoal with worn edges, scratches, streaks and panel lines, all worked out from where each spot is."""
import sys; sys.path[:0] = ['./blend']
import numpy as np, math, time
from scipy import ndimage as nd
from PIL import Image, ImageDraw, ImageFont
W, OUT, SZ = sys.argv[1], sys.argv[2], int(sys.argv[3]); T0 = time.time(); D = np.load(W + '/maps.npz'); P = D['pos']; Nn = D['nrm'].astype(np.float32); K = D['kind'].astype(int); ao = D['ao'].astype(np.float32); edge = 1 - np.clip(D['edge'].astype(np.float32), 0, 1); tn = D['tn'].astype(np.float32) * 2 - 1; dens = float(D['dens']); H, Wd = K.shape
F32 = np.float32; S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)).astype(F32); C = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], F32); mix = lambda a, b, t: a + (b - a) * t[..., None]
KIND = ['shell', 'yellow', 'house', 'finskin', 'duct', 'hazard', 'dark', 'black', 'silver', 'rubber', 'blade', 'antenna', 'podskin']; is_ = lambda *n: np.isin(K, [KIND.index(q) for q in n])
X, Y, Z = P[..., 0], P[..., 2], -P[..., 1]; NX, NY, NZ = Nn[..., 0], Nn[..., 2], -Nn[..., 1] # the game's directions, in blueprint metres
rnd = {}
def n3(sx, sy, sz, seed): # smooth noise in space; sx, sy, sz: how large its blobs are in metres
    G = rnd.setdefault(seed, np.random.default_rng(seed).standard_normal((48, 48, 48)).astype(F32)); q = np.stack([X / sx, Y / sy, Z / sz]); return nd.map_coordinates(G, q.reshape(3, -1), order=1, mode='grid-wrap').reshape(H, Wd).astype(F32)
def f3(s, seed, o=3, st=(1, 1, 1)): a = sum(n3(s * st[0] / 2 ** i, s * st[1] / 2 ** i, s * st[2] / 2 ** i, seed + i) * .55 ** i for i in range(o)); return a / a.std()
big, mid, fine = f3(.55, 1), f3(.16, 11), f3(.035, 21, 2); run = f3(.05, 31, 2, (1, 9, 1)); flow = f3(.035, 41, 2, (1, 1, 14)); print('noise', round(time.time() - T0, 1))
def scr(n, seed, L, k=1): # fine scratches, drawn straight on the flat picture
    R = np.random.default_rng(seed); im = Image.new('L', (Wd, H), 0); d = ImageDraw.Draw(im)
    for _ in range(n): x, y, a, l = R.uniform(0, Wd), R.uniform(0, H), R.uniform(0, 6.3), R.exponential(L) + 6; b = R.normal(0, .004); q = [(x + math.cos(a + b * t) * t, y + math.sin(a + b * t) * t) for t in np.linspace(0, l, 7)]; d.line(q, fill=int(R.uniform(70, 235)), width=1 if R.random() < .85 else 2)
    return nd.gaussian_filter(np.asarray(im, F32) / 255, .45 * k)
sc, hair = scr(int(900 * SZ / 2048), 5, 60 * SZ / 2048), scr(int(5200 * SZ / 2048), 6, 26 * SZ / 2048)
# ---- where the yellow is. s: how far behind the front, r: how high over the edge of the window (blueprint metres)
s, r = 1.25 - Z, Y + .30; shell = is_('shell')
line = np.interp(s, [0, 1.0, 1.665, 1.67, 1.80, 1.84, 2.46, 2.80, 3.57, 3.60, 3.63, 3.87], [-.40, -.47, -.47, -.47, .02, .10, .10, .40, .40, .40, -.12, -.12]); d1 = r - line; top = np.arctan2(np.maximum(r, 0) , np.abs(X)); d2 = np.where((s > 1.86) & (s < 3.57), (1.055 - top) * .8, 1.); lower = np.where(s < 1.66, -r - .52 - .0 * s, 1); yel = np.minimum(d1, d2)
SC = S(-.0025, .0025, yel); stripe = S(-.0025, .0025, .035 - np.abs(r + .62)) * (s > .55) * (s < 1.66) * 0
# ---- grooves between the plates (depth in metres)
gro = lambda d, w=.0045: np.exp(-(d / w) ** 2).astype(F32)
g = np.zeros((H, Wd), F32); up = shell & (yel > .01); lo = shell & (yel < -.01) & (s > 1.8)
for q in (2.30, 2.95): g = np.maximum(g, gro(s - q) * up)
for q in (2.62, 3.44): g = np.maximum(g, gro(s - q) * lo)
g = np.maximum(g, gro(d1 - .16) * (shell & (s > 1.84) & (s < 2.30) & (d2 > .01))); g = np.maximum(g, gro(r + .34) * lo); g = np.maximum(g, gro(yel, .006) * shell * (s < 3.87)); g = np.maximum(g, gro(s - .78) * (shell & (s < 1.2))); g = np.maximum(g, gro(s - 1.47) * (shell & (yel > 0) & (s > 1.3)))
pod = is_('podskin'); pc = np.array([1.005, -.70]); ph = np.arctan2(Y - pc[1], np.abs(X) - pc[0]); pdk = np.minimum.reduce([np.abs(((ph - a + math.pi) % (2 * math.pi)) - math.pi) for a in (-.05, math.pi)]) - .42; PY = S(-.012, .012, pdk); g = np.maximum(g, gro(pdk, .02) * pod); g = np.maximum(g, gro(Z + 1.76) * pod)
du = is_('duct'); da = np.arctan2(Y + .22, X); g = np.maximum(g, gro(np.abs(((da / (math.pi / 4)) % 1) - .5) * .43, .004) * du)
hz = is_('house'); g = np.maximum(g, gro(np.abs(Z + 1.33)) * hz)
# small screws beside the grooves
bolt = np.zeros((H, Wd), F32)
for q in (2.24, 2.36, 2.89, 3.01): v = (top / .12) % 1 - .5; bolt = np.maximum(bolt, S(.0078, .0055, np.hypot(s - q, v * .12 * .82)) * up)
for q in (2.56, 2.68, 3.38, 3.50): v = (r / .11) % 1 - .5; bolt = np.maximum(bolt, S(.0078, .0055, np.hypot(s - q, v * .11)) * lo)
# ---- colours
yl, ch, bk, si = C('f0a30e'), C('33363d'), C('16171a'), C('a9afb5'); col = np.zeros((H, Wd, 3), F32); col[:] = ch; metal = np.zeros((H, Wd), F32); rough = np.full((H, Wd), .5, F32)
YW = np.where(shell, SC, np.where(pod, PY, is_('yellow', 'finskin', 'duct', 'hazard') * 1.)).astype(F32)
hzd = is_('hazard'); lx, lz = X - 6., Z - .235; seg = ((np.arctan2(lz, lx) / (2 * math.pi) * 24) % 1); YW = np.where(hzd, S(.46, .54, np.abs(seg - .5) * 2), YW)
col = mix(col, yl * np.ones(3, F32), YW); black = is_('black', 'rubber', 'antenna'); col[black] = bk; tip = is_('antenna') & (Y > 1.028); col[tip] = yl; YW = np.where(tip, 1, YW); met = is_('silver', 'blade'); col[met] = si; col[is_('blade')] = C('8d9399')
band = met & (np.abs(s - 1.735) < .075) & (np.hypot(X, r) > .74); col[band] = C('85878a')
col *= (1 + .030 * big + .022 * mid + .010 * fine)[..., None]
sun = S(.2, 1., NY); col = mix(col, col * .90 + np.array([.10, .095, .075], F32), .30 * sun * S(-.4, 1.8, big) * (YW + .5 * ~black)) # faded where the sun reaches
dirt = np.clip((1 - ao) * 1.05 + .15 * mid * (1 - ao), 0, 1); col = mix(col, col * np.array([.34, .33, .32], F32), S(.10, .85, dirt) * .75) # dirt where it is sheltered
streak = S(.9, 2.6, run) * S(-.25, .45, np.abs(NX) + .25) + .7 * S(1.1, 2.7, flow); col = mix(col, col * np.array([.74, .72, .68], F32), np.clip(streak, 0, 1) * .42 * ~met)
algae = S(.2, 1., -NY) * S(-.2, 1.6, mid + .5 * big); col = mix(col, col * np.array([.62, .70, .58], F32), algae * .45)
# worn edges: paint gone, grey steel shows
wear = np.clip(S(.022, .12, edge + .020 * mid + .012 * fine - .016) * S(-.9, .9, mid + .6 * fine + .3), 0, 1) * ~(met | is_('rubber')); chip = S(3.35, 3.5, mid + .9 * fine + 7. * np.clip(edge, 0, .16)) * ~met; bare = np.clip(np.maximum(wear * .85, chip), 0, 1); prim = np.clip(nd.gaussian_filter(bare, 1.6) * 1.8 - bare, 0, 1)
col = mix(col, np.where(YW[..., None] > .5, C('7a5410'), C('4b4f57')), prim * .55); col = mix(col, C('8b9096') * (1 + .08 * fine)[..., None], bare * .85)
sm = ~met; col = mix(col, np.where(YW[..., None] > .5, np.array([.98, .80, .42], F32), np.array([.40, .42, .45], F32)), (.30 * sc + .13 * hair) * sm); col = mix(col, C('d5dadd'), (.35 * sc + .22 * hair) * met)
col = mix(col, col * .16, np.clip(g, 0, 1) * .85); col = mix(col, C('4a4d52') * np.ones(3, F32), bolt * .8)
rough = np.where(YW > .5, .36, .50).astype(F32); rough[black] = .62; rough[is_('rubber')] = .80; rough[met] = .30; rough[band] = .44
rough += .035 * mid + .05 * big * .5 + .20 * np.clip(streak, 0, 1) + .22 * S(.1, .8, dirt) + .12 * sc + .05 * hair + .18 * algae; metal = np.where(met, .92, 0).astype(F32); metal[band] = .55; metal = np.maximum(metal, bare * .75); rough = rough + (.42 - rough) * bare * .7; metal *= (1 - .6 * S(.2, .8, dirt))
col = col * (ao[..., None] ** .55) # shade in the corners, for all light
# ---- relief
peel = .00022 * fine + .0005 * mid; h = (-.0075 * g + .0035 * bolt - .0009 * bare - .0004 * sc + peel * sm + .0007 * YW * shell) * dens; mask = K >= 0
gx = nd.sobel(h, 1) / 8; gy = nd.sobel(h, 0) / 8; lim = 1.4; nx = tn[..., 0] / np.maximum(tn[..., 2], .2) - np.clip(gx, -lim, lim); ny = tn[..., 1] / np.maximum(tn[..., 2], .2) + np.clip(gy, -lim, lim); l = 1 / np.sqrt(nx * nx + ny * ny + 1); nm = np.stack([nx * l, ny * l, l], -1) * .5 + .5
orm = np.stack([ao, np.clip(rough, .12, .95), np.clip(metal, 0, 1)], -1)
for n, a, q in (('c', col, 88), ('n', nm, 88), ('r', orm, 84)): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}_{n}.png', compress_level=1)
# the number: worn white paint
w, hh = 512, 384; K4 = 4; im = Image.new('L', (w * K4, hh * K4), 0); d = ImageDraw.Draw(im); q = lambda pts, f=255: d.polygon([(x * K4, y * K4) for x, y in pts], fill=f); t, c0 = 58, 34
q([(54 + c0, 26), (262 - c0, 26), (262, 26 + c0), (262, 358 - c0), (262 - c0, 358), (54 + c0, 358), (54, 358 - c0), (54, 26 + c0)]); q([(54 + t + 8, 26 + t - 4), (262 - t - 8, 26 + t - 4), (262 - t, 26 + t + 6), (262 - t, 358 - t - 6), (262 - t - 8, 358 - t + 4), (54 + t + 8, 358 - t + 4), (54 + t, 358 - t - 6), (54 + t, 26 + t + 6)], 0)
q([(300, 82), (372, 26), (436, 26), (436, 358), (374, 358), (374, 102), (300, 150)]); a = np.asarray(im.resize((w, hh), Image.LANCZOS), F32) / 255
import tex as TX; n1, n2 = TX.fbm(512, 60, 60, 3, 5)[:hh], TX.fbm(512, 200, 200, 9, 3)[:hh]; e = nd.gaussian_filter(a, 5); a = a * (1 - S(1.35, 1.6, n1 + (1 - e) * 1.0) * .9); c = np.broadcast_to(C('e8eae8'), (hh, w, 3)) * (1 + .03 * n2)[..., None] * (1 - .12 * S(.2, 2, n1))[..., None]; Image.fromarray((np.clip(np.dstack([c, a]), 0, 1) * 255 + .5).astype(np.uint8)).save(OUT + '_num.png')
print('done', round(time.time() - T0, 1))
