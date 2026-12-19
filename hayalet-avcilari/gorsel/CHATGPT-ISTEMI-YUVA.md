# Hayalet Avcıları: Dünya Turu hayalet yuvaları için ChatGPT istem paketi (YV01–YV17)

Hazırlandı: 1 Aralık 2026. Kullanıcının isteği: *"Hayaletlerin çıktığı mekanları her ülkeye özel olarak çeşitlendir, 4'er adet olacak
şekilde, GPT ile; bana sormadan istediğin şekilde yapabilirsin."*

Tasarım, ülke başına 4 yuva listesi ve gerekçe: `gorsel/YUVA-SARTNAME.md`. Bu dosya yalnız paftaların istemlerini taşır.

## Kurallar

- Bütün yuva görselleri ChatGPT'den gelir; Claude çizmez, yalnız paftayı keser.
- Pafta 1536 × 1024, saydam. **4 sütun × 3 satır** (hücre 384 × 341 px). Her satır bir ülke, her hücre o ülkenin bir yuvası (17 pafta ×
  3 ülke × 4 yuva = 204 resim). Satırlar üstten alta ülke sırasıdır; sütunlar soldan sağa 1–4.
- Bakış üstten 3/4 (izometrik-üst), mevcut `www/gorsel/yuva-*.webp` resimleriyle aynı ölçek ve stil. Hayaletin çıktığı karanlık
  **ağız** hücrenin ALT ortasına, oyuncuya doğru bakar. Gölge, geniş zemin, yazı, işaret yok.
- İçerik kuralı: dinî yapı, gerçek mezar ya da türbe, kutsal mekan, bayrak, yazı, logo, gerçek kişi, kültürü küçümseyen klişe YOK.
  Yalnız mimari, doğa ve günlük yaşam öğeleri (terk edilmiş kulübe, değirmen, kuyu, maden ağzı, ağaç kovuğu, mağara…).
- Codex bazı sözcükleri işlev tarifi sanıp reddedebilir; istemlerde yalnız "2D illustrated sprite art for a cute children's video
  game" dili kullanılır.

## Üretim (bulut, Codex)

```
CODEX_ISTEM=CHATGPT-ISTEMI-YUVA.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamyuva \
  python3 araclar/codex_gorsel.py YV01 YV02
```

Ham paftalar `gorsel/hamyuva/<KOD>.png` olarak durur. Codex aynı anda tek istek alır: paftalar sırayla üretilir.

## Kesim

`python3 araclar/gorsel_kes.py --ek YV01` (tablo: `YUVA_PAFTALAR`). Hücre 384 × 341 px; soluk pikseller ve küçük kırıntılar silinir,
resim kırpılır ve **uzun kenarı 256 px'e** küçültülür (mevcut `yuva-*.webp` ile aynı). Çıktı `www/gorsel/yuva-<kod küçük>-<1..4>.webp`.
Hücrede pafta çizgisine değen ya da boş resim varsa kesim durur; pafta yeniden ürettirilir.

## Paftalar

### YV01: Türkiye, Ukrayna, Polonya (saydam, 3 satır × 4 yuva)

Satır 1, Türkiye (TR): 1. Taş değirmen harabesi; 2. Peri bacası mağara evi; 3. Zeytin ağacı kovuğu; 4. Yayla ahşap kulübesi.
Satır 2, Ukrayna (UA): 1. Saman çatılı kulübe; 2. Ahşap yel değirmeni; 3. Kiler tümseği; 4. Meşe kovuğu.
Satır 3, Polonya (PL): 1. Orman avcı kulübesi; 2. Tuz madeni ağzı; 3. Dev kütük kovuğu; 4. Çatılı taş kuyu.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-TR-1.webp`, `www/gorsel/ulke-UA-1.webp`, `www/gorsel/ulke-PL-1.webp`.
Kesim: 1. satır `yuva-tr-{1,2,3,4}`; 2. satır `yuva-ua-{1,2,3,4}`; 3. satır `yuva-pl-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV01: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (Türkiye), left to right:
   1. a ruined old stone windmill tower with broken wooden sails, a small wooden door hanging open.
   2. a tall cone-shaped soft rock pillar with a carved cave-room doorway and one tiny round window, mushroom-cap boulder on top.
   3. a very old twisted olive tree with silver-green leaves and a big dark hollow in its trunk.
   4. an abandoned small mountain-pasture wooden hut with a sagging plank roof and a crooked dark doorway.
ROW 2 (Ukrayna), left to right:
   1. an abandoned whitewashed clay hut with a shaggy thatched roof, small window and a dark low doorway.
   2. an old wooden post windmill with torn sails and a small dark door in its base.
   3. a grassy earth mound root-cellar with a slanted pair of old wooden hatch doors standing open on darkness.
   4. a huge old oak tree with a big dark hollow, a few fallen sunflower heads at its roots.
ROW 3 (Polonya), left to right:
   1. a leaning old log hunting lodge deep in the forest with a moss-covered shingle roof and a dark doorway.
   2. a timber-framed old salt-mine entrance cut into a pale hillside with a rusty small mine cart in front.
   3. a giant hollow old tree stump with mushrooms, ferns and a dark opening at the bottom.
   4. an old round stone well with a small wooden shingle roof and a dark well mouth.
```

### YV02: Almanya, Birleşik Krallık, Fransa (saydam, 3 satır × 4 yuva)

Satır 1, Almanya (DE): 1. Yarı ahşap ahır; 2. Su değirmeni; 3. Kara Orman kütüğü; 4. Maden galerisi ağzı.
Satır 2, Birleşik Krallık (GB): 1. Çoban taş kulübesi; 2. Kireç fırını kemeri; 3. Meşe kovuğu; 4. Maden makine dairesi.
Satır 3, Fransa (FR): 1. Güvercinlik kulesi; 2. Şarap mahzeni girişi; 3. Taş kuru-duvar kulübe; 4. Kestane kovuğu.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-DE-1.webp`, `www/gorsel/ulke-GB-1.webp`, `www/gorsel/ulke-FR-1.webp`.
Kesim: 1. satır `yuva-de-{1,2,3,4}`; 2. satır `yuva-gb-{1,2,3,4}`; 3. satır `yuva-fr-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV02: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (Almanya), left to right:
   1. a crooked half-timbered barn with a sagging roof and big double doors ajar on darkness.
   2. an old wooden water mill with a mossy waterwheel and a dark door in the stone base.
   3. a mossy giant fir stump among toadstools with a dark arched hollow at the bottom.
   4. a small wooden-framed mine tunnel mouth in a rocky hillside with a lantern hook and rails.
ROW 2 (Birleşik Krallık), left to right:
   1. a low dry-stone shepherd bothy with a turf-covered roof and a dark doorway.
   2. a mossy old stone lime-kiln with a round arched dark opening at its base, grassy bank behind.
   3. a gnarled ancient English oak with a big dark hollow and ivy.
   4. a ruined stone engine house of an old tin mine with a tall chimney stack and a dark arched doorway.
ROW 3 (Fransa), left to right:
   1. a round ruined stone dovecote tower with a cracked tile roof and a dark low arched doorway.
   2. a stone arched cellar entrance dug into a vineyard hillside with an old wooden door ajar and a few barrels.
   3. a dry-stone beehive-shaped field hut with a small dark doorway.
   4. a thick old chestnut tree with a dark hollow, spiky green husks on the ground.
```

### YV03: İtalya, İspanya, Fas (saydam, 3 satır × 4 yuva)

Satır 1, İtalya (IT): 1. Trullo taş kulübe; 2. Kayıkhane; 3. Mermer ocağı ağzı; 4. Taş ekmek fırını.
Satır 2, İspanya (ES): 1. Tepe mağara evi; 2. Beyaz yel değirmeni; 3. Mantar meşesi kovuğu; 4. Taş sarnıç.
Satır 3, Fas (MA): 1. Kerpiç kale kulesi; 2. Argan ağacı kovuğu; 3. Çöl taş kuyusu; 4. Çömlek fırını.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-IT-1.webp`, `www/gorsel/ulke-ES-1.webp`, `www/gorsel/ulke-MA-1.webp`.
Kesim: 1. satır `yuva-it-{1,2,3,4}`; 2. satır `yuva-es-{1,2,3,4}`; 3. satır `yuva-ma-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV03: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (İtalya), left to right:
   1. a round whitewashed stone hut with a grey cone-shaped stone roof and a small dark arched door.
   2. an old canal boathouse with peeling plaster, an arched dark water-gate opening and a tied-up wooden rowboat.
   3. a pale marble quarry cave mouth with cut block steps, a rusty pulley beam and a dark tunnel.
   4. an old domed outdoor stone bread oven hut with a soot-black dark mouth and a small chimney.
ROW 2 (İspanya), left to right:
   1. a whitewashed cave house dug into an orange hillside with one round chimney, a small window and a dark doorway.
   2. a round whitewashed windmill tower with a conical roof, bare sail frames and a dark door.
   3. a cork oak with red-brown stripped bark and a big dark hollow.
   4. a low old stone water cistern with a rounded vault, stone steps going down into a dark opening.
ROW 3 (Fas), left to right:
   1. a crumbling rammed-earth tower with zigzag patterns near the top and a dark arched gateway.
   2. a low wide thorny argan tree with a hollow in its twisted trunk.
   3. an old round stone well with a wooden beam and a rope, dark mouth.
   4. a round clay pottery kiln mound with a dark stoking mouth and a few clay pots stacked beside it.
```

### YV04: Cezayir, Fildişi Sahili, Gana (saydam, 3 satır × 4 yuva)

Satır 1, Cezayir (DZ): 1. Kerpiç çöl evi; 2. Kaya kemeri mağarası; 3. Vaha kuyusu; 4. Hurma kütüğü kovuğu.
Satır 2, Fildişi Sahili (CI): 1. Yuvarlak kerpiç kulübe; 2. Dev kök ağacı kovuğu; 3. Kakao kurutma kulübesi; 4. Kazıklı lagün kulübesi.
Satır 3, Gana (GH): 1. Baobab kovuğu; 2. Çinko çatılı kerpiç ev; 3. Kano barınağı; 4. El kazısı maden kuyusu.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-DZ-1.webp`, `www/gorsel/ulke-CI-1.webp`, `www/gorsel/ulke-GH-1.webp`.
Kesim: 1. satır `yuva-dz-{1,2,3,4}`; 2. satır `yuva-ci-{1,2,3,4}`; 3. satır `yuva-gh-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV04: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (Cezayir), left to right:
   1. a sand-coloured flat-roofed mud-brick desert house with a small dark doorway half drifted by sand.
   2. a rock arch formation of orange sandstone with a dark cave under it.
   3. a small oasis well with a palm-frond canopy and a dark shaft.
   4. a fallen thick hollow date-palm trunk lying on the sand with a dark opening at one end.
ROW 2 (Fildişi Sahili), left to right:
   1. a round mud-wall hut with a cone-shaped thatched roof and a dark doorway.
   2. a giant rainforest tree with wide buttress roots forming a dark hollow.
   3. a small open-sided wooden shed with a tin roof, cocoa pods heaped, dark back opening.
   4. a wooden fisherman shack on stilts over shallow lagoon water with a dark doorway and a ladder.
ROW 3 (Gana), left to right:
   1. a fat baobab tree with a big dark hollow in its swollen trunk.
   2. a small mud house with a rusty corrugated roof and a dark doorway.
   3. a palm-leaf canoe shed on the beach with an old wooden canoe and a dark opening.
   4. a hand-dug mine shaft with a wooden windlass frame and a dark pit.
```

### YV05: Nijerya, Kongo DC, Angola (saydam, 3 satır × 4 yuva)

Satır 1, Nijerya (NG): 1. Kil tahıl ambarı; 2. Iroko ağacı kovuğu; 3. Kazıklı su evi; 4. Granit kaya sığınağı.
Satır 2, Kongo DC (CD): 1. Rafya çatılı kulübe; 2. Yağmur ormanı ağacı kovuğu; 3. Ağaç üstü gözetleme evi; 4. Nehir mağarası.
Satır 3, Angola (AO): 1. Baobab kovuğu; 2. Eski fener kulesi; 3. Kıyı kaya kemeri; 4. Kahve deposu.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-NG-1.webp`, `www/gorsel/ulke-CD-1.webp`, `www/gorsel/ulke-AO-1.webp`.
Kesim: 1. satır `yuva-ng-{1,2,3,4}`; 2. satır `yuva-cd-{1,2,3,4}`; 3. satır `yuva-ao-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV05: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (Nijerya), left to right:
   1. a tall pot-shaped clay granary with a small thatched lid-roof and a dark round opening.
   2. a huge iroko tree with big roots and a dark hollow.
   3. a rickety wooden shack on tall stilts above water with plank walkways and a dark doorway.
   4. a pile of huge round granite boulders forming a dark cave gap beneath.
ROW 2 (Kongo DC), left to right:
   1. a small hut with a thick raffia-thatched roof and a dark door.
   2. a gigantic jungle tree with hanging vines and a dark hollow.
   3. a small plank hut up in the fork of a tree on a ladder trunk, dark doorway.
   4. a mossy rock cave mouth at the edge of a brown river with ferns.
ROW 3 (Angola), left to right:
   1. a huge baobab tree with a wide dark hollow.
   2. a toppled-looking old striped lighthouse with a dark door at its base and cracked lantern room.
   3. a natural red cliff rock arch by the sea with a dark cave beneath.
   4. an abandoned colonial-style coffee warehouse with a broken tin roof and big dark door.
```

### YV06: Güney Afrika, Mozambik, Madagaskar (saydam, 3 satır × 4 yuva)

Satır 1, Güney Afrika (ZA): 1. Maden kuyu kulesi; 2. Alınlıklı çiftlik ambarı; 3. Yuvarlak otlu kulübe; 4. Granit kaya mağarası.
Satır 2, Mozambik (MZ): 1. Batık dhow teknesi; 2. Palmiye çatılı kulübe; 3. Kaju ağacı kovuğu; 4. Kıyı mercan mağarası.
Satır 3, Madagaskar (MG): 1. Baobab kovuğu; 2. Tsingy kaya mağarası; 3. Kırmızı yayla evi; 4. Gezgin palmiyesi kulübesi.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-ZA-1.webp`, `www/gorsel/ulke-MZ-1.webp`, `www/gorsel/ulke-MG-1.webp`.
Kesim: 1. satır `yuva-za-{1,2,3,4}`; 2. satır `yuva-mz-{1,2,3,4}`; 3. satır `yuva-mg-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV06: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (Güney Afrika), left to right:
   1. an old gold-mine headframe tower with two big wheels over a dark shaft opening.
   2. a ruined whitewashed farm barn with a curly gable and a dark doorway.
   3. a round whitewashed hut with a shaggy thatched cone roof and dark low door.
   4. a tumble of big granite boulders with a dark cave gap.
ROW 2 (Mozambik), left to right:
   1. a wrecked wooden dhow with a curved prow and a torn sail beached on sand, its dark hull opening facing front.
   2. a small hut with a palm-leaf roof and a dark doorway among coconut palms.
   3. a wide cashew tree with a hollow dark trunk.
   4. a pale coral-rock cave opening on the shore with seaweed.
ROW 3 (Madagaskar), left to right:
   1. a bottle-shaped baobab with a dark hollow at its base.
   2. a cluster of sharp grey limestone needles with a dark cave opening between them.
   3. a tall narrow red-clay highland house with a steep thatched roof and a dark door.
   4. a small hut under a fan-shaped traveller palm with a dark doorway.
```

### YV07: Tanzanya, Uganda, Kenya (saydam, 3 satır × 4 yuva)

Satır 1, Tanzanya (TZ): 1. Kopje kaya mağarası; 2. Akasya kovuğu; 3. Mercan taşı harabe ev; 4. Sisal deposu.
Satır 2, Uganda (UG): 1. Papirüs kulübesi; 2. İncir ağacı kovuğu; 3. Çay deposu; 4. Şelale arkası mağara.
Satır 3, Kenya (KE): 1. Şemsiye akasya kovuğu; 2. Lav tüpü mağarası; 3. Eski tren istasyonu barakası; 4. Mercan kaya mağarası.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-TZ-1.webp`, `www/gorsel/ulke-UG-1.webp`, `www/gorsel/ulke-KE-1.webp`.
Kesim: 1. satır `yuva-tz-{1,2,3,4}`; 2. satır `yuva-ug-{1,2,3,4}`; 3. satır `yuva-ke-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV07: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (Tanzanya), left to right:
   1. a tower of stacked boulders (kopje) on the savanna with a dark cave gap.
   2. a flat-topped acacia tree with a hollow dark trunk.
   3. a ruined pale coral-stone house with a broken balcony and a dark doorway.
   4. an old plank shed filled with sisal rope bundles, big dark door.
ROW 2 (Uganda), left to right:
   1. a papyrus-reed hut on stilts at the swamp edge with a dark doorway.
   2. a strangler fig tree with a dark hollow between roots.
   3. a small plank tea-drying shed with a tin roof and a dark door among green tea bushes.
   4. a mossy cave mouth behind a thin waterfall.
ROW 3 (Kenya), left to right:
   1. an umbrella acacia with a big dark hollow trunk.
   2. a collapsed black lava-tube cave mouth with ferns hanging at its edge.
   3. a tiny old railway halt shed with a rusty tin roof and dark doorway.
   4. a sea-worn coral rock cave on the coast with pitted rock.
```

### YV08: Etiyopya, Sudan, Mısır (saydam, 3 satır × 4 yuva)

Satır 1, Etiyopya (ET): 1. Tukul kulübe; 2. Tüf kaya mağarası; 3. Kahve ormanı kovuğu; 4. Dağ taş ağılı.
Satır 2, Sudan (SD): 1. Kubbeli kerpiç ev; 2. Nil sandalı enkazı; 3. Çöl kaya sığınağı; 4. Kuru akasya kovuğu.
Satır 3, Mısır (EG): 1. Kerpiç güvercin kulesi; 2. Sakiye kuyusu; 3. Taş ocağı ağzı; 4. Nil kayık barınağı.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-ET-1.webp`, `www/gorsel/ulke-SD-1.webp`, `www/gorsel/ulke-EG-1.webp`.
Kesim: 1. satır `yuva-et-{1,2,3,4}`; 2. satır `yuva-sd-{1,2,3,4}`; 3. satır `yuva-eg-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV08: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (Etiyopya), left to right:
   1. a round stone hut with a tall pointed thatched roof and a dark doorway.
   2. a soft volcanic rock cliff with a rounded dark cave opening.
   3. a shade-forest tree with a dark hollow and red coffee cherries.
   4. a dry-stone mountain pen-hut with a low turf roof and a dark doorway.
ROW 2 (Sudan), left to right:
   1. a domed mud-brick house with a dark arched doorway.
   2. a wrecked wooden felucca boat with its mast broken, a dark hull opening facing front.
   3. a sandstone overhang rock shelter with a dark gap.
   4. a dry twisted acacia with a dark hollow trunk.
ROW 3 (Mısır), left to right:
   1. a mud-brick dovecote tower with rows of small dark holes and a dark doorway.
   2. an old ox-powered waterwheel (sakia) over a stone well with a dark shaft.
   3. a pale limestone quarry cave mouth with cut stone blocks.
   4. a reed-and-plank riverbank boat shed with a dark opening and a small old boat.
```

### YV09: Yemen, Suudi Arabistan, Filistin (saydam, 3 satır × 4 yuva)

Satır 1, Yemen (YE): 1. Kerpiç kule ev; 2. Taraça taş kulübe; 3. Ejder kanı ağacı kovuğu; 4. Kayalık sarnıç.
Satır 2, Suudi Arabistan (SA): 1. Necd kerpiç evi; 2. Hurma bahçesi kuyusu; 3. Volkanik kaya mağarası; 4. Mercan taşı kıyı evi.
Satır 3, Filistin (PS): 1. Taş tarla kulübesi; 2. Zeytin ağacı kovuğu; 3. Yamaç mağara evi; 4. Taş yağ değirmeni.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-YE-1.webp`, `www/gorsel/ulke-SA-1.webp`, `www/gorsel/ulke-PS-1.webp`.
Kesim: 1. satır `yuva-ye-{1,2,3,4}`; 2. satır `yuva-sa-{1,2,3,4}`; 3. satır `yuva-ps-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV09: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (Yemen), left to right:
   1. a tall narrow mud-brick tower house with white decorative bands, crumbling, with a dark doorway.
   2. a small stone hut on a terraced mountain slope with a flat roof and dark door.
   3. an umbrella-shaped dragon blood tree with a dark hollow in its trunk.
   4. a stone cistern with steps down into a dark opening on a rocky slope.
ROW 2 (Suudi Arabistan), left to right:
   1. a mud-brick house with triangular window cut-outs, a dark doorway and a cracked wall.
   2. a stone well with a palm-trunk beam and rope in a date palm grove, dark mouth.
   3. a black volcanic rock cave mouth on the desert floor.
   4. a ruined pale coral-stone coastal house with a wooden bay window and a dark door.
ROW 3 (Filistin), left to right:
   1. a small round dry-stone field hut with a dark doorway among terraces.
   2. a very old twisted olive tree with a big dark hollow.
   3. a cave dwelling in a rocky hillside with a stone-framed dark doorway.
   4. an old stone olive-press room with a big round millstone and a dark arched door.
```

### YV10: Irak, İran, Özbekistan (saydam, 3 satır × 4 yuva)

Satır 1, Irak (IQ): 1. Kamış bataklık evi; 2. Kerpiç köy evi; 3. Tuğla fırını; 4. Nehir su dolabı.
Satır 2, İran (IR): 1. Kanat kuyusu; 2. Rüzgâr kuleli ev; 3. Buz evi; 4. Konik kaya oyma ev.
Satır 3, Özbekistan (UZ): 1. Kerpiç kale kapısı; 2. Kubbeli sarnıç; 3. Yarım yurt; 4. Dut ağacı kovuğu.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-IQ-1.webp`, `www/gorsel/ulke-IR-1.webp`, `www/gorsel/ulke-UZ-1.webp`.
Kesim: 1. satır `yuva-iq-{1,2,3,4}`; 2. satır `yuva-ir-{1,2,3,4}`; 3. satır `yuva-uz-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV10: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (Irak), left to right:
   1. an arched house of bundled reeds with a dark open front, on a small island at a marsh edge.
   2. a mud-brick village house with a flat roof and a dark door.
   3. a large clay brick kiln mound with a dark arched firing mouth.
   4. a big old wooden riverside waterwheel (noria) beside a dark stone channel opening.
ROW 2 (İran), left to right:
   1. a mound-ringed qanat well shaft with a small wooden hoist and a dark shaft.
   2. a mud-brick house with a tall square wind-catcher tower and a dark doorway.
   3. a tall beehive-shaped clay ice-house dome with a dark low entrance.
   4. a cone-shaped rock pillar with a carved dark doorway and tiny windows.
ROW 3 (Özbekistan), left to right:
   1. a crumbling mud-brick fortress gate with a dark arched passage.
   2. a small domed brick water cistern with a dark arched entrance.
   3. a half-collapsed felt yurt with its wooden lattice frame showing and a dark door.
   4. an old mulberry tree with a big dark hollow.
```

### YV11: Afganistan, Pakistan, Hindistan (saydam, 3 satır × 4 yuva)

Satır 1, Afganistan (AF): 1. Kerpiç avlulu çiftlik; 2. Dağ çoban sığınağı; 3. Fıstık ağacı kovuğu; 4. Kaya oyma mağara ev.
Satır 2, Pakistan (PK): 1. Kerpiç köy evi; 2. Tuğla fırını; 3. Karakurum taş kulübesi; 4. Banyan ağacı kovuğu.
Satır 3, Hindistan (IN): 1. Basamaklı kuyu; 2. Çay deposu; 3. Kerala tekne barınağı; 4. Mango ağacı kovuğu.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-AF-1.webp`, `www/gorsel/ulke-PK-1.webp`, `www/gorsel/ulke-IN-1.webp`.
Kesim: 1. satır `yuva-af-{1,2,3,4}`; 2. satır `yuva-pk-{1,2,3,4}`; 3. satır `yuva-in-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV11: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (Afganistan), left to right:
   1. a mud-walled farm compound ruin with a dark gateway and a broken wall.
   2. a dry-stone shepherd shelter on a mountain slope with a dark doorway.
   3. a pistachio tree with a dark hollow trunk.
   4. a cave home carved into a soft cliff with a dark doorway and a wooden beam.
ROW 2 (Pakistan), left to right:
   1. a mud house with a flat roof of wooden beams and a dark doorway.
   2. a round brick kiln with a short chimney and a dark firing mouth.
   3. a stacked-stone mountain hut with a flat roof and a dark door under big rock peaks.
   4. a banyan tree with many hanging roots forming a dark hollow.
ROW 3 (Hindistan), left to right:
   1. a deep stepwell with symmetric stone steps and shadowed arches leading down to a dark opening.
   2. a small tea-estate storage shed with a tin roof and dark door among tea rows.
   3. a backwater boat shed with a palm-thatch roof, dark opening and a small wooden boat.
   4. a huge mango tree with a dark hollow trunk.
```

### YV12: Bangladeş, Myanmar, Tayland (saydam, 3 satır × 4 yuva)

Satır 1, Bangladeş (BD): 1. Kazıklı bambu ev; 2. Batık nehir teknesi; 3. Mangrov kökü kovuğu; 4. Jüt deposu.
Satır 2, Myanmar (MM): 1. Tik kazıklı ev; 2. Göl üstü kulübe; 3. Tik kütüğü kovuğu; 4. Kireçtaşı mağara ağzı.
Satır 3, Tayland (TH): 1. Kazıklı ahşap ev; 2. Nehir üstü kulübe; 3. Kireçtaşı ada mağarası; 4. Dev incir kökleri.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-BD-1.webp`, `www/gorsel/ulke-MM-1.webp`, `www/gorsel/ulke-TH-1.webp`.
Kesim: 1. satır `yuva-bd-{1,2,3,4}`; 2. satır `yuva-mm-{1,2,3,4}`; 3. satır `yuva-th-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV12: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (Bangladeş), left to right:
   1. a bamboo-walled house with a tin roof on stilts above flood water with a dark door.
   2. a wrecked wooden country boat with a curved prow half sunk in mud, dark hull opening facing front.
   3. a mangrove tree whose arching stilt roots form a dark hollow.
   4. a small thatched shed stacked with jute bundles and a dark doorway.
ROW 2 (Myanmar), left to right:
   1. a teak-wood house on stilts with wide dark plank walls and a dark door.
   2. a stilted lake hut with a floating garden platform and a dark doorway.
   3. a huge teak stump with a dark hollow.
   4. a limestone cliff cave mouth hung with creepers.
ROW 3 (Tayland), left to right:
   1. a traditional wooden stilt house with a steep roof, leaning, with a dark space under the floor and a dark door.
   2. a riverside plank shack on stilts with a dark door and a small boat.
   3. a steep limestone sea-stack with a dark cave at its foot and trees on top.
   4. a gigantic fig tree with tangled roots around a dark hollow.
```

### YV13: Malezya, Endonezya, Filipinler (saydam, 3 satır × 4 yuva)

Satır 1, Malezya (MY): 1. Kampung kazıklı evi; 2. Mangrov kökü kovuğu; 3. Kalay madeni galerisi; 4. Kireçtaşı tepe mağarası.
Satır 2, Endonezya (ID): 1. Eğri çatılı ambar; 2. Bambu kulübe; 3. Lav mağarası; 4. Batık phinisi teknesi.
Satır 3, Filipinler (PH): 1. Nipa kulübesi; 2. Balete ağacı kovuğu; 3. Taraça tarla kulübesi; 4. Mercan koyu mağarası.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-MY-1.webp`, `www/gorsel/ulke-ID-1.webp`, `www/gorsel/ulke-PH-1.webp`.
Kesim: 1. satır `yuva-my-{1,2,3,4}`; 2. satır `yuva-id-{1,2,3,4}`; 3. satır `yuva-ph-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV13: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (Malezya), left to right:
   1. a wooden village house on stilts with a steep roof and a dark door and ladder.
   2. a mangrove tree with arching roots forming a dark hollow.
   3. an old tin-mine tunnel mouth with timber frames and a ladder.
   4. a jungle-covered limestone hill with a dark cave opening.
ROW 2 (Endonezya), left to right:
   1. a wooden rice barn with a big upswept curved roof and a dark opening under the raised floor.
   2. a small bamboo-woven hut with a palm roof and dark door.
   3. a black lava cave opening with ferns on the edge.
   4. a wrecked wooden phinisi sailing boat beached on sand with a dark hull opening facing front.
ROW 3 (Filipinler), left to right:
   1. a nipa-palm-thatched hut on stilts with a dark door and ladder.
   2. a banyan-like balete tree whose hanging roots curtain a dark hollow.
   3. a small stone and thatch hut on a green rice terrace with a dark door.
   4. a small coral cave opening in a cove with a wooden outrigger boat nearby.
```

### YV14: Vietnam, Çin, Güney Kore (saydam, 3 satır × 4 yuva)

Satır 1, Vietnam (VN): 1. Kazıklı ahşap ev; 2. Karst kaya mağarası; 3. Gölet kulübesi; 4. Bambu korusu kovuğu.
Satır 2, Çin (CN): 1. Dairesel toprak ev; 2. Bambu korusu kulübesi; 3. Karst mağarası; 4. Çay taraçası taş kulübe.
Satır 3, Güney Kore (KR): 1. Hanok harabesi; 2. Çömlekli taş kiler; 3. Çam ağacı kovuğu; 4. Ada taş kulübesi.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-VN-1.webp`, `www/gorsel/ulke-CN-1.webp`, `www/gorsel/ulke-KR-1.webp`.
Kesim: 1. satır `yuva-vn-{1,2,3,4}`; 2. satır `yuva-cn-{1,2,3,4}`; 3. satır `yuva-kr-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV14: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (Vietnam), left to right:
   1. a wooden stilt house with a steep tile roof and a dark opening under the floor.
   2. a green-capped limestone karst rock rising from water with a dark cave opening and a small wooden boat.
   3. a reed-thatched pond hut on short stilts with a dark doorway and lotus leaves.
   4. a clump of giant bamboo with a dark opening at its base.
ROW 2 (Çin), left to right:
   1. a round multi-storey rammed-earth dwelling with a small dark arched gate and a ring of tiled roofs.
   2. a small bamboo hut among tall bamboo with a dark door.
   3. a steep green karst hill with a dark cave opening.
   4. a small stone hut on a tea terrace with a tile roof and dark door.
ROW 3 (Güney Kore), left to right:
   1. a sagging old hanok-style house with a curved tile roof and a dark paper-door opening.
   2. a small stone cellar with big brown storage jars outside and a dark low doorway.
   3. a twisted old pine tree with a dark hollow.
   4. a low volcanic-stone island hut with a rope-tied thatched roof and a dark door.
```

### YV15: Japonya, Rusya, Kanada (saydam, 3 satır × 4 yuva)

Satır 1, Japonya (JP): 1. Eski çay evi; 2. Bambu korusu kovuğu; 3. Saman çatılı çiftlik evi; 4. Sıcak su evi harabesi.
Satır 2, Rusya (RU): 1. Ahşap izba; 2. Huş ağacı kovuğu; 3. Kütük banya; 4. Buz mağarası.
Satır 3, Kanada (CA): 1. Kütük av kulübesi; 2. Buz balıkçı kulübesi; 3. Devasa sedir kovuğu; 4. Maden galerisi ağzı.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-JP-1.webp`, `www/gorsel/ulke-RU-1.webp`, `www/gorsel/ulke-CA-1.webp`.
Kesim: 1. satır `yuva-jp-{1,2,3,4}`; 2. satır `yuva-ru-{1,2,3,4}`; 3. satır `yuva-ca-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV15: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (Japonya), left to right:
   1. an abandoned old wooden tea house with a sagging tile roof and a dark open veranda.
   2. a bamboo grove with a dark hollow opening between fat stalks.
   3. an old farmhouse with a very steep thick thatched roof and a dark doorway.
   4. a ruined wooden bathhouse with a dark opening and thin steam wisps.
ROW 2 (Rusya), left to right:
   1. a leaning log izba hut with carved window frames and a dark doorway.
   2. a white birch tree with a dark hollow in its trunk.
   3. a small log bathhouse with a stovepipe, dark door.
   4. a blue-white ice cave mouth in a snowbank with icicles.
ROW 3 (Kanada), left to right:
   1. a snow-dusted log trapper cabin with a plank door ajar on darkness.
   2. a small wooden ice-fishing hut on frozen lake ice with a dark doorway and a round hole.
   3. a giant red cedar with a big dark hollow base.
   4. a timber-framed rocky mine adit with a rail and dark tunnel.
```

### YV16: ABD, Meksika, Kolombiya (saydam, 3 satır × 4 yuva)

Satır 1, ABD (US): 1. Kırmızı ahşap ambar; 2. Altın madeni kapısı; 3. Sekoya kütüğü kovuğu; 4. Fırtına kileri kapakları.
Satır 2, Meksika (MX): 1. Kerpiç hacienda harabesi; 2. Cenote çukuru; 3. Gümüş madeni galerisi; 4. Dev kaktüs kovuğu.
Satır 3, Kolombiya (CO): 1. Kahve çiftliği evi; 2. Balmumu palmiyesi kovuğu; 3. Bulut ormanı mağarası; 4. Nehir üstü kulübe.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-US-1.webp`, `www/gorsel/ulke-MX-1.webp`, `www/gorsel/ulke-CO-1.webp`.
Kesim: 1. satır `yuva-us-{1,2,3,4}`; 2. satır `yuva-mx-{1,2,3,4}`; 3. satır `yuva-co-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV16: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (ABD), left to right:
   1. an old weathered red wooden barn with a dark open hayloft door and crooked doors.
   2. a timber-framed old gold-mine entrance with an ore cart and a dark tunnel.
   3. a giant redwood stump with a walk-in dark hollow.
   4. a slanted pair of old wooden storm-cellar doors in a grassy mound, ajar on darkness.
ROW 2 (Meksika), left to right:
   1. a ruined adobe hacienda gate with a broken arch and a dark doorway.
   2. a round limestone sinkhole with hanging roots and a dark opening.
   3. an old mine tunnel entrance in a dry hillside with a stone arch.
   4. a giant columnar cactus with a dark hollow nest hole.
ROW 3 (Kolombiya), left to right:
   1. an old wooden coffee-farm house with a balcony and a dark doorway.
   2. a very tall wax palm trunk with a big dark hollow near its base.
   3. a misty cloud-forest rock cave opening with ferns.
   4. a plank river hut on stilts (palafito) with a dark doorway.
```

### YV17: Peru, Brezilya, Arjantin (saydam, 3 satır × 4 yuva)

Satır 1, Peru (PE): 1. Kerpiç yayla evi; 2. Totora kamış kulübe; 3. Taş ağıl barınağı; 4. Bulut ormanı kovuğu.
Satır 2, Brezilya (BR): 1. Nehir üstü kazıklı ev; 2. Sumaúma ağacı kovuğu; 3. Şeker değirmeni harabesi; 4. Kireçtaşı mağara ağzı.
Satır 3, Arjantin (AR): 1. Kerpiç puesto; 2. Buzul mağarası; 3. Vagon barınağı; 4. Rüzgâr pompası.

Ekler: `www/gorsel/yuva-izbe.webp`, `www/gorsel/yuva-kovuk.webp`, `www/gorsel/yuva-magara.webp`, `www/gorsel/yuva-kuyu.webp`, `www/gorsel/ulke-PE-1.webp`, `www/gorsel/ulke-BR-1.webp`, `www/gorsel/ulke-AR-1.webp`.
Kesim: 1. satır `yuva-pe-{1,2,3,4}`; 2. satır `yuva-br-{1,2,3,4}`; 3. satır `yuva-ar-{1,2,3,4}`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from
the UPPER LEFT. The first four attached pictures are the existing haunted-spot style (cottage, hollow tree, cave, well): copy their
rendering, scale and mood. The last three attached pictures are scenery of the country of each row, for colour and material mood
only. All pictures are squashed into squares; do not copy their objects. Original art only: no existing game's, film's or brand's
characters.

Sheet YV17: HAUNTED SPOTS for a cute, slightly spooky children's video game (2D illustrated sprite art). Each item is the little
place where friendly cartoon ghosts come out. TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no
numbers, no signs, no flags, no logos, no people, no grid lines, no frames, no arrows. No religious buildings, no graves or tombs.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE haunted spot, centred in its cell, with at
least 20 px of empty transparent space on every side. Items never touch, never overlap and never cross into a neighbouring cell.
Every item is ONE single connected object with its own small natural base (a few grass tufts, stones, sand or roots attached to it),
12 items in total, nothing else. All 12 items are drawn at the SAME SCALE and fill their cell about 85 percent.

HOW EACH ITEM IS DRAWN: seen from above at a 3/4 angle (isometric-from-above), exactly like the attached haunted-spot pictures. The
spot has ONE clearly visible DARK OPENING (a doorway, tunnel mouth, hollow, well mouth or cave mouth) in the LOWER MIDDLE of the item,
facing the viewer, deep dark purple-black inside, from which a thin wisp of faint purple ghostly mist curls out; sometimes two tiny
glowing eyes are visible deep inside. The opening must be readable at a glance, because ghosts appear from it. Cute but a little
creepy, never gory, no skulls, no bones, no blood. Show it old, mossy and abandoned, with a little character. Keep the colours of the
country's own nature and materials.

ROW 1 (Peru), left to right:
   1. a highland adobe hut with a thatched roof and dark door.
   2. a hut woven of golden totora reeds on a floating reed island, dark doorway.
   3. a dry-stone Andean animal-pen shelter with a dark opening.
   4. a cloud-forest tree with moss and a dark hollow.
ROW 2 (Brezilya), left to right:
   1. a plank Amazon river house on stilts with a dark door and a canoe.
   2. a huge kapok tree with giant plank roots and a dark hollow.
   3. a ruined old sugar mill with a stone base and a dark arched door.
   4. a limestone grotto mouth with hanging vines.
ROW 3 (Arjantin), left to right:
   1. a small adobe herder hut with a corrugated roof and dark door in the pampas.
   2. a blue glacier ice cave mouth.
   3. an abandoned old railway wagon sitting on rails with a dark open door.
   4. a tall metal windmill pump over a dark stone cistern opening.
```
