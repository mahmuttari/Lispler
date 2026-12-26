#!/usr/bin/env python3
# KOY1 (21 Aralık 2026): Köy kurma paftalarını keser (cnv_kes.py'den). KY01..KY05 (3×2, saydam) → www/gorsel/koy/
# k01..k30.webp (320 px, alt kenara oturtulmuş: yapı çayıra basar). Sıra: yapı i seviye l → i*3+l (ev, fırın, kuyu,
# değirmen, demirci, bahçe, çeşme, kule), k25..k30 köylüler. KY06 → koy-cayir.webp (çayır, opak).
#   python araclar/koy_kes.py [KY01 … KY06]
import os, sys
from PIL import Image
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
H = f'{K}/gorsel/hamkoy'; C = f'{K}/www/gorsel/koy'; os.makedirs(C, exist_ok=True)

def kare(im, boy, pay=0.06):
    a = im.getchannel('A').point(lambda v: 255 if v > 24 else 0)
    kutu = a.getbbox()
    if not kutu: return None
    im = im.crop(kutu); w, h = im.size; s = int(max(w, h) * (1 + 2 * pay))
    tuval = Image.new('RGBA', (s, s), (0, 0, 0, 0)); tuval.alpha_composite(im, ((s - w) // 2, s - h - int(max(w, h) * 0.02)))
    return tuval.resize((boy, boy), Image.LANCZOS)

kodlar = sys.argv[1:] or ['KY01', 'KY02', 'KY03', 'KY04', 'KY05', 'KY07', 'KY08']
for kod in kodlar:
    yol = f'{H}/{kod}.png'
    if not os.path.exists(yol): print(kod, 'YOK'); continue
    im = Image.open(yol).convert('RGBA')
    if kod in ('KY06', 'KY07'):  # KY07 (KOY2): yollu, ılık ışıklı çayır; KY06'nın yerini alır
        c = Image.open(yol).convert('RGB'); c = c.resize((1280, round(1280 * c.height / c.width)), Image.LANCZOS)
        c.save(f'{C}/koy-cayir.webp', quality=84); print(kod, '→ koy-cayir'); continue
    # Parçalar (alfa > 24 bağlı bölgeler) ağırlık merkezinin düştüğü hücreye verilir: pelerin, top gibi taşan uçlar kesilmez
    import numpy as np
    from scipy import ndimage
    n = int(kod[2:]); W, Hh = im.size; cw, ch = W // 3, Hh // 2
    dizi = np.array(im); etiket, say = ndimage.label(dizi[:, :, 3] > 24)
    merkez = ndimage.center_of_mass(np.ones_like(etiket), etiket, range(1, say + 1))
    hucre = np.zeros(say + 1, dtype=int) - 1
    for i, (my, mx) in enumerate(merkez): hucre[i + 1] = min(int(my // ch), 1) * 3 + min(int(mx // cw), 2)
    for h in range(6):
        no = (30 if n == 8 else (n - 1) * 6) + h + 1  # KY08 (KOY2): koyun, keçi, inek → k31..k36
        maske = hucre[etiket] == h
        parca = dizi.copy(); parca[~maske] = 0
        k = kare(Image.fromarray(parca, 'RGBA'), 320 if n <= 4 else 220 if n == 8 else 200)
        if k is None: print(kod, no, 'BOŞ'); continue
        k.save(f'{C}/k{no:02d}.webp', quality=88)
    print(kod, '→ 6 parça,', say, 'parça')
