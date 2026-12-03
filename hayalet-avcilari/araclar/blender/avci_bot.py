"""Hayalet Avcıları AVC1: Bot (MS13, robot), gerçek 3B Blender modeli (www/model/avci-bot.glb).

Çalıştırma (başsız): blender -b -P araclar/blender/avci_bot.py -- [glb] [render]
Hedef görünüm: gorsel/hamblender/MS13.png, ref-bot.png, D06.png 5. hücre. Silah yok (eller boş). Kostüm eklentisi yok:
oyunda botun ülkeye özel giysisi kodla (ulkeGiydir) eklenir; bu model yalnız gri metal gövdedir.
Eklem sözleşmesi aynen korunur (kok > kalca > govde > bas; govde > omuz > kol > dirsek > el; kalca > bacak > diz > bilek). Robota özgü ölçüler
(uc-avci.js botIskelet: kalcaY 30, omuzX 17, bacakX 8, basY 26): kalca y=28, omuz ±15.5 y=46, dirsek y=37, el y=28.5, bacak ±7.5, diz y=14, bilek y=4,
baş eklemi y=51. Kod iskeletindeki dev kutu başı (38x34x34) paftaya göre küçültüldü: kafa 22x20x19, saç dahil boy/baş oranı paftaya yakın.
MALZEME EŞLEMESİ (robotun kendi adları yoktur, sözleşme adları şöyle kullanılır): ten = kafa ve eller (açık gri), ust = gövde ve uzuvlar,
ust_acik = el parmakları ve ayak üstü (daha açık), pant = eklem halkaları, kulaklık, bel (koyu gri), bot = ayakkabı tabanı (koyu),
bot_metal = ayakkabı üstü, kemer = kulaklık iç diski, sac = saç tutamı, goz_bebek = siyah göz ve karakteristik gülüş dişleri (agiz),
goz_beyaz = göz parıltısı, 'isik' = göğüsteki iki camgöbeği ışık (ek malzeme, emisyonlu).
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avci_ortak as A  # noqa: E402
import avci_yz1013 as Y  # noqa: E402

SCRATCH = os.environ.get('AVCI_SCRATCH', '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/avci3d/bot')

PALET = {
    'ten': '#adafb4', 'sac': '#2d2b2e', 'ust': '#92959b', 'ust_acik': '#b6b8bd', 'pant': '#5b5d64', 'bot': '#4f5157', 'bot_metal': '#a0a2a8',
    'kemer': '#464850', 'toka': '#c4ccd8', 'goz_beyaz': '#ffffff', 'goz_iris': '#101012', 'goz_bebek': '#0b0b0d', 'kas': '#2d2b2e',
    'agiz': '#121214', 'kontur': '#1b1030', 'altin': '#e8b030', 'isik': '#22d3ee',
}

EKL = Y.eklem_listesi(kalca=28, omuz=(15.5, 46), bas=(0, 51, 0), dirsek_y=37, el_y=28.5, bacak_x=7.5, diz_y=14, bilek_y=4)


def govde_kur():
    A.kutu('govde', (0, 39.6, 0), (24.0, 19.6, 15.0), 'ust', 'govde', yr=3.0, seg=3)
    A.kutu('govde_kayis', (0, 31.4, 0), (22.0, 1.8, 13.8), 'pant', 'govde', yr=0.6, kontur=False)
    A.kutu('bel', (0, 29.2, 0), (19.6, 4.2, 12.4), 'pant', 'govde', yr=1.4, kontur=False)
    A.loft('boyun', [A.dikey(48.0, 4.8, 4.8, 0, 0), A.dikey(52.5, 4.8, 4.8, 0, 0)], 'pant', 'govde', seg=14, kontur=False)
    A.kutu('panel', (0, 41.2, 7.6), (12.4, 7.8, 1.0), 'ust_acik', 'govde', yr=0.6, kontur=False)
    for x in (-3.1, 3.1):                                    # göğüs ışıkları (halka + parlak çekirdek)
        A.kutu('isik_halka', (x, 41.2, 8.0), (4.4, 4.2, 0.8), 'pant', 'govde', yr=1.0, kontur=False)
        A.kutu('isik', (x, 41.2, 8.5), (3.6, 3.4, 1.2), 'isik', 'govde', yr=1.0, kontur=False)
    for yon in (-1, 1):                                      # omuz topları, sırt vidaları
        A.kure('omuz_top', (yon * 15.2, 46.2, 0), (5.2, 4.6, 5.2), 'pant', 'govde', seg=14, halka_sayi=8)
        A.kure('vida', (yon * 7.0, 47.0, -7.6), (0.9, 0.9, 0.5), 'pant', 'govde', seg=6, halka_sayi=4, kontur=False)
    A.kutu('sirt_panel', (0, 40.0, -7.6), (14.0, 12.0, 0.8), 'ust_acik', 'govde', yr=0.5, kontur=False)


def kalca_kur():
    A.kutu('leğen', (0, 25.6, 0), (20.4, 6.6, 12.4), 'pant', 'kalca', yr=1.8)


def bacak_kur(yon):
    X = yon * 7.7
    ad = lambda n: A.yan_ad(n, yon)
    A.loft('uyluk', [A.dikey(27.4, 4.4, 4.4, X, 0, 2.4), A.dikey(26.6, 5.7, 5.7, X, 0, 2.6), A.dikey(18.2, 5.7, 5.7, X, 0, 2.6),
                     A.dikey(17.4, 4.6, 4.6, X, 0, 2.4)], 'ust', ad('bacak'), seg=18)
    A.loft('diz_halka', [A.dikey(16.8, 4.4, 4.4, X, 0), A.dikey(16.0, 5.8, 5.8, X, 0), A.dikey(12.4, 5.8, 5.8, X, 0), A.dikey(11.6, 4.4, 4.4, X, 0)],
           'pant', ad('diz'), seg=18, kontur=False)
    A.loft('baldir', [A.dikey(12.0, 4.6, 4.6, X, 0.2, 2.4), A.dikey(11.2, 5.8, 5.8, X, 0.2, 2.6), A.dikey(6.6, 5.8, 5.8, X, 0.2, 2.6),
                      A.dikey(5.8, 4.4, 4.4, X, 0.2, 2.4)], 'ust', ad('diz'), seg=18)
    A.kure('ayak_ust', (X, 5.2, 1.8), (7.0, 4.6, 9.2), 'bot_metal', ad('bilek'), seg=18, halka_sayi=9)
    A.kutu('taban', (X, 1.4, 1.8), (13.4, 2.8, 17.0), 'bot', ad('bilek'), yr=1.2, seg=2, kontur=False)


def kol_kur(yon):
    X = yon * 15.5
    ad = lambda n: A.yan_ad(n, yon)
    A.loft('kol_ust', [A.dikey(44.0, 4.0, 4.0, X, 0, 2.4), A.dikey(43.2, 5.2, 5.2, X, 0, 2.6), A.dikey(38.8, 5.2, 5.2, X, 0, 2.6),
                       A.dikey(38.0, 4.0, 4.0, X, 0, 2.4)], 'ust', ad('kol'), seg=18)
    A.loft('dirsek_halka', [A.dikey(37.8, 3.8, 3.8, X, 0), A.dikey(37.2, 4.8, 4.8, X, 0), A.dikey(36.0, 4.8, 4.8, X, 0), A.dikey(35.4, 3.8, 3.8, X, 0)],
           'pant', ad('dirsek'), seg=16, kontur=False)
    A.loft('on_kol', [A.dikey(35.2, 4.2, 4.2, X, 0, 2.4), A.dikey(34.6, 5.4, 5.4, X, 0, 2.6), A.dikey(30.6, 5.2, 5.2, X, 0, 2.6),
                      A.dikey(30.0, 4.0, 4.0, X, 0, 2.4)], 'ust', ad('dirsek'), seg=18)
    A.loft('bilek_halka', [A.dikey(29.8, 3.4, 3.4, X, 0), A.dikey(29.2, 4.2, 4.2, X, 0), A.dikey(28.4, 4.2, 4.2, X, 0), A.dikey(27.8, 3.4, 3.4, X, 0)],
           'pant', ad('el'), seg=14, kontur=False)
    Y.el_kur(yon, X, 29.8, ad('el'), ten='ust_acik', olcek=1.55)


def bas_kur():
    A.kutu('kafa', (0, 62.6, 0), (24.0, 21.0, 20.0), 'ten', 'bas', yr=3.6, seg=3)
    A.kutu('yuz_cukur', (0, 62.6, 9.6), (19.0, 15.0, 1.2), 'ten', 'bas', yr=2.6, kontur=False)    # hafif çıkıntılı yüz levhası
    for yon in (-1, 1):                                      # kulaklık kapsülleri
        x0 = yon * 12.0
        u, v = (0, 0, 1), (0, 1, 0)
        halk = [A.kesit((x0, 62.6, 0), 5.4, 5.4, 2.2, u=u, v=v), A.kesit((x0 + yon * 0.9, 62.6, 0), 7.0, 7.0, 2.2, u=u, v=v),
                A.kesit((x0 + yon * 3.6, 62.6, 0), 7.0, 7.0, 2.2, u=u, v=v), A.kesit((x0 + yon * 4.5, 62.6, 0), 5.4, 5.4, 2.2, u=u, v=v)]
        A.loft('kulaklik', halk, 'pant', 'bas', seg=22)
        A.loft('kulaklik_ic', [A.kesit((x0 + yon * 4.1, 62.6, 0), 4.2, 4.2, 2.0, u=u, v=v), A.kesit((x0 + yon * 5.0, 62.6, 0), 4.0, 4.0, 2.0, u=u, v=v)],
               'kemer', 'bas', seg=18, kontur=False)
        A.loft('kulaklik_orta', [A.kesit((x0 + yon * 4.9, 62.6, 0), 2.2, 2.2, 2.0, u=u, v=v), A.kesit((x0 + yon * 5.4, 62.6, 0), 2.0, 2.0, 2.0, u=u, v=v)],
               'pant', 'bas', seg=14, kontur=False)
    zf = 10.2
    for yon in (1, -1):                                      # göz: çukur halkası, siyah göz, iki parıltı, üst kapak çizgisi
        gx, gy = yon * 5.9, 66.4
        par = [A.kure('goz', (gx, gy, zf + 0.35), (3.0, 3.4, 1.3), 'goz_bebek', 'bas', seg=14, halka_sayi=9, ozel=True, kontur=False),
               A.kure('parilti', (gx - 1.1, gy + 1.4, zf + 1.5), (1.0, 1.1, 0.5), 'goz_beyaz', 'bas', seg=8, halka_sayi=5, ozel=True, kontur=False),
               A.kure('parilti2', (gx + 1.2, gy - 1.3, zf + 1.4), (0.6, 0.6, 0.4), 'goz_beyaz', 'bas', seg=6, halka_sayi=4, ozel=True, kontur=False)]
        A.ozel_birlestir(par, 'goz_sag' if yon > 0 else 'goz_sol', (gx, gy, zf + 0.2))
    zig = [(-7.2, 58.0), (-5.2, 61.4), (-3.1, 58.0), (-1.0, 61.4), (1.1, 58.0), (3.2, 61.4), (5.3, 58.0), (7.4, 61.0)]
    A.tup('agiz', [(x, y, zf + 0.15) for x, y in zig], lambda t: 0.95, 'agiz', 'bas', yan=(0, 1, 0), yassi=0.5, n=15, kenar=5, kontur=False)


def sac_kur():
    HC = Vector((0, 67.0, -0.6))
    HR = (11.6, 8.8, 10.4)
    A.kure('sac_taban', (0, 72.6, -0.8), (12.2, 4.8, 11.2), 'sac', 'bas', seg=18, halka_sayi=8)
    T = lambda *a, **k: Y.tutam(HC, HR, 'tutam', *a, **k)
    for az, el, boy, en, ca, ce, g in ((0, 64, 14.0, 6.0, 0.8, 0.7, 0.0), (-45, 62, 12.5, 5.6, -0.9, 0.6, 0.0), (45, 62, 12.5, 5.6, 0.9, 0.6, 0.0),
                                       (-95, 54, 11.0, 5.0, -1.0, 0.4, 0.0), (95, 54, 11.0, 5.0, 1.0, 0.4, 0.0), (160, 58, 12.0, 5.4, 0.7, 0.5, 0.1),
                                       (-160, 58, 12.0, 5.4, -0.7, 0.5, 0.1), (180, 68, 13.0, 5.8, 0.0, 0.6, 0.1), (20, 74, 13.0, 5.6, -0.5, 0.9, 0.0)):
        T(az, el, boy * 0.9, en * 1.05, ca=ca * 1.1, ce=ce * 0.9, g=g + 0.2, out=0.95, gom=0.82, rf=Y.sivri(en * 1.1, 0.25, 0.05), kenar=8, n=6, yassi=0.9)


def kur():
    A.sifirla()
    A.malzeme_seti(PALET)
    m = A.M('isik')                                          # ışık malzemesi emisyonlu
    p = m.node_tree.nodes['Principled BSDF']
    for ad_ in ('Emission Color', 'Emission'):
        if ad_ in p.inputs:
            p.inputs[ad_].default_value = A.renk('#22d3ee')
            break
    if 'Emission Strength' in p.inputs:
        p.inputs['Emission Strength'].default_value = 1.5
    A.eklemleri_kur(EKL)
    govde_kur()
    kalca_kur()
    for yon in (1, -1):
        bacak_kur(yon)
        kol_kur(yon)
    bas_kur()
    sac_kur()
    A.bos('silah_tutamak', (15.5, 27.4, 0.4), 'elSag')
    A.bitir(kontur_kalin=0.7, kontur_oran=0.35, oranlar={'bas': 0.3})


def main():
    bayrak = A.baslat()
    kur()
    print('ÜÇGEN:', A.ucgen_say(), ' (kostüm eklentisi yok)')
    if 'glb' in bayrak:
        A.disa_aktar('bot')
    if 'render' in bayrak:
        os.makedirs(SCRATCH, exist_ok=True)
        Y.isik_olcek(0.8)
        if os.environ.get('AVCI_KAFA'):
            A.render_gorunumler(os.path.join(SCRATCH, 'kafa'), {'on': (0, -1, 0), 'yan': (1, 0, 0), 'uc4': (-1, -1, 0.25)}, 640, 640, 40, (0, 0, 68), ornek=24)
        else:
            A.render_gorunumler(os.path.join(SCRATCH, 'r'), ornek=24)


if __name__ == '__main__':
    main()
