# Hayalet Avcıları: Kırılan buz/cam hayalet bloğu için ChatGPT istem paketi (CM01)

Hazırlandı: 9 Aralık 2026 (CAM1). Kullanıcının isteği: *"Dondurulmuş hayaletler cam gibi kırılarak ölsün. Camın kırılma sesi gelsin. Yerlere kırılıp etrafa saçılma efektini kod ve yine resimlerle karışık bir şekilde yapalım."*

## Kurallar

- Görsel yalnız ChatGPT'den gelir; Claude çizmez, yalnız keser. **Hareket kodla**: kare dizisi oynatma, kıvılcım tozu,
  kıymık savrulması (dönerek uçan parçalar), pırıltı tozunun sönmesi, yere saçılan kırık öbeğinin belirmesi. Resimler yalnız kareleri ve
  sprite'ları verir.
- Pafta 1536 × 1024, saydam, **4 sütun × 3 satır** (hücre 384 px); 12 hücrenin hepsi dolu. Her parça kendi hücresinde ortada, her yanda en
  az 16 px boşluk, parçalar birbirine değmez. Yazı, bayrak, logo, işaret, kişi, kafatası yok; gerçekçi değil, neşeli çizgi film.

## Üretim (bulut, Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-CAM.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hampatlama \
  python3 araclar/codex_gorsel.py CM01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek CM01` (tablo: `PATLAMA_PAFTALAR`, dosyanın sonunda). Hücre 1-4 sabit 384 px kutudan kesilir (kare dizisinde
merkez kaymasın diye sığdırılmaz); kıymıklar, pırıltı ve yer öbeği içerik kutusuna kırpılır. Çıktı: `www/gorsel/cam-kir-1.webp` …
`cam-kir-4.webp`, `cam-parca-1.webp` … `cam-parca-6.webp`, `cam-pirilti.webp`, `cam-yer.webp`.

## Paftalar

### CM01: Kırılan buz / cam hayalet bloğu (saydam, 4 × 3)

Hücreler (soldan sağa, yukarıdan aşağı): 1-4 kırılma kare dizisi; 5-7 iri kıymıklar; 8-9 orta boy kırıklar; 10 minik kırıntı öbeği;
11 buz pırıltı yıldızı; 12 yere saçılmış kırık öbek (üstten).

Ekler: `www/gorsel/an-donma-3.webp`, `www/gorsel/an-cozulme-2.webp`, `www/gorsel/an-buz-2.webp`, `www/gorsel/ptl-yildiz.webp`.

```
STYLE FOR THIS SHEET: match the attached game art: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual children's
game, soft rounded shapes, clean dark-brown outline of even weight, saturated colours, one soft light from the UPPER LEFT. The attached
pictures are existing game items (a frozen ghost block, a thawing frame, an ice item, a sparkle star): copy their rendering and outline
weight. Original art only: no existing game's, film's or brand's art.

Sheet CM01: A CARTOON SHATTERING ICE / GLASS BLOCK KIT for a children's video game (2D illustrated sprite art; fun, cheerful, NOT
realistic, NOT scary, no gore, no blood). TRANSPARENT background everywhere outside the objects. No ground, no cast shadows, no text, no
letters, no numbers, no logos, no people, no grid lines, no frames, no borders.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px). All 12 cells are filled. Each cell holds exactly ONE picture, centred exactly in the middle of its cell, with at least 16 px of
empty transparent space on every side. Pictures never touch, never overlap and never cross into a neighbouring cell.

CELLS 1-4 (row 1, left to right): a 4-FRAME SHATTER ANIMATION of one frozen ghost block breaking apart, always centred on the cell
centre, seen from the side, pale translucent light-blue ice with a white crack network and a clean dark-brown outline, getting more
broken and then scattering:
  frame 1: the intact block, hollow inside (NO ghost inside), covered all over with a white crack network, same shape and colours as the
    frozen block in the attached freezing frame (about 50 percent of the cell);
  frame 2: the same block splitting into 5-6 large chunks, a bright white flash in the middle, chunks just starting to separate
    (about 65 percent);
  frame 3: the chunks flung outward and shrinking, tiny sparkles between them (about 88 percent);
  frame 4: only small crumbs and a fading sparkle dust, sparse (about 90 percent).
CELL 5 (row 2, first): ONE large ice/glass shard: a triangular splinter, pale translucent light-blue with a white edge highlight, a
single piece, rounded tips, about 80 percent of the cell, rotatable.
CELL 6 (row 2, second): ONE large ice/glass shard: a long wedge splinter, pale translucent light-blue with a white edge highlight, a
single piece, rounded tips, about 80 percent of the cell, rotatable.
CELL 7 (row 2, third): ONE large ice/glass shard: a trapezoid splinter, pale translucent light-blue with a white edge highlight, a
single piece, rounded tips, about 80 percent of the cell, rotatable.
CELL 8 (row 2, fourth): ONE medium angular broken piece: a pentagon chunk, pale translucent light-blue with a white edge highlight,
rounded corners, about 65 percent of the cell.
CELL 9 (row 3, first): ONE medium angular broken piece: a short wedge chunk, pale translucent light-blue with a white edge highlight,
rounded corners, about 65 percent of the cell.
CELL 10 (row 3, second): ONE CLUSTER of 3 tiny crumbs close together (a single sprite): small pale light-blue bits with white edge
highlights, about 55 percent of the cell.
CELL 11 (row 3, third): ONE four-pointed symmetric ICE SPARKLE STAR: a white-hot centre with a pale light-blue edge, perfectly symmetric
(rotatable), about 70 percent of the cell.
CELL 12 (row 3, fourth): ONE SCATTERED BROKEN ICE PATCH for the ground seen from ABOVE: 8-10 small flat broken ice/glass pieces spread
out with a faint wet pale light-blue puddle underneath, flat (no height, no shadow), slightly oval, about 80 percent of the cell.
```

Kurallar (özet): her hücrede tek resim, ortada, her yanda ≥ 16 px boşluk, taşma yok; zemin, gölge, yazı, logo, kişi, ızgara çizgisi yok;
neşeli, korkutucu değil; kıymıkların uçları yuvarlatılmış, keskin/tehlikeli görünmez; ışık sol üstten; çizgi ağırlığı eklerdeki gibi.
"sharp", "dangerous", "realistic", "weapon" çağrışımlı sözcük KULLANMA. Hücrelere hayalet, kişi, yazı koyma.
