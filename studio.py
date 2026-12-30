import bpy as b, os, math,random
from mathutils import Vector,Matrix
from math import *
o=b.ops
o.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.fps=20
o.import_scene.gltf(filepath=os.path.abspath('host.glb'))
s.frame_set(1)
a=next(i for i in s.objects if i.type=='ARMATURE')
for p in a.pose.bones:
 if p.name.startswith(('Hips','Head','LeftEye','LeftUp','LeftLeg','LeftFoot','LeftHand_','RightHand_')): print(p.name,a.matrix_world@p.head)
print(a.animation_data.action.frame_range)
import bmesh
random.seed(3)
s.frame_start=16;s.frame_end=610
s.frame_set(16)
bag=a.animation_data.action.layers[0].strips[0].channelbags[0]
for f in list(bag.fcurves):
 if any(k in f.data_path for k in ['Leg','Foot','Toe','Hips']):bag.fcurves.remove(f)
for p in a.pose.bones:
 if 'UpLeg' in p.name or p.name.startswith(('LeftLeg','RightLeg')):
  w=a.matrix_world@p.matrix
  w=w.to_3x3().to_4x4()
  p.matrix=a.matrix_world.inverted()@Matrix.Translation(a.matrix_world@p.head)@Matrix.Rotation(radians(-85 if 'Up' in p.name else 85),4,'X')@w
  b.context.view_layer.update()
for i in list(s.objects):
 if not i.parent:i.location.z-=.46
b.context.view_layer.update()
for p in a.pose.bones:
 if 'LeftLeg' in p.name or 'LeftFoot' in p.name or 'Head_' in p.name:print(p.name,a.matrix_world@p.head)
D=b.data
def mat(n,h,e=0,m=0):
 t=D.materials.new(n);t.use_nodes=True
 c=tuple((v/255)**2.2 for v in bytes.fromhex(h))+(1,)
 t.diffuse_color=c
 q=t.node_tree.nodes.get('Principled BSDF').inputs
 q['Base Color'].default_value=c;q['Metallic'].default_value=m
 q['Emission Color'].default_value=c;q['Emission Strength'].default_value=e
 return t
black=mat('Graphite','191a21');steel=mat('Steel','797880',0,.75);pad=mat('Leather','303038');red=mat('Velvet','78122a');wood=mat('Maple','ce965f');gold=mat('Amber','ffae25',4);lit=mat('Ruby','ff3021',4);cream=mat('Paper','ffebcd');white=mat('Panel','fff1dd',3);navy=mat('Midnight','172237');amber=mat('Brass','d48b3a',0,.65)
def obj(n,data,P):
 x=D.objects.new(n,data);s.collection.objects.link(x);x.location=P;return x
def shape(P,S,M,k=0,r=0,n='Set'):
 bm=bmesh.new()
 if k==0:bmesh.ops.create_cube(bm,size=1)
 elif k==1:bmesh.ops.create_cone(bm,cap_ends=True,segments=24,radius1=1,radius2=1,depth=1)
 else:bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=12,radius=1)
 bmesh.ops.scale(bm,vec=S,verts=list(bm.verts))
 me=D.meshes.new(n);bm.to_mesh(me);bm.free();me.materials.append(M)
 x=obj(n,me,P)
 if r:
  mod=x.modifiers.new('Soft edges','BEVEL');mod.width=r;mod.segments=3
 return x
def box(P,S,M,r=.005,n='Set'):return shape(P,S,M,0,r,n)
def rod(A,B,r,M=black):
 d=Vector(B)-Vector(A);x=shape(Vector(A)+d/2,(r,r,d.length),M,1,.001,'Hardware');x.rotation_euler=d.to_track_quat('Z','Y').to_euler();return x
def cyl(x,y,z,r,h,m=black):return rod((x,y,z),(x,y,z+h),r,m)
def bulb(P,S,M):return shape(P,S,M,2)
def line(pts,r,M):
 c=D.curves.new('Cable','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=2
 l=c.splines.new('POLY');l.points.add(len(pts)-1)
 for p,v in zip(l.points,pts):p.co=(*v,1)
 c.materials.append(M);return obj('Cable',c,(0,0,0))
def label(txt,P,size,M):
 c=D.curves.new(txt,'FONT');c.body=txt;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.003;c.bevel_depth=.0015;c.materials.append(M)
 x=obj(txt,c,P);x.rotation_euler.x=pi/2;return x
def light(P,power,color,size,target=None):
 L=D.lights.new('Softbox','AREA' if target else 'POINT');L.energy=power;L.color=color
 x=obj('Studio light',L,P)
 if target:L.shape='DISK';L.size=size;x.rotation_euler=(Vector(target)-Vector(P)).to_track_quat('-Z','Y').to_euler()
 else:L.shadow_soft_size=size
# brick walls assembled as single mesh
brick=[mat('Brick',h) for h in ['87493b','774638','693c38','965846','75483e','5a3830']]
for side in range(2):
 bm=bmesh.new()
 for j in range(30):
  for i in range(23):
   u=-3.4+i*.31+.155*(j%2)
   v=bmesh.ops.create_cube(bm,size=1)['verts']
   bmesh.ops.scale(bm,vec=(.3,.04,.092) if not side else (.04,.3,.092),verts=v)
   bmesh.ops.translate(bm,vec=(u,1.8,j*.1+.05) if not side else (-3.15,u-1.1,j*.1+.05),verts=v)
   idx=random.randrange(6)
   for f in v[0].link_faces:f.material_index=idx
   for w in v:
    for f in w.link_faces:f.material_index=idx
 me=D.meshes.new('Masonry');bm.to_mesh(me);bm.free()
 for m in brick:me.materials.append(m)
 x=obj('Brickwork',me,(0,0,0));mod=x.modifiers.new('Edges','BEVEL');mod.width=.003
 box((0,1.84,1.5) if not side else (-3.19,-1.2,1.5),(7,.06,3) if not side else (.06,7,3),mat('Mortar','927668'))
 verts=[((i*.02-3.2,-4+.055*cos(i*.53),z) if side else (3+.055*cos(i*.53),i*.02-4.1,z)) for i in range(323) for z in (.015,3)]
 me=D.meshes.new('Drape');me.from_pydata(verts,[],[(i,i+1,i+3,i+2) for i in range(0,644,2)]);me.materials.append(red);obj('Burgundy drapes',me,(0,0,0))
 for f in me.polygons:f.use_smooth=True
for i in range(12):
 for j in range(12):box((i*.55-3,j*.55-4.35,-.03),(.55,.55,.06),black if (i+j)%2 else pad,0,'Carpet')
box((0,-1,3.05),(7,7,.1),black)
for x in [-1.6,0,1.6]:
 for y in [-2.4,.1]:box((x,y,2.985),(.65,1.12,.025),white)
# grain
tree=wood.node_tree
def node(k):return tree.nodes.new('ShaderNode'+k)
uv=node('TexCoord');scale=node('VectorMath');scale.operation='MULTIPLY';scale.inputs[1].default_value=(2,70,20)
noise=node('TexNoise');ramp=node('ValToRGB')
ramp.color_ramp.elements[0].color=(.19,.075,.026,1);ramp.color_ramp.elements[1].color=(.94,.6,.31,1)
for src,dst in [(uv.outputs['Object'],scale.inputs[0]),(scale.outputs[0],noise.inputs[0]),(noise.outputs[0],ramp.inputs[0]),(ramp.outputs[0],tree.nodes.get('Principled BSDF').inputs[0])]:tree.links.new(src,dst)
box((0,-.98,.765),(3,1.36,.07),wood,.009,'Interview desk')
box((-1.95,-.98,.765),(.9,3.6,.07),wood,.009,'Producer desk')
for x in [-2.28,-1.62,1.38]:
 for y in ([-2.65,.69] if x<0 else [-1.54,-.42]):
  box((x,y,.37),(.072,.072,.74),steel);box((x,y,.01),(.12,.12,.02),steel)
for y,k in [(0,1),(-1.96,-1)]:
 box((0,y,.461),(.54,.51,.1),pad,.048,'Seat');box((0,y+.24*k,.79),(.53,.095,.64),black,.045,'Backrest')
 cyl(0,y,.06,.045,.36,steel)
 for i in range(5):
  x1=.31*cos(i*1.257);y1=y+.31*sin(i*1.257);rod((0,y,.12),(x1,y1,.065),.022,steel);bulb((x1,y1,.04),(.04,)*3,black)
 x=.69*k;Y=y-.43*k
 cyl(x,Y,.8,.061,.04);A=(x,Y,.84);B=(x+.115*k,Y,1.39);C=(.19*k,y-.29*k,1.27)
 for U,V in [(A,B),(B,C)]:
  for h in [0,.03]:rod(Vector(U)+Vector((0,0,h)),Vector(V)+Vector((0,0,h)),.012)
 for P in [A,B,C]:bulb(P,(.031,)*3,pad)
 rod(C,(.093*k,y-.252*k,1.247),.014,steel)
 rod((.126*k,y-.29*k,1.19),(.072*k,y-.218*k,1.285),.034)
 bulb((.072*k,y-.218*k,1.285),(.036,.036,.044),black)
 line([A,B,(.38*k,Y,1.27),C,(.126*k,y-.29*k,1.19)],.004,black)
box((-.48,1.71,1.63),(2.18,.09,.81),black,.04,'Marquee')
label('T H E',(-.48,1.65,1.9),.116,lit);label('JOE ROGAN',(-.48,1.65,1.65),.336,gold);label('E X P E R I E N C E',(-.48,1.65,1.387),.129,lit)
for z in [1.32,1.95]:
 for x in [-1.47,.51]:bulb((x,1.645,z),(.019,)*3,gold)
for i in range(13):box((1.68,1.73,1.81-i*.066),(1.6,.055,.064),pad if i%2 else steel)
box((1.23,1.69,1.611),(.7,.04,.46),navy)
for i in range(9):
 for j in range(5+i%2):label('*',(.94+j*.112+.056*(1-i%2),1.661,1.79-i*.047),.069,cream)
for x,y in [(-.55,-.49),(-.69,-.55),(.41,-1.41)]:
 cyl(x,y,.8,.036,.16,steel);cyl(x,y,.856,.037,.06,navy);bulb((x,y,.96),(.036,.036,.025),steel);cyl(x,y,.98,.019,.023,cream)
for x,y in [(.42,-.57),(-.4,-1.36)]:
 cyl(x,y,.8,.039,.159);cyl(x,y,.956,.038,.004,steel);cyl(x,y,.814,.04,.006,amber)
box((-.23,-.52,.809),(.265,.18,.018),navy).rotation_euler.z=.15
box((-.23,-.52,.82),(.255,.175,.006),cream).rotation_euler.z=.15
rod((-.29,-.58,.83),(-.18,-.49,.83),.006)
cyl(1.13,-1,.8,.137,.04);bulb((1.13,-1,.99),(.119,.112,.18),mat('Salt','ff6737',2))
light((.97,-1,1),14,(1,.19,.04),.13)
for y in [-1.45,-.66]:
 box((-1.94,y,1.13),(.056,.74,.43),black);box((-1.904,y,1.13),(.015,.7,.39),navy)
 cyl(-1.94,y,.8,.027,.25);box((-1.94,y,.81),(.25,.33,.02),black)
for x,y in [(2.21,-.51),(-1.15,-2.62)]:
 for i in range(3):rod((x,y,1.27),(x+.36*cos(i*2.094),y+.36*sin(i*2.094),.02),.017)
 box((x,y,1.36),(.21,.17,.16),black);rod((x,y,1.37),(x,y+.2,1.37),.055);bulb((x+.08,y+.09,1.41),(.008,)*3,lit)
light((-1,-1.5,2.61),145,(1,.78,.61),1.6,(0,0,1))
light((1.9,-1.4,2.2),95,(.7,.81,1),1.4,(0,0,1))
light((.46,1.1,2.4),115,(1,.54,.27),.95,(0,0,1))
light((-1,1.4,1.7),19,(1,.24,.035),.45)
light((0,-2.8,2.47),125,(1,.69,.46),1.8,(0,-1,1))
def cam(n,P,T,l):
 c=obj(n,D.cameras.new(n),P);c.data.lens=l;c.rotation_euler=(Vector(T)-Vector(P)).to_track_quat('-Z','Y').to_euler();return c
wide=cam('Room',(2.73,-3.38,1.93),(-.36,-.79,1.03),25)
s.camera=cam('Host',(-.43,-1.81,1.44),(0,0,1.14),32)
s.render.engine='CYCLES';s.cycles.samples=4;s.cycles.use_denoising=True
s.render.resolution_x=960;s.render.resolution_y=540;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
exec(open('extra.py').read())
exec(open('guest.py').read())
o.file.pack_all()
o.wm.save_as_mainfile(filepath=os.path.abspath('Studio.blend'))
for name,c in [('Guest',guest),('Room',wide)]:
 s.camera=c;s.render.filepath=os.path.abspath(name+'.png');o.render.render(write_still=True)

exec(open('export.py').read())

