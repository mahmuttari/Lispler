# Hayalet Avcıları: hayaletlerin şekil kademeleri için ChatGPT istem paketi (SK01–SK13)

Hazırlandı: 2 Aralık 2026 (SEK1). Tasarım ve ülke tablosu: `gorsel/SEKIL-SARTNAME.md`. Bu dosya yalnız paftaların istemlerini taşır.
Üretici: `python3 araclar/sekil_istem.py` (bu dosyayı yeniden yazar; elle düzenleme).

## Kurallar

- Bütün görseller ChatGPT'den gelir; Claude çizmez, yalnız paftayı keser.
- Pafta 1536 × 1024, saydam. **4 sütun × 4 satır** (hücre 384 × 256). Her satır bir ülke; sütunlar soldan sağa: normal-s1, normal-s2,
  atıcı-s1, atıcı-s2. 13 pafta × 4 satır = 51 ülke + klasik (SK13'ün son satırı); toplam 208 resim.
- SK01 onaylandıktan sonra öbür paftalara biçim örneği olarak eklenir (`gorsel/hamsekil/SK01.png`): şekillerin dili aynı kalsın.
- Bağlı bileşen kesimiyle uyumlu: her öğe tek parça, hücresinin ortasında, her kenarda en az 25 px boşluk, öğeler birbirine değmez.
- İçerik kuralı: bayrak, yazı, dinî simge ya da yapı, silah, insan yüzü yok; bayrak çağrıştıran motif yok.

## Üretim (bulut, Codex; aynı anda tek istek, paftalar sırayla)

```
CODEX_ISTEM=CHATGPT-ISTEMI-SEKIL.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamsekil \
  python3 araclar/codex_gorsel.py SK01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek SK01` (tablo: `SEKIL_PAFTALAR`). Çıktı: `hayalet-<normal|atici>-<kod küçük>-s1|s2.webp`; klasik satır
`hayalet-<normal|atici>-s1|s2.webp` (uzun kenar 160).

## Paftalar

### SK01: Türkiye, Ukrayna, Polonya, Almanya (saydam, 4 satır × 4 şekil)

Satır 1, Türkiye (TR): tepede lale ve dokuma kuşak; çini turkuazı; gövde tonu soft turquoise-blue.
Satır 2, Ukrayna (UA): çiçek tacı ve işlemeli şerit; gövde tonu warm cream.
Satır 3, Polonya (PL): Krakowiak şapkası, çiçekli kurdeleler; gövde tonu sky blue.
Satır 4, Almanya (DE): tüylü dağ şapkası ve askı; gövde tonu light sand beige.

Ekler: `www/gorsel/hayalet-normal-tr.webp`, `www/gorsel/hayalet-atici-tr.webp`, `www/gorsel/hayalet-normal-ua.webp`, `www/gorsel/hayalet-atici-ua.webp`, `www/gorsel/hayalet-normal-pl.webp`, `www/gorsel/hayalet-atici-pl.webp`, `www/gorsel/hayalet-normal-de.webp`, `www/gorsel/hayalet-atici-de.webp`.
Kesim: satırlar sırasıyla TR, UA, PL, DE; sütunlar normal-s1, normal-s2, atıcı-s1, atıcı-s2.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY and to make stronger: pictures 1-2: the normal ghost and the shooter ghost of ROW 1 (Türkiye); pictures 3-4: the normal ghost and the shooter ghost of ROW 2 (Ukrayna); pictures 5-6: the normal ghost and the shooter ghost of ROW 3 (Polonya); pictures 7-8: the normal ghost and the shooter ghost of ROW 4 (Almanya).
All the single ghost pictures are squashed into squares; do not copy their proportions, but keep the slim ghost proportion described
below. Original art only: no existing game's, film's or brand's characters.

Sheet SK01: STRONGER SHAPES of the ordinary ghost and the shooter ghost for a cute, slightly spooky children's video game (2D illustrated
sprite art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no
human faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 25 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 16 in total, nothing else. Each ghost is about 75 percent of its cell
in height.

THE FOUR COLUMNS (the same in every row): column 1 = the NORMAL ghost in SHAPE 1; column 2 = the NORMAL ghost in SHAPE 2; column 3 = the
SHOOTER ghost in SHAPE 1; column 4 = the SHOOTER ghost in SHAPE 2. The normal and the shooter of a row are the two attached pictures of that
row (same body tone, same accessory); the shooter keeps its deeper, more saturated tone and its angry face.
SHAPE 1, "SHARP" (columns 1 and 3): the SAME ghost as its attached picture, a little more menacing. Added: (a) two small pointed horns, straight short cones in a darker shade of the body tone, on the UPPER LEFT and UPPER RIGHT corners of the dome (never in the top centre: the top centre of the head stays free for the accessory and for an armour plate); (b) clearly sharper, deeper slanted eyebrows (the normal ghost gets eyebrows it did not have; the shooter's eyebrows get deeper and sharper); (c) the little mouth becomes a small mean grin with two tiny pointed fangs; (d) the soft wavy hem becomes a toothed hem of five or six sharp zigzag points. Still cute, never realistic or scary. IMPORTANT: this applies to ALL FOUR columns of EVERY row, also to the NORMAL ghost columns 1 and 2: even though the attached normal ghost has plain round dot eyes and a small round mouth, its stronger shapes MUST show angry slanted eyebrows, angry narrowed eyes and the fanged grin (a normal ghost never keeps the round dot face in SHAPE 1 or SHAPE 2). Eyes glow warm yellow-white in every shape of every column.
SHAPE 2, "CLAWED" (columns 2 and 4): the SAME ghost with everything of SHAPE 1 (horns, sharper eyebrows, fangs, toothed hem) PLUS: (a) two short, stubby arms hanging down along the two sides of the body, pressed close to the body, each ending in three small pointed pale claws; the arms stick out at most 8 percent of the body width beyond the body outline; (b) the toothed hem becomes flame-like: the hem points curl into small spiky flame tongues, slightly lighter and warmer at the very tips; (c) bright GLOWING eyes: the eyes shine warm yellow-white with a soft glow that stays inside the head; (d) the horns are a little longer than in SHAPE 1 but still small straight cones. It must read as the first ghost, grown stronger and more dangerous.
PROPORTION RULE (very important, armour plates are laid over the picture by code at fixed spots): the BODY of every shape (dome head, both eyes, mouth, chest and belly) keeps exactly the size, width, height and position of the attached ghost of the same column: the same dome, the same face spot, the same chest. Only the additions listed above go on top of it. The horns add at most 12 percent to the total height; the whole picture stays slim (about 1.25 times as tall as wide). The accessory of the country is IDENTICAL to the attached picture (same shape, colours and place).
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Türkiye): accessory family (copy it from the attached pictures): one red tulip flower with a green leaf tucked on top of the head and a woven red-and-gold patterned sash; no hat. Body tone: soft turquoise-blue. NO crescent moon and NO star anywhere; the two horns are straight little cones, never curved into a crescent; no red-and-white pairing apart from the tulip itself.
ROW 2 (Ukrayna): accessory family (copy it from the attached pictures): a little wreath of daisies and poppies with green leaves and a cross-stitch embroidered ribbon in red and black; any hanging wreath ribbons are pink and orange. Body tone: warm cream. NO blue-and-yellow pair anywhere.
ROW 3 (Polonya): accessory family (copy it from the attached pictures): a small cap with a bunch of colourful flowers and green, orange and pink paper ribbons, and a flower-embroidered vest trim. Body tone: sky blue. NO red-and-white pair of stripes anywhere.
ROW 4 (Almanya): accessory family (copy it from the attached pictures): a small green felt mountain hat with a feather and brown suspender straps. Body tone: light sand beige. NO black-red-gold stripes anywhere.
```

### SK02: Birleşik Krallık, Fransa, İtalya, İspanya (saydam, 4 satır × 4 şekil)

Satır 1, Birleşik Krallık (GB): ekose atkı ve ponponlu bere; gövde tonu moss green.
Satır 2, Fransa (FR): bere ve lavanta; gövde tonu lavender purple.
Satır 3, İtalya (IT): karnaval şapkası, altın şerit; gövde tonu warm teal.
Satır 4, İspanya (ES): karanfil tokası ve fırfır; gövde tonu coral red.

Ekler: `www/gorsel/hayalet-normal-gb.webp`, `www/gorsel/hayalet-atici-gb.webp`, `www/gorsel/hayalet-normal-fr.webp`, `www/gorsel/hayalet-atici-fr.webp`, `www/gorsel/hayalet-normal-it.webp`, `www/gorsel/hayalet-atici-it.webp`, `www/gorsel/hayalet-normal-es.webp`, `www/gorsel/hayalet-atici-es.webp`, `gorsel/hamsekil/SK01.png`.
Kesim: satırlar sırasıyla GB, FR, IT, ES; sütunlar normal-s1, normal-s2, atıcı-s1, atıcı-s2.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY and to make stronger: pictures 1-2: the normal ghost and the shooter ghost of ROW 1 (Birleşik Krallık); pictures 3-4: the normal ghost and the shooter ghost of ROW 2 (Fransa); pictures 5-6: the normal ghost and the shooter ghost of ROW 3 (İtalya); pictures 7-8: the normal ghost and the shooter ghost of ROW 4 (İspanya). The LAST attached picture is an APPROVED EXAMPLE SHEET of the same kind (other countries): copy only its design language of how SHAPE 1 and SHAPE 2 change a ghost, never its countries, colours or accessories.
All the single ghost pictures are squashed into squares; do not copy their proportions, but keep the slim ghost proportion described
below. Original art only: no existing game's, film's or brand's characters.

Sheet SK02: STRONGER SHAPES of the ordinary ghost and the shooter ghost for a cute, slightly spooky children's video game (2D illustrated
sprite art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no
human faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 25 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 16 in total, nothing else. Each ghost is about 75 percent of its cell
in height.

THE FOUR COLUMNS (the same in every row): column 1 = the NORMAL ghost in SHAPE 1; column 2 = the NORMAL ghost in SHAPE 2; column 3 = the
SHOOTER ghost in SHAPE 1; column 4 = the SHOOTER ghost in SHAPE 2. The normal and the shooter of a row are the two attached pictures of that
row (same body tone, same accessory); the shooter keeps its deeper, more saturated tone and its angry face.
SHAPE 1, "SHARP" (columns 1 and 3): the SAME ghost as its attached picture, a little more menacing. Added: (a) two small pointed horns, straight short cones in a darker shade of the body tone, on the UPPER LEFT and UPPER RIGHT corners of the dome (never in the top centre: the top centre of the head stays free for the accessory and for an armour plate); (b) clearly sharper, deeper slanted eyebrows (the normal ghost gets eyebrows it did not have; the shooter's eyebrows get deeper and sharper); (c) the little mouth becomes a small mean grin with two tiny pointed fangs; (d) the soft wavy hem becomes a toothed hem of five or six sharp zigzag points. Still cute, never realistic or scary. IMPORTANT: this applies to ALL FOUR columns of EVERY row, also to the NORMAL ghost columns 1 and 2: even though the attached normal ghost has plain round dot eyes and a small round mouth, its stronger shapes MUST show angry slanted eyebrows, angry narrowed eyes and the fanged grin (a normal ghost never keeps the round dot face in SHAPE 1 or SHAPE 2). Eyes glow warm yellow-white in every shape of every column.
SHAPE 2, "CLAWED" (columns 2 and 4): the SAME ghost with everything of SHAPE 1 (horns, sharper eyebrows, fangs, toothed hem) PLUS: (a) two short, stubby arms hanging down along the two sides of the body, pressed close to the body, each ending in three small pointed pale claws; the arms stick out at most 8 percent of the body width beyond the body outline; (b) the toothed hem becomes flame-like: the hem points curl into small spiky flame tongues, slightly lighter and warmer at the very tips; (c) bright GLOWING eyes: the eyes shine warm yellow-white with a soft glow that stays inside the head; (d) the horns are a little longer than in SHAPE 1 but still small straight cones. It must read as the first ghost, grown stronger and more dangerous.
PROPORTION RULE (very important, armour plates are laid over the picture by code at fixed spots): the BODY of every shape (dome head, both eyes, mouth, chest and belly) keeps exactly the size, width, height and position of the attached ghost of the same column: the same dome, the same face spot, the same chest. Only the additions listed above go on top of it. The horns add at most 12 percent to the total height; the whole picture stays slim (about 1.25 times as tall as wide). The accessory of the country is IDENTICAL to the attached picture (same shape, colours and place).
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Birleşik Krallık): accessory family (copy it from the attached pictures): a tartan scarf in green and red and a small woollen bobble beret. Body tone: moss green. NO cross-shaped pattern and no union-jack-like stripes; tartan checks only.
ROW 2 (Fransa): accessory family (copy it from the attached pictures): a soft slouchy beret tilted to one side and a tiny sprig of lavender. Body tone: lavender purple. NO blue-white-red together anywhere; the beret and lavender stay as in the attached picture.
ROW 3 (İtalya): accessory family (copy it from the attached pictures): a small three-cornered carnival hat with gold trim and a curly ribbon. Body tone: warm teal. The curly ribbon and every trim are gold and teal ONLY: never red, white and green together anywhere.
ROW 4 (İspanya): accessory family (copy it from the attached pictures): a red carnation hair-comb with a ruffled lace edge. Body tone: coral red.
```

### SK03: Fas, Cezayir, Fildişi Sahili, Gana (saydam, 4 satır × 4 şekil)

Satır 1, Fas (MA): sivri kapüşon, zellij mozaik süsü; gövde tonu deep tile blue.
Satır 2, Cezayir (DZ): işlemeli kadife kep; gövde tonu dusty sand.
Satır 3, Fildişi Sahili (CI): baskılı baş bağı; gövde tonu sunny orange.
Satır 4, Gana (GH): kente dokuma atkı; gövde tonu golden yellow.

Ekler: `www/gorsel/hayalet-normal-ma.webp`, `www/gorsel/hayalet-atici-ma.webp`, `www/gorsel/hayalet-normal-dz.webp`, `www/gorsel/hayalet-atici-dz.webp`, `www/gorsel/hayalet-normal-ci.webp`, `www/gorsel/hayalet-atici-ci.webp`, `www/gorsel/hayalet-normal-gh.webp`, `www/gorsel/hayalet-atici-gh.webp`, `gorsel/hamsekil/SK01.png`.
Kesim: satırlar sırasıyla MA, DZ, CI, GH; sütunlar normal-s1, normal-s2, atıcı-s1, atıcı-s2.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY and to make stronger: pictures 1-2: the normal ghost and the shooter ghost of ROW 1 (Fas); pictures 3-4: the normal ghost and the shooter ghost of ROW 2 (Cezayir); pictures 5-6: the normal ghost and the shooter ghost of ROW 3 (Fildişi Sahili); pictures 7-8: the normal ghost and the shooter ghost of ROW 4 (Gana). The LAST attached picture is an APPROVED EXAMPLE SHEET of the same kind (other countries): copy only its design language of how SHAPE 1 and SHAPE 2 change a ghost, never its countries, colours or accessories.
All the single ghost pictures are squashed into squares; do not copy their proportions, but keep the slim ghost proportion described
below. Original art only: no existing game's, film's or brand's characters.

Sheet SK03: STRONGER SHAPES of the ordinary ghost and the shooter ghost for a cute, slightly spooky children's video game (2D illustrated
sprite art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no
human faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 25 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 16 in total, nothing else. Each ghost is about 75 percent of its cell
in height.

THE FOUR COLUMNS (the same in every row): column 1 = the NORMAL ghost in SHAPE 1; column 2 = the NORMAL ghost in SHAPE 2; column 3 = the
SHOOTER ghost in SHAPE 1; column 4 = the SHOOTER ghost in SHAPE 2. The normal and the shooter of a row are the two attached pictures of that
row (same body tone, same accessory); the shooter keeps its deeper, more saturated tone and its angry face.
SHAPE 1, "SHARP" (columns 1 and 3): the SAME ghost as its attached picture, a little more menacing. Added: (a) two small pointed horns, straight short cones in a darker shade of the body tone, on the UPPER LEFT and UPPER RIGHT corners of the dome (never in the top centre: the top centre of the head stays free for the accessory and for an armour plate); (b) clearly sharper, deeper slanted eyebrows (the normal ghost gets eyebrows it did not have; the shooter's eyebrows get deeper and sharper); (c) the little mouth becomes a small mean grin with two tiny pointed fangs; (d) the soft wavy hem becomes a toothed hem of five or six sharp zigzag points. Still cute, never realistic or scary. IMPORTANT: this applies to ALL FOUR columns of EVERY row, also to the NORMAL ghost columns 1 and 2: even though the attached normal ghost has plain round dot eyes and a small round mouth, its stronger shapes MUST show angry slanted eyebrows, angry narrowed eyes and the fanged grin (a normal ghost never keeps the round dot face in SHAPE 1 or SHAPE 2). Eyes glow warm yellow-white in every shape of every column.
SHAPE 2, "CLAWED" (columns 2 and 4): the SAME ghost with everything of SHAPE 1 (horns, sharper eyebrows, fangs, toothed hem) PLUS: (a) two short, stubby arms hanging down along the two sides of the body, pressed close to the body, each ending in three small pointed pale claws; the arms stick out at most 8 percent of the body width beyond the body outline; (b) the toothed hem becomes flame-like: the hem points curl into small spiky flame tongues, slightly lighter and warmer at the very tips; (c) bright GLOWING eyes: the eyes shine warm yellow-white with a soft glow that stays inside the head; (d) the horns are a little longer than in SHAPE 1 but still small straight cones. It must read as the first ghost, grown stronger and more dangerous.
PROPORTION RULE (very important, armour plates are laid over the picture by code at fixed spots): the BODY of every shape (dome head, both eyes, mouth, chest and belly) keeps exactly the size, width, height and position of the attached ghost of the same column: the same dome, the same face spot, the same chest. Only the additions listed above go on top of it. The horns add at most 12 percent to the total height; the whole picture stays slim (about 1.25 times as tall as wide). The accessory of the country is IDENTICAL to the attached picture (same shape, colours and place).
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Fas): accessory family (copy it from the attached pictures): a pointed hood with blue-and-orange tile-mosaic trim. Body tone: deep tile blue. NO star (no five-pointed star shape anywhere, also not in the tile trim); horns are straight little cones.
ROW 2 (Cezayir): accessory family (copy it from the attached pictures): a small embroidered burgundy velvet cap with gold thread. Body tone: dusty sand. NO crescent moon and NO star anywhere; horns are straight little cones.
ROW 3 (Fildişi Sahili): accessory family (copy it from the attached pictures): a bright orange wax-print head wrap tied in a bow. Body tone: sunny orange. NO orange-white-green together in stripes anywhere.
ROW 4 (Gana): accessory family (copy it from the attached pictures): a woven kente-pattern scarf in gold, black and burgundy. Body tone: golden yellow.
```

### SK04: Nijerya, Kongo DC, Angola, Güney Afrika (saydam, 4 satır × 4 şekil)

Satır 1, Nijerya (NG): katlı şapka, nakışlı yaka; gövde tonu coral and teal.
Satır 2, Kongo DC (CD): rafya kumaş geometrik desen; gövde tonu earthy brown.
Satır 3, Angola (AO): geometrik baş bağı; gövde tonu ocean teal.
Satır 4, Güney Afrika (ZA): boncuk işi geometrik yaka; gövde tonu bright cobalt blue.

Ekler: `www/gorsel/hayalet-normal-ng.webp`, `www/gorsel/hayalet-atici-ng.webp`, `www/gorsel/hayalet-normal-cd.webp`, `www/gorsel/hayalet-atici-cd.webp`, `www/gorsel/hayalet-normal-ao.webp`, `www/gorsel/hayalet-atici-ao.webp`, `www/gorsel/hayalet-normal-za.webp`, `www/gorsel/hayalet-atici-za.webp`, `gorsel/hamsekil/SK01.png`.
Kesim: satırlar sırasıyla NG, CD, AO, ZA; sütunlar normal-s1, normal-s2, atıcı-s1, atıcı-s2.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY and to make stronger: pictures 1-2: the normal ghost and the shooter ghost of ROW 1 (Nijerya); pictures 3-4: the normal ghost and the shooter ghost of ROW 2 (Kongo DC); pictures 5-6: the normal ghost and the shooter ghost of ROW 3 (Angola); pictures 7-8: the normal ghost and the shooter ghost of ROW 4 (Güney Afrika). The LAST attached picture is an APPROVED EXAMPLE SHEET of the same kind (other countries): copy only its design language of how SHAPE 1 and SHAPE 2 change a ghost, never its countries, colours or accessories.
All the single ghost pictures are squashed into squares; do not copy their proportions, but keep the slim ghost proportion described
below. Original art only: no existing game's, film's or brand's characters.

Sheet SK04: STRONGER SHAPES of the ordinary ghost and the shooter ghost for a cute, slightly spooky children's video game (2D illustrated
sprite art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no
human faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 25 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 16 in total, nothing else. Each ghost is about 75 percent of its cell
in height.

THE FOUR COLUMNS (the same in every row): column 1 = the NORMAL ghost in SHAPE 1; column 2 = the NORMAL ghost in SHAPE 2; column 3 = the
SHOOTER ghost in SHAPE 1; column 4 = the SHOOTER ghost in SHAPE 2. The normal and the shooter of a row are the two attached pictures of that
row (same body tone, same accessory); the shooter keeps its deeper, more saturated tone and its angry face.
SHAPE 1, "SHARP" (columns 1 and 3): the SAME ghost as its attached picture, a little more menacing. Added: (a) two small pointed horns, straight short cones in a darker shade of the body tone, on the UPPER LEFT and UPPER RIGHT corners of the dome (never in the top centre: the top centre of the head stays free for the accessory and for an armour plate); (b) clearly sharper, deeper slanted eyebrows (the normal ghost gets eyebrows it did not have; the shooter's eyebrows get deeper and sharper); (c) the little mouth becomes a small mean grin with two tiny pointed fangs; (d) the soft wavy hem becomes a toothed hem of five or six sharp zigzag points. Still cute, never realistic or scary. IMPORTANT: this applies to ALL FOUR columns of EVERY row, also to the NORMAL ghost columns 1 and 2: even though the attached normal ghost has plain round dot eyes and a small round mouth, its stronger shapes MUST show angry slanted eyebrows, angry narrowed eyes and the fanged grin (a normal ghost never keeps the round dot face in SHAPE 1 or SHAPE 2). Eyes glow warm yellow-white in every shape of every column.
SHAPE 2, "CLAWED" (columns 2 and 4): the SAME ghost with everything of SHAPE 1 (horns, sharper eyebrows, fangs, toothed hem) PLUS: (a) two short, stubby arms hanging down along the two sides of the body, pressed close to the body, each ending in three small pointed pale claws; the arms stick out at most 8 percent of the body width beyond the body outline; (b) the toothed hem becomes flame-like: the hem points curl into small spiky flame tongues, slightly lighter and warmer at the very tips; (c) bright GLOWING eyes: the eyes shine warm yellow-white with a soft glow that stays inside the head; (d) the horns are a little longer than in SHAPE 1 but still small straight cones. It must read as the first ghost, grown stronger and more dangerous.
PROPORTION RULE (very important, armour plates are laid over the picture by code at fixed spots): the BODY of every shape (dome head, both eyes, mouth, chest and belly) keeps exactly the size, width, height and position of the attached ghost of the same column: the same dome, the same face spot, the same chest. Only the additions listed above go on top of it. The horns add at most 12 percent to the total height; the whole picture stays slim (about 1.25 times as tall as wide). The accessory of the country is IDENTICAL to the attached picture (same shape, colours and place).
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Nijerya): accessory family (copy it from the attached pictures): a soft folded cap and a bold turquoise-and-white embroidered collar. Body tone: coral and teal.
ROW 2 (Kongo DC): accessory family (copy it from the attached pictures): a cap with geometric cut-pile raffia-cloth patterns in brown and cream. Body tone: earthy brown.
ROW 3 (Angola): accessory family (copy it from the attached pictures): a red-and-yellow geometric-print head wrap. Body tone: ocean teal.
ROW 4 (Güney Afrika): accessory family (copy it from the attached pictures): a wide bright beadwork collar made of colourful geometric rectangles. Body tone: bright cobalt blue.
```

### SK05: Mozambik, Madagaskar, Tanzanya, Uganda (saydam, 4 satır × 4 şekil)

Satır 1, Mozambik (MZ): capulana baş bağı; gövde tonu sea green.
Satır 2, Madagaskar (MG): hasır şapka, kızıl toprak; gövde tonu red-clay terracotta.
Satır 3, Tanzanya (TZ): kanga baş bağı; gövde tonu violet purple.
Satır 4, Uganda (UG): omuz şalı ve pileli kuşak; gövde tonu rose pink.

Ekler: `www/gorsel/hayalet-normal-mz.webp`, `www/gorsel/hayalet-atici-mz.webp`, `www/gorsel/hayalet-normal-mg.webp`, `www/gorsel/hayalet-atici-mg.webp`, `www/gorsel/hayalet-normal-tz.webp`, `www/gorsel/hayalet-atici-tz.webp`, `www/gorsel/hayalet-normal-ug.webp`, `www/gorsel/hayalet-atici-ug.webp`, `gorsel/hamsekil/SK01.png`.
Kesim: satırlar sırasıyla MZ, MG, TZ, UG; sütunlar normal-s1, normal-s2, atıcı-s1, atıcı-s2.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY and to make stronger: pictures 1-2: the normal ghost and the shooter ghost of ROW 1 (Mozambik); pictures 3-4: the normal ghost and the shooter ghost of ROW 2 (Madagaskar); pictures 5-6: the normal ghost and the shooter ghost of ROW 3 (Tanzanya); pictures 7-8: the normal ghost and the shooter ghost of ROW 4 (Uganda). The LAST attached picture is an APPROVED EXAMPLE SHEET of the same kind (other countries): copy only its design language of how SHAPE 1 and SHAPE 2 change a ghost, never its countries, colours or accessories.
All the single ghost pictures are squashed into squares; do not copy their proportions, but keep the slim ghost proportion described
below. Original art only: no existing game's, film's or brand's characters.

Sheet SK05: STRONGER SHAPES of the ordinary ghost and the shooter ghost for a cute, slightly spooky children's video game (2D illustrated
sprite art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no
human faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 25 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 16 in total, nothing else. Each ghost is about 75 percent of its cell
in height.

THE FOUR COLUMNS (the same in every row): column 1 = the NORMAL ghost in SHAPE 1; column 2 = the NORMAL ghost in SHAPE 2; column 3 = the
SHOOTER ghost in SHAPE 1; column 4 = the SHOOTER ghost in SHAPE 2. The normal and the shooter of a row are the two attached pictures of that
row (same body tone, same accessory); the shooter keeps its deeper, more saturated tone and its angry face.
SHAPE 1, "SHARP" (columns 1 and 3): the SAME ghost as its attached picture, a little more menacing. Added: (a) two small pointed horns, straight short cones in a darker shade of the body tone, on the UPPER LEFT and UPPER RIGHT corners of the dome (never in the top centre: the top centre of the head stays free for the accessory and for an armour plate); (b) clearly sharper, deeper slanted eyebrows (the normal ghost gets eyebrows it did not have; the shooter's eyebrows get deeper and sharper); (c) the little mouth becomes a small mean grin with two tiny pointed fangs; (d) the soft wavy hem becomes a toothed hem of five or six sharp zigzag points. Still cute, never realistic or scary. IMPORTANT: this applies to ALL FOUR columns of EVERY row, also to the NORMAL ghost columns 1 and 2: even though the attached normal ghost has plain round dot eyes and a small round mouth, its stronger shapes MUST show angry slanted eyebrows, angry narrowed eyes and the fanged grin (a normal ghost never keeps the round dot face in SHAPE 1 or SHAPE 2). Eyes glow warm yellow-white in every shape of every column.
SHAPE 2, "CLAWED" (columns 2 and 4): the SAME ghost with everything of SHAPE 1 (horns, sharper eyebrows, fangs, toothed hem) PLUS: (a) two short, stubby arms hanging down along the two sides of the body, pressed close to the body, each ending in three small pointed pale claws; the arms stick out at most 8 percent of the body width beyond the body outline; (b) the toothed hem becomes flame-like: the hem points curl into small spiky flame tongues, slightly lighter and warmer at the very tips; (c) bright GLOWING eyes: the eyes shine warm yellow-white with a soft glow that stays inside the head; (d) the horns are a little longer than in SHAPE 1 but still small straight cones. It must read as the first ghost, grown stronger and more dangerous.
PROPORTION RULE (very important, armour plates are laid over the picture by code at fixed spots): the BODY of every shape (dome head, both eyes, mouth, chest and belly) keeps exactly the size, width, height and position of the attached ghost of the same column: the same dome, the same face spot, the same chest. Only the additions listed above go on top of it. The horns add at most 12 percent to the total height; the whole picture stays slim (about 1.25 times as tall as wide). The accessory of the country is IDENTICAL to the attached picture (same shape, colours and place).
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Mozambik): accessory family (copy it from the attached pictures): a capulana-cloth head wrap in turquoise and orange with white dots. Body tone: sea green.
ROW 2 (Madagaskar): accessory family (copy it from the attached pictures): a woven straw hat and a small red-earth coloured poncho. Body tone: red-clay terracotta.
ROW 3 (Tanzanya): accessory family (copy it from the attached pictures): a kanga-cloth head wrap in purple and yellow with bold circles. Body tone: violet purple.
ROW 4 (Uganda): accessory family (copy it from the attached pictures): a soft pink-and-cream shoulder wrap with a pleated sash. Body tone: rose pink.
```

### SK06: Kenya, Etiyopya, Sudan, Mısır (saydam, 4 satır × 4 şekil)

Satır 1, Kenya (KE): boncuk yaka ve alın bandı; gövde tonu savanna red.
Satır 2, Etiyopya (ET): yeşil-altın bordürlü dokuma şal; gövde tonu warm coffee brown.
Satır 3, Sudan (SD): pamuk omuz örtüsü; gövde tonu pale desert cream.
Satır 4, Mısır (EG): çizgili başlık, lotus rozet; gövde tonu nile turquoise.

Ekler: `www/gorsel/hayalet-normal-ke.webp`, `www/gorsel/hayalet-atici-ke.webp`, `www/gorsel/hayalet-normal-et.webp`, `www/gorsel/hayalet-atici-et.webp`, `www/gorsel/hayalet-normal-sd.webp`, `www/gorsel/hayalet-atici-sd.webp`, `www/gorsel/hayalet-normal-eg.webp`, `www/gorsel/hayalet-atici-eg.webp`, `gorsel/hamsekil/SK01.png`.
Kesim: satırlar sırasıyla KE, ET, SD, EG; sütunlar normal-s1, normal-s2, atıcı-s1, atıcı-s2.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY and to make stronger: pictures 1-2: the normal ghost and the shooter ghost of ROW 1 (Kenya); pictures 3-4: the normal ghost and the shooter ghost of ROW 2 (Etiyopya); pictures 5-6: the normal ghost and the shooter ghost of ROW 3 (Sudan); pictures 7-8: the normal ghost and the shooter ghost of ROW 4 (Mısır). The LAST attached picture is an APPROVED EXAMPLE SHEET of the same kind (other countries): copy only its design language of how SHAPE 1 and SHAPE 2 change a ghost, never its countries, colours or accessories.
All the single ghost pictures are squashed into squares; do not copy their proportions, but keep the slim ghost proportion described
below. Original art only: no existing game's, film's or brand's characters.

Sheet SK06: STRONGER SHAPES of the ordinary ghost and the shooter ghost for a cute, slightly spooky children's video game (2D illustrated
sprite art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no
human faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 25 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 16 in total, nothing else. Each ghost is about 75 percent of its cell
in height.

THE FOUR COLUMNS (the same in every row): column 1 = the NORMAL ghost in SHAPE 1; column 2 = the NORMAL ghost in SHAPE 2; column 3 = the
SHOOTER ghost in SHAPE 1; column 4 = the SHOOTER ghost in SHAPE 2. The normal and the shooter of a row are the two attached pictures of that
row (same body tone, same accessory); the shooter keeps its deeper, more saturated tone and its angry face.
SHAPE 1, "SHARP" (columns 1 and 3): the SAME ghost as its attached picture, a little more menacing. Added: (a) two small pointed horns, straight short cones in a darker shade of the body tone, on the UPPER LEFT and UPPER RIGHT corners of the dome (never in the top centre: the top centre of the head stays free for the accessory and for an armour plate); (b) clearly sharper, deeper slanted eyebrows (the normal ghost gets eyebrows it did not have; the shooter's eyebrows get deeper and sharper); (c) the little mouth becomes a small mean grin with two tiny pointed fangs; (d) the soft wavy hem becomes a toothed hem of five or six sharp zigzag points. Still cute, never realistic or scary. IMPORTANT: this applies to ALL FOUR columns of EVERY row, also to the NORMAL ghost columns 1 and 2: even though the attached normal ghost has plain round dot eyes and a small round mouth, its stronger shapes MUST show angry slanted eyebrows, angry narrowed eyes and the fanged grin (a normal ghost never keeps the round dot face in SHAPE 1 or SHAPE 2). Eyes glow warm yellow-white in every shape of every column.
SHAPE 2, "CLAWED" (columns 2 and 4): the SAME ghost with everything of SHAPE 1 (horns, sharper eyebrows, fangs, toothed hem) PLUS: (a) two short, stubby arms hanging down along the two sides of the body, pressed close to the body, each ending in three small pointed pale claws; the arms stick out at most 8 percent of the body width beyond the body outline; (b) the toothed hem becomes flame-like: the hem points curl into small spiky flame tongues, slightly lighter and warmer at the very tips; (c) bright GLOWING eyes: the eyes shine warm yellow-white with a soft glow that stays inside the head; (d) the horns are a little longer than in SHAPE 1 but still small straight cones. It must read as the first ghost, grown stronger and more dangerous.
PROPORTION RULE (very important, armour plates are laid over the picture by code at fixed spots): the BODY of every shape (dome head, both eyes, mouth, chest and belly) keeps exactly the size, width, height and position of the attached ghost of the same column: the same dome, the same face spot, the same chest. Only the additions listed above go on top of it. The horns add at most 12 percent to the total height; the whole picture stays slim (about 1.25 times as tall as wide). The accessory of the country is IDENTICAL to the attached picture (same shape, colours and place).
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Kenya): accessory family (copy it from the attached pictures): a wide beaded collar and head band in red, blue and yellow beads. Body tone: savanna red.
ROW 2 (Etiyopya): accessory family (copy it from the attached pictures): a white woven shawl with a green-and-gold woven border. Body tone: warm coffee brown.
ROW 3 (Sudan): accessory family (copy it from the attached pictures): a light white cotton shoulder cloth and a woven straw medallion. Body tone: pale desert cream.
ROW 4 (Mısır): accessory family (copy it from the attached pictures): a striped blue-and-gold headcloth with a small lotus-flower badge. Body tone: nile turquoise. NO eagle and no red-white-black stripes; horns are straight little cones.
```

### SK07: Yemen, Suudi Arabistan, Filistin, Irak (saydam, 4 satır × 4 şekil)

Satır 1, Yemen (YE): dokuma kuşak ve yün kep; gövde tonu honey brown.
Satır 2, Suudi Arabistan (SA): hurma lifi şapka, sadu kuşak; gövde tonu sandy gold.
Satır 3, Filistin (PS): çapraz dikiş işleme, zeytin dalı; gövde tonu olive green.
Satır 4, Irak (IQ): kamış şapka, dokuma atkı; gövde tonu date-palm gold.

Ekler: `www/gorsel/hayalet-normal-ye.webp`, `www/gorsel/hayalet-atici-ye.webp`, `www/gorsel/hayalet-normal-sa.webp`, `www/gorsel/hayalet-atici-sa.webp`, `www/gorsel/hayalet-normal-ps.webp`, `www/gorsel/hayalet-atici-ps.webp`, `www/gorsel/hayalet-normal-iq.webp`, `www/gorsel/hayalet-atici-iq.webp`, `gorsel/hamsekil/SK01.png`.
Kesim: satırlar sırasıyla YE, SA, PS, IQ; sütunlar normal-s1, normal-s2, atıcı-s1, atıcı-s2.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY and to make stronger: pictures 1-2: the normal ghost and the shooter ghost of ROW 1 (Yemen); pictures 3-4: the normal ghost and the shooter ghost of ROW 2 (Suudi Arabistan); pictures 5-6: the normal ghost and the shooter ghost of ROW 3 (Filistin); pictures 7-8: the normal ghost and the shooter ghost of ROW 4 (Irak). The LAST attached picture is an APPROVED EXAMPLE SHEET of the same kind (other countries): copy only its design language of how SHAPE 1 and SHAPE 2 change a ghost, never its countries, colours or accessories.
All the single ghost pictures are squashed into squares; do not copy their proportions, but keep the slim ghost proportion described
below. Original art only: no existing game's, film's or brand's characters.

Sheet SK07: STRONGER SHAPES of the ordinary ghost and the shooter ghost for a cute, slightly spooky children's video game (2D illustrated
sprite art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no
human faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 25 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 16 in total, nothing else. Each ghost is about 75 percent of its cell
in height.

THE FOUR COLUMNS (the same in every row): column 1 = the NORMAL ghost in SHAPE 1; column 2 = the NORMAL ghost in SHAPE 2; column 3 = the
SHOOTER ghost in SHAPE 1; column 4 = the SHOOTER ghost in SHAPE 2. The normal and the shooter of a row are the two attached pictures of that
row (same body tone, same accessory); the shooter keeps its deeper, more saturated tone and its angry face.
SHAPE 1, "SHARP" (columns 1 and 3): the SAME ghost as its attached picture, a little more menacing. Added: (a) two small pointed horns, straight short cones in a darker shade of the body tone, on the UPPER LEFT and UPPER RIGHT corners of the dome (never in the top centre: the top centre of the head stays free for the accessory and for an armour plate); (b) clearly sharper, deeper slanted eyebrows (the normal ghost gets eyebrows it did not have; the shooter's eyebrows get deeper and sharper); (c) the little mouth becomes a small mean grin with two tiny pointed fangs; (d) the soft wavy hem becomes a toothed hem of five or six sharp zigzag points. Still cute, never realistic or scary. IMPORTANT: this applies to ALL FOUR columns of EVERY row, also to the NORMAL ghost columns 1 and 2: even though the attached normal ghost has plain round dot eyes and a small round mouth, its stronger shapes MUST show angry slanted eyebrows, angry narrowed eyes and the fanged grin (a normal ghost never keeps the round dot face in SHAPE 1 or SHAPE 2). Eyes glow warm yellow-white in every shape of every column.
SHAPE 2, "CLAWED" (columns 2 and 4): the SAME ghost with everything of SHAPE 1 (horns, sharper eyebrows, fangs, toothed hem) PLUS: (a) two short, stubby arms hanging down along the two sides of the body, pressed close to the body, each ending in three small pointed pale claws; the arms stick out at most 8 percent of the body width beyond the body outline; (b) the toothed hem becomes flame-like: the hem points curl into small spiky flame tongues, slightly lighter and warmer at the very tips; (c) bright GLOWING eyes: the eyes shine warm yellow-white with a soft glow that stays inside the head; (d) the horns are a little longer than in SHAPE 1 but still small straight cones. It must read as the first ghost, grown stronger and more dangerous.
PROPORTION RULE (very important, armour plates are laid over the picture by code at fixed spots): the BODY of every shape (dome head, both eyes, mouth, chest and belly) keeps exactly the size, width, height and position of the attached ghost of the same column: the same dome, the same face spot, the same chest. Only the additions listed above go on top of it. The horns add at most 12 percent to the total height; the whole picture stays slim (about 1.25 times as tall as wide). The accessory of the country is IDENTICAL to the attached picture (same shape, colours and place).
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Yemen): accessory family (copy it from the attached pictures): a striped hand-woven sash with a plain round brass buckle (no dagger, no knife, no weapon of any kind) and a small round brown wool cap. Body tone: honey brown. NO dagger, no knife, no weapon of any kind; no red-white-black stripes.
ROW 2 (Suudi Arabistan): accessory family (copy it from the attached pictures): a small date-palm-fibre woven hat and a red, black and cream woven belt with a plain round buckle (no dagger, no knife, no weapon of any kind). Body tone: sandy gold. NO text, no sword, no dagger and no green flag-like panel.
ROW 3 (Filistin): accessory family (copy it from the attached pictures): a small wreath of olive leaves on the head and a collar with red-and-orange cross-stitch embroidery; NO checkered or patterned headscarf of any kind and no scarf over the head. Body tone: olive green. NO red-green-black-white together and no scarf over the head.
ROW 4 (Irak): accessory family (copy it from the attached pictures): a woven reed hat and a river-blue woven scarf. Body tone: date-palm gold.
```

### SK08: İran, Özbekistan, Afganistan, Pakistan (saydam, 4 satır × 4 şekil)

Satır 1, İran (IR): kilim desenli kep; gövde tonu turquoise.
Satır 2, Özbekistan (UZ): ikat şal ve nakışlı kep; gövde tonu azure blue.
Satır 3, Afganistan (AF): aynalı işleme yaka ve kep; gövde tonu ruby red.
Satır 4, Pakistan (PK): ajrak şalı, boyalı çiçek; gövde tonu marigold yellow.

Ekler: `www/gorsel/hayalet-normal-ir.webp`, `www/gorsel/hayalet-atici-ir.webp`, `www/gorsel/hayalet-normal-uz.webp`, `www/gorsel/hayalet-atici-uz.webp`, `www/gorsel/hayalet-normal-af.webp`, `www/gorsel/hayalet-atici-af.webp`, `www/gorsel/hayalet-normal-pk.webp`, `www/gorsel/hayalet-atici-pk.webp`, `gorsel/hamsekil/SK01.png`.
Kesim: satırlar sırasıyla IR, UZ, AF, PK; sütunlar normal-s1, normal-s2, atıcı-s1, atıcı-s2.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY and to make stronger: pictures 1-2: the normal ghost and the shooter ghost of ROW 1 (İran); pictures 3-4: the normal ghost and the shooter ghost of ROW 2 (Özbekistan); pictures 5-6: the normal ghost and the shooter ghost of ROW 3 (Afganistan); pictures 7-8: the normal ghost and the shooter ghost of ROW 4 (Pakistan). The LAST attached picture is an APPROVED EXAMPLE SHEET of the same kind (other countries): copy only its design language of how SHAPE 1 and SHAPE 2 change a ghost, never its countries, colours or accessories.
All the single ghost pictures are squashed into squares; do not copy their proportions, but keep the slim ghost proportion described
below. Original art only: no existing game's, film's or brand's characters.

Sheet SK08: STRONGER SHAPES of the ordinary ghost and the shooter ghost for a cute, slightly spooky children's video game (2D illustrated
sprite art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no
human faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 25 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 16 in total, nothing else. Each ghost is about 75 percent of its cell
in height.

THE FOUR COLUMNS (the same in every row): column 1 = the NORMAL ghost in SHAPE 1; column 2 = the NORMAL ghost in SHAPE 2; column 3 = the
SHOOTER ghost in SHAPE 1; column 4 = the SHOOTER ghost in SHAPE 2. The normal and the shooter of a row are the two attached pictures of that
row (same body tone, same accessory); the shooter keeps its deeper, more saturated tone and its angry face.
SHAPE 1, "SHARP" (columns 1 and 3): the SAME ghost as its attached picture, a little more menacing. Added: (a) two small pointed horns, straight short cones in a darker shade of the body tone, on the UPPER LEFT and UPPER RIGHT corners of the dome (never in the top centre: the top centre of the head stays free for the accessory and for an armour plate); (b) clearly sharper, deeper slanted eyebrows (the normal ghost gets eyebrows it did not have; the shooter's eyebrows get deeper and sharper); (c) the little mouth becomes a small mean grin with two tiny pointed fangs; (d) the soft wavy hem becomes a toothed hem of five or six sharp zigzag points. Still cute, never realistic or scary. IMPORTANT: this applies to ALL FOUR columns of EVERY row, also to the NORMAL ghost columns 1 and 2: even though the attached normal ghost has plain round dot eyes and a small round mouth, its stronger shapes MUST show angry slanted eyebrows, angry narrowed eyes and the fanged grin (a normal ghost never keeps the round dot face in SHAPE 1 or SHAPE 2). Eyes glow warm yellow-white in every shape of every column.
SHAPE 2, "CLAWED" (columns 2 and 4): the SAME ghost with everything of SHAPE 1 (horns, sharper eyebrows, fangs, toothed hem) PLUS: (a) two short, stubby arms hanging down along the two sides of the body, pressed close to the body, each ending in three small pointed pale claws; the arms stick out at most 8 percent of the body width beyond the body outline; (b) the toothed hem becomes flame-like: the hem points curl into small spiky flame tongues, slightly lighter and warmer at the very tips; (c) bright GLOWING eyes: the eyes shine warm yellow-white with a soft glow that stays inside the head; (d) the horns are a little longer than in SHAPE 1 but still small straight cones. It must read as the first ghost, grown stronger and more dangerous.
PROPORTION RULE (very important, armour plates are laid over the picture by code at fixed spots): the BODY of every shape (dome head, both eyes, mouth, chest and belly) keeps exactly the size, width, height and position of the attached ghost of the same column: the same dome, the same face spot, the same chest. Only the additions listed above go on top of it. The horns add at most 12 percent to the total height; the whole picture stays slim (about 1.25 times as tall as wide). The accessory of the country is IDENTICAL to the attached picture (same shape, colours and place).
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (İran): accessory family (copy it from the attached pictures): a small cap in a geometric kilim pattern in turquoise and yellow. Body tone: turquoise. NO green-white-red together anywhere.
ROW 2 (Özbekistan): accessory family (copy it from the attached pictures): an ikat-patterned shawl and a small square embroidered cap. Body tone: azure blue.
ROW 3 (Afganistan): accessory family (copy it from the attached pictures): a collar with tiny mirror-embroidery and a small mirrored cap in red. Body tone: ruby red.
ROW 4 (Pakistan): accessory family (copy it from the attached pictures): a deep-blue and crimson block-print ajrak shawl and a small painted-flower badge. Body tone: marigold yellow. NO crescent moon and NO star anywhere; horns are straight little cones.
```

### SK09: Hindistan, Bangladeş, Myanmar, Tayland (saydam, 4 satır × 4 şekil)

Satır 1, Hindistan (IN): altın kenarlı ipek şal; gövde tonu blossom pink.
Satır 2, Bangladeş (BD): kantha dikişli atkı, nilüfer; gövde tonu river green-blue.
Satır 3, Myanmar (MM): ipek baş sargısı; gövde tonu orchid purple.
Satır 4, Tayland (TH): ipek kuşak ve orkide; gövde tonu tangerine orange.

Ekler: `www/gorsel/hayalet-normal-in.webp`, `www/gorsel/hayalet-atici-in.webp`, `www/gorsel/hayalet-normal-bd.webp`, `www/gorsel/hayalet-atici-bd.webp`, `www/gorsel/hayalet-normal-mm.webp`, `www/gorsel/hayalet-atici-mm.webp`, `www/gorsel/hayalet-normal-th.webp`, `www/gorsel/hayalet-atici-th.webp`, `gorsel/hamsekil/SK01.png`.
Kesim: satırlar sırasıyla IN, BD, MM, TH; sütunlar normal-s1, normal-s2, atıcı-s1, atıcı-s2.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY and to make stronger: pictures 1-2: the normal ghost and the shooter ghost of ROW 1 (Hindistan); pictures 3-4: the normal ghost and the shooter ghost of ROW 2 (Bangladeş); pictures 5-6: the normal ghost and the shooter ghost of ROW 3 (Myanmar); pictures 7-8: the normal ghost and the shooter ghost of ROW 4 (Tayland). The LAST attached picture is an APPROVED EXAMPLE SHEET of the same kind (other countries): copy only its design language of how SHAPE 1 and SHAPE 2 change a ghost, never its countries, colours or accessories.
All the single ghost pictures are squashed into squares; do not copy their proportions, but keep the slim ghost proportion described
below. Original art only: no existing game's, film's or brand's characters.

Sheet SK09: STRONGER SHAPES of the ordinary ghost and the shooter ghost for a cute, slightly spooky children's video game (2D illustrated
sprite art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no
human faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 25 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 16 in total, nothing else. Each ghost is about 75 percent of its cell
in height.

THE FOUR COLUMNS (the same in every row): column 1 = the NORMAL ghost in SHAPE 1; column 2 = the NORMAL ghost in SHAPE 2; column 3 = the
SHOOTER ghost in SHAPE 1; column 4 = the SHOOTER ghost in SHAPE 2. The normal and the shooter of a row are the two attached pictures of that
row (same body tone, same accessory); the shooter keeps its deeper, more saturated tone and its angry face.
SHAPE 1, "SHARP" (columns 1 and 3): the SAME ghost as its attached picture, a little more menacing. Added: (a) two small pointed horns, straight short cones in a darker shade of the body tone, on the UPPER LEFT and UPPER RIGHT corners of the dome (never in the top centre: the top centre of the head stays free for the accessory and for an armour plate); (b) clearly sharper, deeper slanted eyebrows (the normal ghost gets eyebrows it did not have; the shooter's eyebrows get deeper and sharper); (c) the little mouth becomes a small mean grin with two tiny pointed fangs; (d) the soft wavy hem becomes a toothed hem of five or six sharp zigzag points. Still cute, never realistic or scary. IMPORTANT: this applies to ALL FOUR columns of EVERY row, also to the NORMAL ghost columns 1 and 2: even though the attached normal ghost has plain round dot eyes and a small round mouth, its stronger shapes MUST show angry slanted eyebrows, angry narrowed eyes and the fanged grin (a normal ghost never keeps the round dot face in SHAPE 1 or SHAPE 2). Eyes glow warm yellow-white in every shape of every column.
SHAPE 2, "CLAWED" (columns 2 and 4): the SAME ghost with everything of SHAPE 1 (horns, sharper eyebrows, fangs, toothed hem) PLUS: (a) two short, stubby arms hanging down along the two sides of the body, pressed close to the body, each ending in three small pointed pale claws; the arms stick out at most 8 percent of the body width beyond the body outline; (b) the toothed hem becomes flame-like: the hem points curl into small spiky flame tongues, slightly lighter and warmer at the very tips; (c) bright GLOWING eyes: the eyes shine warm yellow-white with a soft glow that stays inside the head; (d) the horns are a little longer than in SHAPE 1 but still small straight cones. It must read as the first ghost, grown stronger and more dangerous.
PROPORTION RULE (very important, armour plates are laid over the picture by code at fixed spots): the BODY of every shape (dome head, both eyes, mouth, chest and belly) keeps exactly the size, width, height and position of the attached ghost of the same column: the same dome, the same face spot, the same chest. Only the additions listed above go on top of it. The horns add at most 12 percent to the total height; the whole picture stays slim (about 1.25 times as tall as wide). The accessory of the country is IDENTICAL to the attached picture (same shape, colours and place).
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Hindistan): accessory family (copy it from the attached pictures): a gold-bordered pink and orange silk scarf wrapped over the head. Body tone: blossom pink. NO wheel or spoked-circle shape anywhere; no saffron-white-green stripes.
ROW 2 (Bangladeş): accessory family (copy it from the attached pictures): a patchwork kantha-stitch scarf in blue and cream and a small water-lily badge. Body tone: river green-blue.
ROW 3 (Myanmar): accessory family (copy it from the attached pictures): a pleated silk head wrap with a wing-shaped knot in gold and purple. Body tone: orchid purple.
ROW 4 (Tayland): accessory family (copy it from the attached pictures): an orange-and-gold silk sash and a tiny orchid flower in the hair. Body tone: tangerine orange.
```

### SK10: Malezya, Endonezya, Filipinler, Vietnam (saydam, 4 satır × 4 şekil)

Satır 1, Malezya (MY): songket altın dokuma başlık; gövde tonu lagoon teal.
Satır 2, Endonezya (ID): batik desenli başlık; gövde tonu leaf green.
Satır 3, Filipinler (PH): geniş hasır salakot; gövde tonu sky and sand.
Satır 4, Vietnam (VN): koni hasır şapka; gövde tonu golden yellow.

Ekler: `www/gorsel/hayalet-normal-my.webp`, `www/gorsel/hayalet-atici-my.webp`, `www/gorsel/hayalet-normal-id.webp`, `www/gorsel/hayalet-atici-id.webp`, `www/gorsel/hayalet-normal-ph.webp`, `www/gorsel/hayalet-atici-ph.webp`, `www/gorsel/hayalet-normal-vn.webp`, `www/gorsel/hayalet-atici-vn.webp`, `gorsel/hamsekil/SK01.png`.
Kesim: satırlar sırasıyla MY, ID, PH, VN; sütunlar normal-s1, normal-s2, atıcı-s1, atıcı-s2.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY and to make stronger: pictures 1-2: the normal ghost and the shooter ghost of ROW 1 (Malezya); pictures 3-4: the normal ghost and the shooter ghost of ROW 2 (Endonezya); pictures 5-6: the normal ghost and the shooter ghost of ROW 3 (Filipinler); pictures 7-8: the normal ghost and the shooter ghost of ROW 4 (Vietnam). The LAST attached picture is an APPROVED EXAMPLE SHEET of the same kind (other countries): copy only its design language of how SHAPE 1 and SHAPE 2 change a ghost, never its countries, colours or accessories.
All the single ghost pictures are squashed into squares; do not copy their proportions, but keep the slim ghost proportion described
below. Original art only: no existing game's, film's or brand's characters.

Sheet SK10: STRONGER SHAPES of the ordinary ghost and the shooter ghost for a cute, slightly spooky children's video game (2D illustrated
sprite art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no
human faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 25 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 16 in total, nothing else. Each ghost is about 75 percent of its cell
in height.

THE FOUR COLUMNS (the same in every row): column 1 = the NORMAL ghost in SHAPE 1; column 2 = the NORMAL ghost in SHAPE 2; column 3 = the
SHOOTER ghost in SHAPE 1; column 4 = the SHOOTER ghost in SHAPE 2. The normal and the shooter of a row are the two attached pictures of that
row (same body tone, same accessory); the shooter keeps its deeper, more saturated tone and its angry face.
SHAPE 1, "SHARP" (columns 1 and 3): the SAME ghost as its attached picture, a little more menacing. Added: (a) two small pointed horns, straight short cones in a darker shade of the body tone, on the UPPER LEFT and UPPER RIGHT corners of the dome (never in the top centre: the top centre of the head stays free for the accessory and for an armour plate); (b) clearly sharper, deeper slanted eyebrows (the normal ghost gets eyebrows it did not have; the shooter's eyebrows get deeper and sharper); (c) the little mouth becomes a small mean grin with two tiny pointed fangs; (d) the soft wavy hem becomes a toothed hem of five or six sharp zigzag points. Still cute, never realistic or scary. IMPORTANT: this applies to ALL FOUR columns of EVERY row, also to the NORMAL ghost columns 1 and 2: even though the attached normal ghost has plain round dot eyes and a small round mouth, its stronger shapes MUST show angry slanted eyebrows, angry narrowed eyes and the fanged grin (a normal ghost never keeps the round dot face in SHAPE 1 or SHAPE 2). Eyes glow warm yellow-white in every shape of every column.
SHAPE 2, "CLAWED" (columns 2 and 4): the SAME ghost with everything of SHAPE 1 (horns, sharper eyebrows, fangs, toothed hem) PLUS: (a) two short, stubby arms hanging down along the two sides of the body, pressed close to the body, each ending in three small pointed pale claws; the arms stick out at most 8 percent of the body width beyond the body outline; (b) the toothed hem becomes flame-like: the hem points curl into small spiky flame tongues, slightly lighter and warmer at the very tips; (c) bright GLOWING eyes: the eyes shine warm yellow-white with a soft glow that stays inside the head; (d) the horns are a little longer than in SHAPE 1 but still small straight cones. It must read as the first ghost, grown stronger and more dangerous.
PROPORTION RULE (very important, armour plates are laid over the picture by code at fixed spots): the BODY of every shape (dome head, both eyes, mouth, chest and belly) keeps exactly the size, width, height and position of the attached ghost of the same column: the same dome, the same face spot, the same chest. Only the additions listed above go on top of it. The horns add at most 12 percent to the total height; the whole picture stays slim (about 1.25 times as tall as wide). The accessory of the country is IDENTICAL to the attached picture (same shape, colours and place).
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Malezya): accessory family (copy it from the attached pictures): a folded songket headcloth in gold and red thread. Body tone: lagoon teal.
ROW 2 (Endonezya): accessory family (copy it from the attached pictures): a small batik-patterned brown-and-cream head cap. Body tone: leaf green.
ROW 3 (Filipinler): accessory family (copy it from the attached pictures): a wide cone-shaped woven salakot hat in pale straw colour. Body tone: sky and sand.
ROW 4 (Vietnam): accessory family (copy it from the attached pictures): a cone-shaped woven palm-leaf hat with a ribbon. Body tone: golden yellow. NO star anywhere; keep the cone hat and its ribbon only.
```

### SK11: Çin, Güney Kore, Japonya, Rusya (saydam, 4 satır × 4 şekil)

Satır 1, Çin (CN): ipek düğüm kuşağı; gövde tonu lacquer red.
Satır 2, Güney Kore (KR): çok renkli şerit atkı ve kurdele; gövde tonu pastel pink-blue.
Satır 3, Japonya (JP): bohça bezi atkı, kiraz çiçeği; gövde tonu cherry blossom pink.
Satır 4, Rusya (RU): işlemeli başlık, mavi-beyaz desen; gövde tonu snow blue.

Ekler: `www/gorsel/hayalet-normal-cn.webp`, `www/gorsel/hayalet-atici-cn.webp`, `www/gorsel/hayalet-normal-kr.webp`, `www/gorsel/hayalet-atici-kr.webp`, `www/gorsel/hayalet-normal-jp.webp`, `www/gorsel/hayalet-atici-jp.webp`, `www/gorsel/hayalet-normal-ru.webp`, `www/gorsel/hayalet-atici-ru.webp`, `gorsel/hamsekil/SK01.png`.
Kesim: satırlar sırasıyla CN, KR, JP, RU; sütunlar normal-s1, normal-s2, atıcı-s1, atıcı-s2.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY and to make stronger: pictures 1-2: the normal ghost and the shooter ghost of ROW 1 (Çin); pictures 3-4: the normal ghost and the shooter ghost of ROW 2 (Güney Kore); pictures 5-6: the normal ghost and the shooter ghost of ROW 3 (Japonya); pictures 7-8: the normal ghost and the shooter ghost of ROW 4 (Rusya). The LAST attached picture is an APPROVED EXAMPLE SHEET of the same kind (other countries): copy only its design language of how SHAPE 1 and SHAPE 2 change a ghost, never its countries, colours or accessories.
All the single ghost pictures are squashed into squares; do not copy their proportions, but keep the slim ghost proportion described
below. Original art only: no existing game's, film's or brand's characters.

Sheet SK11: STRONGER SHAPES of the ordinary ghost and the shooter ghost for a cute, slightly spooky children's video game (2D illustrated
sprite art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no
human faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 25 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 16 in total, nothing else. Each ghost is about 75 percent of its cell
in height.

THE FOUR COLUMNS (the same in every row): column 1 = the NORMAL ghost in SHAPE 1; column 2 = the NORMAL ghost in SHAPE 2; column 3 = the
SHOOTER ghost in SHAPE 1; column 4 = the SHOOTER ghost in SHAPE 2. The normal and the shooter of a row are the two attached pictures of that
row (same body tone, same accessory); the shooter keeps its deeper, more saturated tone and its angry face.
SHAPE 1, "SHARP" (columns 1 and 3): the SAME ghost as its attached picture, a little more menacing. Added: (a) two small pointed horns, straight short cones in a darker shade of the body tone, on the UPPER LEFT and UPPER RIGHT corners of the dome (never in the top centre: the top centre of the head stays free for the accessory and for an armour plate); (b) clearly sharper, deeper slanted eyebrows (the normal ghost gets eyebrows it did not have; the shooter's eyebrows get deeper and sharper); (c) the little mouth becomes a small mean grin with two tiny pointed fangs; (d) the soft wavy hem becomes a toothed hem of five or six sharp zigzag points. Still cute, never realistic or scary. IMPORTANT: this applies to ALL FOUR columns of EVERY row, also to the NORMAL ghost columns 1 and 2: even though the attached normal ghost has plain round dot eyes and a small round mouth, its stronger shapes MUST show angry slanted eyebrows, angry narrowed eyes and the fanged grin (a normal ghost never keeps the round dot face in SHAPE 1 or SHAPE 2). Eyes glow warm yellow-white in every shape of every column.
SHAPE 2, "CLAWED" (columns 2 and 4): the SAME ghost with everything of SHAPE 1 (horns, sharper eyebrows, fangs, toothed hem) PLUS: (a) two short, stubby arms hanging down along the two sides of the body, pressed close to the body, each ending in three small pointed pale claws; the arms stick out at most 8 percent of the body width beyond the body outline; (b) the toothed hem becomes flame-like: the hem points curl into small spiky flame tongues, slightly lighter and warmer at the very tips; (c) bright GLOWING eyes: the eyes shine warm yellow-white with a soft glow that stays inside the head; (d) the horns are a little longer than in SHAPE 1 but still small straight cones. It must read as the first ghost, grown stronger and more dangerous.
PROPORTION RULE (very important, armour plates are laid over the picture by code at fixed spots): the BODY of every shape (dome head, both eyes, mouth, chest and belly) keeps exactly the size, width, height and position of the attached ghost of the same column: the same dome, the same face spot, the same chest. Only the additions listed above go on top of it. The horns add at most 12 percent to the total height; the whole picture stays slim (about 1.25 times as tall as wide). The accessory of the country is IDENTICAL to the attached picture (same shape, colours and place).
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Çin): accessory family (copy it from the attached pictures): a red-and-gold silk knot sash and a round stand-up collar. Body tone: lacquer red. NO star anywhere; keep the knot sash and the collar only.
ROW 2 (Güney Kore): accessory family (copy it from the attached pictures): a rainbow-striped sleeve-band scarf and two long pastel ribbon tails. Body tone: pastel pink-blue. NO red-and-blue circle swirl and no black bar groups; keep the pastel stripes and ribbons only.
ROW 3 (Japonya): accessory family (copy it from the attached pictures): a navy-and-pink wrapping-cloth scarf and a cherry-blossom hair clip. Body tone: cherry blossom pink. NO red circle or sun disc anywhere; keep the pink and navy cloth and the blossom only.
ROW 4 (Rusya): accessory family (copy it from the attached pictures): a small embroidered gold-and-teal half-crown headpiece and a blue-and-white painted-pattern scarf. Body tone: snow blue. NO blue-white-red together anywhere; keep the gold-and-teal headpiece and blue-and-white painted pattern only.
```

### SK12: Kanada, ABD, Meksika, Kolombiya (saydam, 4 satır × 4 şekil)

Satır 1, Kanada (CA): kürklü şapka, kareli atkı; gövde tonu cream and red.
Satır 2, ABD (US): kovboy şapkası, bandana; gövde tonu desert orange.
Satır 3, Meksika (MX): sombrero, kâğıt süs; gövde tonu magenta pink and teal.
Satır 4, Kolombiya (CO): desenli hasır şapka; gövde tonu emerald green.

Ekler: `www/gorsel/hayalet-normal-ca.webp`, `www/gorsel/hayalet-atici-ca.webp`, `www/gorsel/hayalet-normal-us.webp`, `www/gorsel/hayalet-atici-us.webp`, `www/gorsel/hayalet-normal-mx.webp`, `www/gorsel/hayalet-atici-mx.webp`, `www/gorsel/hayalet-normal-co.webp`, `www/gorsel/hayalet-atici-co.webp`, `gorsel/hamsekil/SK01.png`.
Kesim: satırlar sırasıyla CA, US, MX, CO; sütunlar normal-s1, normal-s2, atıcı-s1, atıcı-s2.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY and to make stronger: pictures 1-2: the normal ghost and the shooter ghost of ROW 1 (Kanada); pictures 3-4: the normal ghost and the shooter ghost of ROW 2 (ABD); pictures 5-6: the normal ghost and the shooter ghost of ROW 3 (Meksika); pictures 7-8: the normal ghost and the shooter ghost of ROW 4 (Kolombiya). The LAST attached picture is an APPROVED EXAMPLE SHEET of the same kind (other countries): copy only its design language of how SHAPE 1 and SHAPE 2 change a ghost, never its countries, colours or accessories.
All the single ghost pictures are squashed into squares; do not copy their proportions, but keep the slim ghost proportion described
below. Original art only: no existing game's, film's or brand's characters.

Sheet SK12: STRONGER SHAPES of the ordinary ghost and the shooter ghost for a cute, slightly spooky children's video game (2D illustrated
sprite art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no
human faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 25 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 16 in total, nothing else. Each ghost is about 75 percent of its cell
in height.

THE FOUR COLUMNS (the same in every row): column 1 = the NORMAL ghost in SHAPE 1; column 2 = the NORMAL ghost in SHAPE 2; column 3 = the
SHOOTER ghost in SHAPE 1; column 4 = the SHOOTER ghost in SHAPE 2. The normal and the shooter of a row are the two attached pictures of that
row (same body tone, same accessory); the shooter keeps its deeper, more saturated tone and its angry face.
SHAPE 1, "SHARP" (columns 1 and 3): the SAME ghost as its attached picture, a little more menacing. Added: (a) two small pointed horns, straight short cones in a darker shade of the body tone, on the UPPER LEFT and UPPER RIGHT corners of the dome (never in the top centre: the top centre of the head stays free for the accessory and for an armour plate); (b) clearly sharper, deeper slanted eyebrows (the normal ghost gets eyebrows it did not have; the shooter's eyebrows get deeper and sharper); (c) the little mouth becomes a small mean grin with two tiny pointed fangs; (d) the soft wavy hem becomes a toothed hem of five or six sharp zigzag points. Still cute, never realistic or scary. IMPORTANT: this applies to ALL FOUR columns of EVERY row, also to the NORMAL ghost columns 1 and 2: even though the attached normal ghost has plain round dot eyes and a small round mouth, its stronger shapes MUST show angry slanted eyebrows, angry narrowed eyes and the fanged grin (a normal ghost never keeps the round dot face in SHAPE 1 or SHAPE 2). Eyes glow warm yellow-white in every shape of every column.
SHAPE 2, "CLAWED" (columns 2 and 4): the SAME ghost with everything of SHAPE 1 (horns, sharper eyebrows, fangs, toothed hem) PLUS: (a) two short, stubby arms hanging down along the two sides of the body, pressed close to the body, each ending in three small pointed pale claws; the arms stick out at most 8 percent of the body width beyond the body outline; (b) the toothed hem becomes flame-like: the hem points curl into small spiky flame tongues, slightly lighter and warmer at the very tips; (c) bright GLOWING eyes: the eyes shine warm yellow-white with a soft glow that stays inside the head; (d) the horns are a little longer than in SHAPE 1 but still small straight cones. It must read as the first ghost, grown stronger and more dangerous.
PROPORTION RULE (very important, armour plates are laid over the picture by code at fixed spots): the BODY of every shape (dome head, both eyes, mouth, chest and belly) keeps exactly the size, width, height and position of the attached ghost of the same column: the same dome, the same face spot, the same chest. Only the additions listed above go on top of it. The horns add at most 12 percent to the total height; the whole picture stays slim (about 1.25 times as tall as wide). The accessory of the country is IDENTICAL to the attached picture (same shape, colours and place).
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Kanada): accessory family (copy it from the attached pictures): a fur-trimmed ear-flap hat and a red-and-black checked scarf. Body tone: cream and red. NO maple leaf and no leaf emblem anywhere; plain checked fabric and fur trim only.
ROW 2 (ABD): accessory family (copy it from the attached pictures): a small wide-brim cowboy hat and a knotted bandana scarf. Body tone: desert orange. NO stars anywhere (not on the hat, not on armour spikes); plain brass studs, stitching and a plain buckle only.
ROW 3 (Meksika): accessory family (copy it from the attached pictures): a small wide-brim embroidered sombrero and a tiny strand of colourful paper-cut bunting. Body tone: magenta pink and teal. NO eagle, no green-white-red together anywhere.
ROW 4 (Kolombiya): accessory family (copy it from the attached pictures): a black-and-white patterned woven straw hat. Body tone: emerald green. NO yellow-blue-red together anywhere.
```

### SK13: Peru, Brezilya, Arjantin, Klasik oyun (saydam, 4 satır × 4 şekil)

Satır 1, Peru (PE): kulaklı örgü kep; gövde tonu terracotta orange.
Satır 2, Brezilya (BR): tropik çiçek tacı; gövde tonu rainforest green.
Satır 3, Arjantin (AR): bere ve boyun bezi; gövde tonu copper gold.
Satır 4, Klasik oyun (GENEL): aksesuarsız genel hayalet; gövde tonu the exact soft lilac-purple of the attached generic ghosts.

Ekler: `www/gorsel/hayalet-normal-pe.webp`, `www/gorsel/hayalet-atici-pe.webp`, `www/gorsel/hayalet-normal-br.webp`, `www/gorsel/hayalet-atici-br.webp`, `www/gorsel/hayalet-normal-ar.webp`, `www/gorsel/hayalet-atici-ar.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-atici.webp`, `gorsel/hamsekil/SK01.png`.
Kesim: satırlar sırasıyla PE, BR, AR, GENEL; sütunlar normal-s1, normal-s2, atıcı-s1, atıcı-s2.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY and to make stronger: pictures 1-2: the normal ghost and the shooter ghost of ROW 1 (Peru); pictures 3-4: the normal ghost and the shooter ghost of ROW 2 (Brezilya); pictures 5-6: the normal ghost and the shooter ghost of ROW 3 (Arjantin); pictures 7-8: the normal ghost and the shooter ghost of ROW 4 (Klasik oyun). The LAST attached picture is an APPROVED EXAMPLE SHEET of the same kind (other countries): copy only its design language of how SHAPE 1 and SHAPE 2 change a ghost, never its countries, colours or accessories.
All the single ghost pictures are squashed into squares; do not copy their proportions, but keep the slim ghost proportion described
below. Original art only: no existing game's, film's or brand's characters.

Sheet SK13: STRONGER SHAPES of the ordinary ghost and the shooter ghost for a cute, slightly spooky children's video game (2D illustrated
sprite art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no
human faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 25 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 16 in total, nothing else. Each ghost is about 75 percent of its cell
in height.

THE FOUR COLUMNS (the same in every row): column 1 = the NORMAL ghost in SHAPE 1; column 2 = the NORMAL ghost in SHAPE 2; column 3 = the
SHOOTER ghost in SHAPE 1; column 4 = the SHOOTER ghost in SHAPE 2. The normal and the shooter of a row are the two attached pictures of that
row (same body tone, same accessory); the shooter keeps its deeper, more saturated tone and its angry face.
SHAPE 1, "SHARP" (columns 1 and 3): the SAME ghost as its attached picture, a little more menacing. Added: (a) two small pointed horns, straight short cones in a darker shade of the body tone, on the UPPER LEFT and UPPER RIGHT corners of the dome (never in the top centre: the top centre of the head stays free for the accessory and for an armour plate); (b) clearly sharper, deeper slanted eyebrows (the normal ghost gets eyebrows it did not have; the shooter's eyebrows get deeper and sharper); (c) the little mouth becomes a small mean grin with two tiny pointed fangs; (d) the soft wavy hem becomes a toothed hem of five or six sharp zigzag points. Still cute, never realistic or scary. IMPORTANT: this applies to ALL FOUR columns of EVERY row, also to the NORMAL ghost columns 1 and 2: even though the attached normal ghost has plain round dot eyes and a small round mouth, its stronger shapes MUST show angry slanted eyebrows, angry narrowed eyes and the fanged grin (a normal ghost never keeps the round dot face in SHAPE 1 or SHAPE 2). Eyes glow warm yellow-white in every shape of every column.
SHAPE 2, "CLAWED" (columns 2 and 4): the SAME ghost with everything of SHAPE 1 (horns, sharper eyebrows, fangs, toothed hem) PLUS: (a) two short, stubby arms hanging down along the two sides of the body, pressed close to the body, each ending in three small pointed pale claws; the arms stick out at most 8 percent of the body width beyond the body outline; (b) the toothed hem becomes flame-like: the hem points curl into small spiky flame tongues, slightly lighter and warmer at the very tips; (c) bright GLOWING eyes: the eyes shine warm yellow-white with a soft glow that stays inside the head; (d) the horns are a little longer than in SHAPE 1 but still small straight cones. It must read as the first ghost, grown stronger and more dangerous.
PROPORTION RULE (very important, armour plates are laid over the picture by code at fixed spots): the BODY of every shape (dome head, both eyes, mouth, chest and belly) keeps exactly the size, width, height and position of the attached ghost of the same column: the same dome, the same face spot, the same chest. Only the additions listed above go on top of it. The horns add at most 12 percent to the total height; the whole picture stays slim (about 1.25 times as tall as wide). The accessory of the country is IDENTICAL to the attached picture (same shape, colours and place).
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Peru): accessory family (copy it from the attached pictures): a knitted ear-flap chullo cap in red and yellow geometric patterns. Body tone: terracotta orange.
ROW 2 (Brezilya): accessory family (copy it from the attached pictures): a tropical flower crown with a few bright feathers and a colourful ribbon. Body tone: rainforest green. NO green-yellow-blue circle or banner shape anywhere.
ROW 3 (Arjantin): accessory family (copy it from the attached pictures): a small flat brown beret and a knotted neckerchief. Body tone: copper gold. NO sky-blue-and-white stripes and no sun face anywhere.
ROW 4 (Klasik oyun): accessory family (copy it from the attached pictures): NO accessory at all (the plain ghost). Body tone: the exact soft lilac-purple of the attached generic ghosts.
```
