"""Hayalet Avcıları SLH2: 12 karakterin imza silahları (Blender, düşük poligon, ortak.py yöntemiyle).

Çalıştırma (başsız):
  blender -b -P hayalet-avcilari/araclar/blender/silah_karakter.py -- <ad|hepsi> [glb|render]
  ad: kinkin veryi kornet mark kent ponko gul rani beti fanatik silsen sercin.  Bayrak yoksa GLB (www/model/silah-k-<ad>.glb);
  'render' verilirse simge (gorsel/hamsilah2/silah-k-<ad>.png, 384 px şeffaf, Cycles); 'glb render' ikisi birden.
Eksenler SLH1 ile aynı: namlu +X, yukarı +Z, tutma yeri başlangıç noktasında. Her modelde 'namlu_ucu' boş nesnesi görünen namlu ağzındadır.
Siluet farkı (renk yetmez): fener (huni başlı tabanca) · tokmak (T baş) · trompet (halka + çan) · çengel (çapa) · hançer (yelpaze) ·
altıpatlar (kovan + eğik kabza) · gül yayı (dikey yay + gül) · yıldız asa · lolipop (yuvarlak baş) · konfeti topu (geniş koni) ·
bayrak (dikey sırık + flama) · kanat (kuş: gaga + kanatlar).
"""
import math
import os
import sys

import bmesh
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ortak as O  # noqa: E402

M = O.malzeme


def plaka(ad, noktalar, kalin, yer, m, duzlem='xz', bevel=0.0, don=None):
    """Düz çokgen levha: noktalar (a, b) duzlem 'xz' ise (x, z), 'xy' ise (x, y); kalınlık kalan eksende (merkezde)."""
    bm = bmesh.new()
    n = len(noktalar)
    if duzlem == 'xz':
        v1 = [bm.verts.new((a, -kalin / 2, b)) for a, b in noktalar]
        v2 = [bm.verts.new((a, kalin / 2, b)) for a, b in noktalar]
    else:
        v1 = [bm.verts.new((a, b, -kalin / 2)) for a, b in noktalar]
        v2 = [bm.verts.new((a, b, kalin / 2)) for a, b in noktalar]
    bm.faces.new(v1[::-1])
    bm.faces.new(v2)
    for i in range(n):
        bm.faces.new((v1[i], v1[(i + 1) % n], v2[(i + 1) % n], v2[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(ad)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(ad, me)
    bpy.context.collection.objects.link(o)
    o.location = yer
    if don:
        o.rotation_euler = don
    bpy.context.view_layer.objects.active = o
    return O._bitir(o, m, ad, True, bevel, 1)


def yildiz_noktalar(dis, ic, uc=5, aci0=0.0):
    """Yıldız çokgeni (a, b): bir uç aci0 yönünde."""
    p = []
    for i in range(uc * 2):
        r = dis if i % 2 == 0 else ic
        a = aci0 + math.pi * i / uc
        p.append((math.cos(a) * r, math.sin(a) * r))
    return p


def yay_noktalar(merkez, r1, r2, a0, a1, adim=6):
    """Yarım halka şerit (iki yay): (x, z) noktaları, dış yarıçap r2, iç r1."""
    dis = [(merkez[0] + math.cos(a0 + (a1 - a0) * i / adim) * r2, merkez[1] + math.sin(a0 + (a1 - a0) * i / adim) * r2) for i in range(adim + 1)]
    ic = [(merkez[0] + math.cos(a0 + (a1 - a0) * i / adim) * r1, merkez[1] + math.sin(a0 + (a1 - a0) * i / adim) * r1) for i in range(adim, -1, -1)]
    return dis + ic


# ---------------------------------------------------------------- 1. Kinkin: Fener Tabancası
def kinkin():
    gumus = M('gumus', '#c3ccd8', 0.25, 0.8)
    gri = M('gri', '#8590a1', 0.4, 0.4)
    koyu = M('koyu', '#4b5262', 0.55)
    cam = M('camgobegi', '#22d3ee', 0.3)
    isik = M('mercek', '#a5f3fc', 0.1, 0.0, isik='#22d3ee', isik_guc=3.0)
    ana = [
        O.silindir('govde', 3.4, 15, (7.5, 0, 3.6), gumus, 'x', 10, 3.2, 0.2),
        O.kutu('kabza', (5.2, 5.0, 11.5), (0.2, 0, -3.4), koyu, 1.0, don=(0, 0.18, 0)),
        O.silindir('huni', 3.2, 9, (19.5, 0, 3.6), gumus, 'x', 12, 7.2, 0.2),   # fener başı (huni)
    ]
    d = [
        O.silindir('halka', 7.6, 1.2, (24.6, 0, 3.6), gri, 'x', 12),
        O.silindir('mercek', 6.2, 0.7, (25.0, 0, 3.6), isik, 'x', 12),
        O.silindir('arka', 3.4, 2.4, (-1.4, 0, 3.6), gri, 'x', 10),
        O.kutu('dugme', (2.2, 2.2, 1.4), (3.5, 0, 7.4), cam, 0.3),
        O.kutu('serit', (9, 0.9, 1.4), (8, 3.2, 4.6), cam, 0.2),
        O.kutu('serit2', (9, 0.9, 1.4), (8, -3.2, 4.6), cam, 0.2),
        O.kutu('korkuluk', (4.6, 1.2, 3.8), (4.0, 0, -2.6), gri, 0.4),
    ]
    O.kontur(ana, 0.5)
    O.grupla(ana + d)
    O.namlu_ucu((25.5, 0, 3.6))



def bagla(ad, r, p0, p1, m, kenar=8, r2=None, bevel=0.0):
    """XZ düzleminde p0=(x, z) ile p1=(x, z) arasında silindir/koni (r: p0 ucu, r2: p1 ucu)."""
    dx, dz = p1[0] - p0[0], p1[1] - p0[1]
    uz = math.hypot(dx, dz)
    th = math.atan2(dx, dz)
    yer = ((p0[0] + p1[0]) / 2, 0, (p0[1] + p1[1]) / 2)
    return O.silindir(ad, r, uz, yer, m, None, kenar, r2, bevel, don=(0, th, 0))


# ---------------------------------------------------------------- 2. Veryi: Dev Savaş Çekici
def veryi():
    ahsap = M('ahsap', '#8a5330', 0.6)
    koyuahsap = M('koyuahsap', '#5a3825', 0.6)
    demir = M('demir', '#7a7a7a', 0.3, 0.8)
    koyudemir = M('koyudemir', '#444a52', 0.4, 0.6)
    yesil = M('yesil', '#4a8c2a', 0.4)
    altin = M('altin', '#f2b632', 0.3, 0.7)
    ana = [
        O.silindir('sap', 2.3, 24, (8, 0, 2.0), ahsap, 'x', 8, 2.1, 0.2),
        O.silindir('bas', 5.8, 17, (24, 0, 2.0), demir, 'z', 10, None, 0.5),         # T biçimli çekiç başı
        O.kutu('kabza', (4.6, 4.4, 8), (-1.6, 0, -2.6), koyuahsap, 0.8, don=(0, 0.16, 0)),
    ]
    d = [
        O.kutu('vurus', (1.2, 7.6, 11), (29.6, 0, 2.0), koyudemir, 0.3),               # vuruş yüzü
        O.silindir('bant1', 6.1, 1.3, (24, 0, 8.0), altin, 'z', 10),
        O.silindir('bant2', 6.1, 1.3, (24, 0, -4.0), altin, 'z', 10),
        O.silindir('diken1', 3.0, 5, (24, 0, 13.4), koyudemir, 'z', 8, 0.5),
        O.silindir('diken2', 3.0, 5, (24, 0, -9.4), koyudemir, 'z', 8, 0.5),
        O.kure('topuz', 2.8, (-4.6, 0, 3.2), yesil, parca=8, halka=5),
    ]
    for i in range(3):
        d.append(O.halka(f'sarma{i}', 2.4, 0.5, (2 + i * 4.2, 0, 2.0), koyuahsap, 'x', 8, 4))
    O.kontur(ana, 0.55)
    O.grupla(ana + d)
    O.namlu_ucu((30.4, 0, 2.0))


# ---------------------------------------------------------------- 3. Kornet: Kristal Asa
def kornet():
    ahsap = M('ahsap', '#8b5a2b', 0.6)
    altin = M('altin', '#f4b631', 0.25, 0.9)
    altink = M('altinkoyu', '#c98a14', 0.3, 0.8)
    turuncu = M('turuncu', '#f59e0b', 0.4)
    kristal = M('kristal', '#e879f9', 0.1, 0.0, isik='#c026d3', isik_guc=2.6)
    parla = M('parla', '#fae8ff', 0.1, 0.0, isik='#f0abfc', isik_guc=2.2)
    ana = [
        O.silindir('sap', 1.45, 36, (14, 0, 2.0), ahsap, 'x', 8, 1.3, 0.1),
        O.kutu('kabza', (5.2, 4.0, 5.6), (0.4, 0, 0.2), altin, 0.6),
        O.kure('topuz', 2.4, (-4.8, 0, 2.0), altink, parca=8, halka=5),
    ]
    d = []
    for i in range(7):                                                                  # sarı sarmal bant
        d.append(O.halka(f'sarma{i}', 1.55, 0.4, (6 + i * 3.6, 0, 2.0), turuncu, 'x', 8, 3))
    d.append(O.silindir('halka', 2.4, 1.6, (32.6, 0, 2.0), altin, 'x', 8))             # kavrama halkası
    # altın çatal: kristali arkadan saran iki kol (yandan görünür)
    d.append(plaka('catal', yay_noktalar((38.8, 2.0), 5.3, 6.6, math.radians(100), math.radians(260), 6), 1.6, (0, 0, 0), altin, 'xz', 0.0))
    d.append(O.kure('catalu1', 1.5, (36.5, 0, 8.3), altink, parca=6, halka=4))
    d.append(O.kure('catalu2', 1.5, (36.5, 0, -4.3), altink, parca=6, halka=4))
    kris = [
        O.silindir('k_gov', 3.2, 6, (38, 0, 2.0), kristal, 'x', 6),
        O.silindir('k_on', 3.2, 5, (43.0, 0, 2.0), kristal, 'x', 6, 0.1),
        O.silindir('k_arka', 0.1, 3.4, (34.8, 0, 2.0), kristal, 'x', 6, 3.2),
        O.silindir('k_ic', 1.4, 7, (40, 0, 2.0), parla, 'x', 6, 1.0),
    ]
    O.kontur(ana, 0.5)
    O.grupla(ana + d + kris)
    O.namlu_ucu((45.7, 0, 2.0))


# ---------------------------------------------------------------- 4. Mark (Marli): Kompakt Arbalet
def mark():
    ahsap = M('ahsap', '#8a5330', 0.6)
    koyuahsap = M('koyuahsap', '#5a3825', 0.6)
    yesil = M('yesil', '#10b981', 0.4)
    celik = M('celik', '#9aa3af', 0.3, 0.8)
    koyucelik = M('koyucelik', '#4b5563', 0.4, 0.7)
    altin = M('altin', '#f2b632', 0.25, 0.9)
    kirmizi = M('kirmizi', '#ef4444', 0.4)
    kiris = M('kiris', '#f1f5f9', 0.5)
    ana = [
        O.kutu('dipcik', (24, 4.6, 5.2), (11, 0, 2.6), ahsap, 1.0),
        O.kutu('kabza', (4.6, 4.4, 10), (0.2, 0, -4.0), koyuahsap, 0.8, don=(0, 0.2, 0)),
        O.kutu('ray', (14, 2.6, 1.8), (26, 0, 5.6), koyucelik, 0.3),
    ]
    # kompakt yay (ok yayı kolları): öne kıvrık uçlar; kiriş geride
    kol = plaka('kollar', yay_noktalar((38, 0), 14.4, 16.2, math.radians(112), math.radians(248), 8), 1.8, (0, 0, 3.2), celik, 'xy', 0.0)
    kir = plaka('kiris', [(31.6, 13.6), (14, 0.5), (31.6, -13.6), (31.6, -13.0), (14.8, 0), (31.6, 13.0)], 0.6, (0, 0, 3.2), kiris, 'xy', 0.0)
    d = [
        kol, kir,
        O.kutu('yeşil'.replace('ş', 's'), (9, 5.0, 1.4), (7, 0, 5.8), yesil, 0.4),
        O.halka('uzengi', 2.6, 0.55, (27.5, 0, 0.6), altin, 'y', 8, 3),
        O.silindir('dürbün'.replace('ü', 'u'), 1.1, 6, (7, 0, 8.0), koyucelik, 'x', 8),
        O.silindir('ok', 0.55, 24, (26, 0, 6.8), ahsap, 'x', 6),
        O.silindir('okucu', 1.5, 4.4, (40, 0, 6.8), celik, 'x', 6, 0.1),
        plaka('tuy1', [(0, 0), (-3, 1.8), (-3, 0.2), (0, -0.2)], 0.4, (15.2, 0, 6.8), kirmizi, 'xz', 0.0),
        plaka('tuy2', [(0, 0), (-3, -1.8), (-3, -0.2), (0, 0.2)], 0.4, (15.2, 0, 6.8), kirmizi, 'xz', 0.0),
    ]
    O.kontur(ana, 0.5)
    O.grupla(ana + d)
    O.namlu_ucu((42.6, 0, 6.8))


# ---------------------------------------------------------------- 5. Kent (Kenit): Gölge Hançeri
def kent():
    koyu = M('koyu', '#1a1a2e', 0.5)
    deri = M('deri', '#3b2a3f', 0.6)
    mor = M('mor', '#6d28d9', 0.35)
    parlak = M('parlakmor', '#c4b5fd', 0.1, 0.0, isik='#8b5cf6', isik_guc=2.6)
    gumus = M('gumus', '#d1d5db', 0.2, 0.9)
    parla = M('parlak', '#f8fafc', 0.2, 0.5)
    altin = M('altin', '#f2b632', 0.3, 0.8)
    ana = [
        O.silindir('kabza', 1.8, 11, (-0.5, 0, 0.0), deri, 'x', 8, 1.6, 0.1),
        O.kutu('balcak', (2.4, 13, 3.4), (6.0, 0, 0.0), altin, 0.5),
    ]
    blade = plaka('bicak', [(0, -2.6), (16, -2.4), (30, -0.4), (34, 0), (30, 0.4), (16, 2.4), (0, 2.6)], 1.2, (7.2, 0, 0.0), gumus, 'xz', 0.0)
    sirt = plaka('bicaksirt', [(2, -0.5), (16, -0.5), (30, -0.1), (30, 0.1), (16, 0.5), (2, 0.5)], 1.6, (7.2, 0, 0.0), parlak, 'xz', 0.0)
    d = [
        blade, sirt,
        O.kure('topuz', 2.4, (-6.4, 0, 0.0), mor, parca=8, halka=5),
        O.kure('uc1', 1.5, (6.0, 6.6, 0.0), altin, parca=6, halka=4),
        O.kure('uc2', 1.5, (6.0, -6.6, 0.0), altin, parca=6, halka=4),
        O.kure('mucevher', 1.4, (6.0, 0, 2.0), parlak, parca=6, halka=4),
        plaka('parilti', [(8, -2.0), (22, -1.8), (22, -1.2), (8, -1.4)], 1.4, (7.2, 0, 0.0), parla, 'xz', 0.0),
    ]
    O.kontur(ana + [blade], 0.45)
    O.grupla(ana + d)
    O.namlu_ucu((41.6, 0, 0.0))


# ---------------------------------------------------------------- 7. Gül (Güllu): Kraliyet Yayı
def gul():
    ahsap = M('ahsap', '#8a4a22', 0.6)
    altin = M('altin', '#f4b631', 0.25, 0.9)
    pembe = M('pembe', '#f472b6', 0.4)
    kiris = M('kiris', '#fce7f3', 0.5)
    celik = M('celik', '#cbd5e1', 0.3, 0.8)
    kirmizi = M('kirmizi', '#dc2626', 0.4)
    kol = plaka('yay', yay_noktalar((-16.0, 0.0), 14.8, 16.8, math.radians(-76), math.radians(76), 10), 2.0, (0, 0, 0), ahsap, 'xz', 0.0)
    ana = [kol]
    d = [
        O.silindir('sargi', 2.2, 7, (0.4, 0, 0), altin, 'z', 8),
        O.kutu('kiris', (0.5, 0.5, 31.6), (-11.8, 0, 0), kiris, 0.1),
        O.kure('ucust', 1.8, (-11.6, 0, 16.0), altin, parca=6, halka=4),
        O.kure('ucalt', 1.8, (-11.6, 0, -16.0), altin, parca=6, halka=4),
    ]
    # GUL2: ok ayrı düğüm ('ok' boş nesnesinin çocukları): oyun oku dinlenirken gizler, nişanda ve atışta gösterir
    ok = [
        O.silindir('ok', 0.6, 40, (14, 0, 0), ahsap, 'x', 6),
        O.silindir('okucu', 1.6, 5, (36.5, 0, 0), celik, 'x', 6, 0.1),
        plaka('tuy1', [(0, 0), (-4, 1.8), (-4, 0.2), (0, -0.2)], 0.4, (-5.6, 0, 0), kirmizi, 'xz', 0.0),
        plaka('tuy2', [(0, 0), (-4, -1.8), (-4, -0.2), (0, 0.2)], 0.4, (-5.6, 0, 0), kirmizi, 'xz', 0.0),
    ]
    # tepede minik altın taç
    for i, (dx, dz) in enumerate([(-1.4, 3.8), (0, 4.6), (1.4, 3.8)]):
        d.append(O.silindir(f'tac{i}', 0.7, 2.4, (-11.6 + dx, 0, 16.0 + dz), altin, 'z', 5, 0.1))
    d.append(O.kure('tacci', 0.9, (-11.6, 0, 19.6), pembe, parca=5, halka=3))
    ok_parca = O.grupla(ok)
    for o in ok_parca:
        o.name = 'ok_' + o.name  # önce yeniden adlandır: yay grubu 'ahsap', boş nesne 'ok' adını alabilsin
    bpy.ops.object.empty_add(type='PLAIN_AXES', location=(0, 0, 0), radius=0.6)
    ok_dugum = bpy.context.object
    ok_dugum.name = 'ok'
    for o in ok_parca:
        o.parent = ok_dugum
    O.kontur(ana, 0.5)
    O.grupla(ana + d)
    O.namlu_ucu((39.2, 0, 0.0))


# ---------------------------------------------------------------- 8. Rani: Taş Sapan
def rani():
    ahsap = M('ahsap', '#8a4a22', 0.6)
    altin = M('altin', '#f4b631', 0.25, 0.9)
    lastik = M('lastik', '#f59e0b', 0.5)
    deri = M('deri', '#7a4a2a', 0.7)
    tas = M('tas', '#9ca3af', 0.7)
    cyan = M('camgobegi', '#06b6d4', 0.4)
    ana = [
        O.silindir('sap', 1.7, 16, (2.0, 0, 0.0), ahsap, 'x', 8, 2.0, 0.1),
        bagla('kol1', 1.7, (9.0, 0.0), (21.0, 10.0), ahsap, 8, 1.4),
        bagla('kol2', 1.7, (9.0, 0.0), (21.0, -10.0), ahsap, 8, 1.4),
        O.kure('birlesim', 2.4, (9.0, 0, 0.0), ahsap, parca=8, halka=5),
    ]
    d = [
        bagla('bant1', 2.2, (17.4, 7.0), (19.2, 8.4), altin, 8),
        bagla('bant2', 2.2, (17.4, -7.0), (19.2, -8.4), altin, 8),
        bagla('lastik1', 0.45, (21.0, 10.0), (6.4, 0.4), lastik, 6),
        bagla('lastik2', 0.45, (21.0, -10.0), (6.4, -0.4), lastik, 6),
        O.kure('kese', 3.0, (6.0, 0, 0.0), deri, olcek=(1, 1.2, 1.1), parca=8, halka=5),
        O.kure('tas', 2.5, (7.4, 0, 0.2), tas, parca=8, halka=5),
        O.silindir('kabzabant', 2.1, 1.6, (-4.0, 0, 0.0), cyan, 'x', 8),
        O.kure('topuz', 2.3, (-6.4, 0, 0.0), altin, parca=6, halka=4),
    ]
    O.kontur(ana, 0.5)
    O.grupla(ana + d)
    O.namlu_ucu((22.8, 0, 0.0))


# ---------------------------------------------------------------- 9. Beri (beti): Lolipop Asası (şeker topları)
def beti():
    pembe = M('pembe', '#ec4899', 0.35)
    acik = M('acikpembe', '#f9a8d4', 0.35)
    beyaz = M('beyaz', '#fafafa', 0.4)
    altin = M('altin', '#fbbf24', 0.35)
    mor = M('mor', '#7c3aed', 0.35)
    sap = O.silindir('sap', 1.3, 24, (10, 0, 0.0), beyaz, 'x', 8, 1.2, 0.1)
    bas = O.silindir('bas', 10.2, 4.4, (28.5, 0, 0.0), acik, 'y', 14, None, 0.3)
    d = [
        O.silindir('tutamak', 2.2, 4.4, (0, 0, 0.0), pembe, 'x', 8),
        O.kure('topuz', 2.0, (-3.2, 0, 0.0), altin, parca=6, halka=4),
    ]
    for yy in (2.4, -2.4):
        d.append(O.halka(f'sar1{yy}', 8.0, 0.5, (28.5, yy, 0.0), beyaz, 'y', 12, 3))
        d.append(O.halka(f'sar2{yy}', 5.4, 0.5, (28.5, yy, 0.0), pembe, 'y', 12, 3))
        d.append(O.halka(f'sar3{yy}', 2.8, 0.5, (28.5, yy, 0.0), mor, 'y', 10, 3))
        d.append(O.silindir(f'merkez{yy}', 1.2, 0.5, (28.5, yy, 0.0), beyaz, 'y', 8))
    d.append(O.halka('kenar', 10.2, 0.6, (28.5, 0, 0.0), beyaz, 'y', 14, 3))
    O.kontur([sap, bas], 0.5)
    O.grupla([sap, bas] + d)
    O.namlu_ucu((39.4, 0, 0.0))


# ---------------------------------------------------------------- 10. Fanatik: Nunçaku
def fanatik():
    kirmizi = M('kirmizi', '#dc2626', 0.35)
    celik = M('celik', '#9aa3af', 0.25, 0.9)
    koyucelik = M('koyucelik', '#6b7280', 0.3, 0.8)
    altin = M('altin', '#fbbf24', 0.25, 0.8)
    s1 = O.silindir('sap1', 1.5, 19, (4.5, 0, 0.0), kirmizi, 'x', 8, None, 0.1)
    fi = math.radians(26)
    p0 = (23.0, 0.0)
    p1 = (23.0 + 20 * math.cos(fi), 20 * math.sin(fi))
    s2 = bagla('sap2', 1.5, p0, p1, kirmizi, 8, None, 0.1)
    d = [
        O.silindir('kapak1', 1.9, 2.2, (-5.2, 0, 0.0), celik, 'x', 8),
        O.silindir('kapak2', 1.9, 2.2, (14.2, 0, 0.0), celik, 'x', 8),
        O.silindir('bant1', 1.8, 1.0, (-2.0, 0, 0.0), altin, 'x', 8),
        O.silindir('bant2', 1.8, 1.0, (11.0, 0, 0.0), altin, 'x', 8),
        bagla('kapak3', 1.9, (22.0, -0.4), (23.6, 0.2), celik, 8),
        bagla('kapak4', 1.9, (p1[0] - 1.6, p1[1] - 0.8), p1, koyucelik, 8),
        O.halka('zincir1', 1.5, 0.4, (16.0, 0, 0.0), celik, 'x', 8, 3),
        O.halka('zincir2', 1.5, 0.4, (18.2, 0, 0.0), celik, 'y', 8, 3),
        O.halka('zincir3', 1.5, 0.4, (20.4, 0, 0.2), celik, 'x', 8, 3),
    ]
    O.kontur([s1, s2], 0.5)
    O.grupla([s1, s2] + d)
    O.namlu_ucu((p1[0] + 0.8, 0, p1[1] + 0.4))


# ---------------------------------------------------------------- 11. Silsen: Çiçekli Bayrak Asa
def silsen():
    ahsap = M('ahsap', '#8a5330', 0.6)
    altin = M('altin', '#f4b631', 0.25, 0.9)
    koyu = M('koyu', '#1f2937', 0.5)
    beyaz = M('beyaz', '#fafafa', 0.4)
    sari = M('sari', '#facc15', 0.35)
    yesil = M('yesil', '#4ade80', 0.4)
    sap = O.silindir('sap', 1.0, 46, (17, 0, 0.0), ahsap, 'x', 8, None, 0.1)
    d = [
        O.kure('topuz', 2.2, (-6.4, 0, 0.0), altin, parca=8, halka=5),
        O.silindir('bilezik', 1.8, 3.0, (36, 0, 0.0), altin, 'x', 8),
    ]
    # damalı bayrak (sırığın altından sarkar)
    for i in range(3):
        for j in range(2):
            d.append(O.kutu(f'dama{i}{j}', (4.2, 0.9, 4.2), (19.2 + i * 4.2, 0, -3.2 - j * 4.2), koyu if (i + j) % 2 == 0 else beyaz, 0.15))
    # tepede papatya (yandan görünür)
    for i in range(7):
        a = i / 7 * math.pi * 2
        d.append(O.kure(f'yaprak{i}', 1.7, (42.6 + math.cos(a) * 3.6, 0, math.sin(a) * 3.6), beyaz, olcek=(1, 0.7, 1), parca=4, halka=3))
    d.append(O.kure('gobek', 2.0, (42.6, 0, 0.0), sari, olcek=(1, 0.8, 1), parca=6, halka=4))
    d.append(plaka('yaprak', [(0, 0), (3, 1.6), (6.4, 0), (3, -1.6)], 0.8, (37.4, 0, -1.6), yesil, 'xz', 0.0, don=(0, 0.6, 0)))
    O.kontur([sap], 0.45)
    O.grupla([sap] + d)
    O.namlu_ucu((46.8, 0, 0.0))


# ---------------------------------------------------------------- 12. Serçin: Kanat Tüyü
def sercin():
    krem = M('krem', '#fef3c7', 0.5)
    turuncu = M('turuncu', '#f97316', 0.45)
    koyutur = M('koyuturuncu', '#c2410c', 0.5)
    kahve = M('kahve', '#a16207', 0.55)
    sap = O.silindir('sap', 0.9, 44, (16, 0, 0.0), krem, 'x', 6, None, 0.0)
    govde = plaka('govde', [(10, 0), (16, 4.6), (26, 6.8), (35, 4.4), (43, 0), (35, -4.4), (26, -6.8), (16, -4.6)], 1.0, (0, 0, 0.0), turuncu, 'xz', 0.0)
    d = [sap, govde]
    for i, x in enumerate((14.0, 20.0, 26.0, 32.0)):                                   # krem çapraz çizgiler
        d.append(plaka(f'serit{i}', [(x, 0.3), (x + 2.4, 0.3), (x + 5.0, 6.2 - i * 0.4), (x + 2.6, 6.0 - i * 0.4)], 1.4, (0, 0, 0.0), krem, 'xz', 0.0))
        d.append(plaka(f'seritb{i}', [(x, -0.3), (x + 2.4, -0.3), (x + 5.0, -6.2 + i * 0.4), (x + 2.6, -6.0 + i * 0.4)], 1.4, (0, 0, 0.0), krem, 'xz', 0.0))
    d.append(plaka('damar', [(11, -0.5), (42, -0.3), (42, 0.3), (11, 0.5)], 1.6, (0, 0, 0.0), koyutur, 'xz', 0.0))
    d.append(O.silindir('sarma', 1.6, 6, (-1.0, 0, 0.0), kahve, 'x', 8))
    O.kontur([govde], 0.45)
    O.grupla(d)
    O.namlu_ucu((43.6, 0, 0.0))



# ---------------------------------------------------------------- 6. Ponko: Yıldız Altıpatlar
def ponko():
    celik = M('celik', '#8d96a3', 0.3, 0.9)
    koyucelik = M('koyucelik', '#4b5563', 0.4, 0.7)
    ahsap = M('ahsap', '#8b4a22', 0.6)
    altin = M('altin', '#f4b631', 0.25, 0.9)
    kirmizi = M('kirmizi', '#dc2626', 0.4)
    ana = [
        O.silindir('namlu', 1.9, 22, (19, 0, 4.9), celik, 'x', 10, None, 0.2),
        O.kutu('cerceve', (11, 4.0, 7.0), (2.5, 0, 3.8), celik, 0.9),
        O.silindir('kovan', 4.3, 7.4, (7.6, 0, 4.4), koyucelik, 'x', 8, None, 0.0),     # döner kovan
        O.kutu('kabza', (5.0, 4.4, 12.5), (-3.4, 0, -3.6), ahsap, 1.0, don=(0, 0.5, 0)),  # geriye eğik kabza
    ]
    d = [
        O.kure('arpacik', 1.0, (29.4, 0, 6.4), altin, parca=6, halka=4),
        O.silindir('madalyon', 2.0, 0.8, (-3.8, 2.4, -2.8), altin, 'y', 10, don=(math.radians(90), 0, 0)),
        O.halka('tetikkork', 2.4, 0.4, (1.6, 0, -2.2), altin, 'y', 10, 4),
        O.kutu('horoz', (1.4, 1.2, 3.0), (-3.0, 0, 7.4), koyucelik, 0.3, don=(0, -0.5, 0)),
        O.silindir('bant', 2.2, 1.0, (13, 0, 4.9), altin, 'x', 10),
        O.silindir('uc', 2.2, 1.0, (29.8, 0, 4.9), koyucelik, 'x', 10),
    ]
    for i in range(6):
        a = i * math.pi / 3
        d.append(O.kutu(f'oluk{i}', (6.4, 1.0, 1.0), (7.6, math.sin(a) * 4.4, 4.4 + math.cos(a) * 4.4), koyucelik, 0.0))
    O.kontur(ana, 0.5)
    O.grupla(ana + d)
    O.namlu_ucu((30.4, 0, 4.9))



SILAHLAR = {
    'kinkin': (kinkin, 56, (13, 0, 3.5)), 'veryi': (veryi, 52, (13, 0, 2)), 'kornet': (kornet, 62, (20, 0, 2)),
    'mark': (mark, 56, (22, 0, 3)), 'kent': (kent, 56, (17, 0, 0)), 'ponko': (ponko, 56, (13, 0, 3)),
    'gul': (gul, 56, (6, 0, 0)), 'rani': (rani, 56, (11, 0, 0)), 'beti': (beti, 56, (20, 0, 0)),
    'fanatik': (fanatik, 56, (19, 0, 4)), 'silsen': (silsen, 62, (20, 0, -1)), 'sercin': (sercin, 56, (20, 0, 0)),
}


def main():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    adlar = list(SILAHLAR) if not a or a[0] == 'hepsi' else [a[0]]
    bayrak = ''.join(a[1:])
    glb = 'render' not in bayrak or 'glb' in bayrak
    render = 'render' in bayrak
    for ad in adlar:
        fn, olcek, merkez = SILAHLAR[ad]
        O.sifirla()
        fn()
        if glb:
            O.disa_aktar(f'k-{ad}')
        if render:
            O.render_ikon(f'k-{ad}', olcek=olcek, merkez=merkez, cozunurluk=384, ornek=40)


main()
