#!/usr/bin/env python3
# CNV1 (21 Aralık 2026): Canavar yetiştirme paftalarını keser (fta_kes.py'den). CV01, CV02 (3×2, saydam) → www/gorsel/cnv/
# c01..c12.webp (256 px). Sıra: yumurta, yavru, genç ateş, genç rüzgâr, genç kristal, ateş topu, yetişkin ateş, rüzgâr,
# kristal, et, meyve, kristal yem.
#   python araclar/cnv_kes.py [CV01 CV02]
import os, sys
from PIL import Image
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
H = f'{K}/gorsel/hamcnv'; C = f'{K}/www/gorsel/cnv'; os.makedirs(C, exist_ok=True)

def kare(im, boy, pay=0.06):
    a = im.getchannel('A').point(lambda v: 255 if v > 24 else 0)
    kutu = a.getbbox()
    if not kutu: return None
    im = im.crop(kutu); w, h = im.size; s = int(max(w, h) * (1 + 2 * pay))
    tuval = Image.new('RGBA', (s, s), (0, 0, 0, 0)); tuval.alpha_composite(im, ((s - w) // 2, (s - h) // 2))
    return tuval.resize((boy, boy), Image.LANCZOS)

kodlar = sys.argv[1:] or ['CV01', 'CV02']
for kod in kodlar:
    yol = f'{H}/{kod}.png'
    if not os.path.exists(yol): print(kod, 'YOK'); continue
    im = Image.open(yol).convert('RGBA')
    if kod in ('FA05', 'FA06'):
        ad, boy = ('fta-kamera', 160) if kod == 'FA05' else ('fta-cerceve', 320)
        kare(im, boy, 0.02).save(f'{C}/{ad}.webp', quality=88); print(kod, '→', ad); continue
    # Parçalar (alfa > 24 bağlı bölgeler) ağırlık merkezinin düştüğü hücreye verilir: pelerin, top gibi taşan uçlar kesilmez
    import numpy as np
    from scipy import ndimage
    n = int(kod[2:]); W, Hh = im.size; cw, ch = W // 3, Hh // 2
    dizi = np.array(im); etiket, say = ndimage.label(dizi[:, :, 3] > 24)
    merkez = ndimage.center_of_mass(np.ones_like(etiket), etiket, range(1, say + 1))
    hucre = np.zeros(say + 1, dtype=int) - 1
    for i, (my, mx) in enumerate(merkez): hucre[i + 1] = min(int(my // ch), 1) * 3 + min(int(mx // cw), 2)
    for h in range(6):
        no = (n - 1) * 6 + h + 1
        maske = hucre[etiket] == h
        parca = dizi.copy(); parca[~maske] = 0
        k = kare(Image.fromarray(parca, 'RGBA'), 256)
        if k is None: print(kod, no, 'BOŞ'); continue
        k.save(f'{C}/c{no:02d}.webp', quality=88)
    print(kod, '→ 6 parça,', say, 'parça')
