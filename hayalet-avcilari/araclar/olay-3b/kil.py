# CNV3B "kil": SDF (işaretli uzaklık) parçalarından pürüzsüz 3B ağ + kemik ağırlığı + GLB yazıcı. Yalnız numpy.
# Birim: canavarın boyu ~1; +y yukarı, +z yüzün baktığı yön, +x canavarın solu (izleyiciye göre sağ).
import numpy as np, json, struct
from sade import sade, agnormal
V = lambda *a: np.array(a, float)

# ---------- SDF ilkelleri: hepsi (N,3) -> (N,) ----------
def kure(c, r): c = V(*c); return lambda p: np.linalg.norm(p - c, axis=1) - r
def elips(c, r, don=None):
    c = V(*c); r = V(*r); R = None if don is None else donme(*don)
    def f(p):
        q = p - c
        if R is not None: q = q @ R
        k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1)
        return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
    return f
def kapsul(a, b, ra, rb=None):  # iki ucu farklı kalınlıkta çubuk
    a = V(*a); b = V(*b); rb = ra if rb is None else rb; ab = b - a; L = ab @ ab
    def f(p):
        t = np.clip(((p - a) @ ab) / L, 0, 1); return np.linalg.norm(p - a - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t)
    return f
def donme(x=0, y=0, z=0):  # derece; önce x, sonra y, sonra z
    x, y, z = np.radians([x, y, z]); c, s = np.cos, np.sin
    X = np.array([[1, 0, 0], [0, c(x), -s(x)], [0, s(x), c(x)]]); Y = np.array([[c(y), 0, s(y)], [0, 1, 0], [-s(y), 0, c(y)]]); Z = np.array([[c(z), -s(z), 0], [s(z), c(z), 0], [0, 0, 1]])
    return Z @ Y @ X
def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def birlik(fs, k):
    def f(p):
        d = fs[0](p)
        for g in fs[1:]: d = smin(d, g(p), k)
        return d
    return f
def ayna(f): return lambda p: f(np.c_[np.abs(p[:, 0]), p[:, 1:]])
def egri(ns, rs, adet=14):  # noktalardan geçen yumuşak boru (Catmull-Rom); [(a,b,ra,rb)...]
    ns = np.array(ns, float); rs = np.array(rs, float); t = np.linspace(0, len(ns) - 1, adet + 1)
    P = np.vstack([2 * ns[0] - ns[1], ns, 2 * ns[-1] - ns[-2]])
    def nok(u):
        i = min(int(u), len(ns) - 2); f = u - i; a, b, c, d = P[i:i + 4]
        return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
    N = [nok(u) for u in t]; R = np.interp(t, range(len(rs)), rs)
    return [(N[i], N[i + 1], R[i], R[i + 1]) for i in range(adet)]
def boru(ns, rs, adet=14, k=0.0):
    fs = [kapsul(*s) for s in egri(ns, rs, adet)]
    return birlik(fs, k) if k else (lambda p: np.min([f(p) for f in fs], axis=0))

# ---------- yüzey ağları (surface nets) ----------
def ag(f, lo, hi, h):
    lo = V(*lo); hi = V(*hi); n = np.ceil((hi - lo) / h).astype(int) + 1
    ax = [lo[i] + h * np.arange(n[i]) for i in range(3)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
    d = np.concatenate([f(G[i:i + 200000]) for i in range(0, len(G), 200000)]).reshape(n); ic = d < 0
    m = n - 1; top = np.zeros(tuple(m) + (3,)); say = np.zeros(m)
    for e in range(3):
        o = [x for x in range(3) if x != e]
        for a in (0, 1):
            for b in (0, 1):
                s0 = [None] * 3; s0[e] = slice(0, -1); s0[o[0]] = slice(a, n[o[0]] - 1 + a); s0[o[1]] = slice(b, n[o[1]] - 1 + b)
                s1 = list(s0); s1[e] = slice(1, None); A = d[tuple(s0)]; B = d[tuple(s1)]; g = (A < 0) != (B < 0)
                t = np.where(g, A / np.where(g, A - B, 1), 0); k = np.zeros(tuple(m) + (3,)); k[..., e] = t; k[..., o[0]] = a; k[..., o[1]] = b
                top += k * g[..., None]; say += g
    v = say > 0; no = -np.ones(m, int); no[v] = np.arange(v.sum()); ijk = np.argwhere(v)
    P = lo + h * (ijk + top[v] / say[v][:, None]); T = []
    for e in range(3):
        o = [(e + 1) % 3, (e + 2) % 3]; s = [slice(1, n[x] - 1) for x in range(3)]; s[e] = slice(0, n[e] - 1); s1 = list(s); s1[e] = slice(1, n[e])
        A = ic[tuple(s)]; B = ic[tuple(s1)]; g = np.argwhere(A != B); yon = A[A != B]; c = g.copy(); c[:, o[0]] += 1; c[:, o[1]] += 1
        def kose(a, b): q = c.copy(); q[:, o[0]] -= a; q[:, o[1]] -= b; return no[q[:, 0], q[:, 1], q[:, 2]]
        k = np.stack([kose(1, 1), kose(0, 1), kose(0, 0), kose(1, 0)], 1); k[~yon] = k[~yon][:, ::-1]
        T += [k[:, [0, 1, 2]], k[:, [0, 2, 3]]]
    T = np.vstack(T)
    for _ in range(2):  # köşeleri yüzeye oturt
        P = P - normal(f, P) * f(P)[:, None]
    return P, normal(f, P), T
def normal(f, P, e=1e-3):
    N = np.stack([f(P + V(*(e * (i == j) for j in range(3)))) - f(P - V(*(e * (i == j) for j in range(3)))) for i in range(3)], 1)
    return N / np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
def golge(f, P, N, guc=1.0, adim=(0.02, 0.05, 0.1)):  # girintileri koyult
    o = sum((a - np.minimum(f(P + N * a), a)) / a * w for a, w in zip(adim, (0.5, 0.3, 0.2))); return np.clip(1 - guc * 0.55 * np.clip(o, 0, 1), 0, 1)

# ---------- renk ----------
def renk(h): h = h.lstrip('#'); c = np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def kar(a, b, t): t = np.clip(t, 0, 1)[:, None] if np.ndim(t) else t; return a * (1 - t) + b * t
def yum(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------- parça ----------
class Parca:
    def __init__(s, P, N, T, C, dugum='kok', kemik=None, morf=None, mat='mat'):
        n = len(P); C = np.asarray(C, float); s.P, s.N, s.T = P, N, T; s.C = np.tile(C, (n, 1)) if C.ndim == 1 else C
        s.dugum, s.mat = dugum, mat; s.kemik = kemik; s.morf = morf or {}
def yap(f, lo, hi, h, C, **k):
    P, N, T = ag(f, lo, hi, h); ao = k.pop('ao', None); g = k.pop('guc', 1.0)
    c = C(P, N) if callable(C) else np.tile(C, (len(P), 1)); c = c * golge(ao or f, P, N, g)[:, None]
    if callable(k.get('kemik')): k['kemik'] = k['kemik'](P)
    if callable(k.get('morf')): k['morf'] = k['morf'](P)
    return Parca(P, N, T, c, **k)
def aynala(p, ad=lambda s: s.replace('_L', '_R')):  # sol parçadan sağ parça
    M = V(-1, 1, 1); q = Parca(p.P * M, p.N * M, p.T[:, ::-1], p.C.copy(), ad(p.dugum), None, {k: v * M for k, v in p.morf.items()}, p.mat)
    if p.kemik: q.kemik = {ad(k): v for k, v in p.kemik.items()}
    return q
def yarimkure(teta, nu=36, nv=14, r=1.0, eksen=V(0, 0, 1)):  # kutbu +z olan küre kapağı
    u = np.linspace(0, 2 * np.pi, nu + 1); v = np.linspace(0, np.radians(teta), nv + 1); U, W = np.meshgrid(u, v)
    N = np.stack([np.sin(W) * np.cos(U), np.sin(W) * np.sin(U), np.cos(W)], -1).reshape(-1, 3); T = []
    for j in range(nv):
        for i in range(nu): a = j * (nu + 1) + i; b = a + nu + 1; T += [[a, b, b + 1], [a, b + 1, a + 1]]
    return N * r, N, np.array(T), np.degrees(W).ravel(), U.ravel()
def kristal(c, yon, boy, r, kenar=6, dip=0.25, renkler=('#6d5cf0', '#a78bfa', '#8be0ff'), tohum=1, **k):  # düz yüzlü kristal
    yon = V(*yon); yon /= np.linalg.norm(yon); a = np.cross(yon, V(0.3, 0.2, 1)); a /= np.linalg.norm(a); b = np.cross(yon, a); c = V(*c); rs = np.random.RandomState(tohum)
    al = np.arange(kenar) * 2 * np.pi / kenar + 0.3
    H = lambda t, q: c + yon * boy * t + r * q * (np.cos(al)[:, None] * a + np.sin(al)[:, None] * b)
    A, B = H(dip * 0.2, 0.72), H(0.62, 1.0); uc = c + yon * boy; al_ = c - yon * boy * dip; P = []; C = []; R = [renk(x) for x in renkler]
    for i in range(kenar):
        j = (i + 1) % kenar; t = rs.rand(); g = R[0] * (1 - t) + R[1] * t; ust = R[2] * 0.5 + g * 0.5
        for tri, ren in (((A[i], A[j], B[j]), (g * .8, g * .8, g * 1.1)), ((A[i], B[j], B[i]), (g * .8, g * 1.1, g * 1.1)), ((B[i], B[j], uc), (g * 1.1, g * 1.1, ust * 1.25)), ((A[j], A[i], al_), (g * .7,) * 3)):
            P += tri; C += ren
    P = np.array(P); C = np.clip(np.array(C), 0, 1); T = np.arange(len(P)).reshape(-1, 3); n = np.cross(P[1::3] - P[::3], P[2::3] - P[::3]); m = P.reshape(-1, 3, 3).mean(1) - (c + yon * boy * .4)
    ter = (n * m).sum(1) < 0; T[ter] = T[ter][:, ::-1]; n[ter] *= -1; n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
    return Parca(P, np.repeat(n, 3, 0), T, C, mat=k.pop('mat', 'kristal'), **k)

def agirlik(P, kemikli, k=0.02):  # kemikli: [(ad, sdf)]; her köşeye en yakın 4 kemik
    ad = list(dict.fromkeys(a for a, _ in kemikli)); D = np.full((len(ad), len(P)), 9.0)
    for a, f in kemikli: i = ad.index(a); D[i] = np.minimum(D[i], f(P))
    W = np.exp(-(D - D.min(0)) / k); return {a: W[i] for i, a in enumerate(ad)}

# ---------- GLB ----------
def glb(yol, parcalar, iskelet, malz):
    """iskelet: {ad: (üst, (x,y,z) dünya konumu, ek)}; ek: {'scale','rotation'}. Kemikli parçalar tek deri ağı olur."""
    adlar = list(iskelet); buf = bytearray(); gv, ac = [], []
    def ekle(a, tip, bil, hedef=None, norm=False, sinir=False):
        while len(buf) % 4: buf.append(0)
        a = np.ascontiguousarray(a); gv.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': a.nbytes, **({'target': hedef} if hedef else {})}); buf.extend(a.tobytes())
        ac.append({'bufferView': len(gv) - 1, 'componentType': bil, 'count': len(a), 'type': tip, **({'normalized': True} if norm else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if sinir else {})}); return len(ac) - 1
    def konum(a, sinir=True):
        if np.abs(a).max() >= .9999: return ekle(a.astype('<f4'), 'VEC3', 5126, 34962, sinir=True)
        i = np.c_[np.round(a * 32767), np.zeros(len(a))].astype('<i2'); r = ekle(i, 'VEC3', 5122, 34962, True); gv[-1]['byteStride'] = 8; ac[-1].update(min=i[:, :3].min(0).tolist(), max=i[:, :3].max(0).tolist()); return r
    def yonn(n): r = ekle(np.c_[np.round(np.clip(n, -1, 1) * 127), np.zeros(len(n))].astype('i1'), 'VEC3', 5120, 34962, True); gv[-1]['byteStride'] = 4; return r
    dug = []
    for a in adlar:
        u, p, ek = (iskelet[a] + ({},))[:3]; q = V(*p) - (V(*iskelet[u][1]) if u else 0); dug.append({'name': a, 'translation': q.tolist(), **{x: y for x, y in ek.items() if x != 'birim'}})
    for i, a in enumerate(adlar):
        c = [j for j, b in enumerate(adlar) if iskelet[b][0] == a]
        if c: dug[i]['children'] = c
    kemikler = sorted({k for p in parcalar if p.kemik for k in p.kemik}, key=adlar.index); grup = {}
    for p in parcalar: grup.setdefault('*' if p.kemik else p.dugum, {}).setdefault(p.mat, []).append(p)
    aglar, mats = [], list(malz); toplam = [0, 0]
    for g, ms in grup.items():
        morf = sorted({m for ps in ms.values() for p in ps for m in p.morf}); pr = []
        for mat, ps in ms.items():
            o = np.cumsum([0] + [len(p.P) for p in ps]); yer = 0 if g == '*' else V(*iskelet[g][1]); T = np.vstack([p.T + o[i] for i, p in enumerate(ps)]); toplam[0] += o[-1]; toplam[1] += len(T)
            kay = yer if (g == '*' or not (len(iskelet[g]) > 2 and iskelet[g][2].get('birim'))) else 0
            at = {'POSITION': konum(np.vstack([p.P - kay for p in ps]))}
            n = np.vstack([p.N for p in ps]); at['NORMAL'] = ekle(np.c_[np.round(n * 127), np.zeros(len(n))].astype('i1'), 'VEC3', 5120, 34962, True); gv[-1]['byteStride'] = 4
            c = np.clip(np.vstack([p.C for p in ps]), 0, 1); at['COLOR_0'] = ekle(np.c_[np.round(c * 65535), np.full(len(c), 65535)].astype('<u2'), 'VEC4', 5123, 34962, True)
            if g == '*':
                W = np.vstack([np.stack([p.kemik.get(k, np.zeros(len(p.P))) * np.ones(len(p.P)) for k in kemikler], 1) for p in ps]); i4 = np.argsort(-W, 1)[:, :4]
                if i4.shape[1] < 4: i4 = np.pad(i4, ((0, 0), (0, 4 - i4.shape[1])))
                w = np.take_along_axis(W, i4, 1); w = np.round(w / w.sum(1, keepdims=True) * 255); w[:, 0] += 255 - w.sum(1); i4 = np.where(w > 0, i4, 0)
                at['JOINTS_0'] = ekle(i4.astype('u1'), 'VEC4', 5121, 34962); at['WEIGHTS_0'] = ekle(w.astype('u1'), 'VEC4', 5121, 34962, True)
            d = {'attributes': at, 'material': mats.index(mat), 'indices': ekle(T.astype('<u2' if o[-1] < 65536 else '<u4').ravel(), 'SCALAR', 5123 if o[-1] < 65536 else 5125, 34963)}
            if morf: d['targets'] = [{'POSITION': konum(np.vstack([p.morf.get(m, np.zeros_like(p.P)) for p in ps])), 'NORMAL': yonn(np.vstack([(agnormal(p.P + p.morf[m], p.T) - agnormal(p.P, p.T)) if m in p.morf else np.zeros_like(p.P) for p in ps]))} for m in morf]
            pr.append(d)
        aglar.append({'name': 'govde' if g == '*' else g, 'primitives': pr, **({'weights': [0] * len(morf), 'extras': {'targetNames': morf}} if morf else {})})
        if g == '*': dug.append({'name': 'deri', 'mesh': len(aglar) - 1, 'skin': 0})
        else: dug[adlar.index(g)]['mesh'] = len(aglar) - 1
    I = np.stack([np.eye(4)] * max(len(kemikler), 1))
    for i, k in enumerate(kemikler): I[i, 3, :3] = -V(*iskelet[k][1])
    j = {'asset': {'version': '2.0', 'generator': 'CNV3B kil.py'}, 'scene': 0, 'scenes': [{'nodes': [i for i, a in enumerate(adlar) if not iskelet[a][0]] + [len(adlar)] * bool(kemikler)}], 'nodes': dug, 'meshes': aglar,
         'materials': [{'name': m, **malz[m]} for m in mats], **({} if not kemikler else {'skins': [{'joints': [adlar.index(k) for k in kemikler], 'inverseBindMatrices': ekle(I.astype('<f4').reshape(-1, 16), 'MAT4', 5126)}]})}
    if any('KHR_materials_unlit' in malz[m].get('extensions', {}) for m in mats): j['extensionsUsed'] = ['KHR_materials_unlit']
    j['extensionsUsed'] = j.get('extensionsUsed', []) + ['KHR_mesh_quantization']; j['extensionsRequired'] = ['KHR_mesh_quantization']
    j.update(accessors=ac, bufferViews=gv, buffers=[{'byteLength': len(buf)}])
    t = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); t += b' ' * (-len(t) % 4); buf += b'\0' * (-len(buf) % 4)
    with open(yol, 'wb') as f: f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(buf)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf))
    print(yol, 'köşe', toplam[0], 'üçgen', toplam[1], 'KB', (28 + len(t) + len(buf)) // 1024)
