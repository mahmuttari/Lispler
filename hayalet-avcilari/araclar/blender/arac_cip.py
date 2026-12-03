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

WR, WG, WY = 7.25, 8.2, 10.9          # tekerlek yarıçapı, genişlik, orta hattın y'si
WX = (-12.5, 13.0)                    # arka, ön tekerlek x'i
PIVOT = (0.2, 0.0, 31.7)              # lamba dönme noktası (taban üstü)
LAMBA_Z = 3.1                         # pivota göre lamba ekseni yüksekliği
ROLL_Z = 28.5
ROLL_Y = 10.9
TUP = 1.9                             # roll bar tüp yarıçapı


def malzemeler():
    return {
        'yesil': O.malzeme('yesil', '#8bd72b', 0.42),
        'yesil_koyu': O.malzeme('yesil_koyu', '#1f5b35', 0.45),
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

    # ---- ana lime gövde: kaput, kabin tabanı, yan duvarlar, arka duvar, torpido
    K.kutu(g, (19.8, 21.2, 12.4), (11.6, 0, 15.6), yes, 3.4, kontur=0.6, seg=4)            # kaput + burun
    K.kutu(g, (21.6, 22.6, 5.0), (-7.2, 0, 10.0), yes, 1.6, seg=3)                        # kabin tabanı
    for sy in (1, -1):
        K.kutu(g, (21.4, 2.5, 11.6), (-7.3, sy * 10.05, 14.6), yes, 1.9, kontur=0.5, seg=3)   # yan duvar (tavan z 20,4)
    K.kutu(g, (3.4, 22.6, 11.6), (-16.3, 0, 14.6), yes, 1.9, kontur=0.5, seg=3)            # arka duvar
    K.kutu(g, (4.4, 22.0, 10.6), (2.6, 0, 17.3), yes, 1.8, seg=3)                          # torpido / alın
    # kabin zemini (koyu)
    K.kutu(g, (14.8, 17.6, 0.8), (-7.2, 0, 12.6), koyu, 0.2, seg=1)
    # alt koruma (karın)
    K.kutu(g, (36.0, 17.0, 4.0), (1.5, 0, 7.0), gri, 1.0, seg=2)

    # ---- kaput levhası (koyu yeşil, iki perçinli) ve ızgara yuvaları
    K.kutu(g, (5.6, 10.2, 0.9), (7.8, 0, 22.0), kos, 0.4, seg=2)
    for sy in (1, -1):
        K.civata(g, (7.8, sy * 3.7, 22.4), (0, 0, 1), metal, 0.7, 0.5, 6)
    for yy in (-3.6, -1.8, 0.0, 1.8, 3.6):
        K.kutu(g, (0.8, 1.0, 5.0), (21.9, yy, 14.6), kos, 0.3, seg=1)
    # kaput önü: iki küçük koyu yeşil perçin levhası (ön görünüş)
    for sy in (1, -1):
        K.kutu(g, (0.9, 3.4, 0.9), (19.0, sy * 6.2, 22.0), kos, 0.3, seg=1)

    # ---- kapı levhaları (koyu yeşil, iki perçinli)
    for sy in (1, -1):
        K.kutu(g, (9.2, 0.9, 5.6), (-5.2, sy * 11.6, 15.6), kos, 0.5, seg=2)
        for dx in (-3.0, 3.0):
            K.civata(g, (-5.2 + dx * 0.95, sy * 12.1, 15.6), (0, sy, 0), metal, 0.65, 0.5, 6)

    # ---- çamurluk kemerleri (koyu yeşil): her tekerleğin üstünde yay
    for x in WX:
        for sy in (1, -1):
            K.kemer(g, (x, sy * 11.4, WR), 9.3, 1.9, 9.6, -6, 186, kos, kontur=0.45)

    # ---- turuncu eşik tüpü (tekerlekler arasında)
    for sy in (1, -1):
        K.boru(g, [(-5.6, sy * 11.8, 9.6), (5.8, sy * 11.8, 9.6)], 1.2, tur, 1.0, 8)

    # ---- ön: sarı farlar (lime yuvalı), turuncu tampon tüpü, üç yuvalı gri koruma
    for sy in (1, -1):
        K.tor(g, (21.4, sy * 7.7, 15.9), Z2X, 3.4, 0.85, yes, 18, 6)
        K.kubbe(g, (20.9, sy * 7.7, 15.9), Z2X, 3.0, 1.9, mz['sari'], 16, 5, 0.6)
    K.boru(g, [(10.5, 14.2, 14.6), (21.4, 13.6, 14.6), (23.2, 11.2, 9.8), (23.2, -11.2, 9.8), (21.4, -13.6, 14.6), (10.5, -14.2, 14.6)],
           2.15, tur, 4.2, 10, kontur=0.4)
    K.kutu(g, (3.0, 13.4, 3.3), (22.0, 0, 6.4), gri, 1.0, seg=2)
    for yy in (-3.6, 0.0, 3.6):
        K.kutu(g, (0.7, 2.6, 1.7), (23.6, yy, 6.5), koyu, 0.3, seg=1)

    # ---- yan aynalar (koyu gri)
    for sy in (1, -1):
        K.kutu(g, (0.9, 2.6, 0.9), (3.4, sy * 11.9, 23.2), gk, 0.2, seg=1)
        K.kutu(g, (1.7, 1.7, 4.8), (3.4, sy * 13.3, 23.6), gk, 0.7, seg=2)

    # ---- ön cam: lime çerçeve + camgöbeği cam, geriye yatık
    don = (0, -math.radians(20), 0)
    K.kutu(g, (1.9, 18.2, 8.6), (2.0, 0, 26.0), yes, 0.7, don=don, seg=2)
    K.kutu(g, (0.7, 15.2, 5.8), (2.95, 0, 26.35), mz['cam'], 0.3, don=don, seg=2)

    # ---- koltuklar (gri koyu), direksiyon
    for sy in (1, -1):
        K.kutu(g, (6.4, 7.0, 3.0), (-7.2, sy * 5.0, 14.6), gk, 1.0, seg=2)
        K.kutu(g, (2.8, 7.0, 9.2), (-10.6, sy * 5.0, 19.0), gk, 1.1, don=(0, -math.radians(9), 0), seg=2)
    K.donel(g, A.yuv_profil(0, 0.6, 0, 3.8, 0.2, 1), gk, M((0.6, 5.0, 20.1), yon_don((-0.8, 0, 0.55))), 8)
    K.tor(g, (-1.4, 5.0, 21.6), yon_don((-0.8, 0, 0.6)), 2.4, 0.5, gk, 18, 6)
    K.donel(g, A.yuv_profil(0, 0.8, 0, 1.2, 0.3, 1), gk, M((-1.4, 5.0, 21.6), yon_don((-0.8, 0, 0.6))), 8)

    # ---- roll bar (turuncu tüp): çatı döngüsü, ön ve arka direkler
    r = ROLL_Y
    K.boru(g, [(1.0, r, ROLL_Z), (-15.6, r, ROLL_Z), (-15.6, -r, ROLL_Z), (1.0, -r, ROLL_Z)], TUP, tur, 3.6, 10, kapali=True, kontur=0.4)
    for sy in (1, -1):
        K.boru(g, [(1.0, sy * r, ROLL_Z), (4.2, sy * r, 21.0), (4.2, sy * r, 19.0)], TUP, tur, 3.0, 10, uc='duz', kontur=0.4)
        K.boru(g, [(-15.6, sy * r, ROLL_Z), (-15.6, sy * r, 12.0)], TUP, tur, 3.0, 10, uc='duz', kontur=0.4)

    # ---- arka: stoplar, turuncu tampon tüpü, üç yuvalı gri koruma, çekme halkası, yedek teker braketi
    for sy in (1, -1):
        K.kutu(g, (1.1, 4.4, 6.6), (-18.3, sy * 9.8, 16.6), mz['stop'], 0.5, seg=2)
    K.boru(g, [(-14.5, 13.8, 11.0), (-19.6, 13.0, 10.2), (-19.9, 10.5, 10.0), (-19.9, -10.5, 10.0), (-19.6, -13.0, 10.2), (-14.5, -13.8, 11.0)],
           2.0, tur, 3.6, 10, kontur=0.4)
    K.kutu(g, (2.8, 18.4, 3.4), (-19.1, 0, 6.6), gri, 1.0, seg=2)
    for yy in (-4.0, 0.0, 4.0):
        K.kutu(g, (0.7, 3.0, 1.7), (-20.6, yy, 6.7), koyu, 0.3, seg=1)
    K.tor(g, (-21.0, 0, 7.2), Z2X, 1.5, 0.5, tur, 14, 6)
    K.kutu(g, (2.4, 3.2, 2.8), (-19.2, 0, 16.6), gk, 0.8, seg=2)      # yedek teker braketi

    # ---- anten (koyu gri çubuk, turuncu top)
    ax, ay = -12.8, 9.4
    K.kutu(g, (2.2, 2.2, 1.6), (ax, ay, 20.6), gk, 0.6, seg=1)
    K.donel(g, A.yuv_profil(0, 0.55, 0, 16.0, 0.2, 1), gk, M((ax, ay, 20.8)), 8)
    K.kure(g, (ax, ay, 37.2), 1.6, tur, seg=12, halka=8)

    # ---- roll bar çatı tabanı (turuncu, UV lamba altında)
    K.kutu(g, (9.0, 11.6, 1.8), (PIVOT[0], 0, 30.8), tur, 0.8, seg=3, kontur=0.4)


# ------------------------------------------------------------------ dönen UV lamba (silah düğümü)
def lamba(K, mz):
    g = 'silah'
    gri, gk, metal, cam = mz['gri'], mz['gri_koyu'], mz['metal'], mz['cam_lamba']
    px, py, pz = PIVOT
    cz = pz + LAMBA_Z
    # dönen taban diski + U askı
    K.donel(g, A.yuv_profil(0, 3.0, pz - 0.2, pz + 1.0, 0.4, 1), gk, M((px, py, 0)), 16, False, 0.3)
    K.kutu(g, (3.2, 11.0, 1.2), (px, py, pz + 0.9), gk, 0.4, seg=1)
    for sy in (1, -1):
        K.kutu(g, (1.7, 1.5, 5.4), (px, sy * 5.5, pz + 3.3), gk, 0.6, seg=2, kontur=0.3)
    # lamba gövdesi (gri), ön halka (koyu gri), cam
    K.silindir_x('silah', px - 3.4, px + 2.6, 3.6, gri, (py, cz), 0.8, 0.4, 18)
    K.halka_x('silah', px + 1.8, px + 3.4, 3.0, 4.1, gk, (py, cz), 0.5, 0.3, 18)
    K.kubbe(g, (px + 2.4, py, cz), Z2X, 3.1, 1.2, cam, 18, 5, 0.6)
    # yan mafsal başları + arka kapak
    for sy in (1, -1):
        K.donel(g, A.yuv_profil(0, 1.0, 3.2, 4.8, 0.3, 1), metal, M((px, py, cz), Z2Y if sy > 0 else Z2Y.inverted()), 10)
    K.kure(g, (px - 3.6, py, cz), 2.4, gk, (0.7, 1, 1), 12, 8)


# ------------------------------------------------------------------ kurulum
def kur():
    O.sifirla()
    mz = malzemeler()
    K = Kova()
    kok = bos('cip', (0, 0, 0))

    govde(K, mz)
    lamba(K, mz)
    K.teker('teker', mz, WR, WG, lug=12, sira=2, jant=0.5)
    K.teker('yedek', mz, WR, 7.0, lug=10, sira=2, jant=0.5)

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
    yedek.location = (-22.0, 0, 16.6)
    yedek.rotation_euler = (0, 0, math.radians(90))

    silah = bos('silah', PIVOT)
    namlu_ucu = bos('namlu_ucu', (PIVOT[0] + 3.5, PIVOT[1], PIVOT[2] + LAMBA_Z))
    isik_lamba = bos('isik_lamba', (PIVOT[0] + 3.0, PIVOT[1], PIVOT[2] + LAMBA_Z))
    egzoz = bos('egzoz', (-20.6, -7.5, 8.6))
    isikler = [bos('isik_far_s', (22.8, 7.7, 15.9)), bos('isik_far_d', (22.8, -7.7, 15.9)),
               bos('isik_stop_s', (-19.2, 9.8, 16.6)), bos('isik_stop_d', (-19.2, -9.8, 16.6))]
    ebeveyn(govde_parca + govde_kontur + [egzoz, yedek] + isikler + tekerlekler, kok)
    ebeveyn(silah_parca + silah_kontur + [namlu_ucu, isik_lamba], silah)
    ebeveyn([silah], kok)
    return kok


kur()
A.disa_aktar(CIKTI, 'cip')
