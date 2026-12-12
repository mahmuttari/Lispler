# Hayalet Avcıları: Patlamada zemine göre savrulan parçalar için ChatGPT istem paketi (PC01-PC03)

Hazırlandı: 2 Aralık 2026 (BOM2). Kullanıcının isteği: *"Bomba patlama efekti parçalı resimlerden oluşsun; mesela zeminden, o zemine göre
materyaller etrafa uçuşsun; zırhlar vs. etrafa saçılsın."*

## Kurallar

- Görsel yalnız ChatGPT'den gelir; Claude çizmez, yalnız keser. **Hareket kodla**: yay çizerek fırlama, dönme, sahte yükseklik (gölge),
  sekme, solma. Resimler yalnız parçaları verir.
- Pafta 1536 × 1024, saydam, **6 sütun × 4 satır** (hücre 256 px). Her SATIR bir zemin türüdür, her satırda 6 farklı parça vardır. Her
  parça kendi hücresinde ortada, her yanda en az 16 px boşluk; parçalar birbirine değmez. Yazı, bayrak, logo, kişi, kafatası yok;
  gerçekçi değil, neşeli çizgi film.
- PC01 satırları: çimen/toprak, taş/kaldırım, kum, kar/buz. PC02 satırları: ahşap/köprü, su, kül/kor, orman tabanı.

## Üretim (bulut, Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-PARCA.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamparca \
  python3 araclar/codex_gorsel.py PC01
CODEX_ISTEM=CHATGPT-ISTEMI-PARCA.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamparca \
  python3 araclar/codex_gorsel.py PC02
```

## Kesim

`python3 araclar/gorsel_kes.py --ek PC01 PC02` (tablo: `PARCA_PAFTALAR`, dosyanın sonunda). Çıktı: `www/gorsel/pp-<tür>-<1..6>.webp`
(tür: cimen, tas, kum, kar, tahta, su, kul, orman), uzun kenar 96 px.

## Paftalar

### PC01: Çimen, taş, kum, kar parçaları (saydam, 6 × 4)

Satırlar (yukarıdan aşağı): 1 çimen/toprak, 2 taş/kaldırım, 3 kum, 4 kar/buz. Her satır soldan sağa 6 parça.

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/an-patlama-2.webp`, `www/gorsel/sus-cimen.webp`, `www/gorsel/sus-kaya.webp`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual children's
game, soft rounded shapes, clean dark-brown outline of even weight, saturated colours, one soft light from the UPPER LEFT. Original art
only: no existing game's, film's or brand's art.

Sheet PC01: DEBRIS CHUNKS FLUNG UP BY A BOMB BLAST, for a children's video game (2D illustrated sprite art; fun, cheerful, NOT realistic,
NOT scary). TRANSPARENT background everywhere outside the objects. No ground, no cast shadows, no text, no letters, no numbers, no logos,
no people, no grid lines, no frames, no borders.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px). All 24 cells are filled. Each cell holds exactly ONE small object (or one small tight group), centred exactly in the middle of its
cell, filling about 65 percent of the cell, with at least 16 px of empty transparent space on every side. Objects never touch, never
overlap and never cross into a neighbouring cell. Every object is seen from the side or slightly from above, is clearly different from
its row neighbours, and is simple and readable at a tiny size.

ROW 1 (cells 1-6), GRASS AND SOIL: 1 a tuft of green grass blades with a clump of soil roots; 2 a round brown soil clod with a few
grass blades on top; 3 a small flat chunk of turf (green top, brown soil underneath); 4 a tiny wildflower (white petals, yellow centre,
short green stem); 5 a small crumbly dark-brown dirt lump; 6 three or four loose grass blades and a few soil crumbs in one tight group.
ROW 2 (cells 7-12), STONE AND PAVEMENT: 7 a sharp grey stone splinter shard; 8 a square grey cobblestone pavement piece with a flat
top; 9 a round smooth pebble; 10 a jagged angular rock chunk; 11 a small broken slab of paving with a crack; 12 a tight group of three
small gravel stones.
ROW 3 (cells 13-18), SAND: 13 a round sandy-yellow sand clump; 14 a flat crumbly sand slab piece; 15 a small tight puff group of five
fine sand grains; 16 a small tan pebble in sand colour; 17 a small dry sand lump with a tiny crack; 18 a tiny dry desert grass tuft with
sand on it.
ROW 4 (cells 19-24), SNOW AND ICE: 19 a round white snowball chunk with a pale blue shadow side; 20 a pointed light-blue ice shard;
21 a flat chunky ice piece, translucent pale cyan; 22 a six-armed cartoon snowflake crystal; 23 a lumpy snow clump with a few tiny ice
bits; 24 a small tight group of three tiny ice crystals.
```

### PC02: Ahşap, su, kül, orman tabanı parçaları (saydam, 6 × 4)

Satırlar (yukarıdan aşağı): 1 ahşap/köprü, 2 su, 3 kül/kor (lav), 4 orman tabanı/yaprak. Her satır soldan sağa 6 parça.

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/an-patlama-2.webp`, `www/gorsel/sus-cimen.webp`, `www/gorsel/dere-sus-1.webp`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual children's
game, soft rounded shapes, clean dark-brown outline of even weight, saturated colours, one soft light from the UPPER LEFT. Original art
only: no existing game's, film's or brand's art.

Sheet PC02: DEBRIS CHUNKS FLUNG UP BY A BOMB BLAST, for a children's video game (2D illustrated sprite art; fun, cheerful, NOT realistic,
NOT scary). TRANSPARENT background everywhere outside the objects. No ground, no cast shadows, no text, no letters, no numbers, no logos,
no people, no grid lines, no frames, no borders.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px). All 24 cells are filled. Each cell holds exactly ONE small object (or one small tight group), centred exactly in the middle of its
cell, filling about 65 percent of the cell, with at least 16 px of empty transparent space on every side. Objects never touch, never
overlap and never cross into a neighbouring cell. Every object is seen from the side or slightly from above, is clearly different from
its row neighbours, and is simple and readable at a tiny size.

ROW 1 (cells 1-6), WOOD AND BRIDGE: 1 a long thin sharp wooden splinter; 2 a short broken plank piece with a splintered end and two nail
heads; 3 a small chunky wood block; 4 a short piece of rope with a frayed end; 5 a curved broken wooden board piece; 6 a tight group of
three tiny wood chips.
ROW 2 (cells 7-12), WATER: 7 a single round-bottomed blue water droplet; 8 a curved splash ARC: a crescent of five or six blue droplets
and a thin water ribbon, like a fountain jet seen from the side; 9 a small round blob of water with a white highlight; 10 a tiny group of
three small blue droplets; 11 a puffy white foam bubble cluster; 12 a small splash crown shape (a ring of pointed water tips).
ROW 3 (cells 13-18), ASH AND EMBER (lava ground): 13 a dark grey-black ash flake chunk; 14 a glowing orange-red ember piece with yellow
cracks; 15 a small black charcoal lump with an orange glow in its cracks; 16 a tiny bright yellow-orange spark blob; 17 a flat crumbly
grey ash piece; 18 a small chunk of dark volcanic rock with glowing orange edges.
ROW 4 (cells 19-24), FOREST FLOOR: 19 a single green leaf with a visible midrib; 20 a short brown twig branch piece with a small
side shoot; 21 a small brown pine cone; 22 a red-orange autumn leaf; 23 a small tight group of three green leaves; 24 a small tuft of
dark pine needles with a bit of moss.
```

### PC03: Altın toplama parçaları (saydam, 6 × 4)

Hazırlandı: 3 Aralık 2026 (TOP1). Kullanıcının isteği: *"Altını topladıktan sonra oluşan efekti biraz daha soft hale getirelim. Çok fazla
belirginleşiyor ve yine tek parça halinde bir görsel. Onu parçalayalım."* Para, elmas ve zümrüt toplanınca tek parça halka yerine bu
küçük parçalar saçılır (hareket kodla: yön, yavaşlama, dönme, solma; elmas ve zümrüt için kodla mavi ve yeşile boyanır). Çıktı:
`www/gorsel/tp-<tür>-<1..6>.webp` (tür: altin, kivilcim, isima, parilti), uzun kenar 96 px. Kesim: `python3 araclar/gorsel_kes.py --ek PC03`.

Satırlar (yukarıdan aşağı): 1 altın pul ve kırıntılar, 2 altın kıvılcım damlaları, 3 yumuşak ışıma lekeleri, 4 minik pırıltılar.
Her satır soldan sağa 6 parça. Üretim: `CODEX_ISTEM=CHATGPT-ISTEMI-PARCA.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamparca python3 araclar/codex_gorsel.py PC03`

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/efekt-parilti-kucuk.webp`, `www/gorsel/an-toplama-halka-2.webp`.

```
STYLE FOR THIS SHEET: match the attached game art loosely: the same cute, soft, hand-painted cartoon look of a premium casual children's
game, but these are TINY, DELICATE, SOFT effect particles, not chunky objects: gentle, light, airy. One soft light from the UPPER LEFT.
Original art only: no existing game's, film's or brand's art.

Sheet PC03: TINY GOLD SPARKLE PARTICLES SCATTERED WHEN A GAME COIN IS COLLECTED, for a children's video game (2D illustrated sprite art;
fun, cheerful, subtle). TRANSPARENT background everywhere outside the objects. No ground, no cast shadows, no text, no letters, no
numbers, no logos, no people, no grid lines, no frames, no borders. Colour: warm golden yellow and soft amber only, with a few pale
cream-yellow highlights. NO pure white filled shapes, NO hard black outlines, NO full circles or rings with hard edges.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px). All 24 cells are filled. Each cell holds exactly ONE small particle, centred exactly in the middle of its cell, filling about
45 percent of the cell, with at least 24 px of empty transparent space on every side. Particles never touch, never overlap and never
cross into a neighbouring cell. Every particle is clearly different from its row neighbours and readable at a tiny size.

ROW 1 (cells 1-6), GOLD FLAKES: 1 a small thin curved gold foil flake; 2 a tiny irregular gold glitter chip with one bright edge;
3 a small diamond-shaped gold sequin; 4 a tiny crescent-shaped gold flake; 5 a small triangular gold glitter shard; 6 a tiny rounded
gold petal-shaped flake. Soft, thin, lightly shaded gold with a delicate lighter rim, a very thin darker-gold edge at most.
ROW 2 (cells 7-12), GOLD SPARKS: 7 a small elongated teardrop-shaped golden spark with a soft tail; 8 a tiny short golden streak with
a glowing head; 9 a small round golden dot with a soft fading edge; 10 a small slim golden spark shaped like a leaf; 11 a tiny comma-
shaped golden spark; 12 a small soft golden ember dot with a faint trail. Edges fade softly into transparency.
ROW 3 (cells 13-18), SOFT GLOW SPOTS: 13 a soft round warm golden glow, brightest in the middle and fading smoothly to fully
transparent at the edge; 14 a soft oval golden glow; 15 a very faint wide amber haze blob; 16 a small soft glow with a slightly
brighter cream-yellow core; 17 a soft golden glow stretched slightly diagonal; 18 a tiny soft round golden glow. No hard edge anywhere,
no outline, no ring; low opacity, gentle.
ROW 4 (cells 19-24), TINY TWINKLES: 19 a small four-pointed golden twinkle star with thin slender points; 20 a tiny eight-pointed
sparkle with two long and two short points; 21 a small plus-shaped golden glint with a soft glow; 22 a very small diamond-shaped
golden twinkle; 23 a tiny five-pointed golden star with rounded soft tips; 24 a small four-pointed twinkle slightly tilted with a faint
glow. Delicate, thin, soft.
```

### PC04: Satın alma kutlaması konfeti parçaları (saydam, 6 × 4)

Hazırlandı: 4 Aralık 2026 (KNF1). Kullanıcının isteği (mağazada yükseltme alınca çıkan tek parça `menu-konfeti` resmi için): *"Bu hiç
güzel değil, daha küçük parçalardan ayrı ayrı üretip kodla karışık çalıştır."* Tek resim yerine bu küçük parçalar basılan düğmeden
saçılır; hareket kodla (fırlama, yerçekimi, hava direnci, dönme, kâğıt parçalarında takla/yaprak salınımı, yıldızlarda pırıltı, solma),
parçalar her patlamada karışık seçilir. Çıktı: `www/gorsel/kf-<tür>-<1..6>.webp` (tür: yildiz, kurdele, kagit, isilti), uzun kenar
96 px. Kesim: `python3 araclar/gorsel_kes.py --ek PC04`.

Satırlar (yukarıdan aşağı): 1 altın yıldızlar, 2 kıvrık kurdeleler, 3 renkli konfeti kâğıtları, 4 minik pırıltılar.
Üretim: `CODEX_ISTEM=CHATGPT-ISTEMI-PARCA.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamparca python3 araclar/codex_gorsel.py PC04`

Ekler: `www/gorsel/menu-konfeti.webp`, `www/gorsel/ikon-guc-yildiz.webp`.

```
STYLE FOR THIS SHEET: match the attached game art: the same glossy, soft, hand-painted 3D-cartoon look of a premium casual children's
game, saturated candy colours, soft rounded shapes, one soft light from the UPPER LEFT, a small soft highlight on each piece. These are
SMALL, LIGHT celebration confetti pieces, each one simple and readable at a tiny size (about 20 to 40 pixels on screen). Original art
only: no existing game's, film's or brand's art. Attached image 1 shows the colours and gloss to match, but it is ONE big clump: do NOT
copy its composition; draw every piece SEPARATELY and SMALL.

Sheet PC04: SEPARATE CONFETTI PIECES FOR A PURCHASE CELEBRATION BURST, for a children's video game (2D illustrated sprite art; fun,
cheerful). TRANSPARENT background everywhere outside the objects. No ground, no cast shadows, no glow halos, no motion blur, no text,
no letters, no numbers, no logos, no people, no grid lines, no frames, no borders.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 4 ROWS (each cell
256 px). All 24 cells are filled. Each cell holds exactly ONE small piece, centred exactly in the middle of its cell, filling about
50 percent of the cell, with at least 24 px of empty transparent space on every side. Pieces never touch, never overlap and never cross
into a neighbouring cell. Every piece is clearly different from its row neighbours.

ROW 1 (cells 1-6), GOLDEN STARS: 1 a chunky glossy five-pointed gold star with rounded tips, seen from the front; 2 the same kind of
star turned slightly to the side (a little narrower); 3 a smaller glossy gold star tilted about 20 degrees; 4 a slim four-pointed gold
twinkle star; 5 a glossy gold star seen almost edge-on (very narrow, like a coin turning); 6 a small puffy gold star with a pale yellow
highlight.
ROW 2 (cells 7-12), CURLY RIBBON STREAMERS (each a short narrow glossy ribbon with one or two soft curls, no knots, no bows): 7 golden
yellow; 8 hot pink; 9 sky blue; 10 lime green; 11 violet purple; 12 orange.
ROW 3 (cells 13-18), PAPER CONFETTI (flat glossy paper bits, slightly bent): 13 a red rectangle; 14 a green rectangle tilted; 15 a
blue square seen at an angle; 16 a purple rectangle slightly curled; 17 a yellow small circle disc; 18 a cyan triangle.
ROW 4 (cells 19-24), TINY SPARKLES (no halo, crisp): 19 a small white-and-gold four-pointed sparkle; 20 a tiny pink round candy bead
with a shine dot; 21 a tiny purple round candy bead with a shine dot; 22 a small cyan diamond-shaped gem chip; 23 a small gold round
sequin with a shine dot; 24 a tiny eight-pointed white-gold glint with thin points.
```
