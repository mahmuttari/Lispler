"""Hayalet Avcıları AVC1: Ponko (kovboy, erkek), gerçek 3B Blender modeli (www/model/avci-ponko.glb).

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/avci_ponko.py -- [glb] [render]
  glb: www/model/avci-ponko.glb yazar. render: dört görünüş (ön, yan, arka, 3/4) Cycles ile scratch klasörüne (AVCI_SCRATCH ya da
  .../scratchpad/avci3d/ponko/). Karşılaştırma levhası: python3 avci_ponko.py ile değil, betiğin sonundaki levha() (render sonrası otomatik).
Hedef görünüm: gorsel/hamblender/MS06.png model paftası, onaylı tasarım ref-ponko.png, kostümler gorsel/ham3d/D03.png alt satır.
Eklem/ölçü/malzeme sözleşmesi avci_ortak.py başlığındadır. Konumlar OYUN koordinatıdır (x yan, y yukarı, +z ön). Sag = +X.
Eller boş; silah YOK (yalnız 'silah_tutamak' boş düğümü elSag altında). Dinlenme duruşu: kollar aşağıda, eklemler 0 dönüşte.

SÖZLEŞME NOTLARI (ortak sete EK malzemeler; oyun kostüm rengini bu adlarla da değiştirebilir, değiştirmezse kostüm 1 rengi kalır):
  sapka (şapka kenarı), sapka_tepe (şapka tepesi), sapka_bant (şapka bandı), kilif (tabanca kılıfı), taban (bot tabanı).
  Kostüm 1/2/3 farkları: yalnız renk (KOSTUM tablosu). Kostüm 3 (Altın Şapka) şapka ve bant renkleri de değişir. Kostüm 2/3 için ayrı
  'kostum2_*' / 'kostum3_*' eklenti düğümü YOKTUR (D03'te kostümler yalnız renk).
  'kas' malzemesi hem kaşta hem sacta KULLANILMAZ: saç 'sac', kaş 'kas'.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avci_ortak as A  # noqa: E402
import avci_ms0609_yardim as Y  # noqa: E402

SCRATCH = os.environ.get('AVCI_SCRATCH', os.path.join(Y.SCR, 'ponko'))

KOSTUM = {
    1: {'ten': '#f3c9a0', 'sac': '#4a2412', 'ust': '#d62f3a', 'ust_acik': '#e65660', 'pant': '#4a4048', 'bot': '#7b4423',
        'bot_metal': '#a8693c', 'kemer': '#5c3a14', 'toka': '#e8b030', 'kas': '#3a1d0a', 'altin': '#e8b030',
        'sapka': '#6e3b25', 'sapka_tepe': '#7d4129', 'sapka_bant': '#e8b030', 'kilif': '#8a5530', 'taban': '#3a2210'},
    2: {'ten': '#f3c9a0', 'sac': '#4a2412', 'ust': '#ee8a1c', 'ust_acik': '#f7a53a', 'pant': '#4a4048', 'bot': '#7b4423',
        'bot_metal': '#a8693c', 'kemer': '#5c3a14', 'toka': '#e8b030', 'kas': '#3a1d0a', 'altin': '#e8b030',
        'sapka': '#6e3b25', 'sapka_tepe': '#7d4129', 'sapka_bant': '#e8b030', 'kilif': '#8a5530', 'taban': '#3a2210'},
    3: {'ten': '#f3c9a0', 'sac': '#4a2208', 'ust': '#f0b818', 'ust_acik': '#f8d34a', 'pant': '#4a4048', 'bot': '#7b4423',
        'bot_metal': '#a8693c', 'kemer': '#5c3a14', 'toka': '#e8b030', 'kas': '#3a1d0a', 'altin': '#e8b030',
        'sapka': '#e59c0a', 'sapka_tepe': '#f0b020', 'sapka_bant': '#7c2d12', 'kilif': '#8a5530', 'taban': '#3a2210'},
}
PALET = dict(KOSTUM[1])
PALET.update({'goz_iris': '#5a3018'})

B = dict(Y.BAS)
GOVDE = [(36.0, 10.8, 7.3, 0.4), (44.0, 11.8, 7.7, 0.6), (50.0, 12.4, 7.9, 0.7), (55.5, 12.2, 7.5, 0.5),
         (58.8, 10.6, 6.6, 0.4), (60.2, 6.6, 5.4, 0.3), (61.2, 5.2, 4.8, 0.3)]
gz = lambda x, y, yon=1, kay=0.12: Y.govde_z(GOVDE, x, y, yon, kay)


def govde_kur():
    A.loft('gomlek', [A.dikey(y, rx, rz, 0, cz, 2.6) for y, rx, rz, cz in GOVDE], 'ust', 'govde', seg=22)
    # yaka: boyunu saran bant + iki kanat
    A.loft('yaka', [A.dikey(58.6, 6.3, 5.9, 0, 0.7, 2.2), A.dikey(60.3, 6.7, 6.2, 0, 0.7, 2.2), A.dikey(62.4, 6.0, 5.6, 0, 0.8, 2.2),
                    A.dikey(63.0, 5.3, 5.0, 0, 0.8, 2.2)], 'ust', 'govde', seg=18, kontur=False)
    for yon in (-1, 1):
        A.kutu('yaka_kanat', (yon * 3.9, 59.7, 6.4), (5.6, 1.5, 5.0), 'ust', 'govde', yr=0.6, don=(-0.7, 0, -yon * 0.55), kontur=False)
        A.kutu('yaka_kanat_ic', (yon * 3.7, 59.4, 6.7), (4.2, 0.6, 3.6), 'ust_acik', 'govde', yr=0.25, don=(-0.7, 0, -yon * 0.55), kontur=False)
    # düğme şeridi ve altın düğmeler
    A.tup('serit', [(0, 58.6, gz(0, 58.6, 1, 0.3)), (0, 48, gz(0, 48, 1, 0.3)), (0, 41, gz(0, 41, 1, 0.3))], lambda t: 1.15, 'ust_acik', 'govde',
          yan=(1, 0, 0), yassi=0.4, genis=1.0, n=5, kenar=6, kontur=False)
    for y in (56.0, 51.4, 46.8, 42.2):
        A.kure('dugme', (0, y, gz(0, y, 1, 0.75)), 0.82, 'altin', 'govde', seg=8, halka_sayi=5, kontur=False)
    # göğüs ceplerinin kapakları
    for yon in (-1, 1):
        x = yon * 5.9
        A.kutu('cep', (x, 50.3, gz(x, 50.3, 1, 0.55)), (5.6, 5.6, 1.1), 'ust', 'govde', yr=0.5, kontur=False)
        A.kutu('cep_kapak', (x, 52.7, gz(x, 52.7, 1, 0.8)), (5.9, 2.2, 1.3), 'ust_acik', 'govde', yr=0.5, kontur=False)
        A.kure('cep_dugme', (x, 51.7, gz(x, 51.7, 1, 1.5)), 0.55, 'altin', 'govde', seg=8, halka_sayi=5, kontur=False)
    # kemer, toka
    A.loft('kemer', [A.dikey(35.9, 11.2, 7.8, 0, 0.5, 3), A.dikey(36.5, 12.3, 8.4, 0, 0.5, 3), A.dikey(39.8, 12.3, 8.4, 0, 0.5, 3),
                     A.dikey(40.4, 11.3, 7.9, 0, 0.5, 3)], 'kemer', 'govde', seg=18, kontur=False)
    A.kutu('toka_dis', (0, 38.1, 9.0), (7.2, 5.6, 1.5), 'toka', 'govde', yr=0.7, kontur=False)
    A.kutu('toka_ic', (0, 38.1, 9.6), (4.2, 3.0, 1.5), 'kemer', 'govde', yr=0.4, kontur=False)
    A.kutu('toka_dil', (0, 38.1, 10.1), (0.9, 3.4, 0.7), 'toka', 'govde', yr=0.3, kontur=False)
    # tabanca kılıfı (ekranda solda = -X kalça)
    A.kutu('kilif', (-12.2, 31.5, 1.2), (4.4, 9.4, 5.6), 'kilif', 'govde', yr=1.3, don=(0, 0, 0.05))
    A.kutu('kilif_kapak', (-12.2, 35.6, 1.3), (4.8, 3.2, 6.0), 'kemer', 'govde', yr=0.9, kontur=False)
    A.kure('kilif_dugme', (-14.5, 35.2, 1.3), 0.6, 'toka', 'govde', seg=8, halka_sayi=5, kontur=False)


def kalca_kur():
    A.loft('kalca_pant', [A.dikey(23.8, 11.4, 7.2, 0, 0.4, 3), A.dikey(26.5, 12.5, 8.0, 0, 0.4, 3), A.dikey(31, 12.3, 7.9, 0, 0.4, 3),
                          A.dikey(36.5, 11.8, 7.6, 0, 0.4, 3), A.dikey(38.6, 10.8, 7.2, 0, 0.4, 3)], 'pant', 'kalca', seg=20)


def bacak_kur(yon):
    X = yon * 7.0
    ad = lambda n: A.yan_ad(n, yon)
    Y.uyluk(yon)
    Y.baldir(yon, y1=11.0)
    A.kure('pac', (X, 12.0, 0.4), (6.2, 2.2, 6.3), 'pant', ad('diz'), seg=16, halka_sayi=7)
    # kovboy botu: konç aşağı dar, yukarı hafif açılır; açık kahve üst şerit; altın süs
    A.loft('konc', [A.dikey(3.8, 5.1, 5.2, X, 0.5, 2.6), A.dikey(5.0, 5.4, 5.5, X, 0.5, 2.6), A.dikey(9.0, 5.5, 5.6, X, 0.5, 2.6),
                    A.dikey(12.6, 6.0, 6.0, X, 0.5, 2.6), A.dikey(13.6, 6.2, 6.2, X, 0.5, 2.6)], 'bot', ad('diz'), seg=16, kapak=(False, True))
    A.loft('konc_ust', [A.dikey(12.0, 6.05, 6.05, X, 0.5, 2.6), A.dikey(12.4, 6.35, 6.35, X, 0.5, 2.6), A.dikey(14.0, 6.35, 6.35, X, 0.5, 2.6),
                        A.dikey(14.5, 5.95, 5.95, X, 0.5, 2.6)], 'bot_metal', ad('diz'), seg=16, kontur=False)
    for s in (-1, 1):                          # önde altın kıvrımlı süs (iki yay)
        x0 = X + yon * 0.4
        nok = [(x0 + s * 0.2, 5.4, 5.9), (x0 + s * 2.0, 6.9, 5.5), (x0 + s * 2.6, 9.0, 5.3), (x0 + s * 0.8, 10.4, 5.6)]
        A.tup('suz', nok, lambda t: 0.45, 'altin', ad('diz'), yan=(0, 0, 1), n=6, kenar=5, kontur=False)
    Y.ayak(yon, 'bot', 'taban', X=7.0, tw=10.0, tz=19.8)
    A.kutu('topuk', (X, 1.9, -5.4), (7.8, 3.4, 5.4), 'taban', ad('bilek'), yr=0.6, kontur=False)


def kol_kur(yon):
    Y.kol(yon, ust='ust', ust_r=(4.6, 4.4), kisa=True, manset='ust_acik', on_r=(3.6, 3.0), manset_y=45.4)
    Y.el(yon)


def bas_kur():
    Y.kafa(B)
    Y.kulak(B, 72.2)
    Y.yuz(B, kadin=False, gx=5.9, gy=72.0, gs=0.68, kas_y=76.3, kas_ic=2.4, kas_dis=9.3, kas_aci=1.9, kas_kalin=2.1, agiz_y=65.2, agiz_gen=3.3)
    # saç: kafatasını saran kabuk; şapkanın altından alın perçemi, favori, ense
    def alt(a):
        s = min(a, 2 * math.pi - a)
        return 79.8 - 10.4 * Y.sstep(0.42, 1.05, s) - 1.6 * Y.sstep(1.8, 2.7, s) + 0.9 * math.sin(a * 9) * Y.sstep(0.5, 1.0, s)
    Y.sac_kabuk('sac_kabuk', B, 'sac', 85.0, alt, lambda y, a: 1.7 + 0.5 * math.sin(a * 5 + 1) + 0.9 * Y.sstep(1.6, 2.8, min(a, 2 * math.pi - a)),
                oluk=0.28, oluk_f=15, ny=8)
    for i, aa in enumerate((-0.62, -0.36, -0.1, 0.16, 0.42, 0.66)):     # alın perçemleri (sola taranmış)
        Y.perceme_yuzey(B, aa, 83.5, 5.6 + (i % 2) * 0.8, k=2.2, flare=1.2, curl=-0.5, r0=1.9, genis=1.5, cekis=0.4)
    for yon in (-1, 1):                                                   # favoriler
        Y.perceme_yuzey(B, yon * 1.42, 77.0, 8.5, k=1.8, flare=0.9, curl=yon * 0.2, r0=2.1, genis=1.2)
        Y.perceme_yuzey(B, yon * 1.15, 78.5, 7.0, k=1.9, flare=0.6, curl=yon * 0.1, r0=1.9, genis=1.2)
    for i in range(9):                                                    # ense ve yan dalgalı perçemler
        aa = 1.95 + i * 0.27
        Y.perceme_yuzey(B, aa, 77.0, 10.5 + (i % 3) * 1.4, k=1.9, flare=2.0, curl=(0.35 if i % 2 else -0.35), r0=2.1, genis=1.4)


DY = -3.0     # şapka alçaltma


def sapka_kur():
    def yfn(r, th):
        c = math.cos(th)
        return 5.6 * r ** 3 * math.sin(th) ** 2 - 1.1 * r ** 2 * max(0.0, c) + 1.8 * r ** 2 * max(0.0, -c)
    Y.siperlik('sapka_kenar', 'sapka', 'bas', (0, 83.4 + DY, 2.1), 26.0, 23.4, 2.0, yfn, na=40)
    A.loft('sapka_tepe', [A.dikey(82.8 + (y - 82.8) * 1.28 + DY, rx, rz, 0, 1.95, 2.3) for y, rx, rz in
                          ((82.8, 14.9, 13.9), (87.0, 14.8, 13.7), (92.0, 14.0, 12.9), (96.5, 12.6, 11.6), (99.2, 10.4, 9.6), (100.0, 7.5, 6.8),
                           (98.6, 4.5, 4.2), (97.8, 0.8, 0.8))], 'sapka_tepe', 'bas', seg=24)
    A.loft('sapka_bant', [A.dikey(y + DY, rx, rz, 0, 1.95, 2.4) for y, rx, rz in ((83.6, 15.1, 14.1), (84.1, 15.6, 14.6), (86.7, 15.5, 14.5), (87.2, 15.0, 14.0))],
           'sapka_bant', 'bas', seg=24, kontur=False)


def kur():
    A.sifirla()
    A.malzeme_seti(PALET)
    A.eklemleri_kur()
    govde_kur()
    kalca_kur()
    for yon in (1, -1):
        bacak_kur(yon)
        kol_kur(yon)
    bas_kur()
    sapka_kur()
    A.eklem_don('bas', -0.20)
    A.bos('silah_tutamak', (15, 34.2, 0.4), 'elSag')
    A.bitir(kontur_kalin=0.7, kontur_oran=0.3, oranlar={'bas': 0.2})


def main():
    bayrak = A.baslat()
    kur()
    print('ÜÇGEN (kostüm eklentileri hariç):', A.ucgen_say(('kostum',)), ' hepsi:', A.ucgen_say())
    if 'glb' in bayrak:
        A.disa_aktar('ponko')
    if 'yuz' in bayrak:
        os.makedirs(SCRATCH, exist_ok=True)
        Y.SCR = os.path.dirname(SCRATCH)
        Y.yuz_render('ponko', ornek=int(os.environ.get('AVCI_ORNEK', '40')))
        print('YUZ', Y.yuz_levha('ponko', 'MS06', (50, 140, 410, 430), (1140, 140, 1500, 430)))
    if 'render' in bayrak:
        os.makedirs(SCRATCH, exist_ok=True)
        A.render_gorunumler(os.path.join(SCRATCH, 'r'), ornek=int(os.environ.get('AVCI_ORNEK', '24')))
        try:
            print('LEVHA', Y.levha('ponko', 'MS06'))
        except Exception as e:  # noqa: BLE001
            print('levha hata', e)


if __name__ == '__main__':
    main()
