# CNV3B: ağ sadeleştirme (yarım kenar çökertme, kuadrik hata). Köşeler yer değiştirmez; renk, kemik ve yüz şekilleri aynen kalır.
import numpy as np, heapq
def agnormal(P, T):
    f = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P)
    for i in range(3): np.add.at(N, T[:, i], f)
    return N / np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
def sade(p, tol=.0011, renk_k=.05, morf_k=.12):
    P, T = p.P, p.T; n = len(P); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); al = np.linalg.norm(fn, axis=1); T = T[al > 1e-12]; fn = fn[al > 1e-12]; al = al[al > 1e-12]
    nn = fn / al[:, None]; d = -(nn * P[T[:, 0]]).sum(1); q4 = np.c_[nn, d]; Q = np.zeros((n, 10)); ii = [(0, 0), (0, 1), (0, 2), (0, 3), (1, 1), (1, 2), (1, 3), (2, 2), (2, 3), (3, 3)]
    q = np.stack([q4[:, a] * q4[:, b] for a, b in ii], 1) * al[:, None]; A = np.zeros(n)
    for i in range(3): np.add.at(Q, T[:, i], q); np.add.at(A, T[:, i], al)
    oz = np.hstack([p.C ** .45 * renk_k] + [m * morf_k for m in p.morf.values()] + [p.N * .0012]); oz = [tuple(x) for x in oz.tolist()]
    Q = Q.tolist(); A = A.tolist(); X = [tuple(x) for x in P.tolist()]; F = [set() for _ in range(n)]; T = T.tolist()
    for i, t in enumerate(T):
        for v in t: F[v].add(i)
    ken = {}
    for t in T:
        for a, b in ((0, 1), (1, 2), (2, 0)): k = (min(t[a], t[b]), max(t[a], t[b])); ken[k] = ken.get(k, 0) + 1
    kilit = [False] * n
    for (a, b), s in ken.items():
        if s != 2: kilit[a] = kilit[b] = True
    def bedel(u, v):  # u -> v
        a = Q[u]; b = Q[v]; q = [x + y for x, y in zip(a, b)]; x, y, z = X[v]
        e = q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9]
        return (max(e, 0) + sum((s - t) ** 2 for s, t in zip(oz[u], oz[v])) * A[u]) / (A[u] + 1e-15)
    sur = [0] * n; H = []; tol2 = tol * tol
    def it(u, v):
        if not kilit[u]:
            c = bedel(u, v)
            if c < tol2: heapq.heappush(H, (c, u, v, sur[u], sur[v]))
    for a, b in ken: it(a, b); it(b, a)
    olu = [False] * n
    while H:
        c, u, v, su, sv = heapq.heappop(H)
        if olu[u] or olu[v] or su != sur[u] or sv != sur[v]: continue
        ort = F[u] & F[v]
        if len(ort) != 2: continue
        ku = {w for f in F[u] for w in T[f]} - {u}; kv = {w for f in F[v] for w in T[f]} - {v}
        if len(ku & kv) != 2: continue
        x, y, z = X[v]; iyi = True
        for f in F[u] - ort:
            a, b, e = T[f]
            pa, pb, pe = X[a], X[b], X[e]; r = X[v]; na, nb, ne = (r if a == u else pa), (r if b == u else pb), (r if e == u else pe)
            def nr(a, b, c): p1 = (b[0] - a[0], b[1] - a[1], b[2] - a[2]); p2 = (c[0] - a[0], c[1] - a[1], c[2] - a[2]); return (p1[1] * p2[2] - p1[2] * p2[1], p1[2] * p2[0] - p1[0] * p2[2], p1[0] * p2[1] - p1[1] * p2[0])
            o = nr(pa, pb, pe); m = nr(na, nb, ne); mm = (m[0] ** 2 + m[1] ** 2 + m[2] ** 2) ** .5; oo = (o[0] ** 2 + o[1] ** 2 + o[2] ** 2) ** .5
            uz = max(sum((s - t) ** 2 for s, t in zip(g, h)) for g, h in ((na, nb), (nb, ne), (ne, na)))
            if o[0] * m[0] + o[1] * m[1] + o[2] * m[2] < .75 * mm * oo or mm < .12 * uz: iyi = False; break
        if not iyi: continue
        for f in ort:
            for w in T[f]: F[w].discard(f)
        for f in list(F[u]): T[f] = [v if w == u else w for w in T[f]]; F[v].add(f)
        F[u] = set(); olu[u] = True; Q[v] = [s + t for s, t in zip(Q[u], Q[v])]; A[v] += A[u]; sur[v] += 1
        for w in {w for f in F[v] for w in T[f]} - {v}: it(v, w); it(w, v)
    fs = sorted({f for s in F for f in s}); T = np.array([T[f] for f in fs]); kul = np.unique(T); no = -np.ones(n, int); no[kul] = np.arange(len(kul))
    p.P, p.N, p.C, p.T = p.P[kul], p.N[kul], p.C[kul], no[T]; p.morf = {k: m[kul] for k, m in p.morf.items()}
    if p.kemik: p.kemik = {k: (w[kul] if np.ndim(w) else w) for k, w in p.kemik.items()}
    return p
