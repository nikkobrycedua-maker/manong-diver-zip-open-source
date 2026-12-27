# Thins the mesh out, gives it bones and weights, and writes down what every point needs for its fur.
import bpy, bmesh, sys, numpy as np, time, json, base64
sys.path.insert(0, __file__.rpartition('/')[0] or '.'); import shape as S
F = np.float32; T0 = time.time(); say = lambda *a: print(f'{time.time() - T0:5.1f}s', *a, flush=True); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
D = np.load('/tmp/sam/raw.npz'); v, f = D['v'], D['f']; WANT = int(sys.argv[1]) if len(sys.argv) > 1 else 21000
bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('sam'); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(len(f) * 3); me.loops.foreach_set('vertex_index', f[:, ::-1].ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, len(f) * 3, 3)); me.update(); me.validate(); ob = bpy.data.objects.new('sam', me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
# more points where he has more to show: the face most of all, then the paws
h = (v - S.HEAD) / S.HS; face = ss(1.5, 4.5, h[:, 2]) * ss(5.5, 4.2, np.abs(h[:, 1] + .3)); nose = ss(1.9, .7, np.sqrt(h[:, 0] ** 2 + (h[:, 1] + 1.1) ** 2 * .7 + (h[:, 2] - 6.6) ** 2)); eyes = ss(1.6, 1.15, np.abs(S.L(np.abs(h) * [1, 0, 0] + h * [0, 1, 1] - S.EYE)))
paws = ss(3.4, 2.0, v[:, 1]) * .5; joints = np.zeros(len(v)); w = np.clip(.10 + .45 * face + .9 * nose + .35 * eyes + paws, 0, 1)
g = ob.vertex_groups.new(name='keep')
for lo in np.arange(0, 1.0001, .05): # in steps, so that it is quick
    i = np.where(np.abs(w - lo) <= .025)[0]
    if len(i): g.add(i.tolist(), float(1 - lo), 'REPLACE')
m = ob.modifiers.new('thin', 'DECIMATE'); m.ratio = WANT / len(f); m.vertex_group = 'keep'; m.vertex_group_factor = 1.0; m.use_symmetry = True; m.symmetry_axis = 'X'; bpy.ops.object.modifier_apply(modifier='thin'); say('thin', len(me.vertices), len(me.polygons))
co = np.empty(len(me.vertices) * 3, F); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
def relax(co, F3, k, n):
    A = np.concatenate([F3[:, [0, 1]], F3[:, [1, 2]], F3[:, [2, 0]]]); A = np.concatenate([A, A[:, ::-1]]); c = np.bincount(A[:, 0], minlength=len(co))
    for _ in range(n):
        s = np.stack([np.bincount(A[:, 0], co[A[:, 1], i], len(co)) for i in range(3)], -1) / np.maximum(c, 1)[:, None]; co = co + (s - co) * k; co = settle(co)
    return co.astype(F)
def settle(co):
    for _ in range(3): d = S.cat(co.astype(F)); co = co - np.clip(d, -.3, .3)[:, None] * S.grad(S.cat, co.astype(F))
    return co.astype(F)
tri = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', tri); tri = tri.reshape(-1, 3); co = settle(co); co = relax(co, tri, .3, 2); me.vertices.foreach_set('co', co.ravel()); me.update(); say('settled')
# ---------- bones ----------
H = S.HEAD; hp = lambda p: (H + np.array(p) * S.HS).tolist()
B = [('hips', None, (0, 21.6, -13.2)), ('sp1', 'hips', (0, 22.2, -8.4)), ('sp2', 'sp1', (0, 22.2, -3.0)), ('sp3', 'sp2', (0, 22.0, 2.4)), ('chest', 'sp3', (0, 22.0, 7.6)), ('neck1', 'chest', (0, 23.2, 11.4)), ('neck2', 'neck1', (0, 25.7, 14.4)), ('head', 'neck2', tuple(H.tolist())), ('jaw', 'head', tuple(hp(S.JAW)))]
for s, x in (('L', 1), ('R', -1)):
    B += [('scap' + s, 'chest', (x * 2.1, 24.2, 6.6)), ('arm' + s, 'scap' + s, (x * 3.35, 17.8, 11.5)), ('fore' + s, 'arm' + s, (x * 3.45, 12.7, 8.2)), ('wrist' + s, 'fore' + s, (x * 3.15, 4.4, 9.8)), ('toes' + s, 'wrist' + s, (x * 3.15, 1.3, 11.9))]
    B += [('thigh' + s, 'hips', (x * 2.7, 20.0, -12.6)), ('shin' + s, 'thigh' + s, (x * 3.6, 12.9, -8.4)), ('foot' + s, 'shin' + s, (x * 3.4, 6.9, -15.6)), ('btoe' + s, 'foot' + s, (x * 3.4, 1.3, -12.2))]
B += [(f'tail{i + 1}', 'hips' if i == 0 else f'tail{i}', S.TAIL[i]) for i in range(8)]
END = {'head': tuple(hp((0, 1.0, 5.0))), 'jaw': tuple(hp((0, -2.9, 5.2))), 'tail8': S.TAIL[8], 'toesL': (3.15, 1.0, 14.2), 'toesR': (-3.15, 1.0, 14.2), 'btoeL': (3.4, 1.0, -9.9), 'btoeR': (-3.4, 1.0, -9.9), 'hips': (0, 22.2, -8.4), 'chest': (0, 23.2, 11.4)}
names = [b[0] for b in B]; at = {b[0]: np.array(b[2], F) for b in B}; kid = {}
for n, p, _ in B:
    if p and p not in kid and p not in END: kid[p] = n
arm = bpy.data.objects.new('bones', bpy.data.armatures.new('bones')); bpy.context.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for n, p, h0 in B: e = arm.data.edit_bones.new(n); e.head = h0; e.tail = END.get(n) or tuple(at[kid[n]].tolist())
bpy.ops.object.mode_set(mode='OBJECT'); ob.vertex_groups.clear(); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm; bpy.ops.object.parent_set(type='ARMATURE_AUTO'); say('weights')
W = np.zeros((len(co), len(B)), F); gi = {g.index: names.index(g.name) for g in ob.vertex_groups if g.name in names}
for q in me.vertices:
    for e in q.groups: W[q.index, gi[e.group]] = e.weight
say('empty', int((W.sum(1) < .01).sum()))
A = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]); A = np.concatenate([A, A[:, ::-1]]); cn = np.maximum(np.bincount(A[:, 0], minlength=len(co)), 1)[:, None]
def spread(W, k, n):
    for _ in range(n): W = W + (np.stack([np.bincount(A[:, 0], W[A[:, 1], i], len(co)) for i in range(W.shape[1])], -1) / cn - W) * k
    return W
# his trunk hangs on his spine and his legs on their own bones: a leg may only pull at the skin that really sticks out of his trunk
W /= np.maximum(W.sum(1, keepdims=True), 1e-6); mx = S.mir(co); dt = S.trunk(co.astype(F)); limb = np.array([n[:-1] in ('scap', 'arm', 'fore', 'wrist', 'toes', 'thigh', 'shin', 'foot', 'btoe') for n in names]); low = np.array([n[:-1] in ('arm', 'fore', 'wrist', 'toes', 'thigh', 'shin', 'foot', 'btoe') for n in names]); back = co[:, 2] < -3
z0 = np.array([-14.5, -8.4, -3.0, 2.4, 7.6]); sp = np.zeros_like(W); t = np.interp(co[:, 2], [-15.5, -10.8, -5.7, -.3, 5.0], [0, 1, 2, 3, 4]); i0 = np.clip(np.floor(t).astype(int), 0, 3); fr = ss(.15, .85, t - i0); r = np.arange(len(co)); sp[r, i0] = 1 - fr; sp[r, i0 + 1] += fr
own = W * ~limb; nk = [names.index(k) for k in ('neck1', 'neck2', 'head', 'jaw')] + [names.index(f'tail{i}') for i in range(1, 9)]; far = own[:, nk].sum(1, keepdims=True); spine = own * 0; spine[:, nk] = own[:, nk]; spine += sp * (1 - np.clip(far, 0, 1)) # his back bends evenly from his hips to his chest
def leg(W, group): g = W * group; return g / np.maximum(g.sum(1, keepdims=True), 1e-6)
side = np.sign(co[:, 0]); mine = np.array([[(n[-1] == 'L') == (s > 0) if l else True for n, l in zip(names, limb)] for s in (1, -1)]); W = W * np.where((side > 0)[:, None], mine[0], mine[1])
m = np.where(back, ss(-.5, 1.7, dt), ss(-.1, 1.5, dt)) * ss(1.0, 2.4, mx[:, 0] + np.maximum(0, 13 - co[:, 1])); 
for up, lo, zone, r0, r1 in [('armL', 'foreL', ~back, .02, .80), ('thighL', 'shinL', back, -.25, .55)]: # what lies around the joint of the leg itself stays with his chest or his hips
    A0 = np.array(at[up]); A1 = np.array(at[lo]) - A0; tt = ((mx - A0) @ A1) / (A1 @ A1); m = np.where(zone, m * ss(r0, r1, tt), m)
has = (W * low).sum(1) > .02; m = np.where(has, m, 0); sc = [names.index('scapL'), names.index('scapR')]; ws = np.clip(W[:, sc].sum(1), 0, 1) * ss(-1.0, .5, dt)
W2 = spine * (1 - m)[:, None] + leg(W, low) * m[:, None]; k = (ws * (1 - m))[:, None]; g2 = np.zeros_like(W); g2[:, sc] = W[:, sc]; g2 /= np.maximum(g2.sum(1, keepdims=True), 1e-6); W = W2 * (1 - k) + g2 * k; W = spread(W, .5, 7)
# the head is hard: all of it follows the skull, and the chin follows the jaw
h = (co - S.HEAD) / S.HS; j = names.index('jaw'); hd = names.index('head'); skull = ss(-.6, 1.6, h[:, 2] + .35 * h[:, 1]); W[:, j] = 0; W /= np.maximum(W.sum(1, keepdims=True), 1e-6); W *= (1 - skull)[:, None]; W[:, hd] += skull
q = (h - S.JAW) @ S.rot('x', S.OPEN).T.T + S.JAW; dj = np.abs(S.jaw_shape(S.mir(q.astype(F)))); low = ss(.30, .05, dj) * ss(-.9, -1.35, h[:, 1] - .30 * (4.6 - h[:, 2]) * 0) * ss(1.2, 3.4, h[:, 2]); upd = None
# above the slit of the mouth nothing moves, below it everything does
side = ss(-.05, .05, (-1.72 - (h[:, 1] - np.tan(np.radians(-9)) * (h[:, 2] - 4.85)))); low = np.where(h[:, 2] > 3.6, side * ss(3.0, 4.2, h[:, 2]) + low * (1 - ss(3.0, 4.2, h[:, 2])) * side, low * side); low = low * (h[:, 2] > 1)
low = low[:, None]; soft = spread(low.copy(), .5, 3); keep = ss(4.0, 5.0, h[:, 2])[:, None]; low = (low * keep + soft * (1 - keep))[:, 0]; W *= (1 - low)[:, None]; W[:, j] += low
# four bones at most
o = np.argsort(-W, 1)[:, :4]; ww = np.take_along_axis(W, o, 1); ww /= ww.sum(1, keepdims=True); wi = np.round(ww * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); say('tied')
np.savez('/tmp/sam/rig.npz', co=co, tri=tri, bi=o, bw=wi, W=W); json.dump({'B': [[n, p, [round(float(x), 3) for x in c]] for n, p, c in B], 'END': END}, open('/tmp/sam/bones.json', 'w'))
n = S.grad(S.cat, co); print('points', len(co), 'triangles', len(tri), 'head', int((co[:, 2] > 20).sum()), 'paws', int((co[:, 1] < 3).sum()), 'flat', len(co) - len(np.unique(tri)))
