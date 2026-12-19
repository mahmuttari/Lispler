"""Hayalet Avcıları TR05: hoverkraft (araç) 3D modeli. ChatGPT tasarımı gorsel/hamblender/TR05.png'ye göre: neşeli, tombul oyuncak hoverkraft.
Camgöbeği gövde, turuncu kenar şeridi (tampon) ve kokpit kenarı, koyu teal paneller (perçinli, yuvalı), yarı saydam cam kokpit içinde gri
koltuk, tepede sarı lamba, arkada turuncu kafesli büyük pervane (gri kanatlar, turuncu kollar ve göbek), iki koyu teal kanatçık, altında
koyu gri dilimli şişme etek, önde sarı farlar, koyu teal ızgara ve turuncu döner su topu (cam su haznesi).
Kaynak betik; çıktı www/model/arac-hover.glb (<= 600 KB, <= ~25.000 üçgen). Yardımcılar araclar/blender/arac_ortak.py'de.

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/arac_hover.py
Koordinat (Blender): önü +X, sol +Y, yukarı +Z; boy ~52 (su topu ve kafes ile), en ~37, yükseklik ~38,5 (lamba ile). glTF'ye Y-yukarı yazılır.
Düğümler:
  hover           kök
    govde_*       gövde (teal gövde, turuncu şeritler, cam, koltuk, kafes, kanatçıklar, ızgara) + kontur_govde
    etek          koyu gri şişme etek (pivot (0,0,4); hafif salınım için ayrı düğüm) + kontur_etek
    pervane       DÖNER (glTF X ekseni etrafında; pivot (-17,2 ; 0 ; 25,3)): gri kanatlar + turuncu göbek
    silah         DÖNER: pivot (20,5 ; 0 ; 18,3) su topu bağlantısı; cam hazne, turuncu delikli döner baş, 'namlu_ucu' ve 'isik_su'
    isik_far_s/d, isik_tepe   boş nesneler (farlar, tepe lambası)
Kontur: ters kabuk ('kontur' malzemesi). Doku resmi yok: bütün renkler malzemeyle. Tekerlek yok.
"""
import math
import os
import sys

import bpy
from mathutils import Euler, Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ortak as O  # noqa: E402
import arac_ortak as A  # noqa: E402
from arac_ortak import Kova, Kutle, M, Z2X, Z2Y, yon_don, bos, ebeveyn, sgn  # noqa: E402

CIKTI = os.path.join(O.MODEL_KLASOR, 'arac-hover.glb')

CZ = 25.3                     # pervane / kafes ekseni yüksekliği
CX = -17.2                    # pervane merkezi x
CR = 11.2                     # kafes yarıçapı
PS = (20.5, 0.0, 18.3)        # su topu pivotu
DECK = 19.6


def malzemeler():
    return {
        'teal': O.malzeme('teal', '#25b8b3', 0.38),
        'teal_koyu': O.malzeme('teal_koyu', '#1d6670', 0.45),
        'turuncu': O.malzeme('turuncu', '#f5820f', 0.36),
        'etek': O.malzeme('etek', '#3f3c42', 0.7),
        'gri': O.malzeme('gri', '#7a7c84', 0.45, 0.2),
        'gri_koltuk': O.malzeme('gri_koltuk', '#5b5f69', 0.55),
        'metal': O.malzeme('metal', '#c6c6cf', 0.35, 0.5),
        'koyu': O.malzeme('koyu', '#17141b', 0.7),
        'sari': O.malzeme('sari', '#fde047', 0.2, 0.0, isik='#fde047', isik_guc=2.0),
        'cam': O.malzeme('cam', '#7edbe8', 0.06, 0.0, isik='#22d3ee', isik_guc=0.2, alfa=0.42),
        'hazne': O.malzeme('hazne', '#a6e6f2', 0.05, 0.0, alfa=0.5),
    }


def sup(a, b, n, t):
    c, s = math.cos(t), math.sin(t)
    return (a * sgn(c) * abs(c) ** (2 / n), b * sgn(s) * abs(s) ** (2 / n))


def cevre(a, b, n, N, x0=0.0):
    """Süper elips çevresinde yay uzunluğuna göre eşit aralıklı N nokta: [(x, y, teğet açısı)]."""
    M_ = 400
    P = [sup(a, b, n, 2 * math.pi * i / M_) for i in range(M_ + 1)]
    L = [0.0]
    for i in range(1, M_ + 1):
        L.append(L[-1] + math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
    sonuc = []
    j = 0
    for k in range(N):
        h = L[-1] * k / N
        while L[j + 1] < h:
            j += 1
        f = (h - L[j]) / (L[j + 1] - L[j])
        x = P[j][0] + (P[j + 1][0] - P[j][0]) * f
        y = P[j][1] + (P[j + 1][1] - P[j][1]) * f
        ta = math.atan2(P[j + 1][1] - P[j][1], P[j + 1][0] - P[j][0])
        sonuc.append((x0 + x, y, ta, L[-1] / N))
    return sonuc


HULL = Kutle([(8.6, -1.0, 21.2, 16.8, 3.0), (11.5, -1.0, 22.2, 17.6, 3.0), (15.5, -1.2, 21.4, 16.8, 2.9),
              (18.6, -1.8, 19.2, 15.0, 2.7), (DECK, -2.2, 17.6, 13.8, 2.5), (20.6, -2.6, 14.5, 10.8, 2.3)])
GLASS = Kutle([(DECK - 0.6, 1.4, 12.3, 11.3, 2.5), (24.0, 1.1, 12.0, 11.0, 2.5), (28.5, -0.2, 10.4, 9.2, 2.4),
               (32.2, -1.4, 7.4, 6.4, 2.2), (34.6, -1.8, 4.0, 3.4, 2.0), (35.6, -1.8, 1.6, 1.4, 2.0)])


def govde(K, mz):
    g = 'govde'
    tl, tk, tur, gri, koltuk, metal, koyu = (mz[k] for k in ('teal', 'teal_koyu', 'turuncu', 'gri', 'gri_koltuk', 'metal', 'koyu'))
    K.ekle(g, tl, HULL.bm(HULL.zler(2), 32), None, 0.6)

    # ---- turuncu tampon şeridi (kalın, tombul) ve kokpit kenarı
    pts = [Vector((HULL.nokta(2 * math.pi * k / 40, 10.6).x * 1.0, HULL.nokta(2 * math.pi * k / 40, 10.6).y, 10.6)) for k in range(40)]
    pts = [Vector((p.x * 1.0, p.y, 10.6)) for p in pts]
    K.boru(g, pts, 2.0, tur, 0, 10, kapali=True, kontur=0.4)
    tab = [Vector((GLASS.nokta(2 * math.pi * k / 36, DECK - 0.3).x, GLASS.nokta(2 * math.pi * k / 36, DECK - 0.3).y, DECK + 0.3)) for k in range(36)]
    K.boru(g, [p * Vector((1.07, 1.1, 1)) + Vector((0.0, 0.0, 0)) for p in tab], 1.25, tur, 0, 8, kapali=True)

    # ---- cam kokpit (yarı saydam) + koltuk
    K.ekle(g, mz['cam'], GLASS.bm(GLASS.zler(1), 32))
    K.kutu(g, (9.0, 10.0, 3.4), (1.5, 0, DECK + 2.2), koltuk, 1.5, seg=4)
    K.kutu(g, (4.0, 10.0, 11.0), (-3.4, 0, DECK + 6.8), koltuk, 1.7, don=(0, math.radians(-8), 0), seg=4)
    for sy in (1, -1):
        K.kutu(g, (8.0, 2.4, 5.0), (1.0, sy * 4.8, DECK + 5.0), koltuk, 1.0, seg=3)
    # ---- tepe lambası
    K.donel(g, A.yuv_profil(0, 3.3, 34.4, 36.2, 0.5, 2), tk, M((-1.8, 0, 0)), 16)
    K.kubbe(g, (-1.8, 0, 35.8), (0, 0, 0), 2.6, 2.5, mz['sari'], 14, 5, 0.4)

    # ---- yan koyu teal paneller (perçinli) ve yuvalar
    for sy in (1, -1):
        zc = 13.6
        K.kutu(g, (12.0, 1.4, 5.8), (2.5, sy * (HULL.yan(2.5, zc, 1).y + 0.0), zc), tk, 1.2, seg=3, kontur=0.3)
        for dx in (-2.5, 7.5):
            for dz in (-1.8, 1.8):
                K.civata(g, (dx - 0.0, sy * (HULL.yan(dx, zc, 1).y + 0.55), zc + dz), (0, sy, 0), metal, 0.6, 0.5, 6)
        for k, dz in enumerate((-1.6, 0.0, 1.6)):
            K.kutu(g, (4.4, 0.7, 0.8), (-10.5, sy * (HULL.yan(-10.5, 14.8, 1).y + 0.2), 14.8 + dz), tk, 0.3, seg=1)
        # üst güverte paneli (koyu teal) ve perçinler
        K.kutu(g, (7.5, 1.6, 2.6), (12.5, sy * 9.8, 18.6), tk, 0.8, don=(0, math.radians(-6), math.radians(sy * 18)), seg=2)

    # ---- sarı farlar (koyu teal halkalı) ve ızgara
    for sy in (1, -1):
        p = HULL.on(sy * 8.3, 14.6, 1)
        n = Vector((1.0, sy * 0.45, 0.0)).normalized()
        K.tor(g, tuple(p - n * 0.2), yon_don(n), 2.7, 0.8, tk, 14, 6)
        K.kubbe(g, tuple(p - n * 0.8), yon_don(n), 2.6, 2.0, mz['sari'], 14, 5, 0.6)
    K.kutu(g, (3.4, 14.8, 4.0), (21.0, 0, 10.0), tk, 1.4, seg=3, kontur=0.3)
    for dy in (-3.4, 0.0, 3.4):
        K.kutu(g, (0.8, 1.5, 2.2), (22.7, dy, 10.0), koyu, 0.5, seg=2)

    # ---- kanatçıklar (koyu teal boynuz): yukarı ve geriye süpürülmüş
    for sy in (1, -1):
        pts = []
        for (x, y, z, t) in ((-9.5, 8.2, 26.0, 1.2), (-23.0, 9.2, 25.0, 1.2), (-15.0, 10.6, 33.0, 1.1), (-23.6, 12.6, 40.8, 0.7)):
            pts += [(x, sy * (y - t), z), (x, sy * (y + t), z)]
        K.yuzeyli(g, pts, tk, None, 0.3, 0.6)
    # ---- kafes: halkalar, boyuna çubuklar, arka kollar, göbek
    xs = (CX + 6.2, CX - 6.3)
    for x in xs:
        K.tor(g, (x, 0, CZ), Z2X, CR, 1.35, tur, 32, 8, kontur=0.4)
    for x in (CX + 0.2, CX - 3.2):
        K.tor(g, (x, 0, CZ), Z2X, CR - 0.2, 0.85, tur, 28, 6)
    for k in range(10):
        a = 2 * math.pi * (k + 0.5) / 10
        K.boru(g, [(xs[0], (CR) * math.cos(a), CZ + CR * math.sin(a)), (xs[1], CR * math.cos(a), CZ + CR * math.sin(a))], 0.95, tur, 0, 8, uc='duz')
    xr = xs[1] - 0.3
    for k in range(8):
        a = 2 * math.pi * k / 8 + math.pi / 8
        K.boru(g, [(xr, 3.5 * math.cos(a), CZ + 3.5 * math.sin(a)), (xr, (CR - 0.4) * math.cos(a), CZ + (CR - 0.4) * math.sin(a))], 0.85, tur, 0, 8, uc='duz')
    K.silindir_x(g, xr - 1.6, xr + 0.7, 4.3, tur, (0, CZ), 0.8, 0.4, 22)
    # kafesin gövdeye bağlandığı kalın taban (turuncu tombul blok yok; teal kaide)
    K.kutu(g, (8.0, 15.5, 4.2), (CX - 0.5, 0, 18.0), tl, 1.8, seg=3)


def etek(K, mz):
    g = 'etek'
    m = mz['etek']
    for x, y, ta, sp in cevre(19.2, 14.9, 2.8, 24, 0.0):
        K.kure(g, (x, y, 4.5), 1.0, m, (sp * 0.62, 4.5, 4.7), 10, 8, kontur=None, don=(0, 0, ta))
    fill = Kutle([(0.5, 0, 18.6, 14.2, 3.0), (4.5, 0, 21.3, 16.8, 2.8), (8.4, 0, 20.8, 16.2, 3.0)])
    K.ekle(g, m, fill.bm(fill.zler(1), 32), None, 0.5)


def pervane(K, mz):
    g = 'pervane'
    gri, tur = mz['gri'], mz['turuncu']
    px = CX + 0.5
    K.silindir_x(g, px - 1.8, px + 1.8, 3.1, tur, (0, CZ), 0.8, None, 16)
    n = 7
    for k in range(n):
        th = 2 * math.pi * k / n
        q = Quaternion((1, 0, 0), th) @ Euler((0, 0, math.radians(24)), 'XYZ').to_quaternion()
        r0 = 6.6
        yer = (px, -math.sin(th) * r0, CZ + math.cos(th) * r0)
        K.kure(g, yer, 1.0, gri, (0.9, 3.5, 7.0), 12, 8, don=q)


def silah(K, mz):
    g = 'silah'
    tk, tur, hz, koyu, metal = mz['teal_koyu'], mz['turuncu'], mz['hazne'], mz['koyu'], mz['metal']
    px, py, pz = PS
    K.silindir_x(g, px - 1.4, px + 1.6, 3.7, tk, (py, pz), 0.9, 0.3, 16)
    K.kure(g, (px + 3.4, py, pz), 3.3, hz, (1.0, 1.0, 1.0), 16, 10)
    K.silindir_x(g, px + 6.0, px + 8.2, 3.5, tur, (py, pz), 0.8, 0.4, 18)
    K.silindir_x(g, px + 5.4, px + 6.1, 2.2, metal, (py, pz), 0.2, None, 12)
    for k in range(6):
        a = 2 * math.pi * k / 6
        K.silindir_x(g, px + 8.0, px + 8.5, 0.82, koyu, (py + 2.0 * math.cos(a), pz + 2.0 * math.sin(a)), 0.1, None, 8)
    K.silindir_x(g, px + 8.0, px + 8.5, 0.82, koyu, (py, pz), 0.1, None, 8)


def kur():
    O.sifirla()
    mz = malzemeler()
    K = Kova()
    kok = bos('hover', (0, 0, 0))
    govde(K, mz)
    etek(K, mz)
    pervane(K, mz)
    silah(K, mz)

    pg, kg = K.nesneler('govde', 'govde_'), K.konturlar('govde', 'kontur_govde')
    pe, ke = K.nesneler('etek', 'etek_'), K.konturlar('etek', 'kontur_etek')
    pp = K.nesneler('pervane', 'pervane_')
    ps, ks = K.nesneler('silah', 'silah_'), K.konturlar('silah', 'kontur_silah')

    et = bos('etek', (0, 0, 4.0))
    pv = bos('pervane', (CX + 0.5, 0, CZ))
    si = bos('silah', PS)
    nu = bos('namlu_ucu', (PS[0] + 9.2, 0, PS[2]))
    isu = bos('isik_su', (PS[0] + 3.4, 0, PS[2]))
    isikler = [bos('isik_far_s', (HULL.on(8.3, 14.6, 1).x + 0.5, 8.3, 14.6)), bos('isik_far_d', (HULL.on(8.3, 14.6, 1).x + 0.5, -8.3, 14.6)),
               bos('isik_tepe', (-1.8, 0, 38.5))]
    ebeveyn(pg + kg + isikler, kok)
    ebeveyn(pe + ke, et)
    ebeveyn(pp, pv)
    ebeveyn(ps + ks + [nu, isu], si)
    ebeveyn([et, pv, si], kok)
    return kok


kur()
A.disa_aktar(CIKTI, 'hover')
