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
