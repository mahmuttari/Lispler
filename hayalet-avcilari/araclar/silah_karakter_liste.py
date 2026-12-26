#!/usr/bin/env python3
# SLH2: 12 karakter silahı simgelerini (Blender render'ından 128 px webp: www/gorsel/silah-k-<ad>.webp) liste.js'e ekler (yalnız ekler).
# Simge üretimi: blender -b -P araclar/blender/silah_karakter.py -- hepsi render  →  bu betik PNG'yi kırpıp 128 px webp yapar ve listeyi günceller.
import json, os, re
from PIL import Image
KOK = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
AD = 'kinkin veryi kornet mark kent ponko gul rani beti fanatik silsen sercin'.split()
LISTE = os.path.join(KOK, 'www', 'gorsel', 'liste.js')
metin = open(LISTE, encoding='utf-8').read()
m = re.search(r'^const GORSEL_LISTESI = (\{.*\});$', metin, re.M)
liste = json.loads(m.group(1))
for a in AD:
    png = os.path.join(KOK, 'gorsel', 'hamsilah2', f'silah-k-{a}.png')
    hedef = os.path.join(KOK, 'www', 'gorsel', f'silah-k-{a}.webp')
    if os.path.exists(png):
        im = Image.open(png).convert('RGBA')
        im = im.crop(im.getbbox())
        s = 128 / max(im.size)
        im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS).save(hedef, quality=88)
    liste[f'silah-k-{a}'] = list(Image.open(hedef).size)
yeni = 'const GORSEL_LISTESI = ' + json.dumps(liste, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', ' ') + ';'
open(LISTE, 'w', encoding='utf-8').write(metin.replace(m.group(0), yeni))
print('silah-k girdisi:', len(AD))
