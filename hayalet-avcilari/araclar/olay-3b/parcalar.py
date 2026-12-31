# CNV3B: bütün biçimlerin ortak parçaları (kafa, ağız, göz, göz kapağı, boynuz, kanat). Ölçüler ChatGPT paftasından (pafta/<kod>.png).
from kil import *
ACIK = renk('#fbe6c6')
def onz(f, x, y, z0=1.0, n=60):  # önden bakınca yüzeyin derinliği
    p = np.stack([x, y, np.full(len(x), z0)], 1)
    for _ in range(n): p[:, 2] -= np.maximum(f(p), 0) * 0.9
    return p[:, 2]
def kafa(ham, cz, W, y0, D, gul, deri, burun, yanak, burunrenk=None, der=0.075, h=0.0075, lo=None, hi=None, dil=True, ek_renk=None, dis=False, alt_kay=0.0):
    """ham: ağızsız kafa SDF'i. Ağız: genişlik W, üst çizgi y0 + gul*(x/W)^2, derinlik D. burun(P)->0..1 açık renk maskesi."""
    ust = lambda x: y0 + gul * np.minimum((x / W) ** 2, 1.3)
    alt = lambda x: y0 + gul - (D + gul) * np.clip(1 - (x / W) ** 2, 0, 1) ** .72
    def f2(p):
        x = np.abs(p[:, 0]); eg = (D + gul) * 1.44 * (x / W / W) * np.clip(1 - (x / W) ** 2, .03, 1) ** -.28
        return smax(p[:, 1] - ust(x), np.maximum((alt(x) - p[:, 1]) / np.sqrt(1 + eg * eg), (x - W) * .9), 0.008)
    def oyuk(p): return np.maximum(np.maximum(f2(p), -der - ham(p)), cz - p[:, 2])
    f = lambda p: smax(ham(p), -oyuk(p), 0.01)
    ic = renk('#7d1020'); zz = np.linspace(cz + .04, cz + .3, 80); yy_ = np.linspace(y0 - D, y0 - D - .25, 60); G_ = np.array([(0, a, b) for a in yy_ for b in zz]); cene = G_[ham(G_) < 0][:, 1].min()
    def boya(P, N):
        c = kar(np.tile(deri, (len(P), 1)), ACIK, burun(P)); 
        for (yx, yy, yz, yr) in yanak: c = kar(c, renk('#ff8f9e'), 0.75 * (1 - yum(0.25, 1, np.linalg.norm((np.c_[np.abs(P[:, 0]), P[:, 1:]] - V(yx, yy, yz)) / V(yr, yr * .72, yr), axis=1))))
        if ek_renk: c = ek_renk(P, N, c)
        return kar(c, ic * (0.55 + 0.45 * yum(-der, 0, ham(P)))[:, None], yum(0.004, 0.012, -ham(P)) * (f2(P) < 0.02) * (P[:, 2] > cz))
    def kapa(P):
        x = np.abs(P[:, 0]); i = x < W * 1.02; yt, yb = ust(x), np.minimum(alt(x), ust(x)); d = np.zeros_like(P)
        zt = onz(ham, np.minimum(x, W), yt); zb = onz(ham, np.minimum(x, W), yb); y = P[:, 1]; g = yt - yb
        w = np.where(y >= yt, 0, np.where(y >= yb, (yt - y) / np.maximum(g, 1e-6) * 0.94, 0.94 * (1 - .82 * yum(0, 1, (yb - y) / np.maximum(yb - cene, .03))))) * yum(0, 0.06, P[:, 2] - cz) * i
        d[:, 1] = g * w; d[:, 2] = (zt - zb) * w * yum(-0.05, -0.01, ham(P)) * (1 - .8 * yum(0, .035, yb - y)); return d
    def ac(P):  # ağzı daha çok açar: alt çene iner
        x = np.abs(P[:, 0]); yt, yb = ust(x), np.minimum(alt(x), ust(x)) - .012; y = P[:, 1]; d = np.zeros_like(P); yan_ = np.cos(np.clip(x / (W * 2.7), 0, 1) * np.pi / 2) ** 2
        w = yum(0, 1, (yt - y) / np.maximum(yt - yb, .02)) * (1 - .6 * yum(.02, .2, yb - y)) * yum(0, .08, P[:, 2] - cz) * yan_; d[:, 1] = -.055 * w; d[:, 2] = -.02 * w; return d
    def yan(P):
        d = np.zeros_like(P)
        for (yx, yy, yz, yr) in yanak:
            for s in (1, -1): q = P - V(s * yx, yy, yz); d += (q * 0 + V(s * .8, -.1, .5)) * (0.03 * np.exp(-(q ** 2).sum(1) / (yr * 1.1) ** 2))[:, None]
        return d
    mf = lambda P: {'kapa': kapa(P), 'yanak': yan(P), 'ac': ac(P)}
    A = [yap(f, lo, hi, h, boya, dugum='bas', guc=0.7)]; A[0].morf = mf(A[0].P)
    if dil:
        z = onz(ham, V(0.), V(y0 - D * 0.9))[0]; c = V(0, y0 - D * 0.72, z - 0.062)
        t = yap(elips(c, (W * 0.62, D * 0.36, 0.045)), c - .12, c + .12, 0.008, renk('#f4606f'), dugum='bas')
        m = np.zeros_like(t.P); m[:, 1] = (y0 - 0.004 + (t.P[:, 1] - c[1]) * 0.05) - t.P[:, 1]; m[:, 2] = -0.035 - np.maximum(t.P[:, 2] - c[2], 0) * .6; m[:, 0] = -t.P[:, 0] * .2; t.morf = {'kapa': m, 'ac': np.tile(V(0, -.03, -.004), (len(m), 1))}; A.append(t)
    if dis:  # iki küçük sivri diş
        x = W * 0.62; z = onz(ham, V(x), V(ust(V(x))[0]))[0]; q = yap(kapsul((x, ust(V(x))[0] + .004, z - .016), (x, ust(V(x))[0] - .026, z - .012), 0.011, 0.003), (x - .03, y0 - .06, z - .05), (x + .03, y0 + .06, z + .03), 0.004, renk('#fffaf0'), dugum='bas'); A += [q, aynala(q)]
    return A, f
def gozler(isk, c, r, yon, deri, iris=('#2a130a', '#5b2c12', '#a8641f'), beyaz='#ffffff', bakis=(0, 0)):
    """c: sol göz merkezi, r: yarıçaplar, yon: (x eğimi, y dönüşü) derece. Düğümler: goz_L > iris_L, kapakust_L, kapakalt_L (birim kürede)."""
    A = []
    for s, y in ((1, 'L'), (-1, 'R')):
        R = donme(yon[0], yon[1] * s, 0); w = np.sqrt(max(1 + R[0, 0] + R[1, 1] + R[2, 2], 1e-9)) / 2; q = [(R[2, 1] - R[1, 2]) / 4 / w, (R[0, 2] - R[2, 0]) / 4 / w, (R[1, 0] - R[0, 1]) / 4 / w, w]
        k = (s * c[0], c[1], c[2]); isk['goz_' + y] = ('bas', k, {'rotation': [float(a) for a in q], 'scale': list(map(float, r)), 'birim': True})
        for a in ('iris_', 'kapakust_', 'kapakalt_'): isk[a + y] = ('goz_' + y, k, {'birim': True})
        P, N, T, t, u = yarimkure(110, 32, 12); C = kar(np.tile(renk(beyaz), (len(P), 1)), renk('#b9a7c9'), yum(0.35, 1.0, P[:, 1]) * .8)
        A.append(Parca(P, N, T, C, 'goz_' + y, mat='goz'))
        P, N, T, t, u = yarimkure(60, 32, 20, 1.012); k0, k1, k2 = map(renk, iris); d = P.copy()
        C = kar(np.tile(k0, (len(P), 1)), k1, yum(29, 32, t)); C = kar(C, k2, yum(29, 36, t) * np.clip(-np.sin(u) * 1.1 + .15, 0, 1) * (1 - yum(50, 56, t))); C = kar(C, k0 * .7, yum(53, 56, t))
        A.append(Parca(P, N, T, C, 'iris_' + y, mat='goz'))
        for (a, b, rr) in ((9, 27, 15), (-13, -23, 7)):  # ışıltı: göz dönse de yerinde
            P, N, T, t, u = yarimkure(rr, 14, 2, 1.035); Q = donme(-b, a, 0); A.append(Parca(P @ Q.T, N @ Q.T, T, renk('#ffffff'), 'goz_' + y, mat='isik'))
        for ad, yy in (('kapakust_', 1), ('kapakalt_', -1)):  # kutbu +z yarım küre: çevirince gözü örter
            P, N, T, t, u = yarimkure(90, 28, 10, 1.075); A.append(Parca(P, N, T, kar(np.tile(deri, (len(P), 1)), renk('#3a1a22'), yum(80, 81.5, t)), ad + y, mat='mat'))
    return A
def top(c, r, C, don=None, nu=14, **k):  # hafif elips top
    P, N, T, t, u = yarimkure(180, nu, nu * 2 // 3); r = V(*r) if np.ndim(r) else V(r, r, r); R = donme(*don) if don else np.eye(3); n = N / r; n /= np.linalg.norm(n, axis=1)[:, None]
    return Parca((P * r) @ R.T + V(*c), n @ R.T, T, C if np.ndim(C) else renk(C), **k)
def leke(c, r, ax, ay, rr, C, kal=.004, **k):  # elips yüzeyine oturan yuvarlak leke
    P, N, T, t, u = yarimkure(rr, 22, 3); Q = donme(0, ax, 0) @ donme(-ay, 0, 0); D = P @ Q.T; n = D / V(*r); n /= np.linalg.norm(n, axis=1)[:, None]; e = yum(rr, rr * .8, t)
    return Parca(D * V(*r) + V(*c) + n * (kal * (e * 1.6 - .6))[:, None], n, T, C if np.ndim(C) else renk(C), **k)
def kabuk(c, r, alt, C, ic, dilim=13, kal=.024, **k):  # yarım yumurta kabuğu: alt(a) -> kenarın enlemi (derece)
    na, ns = dilim * 8, 12; a = np.linspace(0, 2 * np.pi, na + 1); e = np.radians(alt(a)); S = np.linspace(0, 1, ns); P = []; c = V(*c); r = V(*r)
    hal = [(1., np.pi / 2 + (e - np.pi / 2) * s) for s in S] + [(1 - kal * .15 / r[0], e - .018), (1 - kal * .7 / r[0], e - .018), (1 - kal / r[0], e)] + [(1 - kal / r[0], e + (np.pi / 2 - e) * s) for s in (.12, .3)]
    for q, b in hal: P.append(np.stack([np.sin(a) * np.cos(b), np.sin(b) * np.ones_like(a), np.cos(a) * np.cos(b)], 1) * r * q + c)
    P = np.array(P); m = len(P); T = []
    for j in range(m - 1): i = np.arange(na); x = j * (na + 1) + i; y = x + na + 1; T += [np.stack([x, y, y + 1], 1), np.stack([x, y + 1, x + 1], 1)]
    P = P.reshape(-1, 3); T = np.vstack(T); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P)
    for i in range(3): np.add.at(N, T[:, i], fn)
    N = N.reshape(m, na + 1, 3); N[:, 0] += N[:, -1]; N[:, -1] = N[:, 0]; N[0] = N[0].sum(0); N = N.reshape(-1, 3); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
    j = np.repeat(np.arange(m), na + 1); return Parca(P, N, T, kar(np.tile(renk(C), (len(P), 1)), renk(ic), yum(ns + .5, ns + 2, j)), **k)
def tirnak(yerler, r, kemik, C='#fdeccf'): return [top(y, r, C, kemik={kemik: 1.0}) for y in yerler]
def boynuz(ns, rs, C=('#f0c987', '#fff0d2'), h=0.0105, dugum='bas', halka=5):
    f = boru(ns, rs, 16, .012); n = np.array(ns, float); a, b = n[0], n[-1]; L = (b - a) @ (b - a)
    def boya(P, N): t = ((P - a) @ (b - a)) / L; return kar(np.tile(renk(C[0]), (len(P), 1)), renk(C[1]), yum(.1, 1, t)) * (1 - .1 * yum(.8, 1, np.cos(t * halka * 2 * np.pi)))[:, None]
    r = max(rs) * 1.2; return yap(f, n.min(0) - r, n.max(0) + r, h, boya, dugum=dugum)
def yarasa_kanat(kok, R, parmaklar, bilek, zar, kemikrenk, r=0.013, olcek=1.0, h=0.0068, ad='kanat', kal=0.0095, ucx=0.4):
    """Kanat düzlemi (u dışa, v yukarı); parmaklar bilekten uçlara; R düzlemi dünyaya çevirir (3x3)."""
    k = V(*kok); B = V(*bilek) * olcek; U = [V(*p) * olcek for p in parmaklar]; kol = [((0, 0), tuple(B))]
    d3 = lambda q: V(q[0], q[1], 0)
    #kf = [kapsul(d3((0, 0)), d3(B), r * 1.45, r * 1.15)] + [boru([d3(B), d3((B + p) / 2 + V(.0, .035) * olcek * (i == 0)), d3(p)], [r * 1.15, r, r * .55], 8) for i, p in enumerate(U)]
    cok = [V(0, -.012)] + [B] + U + [V(-.005, -.06 * olcek)]
    def zarf(q):  # çokgen içi (kenar uzaklığı) eksi parmaklar arası oyuklar
        P = q[:, :2]; n = len(cok); d = np.full(len(P), 9.); ic = np.zeros(len(P), bool)
        for i in range(n):
            a, b = cok[i], cok[(i + 1) % n]; e = b - a; w = P - a; t = np.clip((w @ e) / (e @ e), 0, 1); d = np.minimum(d, np.linalg.norm(w - t[:, None] * e, axis=1))
            c1 = (a[1] <= P[:, 1]) != (b[1] <= P[:, 1]); xk = a[0] + (P[:, 1] - a[1]) * e[0] / np.where(e[1] == 0, 1e-9, e[1]); ic ^= c1 & (P[:, 0] < xk)
        d = np.where(ic, -d, d); uc = U + [cok[-1]]
        for a, b in zip(uc[:-1], uc[1:]): m = (a + b) / 2; L = np.linalg.norm(b - a); y = V((b - a)[1], -(b - a)[0]) / L; y = y if y @ (m - B) > 0 else -y; rr = L * .62; c = m + y * np.sqrt(max(rr * rr - L * L / 4, 0)); d = np.maximum(d, rr - np.linalg.norm(P - c, axis=1))
        return smax(d, np.abs(q[:, 2]) - kal * olcek, 0.004)
    yer = lambda P: (P - k) @ R; f = lambda P: zarf(yer(P))
    boya = lambda P, N: kar(np.tile(renk(zar[0]), (len(P), 1)), renk(zar[1]), yum(.02, .3 * olcek, np.linalg.norm(yer(P)[:, :2] - B, axis=1)))
    kos = np.array([k + R @ d3(p) for p in cok]); m = 0.04; um = max(abs(p[0]) for p in U)
    def ag_(P, t=None): t = yum(ucx * .5 * B[0], ucx * 1.6 * um, yer(P)[:, 0]); return {ad + '_L': 1 - t, ad + 'uc_L': t}
    A = [yap(f, kos.min(0) - m, kos.max(0) + m, h, boya, kemik=ag_, guc=.3)]; w3 = lambda q: k + R @ d3(q); n = R[:, 2]
    A.append(serit([w3(V(0, 0)), w3(B * .5 + V(0, .012)), w3(B)], [r * 1.5, r * 1.3, r * 1.25], [r * 1.5, r * 1.3, r * 1.25], n, [kemikrenk], 10, 8, kemik=ag_)); A.append(top(w3(B), r * 1.3, renk(kemikrenk), kemik=None)); A[-1].kemik = ag_(A[-1].P)
    for i, p in enumerate(U): A.append(serit([w3(B), w3((B + p) / 2 + V(.0, .035) * olcek * (i == 0)), w3(p)], [r * 1.2, r * 1.05, r * .5], [r * 1.2, r * 1.05, r * .5], n, [kemikrenk], 10, 12, kemik=ag_))
    return A, k + R @ d3(B)
def serit(ns, en, kal, nrm, C, nu=12, nt=12, **k):
    """Eğri boyunca yassı/yuvarlak kesitli biçim: tüy, saç tutamı, alev, yüzgeç. en/kal: noktalardaki yarım genişlik/kalınlık. C: renk listesi ya da f(t, yan)."""
    C = [C] if isinstance(C, str) else C; ns = np.array(ns, float); P_ = np.vstack([2 * ns[0] - ns[1], ns, 2 * ns[-1] - ns[-2]]); m = len(ns) - 1; t = (1 - np.cos(np.linspace(0, np.pi, nt + 1))) / 2; t = .5 * t + .5 * np.linspace(0, 1, nt + 1); Q = []
    for x in t * m: i = min(int(x), m - 1); f = x - i; a, b, c, d = P_[i:i + 4]; Q.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    Q = np.array(Q); G = np.gradient(Q, axis=0); G /= np.linalg.norm(G, axis=1)[:, None]; B = np.cross(np.broadcast_to(V(*nrm), G.shape), G); B /= np.linalg.norm(B, axis=1)[:, None]; M = np.cross(G, B)
    def ara(v): x = np.linspace(0, 1, len(v)); return np.interp(t, x, v) if len(v) < 3 else np.clip(np.array([_cr(v, y) for y in t]), 0, None)
    W, H = ara(en), ara(kal); u = np.arange(nu) * 2 * np.pi / nu; P = []; T = []; tt = []; yy = []
    for i in range(nt + 1): P.append(Q[i] + np.cos(u)[:, None] * W[i] * B[i] + np.sin(u)[:, None] * H[i] * M[i]); tt += [t[i]] * nu; yy += list(np.cos(u))
    P = np.vstack(P + [Q[:1] - G[:1] * min(W[0], H[0]) * .6, Q[-1:] + G[-1:] * min(W[-1], H[-1]) * .6]); tt += [0, 1]; yy += [0, 0]; o = (nt + 1) * nu
    for j in range(nu):
        l = (j + 1) % nu; T += [[o, l, j], [o + 1, nt * nu + j, nt * nu + l]]
        for i in range(nt): a, b = i * nu, i * nu + nu; T += [[a + j, a + l, b + l], [a + j, b + l, b + j]]
    T = np.array(T); N = agnormal(P, T); tt = np.array(tt); yy = np.array(yy)
    if callable(C): c = C(tt, yy)
    else: R = np.array([renk(x) for x in C]); x = tt * (len(R) - 1); i = np.minimum(x.astype(int), len(R) - 2) if len(R) > 1 else np.zeros(len(tt), int); c = R[i] * (1 - (x - i))[:, None] + R[np.minimum(i + 1, len(R) - 1)] * (x - i)[:, None]
    if callable(k.get('kemik')): k['kemik'] = k['kemik'](P, tt)
    return Parca(P, N, T, c, **k)
def _cr(v, y):
    v = [2 * v[0] - v[1]] + list(v) + [2 * v[-1] - v[-2]]; x = y * (len(v) - 3); i = min(int(x), len(v) - 4); f = x - i; a, b, c, d = v[i:i + 4]; return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
def alev(c, boy, dugum, r=None, one=0., arka=0.):
    """Çok dilli çizgi film alevi; ışıksız malzeme, kendi düğümünde (oyunda titretilir)."""
    A = []; r = r or boy * .3; c = V(*c); D = ('#ffb000', '#ff8a12', '#f7541a', '#ea3a12'); I = ('#fff2a0', '#ffe04a', '#ffc21f')
    def dil(aci, uz, g, egim, renkler, ic=0):
        a = np.radians(aci); d = V(np.sin(a), 0, np.cos(a)) * r * .55; dk = 1 + .28 * ic; ns = [c + d * .35 + V(0, -r * .35, 0), c + d * 1.2 * dk + V(0, uz * .28, 0), c + d * .95 * dk + V(egim * r * .4, uz * .65, -arka * uz * .3), c + d * .5 + V(egim * r * .1, uz, -arka * uz * .6)]
        return serit(ns, [g * .55, g, g * .55, .001], [g * .55, g, g * .5, .001], (.3, 0, 1), renkler, 10, 12, dugum=dugum, mat='isik')
    A.append(dil(0, boy, r * .78, .5, D)); A += [dil(q, boy * z, r * .55, e, D) for q, z, e in ((95, .62, .5), (215, .74, -.4), (-80, .55, -.6))]
    A += [dil(q, boy * z, r * .56, e, I, 1) for q, z, e in ((20, .6, .4), (140, .5, .1), (-60, .5, -.4), (200, .55, 0), (260, .45, 0))]; return A
def tuy_kanat(kok, R, kol, ucl, orta, ten, uctuy, ortatuy, en=.05, ad='kanat', ortala=.4):
    """Tüylü kanat. kol: düzlemde (u,v) kol eğrisi; ucl/orta: [(t kol üstünde, (u,v) uç)]; tüyler ince yassı yaprak."""
    k = V(*kok); d3 = lambda q, z=0: k + R @ V(q[0], q[1], z); n = R @ V(0, 0, 1); K = np.array(kol, float); um = max(abs(u[1][0]) for u in ucl); A = []
    agr = lambda P, t=None: (lambda s: {ad + '_L': 1 - s, ad + 'uc_L': s})(yum(um * .2, um * .7, (P - k) @ R[:, 0]))
    def yer(t): x = t * (len(K) - 1); i = min(int(x), len(K) - 2); return K[i] * (1 - x + i) + K[i + 1] * (x - i)
    for j, (L, C, z, g) in enumerate(((ucl, uctuy, -.004, en), (orta, ortatuy, .010, en * .8), (orta, ortatuy, -.018, en * .8))):
        for i, (t, u, *ozel) in enumerate(L):
            a = yer(t); u = V(*u); b = (a + u) / 2 + V(0, .02); zz = z + .003 * (i % 2); A.append(serit([d3(a, zz), d3(a * .55 + b * .45, zz + .005), d3(b * .5 + u * .5, zz + .006), d3(u, zz)], [g * .55, g * .95, g * .95, g * .18], [.009, .012, .011, .004], n, ozel[0] if ozel else C, 10, 8, kemik=agr))
    return A + [serit([d3(q) for q in K], np.linspace(.034, .012, len(K)), np.linspace(.034, .012, len(K)), n, ten, 10, 12, kemik=agr)], d3(yer(ortala))

def tutam(L, C, dugum='bas', simetri=True, nu=12, nt=12, kemik=None):  # saç/yele/yüzgeç: [(noktalar, genişlik, kalınlık, [yön], [renk])]
    A = []
    for ns, g, kl, *e in L:
        ns = np.array(ns, float); n = e[0] if e else (0, 0, 1); c = e[1] if len(e) > 1 else C; m = len(ns)
        en = [g * .6, g, g * .8, g * .08] if m > 3 else [g * .6, g, g * .1]; ka = [kl * .8, kl, kl * .8, kl * .15] if m > 3 else [kl * .8, kl, kl * .2]
        p = serit(ns, en, ka, n, c, nu, nt, dugum=dugum, kemik=kemik); A.append(p); A += [aynala(p)] if simetri and abs(ns[-1][0]) > .015 else []
    return A
