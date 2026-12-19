# Hayalet Avcıları: Gerçekçi havai fişek parçaları için ChatGPT istem paketi (FS01)

Hazırlandı: 3 Aralık 2026 (FSK1). Kullanıcının isteği: *"Şu kutlama havai fişeğinin sabit resmi güzel değil; onu da tamamen hareketli hale
getirelim, kod ve resim karışık olsun, çok ince resimler kullan, gerçekçi olsun."*

## Kurallar

- Görsel yalnız ChatGPT'den gelir; Claude çizmez, yalnız keser. **Hareket tamamen kodla** (www/havai-fisek.js): roket, patlama, yıldız izi,
  yerçekimi, titreme, söğüt, halka, çıtırtı, duman. Resimler yalnız ÇOK İNCE ışık parçalarını (sprite) verir; renk tonunu kod verir.
- Çizgi film kalın kontur YOK; gerçekçi, ince, ışıktan oluşan parçalar. Fişek ışığı SİYAH zeminde çekilmiş gibi verilir: pafta **opak saf siyah
  (#000000)** zeminlidir, parçalar ışık gibi parlar (kesici siyahtan saydamlık üretir; ekleme/lighter karışımı ile çizilir).
- Pafta 1536 × 1024, **4 sütun × 3 satır** (hücre 384 × 341); 12 hücrenin hepsi dolu. Parçalar renksiz: sıcak beyaz ve çok açık nötr tonlar
  (kod renklendirir). Yazı, logo, kişi yok.

## Üretim (bulut, Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-FISEK.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamfisek \
  python3 araclar/codex_gorsel.py FS01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek FS01` (tablo: `FISEK_PAFTALAR`). Siyah zeminden parlaklığa göre saydamlık çıkarılır, renk açılır.
Çıktı: `www/gorsel/fs-nokta.webp`, `fs-cizgi.webp`, `fs-yildiz.webp`, `fs-parilti.webp`, `fs-duman-1.webp`, `fs-duman-2.webp`, `fs-kor.webp`,
`fs-yildiz6.webp`, `fs-isik.webp`, `fs-catirti.webp`, `fs-duman-3.webp`, `fs-patlak.webp`.

## Paftalar

### FS01: Fişek ışık parçaları (siyah zemin, 4 × 3)

Hücreler (soldan sağa, yukarıdan aşağı): 1 yıldız noktası; 2 kıvılcım çizgisi; 3 ışık çakması yıldızı; 4 sim pırıltısı; 5-6-11 duman tülü;
7 kor; 8 altı kollu çakma; 9 yumuşak ışık diski; 10 çıtırtı çakması; 12 patlama ışığı.

```
STYLE FOR THIS SHEET: photographic, realistic, extremely delicate and fine: very thin, delicate, fine hairline sparks; tiny pinpoint stars; no thick shapes, no cartoon outlines, no blobs. Real-life firework light photographed at night: tiny glowing
points of light, hair-thin streaks, soft bloom. NOT cartoon, NOT chunky, NO outlines, NO thick strokes, NO painted look.

Sheet FS01: A KIT OF 12 TINY REALISTIC FIREWORK LIGHT SPRITES for a mobile game. Every picture is made only of LIGHT (warm white and very
pale neutral tones, no strong colours: the game tints them later) glowing on a FULLY OPAQUE, PURE BLACK (#000000) background. The whole
sheet background is flat pure black, no gradient, no vignette, no stars in the sky, no ground, no text, no letters, no numbers, no logos,
no people, no grid lines, no frames, no borders, no captions.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide, 341 px tall). All 12 cells are filled. Each cell holds exactly ONE picture, centred exactly in the middle of its cell, with
at least 24 px of pure black space on every side. Pictures never touch, never overlap and never cross into a neighbouring cell. Light
must fade smoothly to pure black before it reaches the cell edge.

CELLS (left to right, top to bottom):
 1: a single tiny STAR POINT: a very small, intense hot-white core with a soft, smooth, round glow falling off to black; about 40 percent
    of the cell; perfectly round and symmetric.
 2: a thin SPARK STREAK: a hair-thin straight horizontal line of light, brightest and thickest at the right end (a hot-white head) and
    tapering to nothing at the left; about 85 percent of the cell width, only a few pixels thick.
 3: a small LENS-FLARE STAR: a bright white core with a soft halo and four very thin, long, razor-fine light spikes (a plus-sign shape,
    one horizontal, one vertical) fading out; about 80 percent of the cell; symmetric.
 4: a GLITTER SPARKLE: a tiny diamond-shaped twinkle: a very bright small centre with four extremely thin crossing rays that are longer
    horizontally and vertically, plus a faint soft halo; about 60 percent of the cell; symmetric.
 5: a soft SMOKE VEIL: a thin, wispy, translucent, drifting pale grey-white smoke puff, like firework smoke lit from below by faint
    light, with feathery realistic edges, no outline; about 85 percent of the cell; faint and delicate.
 6: another different soft SMOKE VEIL: a long thin curling wisp of pale grey smoke, realistic, translucent, no outline; about 85 percent.
 7: an EMBER: a small glowing hot-white core with a short soft warm halo and two or three tiny fine sparks flying off it; about 55 percent.
 8: a SIX-POINT FLASH: a bright white centre with six very thin long rays at 60 degree spacing and a soft halo; razor-fine rays;
    about 85 percent; symmetric.
 9: a SOFT GLOW DISC: a large smooth round bloom, white at the centre fading to black at the edge, like out-of-focus light (bokeh);
    about 90 percent; perfectly round and symmetric.
10: a CRACKLE FLASH: a very tiny sharp white flash point with a tiny sharp halo and four very short fine rays; about 30 percent of the cell.
11: a third SMOKE VEIL: a rounder, soft, thin translucent grey-white smoke puff with feathery realistic edges and a faint lighter core,
    no outline; about 85 percent.
12: a BURST LIGHT: a soft circular flash of light: a white-hot centre with a wide smooth glow and many (about 24) hair-thin rays of
    different lengths spreading out in all directions, like the instant of a firework burst; about 90 percent; roughly symmetric.
```
