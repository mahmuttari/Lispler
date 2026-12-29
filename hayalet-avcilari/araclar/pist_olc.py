# PST1: ChatGPT'nin çizdiği kıvrımlı pistin yolunu görselden ölçer (görsel ÇİZMEZ; yalnız küçültür ve ölçer).
# Yol = görseldeki en büyük gri halka. Orta çizgi, halkanın dışına ve içine eşit uzak noktalardır; sıra, başlangıç çizgisinden
# yol boyunca uzaklıkla (jeodezik) bulunur. yaris_kes.py'nin ışın yöntemi kendi üstüne kıvrılan pistte çalışmaz.
# Kullanım: python araclar/pist_olc.py <ham.png> <ad> <dünya eni> <dünya boyu> <başlangıç x%> <başlangıç y%> [--yaz]
import sys, os, json
from PIL import Image
import numpy as np
from scipy import ndimage as nd
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); CIK = os.path.join(KOK, "www", "gorsel", "yaris")
ham, ad, W, H, bx, by = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:5]), *map(float, sys.argv[5:7])
im = Image.open(ham).convert("RGB").resize((W, H), Image.LANCZOS)
a = np.array(im).astype(int); mx, mn = a.max(2), a.min(2)
gri = (mx - mn < 26) & (mn > 80) & (mx < 185)
bx, by = int(bx * W / 100), int(by * H / 100)
pen = gri[by - 70:by + 70, bx - 40:bx + 40]; satir = np.where(pen.mean(1) > 0.35)[0] + by - 70  # başlangıç çizgisinin yolu boydan boya kapatılır
gri[satir.min():satir.max() + 1, bx - 40:bx + 40] = True
gri = nd.binary_opening(gri, iterations=3)
et, n = nd.label(gri); boy = nd.sum(gri, et, range(1, n + 1)); yol = et == int(np.argmax(boy)) + 1
yol = nd.binary_closing(yol, iterations=4)
bos, bn = nd.label(~yol); bb = nd.sum(~yol, bos, range(1, bn + 1))
buyuk = [i + 1 for i in np.argsort(bb)[::-1] if bb[i] > 4000]
yol |= ~np.isin(bos, buyuk)
dis = bos[0, 0]; ic = [i for i in buyuk if i != dis]
print("iç bölge sayısı (1 olmalı):", len(ic))
dD, dI = nd.distance_transform_edt(bos != dis), nd.distance_transform_edt(~np.isin(bos, ic))
orta = yol & (np.abs(dD - dI) < 1.6)
# jeodezik sıra: başlangıç çizgisinden sağa doğru dalga yayılır, soldan geçemez
duvar = np.zeros_like(yol); duvar[satir.min() - 8:satir.max() + 9, bx - 6:bx] = True
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
K = 3; kucuk = (yol & ~duvar)[::K, ::K]; no = np.full(kucuk.shape, -1); no[kucuk] = np.arange(kucuk.sum()); si, sj, sv = [], [], []
for dy, dx, m in ((0, 1, 1), (1, 0, 1), (1, 1, 2 ** .5), (1, -1, 2 ** .5)):
    A = no[:no.shape[0] - dy, max(0, -dx):no.shape[1] - max(0, dx)]; B = no[dy:, max(0, dx):no.shape[1] + min(0, dx)]; t = (A >= 0) & (B >= 0)
    si.append(A[t]); sj.append(B[t]); sv.append(np.full(t.sum(), m * K))
nn = int(kucuk.sum()); G = coo_matrix((np.concatenate(sv), (np.concatenate(si), np.concatenate(sj))), shape=(nn, nn)).tocsr()
uz = dijkstra(G, directed=False, indices=no[(satir.min() + satir.max()) // 2 // K, bx // K + 1])
gk = np.full(kucuk.shape, np.inf); gk[kucuk] = uz; g = np.repeat(np.repeat(gk, K, 0), K, 1)[:H, :W]
ys, xs = np.where(orta & np.isfinite(g)); gs = g[ys, xs]; yg = dD[ys, xs] + dI[ys, xs]
P = []
for k in range(0, int(gs.max()) + 1, 8):
    s = (gs >= k) & (gs < k + 8)
    if s.any(): P.append([xs[s].mean(), ys[s].mean(), yg[s].mean()])
P = np.array(P)
for _ in range(4): P = (np.roll(P, 1, 0) + 2 * P + np.roll(P, -1, 0)) / 4
fark = np.hypot(*(np.roll(P, -1, 0) - P)[:, :2].T)
yon = np.unwrap(np.arctan2(*(np.roll(P, -1, 0) - P)[:, 1::-1].T)); egri = np.abs(np.roll(yon, -4) - yon)[:-4] / np.maximum(1, sum(np.roll(fark, -i) for i in range(4))[:-4])
print("nokta", len(P), "uzunluk", round(fark.sum()), "en büyük boşluk", round(fark.max(), 1), "genişlik px", P[:, 2].min().round(), np.median(P[:, 2]).round(), P[:, 2].max().round(), "en dar viraj yarıçapı", round(1 / egri.max()))
veri = {"w": W, "h": H, "genislik": round(float(np.median(P[:, 2])) / H * 100, 2), "yol": [[round(x / W * 100, 2), round(y / H * 100, 2), round(w / H * 100, 2)] for x, y, w in P]}
if "--yaz" in sys.argv:
    im.save(os.path.join(CIK, f"pist-{ad}.webp"), quality=80, method=6); im.resize((600, 600 * H // W), Image.LANCZOS).save(os.path.join(CIK, f"pist-{ad}-kucuk.webp"), quality=82, method=6)
    jf = os.path.join(CIK, "pistler.json"); j = json.load(open(jf, encoding="utf-8")); j[ad] = veri
    json.dump(j, open(jf, "w", encoding="utf-8"), separators=(",", ":"))
d = np.array(im); d[orta] = (255, 0, 255)  # denetim resmi (oyuna girmez)
Image.fromarray(d).save(os.path.join(os.environ.get("TEMP", "."), f"pist-olc-{ad}.png"))
