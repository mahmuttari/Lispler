"""Hayalet Avcıları AVC1: Güllu (kız, kare altın şapkalı, bob saçlı), gerçek 3B Blender modeli (www/model/avci-gul.glb).

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/avci_gul.py -- [glb] [render]
  glb: www/model/avci-gul.glb yazar. render: dört görünüş Cycles ile scratch klasörüne (AVCI_SCRATCH ya da .../scratchpad/avci3d/gul/),
  ardından karşılaştırma levhası (karsilastirma.png).
Hedef görünüm: gorsel/hamblender/MS07.png model paftası, onaylı tasarım ref-gul.png, kostümler gorsel/ham3d/D04.png üst satır.
Eklem/ölçü/malzeme sözleşmesi avci_ortak.py başlığındadır. Konumlar OYUN koordinatıdır. Eller boş; silah YOK ('silah_tutamak' boş düğümü elSag altında).

SÖZLEŞME NOTLARI (ortak sete EK malzemeler): sapka_siyah (şapka kenarı ve pencere), taban (bot tabanı). Şapka kutusu ve yaka/manşet süsü 'altin'.
  Kostüm 2 (Mor): yalnız renk. Kostüm 3 (Kraliçe): sarı saç, açık pembe tunik + GİZLİ eklentiler: kostum3_pelerin (altın şeritli kısa pelerin,
  govde altında), kostum3_agraf (yaka önü altın düğme). Kostüm 1/2'de bunlar gizli=1 olduğu için oyun .visible=false yapar.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avci_ortak as A  # noqa: E402
import avci_ms0609_yardim as Y  # noqa: E402

SCRATCH = os.environ.get('AVCI_SCRATCH', os.path.join(Y.SCR, 'gul'))

_T = {'ten': '#f3c9a0', 'sac': '#7d4527', 'ust': '#d6247f', 'ust_acik': '#e65aa3', 'pant': '#7a1f4e', 'bot': '#5b3a2e',
      'bot_metal': '#7d5646', 'kemer': '#5b3a21', 'toka': '#e8b030', 'kas': '#4a2716', 'altin': '#e8b030', 'sapka_siyah': '#2b2a33',
      'taban': '#34211d', 'goz_iris': '#4a2a16'}
KOSTUM = {
    1: dict(_T),
    2: dict(_T, ust='#a23be0', ust_acik='#bb6aee'),
    3: dict(_T, ust='#f0abfc', ust_acik='#f7c9fd', sac='#e8a818', kas='#7a4a14'),
}
PALET = dict(KOSTUM[1])

B = dict(Y.BAS, rx=11.7, ry=11.4, rz=11.1, cy=73.0, jaw=0.30)
GOVDE = [(36.0, 10.0, 6.8, 0.3), (43.0, 10.8, 7.1, 0.45), (50.0, 11.8, 7.5, 0.6), (55.5, 11.8, 7.2, 0.5),
         (58.8, 10.4, 6.5, 0.4), (60.2, 6.4, 5.3, 0.3), (61.2, 5.0, 4.7, 0.3)]
gz = lambda x, y, yon=1, kay=0.12: Y.govde_z(GOVDE, x, y, yon, kay)


def govde_kur():
    # tunik: omuzdan beline, belin altında hafif açılan etek
    A.loft('tunik', [A.dikey(31.4, 12.5, 8.6, 0, 0.35, 2.6), A.dikey(33.6, 11.9, 8.2, 0, 0.35, 2.6), A.dikey(35.6, 10.9, 7.4, 0, 0.35, 2.6)] +
           [A.dikey(y, rx, rz, 0, cz, 2.6) for y, rx, rz, cz in GOVDE], 'ust', 'govde', seg=22)
    # etek kenarı: ince açık şerit
    A.loft('etek_serit', [A.dikey(31.2, 12.7, 8.8, 0, 0.35, 2.6), A.dikey(31.9, 12.8, 8.9, 0, 0.35, 2.6), A.dikey(32.5, 12.5, 8.6, 0, 0.35, 2.6)],
           'ust_acik', 'govde', seg=22, kontur=False)
    # ön ortada dikiş çizgisi
    A.tup('dikis', [(0, 58.6, gz(0, 58.6, 1, 0.3)), (0, 45, gz(0, 45, 1, 0.3)), (0, 40, gz(0, 40, 1, 0.3)), (0, 32.4, 9.0)], lambda t: 0.5, 'ust_acik', 'govde',
          yan=(1, 0, 0), yassi=0.5, n=6, kenar=5, kontur=False)
    # ayakta duran yaka + altın kenar
    A.loft('yaka', [A.dikey(58.4, 6.2, 5.8, 0, 0.7, 2.2), A.dikey(60.4, 6.5, 6.0, 0, 0.7, 2.2), A.dikey(62.0, 6.0, 5.5, 0, 0.8, 2.2)],
           'ust', 'govde', seg=18, kontur=False)
    A.loft('yaka_altin', [A.dikey(61.7, 6.05, 5.55, 0, 0.8, 2.2), A.dikey(62.2, 6.3, 5.8, 0, 0.8, 2.2), A.dikey(63.0, 6.2, 5.7, 0, 0.8, 2.2),
                          A.dikey(63.5, 5.6, 5.1, 0, 0.8, 2.2)], 'altin', 'govde', seg=18, kontur=False)
    # kemer ve altın toka
    A.loft('kemer', [A.dikey(35.7, 11.0, 7.7, 0, 0.5, 3), A.dikey(36.3, 11.8, 8.3, 0, 0.5, 3), A.dikey(39.7, 11.8, 8.3, 0, 0.5, 3),
                     A.dikey(40.3, 10.9, 7.7, 0, 0.5, 3)], 'kemer', 'govde', seg=18, kontur=False)
    A.kutu('toka_dis', (0, 38.0, 8.9), (7.4, 5.6, 1.5), 'toka', 'govde', yr=0.7, kontur=False)
    A.kutu('toka_ic', (0, 38.0, 9.5), (4.4, 3.0, 1.5), 'kemer', 'govde', yr=0.4, kontur=False)
    A.kutu('toka_dil', (0, 38.0, 10.0), (0.9, 3.4, 0.7), 'toka', 'govde', yr=0.3, kontur=False)


def kalca_kur():
    A.loft('kalca_pant', [A.dikey(23.6, 10.8, 7.0, 0, 0.4, 3), A.dikey(26.5, 11.8, 7.6, 0, 0.4, 3), A.dikey(31, 11.6, 7.5, 0, 0.4, 3),
                          A.dikey(36.5, 11.3, 7.3, 0, 0.4, 3), A.dikey(38.8, 10.4, 6.9, 0, 0.4, 3)], 'pant', 'kalca', seg=20)


def bacak_kur(yon):
    X = yon * 7.0
    ad = lambda n: A.yan_ad(n, yon)
    Y.uyluk(yon, r0=5.3, r1=4.8)
    Y.baldir(yon, r0=4.8, r1=4.9, y1=10.6)
    # kısa bot: kıvrık ağız
    A.loft('konc', [A.dikey(3.8, 5.0, 5.1, X, 0.5, 2.6), A.dikey(5.0, 5.2, 5.3, X, 0.5, 2.6), A.dikey(9.0, 5.3, 5.4, X, 0.5, 2.6),
                    A.dikey(11.0, 5.4, 5.5, X, 0.5, 2.6)], 'bot', ad('diz'), seg=16, kapak=(False, True))
    A.loft('konc_agiz', [A.dikey(8.2, 5.4, 5.5, X, 0.5, 2.6), A.dikey(8.8, 6.1, 6.2, X, 0.5, 2.6), A.dikey(12.3, 6.1, 6.2, X, 0.5, 2.6),
                         A.dikey(12.9, 5.5, 5.6, X, 0.5, 2.6)], 'bot_metal', ad('diz'), seg=16)
    Y.ayak(yon, 'bot', 'taban', X=7.0, tw=9.8, tz=19.2)


def kol_kur(yon):
    Y.kol(yon, ust='ust', ust_r=(4.5, 4.35), kisa=False, bilek_y=39.3, manset='altin', manset_r=1.05, manset_y=39.2, on_r=(3.4, 2.9), manset_kalin=2.3)
    Y.el(yon)


def bas_kur():
    Y.kafa(B)
    Y.kulak(B, 72.0)
    Y.yuz(B, kadin=True, gx=5.7, gy=71.8, gs=0.72, kas_y=76.6, kas_ic=2.6, kas_dis=9.0, kas_aci=1.0, kas_kalin=1.5, agiz_y=65.2, agiz_gen=3.0,
          kirpik=True, burun_y=69.1)

    def alt(a):
        s = min(a, 2 * math.pi - a)
        return 79.0 - 15.6 * Y.sstep(0.5, 1.15, s) - 1.4 * Y.sstep(1.6, 2.8, s)

    def kalin(y, a):
        s = min(a, 2 * math.pi - a)
        flare = Y.sstep(0, 1, (70.0 - y) / 7.0)
        k = 1.9 + 2.5 * flare + 0.9 * Y.sstep(1.5, 2.7, s)
        if 1.2 < s < 1.95 and 67.5 < y < 76.0:
            k -= 0.9 * math.sin(math.pi * (s - 1.2) / 0.75) * Y.sstep(67.5, 69.5, y) * (1 - Y.sstep(74.0, 76.0, y))
        return k
    Y.sac_kabuk('sac_kabuk', B, 'sac', 84.6, alt, kalin, na=48, ny=10, cz_fn=lambda y: -1.3 * Y.sstep(0, 1, (70.0 - y) / 7.0), oluk=0.28, oluk_f=16, incel=0.8)


def sapka_kur():
    # siyah kenar (yassı halka) + altın kare kutu + önde siyah pencere
    Y.siperlik('sapka_kenar', 'sapka_siyah', 'bas', (0, 85.0, 2.3), 13.6, 12.6, 1.8, lambda r, th: 0.35 * r * r, rn=(0.0, 0.3, 0.6, 0.85, 0.95), na=32)
    A.kutu('sapka_kutu', (0, 91.6, 2.9), (17.8, 11.6, 8.8), 'altin', 'bas', yr=1.1)
    A.kutu('sapka_pencere', (0, 92.0, 7.15), (11.4, 5.6, 0.9), 'sapka_siyah', 'bas', yr=0.3, kontur=False)
    A.kutu('sapka_serit', (0, 86.2, 2.9), (18.6, 1.0, 9.6), 'altin', 'bas', yr=0.3, kontur=False)


def kostum_kur():
    def ozel(ad, parcalar, merkez, k):
        A.ozel_birlestir(parcalar, ad, merkez, gizli=1, kostum=k)
    yler = [59.4 - i * 2.6 for i in range(12)]
    rx_f = lambda y: 14.3 + (59.4 - y) * 0.2
    rz_f = lambda y: 9.9 + (59.4 - y) * 0.12
    a0, a1 = math.pi - 1.5, math.pi + 1.5
    parca = [Y.yay_levha('pelerin', 'ust', 'govde', a0, a1, yler, rx_f, rz_f, 0.9, cz=0.3, na=16, ozel=True)]
    for a in (a0, a1):                                   # ön kenar şeritleri
        nok = [(math.sin(a) * rx_f(y), y, 0.3 + math.cos(a) * rz_f(y)) for y in (59.0, 52.0, 45.0, 38.0, 31.0)]
        parca.append(A.tup('pel_serit', nok, lambda t: 0.75, 'altin', 'govde', yan=(1, 0, 0), n=8, kenar=6, ozel=True))
    nok = [(math.sin(a0 + (a1 - a0) * i / 10) * rx_f(31.4), 31.4, 0.3 + math.cos(a0 + (a1 - a0) * i / 10) * rz_f(31.4)) for i in range(11)]
    parca.append(A.tup('pel_etek', nok, lambda t: 0.75, 'altin', 'govde', yan=(0, 1, 0), n=11, kenar=6, ozel=True))
    ozel('kostum3_pelerin', parca, (0, 45, 0), 3)
    ag = A.kure('agraf', (0, 59.2, 6.4), (1.7, 1.7, 1.2), 'altin', 'govde', seg=10, halka_sayi=7, ozel=True)
    A.ozel_birlestir([ag], 'kostum3_agraf', (0, 59.2, 6.4), gizli=1, kostum=3)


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
    kostum_kur()
    A.eklem_don('bas', -0.20)
    A.bos('silah_tutamak', (15, 34.2, 0.4), 'elSag')
    A.bitir(kontur_kalin=0.7, kontur_oran=0.3, oranlar={'bas': 0.2})


def main():
    bayrak = A.baslat()
    kur()
    print('ÜÇGEN (kostüm eklentileri hariç):', A.ucgen_say(('kostum',)), ' hepsi:', A.ucgen_say())
    if 'glb' in bayrak:
        A.disa_aktar('gul')
    if 'yuz' in bayrak:
        os.makedirs(SCRATCH, exist_ok=True)
        Y.SCR = os.path.dirname(SCRATCH)
        Y.yuz_render('gul', ornek=int(os.environ.get('AVCI_ORNEK', '40')))
        print('YUZ', Y.yuz_levha('gul', 'MS07', (90, 135, 400, 430), (1150, 135, 1480, 430)))
    if 'render' in bayrak:
        os.makedirs(SCRATCH, exist_ok=True)
        A.render_gorunumler(os.path.join(SCRATCH, 'r'), ornek=int(os.environ.get('AVCI_ORNEK', '24')))
        try:
            print('LEVHA', Y.levha('gul', 'MS07'))
        except Exception as e:  # noqa: BLE001
            print('levha hata', e)


if __name__ == '__main__':
    main()
