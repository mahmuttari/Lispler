# PST1: ChatGPT'nin pist süsü paftalarını (PS02 orman, PS04 kumsal, PS06 mezarlık; 3x2) keser: ışıma payı atılır, en büyük parça kalır, küçültülür (görsel ÇİZMEZ).
# Kullanım: python araclar/pist_sus_kes.py PS04
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); CIK = os.path.join(KOK, "www", "gorsel", "yaris")
PAFTA = {
    "PS02": [("sus-degirmen", 260), ("sus-pervane", 260), ("sus-ordek", 128), ("sus-geyik", 160), ("sus-balon", 260), ("sus-seyirci", 240)],
    "PS04": [("sus-yat", 240), ("sus-yunus", 180), ("sus-marti", 180), ("sus-seyirci-plaj", 240), ("sus-yelkenli", 200), ("sus-yengec", 140)],
    "PS06": [("sus-yarasa", 180), ("sus-kedi", 160), ("sus-kabak", 150), ("sus-seyirci-gece", 240), ("sus-kayik", 200), ("sus-balon-kabak", 260)],
}
KOD = sys.argv[1] if len(sys.argv) > 1 else "PS02"; AD = PAFTA[KOD]
im = Image.open(os.path.join(KOK, "gorsel", "hamyaris", KOD + ".png")).convert("RGBA"); a = np.array(im); al = a[:, :, 3].astype(float)
et, n = nd.label(al > 200); boy = nd.sum(et > 0, et, range(1, n + 1)); H, W = al.shape
for i, (ad, en) in enumerate(AD):
    c, r = i % 3, i // 3; h = et[r * H // 2:(r + 1) * H // 2, c * W // 3:(c + 1) * W // 3]; say = np.bincount(h.ravel(), minlength=n + 1); say[0] = 0
    m = nd.binary_dilation(et == say.argmax(), iterations=1); b = a.copy(); b[:, :, 3] = np.where(m, np.clip((al - 150) / 90 * 255, 0, 255), 0).astype(np.uint8)
    p = Image.fromarray(b); p = p.crop(p.getbbox()); p.thumbnail((en, en), Image.LANCZOS); p.save(os.path.join(CIK, ad + ".webp"), quality=86, method=6); print(ad, p.size)
