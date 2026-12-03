"""Hayalet Avcıları AVC1: yüz, saç ve el yardımcıları (12 avcı ortak kullanır; avci_ortak.py üzerine kurulur).

Bütün konumlar OYUN koordinatıdır (x yan, y yukarı, +z ön; Sag = +X). Parçalar avci_ortak'ın parça listesine girer
(bitir() birleştirir) ya da ozel=True ile adlı düğüm olur (göz). Doku yok: her şey geometri + düz malzeme rengi.

API (hepsi parametreli; varsayılanlar Kinkin ölçüsündedir, ~95 birim boy):
  Kafa(cy, ry, rx, zon, zarka, cz=0, cene=0.16, p_on=2.4, alt_us=2.5)
        Stilize kafa: yanaklı, çeneye daralan (alt yarı süperelips; alt_us büyük = köşeli çene, cene = uçta daralma), belirgin çeneli loft.
        .z(x, y) ön yüzey derinliği   .nokta(x, y, kay=0) yüzey noktası (+normal yönünde kay)   .normal(x, y)
        .yari(y) -> (rx, zon, zarka, dz) o yükseklikteki kesit
        .cikinti(merkez, r, h, yon=None)  yüzey şişkinliği/çukuru (burun, yanak, çene, göz çukuru); kur()'dan ÖNCE
        .kur(ad, mat, eklem, seg=52, halka=34, yogun=-0.3) -> nesne
  burun(kafa, y, boy=1.0)                         küçük, yüze kaynaşmış burun (kafa.cikinti ile; ayrı top değil)
  goz(kafa, x, y, yon, rx, ry, eklem, ...)       katmanlı göz parçaları (ozel=True): A.ozel_birlestir ile goz_sag/goz_sol yapılır
                                                  kirpik_ucu=False (varsayılan, erkek): kapakta dışa kalkık kirpik kanadı yok
  kas(kafa, yon, yol, eklem, r0=0.85, ...)       kalın, dışa incelen, kabarık kaş (yol: iç uçtan dış uca (x, y); x yönle çarpılır)
  agiz(kafa, yol, eklem, rf=None, ...)            incelip kalınlaşan ağız çizgisi (yol: (x, y) soldan sağa)
  kulak(kafa, yon, y, eklem, boy=6.4, en=3.6, ...) iç kıvrımlı kulak (kepçe + kıvrık kenar + iç kıvrım)
  percem(ad, noktalar, genis, kalin, merkez, eklem, ...)  kökten uca incelen, C kesitli kıvrık şerit perçem
  percem_kure(hacim, az, el, akis, boy, ...)    hacim elipsoidine sarılan perçemin kontrol noktaları (percem'e verilir)
  sac_taban(ad, hacim, gom, sinir, ...)          saç taban kütlesi; saç çizgisinin altı kafatasına gömülür (sinir: cizgi_ara)
  sac_zarf(nesneler, ad, voksel=0.9, ...)        perçem birleşiminin yumuşak zarfı (boşluk dolgusu + yalnız dış siluet konturu)
  el(eklem, yon, bilek, ...)                      beş parmaklı açık el (başparmak ayrı, boğumlu); dönüş: avuç merkezi
  elipsoit(ad, c, (a0, a1, a2), (r0, r1, r2), mat, eklem)  serbest eksenli elipsoit
  tup2(ad, noktalar, rf, mat, eklem, yan_f=...)   A.tup gibi; kesit yönü noktaya göre değişebilir
  loft_noktalar(ad, halkalar, mat, eklem, ...)  serbest halka listesinden yüzey (yaka, manşet gibi düzlemsel olmayan halkalar)
  nesne(ad, bm, mat, eklem, kontur, ozel, aci)   avci_ortak._nesne gibi; yön sezgisi yerine yalnız recalc (kıvrık şeritte güvenli)
"""
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

import avci_ortak as A

G = A.G


# ---------------------------------------------------------------- temel
def nesne(ad, bm, mat, eklem, kontur=True, ozel=False, aci=76):
    """bmesh -> nesne (dünya konumunda, eklemin sert çocuğu). Normaller recalc ile (kapalı ağda dışa)."""
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(ad)
    bm.to_mesh(me)
    bm.free()
    A._yumusak(me, aci)
    me.materials.append(A.M(mat) if isinstance(mat, str) else mat)
    o = bpy.data.objects.new(ad, me)
    bpy.context.collection.objects.link(o)
    e = A._eklem[eklem]
    o.parent = e
    o.matrix_parent_inverse = e.matrix_world.inverted()
    if ozel:
        A._ozel.append(o)
    else:
        A._parca[eklem].append((o, kontur))
    return o


def _ss(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def _ize(p, kenar):
    """Halka noktaları p (Vector listesi, oyun) -> bmesh köşe listesi."""
    return [kenar.verts.new(G(q)) for q in p]


def loft_noktalar(ad, halkalar, mat, eklem, kapak=(True, True), **kw):
    """Her halka eşit sayıda oyun noktası; ardışık halkalar dörtgenle bağlanır, uçlar merkez yelpazesiyle kapanır."""
    bm = bmesh.new()
    vs = [_ize(h, bm) for h in halkalar]
    n = len(halkalar[0])
    for k in range(len(vs) - 1):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((vs[k][i], vs[k][j], vs[k + 1][j], vs[k + 1][i]))
    for yon, bayrak in ((0, kapak[0]), (-1, kapak[1])):
        if bayrak:
            c = sum((Vector(q) for q in halkalar[yon]), Vector()) / n
            m = bm.verts.new(G(c))
            for i in range(n):
                bm.faces.new((vs[yon][i], vs[yon][(i + 1) % n], m))
    return nesne(ad, bm, mat, eklem, **kw)


def tup2(ad, noktalar, rf, mat, eklem, yan=(1, 0, 0), yassi=1.0, genis=1.0, n=8, kenar=8, yan_f=None, **kw):
    """A.tup gibi ama normaller recalc ile ve yan yönü noktaya göre değişebilir (yan_f(p, t) -> Vector)."""
    eg = A._catmull(noktalar, n)
    bm = bmesh.new()
    sira = []
    for i, p in enumerate(eg):
        t = i / (n - 1)
        T = (eg[min(i + 1, n - 1)] - eg[max(i - 1, 0)]).normalized()
        W = Vector(yan_f(p, t) if yan_f else yan)
        W = W - W.dot(T) * T
        if W.length < 1e-4:
            W = Vector((0, 1, 0)) - Vector((0, 1, 0)).dot(T) * T
        W.normalize()
        N = T.cross(W)
        r = max(rf(t), 0.015)
        sira.append([p + W * (math.cos(2 * math.pi * k / kenar) * r * genis) + N * (math.sin(2 * math.pi * k / kenar) * r * yassi)
                     for k in range(kenar)])
    vs = [_ize(h, bm) for h in sira]
    for k in range(n - 1):
        for i in range(kenar):
            j = (i + 1) % kenar
            bm.faces.new((vs[k][i], vs[k][j], vs[k + 1][j], vs[k + 1][i]))
    for yon in (0, -1):
        m = bm.verts.new(G(eg[yon]))
        for i in range(kenar):
            bm.faces.new((vs[yon][i], vs[yon][(i + 1) % kenar], m))
    return nesne(ad, bm, mat, eklem, **kw)


def uc_yuvarla(r0, ic=0.1, dis=0.1, incel=0.2):
    """Uçları yuvarlak tüp yarıçapı (parmak, kapak çizgisi)."""
    def f(t):
        e = min(1.0, math.sqrt(max(0.0, t) / ic + 1e-6), math.sqrt(max(0.0, 1 - t) / dis + 1e-6))
        return r0 * (1 - incel * t) * max(e, 0.12)
    return f


# ---------------------------------------------------------------- kafa
class Kafa:
    """Stilize kafa. cy merkez yüksekliği, ry yarı boy (çene ucu cy-ry), rx en geniş yarı en (yanak), zon/zarka ön/arka derinlik.
    cene: çene ucuna doğru ek daralma, alt_us: alt yarının süperelips üssü; p_on: ön yüz süperelips üssü (büyük = düz yüz)."""

    def __init__(self, cy, ry, rx, zon, zarka, cz=0.0, cene=0.16, p_on=2.4, p_arka=2.0, cene_one=0.10, alt_us=2.5):
        self.cy, self.ry, self.rx, self.zon, self.zarka, self.cz = cy, ry, rx, zon, zarka, cz
        self.cene, self.p_on, self.p_arka, self.cene_one, self.alt_us = cene, p_on, p_arka, cene_one, alt_us
        self.cikintilar = []

    def yari(self, y):
        v = max(-1.0, min(1.0, (y - self.cy) / self.ry))
        s = math.sqrt(max(0.0, 1 - v * v))
        alt = _ss(0.12, 1.0, -v)                      # 0 üstte, 1 çene ucunda
        if v < 0:                                     # alt yarı süperelips: yanaklı, yuvarlak (U) çene hattı
            n = self.alt_us
            b = (1 - abs(v) ** n) ** (1 / n)
            rx = self.rx * b * (1 - self.cene * alt ** 1.5)
            zon = self.zon * (1 - abs(v) ** 2.3) ** (1 / 2.3) * (1 - 0.12 * alt)
        else:
            rx = self.rx * s ** 0.8
            zon = self.zon * s ** 0.72
        zarka = self.zarka * s ** 0.9 * (1 - 0.38 * alt)
        dz = self.cz + self.zon * self.cene_one * alt  # çene öne çıkar
        return rx, zon, zarka, dz

    def _yuzey(self, x, y):
        rx, zon, _, dz = self.yari(y)
        q = min(abs(x) / max(rx, 1e-3), 0.995)
        return dz + zon * (1 - q ** self.p_on) ** (1 / self.p_on)

    def _bozum(self, p):
        d = Vector()
        for c, r, h, yon in self.cikintilar:
            q = Vector(((p.x - c.x) / r[0], (p.y - c.y) / r[1], (p.z - c.z) / r[2]))
            u = q.length_squared
            if u < 1:
                d += yon * (h * (1 - u) ** 2)
        return d

    def z(self, x, y):
        """Ön yüzey derinliği (çıkıntılar dahil)."""
        p = Vector((x, y, self._yuzey(x, y)))
        return p.z + self._bozum(p).z

    def normal(self, x, y, e=0.25):
        dzx = (self.z(x + e, y) - self.z(x - e, y)) / (2 * e)
        dzy = (self.z(x, y + e) - self.z(x, y - e)) / (2 * e)
        return Vector((-dzx, -dzy, 1)).normalized()

    def nokta(self, x, y, kay=0.0):
        return Vector((x, y, self.z(x, y))) + self.normal(x, y) * kay

    def cikinti(self, merkez, r, h, yon=None):
        """Yüzeye gömülü şişkinlik (h>0) ya da çukur (h<0). merkez (x, y) ise ön yüzeye oturtulur. r tek sayı ya da (rx, ry, rz)."""
        if len(merkez) == 2:
            merkez = (merkez[0], merkez[1], self._yuzey(*merkez))
        if not isinstance(r, (tuple, list)):
            r = (r, r, r)
        c = Vector(merkez)
        yon = Vector(yon).normalized() if yon else self.normal(c.x, c.y)
        self.cikintilar.append((c, r, h, yon))

    def kur(self, ad, mat, eklem, seg=52, halka=34, yogun=-0.3, **kw):
        """Loft: halkalar yüz bölgesinde (v~yogun) sık, kesit noktaları önde sık."""
        # halka dağılımı: yoğunluk işlevinin ters birikimi
        def d(v):
            return 1 + 1.7 * math.exp(-((v - yogun) / 0.42) ** 2)
        N = 400
        bir = [0.0]
        for i in range(N):
            v = -1 + 2 * (i + 0.5) / N
            bir.append(bir[-1] + d(v))
        vs = []
        for k in range(halka + 1):
            hedef = bir[-1] * k / halka
            j = next(i for i in range(N + 1) if bir[i] >= hedef - 1e-9)
            j = max(1, j)
            t = (hedef - bir[j - 1]) / max(1e-9, bir[j] - bir[j - 1])
            vs.append(-1 + 2 * (j - 1 + t) / N)
        bm = bmesh.new()
        rings = []
        for v in vs[1:-1]:
            y = self.cy + self.ry * v
            rx, zon, zarka, dz = self.yari(y)
            sira = []
            for i in range(seg):
                tt = -math.pi + 2 * math.pi * i / seg
                a = math.pi / 2 + tt - 0.42 * math.sin(tt)          # önde (a=pi/2) sık
                ca, sa = math.cos(a), math.sin(a)
                p = self.p_on if sa > 0 else self.p_arka
                e = 2.0 / p
                x = rx * math.copysign(abs(ca) ** e, ca)
                zz = (zon if sa > 0 else zarka) * math.copysign(abs(sa) ** e, sa)
                q = Vector((x, y, dz + zz))
                q += self._bozum(q)
                sira.append(q)
            rings.append(sira)
        vv = [_ize(r, bm) for r in rings]
        for k in range(len(vv) - 1):
            for i in range(seg):
                j = (i + 1) % seg
                bm.faces.new((vv[k][i], vv[k][j], vv[k + 1][j], vv[k + 1][i]))
        alt = Vector((0, self.cy - self.ry, self.yari(self.cy - self.ry * 0.999)[3] + self.zon * 0.08))
        ust = Vector((0, self.cy + self.ry, self.cz))
        ma, mu = bm.verts.new(G(alt + self._bozum(alt))), bm.verts.new(G(ust))
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((vv[0][j], vv[0][i], ma))
            bm.faces.new((vv[-1][i], vv[-1][j], mu))
        return nesne(ad, bm, mat, eklem, aci=80, **kw)


def burun(kafa, y, boy=1.0, x=0.0):
    """Küçük yumuşak burun: yüze kaynaşan iki çıkıntı (sırt + uç), alttan gölge verecek biçimde hafif aşağı bakar."""
    kafa.cikinti((x, y + 1.0 * boy), (0.75 * boy, 1.9 * boy, 1.6 * boy), 0.38 * boy)                 # burun sırtı
    kafa.cikinti((x, y), (1.25 * boy, 1.05 * boy, 1.5 * boy), 0.95 * boy, yon=(0, -0.22, 1))       # uç
    for s in (-1, 1):                                                                              # kanatlar
        kafa.cikinti((x + s * 0.95 * boy, y - 0.25 * boy), (0.75 * boy, 0.7 * boy, 1.2 * boy), 0.28 * boy)


# ---------------------------------------------------------------- göz
def goz(kafa, x, y, yon, eklem, rx=2.1, ry=2.55, kapak=0.74, kapak_egim=0.10, iris=(0.80, 0.90), iris_kay=(0.0, -0.06),
        bombe=0.42, gom=-0.22, on_karisim=0.45, cukur=0.42, kapak_r=0.36, kirpik_ucu=False, kirpik_uc=0.55, alt_kapak=True,
        mat_beyaz='goz_beyaz', mat_iris='goz_iris', mat_iris_acik='iris_acik', mat_bebek='goz_bebek', mat_kapak='goz_kapak'):
    """Katmanlı göz. (x, y) göz merkezi yüzeyde; yon +1 (+X gözü) / -1. rx, ry açıklığın yarı en/boyu.
    kapak: üst kapak çizgisinin yüksekliği (ry oranı; üstü kesilir), kapak_egim: dış uç yükselmesi.
    kirpik_ucu: True ise üst kapağın dış ucuna yukarı kalkan kirpik kanadı eklenir (kadın karakterler; kirpik_uc yüksekliği).
    False (varsayılan, erkek): kapak kalın, düz-hafif kavisli biter, dış uçta kalkış yok.
    Dönüş: (parçalar, merkez). Parçalar ozel=True; çağıran A.ozel_birlestir(parcalar, 'goz_sag', merkez) yapar.
    cukur > 0 ise kafaya göz çukuru ekler (kafa.kur'dan ÖNCE çağrılmalı)."""
    if cukur:
        kafa.cikinti((x, y), (rx * 1.55, ry * 1.45, 2.2), -cukur)
    P0 = Vector((x, y, kafa._yuzey(x, y)))
    Nf = (kafa.normal(x, y) * (1 - on_karisim) + Vector((0, 0, 1)) * on_karisim).normalized()
    U = Vector((1, 0, 0)) - Nf.x * Nf
    U.normalize()
    Vv = Nf.cross(U)

    def lid(u):                       # u: dışa doğru pozitif (yon ile)
        return ry * kapak + ry * kapak_egim * (u * yon / rx)

    def cevre(u_c, v_c, ax, ay, kes=True, m=28):
        out = []
        for i in range(m):
            th = 2 * math.pi * i / m
            u, v = u_c + ax * math.cos(th), v_c + ay * math.sin(th)
            if kes:
                v = min(v, lid(u))
                ust = ry * math.sqrt(max(0.0, 1 - (u / rx) ** 2))
                v = min(v, ust)
            out.append((u, v))
        return out

    def dome(u, v):
        return math.sqrt(max(0.0, 1 - (u / rx) ** 2 - (v / ry) ** 2))

    def dunya(u, v, w):
        q = P0 + U * u + Vv * v
        base = Vector((q.x, q.y, kafa._yuzey(q.x, q.y)))
        return base + Nf * w

    def mercek(ad, cev, on_w, arka_w, mat, halka=4):
        """Kapalı ince mercek: çevre (u, v) listesi, ön yüz on_w(u, v), arka yüz arka_w(u, v); merkezden halka halka."""
        cu = sum(p[0] for p in cev) / len(cev)
        cv = sum(p[1] for p in cev) / len(cev)
        bm = bmesh.new()
        on, arka = [], []
        for k in range(1, halka + 1):
            s = k / halka
            on.append([bm.verts.new(G(dunya(cu + (u - cu) * s, cv + (v - cv) * s, on_w(cu + (u - cu) * s, cv + (v - cv) * s))))
                       for u, v in cev])
            arka.append([bm.verts.new(G(dunya(cu + (u - cu) * s, cv + (v - cv) * s, arka_w(cu + (u - cu) * s, cv + (v - cv) * s))))
                         for u, v in cev])
        m = len(cev)
        co = bm.verts.new(G(dunya(cu, cv, on_w(cu, cv))))
        ca = bm.verts.new(G(dunya(cu, cv, arka_w(cu, cv))))
        for i in range(m):
            j = (i + 1) % m
            bm.faces.new((co, on[0][i], on[0][j]))
            bm.faces.new((ca, arka[0][j], arka[0][i]))
            for k in range(halka - 1):
                bm.faces.new((on[k][i], on[k + 1][i], on[k + 1][j], on[k][j]))
                bm.faces.new((arka[k][j], arka[k + 1][j], arka[k + 1][i], arka[k][i]))
            bm.faces.new((on[-1][i], arka[-1][i], arka[-1][j], on[-1][j]))
        return nesne(ad, bm, mat, eklem, ozel=True, aci=89)

    def skl(u, v):
        return gom + bombe * dome(u, v)

    par = []
    par.append(mercek('beyaz', cevre(0, 0, rx, ry), skl, lambda u, v: gom - 0.45, mat_beyaz, 4))
    iu, iv = iris_kay[0] * rx, iris_kay[1] * ry
    ix, iy = rx * iris[0], ry * iris[1]
    par.append(mercek('iris', cevre(iu, iv, ix, iy), lambda u, v: skl(u, v) + 0.05, lambda u, v: skl(u, v) - 0.12, mat_iris, 3))
    par.append(mercek('iris_ic', cevre(iu, iv - iy * 0.12, ix * 0.68, iy * 0.66), lambda u, v: skl(u, v) + 0.09,
                      lambda u, v: skl(u, v) - 0.08, mat_iris_acik, 3))
    par.append(mercek('bebek', cevre(iu, iv - iy * 0.04, ix * 0.42, iy * 0.44, m=20), lambda u, v: skl(u, v) + 0.13,
                      lambda u, v: skl(u, v) - 0.05, mat_bebek, 2))
    # parlaklıklar: büyük üst-dış, küçük alt-iç
    for (pu, pv, r_) in ((yon * 0.36 * ix, 0.30 * iy, 0.30 * rx), (-yon * 0.32 * ix, -0.42 * iy, 0.14 * rx)):
        par.append(mercek('parilti', cevre(iu + pu, iv + pv, r_, r_ * 1.12, kes=False, m=12), lambda u, v: skl(u, v) + 0.18,
                          lambda u, v: skl(u, v) + 0.0, mat_beyaz, 2))
    # üst kapak / kirpik çizgisi: iç köşeden dış köşeye (kirpik_ucu ile dış uçta kalkık kanat)
    yol = []
    m = 9
    s_dis = 0.97 if kirpik_ucu else 0.93
    for i in range(m):
        s = -0.95 + (0.95 + s_dis) * i / (m - 1)    # iç (-) -> dış (+)
        u = yon * s * rx
        ust = ry * math.sqrt(max(0.0, 1 - s * s))
        v = min(lid(u), ust) + 0.12
        yol.append(dunya(u, v, gom + bombe * 0.35 + 0.18))
    if kirpik_ucu:
        u_dis = yon * rx * 1.18
        yol.append(dunya(u_dis, lid(yon * rx) * 0.55 + ry * 0.12 + kirpik_uc * 0.6, gom + 0.25))
    rk = kapak_r

    def rf_kapak(t):
        bas = min(1.0, math.sqrt(t / 0.08 + 1e-6))
        if kirpik_ucu:
            govde = 0.45 + 0.55 * math.sin(math.pi * min(1.0, t / 0.86) * 0.5) ** 0.7
            uc = math.sqrt(max(0.0, 1 - ((t - 0.80) / 0.20) ** 2)) if t > 0.80 else 1.0
            return rk * bas * govde * max(uc, 0.18)
        govde = 0.55 + 0.45 * math.sin(math.pi * min(1.0, t / 0.6) * 0.5) ** 0.8      # içte ince, ortadan dışa kalın
        uc = math.sqrt(max(0.0, 1 - ((t - 0.88) / 0.12) ** 2)) if t > 0.88 else 1.0     # dış uç yuvarlak, kalkışsız
        return rk * bas * govde * max(uc, 0.45)
    par.append(tup2('kapak', yol, rf_kapak, mat_kapak, eklem, yan_f=lambda p, t: Vv, genis=1.0, yassi=0.55, n=16, kenar=6, ozel=True))
    if alt_kapak:
        yol = []
        for i in range(6):
            s = -0.45 + 1.33 * i / 5
            u = yon * s * rx
            v = -ry * math.sqrt(max(0.0, 1 - min(s * s, 0.97))) - 0.10
            yol.append(dunya(u, v, gom + 0.12))
        par.append(tup2('alt_kapak', yol, uc_yuvarla(0.10, 0.25, 0.25, 0.0), mat_kapak, eklem, yan_f=lambda p, t: Vv,
                        yassi=0.6, n=8, kenar=5, ozel=True))
    return par, dunya(0, 0, gom)


# ---------------------------------------------------------------- kaş, ağız, kulak
def kas(kafa, yon, yol, eklem, r0=0.85, kalk=0.32, yassi=0.6, mat='kas', n=12, kenar=8, **kw):
    """Kalın, kararlı kaş. yol: iç uçtan dış uca (x, y) (x pozitif verilir, yon ile çarpılır). İç uç küt ve alçak, dış uç sivri."""
    nok = [kafa.nokta(yon * x, y, kalk) for x, y in yol]

    def rf(t):
        ic = min(1.0, math.sqrt(t / 0.10 + 1e-6))
        sivr = (1 - t ** 1.7) ** 0.62
        dolgun = 1 + 0.12 * math.sin(math.pi * t)
        return r0 * ic * sivr * dolgun
    return tup2('kas', nok, rf, mat, eklem, yan_f=lambda p, t: (0, 1, 0), genis=1.0, yassi=yassi, n=n, kenar=kenar,
                kontur=False, **kw)


def agiz(kafa, yol, eklem, rf=None, kalk=0.10, mat='agiz', n=14, kenar=6, **kw):
    """Ağız çizgisi (yol soldan sağa (x, y)); rf(t) yarıçap: uçlarda ince, gülen yanda kalın."""
    nok = [kafa.nokta(x, y, kalk) for x, y in yol]
    if rf is None:
        def rf(t):
            return 0.36 * math.sin(math.pi * min(max(t, 0.02), 0.98)) ** 0.55 * (0.8 + 0.3 * t) + 0.04
    return tup2('agiz', nok, rf, mat, eklem, yan_f=lambda p, t: (0, 1, 0), genis=1.0, yassi=0.55, n=n, kenar=kenar,
                kontur=False, **kw)


def kulak(kafa, yon, y, eklem, boy=6.4, en=3.6, kalin=1.3, dis=2.4, z_kay=-0.6, egim=0.35, mat='ten'):
    """Kulak: kepçe gövdesi (yassı elipsoit, öne-dışa bakar) + kıvrık dış kenar (helix) + iç kıvrım (antiheliks) + tragus.
    Dönüş: [gövde, kenar, ic] nesneleri (gövde konturlu)."""
    rx, zon, zarka, dz = kafa.yari(y)
    c = Vector((yon * (rx - 0.6 + dis * 0.5), y, dz + z_kay))
    out = Vector((yon * math.cos(egim), 0.0, math.sin(egim)))          # kepçenin baktığı yön (dışa, biraz öne)
    up = Vector((0, 1, 0))
    fw = up.cross(out) if yon > 0 else out.cross(up)                  # kepçe düzleminde ön-arka
    if fw.z < 0:
        fw = -fw
    nes = [elipsoit('kulak', c + out * (-0.2), (out, up, fw), (kalin * 0.5, boy * 0.5, en * 0.5), mat, eklem, seg=12, halka=9)]
    # helix: üst-önden başlayıp üstten arkaya, aşağı lob'a inen C
    pts = []
    for i in range(9):
        th = math.radians(70 + 205 * i / 8)        # 70°: ön-üst, 180+: arka, 275°: alt
        u = math.cos(th) * en * 0.42              # fw
        v = math.sin(th) * boy * 0.44             # up
        pts.append(c + out * (kalin * 0.32) + fw * u + up * v)
    nes.append(tup2('kulak_kenar', pts, uc_yuvarla(0.55, 0.18, 0.25, 0.25), mat, eklem, yan_f=lambda p, t: out, genis=0.85,
                    yassi=1.0, n=12, kenar=6, kontur=False))
    pts = []
    for i in range(6):
        th = math.radians(95 + 150 * i / 5)
        pts.append(c + out * (kalin * 0.30) + fw * (math.cos(th) * en * 0.20 - en * 0.04) + up * (math.sin(th) * boy * 0.24 + boy * 0.04))
    nes.append(tup2('kulak_ic', pts, uc_yuvarla(0.26, 0.2, 0.3, 0.2), mat, eklem, yan_f=lambda p, t: out, genis=0.8, yassi=1.0,
                    n=8, kenar=5, kontur=False))
    nes.append(A.kure('tragus', c + out * 0.1 + fw * (en * 0.36) + up * (-boy * 0.06), (0.55, 0.75, 0.55), mat, eklem,
                      seg=8, halka_sayi=5, kontur=False))
    return nes


def elipsoit(ad, c, eksen, r, mat, eklem, seg=12, halka=9, **kw):
    """Serbest eksenli elipsoit: eksen = (a0, a1, a2) oyun vektörleri, r = yarıçaplar; a1 kutup ekseni."""
    a0, a1, a2 = (Vector(v).normalized() for v in eksen)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=halka, radius=1.0)
    c = Vector(c)
    for v in bm.verts:
        x, y, z = v.co
        v.co = G(c + a0 * (x * r[0]) + a2 * (y * r[2]) + a1 * (z * r[1]))
    return nesne(ad, bm, mat, eklem, **kw)


# ---------------------------------------------------------------- saç
def percem(ad, noktalar, genis, kalin, merkez, eklem='bas', mat='sac', n=11, kenar=8, kivrim=0.28, burgu=0.0,
           wf=None, tf=None, **kw):
    """Perçem: Catmull-Rom eğri boyunca C kesitli şerit. genis/kalin kökteki yarı en/yarı kalınlık; wf/tf (t) profil çarpanları.
    Kesit eni hacim merkezinden dışa yöne diktir (şerit kafaya yatık durur); kivrim kenarları içe büker; burgu (rad) uca doğru döndürür."""
    eg = A._catmull(noktalar, n)
    mz = Vector(merkez)
    wf = wf or (lambda t: (0.75 + 0.25 * min(1.0, t / 0.18)) * (1 + 0.3 * math.sin(math.pi * t)) * (1 - t) ** 0.65)
    tf = tf or (lambda t: (0.6 + 0.4 * min(1.0, t / 0.2)) * (0.35 + 0.65 * (1 - t) ** 0.6))
    sira = []
    for i, p in enumerate(eg):
        t = i / (n - 1)
        T = (eg[min(i + 1, n - 1)] - eg[max(i - 1, 0)]).normalized()
        O = p - mz
        O = O - O.dot(T) * T
        if O.length < 1e-4:
            O = Vector((0, 1, 0)) - Vector((0, 1, 0)).dot(T) * T
        O.normalize()
        W = T.cross(O)
        if burgu:
            q = Matrix.Rotation(burgu * t, 3, T)
            W, O = q @ W, q @ O
        w = max(genis * wf(t), 0.03)
        th = max(kalin * tf(t), 0.03)
        ring = []
        for k in range(kenar):
            a = 2 * math.pi * k / kenar
            s, c = math.cos(a), math.sin(a)
            ring.append(p + W * (s * w) + O * (c * th + kivrim * w * (1 - s * s) - kivrim * w * 0.5))
        sira.append(ring)
    bm = bmesh.new()
    vs = [_ize(r, bm) for r in sira]
    for k in range(n - 1):
        for i in range(kenar):
            j = (i + 1) % kenar
            bm.faces.new((vs[k][i], vs[k][j], vs[k + 1][j], vs[k + 1][i]))
    for yon in (0, -1):
        m = bm.verts.new(G(eg[yon]))
        for i in range(kenar):
            bm.faces.new((vs[yon][i], vs[yon][(i + 1) % kenar], m))
    return nesne(ad, bm, mat, eklem, aci=70, **kw)


def percem_kure(hacim, az, el, akis, boy, kalk=0.10, uc_kalk=0.25, kivir=0.0, gom=0.93, adim=6, sarma=1.0):
    """Hacim elipsoidine (merkez, (rx, ry, rz)) sarılan perçem eğrisi. az: 0 ön (+Z), 90 +X; el: yükseklik (derece).
    akis (derece): yüzey üzerindeki akış yönü (0 = az artışı, 90 = yukarı, -90 = aşağı). boy ~ yay uzunluğu.
    kalk: ortada yüzeyden kalkma, uc_kalk: uçta dışa kalkma (t^3), kivir: uçta yana kıvrılma (boy oranı)."""
    HC, HR = Vector(hacim[0]), hacim[1]
    a, e = math.radians(az), math.radians(el)
    d = Vector((math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)))
    p0 = HC + Vector((d.x * HR[0], d.y * HR[1], d.z * HR[2])) * gom
    nrm = Vector((d.x / HR[0], d.y / HR[1], d.z / HR[2])).normalized()
    ea = Vector((math.cos(a), 0, -math.sin(a)))
    ee = Vector((-math.sin(a) * math.sin(e), math.cos(e), -math.cos(a) * math.sin(e)))
    f = (ea * math.cos(math.radians(akis)) + ee * math.sin(math.radians(akis))).normalized()
    s = nrm.cross(f)
    pts = []
    for i in range(adim):
        t = i / (adim - 1)
        q = p0 + boy * (f * t + s * kivir * t ** 3)
        dq = q - HC
        k = math.sqrt((dq.x / HR[0]) ** 2 + (dq.y / HR[1]) ** 2 + (dq.z / HR[2]) ** 2)
        hedef = gom + kalk * math.sin(math.pi * t) + uc_kalk * t ** 3
        q2 = HC + dq * (hedef / max(k, 1e-6))
        pts.append(q.lerp(q2, sarma))
    return pts


def sac_taban(ad, hacim, gom, sinir, eklem='bas', mat='sac', seg=44, halka=26, ic=0.6, gecis=(1.4, 0.8), **kw):
    """Saç taban kütlesi: hacim elipsoidi (gom ölçeğinde); sinir(|az|) -> saç çizgisi yüksekliği. Çizginin altında kalan yüzey
    yumuşak geçişle kafatasının içine (ic oranına) çekilir: alın, şakak, kulak ve ense saç çizgisi kendiliğinden oluşur."""
    HC, HR = Vector(hacim[0]), hacim[1]

    def nokta(az, el):
        a, e = math.radians(az), math.radians(el)
        d = Vector((math.sin(a) * math.cos(e) * HR[0], math.sin(e) * HR[1], math.cos(a) * math.cos(e) * HR[2]))
        y = HC.y + d.y * gom
        H = sinir(abs(((az + 180) % 360) - 180))
        m = 1 - _ss(H - gecis[0], H + gecis[1], y)
        return HC + d * (gom * (1 - m) + gom * ic * m)
    bm = bmesh.new()
    rings = [[nokta(-180 + 360 * i / seg, -90 + 180 * j / halka) for i in range(seg)] for j in range(1, halka)]
    vv = [_ize(r, bm) for r in rings]
    for k in range(len(vv) - 1):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((vv[k][i], vv[k][j], vv[k + 1][j], vv[k + 1][i]))
    ma, mu = bm.verts.new(G(nokta(0, -90))), bm.verts.new(G(nokta(0, 90)))
    for i in range(seg):
        j = (i + 1) % seg
        bm.faces.new((vv[0][j], vv[0][i], ma))
        bm.faces.new((vv[-1][i], vv[-1][j], mu))
    return nesne(ad, bm, mat, eklem, aci=80, **kw)


def cizgi_ara(noktalar):
    """[(x, y), ...] kırık çizgisinden doğrusal ara değer işlevi (saç çizgisi için)."""
    def f(x):
        if x <= noktalar[0][0]:
            return noktalar[0][1]
        for (x0, y0), (x1, y1) in zip(noktalar, noktalar[1:]):
            if x <= x1:
                return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
        return noktalar[-1][1]
    return f


def sac_zarf(nesneler, ad, voksel=0.9, yumusat=(0.6, 6), hedef=1600, iceri=0.0):
    """Perçemlerin kopyasından tek, yumuşak zarf: voksel yeniden örgü + yumuşatma + azaltma; iceri > 0 ise normal boyunca içe alınır.
    Dönüş: bağımsız nesne (hiçbir parça listesinde değil; çağıran ekler ya da kontur kaynağı yapar)."""
    kop = []
    for o in nesneler:
        c = o.copy()
        c.data = o.data.copy()
        bpy.context.collection.objects.link(c)
        kop.append(c)
    z = A._birlestir(kop, ad)
    bpy.context.view_layer.objects.active = z
    rm = z.modifiers.new('rm', 'REMESH')
    rm.mode = 'VOXEL'
    rm.voxel_size = voksel
    bpy.ops.object.modifier_apply(modifier=rm.name)
    if yumusat:
        sm = z.modifiers.new('sm', 'SMOOTH')
        sm.factor, sm.iterations = yumusat
        bpy.ops.object.modifier_apply(modifier=sm.name)
    bm = bmesh.new()
    bm.from_mesh(z.data)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    nf = len(bm.faces)
    bm.to_mesh(z.data)
    bm.free()
    if nf > hedef:
        dc = z.modifiers.new('dc', 'DECIMATE')
        dc.ratio = hedef / nf
        bpy.ops.object.modifier_apply(modifier=dc.name)
    if iceri:
        A._yumusak(z.data, 80)
        dm = z.modifiers.new('ic', 'DISPLACE')
        dm.strength = -iceri
        dm.mid_level = 0.0
        dm.direction = 'NORMAL'
        bpy.ops.object.modifier_apply(modifier=dm.name)
    A._yumusak(z.data, 60)
    return z


def parcaya_ekle(o, eklem, kontur=True):
    """Bağımsız nesneyi (sac_zarf çıktısı) eklemin parça listesine ekler."""
    e = A._eklem[eklem]
    o.parent = e
    o.matrix_parent_inverse = e.matrix_world.inverted()
    A._parca[eklem].append((o, kontur))
    return o


# ---------------------------------------------------------------- el
def el(eklem, yon, bilek, mat='ten', avuc_boy=4.4, avuc_en=4.3, avuc_kalin=2.0, parmak_boy=(3.6, 4.0, 3.8, 3.1),
       parmak_r=(0.6, 0.63, 0.6, 0.52), kivrim=(0.22, 0.36, 0.30), bas_parmak=3.2, yay=0.06):
    """Açık, rahat el: avuç gövdeye (-yon X) bakar, parmaklar aşağı; işaret parmağı önde (+Z), başparmak önde ayrı.
    bilek: bilek eklemi oyun konumu. Dönüş: avuç merkezi (silah tutamağı için)."""
    B = Vector(bilek)
    ic = Vector((-yon, 0, 0))            # avuç yönü
    # avuç: süperelips halkalarla yassı kütle (bilekte dar, boğumda geniş)
    halk = []
    for k, (dy, en, kal) in enumerate(((0.3, 0.70, 0.85), (-0.6, 0.86, 0.95), (-1.8, 0.98, 1.0), (-3.0, 1.0, 0.96),
                                      (-avuc_boy + 0.25, 0.94, 0.86), (-avuc_boy - 0.15, 0.80, 0.66))):
        cx = B.x - yon * 0.1 * k / 5
        halk.append(A.kesit((cx, B.y + dy, B.z + 0.15), avuc_kalin * 0.5 * kal, avuc_en * 0.5 * en, 3.0, u=(1, 0, 0), v=(0, 0, 1)))
    A.loft('avuc', halk, mat, eklem, seg=14)
    # başparmak kökü (tenar kası)
    A.kure('tenar', B + Vector((-yon * 0.45, -1.5, avuc_en * 0.30)), (0.85, 1.5, 0.9), mat, eklem, seg=10, halka_sayi=7, kontur=False)
    zler = (avuc_en * 0.36, avuc_en * 0.12, -avuc_en * 0.12, -avuc_en * 0.35)
    y0 = B.y - avuc_boy + 0.35
    for i, (zc, boy, r) in enumerate(zip(zler, parmak_boy, parmak_r)):
        p = Vector((B.x - yon * 0.05, y0, B.z + 0.15 + zc))
        d = Vector((0, -1, (i - 1.5) * -yay * 0.8))          # işaret öne, serçe arkaya hafif açılır
        d.normalize()
        pts = [p - d * 0.6, p.copy()]
        parca = (0.42, 0.32, 0.26)
        for kv, pr in zip(kivrim, parca):
            ax = Vector((0, 0, -yon))                  # avuca (-yon X) doğru bükme ekseni
            d = Matrix.Rotation(kv, 3, ax) @ d
            p = p + d * boy * pr
            pts.append(p.copy())

        def rf(t, r=r):
            bog = 1 + 0.09 * (math.exp(-((t - 0.40) / 0.06) ** 2) + math.exp(-((t - 0.70) / 0.06) ** 2))
            uc = math.sqrt(max(0.0, 1 - ((t - 0.80) / 0.20) ** 2)) if t > 0.80 else 1.0
            return r * (1 - 0.14 * t) * bog * max(uc, 0.25)
        tup2('parmak', pts, rf, mat, eklem, yan_f=lambda p, t: (0, 0, 1), genis=1.0, yassi=0.92, n=9, kenar=7, kontur=False)
    # başparmak: avucun ön-iç yanından öne-aşağı, uçta avuca kıvrık
    p0 = B + Vector((-yon * 0.35, -1.1, avuc_en * 0.38))
    pts = [p0, p0 + Vector((-yon * 0.25, -0.9, 0.95)), p0 + Vector((-yon * 0.55, -1.9, 1.55)),
           p0 + Vector((-yon * 0.95, -2.75, 1.70)), p0 + Vector((-yon * 1.25, -bas_parmak, 1.55))]
    def rf_b(t):
        uc = math.sqrt(max(0.0, 1 - ((t - 0.82) / 0.18) ** 2)) if t > 0.82 else 1.0
        return 0.66 * (1 - 0.18 * t) * max(0.3, uc)
    tup2('bas_parmak', pts, rf_b, mat, eklem, yan_f=lambda p, t: (1, 0, 0), yassi=0.9, n=9, kenar=7, kontur=False)
    return B + Vector((-yon * 0.2, -avuc_boy * 0.55, 0.3))
