"""out.py OUT DET SIZE SAMPLES : makes the cabin (OUT.glb) and works out the light in it. Three lights are kept apart, so the game can change them:
red = the lamps, green = daylight through the glass, blue = the glow of the screens. The big surfaces ('room') get a picture of it (OUT.jpg), the small things a colour per corner.
Kept as the square root of light / 4, so that dark corners stay smooth."""
import sys, time; sys.path[:0] = ['./cab5', './sub5', './suit']
import bpy, kit, math, numpy as np
from kit import *
from mats import M as MT, GLOW
OUTF, SIZE, SPP, VSPP = sys.argv[1], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[-1]); kit.DET = float(sys.argv[2]); import hull, inside as cabin; PI = math.pi
t0 = time.time(); say = lambda *a: print(*a, round(time.time() - t0, 1), flush=True); MEAN = dict(paint=.8, lining=.8, steel=.55, tread=.3, rubber=.02, leather=.6, plastic=.7, weave=.7, labels=.5)
def material(n):
    m = bpy.data.materials.get(n)
    if m: return m
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; t, c, *_ = MT.get(n, (None, (.3, .3, .3))); b.inputs['Base Color'].default_value = (*[min(.8, q * MEAN.get(t, 1)) for q in c], 1); b.inputs['Roughness'].default_value = .9; b.inputs['Specular IOR Level'].default_value = .2; return m
kit.material = material; kit.reset(); W = Matrix([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1]]); O = {}
for q in (*cabin.cabin(), cabin.seat(), cabin.stick()): o = O[q.name] = q.make(30 if q.name == 'room' else 38); say(q.name, sum(len(f.vertices) - 2 for f in o.data.polygons), len(o.data.vertices))
for p in O['room'].data.polygons:  # the lining must look into the room, or the light is worked out on its back
    if O['room'].data.materials[p.material_index].name == 'lining' and p.normal[0] * p.center[0] + p.normal[2] * (p.center[2] - .1) > .3 * math.hypot(p.center[0], p.center[2] - .1): p.flip()
kit.DET = .4; big = W @ Matrix.Translation(hull.MOVE.tolist()) @ Matrix.Scale(hull.BIG, 4) @ W.inverted(); shell = hull.hull().make(); shell.data.transform(big); say('hull')
O['seat'].matrix_world = W @ Matrix.Translation((0, cabin.FL, cabin.PIL)) @ W.inverted(); O['stick'].matrix_world = W @ Matrix(X(cabin.STICK, (.12, 0, .16)).tolist()) @ W.inverted()
# see-through things must not block the light
for o in O.values():
    gi = [i for i, m in enumerate(o.data.materials) if m.name == 'glass' or m.name.startswith('glow')]
    for i in gi: m = o.data.materials[i]; N, L = m.node_tree.nodes, m.node_tree.links; t = N.new('ShaderNodeBsdfTransparent'); L.new(t.outputs[0], N['Material Output'].inputs[0])
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.use_denoising = False; S.cycles.max_bounces = 6; S.cycles.diffuse_bounces = 5; S.cycles.samples = SPP; S.cycles.sample_clamp_indirect = 4; B = S.render.bake; B.use_pass_direct = B.use_pass_indirect = True; B.use_pass_color = False
w = S.world = bpy.data.worlds.new('w'); w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; bg = N['Background']; tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sp.inputs[0]); mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -.6; mr.inputs[2].default_value = 1; mr.inputs[3].default_value = .12; mr.inputs[4].default_value = 1.6; L.new(sp.outputs[2], mr.inputs[0]); L.new(mr.outputs[0], bg.inputs[0])
G = dict(lamps=[], day=[], screens=[])
def light(g, m, sx, sy, e):  # shines along -z of m
    l = bpy.data.lights.new('t', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.energy = sx, sy, e; q = bpy.data.objects.new('t', l); bpy.context.collection.objects.link(q); q.matrix_world = W @ Matrix(np.asarray(m).tolist()); G[g].append(q)
fr = cabin.frame
for s in (-1, 1):
    for z0, z1 in cabin.LAMPS: zc = (z0 + z1) / 2; a = 1.17 if s > 0 else PI - 1.17; light('lamps', fr(cabin.ring_at(zc, a, .125), -cabin.inward(zc, a), (0, 0, 1)), .07, z0 - z1, 15 * (z0 - z1)); print('lamp row', cabin.ring_at(zc, a, .11).round(3))
E = np.array([0, .22, -.26])
def shine(q, sx, sy, e): q = np.array(q); n = E - q; n /= np.linalg.norm(n); light('screens', fr(q + n * .03, -n), sx, sy, e)
shine((0, -.165, .655), .54, .33, 2.2); [(shine((s * .552, -.19, .492), .33, .25, 1.0), shine((s * .826, -.175, .177), .22, .17, .6)) for s in (-1, 1)] # the row in front of him
light('screens', fr((cabin.SCREEN[0] + .05, .40, cabin.SCREEN[2]), (-1, 0, 0)), 1.0, .55, 7.); [light('screens', fr((s * 1.13, y, z), (s, 0, 0)), w, .28, e) for s, y, z, w, e in ((-1, .49, -1.39, .8, 2.2), (1, .46, -2.6, 1.0, 2.6))]
light('screens', fr((.90, -.59, -2.58), (1, 0, 0)), .95, .28, 9.); [light('screens', fr((s * (cabin.wall(z, -.2) - .06), -.20, z), (s, .2, 0)), 1.0, .015, .9) for s in (-1, 1) for z in (-1.4, -2.4, -3.4, -4.6)]
me = O['room'].data; u = me.uv_layers.new(name='Light'); me.uv_layers.active = u; bpy.ops.object.select_all(action='DESELECT'); O['room'].select_set(True); bpy.context.view_layer.objects.active = O['room']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=2.5 / SIZE, area_weight=0, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
uv = np.zeros(len(me.loops) * 2); me.uv_layers['Light'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); say('uv range', uv.min().round(3), uv.max().round(3)); ar = sum(p.area for p in me.polygons); tri = 0.
for p in me.polygons: c = uv[p.loop_start:p.loop_start + p.loop_total]; tri += abs(np.dot(c[:, 0], np.roll(c[:, 1], 1)) - np.dot(c[:, 1], np.roll(c[:, 0], 1))) / 2
say('used part', round(tri, 2), 'cm per dot', round(100 * math.sqrt(ar / (tri * SIZE * SIZE)), 2))
def pieces(d):  # the loose parts of a mesh: a number for every point
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; e = np.zeros(len(d.edges) * 2, np.int64); d.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); return connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(d.vertices),) * 2), directed=False)[1]
def dark(k, v):  # parts that got no light at all: their faces look the wrong way, or they are hidden
    d = O[k].data; g = pieces(d); n = g.max() + 1; top = np.zeros(n); np.maximum.at(top, g, v); ar, mt, co = np.zeros(n), np.zeros(n, int), np.zeros((n, 3))
    for f in d.polygons: q = g[f.vertices[0]]; ar[q] += f.area; mt[q] = f.material_index; co[q] = f.center
    bad = np.flatnonzero((top < .004) & (ar > .0012)); print(k, 'dark parts', len(bad), 'of', n); [print('   ', d.materials[mt[q]].name, 'area', round(ar[q], 4), 'at', np.round([co[q][0], co[q][2], -co[q][1]], 2).tolist()) for q in sorted(bad, key=lambda q: -ar[q])[:45]]
if SPP < 0:  # only look for parts that face the wrong way
    S.cycles.samples = 6; S.cycles.max_bounces = 3
    for k in ('room', 'cabin', 'seat', 'stick'): o = O[k]; d = o.data; at = d.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); d.color_attributes.active_color = at; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='DIFFUSE', target='VERTEX_COLORS'); c = np.zeros(len(at.data) * 4, np.float32); at.data.foreach_get('color', c); dark(k, c.reshape(-1, 4)[:, :3].max(1)); say(k)
    sys.exit()
im = bpy.data.images.new('light', SIZE, SIZE, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
for m in me.materials: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n
room, cols = np.zeros((SIZE, SIZE, 3)), {k: None for k in ('cabin', 'seat', 'stick')}
for ch, g in enumerate(G):
    for k, L_ in G.items(): [setattr(q, 'hide_render', k != g) for q in L_]
    bg.inputs[1].default_value = 1. if g == 'day' else 0.
    bpy.ops.object.select_all(action='DESELECT'); O['room'].select_set(True); bpy.context.view_layer.objects.active = O['room']; B.target = 'IMAGE_TEXTURES'; B.margin = 5; B.margin_type = 'EXTEND'; S.cycles.samples = SPP; bpy.ops.object.bake(type='DIFFUSE', target='IMAGE_TEXTURES', margin=5, use_clear=True)
    a = np.zeros(SIZE * SIZE * 4, np.float32); im.pixels.foreach_get(a); room[..., ch] = a.reshape(SIZE, SIZE, 4)[..., 0]; say(g, 'room', np.percentile(room[..., ch][room[..., ch] > 0], [5, 50, 95]).round(3))
    for k in cols:
        o = O[k]; d = o.data; at = d.color_attributes.get('Col') or d.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); d.color_attributes.active_color = at; d.color_attributes.render_color_index = 0; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; S.cycles.samples = VSPP; bpy.ops.object.bake(type='DIFFUSE', target='VERTEX_COLORS'); c = np.zeros(len(at.data) * 4, np.float32); at.data.foreach_get('color', c)
        if cols[k] is None: cols[k] = np.ones((len(at.data), 4), np.float32)
        cols[k][:, ch] = c.reshape(-1, 4)[:, 0]
    say(g, 'small things', np.percentile(cols['cabin'][:, ch], [5, 50, 95]).round(3))
np.savez(OUTF + '.npz', room=room.astype(np.float32), **cols); GAIN = np.array([.55 / np.median(room[..., 0][room[..., 0] > 0]), .5 / np.percentile(room[..., 1][room[..., 1] > 0], 95), .5 / np.percentile(room[..., 2][room[..., 2] > 0], 97)]); say('gain', GAIN.round(3)); enc = lambda v: np.sqrt(np.clip(v * GAIN / 4, 0, 1))
from skimage.restoration import denoise_nl_means
r = enc(room); r = np.stack([denoise_nl_means(r[..., i], patch_size=3, patch_distance=4, h=.022, sigma=.018, fast_mode=True) for i in range(3)], -1); from PIL import Image; Image.fromarray((r[::-1] * 255 + .5).clip(0, 255).astype(np.uint8)).save(OUTF + '.jpg', quality=90, subsampling=0); say('picture')
for k, c in cols.items():
    o = O[k]; d = o.data; e = np.zeros(len(d.edges) * 2, np.int64); d.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); q = c[:, :3].astype(float); s, wt = q * 1.0, np.ones(len(q)); np.add.at(s, e[:, 0], q[e[:, 1]] * .3); np.add.at(s, e[:, 1], q[e[:, 0]] * .3); np.add.at(wt, e[:, 0], .3); np.add.at(wt, e[:, 1], .3); c[:, :3] = enc(s / wt[:, None]); c[:, 3] = 1; d.color_attributes['Col'].data.foreach_set('color', c.ravel())
for k in ('seat', 'stick'): O[k].matrix_world = Matrix.Identity(4)
me.uv_layers.active = me.uv_layers['UVMap']; me.uv_layers['UVMap'].active_render = True
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in O.values()]
bpy.ops.export_scene.gltf(filepath=OUTF + '.glb', export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_image_format='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_normals=True, export_texcoords=True, export_lights=False)
bpy.ops.wm.save_as_mainfile(filepath=OUTF + '.blend'); say('done')
