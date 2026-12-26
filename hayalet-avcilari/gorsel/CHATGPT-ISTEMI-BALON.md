# Hayalet Avcıları: Bombardıman Balonu için ChatGPT istem paketi (BL01)

Hazırlandı: 2 Aralık 2026. Kullanıcının isteği: *"Bombardıman balonu silahı ekleyelim. Çok pahalı olsun, 5 dk'da şarj olsun, hasar
gücü yüksek olsun. Tıklayınca arkadan gelsin, hayaletlere bomba atsın. Görseller GPT ile, animasyonları olabildiğince kodla."*

## Kurallar

- Görsel yalnız ChatGPT'den gelir; Claude çizmez, yalnız keser. **Hareket tamamen kodla**: süzülme, sepet sallanması, pervane dönmesi,
  gölge, bomba düşüşü, patlama. Bu yüzden balon **ayrı parçalar** olarak çizilir.
- Pafta 1536 × 1024, saydam, **3 sütun × 2 satır** (hücre 512 px); 5 parça, 6. hücre BOŞ kalır. Her parça kendi hücresinde ortada,
  her yanda en az 24 px boşluk, parçalar birbirine değmez. Yazı, bayrak, logo, işaret, kişi, kafatası yok; sevimli çocuk oyunu.

## Üretim (bulut, Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-BALON.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hambalon \
  python3 araclar/codex_gorsel.py BL01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek BL01` (tablo: `BALON_PAFTALAR`, dosyanın sonunda). Bağlı bileşenler merkezlerine göre 3 × 2
hücreye atanır. Çıktı: `www/gorsel/balon-govde.webp`, `balon-sepet.webp`, `balon-pervane.webp`, `balon-bomba.webp`, `balon-simge.webp`.

## Paftalar

### BL01: Bombardıman balonu parçaları (saydam, 3 × 2)

Hücreler: 1. balon gövdesi; 2. sepet; 3. pervane; 4. düşen bomba; 5. mağaza ve düğme simgesi; 6. boş.

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/esya-roket.webp`, `www/gorsel/esya-simsek.webp`, `www/gorsel/bot.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, saturated colours, one soft light from the UPPER LEFT. The
attached pictures are existing game items (bomb, rocket, lightning, helper robot): copy their rendering, outline weight and mood.
Original art only: no existing game's, film's or brand's characters.

Sheet BL01: PARTS OF A CUTE BOMBER HOT-AIR BALLOON for a children's video game (2D illustrated sprite art). The balloon will be
assembled and animated by code, so every part is a SEPARATE picture. TRANSPARENT background. No ground, NO cast shadows, no text, no
letters, no numbers, no flags, no logos, no people, no grid lines, no frames, no arrows, no smoke, no fire.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 3 COLUMNS x 2 ROWS (each cell
512 px). Each of the first 5 cells holds exactly ONE separate part, centred in its cell, with at least 24 px of empty transparent
space on every side. Parts never touch, never overlap and never cross into a neighbouring cell. Cell 6 (bottom right) stays COMPLETELY
EMPTY and transparent. Each part is ONE single connected object.

THE BALLOON IS DRAWN IN FLAT SIDE VIEW (no perspective), friendly and chubby, in warm red, orange and cream stripes with a few small
round patches sewn on; a little military-bomber feeling made cute (an olive-green band, a small brass rivet strip), never scary.

CELL 1 (top left): the BALLOON ENVELOPE alone: a big round teardrop hot-air balloon body, wider at the top, narrowing to an open neck
at the bottom (a short round opening with a thin rope ring), vertical stripes in red, orange and cream, two round patches, a soft
highlight at the upper left, NO face. About 80 percent of the cell high.

CELL 2 (top middle): the BASKET alone: a chunky woven wicker gondola seen from the side, slightly flared, with a leather rim on top and
four short ropes going straight up from the rim corners and stopping at the top edge of the part, two small brass lamps on the sides,
and on one side a little net holding three tiny round black bombs with short fuses. The basket is EMPTY (nobody inside). About 70
percent of the cell.

CELL 3 (top right): the PROPELLER alone: a front-facing round propeller: a brass hub in the middle with four cartoon wooden-and-brass
blades arranged like a plus sign (up, down, left, right), perfectly symmetric so that code can rotate it, blades slightly curved and
rounded, a small shiny bolt in the hub. About 75 percent of the cell, centred exactly on the hub.

CELL 4 (bottom left): the FALLING BOMB alone: a chubby round black cartoon bomb seen from the side, dropping from the sky: the rounded
metal NOSE points DOWN and a small stubby tail with three little tail fins is at the TOP. Dark navy-black body with a soft light-blue
highlight at the upper left and a thin orange band around the middle. No fuse, no spark. About 65 percent of the cell high.

CELL 5 (bottom middle): the SHOP AND BUTTON ICON: the whole cute bomber balloon assembled as one simple bold icon (striped envelope on
top, basket under it with the ropes, ONE small black bomb hanging under the basket, a small propeller on the back of the basket), a bit
bolder and simpler than the separate parts so that it reads at 48 px, slightly thicker outline. About 85 percent of the cell.
```
