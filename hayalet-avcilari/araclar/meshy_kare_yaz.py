#!/usr/bin/env python3
"""MSH5: meshy_kare.mjs'in ürettiği PNG karelerini www/gorsel/meshy-<model>.webp yapar, liste.js'e ve gorsel/meshy-kare.js'e yazar.

Kullanım (meshy_kare.mjs çağırır): python3 araclar/meshy_kare_yaz.py <girdi.json> <png-dizini>
girdi.json: { "kareler": { "<model anahtarı>": {png, ayakX, altPx, izH, ox, oy, w, h, boyut, namluX, namluY} }, "esleme": { "<karakter>|<kostüm>": "<model anahtarı>" } }
Bu bir Meshy modelinin render'ıdır: kodla ya da elle çizim YAPILMAZ; yalnız ölçeklenir ve WebP'ye çevrilir.
"""
import json, os, re, sys
from PIL import Image

KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
GORSEL = os.path.join(KOK, 'www', 'gorsel')
HEDEF_YUKSEKLIK = 256  # webp'in piksel yüksekliği (oyunda en çok ~100 CSS px basılır; 2x ekran için yeterli)


def main():
    girdi = json.load(open(sys.argv[1], encoding='utf-8'))
    png_dizin = sys.argv[2]
    liste_yol = os.path.join(GORSEL, 'liste.js')
    metin = open(liste_yol, encoding='utf-8').read()
    m = re.search(r'const GORSEL_LISTESI = (\{.*?\});\n', metin, re.S)
    assert m, 'liste.js GORSEL_LISTESI yok'
    liste = json.loads(m.group(1))
    for k in [k for k in liste if k.startswith('meshy-')]:  # meshy-atlas-* dahil
        del liste[k]
        try: os.remove(os.path.join(GORSEL, k + '.webp'))
        except FileNotFoundError: pass
    meta = {}
    for model, k in sorted(girdi['kareler'].items()):
        ad = 'meshy-' + model
        im = Image.open(os.path.join(png_dizin, model + '.png')).convert('RGBA')
        oran = HEDEF_YUKSEKLIK / im.height
        yeni = im.resize((max(1, round(im.width * oran)), HEDEF_YUKSEKLIK), Image.LANCZOS)
        yeni.save(os.path.join(GORSEL, ad + '.webp'), 'WEBP', quality=88, method=6)
        liste[ad] = [yeni.width, yeni.height]
        meta[model] = [ad] + [round(k[a], 2) for a in ('ayakX', 'altPx', 'izH', 'ox', 'oy', 'w', 'h', 'namluX', 'namluY')]
    # MSH6: kare tabloları (atlas): ölçeklenmez, yalnız WebP'ye çevrilir
    atlas_meta = {}
    for model, a in sorted(girdi.get('atlaslar', {}).items()):
        ad = 'meshy-atlas-' + model
        im = Image.open(os.path.join(png_dizin, 'atlas-' + model + '.png')).convert('RGBA')
        im.save(os.path.join(GORSEL, ad + '.webp'), 'WEBP', quality=82, method=6)
        liste[ad] = [im.width, im.height]
        atlas_meta[model] = [ad, a['kareler']]
    yeni_liste = json.dumps(liste, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', ' ')
    metin = metin[:m.start(1)] + yeni_liste + metin[m.end(1):]
    open(liste_yol, 'w', encoding='utf-8').write(metin)
    satirlar = ['// Üretilen dosya: araclar/meshy_kare.mjs (araclar/meshy_kare_yaz.py). Elle düzenleme.',
                '// MSH5: avcıların durağan Meshy kareleri (3D çizilemezse drawCharacter bunu çizer). "<karakter>|<kostüm>" →',
                '// [resim anahtarı, ayakX, altPx, izH, ox, oy, w, h, namluX, namluY] (piksel; bekleme duruşu, bakış 0,5, kırpılmış saydam kare; namlu: atış duruşunun',
                '// namlu ucu, sağa bakış, ayak noktasına göre).',
                'const MESHY_KARE = {']
    ks = sorted(girdi['esleme'].items())
    for i, (anahtar, model) in enumerate(ks):
        satirlar.append('  %s: %s%s' % (json.dumps(anahtar), json.dumps(meta[model]), ',' if i < len(ks) - 1 else ''))
    satirlar.append('};')
    satirlar += ['// MSH6: kare tabloları (WebGL yokken avcı yürür, döner, ateş eder). "<karakter>|<kostüm>" → [resim anahtarı, satırlar]; satır = bakış',
                 '// yönü (dir 0 aşağı, 2, 4 sağ, 6, 8 yukarı; sola bakış aynalanır), sütun = bekleme, yürüme 0/2/4/6, atış; kare = [x, y, w, h, ayakX,',
                 '// yerY, izH, namluX, namluY] (atlas pikseli; ayak ve namlu kırpılmış karenin içinde).',
                 'const MESHY_ATLAS = {']
    if atlas_meta:
        for i, (anahtar, model) in enumerate(ks):
            satirlar.append('  %s: %s%s' % (json.dumps(anahtar), json.dumps(atlas_meta[model], separators=(',', ':')), ',' if i < len(ks) - 1 else ''))
    satirlar.append('};')
    open(os.path.join(GORSEL, 'meshy-kare.js'), 'w', encoding='utf-8').write('\n'.join(satirlar) + '\n')
    print('%d kare, %d eşleme' % (len(meta), len(ks)))


main()
