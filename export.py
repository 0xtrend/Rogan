o.object.select_all(action='DESELECT')
for x in s.objects:
 if x.type in ['CURVE','FONT']:x.select_set(True);b.context.view_layer.objects.active=x
o.object.convert(target='MESH')
o.export_scene.gltf(filepath=os.path.abspath('Studio.glb'),export_apply=True,export_frame_range=True,export_animation_mode='SCENE',export_copyright=s['Credit'])
