"""look.py VIEWS DET OUT : pictures of the cabin made in Blender with its real surfaces, to check the shapes by eye"""
import sys, time; sys.path[:0] = ['/home/user/cab5', '/home/user/sub5', '/home/user/suit']
import bpy, kit, math, numpy as np
from kit import *
PI = math.pi
from mats import M as MT, GLOW, BUMP
kit.DET = float(sys.argv[2]); import inside, hull
t0 = time.time(); D = '/home/user/cab5/tex/'
def material(n):
    m = bpy.data.materials.get(n)
    if m: return m
    m = bpy.data.materials.new(n); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']
    if n.startswith(('screen', 'monitor', 'brew')): b.inputs['Base Color'].default_value = (.01, .03, .04, 1); b.inputs['Emission Color'].default_value = (.05, .35, .8, 1); b.inputs['Emission Strength'].default_value = .05 if sys.argv[1] == 'env' else .5; return m
    if n in GLOW: b.inputs['Emission Color'].default_value = (*GLOW[n], 1); b.inputs['Emission Strength'].default_value = 6 if n == 'glow_white' else 2; return m
    if n == 'glass': b.inputs['Transmission Weight'].default_value = 1; b.inputs['Roughness'].default_value = .02; b.inputs['IOR'].default_value = 1.01; b.inputs['Alpha'].default_value = .15; return m
    if n not in MT: print('no surface', n); return m
    tex, col, metal, rough = MT[n]; b.inputs['Metallic'].default_value = metal
    if not tex: b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; return m
    def img(s, data):
        q = N.new('ShaderNodeTexImage'); q.image = bpy.data.images.load(D + s, check_existing=True)
        if data: q.image.colorspace_settings.name = 'Non-Color'
        return q
    c = img(tex + '_c.jpg', 0); mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.clamp_result = False; mx.inputs[0].default_value = 1; L.new(c.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (*col, 1); L.new(mx.outputs[2], b.inputs['Base Color'])
    if tex == 'labels': b.inputs['Roughness'].default_value = .45; return m
    d = img(tex + '_d.jpg', 1); s = N.new('ShaderNodeSeparateColor'); L.new(d.outputs[0], s.inputs[0]); cb = N.new('ShaderNodeCombineColor'); L.new(s.outputs[0], cb.inputs[0]); L.new(s.outputs[1], cb.inputs[1]); cb.inputs[2].default_value = 1; nm = N.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = BUMP.get(n, 1); L.new(cb.outputs[0], nm.inputs[1]); L.new(nm.outputs[0], b.inputs['Normal']); r = N.new('ShaderNodeMath'); r.operation = 'MULTIPLY'; r.inputs[1].default_value = rough; L.new(s.outputs[2], r.inputs[0]); L.new(r.outputs[0], b.inputs['Roughness']); return m
kit.material = material; kit.reset(); W = Matrix([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1]]); O = {}
at = lambda o, m: setattr(o, 'matrix_world', W @ Matrix(np.asarray(m).tolist()) @ W.inverted())
for q in (*inside.cabin(), inside.seat(), inside.stick()): o = O[q.name] = q.make(); print(o.name, sum(len(f) - 2 for f in q.F), round(time.time() - t0, 1), flush=True)
o = O['stick']; o2 = o.copy(); bpy.context.collection.objects.link(o2); a, b, c = inside.STICK; at(o, X((a, b, c), (.12, 0, .16))); at(o2, X((-a, b, c), (.12, 0, -.16))); at(O['seat'], X((0, inside.FL, inside.PARK if 'P' in sys.argv[1] else inside.PIL)))
g = hull.glass().make(); g.data.transform(W @ Matrix.Translation(hull.MOVE.tolist()) @ Matrix.Scale(2, 4) @ W.inverted())
def light(m, sx, sy, e, c): l = bpy.data.lights.new('t', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.energy = sx, sy, e; l.color = c; q = bpy.data.objects.new('t', l); bpy.context.collection.objects.link(q); at(q, m)
for s in (-1, 1):
    for z0, z1 in inside.LAMPS: zc = (z0 + z1) / 2; a = 1.17 if s > 0 else PI - 1.17; light(inside.frame(inside.ring_at(zc, a, .14), -inside.inward(zc, a), (0, 0, 1)), .07, z0 - z1, 16 * (z0 - z1), (.86, .95, 1))
light(inside.frame((.92, -.6, -2.58), (1, 0, 0)), 1.0, .3, 8, (.1, .5, 1)); light(inside.frame((-1.2, .4, -2.36), (-1, 0, 0)), 1.0, .5, 7, (.3, .7, 1))
w = bpy.context.scene.world or bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.004, .012, .018, 1) if sys.argv[1] == 'env' else (.02, .11, .19, 1)
if 'B' in sys.argv[1]: w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); [light(X((q, -.45, .1), (PI, 0, 0)), .3, .3, 6, (1, 1, 1)) for q in (-.5, .5)]
V = dict(y=((.0, -.50, -.12), (0, -.92, .36), 90), x=((.50, -.62, .06), (.1, -.92, .34), 85), a=((0, .27, -.26), (0, .05, 1), 92), b=((0, .62, -1.0), (0, .1, -5), 88), c=((-.35, .62, -2.5), (1.6, -.1, -2.7), 88), d=((.35, .62, -2.4), (-1.6, .1, -2.45), 88), e=((.1, .62, -3.2), (-.2, .1, -5.3), 85), f=((0, .60, -3.3), (0, .05, 0), 80), g=((-.5, .5, -4.0), (1.3, -.2, -4.6), 75), h=((.9, .5, -1.9), (-.1, -.4, -1.0), 65), i=((1.0, .75, 1.35), (0, -.35, -.4), 60), j=((.4, .1, -2.6), (0, 1.5, -3.8), 80), k=((.55, -.1, -2.1), (0, -.35, -1.3), 60))
if sys.argv[1] == 'env':
    S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 40; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 1024, 512; S.view_settings.view_transform = 'Standard'; S.view_settings.exposure = 1.16; S.render.image_settings.file_format = 'JPEG'; S.render.image_settings.quality = 90; S.render.filepath = sys.argv[3]
    c = bpy.data.cameras.new('c'); c.type = 'PANO'; c.panorama_type = 'EQUIRECTANGULAR'; q = bpy.data.objects.new('c', c); S.collection.objects.link(q); q.location = (0, 2.5, .35); q.rotation_euler = (PI / 2, 0, 0); S.camera = q; bpy.ops.render.render(write_still=True); sys.exit()
for n in sys.argv[1].replace('P', '').replace('B', ''): e, l, f = V[n]; kit.shoot(f'{sys.argv[3]}{n}.jpg', e, l, f, (960, 540), int(sys.argv[4]) if len(sys.argv) > 4 else 10, sea=False); print(n, round(time.time() - t0, 1), flush=True)
