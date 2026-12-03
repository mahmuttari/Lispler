"""Hayalet Avcıları AVC1: Silsen (MS11, kadın, yeşil tunik), gerçek 3B Blender modeli (www/model/avci-silsen.glb).

Çalıştırma (başsız): blender -b -P araclar/blender/avci_silsen.py -- [glb] [render]
Hedef görünüm: gorsel/hamblender/MS11.png, ref-silsen.png, kostümler gorsel/ham3d/D06.png 1.-2. hücre (Bahar yeşil, Lale kırmızı + siyah saç);
kostüm 3 (Altın Lale) oyundaki renk tablosundan (altın tunik, kahve saç).
Sözleşme avci_ortak.py başlığında; baş/yüz/el kurucuları avci_yz1013.py'de. Dinlenme duruşu: kollar aşağıda, eller boş, silah yok.
Malzemeler: sözleşme seti; ust = tunik (etek, kol, yaka), ust_acik = tunik şeritleri (kol ağzı, yaka), pant = tayt, bot = bot, bot_metal = bot tabanı,
kemer = deri kemer, toka = kemer tokası, altin = papatya merkezi. Papatya yaprakları goz_beyaz malzemesindedir.
Kostüm 3 eklentileri 'kostum3_*' adlı ve gizli=1 işaretlidir.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avci_ortak as A  # noqa: E402
import avci_yz1013 as Y  # noqa: E402

SCRATCH = os.environ.get('AVCI_SCRATCH', '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/avci3d/silsen')

_TABAN = {'ten': '#f4cba3', 'pant': '#4a2c25', 'bot': '#6a3a27', 'bot_metal': '#d6b896', 'kemer': '#5e3a22', 'toka': '#e8b030',
          'kas': '#4a2716', 'agiz': '#a34a3a', 'goz_iris': '#3a2014', 'altin': '#f2c230'}
KOSTUM = {
    1: dict(_TABAN, sac='#7a3a28', ust='#34a046', ust_acik='#58bd66'),
    2: dict(_TABAN, sac='#2a2426', ust='#d9283e', ust_acik='#ee5266', kas='#241618'),
    3: dict(_TABAN, sac='#7a3a28', ust='#e6a923', ust_acik='#f3c95c', toka='#f4d56a'),
}
PALET = dict(KOSTUM[1])

B = Y.Bas(11.8, 10.9, 10.6, 74.2, 2.4, jaw=0.3)
HC = Vector((0, 76.0, -1.2))
HR = (14.4, 13.4, 14.0)

GOVDE = [(30.5, 10.0, 6.8, 0.3), (36.0, 10.2, 7.0, 0.4), (43.0, 10.9, 7.3, 0.5), (50.0, 11.7, 7.6, 0.6),
         (55.5, 12.0, 7.2, 0.5), (58.4, 10.0, 6.4, 0.4), (59.8, 6.0, 5.2, 0.4)]


def govde_z(x, y, yon=1, kay=0.12):
    rx, rz, cz = Y.ip(GOVDE, y)
    q = min(abs(x) / rx, 0.999)
    return cz + yon * rz * (1 - q ** 2.6) ** (1 / 2.6) + yon * kay


def govde_kur():
    A.loft('govde_ust', [A.dikey(y, rx, rz, 0, cz, 2.4) for y, rx, rz, cz in GOVDE], 'ust', 'govde', seg=20)
    A.loft('yaka', [A.dikey(58.0, 6.6, 6.0, 0, 0.7, 2.2), A.dikey(59.6, 6.9, 6.3, 0, 0.7, 2.2), A.dikey(61.6, 6.3, 5.8, 0, 0.8, 2.2)],
           'ust_acik', 'govde', seg=18, kontur=False)
    # kemer, toka
    A.loft('kemer', [A.dikey(31.0, 11.0, 7.6, 0, 0.4, 3), A.dikey(31.6, 11.6, 8.0, 0, 0.4, 3), A.dikey(34.2, 11.6, 8.0, 0, 0.4, 3),
                     A.dikey(34.8, 11.0, 7.6, 0, 0.4, 3)], 'kemer', 'govde', seg=20, kontur=False)
    A.kutu('toka_dis', (0, 32.9, 8.6), (6.2, 4.4, 1.4), 'toka', 'govde', yr=0.6, kontur=False)
    A.kutu('toka_ic', (0, 32.9, 9.2), (3.6, 2.2, 1.4), 'kemer', 'govde', yr=0.4, kontur=False)
    # papatya: beyaz yapraklar, sarı göbek
    for i in range(6):
        a = i / 6 * math.pi * 2
        A.kure('petal', (math.cos(a) * 2.1, 47.5 + math.sin(a) * 2.1, govde_z(0, 47.5) + 0.5), (1.5, 1.5, 0.8), 'goz_beyaz', 'govde',
               seg=8, halka_sayi=5, kontur=False)
    A.kure('petal_ic', (0, 47.5, govde_z(0, 47.5) + 0.9), (1.35, 1.35, 0.8), 'altin', 'govde', seg=8, halka_sayi=5, kontur=False)
    # tunik eteği: kemerden aşağı genişler, kenarda dalgalı (boncuk) kıvrım
    A.loft('etek', [A.dikey(34.0, 10.6, 7.4, 0, 0.4, 2.4), A.dikey(31.0, 12.0, 8.4, 0, 0.4, 2.3), A.dikey(27.0, 13.8, 9.8, 0, 0.4, 2.2),
                    A.dikey(23.6, 15.0, 11.0, 0, 0.4, 2.2), A.dikey(22.2, 15.2, 11.2, 0, 0.4, 2.2)], 'ust', 'kalca', seg=28, kapak=(True, False))
    n = 14
    for i in range(n):
        a = 2 * math.pi * i / n
        A.kure('dalga', (15.0 * math.sin(a), 22.4, 11.0 * math.cos(a)), (2.9, 1.6, 2.3), 'ust', 'kalca', seg=8, halka_sayi=5, kontur=False,
               don=(0, -a, 0))


def kalca_kur():
    A.loft('kalca_tayt', [A.dikey(24.0, 10.0, 7.0, 0, 0.4, 3), A.dikey(28.0, 11.4, 7.8, 0, 0.4, 3), A.dikey(32.0, 11.0, 7.6, 0, 0.4, 3)],
           'pant', 'kalca', seg=18)


def bacak_kur(yon):
    X = yon * 7.0
    ad = lambda n: A.yan_ad(n, yon)
    A.kapsul('uyluk', (X, 26.0, 0.3), (X, 15.5, 0.3), 5.0, 4.5, 'pant', ad('bacak'), seg=14, halka_sayi=5)
    A.kapsul('baldir', (X, 15.5, 0.3), (X, 11.0, 0.4), 4.5, 4.6, 'pant', ad('diz'), seg=14, halka_sayi=5)
    A.loft('konc', [A.dikey(3.8, 5.4, 5.6, X, 0.5, 2.6), A.dikey(5.0, 5.7, 5.9, X, 0.5, 2.6), A.dikey(9.0, 5.6, 5.8, X, 0.5, 2.6),
                    A.dikey(12.4, 5.5, 5.7, X, 0.5, 2.6), A.dikey(13.0, 5.9, 6.1, X, 0.5, 2.6)], 'bot', ad('diz'), seg=16, kapak=(False, True))
    A.loft('konc_kivrim', [A.dikey(10.6, 5.9, 6.1, X, 0.5, 2.6), A.dikey(11.2, 6.4, 6.6, X, 0.5, 2.6), A.dikey(12.8, 6.4, 6.6, X, 0.5, 2.6),
                           A.dikey(13.4, 5.9, 6.1, X, 0.5, 2.6)], 'bot', ad('diz'), seg=16, kontur=False)
    z_h = [(-6.0, 4.3, 5.0, 4.0), (-3.5, 4.6, 6.1, 4.5), (1.0, 4.5, 6.4, 4.3), (6.0, 3.9, 6.3, 3.8), (10.0, 3.3, 5.6, 3.2),
           (12.6, 2.8, 4.0, 2.6), (13.6, 2.5, 2.2, 1.6)]
    A.loft('ayak', [A.ileri(z, rx, ry, X, cy, 2.8) for z, cy, rx, ry in z_h], 'bot', ad('bilek'), seg=14)
    A.kutu('taban', (X, 1.2, 3.8), (12.8, 2.6, 21.0), 'bot_metal', ad('bilek'), yr=1.1, kontur=False)


def kol_kur(yon):
    X = yon * 14.0
    ad = lambda n: A.yan_ad(n, yon)
    A.kapsul('kol_ust', (X, 54.4, 0), (X, 45.0, 0), 4.7, 4.5, 'ust', ad('kol'), seg=14, halka_sayi=5)
    A.kapsul('kol_alt', (X, 45.0, 0), (X, 39.0, 0), 4.5, 4.0, 'ust', ad('dirsek'), seg=14, halka_sayi=5)
    A.loft('manset', [A.dikey(38.2, 3.9, 3.9, X, 0), A.dikey(38.9, 4.5, 4.5, X, 0), A.dikey(41.2, 4.5, 4.5, X, 0), A.dikey(41.8, 4.1, 4.1, X, 0)],
           'ust_acik', ad('dirsek'), seg=14)
    A.kapsul('on_kol', (X, 38.6, 0), (X, 37.0, 0.1), 3.1, 2.9, 'ten', ad('dirsek'), seg=12, halka_sayi=3, kontur=False)
    Y.el_kur(yon, X, 36.0, ad('el'), olcek=0.92)


def bas_kur():
    Y.kafa_kur(B, boyun=(55.5, 65.0), boyun_r=3.7)
    gy = B.cy - 1.0
    Y.yuz_kur(B, gx=5.7, gdy=-1.0, goz=(2.6, 3.2), goz_don=0.4, kas=[(2.4, gy + 4.7), (5.4, gy + 5.9), (8.8, gy + 4.8)], kas_r=1.45,
              agiz=[(-3.0, B.cy - 7.0), (-1.4, B.cy - 8.1), (0.4, B.cy - 8.5), (2.2, B.cy - 8.0), (3.8, B.cy - 6.5)], agiz_r=0.75)


def sac_kur():
    def e_fn(az):
        c = math.cos(az)
        return 6 + 5 * c ** 2.5 if c >= 0 else 6 + 40 * c
    Y.kupu('sac_kupu', HC, HR, e_fn, NA=28, NR=8)
    for az in range(-56, 57, 14):                       # kâkül: tepeden kaşa inen ayrık, küt uçlu perçemler
        Y.yuzey_seridi('kakul', HC, HR, az, 78, 8, 1.9, n=9, gom=1.015, genis=1.0, yassi=0.55)
    # arka perde: omuz arasına kadar inen düz, uçları yuvarlak uzun saç
    hl = [(80.0, 11.8, 10.0, -2.5), (76.0, 13.4, 11.2, -3.2), (74.0, 13.8, 11.4, -3.4), (68.0, 14.6, 11.6, -4.4), (60.0, 14.8, 10.2, -5.6), (53.0, 14.4, 9.2, -5.8), (48.0, 13.2, 8.2, -5.6),
          (45.2, 10.8, 6.6, -5.4), (44.0, 6.0, 4.0, -5.2)]
    A.loft('sac_perde', [A.dikey(y, rx, rz, 0, cz, 2.3) for y, rx, rz, cz in hl], 'sac', 'bas', seg=26, kapak=(False, True))
    for xx in (-10.5, -7.0, -3.5, 0.0, 3.5, 7.0, 10.5):  # arka perde üzerinde saç telleri (gölge oluklar)
        yol = []
        for yy in (76.0, 68.0, 60.0, 53.0, 48.0, 45.6):
            rx_, rz_, cz_ = Y.ip([(h[0], h[1], h[2], h[3]) for h in hl[::-1]], yy)
            q = min(abs(xx) / rx_, 0.97)
            yol.append((xx * (1 + 0.02), yy, cz_ - rz_ * (1 - q ** 2.3) ** (1 / 2.3) - 0.25))
        A.tup('tel', yol, lambda t: 1.15 * (1 - 0.5 * t ** 3), 'sac', 'bas', yan=(1, 0, 0), yassi=0.5, n=9, kenar=6, kontur=False)
    for yon in (-1, 1):      # yüzü çevreleyen düz yan saç
        yol = [(yon * 13.4, 76.0, 3.0), (yon * 13.4, 68.0, 4.6), (yon * 13.6, 58.0, 6.6), (yon * 13.8, 48.5, 6.2)]
        A.tup('yan_sac', yol, lambda t: 2.3 * (1 - 0.4 * t ** 3) * min(1, 1.0 - max(0, t - 0.88) * 5) + 0.1, 'sac', 'bas', yan=(1, 0, 0), yassi=0.6, genis=1.0,
              n=8, kenar=8)


def kostum_kur():
    def ozel(ad, parcalar, merkez, k):
        A.ozel_birlestir(parcalar, ad, merkez, gizli=1, kostum=k)
    # kostüm 3 (Altın Lale): altın etek kenarı şeridi, altın kol ağzı ve yaka halkası
    ser = A.loft('s', [A.dikey(22.2, 15.3, 11.3, 0, 0.4, 2.2), A.dikey(23.4, 15.2, 11.1, 0, 0.4, 2.2), A.dikey(24.2, 14.9, 10.8, 0, 0.4, 2.2)],
                 'altin', 'kalca', seg=28, kapak=(False, False), ozel=True)
    ozel('kostum3_etek_serit', [ser], (0, 23.3, 0), 3)
    for yon in (-1, 1):
        ad = 'sag' if yon > 0 else 'sol'
        m = A.loft('m', [A.dikey(41.8, 4.1, 4.1, yon * 14, 0), A.dikey(42.2, 4.6, 4.6, yon * 14, 0), A.dikey(43.4, 4.6, 4.6, yon * 14, 0),
                         A.dikey(43.8, 4.2, 4.2, yon * 14, 0)], 'altin', A.yan_ad('dirsek', yon), seg=14, ozel=True)
        ozel(f'kostum3_manset_{ad}', [m], (yon * 14, 42.8, 0), 3)
    y1 = A.loft('y', [A.dikey(61.2, 6.5, 6.0, 0, 0.8), A.dikey(61.7, 6.8, 6.3, 0, 0.8), A.dikey(62.4, 6.3, 5.8, 0, 0.8)], 'altin', 'govde', seg=20,
                kapak=(False, False), ozel=True)
    ozel('kostum3_yaka', [y1], (0, 61.7, 0.8), 3)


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
    sac_kur()
    kostum_kur()
    A.eklem_don('bas', -0.2)
    A.bos('silah_tutamak', (14, 34.2, 0.4), 'elSag')
    A.bitir(kontur_kalin=0.7, kontur_oran=0.3, oranlar={'bas': 0.2})


def main():
    bayrak = A.baslat()
    kur()
    print('ÜÇGEN (kostüm eklentileri hariç):', A.ucgen_say(('kostum',)), ' hepsi:', A.ucgen_say())
    if 'glb' in bayrak:
        A.disa_aktar('silsen')
    if 'render' in bayrak:
        os.makedirs(SCRATCH, exist_ok=True)
        Y.isik_olcek(0.6)
        if os.environ.get('AVCI_KAFA'):
            A.render_gorunumler(os.path.join(SCRATCH, 'kafa'), {'on': (0, -1, 0), 'yan': (1, 0, 0), 'uc4': (-1, -1, 0.25)}, 640, 640, 52, (0, 0, 75), ornek=24)
        else:
            A.render_gorunumler(os.path.join(SCRATCH, 'r'), ornek=24)


if __name__ == '__main__':
    main()
