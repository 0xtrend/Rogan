before=set(s.objects)
for k in [-1,1]:
 bulb((-.013+.102*k,.018,1.323),(.031,.058,.068),black)
 bulb((-.013+.125*k,.018,1.323),(.014,.047,.052),pad)
 rod((-.013+.137*k,.018,1.317),(-.013+.139*k,.018,1.33),.011,amber)
for y in [.002,.015,.028]:line([(-.013+.122*cos(i*pi/40),y,1.331+.168*sin(i*pi/40)) for i in range(41)],.009,black)
b.context.view_layer.update()
for x in set(s.objects)-before:
 w=x.matrix_world.copy();x.parent=a;x.parent_type='BONE';x.parent_bone='Head_06';b.context.view_layer.update();x.matrix_world=w
s.render.resolution_percentage=150
s.cycles.samples=10
s.view_settings.exposure=-.65
s.render.fps=25
s['Credit']='Talking Character, Joe Rogan, for Narration by LasquetiSpice, CC BY 4.0, seated adaptation. https://sketchfab.com/models/0944c178fbbe456fafdea525f0f0ea4b'
for area in b.context.screen.areas:
 if area.type=='VIEW_3D':
  area.spaces.active.region_3d.view_perspective='CAMERA'
  area.spaces.active.overlay.show_overlays=False
  area.spaces.active.shading.color_type='MATERIAL'
b.context.preferences.filepaths.save_version=0
