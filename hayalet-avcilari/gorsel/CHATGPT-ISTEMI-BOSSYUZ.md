# Hayalet Avcıları: boss yüz ifadeleri için ChatGPT istem paketi (BY01–BY13)

Hazırlandı: 5 Aralık 2026 (BYZ1). Tasarım: `gorsel/BOSSYUZ-SARTNAME.md`. Bu dosya yalnız paftaların istemlerini taşır.
Üretici: `python3 araclar/bossyuz_istem.py` (bu dosyayı yeniden yazar; elle düzenleme).

## Kurallar

- Bütün görseller ChatGPT'den gelir; Claude çizmez, yalnız paftayı keser.
- Pafta 1536 × 1024, saydam. **5 sütun × 4 satır** (hücre 307 × 256). Her satır bir boss; sütunlar soldan sağa: kovala, bekle, kirp, aci, ofke.
- Mevcut boss resmi paftaya ek verilir (oranı korunur): gövde, renk, kostüm ve kadraj aynı kalır, yalnız yüz değişir.

## Üretim (bulut, Codex; aynı anda tek istek, paftalar sırayla)

```
CODEX_EK_ORAN=1 CODEX_EK_SINIR=5 CODEX_ISTEM=CHATGPT-ISTEMI-BOSSYUZ.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hambossyuz \
  python3 araclar/codex_gorsel.py BY01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek BY01` (tablo: `BOSSYUZ_PAFTALAR`). Çıktı: `boss-<KOD>-<ifade>.webp`; klasik satır `hayalet-boss-<ifade>.webp`.

## Paftalar

### BY01: Türkiye, Ukrayna, Polonya, Almanya (saydam, 4 satır × 5 ifade)

Satır 1, Türkiye (TR): tepede lale ve dokuma kuşak; çini turkuazı.
Satır 2, Ukrayna (UA): çiçek tacı ve işlemeli şerit.
Satır 3, Polonya (PL): Krakowiak şapkası, çiçekli kurdeleler.
Satır 4, Almanya (DE): tüylü dağ şapkası ve askı.

Ekler: `www/gorsel/boss-TR.webp`, `www/gorsel/boss-UA.webp`, `www/gorsel/boss-PL.webp`, `www/gorsel/boss-DE.webp`.
Kesim: satırlar sırasıyla TR, UA, PL, DE; sütunlar kovala, bekle, kirp, aci, ofke.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT bosses to COPY exactly (only the face changes): picture 1: the boss of ROW 1 (Türkiye); picture 2: the boss of ROW 2 (Ukrayna); picture 3: the boss of ROW 3 (Polonya); picture 4: the boss of ROW 4 (Almanya).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet BY01: FACE EXPRESSION FRAMES of the boss ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 5 COLUMNS x 4 ROWS (each cell
about 307 px wide and 256 px tall). Each ROW is ONE boss and each cell holds exactly ONE boss, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Bosses never touch, never overlap and never cross into a
neighbouring cell. Every boss is ONE single connected object, 20 in total, nothing else. In every row the five pictures are drawn at
the SAME height (about 75 percent of the cell height) and the SAME size and proportion as the attached picture of that row.

THE FIVE COLUMNS (the same in every row): column 1 = CHASE, column 2 = WAIT, column 3 = BLINK, column 4 = HURT, column 5 = RAGE. All five show the
SAME boss of the row (the attached picture) and only the FACE changes. The character is a big sweet boss ghost: it must always stay CUTE, funny and likeable,
like a plush toy that is pretending to be angry. NEVER scary, NEVER evil, NEVER bloody; no teeth, no fangs, no open roaring mouth in columns 1, 2, 3 and 5.
Keep the eye style of the attached picture (the glowing yellow round eyes with their darker centre and small highlight) in every column unless a column says otherwise.
Eyebrows are short, thick, dark, rounded strokes (like a cartoon plush toy), in a dark colour that matches the outline.

COLUMN 1, CHASE ("sweet grump"): a cute, huffy, determined anger, the face of a little grump who is chasing you. Two stubby eyebrows slanted DOWN towards the
nose (a soft angry V); the eyes stay big and round but their upper edge is pressed a little by the brows, so they look determined (not narrowed to slits);
BOTH cheeks are puffed out and round, with two soft pinker blush ovals; the mouth is a small, wobbly, downturned sulking pout (a little upside-down wavy
curve with a pushed-out lower lip), CLOSED, funny rather than fierce. Nothing else on the face.
COLUMN 2, WAIT ("curious and cheeky"): a mischievous, curious look. The eye on the viewer's RIGHT is WINKING: it is closed to a happy upward-curved line;
the eye on the viewer's LEFT is open, big and round, glancing a little to the upper right (the highlight and centre shifted that way); ONE small eyebrow
raised high above the open eye (no eyebrow over the winking eye); the mouth is a small sly one-sided smile (a cat-like smirk with a tiny dimple), closed;
two soft pink blush ovals on the cheeks.
COLUMN 3, BLINK / GIGGLE: exactly the face of column 2 (same smirk, same raised eyebrow, same blush) but BOTH eyes are closed as happy upward-curved
arcs (like laughing eyes), thick dark line, at the place of the eyes, and the smile is a little wider (still closed, no teeth).
COLUMN 4, HURT: the moment of being hit, but still cute: both eyes are squeezed shut as thick dark ">" and "<" chevrons (the left eye ">" and the right
eye "<"); the eyebrows tilt UP in the middle in a distressed arch; the mouth is wide open in a loud "waah" yelp: a big rounded dark mouth with a tiny pink
tongue at the bottom (no teeth); blush on the cheeks. No tears, no sweat, no stars, no sparks, no motion lines.
COLUMN 5, RAGE ("very angry but still adorable"): the same sweet grump as column 1 but MUCH angrier: thicker eyebrows slanted steeply down, the eyes
glaring (their upper third covered by the brows) with a brighter, warmer orange-yellow glow, cheeks puffed even bigger with stronger deeper-red blush
ovals, the mouth a bigger, harder sulking frown with the lower lip pushed far out, closed. Still no teeth, still funny and plush-like. The body may look very
slightly puffed up (at most 4 percent wider) but keeps its outline, colours and costume.
PROPORTIONS AND ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a near-perfect twin): the body, outline, colours,
shading, highlights, hem shape, costume, accessory, crown or hat, pose, size and position of every boss stay IDENTICAL to the attached picture of the same
row, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, cheeks, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or
re-proportion anything else; do not add or remove any costume part, horn, tooth, arm or object. The ghost has no nose: do not add one.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.
```

### BY02: Birleşik Krallık, Fransa, İtalya, İspanya (saydam, 4 satır × 5 ifade)

Satır 1, Birleşik Krallık (GB): ekose atkı ve ponponlu bere.
Satır 2, Fransa (FR): bere ve lavanta.
Satır 3, İtalya (IT): karnaval şapkası, altın şerit.
Satır 4, İspanya (ES): karanfil tokası ve fırfır.

Ekler: `www/gorsel/boss-GB.webp`, `www/gorsel/boss-FR.webp`, `www/gorsel/boss-IT.webp`, `www/gorsel/boss-ES.webp`.
Kesim: satırlar sırasıyla GB, FR, IT, ES; sütunlar kovala, bekle, kirp, aci, ofke.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT bosses to COPY exactly (only the face changes): picture 1: the boss of ROW 1 (Birleşik Krallık); picture 2: the boss of ROW 2 (Fransa); picture 3: the boss of ROW 3 (İtalya); picture 4: the boss of ROW 4 (İspanya).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet BY02: FACE EXPRESSION FRAMES of the boss ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 5 COLUMNS x 4 ROWS (each cell
about 307 px wide and 256 px tall). Each ROW is ONE boss and each cell holds exactly ONE boss, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Bosses never touch, never overlap and never cross into a
neighbouring cell. Every boss is ONE single connected object, 20 in total, nothing else. In every row the five pictures are drawn at
the SAME height (about 75 percent of the cell height) and the SAME size and proportion as the attached picture of that row.

THE FIVE COLUMNS (the same in every row): column 1 = CHASE, column 2 = WAIT, column 3 = BLINK, column 4 = HURT, column 5 = RAGE. All five show the
SAME boss of the row (the attached picture) and only the FACE changes. The character is a big sweet boss ghost: it must always stay CUTE, funny and likeable,
like a plush toy that is pretending to be angry. NEVER scary, NEVER evil, NEVER bloody; no teeth, no fangs, no open roaring mouth in columns 1, 2, 3 and 5.
Keep the eye style of the attached picture (the glowing yellow round eyes with their darker centre and small highlight) in every column unless a column says otherwise.
Eyebrows are short, thick, dark, rounded strokes (like a cartoon plush toy), in a dark colour that matches the outline.

COLUMN 1, CHASE ("sweet grump"): a cute, huffy, determined anger, the face of a little grump who is chasing you. Two stubby eyebrows slanted DOWN towards the
nose (a soft angry V); the eyes stay big and round but their upper edge is pressed a little by the brows, so they look determined (not narrowed to slits);
BOTH cheeks are puffed out and round, with two soft pinker blush ovals; the mouth is a small, wobbly, downturned sulking pout (a little upside-down wavy
curve with a pushed-out lower lip), CLOSED, funny rather than fierce. Nothing else on the face.
COLUMN 2, WAIT ("curious and cheeky"): a mischievous, curious look. The eye on the viewer's RIGHT is WINKING: it is closed to a happy upward-curved line;
the eye on the viewer's LEFT is open, big and round, glancing a little to the upper right (the highlight and centre shifted that way); ONE small eyebrow
raised high above the open eye (no eyebrow over the winking eye); the mouth is a small sly one-sided smile (a cat-like smirk with a tiny dimple), closed;
two soft pink blush ovals on the cheeks.
COLUMN 3, BLINK / GIGGLE: exactly the face of column 2 (same smirk, same raised eyebrow, same blush) but BOTH eyes are closed as happy upward-curved
arcs (like laughing eyes), thick dark line, at the place of the eyes, and the smile is a little wider (still closed, no teeth).
COLUMN 4, HURT: the moment of being hit, but still cute: both eyes are squeezed shut as thick dark ">" and "<" chevrons (the left eye ">" and the right
eye "<"); the eyebrows tilt UP in the middle in a distressed arch; the mouth is wide open in a loud "waah" yelp: a big rounded dark mouth with a tiny pink
tongue at the bottom (no teeth); blush on the cheeks. No tears, no sweat, no stars, no sparks, no motion lines.
COLUMN 5, RAGE ("very angry but still adorable"): the same sweet grump as column 1 but MUCH angrier: thicker eyebrows slanted steeply down, the eyes
glaring (their upper third covered by the brows) with a brighter, warmer orange-yellow glow, cheeks puffed even bigger with stronger deeper-red blush
ovals, the mouth a bigger, harder sulking frown with the lower lip pushed far out, closed. Still no teeth, still funny and plush-like. The body may look very
slightly puffed up (at most 4 percent wider) but keeps its outline, colours and costume.
PROPORTIONS AND ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a near-perfect twin): the body, outline, colours,
shading, highlights, hem shape, costume, accessory, crown or hat, pose, size and position of every boss stay IDENTICAL to the attached picture of the same
row, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, cheeks, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or
re-proportion anything else; do not add or remove any costume part, horn, tooth, arm or object. The ghost has no nose: do not add one.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.
```

### BY03: Fas, Cezayir, Fildişi Sahili, Gana (saydam, 4 satır × 5 ifade)

Satır 1, Fas (MA): sivri kapüşon, zellij mozaik süsü.
Satır 2, Cezayir (DZ): işlemeli kadife kep.
Satır 3, Fildişi Sahili (CI): baskılı baş bağı.
Satır 4, Gana (GH): kente dokuma atkı.

Ekler: `www/gorsel/boss-MA.webp`, `www/gorsel/boss-DZ.webp`, `www/gorsel/boss-CI.webp`, `www/gorsel/boss-GH.webp`.
Kesim: satırlar sırasıyla MA, DZ, CI, GH; sütunlar kovala, bekle, kirp, aci, ofke.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT bosses to COPY exactly (only the face changes): picture 1: the boss of ROW 1 (Fas); picture 2: the boss of ROW 2 (Cezayir); picture 3: the boss of ROW 3 (Fildişi Sahili); picture 4: the boss of ROW 4 (Gana).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet BY03: FACE EXPRESSION FRAMES of the boss ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 5 COLUMNS x 4 ROWS (each cell
about 307 px wide and 256 px tall). Each ROW is ONE boss and each cell holds exactly ONE boss, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Bosses never touch, never overlap and never cross into a
neighbouring cell. Every boss is ONE single connected object, 20 in total, nothing else. In every row the five pictures are drawn at
the SAME height (about 75 percent of the cell height) and the SAME size and proportion as the attached picture of that row.

THE FIVE COLUMNS (the same in every row): column 1 = CHASE, column 2 = WAIT, column 3 = BLINK, column 4 = HURT, column 5 = RAGE. All five show the
SAME boss of the row (the attached picture) and only the FACE changes. The character is a big sweet boss ghost: it must always stay CUTE, funny and likeable,
like a plush toy that is pretending to be angry. NEVER scary, NEVER evil, NEVER bloody; no teeth, no fangs, no open roaring mouth in columns 1, 2, 3 and 5.
Keep the eye style of the attached picture (the glowing yellow round eyes with their darker centre and small highlight) in every column unless a column says otherwise.
Eyebrows are short, thick, dark, rounded strokes (like a cartoon plush toy), in a dark colour that matches the outline.

COLUMN 1, CHASE ("sweet grump"): a cute, huffy, determined anger, the face of a little grump who is chasing you. Two stubby eyebrows slanted DOWN towards the
nose (a soft angry V); the eyes stay big and round but their upper edge is pressed a little by the brows, so they look determined (not narrowed to slits);
BOTH cheeks are puffed out and round, with two soft pinker blush ovals; the mouth is a small, wobbly, downturned sulking pout (a little upside-down wavy
curve with a pushed-out lower lip), CLOSED, funny rather than fierce. Nothing else on the face.
COLUMN 2, WAIT ("curious and cheeky"): a mischievous, curious look. The eye on the viewer's RIGHT is WINKING: it is closed to a happy upward-curved line;
the eye on the viewer's LEFT is open, big and round, glancing a little to the upper right (the highlight and centre shifted that way); ONE small eyebrow
raised high above the open eye (no eyebrow over the winking eye); the mouth is a small sly one-sided smile (a cat-like smirk with a tiny dimple), closed;
two soft pink blush ovals on the cheeks.
COLUMN 3, BLINK / GIGGLE: exactly the face of column 2 (same smirk, same raised eyebrow, same blush) but BOTH eyes are closed as happy upward-curved
arcs (like laughing eyes), thick dark line, at the place of the eyes, and the smile is a little wider (still closed, no teeth).
COLUMN 4, HURT: the moment of being hit, but still cute: both eyes are squeezed shut as thick dark ">" and "<" chevrons (the left eye ">" and the right
eye "<"); the eyebrows tilt UP in the middle in a distressed arch; the mouth is wide open in a loud "waah" yelp: a big rounded dark mouth with a tiny pink
tongue at the bottom (no teeth); blush on the cheeks. No tears, no sweat, no stars, no sparks, no motion lines.
COLUMN 5, RAGE ("very angry but still adorable"): the same sweet grump as column 1 but MUCH angrier: thicker eyebrows slanted steeply down, the eyes
glaring (their upper third covered by the brows) with a brighter, warmer orange-yellow glow, cheeks puffed even bigger with stronger deeper-red blush
ovals, the mouth a bigger, harder sulking frown with the lower lip pushed far out, closed. Still no teeth, still funny and plush-like. The body may look very
slightly puffed up (at most 4 percent wider) but keeps its outline, colours and costume.
PROPORTIONS AND ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a near-perfect twin): the body, outline, colours,
shading, highlights, hem shape, costume, accessory, crown or hat, pose, size and position of every boss stay IDENTICAL to the attached picture of the same
row, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, cheeks, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or
re-proportion anything else; do not add or remove any costume part, horn, tooth, arm or object. The ghost has no nose: do not add one.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.
```

### BY04: Nijerya, Kongo DC, Angola, Güney Afrika (saydam, 4 satır × 5 ifade)

Satır 1, Nijerya (NG): katlı şapka, nakışlı yaka.
Satır 2, Kongo DC (CD): rafya kumaş geometrik desen.
Satır 3, Angola (AO): geometrik baş bağı.
Satır 4, Güney Afrika (ZA): boncuk işi geometrik yaka.

Ekler: `www/gorsel/boss-NG.webp`, `www/gorsel/boss-CD.webp`, `www/gorsel/boss-AO.webp`, `www/gorsel/boss-ZA.webp`.
Kesim: satırlar sırasıyla NG, CD, AO, ZA; sütunlar kovala, bekle, kirp, aci, ofke.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT bosses to COPY exactly (only the face changes): picture 1: the boss of ROW 1 (Nijerya); picture 2: the boss of ROW 2 (Kongo DC); picture 3: the boss of ROW 3 (Angola); picture 4: the boss of ROW 4 (Güney Afrika).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet BY04: FACE EXPRESSION FRAMES of the boss ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 5 COLUMNS x 4 ROWS (each cell
about 307 px wide and 256 px tall). Each ROW is ONE boss and each cell holds exactly ONE boss, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Bosses never touch, never overlap and never cross into a
neighbouring cell. Every boss is ONE single connected object, 20 in total, nothing else. In every row the five pictures are drawn at
the SAME height (about 75 percent of the cell height) and the SAME size and proportion as the attached picture of that row.

THE FIVE COLUMNS (the same in every row): column 1 = CHASE, column 2 = WAIT, column 3 = BLINK, column 4 = HURT, column 5 = RAGE. All five show the
SAME boss of the row (the attached picture) and only the FACE changes. The character is a big sweet boss ghost: it must always stay CUTE, funny and likeable,
like a plush toy that is pretending to be angry. NEVER scary, NEVER evil, NEVER bloody; no teeth, no fangs, no open roaring mouth in columns 1, 2, 3 and 5.
Keep the eye style of the attached picture (the glowing yellow round eyes with their darker centre and small highlight) in every column unless a column says otherwise.
Eyebrows are short, thick, dark, rounded strokes (like a cartoon plush toy), in a dark colour that matches the outline.

COLUMN 1, CHASE ("sweet grump"): a cute, huffy, determined anger, the face of a little grump who is chasing you. Two stubby eyebrows slanted DOWN towards the
nose (a soft angry V); the eyes stay big and round but their upper edge is pressed a little by the brows, so they look determined (not narrowed to slits);
BOTH cheeks are puffed out and round, with two soft pinker blush ovals; the mouth is a small, wobbly, downturned sulking pout (a little upside-down wavy
curve with a pushed-out lower lip), CLOSED, funny rather than fierce. Nothing else on the face.
COLUMN 2, WAIT ("curious and cheeky"): a mischievous, curious look. The eye on the viewer's RIGHT is WINKING: it is closed to a happy upward-curved line;
the eye on the viewer's LEFT is open, big and round, glancing a little to the upper right (the highlight and centre shifted that way); ONE small eyebrow
raised high above the open eye (no eyebrow over the winking eye); the mouth is a small sly one-sided smile (a cat-like smirk with a tiny dimple), closed;
two soft pink blush ovals on the cheeks.
COLUMN 3, BLINK / GIGGLE: exactly the face of column 2 (same smirk, same raised eyebrow, same blush) but BOTH eyes are closed as happy upward-curved
arcs (like laughing eyes), thick dark line, at the place of the eyes, and the smile is a little wider (still closed, no teeth).
COLUMN 4, HURT: the moment of being hit, but still cute: both eyes are squeezed shut as thick dark ">" and "<" chevrons (the left eye ">" and the right
eye "<"); the eyebrows tilt UP in the middle in a distressed arch; the mouth is wide open in a loud "waah" yelp: a big rounded dark mouth with a tiny pink
tongue at the bottom (no teeth); blush on the cheeks. No tears, no sweat, no stars, no sparks, no motion lines.
COLUMN 5, RAGE ("very angry but still adorable"): the same sweet grump as column 1 but MUCH angrier: thicker eyebrows slanted steeply down, the eyes
glaring (their upper third covered by the brows) with a brighter, warmer orange-yellow glow, cheeks puffed even bigger with stronger deeper-red blush
ovals, the mouth a bigger, harder sulking frown with the lower lip pushed far out, closed. Still no teeth, still funny and plush-like. The body may look very
slightly puffed up (at most 4 percent wider) but keeps its outline, colours and costume.
PROPORTIONS AND ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a near-perfect twin): the body, outline, colours,
shading, highlights, hem shape, costume, accessory, crown or hat, pose, size and position of every boss stay IDENTICAL to the attached picture of the same
row, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, cheeks, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or
re-proportion anything else; do not add or remove any costume part, horn, tooth, arm or object. The ghost has no nose: do not add one.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.
```

### BY05: Mozambik, Madagaskar, Tanzanya, Uganda (saydam, 4 satır × 5 ifade)

Satır 1, Mozambik (MZ): capulana baş bağı.
Satır 2, Madagaskar (MG): hasır şapka, kızıl toprak.
Satır 3, Tanzanya (TZ): kanga baş bağı.
Satır 4, Uganda (UG): omuz şalı ve pileli kuşak.

Ekler: `www/gorsel/boss-MZ.webp`, `www/gorsel/boss-MG.webp`, `www/gorsel/boss-TZ.webp`, `www/gorsel/boss-UG.webp`.
Kesim: satırlar sırasıyla MZ, MG, TZ, UG; sütunlar kovala, bekle, kirp, aci, ofke.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT bosses to COPY exactly (only the face changes): picture 1: the boss of ROW 1 (Mozambik); picture 2: the boss of ROW 2 (Madagaskar); picture 3: the boss of ROW 3 (Tanzanya); picture 4: the boss of ROW 4 (Uganda).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet BY05: FACE EXPRESSION FRAMES of the boss ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 5 COLUMNS x 4 ROWS (each cell
about 307 px wide and 256 px tall). Each ROW is ONE boss and each cell holds exactly ONE boss, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Bosses never touch, never overlap and never cross into a
neighbouring cell. Every boss is ONE single connected object, 20 in total, nothing else. In every row the five pictures are drawn at
the SAME height (about 75 percent of the cell height) and the SAME size and proportion as the attached picture of that row.

THE FIVE COLUMNS (the same in every row): column 1 = CHASE, column 2 = WAIT, column 3 = BLINK, column 4 = HURT, column 5 = RAGE. All five show the
SAME boss of the row (the attached picture) and only the FACE changes. The character is a big sweet boss ghost: it must always stay CUTE, funny and likeable,
like a plush toy that is pretending to be angry. NEVER scary, NEVER evil, NEVER bloody; no teeth, no fangs, no open roaring mouth in columns 1, 2, 3 and 5.
Keep the eye style of the attached picture (the glowing yellow round eyes with their darker centre and small highlight) in every column unless a column says otherwise.
Eyebrows are short, thick, dark, rounded strokes (like a cartoon plush toy), in a dark colour that matches the outline.

COLUMN 1, CHASE ("sweet grump"): a cute, huffy, determined anger, the face of a little grump who is chasing you. Two stubby eyebrows slanted DOWN towards the
nose (a soft angry V); the eyes stay big and round but their upper edge is pressed a little by the brows, so they look determined (not narrowed to slits);
BOTH cheeks are puffed out and round, with two soft pinker blush ovals; the mouth is a small, wobbly, downturned sulking pout (a little upside-down wavy
curve with a pushed-out lower lip), CLOSED, funny rather than fierce. Nothing else on the face.
COLUMN 2, WAIT ("curious and cheeky"): a mischievous, curious look. The eye on the viewer's RIGHT is WINKING: it is closed to a happy upward-curved line;
the eye on the viewer's LEFT is open, big and round, glancing a little to the upper right (the highlight and centre shifted that way); ONE small eyebrow
raised high above the open eye (no eyebrow over the winking eye); the mouth is a small sly one-sided smile (a cat-like smirk with a tiny dimple), closed;
two soft pink blush ovals on the cheeks.
COLUMN 3, BLINK / GIGGLE: exactly the face of column 2 (same smirk, same raised eyebrow, same blush) but BOTH eyes are closed as happy upward-curved
arcs (like laughing eyes), thick dark line, at the place of the eyes, and the smile is a little wider (still closed, no teeth).
COLUMN 4, HURT: the moment of being hit, but still cute: both eyes are squeezed shut as thick dark ">" and "<" chevrons (the left eye ">" and the right
eye "<"); the eyebrows tilt UP in the middle in a distressed arch; the mouth is wide open in a loud "waah" yelp: a big rounded dark mouth with a tiny pink
tongue at the bottom (no teeth); blush on the cheeks. No tears, no sweat, no stars, no sparks, no motion lines.
COLUMN 5, RAGE ("very angry but still adorable"): the same sweet grump as column 1 but MUCH angrier: thicker eyebrows slanted steeply down, the eyes
glaring (their upper third covered by the brows) with a brighter, warmer orange-yellow glow, cheeks puffed even bigger with stronger deeper-red blush
ovals, the mouth a bigger, harder sulking frown with the lower lip pushed far out, closed. Still no teeth, still funny and plush-like. The body may look very
slightly puffed up (at most 4 percent wider) but keeps its outline, colours and costume.
PROPORTIONS AND ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a near-perfect twin): the body, outline, colours,
shading, highlights, hem shape, costume, accessory, crown or hat, pose, size and position of every boss stay IDENTICAL to the attached picture of the same
row, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, cheeks, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or
re-proportion anything else; do not add or remove any costume part, horn, tooth, arm or object. The ghost has no nose: do not add one.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.
```

### BY06: Kenya, Etiyopya, Sudan, Mısır (saydam, 4 satır × 5 ifade)

Satır 1, Kenya (KE): boncuk yaka ve alın bandı.
Satır 2, Etiyopya (ET): yeşil-altın bordürlü dokuma şal.
Satır 3, Sudan (SD): pamuk omuz örtüsü.
Satır 4, Mısır (EG): çizgili başlık, lotus rozet.

Ekler: `www/gorsel/boss-KE.webp`, `www/gorsel/boss-ET.webp`, `www/gorsel/boss-SD.webp`, `www/gorsel/boss-EG.webp`.
Kesim: satırlar sırasıyla KE, ET, SD, EG; sütunlar kovala, bekle, kirp, aci, ofke.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT bosses to COPY exactly (only the face changes): picture 1: the boss of ROW 1 (Kenya); picture 2: the boss of ROW 2 (Etiyopya); picture 3: the boss of ROW 3 (Sudan); picture 4: the boss of ROW 4 (Mısır).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet BY06: FACE EXPRESSION FRAMES of the boss ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 5 COLUMNS x 4 ROWS (each cell
about 307 px wide and 256 px tall). Each ROW is ONE boss and each cell holds exactly ONE boss, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Bosses never touch, never overlap and never cross into a
neighbouring cell. Every boss is ONE single connected object, 20 in total, nothing else. In every row the five pictures are drawn at
the SAME height (about 75 percent of the cell height) and the SAME size and proportion as the attached picture of that row.

THE FIVE COLUMNS (the same in every row): column 1 = CHASE, column 2 = WAIT, column 3 = BLINK, column 4 = HURT, column 5 = RAGE. All five show the
SAME boss of the row (the attached picture) and only the FACE changes. The character is a big sweet boss ghost: it must always stay CUTE, funny and likeable,
like a plush toy that is pretending to be angry. NEVER scary, NEVER evil, NEVER bloody; no teeth, no fangs, no open roaring mouth in columns 1, 2, 3 and 5.
Keep the eye style of the attached picture (the glowing yellow round eyes with their darker centre and small highlight) in every column unless a column says otherwise.
Eyebrows are short, thick, dark, rounded strokes (like a cartoon plush toy), in a dark colour that matches the outline.

COLUMN 1, CHASE ("sweet grump"): a cute, huffy, determined anger, the face of a little grump who is chasing you. Two stubby eyebrows slanted DOWN towards the
nose (a soft angry V); the eyes stay big and round but their upper edge is pressed a little by the brows, so they look determined (not narrowed to slits);
BOTH cheeks are puffed out and round, with two soft pinker blush ovals; the mouth is a small, wobbly, downturned sulking pout (a little upside-down wavy
curve with a pushed-out lower lip), CLOSED, funny rather than fierce. Nothing else on the face.
COLUMN 2, WAIT ("curious and cheeky"): a mischievous, curious look. The eye on the viewer's RIGHT is WINKING: it is closed to a happy upward-curved line;
the eye on the viewer's LEFT is open, big and round, glancing a little to the upper right (the highlight and centre shifted that way); ONE small eyebrow
raised high above the open eye (no eyebrow over the winking eye); the mouth is a small sly one-sided smile (a cat-like smirk with a tiny dimple), closed;
two soft pink blush ovals on the cheeks.
COLUMN 3, BLINK / GIGGLE: exactly the face of column 2 (same smirk, same raised eyebrow, same blush) but BOTH eyes are closed as happy upward-curved
arcs (like laughing eyes), thick dark line, at the place of the eyes, and the smile is a little wider (still closed, no teeth).
COLUMN 4, HURT: the moment of being hit, but still cute: both eyes are squeezed shut as thick dark ">" and "<" chevrons (the left eye ">" and the right
eye "<"); the eyebrows tilt UP in the middle in a distressed arch; the mouth is wide open in a loud "waah" yelp: a big rounded dark mouth with a tiny pink
tongue at the bottom (no teeth); blush on the cheeks. No tears, no sweat, no stars, no sparks, no motion lines.
COLUMN 5, RAGE ("very angry but still adorable"): the same sweet grump as column 1 but MUCH angrier: thicker eyebrows slanted steeply down, the eyes
glaring (their upper third covered by the brows) with a brighter, warmer orange-yellow glow, cheeks puffed even bigger with stronger deeper-red blush
ovals, the mouth a bigger, harder sulking frown with the lower lip pushed far out, closed. Still no teeth, still funny and plush-like. The body may look very
slightly puffed up (at most 4 percent wider) but keeps its outline, colours and costume.
PROPORTIONS AND ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a near-perfect twin): the body, outline, colours,
shading, highlights, hem shape, costume, accessory, crown or hat, pose, size and position of every boss stay IDENTICAL to the attached picture of the same
row, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, cheeks, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or
re-proportion anything else; do not add or remove any costume part, horn, tooth, arm or object. The ghost has no nose: do not add one.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.
```

### BY07: Yemen, Suudi Arabistan, Filistin, Irak (saydam, 4 satır × 5 ifade)

Satır 1, Yemen (YE): dokuma kuşak ve yün kep.
Satır 2, Suudi Arabistan (SA): hurma lifi şapka, sadu kuşak.
Satır 3, Filistin (PS): çapraz dikiş işleme, zeytin dalı.
Satır 4, Irak (IQ): kamış şapka, dokuma atkı.

Ekler: `www/gorsel/boss-YE.webp`, `www/gorsel/boss-SA.webp`, `www/gorsel/boss-PS.webp`, `www/gorsel/boss-IQ.webp`.
Kesim: satırlar sırasıyla YE, SA, PS, IQ; sütunlar kovala, bekle, kirp, aci, ofke.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT bosses to COPY exactly (only the face changes): picture 1: the boss of ROW 1 (Yemen); picture 2: the boss of ROW 2 (Suudi Arabistan); picture 3: the boss of ROW 3 (Filistin); picture 4: the boss of ROW 4 (Irak).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet BY07: FACE EXPRESSION FRAMES of the boss ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 5 COLUMNS x 4 ROWS (each cell
about 307 px wide and 256 px tall). Each ROW is ONE boss and each cell holds exactly ONE boss, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Bosses never touch, never overlap and never cross into a
neighbouring cell. Every boss is ONE single connected object, 20 in total, nothing else. In every row the five pictures are drawn at
the SAME height (about 75 percent of the cell height) and the SAME size and proportion as the attached picture of that row.

THE FIVE COLUMNS (the same in every row): column 1 = CHASE, column 2 = WAIT, column 3 = BLINK, column 4 = HURT, column 5 = RAGE. All five show the
SAME boss of the row (the attached picture) and only the FACE changes. The character is a big sweet boss ghost: it must always stay CUTE, funny and likeable,
like a plush toy that is pretending to be angry. NEVER scary, NEVER evil, NEVER bloody; no teeth, no fangs, no open roaring mouth in columns 1, 2, 3 and 5.
Keep the eye style of the attached picture (the glowing yellow round eyes with their darker centre and small highlight) in every column unless a column says otherwise.
Eyebrows are short, thick, dark, rounded strokes (like a cartoon plush toy), in a dark colour that matches the outline.

COLUMN 1, CHASE ("sweet grump"): a cute, huffy, determined anger, the face of a little grump who is chasing you. Two stubby eyebrows slanted DOWN towards the
nose (a soft angry V); the eyes stay big and round but their upper edge is pressed a little by the brows, so they look determined (not narrowed to slits);
BOTH cheeks are puffed out and round, with two soft pinker blush ovals; the mouth is a small, wobbly, downturned sulking pout (a little upside-down wavy
curve with a pushed-out lower lip), CLOSED, funny rather than fierce. Nothing else on the face.
COLUMN 2, WAIT ("curious and cheeky"): a mischievous, curious look. The eye on the viewer's RIGHT is WINKING: it is closed to a happy upward-curved line;
the eye on the viewer's LEFT is open, big and round, glancing a little to the upper right (the highlight and centre shifted that way); ONE small eyebrow
raised high above the open eye (no eyebrow over the winking eye); the mouth is a small sly one-sided smile (a cat-like smirk with a tiny dimple), closed;
two soft pink blush ovals on the cheeks.
COLUMN 3, BLINK / GIGGLE: exactly the face of column 2 (same smirk, same raised eyebrow, same blush) but BOTH eyes are closed as happy upward-curved
arcs (like laughing eyes), thick dark line, at the place of the eyes, and the smile is a little wider (still closed, no teeth).
COLUMN 4, HURT: the moment of being hit, but still cute: both eyes are squeezed shut as thick dark ">" and "<" chevrons (the left eye ">" and the right
eye "<"); the eyebrows tilt UP in the middle in a distressed arch; the mouth is wide open in a loud "waah" yelp: a big rounded dark mouth with a tiny pink
tongue at the bottom (no teeth); blush on the cheeks. No tears, no sweat, no stars, no sparks, no motion lines.
COLUMN 5, RAGE ("very angry but still adorable"): the same sweet grump as column 1 but MUCH angrier: thicker eyebrows slanted steeply down, the eyes
glaring (their upper third covered by the brows) with a brighter, warmer orange-yellow glow, cheeks puffed even bigger with stronger deeper-red blush
ovals, the mouth a bigger, harder sulking frown with the lower lip pushed far out, closed. Still no teeth, still funny and plush-like. The body may look very
slightly puffed up (at most 4 percent wider) but keeps its outline, colours and costume.
PROPORTIONS AND ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a near-perfect twin): the body, outline, colours,
shading, highlights, hem shape, costume, accessory, crown or hat, pose, size and position of every boss stay IDENTICAL to the attached picture of the same
row, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, cheeks, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or
re-proportion anything else; do not add or remove any costume part, horn, tooth, arm or object. The ghost has no nose: do not add one.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.
```

### BY08: İran, Özbekistan, Afganistan, Pakistan (saydam, 4 satır × 5 ifade)

Satır 1, İran (IR): kilim desenli kep.
Satır 2, Özbekistan (UZ): ikat şal ve nakışlı kep.
Satır 3, Afganistan (AF): aynalı işleme yaka ve kep.
Satır 4, Pakistan (PK): ajrak şalı, boyalı çiçek.

Ekler: `www/gorsel/boss-IR.webp`, `www/gorsel/boss-UZ.webp`, `www/gorsel/boss-AF.webp`, `www/gorsel/boss-PK.webp`.
Kesim: satırlar sırasıyla IR, UZ, AF, PK; sütunlar kovala, bekle, kirp, aci, ofke.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT bosses to COPY exactly (only the face changes): picture 1: the boss of ROW 1 (İran); picture 2: the boss of ROW 2 (Özbekistan); picture 3: the boss of ROW 3 (Afganistan); picture 4: the boss of ROW 4 (Pakistan).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet BY08: FACE EXPRESSION FRAMES of the boss ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 5 COLUMNS x 4 ROWS (each cell
about 307 px wide and 256 px tall). Each ROW is ONE boss and each cell holds exactly ONE boss, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Bosses never touch, never overlap and never cross into a
neighbouring cell. Every boss is ONE single connected object, 20 in total, nothing else. In every row the five pictures are drawn at
the SAME height (about 75 percent of the cell height) and the SAME size and proportion as the attached picture of that row.

THE FIVE COLUMNS (the same in every row): column 1 = CHASE, column 2 = WAIT, column 3 = BLINK, column 4 = HURT, column 5 = RAGE. All five show the
SAME boss of the row (the attached picture) and only the FACE changes. The character is a big sweet boss ghost: it must always stay CUTE, funny and likeable,
like a plush toy that is pretending to be angry. NEVER scary, NEVER evil, NEVER bloody; no teeth, no fangs, no open roaring mouth in columns 1, 2, 3 and 5.
Keep the eye style of the attached picture (the glowing yellow round eyes with their darker centre and small highlight) in every column unless a column says otherwise.
Eyebrows are short, thick, dark, rounded strokes (like a cartoon plush toy), in a dark colour that matches the outline.

COLUMN 1, CHASE ("sweet grump"): a cute, huffy, determined anger, the face of a little grump who is chasing you. Two stubby eyebrows slanted DOWN towards the
nose (a soft angry V); the eyes stay big and round but their upper edge is pressed a little by the brows, so they look determined (not narrowed to slits);
BOTH cheeks are puffed out and round, with two soft pinker blush ovals; the mouth is a small, wobbly, downturned sulking pout (a little upside-down wavy
curve with a pushed-out lower lip), CLOSED, funny rather than fierce. Nothing else on the face.
COLUMN 2, WAIT ("curious and cheeky"): a mischievous, curious look. The eye on the viewer's RIGHT is WINKING: it is closed to a happy upward-curved line;
the eye on the viewer's LEFT is open, big and round, glancing a little to the upper right (the highlight and centre shifted that way); ONE small eyebrow
raised high above the open eye (no eyebrow over the winking eye); the mouth is a small sly one-sided smile (a cat-like smirk with a tiny dimple), closed;
two soft pink blush ovals on the cheeks.
COLUMN 3, BLINK / GIGGLE: exactly the face of column 2 (same smirk, same raised eyebrow, same blush) but BOTH eyes are closed as happy upward-curved
arcs (like laughing eyes), thick dark line, at the place of the eyes, and the smile is a little wider (still closed, no teeth).
COLUMN 4, HURT: the moment of being hit, but still cute: both eyes are squeezed shut as thick dark ">" and "<" chevrons (the left eye ">" and the right
eye "<"); the eyebrows tilt UP in the middle in a distressed arch; the mouth is wide open in a loud "waah" yelp: a big rounded dark mouth with a tiny pink
tongue at the bottom (no teeth); blush on the cheeks. No tears, no sweat, no stars, no sparks, no motion lines.
COLUMN 5, RAGE ("very angry but still adorable"): the same sweet grump as column 1 but MUCH angrier: thicker eyebrows slanted steeply down, the eyes
glaring (their upper third covered by the brows) with a brighter, warmer orange-yellow glow, cheeks puffed even bigger with stronger deeper-red blush
ovals, the mouth a bigger, harder sulking frown with the lower lip pushed far out, closed. Still no teeth, still funny and plush-like. The body may look very
slightly puffed up (at most 4 percent wider) but keeps its outline, colours and costume.
PROPORTIONS AND ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a near-perfect twin): the body, outline, colours,
shading, highlights, hem shape, costume, accessory, crown or hat, pose, size and position of every boss stay IDENTICAL to the attached picture of the same
row, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, cheeks, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or
re-proportion anything else; do not add or remove any costume part, horn, tooth, arm or object. The ghost has no nose: do not add one.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.
```

### BY09: Hindistan, Bangladeş, Myanmar, Tayland (saydam, 4 satır × 5 ifade)

Satır 1, Hindistan (IN): altın kenarlı ipek şal.
Satır 2, Bangladeş (BD): kantha dikişli atkı, nilüfer.
Satır 3, Myanmar (MM): ipek baş sargısı.
Satır 4, Tayland (TH): ipek kuşak ve orkide.

Ekler: `www/gorsel/boss-IN.webp`, `www/gorsel/boss-BD.webp`, `www/gorsel/boss-MM.webp`, `www/gorsel/boss-TH.webp`.
Kesim: satırlar sırasıyla IN, BD, MM, TH; sütunlar kovala, bekle, kirp, aci, ofke.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT bosses to COPY exactly (only the face changes): picture 1: the boss of ROW 1 (Hindistan); picture 2: the boss of ROW 2 (Bangladeş); picture 3: the boss of ROW 3 (Myanmar); picture 4: the boss of ROW 4 (Tayland).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet BY09: FACE EXPRESSION FRAMES of the boss ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 5 COLUMNS x 4 ROWS (each cell
about 307 px wide and 256 px tall). Each ROW is ONE boss and each cell holds exactly ONE boss, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Bosses never touch, never overlap and never cross into a
neighbouring cell. Every boss is ONE single connected object, 20 in total, nothing else. In every row the five pictures are drawn at
the SAME height (about 75 percent of the cell height) and the SAME size and proportion as the attached picture of that row.

THE FIVE COLUMNS (the same in every row): column 1 = CHASE, column 2 = WAIT, column 3 = BLINK, column 4 = HURT, column 5 = RAGE. All five show the
SAME boss of the row (the attached picture) and only the FACE changes. The character is a big sweet boss ghost: it must always stay CUTE, funny and likeable,
like a plush toy that is pretending to be angry. NEVER scary, NEVER evil, NEVER bloody; no teeth, no fangs, no open roaring mouth in columns 1, 2, 3 and 5.
Keep the eye style of the attached picture (the glowing yellow round eyes with their darker centre and small highlight) in every column unless a column says otherwise.
Eyebrows are short, thick, dark, rounded strokes (like a cartoon plush toy), in a dark colour that matches the outline.

COLUMN 1, CHASE ("sweet grump"): a cute, huffy, determined anger, the face of a little grump who is chasing you. Two stubby eyebrows slanted DOWN towards the
nose (a soft angry V); the eyes stay big and round but their upper edge is pressed a little by the brows, so they look determined (not narrowed to slits);
BOTH cheeks are puffed out and round, with two soft pinker blush ovals; the mouth is a small, wobbly, downturned sulking pout (a little upside-down wavy
curve with a pushed-out lower lip), CLOSED, funny rather than fierce. Nothing else on the face.
COLUMN 2, WAIT ("curious and cheeky"): a mischievous, curious look. The eye on the viewer's RIGHT is WINKING: it is closed to a happy upward-curved line;
the eye on the viewer's LEFT is open, big and round, glancing a little to the upper right (the highlight and centre shifted that way); ONE small eyebrow
raised high above the open eye (no eyebrow over the winking eye); the mouth is a small sly one-sided smile (a cat-like smirk with a tiny dimple), closed;
two soft pink blush ovals on the cheeks.
COLUMN 3, BLINK / GIGGLE: exactly the face of column 2 (same smirk, same raised eyebrow, same blush) but BOTH eyes are closed as happy upward-curved
arcs (like laughing eyes), thick dark line, at the place of the eyes, and the smile is a little wider (still closed, no teeth).
COLUMN 4, HURT: the moment of being hit, but still cute: both eyes are squeezed shut as thick dark ">" and "<" chevrons (the left eye ">" and the right
eye "<"); the eyebrows tilt UP in the middle in a distressed arch; the mouth is wide open in a loud "waah" yelp: a big rounded dark mouth with a tiny pink
tongue at the bottom (no teeth); blush on the cheeks. No tears, no sweat, no stars, no sparks, no motion lines.
COLUMN 5, RAGE ("very angry but still adorable"): the same sweet grump as column 1 but MUCH angrier: thicker eyebrows slanted steeply down, the eyes
glaring (their upper third covered by the brows) with a brighter, warmer orange-yellow glow, cheeks puffed even bigger with stronger deeper-red blush
ovals, the mouth a bigger, harder sulking frown with the lower lip pushed far out, closed. Still no teeth, still funny and plush-like. The body may look very
slightly puffed up (at most 4 percent wider) but keeps its outline, colours and costume.
PROPORTIONS AND ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a near-perfect twin): the body, outline, colours,
shading, highlights, hem shape, costume, accessory, crown or hat, pose, size and position of every boss stay IDENTICAL to the attached picture of the same
row, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, cheeks, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or
re-proportion anything else; do not add or remove any costume part, horn, tooth, arm or object. The ghost has no nose: do not add one.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.
```

### BY10: Malezya, Endonezya, Filipinler, Vietnam (saydam, 4 satır × 5 ifade)

Satır 1, Malezya (MY): songket altın dokuma başlık.
Satır 2, Endonezya (ID): batik desenli başlık.
Satır 3, Filipinler (PH): geniş hasır salakot.
Satır 4, Vietnam (VN): koni hasır şapka.

Ekler: `www/gorsel/boss-MY.webp`, `www/gorsel/boss-ID.webp`, `www/gorsel/boss-PH.webp`, `www/gorsel/boss-VN.webp`.
Kesim: satırlar sırasıyla MY, ID, PH, VN; sütunlar kovala, bekle, kirp, aci, ofke.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT bosses to COPY exactly (only the face changes): picture 1: the boss of ROW 1 (Malezya); picture 2: the boss of ROW 2 (Endonezya); picture 3: the boss of ROW 3 (Filipinler); picture 4: the boss of ROW 4 (Vietnam).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet BY10: FACE EXPRESSION FRAMES of the boss ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 5 COLUMNS x 4 ROWS (each cell
about 307 px wide and 256 px tall). Each ROW is ONE boss and each cell holds exactly ONE boss, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Bosses never touch, never overlap and never cross into a
neighbouring cell. Every boss is ONE single connected object, 20 in total, nothing else. In every row the five pictures are drawn at
the SAME height (about 75 percent of the cell height) and the SAME size and proportion as the attached picture of that row.

THE FIVE COLUMNS (the same in every row): column 1 = CHASE, column 2 = WAIT, column 3 = BLINK, column 4 = HURT, column 5 = RAGE. All five show the
SAME boss of the row (the attached picture) and only the FACE changes. The character is a big sweet boss ghost: it must always stay CUTE, funny and likeable,
like a plush toy that is pretending to be angry. NEVER scary, NEVER evil, NEVER bloody; no teeth, no fangs, no open roaring mouth in columns 1, 2, 3 and 5.
Keep the eye style of the attached picture (the glowing yellow round eyes with their darker centre and small highlight) in every column unless a column says otherwise.
Eyebrows are short, thick, dark, rounded strokes (like a cartoon plush toy), in a dark colour that matches the outline.

COLUMN 1, CHASE ("sweet grump"): a cute, huffy, determined anger, the face of a little grump who is chasing you. Two stubby eyebrows slanted DOWN towards the
nose (a soft angry V); the eyes stay big and round but their upper edge is pressed a little by the brows, so they look determined (not narrowed to slits);
BOTH cheeks are puffed out and round, with two soft pinker blush ovals; the mouth is a small, wobbly, downturned sulking pout (a little upside-down wavy
curve with a pushed-out lower lip), CLOSED, funny rather than fierce. Nothing else on the face.
COLUMN 2, WAIT ("curious and cheeky"): a mischievous, curious look. The eye on the viewer's RIGHT is WINKING: it is closed to a happy upward-curved line;
the eye on the viewer's LEFT is open, big and round, glancing a little to the upper right (the highlight and centre shifted that way); ONE small eyebrow
raised high above the open eye (no eyebrow over the winking eye); the mouth is a small sly one-sided smile (a cat-like smirk with a tiny dimple), closed;
two soft pink blush ovals on the cheeks.
COLUMN 3, BLINK / GIGGLE: exactly the face of column 2 (same smirk, same raised eyebrow, same blush) but BOTH eyes are closed as happy upward-curved
arcs (like laughing eyes), thick dark line, at the place of the eyes, and the smile is a little wider (still closed, no teeth).
COLUMN 4, HURT: the moment of being hit, but still cute: both eyes are squeezed shut as thick dark ">" and "<" chevrons (the left eye ">" and the right
eye "<"); the eyebrows tilt UP in the middle in a distressed arch; the mouth is wide open in a loud "waah" yelp: a big rounded dark mouth with a tiny pink
tongue at the bottom (no teeth); blush on the cheeks. No tears, no sweat, no stars, no sparks, no motion lines.
COLUMN 5, RAGE ("very angry but still adorable"): the same sweet grump as column 1 but MUCH angrier: thicker eyebrows slanted steeply down, the eyes
glaring (their upper third covered by the brows) with a brighter, warmer orange-yellow glow, cheeks puffed even bigger with stronger deeper-red blush
ovals, the mouth a bigger, harder sulking frown with the lower lip pushed far out, closed. Still no teeth, still funny and plush-like. The body may look very
slightly puffed up (at most 4 percent wider) but keeps its outline, colours and costume.
PROPORTIONS AND ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a near-perfect twin): the body, outline, colours,
shading, highlights, hem shape, costume, accessory, crown or hat, pose, size and position of every boss stay IDENTICAL to the attached picture of the same
row, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, cheeks, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or
re-proportion anything else; do not add or remove any costume part, horn, tooth, arm or object. The ghost has no nose: do not add one.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.
```

### BY11: Çin, Güney Kore, Japonya, Rusya (saydam, 4 satır × 5 ifade)

Satır 1, Çin (CN): ipek düğüm kuşağı.
Satır 2, Güney Kore (KR): çok renkli şerit atkı ve kurdele.
Satır 3, Japonya (JP): bohça bezi atkı, kiraz çiçeği.
Satır 4, Rusya (RU): işlemeli başlık, mavi-beyaz desen.

Ekler: `www/gorsel/boss-CN.webp`, `www/gorsel/boss-KR.webp`, `www/gorsel/boss-JP.webp`, `www/gorsel/boss-RU.webp`.
Kesim: satırlar sırasıyla CN, KR, JP, RU; sütunlar kovala, bekle, kirp, aci, ofke.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT bosses to COPY exactly (only the face changes): picture 1: the boss of ROW 1 (Çin); picture 2: the boss of ROW 2 (Güney Kore); picture 3: the boss of ROW 3 (Japonya); picture 4: the boss of ROW 4 (Rusya).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet BY11: FACE EXPRESSION FRAMES of the boss ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 5 COLUMNS x 4 ROWS (each cell
about 307 px wide and 256 px tall). Each ROW is ONE boss and each cell holds exactly ONE boss, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Bosses never touch, never overlap and never cross into a
neighbouring cell. Every boss is ONE single connected object, 20 in total, nothing else. In every row the five pictures are drawn at
the SAME height (about 75 percent of the cell height) and the SAME size and proportion as the attached picture of that row.

THE FIVE COLUMNS (the same in every row): column 1 = CHASE, column 2 = WAIT, column 3 = BLINK, column 4 = HURT, column 5 = RAGE. All five show the
SAME boss of the row (the attached picture) and only the FACE changes. The character is a big sweet boss ghost: it must always stay CUTE, funny and likeable,
like a plush toy that is pretending to be angry. NEVER scary, NEVER evil, NEVER bloody; no teeth, no fangs, no open roaring mouth in columns 1, 2, 3 and 5.
Keep the eye style of the attached picture (the glowing yellow round eyes with their darker centre and small highlight) in every column unless a column says otherwise.
Eyebrows are short, thick, dark, rounded strokes (like a cartoon plush toy), in a dark colour that matches the outline.

COLUMN 1, CHASE ("sweet grump"): a cute, huffy, determined anger, the face of a little grump who is chasing you. Two stubby eyebrows slanted DOWN towards the
nose (a soft angry V); the eyes stay big and round but their upper edge is pressed a little by the brows, so they look determined (not narrowed to slits);
BOTH cheeks are puffed out and round, with two soft pinker blush ovals; the mouth is a small, wobbly, downturned sulking pout (a little upside-down wavy
curve with a pushed-out lower lip), CLOSED, funny rather than fierce. Nothing else on the face.
COLUMN 2, WAIT ("curious and cheeky"): a mischievous, curious look. The eye on the viewer's RIGHT is WINKING: it is closed to a happy upward-curved line;
the eye on the viewer's LEFT is open, big and round, glancing a little to the upper right (the highlight and centre shifted that way); ONE small eyebrow
raised high above the open eye (no eyebrow over the winking eye); the mouth is a small sly one-sided smile (a cat-like smirk with a tiny dimple), closed;
two soft pink blush ovals on the cheeks.
COLUMN 3, BLINK / GIGGLE: exactly the face of column 2 (same smirk, same raised eyebrow, same blush) but BOTH eyes are closed as happy upward-curved
arcs (like laughing eyes), thick dark line, at the place of the eyes, and the smile is a little wider (still closed, no teeth).
COLUMN 4, HURT: the moment of being hit, but still cute: both eyes are squeezed shut as thick dark ">" and "<" chevrons (the left eye ">" and the right
eye "<"); the eyebrows tilt UP in the middle in a distressed arch; the mouth is wide open in a loud "waah" yelp: a big rounded dark mouth with a tiny pink
tongue at the bottom (no teeth); blush on the cheeks. No tears, no sweat, no stars, no sparks, no motion lines.
COLUMN 5, RAGE ("very angry but still adorable"): the same sweet grump as column 1 but MUCH angrier: thicker eyebrows slanted steeply down, the eyes
glaring (their upper third covered by the brows) with a brighter, warmer orange-yellow glow, cheeks puffed even bigger with stronger deeper-red blush
ovals, the mouth a bigger, harder sulking frown with the lower lip pushed far out, closed. Still no teeth, still funny and plush-like. The body may look very
slightly puffed up (at most 4 percent wider) but keeps its outline, colours and costume.
PROPORTIONS AND ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a near-perfect twin): the body, outline, colours,
shading, highlights, hem shape, costume, accessory, crown or hat, pose, size and position of every boss stay IDENTICAL to the attached picture of the same
row, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, cheeks, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or
re-proportion anything else; do not add or remove any costume part, horn, tooth, arm or object. The ghost has no nose: do not add one.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.
```

### BY12: Kanada, ABD, Meksika, Kolombiya (saydam, 4 satır × 5 ifade)

Satır 1, Kanada (CA): kürklü şapka, kareli atkı.
Satır 2, ABD (US): kovboy şapkası, bandana.
Satır 3, Meksika (MX): sombrero, kâğıt süs.
Satır 4, Kolombiya (CO): desenli hasır şapka.

Ekler: `www/gorsel/boss-CA.webp`, `www/gorsel/boss-US.webp`, `www/gorsel/boss-MX.webp`, `www/gorsel/boss-CO.webp`.
Kesim: satırlar sırasıyla CA, US, MX, CO; sütunlar kovala, bekle, kirp, aci, ofke.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT bosses to COPY exactly (only the face changes): picture 1: the boss of ROW 1 (Kanada); picture 2: the boss of ROW 2 (ABD); picture 3: the boss of ROW 3 (Meksika); picture 4: the boss of ROW 4 (Kolombiya).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet BY12: FACE EXPRESSION FRAMES of the boss ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 5 COLUMNS x 4 ROWS (each cell
about 307 px wide and 256 px tall). Each ROW is ONE boss and each cell holds exactly ONE boss, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Bosses never touch, never overlap and never cross into a
neighbouring cell. Every boss is ONE single connected object, 20 in total, nothing else. In every row the five pictures are drawn at
the SAME height (about 75 percent of the cell height) and the SAME size and proportion as the attached picture of that row.

THE FIVE COLUMNS (the same in every row): column 1 = CHASE, column 2 = WAIT, column 3 = BLINK, column 4 = HURT, column 5 = RAGE. All five show the
SAME boss of the row (the attached picture) and only the FACE changes. The character is a big sweet boss ghost: it must always stay CUTE, funny and likeable,
like a plush toy that is pretending to be angry. NEVER scary, NEVER evil, NEVER bloody; no teeth, no fangs, no open roaring mouth in columns 1, 2, 3 and 5.
Keep the eye style of the attached picture (the glowing yellow round eyes with their darker centre and small highlight) in every column unless a column says otherwise.
Eyebrows are short, thick, dark, rounded strokes (like a cartoon plush toy), in a dark colour that matches the outline.

COLUMN 1, CHASE ("sweet grump"): a cute, huffy, determined anger, the face of a little grump who is chasing you. Two stubby eyebrows slanted DOWN towards the
nose (a soft angry V); the eyes stay big and round but their upper edge is pressed a little by the brows, so they look determined (not narrowed to slits);
BOTH cheeks are puffed out and round, with two soft pinker blush ovals; the mouth is a small, wobbly, downturned sulking pout (a little upside-down wavy
curve with a pushed-out lower lip), CLOSED, funny rather than fierce. Nothing else on the face.
COLUMN 2, WAIT ("curious and cheeky"): a mischievous, curious look. The eye on the viewer's RIGHT is WINKING: it is closed to a happy upward-curved line;
the eye on the viewer's LEFT is open, big and round, glancing a little to the upper right (the highlight and centre shifted that way); ONE small eyebrow
raised high above the open eye (no eyebrow over the winking eye); the mouth is a small sly one-sided smile (a cat-like smirk with a tiny dimple), closed;
two soft pink blush ovals on the cheeks.
COLUMN 3, BLINK / GIGGLE: exactly the face of column 2 (same smirk, same raised eyebrow, same blush) but BOTH eyes are closed as happy upward-curved
arcs (like laughing eyes), thick dark line, at the place of the eyes, and the smile is a little wider (still closed, no teeth).
COLUMN 4, HURT: the moment of being hit, but still cute: both eyes are squeezed shut as thick dark ">" and "<" chevrons (the left eye ">" and the right
eye "<"); the eyebrows tilt UP in the middle in a distressed arch; the mouth is wide open in a loud "waah" yelp: a big rounded dark mouth with a tiny pink
tongue at the bottom (no teeth); blush on the cheeks. No tears, no sweat, no stars, no sparks, no motion lines.
COLUMN 5, RAGE ("very angry but still adorable"): the same sweet grump as column 1 but MUCH angrier: thicker eyebrows slanted steeply down, the eyes
glaring (their upper third covered by the brows) with a brighter, warmer orange-yellow glow, cheeks puffed even bigger with stronger deeper-red blush
ovals, the mouth a bigger, harder sulking frown with the lower lip pushed far out, closed. Still no teeth, still funny and plush-like. The body may look very
slightly puffed up (at most 4 percent wider) but keeps its outline, colours and costume.
PROPORTIONS AND ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a near-perfect twin): the body, outline, colours,
shading, highlights, hem shape, costume, accessory, crown or hat, pose, size and position of every boss stay IDENTICAL to the attached picture of the same
row, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, cheeks, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or
re-proportion anything else; do not add or remove any costume part, horn, tooth, arm or object. The ghost has no nose: do not add one.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.
```

### BY13: Peru, Brezilya, Arjantin, Klasik oyun (saydam, 4 satır × 5 ifade)

Satır 1, Peru (PE): kulaklı örgü kep.
Satır 2, Brezilya (BR): tropik çiçek tacı.
Satır 3, Arjantin (AR): bere ve boyun bezi.
Satır 4, Klasik oyun (GENEL): taçlı klasik boss.

Ekler: `www/gorsel/boss-PE.webp`, `www/gorsel/boss-BR.webp`, `www/gorsel/boss-AR.webp`, `www/gorsel/hayalet-boss.webp`.
Kesim: satırlar sırasıyla PE, BR, AR, GENEL; sütunlar kovala, bekle, kirp, aci, ofke.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, glossy hand-painted 3D-cartoon look of a premium
casual children's game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light
from the UPPER LEFT. The attached pictures, in this order, are the CURRENT bosses to COPY exactly (only the face changes): picture 1: the boss of ROW 1 (Peru); picture 2: the boss of ROW 2 (Brezilya); picture 3: the boss of ROW 3 (Arjantin); picture 4: the boss of ROW 4 (Klasik oyun).
Each attached picture sits on a light grey square only to show it; the sheet itself is TRANSPARENT. Original art only: no existing game's,
film's or brand's characters.

Sheet BY13: FACE EXPRESSION FRAMES of the boss ghosts for a cute, slightly spooky children's video game (2D illustrated sprite art).
TRANSPARENT background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs, no flags, no logos, no human faces,
no people, no grid lines, no frames, no arrows, no religious symbols or buildings, no weapons.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 5 COLUMNS x 4 ROWS (each cell
about 307 px wide and 256 px tall). Each ROW is ONE boss and each cell holds exactly ONE boss, centred in its cell, with at least 20 px of
empty transparent space on every side and a clear gap between the rows. Bosses never touch, never overlap and never cross into a
neighbouring cell. Every boss is ONE single connected object, 20 in total, nothing else. In every row the five pictures are drawn at
the SAME height (about 75 percent of the cell height) and the SAME size and proportion as the attached picture of that row.

THE FIVE COLUMNS (the same in every row): column 1 = CHASE, column 2 = WAIT, column 3 = BLINK, column 4 = HURT, column 5 = RAGE. All five show the
SAME boss of the row (the attached picture) and only the FACE changes. The character is a big sweet boss ghost: it must always stay CUTE, funny and likeable,
like a plush toy that is pretending to be angry. NEVER scary, NEVER evil, NEVER bloody; no teeth, no fangs, no open roaring mouth in columns 1, 2, 3 and 5.
Keep the eye style of the attached picture (the glowing yellow round eyes with their darker centre and small highlight) in every column unless a column says otherwise.
Eyebrows are short, thick, dark, rounded strokes (like a cartoon plush toy), in a dark colour that matches the outline.

COLUMN 1, CHASE ("sweet grump"): a cute, huffy, determined anger, the face of a little grump who is chasing you. Two stubby eyebrows slanted DOWN towards the
nose (a soft angry V); the eyes stay big and round but their upper edge is pressed a little by the brows, so they look determined (not narrowed to slits);
BOTH cheeks are puffed out and round, with two soft pinker blush ovals; the mouth is a small, wobbly, downturned sulking pout (a little upside-down wavy
curve with a pushed-out lower lip), CLOSED, funny rather than fierce. Nothing else on the face.
COLUMN 2, WAIT ("curious and cheeky"): a mischievous, curious look. The eye on the viewer's RIGHT is WINKING: it is closed to a happy upward-curved line;
the eye on the viewer's LEFT is open, big and round, glancing a little to the upper right (the highlight and centre shifted that way); ONE small eyebrow
raised high above the open eye (no eyebrow over the winking eye); the mouth is a small sly one-sided smile (a cat-like smirk with a tiny dimple), closed;
two soft pink blush ovals on the cheeks.
COLUMN 3, BLINK / GIGGLE: exactly the face of column 2 (same smirk, same raised eyebrow, same blush) but BOTH eyes are closed as happy upward-curved
arcs (like laughing eyes), thick dark line, at the place of the eyes, and the smile is a little wider (still closed, no teeth).
COLUMN 4, HURT: the moment of being hit, but still cute: both eyes are squeezed shut as thick dark ">" and "<" chevrons (the left eye ">" and the right
eye "<"); the eyebrows tilt UP in the middle in a distressed arch; the mouth is wide open in a loud "waah" yelp: a big rounded dark mouth with a tiny pink
tongue at the bottom (no teeth); blush on the cheeks. No tears, no sweat, no stars, no sparks, no motion lines.
COLUMN 5, RAGE ("very angry but still adorable"): the same sweet grump as column 1 but MUCH angrier: thicker eyebrows slanted steeply down, the eyes
glaring (their upper third covered by the brows) with a brighter, warmer orange-yellow glow, cheeks puffed even bigger with stronger deeper-red blush
ovals, the mouth a bigger, harder sulking frown with the lower lip pushed far out, closed. Still no teeth, still funny and plush-like. The body may look very
slightly puffed up (at most 4 percent wider) but keeps its outline, colours and costume.
PROPORTIONS AND ABSOLUTE RULE (the picture is swapped in by code for the attached one, so it must be a near-perfect twin): the body, outline, colours,
shading, highlights, hem shape, costume, accessory, crown or hat, pose, size and position of every boss stay IDENTICAL to the attached picture of the same
row, pixel for pixel wherever possible. ONLY the face (eyes, eyebrows, cheeks, mouth) changes as described. Do not redraw, restyle, recolour, enlarge or
re-proportion anything else; do not add or remove any costume part, horn, tooth, arm or object. The ghost has no nose: do not add one.
Never combine colours in a flag pattern, and use no stripes of three flag colours, no crescent, no star, no cross, no sun disc, no leaf emblem.
```
