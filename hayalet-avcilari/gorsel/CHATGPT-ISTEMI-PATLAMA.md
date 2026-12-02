# Hayalet Avcıları: Bomba patlaması için ChatGPT istem paketi (PT01)

Hazırlandı: 2 Aralık 2026 (BAL2). Kullanıcının isteği: *"Bombanın patlama efektini de çok daha güzel yapalım. Hem kod olsun hem resim olsun,
karışık bir şey yapsın. Görsel olarak güzel olsun. Bombanın düştüğü yerde ölmeyen veya ölen hayaletler etrafa saçılsın."*

## Kurallar

- Görsel yalnız ChatGPT'den gelir; Claude çizmez, yalnız keser. **Hareket kodla**: kare dizisi oynatma, ekleme (lighter) parlaması,
  şok halkasının genişlemesi, duman yumaklarının yükselip solması, kıvılcım savrulması, ekran sarsıntısı. Resimler yalnız kareleri ve
  sprite'ları verir.
- Pafta 1536 × 1024, saydam, **4 sütun × 3 satır** (hücre 384 px); 12 hücrenin hepsi dolu. Her parça kendi hücresinde ortada, her yanda en
  az 16 px boşluk, parçalar birbirine değmez. Yazı, bayrak, logo, işaret, kişi, kafatası yok; gerçekçi değil, neşeli çizgi film.

## Üretim (bulut, Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-PATLAMA.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hampatlama \
  python3 araclar/codex_gorsel.py PT01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek PT01` (tablo: `PATLAMA_PAFTALAR`, dosyanın sonunda). Hücreler sabit 384 px kutudan kesilir (kare dizisinde
merkez kaymasın diye sığdırılmaz). Çıktı: `www/gorsel/ptl-ates-1.webp` … `ptl-ates-8.webp`, `ptl-duman.webp`, `ptl-yildiz.webp`,
`ptl-sok.webp`, `ptl-catlak.webp`.

## Paftalar

### PT01: Bomba patlaması (saydam, 4 × 3)

Hücreler (soldan sağa, yukarıdan aşağı): 1-8 ateş topu kare dizisi; 9 duman yumağı; 10 yıldız/kıvılcım; 11 şok dalgası halkası; 12 çatlak zemin lekesi.

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/balon-bomba.webp`, `www/gorsel/an-patlama-2.webp`, `www/gorsel/bot.webp`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual children's
game, soft rounded shapes, clean dark-brown outline of even weight, saturated colours, one soft light from the UPPER LEFT. The attached
pictures are existing game items (bombs, an older explosion frame, the helper robot): copy their rendering and outline weight. Original
art only: no existing game's, film's or brand's art.

Sheet PT01: A CARTOON BOMB EXPLOSION KIT for a children's video game (2D illustrated sprite art; fun, cheerful, NOT realistic, NOT
scary, no gore, no blood). TRANSPARENT background everywhere outside the objects. No ground, no cast shadows, no text, no letters, no
numbers, no logos, no people, no grid lines, no frames, no borders.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px). All 12 cells are filled. Each cell holds exactly ONE picture, centred exactly in the middle of its cell, with at least 16 px of
empty transparent space on every side. Pictures never touch, never overlap and never cross into a neighbouring cell.

CELLS 1-8 (row 1 and row 2, left to right, top to bottom): an 8-FRAME FIREBALL ANIMATION of one cartoon bomb explosion, always centred
on the cell centre, seen from the side, billowing and puffy with a clean dark-brown outline, getting bigger and then fading out:
  frame 1: a tiny bright white-yellow flash star (about 25 percent of the cell);
  frame 2: a round white-yellow flash with short pointed rays (about 45 percent);
  frame 3: a bright yellow-orange fireball with a white-hot core, wavy lumpy edge (about 65 percent);
  frame 4: the biggest, fullest orange fireball with yellow core and red-orange edge, bulging lobes (about 85 percent of the cell);
  frame 5: still big, more orange and red, the core cooling, first dark-grey smoke curls on top (about 85 percent);
  frame 6: the fireball breaking apart into red-orange blobs mixed with a puffy dark-grey and brown smoke cloud (about 85 percent);
  frame 7: mostly a puffy grey-brown smoke cloud with a few dying red-orange embers, thinner (about 80 percent);
  frame 8: a thin, light, wispy grey smoke puff dissolving, nearly see-through (about 70 percent).
CELL 9 (row 3, first): ONE round puffy cartoon SMOKE PUFF: a soft light-grey cloud made of 4-5 round lobes with a thin darker outline and
a lighter highlight at the upper left; about 75 percent of the cell; symmetric enough to be rotated and scaled by code.
CELL 10 (row 3, second): ONE chunky cartoon SPARK STAR: a bright yellow four-pointed star with a white-hot centre and a thin orange
outline, perfectly symmetric (rotatable), about 70 percent of the cell.
CELL 11 (row 3, third): ONE SHOCKWAVE RING: a perfectly round, thin-to-thick cartoon ring (a flat circle band, hollow in the middle,
fully transparent inside) in pale yellow-white with a soft orange outer edge and a few tiny speed streaks on the outside; perfectly
circular and centred so code can scale it; about 90 percent of the cell.
CELL 12 (row 3, fourth): ONE CRACKED SCORCH MARK for the ground seen from above: a flat irregular dark brown-black burnt blotch with 6-8
short jagged cracks radiating out, a few small lighter pebbles around it, slightly oval, about 85 percent of the cell, flat (no height,
no shadow).
```
