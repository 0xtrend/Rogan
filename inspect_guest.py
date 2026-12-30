import bpy as b, os
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=os.path.abspath('guest.glb'))
g=next(i for i in b.context.scene.objects if i.type=='ARMATURE')
for p in g.pose.bones:
 if not any(k in p.name for k in ['Thumb','Ring','Middle','Pinky','Index','Right']):print(p.name,g.matrix_world@p.head)
