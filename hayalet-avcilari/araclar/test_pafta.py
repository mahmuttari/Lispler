#!/usr/bin/env python3
"""pafta.py sınaması: python3 araclar/test_pafta.py (ya da pytest araclar/test_pafta.py)."""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pafta as P  # noqa: E402

KOK = Path(__file__).resolve().parent.parent


def test_tr_paftalari_alti_gorunus():
    for no in range(1, 11):
        yol = KOK / f"gorsel/hamblender/TR{no:02d}.png"
        if yol.exists():
            adlar = [a for a, _, _ in P.gorunusler(yol)]
            assert adlar == P.TR_ADLAR, (yol.name, adlar)


def test_ms_paftalari_dort_gorunus():
    for no in (1, 3, 13):
        yol = KOK / f"gorsel/hamblender/MS{no:02d}.png"
        if yol.exists():
            assert [a for a, _, _ in P.gorunusler(yol)] == P.MS_ADLAR, yol.name


def test_iou_kendisi_bir_ve_ayna():
    m = np.zeros((100, 140), bool)
    m[20:80, 10:60] = True
    m[40:60, 60:130] = True          # sağa uzanan namlu
    assert P.iou(m, m)["iou"] == 1.0
    ters = P.iou(m, m[:, ::-1])
    assert ters["iou"] < 0.9
    assert P.iou(m, m[:, ::-1], ayna_dene=True)["ayna"] is True


def test_palet_renkleri():
    from PIL import Image
    a = np.full((60, 60, 3), 210, np.uint8)
    a[10:50, 10:30] = (164, 214, 16)
    a[10:50, 30:50] = (239, 134, 29)
    im = Image.fromarray(a)
    p = P.palet(im, P.maske(im, doldur=False), k=2)
    hexler = {x["hex"] for x in p}
    assert hexler == {"#a4d610", "#ef861d"}, hexler
    assert all(0 <= v <= 1 for x in p for v in x["blender"])


if __name__ == "__main__":
    for ad, f in list(globals().items()):
        if ad.startswith("test_"):
            f()
            print("✓", ad)
