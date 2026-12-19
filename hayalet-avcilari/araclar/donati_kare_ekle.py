#!/usr/bin/env python3
# DON4: Blender kare dizilerini (www/gorsel/donati-<kod>-<n>-parca-k<i>.webp) www/gorsel/liste.js → GORSEL_LISTESI'ne ekler.
# gorsel_kes.py'nin yazım yöntemiyle aynı (json.dumps indent=0, sort_keys); yalnız EKLER, hiçbir girdiyi silmez ya da değiştirmez.
# Kare sayısı donati_veri.EKS ile uyuşmalıdır. Kullanım: python3 araclar/donati_kare_ekle.py
import glob, json, os, re, sys

KOK = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import donati_veri as dv

GORSEL = os.path.join(KOK, 'www', 'gorsel')
LISTE = os.path.join(GORSEL, 'liste.js')


def main():
    from PIL import Image
    metin = open(LISTE, encoding='utf-8').read()
    m = re.search(r'^const GORSEL_LISTESI = (\{.*\});$', metin, re.M)
    liste = json.loads(m.group(1))
    eski = dict(liste)
    for (kod, n), (kare, _sim) in sorted(dv.EKS.items()):
        for i in range(kare):
            k = f'donati-{kod.lower()}-{n}-parca-k{i}'
            yol = os.path.join(GORSEL, k + '.webp')
            if not os.path.exists(yol):
                sys.exit(f'eksik kare: {yol}')
            w, h = Image.open(yol).size
            pw, ph = liste[f'donati-{kod.lower()}-{n}-parca']
            if (w, h) != (pw, ph):
                sys.exit(f'{k}: {w}x{h}, parça {pw}x{ph} olmalı')
            liste[k] = [w, h]
        fazla = [f for f in glob.glob(os.path.join(GORSEL, f'donati-{kod.lower()}-{n}-parca-k*.webp')) if int(f.rsplit('-k', 1)[1][:-5]) >= kare]
        if fazla:
            sys.exit(f'{kod}-{n}: kare sayısından fazla dosya: {fazla}')
    assert all(liste[k] == v for k, v in eski.items()), 'mevcut girdi değişti'
    yeni = 'const GORSEL_LISTESI = ' + json.dumps(liste, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', ' ') + ';'
    if m.group(0) != 'const GORSEL_LISTESI = ' + json.dumps(eski, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', ' ') + ';':
        sys.exit('liste.js biçimi gorsel_kes.py çıktısıyla aynı değil: yeniden yazılmadı')
    open(LISTE, 'w', encoding='utf-8').write(metin.replace(m.group(0), yeni))
    print('eklenen:', len(liste) - len(eski))


if __name__ == '__main__':
    main()
