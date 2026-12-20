# Hayalet Avcıları: mağaralar (MGR1) için ChatGPT istem paketi (MG01–MG08)

Hazırlandı: 20 Aralık 2026 (MGR1). Kullanıcı: "Bazen bazı bölümlerde mağaralar olsun. Mağaraya girince farklı bir yere geçiş yapılsın.
Mağara içindeki hayaletleri temizlesin. Orada ganimetler bulsun. Mağara tasvirlerini ChatGPT'ye yaptır." Oyun kodu `www/magara.js`.
Görseller yalnız ChatGPT'den gelir (Codex, `CODEX_HOME=%USERPROFILE%\.codex-chatgpt`); Claude çizmez, yalnız keser. Meshy yok.

## Kurallar

- Beş mağara türü: kristal (mor/pembe kristaller), buz, lav, kumtaşı maden (eski ahşap destekler, raylar), orman kökü (dev kökler, ışıldayan mantarlar).
- İç oda (MG01–MG05): 1536 × 1024, OPAK. Kamera oyunla aynı: yukarıdan hafif eğik (3/4 üstten). Ortada geniş, BOŞ, düz bir oval zemin
  (resmin yatayda %10–%90'ı, dikeyde %14–%90'ı arası); bu ovalin içinde hiçbir kaya, kristal, sütun, çukur, su ya da yazı yok
  (oyun engelleri kendisi koyar). Ovalin dışında kalın kaya duvarlar. Alt kenarın ortasında oyuncunun girdiği tünel ağzı (ışıklı).
- Saydam paftalar (MG06–MG08): 1536 × 1024, 3 sütun × 2 satır (hücre 512 × 512), her parça hücresinin ortasında, kenarlardan en az
  40 px boşluk, parçalar birbirine değmez, yazı yok.
- Biçem: ekteki oyun görselleriyle aynı: 2B çizgi film, kalın koyu dış hat, parlak dostça renkler, yumuşak ışık, çocuklara uygun, korkutucu değil.

## Üretim (aynı anda tek istek)

```
CODEX_HOME=%USERPROFILE%\.codex-chatgpt CODEX_ISTEM=CHATGPT-ISTEMI-MAGARA.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hammagara python araclar/codex_gorsel.py MG01 … MG08
```

## Kesim

`python araclar/magara_kes.py` → `www/gorsel/mag-ic-<tur>.webp` (iç oda), `mag-agiz-<tur>`, `mag-kaya-<tur>`, `mag-hazine-<tur>`, `mag-simge`;
`liste.js`'e eklenir. Türler: kristal, buz, lav, maden, orman.

## Paftalar

### MG01: kristal mağarası iç oda (opak)

Ekler: `www/gorsel/tema6-zemin.webp`, `www/gorsel/sandik-acik.webp`.

```
A single top-down game background (3/4 view from slightly above) for a cute children's ghost-hunting game: the inside of a
magical CRYSTAL CAVE. FULLY OPAQUE, 1536x1024, landscape.
Layout (very important, the game places its own obstacles): a wide, FLAT, EMPTY oval cave floor fills the middle of the image
(from about 10% to 90% of the width and from about 14% to 90% of the height). Inside this oval there are NO rocks, NO crystals,
NO pillars, NO holes, NO water, NO characters and NO text: just smooth purple-grey stone floor with very soft subtle texture,
gentle pools of pink and violet light and a few tiny sparkles painted flat on the ground.
Outside the oval: thick rounded cave walls all around, with big glowing purple, pink and cyan crystal clusters growing out of the
walls, soft glow, a little mist at the wall bases. At the BOTTOM CENTRE edge, a lit tunnel opening in the wall (the way back
outside), with warm daylight coming in.
Style: 2D cartoon, thick dark outlines on the walls and crystals, bright friendly colours, soft magical lighting, cosy not scary.
```

### MG02: buz mağarası iç oda (opak)

Ekler: `www/gorsel/tema4-zemin.webp`, `www/gorsel/sandik-acik.webp`.

```
A single top-down game background (3/4 view from slightly above) for a cute children's ghost-hunting game: the inside of an
ICE CAVE. FULLY OPAQUE, 1536x1024, landscape.
Layout (very important, the game places its own obstacles): a wide, FLAT, EMPTY oval cave floor fills the middle of the image
(from about 10% to 90% of the width and from about 14% to 90% of the height). Inside this oval there are NO rocks, NO ice spikes,
NO pillars, NO holes, NO water, NO characters and NO text: just smooth pale blue frosted ice floor with very soft subtle cracks
and a light dusting of snow, a few soft reflections painted flat on the ground.
Outside the oval: thick rounded walls of blue glacier ice and snowy rock all around, with hanging icicles, frozen blue crystals
and soft cold glow. At the BOTTOM CENTRE edge, a lit tunnel opening in the ice wall (the way back outside), warm daylight coming in.
Style: 2D cartoon, thick dark outlines on the walls, bright friendly colours, soft lighting, cosy not scary.
```

### MG03: lav mağarası iç oda (opak)

Ekler: `www/gorsel/tema5-zemin.webp`, `www/gorsel/sandik-acik.webp`.

```
A single top-down game background (3/4 view from slightly above) for a cute children's ghost-hunting game: the inside of a
friendly VOLCANO LAVA CAVE. FULLY OPAQUE, 1536x1024, landscape.
Layout (very important, the game places its own obstacles): a wide, FLAT, EMPTY oval cave floor fills the middle of the image
(from about 10% to 90% of the width and from about 14% to 90% of the height). Inside this oval there are NO rocks, NO lava,
NO pillars, NO holes, NO characters and NO text: just smooth dark basalt stone floor with very soft warm orange glow cracks
painted flat on the ground (safe, not lava).
Outside the oval: thick rounded dark volcanic rock walls all around, with small bright orange lava falls and glowing lava pools
ONLY in the walls, red-orange crystals and a little warm smoke. At the BOTTOM CENTRE edge, a lit tunnel opening in the wall
(the way back outside), daylight coming in.
Style: 2D cartoon, thick dark outlines on the walls, bright friendly colours, warm soft lighting, cosy and fun, not scary.
```

### MG04: kumtaşı maden iç oda (opak)

Ekler: `www/gorsel/tema3-zemin.webp`, `www/gorsel/sandik-acik.webp`.

```
A single top-down game background (3/4 view from slightly above) for a cute children's ghost-hunting game: the inside of an old
SANDSTONE TREASURE MINE cave. FULLY OPAQUE, 1536x1024, landscape.
Layout (very important, the game places its own obstacles): a wide, FLAT, EMPTY oval cave floor fills the middle of the image
(from about 10% to 90% of the width and from about 14% to 90% of the height). Inside this oval there are NO rocks, NO carts,
NO pillars, NO holes, NO water, NO characters and NO text: just smooth packed sandy-orange floor with very soft subtle texture
and a few tiny gold glints painted flat on the ground.
Outside the oval: thick rounded sandstone walls all around, with old wooden mine support beams, hanging lanterns giving warm
light, little gold ore veins and an old rail track disappearing into the wall at one side. At the BOTTOM CENTRE edge, a lit tunnel
opening in the wall framed with wooden beams (the way back outside), daylight coming in.
Style: 2D cartoon, thick dark outlines on the walls, bright friendly colours, warm soft lighting, cosy not scary.
```

### MG05: orman kökü mağarası iç oda (opak)

Ekler: `www/gorsel/tema2-zemin.webp`, `www/gorsel/sandik-acik.webp`.

```
A single top-down game background (3/4 view from slightly above) for a cute children's ghost-hunting game: the inside of a
FOREST ROOT CAVE under a giant tree. FULLY OPAQUE, 1536x1024, landscape.
Layout (very important, the game places its own obstacles): a wide, FLAT, EMPTY oval cave floor fills the middle of the image
(from about 10% to 90% of the width and from about 14% to 90% of the height). Inside this oval there are NO rocks, NO roots,
NO mushrooms, NO pillars, NO holes, NO water, NO characters and NO text: just smooth soft earthy floor with very soft moss
patches painted flat on the ground and gentle green light spots.
Outside the oval: thick rounded earth and stone walls all around, with huge twisting tree roots growing through them, glowing
blue and green mushrooms, hanging vines and fireflies. At the BOTTOM CENTRE edge, a lit tunnel opening between the roots
(the way back outside), daylight coming in.
Style: 2D cartoon, thick dark outlines on the walls and roots, bright friendly colours, soft magical lighting, cosy not scary.
```

### MG06: mağara ağızları (saydam, 2 satır × 3 parça)

Ekler: `www/gorsel/pr-ev-tema4-taban.webp`, `www/gorsel/kule-taban.webp`, `www/gorsel/sandik-acik.webp`.

```
A sprite sheet of 6 separate game objects for a cute children's ghost-hunting game: CAVE ENTRANCES that sit on the ground of
the outdoor map. FULLY TRANSPARENT background. Exactly 3 columns and 2 rows on a 1536x1024 canvas, one object centred in each
512x512 cell, at least 40 px of empty space around every object, objects never touch. No text.
Every entrance: seen from slightly above and in front (3/4 view, same camera as the attached house), a small rocky hill / mound
with a big dark arched cave opening facing the viewer at the bottom middle, a soft glow coming from deep inside, a little
ghost-shaped wisp peeking from the darkness (cute, not scary). The bottom edge is the ground line.
Row 1:
 1 CRYSTAL cave entrance: grey-purple rock with glowing purple and pink crystals around the arch.
 2 ICE cave entrance: snowy rock and blue glacier ice with icicles around the arch.
 3 LAVA cave entrance: dark volcanic rock with tiny glowing orange cracks and a little warm smoke at the top.
Row 2:
 4 MINE entrance: sandstone hill with a wooden beam frame around the opening, a hanging lantern and a little rail track coming out.
 5 FOREST ROOT cave entrance: an earthy mound under big twisting tree roots and moss, glowing mushrooms at the sides.
 6 HUD ICON: a small round simple cave entrance with a glowing opening and a tiny cute ghost face inside, readable at small size.
```

Kesim: mag-agiz-<tur> 320 (uzun kenar), mag-simge 128.

### MG07: mağara kayaları (saydam, 2 satır × 3 parça)

Ekler: `www/gorsel/kule-taban.webp`, `www/gorsel/sandik-acik.webp`.

```
A sprite sheet of 6 separate game obstacles for a cute children's ghost-hunting game: ROCK PILLARS that stand on the floor
inside caves. FULLY TRANSPARENT background. Exactly 3 columns and 2 rows on a 1536x1024 canvas, one object centred in each
512x512 cell, at least 40 px of empty space around every object, objects never touch. No text.
Every pillar: seen from slightly above (3/4 top-down view), a chunky round rock formation about as wide as it is tall, with a
round base footprint and a soft dark contact shadow under it. The bottom edge is the floor line.
Row 1:
 1 CRYSTAL cave pillar: grey-purple rock with a cluster of glowing purple and pink crystals on top.
 2 ICE cave pillar: a block of blue glacier ice and snowy rock with small icicles.
 3 LAVA cave pillar: dark basalt rock with glowing orange cracks (no flowing lava).
Row 2:
 4 MINE pillar: a sandstone boulder with an old wooden support beam leaning on it.
 5 FOREST ROOT pillar: a mossy rock wrapped by thick twisting tree roots with two small glowing mushrooms.
 6 A plain round grey cave boulder with moss spots (spare).
```

Kesim: mag-kaya-<tur> 200, mag-kaya-yedek 200.

### MG08: kırılan hazine yığınları (saydam, 2 satır × 3 parça)

Ekler: `www/gorsel/sandik-acik.webp`, `www/gorsel/sandik-mucevher-acik.webp`.

```
A sprite sheet of 6 separate game objects for a cute children's ghost-hunting game: small BREAKABLE TREASURE CLUSTERS that the
player shoots to get coins inside caves. FULLY TRANSPARENT background. Exactly 3 columns and 2 rows on a 1536x1024 canvas, one
object centred in each 512x512 cell, at least 40 px of empty space around every object, objects never touch. No text.
Every cluster: seen from slightly above (3/4 view), sitting on the floor, small and sparkly, with a soft contact shadow.
Row 1:
 1 CRYSTAL cave: a cluster of shiny purple and pink crystals with gold coins peeking between them.
 2 ICE cave: a clear blue ice crystal lump with gold coins and a gem frozen inside.
 3 LAVA cave: a cracked open geode rock glowing orange inside, full of red gems and gold coins.
Row 2:
 4 MINE: a small pile of gold ore nuggets and coins on a little wooden plank.
 5 FOREST ROOT cave: a glowing mushroom cluster with gems and coins at its base.
 6 BROKEN version (generic): a small scatter of crystal shards and pebbles on the floor, no coins (shown after breaking).
```

Kesim: mag-hazine-<tur> 150, mag-hazine-kirik 150.

## MGR2 dokuları (MG09–MG18): dar dehlizli mağara için döşenebilir zemin ve kaya

Kullanıcı: "Mağaranın içi açık meydan gibi olmasın, küçük küçük dehlizlerden geçiyormuş gibi olsun." Oyun odaları ve koridorları
kendisi kurar; ChatGPT yalnız kesintisiz döşenebilir (seamless tileable) iki doku çizer: yürünen zemin ve duvar kayasının üstü.
Üretim: `CODEX_BOYUT=1024x1024`. Kesim: `python araclar/magara_kes.py --doku` → `www/gorsel/mag-zemin-<tur>.webp`, `mag-duvar-<tur>.webp` (512).

### MG09: kristal zemin dokusu (opak, döşenebilir)

Ekler: `www/gorsel/mag-ic-kristal.webp`.

```
A SEAMLESS TILEABLE square texture, FULLY OPAQUE, 1024x1024, seen straight from above, for the walkable floor of a magical CRYSTAL cave in a cute
2D cartoon children's game (same painted style as the attached reference). Content: smooth purple-grey stone with faint violet veins and a few tiny flat sparkles. Evenly spread small details, no big
single features, no strong lighting gradient, no vignette, no shadows from walls, no objects, no characters, no text, no border.
The left edge must continue seamlessly into the right edge and the top edge into the bottom edge. Medium brightness (it will be
lit by the game).
```

### MG10: kristal duvar kayası dokusu (opak, döşenebilir)

Ekler: `www/gorsel/mag-ic-kristal.webp`.

```
A SEAMLESS TILEABLE square texture, FULLY OPAQUE, 1024x1024, seen straight from above, showing the TOP of solid cave wall rock of
a magical CRYSTAL cave in a cute 2D cartoon children's game (same painted style as the attached reference). Content: dark purple-grey cave rock with small glowing purple, pink and cyan crystal clusters poking up, chunky rounded rock
shapes with thick soft dark outlines. Clearly darker and rougher than a walkable floor. No wooden beams, no lanterns, no objects,
no characters, no text, no border, no vignette. The left edge must continue seamlessly into the right edge and the top edge into
the bottom edge.
```

### MG11: buz zemin dokusu (opak, döşenebilir)

Ekler: `www/gorsel/mag-ic-buz.webp`.

```
A SEAMLESS TILEABLE square texture, FULLY OPAQUE, 1024x1024, seen straight from above, for the walkable floor of a ICE cave in a cute
2D cartoon children's game (same painted style as the attached reference). Content: pale blue packed snow and smooth frosted ice patches with faint cracks. Evenly spread small details, no big
single features, no strong lighting gradient, no vignette, no shadows from walls, no objects, no characters, no text, no border.
The left edge must continue seamlessly into the right edge and the top edge into the bottom edge. Medium brightness (it will be
lit by the game).
```

### MG12: buz duvar kayası dokusu (opak, döşenebilir)

Ekler: `www/gorsel/mag-ic-buz.webp`.

```
A SEAMLESS TILEABLE square texture, FULLY OPAQUE, 1024x1024, seen straight from above, showing the TOP of solid cave wall rock of
a ICE cave in a cute 2D cartoon children's game (same painted style as the attached reference). Content: dark blue-grey frozen rock covered with chunks of clear blue ice and frost, chunky rounded rock
shapes with thick soft dark outlines. Clearly darker and rougher than a walkable floor. No wooden beams, no lanterns, no objects,
no characters, no text, no border, no vignette. The left edge must continue seamlessly into the right edge and the top edge into
the bottom edge.
```

### MG13: lav zemin dokusu (opak, döşenebilir)

Ekler: `www/gorsel/mag-ic-lav.webp`.

```
A SEAMLESS TILEABLE square texture, FULLY OPAQUE, 1024x1024, seen straight from above, for the walkable floor of a LAVA cave in a cute
2D cartoon children's game (same painted style as the attached reference). Content: dark reddish-brown basalt stone floor with faint warm orange glow in thin cracks. Evenly spread small details, no big
single features, no strong lighting gradient, no vignette, no shadows from walls, no objects, no characters, no text, no border.
The left edge must continue seamlessly into the right edge and the top edge into the bottom edge. Medium brightness (it will be
lit by the game).
```

### MG14: lav duvar kayası dokusu (opak, döşenebilir)

Ekler: `www/gorsel/mag-ic-lav.webp`.

```
A SEAMLESS TILEABLE square texture, FULLY OPAQUE, 1024x1024, seen straight from above, showing the TOP of solid cave wall rock of
a LAVA cave in a cute 2D cartoon children's game (same painted style as the attached reference). Content: black volcanic rock with glowing orange lava cracks and small embers, chunky rounded rock
shapes with thick soft dark outlines. Clearly darker and rougher than a walkable floor. No wooden beams, no lanterns, no objects,
no characters, no text, no border, no vignette. The left edge must continue seamlessly into the right edge and the top edge into
the bottom edge.
```

### MG15: maden zemin dokusu (opak, döşenebilir)

Ekler: `www/gorsel/mag-ic-maden.webp`.

```
A SEAMLESS TILEABLE square texture, FULLY OPAQUE, 1024x1024, seen straight from above, for the walkable floor of a old sandstone MINE in a cute
2D cartoon children's game (same painted style as the attached reference). Content: packed sandy-brown dirt with small pebbles, faint wheel ruts and a few scattered coal crumbs. Evenly spread small details, no big
single features, no strong lighting gradient, no vignette, no shadows from walls, no objects, no characters, no text, no border.
The left edge must continue seamlessly into the right edge and the top edge into the bottom edge. Medium brightness (it will be
lit by the game).
```

### MG16: maden duvar kayası dokusu (opak, döşenebilir)

Ekler: `www/gorsel/mag-ic-maden.webp`.

```
A SEAMLESS TILEABLE square texture, FULLY OPAQUE, 1024x1024, seen straight from above, showing the TOP of solid cave wall rock of
a old sandstone MINE in a cute 2D cartoon children's game (same painted style as the attached reference). Content: rough brown-grey rock with a few glinting gold and copper ore specks, chunky rounded rock
shapes with thick soft dark outlines. Clearly darker and rougher than a walkable floor. No wooden beams, no lanterns, no objects,
no characters, no text, no border, no vignette. The left edge must continue seamlessly into the right edge and the top edge into
the bottom edge.
```

### MG17: orman zemin dokusu (opak, döşenebilir)

Ekler: `www/gorsel/mag-ic-orman.webp`.

```
A SEAMLESS TILEABLE square texture, FULLY OPAQUE, 1024x1024, seen straight from above, for the walkable floor of a FOREST-ROOT cave in a cute
2D cartoon children's game (same painted style as the attached reference). Content: dark mossy earth with small grass tufts, fallen leaves and tiny glowing blue mushrooms painted flat. Evenly spread small details, no big
single features, no strong lighting gradient, no vignette, no shadows from walls, no objects, no characters, no text, no border.
The left edge must continue seamlessly into the right edge and the top edge into the bottom edge. Medium brightness (it will be
lit by the game).
```

### MG18: orman duvar kayası dokusu (opak, döşenebilir)

Ekler: `www/gorsel/mag-ic-orman.webp`.

```
A SEAMLESS TILEABLE square texture, FULLY OPAQUE, 1024x1024, seen straight from above, showing the TOP of solid cave wall rock of
a FOREST-ROOT cave in a cute 2D cartoon children's game (same painted style as the attached reference). Content: dark earth and rock tangled with thick twisting tree roots, moss and a few glowing mushrooms, chunky rounded rock
shapes with thick soft dark outlines. Clearly darker and rougher than a walkable floor. No wooden beams, no lanterns, no objects,
no characters, no text, no border, no vignette. The left edge must continue seamlessly into the right edge and the top edge into
the bottom edge.
```

## MGR3 süs paftaları (MG19–MG23): örümcek ağı, sarkıt, dikit, hayalet dehlizi + türe özgü iki süs

Kullanıcı: "Mağaranın içini donat: çeşit çeşit örümcek ağları, sarkıtlar, hayaletlerin doğduğu dehlizler, her ülkeye göre, her bölüme göre."
Her tür için bir saydam pafta (3 sütun x 2 satır). Kesim: `python araclar/magara_kes.py --sus` → `www/gorsel/mag-sus-<tur>-<n>.webp`.

### MG19: kristal mağarası süsleri (saydam, 2 satır × 3 parça)

Ekler: `www/gorsel/mag-kaya-kristal.webp`, `www/gorsel/mag-duvar-kristal.webp`, `www/gorsel/mag-hazine-kristal.webp`.

```
A sprite sheet of 6 separate decorations for the inside of a CRYSTAL cave (grey-purple rock, glowing purple/pink/cyan crystals) in a cute children's ghost-hunting game, same 2D cartoon style
as the attached references (thick soft dark outlines, friendly colours, not scary). FULLY TRANSPARENT background. Exactly 3
columns and 2 rows on a 1536x1024 canvas, one object centred in each 512x512 cell, at least 40 px of empty space around every
object, objects never touch, no text. View: 3/4 top-down from slightly above, like the references.
Row 1:
 1 A big SPIDER WEB stretched across an inside corner: the web is anchored at the TOP-LEFT of the cell and fans out down and to
   the right as a quarter-circle, thin pale silvery threads, a tiny cute round spider hanging from one thread. No wall drawn.
 2 STALACTITES: a row of 4-6 pointed rock icicles hanging DOWN from a short horizontal strip of ceiling rock at the very top of
   the object, matching this cave's colours, a few water drops. Wider than tall.
 3 STALAGMITES: a cluster of 3 pointed rock spikes standing UP from the floor, different heights, soft contact shadow at the base.
Row 2:
 4 A GHOST BURROW: a dark round hole in the cave floor with a rocky rim, faint purple-violet ghostly glow and a few wisps of mist
   rising out of it (no ghost drawn), seen from slightly above, wider than tall.
 5 a cluster of glowing purple and cyan crystals growing from the floor.
 6 a cracked-open round geode showing glowing pink crystals inside.
```

### MG20: buz mağarası süsleri (saydam, 2 satır × 3 parça)

Ekler: `www/gorsel/mag-kaya-buz.webp`, `www/gorsel/mag-duvar-buz.webp`, `www/gorsel/mag-hazine-buz.webp`.

```
A sprite sheet of 6 separate decorations for the inside of a ICE cave (blue-grey rock, clear blue ice, snow) in a cute children's ghost-hunting game, same 2D cartoon style
as the attached references (thick soft dark outlines, friendly colours, not scary). FULLY TRANSPARENT background. Exactly 3
columns and 2 rows on a 1536x1024 canvas, one object centred in each 512x512 cell, at least 40 px of empty space around every
object, objects never touch, no text. View: 3/4 top-down from slightly above, like the references.
Row 1:
 1 A big SPIDER WEB stretched across an inside corner: the web is anchored at the TOP-LEFT of the cell and fans out down and to
   the right as a quarter-circle, thin pale silvery threads, a tiny cute round spider hanging from one thread. No wall drawn.
 2 STALACTITES: a row of 4-6 pointed rock icicles hanging DOWN from a short horizontal strip of ceiling rock at the very top of
   the object, matching this cave's colours, a few water drops. Wider than tall.
 3 STALAGMITES: a cluster of 3 pointed rock spikes standing UP from the floor, different heights, soft contact shadow at the base.
Row 2:
 4 A GHOST BURROW: a dark round hole in the cave floor with a rocky rim, faint purple-violet ghostly glow and a few wisps of mist
   rising out of it (no ghost drawn), seen from slightly above, wider than tall.
 5 a pile of fallen icicles and snow chunks on the floor.
 6 a small frozen pond patch with a cute frozen fish visible under the ice.
```

### MG21: lav mağarası süsleri (saydam, 2 satır × 3 parça)

Ekler: `www/gorsel/mag-kaya-lav.webp`, `www/gorsel/mag-duvar-lav.webp`, `www/gorsel/mag-hazine-lav.webp`.

```
A sprite sheet of 6 separate decorations for the inside of a LAVA cave (black basalt, glowing orange cracks) in a cute children's ghost-hunting game, same 2D cartoon style
as the attached references (thick soft dark outlines, friendly colours, not scary). FULLY TRANSPARENT background. Exactly 3
columns and 2 rows on a 1536x1024 canvas, one object centred in each 512x512 cell, at least 40 px of empty space around every
object, objects never touch, no text. View: 3/4 top-down from slightly above, like the references.
Row 1:
 1 A big SPIDER WEB stretched across an inside corner: the web is anchored at the TOP-LEFT of the cell and fans out down and to
   the right as a quarter-circle, thin pale silvery threads, a tiny cute round spider hanging from one thread. No wall drawn.
 2 STALACTITES: a row of 4-6 pointed rock icicles hanging DOWN from a short horizontal strip of ceiling rock at the very top of
   the object, matching this cave's colours, a few water drops. Wider than tall.
 3 STALAGMITES: a cluster of 3 pointed rock spikes standing UP from the floor, different heights, soft contact shadow at the base.
Row 2:
 4 A GHOST BURROW: a dark round hole in the cave floor with a rocky rim, faint purple-violet ghostly glow and a few wisps of mist
   rising out of it (no ghost drawn), seen from slightly above, wider than tall.
 5 a small round bubbling lava pool with a dark rock rim.
 6 a smoking volcanic vent: a low cone of black rock puffing a soft grey smoke curl.
```

### MG22: maden mağarası süsleri (saydam, 2 satır × 3 parça)

Ekler: `www/gorsel/mag-kaya-maden.webp`, `www/gorsel/mag-duvar-maden.webp`, `www/gorsel/mag-hazine-maden.webp`.

```
A sprite sheet of 6 separate decorations for the inside of a old sandstone MINE (brown rock, wooden beams, gold specks) in a cute children's ghost-hunting game, same 2D cartoon style
as the attached references (thick soft dark outlines, friendly colours, not scary). FULLY TRANSPARENT background. Exactly 3
columns and 2 rows on a 1536x1024 canvas, one object centred in each 512x512 cell, at least 40 px of empty space around every
object, objects never touch, no text. View: 3/4 top-down from slightly above, like the references.
Row 1:
 1 A big SPIDER WEB stretched across an inside corner: the web is anchored at the TOP-LEFT of the cell and fans out down and to
   the right as a quarter-circle, thin pale silvery threads, a tiny cute round spider hanging from one thread. No wall drawn.
 2 STALACTITES: a row of 4-6 pointed rock icicles hanging DOWN from a short horizontal strip of ceiling rock at the very top of
   the object, matching this cave's colours, a few water drops. Wider than tall.
 3 STALAGMITES: a cluster of 3 pointed rock spikes standing UP from the floor, different heights, soft contact shadow at the base.
Row 2:
 4 A GHOST BURROW: a dark round hole in the cave floor with a rocky rim, faint purple-violet ghostly glow and a few wisps of mist
   rising out of it (no ghost drawn), seen from slightly above, wider than tall.
 5 an old wooden mine cart full of rocks and a little gold on a short broken rail piece.
 6 a wooden post with a warm glowing oil lantern hanging from it, a pickaxe leaning on it.
```

### MG23: orman mağarası süsleri (saydam, 2 satır × 3 parça)

Ekler: `www/gorsel/mag-kaya-orman.webp`, `www/gorsel/mag-duvar-orman.webp`, `www/gorsel/mag-hazine-orman.webp`.

```
A sprite sheet of 6 separate decorations for the inside of a FOREST-ROOT cave (dark earth, thick tree roots, moss, glowing mushrooms) in a cute children's ghost-hunting game, same 2D cartoon style
as the attached references (thick soft dark outlines, friendly colours, not scary). FULLY TRANSPARENT background. Exactly 3
columns and 2 rows on a 1536x1024 canvas, one object centred in each 512x512 cell, at least 40 px of empty space around every
object, objects never touch, no text. View: 3/4 top-down from slightly above, like the references.
Row 1:
 1 A big SPIDER WEB stretched across an inside corner: the web is anchored at the TOP-LEFT of the cell and fans out down and to
   the right as a quarter-circle, thin pale silvery threads, a tiny cute round spider hanging from one thread. No wall drawn.
 2 STALACTITES: a row of 4-6 pointed rock icicles hanging DOWN from a short horizontal strip of ceiling rock at the very top of
   the object, matching this cave's colours, a few water drops. Wider than tall.
 3 STALAGMITES: a cluster of 3 pointed rock spikes standing UP from the floor, different heights, soft contact shadow at the base.
Row 2:
 4 A GHOST BURROW: a dark round hole in the cave floor with a rocky rim, faint purple-violet ghostly glow and a few wisps of mist
   rising out of it (no ghost drawn), seen from slightly above, wider than tall.
 5 a ring of tall glowing blue and teal mushrooms.
 6 a big knotted tree root arching out of the floor, covered in moss and tiny flowers.
```

## MGR4 engebeli zemin (MG24–MG28): sade zeminin yerine

Kullanıcı (20 Ara): "Zemin çok sade olmuş, zemini çok daha güzel olmalı, ChatGPT ile güzel bir şey oluştur, engebeli olsun."
Üretim: `CODEX_BOYUT=1024x1024`. Kesim: `python araclar/magara_kes.py --zemin` → `www/gorsel/mag-zemin-<tur>.webp` (512).

### MG24: kristal engebeli zemin dokusu (opak, döşenebilir)

Ekler: `www/gorsel/mag-ic-kristal.webp`.

```
A SEAMLESS TILEABLE square texture, FULLY OPAQUE, 1024x1024, seen straight from above (top-down), for the walkable floor of a purple-grey CRYSTAL cave: uneven cracked violet flagstones of different sizes, raised rocky bumps and little ridges, small clusters of tiny embedded amethyst crystal shards poking out of the ground, scattered pebbles and grit in the cracks, a couple of shallow dips.
Style: richly hand-painted cute 2D cartoon children's game art, same palette and style as the attached reference, with strong
painted relief: every bump, stone and ridge has a soft highlight on its top-left and a soft shadow on its bottom-right, so the
ground looks clearly UNEVEN and three-dimensional, lots of variety and detail everywhere, but no single giant feature.
No objects that block walking, no characters, no text, no border, no vignette, no overall lighting gradient.
The left edge must continue seamlessly into the right edge and the top edge into the bottom edge. Medium brightness, readable
but not too busy so small ghosts and treasure stay visible on top of it.
```

### MG25: buz engebeli zemin dokusu (opak, döşenebilir)

Ekler: `www/gorsel/mag-ic-buz.webp`.

```
A SEAMLESS TILEABLE square texture, FULLY OPAQUE, 1024x1024, seen straight from above (top-down), for the walkable floor of a ICE cave: bumpy frozen ground of pale blue ice slabs and frosted rock, cracked ice plates with raised edges, small frozen lumps and snow drifts in the hollows, a few icy pebbles, frost crystals in the cracks.
Style: richly hand-painted cute 2D cartoon children's game art, same palette and style as the attached reference, with strong
painted relief: every bump, stone and ridge has a soft highlight on its top-left and a soft shadow on its bottom-right, so the
ground looks clearly UNEVEN and three-dimensional, lots of variety and detail everywhere, but no single giant feature.
No objects that block walking, no characters, no text, no border, no vignette, no overall lighting gradient.
The left edge must continue seamlessly into the right edge and the top edge into the bottom edge. Medium brightness, readable
but not too busy so small ghosts and treasure stay visible on top of it.
```

### MG26: lav engebeli zemin dokusu (opak, döşenebilir)

Ekler: `www/gorsel/mag-ic-lav.webp`.

```
A SEAMLESS TILEABLE square texture, FULLY OPAQUE, 1024x1024, seen straight from above (top-down), for the walkable floor of a LAVA cave: rough dark basalt ground with cracked uneven slabs and raised bumps, thin glowing orange cracks between some stones, small cooled lava blobs and ash-grey pebbles, a few shallow scorched dips.
Style: richly hand-painted cute 2D cartoon children's game art, same palette and style as the attached reference, with strong
painted relief: every bump, stone and ridge has a soft highlight on its top-left and a soft shadow on its bottom-right, so the
ground looks clearly UNEVEN and three-dimensional, lots of variety and detail everywhere, but no single giant feature.
No objects that block walking, no characters, no text, no border, no vignette, no overall lighting gradient.
The left edge must continue seamlessly into the right edge and the top edge into the bottom edge. Medium brightness, readable
but not too busy so small ghosts and treasure stay visible on top of it.
```

### MG27: maden engebeli zemin dokusu (opak, döşenebilir)

Ekler: `www/gorsel/mag-ic-maden.webp`.

```
A SEAMLESS TILEABLE square texture, FULLY OPAQUE, 1024x1024, seen straight from above (top-down), for the walkable floor of a old MINE tunnel: uneven packed brown earth and rubble, loose stones and gravel, cracked rocky lumps, a few half-buried wooden plank pieces and old rusty nails, small coal bits, cart-wheel ruts.
Style: richly hand-painted cute 2D cartoon children's game art, same palette and style as the attached reference, with strong
painted relief: every bump, stone and ridge has a soft highlight on its top-left and a soft shadow on its bottom-right, so the
ground looks clearly UNEVEN and three-dimensional, lots of variety and detail everywhere, but no single giant feature.
No objects that block walking, no characters, no text, no border, no vignette, no overall lighting gradient.
The left edge must continue seamlessly into the right edge and the top edge into the bottom edge. Medium brightness, readable
but not too busy so small ghosts and treasure stay visible on top of it.
```

### MG28: orman engebeli zemin dokusu (opak, döşenebilir)

Ekler: `www/gorsel/mag-ic-orman.webp`.

```
A SEAMLESS TILEABLE square texture, FULLY OPAQUE, 1024x1024, seen straight from above (top-down), for the walkable floor of a FOREST root cave: uneven mossy earth floor with patches of green moss over bumpy stones, thick tree roots crawling across the ground, fallen leaves, small mushrooms flat against the ground, pebbles and damp soil hollows.
Style: richly hand-painted cute 2D cartoon children's game art, same palette and style as the attached reference, with strong
painted relief: every bump, stone and ridge has a soft highlight on its top-left and a soft shadow on its bottom-right, so the
ground looks clearly UNEVEN and three-dimensional, lots of variety and detail everywhere, but no single giant feature.
No objects that block walking, no characters, no text, no border, no vignette, no overall lighting gradient.
The left edge must continue seamlessly into the right edge and the top edge into the bottom edge. Medium brightness, readable
but not too busy so small ghosts and treasure stay visible on top of it.
```
