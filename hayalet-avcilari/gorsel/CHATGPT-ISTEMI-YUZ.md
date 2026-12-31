# Hayalet Avcıları: hayalet yüz ifadeleri için ChatGPT istem paketi (YZ01–YZ13)

Hazırlandı: 2 Aralık 2026 (YUZ1). Tasarım ve ülke tablosu: `gorsel/YUZ-SARTNAME.md`. Bu dosya yalnız paftaların istemlerini taşır.
Üretici: `python3 araclar/yuz_istem.py` (bu dosyayı yeniden yazar; elle düzenleme).

## Kurallar

- Bütün görseller ChatGPT'den gelir; Claude çizmez, yalnız paftayı keser.
- Pafta 1536 × 1024, saydam. **6 sütun × 4 satır** (hücre 256 × 256). Her satır bir ülke; sütunlar soldan sağa: normal-kırpma, normal-acı, mini-kırpma, mini-acı,
  atıcı-kırpma, atıcı-acı. 13 pafta × 4 satır = 51 ülke + klasik (YZ13'ün son satırı); toplam 312 resim.
- Mevcut resim paftaya ek verilir (oranı korunur): gövde, renk, aksesuar ve kadraj aynı kalır, yalnız yüz değişir.
- Bağlı bileşen kesimiyle uyumlu: her öğe tek parça, hücresinin ortasında, her kenarda en az 20 px boşluk, öğeler birbirine değmez.

## Üretim (bulut, Codex; aynı anda tek istek, paftalar sırayla)

```
CODEX_EK_ORAN=1 CODEX_EK_SINIR=12 CODEX_ISTEM=CHATGPT-ISTEMI-YUZ.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamyuz \
  python3 araclar/codex_gorsel.py YZ01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek YZ01` (tablo: `YUZ_PAFTALAR`). Çıktı: `hayalet-<normal|mini|atici>-<kod küçük>-kirp|aci.webp`; klasik satır
`hayalet-<tür>-kirp|aci.webp` (uzun kenar 160).

## Paftalar

### YZ01: Türkiye, Ukrayna, Polonya, Almanya (saydam, 4 satır × 6 ifade)

Satır 1, Türkiye (TR): tepede lale ve dokuma kuşak; çini turkuazı; gövde tonu soft turquoise-blue.
Satır 2, Ukrayna (UA): çiçek tacı ve işlemeli şerit; gövde tonu warm cream.
Satır 3, Polonya (PL): Krakowiak şapkası, çiçekli kurdeleler; gövde tonu sky blue.
Satır 4, Almanya (DE): tüylü dağ şapkası ve askı; gövde tonu light sand beige.

Ekler: `www/gorsel/hayalet-normal-tr.webp`, `www/gorsel/hayalet-mini-tr.webp`, `www/gorsel/hayalet-atici-tr.webp`, `www/gorsel/hayalet-normal-ua.webp`, `www/gorsel/hayalet-mini-ua.webp`, `www/gorsel/hayalet-atici-ua.webp`, `www/gorsel/hayalet-normal-pl.webp`, `www/gorsel/hayalet-mini-pl.webp`, `www/gorsel/hayalet-atici-pl.webp`, `www/gorsel/hayalet-normal-de.webp`, `www/gorsel/hayalet-mini-de.webp`, `www/gorsel/hayalet-atici-de.webp`.
Kesim: satırlar sırasıyla TR, UA, PL, DE; sütunlar normal-kırpma, normal-acı, mini-kırpma, mini-acı, atıcı-kırpma, atıcı-acı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY exactly (only the face changes): pictures 1-3: the normal ghost, the mini ghost and the shooter ghost of ROW 1 (Türkiye); pictures 4-6: the normal ghost, the mini ghost and the shooter ghost of ROW 2 (Ukrayna); pictures 7-9: the normal ghost, the mini ghost and the shooter ghost of ROW 3 (Polonya); pictures 10-12: the normal ghost, the mini ghost and the shooter ghost of ROW 4 (Almanya).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet YZ01: FACE EXPRESSION FRAMES of the ordinary ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 24 in total, nothing else. In every row the three ghost types are drawn at
the SAME height, about 75 percent of the cell height, each at the size and proportion of its attached picture.

THE SIX COLUMNS (the same in every row): column 1 = the NORMAL ghost, BLINK; column 2 = the NORMAL ghost, PAIN / SURPRISE; column 3 = the
MINI ghost, BLINK; column 4 = the MINI ghost, PAIN / SURPRISE; column 5 = the SHOOTER ghost, BLINK; column 6 = the SHOOTER ghost, PAIN /
SURPRISE. The normal, the mini and the shooter of a row are the three attached pictures of that row.
EXPRESSION "BLINK" (columns 1, 3 and 5): the SAME ghost in the middle of a blink. Both eyes are CLOSED: each eye becomes a short, smooth dark curved line (a gentle downward arc, like a sleepy or happy closed eye) at exactly the place of the former eye, with the same dark colour and line weight as the eyes had. The mouth stays exactly as in the attached picture. The eyebrows (if the attached ghost has them) stay exactly where and how they are. For the SHOOTER ghost (column 5) keep the angry slanted eyebrows and make the eyes two short closed angry lines directly under them (NOT open eyes, NOT a smile). Nothing else on the face changes.
EXPRESSION "PAIN / SURPRISE" (columns 2, 4 and 6): the SAME ghost the moment it is hit. The eyes become BIG: large, round, wide-open eyes, about 1.6 times the size of the attached eyes, dark with one small white highlight each, at the same place, or two clear dark "X" crosses of the same size (use the wide-open round eyes for ALL ghosts so every column reads alike). The mouth becomes a wide, round open "O" (clearly bigger than the attached mouth, dark, with a tiny pink tongue visible at the bottom). If the attached ghost has eyebrows (the shooter has angry slanted ones) they are LIFTED into a shocked high arch instead. The SHOOTER column 6 must show the same wide-open round shocked eyes and round O mouth as the others, with NO smile and NO happy closed arcs anywhere. Nothing else changes; no tears, no sweat drops, no stars, no sparks, no motion lines, no extra objects of any kind.
PROPORTIONS: keep each ghost as SLIM and tall as its attached picture (the normal ghost is about 0.8 as wide as tall, the mini ghost and the shooter likewise as attached); do not make any ghost rounder, wider or squatter than its attached picture. ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a perfect twin): the body, outline, colours, shading, highlights, hem shape, accessory (hat, scarf, flower, sash, ribbon: whatever the attached picture has), pose, size and position of every ghost stay IDENTICAL to the attached picture of the same row and type, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or re-proportion anything else. Do not add or remove any accessory, horn, tooth or arm.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Türkiye): accessory family (it stays exactly as in the attached pictures): one red tulip flower with a green leaf tucked on top of the head and a woven red-and-gold patterned sash; no hat. Body tone: soft turquoise-blue.
ROW 2 (Ukrayna): accessory family (it stays exactly as in the attached pictures): a little wreath of daisies and poppies with green leaves and a cross-stitch embroidered ribbon in red and black; any hanging wreath ribbons are pink and orange. Body tone: warm cream.
ROW 3 (Polonya): accessory family (it stays exactly as in the attached pictures): a small cap with a bunch of colourful flowers and green, orange and pink paper ribbons, and a flower-embroidered vest trim. Body tone: sky blue.
ROW 4 (Almanya): accessory family (it stays exactly as in the attached pictures): a small green felt mountain hat with a feather and brown suspender straps. Body tone: light sand beige.
```

### YZ02: Birleşik Krallık, Fransa, İtalya, İspanya (saydam, 4 satır × 6 ifade)

Satır 1, Birleşik Krallık (GB): ekose atkı ve ponponlu bere; gövde tonu moss green.
Satır 2, Fransa (FR): bere ve lavanta; gövde tonu lavender purple.
Satır 3, İtalya (IT): karnaval şapkası, altın şerit; gövde tonu warm teal.
Satır 4, İspanya (ES): karanfil tokası ve fırfır; gövde tonu coral red.

Ekler: `www/gorsel/hayalet-normal-gb.webp`, `www/gorsel/hayalet-mini-gb.webp`, `www/gorsel/hayalet-atici-gb.webp`, `www/gorsel/hayalet-normal-fr.webp`, `www/gorsel/hayalet-mini-fr.webp`, `www/gorsel/hayalet-atici-fr.webp`, `www/gorsel/hayalet-normal-it.webp`, `www/gorsel/hayalet-mini-it.webp`, `www/gorsel/hayalet-atici-it.webp`, `www/gorsel/hayalet-normal-es.webp`, `www/gorsel/hayalet-mini-es.webp`, `www/gorsel/hayalet-atici-es.webp`.
Kesim: satırlar sırasıyla GB, FR, IT, ES; sütunlar normal-kırpma, normal-acı, mini-kırpma, mini-acı, atıcı-kırpma, atıcı-acı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY exactly (only the face changes): pictures 1-3: the normal ghost, the mini ghost and the shooter ghost of ROW 1 (Birleşik Krallık); pictures 4-6: the normal ghost, the mini ghost and the shooter ghost of ROW 2 (Fransa); pictures 7-9: the normal ghost, the mini ghost and the shooter ghost of ROW 3 (İtalya); pictures 10-12: the normal ghost, the mini ghost and the shooter ghost of ROW 4 (İspanya).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet YZ02: FACE EXPRESSION FRAMES of the ordinary ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 24 in total, nothing else. In every row the three ghost types are drawn at
the SAME height, about 75 percent of the cell height, each at the size and proportion of its attached picture.

THE SIX COLUMNS (the same in every row): column 1 = the NORMAL ghost, BLINK; column 2 = the NORMAL ghost, PAIN / SURPRISE; column 3 = the
MINI ghost, BLINK; column 4 = the MINI ghost, PAIN / SURPRISE; column 5 = the SHOOTER ghost, BLINK; column 6 = the SHOOTER ghost, PAIN /
SURPRISE. The normal, the mini and the shooter of a row are the three attached pictures of that row.
EXPRESSION "BLINK" (columns 1, 3 and 5): the SAME ghost in the middle of a blink. Both eyes are CLOSED: each eye becomes a short, smooth dark curved line (a gentle downward arc, like a sleepy or happy closed eye) at exactly the place of the former eye, with the same dark colour and line weight as the eyes had. The mouth stays exactly as in the attached picture. The eyebrows (if the attached ghost has them) stay exactly where and how they are. For the SHOOTER ghost (column 5) keep the angry slanted eyebrows and make the eyes two short closed angry lines directly under them (NOT open eyes, NOT a smile). Nothing else on the face changes.
EXPRESSION "PAIN / SURPRISE" (columns 2, 4 and 6): the SAME ghost the moment it is hit. The eyes become BIG: large, round, wide-open eyes, about 1.6 times the size of the attached eyes, dark with one small white highlight each, at the same place, or two clear dark "X" crosses of the same size (use the wide-open round eyes for ALL ghosts so every column reads alike). The mouth becomes a wide, round open "O" (clearly bigger than the attached mouth, dark, with a tiny pink tongue visible at the bottom). If the attached ghost has eyebrows (the shooter has angry slanted ones) they are LIFTED into a shocked high arch instead. The SHOOTER column 6 must show the same wide-open round shocked eyes and round O mouth as the others, with NO smile and NO happy closed arcs anywhere. Nothing else changes; no tears, no sweat drops, no stars, no sparks, no motion lines, no extra objects of any kind.
PROPORTIONS: keep each ghost as SLIM and tall as its attached picture (the normal ghost is about 0.8 as wide as tall, the mini ghost and the shooter likewise as attached); do not make any ghost rounder, wider or squatter than its attached picture. ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a perfect twin): the body, outline, colours, shading, highlights, hem shape, accessory (hat, scarf, flower, sash, ribbon: whatever the attached picture has), pose, size and position of every ghost stay IDENTICAL to the attached picture of the same row and type, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or re-proportion anything else. Do not add or remove any accessory, horn, tooth or arm.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Birleşik Krallık): accessory family (it stays exactly as in the attached pictures): a tartan scarf in green and red and a small woollen bobble beret. Body tone: moss green.
ROW 2 (Fransa): accessory family (it stays exactly as in the attached pictures): a soft slouchy beret tilted to one side and a tiny sprig of lavender. Body tone: lavender purple.
ROW 3 (İtalya): accessory family (it stays exactly as in the attached pictures): a small three-cornered carnival hat with gold trim and a curly ribbon. Body tone: warm teal.
ROW 4 (İspanya): accessory family (it stays exactly as in the attached pictures): a red carnation hair-comb with a ruffled lace edge. Body tone: coral red.
```

### YZ03: Fas, Cezayir, Fildişi Sahili, Gana (saydam, 4 satır × 6 ifade)

Satır 1, Fas (MA): sivri kapüşon, zellij mozaik süsü; gövde tonu deep tile blue.
Satır 2, Cezayir (DZ): işlemeli kadife kep; gövde tonu dusty sand.
Satır 3, Fildişi Sahili (CI): baskılı baş bağı; gövde tonu sunny orange.
Satır 4, Gana (GH): kente dokuma atkı; gövde tonu golden yellow.

Ekler: `www/gorsel/hayalet-normal-ma.webp`, `www/gorsel/hayalet-mini-ma.webp`, `www/gorsel/hayalet-atici-ma.webp`, `www/gorsel/hayalet-normal-dz.webp`, `www/gorsel/hayalet-mini-dz.webp`, `www/gorsel/hayalet-atici-dz.webp`, `www/gorsel/hayalet-normal-ci.webp`, `www/gorsel/hayalet-mini-ci.webp`, `www/gorsel/hayalet-atici-ci.webp`, `www/gorsel/hayalet-normal-gh.webp`, `www/gorsel/hayalet-mini-gh.webp`, `www/gorsel/hayalet-atici-gh.webp`.
Kesim: satırlar sırasıyla MA, DZ, CI, GH; sütunlar normal-kırpma, normal-acı, mini-kırpma, mini-acı, atıcı-kırpma, atıcı-acı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY exactly (only the face changes): pictures 1-3: the normal ghost, the mini ghost and the shooter ghost of ROW 1 (Fas); pictures 4-6: the normal ghost, the mini ghost and the shooter ghost of ROW 2 (Cezayir); pictures 7-9: the normal ghost, the mini ghost and the shooter ghost of ROW 3 (Fildişi Sahili); pictures 10-12: the normal ghost, the mini ghost and the shooter ghost of ROW 4 (Gana).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet YZ03: FACE EXPRESSION FRAMES of the ordinary ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 24 in total, nothing else. In every row the three ghost types are drawn at
the SAME height, about 75 percent of the cell height, each at the size and proportion of its attached picture.

THE SIX COLUMNS (the same in every row): column 1 = the NORMAL ghost, BLINK; column 2 = the NORMAL ghost, PAIN / SURPRISE; column 3 = the
MINI ghost, BLINK; column 4 = the MINI ghost, PAIN / SURPRISE; column 5 = the SHOOTER ghost, BLINK; column 6 = the SHOOTER ghost, PAIN /
SURPRISE. The normal, the mini and the shooter of a row are the three attached pictures of that row.
EXPRESSION "BLINK" (columns 1, 3 and 5): the SAME ghost in the middle of a blink. Both eyes are CLOSED: each eye becomes a short, smooth dark curved line (a gentle downward arc, like a sleepy or happy closed eye) at exactly the place of the former eye, with the same dark colour and line weight as the eyes had. The mouth stays exactly as in the attached picture. The eyebrows (if the attached ghost has them) stay exactly where and how they are. For the SHOOTER ghost (column 5) keep the angry slanted eyebrows and make the eyes two short closed angry lines directly under them (NOT open eyes, NOT a smile). Nothing else on the face changes.
EXPRESSION "PAIN / SURPRISE" (columns 2, 4 and 6): the SAME ghost the moment it is hit. The eyes become BIG: large, round, wide-open eyes, about 1.6 times the size of the attached eyes, dark with one small white highlight each, at the same place, or two clear dark "X" crosses of the same size (use the wide-open round eyes for ALL ghosts so every column reads alike). The mouth becomes a wide, round open "O" (clearly bigger than the attached mouth, dark, with a tiny pink tongue visible at the bottom). If the attached ghost has eyebrows (the shooter has angry slanted ones) they are LIFTED into a shocked high arch instead. The SHOOTER column 6 must show the same wide-open round shocked eyes and round O mouth as the others, with NO smile and NO happy closed arcs anywhere. Nothing else changes; no tears, no sweat drops, no stars, no sparks, no motion lines, no extra objects of any kind.
PROPORTIONS: keep each ghost as SLIM and tall as its attached picture (the normal ghost is about 0.8 as wide as tall, the mini ghost and the shooter likewise as attached); do not make any ghost rounder, wider or squatter than its attached picture. ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a perfect twin): the body, outline, colours, shading, highlights, hem shape, accessory (hat, scarf, flower, sash, ribbon: whatever the attached picture has), pose, size and position of every ghost stay IDENTICAL to the attached picture of the same row and type, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or re-proportion anything else. Do not add or remove any accessory, horn, tooth or arm.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Fas): accessory family (it stays exactly as in the attached pictures): a pointed hood with blue-and-orange tile-mosaic trim. Body tone: deep tile blue.
ROW 2 (Cezayir): accessory family (it stays exactly as in the attached pictures): a small embroidered burgundy velvet cap with gold thread. Body tone: dusty sand.
ROW 3 (Fildişi Sahili): accessory family (it stays exactly as in the attached pictures): a bright orange wax-print head wrap tied in a bow. Body tone: sunny orange.
ROW 4 (Gana): accessory family (it stays exactly as in the attached pictures): a woven kente-pattern scarf in gold, black and burgundy. Body tone: golden yellow.
```

### YZ04: Nijerya, Kongo DC, Angola, Güney Afrika (saydam, 4 satır × 6 ifade)

Satır 1, Nijerya (NG): katlı şapka, nakışlı yaka; gövde tonu coral and teal.
Satır 2, Kongo DC (CD): rafya kumaş geometrik desen; gövde tonu earthy brown.
Satır 3, Angola (AO): geometrik baş bağı; gövde tonu ocean teal.
Satır 4, Güney Afrika (ZA): boncuk işi geometrik yaka; gövde tonu bright cobalt blue.

Ekler: `www/gorsel/hayalet-normal-ng.webp`, `www/gorsel/hayalet-mini-ng.webp`, `www/gorsel/hayalet-atici-ng.webp`, `www/gorsel/hayalet-normal-cd.webp`, `www/gorsel/hayalet-mini-cd.webp`, `www/gorsel/hayalet-atici-cd.webp`, `www/gorsel/hayalet-normal-ao.webp`, `www/gorsel/hayalet-mini-ao.webp`, `www/gorsel/hayalet-atici-ao.webp`, `www/gorsel/hayalet-normal-za.webp`, `www/gorsel/hayalet-mini-za.webp`, `www/gorsel/hayalet-atici-za.webp`.
Kesim: satırlar sırasıyla NG, CD, AO, ZA; sütunlar normal-kırpma, normal-acı, mini-kırpma, mini-acı, atıcı-kırpma, atıcı-acı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY exactly (only the face changes): pictures 1-3: the normal ghost, the mini ghost and the shooter ghost of ROW 1 (Nijerya); pictures 4-6: the normal ghost, the mini ghost and the shooter ghost of ROW 2 (Kongo DC); pictures 7-9: the normal ghost, the mini ghost and the shooter ghost of ROW 3 (Angola); pictures 10-12: the normal ghost, the mini ghost and the shooter ghost of ROW 4 (Güney Afrika).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet YZ04: FACE EXPRESSION FRAMES of the ordinary ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 24 in total, nothing else. In every row the three ghost types are drawn at
the SAME height, about 75 percent of the cell height, each at the size and proportion of its attached picture.

THE SIX COLUMNS (the same in every row): column 1 = the NORMAL ghost, BLINK; column 2 = the NORMAL ghost, PAIN / SURPRISE; column 3 = the
MINI ghost, BLINK; column 4 = the MINI ghost, PAIN / SURPRISE; column 5 = the SHOOTER ghost, BLINK; column 6 = the SHOOTER ghost, PAIN /
SURPRISE. The normal, the mini and the shooter of a row are the three attached pictures of that row.
EXPRESSION "BLINK" (columns 1, 3 and 5): the SAME ghost in the middle of a blink. Both eyes are CLOSED: each eye becomes a short, smooth dark curved line (a gentle downward arc, like a sleepy or happy closed eye) at exactly the place of the former eye, with the same dark colour and line weight as the eyes had. The mouth stays exactly as in the attached picture. The eyebrows (if the attached ghost has them) stay exactly where and how they are. For the SHOOTER ghost (column 5) keep the angry slanted eyebrows and make the eyes two short closed angry lines directly under them (NOT open eyes, NOT a smile). Nothing else on the face changes.
EXPRESSION "PAIN / SURPRISE" (columns 2, 4 and 6): the SAME ghost the moment it is hit. The eyes become BIG: large, round, wide-open eyes, about 1.6 times the size of the attached eyes, dark with one small white highlight each, at the same place, or two clear dark "X" crosses of the same size (use the wide-open round eyes for ALL ghosts so every column reads alike). The mouth becomes a wide, round open "O" (clearly bigger than the attached mouth, dark, with a tiny pink tongue visible at the bottom). If the attached ghost has eyebrows (the shooter has angry slanted ones) they are LIFTED into a shocked high arch instead. The SHOOTER column 6 must show the same wide-open round shocked eyes and round O mouth as the others, with NO smile and NO happy closed arcs anywhere. Nothing else changes; no tears, no sweat drops, no stars, no sparks, no motion lines, no extra objects of any kind.
PROPORTIONS: keep each ghost as SLIM and tall as its attached picture (the normal ghost is about 0.8 as wide as tall, the mini ghost and the shooter likewise as attached); do not make any ghost rounder, wider or squatter than its attached picture. ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a perfect twin): the body, outline, colours, shading, highlights, hem shape, accessory (hat, scarf, flower, sash, ribbon: whatever the attached picture has), pose, size and position of every ghost stay IDENTICAL to the attached picture of the same row and type, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or re-proportion anything else. Do not add or remove any accessory, horn, tooth or arm.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Nijerya): accessory family (it stays exactly as in the attached pictures): a soft folded cap and a bold turquoise-and-white embroidered collar. Body tone: coral and teal.
ROW 2 (Kongo DC): accessory family (it stays exactly as in the attached pictures): a cap with geometric cut-pile raffia-cloth patterns in brown and cream. Body tone: earthy brown.
ROW 3 (Angola): accessory family (it stays exactly as in the attached pictures): a red-and-yellow geometric-print head wrap. Body tone: ocean teal.
ROW 4 (Güney Afrika): accessory family (it stays exactly as in the attached pictures): a wide bright beadwork collar made of colourful geometric rectangles. Body tone: bright cobalt blue.
```

### YZ05: Mozambik, Madagaskar, Tanzanya, Uganda (saydam, 4 satır × 6 ifade)

Satır 1, Mozambik (MZ): capulana baş bağı; gövde tonu sea green.
Satır 2, Madagaskar (MG): hasır şapka, kızıl toprak; gövde tonu red-clay terracotta.
Satır 3, Tanzanya (TZ): kanga baş bağı; gövde tonu violet purple.
Satır 4, Uganda (UG): omuz şalı ve pileli kuşak; gövde tonu rose pink.

Ekler: `www/gorsel/hayalet-normal-mz.webp`, `www/gorsel/hayalet-mini-mz.webp`, `www/gorsel/hayalet-atici-mz.webp`, `www/gorsel/hayalet-normal-mg.webp`, `www/gorsel/hayalet-mini-mg.webp`, `www/gorsel/hayalet-atici-mg.webp`, `www/gorsel/hayalet-normal-tz.webp`, `www/gorsel/hayalet-mini-tz.webp`, `www/gorsel/hayalet-atici-tz.webp`, `www/gorsel/hayalet-normal-ug.webp`, `www/gorsel/hayalet-mini-ug.webp`, `www/gorsel/hayalet-atici-ug.webp`.
Kesim: satırlar sırasıyla MZ, MG, TZ, UG; sütunlar normal-kırpma, normal-acı, mini-kırpma, mini-acı, atıcı-kırpma, atıcı-acı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY exactly (only the face changes): pictures 1-3: the normal ghost, the mini ghost and the shooter ghost of ROW 1 (Mozambik); pictures 4-6: the normal ghost, the mini ghost and the shooter ghost of ROW 2 (Madagaskar); pictures 7-9: the normal ghost, the mini ghost and the shooter ghost of ROW 3 (Tanzanya); pictures 10-12: the normal ghost, the mini ghost and the shooter ghost of ROW 4 (Uganda).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet YZ05: FACE EXPRESSION FRAMES of the ordinary ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 24 in total, nothing else. In every row the three ghost types are drawn at
the SAME height, about 75 percent of the cell height, each at the size and proportion of its attached picture.

THE SIX COLUMNS (the same in every row): column 1 = the NORMAL ghost, BLINK; column 2 = the NORMAL ghost, PAIN / SURPRISE; column 3 = the
MINI ghost, BLINK; column 4 = the MINI ghost, PAIN / SURPRISE; column 5 = the SHOOTER ghost, BLINK; column 6 = the SHOOTER ghost, PAIN /
SURPRISE. The normal, the mini and the shooter of a row are the three attached pictures of that row.
EXPRESSION "BLINK" (columns 1, 3 and 5): the SAME ghost in the middle of a blink. Both eyes are CLOSED: each eye becomes a short, smooth dark curved line (a gentle downward arc, like a sleepy or happy closed eye) at exactly the place of the former eye, with the same dark colour and line weight as the eyes had. The mouth stays exactly as in the attached picture. The eyebrows (if the attached ghost has them) stay exactly where and how they are. For the SHOOTER ghost (column 5) keep the angry slanted eyebrows and make the eyes two short closed angry lines directly under them (NOT open eyes, NOT a smile). Nothing else on the face changes.
EXPRESSION "PAIN / SURPRISE" (columns 2, 4 and 6): the SAME ghost the moment it is hit. The eyes become BIG: large, round, wide-open eyes, about 1.6 times the size of the attached eyes, dark with one small white highlight each, at the same place, or two clear dark "X" crosses of the same size (use the wide-open round eyes for ALL ghosts so every column reads alike). The mouth becomes a wide, round open "O" (clearly bigger than the attached mouth, dark, with a tiny pink tongue visible at the bottom). If the attached ghost has eyebrows (the shooter has angry slanted ones) they are LIFTED into a shocked high arch instead. The SHOOTER column 6 must show the same wide-open round shocked eyes and round O mouth as the others, with NO smile and NO happy closed arcs anywhere. Nothing else changes; no tears, no sweat drops, no stars, no sparks, no motion lines, no extra objects of any kind.
PROPORTIONS: keep each ghost as SLIM and tall as its attached picture (the normal ghost is about 0.8 as wide as tall, the mini ghost and the shooter likewise as attached); do not make any ghost rounder, wider or squatter than its attached picture. ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a perfect twin): the body, outline, colours, shading, highlights, hem shape, accessory (hat, scarf, flower, sash, ribbon: whatever the attached picture has), pose, size and position of every ghost stay IDENTICAL to the attached picture of the same row and type, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or re-proportion anything else. Do not add or remove any accessory, horn, tooth or arm.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Mozambik): accessory family (it stays exactly as in the attached pictures): a capulana-cloth head wrap in turquoise and orange with white dots. Body tone: sea green.
ROW 2 (Madagaskar): accessory family (it stays exactly as in the attached pictures): a woven straw hat and a small red-earth coloured poncho. Body tone: red-clay terracotta.
ROW 3 (Tanzanya): accessory family (it stays exactly as in the attached pictures): a kanga-cloth head wrap in purple and yellow with bold circles. Body tone: violet purple.
ROW 4 (Uganda): accessory family (it stays exactly as in the attached pictures): a soft pink-and-cream shoulder wrap with a pleated sash. Body tone: rose pink.
```

### YZ06: Kenya, Etiyopya, Sudan, Mısır (saydam, 4 satır × 6 ifade)

Satır 1, Kenya (KE): boncuk yaka ve alın bandı; gövde tonu savanna red.
Satır 2, Etiyopya (ET): yeşil-altın bordürlü dokuma şal; gövde tonu warm coffee brown.
Satır 3, Sudan (SD): pamuk omuz örtüsü; gövde tonu pale desert cream.
Satır 4, Mısır (EG): çizgili başlık, lotus rozet; gövde tonu nile turquoise.

Ekler: `www/gorsel/hayalet-normal-ke.webp`, `www/gorsel/hayalet-mini-ke.webp`, `www/gorsel/hayalet-atici-ke.webp`, `www/gorsel/hayalet-normal-et.webp`, `www/gorsel/hayalet-mini-et.webp`, `www/gorsel/hayalet-atici-et.webp`, `www/gorsel/hayalet-normal-sd.webp`, `www/gorsel/hayalet-mini-sd.webp`, `www/gorsel/hayalet-atici-sd.webp`, `www/gorsel/hayalet-normal-eg.webp`, `www/gorsel/hayalet-mini-eg.webp`, `www/gorsel/hayalet-atici-eg.webp`.
Kesim: satırlar sırasıyla KE, ET, SD, EG; sütunlar normal-kırpma, normal-acı, mini-kırpma, mini-acı, atıcı-kırpma, atıcı-acı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY exactly (only the face changes): pictures 1-3: the normal ghost, the mini ghost and the shooter ghost of ROW 1 (Kenya); pictures 4-6: the normal ghost, the mini ghost and the shooter ghost of ROW 2 (Etiyopya); pictures 7-9: the normal ghost, the mini ghost and the shooter ghost of ROW 3 (Sudan); pictures 10-12: the normal ghost, the mini ghost and the shooter ghost of ROW 4 (Mısır).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet YZ06: FACE EXPRESSION FRAMES of the ordinary ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 24 in total, nothing else. In every row the three ghost types are drawn at
the SAME height, about 75 percent of the cell height, each at the size and proportion of its attached picture.

THE SIX COLUMNS (the same in every row): column 1 = the NORMAL ghost, BLINK; column 2 = the NORMAL ghost, PAIN / SURPRISE; column 3 = the
MINI ghost, BLINK; column 4 = the MINI ghost, PAIN / SURPRISE; column 5 = the SHOOTER ghost, BLINK; column 6 = the SHOOTER ghost, PAIN /
SURPRISE. The normal, the mini and the shooter of a row are the three attached pictures of that row.
EXPRESSION "BLINK" (columns 1, 3 and 5): the SAME ghost in the middle of a blink. Both eyes are CLOSED: each eye becomes a short, smooth dark curved line (a gentle downward arc, like a sleepy or happy closed eye) at exactly the place of the former eye, with the same dark colour and line weight as the eyes had. The mouth stays exactly as in the attached picture. The eyebrows (if the attached ghost has them) stay exactly where and how they are. For the SHOOTER ghost (column 5) keep the angry slanted eyebrows and make the eyes two short closed angry lines directly under them (NOT open eyes, NOT a smile). Nothing else on the face changes.
EXPRESSION "PAIN / SURPRISE" (columns 2, 4 and 6): the SAME ghost the moment it is hit. The eyes become BIG: large, round, wide-open eyes, about 1.6 times the size of the attached eyes, dark with one small white highlight each, at the same place, or two clear dark "X" crosses of the same size (use the wide-open round eyes for ALL ghosts so every column reads alike). The mouth becomes a wide, round open "O" (clearly bigger than the attached mouth, dark, with a tiny pink tongue visible at the bottom). If the attached ghost has eyebrows (the shooter has angry slanted ones) they are LIFTED into a shocked high arch instead. The SHOOTER column 6 must show the same wide-open round shocked eyes and round O mouth as the others, with NO smile and NO happy closed arcs anywhere. Nothing else changes; no tears, no sweat drops, no stars, no sparks, no motion lines, no extra objects of any kind.
PROPORTIONS: keep each ghost as SLIM and tall as its attached picture (the normal ghost is about 0.8 as wide as tall, the mini ghost and the shooter likewise as attached); do not make any ghost rounder, wider or squatter than its attached picture. ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a perfect twin): the body, outline, colours, shading, highlights, hem shape, accessory (hat, scarf, flower, sash, ribbon: whatever the attached picture has), pose, size and position of every ghost stay IDENTICAL to the attached picture of the same row and type, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or re-proportion anything else. Do not add or remove any accessory, horn, tooth or arm.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Kenya): accessory family (it stays exactly as in the attached pictures): a wide beaded collar and head band in red, blue and yellow beads. Body tone: savanna red.
ROW 2 (Etiyopya): accessory family (it stays exactly as in the attached pictures): a white woven shawl with a green-and-gold woven border. Body tone: warm coffee brown.
ROW 3 (Sudan): accessory family (it stays exactly as in the attached pictures): a light white cotton shoulder cloth and a woven straw medallion. Body tone: pale desert cream.
ROW 4 (Mısır): accessory family (it stays exactly as in the attached pictures): a striped blue-and-gold headcloth with a small lotus-flower badge. Body tone: nile turquoise.
```

### YZ07: Yemen, Suudi Arabistan, Filistin, Irak (saydam, 4 satır × 6 ifade)

Satır 1, Yemen (YE): dokuma kuşak ve yün kep; gövde tonu honey brown.
Satır 2, Suudi Arabistan (SA): hurma lifi şapka, sadu kuşak; gövde tonu sandy gold.
Satır 3, Filistin (PS): çapraz dikiş işleme, zeytin dalı; gövde tonu olive green.
Satır 4, Irak (IQ): kamış şapka, dokuma atkı; gövde tonu date-palm gold.

Ekler: `www/gorsel/hayalet-normal-ye.webp`, `www/gorsel/hayalet-mini-ye.webp`, `www/gorsel/hayalet-atici-ye.webp`, `www/gorsel/hayalet-normal-sa.webp`, `www/gorsel/hayalet-mini-sa.webp`, `www/gorsel/hayalet-atici-sa.webp`, `www/gorsel/hayalet-normal-ps.webp`, `www/gorsel/hayalet-mini-ps.webp`, `www/gorsel/hayalet-atici-ps.webp`, `www/gorsel/hayalet-normal-iq.webp`, `www/gorsel/hayalet-mini-iq.webp`, `www/gorsel/hayalet-atici-iq.webp`.
Kesim: satırlar sırasıyla YE, SA, PS, IQ; sütunlar normal-kırpma, normal-acı, mini-kırpma, mini-acı, atıcı-kırpma, atıcı-acı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY exactly (only the face changes): pictures 1-3: the normal ghost, the mini ghost and the shooter ghost of ROW 1 (Yemen); pictures 4-6: the normal ghost, the mini ghost and the shooter ghost of ROW 2 (Suudi Arabistan); pictures 7-9: the normal ghost, the mini ghost and the shooter ghost of ROW 3 (Filistin); pictures 10-12: the normal ghost, the mini ghost and the shooter ghost of ROW 4 (Irak).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet YZ07: FACE EXPRESSION FRAMES of the ordinary ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 24 in total, nothing else. In every row the three ghost types are drawn at
the SAME height, about 75 percent of the cell height, each at the size and proportion of its attached picture.

THE SIX COLUMNS (the same in every row): column 1 = the NORMAL ghost, BLINK; column 2 = the NORMAL ghost, PAIN / SURPRISE; column 3 = the
MINI ghost, BLINK; column 4 = the MINI ghost, PAIN / SURPRISE; column 5 = the SHOOTER ghost, BLINK; column 6 = the SHOOTER ghost, PAIN /
SURPRISE. The normal, the mini and the shooter of a row are the three attached pictures of that row.
EXPRESSION "BLINK" (columns 1, 3 and 5): the SAME ghost in the middle of a blink. Both eyes are CLOSED: each eye becomes a short, smooth dark curved line (a gentle downward arc, like a sleepy or happy closed eye) at exactly the place of the former eye, with the same dark colour and line weight as the eyes had. The mouth stays exactly as in the attached picture. The eyebrows (if the attached ghost has them) stay exactly where and how they are. For the SHOOTER ghost (column 5) keep the angry slanted eyebrows and make the eyes two short closed angry lines directly under them (NOT open eyes, NOT a smile). Nothing else on the face changes.
EXPRESSION "PAIN / SURPRISE" (columns 2, 4 and 6): the SAME ghost the moment it is hit. The eyes become BIG: large, round, wide-open eyes, about 1.6 times the size of the attached eyes, dark with one small white highlight each, at the same place, or two clear dark "X" crosses of the same size (use the wide-open round eyes for ALL ghosts so every column reads alike). The mouth becomes a wide, round open "O" (clearly bigger than the attached mouth, dark, with a tiny pink tongue visible at the bottom). If the attached ghost has eyebrows (the shooter has angry slanted ones) they are LIFTED into a shocked high arch instead. The SHOOTER column 6 must show the same wide-open round shocked eyes and round O mouth as the others, with NO smile and NO happy closed arcs anywhere. Nothing else changes; no tears, no sweat drops, no stars, no sparks, no motion lines, no extra objects of any kind.
PROPORTIONS: keep each ghost as SLIM and tall as its attached picture (the normal ghost is about 0.8 as wide as tall, the mini ghost and the shooter likewise as attached); do not make any ghost rounder, wider or squatter than its attached picture. ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a perfect twin): the body, outline, colours, shading, highlights, hem shape, accessory (hat, scarf, flower, sash, ribbon: whatever the attached picture has), pose, size and position of every ghost stay IDENTICAL to the attached picture of the same row and type, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or re-proportion anything else. Do not add or remove any accessory, horn, tooth or arm.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Yemen): accessory family (it stays exactly as in the attached pictures): a striped hand-woven sash with a plain round brass buckle (no dagger, no knife, no weapon of any kind) and a small round brown wool cap. Body tone: honey brown.
ROW 2 (Suudi Arabistan): accessory family (it stays exactly as in the attached pictures): a small date-palm-fibre woven hat and a red, black and cream woven belt with a plain round buckle (no dagger, no knife, no weapon of any kind). Body tone: sandy gold.
ROW 3 (Filistin): accessory family (it stays exactly as in the attached pictures): a small wreath of olive leaves on the head and a collar with red-and-orange cross-stitch embroidery; NO checkered or patterned headscarf of any kind and no scarf over the head. Body tone: olive green.
ROW 4 (Irak): accessory family (it stays exactly as in the attached pictures): a woven reed hat and a river-blue woven scarf. Body tone: date-palm gold.
```

### YZ08: İran, Özbekistan, Afganistan, Pakistan (saydam, 4 satır × 6 ifade)

Satır 1, İran (IR): kilim desenli kep; gövde tonu turquoise.
Satır 2, Özbekistan (UZ): ikat şal ve nakışlı kep; gövde tonu azure blue.
Satır 3, Afganistan (AF): aynalı işleme yaka ve kep; gövde tonu ruby red.
Satır 4, Pakistan (PK): ajrak şalı, boyalı çiçek; gövde tonu marigold yellow.

Ekler: `www/gorsel/hayalet-normal-ir.webp`, `www/gorsel/hayalet-mini-ir.webp`, `www/gorsel/hayalet-atici-ir.webp`, `www/gorsel/hayalet-normal-uz.webp`, `www/gorsel/hayalet-mini-uz.webp`, `www/gorsel/hayalet-atici-uz.webp`, `www/gorsel/hayalet-normal-af.webp`, `www/gorsel/hayalet-mini-af.webp`, `www/gorsel/hayalet-atici-af.webp`, `www/gorsel/hayalet-normal-pk.webp`, `www/gorsel/hayalet-mini-pk.webp`, `www/gorsel/hayalet-atici-pk.webp`.
Kesim: satırlar sırasıyla IR, UZ, AF, PK; sütunlar normal-kırpma, normal-acı, mini-kırpma, mini-acı, atıcı-kırpma, atıcı-acı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY exactly (only the face changes): pictures 1-3: the normal ghost, the mini ghost and the shooter ghost of ROW 1 (İran); pictures 4-6: the normal ghost, the mini ghost and the shooter ghost of ROW 2 (Özbekistan); pictures 7-9: the normal ghost, the mini ghost and the shooter ghost of ROW 3 (Afganistan); pictures 10-12: the normal ghost, the mini ghost and the shooter ghost of ROW 4 (Pakistan).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet YZ08: FACE EXPRESSION FRAMES of the ordinary ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 24 in total, nothing else. In every row the three ghost types are drawn at
the SAME height, about 75 percent of the cell height, each at the size and proportion of its attached picture.

THE SIX COLUMNS (the same in every row): column 1 = the NORMAL ghost, BLINK; column 2 = the NORMAL ghost, PAIN / SURPRISE; column 3 = the
MINI ghost, BLINK; column 4 = the MINI ghost, PAIN / SURPRISE; column 5 = the SHOOTER ghost, BLINK; column 6 = the SHOOTER ghost, PAIN /
SURPRISE. The normal, the mini and the shooter of a row are the three attached pictures of that row.
EXPRESSION "BLINK" (columns 1, 3 and 5): the SAME ghost in the middle of a blink. Both eyes are CLOSED: each eye becomes a short, smooth dark curved line (a gentle downward arc, like a sleepy or happy closed eye) at exactly the place of the former eye, with the same dark colour and line weight as the eyes had. The mouth stays exactly as in the attached picture. The eyebrows (if the attached ghost has them) stay exactly where and how they are. For the SHOOTER ghost (column 5) keep the angry slanted eyebrows and make the eyes two short closed angry lines directly under them (NOT open eyes, NOT a smile). Nothing else on the face changes.
EXPRESSION "PAIN / SURPRISE" (columns 2, 4 and 6): the SAME ghost the moment it is hit. The eyes become BIG: large, round, wide-open eyes, about 1.6 times the size of the attached eyes, dark with one small white highlight each, at the same place, or two clear dark "X" crosses of the same size (use the wide-open round eyes for ALL ghosts so every column reads alike). The mouth becomes a wide, round open "O" (clearly bigger than the attached mouth, dark, with a tiny pink tongue visible at the bottom). If the attached ghost has eyebrows (the shooter has angry slanted ones) they are LIFTED into a shocked high arch instead. The SHOOTER column 6 must show the same wide-open round shocked eyes and round O mouth as the others, with NO smile and NO happy closed arcs anywhere. Nothing else changes; no tears, no sweat drops, no stars, no sparks, no motion lines, no extra objects of any kind.
PROPORTIONS: keep each ghost as SLIM and tall as its attached picture (the normal ghost is about 0.8 as wide as tall, the mini ghost and the shooter likewise as attached); do not make any ghost rounder, wider or squatter than its attached picture. ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a perfect twin): the body, outline, colours, shading, highlights, hem shape, accessory (hat, scarf, flower, sash, ribbon: whatever the attached picture has), pose, size and position of every ghost stay IDENTICAL to the attached picture of the same row and type, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or re-proportion anything else. Do not add or remove any accessory, horn, tooth or arm.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (İran): accessory family (it stays exactly as in the attached pictures): a small cap in a geometric kilim pattern in turquoise and yellow. Body tone: turquoise.
ROW 2 (Özbekistan): accessory family (it stays exactly as in the attached pictures): an ikat-patterned shawl and a small square embroidered cap. Body tone: azure blue.
ROW 3 (Afganistan): accessory family (it stays exactly as in the attached pictures): a collar with tiny mirror-embroidery and a small mirrored cap in red. Body tone: ruby red.
ROW 4 (Pakistan): accessory family (it stays exactly as in the attached pictures): a deep-blue and crimson block-print ajrak shawl and a small painted-flower badge. Body tone: marigold yellow.
```

### YZ09: Hindistan, Bangladeş, Myanmar, Tayland (saydam, 4 satır × 6 ifade)

Satır 1, Hindistan (IN): altın kenarlı ipek şal; gövde tonu blossom pink.
Satır 2, Bangladeş (BD): kantha dikişli atkı, nilüfer; gövde tonu river green-blue.
Satır 3, Myanmar (MM): ipek baş sargısı; gövde tonu orchid purple.
Satır 4, Tayland (TH): ipek kuşak ve orkide; gövde tonu tangerine orange.

Ekler: `www/gorsel/hayalet-normal-in.webp`, `www/gorsel/hayalet-mini-in.webp`, `www/gorsel/hayalet-atici-in.webp`, `www/gorsel/hayalet-normal-bd.webp`, `www/gorsel/hayalet-mini-bd.webp`, `www/gorsel/hayalet-atici-bd.webp`, `www/gorsel/hayalet-normal-mm.webp`, `www/gorsel/hayalet-mini-mm.webp`, `www/gorsel/hayalet-atici-mm.webp`, `www/gorsel/hayalet-normal-th.webp`, `www/gorsel/hayalet-mini-th.webp`, `www/gorsel/hayalet-atici-th.webp`.
Kesim: satırlar sırasıyla IN, BD, MM, TH; sütunlar normal-kırpma, normal-acı, mini-kırpma, mini-acı, atıcı-kırpma, atıcı-acı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY exactly (only the face changes): pictures 1-3: the normal ghost, the mini ghost and the shooter ghost of ROW 1 (Hindistan); pictures 4-6: the normal ghost, the mini ghost and the shooter ghost of ROW 2 (Bangladeş); pictures 7-9: the normal ghost, the mini ghost and the shooter ghost of ROW 3 (Myanmar); pictures 10-12: the normal ghost, the mini ghost and the shooter ghost of ROW 4 (Tayland).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet YZ09: FACE EXPRESSION FRAMES of the ordinary ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 24 in total, nothing else. In every row the three ghost types are drawn at
the SAME height, about 75 percent of the cell height, each at the size and proportion of its attached picture.

THE SIX COLUMNS (the same in every row): column 1 = the NORMAL ghost, BLINK; column 2 = the NORMAL ghost, PAIN / SURPRISE; column 3 = the
MINI ghost, BLINK; column 4 = the MINI ghost, PAIN / SURPRISE; column 5 = the SHOOTER ghost, BLINK; column 6 = the SHOOTER ghost, PAIN /
SURPRISE. The normal, the mini and the shooter of a row are the three attached pictures of that row.
EXPRESSION "BLINK" (columns 1, 3 and 5): the SAME ghost in the middle of a blink. Both eyes are CLOSED: each eye becomes a short, smooth dark curved line (a gentle downward arc, like a sleepy or happy closed eye) at exactly the place of the former eye, with the same dark colour and line weight as the eyes had. The mouth stays exactly as in the attached picture. The eyebrows (if the attached ghost has them) stay exactly where and how they are. For the SHOOTER ghost (column 5) keep the angry slanted eyebrows and make the eyes two short closed angry lines directly under them (NOT open eyes, NOT a smile). Nothing else on the face changes.
EXPRESSION "PAIN / SURPRISE" (columns 2, 4 and 6): the SAME ghost the moment it is hit. The eyes become BIG: large, round, wide-open eyes, about 1.6 times the size of the attached eyes, dark with one small white highlight each, at the same place, or two clear dark "X" crosses of the same size (use the wide-open round eyes for ALL ghosts so every column reads alike). The mouth becomes a wide, round open "O" (clearly bigger than the attached mouth, dark, with a tiny pink tongue visible at the bottom). If the attached ghost has eyebrows (the shooter has angry slanted ones) they are LIFTED into a shocked high arch instead. The SHOOTER column 6 must show the same wide-open round shocked eyes and round O mouth as the others, with NO smile and NO happy closed arcs anywhere. Nothing else changes; no tears, no sweat drops, no stars, no sparks, no motion lines, no extra objects of any kind.
PROPORTIONS: keep each ghost as SLIM and tall as its attached picture (the normal ghost is about 0.8 as wide as tall, the mini ghost and the shooter likewise as attached); do not make any ghost rounder, wider or squatter than its attached picture. ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a perfect twin): the body, outline, colours, shading, highlights, hem shape, accessory (hat, scarf, flower, sash, ribbon: whatever the attached picture has), pose, size and position of every ghost stay IDENTICAL to the attached picture of the same row and type, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or re-proportion anything else. Do not add or remove any accessory, horn, tooth or arm.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Hindistan): accessory family (it stays exactly as in the attached pictures): a gold-bordered pink and orange silk scarf wrapped over the head. Body tone: blossom pink.
ROW 2 (Bangladeş): accessory family (it stays exactly as in the attached pictures): a patchwork kantha-stitch scarf in blue and cream and a small water-lily badge. Body tone: river green-blue.
ROW 3 (Myanmar): accessory family (it stays exactly as in the attached pictures): a pleated silk head wrap with a wing-shaped knot in gold and purple. Body tone: orchid purple.
ROW 4 (Tayland): accessory family (it stays exactly as in the attached pictures): an orange-and-gold silk sash and a tiny orchid flower in the hair. Body tone: tangerine orange.
```

### YZ10: Malezya, Endonezya, Filipinler, Vietnam (saydam, 4 satır × 6 ifade)

Satır 1, Malezya (MY): songket altın dokuma başlık; gövde tonu lagoon teal.
Satır 2, Endonezya (ID): batik desenli başlık; gövde tonu leaf green.
Satır 3, Filipinler (PH): geniş hasır salakot; gövde tonu sky and sand.
Satır 4, Vietnam (VN): koni hasır şapka; gövde tonu golden yellow.

Ekler: `www/gorsel/hayalet-normal-my.webp`, `www/gorsel/hayalet-mini-my.webp`, `www/gorsel/hayalet-atici-my.webp`, `www/gorsel/hayalet-normal-id.webp`, `www/gorsel/hayalet-mini-id.webp`, `www/gorsel/hayalet-atici-id.webp`, `www/gorsel/hayalet-normal-ph.webp`, `www/gorsel/hayalet-mini-ph.webp`, `www/gorsel/hayalet-atici-ph.webp`, `www/gorsel/hayalet-normal-vn.webp`, `www/gorsel/hayalet-mini-vn.webp`, `www/gorsel/hayalet-atici-vn.webp`.
Kesim: satırlar sırasıyla MY, ID, PH, VN; sütunlar normal-kırpma, normal-acı, mini-kırpma, mini-acı, atıcı-kırpma, atıcı-acı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY exactly (only the face changes): pictures 1-3: the normal ghost, the mini ghost and the shooter ghost of ROW 1 (Malezya); pictures 4-6: the normal ghost, the mini ghost and the shooter ghost of ROW 2 (Endonezya); pictures 7-9: the normal ghost, the mini ghost and the shooter ghost of ROW 3 (Filipinler); pictures 10-12: the normal ghost, the mini ghost and the shooter ghost of ROW 4 (Vietnam).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet YZ10: FACE EXPRESSION FRAMES of the ordinary ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 24 in total, nothing else. In every row the three ghost types are drawn at
the SAME height, about 75 percent of the cell height, each at the size and proportion of its attached picture.

THE SIX COLUMNS (the same in every row): column 1 = the NORMAL ghost, BLINK; column 2 = the NORMAL ghost, PAIN / SURPRISE; column 3 = the
MINI ghost, BLINK; column 4 = the MINI ghost, PAIN / SURPRISE; column 5 = the SHOOTER ghost, BLINK; column 6 = the SHOOTER ghost, PAIN /
SURPRISE. The normal, the mini and the shooter of a row are the three attached pictures of that row.
EXPRESSION "BLINK" (columns 1, 3 and 5): the SAME ghost in the middle of a blink. Both eyes are CLOSED: each eye becomes a short, smooth dark curved line (a gentle downward arc, like a sleepy or happy closed eye) at exactly the place of the former eye, with the same dark colour and line weight as the eyes had. The mouth stays exactly as in the attached picture. The eyebrows (if the attached ghost has them) stay exactly where and how they are. For the SHOOTER ghost (column 5) keep the angry slanted eyebrows and make the eyes two short closed angry lines directly under them (NOT open eyes, NOT a smile). Nothing else on the face changes.
EXPRESSION "PAIN / SURPRISE" (columns 2, 4 and 6): the SAME ghost the moment it is hit. The eyes become BIG: large, round, wide-open eyes, about 1.6 times the size of the attached eyes, dark with one small white highlight each, at the same place, or two clear dark "X" crosses of the same size (use the wide-open round eyes for ALL ghosts so every column reads alike). The mouth becomes a wide, round open "O" (clearly bigger than the attached mouth, dark, with a tiny pink tongue visible at the bottom). If the attached ghost has eyebrows (the shooter has angry slanted ones) they are LIFTED into a shocked high arch instead. The SHOOTER column 6 must show the same wide-open round shocked eyes and round O mouth as the others, with NO smile and NO happy closed arcs anywhere. Nothing else changes; no tears, no sweat drops, no stars, no sparks, no motion lines, no extra objects of any kind.
PROPORTIONS: keep each ghost as SLIM and tall as its attached picture (the normal ghost is about 0.8 as wide as tall, the mini ghost and the shooter likewise as attached); do not make any ghost rounder, wider or squatter than its attached picture. ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a perfect twin): the body, outline, colours, shading, highlights, hem shape, accessory (hat, scarf, flower, sash, ribbon: whatever the attached picture has), pose, size and position of every ghost stay IDENTICAL to the attached picture of the same row and type, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or re-proportion anything else. Do not add or remove any accessory, horn, tooth or arm.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Malezya): accessory family (it stays exactly as in the attached pictures): a folded songket headcloth in gold and red thread. Body tone: lagoon teal.
ROW 2 (Endonezya): accessory family (it stays exactly as in the attached pictures): a small batik-patterned brown-and-cream head cap. Body tone: leaf green.
ROW 3 (Filipinler): accessory family (it stays exactly as in the attached pictures): a wide cone-shaped woven salakot hat in pale straw colour. Body tone: sky and sand.
ROW 4 (Vietnam): accessory family (it stays exactly as in the attached pictures): a cone-shaped woven palm-leaf hat with a ribbon. Body tone: golden yellow.
```

### YZ11: Çin, Güney Kore, Japonya, Rusya (saydam, 4 satır × 6 ifade)

Satır 1, Çin (CN): ipek düğüm kuşağı; gövde tonu lacquer red.
Satır 2, Güney Kore (KR): çok renkli şerit atkı ve kurdele; gövde tonu pastel pink-blue.
Satır 3, Japonya (JP): bohça bezi atkı, kiraz çiçeği; gövde tonu cherry blossom pink.
Satır 4, Rusya (RU): işlemeli başlık, mavi-beyaz desen; gövde tonu snow blue.

Ekler: `www/gorsel/hayalet-normal-cn.webp`, `www/gorsel/hayalet-mini-cn.webp`, `www/gorsel/hayalet-atici-cn.webp`, `www/gorsel/hayalet-normal-kr.webp`, `www/gorsel/hayalet-mini-kr.webp`, `www/gorsel/hayalet-atici-kr.webp`, `www/gorsel/hayalet-normal-jp.webp`, `www/gorsel/hayalet-mini-jp.webp`, `www/gorsel/hayalet-atici-jp.webp`, `www/gorsel/hayalet-normal-ru.webp`, `www/gorsel/hayalet-mini-ru.webp`, `www/gorsel/hayalet-atici-ru.webp`.
Kesim: satırlar sırasıyla CN, KR, JP, RU; sütunlar normal-kırpma, normal-acı, mini-kırpma, mini-acı, atıcı-kırpma, atıcı-acı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY exactly (only the face changes): pictures 1-3: the normal ghost, the mini ghost and the shooter ghost of ROW 1 (Çin); pictures 4-6: the normal ghost, the mini ghost and the shooter ghost of ROW 2 (Güney Kore); pictures 7-9: the normal ghost, the mini ghost and the shooter ghost of ROW 3 (Japonya); pictures 10-12: the normal ghost, the mini ghost and the shooter ghost of ROW 4 (Rusya).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet YZ11: FACE EXPRESSION FRAMES of the ordinary ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 24 in total, nothing else. In every row the three ghost types are drawn at
the SAME height, about 75 percent of the cell height, each at the size and proportion of its attached picture.

THE SIX COLUMNS (the same in every row): column 1 = the NORMAL ghost, BLINK; column 2 = the NORMAL ghost, PAIN / SURPRISE; column 3 = the
MINI ghost, BLINK; column 4 = the MINI ghost, PAIN / SURPRISE; column 5 = the SHOOTER ghost, BLINK; column 6 = the SHOOTER ghost, PAIN /
SURPRISE. The normal, the mini and the shooter of a row are the three attached pictures of that row.
EXPRESSION "BLINK" (columns 1, 3 and 5): the SAME ghost in the middle of a blink. Both eyes are CLOSED: each eye becomes a short, smooth dark curved line (a gentle downward arc, like a sleepy or happy closed eye) at exactly the place of the former eye, with the same dark colour and line weight as the eyes had. The mouth stays exactly as in the attached picture. The eyebrows (if the attached ghost has them) stay exactly where and how they are. For the SHOOTER ghost (column 5) keep the angry slanted eyebrows and make the eyes two short closed angry lines directly under them (NOT open eyes, NOT a smile). Nothing else on the face changes.
EXPRESSION "PAIN / SURPRISE" (columns 2, 4 and 6): the SAME ghost the moment it is hit. The eyes become BIG: large, round, wide-open eyes, about 1.6 times the size of the attached eyes, dark with one small white highlight each, at the same place, or two clear dark "X" crosses of the same size (use the wide-open round eyes for ALL ghosts so every column reads alike). The mouth becomes a wide, round open "O" (clearly bigger than the attached mouth, dark, with a tiny pink tongue visible at the bottom). If the attached ghost has eyebrows (the shooter has angry slanted ones) they are LIFTED into a shocked high arch instead. The SHOOTER column 6 must show the same wide-open round shocked eyes and round O mouth as the others, with NO smile and NO happy closed arcs anywhere. Nothing else changes; no tears, no sweat drops, no stars, no sparks, no motion lines, no extra objects of any kind.
PROPORTIONS: keep each ghost as SLIM and tall as its attached picture (the normal ghost is about 0.8 as wide as tall, the mini ghost and the shooter likewise as attached); do not make any ghost rounder, wider or squatter than its attached picture. ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a perfect twin): the body, outline, colours, shading, highlights, hem shape, accessory (hat, scarf, flower, sash, ribbon: whatever the attached picture has), pose, size and position of every ghost stay IDENTICAL to the attached picture of the same row and type, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or re-proportion anything else. Do not add or remove any accessory, horn, tooth or arm.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Çin): accessory family (it stays exactly as in the attached pictures): a red-and-gold silk knot sash and a round stand-up collar. Body tone: lacquer red.
ROW 2 (Güney Kore): accessory family (it stays exactly as in the attached pictures): a rainbow-striped sleeve-band scarf and two long pastel ribbon tails. Body tone: pastel pink-blue.
ROW 3 (Japonya): accessory family (it stays exactly as in the attached pictures): a navy-and-pink wrapping-cloth scarf and a cherry-blossom hair clip. Body tone: cherry blossom pink.
ROW 4 (Rusya): accessory family (it stays exactly as in the attached pictures): a small embroidered gold-and-teal half-crown headpiece and a blue-and-white painted-pattern scarf. Body tone: snow blue.
```

### YZ12: Kanada, ABD, Meksika, Kolombiya (saydam, 4 satır × 6 ifade)

Satır 1, Kanada (CA): kürklü şapka, kareli atkı; gövde tonu cream and red.
Satır 2, ABD (US): kovboy şapkası, bandana; gövde tonu desert orange.
Satır 3, Meksika (MX): sombrero, kâğıt süs; gövde tonu magenta pink and teal.
Satır 4, Kolombiya (CO): desenli hasır şapka; gövde tonu emerald green.

Ekler: `www/gorsel/hayalet-normal-ca.webp`, `www/gorsel/hayalet-mini-ca.webp`, `www/gorsel/hayalet-atici-ca.webp`, `www/gorsel/hayalet-normal-us.webp`, `www/gorsel/hayalet-mini-us.webp`, `www/gorsel/hayalet-atici-us.webp`, `www/gorsel/hayalet-normal-mx.webp`, `www/gorsel/hayalet-mini-mx.webp`, `www/gorsel/hayalet-atici-mx.webp`, `www/gorsel/hayalet-normal-co.webp`, `www/gorsel/hayalet-mini-co.webp`, `www/gorsel/hayalet-atici-co.webp`.
Kesim: satırlar sırasıyla CA, US, MX, CO; sütunlar normal-kırpma, normal-acı, mini-kırpma, mini-acı, atıcı-kırpma, atıcı-acı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY exactly (only the face changes): pictures 1-3: the normal ghost, the mini ghost and the shooter ghost of ROW 1 (Kanada); pictures 4-6: the normal ghost, the mini ghost and the shooter ghost of ROW 2 (ABD); pictures 7-9: the normal ghost, the mini ghost and the shooter ghost of ROW 3 (Meksika); pictures 10-12: the normal ghost, the mini ghost and the shooter ghost of ROW 4 (Kolombiya).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet YZ12: FACE EXPRESSION FRAMES of the ordinary ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 24 in total, nothing else. In every row the three ghost types are drawn at
the SAME height, about 75 percent of the cell height, each at the size and proportion of its attached picture.

THE SIX COLUMNS (the same in every row): column 1 = the NORMAL ghost, BLINK; column 2 = the NORMAL ghost, PAIN / SURPRISE; column 3 = the
MINI ghost, BLINK; column 4 = the MINI ghost, PAIN / SURPRISE; column 5 = the SHOOTER ghost, BLINK; column 6 = the SHOOTER ghost, PAIN /
SURPRISE. The normal, the mini and the shooter of a row are the three attached pictures of that row.
EXPRESSION "BLINK" (columns 1, 3 and 5): the SAME ghost in the middle of a blink. Both eyes are CLOSED: each eye becomes a short, smooth dark curved line (a gentle downward arc, like a sleepy or happy closed eye) at exactly the place of the former eye, with the same dark colour and line weight as the eyes had. The mouth stays exactly as in the attached picture. The eyebrows (if the attached ghost has them) stay exactly where and how they are. For the SHOOTER ghost (column 5) keep the angry slanted eyebrows and make the eyes two short closed angry lines directly under them (NOT open eyes, NOT a smile). Nothing else on the face changes.
EXPRESSION "PAIN / SURPRISE" (columns 2, 4 and 6): the SAME ghost the moment it is hit. The eyes become BIG: large, round, wide-open eyes, about 1.6 times the size of the attached eyes, dark with one small white highlight each, at the same place, or two clear dark "X" crosses of the same size (use the wide-open round eyes for ALL ghosts so every column reads alike). The mouth becomes a wide, round open "O" (clearly bigger than the attached mouth, dark, with a tiny pink tongue visible at the bottom). If the attached ghost has eyebrows (the shooter has angry slanted ones) they are LIFTED into a shocked high arch instead. The SHOOTER column 6 must show the same wide-open round shocked eyes and round O mouth as the others, with NO smile and NO happy closed arcs anywhere. Nothing else changes; no tears, no sweat drops, no stars, no sparks, no motion lines, no extra objects of any kind.
PROPORTIONS: keep each ghost as SLIM and tall as its attached picture (the normal ghost is about 0.8 as wide as tall, the mini ghost and the shooter likewise as attached); do not make any ghost rounder, wider or squatter than its attached picture. ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a perfect twin): the body, outline, colours, shading, highlights, hem shape, accessory (hat, scarf, flower, sash, ribbon: whatever the attached picture has), pose, size and position of every ghost stay IDENTICAL to the attached picture of the same row and type, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or re-proportion anything else. Do not add or remove any accessory, horn, tooth or arm.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Kanada): accessory family (it stays exactly as in the attached pictures): a fur-trimmed ear-flap hat and a red-and-black checked scarf. Body tone: cream and red.
ROW 2 (ABD): accessory family (it stays exactly as in the attached pictures): a small wide-brim cowboy hat and a knotted bandana scarf. Body tone: desert orange.
ROW 3 (Meksika): accessory family (it stays exactly as in the attached pictures): a small wide-brim embroidered sombrero and a tiny strand of colourful paper-cut bunting. Body tone: magenta pink and teal.
ROW 4 (Kolombiya): accessory family (it stays exactly as in the attached pictures): a black-and-white patterned woven straw hat. Body tone: emerald green.
```

### YZ13: Peru, Brezilya, Arjantin, Klasik oyun (saydam, 4 satır × 6 ifade)

Satır 1, Peru (PE): kulaklı örgü kep; gövde tonu terracotta orange.
Satır 2, Brezilya (BR): tropik çiçek tacı; gövde tonu rainforest green.
Satır 3, Arjantin (AR): bere ve boyun bezi; gövde tonu copper gold.
Satır 4, Klasik oyun (GENEL): aksesuarsız genel hayalet; gövde tonu the exact soft lilac-purple of the attached generic ghosts.

Ekler: `www/gorsel/hayalet-normal-pe.webp`, `www/gorsel/hayalet-mini-pe.webp`, `www/gorsel/hayalet-atici-pe.webp`, `www/gorsel/hayalet-normal-br.webp`, `www/gorsel/hayalet-mini-br.webp`, `www/gorsel/hayalet-atici-br.webp`, `www/gorsel/hayalet-normal-ar.webp`, `www/gorsel/hayalet-mini-ar.webp`, `www/gorsel/hayalet-atici-ar.webp`, `www/gorsel/hayalet-normal.webp`, `www/gorsel/hayalet-mini.webp`, `www/gorsel/an-atici-saldiri-1.webp`.
Kesim: satırlar sırasıyla PE, BR, AR, GENEL; sütunlar normal-kırpma, normal-acı, mini-kırpma, mini-acı, atıcı-kırpma, atıcı-acı.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT ghosts to COPY exactly (only the face changes): pictures 1-3: the normal ghost, the mini ghost and the shooter ghost of ROW 1 (Peru); pictures 4-6: the normal ghost, the mini ghost and the shooter ghost of ROW 2 (Brezilya); pictures 7-9: the normal ghost, the mini ghost and the shooter ghost of ROW 3 (Arjantin); pictures 10-12: the normal ghost, the mini ghost and the shooter ghost of ROW 4 (Klasik oyun).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet YZ13: FACE EXPRESSION FRAMES of the ordinary ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px wide and 256 px tall). Each ROW is ONE country and each cell holds exactly ONE ghost, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Ghosts never touch, never overlap and never cross into a
neighbouring cell. Every ghost is ONE single connected object, 24 in total, nothing else. In every row the three ghost types are drawn at
the SAME height, about 75 percent of the cell height, each at the size and proportion of its attached picture.

THE SIX COLUMNS (the same in every row): column 1 = the NORMAL ghost, BLINK; column 2 = the NORMAL ghost, PAIN / SURPRISE; column 3 = the
MINI ghost, BLINK; column 4 = the MINI ghost, PAIN / SURPRISE; column 5 = the SHOOTER ghost, BLINK; column 6 = the SHOOTER ghost, PAIN /
SURPRISE. The normal, the mini and the shooter of a row are the three attached pictures of that row.
EXPRESSION "BLINK" (columns 1, 3 and 5): the SAME ghost in the middle of a blink. Both eyes are CLOSED: each eye becomes a short, smooth dark curved line (a gentle downward arc, like a sleepy or happy closed eye) at exactly the place of the former eye, with the same dark colour and line weight as the eyes had. The mouth stays exactly as in the attached picture. The eyebrows (if the attached ghost has them) stay exactly where and how they are. For the SHOOTER ghost (column 5) keep the angry slanted eyebrows and make the eyes two short closed angry lines directly under them (NOT open eyes, NOT a smile). Nothing else on the face changes.
EXPRESSION "PAIN / SURPRISE" (columns 2, 4 and 6): the SAME ghost the moment it is hit. The eyes become BIG: large, round, wide-open eyes, about 1.6 times the size of the attached eyes, dark with one small white highlight each, at the same place, or two clear dark "X" crosses of the same size (use the wide-open round eyes for ALL ghosts so every column reads alike). The mouth becomes a wide, round open "O" (clearly bigger than the attached mouth, dark, with a tiny pink tongue visible at the bottom). If the attached ghost has eyebrows (the shooter has angry slanted ones) they are LIFTED into a shocked high arch instead. The SHOOTER column 6 must show the same wide-open round shocked eyes and round O mouth as the others, with NO smile and NO happy closed arcs anywhere. Nothing else changes; no tears, no sweat drops, no stars, no sparks, no motion lines, no extra objects of any kind.
PROPORTIONS: keep each ghost as SLIM and tall as its attached picture (the normal ghost is about 0.8 as wide as tall, the mini ghost and the shooter likewise as attached); do not make any ghost rounder, wider or squatter than its attached picture. ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a perfect twin): the body, outline, colours, shading, highlights, hem shape, accessory (hat, scarf, flower, sash, ribbon: whatever the attached picture has), pose, size and position of every ghost stay IDENTICAL to the attached picture of the same row and type, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or re-proportion anything else. Do not add or remove any accessory, horn, tooth or arm.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.

ROW 1 (Peru): accessory family (it stays exactly as in the attached pictures): a knitted ear-flap chullo cap in red and yellow geometric patterns. Body tone: terracotta orange.
ROW 2 (Brezilya): accessory family (it stays exactly as in the attached pictures): a tropical flower crown with a few bright feathers and a colourful ribbon. Body tone: rainforest green.
ROW 3 (Arjantin): accessory family (it stays exactly as in the attached pictures): a small flat brown beret and a knotted neckerchief. Body tone: copper gold.
ROW 4 (Klasik oyun): accessory family (it stays exactly as in the attached pictures): NO accessory at all (the plain ghost). Body tone: the exact soft lilac-purple of the attached generic ghosts.
```
