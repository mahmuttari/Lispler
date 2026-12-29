#!/usr/bin/env python3
# SRN1 (29 Aralık 2026): ChatGPT sarnıç ve yeraltı şehri paftalarını (gorsel/hamyeralti/YR01-YR12, istem: gorsel/CHATGPT-ISTEMI-YERALTI.md)
# keser, www/gorsel'e webp yazar, liste.js'i günceller.   python araclar/yeralti_kes.py
import json, os, re
import numpy as np
from PIL import Image
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
HAM, W = f'{K}/gorsel/hamyeralti', f'{K}/www/gorsel'
yazilan, toplam = {}, 0

def yaz(ad, im, q=84):
    global toplam
    yol = f'{W}/{ad}.webp'; im.save(yol, 'WEBP', quality=q, method=6); yazilan[ad] = list(im.size); toplam += os.path.getsize(yol)

def doseme(im, dikey=True):  # kenar dikişi görünmesin: yarım kaydırılmış kopyayla kenara doğru karışım (magara_kes.py ile aynı yol)
    a = np.asarray(im, dtype=np.float32); h, w = a.shape[:2]
    r = np.roll(np.roll(a, h // 2, 0), w // 2, 1)
    yy, xx = np.mgrid[0:h, 0:w]
    k = np.minimum(np.minimum(xx, w - 1 - xx) / (w * 0.22), np.minimum(yy, h - 1 - yy) / (h * 0.22)).clip(0, 1)[..., None]
    return Image.fromarray((a * k + r * (1 - k)).round().clip(0, 255).astype('uint8'))

def dikis(im):  # kenarlar zaten birleşiyor mu: karşı kenar farkının iç komşu farkına oranı
    a = np.asarray(im, dtype=np.float32); ic = np.abs(np.diff(a, axis=1)).mean() + np.abs(np.diff(a, axis=0)).mean()
    return (np.abs(a[:, 0] - a[:, -1]).mean() + np.abs(a[0] - a[-1]).mean()) / max(1e-3, ic)

for kod, ad in {'YR01': 'mag-zemin-sarnic', 'YR02': 'mag-su-sarnic', 'YR03': 'mag-duvar-sarnic', 'YR07': 'mag-zemin-yeralti', 'YR08': 'mag-duvar-yeralti'}.items():
    im = Image.open(f'{HAM}/{kod}.png').convert('RGB').resize((512, 512), Image.LANCZOS); o = dikis(im)
    tugla = kod in ('YR01', 'YR03')  # derz çizgili dokuda karışım derzleri çift gösterir: yalnız kenar çok kötüyse
    if o > (6 if tugla else 1.6): im = doseme(im)
    print(ad, 'dikiş oranı', round(float(o), 2)); yaz(ad, im, 82)
for kod, tur in (('YR04', 'sarnic'), ('YR09', 'yeralti')):
    im = Image.open(f'{HAM}/{kod}.png').convert('RGB').resize((384, 256), Image.LANCZOS)
    if tur == 'yeralti':  # üç göz birbirinin kopyası, aralarında düşey dikiş var: gözün son 9 pikseli sonraki gözün başına (aynalı) karışır
        a = np.asarray(im, dtype=np.float32).copy(); g = a[:, :128].copy()
        for i in range(9): k = (i + 1) / 9; g[:, 119 + i] = g[:, 119 + i] * (1 - k) + g[:, 8 - i] * k
        im = Image.fromarray(np.concatenate([g] * 3, 1).round().astype('uint8'))
    yaz(f'mag-yuz-{tur}', im, 86)

def kutu(h): return h.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
def hucre(kod, n):
    im = Image.open(f'{HAM}/{kod}.png').convert('RGBA'); cw, ch = im.width // 3, im.height // 2
    return im.crop(((n % 3) * cw, (n // 3) * ch, (n % 3 + 1) * cw, (n // 3 + 1) * ch))
def kes(h, k, boy):
    h = h.crop(k); o = boy / max(h.size); return h.resize((max(1, round(h.width * o)), max(1, round(h.height * o))), Image.LANCZOS)
s, y = 'mag-sus-sarnic-', 'mag-sus-yeralti-'
PAFTA = {
    'YR05': [(s + '1', 340), (s + '2', 340), (s + '3', 340), ('mag-agiz-sarnic', 320), ('mag-hazine-sarnic', 150), (s + '5', 170)],
    'YR06': [(s + '6', 150), (s + '9', 72), (s + '4', 240), (s + '10', 300), None, None],
    'YR10': [('mag-agiz-yeralti', 320), None, (y + '1', 220), (y + '3', 200), ('mag-hazine-yeralti', 150), (y + '7', 260)],
    'YR11': [None, None, (y + '4', 240), (y + '10', 300), (y + '8', 210), (y + '9', 140)],
}
for kod, hs in PAFTA.items():
    for n, q in enumerate(hs):
        if not q: continue
        h = hucre(kod, n); k = kutu(h)
        if not k: raise SystemExit(f'{kod} {q[0]}: boş hücre')
        yaz(q[0], kes(h, k, q[1]), 86)
for kod, a, b, adlar, boy in (('YR06', 4, 5, (s + '7', s + '8'), 110), ('YR11', 0, 1, (y + '5', y + '6'), 130)):  # iki kare aynı kutuda: çevrilince kımıldamaz
    hs = [hucre(kod, a), hucre(kod, b)]
    if kod == 'YR11':  # kaideleri üst üste getir
        ka, kb = kutu(hs[0]), kutu(hs[1]); hs[1] = hs[1].transform(hs[1].size, Image.AFFINE, (1, 0, kb[2] - ka[2], 0, 1, kb[3] - ka[3]))
    ks = [kutu(h) for h in hs]; k = (min(q[0] for q in ks), min(q[1] for q in ks), max(q[2] for q in ks), max(q[3] for q in ks))
    for h, ad in zip(hs, adlar): yaz(ad, kes(h, k, boy), 86)
h = Image.open(f'{HAM}/YR12.png').convert('RGBA'); yaz(y + '2', kes(h, kutu(h), 210), 86)

yol = f'{W}/liste.js'; metin = open(yol, encoding='utf-8', newline='').read()
m = re.search(r'const GORSEL_LISTESI = (\{.*?\});\r?\n', metin, re.S)
liste = json.loads(m.group(1)); liste.update(yazilan)
yeni = json.dumps(liste, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', ' ')
open(yol, 'w', encoding='utf-8', newline='').write(metin[:m.start(1)] + yeni + metin[m.end(1):])
print('TAMAM', len(yazilan), 'resim', round(toplam / 1024), 'KB')
