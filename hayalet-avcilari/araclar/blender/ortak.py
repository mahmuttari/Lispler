"""Hayalet Avcıları: Blender silah modelleri için ortak yardımcılar (SLH1).

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/silah_baloncuk.py
Birim: 1 Blender birimi = oyunda 1 birim (uc-avci.js). Eksenler: namlu +X, yukarı +Z, tutma yeri başlangıç noktasında
(el orada tutar). glTF'ye Y-yukarı olarak yazılır; uc-avci.js yükleyip +X'i oyunun -Y'sine (namlu yönü) çevirir.
Düşük poligon: silah başına ≤ 1500 üçgen (kontur kabuğu dahil). Malzemeler Principled; saydam hazne alfa ile.
"""
import math
import os
import sys

import bpy

KOK = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
MODEL_KLASOR = os.path.join(KOK, 'www', 'model')
RENDER_KLASOR = os.path.join(KOK, 'gorsel', 'hamsilah2')

_mat = {}


def sifirla():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mat.clear()


def renk(hexa):
    h = hexa.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b), 1.0)


def malzeme(ad, hexa, kaba=0.45, metal=0.0, isik=None, isik_guc=1.0, alfa=None):
    """Principled malzeme (önbellekli). isik: emisyon rengi; alfa < 1: saydam (glTF BLEND)."""
    if ad in _mat:
        return _mat[ad]
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = renk(hexa)
    p.inputs['Roughness'].default_value = kaba
    p.inputs['Metallic'].default_value = metal
    if isik:
        p.inputs['Emission Color'].default_value = renk(isik)
        p.inputs['Emission Strength'].default_value = isik_guc
    if alfa is not None and alfa < 1:
        p.inputs['Alpha'].default_value = alfa
        m.blend_method = 'BLEND'
        m.use_backface_culling = False
    _mat[ad] = m
    return m


def _bitir(o, m, ad, egim, bevel, bolum=2):
    o.name = ad
    o.data.materials.append(m)
    if bevel > 0:
        b = o.modifiers.new('bevel', 'BEVEL')
        b.width = bevel
        b.segments = bolum
        b.limit_method = 'ANGLE'
        b.angle_limit = math.radians(35)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def kutu(ad, boyut, yer, m, bevel=0.7, don=(0, 0, 0), bolum=1):
    bpy.ops.mesh.primitive_cube_add(size=1, location=yer, rotation=don)
    o = bpy.context.object
    o.scale = boyut
    bpy.ops.object.transform_apply(scale=True)
    return _bitir(o, m, ad, True, bevel, bolum)


def silindir(ad, r, uzun, yer, m, eksen='x', kenar=10, r2=None, bevel=0.0, don=None):
    """Silindir ya da (r2 verilirse) kesik koni. eksen: x, y, z. r = -eksen ucu... r2 = +eksen ucu yarıçapı."""
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=kenar, radius=r, depth=uzun, location=yer)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=kenar, radius1=r, radius2=r2, depth=uzun, location=yer)
    o = bpy.context.object
    if eksen == 'x':
        o.rotation_euler = (0, math.radians(90), 0)
    elif eksen == 'y':
        o.rotation_euler = (math.radians(90), 0, 0)
    if don:
        o.rotation_euler = don
    bpy.ops.object.transform_apply(rotation=True)
    return _bitir(o, m, ad, True, bevel)


def kure(ad, r, yer, m, olcek=(1, 1, 1), parca=8, halka=5):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=parca, ring_count=halka, radius=r, location=yer)
    o = bpy.context.object
    o.scale = olcek
    bpy.ops.object.transform_apply(scale=True)
    return _bitir(o, m, ad, True, 0)


def halka(ad, buyuk, kucuk, yer, m, eksen='x', parca=12, kesit=5):
    bpy.ops.mesh.primitive_torus_add(major_segments=parca, minor_segments=kesit, major_radius=buyuk, minor_radius=kucuk, location=yer)
    o = bpy.context.object
    if eksen == 'x':
        o.rotation_euler = (0, math.radians(90), 0)
    elif eksen == 'y':
        o.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.transform_apply(rotation=True)
    return _bitir(o, m, ad, True, 0)


def uygula_ve_birlestir(nesneler, ad):
    """Aynı malzemeli nesneleri tek ağda birleştirir (modifier'lar uygulanır)."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in nesneler:
        bpy.context.view_layer.objects.active = o
        for md in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=md.name)
        o.select_set(True)
    bpy.context.view_layer.objects.active = nesneler[0]
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = ad
    return o


def kontur(nesneler, kalin=0.55, hexa='#1b1030'):
    """Ters kabuk kontur: nesnelerin kopyasını birleştirir, içe katlı kalınlaştırır (yüzler ters), koyu malzeme.
    Oyunda ayrıca MeshBasicMaterial'e çevrilir (ad: 'kontur')."""
    kopyalar = []
    for o in nesneler:
        c = o.copy()
        c.data = o.data.copy()
        bpy.context.collection.objects.link(c)
        c.data.materials.clear()
        kopyalar.append(c)
    k = uygula_ve_birlestir(kopyalar, 'kontur')
    k.data.materials.append(malzeme('kontur', hexa, 1.0))
    dm = k.modifiers.new('kabuk', 'DISPLACE')
    dm.strength = kalin
    dm.mid_level = 0.0
    dm.direction = 'NORMAL'
    bpy.context.view_layer.objects.active = k
    bpy.ops.object.modifier_apply(modifier=dm.name)
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(k.data)
    bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.to_mesh(k.data)
    bm.free()
    k.data.materials[0].use_backface_culling = True
    return k


def grupla(nesneler):
    """Malzemeye göre birleştirir; ad: <malzeme>."""
    gruplar = {}
    for o in nesneler:
        gruplar.setdefault(o.data.materials[0].name, []).append(o)
    sonuc = []
    for ad, liste in gruplar.items():
        sonuc.append(uygula_ve_birlestir(liste, ad))
    return sonuc


def namlu_ucu(yer):
    """NML1: namlu ucu işareti. Boş nesne; GLB'de 'namlu_ucu' düğümü olur, oyun mermiyi ve namlu alevini bu noktadan çıkarır.
    yer = silahın görünen namlu ağzının orta noktası (Blender: namlu +X, yukarı +Z)."""
    bpy.ops.object.empty_add(type='PLAIN_AXES', location=yer, radius=0.6)
    o = bpy.context.object
    o.name = 'namlu_ucu'
    return o


def ucgen_say():
    n = 0
    for o in bpy.data.objects:
        if o.type == 'MESH':
            dg = bpy.context.evaluated_depsgraph_get()
            e = o.evaluated_get(dg)
            m = e.to_mesh()
            m.calc_loop_triangles()
            n += len(m.loop_triangles)
            e.to_mesh_clear()
    return n


def disa_aktar(ad):
    os.makedirs(MODEL_KLASOR, exist_ok=True)
    yol = os.path.join(MODEL_KLASOR, f'silah-{ad}.glb')
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(
        filepath=yol, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
        export_materials='EXPORT', export_image_format='NONE', export_cameras=False, export_lights=False,
        export_draco_mesh_compression_enable=False,
    )
    print(f'GLB {ad}: {os.path.getsize(yol)} bayt, {ucgen_say()} üçgen', {o.name: len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'})
    return yol


def render_kontur_ayari(sc):
    """Render konturu Freestyle ile (kabuk render'da gizli; oyunda kabuk kullanılır)."""
    k = bpy.data.objects.get('kontur')
    if k:
        k.hide_render = True
    sc.render.use_freestyle = True
    sc.render.line_thickness_mode = 'ABSOLUTE'
    sc.render.line_thickness = 1.6
    vl = sc.view_layers[0]
    vl.use_freestyle = True
    while vl.freestyle_settings.linesets:
        vl.freestyle_settings.linesets.remove(vl.freestyle_settings.linesets[0])
    ls = vl.freestyle_settings.linesets.new('kontur')
    ls.select_silhouette = True
    ls.select_border = True
    ls.select_crease = True
    ls.select_edge_mark = False
    st = ls.linestyle or bpy.data.linestyles.new('kontur')
    st.color = (0.106, 0.063, 0.188)
    st.thickness = 2.4
    ls.linestyle = st


def render_ikon(ad, olcek=None, merkez=None, cozunurluk=720, ornek=48):
    """Saydam arka planlı Cycles render (namlu sağa, hafif 3/4, yumuşak ışık + kenar ışığı): gorsel/hamsilah2/silah-<ad>.png."""
    os.makedirs(RENDER_KLASOR, exist_ok=True)
    sc = bpy.context.scene
    render_kontur_ayari(sc)
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = ornek
    sc.cycles.use_denoising = False
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.max_bounces = 4
    sc.cycles.transparent_max_bounces = 8
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = cozunurluk
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.filter_size = 1.2
    sc.view_settings.view_transform = 'Standard'
    # dünya: yumuşak, hafif mavimsi çevre ışığı
    w = bpy.data.worlds.new('d')
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.85, 0.9, 1.0, 1)
    bg.inputs['Strength'].default_value = 0.9
    sc.world = w
    if merkez is None:
        merkez = (14, 0, 2)
    # ortografik kamera: önden hafif sağdan ve yukarıdan (namlu sağa, biraz izleyiciye)
    kd = bpy.data.cameras.new('kam')
    kd.type = 'ORTHO'
    kd.ortho_scale = olcek or 46
    ko = bpy.data.objects.new('kam', kd)
    sc.collection.objects.link(ko)
    yon = (0.30, -1.0, 0.36)
    uz = 120
    n = math.sqrt(sum(c * c for c in yon))
    ko.location = tuple(merkez[i] + yon[i] / n * uz for i in range(3))
    bakis = (merkez[0] - ko.location[0], merkez[1] - ko.location[1], merkez[2] - ko.location[2])
    from mathutils import Vector
    ko.rotation_euler = Vector(bakis).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = ko

    def isik(ad_, tip, enerji, yer, renk_=(1, 1, 1), boyut=30):
        ld = bpy.data.lights.new(ad_, tip)
        ld.energy = enerji
        ld.color = renk_
        if tip == 'AREA':
            ld.size = boyut
        lo = bpy.data.objects.new(ad_, ld)
        sc.collection.objects.link(lo)
        lo.location = yer
        lo.rotation_euler = Vector((merkez[0] - yer[0], merkez[1] - yer[1], merkez[2] - yer[2])).to_track_quat('-Z', 'Y').to_euler()
        return lo
    isik('ana', 'AREA', 9000, (-40, -60, 70), (1, 0.97, 0.92), 40)       # sol üstten yumuşak ana ışık
    isik('dolgu', 'AREA', 3500, (70, -50, 20), (0.85, 0.92, 1), 40)      # sağdan serin dolgu
    isik('kenar', 'AREA', 7000, (10, 70, 55), (1, 1, 1), 25)             # arkadan kenar ışığı
    sc.render.filepath = os.path.join(RENDER_KLASOR, f'silah-{ad}.png')
    bpy.ops.render.render(write_still=True)
    print('render', sc.render.filepath)


def baslat():
    """Betik girişi: --render bayrağı verilirse yalnız ikon, yoksa GLB; ikisi de verilmezse ikisi de."""
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return {'glb': 'render' not in ''.join(a) or 'glb' in ''.join(a), 'render': 'glb' not in ''.join(a) or 'render' in ''.join(a)}
