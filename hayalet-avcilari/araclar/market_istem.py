#!/usr/bin/env python3
# MRK2: oyun içi market binalarının (her ülkeye ve her klasik temaya özel, 57 bina) ChatGPT istem dosyasını üretir.
# Kullanıcı (7 Aralık 2026): "market yapılarını chatgpt ile her ülkeye özel üret markette silahlar bombalar vs görünür görkemli bir görünüm olsun".
#   python3 hayalet-avcilari/araclar/market_istem.py
# Çıktı: gorsel/CHATGPT-ISTEMI-MARKET.md (MK01-MK10, 3 x 2 pafta, saydam). Üretim:
#   CODEX_ISTEM=CHATGPT-ISTEMI-MARKET.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hammarket python3 araclar/codex_gorsel.py MK01
# Kesim: araclar/gorsel_kes.py --ek MK01 … (MARKET_PAFTALAR) → www/gorsel/pr-market-<anahtar>.webp
import os
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))

# (anahtar, ev ailesi (stil eki), Türkçe ad, mimari tarif — İngilizce). Sıra: 6 klasik tema, sonra Dünya Turu rotası.
M = [
 ('tema1', 'tema1', 'Mor Şato', 'a small enchanted castle armoury shop: mossy grey castle stones, a purple slate roof with a little turret and a purple pennant (plain, no emblem), iron lanterns'),
 ('tema2', 'tema2', 'Yeşil Orman', 'a forest trading post built from thick logs, with a giant red-and-white mushroom-cap roof, vines and glowing fireflies, wooden shutters'),
 ('tema3', 'tema3', 'Çöl', 'a desert bazaar shop of sand-coloured adobe with a blue dome, striped canvas awning, clay pots and a palm-wood counter'),
 ('tema4', 'tema4', 'Buz', 'an ice outpost shop made of glossy pale-blue ice blocks with a snowy roof, icicles, frosty windows glowing warm inside'),
 ('tema5', 'tema5', 'Bazalt', 'a volcanic forge shop of dark basalt stone with glowing orange lava cracks, a copper chimney puffing smoke, a heavy anvil by the door'),
 ('tema6', 'tema6', 'Uzay', 'a small space-station supply shop: white and teal metal panels, round portholes, a little satellite dish on the roof, glowing cyan light strips'),
 ('TR', 'KS', 'Türkiye', 'an Ottoman bazaar shop: cream stone arches, a small lead-grey dome, blue-and-turquoise Iznik-style tiles, a red-and-white striped awning, brass lanterns'),
 ('UA', 'K', 'Ukrayna', 'a whitewashed village shop with a thick golden thatched roof, red embroidered-pattern trim on the shutters, sunflowers by the walls'),
 ('PL', 'K', 'Polonya', 'a Kraków market-hall style shop: brick-red gables, cream arcades, a green copper roof, painted flower patterns'),
 ('DE', 'K', 'Almanya', 'a half-timbered shop: white plaster with dark brown timber beams, a steep red-tile roof, flower boxes, a small carved cuckoo-clock gable'),
 ('GB', 'K', 'Birleşik Krallık', 'a Victorian corner shop: dark green painted wooden shopfront, big bay windows, a grey slate roof with brick chimneys, hanging flower baskets'),
 ('FR', 'K', 'Fransa', 'a Parisian boutique: cream stone, wrought-iron balcony, a blue mansard roof, a red-and-white striped awning, lavender pots'),
 ('IT', 'K', 'İtalya', 'a Tuscan shop: warm ochre plaster, terracotta roof tiles, green shutters, a small arched loggia, lemon trees in pots'),
 ('ES', 'K', 'İspanya', 'an Andalusian shop: white walls, orange roof tiles, a horseshoe arch door, colourful hand-painted tiles, red flower pots on the balcony'),
 ('MA', 'KP', 'Fas', 'a Moroccan souk shop: terracotta walls, a pointed keyhole arch, green glazed roof tiles, zellige mosaic, hanging brass lanterns and rugs'),
 ('DZ', 'KP', 'Cezayir', 'a Casbah shop: white cubic walls, blue wooden doors and shutters, carved wooden balcony, mosaic tiles'),
 ('CI', 'SH', 'Fildişi Sahili', 'a West African market shop: ochre clay walls, a tall conical thatched roof, colourful kente-like woven cloth awning, carved wooden posts'),
 ('GH', 'SH', 'Gana', 'a Ghanaian market stall shop: red-earth walls, a thatched roof, bright kente-pattern cloth banners (pattern only), carved adinkra-style shapes in wood'),
 ('NG', 'SH', 'Nijerya', 'a Nigerian market shop: mud-brick walls with raised geometric relief patterns, a thatched roof, colourful patterned fabric awning'),
 ('CD', 'SV', 'Kongo DC', 'a rainforest market shop on low wooden stilts, a big palm-leaf roof, woven raffia walls with geometric patterns'),
 ('AO', 'SV', 'Angola', 'a coastal colonial-style shop: pastel pink plaster, white trim, a red tile roof, palm trees, wooden verandah'),
 ('ZA', 'SV', 'Güney Afrika', 'a Ndebele-painted shop: white walls covered in bold colourful geometric patterns, a thatched roof'),
 ('MZ', 'SV', 'Mozambik', 'a seaside shop of white coral stone with a palm-thatch roof, carved wooden door, turquoise shutters'),
 ('MG', 'SV', 'Madagaskar', 'a highland Malagasy shop: two-storey red brick with a wooden balcony on slender pillars, a steep thatched roof, baobab beside it'),
 ('TZ', 'SV', 'Tanzanya', 'a Zanzibar shop: white coral stone, a heavily carved brass-studded wooden door, a palm-thatch roof'),
 ('UG', 'SV', 'Uganda', 'a round Ugandan hut-shop with a big thatched cone roof, woven reed walls, banana plants around'),
 ('KE', 'SV', 'Kenya', 'a Swahili coast shop: white walls, a makuti palm-thatch roof, carved wooden door, bright beadwork-coloured trim'),
 ('ET', 'SV', 'Etiyopya', 'a round tukul shop with a tall thatched roof, painted mud walls with colourful bands, a woven basket display'),
 ('SD', 'KP', 'Sudan', 'a Nubian shop: painted mud-brick walls in pastel blue and yellow with white geometric patterns, a small dome'),
 ('EG', 'KP', 'Mısır', 'a Cairo bazaar shop: sandstone walls, a carved mashrabiya wooden window, a pointed arch, lotus-capital columns, brass lamps'),
 ('YE', 'KP', 'Yemen', 'a Sana\'a tower-house shop: brown mud brick with white gypsum frieze patterns, stained-glass arched windows'),
 ('SA', 'KP', 'Suudi Arabistan', 'a Najdi mud-brick shop: earth-coloured walls with triangular crenellations, carved wooden door, palm-trunk beams'),
 ('PS', 'KS', 'Filistin', 'an old-town stone shop: pale limestone arches, a small dome, olive trees in pots, embroidered tatreez-pattern cloth awning (pattern only)'),
 ('IQ', 'KS', 'Irak', 'a Baghdad souk shop: yellow brick walls, turquoise glazed tile bands, wooden shanasheel balcony, a pointed arch'),
 ('IR', 'KS', 'İran', 'a Persian bazaar shop: a pointed iwan arch covered in blue and turquoise tile mosaic, a small turquoise dome'),
 ('UZ', 'KS', 'Özbekistan', 'a Samarkand shop: sandy brick with a ribbed turquoise dome, blue majolica tile portal, carved wooden columns'),
 ('AF', 'KS', 'Afganistan', 'a mountain caravanserai shop: earthen walls, carved wooden pillars and door, a flat roof with colourful rugs hanging'),
 ('PK', 'GA', 'Pakistan', 'a Lahore bazaar shop: red sandstone with white marble trim, a little onion dome, truck-art style painted wooden panels'),
 ('IN', 'GA', 'Hindistan', 'a Rajasthani shop: pink sandstone, a small chhatri dome pavilion on the roof, jharokha carved windows, marigold garlands'),
 ('BD', 'GA', 'Bangladeş', 'a Bengali shop: terracotta brick with carved terracotta panels, a curved bangla roof, colourful rickshaw-art panels'),
 ('MM', 'GDA', 'Myanmar', 'a Burmese shop: teak wood with multi-tiered pointed roofs trimmed in gold, a small gilded spire'),
 ('TH', 'GDA', 'Tayland', 'a Thai shop: layered steep red-and-green roofs with golden chofa finials, white walls, gold trim'),
 ('MY', 'GDA', 'Malezya', 'a Malay house shop on stilts: dark wood, a tall steep roof with carved gable boards, woven panels'),
 ('ID', 'GDA', 'Endonezya', 'a Minangkabau-style shop with sweeping upward horn-shaped roof peaks, carved and painted wooden walls'),
 ('PH', 'GDA', 'Filipinler', 'a bahay kubo shop: bamboo walls on stilts, a steep nipa palm roof, capiz-shell windows'),
 ('VN', 'GDA', 'Vietnam', 'a Hoi An shop: mustard-yellow walls, dark wooden shutters, a curved tile roof, colourful silk lanterns'),
 ('CN', 'DA', 'Çin', 'a Chinese pavilion shop: red lacquered columns, a curved green-glazed tile roof with upturned eaves, red paper lanterns, golden trim'),
 ('KR', 'DA', 'Güney Kore', 'a hanok shop: wooden frame, white paper-screen windows, a gently curved dark tile roof, colourful dancheong painted eaves'),
 ('JP', 'DA', 'Japonya', 'a Japanese shop: dark wooden frame, a curved grey tile roof, sliding paper doors, a noren curtain (plain, no text), paper lanterns'),
 ('RU', 'K', 'Rusya', 'a Russian wooden shop: carved log walls with ornate white window frames, a small colourful onion dome on the roof'),
 ('CA', 'KA', 'Kanada', 'a log-cabin trading post: big logs, a green metal roof, red maple trees beside it, a stone chimney'),
 ('US', 'KA', 'ABD', 'an Old West general store: wooden false-front facade, a porch with posts and a hitching rail, barrels and crates'),
 ('MX', 'LA', 'Meksika', 'a colourful Mexican shop: bright pink and yellow walls, papel picado bunting (no letters), clay roof tiles, cactus pots'),
 ('CO', 'LA', 'Kolombiya', 'a Cartagena shop: bright blue and yellow colonial walls, a flowering bougainvillea balcony, wooden shutters'),
 ('PE', 'LA', 'Peru', 'an Andean shop: fitted Inca stone base walls, white upper walls, a red tile roof, woven colourful alpaca-wool awning'),
 ('BR', 'LA', 'Brezilya', 'a colourful Brazilian shop: candy-coloured colonial walls, a red tile roof, tropical plants, a striped awning'),
 ('AR', 'LA', 'Arjantin', 'a La Boca shop: walls of brightly painted corrugated metal in many colours, a balcony, tango-red trim'),
]
assert len(M) == 57 and len({m[0] for m in M}) == 57

ORTAK = '''STYLE FOR THIS SHEET: match the attached houses exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours, outline weight and
level of detail, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only, no real brands.

Sheet {kod}: SIX GRAND IN-GAME SHOP BUILDINGS (the "weapon and power-up market"), each in the style of one country or theme, for a cute
top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells: top row 1-2-3, bottom row 4-5-6), exactly ONE
building centred in each cell, at least 36 px clear margin in every cell, nothing crossing a cell border. No ground beyond a few small tufts
or paving stones at the foot, NO cast shadow (the game draws it), no text, no letters, no numbers, no signs with writing, no flags, no people.
Every shop: ONE single building about 400 px wide and 420 px tall standing on a flat base line, clearly GRANDER and richer than a small house
(a bigger facade, a decorated roof, warm golden light glowing from inside, a few small sparkles of gold around it). ONE wide open front
door in the LOWER MIDDLE of the front wall, facing the viewer, about 90 px wide and 120 px tall, warmly lit inside.
SHOW THE GOODS: on both sides of the door, open display counters and wall racks clearly showing the shop's wares: chunky colourful cartoon
toy BLASTERS and bubble guns hanging on the wall, round black cartoon BOMBS with little fuses stacked in a crate or basket, a small cartoon
rocket, glowing potion bottles, ammo crates and a little heap of gold coins. The wares must read as cute toy-like game items (like the
attached weapon and bomb icons), never realistic weapons. Friendly and inviting, nothing scary.
'''


def satir(i, m):
    return f'{"ABCDEF"[i]} (cell {i + 1}): {m[2]} — {m[3]}.'


def main():
    paftalar = [M[i:i + 6] for i in range(0, len(M), 6)]
    bas = ['# Hayalet Avcıları: oyun içi market binaları (MRK2, MK01–MK10)', '',
           'Hazırlandı: 7 Aralık 2026 (`araclar/market_istem.py` üretir; elle düzenleme). Kullanıcının isteği: *"market yapılarını chatgpt ile her',
           'ülkeye özel üret markette silahlar bombalar vs görünür görkemli bir görünüm olsun"*.', '',
           'Her 3. bölümdeki market (www/market.js) evin yerine bu binayla çizilir. 6 klasik tema + 51 ülke = 57 bina, 10 pafta (MK10\'da 3 bina).',
           'Kesim: `gorsel_kes.py --ek MK01 …` → `www/gorsel/pr-market-<anahtar>.webp` (en büyük kenar 320 px). Ham: `gorsel/hammarket/`.', '']
    for n, p in enumerate(paftalar, 1):
        kod = f'MK{n:02d}'
        aileler = []
        for m in p:
            if m[1] not in aileler: aileler.append(m[1])
        ekler = ', '.join(f'`www/gorsel/pr-ev-{a}-taban.webp`' for a in aileler[:5]) + \
            ', `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`, `www/gorsel/esya-bomba.webp`, `www/gorsel/esya-roket.webp`'
        bas += [f'### {kod}: marketler {n} — {", ".join(m[2] for m in p)} (saydam)', '',
                f'Ekler: {ekler}.', '',
                'Kesim: ' + ', '.join(f'{i + 1} `pr-market-{m[0]}`' for i, m in enumerate(p)) +
                (f'; {", ".join(str(i + 1) for i in range(len(p), 6))} boş.' if len(p) < 6 else '.'), '', '```',
                ORTAK.format(kod=kod).rstrip()]
        if len(p) < 6:
            bas[-1] = bas[-1].replace('SIX GRAND', f'{["", "ONE", "TWO", "THREE", "FOUR", "FIVE"][len(p)]} GRAND').replace(
                'exactly ONE\nbuilding centred in each cell', f'exactly ONE\nbuilding centred in each of cells 1-{len(p)}; cells {len(p) + 1}-6 stay EMPTY and fully transparent')
        bas += [satir(i, m) for i, m in enumerate(p)]
        bas += ['Keep each building in ITS OWN cell and draw all of them at the same scale.', '```', '']
    open(f'{K}/gorsel/CHATGPT-ISTEMI-MARKET.md', 'w', encoding='utf-8', newline='').write('\n'.join(bas))
    print(f'{len(paftalar)} pafta, {len(M)} bina → gorsel/CHATGPT-ISTEMI-MARKET.md')


if __name__ == '__main__':
    main()
