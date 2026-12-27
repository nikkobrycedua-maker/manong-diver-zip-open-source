"""bake.py WORKDIR DET SIZE : lays the surfaces of the submarine out flat and measures every spot: where it is, what it is made of, how sheltered it is, how close to an edge.
Only the left half of the hull gets a place in the picture; the right half uses the same one. 'part' and 'kind' say what every face is."""
import sys; sys.path[:0] = ['./sub5', './suit']
import bpy, bmesh, kit, hull, math, numpy as np, os, time
from kit import *
T0 = time.time(); W, SZ = sys.argv[1], int(sys.argv[3]); kit.DET = float(sys.argv[2]); os.makedirs(W, exist_ok=True)
KIND = ['shell', 'yellow', 'house', 'finskin', 'duct', 'hazard', 'dark', 'black', 'silver', 'rubber', 'blade', 'antenna', 'podskin']; OWN = ['glass', 'number', 'glow_lamp', 'glow_pod', 'glow_main', 'glow_sonar', 'glow_nav']
def material(n): return bpy.data.materials.get(n) or bpy.data.materials.new(n)
kit.material = material; kit.reset(); S = bpy.context.scene; S.render.engine = 'CYCLES'; names = ['hull', 'lid', 'wheel', 'prop']; objs = []
for i, k in enumerate(names):
    o = hull.ALL[k]().make(); me = o.data
    if k == 'hull':
        full = o.copy(); full.data = me.copy(); bpy.context.collection.objects.link(full); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(1, 0, 0), clear_inner=True, dist=1e-5); bm.to_mesh(me); bm.free()
        bm = bmesh.new(); bm.from_mesh(full.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(1, 0, 0), clear_outer=True, dist=1e-5); bm.to_mesh(full.data); bm.free() # the other half only throws shade
    ids = np.array([KIND.index(m.name) if m.name in KIND else 20 + OWN.index(m.name) for m in me.materials]); mi = np.zeros(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', mi)
    for nm, v in (('part', np.full(len(mi), i, np.int32)), ('kind', ids[mi].astype(np.int32))): a = me.attributes.new(nm, 'INT', 'FACE'); a.data.foreach_set('value', v)
    o.location.x = i * 6.; objs.append(o); print(k, sum(len(f.vertices) - 2 for f in me.polygons), round(time.time() - T0, 1), flush=True)
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.transform_apply(location=True); bpy.ops.object.join(); O = bpy.context.view_layer.objects.active; me = O.data; u = me.uv_layers[0]; u.name = 'UVMap'; [me.uv_layers.remove(q) for q in list(me.uv_layers)[1:]]
nf = len(me.polygons); part, kind = np.zeros(nf, np.int32), np.zeros(nf, np.int32); me.attributes['part'].data.foreach_get('value', part); me.attributes['kind'].data.foreach_get('value', kind); base = kind < 20
me.polygons.foreach_set('select', base); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.uv.smart_project(angle_limit=math.radians(58), island_margin=.0, area_weight=.3, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
nl = len(me.loops); uv = np.zeros(nl * 2, np.float32); me.uv_layers['UVMap'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); lt = np.zeros(nf, np.int32); me.polygons.foreach_get('loop_total', lt); lp = np.repeat(np.arange(nf), lt); C = np.zeros(nf * 3); me.polygons.foreach_get('center', C); C = C.reshape(-1, 3)
uv[(kind == KIND.index('black'))[lp]] *= .6; uv[(part == 1)[lp]] *= 1.3; uv[(part == 3)[lp]] *= .16; uv[~base[lp]] = 0; me.uv_layers['UVMap'].data.foreach_set('uv', uv.ravel()) # the propeller is made for radius 1
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=.0011, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); print('flat', round(time.time() - T0, 1))
me.uv_layers['UVMap'].data.foreach_get('uv', q := np.zeros(nl * 2, np.float32)); q = q.reshape(-1, 2); ar = np.zeros(nf); me.polygons.foreach_get('area', ar); ls = np.r_[0, np.cumsum(lt)[:-1]]; sh = np.flatnonzero((kind == 0) & (lt == 4))[:4000]; a4 = np.array([abs((q[s + 1, 0] - q[s, 0]) * (q[s + 2, 1] - q[s, 1]) - (q[s + 2, 0] - q[s, 0]) * (q[s + 1, 1] - q[s, 1])) / 2 + abs((q[s + 2, 0] - q[s, 0]) * (q[s + 3, 1] - q[s, 1]) - (q[s + 3, 0] - q[s, 0]) * (q[s + 2, 1] - q[s, 1])) / 2 for s in ls[sh]]); dens = math.sqrt(a4.sum() / ar[sh].sum()) * SZ; print('dots per blueprint metre', round(dens, 1))
M = bpy.data.materials.new('bake'); M.use_nodes = True; N, L = M.node_tree.nodes, M.node_tree.links; N.clear(); out = N.new('ShaderNodeOutputMaterial'); em = N.new('ShaderNodeEmission'); L.new(em.outputs[0], out.inputs[0]); tex = N.new('ShaderNodeTexImage'); geo = N.new('ShaderNodeNewGeometry'); at = N.new('ShaderNodeAttribute'); at.attribute_name = 'kind'; bev = N.new('ShaderNodeBevel'); bev.samples = 6; bev.inputs['Radius'].default_value = .010; ao = N.new('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = .30
dot = N.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; L.new(bev.outputs[0], dot.inputs[0]); L.new(geo.outputs['Normal'], dot.inputs[1]); bs = N.new('ShaderNodeBsdfDiffuse'); b2 = N.new('ShaderNodeBevel'); b2.samples = 6; b2.inputs['Radius'].default_value = .0045; L.new(b2.outputs[0], bs.inputs['Normal'])
bpy.ops.wm.save_as_mainfile(filepath=W + '/joined.blend') if False else None
keep = np.zeros(nf, np.int32); me.polygons.foreach_get('material_index', keep); mats = list(me.materials); me.materials.clear(); me.materials.append(M); me.polygons.foreach_set('material_index', np.zeros(nf, np.int32)); S.cycles.use_denoising = False; S.render.bake.margin = 8; S.render.bake.margin_type = 'EXTEND'; N.active = tex; bpy.ops.object.select_all(action='DESELECT'); O.select_set(True); bpy.context.view_layer.objects.active = O
def bake(name, src, n, kind='EMIT'):
    img = bpy.data.images.new(name, SZ, SZ, float_buffer=True, is_data=True); tex.image = img; S.cycles.samples = n
    if kind == 'EMIT': L.new(src, em.inputs[0]); L.new(em.outputs[0], out.inputs[0]); bpy.ops.object.bake(type='EMIT', use_clear=True)
    else: L.new(bs.outputs[0], out.inputs[0]); bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', use_clear=True)
    a = np.zeros(SZ * SZ * 4, np.float32); img.pixels.foreach_get(a); bpy.data.images.remove(img); print(name, round(time.time() - T0, 1), flush=True); return a.reshape(SZ, SZ, 4)[::-1][..., :3].copy()
comb = N.new('ShaderNodeCombineXYZ'); L.new(ao.outputs['AO'], comb.inputs[0]); L.new(dot.outputs['Value'], comb.inputs[1])
pos = bake('pos', geo.outputs['Position'], 1); nrm = bake('nrm', geo.outputs['Normal'], 1); kd = bake('kind', at.outputs['Fac'], 1); mix = bake('mix', comb.outputs[0], 12); tn = bake('tn', None, 8, 'NORMAL')
np.savez(W + '/maps.npz', pos=pos.astype(np.float32), nrm=nrm.astype(np.float16), kind=np.rint(kd[..., 0]).astype(np.int8), ao=mix[..., 0].astype(np.float16), edge=mix[..., 1].astype(np.float16), tn=tn.astype(np.float16), dens=dens)
me.materials.clear(); [me.materials.append(m) for m in mats]; me.polygons.foreach_set('material_index', keep); full.name = 'otherhalf'; O.name = 'joined'; bpy.ops.wm.save_as_mainfile(filepath=W + '/joined.blend'); print('done', round(time.time() - T0, 1))
