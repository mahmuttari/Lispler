"""MS06-MS09 (Ponko, Güllu, Rani, Beri) betiklerinin ortak yardımcıları. avci_ortak.py ve avci_kinkin.py'ye DOKUNMAZ; yalnız avci_ortak'ı içe aktarır.
Burada: kafa ve yüz kurucuları (küçük baş, paftaya yakın boyun oranı), gövde/kol/bacak/ayak parça kurucuları, saç kabuğu (çift yüzlü, alt kenarı
azimuta göre değişen bob, dalgalı uzun saç), siperlik/kubbe/yay levhası, karşılaştırma levhası. Eklem, ölçü ve malzeme sözleşmesi avci_ortak.py gibidir.
Konumlar OYUN koordinatıdır (x yan, y yukarı, +z ön). Sag = +X (ekranda sağ)."""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avci_ortak as A  # noqa: E402

SCR = os.environ.get('AVCI_SCRATCH_KOK', '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/avci3d')

# Baş (kafatası elipsoidi). Kinkin pilotundan küçük: baş+saç boy oranı paftaya (~%28) yakın.
BAS = {'rx': 11.9, 'ry': 11.6, 'rz': 11.3, 'cy': 73.3, 'cz': 2.4, 'jaw': 0.26, 'cuk': 0.8}


def sstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def ip(liste, y):
    if y <= liste[0][0]:
        return liste[0][1:]
    for i in range(len(liste) - 1):
        a, b = liste[i], liste[i + 1]
        if y <= b[0]:
            t = (y - a[0]) / (b[0] - a[0])
            return tuple(a[j] + (b[j] - a[j]) * t for j in range(1, len(a)))
    return liste[-1][1:]


def govde_z(tablo, x, y, yon=1, kay=0.12):
    rx, rz, cz = ip(tablo, y)
    q = min(abs(x) / rx, 0.999)
    return cz + yon * rz * (1 - q ** 2.6) ** (1 / 2.6) + yon * kay


def bas_halka(B, y):
    v = max(-0.999, min(0.999, (y - B['cy']) / B['ry']))
    s = math.sqrt(1 - v * v)
    d = max(0.0, min(1.0, (-v - 0.12) / 0.88))
    jaw = 1 - B['jaw'] * d * d * (3 - 2 * d)
    return B['rx'] * s * jaw, B['rz'] * s, B['cz'] + B['cuk'] * max(0.0, -v)


def yuz_z(B, x, y, kay=0.0):
    rx, rz, cz = bas_halka(B, y)
    q = min(abs(x) / rx, 0.97)
    return cz + rz * math.sqrt(1 - q * q) + kay


def uc_yuvarla(r0):
    def f(t):
        e = min(1.0, math.sqrt(max(0.0, t) / 0.12 + 1e-6), math.sqrt(max(0.0, 1 - t) / 0.12 + 1e-6))
        return r0 * (1 - 0.22 * t) * max(e, 0.15)
    return f


# ---------------------------------------------------------------- kafa, yüz
def kafa(B=BAS, mat='ten'):
    N = 13
    hl = []
    for i in range(N + 1):
        v = -math.cos(math.pi * i / N)
        y = B['cy'] + B['ry'] * v
        rx, rz, cz = bas_halka(B, y)
        hl.append(A.dikey(y, rx, rz, 0, cz, 2.0))
    A.loft('kafa', hl, mat, 'bas', seg=24, kapak=(False, False))
    A.loft('boyun', [A.dikey(56.8, 4.1, 4.0, 0, 1.6), A.dikey(61, 4.0, 3.9, 0, 1.7), A.dikey(65, 4.1, 4.0, 0, 2.0)], mat, 'bas', seg=14, kontur=False)


def kulak(B=BAS, y=72.2, x=None, mat='ten'):
    for yon in (-1, 1):
        cx = yon * (x if x else B['rx'] + 1.0)
        A.kure('kulak', (cx, y, B['cz'] - 0.1), (1.6, 3.1, 2.5), mat, 'bas', don=(0, 0, yon * 0.12), seg=12, halka_sayi=7)
        # iç kıvrım: kulak kenarında ince halka (helix) ve çukur
        nok = [(cx + yon * 0.5, y + 2.4, B['cz'] + 0.2), (cx + yon * 1.2, y + 0.4, B['cz'] + 0.9), (cx + yon * 0.9, y - 1.8, B['cz'] + 0.6)]
        A.tup('helix', nok, lambda t: 0.5, mat, 'bas', yan=(0, 0, 1), n=6, kenar=5, kontur=False)
        A.kure('kulak_ic', (cx + yon * 0.8, y - 0.1, B['cz'] + 0.5), (0.7, 1.7, 1.2), 'agiz', 'bas', seg=8, halka_sayi=5, kontur=False)


def yuz(B=BAS, kadin=False, gx=5.9, gy=72.1, gs=0.9, kas_y=77.0, kas_mat='kas', kas_kalin=1.9, kas_ic=2.4, kas_dis=9.2, kas_aci=1.8,
        agiz_y=65.3, agiz_gen=3.2, goz_don=0.40, kirpik=False, burun_y=69.3, agiz_kalin=0.55, yanak=True):
    """Kalın kaş, kaynaşık burun, yanak/çene, kalınlaşan ağız çizgisi ve katmanlı goz_sag/goz_sol düğümleri (beyaz, iki tonlu iris, bebek,
    iki parıltı, kalın üst kapak, ince alt kapak). Ek malzeme: goz_iris2 (iris alt ışığı, yoksa bu işlevde yaratılır)."""
    if 'goz_iris2' not in A._mat:
        A.malzeme('goz_iris2', '#c98a4a')
    for yon in (-1, 1):
        ym = kas_y + kas_aci * 0.55 + (0.5 if kadin else 0.0)
        yol = [(yon * kas_ic, kas_y), (yon * (kas_ic + kas_dis) * 0.5, ym), (yon * kas_dis, kas_y + kas_aci)]
        yol = [(yon * kas_ic, kas_y), (yon * (kas_ic * 0.4 + kas_dis * 0.6), ym + 0.2), (yon * kas_dis, kas_y + kas_aci)]
        A.tup('kas', [(x, y, yuz_z(B, x, y, 0.35)) for x, y in yol], lambda t, k=kas_kalin: k * (1 - 0.38 * t) * max(0.3, math.sqrt(max(0.0, 1 - (2 * t - 1) ** 6))),
              kas_mat, 'bas', yan=(1, 0, 0), yassi=0.7, genis=1.0, n=9, kenar=8, kontur=False)
    # yanak ve çene dolgusu
    if yanak:
        for yon in (-1, 1):
            A.kure('yanak', (yon * 6.9, 67.4, yuz_z(B, yon * 6.9, 67.4, -0.9)), (2.8, 2.4, 1.2), 'ten', 'bas', seg=12, halka_sayi=7, kontur=False)
        A.kure('cene', (0, 62.9, yuz_z(B, 0, 62.9, -1.5)), (3.8, 2.4, 2.8), 'ten', 'bas', seg=12, halka_sayi=7, kontur=False)
    # burun: yüze gömülü küçük çıkıntı + kanatlar
    zb = yuz_z(B, 0, burun_y, 0.0)
    A.kure('burun', (0, burun_y, zb + 0.15), (1.5, 1.3, 1.55), 'ten', 'bas', seg=12, halka_sayi=8, kontur=False)
    for yon in (-1, 1):
        A.kure('burun_kanat', (yon * 1.05, burun_y - 0.5, zb - 0.25), (0.95, 0.85, 0.9), 'ten', 'bas', seg=8, halka_sayi=5, kontur=False)
    # ağız: ortada kalın, uçlarda ince; köşe çukurları
    yol = [(-agiz_gen, agiz_y + 1.35), (-agiz_gen * 0.55, agiz_y + 0.15), (0.1, agiz_y - 0.25), (agiz_gen * 0.55, agiz_y + 0.2), (agiz_gen, agiz_y + 1.6)]
    A.tup('agiz', [(x, y, yuz_z(B, x, y, 0.15)) for x, y in yol], lambda t: agiz_kalin * (0.3 + 0.7 * math.sin(math.pi * t) ** 0.8), 'agiz', 'bas', yan=(0, 1, 0), yassi=0.85,
          n=11, kenar=6, kontur=False)
    for yon, (ex, ey) in ((-1, yol[0][:2]), (1, yol[-1][:2])):
        A.kure('agiz_kose', (ex + yon * 0.25, ey + 0.35, yuz_z(B, ex + yon * 0.25, ey + 0.35, 0.0)), (0.5, 0.5, 0.35), 'agiz', 'bas', seg=6, halka_sayi=4, kontur=False)
    for yon in (1, -1):
        gz = yuz_z(B, gx * yon, gy) - 0.85
        c = Vector((gx * yon, gy, gz))
        don = (0, yon * goz_don, 0)
        Rm = A._don(don)
        par = []

        def parca(ad, ofs, r, mat, **kw):
            p = c + Rm @ Vector(ofs)
            r = tuple(v * gs for v in r)
            par.append(A.kure(ad, p, r, mat, 'bas', don=don, ozel=True, seg=12 if ad in ('beyaz', 'iris') else 8, halka_sayi=8 if ad in ('beyaz', 'iris') else 6, **kw))
        parca('beyaz', (0, 0, 0), (3.05, 3.7, 1.4), 'goz_beyaz')
        parca('iris', (yon * 0.1, -0.1, 0.3), (2.8, 3.4, 1.3), 'goz_iris')
        parca('iris2', (yon * 0.1, -1.05, 0.62), (2.15, 1.7, 1.0), 'goz_iris2')
        parca('bebek', (yon * 0.15, -0.1, 0.95), (1.5, 1.9, 0.9), 'goz_bebek')
        parca('parilti', (-yon * 0.2 + 0.9, 1.4, 1.75), (0.95, 1.05, 0.5), 'goz_beyaz')
        parca('parilti2', (yon * 0.4 - 0.9, -1.4, 1.65), (0.5, 0.5, 0.4), 'goz_beyaz')
        # kalın üst kapak çizgisi (dış uçta kıvrım) ve ince alt kapak çizgisi
        def yay(a0, a1, rx_, ry_, n=8, dz=1.35, oy=0.0):
            pts = []
            for i in range(n):
                t = a0 + (a1 - a0) * i / (n - 1)
                pts.append(c + Rm @ Vector((math.cos(t) * rx_ * gs * 1.02, math.sin(t) * ry_ * gs * 1.02 + oy, dz)))
            return pts
        ust_ = yay(math.radians(200), math.radians(-12), 3.15, 3.8, 9)
        ust_ = [p for p in ust_]
        par.append(A.tup('kapak', ust_, lambda t: gs * (0.35 + 0.8 * math.sin(math.pi * min(1.0, t * 1.05)) ** 0.7) * (1.25 if kadin else 1.0), 'goz_bebek', 'bas', yan=(0, 0, 1), n=9, kenar=6, ozel=True))
        if kadin or kirpik:
            dis = ust_[-1]
            par.append(A.tup('kirpik', [ust_[-2], dis, dis + Rm @ Vector((yon * 1.1 * gs, 0.55 * gs, 0.0))], lambda t: 0.45 * gs * (1 - 0.7 * t), 'goz_bebek', 'bas', yan=(0, 0, 1), n=4,
                             kenar=5, ozel=True))
        alt_ = yay(math.radians(205), math.radians(335), 3.0, 3.6, 7, dz=1.2)
        par.append(A.tup('alt_kapak', alt_, lambda t: 0.22 * gs, 'goz_bebek', 'bas', yan=(0, 0, 1), n=7, kenar=4, ozel=True))
        A.ozel_birlestir(par, 'goz_sag' if yon > 0 else 'goz_sol', (gx * yon, gy, gz))


def perceme_yuzey(B, a, y0, boy, k=1.9, flare=0.0, curl=0.0, r0=1.5, genis=1.5, yassi=0.5, cz_fn=None, n=7, mat='sac', kenar=6, eklem='bas', cekis=0.0, dalga=0.0):
    """Kökten uca incelen ayrık perçem (eğri boyunca süpürülmüş şerit): kafa yüzeyinden k kadar dışta başlar, boy kadar aşağı iner;
    flare dışa açılma, curl azimutta kıvrım (rad), cekis ucu içe/dışa çeker. Kontur kabuğu üretmez (kontur yalnız saç kabuğunda)."""
    cyb = B['cy'] - 0.74 * B['ry']
    nok = []
    for i in range(5):
        t = i / 4
        y = y0 - boy * t
        yc = max(y, cyb)
        rx, rz, cz = bas_halka(B, yc)
        rx, rz = max(rx, B['rx'] * 0.62), max(rz, B['rz'] * 0.62)
        kk = k + flare * t * t + cekis * t
        aa = a + curl * t * t + dalga * math.sin(t * math.pi * 3.0)
        dz = cz_fn(y) if cz_fn else 0.0
        nok.append((math.sin(aa) * (rx + kk), y, cz + dz + math.cos(aa) * (rz + kk)))
    yan = Vector((math.cos(a), 0, -math.sin(a)))
    return A.tup('perceme', nok, lambda t: r0 * (1 - 0.82 * t ** 1.3) * (1 + 0.25 * math.sin(math.pi * min(1, t * 1.2))), mat, eklem, yan=yan, yassi=yassi, genis=genis,
                 n=n, kenar=kenar, kontur=False)


# ---------------------------------------------------------------- bacak, ayak
def uyluk(yon, pant='pant', r0=5.7, r1=5.1, X=7.0, genis=1.04, y0=30.6, y1=15.5):
    A.kapsul('uyluk', (yon * X, y0, 0.3), (yon * X, y1, 0.3), r0, r1, pant, A.yan_ad('bacak', yon), genis=genis, seg=14, halka_sayi=5)


def baldir(yon, pant='pant', y0=15.5, y1=9.6, r0=5.1, r1=5.3, X=7.0):
    A.kapsul('baldir', (yon * X, y0, 0.3), (yon * X, y1, 0.4), r0, r1, pant, A.yan_ad('diz', yon), genis=1.03, seg=14, halka_sayi=5)


def ayak(yon, ust='bot', taban='bot', burun=None, X=7.0, tw=10.4, tz=19.6, boy=1.0, kalin=2.6, burun_isik='bot_metal'):
    """Ayak (bilek eklemi): burun yuvarlak, kalın taban. boy: ayak uzunluk çarpanı."""
    ad = A.yan_ad('bilek', yon)
    z_h = [(-5.6, 4.0, 4.4, 3.7), (-3.2, 4.2, 5.3, 4.1), (1.0, 4.1, 5.6, 3.9), (5.5, 3.6, 5.6, 3.5), (9.4 * boy, 3.0, 4.9, 2.9),
           (11.8 * boy, 2.5, 3.5, 2.3), (12.8 * boy, 2.3, 1.9, 1.5)]
    A.loft('ayak', [A.ileri(z, rx, ry, yon * X, cy, 2.8) for z, cy, rx, ry in z_h], ust, ad, seg=14)
    A.kutu('taban', (yon * X, kalin / 2, 3.3 + 0.4 * (boy - 1) * 10), (tw, kalin, tz * (0.5 + 0.5 * boy)), taban, ad, yr=1.1, kontur=False)
    if burun:
        A.kure('burun_kapak', (yon * X, 3.6, 8.2 * boy), (4.6, 2.7, 4.2), burun, ad, seg=12, halka_sayi=7, kontur=False)


# ---------------------------------------------------------------- kol, el
def el(yon, X=15.0, mat='ten'):
    ad = A.yan_ad('el', yon)
    A.kutu('avuc', (X * yon, 33.4, 0.4), (3.5, 5.2, 5.6), mat, ad, yr=1.3)
    for z, boy, r, kiv in [(-1.9, 4.4, 0.95, 0.9), (-0.65, 5.2, 1.0, 1.0), (0.65, 5.4, 1.0, 1.0), (1.9, 4.8, 0.95, 0.9)]:
        zc = 0.4 + z
        xx = X * yon
        nok = [(xx, 31.4, zc), (xx - yon * 0.2 * kiv, 31.4 - boy * 0.45, zc + 0.12), (xx - yon * 0.9 * kiv, 31.4 - boy * 0.86, zc + 0.42),
               (xx - yon * 1.7 * kiv, 31.4 - boy * 1.0 + 0.4, zc + 0.8)]
        A.tup('parmak', nok, uc_yuvarla(r), mat, ad, yan=(0, 0, 1), n=4, kenar=5, kontur=False)
    xx = X * yon
    A.tup('bas_parmak', [(xx - yon * 0.2, 35.0, 3.0), (xx - yon * 0.9, 33.4, 4.5), (xx - yon * 1.2, 31.4, 5.3)], uc_yuvarla(1.2), mat, ad, yan=(1, 0, 0),
          n=4, kenar=5, kontur=False)
    A.kure('bas_parmak_tab', (xx - yon * 0.1, 35.2, 2.5), (1.6, 1.6, 1.8), mat, ad, seg=8, halka_sayi=5, kontur=False)


def kol(yon, ust='ust', ust_r=(5.0, 4.8), kisa=True, bilek_y=39.0, manset=None, manset_r=1.12, manset_y=None, on_r=(3.8, 3.1), X=15.0,
        manset_kalin=2.4, ten='ten'):
    """Kol: kisa=True -> kıvrık kısa kol (dirsek üstünde mankete biter, ön kol çıplak). kisa=False -> bilek_y'ye kadar uzun kol;
    manset (malzeme adı) kolun ucuna kalın bir ağız takar. Manşet merkezi manset_y (yoksa kol ucu)."""
    x = X * yon
    ka, di = A.yan_ad('kol', yon), A.yan_ad('dirsek', yon)
    if kisa:
        A.kapsul('kol_ust', (x, 54.6, 0), (x, 45.6, 0), ust_r[0], ust_r[1], ust, ka, seg=14, halka_sayi=5)
        ym = manset_y or 45.4
        if manset:
            A.loft('manset', [A.dikey(ym - 1.9, ust_r[1] * 0.85, ust_r[1] * 0.85, x, 0), A.dikey(ym - 1.3, ust_r[1] * manset_r + 0.3, ust_r[1] * manset_r + 0.3, x, 0),
                              A.dikey(ym + 0.2, ust_r[1] * manset_r + 0.5, ust_r[1] * manset_r + 0.5, x, 0),
                              A.dikey(ym + 1.5, ust_r[1] * manset_r + 0.3, ust_r[1] * manset_r + 0.3, x, 0),
                              A.dikey(ym + 2.1, ust_r[1] * 0.95, ust_r[1] * 0.95, x, 0)], manset, ka, seg=16)
        A.kapsul('on_kol', (x, 45.0, 0), (x, 37.2, 0.1), on_r[0], on_r[1], ten, di, seg=12, halka_sayi=5)
    else:
        A.kapsul('kol_ust', (x, 54.6, 0), (x, 45.2, 0), ust_r[0], ust_r[1] * 0.99, ust, ka, seg=14, halka_sayi=5)
        A.kapsul('on_kol_k', (x, 45.0, 0), (x, bilek_y + 0.4, 0.1), ust_r[1] * 0.98, on_r[1] + 0.75, ust, di, seg=14, halka_sayi=5)
        A.kapsul('on_kol', (x, bilek_y + 1.5, 0.05), (x, 36.9, 0.1), on_r[1] - 0.05, on_r[1] - 0.15, ten, di, seg=10, halka_sayi=4)
        if manset:
            my = manset_y or bilek_y
            r_ = on_r[1] + 0.75
            A.loft('manset', [A.dikey(my - manset_kalin / 2, r_ - 0.5, r_ - 0.5, x, 0), A.dikey(my - manset_kalin / 2 + 0.35, r_ * manset_r, r_ * manset_r, x, 0),
                              A.dikey(my + manset_kalin / 2 - 0.35, r_ * manset_r, r_ * manset_r, x, 0), A.dikey(my + manset_kalin / 2, r_ - 0.3, r_ - 0.3, x, 0)],
                   manset, di, seg=16)


# ---------------------------------------------------------------- saç kabuğu
def sac_kabuk(ad, B, mat, y_ust, alt_fn, kalin_fn, na=48, ny=9, cz_fn=None, oluk=0.0, oluk_f=14, alt_ic=0.5, gom=0.0, eklem='bas', incel=0.5, **kw):
    """Çift yüzlü saç kabuğu (kafatasını saran, alt kenarı azimuta göre değişen). a=0 ön (+Z), a=pi/2 +X, a=pi arka.
    alt_fn(a) -> alt kenar y, kalin_fn(y, a) -> kafa yüzeyinden dışa kalınlık, cz_fn(y) -> z kayması (uzun saçta arkaya).
    oluk: tutam çizgisi genliği (azimutta sinüs)."""
    bm = bmesh.new()
    cyb = B['cy'] - 0.74 * B['ry']

    def nokta(a, y, k):
        yc = max(y, cyb)
        rx, rz, cz = bas_halka(B, yc)
        rx, rz = max(rx, B['rx'] * 0.62), max(rz, B['rz'] * 0.62)
        if y > B['cy'] + 0.6 * B['ry']:
            pass
        dz = cz_fn(y) if cz_fn else 0.0
        o = oluk * math.sin(a * oluk_f) if k > 0.5 else 0.0
        return A.G(Vector((math.sin(a) * (rx + k + o), y, cz + dz + math.cos(a) * (rz + k + o))))
    dik, dis = [], []
    for i in range(na):
        a = 2 * math.pi * i / na
        yl = alt_fn(a)
        s_d, s_i = [], []
        for j in range(ny):
            t = j / (ny - 1)
            y = y_ust - (y_ust - yl) * t
            ka = kalin_fn(y, a) * (incel + (1 - incel) * sstep(0.0, 3.4, y - yl))
            if j == 0:
                y -= 0.0
            s_d.append(nokta(a, y, ka))
            s_i.append(nokta(a, y, -alt_ic))
        dis.append(s_d)
        dik.append(s_i)
    vd = [[bm.verts.new(p) for p in s] for s in dis]
    vi = [[bm.verts.new(p) for p in s] for s in dik]
    for i in range(na):
        k = (i + 1) % na
        for j in range(ny - 1):
            bm.faces.new((vd[i][j], vd[k][j], vd[k][j + 1], vd[i][j + 1]))
            bm.faces.new((vi[k][j], vi[i][j], vi[i][j + 1], vi[k][j + 1]))
        bm.faces.new((vd[i][ny - 1], vd[k][ny - 1], vi[k][ny - 1], vi[i][ny - 1]))
    ust = bm.verts.new(A.G(Vector((0, y_ust + 0.0, bas_halka(B, y_ust)[2] + 0.0))))
    ust_i = bm.verts.new(A.G(Vector((0, y_ust - 0.2, bas_halka(B, y_ust)[2]))))
    for i in range(na):
        k = (i + 1) % na
        bm.faces.new((vd[i][0], vd[k][0], ust))
        bm.faces.new((vi[k][0], vi[i][0], ust_i))
    return A._nesne(ad, bm, mat, eklem, **kw)


# ---------------------------------------------------------------- yassı kabuklar
def levha_kabuk(ad, mat, eklem, rings, kalin, na=28, ozel=False, **kw):
    """Dönel yüzey: rings=[(y, rx, rz, cx, cz), ...] dikey halkalar; iki yüzlü (dış ve kalın kadar içte)."""
    return A.loft(ad, [A.dikey(y, rx, rz, cx, cz, 2.4) for y, rx, rz, cx, cz in rings], mat, eklem, seg=na, ozel=ozel, **kw)


def siperlik(ad, mat, eklem, c, Rx, Rz, kalin, yfn, rn=(0.0, 0.25, 0.5, 0.72, 0.88, 0.97), na=36, ozel=False, **kw):
    """Disk gibi siperlik/kenar (şapka kenarı): merkez c (oyun), yarıçaplar Rx Rz, kalınlık, yfn(rn, th) -> dikey sapma (th=0 ön +Z, pi/2 +X).
    Kenar yuvarlatılmış, içte merkeze yelpaze."""
    bm = bmesh.new()

    def P(r, th, dy):
        return A.G(Vector((c[0] + math.sin(th) * Rx * r, c[1] + yfn(r, th) + dy, c[2] + math.cos(th) * Rz * r)))
    ust = [[bm.verts.new(P(r, 2 * math.pi * i / na, kalin / 2)) for i in range(na)] for r in rn if r > 0]
    alt = [[bm.verts.new(P(r, 2 * math.pi * i / na, -kalin / 2)) for i in range(na)] for r in rn if r > 0]
    kenar = [bm.verts.new(P(1.0, 2 * math.pi * i / na, 0.0)) for i in range(na)]
    mu = bm.verts.new(P(0, 0, kalin / 2))
    ma = bm.verts.new(P(0, 0, -kalin / 2))
    for i in range(na):
        k = (i + 1) % na
        bm.faces.new((ust[0][i], ust[0][k], mu))
        bm.faces.new((alt[0][k], alt[0][i], ma))
        for j in range(len(ust) - 1):
            bm.faces.new((ust[j][i], ust[j][k], ust[j + 1][k], ust[j + 1][i]))
            bm.faces.new((alt[j][k], alt[j][i], alt[j + 1][i], alt[j + 1][k]))
        bm.faces.new((ust[-1][i], ust[-1][k], kenar[k], kenar[i]))
        bm.faces.new((alt[-1][k], alt[-1][i], kenar[i], kenar[k]))
    return A._nesne(ad, bm, mat, eklem, ozel=ozel, **kw)


def yay_levha(ad, mat, eklem, a0, a1, yler, rx_f, rz_f, kalin, cz=0.0, na=14, ozel=False, **kw):
    """Silindirik yay levhası (pelerin): a0..a1 azimut (a=0 ön +Z, pi arka); yler: dikey örnekler [y...]; rx_f(y) rz_f(y): yarıçap;
    iki yüzlü, kalın kalınlıkta."""
    bm = bmesh.new()
    d_, i_ = [], []
    for j, y in enumerate(yler):
        rd, ri = [], []
        for i in range(na + 1):
            a = a0 + (a1 - a0) * i / na
            p = Vector((math.sin(a) * rx_f(y), y, cz + math.cos(a) * rz_f(y)))
            n = Vector((math.sin(a) / max(rx_f(y), 1e-3), 0, math.cos(a) / max(rz_f(y), 1e-3))).normalized()
            rd.append(bm.verts.new(A.G(p + n * kalin / 2)))
            ri.append(bm.verts.new(A.G(p - n * kalin / 2)))
        d_.append(rd)
        i_.append(ri)
    for j in range(len(yler) - 1):
        for i in range(na):
            bm.faces.new((d_[j][i], d_[j][i + 1], d_[j + 1][i + 1], d_[j + 1][i]))
            bm.faces.new((i_[j][i + 1], i_[j][i], i_[j + 1][i], i_[j + 1][i + 1]))
    for i in range(na):
        bm.faces.new((d_[0][i + 1], d_[0][i], i_[0][i], i_[0][i + 1]))
        bm.faces.new((d_[-1][i], d_[-1][i + 1], i_[-1][i + 1], i_[-1][i]))
    for j in range(len(yler) - 1):
        for i in (0, na):
            bm.faces.new((d_[j][i], d_[j + 1][i], i_[j + 1][i], i_[j][i]) if i == 0 else (d_[j + 1][i], d_[j][i], i_[j][i], i_[j + 1][i]))
    return A._nesne(ad, bm, mat, eklem, ozel=ozel, **kw)


def kalp(ad, c, s, mat, eklem, z_fn=None, don=None, **kw):
    """Küçük kalp: iki yuvarlak + aşağı bakan elmas. c oyun konumu (z yüzeyde)."""
    c = Vector(c)
    parcalar = [A.kure(ad, c + Vector((-0.95 * s, 0.55 * s, 0)), (1.15 * s, 1.15 * s, 0.55 * s), mat, eklem, seg=8, halka_sayi=5, kontur=False, **kw),
                A.kure(ad, c + Vector((0.95 * s, 0.55 * s, 0)), (1.15 * s, 1.15 * s, 0.55 * s), mat, eklem, seg=8, halka_sayi=5, kontur=False, **kw),
                A.kutu(ad, c + Vector((0, -0.2 * s, 0)), (2.25 * s, 2.25 * s, 1.1 * s), mat, eklem, yr=0.25 * s, don=(0, 0, math.pi / 4), kontur=False, **kw)]
    return parcalar


# ---------------------------------------------------------------- karşılaştırma levhası
def levha(kod, pafta, w=1536):
    """Üstte MS paftasının 4 görünüşü (yalnız kırpma), altta 4 render; yan yana. Çıktı: SCR/<kod>/karsilastirma.png"""
    from PIL import Image
    k = os.path.join(SCR, kod)
    kok = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
    p = Image.open(os.path.join(kok, 'gorsel', 'hamblender', pafta + '.png')).convert('RGB')
    pw, ph = p.size
    hw = pw // 4
    h = 480
    top = [p.crop((i * hw, 90, (i + 1) * hw, ph - 40)).resize((hw, int(hw * (ph - 130) / hw)), Image.LANCZOS) for i in range(4)]
    ust = Image.new('RGB', (pw, top[0].height), (214, 214, 214))
    for i, t in enumerate(top):
        ust.paste(t, (i * hw, 0))
    adlar = ['on', 'yan', 'arka', 'uc4']
    alt_ = Image.new('RGB', (pw, ust.height), (214, 214, 214))
    rs = []
    for a in adlar:
        r = Image.open(os.path.join(k, f'r-{a}.png')).convert('RGBA')
        rs.append(r.crop(r.getbbox()) if r.getbbox() else r)
    sc = min(min((hw - 20) / r.width for r in rs), (ust.height - 20) / max(r.height for r in rs))
    for i, r in enumerate(rs):
        r = r.resize((int(r.width * sc), int(r.height * sc)), Image.LANCZOS)
        alt_.paste(r, (i * hw + (hw - r.width) // 2, ust.height - r.height - 10), r)
    out = Image.new('RGB', (pw, ust.height * 2), (214, 214, 214))
    out.paste(ust, (0, 0))
    out.paste(alt_, (0, ust.height))
    yol = os.path.join(k, 'karsilastirma.png')
    out.save(yol)
    return yol


def yuz_levha(kod, pafta, kutu_on, kutu_uc4, olcek=40, merkez_y=76.0, ornek=40):
    """Yüz yakın levhası: pafta ön baş | render ön baş | pafta 3/4 baş | render 3/4 baş. kutu_*: pafta üzerinde kırpma (x0,y0,x1,y1)
    (ön panel 0-384, 3/4 panel 1152-1536 piksel). Render yakın çekimi bu işlevden önce yuz_render() ile alınmış olmalı."""
    from PIL import Image
    k = os.path.join(SCR, kod)
    kok = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
    p = Image.open(os.path.join(kok, 'gorsel', 'hamblender', pafta + '.png')).convert('RGB')
    H = 560
    def fit(im, w=None):
        r = H / im.height
        return im.resize((int(im.width * r), H), Image.LANCZOS)
    parcalar = [fit(p.crop(kutu_on))]
    r1 = Image.open(os.path.join(k, 'yuzr-on.png')).convert('RGBA')
    bg = Image.new('RGBA', r1.size, (214, 214, 214, 255)); bg.alpha_composite(r1)
    parcalar.append(fit(bg.convert('RGB')))
    parcalar.append(fit(p.crop(kutu_uc4)))
    r2 = Image.open(os.path.join(k, 'yuzr-uc4.png')).convert('RGBA')
    bg2 = Image.new('RGBA', r2.size, (214, 214, 214, 255)); bg2.alpha_composite(r2)
    parcalar.append(fit(bg2.convert('RGB')))
    W = sum(x.width for x in parcalar)
    out = Image.new('RGB', (W, H), (214, 214, 214))
    x = 0
    for x_ in parcalar:
        out.paste(x_, (x, 0)); x += x_.width
    yol = os.path.join(k, 'yuz.png')
    out.save(yol)
    return yol


def yuz_render(kod, merkez=(0, 0, 77), olcek=44, ornek=40):
    """Baş yakın çekim render'ı (ön ve 3/4): scratch/<kod>/yuzr-on.png, yuzr-uc4.png."""
    k = os.path.join(SCR, kod)
    os.makedirs(k, exist_ok=True)
    A.render_gorunumler(os.path.join(k, 'yuzr'), {'on': (0, -1, 0), 'uc4': (-1, -1, 0.25)}, 640, 640, olcek, merkez, ornek)
