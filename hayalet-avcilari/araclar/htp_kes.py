# HTP1: ChatGPT'nin Hayalet Topu paftalarını (gorsel/CHATGPT-ISTEMI-HTP.md) keser: python araclar/htp_kes.py <HTP01.png> <HTP02.png> <HTP03.png>
import os, sys
from PIL import Image
C = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'www', 'gorsel', 'htp'); os.makedirs(C, exist_ok=True)
Image.open(sys.argv[1]).convert('RGB').resize((1200, 700), Image.LANCZOS).save(f'{C}/saha.webp', quality=86)
for yol, adlar in ((sys.argv[2], ['hayalet-1', 'hayalet-2', 'hayalet-3', 'hayalet-4']), (sys.argv[3], ['girdap', 'halka-mavi', 'halka-turuncu', 'dugme'])):
    im = Image.open(yol).convert('RGBA'); a = im.getchannel('A').point(lambda v: 255 if v > 24 else 0)
    # boş sütunlardan parça sınırları
    dolu = [a.crop((x, 0, x + 1, im.height)).getbbox() is not None for x in range(im.width)]
    par, bas = [], None
    for x, d in enumerate(dolu + [False]):
        if d and bas is None: bas = x
        if not d and bas is not None:
            if x - bas > 60: par.append((bas, x))
            bas = None
    assert len(par) == len(adlar), par
    for ad, (x0, x1) in zip(adlar, par):
        p = im.crop((x0, 0, x1, im.height)); p = p.crop(p.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
        if ad == 'girdap': p.thumbnail((256, 256), Image.LANCZOS); k = p
        else:
            n = max(p.size); k = Image.new('RGBA', (n, n)); k.paste(p, ((n - p.width) // 2, (n - p.height) // 2)); k = k.resize((256, 256), Image.LANCZOS)
        k.save(f'{C}/{ad}.webp', quality=90)
print(sorted(os.listdir(C)))
