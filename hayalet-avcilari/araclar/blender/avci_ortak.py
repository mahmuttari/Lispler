"""Hayalet Avcıları AVC1: 12 avcı + robot için ortak Blender yardımcıları (gerçek 3B karakter modelleri).

MSH5 (4 Aralık 2026): avcı üreticileri (avci_<kod>.py) silindi, avcılar yalnız Meshy modelidir; bu modül yalnız meshy_cevir.py'nin
kullandığı yardımcıları için kaldı. Eski kullanım: Her avcı betiği bu modülü içe aktarır (sys.path.insert + import avci_ortak as A) ve şunları kullanır:
  * EKLEM SÖZLEŞMESİ: kok > kalca > govde > bas; govde > omuz{Sag,Sol} > kol > dirsek > el; kalca > bacak > diz > bilek.
    Eklemler boş nesnedir (GLB'de Object3D düğümü); ağlar eklemin sert çocuğudur (deri/kemik yok). Hepsi 0 dönüşte (dinlenme
    duruşu: kollar aşağıda). Oyun düğümleri adıyla bulup döndürür (uc-avci.js iskeleti ile aynı ad ve eksen).
  * ÖLÇÜ SÖZLEŞMESİ: 1 Blender birimi = oyunda 1 birim. Betiklerde konumlar OYUN koordinatıdır (x yan, y yukarı, +z ön);
    G() bunu Blender'a çevirir (x, -z, y). glTF'ye Y-yukarı yazılınca oyun ekseni birebir döner: ön +Z, yukarı +Y.
    Sag = oyun kodundaki gibi +X tarafı (uc-avci.js kolKur(1)); silah sağ elde.
  * MALZEME SETİ: ten sac ust ust_acik pant bot bot_metal kemer toka goz_beyaz goz_iris goz_bebek kas agiz kontur (+ altin).
    Oyun kostüm renklerini bu adlarla değiştirir. Hepsi mat Principled (oyunda MeshToonMaterial'a çevrilir).
  * KONTUR: eklem başına 'kontur_<eklem>' ters kabuk ağı (azaltılmış kopya, içe katlı), malzeme adı 'kontur'.
  * YÜZ: gözler goz_sag / goz_sol düğümü (merkezde; oyun scale.y ile göz kırpar).
Parça ekleme sırası: parça yaratıcılar (kure, kapsul, kutu, kesit/loft, tup) ağı DÜNYA konumunda kurar ve bir eklemin altına koyar;
bitir() her eklemin parçalarını tek ağda birleştirir, kökü eklem konumuna alır, kontur kabuğunu üretir.
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

KOK = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
MODEL_KLASOR = os.path.join(KOK, 'www', 'model')

# ---------------------------------------------------------------- eklem sözleşmesi
# (ad, ebeveyn, oyun konumu): konumlar uc-avci.js kinkinIskelet ölçüleridir (kalça y=32, omuz ±15,y=56, baş y=60, dirsek -11, el -9)
EKLEMLER = [
    ('kok', None, (0, 0, 0)),
    ('kalca', 'kok', (0, 32, 0)),
    ('govde', 'kalca', (0, 32, 0)),
    ('bas', 'govde', (0, 60, 2)),
    ('omuzSag', 'govde', (15, 56, 0)), ('kolSag', 'omuzSag', (15, 56, 0)),
    ('dirsekSag', 'kolSag', (15, 45, 0)), ('elSag', 'dirsekSag', (15, 36, 0)),
    ('omuzSol', 'govde', (-15, 56, 0)), ('kolSol', 'omuzSol', (-15, 56, 0)),
    ('dirsekSol', 'kolSol', (-15, 45, 0)), ('elSol', 'dirsekSol', (-15, 36, 0)),
    ('bacakSag', 'kalca', (7, 32, 0)), ('dizSag', 'bacakSag', (7, 15.5, 0)), ('bilekSag', 'dizSag', (7, 4, 0)),
    ('bacakSol', 'kalca', (-7, 32, 0)), ('dizSol', 'bacakSol', (-7, 15.5, 0)), ('bilekSol', 'dizSol', (-7, 4, 0)),
]

# Malzeme paleti (kostüm 1). Anahtar = malzeme adı. Betik kendi paletini verir; eksik anahtar bu varsayılandan gelir.
PALET = {
    'ten': '#f3c9a0', 'sac': '#7d4527', 'ust': '#2447c9', 'ust_acik': '#6fa8ea', 'pant': '#2c3a6e',
    'bot': '#4c4652', 'bot_metal': '#8d96a6', 'kemer': '#5b3a21', 'toka': '#c4ccd8',
    'goz_beyaz': '#ffffff', 'goz_iris': '#4a2a16', 'goz_bebek': '#120a08', 'kas': '#4a2716', 'agiz': '#8a3b2a',
    'kontur': '#1b1030', 'altin': '#e8b030',
}

_mat = {}
_eklem = {}
_parca = {}     # eklem adı -> [(nesne, kontur_kaynağı_mı)]
_ozel = []      # birleştirilmeyen adlı nesneler (kostüm eklentileri)


def G(x, y=None, z=0.0):
    """Oyun (x yan, y yukarı, +z ön) -> Blender (x, -z, y). Doğru dönüklüktür (det +1)."""
    if y is None:
        x, y, z = x
    return Vector((x, -z, y))


def V(x, y, z=0.0):
    return Vector((x, y, z))


def sifirla():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mat.clear(); _eklem.clear(); _parca.clear(); _ozel.clear()


def renk(hexa):
    h = hexa.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b), 1.0)


def malzeme(ad, hexa=None):
    """Mat Principled (oyun MeshToonMaterial'a çevirir). Aynı ad tek malzeme."""
    if ad in _mat:
        return _mat[ad]
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = renk(hexa or PALET[ad])
    p.inputs['Roughness'].default_value = 0.9 if ad != 'kontur' else 1.0
    p.inputs['Metallic'].default_value = 0.0
    for ad_ in ('Specular IOR Level', 'Specular'):
        if ad_ in p.inputs:
            p.inputs[ad_].default_value = 0.15
    if ad == 'kontur':
        m.use_backface_culling = True
    _mat[ad] = m
    return m


def malzeme_seti(palet=None):
    """Bütün adlı malzemeleri yaratır (palet: ad -> hex; eksikler PALET'ten)."""
    pl = dict(PALET)
    pl.update(palet or {})
    for ad, h in pl.items():
        malzeme(ad, h)
    return _mat


def M(ad):
    return _mat[ad] if ad in _mat else malzeme(ad)


# ---------------------------------------------------------------- eklemler
def eklemleri_kur(liste=None):
    """Eklem boş nesnelerini (düğüm hiyerarşisi) kurar. Dönüş: ad -> nesne."""
    for ad, ebeveyn, konum in (liste or EKLEMLER):
        o = bpy.data.objects.new(ad, None)
        o.empty_display_type = 'PLAIN_AXES'
        o.empty_display_size = 1.2
        bpy.context.collection.objects.link(o)
        o.location = G(*konum)
        if ebeveyn:
            o.parent = _eklem[ebeveyn]
            o.matrix_parent_inverse = _eklem[ebeveyn].matrix_world.inverted()
        bpy.context.view_layer.update()
        _eklem[ad] = o
        _parca[ad] = []
    return _eklem


def eklem_konum(ad):
    """Eklemin OYUN koordinatındaki dünya konumu."""
    p = _eklem[ad].matrix_world.translation
    return Vector((p.x, p.z, -p.y))


def yan_ad(ad, yon):
    """yan_ad('kol', 1) -> 'kolSag'; yon -1 -> 'kolSol'."""
    return ad + ('Sag' if yon > 0 else 'Sol')


def bos(ad, konum, ebeveyn):
    """Ek boş düğüm (silah_tutamak vb.): konum OYUN koordinatı, dünya."""
    o = bpy.data.objects.new(ad, None)
    o.empty_display_type = 'ARROWS'
    o.empty_display_size = 1.5
    bpy.context.collection.objects.link(o)
    o.location = G(*konum)
    o.parent = _eklem[ebeveyn]
    o.matrix_parent_inverse = _eklem[ebeveyn].matrix_world.inverted()
    bpy.context.view_layer.update()
    _eklem[ad] = o
    return o


# ---------------------------------------------------------------- ağ yardımcıları
def _yumusak(me, aci=76):
    for p in me.polygons:
        p.use_smooth = True
    try:
        me.use_auto_smooth = True
        me.auto_smooth_angle = math.radians(aci)
    except AttributeError:
        pass


def _nesne(ad, bm, mat, eklem, kontur=True, ozel=False, aci=76):
    """bmesh'ten nesne yapar; dünya konumunda, eklemin sert çocuğu. ozel=True: birleşmez, adı korunur."""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.normal_update()
    c0 = sum((v.co for v in bm.verts), Vector()) / max(1, len(bm.verts))
    if sum(f.normal.dot(f.calc_center_median() - c0) * f.calc_area() for f in bm.faces) < 0:     # içe bakıyorsa çevir
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(ad)
    bm.to_mesh(me)
    bm.free()
    _yumusak(me, aci)
    me.materials.append(mat if not isinstance(mat, str) else M(mat))
    o = bpy.data.objects.new(ad, me)
    bpy.context.collection.objects.link(o)
    e = _eklem[eklem]
    o.parent = e
    o.matrix_parent_inverse = e.matrix_world.inverted()
    if ozel:
        _ozel.append(o)
    else:
        _parca[eklem].append((o, kontur))
    return o


def _don(don):
    if not don:
        return Matrix.Identity(3)
    return (Matrix.Rotation(don[2], 3, 'Z') @ Matrix.Rotation(don[1], 3, 'Y') @ Matrix.Rotation(don[0], 3, 'X'))


def kure(ad, c, r, mat, eklem, don=None, seg=14, halka_sayi=9, **kw):
    """Elipsoit: c merkez (oyun), r = (rx, ry, rz) ya da tek sayı; kutup ekseni oyun Y. don: oyun Euler (rad)."""
    if not isinstance(r, (tuple, list)):
        r = (r, r, r)
    if max(r) < 1.6:                                  # küçük küre (düğme, parıltı): az çokgen
        seg, halka_sayi = min(seg, 8), min(halka_sayi, 5)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=halka_sayi, radius=1.0)
    R = _don(don)
    c = Vector(c)
    for v in bm.verts:
        x, y, z = v.co
        p = R @ Vector((x * r[0], z * r[1], y * r[2])) + c       # sphere z (kutup) -> oyun Y
        v.co = G(p)
    return _nesne(ad, bm, mat, eklem, **kw)


def kapsul(ad, p0, p1, r0, r1, mat, eklem, genis=1.0, ince=1.0, yan=(1, 0, 0), seg=12, halka_sayi=7, **kw):
    """Konik kapsül (iki ucu yuvarlak, yarıçap r0 -> r1). genis/ince: kesit ölçeği (yan eksen / dik eksen)."""
    p0, p1 = Vector(p0), Vector(p1)
    d = (p1 - p0).normalized()
    a = (Vector(yan) - Vector(yan).dot(d) * d)
    if a.length < 1e-4:
        a = Vector((0, 0, 1)) - Vector((0, 0, 1)).dot(d) * d
    a.normalize()
    b = d.cross(a)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=halka_sayi | 1, radius=1.0)   # tek sayı: ekvator halkası yok
    for v in bm.verts:
        x, y, z = v.co
        yerel = a * (x * genis) + b * (y * ince) + d * z
        v.co = G((p1 + yerel * r1) if z >= 0 else (p0 + yerel * r0))
    return _nesne(ad, bm, mat, eklem, **kw)


def kutu(ad, c, boyut, mat, eklem, yr=0.8, don=None, seg=None, **kw):
    """Yuvarlak köşeli kutu: boyut (x, y, z) oyun ekseninde, yr köşe yuvarlama yarıçapı."""
    if seg is None:                                   # ince/küçük kutuda tek dilim yuvarlama (az çokgen)
        seg = 1 if min(boyut) < 3.5 else 2
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * boyut[0], v.co.y * boyut[1], v.co.z * boyut[2]))
    yr = min(yr, min(boyut) * 0.49)
    if yr > 0.01:
        bmesh.ops.bevel(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], offset=yr, offset_type='OFFSET',
                        profile=0.5, segments=seg, affect='EDGES')
    R = _don(don)
    c = Vector(c)
    for v in bm.verts:
        v.co = G(R @ v.co + c)
    return _nesne(ad, bm, mat, eklem, **kw)


def kesit(c, ru, rv, p=2.0, u=(1, 0, 0), v=(0, 0, 1)):
    """Loft halkası: merkez c (oyun), u/v kesit eksenleri, ru/rv yarıçaplar, p süper-elips üssü (2 elips, 4 yuvarlak kare)."""
    return {'c': Vector(c), 'ru': max(ru, 0.01), 'rv': max(rv, 0.01), 'p': p, 'u': Vector(u), 'v': Vector(v)}


def dikey(y, rx, rz, cx=0.0, cz=0.0, p=2.0):
    """Dikey (Y ekseni boyunca) loft halkası kısayolu."""
    return kesit((cx, y, cz), rx, rz, p)


def ileri(z, rx, ry, cx=0.0, cy=0.0, p=2.0):
    """İleri (Z ekseni boyunca) loft halkası kısayolu (ayak, boru)."""
    return kesit((cx, cy, z), rx, ry, p, u=(1, 0, 0), v=(0, 1, 0))


def loft(ad, halkalar, mat, eklem, seg=20, kapak=(True, True), **kw):
    """Halkalar boyunca yüzey (gövde, bacak, bot, boyun…). Uçlar merkeze yelpaze ile kapanır."""
    bm = bmesh.new()
    halka_v = []
    for h in halkalar:
        sira = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            ca, sa = math.cos(a), math.sin(a)
            e = 2.0 / h['p']
            x = math.copysign(abs(ca) ** e, ca)
            z = math.copysign(abs(sa) ** e, sa)
            pt = h['c'] + h['u'] * (h['ru'] * x) + h['v'] * (h['rv'] * z)
            sira.append(bm.verts.new(G(pt)))
        halka_v.append(sira)
    for k in range(len(halka_v) - 1):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((halka_v[k][i], halka_v[k][j], halka_v[k + 1][j], halka_v[k + 1][i]))
    for yon, flag in ((0, kapak[0]), (-1, kapak[1])):
        if flag:
            sira = halka_v[yon]
            m = bm.verts.new(G(halkalar[yon]['c']))
            for i in range(seg):
                bm.faces.new((sira[i], sira[(i + 1) % seg], m))
    return _nesne(ad, bm, mat, eklem, **kw)


def _catmull(P, n):
    """Düzgün Catmull-Rom: noktalardan geçen n örnekli eğri."""
    P = [Vector(p) for p in P]
    if len(P) == 2:
        return [P[0].lerp(P[1], i / (n - 1)) for i in range(n)]
    Q = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    seg = len(P) - 1
    cikti = []
    for i in range(n):
        t = i / (n - 1) * seg
        k = min(int(t), seg - 1)
        u = t - k
        p0, p1, p2, p3 = Q[k], Q[k + 1], Q[k + 2], Q[k + 3]
        cikti.append(0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3))
    return cikti


def tup(ad, noktalar, rf, mat, eklem, yan=(1, 0, 0), yassi=1.0, genis=1.0, n=8, kenar=8, **kw):
    """Eğri boyunca süpürülmüş boru (saç tutamı, kaş, ağız, parmak). noktalar: oyun; rf(t) -> yarıçap (t 0..1).
    yan: kesit genişliği yönü; genis x yan yönünde, yassi x dik yönde çarpan."""
    eg = _catmull(noktalar, n)
    bm = bmesh.new()
    yan = Vector(yan)
    sira = []
    for i, p in enumerate(eg):
        t = i / (n - 1)
        T = (eg[min(i + 1, n - 1)] - eg[max(i - 1, 0)]).normalized()
        W = yan - yan.dot(T) * T
        if W.length < 1e-4:
            W = Vector((0, 1, 0)) - Vector((0, 1, 0)).dot(T) * T
        W.normalize()
        N = T.cross(W)
        r = max(rf(t), 0.02)
        ring = []
        for k in range(kenar):
            a = 2 * math.pi * k / kenar
            ring.append(bm.verts.new(G(p + W * (math.cos(a) * r * genis) + N * (math.sin(a) * r * yassi))))
        sira.append(ring)
    for k in range(n - 1):
        for i in range(kenar):
            j = (i + 1) % kenar
            bm.faces.new((sira[k][i], sira[k][j], sira[k + 1][j], sira[k + 1][i]))
    for yon in (0, -1):
        m = bm.verts.new(G(eg[yon]))
        for i in range(kenar):
            bm.faces.new((sira[yon][i], sira[yon][(i + 1) % kenar], m))
    return _nesne(ad, bm, mat, eklem, **kw)


def ozel_birlestir(nesneler, ad, merkez, **ekstra):
    """Birleşmeyen adlı düğüm (göz, kostüm eklentisi): parçaları tek ağda toplar, başlangıcı oyun koordinatı 'merkez'e koyar.
    Parçalar _nesne(..., ozel=True) ile yaratılmış olmalı; çok malzemeli olabilir. ekstra -> glTF extras."""
    for o in nesneler:
        if o in _ozel:
            _ozel.remove(o)
    o = _birlestir(nesneler, ad)
    _yumusak(o.data)
    o['_merkez'] = list(merkez)
    for k, v in ekstra.items():
        o[k] = v
    _ozel.append(o)
    return o


def kutle_birlestir(eklem, ilk, ad, voksel=0.8, yumusat=(0.6, 4), hedef_ucgen=3000):
    """Eklemin ilk'ten sonraki parçalarını (saç tutamları) tek 'heykel' kütlede toplar: voksel yeniden örgü ile birleşir,
    yumuşatılır, hedef üçgene azaltılır. Tutam arası çukurlar korunur, uçlar yumuşar; kontur ve gölge tek kabuktan gelir."""
    liste = _parca[eklem][ilk:]
    del _parca[eklem][ilk:]
    nesneler = [o for o, _ in liste]
    mat = nesneler[0].data.materials[0]
    o = _birlestir(nesneler, ad)
    bpy.context.view_layer.objects.active = o
    rm = o.modifiers.new('rm', 'REMESH')
    rm.mode = 'VOXEL'
    rm.voxel_size = voksel
    rm.use_smooth_shade = True
    bpy.ops.object.modifier_apply(modifier=rm.name)
    if yumusat:
        sm = o.modifiers.new('sm', 'SMOOTH')
        sm.factor, sm.iterations = yumusat
        bpy.ops.object.modifier_apply(modifier=sm.name)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.to_mesh(o.data)
    n = len(bm.faces)
    bm.free()
    if n > hedef_ucgen:
        dc = o.modifiers.new('dc', 'DECIMATE')
        dc.ratio = hedef_ucgen / n
        bpy.ops.object.modifier_apply(modifier=dc.name)
    o.data.materials.clear()
    o.data.materials.append(mat)
    _yumusak(o.data, 55)
    _parca[eklem].append((o, True))
    return o


def eklem_don(eklem, aci, eksen='X'):
    """Eklemin altındaki parçaları (ağlar ve göz/kostüm düğümleri) eklem noktası çevresinde aci (rad, oyun ekseni) kadar BAKER:
    dinlenme duruşuna sabit eğim vermek içindir (kafa kalkıklığı gibi); eklem dönüşü yine 0 kalır. bitir()'den ÖNCE çağrılır."""
    p = _eklem[eklem].matrix_world.translation.copy()
    M4 = Matrix.Translation(p) @ Matrix.Rotation(aci, 4, eksen) @ Matrix.Translation(-p)
    hedef = [o for o, _ in _parca[eklem]] + [o for o in _ozel if o.parent == _eklem[eklem]]
    for o in hedef:
        o.data.transform(M4)


# ---------------------------------------------------------------- birleştirme, kontur, çıkış
def _birlestir(nesneler, ad):
    bpy.ops.object.select_all(action='DESELECT')
    for o in nesneler:
        o.select_set(True)
    bpy.context.view_layer.objects.active = nesneler[0]
    if len(nesneler) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = ad
    o.data.name = ad
    return o


def _kokleri_eklem_yap(o, eklem):
    """Dünya koordinatlı ağın başlangıcını eklem konumuna taşır (düğüm çevirisi 0 olur)."""
    p = _eklem[eklem].matrix_world.translation.copy()
    o.data.transform(Matrix.Translation(-p))
    o.location = p
    o.matrix_parent_inverse = _eklem[eklem].matrix_world.inverted()


def kontur_kabuk(kaynaklar, ad, eklem, kalin=0.7, oran=0.45):
    """Ters kabuk: kaynakların kopyasını birleştirir, azaltır, normal boyunca şişirir, yüzleri çevirir; malzeme 'kontur'."""
    kop = []
    for o in kaynaklar:
        c = o.copy()
        c.data = o.data.copy()
        bpy.context.collection.objects.link(c)
        c.data.materials.clear()
        kop.append(c)
    k = _birlestir(kop, ad)
    bm = bmesh.new()
    bm.from_mesh(k.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.02)
    bm.to_mesh(k.data)
    bm.free()
    bpy.context.view_layer.objects.active = k
    if oran < 1:
        dc = k.modifiers.new('azalt', 'DECIMATE')
        dc.ratio = oran
        bpy.ops.object.modifier_apply(modifier=dc.name)
    _yumusak(k.data, 80)
    dm = k.modifiers.new('kabuk', 'DISPLACE')
    dm.strength = kalin
    dm.mid_level = 0.0
    dm.direction = 'NORMAL'
    bpy.ops.object.modifier_apply(modifier=dm.name)
    bm = bmesh.new()
    bm.from_mesh(k.data)
    bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.to_mesh(k.data)
    bm.free()
    k.data.materials.append(M('kontur'))
    _yumusak(k.data, 80)
    _kokleri_eklem_yap(k, eklem)
    return k


def bitir(kontur_kalin=0.7, kontur_oran=0.45, kontursuz=(), oranlar=None):
    """Her eklemin parçalarını tek ağda birleştirir (m_<eklem>) ve kontur_<eklem> kabuğunu üretir."""
    sonuc = {}
    for eklem, liste in list(_parca.items()):
        if not liste:
            continue
        kont = [o for o, k in liste if k]
        if kont and eklem not in kontursuz:
            kontur_kabuk(kont, 'kontur_' + eklem, eklem, kontur_kalin, (oranlar or {}).get(eklem, kontur_oran))
        o = _birlestir([o for o, _ in liste], 'm_' + eklem)
        _kokleri_eklem_yap(o, eklem)
        sonuc[eklem] = o
    for o in _ozel:                       # göz ve kostüm eklentileri: adı korunur, başlangıç verilen merkezde (yoksa eklemde)
        if '_merkez' in o:
            p = G(*o['_merkez'])
            del o['_merkez']
            par = o.parent
            o.data.transform(Matrix.Translation(-p))
            o.location = p
            o.matrix_parent_inverse = par.matrix_world.inverted()
        else:
            _kokleri_eklem_yap(o, o.parent.name)
    return sonuc


def ucgen_say(gizli_ad_baslangic=()):
    n = 0
    dg = bpy.context.evaluated_depsgraph_get()
    for o in bpy.data.objects:
        if o.type != 'MESH' or any(o.name.startswith(b) for b in gizli_ad_baslangic):
            continue
        e = o.evaluated_get(dg)
        m = e.to_mesh()
        m.calc_loop_triangles()
        n += len(m.loop_triangles)
        e.to_mesh_clear()
    return n


def ozel_isaretle(o, **ekstra):
    """Özel özellik (glTF extras -> three.js userData). Kostüm eklentileri gizli=1 alır; oyun .visible=false yapar."""
    for k, v in ekstra.items():
        o[k] = v


def disa_aktar(ad):
    os.makedirs(MODEL_KLASOR, exist_ok=True)
    yol = os.path.join(MODEL_KLASOR, f'avci-{ad}.glb')
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.data.objects:
        if o.type in ('MESH', 'EMPTY'):
            o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=yol, export_format='GLB', use_selection=True, export_apply=False, export_yup=True,
        export_materials='EXPORT', export_image_format='NONE', export_cameras=False, export_lights=False,
        export_extras=True, export_draco_mesh_compression_enable=False, export_animations=False,
    )
    print(f'GLB avci-{ad}: {os.path.getsize(yol)} bayt, {ucgen_say()} üçgen (gizli kostüm eklentileri dahil)')
    return yol


# ---------------------------------------------------------------- önizleme render'ı (Cycles, yumuşak kil görünümü + Freestyle çizgi)
def _kamera(sc, yon, merkez, olcek, w, h):
    kd = bpy.data.cameras.new('kam')
    kd.type = 'ORTHO'
    kd.ortho_scale = olcek
    ko = bpy.data.objects.new('kam', kd)
    sc.collection.objects.link(ko)
    n = Vector(yon).normalized()
    ko.location = merkez + n * 300
    ko.rotation_euler = (-n).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = ko
    sc.render.resolution_x, sc.render.resolution_y = w, h
    return ko


def _isik(sc, ad, enerji, yer, merkez, boyut=60, renk_=(1, 1, 1)):
    ld = bpy.data.lights.new(ad, 'AREA')
    ld.energy = enerji
    ld.size = boyut
    ld.color = renk_
    lo = bpy.data.objects.new(ad, ld)
    sc.collection.objects.link(lo)
    lo.location = merkez + Vector(yer)
    lo.rotation_euler = (merkez - lo.location).to_track_quat('-Z', 'Y').to_euler()


def render_gorunumler(onek, gorunumler=None, w=640, h=832, olcek=116, merkez=(0, 0, 50), ornek=40):
    """Ön, sol yan, arka, 3/4 ön ortografik render: <onek>-<ad>.png. Blender yönleri: ön -Y; kamera yönü = kameradan hedefe ters."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = ornek
    sc.cycles.use_denoising = False
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.filter_size = 1.2
    sc.view_settings.view_transform = 'Standard'
    for o in bpy.data.objects:                              # kontur kabuğu render'da gizli (Freestyle çizer), kostüm eklentileri de
        if o.name.startswith('kontur_') or o.get('gizli'):
            o.hide_render = True
    sc.render.use_freestyle = True
    sc.render.line_thickness_mode = 'ABSOLUTE'
    sc.render.line_thickness = 1.3
    vl = sc.view_layers[0]
    vl.use_freestyle = True
    while vl.freestyle_settings.linesets:
        vl.freestyle_settings.linesets.remove(vl.freestyle_settings.linesets[0])
    ls = vl.freestyle_settings.linesets.new('k')
    ls.select_silhouette = False
    ls.select_external_contour = True
    ls.select_border = False
    ls.select_crease = False
    st = ls.linestyle or bpy.data.linestyles.new('k')
    st.color = (0.106, 0.063, 0.188)
    st.thickness = 2.2
    ls.linestyle = st
    wd = bpy.data.worlds.new('d')
    wd.use_nodes = True
    bg = wd.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.9, 0.93, 1.0, 1)
    bg.inputs['Strength'].default_value = 1.1
    sc.world = wd
    m = Vector(merkez)
    _isik(sc, 'ana', 12000, (-60, -90, 90), m, 70, (1, 0.97, 0.92))
    _isik(sc, 'dolgu', 5000, (90, -70, 30), m, 70, (0.85, 0.92, 1))
    _isik(sc, 'kenar', 6000, (10, 90, 70), m, 40)
    yonler = gorunumler or {'on': (0, -1, 0), 'yan': (1, 0, 0), 'arka': (0, 1, 0), 'uc4': (-1, -1, 0.25)}
    cikti = {}
    ko = None
    for ad, yon in yonler.items():
        if ko:
            bpy.data.objects.remove(ko)
        ko = _kamera(sc, yon, m, olcek, w, h)
        sc.render.filepath = f'{onek}-{ad}.png'
        bpy.ops.render.render(write_still=True)
        cikti[ad] = sc.render.filepath
    return cikti


def baslat():
    """Betik girişi: '-- glb', '-- render', '-- onizleme'; bayrak yoksa glb. Dönüş: bayrak kümesi."""
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return set(a) or {'glb'}
