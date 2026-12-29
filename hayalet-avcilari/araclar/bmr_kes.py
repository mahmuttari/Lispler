#!/usr/bin/env python3
# BMR1 (29 Aralık 2026): bumerang ve pervaneli silahlar. gorsel/hambumerang/BM01.png (ChatGPT, 3×2, saydam) → www/gorsel/silah-{bumerang,pervane,testere}.webp
# ve www/gorsel/bmr-{boss,iz,parilti}.webp. Yeni çizim yapılmaz: yalnız kesme, hale temizliği ve küçültme. Dönen parçanın dönme
# noktası (göbek ya da ağırlık merkezi) karenin ortasındadır; oyunda dönerken yalpalamaz.
#   python araclar/bmr_kes.py
import os
import numpy as np
from PIL import Image
from scipy import ndimage
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
G = f'{K}/www/gorsel'
d = np.array(Image.open(f'{K}/gorsel/hambumerang/BM01.png').convert('RGBA'))
print('boyut', d.shape, 'alfa yüzdelik', np.percentile(d[:, :, 3], [5, 25, 50, 75, 95]))
# ad, hücre, dönme merkezi (pafta pikseli; None: ağırlık merkezi), çıktı boyu, alfa eşiği
ISLER = [('silah-bumerang', 0, 0, None, 192, 110), ('silah-pervane', 1, 0, (767, 275), 192, 110), ('silah-testere', 2, 0, (1272, 259), 192, 110),
         ('bmr-boss', 0, 1, None, 192, 110), ('bmr-iz', 1, 1, (760, 746), 192, 24), ('bmr-parilti', 2, 1, (1264, 746), 128, 60)]
for ad, sx, sy, orta, boy, esik in ISLER:
    h = d.copy(); m = np.zeros(h.shape[:2], bool); m[sy * 512:(sy + 1) * 512, sx * 512:(sx + 1) * 512] = True
    a = h[:, :, 3].astype(float) * m
    kati = a >= esik
    et, n = ndimage.label(kati); al = np.bincount(et.ravel()); al[0] = 0
    kati &= al[et] > 400
    if ad == 'bmr-iz': yeni = np.clip((a - esik) * 255 / (255 - esik), 0, 255) * kati
    else: yeni = np.where(kati, np.clip((a - esik) * 255 / (235 - esik), 0, 255), 0)
    h[:, :, 3] = yeni.astype('uint8'); h[h[:, :, 3] == 0] = 0
    ys, xs = np.nonzero(h[:, :, 3])
    cx, cy = orta or (xs.mean(), ys.mean())
    r = int(np.ceil(max(xs.max() - cx, cx - xs.min(), ys.max() - cy, cy - ys.min()))) + 4
    t = Image.new('RGBA', (2 * r, 2 * r)); t.alpha_composite(Image.fromarray(h, 'RGBA').crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)), (int(xs.min() - cx + r), int(ys.min() - cy + r)))
    t.resize((boy, boy), Image.LANCZOS).save(f'{G}/{ad}.webp', quality=90)
    print(ad, 'merkez', round(cx), round(cy), 'yarıçap', r, os.path.getsize(f'{G}/{ad}.webp'))
