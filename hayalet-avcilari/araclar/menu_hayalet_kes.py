#!/usr/bin/env python3
# MNH1 (27 Aralık 2026): ana menü hayaletlerinin poz paftalarını keser. MH01..MH04 (3×2, saydam) → www/gorsel/menu-hayalet/<ad>-1..6.webp.
# Bir hayaletin 6 pozu aynı ölçekte ve aynı dayanakta kesilir (süzülenler baş tepesinden, bulutlular bulut tabanından), poz geçerken gövde kaymaz.
#   python araclar/menu_hayalet_kes.py
import os
import numpy as np
from scipy import ndimage
from PIL import Image
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
H = f'{K}/gorsel/hammenuhayalet'; C = f'{K}/www/gorsel/menu-hayalet'; os.makedirs(C, exist_ok=True)
BOY = 288
for kod, ad, taban in (('MH01', 'ceee', False), ('MH02', 'fener', False), ('MH03', 'uyku', True), ('MH04', 'bakan', True)):
    d = np.array(Image.open(f'{H}/{kod}.png').convert('RGBA')); Y, X = d.shape[:2]
    et, n = ndimage.label(d[:, :, 3] > 24)
    alan = ndimage.sum_labels(np.ones_like(et), et, range(1, n + 1)); mer = ndimage.center_of_mass(np.ones_like(et), et, range(1, n + 1))
    huc = np.full(n + 1, -1)
    for i, (y, x) in enumerate(mer):
        if alan[i] >= 60: huc[i + 1] = min(int(y // (Y / 2)), 1) * 3 + min(int(x // (X / 3)), 2)
    genis = ndimage.grey_dilation(np.where(et > 0, huc[et] + 1, 0), size=(5, 5))  # yumuşak kenar pikselleri de kalsın
    parca = []
    for h in range(6):
        m = genis == h + 1; ys, xs = np.nonzero(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        by = int((y1 - y0) * 0.14)
        s = xs[(ys > y1 - by) if taban else (ys < y0 + by)]
        ax, ay = (s.min() + s.max()) / 2, (y1 if taban else y0)
        p = d.copy(); p[~m] = 0; parca.append((Image.fromarray(p, 'RGBA'), ax, ay, x0 - ax, x1 - ax, y0 - ay, y1 - ay))
    sol, sag = min(p[3] for p in parca), max(p[4] for p in parca); ust, alt = min(p[5] for p in parca), max(p[6] for p in parca)
    k = max(sag - sol, alt - ust) * 1.06; ox = (sol + sag) / 2 - k / 2; oy = (alt + k * 0.03 - k) if taban else (ust + alt) / 2 - k / 2
    for i, (im, ax, ay, *_) in enumerate(parca):
        L, T = ax + ox, ay + oy
        im.transform((BOY, BOY), Image.EXTENT, (L, T, L + k, T + k), Image.BICUBIC).save(f'{C}/{ad}-{i + 1}.webp', quality=88)
    print(kod, ad, 'kare', round(k), 'dayanaklar', [(round(p[1]), round(p[2])) for p in parca])
