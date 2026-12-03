"""Hayalet Avcıları AVC1: Kornet (erkek, kabarık bulut yaratık), gerçek 3B Blender modeli (www/model/avci-kornet.glb).

Çalıştırma: blender -b -P hayalet-avcilari/araclar/blender/avci_kornet.py -- [glb] [render]
Hedef: gorsel/hamblender/MS03.png (mor tomurcuk bulut gövde, beyaz kafatası yüzü, dikişli gülüş, mor kol/bacak/bot) ve ham3d/D02.png 1. satır.
Ölçüler uc-avci.js kornetIskelet (kalcaY 20): kalca/govde y=20, bas (0,46,5), diz y=12.5, bilek y=4.
SAPMA: omuz x ±19.5 ve y 44 (kod iskeletinde ±14): kollar bulutun dışından çıksın diye; kollar bulut gövdenin yanından sarkar. 'bas' eklemi y=46.
Malzeme: ust = bulut (kostümle renk değişir), pant = kol/bacak/el/bot gövdesi (kostümden bağımsız mor, paftada öyle), bot = bot (koyu mor),
ten = kafatası maskesi (beyaz), goz_bebek = göz/burun/dikiş (siyah), goz_beyaz = göz parıltısı. Kostüm 2 (Şeker) yalnız renk.
Kostüm 3 (Galaksi Sihirbazı): kostum3_sapka, kostum3_pelerin, kostum3_yildiz (hepsi gizli=1; malzeme 'sapka' mor, 'altin').
Gözler goz_sag/goz_sol düğümüdür. Silah yok; 'silah_tutamak' elSag altında.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avci_ms_yardim as Y  # noqa: E402
A, K = Y.A, Y.K

SCRATCH = os.path.join(Y.SCR, 'kornet')

KOSTUM = {
    1: {'ten': '#f6f6f8', 'sac': '#ffffff', 'ust': '#8d2fd4', 'ust_acik': '#a352e2', 'pant': '#8228c4', 'bot': '#6c1fa6', 'bot_metal': '#6c1fa6',
        'kemer': '#6c1fa6', 'toka': '#6c1fa6', 'kas': '#0b0b12', 'goz_beyaz': '#ffffff', 'goz_iris': '#0b0b12', 'goz_bebek': '#0b0b12',
        'agiz': '#0b0b12', 'taban': '#4f1580', 'sapka': '#6d28d9', 'altin': '#e8b030'},
    2: {'ten': '#f6f6f8', 'sac': '#fff7d6', 'ust': '#13d9a6', 'ust_acik': '#4be8bd', 'pant': '#8228c4', 'bot': '#6c1fa6'},
    3: {'ten': '#f6f6f8', 'sac': '#a78bfa', 'ust': '#1a9ee6', 'ust_acik': '#4cb6f0', 'pant': '#8228c4', 'bot': '#6c1fa6', 'sapka': '#6d28d9',
        'altin': '#e8b030'},
}
PALET = dict(KOSTUM[1])

EKL = [
    ('kok', None, (0, 0, 0)), ('kalca', 'kok', (0, 20, 0)), ('govde', 'kalca', (0, 20, 0)), ('bas', 'govde', (0, 46, 5)),
    ('omuzSag', 'govde', (19.5, 44, 0)), ('kolSag', 'omuzSag', (19.5, 44, 0)), ('dirsekSag', 'kolSag', (19.5, 33, 0)), ('elSag', 'dirsekSag', (19.5, 24, 0)),
    ('omuzSol', 'govde', (-19.5, 44, 0)), ('kolSol', 'omuzSol', (-19.5, 44, 0)), ('dirsekSol', 'kolSol', (-19.5, 33, 0)), ('elSol', 'dirsekSol', (-19.5, 24, 0)),
    ('bacakSag', 'kalca', (7, 20, 0)), ('dizSag', 'bacakSag', (7, 12.5, 0)), ('bilekSag', 'dizSag', (7, 4, 0)),
    ('bacakSol', 'kalca', (-7, 20, 0)), ('dizSol', 'bacakSol', (-7, 12.5, 0)), ('bilekSol', 'dizSol', (-7, 4, 0)),
]

C0 = Vector((0, 51.0, 0))          # bulut merkezi
RX, RY, RZ = 19.0, 29.0, 16.0      # bulut dış yarıçapları
MASKE = Vector((0, 63.0, 12.5))
MR = (10.8, 12.8, 7.0)


def maske_z(x, y):
    t = 1 - (x / MR[0]) ** 2 - ((y - MASKE.y) / MR[1]) ** 2
    return MASKE.z + MR[2] * math.sqrt(max(0.04, t))


def bulut_kur():
    # çekirdek (kapalı hacim) + tomurcuk halkaları
    A.kure('cekirdek_alt', (0, 38.0, 0), (16.2, 17.5, 12.6), 'ust', 'govde', seg=16, halka_sayi=9)
    A.kure('cekirdek_ust', (0, 59.0, -1.0), (17.0, 17.0, 13.2), 'ust', 'bas', seg=16, halka_sayi=9)
    satirlar = [(-68, 6, 0.0, 8.6), (-38, 9, 0.5, 9.2), (-8, 11, 0.0, 9.6), (22, 11, 0.5, 9.4), (50, 9, 0.0, 8.8), (78, 4, 0.0, 7.6)]
    for sat, (el_d, n, ofs, r) in enumerate(satirlar):
        el = math.radians(el_d)
        for i in range(n):
            az = 2 * math.pi * (i + ofs) / n
            if el_d == 78:
                az = 2 * math.pi * i / n + 0.4
            # yüz penceresi: maskenin çevresi boş kalır, tomurcuklar halka olur
            azd = math.degrees(az) % 360
            azd = azd - 360 if azd > 180 else azd
            if abs(azd) < 52 and 5 < el_d < 62:
                continue
            k = 1 - 0.20 * max(0.0, -math.sin(el))
            p = Vector(((RX - r * 0.62) * math.cos(el) * math.sin(az) * k, (RY - r * 0.6) * math.sin(el), (RZ - r * 0.55) * math.cos(el) * math.cos(az) * k)) + C0
            eklem = 'bas' if p.y > 50 else 'govde'
            A.kure('tomurcuk', p, (r, r * 0.95, r), 'ust', eklem, seg=11, halka_sayi=7)
    # maske çevresi halka: yüzü çerçeveleyen 9 tomurcuk
    for i in range(10):
        a = 2 * math.pi * i / 10 + 0.15
        x, y = math.sin(a) * 13.6, 63.0 + math.cos(a) * 15.6
        z = 9.5 + 2.2 * (1 - abs(math.sin(a)) * 0.5)
        A.kure('cerceve', (x, y, z), (6.6, 6.6, 6.2), 'ust', 'bas', seg=11, halka_sayi=7)


def yuz_kur():
    A.kure('maske', tuple(MASKE), MR, 'ten', 'bas', seg=20, halka_sayi=11, kontur=False)
    # dikişli gülüş
    yol = [(-7.0, 55.8), (-3.5, 54.6), (0, 54.3), (3.5, 54.6), (7.0, 55.8)]
    A.tup('gulus', [(x, y, maske_z(x, y) + 0.1) for x, y in yol], lambda t: 0.55, 'goz_bebek', 'bas', yan=(0, 1, 0), yassi=1.0, n=9, kenar=6, kontur=False)
    for i in range(-3, 4):
        x = i * 2.15
        y = 54.4 + 0.05 * x * x * 0.13 + (0.7 if abs(i) > 1 else 0)
        A.kutu('dikis', (x, y, maske_z(x, y) + 0.2), (0.7, 3.6, 0.8), 'goz_bebek', 'bas', yr=0.25, kontur=False, don=(0, -x * 0.05, 0))
    for yon in (1, -1):
        gx, gy = yon * 5.2, 66.6
        gz = maske_z(gx, gy) - 0.3
        c = Vector((gx, gy, gz))
        don = (0, yon * 0.3, 0)
        Rm = A._don(don)
        par = []

        def parca(ad, ofs, r, mat):
            par.append(A.kure(ad, c + Rm @ Vector(ofs), r, mat, 'bas', don=don, ozel=True, seg=10, halka_sayi=7))
        parca('goz', (0, 0, 0), (2.3, 3.0, 1.1), 'goz_bebek')
        parca('parilti', (-yon * 0.7, 1.0, 0.8), (0.75, 0.9, 0.5), 'goz_beyaz')
        A.ozel_birlestir(par, 'goz_sag' if yon > 0 else 'goz_sol', (gx, gy, gz))


def uzuv_kur():
    for yon in (1, -1):
        Y.bacak_gen(yon, hip=20.0, diz=12.5, pant='pant', bot='bot', pr=(5.3, 5.2), cep=False, pac=False, konc_ust=8.6)
        Y.kol_gen(yon, ust='pant', manset=None, on='pant', el='pant', Xk=19.5, y0=43.0, y1=33.4, r0=5.6, r1=5.2, yon_kol=33.0, ye=25.2, ro=4.8, re=4.1, ay=21.4)


def kostum_kur():
    def ozel(ad, parcalar, merkez):
        A.ozel_birlestir(parcalar, ad, merkez, gizli=1, kostum=3)
    # sihirbaz şapkası: geniş kenar + bükülü sivri koni + altın bant ve yıldız
    kenar = A.kure('kenar', (0, 80.0, 1.0), (19.0, 2.4, 17.5), 'sapka', 'bas', don=(-0.18, 0, 0.12), ozel=True, seg=18, halka_sayi=7)
    kon = A.tup('kon', [(0, 80.8, 0.5), (1, 90.0, -1.0), (4, 97.0, -5.0), (11, 100.0, -10.0)], lambda t: 10.4 * (1 - 0.88 * t) + 0.5, 'sapka', 'bas', yan=(1, 0, 0),
                n=9, kenar=12, ozel=True)
    bant = A.loft('bant', [A.dikey(81.0, 10.8, 10.0, 0, 0.6, 2.4), A.dikey(84.0, 9.8, 9.2, 0.2, 0.2, 2.4)], 'altin', 'bas', seg=18, kapak=(False, False),
                  ozel=True)
    yild = A.kure('yildiz', (0, 89.0, 8.0), (3.4, 3.4, 1.0), 'altin', 'bas', ozel=True, seg=8, halka_sayi=5)
    ozel('kostum3_sapka', [kenar, kon, bant, yild], (0, 82, 0))
    # pelerin yakası: omuzları saran halka
    pel = A.loft('pel', [A.dikey(41.0, 23.0, 18.4, 0, 0.0, 2.2), A.dikey(46.0, 22.2, 18.0, 0, 0.0, 2.2), A.dikey(51.0, 17.4, 14.4, 0, -0.5, 2.2),
                         A.dikey(54.0, 13.6, 11.4, 0, -1.0, 2.2)], 'sapka', 'govde', seg=24, kapak=(False, False), ozel=True)
    kenar2 = A.loft('pk', [A.dikey(40.2, 23.2, 18.6, 0, 0.0, 2.2), A.dikey(41.6, 23.6, 19.0, 0, 0.0, 2.2), A.dikey(42.6, 23.2, 18.6, 0, 0.0, 2.2)], 'altin', 'govde',
                    seg=24, kapak=(False, False), ozel=True)
    ozel('kostum3_pelerin', [pel, kenar2], (0, 47, 0))
    ys = [A.kure('y', (x, y, z), (2.6, 2.6, 0.8), 'altin', 'govde', ozel=True, seg=8, halka_sayi=5) for x, y, z in ((-9, 33, 13.2), (8, 28, 13.6), (13, 39, 9.5), (-14, 24, 9.0))]
    ozel('kostum3_yildiz', ys, (0, 30, 12))


def kur():
    A.sifirla()
    A.malzeme_seti(PALET)
    A.eklemleri_kur(EKL)
    bulut_kur()
    yuz_kur()
    uzuv_kur()
    kostum_kur()
    A.bos('silah_tutamak', (19.5, 22.6, 0.4), 'elSag')
    A.bitir(kontur_kalin=0.75, kontur_oran=0.3, oranlar={'bas': 0.3, 'govde': 0.3})


def main():
    bayrak = A.baslat()
    kur()
    n = A.ucgen_say(('kostum',))
    print('ÜÇGEN (kostüm eklentileri hariç):', n, ' hepsi:', A.ucgen_say())
    if 'glb' in bayrak:
        A.disa_aktar('kornet')
    if 'render' in bayrak:
        if os.environ.get('AVCI_KAFA'):
            Y.render_kafa(SCRATCH, z=float(os.environ['AVCI_KAFA']))
        else:
            Y.render4(SCRATCH)


if __name__ == '__main__':
    main()
