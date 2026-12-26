# Hayalet Avcıları ATL1: avcı atlası paketleyici (araclar/avci_atlas.mjs çağırır; elle çalıştırılmaz).
# Girdi: JSON dosyası {cikis, ad, kalite, sayfaBoyut, bosluk, silahMi, kareler: [{id, png}]}.
# Çıktı (stdout, JSON): {sayfalar: [{dosya, w, h, bayt, kip}], yer: {id: [sayfa, x, y, w, h]}, piksel, doluluk}.
# Belirlenimli: kareler (yükseklik azalan, genişlik azalan, kimlik) sıralanır, raf (shelf) yerleşimi; özdeş kareler (piksel özeti) tek yer paylaşır.
# WebP: kayıpsız ve kayıplı (kalite) ikisi de denenir; kayıpsız, kayıplının %15 fazlasından küçükse kayıpsız seçilir (düz renkli silah karelerinde
# çoğunlukla kayıpsız küçüktür). Kayıplıda alfa kalitesi 100.
import sys, json, os, hashlib, io
from PIL import Image


def main():
    g = json.load(open(sys.argv[1], encoding='utf-8'))
    cikis, ad, kalite = g['cikis'], g['ad'], int(g.get('kalite', 85))
    W = int(g.get('sayfaBoyut', 2048)); bosluk = int(g.get('bosluk', 2))
    ozel = {}      # piksel özeti -> ilk kimlik
    benzer = {}    # kimlik -> özdeş kimlik
    resimler = {}
    for k in g['kareler']:
        im = Image.open(k['png']).convert('RGBA')
        ozet = hashlib.sha1(im.tobytes() + bytes(str(im.size), 'ascii')).hexdigest()
        if ozet in ozel:
            benzer[k['id']] = ozel[ozet]
            continue
        ozel[ozet] = k['id']
        resimler[k['id']] = im
    sirali = sorted(resimler.items(), key=lambda kv: (-kv[1].height, -kv[1].width, kv[0]))
    sayfalar = []   # her biri: [(id, im, x, y)], yükseklik
    yer = {}
    cur = []; x = y = rafH = 0
    def kapat():
        nonlocal cur, x, y, rafH
        if cur:
            h = y + rafH
            sayfalar.append((cur, h))
        cur = []; x = y = rafH = 0
    for kid, im in sirali:
        w, h = im.size
        if x + w + bosluk > W:
            x = 0; y += rafH + bosluk; rafH = 0
        if y + h + bosluk > W:     # sayfa yüksekliği de en çok W
            kapat()
        cur.append((kid, im, x + bosluk // 2, y + bosluk // 2))
        x += w + bosluk; rafH = max(rafH, h)
    kapat()
    os.makedirs(cikis, exist_ok=True)
    cikti = {'sayfalar': [], 'yer': {}}
    piksel = 0
    for n, (liste, h) in enumerate(sayfalar):
        H = max(8, (h + bosluk + 3) // 4 * 4)
        sayfa = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        for kid, im, px, py in liste:
            sayfa.paste(im, (px, py))
            cikti['yer'][kid] = [n, px, py, im.width, im.height]
            piksel += im.width * im.height
        b1 = io.BytesIO(); sayfa.save(b1, 'WEBP', lossless=True, quality=100, method=6)
        b2 = io.BytesIO(); sayfa.save(b2, 'WEBP', quality=kalite, alpha_quality=100, method=6)
        kip, veri = ('kayipsiz', b1.getvalue()) if len(b1.getvalue()) <= len(b2.getvalue()) * 1.15 else ('q%d' % kalite, b2.getvalue())
        dosya = '%s%d.webp' % (ad, n)
        with open(os.path.join(cikis, dosya), 'wb') as f:
            f.write(veri)
        cikti['sayfalar'].append({'dosya': dosya, 'w': W, 'h': H, 'bayt': len(veri), 'kip': kip, 'kayipsizBayt': len(b1.getvalue()), 'kayipliBayt': len(b2.getvalue())})
    for kid, ilk in benzer.items():
        cikti['yer'][kid] = cikti['yer'][ilk]
    cikti['piksel'] = piksel
    cikti['doluluk'] = round(piksel / max(1, sum(W * H for H in [s['h'] for s in cikti['sayfalar']])), 3)
    cikti['ozdes'] = len(benzer)
    sys.stdout.write(json.dumps(cikti))


main()
