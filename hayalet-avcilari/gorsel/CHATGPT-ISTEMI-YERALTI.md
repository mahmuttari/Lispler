# Hayalet Avcıları: insan yapısı yeraltı yerleri (SRN1), ChatGPT istem paketi (YR01–YR11)

Kullanıcı (29 Aralık 2026): "Bazı bölümlere sarnıçlar eklenebilir. Mesela İstanbul'da sarnıç var. İşte veya böyle yeraltı şehirleri eklenebilir bazı bölümlere."
Oyun kodu `www/magara-yapi.js`. Üretim `araclar/codex_gorsel.py`, kesim `araclar/yeralti_kes.py`. Claude çizmez, yalnız keser.

### YR01: sarnıç zemini (opak)

Ekler: `www/gorsel/tema3-zemin.webp`.

```
A single SEAMLESS TILEABLE square texture for a children's ghost-hunting game, seen straight from above. FULLY OPAQUE, 1024x1024. It must repeat without visible seams on all four edges, even lighting, no vignette, no single eye-catching object.
Old Byzantine cistern floor: large worn flat pale stone and thin red-brick slabs in calm regular courses, slightly damp, cool sand-beige with faint teal tint, low contrast so that game characters stay readable.
Style: 2D cartoon game art, clean thick dark outlines, bright friendly colours, soft warm lighting, cosy and wondrous, not scary, for small children. No text, no characters, no watermark.
```

### YR02: sarnıç suyu (opak)

Ekler: `www/gorsel/tema1-su.webp`.

```
A single SEAMLESS TILEABLE square texture for a children's ghost-hunting game, seen straight from above. FULLY OPAQUE, 1024x1024. It must repeat without visible seams on all four edges, even lighting, no vignette, no single eye-catching object.
Calm shallow clear water surface: turquoise and teal, with a soft bright net of light caustics and gentle small ripples, medium-low contrast. Only water, no shore, no stones, no fish.
Style: 2D cartoon game art, clean thick dark outlines, bright friendly colours, soft warm lighting, cosy and wondrous, not scary, for small children. No text, no characters, no watermark.
```

### YR03: sarnıç duvar üstü (opak)

Ekler: `www/gorsel/mag-duvar-maden.webp`.

```
A single SEAMLESS TILEABLE square texture for a children's ghost-hunting game, seen straight from above. FULLY OPAQUE, 1024x1024. It must repeat without visible seams on all four edges, even lighting, no vignette, no single eye-catching object.
The solid mass of an old Roman brick building seen from above: flat rows of thin red-brown bricks with thick pale mortar, dark and calm, low contrast.
Style: 2D cartoon game art, clean thick dark outlines, bright friendly colours, soft warm lighting, cosy and wondrous, not scary, for small children. No text, no characters, no watermark.
```

### YR04: sarnıç duvar yüzü (opak)

Ekler: `www/gorsel/mag-duvar-maden.webp`.

```
A single game texture for a children's ghost-hunting game: the FRONT FACE of an underground wall, straight front elevation (no perspective), filling the entire 1536x1024 canvas edge to edge. FULLY OPAQUE. It must repeat seamlessly LEFT to RIGHT. Exactly 3 identical-width bays side by side.
Istanbul Byzantine cistern wall: each bay is a blind round arch of thin red bricks between two flat marble half-columns, with warm amber light glowing up from the floor inside the arch and a cool teal reflection of water at the bottom.
Top edge: a lighter stone ledge. Bottom edge: slightly darker, where the wall meets the floor.
Style: 2D cartoon game art, clean thick dark outlines, bright friendly colours, soft warm lighting, cosy and wondrous, not scary, for small children. No text, no characters, no watermark.
```

### YR05: sarnıç nesneleri (saydam)

Ekler: `www/gorsel/kule-taban.webp`, `www/gorsel/sandik-acik.webp`, `www/gorsel/mag-agiz-maden.webp`.

```
A sprite sheet of 6 separate game objects for a cute children's ghost-hunting game. FULLY TRANSPARENT background. Exactly 3 columns and 2 rows on a 1536x1024 canvas, one object centred in each 512x512 cell, at least 40 px of empty space around every object, objects never touch each other or the cell borders. No text. Every object is seen from slightly above and in front (3/4 view, same camera as the attached game objects); its bottom edge is the ground line.
Row 1:
 1 A tall slim MARBLE COLUMN with a square base and a leafy Corinthian capital, cut off flat at the top (it holds up a vault we do not see), warm light from below.
 2 A tall MARBLE COLUMN whose shaft is carved all over with teardrop / peacock-eye shapes, shiny with a few water drops, same height as column 1.
 3 A MARBLE COLUMN standing on a big carved stone block that shows a friendly sleepy UPSIDE-DOWN face with curly snake hair (a calm ancient statue head, cute, not scary), same height as column 1.
Row 2:
 4 ENTRANCE of an underground cistern on the street: a small stone and brick kiosk with a dark arched doorway facing the viewer, stone steps going down inside, soft turquoise glow from below, a small cute ghost wisp peeking out.
 5 TREASURE: a pile of gold coins and a few turquoise gems spilling out of a small bronze bowl.
 6 A low brass floor LANTERN with coloured mosaic glass, glowing warm amber.
Style: 2D cartoon game art, clean thick dark outlines, bright friendly colours, soft warm lighting, cosy and wondrous, not scary, for small children. No text, no characters, no watermark.
```

### YR06: sarnıç efektleri (saydam)

Ekler: `www/gorsel/sandik-acik.webp`.

```
A sprite sheet of 6 separate game objects for a cute children's ghost-hunting game. FULLY TRANSPARENT background. Exactly 3 columns and 2 rows on a 1536x1024 canvas, one object centred in each 512x512 cell, at least 40 px of empty space around every object, objects never touch each other or the cell borders. No text. Every object is seen from slightly above and in front (3/4 view, same camera as the attached game objects); its bottom edge is the ground line.
Row 1:
 1 One flat WATER RIPPLE RING seen in 3/4 view: two thin concentric pale-cyan ellipses, empty inside.
 2 A tiny WATER DROP SPLASH: a small crown of cyan droplets.
 3 A round old stone WELL HOLE flush in the floor, seen in 3/4 view, dark inside with a soft purple magical glow and small mist (ghosts come out of it, cute not scary).
Row 2:
 4 A soft vertical SHAFT OF LIGHT falling from above, pale gold, wide at the bottom, semi-transparent, fading at its edges, no hard outline.
 5 A cute chubby orange-and-white CARP seen exactly FROM ABOVE, head pointing UP, tail curved to the LEFT.
 6 The SAME carp, same size and colours, seen exactly FROM ABOVE, head pointing UP, tail curved to the RIGHT.
Style: 2D cartoon game art, clean thick dark outlines, bright friendly colours, soft warm lighting, cosy and wondrous, not scary, for small children. No text, no characters, no watermark.
```

### YR07: yeraltı şehri zemini (opak)

Ekler: `www/gorsel/tema3-zemin.webp`.

```
A single SEAMLESS TILEABLE square texture for a children's ghost-hunting game, seen straight from above. FULLY OPAQUE, 1024x1024. It must repeat without visible seams on all four edges, even lighting, no vignette, no single eye-catching object.
Floor hand-carved into soft volcanic tuff: warm cream, honey and pale pink stone with soft chisel marks and a little dust, low contrast so that game characters stay readable.
Style: 2D cartoon game art, clean thick dark outlines, bright friendly colours, soft warm lighting, cosy and wondrous, not scary, for small children. No text, no characters, no watermark.
```

### YR08: yeraltı şehri duvar üstü (opak)

Ekler: `www/gorsel/mag-duvar-maden.webp`.

```
A single SEAMLESS TILEABLE square texture for a children's ghost-hunting game, seen straight from above. FULLY OPAQUE, 1024x1024. It must repeat without visible seams on all four edges, even lighting, no vignette, no single eye-catching object.
Solid soft volcanic tuff rock seen from above: warm brown and ochre layered stone with gentle rounded chisel strokes, dark and calm, low contrast.
Style: 2D cartoon game art, clean thick dark outlines, bright friendly colours, soft warm lighting, cosy and wondrous, not scary, for small children. No text, no characters, no watermark.
```

### YR09: yeraltı şehri duvar yüzü (opak)

Ekler: `www/gorsel/mag-duvar-maden.webp`.

```
A single game texture for a children's ghost-hunting game: the FRONT FACE of an underground wall, straight front elevation (no perspective), filling the entire 1536x1024 canvas edge to edge. FULLY OPAQUE. It must repeat seamlessly LEFT to RIGHT. Exactly 3 identical-width bays side by side.
Cappadocia underground city wall carved out of cream-coloured tuff rock, with chisel marks: each bay has a small rounded storage niche holding a clay pot, and a tiny oil-lamp hollow with a warm glow next to it.
Top edge: a lighter stone ledge. Bottom edge: slightly darker, where the wall meets the floor.
Style: 2D cartoon game art, clean thick dark outlines, bright friendly colours, soft warm lighting, cosy and wondrous, not scary, for small children. No text, no characters, no watermark.
```

### YR10: yeraltı şehri nesneleri (saydam)

Ekler: `www/gorsel/kule-taban.webp`, `www/gorsel/sandik-acik.webp`, `www/gorsel/mag-agiz-maden.webp`.

```
A sprite sheet of 6 separate game objects for a cute children's ghost-hunting game. FULLY TRANSPARENT background. Exactly 3 columns and 2 rows on a 1536x1024 canvas, one object centred in each 512x512 cell, at least 40 px of empty space around every object, objects never touch each other or the cell borders. No text. Every object is seen from slightly above and in front (3/4 view, same camera as the attached game objects); its bottom edge is the ground line.
Row 1:
 1 ENTRANCE: a small Cappadocia FAIRY CHIMNEY (cone of cream tuff rock with a darker cap) with a dark arched doorway carved in it facing the viewer, a few steps going down, warm lamp glow inside, a small cute ghost wisp peeking out.
 2 A big round MILLSTONE DOOR: a thick stone disc with a small hole in the centre, standing upright on its edge in a short carved groove, facing the viewer.
 3 A square carved TUFF PILLAR left standing from the rock, cut off flat at the top, chisel marks, a tiny niche with a lamp.
Row 2:
 4 A cluster of three big CLAY STORAGE JARS half sunk into the floor.
 5 TREASURE: a pile of gold coins and a few orange gems spilling out of a tipped clay jar.
 6 A long low STONE DINING TABLE carved from the rock with two stone benches and clay bowls.
Style: 2D cartoon game art, clean thick dark outlines, bright friendly colours, soft warm lighting, cosy and wondrous, not scary, for small children. No text, no characters, no watermark.
```

### YR11: yeraltı şehri efektleri (saydam)

Ekler: `www/gorsel/sandik-acik.webp`.

```
A sprite sheet of 6 separate game objects for a cute children's ghost-hunting game. FULLY TRANSPARENT background. Exactly 3 columns and 2 rows on a 1536x1024 canvas, one object centred in each 512x512 cell, at least 40 px of empty space around every object, objects never touch each other or the cell borders. No text. Every object is seen from slightly above and in front (3/4 view, same camera as the attached game objects); its bottom edge is the ground line.
Row 1:
 1 A small clay OIL LAMP on a little stone stand, flame leaning slightly LEFT, warm glow kept close to the flame.
 2 The SAME oil lamp on the same stand, same size and position, flame taller and leaning slightly RIGHT.
 3 A round TUNNEL HOLE in the tuff floor, flush with the ground, seen in 3/4 view, dark inside with a soft purple magical glow and small mist (ghosts come out of it, cute not scary).
Row 2:
 4 A soft vertical SHAFT OF DAYLIGHT falling from a ventilation chimney above, pale warm white, wide at the bottom, semi-transparent, fading at its edges, no hard outline.
 5 A stack of full GRAIN SACKS and a wooden ladder leaning on them.
 6 A small cute sleeping WHITE PIGEON on a stone ledge.
Style: 2D cartoon game art, clean thick dark outlines, bright friendly colours, soft warm lighting, cosy and wondrous, not scary, for small children. No text, no characters, no watermark.
```

### YR12: yeraltı şehri değirmen taşı kapı, tek başına (saydam)

Ekler: `www/gorsel/kule-taban.webp`, `www/gorsel/mag-agiz-maden.webp`.

```
A single game object for a cute children's ghost-hunting game: one big round MILLSTONE DOOR disc, alone, on a FULLY TRANSPARENT background, centred on a 1024x1024 canvas with 60 px of empty space around it. Seen exactly from the front as a PERFECT CIRCLE (it will be rotated by the game while it rolls, so nothing except the round disc may be drawn: no stand, no groove, no ground, no side view, no drop shadow). Cream coloured tuff stone, a small round hole in the exact centre, chiselled radial marks and a few chips spaced unevenly so that the rolling can be seen, even lighting from all sides.
Style: 2D cartoon game art, clean thick dark outline, bright friendly colours, for small children. No text, no characters, no watermark.
```
