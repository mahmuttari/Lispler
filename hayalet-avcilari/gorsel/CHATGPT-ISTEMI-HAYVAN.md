# Hayalet Avcıları: haritalarda gezen hayvanlar için ChatGPT istem paketi (HY01–HY14)

Hazırlandı: 30 Kasım 2026. Kullanıcının isteği: *"ChatGPT ile haritalara yeni animasyonlar ekleyelim: her ülkenin kendine has
hayvanları hareketli olarak çayırlarda yürürken, otlarken, yatarken koyalım; hatta bazıları yanına yaklaşınca hareketlensin.
Büyüklükleri oranlı olsun. Hareketleri kod sağlasın (resimli kare kare animasyon kasıyor)."*

Tasarım, tür listesi, boy tablosu ve kod görevleri: `gorsel/HAYVAN-SARTNAME.md`. Bu dosya yalnız paftaların istemlerini taşır.

## Kurallar

- Bütün hayvan görselleri ChatGPT'den gelir; Claude çizmez, yalnız paftayı keser. Hareketi kod verir: her türün **beş ayrı parçası**
  (gövde, baş, iki bacak ya da bacak ve kanat, kuyruk) ile **bir yatan/dinlenen pozu** vardır; kare kare animasyon paftası yoktur.
- Pafta 1536 × 1024, saydam. **6 sütun × 3 satır** (hücre 256 × 341 px). Her satır bir tür; sütun sırası sabittir:
  - dört ayaklı (D): 1 `govde`, 2 `bas`, 3 `on-bacak`, 4 `arka-bacak`, 5 `kuyruk`, 6 `yatan`;
  - kuş (K): 1 `govde`, 2 `bas`, 3 `bacak`, 4 `kanat`, 5 `kuyruk`, 6 `yatan`.
- Hayvan her hücrede **sağa** bakar, tam yandan görünür. Parçalar satır içinde aynı ölçektedir. Mafsal yerleri sabittir: baş-boynun
  kökü sol altta, bacakların kökü üstte, kuyruğun kökü sağ üstte (kuşta sağ uçta), açık kanadın omzu sağ altta.
- Yazı, rakam, logo, zemin, gölge yok. Hiçbir oyunun ya da filmin çizimi taklit edilmez.
- Codex bazı sözcükleri (ör. "trap") işlev tarifi sanıp reddediyor; istemlerde yalnız "2D illustrated sprite art for a cute
  children's video game" dili kullanılır.

## Üretim (bulut, Codex)

```
CODEX_ISTEM=CHATGPT-ISTEMI-HAYVAN.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamhayvan \
  python3 araclar/codex_gorsel.py HY01 HY02
```

Ham paftalar `gorsel/hamhayvan/<KOD>.png` olarak durur. Mac penceresinde üretilecekse aynı blok ve aynı ekler kullanılır.

## Kesim

`python3 araclar/gorsel_kes.py --ek HY01` (tablo: `HAYVAN_PAFTALAR`). Kesici satırları sabit 341 px bantlarla ayırır, her bantta
parçaları **bağlı bileşenlerden** soldan sağa bulur (hücre çizgisine tam oturmasa da çalışır), altı parçayı satırın ortak ölçeğiyle
küçültür ve `www/gorsel/hayvan-<tür>-<parça>.webp` olarak yazar. Ölçek: türün ayakta yüksekliği şartnamedeki boy tablosunun
**3 katı** piksel olur (3× ekranda net). Bantta altı parça bulunamazsa ya da parça pafta kenarına değerse kesim durur; pafta yeniden
ürettirilir.

## Paftalar

Durum: **HY01 ve HY02 üretildi ve kesildi (pilot: Türkiye, Kenya, Japonya)**; HY03–HY14 pilot onayından sonra üretilecek.

### HY01: Ankara (tiftik) keçisi, zebra, benekli geyik (sika / çital) (saydam, 3 satır × 6 parça)

Türler: Ankara (tiftik) keçisi (`tiftik-kecisi`, dört ayaklı, oyunda 50 px), zebra (`zebra`, dört ayaklı, oyunda 76 px), benekli geyik (sika / çital) (`geyik`, dört ayaklı, oyunda 67 px).
Ekler: `U06.png`, `www/gorsel/ulke-PE-2.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1. satır `hayvan-tiftik-kecisi-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 2. satır `hayvan-zebra-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 3. satır `hayvan-geyik-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, big friendly eyes, clean dark outline of even weight, one soft light from the UPPER LEFT.
Original art only: do not copy any existing game's, film's or brand's characters. The attached pictures are style references only
(they are squashed into squares; do not copy their objects).

Sheet HY01: ANIMAL SPRITE PARTS for cut-out animation in a cute children's video game (2D illustrated sprite art). The game
stacks these parts and rotates them by code so the animal walks, grazes and looks around. TRANSPARENT background. No ground, no grass,
NO cast shadows, no text, no numbers, no labels, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE animal. Each cell holds exactly ONE item, centred in its cell, with at least 24 px of
empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell. Every item is ONE
single connected shape (no loose floating bits). All six items of a row are drawn at exactly the SAME SCALE, so the parts fit the body
like a jointed paper puppet. Strict SIDE VIEW; the animal faces RIGHT in every cell. 18 items in total, nothing else.

Columns of a QUADRUPED row (left to right):
1. BODY ONLY: the torso alone, horizontal, chest to the right: NO head, NO neck, NO legs, NO tail. Where the neck, legs and tail would
   attach, the fur or skin simply continues as a smooth rounded surface (like a plush toy part: no cut surface, no holes, no bones).
2. HEAD WITH NECK ONLY: the head looking right with a calm friendly face; ears, horns or antlers belong to this part. The neck ends in a
   smooth rounded stub at the LOWER LEFT (the pivot; it will be hidden under the body).
3. ONE FRONT LEG ONLY: a single front leg standing vertically, rounded shoulder end (the pivot) at the TOP, foot or hoof at the bottom.
4. ONE HIND LEG ONLY: a single hind leg standing vertically with its natural slight bend, rounded thigh end (the pivot) at the TOP,
   foot or hoof at the bottom.
5. TAIL ONLY: the tail alone, its root (the pivot) at the UPPER RIGHT end, the tail hanging down toward the lower left.
6. RESTING POSE: the COMPLETE animal in one piece, lying on its belly with the legs folded under the body, head up, calm, facing
   right, at the same scale as the parts (unless the row text gives a special resting pose).

Columns of a BIRD row (left to right):
1. BODY ONLY: the torso alone with the wing FOLDED and painted on it, chest to the right: NO head, NO neck, NO legs, NO long tail
   feathers.
2. HEAD WITH NECK ONLY: the head looking right, beak pointing right; the neck ends in a smooth rounded stub at the LOWER LEFT (pivot).
3. ONE LEG ONLY: a single leg standing vertically, upper end (the pivot) at the TOP, foot at the bottom with the toes pointing right.
4. OPEN WING ONLY: one wing spread upward with the feathers fanned; the shoulder joint (the pivot) is a small rounded stub at the
   LOWER RIGHT end of the part.
5. TAIL FEATHERS ONLY: the tail alone, its root (the pivot) at the RIGHT end, feathers pointing left.
6. RESTING POSE: the COMPLETE bird in one piece, sitting on the ground with the legs tucked under the body, neck drawn in, wings
   folded, facing right, at the same scale as the parts.

ROW 1 (QUADRUPED): an ANGORA GOAT: small goat covered in long, wavy, silky cream-white mohair curls, small backward-curving horns, short upright tail, pinkish muzzle.
ROW 2 (QUADRUPED): a plains ZEBRA: stocky horse shape, bold black and white stripes, short upright striped mane, tufted tail.
ROW 3 (QUADRUPED): a SPOTTED DEER (sika-like): slim chestnut-brown deer with white spots on the back, white belly, small two-pronged antlers, short white tail.
```

### HY02: Van kedisi, devekuşu, turna (kırmızı taçlı) (saydam, 3 satır × 6 parça)

Türler: Van kedisi (`van-kedisi`, dört ayaklı, oyunda 29 px), devekuşu (`devekusu`, kuş, oyunda 99 px), turna (kırmızı taçlı) (`turna`, kuş, oyunda 76 px).
Ekler: `U06.png`, `www/gorsel/ulke-PE-2.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1. satır `hayvan-van-kedisi-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 2. satır `hayvan-devekusu-{govde,bas,bacak,kanat,kuyruk,yatan}`; 3. satır `hayvan-turna-{govde,bas,bacak,kanat,kuyruk,yatan}`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, big friendly eyes, clean dark outline of even weight, one soft light from the UPPER LEFT.
Original art only: do not copy any existing game's, film's or brand's characters. The attached pictures are style references only
(they are squashed into squares; do not copy their objects).

Sheet HY02: ANIMAL SPRITE PARTS for cut-out animation in a cute children's video game (2D illustrated sprite art). The game
stacks these parts and rotates them by code so the animal walks, grazes and looks around. TRANSPARENT background. No ground, no grass,
NO cast shadows, no text, no numbers, no labels, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE animal. Each cell holds exactly ONE item, centred in its cell, with at least 24 px of
empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell. Every item is ONE
single connected shape (no loose floating bits). All six items of a row are drawn at exactly the SAME SCALE, so the parts fit the body
like a jointed paper puppet. Strict SIDE VIEW; the animal faces RIGHT in every cell. 18 items in total, nothing else.

Columns of a QUADRUPED row (left to right):
1. BODY ONLY: the torso alone, horizontal, chest to the right: NO head, NO neck, NO legs, NO tail. Where the neck, legs and tail would
   attach, the fur or skin simply continues as a smooth rounded surface (like a plush toy part: no cut surface, no holes, no bones).
2. HEAD WITH NECK ONLY: the head looking right with a calm friendly face; ears, horns or antlers belong to this part. The neck ends in a
   smooth rounded stub at the LOWER LEFT (the pivot; it will be hidden under the body).
3. ONE FRONT LEG ONLY: a single front leg standing vertically, rounded shoulder end (the pivot) at the TOP, foot or hoof at the bottom.
4. ONE HIND LEG ONLY: a single hind leg standing vertically with its natural slight bend, rounded thigh end (the pivot) at the TOP,
   foot or hoof at the bottom.
5. TAIL ONLY: the tail alone, its root (the pivot) at the UPPER RIGHT end, the tail hanging down toward the lower left.
6. RESTING POSE: the COMPLETE animal in one piece, lying on its belly with the legs folded under the body, head up, calm, facing
   right, at the same scale as the parts (unless the row text gives a special resting pose).

Columns of a BIRD row (left to right):
1. BODY ONLY: the torso alone with the wing FOLDED and painted on it, chest to the right: NO head, NO neck, NO legs, NO long tail
   feathers.
2. HEAD WITH NECK ONLY: the head looking right, beak pointing right; the neck ends in a smooth rounded stub at the LOWER LEFT (pivot).
3. ONE LEG ONLY: a single leg standing vertically, upper end (the pivot) at the TOP, foot at the bottom with the toes pointing right.
4. OPEN WING ONLY: one wing spread upward with the feathers fanned; the shoulder joint (the pivot) is a small rounded stub at the
   LOWER RIGHT end of the part.
5. TAIL FEATHERS ONLY: the tail alone, its root (the pivot) at the RIGHT end, feathers pointing left.
6. RESTING POSE: the COMPLETE bird in one piece, sitting on the ground with the legs tucked under the body, neck drawn in, wings
   folded, facing right, at the same scale as the parts.

ROW 1 (QUADRUPED): a TURKISH VAN CAT: fluffy white cat with a ginger-red patch on the head between the ears and a ginger-red bushy ringed tail, one blue eye and one amber eye.
ROW 2 (BIRD): an OSTRICH: big round black-feathered body with white fluffy tail plumes, long bare pinkish neck, small head, long strong pinkish legs with two toes, short fluffy white-tipped wing.
ROW 3 (BIRD): a RED-CROWNED CRANE: elegant white crane, black neck and black drooping tail plumes, small red cap on the head, long grey beak, long thin dark legs.
```

### HY03: koyun, keçi, eşek (saydam, 3 satır × 6 parça)

Türler: koyun (`koyun`, dört ayaklı, oyunda 52 px), keçi (`keci`, dört ayaklı, oyunda 54 px), eşek (`esek`, dört ayaklı, oyunda 70 px).
Ekler: `U06.png`, `www/gorsel/ulke-PE-2.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1. satır `hayvan-koyun-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 2. satır `hayvan-keci-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 3. satır `hayvan-esek-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, big friendly eyes, clean dark outline of even weight, one soft light from the UPPER LEFT.
Original art only: do not copy any existing game's, film's or brand's characters. The attached pictures are style references only
(they are squashed into squares; do not copy their objects).

Sheet HY03: ANIMAL SPRITE PARTS for cut-out animation in a cute children's video game (2D illustrated sprite art). The game
stacks these parts and rotates them by code so the animal walks, grazes and looks around. TRANSPARENT background. No ground, no grass,
NO cast shadows, no text, no numbers, no labels, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE animal. Each cell holds exactly ONE item, centred in its cell, with at least 24 px of
empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell. Every item is ONE
single connected shape (no loose floating bits). All six items of a row are drawn at exactly the SAME SCALE, so the parts fit the body
like a jointed paper puppet. Strict SIDE VIEW; the animal faces RIGHT in every cell. 18 items in total, nothing else.

Columns of a QUADRUPED row (left to right):
1. BODY ONLY: the torso alone, horizontal, chest to the right: NO head, NO neck, NO legs, NO tail. Where the neck, legs and tail would
   attach, the fur or skin simply continues as a smooth rounded surface (like a plush toy part: no cut surface, no holes, no bones).
2. HEAD WITH NECK ONLY: the head looking right with a calm friendly face; ears, horns or antlers belong to this part. The neck ends in a
   smooth rounded stub at the LOWER LEFT (the pivot; it will be hidden under the body).
3. ONE FRONT LEG ONLY: a single front leg standing vertically, rounded shoulder end (the pivot) at the TOP, foot or hoof at the bottom.
4. ONE HIND LEG ONLY: a single hind leg standing vertically with its natural slight bend, rounded thigh end (the pivot) at the TOP,
   foot or hoof at the bottom.
5. TAIL ONLY: the tail alone, its root (the pivot) at the UPPER RIGHT end, the tail hanging down toward the lower left.
6. RESTING POSE: the COMPLETE animal in one piece, lying on its belly with the legs folded under the body, head up, calm, facing
   right, at the same scale as the parts (unless the row text gives a special resting pose).

Columns of a BIRD row (left to right):
1. BODY ONLY: the torso alone with the wing FOLDED and painted on it, chest to the right: NO head, NO neck, NO legs, NO long tail
   feathers.
2. HEAD WITH NECK ONLY: the head looking right, beak pointing right; the neck ends in a smooth rounded stub at the LOWER LEFT (pivot).
3. ONE LEG ONLY: a single leg standing vertically, upper end (the pivot) at the TOP, foot at the bottom with the toes pointing right.
4. OPEN WING ONLY: one wing spread upward with the feathers fanned; the shoulder joint (the pivot) is a small rounded stub at the
   LOWER RIGHT end of the part.
5. TAIL FEATHERS ONLY: the tail alone, its root (the pivot) at the RIGHT end, feathers pointing left.
6. RESTING POSE: the COMPLETE bird in one piece, sitting on the ground with the legs tucked under the body, neck drawn in, wings
   folded, facing right, at the same scale as the parts.

ROW 1 (QUADRUPED): a SHEEP: round fluffy cream wool body, dark grey face and legs, small ears sticking out sideways, short woolly tail.
ROW 2 (QUADRUPED): a GOAT: lean short-haired tan-and-white goat, small beard, short curved horns, short upright tail.
ROW 3 (QUADRUPED): a DONKEY: grey donkey with very long ears, pale muzzle and belly, dark stripe along the back, thin tail with a tuft.
```

### HY04: at, uzun boynuzlu sığır, manda (su mandası) (saydam, 3 satır × 6 parça)

Türler: at (`at`, dört ayaklı, oyunda 88 px), uzun boynuzlu sığır (`sigir`, dört ayaklı, oyunda 79 px), manda (su mandası) (`manda`, dört ayaklı, oyunda 82 px).
Ekler: `U06.png`, `www/gorsel/ulke-PE-2.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1. satır `hayvan-at-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 2. satır `hayvan-sigir-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 3. satır `hayvan-manda-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, big friendly eyes, clean dark outline of even weight, one soft light from the UPPER LEFT.
Original art only: do not copy any existing game's, film's or brand's characters. The attached pictures are style references only
(they are squashed into squares; do not copy their objects).

Sheet HY04: ANIMAL SPRITE PARTS for cut-out animation in a cute children's video game (2D illustrated sprite art). The game
stacks these parts and rotates them by code so the animal walks, grazes and looks around. TRANSPARENT background. No ground, no grass,
NO cast shadows, no text, no numbers, no labels, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE animal. Each cell holds exactly ONE item, centred in its cell, with at least 24 px of
empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell. Every item is ONE
single connected shape (no loose floating bits). All six items of a row are drawn at exactly the SAME SCALE, so the parts fit the body
like a jointed paper puppet. Strict SIDE VIEW; the animal faces RIGHT in every cell. 18 items in total, nothing else.

Columns of a QUADRUPED row (left to right):
1. BODY ONLY: the torso alone, horizontal, chest to the right: NO head, NO neck, NO legs, NO tail. Where the neck, legs and tail would
   attach, the fur or skin simply continues as a smooth rounded surface (like a plush toy part: no cut surface, no holes, no bones).
2. HEAD WITH NECK ONLY: the head looking right with a calm friendly face; ears, horns or antlers belong to this part. The neck ends in a
   smooth rounded stub at the LOWER LEFT (the pivot; it will be hidden under the body).
3. ONE FRONT LEG ONLY: a single front leg standing vertically, rounded shoulder end (the pivot) at the TOP, foot or hoof at the bottom.
4. ONE HIND LEG ONLY: a single hind leg standing vertically with its natural slight bend, rounded thigh end (the pivot) at the TOP,
   foot or hoof at the bottom.
5. TAIL ONLY: the tail alone, its root (the pivot) at the UPPER RIGHT end, the tail hanging down toward the lower left.
6. RESTING POSE: the COMPLETE animal in one piece, lying on its belly with the legs folded under the body, head up, calm, facing
   right, at the same scale as the parts (unless the row text gives a special resting pose).

Columns of a BIRD row (left to right):
1. BODY ONLY: the torso alone with the wing FOLDED and painted on it, chest to the right: NO head, NO neck, NO legs, NO long tail
   feathers.
2. HEAD WITH NECK ONLY: the head looking right, beak pointing right; the neck ends in a smooth rounded stub at the LOWER LEFT (pivot).
3. ONE LEG ONLY: a single leg standing vertically, upper end (the pivot) at the TOP, foot at the bottom with the toes pointing right.
4. OPEN WING ONLY: one wing spread upward with the feathers fanned; the shoulder joint (the pivot) is a small rounded stub at the
   LOWER RIGHT end of the part.
5. TAIL FEATHERS ONLY: the tail alone, its root (the pivot) at the RIGHT end, feathers pointing left.
6. RESTING POSE: the COMPLETE bird in one piece, sitting on the ground with the legs tucked under the body, neck drawn in, wings
   folded, facing right, at the same scale as the parts.

ROW 1 (QUADRUPED): a HORSE: bay-brown horse with a black flowing mane, long black tail, white blaze on the face, no saddle or bridle.
ROW 2 (QUADRUPED): a LONG-HORNED CATTLE: pale cream cow with long lyre-shaped horns, small shoulder hump, dewlap, thin tail with a dark tuft.
ROW 3 (QUADRUPED): a WATER BUFFALO: heavy dark slate-grey body, wide backward-sweeping crescent horns, broad wet nose, thin tail with a tuft.
```

### HY05: bizon, mus (sığın), tek hörgüçlü deve (saydam, 3 satır × 6 parça)

Türler: bizon (`bizon`, dört ayaklı, oyunda 88 px), mus (sığın) (`mus`, dört ayaklı, oyunda 99 px), tek hörgüçlü deve (`deve`, dört ayaklı, oyunda 99 px).
Ekler: `U06.png`, `www/gorsel/ulke-PE-2.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1. satır `hayvan-bizon-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 2. satır `hayvan-mus-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 3. satır `hayvan-deve-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, big friendly eyes, clean dark outline of even weight, one soft light from the UPPER LEFT.
Original art only: do not copy any existing game's, film's or brand's characters. The attached pictures are style references only
(they are squashed into squares; do not copy their objects).

Sheet HY05: ANIMAL SPRITE PARTS for cut-out animation in a cute children's video game (2D illustrated sprite art). The game
stacks these parts and rotates them by code so the animal walks, grazes and looks around. TRANSPARENT background. No ground, no grass,
NO cast shadows, no text, no numbers, no labels, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE animal. Each cell holds exactly ONE item, centred in its cell, with at least 24 px of
empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell. Every item is ONE
single connected shape (no loose floating bits). All six items of a row are drawn at exactly the SAME SCALE, so the parts fit the body
like a jointed paper puppet. Strict SIDE VIEW; the animal faces RIGHT in every cell. 18 items in total, nothing else.

Columns of a QUADRUPED row (left to right):
1. BODY ONLY: the torso alone, horizontal, chest to the right: NO head, NO neck, NO legs, NO tail. Where the neck, legs and tail would
   attach, the fur or skin simply continues as a smooth rounded surface (like a plush toy part: no cut surface, no holes, no bones).
2. HEAD WITH NECK ONLY: the head looking right with a calm friendly face; ears, horns or antlers belong to this part. The neck ends in a
   smooth rounded stub at the LOWER LEFT (the pivot; it will be hidden under the body).
3. ONE FRONT LEG ONLY: a single front leg standing vertically, rounded shoulder end (the pivot) at the TOP, foot or hoof at the bottom.
4. ONE HIND LEG ONLY: a single hind leg standing vertically with its natural slight bend, rounded thigh end (the pivot) at the TOP,
   foot or hoof at the bottom.
5. TAIL ONLY: the tail alone, its root (the pivot) at the UPPER RIGHT end, the tail hanging down toward the lower left.
6. RESTING POSE: the COMPLETE animal in one piece, lying on its belly with the legs folded under the body, head up, calm, facing
   right, at the same scale as the parts (unless the row text gives a special resting pose).

Columns of a BIRD row (left to right):
1. BODY ONLY: the torso alone with the wing FOLDED and painted on it, chest to the right: NO head, NO neck, NO legs, NO long tail
   feathers.
2. HEAD WITH NECK ONLY: the head looking right, beak pointing right; the neck ends in a smooth rounded stub at the LOWER LEFT (pivot).
3. ONE LEG ONLY: a single leg standing vertically, upper end (the pivot) at the TOP, foot at the bottom with the toes pointing right.
4. OPEN WING ONLY: one wing spread upward with the feathers fanned; the shoulder joint (the pivot) is a small rounded stub at the
   LOWER RIGHT end of the part.
5. TAIL FEATHERS ONLY: the tail alone, its root (the pivot) at the RIGHT end, feathers pointing left.
6. RESTING POSE: the COMPLETE bird in one piece, sitting on the ground with the legs tucked under the body, neck drawn in, wings
   folded, facing right, at the same scale as the parts.

ROW 1 (QUADRUPED): a BISON: massive dark brown shaggy front with a tall shoulder hump, lighter smooth hindquarters, short curved horns, beard, short tufted tail.
ROW 2 (QUADRUPED): a MOOSE: tall dark brown moose with long pale legs, big drooping nose, wide flat palmate antlers, small beard flap, tiny tail.
ROW 3 (QUADRUPED): a DROMEDARY CAMEL: sandy-beige one-humped camel, long curved neck, droopy lips, long thin legs with broad feet, thin tail, no saddle.
```

### HY06: Asya fili, cüce su aygırı, Malaya tapiri (saydam, 3 satır × 6 parça)

Türler: Asya fili (`fil`, dört ayaklı, oyunda 116 px), cüce su aygırı (`suaygiri`, dört ayaklı, oyunda 60 px), Malaya tapiri (`tapir`, dört ayaklı, oyunda 63 px).
Ekler: `U06.png`, `www/gorsel/ulke-PE-2.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1. satır `hayvan-fil-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 2. satır `hayvan-suaygiri-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 3. satır `hayvan-tapir-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, big friendly eyes, clean dark outline of even weight, one soft light from the UPPER LEFT.
Original art only: do not copy any existing game's, film's or brand's characters. The attached pictures are style references only
(they are squashed into squares; do not copy their objects).

Sheet HY06: ANIMAL SPRITE PARTS for cut-out animation in a cute children's video game (2D illustrated sprite art). The game
stacks these parts and rotates them by code so the animal walks, grazes and looks around. TRANSPARENT background. No ground, no grass,
NO cast shadows, no text, no numbers, no labels, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE animal. Each cell holds exactly ONE item, centred in its cell, with at least 24 px of
empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell. Every item is ONE
single connected shape (no loose floating bits). All six items of a row are drawn at exactly the SAME SCALE, so the parts fit the body
like a jointed paper puppet. Strict SIDE VIEW; the animal faces RIGHT in every cell. 18 items in total, nothing else.

Columns of a QUADRUPED row (left to right):
1. BODY ONLY: the torso alone, horizontal, chest to the right: NO head, NO neck, NO legs, NO tail. Where the neck, legs and tail would
   attach, the fur or skin simply continues as a smooth rounded surface (like a plush toy part: no cut surface, no holes, no bones).
2. HEAD WITH NECK ONLY: the head looking right with a calm friendly face; ears, horns or antlers belong to this part. The neck ends in a
   smooth rounded stub at the LOWER LEFT (the pivot; it will be hidden under the body).
3. ONE FRONT LEG ONLY: a single front leg standing vertically, rounded shoulder end (the pivot) at the TOP, foot or hoof at the bottom.
4. ONE HIND LEG ONLY: a single hind leg standing vertically with its natural slight bend, rounded thigh end (the pivot) at the TOP,
   foot or hoof at the bottom.
5. TAIL ONLY: the tail alone, its root (the pivot) at the UPPER RIGHT end, the tail hanging down toward the lower left.
6. RESTING POSE: the COMPLETE animal in one piece, lying on its belly with the legs folded under the body, head up, calm, facing
   right, at the same scale as the parts (unless the row text gives a special resting pose).

Columns of a BIRD row (left to right):
1. BODY ONLY: the torso alone with the wing FOLDED and painted on it, chest to the right: NO head, NO neck, NO legs, NO long tail
   feathers.
2. HEAD WITH NECK ONLY: the head looking right, beak pointing right; the neck ends in a smooth rounded stub at the LOWER LEFT (pivot).
3. ONE LEG ONLY: a single leg standing vertically, upper end (the pivot) at the TOP, foot at the bottom with the toes pointing right.
4. OPEN WING ONLY: one wing spread upward with the feathers fanned; the shoulder joint (the pivot) is a small rounded stub at the
   LOWER RIGHT end of the part.
5. TAIL FEATHERS ONLY: the tail alone, its root (the pivot) at the RIGHT end, feathers pointing left.
6. RESTING POSE: the COMPLETE bird in one piece, sitting on the ground with the legs tucked under the body, neck drawn in, wings
   folded, facing right, at the same scale as the parts.

ROW 1 (QUADRUPED): an ASIAN ELEPHANT: grey elephant with a domed head, small ears, long trunk hanging down (the trunk belongs to the HEAD part), short tusks, thin tail with a tuft, no decorations.
ROW 2 (QUADRUPED): a PYGMY HIPPO: small barrel-shaped glossy dark grey-brown hippo, pinkish cheeks, tiny round ears, short legs, tiny tail.
ROW 3 (QUADRUPED): a MALAYAN TAPIR: black front and legs with a big white saddle over the back and belly, short flexible snout, small round white-tipped ears, stub tail.
```

### HY07: antilop (springbok tipli), ceylan, Arap oriksi (saydam, 3 satır × 6 parça)

Türler: antilop (springbok tipli) (`antilop`, dört ayaklı, oyunda 63 px), ceylan (`ceylan`, dört ayaklı, oyunda 56 px), Arap oriksi (`oriks`, dört ayaklı, oyunda 73 px).
Ekler: `U06.png`, `www/gorsel/ulke-PE-2.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1. satır `hayvan-antilop-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 2. satır `hayvan-ceylan-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 3. satır `hayvan-oriks-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, big friendly eyes, clean dark outline of even weight, one soft light from the UPPER LEFT.
Original art only: do not copy any existing game's, film's or brand's characters. The attached pictures are style references only
(they are squashed into squares; do not copy their objects).

Sheet HY07: ANIMAL SPRITE PARTS for cut-out animation in a cute children's video game (2D illustrated sprite art). The game
stacks these parts and rotates them by code so the animal walks, grazes and looks around. TRANSPARENT background. No ground, no grass,
NO cast shadows, no text, no numbers, no labels, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE animal. Each cell holds exactly ONE item, centred in its cell, with at least 24 px of
empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell. Every item is ONE
single connected shape (no loose floating bits). All six items of a row are drawn at exactly the SAME SCALE, so the parts fit the body
like a jointed paper puppet. Strict SIDE VIEW; the animal faces RIGHT in every cell. 18 items in total, nothing else.

Columns of a QUADRUPED row (left to right):
1. BODY ONLY: the torso alone, horizontal, chest to the right: NO head, NO neck, NO legs, NO tail. Where the neck, legs and tail would
   attach, the fur or skin simply continues as a smooth rounded surface (like a plush toy part: no cut surface, no holes, no bones).
2. HEAD WITH NECK ONLY: the head looking right with a calm friendly face; ears, horns or antlers belong to this part. The neck ends in a
   smooth rounded stub at the LOWER LEFT (the pivot; it will be hidden under the body).
3. ONE FRONT LEG ONLY: a single front leg standing vertically, rounded shoulder end (the pivot) at the TOP, foot or hoof at the bottom.
4. ONE HIND LEG ONLY: a single hind leg standing vertically with its natural slight bend, rounded thigh end (the pivot) at the TOP,
   foot or hoof at the bottom.
5. TAIL ONLY: the tail alone, its root (the pivot) at the UPPER RIGHT end, the tail hanging down toward the lower left.
6. RESTING POSE: the COMPLETE animal in one piece, lying on its belly with the legs folded under the body, head up, calm, facing
   right, at the same scale as the parts (unless the row text gives a special resting pose).

Columns of a BIRD row (left to right):
1. BODY ONLY: the torso alone with the wing FOLDED and painted on it, chest to the right: NO head, NO neck, NO legs, NO long tail
   feathers.
2. HEAD WITH NECK ONLY: the head looking right, beak pointing right; the neck ends in a smooth rounded stub at the LOWER LEFT (pivot).
3. ONE LEG ONLY: a single leg standing vertically, upper end (the pivot) at the TOP, foot at the bottom with the toes pointing right.
4. OPEN WING ONLY: one wing spread upward with the feathers fanned; the shoulder joint (the pivot) is a small rounded stub at the
   LOWER RIGHT end of the part.
5. TAIL FEATHERS ONLY: the tail alone, its root (the pivot) at the RIGHT end, feathers pointing left.
6. RESTING POSE: the COMPLETE bird in one piece, sitting on the ground with the legs tucked under the body, neck drawn in, wings
   folded, facing right, at the same scale as the parts.

ROW 1 (QUADRUPED): a SPRINGBOK-like ANTELOPE: slim cinnamon-tan antelope, white belly with a dark brown side stripe, white face, short ringed lyre horns, short tail.
ROW 2 (QUADRUPED): a GAZELLE: delicate pale sand-coloured gazelle, white belly, big dark eyes, slim slightly curved ringed horns, short black-tipped tail.
ROW 3 (QUADRUPED): an ARABIAN ORYX: white antelope with dark brown legs, dark face markings, two very long straight slim horns, tufted tail.
```

### HY08: markhor, Afrika yaban domuzu, kapibara (saydam, 3 satır × 6 parça)

Türler: markhor (`markhor`, dört ayaklı, oyunda 73 px), Afrika yaban domuzu (`yaban-domuzu`, dört ayaklı, oyunda 50 px), kapibara (`kapibara`, dört ayaklı, oyunda 44 px).
Ekler: `U06.png`, `www/gorsel/ulke-PE-2.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1. satır `hayvan-markhor-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 2. satır `hayvan-yaban-domuzu-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 3. satır `hayvan-kapibara-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, big friendly eyes, clean dark outline of even weight, one soft light from the UPPER LEFT.
Original art only: do not copy any existing game's, film's or brand's characters. The attached pictures are style references only
(they are squashed into squares; do not copy their objects).

Sheet HY08: ANIMAL SPRITE PARTS for cut-out animation in a cute children's video game (2D illustrated sprite art). The game
stacks these parts and rotates them by code so the animal walks, grazes and looks around. TRANSPARENT background. No ground, no grass,
NO cast shadows, no text, no numbers, no labels, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE animal. Each cell holds exactly ONE item, centred in its cell, with at least 24 px of
empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell. Every item is ONE
single connected shape (no loose floating bits). All six items of a row are drawn at exactly the SAME SCALE, so the parts fit the body
like a jointed paper puppet. Strict SIDE VIEW; the animal faces RIGHT in every cell. 18 items in total, nothing else.

Columns of a QUADRUPED row (left to right):
1. BODY ONLY: the torso alone, horizontal, chest to the right: NO head, NO neck, NO legs, NO tail. Where the neck, legs and tail would
   attach, the fur or skin simply continues as a smooth rounded surface (like a plush toy part: no cut surface, no holes, no bones).
2. HEAD WITH NECK ONLY: the head looking right with a calm friendly face; ears, horns or antlers belong to this part. The neck ends in a
   smooth rounded stub at the LOWER LEFT (the pivot; it will be hidden under the body).
3. ONE FRONT LEG ONLY: a single front leg standing vertically, rounded shoulder end (the pivot) at the TOP, foot or hoof at the bottom.
4. ONE HIND LEG ONLY: a single hind leg standing vertically with its natural slight bend, rounded thigh end (the pivot) at the TOP,
   foot or hoof at the bottom.
5. TAIL ONLY: the tail alone, its root (the pivot) at the UPPER RIGHT end, the tail hanging down toward the lower left.
6. RESTING POSE: the COMPLETE animal in one piece, lying on its belly with the legs folded under the body, head up, calm, facing
   right, at the same scale as the parts (unless the row text gives a special resting pose).

Columns of a BIRD row (left to right):
1. BODY ONLY: the torso alone with the wing FOLDED and painted on it, chest to the right: NO head, NO neck, NO legs, NO long tail
   feathers.
2. HEAD WITH NECK ONLY: the head looking right, beak pointing right; the neck ends in a smooth rounded stub at the LOWER LEFT (pivot).
3. ONE LEG ONLY: a single leg standing vertically, upper end (the pivot) at the TOP, foot at the bottom with the toes pointing right.
4. OPEN WING ONLY: one wing spread upward with the feathers fanned; the shoulder joint (the pivot) is a small rounded stub at the
   LOWER RIGHT end of the part.
5. TAIL FEATHERS ONLY: the tail alone, its root (the pivot) at the RIGHT end, feathers pointing left.
6. RESTING POSE: the COMPLETE bird in one piece, sitting on the ground with the legs tucked under the body, neck drawn in, wings
   folded, facing right, at the same scale as the parts.

ROW 1 (QUADRUPED): a MARKHOR: sturdy wild goat, grey-tan coat, long shaggy white neck ruff and beard, two tall corkscrew-spiral horns, short tail.
ROW 2 (QUADRUPED): a WARTHOG: grey-brown warthog, big flat head with small friendly curved tusks, bristly mane along the back, thin tail with a tuft held straight up.
ROW 3 (QUADRUPED): a CAPYBARA: barrel-shaped reddish-brown giant rodent, blunt square muzzle, tiny round ears, short legs, no visible tail (TAIL part: a tiny fur tuft).
```

### HY09: vaşak, çöl tilkisi (fenek), kızıl sincap (saydam, 3 satır × 6 parça)

Türler: vaşak (`vasak`, dört ayaklı, oyunda 46 px), çöl tilkisi (fenek) (`col-tilkisi`, dört ayaklı, oyunda 29 px), kızıl sincap (`sincap`, dört ayaklı, oyunda 23 px).
Ekler: `U06.png`, `www/gorsel/ulke-PE-2.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1. satır `hayvan-vasak-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 2. satır `hayvan-col-tilkisi-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 3. satır `hayvan-sincap-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, big friendly eyes, clean dark outline of even weight, one soft light from the UPPER LEFT.
Original art only: do not copy any existing game's, film's or brand's characters. The attached pictures are style references only
(they are squashed into squares; do not copy their objects).

Sheet HY09: ANIMAL SPRITE PARTS for cut-out animation in a cute children's video game (2D illustrated sprite art). The game
stacks these parts and rotates them by code so the animal walks, grazes and looks around. TRANSPARENT background. No ground, no grass,
NO cast shadows, no text, no numbers, no labels, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE animal. Each cell holds exactly ONE item, centred in its cell, with at least 24 px of
empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell. Every item is ONE
single connected shape (no loose floating bits). All six items of a row are drawn at exactly the SAME SCALE, so the parts fit the body
like a jointed paper puppet. Strict SIDE VIEW; the animal faces RIGHT in every cell. 18 items in total, nothing else.

Columns of a QUADRUPED row (left to right):
1. BODY ONLY: the torso alone, horizontal, chest to the right: NO head, NO neck, NO legs, NO tail. Where the neck, legs and tail would
   attach, the fur or skin simply continues as a smooth rounded surface (like a plush toy part: no cut surface, no holes, no bones).
2. HEAD WITH NECK ONLY: the head looking right with a calm friendly face; ears, horns or antlers belong to this part. The neck ends in a
   smooth rounded stub at the LOWER LEFT (the pivot; it will be hidden under the body).
3. ONE FRONT LEG ONLY: a single front leg standing vertically, rounded shoulder end (the pivot) at the TOP, foot or hoof at the bottom.
4. ONE HIND LEG ONLY: a single hind leg standing vertically with its natural slight bend, rounded thigh end (the pivot) at the TOP,
   foot or hoof at the bottom.
5. TAIL ONLY: the tail alone, its root (the pivot) at the UPPER RIGHT end, the tail hanging down toward the lower left.
6. RESTING POSE: the COMPLETE animal in one piece, lying on its belly with the legs folded under the body, head up, calm, facing
   right, at the same scale as the parts (unless the row text gives a special resting pose).

Columns of a BIRD row (left to right):
1. BODY ONLY: the torso alone with the wing FOLDED and painted on it, chest to the right: NO head, NO neck, NO legs, NO long tail
   feathers.
2. HEAD WITH NECK ONLY: the head looking right, beak pointing right; the neck ends in a smooth rounded stub at the LOWER LEFT (pivot).
3. ONE LEG ONLY: a single leg standing vertically, upper end (the pivot) at the TOP, foot at the bottom with the toes pointing right.
4. OPEN WING ONLY: one wing spread upward with the feathers fanned; the shoulder joint (the pivot) is a small rounded stub at the
   LOWER RIGHT end of the part.
5. TAIL FEATHERS ONLY: the tail alone, its root (the pivot) at the RIGHT end, feathers pointing left.
6. RESTING POSE: the COMPLETE bird in one piece, sitting on the ground with the legs tucked under the body, neck drawn in, wings
   folded, facing right, at the same scale as the parts.

ROW 1 (QUADRUPED): a LYNX: tawny spotted wild cat, black ear tufts, fluffy cheek ruff, long legs, big paws, very short black-tipped bobtail, friendly face.
ROW 2 (QUADRUPED): a FENNEC FOX: tiny cream-sand fox with enormous upright ears, small pointed face, big dark eyes, bushy black-tipped tail.
ROW 3 (QUADRUPED): a RED SQUIRREL: small russet-red squirrel, white belly, tufted ears, very big bushy curled tail.
```

### HY10: yaban tavşanı, kirpi, armadillo (saydam, 3 satır × 6 parça)

Türler: yaban tavşanı (`tavsan`, dört ayaklı, oyunda 26 px), kirpi (`kirpi`, dört ayaklı, oyunda 20 px), armadillo (`armadillo`, dört ayaklı, oyunda 26 px).
Ekler: `U06.png`, `www/gorsel/ulke-PE-2.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1. satır `hayvan-tavsan-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 2. satır `hayvan-kirpi-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 3. satır `hayvan-armadillo-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, big friendly eyes, clean dark outline of even weight, one soft light from the UPPER LEFT.
Original art only: do not copy any existing game's, film's or brand's characters. The attached pictures are style references only
(they are squashed into squares; do not copy their objects).

Sheet HY10: ANIMAL SPRITE PARTS for cut-out animation in a cute children's video game (2D illustrated sprite art). The game
stacks these parts and rotates them by code so the animal walks, grazes and looks around. TRANSPARENT background. No ground, no grass,
NO cast shadows, no text, no numbers, no labels, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE animal. Each cell holds exactly ONE item, centred in its cell, with at least 24 px of
empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell. Every item is ONE
single connected shape (no loose floating bits). All six items of a row are drawn at exactly the SAME SCALE, so the parts fit the body
like a jointed paper puppet. Strict SIDE VIEW; the animal faces RIGHT in every cell. 18 items in total, nothing else.

Columns of a QUADRUPED row (left to right):
1. BODY ONLY: the torso alone, horizontal, chest to the right: NO head, NO neck, NO legs, NO tail. Where the neck, legs and tail would
   attach, the fur or skin simply continues as a smooth rounded surface (like a plush toy part: no cut surface, no holes, no bones).
2. HEAD WITH NECK ONLY: the head looking right with a calm friendly face; ears, horns or antlers belong to this part. The neck ends in a
   smooth rounded stub at the LOWER LEFT (the pivot; it will be hidden under the body).
3. ONE FRONT LEG ONLY: a single front leg standing vertically, rounded shoulder end (the pivot) at the TOP, foot or hoof at the bottom.
4. ONE HIND LEG ONLY: a single hind leg standing vertically with its natural slight bend, rounded thigh end (the pivot) at the TOP,
   foot or hoof at the bottom.
5. TAIL ONLY: the tail alone, its root (the pivot) at the UPPER RIGHT end, the tail hanging down toward the lower left.
6. RESTING POSE: the COMPLETE animal in one piece, lying on its belly with the legs folded under the body, head up, calm, facing
   right, at the same scale as the parts (unless the row text gives a special resting pose).

Columns of a BIRD row (left to right):
1. BODY ONLY: the torso alone with the wing FOLDED and painted on it, chest to the right: NO head, NO neck, NO legs, NO long tail
   feathers.
2. HEAD WITH NECK ONLY: the head looking right, beak pointing right; the neck ends in a smooth rounded stub at the LOWER LEFT (pivot).
3. ONE LEG ONLY: a single leg standing vertically, upper end (the pivot) at the TOP, foot at the bottom with the toes pointing right.
4. OPEN WING ONLY: one wing spread upward with the feathers fanned; the shoulder joint (the pivot) is a small rounded stub at the
   LOWER RIGHT end of the part.
5. TAIL FEATHERS ONLY: the tail alone, its root (the pivot) at the RIGHT end, feathers pointing left.
6. RESTING POSE: the COMPLETE bird in one piece, sitting on the ground with the legs tucked under the body, neck drawn in, wings
   folded, facing right, at the same scale as the parts.

ROW 1 (QUADRUPED): a HARE / RABBIT: grey-brown rabbit, long upright ears, white belly, strong long hind legs, round white fluffy tail.
ROW 2 (QUADRUPED): a HEDGEHOG: small round hedgehog, brown spiky back, cream face and belly, pointed nose, tiny legs, tiny tail (RESTING pose: rolled into a spiky ball with only the nose peeking out).
ROW 3 (QUADRUPED): a THREE-BANDED ARMADILLO: small armadillo with a sandy-brown banded shell, pointed snout, small ears, short legs, short armoured tail (RESTING pose: rolled into a neat armoured ball).
```

### HY11: kara kaplumbağası, çayır köpeği, kaz (saydam, 3 satır × 6 parça)

Türler: kara kaplumbağası (`kaplumbaga`, dört ayaklı, oyunda 26 px), çayır köpeği (`cayir-kopegi`, dört ayaklı, oyunda 29 px), kaz (`kaz`, kuş, oyunda 52 px).
Ekler: `U06.png`, `www/gorsel/ulke-PE-2.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1. satır `hayvan-kaplumbaga-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 2. satır `hayvan-cayir-kopegi-{govde,bas,on-bacak,arka-bacak,kuyruk,yatan}`; 3. satır `hayvan-kaz-{govde,bas,bacak,kanat,kuyruk,yatan}`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, big friendly eyes, clean dark outline of even weight, one soft light from the UPPER LEFT.
Original art only: do not copy any existing game's, film's or brand's characters. The attached pictures are style references only
(they are squashed into squares; do not copy their objects).

Sheet HY11: ANIMAL SPRITE PARTS for cut-out animation in a cute children's video game (2D illustrated sprite art). The game
stacks these parts and rotates them by code so the animal walks, grazes and looks around. TRANSPARENT background. No ground, no grass,
NO cast shadows, no text, no numbers, no labels, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE animal. Each cell holds exactly ONE item, centred in its cell, with at least 24 px of
empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell. Every item is ONE
single connected shape (no loose floating bits). All six items of a row are drawn at exactly the SAME SCALE, so the parts fit the body
like a jointed paper puppet. Strict SIDE VIEW; the animal faces RIGHT in every cell. 18 items in total, nothing else.

Columns of a QUADRUPED row (left to right):
1. BODY ONLY: the torso alone, horizontal, chest to the right: NO head, NO neck, NO legs, NO tail. Where the neck, legs and tail would
   attach, the fur or skin simply continues as a smooth rounded surface (like a plush toy part: no cut surface, no holes, no bones).
2. HEAD WITH NECK ONLY: the head looking right with a calm friendly face; ears, horns or antlers belong to this part. The neck ends in a
   smooth rounded stub at the LOWER LEFT (the pivot; it will be hidden under the body).
3. ONE FRONT LEG ONLY: a single front leg standing vertically, rounded shoulder end (the pivot) at the TOP, foot or hoof at the bottom.
4. ONE HIND LEG ONLY: a single hind leg standing vertically with its natural slight bend, rounded thigh end (the pivot) at the TOP,
   foot or hoof at the bottom.
5. TAIL ONLY: the tail alone, its root (the pivot) at the UPPER RIGHT end, the tail hanging down toward the lower left.
6. RESTING POSE: the COMPLETE animal in one piece, lying on its belly with the legs folded under the body, head up, calm, facing
   right, at the same scale as the parts (unless the row text gives a special resting pose).

Columns of a BIRD row (left to right):
1. BODY ONLY: the torso alone with the wing FOLDED and painted on it, chest to the right: NO head, NO neck, NO legs, NO long tail
   feathers.
2. HEAD WITH NECK ONLY: the head looking right, beak pointing right; the neck ends in a smooth rounded stub at the LOWER LEFT (pivot).
3. ONE LEG ONLY: a single leg standing vertically, upper end (the pivot) at the TOP, foot at the bottom with the toes pointing right.
4. OPEN WING ONLY: one wing spread upward with the feathers fanned; the shoulder joint (the pivot) is a small rounded stub at the
   LOWER RIGHT end of the part.
5. TAIL FEATHERS ONLY: the tail alone, its root (the pivot) at the RIGHT end, feathers pointing left.
6. RESTING POSE: the COMPLETE bird in one piece, sitting on the ground with the legs tucked under the body, neck drawn in, wings
   folded, facing right, at the same scale as the parts.

ROW 1 (QUADRUPED): a TORTOISE: domed dark shell with yellow star-ray pattern, scaly yellow-brown stubby legs, small head on a short wrinkly neck, tiny tail (RESTING pose: head and legs pulled into the shell).
ROW 2 (QUADRUPED): a PRAIRIE DOG: chubby sandy-tan ground squirrel, small round ears, short legs, short black-tipped tail (RESTING pose: sitting upright on its hind legs, alert, front paws held to the chest).
ROW 3 (BIRD): a GOOSE: plump white farm goose, long white neck, orange beak, orange webbed feet.
```

### HY12: horoz, ördek, kınalı keklik (saydam, 3 satır × 6 parça)

Türler: horoz (`horoz`, kuş, oyunda 39 px), ördek (`ordek`, kuş, oyunda 35 px), kınalı keklik (`keklik`, kuş, oyunda 29 px).
Ekler: `U06.png`, `www/gorsel/ulke-PE-2.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1. satır `hayvan-horoz-{govde,bas,bacak,kanat,kuyruk,yatan}`; 2. satır `hayvan-ordek-{govde,bas,bacak,kanat,kuyruk,yatan}`; 3. satır `hayvan-keklik-{govde,bas,bacak,kanat,kuyruk,yatan}`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, big friendly eyes, clean dark outline of even weight, one soft light from the UPPER LEFT.
Original art only: do not copy any existing game's, film's or brand's characters. The attached pictures are style references only
(they are squashed into squares; do not copy their objects).

Sheet HY12: ANIMAL SPRITE PARTS for cut-out animation in a cute children's video game (2D illustrated sprite art). The game
stacks these parts and rotates them by code so the animal walks, grazes and looks around. TRANSPARENT background. No ground, no grass,
NO cast shadows, no text, no numbers, no labels, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE animal. Each cell holds exactly ONE item, centred in its cell, with at least 24 px of
empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell. Every item is ONE
single connected shape (no loose floating bits). All six items of a row are drawn at exactly the SAME SCALE, so the parts fit the body
like a jointed paper puppet. Strict SIDE VIEW; the animal faces RIGHT in every cell. 18 items in total, nothing else.

Columns of a QUADRUPED row (left to right):
1. BODY ONLY: the torso alone, horizontal, chest to the right: NO head, NO neck, NO legs, NO tail. Where the neck, legs and tail would
   attach, the fur or skin simply continues as a smooth rounded surface (like a plush toy part: no cut surface, no holes, no bones).
2. HEAD WITH NECK ONLY: the head looking right with a calm friendly face; ears, horns or antlers belong to this part. The neck ends in a
   smooth rounded stub at the LOWER LEFT (the pivot; it will be hidden under the body).
3. ONE FRONT LEG ONLY: a single front leg standing vertically, rounded shoulder end (the pivot) at the TOP, foot or hoof at the bottom.
4. ONE HIND LEG ONLY: a single hind leg standing vertically with its natural slight bend, rounded thigh end (the pivot) at the TOP,
   foot or hoof at the bottom.
5. TAIL ONLY: the tail alone, its root (the pivot) at the UPPER RIGHT end, the tail hanging down toward the lower left.
6. RESTING POSE: the COMPLETE animal in one piece, lying on its belly with the legs folded under the body, head up, calm, facing
   right, at the same scale as the parts (unless the row text gives a special resting pose).

Columns of a BIRD row (left to right):
1. BODY ONLY: the torso alone with the wing FOLDED and painted on it, chest to the right: NO head, NO neck, NO legs, NO long tail
   feathers.
2. HEAD WITH NECK ONLY: the head looking right, beak pointing right; the neck ends in a smooth rounded stub at the LOWER LEFT (pivot).
3. ONE LEG ONLY: a single leg standing vertically, upper end (the pivot) at the TOP, foot at the bottom with the toes pointing right.
4. OPEN WING ONLY: one wing spread upward with the feathers fanned; the shoulder joint (the pivot) is a small rounded stub at the
   LOWER RIGHT end of the part.
5. TAIL FEATHERS ONLY: the tail alone, its root (the pivot) at the RIGHT end, feathers pointing left.
6. RESTING POSE: the COMPLETE bird in one piece, sitting on the ground with the legs tucked under the body, neck drawn in, wings
   folded, facing right, at the same scale as the parts.

ROW 1 (BIRD): a ROOSTER: proud rooster, red comb and wattles, golden-orange neck feathers, dark green-black arched tail plumes, yellow legs.
ROW 2 (BIRD): a DUCK: white farm duck, flat yellow-orange bill, orange webbed feet, small curled tail feathers.
ROW 3 (BIRD): a CHUKAR PARTRIDGE: plump grey-tan partridge, black band through the eye and around a cream throat, bold black bars on the flanks, red beak and red legs.
```

### HY13: altın sülün, saksağan, sığır balıkçılı (saydam, 3 satır × 6 parça)

Türler: altın sülün (`sulun`, kuş, oyunda 37 px), saksağan (`saksagan`, kuş, oyunda 26 px), sığır balıkçılı (`balikcil`, kuş, oyunda 39 px).
Ekler: `U06.png`, `www/gorsel/ulke-PE-2.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1. satır `hayvan-sulun-{govde,bas,bacak,kanat,kuyruk,yatan}`; 2. satır `hayvan-saksagan-{govde,bas,bacak,kanat,kuyruk,yatan}`; 3. satır `hayvan-balikcil-{govde,bas,bacak,kanat,kuyruk,yatan}`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, big friendly eyes, clean dark outline of even weight, one soft light from the UPPER LEFT.
Original art only: do not copy any existing game's, film's or brand's characters. The attached pictures are style references only
(they are squashed into squares; do not copy their objects).

Sheet HY13: ANIMAL SPRITE PARTS for cut-out animation in a cute children's video game (2D illustrated sprite art). The game
stacks these parts and rotates them by code so the animal walks, grazes and looks around. TRANSPARENT background. No ground, no grass,
NO cast shadows, no text, no numbers, no labels, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE animal. Each cell holds exactly ONE item, centred in its cell, with at least 24 px of
empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell. Every item is ONE
single connected shape (no loose floating bits). All six items of a row are drawn at exactly the SAME SCALE, so the parts fit the body
like a jointed paper puppet. Strict SIDE VIEW; the animal faces RIGHT in every cell. 18 items in total, nothing else.

Columns of a QUADRUPED row (left to right):
1. BODY ONLY: the torso alone, horizontal, chest to the right: NO head, NO neck, NO legs, NO tail. Where the neck, legs and tail would
   attach, the fur or skin simply continues as a smooth rounded surface (like a plush toy part: no cut surface, no holes, no bones).
2. HEAD WITH NECK ONLY: the head looking right with a calm friendly face; ears, horns or antlers belong to this part. The neck ends in a
   smooth rounded stub at the LOWER LEFT (the pivot; it will be hidden under the body).
3. ONE FRONT LEG ONLY: a single front leg standing vertically, rounded shoulder end (the pivot) at the TOP, foot or hoof at the bottom.
4. ONE HIND LEG ONLY: a single hind leg standing vertically with its natural slight bend, rounded thigh end (the pivot) at the TOP,
   foot or hoof at the bottom.
5. TAIL ONLY: the tail alone, its root (the pivot) at the UPPER RIGHT end, the tail hanging down toward the lower left.
6. RESTING POSE: the COMPLETE animal in one piece, lying on its belly with the legs folded under the body, head up, calm, facing
   right, at the same scale as the parts (unless the row text gives a special resting pose).

Columns of a BIRD row (left to right):
1. BODY ONLY: the torso alone with the wing FOLDED and painted on it, chest to the right: NO head, NO neck, NO legs, NO long tail
   feathers.
2. HEAD WITH NECK ONLY: the head looking right, beak pointing right; the neck ends in a smooth rounded stub at the LOWER LEFT (pivot).
3. ONE LEG ONLY: a single leg standing vertically, upper end (the pivot) at the TOP, foot at the bottom with the toes pointing right.
4. OPEN WING ONLY: one wing spread upward with the feathers fanned; the shoulder joint (the pivot) is a small rounded stub at the
   LOWER RIGHT end of the part.
5. TAIL FEATHERS ONLY: the tail alone, its root (the pivot) at the RIGHT end, feathers pointing left.
6. RESTING POSE: the COMPLETE bird in one piece, sitting on the ground with the legs tucked under the body, neck drawn in, wings
   folded, facing right, at the same scale as the parts.

ROW 1 (BIRD): a GOLDEN PHEASANT: golden-yellow crest, orange-and-black barred cape, bright red body, very long brown barred tail (TAIL part: the long tail feathers).
ROW 2 (BIRD): a MAGPIE: black and white bird with glossy blue-green wings, long dark wedge tail, black beak and legs.
ROW 3 (BIRD): a CATTLE EGRET: small slim white heron, soft orange-buff tint on the crown and chest, yellow beak, yellowish legs.
```

### HY14: gri taçlı turna, gri papağan, And kaya horozu (saydam, 3 satır × 6 parça)

Türler: gri taçlı turna (`tacli-turna`, kuş, oyunda 60 px), gri papağan (`gri-papagan`, kuş, oyunda 31 px), And kaya horozu (`kaya-horozu`, kuş, oyunda 29 px).
Ekler: `U06.png`, `www/gorsel/ulke-PE-2.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1. satır `hayvan-tacli-turna-{govde,bas,bacak,kanat,kuyruk,yatan}`; 2. satır `hayvan-gri-papagan-{govde,bas,bacak,kanat,kuyruk,yatan}`; 3. satır `hayvan-kaya-horozu-{govde,bas,bacak,kanat,kuyruk,yatan}`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, big friendly eyes, clean dark outline of even weight, one soft light from the UPPER LEFT.
Original art only: do not copy any existing game's, film's or brand's characters. The attached pictures are style references only
(they are squashed into squares; do not copy their objects).

Sheet HY14: ANIMAL SPRITE PARTS for cut-out animation in a cute children's video game (2D illustrated sprite art). The game
stacks these parts and rotates them by code so the animal walks, grazes and looks around. TRANSPARENT background. No ground, no grass,
NO cast shadows, no text, no numbers, no labels, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell
256 px wide and 341 px tall). Each ROW is ONE animal. Each cell holds exactly ONE item, centred in its cell, with at least 24 px of
empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell. Every item is ONE
single connected shape (no loose floating bits). All six items of a row are drawn at exactly the SAME SCALE, so the parts fit the body
like a jointed paper puppet. Strict SIDE VIEW; the animal faces RIGHT in every cell. 18 items in total, nothing else.

Columns of a QUADRUPED row (left to right):
1. BODY ONLY: the torso alone, horizontal, chest to the right: NO head, NO neck, NO legs, NO tail. Where the neck, legs and tail would
   attach, the fur or skin simply continues as a smooth rounded surface (like a plush toy part: no cut surface, no holes, no bones).
2. HEAD WITH NECK ONLY: the head looking right with a calm friendly face; ears, horns or antlers belong to this part. The neck ends in a
   smooth rounded stub at the LOWER LEFT (the pivot; it will be hidden under the body).
3. ONE FRONT LEG ONLY: a single front leg standing vertically, rounded shoulder end (the pivot) at the TOP, foot or hoof at the bottom.
4. ONE HIND LEG ONLY: a single hind leg standing vertically with its natural slight bend, rounded thigh end (the pivot) at the TOP,
   foot or hoof at the bottom.
5. TAIL ONLY: the tail alone, its root (the pivot) at the UPPER RIGHT end, the tail hanging down toward the lower left.
6. RESTING POSE: the COMPLETE animal in one piece, lying on its belly with the legs folded under the body, head up, calm, facing
   right, at the same scale as the parts (unless the row text gives a special resting pose).

Columns of a BIRD row (left to right):
1. BODY ONLY: the torso alone with the wing FOLDED and painted on it, chest to the right: NO head, NO neck, NO legs, NO long tail
   feathers.
2. HEAD WITH NECK ONLY: the head looking right, beak pointing right; the neck ends in a smooth rounded stub at the LOWER LEFT (pivot).
3. ONE LEG ONLY: a single leg standing vertically, upper end (the pivot) at the TOP, foot at the bottom with the toes pointing right.
4. OPEN WING ONLY: one wing spread upward with the feathers fanned; the shoulder joint (the pivot) is a small rounded stub at the
   LOWER RIGHT end of the part.
5. TAIL FEATHERS ONLY: the tail alone, its root (the pivot) at the RIGHT end, feathers pointing left.
6. RESTING POSE: the COMPLETE bird in one piece, sitting on the ground with the legs tucked under the body, neck drawn in, wings
   folded, facing right, at the same scale as the parts.

ROW 1 (BIRD): a GREY CROWNED CRANE: grey body, white and maroon wings, stiff golden straw-like crown, black and white face with a small red throat pouch, long dark legs.
ROW 2 (BIRD): an AFRICAN GREY PARROT: scalloped silver-grey parrot, white face patch, black curved beak, short bright red tail.
ROW 3 (BIRD): an ANDEAN COCK-OF-THE-ROCK: brilliant orange-red bird with a big rounded fan crest covering the beak, black wings and tail with pale grey inner wing feathers.
```
