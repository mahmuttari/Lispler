#!/usr/bin/env python3
# BUL3 (21 Aralık 2026): bulmaca paftalarını keser (ChatGPT resimleri; Claude çizmez, yalnız keser).
#   BL01 (3 × 2) → bul-kart-arka, bul-kart-on, bul-yildiz, bul-yildiz-bos, bul-dosya, bul-zarf
#   BL02 (3 × 2, 6 kare) → bul-rozet.webp (6 karelik yatay şerit; kareler alfa ağırlık merkezine göre hizalanır)
#   BL03 (4 × 3) → bul-nesne-0..11
#   python araclar/bul_kes.py
import os
import numpy as np
from PIL import Image
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
H = f'{K}/gorsel/hambulmaca'; C = f'{K}/www/gorsel'

def hucre(im, sut, sat, i):
    w, h = im.size[0] // sut, im.size[1] // sat
    return im.crop(((i % sut) * w, (i // sut) * h, (i % sut + 1) * w, (i // sut + 1) * h))

def kare(im, boy, pay=0.03):
    kutu = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    im = im.crop(kutu); w, h = im.size; s = int(max(w, h) * (1 + 2 * pay))
    t = Image.new('RGBA', (s, s), (0, 0, 0, 0)); t.alpha_composite(im, ((s - w) // 2, (s - h) // 2))
    return t.resize((boy, boy), Image.LANCZOS)

if os.path.exists(f'{H}/BL01.png'):
    im = Image.open(f'{H}/BL01.png').convert('RGBA')
    for i, (ad, boy) in enumerate([('bul-kart-arka', 256), ('bul-kart-on', 256), ('bul-yildiz', 128), ('bul-yildiz-bos', 128), ('bul-dosya', 256), ('bul-zarf', 192)]):
        kare(hucre(im, 3, 2, i), boy).save(f'{C}/{ad}.webp', quality=90); print('BL01 →', ad)
if os.path.exists(f'{H}/BL02.png'):
    im = Image.open(f'{H}/BL02.png').convert('RGBA'); B = 200; serit = Image.new('RGBA', (B * 6, B), (0, 0, 0, 0))
    for i in range(6):
        h = hucre(im, 3, 2, i); a = np.array(h.getchannel('A')) > 24
        ys, xs = np.nonzero(a); my, mx = int(ys.mean()), int(xs.mean()); s = 560
        t = Image.new('RGBA', (s, s), (0, 0, 0, 0)); t.alpha_composite(h, (s // 2 - mx, s // 2 - my))
        serit.alpha_composite(t.resize((B, B), Image.LANCZOS), (i * B, 0))
    serit.save(f'{C}/bul-rozet.webp', quality=90); print('BL02 → bul-rozet (6 kare)')
if os.path.exists(f'{H}/BL03.png'):
    im = Image.open(f'{H}/BL03.png').convert('RGBA')
    for i in range(12):
        kare(hucre(im, 4, 3, i), 160, 0.02).save(f'{C}/bul-nesne-{i}.webp', quality=88)
    print('BL03 → bul-nesne-0..11')
