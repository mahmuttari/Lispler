# Hayalet Avcıları: kostüm 2-3 için Meshy model paftaları (22 kostüm)

Kullanıcı 4 Aralık 2026'da kostüm yöntemini seçti: **"C"** (her kostüm ayrı Meshy modeli). Meshy'nin çok görüşlü girdisi
için her kostümün ön, yan, arka ve 3/4 görünüşlü paftası gerekir; kostüm 1'inkiler `gorsel/hamblender/MS01-MS12.png`.
Bu paftalar oyuna girmez.

Ekler: 1) kostümün onaylı tasarımı `kostum-ref/<kod>-<n>.png` (D01-D06 paftalarının ilgili hücresi, olduğu gibi kesildi;
kostüm 1'in `hamblender/ref-<kod>.png`'si ile aynı biçim), 2) aynı karakterin kostüm 1 model paftası (yüz, beden,
oran, poz ve yerleşim aynı kalsın diye).

Üretim (çalışma klasörü `hayalet-avcilari/`):
`CODEX_ISTEM=hammeshy/KOSTUM-ISTEM.md CODEX_CIKIS=gorsel/hammeshy/pafta python3 araclar/codex_gorsel.py kinkin-2 kinkin-3 …`
Çıktı: `gorsel/hammeshy/pafta/<kod>-<n>.png`. Yerel Claude bunları `meshy_girdi.py` mantığıyla dört görünüşe böler ve
Meshy'de üretir (MESHY-PENCERE-SIRA.md ayarları).

### kinkin-2

Ekler: `gorsel/hammeshy/kostum-ref/kinkin-2.png`, `gorsel/hamblender/MS01.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Kinkin" in the costume "Pink Prince": golden-blond spiky hair, a small golden crown, a magenta-pink prince uniform jacket with gold buttons, gold trim and epaulettes, brown belt with a gold buckle, magenta-pink trousers, dark brown boots with gold cuffs (he is still a boy). Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (boy), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### kinkin-3

Ekler: `gorsel/hammeshy/kostum-ref/kinkin-3.png`, `gorsel/hamblender/MS01.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Kinkin" in the costume "Golden Legend": cream platinum-blond spiky hair, a shiny gold armour-style jacket with a V-shaped chest piece and rounded shoulder pads, gold belt, olive-gold trousers, shiny golden boots with knee guards. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (boy), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### veryi-2

Ekler: `gorsel/hammeshy/kostum-ref/veryi-2.png`, `gorsel/hamblender/MS02.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Veryi" in the costume "Soldier": black hair, a green camouflage cap, green camouflage shirt with chest pockets and rolled-up sleeves, brown belt with pouches, green camouflage cargo trousers, dark brown boots. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (boy), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### veryi-3

Ekler: `gorsel/hammeshy/kostum-ref/veryi-3.png`, `gorsel/hamblender/MS02.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Veryi" in the costume "Bronze Champion": golden-blond hair, a bronze-brown jacket with gold trim and rounded bronze shoulder pads, a round gold medal on a red ribbon, brown belt, green trousers, bronze boots. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (boy), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### kornet-2

Ekler: `gorsel/hammeshy/kostum-ref/kornet-2.png`, `gorsel/hamblender/MS03.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Kornet" in the costume "Candy": the same fluffy cloud-like body made of round puffy lobes but MINT GREEN, the same white skull-mask face with stitched smile, purple arms, purple legs and purple boots. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (male creature), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### kornet-3

Ekler: `gorsel/hammeshy/kostum-ref/kornet-3.png`, `gorsel/hamblender/MS03.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Kornet" in the costume "Galaxy Wizard": a sky-blue fluffy body made of round puffy lobes with small purple stars, a tall purple wizard hat with a gold star, a purple cape with gold trim and a gold star clasp, the same white skull-mask face with stitched smile, purple arms, legs and boots. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (male creature), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### mark-2

Ekler: `gorsel/hammeshy/kostum-ref/mark-2.png`, `gorsel/hamblender/MS04.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Marli" in the costume "Blue": long dark (almost black) hair, a blue shirt with rolled sleeves, brown belt, dark grey trousers, a brown backpack with a rolled bedroll on her back, brown boots. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (girl), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### mark-3

Ekler: `gorsel/hammeshy/kostum-ref/mark-3.png`, `gorsel/hamblender/MS04.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Marli" in the costume "Golden Adventurer": long auburn red-brown hair, a golden-yellow shirt, brown belt, dark grey trousers, a brown backpack with a rolled bedroll on her back, brown boots. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (girl), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### kent-2

Ekler: `gorsel/hammeshy/kostum-ref/kent-2.png`, `gorsel/hamblender/MS05.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Kenit" in the costume "Crimson": a dark red hooded cloak that covers the whole body with a jagged pointed hem, the face hidden in shadow inside the hood with two glowing red eyes, black belt, dark trousers and dark boots under the cloak. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (boy), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### kent-3

Ekler: `gorsel/hammeshy/kostum-ref/kent-3.png`, `gorsel/hamblender/MS05.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Kenit" in the costume "Ghost Lord": a dark purple hooded cloak with silver trim and a purple gem clasp on the chest, jagged pointed hem, the face hidden in shadow inside the hood with two glowing red eyes, dark trousers and dark boots under the cloak. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (boy), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### ponko-2

Ekler: `gorsel/hammeshy/kostum-ref/ponko-2.png`, `gorsel/hamblender/MS06.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Ponko" in the costume "Orange": a brown wide-brim cowboy hat with a band, short brown hair under the hat, an orange shirt, brown belt with a gold buckle and an empty holster, dark trousers, brown boots. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (boy), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### ponko-3

Ekler: `gorsel/hammeshy/kostum-ref/ponko-3.png`, `gorsel/hamblender/MS06.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Ponko" in the costume "Golden Hat": a shiny golden wide-brim cowboy hat, short brown hair under the hat, a yellow shirt, brown belt with a gold buckle and an empty holster, dark trousers, brown boots. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (boy), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### gul-2

Ekler: `gorsel/hammeshy/kostum-ref/gul-2.png`, `gorsel/hamblender/MS07.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Gullu" in the costume "Purple": a golden square box crown, brown bob hair with straight bangs (shoulder length), a purple tunic with a gold belt, dark magenta trousers, brown boots. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (girl), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### gul-3

Ekler: `gorsel/hammeshy/kostum-ref/gul-3.png`, `gorsel/hamblender/MS07.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Gullu" in the costume "Queen": a golden square box crown, golden-blonde bob hair with straight bangs (shoulder length), a light pink tunic with gold trim, a pink cape, magenta trousers, brown boots. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (girl), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### rani-2

Ekler: `gorsel/hammeshy/kostum-ref/rani-2.png`, `gorsel/hamblender/MS08.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Rani" in the costume "Lemon": black hair in two round side buns, a lime-green jacket, brown belt, teal trousers, white sneakers. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (girl), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### rani-3

Ekler: `gorsel/hammeshy/kostum-ref/rani-3.png`, `gorsel/hamblender/MS08.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Rani" in the costume "Sparkle": purple hair in two round side buns, a yellow jacket, brown belt, teal trousers, yellow sneakers. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (girl), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### beti-2

Ekler: `gorsel/hammeshy/kostum-ref/beti-2.png`, `gorsel/hamblender/MS09.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Beri" in the costume "Chocolate": long wavy brown hair, an orange-and-white striped beret with a small swirl lollipop pin, a brown sweater with small white hearts, purple trousers, purple sneakers. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (girl), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### beti-3

Ekler: `gorsel/hammeshy/kostum-ref/beti-3.png`, `gorsel/hamblender/MS09.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Beri" in the costume "Rainbow Lollipop": long wavy brown hair, a pink-and-white striped beret with a small rainbow pin, a cyan sweater with small white hearts, purple trousers, purple sneakers. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (girl), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### fanatik-2

Ekler: `gorsel/hammeshy/kostum-ref/fanatik-2.png`, `gorsel/hamblender/MS10.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Fanatik" in the costume "Red Gi": spiky black hair, a red headband with flowing tails, a red karate gi top, black belt, white karate trousers, black and white shoes. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (boy), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### fanatik-3

Ekler: `gorsel/hammeshy/kostum-ref/fanatik-3.png`, `gorsel/hamblender/MS10.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Fanatik" in the costume "Dragon Master": spiky golden-blond hair, a red headband with flowing tails, a navy-blue karate gi top, black belt, white karate trousers, black and white shoes. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (boy), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### silsen-2

Ekler: `gorsel/hammeshy/kostum-ref/silsen-2.png`, `gorsel/hamblender/MS11.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Silsen" in the costume "Tulip": long straight black hair with bangs, a red knee-length dress with a small white flower on the chest, brown belt, dark tights, brown boots. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (girl), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### sercin-2

Ekler: `gorsel/hammeshy/kostum-ref/sercin-2.png`, `gorsel/hamblender/MS12.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved design of the game hero "Sercin" in the costume "Winged Cat": long brown hair with orange cat ears on top of the head, NO beak mask, an orange knee-length dress with a small white flower on the chest, brown belt, small white feathered wings on her back, brown boots. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (girl), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the whole costume, i.e. every outfit piece, hair colour and style, headwear and accessories, colours and materials. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### silsen-3

Ekler: `gorsel/hammeshy/pafta/silsen-2.png`, `gorsel/hamblender/MS11.png`

Kostüm "✨ Altın Lale" (oyunda body #fbbf24, hair #4a2511). Tasarım kesiti yok (D01-D06'da hücresi yoktu); ek 1 kostüm 2'nin
(Lale) model paftası, kesimi oradan alınır, renk altına çevrilir.

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved model sheet of the game hero "Silsen" in the costume "Tulip". Make the premium golden version of it, the costume "Golden Tulip": the same knee-length dress cut, but in shiny warm gold (#fbbf24) with a slightly deeper gold trim, a small white-and-gold flower on the chest, a golden-brown belt with a gold buckle, dark tights, brown boots with small gold cuffs; long straight hair with bangs in dark chestnut brown (#4a2511) instead of black. Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (girl), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the cut and every piece of the outfit, the hairstyle and the accessories, but recolour the outfit as described. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### sercin-3

Ekler: `gorsel/hammeshy/pafta/sercin-2.png`, `gorsel/hamblender/MS12.png`

Kostüm "✨ Altın Kanat" (oyunda body #fbbf24, hair #7c2d12, kulak ve kanat var). Tasarım kesiti yok; ek 1 kostüm 2'nin
(Kanatlı Kedi) model paftası, kesimi oradan alınır, renk altına çevrilir.

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler. Attached image 1 is the approved model sheet of the game hero "Sercin" in the costume "Winged Cat". Make the premium golden version of it, the costume "Golden Wing": the same knee-length dress cut, but in shiny warm gold (#fbbf24) with a slightly deeper gold trim, a small white flower on the chest, brown belt with a gold buckle, small feathered wings on her back in gold and cream, cat ears on top of the head in gold with soft pink inner ears, NO beak mask, brown boots with gold cuffs; long hair in deep auburn red-brown (#7c2d12). Attached image 2 is the approved model sheet of the SAME character in the default costume. Keep from image 2: exactly the same face, body shape, proportions (head about 30% of body height), height, gender (girl), A-pose, four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the cut and every piece of the outfit, the hairstyle and the accessories, but recolour the outfit as described. Do NOT keep any piece of the default costume that image 1 does not show. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, whole figure visible with head, headwear and feet inside the image.

POSE: neutral relaxed A-pose for rigging: standing straight, legs slightly apart, arms held away from the body at about 35 degrees, elbows slightly bent, hands open, relaxed and EMPTY (the weapon in image 1 is NOT part of the costume: NO weapon, nothing held), looking straight ahead with a friendly confident smile. Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```
