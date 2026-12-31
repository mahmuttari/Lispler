#!/usr/bin/env python3
# oyundar.net yayın paketi: oyundar/site/* + hayalet-avcilari/www/* (-> /hayalet-avcilari/) birleşip oyundar/.yayin/ olur.
# Sonra: C:\dev\cf\node_modules\.bin\wrangler deploy -c oyundar/wrangler.jsonc
#   python oyundar/araclar/yayin_hazirla.py
import os, shutil, sys
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
DEPO = os.path.dirname(K)
CIKIS = os.path.join(K, '.yayin')
OYUN = os.path.join(DEPO, 'hayalet-avcilari', 'www')
ATLA = {'ads.txt'}  # ads.txt yalnız kök alan adında geçerli: kökteki kopya oyundar/site/ads.txt (8 Ara 2026: web sürümünde AdSense H5 reklamları var)

if os.path.isdir(CIKIS):
    shutil.rmtree(CIKIS)
shutil.copytree(os.path.join(K, 'site'), CIKIS)
shutil.copytree(OYUN, os.path.join(CIKIS, 'hayalet-avcilari'), ignore=lambda d, ad: [a for a in ad if d == OYUN and a in ATLA])

sayi, buyuk, toplam = 0, [], 0
for kok, _, dosyalar in os.walk(CIKIS):
    for f in dosyalar:
        p = os.path.join(kok, f); b = os.path.getsize(p); sayi += 1; toplam += b
        if b > 25 * 1024 * 1024: buyuk.append((p, b))
print(f'{sayi} dosya, {toplam / 1048576:.1f} MB -> {CIKIS}')
if sayi > 20000 or buyuk:
    print('Cloudflare sınırı aşıldı (20 000 dosya / dosya başına 25 MiB):', buyuk); sys.exit(1)
