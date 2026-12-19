# Hayalet Avcıları: Dünya Turu ülke elit hayaletleri için ChatGPT istem paketi (EL01–EL26)

Hazırlandı: 2 Aralık 2026 (KAR2). Tasarım ve ülke tablosu: `gorsel/ULKEELIT-SARTNAME.md`. Bu dosya yalnız paftaların istemlerini taşır.
Üretici: `python3 araclar/ulkeelit_istem.py` (bu dosyayı yeniden yazar; elle düzenleme).

## Kurallar

- Bütün görseller ChatGPT'den gelir; Claude çizmez, yalnız paftayı keser.
- Pafta 1536 × 1024, saydam. **4 sütun × 4 satır** (hücre 384 × 256). Her ülke 2 satır × 4 sütun; soldan sağa, yukarıdan aşağıya:
  kalkanlı, ışınlanan, bölünen, çağıran / atılgan, aynalı, gölge, şifacı. 26 pafta, 51 ülke × 8 = 408 resim; EL26 tek ülkelidir (üst iki satır).
- Bağlı bileşen kesimiyle uyumlu: her öğe tek parça, hücresinin ortasında, her kenarda en az 20 px boşluk, öğeler birbirine değmez.
- İçerik kuralı: bayrak, yazı, dinî simge ya da yapı, gerçek silah, insan yüzü, klişe yok.
- Codex bazı sözcükleri işlev tarifi sanıp reddedebilir; istemlerde yalnız "2D illustrated sprite art for a cute children's video
  game" dili kullanılır.

## Üretim (bulut, Codex; aynı anda tek istek, paftalar sırayla)

```
CODEX_ISTEM=CHATGPT-ISTEMI-ULKEELIT.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamelit \
  python3 araclar/codex_gorsel.py EL01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek EL01` (tablo: `ELIT_PAFTALAR`). Çıktı: `elit-<tür>-<kod küçük>.webp` (uzun kenar 192).

## Paftalar

### EL01: Türkiye, Ukrayna (saydam, 2 ülke × 8 elit)

Satır 1-2, Türkiye (TR): tepede lale ve dokuma kuşak; çini turkuazı; gövde tonu soft turquoise-blue.
Satır 3-4, Ukrayna (UA): çiçek tacı ve işlemeli şerit; gövde tonu warm cream.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-tr.webp`, `www/gorsel/hayalet-normal-ua.webp`.
Kesim: ülkeler TR, UA (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL01: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Türkiye): accessory family: one red tulip flower with a green leaf tucked on top of the head and a woven red-and-gold patterned sash; no hat. Body tone of this country's ghosts: soft turquoise-blue.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Ukrayna): accessory family: a little wreath of daisies and poppies with green leaves and a cross-stitch embroidered ribbon in red and black; any hanging wreath ribbons are pink and orange. Body tone of this country's ghosts: warm cream.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL02: Polonya, Almanya (saydam, 2 ülke × 8 elit)

Satır 1-2, Polonya (PL): Krakowiak şapkası, çiçekli kurdeleler; gövde tonu sky blue.
Satır 3-4, Almanya (DE): tüylü dağ şapkası ve askı; gövde tonu light sand beige.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-pl.webp`, `www/gorsel/hayalet-normal-de.webp`.
Kesim: ülkeler PL, DE (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL02: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Polonya): accessory family: a small cap with a bunch of colourful flowers and green, orange and pink paper ribbons, and a flower-embroidered vest trim. Body tone of this country's ghosts: sky blue.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Almanya): accessory family: a small green felt mountain hat with a feather and brown suspender straps. Body tone of this country's ghosts: light sand beige.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL03: Birleşik Krallık, Fransa (saydam, 2 ülke × 8 elit)

Satır 1-2, Birleşik Krallık (GB): ekose atkı ve ponponlu bere; gövde tonu moss green.
Satır 3-4, Fransa (FR): bere ve lavanta; gövde tonu lavender purple.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-gb.webp`, `www/gorsel/hayalet-normal-fr.webp`.
Kesim: ülkeler GB, FR (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL03: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Birleşik Krallık): accessory family: a tartan scarf in green and red and a small woollen bobble beret. Body tone of this country's ghosts: moss green.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Fransa): accessory family: a soft slouchy beret tilted to one side and a tiny sprig of lavender. Body tone of this country's ghosts: lavender purple.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL04: İtalya, İspanya (saydam, 2 ülke × 8 elit)

Satır 1-2, İtalya (IT): karnaval şapkası, altın şerit; gövde tonu warm teal.
Satır 3-4, İspanya (ES): karanfil tokası ve fırfır; gövde tonu coral red.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-it.webp`, `www/gorsel/hayalet-normal-es.webp`.
Kesim: ülkeler IT, ES (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL04: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (İtalya): accessory family: a small three-cornered carnival hat with gold trim and a curly ribbon. The curly ribbon and the trim are gold and teal ONLY: never red, white and green together anywhere. Body tone of this country's ghosts: warm teal.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (İspanya): accessory family: a red carnation hair-comb with a ruffled lace edge. Body tone of this country's ghosts: coral red.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL05: Fas, Cezayir (saydam, 2 ülke × 8 elit)

Satır 1-2, Fas (MA): sivri kapüşon, zellij mozaik süsü; gövde tonu deep tile blue.
Satır 3-4, Cezayir (DZ): işlemeli kadife kep; gövde tonu dusty sand.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-ma.webp`, `www/gorsel/hayalet-normal-dz.webp`.
Kesim: ülkeler MA, DZ (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL05: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Fas): accessory family: a pointed hood with blue-and-orange tile-mosaic trim. Body tone of this country's ghosts: deep tile blue.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Cezayir): accessory family: a small embroidered burgundy velvet cap with gold thread. Body tone of this country's ghosts: dusty sand.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL06: Fildişi Sahili, Gana (saydam, 2 ülke × 8 elit)

Satır 1-2, Fildişi Sahili (CI): baskılı baş bağı; gövde tonu sunny orange.
Satır 3-4, Gana (GH): kente dokuma atkı; gövde tonu golden yellow.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-ci.webp`, `www/gorsel/hayalet-normal-gh.webp`.
Kesim: ülkeler CI, GH (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL06: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Fildişi Sahili): accessory family: a bright orange wax-print head wrap tied in a bow. Body tone of this country's ghosts: sunny orange.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Gana): accessory family: a woven kente-pattern scarf in gold, black and burgundy. Body tone of this country's ghosts: golden yellow.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL07: Nijerya, Kongo DC (saydam, 2 ülke × 8 elit)

Satır 1-2, Nijerya (NG): katlı şapka, nakışlı yaka; gövde tonu coral and teal.
Satır 3-4, Kongo DC (CD): rafya kumaş geometrik desen; gövde tonu earthy brown.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-ng.webp`, `www/gorsel/hayalet-normal-cd.webp`.
Kesim: ülkeler NG, CD (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL07: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Nijerya): accessory family: a soft folded cap and a bold turquoise-and-white embroidered collar. Body tone of this country's ghosts: coral and teal.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Kongo DC): accessory family: a cap with geometric cut-pile raffia-cloth patterns in brown and cream. Body tone of this country's ghosts: earthy brown.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL08: Angola, Güney Afrika (saydam, 2 ülke × 8 elit)

Satır 1-2, Angola (AO): geometrik baş bağı; gövde tonu ocean teal.
Satır 3-4, Güney Afrika (ZA): boncuk işi geometrik yaka; gövde tonu bright cobalt blue.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-ao.webp`, `www/gorsel/hayalet-normal-za.webp`.
Kesim: ülkeler AO, ZA (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL08: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Angola): accessory family: a red-and-yellow geometric-print head wrap. Body tone of this country's ghosts: ocean teal.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Güney Afrika): accessory family: a wide bright beadwork collar made of colourful geometric rectangles. Body tone of this country's ghosts: bright cobalt blue.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL09: Mozambik, Madagaskar (saydam, 2 ülke × 8 elit)

Satır 1-2, Mozambik (MZ): capulana baş bağı; gövde tonu sea green.
Satır 3-4, Madagaskar (MG): hasır şapka, kızıl toprak; gövde tonu red-clay terracotta.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-mz.webp`, `www/gorsel/hayalet-normal-mg.webp`.
Kesim: ülkeler MZ, MG (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL09: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Mozambik): accessory family: a capulana-cloth head wrap in turquoise and orange with white dots. Body tone of this country's ghosts: sea green.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Madagaskar): accessory family: a woven straw hat and a small red-earth coloured poncho. Body tone of this country's ghosts: red-clay terracotta.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL10: Tanzanya, Uganda (saydam, 2 ülke × 8 elit)

Satır 1-2, Tanzanya (TZ): kanga baş bağı; gövde tonu violet purple.
Satır 3-4, Uganda (UG): omuz şalı ve pileli kuşak; gövde tonu rose pink.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-tz.webp`, `www/gorsel/hayalet-normal-ug.webp`.
Kesim: ülkeler TZ, UG (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL10: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Tanzanya): accessory family: a kanga-cloth head wrap in purple and yellow with bold circles. Body tone of this country's ghosts: violet purple.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Uganda): accessory family: a soft pink-and-cream shoulder wrap with a pleated sash. Body tone of this country's ghosts: rose pink.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL11: Kenya, Etiyopya (saydam, 2 ülke × 8 elit)

Satır 1-2, Kenya (KE): boncuk yaka ve alın bandı; gövde tonu savanna red.
Satır 3-4, Etiyopya (ET): yeşil-altın bordürlü dokuma şal; gövde tonu warm coffee brown.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-ke.webp`, `www/gorsel/hayalet-normal-et.webp`.
Kesim: ülkeler KE, ET (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL11: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Kenya): accessory family: a wide beaded collar and head band in red, blue and yellow beads. Body tone of this country's ghosts: savanna red.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Etiyopya): accessory family: a white woven shawl with a green-and-gold woven border. Body tone of this country's ghosts: warm coffee brown.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL12: Sudan, Mısır (saydam, 2 ülke × 8 elit)

Satır 1-2, Sudan (SD): pamuk omuz örtüsü; gövde tonu pale desert cream.
Satır 3-4, Mısır (EG): çizgili başlık, lotus rozet; gövde tonu nile turquoise.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-sd.webp`, `www/gorsel/hayalet-normal-eg.webp`.
Kesim: ülkeler SD, EG (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL12: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Sudan): accessory family: a light white cotton shoulder cloth and a woven straw medallion. Body tone of this country's ghosts: pale desert cream.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Mısır): accessory family: a striped blue-and-gold headcloth with a small lotus-flower badge. Body tone of this country's ghosts: nile turquoise.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL13: Yemen, Suudi Arabistan (saydam, 2 ülke × 8 elit)

Satır 1-2, Yemen (YE): dokuma kuşak ve yün kep; gövde tonu honey brown.
Satır 3-4, Suudi Arabistan (SA): hurma lifi şapka, sadu kuşak; gövde tonu sandy gold.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-ye.webp`, `www/gorsel/hayalet-normal-sa.webp`.
Kesim: ülkeler YE, SA (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL13: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Yemen): accessory family: a striped hand-woven sash with a plain round brass buckle (no dagger, no knife, no weapon of any kind) and a small round brown wool cap. Body tone of this country's ghosts: honey brown.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Suudi Arabistan): accessory family: a small date-palm-fibre woven hat and a red, black and cream woven belt with a plain round buckle (no dagger, no knife, no weapon of any kind). Body tone of this country's ghosts: sandy gold.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL14: Filistin, Irak (saydam, 2 ülke × 8 elit)

Satır 1-2, Filistin (PS): çapraz dikiş işleme, zeytin dalı; gövde tonu olive green.
Satır 3-4, Irak (IQ): kamış şapka, dokuma atkı; gövde tonu date-palm gold.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-ps.webp`, `www/gorsel/hayalet-normal-iq.webp`.
Kesim: ülkeler PS, IQ (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL14: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Filistin): accessory family: a small wreath of olive leaves on the head and a collar with red-and-orange cross-stitch embroidery; NO checkered or patterned headscarf of any kind and no scarf over the head. Body tone of this country's ghosts: olive green.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Irak): accessory family: a woven reed hat and a river-blue woven scarf. Body tone of this country's ghosts: date-palm gold.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL15: İran, Özbekistan (saydam, 2 ülke × 8 elit)

Satır 1-2, İran (IR): kilim desenli kep; gövde tonu turquoise.
Satır 3-4, Özbekistan (UZ): ikat şal ve nakışlı kep; gövde tonu azure blue.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-ir.webp`, `www/gorsel/hayalet-normal-uz.webp`.
Kesim: ülkeler IR, UZ (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL15: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (İran): accessory family: a small cap in a geometric kilim pattern in turquoise and yellow. Body tone of this country's ghosts: turquoise.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Özbekistan): accessory family: an ikat-patterned shawl and a small square embroidered cap. Body tone of this country's ghosts: azure blue.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL16: Afganistan, Pakistan (saydam, 2 ülke × 8 elit)

Satır 1-2, Afganistan (AF): aynalı işleme yaka ve kep; gövde tonu ruby red.
Satır 3-4, Pakistan (PK): ajrak şalı, boyalı çiçek; gövde tonu marigold yellow.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-af.webp`, `www/gorsel/hayalet-normal-pk.webp`.
Kesim: ülkeler AF, PK (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL16: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Afganistan): accessory family: a collar with tiny mirror-embroidery and a small mirrored cap in red. Body tone of this country's ghosts: ruby red.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Pakistan): accessory family: a deep-blue and crimson block-print ajrak shawl and a small painted-flower badge. Body tone of this country's ghosts: marigold yellow.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL17: Hindistan, Bangladeş (saydam, 2 ülke × 8 elit)

Satır 1-2, Hindistan (IN): altın kenarlı ipek şal; gövde tonu blossom pink.
Satır 3-4, Bangladeş (BD): kantha dikişli atkı, nilüfer; gövde tonu river green-blue.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-in.webp`, `www/gorsel/hayalet-normal-bd.webp`.
Kesim: ülkeler IN, BD (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL17: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Hindistan): accessory family: a gold-bordered pink and orange silk scarf wrapped over the head. Body tone of this country's ghosts: blossom pink.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Bangladeş): accessory family: a patchwork kantha-stitch scarf in blue and cream and a small water-lily badge. Body tone of this country's ghosts: river green-blue.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL18: Myanmar, Tayland (saydam, 2 ülke × 8 elit)

Satır 1-2, Myanmar (MM): ipek baş sargısı; gövde tonu orchid purple.
Satır 3-4, Tayland (TH): ipek kuşak ve orkide; gövde tonu tangerine orange.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-mm.webp`, `www/gorsel/hayalet-normal-th.webp`.
Kesim: ülkeler MM, TH (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL18: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Myanmar): accessory family: a pleated silk head wrap with a wing-shaped knot in gold and purple. Body tone of this country's ghosts: orchid purple.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Tayland): accessory family: an orange-and-gold silk sash and a tiny orchid flower in the hair. Body tone of this country's ghosts: tangerine orange.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL19: Malezya, Endonezya (saydam, 2 ülke × 8 elit)

Satır 1-2, Malezya (MY): songket altın dokuma başlık; gövde tonu lagoon teal.
Satır 3-4, Endonezya (ID): batik desenli başlık; gövde tonu leaf green.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-my.webp`, `www/gorsel/hayalet-normal-id.webp`.
Kesim: ülkeler MY, ID (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL19: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Malezya): accessory family: a folded songket headcloth in gold and red thread. Body tone of this country's ghosts: lagoon teal.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Endonezya): accessory family: a small batik-patterned brown-and-cream head cap. Body tone of this country's ghosts: leaf green.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL20: Filipinler, Vietnam (saydam, 2 ülke × 8 elit)

Satır 1-2, Filipinler (PH): geniş hasır salakot; gövde tonu sky and sand.
Satır 3-4, Vietnam (VN): koni hasır şapka; gövde tonu golden yellow.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-ph.webp`, `www/gorsel/hayalet-normal-vn.webp`.
Kesim: ülkeler PH, VN (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL20: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Filipinler): accessory family: a wide cone-shaped woven salakot hat in pale straw colour. Body tone of this country's ghosts: sky and sand.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Vietnam): accessory family: a cone-shaped woven palm-leaf hat with a ribbon. Body tone of this country's ghosts: golden yellow.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL21: Çin, Güney Kore (saydam, 2 ülke × 8 elit)

Satır 1-2, Çin (CN): ipek düğüm kuşağı; gövde tonu lacquer red.
Satır 3-4, Güney Kore (KR): çok renkli şerit atkı ve kurdele; gövde tonu pastel pink-blue.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-cn.webp`, `www/gorsel/hayalet-normal-kr.webp`.
Kesim: ülkeler CN, KR (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL21: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Çin): accessory family: a red-and-gold silk knot sash and a round stand-up collar. Body tone of this country's ghosts: lacquer red.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Güney Kore): accessory family: a rainbow-striped sleeve-band scarf and two long pastel ribbon tails. Body tone of this country's ghosts: pastel pink-blue.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL22: Japonya, Rusya (saydam, 2 ülke × 8 elit)

Satır 1-2, Japonya (JP): bohça bezi atkı, kiraz çiçeği; gövde tonu cherry blossom pink.
Satır 3-4, Rusya (RU): işlemeli başlık, mavi-beyaz desen; gövde tonu snow blue.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-jp.webp`, `www/gorsel/hayalet-normal-ru.webp`.
Kesim: ülkeler JP, RU (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL22: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Japonya): accessory family: a navy-and-pink wrapping-cloth scarf and a cherry-blossom hair clip. Body tone of this country's ghosts: cherry blossom pink.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Rusya): accessory family: a small embroidered gold-and-teal half-crown headpiece and a blue-and-white painted-pattern scarf. Body tone of this country's ghosts: snow blue.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL23: Kanada, ABD (saydam, 2 ülke × 8 elit)

Satır 1-2, Kanada (CA): kürklü şapka, kareli atkı; gövde tonu cream and red.
Satır 3-4, ABD (US): kovboy şapkası, bandana; gövde tonu desert orange.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-ca.webp`, `www/gorsel/hayalet-normal-us.webp`.
Kesim: ülkeler CA, US (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL23: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Kanada): accessory family: a fur-trimmed ear-flap hat and a red-and-black checked scarf. NO maple leaf and no leaf emblem anywhere (not on the shield either); use plain checked fabric and fur trim only. Body tone of this country's ghosts: cream and red.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (ABD): accessory family: a small wide-brim cowboy hat and a knotted bandana scarf. NO stars anywhere (not on the hat, not on the shield); use plain brass studs, stitching and a plain buckle instead. Body tone of this country's ghosts: desert orange.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL24: Meksika, Kolombiya (saydam, 2 ülke × 8 elit)

Satır 1-2, Meksika (MX): sombrero, kâğıt süs; gövde tonu magenta pink and teal.
Satır 3-4, Kolombiya (CO): desenli hasır şapka; gövde tonu emerald green.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-mx.webp`, `www/gorsel/hayalet-normal-co.webp`.
Kesim: ülkeler MX, CO (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL24: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Meksika): accessory family: a small wide-brim embroidered sombrero and a tiny strand of colourful paper-cut bunting. Body tone of this country's ghosts: magenta pink and teal.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Kolombiya): accessory family: a black-and-white patterned woven straw hat. Body tone of this country's ghosts: emerald green.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL25: Peru, Brezilya (saydam, 2 ülke × 8 elit)

Satır 1-2, Peru (PE): kulaklı örgü kep; gövde tonu terracotta orange.
Satır 3-4, Brezilya (BR): tropik çiçek tacı; gövde tonu rainforest green.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-pe.webp`, `www/gorsel/hayalet-normal-br.webp`.
Kesim: ülkeler PE, BR (üst iki satır birinci, alt iki satır ikinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last two attached pictures are the ordinary ghosts of the two countries of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL25: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the first country and rows 3-4 the second country. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 16 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Peru): accessory family: a knitted ear-flap chullo cap in red and yellow geometric patterns. Body tone of this country's ghosts: terracotta orange.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
COUNTRY 2 = ROWS 3 and 4 (Brezilya): accessory family: a tropical flower crown with a few bright feathers and a colourful ribbon. Body tone of this country's ghosts: rainforest green.
ROW 3: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 4: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
```

### EL26: Arjantin (saydam, 1 ülke × 8 elit)

Satır 1-2, Arjantin (AR): bere ve boyun bezi; gövde tonu copper gold.

Ekler: `www/gorsel/elit-kalkanli.webp`, `www/gorsel/elit-isinlanan.webp`, `www/gorsel/elit-bolunen.webp`, `www/gorsel/elit-cagiran.webp`, `www/gorsel/elit-atilgan.webp`, `www/gorsel/elit-ayna.webp`, `www/gorsel/elit-golge.webp`, `www/gorsel/elit-sifaci.webp`, `www/gorsel/hayalet-normal-ar.webp`.
Kesim: ülkeler AR (üst iki satır birinci ülke); her ülkede üst satır kalkanlı, ışınlanan, bölünen, çağıran, alt satır atılgan, aynalı, gölge, şifacı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first eight attached pictures are the GENERIC ELITE GHOSTS (the mini-bosses) to COPY in this order: shielded,
teleporting, splitting, summoner, charging, mirror, shadow, healer; keep each one's ability look, its big golden laurel halo and its
face style. The last attached picture is the ordinary ghost of the country of this sheet, only for the body tone and
the accessory mood of each country. All pictures are squashed into squares; do not copy their proportions. Original art only: no
existing game's, film's or brand's characters.

Sheet EL26: COUNTRY VARIANTS of ELITE GHOSTS (small bosses) for a cute, slightly spooky children's video game (2D illustrated sprite
art). TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no real weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 4 ROWS (each cell
384 px wide and 256 px tall). Rows 1-2 are the country of this sheet and rows 3-4 stay empty. Each used cell holds exactly ONE elite ghost,
centred in its cell, with at least 30 px of empty transparent space on every side, and at least 40 px between any two neighbours (leave a clear gap between the rows). Characters never touch, never overlap and never cross
into a neighbouring cell, and nothing (smoke, sparkles, speed lines, light) extends past the cell: effects stay attached to the ghost and
inside its cell. Every elite is ONE single connected object, 8 in total, nothing else. Each elite fills its cell about 80 percent in height.

EVERY ELITE is clearly BIGGER, bolder and more menacing than an ordinary ghost: broader shoulders, a stronger angry or smug face (still
cute, never scary-realistic), thicker outline, a golden laurel halo floating above the head like on the attached elites, and a larger
version of the country's accessory family worn on the head, neck or chest. It keeps the country's body tone (given per country below)
as its main colour, except where the ability needs another look (mirror: chrome; shadow: dark smoke; healer: green light). Never combine
colours in a flag pattern (for example no blue-and-yellow pair and no red-and-white pair) and no stripes of three flag colours.
Same slim ghost silhouette family as the attached elites (dome head over a wavy hem), only bigger and more heroic.

THE EIGHT ABILITIES (the same order in every country: top row of a country = columns 1-4, bottom row = columns 1-4):
   KALKANLI: a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag). It reads as "armoured, hit it from behind".
   ISINLANAN: a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory. It reads as "blinks away".
   BOLUNEN: a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory. It reads as "bursts into pieces".
   CAGIRAN: a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff. It reads as "calls helpers".
   ATILGAN: a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck. It reads as "rushes at you".
   AYNA: a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory. It reads as "reflects bullets".
   GOLGE: a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours. It reads as "hides in shadow".
   SIFACI: a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory. It reads as "heals others".

COUNTRY 1 = ROWS 1 and 2 (Arjantin): accessory family: a small flat brown beret and a knotted neckerchief. Body tone of this country's ghosts: copper gold.
ROW 1: column 1 KALKANLI | column 2 ISINLANAN | column 3 BOLUNEN | column 4 CAGIRAN.
ROW 2: column 1 ATILGAN | column 2 AYNA | column 3 GOLGE | column 4 SIFACI.
ROWS 3 and 4: leave COMPLETELY EMPTY and transparent (this sheet has only one country).
```
