# Hayalet Avcıları: Tank (araç) efektleri için ChatGPT istem paketi (AR01, AR02)

Hazırlandı: 3 Aralık 2026 (ARC1). Kullanıcının isteği: *"Bazı bölümlerde 4'te bir olasılıkla tank benzeri bir araca denk gelinsin; aracın
dayanımı tükenene kadar o araçla savaşsın. Aracın tüm gerekli efektlerine sen karar ver. Aracın enerjisi bitince infilak etsin;
infilak epey görkemli olsun."* Tankın kendisi Blender 3D modelidir (www/model/arac-tank.glb); bu paftalar yalnız efekt sprite'larıdır.

## Kurallar

- Görsel yalnız ChatGPT'den gelir; Claude çizmez, yalnız keser. **Hareket kodla**: ateş topu kare dizisi oynatma ve ölçek, ekleme
  (lighter) parlaması, şok halkasının genişlemesi, duman sütununun yükselip solması, metal parçaların savrulması, namlu alevi, palet
  izi. Resimler yalnız kareleri ve sprite'ları verir.
- Gerçekçi değil, neşeli çizgi film; şiddet, kan, kafatası yok. Yazı, bayrak, logo, işaret, kişi yok. Saydam zemin.
- AR01: 1536 × 1024, **4 sütun × 3 satır** (hücre 384 px), 12 hücre dolu. AR02: **3 sütun × 2 satır** (hücre 512 px), 6 hücre dolu.
  Her parça kendi hücresinde ortada, her yanda en az 16 px boşluk, parçalar birbirine değmez.

## Üretim (bulut, Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-ARAC.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamarac \
  python3 araclar/codex_gorsel.py AR01 AR02
```

## Kesim

`python3 araclar/gorsel_kes.py --ek AR01 AR02` (tablo: `ARAC_PAFTALAR`, dosyanın sonunda). Çıktı: `www/gorsel/arac-ates-1.webp` …
`arac-ates-8.webp`, `arac-duman.webp`, `arac-alev.webp`, `arac-sok.webp`, `arac-yanik.webp`, `arac-parca-1.webp` … `arac-parca-3.webp`,
`arac-palet.webp`, `arac-namlu.webp`, `arac-kivilcim.webp`.

## Paftalar

### AR01: Tank infilakı kiti (saydam, 4 × 3)

Hücreler (soldan sağa, yukarıdan aşağı): 1-8 ateş topu kare dizisi; 9 koyu duman yumağı; 10 alev dili; 11 şok dalgası halkası; 12 yanık zemin lekesi.

Ekler: `www/gorsel/ptl-ates-4.webp`, `www/gorsel/esya-bomba.webp`, `www/gorsel/bot.webp`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual children's
game, soft rounded shapes, clean dark-brown outline of even weight, saturated colours, one soft light from the UPPER LEFT. The attached
pictures are existing game items (an older explosion frame, a bomb, the helper robot): copy their rendering and outline weight. Original
art only: no existing game's, film's or brand's art.

Sheet AR01: A BIG CARTOON TOY-TANK EXPLOSION KIT for a children's video game (2D illustrated sprite art; fun, cheerful, NOT realistic,
NOT scary, no gore, no blood). It must feel HEAVIER and more SPECTACULAR than a small bomb: more fire, more black smoke. TRANSPARENT
background everywhere outside the objects. No ground, no cast shadows, no text, no letters, no numbers, no logos, no people, no grid
lines, no frames, no borders.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide). All 12 cells are filled. Each cell holds exactly ONE picture, centred exactly in the middle of its cell, with at least 16 px
of empty transparent space on every side. Pictures never touch, never overlap and never cross into a neighbouring cell.

CELLS 1-8 (row 1 and row 2, left to right, top to bottom): an 8-FRAME FIREBALL ANIMATION of one huge cartoon vehicle explosion, always
centred on the cell centre, seen from the side, billowing and puffy with a clean dark-brown outline, getting bigger and then fading out:
  frame 1: a bright white-yellow flash star with sharp rays (about 40 percent of the cell);
  frame 2: a round white flash blowing up into a yellow-orange burst with pointed rays (about 60 percent);
  frame 3: a big bright yellow-orange fireball with a white-hot core, wavy lumpy edge (about 78 percent);
  frame 4: the biggest, fullest fireball: yellow core, orange body, deep red edge, bulging lobes, a few black soot streaks (about 92 percent of the cell);
  frame 5: still huge, more orange and red, the core cooling, thick black-brown smoke curls rising on top (about 92 percent);
  frame 6: the fireball breaking apart into red-orange blobs mixed with a big billowing black-and-dark-brown smoke cloud (about 90 percent);
  frame 7: mostly a big puffy dark-grey smoke cloud with a few dying red-orange embers, thinner (about 85 percent);
  frame 8: a thin, light, wispy grey smoke puff dissolving, nearly see-through (about 75 percent).
CELL 9 (row 3, first): ONE round puffy cartoon DARK SMOKE PUFF: a soft charcoal-grey cloud made of 4-5 round lobes with a thin darker
outline and a lighter grey highlight at the upper left; about 75 percent of the cell; symmetric enough to be rotated and scaled by code.
CELL 10 (row 3, second): ONE cartoon FLAME TONGUE: a single upright flame shape, bright yellow core, orange body, red tips, a soft wavy
outline, pointing UP, about 80 percent of the cell high; symmetric enough to be mirrored by code.
CELL 11 (row 3, third): ONE SHOCKWAVE RING: a perfectly round, thin-to-thick cartoon ring (a flat circle band, hollow in the middle,
fully transparent inside) in pale yellow-white with a soft orange outer edge and a few tiny speed streaks on the outside; perfectly
circular and centred so code can scale it; about 90 percent of the cell.
CELL 12 (row 3, fourth): ONE SCORCH MARK for the ground seen from above: a flat irregular, slightly oval dark brown-black burnt blotch
with soft edges, 6-8 short jagged cracks radiating out and a few small ember-orange dots; about 85 percent of the cell, flat (no height,
no shadow).
```

### AR02: Tank parçaları ve izleri (saydam, 3 × 2)

Hücreler: 1-3 metal parça (taret kapağı, zırh plakası, tekerlek); 4 palet izi; 5 namlu alevi; 6 kıvılcım.

Ekler: `www/gorsel/ptl-yildiz.webp`, `www/gorsel/esya-bomba.webp`, `www/gorsel/bot.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated colours, one soft light from the UPPER LEFT. The
attached pictures are existing game items (a spark star, a bomb, the helper robot): copy their rendering and outline weight. Original
art only.

Sheet AR02: SIX SEPARATE PARTS for a cartoon TOY TANK in a children's video game (2D illustrated sprite art). TRANSPARENT background.
No ground, NO cast shadows, no text, no letters, no numbers, no flags, no logos, no people, no grid lines, no frames. The tank is a
chubby friendly toy tank in sky-blue and orange with chunky grey metal parts; nothing scary or military-realistic.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 3 COLUMNS x 2 ROWS (each cell
512 px). Each of the six cells holds exactly ONE separate part, centred in its cell, with at least 24 px of empty transparent space on
every side. Parts never touch, never overlap and never cross into a neighbouring cell. Each part is ONE single connected object.

CELL 1 (top left): a flying METAL HATCH LID: a round chunky sky-blue turret hatch cover with an orange rim and a small grey handle, seen
from slightly above, a little dented and scorched; about 65 percent of the cell.
CELL 2 (top middle): a bent ARMOR PLATE: a chunky grey-blue rectangular metal plate with two orange rivets, bent and slightly scorched at
one corner, seen from above-front; about 70 percent of the cell.
CELL 3 (top right): a loose WHEEL with a rubber tread ring: a chunky dark-grey rubber ring with a grey metal hub and four bolts, seen
slightly from the side; about 65 percent of the cell.
CELL 4 (bottom left): a pair of TANK TRACK MARKS for the ground, seen from DIRECTLY ABOVE: two parallel horizontal bands of regular short
cross-ribbed tread imprints, flat dark brown-black, slightly worn edges, about 90 percent of the cell wide and about 40 percent high,
perfectly horizontal and symmetric so that code can rotate and repeat it; no height, no shadow.
CELL 5 (bottom middle): a MUZZLE FLASH pointing to the RIGHT: a bright cartoon cannon blast: white-yellow core, orange-red cone-shaped
burst with 5-6 pointed flame tongues, the base on the LEFT edge, the tip to the RIGHT; about 85 percent of the cell wide.
CELL 6 (bottom right): a single bright four-pointed star-shaped SPARK / impact flash, orange-yellow core with a thin red-brown outline,
perfectly symmetric so that code can rotate and scale it; about 60 percent of the cell.
```
