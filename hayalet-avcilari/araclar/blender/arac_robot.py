"""Hayalet Avcıları TR04: yürüyen robot (araç) 3D modeli. ChatGPT tasarımı gorsel/hamblender/TR04.png'ye göre: tombul, neşeli oyuncak robot.
Kırmızı yuvarlak gövde, beyaz halkalı camgöbeği cam kubbe içinde gri-mavi koltuk, beyaz omuz küreleri, iri kırmızı-beyaz perçinli yumruklar,
koyu gri eklemli bacaklar, kırmızı-beyaz perçinli ayaklar, önde sarı farlar ve üç yuvalı beyaz ızgara, sırtta gri havalandırma kutusu ve
halkalı arka kapak (altın halka).
Kaynak betik; çıktı www/model/arac-robot.glb (<= 600 KB, <= ~25.000 üçgen). Yardımcılar araclar/blender/arac_ortak.py'de.

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/arac_robot.py
Koordinat (Blender): önü +X, sol +Y, yukarı +Z; boy ~58 (kubbe tepesi), en ~62 (yumruklar), derinlik ~40. glTF'ye Y-yukarı yazılır.
Düğümler:
  robot           kök
    govde_*       gövde (kırmızı, beyaz halka/omuz/ızgara, cam, koltuk, havalandırma, kapak) + kontur_govde
    bacak_s/_d    DÖNER (kalçadan, pivot (0, ±11, 25); X-Y düzleminde yürüyüş için glTF Z ekseni etrafında): bacak boruları + eklem
      ayak_s/_d     bacağın altında (bilek pivotu (0, ±11, 11,5)); kırmızı-beyaz ayak
    kol_s/_d      DÖNER (omuzdan, pivot (0, ±19,5, 37)): gri kol tüpü + dirsek
      silah         (yalnız sağ kol, kol_d altında) sağ YUMRUK; 'namlu_ucu' yumruğun önü, 'isik_yumruk'
    isik_far_s/d  boş nesneler (sarı farlar)
Kontur: ters kabuk ('kontur' malzemesi). Doku resmi yok: bütün renkler malzemeyle. Tekerlek yok.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ortak as O  # noqa: E402
import arac_ortak as A  # noqa: E402
from arac_ortak import Kova, M, Z2X, Z2Y, yon_don, bos, ebeveyn  # noqa: E402

CIKTI = os.path.join(O.MODEL_KLASOR, 'arac-robot.glb')

BZ = 33.0                      # gövde merkezi z
BR = (15.4, 16.6, 12.8)        # gövde elipsoid yarıçapları
HIP = (0.0, 11.0, 25.5)        # kalça (sol); sağ y eksi
ANKLE_Z = 11.6
BX = 2.5                       # gövde (kubbe, halka, havalandırma) kalçaya göre öne kayık
SHO = (2.5, 17.8, 36.0)        # omuz (sol)
FIST = (16.5, 20.8, 21.5)      # yumruk merkezi (sol)


def malzemeler():
    return {
        'kirmizi': O.malzeme('kirmizi', '#e0301f', 0.34),
        'beyaz': O.malzeme('beyaz', '#efefeb', 0.38),
        'gri_koyu': O.malzeme('gri_koyu', '#3f3d46', 0.5),
        'gri': O.malzeme('gri', '#7a7983', 0.42, 0.3),
        'gri_kutu': O.malzeme('gri_kutu', '#5b5a62', 0.45),
        'metal': O.malzeme('metal', '#c6c6cf', 0.35, 0.5),
        'altin': O.malzeme('altin', '#f0b81c', 0.3, 0.4),
        'koyu': O.malzeme('koyu', '#17141b', 0.7),
        'koltuk': O.malzeme('koltuk', '#3d6a7e', 0.55),
        'sari': O.malzeme('sari', '#fde047', 0.2, 0.0, isik='#fde047', isik_guc=2.0),
        'cam': O.malzeme('cam', '#2fd5dc', 0.08, 0.0, isik='#22d3ee', isik_guc=0.25, alfa=0.55),
    }


def elips_yuz(c, r, yon):
    """Elipsoid yüzeyinde yon doğrultusundaki nokta ve dış normal."""
    d = Vector(yon).normalized()
    k = 1.0 / math.sqrt((d.x / r[0]) ** 2 + (d.y / r[1]) ** 2 + (d.z / r[2]) ** 2)
    p = Vector(c) + Vector((d.x * k, d.y * k, d.z * k))
    n = Vector(((p.x - c[0]) / r[0] ** 2, (p.y - c[1]) / r[1] ** 2, (p.z - c[2]) / r[2] ** 2)).normalized()
    return p, n


def govde(K, mz):
    g = 'govde'
    kir, bey, gk, gri, kut, metal, alt, koyu = (mz[k] for k in ('kirmizi', 'beyaz', 'gri_koyu', 'gri', 'gri_kutu', 'metal', 'altin', 'koyu'))
    C = (0, 0, BZ)
    K.kure(g, C, 1.0, kir, BR, 24, 13, kontur=0.5)                       # ana gövde (tombul elipsoid)
    K.kure(g, (0, 0, BZ - 3.5), 1.0, kir, (15.4, 15.0, 10.2), 20, 10)     # alt şişkinlik

    K.kure(g, (0, 0, 20.0), 1.0, mz['gri_koyu'], (8.2, 9.6, 6.2), 16, 8)          # leğen (bacak arası)
    # ---- beyaz halka (kubbe tabanı)
    K.donel(g, A.yuv_profil(10.6, 15.6, BZ + 11.0, BZ + 14.3, 1.45, 2), bey, M((2.0, 0, 0)), 28, True, 0.5)
    for k in range(9):
        a = math.radians(20 + 40 * k)
        K.civata(g, (2.0 + 13.2 * math.cos(a), 13.2 * math.sin(a), BZ + 14.3), (0, 0, 1), metal, 0.8, 0.6, 6)
    # ---- cam kubbe (yarı saydam) + koltuk
    K.kubbe(g, (2.0, 0, BZ + 13.2), (0, 0, 0), 11.2, 12.0, mz['cam'], 24, 6, 1.0)
    zt = BZ + 14.0
    K.kutu(g, (8.2, 11.4, 3.6), (0.8, 0, zt + 1.8), mz['koltuk'], 1.6, seg=4)         # oturak
    K.kutu(g, (3.6, 11.4, 9.5), (-3.6, 0, zt + 5.4), mz['koltuk'], 1.7, seg=4)          # sırt
    for sy in (1, -1):
        K.kutu(g, (8.0, 2.6, 4.6), (1.0, sy * 5.6, zt + 5.0), mz['koltuk'], 1.1, seg=3)  # kol dayama

    # ---- sarı farlar (beyaz halkalı)
    for sy in (1, -1):
        p, n = elips_yuz(C, BR, (1.0, sy * 0.96, 0.40))
        K.tor(g, tuple(p - n * 0.3), yon_don(n), 3.1, 0.95, bey, 16, 6)
        K.kubbe(g, tuple(p - n * 0.8), yon_don(n), 3.2, 2.3, mz['sari'], 16, 5, 0.6)

    # ---- ön ızgara: beyaz yuvarlak plaka + 3 yuva
    gz = 29.6
    K.kure(g, (14.6, 0, gz), 1.0, bey, (3.6, 9.0, 4.6), 16, 8, kontur=0.3)
    for dy in (-3.4, 0, 3.4):
        K.kutu(g, (0.8, 1.5, 4.0), (18.0, dy, gz), koyu, 0.6, seg=2)

    # ---- sırt: gri havalandırma kutusu (3 yuva) ve arka kapak
    K.kutu(g, (8.0, 12.4, 9.0), (-15.2, 0, BZ + 9.6), kut, 2.8, seg=4, kontur=0.4)
    K.kutu(g, (8.6, 6.0, 3.0), (-15.2, 0, BZ + 14.6), kut, 1.2, seg=3)
    for dz in (-2.6, 0.0, 2.6):
        K.kutu(g, (0.9, 8.6, 1.3), (-19.0, 0, BZ + 9.6 + dz), koyu, 0.4, seg=2)
    hz = 28.4
    K.halka_x(g, -15.9, -13.2, 5.2, 8.4, bey, (0, hz), 1.0, 0.4, 26)
    K.silindir_x(g, -15.2, -12.6, 5.4, kir, (0, hz), 0.8, None, 22)
    K.tor(g, (-15.5, 0, hz), Z2X, 2.3, 0.55, alt, 16, 6)
    K.kutu(g, (1.2, 1.8, 1.6), (-14.8, 0, hz + 2.7), metal, 0.3, seg=1)
    for k in range(8):
        a = math.radians(22 + 45 * k)
        K.civata(g, (-15.9, 6.8 * math.cos(a), hz + 6.8 * math.sin(a)), (-1, 0, 0), metal, 0.7, 0.55, 6)

    # ---- omuz küreleri (beyaz, perçinli)
    for sy in (1, -1):
        c = (SHO[0] - 3.0, sy * SHO[1], SHO[2] + 0.5)
        r = (7.4, 6.4, 7.4)
        K.kure(g, c, 1.0, bey, r, 18, 10, kontur=0.45)
        for dz, dy in ((0.5, 0.2), (-0.5, -0.2)):
            pass
        for ang in (35, 90, 145):
            a = math.radians(ang)
            p, n = elips_yuz(c, r, (math.cos(a) * 0.5, sy * 0.8, math.sin(a)))
            K.civata(g, tuple(p), tuple(n), metal, 0.7, 0.55, 6)


def bacak(K, mz, sy):
    s = 's' if sy > 0 else 'd'
    g = f'bacak_{s}'
    gk, gri, metal = mz['gri_koyu'], mz['gri'], mz['metal']
    hy = sy * HIP[1]
    K.kure(g, (0, hy, HIP[2] - 0.5), 4.8, gk, seg=12, halka=8)             # kalça eklemi
    K.boru(g, [(0.5, hy, HIP[2] - 3), (0.3, hy, 17.0)], 3.4, gk, 0, 12, uc='duz', kontur=0.4)
    K.kure(g, (0.8, hy, 18.6), 4.2, gri, (1.0, 1.1, 0.9), 12, 8)                       # diz eklemi
    K.boru(g, [(0.3, hy, 17.0), (0.0, hy, ANKLE_Z + 1)], 3.0, gk, 0, 12, uc='duz')
    for ang in (20, 80, 140):
        a = math.radians(ang)
        K.civata(g, (0.8 + 3.6 * math.cos(a), hy + sy * 1.6, 18.6 + 3.2 * math.sin(a)), (math.cos(a), sy * 0.5, math.sin(a)), metal, 0.5, 0.4, 6)


def ayak(K, mz, sy):
    s = 's' if sy > 0 else 'd'
    g = f'ayak_{s}'
    kir, bey, gk, gri, metal = mz['kirmizi'], mz['beyaz'], mz['gri_koyu'], mz['gri'], mz['metal']
    hy = sy * HIP[1]
    K.kure(g, (0, hy, ANKLE_Z), 3.8, gk, seg=12, halka=8)                    # bilek
    K.kure(g, (1.0, hy, ANKLE_Z - 0.6), 4.5, gri, (1.0, 1.15, 0.8), 12, 8)
    # ayak gövdesi: şişkin kırmızı elipsoid + taban plakası + beyaz burun
    K.kure(g, (1.6, hy, 6.2), 1.0, kir, (11.2, 9.4, 5.6), 18, 10, kontur=0.5)
    K.kure(g, (1.2, hy, 2.2), 1.0, kir, (12.0, 10.2, 2.6), 20, 7)
    K.kure(g, (4.6, hy, 7.4), 1.0, bey, (9.2, 8.4, 5.2), 20, 11)
    for ang in (40, 90, 140):
        a = math.radians(ang)
        c, r = (4.6, hy, 7.4), (9.2, 8.4, 5.2)
        p, n = elips_yuz(c, r, (math.cos(a) * 0.9 + 0.35, math.sin(a) * 0.9 * (1 if ang != 90 else 0) * sy * -1 + 0.0, 0.7 if ang == 90 else 0.5))
        K.civata(g, tuple(p), tuple(n), metal, 0.75, 0.6, 6)
    for dy in (-5.0, 5.0):
        p, n = elips_yuz((4.6, hy, 7.4), (9.2, 8.4, 5.2), (0.7, dy / 8.4, 0.7))
        K.civata(g, tuple(p), tuple(n), metal, 0.75, 0.6, 6)
    p, n = elips_yuz((4.6, hy, 7.4), (9.2, 8.4, 5.2), (0.5, 0.0, 1.0))
    K.civata(g, tuple(p), tuple(n), metal, 0.75, 0.6, 6)


def kol(K, mz, sy):
    s = 's' if sy > 0 else 'd'
    g = f'kol_{s}'
    gk, gri = mz['gri_koyu'], mz['gri']
    sh = Vector((SHO[0], sy * SHO[1], SHO[2]))
    f = Vector((FIST[0], sy * FIST[1], FIST[2]))
    dirn = (f - sh).normalized()
    el = sh + (f - sh) * 0.45
    K.boru(g, [sh, f - dirn * 5.0], 3.2, gk, 0, 12, uc='duz', kontur=0.4)
    K.kure(g, tuple(el), 3.9, gri, seg=12, halka=8)


def yumruk(K, mz, sy, g):
    kir, bey, metal, gk = mz['kirmizi'], mz['beyaz'], mz['metal'], mz['gri_koyu']
    f = Vector((FIST[0], sy * FIST[1], FIST[2]))
    # kırmızı iri yumruk gövdesi (kolun yönünde uzun) + beyaz ön kapak + beyaz bilek halkası
    don = (0, math.radians(-14), math.radians(sy * -4))
    K.kure(g, tuple(f + Vector((-1.0, 0, 0))), 1.0, kir, (9.4, 8.0, 7.6), 20, 11, kontur=0.5, don=don)
    K.kure(g, tuple(f + Vector((4.6, 0, -0.4))), 1.0, bey, (6.0, 8.2, 7.6), 20, 11)
    K.kure(g, tuple(f + Vector((-6.0, 0, 3.2))), 1.0, bey, (3.2, 6.2, 6.0), 14, 8)       # bilek manşeti
    c, r = tuple(f + Vector((4.6, 0, -0.4))), (6.0, 8.2, 7.6)
    for ang in range(0, 360, 60):
        a = math.radians(ang + 30)
        p, n = elips_yuz(c, r, (0.55, 0.62 * math.cos(a), 0.62 * math.sin(a)))
        K.civata(g, tuple(p), tuple(n), metal, 0.8, 0.6, 6)
    p, n = elips_yuz(c, r, (1, 0, 0))
    K.civata(g, tuple(p), tuple(n), metal, 0.9, 0.7, 6)


def kur():
    O.sifirla()
    mz = malzemeler()
    K = Kova()
    kok = bos('robot', (0, 0, 0))

    govde(K, mz)
    for sy in (1, -1):
        bacak(K, mz, sy)
        ayak(K, mz, sy)
        kol(K, mz, sy)
        yumruk(K, mz, sy, 'kol_s' if sy > 0 else 'silah')

    def topla(g):
        return K.nesneler(g, g + '_'), K.konturlar(g, 'kontur_' + g)
    p_govde, k_govde = topla('govde')
    for o in p_govde + k_govde:
        o.location.x += BX
    ebeveyn(p_govde + k_govde, kok)

    for sy in (1, -1):
        s = 's' if sy > 0 else 'd'
        bac = bos(f'bacak_{s}', (HIP[0], sy * HIP[1], HIP[2]))
        ayk = bos(f'ayak_{s}', (0.0, sy * HIP[1], ANKLE_Z))
        pb, kb = topla(f'bacak_{s}')
        pa, ka = topla(f'ayak_{s}')
        ebeveyn(pb + kb + [ayk], bac)
        ebeveyn(pa + ka, ayk)
        ebeveyn([bac], kok)
        kl = bos(f'kol_{s}', (SHO[0], sy * SHO[1], SHO[2]))
        pk, kk = topla(f'kol_{s}')
        if sy > 0:
            ebeveyn(pk + kk, kl)
        else:
            sil = bos('silah', (SHO[0], sy * SHO[1], SHO[2]))
            ps, ks = topla('silah')
            nu = bos('namlu_ucu', (FIST[0] + 10.8, sy * FIST[1], FIST[2] - 0.4))
            il = bos('isik_yumruk', (FIST[0] + 9.0, sy * FIST[1], FIST[2] - 0.4))
            ebeveyn(ps + ks + [nu, il], sil)
            ebeveyn(pk + kk + [sil], kl)
        ebeveyn([kl], kok)

    isikler = [bos('isik_far_s', (11.4 + BX, 12.2, 38.0)), bos('isik_far_d', (11.4 + BX, -12.2, 38.0))]
    ebeveyn(isikler, kok)
    return kok


kur()
A.disa_aktar(CIKTI, 'robot')
