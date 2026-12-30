# OLY3: kuşlar, iki ayaklılar, böcekler ve olay eşyaları. python esyalar.py [ad ...]
from ortak3b import *
from kil import Parca
import sys
S, C_ = np.sin, np.cos
def torna(prof, C, c=(0, 0, 0), n=22, eg=None, **k):  # profil [(yarıçap, y)] y çevresinde döner; C: renk ya da f(açı, oran, P)
    pr = np.array(prof, float); m = len(pr); a = np.linspace(0, 2 * np.pi, n, endpoint=False); P = np.concatenate([np.c_[r * C_(a), np.full(n, y), r * S(a)] for r, y in pr]); T = []
    for i in range(m - 1):
        for j in range(n): l = (j + 1) % n; p, q = i * n, i * n + n; T += [[p + j, q + j, q + l], [p + j, q + l, p + l]]
    T = np.array(T); N = agnormal(P, T); A = np.tile(a, m); O = np.repeat(np.linspace(0, 1, m), n)
    if eg is not None: P, N = P @ eg.T, N @ eg.T
    P = P + V(*c); return Parca(P, N, T, C(A, O, P) if callable(C) else tek(C, P), **k)
from sade import agnormal
def kutu(c, r, C, don=None, **k):  # düz yüzlü kutu; C: renk ya da f(P, N)
    P = []; N = []; T = []
    for e in range(3):
        for s in (1, -1):
            n = np.eye(3)[e] * s; u = np.eye(3)[(e + 1) % 3]; v = np.cross(n, u); o = len(P)
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): P.append((n + a * u + b * v)); N.append(n)
            T += [[o, o + 1, o + 2], [o, o + 2, o + 3]]
    P = np.array(P) * V(*r); N = np.array(N); C2 = C(P, N) if callable(C) else tek(C, P); R = donme(*don) if don else np.eye(3); return Parca(P @ R.T + V(*c), N @ R.T, np.array(T), C2, **k)
def boru_(ns, r, C, dugum='govde', nt=10, nu=8, n=(0, 0, 1), **k): return serit(ns, r, r, n, C if isinstance(C, list) else [C], nu, nt, dugum=dugum, **k)
def I(**ek): d = {'kok': (None, (0, 0, 0)), 'govde': ('kok', (0, 0, 0))}; d.update(ek); return d
def yuz_(A, y, x, r, z, dugum='govde', agz=None, C='#2a1608'):  # eşyaya sevimli yüz: gözler + gülümseme
    for s in (1, -1): A.append(top((s * x, y, z), (r, r * 1.15, r * .5), C, nu=12, dugum=dugum, mat='goz')); A.append(top((s * x - r * .3, y + r * .4, z + r * .42), r * .28, '#ffffff', nu=8, dugum=dugum, mat='isik'))
    w = agz or x * .6; A.append(serit([(-w, y - r * 1.6, z), (0, y - r * 2.3, z + .006), (w, y - r * 1.6, z)], [.003, .007, .003], [.003, .006, .003], (0, 0, 1), ['#5a2a20'], 6, 8, dugum=dugum))
# ---------- kuşlar ----------
def kus(K):
    """g gövde elipsleri, boyn [(y,z,r)], kafa (y,z,r), gaga (uzunluk,r,renk,aşağı), kanat (kök xyz, açıklık, en, renk, uç renk), bacak (uzunluk, renk), kuy (uzunluk, en, renk)"""
    A = []; i = I(bas=('govde', (0, *K['boyn'][0][:2]))); b = K['boya']; gf = birlik([elips((0, y, z), (a, c, d), (rx, 0, 0)) for y, z, a, c, d, rx in K['g']], .04)
    lo = [min(y - max(c, d) for y, _, _, c, d, _ in K['g']) - .03, min(z - max(c, d) for _, z, _, c, d, _ in K['g']) - .03]; hi = [max(y + max(c, d) for y, _, _, c, d, _ in K['g']) + .03, max(z + max(c, d) for _, z, _, c, d, _ in K['g']) + .03]; x = max(q[2] for q in K['g']) + .03
    A.append(yap(gf, (-x, lo[0], lo[1]), (x, hi[0], hi[1]), .0115, b, dugum='govde')); bo = K['boyn']; ky, kz, kr = K['kafa']; ek_ = egri([(0, *q[:2]) for q in bo], [q[2] for q in bo], 12) if len(bo) > 1 else []
    ham = birlik([elips((0, ky, kz), (kr, kr, kr * 1.12))] + [kapsul(*e) for e in ek_], .02); ys = [q[0] for q in bo] + [ky]; zs = [q[1] for q in bo] + [kz]; m = max(kr, bo[0][2]) + .03; A.append(yap(ham, (-m, min(ys) - m, min(zs) - m), (m, max(ys) + m, max(zs) + m), .0095, K.get('kboya', b), dugum='bas', guc=.7))
    L, r, C, asa = K['gaga']; z = kz + kr * .9; A.append(boru_([(0, ky - kr * .12, z), (0, ky - kr * .12 - asa * .3, z + L * .5), (0, ky - kr * .12 - asa, z + L)], [r, r * .72, .003], C, 'bas'))
    goz(A, ham, kr * .62, ky + kr * .22, kr * .24, K.get('iris', '#1a0f08'), ak=K.get('ak'), z0=kz + kr * 2)
    if 'kanat' in K:
        (kx, wy, wz), ac, en, C1, C2 = K['kanat']; i['kanat_L'] = ('govde', (kx, wy, wz)); i['kanatuc_L'] = ('kanat_L', (kx + ac * .45, wy, wz)); i['kanat_R'] = ('govde', (-kx, wy, wz)); i['kanatuc_R'] = ('kanat_R', (-kx - ac * .45, wy, wz))
        w1 = serit([(kx - .02, wy, wz), (kx + ac * .25, wy + .012, wz + .02), (kx + ac * .47, wy, wz)], [en * .8, en, en * .95], [.026, .02, .014], (0, 1, 0), [C1], 10, 8, dugum='kanat_L'); w2 = [serit([(kx + ac * .4, wy, wz + en * (.55 - .32 * j)), (kx + ac * (.72 - .03 * j), wy + .006, wz + en * (.5 - .5 * j)), (kx + ac * (1 - .075 * j * j * .6), wy, wz + en * (.2 - .62 * j))], [en * .3, en * .27, .006], [.013, .009, .004], (0, 1, 0), [C1, C2, C2], 8, 8, dugum='kanatuc_L') for j in range(4)]
        for p in [w1] + w2: A.extend([p, aynala(p)])
    if 'bacak' in K:
        bl, bc, (bx, by, bz) = K['bacak']; i['bacak_L'] = ('govde', (bx, by, bz)); i['bacak_R'] = ('govde', (-bx, by, bz)); p = boru_([(bx, by + .02, bz), (bx, by - bl * .5, bz + .012), (bx, by - bl, bz)], [.013, .011, .01], bc, 'bacak_L'); q = [boru_([(bx, by - bl, bz), (bx + d * .5, by - bl - .002, bz + .035), (bx + d, by - bl - .004, bz + .062)], [.011, .009, .004], bc, 'bacak_L', 5, 6) for d in (-.03, 0, .03)]
        for w in [p] + q: A.extend([w, aynala(w)])
    if 'kuy' in K:
        kl, ke, C1, ky_, kz_ = K['kuy']; i['kuyruk1'] = ('govde', (0, ky_, kz_)); A += [serit([(0, ky_, kz_), (d * .5, ky_ + .004, kz_ - kl * .55), (d, ky_, kz_ - kl * (1 - abs(d) * 1.5))], [ke * .5, ke, ke * .35], [.014, .009, .004], (0, 1, 0), [C1], 8, 7, dugum='kuyruk1') for d in (-.055, 0, .055)]
    if 'ek' in K: K['ek'](A, i, ham)
    return A, i
duz = lambda C, C2=None, a=-.1, b=-.7: (lambda P, N: kar(tek(C, P), renk(C2 or C), yum(a, b, N[:, 1])))
def leylek(bohca=True):
    def ek(A, i, h):
        i['donen'] = ('bas', (0, .40, .60)); A.append(top((0, .27, .60), (.085, .08, .085), '#7ec8f2', nu=16, dugum='donen')); A.append(serit([(0, .34, .60), (0, .38, .60), (0, .43, .60)], [.03, .02, .012], [.03, .02, .012], (0, 0, 1), ['#7ec8f2', '#5ab0e0'], 8, 6, dugum='donen')); A += [serit([(0, .38, .60), (s * .04, .41, .6), (s * .07, .385, .6)], [.01, .026, .004], [.01] * 3, (0, 0, 1), ['#5ab0e0'], 6, 6, dugum='donen') for s in (1, -1)]
        A.append(top((.0, .285, .68), .02, '#ffd23f', nu=8, dugum='donen'))
    return kus(dict(g=[(.36, -.02, .085, .085, .19, -6)], boyn=[(.38, .12, .055), (.45, .2, .038), (.5, .28, .034)], kafa=(.51, .31, .05), gaga=(.25, .019, '#f0492c', .06), kanat=((.06, .4, .02), .52, .11, '#fdfdfb', '#26252b'), bacak=(.05, '#f0492c', (.03, .31, -.2)), kuy=(.12, .045, '#ffffff', .36, -.18), boya=duz('#fdfdfb', '#e6e3ee'), ek=ek))
def kuzgun(): return kus(dict(g=[(.24, -.02, .1, .095, .17, -10)], boyn=[(.27, .1, .07), (.33, .15, .066)], kafa=(.36, .17, .082), gaga=(.12, .034, '#3a3a46', .02), kanat=((.07, .28, .02), .4, .12, '#33344a', '#1c1c2a'), bacak=(.11, '#2a2a33', (.04, .15, -.02)), kuy=(.18, .045, '#26263a', .22, -.16), boya=duz('#33344a', '#262638'), ak='#f4f4ff'))
def guvercin(): 
    kb = lambda P, N: kar(tek('#7d8ba6', P), renk('#4fae8c'), yum(.33, .27, P[:, 1]))
    return kus(dict(g=[(.22, -.01, .1, .1, .15, -14)], boyn=[(.27, .09, .066), (.33, .12, .055)], kafa=(.37, .14, .066), gaga=(.055, .017, '#e8b7a0', .012), kanat=((.07, .26, .01), .34, .1, '#b9c4d6', '#6c7893'), bacak=(.09, '#e2605a', (.04, .14, 0)), kuy=(.13, .04, '#8d99b2', .2, -.14), boya=duz('#a9b5ca', '#d4dbe8'), kboya=kb, ak='#ff9b45'))
def flamingo(): return kus(dict(g=[(.52, -.02, .095, .095, .15, -8)], boyn=[(.55, .1, .04), (.62, .2, .032), (.74, .17, .029), (.84, .15, .029), (.9, .2, .03)], kafa=(.9, .22, .05), gaga=(.1, .024, '#2b2630', .06), kanat=((.07, .56, 0), .38, .1, '#ff8fb4', '#e8406f'), bacak=(.42, '#ff7f9f', (.035, .45, -.02)), kuy=(.1, .04, '#ff9dbd', .52, -.14), boya=duz('#ff9dbd', '#ffd0df')))
def penguen():
    kb = lambda P, N: kar(tek('#262a3a', P), renk('#ffffff'), leke_(P, (.03, .5, .13), (.065, .06, .1))); b = lambda P, N: kar(kar(tek('#262a3a', P), renk('#ffffff'), yum(.0, .35, N[:, 2]) * yum(.1, .07, np.abs(P[:, 0]))), renk('#262a3a'), leke_(P, (0, .385, .1), (.12, .016, .2)))
    def ek(A, i, h):
        for s, y in ((1, 'L'), (-1, 'R')): i['kanat_' + y] = ('govde', (s * .115, .36, 0)); i['bacak_' + y] = ('govde', (s * .06, .05, .02)); A.append(serit([(s * .11, .37, 0), (s * .17, .26, .01), (s * .19, .14, .02)], [.03, .045, .014], [.012, .012, .006], (1, 0, 0), ['#262a3a'], 8, 8, dugum='kanat_' + y)); A.append(top((s * .06, .025, .07), (.045, .024, .075), '#ffab2e', nu=10, dugum='bacak_' + y))
    return kus(dict(g=[(.23, 0, .14, .21, .125, 0)], boyn=[(.4, .01, .09)], kafa=(.49, .02, .105), gaga=(.065, .024, '#2b2630', .015), boya=b, kboya=kb, ek=ek))
def tavus():
    def ek(A, i, h):
        i['yelpaze'] = ('govde', (0, .24, -.1))
        for sr, (n, R, w) in enumerate(((13, .66, .05), (12, .5, .045))):
            for j in range(n):
                a = np.radians(-78 + 156 * j / (n - 1)); d = V(S(a), C_(a), 0); z = -.12 - .015 * (1 - sr); k = V(0, .24, z); u = k + d * R + V(0, 0, -.05)
                A.append(serit([k, k + d * R * .5 + V(0, 0, -.03), u], [.012, w * .75, w], [.007, .007, .005], (0, 0, 1), ['#1f8a5b', '#2fb872', '#57d08a'], 6, 7, dugum='yelpaze')); A.append(top(u + V(0, 0, .008), (w * .82, w * .82, .008), '#e6b72c', nu=10, dugum='yelpaze')); A.append(top(u + V(0, 0, .013), (w * .56, w * .56, .009), '#1d6fe0', nu=10, dugum='yelpaze')); A.append(top(u + V(0, 0, .018), (w * .3, w * .3, .009), '#14205c', nu=8, dugum='yelpaze'))
        for a in (-.35, 0, .35): p = V(S(a) * .09, .59 + C_(a) * .07, .17); A.append(boru_([(0, .575, .17), p], [.004, .004], '#1d58c0', 'bas', 3, 5)); A.append(top(p, .014, '#2fd0c0', nu=8, dugum='bas'))
    return kus(dict(g=[(.22, 0, .095, .1, .15, -14)], boyn=[(.26, .1, .06), (.4, .14, .042), (.5, .15, .038)], kafa=(.53, .165, .054), gaga=(.06, .017, '#d8c9a8', .015), bacak=(.13, '#b48a5a', (.04, .14, 0)), boya=duz('#1f63cf', '#1a4fb0'), ak='#ffffff', ek=ek))
# ---------- iki ayaklılar ----------
def iki(K):
    """govde [(y,z,rx,ry,rz)], om (x,y,z) omuz, el (x,y,z), ka kalça (x,y,z), r (kol,bacak), ayak (rx,ry,rz), kafa [(y,z,rx,ry,rz)], boya, kboya"""
    A = []; ox, oy, oz = K['om']; ex, ey, ez = K['el']; kx, ky, kz = K['ka']; rk, rb = K['r']; ax, ay, az = K['ayak']; d = (ox + (ex - ox) * .6, oy + (ey - oy) * .5, oz + (ez - oz) * .3); dz = (kx * 1.05, ky * .52, kz + .02); by = K['kafa'][0][0] - K['kafa'][0][3] * .8
    i = I(bas=('govde', (0, by, K['kafa'][0][1]))); i['govde'] = ('kok', (0, ky, 0))
    for s, y in ((1, 'L'), (-1, 'R')): i['kol_' + y] = ('govde', (s * ox, oy, oz)); i['onkol_' + y] = ('kol_' + y, (s * d[0], *d[1:])); i['bacak_' + y] = ('govde', (s * kx, ky, kz)); i['baldir_' + y] = ('bacak_' + y, (s * dz[0], *dz[1:]))
    gv = [('govde', elips((0, y, z), (a, b, c))) for y, z, a, b, c in K['govde']]; uz = [('kol', kapsul((ox, oy, oz), d, rk * 1.15, rk)), ('onkol', birlik([kapsul(d, (ex, ey, ez), rk, rk * .85), elips((ex, ey, ez), (rk * 1.15,) * 3)], .015)), ('bacak', kapsul((kx, ky, kz), dz, rb * 1.15, rb)), ('baldir', birlik([kapsul(dz, (kx, ay * 1.2, kz), rb, rb * .8), elips((kx, ay * .85, kz + az * .35), (ax, ay, az))], .015))]
    x = max(ex + rk * 1.3, ox + rk * 1.3, kx + ax, max(q[2] for q in K['govde'])) + .03; z0 = min([q[1] - q[4] for q in K['govde']] + [kz - rb * 1.3, ez - rk * 1.3]) - .03; z1 = max([q[1] + q[4] for q in K['govde']] + [kz + az * 1.4, ez + rk * 1.3]) + .03
    p, f = govde_agi(gv, uz, [], K['boya'], (-x, -.01, z0), (x, max([q[0] + q[3] for q in K['govde']] + [oy + rk * 1.2]) + .03, z1), K.get('h', .0115), .05, .03); A.append(p)
    ham = birlik([elips((0, y, z), (a, b, c)) for y, z, a, b, c in K['kafa']], .025); m = max(q[2] for q in K['kafa']) + .03; A.append(yap(ham, (-m, min(q[0] - q[3] for q in K['kafa']) - .03, min(q[1] - q[4] for q in K['kafa']) - .03), (m, max(q[0] + q[3] for q in K['kafa']) + .03, max(q[1] + q[4] for q in K['kafa']) + .03), .0095, K.get('kboya', K['boya']), dugum='bas', guc=.8)); K['ek'](A, i, ham); return A, i
def goril():
    G = '#3f3f4b'; b = lambda P, N: kar(tek(G, P), renk('#77757f'), leke_(P, (.06, .46, .16), (.12, .11, .14))); kb = lambda P, N: kar(tek(G, P), renk('#77737c'), leke_(P, (.03, .715, .19), (.1, .085, .12)))
    def ek(A, i, h): goz(A, h, .045, .745, .021, '#1a0f08'); burun(A, h, .69, .015, x=.02, C='#24222a'); agiz(A, h, .642, .05, C='#24181a'); A.append(serit([(-.09, .782, .155), (0, .795, .185), (.09, .782, .155)], [.014, .02, .014], [.014, .02, .014], (0, 0, 1), ['#33333d'], 8, 8, dugum='bas')); kulak(A, 'yuvarlak', (.115, .72, .06), .06, G, '#77737c', yat=75)
    return iki(dict(govde=[(.44, .02, .185, .19, .14), (.28, .0, .16, .13, .13)], om=(.19, .52, .02), el=(.29, .17, .1), ka=(.1, .22, 0), r=(.07, .07), ayak=(.055, .035, .085), kafa=[(.74, .06, .125, .125, .115), (.68, .13, .085, .062, .065), (.83, .02, .07, .07, .075)], boya=b, kboya=kb, ek=ek, h=.013))
def tarsiyer():
    T_ = '#b98d5e'; b = duz(T_, '#ead3ae', -.1, -.7); kb = lambda P, N: kar(tek(T_, P), renk('#efdcbc'), leke_(P, (0, .475, .16), (.05, .045, .08)))
    def ek(A, i, h):
        goz(A, h, .068, .55, .058, '#1a0e06', ak='#ffb52b'); burun(A, h, .497, .014, '#d9866f'); agiz(A, h, .468, .03); kulak(A, 'sivri', (.105, .62, .02), .13, T_, '#f1b9a2', yat=48, en=.62); eg = [(0, .14, -.1), (.03, .1, -.22), (.05, .2, -.32), (.02, .36, -.36)]; i['kuyruk1'] = ('govde', eg[0]); A.append(boru_(eg, [.014, .012, .012, .024], [T_, '#7a5636'], 'kuyruk1'))
    return iki(dict(govde=[(.24, 0, .1, .13, .095)], om=(.09, .31, .02), el=(.12, .17, .13), ka=(.07, .15, 0), r=(.025, .034), ayak=(.035, .02, .07), kafa=[(.54, .03, .14, .118, .11), (.41, 0, .055, .08, .055)], boya=b, kboya=kb, ek=ek, h=.0105))
def dokkaebi():
    D = '#3fa7a0'; b = lambda P, N: kar(tek(D, P), kar(tek('#f0a030', P), renk('#6b3a1a'), yum(.55, .7, S(P[:, 0] * 55) * S(P[:, 1] * 60 + P[:, 2] * 40))), yum(.345, .33, P[:, 1]) * yum(.15, .17, P[:, 1])); kb = duz(D, '#6fd0c4')
    def ek(A, i, h):
        A.append(boynuz([(0, .74, .02), (0, .83, .03), (.01, .9, .02)], [.035, .024, .006], ('#d9a441', '#fff0c0'), h=.0085, halka=5)); goz(A, h, .062, .62, .036, '#5a1d10', ak='#ffffff', kas=('#1d2a2a', 1)); burun(A, h, .565, .026, '#2f8a86'); agiz(A, h, .508, .07, gul=.03, kal=.007); [A.append(kristal((s * .035, .52, onz(h, V(.035), V(.51), 1.)[0]), (0, -1, 0), .03, .008, 5, .1, ('#fffdf0', '#fff6d8', '#ffffff'), dugum='bas', mat='mat')) for s in (1, -1)]
        kulak(A, 'sivri', (.12, .62, 0), .1, D, '#f0a9a0', yat=70, en=.6); [A.append(serit([(x, .71, z), (x * 1.5, .78, z - .02), (x * 2.2, .77, z - .05)], [.03, .024, .003], [.02, .016, .003], (0, 0, 1), ['#26304a'], 7, 6, dugum='bas')) for x in (-.07, -.035, .035, .07) for z in (.03, -.03)]
        ez = V(-.2, .2, .1); A.append(serit([ez + V(0, -.03, -.04), ez + V(0, .06, .07), ez + V(0, .16, .2)], [.02, .038, .055], [.02, .038, .055], (1, 0, 0), ['#7a4a22', '#9a6230'], 10, 8, dugum='onkol_R')); [A.append(top(ez + V(S(a) * .05, .13 + C_(a) * .035, .16 + C_(a) * -.03), .015, '#ffd23f', nu=6, dugum='onkol_R')) for a in np.arange(6) * 1.047]
    return iki(dict(govde=[(.33, 0, .125, .14, .105), (.22, 0, .12, .09, .1)], om=(.125, .39, .01), el=(.2, .2, .1), ka=(.07, .17, 0), r=(.036, .045), ayak=(.045, .028, .07), kafa=[(.61, .02, .145, .13, .125), (.53, .06, .105, .06, .08), (.455, 0, .065, .07, .06)], boya=b, kboya=kb, ek=ek))
def lemur():
    b = duz('#9c9aa2', '#f4f1ee', -.2, -.75); kb = lambda P, N: kar(kar(tek('#8f8d96', P), renk('#fbf9f6'), leke_(P, (.02, .485, .33), (.095, .085, .12))), renk('#231f26'), np.maximum(leke_(P, (.055, .505, .33), (.036, .036, .1)), leke_(P, (0, .44, .4), (.032, .028, .05))))
    def ek(A, i, B, h): kulak(A, 'sivri', (.08, .565, .23), .1, '#f4f1ee', '#8f8d96', yat=38, en=.8); goz(A, h, .055, .508, .026, '#140c08', ak='#ff9a1f'); burun(A, h, .452, .018)
    ku = lambda P, N: kar(b(P, N), kar(tek('#fbf9f6', P), renk('#231f26'), yum(-.25, .25, S(P[:, 1] * 52 + P[:, 2] * 34))), (P[:, 2] < -.2) * 1.)
    return dort(dict(g=[(.29, .08, .088, .09, .12), (.3, -.08, .095, .1, .13)], on=(.06, .24, .12), ar=(.065, .24, -.12), r=(.036, .024), ayak=(.03, .022, .042, '#3b3640'), boyun=(.36, .15), boyn=[(.34, .12, .062), (.44, .22, .07)], kafa=[(.5, .25, .105, .095, .095), (.45, .33, .045, .04, .065)], kuyruk=([(.33, -.2), (.42, -.3), (.62, -.33), (.8, -.26), (.86, -.14)], [.032, .04, .044, .042, .02]), boya=ku, kboya=kb, ek=ek))
# ---------- böcekler ----------
def anansi():
    A = []; i = I(bas=('govde', (0, .3, .1))); K_ = '#4a3568'; f = birlik([elips((0, .32, -.16), (.19, .17, .21)), elips((0, .28, .08), (.12, .11, .12))], .03)
    des = lambda P, N: kar(kar(tek(K_, P), renk('#ffb81f'), (P[:, 2] < -.02) * yum(.5, .7, S(P[:, 2] * 48 + np.abs(P[:, 0]) * 30))), renk('#e2433a'), (P[:, 2] < -.02) * yum(.75, .9, S(P[:, 2] * 48 + np.abs(P[:, 0]) * 30 + 2.4)))
    A.append(yap(f, (-.23, .1, -.41), (.23, .53, .25), .0125, des, dugum='govde')); h = elips((0, .36, .2), (.115, .105, .1)); A.append(yap(h, (-.15, .22, .06), (.15, .5, .34), .01, duz(K_, '#6a4f92'), dugum='bas')); goz(A, h, .05, .385, .036, '#1a0e06', ak='#ffffff'); goz(A, h, .032, .438, .016, '#1a0e06', ak='#ffffff'); agiz(A, h, .315, .045)
    A.append(torna([(0, .455), (.085, .455), (.09, .47), (.055, .475), (.05, .54), (0, .545)], '#e2433a', (0, 0, .19), dugum='bas')); A.append(torna([(.056, .478), (.055, .5)], '#ffd23f', (0, 0, .19), dugum='bas'))
    for j, (a, L) in enumerate(((32, .36), (68, .34), (106, .35), (142, .38))):
        for s, y in ((1, 'L'), (-1, 'R')):
            d = V(s * S(np.radians(a)), 0, C_(np.radians(a))); k = V(0, .28, .04) + d * .1; ad = f'ayak{j}_{y}'; i[ad] = ('govde', tuple(k)); A.append(boru_([k, k + d * L * .4 + V(0, .15, 0), k + d * L * .8 + V(0, -.1, 0), k + d * L + V(0, -.275, 0)], [.022, .02, .017, .01], [K_, '#6a4f92', '#ffb81f'], ad, 10, 7, n=(0, 1, .3)))
    return A, i
def bokbocegi():
    A = []; y0 = .2; i = I(donen=('kok', (0, .26, .32))); f = elips((0, y0, -.2), (.17, .13, .22)); A.append(yap(f, (-.21, .04, -.46), (.21, .36, .05), .012, lambda P, N: kar(tek('#1f6f6a', P), renk('#0f3d44'), np.maximum(yum(.012, .004, np.abs(P[:, 0])) * (N[:, 1] > 0), yum(.012, .004, np.abs(P[:, 2] + .08)) * (N[:, 1] > 0))), dugum='govde')); h = elips((0, .2, .015), (.115, .09, .08)); A.append(yap(h, (-.15, .08, -.1), (.15, .32, .13), .0105, tek and renk('#2b8a80'), dugum='govde')); goz(A, h, .06, .235, .028, '#120a06', ak='#ffffff', dugum='govde')
    A.append(yap(birlik([kure((0, .26, .32), .235)] + [kure(V(0, .26, .32) + V(*q) * .2, .06) for q in ((.6, .6, .5), (-.7, .3, .6), (.1, -.8, .6), (-.4, .8, -.4), (.8, -.3, -.5), (-.6, -.5, -.6))], .03), (-.29, -.03, .03), (.29, .55, .61), .015, lambda P, N: kar(tek('#ffc62b', P), renk('#fff0a0'), yum(.3, .8, S(P[:, 0] * 34) * S(P[:, 1] * 34) * S(P[:, 2] * 34 + 1))), dugum='donen'))
    for j, (z, dz) in enumerate(((-.06, .1), (-.2, 0), (-.34, -.09))):
        for s, y in ((1, 'L'), (-1, 'R')): k = V(s * .12, .16, z); i[f'ayak{j}_{y}'] = ('govde', tuple(k)); A.append(boru_([k, k + V(s * .1, .05, dz * .6), k + V(s * .15, -.155, dz * 1.3)], [.02, .018, .008], '#164a4a', f'ayak{j}_{y}', 7, 6))
    return A, i
def kelebek():
    A = []; i = I(kanat_L=('govde', (.012, .2, 0)), kanat_R=('govde', (-.012, .2, 0))); A.append(boru_([(0, .2, -.16), (0, .2, 0), (0, .21, .12)], [.012, .03, .026], ['#5a3a1c', '#3a2412'])); A.append(top((0, .215, .15), .036, '#3a2412', dugum='govde')); [A.append(top((s * .022, .225, .175), .014, '#ffffff', nu=8, dugum='govde', mat='goz')) for s in (1, -1)]; [A.append(boru_([(s * .012, .235, .17), (s * .05, .29, .24), (s * .085, .3, .27)], [.005, .004, .008], '#3a2412', nt=6, nu=5)) for s in (1, -1)]
    ka = lambda t, u: kar(kar(tek('#ffd21f', t[:, None]), renk('#ff9d12'), yum(.55, .9, t)), renk('#4a2a10'), np.maximum(yum(.93, .97, t), yum(.93, .97, np.abs(u))))
    for ns, w in (([(.01, .2, .03), (.2, .2, .14), (.42, .2, .24)], [.03, .15, .12]), ([(.01, .2, -.02), (.16, .2, -.12), (.3, .2, -.24)], [.03, .13, .09])): p = serit(ns, w, [.007, .006, .004], (0, 1, 0), ka, 16, 10, dugum='kanat_L'); q = top((ns[1][0] * 1.1, .206, ns[1][2]), (.032, .006, .032), '#fff3b0', nu=10, dugum='kanat_L'); A.extend([p, aynala(p), q, aynala(q)])
    return A, i
# ---------- eşyalar ----------
def dilimli(R, n): return lambda a, o, P: np.array([renk(c) for c in R])[np.floor(a / (2 * np.pi) * n).astype(int) % len(R)]
def balon():
    A = []; p = [(.06, .3), (.1, .34), (.2, .46), (.29, .6), (.31, .72), (.27, .85), (.17, .95), (.07, .985), (0, .99)]; A.append(torna(p, dilimli(['#ff4d4d', '#ffd23f', '#ff8a1f', '#fff2d0'], 24), n=48, dugum='govde')); A.append(torna([(.062, .3), (.045, .32), (0, .33)], '#8a3a1c', dugum='govde')); A.append(torna([(0, .02), (.075, .02), (.09, .13), (.1, .135), (.1, .155), (.085, .155), (.075, .1), (0, .1)], lambda a, o, P: kar(tek('#b9783a', P), renk('#8a5224'), yum(.2, .6, S(a * 11) * S(P[:, 1] * 160))), dugum='govde')); [A.append(boru_([(.08 * C_(a), .15, .08 * S(a)), (.07 * C_(a), .31, .07 * S(a))], [.005, .005], '#6b4423', nt=2, nu=5)) for a in (.8, 2.4, 3.9, 5.5)]; [A.append(top((x, .165, z), .034, '#ffd23f', nu=9, dugum='govde')) for x, z in ((0, 0), (.035, .025), (-.035, .02), (0, -.035))]
    yuz_(A, .69, .085, .03, .307); return A, I()
def aycicek():
    A = [boru_([(0, 0, 0), (.02, .25, -.02), (0, .55, 0), (0, .7, .06)], [.026, .022, .02, .02], ['#3f8f35', '#59b045'], 'govde')]; i = I(bas=('govde', (0, .68, .04))); A += [serit([(0, y, 0), (s * .12, y + .06, .03), (s * .24, y + .0, .05)], [.02, .07, .006], [.012, .008, .004], (0, .3, 1), ['#4aa03c', '#6cc552'], 8, 7, dugum='govde') for s, y in ((1, .22), (-1, .34))]
    c = V(0, .72, .1)
    for sr, (n, R, C) in enumerate(((15, .235, ['#ffb300', '#ffd21f']), (15, .2, ['#ff9d12', '#ffc61f']))):
        for j in range(n): a = (j + sr * .5) * 2 * np.pi / n; d = V(S(a), C_(a), 0); A.append(serit([c + d * .09, c + d * R * .65 + V(0, 0, .02 * (1 + sr)), c + d * R + V(0, 0, .005)], [.022, .038, .005], [.008, .008, .004], (0, 0, 1), C, 7, 6, dugum='bas'))
    A.append(top(c + V(0, 0, .012), (.125, .125, .045), '#7a451c', nu=18, dugum='bas')); yuz_(A, .74, .045, .018, .155, 'bas'); return A, i
def guguk():
    A = []; i = I(donen=('govde', (0, .3, .1)), kus=('govde', (0, .72, .06))); W = '#8a4f26'; A.append(kutu((0, .42, 0), (.2, .24, .095), W, dugum='govde')); [A.append(kutu((s * .13, .74, .0), (.2, .025, .14), '#5a2f14', (0, 0, -s * 42), dugum='govde')) for s in (1, -1)]; A.append(kutu((0, .69, 0), (.1, .08, .09), W, dugum='govde')); A.append(torna([(0, 0), (.13, 0), (.13, .02), (0, .025)], '#fff6e0', (0, .43, .096), 24, donme(90, 0, 0), dugum='govde')); A.append(torna([(.13, 0), (.15, .012), (.15, .03), (.128, .03)], '#ffcf3a', (0, .43, .092), 24, donme(90, 0, 0), dugum='govde'))
    [A.append(kutu((.108 * S(a), .43 + .108 * C_(a), .125), (.007, .012, .004), '#5a2f14', (0, 0, -np.degrees(a)), dugum='govde')) for a in np.arange(12) * np.pi / 6]; A.append(kutu((.03, .47, .13), (.008, .05, .004), '#2b1a10', (0, 0, -35), dugum='govde')); A.append(kutu((-.03, .445, .13), (.007, .036, .004), '#2b1a10', (0, 0, 65), dugum='govde'))
    A.append(torna([(0, 0), (.045, 0), (.045, .01), (0, .012)], '#2b1a10', (0, .67, .092), 14, donme(90, 0, 0), dugum='govde')); A.append(top((0, .675, .15), (.042, .042, .055), '#4aa8ff', nu=12, dugum='kus')); A.append(boru_([(0, .675, .195), (0, .67, .24)], [.016, .003], '#ff9d12', 'kus', 3, 7)); [A.append(top((s * .025, .69, .185), .01, '#1a0f08', nu=7, dugum='kus', mat='goz')) for s in (1, -1)]
    A.append(boru_([(0, .24, .06), (0, .05, .06)], [.007, .007], '#ffcf3a', 'donen', 2, 6)); A.append(top((0, .05, .06), (.05, .05, .015), '#ffcf3a', dugum='donen')); [A.append(serit([(s * .2, .2, .08), (s * .25, .27, .09), (s * .24, .37, .09)], [.02, .045, .004], [.01, .008, .004], (0, 0, 1), ['#3f8f35', '#59b045'], 7, 6, dugum='govde')) for s in (1, -1)]
    [A.append(boru_([(s * .1, .2, .02), (s * .1, .06, .02)], [.004, .004], '#c9a04a', nt=2, nu=5)) for s in (1, -1)]; [A.append(top((s * .1, .05, .02), (.024, .05, .024), '#7a5a34', nu=9, dugum='govde')) for s in (1, -1)]; return A, i
def lavanta():
    A = []; rs = np.random.RandomState(3)
    for j in range(17):
        a = j * 2.4; r = .05 * np.sqrt(j); x, z = r * C_(a), r * S(a); L = .62 + rs.rand() * .25 - r * .4; e = V(x * 2.1, L, z * 2.1); A.append(boru_([(x * .5, 0, z * .5), (x * 1.3, L * .5, z * 1.3), e], [.008, .007, .006], ['#5f9a4a', '#7ab565'], nt=5, nu=5)); d = (e - V(x * 1.3, L * .5, z * 1.3)); d /= np.linalg.norm(d)
        for q in range(5): A.append(top(e + d * (q * .034 - .05), (.034 - q * .0035, .021, .034 - q * .0035), ('#8a5fe0', '#a985f2', '#7a4fd0')[(q + j) % 3], nu=8, dugum='govde'))
    A.append(torna([(.1, .1), (.075, .14), (.08, .17), (.105, .2)], '#ff8fc0', dugum='govde')); return A, I()
def degirmen():
    A = []; i = I(donen=('govde', (0, .62, .2))); A.append(torna([(.2, 0), (.19, .02), (.165, .55), (.18, .56), (.18, .585), (0, .585)], lambda a, o, P: kar(tek('#fffaf0', P), renk('#3a78c8'), yum(.075, .07, P[:, 1])), n=28, dugum='govde')); A.append(torna([(.19, .585), (.13, .7), (.05, .79), (0, .8)], '#6b4326', n=28, dugum='govde')); A.append(kutu((0, .13, .178), (.05, .09, .02), '#7a4a26', dugum='govde')); [A.append(kutu((x, .4, .168 - abs(x) * .3), (.02, .028, .01), '#4a6a90', dugum='govde')) for x in (-.07, .07)]
    A.append(boru_([(0, .62, .08), (0, .62, .24)], [.02, .022], '#5a3a20', 'donen', 2, 8, n=(0, 1, 0)))
    for j in range(4):
        R = donme(0, 0, j * 90 + 20); q = lambda p: tuple(R @ V(*p) + V(0, .62, .215)); A.append(kutu(q((0, .2, 0)), (.009, .21, .008), '#5a3a20', (0, 0, j * 90 + 20), dugum='donen')); A.append(kutu(q((.045, .25, .004)), (.038, .14, .004), lambda P, N: tek('#fff3dc', P), (0, 0, j * 90 + 20), dugum='donen')); [A.append(kutu(q((.045, y, .009)), (.04, .005, .003), '#8a5a34', (0, 0, j * 90 + 20), dugum='donen')) for y in (.13, .19, .25, .31, .37)]
    yuz_(A, .47, .0001 + .045, .017, .176); return A, i
def agac(govde_, tac, yaprak, meyve, mr, myer, h=.02):
    A = [boru_(n, r, govde_, nt=10, nu=9) for n, r in tac['dal']]; f = birlik([elips(c, r) for c, r in tac['yap']], .03); c = np.array([V(*q) for q, _ in tac['yap']]); r = np.array([V(*q) for _, q in tac['yap']]); lo = (c - r).min(0) - .05; hi = (c + r).max(0) + .05
    A.append(yap(lambda p: f(p) + .012 * S(p[:, 0] * 42) * S(p[:, 1] * 42) * S(p[:, 2] * 42), lo, hi, h, lambda P, N: kar(tek(yaprak[0], P), renk(yaprak[1]), yum(-.3, .8, N[:, 1] + .5 * S(P[:, 0] * 50) * S(P[:, 2] * 50))), dugum='bas')); rs = np.random.RandomState(5)
    for j in range(myer): a = j * 2.4; e = np.radians(-25 + 75 * rs.rand()); d = V(C_(a) * C_(e), S(e), S(a) * C_(e)); t = np.linspace(0, 1.2, 160)[:, None] * d + c.mean(0); q = t[np.argmin(np.abs(f(t)))]; A.append(top(q, mr, meyve[j % len(meyve)], nu=9, dugum='bas'))
    return A, I(bas=('govde', (0, lo[1] + .05, 0)))
def argan():
    A, i = agac(['#7a5636', '#8f6a45'], dict(dal=[([(0, 0, 0), (.03, .2, 0), (-.02, .42, 0)], [.07, .05, .04]), ([(0, .25, 0), (.13, .36, .06), (.24, .46, .1)], [.035, .028, .02]), ([(0, .28, 0), (-.13, .38, .03), (-.24, .47, .06)], [.035, .028, .02])], yap=[((0, .66, -.02), (.24, .17, .2)), ((.23, .57, .04), (.17, .12, .15)), ((-.23, .58, .02), (.17, .12, .15))]), ('#4f8a3a', '#8cc152'), ['#f0a92c', '#e8c84a'], (.022, .028, .022), 12)
    import hayvanlar; K_, _ = hayvanlar.keci()
    for (x, y, z), o, ac in (((.2, .665, .06), .42, 70), ((-.21, .675, .05), .4, -60), ((.0, .81, 0), .42, 25)):
        R = donme(0, ac, 0); 
        for p in K_:
            if len(p.P) > 150 and p.mat == 'mat': p2 = Parca(p.P.copy(), p.N, p.T, p.C, 'bas'); sade(p2, tol=.008, renk_k=.12)
            else: p2 = Parca(p.P.copy(), p.N, p.T, p.C, 'bas', mat=p.mat)
            p2.P = p2.P * o @ R.T + V(x, y, z); p2.N = p2.N @ R.T; A.append(p2)
    return A, i
def kaju(): return agac(['#7a5636', '#94704a'], dict(dal=[([(0, 0, 0), (.02, .2, 0), (0, .45, 0)], [.06, .045, .035]), ([(0, .22, 0), (.12, .36, .03), (.18, .46, .04)], [.03, .024, .02])], yap=[((0, .64, 0), (.27, .2, .24)), ((.19, .54, .05), (.16, .12, .15)), ((-.19, .55, .03), (.16, .12, .15))]), ('#2f8a45', '#7ccf5a'), ['#ff5a2c', '#ffb01f'], (.034, .046, .034), 14)
def zeytin(): return agac(['#7d6a52', '#9a8668'], dict(dal=[([(0, 0, 0), (-.05, .16, 0), (.03, .3, 0), (0, .44, 0)], [.085, .06, .055, .04]), ([(0, .22, 0), (.13, .34, .02), (.2, .44, .03)], [.04, .03, .02]), ([(0, .24, 0), (-.13, .36, .02), (-.2, .45, .02)], [.04, .03, .02])], yap=[((0, .62, 0), (.21, .16, .2)), ((.2, .55, .03), (.16, .125, .15)), ((-.2, .56, .03), (.16, .125, .15))]), ('#7d9a6a', '#b9cc9a'), ['#5a7a2a', '#3a2a4a'], (.02, .026, .02), 20)
def ejderagac():
    A = [boru_([(0, 0, 0), (0, .2, 0), (0, .42, 0)], [.075, .055, .06], ['#9a8470', '#b8a28a'], nt=8, nu=10)]; i = I(bas=('govde', (0, .4, 0)))
    for j in range(11): a = j * 2 * np.pi / 11; d = V(C_(a), 0, S(a)); A.append(boru_([(0, .38, 0), d * .16 + V(0, .5, 0), d * .3 + V(0, .6, 0)], [.03, .022, .014], ['#b8a28a', '#9a8470'], nt=6, nu=6, n=(0, 1, .01)))
    for (R, y, n) in ((.4, .62, 30), (.3, .68, 24), (.18, .73, 16), (.06, .76, 8)):
        for j in range(n): a = (j + (R > .35) * .5) * 2 * np.pi / n; d = V(C_(a), 0, S(a)); k = V(0, y - .04, 0) + d * R * .7; A.append(serit([k, V(0, y + .035, 0) + d * R * .92, V(0, y + .07, 0) + d * (R + .06)], [.03, .032, .004], [.012, .01, .003], tuple(V(0, 1, 0) - d * .3), ['#3f7f4a', '#6cb35a', '#a6d977'], 6, 5, dugum='bas'))
    A.append(torna([(.37, .57), (.42, .6), (.34, .67), (.2, .73), (0, .76)], '#3f7f4a', n=26, dugum='bas')); [A.append(top((.045 * C_(a), y, .066), (.012, .02, .01), '#d8243a', nu=8, dugum='govde')) for a, y in ((.9, .3), (1.9, .22), (1.4, .13))]; return A, i
def davul():
    A = [torna([(0, .1), (.2, .1), (.21, .13), (.2, .16), (.1, .4), (.09, .47), (.1, .54), (.2, .78), (.21, .81), (.2, .84), (0, .845)], lambda a, o, P: kar(kar(tek('#a5582a', P), renk('#fff0d2'), np.maximum(P[:, 1] > .835, P[:, 1] < .102)), renk('#e2433a'), (np.abs(P[:, 1] - .81) < .034) + (np.abs(P[:, 1] - .13) < .034)), n=26, dugum='govde')]
    for j in range(18): a = j * 2 * np.pi / 18; d = V(C_(a), 0, S(a)); A.append(boru_([d * .213 + V(0, .13, 0), d * .115 + V(0, .47, 0), d * .213 + V(0, .81, 0)], [.007, .007, .007], ['#ffd98a', '#ffc24a'], nt=6, nu=5, n=(-d[2], 0, d[0])))
    i = I(donen=('govde', (.33, .8, .1))); A.append(boru_([(.34, .72, .1), (.3, .92, .08), (.2, .98, .04), (.12, .93, .02)], [.016, .015, .015, .022], ['#6b3f1c', '#d8a45a'], 'donen')); yuz_(A, .47, .042, .018, .115); return A, i
def gokkusagi():
    A = []; R = ['#ff4d5a', '#ff9a2c', '#ffe03a', '#4fd06a', '#3aa8ff', '#8a5cff']
    for j, c in enumerate(R): r = .46 - j * .034; A.append(serit([(r * C_(a), .06 + r * 1.25 * S(a), 0) for a in np.linspace(np.pi, 0, 9)], [.018] * 9, [.03] * 9, (0, 0, 1), [c], 8, 28, dugum='govde', mat='isik'))
    [A.append(top((s * .37 + dx, .07 + dy, dz), r, '#ffffff', nu=11, dugum='govde')) for s in (1, -1) for dx, dy, dz, r in ((0, 0, .03, .1), (.08, -.01, 0, .075), (-.08, -.01, .01, .08), (.02, .05, -.03, .08))]; return A, I()
def tuy():
    a = lambda C, C2: (lambda t, u: kar(tek(C, t[:, None]), renk(C2), yum(.2, .9, np.abs(u) + .25 * S(t * 60)))); ns = [(0, .02, 0), (.05, .3, 0), (.02, .65, 0), (-.08, .97, 0)]; A = [serit(ns, [.01, .15, .17, .01], [.006, .012, .012, .004], (0, 0, 1), lambda t, u: kar(kar(tek('#ff5a1f', t[:, None]), renk('#ffd23f'), yum(.0, .9, np.abs(u) + .2 * S(t * 70))), renk('#a52cc8'), yum(.62, .9, t) * .85), 12, 26, dugum='govde'), boru_([(0, -.02, .012), (.05, .3, .016), (.02, .65, .016), (-.07, .93, .008)], [.014, .011, .008, .003], ['#fff3c0', '#ffe07a'])]
    [A.append(top((.0, .7, s * .014), (.075, .09, .01), '#1fb8c8', nu=14, dugum='govde')) for s in (1, -1)]; [A.append(top((.0, .7, s * .021), (.04, .05, .01), '#14306c', nu=12, dugum='govde')) for s in (1, -1)]; return A, I()
def sandik(C='#a5602c', B='#ffcf3a', des=None):
    A = [kutu((0, .2, 0), (.3, .2, .2), des or C, dugum='govde')]; i = I(kapak=('govde', (0, .4, -.2))); n = 12; A.append(serit([(-.21, .4, 0), (0, .4, 0), (.21, .4, 0)], [.2] * 3, [.16] * 3, (0, 1, 0), [C], 20, 3, dugum='kapak')); [A.append(kutu((x, .2, 0), (.03, .206, .206), B, dugum='govde')) for x in (-.2, .2)]; [A.append(serit([(x - .03, .4, 0), (x + .03, .4, 0)], [.206] * 2, [.168] * 2, (0, 1, 0), [B], 20, 2, dugum='kapak')) for x in (-.2, .2)]; A.append(kutu((0, .39, 0), (.306, .018, .206), B, dugum='govde')); A.append(kutu((0, .36, .21), (.045, .06, .015), '#ffe690', dugum='govde')); A.append(top((0, .355, .226), (.014, .02, .006), '#4a2a10', nu=8, dugum='govde')); return A, i
def ucurtma():
    R = ['#ff3f7f', '#ffd23f', '#22b8e0', '#5ad05a']; c = V(0, .62, 0); k = [V(0, .98, 0), V(.27, .66, 0), V(0, .3, 0), V(-.27, .66, 0)]; P = []; N = []; C = []; T = []
    for s in (1, -1):
        for j in range(4): o = len(P); P += [c + V(0, 0, s * .035), k[j] + V(0, 0, s * .004), k[(j + 1) % 4] + V(0, 0, s * .004)]; n = np.cross(P[o + 1] - P[o], P[o + 2] - P[o]); n /= np.linalg.norm(n); f = n[2] * s > 0; N += [n if f else -n] * 3; C += [renk(R[j])] * 3; T.append([o, o + 1, o + 2] if f else [o, o + 2, o + 1])
    A = [Parca(np.array(P), np.array(N), np.array(T), np.array(C), 'govde')]; i = I(kuyruk1=('govde', (0, .3, 0)), kuyruk2=('kuyruk1', (.05, .16, 0))); A.append(boru_([(0, .3, 0), (.04, .23, 0), (.05, .15, 0)], [.007] * 3, '#ffffff', 'kuyruk1', 5, 5)); A.append(boru_([(.05, .16, 0), (-.02, .08, 0), (.03, 0, 0)], [.007] * 3, '#ffffff', 'kuyruk2', 6, 5))
    [A.append(serit([(x, y, 0), (x + s * .04, y + .012, .005), (x + s * .07, y, 0)], [.006, .024, .012], [.006] * 3, (0, 0, 1), [q], 6, 5, dugum=d)) for x, y, q, d in ((.03, .24, '#ff3f7f', 'kuyruk1'), (.05, .16, '#ffd23f', 'kuyruk1'), (-.0, .09, '#22b8e0', 'kuyruk2'), (.02, .02, '#5ad05a', 'kuyruk2')) for s in (1, -1)]
    A += [boru_([k[0], k[2]], [.008] * 2, '#7a4a22', nt=2, nu=5, n=(1, 0, 0)), boru_([k[3], k[1]], [.008] * 2, '#7a4a22', nt=2, nu=5)]; yuz_(A, .67, .06, .024, .034); return A, i
def kamyon():
    A = []; i = I(); R = ['#ff3f5f', '#ffd23f', '#22b8a0', '#3a7be0', '#ff8a1f']
    def des(P, N): return kar(kar(tek('#e8304a', P), renk('#ffd23f'), 0 * P[:, 0]), renk('#ffd23f'), 0)
    A.append(kutu((0, .33, -.17), (.17, .17, .27), '#1f8f9a', dugum='govde')); A.append(kutu((0, .27, .24), (.155, .13, .12), '#e8304a', dugum='govde')); A.append(kutu((0, .57, .22), (.18, .11, .13), '#ffc22c', (-12, 0, 0), dugum='govde')); A.append(kutu((0, .14, 0), (.15, .035, .43), '#4a3a3a', dugum='govde')); A.append(kutu((0, .39, .362), (.125, .05, .004), '#bfe6ff', dugum='govde', mat='goz')); [A.append(kutu((s * .157, .345, .27), (.004, .045, .06), '#bfe6ff', dugum='govde', mat='goz')) for s in (1, -1)]; A.append(kutu((0, .6, -.425), (.17, .11, .02), '#e8304a', dugum='govde')); [A.append(kutu((s * .172, .505, -.17), (.012, .02, .27), '#ffd23f', dugum='govde')) for s in (1, -1)]
    for s in (1, -1):
        for j in range(5): A.append(top((s * .172, .42, -.39 + j * .11), (.006, .042, .042), R[j], nu=10, dugum='govde')); A.append(top((s * .178, .42, -.39 + j * .11), (.005, .02, .02), '#ffffff', nu=8, dugum='govde')); A.append(kutu((s * .172, .26, -.39 + j * .11), (.004, .035, .035), R[(j + 2) % 5], (45, 0, 0), dugum='govde'))
        A.append(top((s * .11, .25, .362), (.026, .026, .012), '#fff6c0', nu=10, dugum='govde', mat='isik'))
    [A.append(top((x, .6 + .045 * (1 - abs(x) * 5), .375), (.026, .026, .012), q, nu=9, dugum='govde')) for x, q in ((-.12, R[0]), (-.04, R[2]), (.04, R[3]), (.12, R[0]))]; [A.append(boru_([(x, .16, .36), (x, .1, .365)], [.006, .006], '#ffd23f', nt=2, nu=5)) for x in np.linspace(-.13, .13, 8)]; [A.append(top((x, .5, z), .06, q, nu=9, dugum='govde')) for x, z, q in ((-.08, -.05, '#ffd23f'), (.07, -.1, '#ffc21f'), (0, -.24, '#ffd23f'), (-.08, -.36, '#ffc21f'), (.08, -.34, '#ffd23f'))]
    for j, z in enumerate((.22, -.12, -.33)): 
        i[f'teker{j}'] = ('govde', (0, .09, z)); [A.append(torna([(0, 0), (.045, 0), (.05, .004), (.085, .0), (.09, .02), (.09, .045), (0, .045)], lambda a, o, P: kar(tek('#26242a', P), renk('#c9ced6'), (np.hypot(P[:, 1] - .09, P[:, 2] - z) < .04) * 1.), (s * .165, .09, z), 18, donme(0, 0, 90 if s < 0 else 90), dugum=f'teker{j}')) for s in (1, -1)]
    return A, i
def semsiye():
    A = []; i = I(donen=('govde', (0, .6, 0))); n = 40; al = np.linspace(0, 1, 8); pr = [(.44 * S(t * 1.35) / S(1.35), .92 - .24 * (1 - C_(t * 1.35)) / (1 - C_(1.35))) for t in al[::-1]]
    d = lambda a, o, P: kar(kar(tek('#e8304a', P), renk('#ffd23f'), yum(.5, .75, S(a * 10) * S(o * 12))), renk('#ffffff'), yum(.07, .03, o)); A.append(torna(pr, d, n=n, dugum='donen')); A.append(torna([(r * .97, y - .012) for r, y in pr[::-1]], '#ffb48a', n=n, dugum='donen')); A.append(boru_([(0, .06, 0), (0, .5, 0), (0, .96, 0)], [.014, .012, .012], ['#7a4a22', '#a56a34'], 'donen')); A.append(top((0, .95, 0), .024, '#ffd23f', nu=8, dugum='donen')); A.append(boru_([(0, .08, 0), (0, .02, .02), (0, .03, .07), (0, .07, .085)], [.018] * 4, '#5a3216', 'donen', n=(1, 0, 0))); [A.append(boru_([(0, .72, 0), (.4 * C_(a), .71, .4 * S(a))], [.005, .005], '#7a4a22', 'donen', 2, 4, n=(0, 1, 0))) for a in np.arange(8) * np.pi / 4]; return A, i
def rafflesia():
    A = []; i = I(); le = lambda t, u: kar(tek('#d5402c', t[:, None]), renk('#ffe2c4'), yum(.55, .8, S(t * 26 + 1) * S(u * 7 + t * 9)))
    for j in range(5): a = j * 2 * np.pi / 5 + np.pi / 2; d = V(C_(a), 0, S(a)); i[f'yaprak{j}'] = ('govde', tuple(d * .15 + V(0, .12, 0))); A.append(serit([d * .1 + V(0, .12, 0), d * .3 + V(0, .17, 0), d * .48 + V(0, .06, 0)], [.12, .19, .07], [.045, .035, .02], (0, 1, 0), le, 14, 12, dugum=f'yaprak{j}'))
    A.append(torna([(.0, .1), (.1, .1), (.2, .14), (.235, .22), (.2, .27), (.13, .265), (.12, .2), (0, .15)], lambda a, o, P: kar(kar(tek('#c2321f', P), renk('#ffd9b0'), yum(.6, .8, S(a * 9) * S(P[:, 1] * 60))), renk('#5a1210'), yum(.2, .16, P[:, 1]) * (np.hypot(P[:, 0], P[:, 2]) < .13)), n=30, dugum='govde')); [A.append(boru_([(.06 * C_(a), .15, .06 * S(a)), (.07 * C_(a), .23, .07 * S(a))], [.012, .005], '#ffb060', nt=3, nu=6)) for a in np.arange(7) * .9]; return A, i
def yaprak():
    A = [serit([(0, .03, 0), (0, .32, .03), (0, .62, .02), (0, .97, -.02)], [.02, .3, .24, .005], [.012, .02, .016, .004], (0, 0, 1), lambda t, u: kar(kar(tek('#4faf3f', t[:, None]), renk('#a6e06a'), yum(.75, .95, np.abs(u))), renk('#2f7f34'), yum(.5, .8, S(t * 46 - np.abs(u) * 5)) * .6), 14, 18, dugum='govde')]; A.append(boru_([(0, -.0, .0), (0, .32, .052), (0, .9, .0)], [.018, .011, .003], '#cdeb8a')); yuz_(A, .5, .075, .03, .055); return A, I()
def fener():
    A = [torna([(.1, .3), (.2, .35), (.285, .47), (.3, .58), (.285, .69), (.2, .81), (.1, .86)], lambda a, o, P: kar(kar(tek('#ff5a2c', P), renk('#ffd86a'), yum(.32, .06, np.abs(P[:, 1] - .58))), renk('#c8281c'), yum(.86, .97, C_(a * 12))), n=48, dugum='govde', mat='isik')]; A.append(torna([(0, .28), (.115, .28), (.115, .32), (0, .32)], '#ffcf3a', dugum='govde')); A.append(torna([(0, .85), (.115, .85), (.115, .89), (0, .89)], '#ffcf3a', dugum='govde')); A.append(boru_([(-.05, .89, 0), (0, .98, 0), (.05, .89, 0)], [.008] * 3, '#8a5a20')); i = I(donen=('govde', (0, .28, 0))); [A.append(boru_([(x, .29, z), (x * 1.6, .15, z * 1.6), (x * 1.3, .02, z * 1.3)], [.009, .009, .004], ['#ffcf3a', '#e8302c'], 'donen', 5, 5)) for x, z in ((0, 0), (.03, .02), (-.03, .02), (0, -.03))]; return A, i
def matruska():
    b = lambda a, o, P: kar(kar(kar(tek('#e8304a', P), renk('#ffd23f'), (np.abs(P[:, 1] - .44) < .022) * 1.), renk('#fff4e4'), leke_(P, (0, .28, .3), (.17, .14, .3)) * (P[:, 2] > 0)), renk('#2a7fc0'), (P[:, 1] < .06) * 1.)
    A = [torna([(0, 0), (.21, 0), (.25, .05), (.285, .18), (.28, .3), (.235, .42), (.2, .48), (.21, .58), (.225, .68), (.2, .82), (.13, .93), (.05, .975), (0, .98)], b, n=36, dugum='govde')]; A.append(top((0, .7, .075), (.165, .165, .155), '#ffe0c2', nu=22, dugum='govde')); [A.append(serit([(0, .86, .16), (s * .09, .82, .17), (s * .15, .7, .15)], [.03, .04, .01], [.02, .02, .01], (0, 0, 1), ['#7a4420'], 7, 7, dugum='govde')) for s in (1, -1)]; [A.append(top((s * .095, .64, .2), (.032, .024, .016), '#ff8f8f', nu=9, dugum='govde')) for s in (1, -1)]; yuz_(A, .71, .06, .02, .222)
    for x, y, r in ((0, .29, .04), (-.09, .24, .028), (.09, .24, .028)): z = .27 - abs(x) * .3; [A.append(top((x + r * C_(a), y + r * S(a), z), (r * .62, r * .62, .012), '#ff5a7a', nu=8, dugum='govde')) for a in np.arange(5) * 1.2566]; A.append(top((x, y, z + .008), (r * .45, r * .45, .012), '#ffd23f', nu=8, dugum='govde'))
    return A, I()
def karnaval():
    A = []; i = I(yelpaze=('govde', (0, .52, -.04))); R = ['#ffd21f', '#1fb86a', '#2a8cff', '#ff3f8f', '#ff8a1f']; h = lambda p: smax(elips((0, .4, .0), (.21, .19, .13))(p), -p[:, 2] - .02, .02); A.append(yap(h, (-.25, .18, -.08), (.25, .62, .18), .0115, lambda P, N: kar(tek('#ffd21f', P), renk('#1fb86a'), leke_(P, (.085, .43, .1), (.075, .055, .3))), dugum='govde'))
    for s in (1, -1): A.append(top((s * .085, .43, .115), (.036, .026, .016), '#ffffff', nu=12, dugum='govde', mat='goz')); A.append(top((s * .085, .43, .13), (.016, .018, .01), '#2a1608', nu=8, dugum='govde', mat='goz')); [A.append(top((s * (.1 + .03 * j), .33 + .02 * j, .11 - .012 * j), .012, '#ff3f8f', nu=7, dugum='govde')) for j in range(3)]
    A.append(serit([(-.075, .315, .115), (0, .285, .13), (.075, .315, .115)], [.006, .02, .006], [.008] * 3, (0, 0, 1), ['#e8304a'], 8, 9, dugum='govde')); A.append(top((0, .56, .1), (.035, .045, .02), '#ff3f8f', nu=10, dugum='govde')); A.append(serit([(-.2, .5, .06), (0, .555, .125), (.2, .5, .06)], [.018, .024, .018], [.012] * 3, (0, 0, 1), ['#fff2b0'], 7, 9, dugum='govde'))
    for sr, (n, L, w) in enumerate(((13, .46, .05), (11, .34, .045))):
        for j in range(n): a = np.radians(-95 + 190 * j / (n - 1)); d = V(S(a), C_(a), 0); k = V(0, .46, -.05 + sr * .03) + d * .14; A.append(serit([k, k + d * L * .55, k + d * L + V(0, 0, .04)], [.014, w, w * .5], [.01, .01, .006], (0, 0, 1), [R[(j + sr * 2) % 5], R[(j + sr * 2) % 5], '#fff6d0'], 7, 8, dugum='yelpaze'))
    A.append(boru_([(0, .24, 0), (0, .02, 0)], [.018, .022], ['#7a4a22'])); [A.append(serit([(0, .21, .02), (s * .06, .13, .03), (s * .03, .03, .03)], [.012, .02, .008], [.006] * 3, (0, 0, 1), [q], 6, 7, dugum='govde')) for s, q in ((1, '#ff3f8f'), (-1, '#2a8cff'))]; return A, i
def buzul(): 
    B = ('#7fc8f0', '#bfeaff', '#ffffff'); return [kristal((x, 0, z), (x * .5, 1, z * .4), h, r, 6, .02, B, j + 1, dugum='govde', mat='mat') for j, (x, z, h, r) in enumerate(((0, 0, .95, .2), (.2, .08, .66, .16), (-.21, .05, .72, .17), (.08, .2, .42, .14), (-.1, .21, .36, .13), (.32, -.02, .38, .12), (-.33, -.03, .36, .12)))], I()
def cadir_kopru():  # kunduzun kütük köprüsü (geçici)
    A = [serit([(-.5, .06 + .012 * (j % 2), z), (0, .07 + .012 * (j % 2), z), (.5, .06 + .012 * (j % 2), z)], [.05] * 3, [.05] * 3, (0, 1, 0), lambda t, u, j=j: kar(tek(('#8a5a30', '#9c6a3a', '#7a4c26')[j % 3], t[:, None]), renk('#e8c690'), np.maximum(yum(.03, .015, t), yum(.97, .985, t))), 9, 10, dugum='govde') for j, z in enumerate(np.linspace(-.2, .2, 5))]; return A, I()
HEP = dict(leylek=leylek, kuzgun=kuzgun, guvercin=guvercin, flamingo=flamingo, penguen=penguen, tavus=tavus, goril=goril, tarsiyer=tarsiyer, dokkaebi=dokkaebi, lemur=lemur, anansi=anansi, bokbocegi=bokbocegi, kelebek=kelebek, balon=balon, aycicek=aycicek, guguk=guguk, lavanta=lavanta, degirmen=degirmen, argan=argan, kaju=kaju, zeytin=zeytin, ejderagac=ejderagac, davul=davul, gokkusagi=gokkusagi, tuy=tuy, sandik=sandik, ucurtma=ucurtma, kamyon=kamyon, semsiye=semsiye, rafflesia=rafflesia, yaprak=yaprak, fener=fener, matruska=matruska, karnaval=karnaval, buzul=buzul, kutukkopru=cadir_kopru)
if __name__ == '__main__':
    import traceback
    for a in sys.argv[1:] or HEP:
        try: kaydet(a, *HEP[a]())
        except Exception as e: print(a, 'HATA', e); traceback.print_exc(limit=-3)
