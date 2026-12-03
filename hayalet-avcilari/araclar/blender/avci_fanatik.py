"""Hayalet Avcıları AVC1: Fanatik (MS10, erkek, karate gi), gerçek 3B Blender modeli (www/model/avci-fanatik.glb).

Çalıştırma (başsız): blender -b -P araclar/blender/avci_fanatik.py -- [glb] [render]
Hedef görünüm: gorsel/hamblender/MS10.png, ref-fanatik.png, kostümler gorsel/ham3d/D05.png alt satır (beyaz gi, kırmızı gi, lacivert + sarı saç).
Sözleşme avci_ortak.py başlığında; ortak baş/yüz/el kurucuları avci_yz1013.py'de. Dinlenme duruşu: kollar aşağıda, eller boş.
Malzeme adları: sözleşme seti (ten sac ust pant bot bot_metal kemer ...) + 'bant' (kırmızı alın bandı). Eşleme: ust = gi üstü (kostümle
değişir), pant = gi pantolonu (beyaz kalır), kemer = siyah kuşak ve gi altındaki siyah V yaka, bot = siyah ayakkabı, bot_metal = beyaz
taban ve bağ. Kostüm 3 (Ejder Ustası: lacivert gi, sarı saç) eklentileri 'kostum3_*' adlı ve gizli=1 işaretlidir.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avci_ortak as A  # noqa: E402
import avci_yz1013 as Y  # noqa: E402

SCRATCH = os.environ.get('AVCI_SCRATCH', '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/avci3d/fanatik')

KOSTUM = {
    1: {'ten': '#f4cba3', 'sac': '#33282b', 'ust': '#f3f0f2', 'ust_acik': '#dcd8de', 'pant': '#f1eef0', 'bot': '#1f1f26', 'bot_metal': '#f0eef2',
        'kemer': '#131216', 'toka': '#c4ccd8', 'kas': '#1c1417', 'bant': '#e0262e', 'agiz': '#9a4a38', 'goz_iris': '#1a110f'},
    2: {'ten': '#f4cba3', 'sac': '#33282b', 'ust': '#d92b2b', 'ust_acik': '#b32020', 'pant': '#f1eef0', 'bot': '#1f1f26', 'bot_metal': '#f0eef2',
        'kemer': '#131216', 'toka': '#c4ccd8', 'kas': '#1c1417', 'bant': '#e0262e'},
    3: {'ten': '#f4cba3', 'sac': '#e8b23a', 'ust': '#27304d', 'ust_acik': '#3a4468', 'pant': '#f1eef0', 'bot': '#1f1f26', 'bot_metal': '#f0eef2',
        'kemer': '#131216', 'toka': '#c4ccd8', 'kas': '#a8741c', 'bant': '#e0262e', 'altin': '#f0b830'},
}
PALET = dict(KOSTUM[1])
PALET['altin'] = '#f0b830'

B = Y.Bas(11.0, 11.0, 10.6, 74.4, 2.6, jaw=0.2)
HC = Vector((0, 77.2, -1.3))
HR = (14.2, 13.4, 13.6)
SAC_UCGEN = 1300

GOVDE = [(30.5, 11.2, 7.4, 0.3), (36.0, 11.9, 7.7, 0.4), (43.0, 12.5, 8.0, 0.5), (50.0, 12.9, 8.2, 0.6),
         (55.5, 12.7, 7.6, 0.5), (58.4, 10.6, 6.7, 0.4), (59.6, 6.4, 5.4, 0.4)]


def govde_z(x, y, yon=1, kay=0.12):
    rx, rz, cz = Y.ip(GOVDE, y)
    q = min(abs(x) / rx, 0.999)
    return cz + yon * rz * (1 - q ** 2.6) ** (1 / 2.6) + yon * kay


def govde_kur():
    A.loft('govde_gi', [A.dikey(y, rx, rz, 0, cz, 2.6) for y, rx, rz, cz in GOVDE], 'ust', 'govde', seg=20)
    # gi etek kısmı kemerin altına iner
    A.loft('gi_etek', [A.dikey(26.6, 12.6, 8.4, 0, 0.4, 2.8), A.dikey(28.5, 13.3, 8.9, 0, 0.4, 2.8), A.dikey(32.5, 12.4, 8.3, 0, 0.4, 2.8)],
           'ust', 'govde', seg=20, kapak=(True, False))
    # siyah iç tişört (V yaka) ve çapraz yaka bantları
    A.tup('v_ic', [(0, 60.4, 5.3), (0, 55.0, 7.0), (0, 49.0, govde_z(0, 49) - 0.3)], lambda t: 2.4 - 1.2 * t, 'kemer', 'govde',
          yan=(1, 0, 0), yassi=0.4, genis=1.2, n=5, kenar=6, kontur=False)
    for yon in (-1, 1):
        yol = [(yon * 6.4, 60.4), (yon * 4.4, 55.0), (yon * 2.6, 51.0), (yon * 0.4, 47.5)] if yon > 0 else \
              [(yon * 6.0, 60.4), (yon * 3.6, 55.0), (yon * 1.2, 51.0), (-yon * 1.6, 47.0)]
        A.tup('yaka', [(x, y, govde_z(x, y, 1, 0.5)) for x, y in yol], lambda t: 1.7, 'ust', 'govde', yan=(1, 0, 0), yassi=0.62, genis=1.0,
              n=7, kenar=7, kontur=False)
    A.loft('yaka_arka', [A.dikey(58.2, 7.3, 6.5, 0, 0.5, 2.2), A.dikey(60.2, 6.8, 6.0, 0, 0.7, 2.2), A.dikey(61.6, 5.9, 5.2, 0, 0.9, 2.2)],
           'ust', 'govde', seg=18, kontur=False)
    # siyah kuşak, düğüm ve iki uç
    A.loft('kusak', [A.dikey(30.8, 12.7, 8.6, 0, 0.4, 3), A.dikey(31.6, 13.8, 9.3, 0, 0.4, 3), A.dikey(35.4, 13.8, 9.3, 0, 0.4, 3),
                     A.dikey(36.2, 12.8, 8.6, 0, 0.4, 3)], 'kemer', 'govde', seg=20, kontur=False)
    A.kutu('dugum', (1.0, 33.6, 9.3), (6.0, 5.0, 3.0), 'kemer', 'govde', yr=1.0, don=(0, 0, 0.35), kontur=False)
    A.kutu('kusak_uc1', (-2.2, 27.8, 9.3), (3.2, 10.0, 1.7), 'kemer', 'govde', yr=0.6, don=(0, 0, 0.12), kontur=False)
    A.kutu('kusak_uc2', (3.6, 28.6, 9.0), (3.2, 9.0, 1.7), 'kemer', 'govde', yr=0.6, don=(0, 0, -0.18), kontur=False)


def kalca_kur():
    A.loft('kalca_pant', [A.dikey(23.0, 11.6, 7.4, 0, 0.4, 3), A.dikey(26.5, 12.8, 8.1, 0, 0.4, 3), A.dikey(31, 12.6, 8.0, 0, 0.4, 3),
                          A.dikey(33.4, 11.6, 7.4, 0, 0.4, 3)], 'pant', 'kalca', seg=20)


def bacak_kur(yon):
    X = yon * 7.0
    ad = lambda n: A.yan_ad(n, yon)
    A.kapsul('uyluk', (X, 30.4, 0.3), (X, 15.5, 0.3), 6.3, 5.9, 'pant', ad('bacak'), genis=1.05, seg=14, halka_sayi=5)
    A.kapsul('baldir', (X, 15.5, 0.3), (X, 9.8, 0.4), 5.9, 5.2, 'pant', ad('diz'), genis=1.04, seg=14, halka_sayi=5)
    A.loft('pac', [A.dikey(9.2, 4.9, 4.9, X, 0.5), A.dikey(10.4, 6.0, 6.0, X, 0.5), A.dikey(11.8, 6.1, 6.1, X, 0.5), A.dikey(12.4, 5.5, 5.5, X, 0.5)],
           'pant', ad('diz'), seg=16, kontur=False)
    z_h = [(-6.0, 3.9, 4.6, 3.6), (-3.5, 4.1, 5.5, 4.0), (1.0, 4.0, 5.8, 3.9), (6.0, 3.5, 5.8, 3.4), (10.0, 3.0, 5.0, 2.9),
           (12.4, 2.5, 3.6, 2.3), (13.4, 2.3, 2.0, 1.5)]
    A.loft('ayak', [A.ileri(z, rx, ry, X, cy, 2.8) for z, cy, rx, ry in z_h], 'bot', ad('bilek'), seg=14)
    A.kutu('taban', (X, 1.2, 3.6), (12.4, 2.6, 20.6), 'bot_metal', ad('bilek'), yr=1.1, kontur=False)
    A.kutu('bag', (X, 6.4, 5.6), (11.0, 1.6, 4.6), 'bot_metal', ad('bilek'), yr=0.6, kontur=False)


def kol_kur(yon):
    X = yon * 14.0
    ad = lambda n: A.yan_ad(n, yon)
    A.kapsul('kol_ust', (X, 54.4, 0), (X, 45.0, 0), 5.5, 5.4, 'ust', ad('kol'), seg=14, halka_sayi=5)
    A.kapsul('kol_alt', (X, 45.0, 0), (X, 42.2, 0), 5.4, 5.4, 'ust', ad('dirsek'), seg=14, halka_sayi=3, kontur=False)
    A.loft('manset', [A.dikey(40.6, 5.0, 5.0, X, 0), A.dikey(41.2, 6.3, 6.3, X, 0), A.dikey(44.2, 6.5, 6.5, X, 0), A.dikey(45.0, 5.8, 5.8, X, 0)],
           'ust', ad('dirsek'), seg=16)
    A.kapsul('on_kol', (X, 43.6, 0), (X, 37.2, 0.1), 3.9, 3.2, 'ten', ad('dirsek'), seg=12, halka_sayi=5)
    Y.el_kur(yon, X, 36.0, ad('el'))


def bas_kur():
    Y.kafa_kur(B, boyun=(55.5, 65.0), boyun_r=4.2)
    Y.yuz_kur(B, gx=5.5, gdy=-0.9, goz=(2.5, 3.1), goz_don=0.42, kas=[(1.6, 74.4 + 2.4), (5.0, 74.4 + 4.1), (8.8, 74.4 + 5.0)], kas_r=2.0, kirpik=1.2)


def bant_kur():
    y0 = 78.0
    A.loft('alin_bandi', [A.dikey(y0, 13.4, 13.5, 0, -1.5, 2.3), A.dikey(y0 + 0.6, 14.0, 13.9, 0, -1.5, 2.3), A.dikey(y0 + 3.4, 14.1, 14.0, 0, -1.5, 2.3),
                          A.dikey(y0 + 4.0, 13.6, 13.6, 0, -1.5, 2.3)], 'bant', 'bas', seg=24, kapak=(False, False), kontur=False)
    A.kure('bant_dugum', (-2.0, 80.0, -15.4), (3.0, 3.0, 2.0), 'bant', 'bas', seg=10, halka_sayi=6, kontur=False)
    A.tup('bant_uc1', [(-2.0, 79.5, -15.5), (-10.0, 76.0, -17.0), (-21.0, 74.0, -11.0)], lambda t: 1.5, 'bant', 'bas', yan=(0, 1, 0), yassi=0.3,
          genis=2.4, n=6, kenar=6, kontur=False)
    A.tup('bant_uc2', [(-1.5, 79.5, -15.5), (-4.0, 72.0, -18.0), (-3.0, 62.0, -18.5)], lambda t: 1.5, 'bant', 'bas', yan=(1, 0, 0), yassi=0.3,
          genis=2.3, n=6, kenar=6, kontur=False)


def sac_kur():
    def e_fn(az):
        c = math.cos(az)
        return 12 + 22 * c ** 1.4 if c > 0 else 12 + 52 * c

    Y.kupu('sac_kutle', HC, HR, e_fn)                      # iç kütle (yalnız dış siluet konturu için)
    T = lambda *a, **k: Y.tutam(HC, HR, 't', *a, kontur=False, **k)
    # kökten uca incelen, ucu savrulan ayrık perçemler: iki kat (iç alt kat kalın, üst kat uzun)
    alt = [(0, 60, 9.0, 6.0, 0.8, 0.2), (45, 55, 9.0, 6.0, 0.9, 0.1), (-45, 55, 9.0, 6.0, -0.9, 0.1), (90, 45, 8.0, 5.6, 0.8, 0.0), (-90, 45, 8.0, 5.6, -0.8, 0.0),
           (135, 50, 9.0, 6.0, 0.5, 0.0), (-135, 50, 9.0, 6.0, -0.5, 0.0), (180, 55, 9.0, 6.0, 0.0, 0.0)]
    for az, el, boy, en, ca, ce in alt:
        T(az, el, boy * 0.9, en * 1.2, ca=ca * 0.4, ce=ce * 0.5, g=0.3, out=0.9, gom=0.86, rf=Y.sivri(en * 1.2, 0.5), n=6, kenar=8, yassi=1.0)
    ust = [(0, 74, 13.0, 5.0, 1.0, 0.5), (-30, 68, 13.5, 5.0, -0.9, 0.6), (30, 68, 12.5, 5.0, 1.1, 0.4), (-62, 62, 12.0, 4.8, -1.0, 0.3),
           (62, 62, 12.0, 4.8, 1.0, 0.3), (-100, 56, 11.0, 4.8, -0.9, 0.2), (100, 56, 11.0, 4.8, 0.9, 0.2), (150, 62, 12.5, 5.0, 0.5, 0.3),
           (-150, 62, 12.5, 5.0, -0.5, 0.3), (180, 72, 12.5, 5.0, 0.0, 0.5), (12, 52, 11.0, 4.6, 1.3, -0.1), (-14, 52, 11.0, 4.6, -1.2, -0.1),
           (-50, 48, 10.0, 4.4, -1.1, -0.2), (50, 48, 10.0, 4.4, 1.1, -0.2), (120, 40, 10.0, 4.6, 0.6, 0.0), (-120, 40, 10.0, 4.6, -0.6, 0.0)]
    for az, el, boy, en, ca, ce in ust:
        T(az, el, boy * 0.78, en * 1.25, ca=ca * 0.55, ce=ce * 0.5, g=0.5, ha=0.5 if ca > 0 else -0.5, out=1.0, gom=0.92, rf=Y.sivri(en * 1.25, 0.45), n=7, kenar=8, yassi=0.95)
    for az, el, ca, he in ((18, 62, 1.0, -0.3), (-24, 66, -1.0, -0.3), (2, 76, 0.8, 0.2)):
        T(az, el, 15.0, 6.2, ca=ca, ce=0.2, g=0.55, he=he, out=0.55, gom=0.9, rf=Y.sivri(6.2, 0.3), n=8, kenar=9, yassi=0.8)
    for yon in (-1, 1):                                              # favori ve şakak sarkıtı
        T(yon * 88, 8, 7.0, 3.6, g=1.2, gom=0.94, kenar=7, yassi=0.8, out=0.25, rf=Y.sivri(3.6, 0.3))
        T(yon * 76, 18, 8.0, 4.0, g=0.9, gom=0.94, kenar=7, yassi=0.8, out=0.3, rf=Y.sivri(4.0, 0.25))
    for az in (155, 205):                                            # ense
        T(az, -14, 8.0, 5.0, g=0.9, gom=0.85, out=0.3, rf=Y.sivri(5.0, 0.3))


def kostum_kur():
    def ozel(ad, parcalar, merkez, k):
        A.ozel_birlestir(parcalar, ad, merkez, gizli=1, kostum=k)
    for yon in (-1, 1):
        ad = 'sag' if yon > 0 else 'sol'
        yol = [(yon * 6.0, 60.4), (yon * 3.9, 55.0), (yon * 2.2, 51.0)] if yon > 0 else [(yon * 5.6, 60.4), (yon * 3.2, 55.0), (yon * 1.0, 51.0)]
        t = A.tup('y', [(x, y, govde_z(x, y, 1, 0.9)) for x, y in yol], lambda t_: 0.62, 'altin', 'govde', yan=(1, 0, 0), yassi=0.6, n=6, kenar=5, ozel=True)
        ozel(f'kostum3_yaka_{ad}', [t], (yon * 4, 56, 8), 3)
        m = A.loft('m', [A.dikey(44.3, 6.6, 6.6, yon * 14, 0), A.dikey(44.8, 6.7, 6.7, yon * 14, 0), A.dikey(45.3, 6.6, 6.6, yon * 14, 0)],
                   'altin', A.yan_ad('dirsek', yon), seg=16, kapak=(False, False), ozel=True)
        ozel(f'kostum3_manset_{ad}', [m], (yon * 14, 44.8, 0), 3)
    s1 = A.kutu('s', (1.0, 33.6, 10.3), (5.0, 1.0, 0.8), 'altin', 'govde', yr=0.3, don=(0, 0, 0.35), ozel=True)
    s2 = A.kutu('s', (-2.2, 27.8, 10.3), (1.0, 8.0, 0.8), 'altin', 'govde', yr=0.3, ozel=True)
    s3 = A.kutu('s', (3.6, 28.6, 10.0), (1.0, 7.0, 0.8), 'altin', 'govde', yr=0.3, ozel=True)
    ozel('kostum3_kusak_serit', [s1, s2, s3], (0, 30, 10), 3)


def kur():
    A.sifirla()
    A.malzeme_seti(PALET)
    A.eklemleri_kur(Y.eklem_listesi(omuz=(14, 56), bas=(0, 60, 2)))
    govde_kur()
    kalca_kur()
    for yon in (1, -1):
        bacak_kur(yon)
        kol_kur(yon)
    bas_kur()
    bant_kur()
    sac_kur()
    kostum_kur()
    A.eklem_don('bas', -0.22)
    A.bos('silah_tutamak', (14, 34.2, 0.4), 'elSag')
    A.bitir(kontur_kalin=0.7, kontur_oran=0.3, oranlar={'bas': 0.2})


def main():
    bayrak = A.baslat()
    kur()
    n = A.ucgen_say(('kostum',))
    print('ÜÇGEN (kostüm eklentileri hariç):', n, ' hepsi:', A.ucgen_say())
    if 'glb' in bayrak:
        A.disa_aktar('fanatik')
    if 'render' in bayrak:
        os.makedirs(SCRATCH, exist_ok=True)
        Y.isik_olcek(0.45)
        if os.environ.get('AVCI_KAFA'):
            A.render_gorunumler(os.path.join(SCRATCH, 'kafa'), {'on': (0, -1, 0), 'uc4': (-1, -1, 0.25), 'yan': (1, 0, 0), 'arka': (0, 1, 0)}, 640, 640, 36, (0, 0, 76), ornek=24)
        else:
            Y.isik_olcek(0.45)
            A.render_gorunumler(os.path.join(SCRATCH, 'r'), ornek=24)


if __name__ == '__main__':
    main()
