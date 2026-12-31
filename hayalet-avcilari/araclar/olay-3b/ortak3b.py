# OLY3: ülke olaylarındaki canlı ve eşyaların ortak 3B kurucuları. kil.py: SDF -> ağ; burada iskelet, göz, kulak, boya kısayolları.
from parcalar import *
from kil import glb
from sade import sade
KAT = {'mat': {'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .7}}, 'goz': {'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .15}}, 'isik': {'pbrMetallicRoughness': {}, 'extensions': {'KHR_materials_unlit': {}}}}
X_ = lambda P: np.abs(P[:, 0])
def tek(C, P): return np.tile(renk(C) if isinstance(C, str) else C, (len(P), 1))
def leke_(P, c, r, kes=.12):  # elips leke maskesi (x simetrik)
    q = (np.c_[X_(P), P[:, 1:]] - V(*c)) / V(*r); return yum(1 + kes, 1 - kes, np.linalg.norm(q, axis=1))
def goz(A, ham, x, y, r, iris='#2a1608', ak=None, z0=1.2, dugum='bas', kas=None, bak=(0, .1)):
    z = onz(ham, V(x), V(y), z0)[0]
    for s in (1, -1):
        c = V(s * x, y, z - r * .35)
        if ak: A.append(top(c, r, ak, nu=14, dugum=dugum, mat='goz')); A.append(top(c + V(-s * r * .1, r * bak[0], r * .42), r * .72, iris, nu=12, dugum=dugum, mat='goz'))
        else: A.append(top(c, r, iris, nu=14, dugum=dugum, mat='goz'))
        A.append(top(c + V(-r * .3, r * .42, r * (1.02 if ak else .8)), r * .24, '#ffffff', nu=8, dugum=dugum, mat='isik'))
        if kas: A.append(serit([(s * (x - r), y + r * 1.25 - r * .3 * kas[1], z + .004), (s * x, y + r * 1.55, z + .006), (s * (x + r), y + r * 1.25 + r * .3 * kas[1], z - r * .3)], [.004, r * .3, .003], [.004, r * .25, .003], (0, 0, 1), [kas[0]], 6, 6, dugum=dugum))
def kulak(A, tip, c, boy, C, ic=None, dugum='bas', yat=20, en=.45, don=0):
    c = V(*c); a = np.radians(yat); d = V(np.sin(a), np.cos(a), 0)
    if tip == 'yuvarlak': f = lambda p: smax(elips(c + d * boy * .5, (boy * .55, boy * .55, boy * .25), (0, don, 0))(p), -elips(c + d * boy * .5 + V(0, 0, boy * .2), (boy * .36, boy * .36, boy * .2), (0, don, 0))(p), boy * .08); icf = lambda P: yum(boy * .1, boy * .02, elips(c + d * boy * .5 + V(0, 0, boy * .2), (boy * .36, boy * .36, boy * .2), (0, don, 0))(P))
    else: g = boy * en; ey = -90 + yat * 0; f0 = birlik([elips(c + d * boy * .35, (g * .5, boy * .4, g * .3), (0, don, -yat)), kapsul(c + d * boy * .4, c + d * boy, g * .32, .006)], boy * .2); oy = elips(c + d * boy * .42 + V(0, 0, g * .3), (g * .3, boy * .42, g * .22), (0, don, -yat)); f = lambda p: smax(f0(p), -oy(p), boy * .05); icf = lambda P: yum(boy * .06, boy * .01, oy(P))
    m = boy * 1.3; k = yap(f, c - m, c + m, max(boy * .07, .007), lambda P, N: kar(tek(C, P), renk(ic) if ic else tek(C, P), icf(P) * (N[:, 2] > -.2)), dugum=dugum); A += [k, aynala(k)]
def govde_agi(gv, uz, ku, boya, lo, hi, h, k1=.05, k2=.03, guc=1.):
    """gv: [(kemik, sdf)], uz: [(kemik, sol taraf sdf)] iki yana aynalanır, ku: [(kemik, sdf)]"""
    ana = birlik([f for _, f in gv], k1); uf = birlik([f for _, f in uz], .02) if uz else None; kf = (lambda p: np.min([f(p) for _, f in ku], 0)) if ku else None
    def f(p):
        d = ana(p)
        if uf: d = smin(d, uf(np.c_[X_(p), p[:, 1:]]), k2)
        if kf: d = smin(d, kf(p), k2)
        return d
    yan = lambda g, s: lambda p: g(np.c_[X_(p), p[:, 1:]]) + 9 * (p[:, 0] * s < 0)
    ag_ = lambda P: agirlik(P, gv + [(a + '_' + y, yan(g, s)) for a, g in uz for s, y in ((1, 'L'), (-1, 'R'))] + ku, .018)
    return yap(f, lo, hi, h, boya, kemik=ag_, guc=guc), f
def dort(K):
    """Dört ayaklı. +z öne. K: g gövde elipsleri [(y,z,rx,ry,rz)], on/ar kalça (x,y,z), diz (öne kayma), r uzuv kalınlığı (üst,alt), ayak (rx,ry,rz,renk), boyun (y,z), boyn [(y,z,r)...], kafa [(y,z,rx,ry,rz)], kuyruk ([noktalar],[yarıçap]), boya(P,N), kboya(P,N), ek(A,isk,B,ham)"""
    isk = {}; B = lambda a, u, p, *e: isk.__setitem__(a, (u, tuple(map(float, p)), *e)); A = []; g = K['g']; om = K['on']; ka = K['ar']; r1, r2 = K['r']; ax, ay, az, ac = K['ayak']; dz = K.get('diz', (.01, -.02)); ey = ay * .8
    B('kok', None, (0, 0, 0)); B('govde', 'kok', (0, ka[1], 0)); B('bas', 'govde', (0, *K['boyun']))
    dg = {}
    for ad, alt, p, d in (('kol', 'onkol', om, dz[0]), ('bacak', 'baldir', ka, dz[1])):
        di = (p[0] * 1.02, p[1] * .52, p[2] + d); ba = (p[0] * 1.04, ay * 1.3, p[2]); dg[ad] = (p, di, ba)
        for s, y in ((1, 'L'), (-1, 'R')): B(f'{ad}_{y}', 'govde', (s * p[0], *p[1:])); B(f'{alt}_{y}', f'{ad}_{y}', (s * di[0], *di[1:]))
    uz = []
    for ad, alt in (('kol', 'onkol'), ('bacak', 'baldir')): p, di, ba = dg[ad]; q = r1 * (K.get('but', 1.25) if ad == 'bacak' else 1); uz += [(ad, kapsul(p, di, q, r2 * 1.15)), (alt, birlik([kapsul(di, ba, r2 * 1.1, r2), elips((ba[0], ey, ba[2] + az * .25), (ax, ay, az))], .012))]
    ku = []
    if 'kuyruk' in K:
        n, r = K['kuyruk']; eg = egri([(0, *q) for q in n], r, 15)
        for i in range(3): B(f'kuyruk{i + 1}', f'kuyruk{i}' if i else 'govde', eg[i * 5][0])
        ku = [(f'kuyruk{1 + i // 5}', kapsul(*x)) for i, x in enumerate(eg)]
    gv = [('govde', elips((0, y, z), (a, b, c))) for y, z, a, b, c in g]; af = [f for a, f in uz if a in ('onkol', 'baldir')]
    def boya(P, N): c = K['boya'](P, N); return kar(c, renk(ac), yum(ay * 2.1, ay * 1.7, P[:, 1])) if ac else c
    x = max(max(q[2] for q in g), max(om[0], ka[0]) + max(r1 * 1.3, ax)) + .04; zs = [q[1] - q[4] for q in g] + ([min(n_[1] for n_ in K['kuyruk'][0]) - max(K['kuyruk'][1])] if 'kuyruk' in K else []); ys = [q[0] + q[3] for q in g] + ([max(n_[0] for n_ in K['kuyruk'][0]) + max(K['kuyruk'][1])] if 'kuyruk' in K else [])
    p, f = govde_agi(gv, uz, ku, boya, (-x, -.01, min(zs + [ka[2] - .12]) - .04), (x, max(ys) + .04, max([q[1] + q[4] for q in g] + [om[2] + az * 1.4]) + .04), K.get('h', .0125), K.get('k1', .06), K.get('k2', .035)); A.append(p)
    bo = K.get('boyn', []); hf = [elips((0, y, z), (a, b, c)) for y, z, a, b, c in K['kafa']] + [kapsul((0, *bo[i][:2]), (0, *bo[i + 1][:2]), bo[i][2], bo[i + 1][2]) for i in range(len(bo) - 1)] + K.get('kafa_ek', []); ham = birlik(hf, K.get('kk', .03))
    m = max([a + abs(0) for _, _, a, _, _ in K['kafa']] + [q[2] for q in bo] + [K.get('kx', 0)]) + .03; yy = [y - b for y, _, _, b, _ in K['kafa']] + [q[0] - q[2] for q in bo]; yY = [y + b for y, _, _, b, _ in K['kafa']] + [q[0] + q[2] for q in bo]; zz = [z - c for _, z, _, _, c in K['kafa']] + [q[1] - q[2] for q in bo]; zZ = [z + c for _, z, _, _, c in K['kafa']]; e = K.get('kpay', .03)
    A.append(yap(ham, (-m, min(yy) - e, min(zz) - e), (m, max(yY) + e, max(zZ) + e), K.get('kh', .0095), K.get('kboya', K['boya']), dugum='bas', guc=.8))
    K['ek'](A, isk, B, ham) if 'ek' in K else None
    return A, isk
def agiz(A, ham, y, w, z0=1.2, C='#5a2a20', gul=.02, kal=.0045, dugum='bas'):  # gülümseyen ağız çizgisi
    xs = V(-w, -w * .5, 0, w * .5, w); ys = y + gul * (xs / w) ** 2; zs = onz(ham, xs, ys, z0); A.append(serit([(a, b, c + .001) for a, b, c in zip(xs, ys, zs)], [kal * .6, kal, kal, kal, kal * .6], [kal * .6, kal, kal, kal, kal * .6], (0, 0, 1), [C], 6, 10, dugum=dugum))
def burun(A, ham, y, r, C='#2b1a18', z0=1.2, dugum='bas', x=0):
    z = onz(ham, V(float(x)), V(float(y)), z0)[0]; [A.append(top((s * x, y, z), r, C, nu=10, dugum=dugum, mat='goz')) for s in ((1, -1) if x else (1,))]
def kaydet(ad, A, isk, tol=.0028):
    P = np.vstack([p.P for p in A]); lo, hi = P.min(0), P.max(0); s = 1 / max(hi[1] - lo[1], hi[2] - lo[2], (hi[0] - lo[0]))  # en uzun kenar 1, ayak yerde
    kay = V(0, -lo[1], 0) if lo[1] < -.02 or lo[1] > .02 else V(0, 0, 0)
    for p in A: p.P = (p.P + kay) * s; p.morf = {}
    isk = {a: (x[0], tuple((V(*x[1]) + (kay if a != 'kok' else 0)) * s)) for a, x in isk.items()}; isk['kok'] = (None, (0, 0, 0)); n = sum(len(p.P) for p in A)
    for p in A:
        if len(p.P) > 150 and p.mat == 'mat': sade(p, tol=tol, renk_k=.04)
    kul = [m for m in KAT if any(p.mat == m for p in A)]; print(n, end=' -> '); glb(f'model/olay-{ad}.glb', A, isk, {m: KAT[m] for m in kul})
