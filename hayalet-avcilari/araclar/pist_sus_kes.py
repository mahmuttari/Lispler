# PST1: ChatGPT'nin pist süsü paftasını (PS02, 3x2) keser: ışıma payı atılır, en büyük parça kalır, küçültülür (görsel ÇİZMEZ).
import os, numpy as np
from PIL import Image
from scipy import ndimage as nd
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); CIK = os.path.join(KOK, "www", "gorsel", "yaris")
AD = [("sus-degirmen", 260), ("sus-pervane", 260), ("sus-ordek", 128), ("sus-geyik", 160), ("sus-balon", 260), ("sus-seyirci", 240)]
im = Image.open(os.path.join(KOK, "gorsel", "hamyaris", "PS02.png")).convert("RGBA"); a = np.array(im); al = a[:, :, 3].astype(float)
et, n = nd.label(al > 200); boy = nd.sum(et > 0, et, range(1, n + 1)); H, W = al.shape
for i, (ad, en) in enumerate(AD):
    c, r = i % 3, i // 3; h = et[r * H // 2:(r + 1) * H // 2, c * W // 3:(c + 1) * W // 3]; say = np.bincount(h.ravel(), minlength=n + 1); say[0] = 0
    m = nd.binary_dilation(et == say.argmax(), iterations=1); b = a.copy(); b[:, :, 3] = np.where(m, np.clip((al - 150) / 90 * 255, 0, 255), 0).astype(np.uint8)
    p = Image.fromarray(b); p = p.crop(p.getbbox()); p.thumbnail((en, en), Image.LANCZOS); p.save(os.path.join(CIK, ad + ".webp"), quality=86, method=6); print(ad, p.size)
