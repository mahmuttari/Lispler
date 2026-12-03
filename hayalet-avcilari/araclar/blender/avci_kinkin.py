"""Hayalet Avcıları AVC1: Kinkin, gerçek 3B Blender modeli (www/model/avci-kinkin.glb).

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/avci_kinkin.py -- [glb] [render]
  glb: www/model/avci-kinkin.glb yazar. render: dört görünüş (ön, yan, arka, 3/4) Cycles ile scratch klasörüne.
Hedef görünüm: gorsel/hamblender/MS01.png model paftası, onaylı tasarım ref-kinkin.png, kostümler gorsel/ham3d/D01.png 1. satır.
Eklem sözleşmesi, ölçüler ve malzeme adları avci_ortak.py başlığında. Konumlar OYUN koordinatıdır (x yan, y yukarı, +z ön).
Dinlenme duruşu: kollar aşağıda, eklemlerin hepsi 0 dönüşte. Sag = +X (oyun kodundaki kolKur(1)).
Kostüm 2 (prens) ve 3 (altın) eklentileri 'kostum2_*' / 'kostum3_*' adlı düğümlerdir ve gizli=1 işaretlidir; oyun .visible=false yapar,
renk değişimini malzeme adıyla (ust, sac, pant, bot…, 'altin') kendisi yapar.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avci_ortak as A  # noqa: E402

SCRATCH = os.environ.get('AVCI_SCRATCH', '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/kinkin3d')

# Kostüm renkleri (D01.png 1. satırdan örneklenen; kostüm 1 modelin kendi paleti). Oyun malzeme adıyla değiştirir.
KOSTUM = {
    1: {'ten': '#f3c9a0', 'sac': '#7d4527', 'ust': '#2447c9', 'ust_acik': '#6fa8ea', 'pant': '#33437a', 'bot': '#4c4652',
        'bot_metal': '#8d96a6', 'kemer': '#5b3a21', 'toka': '#c4ccd8', 'kas': '#4a2716'},
    2: {'ten': '#f3c9a0', 'sac': '#f0a30e', 'ust': '#c72859', 'ust_acik': '#f0a818', 'pant': '#b52250', 'bot': '#513428',
        'bot_metal': '#e59c0a', 'kemer': '#6a3a22', 'toka': '#f0b020', 'kas': '#7a3e12', 'altin': '#e8a010'},
    3: {'ten': '#f3c9a0', 'sac': '#f8deb5', 'ust': '#a9650c', 'ust_acik': '#e5a52a', 'pant': '#84500e', 'bot': '#b26b0a',
        'bot_metal': '#e29d22', 'kemer': '#c47b08', 'toka': '#f0c040', 'kas': '#6c3908', 'altin': '#e5a52a'},
}

PALET = dict(KOSTUM[1])

R_BAS = {'rx': 13.0, 'ry': 13.4, 'rz': 12.6, 'cy': 73.6, 'cz': 2.8}   # kafatası elipsoidi
SAC_UCGEN = 1400                                                         # saç kütlesi üçgen hedefi
HC = Vector((0, 76.3, 0.2))                                              # saç merkezi
HR = (15.3, 14.7, 15.1)                                                  # saç kütlesi yarıçapları

# gövde kesitleri: (y, rx, rz, cz, p)
GOVDE = [(31.0, 10.8, 7.2, 0.3), (36.0, 11.4, 7.6, 0.4), (43.0, 12.4, 8.2, 0.6), (50.0, 13.0, 8.4, 0.7),
         (55.5, 12.6, 7.8, 0.5), (58.8, 10.6, 6.8, 0.4), (60.2, 6.8, 5.6, 0.3), (61.2, 5.4, 5.0, 0.3)]


def _ip(liste, y):
    """(y, a, b, c…) satırları arasında doğrusal ara değer."""
    if y <= liste[0][0]:
        return liste[0][1:]
    for i in range(len(liste) - 1):
        a, b = liste[i], liste[i + 1]
        if y <= b[0]:
            t = (y - a[0]) / (b[0] - a[0])
            return tuple(a[j] + (b[j] - a[j]) * t for j in range(1, len(a)))
    return liste[-1][1:]


def govde_z(x, y, yon=1, kay=0.12):
    rx, rz, cz = _ip(GOVDE, y)
    q = min(abs(x) / rx, 0.999)
    return cz + yon * rz * (1 - q ** 2.6) ** (1 / 2.6) + yon * kay


def bas_halka(y):
    """Kafatasının y düzeyindeki (rx, rz, cz): yüz noktalarını yüzeye oturtmak için."""
    v = max(-0.999, min(0.999, (y - R_BAS['cy']) / R_BAS['ry']))
    s = math.sqrt(1 - v * v)
    d = max(0.0, min(1.0, (-v - 0.12) / 0.88))
    jaw = 1 - 0.24 * d * d * (3 - 2 * d)
    return R_BAS['rx'] * s * jaw, R_BAS['rz'] * s, R_BAS['cz'] + 0.9 * max(0.0, -v)


def yuz_z(x, y, kay=0.0):
    rx, rz, cz = bas_halka(y)
    q = min(abs(x) / rx, 0.97)
    return cz + rz * math.sqrt(1 - q * q) + kay


def uc_yuvarla(r0, bas_r=0.2):
    """Uçları yuvarlak kalan yarıçap işlevi (kaş, parmak, ağız)."""
    def f(t):
        e = min(1.0, math.sqrt(max(0.0, t) / 0.12 + 1e-6), math.sqrt(max(0.0, 1 - t) / 0.12 + 1e-6))
        return r0 * (1 - 0.22 * t) * max(e, 0.15)
    return f


def sivri(r0, ust=0.15):
    """Saç tutamı: tabanda kalın, ucu yuvarlak ve küt (iri kıvrım kütlesi)."""
    return lambda t: r0 * (1 - 0.35 * t) * math.sqrt(max(0.0, 1 - t ** 4)) * (1 + 0.15 * math.sin(math.pi * t)) + ust


# ---------------------------------------------------------------- gövde, kalça, kemer
def govde_kur():
    A.loft('govde_ust', [A.dikey(y, rx, rz, 0, cz, 2.6) for y, rx, rz, cz in GOVDE], 'ust', 'govde', seg=20)
    # yaka: yüksek, dik
    A.loft('yaka', [A.dikey(58.0, 6.9, 6.4, 0, 0.7, 2.2), A.dikey(59.8, 7.3, 6.7, 0, 0.7, 2.2),
                    A.dikey(62.5, 6.9, 6.3, 0, 0.8, 2.2), A.dikey(63.7, 6.1, 5.6, 0, 0.9, 2.2)],
           'ust', 'govde', seg=18, kontur=False)
    # kemer
    A.loft('kemer', [A.dikey(30.9, 12.0, 8.2, 0, 0.5, 3), A.dikey(31.5, 13.3, 9.0, 0, 0.5, 3), A.dikey(35.0, 13.3, 9.0, 0, 0.5, 3),
                     A.dikey(35.7, 12.2, 8.4, 0, 0.5, 3)], 'kemer', 'govde', seg=18, kontur=False)
    A.kutu('toka_dis', (0, 33.3, 9.9), (7.4, 5.6, 1.5), 'toka', 'govde', yr=0.7, kontur=False)
    A.kutu('toka_ic', (0, 33.3, 10.5), (4.4, 3.0, 1.5), 'kemer', 'govde', yr=0.4, kontur=False)
    A.kutu('toka_dil', (0, 33.3, 11.0), (0.9, 3.4, 0.7), 'toka', 'govde', yr=0.3, kontur=False)
    # keseler (iki yanda, kapaklı)
    for yon in (-1, 1):
        x = yon * 10.0
        A.kutu('kese', (x, 28.7, 8.3), (6.6, 6.8, 4.2), 'kemer', 'govde', yr=1.3, don=(0, yon * 0.08, 0))
        A.kutu('kese_kapak', (x, 30.9, 8.7), (7.0, 3.4, 4.5), 'kemer', 'govde', yr=1.0, don=(-0.1, yon * 0.08, 0), kontur=False)
        A.kure('kese_dugme', (x + yon * 0.1, 29.9, 11.0), 0.6, 'toka', 'govde', seg=8, halka_sayi=5, kontur=False)
    # fermuar ve çekme ucu, dikiş çizgileri (açık mavi), ön ve arka
    A.tup('fermuar', [(0, 58.4, govde_z(0, 58.4)), (0, 50, govde_z(0, 50)), (0, 42, govde_z(0, 42)), (0, 36, govde_z(0, 36))],
          lambda t: 0.5, 'toka', 'govde', yan=(1, 0, 0), yassi=0.55, genis=1.0, n=4, kenar=5, kontur=False)
    A.kutu('fermuar_uc', (0, 56.2, govde_z(0, 56.2) + 0.5), (1.3, 2.2, 0.8), 'toka', 'govde', yr=0.3, kontur=False)
    A.tup('fermuar_yaka', [(0, 62.6, 5.9), (0, 60.5, 6.2), (0, 58.4, govde_z(0, 58.4))], lambda t: 0.5, 'toka', 'govde',
          yan=(1, 0, 0), yassi=0.55, n=4, kenar=6, kontur=False)
    for yon in (-1, 1):
        yol = [(8.6, 56.8), (5.6, 53.8), (4.9, 46), (5.8, 39.6), (7.2, 36.6)]
        A.tup('dikis_on', [(yon * x, y, govde_z(yon * x, y, 1, 0.1)) for x, y in yol], lambda t: 0.55, 'ust_acik', 'govde',
              yan=(1, 0, 0), yassi=0.5, genis=1.2, n=7, kenar=5, kontur=False)
        A.tup('dikis_arka', [(yon * x, y, govde_z(yon * x, y, -1, 0.1)) for x, y in yol], lambda t: 0.55, 'ust_acik', 'govde',
              yan=(1, 0, 0), yassi=0.5, genis=1.2, n=7, kenar=5, kontur=False)
        # omuzluk: açık mavi yuvarlak kubbe, dışa eğik
        A.kure('omuzluk', (yon * 13.9, 59.0, 0.1), (5.9, 3.0, 6.7), 'ust_acik', 'govde', don=(0, 0, -yon * 0.42), seg=12, halka_sayi=7)
        A.kure('omuzluk_sirt', (yon * 14.2, 60.4, 0.1), (3.9, 1.3, 4.6), 'ust_acik', 'govde', don=(0, 0, -yon * 0.42),
               seg=8, halka_sayi=5, kontur=False)
    # sırt: ince kıvrım gölgesi gibi omurga dikişi
    A.tup('omurga', [(0, 57, govde_z(0, 57, -1, 0.1)), (0, 46, govde_z(0, 46, -1, 0.1)), (0, 37, govde_z(0, 37, -1, 0.1))],
          lambda t: 0.45, 'ust_acik', 'govde', yan=(1, 0, 0), yassi=0.5, n=5, kenar=6, kontur=False)


def kalca_kur():
    A.loft('kalca_pant', [A.dikey(23.6, 11.8, 7.4, 0, 0.4, 3), A.dikey(26.5, 13.0, 8.2, 0, 0.4, 3), A.dikey(31, 12.9, 8.1, 0, 0.4, 3),
                          A.dikey(33.8, 11.8, 7.5, 0, 0.4, 3)], 'pant', 'kalca', seg=20)


# ---------------------------------------------------------------- bacaklar
def bacak_kur(yon):
    X = yon * 7.0
    sg = yon
    ad = lambda n: A.yan_ad(n, yon)
    # uyluk: bol kargo pantolon; alt ucu diz eklemi üstünde yuvarlak
    A.kapsul('uyluk', (X, 30.6, 0.3), (X, 15.5, 0.3), 6.1, 5.5, 'pant', ad('bacak'), genis=1.04, ince=1.0, seg=14, halka_sayi=5)
    # kargo cebi (dış yan) + kapak + düğme
    A.kutu('cep', (X + yon * 6.0, 20.6, 0.8), (3.2, 9.8, 8.8), 'pant', ad('bacak'), yr=1.2, don=(0, 0, yon * 0.06), kontur=False)
    A.kutu('cep_kapak', (X + yon * 6.2, 25.0, 0.8), (3.6, 3.2, 9.2), 'pant', ad('bacak'), yr=1.0, kontur=False)
    A.kure('cep_dugme', (X + yon * 8.0, 24.2, 0.8), 0.6, 'toka', ad('bacak'), seg=8, halka_sayi=5, kontur=False)
    # diz altı: pantolon paçası botun üstünde toplanır
    A.kapsul('baldir', (X, 15.5, 0.3), (X, 9.6, 0.4), 5.5, 5.8, 'pant', ad('diz'), genis=1.03, seg=14, halka_sayi=5)
    A.kure('pac', (X, 10.4, 0.5), (6.3, 2.1, 6.4), 'pant', ad('diz'), seg=16, halka_sayi=7)
    # bot konç: koyu gri; metal kayış ve toka
    A.loft('konc', [A.dikey(3.8, 5.2, 5.4, X, 0.5, 2.6), A.dikey(5.0, 5.4, 5.6, X, 0.5, 2.6), A.dikey(9.0, 5.4, 5.6, X, 0.5, 2.6),
                    A.dikey(12.0, 5.7, 5.9, X, 0.5, 2.6)], 'bot', ad('diz'), seg=14, kapak=(False, True))
    A.loft('kayis', [A.dikey(7.2, 5.55, 5.75, X, 0.5, 2.6), A.dikey(8.0, 5.9, 6.1, X, 0.5, 2.6), A.dikey(9.1, 5.9, 6.1, X, 0.5, 2.6),
                     A.dikey(9.8, 5.55, 5.75, X, 0.5, 2.6)], 'bot_metal', ad('diz'), seg=14, kontur=False)
    A.kutu('toka_bot', (X, 8.6, 6.6), (3.4, 3.4, 1.2), 'bot_metal', ad('diz'), yr=0.5, kontur=False)
    A.kutu('toka_bot_ic', (X, 8.6, 7.1), (1.8, 1.8, 1.0), 'bot', ad('diz'), yr=0.3, kontur=False)
    # ayak (bilek eklemi): burun kapağı yuvarlak, kalın taban
    z_h = [(-6.2, 4.2, 4.8, 3.9), (-3.5, 4.4, 5.9, 4.3), (1.0, 4.3, 6.2, 4.1), (6.0, 3.7, 6.2, 3.6), (10.0, 3.1, 5.4, 3.0),
           (12.4, 2.6, 3.8, 2.4), (13.4, 2.4, 2.0, 1.5)]
    A.loft('ayak', [A.ileri(z, rx, ry, X, cy, 2.8) for z, cy, rx, ry in z_h], 'bot', ad('bilek'), seg=14)
    A.kutu('taban', (X, 1.2, 3.6), (12.6, 2.6, 20.6), 'bot', ad('bilek'), yr=1.1, kontur=False)
    A.kutu('burun_isik', (X, 6.3, 9.0), (5.4, 1.2, 3.8), 'bot_metal', ad('bilek'), yr=0.5, kontur=False)


# ---------------------------------------------------------------- kollar
def parmak_ayarlari(yon):
    """(z, boy, yarıçap, kıvrım): dört parmak, arka -> ön."""
    return [(-1.9, 4.4, 0.95, 0.9), (-0.65, 5.2, 1.0, 1.0), (0.65, 5.4, 1.0, 1.0), (1.9, 4.8, 0.95, 0.9)]


def kol_kur(yon):
    X = yon * 15.0
    ad = lambda n: A.yan_ad(n, yon)
    # üst kol: mavi kısa kol; ucu dirsek üstünde yuvarlak (dönüşte boşluk açmaz)
    A.kapsul('kol_ust', (X, 54.6, 0), (X, 45.4, 0), 5.1, 4.9, 'ust', ad('kol'), genis=1.0, seg=14, halka_sayi=5)
    # kıvrık kol ağzı (açık mavi, şişkin)
    A.loft('manset', [A.dikey(43.5, 4.1, 4.1, X, 0), A.dikey(44.0, 5.4, 5.4, X, 0), A.dikey(45.4, 5.8, 5.8, X, 0),
                      A.dikey(46.9, 5.6, 5.6, X, 0), A.dikey(47.5, 4.9, 4.9, X, 0)], 'ust_acik', ad('kol'), seg=16)
    # ön kol (ten)
    A.kapsul('on_kol', (X, 45.0, 0), (X, 37.2, 0.1), 3.95, 3.15, 'ten', ad('dirsek'), seg=12, halka_sayi=5)
    # el: avuç + dört parmak + başparmak, hafif kıvrık (avuç gövdeye bakar)
    A.kutu('avuc', (X, 33.4, 0.4), (3.5, 5.2, 5.8), 'ten', ad('el'), yr=1.3)
    for z, boy, r, kiv in parmak_ayarlari(yon):
        zc = 0.4 + z
        nok = [(X, 31.4, zc), (X - yon * 0.2 * kiv, 31.4 - boy * 0.45, zc + 0.12), (X - yon * 0.9 * kiv, 31.4 - boy * 0.86, zc + 0.42),
               (X - yon * 1.7 * kiv, 31.4 - boy * 1.0 + 0.4, zc + 0.8)]
        A.tup('parmak', nok, uc_yuvarla(r), 'ten', ad('el'), yan=(0, 0, 1), n=4, kenar=5, kontur=False)
    A.tup('bas_parmak', [(X - yon * 0.2, 35.0, 3.1), (X - yon * 0.9, 33.4, 4.6), (X - yon * 1.2, 31.4, 5.5)], uc_yuvarla(1.25), 'ten',
          ad('el'), yan=(1, 0, 0), n=4, kenar=5, kontur=False)
    A.kure('bas_parmak_tab', (X - yon * 0.1, 35.3, 2.6), (1.7, 1.7, 1.9), 'ten', ad('el'), seg=8, halka_sayi=5, kontur=False)


# ---------------------------------------------------------------- baş, yüz
def bas_kur():
    N = 13
    halkalar = []
    for i in range(N + 1):
        v = -math.cos(math.pi * i / N)
        y = R_BAS['cy'] + R_BAS['ry'] * v
        rx, rz, cz = bas_halka(y)
        halkalar.append(A.dikey(y, rx, rz, 0, cz, 2.0))
    A.loft('kafa', halkalar, 'ten', 'bas', seg=24, kapak=(False, False))
    # boyun
    A.loft('boyun', [A.dikey(57.2, 4.3, 4.2, 0, 1.6), A.dikey(61, 4.2, 4.1, 0, 1.7), A.dikey(66, 4.4, 4.3, 0, 2.0)], 'ten', 'bas', seg=14, kontur=False)
    for yon in (-1, 1):
        # kulak
        A.kure('kulak', (yon * 13.0, 72.3, 2.2), (1.7, 3.2, 2.6), 'ten', 'bas', don=(0, 0, yon * 0.12), seg=10, halka_sayi=7)
        A.kure('kulak_ic', (yon * 13.8, 72.2, 2.5), (0.9, 2.0, 1.5), 'ten', 'bas', seg=8, halka_sayi=5, kontur=False)
        # kaş: kalın, kararlı; iç uç alçak
        yol = [(yon * 2.6, 76.9), (yon * 6.0, 78.6), (yon * 9.9, 78.7)]
        A.tup('kas', [(x, y, yuz_z(x, y, 0.5)) for x, y in yol], uc_yuvarla(1.5), 'kas', 'bas', yan=(1, 0, 0), yassi=0.6, genis=1.0,
              n=7, kenar=7, kontur=False)
    # burun: küçük yuvarlak top
    A.kure('burun', (0, 69.7, yuz_z(0, 69.7, 0.4)), (1.55, 1.25, 1.5), 'ten', 'bas', seg=10, halka_sayi=7, kontur=False)
    # ağız: yana kalkık kendinden emin gülümseme + yanak çukuru
    yol = [(-3.1, 66.7), (-1.6, 65.6), (0.2, 65.3), (2.0, 65.7), (3.6, 67.1)]
    A.tup('agiz', [(x, y, yuz_z(x, y, 0.2)) for x, y in yol], uc_yuvarla(0.42), 'agiz', 'bas', yan=(0, 1, 0), yassi=1.0, n=9, kenar=6,
          kontur=False)
    # gözler: ayrı düğüm (goz_sag +X, goz_sol -X), merkezde, oyun scale.y ile kırpar
    for yon in (1, -1):
        gx, gy = yon * 6.5, 72.4
        gz = yuz_z(gx, gy) - 0.9
        c = Vector((gx, gy, gz))
        don = (0, yon * 0.42, 0)
        Rm = A._don(don)
        par = []

        def parca(ad, ofs, r, mat, **kw):
            p = c + Rm @ Vector(ofs)
            par.append(A.kure(ad, p, r, mat, 'bas', don=don, ozel=True, seg=10 if ad == 'beyaz' else 8, halka_sayi=7 if ad == 'beyaz' else 6, **kw))
        parca('beyaz', (0, 0, 0), (2.85, 3.6, 1.5), 'goz_beyaz')
        parca('iris', (yon * 0.12, -0.15, 0.35), (2.7, 3.4, 1.2), 'goz_iris')
        parca('bebek', (yon * 0.2, -0.2, 0.8), (1.55, 2.0, 1.0), 'goz_bebek')
        parca('parilti', (-yon * 0.2 + 0.7, 1.25, 1.55), (0.85, 0.95, 0.5), 'goz_beyaz')
        A.ozel_birlestir(par, 'goz_sag' if yon > 0 else 'goz_sol', (gx, gy, gz))


# ---------------------------------------------------------------- saç
def tutam(ad, az, el, boy, en, ca=0.0, ce=0.0, g=0.0, ha=0.0, he=0.0, gom=0.8, yassi=0.92, genis=1.0, out=0.6, n=5, kenar=7, hr=None):
    """Kıvrık, küt uçlu saç tutamı. az: 0 ön (+Z), 90 +X; el: yükseklik açısı. out: yüzeyden dışa gidiş oranı; ca/ce: yüzey boyunca
    akış (az/el teğeti, boy oranı); g: sarkma; ha/he: uçta ek kıvrım (t^3). Kesit hafif yassı, yanlara (az teğeti) geniş."""
    a, e = math.radians(az), math.radians(el)
    d = Vector((math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)))
    p0 = HC + Vector((d.x * HR[0], d.y * HR[1], d.z * HR[2])) * gom
    nrm = Vector((d.x / HR[0] ** 2, d.y / HR[1] ** 2, d.z / HR[2] ** 2)).normalized()
    ea = Vector((math.cos(a), 0, -math.sin(a)))
    ee = Vector((-math.sin(a) * math.sin(e), math.cos(e), -math.cos(a) * math.sin(e)))
    yer = Vector((0, -1, 0))
    nok = []
    for i in range(4):
        t = i / 3
        nok.append(p0 + boy * (nrm * out * t + (ea * ca + ee * ce) * t + yer * g * t * t + (ea * ha + ee * he) * t ** 3))
    A.tup(ad, nok, hr or sivri(en), 'sac', 'bas', yan=ea, yassi=yassi, genis=genis, n=n, kenar=kenar)


def sac_kur():
    ilk = len(A._parca['bas'])
    # saç kütlesi: (az, el) ızgarasında kubbe; alt sınırı alın/şakak/ense çizgisini izler, kenar içe kıvrılıp kafatasına gömülür
    import bmesh
    bm = bmesh.new()
    NA, NR = 24, 7
    satir = []
    for j in range(NR + 1):
        satir.append([])
    for i in range(NA):
        az = 2 * math.pi * i / NA
        c = math.cos(az)
        e0 = -26 + 38.0 * (c ** 1.3 if c > 0 else 0) + (36 * c if c < 0 else 0)
        for j in range(NR + 1):
            el = math.radians(e0 + (90 - e0) * (j / (NR - 1)) if j < NR else 90)
            k = 1.0
            if j == 0:                                   # gömülü alt kenar: içeri ve aşağı
                el -= math.radians(7)
                k = 0.88
            pt = HC + Vector((math.sin(az) * math.cos(el) * HR[0] * k, math.sin(el) * HR[1] * (1 if j else 0.94) * k,
                              math.cos(az) * math.cos(el) * HR[2] * k))
            satir[j].append(pt)
    ust = bm.verts.new(A.G(HC + Vector((0, HR[1], 0))))
    vs = [[bm.verts.new(A.G(p)) for p in r] for r in satir[:NR]]
    for j in range(NR - 1):
        for i in range(NA):
            bm.faces.new((vs[j][i], vs[j][(i + 1) % NA], vs[j + 1][(i + 1) % NA], vs[j + 1][i]))
    for i in range(NA):
        bm.faces.new((vs[NR - 1][i], vs[NR - 1][(i + 1) % NA], ust))
    alt = bm.verts.new(A.G(HC - Vector((0, 4.0, 0))))          # kafatasının içinde kalan kapak (voksel birleştirme için kapalı kütle)
    for i in range(NA):
        bm.faces.new((vs[0][(i + 1) % NA], vs[0][i], alt))
    A._nesne('sac_kutle', bm, 'sac', 'bas')
    # hacim: yuvarlak, kabarık siluet için iri baloncuklar (voksel birleşiminde heykel kütlesine karışır)
    for az, el, r in ((0, 82, 8.0), (72, 70, 7.4), (144, 68, 7.8), (216, 68, 7.8), (288, 70, 7.4), (35, 44, 7.0), (105, 40, 7.4),
                      (180, 36, 8.4), (255, 40, 7.4), (325, 44, 7.0), (75, 14, 6.6), (285, 14, 6.6), (140, 12, 7.2), (220, 12, 7.2)):
        a_, e_ = math.radians(az), math.radians(el)
        c = HC + Vector((math.sin(a_) * math.cos(e_) * HR[0], math.sin(e_) * HR[1], math.cos(a_) * math.cos(e_) * HR[2])) * 0.9
        A.kure('hacim', c, (r, r * 0.9, r), 'sac', 'bas', seg=10, halka_sayi=7)
    A.kutle_birlestir('bas', ilk, 'sac_kutle', voksel=0.8, yumusat=(0.7, 5), hedef_ucgen=SAC_UCGEN)
    # iri, kıvrık, küt uçlu tutamlar (kütlenin üstünde ayrı kıvrımlar olarak okunur)
    for i, az in enumerate(range(20, 360, 90)):                      # tepe fırıldağı
        tutam('t', az, 74, 11.0, 5.8, ca=0.7, ce=-0.1, g=0.2, ha=0.7, out=0.7)
    for i, az in enumerate(range(0, 360, 60)):                       # üst halka
        tutam('u', az + 12, 44, 11.5, 5.8, ca=0.7, ce=0.0, g=0.4, ha=0.6, out=0.5)
    for i, az in enumerate(range(70, 300, 46)):                      # yan ve arka kıvrımlar
        tutam('o', az, 14 + (i % 2) * 8, 10.5, 5.6, ca=0.65, ce=-0.1, g=0.7, ha=0.5, out=0.45)
    for az in (150, 210):                                            # ense
        tutam('e', az, -10, 9.0, 5.4, ca=0.3, g=0.8, gom=0.85, out=0.4)
    for yon in (-1, 1):                                              # favori
        tutam('f', yon * 82, 6, 7.5, 3.6, g=1.1, gom=0.93, kenar=6, n=5, yassi=0.8, out=0.35)
    # kâkül: alnın üstünden -X'e taranmış dalga
    tutam('k', 18, 62, 14.0, 7.2, ca=-1.2, ce=-0.5, g=0.3, gom=0.9, out=0.2, n=7, ha=-0.4)
    tutam('k', -22, 58, 13.0, 6.8, ca=-1.0, ce=-0.5, g=0.35, gom=0.9, out=0.2, n=7)
    tutam('k', 46, 58, 12.0, 6.0, ca=-0.9, ce=-0.45, g=0.4, gom=0.9, out=0.2)
    tutam('k', 68, 46, 10.0, 5.2, ca=-0.6, ce=-0.45, g=0.5, gom=0.92, out=0.2)


# ---------------------------------------------------------------- kostüm eklentileri (gizli)
def kostum_kur():
    """kostum2_* (prens: taç, altın omuz, düğme, bilezik, etek) ve kostum3_* (altın: zırh omuz, V şerit, diz kapağı, kuşak). Hepsi altin."""
    def ozel(ad, o, k):
        A.ozel_birlestir([o], ad, A.eklem_konum(o.parent.name), gizli=1, kostum=k)
    # --- kostüm 2
    for y0, dy in ((0, 0),):
        halk = [A.dikey(94.0, 8.6, 7.8, 0, 1.4, 3), A.dikey(94.8, 9.0, 8.2, 0, 1.4, 3), A.dikey(97.6, 9.2, 8.4, 0, 1.4, 3),
                A.dikey(98.2, 8.8, 8.0, 0, 1.4, 3)]
        o = A.loft('t_band', halk, 'altin', 'bas', seg=18, ozel=True)
        parcalar = [o]
        for i in range(5):
            a = -math.pi / 2 + (i - 2) * 0.68 + math.pi / 2
            x, z = 8.6 * math.sin(a), 1.4 + 7.8 * math.cos(a)
            parcalar.append(A.kapsul('t_sivri', (x * 0.98, 97.0, z * 0.98), (x * 1.0, 101.4 if i % 2 == 0 else 100.6, z * 1.0), 1.5, 0.35,
                                     'altin', 'bas', seg=6, halka_sayi=3, ozel=True))
            parcalar.append(A.kure('t_top', (x, 102.3 if i % 2 == 0 else 101.5, z), 1.0, 'altin', 'bas', seg=6, halka_sayi=4, ozel=True))
        A.ozel_birlestir(parcalar, 'kostum2_tac', (0, 94, 1.4), gizli=1, kostum=2)
    for yon in (-1, 1):
        ad = 'sag' if yon > 0 else 'sol'
        o = A.kutu('e', (yon * 13.9, 61.3, 0), (7.0, 1.3, 6.8), 'altin', 'govde', yr=0.5, don=(0, 0, -yon * 0.42), ozel=True)
        A.ozel_birlestir([o], f'kostum2_omuz_{ad}', (yon * 13.9, 61.3, 0), gizli=1, kostum=2)
        o = A.loft('m', [A.dikey(36.4, 3.5, 3.5, yon * 15, 0.1), A.dikey(36.8, 3.9, 3.9, yon * 15, 0.1), A.dikey(38.6, 3.9, 3.9, yon * 15, 0.1),
                         A.dikey(39.0, 3.5, 3.5, yon * 15, 0.1)], 'altin', A.yan_ad('dirsek', yon), seg=12, ozel=True)
        A.ozel_birlestir([o], f'kostum2_manset_{ad}', (yon * 15, 37.5, 0), gizli=1, kostum=2)
        o = A.loft('b', [A.dikey(10.0, 6.0, 6.2, yon * 7, 0.5), A.dikey(10.5, 6.3, 6.5, yon * 7, 0.5), A.dikey(12.4, 6.3, 6.5, yon * 7, 0.5),
                         A.dikey(12.9, 6.0, 6.2, yon * 7, 0.5)], 'altin', A.yan_ad('diz', yon), seg=16, ozel=True)
        A.ozel_birlestir([o], f'kostum2_bot_{ad}', (yon * 7, 11.5, 0.5), gizli=1, kostum=2)
    dug = []
    for sut in (-3.4, 3.4):
        for y in (55.5, 51.3, 47.1, 42.9):
            dug.append(A.kure('d', (sut, y, govde_z(sut, y, 1, 0.5)), 0.95, 'altin', 'govde', seg=6, halka_sayi=4, ozel=True))
    A.ozel_birlestir(dug, 'kostum2_dugme', (0, 49, 8), gizli=1, kostum=2)
    etek = A.loft('etek', [A.dikey(24.0, 13.9, 9.4, 0, 0.5, 3), A.dikey(27.0, 13.6, 9.3, 0, 0.5, 3), A.dikey(31.6, 13.3, 9.0, 0, 0.5, 3)],
                  'ust', 'govde', seg=22, kapak=(False, False), ozel=True)
    siri = A.loft('siri', [A.dikey(23.6, 13.8, 9.3, 0, 0.5, 3), A.dikey(24.8, 14.1, 9.6, 0, 0.5, 3), A.dikey(25.4, 13.9, 9.4, 0, 0.5, 3)],
                  'altin', 'govde', seg=22, kapak=(False, False), ozel=True)
    A.ozel_birlestir([etek, siri], 'kostum2_etek', (0, 28, 0), gizli=1, kostum=2)
    # --- kostüm 3
    for yon in (-1, 1):
        ad = 'sag' if yon > 0 else 'sol'
        p = [A.kure('z', (yon * 14.6, 60.6, 0.1), (7.4, 3.9, 8.0), 'altin', 'govde', don=(0, 0, -yon * 0.45), seg=10, halka_sayi=6, ozel=True),
             A.kure('z2', (yon * 17.2, 57.5, 0.1), (4.2, 2.2, 6.2), 'altin', 'govde', don=(0, 0, -yon * 0.7), seg=8, halka_sayi=5, ozel=True)]
        A.ozel_birlestir(p, f'kostum3_omuz_{ad}', (yon * 14.6, 60, 0), gizli=1, kostum=3)
        o = A.loft('m', [A.dikey(37.4, 3.6, 3.6, yon * 15, 0.1), A.dikey(37.9, 4.1, 4.1, yon * 15, 0.1), A.dikey(40.1, 4.1, 4.1, yon * 15, 0.1),
                         A.dikey(40.6, 3.6, 3.6, yon * 15, 0.1)], 'altin', A.yan_ad('dirsek', yon), seg=12, ozel=True)
        A.ozel_birlestir([o], f'kostum3_manset_{ad}', (yon * 15, 39, 0), gizli=1, kostum=3)
        k = [A.kure('k', (yon * 7, 15.5, 6.4), (4.0, 4.4, 1.5), 'altin', A.yan_ad('diz', yon), seg=10, halka_sayi=7, ozel=True)]
        A.ozel_birlestir(k, f'kostum3_diz_{ad}', (yon * 7, 15.5, 6.4), gizli=1, kostum=3)
        b = A.loft('bt', [A.dikey(3.9, 5.6, 5.8, yon * 7, 0.5), A.dikey(4.4, 6.0, 6.2, yon * 7, 0.5), A.dikey(6.3, 6.0, 6.2, yon * 7, 0.5),
                          A.dikey(6.8, 5.6, 5.8, yon * 7, 0.5)], 'altin', A.yan_ad('diz', yon), seg=16, ozel=True)
        A.ozel_birlestir([b], f'kostum3_bot_{ad}', (yon * 7, 5.3, 0.5), gizli=1, kostum=3)
    v = []
    for yon in (-1, 1):
        yol = [(yon * 9.4, 58.4), (yon * 5.2, 52.0), (0.0, 44.0)]
        v.append(A.tup('v', [(x, y, govde_z(x, y, 1, 0.3)) for x, y in yol], lambda t: 0.8, 'altin', 'govde', yan=(1, 0, 0), yassi=0.55,
                       genis=1.2, n=6, kenar=6, ozel=True))
    A.ozel_birlestir(v, 'kostum3_v_serit', (0, 50, 8), gizli=1, kostum=3)
    y1 = A.loft('yk', [A.dikey(62.8, 6.7, 6.2, 0, 0.8), A.dikey(63.3, 7.0, 6.5, 0, 0.8), A.dikey(64.2, 6.4, 5.9, 0, 0.8)], 'altin', 'govde',
                seg=22, kapak=(False, False), ozel=True)
    A.ozel_birlestir([y1], 'kostum3_yaka', (0, 63.4, 0.8), gizli=1, kostum=3)
    ks = A.loft('ks', [A.dikey(31.2, 12.6, 8.8, 0, 0.5, 3), A.dikey(31.8, 13.7, 9.5, 0, 0.5, 3), A.dikey(35.4, 13.7, 9.5, 0, 0.5, 3),
                       A.dikey(36.0, 12.6, 8.9, 0, 0.5, 3)], 'altin', 'govde', seg=22, kapak=(False, False), ozel=True)
    A.ozel_birlestir([ks], 'kostum3_kusak', (0, 33.5, 0), gizli=1, kostum=3)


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
    sac_kur()
    kostum_kur()
    A.eklem_don('bas', -0.30)         # baş hafif kalkık (oyun kamerası yukarıdan bakar; eski iskeletteki bas.rotation.x=-0.26)
    # silah tutamağı: sağ elin avucu (silah grubu oyunda elSag başlangıcına konur; kabza ~ -0.6'da)
    A.bos('silah_tutamak', (15, 34.2, 0.4), 'elSag')
    A.bitir(kontur_kalin=0.75, kontur_oran=0.3, oranlar={'bas': 0.2})


def main():
    bayrak = A.baslat()
    kur()
    n = A.ucgen_say(('kostum',))
    for o in bpy.data.objects:
        if o.type == 'MESH' and os.environ.get('AVCI_DOKUM'):
            print('  ', o.name, len(o.data.polygons), 'çokgen', sum(len(p.vertices) - 2 for p in o.data.polygons), 'üçgen')
    print('ÜÇGEN (kostüm eklentileri hariç):', n, ' hepsi:', A.ucgen_say())
    if 'glb' in bayrak:
        A.disa_aktar('kinkin')
    if 'render' in bayrak:
        os.makedirs(SCRATCH, exist_ok=True)
        if os.environ.get('AVCI_KAFA'):
            A.render_gorunumler(os.path.join(SCRATCH, 'kafa'), {'on': (0, -1, 0), 'uc4': (-1, -1, 0.25), 'yan': (1, 0, 0)}, 640, 640, 52, (0, 0, 76))
        else:
            A.render_gorunumler(os.path.join(SCRATCH, 'r'))


if __name__ == '__main__':
    main()
