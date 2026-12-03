"""MS10-MS13 (fanatik, silsen, sercin, bot) betiklerinin paylaştığı yardımcılar (yalnız bu dört betik içindir).
avci_ortak.py'ye dokunmaz; onun üstüne kurulur. Kinkin pilotundaki baş/yüz/el kurucularının parametreli kopyası.
Konumlar OYUN koordinatıdır (x yan, y yukarı, +z ön)."""
import math

import bmesh
import bpy
from mathutils import Vector

import avci_ortak as A


def eklem_listesi(kalca=32, omuz=(14, 56), bas=(0, 60, 2), dirsek_y=45, el_y=36, bacak_x=7, diz_y=15.5, bilek_y=4):
    ox, oy = omuz
    L = [('kok', None, (0, 0, 0)), ('kalca', 'kok', (0, kalca, 0)), ('govde', 'kalca', (0, kalca, 0)), ('bas', 'govde', bas)]
    for ad, s in (('Sag', 1), ('Sol', -1)):
        L += [('omuz' + ad, 'govde', (s * ox, oy, 0)), ('kol' + ad, 'omuz' + ad, (s * ox, oy, 0)),
              ('dirsek' + ad, 'kol' + ad, (s * ox, dirsek_y, 0)), ('el' + ad, 'dirsek' + ad, (s * ox, el_y, 0))]
    for ad, s in (('Sag', 1), ('Sol', -1)):
        L += [('bacak' + ad, 'kalca', (s * bacak_x, kalca, 0)), ('diz' + ad, 'bacak' + ad, (s * bacak_x, diz_y, 0)),
              ('bilek' + ad, 'diz' + ad, (s * bacak_x, bilek_y, 0))]
    return L


def ip(liste, y):
    if y <= liste[0][0]:
        return liste[0][1:]
    for i in range(len(liste) - 1):
        a, b = liste[i], liste[i + 1]
        if y <= b[0]:
            t = (y - a[0]) / (b[0] - a[0])
            return tuple(a[j] + (b[j] - a[j]) * t for j in range(1, len(a)))
    return liste[-1][1:]


class Bas:
    """Kafatası elipsoidi ve yüzeye oturan yüz yardımcıları."""
    def __init__(self, rx, ry, rz, cy, cz, jaw=0.24, jaw_pay=0.12):
        self.rx, self.ry, self.rz, self.cy, self.cz, self.jaw, self.jp = rx, ry, rz, cy, cz, jaw, jaw_pay

    def halka(self, y):
        v = max(-0.999, min(0.999, (y - self.cy) / self.ry))
        s = math.sqrt(1 - v * v)
        d = max(0.0, min(1.0, (-v - self.jp) / (1 - self.jp)))
        jaw = 1 - self.jaw * d * d * (3 - 2 * d)
        return self.rx * s * jaw, self.rz * s, self.cz + 0.07 * self.rz * max(0.0, -v)

    def z(self, x, y, kay=0.0):
        rx, rz, cz = self.halka(y)
        q = min(abs(x) / rx, 0.97)
        return cz + rz * math.sqrt(1 - q * q) + kay


def uc_yuvarla(r0):
    def f(t):
        e = min(1.0, math.sqrt(max(0.0, t) / 0.12 + 1e-6), math.sqrt(max(0.0, 1 - t) / 0.12 + 1e-6))
        return r0 * (1 - 0.22 * t) * max(e, 0.15)
    return f


def kafa_kur(B, boyun=(55.5, 66.0), boyun_r=4.0, kulak_y=None, kulak_x=None, kulak_boy=1.0):
    N = 13
    hl = []
    for i in range(N + 1):
        v = -math.cos(math.pi * i / N)
        y = B.cy + B.ry * v
        rx, rz, cz = B.halka(y)
        hl.append(A.dikey(y, rx, rz, 0, cz, 2.0))
    A.loft('kafa', hl, 'ten', 'bas', seg=24, kapak=(False, False))
    A.loft('boyun', [A.dikey(boyun[0], boyun_r, boyun_r - 0.1, 0, 1.5), A.dikey((boyun[0] + boyun[1]) / 2, boyun_r - 0.1, boyun_r - 0.2, 0, 1.7),
                     A.dikey(boyun[1], boyun_r, boyun_r - 0.1, 0, 2.0)], 'ten', 'bas', seg=14, kontur=False)
    ky = B.cy - 1.3 if kulak_y is None else kulak_y
    kx = B.rx * 1.0 if kulak_x is None else kulak_x
    s = B.rx / 13.0 * kulak_boy
    for yon in (-1, 1):
        A.kure('kulak', (yon * kx, ky, B.cz - 0.3), (1.7 * s, 3.1 * s, 2.5 * s), 'ten', 'bas', don=(0, 0, yon * 0.12), seg=10, halka_sayi=7)
        A.kure('kulak_ic', (yon * (kx + 0.6 * s), ky - 0.1, B.cz), (0.9 * s, 1.9 * s, 1.4 * s), 'ten', 'bas', seg=8, halka_sayi=5, kontur=False)


def yuz_kur(B, gx=6.0, gdy=-1.3, goz=(2.7, 3.4), goz_don=0.4, kas=None, kas_r=1.35, burun=True, agiz=None, agiz_r=0.4, kas_mat='kas',
            iris='goz_iris', parilti=True):
    """kas: yol [(|x|, y), ...] yarım (sağ) yan; agiz: (x,y) yolu. Gözler goz_sag/goz_sol özel düğüm."""
    s = B.rx / 13.0
    gy = B.cy + gdy
    if kas is None:
        kas = [(2.6 * s, gy + 4.6 * s), (5.8 * s, gy + 6.0 * s), (9.3 * s, gy + 6.0 * s)]
    for yon in (-1, 1):
        A.tup('kas', [(yon * x, y, B.z(yon * x, y, 0.45)) for x, y in kas], uc_yuvarla(kas_r), kas_mat, 'bas', yan=(1, 0, 0), yassi=0.6,
              n=7, kenar=7, kontur=False)
    if burun:
        A.kure('burun', (0, B.cy - 4.2 * s, B.z(0, B.cy - 4.2 * s, 0.35)), (1.4 * s, 1.15 * s, 1.35 * s), 'ten', 'bas', seg=10, halka_sayi=7, kontur=False)
    if agiz is None:
        agiz = [(-2.9 * s, B.cy - 7.2 * s), (-1.4 * s, B.cy - 8.3 * s), (0.2 * s, B.cy - 8.6 * s), (1.9 * s, B.cy - 8.1 * s), (3.4 * s, B.cy - 6.7 * s)]
    A.tup('agiz', [(x, y, B.z(x, y, 0.2)) for x, y in agiz], uc_yuvarla(agiz_r), 'agiz', 'bas', yan=(0, 1, 0), n=9, kenar=6, kontur=False)
    for yon in (1, -1):
        x, y = yon * gx, gy
        z = B.z(x, y) - 0.8
        c = Vector((x, y, z))
        don = (0, yon * goz_don, 0)
        Rm = A._don(don)
        par = []

        def parca(ad, ofs, r, mat, sg=8, hs=6):
            p = c + Rm @ Vector(ofs)
            par.append(A.kure(ad, p, r, mat, 'bas', don=don, ozel=True, seg=sg, halka_sayi=hs))
        gw, gh = goz
        parca('beyaz', (0, 0, 0), (gw, gh, 1.5), 'goz_beyaz', 10, 7)
        parca('iris', (yon * 0.1, -0.1, 0.35), (gw * 0.95, gh * 0.95, 1.2), iris)
        parca('bebek', (yon * 0.15, -0.15, 0.8), (gw * 0.56, gh * 0.57, 1.0), 'goz_bebek')
        if parilti:
            parca('parilti', (-yon * 0.2 + 0.6, gh * 0.35, 1.5), (0.8, 0.9, 0.5), 'goz_beyaz')
        A.ozel_birlestir(par, 'goz_sag' if yon > 0 else 'goz_sol', (x, y, z))


def el_kur(yon, X, el_y, ad_el, ten='ten', olcek=1.0):
    """Kinkin eli: avuç + dört parmak + başparmak; el eklemi y=el_y (avuç merkezi eklemin ~2.4 altında)."""
    d = el_y - 36.0 + 0.0                                 # Kinkin el eklemi y=36'ya göre kaydırma
    k = olcek
    A.kutu('avuc', (X, 33.4 + d, 0.4), (3.5 * k, 5.2 * k, 5.8 * k), ten, ad_el, yr=1.3)
    for z, boy, r, kiv in [(-1.9, 4.4, 0.95, 0.9), (-0.65, 5.2, 1.0, 1.0), (0.65, 5.4, 1.0, 1.0), (1.9, 4.8, 0.95, 0.9)]:
        zc = 0.4 + z * k
        y0 = 31.4 + d
        boy *= k
        nok = [(X, y0, zc), (X - yon * 0.2 * kiv, y0 - boy * 0.45, zc + 0.12), (X - yon * 0.9 * kiv, y0 - boy * 0.86, zc + 0.42),
               (X - yon * 1.7 * kiv, y0 - boy * 1.0 + 0.4, zc + 0.8)]
        A.tup('parmak', nok, uc_yuvarla(r * k), ten, ad_el, yan=(0, 0, 1), n=4, kenar=5, kontur=False)
    A.tup('bas_parmak', [(X - yon * 0.2, 35.0 + d, 3.1 * k), (X - yon * 0.9, 33.4 + d, 4.6 * k), (X - yon * 1.2, 31.4 + d, 5.5 * k)], uc_yuvarla(1.25 * k),
          ten, ad_el, yan=(1, 0, 0), n=4, kenar=5, kontur=False)
    A.kure('bas_parmak_tab', (X - yon * 0.1, 35.3 + d, 2.6 * k), (1.7 * k, 1.7 * k, 1.9 * k), ten, ad_el, seg=8, halka_sayi=5, kontur=False)


def kupu(ad, HC, HR, e_fn, NA=24, NR=7, eklem='bas', mat='sac', alt_ic=0.88, alt_asagi=7):
    """Saç kubbesi: (az, el) ızgarası; alt sınırı e_fn(az) (derece) izler, kenar içe kıvrılıp gömülür. Dönüş nesne."""
    bm = bmesh.new()
    satir = [[] for _ in range(NR + 1)]
    for i in range(NA):
        az = 2 * math.pi * i / NA
        e0 = e_fn(az)
        for j in range(NR + 1):
            el = math.radians(e0 + (90 - e0) * (j / (NR - 1)) if j < NR else 90)
            k = 1.0
            if j == 0:
                el -= math.radians(alt_asagi)
                k = alt_ic
            satir[j].append(HC + Vector((math.sin(az) * math.cos(el) * HR[0] * k, math.sin(el) * HR[1] * (1 if j else 0.94) * k,
                                         math.cos(az) * math.cos(el) * HR[2] * k)))
    ust = bm.verts.new(A.G(HC + Vector((0, HR[1], 0))))
    vs = [[bm.verts.new(A.G(p)) for p in r] for r in satir[:NR]]
    for j in range(NR - 1):
        for i in range(NA):
            bm.faces.new((vs[j][i], vs[j][(i + 1) % NA], vs[j + 1][(i + 1) % NA], vs[j + 1][i]))
    for i in range(NA):
        bm.faces.new((vs[NR - 1][i], vs[NR - 1][(i + 1) % NA], ust))
    alt = bm.verts.new(A.G(HC - Vector((0, 4.0, 0))))
    for i in range(NA):
        bm.faces.new((vs[0][(i + 1) % NA], vs[0][i], alt))
    return A._nesne(ad, bm, mat, eklem)


def olc_yaz(ad, bayrak_glb, n_kostum_pre=('kostum',)):
    n = A.ucgen_say(n_kostum_pre)
    print(ad, 'ÜÇGEN (kostüm eklentileri hariç):', n, ' hepsi:', A.ucgen_say())
    return n


def sivri(r0, uc=0.12, ust=0.15):
    """Saç tutamı yarıçap işlevi: tabanda kalın, ucu sivrice (uc: uçtaki kalan oran)."""
    return lambda t: r0 * (1 - (1 - uc) * t ** 1.5) * (1 + 0.15 * math.sin(math.pi * t)) + ust


def tutam(HC, HR, ad, az, el, boy, en, ca=0.0, ce=0.0, g=0.0, ha=0.0, he=0.0, gom=0.8, yassi=0.92, genis=1.0, out=0.6, n=5, kenar=7,
          rf=None, mat='sac', eklem='bas'):
    """Kinkin tutamının kopyası: kubbe yüzeyinde az/el noktasından çıkan, akışlı ve sarkık tutam (HC merkez, HR yarıçaplar)."""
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
    return A.tup(ad, nok, rf or sivri(en), mat, eklem, yan=ea, yassi=yassi, genis=genis, n=n, kenar=kenar)


def isik_olcek(f):
    """Render önizlemesi için ana ışık enerjilerini f ile çarpar (beyaz giysi patlamasın). render_gorunumler'den önce çağır."""
    eski = A._isik

    def yeni(sc, ad, enerji, *a, **k):
        try:
            sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.1 * f
        except Exception:
            pass
        return eski(sc, ad, enerji * f, *a, **k)
    A._isik = yeni
