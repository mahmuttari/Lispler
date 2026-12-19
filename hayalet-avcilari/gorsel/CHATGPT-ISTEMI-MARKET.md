# Hayalet Avcıları: oyun içi market binaları (MRK2, MK01–MK10)

Hazırlandı: 7 Aralık 2026 (`araclar/market_istem.py` üretir; elle düzenleme). Kullanıcının isteği: *"market yapılarını chatgpt ile her
ülkeye özel üret markette silahlar bombalar vs görünür görkemli bir görünüm olsun"*.

Her 3. bölümdeki market (www/market.js) evin yerine bu binayla çizilir. 6 klasik tema + 51 ülke = 57 bina, 10 pafta (MK10'da 3 bina).
Kesim: `gorsel_kes.py --ek MK01 …` → `www/gorsel/pr-market-<anahtar>.webp` (en büyük kenar 320 px). Ham: `gorsel/hammarket/`.

### MK01: marketler 1 — Mor Şato, Yeşil Orman, Çöl, Buz, Bazalt, Uzay (saydam)

Ekler: `www/gorsel/pr-ev-tema1-taban.webp`, `www/gorsel/pr-ev-tema2-taban.webp`, `www/gorsel/pr-ev-tema3-taban.webp`, `www/gorsel/pr-ev-tema4-taban.webp`, `www/gorsel/pr-ev-tema5-taban.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`, `www/gorsel/esya-bomba.webp`, `www/gorsel/esya-roket.webp`.

Kesim: 1 `pr-market-tema1`, 2 `pr-market-tema2`, 3 `pr-market-tema3`, 4 `pr-market-tema4`, 5 `pr-market-tema5`, 6 `pr-market-tema6`.

```
STYLE FOR THIS SHEET: match the attached houses exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours, outline weight and
level of detail, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only, no real brands.

Sheet MK01: SIX GRAND IN-GAME SHOP BUILDINGS (the "weapon and power-up market"), each in the style of one country or theme, for a cute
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
A (cell 1): Mor Şato — a small enchanted castle armoury shop: mossy grey castle stones, a purple slate roof with a little turret and a purple pennant (plain, no emblem), iron lanterns.
B (cell 2): Yeşil Orman — a forest trading post built from thick logs, with a giant red-and-white mushroom-cap roof, vines and glowing fireflies, wooden shutters.
C (cell 3): Çöl — a desert bazaar shop of sand-coloured adobe with a blue dome, striped canvas awning, clay pots and a palm-wood counter.
D (cell 4): Buz — an ice outpost shop made of glossy pale-blue ice blocks with a snowy roof, icicles, frosty windows glowing warm inside.
E (cell 5): Bazalt — a volcanic forge shop of dark basalt stone with glowing orange lava cracks, a copper chimney puffing smoke, a heavy anvil by the door.
F (cell 6): Uzay — a small space-station supply shop: white and teal metal panels, round portholes, a little satellite dish on the roof, glowing cyan light strips.
Keep each building in ITS OWN cell and draw all of them at the same scale.
```

### MK02: marketler 2 — Türkiye, Ukrayna, Polonya, Almanya, Birleşik Krallık, Fransa (saydam)

Ekler: `www/gorsel/pr-ev-KS-taban.webp`, `www/gorsel/pr-ev-K-taban.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`, `www/gorsel/esya-bomba.webp`, `www/gorsel/esya-roket.webp`.

Kesim: 1 `pr-market-TR`, 2 `pr-market-UA`, 3 `pr-market-PL`, 4 `pr-market-DE`, 5 `pr-market-GB`, 6 `pr-market-FR`.

```
STYLE FOR THIS SHEET: match the attached houses exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours, outline weight and
level of detail, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only, no real brands.

Sheet MK02: SIX GRAND IN-GAME SHOP BUILDINGS (the "weapon and power-up market"), each in the style of one country or theme, for a cute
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
A (cell 1): Türkiye — an Ottoman bazaar shop: cream stone arches, a small lead-grey dome, blue-and-turquoise Iznik-style tiles, a red-and-white striped awning, brass lanterns.
B (cell 2): Ukrayna — a whitewashed village shop with a thick golden thatched roof, red embroidered-pattern trim on the shutters, sunflowers by the walls.
C (cell 3): Polonya — a Kraków market-hall style shop: brick-red gables, cream arcades, a green copper roof, painted flower patterns.
D (cell 4): Almanya — a half-timbered shop: white plaster with dark brown timber beams, a steep red-tile roof, flower boxes, a small carved cuckoo-clock gable.
E (cell 5): Birleşik Krallık — a Victorian corner shop: dark green painted wooden shopfront, big bay windows, a grey slate roof with brick chimneys, hanging flower baskets.
F (cell 6): Fransa — a Parisian boutique: cream stone, wrought-iron balcony, a blue mansard roof, a red-and-white striped awning, lavender pots.
Keep each building in ITS OWN cell and draw all of them at the same scale.
```

### MK03: marketler 3 — İtalya, İspanya, Fas, Cezayir, Fildişi Sahili, Gana (saydam)

Ekler: `www/gorsel/pr-ev-K-taban.webp`, `www/gorsel/pr-ev-KP-taban.webp`, `www/gorsel/pr-ev-SH-taban.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`, `www/gorsel/esya-bomba.webp`, `www/gorsel/esya-roket.webp`.

Kesim: 1 `pr-market-IT`, 2 `pr-market-ES`, 3 `pr-market-MA`, 4 `pr-market-DZ`, 5 `pr-market-CI`, 6 `pr-market-GH`.

```
STYLE FOR THIS SHEET: match the attached houses exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours, outline weight and
level of detail, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only, no real brands.

Sheet MK03: SIX GRAND IN-GAME SHOP BUILDINGS (the "weapon and power-up market"), each in the style of one country or theme, for a cute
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
A (cell 1): İtalya — a Tuscan shop: warm ochre plaster, terracotta roof tiles, green shutters, a small arched loggia, lemon trees in pots.
B (cell 2): İspanya — an Andalusian shop: white walls, orange roof tiles, a horseshoe arch door, colourful hand-painted tiles, red flower pots on the balcony.
C (cell 3): Fas — a Moroccan souk shop: terracotta walls, a pointed keyhole arch, green glazed roof tiles, zellige mosaic, hanging brass lanterns and rugs.
D (cell 4): Cezayir — a Casbah shop: white cubic walls, blue wooden doors and shutters, carved wooden balcony, mosaic tiles.
E (cell 5): Fildişi Sahili — a West African market shop: ochre clay walls, a tall conical thatched roof, colourful kente-like woven cloth awning, carved wooden posts.
F (cell 6): Gana — a Ghanaian market stall shop: red-earth walls, a thatched roof, bright kente-pattern cloth banners (pattern only), carved adinkra-style shapes in wood.
Keep each building in ITS OWN cell and draw all of them at the same scale.
```

### MK04: marketler 4 — Nijerya, Kongo DC, Angola, Güney Afrika, Mozambik, Madagaskar (saydam)

Ekler: `www/gorsel/pr-ev-SH-taban.webp`, `www/gorsel/pr-ev-SV-taban.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`, `www/gorsel/esya-bomba.webp`, `www/gorsel/esya-roket.webp`.

Kesim: 1 `pr-market-NG`, 2 `pr-market-CD`, 3 `pr-market-AO`, 4 `pr-market-ZA`, 5 `pr-market-MZ`, 6 `pr-market-MG`.

```
STYLE FOR THIS SHEET: match the attached houses exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours, outline weight and
level of detail, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only, no real brands.

Sheet MK04: SIX GRAND IN-GAME SHOP BUILDINGS (the "weapon and power-up market"), each in the style of one country or theme, for a cute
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
A (cell 1): Nijerya — a Nigerian market shop: mud-brick walls with raised geometric relief patterns, a thatched roof, colourful patterned fabric awning.
B (cell 2): Kongo DC — a rainforest market shop on low wooden stilts, a big palm-leaf roof, woven raffia walls with geometric patterns.
C (cell 3): Angola — a coastal colonial-style shop: pastel pink plaster, white trim, a red tile roof, palm trees, wooden verandah.
D (cell 4): Güney Afrika — a Ndebele-painted shop: white walls covered in bold colourful geometric patterns, a thatched roof.
E (cell 5): Mozambik — a seaside shop of white coral stone with a palm-thatch roof, carved wooden door, turquoise shutters.
F (cell 6): Madagaskar — a highland Malagasy shop: two-storey red brick with a wooden balcony on slender pillars, a steep thatched roof, baobab beside it.
Keep each building in ITS OWN cell and draw all of them at the same scale.
```

### MK05: marketler 5 — Tanzanya, Uganda, Kenya, Etiyopya, Sudan, Mısır (saydam)

Ekler: `www/gorsel/pr-ev-SV-taban.webp`, `www/gorsel/pr-ev-KP-taban.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`, `www/gorsel/esya-bomba.webp`, `www/gorsel/esya-roket.webp`.

Kesim: 1 `pr-market-TZ`, 2 `pr-market-UG`, 3 `pr-market-KE`, 4 `pr-market-ET`, 5 `pr-market-SD`, 6 `pr-market-EG`.

```
STYLE FOR THIS SHEET: match the attached houses exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours, outline weight and
level of detail, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only, no real brands.

Sheet MK05: SIX GRAND IN-GAME SHOP BUILDINGS (the "weapon and power-up market"), each in the style of one country or theme, for a cute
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
A (cell 1): Tanzanya — a Zanzibar shop: white coral stone, a heavily carved brass-studded wooden door, a palm-thatch roof.
B (cell 2): Uganda — a round Ugandan hut-shop with a big thatched cone roof, woven reed walls, banana plants around.
C (cell 3): Kenya — a Swahili coast shop: white walls, a makuti palm-thatch roof, carved wooden door, bright beadwork-coloured trim.
D (cell 4): Etiyopya — a round tukul shop with a tall thatched roof, painted mud walls with colourful bands, a woven basket display.
E (cell 5): Sudan — a Nubian shop: painted mud-brick walls in pastel blue and yellow with white geometric patterns, a small dome.
F (cell 6): Mısır — a Cairo bazaar shop: sandstone walls, a carved mashrabiya wooden window, a pointed arch, lotus-capital columns, brass lamps.
Keep each building in ITS OWN cell and draw all of them at the same scale.
```

### MK06: marketler 6 — Yemen, Suudi Arabistan, Filistin, Irak, İran, Özbekistan (saydam)

Ekler: `www/gorsel/pr-ev-KP-taban.webp`, `www/gorsel/pr-ev-KS-taban.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`, `www/gorsel/esya-bomba.webp`, `www/gorsel/esya-roket.webp`.

Kesim: 1 `pr-market-YE`, 2 `pr-market-SA`, 3 `pr-market-PS`, 4 `pr-market-IQ`, 5 `pr-market-IR`, 6 `pr-market-UZ`.

```
STYLE FOR THIS SHEET: match the attached houses exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours, outline weight and
level of detail, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only, no real brands.

Sheet MK06: SIX GRAND IN-GAME SHOP BUILDINGS (the "weapon and power-up market"), each in the style of one country or theme, for a cute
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
A (cell 1): Yemen — a Sana'a tower-house shop: brown mud brick with white gypsum frieze patterns, stained-glass arched windows.
B (cell 2): Suudi Arabistan — a Najdi mud-brick shop: earth-coloured walls with triangular crenellations, carved wooden door, palm-trunk beams.
C (cell 3): Filistin — an old-town stone shop: pale limestone arches, a small dome, olive trees in pots, embroidered tatreez-pattern cloth awning (pattern only).
D (cell 4): Irak — a Baghdad souk shop: yellow brick walls, turquoise glazed tile bands, wooden shanasheel balcony, a pointed arch.
E (cell 5): İran — a Persian bazaar shop: a pointed iwan arch covered in blue and turquoise tile mosaic, a small turquoise dome.
F (cell 6): Özbekistan — a Samarkand shop: sandy brick with a ribbed turquoise dome, blue majolica tile portal, carved wooden columns.
Keep each building in ITS OWN cell and draw all of them at the same scale.
```

### MK07: marketler 7 — Afganistan, Pakistan, Hindistan, Bangladeş, Myanmar, Tayland (saydam)

Ekler: `www/gorsel/pr-ev-KS-taban.webp`, `www/gorsel/pr-ev-GA-taban.webp`, `www/gorsel/pr-ev-GDA-taban.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`, `www/gorsel/esya-bomba.webp`, `www/gorsel/esya-roket.webp`.

Kesim: 1 `pr-market-AF`, 2 `pr-market-PK`, 3 `pr-market-IN`, 4 `pr-market-BD`, 5 `pr-market-MM`, 6 `pr-market-TH`.

```
STYLE FOR THIS SHEET: match the attached houses exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours, outline weight and
level of detail, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only, no real brands.

Sheet MK07: SIX GRAND IN-GAME SHOP BUILDINGS (the "weapon and power-up market"), each in the style of one country or theme, for a cute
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
A (cell 1): Afganistan — a mountain caravanserai shop: earthen walls, carved wooden pillars and door, a flat roof with colourful rugs hanging.
B (cell 2): Pakistan — a Lahore bazaar shop: red sandstone with white marble trim, a little onion dome, truck-art style painted wooden panels.
C (cell 3): Hindistan — a Rajasthani shop: pink sandstone, a small chhatri dome pavilion on the roof, jharokha carved windows, marigold garlands.
D (cell 4): Bangladeş — a Bengali shop: terracotta brick with carved terracotta panels, a curved bangla roof, colourful rickshaw-art panels.
E (cell 5): Myanmar — a Burmese shop: teak wood with multi-tiered pointed roofs trimmed in gold, a small gilded spire.
F (cell 6): Tayland — a Thai shop: layered steep red-and-green roofs with golden chofa finials, white walls, gold trim.
Keep each building in ITS OWN cell and draw all of them at the same scale.
```

### MK08: marketler 8 — Malezya, Endonezya, Filipinler, Vietnam, Çin, Güney Kore (saydam)

Ekler: `www/gorsel/pr-ev-GDA-taban.webp`, `www/gorsel/pr-ev-DA-taban.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`, `www/gorsel/esya-bomba.webp`, `www/gorsel/esya-roket.webp`.

Kesim: 1 `pr-market-MY`, 2 `pr-market-ID`, 3 `pr-market-PH`, 4 `pr-market-VN`, 5 `pr-market-CN`, 6 `pr-market-KR`.

```
STYLE FOR THIS SHEET: match the attached houses exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours, outline weight and
level of detail, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only, no real brands.

Sheet MK08: SIX GRAND IN-GAME SHOP BUILDINGS (the "weapon and power-up market"), each in the style of one country or theme, for a cute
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
A (cell 1): Malezya — a Malay house shop on stilts: dark wood, a tall steep roof with carved gable boards, woven panels.
B (cell 2): Endonezya — a Minangkabau-style shop with sweeping upward horn-shaped roof peaks, carved and painted wooden walls.
C (cell 3): Filipinler — a bahay kubo shop: bamboo walls on stilts, a steep nipa palm roof, capiz-shell windows.
D (cell 4): Vietnam — a Hoi An shop: mustard-yellow walls, dark wooden shutters, a curved tile roof, colourful silk lanterns.
E (cell 5): Çin — a Chinese pavilion shop: red lacquered columns, a curved green-glazed tile roof with upturned eaves, red paper lanterns, golden trim.
F (cell 6): Güney Kore — a hanok shop: wooden frame, white paper-screen windows, a gently curved dark tile roof, colourful dancheong painted eaves.
Keep each building in ITS OWN cell and draw all of them at the same scale.
```

### MK09: marketler 9 — Japonya, Rusya, Kanada, ABD, Meksika, Kolombiya (saydam)

Ekler: `www/gorsel/pr-ev-DA-taban.webp`, `www/gorsel/pr-ev-K-taban.webp`, `www/gorsel/pr-ev-KA-taban.webp`, `www/gorsel/pr-ev-LA-taban.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`, `www/gorsel/esya-bomba.webp`, `www/gorsel/esya-roket.webp`.

Kesim: 1 `pr-market-JP`, 2 `pr-market-RU`, 3 `pr-market-CA`, 4 `pr-market-US`, 5 `pr-market-MX`, 6 `pr-market-CO`.

```
STYLE FOR THIS SHEET: match the attached houses exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours, outline weight and
level of detail, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only, no real brands.

Sheet MK09: SIX GRAND IN-GAME SHOP BUILDINGS (the "weapon and power-up market"), each in the style of one country or theme, for a cute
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
A (cell 1): Japonya — a Japanese shop: dark wooden frame, a curved grey tile roof, sliding paper doors, a noren curtain (plain, no text), paper lanterns.
B (cell 2): Rusya — a Russian wooden shop: carved log walls with ornate white window frames, a small colourful onion dome on the roof.
C (cell 3): Kanada — a log-cabin trading post: big logs, a green metal roof, red maple trees beside it, a stone chimney.
D (cell 4): ABD — an Old West general store: wooden false-front facade, a porch with posts and a hitching rail, barrels and crates.
E (cell 5): Meksika — a colourful Mexican shop: bright pink and yellow walls, papel picado bunting (no letters), clay roof tiles, cactus pots.
F (cell 6): Kolombiya — a Cartagena shop: bright blue and yellow colonial walls, a flowering bougainvillea balcony, wooden shutters.
Keep each building in ITS OWN cell and draw all of them at the same scale.
```

### MK10: marketler 10 — Peru, Brezilya, Arjantin (saydam)

Ekler: `www/gorsel/pr-ev-LA-taban.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`, `www/gorsel/esya-bomba.webp`, `www/gorsel/esya-roket.webp`.

Kesim: 1 `pr-market-PE`, 2 `pr-market-BR`, 3 `pr-market-AR`; 4, 5, 6 boş.

```
STYLE FOR THIS SHEET: match the attached houses exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours, outline weight and
level of detail, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only, no real brands.

Sheet MK10: THREE GRAND IN-GAME SHOP BUILDINGS (the "weapon and power-up market"), each in the style of one country or theme, for a cute
top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells: top row 1-2-3, bottom row 4-5-6), exactly ONE
building centred in each of cells 1-3; cells 4-6 stay EMPTY and fully transparent, at least 36 px clear margin in every cell, nothing crossing a cell border. No ground beyond a few small tufts
or paving stones at the foot, NO cast shadow (the game draws it), no text, no letters, no numbers, no signs with writing, no flags, no people.
Every shop: ONE single building about 400 px wide and 420 px tall standing on a flat base line, clearly GRANDER and richer than a small house
(a bigger facade, a decorated roof, warm golden light glowing from inside, a few small sparkles of gold around it). ONE wide open front
door in the LOWER MIDDLE of the front wall, facing the viewer, about 90 px wide and 120 px tall, warmly lit inside.
SHOW THE GOODS: on both sides of the door, open display counters and wall racks clearly showing the shop's wares: chunky colourful cartoon
toy BLASTERS and bubble guns hanging on the wall, round black cartoon BOMBS with little fuses stacked in a crate or basket, a small cartoon
rocket, glowing potion bottles, ammo crates and a little heap of gold coins. The wares must read as cute toy-like game items (like the
attached weapon and bomb icons), never realistic weapons. Friendly and inviting, nothing scary.
A (cell 1): Peru — an Andean shop: fitted Inca stone base walls, white upper walls, a red tile roof, woven colourful alpaca-wool awning.
B (cell 2): Brezilya — a colourful Brazilian shop: candy-coloured colonial walls, a red tile roof, tropical plants, a striped awning.
C (cell 3): Arjantin — a La Boca shop: walls of brightly painted corrugated metal in many colours, a balcony, tango-red trim.
Keep each building in ITS OWN cell and draw all of them at the same scale.
```
