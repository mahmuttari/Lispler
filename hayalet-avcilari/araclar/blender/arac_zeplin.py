"""Hayalet Avcıları TR08: zeplin (araç) 3D modeli. ChatGPT tasarımı gorsel/hamblender/TR08.png'ye göre: neşeli, tombul oyuncak zeplin.
Krem-kırmızı dilimli balon (süper elips loft, dilimler malzeme: yüzler X konumuna göre ayrılır), burunda pirinç kapak, tepede sarı lamba ve pirinç taban,
arkada boyun halkası + kuyruk konisi, dört kırmızı kuyruk kanadı ve pirinç göbekli kırmızı kuyruk pervanesi, halatlarla asılı ahşap gondol (pirinç kuşaklar,
camgöbeği lombozlar, sarı ışıklar), iki yanda gri motor gövdeli gri pervaneler, altta gri kanca (balon buradan düşer).
Kaynak betik; çıktı www/model/arac-zeplin.glb (<= 600 KB, <= 25.000 üçgen). Yardımcılar araclar/blender/arac_ortak.py'de.

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/arac_zeplin.py
Koordinat (Blender): önü +X, sol +Y, yukarı +Z; kanca altı Z=0; boy ~62 (kuyruk dahil), en ~41 (motor pervaneleri dahil), yükseklik ~54,6 (lamba dahil).
Düğümler:
  zeplin              kök
    govde_*           balon (krem, kırmızı), pirinç parçalar, kuyruk, gondol, halatlar, lombozlar, ışıklar + kontur_govde
    pervane_s, pervane_d   DÖNER (glTF X ekseni = Blender X, önden arkaya): yan motor pervaneleri; pivotlar (-16,6 ; ±13,6 ; 10,8); gri kanatlar + pirinç göbek
    pervane_kuyruk    DÖNER: kuyruk pervanesi, pivot (-33,2 ; 0 ; 35,9); kırmızı kanatlar + pirinç göbek
    silah             kanca (gondol altı, balon buradan düşer), pivot (1,5 ; 0 ; 2,0); namlu_ucu hemen altında
    isik_far_s/d      gondol ön sarı ışıkları (boş nesneler)
Kontur: ters kabuk ('kontur' malzemesi). Doku resmi yok. Tekerlek yok (uçan araç).
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Euler, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ortak as O  # noqa: E402
import arac_ortak as A  # noqa: E402
from arac_ortak import Kova, M, Z2X, Z2Y, yon_don, bos, ebeveyn, sgn, egri  # noqa: E402

CIKTI = os.path.join(O.MODEL_KLASOR, 'arac-zeplin.glb')

BZ = 35.9                       # balon ekseni yüksekliği
PS = (-13.6, 16.4, 10.8)        # motor pervane pivotu (sol; sağ y ters)
PK = (-32.6, 0.0, BZ)           # kuyruk pervanesi
KANCA = (1.5, 0.0, 2.0)


def malzemeler():
    return {
        'kirmizi': O.malzeme('kirmizi', '#e5382a', 0.3),
        'krem': O.malzeme('krem', '#efe0c8', 0.35),
        'pirinc': O.malzeme('pirinc', '#e3a01c', 0.32, 0.5),
        'ahsap': O.malzeme('ahsap', '#8c4b1c', 0.55),
        'ahsap_koyu': O.malzeme('ahsap_koyu', '#5a2d10', 0.6),
        'gri': O.malzeme('gri', '#6c6e78', 0.45, 0.25),
        'gri_acik': O.malzeme('gri_acik', '#cfcfd4', 0.4),
        'cam': O.malzeme('cam', '#4cd2f0', 0.1, 0.0, isik='#22d3ee', isik_guc=0.5),
        'sari': O.malzeme('sari', '#fde047', 0.2, 0.0, isik='#fde047', isik_guc=2.0),
        'halat': O.malzeme('halat', '#9a6a35', 0.7),
        'metal': O.malzeme('metal', '#c8c8d0', 0.35, 0.5),
        'boyun': O.malzeme('boyun', '#e4d3b6', 0.4),
    }


BALON = [(26.8, 0, BZ, 0.8, 0.8, 2.0), (25.0, 0, BZ, 6.0, 4.9, 2.2), (22.0, 0, BZ, 10.2, 8.5, 2.2), (17.0, 0, BZ, 14.4, 11.9, 2.2),
         (10.0, 0, BZ, 16.9, 13.9, 2.2), (2.0, 0, BZ, 17.3, 14.2, 2.2), (-6.0, 0, BZ, 16.8, 13.8, 2.2), (-14.0, 0, BZ, 14.6, 12.0, 2.2),
         (-20.0, 0, BZ, 10.6, 8.7, 2.1), (-22.8, 0, BZ, 7.8, 6.4, 2.0)]
BALON = [(x, y, z, ry * 0.9, rz, n) for (x, y, z, ry, rz, n) in BALON]      # balon eni (Y) %10 dar: üstten paftadaki gibi inceltilmiş
BANT = [(18.2, 99.0, 'krem'), (5.4, 18.2, 'kirmizi'), (-5.9, 5.4, 'krem'), (-17.6, -5.9, 'kirmizi'), (-99.0, -17.6, 'krem')]
GOND = [(18.9, 0, 11.6, 1.5, 2.0, 2.0), (17.6, 0, 11.6, 7.0, 6.0, 2.4), (14.0, 0, 11.6, 9.4, 7.6, 2.6), (8.0, 0, 11.6, 10.2, 8.0, 2.6),
        (0.0, 0, 11.6, 10.3, 8.0, 2.6), (-8.0, 0, 11.6, 10.0, 7.8, 2.6), (-12.0, 0, 11.6, 8.5, 7.0, 2.5), (-13.3, 0, 11.6, 4.5, 4.8, 2.0)]


def _yuz_y(tablo, x, z):
    """Loft yüzeyi: (x, z) için +y (gondol / balon yan yüzü)."""
    ts = sorted(tablo)
    yc, zc = egri([(r[0], r[1]) for r in ts], x), egri([(r[0], r[2]) for r in ts], x)
    ry, rz, n = egri([(r[0], r[3]) for r in ts], x), egri([(r[0], r[4]) for r in ts], x), max(egri([(r[0], r[5]) for r in ts], x), 1.5)
    d = min(abs((z - zc) / rz), 0.9999)
    return yc + ry * (1 - d ** n) ** (1 / n)


def bolge(bm, aralik):
    """bm'in yüz merkezi x'i aralikta olan yüzlerini yeni bmesh olarak döndürür (kopya)."""
    b = bm.copy()
    sil = [f for f in b.faces if not (aralik[0] <= f.calc_center_median().x < aralik[1])]
    if sil:
        bmesh.ops.delete(b, geom=sil, context='FACES')
    bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
    return b


def serit(K, g, tablo, z, m, kalin=0.55, yuk=0.9, x0=-99, x1=99, nx=22, ofs=0.0):
    """Gondol yan yüzünü z yüksekliğinde dolanan ince kuşak (kapalı süpürme)."""
    xs = [t[0] for t in tablo]
    a, b = min(max(xs), x1) - 0.9, max(min(xs), x0) + 0.9
    yol = []
    for i in range(nx + 1):
        x = a + (b - a) * i / nx
        yol.append(Vector((x, _yuz_y(tablo, x, z) + ofs, z)))
    for i in range(nx - 1, 0, -1):
        x = a + (b - a) * i / nx
        yol.append(Vector((x, -(_yuz_y(tablo, x, z) + ofs), z)))
    prof = [(kalin * math.cos(2 * math.pi * j / 8), yuk * math.sin(2 * math.pi * j / 8)) for j in range(8)]
    K.sweep(g, prof, yol, m, None, Vector((0, 0, 1)), True)


def kanat_hull(K, g, m, pts, kalin_kok, kalin_uc, eksen='z', pah=0.8, kontur=None):
    """pts = [(u, v)] düzlem noktaları (u = x; v = z (eksen 'z': dikey kanat, kalınlık y) ya da y (eksen 'y': yatay kanat, kalınlık z)).
    Her nokta için iki yüzey noktası; kalınlık x'e göre kökten uca incelir."""
    xs = [p[0] for p in pts]
    xmax, xmin = max(xs), min(xs)
    N = []
    for u, v in pts:
        t = (xmax - u) / (xmax - xmin)
        k = kalin_kok + (kalin_uc - kalin_kok) * t
        for s in (1, -1):
            N.append((u, s * k, BZ + v) if eksen == 'z' else (u, v, BZ + s * k))
    K.yuzeyli(g, N, m, None, kontur, pah)


def govde(K, mz):
    g = 'govde'
    pirinc, ahsap, koyu, gri = mz['pirinc'], mz['ahsap'], mz['ahsap_koyu'], mz['gri']
    # ---- balon: dilimler
    tam = A.loft_x(BALON, 32, 1)
    ilk = True
    for lo, hi, ad in BANT:
        b = bolge(tam, (lo, hi))
        if ilk:
            K.ekle(g, mz[ad], b, None, 0.55, A.loft_x(BALON, 24, 0))
            ilk = False
        else:
            K.ekle(g, mz[ad], b)
    tam.free()
    # burun kapağı (pirinç): halka + kubbe
    K.kubbe(g, (22.2, 0, BZ), Z2X, 6.1, 4.8, pirinc, 22, 6, 0.8)
    K.tor(g, (22.4, 0, BZ), Z2X, 6.1, 0.85, pirinc, 22, 6)
    # tepe lambası: pirinç taban + sarı kubbe
    lx = -1.4
    zt = BZ + 14.2 * 0.995
    K.donel(g, A.yuv_profil(0, 5.5, zt - 1.6, zt + 0.6, 0.6, 2), pirinc, M((lx, 0, 0)), 28, False, 0.3)
    K.tor(g, (lx, 0, zt + 0.4), (0, 0, 0), 5.0, 0.5, pirinc, 22, 5)
    K.kubbe(g, (lx, 0, zt + 0.2), (0, 0, 0), 3.5, 3.5, mz['sari'], 16, 5, 0.4)
    for k in range(6):
        a = 2 * math.pi * k / 6
        K.civata(g, (lx + 4.4 * math.cos(a), 4.4 * math.sin(a), zt + 0.7), (0, 0, 1), mz['metal'], 0.5, 0.4, 5)

    # ---- boyun halkası ve kuyruk konisi, kanatlar
    K.silindir_x(g, -25.4, -22.4, 7.9, mz['boyun'], (0, BZ), 0.9, None, 28)
    cone = [(-25.3, 0, BZ, 5.8, 5.8, 2.0), (-28.5, 0, BZ, 4.7, 4.7, 2.0), (-31.2, 0, BZ, 3.7, 3.7, 2.0), (-33.0, 0, BZ, 2.6, 2.6, 2.0)]
    K.ekle(g, mz['boyun'], A.loft_x(cone, 16, 1), None)
    K.tor(g, (-22.9, 0, BZ), Z2X, 7.8, 0.75, pirinc, 22, 6)
    K.tor(g, (-30.1, 0, BZ), Z2X, 3.9, 0.7, pirinc, 16, 5)
    for k in range(10):
        a = 2 * math.pi * k / 10
        K.civata(g, (-24.3, 7.9 * math.cos(a) * 0.98, BZ + 7.9 * math.sin(a) * 0.98), (0.0, math.cos(a), math.sin(a)), mz['metal'], 0.45, 0.35, 5)
    dik = [(-19.6, 10.5), (-23.0, 13.0), (-28.4, 14.0), (-32.0, 13.8), (-32.6, 11.6), (-30.0, 7.6), (-27.8, 3.4), (-24.0, 1.2), (-21.0, 5.0)]
    kanat_hull(K, g, mz['kirmizi'], dik, 1.9, 0.9, 'z', 0.8, 0.4)
    kanat_hull(K, g, mz['kirmizi'], [(u, -v) for u, v in dik], 1.9, 0.9, 'z', 0.8, 0.4)
    yat = [(-20.6, 4.5), (-25.0, 9.5), (-30.0, 12.8), (-34.4, 14.0), (-34.9, 11.8), (-31.0, 7.0), (-27.0, 3.0), (-23.0, 1.0)]
    kanat_hull(K, g, mz['kirmizi'], yat, 2.2, 0.7, 'y', 0.6, 0.4)
    kanat_hull(K, g, mz['kirmizi'], [(u, -v) for u, v in yat], 2.2, 0.7, 'y', 0.6, 0.4)

    # ---- gondol
    K.ekle(g, mz['ahsap'], A.loft_x(GOND, 28, 1), None, 0.5, A.loft_x(GOND, 16, 0))
    K.ekle(g, pirinc, A.loft_x([(15.8, 0, 18.5, 3.0, 1.9, 3.0), (14.0, 0, 18.5, 8.6, 1.9, 3.0), (10.0, 0, 18.5, 11.0, 1.9, 3.0), (0.0, 0, 18.5, 11.4, 1.9, 3.0),
                                (-8.0, 0, 18.5, 11.2, 1.9, 3.0), (-11.6, 0, 18.5, 9.4, 1.9, 3.0), (-13.0, 0, 18.5, 4.0, 1.7, 3.0)], 20, 0), None)
    serit(K, g, GOND, 6.9, pirinc, 0.5, 0.65, ofs=0.15)
    serit(K, g, GOND, 9.4, koyu, 0.3, 0.3)
    serit(K, g, GOND, 14.2, koyu, 0.3, 0.3)
    # lombozlar (yan): pirinç halka + camgöbeği
    for sy in (1, -1):
        for x in (10.8, 3.7, -3.3):
            y = sy * _yuz_y(GOND, x, 12.5)
            n = Vector((0.15 * sgn(-x + 5) * 0, sy, 0.0))
            K.tor(g, (x, y, 12.5), yon_don(n), 2.55, 0.75, pirinc, 14, 5)
            K.kubbe(g, (x, y - sy * 0.3, 12.5), yon_don(n), 2.5, 1.3, mz['cam'], 14, 4, 0.6)
    # ön yüz: üç lomboz + iki sarı ışık, kuşak
    xf = 17.2
    for y, r in ((-7.4, 3.0), (0.0, 4.6), (7.4, 3.0)):
        K.tor(g, (xf - 0.4 + (0.0 if y else 0.5), y, 12.8), Z2X, r + 0.3, 0.8, pirinc, 14, 5)
        K.kubbe(g, (xf - 0.7 + (0.0 if y else 0.5), y, 12.8), Z2X, r, 1.4, mz['cam'], 14, 4, 0.6)
    for sy in (1, -1):
        K.tor(g, (xf - 0.5, sy * 6.8, 7.4), Z2X, 3.0, 0.85, pirinc, 14, 5)
        K.kubbe(g, (xf - 0.8, sy * 6.8, 7.4), Z2X, 2.9, 2.0, mz['sari'], 12, 4, 0.6)
        K.tor(g, (-12.0, sy * 5.4, 7.6), Z2X, 2.7, 0.8, pirinc, 14, 5)
        K.kubbe(g, (-12.3, sy * 5.4, 7.6), Quaternion((0, 1, 0), -math.pi / 2), 2.6, 2.0, mz['sari'], 12, 4, 0.6)
    K.kutu(g, (1.0, 10.5, 3.6), (-12.9, 0, 14.4), pirinc, 0.8, seg=2)
    # yan ışık (öne yakın, sarı)
    for sy in (1, -1):
        K.kure(g, (16.2, sy * 8.0, 9.0), 1.0, mz['sari'], (1.7, 1.7, 1.9), 12, 8)

    # ---- motorlar
    for sy in (1, -1):
        px, py, pz = PS[0] + 2.6, sy * PS[1], PS[2]
        K.silindir_x(g, -11.0, -1.6, 3.6, gri, (py, pz), 1.4, None, 18)
        K.silindir_x(g, -3.9, -1.6, 4.1, pirinc, (py, pz), 0.9, None, 18)
        K.silindir_x(g, -12.2, -10.6, 2.0, pirinc, (py, pz), 0.7, None, 14)
        K.boru(g, [(-6.0, sy * 9.0, pz), (-6.0, sy * 14.6, pz)], 1.9, gri, 0, 10, uc='duz')
        K.boru(g, [(-6.0, sy * 9.0, pz - 3.0), (-6.0, sy * 12.8, pz - 1.4)], 1.4, pirinc, 0, 8, uc='duz')

    # ---- halatlar
    for x in (9.2, -9.6):
        for sy in (1, -1):
            ya = sy * (_yuz_y(BALON, x, 25.6) - 0.8)
            yg = sy * 10.6
            K.boru(g, [(x, ya * 0.97, 25.4), (x, yg, 19.6)], 0.95, mz['halat'], 0, 8, uc='duz')
            K.tor(g, (x, ya, 25.8), (math.pi / 2, 0, 0), 1.75, 0.5, pirinc, 12, 5)
            K.tor(g, (x, yg, 19.6), (math.pi / 2, 0, 0), 1.75, 0.5, pirinc, 12, 5)


def pervaneler(K, mz):
    for sy, g in ((1, 'ps'), (-1, 'pd')):
        px, py, pz = PS[0], sy * PS[1], PS[2]
        K.kure(g, (px + 0.4, py, pz), 2.0, mz['pirinc'], (1.2, 1.0, 1.0), 14, 8)
        K.kubbe(g, (px - 1.2, py, pz), Quaternion((0, 1, 0), -math.pi / 2), 1.6, 1.8, mz['pirinc'], 14, 5, 0.2)
        for k in range(2):
            a = math.radians(90 + 180 * k)
            q = Quaternion((1, 0, 0), a) @ Euler((0, 0, math.pi / 2), 'XYZ').to_quaternion() @ Quaternion((1, 0, 0), math.radians(28))
            kan = [(1.5, 0, 0, 1.6, 0.7, 2.4), (3.0, 0, 0, 2.6, 0.85, 2.4), (6.2, 0, 0, 3.0, 0.85, 2.4), (8.2, 0, 0, 2.6, 0.75, 2.2), (9.2, 0, 0, 1.4, 0.55, 2.0)]
            K.ekle(g, mz['gri_acik'], A.loft_x(kan, 10, 1), M((px + 0.2, py, pz), q))


def kuyruk_pervane(K, mz):
    g = 'pk'
    x0, y0, z0 = PK
    K.kure(g, (x0 - 0.2, y0, z0), 2.5, mz['pirinc'], (1.2, 1.0, 1.0), 14, 8)
    for k in range(4):
        a = math.radians(45 + 90 * k)
        q = Quaternion((1, 0, 0), a) @ Euler((0, 0, math.pi / 2), 'XYZ').to_quaternion() @ Quaternion((1, 0, 0), math.radians(20))
        kan = [(1.5, 0, 0, 1.5, 0.7, 2.4), (3.0, 0, 0, 2.2, 0.9, 2.4), (6.0, 0, 0, 2.4, 0.9, 2.4), (8.0, 0, 0, 1.8, 0.7, 2.2), (8.8, 0, 0, 1.0, 0.5, 2.0)]
        K.ekle(g, mz['kirmizi'], A.loft_x(kan, 12, 1), M((x0 - 0.5, y0, z0), q))


def kanca(K, mz):
    g = 'silah'
    K.kutu(g, (11.0, 10.6, 3.8), KANCA, mz['gri'], 1.7, seg=4, kontur=0.4)
    K.kutu(g, (3.0, 0.9, 2.6), (KANCA[0], 5.4, KANCA[2] - 0.4), mz['pirinc'], 0.4, seg=1)
    K.kutu(g, (3.4, 1.0, 2.4), (KANCA[0], 0.0, KANCA[2] - 1.9), mz['pirinc'], 0.5, seg=2)
    K.kutu(g, (2.4, 0.6, 1.0), (KANCA[0], 0.0, KANCA[2] - 2.0), mz['gri'], 0.2, seg=1)


def kur():
    O.sifirla()
    mz = malzemeler()
    K = Kova()
    kok = bos('zeplin', (0, 0, 0))
    govde(K, mz)
    pervaneler(K, mz)
    kuyruk_pervane(K, mz)
    kanca(K, mz)

    pg, kg = K.nesneler('govde', 'govde_'), K.konturlar('govde', 'kontur_govde')
    pps, kps = K.nesneler('ps', 'pervane_s_'), K.konturlar('ps', 'kontur_pervane_s')
    ppd, kpd = K.nesneler('pd', 'pervane_d_'), K.konturlar('pd', 'kontur_pervane_d')
    pk, kk = K.nesneler('pk', 'pervane_kuyruk_'), K.konturlar('pk', 'kontur_pervane_kuyruk')
    ps, ks = K.nesneler('silah', 'silah_'), K.konturlar('silah', 'kontur_silah')

    pvs = bos('pervane_s', PS)
    pvd = bos('pervane_d', (PS[0], -PS[1], PS[2]))
    pvk = bos('pervane_kuyruk', PK)
    si = bos('silah', KANCA)
    nu = bos('namlu_ucu', (KANCA[0], 0, 0.2))
    fs = bos('isik_far_s', (17.2, 6.8, 7.4))
    fd = bos('isik_far_d', (17.2, -6.8, 7.4))
    ebeveyn(pg + kg + [fs, fd], kok)
    ebeveyn(pps + kps, pvs)
    ebeveyn(ppd + kpd, pvd)
    ebeveyn(pk + kk, pvk)
    ebeveyn(ps + ks + [nu], si)
    ebeveyn([pvs, pvd, pvk, si], kok)
    return kok


kur()
A.disa_aktar(CIKTI, 'zeplin')
