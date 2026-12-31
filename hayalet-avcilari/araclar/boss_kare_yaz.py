#!/usr/bin/env python3
"""boss_kare.mjs'in ürettiği 8x3 boss karelerini tek WebP sayfasında birleştirir,
önizleme PNG'si üretir, araclar/boss3d-veri.json ve www/boss-3d-veri.js dosyalarını günceller.

Kullanım (boss_kare.mjs çağırır): python -I araclar/boss_kare_yaz.py <girdi json>
Bu bir render'dır: kodla ya da elle çizim YAPILMAZ; yalnız yerleştirilir.
"""
import json, os, sys
from PIL import Image, ImageDraw

KOK_VARSAYILAN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def main():
    girdi_yol = sys.argv[1]
    with open(girdi_yol, encoding='utf-8') as f:
        girdi = json.load(f)

    kok = girdi.get('kok') or KOK_VARSAYILAN
    gorsel = os.path.join(kok, 'www', 'gorsel')
    araclar = os.path.join(kok, 'araclar')
    www = os.path.join(kok, 'www')

    kareler = girdi['kareler']
    satirlar = girdi['satirlar']
    hucre = int(girdi['hucre'])
    kod = girdi['kod']
    capaX = girdi['capaX']
    capaY = girdi['capaY']
    boy = girdi['boy']
    en = girdi['en']
    yukselim = girdi['yukselim']
    onizle = girdi.get('onizle')
    onizle_hedef = girdi.get('onizleHedef')

    # Sayfa: 8 sütun × satır sayısı (B3Y1: 5 ifade)
    sayfa_w = 8 * hucre
    sayfa_h = len(satirlar) * hucre
    sayfa = Image.new('RGBA', (sayfa_w, sayfa_h), (0, 0, 0, 0))

    for satir_i, satir_adi in enumerate(satirlar):
        yollar = kareler[satir_adi]
        if len(yollar) != 8:
            raise SystemExit('satir %s: 8 kare bekleniyor, %d var' % (satir_adi, len(yollar)))
        for sutun_i, yol in enumerate(yollar):
            im = Image.open(yol).convert('RGBA')
            if im.width != hucre or im.height != hucre:
                raise SystemExit('%s: %dx%d, beklenen %dx%d' % (yol, im.width, im.height, hucre, hucre))
            sayfa.alpha_composite(im, (sutun_i * hucre, satir_i * hucre))

    # YUZ3B: --cikis verildiyse webp o dizine yazılır, veri dosyalarına dokunulmaz (pilot / karşılaştırma)
    cikis = girdi.get('cikis')
    if cikis:
        os.makedirs(cikis, exist_ok=True)
        webp_yol = os.path.join(cikis, 'boss3d-%s.webp' % kod)
    else:
        webp_yol = os.path.join(gorsel, 'boss3d-%s.webp' % kod)
    sayfa.save(webp_yol, 'WEBP', quality=90, method=6)

    # Önizleme: gri zemin + hücre çizgileri
    if onizle_hedef:
        zemin = Image.new('RGBA', (sayfa_w, sayfa_h), (0x7f, 0x7f, 0x7f, 255))
        zemin.alpha_composite(sayfa)
        ciz = ImageDraw.Draw(zemin)
        for x in range(0, sayfa_w + 1, hucre):
            ciz.line([(x, 0), (x, sayfa_h)], fill=(0x55, 0x55, 0x55, 255), width=1)
        for y in range(0, sayfa_h + 1, hucre):
            ciz.line([(0, y), (sayfa_w, y)], fill=(0x55, 0x55, 0x55, 255), width=1)
        zemin.save(onizle_hedef, 'PNG')

    if cikis:
        print('%s %.1f KB' % (webp_yol, os.path.getsize(webp_yol) / 1024.0))
        print('cikis: veri dosyalari degismedi')
        return

    # Veri dosyası
    veri_yol = os.path.join(araclar, 'boss3d-veri.json')
    if os.path.exists(veri_yol):
        with open(veri_yol, encoding='utf-8') as f:
            veri = json.load(f)
    else:
        veri = {}

    veri[kod] = {
        'hucre': hucre,
        'yon': 8,
        'satir': satirlar,
        'capaX': round(capaX, 1),
        'capaY': round(capaY, 1),
        'boy': round(boy, 1),
        'en': round(en, 1),
        'yukselim': yukselim,
    }
    yuz = girdi.get('yuz')
    if yuz:
        veri[kod]['yuz'] = {
            'bulundu': bool(yuz.get('bulundu')),
            'gozSol': [round(float(yuz['gozSol'][0]), 1), round(float(yuz['gozSol'][1]), 1)],
            'gozSag': [round(float(yuz['gozSag'][0]), 1), round(float(yuz['gozSag'][1]), 1)],
            'agiz': bool(yuz.get('agiz')),
        }

    with open(veri_yol, 'w', encoding='utf-8', newline='\n') as f:
        f.write(json.dumps(veri, sort_keys=True, indent=2, ensure_ascii=False) + '\n')

    # www/boss-3d-veri.js
    js_yol = os.path.join(www, 'boss-3d-veri.js')
    js_metin = (
        '// Hayalet Avcıları BMD1: boss 3B sayfa verisi (araclar/boss_kare.mjs üretir; elle düzenleme)\n'
        'window.BOSS3D = '
        + json.dumps(veri, sort_keys=True, indent=2, ensure_ascii=False)
        + ';\n'
    )
    with open(js_yol, 'w', encoding='utf-8', newline='\n') as f:
        f.write(js_metin)

    boyut_kb = os.path.getsize(webp_yol) / 1024.0
    print('%s %.1f KB' % (webp_yol, boyut_kb))
    print('veri: %d kod' % len(veri))


main()
