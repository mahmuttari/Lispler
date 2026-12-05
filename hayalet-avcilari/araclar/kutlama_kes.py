#!/usr/bin/env python3
# ULK2 (5 Aralık 2026): ülke kutlama kartı paftalarını (gorsel/hamkutlama/KTnn.png, beyaz zeminde kare kareler) keser.
# Ülke sırası gorsel/CHATGPT-ISTEMI-KUTLAMA.md başlıklarından ("### KT01: TR, UA, ...") okunur; kareler soldan sağa,
# yukarıdan aşağı. Kareler beyaz olmayan piksellerin satır/sütun izdüşümüyle bulunur (pafta düzeni 3x2 ya da 3x1 olabilir).
# Çıktı: www/gorsel/kutlama-<KOD>.webp (512 x 512, kalite 82). Kredisiz: python3 araclar/kutlama_kes.py [KT02 ...]
import json, os, re, sys
import numpy as np
from PIL import Image
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
ISTEM = open(f'{K}/gorsel/CHATGPT-ISTEMI-KUTLAMA.md', encoding='utf-8').read()
SIRA = {m.group(1): [x.strip() for x in m.group(2).split(',')] for m in re.finditer(r'^### (KT\d+): (.+)$', ISTEM, re.M)}

def bolutler(dolu, en_az=40):
    """Dolu (True) ardışık dizileri [bas, son) olarak döndürür; en_az pikselden kısa olanlar atılır."""
    out, bas = [], None
    for i, v in enumerate(list(dolu) + [False]):
        if v and bas is None: bas = i
        elif not v and bas is not None:
            if i - bas >= en_az: out.append((bas, i))
            bas = None
    return out

def kes(kod):
    im = Image.open(f'{K}/gorsel/hamkutlama/{kod}.png').convert('RGB')
    a = np.asarray(im).astype(np.int16)
    beyaz = (a.min(axis=2) > 238)
    satir = bolutler((~beyaz).mean(axis=1) > 0.15)
    kareler = []
    for y0, y1 in satir:
        sut = bolutler((~beyaz[y0:y1]).mean(axis=0) > 0.15)
        for x0, x1 in sut: kareler.append((x0, y0, x1, y1))
    ulkeler = SIRA[kod]
    if len(kareler) != len(ulkeler):
        print(kod, 'UYARI kare sayısı', len(kareler), '!= ülke', len(ulkeler)); return 0
    for (x0, y0, x1, y1), u in zip(kareler, ulkeler):
        p = 4  # kenardaki kenar yumuşaması (beyaza karışan pikseller) kırpılır
        x0, y0, x1, y1 = x0 + p, y0 + p, x1 - p, y1 - p
        w, h = x1 - x0, y1 - y0; s = min(w, h)
        x0 += (w - s) // 2; y0 += (h - s) // 2
        im.crop((x0, y0, x0 + s, y0 + s)).resize((512, 512), Image.LANCZOS).save(f'{K}/www/gorsel/kutlama-{u}.webp', quality=82, method=6)
    print(kod, 'TAMAM', ', '.join(ulkeler))
    return len(kareler)

def listeye_yaz():
    """www/gorsel/liste.js GORSEL_LISTESI'ne kutlama-<KOD> anahtarlarını ekler (gorsel_kes.py --ek ve arac_kare_yaz.py ile aynı biçim).
    Anahtarlar gorsel.js'te ülkeye bağlı tembel yüklenir (_ULKE_TEMBEL): yalnız oynanan ülkenin kartı indirilir."""
    yol = f'{K}/www/gorsel/liste.js'
    metin = open(yol, encoding='utf-8').read()
    m = re.search(r'const GORSEL_LISTESI = (\{.*?\});\n', metin, re.S)
    liste = json.loads(m.group(1))
    for ulkeler in SIRA.values():
        for u in ulkeler:
            if os.path.exists(f'{K}/www/gorsel/kutlama-{u}.webp'): liste[f'kutlama-{u}'] = [512, 512]
    yeni = json.dumps(liste, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', ' ')
    open(yol, 'w', encoding='utf-8').write(metin[:m.start(1)] + yeni + metin[m.end(1):])

if __name__ == '__main__':
    kodlar = sys.argv[1:] or sorted(SIRA)
    print('toplam', sum(kes(k) for k in kodlar if os.path.exists(f'{K}/gorsel/hamkutlama/{k}.png')))
    listeye_yaz()
