# Hayalet Avcıları: toplanabilir kart simgeleri (KOL1) için ChatGPT istem paketi (KO1–KO2)

Hazırlandı: 19 Aralık 2026 (KOL1). Kartlar `www/koleksiyon.js` içindeki `KOL_SERILER` sırasıyla: 6 seri × 6 kart = 36 simge.
Görseller yalnız ChatGPT'den gelir; Claude çizmez, yalnız paftayı keser. Simge yokken oyunda emoji yedeği görünür.

## Kurallar

- Pafta 1536 × 1024, saydam. **6 sütun × 3 satır** (hücre 256 × 341). Her satır bir seri, sütunlar serideki kart sırası.
- Her simge tek parça, hücresinin ortasında, kenarlardan en az 24 px boşluk; simgeler birbirine değmez. Yazı, numara, çerçeve, kart zemini yok.
- Biçem: oyunun mevcut eşya simgeleriyle (ekteki elmas, zümrüt, sandık, mağaza simgesi) aynı: yumuşak 3B görünümlü çizgi film, kalın koyu
  dış hat, parlak doygun renkler, üstten yumuşak ışık, sevimli ve çocuklara uygun.

## Üretim (Codex; aynı anda tek istek)

```
CODEX_ISTEM=CHATGPT-ISTEMI-KOL.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamkol python3 araclar/codex_gorsel.py KO1
```

## Kesim

`python3 araclar/gorsel_kes.py --ek KO1 KO2` (tablo: `KOL_PAFTALAR`). Çıktı: `kol-<kart>.webp`, uzun kenar 192.

## Paftalar

### KO1: Hayalet Oyuncakları, Tatlı Dükkânı, Sihirli Fenerler (saydam, 3 satır × 6 simge)

Ekler: `www/gorsel/elmas.webp`, `www/gorsel/zumrut.webp`, `www/gorsel/sandik-kapali.webp`, `www/gorsel/ui-magaza.webp`.

```
A sprite sheet of 18 cute collectible item icons for a children's ghost-hunting game, on a FULLY TRANSPARENT background.
Exactly 6 columns and 3 rows, evenly spaced on a 1536x1024 canvas, one icon centred in each cell, icons never touching each other,
at least 24 px of empty transparent space around every icon. No text, no numbers, no frames, no card backgrounds, no shadows on the ground.
Style: glossy soft-3D cartoon game icon, thick dark outline, bright saturated colours, gentle top light, friendly and cute, matching the
attached gem, chest and shop icons.
Row 1 (ghost toys, each toy has a tiny friendly ghost touch such as a small white ghost face or ghost ears):
 1 plush teddy bear, 2 yo-yo, 3 diamond-shaped kite with a ribbon tail, 4 small round toy robot, 5 colourful toy steam train engine, 6 red balloon on a string.
Row 2 (sweet shop): 1 swirl lollipop, 2 cupcake with pink frosting and a cherry, 3 pink-glazed donut with sprinkles, 4 chocolate chip cookie,
 5 ice cream cone with two scoops, 6 wrapped striped candy.
Row 3 (magic lanterns, each glowing warmly): 1 red paper lantern, 2 lit candle, 3 flashlight with a light beam, 4 glowing light bulb,
 5 oil lamp (genie-style) with a flame, 6 small heap of sparkling golden stardust with tiny stars.
```

Kesim: satırlar oyuncak, tatli, fener; sütunlar KOL_SERILER kart sırası.

### KO2: Hayvan Dostlar, Uzay Macerası, Altın Hazine (saydam, 3 satır × 6 simge)

Ekler: `www/gorsel/elmas.webp`, `www/gorsel/zumrut.webp`, `www/gorsel/sandik-kapali.webp`, `www/gorsel/ui-magaza.webp`, `gorsel/hamkol/KO1.png`.

```
A sprite sheet of 18 cute collectible item icons for a children's ghost-hunting game, on a FULLY TRANSPARENT background.
Exactly 6 columns and 3 rows, evenly spaced on a 1536x1024 canvas, one icon centred in each cell, icons never touching each other,
at least 24 px of empty transparent space around every icon. No text, no numbers, no frames, no card backgrounds, no shadows on the ground.
Style: glossy soft-3D cartoon game icon, thick dark outline, bright saturated colours, gentle top light, friendly and cute, exactly the
same style and icon size as the attached KO1 sheet.
Row 1 (animal friends, sitting, full body, big friendly eyes): 1 orange cat, 2 puppy dog, 3 fox, 4 panda, 5 owl, 6 green turtle.
Row 2 (space adventure): 1 red and white rocket, 2 flying saucer with a dome, 3 ringed planet, 4 smiling crescent moon,
 5 comet with a glowing tail, 6 cute little green alien waving.
Row 3 (golden treasure, all shiny gold with gems): 1 royal crown, 2 gold ring with a big gem, 3 golden trophy cup, 4 ornate golden key,
 5 treasure pouch overflowing with gold coins, 6 golden unicorn.
```

Kesim: satırlar hayvan, uzay, hazine; sütunlar KOL_SERILER kart sırası.
