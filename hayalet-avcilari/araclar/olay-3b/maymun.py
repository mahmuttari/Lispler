# OLY1: hırsız maymun (uzun kuyruklu makak), 3B. Boy ~1; +y yukarı, +z öne. Kemikler: govde, gogus, bas, kol/onkol/el, bacak/baldir/ayak (_L/_R), kuyruk1-4, kese
from parcalar import *
from kil import glb
from sade import sade
import sys
KURK, KOYU, ACIKK, YUZ, TEN = map(renk, ('#a05c26', '#5f3214', '#f6d9a2', '#ffc49a', '#d98363'))
def kur():
    isk = {}; B = lambda a, u, p, *e: isk.__setitem__(a, (u, tuple(p), *e)); A = []
    B('kok', None, (0, 0, 0)); B('govde', 'kok', (0, .335, -.01)); B('gogus', 'govde', (0, .47, 0)); B('bas', 'gogus', (0, .625, .005))
    om, dr, bl, el = (.10, .565, 0), (.2, .43, -.012), (.245, .285, .02), (.255, .235, .035); ka, di, bk = (.075, .31, -.01), (.105, .18, .03), (.1, .06, -.01)
    for s, y in ((1, 'L'), (-1, 'R')):
        m = lambda p: (s * p[0], *p[1:])
        B('kol_' + y, 'gogus', m(om)); B('onkol_' + y, 'kol_' + y, m(dr)); B('el_' + y, 'onkol_' + y, m(bl)); B('bacak_' + y, 'govde', m(ka)); B('baldir_' + y, 'bacak_' + y, m(di)); B('ayak_' + y, 'baldir_' + y, m(bk))
    ku = [(0, .31, -.085), (0, .235, -.2), (0, .235, -.35), (0, .36, -.47), (0, .53, -.485), (0, .63, -.40), (0, .60, -.325)]; kr = [.036, .032, .029, .028, .029, .031, .02]
    eg = egri(ku, kr, 24); kb = [kapsul(*x) for x in eg]
    for i in range(4): B(f'kuyruk{i + 1}', f'kuyruk{i}' if i else 'govde', eg[i * 6][0])
    # --- gövde, kollar, bacaklar, kuyruk: tek deri ---
    parmak = [kapsul((.232 + i * .021, .222, .05), (.228 + i * .025, .178, .062), .0125, .0105) for i in range(3)] + [kapsul((.232, .245, .05), (.205, .215, .075), .0125, .01)]
    ap = [kapsul((.074 + i * .022, .026, .07), (.07 + i * .026, .02, .118), .0165, .014) for i in range(3)] + [kapsul((.07, .026, .03), (.04, .02, .06), .0155, .012)]
    kol = birlik([kapsul(om, dr, .05, .038)], .02); on = birlik([kapsul(dr, bl, .04, .031), kapsul((.215, .39, -.02), (.232, .32, -.03), .026, .008)], .02); eli = birlik([elips(el, (.033, .032, .028))] + parmak, .008)
    bac = kapsul(ka, di, .068, .047); bal = kapsul(di, bk, .046, .031); aya = birlik([elips((.095, .032, .035), (.036, .028, .062))] + ap, .009)
    uz = [('kol', kol), ('onkol', on), ('el', eli), ('bacak', bac), ('baldir', bal), ('ayak', aya)]
    gv = [('govde', birlik([elips((0, .35, -.01), (.105, .075, .092)), elips((0, .415, .012), (.112, .11, .1))], .05)), ('gogus', birlik([elips((0, .53, 0), (.112, .095, .088)), kapsul((0, .57, 0), (0, .64, .005), .075, .07)], .05))]
    kf = lambda p: np.min([f(p) for f in kb], 0); ana = birlik([f for _, f in gv], .05); tut = ayna(birlik([kapsul((.17, .50, -.02), (.215, .455, -.075), .03, .004), kapsul((.15, .56, -.03), (.185, .535, -.09), .03, .004), kapsul((.09, .23, -.05), (.1, .175, -.095), .03, .004), kapsul((.05, .60, -.05), (.06, .56, -.13), .035, .005), kapsul((.03, .50, -.06), (.03, .44, -.135), .035, .005)], .01)); uz_ = ayna(birlik([kol, on, eli, bac, bal, aya], .016)); uz0 = uz_; uz_ = lambda p: smin(uz0(p), tut(p), .022)
    f = lambda p: smin(smin(ana(p), uz_(p), .03), kf(p), .03); yan = lambda g, s: lambda p: ayna(g)(p) + 9 * (p[:, 0] * s < 0)
    ag_ = lambda P: agirlik(P, gv + [(a + '_' + y, yan(g, s)) for a, g in uz for s, y in ((1, 'L'), (-1, 'R'))] + [(f'kuyruk{1 + i // 6}', g) for i, g in enumerate(kb)], .017)
    def boya(P, N):
        c = kar(np.tile(KURK, (len(P), 1)), KOYU, yum(.0, -.09, P[:, 2]) * .55 * (np.abs(P[:, 0]) < .14)); kn = (np.c_[P[:, 0] / .085, (P[:, 1] - .43) / .15]); c = kar(c, ACIKK, yum(1.05, .8, np.linalg.norm(kn, axis=1)) * yum(.03, .06, P[:, 2]) * (kf(P) > .05))
        x = np.c_[np.abs(P[:, 0]), P[:, 1:]]; c = kar(c, TEN, np.maximum(yum(.012, .003, eli(x)), yum(.012, .003, aya(x)))); c = kar(c, KOYU, yum(-.38, -.47, P[:, 2]) * .75); return c * (1 + .06 * np.sin(P[:, 1] * 95 + np.sin(P[:, 0] * 60) * 1.5) * (N[:, 2] < .6))[:, None]
    A.append(yap(f, (-.31, -.005, -.54), (.31, .7, .15), .0095, boya, kemik=ag_, guc=1.1))
    # --- kafa ---
    ham = birlik([elips((0, .765, .0), (.168, .15, .145)), elips((0, .715, .02), (.158, .1, .125)), elips((0, .695, .12), (.094, .066, .07)), elips((.0, .735, .125), (.045, .035, .062)), ayna(elips((.06, .805, .115), (.06, .026, .032)))], .035)
    ks = [kapsul((.13, .70 + i * .028, .05), (.205 + (i == 1) * .012, .665 + i * .032, .015), .03, .004) for i in range(3)]; tp = [kapsul((x * .4, .89, -.01), (x, .985 - abs(x) * 1.1, z), .034, .004) for x, z in ((0, .035), (.045, -.01), (-.045, .0), (.012, -.05))]
    ham2 = birlik([ham, ayna(birlik(ks, .015))] + tp, .024)
    def yuz_m(P):  # kalp biçimli açık yüz: iki göz çevresi + ağız
        x = np.abs(P[:, 0]); g = np.linalg.norm(np.c_[(x - .062) / .074, (P[:, 1] - .775) / .068], axis=1); b = np.linalg.norm(np.c_[x / .125, (P[:, 1] - .70) / .082], axis=1); return yum(1.06, .94, np.minimum(g, b)) * yum(.04, .07, P[:, 2])
    def yr(P, N, c):
        c = kar(c, KOYU, yum(.86, .94, P[:, 1]) * .6); return c * (1 + .05 * np.sin(P[:, 1] * 90 + np.abs(P[:, 0]) * 50) * (yuz_m(P) < .1))[:, None]
    import parcalar; parcalar.ACIK = YUZ
    q, _ = kafa(ham2, .06, .074, .69, .05, .022, KURK, yuz_m, [(.105, .715, .1, .04)], lo=(-.25, .56, -.18), hi=(.25, 1.02, .23), h=.0085, ek_renk=yr); A += q
    z = onz(ham2, V(.017), V(.738))[0]; A += [yap(elips((s * .016, .738, z), (.0085, .006, .006)), (s * .016 - .02, .72, z - .02), (s * .016 + .02, .756, z + .02), .004, KOYU * .5, dugum='bas') for s in (1, -1)]
    ke = lambda p: smax(elips((.178, .79, -.01), (.066, .072, .03), (0, 25, 0))(p), -elips((.186, .787, .018), (.044, .05, .024), (0, 25, 0))(p), .008)
    k = yap(ke, (.09, .70, -.07), (.27, .88, .05), .0075, lambda P, N: kar(np.tile(KURK, (len(P), 1)), YUZ, yum(.012, .004, elips((.186, .787, .018), (.044, .05, .024), (0, 25, 0))(P))), dugum='bas'); A += [k, aynala(k)]
    z = onz(ham2, V(.062), V(.782))[0]; gozler(isk, (0, 0, 0), (1, 1, 1), (0, 0), YUZ); A += gozler(isk, (.062, .782, z - .016), (.043, .049, .032), (-4, 12), YUZ * .92, ('#1c0f08', '#6b3a14', '#c98a35'))
    xs = V(.03, .062, .1); ys = V(.838, .853, .842); zs = onz(ham2, xs, ys)
    for s, y in ((1, 'L'), (-1, 'R')): B('kas_' + y, 'bas', (s * .062, .85, zs[1])); A.append(yap(birlik([kapsul((s * xs[i], ys[i], zs[i]), (s * xs[i + 1], ys[i + 1], zs[i + 1]), (.007, .0115)[i], (.0115, .005)[i]) for i in (0, 1)], .006), (min(s * .02, s * .115), .815, zs.min() - .03), (max(s * .02, s * .115), .88, zs.max() + .03), .0055, KOYU * .7, dugum='kas_' + y))
    # kafa büyütme: küçük ekranda yüz okunur (boyundan 1.2 kat)
    k0, s = V(0, .625, .005), 1.2
    for p in A:
        if p.dugum == 'bas' or p.dugum.startswith('kas_'): p.P = k0 + (p.P - k0) * s; p.morf = {k: v * s for k, v in p.morf.items()}
    for a, x in list(isk.items()):
        if a.startswith(('kas_', 'goz_', 'iris_', 'kapak')): e = dict(x[2]) if len(x) > 2 else None; isk[a] = (x[0], tuple(k0 + (V(*x[1]) - k0) * s)) + ((({**e, 'scale': [v * s for v in e['scale']]} if 'scale' in e else e),) if e else ())
    # --- çalınan kese (yalnız kaçarken görünür): sağ elde ---
    B('kese', 'el_R', (-.25, .185, .06)); c = V(-.25, .10, .075); DE, IP, AL = map(renk, ('#8a4b1f', '#f3c23c', '#ffcf3a'))
    kg = birlik([elips(c, (.082, .078, .076)), kapsul(c + V(0, .05, 0), c + V(0, .092, -.004), .036, .03), elips(c + V(0, .108, -.004), (.05, .02, .046))], .02)
    A.append(yap(kg, c - .14, c + .15, .009, lambda P, N: kar(np.tile(DE, (len(P), 1)), IP, yum(.013, .009, np.abs(P[:, 1] - c[1] - .084))) * (1 + .1 * np.cos(np.arctan2(P[:, 0] - c[0], P[:, 2] - c[2]) * 9) * yum(.0, .08, P[:, 1] - c[1]))[:, None], dugum='kese'))
    pr = lambda q, d: (lambda p: smax(np.linalg.norm(((p - q) @ donme(*d))[:, :2], axis=1) - .034, np.abs(((p - q) @ donme(*d))[:, 2]) - .008, .005))
    for q, d in ((c + V(.0, .0, .078), (0, 0, 0)), (c + V(.03, .125, .02), (-30, 30, 0)), (c + V(-.025, .128, -.005), (-10, -40, 0))): A.append(yap(pr(q, d), q - .05, q + .05, .006, AL, dugum='kese'))
    return A, isk
M = {'mat': {'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .7}}, 'goz': {'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .18}}, 'isik': {'pbrMetallicRoughness': {}, 'extensions': {'KHR_materials_unlit': {}}}}
if __name__ == '__main__':
    A, isk = kur(); n = sum(len(p.P) for p in A); tol = float(sys.argv[1]) if len(sys.argv) > 1 else .0024
    for p in A:
        if len(p.P) > 200 and p.mat == 'mat' and not (len(isk[p.dugum]) > 2 and isk[p.dugum][2].get('birim')): sade(p, tol=tol)
    print(n, '->', sum(len(p.P) for p in A)); kul = [m for m in M if any(p.mat == m for p in A)]; glb('model/olay-maymun.glb', A, isk, {m: M[m] for m in kul})
