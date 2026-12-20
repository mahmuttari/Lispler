# Hayalet Avcıları: avcı süsleri (AVS1) için ChatGPT istem paketi (AS01)

Hazırlandı: 19 Aralık 2026 (AVS1). Kullanıcı: "süslemeler mantıklı geldi" (avcı ve araç süsü). Oyun kodu `www/avci-sus.js`.
Görseller yalnız ChatGPT'den gelir; Claude çizmez, yalnız paftayı keser. Resim yokken oyunda basit kod yedeği görünür.

## Kurallar

- Pafta 1536 × 1024, saydam. **6 sütun × 2 satır** (hücre 256 × 512), 12 hücre dolu. Her parça tek parça, hücresinin ortasında,
  hücre kenarlarından en az 24 px boşluk; parçalar birbirine değmez. Yazı yok.
- Biçem: ekteki oyun parçalarıyla aynı (2B çizgi film, kalın koyu dış hat, parlak, sevimli, çocuklara uygun).

## Üretim (Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-AVCISUS.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamkol python3 araclar/codex_gorsel.py AS01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek AS01` (tablo: `KOL_PAFTALAR['AS01']`). Çıktı: avs-iz-<tür> ve avs-hale-<renk>.

## Paftalar

### AS01: avcı izi parçacıkları ve ayak haleleri (saydam, 2 satır × 6 parça)

Ekler: `www/gorsel/totem-kivilcim.webp`, `www/gorsel/totem-aura.webp`, `www/gorsel/kol-yildiztozu.webp`.

```
A sprite sheet of 12 separate small game decorations for a cute children's ghost-hunting game. FULLY TRANSPARENT background.
Exactly 6 columns and 2 rows on a 1536x1024 canvas: each cell is 256 px wide and 512 px tall, one item centred in each cell,
at least 24 px of empty space around every item, items never touch. No text.
Style: same as the attached pieces: 2D cartoon, thick dark outline, bright friendly colours, soft glow, cute.
Row 1 = TRAIL PARTICLES that float behind a running hero (each about 150 px, simple chunky shape, readable when tiny):
 1 a golden five-point star with a little sparkle
 2 a pink heart
 3 a light-blue snowflake
 4 a shiny soap bubble (transparent-looking, rainbow rim, white highlight)
 5 a purple music note
 6 a small pink-and-yellow flower blossom
Row 2 = GROUND HALOS seen from above at an angle: a flat glowing ELLIPSE RING lying on the ground (about 230 px wide, 110 px tall,
hollow centre, soft outer glow, a few tiny sparkles on the ring), one colour each:
 7 pink   8 sky blue   9 lime green   10 gold   11 violet   12 rainbow (the ring goes through all rainbow colours)
```

Kesim (uzun kenar): iz parçacıkları 64 px, haleler 192 px.

### AS02: araç boyası simgeleri (saydam, 1 satır × 6 parça)

Hazırlandı: 20 Aralık 2026 (AVS3). Kullanıcı: "Sen hiçbir şekilde görsel oluşturma. Bütün görselleri ChatGPT oluştursun."
Eskiden Süsler penceresinin "Araç boyası" sekmesinde kodla çizilmiş renk daireleri vardı; bunların yerine geçer.
Kesim: `python3 araclar/gorsel_kes.py --ek AS02`, çıktı `avs-boya-<renk>` (128 px).

Ekler: `www/gorsel/avs-hale-pembe.webp`, `www/gorsel/avs-iz-yildiz.webp`.

```
A sprite sheet of 6 separate small game icons for a cute children's ghost-hunting game. FULLY TRANSPARENT background.
Exactly 6 columns and 1 row on a 1536x1024 canvas: each cell is 256 px wide, one icon centred in each cell (vertically centred
on the canvas), each icon about 200 px, at least 28 px of empty space around every icon, icons never touch. No text.
Style: same as the attached pieces: 2D cartoon, thick dark outline, bright glossy colours, soft glow, cute.
Each icon = a small open PAINT BUCKET with a thick glossy paint splash bulging out of its top and one fat drip running down
its side, the paint and the splash in one colour, a white shine highlight, a tiny sparkle. The bucket body is a light grey
metal can with a dark outline. Same bucket shape in all 6; only the paint colour changes, left to right:
 1 hot pink   2 violet purple   3 sky blue   4 lime green   5 bright red   6 shiny metallic gold (yellow-gold with highlights)
```
