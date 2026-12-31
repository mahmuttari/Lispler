# Hayalet Avcıları: Kayan Yıldız Kuyruk Parçaları için ChatGPT istem paketi (KY01)

Hazırlandı: 2 Aralık 2026 (MEN7). Kullanıcının isteği: *"Yarasa giriş ekranında aşırı hızlı kanat çırpıyor. Bu kuyruklu yıldızın da arkasındaki
resimli yıldız kuyruğunun peşine kodla kuyruk çok absürt olmuş. Kodunu biraz daha renklendirelim; resimlerle güzelleştirerek parça parça
resimlerle hibrit bir şey hazırlayalım."*

## Kurallar

- Görsel yalnız ChatGPT'den gelir; Claude çizmez, yalnız keser. **Hareket tamamen kodla** (CSS): kayan yıldızın ardından dökülen, dönerek
  küçülüp sönen parçalar. Parçalar ayrı ve küçüktür; ana menüde hemen gerekir, bu yüzden toplam boyut ≤ 40 KB.
- Pafta 1536 × 1024, saydam, **3 sütun × 2 satır** (hücre 512 px); 6 hücrenin hepsi dolu. Yazı, harf, sayı, bayrak, logo, kişi yok.

## Üretim (bulut, Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-KAYAN.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamkayan \
  python3 araclar/codex_gorsel.py KY01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek KY01` (tablo: `KAYAN_PAFTALAR`). Çıktı: `www/gorsel/kayan-yildiz-pembe.webp`,
`kayan-yildiz-sari.webp`, `kayan-parilti-cam.webp`, `kayan-top-mor.webp`, `kayan-top-gunes.webp`, `kayan-kivilcim.webp`.

## Paftalar

### KY01: Kayan yıldız kuyruk parçaları (saydam, 3 × 2)

Hücreler: 1. pembe dört köşeli pırıltı; 2. sarı beş köşeli minik yıldız; 3. camgöbeği dört köşeli pırıltı; 4. mor ışık topu; 5. sarı-pembe ışık topu; 6. minik gökkuşağı kıvılcımı.

Ekler: `www/gorsel/menu-kayan.webp`, `www/gorsel/menu-parilti.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, glossy, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, saturated cheerful colours, one soft light from the UPPER LEFT. The attached pictures are an
existing shooting star with a rainbow tail and a sparkle: copy their rendering and mood. Original art only: no existing game's, film's
or brand's characters.

Sheet KY01: SIX SEPARATE TINY MAGICAL SPARKLE SPRITES that drift off the tail of a shooting star in a children's video game (2D
illustrated sprite art, cheerful and sweet). TRANSPARENT background. No ground, NO cast shadows, no text, no letters, no numbers, no
flags, no logos, no people, no grid lines, no frames, no arrows, no smoke, no mist, no big glow halos.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 3 COLUMNS x 2 ROWS (each cell
512 px). Each of the six cells holds exactly ONE separate object, centred in its cell, with at least 24 px of empty transparent space on
every side. Objects never touch, never overlap and never cross into a neighbouring cell. Each object is ONE single connected shape with
soft but clearly OPAQUE edges (the shape itself is a solid sprite; do not use faint semi-transparent glow around it).

CELL 1 (top left): a FOUR-POINTED SPARKLE (a rounded diamond-star like a twinkle), glossy bubblegum PINK with a white-pink core and a
thin darker pink rim, symmetric so that code can spin it. About 70 percent of the cell.

CELL 2 (top middle): a tiny FIVE-POINTED STAR with chubby rounded points, glossy warm YELLOW with a lighter yellow highlight on the upper
left and a thin orange rim, symmetric so that code can spin it. About 65 percent of the cell.

CELL 3 (top right): a FOUR-POINTED SPARKLE with long thin points, glossy AQUA-CYAN (turquoise) with a white core and a thin deeper teal
rim, symmetric so that code can spin it. About 70 percent of the cell.

CELL 4 (bottom left): a soft glowing LIGHT ORB: a perfectly round sphere, PURPLE-VIOLET with a lighter lilac centre and a small white
highlight at the upper left, smooth edge (like a glossy bead made of light). Perfectly round. About 55 percent of the cell.

CELL 5 (bottom middle): a soft glowing LIGHT ORB: a perfectly round sphere with a SUNNY YELLOW centre fading to WARM PINK at the rim, a
small white highlight at the upper left, smooth edge (a glossy bead made of light). Perfectly round. About 55 percent of the cell.

CELL 6 (bottom right): a MINI RAINBOW SPARK: a short, chubby, curved comet-like sparkle (a small fat teardrop with a curving tail), its
body showing smooth bands of pink, yellow, aqua and violet like a tiny rainbow, one small white highlight, tail pointing to the lower
left. ONE connected shape. About 75 percent of the cell.
```
