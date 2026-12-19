# Hayalet Avcıları: mitralyöz kulesi (KUL1) için ChatGPT istem paketi (KU01)

Hazırlandı: 19 Aralık 2026 (KUL1). Kullanıcı: ileri bölümlerde avcının geçip kullanacağı sabit kule / mitralyöz. Oyun kodu `www/kule.js`.
Görseller yalnız ChatGPT'den gelir; Claude çizmez, yalnız paftayı keser. Resim yokken oyunda basit kod yedeği görünür.

## Kurallar

- Pafta 1536 × 1024, saydam. **3 sütun × 2 satır** (hücre 512 × 512), 6 hücre dolu. Her parça tek parça, hücresinin ortasında, kenarlardan
  en az 40 px boşluk; parçalar birbirine değmez. Yazı yok.
- Biçem: ekteki totem kuleleriyle aynı (oyunun mevcut 2B çizgi film biçemi, kalın koyu dış hat, yumuşak ışık, sevimli, çocuklara uygun).
- Kamera: oyun yukarıdan hafif eğik bakar (3/4 üstten). Namlu parçaları TAM ÜSTTEN, sağa bakar (oyunda kod döndürür).

## Üretim (Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-KULE.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamtotem python3 araclar/codex_gorsel.py KU01
```

## Kesim

`python3 araclar/gorsel_kes.py --ek KU01` (tablo: `TOTEM_PAFTALAR['KU01']`). Çıktı: kule-taban, kule-namlu, kule-namlu-sicak, kule-mermi, kule-alev, kule-simge.

## Paftalar

### KU01: mitralyöz kulesi parçaları (saydam, 2 satır × 3 parça)

Ekler: `www/gorsel/totem-ok.webp`, `www/gorsel/totem-kalkan.webp`, `www/gorsel/totem-ok-mermi.webp`, `www/gorsel/totem-kivilcim.webp`.

```
A sprite sheet of 6 separate game parts for a cute children's ghost-hunting game: a mountable "ghost blaster" machine-gun turret.
FULLY TRANSPARENT background. Exactly 3 columns and 2 rows on a 1536x1024 canvas, one part centred in each 512x512 cell,
at least 40 px of empty space around every part, parts never touch. No text.
Style: same as the attached totem towers: 2D cartoon, thick dark outline, bright friendly colours, soft top light, cute, not violent.
Row 1:
 1 TURRET BASE seen from slightly above (3/4 top-down view): a round low emplacement of chunky sandbags in a ring with a small
   metal round platform and a central pivot post in the middle (empty, no gun on it), a little green ghost-hunter emblem on the front.
 2 GHOST BLASTER GUN seen EXACTLY FROM ABOVE (top-down), pointing to the RIGHT, horizontal: chunky toy-like rotary machine gun with
   three short glowing green barrels at the right, a round ammo drum with a small ghost logo in the middle, two handles at the left end.
   The rotation pivot is at the round drum. No base, no stand.
 3 The SAME gun from part 2, same pose and size, but OVERHEATED: barrels glowing hot orange-red with little white steam puffs.
Row 2:
 4 BULLET: a small glowing green-yellow energy bolt pointing RIGHT, elongated capsule with a short bright trail on the left.
 5 MUZZLE FLASH pointing RIGHT: a bright cartoon star-shaped flash, yellow-white core with green edges, one solid piece.
 6 HUD ICON: the complete turret (base with the gun on top, pointing to the upper right), 3/4 view, small and readable.
```

Kesim: kule-taban 192, kule-namlu 160, kule-namlu-sicak 160, kule-mermi 64, kule-alev 96, kule-simge 128 (uzun kenar, px).
