# ChatGPT istemi — Bulmaca (BUL1, 20 Aralık 2026)

Tangram parçaları ve hedef şekil için doku paftası. Oyun parçaları bu dokulardan kesip tangram geometrisine göre maskeler
(şekli kod çizmez; görüntü ChatGPT'nindir). Üretim: `CODEX_HOME=%USERPROFILE%\.codex-chatgpt CODEX_ISTEM=CHATGPT-ISTEMI-BULMACA.md
CODEX_CIKIS=gorsel/hambulmaca python araclar/codex_gorsel.py TG01`.

### TG01: Tangram dokuları (opak, 4 × 2)

```
A 4 x 2 grid of eight square texture tiles on a plain dark purple (#1e0f3d) background, each tile filling its cell with a thin
8 px gap between tiles, fully opaque. Each tile is a seamless, softly glossy hand-painted surface in the cozy spooky cartoon style of
a children's ghost-hunting game: subtle candy-like sheen, tiny sparkles, gentle bevel light from the top-left, no objects, no text,
no faces, no symbols. Colours, left to right, top row: cherry red, pumpkin orange, lemon yellow, mint green. Bottom row: sky cyan,
royal blue, grape purple, and the eighth tile is a dark slate shadow surface (deep indigo-grey, matte, faint ghostly mist pattern)
used as an empty target silhouette. Flat even lighting across each tile so any shape cut from it looks consistent.
```

## BUL3 (21 Aralık 2026): Hayalet Dosyaları, hafıza kartları, fark bul

Kullanıcı: "Fable 5.2 ile bu bulmaca serisini zenginleştirelim. Görselleri yine ChatGPT hazırlasın." Üretim:
`CODEX_HOME=%USERPROFILE%\.codex-chatgpt CODEX_ISTEM=CHATGPT-ISTEMI-BULMACA.md CODEX_CIKIS=gorsel/hambulmaca python araclar/codex_gorsel.py BL01 BL02 BL03`.
Kesim: `python araclar/bul_kes.py` → `www/gorsel/bul-kart-arka`, `bul-kart-on`, `bul-yildiz`, `bul-yildiz-bos`, `bul-dosya`, `bul-zarf`,
`bul-rozet` (6 karelik yatay şerit; rozet animasyonu), `bul-nesne-0..11`.

### BL01: Bulmaca arayüz parçaları (saydam, 3 × 2)

Ekler: `www/gorsel/hikaye-bolum-1.webp`, `www/gorsel/tangram-7.webp`

```
TRANSPARENT background. A 3 x 2 sheet of six separate game UI items, each centred in its own 512 x 512 cell with at least 40 px of
empty margin, items never touching, no text, no letters, no numbers. 2D cartoon style of a cozy spooky children's ghost-hunting game:
thick dark outline, bright friendly colours, soft light from the top-left.
Top row, left to right:
1) the BACK of a square memory playing card with rounded corners: deep purple with a golden border and a cute smiling little white
   ghost emblem in the middle surrounded by tiny stars;
2) the blank FRONT of the same square card: warm cream parchment face with the same golden border and rounded corners, completely
   empty in the middle;
3) a shiny golden five-pointed star, glossy, with a small highlight.
Bottom row, left to right:
4) the same star but EMPTY: a dark slate-purple star-shaped socket with a thin dull outline, no shine;
5) a detective case-file folder seen straight from the front: a square tan manila folder with a little tab on top, a paper clip and
   a round purple wax seal in one corner, its middle area left plain and empty (a picture will be placed there later);
6) a closed cream paper envelope with a purple ghost wax seal and a few sparkles around it.
```

### BL02: Rozet çerçevesi animasyonu (saydam, 3 × 2 = 6 kare)

Ekler: `www/gorsel/hikaye-bolum-1.webp`

```
TRANSPARENT background. An animation sprite sheet: a 3 x 2 grid of six frames of the SAME round golden medal frame, each frame
centred in its own 512 x 512 cell, identical size and position in every cell (diameter about 400 px), no text, no numbers.
The medal frame is a thick ring only: a golden laurel-and-ribbon ring with a small purple ribbon bow at the bottom, and its centre
is a round HOLE that is fully transparent (a portrait will show through). 2D cartoon style of a cozy children's ghost-hunting game:
thick dark outline, bright colours. The only thing that changes between the frames is a bright white sparkle glint travelling
clockwise around the ring: frame 1 glint at the top, frame 2 at the upper right, frame 3 at the lower right, frame 4 at the bottom,
frame 5 at the lower left, frame 6 at the upper left, with two or three tiny twinkle stars near the glint. Frame order: left to
right, top row first.
```

### BL03: Fark bul nesneleri (saydam, 4 × 3)

Ekler: `www/gorsel/hikaye-bolum-1.webp`, `www/gorsel/hikaye-bolum-5.webp`

```
TRANSPARENT background. A 4 x 3 sheet of twelve separate small props, each centred in its own 384 x 341 cell with at least 30 px of
empty margin, props never touching, no text, no shadows on the ground. Same painted 2D cartoon style, outline weight and lighting as
the attached story illustrations of a cozy children's ghost-hunting game, so the props can be placed into those scenes. Each prop is
clearly asymmetric (it looks different when mirrored). Row 1: a carved smiling pumpkin lantern with a curled stem leaning right; a
brass oil lantern with a handle, glowing warm; a small friendly bat flying, seen from the side; a red-and-white striped candy cane.
Row 2: an old iron key with a ribbon; a stack of three old books with a bookmark; a small potted cactus with one flower on its left;
a steaming cup of tea with a spoon. Row 3: a little wooden toy sailboat; a striped wizard-style party hat with a star, tilted; a
sleeping orange cat curled up with its tail to the right; a magnifying glass with a wooden handle.
```
