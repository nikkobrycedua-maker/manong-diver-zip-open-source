# quick clay pictures with Blender's Cycles, for checking shapes. usage: look(meshes, out, views)
import bpy, math, numpy as np
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=12; s.cycles.use_denoising=False; s.cycles.device='CPU'; s.render.film_transparent=False
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.6,.63,.68,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
    l=bpy.data.lights.new('l','SUN'); l.energy=3; l.angle=.2; o=bpy.data.objects.new('l',l); o.rotation_euler=(.9,.2,.7); s.collection.objects.link(o); return s
def add(s,name,V,F,color=(.6,.6,.6),rough=.5,img=None,UV=None,FU=None,vc=None):
    # y up, facing z  ->  Blender: z up, facing -y
    v=np.stack([V[:,0],-V[:,2],V[:,1]],1); m=bpy.data.meshes.new(name); m.from_pydata(v.tolist(),[],[list(map(int,f)) for f in F]); m.polygons.foreach_set('use_smooth',[True]*len(m.polygons)); m.update()
    mt=bpy.data.materials.new(name); mt.use_nodes=True; n=mt.node_tree.nodes['Principled BSDF']; n.inputs['Base Color'].default_value=(*color,1); n.inputs['Roughness'].default_value=rough; m.materials.append(mt); m.materials[0]=mt
    if img is not None:
        u=m.uv_layers.new(name='uv'); u.data.foreach_set('uv',UV[FU.reshape(-1)].astype(np.float32).reshape(-1)); t=mt.node_tree.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img); mt.node_tree.links.new(t.outputs[0],n.inputs['Base Color'])
    o=bpy.data.objects.new(name,m); s.collection.objects.link(o); return o
def shoot(s,out,frm,at,scale,res=(500,700)):
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=scale; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); import mathutils
    f=mathutils.Vector((frm[0],-frm[2],frm[1])); a=mathutils.Vector((at[0],-at[2],at[1])); o.location=f; o.rotation_euler=(a-f).to_track_quat('-Z','Y').to_euler(); s.camera=o; s.render.resolution_x,s.render.resolution_y=res; s.render.filepath=out; s.render.image_settings.file_format='JPEG'; bpy.ops.render.render(write_still=True)
