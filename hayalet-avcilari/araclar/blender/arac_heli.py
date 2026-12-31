"""Hayalet Avcıları TR07: helikopter (araç) 3D modeli. ChatGPT tasarımı gorsel/hamblender/TR07.png'ye göre: neşeli, tombul oyuncak helikopter.
Sarı tombul gövde, mavi kuşak ve şeritler, büyük cam kokpit içinde mavi koltuk (kokpit gövdeden Boolean ile oyulur, iç duvar koyu camgöbeği),
mavi perçinli yan kapaklar, yuvarlak lombozlar, kuyruk bumu + sarı-mavi dikey kuyruk ve gri dört kanatlı kuyruk pervanesi (turuncu göbek),
üstte mavi göbekli gri dört kanatlı ana rotor (açık gri uçlar), altta gri kızaklar, önde arama ışığı (camgöbeği) ve sarı farlar, arkada ızgara.
Kaynak betik; çıktı www/model/arac-heli.glb (<= 600 KB, <= 25.000 üçgen). Yardımcılar araclar/blender/arac_ortak.py'de.

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/arac_heli.py
Koordinat (Blender): önü +X, sol +Y, yukarı +Z; kızak tabanı Z=0; boy ~58 (kuyruk pervanesi dahil), en ~44 (rotor), yükseklik ~47.5. glTF'ye Y-yukarı yazılır.
Düğümler:
  heli                 kök
    govde_*            gövde (sarı, mavi, cam, koltuk, iç duvar, lombozlar, kuyruk, kızaklar, farlar, ızgara) + kontur_govde
    pervane            DÖNER: ana rotor, pivot (-2,5 ; 0 ; 43), dikey eksen (glTF Y); gri kanatlar + açık gri uçlar + mavi göbek (+ kontur_pervane)
    pervane_kuyruk     DÖNER: kuyruk rotoru, pivot (-34,4 ; 3,6 ; 24,7), yanal eksen (Blender Y = glTF -Z); gri kanatlar + turuncu göbek
    silah              arama ışığı (aşağı-öne bakar), pivot (16,2 ; 0 ; 8,4); namlu_ucu = mercek önü; isik_arama
    isik_far_s/d, isik_tepe yok; isik_far_s/d boş nesneler
Kontur: ters kabuk ('kontur' malzemesi). Doku resmi yok. Tekerlek yok (uçan araç).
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

CIKTI = os.path.join(O.MODEL_KLASOR, 'arac-heli.glb')

RX, RZ = -2.5, 43.0                 # ana rotor pivotu (x, z)
TH = (-34.4, 3.6, 24.7)             # kuyruk rotoru pivotu
SL = (16.2, 0.0, 8.4)               # arama ışığı pivotu
KABIN = ((7.5, 0.0, 24.5), (14.0, 17.5, 10.5))   # kokpit oyuğu: merkez, yarı eksenler


def malzemeler():
    return {
        'sari': O.malzeme('sari', '#f7b50a', 0.32),
        'mavi': O.malzeme('mavi', '#2a8ed4', 0.34),
        'koltuk': O.malzeme('koltuk', '#2f77b4', 0.55),
        'ic': O.malzeme('ic', '#25869f', 0.5),
        'cam': O.malzeme('cam', '#6fe0e8', 0.06, 0.0, isik='#22d3ee', isik_guc=0.25, alfa=0.42),
        'lomboz': O.malzeme('lomboz', '#4fd3da', 0.12, 0.0, isik='#22d3ee', isik_guc=0.35),
        'gri_koyu': O.malzeme('gri_koyu', '#4a454d', 0.45),
        'gri': O.malzeme('gri', '#625d68', 0.42),
        'gri_acik': O.malzeme('gri_acik', '#b3b1b6', 0.4),
        'metal': O.malzeme('metal', '#c8c8d0', 0.35, 0.5),
        'turuncu': O.malzeme('turuncu', '#f9841a', 0.36),
        'far': O.malzeme('far', '#fde65a', 0.2, 0.0, isik='#fde047', isik_guc=2.0),
        'isik': O.malzeme('isik', '#8ff6ff', 0.1, 0.0, isik='#22d3ee', isik_guc=3.0),
        'koyu': O.malzeme('koyu', '#17141b', 0.7),
    }


HULL = Kutle([(4.4, -3.5, 3.4, 2.8, 2.2), (5.8, -3.5, 5.5, 4.5, 2.4), (8.0, -3.5, 9.5, 7.8, 2.5), (11.0, -2.5, 13.0, 11.6, 2.6), (14.0, -0.5, 16.0, 13.9, 2.5), (18.0, 1.0, 17.6, 15.3, 2.5),
              (23.0, 1.5, 17.9, 16.4, 2.5), (28.0, 0.5, 16.0, 14.8, 2.5), (32.0, -1.5, 12.5, 11.5, 2.5),
              (36.2, -2.5, 7.6, 6.5, 2.3)])
BUM = [(-10.0, 0, 22.5, 12.0, 13.0, 2.4), (-14.0, 0, 23.6, 8.0, 8.8, 2.4), (-19.0, 0, 24.2, 5.2, 6.2, 2.4),
       (-26.0, 0, 24.4, 4.0, 4.6, 2.4), (-32.0, 0, 24.5, 3.3, 3.8, 2.4), (-35.4, 0, 24.6, 2.4, 2.8, 2.0)]
FIN = Kutle([(0.0, 0, 7.0, 2.9, 2.3), (5.0, 0, 6.2, 3.0, 2.3), (10.0, 0, 5.4, 3.0, 2.2), (17.0, 0, 4.8, 2.8, 2.1), (19.6, 0, 3.8, 2.3, 2.0)])
FIN_YER = (-28.4, 0.0, 21.0)
FIN_DON = Euler((0, math.radians(-33), 0), 'XYZ')


def bum_ry(x):
    return A.egri([(r[0], r[3]) for r in sorted(BUM)], x)


def govde(K, mz):
    g = 'govde'
    sari, mavi, koltuk, ic, gri_k, metal = (mz[k] for k in ('sari', 'mavi', 'koltuk', 'ic', 'gri_koyu', 'metal'))
    ct, (rx, ry, rz) = KABIN
    # ---- gövde + oyuk (Boolean): sarı yüzler govde, kesit duvarı iç (camgöbeği)
    govde_bm = HULL.bm(HULL.zler(1), 26)
    kont = govde_bm.copy()
    kesen = A.elipsoid_bm(ct, rx, ry, rz, 32, 20)
    a, b = A.bool_islem(govde_bm, kesen, 'DIFFERENCE')
    K.ekle(g, sari, a, None, 0.55, kont)
    K.ekle(g, ic, b)
    # çerçeve: gövdenin %4 şişkini ∩ oyuğun %8 büyüğü − oyuk; cam: gövdenin %3 şişkini ∩ oyuk (gövde biçimini izleyen yarı saydam kabuk)
    G = lambda: HULL.bm(HULL.zler(1), 26)
    sis = A.bm_olcekle(G(), (1.5, 0, 22.0), (1.04, 1.04, 1.0))
    c1 = A.elipsoid_bm(ct, rx * 1.08, ry * 1.08, rz * 1.08, 32, 20)
    kes_bm, _ = A.bool_islem(sis, c1, 'INTERSECT')
    cerc, _ = A.bool_islem(kes_bm, A.elipsoid_bm(ct, rx, ry, rz, 32, 20), 'DIFFERENCE')
    K.ekle(g, sari, cerc)
    cam_g = A.bm_olcekle(G(), (1.5, 0, 22.0), (1.03, 1.03, 1.0))
    cam, _ = A.bool_islem(cam_g, A.elipsoid_bm(ct, rx, ry, rz, 32, 20), 'INTERSECT')
    K.ekle(g, mz['cam'], cam)

    # ---- koltuk, konsol
    K.kutu(g, (8.5, 9.6, 3.6), (4.2, 0, 17.6), koltuk, 1.6, seg=4)
    K.kutu(g, (4.0, 9.6, 12.0), (-1.4, 0, 22.8), koltuk, 1.8, don=(0, math.radians(-7), 0), seg=4)
    for sy in (1, -1):
        K.kutu(g, (8.0, 2.2, 5.0), (4.0, sy * 4.9, 20.2), koltuk, 1.0, seg=3)
    K.kutu(g, (6.0, 9.0, 3.0), (12.5, 0, 16.9), mz['gri'], 1.2, seg=3)

    # ---- mavi kuşak (gövdeye oturan, arkaya doğru yükselen)
    yol = []
    for k in range(40):
        th = 2 * math.pi * k / 40
        z = 12.2
        for _ in range(4):
            x = HULL.nokta(th, z).x
            z = 12.2 + (17.0 - x) * 0.19
        p = HULL.nokta(th, z)
        yol.append(Vector((p.x, p.y, z)))
    prof = [(1.25 * math.cos(2 * math.pi * j / 10), 3.0 * math.sin(2 * math.pi * j / 10)) for j in range(10)]
    K.sweep(g, prof, yol, mavi, None, Vector((0, 0, 1)), True)

    # ---- ana rotor mili kovanı (sarı)
    K.donel(g, A.yuv_profil(0, 6.0, 34.4, 41.6, 2.4, 2), sari, M((RX, 0, 0)), 24, False, 0.45)
    K.donel(g, A.yuv_profil(4.3, 6.6, 36.4, 38.4, 0.8, 1), mz['sari'], M((RX, 0, 0)), 24, True)

    # ---- yan kapaklar (mavi, perçinli)
    for sy in (1, -1):
        f, ip = HULL.yan_f(-8.0, 23.5, sy)
        K.plaka(g, f, ip, 3.9, 4.9, 1.8, 1.0, mavi)
        for dx in (-2.3, 2.3):
            for dz in (-3.1, 3.1):
                p = HULL.yan(-8.0 + dx, 23.5 + dz, sy)
                K.civata(g, (p.x, p.y + sy * 0.95, p.z), (0, sy, 0), metal, 0.65, 0.55, 6)

    # ---- kuyruk bumu (loft) + lombozlar
    K.ekle(g, sari, A.loft_x(BUM, 24, 1), None, 0.5)
    for sy in (1, -1):
        for x in (-18.6, -25.3):
            y = sy * (bum_ry(x) * 0.93)
            n = Vector((0.0, sy, 0.0))
            K.tor(g, (x, y, 24.4), yon_don(n), 2.15, 0.62, mavi, 12, 6)
            K.kubbe(g, (x, y - sy * 0.35, 24.4), yon_don(n), 2.05, 1.0, mz['lomboz'], 12, 4, 0.6)

    # ---- dikey kuyruk (sarı) + mavi şerit
    mat = M(FIN_YER, FIN_DON.to_quaternion())
    K.ekle(g, sari, FIN.bm(FIN.zler(2), 28), mat, 0.45)
    zs = [10.2, 11.0, 11.8, 12.6, 13.4]
    bant = FIN.bm(zs, 28)
    A.bm_olcekle(bant, (0, 0, 11.8), (1.045, 1.06, 1.0))
    K.ekle(g, mavi, bant, mat)

    # ---- arka ızgara (koyu gri plaka, 3 yuva)
    f, ip = HULL.on_f(0.0, 13.2, -1)
    K.plaka(g, f, ip, 5.6, 3.7, 1.7, 0.9, gri_k)
    for dz in (-1.7, 0.0, 1.7):
        p = HULL.on(0.0, 13.2 + dz, -1)
        K.kutu(g, (0.9, 7.6, 0.95), (p.x - 1.0, 0, 13.2 + dz), mz['koyu'], 0.3, seg=2)

    # ---- sarı farlar
    for sy in (1, -1):
        p = HULL.on(sy * 8.3, 11.9, 1)
        n = Vector((1.0, sy * 0.4, 0.05)).normalized()
        K.tor(g, tuple(p - n * 0.2), yon_don(n), 2.7, 0.75, mz['gri_acik'], 14, 6)
        K.kubbe(g, tuple(p - n * 0.8), yon_don(n), 2.55, 2.0, mz['far'], 14, 5, 0.6)

    # ---- kızaklar (gri, tombul borular) ve bacaklar
    for sy in (1, -1):
        K.boru(g, [(14.4, sy * 13.0, 4.8), (11.4, sy * 13.0, 2.6), (-15.5, sy * 13.0, 2.6), (-18.4, sy * 13.0, 4.0)], 2.5, mz['gri_koyu'], 2.6, 10, kontur=0.4)
        for x in (5.4, -11.6):
            K.boru(g, [(x, sy * 6.2, 11.5), (x, sy * 12.7, 3.8)], 1.9, mz['gri_koyu'], 0, 10, kontur=0.35)


def pervane(K, mz):
    g = 'pervane'
    gri, acik, mavi = mz['gri'], mz['gri_acik'], mz['mavi']
    for k in range(4):
        a = math.radians(45 + 90 * k)
        dr = math.radians(2 if math.cos(a) > 0 else -9)        # ön çift aşağı sarkık, arka çift yatık: iki kat görünüm
        mat = M((RX, 0, RZ), Euler((0, 0, a), 'XYZ').to_quaternion() @ Euler((0, dr, 0), 'XYZ').to_quaternion())
        kan = [(2.0, 0, 0, 2.7, 1.4, 2.6), (5.0, 0, 0, 3.4, 1.55, 2.6), (19.5, 0, 0, 3.6, 1.55, 2.6), (22.4, 0, 0, 3.6, 1.55, 2.6)]
        K.ekle(g, gri, A.loft_x(kan, 12, 1), mat, 0.38)
        uc = [(22.0, 0, 0, 3.75, 1.65, 2.6), (24.2, 0, 0, 3.8, 1.65, 2.5), (26.1, 0, 0, 3.5, 1.55, 2.3), (27.3, 0, 0, 2.2, 1.2, 2.0)]
        K.ekle(g, acik, A.loft_x(uc, 12, 1), mat)
    K.kubbe(g, (RX, 0, RZ - 0.2), (0, 0, 0), 5.6, 4.9, mavi, 24, 6, 0.6, kontur=0.45)
    K.donel(g, A.yuv_profil(0, 2.2, RZ - 1.8, RZ + 0.2, 0.4, 1), mz['gri_koyu'], M((RX, 0, 0)), 14)


def kuyruk_pervane(K, mz):
    g = 'pk'
    gri, tur = mz['gri'], mz['turuncu']
    x0, y0, z0 = TH
    for k in range(4):
        a = math.radians(45 + 90 * k)
        mat = M((x0, y0, z0), Euler((0, -a, 0), 'XYZ').to_quaternion())
        kan = [(1.5, 0, 0, 1.2, 2.0, 2.6), (4.0, 0, 0, 1.35, 2.2, 2.6), (7.0, 0, 0, 1.3, 2.1, 2.5), (9.0, 0, 0, 1.0, 1.4, 2.0)]
        K.ekle(g, gri, A.loft_x(kan, 12, 1), mat)
    K.kure(g, (x0, y0 + 0.8, z0), 2.35, tur, (1.0, 1.0, 1.0), 16, 10, kontur=0.3)
    K.donel(g, A.yuv_profil(0, 1.2, -3.0, 1.0, 0.3, 1), mz['gri_koyu'], M((x0, y0, z0), Z2Y), 10)


def silah(K, mz):
    g = 'silah'
    q = Euler((0, math.radians(22), 0), 'XYZ').to_quaternion()
    qz = q @ Z2X
    gri, acik, isik = mz['gri'], mz['gri_acik'], mz['isik']
    K.donel(g, A.yuv_profil(0, 4.5, -2.6, 2.4, 1.5, 2), gri, M(SL, qz), 20, False, 0.35)
    K.donel(g, A.yuv_profil(3.0, 4.8, 1.6, 3.0, 0.5, 1), acik, M(SL, qz), 20, True)
    K.donel(g, [(0.0, 3.4), (1.6, 3.2), (2.9, 2.5), (3.5, 1.5), (3.6, 0.0), (0.0, 0.0)], isik, M(SL, qz), 18)


def kur():
    O.sifirla()
    mz = malzemeler()
    K = Kova()
    kok = bos('heli', (0, 0, 0))
    govde(K, mz)
    pervane(K, mz)
    kuyruk_pervane(K, mz)
    silah(K, mz)

    pg, kg = K.nesneler('govde', 'govde_'), K.konturlar('govde', 'kontur_govde')
    pp, kp = K.nesneler('pervane', 'pervane_'), K.konturlar('pervane', 'kontur_pervane')
    pk, kk = K.nesneler('pk', 'pervane_kuyruk_'), K.konturlar('pk', 'kontur_pervane_kuyruk')
    ps = K.nesneler('silah', 'silah_')

    pv = bos('pervane', (RX, 0, RZ))
    pkd = bos('pervane_kuyruk', TH)
    si = bos('silah', SL)
    q = Euler((0, math.radians(22), 0), 'XYZ').to_quaternion()
    nu = bos('namlu_ucu', tuple(Vector(SL) + q @ Vector((3.9, 0, 0))))
    isa = bos('isik_arama', tuple(Vector(SL) + q @ Vector((3.0, 0, 0))))
    fs = bos('isik_far_s', (HULL.on(8.3, 11.9, 1).x + 0.5, 8.3, 11.9))
    fd = bos('isik_far_d', (HULL.on(8.3, 11.9, 1).x + 0.5, -8.3, 11.9))
    ebeveyn(pg + kg + [fs, fd], kok)
    ebeveyn(pp + kp, pv)
    ebeveyn(pk + kk, pkd)
    ebeveyn(ps + [nu, isa], si)
    ebeveyn([pv, pkd, si], kok)
    return kok


kur()
A.disa_aktar(CIKTI, 'heli')
