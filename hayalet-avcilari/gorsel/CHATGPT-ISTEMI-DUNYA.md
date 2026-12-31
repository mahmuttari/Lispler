# ChatGPT istemi: Dünya Turu uçuş haritası ve bayrak (UCS1, 14 Aralık 2026)

Kullanıcı (14 Aralık 2026): "Ülkeden ülkeye geçişleri bir dünya haritası üzerinden uçan uçakla yaptır, her gidilen ülkeye bir
bayrak diktir, gerçek dünya haritası olsun, görselleri GPT yapsın."

- DH1: dünya haritası. Ek olarak verilen `gorsel/hamdunya/DH1-referans.png`, Natural Earth 1:50m kara poligonlarından
  eşdikdörtgen (plate carrée) izdüşümle üretilmiş konum kalıbıdır (gri kara, mavi deniz; dünya y 128–896 bandında, 1536 × 768).
  ChatGPT kıyıları bu kalıba oturtarak boyar. Kesim ve uyum ölçümü: `python3 araclar/dunya_harita_kes.py`
  (bant kırpılır, kara maskesiyle IoU ve kayma ölçülür, `www/gorsel/tur-dunya.webp` yazılır).
- DB1: dikilen bayrak (oyunun kendi bayrağı, saydam). Kesim aynı araçla (`--bayrak`): `www/gorsel/tur-bayrak.webp`.
- Üretim: `CODEX_ISTEM=CHATGPT-ISTEMI-DUNYA.md CODEX_CIKIS=<kök>/gorsel/hamdunya python araclar/codex_gorsel.py DH1`
  (DB1 için ayrıca `CODEX_BOYUT="1024x1024 (square)"`).

### DH1: dünya haritası

Ekler: `gorsel/hamdunya/DH1-referans.png`

```
Sheet DH1: ONE image, 1536x1024 landscape, fully OPAQUE. A stylized illustrated WORLD MAP for a cute children's video game; it is the background of a short airplane flight animation between countries.
GEOMETRY IS THE MOST IMPORTANT RULE: the attached reference image is an exact equirectangular (plate carree) world map at this same 1536x1024 size: grey = land, blue = ocean. The world fills the full width and the horizontal band from y=128 to y=896; the strips above y=128 and below y=896 are open ocean only. Paint directly over the reference: every continent, island, peninsula, sea, gulf and large lake must keep EXACTLY the same pixel position, size and outline as in the reference. Do not move, scale, rotate, crop, mirror or re-project anything, do not invent land that is not in the reference and do not drop islands (keep Japan, the Philippines, Indonesia, Madagascar, the UK, Sri Lanka, New Zealand, Greenland, Iceland, Cuba). Antarctica stays as the strip along the bottom of the band.
STYLE: hand-painted storybook map with the soft clay / vinyl-toy look of a premium casual mobile game. Ocean in a deep friendly teal-blue, a little lighter in shallow water along the coasts, with a few soft white wave strokes. Land in natural physical colours: green plains and forests, golden-tan deserts (Sahara, Arabia, Central Asia, inner Australia), brown-grey mountain ranges in their real places (Himalaya, Andes, Rockies, Alps, Atlas, Ural), white ice on Greenland and Antarctica. Soft subtle relief shading and a thin light outline along every coastline so land and sea separate clearly.
STRICT: NO political borders, NO country lines, NO text, letters, numbers or labels, NO compass rose, grid, legend, frame, flags, pins, markers, routes, ships, sea creatures, people, logos or watermark. Keep detail calm and even so small icons drawn on top stay readable.
```

### DB1: dikilen bayrak

Ekler: `www/gorsel/tur-ucak-ust.webp`

```
Sheet DB1: ONE image, 1024x1024 square, with a TRANSPARENT background. Exactly ONE cute game flag planted in the ground, centered, seen from the front with a slight 3/4 angle, filling about 75% of the image height.
- A short golden-yellow rounded pole with a round shiny golden knob on top; the bottom tip of the pole is pushed into a small round tuft of green grass on a little mound of brown earth.
- A waving rectangular cloth flag attached to the upper part of the pole, flying to the RIGHT with two soft ripples: bright purple-violet cloth with a golden border; in its middle, as the emblem, a simple cute white sheet ghost (rounded head, two big dark oval eyes, small happy open smile, never scary).
STYLE: stylized 3D render like a premium casual mobile game, smooth vinyl-toy / soft clay materials, soft lighting, rounded forms, saturated harmonious colours; match the look of the attached airplane icon (style reference only, do not draw the airplane).
STRICT: no text, letters, numbers, national flags or national symbols, no logos, no cast-shadow box and no background; everything outside the pole, cloth and grass tuft is fully transparent.
```
