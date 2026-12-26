#!/usr/bin/env python3
# CIM1 (kullanıcı: "gizlenilebilir çimleri her memlekete özgü olarak yeniden ürettir içine girdiği zaman karakter siluet şeklinde
# otların arasında kimisi önünde kimisi arkasında olacak şekilde"): Dünya Turu'nda saklanılan çalının yerine her ülkeye özgü sık
# çim/ot kümesi resimleri için ChatGPT/Codex istem dosyası (gorsel/CHATGPT-ISTEMI-CIM.md) üretir. Düzen kutlama_istem_uret.py ile
# aynı: pafta başına 6 ülke (3 sütun × 2 satır, beyaz aralıklı kare hücreler); 51 ülke = CM01-CM09 (son pafta 3 ülke, 3 × 1).
# Ülke kodları ve sırası kutlama_istem_uret.py SAHNE ile aynı. Resmi ChatGPT çizer; kod yalnız keser (araclar/cim_kes.py).
# Üretim: CODEX_ISTEM=CHATGPT-ISTEMI-CIM.md CODEX_CIKIS=gorsel/hamcim python3 araclar/codex_gorsel.py CM01 ...
# Kesim: python3 araclar/cim_kes.py CM01 ...
import os
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
CIM = [
 ('TR', 'Turkey', 'golden steppe wheat and feather grass'),
 ('UA', 'Ukraine', 'tall golden wheat ears mixed with broad green meadow grass'),
 ('PL', 'Poland', 'tall meadow grass with wild oats and slim reeds'),
 ('DE', 'Germany', 'lush meadow grass with tall foxtail grass and young ferns'),
 ('GB', 'United Kingdom', 'tall bracken fern and heather tufts'),
 ('FR', 'France', 'tall wild oats and wheatgrass with a few small lavender sprigs'),
 ('IT', 'Italy', 'tall Mediterranean giant cane reeds and feathery wild fennel fronds'),
 ('ES', 'Spain', 'esparto grass tufts and tall dry reeds'),
 ('MA', 'Morocco', 'tall esparto grass and dwarf fan-palm fronds'),
 ('DZ', 'Algeria', 'tall desert drinn grass and esparto tufts'),
 ('CI', 'Ivory Coast', 'tall guinea grass and young banana leaves'),
 ('GH', 'Ghana', 'tall elephant grass and broad cocoyam leaves'),
 ('NG', 'Nigeria', 'tall guinea grass and hand-shaped cassava leaves'),
 ('CD', 'DR Congo', 'dense rainforest ferns and tall broad arrowroot leaves'),
 ('AO', 'Angola', 'tall golden savanna grass and spiky aloe-like leaves'),
 ('ZA', 'South Africa', 'fynbos restio reeds and tall reddish savanna grass'),
 ('MZ', 'Mozambique', 'tall coastal reeds and young palm fronds'),
 ('MG', 'Madagascar', 'dense wild grass with young fan-shaped traveller palm leaves'),
 ('TZ', 'Tanzania', 'tall red oat savanna grass'),
 ('UG', 'Uganda', 'tall papyrus and elephant grass'),
 ('KE', 'Kenya', 'savanna elephant grass'),
 ('ET', 'Ethiopia', 'tall highland tussock grass and broad false-banana leaves'),
 ('SD', 'Sudan', 'tall dry savanna grass and millet stalks'),
 ('EG', 'Egypt', 'papyrus reeds'),
 ('YE', 'Yemen', 'tall sorghum stalks and dry desert grass'),
 ('SA', 'Saudi Arabia', 'young date palm fronds and tall desert grass'),
 ('PS', 'Palestine', 'tall wild wheat and silvery sage-green grass'),
 ('IQ', 'Iraq', 'tall marsh reeds'),
 ('IR', 'Iran', 'tall golden wheat and wild rye'),
 ('UZ', 'Uzbekistan', 'tall reed grass and young cotton plants with leaves only'),
 ('AF', 'Afghanistan', 'tall wild wheat and feather grass'),
 ('PK', 'Pakistan', 'tall sugarcane and wheat stalks'),
 ('IN', 'India', 'sugarcane'),
 ('BD', 'Bangladesh', 'tall jute plants and rice paddy grass'),
 ('MM', 'Myanmar', 'tall elephant grass and young bamboo shoots'),
 ('TH', 'Thailand', 'tall rice plants and lemongrass'),
 ('MY', 'Malaysia', 'dense jungle ferns and tall lalang grass'),
 ('ID', 'Indonesia', 'tall lalang grass and banana leaves'),
 ('PH', 'Philippines', 'tall cogon grass and young banana leaves'),
 ('VN', 'Vietnam', 'tall rice plants and young bamboo'),
 ('CN', 'China', 'young bamboo and tall silver grass'),
 ('KR', 'South Korea', 'tall silver grass and reeds'),
 ('JP', 'Japan', 'bamboo grass and pampas'),
 ('RU', 'Russia', 'birch-meadow tall grass'),
 ('CA', 'Canada', 'tall prairie grass and wild rye'),
 ('US', 'United States', 'tall prairie bluestem grass and cattails'),
 ('MX', 'Mexico', 'tall corn stalks and spiky agave-like leaves'),
 ('CO', 'Colombia', 'glossy coffee-shrub leaves and tall wild cane'),
 ('PE', 'Peru', 'tall golden Andean ichu grass'),
 ('BR', 'Brazil', 'tropical ferns'),
 ('AR', 'Argentina', 'pampas grass'),
]
assert len(CIM) == 51 and len({k for k, _, _ in CIM}) == 51
BAS = '''# Hayalet Avcıları: Dünya Turu saklanma çimleri (CIM1) için ChatGPT / Codex istem paketi

Kullanıcı: "gizlenilebilir çimleri her memlekete özgü olarak yeniden ürettir; içine girdiği zaman karakter silüet şeklinde
otların arasında, kimisi önünde kimisi arkasında olacak şekilde". Bu dosyayı `araclar/cim_istem_uret.py` üretir (elle
düzenleme; betiği değiştir). Pafta başına 6 ülke, 3 sütun × 2 satır kare hücre; kesim `araclar/cim_kes.py` (beyaz zemin
kenarlardan saydam yapılır, her hücre `www/gorsel/cim-<KOD>.webp`). Oyun resmin tamamını avcının arkasına, alt %45'ini
önüne basar: alt kısımda öne kıvrılan kısa yapraklar olmalı.

'''
CERCEVE = ("in each cell ONE dense clump of tall hiding grass/plants typical of that country, seen from a 3/4 top-down game camera, "
           "about 70% of the cell wide and 75% tall, bottom of the clump flat and resting on the cell's lower third, blades taller in "
           "the back and shorter/curving in front, a few leaves overlapping; style: premium casual mobile game, soft cel shading, "
           "3 px dark outline #1a1030 around the whole clump and blades, light from top-left; NO ground, NO soil patch, NO shadow, "
           "NO animals, NO people, NO text, NO flowers bigger than a coin. The plants are everyday, culturally neutral and "
           "immediately recognizable; the same look and scale in every cell. Do not copy any existing game, film or brand.")
YER6 = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right']
YER3 = ['left', 'center', 'right']
out = [BAS]
for p in range(0, len(CIM), 6):
    grup = CIM[p:p + 6]; kod = f'CM{p // 6 + 1:02d}'; n = len(grup)
    yer = YER6 if n == 6 else YER3
    duzen = '3x2 (3 columns x 2 rows)' if n == 6 else f'{n}x1 ({n} columns x 1 row, vertically centered)'
    satir = '\n'.join(f'- Cell {i + 1} ({yer[i]}): {ad}: {s}.' for i, (k, ad, s) in enumerate(grup))
    out.append(f'### {kod}: {", ".join(k for k, _, _ in grup)}\n\n```\n'
               f'Sheet {kod}: ONE image 1536x1024, pure flat white #FFFFFF background (no gradient, no shadow on the background), '
               f'{n} equal SQUARE cells {duzen} separated by white gutters ~40 px (also a white margin around the outside), '
               f'no frames, no captions; {CERCEVE}\n{satir}\n```\n')
os.makedirs(f'{K}/gorsel', exist_ok=True)
open(f'{K}/gorsel/CHATGPT-ISTEMI-CIM.md', 'w', encoding='utf-8').write('\n'.join(out))
open(f'{K}/gorsel/cim-sira.txt', 'w').write('\n'.join(k for k, _, _ in CIM) + '\n')
print(len(CIM), 'ülke,', (len(CIM) + 5) // 6, 'pafta')
