"""out5.py WORKDIR OUT.glb DET [picture] : puts the painted submarine together (both halves, twice the blueprint's size) and saves it. Parts: sub, glass, number, lid, wheel, prop"""
import sys; sys.path[:0] = ['./sub5', './suit']
import bpy, bmesh, kit, hull, math, numpy as np
from kit import *
W, OUT = sys.argv[1], sys.argv[2]; bpy.ops.wm.open_mainfile(filepath=W + '/joined.blend'); kit.DET = float(sys.argv[3]); O = bpy.data.objects['joined']; bpy.data.objects.remove(bpy.data.objects['otherhalf']); names = ['hull', 'lid', 'wheel', 'prop']; A = bpy.data.materials.new('sub_skin'); me = O.data; nf = len(me.polygons)
part, kind, mi = (np.zeros(nf, np.int32) for _ in range(3)); me.attributes['part'].data.foreach_get('value', part); me.attributes['kind'].data.foreach_get('value', kind); me.polygons.foreach_get('material_index', mi)
me.materials.append(A); k = len(me.materials) - 1; mi[kind < 20] = k; me.polygons.foreach_set('material_index', mi); C = np.eye(4); W4 = Matrix([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1]]); made = {}
big = W4 @ Matrix.Translation(hull.MOVE.tolist()) @ Matrix.Scale(hull.BIG, 4) @ W4.inverted(); two = Matrix.Scale(hull.BIG, 4)
for i, n in enumerate(names):
    o = O.copy(); o.data = me.copy(); bpy.context.collection.objects.link(o); bm = bmesh.new(); bm.from_mesh(o.data); lay = bm.faces.layers.int['part']; bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[lay] != i], context='FACES'); [setattr(v.co, 'x', v.co.x - i * 6.) for v in bm.verts]
    if n == 'hull':
        for v in bm.verts:
            if abs(v.co.x) < 1e-4: v.co.x = 0
        g = bm.verts[:] + bm.edges[:] + bm.faces[:]; r = bmesh.ops.duplicate(bm, geom=g); fs = [f for f in r['geom'] if isinstance(f, bmesh.types.BMFace)]; [setattr(v.co, 'x', -v.co.x) for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]; bmesh.ops.reverse_faces(bm, faces=fs); bmesh.ops.remove_doubles(bm, verts=[v for v in bm.verts if abs(v.co.x) < 1e-5], dist=2e-5)
    if n == 'hull': # the round hole under the hatch: the shell of the hull is cut away inside the housing
        hx, hy, r, near = 0, -hull.HATCH[2], .195, lambda f: all(.44 < v.co.z < .62 for v in f.verts) and math.hypot(f.calc_center_median().x, f.calc_center_median().y - hy) < .6 and f.normal.z > .8 or False
        for q in range(16):
            a = 2 * math.pi * q / 16; d = Vector((math.cos(a), math.sin(a), 0)); fs = [f for f in bm.faces if near(f)]; bmesh.ops.bisect_plane(bm, geom=list({e for f in fs for e in (*f.verts, *f.edges)}) + fs, plane_co=Vector((hx, hy, 0)) + d * r * math.cos(math.pi / 16), plane_no=d, dist=1e-6)
        cut = [f for f in bm.faces if near(f) and math.hypot(f.calc_center_median().x, f.calc_center_median().y - hy) < r * .985]; print('hole', len(cut), sum(f.calc_area() for f in cut), 'of', math.pi * r * r); bmesh.ops.delete(bm, geom=cut, context='FACES')
    bm.to_mesh(o.data); bm.free(); o.data.transform(big if n == 'hull' else two if n != 'prop' else Matrix.Identity(4)); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.set_sharp_from_angle(angle=math.radians(38)); o.name = {'hull': 'sub'}.get(n, n); made[o.name] = o
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.material_slot_remove_unused()
bpy.data.objects.remove(O); kit.material = lambda n: bpy.data.materials.get(n) or bpy.data.materials.new(n)
for n in ('glass', 'number'): o = hull.ALL[n]().make(); o.data.transform(big); made[n] = o
for o in made.values():
    for a in ('part', 'kind'):
        if a in o.data.attributes: o.data.attributes.remove(o.data.attributes[a])
v = np.concatenate([np.array([q.co for q in made[n].data.vertices]) for n in ('sub', 'glass')]); print('size', np.ptp(v, 0).round(2), 'from', v.min(0).round(2), 'to', v.max(0).round(2)); [print(n, sum(len(f.vertices) - 2 for f in o.data.polygons), [m.name for m in o.data.materials]) for n, o in made.items()]
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in made.values()]; bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_image_format='NONE', export_normals=True, export_texcoords=True, export_lights=False)
if len(sys.argv) > 4: # test pictures
    P = sys.argv[4]; put = lambda n, p, r=(0, 0, 0), s=1: setattr(made[n], 'matrix_world', W4 @ Matrix(X(p, r, s).tolist()) @ W4.inverted()); b = hull.big; put('lid', b(hull.LID)); put('wheel', b(np.add(hull.LID, hull.WHEEL))); put('prop', b(hull.PROP), (-math.pi / 2, 0, 0), .92)
    for m in bpy.data.materials:
        m.use_nodes = True; B = m.node_tree.nodes.get('Principled BSDF'); N, L = m.node_tree.nodes, m.node_tree.links
        if not B: continue
        if m.name in ('sub_skin', 'number'):
            t = lambda f, d=1: (lambda q: (setattr(q, 'image', bpy.data.images.load(f)), setattr(q.image.colorspace_settings, 'name', 'Non-Color') if d else None, q)[-1])(N.new('ShaderNodeTexImage'))
            if m.name == 'number': c = t(P + '_num.png', 0); L.new(c.outputs[0], B.inputs['Base Color']); L.new(c.outputs[1], B.inputs['Alpha']); continue
            c, n, r = t(P + '_c.png', 0), t(P + '_n.png'), t(P + '_r.png'); L.new(c.outputs[0], B.inputs['Base Color']); nm = N.new('ShaderNodeNormalMap'); L.new(n.outputs[0], nm.inputs['Color']); L.new(nm.outputs[0], B.inputs['Normal']); se = N.new('ShaderNodeSeparateColor'); L.new(r.outputs[0], se.inputs[0]); L.new(se.outputs[1], B.inputs['Roughness']); L.new(se.outputs[2], B.inputs['Metallic'])
        elif m.name == 'glass': B.inputs['Base Color'].default_value = (.25, .5, .75, 1); B.inputs['Alpha'].default_value = .22; B.inputs['Roughness'].default_value = .04
        elif m.name.startswith('glow'): B.inputs['Emission Color'].default_value = (1, .97, .9, 1) if m.name == 'glow_lamp' else (1, .45, .1, 1) if m.name == 'glow_nav' else (.1, .55, 1, 1); B.inputs['Emission Strength'].default_value = 5
    V = dict(a=((8.4, 3.2, 8.8), (0, -.2, -2.6), 38), b=((13, .3, -2.76), (0, .2, -2.76), 44), c=((-7.8, 3.2, -13.6), (0, -.2, -2.8), 38), f=((3.2, 2.7, -1.0), (0, .9, -4.0), 55))
    for n in (sys.argv[5] if len(sys.argv) > 5 else 'ac'): e, l, f = V[n]; kit.shoot(f'./sub5/p{n}.jpg', e, l, f, (1200, 675), 14, sun=(50, 30), sea=False)
