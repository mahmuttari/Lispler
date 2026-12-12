# Hayalet Avcıları: timsah ve petler için Meshy model paftaları (4 hayvan)

Kullanıcı 4 Aralık 2026'da istedi: *"Timsah'a da 3 boyutlu bir model yapsın Meshy AI"*, *"petlerin de 3 boyutlularını ürettirelim"*.
Meshy'nin çok görüşlü girdisi için her hayvanın ön, yan, arka ve 3/4 görünüşlü paftası gerekir. Tasarım oyundaki onaylı 2B
resimden alınır (`hayvan-ref/<kod>.png`: `www/gorsel/an-<kod>-1.webp`ten yalnız açık gri zemine kondu). Paftalar oyuna girmez.

Üretim (çalışma klasörü `hayalet-avcilari/`):
`CODEX_ISTEM=hammeshy/HAYVAN-MODEL-ISTEM.md CODEX_CIKIS=gorsel/hammeshy/pafta python3 araclar/codex_gorsel.py timsah kedi kopek kus`
Çıktı: `gorsel/hammeshy/pafta/<kod>.png`. Yerel Claude paftayı kostüm paftaları gibi `meshy_girdi.py` mantığıyla dört görünüşe böler.
Meshy ayarları MESHY-PENCERE-SIRA.md'de (hayvanlarda Pose: A-Pose yerine **None/T-Pose kapalı**).

### timsah

Ekler: `gorsel/hammeshy/hayvan-ref/timsah.png`

```
ANIMAL MODEL SHEET (turnaround) for a 3D modeler. The attached image is the approved 2D design of the friendly cartoon crocodile of a cozy kids ghost-hunting game. Rebuild it as a 3D character: a cute chubby bright green crocodile with darker green round spots on its back, a row of rounded soft back spikes, big glossy cartoon eyes on top of the head, a wide friendly smile with a few small white blunt teeth, cream-yellow belly and jaw underside, short stubby legs with three cream toes each, a long thick tail. Keep its colours, proportions and friendly cute personality exactly. Pose: neutral standing pose on all four legs, legs straight under the body, mouth slightly open in a smile, tail straight back. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames, NO shadow on the floor.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same animal side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (animal facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left), the same style as the game's hero characters. Clean simple shapes that a 3D modeler can rebuild; no fur strands, no tiny details, eyes as simple glossy shapes.
```

### kedi

Ekler: `gorsel/hammeshy/hayvan-ref/kedi.png`

```
ANIMAL MODEL SHEET (turnaround) for a 3D modeler. The attached image is the approved 2D design of the pet cat of a cozy kids ghost-hunting game. Rebuild it as a 3D character: a cute chubby orange cat with a lighter orange muzzle, a small pink nose, big black glossy cartoon eyes, pointed ears with pink insides, a long curved tail. Keep its colours, proportions and friendly cute personality exactly. Pose: neutral standing pose on all four legs, legs straight under the body, tail raised in a gentle curve, head looking forward. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames, NO shadow on the floor.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same animal side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (animal facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left), the same style as the game's hero characters. Clean simple shapes that a 3D modeler can rebuild; no fur strands, no tiny details, eyes as simple glossy shapes.
```

### kopek

Ekler: `gorsel/hammeshy/hayvan-ref/kopek.png`

```
ANIMAL MODEL SHEET (turnaround) for a 3D modeler. The attached image is the approved 2D design of the pet dog of a cozy kids ghost-hunting game. Rebuild it as a 3D character: a cute chubby brown puppy with long floppy darker brown ears, a light tan muzzle, a black round nose, big black glossy cartoon eyes, a short upright tail. Keep its colours, proportions and friendly cute personality exactly. Pose: neutral standing pose on all four legs, legs straight under the body, tail up, head looking forward. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames, NO shadow on the floor.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same animal side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (animal facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left), the same style as the game's hero characters. Clean simple shapes that a 3D modeler can rebuild; no fur strands, no tiny details, eyes as simple glossy shapes.
```

### kus

Ekler: `gorsel/hammeshy/hayvan-ref/kus.png`

```
ANIMAL MODEL SHEET (turnaround) for a 3D modeler. The attached image is the approved 2D design of the pet bird of a cozy kids ghost-hunting game. Rebuild it as a 3D character: a cute round little bright blue bird with a white belly, an orange pointed beak, big black glossy cartoon eyes, short orange legs, a small forked blue tail. Keep its colours, proportions and friendly cute personality exactly. Pose: flying pose with BOTH WINGS SPREAD WIDE horizontally to the sides (like a T-pose for a bird, feathers simple and rounded), legs tucked under the body, body level, head looking forward. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames, NO shadow on the floor.

LAYOUT: four full-body ORTHOGRAPHIC views (no perspective) of the same animal side by side, left to right: 1) FRONT, 2) LEFT SIDE profile (animal facing left), 3) BACK, 4) THREE-QUARTER FRONT. Exactly the same scale in all four, feet on one common baseline, generous spacing so nothing touches or overlaps. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left), the same style as the game's hero characters. Clean simple shapes that a 3D modeler can rebuild; no fur strands, no tiny details, eyes as simple glossy shapes.
```
