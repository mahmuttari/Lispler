"""Hayalet Avcıları ARC1/ARC2: tank (araç) 3D modeli. Neşeli oyuncak tank: gökyüzü mavisi gövde, turuncu süsler, koyu kontur;
ARC2'de ayrıntı düzeyi artırıldı (pahlı zırh levhaları, kaynak dikişleri, cıvata sıraları, motor ızgaraları, yan etekler,
çamurluk yükü, komutan kubbesi, makineli tüfek, sis atıcılar, taret sepeti, namlu freni, dişli çark ve avara...).
Kaynak betik; çıktı www/model/arac-tank.glb (<= 600 KB, <= ~25.000 üçgen).

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/arac_tank.py
Koordinat (Blender): tank önü +X, sol +Y, yukarı +Z; boy yaklaşık 64, en 50. glTF'ye Y-yukarı yazılır (önü +X kalır).
Düğümler (oyun arac-3d.js bunları ada göre bulur):
  tank            kök
    govde_*       gövde parçaları (malzemeye göre birleşik) + kontur_*
    taret         DÖNER: pivot (0, 0, 20); içinde taret_* parçaları, kontur ve 'namlu_ucu' (boş nesne)
    egzoz         boş nesne (egzoz borusunun ağzı; duman buradan çıkar)
    tekerlek_s<i>, tekerlek_d<i>  DÖNER (glTF Z ekseni etrafında): sol/sağ 8'er tekerlek
                  (0 = arka avara, 1..6 = yol tekerlekleri, 7 = ön çekici dişli çark). Sağ taraf sol ağın aynası (ölçek -1).
    palet_s_f0..f2, palet_d_f0..f2  palet tırnak halkasının 3 evresi (yalnız biri görünür: kod sırayla açar, kayma yanılsaması).
                  Tırnak aralığı PALET_CEVRE / TIRNAK_SAY; arac-3d.js evre adımını buna göre ölçekler (PALET_KAT).
Kontur: ters kabuk ('kontur' malzemesi); kalın kontur ana siluet, ince kontur küçük kutularda.
Doku resmi yok: bütün renkler malzemeyle (hafif kir/aşınma tonları ayrı malzemeler).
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
RAY_Y = 19.5            # palet ekseni (sol +, sağ -)
TIRNAK_SAY = 30
PALET_UZUN = 48.0       # düz kısım uzunluğu
PALET_R = 6.0           # yarım daire yarıçapı (tırnak orta hattı)
PALET_MERKEZ_Z = 6.0
PALET_CEVRE = 2 * PALET_UZUN + 2 * math.pi * PALET_R
YOL_X = (-17.5, -10.5, -3.5, 3.5, 10.5, 17.5)   # yol tekerlekleri
YOL_Z, YOL_R = 4.35, 3.65
TEKER_Y = 1.6           # tekerlekler palet ortasından dışa kayık
GLASI_X0, GLASI_X1, GLASI_Z0, GLASI_Z1 = 11.0, 30.2, 20.0, 13.6   # ön eğik zırh (glasi) üst ve alt kenarı
GLASI_A = math.atan2(GLASI_Z0 - GLASI_Z1, GLASI_X1 - GLASI_X0)
EGZOZ = (-27.2, 9.5, 21.8)


# ------------------------------------------------------------------ küçük bmesh kitaplığı
def M(yer=(0, 0, 0), don=(0, 0, 0), olcek=(1, 1, 1)):
    q = don if isinstance(don, Quaternion) else Euler(don, 'XYZ').to_quaternion()
    return Matrix.LocRotScale(Vector(yer), q, Vector(olcek))


def yon_don(d):
    """+Z eksenini d yönüne çeviren dönüş."""
    return Vector((0, 0, 1)).rotation_difference(Vector(d).normalized())


def ekle_bm(hedef, kaynak, mat=None):
    """kaynak bmesh'i (isteğe bağlı matrisle) hedefe kopyalar."""
    harita = {}
    for v in kaynak.verts:
        harita[v] = hedef.verts.new(mat @ v.co if mat else v.co)
    for f in kaynak.faces:
        try:
            hedef.faces.new([harita[v] for v in f.verts])
        except ValueError:
            pass
    kaynak.free()


class Kova:
    """Parçaları (grup, malzeme, pah) anahtarıyla tek bmesh'te biriktirir; konturlu parçalar ayrıca kontur kovasına."""

    def __init__(self):
        self.bm = {}
        self.kontur = {}

    def _al(self, grup, m, pah):
        k = (grup, m.name, round(pah, 3))
        if k not in self.bm:
            self.bm[k] = (bmesh.new(), m, pah)
        return self.bm[k][0]

    def _kal(self, grup, kalin):
        k = (grup, kalin)
        if k not in self.kontur:
            self.kontur[k] = bmesh.new()
        return self.kontur[k]

    def _yaz(self, grup, m, pah, kontur, uret):
        uret(self._al(grup, m, pah))
        if kontur:
            uret(self._kal(grup, kontur))

    def kutu(self, grup, boyut, yer, m, pah=0.4, don=(0, 0, 0), kontur=None):
        pah = min(pah, min(boyut) * 0.3)
        if pah < 0.12:      # küçük parçada pah görünmez; üçgen tasarrufu
            pah = 0.0
        mat = M(yer, don, boyut)
        self._yaz(grup, m, pah, kontur, lambda bm: bmesh.ops.create_cube(bm, size=1.0, matrix=mat))

    def silindir(self, grup, r, uzun, yer, m, eksen='z', kenar=12, r2=None, pah=0.0, don=None, kontur=None):
        if don is None:
            don = {'x': (0, math.pi / 2, 0), 'y': (-math.pi / 2, 0, 0), 'z': (0, 0, 0)}[eksen]
        mat = M(yer, don)
        r2 = r if r2 is None else r2
        if max(r, r2) < 0.7:
            kenar = min(kenar, 6)
        self._yaz(grup, m, pah, kontur, lambda bm: bmesh.ops.create_cone(
            bm, cap_ends=True, cap_tris=False, segments=kenar, radius1=r, radius2=r2, depth=uzun, matrix=mat))

    def kure(self, grup, r, yer, m, olcek=(1, 1, 1), u=10, v=6, kontur=None):
        mat = M(yer, (0, 0, 0), olcek)
        self._yaz(grup, m, 0.0, kontur, lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r, matrix=mat))

    def halka(self, grup, R, r, yer, m, don=(0, 0, 0), u=12, v=5, yay=2 * math.pi, kontur=None):
        """Simit (yay < 2π ise açık kanca)."""
        mat = M(yer, don)

        def uret(bm):
            t = bmesh.new()
            kapali = yay >= 2 * math.pi - 1e-6
            nu = u if kapali else u + 1
            hal = []
            for i in range(nu):
                a = yay * i / u
                c = []
                for j in range(v):
                    b = 2 * math.pi * j / v
                    rr = R + r * math.cos(b)
                    c.append(t.verts.new((rr * math.cos(a), rr * math.sin(a), r * math.sin(b))))
                hal.append(c)
            for i in range(u if kapali else u):
                a1, a2 = hal[i], hal[(i + 1) % nu]
                for j in range(v):
                    t.faces.new([a1[j], a2[j], a2[(j + 1) % v], a1[(j + 1) % v]])
            if not kapali:
                t.faces.new(list(reversed(hal[0])))
                t.faces.new(hal[-1])
            bmesh.ops.recalc_face_normals(t, faces=t.faces[:])
            ekle_bm(bm, t, mat)
        self._yaz(grup, m, 0.0, kontur, uret)

    def prizma(self, grup, profil, eksen, a0, a1, m, pah=0.0, mat=None, kontur=None):
        """2B profil (u, v) eksen boyunca a0..a1 çekilir. eksen 'y': (x=u, z=v); 'x': (y=u, z=v); 'z': (x=u, y=v)."""
        def P(u, v, a):
            return {'y': (u, a, v), 'x': (a, u, v), 'z': (u, v, a)}[eksen]

        def uret(bm):
            t = bmesh.new()
            v0 = [t.verts.new(P(u, v, a0)) for u, v in profil]
            v1 = [t.verts.new(P(u, v, a1)) for u, v in profil]
            n = len(profil)
            t.faces.new(v0)
            t.faces.new(list(reversed(v1)))
            for i in range(n):
                j = (i + 1) % n
                t.faces.new([v0[i], v0[j], v1[j], v1[i]])
            bmesh.ops.recalc_face_normals(t, faces=t.faces[:])
            ekle_bm(bm, t, mat)
        self._yaz(grup, m, pah, kontur, uret)

    def kabuk(self, grup, noktalar, m, pah=0.0, kontur=None):
        """Dışbükey zarf (düzlemsel yüzler birleştirilir): pahlı zırh kütleleri."""
        def uret(bm):
            t = bmesh.new()
            vs = [t.verts.new(p) for p in noktalar]
            r = bmesh.ops.convex_hull(t, input=vs)
            sil = [g for g in r['geom_interior'] + r['geom_unused'] if isinstance(g, bmesh.types.BMVert)]
            if sil:
                bmesh.ops.delete(t, geom=sil, context='VERTS')
            bmesh.ops.dissolve_limit(t, angle_limit=math.radians(1.5), verts=t.verts[:], edges=t.edges[:])
            bmesh.ops.recalc_face_normals(t, faces=t.faces[:])
            ekle_bm(bm, t)
        self._yaz(grup, m, pah, kontur, uret)

    def civatalar(self, grup, liste, m, r=0.36, h=0.2, kenar=6):
        """Cıvata başları: liste = [(konum, normal)]; alçak altıgen kubbe (6 üçgen, tabanı yüzeyin biraz içinde)."""
        bm = self._al(grup, m, 0.0)
        for yer, n in liste:
            n = Vector(n).normalized()
            mat = M(Vector(yer) - n * 0.08, yon_don(n))
            uc = bm.verts.new(mat @ Vector((0, 0, h + 0.08)))
            ce = [bm.verts.new(mat @ Vector((math.cos(a) * r, math.sin(a) * r, 0.0)))
                  for a in (2 * math.pi * i / kenar for i in range(kenar))]
            for i in range(kenar):
                bm.faces.new([ce[i], ce[(i + 1) % kenar], uc])

    def nesneler(self, grup, ad_onek):
        """Grubun malzeme ağlarını nesneye çevirir (pah değiştiricisi uygulanır), aynı malzemeleri birleştirir."""
        malz = {}
        for (g, mad, pah), (bm, m, _) in list(self.bm.items()):
            if g != grup:
                continue
            o = yeni_nesne(f'{ad_onek}{mad}', bm, m, pah)
            malz.setdefault(mad, []).append(o)
            del self.bm[(g, mad, pah)]
        sonuc = []
        for mad, liste in malz.items():
            o = O.uygula_ve_birlestir(liste, f'{ad_onek}{mad}') if len(liste) > 1 else liste[0]
            o.name = f'{ad_onek}{mad}'
            sonuc.append(o)
        return sonuc

    def konturlar(self, grup, ad):
        sonuc = []
        for (g, kalin), bm in list(self.kontur.items()):
            if g != grup:
                continue
            o = yeni_nesne('kontur_tmp', bm, O.malzeme('kontur', '#1b1030', 1.0), 0.0)
            kontur_yap(o, kalin)
            sonuc.append(o)
            del self.kontur[(g, kalin)]
        o = O.uygula_ve_birlestir(sonuc, ad) if len(sonuc) > 1 else sonuc[0]   # tek çizim çağrısı
        o.name = ad
        return [o]


def yeni_nesne(ad, bm, m, pah=0.0):
    me = bpy.data.meshes.new(ad)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(ad, me)
    bpy.context.collection.objects.link(o)
    me.materials.append(m)
    if pah > 0:
        b = o.modifiers.new('pah', 'BEVEL')
        b.width = pah
        b.segments = 1
        b.limit_method = 'ANGLE'
        b.angle_limit = math.radians(30)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=b.name)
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


def yumusat(o, aci=50):
    me = o.data
    me.name = o.name
    for p in me.polygons:
        p.use_smooth = True
    if hasattr(me, 'use_auto_smooth'):   # Blender 4.0: keskin kenarlar ayrı normalle (toon gölgede net pahlar)
        me.use_auto_smooth = True
        me.auto_smooth_angle = math.radians(aci)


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


def glasi(x, y, kalin, ust=0.0):
    """Glasi (ön eğik levha) üstüne oturan parçanın merkezi ve dönüşü: x eğim boyunca konum, kalin = parçanın yüksekliği."""
    z = GLASI_Z0 - (x - GLASI_X0) * math.tan(GLASI_A)
    n = Vector((math.sin(GLASI_A), 0, math.cos(GLASI_A)))
    p = Vector((x, y, z)) + n * (kalin / 2 + ust)
    return tuple(p), (0, GLASI_A, 0), n


# ------------------------------------------------------------------ palet tırnakları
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


# tırnak kesiti (u: palet boyunca, w: dışa): taban levha + ortada tutunma çıkıntısı (grouser)
TIRNAK_PROFIL = [(-1.65, -0.55), (1.65, -0.55), (1.65, 0.22), (0.55, 0.22), (0.38, 0.8), (-0.38, 0.8), (-0.55, 0.22), (-1.65, 0.22)]
TIRNAK_EN = 9.4


def palet_evresi(faz):
    """Sol paletin bir evresi (tek ağ, köken 0): yaylarda kılavuz çıkıntılı tam tırnak; çamurluk ve etek altında kalan
    üst düz kısımda sade levha (görünmüyor, üçgen tasarrufu)."""
    bm = bmesh.new()
    y0, y1 = RAY_Y - TIRNAK_EN / 2, RAY_Y + TIRNAK_EN / 2
    for (x, z, a, b) in tirnak_noktalari(faz):
        T = (math.cos(a), math.sin(a))
        N = (-math.sin(a), math.cos(a))

        def P(u, w, y):
            return (x + u * T[0] + w * N[0], y, z + u * T[1] + w * N[1])
        # tam kesit yalnız görünen yerde (yaylar ve üst düzün uçları); alt düzde tutunma çıkıntısı yere bakar, görünmez
        sade = b == 'alt' or (b == 'ust' and abs(x) < 21)
        prof = [(-1.65, -0.55), (1.65, -0.55), (1.65, 0.22), (-1.65, 0.22)] if sade else TIRNAK_PROFIL
        n = len(prof)
        v0 = [bm.verts.new(P(u, w, y0)) for u, w in prof]
        v1 = [bm.verts.new(P(u, w, y1)) for u, w in prof]
        bm.faces.new(list(reversed(v1)))       # dış uç (gövdeye bakan iç uç ve iç yüz hiç görünmez: yazılmaz)
        for i in range(1, n):
            bm.faces.new([v0[i], v1[i], v1[(i + 1) % n], v0[(i + 1) % n]])
        if b == 'yay':
            # kılavuz çıkıntısı (iç tarafta, tekerleklerin iç yanından geçer): üçgen kesitli kama
            yc0, yc1 = RAY_Y - 3.6, RAY_Y - 2.5
            k = [(-0.75, -0.5), (0.75, -0.5), (0.0, -1.9)]
            k0 = [bm.verts.new(P(u, w, yc0)) for u, w in k]
            k1 = [bm.verts.new(P(u, w, yc1)) for u, w in k]
            bm.faces.new(list(reversed(k0)))
            bm.faces.new(k1)
            for i in range(3):
                bm.faces.new([k0[i], k0[(i + 1) % 3], k1[(i + 1) % 3], k1[i]])
    return bm


# ------------------------------------------------------------------ tekerlek ağları (köken = tekerlek merkezi, dış yüz +Y)
def tekerlek_yol(K, mz):
    g = 'teker_yol'
    K.silindir(g, YOL_R, 4.4, (0, 0, 0), mz['lastik'], 'y', 16)
    K.silindir(g, YOL_R * 0.78, 4.9, (0, 0, 0), mz['gri'], 'y', 16, pah=0.18)
    K.silindir(g, YOL_R * 0.5, 0.5, (0, 2.6, 0), mz['lastik'], 'y', 12)            # çanak içi
    K.silindir(g, 1.25, 1.1, (0, 2.9, 0), mz['turuncu'], 'y', 8, r2=0.85)            # göbek
    for i in range(6):                                                              # cıvata halkası
        a = i * math.pi / 3
        K.silindir(g, 0.3, 0.6, (math.cos(a) * 1.75, 2.75, math.sin(a) * 1.75), mz['lastik'], 'y', 4)
    for i in range(5):                                                              # hafifletme delikleri
        a = i * 2 * math.pi / 5 + 0.3
        K.silindir(g, 0.42, 0.2, (math.cos(a) * 2.25, 2.48, math.sin(a) * 2.25), mz['lastik'], 'y', 6)


def tekerlek_disli(K, mz):
    """Ön çekici dişli çark: 12 dişli halka + göbek."""
    g = 'teker_disli'
    dis, r_ic, r_dis = 12, 4.55, 5.35
    pro = []
    for i in range(dis):
        a = 2 * math.pi * i / dis
        for da, r in ((-0.15, r_ic), (-0.07, r_dis), (0.07, r_dis), (0.15, r_ic)):
            pro.append((math.cos(a + da * 1.9) * r, math.sin(a + da * 1.9) * r))
    for yy in (0.6, 3.2):
        K.prizma(g, pro, 'z', yy - 0.75, yy + 0.75, mz['gri'], mat=Matrix.Rotation(-math.pi / 2, 4, 'X'))
    K.silindir(g, 3.9, 4.4, (0, 1.9, 0), mz['lastik'], 'y', 14)
    K.silindir(g, 1.6, 1.0, (0, 4.4, 0), mz['turuncu'], 'y', 10, r2=1.1)
    for i in range(8):
        a = i * math.pi / 4
        K.silindir(g, 0.3, 0.6, (math.cos(a) * 2.6, 4.15, math.sin(a) * 2.6), mz['lastik'], 'y', 4)


def tekerlek_avara(K, mz):
    """Arka avara: çelik jant + 5 kol + göbek."""
    g = 'teker_avara'
    K.silindir(g, 5.15, 4.2, (0, 0, 0), mz['gri'], 'y', 18, pah=0.2)
    K.silindir(g, 4.3, 4.5, (0, 0, 0), mz['lastik'], 'y', 18)
    for i in range(5):
        a = i * 2 * math.pi / 5
        K.kutu(g, (4.0, 0.9, 1.0), (math.cos(a) * 2.2, 2.0, math.sin(a) * 2.2), mz['gri'], 0.15, don=(0, -a, 0))
    K.silindir(g, 1.5, 1.4, (0, 2.6, 0), mz['turuncu'], 'y', 10, r2=1.0)
    for i in range(5):
        a = i * 2 * math.pi / 5 + math.pi / 5
        K.silindir(g, 0.28, 0.5, (math.cos(a) * 1.0, 3.35, math.sin(a) * 1.0), mz['lastik'], 'y', 4)


# ------------------------------------------------------------------ gövde
def govde(K, mz):
    g = 'govde'
    mavi, kmavi, tur, gri = mz['mavi'], mz['koyu_mavi'], mz['turuncu'], mz['gri']
    # Üst gövde: yan profili çekilmiş, uzun kenarları pahlı tek kütle (glasi eğimi, arka eğim)
    profil = [(-28.2, 12.6), (29.4, 12.6), (GLASI_X1, GLASI_Z1), (GLASI_X0, GLASI_Z0), (-26.8, 20.0), (-28.2, 18.4)]
    K.prizma(g, profil, 'y', -14.6, 14.6, mavi, pah=0.9, kontur=0.85)
    # Alt gövde (paletler arası, önde eğik alt levha)
    K.prizma(g, [(-27.6, 6.4), (-26.2, 5.2), (24.6, 5.2), (29.6, 12.8), (-27.6, 12.8)], 'y', -14.2, 14.2, kmavi, pah=0.6)
    K.prizma(g, [(24.6, 5.2), (29.6, 12.8), (29.0, 12.8), (24.2, 5.6)], 'y', -14.25, 14.25, mz['kir'], pah=0.0)   # alt levhada çamur
    # Kaynak dikişleri ve levha birleşim çizgileri (koyu ince şeritler)
    dikis = mz['koyu']
    K.kutu(g, (0.32, 26.4, 0.16), (GLASI_X0 - 0.15, 0, 20.0), dikis, 0)                       # üst-glasi birleşimi
    K.kutu(g, (0.3, 26.0, 0.16), (-9.6, 0, 20.02), dikis, 0)                                  # motor güvertesi sınırı
    p, d, n = glasi(21.0, 0, 0.16)
    K.kutu(g, (0.3, 25.0, 0.16), p, dikis, 0, don=d)                                          # glasi ortası
    for sy in (1, -1):
        K.kutu(g, (36.0, 0.28, 0.16), (-8.0, sy * 13.2, 20.02), dikis, 0)                     # üst kenar boyunca
        K.kutu(g, (0.26, 0.2, 5.0), (-28.3, sy * 13.6, 15.6), dikis, 0)                       # arka köşe
    # Cıvata sıraları: üst kenar, glasi üst kenarı, arka levha
    cv = []
    for sy in (1, -1):
        for i in range(13):
            cv.append(((-24.0 + i * 2.8, sy * 12.4, 20.0), (0, 0, 1)))
        for i in range(5):
            p, d, n = glasi(13.0 + i * 3.4, sy * 12.6, 0)
            cv.append((p, n))
        for i in range(4):
            cv.append(((-28.2, sy * (6.0 + i * 2.2), 12.9 if i % 2 else 18.0), (-1, 0, 0)))
    K.civatalar(g, cv, mz['gri_koyu'])

    # ---- Motor güvertesi: iki panjurlu ızgara, ortada bakım kapağı, yakıt kapakları
    for sy in (1, -1):
        yc = sy * 7.2
        K.kutu(g, (11.6, 8.4, 0.3), (-17.6, yc, 20.1), mz['koyu'], 0.08)
        K.kutu(g, (12.4, 9.2, 0.26), (-17.6, yc, 20.06), kmavi, 0.1, kontur=0.3)            # çerçeve
        for i in range(8):
            K.kutu(g, (0.55, 7.8, 0.32), (-22.8 + i * 1.45, yc, 20.42), gri, 0.0, don=(0, math.radians(28), 0))
        K.silindir(g, 0.9, 0.36, (-10.6, sy * 11.6, 20.12), tur, 'z', 10, pah=0.1)          # yakıt kapağı
        K.silindir(g, 0.35, 0.5, (-10.6, sy * 11.6, 20.2), mz['koyu'], 'z', 6)
    K.kutu(g, (8.6, 4.4, 0.36), (-17.6, 0, 20.12), kmavi, 0.12)                               # bakım kapağı
    for sx in (-20.6, -14.6):
        K.kutu(g, (0.42, 2.4, 0.42), (sx, 0, 20.6), mz['metal'], 0.0)                         # tutamak
    K.civatalar(g, [((x, y, 20.3), (0, 0, 1)) for x in (-21.5, -13.7) for y in (-1.7, 1.7)], mz['gri_koyu'], r=0.28)
    # sağ arka: ikinci bakım kapağı (yuvarlak köşeli)
    K.silindir(g, 2.2, 0.4, (-25.0, -9.0, 19.95), kmavi, 'z', 14, pah=0.1)
    K.kutu(g, (0.4, 2.2, 0.4), (-25.0, -9.0, 20.45), mz['metal'], 0.0)

    # ---- Egzoz: güverte saptırıcısı, baca, turuncu halka; arka susturucu kutusu
    ex, ey, _ = EGZOZ
    K.kutu(g, (3.4, 5.0, 1.2), (-25.4, ey, 20.3), gri, 0.25, kontur=0.3)
    for i in range(4):
        K.kutu(g, (2.8, 0.42, 0.2), (-25.4, ey - 1.6 + i * 1.07, 20.95), mz['koyu'], 0.0)
    K.silindir(g, 1.25, 3.4, (ex, ey, 19.8), gri, 'z', 10)
    K.silindir(g, 1.55, 0.7, (ex, ey, 21.1), tur, 'z', 10, pah=0.12)
    K.silindir(g, 0.85, 0.5, (ex, ey, 21.35), mz['koyu'], 'z', 8)
    K.kutu(g, (1.6, 6.4, 3.4), (-29.0, ey, 16.2), gri, 0.3, kontur=0.3)                        # susturucu
    for i in range(3):
        K.kutu(g, (0.2, 5.2, 0.35), (-29.85, ey, 15.2 + i * 1.0), mz['koyu'], 0.0)

    # ---- Arka levha: kapı, stop lambaları, çekme kancaları, pim
    K.kutu(g, (0.5, 8.4, 4.4), (-28.45, -1.5, 15.4), kmavi, 0.15)
    for z in (14.0, 16.8):
        K.silindir(g, 0.35, 1.2, (-28.7, -5.9, z), mz['metal'], 'z', 6)
    for sy in (1, -1):
        K.kutu(g, (0.6, 2.0, 1.1), (-28.55, sy * 12.4, 17.3), mz['stop'], 0.12)               # stop lambası
        K.kutu(g, (1.1, 2.6, 0.3), (-28.7, sy * 12.4, 18.05), mz['metal'], 0.0)                # siper
        K.kutu(g, (1.6, 0.8, 1.0), (-28.9, sy * 8.0, 12.2), gri, 0.15)                        # arka kanca gövdesi
        K.halka(g, 0.8, 0.28, (-29.9, sy * 8.0, 12.2), gri, don=(math.pi / 2, 0, 0), u=10, v=4)
    K.kutu(g, (1.4, 1.6, 1.2), (-28.9, 2.6, 13.0), mz['gri_koyu'], 0.15)                      # çekme pimi

    # ---- Ön: glasi üstünde sürücü kapağı ve periskoplar, yedek palet sırası, farlar; alt levhada çekme kancaları
    p, d, n = glasi(16.2, 5.0, 0.5)
    K.silindir(g, 2.5, 0.5, p, kmavi, don=d, kenar=14, pah=0.12, kontur=0.3)
    p, d, n = glasi(16.2, 5.0, 0.4, 0.5)
    K.kutu(g, (0.4, 2.6, 0.4), p, mz['metal'], 0.0, don=d)
    for dy in (-1.6, 0, 1.6):
        p, d, n = glasi(13.2, 5.0 + dy, 0.9)
        K.kutu(g, (1.1, 1.2, 0.9), p, mz['koyu'], 0.1, don=d)
        p, d, n = glasi(13.75, 5.0 + dy, 0.6, 0.12)
        K.kutu(g, (0.12, 0.9, 0.55), p, mz['metal'], 0.0, don=(0, GLASI_A - 0.7, 0))
    for i in range(5):                                                                        # yedek palet tırnakları
        yy = -7.2 + i * 3.6
        p, d, n = glasi(25.6, yy, 0.55)
        K.kutu(g, (3.0, 3.3, 0.55), p, gri, 0.12, don=d)
        p, d, n = glasi(25.6, yy, 0.35, 0.55)
        K.kutu(g, (0.8, 3.1, 0.35), p, mz['gri_koyu'], 0.0, don=d)
    p, d, n = glasi(25.6, 0, 0.35, 0.9)
    K.kutu(g, (0.5, 18.6, 0.35), p, mz['koyu'], 0.0, don=d)                                    # tutucu çubuk
    for sy in (1, -1):
        # far: muhafaza kutusu + mercek + ızgara
        p, d, n = glasi(27.4, sy * 11.6, 1.8)
        K.kutu(g, (2.0, 2.8, 1.8), p, gri, 0.25, don=d, kontur=0.3)
        lp = Vector(p) + Vector((1.1, 0, 0.1))
        K.silindir(g, 1.05, 0.5, tuple(lp), mz['sari'], 'x', 10)
        for dz in (-0.55, 0.0, 0.55):
            K.kutu(g, (0.25, 2.5, 0.16), tuple(lp + Vector((0.35, 0, dz))), mz['koyu'], 0.0)
        for dyy in (-0.6, 0.6):
            K.kutu(g, (0.25, 0.16, 1.9), tuple(lp + Vector((0.4, dyy, 0))), mz['koyu'], 0.0)
        K.kutu(g, (1.2, 0.8, 0.9), (29.5, sy * 9.0, 10.8), gri, 0.15)                           # ön kanca gövdesi
        K.halka(g, 0.85, 0.3, (30.3, sy * 9.0, 10.6), gri, don=(math.pi / 2, 0, 0), u=10, v=4, yay=math.pi * 1.4)
    K.kutu(g, (1.6, 15.0, 1.5), (29.9, 0, 13.4), tur, 0.35, don=(0, GLASI_A, 0), kontur=0.3)   # turuncu burun şeridi


def camurluklar(K, mz):
    g = 'govde'
    tur, kmavi, gri = mz['turuncu'], mz['koyu_mavi'], mz['gri']
    for sy in (1, -1):
        yc = sy * 19.8
        K.kutu(g, (57.0, 10.6, 0.8), (0, yc, 14.4), tur, 0.3, kontur=0.6)
        K.kutu(g, (4.0, 10.6, 0.8), (30.2, yc, 13.75), tur, 0.3, don=(0, math.radians(20), 0), kontur=0.6)
        K.kutu(g, (3.2, 10.6, 0.8), (-29.6, yc, 13.9), tur, 0.3, don=(0, math.radians(-18), 0), kontur=0.6)
        K.kutu(g, (0.35, 9.4, 2.6), (-31.0, yc, 12.2), mz['koyu'], 0.08)                    # arka çamur lastiği
        # yan etekler: 4 levha, alt kenarda çamur, cıvatalar
        for xc in (-18.0, -6.0, 6.0, 18.0):
            K.kutu(g, (11.5, 0.6, 2.5), (xc, sy * 24.85, 12.85), mz['mavi'], 0.18, kontur=0.4)
            K.kutu(g, (11.3, 0.66, 0.5), (xc, sy * 24.86, 11.85), mz['kir'], 0.0)
            K.civatalar(g, [((xc + dx, sy * 25.15, 13.4), (0, sy, 0)) for dx in (-4.6, 0, 4.6)], mz['gri_koyu'], r=0.28, h=0.25)
        # çamurluk destekleri (ön ve arka uçta, gövdeye üçgen bağlantı)
        for xc in (-26.5, 26.5):
            K.prizma(g, [(sy * 14.5, 12.6), (sy * 14.5, 14.0), (sy * 18.5, 14.0)], 'x', xc - 0.25, xc + 0.25, kmavi)
        # çamurluk kenarında cıvatalar
        K.civatalar(g, [((x, sy * 15.0, 14.8), (0, 0, 1)) for x in (-24.0, -12.0, 12.0, 24.0)], mz['gri_koyu'], r=0.26, h=0.22)


def camurluk_yuku(K, mz):
    """Çamurluk üstü: alet kutuları, bidonlar, çekme halatı, kazma-kürek, yedek tırnaklar."""
    g = 'govde'
    z0 = 14.8
    kmavi, gri, tur = mz['koyu_mavi'], mz['gri'], mz['turuncu']

    def alet_kutusu(xc, yc, boy, en, yuk):
        K.kutu(g, (boy, en, yuk), (xc, yc, z0 + yuk / 2), kmavi, 0.3, kontur=0.35)
        K.kutu(g, (boy + 0.2, en + 0.2, 0.3), (xc, yc, z0 + yuk - 0.1), kmavi, 0.1)          # kapak dudağı
        for dx in (-boy / 3, boy / 3):
            K.kutu(g, (0.7, 0.4, 0.8), (xc + dx, yc + math.copysign(en / 2 + 0.1, yc), z0 + yuk - 0.6), tur, 0.08)   # mandal (dış yüzde)
        K.kutu(g, (boy * 0.4, 0.4, 0.35), (xc, yc, z0 + yuk + 0.25), mz['metal'], 0.0)             # tutamak

    def bidon(xc, yc):
        K.kutu(g, (4.2, 3.0, 1.6), (xc, yc, z0 + 0.8), mz['bidon'], 0.3, kontur=0.3)
        K.kutu(g, (3.0, 0.3, 0.12), (xc, yc, z0 + 1.62), mz['bidon_koyu'], 0.0, don=(0, 0, 0.6))   # X kabartma
        K.kutu(g, (3.0, 0.3, 0.12), (xc, yc, z0 + 1.62), mz['bidon_koyu'], 0.0, don=(0, 0, -0.6))
        K.kutu(g, (0.9, 0.5, 0.6), (xc + 2.2, yc + 0.6, z0 + 1.0), mz['bidon_koyu'], 0.1)          # ağız
        K.kutu(g, (0.4, 1.8, 0.35), (xc - 1.3, yc, z0 + 1.75), mz['bidon_koyu'], 0.0)              # sap

    for sy in (1, -1):
        y = sy * 20.6
        # halat: gövde yanında, uçlarda göz, kelepçeler
        hy = sy * 15.6
        K.silindir(g, 0.42, 30.0, (-6.0, hy, z0 + 0.42), mz['koyu'], 'x', 6)
        for xx in (-21.0, 9.0):
            K.halka(g, 0.95, 0.32, (xx + (1.1 if xx > 0 else -1.1), hy, z0 + 0.42), mz['metal'], u=10, v=4)
        for xx in (-15.0, -6.0, 3.0):
            K.kutu(g, (0.6, 1.3, 1.0), (xx, hy, z0 + 0.45), mz['gri_koyu'], 0.08)
    # sol çamurluk (+Y): arka iki bidon (raflı), orta uzun alet kutusu, kazma-kürek, ön küçük kutu
    for xc in (-26.0, -21.4):
        bidon(xc, 21.2)
    K.kutu(g, (9.6, 0.3, 0.8), (-23.7, 23.0, z0 + 1.0), gri, 0.0)                                 # bidon rafı
    K.kutu(g, (9.6, 0.3, 0.8), (-23.7, 19.4, z0 + 1.0), gri, 0.0)
    alet_kutusu(-12.0, 21.2, 9.0, 4.4, 2.4)
    K.kutu(g, (8.5, 0.6, 0.6), (4.0, 22.6, z0 + 0.35), mz['ahsap'], 0.1)                          # kürek sapı
    K.kutu(g, (2.6, 2.1, 0.3), (9.4, 22.6, z0 + 0.25), gri, 0.15)                                 # kürek ağzı
    K.kutu(g, (8.0, 0.55, 0.55), (4.0, 19.6, z0 + 0.32), mz['ahsap'], 0.1)                        # kazma sapı
    K.kutu(g, (0.9, 4.0, 0.5), (-0.4, 19.6, z0 + 0.3), gri, 0.1)                                  # kazma başı
    for xx in (1.0, 7.0):
        K.kutu(g, (0.6, 4.4, 0.9), (xx, 21.1, z0 + 0.45), mz['gri_koyu'], 0.08)                   # kelepçe
    alet_kutusu(22.6, 20.8, 5.6, 4.6, 2.0)
    # sağ çamurluk (-Y): arka alet kutusu, çanta, yedek tırnaklar, levye, ön kutu
    alet_kutusu(-23.2, -21.0, 8.0, 4.6, 2.6)
    K.kutu(g, (5.0, 4.2, 2.2), (-14.2, -21.0, z0 + 1.1), mz['krem'], 0.8, kontur=0.3)              # branda çanta
    for xx in (-15.4, -13.0):
        K.kutu(g, (0.45, 4.4, 2.3), (xx, -21.0, z0 + 1.12), mz['koyu'], 0.15)                     # kayış
    for i in range(3):                                                                            # yedek tırnaklar
        xc = -5.0 + i * 3.6
        K.kutu(g, (3.0, 4.6, 0.6), (xc, -21.4, z0 + 0.3), gri, 0.15)
        K.kutu(g, (0.8, 4.2, 0.4), (xc, -21.4, z0 + 0.75), mz['gri_koyu'], 0.0)
    K.kutu(g, (9.0, 0.5, 0.5), (11.0, -23.2, z0 + 0.3), mz['gri_koyu'], 0.05)                     # levye
    K.kutu(g, (11.0, 0.45, 0.45), (8.0, -19.0, z0 + 0.3), mz['ahsap'], 0.05)                      # balyoz sapı
    K.kutu(g, (1.4, 1.4, 1.4), (13.8, -19.0, z0 + 0.7), gri, 0.2)                                 # balyoz başı
    alet_kutusu(22.4, -21.0, 6.0, 4.4, 2.2)


def yuruyen_static(K, mz):
    """Paletin içini dolduran koyu bant (kontur için) ve üst taşıyıcı makaralar."""
    g = 'govde'
    gri = mz['gri']
    for sy in (1, -1):
        K.kutu(g, (PALET_UZUN + 2 * PALET_R - 1.6, 8.4, 2 * PALET_R - 3.0), (0, sy * RAY_Y, PALET_MERKEZ_Z), mz['koyu'], 2.0, kontur=0.7)
        for x in (-12.0, 0.0, 12.0):
            K.silindir(g, 1.15, 2.6, (x, sy * (RAY_Y + 1.0), 10.2), gri, 'y', 8)
            K.silindir(g, 0.5, 2.9, (x, sy * (RAY_Y + 1.0), 10.2), mz['turuncu'], 'y', 6)
            K.kutu(g, (0.8, 4.0, 0.8), (x, sy * (RAY_Y - 1.5), 10.2), mz['gri_koyu'], 0.0)     # makara kolu


# ------------------------------------------------------------------ taret (dünya koordinatı; pivot (0, 0, 20))
TARET_ALT = [(13.2, 5.5), (8.5, 11.6), (-3.5, 12.6), (-10.8, 10.2), (-12.6, 5.2)]
TARET_UST = [(10.6, 4.2), (6.6, 9.4), (-3.6, 10.4), (-9.6, 8.4), (-11.0, 4.2)]
TARET_Z0, TARET_Z1 = 21.0, 28.2


def ayna(liste):
    return liste + [(x, -y) for x, y in reversed(liste)]


def taret(K, mz):
    g = 'taret'
    mavi, kmavi, tur, gri = mz['mavi'], mz['koyu_mavi'], mz['turuncu'], mz['gri']
    alt, ust = ayna(TARET_ALT), ayna(TARET_UST)
    K.silindir(g, 12.4, 1.8, (0, 0, 20.5), kmavi, 'z', 22, pah=0.3, kontur=0.6)               # taret yuvası
    K.kabuk(g, [(x, y, TARET_Z0) for x, y in alt] + [(x, y, TARET_Z1) for x, y in ust], mavi, pah=0.55, kontur=0.8)
    # turuncu bel kuşağı: alt kenarı izleyen ince bant
    s = 1.035
    K.kabuk(g, [(x * s, y * s, TARET_Z0 + 0.1) for x, y in alt] + [(x * s * 0.985, y * s * 0.985, TARET_Z0 + 1.15) for x, y in alt], tur, pah=0.15)
    # tavan dikişi ve cıvata halkası
    K.kutu(g, (0.3, 18.0, 0.14), (1.6, 0, TARET_Z1 + 0.02), mz['koyu'], 0)
    cv = []
    for (x0, y0), (x1, y1) in zip(ust, ust[1:] + ust[:1]):
        for t in (0.25, 0.75):
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            cv.append(((x * 0.9, y * 0.9, TARET_Z1), (0, 0, 1)))
    K.civatalar(g, cv, mz['gri_koyu'], r=0.3)
    # zırh plakalı mantlet: pahlı kalkan + yan yanak plakaları + cıvatalar
    K.prizma(g, [(10.4, 21.4), (14.8, 22.0), (15.8, 23.6), (15.0, 26.4), (10.4, 27.4)], 'y', -4.8, 4.8, gri, pah=0.3, kontur=0.6)
    for sy in (1, -1):
        K.prizma(g, [(10.0, 21.6), (13.6, 22.2), (14.2, 23.6), (13.6, 26.2), (10.0, 27.0)], 'y',
                 4.8 if sy > 0 else -6.4, 6.4 if sy > 0 else -4.8, mavi, pah=0.25)
    K.civatalar(g, [((15.55, y, z), (1, 0, 0.2)) for y in (-3.4, 3.4) for z in (22.9, 25.2)], mz['gri_koyu'], r=0.3)
    # namlu: kök bileziği, turuncu şerit, ısı kılıfı bantları, duman tahliye şişkinliği, namlu freni
    z = 23.6
    K.silindir(g, 2.25, 2.2, (16.4, 0, z), gri, 'x', 12, kontur=0.6)
    K.silindir(g, 2.4, 1.3, (18.1, 0, z), tur, 'x', 12, pah=0.12)
    K.silindir(g, 1.75, 4.8, (21.1, 0, z), gri, 'x', 12, kontur=0.6)
    K.silindir(g, 1.75, 1.0, (24.0, 0, z), gri, 'x', 12, r2=2.6)
    K.silindir(g, 2.6, 3.4, (26.2, 0, z), mz['metal'], 'x', 12, kontur=0.6)
    K.silindir(g, 2.6, 1.0, (28.4, 0, z), gri, 'x', 12, r2=1.65)
    K.silindir(g, 2.68, 0.45, (26.2, 0, z), mz['koyu'], 'x', 12)
    K.silindir(g, 1.62, 6.2, (31.8, 0, z), gri, 'x', 12, kontur=0.6)
    K.silindir(g, 1.78, 0.6, (30.4, 0, z), mz['koyu'], 'x', 12)
    K.silindir(g, 1.78, 0.6, (33.2, 0, z), mz['koyu'], 'x', 12)
    K.silindir(g, 2.35, 3.6, (36.5, 0, z), gri, 'x', 8, pah=0.15, kontur=0.6)                  # namlu freni
    for sy in (1, -1):
        for xx in (35.6, 37.3):
            K.kutu(g, (1.0, 0.5, 1.5), (xx, sy * 2.1, z), mz['koyu'], 0.0)                    # yan delikler
    K.silindir(g, 1.0, 0.2, (38.25, 0, z), mz['koyu'], 'x', 10)                                # ağız

    # komutan kubbesi (sağ arka): taban, periskop halkası, kapak; üstünde makineli tüfek
    kx, ky = -3.6, -5.0
    K.silindir(g, 3.5, 1.5, (kx, ky, 28.6), kmavi, 'z', 16, pah=0.15, kontur=0.4)
    K.silindir(g, 3.1, 1.2, (kx, ky, 29.9), mavi, 'z', 16, pah=0.12, kontur=0.4)
    for i in range(6):
        a = i * math.pi / 3 + math.pi / 6
        K.kutu(g, (0.9, 1.3, 0.75), (kx + math.cos(a) * 3.05, ky + math.sin(a) * 3.05, 29.95), mz['cam'], 0.08, don=(0, 0, a))
    K.silindir(g, 2.4, 0.6, (kx, ky, 30.8), tur, 'z', 14, pah=0.12)
    K.kutu(g, (1.0, 2.2, 0.7), (kx - 2.3, ky, 30.8), gri, 0.1)                                   # menteşe
    K.kutu(g, (1.8, 0.4, 0.4), (kx + 0.3, ky, 31.3), mz['metal'], 0.0)
    gy, gz = ky - 1.9, 32.3
    K.silindir(g, 0.32, 1.6, (kx + 2.3, gy, 31.4), mz['koyu'], 'z', 6)                          # dikme
    K.kutu(g, (3.0, 0.8, 0.95), (kx + 3.0, gy, gz), mz['koyu'], 0.12, kontur=0.3)               # gövde
    K.kutu(g, (1.1, 1.0, 1.0), (kx + 2.6, gy + 0.9, gz - 0.2), mz['koyu_mavi'], 0.12)                # fişek kutusu
    K.silindir(g, 0.28, 4.6, (kx + 6.8, gy, gz + 0.1), mz['koyu'], 'x', 6)                      # namlu
    K.silindir(g, 0.42, 0.9, (kx + 9.4, gy, gz + 0.1), mz['koyu'], 'x', 6)                      # alev gizleyici
    K.kutu(g, (0.9, 0.2, 0.9), (kx + 2.0, gy - 0.5, gz + 0.3), mz['metal'], 0.0)                # nişangâh

    # yükleyici kapağı (sol arka) + periskop; nişancı dürbünü (sol ön)
    lx, ly = -3.6, 5.2
    K.silindir(g, 2.9, 0.6, (lx, ly, 28.3), kmavi, 'z', 14, pah=0.12)
    K.silindir(g, 2.5, 0.6, (lx, ly, 28.85), tur, 'z', 14, pah=0.12, kontur=0.3)
    K.kutu(g, (0.9, 2.0, 0.6), (lx - 2.6, ly, 28.9), gri, 0.1)
    K.kutu(g, (1.6, 0.4, 0.4), (lx + 0.2, ly, 29.35), mz['metal'], 0.0)
    K.kutu(g, (1.2, 1.4, 0.9), (lx + 3.6, ly + 0.6, 28.55), mz['koyu'], 0.1)
    K.kutu(g, (0.15, 1.1, 0.55), (lx + 4.22, ly + 0.6, 28.6), mz['cam'], 0.0, don=(0, -0.5, 0))
    K.kutu(g, (3.0, 2.2, 1.7), (6.0, 5.2, 28.9), kmavi, 0.3, kontur=0.3)                         # dürbün kutusu
    K.kutu(g, (0.2, 1.7, 1.0), (7.55, 5.2, 29.0), mz['cam'], 0.0, don=(0, 0.35, 0))
    K.kutu(g, (3.4, 2.6, 0.3), (6.0, 5.2, 29.85), gri, 0.08)                                     # güneşlik

    # sis atıcılar: iki yanda 3'er tüp (dışa-öne-yukarı), taban plakası
    for sy in (1, -1):
        K.kutu(g, (3.6, 1.2, 2.2), (6.6, sy * 10.6, 25.2), kmavi, 0.2, don=(0, 0, sy * -0.62))
        yon = Vector((0.45, sy * 0.75, 0.48)).normalized()
        for i, dx in enumerate((-1.1, 0.0, 1.1)):
            p = Vector((6.6 + dx * 0.8, sy * (10.9 + dx * 0.55), 25.4 + 0.25 * i)) + yon * 1.3
            K.silindir(g, 0.55, 2.4, tuple(p), mz['koyu'], don=yon_don(yon), kenar=8)
            K.silindir(g, 0.38, 0.1, tuple(p + yon * 1.21), mz['turuncu'], don=yon_don(yon), kenar=8)

    # yan tutamaklar ve yan kutular
    for sy in (1, -1):
        K.kutu(g, (8.0, 0.4, 0.4), (-2.0, sy * 11.45, 26.4), mz['metal'], 0.0)
        for xx in (-5.6, 1.6):
            K.kutu(g, (0.4, 0.9, 0.4), (xx, sy * 11.1, 26.4), mz['metal'], 0.0)
        K.kutu(g, (5.2, 2.0, 3.2), (-7.2, sy * 11.8, 23.4), kmavi, 0.3, don=(0, 0, sy * 0.28), kontur=0.35)
        K.kutu(g, (5.4, 2.2, 0.3), (-7.2, sy * 11.8, 25.1), kmavi, 0.08, don=(0, 0, sy * 0.28))

    # taret arkası sepet: taban, korkuluk, içinde çanta, yatak rulosu, turuncu kutu
    K.kutu(g, (5.6, 17.2, 0.3), (-14.6, 0, 22.6), mz['koyu'], 0.05)
    ray = mz['metal']
    for zz in (24.4, 26.2):
        K.kutu(g, (0.38, 17.0, 0.38), (-17.3, 0, zz), ray, 0.0)
        for sy in (1, -1):
            K.kutu(g, (5.6, 0.38, 0.38), (-14.6, sy * 8.4, zz), ray, 0.0)
    for (xx, yy) in ((-17.3, 8.4), (-17.3, -8.4), (-17.3, 0), (-17.3, 4.2), (-17.3, -4.2), (-14.6, 8.4), (-14.6, -8.4), (-12.0, 8.4), (-12.0, -8.4)):
        K.kutu(g, (0.38, 0.38, 3.8), (xx, yy, 24.4), ray, 0.0)
    K.kutu(g, (4.4, 6.6, 2.8), (-14.7, 3.8, 24.2), mz['krem'], 0.9, kontur=0.3)
    for yy in (2.2, 5.4):
        K.kutu(g, (4.6, 0.45, 2.9), (-14.7, yy, 24.25), mz['koyu'], 0.15)
    K.silindir(g, 1.3, 6.4, (-15.0, -4.4, 24.0), mz['krem'], 'y', 10, kontur=0.3)
    for yy in (-6.4, -2.4):
        K.silindir(g, 1.38, 0.4, (-15.0, yy, 24.0), mz['koyu'], 'y', 10)
    K.kutu(g, (2.2, 2.6, 1.8), (-15.8, -0.2, 23.7), tur, 0.25)
    # antenler: taban, kamçılar, uçta turuncu top ve küçük flama
    for sy, boy in ((1, 14.0), (-1, 9.5)):
        ax, ay = -9.0, sy * 7.4
        K.silindir(g, 0.65, 1.1, (ax, ay, TARET_Z1 + 0.45), mz['koyu'], 'z', 8)
        K.silindir(g, 0.32, 1.2, (ax, ay, TARET_Z1 + 1.5), gri, 'z', 6)
        K.silindir(g, 0.2, boy, (ax, ay, TARET_Z1 + 1.5 + boy / 2), gri, 'z', 5)
        if sy > 0:
            K.kure(g, 0.75, (ax, ay, TARET_Z1 + 1.6 + boy), tur, u=8, v=5)
            K.prizma(g, [(0.0, 0.0), (-4.2, -1.1), (0.0, -2.3)], 'y', ay - 0.08, ay + 0.08, tur,
                     mat=Matrix.Translation((ax - 0.1, 0, TARET_Z1 + boy)))


# ------------------------------------------------------------------ kurulum
def malzemeler():
    return {
        'mavi': O.malzeme('mavi', '#38bdf8', 0.42),
        'koyu_mavi': O.malzeme('koyu_mavi', '#0284c7', 0.45),
        'turuncu': O.malzeme('turuncu', '#fb923c', 0.4),
        'gri': O.malzeme('gri', '#64748b', 0.4, 0.5),
        'gri_koyu': O.malzeme('gri_koyu', '#475569', 0.45, 0.5),
        'metal': O.malzeme('metal', '#94a3b8', 0.35, 0.6),
        'koyu': O.malzeme('koyu', '#1f2937', 0.7),
        'lastik': O.malzeme('lastik', '#111827', 0.8),
        'sari': O.malzeme('sari', '#fde047', 0.2, 0.0, isik='#fde047', isik_guc=2.0),
        'stop': O.malzeme('stop', '#ef4444', 0.3, 0.0, isik='#ef4444', isik_guc=1.2),
        'cam': O.malzeme('cam', '#67e8f9', 0.15, 0.0, isik='#22d3ee', isik_guc=0.5),
        'krem': O.malzeme('krem', '#fef3c7', 0.5),
        'bidon': O.malzeme('bidon', '#ef4444', 0.45),
        'bidon_koyu': O.malzeme('bidon_koyu', '#b91c1c', 0.5),
        'ahsap': O.malzeme('ahsap', '#b45309', 0.6),
        'kir': O.malzeme('kir', '#6b5b4b', 0.9),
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
    camurluk_yuku(K, mz)
    yuruyen_static(K, mz)
    taret(K, mz)
    tekerlek_yol(K, mz)
    tekerlek_disli(K, mz)
    tekerlek_avara(K, mz)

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
            o.location = (x, yon * (RAY_Y + TEKER_Y), z)
            o.scale = (1, yon, 1)
            tekerlekler.append(o)
    for a in agi.values():
        bpy.data.objects.remove(a, do_unlink=True)

    # palet evreleri: sol ağ; sağ evre aynı ağın aynası
    paletler = []
    for f in range(3):
        bm = palet_evresi(f / 3.0)
        sol = yeni_nesne(f'palet_s_f{f}', bm, mz['gri'], 0.0)
        sag = bpy.data.objects.new(f'palet_d_f{f}', sol.data)
        bpy.context.collection.objects.link(sag)
        sag.scale = (1, -1, 1)
        paletler += [sol, sag]

    for o in bpy.data.objects:
        if o.type == 'MESH':
            yumusat(o)

    taret_bos = bos('taret', PIVOT)
    egzoz = bos('egzoz', EGZOZ)
    namlu_ucu = bos('namlu_ucu', (PIVOT[0] + 38.3, PIVOT[1], PIVOT[2] + 3.6))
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
