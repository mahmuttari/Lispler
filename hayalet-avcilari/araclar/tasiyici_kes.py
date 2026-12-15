#!/usr/bin/env python3
# SYR1: TS01 taşıyıcı paftasını (3 sütun × 2 satır, 512 px hücre; ChatGPT, gorsel/CHATGPT-ISTEMI-TASIYICI.md) keser:
# 1. satır tas-kameriye-{1,2,3}, 2. satır tas-tezgah-{1,2,3} → www/gorsel/<ad>.webp (uzun kenar 320 px) + liste.js kaydı.
# Pus (yarı saydam açık zemin) gorsel_kes.pusu_sil ile silinir, kırıntılar (%2'den küçük parçalar) silinir.
#   python araclar/tasiyici_kes.py [gorsel/hamtasiyici/TS01.png]
import os, re, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gorsel_kes import pusu_sil, kirinti_sil  # noqa: E402

K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
W = os.path.join(K, 'www', 'gorsel')
ham = sys.argv[1] if len(sys.argv) > 1 else os.path.join(K, 'gorsel', 'hamtasiyici', 'TS01.png')
im = Image.open(ham).convert('RGBA')
if im.size != (1536, 1024):
    im = im.resize((1536, 1024), Image.LANCZOS)
adlar = [['tas-kameriye-1', 'tas-kameriye-2', 'tas-kameriye-3'], ['tas-tezgah-1', 'tas-tezgah-2', 'tas-tezgah-3']]
boy = {}
for r in range(2):
    for c in range(3):
        h = im.crop((c * 512, r * 512, c * 512 + 512, r * 512 + 512))
        h = kirinti_sil(pusu_sil(h, guclu=True), 0.02)  # masa direklerden ayrı parça: en büyük parça değil, kırıntı silinir
        b = h.getbbox()
        if not b:
            raise SystemExit(f'boş hücre {adlar[r][c]}')
        h = h.crop(b)
        s = 320 / max(h.size)
        h = h.resize((max(1, round(h.width * s)), max(1, round(h.height * s))), Image.LANCZOS)
        h.save(os.path.join(W, adlar[r][c] + '.webp'), 'WEBP', quality=90, method=6)
        boy[adlar[r][c]] = h.size
        print(adlar[r][c], h.size)
# liste.js: anahtar → [w, h]; varsa güncellenir
L = os.path.join(W, 'liste.js')
t = open(L, encoding='utf-8', newline='').read()
for k, (w, hh) in boy.items():
    kayit = f'"{k}": [ {w}, {hh} ]'
    if f'"{k}":' in t:
        t = re.sub(r'"' + re.escape(k) + r'": \[ *\d+, *\d+ *\]', kayit, t)
    else:
        t = t.replace('const GORSEL_LISTESI = { ', 'const GORSEL_LISTESI = { ' + kayit + ', ', 1)
open(L, 'w', encoding='utf-8', newline='').write(t)
print('liste.js güncellendi')
