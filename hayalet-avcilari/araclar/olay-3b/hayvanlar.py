# OLY3: dört ayaklı olay hayvanları. python hayvanlar.py [ad ...]
from ortak3b import *
import sys
cizgili = lambda P, k, f=0: np.cos(P[:, 2] * k + np.sin(P[:, 1] * 22) * .9 + f)
def boynuz_(A, ns, rs, C=('#8d7355', '#e6d3b0'), halka=4): b = boynuz(ns, rs, C, h=.0085, halka=halka); A.extend([b, aynala(b)])
def tutam_(A, ns, r, C, dugum='bas', n=(0, 0, 1), ayna_=False, kal=.6): p = serit(ns, [r * .5, r, r * .6, .002], [r * .5 * kal, r * kal, r * .5 * kal, .002], n, C, 10, 9, dugum=dugum); A.append(p); A.append(aynala(p)) if ayna_ else None
def keci():
    b = lambda P, N: kar(kar(tek('#f3ead8', P), renk('#8a5a34'), yum(.0, .12, P[:, 2] + .5 * (P[:, 1] - .45) + .04 * np.sin(P[:, 1] * 30))), renk('#fff8ea'), yum(-.3, -.8, N[:, 1]) * .7)
    kb = lambda P, N: kar(tek('#8a5a34', P), renk('#fff4e0'), np.maximum(yum(.03, .018, X_(P)) * (P[:, 2] > .3), yum(.44, .5, P[:, 2])))
    def ek(A, i, B, h):
        boynuz_(A, [(.045, .80, .30), (.06, .89, .25), (.085, .93, .15), (.11, .90, .07)], [.028, .026, .018, .006], halka=6); kulak(A, 'sivri', (.075, .765, .30), .13, '#8a5a34', '#f0b8a0', yat=105, en=.5); goz(A, h, .062, .745, .026, '#3a2208', ak='#ffe9a8'); burun(A, h, .655, .014, x=.018); agiz(A, h, .625, .035)
        tutam_(A, [(0, .645, .415), (0, .60, .42), (0, .55, .425), (0, .50, .41)], .028, ['#fff4e0', '#e8dcc4'])
    return dort(dict(g=[(.44, .10, .115, .13, .15), (.45, -.08, .125, .14, .16)], on=(.075, .38, .14), ar=(.08, .38, -.16), r=(.05, .026), ayak=(.032, .03, .038, '#4a3527'), boyun=(.52, .2), boyn=[(.5, .17, .085), (.68, .3, .06)], kafa=[(.74, .33, .072, .075, .08), (.67, .42, .048, .05, .08)], kuyruk=([(.52, -.23), (.57, -.28), (.6, -.31)], [.03, .028, .012]), boya=b, kboya=kb, ek=ek))
def tilki_(ana, kar_, siyah, kul, kulr=.13, kuyb=1., maske=None, ad=''):
    def b(P, N): c = kar(tek(ana, P), renk(kar_), yum(-.2, -.75, N[:, 1])); c = kar(c, renk(siyah), yum(.13, .06, P[:, 1]) * (P[:, 2] > -.24) * (.0 if ad == 'fenek' else .9)); return c
    def kb(P, N):
        c = kar(tek(ana, P), renk(kar_), np.maximum(yum(.47, .43, P[:, 1] - .35 * np.maximum(X_(P) - .04, 0)), leke_(P, (.055, .56, .36), (.03, .018, .08)) * (ad != 'rakun')))
        if maske: c = kar(kar(c, renk(kar_), leke_(P, (.06, .535, .33), (.085, .05, .1))), renk(maske), leke_(P, (.075, .495, .33), (.062, .034, .12)))
        return c
    def ek(A, i, B, h):
        kulak(A, 'sivri' if ad != 'rakun' else 'yuvarlak', (.075, .565, .23), kul, ana, '#f6c9b0' if ad == 'fenek' else '#e8d8cc', yat=22, en=.62, don=10); goz(A, h, .058, .505, .027, '#1c0f08', ak='#5a3312' if ad != 'rakun' else '#ffffff'); burun(A, h, .445, .02); agiz(A, h, .412, .03)
    zk = kuyb; ku = ([(.32, -.2), (.33, -.32 * zk), (.42, -.44 * zk), (.55, -.5 * zk), (.64, -.47 * zk)], [.035, .062, kulr * .62, .066, .012])
    def b2(P, N):
        c = b(P, N); z = P[:, 2] < -.2
        return kar(c, renk(siyah), z * (yum(.2, .5, np.sin(np.hypot(P[:, 2] + .2, P[:, 1] - .3) * 62)))) if ad in ('rakun', 'tanuki') else kar(c, renk(kar_ if ad != 'fenek' else siyah), z * yum(.55, .6, P[:, 1]))
    return dort(dict(g=[(.29, .08, .098, .095, .12), (.29, -.08, .1, .1, .13)], on=(.06, .24, .12), ar=(.065, .24, -.12), r=(.042, .026), ayak=(.032, .024, .042, None), boyun=(.36, .15), boyn=[(.34, .12, .07), (.44, .22, .075)], kafa=[(.5, .25, .115, .098, .1), (.45, .34, .05, .042, .07)], kuyruk=ku, boya=b2, kboya=kb, ek=ek))
def fenek(): return tilki_('#eec188', '#fff3dc', '#5b3a22', .27, .12, 1, ad='fenek')
def rakun(): return tilki_('#8e8a88', '#f1ece6', '#33302f', .1, .15, 1, '#2b2727', 'rakun')
def fil():
    G = '#8f9bab'; b = lambda P, N: kar(tek(G, P), renk('#a9b3c0'), yum(.2, .8, N[:, 1])) * (1 + .03 * np.sin(P[:, 1] * 120))[:, None]
    def ek(A, i, B, h):
        ns = [(0, .50, .43), (0, .40, .51), (0, .28, .53), (0, .18, .52), (0, .13, .57), (0, .16, .62)]; rs = [.068, .058, .046, .038, .034, .03]; eg = egri(ns, rs, 15); kb = [kapsul(*x) for x in eg]
        for j in range(3): B(f'hortum{j + 1}', f'hortum{j}' if j else 'bas', eg[j * 5][0])
        A.append(yap(lambda p: np.min([f(p) for f in kb], 0), (-.09, .08, .33), (.09, .6, .68), .0105, lambda P, N: tek(G, P) * (1 - .12 * (np.sin(P[:, 1] * 150) > .6))[:, None], kemik=lambda P: agirlik(P, [(f'hortum{1 + j // 5}', f) for j, f in enumerate(kb)], .02)))
        k = yap(lambda p: smax(elips((.255, .57, .2), (.16, .19, .035), (0, -28, 0))(p), -elips((.27, .565, .235), (.12, .145, .03), (0, -28, 0))(p), .012), (.05, .33, .02), (.46, .8, .36), .0125, lambda P, N: kar(tek(G, P), renk('#d9a7ac'), yum(.02, .004, elips((.27, .565, .235), (.12, .145, .03), (0, -28, 0))(P)))); 
        for s, y in ((1, 'L'), (-1, 'R')): B('kulak_' + y, 'bas', (s * .12, .6, .24))
        k.dugum = 'kulak_L'; A.extend([k, aynala(k)]); boynuz_(A, [(.062, .47, .40), (.085, .40, .47), (.095, .37, .55), (.09, .39, .61)], [.022, .021, .016, .006], ('#efe3cb', '#fffdf4'), 0); goz(A, h, .1, .62, .024, '#1e130c'); 
    return dort(dict(g=[(.46, .06, .2, .2, .2), (.45, -.14, .205, .21, .2)], on=(.12, .36, .12), ar=(.125, .36, -.2), r=(.078, .066), ayak=(.074, .04, .078, '#c9c2b4'), but=1.1, boyun=(.56, .2), boyn=[(.52, .18, .14), (.58, .27, .13)], kafa=[(.61, .30, .145, .15, .13), (.53, .39, .08, .09, .08)], kuyruk=([(.52, -.33), (.44, -.38), (.33, -.39), (.24, -.38)], [.022, .014, .012, .02]), boya=b, ek=ek, h=.0145, kh=.012, k1=.09))
def at_(ana, K2, ek, **o):  # uzun bacaklılar
    q = dict(g=[(.5, .1, .105, .125, .15), (.51, -.1, .11, .13, .16)], on=(.065, .43, .15), ar=(.07, .43, -.17), r=(.05, .025), ayak=(.03, .032, .036, '#3a2b22'), boyun=(.57, .2), boyn=[(.55, .17, .08), (.76, .34, .055)], kafa=[(.8, .37, .062, .064, .075), (.75, .46, .042, .045, .08)], kuyruk=([(.56, -.26), (.48, -.31), (.36, -.31)], [.018, .013, .026]), boya=ana, kboya=K2, ek=ek); q.update(o); return dort(q)
def okapi():
    def b(P, N): bant = (P[:, 1] < .5) & ((P[:, 2] < -.05) | (P[:, 1] < .36)); c = tek('#5b2c22', P); return kar(c, renk('#fff6e6'), bant * yum(-.1, .25, np.sin(P[:, 1] * 95 + P[:, 2] * 12)) * yum(.52, .46, P[:, 1]))
    kb = lambda P, N: kar(tek('#5b2c22', P), renk('#f4e6d6'), leke_(P, (.04, .77, .42), (.045, .045, .06))) * (1 - .6 * yum(.49, .52, P[:, 2]))[:, None]
    def ek(A, i, B, h): boynuz_(A, [(.03, .855, .36), (.035, .89, .345), (.037, .91, .335)], [.016, .015, .01], ('#5b2c22', '#c9a184'), 0); kulak(A, 'sivri', (.06, .82, .33), .14, '#5b2c22', '#e9b9a4', yat=58, en=.62); goz(A, h, .053, .815, .023); burun(A, h, .745, .009, x=.017); agiz(A, h, .72, .028)
    return at_(b, kb, ek)
def gnu():
    b = lambda P, N: kar(tek('#6f6a70', P), renk('#3d3a42'), yum(.3, .7, np.sin(P[:, 2] * 70)) * (P[:, 2] > -.02) * (P[:, 1] > .42) * .8); kb = lambda P, N: kar(tek('#6f6a70', P), renk('#2c2a30'), yum(.36, .42, P[:, 2]))
    def ek(A, i, B, h):
        boynuz_(A, [(.03, .74, .36), (.11, .70, .36), (.155, .74, .355), (.135, .82, .35)], [.03, .026, .018, .005], ('#3a332e', '#8a7c6c'), 0); kulak(A, 'sivri', (.06, .72, .31), .11, '#6f6a70', '#cc9999', yat=105); goz(A, h, .055, .69, .023); burun(A, h, .59, .011, x=.022)
        tutam_(A, [(0, .56, .42), (0, .50, .41), (0, .44, .39), (0, .38, .37)], .04, ['#2c2a30', '#1c1a20']); tutam_(A, [(0, .60, .2), (0, .72, .22), (0, .74, .3), (0, .72, .36)], .035, ['#2c2a30', '#1c1a20'], n=(1, 0, 0))
    return at_(b, kb, ek, boyun=(.57, .2), boyn=[(.55, .17, .1), (.64, .3, .07)], kafa=[(.68, .36, .068, .07, .075), (.6, .43, .052, .055, .08)])
def deve():
    b = lambda P, N: kar(tek('#d9a566', P), renk('#b87f45'), yum(.66, .78, P[:, 1]) * .8)
    def ek(A, i, B, h):
        kulak(A, 'yuvarlak', (.05, .94, .33), .05, '#c08a50', '#7a5030', yat=25); goz(A, h, .053, .92, .023, '#2a1608'); burun(A, h, .868, .009, x=.018); agiz(A, h, .838, .03)
        e = lambda y, r: elips((0, y, -.03), r); K_ = lambda p: smax(np.maximum(birlik([elips((0, .52, -.0), (.125, .15, .2)), elips((0, .66, -.03), (.085, .12, .11))], .08)(p) - .014, np.abs(p[:, 2] + .02) - .115), .42 - p[:, 1], .012)
        def rn(P, N): t = P[:, 1] * 46; c = tek('#c62f3a', P); c = kar(c, renk('#ffcf3a'), yum(.55, .75, np.sin(t))); c = kar(c, renk('#1f7fb8'), yum(.75, .9, np.sin(t * .5 + 1))); return kar(c, renk('#ffcf3a'), yum(.455, .445, P[:, 1]))
        A.append(yap(K_, (-.2, .38, -.2), (.2, .85, .16), .012, rn, dugum='govde'))
    return at_(b, b, ek, g=[(.52, .09, .11, .13, .15), (.52, -.1, .11, .13, .16), (.66, -.03, .07, .11, .1)], boyun=(.52, .2), boyn=[(.5, .18, .075), (.52, .28, .06), (.72, .34, .05), (.86, .33, .048)], kafa=[(.905, .36, .058, .056, .07), (.87, .44, .044, .044, .072)], on=(.065, .43, .14), ar=(.07, .43, -.16), ayak=(.038, .024, .045, '#b88a5a'), kx=.08)
def manda():
    b = lambda P, N: kar(tek('#4b4a52', P), renk('#6d6b75'), yum(.2, .9, N[:, 1]) * .7); kb = lambda P, N: kar(tek('#4b4a52', P), renk('#a59a98'), yum(.44, .5, P[:, 2]))
    def ek(A, i, B, h): boynuz_(A, [(.06, .64, .31), (.17, .67, .27), (.25, .65, .18), (.27, .68, .08)], [.036, .034, .026, .006], ('#2f2b2c', '#7d736c'), 7); kulak(A, 'sivri', (.09, .59, .28), .12, '#4b4a52', '#c99a98', yat=108); goz(A, h, .075, .58, .024); burun(A, h, .5, .013, x=.03); agiz(A, h, .455, .045)
    return dort(dict(g=[(.42, .09, .155, .155, .17), (.42, -.12, .16, .16, .18)], on=(.095, .34, .14), ar=(.1, .34, -.2), r=(.066, .042), ayak=(.044, .034, .05, '#26221f'), boyun=(.5, .2), boyn=[(.47, .18, .12), (.55, .28, .095)], kafa=[(.58, .32, .095, .09, .09), (.5, .42, .068, .062, .085)], kuyruk=([(.5, -.3), (.42, -.35), (.28, -.35)], [.02, .013, .03]), boya=b, kboya=kb, ek=ek, h=.0135))
def kaplan():
    def b(P, N): c = kar(tek('#f08a24', P), renk('#fff4e2'), yum(-.25, -.7, N[:, 1])); return kar(c, renk('#2a1712'), yum(.5, .72, np.abs(np.sin(P[:, 2] * 34 + np.sin(X_(P) * 28 + P[:, 1] * 14) * .8))) * yum(-.55, -.2, N[:, 1]) * yum(.05, .1, P[:, 1]))
    def kb(P, N):
        c = kar(tek('#f08a24', P), renk('#fff8ec'), np.maximum(leke_(P, (.05, .455, .4), (.085, .062, .1)), leke_(P, (.062, .60, .36), (.032, .028, .1)))); q = np.maximum(leke_(P, (.0, .665, .3), (.02, .05, .15)), np.maximum(leke_(P, (.055, .68, .28), (.012, .035, .12)), np.maximum(leke_(P, (.155, .545, .26), (.05, .012, .1)), leke_(P, (.155, .5, .26), (.05, .011, .1))))); return kar(c, renk('#2a1712'), q)
    def ek(A, i, B, h): kulak(A, 'yuvarlak', (.1, .62, .25), .085, '#f08a24', '#fff0e0', yat=32); goz(A, h, .062, .555, .028, '#1c1008', ak='#ffd84a'); burun(A, h, .497, .022, '#d86a72'); agiz(A, h, .452, .045)
    return dort(dict(g=[(.33, .1, .125, .12, .15), (.33, -.12, .12, .115, .17)], on=(.08, .28, .15), ar=(.08, .28, -.2), r=(.056, .04), ayak=(.05, .034, .06, None), boyun=(.42, .19), boyn=[(.39, .16, .1), (.47, .24, .1)], kafa=[(.55, .27, .148, .125, .12), (.48, .37, .075, .055, .065)], kuyruk=([(.38, -.28), (.34, -.4), (.42, -.5), (.56, -.52), (.62, -.47)], [.032, .03, .028, .028, .024]), boya=b, kboya=kb, ek=ek, h=.0125))
def panda():
    b = lambda P, N: kar(tek('#fbf8f2', P), renk('#26242a'), np.maximum(yum(.05, .09, P[:, 2]) * yum(.46, .40, np.abs(P[:, 2] - .16) + .3 * 0 + np.where(P[:, 1] > .1, .3, .2)), yum(.23, .19, P[:, 1])))
    kb = lambda P, N: kar(tek('#fbf8f2', P), renk('#26242a'), leke_(P, (.068, .525, .36), (.043, .05, .09)))
    def ek(A, i, B, h): kulak(A, 'yuvarlak', (.105, .62, .21), .09, '#26242a', '#3c3942', yat=34); goz(A, h, .063, .53, .024, '#120c0a', ak='#5a3c28'); burun(A, h, .485, .021); agiz(A, h, .447, .032)
    return dort(dict(g=[(.32, .09, .155, .15, .15), (.31, -.1, .17, .165, .17)], on=(.1, .25, .13), ar=(.105, .24, -.15), r=(.066, .054), ayak=(.056, .036, .062, '#26242a'), but=1.1, boyun=(.42, .17), boyn=[(.38, .13, .11), (.46, .2, .11)], kafa=[(.54, .23, .158, .135, .13), (.475, .33, .07, .055, .062)], kuyruk=([(.33, -.26), (.34, -.29), (.35, -.31)], [.04, .038, .03]), boya=b, kboya=kb, ek=ek, h=.0135))
def kunduz():
    b = lambda P, N: kar(tek('#8a5630', P), renk('#c89a68'), yum(-.2, -.8, N[:, 1])); kb = lambda P, N: kar(tek('#8a5630', P), renk('#d9b083'), leke_(P, (.03, .355, .38), (.07, .045, .07)))
    def ek(A, i, B, h):
        kulak(A, 'yuvarlak', (.085, .47, .2), .05, '#6f4224', '#b98a68', yat=35); goz(A, h, .055, .43, .023); burun(A, h, .392, .023); z = onz(h, V(0.), V(.335))[0]
        for s in (1, -1): A.append(yap(lambda p, s=s: smax(np.max(np.abs(p - V(s * .013, .315, z)) - V(.0115, .026, .006), 1), -9 + 0 * p[:, 0], .004), (s * .013 - .03, .27, z - .03), (s * .013 + .03, .36, z + .03), .005, '#fff6e0' and renk('#fff6e0'), dugum='bas'))
        T = elips((0, .1, -.42), (.1, .024, .19), (8, 0, 0)); A.append(yap(T, (-.13, .02, -.65), (.13, .2, -.2), .0105, lambda P, N: tek('#4d3324', P) * (1 - .28 * ((np.sin((P[:, 0] + P[:, 2]) * 110) > .75) | (np.sin((P[:, 0] - P[:, 2]) * 110) > .75)))[:, None], dugum='kuyruk1'))
    return dort(dict(g=[(.2, .05, .12, .12, .14), (.2, -.1, .145, .145, .16)], on=(.075, .13, .1), ar=(.085, .13, -.13), r=(.042, .032), ayak=(.04, .024, .05, '#4d3324'), boyun=(.28, .13), boyn=[(.26, .1, .09), (.34, .18, .09)], kafa=[(.4, .21, .115, .1, .11), (.36, .3, .062, .05, .055)], kuyruk=([(.13, -.22), (.11, -.27), (.1, -.3)], [.05, .04, .03]), boya=b, kboya=kb, ek=ek))
def lama():
    Y = '#f7ead2'; b = lambda P, N: tek(Y, P) * (1 - .1 * yum(.2, .9, np.sin(P[:, 2] * 85) * np.sin(P[:, 1] * 85)))[:, None]; kb = lambda P, N: kar(b(P, N), renk('#c99a6a'), yum(.44, .49, P[:, 2]))
    def ek(A, i, B, h):
        kulak(A, 'sivri', (.04, .93, .32), .13, Y, '#eab6a4', yat=12, en=.42); goz(A, h, .054, .885, .024); burun(A, h, .838, .015, '#6a4030'); agiz(A, h, .805, .03, gul=.012); [tutam_(A, [(x, .925, .33), (x * 1.3, .96, .37), (x * 1.6, .95, .41), (x * 1.6, .92, .43)], .026, [Y, '#e6d3b0']) for x in (0, .025, -.025)]
        G = birlik([elips((0, .5, .1), (.12, .14, .16)), elips((0, .51, -.1), (.125, .145, .17))], .06); K_ = lambda p: smax(np.maximum(G(p) - .02, np.abs(p[:, 2]) - .11), .43 - p[:, 1], .012)
        def rn(P, N): c = tek('#e0344a', P); z = P[:, 2] * 62; c = kar(c, renk('#29b0a4'), yum(.5, .7, np.sin(z))); c = kar(c, renk('#ffd23f'), yum(.5, .7, np.cos(z * 2)) * .9); return kar(c, renk('#ffd23f'), yum(.46, .45, P[:, 1]))
        A.append(yap(K_, (-.2, .4, -.15), (.2, .72, .15), .0115, rn, dugum='govde'))
    return at_(b, kb, ek, g=[(.5, .1, .12, .14, .16), (.51, -.1, .125, .145, .17)], r=(.054, .034), ayak=(.032, .03, .038, '#6b5240'), boyn=[(.55, .17, .095), (.72, .27, .07), (.84, .31, .065)], kafa=[(.88, .33, .07, .068, .078), (.835, .42, .045, .044, .066)], kuyruk=([(.58, -.26), (.6, -.31), (.56, -.35)], [.04, .045, .015]))
def komodo():
    b = lambda P, N: kar(tek('#6e6a4a', P), renk('#b9ab74'), yum(-.3, -.85, N[:, 1])) * (1 + .13 * np.sin(P[:, 2] * 120) * np.sin(P[:, 0] * 120 + P[:, 1] * 90))[:, None]
    def ek(A, i, B, h):
        goz(A, h, .055, .275, .02, '#1a1206', ak='#ffc93c'); burun(A, h, .243, .007, x=.018, C='#33301f'); agiz(A, h, .205, .06, gul=.018); dl = lambda s: serit([(0, .2, .56), (0, .197, .64), (s * .012, .19, .69), (s * .034, .185, .735)], [.009, .009, .007, .002], [.004] * 4, (0, 1, 0), ['#e2466a'], 6, 8, dugum='dil'); B('dil', 'bas', (0, .2, .53)); A.extend([dl(1), dl(-1)])
        for z in np.linspace(.12, -.3, 8): A.append(top((0, .275 - .28 * abs(z + .06) * (z < -.06) * .55, z), (.008, .022, .018), '#4c4932', nu=8, dugum='govde'))
    return dort(dict(g=[(.17, .08, .105, .085, .15), (.17, -.1, .11, .09, .17)], on=(.13, .15, .13), ar=(.13, .15, -.16), r=(.04, .033), ayak=(.045, .022, .062, '#3d3a26'), boyun=(.2, .2), boyn=[(.19, .16, .075), (.225, .32, .06)], kafa=[(.24, .37, .072, .055, .085), (.225, .47, .052, .036, .085)], kuyruk=([(.17, -.24), (.11, -.42), (.07, -.62), (.06, -.82), (.08, -.98)], [.075, .056, .038, .022, .006]), boya=b, ek=ek))
def pinata():
    R = ['#ff3f7f', '#ffb21a', '#22c1a6', '#5a7dff', '#ff7a1f', '#b05cff']
    def b(P, N): i = np.floor((P[:, 1] + .012 * np.abs(np.sin(P[:, 2] * 70 + P[:, 0] * 70))) / .062).astype(int) % 6; return np.array([renk(c) for c in R])[i] * (.86 + .14 * np.abs(np.sin(P[:, 1] / .062 * np.pi)))[:, None]
    def ek(A, i, B, h):
        kulak(A, 'sivri', (.045, .80, .28), .19, '#ff3f7f', '#ffe08a', yat=14, en=.42); goz(A, h, .068, .755, .03, '#20120a', ak='#ffffff'); burun(A, h, .655, .011, x=.022); agiz(A, h, .625, .04)
        [tutam_(A, [(0, y, z), (0, y + .05, z - .03), (0, y + .06, z - .07), (0, y + .03, z - .1)], .03, [c, c], n=(1, 0, 0)) for y, z, c in ((.80, .24, '#ffb21a'), (.74, .2, '#22c1a6'), (.68, .17, '#5a7dff'), (.62, .14, '#ff7a1f'))]
    return dort(dict(g=[(.44, .1, .13, .13, .15), (.44, -.1, .135, .135, .16)], on=(.08, .37, .14), ar=(.08, .37, -.16), r=(.054, .046), ayak=(.05, .04, .05, '#ffb21a'), but=1.05, boyun=(.52, .18), boyn=[(.5, .16, .095), (.68, .28, .075)], kafa=[(.745, .31, .085, .085, .085), (.68, .4, .06, .058, .08)], kuyruk=([(.52, -.25), (.46, -.33), (.36, -.36)], [.025, .03, .045]), boya=b, kboya=b, ek=ek))
def tanuki(): return tilki_('#a87a4c', '#f3e2c6', '#4a3122', .09, .16, .85, '#4a2f20', 'tanuki')
HEP = dict(keci=keci, fenek=fenek, rakun=rakun, tanuki=tanuki, fil=fil, okapi=okapi, gnu=gnu, deve=deve, manda=manda, kaplan=kaplan, panda=panda, kunduz=kunduz, lama=lama, komodo=komodo, pinata=pinata)
if __name__ == '__main__':
    for a in sys.argv[1:] or HEP:
        try: kaydet(a, *HEP[a]())
        except Exception as e: import traceback; print(a, 'HATA', e); traceback.print_exc(limit=-3)
