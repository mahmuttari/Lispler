"""Hayalet Avcıları AVC1: Marli (kod adı mark, kadın), gerçek 3B Blender modeli (www/model/avci-mark.glb).

Çalıştırma: blender -b -P hayalet-avcilari/araclar/blender/avci_mark.py -- [glb] [render]
Hedef: gorsel/hamblender/MS04.png (yeşil gömlek, gri kargo pantolon, bağcıklı bot, sırt çantası, omuza inen dalgalı kahverengi saç).
Sözleşme: avci_ortak.py başlığı. Ölçüler uc-avci.js markIskelet (kalca 32, omuz ±14/56, baş 60). Kinkin yüz/baş kurucuları (avci_kinkin) kullanılır,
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

SCRATCH = os.path.join(Y.SCR, 'mark')

KOSTUM = {
    1: {'ten': '#f3c9a0', 'sac': '#8d5632', 'ust': '#4b8a3a', 'ust_acik': '#63a24c', 'pant': '#6c6a72', 'bot': '#6a4228', 'bot_metal': '#9aa3af',
        'kemer': '#7a4a2a', 'toka': '#b8bfc9', 'kas': '#4a2716', 'ic': '#c9d9b0', 'serit': '#3f7632', 'taban': '#3a2616', 'bag': '#e0b050',
        'canta': '#7c4a1e'},
    2: {'ten': '#f3c9a0', 'sac': '#1f2937', 'ust': '#2c4fe0', 'ust_acik': '#4a6af0', 'pant': '#6c6a72', 'bot': '#6a4228', 'kas': '#161616',
        'serit': '#2540b8', 'ic': '#c9d0ee'},
    3: {'ten': '#f3c9a0', 'sac': '#7c2d12', 'ust': '#d79a10', 'ust_acik': '#f0b82a', 'pant': '#6c6a72', 'bot': '#6a4228', 'kas': '#4a1c08',
        'altin': '#f0b82a', 'serit': '#b07c08', 'ic': '#f0e2b0', 'toka': '#f0c040'},
}
PALET = dict(KOSTUM[1])
PALET['altin'] = '#f0b82a'

EKL = [(a, b, tuple(14 if v == 15 else (-14 if v == -15 else v) for v in c) if a.startswith(('omuz', 'kol', 'dirsek', 'el')) else c) for a, b, c in A.EKLEMLER]


def sac_kur():
    # omuza inen dalgalı saç: kütle + yan sarkıtlar + arka kütle; kâkül yana taranmış
    hac = [((0, 83, 1), (9.0, 7.0, 9.0)), ((-6, 82, 8), (7.5, 5.5, 6.0)), ((7, 81, 6), (6.5, 5.0, 6.0)),
           ((0, 70, -10), (13.5, 14.0, 7.5)), ((0, 60, -12), (12.0, 9.0, 6.0))]
    for yon in (-1, 1):
        hac += [((yon * 15.0, 71, 1.5), (5.2, 9.5, 8.0)), ((yon * 15.6, 62, 0.0), (5.4, 7.0, 6.8)), ((yon * 14.4, 55, -1.5), (5.8, 5.4, 5.8)),
                ((yon * 13.0, 56, -8), (6.5, 6.0, 5.5))]
    Y.sac_kutlesi(hacim=hac, hedef=3000, voksel=0.55, yumusat=(0.8, 12))
    Y.tutam('k', 14, 60, 15.5, 8.4, ca=-1.3, ce=-0.5, g=0.25, gom=0.9, out=0.15, n=7, ha=-0.3, kenar=9)
    Y.tutam('k', -18, 56, 14.5, 8.0, ca=-1.1, ce=-0.45, g=0.3, gom=0.9, out=0.15, n=7, kenar=9)
    # kirpikler (göz dış köşesinde)
    for yon in (-1, 1):
        yol = [(yon * 9.4, 74.3), (yon * 10.8, 75.4), (yon * 12.0, 76.6)]
        A.tup('kirpik', [(x, y, K.yuz_z(x, y, 0.2)) for x, y in yol], K.uc_yuvarla(0.5), 'goz_bebek', 'bas', yan=(0, 1, 0), n=5, kenar=5, kontur=False)


def canta_kur():
    A.kutu('canta', (0, 47.0, -10.8), (15.0, 17.0, 6.0), 'canta', 'govde', yr=1.8)
    A.kutu('canta_kapak', (0, 52.0, -13.2), (15.6, 8.0, 2.4), 'canta', 'govde', yr=1.2, kontur=False)
    A.kure('canta_toka', (0, 49.0, -14.7), (1.1, 1.1, 0.8), 'altin', 'govde', seg=8, halka_sayi=5, kontur=False)
    for yon in (-1, 1):
        yol = [(yon * 6.2, 58.8, K.govde_z(yon * 6.2, 58.8, 1, 0.3)), (yon * 7.2, 56.4, 7.0), (yon * 8.6, 50.0, 7.6),
               (yon * 8.2, 40.0, 7.4)]
        A.tup('askı_on', yol, lambda t: 1.0, 'canta', 'govde', yan=(1, 0, 0), yassi=0.4, genis=1.7, n=7, kenar=6, kontur=False)
        yol2 = [(yon * 6.2, 59.0, K.govde_z(yon * 6.2, 59.0, -1, 0.3)), (yon * 8.0, 54.0, -9.0), (yon * 8.6, 46.0, -9.4)]
        A.tup('askı_arka', yol2, lambda t: 1.0, 'canta', 'govde', yan=(1, 0, 0), yassi=0.4, genis=1.7, n=5, kenar=6, kontur=False)
        yol3 = [(yon * 6.2, 58.9, K.govde_z(yon * 6.2, 58.9)), (yon * 10.6, 60.6, 0), (yon * 8.0, 58.9, K.govde_z(yon * 8.0, 58.9, -1))]
        A.tup('askı_omuz', yol3, lambda t: 1.0, 'canta', 'govde', yan=(0, 0, 1), yassi=0.4, genis=1.7, n=5, kenar=6, kontur=False)


def kostum_kur():
    """Kostüm 2 (Mavi) yalnız renk. Kostüm 3 (Altın Maceracı): kostum3_omuz_sag/sol, kostum3_manset_sag/sol, kostum3_bot_sag/sol, kostum3_yaka."""
    for yon in (-1, 1):
        ad = 'sag' if yon > 0 else 'sol'
        p = [A.kure('z', (yon * 14.0, 60.2, 0.1), (7.0, 3.4, 7.6), 'altin', 'govde', don=(0, 0, -yon * 0.45), seg=10, halka_sayi=6, ozel=True)]
        A.ozel_birlestir(p, f'kostum3_omuz_{ad}', (yon * 14, 60, 0), gizli=1, kostum=3)
        o = A.loft('m', [A.dikey(37.4, 3.6, 3.6, yon * 14, 0.1), A.dikey(37.9, 4.1, 4.1, yon * 14, 0.1), A.dikey(40.1, 4.1, 4.1, yon * 14, 0.1),
                         A.dikey(40.6, 3.6, 3.6, yon * 14, 0.1)], 'altin', A.yan_ad('dirsek', yon), seg=12, ozel=True)
        A.ozel_birlestir([o], f'kostum3_manset_{ad}', (yon * 14, 39, 0), gizli=1, kostum=3)
        b = A.loft('bt', [A.dikey(3.9, 5.6, 5.8, yon * 7, 0.5), A.dikey(4.4, 6.0, 6.2, yon * 7, 0.5), A.dikey(6.3, 6.0, 6.2, yon * 7, 0.5),
                          A.dikey(6.8, 5.6, 5.8, yon * 7, 0.5)], 'altin', A.yan_ad('diz', yon), seg=16, ozel=True)
        A.ozel_birlestir([b], f'kostum3_bot_{ad}', (yon * 7, 5.3, 0.5), gizli=1, kostum=3)
    y1 = A.loft('yk', [A.dikey(62.8, 6.7, 6.2, 0, 0.8), A.dikey(63.3, 7.0, 6.5, 0, 0.8), A.dikey(64.2, 6.4, 5.9, 0, 0.8)], 'altin', 'govde',
                seg=22, kapak=(False, False), ozel=True)
    A.ozel_birlestir([y1], 'kostum3_yaka', (0, 63.4, 0.8), gizli=1, kostum=3)


def kur():
    A.sifirla()
    A.malzeme_seti(PALET)
    A.eklemleri_kur(EKL)
    Y.ceket_govde(alt_cep=39.0, gogus=False, seritli=True, kese=False)
    canta_kur()
    K.kalca_kur()
    for yon in (1, -1):
        Y.bacak_gen(yon, bag='bag', pr=(5.6, 5.1))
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
        A.disa_aktar('mark')
    if 'render' in bayrak:
        Y.render4(SCRATCH)


if __name__ == '__main__':
    main()
