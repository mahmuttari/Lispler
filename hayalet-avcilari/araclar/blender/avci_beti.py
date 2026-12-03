"""Hayalet Avcıları AVC1: Beri (kız, çizgili bereli, dalgalı uzun saçlı, kalpli ceket), gerçek 3B Blender modeli (www/model/avci-beti.glb).

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/avci_beti.py -- [glb] [render] [yuz]
  glb: www/model/avci-beti.glb yazar. render: dört görünüş + karşılaştırma levhası. yuz: baş yakın çekimi + yuz.png levhası.
  Çıktılar scratch klasörüne (AVCI_SCRATCH ya da .../scratchpad/avci3d/beti/).
Hedef görünüm: gorsel/hamblender/MS09.png model paftası, onaylı tasarım ref-beti.png, kostümler gorsel/ham3d/D05.png üst satır.
Eklem/ölçü/malzeme sözleşmesi avci_ortak.py başlığındadır. Konumlar OYUN koordinatıdır. Eller boş; silah YOK ('silah_tutamak' boş düğümü elSag altında).

SÖZLEŞME NOTLARI (ortak sete EK malzemeler): bere (berenin renkli dilimleri, oyun kodunda cos.hair rengi), bere_beyaz (beyaz dilimler, lolipop sarmalı),
  taban yok (taban 'bot_metal' beyaz). 'sac' = KAHVERENGİ SAÇ (kostümler arası değişmez; oyun kodunda hair rengi berenin rengidir, bu yüzden oyun
  'sac' yerine 'bere'yi cos.hair ile boyamalıdır). 'goz_beyaz' kalp işaretlerinde de kullanılır. 'ust_acik' ceket etek şeridi, 'altin' yaka kenarı.
  Kostüm 2 (Çikolata: kahverengi ceket, turuncu bere) ve kostüm 3 (Gökkuşağı: camgöbeği ceket, pembe bere) renk farkı + GİZLİ eklenti:
  kostum3_gokkusagi (berenin sol-ön yüzünde dört renkli yay; malzemeler gok_k, gok_t, gok_s, gok_m). Kostüm 1/2'de gizli=1 ile gizlenir.
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avci_ortak as A  # noqa: E402
import avci_ms0609_yardim as Y  # noqa: E402

SCRATCH = os.environ.get('AVCI_SCRATCH', os.path.join(Y.SCR, 'beti'))

_T = {'ten': '#f3c9a0', 'sac': '#5a3320', 'ust': '#d9335a', 'ust_acik': '#f59a62', 'pant': '#7a2bc0', 'bot': '#6d28c9',
      'bot_metal': '#f1eef3', 'kemer': '#fb923c', 'toka': '#e8b030', 'kas': '#3a2010', 'altin': '#e8b030', 'bere': '#7a2bd0',
      'bere_beyaz': '#f6f0fa', 'goz_iris': '#3a2316'}
KOSTUM = {
    1: dict(_T),
    2: dict(_T, ust='#7a4224', ust_acik='#e59a3a', bere='#f08a12'),
    3: dict(_T, ust='#22b8dc', ust_acik='#8fe0f2', bere='#f472b6'),
}
PALET = dict(KOSTUM[1])

B = dict(Y.BAS, rx=11.7, ry=11.4, rz=11.1, cy=73.0, jaw=0.30)
GOVDE = [(36.0, 10.0, 6.8, 0.3), (43.0, 10.8, 7.1, 0.45), (50.0, 11.8, 7.5, 0.6), (55.5, 11.8, 7.2, 0.5), (58.8, 10.4, 6.5, 0.4),
         (60.2, 6.4, 5.3, 0.3), (61.2, 5.0, 4.7, 0.3)]
gz = lambda x, y, yon=1, kay=0.12: Y.govde_z(GOVDE, x, y, yon, kay)


def govde_kur():
    A.loft('ceket', [A.dikey(33.4, 11.6, 8.2, 0, 0.35, 2.6), A.dikey(35.2, 10.9, 7.6, 0, 0.35, 2.6)] +
           [A.dikey(y, rx, rz, 0, cz, 2.6) for y, rx, rz, cz in GOVDE], 'ust', 'govde', seg=22)
    A.loft('etek_serit', [A.dikey(33.0, 11.7, 8.3, 0, 0.35, 2.6), A.dikey(33.5, 11.85, 8.4, 0, 0.35, 2.6), A.dikey(34.4, 11.5, 8.1, 0, 0.35, 2.6)],
           'ust_acik', 'govde', seg=22, kontur=False)
    A.tup('fermuar', [(0, 59.0, gz(0, 59.0, 1, 0.3)), (0, 47, gz(0, 47, 1, 0.3)), (0, 40, gz(0, 40, 1, 0.3)), (0, 33.6, 8.2)], lambda t: 0.5, 'ust_acik', 'govde',
          yan=(1, 0, 0), yassi=0.5, n=6, kenar=5, kontur=False)
    for yon in (-1, 1):                               # cep ağızları
        A.tup('cep', [(yon * 6.4, 41.4, gz(yon * 6.4, 41.4, 1, 0.2)), (yon * 7.6, 37.4, gz(yon * 7.6, 37.4, 1, 0.2))], lambda t: 0.45, 'ust_acik', 'govde', yan=(1, 0, 0), n=4,
              kenar=5, kontur=False)
    # yaka: ayakta, altın kenarlı
    A.loft('yaka', [A.dikey(58.4, 6.2, 5.8, 0, 0.7, 2.2), A.dikey(60.4, 6.5, 6.0, 0, 0.7, 2.2), A.dikey(62.0, 6.0, 5.5, 0, 0.8, 2.2)],
           'ust', 'govde', seg=18, kontur=False)
    A.loft('yaka_altin', [A.dikey(61.7, 6.05, 5.55, 0, 0.8, 2.2), A.dikey(62.2, 6.3, 5.8, 0, 0.8, 2.2), A.dikey(63.0, 6.2, 5.7, 0, 0.8, 2.2),
                          A.dikey(63.5, 5.6, 5.1, 0, 0.8, 2.2)], 'altin', 'govde', seg=18, kontur=False)
    # üç beyaz kalp
    for (x, y, rot) in ((-4.7, 53.6, 0.12), (4.7, 53.6, -0.12), (0.0, 47.6, 0.0)):
        for p in Y.kalp('kalp', (x, y, gz(x, y, 1, 0.5)), 1.55, 'goz_beyaz', 'govde'):
            pass


def kalca_kur():
    A.loft('kalca_pant', [A.dikey(23.6, 10.8, 7.0, 0, 0.4, 3), A.dikey(28, 11.8, 7.6, 0, 0.4, 3), A.dikey(34, 11.5, 7.4, 0, 0.4, 3),
                          A.dikey(37.0, 11.0, 7.1, 0, 0.4, 3), A.dikey(38.8, 10.2, 6.8, 0, 0.4, 3)], 'pant', 'kalca', seg=20)


def bacak_kur(yon):
    X = yon * 7.0
    ad = lambda n: A.yan_ad(n, yon)
    Y.uyluk(yon, r0=5.6, r1=5.2)
    Y.baldir(yon, r0=5.2, r1=5.3, y1=10.4)
    A.kure('buzgu', (X, 12.4, 0.4), (6.5, 2.7, 6.6), 'pant', ad('diz'), seg=16, halka_sayi=7)
    A.kure('buzgu', (X, 9.0, 0.4), (6.1, 2.4, 6.2), 'pant', ad('diz'), seg=16, halka_sayi=7)
    A.loft('konc', [A.dikey(3.8, 4.8, 5.0, X, 0.5, 2.6), A.dikey(5.0, 5.1, 5.3, X, 0.5, 2.6), A.dikey(7.6, 5.1, 5.3, X, 0.5, 2.6)],
           'bot', ad('diz'), seg=14, kapak=(False, True))
    Y.ayak(yon, 'bot', 'bot_metal', X=7.0, tw=10.2, tz=19.8)
    for z in (1.8, 4.6):
        A.tup('bant', [(X - 5.2, 5.0, z), (X - 2.8, 8.0, z), (X + 2.8, 8.0, z), (X + 5.2, 5.0, z)], lambda t: 0.55, 'bot_metal', ad('bilek'), yan=(0, 0, 1),
              n=7, kenar=5, kontur=False)


def kol_kur(yon):
    Y.kol(yon, ust='ust', ust_r=(4.9, 5.0), kisa=False, bilek_y=40.6, manset='ust', manset_r=1.14, manset_y=40.4, on_r=(3.8, 3.2), manset_kalin=2.6)
    Y.el(yon)


# ---------------------------------------------------------------- bere
def _tilt(p):
    """Bere eğimi: baş merkezi (0, 84, 2.2) çevresinde sola düşük (+Z dönüşü), öne hafif düşük."""
    c = Vector((0, 84.0, 2.2))
    R = Matrix.Rotation(0.17, 3, 'Z') @ Matrix.Rotation(-0.08, 3, 'X')
    return R @ (Vector(p) - c) + c


PROFIL = [(12.5, 11.7, 83.5), (15.4, 14.4, 85.0), (17.5, 16.4, 87.2), (17.4, 16.3, 89.4), (15.2, 14.3, 91.3), (11.2, 10.6, 92.7), (5.8, 5.4, 93.6), (0.0, 0.0, 93.95)]


def bere_kur():
    NA, SEG = 40, 4
    cz0 = 2.2
    mesh_parite = []
    prof = [tuple(v) for v in A._catmull([Vector(p) for p in PROFIL], 22)]
    for par in (0, 1):
        bm = bmesh.new()
        halkalar = []
        for rx, rz, y in prof:
            sira = []
            for i in range(NA):
                a = 2 * math.pi * i / NA
                rn = rx / 17.5
                a2 = a + 0.55 * (1 - rn)
                sira.append(bm.verts.new(A.G(_tilt((math.sin(a2) * rx, y, cz0 + math.cos(a2) * rz)))))
            halkalar.append(sira)
        for j in range(len(prof) - 1):
            for i in range(NA):
                if (i // SEG) % 2 != par:
                    continue
                k = (i + 1) % NA
                if j == len(prof) - 2:
                    bm.faces.new((halkalar[j][i], halkalar[j][k], halkalar[j + 1][0]))
                else:
                    bm.faces.new((halkalar[j][i], halkalar[j][k], halkalar[j + 1][k], halkalar[j + 1][i]))
        if par == 0:                                                       # alt kapak (açıkta kalmasın)
            m = bm.verts.new(A.G(_tilt((0, 83.5, cz0))))
            for i in range(NA):
                bm.faces.new((halkalar[0][(i + 1) % NA], halkalar[0][i], m))
        mesh_parite.append(A._nesne('bere_dilim', bm, 'bere' if par == 0 else 'bere_beyaz', 'bas', aci=60, kontur=(par == 0)))
    A.kure('bere_dugme', _tilt((0, 94.6, cz0)), (1.9, 1.7, 1.9), 'bere', 'bas', seg=10, halka_sayi=7, kontur=False)
    # lolipop tokası (yüzün solunda, berenin altında)
    x, y = -9.8, 78.6
    c = Vector((x, y, Y.yuz_z(B, x, y, 1.9)))
    don = (0, -0.62, 0)
    Rm = A._don(don)
    A.kure('lolipop', c, (3.5, 3.5, 1.1), 'bere', 'bas', don=don, seg=14, halka_sayi=7, kontur=False)
    pts = []
    for i in range(18):
        th = 2.6 * math.pi * i / 17
        r = 0.45 + 2.55 * i / 17
        pts.append(c + Rm @ Vector((r * math.cos(th), r * math.sin(th), 1.05)))
    A.tup('lolipop_sarmal', pts, lambda t: 0.5, 'bere_beyaz', 'bas', yan=(0, 0, 1), n=18, kenar=5, kontur=False)


def sac_kur():
    def alt(a):
        s = min(a, 2 * math.pi - a)
        return 80.6 - 27.6 * Y.sstep(0.55, 1.5, s) - 1.6 * Y.sstep(1.8, 2.8, s) + 2.2 * math.sin(a * 7) * Y.sstep(1.2, 1.8, s)

    def flare(y):
        return Y.sstep(0, 1, (72.0 - y) / 18.0)

    def kalin(y, a):
        s = min(a, 2 * math.pi - a)
        return 2.0 + 5.2 * flare(y) + 0.7 * Y.sstep(1.5, 2.7, s) + 0.9 * math.sin(y * 0.6 + a * 3.0) * flare(y) * Y.sstep(1.0, 1.6, s)
    Y.sac_kabuk('sac_kabuk', B, 'sac', 84.8, alt, kalin, na=64, ny=14, cz_fn=lambda y: -2.0 * flare(y), oluk=0.3, oluk_f=20, incel=0.8)
    # dalgalı uzun perçemler (kökten uca incelen); yüzü çerçeveleyen ön tutamlar
    czf = lambda y: -2.0 * flare(y)
    for yon in (-1, 1):
        Y.perceme_yuzey(B, yon * 0.62, 82.2, 6.0, k=2.0, flare=1.5, curl=yon * 0.5, r0=1.9, genis=1.5, cekis=0.4)
        Y.perceme_yuzey(B, yon * 0.38, 82.6, 4.8, k=2.0, flare=1.0, curl=yon * 0.35, r0=1.7, genis=1.4)


def kostum_kur():
    mats = (('gok_k', '#ef4444'), ('gok_t', '#fb923c'), ('gok_s', '#facc15'), ('gok_m', '#38bdf8'))
    parca = []
    for (ad, hx), r in zip(mats, (4.6, 3.8, 3.0, 2.2)):
        A.malzeme(ad, hx)
        nok = []
        for i in range(9):
            th = math.radians(10 + 160 * i / 8)
            nok.append(_tilt((-8.4 + r * math.cos(th), 87.8 + r * math.sin(th) * 0.95, 17.0 - 0.2 * r)))
        parca.append(A.tup('gok', nok, lambda t: 0.55, ad, 'bas', yan=(0, 0, 1), n=9, kenar=6, ozel=True))
    A.ozel_birlestir(parca, 'kostum3_gokkusagi', (-8.4, 88.5, 17.0), gizli=1, kostum=3)


def bas_kur():
    Y.kafa(B)
    Y.kulak(B, 72.0)
    Y.yuz(B, kadin=True, gx=5.7, gy=71.8, gs=0.72, kas_y=76.6, kas_ic=2.6, kas_dis=9.0, kas_aci=1.1, kas_kalin=1.5, agiz_y=65.2, agiz_gen=3.0,
          kirpik=True, burun_y=69.1)
    sac_kur()
    bere_kur()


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
    kostum_kur()
    A.eklem_don('bas', -0.20)
    A.bos('silah_tutamak', (15, 34.2, 0.4), 'elSag')
    A.bitir(kontur_kalin=0.7, kontur_oran=0.3, oranlar={'bas': 0.2})


def main():
    bayrak = A.baslat()
    kur()
    print('ÜÇGEN (kostüm eklentileri hariç):', A.ucgen_say(('kostum',)), ' hepsi:', A.ucgen_say())
    if 'glb' in bayrak:
        A.disa_aktar('beti')
    if 'yuz' in bayrak:
        os.makedirs(SCRATCH, exist_ok=True)
        Y.SCR = os.path.dirname(SCRATCH)
        Y.yuz_render('beti', ornek=int(os.environ.get('AVCI_ORNEK', '40')))
        print('YUZ', Y.yuz_levha('beti', 'MS09', (80, 100, 400, 440), (1150, 100, 1490, 440)))
    if 'render' in bayrak:
        os.makedirs(SCRATCH, exist_ok=True)
        A.render_gorunumler(os.path.join(SCRATCH, 'r'), ornek=int(os.environ.get('AVCI_ORNEK', '24')))
        try:
            print('LEVHA', Y.levha('beti', 'MS09'))
        except Exception as e:  # noqa: BLE001
            print('levha hata', e)


if __name__ == '__main__':
    main()
