#!/usr/bin/env python3
# MGR1 (20 Aralık 2026): ChatGPT mağara paftalarını (gorsel/hammagara/MG01-MG08) keser, www/gorsel'e webp yazar ve liste.js'e ekler.
#   python araclar/magara_kes.py          (MG01-MG08)
#   python araclar/magara_kes.py --sus    (MGR3: MG19-MG23 süs paftaları → mag-sus-<tur>-1..6: ağ, sarkıt, dikit, dehliz, 2 türe özgü)
#   python araclar/magara_kes.py --zemin  (MGR4: MG24-MG28 engebeli zemin → mag-zemin-<tur>, 512)
#   python araclar/magara_kes.py --doku   (MGR2: MG09-MG18 döşenebilir zemin/duvar dokuları → mag-zemin-<tur>, mag-duvar-<tur>, 512)
import json, os, re, sys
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

def doseme(im):
    # Kenarları kesintisiz yap: yarım kaydırılmış kopyayla kenara doğru artan karışım (ChatGPT tam döşenebilir çizmezse dikiş görünmesin)
    import numpy as np
    a = np.asarray(im, dtype=np.float32); h, w = a.shape[:2]
    r = np.roll(np.roll(a, h // 2, 0), w // 2, 1)
    yy, xx = np.mgrid[0:h, 0:w]
    k = np.minimum(np.minimum(xx, w - 1 - xx) / (w * 0.22), np.minimum(yy, h - 1 - yy) / (h * 0.22)).clip(0, 1)[..., None]
    return Image.fromarray((a * k + r * (1 - k)).round().clip(0, 255).astype('uint8'))

if '--doku' in sys.argv:
    for i, t in enumerate(TURLER):
        for j, tip in enumerate(['zemin', 'duvar']):
            kod = f'MG{9 + i * 2 + j:02d}'
            im = Image.open(f'{HAM}/{kod}.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)
            im = doseme(im).resize((512, 512), Image.LANCZOS)
            ad = f'mag-{tip}-{t}'; im.save(f'{W}/{ad}.webp', 'WEBP', quality=82, method=6); yazilan[ad] = list(im.size)
if '--zemin' in sys.argv:
    for i, t in enumerate(TURLER):
        kod = ['MG24', 'MG25', 'MG26', 'MG27', 'MG28'][i]
        im = Image.open(f'{HAM}/{kod}.png').convert('RGB').resize((1024, 1024), Image.LANCZOS)
        im = doseme(im).resize((512, 512), Image.LANCZOS)
        ad = f'mag-zemin-{t}'; im.save(f'{W}/{ad}.webp', 'WEBP', quality=84, method=6); yazilan[ad] = list(im.size)
for i, t in enumerate([] if ('--doku' in sys.argv or '--sus' in sys.argv or '--zemin' in sys.argv) else TURLER):
    im = Image.open(f'{HAM}/MG0{i + 1}.png').convert('RGB').resize((1536, 1024), Image.LANCZOS)
    ad = f'mag-ic-{t}'; im.save(f'{W}/{ad}.webp', 'WEBP', quality=80, method=6); yazilan[ad] = list(im.size)
if '--sus' in sys.argv:
    PAFTA = {f'MG{19 + i}': ([f'mag-sus-{t}-{n}' for n in range(1, 7)], [240] * 6) for i, t in enumerate(TURLER)}
for kod, (adlar, boylar) in ({} if ('--doku' in sys.argv or '--zemin' in sys.argv) else PAFTA).items():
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
