"""Hayalet Avcıları AVC1: Serçin (MS12, kadın, hardal tunik, gagalı), gerçek 3B Blender modeli (www/model/avci-sercin.glb).

Çalıştırma (başsız): blender -b -P araclar/blender/avci_sercin.py -- [glb] [render]
Hedef görünüm: gorsel/hamblender/MS12.png, ref-sercin.png, kostümler gorsel/ham3d/D06.png (Serçe hardal+siyah saç; Kanatlı Kedi turuncu+kahve saç, kulak+kanat;
Altın Kanat: oyun renk tablosundan altın, kulak+kanat).
Sözleşme avci_ortak.py başlığında; baş/yüz/el kurucuları avci_yz1013.py'de. Dinlenme duruşu: kollar aşağıda, eller boş, silah yok.
Malzemeler: sözleşme seti; ust = tunik, ust_acik = kol ağzı ve bot kaftı, pant = pantolon, bot/bot_metal = bot ve tabanı, kemer/toka,
altin = GAGA (kostüm 1; renk sabit), maske = göz çevresi hafif turuncu şerit (ek malzeme). 'gaga' ve 'maske' ayrı adlı düğümlerdir (gizli değil):
paftada kostüm 2 ve 3'te gaga yoktur, oyun bu iki düğümü kostüm 2/3'te gizleyebilir.
Kostüm 2 ve 3 eklentileri 'kostum2_*' / 'kostum3_*' (kedi kulakları, sırt kanatları) adlı ve gizli=1 işaretlidir.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avci_ortak as A  # noqa: E402
import avci_yz1013 as Y  # noqa: E402

SCRATCH = os.environ.get('AVCI_SCRATCH', '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/avci3d/sercin')

_TABAN = {'ten': '#f4cba3', 'pant': '#6b3a22', 'bot': '#6b3d26', 'bot_metal': '#d9bd9c', 'kemer': '#5a3a22', 'toka': '#e8a82a',
          'kas': '#2a1a18', 'agiz': '#a34a3a', 'goz_iris': '#2a1810', 'altin': '#f4a817', 'maske': '#f7c394'}
KOSTUM = {
    1: dict(_TABAN, sac='#2d2628', ust='#d9961a', ust_acik='#eab030'),
    2: dict(_TABAN, sac='#7a3a24', ust='#f07d2a', ust_acik='#f6a04e', kas='#4a2716'),
    3: dict(_TABAN, sac='#7a3a24', ust='#eab030', ust_acik='#f6d060', kas='#4a2716', toka='#f6d060'),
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
    # yüksek, yuvarlak dik yaka
    A.loft('yaka', [A.dikey(57.6, 6.8, 6.2, 0, 0.6, 2.2), A.dikey(59.0, 6.9, 6.3, 0, 0.6, 2.2), A.dikey(62.6, 6.2, 5.7, 0, 0.8, 2.2),
                    A.dikey(63.8, 5.6, 5.2, 0, 0.9, 2.2)], 'ust', 'govde', seg=20, kontur=False)
    # ön ortada ince dikiş çizgisi
    A.tup('dikis', [(0, 58.0, govde_z(0, 58.0, 1, 0.1)), (0, 46, govde_z(0, 46, 1, 0.1)), (0, 36, govde_z(0, 36, 1, 0.1))], lambda t: 0.4, 'ust_acik',
          'govde', yan=(1, 0, 0), yassi=0.5, n=5, kenar=5, kontur=False)
    A.loft('kemer', [A.dikey(31.0, 11.0, 7.6, 0, 0.4, 3), A.dikey(31.6, 11.6, 8.0, 0, 0.4, 3), A.dikey(34.2, 11.6, 8.0, 0, 0.4, 3),
                     A.dikey(34.8, 11.0, 7.6, 0, 0.4, 3)], 'kemer', 'govde', seg=20, kontur=False)
    A.kutu('toka_dis', (0, 32.9, 8.6), (6.2, 4.4, 1.4), 'toka', 'govde', yr=0.6, kontur=False)
    A.kutu('toka_ic', (0, 32.9, 9.2), (3.6, 2.2, 1.4), 'kemer', 'govde', yr=0.4, kontur=False)
    # kısa tunik eteği (hafif genişleyen)
    A.loft('etek', [A.dikey(34.0, 10.6, 7.4, 0, 0.4, 2.4), A.dikey(31.0, 11.8, 8.3, 0, 0.4, 2.3), A.dikey(27.6, 13.0, 9.4, 0, 0.4, 2.2),
                    A.dikey(25.2, 13.8, 10.2, 0, 0.4, 2.2), A.dikey(24.0, 13.9, 10.3, 0, 0.4, 2.2)], 'ust', 'kalca', seg=26, kapak=(True, False))
    # arka ve ön orta pli çizgisi
    A.tup('pli_arka', [(0, 31.0, govde_z(0, 31, -1, 0.1)), (0, 24.6, -10.6)], lambda t: 0.4, 'ust_acik', 'kalca', yan=(1, 0, 0), yassi=0.5, n=4,
          kenar=5, kontur=False)


def kalca_kur():
    A.loft('kalca_pant', [A.dikey(22.0, 10.4, 7.2, 0, 0.4, 3), A.dikey(27.0, 11.4, 7.8, 0, 0.4, 3), A.dikey(32.0, 11.0, 7.6, 0, 0.4, 3)],
           'pant', 'kalca', seg=18)


def bacak_kur(yon):
    X = yon * 7.0
    ad = lambda n: A.yan_ad(n, yon)
    A.kapsul('uyluk', (X, 26.0, 0.3), (X, 15.5, 0.3), 5.3, 4.9, 'pant', ad('bacak'), seg=14, halka_sayi=5)
    A.kapsul('baldir', (X, 15.5, 0.3), (X, 12.0, 0.4), 4.9, 4.9, 'pant', ad('diz'), seg=14, halka_sayi=5)
    A.loft('konc', [A.dikey(3.8, 5.4, 5.6, X, 0.5, 2.6), A.dikey(5.0, 5.7, 5.9, X, 0.5, 2.6), A.dikey(9.0, 5.6, 5.8, X, 0.5, 2.6),
                    A.dikey(12.0, 5.5, 5.7, X, 0.5, 2.6)], 'bot', ad('diz'), seg=16, kapak=(False, True))
    A.loft('kaft', [A.dikey(11.0, 5.8, 6.0, X, 0.5, 2.6), A.dikey(11.6, 6.4, 6.6, X, 0.5, 2.6), A.dikey(15.4, 6.4, 6.6, X, 0.5, 2.6),
                    A.dikey(16.0, 5.8, 6.0, X, 0.5, 2.6)], 'ust_acik', ad('diz'), seg=16)
    z_h = [(-6.0, 4.3, 5.0, 4.0), (-3.5, 4.6, 6.1, 4.5), (1.0, 4.5, 6.4, 4.3), (6.0, 3.9, 6.3, 3.8), (10.0, 3.3, 5.6, 3.2),
           (12.6, 2.8, 4.0, 2.6), (13.6, 2.5, 2.2, 1.6)]
    A.loft('ayak', [A.ileri(z, rx, ry, X, cy, 2.8) for z, cy, rx, ry in z_h], 'bot', ad('bilek'), seg=14)
    A.kutu('taban', (X, 1.2, 3.8), (12.8, 2.6, 21.0), 'bot_metal', ad('bilek'), yr=1.1, kontur=False)


def kol_kur(yon):
    X = yon * 14.0
    ad = lambda n: A.yan_ad(n, yon)
    A.kapsul('kol_ust', (X, 54.4, 0), (X, 45.0, 0), 4.7, 4.5, 'ust', ad('kol'), seg=14, halka_sayi=5)
    A.kapsul('kol_alt', (X, 45.0, 0), (X, 39.4, 0), 4.5, 4.0, 'ust', ad('dirsek'), seg=14, halka_sayi=5)
    A.loft('manset', [A.dikey(37.8, 3.9, 3.9, X, 0), A.dikey(38.5, 4.8, 4.8, X, 0), A.dikey(40.8, 4.8, 4.8, X, 0), A.dikey(41.5, 4.2, 4.2, X, 0)],
           'ust_acik', ad('dirsek'), seg=14)
    A.kapsul('on_kol', (X, 38.6, 0), (X, 37.0, 0.1), 3.1, 2.9, 'ten', ad('dirsek'), seg=12, halka_sayi=3, kontur=False)
    Y.el_kur(yon, X, 36.0, ad('el'), olcek=0.92)


def bas_kur():
    Y.kafa_kur(B, boyun=(55.5, 65.0), boyun_r=3.7)
    gy = B.cy - 1.0
    Y.yuz_kur(B, gx=5.7, gdy=-1.0, goz=(2.6, 3.2), goz_don=0.4, kas=[(2.4, gy + 4.7), (5.4, gy + 5.9), (8.8, gy + 4.8)], kas_r=1.45, burun=False,
              agiz=[(-3.0, B.cy - 7.6), (-1.4, B.cy - 8.6), (0.4, B.cy - 9.0), (2.2, B.cy - 8.5), (3.8, B.cy - 7.0)], agiz_r=0.75)
    # göz çevresi hafif turuncu maske şeridi
    A.tup('maske', [(x, B.cy - 0.3, B.z(x, B.cy - 0.3, 0.1)) for x in (-9.0, -5.0, 0.0, 5.0, 9.0)], lambda t: 1.9, 'maske', 'bas', yan=(0, 1, 0),
          yassi=0.35, genis=1.0, n=9, kenar=6, kontur=False, ozel=True)
    A.ozel_birlestir([o for o in A._ozel if o.name.startswith('maske')], 'maske', (0, B.cy - 0.3, B.z(0, B.cy - 0.3)))
    # küçük turuncu gaga: burun yerinde öne ve aşağı kıvrık koni
    z0 = B.z(0, B.cy - 3.2, 0.2)
    g = A.kapsul('gaga', (0, B.cy - 1.4, z0 - 1.6), (0, B.cy - 6.0, z0 + 3.4), 4.2, 1.5, 'altin', 'bas', genis=1.25, ince=0.9, seg=12, halka_sayi=7, ozel=True, kontur=False)
    A.ozel_birlestir([g], 'gaga', (0, B.cy - 3.8, z0 + 1.0))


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
    """kostum2_* ve kostum3_*: kedi kulakları (başta) ve sırt kanatları (gövdede). Hepsi gizli=1."""
    for k in (2, 3):
        kanat = 'goz_beyaz'
        for yon in (-1, 1):
            ad = 'sag' if yon > 0 else 'sol'
            d = A.kapsul('ku', (yon * 8.6, 83.2, -0.6), (yon * 11.2, 94.0, -1.6), 4.0, 0.5, 'ust', 'bas', ince=0.85, seg=10, halka_sayi=5, ozel=True)
            ic = A.kapsul('ku_ic', (yon * 8.4, 84.2, 0.4), (yon * 10.4, 92.4, -0.4), 2.4, 0.4, 'ust_acik', 'bas', ince=0.6, seg=8, halka_sayi=5, ozel=True)
            A.ozel_birlestir([d, ic], f'kostum{k}_kulak_{ad}', (yon * 9.5, 88, -1), gizli=1, kostum=k)
            p = []
            for i in range(3):
                p.append(A.kure('k', (yon * (10.4 + i * 3.6), 49.5 - i * 4.8, -8.0 - i * 1.6), (3.2, 9.6 - i * 1.7, 1.3), kanat if k == 2 else 'goz_beyaz',
                                'govde', don=(0, 0, yon * (0.6 + i * 0.25)), seg=10, halka_sayi=6, ozel=True))
            A.ozel_birlestir(p, f'kostum{k}_kanat_{ad}', (yon * 14, 46, -9), gizli=1, kostum=k)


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
        A.disa_aktar('sercin')
    if 'render' in bayrak:
        os.makedirs(SCRATCH, exist_ok=True)
        Y.isik_olcek(0.6)
        k = os.environ.get('AVCI_KOSTUM')
        if k:                                  # önizleme: istenen kostümün gizli eklentilerini göster
            for o in bpy.data.objects:
                if o.get('kostum') == int(k):
                    o['gizli'] = 0
        if os.environ.get('AVCI_KAFA'):
            A.render_gorunumler(os.path.join(SCRATCH, 'kafa'), {'on': (0, -1, 0), 'yan': (1, 0, 0), 'uc4': (-1, -1, 0.25)}, 640, 640, 36, (0, 0, 75), ornek=24)
        else:
            A.render_gorunumler(os.path.join(SCRATCH, 'r'), ornek=24)


if __name__ == '__main__':
    main()
