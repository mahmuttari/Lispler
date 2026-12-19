#!/usr/bin/env python3
# DH2 (15 Aralık 2026): Dünya Turu uçuş haritasını (www/gorsel/tur-dunya.webp, 1536x768) 4096x2048'e çıkarma.
# Kullanıcı: "Harita daha yüksek çözünürlüklü olsun". Görseli ChatGPT çizer (Codex, araclar/codex_gorsel.py, CODEX_EK_KOPYA=1):
# harita 4 x 2 paftaya bölünür (her biri 1024 + her yanda 64 px bindirme), her pafta ChatGPT'ye "aynısını ince ayrıntıyla
# yeniden çiz" diye verilir. Bu araç yalnız keser, hizalar, bindirmeleri yumuşak geçişle birleştirir, ölçer ve webp yazar.
#   python araclar/dunya_harita_buyut.py hazirla     -> gorsel/hamdunya2/DY01..DY08-girdi.png + gorsel/CHATGPT-ISTEMI-DUNYA2.md
#   (ChatGPT) CODEX_ISTEM=CHATGPT-ISTEMI-DUNYA2.md CODEX_CIKIS=.../gorsel/hamdunya2 CODEX_BOYUT=1024x1024 CODEX_EK_KOPYA=1
#             python araclar/codex_gorsel.py DY01 ... DY08
#   python araclar/dunya_harita_buyut.py birlestir [--yaz]  -> denetim; --yaz ile www/gorsel/tur-dunya.webp ve liste.js
# Denetim: her pafta girdisine göre hizalanır (kenar görüntüsü ilintisi, ±24 px); sonuç 1536x768'e küçültülüp
# Natural Earth kara maskesiyle (gorsel/hamdunya/DH1-maske.png) karşılaştırılır: IoU >= 0.93 ve 51 başkent karada olmalı.
import os, sys, re, json
import numpy as np
from PIL import Image, ImageFilter

K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
G = os.path.join(K, 'gorsel'); HAM = os.path.join(G, 'hamdunya2'); WG = os.path.join(K, 'www', 'gorsel')
os.makedirs(HAM, exist_ok=True)
TW, TH, HUC, PAY = 4096, 2048, 1024, 64
KOLON, SATIR = TW // HUC, TH // HUC
BOLGE = HUC + 2 * PAY  # 1152

def taban():
    # Bugünkü harita, hedef boyuta büyütülmüş ve yanlardan sarılarak (dünya yatayda döner), üst/alttan kenar uzatılarak doldurulmuş
    u = np.array(Image.open(os.path.join(WG, 'tur-dunya.webp')).convert('RGB').resize((TW, TH), Image.LANCZOS))
    u = np.concatenate([u[:, -PAY:], u, u[:, :PAY]], axis=1)
    return np.concatenate([np.repeat(u[:1], PAY, 0), u, np.repeat(u[-1:], PAY, 0)], axis=0)

def paftalar():
    for r in range(SATIR):
        for c in range(KOLON):
            yield 'DY%02d' % (r * KOLON + c + 1), r, c

ISTEM = ("HIGH-RESOLUTION REDRAW of the attached map tile. The attached image is one tile of a cartoon world map for a children's game. "
         "Output a 1024x1024 image that is the SAME tile with the SAME framing: every coastline, island, lake, river, mountain range, "
         "forest, desert and ice patch must stay exactly where it is in the attached image, with the same shapes, the same colours and "
         "the same soft painted cartoon style. Only add crisp fine detail: sharper coastlines, small painted texture on land "
         "(tiny trees, hills, dunes), gentle wave texture in the sea. Do NOT move, add, remove, rotate, zoom, crop or recentre anything. "
         "No text, no labels, no country borders, no grid or graticule lines, no frame, no compass, no vignette, no shadow at the edges. "
         "Fully opaque. The edges of the tile must continue naturally (they join with neighbouring tiles).")

def hazirla():
    P = taban()
    md = ['# DH2: Dünya Turu haritası yüksek çözünürlük paftaları (araclar/dunya_harita_buyut.py hazirla ile üretildi)', '']
    for kod, r, c in paftalar():
        y0, x0 = r * HUC, c * HUC
        Image.fromarray(P[y0:y0 + BOLGE, x0:x0 + BOLGE]).resize((1024, 1024), Image.LANCZOS).save(os.path.join(HAM, kod + '-girdi.png'))
        md += ['### ' + kod, '', 'Ekler: `gorsel/hamdunya2/%s-girdi.png`' % kod, '', '```', ISTEM, '```', '']
    open(os.path.join(G, 'CHATGPT-ISTEMI-DUNYA2.md'), 'w', encoding='utf-8', newline='\n').write('\n'.join(md))
    print('hazır: %d pafta, gorsel/CHATGPT-ISTEMI-DUNYA2.md' % (KOLON * SATIR))

def kenarlar(a):
    g = np.asarray(Image.fromarray(a).convert('L').filter(ImageFilter.GaussianBlur(2)), np.float32)
    gx = np.zeros_like(g); gy = np.zeros_like(g); gx[:, 1:-1] = g[:, 2:] - g[:, :-2]; gy[1:-1] = g[2:] - g[:-2]
    m = np.hypot(gx, gy); return (m - m.mean()) / (m.std() + 1e-6)

def hizala(cikti, girdi, ara=24):
    # Çıktının girdiye göre kayması (dx, dy; piksel, 1152'lik bölgede): yarım çözünürlükte kaba, sonra ±2 ince arama
    def en_iyi(a, b, aday):
        sk = []
        for dx, dy in aday:
            aa = np.roll(np.roll(a, dy, 0), dx, 1)
            sk.append(((aa[40:-40, 40:-40] * b[40:-40, 40:-40]).mean(), dx, dy))
        return max(sk)
    a2, b2 = kenarlar(cikti[::2, ::2]), kenarlar(girdi[::2, ::2])
    s, dx, dy = en_iyi(a2, b2, [(x, y) for x in range(-ara // 2, ara // 2 + 1) for y in range(-ara // 2, ara // 2 + 1)])
    a1, b1 = kenarlar(cikti), kenarlar(girdi)
    return en_iyi(a1, b1, [(2 * dx + x, 2 * dy + y) for x in range(-2, 3) for y in range(-2, 3)])

def kara_ayir(rgb, maske):
    # dunya_harita_kes.py ile aynı yol: kıyıdan uzak deniz ve kara örneklerinden doğrusal ayırıcı
    m_img = Image.fromarray((maske * 255).astype(np.uint8))
    kara_ic = np.array(m_img.filter(ImageFilter.MinFilter(21))) > 127
    deniz_ic = np.array(m_img.filter(ImageFilter.MaxFilter(21))) < 128
    d, k = rgb[deniz_ic], rgb[kara_ic]
    md, mk = d.mean(0), k.mean(0)
    S = np.cov(d.T) + np.cov(k.T) + np.eye(3) * 1e-3
    wv = np.linalg.solve(S, mk - md); esik = ((md + mk) / 2) @ wv
    kara = (rgb @ wv) > esik
    return np.array(Image.fromarray((kara * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))) > 127

def konumlar():
    t = open(os.path.join(K, 'www', 'tur-ucus.js'), encoding='utf-8').read()
    return {k: (float(a), float(b)) for k, a, b in re.findall(r'([A-Z]{2}): \[(-?[\d.]+), (-?[\d.]+)\]', t)}

def birlestir(yaz):
    P = taban()
    top = np.zeros((TH, TW, 3), np.float64); agirlik = np.zeros((TH, TW), np.float64)
    rampa = np.minimum(1, np.minimum((np.arange(BOLGE) + 0.5) / (2 * PAY), (BOLGE - np.arange(BOLGE) - 0.5) / (2 * PAY)))
    w2 = np.outer(rampa, rampa)
    rapor = {}
    for kod, r, c in paftalar():
        y0, x0 = r * HUC, c * HUC
        f = os.path.join(HAM, kod + '.png')
        girdi = P[y0:y0 + BOLGE, x0:x0 + BOLGE]
        if not os.path.exists(f):
            rapor[kod] = 'YOK (büyütülmüş eski harita kullanıldı)'; cikti = girdi.copy()
        else:
            cikti = np.array(Image.open(f).convert('RGB').resize((BOLGE, BOLGE), Image.LANCZOS))
            s, dx, dy = hizala(cikti, girdi)
            cikti = np.roll(np.roll(cikti, dy, 0), dx, 1)
            renk = float(np.abs(cikti.astype(np.float32) - girdi.astype(np.float32))[PAY:-PAY, PAY:-PAY].mean())
            rapor[kod] = {'ilinti': round(float(s), 3), 'dx': dx, 'dy': dy, 'renk_farki': round(renk, 1)}
        # Sarılmış koordinatlara yumuşak ağırlıkla eklenir (bölge, paftanın her yanından PAY taşar)
        sat = np.arange(y0 - PAY, y0 - PAY + BOLGE); kol = np.arange(x0 - PAY, x0 - PAY + BOLGE) % TW
        gec = (sat >= 0) & (sat < TH)
        ss = sat[gec]
        top[np.ix_(ss, kol)] += cikti[gec].astype(np.float64) * w2[gec][:, :, None]
        agirlik[np.ix_(ss, kol)] += w2[gec]
    son = (top / np.maximum(agirlik, 1e-9)[:, :, None]).clip(0, 255).astype(np.uint8)
    for k, v in rapor.items(): print(k, v)
    # Natural Earth uyumu (1536x768'de)
    maske = np.array(Image.open(os.path.join(G, 'hamdunya', 'DH1-maske.png')).convert('L')) > 127
    kucuk = np.asarray(Image.fromarray(son).resize((1536, 768), Image.LANCZOS), np.float32)
    kara = kara_ayir(kucuk, maske)
    iou = (kara & maske).sum() / max(1, (kara | maske).sum())
    eski = kara_ayir(np.asarray(Image.open(os.path.join(WG, 'tur-dunya.webp')).convert('RGB'), np.float32), maske)
    iou_eski = (eski & maske).sum() / max(1, (eski | maske).sum())
    sorun = []
    for kod, (lat, lon) in konumlar().items():
        x = int(round((lon + 180) / 360 * 1536)); y = int(round((90 - lat) / 180 * 768))
        if not kara[max(0, y - 3):y + 4, max(0, x - 3):x + 4].any(): sorun.append(kod)
    print('IoU yeni %.3f (eski harita %.3f); başkent: %s' % (iou, iou_eski, 'hepsi karada' if not sorun else 'DENİZDE ' + ','.join(sorun)))
    Image.fromarray(son).save(os.path.join(HAM, 'DH2-birlesik.png'))
    # Denetim: kıyı çizgisi (kırmızı) üstüne bindirilmiş küçük kopya
    den = Image.fromarray(kucuk.astype(np.uint8)); kp = den.load()
    ke = np.array(Image.fromarray((maske * 255).astype(np.uint8)).filter(ImageFilter.FIND_EDGES)) > 0
    for y, x in zip(*np.nonzero(ke)): kp[int(x), int(y)] = (255, 40, 40)
    den.save(os.path.join(HAM, 'DH2-denetim.png'))
    json.dump({'iou': round(float(iou), 4), 'iou_eski': round(float(iou_eski), 4), 'baskent_denizde': sorun, 'paftalar': rapor},
              open(os.path.join(HAM, 'DH2-rapor.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    if not yaz: return
    if iou < 0.93 or sorun: sys.exit('yazılmadı: uyum yetersiz')
    Image.fromarray(son).save(os.path.join(WG, 'tur-dunya.webp'), quality=82, method=6)
    p = os.path.join(WG, 'liste.js'); m = open(p, encoding='utf-8').read()
    m = re.sub(r'"tur-dunya": \[ \d+, \d+ \]', '"tur-dunya": [ %d, %d ]' % (TW, TH), m)
    open(p, 'w', encoding='utf-8', newline='\n').write(m)
    print('yazıldı: www/gorsel/tur-dunya.webp (%dx%d, %d KB)' % (TW, TH, os.path.getsize(os.path.join(WG, 'tur-dunya.webp')) // 1024))

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[:1] == ['hazirla']: hazirla()
    elif a[:1] == ['birlestir']: birlestir('--yaz' in a)
    else: sys.exit(__doc__ or 'kullanım: hazirla | birlestir [--yaz]')
