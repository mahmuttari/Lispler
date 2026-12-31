#!/usr/bin/env python3
# UCS1 (14 Aralık 2026): Dünya Turu uçuş haritası (DH1) ve dikilen bayrak (DB1) kesimi ve DENETİMİ.
# Görselleri ChatGPT çizer (gorsel/CHATGPT-ISTEMI-DUNYA.md); bu araç yalnız keser, ölçer, webp yazar ve liste.js'e ekler.
#   python3 araclar/dunya_harita_kes.py            -> gorsel/hamdunya/DH1.png  => www/gorsel/tur-dunya.webp
#   python3 araclar/dunya_harita_kes.py --bayrak   -> gorsel/hamdunya/DB1.png  => www/gorsel/tur-bayrak.webp
#   --yalniz-olc : hiçbir dosya yazmaz, yalnız uyum raporunu verir
# Harita denetimi: ChatGPT resminden kara/deniz ayrılır (deniz rengi, kalıbın kıyıdan uzak deniz piksellerinden öğrenilir),
# Natural Earth kara maskesiyle (gorsel/hamdunya/DH1-maske.png, 1536x768, beyaz = kara) karşılaştırılır: IoU, en iyi kayma
# (±24 px) ve 51 başkentin karada kalıp kalmadığı. Kayma > 0 çıkarsa resim kaydırılarak yazılır (çizime dokunulmaz, yalnız hizalanır).
import os, sys, json, re
import numpy as np
from PIL import Image, ImageFilter

K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
HAM = os.path.join(K, 'gorsel', 'hamdunya'); W = os.path.join(K, 'www', 'gorsel')
arg = sys.argv[1:]
olc = '--yalniz-olc' in arg

def listeye_ekle(anahtar, w, h):
    p = os.path.join(W, 'liste.js'); m = open(p, encoding='utf-8').read()
    kalip = re.compile(r'"%s": \[ \d+, \d+ \]' % re.escape(anahtar))
    yeni = '"%s": [ %d, %d ]' % (anahtar, w, h)
    m = kalip.sub(yeni, m) if kalip.search(m) else m.replace('const GORSEL_LISTESI = { ', 'const GORSEL_LISTESI = { ' + yeni + ', ', 1)
    with open(p, 'w', encoding='utf-8', newline=chr(10)) as f: f.write(m)

def konumlar():
    # www/tur-ucus.js içindeki ULKE_KONUM tablosu (tek kaynak)
    t = open(os.path.join(K, 'www', 'tur-ucus.js'), encoding='utf-8').read()
    return {k: (float(a), float(b)) for k, a, b in re.findall(r'([A-Z]{2}): \[(-?[\d.]+), (-?[\d.]+)\]', t)}

def bayrak():
    im = Image.open(os.path.join(HAM, 'DB1.png')).convert('RGBA')
    a = np.array(im)[:, :, 3]
    ys, xs = np.nonzero(a > 24)
    if len(xs) == 0: sys.exit('DB1: saydam olmayan piksel yok')
    kutu = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    kenar = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    print('DB1 kutu', kutu, 'kenarda opak piksel', int((kenar > 24).sum()))
    im = im.crop(kutu); h = 192; w = round(im.width * h / im.height)
    im = im.resize((w, h), Image.LANCZOS)
    al = np.array(im)[:, :, 3]
    # Dikme noktası: en alttaki opak satırların ortalama x'i (çim tümseğinin altı), resme oranla
    alt = [y for y in range(h) if (al[y] > 24).any()][-1]
    satir = np.nonzero(al[max(0, alt - 6):alt + 1].max(axis=0) > 24)[0]
    # Direk: resmin üst %40'ında en soldaki opak sütunların ortası (bez sağa dalgalanır)
    print('DB1 boyut', (w, h), 'dikme noktası x/w = %.3f, y/h = %.3f' % (satir.mean() / w, (alt + 1) / h))
    if olc: return
    im.save(os.path.join(W, 'tur-bayrak.webp'), quality=90, method=6)
    listeye_ekle('tur-bayrak', w, h)
    print('yazıldı: www/gorsel/tur-bayrak.webp')

def harita():
    ham = Image.open(os.path.join(HAM, 'DH1.png')).convert('RGB')
    if ham.size != (1536, 1024): ham = ham.resize((1536, 1024), Image.LANCZOS)
    maske = np.array(Image.open(os.path.join(HAM, 'DH1-maske.png')).convert('L')) > 127  # 1536x768, True = kara
    # Kalıbın uzantısı: band dışı deniz (y < 128, y >= 896)
    tam = np.zeros((1024, 1536), bool); tam[128:896] = maske
    rgb = np.array(ham).astype(np.float32)
    # Kıyıdan en az 10 px uzak deniz ve kara pikselleri
    m_img = Image.fromarray((tam * 255).astype(np.uint8))
    kara_ic = np.array(m_img.filter(ImageFilter.MinFilter(21))) > 127
    deniz_ic = np.array(m_img.filter(ImageFilter.MaxFilter(21))) < 128
    d_ornek = rgb[deniz_ic]; k_ornek = rgb[kara_ic]
    # Basit doğrusal ayırıcı (Fisher): deniz ve kara örneklerinden
    md, mk = d_ornek.mean(0), k_ornek.mean(0)
    S = np.cov(d_ornek.T) + np.cov(k_ornek.T) + np.eye(3) * 1e-3
    wv = np.linalg.solve(S, mk - md); esik = ((md + mk) / 2) @ wv
    kara = (rgb @ wv) > esik
    kara = np.array(Image.fromarray((kara * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))) > 127
    def iou(dx, dy):
        k = np.roll(np.roll(kara, -dy, 0), -dx, 1)[128:896]
        return (k & maske).sum() / max(1, (k | maske).sum())
    en = max(((iou(dx, dy), dx, dy) for dx in range(-24, 25, 2) for dy in range(-24, 25, 2)))
    _, bx, by = en
    en = max(((iou(dx, dy), dx, dy) for dx in range(bx - 2, bx + 3) for dy in range(by - 2, by + 3)))
    i0 = iou(0, 0); ib, bx, by = en
    hiz = np.roll(np.roll(kara, -by, 0), -bx, 1)[128:896]
    yanlis_kara = (hiz & ~maske).sum() / maske.size; yanlis_deniz = (~hiz & maske).sum() / maske.size
    print('DH1 IoU (kaymasız) %.3f, en iyi %.3f kayma dx=%d dy=%d; fazladan kara %.2f%%, eksik kara %.2f%%' % (i0, ib, bx, by, 100 * yanlis_kara, 100 * yanlis_deniz))
    # Başkentler: ChatGPT resminde karada mı (3 px komşulukta), kalıpta karada mı
    sorun = []
    for kod, (lat, lon) in konumlar().items():
        x = int(round((lon + 180) / 360 * 1536)); y = int(round((90 - lat) / 180 * 768))
        k_ref = maske[max(0, y - 3):y + 4, max(0, x - 3):x + 4].any()
        k_gpt = hiz[max(0, y - 3):y + 4, max(0, x - 3):x + 4].any()
        if not (k_ref and k_gpt): sorun.append('%s(kalıp %s, gpt %s)' % (kod, 'kara' if k_ref else 'DENİZ', 'kara' if k_gpt else 'DENİZ'))
    print('başkent denetimi:', 'hepsi karada' if not sorun else ', '.join(sorun))
    # Denetim resmi: ChatGPT haritası + Natural Earth kıyı çizgisi (kırmızı) + başkentler (sarı)
    kenar = Image.fromarray((maske * 255).astype(np.uint8)).filter(ImageFilter.FIND_EDGES)
    out = Image.fromarray(np.roll(np.roll(np.array(ham), -by, 0), -bx, 1)[128:896])
    den = out.copy(); kp = den.load(); ke = np.array(kenar) > 0
    for y, x in zip(*np.nonzero(ke)): kp[int(x), int(y)] = (255, 40, 40)
    for kod, (lat, lon) in konumlar().items():
        x = int(round((lon + 180) / 360 * 1536)); y = int(round((90 - lat) / 180 * 768))
        for ddx in range(-2, 3):
            for ddy in range(-2, 3):
                if 0 <= x + ddx < 1536 and 0 <= y + ddy < 768: kp[x + ddx, y + ddy] = (255, 230, 0)
    den.save(os.path.join(HAM, 'DH1-denetim.png'))
    print('denetim resmi: gorsel/hamdunya/DH1-denetim.png')
    if olc: return
    out.save(os.path.join(W, 'tur-dunya.webp'), quality=86, method=6)
    listeye_ekle('tur-dunya', 1536, 768)
    json.dump({'iou': round(float(ib), 4), 'iou_kaymasiz': round(float(i0), 4), 'dx': bx, 'dy': by, 'baskent_sorun': sorun},
              open(os.path.join(HAM, 'DH1-rapor.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print('yazıldı: www/gorsel/tur-dunya.webp (1536x768)')

bayrak() if '--bayrak' in arg else harita()
