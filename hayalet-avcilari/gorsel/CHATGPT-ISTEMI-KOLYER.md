# Hayalet Avcıları: yerde ışıldayan kartlar (KOL2) için ChatGPT istem paketi (KD01)

Hazırlandı: 19 Aralık 2026 (KOL2). Kullanıcı: "Bu kartlar ışıltılı bir şekilde yerde bulunan bir parça olarak toplansın, böyle kendi
kendine beliriyor, bulma hissi oluşmuyor." Oyun kodu `www/koleksiyon.js` (kolYerCiz). Claude çizmez, yalnız paftayı keser.

## Kurallar

- Pafta 1536 × 1024, saydam. **6 sütun × 2 satır** (hücre 256 × 512), 12 hücre dolu. Her parça tek parça, hücresinin ortasında,
  hücre kenarlarından en az 24 px boşluk; parçalar birbirine değmez. Yazı yok.
- Biçem: ekteki kart resimleriyle aynı (2B çizgi film, kalın koyu dış hat, parlak, sevimli, çocuklara uygun).

## Üretim (Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-KOLYER.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamkol python3 araclar/codex_gorsel.py KD01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek KD01` (tablo: `KOL_PAFTALAR['KD01']`). Çıktı: kolyer-arka-<seri> ve kolyer-<parça>.

## Paftalar

### KD01: yerdeki gizemli kart arka yüzleri ve ışıltılar (saydam, 2 satır × 6 parça)

Ekler: `www/gorsel/kol-ayicik.webp`, `www/gorsel/kol-roket.webp`, `www/gorsel/kol-tac.webp`.

```
A sprite sheet of 12 separate game pieces for a cute children's ghost-hunting game. FULLY TRANSPARENT background.
Exactly 6 columns and 2 rows on a 1536x1024 canvas: each cell is 256 px wide and 512 px tall, one item centred in each cell,
at least 24 px of empty space around every item, items never touch. No text, no letters, no numbers.
Style: same as the attached collectible cards: 2D cartoon, thick dark outline, bright friendly colours, soft glow, cute.
Row 1 = the BACK SIDE of a mysterious collectible card lying ready to be picked up: an upright playing card (about 170 px wide,
230 px tall), rounded corners, thick gold frame with little gems, a magical glowing pattern, and ONE big cute symbol in the middle.
Each card has a different colour and symbol:
 1 warm orange card, symbol: a teddy bear head
 2 candy pink card, symbol: a swirl lollipop
 3 deep red card, symbol: a glowing paper lantern
 4 leaf green card, symbol: a paw print
 5 midnight blue card with tiny stars, symbol: a little rocket
 6 royal purple card, symbol: a golden crown
Row 2 = magic effects around a treasure found on the ground:
 7 a soft golden LIGHT POOL on the ground seen from an angle: a flat glowing ellipse (about 230 px wide, 100 px tall), bright centre fading out
 8 a vertical golden LIGHT BEAM rising from the ground (about 90 px wide, 420 px tall), soft and fading to transparent at the top
 9 a single white-gold four-point TWINKLE sparkle (about 120 px)
 10 a PICKUP BURST: a ring of golden stars and sparkles bursting outward (about 220 px)
 11 a small cluster of three tiny golden sparkles (about 140 px)
 12 a soft round golden GLOW orb with a white centre (about 180 px)
```

Kesim (uzun kenar): kart arka yüzleri 128 px, ışık havuzu 192 px, ışın 256 px, öbürleri 96 px.
