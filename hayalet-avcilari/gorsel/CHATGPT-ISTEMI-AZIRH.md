# Hayalet Avcıları: Avcı zırhları için ChatGPT istem paketi (AZ01–AZ12)

Hazırlandı: 12 Aralık 2026. Kullanıcının isteği: *"Karakterlerin kendi envanterleri olsun her karaktere en az 10 farklı zırh üret … zırların
görünüşünü gpt de modelini meshy ai da ürettir"*. Zırh içeriği (ad, kademe, renk, malzeme, amblem) Claude API ile üretildi:
`www/avci-zirh-veri.js` (AZR1). Bu paftalar envanter / dükkân / karakter kartındaki SİMGELERDİR; oyunda giyilen 3B zırh kodla
(sıradan, iyi) ya da Meshy modeliyle (nadir) çizilir.

## Kurallar

- Görsel yalnız ChatGPT'den gelir; Claude çizmez, yalnız keser. Avcı başına bir pafta: 1536 × 1024, saydam, **4 sütun × 3 satır**
  (hücre 384 × 341); 10 zırh, son satırın 3. ve 4. hücreleri BOŞ. Her zırh kendi hücresinde ortada, her yanda en az 20 px boşluk.
- Giyen kişi yok; yalnız zırh (göğüslük/yelek + omuzluk), önden. Yazı, harf, sayı, bayrak, logo, dinî simge, kafatası yok.

## Üretim (bulut, Codex; aynı anda tek istek)

```
CODEX_HOME=~/.codex-chatgpt CODEX_ISTEM=CHATGPT-ISTEMI-AZIRH.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamazirh \
  python araclar/codex_gorsel.py AZ01 … AZ12
```

## Kesim

`python araclar/azirh_kes.py` → `www/gorsel/azirh-<id>.webp` (128 px, saydam).

## Paftalar

### AZ01: Kinkin zırhları (saydam, 4 × 3)

Hücreler: 1. Kot Yelek (siradan); 2. Kapitone Buzcuk (siradan); 3. Tulum Yeleği (siradan); 4. Deri Kar Yeleği (siradan); 5. Buz Mavisi Plaka (iyi); 6. Vakum Koruyucu (iyi); 7. Kar Tanesi Pulları (iyi); 8. Dikişli Kot Kalkan (iyi); 9. Buzul Kristali (nadir); 10. Altın Kar Fırtınası (nadir); 11–12 boş.

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, one soft light from the UPPER LEFT. Original art only: no
existing game's, film's or brand's characters or items.

Sheet AZ01: TEN BODY ARMOURS for the hero "Kinkin" in a children's video game (2D illustrated item icons). Each armour is a
chest piece (vest or breastplate) with its shoulder guards, shown alone as an inventory item, FRONT VIEW, upright and symmetric, as if
standing on an invisible mannequin: NO person, no head, no arms, no body, no mannequin, no ground, NO cast shadows. TRANSPARENT
background. No text, no letters, no numbers, no flags, no logos, no religious symbols, no skulls, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide, 341 px tall). Cells are numbered left to right, top to bottom. Each of the first 10 cells holds exactly ONE armour, centred
in its cell, about 75 percent of the cell tall, with at least 20 px of empty transparent space on every side. Armours never touch,
never overlap and never cross into a neighbouring cell. Cells 11 and 12 (bottom row, 3rd and 4th) stay COMPLETELY EMPTY and transparent.
Each armour is ONE single connected object. The ten armours must look clearly different from each other.

CELL 1 (top row, 1st): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty denim fabric vest chest armor with no shoulder pads, denim blue with yellow buttons and dark navy stitched trim and a small star emblem. No wearer, cute chibi style. Colours: main #3a6ea5, second #f2c14e, trim #1f3f66.

CELL 2 (top row, 2nd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty quilted padded fabric chest armor with round puffy shoulder pads, light ice blue with white quilting and denim blue trim and a water drop emblem. No wearer, cute chibi style. Colours: main #8fd3f4, second #ffffff, trim #3a6ea5.

CELL 3 (top row, 3rd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty overall-style fabric vest with no shoulder pads, medium blue cloth with orange buttons and dark blue trim, no emblem. No wearer, cute chibi style. Colours: main #5b8fc7, second #e86a3a, trim #2b4a70.

CELL 4 (top row, 4th): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty brown leather vest chest armor with small round shoulder pads, pale icy blue lining and dark brown trim, a little shield emblem. No wearer, cute chibi style. Colours: main #6b4a2f, second #cfeeff, trim #3b2817.

CELL 5 (middle row, 1st): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty polished steel breastplate with round shoulder pads, frosty pale blue metal with denim blue accents and white rim, a water drop emblem. No wearer, cute chibi style. Colours: main #b8dcef, second #3a6ea5, trim #e9f6ff.

CELL 6 (middle row, 2nd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty scaled steel chest armor with layered shoulder plates, gray metal scales with bright cyan glowing tubes and dark trim, a lightning bolt emblem. No wearer, cute chibi style. Colours: main #7c8a99, second #4fc3f7, trim #2e3a46.

CELL 7 (middle row, 3rd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty scale armor chest piece with pointed shoulder pads, snowflake-shaped pale blue steel scales with soft blue accents and white edges, a star emblem. No wearer, cute chibi style. Colours: main #d6f0ff, second #6fa8dc, trim #ffffff.

CELL 8 (middle row, 4th): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty quilted leather chest armor with layered shoulder pads, deep denim blue with light blue padding and golden-yellow stitching, a shield emblem. No wearer, cute chibi style. Colours: main #2f5c8f, second #9fd8ff, trim #f0c75e.

CELL 9 (bottom row, 1st): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary ice crystal breastplate with sharp crystal shoulder spikes, translucent pale cyan with sky blue facets and white glowing edges, a star emblem, sparkling frosty aura. No wearer, cute chibi style. Colours: main #bff3ff, second #66c7f4, trim #ffffff.

CELL 10 (bottom row, 2nd): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary golden scale chest armor with layered gold shoulder plates, shiny gold scales with ice blue inlays and pale gold glowing rim, a lightning emblem, sparkling snowy aura. No wearer, cute chibi style. Colours: main #f5c542, second #4fb3e8, trim #fff4c2.

```

### AZ02: Veryi zırhları (saydam, 4 × 3)

Hücreler: 1. Deri Ceket Yeleği (siradan); 2. Haki Kapitone (siradan); 3. Fermuarlı Yelek (siradan); 4. Bol Cepli Yelek (siradan); 5. Kocaman Kalkan (iyi); 6. Bakır Perçinli (iyi); 7. Güçlü Omuzlar (iyi); 8. Çifte Dikiş Ceket (iyi); 9. Altın Yürek (nadir); 10. Kehribar Dev Kalkan (nadir); 11–12 boş.

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, one soft light from the UPPER LEFT. Original art only: no
existing game's, film's or brand's characters or items.

Sheet AZ02: TEN BODY ARMOURS for the hero "Veryi" in a children's video game (2D illustrated item icons). Each armour is a
chest piece (vest or breastplate) with its shoulder guards, shown alone as an inventory item, FRONT VIEW, upright and symmetric, as if
standing on an invisible mannequin: NO person, no head, no arms, no body, no mannequin, no ground, NO cast shadows. TRANSPARENT
background. No text, no letters, no numbers, no flags, no logos, no religious symbols, no skulls, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide, 341 px tall). Cells are numbered left to right, top to bottom. Each of the first 10 cells holds exactly ONE armour, centred
in its cell, about 75 percent of the cell tall, with at least 20 px of empty transparent space on every side. Armours never touch,
never overlap and never cross into a neighbouring cell. Cells 11 and 12 (bottom row, 3rd and 4th) stay COMPLETELY EMPTY and transparent.
Each armour is ONE single connected object. The ten armours must look clearly different from each other.

CELL 1 (top row, 1st): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty brown leather vest with no shoulder pads, warm brown leather with olive green lining and dark brown trim, no emblem. No wearer, cute chibi style. Colours: main #7a4a2a, second #4f7a3a, trim #4a2c18.

CELL 2 (top row, 2nd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty quilted khaki fabric chest armor with round padded shoulder pads, olive green with tan brown patches and dark green trim, a shield emblem. No wearer, cute chibi style. Colours: main #6b7f3a, second #a0703f, trim #3f4d22.

CELL 3 (top row, 3rd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty zippered leather vest with round shoulder pads, caramel brown leather with pale green accents and dark brown trim, a lightning emblem. No wearer, cute chibi style. Colours: main #9b6436, second #c9d6a3, trim #5a3519.

CELL 4 (top row, 4th): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty green fabric utility vest with many beige pockets and no shoulder pads, dark green trim and a star emblem. No wearer, cute chibi style. Colours: main #5e8a4a, second #d9b48a, trim #36502a.

CELL 5 (middle row, 1st): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty sturdy steel breastplate with big layered shoulder plates, gray steel with brown leather straps and green trim, a shield emblem. No wearer, cute chibi style. Colours: main #8a8f96, second #7a4a2a, trim #4f7a3a.

CELL 6 (middle row, 2nd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty copper-toned metal breastplate with round shoulder pads, shiny copper with green accents, dark brown rivets and trim, a flame emblem. No wearer, cute chibi style. Colours: main #b87333, second #4f7a3a, trim #5c3a1c.

CELL 7 (middle row, 3rd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty scale mail chest armor with chunky layered shoulder plates, mossy green-gray steel scales with tan leather details and dark trim, a star emblem. No wearer, cute chibi style. Colours: main #5f6e4f, second #c08a4a, trim #2f3a26.

CELL 8 (middle row, 4th): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty double-stitched quilted leather chest armor with pointed shoulder pads, dark brown leather with light green padding and tan stitching, a shield emblem. No wearer, cute chibi style. Colours: main #5a3519, second #8fbf6a, trim #c9a06a.

CELL 9 (bottom row, 1st): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary gold breastplate with massive layered gold shoulder plates, shiny gold with forest green gems and glowing pale gold rim, a heart emblem, sparkling aura. No wearer, cute chibi style. Colours: main #e8b830, second #3f7a3a, trim #fff1b0.

CELL 10 (bottom row, 2nd): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary amber crystal scale chest armor with pointed crystal shoulder pads, glowing honey amber scales with brown setting and creamy shining edges, a shield emblem, sparkling aura. No wearer, cute chibi style. Colours: main #ffb347, second #8a5a2b, trim #fff0d0.

```

### AZ03: Kornet zırhları (saydam, 4 × 3)

Hücreler: 1. Mor Peluş Yelek (siradan); 2. Yıldızlı Kapitone (siradan); 3. Lavanta Yelek (siradan); 4. Büyücü Deri Yelek (siradan); 5. Ay Işığı Plakası (iyi); 6. Sihirli Pullar (iyi); 7. Gece Göğü Yeleği (iyi); 8. Erik Çelik Zırh (iyi); 9. Ametist Asa Işığı (nadir); 10. Altın Ay Büyüsü (nadir); 11–12 boş.

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, one soft light from the UPPER LEFT. Original art only: no
existing game's, film's or brand's characters or items.

Sheet AZ03: TEN BODY ARMOURS for the hero "Kornet" in a children's video game (2D illustrated item icons). Each armour is a
chest piece (vest or breastplate) with its shoulder guards, shown alone as an inventory item, FRONT VIEW, upright and symmetric, as if
standing on an invisible mannequin: NO person, no head, no arms, no body, no mannequin, no ground, NO cast shadows. TRANSPARENT
background. No text, no letters, no numbers, no flags, no logos, no religious symbols, no skulls, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide, 341 px tall). Cells are numbered left to right, top to bottom. Each of the first 10 cells holds exactly ONE armour, centred
in its cell, about 75 percent of the cell tall, with at least 20 px of empty transparent space on every side. Armours never touch,
never overlap and never cross into a neighbouring cell. Cells 11 and 12 (bottom row, 3rd and 4th) stay COMPLETELY EMPTY and transparent.
Each armour is ONE single connected object. The ten armours must look clearly different from each other.

CELL 1 (top row, 1st): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty fluffy purple plush vest with no shoulder pads, soft purple fabric with white details and deep purple trim, a crescent moon emblem. No wearer, cute chibi style. Colours: main #8a5cc7, second #f4f0ff, trim #5a3a91.

CELL 2 (top row, 2nd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty quilted indigo fabric chest armor with round puffy shoulder pads, dotted with small yellow stars and dark indigo trim, a star emblem. No wearer, cute chibi style. Colours: main #4b3a8f, second #ffe36e, trim #2c2160.

CELL 3 (top row, 3rd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty lavender fabric vest with small round shoulder pads, soft lilac with white accents and purple trim, a flower emblem. No wearer, cute chibi style. Colours: main #b9a0e6, second #ffffff, trim #7b4fbf.

CELL 4 (top row, 4th): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty plum leather wizard vest with small pointed shoulder pads, pale lilac stitching and dark purple trim, a crescent moon emblem. No wearer, cute chibi style. Colours: main #5e3a7a, second #d9c8ff, trim #3a2350.

CELL 5 (middle row, 1st): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty silvery lilac steel breastplate with round shoulder pads, purple engravings and white rim, a crescent moon emblem. No wearer, cute chibi style. Colours: main #c9c3e6, second #7b4fbf, trim #f8f6ff.

CELL 6 (middle row, 2nd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty scaled steel chest armor with layered shoulder plates, violet metal scales with light cyan rune details and dark purple trim, a star emblem. No wearer, cute chibi style. Colours: main #6a52b3, second #a8f0ff, trim #3d2d73.

CELL 7 (middle row, 3rd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty finely embroidered quilted chest armor with pointed shoulder pads, midnight blue silk with lilac constellation stitching and golden trim, a star emblem. No wearer, cute chibi style. Colours: main #2a2a6e, second #c7a6ff, trim #ffd86b.

CELL 8 (middle row, 4th): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty plum purple steel breastplate with layered shoulder plates, silver accents and dark purple trim, a lightning emblem. No wearer, cute chibi style. Colours: main #8e4fa8, second #e0e0f0, trim #4f2a63.

CELL 9 (bottom row, 1st): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary amethyst crystal breastplate with pointed crystal shoulder spikes, translucent violet with white glow and lilac shining edges, a star emblem, magical sparkling aura. No wearer, cute chibi style. Colours: main #b57bff, second #f4f0ff, trim #e6ccff.

CELL 10 (bottom row, 2nd): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary golden scale chest armor with layered gold shoulder plates, shiny gold scales with royal purple inlays and glowing pale gold rim, a crescent moon emblem, sparkling magic aura. No wearer, cute chibi style. Colours: main #f0c040, second #6b3fb0, trim #fff3c4.

```

### AZ04: Marli zırhları (saydam, 4 × 3)

Hücreler: 1. Kaşif Yeleği (siradan); 2. Orman Kapitonesi (siradan); 3. Harita Cepli Yelek (siradan); 4. Patika Deri Yelek (siradan); 5. Pusula Plakası (iyi); 6. Meşe Kabuğu (iyi); 7. Yosun Pulları (iyi); 8. Keşif Kalkanı (iyi); 9. Altın Yaprak Zırhı (nadir); 10. Zümrüt Orman Işığı (nadir); 11–12 boş.

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, one soft light from the UPPER LEFT. Original art only: no
existing game's, film's or brand's characters or items.

Sheet AZ04: TEN BODY ARMOURS for the hero "Marli" in a children's video game (2D illustrated item icons). Each armour is a
chest piece (vest or breastplate) with its shoulder guards, shown alone as an inventory item, FRONT VIEW, upright and symmetric, as if
standing on an invisible mannequin: NO person, no head, no arms, no body, no mannequin, no ground, NO cast shadows. TRANSPARENT
background. No text, no letters, no numbers, no flags, no logos, no religious symbols, no skulls, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide, 341 px tall). Cells are numbered left to right, top to bottom. Each of the first 10 cells holds exactly ONE armour, centred
in its cell, about 75 percent of the cell tall, with at least 20 px of empty transparent space on every side. Armours never touch,
never overlap and never cross into a neighbouring cell. Cells 11 and 12 (bottom row, 3rd and 4th) stay COMPLETELY EMPTY and transparent.
Each armour is ONE single connected object. The ten armours must look clearly different from each other.

CELL 1 (top row, 1st): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty khaki explorer fabric vest with no shoulder pads, sandy beige with green pocket flaps and brown trim, a leaf emblem. No wearer, cute chibi style. Colours: main #c2a878, second #4a8f4a, trim #7a5c36.

CELL 2 (top row, 2nd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty quilted forest green fabric chest armor with round padded shoulder pads, cream stitching and dark green trim, a leaf emblem. No wearer, cute chibi style. Colours: main #4a8f4a, second #e8dcb0, trim #2e5a2e.

CELL 3 (top row, 3rd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty light brown leather vest with a map pocket and no shoulder pads, pale green details and dark brown trim, a star emblem. No wearer, cute chibi style. Colours: main #8b6a43, second #a6d08a, trim #5a4228.

CELL 4 (top row, 4th): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty worn brown leather vest with round shoulder pads, green patches and dark brown trim, a shield emblem. No wearer, cute chibi style. Colours: main #6e4b2a, second #6fae5a, trim #3f2a17.

CELL 5 (middle row, 1st): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty sage steel breastplate with round shoulder pads, compass-like star emblem, green accents and brown leather trim. No wearer, cute chibi style. Colours: main #a9b3a0, second #4a8f4a, trim #6e4b2a.

CELL 6 (middle row, 2nd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty carved oak wood breastplate with layered wooden shoulder plates, warm wood grain with fresh green leaf details and dark brown trim, a leaf emblem. No wearer, cute chibi style. Colours: main #8a5a2e, second #7fbf5f, trim #4f3218.

CELL 7 (middle row, 3rd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty scale armor chest piece with pointed shoulder pads, moss green steel scales with light lime highlights and dark green trim, a leaf emblem. No wearer, cute chibi style. Colours: main #5f8f5a, second #c8e6a0, trim #2f4f2c.

CELL 8 (middle row, 4th): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty finely quilted leather chest armor with layered shoulder pads, brown leather with green panels and golden tan stitching, a shield emblem. No wearer, cute chibi style. Colours: main #7a5a3a, second #3f7f4f, trim #d9c08a.

CELL 9 (bottom row, 1st): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary chest armor made of overlapping golden leaf-shaped scales with layered gold shoulder plates, green vein details and glowing pale gold edges, a leaf emblem, sparkling aura. No wearer, cute chibi style. Colours: main #e6b93a, second #3f9f4f, trim #fff0b8.

CELL 10 (bottom row, 2nd): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary emerald crystal breastplate with pointed crystal shoulder pads, translucent emerald with mint highlights and glowing white-green edges, a star emblem, sparkling forest aura. No wearer, cute chibi style. Colours: main #2fcf7f, second #a6ffd0, trim #e8fff3.

```

### AZ05: Kenit zırhları (saydam, 4 × 3)

Hücreler: 1. Gece Pelerin Yeleği (siradan); 2. Sessiz Adım (siradan); 3. Kırmızı Dikişli (siradan); 4. Kukuleta Yeleği (siradan); 5. Gece Yarısı Pulları (iyi); 6. Duman Grisi Plaka (iyi); 7. Kartal Kanadı (iyi); 8. Yıldızsız Gece (iyi); 9. Yakut Ay Işığı (nadir); 10. Altın Gece Kanadı (nadir); 11–12 boş.

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, one soft light from the UPPER LEFT. Original art only: no
existing game's, film's or brand's characters or items.

Sheet AZ05: TEN BODY ARMOURS for the hero "Kenit" in a children's video game (2D illustrated item icons). Each armour is a
chest piece (vest or breastplate) with its shoulder guards, shown alone as an inventory item, FRONT VIEW, upright and symmetric, as if
standing on an invisible mannequin: NO person, no head, no arms, no body, no mannequin, no ground, NO cast shadows. TRANSPARENT
background. No text, no letters, no numbers, no flags, no logos, no religious symbols, no skulls, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide, 341 px tall). Cells are numbered left to right, top to bottom. Each of the first 10 cells holds exactly ONE armour, centred
in its cell, about 75 percent of the cell tall, with at least 20 px of empty transparent space on every side. Armours never touch,
never overlap and never cross into a neighbouring cell. Cells 11 and 12 (bottom row, 3rd and 4th) stay COMPLETELY EMPTY and transparent.
Each armour is ONE single connected object. The ten armours must look clearly different from each other.

CELL 1 (top row, 1st): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty charcoal black fabric vest with no shoulder pads, small red accents and near-black trim, a crescent moon emblem. No wearer, cute chibi style. Colours: main #22222e, second #c93a3a, trim #0f0f16.

CELL 2 (top row, 2nd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty quilted dark gray fabric chest armor with round soft shoulder pads, light gray stitching and black trim, no emblem. No wearer, cute chibi style. Colours: main #2e2e3e, second #7a7a8a, trim #15151f.

CELL 3 (top row, 3rd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty black leather vest with no shoulder pads, bright red stitching and gray trim, a small star emblem. No wearer, cute chibi style. Colours: main #1a1a24, second #e04848, trim #3a3a4a.

CELL 4 (top row, 4th): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty dusky purple-gray fabric vest with small pointed shoulder pads, deep red lining and dark trim, a crescent moon emblem. No wearer, cute chibi style. Colours: main #3a3450, second #b03030, trim #1e1a2a.

CELL 5 (middle row, 1st): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty scaled steel chest armor with pointed shoulder pads, dark slate scales with red accents and black trim, a crescent moon emblem. No wearer, cute chibi style. Colours: main #3a3a4f, second #e05050, trim #1a1a26.

CELL 6 (middle row, 2nd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty smoky gray steel breastplate with layered shoulder plates, coral red details and dark trim, a shield emblem. No wearer, cute chibi style. Colours: main #5a5a6a, second #ff6b6b, trim #2a2a33.

CELL 7 (middle row, 3rd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty quilted dark leather chest armor with layered feather-like shoulder pads, crimson stitching and black trim, a small paw print emblem. No wearer, cute chibi style. Colours: main #2a1f2e, second #c43c4c, trim #0e0b10.

CELL 8 (middle row, 4th): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty midnight navy steel breastplate with pointed shoulder pads, soft violet highlights and black trim, a single star emblem. No wearer, cute chibi style. Colours: main #1f2433, second #9a8cff, trim #0b0d14.

CELL 9 (bottom row, 1st): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary ruby crystal breastplate with pointed crystal shoulder pads, translucent ruby red on a dark charcoal frame with glowing pink edges, a crescent moon emblem, sparkling aura. No wearer, cute chibi style. Colours: main #d42a4a, second #2a2233, trim #ff9aa8.

CELL 10 (bottom row, 2nd): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary gold feather-scale chest armor with layered wing-like gold shoulder plates, black enamel accents and glowing light gold edges, a star emblem, sparkling aura. No wearer, cute chibi style. Colours: main #d9a630, second #1c1c28, trim #ffe08a.

```

### AZ06: Ponko zırhları (saydam, 4 × 3)

Hücreler: 1. Kovboy Yeleği (siradan); 2. Ekose Kapitone (siradan); 3. Saçaklı Yelek (siradan); 4. Çöl Tozu Yelek (siradan); 5. Şerif Yıldızı (iyi); 6. Nal Perçinli Deri (iyi); 7. Kanyon Pulları (iyi); 8. Kırmızı Rüzgar (iyi); 9. Altın Şerif (nadir); 10. Gün Batımı Kristali (nadir); 11–12 boş.

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, one soft light from the UPPER LEFT. Original art only: no
existing game's, film's or brand's characters or items.

Sheet AZ06: TEN BODY ARMOURS for the hero "Ponko" in a children's video game (2D illustrated item icons). Each armour is a
chest piece (vest or breastplate) with its shoulder guards, shown alone as an inventory item, FRONT VIEW, upright and symmetric, as if
standing on an invisible mannequin: NO person, no head, no arms, no body, no mannequin, no ground, NO cast shadows. TRANSPARENT
background. No text, no letters, no numbers, no flags, no logos, no religious symbols, no skulls, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide, 341 px tall). Cells are numbered left to right, top to bottom. Each of the first 10 cells holds exactly ONE armour, centred
in its cell, about 75 percent of the cell tall, with at least 20 px of empty transparent space on every side. Armours never touch,
never overlap and never cross into a neighbouring cell. Cells 11 and 12 (bottom row, 3rd and 4th) stay COMPLETELY EMPTY and transparent.
Each armour is ONE single connected object. The ten armours must look clearly different from each other.

CELL 1 (top row, 1st): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty brown leather cowboy vest with no shoulder pads, red bandana-style accents and dark brown trim, a star emblem. No wearer, cute chibi style. Colours: main #8a5a2b, second #c8342c, trim #5a3818.

CELL 2 (top row, 2nd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty quilted red plaid fabric chest armor with round padded shoulder pads, cream checks and dark red trim, a shield emblem. No wearer, cute chibi style. Colours: main #c8342c, second #f1e2c0, trim #7a1f1a.

CELL 3 (top row, 3rd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty tan suede fringed vest with no shoulder pads, cream fringe and brown trim, a star emblem. No wearer, cute chibi style. Colours: main #b07a45, second #f0d9a8, trim #6e4520.

CELL 4 (top row, 4th): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty sandy beige fabric vest with round shoulder pads, rusty red buttons and brown trim, no emblem. No wearer, cute chibi style. Colours: main #d8b07a, second #a33a2a, trim #8a6a40.

CELL 5 (middle row, 1st): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty silver steel breastplate with round shoulder pads, red accents and brown leather trim, a big sheriff star emblem. No wearer, cute chibi style. Colours: main #b5b8bd, second #c8342c, trim #6a5040.

CELL 6 (middle row, 2nd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty quilted dark brown leather chest armor with layered shoulder pads, golden horseshoe-shaped rivets and dark trim, a shield emblem. No wearer, cute chibi style. Colours: main #6e4520, second #e0b060, trim #3f2510.

CELL 7 (middle row, 3rd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty scaled metal chest armor with pointed shoulder pads, canyon orange-red scales with sandy highlights and dark rust trim, a flame emblem. No wearer, cute chibi style. Colours: main #b85c38, second #f2d39a, trim #6a2f1c.

CELL 8 (middle row, 4th): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty red enameled steel breastplate with layered shoulder plates, pale silver details and dark red trim, a lightning emblem. No wearer, cute chibi style. Colours: main #a8282a, second #d0c8b8, trim #5a1414.

CELL 9 (bottom row, 1st): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary gold breastplate with layered gold shoulder plates, red gem accents and glowing pale gold rim, a large sheriff star emblem, sparkling aura. No wearer, cute chibi style. Colours: main #f2c230, second #c8342c, trim #fff2b0.

CELL 10 (bottom row, 2nd): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary sunset crystal scale chest armor with pointed crystal shoulder pads, translucent orange-to-red gradient scales with glowing peach edges, a flame emblem, sparkling warm aura. No wearer, cute chibi style. Colours: main #ff8a4a, second #c8342c, trim #ffe0c0.

```

### AZ07: Güllü zırhları (saydam, 4 × 3)

Hücreler: 1. Pembe Bluz Yelek (siradan); 2. Hasır Örgü Yelek (siradan); 3. Gül Kapitone (siradan); 4. Kızıl Deri Yelek (siradan); 5. Gül Dalı Plakası (iyi); 6. Çiçek Pulları (iyi); 7. Bahçe Kapitonesi (iyi); 8. Mercan Kalkanı (iyi); 9. Pembe Elmas Gül (nadir); 10. Altın Başak Gülü (nadir); 11–12 boş.

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, one soft light from the UPPER LEFT. Original art only: no
existing game's, film's or brand's characters or items.

Sheet AZ07: TEN BODY ARMOURS for the hero "Güllü" in a children's video game (2D illustrated item icons). Each armour is a
chest piece (vest or breastplate) with its shoulder guards, shown alone as an inventory item, FRONT VIEW, upright and symmetric, as if
standing on an invisible mannequin: NO person, no head, no arms, no body, no mannequin, no ground, NO cast shadows. TRANSPARENT
background. No text, no letters, no numbers, no flags, no logos, no religious symbols, no skulls, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide, 341 px tall). Cells are numbered left to right, top to bottom. Each of the first 10 cells holds exactly ONE armour, centred
in its cell, about 75 percent of the cell tall, with at least 20 px of empty transparent space on every side. Armours never touch,
never overlap and never cross into a neighbouring cell. Cells 11 and 12 (bottom row, 3rd and 4th) stay COMPLETELY EMPTY and transparent.
Each armour is ONE single connected object. The ten armours must look clearly different from each other.

CELL 1 (top row, 1st): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty soft pink fabric vest with no shoulder pads, straw yellow buttons and rose trim, a flower emblem. No wearer, cute chibi style. Colours: main #f6a5c0, second #e8c872, trim #c96a8a.

CELL 2 (top row, 2nd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty woven straw-textured fabric vest with round shoulder pads, pink ribbon details and golden brown trim, a flower emblem. No wearer, cute chibi style. Colours: main #e8c872, second #f28bb0, trim #b08a3a.

CELL 3 (top row, 3rd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty quilted pastel pink fabric chest armor with round puffy shoulder pads, white stitching and rose pink trim, a heart emblem. No wearer, cute chibi style. Colours: main #ffc8d8, second #ffffff, trim #e07a9a.

CELL 4 (top row, 4th): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty auburn leather vest with no shoulder pads, light pink lining and dark brown trim, a leaf emblem. No wearer, cute chibi style. Colours: main #a0522d, second #f6c0d0, trim #6a3018.

CELL 5 (middle row, 1st): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty rose-tinted steel breastplate with pointed shoulder pads, engraved green rose vines and deep pink trim, a flower emblem. No wearer, cute chibi style. Colours: main #e8a0b8, second #6aa86a, trim #b05a7a.

CELL 6 (middle row, 2nd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty petal-shaped scale chest armor with round shoulder pads, pink steel petals with soft yellow centers and magenta trim, a flower emblem. No wearer, cute chibi style. Colours: main #f28bb0, second #ffe08a, trim #b8486e.

CELL 7 (middle row, 3rd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty finely quilted tan leather chest armor with layered shoulder pads, pink padded panels and brown trim, a leaf emblem. No wearer, cute chibi style. Colours: main #c07a50, second #f6b0c8, trim #7a4020.

CELL 8 (middle row, 4th): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty coral steel breastplate with layered shoulder plates, cream accents and deep coral trim, a shield emblem. No wearer, cute chibi style. Colours: main #ff7f6a, second #f8e0c0, trim #b84a3a.

CELL 9 (bottom row, 1st): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary pink diamond crystal breastplate with layered rose-petal crystal shoulder pads, translucent pink with white sparkles and glowing blush edges, a rose flower emblem, sparkling aura. No wearer, cute chibi style. Colours: main #ff9ec8, second #ffffff, trim #ffd0e6.

CELL 10 (bottom row, 2nd): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary golden wheat-scale chest armor with pointed gold shoulder pads, pink rose enamel accents and glowing pale gold edges, a heart emblem, sparkling aura. No wearer, cute chibi style. Colours: main #e8c040, second #f28bb0, trim #fff0b8.

```

### AZ08: Rani zırhları (saydam, 4 × 3)

Hücreler: 1. Turkuaz Yelek (siradan); 2. Minik Kapitone (siradan); 3. Spor Yelek (siradan); 4. Zıpzıp Deri Yelek (siradan); 5. Deniz Kabuğu Plaka (iyi); 6. Dalgacık Pulları (iyi); 7. Koşucu Kalkanı (iyi); 8. Minik Yıldız Plaka (iyi); 9. Turkuaz Kristal (nadir); 10. Altın Dalga (nadir); 11–12 boş.

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, one soft light from the UPPER LEFT. Original art only: no
existing game's, film's or brand's characters or items.

Sheet AZ08: TEN BODY ARMOURS for the hero "Rani" in a children's video game (2D illustrated item icons). Each armour is a
chest piece (vest or breastplate) with its shoulder guards, shown alone as an inventory item, FRONT VIEW, upright and symmetric, as if
standing on an invisible mannequin: NO person, no head, no arms, no body, no mannequin, no ground, NO cast shadows. TRANSPARENT
background. No text, no letters, no numbers, no flags, no logos, no religious symbols, no skulls, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide, 341 px tall). Cells are numbered left to right, top to bottom. Each of the first 10 cells holds exactly ONE armour, centred
in its cell, about 75 percent of the cell tall, with at least 20 px of empty transparent space on every side. Armours never touch,
never overlap and never cross into a neighbouring cell. Cells 11 and 12 (bottom row, 3rd and 4th) stay COMPLETELY EMPTY and transparent.
Each armour is ONE single connected object. The ten armours must look clearly different from each other.

CELL 1 (top row, 1st): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty small turquoise fabric vest with no shoulder pads, white details and teal trim, a star emblem. No wearer, cute chibi style. Colours: main #2ec4b6, second #ffffff, trim #1a8a80.

CELL 2 (top row, 2nd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty quilted aqua fabric chest armor with round puffy shoulder pads, sunny yellow stitching and teal trim, a heart emblem. No wearer, cute chibi style. Colours: main #7fe0d6, second #ffd166, trim #2a9d8f.

CELL 3 (top row, 3rd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty sporty teal fabric vest with no shoulder pads, hot pink stripes and dark teal trim, a lightning emblem. No wearer, cute chibi style. Colours: main #1fa89c, second #ff6f91, trim #10665e.

CELL 4 (top row, 4th): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty teal leather vest with small round shoulder pads, pale mint lining and dark teal trim, a star emblem. No wearer, cute chibi style. Colours: main #3a7f7a, second #b8f2ea, trim #1f4a46.

CELL 5 (middle row, 1st): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty seashell-ridged steel breastplate with round shoulder pads, pale aqua metal with pink shell accents and teal trim, a water drop emblem. No wearer, cute chibi style. Colours: main #a8e8e0, second #ff9eb5, trim #3aa89c.

CELL 6 (middle row, 2nd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty wave-patterned scale chest armor with round shoulder pads, turquoise steel scales with white foam highlights and dark teal trim, a water drop emblem. No wearer, cute chibi style. Colours: main #20b2aa, second #e0fffb, trim #0f6f6a.

CELL 7 (middle row, 3rd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty finely quilted teal leather chest armor with layered shoulder pads, yellow padded panels and dark teal trim, a shield emblem. No wearer, cute chibi style. Colours: main #2a9d8f, second #ffd166, trim #155e56.

CELL 8 (middle row, 4th): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty small silver steel breastplate with pointed shoulder pads, turquoise accents and slate trim, a big star emblem. No wearer, cute chibi style. Colours: main #c0c8d0, second #2ec4b6, trim #6a7a88.

CELL 9 (bottom row, 1st): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary turquoise crystal scale chest armor with round crystal shoulder pads, translucent aqua scales with white sparkles and glowing edges, a star emblem, shimmering aura. No wearer, cute chibi style. Colours: main #5ff2e4, second #ffffff, trim #c8fff9.

CELL 10 (bottom row, 2nd): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary gold breastplate with layered wave-shaped gold shoulder plates, turquoise enamel waves and glowing pale gold rim, a water drop emblem, sparkling aura. No wearer, cute chibi style. Colours: main #f2c94c, second #2ec4b6, trim #fff4c8.

```

### AZ09: Beri zırhları (saydam, 4 × 3)

Hücreler: 1. Pembe Kazak Yelek (siradan); 2. Çizgili Kapitone (siradan); 3. Su Damlası Yelek (siradan); 4. Lolipop Deri Yelek (siradan); 5. Şeker Kabuğu (iyi); 6. Su Perisi Plakası (iyi); 7. Girdap Şekeri (iyi); 8. Bere Çizgili Kalkan (iyi); 9. Kristal Lolipop (nadir); 10. Altın Şeker Şelalesi (nadir); 11–12 boş.

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, one soft light from the UPPER LEFT. Original art only: no
existing game's, film's or brand's characters or items.

Sheet AZ09: TEN BODY ARMOURS for the hero "Beri" in a children's video game (2D illustrated item icons). Each armour is a
chest piece (vest or breastplate) with its shoulder guards, shown alone as an inventory item, FRONT VIEW, upright and symmetric, as if
standing on an invisible mannequin: NO person, no head, no arms, no body, no mannequin, no ground, NO cast shadows. TRANSPARENT
background. No text, no letters, no numbers, no flags, no logos, no religious symbols, no skulls, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide, 341 px tall). Cells are numbered left to right, top to bottom. Each of the first 10 cells holds exactly ONE armour, centred
in its cell, about 75 percent of the cell tall, with at least 20 px of empty transparent space on every side. Armours never touch,
never overlap and never cross into a neighbouring cell. Cells 11 and 12 (bottom row, 3rd and 4th) stay COMPLETELY EMPTY and transparent.
Each armour is ONE single connected object. The ten armours must look clearly different from each other.

CELL 1 (top row, 1st): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty knitted pink fabric vest with no shoulder pads, purple details and rose trim, a lollipop candy emblem. No wearer, cute chibi style. Colours: main #f7a1c4, second #8e5ab5, trim #c86a96.

CELL 2 (top row, 2nd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty quilted chest armor with round puffy shoulder pads, purple and white stripes with dark purple trim, a candy emblem. No wearer, cute chibi style. Colours: main #9b6ac2, second #ffffff, trim #6a3f8f.

CELL 3 (top row, 3rd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty light blue water-repellent fabric vest with no shoulder pads, pink details and blue trim, a water drop emblem. No wearer, cute chibi style. Colours: main #9ad8f0, second #f7a1c4, trim #4a9ac0.

CELL 4 (top row, 4th): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty berry pink leather vest with round shoulder pads, a lollipop pocket, light pink lining and dark plum trim, a heart emblem. No wearer, cute chibi style. Colours: main #b05a8a, second #ffd0e4, trim #6a2f52.

CELL 5 (middle row, 1st): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty glossy hard candy breastplate with round candy shoulder pads, bubblegum pink with white swirls and magenta trim, a candy emblem. No wearer, cute chibi style. Colours: main #ff8ac0, second #ffffff, trim #d0508a.

CELL 6 (middle row, 2nd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty periwinkle steel breastplate with layered shoulder plates, engraved lilac wave patterns and dark blue trim, a water drop emblem. No wearer, cute chibi style. Colours: main #8ab8e8, second #c89ae8, trim #4a6a9a.

CELL 7 (middle row, 3rd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty chest armor made of small swirl lollipop candy scales with pointed shoulder pads, violet and pale pink swirls with purple trim, a candy emblem. No wearer, cute chibi style. Colours: main #c070e0, second #ffe0f0, trim #7a3a9a.

CELL 8 (middle row, 4th): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty finely quilted purple leather chest armor with layered striped shoulder pads, pale lilac stripes and pink trim, a shield emblem. No wearer, cute chibi style. Colours: main #6a3f8f, second #f2e6ff, trim #f7a1c4.

CELL 9 (bottom row, 1st): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary crystal breastplate shaped with lollipop swirls and round crystal shoulder pads, translucent pink and lavender spirals with glowing white edges, a candy emblem, sparkling aura. No wearer, cute chibi style. Colours: main #ffb3e0, second #b98cff, trim #ffffff.

CELL 10 (bottom row, 2nd): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary golden scale chest armor with cascading layered gold shoulder plates, pink candy drop gems and glowing pale gold edges, a water drop emblem, sparkling aura. No wearer, cute chibi style. Colours: main #f5c84c, second #f7a1c4, trim #fff3c8.

```

### AZ10: Fanatik zırhları (saydam, 4 × 3)

Hücreler: 1. Kimono Yeleği (siradan); 2. Kırmızı Kuşak (siradan); 3. Antrenman Yeleği (siradan); 4. Dojo Deri Yeleği (siradan); 5. Ejder Pulları (iyi); 6. Bambu Plaka (iyi); 7. Kara Kuşak Kalkanı (iyi); 8. Lotus Kapitone (iyi); 9. Altın Ejder Yeleği (nadir); 10. Yeşim Usta Zırhı (nadir); 11–12 boş.

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, one soft light from the UPPER LEFT. Original art only: no
existing game's, film's or brand's characters or items.

Sheet AZ10: TEN BODY ARMOURS for the hero "Fanatik" in a children's video game (2D illustrated item icons). Each armour is a
chest piece (vest or breastplate) with its shoulder guards, shown alone as an inventory item, FRONT VIEW, upright and symmetric, as if
standing on an invisible mannequin: NO person, no head, no arms, no body, no mannequin, no ground, NO cast shadows. TRANSPARENT
background. No text, no letters, no numbers, no flags, no logos, no religious symbols, no skulls, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide, 341 px tall). Cells are numbered left to right, top to bottom. Each of the first 10 cells holds exactly ONE armour, centred
in its cell, about 75 percent of the cell tall, with at least 20 px of empty transparent space on every side. Armours never touch,
never overlap and never cross into a neighbouring cell. Cells 11 and 12 (bottom row, 3rd and 4th) stay COMPLETELY EMPTY and transparent.
Each armour is ONE single connected object. The ten armours must look clearly different from each other.

CELL 1 (top row, 1st): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty white kimono-style wrap fabric vest with no shoulder pads, black sash and red trim, no emblem. No wearer, cute chibi style. Colours: main #f5f5f0, second #1a1a1a, trim #d62828.

CELL 2 (top row, 2nd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty red fabric wrap vest with round shoulder pads, white collar and dark red trim, a flame emblem. No wearer, cute chibi style. Colours: main #d62828, second #f5f5f0, trim #7a1010.

CELL 3 (top row, 3rd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty quilted cream training vest with no shoulder pads, black stitching and red trim, a star emblem. No wearer, cute chibi style. Colours: main #e8e2d0, second #2a2a2a, trim #b02020.

CELL 4 (top row, 4th): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty black leather martial arts vest with small pointed shoulder pads, red lacing and black trim, a shield emblem. No wearer, cute chibi style. Colours: main #2a2a2a, second #d62828, trim #0f0f0f.

CELL 5 (middle row, 1st): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty dragon-scale steel chest armor with layered shoulder plates, red lacquered scales with pale gold edges and dark red trim, a flame emblem. No wearer, cute chibi style. Colours: main #c8302c, second #f0d890, trim #6a1414.

CELL 6 (middle row, 2nd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty bamboo slat breastplate with layered bamboo shoulder plates, natural golden bamboo with green bindings and brown trim, a leaf emblem. No wearer, cute chibi style. Colours: main #c8b46a, second #3a7a3a, trim #6a5a2a.

CELL 7 (middle row, 3rd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty black lacquered steel breastplate with round shoulder pads, red belt-knot detail and white trim, a shield emblem. No wearer, cute chibi style. Colours: main #2b2b30, second #d62828, trim #e8e8e8.

CELL 8 (middle row, 4th): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty finely quilted white silk chest armor with pointed shoulder pads, pink lotus embroidery and black trim, a lotus flower emblem. No wearer, cute chibi style. Colours: main #ffffff, second #e86a8a, trim #1a1a1a.

CELL 9 (bottom row, 1st): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary golden dragon-scale chest armor with pointed gold shoulder pads, red lacquer accents and glowing pale gold edges, a flame emblem, sparkling aura. No wearer, cute chibi style. Colours: main #f0b828, second #d62828, trim #fff0a8.

CELL 10 (bottom row, 2nd): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary jade crystal breastplate with layered jade shoulder plates, translucent jade green with white silk trim and glowing mint edges, a lightning emblem, serene sparkling aura. No wearer, cute chibi style. Colours: main #5fd3a0, second #f5f5f0, trim #c8ffe6.

```

### AZ11: Silsen zırhları (saydam, 4 × 3)

Hücreler: 1. Yaprak Yelek (siradan); 2. Papatya Kapitone (siradan); 3. Sarmaşık Yelek (siradan); 4. Kızıl Çiçek Yelek (siradan); 5. Söğüt Ağacı Plaka (iyi); 6. Yonca Pulları (iyi); 7. Bahar Çelengi (iyi); 8. Orkide Kapitone (iyi); 9. Zümrüt Bahar Zırhı (nadir); 10. Altın Bahçe Işığı (nadir); 11–12 boş.

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, one soft light from the UPPER LEFT. Original art only: no
existing game's, film's or brand's characters or items.

Sheet AZ11: TEN BODY ARMOURS for the hero "Silsen" in a children's video game (2D illustrated item icons). Each armour is a
chest piece (vest or breastplate) with its shoulder guards, shown alone as an inventory item, FRONT VIEW, upright and symmetric, as if
standing on an invisible mannequin: NO person, no head, no arms, no body, no mannequin, no ground, NO cast shadows. TRANSPARENT
background. No text, no letters, no numbers, no flags, no logos, no religious symbols, no skulls, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide, 341 px tall). Cells are numbered left to right, top to bottom. Each of the first 10 cells holds exactly ONE armour, centred
in its cell, about 75 percent of the cell tall, with at least 20 px of empty transparent space on every side. Armours never touch,
never overlap and never cross into a neighbouring cell. Cells 11 and 12 (bottom row, 3rd and 4th) stay COMPLETELY EMPTY and transparent.
Each armour is ONE single connected object. The ten armours must look clearly different from each other.

CELL 1 (top row, 1st): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty leaf green fabric vest with no shoulder pads, sunny yellow details and dark green trim, a leaf emblem. No wearer, cute chibi style. Colours: main #5cb85c, second #f6d55c, trim #2f7a3a.

CELL 2 (top row, 2nd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty quilted cream fabric chest armor with round puffy shoulder pads, yellow daisy stitching and green trim, a flower emblem. No wearer, cute chibi style. Colours: main #fffbe8, second #f6d55c, trim #6aaa5a.

CELL 3 (top row, 3rd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty green leather vest with no shoulder pads, light green ivy pattern and dark green trim, a leaf emblem. No wearer, cute chibi style. Colours: main #4f7a3a, second #a6e08a, trim #2a4a1f.

CELL 4 (top row, 4th): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty russet red fabric vest with round shoulder pads, green leaf details and dark red trim, a flower emblem. No wearer, cute chibi style. Colours: main #d2552d, second #88cc66, trim #8a3018.

CELL 5 (middle row, 1st): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty carved willow wood breastplate with round wooden shoulder pads, light wood with green willow leaf carvings and brown trim, a leaf emblem. No wearer, cute chibi style. Colours: main #a07a4a, second #7ac46a, trim #5a4020.

CELL 6 (middle row, 2nd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty clover-shaped scale chest armor with round shoulder pads, bright green steel scales with pale green highlights and dark green trim, a heart emblem. No wearer, cute chibi style. Colours: main #6ac46a, second #e8f8d8, trim #2f6a2f.

CELL 7 (middle row, 3rd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty pale green steel breastplate with pointed shoulder pads, engraved pink flower wreath and green trim, a flower emblem. No wearer, cute chibi style. Colours: main #b8d8a8, second #f48fb1, trim #4a7a3a.

CELL 8 (middle row, 4th): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty finely quilted orchid purple leather chest armor with layered shoulder pads, light green panels and dark purple trim, an orchid flower emblem. No wearer, cute chibi style. Colours: main #9a5ab8, second #b8e8a0, trim #5a2f7a.

CELL 9 (bottom row, 1st): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary emerald crystal petal-scale chest armor with layered crystal leaf shoulder plates, translucent green with pink blossom gems and glowing edges, a flower emblem, sparkling spring aura. No wearer, cute chibi style. Colours: main #3fe08a, second #ff9ec8, trim #d8ffe8.

CELL 10 (bottom row, 2nd): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary gold breastplate with pointed petal-shaped gold shoulder pads, green vine enamel and glowing pale gold edges, a blooming flower emblem, sparkling aura. No wearer, cute chibi style. Colours: main #f2c440, second #3fa34d, trim #fff0b8.

```

### AZ12: Serçin zırhları (saydam, 4 × 3)

Hücreler: 1. Limon Yelek (siradan); 2. Turuncu Kapitone (siradan); 3. Çizgili Şeker Yelek (siradan); 4. Ballı Deri Yelek (siradan); 5. Şeker Baston Plaka (iyi); 6. Güneş Pulları (iyi); 7. Karamel Kapitone (iyi); 8. Portakal Kalkanı (iyi); 9. Altın Şeker Baston (nadir); 10. Topaz Şeker Kristali (nadir); 11–12 boş.

Ekler: `www/gorsel/esya-bomba.webp`, `www/gorsel/silah-bazuka.webp`, `www/gorsel/silah-baloncuk.webp`.

```
STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual
children's game, soft rounded shapes, clean dark outline of even weight, one soft light from the UPPER LEFT. Original art only: no
existing game's, film's or brand's characters or items.

Sheet AZ12: TEN BODY ARMOURS for the hero "Serçin" in a children's video game (2D illustrated item icons). Each armour is a
chest piece (vest or breastplate) with its shoulder guards, shown alone as an inventory item, FRONT VIEW, upright and symmetric, as if
standing on an invisible mannequin: NO person, no head, no arms, no body, no mannequin, no ground, NO cast shadows. TRANSPARENT
background. No text, no letters, no numbers, no flags, no logos, no religious symbols, no skulls, no grid lines, no frames, no arrows.

LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 4 COLUMNS x 3 ROWS (each cell
384 px wide, 341 px tall). Cells are numbered left to right, top to bottom. Each of the first 10 cells holds exactly ONE armour, centred
in its cell, about 75 percent of the cell tall, with at least 20 px of empty transparent space on every side. Armours never touch,
never overlap and never cross into a neighbouring cell. Cells 11 and 12 (bottom row, 3rd and 4th) stay COMPLETELY EMPTY and transparent.
Each armour is ONE single connected object. The ten armours must look clearly different from each other.

CELL 1 (top row, 1st): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty lemon yellow fabric vest with no shoulder pads, white details and golden trim, a star emblem. No wearer, cute chibi style. Colours: main #ffd23f, second #ffffff, trim #d9a400.

CELL 2 (top row, 2nd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty quilted orange fabric chest armor with round puffy shoulder pads, cream stitching and dark orange trim, a candy emblem. No wearer, cute chibi style. Colours: main #ff8c3a, second #fff3d0, trim #c05a10.

CELL 3 (top row, 3rd): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty fabric vest with no shoulder pads, diagonal orange and white candy cane stripes and dark orange trim, a candy emblem. No wearer, cute chibi style. Colours: main #ffffff, second #ff7f2a, trim #e06010.

CELL 4 (top row, 4th): COMMON (plain, simple cloth/leather, modest). Game item icon, front view of an empty honey brown leather vest with round shoulder pads, light yellow lining and dark brown trim, a heart emblem. No wearer, cute chibi style. Colours: main #c88a2a, second #ffe08a, trim #7a5010.

CELL 5 (middle row, 1st): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty glossy hard candy breastplate with pointed candy cane shoulder pads, orange and white spiral stripes and dark orange trim, a candy emblem. No wearer, cute chibi style. Colours: main #ff7f2a, second #ffffff, trim #c84a00.

CELL 6 (middle row, 2nd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty scaled steel chest armor with layered shoulder plates, sunny yellow scales with orange tips and amber trim, a star emblem. No wearer, cute chibi style. Colours: main #ffcf3a, second #ff8c3a, trim #b07800.

CELL 7 (middle row, 3rd): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty finely quilted caramel leather chest armor with layered shoulder pads, yellow padded panels and dark brown trim, a heart emblem. No wearer, cute chibi style. Colours: main #b8742a, second #ffd23f, trim #6a3f10.

CELL 8 (middle row, 4th): GOOD (finer craftsmanship, some metal, richer detail). Game item icon, front view of an empty orange enameled steel breastplate with round shoulder pads, cream accents and dark orange trim, a shield emblem. No wearer, cute chibi style. Colours: main #ffa040, second #f8f0e0, trim #a85a10.

CELL 9 (bottom row, 1st): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary gold breastplate with layered gold shoulder plates, orange candy cane spiral stripes and glowing pale gold edges, a candy emblem, sparkling aura. No wearer, cute chibi style. Colours: main #f8c030, second #ff7f2a, trim #fff4c0.

CELL 10 (bottom row, 2nd): RARE (glorious, gold/crystal, soft magical glow along the edges, small sparkles). Game item icon, front view of an empty legendary topaz crystal scale chest armor with pointed crystal shoulder pads, translucent golden yellow scales with orange facets and glowing cream edges, a star emblem, sparkling aura. No wearer, cute chibi style. Colours: main #ffc94a, second #ff8a3a, trim #fff6d8.

```
