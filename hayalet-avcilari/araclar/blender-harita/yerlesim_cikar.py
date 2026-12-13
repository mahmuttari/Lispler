#!/usr/bin/env python3
# BH1: Oyun harita düzeninden Blender yerleşim dosyası (map_layout.json) çıkarır.
# Deterministik: rastgelelik yok, kaynak sırası korunur.
import argparse
import json
import os

from PIL import Image

PX_M = 80 / 1.8  # avcı 80 px = 1,8 m

# Bordür numarası -> duvar modülü / prop
BORDUR_DUVAR = {11: 'MOD_Wall_Straight', 12: 'MOD_Wall_Straight', 13: 'MOD_Wall_Short',
                15: 'MOD_Wall_Curve', 16: 'MOD_Wall_Curve', 17: 'MOD_Wall_End',
                18: 'MOD_Gate_Post'}
BORDUR_PROP = {14: 'PROP_TileStone', 19: 'PROP_TulipPot', 20: 'PROP_JointStone'}
# Yapı kataloğu -> (simge adı, hedef yükseklik m)
YAPI = {'yapi-TR-1': ('LM_HagiaSophia', 6.0), 'yapi-TR-3': ('LM_GalataTower', 6.5),
        'yapi-TR-4': ('LM_MaidensTower', 5.0)}
DONATI = {'bank': 'PROP_Bench', 'fener': 'PROP_LampPost', 'ciceklik': 'PROP_Planter',
          'tas': 'PROP_Rock', 'cali': 'PROP_Bush'}


def oku(yol):
    with open(yol, encoding='utf-8') as f:
        return json.load(f)


def r3(v):
    return round(float(v), 3) + 0.0


def donustur(x, y, x0):
    # Ekranda aşağı = -Y
    return r3((float(x) - x0) / PX_M), r3(-float(y) / PX_M)


def mavi_mi(p):
    return p[0] < 110 and p[1] > 120 and p[2] > 170


def nehir_cikar(png, dunya_w, dunya_h, merkez_x):
    # Her 20 dünya px satırında merkez_x +-250 içinde en uzun mavi koşu
    img = Image.open(png).convert('RGBA')
    iw, ih = img.size
    sx, sy = iw / dunya_w, ih / dunya_h
    pix = img.load()
    a = max(0, int((merkez_x - 250) * sx))
    b = min(iw - 1, int((merkez_x + 250) * sx))
    satirlar = []
    for y in range(0, int(dunya_h), 20):
        yc = y + 10
        py = min(ih - 1, int(yc * sy))
        en_bas, en_uz, bas, uz = -1, 0, -1, 0
        for px in range(a, b + 1):
            if mavi_mi(pix[px, py]):
                if uz == 0:
                    bas = px
                uz += 1
                if uz > en_uz:
                    en_bas, en_uz = bas, uz
            else:
                uz = 0
        genislik = en_uz / sx
        if en_uz == 0 or genislik < 40:
            continue
        # (orta x, satır y, genişlik) dünya px
        satirlar.append(((en_bas + en_uz / 2) / sx, yc, genislik))
    return satirlar


def kopru_yap(k, satirlar, x0):
    X, Y = donustur(k['x'], k['y'], x0)
    en_m = r3(max(2.4, float(k.get('h', 0)) / PX_M))
    if not satirlar:
        return {'ad': 'MOD_Bridge_Main', 'X': X, 'Y': Y, 'rot': 0,
                'boy_m': r3(float(k.get('w', 0)) / PX_M + 2.0), 'en_m': en_m}
    ky = float(k['y'])
    i = min(range(len(satirlar)), key=lambda j: (abs(satirlar[j][1] - ky), j))
    a = satirlar[max(0, i - 1)]
    b = satirlar[min(len(satirlar) - 1, i + 1)]
    # Nehir x yönünde akmıyorsa köprü X yönünde keser (rot 0)
    rot = 0 if abs(b[0] - a[0]) <= abs(b[1] - a[1]) else 90
    return {'ad': 'MOD_Bridge_Main', 'X': X, 'Y': Y, 'rot': rot,
            'boy_m': r3(satirlar[i][2] / PX_M + 2.0), 'en_m': en_m}


def bordur_no(katalog):
    try:
        return int(str(katalog).rsplit('-', 1)[1])
    except (IndexError, ValueError):
        return None


def donati_ad(katalog):
    parca = str(katalog).lower().replace('_', '-').split('-')
    for anahtar, ad in DONATI.items():
        if anahtar in parca:
            return ad
    return 'PROP_' + str(katalog)


def main():
    ap = argparse.ArgumentParser(description='map_layout.json çıkarıcı')
    ap.add_argument('--ulke', default='TR')
    ap.add_argument('--bolge', type=int, default=1)
    ap.add_argument('--x0', type=float, default=0.0)
    ap.add_argument('--x1', type=float, default=1560.0)
    ap.add_argument('--cikis', default='map_layout.json')
    ap.add_argument('--kok', default=os.path.normpath(os.path.join(
        os.path.dirname(os.path.abspath(__file__)), '..', '..')))
    a = ap.parse_args()
    u, x0, x1 = a.ulke, a.x0, a.x1
    duzen = os.path.join(a.kok, 'gorsel', 'harita-duzen')
    durum = oku(os.path.join(duzen, u + '-durum.json'))
    yama = oku(os.path.join(a.kok, 'www', 'harita-yama', 'tur-' + u + '.json'))
    pafta = oku(os.path.join(duzen, u + '-bordur-pafta-boy.json'))
    varsayilan = oku(os.path.join(duzen, u + '-varsayilan-boy.json'))
    dunya_w = float(durum.get('worldW', 7200))
    dunya_h = float(durum.get('worldH', 1000))
    sabit = durum.get('sabit', [])

    kopru_kaynak = [s for s in sabit if s.get('tur') == 'kopru']
    gecitler = [s for s in sabit if s.get('tur') == 'gecit']
    dogus_kaynak = [s for s in sabit if s.get('tur') == 'dogus']
    if kopru_kaynak:
        merkez_x = float(kopru_kaynak[0]['x'])
    elif gecitler:
        merkez_x = float(gecitler[0]['x'])
    else:
        merkez_x = (x0 + x1) / 2

    satirlar = nehir_cikar(os.path.join(duzen, u + '-harita.png'), dunya_w, dunya_h, merkez_x)
    nehir_ic = [s for s in satirlar if x0 <= s[0] < x1]
    nehir = {'nokta': [list(donustur(s[0], s[1], x0)) for s in nehir_ic],
             'genislik_m': [r3(s[2] / PX_M) for s in nehir_ic],
             'yatak_z': -0.4, 'su_z': -0.15}
    kopruler = [kopru_yap(k, satirlar, x0) for k in kopru_kaynak if x0 <= float(k['x']) < x1]

    dogus = [0.0, 0.0]
    if dogus_kaynak:
        ic = [d for d in dogus_kaynak if x0 <= float(d['x']) < x1] or dogus_kaynak
        dogus = list(donustur(ic[0]['x'], ic[0]['y'], x0))

    duvarlar, simgeler, proplar = [], [], []
    atlanan, eksik_pafta = 0, 0
    for e in yama.get('ekle', []):
        x = float(e.get('x', 0))
        if not (x0 <= x < x1):
            continue
        tur, kat = e.get('tur', ''), e.get('katalog', '')
        olcek = e.get('olcek')
        olcek = 1.0 if olcek is None else float(olcek)
        aci = e.get('aci')
        aci = 0.0 if aci is None else float(aci)
        X, Y = donustur(x, e.get('y', 0), x0)
        rot = r3(-aci)
        if tur == 'bordur':
            no = bordur_no(kat)
            if no in BORDUR_DUVAR:
                ad = BORDUR_DUVAR[no]
                if kat not in pafta:
                    eksik_pafta += 1
                boy = float(pafta.get(kat, 96))
                duvarlar.append({'ad': ad, 'katalog': kat, 'X': X, 'Y': Y, 'rot': rot,
                                 'boy_m': r3(boy * olcek / PX_M),
                                 'yukseklik_m': 2.2 if ad == 'MOD_Gate_Post' else 1.4,
                                 'kalinlik_m': 0.35})
            elif no in BORDUR_PROP:
                proplar.append({'ad': BORDUR_PROP[no], 'katalog': kat, 'X': X, 'Y': Y,
                                'rot': rot, 'olcek': r3(olcek)})
            else:
                atlanan += 1
        elif tur == 'yapi':
            ad, hedef = YAPI.get(kat, ('LM_' + str(kat), 6.0))
            w, h = varsayilan.get('yapi|' + str(kat), [48, 48])
            simgeler.append({'ad': ad, 'katalog': kat, 'X': X, 'Y': Y, 'rot': rot,
                             'taban_m': [r3(w * olcek / PX_M), r3(h * olcek / PX_M)],
                             'hedef_yukseklik_m': hedef})
        elif tur in ('sembol', 'obje3b', 'duvar'):
            proplar.append({'ad': 'PROP_' + str(kat).replace('-', '_'), 'katalog': kat,
                            'X': X, 'Y': Y, 'rot': rot, 'olcek': r3(olcek)})
        elif tur == 'donati':
            proplar.append({'ad': donati_ad(kat), 'katalog': kat, 'X': X, 'Y': Y,
                            'rot': rot, 'olcek': r3(olcek)})
        else:
            atlanan += 1

    cikti = {'surum': 1, 'ulke': u, 'bolge': a.bolge, 'px_m': round(PX_M, 3),
             'kaynak_px': [x0, x1],
             'zemin': {'x0': 0.0, 'x1': r3((x1 - x0) / PX_M), 'y0': r3(-dunya_h / PX_M), 'y1': 0.0},
             'nehir': nehir, 'kopruler': kopruler, 'duvarlar': duvarlar,
             'simgeler': simgeler, 'proplar': proplar, 'dogus': dogus}
    with open(a.cikis, 'w', encoding='utf-8') as f:
        json.dump(cikti, f, ensure_ascii=False, indent=1)

    # Özet
    print('Yazıldı:', a.cikis)
    print('  nehir noktası :', len(nehir['nokta']))
    print('  köprü         :', len(kopruler))
    print('  geçit         :', len(gecitler))
    print('  duvar         :', len(duvarlar))
    print('  simge         :', len(simgeler))
    print('  prop          :', len(proplar))
    print('  atlanan öğe   :', atlanan)
    print('  eksik pafta   :', eksik_pafta)
    print('  doğuş         :', dogus)


if __name__ == '__main__':
    main()
