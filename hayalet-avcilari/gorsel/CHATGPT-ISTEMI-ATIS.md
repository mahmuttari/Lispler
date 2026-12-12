# Hayalet Avcıları: Hayalet Atış Şekilleri için ChatGPT istem paketi (AT01)

Hazırlandı: 2 Aralık 2026. Kullanıcının isteği: *"Hayaletlere yeni atış şekilleri koyalım. Bazıları üstten muz şeklinde atsın
(parabolik), bazısı büyü gibi atışlar yapsın, bazısı top gibi bir şey yuvarlasın, bazısı arkasında dinamit bıraksın, sonra patlasın."*

## Kurallar

- Görsel yalnız ChatGPT'den gelir; Claude çizmez, yalnız keser. **Hareket tamamen kodla**: yayda dönme, yükselip alçalma, gölge, yuvarlanma
  dönüşü, toz, kıvılcım, geri sayım halkası, patlama (mevcut BOM1 patlaması). Bu yüzden parçalar **ayrı** ve dönmeye uygun çizilir.
- Pafta 1536 × 1024, saydam, **3 sütun × 2 satır** (hücre 512 px); 6 hücrenin hepsi dolu. Her parça kendi hücresinde ortada, her yanda
  en az 24 px boşluk, parçalar birbirine değmez. Yazı, harf, sayı, bayrak, logo, kişi, kafatası yok. Gerçekçi silah ya da patlayıcı değil:
  çizgi film oyuncağı gibi (dinamit çubuğu kırmızı bir mum gibi sevimli).

## Üretim (bulut, Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-ATIS.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamatis \
  python3 araclar/codex_gorsel.py AT01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek AT01` (tablo: `ATIS_PAFTALAR`). Çıktı: `www/gorsel/atis-balcik.webp`, `atis-buyu.webp`,
`atis-top.webp`, `atis-dinamit.webp`, `atis-leke.webp`, `atis-hedef.webp`.

## Paftalar

### AT01: Hayalet atış parçaları (saydam, 3 × 2)

Hücreler: 1. balçık topu (parabolik atış); 2. büyü küresi; 3. dikenli yuvarlanan top; 4. dinamit çubuğu; 5. iniş sıçraması lekesi; 6. hedef halkası.

Ekler: `www/gorsel/atis-hayalet.webp`, `www/gorsel/atis-boss.webp`, `www/gorsel/totem-kivilcim.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated colours, one soft light from the UPPER LEFT. The
attached pictures are existing game projectiles and a spark: copy their rendering, outline weight and mood. Original art only: no
existing game's, film's or brand's characters.

Sheet AT01: SIX SEPARATE THROWN-OBJECT SPRITES that cartoon ghosts throw at a young monster-hunter in a children's video game (2D
illustrated sprite art, harmless and silly, NOT realistic weapons). TRANSPARENT background. No ground, NO cast shadows, no text, no
letters, no numbers, no flags, no logos, no people, no grid lines, no frames, no arrows, no smoke clouds, no motion lines.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 3 COLUMNS x 2 ROWS (each cell
512 px). Each of the six cells holds exactly ONE separate object, centred in its cell, with at least 24 px of empty transparent space on
every side. Objects never touch, never overlap and never cross into a neighbouring cell. Each object is ONE single connected shape.

CELL 1 (top left): a GHOST SLIME BALL: a round, wobbly, glossy lime-green slime glob with a lighter swirl on it, two tiny drips on the
bottom edge and a bright white highlight at the upper left, slightly translucent-looking but fully opaque. About 60 percent of the cell.
Roughly round so that code can spin it.

CELL 2 (top middle): a MAGIC ORB: a glowing sphere whose body is purple with a swirling green-and-violet energy pattern inside, a bright
white-pink core spot, a thin glossy dark-violet outline and a few tiny round sparkle dots just touching its rim (as part of the shape).
Perfectly round and symmetric so that code can scale and pulse it. About 60 percent of the cell.

CELL 3 (top right): a SPIKED ROLLING BALL: a round grey-brown stone ball with chunky short rounded cartoon spikes sticking out evenly
in all directions (eight to ten stubby spikes), cracks and little pebble bumps painted on it, a lighter warm grey on the upper left.
Seen from the side, radially near-symmetric so that code can rotate it. About 70 percent of the cell.

CELL 4 (bottom left): a CARTOON DYNAMITE STICK lying DIAGONALLY (upper right to lower left): a fat, cute red cylinder like a big candle
with two cream-coloured bands, plain with NO writing at all, flat round end caps, and a short twisted brown fuse rope coming from the
top end, ending in a tiny unlit dark-grey tip (no flame, no spark, no smoke: code adds the spark). About 75 percent of the cell long.

CELL 5 (bottom middle): a SLIME SPLAT: a flat top-down splash mark of lime-green slime on the ground, a round blob in the centre with
seven or eight short rounded splash arms around it and three small droplets that stay connected by thin slime bridges (it must be ONE
connected shape), a few glossy highlights. About 80 percent of the cell wide.

CELL 6 (bottom right): a TARGET RING: a flat top-down danger marker lying on the ground, seen from directly above: a perfect round ring,
thick soft red-orange band with a thin cream inner edge and four small cream tick dots at the top, bottom, left and right, the CENTRE
of the ring completely TRANSPARENT (empty), soft but opaque edges (no fog, no glow box). About 90 percent of the cell wide and tall.
```
