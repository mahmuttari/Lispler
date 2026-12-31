# Hayalet Avcıları: Süper Atış Efekt Parçaları için ChatGPT istem paketi (SU01-SU03, SLH3)

Hazırlandı: 3 Aralık 2026. Kullanıcının isteği: *"Silahların karışık olasılıklarla farklı oranlarla süper atışları olsun. [...] Süper atış
görüntüleri de 3 kademede olsun."*

## Kurallar

- Görsel yalnız ChatGPT'den gelir; Claude çizmez, yalnız keser. **Hareket tamamen kodla**: patlama, dönme, ölçek, solma, düşme, parçacık
  dağılması (`www/super-atis.js`). Parçalar ayrı ve dönmeye uygun çizilir.
- Üç pafta, üç kademe: **SU01 sade, SU02 belirgin, SU03 görkemli**. Her pafta 1536 × 1024, saydam, **3 sütun × 2 satır** (hücre 512 px);
  6 hücrenin hepsi dolu. Parçalar **renksiz inci beyazı / açık gümüş grisi** çizilir: kod her silahın rengine boyar (çarpma karışımı).
  Yazı, harf, sayı, bayrak, logo, kişi yok.

## Üretim (bulut, Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-SUPER.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamsuper \
  python3 araclar/codex_gorsel.py SU01 SU02 SU03
```

## Kesim

`python3 araclar/gorsel_kes.py --ek SU01 SU02 SU03` (tablo: `SUPER_PAFTALAR`). Çıktı: `www/gorsel/super-t<1-3>-isik.webp`,
`-halka`, `-yildiz`, `-parca1`, `-parca2`, `-iz` (kademe başına 6, toplam 18).

## Paftalar

### SU01: Süper atış, kademe 1: sade (saydam, 3 × 2)

Hücreler: 1. küçük ışık patlaması; 2. ince halka; 3. dört köşeli ince pırıltı; 4. küçük damla parça; 5. küçük elmas parça; 6. kısa kuyruk izi.

Ekler: `www/gorsel/tp-parilti-1.webp`, `www/gorsel/kayan-yildiz-sari.webp`, `www/gorsel/kayan-parilti-cam.webp`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean thin outline of even weight, one soft light from the UPPER LEFT. IMPORTANT COLOUR RULE: every
sprite on this sheet is drawn in NEUTRAL PEARL-WHITE and very light silver-grey only (white body, soft light-grey shading, a slightly
darker grey rim line), with NO hue at all, because game code tints each sprite to the colour of a different weapon. Original art only: no
existing game's, film's or brand's characters.

Sheet SU01: SIX SEPARATE MAGICAL IMPACT-EFFECT SPRITES for the "super shot" effect of a children's video game, TIER 1 (the plain, simple,
everyday level). 2D illustrated sprite art, cheerful and sweet, nothing scary. TRANSPARENT background. No ground, NO cast shadows, no text,
no letters, no numbers, no flags, no logos, no people, no grid lines, no frames, no arrows, no motion lines.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 3 COLUMNS x 2 ROWS (each cell
512 px). Each of the six cells holds exactly ONE separate object, centred in its cell, with at least 24 px of empty transparent space on
every side. Objects never touch, never overlap and never cross into a neighbouring cell. Each object is ONE single connected shape with
soft but clearly OPAQUE edges (the shape itself is a solid sprite; no faint semi-transparent glow, no haze, no smoke, no mist).

CELL 1 (top left): a SMALL FLASH BURST: a round bright white core with eight short, thin, pointed rays around it like a simple sunburst,
flat and clean, symmetric so that code can spin it. About 65 percent of the cell.

CELL 2 (top middle): a THIN RING: a perfectly round, slim, evenly thick pearl-white ring, the CENTRE of the ring completely TRANSPARENT
(empty), a thin grey rim line on both edges, no decoration. About 80 percent of the cell wide and tall.

CELL 3 (top right): a FOUR-POINTED SPARKLE: a simple slim twinkle star with four long thin points and a small round white centre,
symmetric. About 70 percent of the cell.

CELL 4 (bottom left): a SMALL DROPLET PIECE: a single plump teardrop shape pointing to the upper right, glossy pearl-white with one small
highlight. About 45 percent of the cell.

CELL 5 (bottom middle): a SMALL DIAMOND PIECE: a single plain rounded diamond (rhombus) chunk, pearl-white, one lighter facet on the upper
left. About 45 percent of the cell.

CELL 6 (bottom right): a SHORT STREAK: a short slim comet-like streak lying horizontally, round bright head on the RIGHT end and a
tapering tail to the LEFT, one connected shape, pearl-white. About 85 percent of the cell wide.
```

### SU02: Süper atış, kademe 2: belirgin (saydam, 3 × 2)

Hücreler: 1. çok ışınlı patlama; 2. çift katlı halka; 3. dört köşeli pırıltı + minik boncuklar; 4. yassı kristal parça; 5. yıldız parça; 6. uzun kuyruk izi.

Ekler: `www/gorsel/tp-parilti-1.webp`, `www/gorsel/kayan-yildiz-sari.webp`, `www/gorsel/kayan-parilti-cam.webp`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean thin outline of even weight, one soft light from the UPPER LEFT. IMPORTANT COLOUR RULE: every
sprite on this sheet is drawn in NEUTRAL PEARL-WHITE and very light silver-grey only (white body, soft light-grey shading, a slightly
darker grey rim line), with NO hue at all, because game code tints each sprite to the colour of a different weapon. Original art only: no
existing game's, film's or brand's characters.

Sheet SU02: SIX SEPARATE MAGICAL IMPACT-EFFECT SPRITES for the "super shot" effect of a children's video game, TIER 2 (the clearly
noticeable, stronger level: richer than a plain tier-1 sprite, but still compact). 2D illustrated sprite art, cheerful and sweet, nothing
scary. TRANSPARENT background. No ground, NO cast shadows, no text, no letters, no numbers, no flags, no logos, no people, no grid lines,
no frames, no arrows, no motion lines.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 3 COLUMNS x 2 ROWS (each cell
512 px). Each of the six cells holds exactly ONE separate object, centred in its cell, with at least 24 px of empty transparent space on
every side. Objects never touch, never overlap and never cross into a neighbouring cell. Each object is ONE single connected shape with
soft but clearly OPAQUE edges (the shape itself is a solid sprite; no faint semi-transparent glow, no haze, no smoke, no mist).

CELL 1 (top left): a FLASH BURST: a round bright white core inside a ring of twelve alternating long and short pointed rays, with a thin
grey inner ring line between core and rays, bolder and bigger than a simple sunburst, symmetric. About 75 percent of the cell.

CELL 2 (top middle): a DOUBLE RING: two thick concentric pearl-white rings joined by eight short bridge ticks so that it is ONE connected
shape, the CENTRE completely TRANSPARENT (empty), glossy with a light-grey shading on the lower right. About 85 percent of the cell wide
and tall.

CELL 3 (top right): a FOUR-POINTED SPARKLE with long curved points and a chubby glossy centre, and FOUR small round pearl dots attached in
the diagonal gaps by short thin stems (still one connected shape), symmetric. About 80 percent of the cell.

CELL 4 (bottom left): a FLAT CRYSTAL SHARD: a long chunky faceted crystal shard (six facets visible), pointing to the upper right,
pearl-white with clear light-grey facet shading. About 60 percent of the cell.

CELL 5 (bottom middle): a CHUNKY FIVE-POINTED STAR with rounded points, a pearl-white face, a lighter beveled inner star and a thin grey
rim line. About 55 percent of the cell.

CELL 6 (bottom right): a LONG STREAK: a long comet-like streak lying horizontally, a big round bright head with a small ring around it on
the RIGHT end and a wide tapering tail with two short side fins to the LEFT, one connected shape, pearl-white. About 90 percent of the
cell wide.
```

### SU03: Süper atış, kademe 3: görkemli (saydam, 3 × 2)

Hücreler: 1. görkemli çok katmanlı patlama; 2. süslü üçlü halka; 3. taç gibi büyük pırıltı; 4. büyük çok yüzlü kristal; 5. büyük parlak yıldız; 6. görkemli kuyruklu iz.

Ekler: `www/gorsel/tp-parilti-1.webp`, `www/gorsel/kayan-yildiz-sari.webp`, `www/gorsel/kayan-parilti-cam.webp`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean thin outline of even weight, one soft light from the UPPER LEFT. IMPORTANT COLOUR RULE: every
sprite on this sheet is drawn in NEUTRAL PEARL-WHITE and very light silver-grey only (white body, soft light-grey shading, a slightly
darker grey rim line), with NO hue at all, because game code tints each sprite to the colour of a different weapon. Original art only: no
existing game's, film's or brand's characters.

Sheet SU03: SIX SEPARATE MAGICAL IMPACT-EFFECT SPRITES for the "super shot" effect of a children's video game, TIER 3 (the grand, rare,
spectacular level: the richest, most ornate and most impressive of the three tiers, yet each sprite stays inside its own cell and is a
compact sprite, not a full-screen effect). 2D illustrated sprite art, cheerful and sweet, nothing scary. TRANSPARENT background. No ground,
NO cast shadows, no text, no letters, no numbers, no flags, no logos, no people, no grid lines, no frames, no arrows, no motion lines.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 3 COLUMNS x 2 ROWS (each cell
512 px). Each of the six cells holds exactly ONE separate object, centred in its cell, with at least 24 px of empty transparent space on
every side. Objects never touch, never overlap and never cross into a neighbouring cell. Each object is ONE single connected shape with
soft but clearly OPAQUE edges (the shape itself is a solid sprite; no faint semi-transparent glow, no haze, no smoke, no mist).

CELL 1 (top left): a GRAND FLASH BURST: a big bright white core, a scalloped inner ring, then sixteen long layered pointed rays (long
rays with short rays between them) and a thin outer ring of small round dots joined to the ray tips so that it is ONE connected shape,
ornate and symmetric. About 88 percent of the cell.

CELL 2 (top middle): an ORNATE TRIPLE RING: three concentric pearl-white rings of different thicknesses joined by short ticks, with
twelve small rounded bead dots set into the outer ring, a scalloped outer edge, the CENTRE completely TRANSPARENT (empty), glossy with
grey shading. About 92 percent of the cell wide and tall.

CELL 3 (top right): a GRAND CROWN-LIKE SPARKLE: an eight-pointed star (four long points and four shorter diagonal points), a chunky
glossy centre with a small star carved into it, small bead dots at each long tip, symmetric. About 88 percent of the cell.

CELL 4 (bottom left): a BIG MULTI-FACETED CRYSTAL: a large cluster of one tall central crystal with two smaller crystals leaning on its
sides (one connected shape), pointing to the upper right, many clear facets, pearl-white with light-grey facet shading and a bright white
highlight. About 75 percent of the cell.

CELL 5 (bottom middle): a BIG SHINY STAR: a large chunky five-pointed star with rounded points, a beveled inner star, a small round
gem-like dot in the middle and a thin grey rim line, glossy. About 75 percent of the cell.

CELL 6 (bottom right): a GRAND STREAK: a long comet-like streak lying horizontally, a big round bright head with two small rings around
it on the RIGHT end, a wide fan-shaped tapering tail with four feathery fins and three tiny round beads behind it to the LEFT (beads
joined by thin bridges, one connected shape), pearl-white. About 95 percent of the cell wide.
```
