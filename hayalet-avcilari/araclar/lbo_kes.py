# LBO1: ChatGPT'nin lobi oyunu paftalarını (gorsel/CHATGPT-ISTEMI-LBO.md → gorsel/hamlbo) keser: python araclar/lbo_kes.py
# Paftalarda resmin çevresinde yarı saydam ışıma var: gövde (alfa ≥ ESIK) ile sınır bulunur, ışıma yumuşak bir payla atılır.
import os
import numpy as np
from PIL import Image, ImageFilter
K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); H = f'{K}/gorsel/hamlbo'; C = f'{K}/www/gorsel/lbo'; os.makedirs(C, exist_ok=True)
ESIK = 235
for pafta, adlar in (('LB01', ['yakala', 'parmak', 'tkm', 'balkabagi']), ('LB02', ['tas', 'kagit', 'makas', 'kazan'])):
    im = Image.open(f'{H}/{pafta}.png').convert('RGBA'); a = np.array(im.getchannel('A'))
    g = a >= ESIK; sut = g.sum(0) > 2; par, bas = [], None
    for x, d in enumerate(list(sut) + [False]):
        if d and bas is None: bas = x
        if not d and bas is not None:
            if x - bas > 60: par.append((bas, x))
            bas = None
    assert len(par) == 4, (pafta, par)
    maske = Image.fromarray((g * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    im.putalpha(Image.fromarray(np.minimum(a, np.array(maske))))
    for ad, (x0, x1) in zip(adlar, par):
        p = im.crop((max(0, x0 - 3), 0, x1 + 3, im.height)); p = p.crop(p.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
        n = max(p.size); k = Image.new('RGBA', (n, n)); k.paste(p, ((n - p.width) // 2, n - p.height if ad == 'kazan' else (n - p.height) // 2))
        k.resize((224, 224), Image.LANCZOS).save(f'{C}/{ad}.webp', quality=88)
Image.open(f'{H}/LB03.png').convert('RGB').resize((640, 960), Image.LANCZOS).save(f'{C}/bahce.webp', quality=80)
print({f: os.path.getsize(f'{C}/{f}') for f in sorted(os.listdir(C))})
