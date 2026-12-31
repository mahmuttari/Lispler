"""Bir GLB'yi model paftasının açılarından render eder (kredisiz; Cycles CPU, 16 örnek, görünüş başına birkaç saniye).

Çalıştırma:
  blender -b -P araclar/blender/glb_alti_gorunus.py -- <model.glb> <cikis_klasoru> [boyut=512] [on=+X] [gorunus=tr|ms] [oyun=1] [ornek=16]

Görünüşler (pafta düzeniyle aynı adlar; TR araç paftası 3x2):
  on, yan (aracın solu, önü resmin solunda), arka, ust (önü solda), on_uc_ceyrek (ön-sol, 25° yukarıdan), arka_uc_ceyrek (arka-sol)
  gorunus=ms: on, yan, arka, uc_ceyrek (karakter paftası).  oyun=1: ayrıca 'oyun' (oyunun kamerasına yakın, 55° yukarıdan).
Koordinat: Blender'da önü 'on' ile verilen eksen (araçlarda +X), yukarı +Z (glTF içe aktarıcı Y-yukarıyı Z-yukarıya çevirir).
Çıktı: <ad>.png saydam fonlu (siluet ölçümü alfa kanalından yapılır). kontur_* kabukları gizlenir, dış çizgiyi Freestyle çizer.
"""
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector


def argumanlar():
    a = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if len(a) < 2:
        raise SystemExit(__doc__)
    s = {"boyut": "512", "on": "+X", "gorunus": "tr", "oyun": "0"}
    for x in a[2:]:
        k, _, v = x.partition("=")
        s[k] = v
    return a[0], a[1], s


def sahne_temizle():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def on_donusu(on):
    """Önü verilen eksenden +X'e çeviren Z dönüşü (radyan)."""
    return {"+X": 0.0, "+Y": -math.pi / 2, "-X": math.pi, "-Y": math.pi / 2}[on]


def kamera_yonleri(gorunus, oyun):
    e25 = math.radians(25)
    c, s = math.cos(e25), math.sin(e25)
    r2 = math.sqrt(0.5)
    tr = [("on", (1, 0, 0), (0, 0, 1)), ("yan", (0, 1, 0), (0, 0, 1)), ("arka", (-1, 0, 0), (0, 0, 1)),
          ("ust", (0, 0, 1), (0, -1, 0)),
          ("on_uc_ceyrek", (c * r2, c * r2, s), (0, 0, 1)), ("arka_uc_ceyrek", (-c * r2, c * r2, s), (0, 0, 1))]
    ms = [("on", (0, -1, 0), (0, 0, 1)), ("yan", (1, 0, 0), (0, 0, 1)), ("arka", (0, 1, 0), (0, 0, 1)),
          ("uc_ceyrek", (c * r2, -c * r2, s), (0, 0, 1))]
    l = list(tr if gorunus == "tr" else ms)
    if oyun:
        e = math.radians(55)
        l.append(("oyun", (0, -math.cos(e), math.sin(e)), (0, 0, 1)))
    return l


def kamera_matrisi(yon, yukari, merkez, uzaklik):
    f = -Vector(yon).normalized()               # kameranın baktığı yön
    r = f.cross(Vector(yukari)).normalized()
    u = r.cross(f).normalized()
    m = Matrix((r, u, -f)).transposed().to_4x4()
    m.translation = Vector(merkez) - f * uzaklik
    return m


def main():
    glb, cik, s = argumanlar()
    os.makedirs(cik, exist_ok=True)
    boyut = int(s["boyut"])
    sahne_temizle()
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(glb))
    ag = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not ag:
        raise SystemExit("GLB'de ağ yok")
    # önü +X'e çevir (yalnız kökleri döndür)
    dz = on_donusu(s["on"])
    if dz:
        for o in bpy.context.scene.objects:
            if o.parent is None:
                o.matrix_world = Matrix.Rotation(dz, 4, "Z") @ o.matrix_world
    bpy.context.view_layer.update()
    noktalar = [o.matrix_world @ Vector(k) for o in ag for k in o.bound_box]
    mn = Vector((min(p.x for p in noktalar), min(p.y for p in noktalar), min(p.z for p in noktalar)))
    mx = Vector((max(p.x for p in noktalar), max(p.y for p in noktalar), max(p.z for p in noktalar)))
    merkez = (mn + mx) / 2
    capi = (mx - mn).length

    sc = bpy.context.scene
    sc.render.engine = "CYCLES"                     # bu makinede GPU/EGL yok: Workbench/Eevee açılmaz
    sc.cycles.device = "CPU"
    sc.cycles.samples = int(s.get("ornek", "16"))  # en çok 32 (oturum kuralı)
    sc.cycles.use_denoising = False
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = boyut
    sc.render.filter_size = 1.2
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Standard"
    for o in sc.objects:                            # kontur kabuğu gizli; dış çizgiyi Freestyle çizer (oyundaki görünüşe yakın)
        if o.name.startswith("kontur"):
            o.hide_render = True
    sc.render.use_freestyle = True
    sc.render.line_thickness_mode = "ABSOLUTE"
    sc.render.line_thickness = 1.3
    vl = sc.view_layers[0]
    vl.use_freestyle = True
    while vl.freestyle_settings.linesets:
        vl.freestyle_settings.linesets.remove(vl.freestyle_settings.linesets[0])
    ls = vl.freestyle_settings.linesets.new("k")
    ls.select_silhouette = False
    ls.select_border = False
    ls.select_crease = False
    ls.select_external_contour = True
    st = bpy.data.linestyles.new("k")
    st.color = (0.106, 0.063, 0.188)
    st.thickness = 2.0
    ls.linestyle = st
    wd = bpy.data.worlds.new("d")
    wd.use_nodes = True
    bg = wd.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.9, 0.93, 1.0, 1)
    bg.inputs["Strength"].default_value = 1.1
    sc.world = wd
    k = (capi / 100.0) ** 2
    for ad, en, yer, rk in (("ana", 12000, (-0.6, -0.9, 0.9), (1, 0.97, 0.92)), ("dolgu", 5000, (0.9, -0.7, 0.3), (0.85, 0.92, 1)),
                            ("kenar", 6000, (0.1, 0.9, 0.7), (1, 1, 1)), ("ust", 4000, (0.6, 0.4, 1.0), (1, 1, 1))):
        ld = bpy.data.lights.new(ad, "AREA")
        ld.energy = en * k
        ld.size = capi * 0.7
        ld.color = rk
        lo = bpy.data.objects.new(ad, ld)
        sc.collection.objects.link(lo)
        lo.location = merkez + Vector(yer).normalized() * capi * 1.3
        lo.rotation_euler = (merkez - lo.location).to_track_quat("-Z", "Y").to_euler()

    kd = bpy.data.cameras.new("kam")
    kd.type = "ORTHO"
    kam = bpy.data.objects.new("kam", kd)
    sc.collection.objects.link(kam)
    sc.camera = kam
    for ad, yon, yuk in kamera_yonleri(s["gorunus"], s["oyun"] == "1"):
        m = kamera_matrisi(yon, yuk, merkez, capi * 2)
        r, u = m.col[0].to_3d(), m.col[1].to_3d()
        gx = max(p.dot(r) for p in noktalar) - min(p.dot(r) for p in noktalar)
        gy = max(p.dot(u) for p in noktalar) - min(p.dot(u) for p in noktalar)
        # siluet kutusunun merkezine ortala
        cx = (max(p.dot(r) for p in noktalar) + min(p.dot(r) for p in noktalar)) / 2 - merkez.dot(r)
        cy = (max(p.dot(u) for p in noktalar) + min(p.dot(u) for p in noktalar)) / 2 - merkez.dot(u)
        m.translation = m.translation + r * cx + u * cy
        kam.matrix_world = m
        kd.ortho_scale = max(gx, gy) * 1.06
        kd.clip_end = capi * 5
        sc.render.filepath = os.path.join(os.path.abspath(cik), f"{ad}.png")
        bpy.ops.render.render(write_still=True)
        print(f"GORUNUS {ad} -> {sc.render.filepath}")


main()
