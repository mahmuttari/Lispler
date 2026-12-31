#!/usr/bin/env python3
"""tak_kare.mjs'in ürettiği üç PNG'yi (tum, arka, on) işler: aynı kutuyla kırpar, ölçekler,
arka ve on'u www/gorsel/<onek>-arka.webp ve <onek>-on.webp yapar, liste.js'i günceller ve
çapaları araclar/<onek>-kare.json'a yazar.

Kullanım (tak_kare.mjs çağırır): python3 araclar/tak_kare_yaz.py <girdi json>
Bu bir Meshy modelinin render'ıdır: kodla ya da elle çizim YAPILMAZ; yalnız kırpılır, ölçeklenir.
"""
import json, os, re, sys
from PIL import Image, ImageDraw

KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
GORSEL = os.path.join(KOK, 'www', 'gorsel')
ARACLAR = os.path.join(KOK, 'araclar')


def main():
    girdi_yol = sys.argv[1]
    with open(girdi_yol, encoding='utf-8') as f:
        girdi = json.load(f)

    onek = girdi['onek']
    hedef_yukseklik = int(girdi['yukseklik'])
    yuz_aci = girdi['yuzAci']
    aci = girdi['aci']
    capa = girdi['capa']
    onizle = girdi.get('onizle')

    # tum PNG'nin alfa > 8 piksellerinin sınır kutusu
    tum = Image.open(girdi['tum']).convert('RGBA')
    alfa = tum.getchannel('A')
    maske = alfa.point(lambda a: 255 if a > 8 else 0)
    kutu = maske.getbbox()
    if kutu is None:
        kutu = (0, 0, tum.width, tum.height)
    # Her yana 2 px pay (tuval dışına taşırma)
    kutu_x0 = kutu[0] - 2
    kutu_y0 = kutu[1] - 2
    kutu_x1 = kutu[2] + 2
    kutu_y1 = kutu[3] + 2

    # AYNI kutuyla tum, arka ve on'u kırp (hizalı kalsınlar)
    def kirp(yol):
        im = Image.open(yol).convert('RGBA')
        return im.crop((kutu_x0, kutu_y0, kutu_x1, kutu_y1))

    tum_k = kirp(girdi['tum'])
    arka_k = kirp(girdi['arka'])
    on_k = kirp(girdi['on'])

    # Ölçek = yukseklik / kırpılmış yükseklik
    olcek = hedef_yukseklik / tum_k.height
    yeni_w = max(1, round(tum_k.width * olcek))
    yeni_h = max(1, round(tum_k.height * olcek))

    tum_o = tum_k.resize((yeni_w, yeni_h), Image.LANCZOS)
    arka_o = arka_k.resize((yeni_w, yeni_h), Image.LANCZOS)
    on_o = on_k.resize((yeni_w, yeni_h), Image.LANCZOS)

    # arka ve on'u WebP olarak kaydet; tum KAYDEDİLMEZ
    arka_anahtar = onek + '-arka'
    on_anahtar = onek + '-on'
    arka_o.save(os.path.join(GORSEL, arka_anahtar + '.webp'), 'WEBP', quality=88, method=6)
    on_o.save(os.path.join(GORSEL, on_anahtar + '.webp'), 'WEBP', quality=88, method=6)

    # liste.js güncelle (esya_kare_yaz.py ile birebir aynı yol)
    liste_yol = os.path.join(GORSEL, 'liste.js')
    metin = open(liste_yol, encoding='utf-8').read()
    m = re.search(r'const GORSEL_LISTESI = (\{.*?\});\n', metin, re.S)
    assert m, 'liste.js GORSEL_LISTESI yok'
    liste = json.loads(m.group(1))
    liste[arka_anahtar] = [yeni_w, yeni_h]
    liste[on_anahtar] = [yeni_w, yeni_h]
    yeni_liste = json.dumps(liste, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', ' ')
    metin = metin[:m.start(1)] + yeni_liste + metin[m.end(1):]
    open(liste_yol, 'w', encoding='utf-8', newline='').write(metin)

    # Çapaları dönüştür
    def donustur(nokta):
        return [round((nokta[0] - kutu_x0) * olcek, 1), round((nokta[1] - kutu_y0) * olcek, 1)]

    def ayak_donustur(ayak):
        return {
            'taban': donustur(ayak['taban']),
            'r': round(ayak['r'] * olcek, 1),
            'ry': round(ayak['ry'] * olcek, 1),
        }

    sonuc = {
        'kaynak': 'Meshy modeli render\'ı (tak_kare.mjs)',
        'yuzAci': yuz_aci,
        'aci': aci,
        'genislik': yeni_w,
        'yukseklik': yeni_h,
        'merkez': donustur(capa['merkez']),
        'arka': ayak_donustur(capa['arka']),
        'on': ayak_donustur(capa['on']),
    }

    # araclar/<onek>-kare.json yaz
    kare_yol = os.path.join(ARACLAR, onek + '-kare.json')
    with open(kare_yol, 'w', encoding='utf-8', newline='') as f:
        f.write(json.dumps(sonuc, ensure_ascii=False, indent=1) + '\n')

    # Aynı JSON'u ekrana da yazdır
    print(json.dumps(sonuc, ensure_ascii=False, indent=1))

    # onizle: ölçeklenmiş tum'u gri zemin üstüne yapıştır, ayak tabanlarına kırmızı elips, merkeze yeşil nokta
    if onizle:
        zemin = Image.new('RGBA', (yeni_w, yeni_h), (0x7a, 0x8f, 0x6a, 255))
        zemin.alpha_composite(tum_o)
        ciz = ImageDraw.Draw(zemin)
        for ayak in (sonuc['arka'], sonuc['on']):
            tx, ty = ayak['taban']
            rx, ry = ayak['r'], ayak['ry']
            ciz.ellipse([tx - rx, ty - ry, tx + rx, ty + ry], outline=(255, 0, 0, 255), width=2)
        mx, my = sonuc['merkez']
        ciz.ellipse([mx - 3, my - 3, mx + 3, my + 3], fill=(0, 255, 0, 255))
        zemin.save(onizle, 'PNG')

    print('%s-arka.webp %dx%d' % (onek, yeni_w, yeni_h))
    print('%s-on.webp %dx%d' % (onek, yeni_w, yeni_h))


main()
