"""Hayalet Avcıları: araç (TR02 ışık cipi, TR03 vakum kamyonu, ileride TR04-TR10) Blender modelleri için ortak yardımcılar.

arac_tank.py'den KOPYALANDI (tank betiği değişmez) ve araç ailesi için genişletildi:
  Kova      parça kovası (kutu, prizma, dönel, convex hull, plaka, perçin) + YENİ: sweep (profili yol boyunca çek), boru (yuvarlak köşeli
            tüp, yuvarlak uçlu; körüklü hortum için ölçek dizisi), kemer (tekerlek üstü yay çamurluk), kure (elipsoid), tor, kubbe,
            teker (tırnaklı lastik + jant)
  Kutle     süper elips loft gövde (levha ve parçalar yüzeye oturur)
  Yardımcılar  M, yon_don, egri, pahla, yuv_profil, yeni_nesne, kontur_yap, bos, ebeveyn, tekerlek_agi, tekerlek_kopyalari, ucgen_say, disa_aktar
Koordinat (Blender): araç önü +X, sol +Y, yukarı +Z; glTF'ye Y-yukarı yazılır (önü +X kalır).
Doku resmi yok: bütün renkler malzemeyle.
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ortak as O  # noqa: E402,F401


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


    # ================================================================== YENİ (araç ailesi için)
    def sweep(self, grup, profil, yol, m, olcek=None, ref=None, kapali=False, kontur=None, kontur_kalin=None):
        """2B profili (u, v) yol (Vector listesi) boyunca çeker. olcek: yol noktası başına profil ölçeği (körük, yuvarlak uç).
        ref: profilin v ekseni bu vektöre dik düzlemde kalır (düzlemsel kemer/halka için); yoksa paralel taşıma. kapali: yol döngü."""
        n = len(yol)
        olcek = olcek or [1.0] * n
        T = []
        for i in range(n):
            if kapali:
                d = yol[(i + 1) % n] - yol[i - 1]
            else:
                d = yol[min(i + 1, n - 1)] - yol[max(i - 1, 0)]
            T.append(d.normalized())
        N, B = [], []
        for i in range(n):
            if ref is not None:
                b = Vector(ref) - T[i] * Vector(ref).dot(T[i])
                if b.length < 1e-4:
                    b = Vector((0, 0, 1)) if abs(T[i].z) < 0.9 else Vector((1, 0, 0))
                b.normalize()
                nn = T[i].cross(b).normalized()
            else:
                if i == 0:
                    a = Vector((0, 0, 1)) if abs(T[0].z) < 0.9 else Vector((1, 0, 0))
                    nn = (a - T[0] * a.dot(T[0])).normalized()
                else:
                    nn = N[-1] - T[i] * N[-1].dot(T[i])
                    nn.normalize()
                b = T[i].cross(nn).normalized()
            N.append(nn)
            B.append(b)
        bm = bmesh.new()
        hal = []
        for i in range(n):
            hal.append([bm.verts.new(yol[i] + N[i] * (u * olcek[i]) + B[i] * (v * olcek[i])) for u, v in profil])
        k = len(profil)
        for i in range(n if kapali else n - 1):
            i2 = (i + 1) % n
            for j in range(k):
                j2 = (j + 1) % k
                bm.faces.new([hal[i][j], hal[i2][j], hal[i2][j2], hal[i][j2]])
        if not kapali:
            bm.faces.new(hal[0])
            bm.faces.new(list(reversed(hal[-1])))
        duzelt(bm)
        kb = None
        if kontur and kontur_kalin is not None:
            pass
        self.ekle(grup, m, bm, None, kontur)

    def boru(self, grup, pts, r, m, kose=3.0, nv=10, kapali=False, kontur=None, uc='yuvarlak', olcek_fn=None, ad_adim=6, ara=1):
        """Yuvarlak köşeli tüp. pts: köşe noktaları (Vector/tuple); kose: köşe yuvarlama (kesme uzaklığı); uc: 'yuvarlak' ya da 'duz'.
        olcek_fn(t) (t = 0..1 yol boyunca) verilirse yarıçap çarpanı (körük için). kose <= 0: köşe yuvarlama yok; ara: her doğru parçasını
        bu kadar parçaya böler (körük/ibre için daha fazla halka)."""
        P = [Vector(p) for p in pts]
        yol = yol_yuvarla(P, kose, ad_adim, kapali) if kose > 0 else P
        if ara > 1:
            yeni_yol = []
            for i in range(len(yol) - 1):
                for k in range(ara):
                    yeni_yol.append(yol[i] + (yol[i + 1] - yol[i]) * (k / ara))
            yeni_yol.append(yol[-1])
            yol = yeni_yol
        olc = [1.0] * len(yol)
        if olcek_fn:
            toplam = [0.0]
            for i in range(1, len(yol)):
                toplam.append(toplam[-1] + (yol[i] - yol[i - 1]).length)
            olc = [olcek_fn(t / toplam[-1]) for t in toplam]
        if uc == 'yuvarlak' and not kapali:
            bas = (yol[0] - yol[1]).normalized()
            son = (yol[-1] - yol[-2]).normalized()
            on, so, onl, sol = [], [], [], []
            for a in (35, 62, 82):
                s_, c_ = math.sin(math.radians(a)), math.cos(math.radians(a))
                on.append(yol[0] + bas * r * s_ * olc[0])
                onl.append(olc[0] * c_)
                so.append(yol[-1] + son * r * s_ * olc[-1])
                sol.append(olc[-1] * c_)
            yol = list(reversed(on)) + yol + so
            olc = list(reversed(onl)) + olc + sol
        self.sweep(grup, daire(r, nv), yol, m, olc, None if not kapali else Vector((0, 0, 1)), kapali, kontur)

    def kemer(self, grup, merk, R, kalin, genis, a0, a1, m, kontur=None, adim=10, yuvarlak=0.9):
        """Tekerlek üstü yay çamurluk: merk=(x, y, z) merkezli, XZ düzleminde R yarıçaplı (orta hat), a0..a1 derece (+X'ten +Z'ye),
        radyal kalınlık kalin, y yönünde genişlik genis; uçlar yuvarlak."""
        cx, cy, cz = merk
        yol, olc = [], []
        ek = [(-1, 35), (-1, 62), (-1, 82)]
        # uç kapakları: yay boyunca uzatma
        pr = yuvarlak_dikdortgen(kalin / 2, genis / 2, min(kalin, genis) / 2 * yuvarlak, 2)
        aci = [a0 + (a1 - a0) * i / adim for i in range(adim + 1)]
        de = math.degrees(min(kalin, genis) / 2 / R)
        sg = 1 if a1 > a0 else -1
        asagi = [(a0 - sg * de * math.sin(math.radians(t)), math.cos(math.radians(t))) for t in (82, 62, 35)]
        yukari = [(a1 + sg * de * math.sin(math.radians(t)), math.cos(math.radians(t))) for t in (35, 62, 82)]
        for ac, sc in asagi:
            yol.append(Vector((cx + R * math.cos(math.radians(ac)), cy, cz + R * math.sin(math.radians(ac)))))
            olc.append(sc)
        for ac in aci:
            yol.append(Vector((cx + R * math.cos(math.radians(ac)), cy, cz + R * math.sin(math.radians(ac)))))
            olc.append(1.0)
        for ac, sc in yukari:
            yol.append(Vector((cx + R * math.cos(math.radians(ac)), cy, cz + R * math.sin(math.radians(ac)))))
            olc.append(sc)
        self.sweep(grup, pr, yol, m, olc, Vector((0, 1, 0)), False, kontur)

    def kure(self, grup, yer, r, m, olcek=(1, 1, 1), seg=14, halka=9, kontur=None, don=(0, 0, 0)):
        """Elipsoid (UV küre)."""
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=halka, radius=r)
        duzelt(bm)
        self.ekle(grup, m, bm, M(yer, don, olcek), kontur)

    def tor(self, grup, yer, don, R, r, m, seg=20, kesit=8, kontur=None):
        """Halka (torus): Z ekseni etrafında, yer/don ile konumlanır."""
        pr = [(R + r * math.cos(2 * math.pi * j / kesit), r * math.sin(2 * math.pi * j / kesit)) for j in range(kesit)]
        self.donel(grup, pr, m, M(yer, don), seg, True, kontur)

    def kubbe(self, grup, yer, don, r, h, m, seg=20, adim=6, taban=0.0, kontur=None):
        """Yarım elipsoid kubbe (+Z yönünde yükselir), taban dairesi yarıçapı r, yükseklik h; taban altına taban kadar gömülür."""
        pr = [(0.0, h)] + [(r * math.sin(math.radians(a)), h * math.cos(math.radians(a))) for a in [90.0 / adim * (i + 1) for i in range(adim - 1)]] \
            + [(r, 0.0), (r, -taban), (0.0, -taban)]
        self.donel(grup, pr, m, M(yer, don), seg, False, kontur)

    def teker(self, grup, mz, R, G, lug=10, sira=2, jant=0.5, lug_h=1.2, omuz=True, seg=20):
        """Köken = tekerlek merkezi, dış yüz +Y. Tırnaklı koyu lastik (sira sıra tırnak, yarım adım kaydırılmış) + omuz blokları + gümüş jant.
        mz: lastik, jant, jant_ic, metal malzemeleri."""
        rb = R - lug_h * 0.55
        # lastik gövdesi (simit)
        self.donel(grup, yuv_profil(R * 0.40, rb, -G / 2, G / 2, G * 0.40, 2), mz['lastik'], M((0, 0, 0), Z2Y), seg, True)
        # sırt tırnakları
        sw = (G * 0.94) / sira
        for s in range(sira):
            y0 = -G * 0.47 + sw * (s + 0.5)
            for k in range(lug):
                a = 2 * math.pi * (k + 0.5 * (s % 2)) / lug
                gen = 2 * math.pi * rb / lug * 0.52
                yer = (math.cos(a) * (rb + lug_h * 0.30), y0, math.sin(a) * (rb + lug_h * 0.30))
                bm = bmesh.new()
                bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Diagonal(Vector((lug_h * 1.3, sw * 0.86, gen, 1.0))))
                bm = pahla(bm, min(lug_h, gen, sw) * 0.28, 1)
                self.ekle(grup, mz['lastik'], bm, M(yer, Euler((0, -a, 0), 'XYZ').to_quaternion()))
        # omuz blokları (yan duvar kenarında)
        if omuz:
            for sy in (1, -1):
                for k in range(lug):
                    a = 2 * math.pi * (k + 0.25) / lug
                    gen = 2 * math.pi * rb / lug * 0.42
                    rr = rb * 0.87
                    yer = (math.cos(a) * rr, sy * G * 0.5, math.sin(a) * rr)
                    bm = bmesh.new()
                    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Diagonal(Vector((rb * 0.2, G * 0.12, gen, 1.0))))
                    self.ekle(grup, mz['lastik'], bm, M(yer, Euler((0, -a, 0), 'XYZ').to_quaternion()))
        # jant: gümüş halka, içte çökük koyu disk, ortada gümüş göbek
        rj = R * jant
        self.donel(grup, yuv_profil(rj * 0.72, rj * 1.18, -G * 0.25, G * 0.5 + 0.15, 0.7, 1), mz['jant'], M((0, 0, 0), Z2Y), 18, True)
        self.donel(grup, yuv_profil(0, rj * 0.95, -G * 0.2, G * 0.5 - 0.5, 0.4, 1), mz['jant_ic'], M((0, 0, 0), Z2Y), 18)
        self.donel(grup, yuv_profil(0, rj * 0.42, G * 0.1, G * 0.5 + 0.7, 0.6, 1), mz['metal'], M((0, 0, 0), Z2Y), 12)
        # jant cıvataları
        for k in range(5):
            a = 2 * math.pi * k / 5
            self.civata(grup, (rj * 0.7 * math.cos(a), G * 0.5 - 0.3, rj * 0.7 * math.sin(a)), (0, 1, 0), mz['metal'], 0.55, 0.45, 6)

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
        if not sonuc:
            return []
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


# ------------------------------------------------------------------ profil ve yol yardımcıları
def daire(r, nv=10):
    return [(r * math.cos(2 * math.pi * j / nv), r * math.sin(2 * math.pi * j / nv)) for j in range(nv)]


def yuvarlak_dikdortgen(a, b, c, seg=3):
    """Yarım boyutları a (u), b (v); köşe yarıçapı c; saat yönü tersi kapalı profil."""
    c = max(min(c, a - 1e-3, b - 1e-3), 1e-3)
    pts = []
    for (sx, sy, a0) in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for k in range(seg + 1):
            t = math.radians(a0 + 90 * k / seg)
            pts.append((sx * (a - c) + c * math.cos(t), sy * (b - c) + c * math.sin(t)))
    return pts


def yol_yuvarla(P, t, n=6, kapali=False):
    """Kırık çizgiyi köşelerde ikinci derece Bezier ile yuvarlar (t = kesme uzaklığı üst sınırı)."""
    m = len(P)
    sonuc = []
    idx = range(m)
    for i in idx:
        if not kapali and (i == 0 or i == m - 1):
            sonuc.append(P[i])
            continue
        a, c = P[i - 1], P[(i + 1) % m]
        d1, d2 = (a - P[i]).length, (c - P[i]).length
        k = min(t, 0.5 * d1, 0.5 * d2)
        p1 = P[i] + (a - P[i]).normalized() * k
        p2 = P[i] + (c - P[i]).normalized() * k
        for j in range(n + 1):
            s = j / n
            sonuc.append(p1 * (1 - s) ** 2 + P[i] * (2 * s * (1 - s)) + p2 * s ** 2)
    return sonuc


def tekerlek_kopyalari(ag, yerler, y_aynasi=True):
    """yerler = [(x, y_mutlak, z)] (indeks = arka -> ön). Her yer için tekerlek_s<i> (sol +Y) ve tekerlek_d<i> (sağ, ayna) bağlı kopya
    (ağ bir kez yazılır). Dönüş: nesne listesi."""
    sonuc = []
    for yon, ek in ((1, 's'), (-1, 'd')):
        for i, (x, y, z) in enumerate(yerler):
            o = bpy.data.objects.new(f'tekerlek_{ek}{i}', ag.data)
            bpy.context.collection.objects.link(o)
            o.location = (x, yon * y, z)
            o.scale = (1, yon, 1)
            sonuc.append(o)
    return sonuc


def tekerlek_agi(K, ad, grup):
    parcalar = K.nesneler(grup, ad + '_')
    o = O.uygula_ve_birlestir(parcalar, ad) if len(parcalar) > 1 else parcalar[0]
    o.name = ad
    return o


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


def disa_aktar(cikti, kod):
    os.makedirs(os.path.dirname(cikti), exist_ok=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(
        filepath=cikti, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
        export_materials='EXPORT', export_image_format='NONE', export_cameras=False, export_texcoords=False, export_lights=False,
        export_draco_mesh_compression_enable=False,
    )
    top, essiz = ucgen_say()
    if os.environ.get('ARAC_AYRINTI'):
        dg = bpy.context.evaluated_depsgraph_get()
        for o in bpy.data.objects:
            if o.type == 'MESH':
                m = o.evaluated_get(dg).to_mesh()
                m.calc_loop_triangles()
                print('  ', o.name, o.data.name, len(m.loop_triangles))
    print(f'GLB {kod}: {os.path.getsize(cikti)} bayt, {top} üçgen çizilir ({essiz} benzersiz)')
    return top, essiz


# ------------------------------------------------------------------ EKLER (uçan araçlar: TR07-TR10)
def loft_x(tablo, K=24, ek=1):
    """X ekseni boyunca süper elips loft (gövde, kuyruk bumu). tablo = [(x, yc, zc, ry, rz, n)] (x artan ya da azalan olabilir).
    Uçlar kapalı (tek köşeli yelpaze). Dönüş: bmesh (kapalı, tutarlı normal)."""
    xs = [r[0] for r in tablo]
    sira = sorted(range(len(tablo)), key=lambda i: xs[i])
    T = [tablo[i] for i in sira]
    yc = [(r[0], r[1]) for r in T]
    zc = [(r[0], r[2]) for r in T]
    ry = [(r[0], r[3]) for r in T]
    rz = [(r[0], r[4]) for r in T]
    nn = [(r[0], r[5]) for r in T]
    xl = []
    for i in range(len(T) - 1):
        for k in range(ek + 1):
            xl.append(T[i][0] + (T[i + 1][0] - T[i][0]) * k / (ek + 1))
    xl.append(T[-1][0])
    bm = bmesh.new()
    hal = []
    for x in xl:
        y0, z0, a, b, n = egri(yc, x), egri(zc, x), egri(ry, x), egri(rz, x), max(egri(nn, x), 1.5)
        h = []
        for k in range(K):
            t = 2 * math.pi * k / K
            c, s = math.cos(t), math.sin(t)
            h.append(bm.verts.new((x, y0 + a * sgn(c) * abs(c) ** (2 / n), z0 + b * sgn(s) * abs(s) ** (2 / n))))
        hal.append(h)
    for i in range(len(hal) - 1):
        for k in range(K):
            k2 = (k + 1) % K
            bm.faces.new([hal[i][k], hal[i + 1][k], hal[i + 1][k2], hal[i][k2]])
    for h, x in ((hal[0], xl[0]), (hal[-1], xl[-1])):
        c = bm.verts.new((x, egri(yc, x), egri(zc, x)))
        for k in range(K):
            bm.faces.new([h[k], h[(k + 1) % K], c] if x == xl[0] else [h[(k + 1) % K], h[k], c])
    duzelt(bm)
    return bm


def bool_islem(bm_a, bm_b, islem='DIFFERENCE'):
    """İki KAPALI bmesh arasında Boolean (EXACT). Dönüş: (bm_a_yuzleri, bm_b_yuzleri): sonuçta A'dan kalan yüzler ve B'den gelen
    yüzler (kesit duvarları) ayrı bmesh'lerde. bm_a ve bm_b tüketilir."""
    def nesne(bm, ad, idx):
        me = bpy.data.meshes.new(ad)
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.material_index = idx
        o = bpy.data.objects.new(ad, me)
        bpy.context.collection.objects.link(o)
        return o
    a = nesne(bm_a, 'bool_a', 0)
    b = nesne(bm_b, 'bool_b', 1)
    for o in (a, b):
        for _ in range(2):
            o.data.materials.append(bpy.data.materials.get('bool_gecici') or bpy.data.materials.new('bool_gecici'))
    md = a.modifiers.new('bool', 'BOOLEAN')
    md.operation = islem
    md.object = b
    md.solver = 'EXACT'
    try:
        md.material_mode = 'INDEX'
    except Exception:
        pass
    bpy.context.view_layer.objects.active = a
    bpy.ops.object.modifier_apply(modifier=md.name)
    sonuc = []
    for idx in (0, 1):
        bm = bmesh.new()
        bm.from_mesh(a.data)
        sil = [f for f in bm.faces if f.material_index != idx]
        if sil:
            bmesh.ops.delete(bm, geom=sil, context='FACES')
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
        sonuc.append(bm)
    for o in (a, b):
        me = o.data
        bpy.data.objects.remove(o)
        bpy.data.meshes.remove(me)
    return sonuc[0], sonuc[1]


def elipsoid_bm(yer, rx, ry, rz, seg=32, halka=20, don=(0, 0, 0)):
    """Kapalı elipsoid bmesh (yer, yarı eksenler)."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=halka, radius=1.0)
    duzelt(bm)
    for v in bm.verts:
        v.co = M(yer, don, (rx, ry, rz)) @ v.co
    return bm


def bm_olcekle(bm, merkez, s):
    """bmesh'i merkez etrafında (sx, sy, sz) ölçekler (yerinde)."""
    c = Vector(merkez)
    for v in bm.verts:
        d = v.co - c
        v.co = c + Vector((d.x * s[0], d.y * s[1], d.z * s[2]))
    return bm


def disa_aktar_doku(cikti, kod, kalite=85):
    """disa_aktar ile aynı, ama UV'ler ve JPEG dokular GLB'ye gömülür (uçan halı kilim dokusu)."""
    os.makedirs(os.path.dirname(cikti), exist_ok=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(
        filepath=cikti, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
        export_materials='EXPORT', export_image_format='JPEG', export_jpeg_quality=kalite, export_cameras=False, export_texcoords=True,
        export_lights=False, export_draco_mesh_compression_enable=False,
    )
    top, essiz = ucgen_say()
    print(f'GLB {kod}: {os.path.getsize(cikti)} bayt, {top} üçgen çizilir ({essiz} benzersiz)')
    return top, essiz
