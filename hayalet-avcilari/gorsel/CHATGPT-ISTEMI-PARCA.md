# Hayalet Avcıları: Patlamada zemine göre savrulan parçalar için ChatGPT istem paketi (PC01-PC02)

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
