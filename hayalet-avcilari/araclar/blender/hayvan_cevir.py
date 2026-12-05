"""Hayalet Avcıları HYV1: Meshy hayvan modelini (timsah, kedi, köpek: dört ayaklı iskeletli; kuş: iskeletsiz) oyuna uygun küçük GLB'ye çevirir.

Çalıştırma (başsız, Blender 4.0):
  blender -b -P araclar/blender/hayvan_cevir.py -- <kod> [ucgen=<hedef>] [doku=<px>] [cikis=<glb>]
  ham gorsel/hammeshy/hayvan-<kod>.glb  ->  www/model/hayvan-<kod>.glb

Hat (çizim yok, yalnız modelin kendisi):
  1. İçe aktar; Meshy'nin eklediği "Icosphere" yardımcı ağı ve animasyon atılır; iskelet (varsa) olduğu gibi kalır (kemik adları oyunda
     bacak/kuyruk/çene sallamak için kullanılır).
  2. Ağ üçgen bütçesine indirilir (çökertme/Decimate, ağırlık gruplarını korur, UV dikişleri korunur).
  3. Malzeme yalnız baseColor dokusuyla yeniden kurulur (doku px'e küçültülür, JPEG); normal/metalik-pürüzlülük dokuları atılır.
  4. GLB olarak yazılır (iskelet var, animasyon yok).
"""
import os
import sys

import bpy

KOK = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
VARSAYILAN = {'timsah': 4200, 'kedi': 3600, 'kopek': 4200, 'kus': 3200}


def argumanlar():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if not a:
        raise SystemExit('kullanım: blender -b -P hayvan_cevir.py -- <kod> [ucgen=N] [doku=px] [cikis=glb]')
    o = {'kod': a[0]}
    for s in a[1:]:
        if '=' in s:
            k, v = s.split('=', 1)
            o[k] = v
    return o


def main():
    o = argumanlar()
    kod = o['kod']
    hedef = int(o.get('ucgen', VARSAYILAN.get(kod, 4000)))
    doku = int(o.get('doku', 512))
    ham = os.path.join(KOK, 'gorsel', 'hammeshy', f'hayvan-{kod}.glb')
    cikis = o.get('cikis') or os.path.join(KOK, 'www', 'model', f'hayvan-{kod}.glb')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=ham)
    meshler = [x for x in bpy.data.objects if x.type == 'MESH']
    ana = max(meshler, key=lambda x: len(x.data.polygons))
    for x in meshler:
        if x is not ana:
            bpy.data.objects.remove(x)
    for x in bpy.data.objects:
        if x.animation_data:
            x.animation_data_clear()
    for ac in list(bpy.data.actions):
        bpy.data.actions.remove(ac)
    # baseColor dokusu (malzemeyi atmadan önce)
    resim = None
    for m in ana.data.materials:
        if m and m.node_tree:
            for n in m.node_tree.nodes:
                if n.type == 'BSDF_PRINCIPLED':
                    giris = n.inputs['Base Color']
                    if giris.links and giris.links[0].from_node.type == 'TEX_IMAGE':
                        resim = giris.links[0].from_node.image
    if resim is None:
        raise SystemExit('baseColor dokusu yok')
    bpy.context.view_layer.objects.active = ana
    for x in bpy.data.objects:
        x.select_set(x is ana)
    onceki = len(ana.data.polygons)
    # Üçgenleştir, sonra çökert (iskelet değiştiricisi sonra gelir: önce çökertme uygulanır)
    md = ana.modifiers.new('indir', 'DECIMATE')
    md.decimate_type = 'COLLAPSE'
    md.ratio = min(1.0, hedef / float(onceki))
    md.use_collapse_triangulate = True
    while ana.modifiers[0].name != md.name:
        bpy.ops.object.modifier_move_up(modifier=md.name)
    bpy.ops.object.modifier_apply(modifier=md.name)
    # malzeme: yalnız baseColor (küçültülmüş)
    resim.scale(doku, doku)
    mal = bpy.data.materials.new('hayvan')
    mal.use_nodes = True
    nt = mal.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    cik = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = resim
    bsdf.inputs['Roughness'].default_value = 0.85
    bsdf.inputs['Metallic'].default_value = 0.0
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    nt.links.new(bsdf.outputs['BSDF'], cik.inputs['Surface'])
    ana.data.materials.clear()
    ana.data.materials.append(mal)
    for im in list(bpy.data.images):
        if im is not resim and im.users == 0:
            bpy.data.images.remove(im)
    kalan = len(ana.data.polygons)
    os.makedirs(os.path.dirname(cikis), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=cikis, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=82,
                              export_animations=False, export_skins=True, export_apply=False, export_yup=True,
                              export_normals=True, export_tangents=False, export_materials='EXPORT', use_selection=False)
    print(f'HYV1 {kod}: {onceki} -> {kalan} üçgen, doku {doku}px, {os.path.getsize(cikis)//1024} KB -> {cikis}')


main()
