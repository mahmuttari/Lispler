#!/usr/bin/env python3
# ULK1 (5 Aralık 2026): Dünya Turu'nda her ülkenin sonunda gösterilen kutlama kartının resimleri için ChatGPT/Codex istem dosyası
# (gorsel/CHATGPT-ISTEMI-KUTLAMA.md) üretir. Pafta başına 6 ülke (3 sütun × 2 satır, beyaz aralıklı kare kareler); 51 ülke = KT01-KT09.
# Üretim: CODEX_ISTEM=CHATGPT-ISTEMI-KUTLAMA.md CODEX_CIKIS=gorsel/hamkutlama python3 araclar/codex_gorsel.py KT01 ...
# Kesim: python3 araclar/kutlama_kes.py KT01 ...
import os
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SAHNE = [
 ('TR', 'Turkey', 'the fairy chimney rock towers of Cappadocia with colorful hot-air balloons rising at sunset, a bed of red, pink and yellow tulips, a small tray of tulip-shaped tea glasses'),
 ('UA', 'Ukraine', 'a golden sunflower field, a white thatched-roof cottage with a red-and-black embroidered towel on its fence, a basket of round loaves'),
 ('PL', 'Poland', 'a friendly cartoon green dragon on a castle hill, white storks in big nests on chimneys, colorful folk paper-cut garlands'),
 ('DE', 'Germany', 'a cuckoo-clock shaped house and a row of half-timbered houses, strings of plain decorated gingerbread hearts with NO writing, a pretzel stand'),
 ('GB', 'United Kingdom', 'red telephone boxes, a tall Gothic clock tower by a river, colorful triangle bunting across the street, a teapot with cups'),
 ('FR', 'France', 'the Eiffel Tower with fireworks, purple lavender fields, a basket of baguettes and croissants'),
 ('IT', 'Italy', 'the Colosseum, a gondola at a canal pier, a striped gelato cart'),
 ('ES', 'Spain', 'white La Mancha windmills on a hill, a Moorish courtyard fountain with stone lions, red and yellow hand fans'),
 ('MA', 'Morocco', 'the blue-painted stepped streets of Chefchaouen, a stall of glowing metal lanterns, a silver mint-tea pot with glasses'),
 ('DZ', 'Algeria', 'golden Sahara dunes, natural sandstone rock arches of Tassili, a camel with a colorful woven saddle blanket'),
 ('CI', 'Ivory Coast', 'a cocoa garden with yellow cocoa pods, a gentle elephant family, colorful wax-print fabric banners'),
 ('GH', 'Ghana', 'a rope canopy bridge high in a rainforest, a loom weaving bright kente cloth, kente-pattern bunting'),
 ('NG', 'Nigeria', 'the huge Zuma monolith rock, hourglass talking drums, colorful ankara-print fabric streamers'),
 ('CD', 'DR Congo', 'a striped okapi in a lush rainforest, long wooden pirogue canoes on a wide brown river'),
 ('AO', 'Angola', 'the wide Kalandula waterfall, a strange welwitschia desert plant, a rainbow in the mist'),
 ('ZA', 'South Africa', 'flat-topped Table Mountain over the sea, a group of African penguins on a beach'),
 ('MZ', 'Mozambique', 'white-sailed dhow boats on turquoise water, cashew trees with cashew apples, a palm beach'),
 ('MG', 'Madagascar', 'the Avenue of giant Baobab trees at sunset, ring-tailed lemurs'),
 ('TZ', 'Tanzania', 'snow-capped Mount Kilimanjaro over the savanna, an ornately carved wooden Zanzibar door'),
 ('UG', 'Uganda', 'gentle mountain gorillas in green misty hills, the powerful Murchison waterfall'),
 ('KE', 'Kenya', 'giraffes beside flat-topped acacia trees, a lake full of pink flamingos'),
 ('ET', 'Ethiopia', 'tall carved Aksum stone stelae, gelada monkeys on green highlands, a round clay coffee pot with small cups'),
 ('SD', 'Sudan', 'the steep little Meroe pyramids in the desert, a lively camel market'),
 ('EG', 'Egypt', 'the Giza pyramids and the Sphinx, white-sailed feluccas on the Nile'),
 ('YE', 'Yemen', 'umbrella-shaped dragon blood trees of Socotra, tall mud-brick tower houses with white decorated windows'),
 ('SA', 'Saudi Arabia', 'a lush date palm garden, the Elephant Rock of AlUla in the desert'),
 ('PS', 'Palestine', 'a silvery olive grove, an ancient Tree of Life floor mosaic with gazelles, a basket of olives'),
 ('IQ', 'Iraq', 'arched reed mudhif houses on marsh water, old houses with carved wooden shanashil balconies'),
 ('IR', 'Iran', 'the many-arched Si-o-se Pol bridge over a river, the windcatcher towers of Yazd'),
 ('UZ', 'Uzbekistan', 'a Silk Road camel caravan, a market stall piled with golden melons, blue-and-white patterned ceramic plates'),
 ('AF', 'Afghanistan', 'many colorful kites flying over a green hill, a pomegranate orchard with open fruit'),
 ('PK', 'Pakistan', 'trucks covered in bright folk truck art, a blossoming Hunza apricot orchard below snowy peaks'),
 ('IN', 'India', 'the pink honeycomb palace facade of Hawa Mahal, a lotus pond with peacocks, colorful kites'),
 ('BD', 'Bangladesh', 'cycle rickshaws painted with bright folk art, a Bengal tiger in mangrove forest'),
 ('MM', 'Myanmar', 'Inle Lake fishermen rowing with one leg, bright hand-painted paper parasols'),
 ('TH', 'Thailand', 'a floating market of boats full of fruit, a colorful tuk-tuk'),
 ('MY', 'Malaysia', 'the Petronas Twin Towers at dusk, a giant red Rafflesia flower in the jungle'),
 ('ID', 'Indonesia', 'green stepped rice terraces, a friendly cartoon Komodo dragon'),
 ('PH', 'Philippines', 'the round Chocolate Hills, a colorful chrome jeepney'),
 ('VN', 'Vietnam', 'limestone islands of Ha Long Bay, glowing silk lanterns of Hoi An'),
 ('CN', 'China', 'pandas munching bamboo, a festive dragon dance puppet carried by happy ghosts, red paper lanterns'),
 ('KR', 'South Korea', 'curved-roof hanok houses, rows of big clay kimchi jars, colorful paper lanterns'),
 ('JP', 'Japan', 'blooming cherry trees in front of Mount Fuji, a small food stall with skewers'),
 ('RU', 'Russia', 'a row of matryoshka dolls, a carved wooden izba cottage in snow-dusted birch trees'),
 ('CA', 'Canada', 'a red maple forest with a syrup bucket on a tree, a beaver dam on a lake'),
 ('US', 'United States', 'the Statue of Liberty in front of a red-rock canyon, a picnic with a pie'),
 ('MX', 'Mexico', 'a market street strung with colorful cut-paper papel picado banners with NO letters, a pond with a smiling pink axolotl'),
 ('CO', 'Colombia', 'very tall Cocora wax palms in a green valley, colorful colonial houses with flower balconies'),
 ('PE', 'Peru', 'the Machu Picchu terraces in the mountains, fluffy llamas with colorful tassels'),
 ('BR', 'Brazil', 'Sugarloaf Mountain over a bay, toucans and red macaws, bright carnival feathers and streamers'),
 ('AR', 'Argentina', 'the blue Perito Moreno glacier, the brightly painted houses of Caminito'),
]
BAS = '''# Hayalet Avcıları: Dünya Turu ülke kutlama kartları (ULK1) için ChatGPT / Codex istem paketi

Hazırlandı: 5 Aralık 2026. Kullanıcı: "her ülke sonunda o ülkeye özel bir kutlama görseli de olsun; havai fişeğin hemen
sonrasında bir cümle bravo". Bu dosyayı `araclar/kutlama_istem_uret.py` üretir (elle düzenleme; betiği değiştir).
Pafta başına 6 ülke, 3 sütun × 2 satır kare kare; kesim `araclar/kutlama_kes.py` (her kare `www/gorsel/kutlama-<KOD>.webp`).
İçerik kuralı: yazı, harf, rakam, bayrak, sınır, dinî simge ya da yapı yok; avcı karakter çizilmez (oyuncunun avcısı değişir),
sahneyi oyunun sevimli hayaletleri kutlar.

'''
STIL = ('STYLE: stylized 3D render like a premium casual mobile game, smooth vinyl-toy / soft clay materials, soft lighting, '
        'rounded forms, saturated harmonious colors, the same look in every panel. In EVERY panel 3 or 4 cute white sheet ghosts '
        'with big dark eyes and happy open smiles (never scary) celebrate: cheering with raised arms, dancing, tossing confetti; '
        'soft colorful fireworks and confetti in a warm evening sky. Each panel is a joyful postcard-like celebration scene of '
        'one country, using only the listed iconic elements, readable at small size, main subject centered. '
        'STRICT: no text, letters, numbers, logos, flags, maps, borders, religious buildings or religious symbols, no people, '
        'no watermarks. Do not copy any existing game, film or brand.')
out = [BAS]
for p in range(0, len(SAHNE), 6):
    grup = SAHNE[p:p + 6]; kod = f'KT{p // 6 + 1:02d}'
    yer = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right']
    satir = '\n'.join(f'- Panel {i + 1} ({yer[i]}): {ad}: {s}.' for i, (k, ad, s) in enumerate(grup))
    out.append(f'### {kod}: {", ".join(k for k, _, _ in grup)}\n\nEkler: `www/gorsel/an-hikaye-hayalet-1.webp`, `www/gorsel/ulke-TR-1.webp`\n\n```\n'
               f'Sheet {kod}: ONE image, 1536x1024 landscape, pure white (#FFFFFF) background, containing exactly {len(grup)} SQUARE '
               f'illustration panels of equal size arranged in a grid of {'3 columns x 2 rows' if len(grup) == 6 else f'{len(grup)} columns x 1 row, vertically centered'}, separated by clean white gutters about 40 px wide '
               f'(also a white margin around the outside). Panels have square corners, no frames, no captions.\n{STIL}\n{satir}\n```\n')
open(f'{K}/gorsel/CHATGPT-ISTEMI-KUTLAMA.md', 'w', encoding='utf-8').write('\n'.join(out))
open(f'{K}/gorsel/kutlama-sira.txt', 'w').write('\n'.join(k for k, _, _ in SAHNE) + '\n')
print(len(SAHNE), 'ülke,', (len(SAHNE) + 5) // 6, 'pafta')
