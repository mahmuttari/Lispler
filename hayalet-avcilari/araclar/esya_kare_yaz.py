#!/usr/bin/env python3
"""esya_kare.mjs'in ürettiği PNG kareyi www/gorsel/<anahtar>.webp yapar ve liste.js'e boyutunu yazar.

Kullanım (esya_kare.mjs çağırır): python3 araclar/esya_kare_yaz.py <png> <anahtar> <yukseklik> <azami_genislik>
Bu bir Meshy modelinin render'ıdır: kodla ya da elle çizim YAPILMAZ; yalnız kırpılır, ölçeklenir ve WebP'ye çevrilir.
"""
import json, os, re, sys
from PIL import Image

KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
GORSEL = os.path.join(KOK, 'www', 'gorsel')


def main():
    png_yol = sys.argv[1]
    anahtar = sys.argv[2]
    hedef_yukseklik = int(sys.argv[3])
    azami_genislik = int(sys.argv[4])

    im = Image.open(png_yol).convert('RGBA')
    # Alfa > 8 olan piksellerin sınır kutusu
    alfa = im.getchannel('A')
    maske = alfa.point(lambda a: 255 if a > 8 else 0)
    kutu = maske.getbbox()
    if kutu is None:
        kutu = (0, 0, im.width, im.height)
    im = im.crop(kutu)
    # Her yandan 2 px saydam pay
    yeni = Image.new('RGBA', (im.width + 4, im.height + 4), (0, 0, 0, 0))
    yeni.paste(im, (2, 2))
    im = yeni

    # Ölçek: hedef yükseklik; genişlik azami_genislik'i aşarsa genişlik sınırına göre küçült
    oran = hedef_yukseklik / im.height
    if im.width * oran > azami_genislik:
        oran = azami_genislik / im.width
    yeni_w = max(1, round(im.width * oran))
    yeni_h = max(1, round(im.height * oran))
    im = im.resize((yeni_w, yeni_h), Image.LANCZOS)

    im.save(os.path.join(GORSEL, anahtar + '.webp'), 'WEBP', quality=88, method=6)

    # liste.js güncelle
    liste_yol = os.path.join(GORSEL, 'liste.js')
    metin = open(liste_yol, encoding='utf-8').read()
    m = re.search(r'const GORSEL_LISTESI = (\{.*?\});\n', metin, re.S)
    assert m, 'liste.js GORSEL_LISTESI yok'
    liste = json.loads(m.group(1))
    liste[anahtar] = [im.width, im.height]
    yeni_liste = json.dumps(liste, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', ' ')
    metin = metin[:m.start(1)] + yeni_liste + metin[m.end(1):]
    open(liste_yol, 'w', encoding='utf-8', newline='').write(metin)

    print('%s.webp %dx%d' % (anahtar, im.width, im.height))


main()
