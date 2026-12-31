#!/usr/bin/env python3
# BS1: ülke bordür/sembol paftalarını (gorsel/hambs/BSnn.png, beyaz zeminde 5×4 hücre) keser; cim_kes.py düzeni.
# Ülke gorsel/CHATGPT-ISTEMI-BS.md başlığından ("### BS01: TR — Turkey") okunur. Beyaz zemin (üç kanal > 235) pafta kenarlarından
# taşma dolgusuyla saydam yapılır; kalan beyaza-yakın kapalı cepler (alan >= 25 px) de saydam olur. Izgara satır/sütun beyazlık
# profiliyle bulunur (beyaz aralık çizgileri); bulunamazsa eşit bölünür. Hücreler soldan sağa, yukarıdan aşağı: 1-10
# bord-<KOD>-01..10, 11-20 semb-<KOD>-01..10. Boş hücre (opak < %2) atlanır ve uyarılır; nesne bitişik hücreye taşmışsa hücre
# en büyük bağlı opak bileşene göre kırpılır. En uzun kenar 256 px (2 px saydam pay dahil), webp; liste.js'e eklenir.
# Kullanım: python3 araclar/bs_kes.py [BS01 ...] [--girdi KLASOR] [--cikis KLASOR]
# --cikis verilirse (sınama) çıktı o klasöre yazılır, www'ye ve liste.js'e dokunulmaz.
import json, os, re, sys
from collections import deque
import numpy as np
from PIL import Image
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
ISTEM = open(f'{K}/gorsel/CHATGPT-ISTEMI-BS.md', encoding='utf-8').read()
SIRA = {m.group(1): m.group(2) for m in re.finditer(r'^### (BS\d+): ([A-Z]{2}) ', ISTEM, re.M)}
ESIK = 235   # beyaz: üç kanal da bunun üstünde
BOY = 256    # en uzun kenar (saydam pay dahil)
PAY = 2      # saydam kenar payı (px)
CEP_ESIK = 240  # kapalı cep: üç kanal da bunun üstünde
CEP_DOYGUN = 15 # kapalı cep: en büyük - en küçük kanal farkı en çok bu
CEP_ALAN = 25   # bu alandan (px) küçük beyaz bölgeler (parıltı) kalır
SUTUN, SATIR = 5, 4
BOS = 0.02      # opak oranı bunun altındaki hücre boş sayılır

def bolutler(dolu, en_az=20):
    """Dolu (True) ardışık dizileri [bas, son) olarak döndürür; en_az pikselden kısa olanlar atılır."""
    out, bas = [], None
    for i, v in enumerate(list(dolu) + [False]):
        if v and bas is None: bas = i
        elif not v and bas is not None:
            if i - bas >= en_az: out.append((bas, i))
            bas = None
    return out

def etiketle(m):
    """4-komşu bağlı bileşen etiketleri (etiket dizisi, sayı)."""
    try:
        from scipy import ndimage
        return ndimage.label(m)
    except ImportError:
        pass
    H, W = m.shape
    et = np.zeros(m.shape, dtype=np.int32); n = 0
    for y, x in zip(*np.nonzero(m)):
        if et[y, x]: continue
        n += 1; et[y, x] = n; kuyruk = deque([(y, x)])
        while kuyruk:
            cy, cx = kuyruk.popleft()
            for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                if 0 <= ny < H and 0 <= nx < W and m[ny, nx] and not et[ny, nx]:
                    et[ny, nx] = n; kuyruk.append((ny, nx))
    return et, n

def dis_beyaz(beyaz):
    """Kenarlardan taşma dolgusu (4 komşu): pafta kenarına beyaz yoldan bağlı pikseller. Beyaz olmayan piksel dolguyu durdurur."""
    try:
        from scipy import ndimage
        et, _ = ndimage.label(beyaz)
        kenar = np.unique(np.concatenate([et[0], et[-1], et[:, 0], et[:, -1]]))
        return np.isin(et, kenar[kenar > 0])
    except ImportError:
        pass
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
    et, n = etiketle(yakin)
    if n == 0: return np.zeros_like(yakin)
    alan = np.bincount(et.ravel())
    buyuk = alan >= en_az; buyuk[0] = False
    return buyuk[et]

def sinirlar(dolu_sayi, n, boy):
    """Beyaz aralıklarla ayrılmış n dolu bant varsa aralık ortalarından sınırlar; yoksa eşit bölme."""
    parca = bolutler(dolu_sayi > 2)
    if len(parca) == n:
        return [0] + [(parca[i][1] + parca[i + 1][0]) // 2 for i in range(n - 1)] + [boy], True
    return [round(i * boy / n) for i in range(n + 1)], False

def kes(kod, girdi, cikis):
    if kod not in SIRA:
        print(kod, 'UYARI istem dosyasında yok'); return 0
    u = SIRA[kod]
    a = np.asarray(Image.open(f'{girdi}/{kod}.png').convert('RGB'))
    beyaz = a.min(axis=2) > ESIK
    dis = dis_beyaz(beyaz)
    yakin = (a.min(axis=2) > CEP_ESIK) & ((a.max(axis=2) - a.min(axis=2)) <= CEP_DOYGUN) & ~dis
    opak = ~(dis | cepler(yakin))
    H, W = opak.shape
    ys, ok1 = sinirlar(opak.sum(axis=1), SATIR, H)
    xs, ok2 = sinirlar(opak.sum(axis=0), SUTUN, W)
    if not (ok1 and ok2): print(kod, 'UYARI aralık çizgileri bulunamadı, eşit bölündü')
    yazilan = 0
    for j in range(SATIR):
        for i in range(SUTUN):
            n = j * SUTUN + i
            ad = f'bord-{u}-{n + 1:02d}' if n < 10 else f'semb-{u}-{n - 9:02d}'
            y0, y1, x0, x1 = ys[j], ys[j + 1], xs[i], xs[i + 1]
            m = opak[y0:y1, x0:x1].copy()
            if m.sum() < BOS * m.size:
                print(kod, 'UYARI boş hücre', ad); continue
            if m[0].any() or m[-1].any() or m[:, 0].any() or m[:, -1].any():
                et, say = etiketle(m)  # bitişik hücreye taşma: en büyük bağlı opak bileşen kalır
                if say > 1:
                    alan = np.bincount(et.ravel()); alan[0] = 0
                    m = et == alan.argmax()
            hy, hx = np.nonzero(m)
            by0, by1, bx0, bx1 = hy.min(), hy.max() + 1, hx.min(), hx.max() + 1
            hucre = np.dstack([a[y0:y1, x0:x1], np.where(m, 255, 0).astype(np.uint8)])
            parca = Image.fromarray(np.ascontiguousarray(hucre[by0:by1, bx0:bx1]))
            w, h = parca.size
            s = (BOY - 2 * PAY) / max(w, h)
            parca = parca.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
            tuval = Image.new('RGBA', (parca.width + 2 * PAY, parca.height + 2 * PAY), (0, 0, 0, 0))
            tuval.paste(parca, (PAY, PAY))
            tuval.save(f'{cikis}/{ad}.webp', 'WEBP', quality=86, method=6)
            yazilan += 1
    print(kod, 'TAMAM', u, yazilan)
    return yazilan

def listeye_yaz():
    """www/gorsel/liste.js GORSEL_LISTESI'ne bord-/semb- anahtarlarını gerçek boyutlarıyla ekler (cim_kes.py ile aynı biçim)."""
    yol = f'{K}/www/gorsel/liste.js'
    metin = open(yol, encoding='utf-8').read()
    m = re.search(r'const GORSEL_LISTESI = (\{.*?\});\n', metin, re.S)
    liste = json.loads(m.group(1))
    for u in SIRA.values():
        for on in ('bord', 'semb'):
            for i in range(1, 11):
                f = f'{K}/www/gorsel/{on}-{u}-{i:02d}.webp'
                if os.path.exists(f):
                    with Image.open(f) as im: liste[f'{on}-{u}-{i:02d}'] = list(im.size)
    yeni = json.dumps(liste, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', ' ')
    open(yol, 'w', encoding='utf-8').write(metin[:m.start(1)] + yeni + metin[m.end(1):])

if __name__ == '__main__':
    girdi, cikis, www, kodlar = f'{K}/gorsel/hambs', f'{K}/www/gorsel', True, []
    args, i = sys.argv[1:], 0
    while i < len(args):
        if args[i] == '--girdi': girdi = args[i + 1]; i += 2
        elif args[i] == '--cikis': cikis = args[i + 1]; www = False; i += 2
        else: kodlar.append(args[i]); i += 1
    kodlar = kodlar or sorted(SIRA)
    os.makedirs(cikis, exist_ok=True)
    print('toplam', sum(kes(k, girdi, cikis) for k in kodlar if os.path.exists(f'{girdi}/{k}.png')))
    if www: listeye_yaz()
