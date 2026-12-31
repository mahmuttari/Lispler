# SYR1: sembol sahne denetim raporlarından (gorsel/sembol-yer/XX-rapor.json) ChatGPT için yer düzeltme istemi yazar.
# Kod yer seçmez: çakışan sahneleri ve boşalan eski sembol yerlerini listeler, seçimi ChatGPT yapar.
# Kullanım: python araclar/sembol_yer_istem.py <cikis-istem.txt> [tur-no]
import glob
import json
import math
import os
import sys

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
YER = os.path.join(KOK, 'gorsel', 'sembol-yer')


def oku(ad):
    with open(os.path.join(YER, ad), encoding='utf-8') as f:
        return json.load(f)


yanit = json.loads(open(os.path.join(YER, 'yanit-1.txt'), encoding='utf-8').read())['ulkeler']
yerlesik = oku('yerlesik.json')
duzelt = oku('yer-duzelt.json') if os.path.exists(os.path.join(YER, 'yer-duzelt.json')) else {}
bloklar = []
for dosya in sorted(glob.glob(os.path.join(YER, '*-rapor.json'))):
    r = json.load(open(dosya, encoding='utf-8'))
    kod = r['ulke']
    if not r['bulgu'] and not r['red']:
        continue
    yd = duzelt.get(kod, {})
    kutu = r['sahneKutu']
    sorunlu = {}
    for b in r['bulgu']:
        en = min(kutu, key=lambda k: math.hypot(k['x'] - b['x'], (k['y'] + 60) - b['y']))
        sorunlu.setdefault(en['yer'], []).append(b.get('kural', '') + ': ' + (b.get('ad') or '') + ' ' + (b.get('ayrinti') or ''))
    for b in r['red']:
        yer = (b.get('not') or '').split(' ')[0]
        sorunlu.setdefault(yer, []).append('red (' + b.get('neden', '') + '): ' + b.get('k', ''))
    sahne = {s['yer']: s for s in yanit[kod]}
    def yerAd(y):
        v = yd.get(y, y)
        return v if isinstance(v, str) else v.get('yer', y)
    kullanilan = {yerAd(s['yer']) for s in yanit[kod]}
    satir = [kod + ':']
    for yer, nedenler in sorunlu.items():
        s = sahne.get(yer)
        if not s:
            continue
        k = next(q for q in kutu if q['yer'] == yer)
        icerik = ', '.join(o['k'] + '(' + o['uzerinde'] + ',' + str(o['boy']) + 'px)' for o in s['ogeler'])
        satir.append(f"  SORUNLU sahne {yer} [şu an {json.dumps(yd.get(yer, yer), ensure_ascii=False)} yerinde @{k['x']},{k['y'] + 60}; genişlik {k['w']} px; taşıyıcı {'+'.join(s['tasiyicilar']) or 'yok'}; öğeler {icerik}]")
        for n in sorted(set(nedenler)):
            satir.append('    - ' + n)
    bos = [o for o in yerlesik[kod] if o['k'].replace('semb-', '') not in kullanilan]
    gorulen = set()
    serbest = []
    for o in bos:
        kk = o['k'].replace('semb-', '')
        if kk in gorulen:
            continue
        gorulen.add(kk)
        serbest.append(f"{kk}@{o['x']},{o['y']}")
    satir.append('  Boş eski yerler: ' + ('; '.join(serbest) if serbest else 'yok'))
    bloklar.append('\n'.join(satir))

istem = """Bir çocuk oyununun (2B, tepeden eğik bakış) haritalarında kültürel sembol sahneleri var. Her sahne bir "yer"e kurulur:
o yer, haritada eskiden duran bir sembolün konumudur (orası daha önce yol/su denetiminden geçmiş boş bir yerdir).
Aşağıdaki ülkelerde bazı sahneler çakışıyor:
- gecit-yakin: sahne, bölgeler arası kuleli geçit duvarına çok yakın (duvar sahnenin önüne biniyor),
- ortusme/kesisen: sahne bir ağaç, kuş yuvası, yapı ya da süs nesnesinin üstüne biniyor,
- yolda: sahnenin tabanı ana yolun üstünde,
- red (gecit): öğe geçit bandına düştüğü için konamadı.
Her SORUNLU sahne için çözüm seç:
 a) aynı ülkenin "Boş eski yerler" listesinden bir kimlik (her boş yer en çok bir sahneye) → değer "PL-06";
 b) ya da bir yerden kaydırma → değer {"yer":"PL-03","dx":-180,"dy":0} (yer: sahnenin şu anki ya da boş bir eski yer;
    dx/dy en çok 300 px). Geçit bandı x aralığı verildiyse sahnenin tamamı bandın 60 px dışında kalmalı (sahnenin yarı
    genişliğini hesaba kat). Örtüşülen nesnenin konumu "@x,y" olarak verildi; ondan sahne genişliğinin yarısı + 60 px uzaklaş.
    Harita sınırları içinde kal (y en az 120).
Yalnız JSON yaz, başka metin yazma. Biçim: {"PL":{"PL-03":"PL-06"},"TR":{"TR-04":{"yer":"TR-04","dx":150,"dy":0}}}
(anahtar: sorunlu sahnenin adı).

""" + '\n'.join(bloklar) + '\n'
cikis = sys.argv[1]
with open(cikis, 'w', encoding='utf-8') as f:
    f.write(istem)
print(len(bloklar), 'ülke,', len(istem), 'karakter ->', cikis)
