old=set(s.objects)
o.import_scene.gltf(filepath=os.path.abspath('guest.glb'))
new=set(s.objects)-old
g=next(i for i in new if i.type=='ARMATURE')
g.name='Guest rig'
def bone(name):return next(p for p in g.pose.bones if p.name.startswith(name+'_'))
def rotate(p,rot):
 w=g.matrix_world@p.matrix
 p.matrix=g.matrix_world.inverted()@Matrix.Translation(w.translation)@rot@w.to_3x3().to_4x4()
 b.context.view_layer.update()
def rot(angle,axis):return Matrix.Rotation(radians(angle),4,axis)
for side,k in [('Left',1),('Right',-1)]:
 rotate(bone(side+'UpLeg'),rot(-85,'X'))
 rotate(bone(side+'Leg'),rot(85,'X'))
 R=rot(-19,'X')@rot(76*k,'Y')
 rotate(bone(side+'Arm'),R)
 rotate(bone(side+'ForeArm'),rot(-76*k,'Z')@rot(-8*k,'Y')@R.inverted())
for x in new:
 if not x.parent:x.matrix_world=Matrix.Translation((0,-1.96,-.36))@rot(180,'Z')@x.matrix_world
b.context.view_layer.update()
before=set(s.objects)
for k in [-1,1]:
 bulb((.098*k,-1.965,1.303),(.033,.057,.066),black)
 bulb((.122*k,-1.965,1.303),(.014,.047,.052),pad)
 rod((.135*k,-1.965,1.295),(.135*k,-1.965,1.31),.011,amber)
for y in [-1.98,-1.965,-1.95]:line([(.117*cos(i*pi/40),y,1.31+.162*sin(i*pi/40)) for i in range(41)],.009,black)
b.context.view_layer.update()
head=bone('Head')
for x in set(s.objects)-before:
 w=x.matrix_world.copy();x.parent=g;x.parent_type='BONE';x.parent_bone=head.name;b.context.view_layer.update();x.matrix_world=w
base=head.matrix.copy()
for frame,pitch,yaw in [(16,0,0),(68,-3,5),(100,0,2),(110,7,2),(119,0,2),(128,4,2),(139,0,2),(212,-3,-6),(305,2,3),(360,-2,0),(380,6,0),(395,0,0),(470,2,-5),(545,-3,4),(610,0,0)]:
 head.matrix=base
 rotate(head,rot(yaw,'Z')@rot(pitch,'X'))
 head.keyframe_insert(data_path='rotation_quaternion',frame=frame)
s.frame_set(16)
s['Credit']+=' | Charlie kirk (FREEDOM Shirt) by 1PlayerChryyzz, CC BY 4.0, seated and animated with headphones. https://sketchfab.com/models/5221d24464ae48a3b6e1ce24c416d608'
guest=cam('Guest',(.43,-.15,1.44),(0,-1.96,1.15),34)
light((.9,-1.15,2.1),54,(1,.82,.67),.9,(0,-1.96,1.3))
s.camera=guest
s.render.resolution_percentage=125
s.cycles.samples=4

