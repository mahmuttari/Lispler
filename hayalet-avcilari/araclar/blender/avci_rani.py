"""Hayalet Avcıları AVC1: Rani (kız, iki topuzlu, turkuaz ceketli), gerçek 3B Blender modeli (www/model/avci-rani.glb).

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/avci_rani.py -- [glb] [render]
  glb: www/model/avci-rani.glb yazar. render: dört görünüş Cycles ile scratch klasörüne (AVCI_SCRATCH ya da .../scratchpad/avci3d/rani/),
  ardından karşılaştırma levhası (karsilastirma.png).
Hedef görünüm: gorsel/hamblender/MS08.png model paftası, onaylı tasarım ref-rani.png, kostümler gorsel/ham3d/D04.png alt satır.
Eklem/ölçü/malzeme sözleşmesi avci_ortak.py başlığındadır. Konumlar OYUN koordinatıdır. Eller boş; silah YOK ('silah_tutamak' boş düğümü elSag altında).

SÖZLEŞME NOTLARI: ek malzeme yok. 'ust_acik' = ceketin açık şerit rengi, 'bot_metal' = ayakkabı beyaz tabanı, burun kapağı ve bağcık bantları,
  'bot' = ayakkabı gövdesi, 'pant' = kargo pantolon. Kostüm 2 (Limon) ve 3 (Pırıltı: sarı ceket, mor saç, sarı ayakkabı) yalnız renk;
  ayrı 'kostum2_*' / 'kostum3_*' eklenti düğümü YOKTUR (D04'te kostümler yalnız renk).
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avci_ortak as A  # noqa: E402
import avci_ms0609_yardim as Y  # noqa: E402

SCRATCH = os.environ.get('AVCI_SCRATCH', os.path.join(Y.SCR, 'rani'))

_T = {'ten': '#f3c9a0', 'sac': '#2a2830', 'ust': '#18b8a8', 'ust_acik': '#86dcd4', 'pant': '#1d6a78', 'bot': '#1f7f90',
      'bot_metal': '#f1eef3', 'kemer': '#4a2c1a', 'toka': '#e8b030', 'kas': '#1a1a1a', 'altin': '#e8b030', 'goz_iris': '#3a2316'}
KOSTUM = {
    1: dict(_T),
    2: dict(_T, ust='#8fcf1a', ust_acik='#c8ee72', bot='#1f7f90'),
    3: dict(_T, ust='#f2c40f', ust_acik='#f9e27a', sac='#7c3aed', bot='#f2c01a'),
}
PALET = dict(KOSTUM[1])

B = dict(Y.BAS, rx=11.7, ry=11.4, rz=11.1, cy=73.0, jaw=0.30)
GOVDE = [(36.0, 10.0, 6.8, 0.3), (43.0, 10.8, 7.1, 0.45), (50.0, 11.8, 7.5, 0.6), (55.5, 11.8, 7.2, 0.5),
         (58.8, 10.4, 6.5, 0.4), (60.2, 6.4, 5.3, 0.3), (61.2, 5.0, 4.7, 0.3)]
gz = lambda x, y, yon=1, kay=0.12: Y.govde_z(GOVDE, x, y, yon, kay)


def govde_kur():
    A.loft('ceket', [A.dikey(33.2, 11.5, 8.0, 0, 0.35, 2.6), A.dikey(35.0, 10.9, 7.5, 0, 0.35, 2.6)] +
           [A.dikey(y, rx, rz, 0, cz, 2.6) for y, rx, rz, cz in GOVDE], 'ust', 'govde', seg=22)
    A.loft('etek_serit', [A.dikey(32.9, 11.7, 8.2, 0, 0.35, 2.6), A.dikey(33.4, 11.8, 8.3, 0, 0.35, 2.6), A.dikey(34.7, 11.4, 7.9, 0, 0.35, 2.6)],
           'ust_acik', 'govde', seg=22, kontur=False)
    # ön kapanış: iki açık şerit (çift çizgi) ve omuz şeritleri
    for x in (-0.9, 0.9):
        A.tup('serit', [(x, 61.0, 5.6), (x, 58.4, gz(x, 58.4, 1, 0.3)), (x, 46, gz(x, 46, 1, 0.3)), (x, 40.5, gz(x, 40.5, 1, 0.3)), (x, 33.9, 8.0)],
              lambda t: 0.5, 'ust_acik', 'govde', yan=(1, 0, 0), yassi=0.5, n=8, kenar=5, kontur=False)
    for yon in (-1, 1):
        A.tup('omuz_serit', [(yon * 6.0, 59.6, 3.5), (yon * 10.0, 58.0, 1.6), (yon * 12.2, 55.0, 0.8)], lambda t: 0.55, 'ust_acik', 'govde', yan=(0, 1, 0),
              n=6, kenar=5, kontur=False)
    A.loft('yaka', [A.dikey(58.4, 6.2, 5.8, 0, 0.7, 2.2), A.dikey(60.4, 6.5, 6.0, 0, 0.7, 2.2), A.dikey(62.2, 6.0, 5.5, 0, 0.8, 2.2)],
           'ust', 'govde', seg=18, kontur=False)
    A.loft('yaka_serit', [A.dikey(61.6, 6.05, 5.55, 0, 0.8, 2.2), A.dikey(62.1, 6.3, 5.8, 0, 0.8, 2.2), A.dikey(62.9, 6.2, 5.7, 0, 0.8, 2.2),
                          A.dikey(63.4, 5.6, 5.1, 0, 0.8, 2.2)], 'ust_acik', 'govde', seg=18, kontur=False)
    # kemer
    A.loft('kemer', [A.dikey(35.7, 10.9, 7.6, 0, 0.5, 3), A.dikey(36.3, 11.7, 8.2, 0, 0.5, 3), A.dikey(39.2, 11.7, 8.2, 0, 0.5, 3),
                     A.dikey(39.8, 10.8, 7.6, 0, 0.5, 3)], 'kemer', 'govde', seg=18, kontur=False)
    A.kutu('toka_dis', (0, 37.9, 8.9), (6.8, 5.0, 1.5), 'toka', 'govde', yr=0.7, kontur=False)
    A.kutu('toka_ic', (0, 37.9, 9.5), (3.8, 2.4, 1.5), 'kemer', 'govde', yr=0.4, kontur=False)


def kalca_kur():
    A.loft('kalca_pant', [A.dikey(23.6, 11.0, 7.2, 0, 0.4, 3), A.dikey(26.5, 12.2, 7.9, 0, 0.4, 3), A.dikey(31, 11.9, 7.7, 0, 0.4, 3),
                          A.dikey(36.5, 11.5, 7.5, 0, 0.4, 3), A.dikey(38.8, 10.4, 6.9, 0, 0.4, 3)], 'pant', 'kalca', seg=20)


def bacak_kur(yon):
    X = yon * 7.0
    ad = lambda n: A.yan_ad(n, yon)
    Y.uyluk(yon, r0=5.9, r1=5.5)
    # kargo cebi (dış yan), kapak ve düğme
    A.kutu('cep', (X + yon * 5.7, 21.5, 0.8), (3.0, 8.8, 7.8), 'pant', ad('bacak'), yr=1.1, don=(0, 0, yon * 0.05), kontur=False)
    A.kutu('cep_kapak', (X + yon * 5.9, 25.2, 0.8), (3.4, 3.0, 8.2), 'pant', ad('bacak'), yr=0.9, kontur=False)
    A.kure('cep_dugme', (X + yon * 7.6, 24.5, 0.8), 0.55, 'toka', ad('bacak'), seg=8, halka_sayi=5, kontur=False)
    Y.baldir(yon, r0=5.5, r1=5.6, y1=10.2)
    # paçada üst üste toplanan iki büzgü
    A.kure('buzgu', (X, 13.0, 0.4), (6.3, 2.6, 6.4), 'pant', ad('diz'), seg=16, halka_sayi=7)
    A.kure('buzgu', (X, 9.6, 0.4), (6.0, 2.4, 6.1), 'pant', ad('diz'), seg=16, halka_sayi=7)
    # spor ayakkabı: bilek yakası, beyaz taban ve burun kapağı, iki bağcık bandı
    A.loft('konc', [A.dikey(3.8, 4.8, 5.0, X, 0.5, 2.6), A.dikey(5.0, 5.1, 5.3, X, 0.5, 2.6), A.dikey(8.0, 5.1, 5.3, X, 0.5, 2.6)],
           'bot', ad('diz'), seg=14, kapak=(False, True))
    Y.ayak(yon, 'bot', 'bot_metal', burun='bot_metal', X=7.0, tw=10.2, tz=19.8)
    for z in (1.8, 4.6):
        A.tup('bagcik', [(X - 5.2, 5.0, z), (X - 2.8, 8.0, z), (X + 2.8, 8.0, z), (X + 5.2, 5.0, z)], lambda t: 0.5, 'bot_metal', ad('bilek'), yan=(0, 0, 1),
              n=7, kenar=5, kontur=False)


def kol_kur(yon):
    x = yon * 15.0
    Y.kol(yon, ust='ust', ust_r=(4.7, 4.8), kisa=False, bilek_y=42.2, manset='ust_acik', manset_r=1.08, manset_y=42.0, on_r=(3.6, 3.1), manset_kalin=2.0)
    A.loft('manset2', [A.dikey(44.1, 4.8 * 0.98, 4.8 * 0.98, x, 0), A.dikey(44.5, 5.05, 5.05, x, 0), A.dikey(45.4, 5.05, 5.05, x, 0), A.dikey(45.8, 4.8 * 0.98, 4.8 * 0.98, x, 0)],
           'ust_acik', A.yan_ad('dirsek', yon), seg=16, kontur=False)
    Y.el(yon)


def bas_kur():
    Y.kafa(B)
    Y.kulak(B, 72.0)
    Y.yuz(B, kadin=True, gx=5.7, gy=71.8, gs=0.72, kas_y=76.6, kas_ic=2.6, kas_dis=9.0, kas_aci=1.0, kas_kalin=1.5, agiz_y=65.2, agiz_gen=3.0,
          kirpik=True, burun_y=69.1)

    def alt(a):
        s = min(a, 2 * math.pi - a)
        return 83.2 - 4.0 * Y.sstep(0.0, 0.6, s) - 8.2 * Y.sstep(0.55, 1.3, s) - 5.2 * Y.sstep(1.9, 2.9, s)

    def kalin(y, a):
        s = min(a, 2 * math.pi - a)
        k = 1.8 + 0.9 * Y.sstep(1.8, 2.8, s)
        return k
    Y.sac_kabuk('sac_kabuk', B, 'sac', 85.2, alt, kalin, na=48, ny=9, oluk=0.25, oluk_f=16)
    # iki topuz (iri küre) + tabanda saç halkası
    for yon in (-1, 1):
        A.kure('topuz', (yon * 13.3, 89.0, -0.6), (7.4, 7.0, 7.0), 'sac', 'bas', seg=16, halka_sayi=9)
        A.kure('topuz_dip', (yon * 11.0, 83.6, 0.2), (4.8, 3.6, 4.8), 'sac', 'bas', seg=10, halka_sayi=6, kontur=False)
        # yüzün iki yanında sarkan uzun tutam
        yol = [(yon * 10.0, 78.0), (yon * 11.4, 72.0), (yon * 11.5, 65.6)]
        A.tup('tutam', [(x, y, Y.yuz_z(B, x, y, 1.1) + (0.4 if y < 74 else 0)) for x, y in yol], lambda t: 1.95 * (1 - 0.45 * t) * (1 if t < 0.88 else 0.7),
              'sac', 'bas', yan=(1, 0, 0), yassi=0.7, genis=0.85, n=7, kenar=7)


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
    A.eklem_don('bas', -0.20)
    A.bos('silah_tutamak', (15, 34.2, 0.4), 'elSag')
    A.bitir(kontur_kalin=0.7, kontur_oran=0.3, oranlar={'bas': 0.2})


def main():
    bayrak = A.baslat()
    kur()
    print('ÜÇGEN (kostüm eklentileri hariç):', A.ucgen_say(('kostum',)), ' hepsi:', A.ucgen_say())
    if 'glb' in bayrak:
        A.disa_aktar('rani')
    if 'yuz' in bayrak:
        os.makedirs(SCRATCH, exist_ok=True)
        Y.SCR = os.path.dirname(SCRATCH)
        Y.yuz_render('rani', ornek=int(os.environ.get('AVCI_ORNEK', '40')))
        print('YUZ', Y.yuz_levha('rani', 'MS08', (60, 140, 400, 430), (1160, 140, 1490, 430)))
    if 'render' in bayrak:
        os.makedirs(SCRATCH, exist_ok=True)
        A.render_gorunumler(os.path.join(SCRATCH, 'r'), ornek=int(os.environ.get('AVCI_ORNEK', '24')))
        try:
            print('LEVHA', Y.levha('rani', 'MS08'))
        except Exception as e:  # noqa: BLE001
            print('levha hata', e)


if __name__ == '__main__':
    main()
