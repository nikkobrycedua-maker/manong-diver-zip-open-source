"""export.py full | web  -> one .glb with the boat parts and the 12 pieces of gear, sharing their surfaces"""
import sys; sys.path.insert(0, '/home/user/blend'); import kit; from kit import *
web = sys.argv[1] == 'web'
if web: kit.DET = .5
import boat, gear
reset(); obs = []
for k, f in boat.ALL.items(): kit.RNG = boat.RNG = np.random.default_rng(7 + len(k)); obs.append(f().make()); print('part', k, sum(len(q.vertices) - 2 for q in obs[-1].data.polygons))
if web:
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); obs = [bpy.context.view_layer.objects.active]; obs[0].name = obs[0].data.name = 'SM_Bangka'
for k, f in gear.ALL.items(): o = f().make(); o.name = o.data.name = ('gear_' + k) if web else o.name; obs.append(o)
for o in obs: print(o.name, sum(len(q.vertices) - 2 for q in o.data.polygons), len(o.data.materials))
export(f'/home/user/blend/{"web_raw" if web else "BoatAndGear"}.glb', obs)
