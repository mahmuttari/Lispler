#!/usr/bin/env python3
# KYK1 (29 Aralık 2026): Beri'nin kayığı. gorsel/hamkayik/KY01.png (ChatGPT, 3×2, saydam) → www/gorsel/kayik/kayik.webp (5 sütun: aşağı, sağ aşağı,
# sağ, sağ yukarı, yukarı; üst satır bütün kayık, alt satır yalnız ön borda: avcının ayaklarını örten yakın kenar ve altı) ve simge.webp.
# Yeni çizim yapılmaz: yalnız kesme, küçültme ve maske. Zemin ortası (avcının bastığı yer) her karede hücrenin ortasındadır.
#   python araclar/kayik_kes.py
import os
import numpy as np
from PIL import Image
from scipy import ndimage
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
C = f'{K}/www/gorsel/kayik'; os.makedirs(C, exist_ok=True)
ORTA = [(256, 240), (762, 232), (1258, 238), (262, 748), (768, 752)]  # zemin ortası (pafta pikseli)
d = np.array(Image.open(f'{K}/gorsel/hamkayik/KY01.png').convert('RGBA')); d[d[:, :, 3] < 40] = 0
et, say = ndimage.label(d[:, :, 3] > 0); alan = np.bincount(et.ravel()); alan[0] = 0
def parca(maske): p = d.copy(); p[~maske] = 0; return p
sayfa = Image.new('RGBA', (5 * 256, 512))
for i, (cx, cy) in enumerate(ORTA):
    p = parca(et == et[cy, cx]); r, g, b, a = (p[:, :, k].astype(int) for k in range(4))
    kenar = ndimage.binary_closing((a > 200) & (r > 195) & (b > 140), iterations=3)
    # Kenar halkasının içindeki açıklık (zemin + iç duvar); ön borda her sütunda açıklığın altından başlar
    b2, _ = ndimage.label((a > 0) & ~ndimage.binary_dilation(kenar, iterations=2)); ic = b2 == b2[cy, cx]
    on = np.zeros(a.shape, bool)
    for x in np.nonzero(a.any(0))[0]:
        ys = np.nonzero(ic[:, x])[0]
        on[max(int(ys[-1]) - 3 if len(ys) else 0, cy + 6):, x] = True
    print('açıklık', int(ic.sum()), 'kayık', int((a > 0).sum()))
    for s, q in enumerate((p, np.where(on[:, :, None], p, 0).astype('uint8'))):
        im = Image.fromarray(q, 'RGBA'); kare = im.crop((cx - 256, cy - 256, cx + 256, cy + 256))
        sayfa.paste(kare.resize((256, 256), Image.LANCZOS), (i * 256, s * 256))
        if s == 0: print(i, 'taşma' if im.getbbox()[0] < cx - 256 or im.getbbox()[2] > cx + 256 else 'sığdı', im.getbbox())
sayfa.save(f'{C}/kayik.webp', quality=90)
m = np.zeros(et.shape, bool); m[512:, 1024:] = True
s = Image.fromarray(parca(m & (alan[et] > 60)), 'RGBA'); s = s.crop(s.getbbox()); s.thumbnail((160, 160), Image.LANCZOS); s.save(f'{C}/simge.webp', quality=90)
