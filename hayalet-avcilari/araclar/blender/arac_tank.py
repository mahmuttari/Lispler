"""Hayalet Avcıları ARC1/ARC2/ARC4: tank (araç) 3D modeli. ARC4: ChatGPT tasarımı gorsel/hamblender/TR01.png'ye göre yeniden yazıldı:
neşeli, tombul oyuncak tank. Gökyüzü mavisi yuvarlak gövde, lacivert girintili levhalar, gümüş perçinler, paletlerin üstünde kalın turuncu
çamurluk kuşağı, koyu gri iri paletler, 3 büyük yol tekerleği, yuvarlak kubbeli taret (turuncu halka, camgöbeği kubbe, küçük direksiyon, ucunda
turuncu top olan anten), kısa kalın namlu ve şişman turuncu namlu halkası; önde iki sarı far ve üç yuvalı lacivert ızgara, arkada kırmızı stop
lambaları ve turuncu çekme kancası, yanda turuncu alet kutusu.
Kaynak betik; çıktı www/model/arac-tank.glb (<= 600 KB, <= ~25.000 üçgen).

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/arac_tank.py
Koordinat (Blender): tank önü +X, sol +Y, yukarı +Z; boy yaklaşık 56 (namlu ile 67), en 50. glTF'ye Y-yukarı yazılır (önü +X kalır).
Düğümler (oyun arac-3d.js bunları ada göre bulur):
  tank            kök
    govde_*       gövde parçaları (malzemeye göre birleşik) + kontur_*
    taret         DÖNER: pivot (0, 0, 20); içinde taret_* parçaları, kontur ve 'namlu_ucu' (boş nesne, taret düğümüne göre +X 38,3)
    egzoz         boş nesne (arka sağdaki küçük egzoz borusunun ağzı; duman buradan çıkar)
    tekerlek_s<i>, tekerlek_d<i>  DÖNER (glTF Z ekseni etrafında): sol/sağ 5'er tekerlek
                  (0 = arka avara, 1..3 = büyük yol tekerlekleri, 4 = ön çekici dişli çark; 0 ve 4 paletin içinde saklı).
                  Sağ taraf sol ağın aynası (ölçek -1).
    palet_s_f0..f2, palet_d_f0..f2  palet tırnak halkasının 3 evresi (yalnız biri görünür: kod sırayla açar, kayma yanılsaması).
                  Tırnak aralığı PALET_CEVRE / TIRNAK_SAY; arac-3d.js evre adımını buna göre ölçekler (PALET_KAT).
Kontur: ters kabuk ('kontur' malzemesi); kalın kontur ana siluet, ince kontur küçük parçalarda.
Biçim: gövde ve taret süper elips halka dizilerinden (loft) çekilir; levhalar yüzeye oturan yumuşak "yastık" yamalarıdır; kutular Bevel
değiştiricisiyle yuvarlanır; hepsi Weighted Normal değiştiricisiyle gölgelenir (hepsi dışa aktarmadan önce uygulanır).
Doku resmi yok: bütün renkler malzemeyle.
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ortak as O  # noqa: E402

CIKTI = os.path.join(O.MODEL_KLASOR, 'arac-tank.glb')

PIVOT = (0.0, 0.0, 20.0)
RAY_Y = 17.25           # palet ortası (sol +, sağ -); palet y 10,5..24,0
PALET_Y0, PALET_Y1 = 10.5, 24.0
TIRNAK_SAY = 20
PALET_UZUN = 37.0       # düz kısım uzunluğu (yay merkezleri arası)
PALET_R = 7.9           # yarım daire yarıçapı (tırnak orta hattı)
PALET_MERKEZ_Z = 9.5
PALET_CEVRE = 2 * PALET_UZUN + 2 * math.pi * PALET_R
YOL_X = (13.0, -1.0, -15.0)    # 3 büyük yol tekerleği
YOL_Z, YOL_R, YOL_Y = 9.5, 5.75, 20.8
EGZOZ = (-21.8, 14.5, 32.4)
NAMLU_X, NAMLU_Z = 38.3, 37.0


# ------------------------------------------------------------------ küçük kitaplık
def M(yer=(0, 0, 0), don=(0, 0, 0), olcek=(1, 1, 1)):
    q = don if isinstance(don, Quaternion) else Euler(don, 'XYZ').to_quaternion()
    return Matrix.LocRotScale(Vector(yer), q, Vector(olcek))


def yon_don(d):
    """+Z eksenini d yönüne çeviren dönüş."""
    return Vector((0, 0, 1)).rotation_difference(Vector(d).normalized())


Z2X = Euler((0, math.pi / 2, 0), 'XYZ').to_quaternion()      # +Z -> +X
Z2Y = Euler((-math.pi / 2, 0, 0), 'XYZ').to_quaternion()     # +Z -> +Y


def sgn(v):
    return 1.0 if v >= 0 else -1.0


def ekle_bm(hedef, kaynak, mat=None):
    harita = {}
    for v in kaynak.verts:
        harita[v] = hedef.verts.new(mat @ v.co if mat else v.co)
    for f in kaynak.faces:
        try:
            hedef.faces.new([harita[v] for v in f.verts])
        except ValueError:
            pass
    kaynak.free()


def duzelt(bm):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])


def pahla(bm, w, seg=3, aci=30):
    """Parçaya Bevel değiştiricisi uygular (geçici nesne üzerinde) ve yeni bmesh döndürür."""
    me = bpy.data.meshes.new('gecici')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('gecici', me)
    bpy.context.collection.objects.link(o)
    b = o.modifiers.new('pah', 'BEVEL')
    b.width = w
    b.segments = seg
    b.limit_method = 'ANGLE'
    b.angle_limit = math.radians(aci)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=b.name)
    sonuc = bmesh.new()
    sonuc.from_mesh(o.data)
    duzelt(sonuc)
    bpy.data.objects.remove(o)
    bpy.data.meshes.remove(me)
    return sonuc


def egri(noktalar, x):
    """Kübik Hermite (sonlu fark teğetli) ile (x, değer) noktalarından düzgün interpolasyon."""
    n = len(noktalar)
    if x <= noktalar[0][0]:
        return noktalar[0][1]
    if x >= noktalar[-1][0]:
        return noktalar[-1][1]
    i = 0
    while noktalar[i + 1][0] < x:
        i += 1

    def teget(k):
        a, b = max(k - 1, 0), min(k + 1, n - 1)
        return (noktalar[b][1] - noktalar[a][1]) / (noktalar[b][0] - noktalar[a][0])
    x0, y0 = noktalar[i]
    x1, y1 = noktalar[i + 1]
    h = x1 - x0
    t = (x - x0) / h
    m0, m1 = teget(i) * h, teget(i + 1) * h
    return ((2 * t ** 3 - 3 * t ** 2 + 1) * y0 + (t ** 3 - 2 * t ** 2 + t) * m0
            + (-2 * t ** 3 + 3 * t ** 2) * y1 + (t ** 3 - t ** 2) * m1)


class Kova:
    """Parçaları (grup, malzeme) anahtarıyla tek bmesh'te biriktirir; konturlu parçalar ayrıca kontur kovasına."""

    def __init__(self):
        self.bm = {}
        self.mal = {}
        self.kontur = {}

    def ekle(self, grup, m, bm, mat=None, kontur=None, kontur_bm=None):
        """kontur_bm verilirse kontur kabuğu o (daha az üçgenli) ağdan çıkar; yoksa parçanın kendisinden."""
        k = (grup, m.name)
        if k not in self.bm:
            self.bm[k] = bmesh.new()
            self.mal[k] = m
        if kontur:
            kk = (grup, kontur)
            if kk not in self.kontur:
                self.kontur[kk] = bmesh.new()
            ekle_bm(self.kontur[kk], kontur_bm if kontur_bm is not None else bm.copy(), mat)
        elif kontur_bm is not None:
            kontur_bm.free()
        ekle_bm(self.bm[k], bm, mat)

    # ---- temel şekiller
    def kutu(self, grup, boyut, yer, m, pah=0.5, don=(0, 0, 0), kontur=None, seg=3):
        """Bevel değiştiricili yuvarlak kutu (boyut = x, y, z)."""
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Diagonal(Vector((*boyut, 1.0))))
        pah = min(pah, min(boyut) * 0.46)
        if pah >= 0.08:
            bm = pahla(bm, pah, seg)
        self.ekle(grup, m, bm, M(yer, don), kontur)

    def prizma(self, grup, profil, eksen, a0, a1, m, pah=0.0, seg=3, kontur=None):
        """2B profil (u, v) eksen boyunca a0..a1 çekilir. eksen 'y': (x=u, z=v); 'x': (y=u, z=v)."""
        def P(u, v, a):
            return {'y': (u, a, v), 'x': (a, u, v), 'z': (u, v, a)}[eksen]
        bm = bmesh.new()
        v0 = [bm.verts.new(P(u, v, a0)) for u, v in profil]
        v1 = [bm.verts.new(P(u, v, a1)) for u, v in profil]
        n = len(profil)
        bm.faces.new(v0)
        bm.faces.new(list(reversed(v1)))
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new([v0[i], v0[j], v1[j], v1[i]])
        duzelt(bm)
        bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method='BEAUTY', ngon_method='EAR_CLIP')   # içbükey kapaklar düzgün üçgenlensin
        kb = None
        if pah > 0:
            if kontur:
                kb = pahla(bm.copy(), pah, 1)
            bm = pahla(bm, pah, seg)
        self.ekle(grup, m, bm, None, kontur, kb)

    def donel(self, grup, profil, m, mat, seg=24, kapali=False, kontur=None):
        """Z ekseni etrafında dönel yüzey. profil = [(r, h)]; r=0 uçları kutup. kapali=True: profil halka kesitidir."""
        bm = bmesh.new()
        hal = []
        for r, h in profil:
            if abs(r) < 1e-6:
                hal.append(bm.verts.new((0, 0, h)))
            else:
                hal.append([bm.verts.new((r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), h)) for k in range(seg)])
        n = len(profil)
        for i in range(n if kapali else n - 1):
            a, b = hal[i], hal[(i + 1) % n]
            for k in range(seg):
                k2 = (k + 1) % seg
                if isinstance(a, list) and isinstance(b, list):
                    bm.faces.new([a[k], a[k2], b[k2], b[k]])
                elif isinstance(a, list):
                    bm.faces.new([a[k], a[k2], b])
                elif isinstance(b, list):
                    bm.faces.new([a, b[k2], b[k]])
        if not kapali:
            for ucs in (hal[0], hal[-1]):
                if isinstance(ucs, list):
                    bm.faces.new(ucs)
        duzelt(bm)
        self.ekle(grup, m, bm, mat, kontur)

    def yuzeyli(self, grup, noktalar, m, mat=None, kontur=None, pah=0.0):
        """Dışbükey zarf (convex hull)."""
        bm = bmesh.new()
        vs = [bm.verts.new(p) for p in noktalar]
        r = bmesh.ops.convex_hull(bm, input=vs)
        sil = [g for g in r['geom_interior'] + r['geom_unused'] if isinstance(g, bmesh.types.BMVert)]
        if sil:
            bmesh.ops.delete(bm, geom=sil, context='VERTS')
        bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1.5), verts=bm.verts[:], edges=bm.edges[:])
        duzelt(bm)
        if pah > 0:
            bm = pahla(bm, pah)
        self.ekle(grup, m, bm, mat, kontur)

    # ---- döner şekiller için kısayollar
    def silindir_x(self, grup, x0, x1, r, m, yer_yz=(0, 0), rr=0.8, kontur=None, seg=18):
        pr = yuv_profil(0, r, 0, x1 - x0, rr)
        self.donel(grup, pr, m, M((x0, yer_yz[0], yer_yz[1]), Z2X), seg, False, kontur)

    def halka_x(self, grup, x0, x1, r0, r1, m, yer_yz=(0, 0), rr=0.8, kontur=None, seg=20):
        pr = yuv_profil(r0, r1, 0, x1 - x0, rr)
        self.donel(grup, pr, m, M((x0, yer_yz[0], yer_yz[1]), Z2X), seg, True, kontur)

    def civata(self, grup, p, n, m, r=0.85, h=0.7, seg=8):
        """Gümüş perçin: yüzeye gömülü yarım küre."""
        pr = [(0, h)] + [(r * math.sin(t), h * math.cos(t)) for t in (math.radians(a) for a in (40, 75))] + [(r, 0.0), (r, -0.25), (0, -0.25)]
        self.donel(grup, pr, m, M(Vector(p), yon_don(n)), 6)

    # ---- yüzeye oturan yastık levha
    def plaka(self, grup, f, ipucu, a, b, rc, h, m, ofset=0.0, kontur=None, profil=None):
        """f(u, v) -> yüzey noktası; ipucu = yaklaşık dış normal. Yarı boyutlar a, b; köşe yarıçapı rc; yükseklik h.
        Yastık: iç içe küçülen yuvarlak dikdörtgen halkalar, kenarda yüzeyin biraz içinden başlayıp yükselir."""
        mn = min(a, b)
        olc = min(1.0, 0.42 * mn / 1.3)
        offs = [0.0, 0.30 * olc, 0.75 * olc, 1.3 * olc]
        hs = [-0.45, 0.40 * h, 0.85 * h, 1.0 * h]
        if profil:
            offs, hs = profil
        seg = 4
        bm = bmesh.new()
        halkalar = []
        e = 0.05
        for t, hh in zip(offs, hs):
            aa, bb = a - t, b - t
            rr = max(min(rc - t, aa - 0.01, bb - 0.01), 0.2)
            pts = []
            for ci, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
                cu, cv = sx * (aa - rr), sy * (bb - rr)
                for k in range(seg + 1):
                    ang = math.radians(ci * 90 + 90 * k / seg)
                    # köşe başlangıç açıları: (+,+) 0..90, (-,+) 90..180, (-,-) 180..270, (+,-) 270..360
                    pts.append((cu + rr * math.cos(ang), cv + rr * math.sin(ang)))
            hal = []
            for u, v in pts:
                p = f(u, v)
                pu = f(u + e, v) - f(u - e, v)
                pv = f(u, v + e) - f(u, v - e)
                nn = pu.cross(pv).normalized()
                if nn.dot(ipucu) < 0:
                    nn = -nn
                hal.append(bm.verts.new(p + nn * (hh + ofset)))
            halkalar.append(hal)
        n = len(halkalar[0])
        for i in range(len(halkalar) - 1):
            for k in range(n):
                k2 = (k + 1) % n
                bm.faces.new([halkalar[i][k], halkalar[i][k2], halkalar[i + 1][k2], halkalar[i + 1][k]])
        bm.faces.new(halkalar[-1])
        bm.faces.new(list(reversed(halkalar[0])))
        duzelt(bm)
        self.ekle(grup, m, bm, None, kontur)

    # ---- grupları nesneye çevir
    def nesneler(self, grup, ad_onek):
        sonuc = []
        for (g, mad), bm in list(self.bm.items()):
            if g != grup:
                continue
            o = yeni_nesne(f'{ad_onek}{mad}', bm, self.mal[(g, mad)], normal=True)
            sonuc.append(o)
            del self.bm[(g, mad)]
        return sonuc

    def konturlar(self, grup, ad):
        sonuc = []
        for (g, kalin), bm in list(self.kontur.items()):
            if g != grup:
                continue
            o = yeni_nesne('kontur_tmp', bm, O.malzeme('kontur', '#1b1030', 1.0), normal=False)
            kontur_yap(o, kalin)
            sonuc.append(o)
            del self.kontur[(g, kalin)]
        o = O.uygula_ve_birlestir(sonuc, ad) if len(sonuc) > 1 else sonuc[0]
        o.name = ad
        return [o]


def yuv_profil(r0, r1, h0, h1, rr, m=2):
    """Yuvarlak köşeli dikdörtgen kesit (r, h). r0 == 0 ise eksen tarafı açık uçlu (kutuplar)."""
    pts = []
    if rr <= 0:
        return [(0.0, h0), (r1, h0), (r1, h1), (0.0, h1)] if r0 <= 1e-6 else [(r0, h0), (r1, h0), (r1, h1), (r0, h1)]
    rr = min(rr, (r1 - r0) / 2 - 1e-3, (h1 - h0) / 2 - 1e-3)

    def yay(cr, ch, a0, a1):
        for k in range(m + 1):
            a = math.radians(a0 + (a1 - a0) * k / m)
            pts.append((cr + rr * math.cos(a), ch + rr * math.sin(a)))
    if r0 <= 1e-6:
        pts.append((0.0, h0))
        yay(r1 - rr, h0 + rr, -90, 0)
        yay(r1 - rr, h1 - rr, 0, 90)
        pts.append((0.0, h1))
    else:
        yay(r1 - rr, h0 + rr, -90, 0)
        yay(r1 - rr, h1 - rr, 0, 90)
        yay(r0 + rr, h1 - rr, 90, 180)
        yay(r0 + rr, h0 + rr, 180, 270)
    return pts


def yeni_nesne(ad, bm, m, normal=True):
    me = bpy.data.meshes.new(ad)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(ad, me)
    bpy.context.collection.objects.link(o)
    me.materials.append(m)
    if normal:
        for p in me.polygons:
            p.use_smooth = True
        if hasattr(me, 'use_auto_smooth'):
            me.use_auto_smooth = True
            me.auto_smooth_angle = math.radians(60)
        w = o.modifiers.new('wn', 'WEIGHTED_NORMAL')
        w.mode = 'FACE_AREA'
        w.weight = 50
        w.keep_sharp = True
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=w.name)
    return o


def kontur_yap(k, kalin):
    """ortak.kontur ile aynı: normale göre şişir, yüzleri ters çevir (ters kabuk)."""
    dm = k.modifiers.new('kabuk', 'DISPLACE')
    dm.strength = kalin
    dm.mid_level = 0.0
    dm.direction = 'NORMAL'
    bpy.context.view_layer.objects.active = k
    bpy.ops.object.modifier_apply(modifier=dm.name)
    bm = bmesh.new()
    bm.from_mesh(k.data)
    bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.to_mesh(k.data)
    bm.free()
    k.data.materials[0].use_backface_culling = True


def bos(ad, yer):
    o = bpy.data.objects.new(ad, None)
    o.empty_display_type = 'PLAIN_AXES'
    o.location = yer
    bpy.context.collection.objects.link(o)
    return o


def ebeveyn(cocuklar, ebv):
    bpy.context.view_layer.update()
    for c in cocuklar:
        m = c.matrix_world.copy()
        c.parent = ebv
        c.matrix_parent_inverse = ebv.matrix_world.inverted()
        c.matrix_world = m


# ------------------------------------------------------------------ süper elips gövde (loft)
class Kutle:
    """Süper elips halka dizisi: tablo = [(z, cx, rx, ry, n)]. Aynı işlevle yüzey noktaları da verir (levhalar ve parçalar oturur)."""

    def __init__(self, tablo):
        self.t = tablo
        self.cx = [(r[0], r[1]) for r in tablo]
        self.rx = [(r[0], r[2]) for r in tablo]
        self.ry = [(r[0], r[3]) for r in tablo]
        self.n = [(r[0], r[4]) for r in tablo]

    def ozel(self, z):
        return egri(self.cx, z), egri(self.rx, z), egri(self.ry, z), max(egri(self.n, z), 1.5)

    def nokta(self, th, z):
        c, rx, ry, n = self.ozel(z)
        ct, st = math.cos(th), math.sin(th)
        return Vector((c + rx * sgn(ct) * abs(ct) ** (2 / n), ry * sgn(st) * abs(st) ** (2 / n), z))

    def yan(self, x, z, sy):
        c, rx, ry, n = self.ozel(z)
        d = min(abs(x - c) / rx, 0.9999)
        return Vector((x, sy * ry * (1 - d ** n) ** (1 / n), z))

    def on(self, y, z, yon):
        c, rx, ry, n = self.ozel(z)
        d = min(abs(y) / ry, 0.9999)
        return Vector((c + yon * rx * (1 - d ** n) ** (1 / n), y, z))

    def yan_f(self, x0, z0, sy):
        return (lambda u, v: self.yan(x0 + u, z0 + v, sy)), Vector((0, sy, 0))

    def on_f(self, y0, z0, yon):
        return (lambda u, v: self.on(y0 + u, z0 + v, yon)), Vector((yon, 0, 0))

    def normal(self, f, ipucu, u=0.0, v=0.0):
        e = 0.05
        pu = f(u + e, v) - f(u - e, v)
        pv = f(u, v + e) - f(u, v - e)
        nn = pu.cross(pv).normalized()
        return nn if nn.dot(ipucu) >= 0 else -nn

    def bm(self, zler, K=44):
        bm = bmesh.new()
        hal = []
        for z in zler:
            hal.append([bm.verts.new(self.nokta(2 * math.pi * k / K, z)) for k in range(K)])
        for i in range(len(hal) - 1):
            for k in range(K):
                k2 = (k + 1) % K
                bm.faces.new([hal[i][k], hal[i][k2], hal[i + 1][k2], hal[i + 1][k]])
        for ucs, z in ((hal[0], zler[0]), (hal[-1], zler[-1])):
            c = bm.verts.new((self.ozel(z)[0], 0, z))
            for k in range(K):
                bm.faces.new([ucs[k], ucs[(k + 1) % K], c] if z == zler[-1] else [ucs[(k + 1) % K], ucs[k], c])
        duzelt(bm)
        return bm

    def zler(self, ek=1):
        z = [r[0] for r in self.t]
        sonuc = []
        for i in range(len(z) - 1):
            for k in range(ek + 1):
                sonuc.append(z[i] + (z[i + 1] - z[i]) * k / (ek + 1))
        sonuc.append(z[-1])
        return sonuc


HULL = Kutle([
    (14.4, -1.0, 24.6, 17.0, 5.0),
    (15.6, -1.0, 25.6, 19.4, 5.0),
    (18.0, -1.1, 26.5, 20.4, 5.0),
    (23.0, -1.4, 26.2, 20.6, 5.0),
    (26.6, -1.8, 25.0, 20.2, 4.5),
    (28.6, -2.1, 23.4, 18.8, 4.0),
    (29.6, -2.3, 21.6, 16.8, 3.4),
])
TARET = Kutle([
    (29.0, -1.5, 13.0, 14.0, 3.0),
    (30.2, -1.5, 15.6, 16.8, 3.6),
    (32.0, -1.5, 16.7, 18.0, 4.6),
    (37.0, -1.5, 17.0, 18.4, 4.6),
    (40.0, -1.5, 16.2, 17.6, 3.6),
    (42.3, -1.5, 14.2, 15.2, 3.0),
    (44.0, -1.5, 12.2, 12.8, 2.5),
    (44.8, -1.5, 10.8, 11.0, 2.1),
])
TCX = -1.5          # taret ortası
TTOP = 44.8         # taret tavanı


# ------------------------------------------------------------------ palet
def tirnak_noktalari(faz):
    """Stadyum çevresinde TIRNAK_SAY eşit aralıklı nokta; faz 0..1 (aralığın kesri). (x, z, teğet açısı, bölge)"""
    L, R = PALET_UZUN, PALET_R
    adim = PALET_CEVRE / TIRNAK_SAY
    sonuc = []
    for k in range(TIRNAK_SAY):
        s = (k + faz) * adim
        if s < L:
            x, z, a, b = -L / 2 + s, PALET_MERKEZ_Z + R, 0.0, 'ust'
        elif s < L + math.pi * R:
            t = (s - L) / R
            x, z, a, b = L / 2 + R * math.sin(t), PALET_MERKEZ_Z + R * math.cos(t), -t, 'yay'
        elif s < 2 * L + math.pi * R:
            x, z, a, b = L / 2 - (s - L - math.pi * R), PALET_MERKEZ_Z - R, math.pi, 'alt'
        else:
            t = (s - 2 * L - math.pi * R) / R
            x, z, a, b = -L / 2 - R * math.sin(t), PALET_MERKEZ_Z - R * math.cos(t), math.pi - t, 'yay'
        sonuc.append((x, z, a, b))
    return sonuc


def palet_evresi(K, faz, m, ad):
    """Sol paletin bir evresi (tek ağ, köken 0): kalın yuvarlak tırnak blokları. Çamurluğun altında kalan üst düzde sade blok."""
    g = ad
    for (x, z, a, b) in tirnak_noktalari(faz):
        ust = b == 'ust' and abs(x) < 15
        K.kutu(g, (5.5, PALET_Y1 - PALET_Y0, 3.2), (x, RAY_Y, z), m, 0.8 if not ust else 0.0, don=(0, -a, 0), seg=1)


# ------------------------------------------------------------------ tekerlek ağları (köken = tekerlek merkezi, dış yüz +Y)
def tekerlek_yol(K, mz):
    g = 'teker_yol'
    # çelik jant halkası (açık gri), içte çökük koyu disk, ortada gümüş göbek
    K.donel(g, yuv_profil(3.7, YOL_R, -1.7, 1.5, 0.85, 1), mz['jant'], M((0, 0, 0), Z2Y), 18, True)
    K.donel(g, yuv_profil(0, 4.4, -1.0, 0.9, 0.4, 1), mz['jant_ic'], M((0, 0, 0), Z2Y), 18)
    K.donel(g, yuv_profil(0, 2.8, 0.5, 2.3, 0.9, 1), mz['metal'], M((0, 0, 0), Z2Y), 12)


def tekerlek_disli(K, mz):
    """Ön çekici dişli çark (paletin içinde saklı): koyu disk."""
    K.donel('teker_disli', yuv_profil(0, 5.5, -1.6, 1.6, 0.8), mz['gri_koyu'], M((0, 0, 0), Z2Y), 16)


def tekerlek_avara(K, mz):
    K.donel('teker_avara', yuv_profil(0, 5.5, -1.6, 1.6, 0.8), mz['gri_koyu'], M((0, 0, 0), Z2Y), 16)


# ------------------------------------------------------------------ gövde
def govde(K, mz):
    g = 'govde'
    mavi, lac, tur, koyu, metal = mz['mavi'], mz['lacivert'], mz['turuncu'], mz['koyu'], mz['metal']

    # ana gövde: süper elips halka dizisi
    K.ekle(g, mavi, HULL.bm(HULL.zler(1), 36), None, 0.95, HULL.bm(HULL.zler(0), 24))
    # alt gövde (paletler arası, lacivert) ve ön/arka alt levhalar
    K.kutu(g, (53.0, 24.0, 11.5), (0, 0, 10.5), lac, 2.6, kontur=0.6, seg=4)

    # ---- ön: lacivert ızgara (3 yuva), farlar, güverte levhası
    K.kutu(g, (3.8, 17.6, 13.8), (26.0, 0, 13.6), lac, 1.7, seg=4, kontur=0.5)
    pl = lambda u, v: Vector((27.9, u, 14.6 + v))
    for yy in (-4.3, 0.0, 4.3):
        K.plaka(g, lambda u, v, yy=yy: pl(yy + u, v), Vector((1, 0, 0)), 0.8, 3.0, 0.8, 0.45, koyu, ofset=-0.1,
                profil=([0.0, 0.2, 0.45], [-0.2, 0.25, 0.3]))
    for sy in (1, -1):
        f, hint = HULL.on_f(sy * 10.8, 23.0, 1)
        p, n = f(0, 0), HULL.normal(f, hint)
        K.donel(g, yuv_profil(2.5, 3.5, -0.3, 0.7, 0.5, 1), mz['turkuaz'], M(p - n * 0.2, yon_don(n)), 16, True)
        K.donel(g, [(0, 1.0), (1.2, 0.95), (2.0, 0.7), (2.45, 0.2), (2.45, -0.3), (0, -0.3)], mz['sari'], M(p - n * 0.1, yon_don(n)), 16)
    # güverte levhası (taretin önünde, namlunun altında): u = y, v = x
    K.plaka(g, lambda u, v: Vector((14.8 + v, u, 29.62)), Vector((0, 0, 1)), 7.4, 3.9, 1.8, 1.0, lac,
            profil=([0.0, 0.4, 0.9], [-0.3, 0.6, 1.0]))

    # ---- yan levhalar: lacivert, iki perçinli
    for sy in (1, -1):
        f, hint = HULL.yan_f(6.0, 24.7, sy)
        K.plaka(g, f, hint, 6.2, 3.1, 1.7, 0.9, lac)
        for dx in (-3.7, 3.7):
            p = f(dx, 0.0)
            n = HULL.normal(f, hint, dx, 0.0)
            K.civata(g, p + n * 0.9, n, metal, 0.75, 0.6)

    # ---- arka: lacivert plaka (iki perçin), kırmızı stop lambaları, çekme kancası
    f, hint = HULL.on_f(0.0, 17.8, -1)
    K.plaka(g, f, hint, 10.4, 5.6, 3.0, 1.0, lac)
    for dy in (-6.8, 6.8):
        p = f(dy, 2.6)
        n = HULL.normal(f, hint, dy, 2.6)
        K.civata(g, p + n * 1.0, n, metal, 0.8, 0.65)
    for sy in (1, -1):
        f2, h2 = HULL.on_f(sy * 13.7, 23.5, -1)
        K.plaka(g, f2, h2, 3.2, 4.0, 1.5, 0.9, mavi, kontur=0.3)
        K.plaka(g, f2, h2, 2.2, 3.0, 1.1, 0.8, mz['stop'], ofset=0.9)
    ax = -27.0
    K.kutu(g, (1.5, 2.2, 1.6), (ax - 0.3, 0, 14.6), mz['gri'], 0.4)
    # kanca: 240° yay (YZ düzleminde sarkan U), turuncu
    kanca = bmesh.new()
    Rk, rk, a0, a1 = 2.5, 0.62, math.radians(-30), math.radians(210)
    ns, nv = 14, 8
    hal = []
    for i in range(ns + 1):
        a = a0 + (a1 - a0) * i / ns
        mer = Vector((0, math.cos(a) * Rk, -math.sin(a) * Rk))
        rad = Vector((0, math.cos(a), -math.sin(a)))
        hal.append([kanca.verts.new(mer + Vector((1, 0, 0)) * (rk * math.cos(2 * math.pi * j / nv)) + rad * (rk * math.sin(2 * math.pi * j / nv)))
                    for j in range(nv)])
    for i in range(ns):
        for j in range(nv):
            j2 = (j + 1) % nv
            kanca.faces.new([hal[i][j], hal[i][j2], hal[i + 1][j2], hal[i + 1][j]])
    kanca.faces.new(list(reversed(hal[0])))
    kanca.faces.new(hal[-1])
    duzelt(kanca)
    K.ekle(g, tur, kanca, M((ax - 0.9, 0, 12.4)))

    # ---- egzoz borusu (arka sağ güverte): gri boru, turuncu ağız
    yon = Vector((-0.5, 0.0, 0.86)).normalized()
    K.donel(g, yuv_profil(0, 1.35, 0, 3.4, 0.4), mz['gri_koyu'], M((-19.8, 14.5, 29.1), yon_don(yon)), 14, False, 0.3)
    K.donel(g, yuv_profil(1.0, 1.7, 3.2, 3.9, 0.3), mz['turuncu'], M((-19.8, 14.5, 29.1), yon_don(yon)), 14, True)
    K.donel(g, [(0, 3.7), (1.0, 3.7), (1.0, 3.2), (0, 3.2)], koyu, M((-19.8, 14.5, 29.1), yon_don(yon)), 12)


def camurluklar(K, mz):
    """Paletlerin üstünde kalın turuncu kuşak: yan profil çekilmiş; uçlarda tüm palet genişliğini kaplayan köşe parçaları."""
    g = 'govde'
    tur = mz['turuncu']
    yan = [(-18.0, 17.4), (18.0, 17.4), (17.4, 22.9), (16.2, 23.2), (13.0, 21.6), (-13.0, 21.6), (-16.2, 23.2), (-17.4, 22.9)]   # orta kuşak (köşe parçalarının içine biraz girer)
    on_kose = [(16.0, 17.4), (24.0, 16.4), (29.2, 14.6), (30.0, 16.4), (29.0, 19.8), (25.8, 22.8), (21.0, 24.4), (16.2, 23.4), (14.5, 21.8)]
    arka_kose = [(-14.5, 21.8), (-16.5, 23.4), (-21.0, 24.4), (-25.2, 23.0), (-28.4, 20.2), (-29.8, 16.8), (-29.4, 15.0), (-24.0, 16.4), (-16.0, 17.4)]
    for sy in (1, -1):
        y0, y1 = sorted((sy * 19.5, sy * 24.6))
        K.prizma(g, yan, 'y', y0, y1, tur, pah=1.25, seg=2, kontur=0.7)
        c0, c1 = sorted((sy * PALET_Y0, sy * 25.0))
        K.prizma(g, on_kose, 'y', c0, c1, tur, pah=1.25, seg=2, kontur=0.7)
        K.prizma(g, arka_kose, 'y', c0, c1, tur, pah=1.25, seg=2, kontur=0.7)


def alet_kutulari(K, mz):
    """Turuncu alet kutusu (iki yanda): gövde, kapak, gümüş tutamak ve mandal."""
    g = 'govde'
    tur, metal = mz['turuncu'], mz['metal']
    for sy in (1, -1):
        yc = sy * 22.1
        K.kutu(g, (13.2, 5.0, 5.4), (-8.9, yc, 24.0), tur, 0.9, seg=2)
        K.kutu(g, (13.7, 5.3, 1.9), (-8.9, yc, 26.2), tur, 0.7, seg=2)
        K.kutu(g, (5.6, 0.7, 0.7), (-8.9, yc, 28.4), metal, 0.0)
        for dx in (-2.8, 2.8):
            K.kutu(g, (0.7, 0.7, 1.6), (-8.9 + dx, yc, 27.5), metal, 0.0)
        K.kutu(g, (2.0, 0.5, 2.4), (-8.9, sy * 24.75, 25.4), metal, 0.2, seg=1)
        K.kutu(g, (13.2, 0.35, 0.3), (-8.9, sy * 24.55, 25.2), mz['turuncu_koyu'], 0.0)


def yuruyen_static(K, mz):
    """Paletin içini dolduran koyu bant (stadyum biçimli): tekerlek ve tırnak arasında koyu derinlik."""
    g = 'govde'
    prof = []
    R = 6.9
    L = PALET_UZUN / 2
    for k in range(9):
        a = math.pi / 2 - math.pi * k / 8
        prof.append((L + R * math.cos(a), PALET_MERKEZ_Z + R * math.sin(a)))
    for k in range(9):
        a = -math.pi / 2 - math.pi * k / 8
        prof.append((-L + R * math.cos(a), PALET_MERKEZ_Z + R * math.sin(a)))
    for sy in (1, -1):
        y0, y1 = sorted((sy * 11.0, sy * 19.6))
        K.prizma(g, prof, 'y', y0, y1, mz['koyu'])


# ------------------------------------------------------------------ taret
def taret(K, mz):
    g = 'taret'
    mavi, lac, tur, gri, metal, koyu = mz['mavi'], mz['lacivert'], mz['turuncu'], mz['namlu'], mz['metal'], mz['koyu']
    K.ekle(g, mavi, TARET.bm(TARET.zler(1), 34), None, 0.95, TARET.bm(TARET.zler(0), 24))

    # lacivert yan levhalar (4 perçinli, ön köşeyi saran) ve arka havalandırma levhası (3 yuvalı)
    for sy in (1, -1):
        f, hint = TARET.yan_f(-2.8, 36.2, sy)
        K.plaka(g, f, hint, 9.6, 5.3, 3.2, 1.0, lac)
        for dx, dz in ((-6.8, 2.6), (-6.8, -2.6), (6.8, 2.6), (6.8, -2.6)):
            p = f(dx, dz)
            n = TARET.normal(f, hint, dx, dz)
            K.civata(g, p + n * 1.0, n, metal, 0.85, 0.7)
    f, hint = TARET.on_f(0.0, 36.0, -1)
    K.plaka(g, f, hint, 10.0, 5.4, 3.4, 1.8, lac,
            profil=([0.0, 0.35, 0.85, 1.5], [-0.5, 0.8, 1.55, 1.8]))
    for dz in (2.8, 0.0, -2.8):
        K.plaka(g, lambda u, v, dz=dz: f(u, v + dz), hint, 3.6, 0.55, 0.5, 0.25, koyu, ofset=1.75,
                profil=([0.0, 0.2], [-0.3, 0.2]))
    for dy, dz in ((-6.9, 2.8), (6.9, 2.8), (-6.9, -2.8), (6.9, -2.8)):
        p = f(dy, dz)
        n = TARET.normal(f, hint, dy, dz)
        K.civata(g, p + n * 1.8, n, metal, 0.85, 0.7)

    # namlu kökü: lacivert kalkan (mantlet), kalın koyu gri namlu, şişman turuncu ağız halkası
    K.silindir_x(g, 11.5, 19.0, 8.8, lac, (0, NAMLU_Z), 2.4, 0.65)
    K.silindir_x(g, 17.5, 32.6, 5.3, gri, (0, NAMLU_Z), 0.5, 0.7)
    K.halka_x(g, 31.4, NAMLU_X, 4.35, 7.2, tur, (0, NAMLU_Z), 1.35, 0.7)
    K.silindir_x(g, 32.0, 36.6, 4.4, koyu, (0, NAMLU_Z), 0.0)

    # tepe: turuncu halka, camgöbeği kubbe, direksiyon
    zr = TTOP - 0.7
    K.donel(g, yuv_profil(9.0, 12.7, zr, zr + 3.4, 1.4), tur, M((TCX, 0, 0)), 28, True, 0.5)
    zd = TTOP + 2.0
    prof = [(0.0, zd + 5.0)] + [(9.5 * math.sin(t), zd + 5.0 * math.cos(t)) for t in (math.radians(a) for a in range(12, 91, 13))] + [(9.5, zd - 1.2), (0, zd - 1.2)]
    K.donel(g, prof, mz['cam'], M((TCX, 0, 0)), 26)
    zv = TTOP + 10.0
    K.donel(g, yuv_profil(0, 1.5, TTOP + 5.5, zv - 0.6, 0.4), mz['volan'], M((TCX, 0, 0)), 12)
    K.donel(g, [(5.35 + 0.95 * math.cos(2 * math.pi * j / 8), zv + 0.95 * math.sin(2 * math.pi * j / 8)) for j in range(8)],
            mz['volan'], M((TCX, 0, 0)), 32, True)
    K.donel(g, yuv_profil(0, 1.9, zv - 0.8, zv + 1.0, 0.6), mz['volan'], M((TCX, 0, 0)), 14)
    for ang in (90, 210, 330):
        K.kutu(g, (5.0, 0.95, 0.95), (TCX + 3.1 * math.cos(math.radians(ang)), 3.1 * math.sin(math.radians(ang)), zv), mz['volan'], 0.0,
               don=(0, 0, math.radians(ang)))

    # anten: koyu taban bloğu, ince çubuk, turuncu top (arka solda)
    ax, ay = -14.2, 10.4
    K.kutu(g, (3.4, 3.4, 3.8), (ax, ay, 42.8), mz['volan'], 0.8, seg=1)
    K.donel(g, yuv_profil(0, 0.85, 0, 12.0, 0.3, 2), mz['volan'], M((ax, ay, 43.5)), 10)
    K.donel(g, [(0.0, 2.2)] + [(2.15 * math.sin(math.radians(a)), 2.15 * math.cos(math.radians(a))) for a in range(20, 171, 25)] + [(0.0, -2.15)],
            tur, M((ax, ay, 56.2)), 16)


# ------------------------------------------------------------------ kurulum
def malzemeler():
    return {
        'mavi': O.malzeme('mavi', '#2aa9f0', 0.42),
        'lacivert': O.malzeme('lacivert', '#2c5aa8', 0.45),
        'turuncu': O.malzeme('turuncu', '#fb8f1c', 0.4),
        'turuncu_koyu': O.malzeme('turuncu_koyu', '#c2570a', 0.5),
        'palet': O.malzeme('palet', '#4a444f', 0.8),
        'gri_koyu': O.malzeme('gri_koyu', '#3d3a46', 0.6),
        'namlu': O.malzeme('namlu', '#5a5666', 0.45),
        'volan': O.malzeme('volan', '#4f4b58', 0.5),
        'jant': O.malzeme('jant', '#aaa7b2', 0.4, 0.3),
        'jant_ic': O.malzeme('jant_ic', '#8f8b99', 0.5, 0.3),
        'gri': O.malzeme('gri', '#8a8794', 0.4, 0.3),
        'metal': O.malzeme('metal', '#c9c9d2', 0.35, 0.5),
        'koyu': O.malzeme('koyu', '#15121b', 0.7),
        'sari': O.malzeme('sari', '#fde047', 0.2, 0.0, isik='#fde047', isik_guc=2.0),
        'stop': O.malzeme('stop', '#ef4a3a', 0.3, 0.0, isik='#ef4444', isik_guc=1.2),
        'cam': O.malzeme('cam', '#2fd0e0', 0.15, 0.0, isik='#22d3ee', isik_guc=0.5),
        'turkuaz': O.malzeme('turkuaz', '#1f9d8f', 0.4),
    }


def tekerlek_agi(K, ad, grup):
    parcalar = K.nesneler(grup, ad + '_')
    o = O.uygula_ve_birlestir(parcalar, ad) if len(parcalar) > 1 else parcalar[0]
    o.name = ad
    return o


def kur():
    O.sifirla()
    mz = malzemeler()
    K = Kova()
    kok = bos('tank', (0, 0, 0))

    govde(K, mz)
    camurluklar(K, mz)
    alet_kutulari(K, mz)
    yuruyen_static(K, mz)
    taret(K, mz)
    tekerlek_yol(K, mz)
    tekerlek_disli(K, mz)
    tekerlek_avara(K, mz)
    for f in range(3):
        palet_evresi(K, f / 3.0, mz['palet'], f'palet_f{f}')

    govde_parca = K.nesneler('govde', 'govde_')
    govde_kontur = K.konturlar('govde', 'kontur_govde')
    taret_parca = K.nesneler('taret', 'taret_')
    taret_kontur = K.konturlar('taret', 'kontur_taret')
    agi = {'yol': tekerlek_agi(K, 'ag_yol', 'teker_yol'), 'disli': tekerlek_agi(K, 'ag_disli', 'teker_disli'),
           'avara': tekerlek_agi(K, 'ag_avara', 'teker_avara')}

    # tekerlekler: aynı ağı paylaşan bağlı kopyalar (GLB'de ağ bir kez yazılır); sağ taraf Y aynası
    tekerlekler = []
    yerler = [('avara', -PALET_UZUN / 2, PALET_MERKEZ_Z)] + [('yol', x, YOL_Z) for x in YOL_X] + [('disli', PALET_UZUN / 2, PALET_MERKEZ_Z)]
    for yon, ek in ((1, 's'), (-1, 'd')):
        for i, (tur, x, z) in enumerate(yerler):
            o = bpy.data.objects.new(f'tekerlek_{ek}{i}', agi[tur].data)
            bpy.context.collection.objects.link(o)
            o.location = (x, yon * YOL_Y, z)
            o.scale = (1, yon, 1)
            tekerlekler.append(o)
    for a in agi.values():
        bpy.data.objects.remove(a, do_unlink=True)

    # palet evreleri: sol ağ; sağ evre aynı ağın aynası
    paletler = []
    for f in range(3):
        sol = tekerlek_agi(K, f'palet_s_f{f}', f'palet_f{f}')
        sag = bpy.data.objects.new(f'palet_d_f{f}', sol.data)
        bpy.context.collection.objects.link(sag)
        sag.scale = (1, -1, 1)
        paletler += [sol, sag]

    taret_bos = bos('taret', PIVOT)
    egzoz = bos('egzoz', EGZOZ)
    namlu_ucu = bos('namlu_ucu', (PIVOT[0] + NAMLU_X, PIVOT[1], NAMLU_Z))
    ebeveyn(govde_parca + govde_kontur + [egzoz] + tekerlekler + paletler, kok)
    ebeveyn(taret_parca + taret_kontur + [namlu_ucu], taret_bos)
    ebeveyn([taret_bos], kok)
    return kok


def ucgen_say():
    """(çizilen toplam, dosyadaki benzersiz ağlar)"""
    dg = bpy.context.evaluated_depsgraph_get()
    top, essiz, gorulen = 0, 0, set()
    for o in bpy.data.objects:
        if o.type != 'MESH':
            continue
        e = o.evaluated_get(dg)
        m = e.to_mesh()
        m.calc_loop_triangles()
        n = len(m.loop_triangles)
        e.to_mesh_clear()
        top += n
        if o.data.name not in gorulen:
            gorulen.add(o.data.name)
            essiz += n
    return top, essiz


def disa_aktar():
    os.makedirs(O.MODEL_KLASOR, exist_ok=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(
        filepath=CIKTI, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
        export_materials='EXPORT', export_image_format='NONE', export_cameras=False, export_texcoords=False, export_lights=False,
        export_draco_mesh_compression_enable=False,
    )
    top, essiz = ucgen_say()
    print(f'GLB tank: {os.path.getsize(CIKTI)} bayt, {top} üçgen çizilir ({essiz} benzersiz)')


kur()
disa_aktar()
