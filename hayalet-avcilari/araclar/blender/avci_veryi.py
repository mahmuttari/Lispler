"""Hayalet Avcıları AVC1: Veryi (erkek), gerçek 3B Blender modeli (www/model/avci-veryi.glb).

Çalıştırma: blender -b -P hayalet-avcilari/araclar/blender/avci_veryi.py -- [glb] [render]
Hedef: gorsel/hamblender/MS02.png (kahverengi deri ceket, yeşil kargo pantolon, bağcıklı bot, kemer keseleri, yana taranmış kahverengi saç).
Sözleşme: avci_ortak.py başlığı. Ölçüler uc-avci.js veryiIskelet (kalca 32, omuz ±14/56, baş 60). Kinkin yüz/baş kurucuları (avci_kinkin) kullanılır,
baş+saç 0.80 ölçeklenir (paftada baş+saç boyun %28'i). Silah yok; eller boş. 'silah_tutamak' elSag altında.
Kostüm 2 (Asker): kostum2_kasket, kostum2_apolet_sag/sol. Kostüm 3 (Bronz Şampiyon): kostum3_celenk, kostum3_madalya, kostum3_omuz_sag/sol,
kostum3_manset_sag/sol (hepsi gizli=1). Malzeme adları standart + 'ic' (iç tişört), 'serit' (ön şerit), 'taban', 'bag' (bağcık), 'altin'.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avci_ms_yardim as Y  # noqa: E402
A, K = Y.A, Y.K

SCRATCH = os.path.join(Y.SCR, 'veryi')

KOSTUM = {
    1: {'ten': '#f3c9a0', 'sac': '#8a4526', 'ust': '#6a3820', 'ust_acik': '#845030', 'pant': '#5f7e2c', 'bot': '#5a3a22', 'bot_metal': '#9aa3af',
        'kemer': '#5a3a20', 'toka': '#b8bfc9', 'kas': '#4a2716', 'ic': '#dcb274', 'serit': '#6e6a66', 'taban': '#3a2616', 'bag': '#d38a46'},
    2: {'ten': '#f3c9a0', 'sac': '#1f1f1f', 'ust': '#1f5e1a', 'ust_acik': '#2f7a28', 'pant': '#244d1e', 'bot': '#3a2a20', 'kas': '#161616',
        'kemer': '#6a4a22', 'toka': '#d4a017', 'altin': '#d4a017', 'ic': '#c9b27a', 'serit': '#3d5a37'},
    3: {'ten': '#f3c9a0', 'sac': '#fbbf24', 'ust': '#92400e', 'ust_acik': '#b5651d', 'pant': '#3f6d24', 'bot': '#8a5a2a', 'kemer': '#6a3a14',
        'toka': '#fbbf24', 'altin': '#fbbf24', 'kas': '#7a4a10', 'ic': '#dcb274'},
}
PALET = dict(KOSTUM[1])
PALET['altin'] = '#fbbf24'
PALET['kirmizi'] = '#c9302c'

EKL = [(a, b, tuple(14 if v == 15 else (-14 if v == -15 else v) for v in c) if a.startswith(('omuz', 'kol', 'dirsek', 'el')) else c) for a, b, c in A.EKLEMLER]


def sac_kur():
    # pürüzsüz taranmış saç: büyük kütle + birkaç yumuşak balon; kâkül -X'e akar, tepede tek geniş dalga
    Y.sac_kutlesi(hacim=[((0, 83, 1), (9.0, 7.0, 9.0)), ((-6, 82, 8), (7.5, 5.5, 6.0)), ((7, 81, 6), (6.5, 5.0, 6.0)),
                         ((0, 77, -8), (9.5, 8.0, 7.0)), ((-9, 79, -3), (6, 6, 8)), ((9, 79, -3), (6, 6, 8))], hedef=2600, voksel=0.55, yumusat=(0.8, 12))
    Y.tutam('k', 14, 60, 15.5, 8.4, ca=-1.3, ce=-0.5, g=0.25, gom=0.9, out=0.15, n=7, ha=-0.3, kenar=9)
    Y.tutam('k', -18, 56, 14.5, 8.0, ca=-1.1, ce=-0.45, g=0.3, gom=0.9, out=0.15, n=7, kenar=9)
    for yon in (-1, 1):
        Y.tutam('f', yon * 82, 4, 7.5, 3.8, g=1.0, gom=0.94, kenar=7, n=5, yassi=0.8, out=0.3)


def kostum_kur():
    def ozel(ad, parcalar, merkez, k):
        A.ozel_birlestir(parcalar, ad, merkez, gizli=1, kostum=k)
    # --- kostüm 2: asker kasketi + apolet
    kub = A.kure('kasket_kubbe', (0, 83.0, 1.2), (14.4, 7.6, 14.0), 'ust', 'bas', ozel=True, seg=16, halka_sayi=7)
    bant = A.loft('kasket_bant', [A.dikey(77.2, 14.0, 13.5, 0, 0.8, 2.4), A.dikey(81.0, 14.9, 14.4, 0, 0.8, 2.4)], 'ust', 'bas', seg=20,
                  kapak=(False, False), ozel=True)
    siper = A.kure('siper', (0, 78.0, 13.5), (11.5, 1.6, 7.0), 'ust', 'bas', ozel=True, seg=12, halka_sayi=5)
    rozet = A.kure('rozet', (0, 80.2, 15.4), (2.6, 2.6, 0.9), 'altin', 'bas', ozel=True, seg=8, halka_sayi=5)
    ozel('kostum2_kasket', [kub, bant, siper, rozet], (0, 80, 2), 2)
    for yon in (-1, 1):
        ad = 'sag' if yon > 0 else 'sol'
        o = A.kutu('apolet', (yon * 13.2, 60.4, 0), (7.6, 1.4, 6.6), 'altin', 'govde', yr=0.5, don=(0, 0, -yon * 0.36), ozel=True)
        ozel(f'kostum2_apolet_{ad}', [o], (yon * 13.2, 60.4, 0), 2)
    # --- kostüm 3: altın çelenk, madalya, omuz ve manşet
    yap = []
    for i in range(9):
        a = math.radians(50 + i * 32.5)
        yap.append(A.kure('yaprak', (math.sin(a) * 14.2, 78.0, math.cos(a) * 13.0 + 0.4), (3.0, 1.4, 1.8), 'altin', 'bas', don=(0, a, 0.5),
                          ozel=True, seg=6, halka_sayi=4))
    ozel('kostum3_celenk', yap, (0, 78, 0.4), 3)
    m = A.kure('madalya', (6.4, 47.0, 8.6), (2.6, 2.6, 0.6), 'altin', 'govde', ozel=True, seg=10, halka_sayi=5)
    s = A.kutu('serit_k', (6.4, 51.6, 7.6), (2.2, 6.0, 0.7), 'kirmizi', 'govde', yr=0.3, ozel=True)
    ozel('kostum3_madalya', [m, s], (6.4, 49, 8), 3)
    for yon in (-1, 1):
        ad = 'sag' if yon > 0 else 'sol'
        p = [A.kure('z', (yon * 14.0, 60.2, 0.1), (7.0, 3.4, 7.6), 'altin', 'govde', don=(0, 0, -yon * 0.45), seg=10, halka_sayi=6, ozel=True)]
        ozel(f'kostum3_omuz_{ad}', p, (yon * 14, 60, 0), 3)
        o = A.loft('m', [A.dikey(37.4, 3.6, 3.6, yon * 14, 0.1), A.dikey(37.9, 4.1, 4.1, yon * 14, 0.1), A.dikey(40.1, 4.1, 4.1, yon * 14, 0.1),
                         A.dikey(40.6, 3.6, 3.6, yon * 14, 0.1)], 'altin', A.yan_ad('dirsek', yon), seg=12, ozel=True)
        ozel(f'kostum3_manset_{ad}', [o], (yon * 14, 39, 0), 3)


def kur():
    A.sifirla()
    A.malzeme_seti(PALET)
    A.eklemleri_kur(EKL)
    Y.ceket_govde(alt_cep=None)
    K.kalca_kur()
    for yon in (1, -1):
        Y.bacak_gen(yon, bag='bag')
        Y.kol_gen(yon, ust='ust', manset='ust_acik', Xk=14.0)
    K.bas_kur()
    sac_kur()
    Y.olcekle('bas', 0.80, (0, 62, 1.5))
    kostum_kur()
    A.eklem_don('bas', -0.26)
    A.bos('silah_tutamak', (14, 34.2, 0.4), 'elSag')
    A.bitir(kontur_kalin=0.75, kontur_oran=0.3, oranlar={'bas': 0.2})


def main():
    bayrak = A.baslat()
    kur()
    n = A.ucgen_say(('kostum',))
    print('ÜÇGEN (kostüm eklentileri hariç):', n, ' hepsi:', A.ucgen_say())
    if 'glb' in bayrak:
        A.disa_aktar('veryi')
    if 'render' in bayrak:
        Y.render4(SCRATCH)


if __name__ == '__main__':
    main()
