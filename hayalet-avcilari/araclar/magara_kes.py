#!/usr/bin/env python3
# MGR1 (20 Aralık 2026): ChatGPT mağara paftalarını (gorsel/hammagara/MG01-MG08) keser, www/gorsel'e webp yazar ve liste.js'e ekler.
#   python araclar/magara_kes.py
import json, os, re
from PIL import Image
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
HAM, W = f'{K}/gorsel/hammagara', f'{K}/www/gorsel'
TURLER = ['kristal', 'buz', 'lav', 'maden', 'orman']
PAFTA = {
    'MG06': ([f'mag-agiz-{t}' for t in TURLER] + ['mag-simge'], [320] * 5 + [128]),
    'MG07': ([f'mag-kaya-{t}' for t in TURLER] + ['mag-kaya-yedek'], [200] * 6),
    'MG08': ([f'mag-hazine-{t}' for t in TURLER] + ['mag-hazine-kirik'], [150] * 6),
}
yazilan = {}
for i, t in enumerate(TURLER):
    im = Image.open(f'{HAM}/MG0{i + 1}.png').convert('RGB').resize((1536, 1024), Image.LANCZOS)
    ad = f'mag-ic-{t}'; im.save(f'{W}/{ad}.webp', 'WEBP', quality=80, method=6); yazilan[ad] = list(im.size)
for kod, (adlar, boylar) in PAFTA.items():
    im = Image.open(f'{HAM}/{kod}.png').convert('RGBA')
    cw, ch = im.width // 3, im.height // 2
    for n, (ad, boy) in enumerate(zip(adlar, boylar)):
        h = im.crop(((n % 3) * cw, (n // 3) * ch, (n % 3 + 1) * cw, (n // 3 + 1) * ch))
        a = h.getchannel('A').point(lambda v: 255 if v > 24 else 0)
        kutu = a.getbbox()
        if not kutu: raise SystemExit(f'{kod} {ad}: boş hücre')
        h = h.crop(kutu)
        o = boy / max(h.size)
        h = h.resize((max(1, round(h.width * o)), max(1, round(h.height * o))), Image.LANCZOS)
        h.save(f'{W}/{ad}.webp', 'WEBP', quality=86, method=6); yazilan[ad] = list(h.size)
yol = f'{W}/liste.js'
metin = open(yol, encoding='utf-8').read()
m = re.search(r'const GORSEL_LISTESI = (\{.*?\});\n', metin, re.S)
liste = json.loads(m.group(1)); liste.update(yazilan)
yeni = json.dumps(liste, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', ' ')
open(yol, 'w', encoding='utf-8', newline='').write(metin[:m.start(1)] + yeni + metin[m.end(1):])
print('TAMAM', len(yazilan), yazilan)
