# Writes Sam's body to a small file for the game: points, bones, the pattern of his coat and how his fur lies.
import sys, json, base64, numpy as np
sys.path.insert(0, __file__.rpartition('/')[0] or '.'); import shape as S
F = np.float32; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); D = np.load('/tmp/sam/rig.npz'); co, tri, bi, bw, W = [D[k] for k in ('co', 'tri', 'bi', 'bw', 'W')]; J = json.load(open('/tmp/sam/bones.json')); names = [b[0] for b in J['B']]; at = {b[0]: np.array(b[2], F) for b in J['B']}
n = S.grad(S.cat, co); h = (co - S.HEAD) / S.HS; x, y, z = np.abs(co[:, 0]), co[:, 1], co[:, 2]; hx, hy, hz = np.abs(h[:, 0]), h[:, 1], h[:, 2]
# ---------- where he is white (in centimetres from the edge of the black) ----------
blaze = np.interp(hy, [-.6, .1, .5, 1.0, 1.7, 2.3, 2.8, 3.2], [1.2, .95, .75, .62, .46, .25, .0, -.35]) - hx; blaze = np.minimum(blaze, (hz - 3.2) * .6)
muz = 2.12 - 1.35 * np.maximum(0, hy + .95) - hx + .10 * np.sin(hy * 9); muz = np.minimum(muz, (hz - 3.4 + 1.3 * np.clip(-hy - 1.6, 0, 2)) * .8); muz = np.where(hy > .45, -1, muz)
chin = np.minimum(2.7 - hx, (-1.55 - hy) * 1.0); chin = np.minimum(chin, (hz + 3) * .6)
front = (co[:, 1] - 22.2) * -.68 + (z - 11.0) * .73; hw = np.interp(y, [13, 15, 18, 21, 24.5, 27], [1.7, 1.9, 2.6, 3.3, 3.5, 3.0]) + .22 * np.sin(y * 3.1) + .12 * np.sin(y * 7.7 + 1); bib = np.minimum(hw - x, (front - .3) * .8); bib = np.minimum(bib, (28 - y) * 1.0); bib = np.where(z > 6.5, bib, -2)
belly = np.minimum(np.interp(z, [-15, -9, 0, 8], [1.6, 2.0, 1.8, 2.2]) + .25 * np.sin(z * 2.3) - x, (14.6 - y) * .8); belly = np.where((z > -16) & (z < 12.5) & (n[:, 1] < .2), belly, -2)
legs = lambda *k: W[:, [names.index(i + s) for i in k for s in 'LR']].sum(1); fr = legs('fore', 'wrist', 'toes', 'arm') > .5; bk = legs('shin', 'foot', 'btoe') > .5
sock = np.where(fr, 4.5 + .25 * np.sin(co[:, 0] * 5 + z * 3) - y, np.where(bk, 7.0 + .3 * np.sin(co[:, 0] * 4 + z * 2.4) - y, -2)); sock = np.where(bk & (z > -10.5) & (y > 4), -2, sock)
upper = legs('fore', 'arm'); bib = np.minimum(bib, 1.2 - 5 * upper); belly = np.where((fr | bk), -2, belly); white = np.max([blaze, muz, chin, bib, belly, sock], 0); white = np.where(W[:, [names.index(f'tail{i}') for i in range(1, 9)]].sum(1) > .5, -2, white)
# ---------- bare skin: 1 nose, 2 inside of the mouth, 3 the pads under his paws ----------
nose = 1 - np.sqrt((hx / (.80 - .28 * ss(-.45, -.95, hy))) ** 2 + ((hy + .50) / .47) ** 2 + ((hz - 7.15) / .62) ** 2); cav = S.cavity(h.astype(F)); mouth = ss(.14, .04, cav) * (hz > 2); pad = ss(.45, .2, y) * (n[:, 1] < -.5); bare = np.zeros(len(co)); bare = np.where(pad > .5, 3, bare); bare = np.where(mouth > .5, 2, bare); bare = np.where(nose > 0, 1, bare)
ao = np.ones(len(co)); 
for r, k in ((.5, .35), (1.4, .4), (3.5, .45)): ao *= 1 - k * np.clip(1 - S.cat((co + n * r).astype(F)) / r, 0, 1)
# ---------- how his fur lies, and how long it is ----------
unit = lambda v: v / np.maximum(S.L(v)[..., None], 1e-6); way = np.zeros((len(names), 3), F); long = np.zeros(len(names), F)
def put(k, d, l):
    for q in names:
        if q == k or q[:-1] == k and q[-1] in 'LR': way[names.index(q)] = unit(np.array(d, F)); long[names.index(q)] = l
for k, d, l in (('hips', (0, -.35, -1), 1.5), ('sp1', (0, -.3, -1), 1.5), ('sp2', (0, -.3, -1), 1.5), ('sp3', (0, -.3, -1), 1.5), ('chest', (0, -.55, -1), 1.5), ('neck1', (0, -.8, -.9), 1.7), ('neck2', (0, -.6, -1), 1.5), ('head', (0, 0, -1), .75), ('jaw', (0, -.35, -1), .7), ('scap', (0, -.8, -.7), 1.4), ('arm', (0, -1, -.35), 1.25), ('fore', (0, -1, -.1), .85), ('wrist', (0, -.8, .5), .5), ('toes', (0, -.3, 1), .36), ('thigh', (0, -.9, -.6), 1.5), ('shin', (0, -1, -.5), 1.15), ('foot', (0, -1, .1), .6), ('btoe', (0, -.3, 1), .36)): put(k, d, l)
for i in range(8): way[names.index(f'tail{i + 1}')] = unit(np.array(S.TAIL[i + 1], F) - np.array(S.TAIL[i], F)); long[names.index(f'tail{i + 1}')] = 1.55
comb = W @ way; L0 = W @ long; side = np.sign(co[:, 0]) * ss(0, 1.2, x)
f = np.stack([side * .30, -.12 - .25 * ss(1, -1.5, hy), -np.ones(len(co))], -1); from_nose = unit(h - np.array([0, -.35, 6.6])); f = unit(f * .55 + from_nose * 1.0 + np.stack([0 * hx, .55 * ss(.2, 1.4, hy) * ss(2.0, 0, hx), 0 * hx], -1)); k = ss(-.5, 1.5, hz + .35 * hy)[:, None]; comb = comb * (1 - k) + f * k
muzzle = ss(3.6, 5.6, hz); L0 = L0 * (1 - .55 * muzzle * k[:, 0]); L0 = np.where((hx > 1.9) & (hz < 3.6) & (hy < .6), L0 * (1 + .8 * k[:, 0]), L0) # longer hair on his cheeks
ruff = ss(-1, 1.5, bib) * ss(14, 19, y); L0 = L0 * (1 + .55 * ruff); comb[:, 1] -= 1.2 * ruff; comb[:, 0] += side * .3 * ruff; L0 = L0 * (1 + .35 * ss(-1, 1, belly)); comb = unit(comb - n * (comb * n).sum(-1, keepdims=True)); comb = np.where(np.isfinite(comb), comb, 0); L0 = np.where(bare > 0, 0, L0)
eye = S.L(np.stack([hx, hy, hz], -1) - S.EYE); L0 = np.where(eye < S.ER + .12, 0, L0 * ss(S.ER - .05, S.ER + .7, eye) ** .6)
# ---------- the file ----------
K = 46.5; pos = np.round(co / K * 32767).astype('<i2'); nn = np.round(n * 127).astype('i1'); cc = np.round(comb * 127).astype('i1'); extra = np.stack([np.clip(np.round((white + 2) / 4 * 255), 0, 255), bare * 60, np.round(ao * 255), np.clip(np.round(L0 / 3 * 255), 0, 255)], -1).astype('u1')
o = np.arange(len(tri)); buf = b''.join([pos.tobytes(), tri[o].astype('<u2').tobytes(), nn.tobytes(), cc.tobytes(), bi.astype('u1').tobytes(), bw.astype('u1').tobytes(), extra.tobytes()])
bones = [[b, p, [round(c / 100, 5) for c in a]] for b, p, a in J['B']]; c = lambda p: [round(float(v) / 100, 5) for v in p]
out = sys.argv[1]; open(out, 'w').write("// Sam's body, made for this game by model-source/sam (shape.py, mesh.py, rig.py, pack.py). Change it there.\n// Points, triangles, which way the skin faces, how the fur lies, the bones that move each point, and the pattern of his coat.\n" + f"export const MANY = [{len(co)}, {len(tri)}], SIZE = {K / 100}, HEAD = {json.dumps(c(S.HEAD))}, EYE = {json.dumps(c(S.HEAD + S.HS * S.EYE))}, BALL = {round(S.ER * S.HS / 100, 5)}, SCALE = {S.HS / 100}, OPEN = {S.OPEN},\n  BONES = {json.dumps(bones)};\nexport const BODY = '{base64.b64encode(buf).decode()}';\n"); print(len(co), len(tri), len(buf), 'white', int((white > 0).sum()), 'nose', int((bare == 1).sum()), 'mouth', int((bare == 2).sum()))
