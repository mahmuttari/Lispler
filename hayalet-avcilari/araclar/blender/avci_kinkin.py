"""Hayalet Avcıları AVC1: Kinkin, gerçek 3B Blender modeli (www/model/avci-kinkin.glb).

Çalıştırma (başsız): blender -b -P hayalet-avcilari/araclar/blender/avci_kinkin.py -- [glb] [render] [kafa] [kostum]
  glb: www/model/avci-kinkin.glb yazar. render: dört görünüş (ön, yan, arka, 3/4) Cycles ile scratch klasörüne.
  kafa: ön ve 3/4 baş yakın çekimi. kostum: kostüm 2 ve 3 ön + 3/4 tam boy.
Hedef görünüm: gorsel/hamblender/MS01.png model paftası, onaylı tasarım ref-kinkin.png, kostümler gorsel/ham3d/D01.png 1. satır.
Eklem sözleşmesi, ölçüler ve malzeme adları avci_ortak.py başlığında; yüz, saç ve el yardımcıları avci_yuz.py'de.
Konumlar OYUN koordinatıdır (x yan, y yukarı, +z ön). Dinlenme duruşu: kollar aşağıda, eklemlerin hepsi 0 dönüşte. Sag = +X.
Oranlar paftadan (boy ~95): baş+saç boyun ~%33'ü, kemer y~42.5, omuz y~57.5, çene y~63.7.
Kostüm 2 (prens) ve 3 (altın) eklentileri 'kostum2_*' / 'kostum3_*' adlı düğümlerdir ve gizli=1 işaretlidir; oyun .visible=false yapar,
renk değişimini malzeme adıyla (ust, sac, pant, bot…, 'altin') kendisi yapar.
"""
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avci_ortak as A  # noqa: E402
import avci_yuz as Y  # noqa: E402

SCRATCH = os.environ.get('AVCI_SCRATCH', '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/kinkin3d-v2')

# Kostüm renkleri (D01.png 1. satırdan örneklenen; kostüm 1 modelin kendi paleti). Oyun malzeme adıyla değiştirir.
KOSTUM = {
    1: {'ten': '#f3c9a0', 'sac': '#7d4527', 'ust': '#2447c9', 'ust_acik': '#6fa8ea', 'pant': '#33437a', 'bot': '#4c4652',
        'bot_metal': '#8d96a6', 'kemer': '#5b3a21', 'toka': '#c4ccd8', 'kas': '#4a2716'},
    2: {'ten': '#f3c9a0', 'sac': '#f0a30e', 'ust': '#c72859', 'ust_acik': '#f0a818', 'pant': '#b52250', 'bot': '#513428',
        'bot_metal': '#e59c0a', 'kemer': '#6a3a22', 'toka': '#f0b020', 'kas': '#7a3e12', 'altin': '#e8a010'},
    3: {'ten': '#f3c9a0', 'sac': '#f8deb5', 'ust': '#a9650c', 'ust_acik': '#e5a52a', 'pant': '#84500e', 'bot': '#b26b0a',
        'bot_metal': '#e29d22', 'kemer': '#c47b08', 'toka': '#f0c040', 'kas': '#6c3908', 'altin': '#e5a52a'},
}

# yeni malzemeler (kostümle değişmez): göz kapağı/kirpik çizgisi, irisin açık iç tonu
PALET = dict(KOSTUM[1], goz_kapak='#22120c', iris_acik='#74462a', goz_iris='#3e2212', agiz='#5c2418')

# ---------------------------------------------------------------- eklemler (paftaya göre; adlar ve hiyerarşi sözleşme)
EKLEMLER = [
    ('kok', None, (0, 0, 0)),
    ('kalca', 'kok', (0, 40, 0)),
    ('govde', 'kalca', (0, 40, 0)),
    ('bas', 'govde', (0, 60.0, 0.8)),
    ('omuzSag', 'govde', (10.8, 57.6, 0)), ('kolSag', 'omuzSag', (10.8, 57.6, 0)),
    ('dirsekSag', 'kolSag', (13.3, 47.6, 0)), ('elSag', 'dirsekSag', (15.4, 39.6, 0)),
    ('omuzSol', 'govde', (-10.8, 57.6, 0)), ('kolSol', 'omuzSol', (-10.8, 57.6, 0)),
    ('dirsekSol', 'kolSol', (-13.3, 47.6, 0)), ('elSol', 'dirsekSol', (-15.4, 39.6, 0)),
    ('bacakSag', 'kalca', (6.3, 38.6, 0)), ('dizSag', 'bacakSag', (6.3, 21.0, 0)), ('bilekSag', 'dizSag', (6.3, 6.0, 0)),
    ('bacakSol', 'kalca', (-6.3, 38.6, 0)), ('dizSol', 'bacakSol', (-6.3, 21.0, 0)), ('bilekSol', 'dizSol', (-6.3, 6.0, 0)),
]
BAS_EGIM = -0.30          # baş hafif kalkık (oyun kamerası yukarıdan bakar)
BAS_DY = -1.5             # baş (yüz ve saç ölçüleri aşağıda y'si 1.5 yüksek yazılıdır) bu kadar indirilir: boyun yakada kalır
KONTUR = 0.7              # kontur kabuğu kalınlığı

# kafa ve saç hacmi
KAFA = dict(cy=74.6, ry=10.9, rx=9.1, zon=9.3, zarka=9.6, cz=0.5, cene=0.15, p_on=2.4, alt_us=3.4)
HC = Vector((0, 78.0, -2.3))          # saç hacmi merkezi
HR = (13.0, 14.0, 13.4)               # saç hacmi yarıçapları (yanlar ve tepe paftaya göre ~%15 dar)
SAC_EN = 0.9                          # perçem eni çarpanı (aralarında gölge düşecek boşluk kalsın)
GOM = 0.985                           # perçem orta çizgisi (taban kütlesi 0.93'te)
UC_KALK = 0.10                        # perçem ucunun en çok kalkması (hacim oranı)
SAC_CIZGI = Y.cizgi_ara([(0, 80.8), (40, 80.2), (54, 77.6), (63, 73.2), (69, 73.4), (76, 76.2), (100, 75.8), (118, 72.5), (138, 65),
                         (180, 58)])   # (|az|, y): alın, favori, kulak üstü, ense

# gövde kesitleri: (y, rx, rz, cz)
GOVDE = [(38.4, 8.7, 5.8, 0.2), (42.0, 9.0, 6.0, 0.3), (46.0, 9.4, 6.3, 0.4), (50.5, 9.9, 6.6, 0.6), (54.4, 10.0, 6.4, 0.5),
         (57.4, 9.1, 5.8, 0.3), (59.5, 6.6, 5.0, 0.3), (60.6, 4.7, 4.1, 0.4)]


def _ip(liste, y):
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


def yuzey_kutu(ad, x, y, boyut, mat, eklem, yon=1, kay=0.0, yr=0.7, egim=0.0, **kw):
    """Gövde yüzeyine teğet oturan kutu (kese, kapak): yüzey normaline göre döndürülür."""
    e = 0.3
    z0 = govde_z(x, y, 1, 0)
    dzx = (govde_z(x + e, y, 1, 0) - govde_z(x - e, y, 1, 0)) / (2 * e)
    yaw = math.atan2(-dzx, 1.0)
    n = Vector((math.sin(yaw), 0, math.cos(yaw)))
    c = Vector((x, y, z0)) + n * (boyut[2] * 0.5 + kay)
    return A.kutu(ad, c, boyut, mat, eklem, yr=yr, don=(egim, yaw, 0), **kw), c, n


# ---------------------------------------------------------------- gövde, kalça, kemer
def govde_kur():
    A.loft('govde_ust', [A.dikey(y, rx, rz, 0, cz, 2.6) for y, rx, rz, cz in GOVDE], 'ust', 'govde', seg=24)
    # dik yaka: boyunu saran yüksek bant, üst kenarı önde hafif açık
    halk = []
    for y, rx, rz, ac in ((59.2, 5.3, 4.8, 0.0), (60.4, 5.45, 4.95, 0.0), (62.6, 5.0, 4.55, 0.9), (63.6, 4.75, 4.3, 1.7)):
        sira = []
        for i in range(22):
            a = 2 * math.pi * i / 22
            x, z = rx * math.cos(a), 0.7 + rz * math.sin(a)
            on = max(0.0, math.sin(a)) ** 6                  # önde üst kenar aşağı iner (açık yaka)
            sira.append(Vector((x, y - ac * on * 1.1, z)))
        halk.append(sira)
    Y.loft_noktalar('yaka', halk, 'ust', 'govde', kapak=(False, False))
    Y.loft_noktalar('yaka_ic', [[p * 0.92 + Vector((0, 0, 0.06)) for p in halk[1]], [Vector((p.x * 0.9, p.y - 0.05, p.z * 0.9 + 0.07)) for p in halk[-1]]],
                    'ust', 'govde', kapak=(True, False), kontur=False)
    # kemer
    A.loft('kemer', [A.dikey(40.7, 9.4, 6.3, 0, 0.4, 3), A.dikey(41.1, 9.95, 6.75, 0, 0.4, 3), A.dikey(43.9, 9.95, 6.75, 0, 0.4, 3),
                     A.dikey(44.3, 9.4, 6.4, 0, 0.4, 3)], 'kemer', 'govde', seg=24, kontur=False)
    zt = 0.4 + 6.75
    A.kutu('toka_dis', (0, 42.5, zt + 0.35), (4.6, 3.4, 0.8), 'toka', 'govde', yr=0.45, kontur=False)
    A.kutu('toka_ic', (0, 42.5, zt + 0.62), (2.7, 1.7, 0.6), 'kemer', 'govde', yr=0.25, kontur=False)
    A.kutu('toka_dil', (0.6, 42.5, zt + 0.82), (0.55, 2.1, 0.4), 'toka', 'govde', yr=0.18, kontur=False)
    # kemer çantaları: iki yanda kapaklı ve düğmeli
    for yon in (-1, 1):
        x = yon * 6.9
        _, c, n = yuzey_kutu('kese', x, 40.2, (3.9, 4.8, 2.5), 'kemer', 'govde', kay=0.45, yr=0.75)
        yuzey_kutu('kese_kapak', x, 42.0, (4.2, 2.1, 2.75), 'kemer', 'govde', kay=0.55, yr=0.55, egim=-0.12, kontur=False)
        A.kure('kese_dugme', c + n * 1.5 + Vector((0, 1.05, 0)), (0.55, 0.45, 0.35), 'toka', 'govde', kontur=False)
        A.kutu('kese_dikis', c + n * 1.27 + Vector((0, -0.9, 0)), (3.2, 0.25, 0.2), 'kemer', 'govde', yr=0.1, kontur=False,
               don=(0, math.atan2(n.x, n.z), 0))
    # fermuar: yakadan kemere; çekecek yakada
    yol = [(0, 61.6, 0.7 + 4.6), (0, 60.4, 0.7 + 4.95 + 0.05), (0, 58.0, govde_z(0, 58.0)), (0, 52, govde_z(0, 52)),
           (0, 47, govde_z(0, 47)), (0, 44.0, govde_z(0, 44.0))]
    Y.tup2('fermuar', yol, lambda t: 0.36, 'toka', 'govde', yan_f=lambda p, t: (1, 0, 0), yassi=0.5, n=10, kenar=5, kontur=False)
    A.kutu('fermuar_cek', (0.15, 60.3, 0.7 + 4.95 + 0.5), (0.85, 1.9, 0.4), 'toka', 'govde', yr=0.2, don=(0.15, 0, 0.12), kontur=False)
    A.kure('fermuar_bas', (0.0, 61.4, 0.7 + 4.75 + 0.3), (0.55, 0.45, 0.35), 'toka', 'govde', kontur=False)
    # açık mavi şeritler (kabartma): önde omuzdan kemere, arkada parantez biçimli
    for yon in (-1, 1):
        on = [(5.8, 59.0), (5.3, 55.5), (4.6, 51), (4.6, 47.5), (5.1, 44.4)]
        Y.tup2('serit_on', [(yon * x, y, govde_z(yon * x, y, 1, 0.08)) for x, y in on], lambda t: 0.42, 'ust_acik', 'govde',
               yan_f=lambda p, t: (1, 0, 0), yassi=0.55, genis=1.0, n=10, kenar=6, kontur=False)
        arka = [(7.2, 58.4), (5.0, 54.5), (4.2, 49.5), (4.3, 46.5), (4.9, 44.4)]
        Y.tup2('serit_arka', [(yon * x, y, govde_z(yon * x, y, -1, 0.08)) for x, y in arka], lambda t: 0.42, 'ust_acik', 'govde',
               yan_f=lambda p, t: (1, 0, 0), yassi=0.55, genis=1.0, n=10, kenar=6, kontur=False)
        # omuz dikişi şeridi: yakadan omuzluğa
        Y.tup2('serit_omuz', [(yon * 5.2, 59.8, 0.6), (yon * 7.6, 59.6, 0.4), (yon * 9.4, 59.0, 0.3)], lambda t: 0.34, 'ust_acik', 'govde',
               yan_f=lambda p, t: (0, 0, 1), yassi=0.6, n=6, kenar=5, kontur=False)
        # bombeli omuzluk: yuvarlak köşeli levha + üstte kubbe + kenar pervazı
        A.kutu('omuzluk', (yon * 11.0, 59.5, 0.1), (6.6, 2.0, 7.0), 'ust_acik', 'govde', yr=0.85, don=(0, 0, -yon * 0.38))
        A.kure('omuzluk_kubbe', (yon * 11.05, 60.3, 0.1), (2.9, 0.85, 3.1), 'ust_acik', 'govde', don=(0, 0, -yon * 0.38),
               seg=12, halka_sayi=7, kontur=False)
        A.kutu('omuzluk_kenar', (yon * 14.0, 58.2, 0.1), (0.8, 2.2, 7.2), 'ust_acik', 'govde', yr=0.35, don=(0, 0, -yon * 0.38),
               kontur=False)


def kalca_kur():
    A.loft('kalca_pant', [A.dikey(31.2, 8.0, 4.8, 0, 0.2, 3), A.dikey(33.4, 9.6, 5.8, 0, 0.2, 3), A.dikey(37.0, 9.8, 6.2, 0, 0.3, 3),
                          A.dikey(40.6, 9.45, 6.2, 0, 0.3, 3), A.dikey(42.6, 9.0, 6.0, 0, 0.3, 3)], 'pant', 'kalca', seg=24)
    # arka cepler (kapaklı)
    for yon in (-1, 1):
        A.kutu('arka_cep', (yon * 4.4, 36.6, -6.25), (4.0, 3.6, 0.7), 'pant', 'kalca', yr=0.3, kontur=False)


# ---------------------------------------------------------------- bacaklar
def bacak_kur(yon):
    X = yon * 6.3
    ad = lambda n: A.yan_ad(n, yon)
    A.kapsul('uyluk', (X, 38.0, 0.2), (X, 21.0, 0.2), 4.7, 4.35, 'pant', ad('bacak'), genis=1.04, seg=16, halka_sayi=5)
    # kargo cebi: dış-ön yanda, kapaklı ve düğmeli
    yaw = yon * math.radians(58)
    n = Vector((math.sin(yaw), 0, math.cos(yaw)))
    for dy, boy, kal, ad_, k in ((0.0, 6.6, 1.3, 'cep', True), (3.55, 2.1, 1.75, 'cep_kapak', False)):
        c = Vector((X, 28.0 + dy, 0.2)) + n * (4.25 + kal * 0.5 - 0.35)
        A.kutu(ad_, c, (5.2, boy, kal), 'pant', ad('bacak'), yr=0.55, don=(0, yaw, 0), kontur=k)
    A.kure('cep_dugme', Vector((X, 31.0, 0.2)) + n * (4.25 + 1.6), (0.5, 0.42, 0.32), 'toka', ad('bacak'), kontur=False)
    A.kutu('cep_kenar', Vector((X, 28.0 - 1.8, 0.2)) + n * (4.25 + 1.05), (4.2, 0.22, 0.2), 'pant', ad('bacak'), yr=0.08,
           don=(0, yaw, 0), kontur=False)
    # diz altı: paça botun üstünde toplanır
    A.kapsul('baldir', (X, 21.0, 0.2), (X, 16.4, 0.3), 4.35, 4.6, 'pant', ad('diz'), genis=1.03, seg=16, halka_sayi=5)
    A.kure('pac', (X, 16.9, 0.3), (5.15, 1.9, 5.3), 'pant', ad('diz'), seg=18, halka_sayi=7)
    # bot konçu: iri, üstü kıvrık; üstte metal kayış ve tokası, önde metal levha
    A.loft('konc', [A.dikey(3.6, 4.35, 4.7, X, 0.3, 2.6), A.dikey(6.0, 4.45, 4.8, X, 0.3, 2.6), A.dikey(12.0, 4.5, 4.85, X, 0.3, 2.6),
                    A.dikey(15.4, 4.7, 5.05, X, 0.3, 2.6), A.dikey(16.2, 5.05, 5.4, X, 0.3, 2.6), A.dikey(16.9, 4.95, 5.3, X, 0.3, 2.6),
                    A.dikey(17.2, 4.4, 4.75, X, 0.3, 2.6)], 'bot', ad('diz'), seg=18)
    y0 = 13.6
    A.loft('kayis', [A.dikey(y0 - 0.75, 4.5, 4.85, X, 0.3, 2.6), A.dikey(y0 - 0.55, 4.75, 5.1, X, 0.3, 2.6),
                     A.dikey(y0 + 0.55, 4.75, 5.1, X, 0.3, 2.6), A.dikey(y0 + 0.75, 4.5, 4.85, X, 0.3, 2.6)],
            'bot_metal', ad('diz'), seg=18, kontur=False)
    a = yon * math.radians(22)
    c = Vector((X + 4.8 * math.sin(a), y0, 0.3 + 5.15 * math.cos(a)))
    A.kutu('kayis_toka', c, (2.6, 2.1, 0.7), 'bot_metal', ad('diz'), yr=0.3, don=(0, a, 0), kontur=False)
    A.kutu('kayis_toka_ic', c + Vector((math.sin(a), 0, math.cos(a))) * 0.32, (1.4, 1.0, 0.45), 'bot', ad('diz'), yr=0.15,
           don=(0, a, 0), kontur=False)
    A.kutu('bot_levha', (X + yon * 0.6, 9.2, 0.3 + 4.85), (3.0, 2.2, 0.7), 'bot_metal', ad('diz'), yr=0.35, don=(0, yon * 0.12, 0),
           kontur=False)
    # ayak: yuvarlak burun, kalın taban, bağcık sırtı
    z_h = [(-4.6, 4.0, 3.9, 3.0), (-3.4, 4.6, 4.4, 3.9), (0.0, 5.0, 4.6, 4.3), (3.0, 4.4, 4.75, 3.5), (6.2, 3.7, 4.75, 2.9),
           (8.7, 3.3, 4.1, 2.4), (10.0, 3.1, 2.8, 1.6)]
    A.loft('ayak', [A.ileri(z, rx, ry, X, cy, 2.8) for z, cy, rx, ry in z_h], 'bot', ad('bilek'), seg=16)
    taban = [(-5.0, 3.8), (-4.1, 4.65), (-1.0, 5.0), (4.0, 5.15), (7.8, 4.7), (9.9, 3.6), (10.8, 2.1)]
    A.loft('taban', [A.ileri(z, rx, 1.1, X, 1.1, 3.4) for z, rx in taban], 'bot', ad('bilek'), seg=16)
    A.loft('taban_ser', [A.ileri(z, rx + 0.12, 0.28, X, 2.2, 3.4) for z, rx in taban], 'bot_metal', ad('bilek'), seg=16, kontur=False)
    for i in range(3):
        z = 2.4 + i * 1.5
        y = 7.0 - i * 0.95
        A.kutu('bagcik', (X, y + 0.25, z + 0.2), (2.8, 0.45, 0.55), 'bot_metal', ad('bilek'), yr=0.2, don=(0.9 - i * 0.12, 0, 0), kontur=False)


# ---------------------------------------------------------------- kollar
def kol_kur(yon):
    ad = lambda n: A.yan_ad(n, yon)
    o, d, e = (A.eklem_konum(ad(n)) for n in ('kol', 'dirsek', 'el'))
    A.kapsul('kol_ust', o + Vector((0, 0.4, 0)), d + Vector((0, 0.5, 0)), 3.3, 3.0, 'ust', ad('kol'), seg=16, halka_sayi=5)

    def eksen(y):
        t = (o.y - y) / (o.y - d.y)
        return o.x + (d.x - o.x) * t
    # kıvrık kol ağzı (açık mavi, iki katlı)
    halk = [(46.6, 2.7), (46.9, 3.55), (47.6, 3.85), (48.1, 3.75), (48.35, 3.95), (49.1, 3.85), (49.6, 3.45), (49.9, 3.05)]
    A.loft('manset', [A.dikey(y, r, r * 1.02, eksen(y), 0) for y, r in halk], 'ust_acik', ad('kol'), seg=18)
    # ön kol (ten)
    A.kapsul('on_kol', d + Vector((0, 0.2, 0)), e + Vector((0, 0.2, 0)), 2.45, 2.0, 'ten', ad('dirsek'), seg=14, halka_sayi=5)
    avuc = Y.el(ad('el'), yon, e)
    return avuc


# ---------------------------------------------------------------- baş, yüz
def bas_kur():
    K = Y.Kafa(**KAFA)
    # yüz biçimi: yanak dolgunluğu, çene, burun, göz çukuru (kur'dan önce)
    for s in (-1, 1):
        K.cikinti((s * 6.0, 68.2), (3.0, 2.8, 3.0), 0.55, yon=(s * 0.55, 0, 0.84))
    K.cikinti((0, 64.6), (2.4, 1.5, 2.0), 0.35, yon=(0, -0.3, 1))
    Y.burun(K, 70.2, boy=1.35)
    gozler = []
    for yon in (1, -1):
        gozler.append((yon,) + Y.goz(K, yon * 4.65, 73.5, yon, 'bas', rx=2.3, ry=3.0, kapak=0.70, iris=(0.88, 0.95), cukur=0.42, kapak_r=0.42))
    kafa = K.kur('kafa', 'ten', 'bas')
    # boyun
    A.loft('boyun', [A.dikey(57.6, 3.5, 3.4, 0, 0.9), A.dikey(61, 3.4, 3.3, 0, 1.1), A.dikey(66, 3.6, 3.5, 0, 1.4)], 'ten', 'bas',
           seg=16, kontur=False)
    kulaklar = []
    for yon in (-1, 1):
        kulaklar += Y.kulak(K, yon, 71.0, 'bas', boy=7.2, en=4.2, kalin=1.4, dis=3.6, z_kay=-0.9, egim=0.75)
        # kaş: kalın, kararlı; iç uç alçak ve küt, dışa doğru incelir
        Y.kas(K, yon, [(1.25, 76.35), (2.6, 77.25), (4.4, 77.95), (6.2, 78.05), (7.6, 77.7), (8.5, 77.2)], 'bas', r0=1.15, kalk=0.36)
    # ağız: kendinden emin yarım gülümseme (+X yanı kalkık), uçlarda küçük kıvrım
    yol = [(-2.45, 67.95), (-2.65, 67.5), (-2.25, 67.15), (-1.2, 66.72), (0.3, 66.52), (1.8, 66.72), (3.0, 67.22), (3.75, 67.8),
           (4.05, 68.35), (3.9, 68.8)]

    def rf(t):
        uc = min(1.0, t / 0.06, (1 - t) / 0.06) ** 0.5                     # uçlar yuvarlak ama küt (kıvrım okunsun)
        return (0.16 + 0.32 * math.sin(math.pi * min(max(t, 0.0), 1.0)) ** 0.5 * (0.8 + 0.35 * t)) * max(uc, 0.55)
    Y.agiz(K, yol, 'bas', rf=rf, kalk=0.14, n=20, kenar=7)
    # alt dudak gölgesi gibi kısa çizgi (gülüş çukuru)
    Y.agiz(K, [(-0.6, 65.75), (0.4, 65.6), (1.3, 65.72)], 'bas', rf=lambda t: 0.10 * math.sin(math.pi * t) + 0.02, kalk=0.02,
           mat='ten', n=6, kenar=5)
    for yon, par, merkez in gozler:
        o = A.ozel_birlestir(par, 'goz_sag' if yon > 0 else 'goz_sol', tuple(merkez))
    return K, kafa, [k for k in kulaklar if k.name.startswith('kulak') and not k.name.startswith('kulak_')]


# ---------------------------------------------------------------- saç
def _hp(az, el, kalk=0.0):
    a, e = math.radians(az), math.radians(el)
    d = Vector((math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e)))
    return HC + Vector((d.x * HR[0], d.y * HR[1], d.z * HR[2])) * (GOM + kalk)


def kilit(yol, genis, kalin, kivrim=0.30, burgu=0.0, n=11, kenar=8, wf=None, uc=None):
    """yol: (az, el, kalk) ara noktaları -> perçem (hacim yüzeyine yatık)."""
    uc = UC_KALK if uc is None else uc
    nok = [_hp(az, el, min(kalk, uc) if i else kalk) for i, (az, el, kalk) in enumerate(yol)]
    return Y.percem('percem', nok, genis * SAC_EN, kalin, HC, 'bas', n=n, kenar=kenar, kivrim=kivrim, burgu=burgu, wf=wf, kontur=False)


def sac_kur():
    Y.sac_taban('sac_taban', (HC, HR), 0.90, SAC_CIZGI, kontur=False)
    P = []
    # --- büyük ön perçem: sağ tepeden (+X) alına süpürülür, sol şakakta sivri ucu dışa kalkar
    P.append(kilit([(62, 72, -0.04), (36, 50, 0.03), (12, 30, 0.06), (-12, 21, 0.07), (-36, 15, 0.08), (-56, 12, 0.10), (-70, 15, 0.16),
                    (-78, 22, 0.28)], 5.6, 2.5, kivrim=0.22, n=17, kenar=10, uc=0.2,
                   wf=lambda t: (0.8 + 0.2 * min(1.0, t / 0.15)) * (1 + 0.45 * math.sin(math.pi * min(t / 0.7, 1.0) * 0.9)) * (1 - t) ** 0.85))
    # ön perçemin altındaki ikinci katman (sağ alında sağa kıvrılan) ve sol şakaktaki kısa kat
    P.append(kilit([(20, 46, -0.04), (40, 30, 0.02), (58, 20, 0.04), (72, 14, 0.08), (82, 15, 0.16)], 3.5, 1.7, n=12))
    P.append(kilit([(-34, 40, -0.04), (-54, 26, 0.02), (-70, 14, 0.05), (-82, 10, 0.14)], 3.2, 1.6, n=11))
    # --- tepe: arkadaki girdaptan öne ve yanlara yatan 5 iri katman; uçları dışa kıvrık (aralarında gölge boşluğu)
    tepe = [([(180, 60, -0.04), (180, 80, 0.04), (20, 82, 0.06), (28, 64, 0.08), (36, 52, 0.12), (40, 46, 0.24)], 4.6),
            ([(135, 62, -0.04), (115, 80, 0.04), (72, 74, 0.06), (82, 58, 0.08), (90, 48, 0.12), (94, 44, 0.24)], 4.4),
            ([(225, 62, -0.04), (245, 80, 0.04), (288, 74, 0.06), (278, 58, 0.08), (270, 48, 0.12), (266, 44, 0.24)], 4.4),
            ([(200, 70, -0.04), (300, 84, 0.05), (334, 70, 0.07), (330, 58, 0.10), (324, 50, 0.24)], 4.2),
            ([(160, 70, -0.04), (60, 84, 0.05), (46, 72, 0.07), (54, 60, 0.10), (62, 52, 0.24)], 4.2)]
    for yol, g in tepe:
        P.append(kilit(yol, g, 2.2, kivrim=0.36, n=14, uc=0.24))
    # --- sol yan (-X): dışa ve aşağı yatan katlar, uçları dışa kalkık
    for az0, el0, g in ((-56, 50, 3.9), (-70, 26, 3.7), (-92, 6, 3.4), (-116, 40, 3.8), (-126, 10, 3.6)):
        P.append(kilit([(az0, el0, -0.04), (az0 - 14, el0 - 12, 0.02), (az0 - 24, el0 - 22, 0.05), (az0 - 30, el0 - 28, 0.08),
                        (az0 - 32, el0 - 31, 0.24)], g, 1.9, n=12, burgu=-0.25, uc=0.2))
    # --- sağ yan (+X)
    for az0, el0, g in ((62, 44, 3.9), (76, 22, 3.7), (92, 4, 3.4), (116, 42, 3.8), (126, 12, 3.6)):
        P.append(kilit([(az0, el0, -0.04), (az0 + 14, el0 - 12, 0.02), (az0 + 24, el0 - 22, 0.05), (az0 + 30, el0 - 28, 0.08),
                        (az0 + 32, el0 - 31, 0.24)], g, 1.9, n=12, burgu=0.25, uc=0.2))
    # --- arka: aşağı inen, uçları dışa kalkan katmanlar (üç sıra)
    for i, az in enumerate((142, 168, 194, 218)):
        s = 1 if i % 2 else -1
        P.append(kilit([(az, 56, -0.04), (az + s * 7, 40, 0.02), (az + s * 12, 26, 0.05), (az + s * 15, 17, 0.09), (az + s * 16, 13, 0.2)],
                       4.7, 2.1, kivrim=0.32, n=12, burgu=0.2 * s, uc=0.15))
    for i, az in enumerate((130, 156, 180, 204, 230)):
        s = -1 if i % 2 else 1
        P.append(kilit([(az, 22, -0.04), (az + s * 6, 6, 0.02), (az + s * 10, -10, 0.05), (az + s * 13, -20, 0.09), (az + s * 14, -25, 0.2)],
                       4.7, 2.1, kivrim=0.32, n=12, burgu=0.2 * s, uc=0.16))
    for i, az in enumerate((146, 168, 192, 214)):
        s = 1 if i % 2 else -1
        P.append(kilit([(az, -14, -0.04), (az + s * 4, -30, 0.02), (az + s * 7, -45, 0.04), (az + s * 9, -54, 0.08), (az + s * 10, -58, 0.16)],
                       4.3, 1.9, kivrim=0.3, n=11, burgu=0.15 * s))
    # --- taç (tepe arkası) girdabı
    for az in (120, 200, 260):
        P.append(kilit([(az, 76, -0.04), (az + 26, 68, 0.04), (az + 40, 58, 0.07), (az + 46, 50, 0.16)], 3.8, 1.8, n=11))
    # kontur kaynağı: perçemler + taban birleşiminin zarfı (yalnız dış siluet çizgisi; perçem iç kenarlarında çizgi olmaz)
    taban = [o for o, _ in A._parca['bas'] if o.name.startswith('sac_taban')]
    zarf = Y.sac_zarf(P + taban, 'sac_zarf', voksel=0.85, yumusat=(0.6, 6), hedef=1400)
    return zarf


# ---------------------------------------------------------------- kostüm eklentileri (gizli)
def kostum_kur():
    """kostum2_* (prens: taç, altın omuz, düğme, bilezik, bot bandı, etek) ve kostum3_* (altın: zırh omuz, V şerit, diz kapağı,
    bot bandı, yaka, kuşak). Hepsi altin malzemeli (etek ust)."""
    # --- kostüm 2
    ty, tc = 89.2, -1.4
    halk = [A.dikey(ty, 6.9, 6.6, 0, tc, 3), A.dikey(ty + 0.7, 7.3, 7.0, 0, tc, 3), A.dikey(ty + 3.0, 7.5, 7.2, 0, tc, 3),
            A.dikey(ty + 3.5, 7.1, 6.8, 0, tc, 3)]
    parcalar = [A.loft('t_band', halk, 'altin', 'bas', seg=18, ozel=True)]
    for i in range(5):
        a = (i - 2) * 0.62
        x, z = 7.2 * math.sin(a), tc + 6.9 * math.cos(a)
        h = 4.2 if i % 2 == 0 else 3.4
        parcalar.append(A.kapsul('t_sivri', (x * 0.98, ty + 2.6, z * 0.98), (x, ty + 2.6 + h, z), 1.4, 0.3, 'altin', 'bas', seg=6,
                                 halka_sayi=3, ozel=True))
        parcalar.append(A.kure('t_top', (x, ty + 3.4 + h, z), 0.9, 'altin', 'bas', seg=6, halka_sayi=4, ozel=True))
    A.ozel_birlestir(parcalar, 'kostum2_tac', (0, ty, tc), gizli=1, kostum=2)
    for yon in (-1, 1):
        ad = 'sag' if yon > 0 else 'sol'
        o = A.kutu('e', (yon * 10.75, 60.6, 0.1), (6.0, 1.1, 6.6), 'altin', 'govde', yr=0.45, don=(0, 0, -yon * 0.36), ozel=True)
        A.ozel_birlestir([o], f'kostum2_omuz_{ad}', (yon * 10.75, 60.6, 0.1), gizli=1, kostum=2)
        xe = yon * 14.9
        o = A.loft('m', [A.dikey(40.4, 2.15, 2.15, xe, 0.15), A.dikey(40.8, 2.55, 2.55, xe, 0.15), A.dikey(42.4, 2.6, 2.6, xe, 0.15),
                         A.dikey(42.8, 2.25, 2.25, xe, 0.15)], 'altin', A.yan_ad('dirsek', yon), seg=12, ozel=True)
        A.ozel_birlestir([o], f'kostum2_manset_{ad}', (xe, 41.6, 0.15), gizli=1, kostum=2)
        X = yon * 6.3
        o = A.loft('b', [A.dikey(15.0, 4.85, 5.2, X, 0.3), A.dikey(15.4, 5.2, 5.55, X, 0.3), A.dikey(17.2, 5.3, 5.65, X, 0.3),
                         A.dikey(17.6, 5.0, 5.35, X, 0.3)], 'altin', A.yan_ad('diz', yon), seg=16, ozel=True)
        A.ozel_birlestir([o], f'kostum2_bot_{ad}', (X, 16.3, 0.2), gizli=1, kostum=2)
    dug = []
    for sut in (-2.7, 2.7):
        for y in (56.6, 53.4, 50.2, 47.0):
            dug.append(A.kure('d', (sut, y, govde_z(sut, y, 1, 0.45)), 0.8, 'altin', 'govde', seg=6, halka_sayi=4, ozel=True))
    A.ozel_birlestir(dug, 'kostum2_dugme', (0, 51.8, 6.6), gizli=1, kostum=2)
    etek = A.loft('etek', [A.dikey(31.0, 11.0, 7.6, 0, 0.4, 3), A.dikey(35.0, 10.5, 7.3, 0, 0.4, 3), A.dikey(40.8, 10.0, 6.9, 0, 0.4, 3)],
                  'ust', 'govde', seg=24, kapak=(False, False), ozel=True)
    siri = A.loft('siri', [A.dikey(30.6, 10.95, 7.55, 0, 0.4, 3), A.dikey(31.6, 11.25, 7.85, 0, 0.4, 3), A.dikey(32.2, 11.1, 7.7, 0, 0.4, 3)],
                  'altin', 'govde', seg=24, kapak=(False, False), ozel=True)
    A.ozel_birlestir([etek, siri], 'kostum2_etek', (0, 36, 0), gizli=1, kostum=2)
    # --- kostüm 3
    for yon in (-1, 1):
        ad = 'sag' if yon > 0 else 'sol'
        p = [A.kure('z', (yon * 11.2, 60.6, 0.1), (5.6, 2.8, 6.3), 'altin', 'govde', don=(0, 0, -yon * 0.42), seg=10, halka_sayi=6, ozel=True),
             A.kure('z2', (yon * 13.4, 58.0, 0.1), (3.2, 1.7, 5.0), 'altin', 'govde', don=(0, 0, -yon * 0.75), seg=8, halka_sayi=5, ozel=True)]
        A.ozel_birlestir(p, f'kostum3_omuz_{ad}', (yon * 11.2, 60.2, 0.1), gizli=1, kostum=3)
        xe = yon * 14.5
        o = A.loft('m', [A.dikey(41.6, 2.3, 2.3, xe, 0.15), A.dikey(42.1, 2.75, 2.75, xe, 0.15), A.dikey(44.6, 2.85, 2.85, xe, 0.15),
                         A.dikey(45.1, 2.45, 2.45, xe, 0.15)], 'altin', A.yan_ad('dirsek', yon), seg=12, ozel=True)
        A.ozel_birlestir([o], f'kostum3_manset_{ad}', (xe, 43.3, 0.15), gizli=1, kostum=3)
        X = yon * 6.3
        k = [A.kure('k', (X, 21.0, 4.85), (3.4, 3.7, 1.3), 'altin', A.yan_ad('diz', yon), seg=10, halka_sayi=7, ozel=True)]
        A.ozel_birlestir(k, f'kostum3_diz_{ad}', (X, 21.0, 4.85), gizli=1, kostum=3)
        b = A.loft('bt', [A.dikey(5.0, 4.6, 4.95, X, 0.3), A.dikey(5.5, 4.95, 5.3, X, 0.3), A.dikey(7.2, 4.95, 5.3, X, 0.3),
                          A.dikey(7.7, 4.6, 4.95, X, 0.3)], 'altin', A.yan_ad('diz', yon), seg=16, ozel=True)
        A.ozel_birlestir([b], f'kostum3_bot_{ad}', (X, 6.4, 0.2), gizli=1, kostum=3)
    v = []
    for yon in (-1, 1):
        yol = [(yon * 7.6, 58.6), (yon * 4.2, 53.0), (0.0, 46.5)]
        v.append(A.tup('v', [(x, y, govde_z(x, y, 1, 0.3)) for x, y in yol], lambda t: 0.7, 'altin', 'govde', yan=(1, 0, 0), yassi=0.55,
                       genis=1.2, n=6, kenar=6, ozel=True))
    A.ozel_birlestir(v, 'kostum3_v_serit', (0, 52.5, 6.8), gizli=1, kostum=3)
    y1 = A.loft('yk', [A.dikey(61.9, 5.05, 4.6, 0, 0.7), A.dikey(62.4, 5.3, 4.85, 0, 0.7), A.dikey(63.1, 4.9, 4.45, 0, 0.7)], 'altin',
                'govde', seg=22, kapak=(False, False), ozel=True)
    A.ozel_birlestir([y1], 'kostum3_yaka', (0, 62.4, 0.7), gizli=1, kostum=3)
    ks = A.loft('ks', [A.dikey(40.5, 9.7, 6.6, 0, 0.4, 3), A.dikey(41.0, 10.3, 7.1, 0, 0.4, 3), A.dikey(44.0, 10.3, 7.1, 0, 0.4, 3),
                       A.dikey(44.5, 9.7, 6.6, 0, 0.4, 3)], 'altin', 'govde', seg=24, kapak=(False, False), ozel=True)
    A.ozel_birlestir([ks], 'kostum3_kusak', (0, 42.5, 0.4), gizli=1, kostum=3)


def _bas_kaydir(dy, ekler=()):
    """Baş eklemine bağlı bütün parçaları (ve ekler'i) y'de dy kadar taşır; göz/taç düğüm merkezleri de taşınır."""
    T = Matrix.Translation(A.G(0, dy, 0))
    hedef = [o for o, _ in A._parca['bas']] + [o for o in A._ozel if o.parent == A._eklem['bas']] + list(ekler)
    for o in hedef:
        o.data.transform(T)
        if '_merkez' in o:
            m = list(o['_merkez'])
            o['_merkez'] = [m[0], m[1] + dy, m[2]]


def _bas_egimi(aci):
    """Baş eğimini BAKER (A.eklem_don) ve göz düğümlerinin başlangıcını da aynı dönüşle taşır (kırpma merkezi gözde kalır)."""
    p = A._eklem['bas'].matrix_world.translation.copy()
    M4 = Matrix.Translation(p) @ Matrix.Rotation(aci, 4, 'X') @ Matrix.Translation(-p)
    A.eklem_don('bas', aci)
    for o in A._ozel:
        if o.parent == A._eklem['bas'] and '_merkez' in o:
            q = M4 @ A.G(*o['_merkez'])
            o['_merkez'] = [q.x, q.z, -q.y]
    return M4


def kur():
    A.sifirla()
    A.malzeme_seti(PALET)
    A.eklemleri_kur(EKLEMLER)
    govde_kur()
    kalca_kur()
    for yon in (1, -1):
        bacak_kur(yon)
        avuc = kol_kur(yon)
        if yon > 0:
            avuc_sag = avuc
    K, kafa, kulaklar = bas_kur()
    zarf = sac_kur()
    kostum_kur()
    _bas_kaydir(BAS_DY, [zarf])
    M4 = _bas_egimi(BAS_EGIM)
    zarf.data.transform(M4)
    # baş konturu: yüz + kulak + saç zarfı (saçta yalnız dış siluet); zarf görünür ağa girmez
    A.kontur_kabuk([kafa, zarf] + kulaklar, 'kontur_bas', 'bas', KONTUR, 0.3)
    bpy.data.objects.remove(zarf)
    # silah tutamağı: sağ elin avucu (silah grubu oyunda elSag başlangıcına konur)
    A.bos('silah_tutamak', tuple(avuc_sag), 'elSag')
    A.bitir(kontur_kalin=KONTUR, kontur_oran=0.32, kontursuz=('bas',), oranlar={'elSag': 0.5, 'elSol': 0.5})


# ---------------------------------------------------------------- önizleme render'ı
def render(onek, yonler, w, h, olcek, merkez, ornek=28, kostum=1):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = ornek
    try:
        sc.cycles.use_denoising = True
        sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception:
        sc.cycles.use_denoising = False
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    for o in bpy.data.objects:
        if o.name.startswith('kontur_'):
            o.hide_render = True
        elif o.get('gizli'):
            o.hide_render = (o.get('kostum') != kostum)
    if kostum != 1:
        for ad, hx in KOSTUM[kostum].items():
            if ad in A._mat:
                A._mat[ad].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = A.renk(hx)
    sc.render.use_freestyle = True
    sc.render.line_thickness_mode = 'ABSOLUTE'
    sc.render.line_thickness = 1.2
    vl = sc.view_layers[0]
    vl.use_freestyle = True
    while vl.freestyle_settings.linesets:
        vl.freestyle_settings.linesets.remove(vl.freestyle_settings.linesets[0])
    ls = vl.freestyle_settings.linesets.new('k')
    ls.select_silhouette = False
    ls.select_external_contour = True
    ls.select_border = False
    ls.select_crease = False
    st = ls.linestyle or bpy.data.linestyles.new('k')
    st.color = (0.106, 0.063, 0.188)
    st.thickness = 2.0
    ls.linestyle = st
    wd = bpy.data.worlds.new('d')
    wd.use_nodes = True
    bg = wd.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.9, 0.93, 1.0, 1)
    bg.inputs['Strength'].default_value = 1.0
    sc.world = wd
    m = Vector(merkez)
    A._isik(sc, 'ana', 13000, (-60, -90, 100), m, 70, (1, 0.97, 0.92))
    A._isik(sc, 'dolgu', 5000, (90, -70, 30), m, 70, (0.85, 0.92, 1))
    A._isik(sc, 'kenar', 6000, (10, 90, 70), m, 40)
    ko = None
    for ad, yon in yonler.items():
        if ko:
            bpy.data.objects.remove(ko)
        ko = A._kamera(sc, yon, m, olcek, w, h)
        sc.render.filepath = f'{onek}-{ad}.png'
        bpy.ops.render.render(write_still=True)


def main():
    bayrak = A.baslat()
    kur()
    n = A.ucgen_say(('kostum',))
    if os.environ.get('AVCI_DOKUM'):
        for o in bpy.data.objects:
            if o.type == 'MESH':
                print('  ', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons), 'üçgen')
    print('ÜÇGEN (kostüm eklentileri hariç):', n, ' hepsi:', A.ucgen_say())
    if 'glb' in bayrak:
        A.disa_aktar('kinkin')
    os.makedirs(SCRATCH, exist_ok=True)
    ornek = int(os.environ.get('AVCI_ORNEK', '28'))
    if 'kafa' in bayrak:
        # yüz levhası: pafta kırpıntısıyla aynı ölçek (7.5 px/birim kabulü): ön 34.7, 3/4 37.3 birim kare; merkez y 77.3
        # kamera baş eğimi kadar yukarıdan (pafta başı dik; modelin başı BAS_EGIM kadar kalkık)
        e = math.tan(-BAS_EGIM)
        render(os.path.join(SCRATCH, 'k'), {'on': (0, -1, e)}, 520, 520, 34.7, (0, 0.0, 77.3 + BAS_DY), ornek)
        render(os.path.join(SCRATCH, 'k'), {'uc4': (-1, -1, 1.41 * e)}, 520, 520, 37.3, (0, 0.0, 77.3 + BAS_DY), ornek)
    if 'render' in bayrak:
        render(os.path.join(SCRATCH, 'r'), {'on': (0, -1, 0), 'yan': (1, 0, 0), 'arka': (0, 1, 0), 'uc4': (-1, -1, 0.05)},
               560, 760, 104, (0, 0, 48), ornek)
    if 'kostum' in bayrak:
        k = int(os.environ.get('AVCI_KOSTUM', '2'))
        render(os.path.join(SCRATCH, f'c{k}'), {'on': (0, -1, 0), 'uc4': (-1, -1, 0.05)}, 560, 760, 104, (0, 0, 48), ornek, kostum=k)


if __name__ == '__main__':
    main()
