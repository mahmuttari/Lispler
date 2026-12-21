#!/usr/bin/env python3
# KSB1 (21 Aralık 2026): ana menü kasabası paftalarını keser (koy_kes.py'den). KS01..KS04 (3×2, saydam) → www/gorsel/kasaba/
# ks01..ks24.webp (yapılar 288 px, alt kenara oturtulmuş; efektler 128 px, ortalı). KS05 → kasaba-zemin-dikey.webp,
# KS06 → kasaba-zemin-yatay.webp (opak). Sıra gorsel/CHATGPT-ISTEMI-KASABA.md'deki gibidir.
#   python araclar/kasaba_kes.py [KS01 … KS06]
import os, sys
import numpy as np
from scipy import ndimage
from PIL import Image
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
H = f'{K}/gorsel/hamkasaba'; C = f'{K}/www/gorsel/kasaba'; os.makedirs(C, exist_ok=True)

def kare(im, boy, pay=0.05, ortala=False):
    a = im.getchannel('A').point(lambda v: 255 if v > 24 else 0)
    kutu = a.getbbox()
    if not kutu: return None
    im = im.crop(kutu); w, h = im.size; s = int(max(w, h) * (1 + 2 * pay))
    tuval = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    y = (s - h) // 2 if ortala else s - h - int(max(w, h) * 0.02)
    tuval.alpha_composite(im, ((s - w) // 2, y))
    return tuval.resize((boy, boy), Image.LANCZOS)

kodlar = sys.argv[1:] or ['KS01', 'KS02', 'KS03', 'KS04', 'KS05', 'KS06']
for kod in kodlar:
    yol = f'{H}/{kod}.png'
    if not os.path.exists(yol): print(kod, 'YOK'); continue
    if kod in ('KS05', 'KS06'):
        c = Image.open(yol).convert('RGB'); en = 900 if kod == 'KS05' else 1400
        c = c.resize((en, round(en * c.height / c.width)), Image.LANCZOS)
        ad = 'kasaba-zemin-dikey' if kod == 'KS05' else 'kasaba-zemin-yatay'
        c.save(f'{C}/{ad}.webp', quality=82); print(kod, '→', ad); continue
    im = Image.open(yol).convert('RGBA')
    # Parçalar (alfa > 24 bağlı bölgeler) ağırlık merkezinin düştüğü hücreye verilir: taşan uçlar kesilmez
    n = int(kod[2:]); W, Hh = im.size; cw, ch = W // 3, Hh // 2
    dizi = np.array(im); etiket, say = ndimage.label(dizi[:, :, 3] > 24)
    merkez = ndimage.center_of_mass(np.ones_like(etiket), etiket, range(1, say + 1))
    hucre = np.zeros(say + 1, dtype=int) - 1
    for i, (my, mx) in enumerate(merkez): hucre[i + 1] = min(int(my // ch), 1) * 3 + min(int(mx // cw), 2)
    for h in range(6):
        no = (n - 1) * 6 + h + 1
        maske = hucre[etiket] == h
        parca = dizi.copy(); parca[~maske] = 0
        k = kare(Image.fromarray(parca, 'RGBA'), 128 if n == 4 else 288, ortala=(n == 4))
        if k is None: print(kod, no, 'BOŞ'); continue
        k.save(f'{C}/ks{no:02d}.webp', quality=88)
    print(kod, '→ 6 parça,', say, 'parça')
