"""UTK1: ülkeye özgü 3B takların oyun verisini üretir (www/tak-ulke-veri.js).

Girdi: tak_kare.mjs'nin her ülke için yazdığı araclar/tak-<KOD>-kare.json (taban elipsleri, merkez)
ve www/gorsel/tak-<KOD>-arka.webp / -on.webp (örtü kutuları bu resimlerden hesaplanır).
Örtü kutusu: resmin her 40 px'lik yatay bandında alfası ESIK'ten büyük piksellerin kapsadığı dikdörtgen
[x, y, w, h]; ortak taş takın yolculuk.js'deki TAK_RESIM kutuları da bu yöntemle (eşik 32) çıkar.

Kullanım: python -I araclar/tak_ulke_veri.py [--dogrula]
  --dogrula: ortak tak (tak-arka/tak-on) için kutuları hesaplayıp yazdırır (TAK_RESIM ile karşılaştırma).
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

KOK = Path(__file__).resolve().parent.parent
ESIK = 32
BANT = 40
CIKIS = KOK / "www" / "tak-ulke-veri.js"


def kutular(yol):
    a = np.asarray(Image.open(yol).convert("RGBA"))[:, :, 3]
    h = a.shape[0]
    sonuc = []
    for b0 in range(0, h, BANT):
        bant = a[b0:min(b0 + BANT, h)] > ESIK
        sat = np.where(bant.any(1))[0]
        if not len(sat):
            continue
        sut = np.where(bant.any(0))[0]
        sonuc.append([int(sut.min()), b0 + int(sat.min()), int(sut.max() - sut.min() + 1), int(sat.max() - sat.min() + 1)])
    return sonuc


def yuvarla(v):
    return [round(float(x), 1) for x in v]


def ulke(kod):
    kare = json.loads((KOK / "araclar" / f"tak-{kod}-kare.json").read_text(encoding="utf-8"))
    arka = KOK / "www" / "gorsel" / f"tak-{kod}-arka.webp"
    on = KOK / "www" / "gorsel" / f"tak-{kod}-on.webp"
    with Image.open(arka) as im:
        w, h = im.size
    if (w, h) != (kare["genislik"], kare["yukseklik"]):
        raise SystemExit(f"{kod}: resim {w}x{h}, kare.json {kare['genislik']}x{kare['yukseklik']}")
    return {
        "w": w, "h": h,
        "merkez": yuvarla(kare["merkez"]),
        "arkaTaban": yuvarla(kare["arka"]["taban"]), "arkaR": yuvarla([kare["arka"]["r"], kare["arka"]["ry"]]),
        "onTaban": yuvarla(kare["on"]["taban"]), "onR": yuvarla([kare["on"]["r"], kare["on"]["ry"]]),
        "arkaKutular": kutular(arka),
        "onKutular": kutular(on),
    }


def main():
    if "--dogrula" in sys.argv:
        print("arka", kutular(KOK / "www" / "gorsel" / "tak-arka.webp"))
        print("on", kutular(KOK / "www" / "gorsel" / "tak-on.webp"))
        return
    kodlar = sorted(p.name[4:6] for p in (KOK / "araclar").glob("tak-??-kare.json"))
    veri = {k: ulke(k) for k in kodlar}
    satirlar = [
        "// UTK1 (11 Ara 2026; kullanıcı: \"Her ülkenin giriş tagı aynı çıkıyor. Giriş taglarını düzelt.\", seçim \"Ülkeye özgü 3B tak\").",
        "// Ülkeye özgü 3B takların ölçüleri. ÜRETİLMİŞ DOSYA: elle düzenleme; araclar/tak_ulke_veri.py yazar.",
        "// Resimler www/gorsel/tak-<KOD>-arka.webp / -on.webp; alanlar yolculuk.js'deki TAK_RESIM ile aynı anlamda.",
        "const TAK_ULKE = {",
    ]
    for k in kodlar:
        satirlar.append(f"  {k}: {json.dumps(veri[k], separators=(', ', ': '))},")
    satirlar.append("};")
    CIKIS.write_text("\n".join(satirlar) + "\n", encoding="utf-8", newline="\n")
    print(f"{CIKIS.relative_to(KOK)}: {len(kodlar)} ülke ({' '.join(kodlar)})")


if __name__ == "__main__":
    main()
