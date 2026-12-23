# ARY1: ChatGPT yarış paftalarını keser (görsel ÇİZMEZ; yalnız kırpar/küçültür) ve pist yolunun orta çizgisini görselden ölçer.
# Kullanım: PYTHONIOENCODING=utf-8 python araclar/yaris_kes.py [YR02 YR03 YR04 YR05 YR06]
import sys, os, json, math
from PIL import Image
import numpy as np
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HAM = os.path.join(KOK, "gorsel", "hamyaris"); CIK = os.path.join(KOK, "www", "gorsel", "yaris")
os.makedirs(CIK, exist_ok=True)
PAFTA = {"YR02": ["araba-kirmizi", "araba-mavi", "araba-yesil", "araba-sari", "turbo", "balcik"],
         "YR03": ["kupa", "madalya-gumus", "madalya-bronz", "bayrak", "hayalet-kova", "jeton"]}
PIST = {"YR04": "orman", "YR05": "kumsal", "YR06": "mezarlik"}

def pafta_kes(kod):
    im = Image.open(os.path.join(HAM, kod + ".png")).convert("RGBA"); W, H = im.size
    for i, ad in enumerate(PAFTA[kod]):
        c, r = i % 3, i // 3
        hucre = im.crop((c * W // 3, r * H // 2, (c + 1) * W // 3, (r + 1) * H // 2))
        a = np.array(hucre)[:, :, 3]; a[a < 40] = 0
        hucre.putalpha(Image.fromarray(a)); kut = hucre.getbbox(); hucre = hucre.crop(kut)
        hucre.thumbnail((256, 256), Image.LANCZOS)
        hucre.save(os.path.join(CIK, ad + ".webp"), quality=88)
    print(kod, "→", ", ".join(PAFTA[kod]))

def pist_kes(kod):
    ad = PIST[kod]; im = Image.open(os.path.join(HAM, kod + ".png")).convert("RGB"); W, H = im.size
    im.resize((1200, 800), Image.LANCZOS).save(os.path.join(CIK, "pist-" + ad + ".webp"), quality=84)
    a = np.array(im).astype(int); mx, mn = a.max(2), a.min(2)
    gri = (mx - mn < 22) & (mn > 95) & (mx < 185)
    kirmizi = (a[:, :, 0] > 150) & (a[:, :, 1] < 120) & (a[:, :, 2] < 120) & (a[:, :, 0] - a[:, :, 1] > 60)
    def bordur(s0, dx, dy, yon):  # yolun iki yanında kırmızı-beyaz bordür var mı (mezar taşı gibi gri süsleri eler)
        for d in range(1, 40):
            x, y = int(cx + dx * (s0 + yon * d)), int(cy + dy * (s0 + yon * d))
            if 0 <= x < W and 0 <= y < H and kirmizi[y, x]: return True
        return False
    cx, cy = W * 0.5, H * 0.56; noktalar = []; genis = []
    for k in range(360):
        t = k / 360 * 2 * math.pi; dx, dy = math.cos(t), math.sin(t); runs = []; bas = None; bosluk = 0
        for s in range(0, int(max(W, H))):
            x, y = int(cx + dx * s), int(cy + dy * s)
            if x < 0 or y < 0 or x >= W or y >= H: break
            if gri[y, x]:
                if bas is None: bas = s
                son = s; bosluk = 0
            elif bas is not None:
                bosluk += 1
                if bosluk > 14: runs.append((bas, son)); bas = None; bosluk = 0
        if bas is not None: runs.append((bas, son))
        runs = [r for r in runs if r[1] - r[0] > 30 and bordur(r[0], dx, dy, -1) and bordur(r[1], dx, dy, 1)]
        if not runs: continue
        b, e = max(runs, key=lambda r: r[1] - r[0]); m = (b + e) / 2
        noktalar.append([round((cx + dx * m) / W * 100, 2), round((cy + dy * m) / H * 100, 2)]); genis.append(e - b)
    # yumuşat
    n = len(noktalar); P = noktalar
    for _ in range(3):
        P = [[round((P[i - 1][j] + 2 * P[i][j] + P[(i + 1) % n][j]) / 4, 2) for j in (0, 1)] for i in range(n)]
    return ad, {"yol": P, "genislik": round(float(np.median(genis)) / H * 100, 2)}

def kasaba_yapi(kod):  # YR07 → ana menü kasabasındaki Yarış yapısı (kasaba_kes.py'deki gibi 288 px, alta oturtulmuş)
    im = Image.open(os.path.join(HAM, kod + ".png")).convert("RGBA")
    a = np.array(im); a[:, :, 3][a[:, :, 3] <= 24] = 0; im = Image.fromarray(a); kut = im.getbbox(); im = im.crop(kut)
    w, h = im.size; s = int(max(w, h) * 1.1); t = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    t.alpha_composite(im, ((s - w) // 2, s - h - int(max(w, h) * 0.02)))
    t.resize((288, 288), Image.LANCZOS).save(os.path.join(KOK, "www", "gorsel", "kasaba", "ks25.webp"), quality=88)
    print(kod, "→ kasaba/ks25")

TATIL = {"YR08": [("tatil-hayalet", 320), ("kart-orman", 480), ("kart-miami", 480), ("kart-lemans", 480)],  # son ikisi YR09 ile değişti
         "YR09": [("kart-kumsal", 480), ("kart-mezarlik", 480)]}
def tatil_kes(kod):  # YR08 → bavullu hayalet ve üç şehir kartpostalı ("Tatil arası" uçuşu); hücre sınırını aşan parça bağlı bileşenle alınır
    from scipy import ndimage
    im = Image.open(os.path.join(HAM, kod + ".png")).convert("RGBA"); a = np.array(im)
    et, n = ndimage.label(a[:, :, 3] > 200); boy = ndimage.sum(np.ones_like(et), et, range(1, n + 1))
    ilk = sorted(np.argsort(boy)[::-1][:len(TATIL[kod])] + 1, key=lambda e: (lambda m: (m[0] > im.size[1] * 0.6, m[1]))(ndimage.center_of_mass(et == e)))
    for e, (ad, en) in zip(ilk, TATIL[kod]):
        maske = ndimage.binary_dilation(ndimage.binary_fill_holes(et == e), iterations=1)
        b = a.copy(); b[:, :, 3] = np.where(maske, b[:, :, 3], 0); h = Image.fromarray(b); h = h.crop(h.getbbox())
        h.thumbnail((en, en), Image.LANCZOS); h.save(os.path.join(CIK, ad + ".webp"), quality=84); print(kod, "→", ad, h.size)

kodlar = sys.argv[1:] or ["YR02", "YR03", "YR04", "YR05", "YR06"]
pistler = {}
jf = os.path.join(CIK, "pistler.json")
if os.path.exists(jf): pistler = json.load(open(jf, encoding="utf-8"))
for k in kodlar:
    if k == "YR07": kasaba_yapi(k)
    elif k in TATIL: tatil_kes(k)
    elif k in PAFTA: pafta_kes(k)
    elif k in PIST:
        ad, v = pist_kes(k); pistler[ad] = v; print(k, "→ pist-" + ad, len(v["yol"]), "nokta, yol genişliği %", v["genislik"])
json.dump(pistler, open(jf, "w", encoding="utf-8"), separators=(",", ":"))
