# Hayalet Avcıları: Hayalet zırh parçaları için ChatGPT istem paketi (ZR01)

Hazırlandı: 2 Aralık 2026. Kullanıcının isteği: *"Hayaletler büyüyerek değil de zırhlanarak daha dayanıklı görünsünler; ufak zırh
emareleri şu anki görünümlerine eklenebilir."*

## Kurallar

- Görsel yalnız ChatGPT'den gelir; Claude çizmez, yalnız keser. Parçalar hayaletin mevcut resminin ÜSTÜNE bindirilir, bu yüzden
  **ayrı ayrı** ve **küçük** çizilir; hayaletin kendisi pafta içinde YOKTUR. Kod parçaları hayaletin gövde kutusuna göreli yere koyar
  ve hayaletle birlikte oynatır (kademe 1: alın bandı; 2: + omuzluklar; 3: + göğüs plakası; 4: göğüs plakası kemerli ve mavi ışıltılı
  kenarlı sürümüyle değişir). Başın üstüne parça yok (orada Dünya Turu ülke aksesuarları var).
- Pafta 1536 × 1024, saydam, **3 sütun × 2 satır** (hücre 512 px); 5 parça, 6. hücre BOŞ kalır. Her parça kendi hücresinde ortada,
  her yanda en az 24 px boşluk, parçalar birbirine değmez. Yazı, bayrak, logo, işaret, dinî simge, kişi, kafatası yok.

## Üretim (bulut, Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-ZIRH.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamzirh \
  python3 araclar/codex_gorsel.py ZR01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek ZR01` (tablo: `ZIRH_PAFTALAR`). Çıktı: `www/gorsel/zirh-alin.webp`, `zirh-omuz-sol.webp`,
`zirh-omuz-sag.webp`, `zirh-gogus.webp`, `zirh-gogus-kemer.webp`.

## Paftalar

### ZR01: Hayalet zırh parçaları (saydam, 3 × 2)

Hücreler: 1. alın bandı; 2. sol omuzluk; 3. sağ omuzluk; 4. göğüs plakası; 5. kemerli ve mavi ışıltılı göğüs plakası; 6. boş.

Ekler: `www/gorsel/hayalet-normal.webp`, `www/gorsel/esya-bomba.webp`, `www/gorsel/bot.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, one soft light from the UPPER LEFT. The first attached picture
is the cute round ghost enemy that will wear these parts: do NOT draw the ghost; draw ONLY the small armour pieces. Original art only:
no existing game's, film's or brand's characters.

Sheet ZR01: SMALL ARMOUR PIECES for a cute round ghost in a children's video game (2D illustrated sprite art). The pieces are laid
over the ghost by code, so every piece is a SEPARATE picture. TRANSPARENT background. No ghost, no body, no face, no ground, NO cast
shadows, no text, no letters, no numbers, no flags, no logos, no religious symbols, no people, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 3 COLUMNS x 2 ROWS (each cell
512 px). Each of the first 5 cells holds exactly ONE separate piece, centred in its cell, with at least 24 px of empty transparent
space on every side. Pieces never touch, never overlap and never cross into a neighbouring cell. Cell 6 (bottom right) stays
COMPLETELY EMPTY and transparent. Each piece is ONE single connected object.

MATERIAL: friendly cartoon metal, mid steel-grey with warm bronze edges and trim, a few round chunky rivets, soft light highlight at
the upper left, clean dark outline. Chubby and cute, never scary, no spikes. Each piece is drawn FLAT, FRONT-FACING, symmetric where
the part is symmetric, as if worn on a round ghost seen from the front.

CELL 1 (top left): the BROW BAND alone: a curved band of grey steel with bronze trim worn across a forehead, wide and low like a short
headband (about three times wider than tall, gently bent like a smile turned upside down), three round rivets in a row and a small
raised ridge in the middle. About 80 percent of the cell wide.

CELL 2 (top middle): the LEFT SHOULDER PAULDRON alone: a small rounded half-dome shoulder guard of grey steel with a bronze rim and two
rivets, made to sit on the LEFT side of the ghost (the dome curves up and to the left, the flat edge lies at the lower right). About 55
percent of the cell.

CELL 3 (top right): the RIGHT SHOULDER PAULDRON alone: the exact mirror image of cell 2, made to sit on the RIGHT side of the ghost
(dome curves up and to the right, flat edge at the lower left). About 55 percent of the cell.

CELL 4 (bottom left): the CHEST PLATE alone: a small rounded-rectangle breastplate of grey steel, slightly wider at the top and
rounded at the bottom, with a bronze rim, a raised centre ridge and four rivets, like a chubby cartoon knight's chest armour. No
emblem. About 70 percent of the cell wide.

CELL 5 (bottom middle): the SAME CHEST PLATE as cell 4 (same shape, size and look) but upgraded: a studded bronze BELT with a round
brass buckle runs across its lower part and slightly sticks out on both sides, and the whole rim of the plate and the belt edge have a
soft glowing light-blue magical shimmer (a thin bright cyan-blue glow line along the outer edges, a couple of tiny blue sparkles
touching the plate). About 75 percent of the cell wide.
```
