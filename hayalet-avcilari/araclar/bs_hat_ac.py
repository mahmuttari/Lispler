# BS5: ChatGPT düzenindeki bordür hatlarını parçalara açar, "boy" alanlarını ölçeğe çevirir.
# Kullanım: python araclar/bs_hat_ac.py <duzen.txt> <varsayilan-boy.json> <hepsini-sil.json> <cikis.json> <yol.json>
# (BS5, 13 Aralık 2026: ChatGPT'nin bordür hatlarını kit parçalarına açar; yol orta çizgisine 75 px'ten yakın parçayı düşürür)
import json, math, os, sys
from PIL import Image

KOK = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'www', 'gorsel') + '/'
duzen_yolu, boy_yolu, sil_yolu, cikis_yolu = sys.argv[1:5]
t = open(duzen_yolu, encoding='utf8').read()
d = json.loads(t[t.index('{'):t.rindex('}') + 1])
VARS = json.load(open(boy_yolu, encoding='utf8'))
KUTU = {'bordur': (96, 40), 'sembol': (96, 96), 'obje3b': (110, 110)}

def cizim(tur, katalog):
    """olcek 1'de çizilen (genişlik, yükseklik)."""
    if tur in KUTU:
        w, h = Image.open(KOK + katalog + '.webp').size
        bw, bh = KUTU[tur]
        s = min(bw / w, bh / h)
        return w * s, h * s
    v = VARS.get(f'{tur}|{katalog}')
    return tuple(v) if isinstance(v, list) else None

# kit parçalarının hedef boyları (en uzun kenar, px): gövde parçaları ortak ölçekte, örtüler ChatGPT tablosundan
KIT = {'bord-TR-11': 96, 'bord-TR-12': 95, 'bord-TR-13': 61, 'bord-TR-15': 95, 'bord-TR-16': 95, 'bord-TR-17': 82,
       'bord-TR-19': 91, 'bord-TR-14': 40, 'bord-TR-20': 48, 'bord-TR-18': 66}

def olcek(tur, katalog, boy):
    c = cizim(tur, katalog)
    if not c or not boy:
        return 1.0
    return max(0.4, min(2.5, boy / max(c)))

def uzunluk(k):
    """parçanın hat boyunca kapladığı uzunluk (px)."""
    w, h = cizim('bordur', k)
    return w * olcek('bordur', k, KIT[k])

def aci5(a):
    return int(round(a / 5.0)) * 5 % 360

ekle = []
govde, ortu = [], []
for hat in d.get('bordur_hatlari', []):
    P = [tuple(map(float, p)) for p in hat.get('noktalar', [])]
    if len(P) < 2:
        continue
    desen = [k for k in hat.get('desen') or ['bord-TR-11'] if k in KIT] or ['bord-TR-11']
    ek = hat.get('ek') if hat.get('ek') in KIT else 'bord-TR-20'
    di = 0
    ilk_aci = son_aci = 0
    for si in range(len(P) - 1):
        (x0, y0), (x1, y1) = P[si], P[si + 1]
        L = math.hypot(x1 - x0, y1 - y0)
        if L < 1:
            continue
        a = math.degrees(math.atan2(y1 - y0, x1 - x0))
        ux, uy = (x1 - x0) / L, (y1 - y0) / L
        if si == 0:
            ilk_aci = a
        son_aci = a
        # resim yönü: -90..90 arası (laleler ters dönmesin); parça simetrik
        ca = a if -90 < a <= 90 else a - 180
        s = 0.0
        while True:
            k = desen[di % len(desen)]
            l = uzunluk(k)
            if s + l > L + 2:
                kalan = L - s
                if kalan > 0.55 * uzunluk('bord-TR-13'):
                    k = 'bord-TR-13'; l = uzunluk(k)
                else:
                    break
            cx, cy = x0 + ux * (s + l / 2), y0 + uy * (s + l / 2)
            govde.append({'tur': 'bordur', 'katalog': k, 'x': round(cx), 'y': round(cy), 'olcek': round(olcek('bordur', k, KIT[k]), 3), 'aci': aci5(ca), 'ayna': False})
            s += l
            di += 1
            if s < L - 5:  # dikiş örtüsü
                ortu.append({'tur': 'bordur', 'katalog': ek, 'x': round(x0 + ux * s), 'y': round(y0 + uy * s), 'olcek': round(olcek('bordur', ek, KIT[ek]), 3), 'aci': aci5(ca), 'ayna': False})
            if k == 'bord-TR-13':
                break
        if si < len(P) - 2:  # dönüş: rozet
            ortu.append({'tur': 'bordur', 'katalog': 'bord-TR-14', 'x': round(x1), 'y': round(y1), 'olcek': round(olcek('bordur', 'bord-TR-14', 40), 3), 'aci': 0, 'ayna': False})
    # uçlar
    for uc, (px, py), a, ters in (('bas', P[0], ilk_aci, True), ('son', P[-1], son_aci, False)):
        k = hat.get(uc)
        if k == 'bord-TR-18':
            ortu.append({'tur': 'bordur', 'katalog': k, 'x': round(px), 'y': round(py), 'olcek': round(olcek('bordur', k, KIT[k]), 3), 'aci': 0, 'ayna': False})
        elif k == 'bord-TR-17':
            l = uzunluk(k); r = math.radians(a); sx = -1 if ters else 1
            cx, cy = px + sx * math.cos(r) * l / 2, py + sx * math.sin(r) * l / 2
            yon = a if not ters else a + 180
            ortu.append({'tur': 'bordur', 'katalog': k, 'x': round(cx), 'y': round(cy), 'olcek': round(olcek('bordur', k, KIT[k]), 3), 'aci': aci5(yon), 'ayna': False})
            ortu.append({'tur': 'bordur', 'katalog': ek, 'x': round(px), 'y': round(py), 'olcek': round(olcek('bordur', ek, KIT[ek]), 3), 'aci': aci5(a if -90 < a <= 90 else a - 180), 'ayna': False})

for e in d.get('ekle', []):
    if e.get('tur') == 'bordur':
        continue
    e2 = {k: v for k, v in e.items() if k != 'boy'}
    e2['olcek'] = round(olcek(e['tur'], e['katalog'], e.get('boy')), 3) if e.get('boy') else e.get('olcek', 1)
    ekle.append(e2)

import os
YOL = json.load(open(sys.argv[5]))
def yol_y(x):
    for (xa, ya), (xb, yb) in zip(YOL, YOL[1:]):
        if xa <= x <= xb: return ya + (yb - ya) * (x - xa) / (xb - xa)
    return YOL[0][1] if x < YOL[0][0] else YOL[-1][1]
once = len(govde) + len(ortu)
govde = [e for e in govde if abs(e['y'] - yol_y(e['x'])) >= 75]
ortu = [e for e in ortu if abs(e['y'] - yol_y(e['x'])) >= 75]
diger_once = len(ekle)
ekle = [e for e in ekle if e['tur'] in ('yuva','ev','sandik') or abs(e['y'] - yol_y(e['x'])) >= 70]
print('yol filtresi: bordur', once - len(govde) - len(ortu), 'diger', diger_once - len(ekle))
d['ekle'] = govde + ortu + ekle
d['sil'] = json.load(open(sil_yolu))
json.dump(d, open(cikis_yolu, 'w', encoding='utf8'), ensure_ascii=False)
print('hat', len(d.get('bordur_hatlari', [])), 'govde', len(govde), 'ortu', len(ortu), 'diger', len(ekle))
