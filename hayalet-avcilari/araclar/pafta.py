#!/usr/bin/env python3
"""Model paftası araçları (kredisiz; yalnız kırpma, ölçüm ve dizme; çizim yok).

ChatGPT/Codex paftaları (gorsel/hamblender/TRnn.png, MSnn.png) satır satır görünüşlerden oluşur. TR araç paftaları 3x2:
  üst satır: on, yan, arka      alt satır: ust, on_uc_ceyrek, arka_uc_ceyrek

Komutlar:
  python3 araclar/pafta.py kes <pafta.png> <cikis_klasoru>      görünüşleri ayrı PNG'lere böler (<ad>.png) ve listeler
  python3 araclar/pafta.py renk <pafta.png> [--k 10] [--gorunus on]
        baskın renkler: hex, pay (%), Blender doğrusal RGB (malzeme rengine doğrudan yazılır)
  python3 araclar/pafta.py benzerlik <pafta_gorunus.png> <render.png>
        siluet örtüşmesi (IoU, 0..1) ve en/boy oranı farkı; render saydam PNG (alfa) ya da düz fon olabilir

Kitaplık olarak: gorunusler(yol) -> [(ad, PIL.Image, maske)], maske(im), iou(m1, m2), palet(im, maske, k)
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

TR_ADLAR = ["on", "yan", "arka", "ust", "on_uc_ceyrek", "arka_uc_ceyrek"]
MS_ADLAR = ["on", "yan", "arka", "uc_ceyrek"]
ESIK = 60          # fondan renk farkı (RGB toplam); yumuşak gölge çoğunlukla bunun altında kalır
NORM = 256         # siluet karşılaştırma tuvali


def fon_rengi(a):
    kose = np.concatenate([a[:8, :8].reshape(-1, 3), a[:8, -8:].reshape(-1, 3), a[-8:, :8].reshape(-1, 3), a[-8:, -8:].reshape(-1, 3)])
    return np.median(kose, 0)


def maske(im, esik=ESIK, doldur=True):
    """Ön plan maskesi. RGBA ise alfa, değilse köşe fon renginden fark. doldur: fon renkli kapalı boşlukları da say."""
    if im.mode == "RGBA":
        a = np.asarray(im)
        if (a[..., 3] < 250).mean() > 0.05:
            return a[..., 3] > 127
        im = im.convert("RGB")
    a = np.asarray(im.convert("RGB")).astype(int)
    m = np.abs(a - fon_rengi(a)).sum(2) > esik
    return _delik_doldur(m) if doldur else m


def _delik_doldur(m):
    """Fona kenardan ulaşılamayan kapalı boşlukları doldurur (cam gibi fon renkli iç alanlar)."""
    h, w = m.shape
    dis = np.zeros_like(m)
    dis[0, :] = ~m[0, :]
    dis[-1, :] = ~m[-1, :]
    dis[:, 0] |= ~m[:, 0]
    dis[:, -1] |= ~m[:, -1]
    bos = ~m
    while True:
        y = dis.copy()
        y[1:, :] |= dis[:-1, :]
        y[:-1, :] |= dis[1:, :]
        y[:, 1:] |= dis[:, :-1]
        y[:, :-1] |= dis[:, 1:]
        y &= bos
        if (y == dis).all():
            break
        dis = y
    return ~dis


def _bolutler(v, en_az, bosluk):
    """1B doluluk dizisinden dolu aralıklar; 'bosluk'tan kısa boşluklar birleştirilir."""
    segs, s = [], None
    for i, x in enumerate(v):
        if x and s is None:
            s = i
        if not x and s is not None:
            segs.append([s, i])
            s = None
    if s is not None:
        segs.append([s, len(v)])
    bir = []
    for g in segs:
        if bir and g[0] - bir[-1][1] < bosluk:
            bir[-1][1] = g[1]
        else:
            bir.append(g)
    return [tuple(g) for g in bir if g[1] - g[0] >= en_az]


def gorunusler(yol, adlar=None):
    im = Image.open(yol).convert("RGB")
    m = maske(im)
    h, w = m.shape
    satirlar = _bolutler(m.sum(1) > 2, h // 20, h // 40)
    sonuc = []
    for (y0, y1) in satirlar:
        sut = _bolutler(m[y0:y1].sum(0) > 2, w // 30, max(4, w // 150))
        for (x0, x1) in sut:
            alt = m[y0:y1, x0:x1]
            ys = np.where(alt.any(1))[0]
            yy0, yy1 = y0 + int(ys.min()), y0 + int(ys.max()) + 1
            sonuc.append((im.crop((x0, yy0, x1, yy1)), m[yy0:yy1, x0:x1]))
    if adlar is None:
        adlar = TR_ADLAR if len(sonuc) == 6 else MS_ADLAR if len(sonuc) == 4 else [f"g{i}" for i in range(len(sonuc))]
    if len(adlar) != len(sonuc):
        raise SystemExit(f"{yol}: {len(adlar)} görünüş beklenirdi, {len(sonuc)} bulundu")
    return [(a, g, mk) for a, (g, mk) in zip(adlar, sonuc)]


def normal_maske(m):
    """Siluet kutusuna kırpar, oranı koruyarak NORM x NORM tuvale ortalar."""
    ys, xs = np.where(m)
    if len(ys) == 0:
        return np.zeros((NORM, NORM), bool), 1.0
    k = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    oran = k.shape[1] / k.shape[0]
    s = (NORM - 8) / max(k.shape)
    yeni = Image.fromarray((k * 255).astype(np.uint8)).resize((max(1, round(k.shape[1] * s)), max(1, round(k.shape[0] * s))), Image.BILINEAR)
    t = np.zeros((NORM, NORM), bool)
    a = np.asarray(yeni) > 127
    oy, ox = (NORM - a.shape[0]) // 2, (NORM - a.shape[1]) // 2
    t[oy:oy + a.shape[0], ox:ox + a.shape[1]] = a
    return t, oran


def iou(m1, m2, ayna_dene=False):
    a, o1 = normal_maske(m1)
    b, o2 = normal_maske(m2)
    def _i(x, y):
        u = (x | y).sum()
        return float((x & y).sum() / u) if u else 0.0
    d = _i(a, b)
    ayna = False
    if ayna_dene:
        d2 = _i(a, b[:, ::-1])
        if d2 > d + 0.02:
            d, ayna = d2, True
    return {"iou": round(d, 3), "oran_pafta": round(o1, 3), "oran_model": round(o2, 3),
            "oran_fark_yuzde": round(100 * (o2 - o1) / o1, 1), "ayna": ayna}


def _dogrusal(c):
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def palet(im, m, k=10, tekrar=20):
    """Basit k-ortalama (numpy; rastgelelik yok: başlangıç parlaklık sırasına göre eşit aralıklı örnekler)."""
    a = np.asarray(im.convert("RGB")).reshape(-1, 3)[m.reshape(-1)].astype(float)
    if len(a) == 0:
        return []
    if len(a) > 60000:
        a = a[:: len(a) // 60000 + 1]
    sira = np.argsort(a.sum(1))
    mer = a[sira[np.linspace(0, len(a) - 1, k).astype(int)]]
    for _ in range(tekrar):
        d = ((a[:, None, :] - mer[None]) ** 2).sum(2)
        e = d.argmin(1)
        for i in range(k):
            if (e == i).any():
                mer[i] = a[e == i].mean(0)
    say = np.bincount(e, minlength=k)
    cikti = []
    for i in np.argsort(-say):
        if say[i] == 0:
            continue
        c = mer[i]
        cikti.append({"hex": "#%02x%02x%02x" % tuple(int(round(v)) for v in c), "pay": round(100 * say[i] / len(a), 1),
                      "blender": [round(float(v), 4) for v in _dogrusal(c)]})
    return cikti


def _ana(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    kom = argv[0]
    if kom == "kes":
        cik = Path(argv[2])
        cik.mkdir(parents=True, exist_ok=True)
        for ad, g, _ in gorunusler(argv[1]):
            g.save(cik / f"{ad}.png")
            print(f"{ad}: {g.width}x{g.height} -> {cik / (ad + '.png')}")
        return 0
    if kom == "renk":
        k = int(argv[argv.index("--k") + 1]) if "--k" in argv else 10
        gor = argv[argv.index("--gorunus") + 1] if "--gorunus" in argv else None
        im = Image.open(argv[1]).convert("RGB")
        if gor:
            sec = [x for x in gorunusler(argv[1]) if x[0] == gor]
            if not sec:
                raise SystemExit(f"görünüş yok: {gor}")
            im = sec[0][1]
        m = maske(im, doldur=False)
        for p in palet(im, m, k):
            print(f"{p['hex']}  %{p['pay']:5.1f}  blender {tuple(p['blender'])}")
        return 0
    if kom == "benzerlik":
        m1 = maske(Image.open(argv[1]))
        m2 = maske(Image.open(argv[2]))
        print(json.dumps(iou(m1, m2, ayna_dene=True), ensure_ascii=False))
        return 0
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(_ana(sys.argv[1:]))
