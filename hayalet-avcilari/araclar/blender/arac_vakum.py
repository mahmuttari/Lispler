"""Hayalet Avcıları TR03: vakum kamyonu (araç) 3D modeli. ChatGPT tasarımı gorsel/hamblender/TR03.png'ye göre: neşeli, tombul oyuncak
hayalet süpürme kamyonu. Mor kabin ve kasa, açık mor tamponlar, sarı çamurluk kemerleri, kabinin önünden körüklü gri hortum ve sarı ağız
hunisi, kasada büyük yarı saydam cam küre tank (içinde açık renkli girdap şeritleri), kürenin üstünde mor halka (4 perçin) ve sarı tepe
lambası, kabin üstünde sarı tepe lambası, kasada gri L borular, yanda göstergeli ve ızgaralı levha, perçinli köşe direkleri, kırmızı
stoplar, iri tekerler.
Kaynak betik; çıktı www/model/arac-vakum.glb (<= 600 KB, <= ~25.000 üçgen). Yardımcılar araclar/blender/arac_ortak.py'de.

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/arac_vakum.py
Koordinat (Blender): önü +X, sol +Y, yukarı +Z; boy ~55 (hortumla ~69), en ~46, yükseklik ~54. glTF'ye Y-yukarı yazılır.
Düğümler:
  vakum           kök
    govde_*       gövde parçaları (malzemeye göre birleşik) + kontur_govde
    silah         DÖNER: pivot (27 ; 0 ; 17,8) kabin önündeki bağlantı halkası; içinde silah_* (halka, körüklü hortum, huni), kontur_silah,
                  'namlu_ucu' (huni ağzının merkezi; ışın oradan çıkar)
    tekerlek_s<i>, tekerlek_d<i>  DÖNER (glTF Z ekseni etrafında): 0 = arka, 1 = ön; sağ taraf sol ağın aynası (ölçek -1)
    egzoz           boş nesne (kasadaki sol gri borunun ağzı)
    isik_far_s/d, isik_stop_s/d, isik_tepe_kabin, isik_tepe_kure   boş nesneler (parıltı için)
Kontur: ters kabuk ('kontur' malzemesi). Doku resmi yok: bütün renkler malzemeyle. Cam küre ve girdap alfa BLEND.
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

CIKTI = os.path.join(O.MODEL_KLASOR, 'arac-vakum.glb')

WR, WG, WY = 8.8, 11.0, 16.4          # tekerlek yarıçapı, genişlik, orta hattın y'si
WX = (-18.0, 14.0)                    # arka, ön tekerlek x'i
PV = (27.0, 0.0, 17.8)                # hortum bağlantı noktası (silah pivotu)
DH = Vector((math.cos(math.radians(28)), 0.0, -math.sin(math.radians(28))))   # hortum yönü (ileri ve aşağı)
KURE = (-9.2, 0.0, 36.7)              # cam küre merkezi
KURE_R = 14.0
CAB_Z = 38.4                          # kabin tavanı


def malzemeler():
    return {
        'mor': O.malzeme('mor', '#7f52c4', 0.42),
        'mor_acik': O.malzeme('mor_acik', '#b58ae6', 0.42),
        'mor_koyu': O.malzeme('mor_koyu', '#5a3790', 0.5),
        'sari': O.malzeme('sari', '#f2b52a', 0.38),
        'sari_koyu': O.malzeme('sari_koyu', '#d89414', 0.45),
        'isik_sari': O.malzeme('isik_sari', '#fde047', 0.2, 0.0, isik='#fde047', isik_guc=2.0),
        'gri': O.malzeme('gri', '#aaa8b2', 0.4, 0.3),
        'gri_koyu': O.malzeme('gri_koyu', '#4f4756', 0.5),
        'hortum': O.malzeme('hortum', '#6b6573', 0.55),
        'lastik': O.malzeme('lastik', '#3f3247', 0.8),
        'jant': O.malzeme('jant', '#aaa8b2', 0.35, 0.3),
        'jant_ic': O.malzeme('jant_ic', '#847f8c', 0.5, 0.3),
        'metal': O.malzeme('metal', '#d0d0d8', 0.35, 0.5),
        'koyu': O.malzeme('koyu', '#1f181d', 0.7),
        'cam': O.malzeme('cam', '#22c5e0', 0.12, 0.0, isik='#22d3ee', isik_guc=0.4),
        'stop': O.malzeme('stop', '#e63a2c', 0.3, 0.0, isik='#ef4444', isik_guc=0.6),
        'kadran': O.malzeme('kadran', '#f1ecdc', 0.4),
        'kure_cam': O.malzeme('kure_cam', '#a9e6d6', 0.05, 0.0, alfa=0.48),
        'duman': O.malzeme('duman', '#e8f7ee', 0.5, 0.0, alfa=0.85),
    }


def girdap(K, g, mz, duzlem, merkez, yon, yaricap=9.2, tur=1.15):
    """Küre içinde bir girdap şeridi: azalan yarıçaplı spiral boru, ortası kalın uçları ince."""
    cx, cy, cz = merkez
    pts = []
    n = 34
    for i in range(n + 1):
        t = i / n
        a = math.pi * (0.8 + 2.3 * t) * yon
        rr = yaricap * (1.0 - 0.78 * t)
        u, v = rr * math.cos(a), rr * math.sin(a) * 0.95
        if duzlem == 'xz':
            pts.append(Vector((cx + u, cy, cz + v)))
        else:
            pts.append(Vector((cx, cy + u, cz + v)))
    K.boru(g, pts, 1.15, mz['duman'], 0, 6, uc='duz', olcek_fn=lambda t: 0.25 + 0.95 * math.sin(math.pi * t) ** 0.6)


# ------------------------------------------------------------------ gövde
def govde(K, mz):
    g = 'govde'
    mor, aci, mk, sari, isik, gri, gk = mz['mor'], mz['mor_acik'], mz['mor_koyu'], mz['sari'], mz['isik_sari'], mz['gri'], mz['gri_koyu']
    koyu, metal, cam, stop = mz['koyu'], mz['metal'], mz['cam'], mz['stop']

    # ---- şasi altı, kasa, kabin
    K.kutu(g, (52.0, 27.0, 4.6), (1.0, 0, 8.3), koyu, 1.0, seg=2)
    K.kutu(g, (33.2, 30.8, 17.4), (-8.4, 0, 17.7), mor, 3.4, kontur=0.6, seg=4)               # kasa (x -25..8,2; z 9..26,4)
    K.kutu(g, (19.0, 28.4, 18.0), (17.5, 0, 19.0), mor, 4.0, kontur=0.6, seg=4)               # burun + kabin alt gövdesi (x 8..27)
    K.kutu(g, (15.6, 28.2, 11.8), (16.4, 0, 32.5), mor, 4.6, kontur=0.6, seg=4)               # üst kabin (z 26,6..38,4)
    K.kutu(g, (11.0, 21.0, 1.0), (15.0, 0, CAB_Z - 0.2), aci, 0.5, seg=2)                      # tavan levhası (açık mor)

    # ---- ön cam (geriye yatık) ve yan camlar
    don = (0, -math.radians(24), 0)
    K.kutu(g, (1.2, 22.8, 11.8), (23.5, 0, 32.4), aci, 0.5, don=don, seg=2)
    K.kutu(g, (0.7, 20.2, 9.6), (24.1, 0, 32.7), cam, 0.3, don=don, seg=2)
    for sy in (1, -1):
        K.kutu(g, (10.2, 0.7, 8.4), (14.2, sy * 14.2, 32.8), aci, 0.4, seg=2)
        K.kutu(g, (9.0, 0.7, 7.2), (14.2, sy * 14.5, 32.8), cam, 0.3, seg=2)
        K.kutu(g, (4.0, 0.7, 6.4), (21.2, sy * 14.2, 32.4), cam, 0.3, seg=2)
        # yan ayna (mor)
        K.kutu(g, (1.0, 2.8, 1.0), (19.8, sy * 15.6, 29.6), mor, 0.2, seg=1)
        K.kutu(g, (2.6, 2.4, 5.4), (19.8, sy * 17.2, 30.4), mor, 1.0, seg=2)

    # ---- ön: sarı farlar (gri halkalı), açık mor tampon
    for sy in (1, -1):
        K.tor(g, (27.1, sy * 11.6, 21.0), Z2X, 3.6, 0.9, gri, 18, 6)
        K.kubbe(g, (26.8, sy * 11.6, 21.0), Z2X, 3.1, 2.3, isik, 12, 4, 0.6)
    K.kutu(g, (3.8, 35.4, 6.8), (28.2, 0, 12.4), aci, 2.4, kontur=0.4, seg=3)

    # ---- sarı çamurluk kemerleri (kalın): her tekerleğin üstünde yay
    for x in WX:
        for sy in (1, -1):
            K.kemer(g, (x, sy * (WY + 2.2), WR), WR + 2.2, 3.1, 6.6, -8, 188, sari, adim=9)
    # ---- yan şeritler (sarı) ve etek (açık mor)
    for sy in (1, -1):
        K.kutu(g, (17.0, 0.8, 1.0), (17.5, sy * 14.35, 26.6), sari, 0.3, seg=1)          # kabin alt şeridi
        K.kutu(g, (16.4, 1.6, 3.4), (-2.0, sy * 15.8, 10.4), aci, 0.8, seg=2)            # etek

    # ---- yan levha: açık mor, gösterge (kadran) ve 3 yuvalı ızgara
    for sy in (1, -1):
        yön = Z2Y if sy > 0 else Z2Y.inverted()
        K.kutu(g, (14.8, 0.9, 10.6), (-3.6, sy * 15.8, 17.6), aci, 0.5, seg=2)
        K.donel(g, A.yuv_profil(0, 2.7, 0, 0.7, 0.2, 1), mz['kadran'], M((-0.2, sy * 16.3, 18.8), yön), 12)
        K.tor(g, (-0.2, sy * 16.5, 18.8), Z2Y, 2.8, 0.6, sari, 16, 6)
        K.kutu(g, (0.35, 0.35, 2.0), (-0.2, sy * 17.2, 19.4), stop, 0.0, don=(0, 0.6, 0))
        for dx in (-6.6, -8.2, -9.8):
            K.kutu(g, (0.9, 0.6, 5.2), (dx, sy * 16.4, 17.6), mk, 0.2, seg=1)
        K.kutu(g, (4.6, 1.4, 2.6), (-12.4, sy * 15.8, 24.2), sari, 0.5, seg=2)            # sarı kelepçe

    # ---- kasa köşe direkleri (perçinli) ve üst kenar küpeşteleri
    for x in (6.4, -23.4):
        for sy in (1, -1):
            K.kutu(g, (2.8, 2.8, 3.2), (x, sy * 13.8, 28.0), aci, 0.8, seg=2)
            K.civata(g, (x, sy * 13.8, 29.7), (0, 0, 1), metal, 0.75, 0.55, 6)
    for sy in (1, -1):
        K.kutu(g, (29.8, 1.6, 1.8), (-8.6, sy * 14.6, 27.4), aci, 0.5, seg=2)
    K.kutu(g, (1.6, 27.6, 1.8), (-24.0, 0, 27.4), aci, 0.5, seg=2)
    K.kutu(g, (1.6, 27.6, 1.8), (6.4, 0, 27.4), aci, 0.5, seg=2)
    for sy in (1, -1):
        K.kutu(g, (3.0, 1.4, 3.0), (-23.0, sy * 15.4, 24.4), sari, 0.5, seg=2)

    # ---- gri L borular (kasanın arka köşelerinde, ağzı öne bakar) + sarı kelepçe halkası
    for sy in (1, -1):
        K.boru(g, [(-20.5, sy * 14.6, 26.8), (-20.5, sy * 14.6, 36.0), (-14.6, sy * 14.6, 36.6)], 1.7, gri, 3.0, 10, uc='duz')
        K.donel(g, A.yuv_profil(0, 2.7, 0, 1.0, 0.3, 1), gri, M((-14.9, sy * 14.6, 36.6), Z2X), 12)
        K.tor(g, (-20.5, sy * 14.6, 29.8), (0, 0, 0), 1.7, 0.75, sari, 12, 6)

    # ---- arka: açık mor levha (2 yuva), kırmızı stoplar, açık mor tampon
    K.kutu(g, (0.8, 22.0, 7.4), (-25.4, 0, 18.4), aci, 0.5, seg=2)
    for dz in (17.4, 19.4):
        K.kutu(g, (0.5, 11.0, 0.9), (-25.9, 0, dz), mk, 0.2, seg=1)
    for sy in (1, -1):
        K.kutu(g, (0.9, 6.6, 7.0), (-25.5, sy * 13.4, 16.6), aci, 0.6, seg=2)
        K.kutu(g, (1.1, 5.0, 5.4), (-25.9, sy * 13.4, 16.6), stop, 0.5, seg=2)
    K.kutu(g, (3.8, 35.4, 6.4), (-26.6, 0, 12.4), aci, 2.4, kontur=0.4, seg=3)

    # ---- cam küre kasası: koyu mor taban halkası, cam küre, girdaplar, üst mor halka (4 perçin), sarı tepe lambası
    kx, ky, kz = KURE
    K.tor(g, (kx, ky, 27.5), (0, 0, 0), 10.5, 1.4, mk, 30, 8)
    K.kure(g, KURE, KURE_R, mz['kure_cam'], seg=28, halka=16)
    girdap(K, g, mz, 'xz', (kx, 4.0, kz - 1.0), 1)
    girdap(K, g, mz, 'xz', (kx, -4.0, kz + 1.0), -1)
    girdap(K, g, mz, 'yz', (kx - 3.0, 0, kz), 1, 8.4)
    zt = kz + KURE_R
    K.donel(g, A.yuv_profil(4.0, 8.6, zt - 2.6, zt + 1.0, 1.1, 2), mor, M((kx, ky, 0)), 26, True, 0.5)
    for k in range(4):
        a = math.radians(45 + 90 * k)
        K.civata(g, (kx + 6.9 * math.cos(a), ky + 6.9 * math.sin(a), zt + 1.0), (0, 0, 1), metal, 0.8, 0.6, 6)
    K.donel(g, A.yuv_profil(0, 5.0, zt + 0.8, zt + 2.0, 0.5, 2), mz['sari_koyu'], M((kx, ky, 0)), 18)
    K.kubbe(g, (kx, ky, zt + 1.9), (0, 0, 0), 3.9, 4.0, isik, 14, 4, 0.5)

    # ---- kabin tepe lambası
    K.donel(g, A.yuv_profil(0, 5.4, CAB_Z - 0.4, CAB_Z + 1.2, 0.5, 2), mz['sari_koyu'], M((15.0, 0, 0)), 18)
    K.kubbe(g, (15.0, 0, CAB_Z + 1.1), (0, 0, 0), 3.8, 3.8, isik, 14, 4, 0.5)


# ------------------------------------------------------------------ dönen hortum (silah düğümü)
def hortum(K, mz):
    g = 'silah'
    sari, gk, gri = mz['sari'], mz['gri_koyu'], mz['gri']
    px, py, pz = PV
    P0 = Vector(PV) + DH * 0.8
    P1 = P0 + DH * 9.5
    # bağlantı halkası (sarı) ve göbek
    K.tor(g, (px + 0.4, py, pz), Z2X, 4.4, 1.4, sari, 18, 8, kontur=0.4)
    K.silindir_x(g, px - 1.0, px + 1.6, 4.2, gk, (py, pz), 0.5, None, 16)
    # körüklü hortum: yarıçap dalgalı (7 kıvrım)
    K.boru(g, [P0, P1], 3.3, mz['hortum'], 0, 10, uc='duz', ara=35, olcek_fn=lambda t: 0.9 + 0.1 * math.cos(2 * math.pi * 7 * t))
    # huni: sarı dış, koyu gri iç
    prof = [(3.4, 0.0), (3.8, 1.6), (5.2, 3.6), (7.4, 5.7), (8.3, 6.6), (7.7, 7.3), (7.0, 6.7), (4.6, 3.4), (3.0, 1.4), (2.6, 0.0)]
    K.donel(g, prof, sari, M(P1 - DH * 0.2, yon_don(DH)), 24, True, 0.4)
    ic = [(2.4, 0.3), (2.8, 1.5), (4.3, 3.5), (6.5, 6.1), (6.4, 6.4), (4.1, 3.7), (2.6, 1.7), (2.2, 0.4)]
    K.donel(g, ic, gk, M(P1 - DH * 0.2, yon_don(DH)), 24, True)
    return P1 + DH * 6.7


# ------------------------------------------------------------------ kurulum
def kur():
    O.sifirla()
    mz = malzemeler()
    K = Kova()
    kok = bos('vakum', (0, 0, 0))

    govde(K, mz)
    ucu = hortum(K, mz)
    K.teker('teker', mz, WR, WG, lug=8, sira=1, jant=0.52, lug_h=1.0, seg=16)

    govde_parca = K.nesneler('govde', 'govde_')
    govde_kontur = K.konturlar('govde', 'kontur_govde')
    silah_parca = K.nesneler('silah', 'silah_')
    silah_kontur = K.konturlar('silah', 'kontur_silah')
    ag = A.tekerlek_agi(K, 'ag_teker', 'teker')
    tekerlekler = A.tekerlek_kopyalari(ag, [(WX[0], WY, WR), (WX[1], WY, WR)])
    bpy.data.objects.remove(ag, do_unlink=True)

    silah = bos('silah', PV)
    namlu_ucu = bos('namlu_ucu', tuple(ucu))
    egzoz = bos('egzoz', (-13.6, 14.6, 36.6))
    isikler = [bos('isik_far_s', (28.2, 11.6, 21.0)), bos('isik_far_d', (28.2, -11.6, 21.0)),
               bos('isik_stop_s', (-26.4, 13.4, 16.6)), bos('isik_stop_d', (-26.4, -13.4, 16.6)),
               bos('isik_tepe_kabin', (15.0, 0, CAB_Z + 3.0)), bos('isik_tepe_kure', (KURE[0], 0, KURE[2] + KURE_R + 4.0))]
    ebeveyn(govde_parca + govde_kontur + [egzoz] + isikler + tekerlekler, kok)
    ebeveyn(silah_parca + silah_kontur + [namlu_ucu], silah)
    ebeveyn([silah], kok)
    return kok


kur()
A.disa_aktar(CIKTI, 'vakum')
