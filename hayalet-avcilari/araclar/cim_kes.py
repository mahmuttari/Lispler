#!/usr/bin/env python3
# CIM1: ülke saklanma çimi paftalarını (gorsel/hamcim/CMnn.png, beyaz zeminde kare hücreler) keser; kutlama_kes.py düzeni.
# Ülke sırası gorsel/CHATGPT-ISTEMI-CIM.md başlıklarından ("### CM01: TR, UA, ...") okunur; hücreler soldan sağa, yukarıdan
# aşağı. Beyaz zemin (RGB'nin üçü de > 235) pafta kenarlarından taşma dolgusuyla saydam yapılır: dolgu koyu çizgiye (beyaz
# olmayan piksele) ulaşınca durur, çizginin içindeki beyazlar kalır. Ardından kalan beyaza-yakın (üç kanal > 240, düşük doygunluk)
# piksellerin 4-komşu bağlı bölgelerinden alanı >= 25 px olanlar (yaprak arası kapalı zemin cepleri) saydam yapılır; küçük parıltılar kalır. Hücreler saydam olmayan piksellerin satır/sütun
# izdüşümüyle bulunur (3x2 ya da 3x1). Her küme saydam kenar payı kırpılıp en uzun kenarı 256 px olacak biçimde (2 px saydam
# pay dahil) www/gorsel/cim-<KOD>.webp olarak yazılır ve liste.js'e eklenir (gorsel.js ülkeye bağlı tembel yükler).
# Kullanım: python3 araclar/cim_kes.py [CM01 ...] [--girdi KLASOR] [--cikis KLASOR]
# --cikis verilirse (sınama) çıktı o klasöre yazılır, www'ye ve liste.js'e dokunulmaz.
import json, os, re, sys
from collections import deque
import numpy as np
from PIL import Image
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
ISTEM = open(f'{K}/gorsel/CHATGPT-ISTEMI-CIM.md', encoding='utf-8').read()
SIRA = {m.group(1): [x.strip() for x in m.group(2).split(',')] for m in re.finditer(r'^### (CM\d+): (.+)$', ISTEM, re.M)}
ESIK = 235   # beyaz: üç kanal da bunun üstünde
BOY = 256    # en uzun kenar (saydam pay dahil)
PAY = 2      # saydam kenar payı (px)
CEP_ESIK = 240  # kapalı cep: üç kanal da bunun üstünde
CEP_DOYGUN = 15 # kapalı cep: en büyük - en küçük kanal farkı en çok bu
CEP_ALAN = 25   # bu alandan (px) küçük beyaz bölgeler (parıltı) kalır

def bolutler(dolu, en_az=40):
    """Dolu (True) ardışık dizileri [bas, son) olarak döndürür; en_az pikselden kısa olanlar atılır."""
    out, bas = [], None
    for i, v in enumerate(list(dolu) + [False]):
        if v and bas is None: bas = i
        elif not v and bas is not None:
            if i - bas >= en_az: out.append((bas, i))
            bas = None
    return out

def dis_beyaz(beyaz):
    """Kenarlardan taşma dolgusu (4 komşu): pafta kenarına beyaz yoldan bağlı pikseller. Beyaz olmayan piksel dolguyu durdurur."""
    dis = np.zeros_like(beyaz)
    dis[0, :] = beyaz[0, :]; dis[-1, :] = beyaz[-1, :]; dis[:, 0] = beyaz[:, 0]; dis[:, -1] = beyaz[:, -1]
    while True:
        g = dis.copy()
        g[1:] |= dis[:-1]; g[:-1] |= dis[1:]; g[:, 1:] |= dis[:, :-1]; g[:, :-1] |= dis[:, 1:]
        g &= beyaz
        if np.array_equal(g, dis): return dis
        dis = g

def cepler(yakin, en_az=CEP_ALAN):
    """yakin (True) piksellerin 4-komşu bağlı bölgelerinden alanı en_az ve üstü olanları True döndürür."""
    try:
        from scipy import ndimage
        etiket, n = ndimage.label(yakin)  # varsayılan yapı 4-komşu
        if n == 0: return np.zeros_like(yakin)
        alan = np.bincount(etiket.ravel())
        buyuk = alan >= en_az; buyuk[0] = False
        return buyuk[etiket]
    except ImportError:
        pass
    H, W = yakin.shape
    sonuc = np.zeros_like(yakin); gor = np.zeros_like(yakin)
    for y, x in zip(*np.nonzero(yakin)):
        if gor[y, x]: continue
        gor[y, x] = True
        kuyruk, bolge = deque([(y, x)]), []
        while kuyruk:
            cy, cx = kuyruk.popleft(); bolge.append((cy, cx))
            for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                if 0 <= ny < H and 0 <= nx < W and yakin[ny, nx] and not gor[ny, nx]:
                    gor[ny, nx] = True; kuyruk.append((ny, nx))
        if len(bolge) >= en_az:
            ys, xs = zip(*bolge)
            sonuc[list(ys), list(xs)] = True
    return sonuc

def kes(kod, girdi, cikis):
    if kod not in SIRA:
        print(kod, 'UYARI istem dosyasında yok'); return 0
    a = np.asarray(Image.open(f'{girdi}/{kod}.png').convert('RGB'))
    beyaz = a.min(axis=2) > ESIK
    dis = dis_beyaz(beyaz)
    yakin = (a.min(axis=2) > CEP_ESIK) & ((a.max(axis=2) - a.min(axis=2)) <= CEP_DOYGUN) & ~dis
    cep = cepler(yakin)  # yalnız bölgenin kendi pikselleri saydam olur; komşu opak piksellere dokunulmaz
    dolu = ~dis
    H, W = dolu.shape
    kareler = []
    for y0, y1 in bolutler(dolu.sum(axis=1) > 2):
        for x0, x1 in bolutler(dolu[y0:y1].sum(axis=0) > 2):
            kareler.append((x0, y0, x1, y1))
    ulkeler = SIRA[kod]
    if len(kareler) != len(ulkeler):
        print(kod, 'UYARI küme sayısı', len(kareler), '!= ülke', len(ulkeler)); return 0
    rgba = np.dstack([a, np.where(dis | cep, 0, 255).astype(np.uint8)])
    for (x0, y0, x1, y1), u in zip(kareler, ulkeler):
        p = 8  # izdüşüm eşiğinin kestiği ince uçlar için pay
        x0, y0, x1, y1 = max(0, x0 - p), max(0, y0 - p), min(W, x1 + p), min(H, y1 + p)
        ys, xs = np.nonzero(dolu[y0:y1, x0:x1])
        bx0, by0, bx1, by1 = x0 + xs.min(), y0 + ys.min(), x0 + xs.max() + 1, y0 + ys.max() + 1
        parca = Image.fromarray(np.ascontiguousarray(rgba[by0:by1, bx0:bx1]))
        w, h = parca.size
        s = (BOY - 2 * PAY) / max(w, h)
        parca = parca.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
        tuval = Image.new('RGBA', (parca.width + 2 * PAY, parca.height + 2 * PAY), (0, 0, 0, 0))
        tuval.paste(parca, (PAY, PAY))
        tuval.save(f'{cikis}/cim-{u}.webp', 'WEBP', quality=86, method=6)
    print(kod, 'TAMAM', ', '.join(ulkeler))
    return len(kareler)

def listeye_yaz():
    """www/gorsel/liste.js GORSEL_LISTESI'ne cim-<KOD> anahtarlarını gerçek boyutlarıyla ekler (kutlama_kes.py ile aynı biçim)."""
    yol = f'{K}/www/gorsel/liste.js'
    metin = open(yol, encoding='utf-8').read()
    m = re.search(r'const GORSEL_LISTESI = (\{.*?\});\n', metin, re.S)
    liste = json.loads(m.group(1))
    for ulkeler in SIRA.values():
        for u in ulkeler:
            f = f'{K}/www/gorsel/cim-{u}.webp'
            if os.path.exists(f):
                with Image.open(f) as im: liste[f'cim-{u}'] = list(im.size)
    yeni = json.dumps(liste, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', ' ')
    open(yol, 'w', encoding='utf-8').write(metin[:m.start(1)] + yeni + metin[m.end(1):])

if __name__ == '__main__':
    girdi, cikis, www, kodlar = f'{K}/gorsel/hamcim', f'{K}/www/gorsel', True, []
    args, i = sys.argv[1:], 0
    while i < len(args):
        if args[i] == '--girdi': girdi = args[i + 1]; i += 2
        elif args[i] == '--cikis': cikis = args[i + 1]; www = False; i += 2
        else: kodlar.append(args[i]); i += 1
    kodlar = kodlar or sorted(SIRA)
    os.makedirs(cikis, exist_ok=True)
    print('toplam', sum(kes(k, girdi, cikis) for k in kodlar if os.path.exists(f'{girdi}/{k}.png')))
    if www: listeye_yaz()
