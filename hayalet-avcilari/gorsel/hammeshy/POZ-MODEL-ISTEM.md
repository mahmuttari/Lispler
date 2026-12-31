# Hayalet Avcıları: Güllu'nun yay tutan pozlu kart modeli için Meshy paftaları (POZ1)

Kullanıcı 10 Aralık 2026: "ok tutuş biçimini ChatGPT'ye yaptır sonra onu Meshy ile 3D'ye çevirt"; seçim "Kart için pozlu
Güllü" (yalnız Karakterler kartında görünür, oyun aynı kalır; üç kostüm için üç model). Paftalar oyuna girmez.

Üretim (çalışma klasörü `hayalet-avcilari/`), önce `gul-poz`, sonra onu poz örneği alan `gul-2-poz` ve `gul-3-poz`:
`CODEX_HOME=~/.codex-chatgpt CODEX_ISTEM=hammeshy/POZ-MODEL-ISTEM.md CODEX_CIKIS=gorsel/hammeshy/pafta python -I araclar/codex_gorsel.py gul-poz`
Çıktı: `gorsel/hammeshy/pafta/<kod>.png` → `meshy_girdi.py` mantığıyla dört görünüş → Meshy (MESHY-PENCERE-SIRA.md ayarları).

### gul-poz

Ekler: `gorsel/hamblender/ref-gul.png`, `gorsel/hamblender/MS07.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved design of the game hero "Gullu" holding her bow. Attached image 2 is the approved model sheet of the SAME character standing empty-handed in an A-pose. Keep from image 2: exactly the same face, brown bob hair with straight bangs, golden square box crown, pink tunic with gold collar and gold cuffs, brown belt with gold buckle, dark magenta trousers, brown boots, body shape, proportions (head about 30% of body height), height, gender (girl), four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the bow and the natural way the fist grips it. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the crown, both bow tips and the feet inside the image.

POSE (calm, confident archer at rest, natural and NOT exaggerated): standing upright, feet a little apart, weight slightly on her left leg. Her RIGHT arm (on the viewer's LEFT in the front view) is bent about 90 degrees at the elbow, the forearm pointing forward and a little outward at waist height, and her RIGHT fist grips the bow exactly at the middle of the bow (the grip), thumb on top. The bow stands VERTICAL beside her right hip, slightly in front of the body: the upper limb rises to about her eye level, the lower limb reaches down to about her knee. The bowstring is on the side facing her body, the curved wooden limbs on the outer side. Keep a clear empty gap of at least a hand's width between the bow or bowstring and her body and legs in every view, so the bow never touches or overlaps the body. Her LEFT hand rests on her left hip with the elbow out. Chin slightly raised, friendly confident smile, looking straight ahead. No arrow, no quiver, nothing else held.

BOW: the same chunky toy-like wooden recurve bow as in image 1: warm brown wood, two gold bands around the grip, small gold caps on both limb tips, and a thick, clearly visible cream-white bowstring (thicker than a real one, so it survives 3D reconstruction). The bow is about as tall as the distance from her knee to her eyes.

Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### gul-2-poz

Ekler: `gorsel/hammeshy/pafta/gul-poz.png`, `gorsel/hammeshy/pafta/gul-2.png`, `gorsel/hammeshy/kostum-ref/gul-2.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Gullu" holding her bow in the default pink costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Purple" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (right fist gripping the vertical bow at its middle beside the right hip, bowstring facing her body, left hand on the left hip, chin slightly raised), the same bow (chunky brown wooden recurve bow, two gold bands around the grip, small gold caps on both tips, thick cream-white bowstring), the same gap between bow and body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Purple": golden square box crown, brown bob hair with straight bangs (shoulder length), purple tunic with a gold belt, dark magenta trousers, brown boots, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the pink default costume. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: one single statue seen from four sides. Same height and scale in all four, feet on one common baseline, generous spacing, the whole figure, crown, both bow tips and feet inside the image. No arrow, no quiver. Only a faint soft contact shadow under each view.
```

### gul-3-poz

Ekler: `gorsel/hammeshy/pafta/gul-poz.png`, `gorsel/hammeshy/pafta/gul-3.png`, `gorsel/hammeshy/kostum-ref/gul-3.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Gullu" holding her bow in the default pink costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Queen" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (right fist gripping the vertical bow at its middle beside the right hip, bowstring facing her body, left hand on the left hip, chin slightly raised), the same bow (chunky brown wooden recurve bow, two gold bands around the grip, small gold caps on both tips, thick cream-white bowstring), the same gap between bow and body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Queen": golden square box crown, golden-blonde bob hair with straight bangs (shoulder length), light pink tunic with gold trim, a pink cape, magenta trousers, brown boots, and the same face and proportions (head about 30% of body height). The cape hangs behind her and must not cover the bow. Do NOT keep any piece of the pink default costume that the Queen design does not show. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: one single statue seen from four sides. Same height and scale in all four, feet on one common baseline, generous spacing, the whole figure, crown, both bow tips and feet inside the image. No arrow, no quiver. Only a faint soft contact shadow under each view.
```

## POZ3: seçilen 6 avcı × 3 kostüm (10 Aralık 2026)
Kullanıcı seçim sayfasında seçti: Veryi, Marli, Kenit, Rani, Silsen, Serçin (her birinin 3 kostümü, 18 model). Önce `<kod>-poz`, sonra onu poz örneği alan `<kod>-2-poz` ve `<kod>-3-poz`. Pozlar POZ1 kart pozlarıyla aynı; silah tutuşu tasarım görselindeki gibi.

### veryi-poz

Ekler: `gorsel/hamblender/ref-veryi.png`, `gorsel/hamblender/MS02.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved design of the game hero "Veryi" holding his sledgehammer. Attached image 2 is the approved model sheet of the SAME character standing empty-handed in an A-pose. Keep from image 2: exactly the same face, brown hair, brown leather work shirt with chest pockets and rolled-up sleeves, brown belt with pouches and a silver buckle, olive-green cargo trousers, brown laced boots, body shape, proportions (head about 30% of body height), height, gender (boy), four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the sledgehammer and the natural way the hand grips it. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the hammer head and the feet inside the image.

POSE (sturdy, cheerful strongman at rest, natural and NOT exaggerated): standing upright, feet shoulder-width apart, weight even. His RIGHT hand (on the viewer's LEFT in the front view) grips the hammer handle near its lower end in front of his right chest, elbow bent and pointing down, and the hammer RESTS ON HIS RIGHT SHOULDER: the handle runs up diagonally over his right shoulder and the steel head sits just behind and above that shoulder. Keep a clear gap of at least a hand's width between the hammer head and his head and ear in every view. His LEFT hand rests on his left hip with the elbow out. Chin slightly raised, confident friendly grin, looking straight ahead. Nothing else held.

HAMMER: a chunky toy-like sledgehammer: a big grey steel block head with darker steel bands at both ends, a thick brown wooden handle (thicker than a real one, so it survives 3D reconstruction) with a dark leather wrap at the lower end. The handle is about as long as his arm.

Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### veryi-2-poz

Ekler: `gorsel/hammeshy/pafta/veryi-poz.png`, `gorsel/hammeshy/pafta/veryi-2.png`, `gorsel/hammeshy/kostum-ref/veryi-2.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Veryi" holding his big cartoon toy mallet (a harmless rounded workshop-tool prop) in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Camo Scout" (a friendly outdoor nature-scout outfit for a kids game, not military) (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (right fist gripping the handle low in front of his right chest, the hammer resting on his right shoulder with the steel head just behind and above the shoulder and clear of his head, left hand on the left hip, chin slightly raised), the same sledgehammer (chunky grey steel block head with darker bands, thick brown wooden handle with a dark leather wrap), the same gaps between the sledgehammer and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Camo Scout" (a friendly outdoor nature-scout outfit for a kids game, not military): black hair, a green camouflage cap, green camouflage shirt with chest pockets and rolled-up sleeves, brown belt with pouches, green camouflage cargo trousers, dark brown boots, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Camo Scout" (a friendly outdoor nature-scout outfit for a kids game, not military) design does not show. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the hammer head and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### veryi-3-poz

Ekler: `gorsel/hammeshy/pafta/veryi-poz.png`, `gorsel/hammeshy/pafta/veryi-3.png`, `gorsel/hammeshy/kostum-ref/veryi-3.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Veryi" holding his sledgehammer in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Bronze Champion" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (right fist gripping the handle low in front of his right chest, the hammer resting on his right shoulder with the steel head just behind and above the shoulder and clear of his head, left hand on the left hip, chin slightly raised), the same sledgehammer (chunky grey steel block head with darker bands, thick brown wooden handle with a dark leather wrap), the same gaps between the sledgehammer and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Bronze Champion": golden-blond hair, a bronze-brown jacket with gold trim and rounded bronze shoulder pads, a round gold medal on a red ribbon, brown belt, green trousers, bronze boots, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Bronze Champion" design does not show. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the hammer head and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### mark-poz

Ekler: `gorsel/hamblender/ref-mark.png`, `gorsel/hamblender/MS04.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved design of the game hero "Marli" holding her toy crossbow. Attached image 2 is the approved model sheet of the SAME character standing empty-handed in an A-pose. Keep from image 2: exactly the same face, wavy shoulder-length brown hair, green shirt with chest pockets and rolled-up sleeves, brown belt with a silver buckle, grey cargo trousers, small brown backpack, brown laced boots, body shape, proportions (head about 30% of body height), height, gender (girl), four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the toy crossbow and the natural way the hand grips it. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the whole toy crossbow and the feet inside the image.

POSE (alert, calm adventurer at rest, natural and NOT exaggerated): standing upright, feet a little apart, her left foot half a step forward. She holds the toy crossbow LEVEL at chest height with BOTH hands, pointing STRAIGHT FORWARD (straight toward the viewer in the front view, to the left in the left-side profile): her RIGHT hand holds the grip at the back end in front of her chest, her LEFT hand supports the stock further forward, both elbows bent and relaxed close to her sides. The bow arm is horizontal at the front end, so in the front view it reads as a wide horizontal bar in front of her chest and in the side view the whole length of the toy is visible. The crossbow points the same way (straight forward) in every view. Friendly alert smile, looking straight ahead. Nothing else held. The backpack stays on her back and must not cover the crossbow.

TOY CROSSBOW: a chunky cartoon TOY crossbow prop for a kids video game (painted wood and plastic, rounded edges, nonfunctional, like a toy from a toy shop): a thick brown wooden stock, a short THICK dark-grey bow arm across the front end, a thick cream-white cord (thicker than a real one, so it survives 3D reconstruction), and a soft red foam dart with a big rounded tip resting on top. The toy is about as long as her forearm plus hand.

Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### mark-2-poz

Ekler: `gorsel/hammeshy/pafta/mark-poz.png`, `gorsel/hammeshy/pafta/mark-2.png`, `gorsel/hammeshy/kostum-ref/mark-2.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Marli" holding her toy crossbow in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Blue" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (toy crossbow held level at chest height with both hands, pointing straight forward (toward the viewer in the front view, to the left in the side profile), bow arm horizontal at the front end, left foot half a step forward), the same toy crossbow (harmless cartoon toy: thick brown wooden stock, short thick dark-grey bow arm, thick cream-white cord, soft red foam dart with a big rounded tip), the same gaps between the toy crossbow and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Blue": long dark (almost black) hair, a blue shirt with rolled sleeves, brown belt, dark grey trousers, a brown backpack with a rolled bedroll on her back, brown boots, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Blue" design does not show. The backpack stays on her back and must not cover the crossbow. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the whole toy crossbow and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### mark-3-poz

Ekler: `gorsel/hammeshy/pafta/mark-poz.png`, `gorsel/hammeshy/pafta/mark-3.png`, `gorsel/hammeshy/kostum-ref/mark-3.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Marli" holding her toy crossbow in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Golden Adventurer" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (toy crossbow held level at chest height with both hands, pointing straight forward (toward the viewer in the front view, to the left in the side profile), bow arm horizontal at the front end, left foot half a step forward), the same toy crossbow (harmless cartoon toy: thick brown wooden stock, short thick dark-grey bow arm, thick cream-white cord, soft red foam dart with a big rounded tip), the same gaps between the toy crossbow and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Golden Adventurer": long auburn red-brown hair, a golden-yellow shirt, brown belt, dark grey trousers, a brown backpack with a rolled bedroll on her back, brown boots, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Golden Adventurer" design does not show. The backpack stays on her back and must not cover the crossbow. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the whole toy crossbow and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### kent-poz

Ekler: `gorsel/hamblender/ref-kent.png`, `gorsel/hamblender/MS05.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved design of the game hero "Kenit" holding his dagger. Attached image 2 is the approved model sheet of the SAME character standing empty-handed in an A-pose. Keep from image 2: exactly the same hooded head with the face hidden in deep shadow and two glowing red eyes, dark black-purple hooded cloak with a jagged pointed hem, black belt with a silver buckle, black gloves, dark trousers and black boots, body shape, proportions (head about 30% of body height), height, gender (boy), four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the dagger and the natural way the hand grips it. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the hood tip, the dagger and the feet inside the image.

POSE (quiet, sneaky shadow at rest, natural and NOT exaggerated): standing upright with a very slight forward lean, feet a little apart, knees softly bent. His RIGHT arm (on the viewer's LEFT in the front view) hangs relaxed slightly away from the body and his RIGHT gloved fist holds the dagger beside his right hip, the blade pointing DOWN and a little forward. Keep a clear gap of at least a hand's width between the dagger and the cloak and legs in every view. His LEFT hand is raised to the middle of his chest, gloved fingers resting on the cloak. Head tilted very slightly down, the two red eyes glowing from the shadow of the hood. Nothing else held. The cloak must not cover or touch the dagger.

DAGGER: a chunky toy-like dagger: a short, WIDE silver blade with a thick spine, a gold crossguard, a brown wrapped handle and a small gold pommel (everything thicker than a real dagger, so it survives 3D reconstruction). The dagger is about as long as his forearm.

Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### kent-2-poz

Ekler: `gorsel/hammeshy/pafta/kent-poz.png`, `gorsel/hammeshy/pafta/kent-2.png`, `gorsel/hammeshy/kostum-ref/kent-2.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Kenit" holding his dagger in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Crimson" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (right fist holding the dagger beside the right hip with the blade pointing down and clear of the cloak, left gloved hand resting on the middle of the chest, very slight forward lean), the same dagger (short wide silver blade, gold crossguard, brown wrapped handle, small gold pommel), the same gaps between the dagger and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Crimson": a dark red hooded cloak that covers the whole body with a jagged pointed hem, the face hidden in shadow inside the hood with two glowing red eyes, black belt, dark trousers and dark boots under the cloak, and the same proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Crimson" design does not show. The cloak must not cover or touch the dagger. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the hood tip, the dagger and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### kent-3-poz

Ekler: `gorsel/hammeshy/pafta/kent-poz.png`, `gorsel/hammeshy/pafta/kent-3.png`, `gorsel/hammeshy/kostum-ref/kent-3.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Kenit" holding his dagger in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Ghost Lord" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (right fist holding the dagger beside the right hip with the blade pointing down and clear of the cloak, left gloved hand resting on the middle of the chest, very slight forward lean), the same dagger (short wide silver blade, gold crossguard, brown wrapped handle, small gold pommel), the same gaps between the dagger and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Ghost Lord": a dark purple hooded cloak with silver trim and a purple gem clasp on the chest, jagged pointed hem, the face hidden in shadow inside the hood with two glowing red eyes, dark trousers and dark boots under the cloak, and the same proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Ghost Lord" design does not show. The cloak must not cover or touch the dagger. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the hood tip, the dagger and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### rani-poz

Ekler: `gorsel/hamblender/ref-rani.png`, `gorsel/hamblender/MS08.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved design of the game hero "Rani" holding her toy slingshot. Attached image 2 is the approved model sheet of the SAME character standing empty-handed in an A-pose. Keep from image 2: exactly the same face, black hair in two round side buns with straight bangs, turquoise jacket with lighter turquoise stripes and cuffs, brown belt with a gold buckle, teal cargo trousers, teal-and-white sneakers, body shape, proportions (head about 30% of body height), height, gender (girl), four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the toy slingshot and the natural way the hand grips it. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the buns, the slingshot, the waving hand and the feet inside the image.

POSE (cheerful, playful girl saying hello, natural and NOT exaggerated): standing upright, feet a little apart, weight slightly on her left leg. Her RIGHT arm (on the viewer's LEFT in the front view) is bent and raised: her RIGHT fist holds the slingshot handle at about chin height, beside and a little in front of her right shoulder, the forks pointing straight up, the slingshot clear of her head and buns. Her LEFT arm is raised out to the side with the elbow bent, the open palm facing forward at shoulder height, waving hello. Big happy smile, looking straight ahead. Nothing else held.

TOY SLINGSHOT: a chunky cartoon TOY slingshot prop for a kids video game (painted wood, rounded edges, nonfunctional, like a toy from a toy shop): a thick Y-shaped warm-brown handle with rounded fork tips and a thick soft brown band between the tips, nothing loaded (everything thicker than a real one, so it survives 3D reconstruction). The toy is about as tall as her hand and forearm.

Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### rani-2-poz

Ekler: `gorsel/hammeshy/pafta/rani-poz.png`, `gorsel/hammeshy/pafta/rani-2.png`, `gorsel/hammeshy/kostum-ref/rani-2.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Rani" holding her toy slingshot in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Lemon" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (right fist holding the slingshot up at chin height beside the right shoulder with the forks pointing up, left arm raised to the side with the open palm waving hello at shoulder height), the same toy slingshot (harmless cartoon toy: thick Y-shaped warm-brown handle with rounded fork tips and a thick soft brown band, nothing loaded), the same gaps between the toy slingshot and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Lemon": black hair in two round side buns, a lime-green jacket, brown belt, teal trousers, white sneakers, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Lemon" design does not show. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the buns, the slingshot, the waving hand and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### rani-3-poz

Ekler: `gorsel/hammeshy/pafta/rani-poz.png`, `gorsel/hammeshy/pafta/rani-3.png`, `gorsel/hammeshy/kostum-ref/rani-3.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Rani" holding her toy slingshot in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Sparkle" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (right fist holding the slingshot up at chin height beside the right shoulder with the forks pointing up, left arm raised to the side with the open palm waving hello at shoulder height), the same toy slingshot (harmless cartoon toy: thick Y-shaped warm-brown handle with rounded fork tips and a thick soft brown band, nothing loaded), the same gaps between the toy slingshot and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Sparkle": purple hair in two round side buns, a yellow jacket, brown belt, teal trousers, yellow sneakers, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Sparkle" design does not show. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the buns, the slingshot, the waving hand and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### silsen-poz

Ekler: `gorsel/hamblender/ref-silsen.png`, `gorsel/hamblender/MS11.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved design of the game hero "Silsen" holding her flag staff. Attached image 2 is the approved model sheet of the SAME character standing empty-handed in an A-pose. Keep from image 2: exactly the same face, long straight brown hair with bangs, green knee-length dress with a small white flower on the chest, brown belt with a gold buckle, dark brown tights, brown boots, body shape, proportions (head about 30% of body height), height, gender (girl), four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the flag staff and the natural way the hand grips it. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the flower on top of the pole and the feet inside the image.

POSE (proud, gentle girl at rest, natural and NOT exaggerated): standing upright, feet a little apart, weight slightly on her right leg. Her RIGHT hand (on the viewer's LEFT in the front view) grips the pole at chest height, elbow bent, and the pole LEANS OUTWARD away from her body by about 15 degrees: its lower end rests on the ground a little outside her right foot and its top with the flower and the checkered flag is above and outside her right shoulder, so the pole never touches her head, hair or body. Her LEFT hand rests flat on the middle of her chest. Head tilted slightly, soft happy smile, looking straight ahead. Nothing else held.

FLAG STAFF: a flag staff: a THICK warm-brown wooden pole (thicker than a real one, about as thick as her wrist, so it survives 3D reconstruction) about as tall as she is, a pink flower ornament with five round petals on its top, and a small stiff black-and-white checkered flag fixed to the pole just under the flower.

Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### silsen-2-poz

Ekler: `gorsel/hammeshy/pafta/silsen-poz.png`, `gorsel/hammeshy/pafta/silsen-2.png`, `gorsel/hammeshy/kostum-ref/silsen-2.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Silsen" holding her flag staff in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Tulip" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (right fist gripping the thick pole at chest height, the pole leaning outward about 15 degrees with its lower end on the ground outside the right foot and the flower and checkered flag above and outside the right shoulder, left hand resting on the chest), the same flag staff (thick warm-brown wooden pole as tall as her, pink flower on top, small stiff black-and-white checkered flag under the flower), the same gaps between the flag staff and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Tulip": long straight black hair with bangs, a red knee-length dress with a small white flower on the chest, brown belt, dark tights, brown boots, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Tulip" design does not show. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the flower on top of the pole and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### silsen-3-poz

Ekler: `gorsel/hammeshy/pafta/silsen-poz.png`, `gorsel/hammeshy/pafta/silsen-3.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Silsen" holding her flag staff in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Golden Tulip" (A-pose, empty hands). Keep from image 1: exactly the same pose in every view (right fist gripping the thick pole at chest height, the pole leaning outward about 15 degrees with its lower end on the ground outside the right foot and the flower and checkered flag above and outside the right shoulder, left hand resting on the chest), the same flag staff (thick warm-brown wooden pole as tall as her, pink flower on top, small stiff black-and-white checkered flag under the flower), the same gaps between the flag staff and the body, the four-view layout, scale and baseline. Take from image 2: the whole costume and look of "Golden Tulip": the same knee-length dress cut, but in shiny warm gold (#fbbf24) with a slightly deeper gold trim, a small white-and-gold flower on the chest, a golden-brown belt with a gold buckle, dark tights, brown boots with small gold cuffs; long straight hair with bangs in dark chestnut brown (#4a2511) instead of black, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Golden Tulip" design does not show. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the flower on top of the pole and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### sercin-poz

Ekler: `gorsel/hamblender/ref-sercin.png`, `gorsel/hamblender/MS12.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved design of the game hero "Sercin" holding her feather wand. Attached image 2 is the approved model sheet of the SAME character standing empty-handed in an A-pose. Keep from image 2: exactly the same face, long straight black hair with bangs, a yellow beak mask over the nose, mustard-yellow tunic with a high collar, brown belt with a gold buckle, brown leggings, brown boots with lighter cuffs, body shape, proportions (head about 30% of body height), height, gender (girl), four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the feather wand and the natural way the hand grips it. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, both hands, the feather wand and the feet inside the image.

POSE (light, playful bird girl about to take off, natural and NOT exaggerated): standing upright, her left foot half a step back, weight on her right leg. BOTH arms are spread out to the sides like open wings, slightly lowered (about 30 degrees below horizontal), elbows almost straight, palms facing forward. Her RIGHT hand (on the viewer's LEFT in the front view) holds the feather wand by its quill, the feather pointing up and outward. The arms and the wand stay clear of the body and hair in every view. Happy bright smile, looking straight ahead. Nothing else held.

FEATHER WAND: a feather wand: one big stiff feather, brown with cream-white stripes, on a THICK white quill shaft (everything thicker than a real feather, so it survives 3D reconstruction). The feather is about as long as her forearm and hand.

Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### sercin-2-poz

Ekler: `gorsel/hammeshy/pafta/sercin-poz.png`, `gorsel/hammeshy/pafta/sercin-2.png`, `gorsel/hammeshy/kostum-ref/sercin-2.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Sercin" holding her feather wand in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Winged Cat" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (both arms spread out to the sides like open wings about 30 degrees below horizontal, the right hand holding the feather wand pointing up and outward, left foot half a step back), the same feather wand (one big stiff brown feather with cream-white stripes on a thick white quill shaft), the same gaps between the feather wand and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Winged Cat": long brown hair with orange cat ears on top of the head, NO beak mask, an orange knee-length dress with a small white flower on the chest, brown belt, small white feathered wings on her back, brown boots, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Winged Cat" design does not show. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, both hands, the feather wand and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### sercin-3-poz

Ekler: `gorsel/hammeshy/pafta/sercin-poz.png`, `gorsel/hammeshy/pafta/sercin-3.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Sercin" holding her feather wand in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Golden Wing" (A-pose, empty hands). Keep from image 1: exactly the same pose in every view (both arms spread out to the sides like open wings about 30 degrees below horizontal, the right hand holding the feather wand pointing up and outward, left foot half a step back), the same feather wand (one big stiff brown feather with cream-white stripes on a thick white quill shaft), the same gaps between the feather wand and the body, the four-view layout, scale and baseline. Take from image 2: the whole costume and look of "Golden Wing": the same knee-length dress cut, but in shiny warm gold (#fbbf24) with a slightly deeper gold trim, a small white flower on the chest, brown belt with a gold buckle, small feathered wings on her back in gold and cream, cat ears on top of the head in gold with soft pink inner ears, NO beak mask, brown boots with gold cuffs; long hair in deep auburn red-brown (#7c2d12), and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Golden Wing" design does not show. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, both hands, the feather wand and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

## POZ4: kalan 5 avcı × 3 kostüm (12 Aralık 2026)

(beti-poz bölümü elle düzeltildi: tasarım görselinde lolipop yok; `poz4-istem.py` yeniden çalıştırılırsa bu düzeltme kaybolur.)
Kullanıcı 12 Ara 2026: "1 a evet yap" (kalan 5 avcının pozlu kart modeli): Beri (`beti`), Fanatik, Kinkin, Kornet, Ponko; her birinin 3 kostümü, 15 model. Önce `<kod>-poz`, sonra onu poz örneği alan `<kod>-2-poz` ve `<kod>-3-poz`. Pozlar POZ1 kart pozlarıyla aynı; silah tutuşu tasarım görselindeki gibi.

### beti-poz

Ekler: `gorsel/hamblender/ref-beti.png`, `gorsel/hamblender/MS09.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved design of the game hero "Beri" with one fist raised (the lollipop is NOT shown in it: draw it exactly as described below). Attached image 2 is the approved model sheet of the SAME character standing empty-handed in an A-pose. Keep from image 2: exactly the same face, long wavy brown hair, a purple-white striped beret with a candy swirl pin, a pink sweater with small white hearts, purple trousers, purple sneakers, body shape, proportions (head about 30% of body height), height, gender (girl), four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: her cheerful look; the lollipop comes only from the description below. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the lollipop, the beret and the feet inside the image.

POSE (cheerful, sweet girl at rest, natural and NOT exaggerated): standing upright, weight on her right leg, her left foot half a step back resting lightly on its toes. Her RIGHT arm (on the viewer's LEFT in the front view) is raised up and a little out to the side with the elbow slightly bent, and her RIGHT fist holds the lollipop stick so that the round candy disc is just ABOVE and OUTSIDE the right side of her beret, facing forward, with a clear gap of at least a hand's width between the candy and her beret and hair in every view. Her LEFT arm hangs relaxed a little away from her side, the hand open. Big sweet smile, looking straight ahead. Nothing else held.

LOLLIPOP: a giant cartoon lollipop staff: a big round FLAT swirl candy disc (pink and white spiral, about as wide as her head and THICK like a cookie, so it survives 3D reconstruction) on a THICK white stick (about as thick as her thumb) about as long as her forearm and hand.

Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### beti-2-poz

Ekler: `gorsel/hammeshy/pafta/beti-poz.png`, `gorsel/hammeshy/pafta/beti-2.png`, `gorsel/hammeshy/kostum-ref/beti-2.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Beri" holding her big lollipop in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Chocolate" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (right arm raised up and a little out to the side, the right fist holding the lollipop stick so that the candy disc is just above and outside the right side of the beret, left arm relaxed at her side, left foot half a step back on its toes), the same lollipop (big round flat pink-and-white swirl candy disc, thick like a cookie, on a thick white stick), the same gaps between the lollipop and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Chocolate": long wavy brown hair, an orange-and-white striped beret with a small swirl lollipop pin, a brown sweater with small white hearts, purple trousers, purple sneakers, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Chocolate" design does not show. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the lollipop, the beret and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### beti-3-poz

Ekler: `gorsel/hammeshy/pafta/beti-poz.png`, `gorsel/hammeshy/pafta/beti-3.png`, `gorsel/hammeshy/kostum-ref/beti-3.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Beri" holding her big lollipop in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Rainbow Lollipop" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (right arm raised up and a little out to the side, the right fist holding the lollipop stick so that the candy disc is just above and outside the right side of the beret, left arm relaxed at her side, left foot half a step back on its toes), the same lollipop (big round flat pink-and-white swirl candy disc, thick like a cookie, on a thick white stick), the same gaps between the lollipop and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Rainbow Lollipop": long wavy brown hair, a pink-and-white striped beret with a small rainbow pin, a cyan sweater with small white hearts, purple trousers, purple sneakers, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Rainbow Lollipop" design does not show. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the lollipop, the beret and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### fanatik-poz

Ekler: `gorsel/hamblender/ref-fanatik.png`, `gorsel/hamblender/MS10.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved design of the game hero "Fanatik" holding his toy nunchaku. Attached image 2 is the approved model sheet of the SAME character standing empty-handed in an A-pose. Keep from image 2: exactly the same face, spiky black hair, a red headband with two long tails, a white karate gi with a black belt, black-and-white shoes, body shape, proportions (head about 30% of body height), height, gender (boy), four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the toy nunchaku and the natural way the hand grips it. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the toy nunchaku, the headband tails and the feet inside the image.

POSE (focused young karate fighter in a calm ready stance, natural and NOT exaggerated): feet a bit wider than shoulder-width, knees slightly bent, weight even, the body turned very slightly to his left (toward the viewer's right in the front view). His RIGHT arm (on the viewer's LEFT in the front view) is raised with the elbow bent and pointing down-outward, and his RIGHT fist holds BOTH sticks of the toy nunchaku together, pointing straight UP, beside and a little above his right shoulder, the short chain forming a small loop above the fist; keep a clear gap of at least a hand's width between the toy and his head, hair and headband tails in every view. His LEFT forearm is held in front of his chest with the elbow bent, the open palm facing forward at chest height (a calm martial-arts guard). Determined friendly smile, looking straight ahead. The headband tails hang behind his head and must not touch the toy nunchaku.

TOY NUNCHAKU: a chunky cartoon TOY nunchaku prop for a kids video game (soft foam training toy, rounded edges, nonfunctional, like a toy from a toy shop): two THICK red foam sticks with dark grey rounded end caps, joined at their top ends by a SHORT, THICK grey chain of three big links (everything thicker than real, so it survives 3D reconstruction). Each stick is about as long as his forearm.

Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### fanatik-2-poz

Ekler: `gorsel/hammeshy/pafta/fanatik-poz.png`, `gorsel/hammeshy/pafta/fanatik-2.png`, `gorsel/hammeshy/kostum-ref/fanatik-2.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Fanatik" holding his toy nunchaku in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Red Gi" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (feet wide, knees slightly bent, right fist holding both sticks of the toy nunchaku together pointing up beside and a little above the right shoulder, left open palm facing forward in front of the chest as a calm guard), the same toy nunchaku (harmless cartoon foam toy: two thick red sticks with dark grey rounded caps joined at the top by a short thick grey chain of three big links), the same gaps between the toy nunchaku and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Red Gi": spiky black hair, a red headband with flowing tails, a red karate gi top, black belt, white karate trousers, black and white shoes, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Red Gi" design does not show. The headband tails hang behind his head and must not touch the toy nunchaku. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the toy nunchaku, the headband tails and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### fanatik-3-poz

Ekler: `gorsel/hammeshy/pafta/fanatik-poz.png`, `gorsel/hammeshy/pafta/fanatik-3.png`, `gorsel/hammeshy/kostum-ref/fanatik-3.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Fanatik" holding his toy nunchaku in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Dragon Master" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (feet wide, knees slightly bent, right fist holding both sticks of the toy nunchaku together pointing up beside and a little above the right shoulder, left open palm facing forward in front of the chest as a calm guard), the same toy nunchaku (harmless cartoon foam toy: two thick red sticks with dark grey rounded caps joined at the top by a short thick grey chain of three big links), the same gaps between the toy nunchaku and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Dragon Master": spiky golden-blond hair, a red headband with flowing tails, a navy-blue karate gi top, black belt, white karate trousers, black and white shoes, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Dragon Master" design does not show. The headband tails hang behind his head and must not touch the toy nunchaku. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the toy nunchaku, the headband tails and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### kinkin-poz

Ekler: `gorsel/hamblender/ref-kinkin.png`, `gorsel/hamblender/MS01.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved design of the game hero "Kinkin" holding his toy space blaster. Attached image 2 is the approved model sheet of the SAME character standing empty-handed in an A-pose. Keep from image 2: exactly the same face, spiky brown hair, a blue jumpsuit jacket with a brown utility belt and pouches, dark blue cargo trousers, dark grey boots, body shape, proportions (head about 30% of body height), height, gender (boy), four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the toy space blaster and the natural way the hand grips it. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the toy blaster tip and the feet inside the image.

POSE (confident young space ranger at rest, natural and NOT exaggerated): standing upright, feet a little apart, weight even. His RIGHT arm (on the viewer's LEFT in the front view) is bent with the elbow down close to his side, and his RIGHT fist holds the toy blaster by its grip at shoulder height beside his right shoulder, the barrel pointing STRAIGHT UP, with a clear gap of at least a hand's width between the toy and his head and hair in every view. His LEFT arm hangs relaxed beside his left hip, the fingers loose. Confident friendly smile, looking straight ahead. Nothing else held.

TOY SPACE BLASTER: a chunky cartoon TOY space blaster prop for a kids video game (painted plastic, rounded edges, nonfunctional, like a toy from a toy shop): a light grey rounded body, a dark grey grip, a short THICK barrel ending in a glowing cyan ring tip (everything thicker than real, so it survives 3D reconstruction). The toy is about as long as his hand and forearm.

Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### kinkin-2-poz

Ekler: `gorsel/hammeshy/pafta/kinkin-poz.png`, `gorsel/hammeshy/pafta/kinkin-2.png`, `gorsel/hammeshy/kostum-ref/kinkin-2.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Kinkin" holding his toy space blaster in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Pink Prince" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (right fist holding the toy blaster at shoulder height beside the right shoulder with the barrel pointing straight up, right elbow down by his side, left arm relaxed beside the left hip), the same toy space blaster (harmless cartoon toy: light grey rounded body, dark grey grip, short thick barrel with a glowing cyan ring tip), the same gaps between the toy space blaster and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Pink Prince": golden-blond spiky hair, a small golden crown, a magenta-pink prince uniform jacket with gold buttons, gold trim and epaulettes, brown belt with a gold buckle, magenta-pink trousers, dark brown boots with gold cuffs (he is still a boy), and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Pink Prince" design does not show. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the toy blaster tip and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### kinkin-3-poz

Ekler: `gorsel/hammeshy/pafta/kinkin-poz.png`, `gorsel/hammeshy/pafta/kinkin-3.png`, `gorsel/hammeshy/kostum-ref/kinkin-3.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Kinkin" holding his toy space blaster in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Golden Legend" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (right fist holding the toy blaster at shoulder height beside the right shoulder with the barrel pointing straight up, right elbow down by his side, left arm relaxed beside the left hip), the same toy space blaster (harmless cartoon toy: light grey rounded body, dark grey grip, short thick barrel with a glowing cyan ring tip), the same gaps between the toy space blaster and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Golden Legend": cream platinum-blond spiky hair, a shiny gold armour-style jacket with a V-shaped chest piece and rounded shoulder pads, gold belt, olive-gold trousers, shiny golden boots with knee guards, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Golden Legend" design does not show. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the toy blaster tip and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### kornet-poz

Ekler: `gorsel/hamblender/ref-kornet.png`, `gorsel/hamblender/MS03.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved design of the game hero "Kornet" holding his crystal staff. Attached image 2 is the approved model sheet of the SAME character standing empty-handed in an A-pose. Keep from image 2: exactly the same face, fluffy purple cloud-like body made of round puffy lobes, white skull-mask face with a stitched smile, short purple arms and legs, purple boots, body shape, proportions (head about 30% of body height), height, gender (male creature), four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the crystal staff and the natural way the hand grips it. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the crystal on top of the staff and the feet inside the image.

POSE (calm, mysterious little wizard creature at rest, natural and NOT exaggerated): standing upright, feet a little apart, weight even. His RIGHT hand (on the viewer's LEFT in the front view) grips the staff at shoulder height, the elbow bent and out to the side, and the staff stands UPRIGHT a little outside his right side: its lower end rests on the ground just outside his right foot and the purple crystal is above his head height, with a clear gap of at least a hand's width between the staff and his puffy body and head in every view. His LEFT hand is held in front of his chest with the open palm facing up and forward, as if casting a small spell (no effects, no glow, nothing in the hand). Friendly stitched smile, looking straight ahead.

CRYSTAL STAFF: a crystal staff: a THICK golden-brown wooden pole wrapped by a gold spiral band (the pole about as thick as his wrist, so it survives 3D reconstruction) with a big faceted purple crystal on top held in a small gold claw. The staff is about as tall as he is.

Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### kornet-2-poz

Ekler: `gorsel/hammeshy/pafta/kornet-poz.png`, `gorsel/hammeshy/pafta/kornet-2.png`, `gorsel/hammeshy/kostum-ref/kornet-2.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Kornet" holding his crystal staff in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Candy" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (right hand gripping the upright staff at shoulder height, the staff standing a little outside the right side with its lower end on the ground outside the right foot and the crystal above head height, left open palm up and forward in front of the chest), the same crystal staff (thick golden-brown pole wrapped by a gold spiral band, big faceted purple crystal on top in a small gold claw, as tall as he is), the same gaps between the crystal staff and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Candy": the same fluffy cloud-like body made of round puffy lobes but MINT GREEN, the same white skull-mask face with stitched smile, purple arms, purple legs and purple boots, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Candy" design does not show. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the crystal on top of the staff and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### kornet-3-poz

Ekler: `gorsel/hammeshy/pafta/kornet-poz.png`, `gorsel/hammeshy/pafta/kornet-3.png`, `gorsel/hammeshy/kostum-ref/kornet-3.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Kornet" holding his crystal staff in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Galaxy Wizard" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (right hand gripping the upright staff at shoulder height, the staff standing a little outside the right side with its lower end on the ground outside the right foot and the crystal above head height, left open palm up and forward in front of the chest), the same crystal staff (thick golden-brown pole wrapped by a gold spiral band, big faceted purple crystal on top in a small gold claw, as tall as he is), the same gaps between the crystal staff and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Galaxy Wizard": a sky-blue fluffy body made of round puffy lobes with small purple stars, a tall purple wizard hat with a gold star, a purple cape with gold trim and a gold star clasp, the same white skull-mask face with stitched smile, purple arms, legs and boots, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Galaxy Wizard" design does not show. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the crystal on top of the staff and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### ponko-poz

Ekler: `gorsel/hamblender/ref-ponko.png`, `gorsel/hamblender/MS06.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved design of the game hero "Ponko" holding his toy revolver. Attached image 2 is the approved model sheet of the SAME character standing empty-handed in an A-pose. Keep from image 2: exactly the same face, a wide brown cowboy hat, brown hair, a red shirt, a brown belt with a holster, dark trousers, brown cowboy boots, body shape, proportions (head about 30% of body height), height, gender (boy), four-view layout, light grey background and glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). Take from image 1: the toy revolver and the natural way the hand grips it. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the hat, the toy revolver and the feet inside the image.

POSE (friendly little sheriff saying hello, natural and NOT exaggerated): standing upright, feet a little apart, weight slightly on his right leg. His LEFT hand (on the viewer's RIGHT in the front view) is raised to the front brim of his cowboy hat, the fingers touching the brim in a friendly hat salute, the elbow out to the side. His RIGHT arm hangs down a little away from his body and his RIGHT fist holds the toy revolver beside his right hip, the barrel pointing DOWN toward the ground and a little forward, with a clear gap of at least a hand's width between the toy and his leg and holster in every view. Head tilted very slightly, cheeky friendly grin, looking straight ahead. The hat brim must not hide his face.

TOY REVOLVER: a chunky cartoon TOY cap-gun revolver prop for a kids video game (painted plastic, rounded edges, nonfunctional, like a toy from a toy shop): a short THICK silver barrel and round cylinder and a brown wooden grip (everything thicker than real, so it survives 3D reconstruction). The toy is about as long as his hand.

Fully clothed as in the design, no makeup. Only a faint soft contact shadow under each view.
```

### ponko-2-poz

Ekler: `gorsel/hammeshy/pafta/ponko-poz.png`, `gorsel/hammeshy/pafta/ponko-2.png`, `gorsel/hammeshy/kostum-ref/ponko-2.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Ponko" holding his toy revolver in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Orange" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (left hand raised to the front brim of the hat in a friendly salute, right fist holding the toy revolver beside the right hip with the barrel pointing down to the ground and clear of the leg), the same toy revolver (harmless cartoon toy: short thick silver barrel and round cylinder, brown wooden grip), the same gaps between the toy revolver and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Orange": a brown wide-brim cowboy hat with a band, short brown hair under the hat, an orange shirt, brown belt with a gold buckle and an empty holster, dark trousers, brown boots, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Orange" design does not show. The hat brim must not hide his face. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the hat, the toy revolver and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```

### ponko-3-poz

Ekler: `gorsel/hammeshy/pafta/ponko-poz.png`, `gorsel/hammeshy/pafta/ponko-3.png`, `gorsel/hammeshy/kostum-ref/ponko-3.png`

```
CHARACTER MODEL SHEET (turnaround) for a 3D modeler, POSED statue version. Attached image 1 is the approved POSED model sheet of the game hero "Ponko" holding his toy revolver in the default costume. Attached image 2 is the approved model sheet of the SAME character in the costume "Golden Hat" (A-pose, empty hands), and image 3 is the approved design of that costume. Keep from image 1: exactly the same pose in every view (left hand raised to the front brim of the hat in a friendly salute, right fist holding the toy revolver beside the right hip with the barrel pointing down to the ground and clear of the leg), the same toy revolver (harmless cartoon toy: short thick silver barrel and round cylinder, brown wooden grip), the same gaps between the toy revolver and the body, the four-view layout, scale and baseline. Take from images 2 and 3: the whole costume and look of "Golden Hat": a shiny golden wide-brim cowboy hat, short brown hair under the hat, a yellow shirt, brown belt with a gold buckle and an empty holster, dark trousers, brown boots, and the same face and proportions (head about 30% of body height). Do NOT keep any piece of the default costume that the "Golden Hat" design does not show. The hat brim must not hide his face. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left). OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same posed character side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (character facing left), 3) BACK, 4) THREE-QUARTER FRONT, exactly as in image 1. The pose is IDENTICAL in all four views: it is one single statue seen from four sides. Exactly the same height and scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps, the whole figure, the hat, the toy revolver and the feet inside the image. Nothing else held. Only a faint soft contact shadow under each view.
```
