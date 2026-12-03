"""Hayalet Avcıları AVC1: Kenit (kod adı kent, erkek, kapüşonlu karanlık hayalet), gerçek 3B Blender modeli (www/model/avci-kent.glb).

Çalıştırma: blender -b -P hayalet-avcilari/araclar/blender/avci_kent.py -- [glb] [render]
Hedef: gorsel/hamblender/MS05.png (sivri kapüşon, kırmızı parlak gözler, beyaz gülüş, eşarp, dökümlü ve yırtık uçlu pelerin-palto, gümüş tokalı kemer, bot).
Ölçüler uc-avci.js kentIskelet (kalcaY 26): kalca/govde y=26, omuz ±14/50, baş (0,54,3), diz y=13, bilek y=4. Baş (kapüşon) 12 yarıçaplı; silah yok.
Malzemeler (standart adlar yeniden kullanıldı): ust = palto/pelerin, ust_acik = eşarp, pant = iç kat ve eldiven, bot, kemer, toka, ten = kapüşon içi karanlık yüz
('ten' oyunda kapüşon içi rengi gibi davranır), goz_beyaz = göz dış parıltısı (koyu kırmızı), goz_iris = parlak kırmızı, goz_bebek = parıltı, agiz = beyaz gülüş.
Kostüm 2 (Kanlı) yalnız renk. Kostüm 3 (Hayalet Lordu): kostum3_kapuson_kenar (gümüş kapüşon kenarı), kostum3_mucevher, kostum3_etek_serit (hepsi gizli=1).
SAPMA: baş/boyun oranı kapüşon hacmi yüzünden Kinkin'den farklıdır (kapüşon kafası+boyunu örter); 'bas' eklemi sözleşmedeki (0,60,2) yerine (0,54,3).
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avci_ms_yardim as Y  # noqa: E402
A, K = Y.A, Y.K

SCRATCH = os.path.join(Y.SCR, 'kent')

KOSTUM = {
    1: {'ten': '#08080c', 'sac': '#1f1f1f', 'ust': '#2f2735', 'ust_acik': '#4a4057', 'pant': '#2a2530', 'bot': '#2d2832', 'bot_metal': '#4a475c',
        'kemer': '#26222c', 'toka': '#b8bfc9', 'kas': '#1f1f1f', 'goz_beyaz': '#8a0f0f', 'goz_iris': '#ff2b2b', 'goz_bebek': '#ffd5d5',
        'agiz': '#ffffff', 'taban': '#18161d', 'gumus': '#cbd5e1', 'mucevher': '#9333ea'},
    2: {'ten': '#08080c', 'sac': '#1f1f1f', 'ust': '#8b1c20', 'ust_acik': '#b02d30', 'pant': '#2a2530', 'bot': '#2d2832'},
    3: {'ten': '#08080c', 'sac': '#0f172a', 'ust': '#6b2fa8', 'ust_acik': '#8a55c8', 'pant': '#3a2860', 'bot': '#2d2832', 'kemer': '#2a1c4a'},
}
PALET = dict(KOSTUM[1])

EKL = [
    ('kok', None, (0, 0, 0)), ('kalca', 'kok', (0, 26, 0)), ('govde', 'kalca', (0, 26, 0)), ('bas', 'govde', (0, 54, 3)),
    ('omuzSag', 'govde', (14, 50, 0)), ('kolSag', 'omuzSag', (14, 50, 0)), ('dirsekSag', 'kolSag', (14, 39.5, 0)), ('elSag', 'dirsekSag', (14, 30, 0)),
    ('omuzSol', 'govde', (-14, 50, 0)), ('kolSol', 'omuzSol', (-14, 50, 0)), ('dirsekSol', 'kolSol', (-14, 39.5, 0)), ('elSol', 'dirsekSol', (-14, 30, 0)),
    ('bacakSag', 'kalca', (7, 26, 0)), ('dizSag', 'bacakSag', (7, 13, 0)), ('bilekSag', 'dizSag', (7, 4, 0)),
    ('bacakSol', 'kalca', (-7, 26, 0)), ('dizSol', 'bacakSol', (-7, 13, 0)), ('bilekSol', 'dizSol', (-7, 4, 0)),
]


def govde_kur():
    gov = [(24.0, 10.6, 7.3, 0.2), (31.0, 11.2, 7.7, 0.3), (40.0, 11.8, 7.9, 0.4), (47.5, 12.2, 7.9, 0.4), (51.8, 10.8, 7.0, 0.4), (54.0, 7.0, 5.6, 0.4)]
    A.loft('govde_ust', [A.dikey(y, rx, rz, 0, cz, 2.5) for y, rx, rz, cz in gov], 'ust', 'govde', seg=22)
    # pelerin-palto eteği: belden aşağı genişler, ucu açık
    A.loft('etek', [A.dikey(32.0, 11.6, 8.4, 0, 0.2, 2.4), A.dikey(26.0, 13.4, 9.6, 0, 0.0, 2.4), A.dikey(19.0, 15.6, 11.2, 0, -0.4, 2.4),
                    A.dikey(12.5, 17.6, 12.8, 0, -0.8, 2.4)], 'ust', 'govde', seg=26, kapak=(False, False))
    # yırtık uç: aşağı bakan sivri dişler
    n = 12
    for i in range(n):
        a = 2 * math.pi * i / n + 0.12
        L = 9.6 if i % 2 == 0 else 6.0
        rx, rz = 17.4, 12.7
        x0, z0 = rx * math.sin(a) * 0.98, -0.8 + rz * math.cos(a) * 0.98
        A.kapsul('dis', (x0, 14.0, z0), (x0 * 1.04, 14.0 - L, z0 * 1.04 - (0.4 if z0 < 0 else 0)), 4.9, 0.2, 'ust', 'govde', yan=(math.cos(a), 0, -math.sin(a)),
                 genis=1.0, ince=0.62, seg=6, halka_sayi=3, kontur=False)
    # ön iç kat (koyu yelek) ve kemer
    A.kutu('ic_kat', (0, 38.0, 8.2), (5.6, 22.0, 1.5), 'pant', 'govde', yr=0.6, kontur=False)
    A.kutu('ic_kat_alt', (0, 22.0, 9.6), (6.4, 20.0, 1.4), 'pant', 'govde', yr=0.6, kontur=False)
    for yon in (-1, 1):
        A.kutu('rever', (yon * 5.3, 45.5, 8.0), (4.0, 12.0, 1.6), 'ust_acik', 'govde', yr=0.7, don=(0, 0, yon * 0.16), kontur=False)
    A.loft('kemer', [A.dikey(28.3, 11.4, 8.2, 0, 0.3, 3), A.dikey(28.8, 12.0, 8.6, 0, 0.3, 3), A.dikey(32.0, 12.0, 8.6, 0, 0.3, 3),
                     A.dikey(32.6, 11.5, 8.3, 0, 0.3, 3)], 'kemer', 'govde', seg=20, kontur=False)
    A.kutu('toka_dis', (0, 30.4, 9.2), (6.0, 5.0, 1.5), 'toka', 'govde', yr=0.6, kontur=False)
    A.kutu('toka_ic', (0, 30.4, 9.8), (3.2, 2.6, 1.5), 'pant', 'govde', yr=0.3, kontur=False)
    # eşarp: boynu saran kalın yumuşak halka
    A.loft('esarp', [A.dikey(49.0, 11.4, 8.6, 0, 0.6, 2.2), A.dikey(51.8, 12.6, 9.8, 0, 0.8, 2.2), A.dikey(55.0, 11.0, 9.0, 0, 1.0, 2.2),
                     A.dikey(57.2, 8.6, 7.2, 0, 1.4, 2.2)], 'ust_acik', 'govde', seg=22)
    A.kure('esarp_kivrim', (-3.6, 51.0, 9.6), (5.2, 3.6, 3.2), 'ust_acik', 'govde', don=(0, 0, 0.5), seg=12, halka_sayi=7)
    A.kure('esarp_kivrim2', (4.4, 52.6, 8.6), (5.0, 3.2, 3.2), 'ust_acik', 'govde', don=(0, 0, -0.4), seg=12, halka_sayi=7)


def bas_kur():
    # kapüşon: iri küre + arkaya kıvrılan sivri uç + önde kalın kenar halkası; içte karanlık yüz
    A.kure('kapuson', (0, 66.0, -1.5), (13.6, 14.2, 13.4), 'ust', 'bas', seg=22, halka_sayi=13)
    A.tup('uc', [(0, 72.0, -3.0), (0, 79.5, -5.0), (0, 85.5, -10.0), (0, 87.2, -17.5), (0, 84.6, -22.0)], lambda t: 8.6 * (1 - 0.62 * t) ** 1.1 * (1 - 0.5 * t ** 4) + 0.6, 'ust', 'bas',
          yan=(1, 0, 0), n=10, kenar=10)
    A.kure('omuz_dok', (0, 57.0, -8.0), (11.5, 7.5, 8.5), 'ust', 'bas', seg=14, halka_sayi=7)
    A.kure('alin', (0, 75.0, 7.5), (10.6, 3.8, 5.6), 'ust', 'bas', don=(0.2, 0, 0), seg=14, halka_sayi=7)
    Y.halka('kenar', (0, 64.0, 10.3), 9.6, 10.6, 2.6, 'ust', 'bas', seg=26, kes=8, don=(-0.1, 0, 0))
    A.kure('yuz', (0, 63.5, 5.0), (9.2, 9.9, 8.2), 'ten', 'bas', seg=18, halka_sayi=11, kontur=False)
    # parlak gülüş
    yol = [(-4.8, 59.6), (-2.5, 57.5), (0.0, 56.9), (2.5, 57.5), (4.8, 59.6)]

    def zf(x, y):
        return 5.0 + 8.2 * math.sqrt(max(0.05, 1 - (x / 9.2) ** 2 - ((y - 63.5) / 9.9) ** 2))
    A.tup('gulus', [(x, y, zf(x, y) + 0.2) for x, y in yol], lambda t: 0.5 + 0.9 * math.sin(math.pi * t) ** 0.7, 'agiz', 'bas', yan=(0, 1, 0), yassi=0.9, n=9,
          kenar=6, kontur=False)
    # kırmızı gözler (ayrı düğüm)
    for yon in (1, -1):
        gx, gy = yon * 4.9, 66.2
        gz = zf(gx, gy) - 0.4
        c = Vector((gx, gy, gz))
        don = (0, yon * 0.38, yon * 0.42)
        Rm = A._don(don)
        par = []

        def parca(ad, ofs, r, mat):
            par.append(A.kure(ad, c + Rm @ Vector(ofs), r, mat, 'bas', don=don, ozel=True, seg=10, halka_sayi=7))
        parca('beyaz', (0, 0, 0), (3.5, 2.3, 1.0), 'goz_beyaz')
        parca('iris', (0, 0, 0.35), (2.8, 1.8, 1.0), 'goz_iris')
        parca('bebek', (-yon * 0.5, 0.7, 1.0), (0.9, 0.7, 0.5), 'goz_bebek')
        A.ozel_birlestir(par, 'goz_sag' if yon > 0 else 'goz_sol', (gx, gy, gz))


def kostum_kur():
    o = Y.halka('kenar3', (0, 64.0, 12.6), 10.4, 11.4, 0.9, 'gumus', 'bas', seg=26, kes=6, don=(-0.1, 0, 0), ozel=True)
    A.ozel_birlestir([o], 'kostum3_kapuson_kenar', (0, 64, 12.6), gizli=1, kostum=3)
    g = [A.kure('m', (0, 47.6, 9.5), (2.4, 2.8, 1.6), 'mucevher', 'govde', seg=10, halka_sayi=7, ozel=True),
         Y.halka('mr', (0, 47.6, 9.2), 2.2, 2.6, 0.7, 'gumus', 'govde', seg=14, kes=5, ozel=True)]
    A.ozel_birlestir(g, 'kostum3_mucevher', (0, 47.6, 9.4), gizli=1, kostum=3)
    s = A.loft('s', [A.dikey(13.2, 17.4, 12.6, 0, -0.8, 2.4), A.dikey(14.0, 17.7, 12.9, 0, -0.8, 2.4)], 'gumus', 'govde', seg=26, kapak=(False, False),
               ozel=True)
    A.ozel_birlestir([s], 'kostum3_etek_serit', (0, 13.6, -0.8), gizli=1, kostum=3)


def kur():
    A.sifirla()
    A.malzeme_seti(PALET)
    A.eklemleri_kur(EKL)
    govde_kur()
    for yon in (1, -1):
        Y.bacak_gen(yon, hip=26.0, diz=13.0, pant='pant', bot='bot', pr=(4.9, 4.5), cep=False, pac=False, konc_ust=11.0)
        Y.kol_gen(yon, ust='ust', manset='ust', on='ust', el='pant', Xk=14.0, y0=48.6, y1=39.9, r0=4.8, r1=4.6, ym=39.4, mr=5.7, yon_kol=39.8, ye=31.2,
                  ro=4.1, re=3.4, ay=27.4)
    bas_kur()
    kostum_kur()
    A.eklem_don('bas', -0.12)
    A.bos('silah_tutamak', (14, 28.6, 0.4), 'elSag')
    A.bitir(kontur_kalin=0.75, kontur_oran=0.3, oranlar={'bas': 0.25})


def main():
    bayrak = A.baslat()
    kur()
    n = A.ucgen_say(('kostum',))
    print('ÜÇGEN (kostüm eklentileri hariç):', n, ' hepsi:', A.ucgen_say())
    if 'glb' in bayrak:
        A.disa_aktar('kent')
    if 'render' in bayrak:
        if os.environ.get('AVCI_KAFA'):
            Y.render_kafa(SCRATCH, z=float(os.environ['AVCI_KAFA']))
        else:
            Y.render4(SCRATCH)


if __name__ == '__main__':
    main()
