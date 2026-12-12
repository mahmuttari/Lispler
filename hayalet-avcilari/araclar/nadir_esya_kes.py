# Hayalet Avcıları AZR4: nadir silah ve takı simge paftasını (gorsel/hamnadir/NE01.png, ChatGPT/Codex, 1536x1536, 3 x 3) keser ve
# www/gorsel/nadir-<id>.webp (128 px, saydam) yazar. İstem: gorsel/CHATGPT-ISTEMI-NADIR-ESYA.md. Kullanıcı (12 Aralık 2026): "nadir
# eşyalar olsun bunlar 5 bölümde bir çıksın". Kesim azirh_kes.py ile aynı (alfa > 200 maskesi 3 px genişletilir); ek olarak hücredeki
# küçük kopuk lekeler (en büyük parçanın %1'inden küçük) atılır: paftada hücreler arasında tek tük renk noktaları kalabiliyor.
# Kullanım: python -I araclar/nadir_esya_kes.py [--onizleme <png>]
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HAM = os.path.join(KOK, "gorsel", "hamnadir", "NE01.png")
CIKIS = os.path.join(KOK, "www", "gorsel")
KIMLIK = ["buzkristal", "firtina", "kuyruklu", "sans", "miknatis", "ruzgar", "dikis", "nisan", "yildiztozu"]
BOY, PAY, SUTUN, SATIR = 128, 0.06, 3, 3


def hucre_kes(im, i):
    W, H = im.size
    s, r = i % SUTUN, i // SUTUN
    h = im.crop((round(s * W / SUTUN), round(r * H / SATIR), round((s + 1) * W / SUTUN), round((r + 1) * H / SATIR)))
    a = h.getchannel("A")
    maske = a.point(lambda v: 255 if v > 200 else 0).filter(ImageFilter.MaxFilter(7))
    etiket, n = ndimage.label(np.array(maske) > 0)
    if n > 1:
        alan = ndimage.sum(np.ones_like(etiket), etiket, range(1, n + 1))
        tut = np.isin(etiket, [k + 1 for k, v in enumerate(alan) if v >= 0.01 * alan.max()])
        maske = Image.fromarray(np.where(tut, 255, 0).astype("uint8"))
    h.putalpha(Image.composite(a, Image.new("L", a.size, 0), maske))
    bb = h.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    if not bb:
        return None, "boş hücre"
    uyari = "hücre kenarına değiyor" if bb[0] <= 1 or bb[1] <= 1 or bb[2] >= h.width - 1 or bb[3] >= h.height - 1 else ""
    h = h.crop(bb)
    k = (1 - 2 * PAY) * BOY / max(h.width, h.height)
    h = h.resize((max(1, round(h.width * k)), max(1, round(h.height * k))), Image.LANCZOS)
    tuval = Image.new("RGBA", (BOY, BOY), (0, 0, 0, 0))
    tuval.alpha_composite(h, ((BOY - h.width) // 2, (BOY - h.height) // 2))
    return tuval, uyari


def main():
    onizleme = sys.argv[sys.argv.index("--onizleme") + 1] if "--onizleme" in sys.argv else None
    im = Image.open(HAM).convert("RGBA")
    tablo = Image.new("RGBA", (SUTUN * BOY, SATIR * BOY), (40, 44, 60, 255)) if onizleme else None
    for i, kimlik in enumerate(KIMLIK):
        ikon, uyari = hucre_kes(im, i)
        if ikon is None:
            print(f"{kimlik}: {uyari}")
            continue
        ikon.save(os.path.join(CIKIS, f"nadir-{kimlik}.webp"), "WEBP", quality=90, method=6)
        if uyari:
            print(f"{kimlik}: {uyari}")
        if tablo is not None:
            tablo.alpha_composite(ikon, ((i % SUTUN) * BOY, (i // SUTUN) * BOY))
    if tablo is not None:
        tablo.save(onizleme)
    print(f"{len(KIMLIK)} simge yazıldı")


if __name__ == "__main__":
    main()
