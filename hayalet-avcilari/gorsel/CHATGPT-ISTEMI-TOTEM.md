# Hayalet Avcıları: Süreli Totem Kuleler için ChatGPT istem paketi (TT01)

Hazırlandı: 2 Aralık 2026. Kullanıcının isteği: *"Süreli totem kulelerle saldırı savunması ekleyelim; karakterleri geliştirdik, bu gibi
özellikler açılsın."* Karakterin toplam geliştirme seviyesi 8, 16, 24'e ulaşınca savaşta yere dikilen süreli üç totem açılır:
Ok Totemi (saldırı), Kalkan Totemi (savunma), Şimşek Totemi (saldırı).

## Kurallar

- Görsel yalnız ChatGPT'den gelir; Claude çizmez, yalnız keser. **Hareket tamamen kodla**: yerden yükselme, süre bitince sönme, ok
  uçuşu, aura nabzı, şimşek çizgisi (parçalı çizgi kodla çizilir), parlama. Bu yüzden parçalar **ayrı** çizilir.
- Pafta 1536 × 1024, saydam, **3 sütun × 2 satır** (hücre 512 px); 6 hücrenin hepsi dolu. Her parça kendi hücresinde ortada, her yanda
  en az 24 px boşluk, parçalar birbirine değmez. Yazı, bayrak, logo, işaret, kişi, kafatası yok; **dinî ya da kutsal simge yok**
  (totem burada renkli oyma bir oyun kulesidir: neşeli yüz, geometrik desen). Sevimli çocuk oyunu.
- Totemler düşman "totem" hayaletinden (gri taş heykel) farklıdır: bunlar parlak renkli, yerden yükselen DOST kulelerdir.

## Üretim (bulut, Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-TOTEM.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamtotem \
  python3 araclar/codex_gorsel.py TT01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek TT01` (tablo: `TOTEM_PAFTALAR`, dosyanın sonunda). Bağlı bileşenler merkezlerine göre 3 × 2
hücreye atanır. Çıktı: `www/gorsel/totem-ok.webp`, `totem-kalkan.webp`, `totem-simsek.webp`, `totem-ok-mermi.webp`,
`totem-aura.webp`, `totem-kivilcim.webp`.

## Paftalar

### TT01: Süreli totem kuleler (saydam, 3 × 2)

Hücreler: 1. Ok Totemi; 2. Kalkan Totemi; 3. Şimşek Totemi; 4. ok mermisi; 5. kalkan aurası yüzüğü; 6. şimşek kıvılcımı.

Ekler: `www/gorsel/balon-simge.webp`, `www/gorsel/esya-simsek.webp`, `www/gorsel/bot.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated colours, one soft light from the UPPER LEFT. The
attached pictures are existing game items (a balloon icon, a lightning item, the helper robot): copy their rendering, outline weight
and mood. Original art only: no existing game's, film's or brand's characters.

Sheet TT01: THREE FRIENDLY CARVED TOTEM TOWERS AND THEIR PARTS for a children's video game (2D illustrated sprite art). They are
defensive towers that a young monster-hunter plants in the ground for a short time. The towers are seen from a slightly raised FRONT
view (as in a top-down adventure game: you see the front and a little of the top). TRANSPARENT background. No ground, NO cast shadows,
no text, no letters, no numbers, no flags, no logos, no people, no grid lines, no frames, no arrows, no smoke. The towers are colourful
carved WOODEN-AND-STONE play-pole towers with simple geometric patterns and a cheerful carved face; they are a toy-like game object,
NOT religious, NOT sacred, no crosses, no crescents, no idols, nothing scary.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 3 COLUMNS x 2 ROWS (each cell
512 px). Each of the six cells holds exactly ONE separate part, centred in its cell, with at least 24 px of empty transparent space on
every side. Parts never touch, never overlap and never cross into a neighbouring cell. Each part is ONE single connected object.

CELL 1 (top left): the ARROW TOTEM: a chunky stacked carved pole tower about 3 blocks high, warm orange and sunny yellow with a green
band, a round cheerful face block in the middle, a little wooden bow-and-arrow emblem carved on the top block and a short feathered
arrow-shaped crest on the very top; the base is a stubby round stone ring. About 85 percent of the cell high. Mood: sporty, brave.

CELL 2 (top middle): the SHIELD TOTEM: a chunky stacked carved pole tower about 3 blocks high, cool turquoise and sky blue with a cream
band, a round calm face block in the middle, a big round shield emblem on the front block and two small stone shield "wings" at the
sides of the top; stubby round stone ring base. About 85 percent of the cell high. Mood: protective, calm.

CELL 3 (top right): the LIGHTNING TOTEM: a chunky stacked carved pole tower about 3 blocks high, purple and violet with bright yellow
accents, an excited face block in the middle with big round eyes, a carved zig-zag lightning pattern on the top block and a small
glowing yellow crystal on the very top; stubby round stone ring base. About 85 percent of the cell high. Mood: energetic.

CELL 4 (bottom left): the TOTEM ARROW alone: a small chubby cartoon arrow lying HORIZONTALLY with the tip pointing to the RIGHT:
golden-orange arrowhead, wooden shaft, two cream-and-red fluffy feathers at the left end. No motion lines, no glow. About 70 percent of
the cell wide.

CELL 5 (bottom middle): the SHIELD AURA RING: a flat top-down magic ring lying on the ground, seen from directly above: a perfect
round ring, thick soft turquoise and white light band with tiny carved rune-like dots (just dots and short strokes, no letters), the
CENTRE of the ring completely TRANSPARENT (empty), soft but opaque edges (no fog). About 90 percent of the cell wide and tall.

CELL 6 (bottom right): the LIGHTNING SPARK: a single bright four-pointed star-shaped electric spark / impact flash, yellow-white core
with a violet outline and tiny rounded sparkle points around it, perfectly symmetric so that code can rotate and scale it. About 70
percent of the cell.
```
