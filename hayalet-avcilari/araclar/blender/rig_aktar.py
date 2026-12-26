# -*- coding: utf-8 -*-
"""
rig_aktar.py — Meshy otomatik riglemesinde kol kemikleri eksik olan modelin
ağırlıklarını, aynı karakterin sağlam riglenmiş başka bir kostümünden aktarır.

Kullanım:
    blender -b -P araclar/blender/rig_aktar.py -- <kaynak.glb> <hedef.glb> <cikis.glb>

  kaynak.glb : Sağlam riglenmiş model (armature + tek büyük ağ + animasyonlar).
  hedef.glb  : Bozuk riglenmiş model; yalnız ağı (geometri, UV, doku) kullanılır.
  cikis.glb  : Hedefin ağı + kaynağın iskeleti (ağırlıklar aktarılmış), animasyonsuz.

Blender 4.0 API, arka planda çalışır. Ops yalnız içe/dışa aktarma ve sahne
sıfırlama için kullanılır. Rastgelelik yoktur.
"""

import sys
import os
import math

import bpy
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree


# ---------------------------------------------------------------------------
# Yardımcılar
# ---------------------------------------------------------------------------

def kullanim_yaz_ve_cik():
    sys.stderr.write(
        "Kullanim: blender -b -P araclar/blender/rig_aktar.py -- "
        "<kaynak.glb> <hedef.glb> <cikis.glb>\n"
    )
    sys.exit(1)


def argumanlari_al():
    if '--' not in sys.argv:
        kullanim_yaz_ve_cik()
    args = sys.argv[sys.argv.index('--') + 1:]
    if len(args) < 3:
        kullanim_yaz_ve_cik()
    return args[0], args[1], args[2]


def sahne_nesneleri():
    return set(bpy.data.objects)


def en_cok_yuzlu_ag(nesneler):
    """Verilen nesne kümesi içinden en çok yüzlü MESH nesnesini döndürür."""
    en_iyi = None
    en_cok = -1
    for ob in nesneler:
        if ob.type != 'MESH':
            continue
        try:
            n = len(ob.data.polygons)
        except Exception:
            n = 0
        if n > en_cok:
            en_cok = n
            en_iyi = ob
    return en_iyi


def ilk_armature(nesneler):
    for ob in nesneler:
        if ob.type == 'ARMATURE':
            return ob
    return None


def sinir_kutusu_dunya(mesh_ob):
    """Mesh nesnesinin dünya koordinatlarındaki AABB'sini döndürür (min, max)."""
    mw = mesh_ob.matrix_world
    mn = Vector((math.inf, math.inf, math.inf))
    mx = Vector((-math.inf, -math.inf, -math.inf))
    for v in mesh_ob.data.vertices:
        p = mw @ v.co
        for i in range(3):
            if p[i] < mn[i]:
                mn[i] = p[i]
            if p[i] > mx[i]:
                mx[i] = p[i]
    return mn, mx


def barycentric_alan(p, a, b, c):
    """p noktasının (a,b,c) üçgenindeki barycentric katsayıları (alan oranı)."""
    v0 = b - a
    v1 = c - a
    v2 = p - a
    d00 = v0.dot(v0)
    d01 = v0.dot(v1)
    d11 = v1.dot(v1)
    d20 = v2.dot(v0)
    d21 = v2.dot(v1)
    denom = d00 * d11 - d01 * d01
    if abs(denom) < 1e-20:
        # Dejenere üçgen: en yakın köşeye tam ağırlık
        d_ab = (p - a).length
        d_bc = (p - b).length
        d_ca = (p - c).length
        if d_ab <= d_bc and d_ab <= d_ca:
            return 1.0, 0.0, 0.0
        if d_bc <= d_ca:
            return 0.0, 1.0, 0.0
        return 0.0, 0.0, 1.0
    v = (d11 * d20 - d01 * d21) / denom
    w = (d00 * d21 - d01 * d20) / denom
    u = 1.0 - v - w
    # Negatifleri 0'a kırp
    u = max(0.0, u)
    v = max(0.0, v)
    w = max(0.0, w)
    s = u + v + w
    if s <= 1e-20:
        return 1.0, 0.0, 0.0
    return u / s, v / s, w / s


def agirlik_sozlukleri_oku(mesh_ob):
    """Her köşe için {grup_adi: agirlik} sözlüğü döndürür."""
    grup_adlari = [g.name for g in mesh_ob.vertex_groups]
    sonuc = []
    for v in mesh_ob.data.vertices:
        d = {}
        for ge in v.groups:
            gi = ge.group
            if 0 <= gi < len(grup_adlari):
                w = ge.weight
                if w > 0.0:
                    d[grup_adlari[gi]] = d.get(grup_adlari[gi], 0.0) + w
        sonuc.append(d)
    return sonuc


def en_buyuk_dort_normalize(d):
    """Sözlükteki en büyük 4 etkiyi tut, toplamı 1'e normalize et."""
    if not d:
        return {}
    ogeler = sorted(d.items(), key=lambda kv: kv[1], reverse=True)[:4]
    toplam = sum(w for _, w in ogeler)
    if toplam <= 1e-20:
        return {}
    return {k: w / toplam for k, w in ogeler}


# ---------------------------------------------------------------------------
# Ana akış
# ---------------------------------------------------------------------------

def main():
    kaynak_yol, hedef_yol, cikis_yol = argumanlari_al()

    # 1) Sahneyi boşalt
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # 2) Kaynağı içe aktar
    onceki = sahne_nesneleri()
    bpy.ops.import_scene.gltf(filepath=kaynak_yol)
    sonraki = sahne_nesneleri()
    kaynak_yeni = list(sonraki - onceki)

    A_s = ilk_armature(kaynak_yeni)
    if A_s is None:
        raise RuntimeError("Kaynakta armature bulunamadi.")
    M_s = en_cok_yuzlu_ag(kaynak_yeni)
    if M_s is None:
        raise RuntimeError("Kaynakta mesh bulunamadi.")

    # Kaynaktan gelen öteki ağları sil
    for ob in kaynak_yeni:
        if ob.type == 'MESH' and ob is not M_s:
            bpy.data.objects.remove(ob, do_unlink=True)

    # A_s animasyon verilerini temizle
    if A_s.animation_data is not None:
        A_s.animation_data_clear()
    for eylem in list(bpy.data.actions):
        try:
            bpy.data.actions.remove(eylem)
        except Exception:
            pass

    # Poz kemiklerini birim yap
    for pb in A_s.pose.bones:
        pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
        pb.location = (0.0, 0.0, 0.0)
        pb.scale = (1.0, 1.0, 1.0)

    A_s.data.pose_position = 'REST'
    bpy.context.view_layer.update()

    # 3) Hedefi içe aktar
    onceki2 = sahne_nesneleri()
    bpy.ops.import_scene.gltf(filepath=hedef_yol)
    sonraki2 = sahne_nesneleri()
    hedef_yeni = list(sonraki2 - onceki2)

    A_t = ilk_armature(hedef_yeni)
    M_t = en_cok_yuzlu_ag(hedef_yeni)
    if M_t is None:
        raise RuntimeError("Hedefte mesh bulunamadi.")

    # M_t'nin Armature değiştiricilerini kaldır
    for mod in list(M_t.modifiers):
        if mod.type == 'ARMATURE':
            M_t.modifiers.remove(mod)

    # M_t'yi dünya koordinatına pişir
    M_t.data.transform(M_t.matrix_world)
    M_t.parent = None
    M_t.matrix_world = Matrix.Identity(4)

    # M_t'nin bütün köşe gruplarını sil
    for vg in list(M_t.vertex_groups):
        M_t.vertex_groups.remove(vg)

    # A_t'yi ve hedeften gelen öteki nesneleri sil
    for ob in hedef_yeni:
        if ob is M_t:
            continue
        bpy.data.objects.remove(ob, do_unlink=True)

    # 4) Kaynak köşelerinin dünya konumu (değerlendirilmiş = REST şekli)
    dg = bpy.context.evaluated_depsgraph_get()
    M_s_eval = M_s.evaluated_get(dg)
    mesh_eval = M_s_eval.to_mesh()
    try:
        if len(mesh_eval.vertices) != len(M_s.data.vertices):
            raise RuntimeError(
                "Degerlendirilmis ag kose sayisi ozgunle uyusmuyor: "
                f"{len(mesh_eval.vertices)} != {len(M_s.data.vertices)}"
            )
        mw_s = M_s.matrix_world.copy()
        kaynak_koseler = [mw_s @ v.co for v in mesh_eval.vertices]
    finally:
        M_s_eval.to_mesh_clear()

    # Kaynak ağırlıkları (özgün M_s köşe gruplarından)
    kaynak_agirliklar = agirlik_sozlukleri_oku(M_s)

    # 5) Hizalama denetimi
    s_min, s_max = sinir_kutusu_dunya(M_s)
    t_min, t_max = sinir_kutusu_dunya(M_t)

    print("[hizalama] kaynak AABB min:", tuple(s_min), "max:", tuple(s_max))
    print("[hizalama] hedef  AABB min:", tuple(t_min), "max:", tuple(t_max))

    s_boy = s_max.z - s_min.z
    t_boy = t_max.z - t_min.z
    s_taban = Vector(((s_min.x + s_max.x) * 0.5, (s_min.y + s_max.y) * 0.5, s_min.z))
    t_taban = Vector(((t_min.x + t_max.x) * 0.5, (t_min.y + t_max.y) * 0.5, t_min.z))

    hizalama_yapildi = False
    if s_boy > 1e-9 and t_boy > 1e-9:
        boy_fark = abs(s_boy - t_boy) / s_boy
        taban_uzak = (s_taban - t_taban).length
        esik = s_boy * 0.01
        if boy_fark > 0.01 or taban_uzak > esik:
            oran = s_boy / t_boy
            # M_t'yi kendi taban merkezi etrafında ölçekle, sonra tabanı taşı
            T1 = Matrix.Translation(-t_taban)
            S = Matrix.Diagonal((oran, oran, oran, 1.0))
            T2 = Matrix.Translation(s_taban)
            M = T2 @ S @ T1
            M_t.data.transform(M)
            hizalama_yapildi = True
            print(
                f"[hizalama] uygulandi: boy orani={oran:.6f}, "
                f"boy_fark={boy_fark*100:.3f}%, taban_uzak={taban_uzak:.6f}m"
            )
        else:
            print(
                f"[hizalama] gerek yok: boy_fark={boy_fark*100:.3f}%, "
                f"taban_uzak={taban_uzak:.6f}m"
            )
    else:
        print("[hizalama] sifir boy, hizalama atlandi.")

    # 6) Ağırlık aktarımı
    # Kaynak üçgenleri (loop_triangles)
    M_s.data.calc_loop_triangles()
    ucgenler = []
    for tri in M_s.data.loop_triangles:
        ucgenler.append((tri.vertices[0], tri.vertices[1], tri.vertices[2]))

    bvh = BVHTree.FromPolygons(kaynak_koseler, ucgenler, all_triangles=True)

    # KDTree: toplam 0 kalan köşeler için en yakın kaynak köşe
    kd = KDTree(len(kaynak_koseler))
    for i, p in enumerate(kaynak_koseler):
        kd.insert(p, i)
    kd.balance()

    # M_t köşe gruplarını kaynakla aynı ad ve sırayla oluştur
    kaynak_grup_adlari = [g.name for g in M_s.vertex_groups]
    hedef_vg = {}
    for ad in kaynak_grup_adlari:
        hedef_vg[ad] = M_t.vertex_groups.new(name=ad)

    sifir_kalan = 0
    uzakliklar = []

    for i, v in enumerate(M_t.data.vertices):
        p = v.co  # M_t zaten dünya koordinatında
        konum, normal, tri_idx, dist = bvh.find_nearest(p)
        if konum is None or tri_idx is None:
            # BVH bulamadı: KDTree ile en yakın kaynak köşe
            _, ki, _ = kd.find(p)
            d = kaynak_agirliklar[ki] if ki is not None else {}
            d = en_buyuk_dort_normalize(d)
            uzakliklar.append(0.0)
        else:
            uzakliklar.append(dist)
            a_i, b_i, c_i = ucgenler[tri_idx]
            a = kaynak_koseler[a_i]
            b = kaynak_koseler[b_i]
            c = kaynak_koseler[c_i]
            u, vv, w = barycentric_alan(konum, a, b, c)
            birlesik = {}
            for katsayi, kidx in ((u, a_i), (vv, b_i), (w, c_i)):
                if katsayi <= 0.0:
                    continue
                for ad, agirlik in kaynak_agirliklar[kidx].items():
                    birlesik[ad] = birlesik.get(ad, 0.0) + katsayi * agirlik
            d = en_buyuk_dort_normalize(birlesik)

        if not d:
            # Toplam 0: en yakın kaynak köşenin ağırlıkları
            _, ki, _ = kd.find(p)
            if ki is not None:
                d = en_buyuk_dort_normalize(kaynak_agirliklar[ki])
            if not d:
                sifir_kalan += 1
                continue

        for ad, agirlik in d.items():
            vg = hedef_vg.get(ad)
            if vg is None:
                continue
            vg.add([i], agirlik, 'REPLACE')

    # 7) M_s'yi sil, M_t'yi A_s'ye bağla
    bpy.data.objects.remove(M_s, do_unlink=True)

    M_t.parent = A_s
    M_t.matrix_parent_inverse = A_s.matrix_world.inverted()
    arm_mod = M_t.modifiers.new(name="Armature", type='ARMATURE')
    arm_mod.object = A_s
    A_s.data.pose_position = 'POSE'
    bpy.context.view_layer.update()

    # 8) Dışa aktar
    bpy.ops.object.select_all(action='DESELECT')
    A_s.select_set(True)
    M_t.select_set(True)
    bpy.context.view_layer.objects.active = A_s

    bpy.ops.export_scene.gltf(
        filepath=cikis_yol,
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_skins=True,
        export_animations=False,
        export_apply=False,
    )

    # 9) Rapor
    kemik_adlari = [b.name for b in A_s.data.bones]
    print("=" * 60)
    print("RAPOR")
    print("=" * 60)
    print(f"Kaynak kemik sayisi: {len(kemik_adlari)}")
    print("Kaynak kemik adlari:")
    for ad in kemik_adlari:
        print(f"  - {ad}")
    print(f"Hedef kose sayisi: {len(M_t.data.vertices)}")
    print(f"Agirligi sifir kalan kose sayisi: {sifir_kalan}")
    if uzakliklar:
        ort = sum(uzakliklar) / len(uzakliklar)
        mx = max(uzakliklar)
        print(f"En yakin ucgen ortalama uzaklik: {ort:.6f} m")
        print(f"En yakin ucgen en buyuk uzaklik: {mx:.6f} m")
    else:
        print("Uzaklik verisi yok.")
    print(f"Hizalama uygulandi mi: {'evet' if hizalama_yapildi else 'hayir'}")
    try:
        boyut = os.path.getsize(cikis_yol)
        print(f"Cikis dosya boyutu: {boyut} bayt ({boyut/1024.0:.1f} KB)")
    except OSError as e:
        print(f"Cikis dosya boyutu okunamadi: {e}")
    print("=" * 60)


if __name__ == "__main__":
    main()
