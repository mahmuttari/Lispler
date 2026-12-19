#!/usr/bin/env python3
"""TR10 uçan halı kilim dokusu: paftanın KENDİ görünüşlerinden KIRPMA (çizim yok; yalnız kırpma ve yeniden boyutlandırma).

  python3 araclar/hali_doku_kes.py [pafta=gorsel/hamblender/TR10.png] [cikis=araclar/blender/veri/hali-doku.jpg]

Atlas (512 x 480 JPEG):
  üst bölüm (y 0..366)   : 'ust' görünüşünden halının desen dikdörtgeni (altın çerçevenin içi; çerçeveyi modelde altın boru çizer); sol = ön (+X), üst = -Y (halının sağı)
  alt bölüm (y 376..472) : 'arka' görünüşünden yan duvar baklava bordürü (3 baklava = 1 tekrar; yatay döşenir)
Blender betiği (arac_hali.py) bu dosyayı malzemeye bağlar ve GLB'ye JPEG olarak gömer.
"""
import sys
from pathlib import Path

from PIL import Image

KOK = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
import pafta as P  # noqa: E402

DESEN = (100, 70, 382, 285)       # ust görünüşü (tile px): sol, üst, sağ, alt
BORDUR = (73, 155, 225, 186)     # arka görünüşü (tile px): üç baklava (kenar kısmi baklavaları dışarıda)


def main():
    pafta = Path(sys.argv[1]) if len(sys.argv) > 1 else KOK / 'gorsel/hamblender/TR10.png'
    cikis = Path(sys.argv[2]) if len(sys.argv) > 2 else KOK / 'araclar/blender/veri/hali-doku.jpg'
    g = {ad: im for ad, im, _ in P.gorunusler(str(pafta))}
    atlas = Image.new('RGB', (512, 480), (30, 30, 60))
    desen = g['ust'].convert('RGB').crop(DESEN).resize((512, 366), Image.LANCZOS)
    atlas.paste(desen, (0, 0))
    bor = g['arka'].convert('RGB').crop(BORDUR)
    bor = bor.resize((512, 96), Image.LANCZOS)
    atlas.paste(bor, (0, 376))
    cikis.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(cikis, quality=86, optimize=True)
    print(f'{cikis}: {cikis.stat().st_size} bayt')


if __name__ == '__main__':
    main()
