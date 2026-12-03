"""Hayalet Avcıları TR02: ışık cipi (araç) 3D modeli. ChatGPT tasarımı gorsel/hamblender/TR02.png'ye göre: neşeli, tombul oyuncak arazi cipi.
Açık yeşil (lime) gövde, koyu yeşil çamurluk kemerleri ve kapı levhası, turuncu tüp roll bar ve ön/arka tampon kuşağı, gri alt koruma
(üç yuvalı), iri tırnaklı koyu gri tekerler gümüş jantlı, arkada yedek teker ve turuncu çekme halkası, çatıda turuncu taban üstünde
dönen UV lamba (gri gövde, camgöbeği parlak cam), turuncu toplu anten, sarı farlar, kırmızı stoplar, içeride iki gri koltuk ve direksiyon.
Kaynak betik; çıktı www/model/arac-cip.glb (<= 600 KB, <= ~25.000 üçgen). Yardımcılar araclar/blender/arac_ortak.py'de.

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/arac_cip.py
Koordinat (Blender): önü +X, sol +Y, yukarı +Z; boy ~50 (yedek teker ile), en ~33, yükseklik ~38 (lamba ile). glTF'ye Y-yukarı yazılır.
Düğümler:
  cip             kök
    govde_*       gövde parçaları (malzemeye göre birleşik) + kontur_govde
    silah         DÖNER: pivot (0,2 ; 0 ; 31,7) lamba tabanı; içinde silah_* parçaları, kontur_silah, 'namlu_ucu' (lamba camının ortası) ve 'isik_lamba'
    tekerlek_s<i>, tekerlek_d<i>  DÖNER (glTF Z ekseni etrafında): 0 = arka, 1 = ön; sağ taraf sol ağın aynası (ölçek -1)
    yedek_teker   arkadaki yedek teker (döner değil)
    egzoz         boş nesne (arka sağ alt; duman buradan çıkar)
    isik_far_s/d, isik_stop_s/d   boş nesneler (farlar ve stoplar; parıltı için)
Kontur: ters kabuk ('kontur' malzemesi). Doku resmi yok: bütün renkler malzemeyle.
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

CIKTI = os.path.join(O.MODEL_KLASOR, 'arac-cip.glb')

WR, WG, WY = 8.6, 9.0, 12.0          # tekerlek yarıçapı, genişlik, orta hattın y'si
WX = (-11.2, 11.8)                    # arka, ön tekerlek x'i
PIVOT = (0.2, 0.0, 35.4)              # lamba dönme noktası (taban üstü)
LAMBA_Z = 3.7                         # pivota göre lamba ekseni yüksekliği
ROLL_Z = 32.7
ROLL_Y = 11.4
TUP = 1.9                             # roll bar tüp yarıçapı


def malzemeler():
    return {
        'yesil': O.malzeme('yesil', '#9bdc12', 0.42),
        'yesil_koyu': O.malzeme('yesil_koyu', '#2c6d3b', 0.45),
        'turuncu': O.malzeme('turuncu', '#ff8a1c', 0.4),
        'gri': O.malzeme('gri', '#8f8c98', 0.4, 0.3),
        'gri_koyu': O.malzeme('gri_koyu', '#4b4853', 0.5),
        'lastik': O.malzeme('lastik', '#3b3741', 0.8),
        'jant': O.malzeme('jant', '#b9b7c0', 0.35, 0.3),
        'jant_ic': O.malzeme('jant_ic', '#8c8995', 0.5, 0.3),
        'metal': O.malzeme('metal', '#d0d0d8', 0.35, 0.5),
        'koyu': O.malzeme('koyu', '#15121b', 0.7),
        'sari': O.malzeme('sari', '#fde047', 0.2, 0.0, isik='#fde047', isik_guc=2.0),
        'stop': O.malzeme('stop', '#ef4a3a', 0.3, 0.0, isik='#ef4444', isik_guc=1.2),
        'cam': O.malzeme('cam', '#37cfe6', 0.12, 0.0, isik='#22d3ee', isik_guc=0.45),
        'cam_lamba': O.malzeme('cam_lamba', '#7cf3ff', 0.1, 0.0, isik='#67e8f9', isik_guc=2.4),
    }


# ------------------------------------------------------------------ gövde
def govde(K, mz):
    g = 'govde'
    yes, kos, tur, gri, gk, koyu, metal = mz['yesil'], mz['yesil_koyu'], mz['turuncu'], mz['gri'], mz['gri_koyu'], mz['koyu'], mz['metal']
    BH = 11.6          # gövde yarı genişlik (yan duvar dışı)
    U = 1.8            # üst yapının tekerlek boyuna göre yükselmesi

    # ---- ana lime gövde: kaput, kabin tabanı, yan duvarlar, arka duvar, torpido
    K.kutu(g, (18.4, 2 * 11.2, 13.4 + U), (10.8, 0, 17.2 + U / 2), yes, 3.6, kontur=0.6, seg=4)   # kaput + burun
    K.kutu(g, (20.4, 2 * BH, 5.6), (-6.6, 0, 11.3), yes, 1.6, seg=3)                       # kabin tabanı
    for sy in (1, -1):
        K.kutu(g, (20.4, 2.5, 12.6 + U), (-6.6, sy * (BH - 1.25), 16.6 + U / 2), yes, 2.0, kontur=0.5, seg=3)   # yan duvar
    K.kutu(g, (3.4, 2 * BH, 12.6 + U), (-15.3, 0, 16.6 + U / 2), yes, 2.0, kontur=0.5, seg=3)   # arka duvar
    K.kutu(g, (4.6, 2 * BH - 0.6, 11.6 + U), (2.8, 0, 18.4 + U / 2), yes, 1.8, seg=3)      # torpido / alın
    K.kutu(g, (14.0, 2 * (BH - 2.6), 0.8), (-7.0, 0, 14.0), koyu, 0.2, seg=1)              # kabin zemini
    K.kutu(g, (34.0, 17.0, 4.6), (2.0, 0, 8.2), gri, 1.0, seg=2)                           # alt koruma (karın)

    # ---- kaput levhası (koyu yeşil, iki perçinli) ve ızgara yuvaları
    K.kutu(g, (5.6, 10.6, 0.9), (7.6, 0, 23.9 + U), kos, 0.4, seg=2)
    for sy in (1, -1):
        K.civata(g, (7.6, sy * 3.9, 24.3 + U), (0, 0, 1), metal, 0.7, 0.5, 6)
    for yy in (-3.8, -1.9, 0.0, 1.9, 3.8):
        K.kutu(g, (0.8, 1.0, 5.4), (20.1, yy, 16.6 + U / 2), kos, 0.3, seg=1)

    # ---- kapı levhaları (koyu yeşil, iki perçinli)
    for sy in (1, -1):
        K.kutu(g, (9.4, 0.9, 6.0), (-5.0, sy * (BH + 0.2), 17.4 + U / 2), kos, 0.5, seg=2)
        for dx in (-3.0, 3.0):
            K.civata(g, (-5.0 + dx * 0.95, sy * (BH + 0.65), 17.4 + U / 2), (0, sy, 0), metal, 0.65, 0.5, 6)

    # ---- çamurluk kemerleri (koyu yeşil): her tekerleğin üstünde yay
    for x in WX:
        for sy in (1, -1):
            K.kemer(g, (x, sy * (WY + 2.2), WR), WR + 1.9, 2.4, 4.8, -8, 188, kos)

    # ---- turuncu eşik tüpü (tekerlekler arasında)
    for sy in (1, -1):
        K.boru(g, [(WX[0] + WR + 0.5, sy * (BH + 0.1), 10.4), (WX[1] - WR - 0.5, sy * (BH + 0.1), 10.4)], 1.3, tur, 1.0, 8)

    # ---- ön: sarı farlar (lime yuvalı), turuncu tampon tüpü, üç yuvalı gri koruma
    for sy in (1, -1):
        K.tor(g, (19.5, sy * 7.9, 17.8 + U / 2), Z2X, 3.5, 0.9, yes, 16, 6)
        K.kubbe(g, (19.0, sy * 7.9, 17.8 + U / 2), Z2X, 3.1, 2.0, mz['sari'], 16, 5, 0.6)
    K.boru(g, [(9.0, 15.0, 15.6), (20.8, 14.0, 15.6), (22.4, 11.8, 10.8), (22.4, -11.8, 10.8), (20.8, -14.0, 15.6), (9.0, -15.0, 15.6)],
           2.3, tur, 4.2, 8)
    K.kutu(g, (3.2, 14.0, 3.6), (21.2, 0, 6.8), gri, 1.0, seg=2)
    for yy in (-3.8, 0.0, 3.8):
        K.kutu(g, (0.7, 2.8, 1.8), (22.9, yy, 6.9), koyu, 0.3, seg=1)

    # ---- yan aynalar (koyu gri)
    for sy in (1, -1):
        K.kutu(g, (0.9, 2.8, 0.9), (3.0, sy * 12.2, 24.8 + U), gk, 0.2, seg=1)
        K.kutu(g, (1.8, 1.8, 5.0), (3.0, sy * 13.8, 25.2 + U), gk, 0.7, seg=2)

    # ---- ön cam: lime çerçeve + camgöbeği cam, geriye yatık
    don = (0, -math.radians(20), 0)
    K.kutu(g, (1.9, 2 * 9.6, 9.6), (1.6, 0, 27.9 + U + 0.4), yes, 0.7, don=don, seg=2)
    K.kutu(g, (0.7, 2 * 7.9, 6.8), (2.55, 0, 28.3 + U + 0.4), mz['cam'], 0.3, don=don, seg=2)

    # ---- koltuklar (gri koyu), direksiyon
    for sy in (1, -1):
        K.kutu(g, (6.6, 7.4, 3.2), (-6.8, sy * 5.2, 15.8 + U / 2), gk, 1.0, seg=2)
        K.kutu(g, (3.0, 7.4, 10.4), (-10.4, sy * 5.2, 20.8 + U / 2), gk, 1.1, don=(0, -math.radians(9), 0), seg=2)
    K.donel(g, A.yuv_profil(0, 0.6, 0, 3.8, 0.2, 1), gk, M((0.6, 5.2, 21.6 + U), yon_don((-0.8, 0, 0.55))), 8)
    K.tor(g, (-1.4, 5.2, 23.0 + U), yon_don((-0.8, 0, 0.6)), 2.5, 0.55, gk, 16, 6)
    K.donel(g, A.yuv_profil(0, 0.8, 0, 1.2, 0.3, 1), gk, M((-1.4, 5.2, 23.0 + U), yon_don((-0.8, 0, 0.6))), 8)

    # ---- roll bar (turuncu tüp): çatı döngüsü, ön ve arka direkler
    r = ROLL_Y
    K.boru(g, [(1.0, r, ROLL_Z), (-14.8, r, ROLL_Z), (-14.8, -r, ROLL_Z), (1.0, -r, ROLL_Z)], TUP, tur, 3.8, 8, kapali=True, kontur=0.4)
    for sy in (1, -1):
        K.boru(g, [(1.0, sy * r, ROLL_Z), (4.0, sy * r, 23.0 + U), (4.0, sy * r, 20.5 + U)], TUP, tur, 3.0, 8, uc='duz')
        K.boru(g, [(-14.8, sy * r, ROLL_Z), (-14.8, sy * r, 13.0)], TUP, tur, 3.0, 8, uc='duz')

    # ---- arka: stoplar, turuncu tampon tüpü, üç yuvalı gri koruma, çekme halkası, yedek teker braketi
    for sy in (1, -1):
        K.kutu(g, (1.1, 4.6, 7.0), (-16.9, sy * 9.4, 18.8 + U / 2), mz['stop'], 0.5, seg=2)
    K.boru(g, [(-14.0, 14.0, 12.0), (-20.0, 13.2, 11.0), (-20.5, 10.5, 10.6), (-20.5, -10.5, 10.6), (-20.0, -13.2, 11.0), (-14.0, -14.0, 12.0)],
           2.2, tur, 3.6, 8)
    K.kutu(g, (2.8, 19.0, 3.8), (-18.6, 0, 7.6), gri, 1.0, seg=2)
    for yy in (-4.2, 0.0, 4.2):
        K.kutu(g, (0.7, 3.2, 1.8), (-20.1, yy, 7.7), koyu, 0.3, seg=1)
    K.tor(g, (-21.0, 0, 8.2), Z2X, 1.6, 0.55, tur, 14, 6)
    K.kutu(g, (2.6, 3.4, 3.0), (-18.4, 0, 19.2), gk, 0.8, seg=2)      # yedek teker braketi

    # ---- anten (koyu gri çubuk, turuncu top)
    ax, ay = -12.4, 10.0
    K.kutu(g, (2.2, 2.2, 1.6), (ax, ay, 22.6 + U), gk, 0.6, seg=1)
    K.donel(g, A.yuv_profil(0, 0.55, 0, 17.0, 0.2, 1), gk, M((ax, ay, 22.8 + U)), 8)
    K.kure(g, (ax, ay, 40.8 + U), 1.7, tur, seg=12, halka=8)

    # ---- roll bar çatı tabanı (turuncu, UV lamba altında)
    K.kutu(g, (9.0, 12.0, 1.8), (PIVOT[0], 0, PIVOT[2] - 0.9), tur, 0.8, seg=3, kontur=0.4)


# ------------------------------------------------------------------ dönen UV lamba (silah düğümü)
def lamba(K, mz):
    g = 'silah'
    gri, gk, metal, cam = mz['gri'], mz['gri_koyu'], mz['metal'], mz['cam_lamba']
    px, py, pz = PIVOT
    cz = pz + LAMBA_Z
    # dönen taban diski + U askı
    K.donel(g, A.yuv_profil(0, 3.0, pz - 0.2, pz + 1.0, 0.4, 1), gk, M((px, py, 0)), 16, False, 0.3)
    K.kutu(g, (3.2, 12.6, 1.2), (px, py, pz + 0.9), gk, 0.4, seg=1)
    for sy in (1, -1):
        K.kutu(g, (1.8, 1.6, 6.2), (px, sy * 6.2, pz + 3.7), gk, 0.6, seg=2, kontur=0.3)
    # lamba gövdesi (gri), ön halka (koyu gri), cam
    K.silindir_x('silah', px - 3.8, px + 2.8, 4.1, gri, (py, cz), 0.8, 0.4, 18)
    K.halka_x('silah', px + 2.0, px + 3.7, 3.4, 4.7, gk, (py, cz), 0.5, 0.3, 18)
    K.kubbe(g, (px + 2.6, py, cz), Z2X, 3.6, 1.3, cam, 18, 5, 0.6)
    # yan mafsal başları + arka kapak
    for sy in (1, -1):
        K.donel(g, A.yuv_profil(0, 1.1, 3.6, 5.4, 0.3, 1), metal, M((px, py, cz), Z2Y if sy > 0 else Z2Y.inverted()), 10)
    K.kure(g, (px - 4.0, py, cz), 2.8, gk, (0.7, 1, 1), 12, 8)


# ------------------------------------------------------------------ kurulum
def kur():
    O.sifirla()
    mz = malzemeler()
    K = Kova()
    kok = bos('cip', (0, 0, 0))

    govde(K, mz)
    lamba(K, mz)
    K.teker('teker', mz, WR, WG, lug=9, sira=2, jant=0.5, seg=18)
    K.teker('yedek', mz, WR, 7.2, lug=8, sira=2, jant=0.5, seg=16)

    govde_parca = K.nesneler('govde', 'govde_')
    govde_kontur = K.konturlar('govde', 'kontur_govde')
    silah_parca = K.nesneler('silah', 'silah_')
    silah_kontur = K.konturlar('silah', 'kontur_silah')
    ag = A.tekerlek_agi(K, 'ag_teker', 'teker')
    yag = A.tekerlek_agi(K, 'ag_yedek', 'yedek')

    tekerlekler = A.tekerlek_kopyalari(ag, [(WX[0], WY, WR), (WX[1], WY, WR)])
    bpy.data.objects.remove(ag, do_unlink=True)
    yedek = yag
    yedek.name = 'yedek_teker'
    yedek.location = (-21.0, 0, 19.2)
    yedek.rotation_euler = (0, 0, math.radians(90))

    silah = bos('silah', PIVOT)
    namlu_ucu = bos('namlu_ucu', (PIVOT[0] + 4.0, PIVOT[1], PIVOT[2] + LAMBA_Z))
    isik_lamba = bos('isik_lamba', (PIVOT[0] + 3.4, PIVOT[1], PIVOT[2] + LAMBA_Z))
    egzoz = bos('egzoz', (-21.4, -7.5, 9.0))
    isikler = [bos('isik_far_s', (21.2, 7.9, 18.7)), bos('isik_far_d', (21.2, -7.9, 18.7)),
               bos('isik_stop_s', (-17.8, 9.4, 19.7)), bos('isik_stop_d', (-17.8, -9.4, 19.7))]
    ebeveyn(govde_parca + govde_kontur + [egzoz, yedek] + isikler + tekerlekler, kok)
    ebeveyn(silah_parca + silah_kontur + [namlu_ucu, isik_lamba], silah)
    ebeveyn([silah], kok)
    return kok


kur()
A.disa_aktar(CIKTI, 'cip')
