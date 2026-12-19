# Hayalet Avcıları AZR1: avcı zırhı simge paftalarını (gorsel/hamazirh/AZ01..AZ12.png, ChatGPT/Codex, 1536x1024, 4 sütun x 3 satır)
# keser ve www/gorsel/azirh-<id>.webp (128 px, saydam) yazar. İstem: gorsel/CHATGPT-ISTEMI-AZIRH.md. Kullanıcı (12 Aralık 2026):
# "zırların görünüşünü gpt de modelini meshy ai da ürettir".
# Zemin: Codex saydam zemin verir ama bazı paftalarda zeminde düşük alfalı pus kalır (AZ06'da alfa 24-100). Her hücrede alfa > 200
# bölge 3 px genişletilip maske yapılır: pus silinir, kenar yumuşaklığı ve nadirlerin opak parıltıları kalır.
# Kullanım: python araclar/azirh_kes.py [--onizleme <png>]
import os, sys
from PIL import Image, ImageFilter

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HAM = os.path.join(KOK, "gorsel", "hamazirh")
CIKIS = os.path.join(KOK, "www", "gorsel")
AVCILAR = ["kinkin", "veryi", "kornet", "mark", "kent", "ponko", "gul", "rani", "beti", "fanatik", "silsen", "sercin"]  # AZ01..AZ12
BOY, PAY = 128, 0.06
SUTUN, SATIR = 4, 3


def hucre_kes(im, i):
    W, H = im.size
    s, r = i % SUTUN, i // SUTUN
    kutu = (round(s * W / SUTUN), round(r * H / SATIR), round((s + 1) * W / SUTUN), round((r + 1) * H / SATIR))
    h = im.crop(kutu)
    a = h.getchannel("A")
    maske = a.point(lambda v: 255 if v > 200 else 0).filter(ImageFilter.MaxFilter(7))
    a2 = Image.composite(a, Image.new("L", a.size, 0), maske)
    h.putalpha(a2)
    bb = a2.point(lambda v: 255 if v > 24 else 0).getbbox()
    if not bb:
        return None, "boş hücre"
    uyari = []
    if bb[0] <= 1 or bb[1] <= 1 or bb[2] >= h.width - 1 or bb[3] >= h.height - 1:
        uyari.append("hücre kenarına değiyor")
    h = h.crop(bb)
    k = (1 - 2 * PAY) * BOY / max(h.width, h.height)
    h = h.resize((max(1, round(h.width * k)), max(1, round(h.height * k))), Image.LANCZOS)
    tuval = Image.new("RGBA", (BOY, BOY), (0, 0, 0, 0))
    tuval.alpha_composite(h, ((BOY - h.width) // 2, (BOY - h.height) // 2))
    return tuval, ", ".join(uyari)


def main():
    onizleme = sys.argv[sys.argv.index("--onizleme") + 1] if "--onizleme" in sys.argv else None
    tablo = Image.new("RGBA", (10 * BOY, len(AVCILAR) * BOY), (40, 44, 60, 255)) if onizleme else None
    sayi = 0
    for n, avci in enumerate(AVCILAR, 1):
        p = os.path.join(HAM, f"AZ{n:02d}.png")
        if not os.path.exists(p):
            print(f"AZ{n:02d}: yok ({avci})")
            continue
        im = Image.open(p).convert("RGBA")
        for i in range(10):
            ikon, uyari = hucre_kes(im, i)
            kimlik = f"{avci}-{i + 1:02d}"
            if ikon is None:
                print(f"{kimlik}: {uyari}")
                continue
            ikon.save(os.path.join(CIKIS, f"azirh-{kimlik}.webp"), "WEBP", quality=90, method=6)
            sayi += 1
            if uyari:
                print(f"{kimlik}: {uyari}")
            if tablo is not None:
                tablo.alpha_composite(ikon, (i * BOY, (n - 1) * BOY))
        for i in (10, 11):
            ikon, _ = hucre_kes(im, i)
            if ikon is not None:
                print(f"AZ{n:02d}: {i + 1}. hücre boş olmalıydı")
    if tablo is not None:
        tablo.save(onizleme)
    print(f"{sayi} simge yazıldı")


if __name__ == "__main__":
    main()
