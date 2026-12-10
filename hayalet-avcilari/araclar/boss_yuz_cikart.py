"""Hayalet Avcıları B3Y1: 3B boss yüz çıkartmaları.

2B klasik boss'un onaylı beş ifade resminden (www/gorsel/hayalet-boss-<ifade>.webp) yüz öğelerini
(kaş, göz, ağız, yanak allığı) kırmızı tenden ayıklar; boss_kare.mjs bunları 3B modelin yüzüne önden yansıtır.
Çıktı: gorsel/boss3d-yuz/<ifade>.png (saydam) + yuz.json (göz merkezleri, beş resim için ortak).
Kullanım: python -I araclar/boss_yuz_cikart.py
"""
import json
import os

import numpy as np
from PIL import Image, ImageFilter

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IFADELER = ['bekle', 'kovala', 'kirp', 'aci', 'ofke']
OLCEK = 2  # kenarlar yumuşak kalsın diye büyütülür


def bilesenler(maske):
    """4-komşu bağlı bileşenler: [(alan, cx, cy)]"""
    h, w = maske.shape
    gorulen = np.zeros_like(maske, dtype=bool)
    sonuc = []
    for y0 in range(h):
        for x0 in range(w):
            if not maske[y0, x0] or gorulen[y0, x0]:
                continue
            yigin = [(y0, x0)]
            gorulen[y0, x0] = True
            xs, ys = [], []
            while yigin:
                y, x = yigin.pop()
                xs.append(x)
                ys.append(y)
                for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                    if 0 <= yy < h and 0 <= xx < w and maske[yy, xx] and not gorulen[yy, xx]:
                        gorulen[yy, xx] = True
                        yigin.append((yy, xx))
            sonuc.append((len(xs), float(np.mean(xs)), float(np.mean(ys))))
    return sonuc


def main():
    resimler = {a: np.array(Image.open(os.path.join(KOK, 'www', 'gorsel', 'hayalet-boss-%s.webp' % a)).convert('RGBA')).astype(np.float32)
                for a in IFADELER}
    h, w = resimler['kovala'].shape[:2]

    # Göz merkezleri: kovala resminin iki sarı bileşeni (taç bölgesi dışında)
    r, g, b, al = [resimler['kovala'][..., i] for i in range(4)]
    sari = (r > 200) & (g > 165) & (b < 120) & (al > 200)
    sari[: int(h * 0.33)] = False
    gozler = sorted(bilesenler(sari), reverse=True)[:2]
    if len(gozler) != 2:
        raise SystemExit('kovala resminde iki göz bulunamadı')
    gozler.sort(key=lambda t: t[1])
    gozSol = (gozler[0][1], gozler[0][2])
    gozSag = (gozler[1][1], gozler[1][2])
    d = gozSag[0] - gozSol[0]
    ortaX = (gozSol[0] + gozSag[0]) / 2
    ortaY = (gozSol[1] + gozSag[1]) / 2

    # Yüz kutusu (gözlere göre): kaşlar ve ağız içeride, gövde konturu dışarıda
    x0 = int(max(0, ortaX - 1.25 * d))
    x1 = int(min(w, ortaX + 1.25 * d))
    y0 = int(max(0, ortaY - 0.80 * d))
    y1 = int(min(h, ortaY + 1.10 * d))

    yy, xx = np.mgrid[0:h, 0:w]
    elips = ((xx - ortaX) / (1.20 * d)) ** 2 + ((yy - (ortaY + 0.15 * d)) / (0.95 * d)) ** 2 <= 1.0

    cikti = os.path.join(KOK, 'gorsel', 'boss3d-yuz')
    os.makedirs(cikti, exist_ok=True)
    for a in IFADELER:
        im = resimler[a]
        r, g, b, al = [im[..., i] for i in range(4)]
        # ten: doygun kırmızı (gölge ve parlak ton dahil); ten olmayan her şey yüz öğesidir
        ten = (r > 120) & (r - g > 105) & (r - b > 100) & (np.abs(g - b) < 40)
        # gövde parlaması: göz hizasının üstündeki açık pembe leke yüz öğesi değildir (dildeki pembe ağızda, aşağıda kalır)
        parlak = (r > 200) & (g > 110) & (b > 110) & (yy < ortaY - 0.25 * d)
        oz = (al > 128) & elips & ~ten & ~parlak
        alfa = oz.astype(np.float32) * 255.0
        alfaIm = Image.fromarray(alfa.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
        alfa = np.minimum(np.array(alfaIm).astype(np.float32), al) * elips
        rgba = np.dstack([r, g, b, alfa]).clip(0, 255).astype(np.uint8)
        kes = Image.fromarray(rgba, 'RGBA').crop((x0, y0, x1, y1))
        kes = kes.resize((kes.width * OLCEK, kes.height * OLCEK), Image.LANCZOS)
        kes.save(os.path.join(cikti, '%s.png' % a), optimize=True)

    veri = {
        'kaynak': 'www/gorsel/hayalet-boss-<ifade>.webp',
        'genislik': (x1 - x0) * OLCEK,
        'yukseklik': (y1 - y0) * OLCEK,
        'gozSol': [round((gozSol[0] - x0) * OLCEK, 1), round((gozSol[1] - y0) * OLCEK, 1)],
        'gozSag': [round((gozSag[0] - x0) * OLCEK, 1), round((gozSag[1] - y0) * OLCEK, 1)],
    }
    with open(os.path.join(cikti, 'yuz.json'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(json.dumps(veri, indent=2, ensure_ascii=False) + '\n')
    print('yuz:', veri)


main()
