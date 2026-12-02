# Hayalet Avcıları: ülkeye özel hareketli donatılar için ChatGPT istem paketi (DN01–DN17)

Hazırlandı: 2 Aralık 2026. Kullanıcının isteği: *"Ülkelere özgü hareketli harita donatılarını artıralım."*

Tasarım, ülke başına 3 donatı listesi ve gerekçe: `gorsel/DONATI-SARTNAME.md`. Bu dosya `araclar/donati_veri.py` ile üretilir; elle düzenleme.

## Kurallar

- Bütün donatı görselleri ChatGPT'den gelir; Claude çizmez, yalnız paftayı keser. Hareketi kod verir.
- Pafta 1536 × 1024, saydam. **6 sütun × 3 satır** (hücre 256 × 341 px). Her satır bir ülke, her ülke 3 donatı, her donatı iki hücre:
  sütunlar 1-2 birinci donatı (gövde, parça), 3-4 ikinci, 5-6 üçüncü. Gövde sabit nesnedir; parça onun hareketli parçasıdır.
- Gövde hücresinde parçanın bağlanacağı yerde **düz saf macenta (#FF00FF) yuvarlak bir nokta** (~14 px) bulunur (teknik kayıt işareti;
  kesici onu bulup siler). Parça gövdeye takılı çizilmez: gövde parçasız çizilir, nokta boş mafsalın yerini gösterir.
- Parçalar gövdeyle **aynı ölçekte** çizilir (parça gövdenin üstünde ne kadar duracaksa o kadar büyük); gövde + parça birleşince hücreye
  (yaklaşık 240 × 320 px) sığacak kadar küçük tutulur.
- Bakış üstten 3/4 (yüksek), ışık sol üstten, gölge ve zemin yok (gövdenin kendi küçük tabanı hariç), yazı yok, bayrak yok, insan yok.
- Codex bazı sözcükleri işlev tarifi sanıp reddedebilir; istemlerde yalnız "2D illustrated sprite art for a cute children's video game" dili kullanılır.

## Üretim (bulut, Codex)

```
CODEX_ISTEM=CHATGPT-ISTEMI-DONATI.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamdonati \
  python3 araclar/codex_gorsel.py DN01 DN02
```

Ham paftalar `gorsel/hamdonati/<KOD>.png`. Codex aynı anda tek istek alır: paftalar sırayla üretilir.

## Kesim

`python3 araclar/gorsel_kes.py --ek DN01` (tablo: `DONATI_PAFTALAR`). Kesici macenta noktayı bulur; hücreleri bağlı bileşenlerle ayırır;
gövde + parça birleşik yüksekliğini boy tablosunun 3 katına getirecek oranla ikisini birlikte küçültür; çıktı `donati-<kod küçük>-<n>-govde.webp` ve `-parca.webp`.

## Paftalar

### DN01: Türkiye, Ukrayna, Polonya (saydam, 3 satır × 6 hücre)

Satır 1, Türkiye (TR): 1. Su değirmeni (don); 2. Köy çeşmesi (dus); 3. Çaydanlık (yuk).
Satır 2, Ukrayna (UA): 1. Çıkrıklı kuyu (don); 2. Ayçiçeği (yal); 3. Asılı çömlekler (sal).
Satır 3, Polonya (PL): 1. Kömür ocağı (yuk); 2. Tuz madeni çıkrığı (don); 3. Mantar dizisi (sal).

Ekler: `www/gorsel/ulke-TR-1.webp`, `www/gorsel/ulke-UA-1.webp`, `www/gorsel/ulke-PL-1.webp`, `www/gorsel/yuva-tr-1.webp`, `www/gorsel/yuva-ua-1.webp`, `www/gorsel/yuva-pl-1.webp`.

Kesim: 1. satır `donati-tr-{1,2,3}-{govde,parca}`; 2. satır `donati-ua-{1,2,3}-{govde,parca}`; 3. satır `donati-pl-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN01: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (Türkiye), cells left to right:
   cell 1: BODY of the item "Su değirmeni": a small old stone-and-timber watermill house on a stream bank, its side wall has an empty wooden axle stub. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 2: the MOVING PART alone: a wooden water wheel with eight paddles, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 3: BODY of the item "Köy çeşmesi": a stone village street fountain with a small spout and a little basin, no inscription. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spout or drip point where the TOP-CENTRE of the part will start to fall.
   cell 4: the MOVING PART alone: one single blue water droplet (teardrop shape) with a tiny highlight; with its TOP-CENTRE as the starting point. No magenta in this cell.
   cell 5: BODY of the item "Çaydanlık": a two-tier Turkish teapot on a small stone and iron stove, spout open. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 6: the MOVING PART alone: a soft white puff of steam; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
ROW 2 (Ukrayna), cells left to right:
   cell 1: BODY of the item "Çıkrıklı kuyu": a small wooden roofed well with an empty axle bracket under the roof. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 2: the MOVING PART alone: a wooden rope drum with a coil of rope and a little crank handle, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 3: BODY of the item "Ayçiçeği": a small wooden plank fence segment with a mound of soil and green leaves at its foot. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 4: the MOVING PART alone: one tall sunflower on a leafy green stem, base of the stem at the bottom of the picture; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
   cell 5: BODY of the item "Asılı çömlekler": a woven wattle fence with a short wooden crossbar holding a small iron hook. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: three clay jugs hanging in a row from a short rope bar, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
ROW 3 (Polonya), cells left to right:
   cell 1: BODY of the item "Kömür ocağı": a round earthen charcoal kiln mound in a forest clearing with an open chimney hole on top. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 2: the MOVING PART alone: a soft grey puff of smoke; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
   cell 3: BODY of the item "Tuz madeni çıkrığı": a wooden A-frame headframe over a small shaft mouth, an empty axle bracket at the top. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 4: the MOVING PART alone: a big wooden winch wheel with rope grooves, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 5: BODY of the item "Mantar dizisi": a wooden drying rack with a crossbar and a small iron hook, ferns at its foot. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: long strings of dried mushrooms and herb bundles hanging from a cord, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
```

### DN02: Almanya, Birleşik Krallık, Fransa (saydam, 3 satır × 6 hücre)

Satır 1, Almanya (DE): 1. Oluk çarkı (don); 2. Maden vagonu (kay); 3. Asma tabela (sal).
Satır 2, Birleşik Krallık (GB): 1. Kanal teknesi (bob); 2. Rüzgâr ölçer (don); 3. Çiçek sepeti (sal).
Satır 3, Fransa (FR): 1. Yel değirmeni (don); 2. Bahçe çeşmesi (dus); 3. Ekmek fırını (yuk).

Ekler: `www/gorsel/ulke-DE-1.webp`, `www/gorsel/ulke-GB-1.webp`, `www/gorsel/ulke-FR-1.webp`, `www/gorsel/yuva-de-1.webp`, `www/gorsel/yuva-gb-1.webp`, `www/gorsel/yuva-fr-1.webp`.

Kesim: 1. satır `donati-de-{1,2,3}-{govde,parca}`; 2. satır `donati-gb-{1,2,3}-{govde,parca}`; 3. satır `donati-fr-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN02: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (Almanya), cells left to right:
   cell 1: BODY of the item "Oluk çarkı": a Black Forest wooden water flume trough on stone legs with an empty axle stub in its side. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 2: the MOVING PART alone: a small wooden paddle wheel, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 3: BODY of the item "Maden vagonu": a short railway track of rails and sleepers with a wooden buffer stop at both ends. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact middle of the straight track where the CENTRE of the part will move to and fro.
   cell 4: the MOVING PART alone: a small wooden ore cart on four wheels, filled with grey stones, side view; side view, its centre at the middle of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Asma tabela": a curly wrought-iron bracket mounted on a wooden post with a hook at the end of the arm. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: a plain blank wooden hanging sign with two short chains, symmetric left to right, NO writing; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
ROW 2 (Birleşik Krallık), cells left to right:
   cell 1: BODY of the item "Kanal teknesi": a small canal-side water patch (an oval of calm green water) with stone edge, mooring posts and reeds. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 2: the MOVING PART alone: a narrowboat in red and green with a little chimney, side view, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Rüzgâr ölçer": a white weather-station mast with a small cabin box at its foot and an empty axle at the top. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 4: the MOVING PART alone: a cup anemometer: three small cups on three arms, seen from the front and slightly above; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 5: BODY of the item "Çiçek sepeti": a black cast-iron lamp post with a curved bracket arm and a hook. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: a round hanging flower basket full of pink and white flowers, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
ROW 3 (Fransa), cells left to right:
   cell 1: BODY of the item "Yel değirmeni": a small stone windmill tower with a round cap roof, an empty axle at the front of the cap. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 2: the MOVING PART alone: four wooden windmill sails (lattice blades) in a cross, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 3: BODY of the item "Bahçe çeşmesi": a garden fountain: stone pedestal with a spout and a round basin. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spout or drip point where the TOP-CENTRE of the part will start to fall.
   cell 4: the MOVING PART alone: one single blue water droplet (teardrop shape) with a tiny highlight; with its TOP-CENTRE as the starting point. No magenta in this cell.
   cell 5: BODY of the item "Ekmek fırını": a little stone bread oven house with a small chimney, a warm glowing oven mouth. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 6: the MOVING PART alone: a soft white puff of steam; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
```

### DN03: İtalya, İspanya, Fas (saydam, 3 satır × 6 hücre)

Satır 1, İtalya (IT): 1. Kanal kayığı (bob); 2. Çamaşır ipi (sal); 3. Meydan çeşmesi (dus).
Satır 2, İspanya (ES): 1. Asma saksı (sal); 2. Liman teknesi (bob); 3. Hurma ağacı (yal).
Satır 3, Fas (MA): 1. Kova kuyusu (sal); 2. Çömlek çarkı (don); 3. Asılı halı (sal).

Ekler: `www/gorsel/ulke-IT-1.webp`, `www/gorsel/ulke-ES-1.webp`, `www/gorsel/ulke-MA-1.webp`, `www/gorsel/yuva-it-1.webp`, `www/gorsel/yuva-es-1.webp`, `www/gorsel/yuva-ma-1.webp`.

Kesim: 1. satır `donati-it-{1,2,3}-{govde,parca}`; 2. satır `donati-es-{1,2,3}-{govde,parca}`; 3. satır `donati-ma-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN03: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (İtalya), cells left to right:
   cell 1: BODY of the item "Kanal kayığı": a small oval patch of calm canal water with a stone edge and two striped wooden mooring poles. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 2: the MOVING PART alone: a small empty wooden rowing boat with two oars resting inside, floating; drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Çamaşır ipi": a rustic ochre wall corner with a rope line holding a pulley and a hook, wooden shutters. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 4: the MOVING PART alone: a rope with a few plain coloured cloths and towels hung to dry, symmetric left to right, no patterns of flags; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Meydan çeşmesi": a stone piazza fountain with a carved bowl, a spout and a round basin, no figures, no inscription. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spout or drip point where the TOP-CENTRE of the part will start to fall.
   cell 6: the MOVING PART alone: one single blue water droplet (teardrop shape) with a tiny highlight; with its TOP-CENTRE as the starting point. No magenta in this cell.
ROW 2 (İspanya), cells left to right:
   cell 1: BODY of the item "Asma saksı": a whitewashed patio wall with blue shutters and an iron bracket with a hook. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 2: the MOVING PART alone: a hanging terracotta pot full of red geraniums on three chains, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Liman teknesi": a small oval patch of calm harbour water with a stone quay edge, a bollard and a coil of rope. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 4: the MOVING PART alone: a small blue-and-white wooden fishing boat with a short mast, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Hurma ağacı": a terracotta-coloured stone planter in the sand with some small stones. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 6: the MOVING PART alone: a tall date palm tree with a feathery crown, trunk base at the bottom of the picture; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
ROW 3 (Fas), cells left to right:
   cell 1: BODY of the item "Kova kuyusu": a clay-and-stone desert well with a wooden frame and a rope hook on top. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 2: the MOVING PART alone: a hanging leather water bucket on a short rope, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Çömlek çarkı": a low wooden potter stand with a stone base and an empty round axle pin on top. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 4: the MOVING PART alone: a round potter wheel disc with a half-shaped clay pot on top, seen from slightly above; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 5: BODY of the item "Asılı halı": a clay wall with a wooden beam and two hooks. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: a woven rug with geometric patterns hanging to dry, symmetric left to right, no writing; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
```

### DN04: Cezayir, Fildişi Sahili, Gana (saydam, 3 satır × 6 hücre)

Satır 1, Cezayir (DZ): 1. Vaha çarkı (don); 2. Su testisi (sal); 3. Kaynak damlası (dus).
Satır 2, Fildişi Sahili (CI): 1. Lagün pirogu (bob); 2. Kakao meyvesi (sal); 3. Hindistan cevizi (yal).
Satır 3, Gana (GH): 1. Dokuma mekiği (kay); 2. Palm yağı ocağı (yuk); 3. Kabak çıngırak (sal).

Ekler: `www/gorsel/ulke-DZ-1.webp`, `www/gorsel/ulke-CI-1.webp`, `www/gorsel/ulke-GH-1.webp`, `www/gorsel/yuva-dz-1.webp`, `www/gorsel/yuva-ci-1.webp`, `www/gorsel/yuva-gh-1.webp`.

Kesim: 1. satır `donati-dz-{1,2,3}-{govde,parca}`; 2. satır `donati-ci-{1,2,3}-{govde,parca}`; 3. satır `donati-gh-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN04: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (Cezayir), cells left to right:
   cell 1: BODY of the item "Vaha çarkı": a small clay irrigation channel with a wooden frame post and an empty axle bracket. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 2: the MOVING PART alone: a wooden paddle wheel with a ring of small clay pots, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 3: BODY of the item "Su testisi": a wooden tripod of three poles tied at the top with a hook. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 4: the MOVING PART alone: a clay water jar in a rope net hanging on a rope, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Kaynak damlası": a rock spring: a small rock overhang with a tiny stone basin underneath, green moss. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spout or drip point where the TOP-CENTRE of the part will start to fall.
   cell 6: the MOVING PART alone: one single blue water droplet (teardrop shape) with a tiny highlight; with its TOP-CENTRE as the starting point. No magenta in this cell.
ROW 2 (Fildişi Sahili), cells left to right:
   cell 1: BODY of the item "Lagün pirogu": a small oval patch of calm lagoon water with wooden mooring stakes and reeds. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 2: the MOVING PART alone: a slim wooden dugout canoe with a small paddle inside, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Kakao meyvesi": a cacao tree trunk with a thick branch stub holding a hook. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 4: the MOVING PART alone: two big ribbed yellow-orange cacao pods hanging on short stalks, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Hindistan cevizi": a sandy mound with a few small stones and sea grass. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 6: the MOVING PART alone: a coconut palm with a leaning trunk and a crown of long fronds with some coconuts, trunk base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
ROW 3 (Gana), cells left to right:
   cell 1: BODY of the item "Dokuma mekiği": a wooden strip-weaving loom frame with colourful woven strip under the beam and a straight wooden track. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact middle of the straight track where the CENTRE of the part will move to and fro.
   cell 2: the MOVING PART alone: a small wooden thread bobbin (shuttle) with coloured yarn, side view; side view, its centre at the middle of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Palm yağı ocağı": a clay cooking stove with a big round pot and a small chimney vent. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 4: the MOVING PART alone: a soft white puff of steam; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
   cell 5: BODY of the item "Kabak çıngırak": a bamboo pole with a crossbar and a hook beside a mud-brick wall corner. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: a string of dried gourds and seed pods, a rustic wind chime, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
```

### DN05: Nijerya, Kongo DC, Angola (saydam, 3 satır × 6 hücre)

Satır 1, Nijerya (NG): 1. Soğutma küpü (dus); 2. Pamuk bitkisi (yal); 3. Eğirme çıkrığı (don).
Satır 2, Kongo DC (CD): 1. Rafya palmiyesi (yal); 2. Balık tütsüleme (yuk); 3. Sarmaşıklar (sal).
Satır 3, Angola (AO): 1. Balıkçı teknesi (bob); 2. Yel pompası (don); 3. Deniz kabuğu çanı (sal).

Ekler: `www/gorsel/ulke-NG-1.webp`, `www/gorsel/ulke-CD-1.webp`, `www/gorsel/ulke-AO-1.webp`, `www/gorsel/yuva-ng-1.webp`, `www/gorsel/yuva-cd-1.webp`, `www/gorsel/yuva-ao-1.webp`.

Kesim: 1. satır `donati-ng-{1,2,3}-{govde,parca}`; 2. satır `donati-cd-{1,2,3}-{govde,parca}`; 3. satır `donati-ao-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN05: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (Nijerya), cells left to right:
   cell 1: BODY of the item "Soğutma küpü": a large unglazed clay water cooling pot on a stand, a wet dark patch on its belly, a small spout at the bottom. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spout or drip point where the TOP-CENTRE of the part will start to fall.
   cell 2: the MOVING PART alone: one single blue water droplet (teardrop shape) with a tiny highlight; with its TOP-CENTRE as the starting point. No magenta in this cell.
   cell 3: BODY of the item "Pamuk bitkisi": a clay planter ring with brown soil and some dry leaves. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 4: the MOVING PART alone: a cotton plant with green leaves and open white cotton bolls, base of the stem at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
   cell 5: BODY of the item "Eğirme çıkrığı": a simple wooden spinning stand with an empty axle pin and a basket of cotton wool beside it. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 6: the MOVING PART alone: a big wooden spoked spinning wheel with a rope band, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
ROW 2 (Kongo DC), cells left to right:
   cell 1: BODY of the item "Rafya palmiyesi": a muddy bank mound with a few stones and ferns. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 2: the MOVING PART alone: a raffia palm with huge arching fronds, base of the stem at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
   cell 3: BODY of the item "Balık tütsüleme": a wooden smoking rack with fish-shaped slats over a small clay fire pit, a thatched cover. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 4: the MOVING PART alone: a soft grey puff of smoke; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
   cell 5: BODY of the item "Sarmaşıklar": a thick rain-forest tree trunk with a heavy branch stub. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: a bunch of long hanging liana vines with leaves, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
ROW 3 (Angola), cells left to right:
   cell 1: BODY of the item "Balıkçı teknesi": a small oval patch of calm bay water with a wooden jetty post and a rope. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 2: the MOVING PART alone: a small blue wooden fishing boat with a sail pole, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Yel pompası": a tall steel-lattice windpump tower with a small water tank at its foot and an empty axle at the top. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 4: the MOVING PART alone: a multi-blade metal windpump rotor wheel, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 5: BODY of the item "Deniz kabuğu çanı": a driftwood pole with a crossbar and a hook, some sand and starfish at its foot. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: a string of seashells, a wind chime, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
```

### DN06: Güney Afrika, Mozambik, Madagaskar (saydam, 3 satır × 6 hücre)

Satır 1, Güney Afrika (ZA): 1. Maden tekerleği (don); 2. Karoo yel pompası (don); 3. Izgara dumanı (yuk).
Satır 2, Mozambik (MZ): 1. Ağ çerçevesi (sal); 2. Sahil sandalı (bob); 3. Kaju ağacı (yal).
Satır 3, Madagaskar (MG): 1. Gezgin palmiyesi (yal); 2. Denge kanolu (bob); 3. Rafya sepetleri (sal).

Ekler: `www/gorsel/ulke-ZA-1.webp`, `www/gorsel/ulke-MZ-1.webp`, `www/gorsel/ulke-MG-1.webp`, `www/gorsel/yuva-za-1.webp`, `www/gorsel/yuva-mz-1.webp`, `www/gorsel/yuva-mg-1.webp`.

Kesim: 1. satır `donati-za-{1,2,3}-{govde,parca}`; 2. satır `donati-mz-{1,2,3}-{govde,parca}`; 3. satır `donati-mg-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN06: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (Güney Afrika), cells left to right:
   cell 1: BODY of the item "Maden tekerleği": a tall steel lattice mine headframe tower with a small shed, an empty axle at the top. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 2: the MOVING PART alone: a big steel pulley sheave wheel with spokes, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 3: BODY of the item "Karoo yel pompası": a tall wooden-and-steel windmill pump tower with a round water reservoir at its foot. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 4: the MOVING PART alone: a multi-blade metal windpump rotor wheel, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 5: BODY of the item "Izgara dumanı": a round stone barbecue grill pit with a grate and glowing coals, no food. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 6: the MOVING PART alone: a soft grey puff of smoke; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
ROW 2 (Mozambik), cells left to right:
   cell 1: BODY of the item "Ağ çerçevesi": two wooden poles with a crossbar on a sandy shore with driftwood, an iron hook at the crossbar. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 2: the MOVING PART alone: a fishing net with floats drying and swaying, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Sahil sandalı": a small oval patch of turquoise shallow water with palm-wood mooring stakes. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 4: the MOVING PART alone: a small wooden sailing dhow canoe with a triangular sail, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Kaju ağacı": a sandy red-earth mound with some small stones. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 6: the MOVING PART alone: a cashew tree with a round crown and a few yellow-red cashew apples, trunk base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
ROW 3 (Madagaskar), cells left to right:
   cell 1: BODY of the item "Gezgin palmiyesi": a red-earth mound with small stones and green ferns. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 2: the MOVING PART alone: a traveller palm: a big flat fan of long banana-like leaves on a short trunk, base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
   cell 3: BODY of the item "Denge kanolu": a small oval patch of calm water with reeds and a wooden pole. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 4: the MOVING PART alone: a slim wooden outrigger canoe with a small sail, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Rafya sepetleri": a thatched wooden pole stand with a crossbar and a hook, red soil at its foot. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: three woven raffia baskets of different sizes hanging from a rope, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
```

### DN07: Tanzanya, Uganda, Kenya (saydam, 3 satır × 6 hücre)

Satır 1, Tanzanya (TZ): 1. Sisal çıkrığı (don); 2. Zanzibar dau (bob); 3. Kütük arı kovanı (sal).
Satır 2, Uganda (UG): 1. Papirüs kayığı (bob); 2. Muz bitkisi (yal); 3. Nehir çarkı (don).
Satır 3, Kenya (KE): 1. Kamp ateşi (yuk); 2. Semafor kolu (sal); 3. Lamu kayığı (bob).

Ekler: `www/gorsel/ulke-TZ-1.webp`, `www/gorsel/ulke-UG-1.webp`, `www/gorsel/ulke-KE-1.webp`, `www/gorsel/yuva-tz-1.webp`, `www/gorsel/yuva-ug-1.webp`, `www/gorsel/yuva-ke-1.webp`.

Kesim: 1. satır `donati-tz-{1,2,3}-{govde,parca}`; 2. satır `donati-ug-{1,2,3}-{govde,parca}`; 3. satır `donati-ke-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN07: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (Tanzanya), cells left to right:
   cell 1: BODY of the item "Sisal çıkrığı": a wooden frame stand with an empty axle pin next to a bundle of sisal fibre. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 2: the MOVING PART alone: a wooden rope-twisting wheel with spokes, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 3: BODY of the item "Zanzibar dau": a small oval patch of turquoise water with a coral-stone edge and a mooring post. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 4: the MOVING PART alone: a wooden dhow with a big triangular lateen sail, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Kütük arı kovanı": a big acacia tree trunk with a strong branch stub holding a hook. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: a hollow log beehive hanging horizontally from two ropes, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
ROW 2 (Uganda), cells left to right:
   cell 1: BODY of the item "Papirüs kayığı": a small oval patch of calm lake water with papyrus reeds and a wooden post. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 2: the MOVING PART alone: a small boat made of papyrus reed bundles, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Muz bitkisi": a red-earth mound with a little mulch and small stones. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 4: the MOVING PART alone: a banana plant with huge green leaves and a hanging bunch of green bananas, base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
   cell 5: BODY of the item "Nehir çarkı": a small wooden stream channel with stone sides and an empty axle stub. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 6: the MOVING PART alone: a wooden water wheel with paddles, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
ROW 3 (Kenya), cells left to right:
   cell 1: BODY of the item "Kamp ateşi": a ring of stones around a small wood fire with a clay pot, flames and glowing coals. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 2: the MOVING PART alone: a soft grey puff of smoke; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
   cell 3: BODY of the item "Semafor kolu": an old railway signal post made of wood and iron with a pivot pin and a small station hut. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 4: the MOVING PART alone: a red-and-white railway semaphore arm board, symmetric around its centre; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Lamu kayığı": a small oval patch of turquoise water with a coral-stone edge and a mooring post. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 6: the MOVING PART alone: a small wooden sailing boat with a patched sail, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
```

### DN08: Etiyopya, Sudan, Mısır (saydam, 3 satır × 6 hücre)

Satır 1, Etiyopya (ET): 1. Kahve cezvesi (yuk); 2. Kuyu makarası (don); 3. Asılı sepet (sal).
Satır 2, Sudan (SD): 1. Nil yelkenlisi (bob); 2. Su testisi (sal); 3. Hurma yaprağı (yal).
Satır 3, Mısır (EG): 1. Sakiye (don); 2. Papirüs bitkisi (yal); 3. Şaduf (sal).

Ekler: `www/gorsel/ulke-ET-1.webp`, `www/gorsel/ulke-SD-1.webp`, `www/gorsel/ulke-EG-1.webp`, `www/gorsel/yuva-et-1.webp`, `www/gorsel/yuva-sd-1.webp`, `www/gorsel/yuva-eg-1.webp`.

Kesim: 1. satır `donati-et-{1,2,3}-{govde,parca}`; 2. satır `donati-sd-{1,2,3}-{govde,parca}`; 3. satır `donati-eg-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN08: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (Etiyopya), cells left to right:
   cell 1: BODY of the item "Kahve cezvesi": a small charcoal brazier on a grass mat with a round black clay coffee pot (jebena) with a long neck. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 2: the MOVING PART alone: a soft white puff of steam; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
   cell 3: BODY of the item "Kuyu makarası": a stone-ringed highland well with a wooden frame and an empty axle bracket. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 4: the MOVING PART alone: a small wooden rope pulley wheel with a rope groove, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 5: BODY of the item "Asılı sepet": a round thatched hut wall corner with a wooden beam and a hook. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: a colourful round woven basket with a lid hanging on a cord, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
ROW 2 (Sudan), cells left to right:
   cell 1: BODY of the item "Nil yelkenlisi": a small oval patch of calm brown river water with reeds and a mud bank edge. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 2: the MOVING PART alone: a small Nile sailing boat with a tall triangular sail, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Su testisi": a mud-brick wall corner with a wooden beam and a hook. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 4: the MOVING PART alone: a clay water jar hanging in a rope net, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Hurma yaprağı": a sandy mound with small stones and dry grass. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 6: the MOVING PART alone: a date palm with a crown of feathery fronds and date bunches, trunk base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
ROW 3 (Mısır), cells left to right:
   cell 1: BODY of the item "Sakiye": a mud-brick pit house with an irrigation channel and an empty wooden axle on its roof post. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 2: the MOVING PART alone: a large wooden waterwheel (sakiye) with small pots around its rim, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 3: BODY of the item "Papirüs bitkisi": a muddy bank mound with a few stones. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 4: the MOVING PART alone: a clump of papyrus plants with tall stems and feathery tops, base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
   cell 5: BODY of the item "Şaduf": a mud-brick pillar by a small water channel with a wooden pivot pin on top. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: a long wooden shaduf lever pole with a bucket at one end and a mud counterweight at the other, symmetric around its centre; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
```

### DN09: Yemen, Suudi Arabistan, Filistin (saydam, 3 satır × 6 hücre)

Satır 1, Yemen (YE): 1. Ejder kanı ağacı (yal); 2. Taraça makarası (don); 3. Boş salıncak (sal).
Satır 2, Suudi Arabistan (SA): 1. Kahve dellesi (yuk); 2. Rüzgâr türbini (don); 3. Deri kırba (sal).
Satır 3, Filistin (PS): 1. Zeytin dalı (yal); 2. Zeytin taşı (don); 3. Taş çeşme (dus).

Ekler: `www/gorsel/ulke-YE-1.webp`, `www/gorsel/ulke-SA-1.webp`, `www/gorsel/ulke-PS-1.webp`, `www/gorsel/yuva-ye-1.webp`, `www/gorsel/yuva-sa-1.webp`, `www/gorsel/yuva-ps-1.webp`.

Kesim: 1. satır `donati-ye-{1,2,3}-{govde,parca}`; 2. satır `donati-sa-{1,2,3}-{govde,parca}`; 3. satır `donati-ps-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN09: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (Yemen), cells left to right:
   cell 1: BODY of the item "Ejder kanı ağacı": a rocky mound of grey stones and dry grass. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 2: the MOVING PART alone: a dragon blood tree: thick trunk with a wide umbrella-shaped crown, base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
   cell 3: BODY of the item "Taraça makarası": a terraced stone well house with a wooden frame and an empty axle bracket. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 4: the MOVING PART alone: a small wooden rope pulley wheel with a rope groove, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 5: BODY of the item "Boş salıncak": a strong wooden A-frame stand with a top beam and two hooks, sand and grass. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: an empty rope swing with a small wooden seat board, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
ROW 2 (Suudi Arabistan), cells left to right:
   cell 1: BODY of the item "Kahve dellesi": a small coals brazier on a woven mat with a big brass coffee pot (dallah) with a long spout. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 2: the MOVING PART alone: a soft white puff of steam; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
   cell 3: BODY of the item "Rüzgâr türbini": a slim white wind-turbine mast with a small box at the top and an empty hub. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 4: the MOVING PART alone: three white turbine blades from a hub, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 5: BODY of the item "Deri kırba": a rough wooden tripod of three poles tied at the top with a hook, sand. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: a leather water skin hanging on a rope, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
ROW 3 (Filistin), cells left to right:
   cell 1: BODY of the item "Zeytin dalı": a dry-stone terrace wall corner with a mound of earth. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 2: the MOVING PART alone: a young olive tree with silvery leaves and a few green olives, base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
   cell 3: BODY of the item "Zeytin taşı": a stone oil-press basin with a short central wooden post and an empty axle. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 4: the MOVING PART alone: a big round stone millstone disc with a worn edge, seen slightly from above; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 5: BODY of the item "Taş çeşme": a stone wall spring fountain with a spout and a small trough. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spout or drip point where the TOP-CENTRE of the part will start to fall.
   cell 6: the MOVING PART alone: one single blue water droplet (teardrop shape) with a tiny highlight; with its TOP-CENTRE as the starting point. No magenta in this cell.
```

### DN10: Irak, İran, Özbekistan (saydam, 3 satır × 6 hücre)

Satır 1, Irak (IQ): 1. Su dolabı (don); 2. Kamış kayığı (bob); 3. Tandır dumanı (yuk).
Satır 2, İran (IR): 1. Rüzgâr çarkı (don); 2. Nar ağacı (yal); 3. Asılı halı (sal).
Satır 3, Özbekistan (UZ): 1. İpek çıkrığı (don); 2. Dut ağacı (yal); 3. Kavun ipi (sal).

Ekler: `www/gorsel/ulke-IQ-1.webp`, `www/gorsel/ulke-IR-1.webp`, `www/gorsel/ulke-UZ-1.webp`, `www/gorsel/yuva-iq-1.webp`, `www/gorsel/yuva-ir-1.webp`, `www/gorsel/yuva-uz-1.webp`.

Kesim: 1. satır `donati-iq-{1,2,3}-{govde,parca}`; 2. satır `donati-ir-{1,2,3}-{govde,parca}`; 3. satır `donati-uz-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN10: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (Irak), cells left to right:
   cell 1: BODY of the item "Su dolabı": a clay-brick river bank block with a water channel and an empty wooden axle. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 2: the MOVING PART alone: a big wooden river waterwheel (noria) with paddles, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 3: BODY of the item "Kamış kayığı": a small oval patch of calm marsh water with tall reeds around it. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 4: the MOVING PART alone: a long dark tar-sealed reed boat with a high curved bow, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Tandır dumanı": a round clay bread oven (tandoor) with a chimney opening on top, glowing mouth. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 6: the MOVING PART alone: a soft white puff of steam; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
ROW 2 (İran), cells left to right:
   cell 1: BODY of the item "Rüzgâr çarkı": a stack of mud-brick walls with vertical slots forming a windmill house, an empty vertical axle on top. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 2: the MOVING PART alone: a vertical-axis windmill rotor with eight reed-mat sails, seen from slightly above; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 3: BODY of the item "Nar ağacı": a blue-tiled garden bed edge with soil. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 4: the MOVING PART alone: a pomegranate tree with red fruits and small leaves, base of the stem at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
   cell 5: BODY of the item "Asılı halı": a mud wall with a wooden beam and two hooks. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: a woven carpet with an abstract geometric pattern hanging, symmetric left to right, no writing; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
ROW 3 (Özbekistan), cells left to right:
   cell 1: BODY of the item "İpek çıkrığı": a wooden silk-reeling stand with an empty axle pin and a basket of cocoons. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 2: the MOVING PART alone: a wooden reel wheel with a spool of silk thread, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 3: BODY of the item "Dut ağacı": a mud-brick edged garden bed with soil and grass. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 4: the MOVING PART alone: a mulberry tree with a round green crown, trunk base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
   cell 5: BODY of the item "Kavun ipi": a mud-brick house corner with a wooden beam and a hook. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: a rope hung with elongated melons drying in the air, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
```

### DN11: Afganistan, Pakistan, Hindistan (saydam, 3 satır × 6 hücre)

Satır 1, Afganistan (AF): 1. Dere değirmeni (don); 2. Halı tezgâhı (kay); 3. Kuru meyve ipi (sal).
Satır 2, Pakistan (PK): 1. Çay ocağı (yuk); 2. Rüzgâr çarkı (don); 3. Kayısı ipi (sal).
Satır 3, Hindistan (IN): 1. Balık ağı kolu (sal); 2. Su çarkı (don); 3. Mango ağacı (yal).

Ekler: `www/gorsel/ulke-AF-1.webp`, `www/gorsel/ulke-PK-1.webp`, `www/gorsel/ulke-IN-1.webp`, `www/gorsel/yuva-af-1.webp`, `www/gorsel/yuva-pk-1.webp`, `www/gorsel/yuva-in-1.webp`.

Kesim: 1. satır `donati-af-{1,2,3}-{govde,parca}`; 2. satır `donati-pk-{1,2,3}-{govde,parca}`; 3. satır `donati-in-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN11: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (Afganistan), cells left to right:
   cell 1: BODY of the item "Dere değirmeni": a small stone mill hut over a mountain stream with an empty axle stub on its wall. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 2: the MOVING PART alone: a small horizontal-style wooden mill wheel with paddles, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 3: BODY of the item "Halı tezgâhı": a wooden carpet loom frame with a bright carpet strip and a straight wooden rail. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact middle of the straight track where the CENTRE of the part will move to and fro.
   cell 4: the MOVING PART alone: a small wooden carpet beater comb tool, side view; side view, its centre at the middle of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Kuru meyve ipi": a mud-brick wall corner with a wooden beam and a hook. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: a rope strung with dried apricots and grapes hanging, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
ROW 2 (Pakistan), cells left to right:
   cell 1: BODY of the item "Çay ocağı": a small roadside tea stand: a clay stove with a dented kettle and a stack of cups, no sign. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 2: the MOVING PART alone: a soft white puff of steam; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
   cell 3: BODY of the item "Rüzgâr çarkı": a painted wooden stick standing in a flower pot with soil. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 4: the MOVING PART alone: a paper pinwheel with four bright blades, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 5: BODY of the item "Kayısı ipi": a stone terrace house corner with a wooden beam and a hook. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: a rope strung with orange apricots drying, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
ROW 3 (Hindistan), cells left to right:
   cell 1: BODY of the item "Balık ağı kolu": a wooden pier with a big wooden frame and a pivot pin on top, over water. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 2: the MOVING PART alone: a cantilever fishing net lift: a long wooden pole with a square net hanging from its end, symmetric around its centre; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Su çarkı": a brick irrigation well with a channel and an empty axle bracket. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 4: the MOVING PART alone: a wooden Persian-wheel with small pots, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 5: BODY of the item "Mango ağacı": a mud mound with grass and a few small stones. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 6: the MOVING PART alone: a mango tree with a round dark green crown and some yellow mangoes, trunk base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
```

### DN12: Bangladeş, Myanmar, Tayland (saydam, 3 satır × 6 hücre)

Satır 1, Bangladeş (BD): 1. Nehir teknesi (bob); 2. Jüt demeti (sal); 3. Bambu çanı (sal).
Satır 2, Myanmar (MM): 1. Inle kayığı (bob); 2. Dönen şemsiye (don); 3. Yüzen bahçe (bob).
Satır 3, Tayland (TH): 1. Uzun kuyruk (bob); 2. Hindistan cevizi (yal); 3. Tarla çarkı (don).

Ekler: `www/gorsel/ulke-BD-1.webp`, `www/gorsel/ulke-MM-1.webp`, `www/gorsel/ulke-TH-1.webp`, `www/gorsel/yuva-bd-1.webp`, `www/gorsel/yuva-mm-1.webp`, `www/gorsel/yuva-th-1.webp`.

Kesim: 1. satır `donati-bd-{1,2,3}-{govde,parca}`; 2. satır `donati-mm-{1,2,3}-{govde,parca}`; 3. satır `donati-th-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN12: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (Bangladeş), cells left to right:
   cell 1: BODY of the item "Nehir teknesi": a small oval patch of muddy river water with reeds and a bamboo pole. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 2: the MOVING PART alone: a wooden country boat with a patched brown sail, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Jüt demeti": a bamboo frame with a crossbar and a hook beside a straw hut corner. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 4: the MOVING PART alone: bundles of golden jute fibre hanging to dry, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Bambu çanı": a bamboo pole stand with a crossbar and a hook beside a banana plant. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: a wind chime of hollow bamboo tubes of different lengths, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
ROW 2 (Myanmar), cells left to right:
   cell 1: BODY of the item "Inle kayığı": a small oval patch of calm lake water with floating water hyacinth and a bamboo pole. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 2: the MOVING PART alone: a slim long wooden lake boat with a curved bow, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Dönen şemsiye": a bamboo stand with a small wooden pin on top in a pot with soil. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 4: the MOVING PART alone: a round painted paper parasol seen from above with a pattern of flowers, spokes visible; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 5: BODY of the item "Yüzen bahçe": a small oval patch of calm lake water with bamboo poles holding the garden in place. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 6: the MOVING PART alone: a floating garden bed of green tomato plants with red tomatoes, floating; drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
ROW 3 (Tayland), cells left to right:
   cell 1: BODY of the item "Uzun kuyruk": a small oval patch of calm canal water with wooden stilts and a rope. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 2: the MOVING PART alone: a slim long-tail wooden boat with a long propeller pole at the back, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Hindistan cevizi": a sandy mound with a few small stones and sea grass. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 4: the MOVING PART alone: a coconut palm with a crown of long fronds and coconuts, trunk base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
   cell 5: BODY of the item "Tarla çarkı": a bamboo pole in a rice paddy bank with an empty axle pin. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 6: the MOVING PART alone: a wind spinner made of shiny plastic bottle halves in a circle, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
```

### DN13: Malezya, Endonezya, Filipinler (saydam, 3 satır × 6 hücre)

Satır 1, Malezya (MY): 1. Bambu çıngırak (sal); 2. Kauçuk damlası (dus); 3. Satay buharı (yuk).
Satır 2, Endonezya (ID): 1. Bambu oluk (dus); 2. Phinisi (bob); 3. Batik kazanı (yuk).
Satır 3, Filipinler (PH): 1. Bangka (bob); 2. Kabuk çan (sal); 3. Bambu çarkı (don).

Ekler: `www/gorsel/ulke-MY-1.webp`, `www/gorsel/ulke-ID-1.webp`, `www/gorsel/ulke-PH-1.webp`, `www/gorsel/yuva-my-1.webp`, `www/gorsel/yuva-id-1.webp`, `www/gorsel/yuva-ph-1.webp`.

Kesim: 1. satır `donati-my-{1,2,3}-{govde,parca}`; 2. satır `donati-id-{1,2,3}-{govde,parca}`; 3. satır `donati-ph-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN13: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (Malezya), cells left to right:
   cell 1: BODY of the item "Bambu çıngırak": a wooden stilt house porch corner with a beam and a hook. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 2: the MOVING PART alone: a wind chime of hollow bamboo tubes and coconut shell, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Kauçuk damlası": a rubber tree trunk with a diagonal cut, a small spout and a tiny cup below it. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spout or drip point where the TOP-CENTRE of the part will start to fall.
   cell 4: the MOVING PART alone: one single white latex droplet (teardrop shape) with a tiny highlight; with its TOP-CENTRE as the starting point. No magenta in this cell.
   cell 5: BODY of the item "Satay buharı": a small charcoal grill stand with a grate and glowing coals, no food. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 6: the MOVING PART alone: a soft grey puff of smoke; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
ROW 2 (Endonezya), cells left to right:
   cell 1: BODY of the item "Bambu oluk": a bamboo water pipe on a wooden support above a stone basin in a rice terrace edge. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spout or drip point where the TOP-CENTRE of the part will start to fall.
   cell 2: the MOVING PART alone: one single blue water droplet (teardrop shape) with a tiny highlight; with its TOP-CENTRE as the starting point. No magenta in this cell.
   cell 3: BODY of the item "Phinisi": a small oval patch of turquoise harbour water with a wooden quay edge and a bollard. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 4: the MOVING PART alone: a traditional wooden phinisi schooner with two tall masts and sails, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Batik kazanı": a small wooden hut stand with a copper pot over a clay stove with a short chimney. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 6: the MOVING PART alone: a soft white puff of steam; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
ROW 3 (Filipinler), cells left to right:
   cell 1: BODY of the item "Bangka": a small oval patch of turquoise shallow water with bamboo mooring poles. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 2: the MOVING PART alone: a slim wooden outrigger boat with two bamboo arms and floats, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Kabuk çan": a bamboo pole with a crossbar and a hook beside a nipa hut wall. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 4: the MOVING PART alone: a wind chime of many flat translucent shell discs (capiz) on strings, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Bambu çarkı": a rice terrace stone edge with a bamboo channel and an empty axle post. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 6: the MOVING PART alone: a big bamboo water wheel with bamboo tubes, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
```

### DN14: Vietnam, Çin, Güney Kore (saydam, 3 satır × 6 hücre)

Satır 1, Vietnam (VN): 1. Sepet tekne (bob); 2. Bambu korusu (yal); 3. Çorba kazanı (yuk).
Satır 2, Çin (CN): 1. Rüzgâr çarkı (don); 2. Bambu sal (bob); 3. Çay demliği (yuk).
Satır 3, Güney Kore (KR): 1. Dere değirmeni (don); 2. Hurma ipi (sal); 3. Jeju kayığı (bob).

Ekler: `www/gorsel/ulke-VN-1.webp`, `www/gorsel/ulke-CN-1.webp`, `www/gorsel/ulke-KR-1.webp`, `www/gorsel/yuva-vn-1.webp`, `www/gorsel/yuva-cn-1.webp`, `www/gorsel/yuva-kr-1.webp`.

Kesim: 1. satır `donati-vn-{1,2,3}-{govde,parca}`; 2. satır `donati-cn-{1,2,3}-{govde,parca}`; 3. satır `donati-kr-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN14: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (Vietnam), cells left to right:
   cell 1: BODY of the item "Sepet tekne": a small oval patch of calm river water with reeds and a bamboo pole. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 2: the MOVING PART alone: a small round woven basket boat (coracle) with a short oar, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Bambu korusu": a mossy stone mound with grass and a few small stones. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 4: the MOVING PART alone: a clump of tall green bamboo stalks with leaves, base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
   cell 5: BODY of the item "Çorba kazanı": a small street cooking stand: a big pot on a charcoal stove with tiny stools beside, no sign. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 6: the MOVING PART alone: a soft white puff of steam; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
ROW 2 (Çin), cells left to right:
   cell 1: BODY of the item "Rüzgâr çarkı": a bamboo pole planted in a mound of soil with grass. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 2: the MOVING PART alone: a bright paper pinwheel with six blades, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 3: BODY of the item "Bambu sal": a small oval patch of misty calm river water with rocks and a bamboo pole. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 4: the MOVING PART alone: a small bamboo raft of five poles tied together with a little pole, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Çay demliği": a low wooden tea table with a clay teapot, a small stove and cups. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 6: the MOVING PART alone: a soft white puff of steam; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
ROW 3 (Güney Kore), cells left to right:
   cell 1: BODY of the item "Dere değirmeni": a small thatched watermill house with a wooden trough and an empty axle stub. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 2: the MOVING PART alone: a wooden water wheel with paddles, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 3: BODY of the item "Hurma ipi": a hanok house eaves corner (tiled roof edge) with a wooden beam and a hook. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 4: the MOVING PART alone: a string of orange dried persimmons hanging in rows, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Jeju kayığı": a small oval patch of dark sea water with black volcanic stones and a post. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 6: the MOVING PART alone: a small wooden fishing boat with a little cabin, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
```

### DN15: Japonya, Rusya, Kanada (saydam, 3 satır × 6 hücre)

Satır 1, Japonya (JP): 1. Bambu darbe (sal); 2. Cam çan (sal); 3. Sıcak su (yuk).
Satır 2, Rusya (RU): 1. Kızak (kay); 2. Huş ağacı (yal); 3. Yel değirmeni (don).
Satır 3, Kanada (CA): 1. Şurup kovası (dus); 2. Göl kanosu (bob); 3. Kabin ocağı (yuk).

Ekler: `www/gorsel/ulke-JP-1.webp`, `www/gorsel/ulke-RU-1.webp`, `www/gorsel/ulke-CA-1.webp`, `www/gorsel/yuva-jp-1.webp`, `www/gorsel/yuva-ru-1.webp`, `www/gorsel/yuva-ca-1.webp`.

Kesim: 1. satır `donati-jp-{1,2,3}-{govde,parca}`; 2. satır `donati-ru-{1,2,3}-{govde,parca}`; 3. satır `donati-ca-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN15: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (Japonya), cells left to right:
   cell 1: BODY of the item "Bambu darbe": a mossy stone water basin with a bamboo spout and a wooden stand with a pivot pin, a garden. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 2: the MOVING PART alone: a tilting bamboo water tube on a pivot, symmetric around its centre; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Cam çan": a wooden house eave corner with a beam and a hook. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 4: the MOVING PART alone: a small round glass wind chime with a plain paper strip, symmetric left to right, no writing; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Sıcak su": a small stone-rimmed hot-spring pool surrounded by rocks and a tiny wooden bucket, no people. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 6: the MOVING PART alone: a soft white puff of steam; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
ROW 2 (Rusya), cells left to right:
   cell 1: BODY of the item "Kızak": a short snowy slope track with two wooden poles at both ends and snow. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact middle of the straight track where the CENTRE of the part will move to and fro.
   cell 2: the MOVING PART alone: an empty small wooden sled with curved runners, side view; side view, its centre at the middle of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Huş ağacı": a snowy mound with a few stones and dry grass. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 4: the MOVING PART alone: a white birch tree with a black-striped trunk and a crown of yellow leaves, base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
   cell 5: BODY of the item "Yel değirmeni": a wooden octagonal log windmill house with an empty axle at the front of the cap. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 6: the MOVING PART alone: four wooden windmill sails in a cross, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
ROW 3 (Kanada), cells left to right:
   cell 1: BODY of the item "Şurup kovası": a maple tree trunk with a metal spout and a small bucket hanging under it. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spout or drip point where the TOP-CENTRE of the part will start to fall.
   cell 2: the MOVING PART alone: one single golden maple-sap droplet (teardrop shape) with a tiny highlight; with its TOP-CENTRE as the starting point. No magenta in this cell.
   cell 3: BODY of the item "Göl kanosu": a small oval patch of calm lake water with a wooden dock edge and a pine log. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 4: the MOVING PART alone: a classic red wooden canoe with two paddles resting inside, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Kabin ocağı": a small log cabin with a stone chimney and a woodpile. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 6: the MOVING PART alone: a soft grey puff of smoke; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
```

### DN16: ABD, Meksika, Kolombiya (saydam, 3 satır × 6 hücre)

Satır 1, ABD (US): 1. Çiftlik yel pompası (don); 2. Vapur çarkı (don); 3. Sundurma salıncağı (sal).
Satır 2, Meksika (MX): 1. Trajinera (bob); 2. Hamak (sal); 3. Agave (yal).
Satır 3, Kolombiya (CO): 1. Frailejón (yal); 2. Balkon saksısı (sal); 3. Kahve ezme çarkı (don).

Ekler: `www/gorsel/ulke-US-1.webp`, `www/gorsel/ulke-MX-1.webp`, `www/gorsel/ulke-CO-1.webp`, `www/gorsel/yuva-us-1.webp`, `www/gorsel/yuva-mx-1.webp`, `www/gorsel/yuva-co-1.webp`.

Kesim: 1. satır `donati-us-{1,2,3}-{govde,parca}`; 2. satır `donati-mx-{1,2,3}-{govde,parca}`; 3. satır `donati-co-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN16: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (ABD), cells left to right:
   cell 1: BODY of the item "Çiftlik yel pompası": a tall wooden-and-steel windmill pump tower with a wooden water trough at its foot. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 2: the MOVING PART alone: a multi-blade metal windmill rotor wheel, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 3: BODY of the item "Vapur çarkı": the stern of a small white riverboat hull on a wooden pier with an empty axle at the back. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 4: the MOVING PART alone: a big red wooden paddle wheel, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 5: BODY of the item "Sundurma salıncağı": a white wooden porch frame with a top beam and two hooks. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 6: the MOVING PART alone: a wooden porch swing bench on two chains, empty, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
ROW 2 (Meksika), cells left to right:
   cell 1: BODY of the item "Trajinera": a small oval patch of calm canal water with flowers floating and a wooden pole. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 2: the MOVING PART alone: a flat colourful wooden canal boat with a flower arch (no writing), floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Hamak": two thick wooden posts connected by a top beam in a sandy yard. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 4: the MOVING PART alone: a woven rope hammock in white and blue, empty, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Agave": a rocky dry-earth mound with small stones. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 6: the MOVING PART alone: a blue agave plant with thick pointed fleshy leaves, base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
ROW 3 (Kolombiya), cells left to right:
   cell 1: BODY of the item "Frailejón": a high-moor mound with grass and small stones. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 2: the MOVING PART alone: a frailejón plant: a woolly silver rosette of leaves on a short furry trunk, base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
   cell 3: BODY of the item "Balkon saksısı": a colourful pastel balcony railing corner with a wooden beam and a hook. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach.
   cell 4: the MOVING PART alone: a hanging pot full of bright flowers on chains, symmetric left to right; hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Kahve ezme çarkı": a wooden coffee-pulping stand with a hopper, a sack of beans and an empty axle. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 6: the MOVING PART alone: a cast-iron crank wheel with a handle, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
```

### DN17: Peru, Brezilya, Arjantin (saydam, 3 satır × 6 hücre)

Satır 1, Peru (PE): 1. Totora kayığı (bob); 2. Dokuma çerçevesi (kay); 3. Ichu otu (yal).
Satır 2, Brezilya (BR): 1. Nehir teknesi (bob); 2. Kamış değirmeni (don); 3. Buriti palmiyesi (yal).
Satır 3, Arjantin (AR): 1. Mate suyu (yuk); 2. Pampa otu (yal); 3. Buz kütlesi (bob).

Ekler: `www/gorsel/ulke-PE-1.webp`, `www/gorsel/ulke-BR-1.webp`, `www/gorsel/ulke-AR-1.webp`, `www/gorsel/yuva-pe-1.webp`, `www/gorsel/yuva-br-1.webp`, `www/gorsel/yuva-ar-1.webp`.

Kesim: 1. satır `donati-pe-{1,2,3}-{govde,parca}`; 2. satır `donati-br-{1,2,3}-{govde,parca}`; 3. satır `donati-ar-{1,2,3}-{govde,parca}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted
spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.
Original art only: no existing game's, film's or brand's characters.

Sheet DN17: ANIMATED COUNTRY PROPS for a cute children's video game (2D illustrated sprite art). Each prop is made of two separate
pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT
background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,
no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving
part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.
Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are
drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base
(a few stones, grass tufts, sand or soil attached to it).

ROW 1 (Peru), cells left to right:
   cell 1: BODY of the item "Totora kayığı": a small oval patch of calm mountain-lake water with totora reeds and a pole. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 2: the MOVING PART alone: a reed boat made of totora bundles with a curved upturned bow, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Dokuma çerçevesi": a wooden weaving frame with a colourful woven band on a straight stick. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact middle of the straight track where the CENTRE of the part will move to and fro.
   cell 4: the MOVING PART alone: a small wooden weaving shuttle stick with yarn, side view; side view, its centre at the middle of the drawing. No magenta in this cell.
   cell 5: BODY of the item "Ichu otu": a stony high-plateau mound with a few small stones. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 6: the MOVING PART alone: a tuft of tall golden puna grass with fine blades, base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
ROW 2 (Brezilya), cells left to right:
   cell 1: BODY of the item "Nehir teknesi": a small oval patch of brown river water with a wooden dock edge and floating plants. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 2: the MOVING PART alone: a wide wooden Amazon river boat with a small roof, floating (no people); drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
   cell 3: BODY of the item "Kamış değirmeni": a small old stone sugar-mill house with an empty axle stub on its wall and a water channel. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact axle or hub position where the CENTRE of the part will sit.
   cell 4: the MOVING PART alone: a big wooden water wheel with paddles, seen face-on; seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre. No magenta in this cell.
   cell 5: BODY of the item "Buriti palmiyesi": a red-earth mound with tufts of grass and small stones. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 6: the MOVING PART alone: a buriti palm with a crown of big fan-shaped fronds, trunk base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
ROW 3 (Arjantin), cells left to right:
   cell 1: BODY of the item "Mate suyu": a small clay stove with a kettle and a gourd cup with a metal straw on a wooden stump. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise.
   cell 2: the MOVING PART alone: a soft white puff of steam; a soft round shape with its BOTTOM-CENTRE as the starting point. No magenta in this cell.
   cell 3: BODY of the item "Pampa otu": a flat earth mound with a few small stones. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base).
   cell 4: the MOVING PART alone: a big tuft of pampas grass with tall silvery feathery plumes, base at the bottom; upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root. No magenta in this cell.
   cell 5: BODY of the item "Buz kütlesi": a small oval patch of cold glacial milky-blue water with grey rocks on its edge. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px marks the exact centre of the water surface where the part will float.
   cell 6: the MOVING PART alone: a small floating iceberg chunk with a white top and blue sides, floating; drawn in its natural floating pose, its centre at the middle of the drawing. No magenta in this cell.
```
