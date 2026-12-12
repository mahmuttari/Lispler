#!/usr/bin/env python3
"""MS model paftalarını Meshy "Image to 3D / Multi-view" girdisine böler (yalnız kırpma ve kenar boşluğu; çizim yok).

Her pafta (gorsel/hamblender/MSnn.png) soldan sağa: ön, yan, arka, 3/4. Her görünüş kendi sütunundan kırpılır,
paftanın kendi arka plan rengiyle kare tuvale ortalanır: gorsel/meshy-girdi/<kod>/{1-on,2-yan,3-arka,4-uc-ceyrek}.jpg (kalite 95)
Kullanım: python3 araclar/meshy_girdi.py [kod…]   (kod verilmezse 13 karakterin hepsi)
Hayvanlar (timsah, kedi, kopek, kus) gorsel/hammeshy/pafta/<kod>.png'den, yalnız adıyla istenince bölünür.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

KOK = Path(__file__).resolve().parent.parent
ESLEME = {1: "kinkin", 2: "veryi", 3: "kornet", 4: "mark", 5: "kent", 6: "ponko", 7: "gul",
          8: "rani", 9: "beti", 10: "fanatik", 11: "silsen", 12: "sercin", 13: "bot"}
ADLAR = ["1-on", "2-yan", "3-arka", "4-uc-ceyrek"]
PAY = 24  # figür çevresinde bırakılan boşluk (px)


def sutunlar(d):
    col = d.sum(0) > 3
    segs, s = [], None
    for x, v in enumerate(col):
        if v and s is None:
            s = x
        if not v and s is not None:
            segs.append((s, x))
            s = None
    if s is not None:
        segs.append((s, len(col)))
    return [g for g in segs if g[1] - g[0] > 20]


HAYVAN = ["timsah", "kedi", "kopek", "kus", "tava", "tak",  # gorsel/hammeshy/pafta/<kod>.png (TAV1: tava, ZTK1: boss giriş takı da aynı yoldan)
          "gul-poz", "gul-2-poz", "gul-3-poz"]  # POZ1: Güllu'nun yay tutan pozlu kart modeli (POZ-MODEL-ISTEM.md)
HAYVAN += [f"{k}{n}-poz" for k in ("veryi", "mark", "kent", "rani", "silsen", "sercin") for n in ("", "-2", "-3")]  # POZ3: seçilen 18 kart modeli
HAYVAN += [f"{k}{n}-poz" for k in ("beti", "fanatik", "kinkin", "kornet", "ponko") for n in ("", "-2", "-3")]  # POZ4: kalan 5 avcının 15 kart modeli
HAYVAN += [f"{k}-{n}" for k in ESLEME.values() if k != "bot" for n in (2, 3)]  # YEN1: kostüm 2-3 oyun modeli girdileri (pafta/<kod>-<n>.png)
HAYVAN += [p.stem for p in sorted((KOK / "gorsel" / "hammeshy" / "pafta").glob("boss-*.png"))]  # BMD1: 52 boss modeli (BOSS-MODEL-ISTEM.md)
HAYVAN += [p.stem for p in sorted((KOK / "gorsel" / "hammeshy" / "pafta").glob("tak-??.png"))]  # UTK1: ülkeye özgü boss giriş takları (TAK-ULKE-ISTEM.md)
BIRLESTIR = 90  # POZ1: aynı görünüşün parçaları (gövdeden boşlukla ayrı duran yay) bu kadar px'ten yakınsa birleşir; görünüşler arası boşluk daha geniş


def bol(no, kod):
    yol = KOK / (f"gorsel/hammeshy/pafta/{kod}.png" if no is None else f"gorsel/hamblender/MS{no:02d}.png")
    im = Image.open(yol).convert("RGB")
    a = np.asarray(im).astype(int)
    bg = tuple(int(v) for v in a[5, 5])
    d = np.abs(a - np.array(bg)).sum(2) > 40
    segs = sutunlar(d)
    while len(segs) > 4:  # POZ1: en dar boşluk BIRLESTIR'dan darsa iki komşu parça tek görünüştür
        i = min(range(len(segs) - 1), key=lambda j: segs[j + 1][0] - segs[j][1])
        if segs[i + 1][0] - segs[i][1] >= BIRLESTIR:
            break
        segs[i:i + 2] = [(segs[i][0], segs[i + 1][1])]
    if len(segs) != 4:
        raise SystemExit(f"{kod}: 4 görünüş beklenirdi, {len(segs)} bulundu")
    cik = KOK / "gorsel/meshy-girdi" / kod
    cik.mkdir(parents=True, exist_ok=True)
    for ad, (x0, x1) in zip(ADLAR, segs):
        satir = np.where(d[:, x0:x1].sum(1) > 0)[0]
        y0, y1 = int(satir.min()), int(satir.max()) + 1
        par = im.crop((x0, y0, x1, y1))
        kenar = max(par.width, par.height) + 2 * PAY
        tuval = Image.new("RGB", (kenar, kenar), bg)
        tuval.paste(par, ((kenar - par.width) // 2, (kenar - par.height) // 2))
        tuval.save(cik / f"{ad}.jpg", quality=95)
    print(f"{kod}: {yol.name} -> {cik.relative_to(KOK)} ({kenar}px)")


if __name__ == "__main__":
    istek = set(sys.argv[1:])
    for no, kod in ESLEME.items():
        if not istek or kod in istek:
            bol(no, kod)
    for kod in HAYVAN:
        if kod in istek:
            bol(None, kod)
