#!/usr/bin/env python3
# BRL1 (27 Aralık 2026): yardımcı birlik paftalarını keser. BR01-BR04 (3×2, saydam) → www/gorsel/birlik/<tür>-<kare>.webp;
# altı kare aynı ölçekte kalır, ayaklar aynı hizada (tuvalin %94'ü), gövde ortası tuvalin ortasında: koşarken asker büyüyüp kaymaz.
# BR05 → boru, ok, buz-top, buz-patla, dur (mızrak izi), toz. Yeni çizim yapılmaz.
#   python araclar/brl_kes.py [BR01 ...]
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
H = f'{K}/gorsel/hambirlik'; C = f'{K}/www/gorsel/birlik'; os.makedirs(C, exist_ok=True)
TUR = {'BR01': 'okcu', 'BR02': 'top', 'BR03': 'mizrak', 'BR04': 'buz'}
KOSU = {'BR11': 'okcu', 'BR12': 'top', 'BR13': 'mizrak', 'BR14': 'buz'}  # 6 karelik koşu döngüsü → <tür>-kos1..6
KARE = ['kosA', 'kosB', 'dur', 'nisan', 'atis', 'sevin']
PARCA = [('boru', 128), ('ok', 96), ('buz-top', 80), ('buz-patla', 200), ('dur', 128), ('toz', 96)]
BOY = 200  # tuval yüksekliği; "hazır" karesinin gövdesi bunun %80'i

def parcalar(im):  # bağlı bölgeler ağırlık merkezinin düştüğü hücreye verilir (taşan uç kesilmez)
    W, Hh = im.size; d = np.array(im); d[d[:, :, 3] < 12] = 0
    et, say = ndimage.label(d[:, :, 3] > 24)
    mer = ndimage.center_of_mass(np.ones_like(et), et, range(1, say + 1)); alan = np.bincount(et.ravel(), minlength=say + 1)
    huc = np.full(say + 1, -1)
    for i, (y, x) in enumerate(mer):
        if alan[i + 1] >= 30: huc[i + 1] = min(int(y // (Hh / 2)), 1) * 3 + min(int(x // (W / 3)), 2)
    yakin = ndimage.distance_transform_edt(et == 0, return_distances=False, return_indices=True)
    sahip = huc[et[tuple(yakin)]]  # yumuşak kenar pikselleri en yakın bölgenin
    for h in range(6):
        p = d.copy(); p[sahip != h] = 0
        yield Image.fromarray(p, 'RGBA')

for kod in sys.argv[1:] or [*TUR, *KOSU, 'BR05']:
    yol = f'{H}/{kod}.png'
    if not os.path.exists(yol): print(kod, 'YOK'); continue
    ps = list(parcalar(Image.open(yol).convert('RGBA')))
    if kod == 'BR05':
        for p, (ad, boy) in zip(ps, PARCA):
            p = p.crop(p.getbbox()); s = boy / max(p.size)
            p.resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS).save(f'{C}/{ad}.webp', quality=88)
        print(kod, '→', len(PARCA)); continue
    kutu = [p.getbbox() for p in ps]
    if kod in KOSU:  # baş ortası sabit; dikeyde paftadaki iniş çıkış korunur, en alçak ayak ayak hizasında
        olcek = BOY * 0.80 / ((kutu[2][3] - kutu[2][1] + kutu[5][3] - kutu[5][1]) / 2); hh = Image.open(yol).height / 2
        taban = max(b[3] - hh * (i // 3) for i, b in enumerate(kutu)); kare = []
        for p, b in zip(ps, kutu):
            a = np.array(p)[:, :, 3] > 60; kol = a[b[1]:b[1] + int((b[3] - b[1]) * 0.4)].sum(0)
            kare.append(float((kol * np.arange(a.shape[1])).sum() / max(1, kol.sum())))
        W = int(max(max(m - b[0], b[2] - m) for m, b in zip(kare, kutu)) * olcek * 2) + 8
        for i, (p, b, m) in enumerate(zip(ps, kutu, kare)):
            c = p.crop(b); w, h = round(c.width * olcek), round(c.height * olcek); c = c.resize((w, h), Image.LANCZOS)
            y = round(BOY * 0.94 - (taban - (b[3] - hh * (i // 3))) * olcek) - h
            if y < 0: c = c.crop((0, -y, w, h)); y = 0
            t = Image.new('RGBA', (W, BOY)); t.paste(c, (max(0, round(W / 2 - (m - b[0]) * olcek)), y)); t.save(f'{C}/{KOSU[kod]}-kos{i + 1}.webp', quality=88)
        print(kod, '→ koşu', KOSU[kod], W, [b[3] - b[1] for b in kutu]); continue
    olcek = BOY * 0.80 / (kutu[2][3] - kutu[2][1])  # hazır karesine göre ortak ölçek
    kesik = []; en = 0
    for p, b in zip(ps, kutu):
        a = np.array(p)[:, :, 3] > 60; ust = b[1] + int((b[3] - b[1]) * 0.45)
        kol = a[ust:b[3]].sum(0); mx = float((kol * np.arange(a.shape[1])).sum() / max(1, kol.sum()))  # gövde + bacak ortası
        kesik.append((p, b, mx)); en = max(en, (mx - b[0]) * olcek, (b[2] - mx) * olcek)
    W = int(en * 2) + 8
    for ad, (p, b, mx) in zip(KARE, kesik):
        c = p.crop(b); w, h = round(c.width * olcek), round(c.height * olcek); c = c.resize((w, h), Image.LANCZOS)
        t = Image.new('RGBA', (W, BOY)); x = round(W / 2 - (mx - b[0]) * olcek); y = round(BOY * 0.94) - h
        if y < 0: c = c.crop((0, -y, w, h)); print(kod, ad, 'üstten', -y, 'px taştı'); y = 0
        t.paste(c, (max(0, x), y)); t.save(f'{C}/{TUR[kod]}-{ad}.webp', quality=88)
    print(kod, '→', TUR[kod], W, 'x', BOY, [b[3] - b[1] for b in kutu])
