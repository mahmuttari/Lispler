#!/usr/bin/env python3
"""ARC8: arac_kare.mjs'in ürettiği PNG karelerini tek bir kare tablosuna (www/gorsel/arac-kare.webp) toplar,
liste.js'e ve gorsel/arac-kare.js'e (ARAC_KARE: kare yerleşimi) yazar.

Kullanım (arac_kare.mjs çağırır): python3 araclar/arac_kare_yaz.py <girdi.json> <png-dizini>
Bu bir Blender modelinin render'ıdır: kodla ya da elle çizim YAPILMAZ; yalnız kırpılmış kareler yan yana dizilir ve WebP'ye çevrilir.
"""
import json, os, re, sys
from PIL import Image

KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
GORSEL = os.path.join(KOK, 'www', 'gorsel')
GENISLIK = 2048  # tablo genişliği (raf yerleşimi)


def main():
    girdi = json.load(open(sys.argv[1], encoding='utf-8'))
    dizin = sys.argv[2]
    kareler = []
    for kod, katman in girdi['kareler'].items():
        for kt in ('g', 't'):
            for i, k in enumerate(katman.get(kt) or []):
                kareler.append(((kod, kt), i, k, Image.open(os.path.join(dizin, k['png'])).convert('RGBA')))
    # Raf yerleşimi: yüksekliğe göre sıralı, 1 px boşluk (süzme taşmasın)
    sira = sorted(kareler, key=lambda t: -t[3].height)
    x = y = raf = 0
    yer = {}
    for kod, i, k, im in sira:
        if x + im.width + 1 > GENISLIK:
            x, y, raf = 0, y + raf + 1, 0
        yer[(kod, i)] = (x, y)
        x += im.width + 1
        raf = max(raf, im.height)
    yukseklik = y + raf
    tablo = Image.new('RGBA', (GENISLIK, yukseklik), (0, 0, 0, 0))
    for kod, i, k, im in kareler:
        tablo.paste(im, yer[(kod, i)])
    tablo.save(os.path.join(GORSEL, 'arac-kare.webp'), 'WEBP', quality=88, method=6)
    meta = {kod: {kt: [[*yer[((kod, kt), i)], k['w'], k['h'], k['ox'], k['oy']] for i, k in enumerate(katman[kt])]
                  for kt in ('g', 't') if katman.get(kt)} for kod, katman in girdi['kareler'].items()}
    satirlar = ['// Üretilen dosya: araclar/arac_kare.mjs + arac_kare_yaz.py. Elle düzenleme.',
                '// ARC8: WebGL\'siz cihazda araç kare tablosu (gorsel/arac-kare.webp). F: tam kare genişliği (Arac3D tuvali, 2·YARI model birimi),',
                '// k[tür].g[yön] gövde, k[tür].t[yön] ayrı dönen taret (yalnız taretli araçta; yoksa g tareti de içerir) = [x, y, w, h, ox, oy]:',
                '// tablodaki kırpılmış kare ve tam karedeki yeri (px); yön i = i·2π/16 açı (taret karesi gövde aynı yöndeyken işlendi).',
                'const ARAC_KARE = { F: %d, Fh: %d, k: {' % (girdi['F'], girdi['Fh'])]
    for kod, l in meta.items():
        satirlar.append('  %s: %s,' % (kod, json.dumps(l, separators=(',', ':'))))
    satirlar.append('} };')
    satirlar.append('if (typeof window !== "undefined") window.ARAC_KARE = ARAC_KARE;')
    open(os.path.join(GORSEL, 'arac-kare.js'), 'w', encoding='utf-8').write('\n'.join(satirlar) + '\n')
    # liste.js: anahtar → [genişlik, yükseklik]
    liste_yol = os.path.join(GORSEL, 'liste.js')
    metin = open(liste_yol, encoding='utf-8').read()
    m = re.search(r'const GORSEL_LISTESI = (\{.*?\});\n', metin, re.S)
    assert m, 'liste.js GORSEL_LISTESI yok'
    liste = json.loads(m.group(1))
    liste['arac-kare'] = [GENISLIK, yukseklik]
    yeni = json.dumps(liste, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', ' ')  # gorsel_kes.py ile aynı biçim
    metin = metin[:m.start(1)] + yeni + metin[m.end(1):]
    open(liste_yol, 'w', encoding='utf-8').write(metin)
    boy = os.path.getsize(os.path.join(GORSEL, 'arac-kare.webp'))
    print('arac-kare.webp %dx%d, %d kare, %.0f KB' % (GENISLIK, yukseklik, len(kareler), boy / 1024))


if __name__ == '__main__':
    main()
