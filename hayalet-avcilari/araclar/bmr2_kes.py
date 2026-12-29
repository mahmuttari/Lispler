#!/usr/bin/env python3
# BMR2 (29 Aralık 2026): boss atışları. gorsel/hambumerang/BS10.png, BS11.png (ChatGPT, 4×2, saydam) → www/gorsel/bsa-*.webp
# Yeni çizim yapılmaz: yalnız kesme, hale temizliği, küçültme. Dönme noktası karenin ortasıdır.
#   python araclar/bmr2_kes.py
import os
import numpy as np
from PIL import Image
from scipy import ndimage
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
P = {'BS10': (['buz', 'kemik', 'lav', 'yaprak', 'altin', 'simsek', 'deniz', 'ay'], {}, 160),
     'BS11': (['kanca', 'halka-zincir', 'yarik', 'sok', 'bicak', 'girdap', 'ruzgar', 'uyari'],
              {'kanca': 'kutu', 'halka-zincir': 'kutu', 'yarik': 'kutu', 'sok': 'kutu', 'bicak': (203, 768), 'girdap': 'kutu', 'ruzgar': 'kutu', 'uyari': (1334, 768)}, 160)}
BOY = {'halka-zincir': 64, 'yarik': 256, 'sok': 320, 'bicak': 128, 'girdap': 128, 'uyari': 128}
toplam = 0
for pafta, (adlar, orta, boy) in P.items():
    d = np.array(Image.open(f'{K}/gorsel/hambumerang/{pafta}.png').convert('RGBA'))
    a = d[:, :, 3].astype(float); et, n = ndimage.label(a >= 110); al = np.bincount(et.ravel()); al[0] = 0
    buyuk = [i for i in np.argsort(-al)[:8]]
    mer = {i: ndimage.center_of_mass(et == i) for i in buyuk}
    for i in buyuk:
        y, x = mer[i]; ad = adlar[int(y // 512) * 4 + int(x // 384)]
        m = et == i; h = d.copy(); h[:, :, 3] = np.where(m, np.clip((a - 110) * 255 / 125, 0, 255), 0).astype('uint8'); h[h[:, :, 3] == 0] = 0
        ys, xs = np.nonzero(m); o = orta.get(ad)
        cx, cy = ((xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2) if o == 'kutu' else o or (x, y)
        r = int(np.ceil(max(xs.max() - cx, cx - xs.min(), ys.max() - cy, cy - ys.min()))) + 2
        t = Image.new('RGBA', (2 * r, 2 * r)); t.alpha_composite(Image.fromarray(h, 'RGBA').crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)), (int(xs.min() - cx + r), int(ys.min() - cy + r)))
        b = BOY.get(ad, boy); f = f'{K}/www/gorsel/bsa-{ad}.webp'
        t.resize((b, b), Image.LANCZOS).save(f, quality=88); toplam += os.path.getsize(f)
        print(ad, 'merkez', round(cx), round(cy), 'yarıçap', r, os.path.getsize(f))
print('toplam', toplam)
