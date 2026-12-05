# Hayalet Avcıları: Dünya Turu ülke karakterleri için ChatGPT istem paketi (UK01–UK17)

Hazırlandı: 2 Aralık 2026. Tasarım ve ülke tablosu: `gorsel/ULKEKARAKTER-SARTNAME.md`. Bu dosya yalnız paftaların istemlerini taşır.
Üretici: `python3 araclar/ulkekarakter_istem.py` (bu dosyayı yeniden yazar; elle düzenleme).

## Kurallar

- Bütün görseller ChatGPT'den gelir; Claude çizmez, yalnız paftayı keser.
- Pafta 1536 × 1024, saydam. **4 sütun × 3 satır** (hücre 384 × 341 px). Her satır bir ülke; sütunlar soldan sağa: 1 yardımcı bot,
  2 normal hayalet, 3 mini hayalet, 4 atıcı hayalet (17 pafta × 3 ülke × 4 = 204 resim).
- Bağlı bileşen kesimiyle uyumlu: her öğe tek parça, hücresinin ortasında, her kenarda en az 20 px boşluk, öğeler birbirine değmez.
- İçerik kuralı: bayrak, yazı, dinî simge ya da yapı, insan yüzü, klişe yok.
- Codex bazı sözcükleri işlev tarifi sanıp reddedebilir; istemlerde yalnız "2D illustrated sprite art for a cute children's video
  game" dili kullanılır.

## Üretim (bulut, Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-ULKEKARAKTER.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamkarakter \
  python3 araclar/codex_gorsel.py UK01 UK02
```

## Kesim

`python3 araclar/gorsel_kes.py --ek UK01` (tablo: `KARAKTER_PAFTALAR`). Çıktı: `bot-<kod küçük>.webp`,
`hayalet-normal-<kod>.webp`, `hayalet-mini-<kod>.webp`, `hayalet-atici-<kod>.webp` (uzun kenar 160; mevcut genel resimlerle aynı).

## Paftalar

### UK01: Türkiye, Ukrayna, Polonya (saydam, 3 satır × 4 karakter)

Satır 1, Türkiye (TR): tepede lale ve dokuma kuşak; çini turkuazı; gövde tonu soft turquoise-blue.
Satır 2, Ukrayna (UA): çiçek tacı ve işlemeli şerit; gövde tonu warm cream.
Satır 3, Polonya (PL): Krakowiak şapkası, çiçekli kurdeleler; gövde tonu sky blue.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-TR.webp`, `www/gorsel/boss-UA.webp`, `www/gorsel/boss-PL.webp`.
Kesim: satırlar ülke sırasıyla TR, UA, PL; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK01: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (Türkiye): accessory: one red tulip flower with a green leaf tucked on top of the head and a woven red-and-gold patterned sash; no hat. Body tone of the ghosts: soft turquoise-blue.
ROW 2 (Ukrayna): accessory: a little wreath of daisies and poppies with green leaves and a cross-stitch embroidered ribbon in red and black; any hanging wreath ribbons are pink and orange. Body tone of the ghosts: warm cream.
ROW 3 (Polonya): accessory: a small cap with a bunch of colourful flowers and green, orange and pink paper ribbons, and a flower-embroidered vest trim. Body tone of the ghosts: sky blue.
```

### UK02: Almanya, Birleşik Krallık, Fransa (saydam, 3 satır × 4 karakter)

Satır 1, Almanya (DE): tüylü dağ şapkası ve askı; gövde tonu light sand beige.
Satır 2, Birleşik Krallık (GB): ekose atkı ve ponponlu bere; gövde tonu moss green.
Satır 3, Fransa (FR): bere ve lavanta; gövde tonu lavender purple.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-DE.webp`, `www/gorsel/boss-GB.webp`, `www/gorsel/boss-FR.webp`.
Kesim: satırlar ülke sırasıyla DE, GB, FR; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK02: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (Almanya): accessory: a small green felt mountain hat with a feather and brown suspender straps. Body tone of the ghosts: light sand beige.
ROW 2 (Birleşik Krallık): accessory: a tartan scarf in green and red and a small woollen bobble beret. Body tone of the ghosts: moss green.
ROW 3 (Fransa): accessory: a soft slouchy beret tilted to one side and a tiny sprig of lavender. Body tone of the ghosts: lavender purple.
```

### UK03: İtalya, İspanya, Fas (saydam, 3 satır × 4 karakter)

Satır 1, İtalya (IT): karnaval şapkası, altın şerit; gövde tonu warm teal.
Satır 2, İspanya (ES): karanfil tokası ve fırfır; gövde tonu coral red.
Satır 3, Fas (MA): sivri kapüşon, zellij mozaik süsü; gövde tonu deep tile blue.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-IT.webp`, `www/gorsel/boss-ES.webp`, `www/gorsel/boss-MA.webp`.
Kesim: satırlar ülke sırasıyla IT, ES, MA; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK03: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (İtalya): accessory: a small three-cornered carnival hat with gold trim and a curly ribbon. Body tone of the ghosts: warm teal.
ROW 2 (İspanya): accessory: a red carnation hair-comb with a ruffled lace edge. Body tone of the ghosts: coral red.
ROW 3 (Fas): accessory: a pointed hood with blue-and-orange tile-mosaic trim. Body tone of the ghosts: deep tile blue.
```

### UK04: Cezayir, Fildişi Sahili, Gana (saydam, 3 satır × 4 karakter)

Satır 1, Cezayir (DZ): işlemeli kadife kep; gövde tonu dusty sand.
Satır 2, Fildişi Sahili (CI): baskılı baş bağı; gövde tonu sunny orange.
Satır 3, Gana (GH): kente dokuma atkı; gövde tonu golden yellow.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-DZ.webp`, `www/gorsel/boss-CI.webp`, `www/gorsel/boss-GH.webp`.
Kesim: satırlar ülke sırasıyla DZ, CI, GH; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK04: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (Cezayir): accessory: a small embroidered burgundy velvet cap with gold thread. Body tone of the ghosts: dusty sand.
ROW 2 (Fildişi Sahili): accessory: a bright orange wax-print head wrap tied in a bow. Body tone of the ghosts: sunny orange.
ROW 3 (Gana): accessory: a woven kente-pattern scarf in gold, black and burgundy. Body tone of the ghosts: golden yellow.
```

### UK05: Nijerya, Kongo DC, Angola (saydam, 3 satır × 4 karakter)

Satır 1, Nijerya (NG): katlı şapka, nakışlı yaka; gövde tonu coral and teal.
Satır 2, Kongo DC (CD): rafya kumaş geometrik desen; gövde tonu earthy brown.
Satır 3, Angola (AO): geometrik baş bağı; gövde tonu ocean teal.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-NG.webp`, `www/gorsel/boss-CD.webp`, `www/gorsel/boss-AO.webp`.
Kesim: satırlar ülke sırasıyla NG, CD, AO; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK05: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (Nijerya): accessory: a soft folded cap and a bold turquoise-and-white embroidered collar. Body tone of the ghosts: coral and teal.
ROW 2 (Kongo DC): accessory: a cap with geometric cut-pile raffia-cloth patterns in brown and cream. Body tone of the ghosts: earthy brown.
ROW 3 (Angola): accessory: a red-and-yellow geometric-print head wrap. Body tone of the ghosts: ocean teal.
```

### UK06: Güney Afrika, Mozambik, Madagaskar (saydam, 3 satır × 4 karakter)

Satır 1, Güney Afrika (ZA): boncuk işi geometrik yaka; gövde tonu bright cobalt blue.
Satır 2, Mozambik (MZ): capulana baş bağı; gövde tonu sea green.
Satır 3, Madagaskar (MG): hasır şapka, kızıl toprak; gövde tonu red-clay terracotta.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-ZA.webp`, `www/gorsel/boss-MZ.webp`, `www/gorsel/boss-MG.webp`.
Kesim: satırlar ülke sırasıyla ZA, MZ, MG; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK06: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (Güney Afrika): accessory: a wide bright beadwork collar made of colourful geometric rectangles. Body tone of the ghosts: bright cobalt blue.
ROW 2 (Mozambik): accessory: a capulana-cloth head wrap in turquoise and orange with white dots. Body tone of the ghosts: sea green.
ROW 3 (Madagaskar): accessory: a woven straw hat and a small red-earth coloured poncho. Body tone of the ghosts: red-clay terracotta.
```

### UK07: Tanzanya, Uganda, Kenya (saydam, 3 satır × 4 karakter)

Satır 1, Tanzanya (TZ): kanga baş bağı; gövde tonu violet purple.
Satır 2, Uganda (UG): omuz şalı ve pileli kuşak; gövde tonu rose pink.
Satır 3, Kenya (KE): boncuk yaka ve alın bandı; gövde tonu savanna red.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-TZ.webp`, `www/gorsel/boss-UG.webp`, `www/gorsel/boss-KE.webp`.
Kesim: satırlar ülke sırasıyla TZ, UG, KE; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK07: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (Tanzanya): accessory: a kanga-cloth head wrap in purple and yellow with bold circles. Body tone of the ghosts: violet purple.
ROW 2 (Uganda): accessory: a soft pink-and-cream shoulder wrap with a pleated sash. Body tone of the ghosts: rose pink.
ROW 3 (Kenya): accessory: a wide beaded collar and head band in red, blue and yellow beads. Body tone of the ghosts: savanna red.
```

### UK08: Etiyopya, Sudan, Mısır (saydam, 3 satır × 4 karakter)

Satır 1, Etiyopya (ET): yeşil-altın bordürlü dokuma şal; gövde tonu warm coffee brown.
Satır 2, Sudan (SD): pamuk omuz örtüsü; gövde tonu pale desert cream.
Satır 3, Mısır (EG): çizgili başlık, lotus rozet; gövde tonu nile turquoise.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-ET.webp`, `www/gorsel/boss-SD.webp`, `www/gorsel/boss-EG.webp`.
Kesim: satırlar ülke sırasıyla ET, SD, EG; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK08: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (Etiyopya): accessory: a white woven shawl with a green-and-gold woven border. Body tone of the ghosts: warm coffee brown.
ROW 2 (Sudan): accessory: a light white cotton shoulder cloth and a woven straw medallion. Body tone of the ghosts: pale desert cream.
ROW 3 (Mısır): accessory: a striped blue-and-gold headcloth with a small lotus-flower badge. Body tone of the ghosts: nile turquoise.
```

### UK09: Yemen, Suudi Arabistan, Filistin (saydam, 3 satır × 4 karakter)

Satır 1, Yemen (YE): dokuma kuşak ve yün kep; gövde tonu honey brown.
Satır 2, Suudi Arabistan (SA): hurma lifi şapka, sadu kuşak; gövde tonu sandy gold.
Satır 3, Filistin (PS): çapraz dikiş işleme, zeytin dalı; gövde tonu olive green.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-YE.webp`, `www/gorsel/boss-SA.webp`, `www/gorsel/boss-PS.webp`.
Kesim: satırlar ülke sırasıyla YE, SA, PS; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK09: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (Yemen): accessory: a striped hand-woven sash with a plain round brass buckle (no dagger, no knife, no weapon of any kind) and a small round brown wool cap. Body tone of the ghosts: honey brown.
ROW 2 (Suudi Arabistan): accessory: a small date-palm-fibre woven hat and a red, black and cream woven belt with a plain round buckle (no dagger, no knife, no weapon of any kind). Body tone of the ghosts: sandy gold.
ROW 3 (Filistin): accessory: a small wreath of olive leaves on the head and a collar with red-and-orange cross-stitch embroidery; NO checkered or patterned headscarf of any kind and no scarf over the head. Body tone of the ghosts: olive green.
```

### UK10: Irak, İran, Özbekistan (saydam, 3 satır × 4 karakter)

Satır 1, Irak (IQ): kamış şapka, dokuma atkı; gövde tonu date-palm gold.
Satır 2, İran (IR): kilim desenli kep; gövde tonu turquoise.
Satır 3, Özbekistan (UZ): ikat şal ve nakışlı kep; gövde tonu azure blue.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-IQ.webp`, `www/gorsel/boss-IR.webp`, `www/gorsel/boss-UZ.webp`.
Kesim: satırlar ülke sırasıyla IQ, IR, UZ; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK10: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (Irak): accessory: a woven reed hat and a river-blue woven scarf. Body tone of the ghosts: date-palm gold.
ROW 2 (İran): accessory: a small cap in a geometric kilim pattern in turquoise and yellow. Body tone of the ghosts: turquoise.
ROW 3 (Özbekistan): accessory: an ikat-patterned shawl and a small square embroidered cap. Body tone of the ghosts: azure blue.
```

### UK11: Afganistan, Pakistan, Hindistan (saydam, 3 satır × 4 karakter)

Satır 1, Afganistan (AF): aynalı işleme yaka ve kep; gövde tonu ruby red.
Satır 2, Pakistan (PK): ajrak şalı, boyalı çiçek; gövde tonu marigold yellow.
Satır 3, Hindistan (IN): altın kenarlı ipek şal; gövde tonu blossom pink.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-AF.webp`, `www/gorsel/boss-PK.webp`, `www/gorsel/boss-IN.webp`.
Kesim: satırlar ülke sırasıyla AF, PK, IN; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK11: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (Afganistan): accessory: a collar with tiny mirror-embroidery and a small mirrored cap in red. Body tone of the ghosts: ruby red.
ROW 2 (Pakistan): accessory: a deep-blue and crimson block-print ajrak shawl and a small painted-flower badge. Body tone of the ghosts: marigold yellow.
ROW 3 (Hindistan): accessory: a gold-bordered pink and orange silk scarf wrapped over the head. Body tone of the ghosts: blossom pink.
```

### UK12: Bangladeş, Myanmar, Tayland (saydam, 3 satır × 4 karakter)

Satır 1, Bangladeş (BD): kantha dikişli atkı, nilüfer; gövde tonu river green-blue.
Satır 2, Myanmar (MM): ipek baş sargısı; gövde tonu orchid purple.
Satır 3, Tayland (TH): ipek kuşak ve orkide; gövde tonu tangerine orange.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-BD.webp`, `www/gorsel/boss-MM.webp`, `www/gorsel/boss-TH.webp`.
Kesim: satırlar ülke sırasıyla BD, MM, TH; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK12: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (Bangladeş): accessory: a patchwork kantha-stitch scarf in blue and cream and a small water-lily badge. Body tone of the ghosts: river green-blue.
ROW 2 (Myanmar): accessory: a pleated silk head wrap with a wing-shaped knot in gold and purple. Body tone of the ghosts: orchid purple.
ROW 3 (Tayland): accessory: an orange-and-gold silk sash and a tiny orchid flower in the hair. Body tone of the ghosts: tangerine orange.
```

### UK13: Malezya, Endonezya, Filipinler (saydam, 3 satır × 4 karakter)

Satır 1, Malezya (MY): songket altın dokuma başlık; gövde tonu lagoon teal.
Satır 2, Endonezya (ID): batik desenli başlık; gövde tonu leaf green.
Satır 3, Filipinler (PH): geniş hasır salakot; gövde tonu sky and sand.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-MY.webp`, `www/gorsel/boss-ID.webp`, `www/gorsel/boss-PH.webp`.
Kesim: satırlar ülke sırasıyla MY, ID, PH; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK13: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (Malezya): accessory: a folded songket headcloth in gold and red thread. Body tone of the ghosts: lagoon teal.
ROW 2 (Endonezya): accessory: a small batik-patterned brown-and-cream head cap. Body tone of the ghosts: leaf green.
ROW 3 (Filipinler): accessory: a wide cone-shaped woven salakot hat in pale straw colour. Body tone of the ghosts: sky and sand.
```

### UK14: Vietnam, Çin, Güney Kore (saydam, 3 satır × 4 karakter)

Satır 1, Vietnam (VN): koni hasır şapka; gövde tonu golden yellow.
Satır 2, Çin (CN): ipek düğüm kuşağı; gövde tonu lacquer red.
Satır 3, Güney Kore (KR): çok renkli şerit atkı ve kurdele; gövde tonu pastel pink-blue.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-VN.webp`, `www/gorsel/boss-CN.webp`, `www/gorsel/boss-KR.webp`.
Kesim: satırlar ülke sırasıyla VN, CN, KR; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK14: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (Vietnam): accessory: a cone-shaped woven palm-leaf hat with a ribbon. Body tone of the ghosts: golden yellow.
ROW 2 (Çin): accessory: a red-and-gold silk knot sash and a round stand-up collar. Body tone of the ghosts: lacquer red.
ROW 3 (Güney Kore): accessory: a rainbow-striped sleeve-band scarf and two long pastel ribbon tails. Body tone of the ghosts: pastel pink-blue.
```

### UK15: Japonya, Rusya, Kanada (saydam, 3 satır × 4 karakter)

Satır 1, Japonya (JP): bohça bezi atkı, kiraz çiçeği; gövde tonu cherry blossom pink.
Satır 2, Rusya (RU): işlemeli başlık, mavi-beyaz desen; gövde tonu snow blue.
Satır 3, Kanada (CA): kürklü şapka, kareli atkı; gövde tonu cream and red.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-JP.webp`, `www/gorsel/boss-RU.webp`, `www/gorsel/boss-CA.webp`.
Kesim: satırlar ülke sırasıyla JP, RU, CA; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK15: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (Japonya): accessory: a navy-and-pink wrapping-cloth scarf and a cherry-blossom hair clip. Body tone of the ghosts: cherry blossom pink.
ROW 2 (Rusya): accessory: a small embroidered gold-and-teal half-crown headpiece and a blue-and-white painted-pattern scarf. Body tone of the ghosts: snow blue.
ROW 3 (Kanada): accessory: a fur-trimmed ear-flap hat and a red-and-black checked scarf. Body tone of the ghosts: cream and red.
```

### UK16: ABD, Meksika, Kolombiya (saydam, 3 satır × 4 karakter)

Satır 1, ABD (US): kovboy şapkası, bandana; gövde tonu desert orange.
Satır 2, Meksika (MX): sombrero, kâğıt süs; gövde tonu magenta pink and teal.
Satır 3, Kolombiya (CO): desenli hasır şapka; gövde tonu emerald green.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-US.webp`, `www/gorsel/boss-MX.webp`, `www/gorsel/boss-CO.webp`.
Kesim: satırlar ülke sırasıyla US, MX, CO; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK16: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (ABD): accessory: a small wide-brim cowboy hat and a knotted bandana scarf. Body tone of the ghosts: desert orange.
ROW 2 (Meksika): accessory: a small wide-brim embroidered sombrero and a tiny strand of colourful paper-cut bunting. Body tone of the ghosts: magenta pink and teal.
ROW 3 (Kolombiya): accessory: a black-and-white patterned woven straw hat. Body tone of the ghosts: emerald green.
```

### UK17: Peru, Brezilya, Arjantin (saydam, 3 satır × 4 karakter)

Satır 1, Peru (PE): kulaklı örgü kep; gövde tonu terracotta orange.
Satır 2, Brezilya (BR): tropik çiçek tacı; gövde tonu rainforest green.
Satır 3, Arjantin (AR): bere ve boyun bezi; gövde tonu copper gold.

Ekler: `www/gorsel/bot.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/hayalet-atici.webp`, `www/gorsel/boss-PE.webp`, `www/gorsel/boss-BR.webp`, `www/gorsel/boss-AR.webp`.
Kesim: satırlar ülke sırasıyla PE, BR, AR; sütunlar bot, normal, mini, atıcı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The first four attached pictures are the base characters to COPY (in this order): the small helper robot, the
normal ghost, the mini ghost and the shooter ghost. The last three attached pictures are the boss ghosts of the three countries of
this sheet, only for the colour and costume mood of each country. All pictures are squashed into squares; do not copy their
proportions. Original art only: no existing game's, film's or brand's characters.

Sheet UK17: COUNTRY VARIANTS of four small characters for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human
faces, no people, no grid lines, no frames, no arrows, no religious symbols or buildings.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide and 341 px tall). Each ROW is ONE country and each cell holds exactly ONE character, centred in its cell, with at least
20 px of empty transparent space on every side. Characters never touch, never overlap and never cross into a neighbouring cell.
Every character is ONE single connected object, 12 characters in total, nothing else. All characters fill their cell about 80
percent in height.

THE FOUR COLUMNS (the same in every row):
   column 1: the small HELPER ROBOT exactly like the attached robot (grey metal blocky body, straight black hair framing a plain WHITE
      square face with two black dot eyes and a black zigzag mouth, two cyan chest lights, small cyan-tipped blaster in its hand),
      standing facing the viewer, PLUS the row's accessory. Copy its blocky proportions, its black straight hair, its white face and
      its blaster EXACTLY (do not redesign the face or hair); only add the accessory and a matching colour accent on its belt.
   column 2: the NORMAL GHOST exactly like the attached normal ghost (rounded dome head, wavy hem, two round dot eyes, small oval
      mouth, glossy soft body, dark outline), but with the row's body tone instead of purple, PLUS the row's accessory (small).
   column 3: the MINI GHOST: the same ghost, a small round baby version with a slightly bigger head, same face as the attached mini
      ghost, the row's body tone and a tiny version of the accessory (drawn at the same size in the cell, it is only a smaller
      creature).
   column 4: the SHOOTER GHOST like the attached shooter ghost (a more saturated, deeper version of the body tone, angry slanted
      eyebrows, a small open round mouth, a faint glow), PLUS the accessory (small).
The ghost faces and shapes must stay exactly as simple and cute as the attached ones, with the same slim proportion: a tall dome
head over a wavy hem, the ghost about 1.25 times as tall as it is wide (not squat, not round). Never combine colours in a flag
pattern (for example no blue-and-yellow pair and no red-and-white pair of ribbons) and no stripes of three flag colours. The accessory must be small (at most 30 percent
of the ghost) and sit on the head, around the neck or on the chest, so the ghost stays readable at a glance.

ROW 1 (Peru): accessory: a knitted ear-flap chullo cap in red and yellow geometric patterns. Body tone of the ghosts: terracotta orange.
ROW 2 (Brezilya): accessory: a tropical flower crown with a few bright feathers and a colourful ribbon. Body tone of the ghosts: rainforest green.
ROW 3 (Arjantin): accessory: a small flat brown beret and a knotted neckerchief. Body tone of the ghosts: copper gold.
```
