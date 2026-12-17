import bpy, sys
src, texp, out = sys.argv[-3:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
ob = [o for o in bpy.context.scene.objects if o.type == 'MESH'][0]
bpy.context.view_layer.objects.active = ob; ob.select_set(True)
ob.name = 'Head'; ob.data.name = 'Head'
# merge the split vertices Tripo leaves along UV seams, so smoothing doesn't tear the surface open
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
print('verts', len(ob.data.vertices), 'faces', len(ob.data.polygons))
# one level of Catmull-Clark: removes the faceting, keeps the UVs
m = ob.modifiers.new('sub', 'SUBSURF'); m.levels = 1; m.render_levels = 1; m.uv_smooth = 'PRESERVE_BOUNDARIES'; m.quality = 3
m2 = ob.modifiers.new('cs', 'CORRECTIVE_SMOOTH'); m2.factor = 0.35; m2.iterations = 3; m2.smooth_type = 'LENGTH_WEIGHTED'; m2.use_only_smooth = True
bpy.ops.object.modifier_apply(modifier='sub'); bpy.ops.object.modifier_apply(modifier='cs')
bpy.ops.object.shade_smooth()
print('after: verts', len(ob.data.vertices), 'faces', len(ob.data.polygons))
# swap in the new texture
mat = ob.data.materials[0]; mat.name = 'Skin'
img = bpy.data.images.load(texp); img.name = 'Color'
for n in mat.node_tree.nodes:
    if n.type == 'TEX_IMAGE': n.image = img
bsdf = mat.node_tree.nodes['Principled BSDF']
bsdf.inputs['Roughness'].default_value = 0.62; bsdf.inputs['Metallic'].default_value = 0.0
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, use_selection=True,
    export_image_format='JPEG', export_jpeg_quality=88, export_normals=True, export_texcoords=True,
    export_tangents=False, export_materials='EXPORT')
