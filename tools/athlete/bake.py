import bpy,json,numpy as np
from mathutils import Matrix
r=json.load(open('rig.json'));bp=bpy
bp.ops.wm.read_factory_settings(use_empty=True)
mesh=bp.data.meshes.new('Athlete');mesh.from_pydata(r['v'],[],r['faces']);mesh.update()
obj=bp.data.objects.new('Athlete',mesh);bp.context.collection.objects.link(obj)
arm=bp.data.armatures.new('Rig');rig=bp.data.objects.new('Rig',arm);bp.context.collection.objects.link(rig)
bp.context.view_layer.objects.active=rig
bp.ops.object.mode_set(mode='EDIT')
for name in r['weights']:
 b=arm.edit_bones.new(name);b.head=(0,0,0);b.tail=(0,1,0)
bp.ops.object.mode_set(mode='OBJECT')
for name,pairs in r['weights'].items():
 g=obj.vertex_groups.new(name=name)
 for i,w in pairs:
  if i<len(r['v']):g.add([i],w,'REPLACE')
mod=obj.modifiers.new('Rig','ARMATURE');mod.object=rig;mod.use_deform_preserve_volume=True
smooth=obj.modifiers.new('Smooth','SMOOTH');smooth.factor=.48;smooth.iterations=2
frames=[]
for pose in r['frames']:
 for name,m in pose.items():rig.pose.bones[name].matrix_basis=Matrix(m)
 bp.context.view_layer.update()
 ev=obj.evaluated_get(bp.context.evaluated_depsgraph_get());pos=np.empty(len(r['v'])*3,dtype=np.float32)
 ev.data.vertices.foreach_get('co',pos);frames.append(pos.reshape(-1,3))
np.save('posed.npy',np.stack(frames))
