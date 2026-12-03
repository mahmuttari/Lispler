"""MS02-MS05 (Veryi, Kornet, Marli, Kenit) betiklerinin ortak yardımcıları. avci_ortak.py'ye DOKUNMAZ; onu ve avci_kinkin.py'yi içe aktarır.
Burada: baş ölçekleme (boyun/baş oranını paftaya yaklaştırır), halka (torus), bulut tomurcuğu, tavan (jenerik) bacak ve kol, sac kütlesi,
karşılaştırma levhası. Eklem/ölçü/malzeme sözleşmesi avci_ortak.py başlığındaki gibidir."""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import avci_ortak as A  # noqa: E402
import avci_kinkin as K  # noqa: E402

SCR = os.environ.get('AVCI_SCRATCH_KOK', '/tmp/claude-0/-home-user/814d5ae9-595f-526b-863f-b830bf5007a1/scratchpad/avci3d')


def olcekle(eklem, s, pivot):
    """Eklem altındaki ağları (ve göz düğümlerini) oyun koordinatı 'pivot' çevresinde s kat büyütür/küçültür (bitir()'den önce)."""
    P = A.G(*pivot)
    M4 = Matrix.Translation(P) @ Matrix.Scale(s, 4) @ Matrix.Translation(-P)
    hedef = [o for o, _ in A._parca[eklem]] + [o for o in A._ozel if o.parent == A._eklem[eklem]]
    for o in hedef:
        o.data.transform(M4)
        if '_merkez' in o:
            m = Vector(o['_merkez'])
            o['_merkez'] = list(Vector(pivot) + (m - Vector(pivot)) * s)


def halka(ad, c, Rx, Ry, r, mat, eklem, don=None, seg=24, kes=7, **kw):
    """Simit (torus): merkez c (oyun), yarıçaplar Rx (yan) Ry (yukarı), tüp yarıçapı r; ekseni oyun +Z (öne bakar)."""
    bm = bmesh.new()
    sat = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        ring = []
        for k in range(kes):
            b = 2 * math.pi * k / kes
            rad = 1 + (r * math.cos(b)) / max(Rx, Ry) * 1.0
            x = (Rx + r * math.cos(b)) * math.cos(a)
            y = (Ry + r * math.cos(b)) * math.sin(a)
            z = r * math.sin(b)
            ring.append(bm.verts.new((0, 0, 0)))
            ring[-1].co = (x, y, z)
        sat.append(ring)
    for i in range(seg):
        for k in range(kes):
            bm.faces.new((sat[i][k], sat[(i + 1) % seg][k], sat[(i + 1) % seg][(k + 1) % kes], sat[i][(k + 1) % kes]))
    R = A._don(don)
    c = Vector(c)
    for v in bm.verts:
        v.co = A.G(R @ Vector(v.co) + c)
    return A._nesne(ad, bm, mat, eklem, **kw)


def bacak_gen(yon, hip=32.0, diz=15.5, X=7.0, pant='pant', bot='bot', pr=(6.1, 5.5), cep=True, bag=None, konc_ust=12.0, ayak_boy=1.0, pac=True):
    """Genel bacak: uyluk + baldır + paça + bot (konç, ayak, taban). bag: bağcık malzemesi adı (verilirse çapraz bağcık)."""
    ad = lambda n: A.yan_ad(n, yon)
    X = yon * X
    A.kapsul('uyluk', (X, hip - 1.4, 0.3), (X, diz, 0.3), pr[0], pr[1], pant, ad('bacak'), genis=1.04, seg=14, halka_sayi=5)
    if cep:
        A.kutu('cep', (X + yon * 6.0, diz + 5.1, 0.8), (3.2, 9.8, 8.8), pant, ad('bacak'), yr=1.2, don=(0, 0, yon * 0.06), kontur=False)
        A.kutu('cep_kapak', (X + yon * 6.2, diz + 9.5, 0.8), (3.6, 3.2, 9.2), pant, ad('bacak'), yr=1.0, kontur=False)
        A.kure('cep_dugme', (X + yon * 8.0, diz + 8.7, 0.8), 0.6, 'toka', ad('bacak'), seg=8, halka_sayi=5, kontur=False)
    A.kapsul('baldir', (X, diz, 0.3), (X, 9.6, 0.4), pr[1], 5.8, pant, ad('diz'), genis=1.03, seg=14, halka_sayi=5)
    if pac:
        A.kure('pac', (X, 10.4, 0.5), (6.3, 2.1, 6.4), pant, ad('diz'), seg=16, halka_sayi=7)
    A.loft('konc', [A.dikey(3.8, 5.2, 5.4, X, 0.5, 2.6), A.dikey(5.0, 5.4, 5.6, X, 0.5, 2.6), A.dikey(9.0, 5.4, 5.6, X, 0.5, 2.6),
                    A.dikey(konc_ust, 5.7, 5.9, X, 0.5, 2.6)], bot, ad('diz'), seg=14, kapak=(False, True))
    A.loft('konc_ust', [A.dikey(konc_ust - 0.6, 5.7, 5.9, X, 0.5, 2.6), A.dikey(konc_ust + 0.2, 6.05, 6.25, X, 0.5, 2.6),
                        A.dikey(konc_ust + 0.7, 5.8, 6.0, X, 0.5, 2.6)], bot, ad('diz'), seg=14, kontur=False, kapak=(False, False))
    if bag:
        for y in (7.0, 9.2):
            for s in (1, -1):
                A.tup('bag', [(X - 2.3, y - s * 0.8, 6.15), (X, y, 6.35), (X + 2.3, y + s * 0.8, 6.15)], lambda t: 0.42, bag, ad('diz'),
                      yan=(0, 1, 0), n=4, kenar=5, kontur=False)
        A.kure('bag_dugum', (X, 11.0, 6.1), 0.55, bag, ad('diz'), seg=6, halka_sayi=4, kontur=False)
    z_h = [(-6.2, 4.2, 4.8, 3.9), (-3.5, 4.4, 5.9, 4.3), (1.0, 4.3, 6.2, 4.1), (6.0, 3.7, 6.2, 3.6), (10.0, 3.1, 5.4, 3.0),
           (12.4, 2.6, 3.8, 2.4), (13.4, 2.4, 2.0, 1.5)]
    A.loft('ayak', [A.ileri(z * ayak_boy, rx, ry, X, cy, 2.8) for z, cy, rx, ry in z_h], bot, ad('bilek'), seg=14)
    A.kutu('taban', (X, 1.2, 3.6), (12.6, 2.6, 20.6), 'taban', ad('bilek'), yr=1.1, kontur=False)


def kol_gen(yon, ust='ust', manset='ust_acik', on='ten', el='ten', Xk=15.0, y0=54.6, y1=45.4, r0=5.1, r1=4.9, ym=45.4, mr=5.8, yon_kol=45.0, ye=37.2,
            ro=3.95, re=3.15, ay=33.4, parmak=True):
    """Üst kol + kıvrık kol ağzı + ön kol + el (Kinkin biçimi, malzemeler seçilebilir)."""
    X = yon * Xk
    ad = lambda n: A.yan_ad(n, yon)
    A.kapsul('kol_ust', (X, y0, 0), (X, y1, 0), r0, r1, ust, ad('kol'), seg=14, halka_sayi=5)
    if manset:
        A.loft('manset', [A.dikey(ym - 1.9, mr - 1.7, mr - 1.7, X, 0), A.dikey(ym - 1.4, mr - 0.4, mr - 0.4, X, 0), A.dikey(ym, mr, mr, X, 0),
                          A.dikey(ym + 1.5, mr - 0.2, mr - 0.2, X, 0), A.dikey(ym + 2.1, mr - 0.9, mr - 0.9, X, 0)], manset, ad('kol'), seg=16)
    A.kapsul('on_kol', (X, yon_kol, 0), (X, ye, 0.1), ro, re, on, ad('dirsek'), seg=12, halka_sayi=5)
    A.kutu('avuc', (X, ay, 0.4), (3.5, 5.2, 5.8), el, ad('el'), yr=1.3)
    if parmak:
        for z, boy, r, kiv in K.parmak_ayarlari(yon):
            zc = 0.4 + z
            nok = [(X, ay - 2.0, zc), (X - yon * 0.2 * kiv, ay - 2.0 - boy * 0.45, zc + 0.12), (X - yon * 0.9 * kiv, ay - 2.0 - boy * 0.86, zc + 0.42),
                   (X - yon * 1.7 * kiv, ay - 2.0 - boy * 1.0 + 0.4, zc + 0.8)]
            A.tup('parmak', nok, K.uc_yuvarla(r), el, ad('el'), yan=(0, 0, 1), n=4, kenar=5, kontur=False)
        A.tup('bas_parmak', [(X - yon * 0.2, ay + 1.6, 3.1), (X - yon * 0.9, ay, 4.6), (X - yon * 1.2, ay - 2.0, 5.5)], K.uc_yuvarla(1.25), el,
              ad('el'), yan=(1, 0, 0), n=4, kenar=5, kontur=False)
        A.kure('bas_parmak_tab', (X - yon * 0.1, ay + 1.9, 2.6), (1.7, 1.7, 1.9), el, ad('el'), seg=8, halka_sayi=5, kontur=False)


def ceket_govde(ust='ust', yaka='ust_acik', ic='ic', cep_y=(52.5, 50.6), cep_x=6.9, cep_b=(6.8, 6.6), seritli=True, alt_cep=None, kese=True, gogus=True):
    """Ceket/gömlek gövdesi (Veryi ve Marli): ceket loft'u, yaka kanatları, iç tişört, ön şerit ve düğmeler, göğüs cepleri, kemer, keseler."""
    A.loft('govde_ust', [A.dikey(y, rx, rz, 0, cz, 2.6) for y, rx, rz, cz in K.GOVDE], ust, 'govde', seg=20)
    for yon in (-1, 1):
        A.kutu('yaka', (yon * 4.9, 59.4, 5.3), (6.8, 3.0, 4.6), yaka, 'govde', yr=1.0, don=(0.28, -yon * 0.38, -yon * 0.5), kontur=False)
    A.kutu('yaka_arka', (0, 59.3, -5.0), (12.5, 3.2, 4.2), yaka, 'govde', yr=1.0, kontur=False)
    A.kutu('ic_tisort', (0, 58.2, 5.6), (4.8, 3.0, 1.6), ic, 'govde', yr=0.6, kontur=False)
    if seritli:
        A.kutu('serit', (0, 47.0, K.govde_z(0, 47.0) + 0.3), (3.2, 20.0, 1.0), 'serit', 'govde', yr=0.4, kontur=False)
        for y in (55.0, 50.5, 46.0, 41.5, 37.0):
            A.kure('dugme', (0, y, K.govde_z(0, y) + 0.9), (0.85, 0.85, 0.55), 'toka', 'govde', seg=6, halka_sayi=4, kontur=False)
    for yon in ((-1, 1) if gogus else ()):
        x = yon * cep_x
        y = cep_y[0] - 6.0
        A.kutu('goguscep', (x, y, K.govde_z(x, y) + 0.5), (cep_b[0], cep_b[1], 1.5), ust, 'govde', yr=0.5, kontur=False)
        A.kutu('gogus_kapak', (x, y + 2.8, K.govde_z(x, y + 2.8) + 0.8), (cep_b[0] + 0.4, 2.2, 1.8), yaka, 'govde', yr=0.5, kontur=False)
        A.kure('gogus_dugme', (x, y + 1.6, K.govde_z(x, y + 1.6) + 1.4), (0.6, 0.6, 0.4), 'toka', 'govde', seg=6, halka_sayi=4, kontur=False)
    for yon in (-1, 1):
        if alt_cep:
            ya = alt_cep
            A.kutu('altcep', (yon * 7.4, ya, K.govde_z(yon * 7.4, ya) + 0.6), (5.8, 6.0, 1.6), ust, 'govde', yr=0.5, kontur=False)
            A.kutu('altcep_kapak', (yon * 7.4, ya + 2.6, K.govde_z(yon * 7.4, ya + 2.6) + 0.9), (6.2, 2.0, 1.8), yaka, 'govde', yr=0.4, kontur=False)
    # kemer ve toka
    A.loft('kemer', [A.dikey(30.9, 12.0, 8.2, 0, 0.5, 3), A.dikey(31.5, 13.3, 9.0, 0, 0.5, 3), A.dikey(35.0, 13.3, 9.0, 0, 0.5, 3),
                     A.dikey(35.7, 12.2, 8.4, 0, 0.5, 3)], 'kemer', 'govde', seg=18, kontur=False)
    A.kutu('toka_dis', (0, 33.3, 9.9), (7.4, 5.6, 1.5), 'toka', 'govde', yr=0.7, kontur=False)
    A.kutu('toka_ic', (0, 33.3, 10.5), (4.4, 3.0, 1.5), 'kemer', 'govde', yr=0.4, kontur=False)
    if kese:
        for yon in (-1, 1):
            x = yon * 10.4
            A.kutu('kese', (x, 29.0, 7.6), (6.4, 6.6, 4.2), 'kemer', 'govde', yr=1.3, don=(0, yon * 0.2, 0))
            A.kutu('kese_kapak', (x, 31.2, 8.0), (6.8, 3.2, 4.5), 'kemer', 'govde', yr=1.0, don=(-0.1, yon * 0.2, 0), kontur=False)
            A.kure('kese_dugme', (x + yon * 0.1, 30.1, 10.3), 0.6, 'toka', 'govde', seg=8, halka_sayi=5, kontur=False)


def sac_kutlesi(HC=None, HR=None, NA=24, NR=7, alt_e0=(-26, 38.0, 36), hacim=None, voksel=0.8, hedef=1400, yumusat=(0.7, 5)):
    """K.sac_kur'un kütle bölümü: (az, el) ızgarasında kubbe + iri baloncuklar -> voksel heykel kütlesi. Dönüş: ilk indeks yerine yok."""
    HC = HC or K.HC
    HR = HR or K.HR
    ilk = len(A._parca['bas'])
    bm = bmesh.new()
    satir = [[] for _ in range(NR + 1)]
    for i in range(NA):
        az = 2 * math.pi * i / NA
        c = math.cos(az)
        e0 = alt_e0[0] + alt_e0[1] * (c ** 1.3 if c > 0 else 0) + (alt_e0[2] * c if c < 0 else 0)
        for j in range(NR + 1):
            el = math.radians(e0 + (90 - e0) * (j / (NR - 1)) if j < NR else 90)
            k = 1.0
            if j == 0:
                el -= math.radians(7)
                k = 0.88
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
    A._nesne('sac_kutle', bm, 'sac', 'bas')
    for (c, r) in (hacim or []):
        A.kure('hacim', c, r, 'sac', 'bas', seg=10, halka_sayi=7)
    A.kutle_birlestir('bas', ilk, 'sac_kutle', voksel=voksel, yumusat=yumusat, hedef_ucgen=hedef)


def tutam(*a, **k):
    return K.tutam(*a, **k)


# ---------------------------------------------------------------- karşılaştırma levhası
def levha(kod, pafta, w=1536):
    """Üstte MS paftasının 4 görünüşü, altta render'ın 4 görünüşü (r-on, r-yan, r-arka, r-uc4). PIL yalnız kırpma ve dizme için."""
    from PIL import Image
    dizin = os.path.join(SCR, kod)
    ust = Image.open(pafta).convert('RGB')
    pw = ust.width // 4
    parcalar = [Image.open(os.path.join(dizin, f'r-{ad}.png')).convert('RGBA') for ad in ('on', 'yan', 'arka', 'uc4')]
    h2 = ust.height
    alt = Image.new('RGB', (ust.width, h2), (232, 234, 238))
    for i, p in enumerate(parcalar):
        p = p.resize((pw, h2))
        bg = Image.new('RGB', p.size, (232, 234, 238))
        bg.paste(p, (0, 0), p)
        alt.paste(bg, (i * pw, 0))
    ust_h = ust.height
    cikti = Image.new('RGB', (ust.width, ust_h + h2))
    cikti.paste(ust, (0, 0))
    cikti.paste(alt, (0, ust_h))
    yol = os.path.join(dizin, 'karsilastirma.png')
    cikti.save(yol)
    return yol


def render4(klasor, ornek=None, olcek=136, z=41.0):
    """Paftanın hücre oranında (3:8) dört görünüş render'ı: <klasor>/r-<ad>.png"""
    os.makedirs(klasor, exist_ok=True)
    A.render_gorunumler(os.path.join(klasor, 'r'), None, 576, 1536, olcek, (0, 0, z), ornek or int(os.environ.get('AVCI_ORNEK', '32')))
