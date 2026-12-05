# İzometrik pilot paftaları (Türkiye) — ChatGPT istemleri

Tasarım: `docs/superpowers/specs/2026-11-30-hayalet-izometrik-pilot-design.md` (§6 envanter, §9.5 görseller).
Kullanıcı (30 Kasım 2026): "Mevut önceki son hali bozmadan bir bölümü tüm görselleri ile üretelim yatılığa uygun şekilde
sadece o bölümde denene açalım önceki sürüm hiç bozulmadan yedekte kalsın"; görünüm izometrik ("İlerle"); "Önce ilk paftayı
göster, onaylayınca devam et".

Üretim (bulut, Codex): `CODEX_ISTEM=CHATGPT-ISTEMI-IZO.md CODEX_CIKIS=<kök>/hayalet-avcilari/pilot/ham python3 araclar/codex_gorsel.py I01`

Ortak kurallar (her paftada istemin içinde tekrarlanır):
- Gerçek 2:1 izometrik açı: kamera yaklaşık 30° yukarıdan, 45° dönük; nesne KÖŞESİNDEN görünür (iki yan yüz).
- Her nesne kendi düz zemin parçası üstünde durur; zemin parçası 2:1 elmastır (genişliği yüksekliğinin iki katı) ve nesnenin
  parçasıdır. Parçanın dışına gölge yok (gölgeyi oyun çizer).
- Bugünkü oyunun sevimli, tombul, el boyaması 3D-çizgi film üslubu; ışık sol üstten; çocuk oyunu, korku yok.
- Saydam zemin, 3 × 2 ızgara (512 px hücre), her nesne hücresinin ortadaki 400 × 400 alanında; yazı, harf, rakam, insan yok.
- Hiçbir oyunun adı geçmez; hiçbir oyunun çizimi kopyalanmaz.

### I01: Türkiye'nin altı ünlü yapısı, izometrik (6 hücre dolu, saydam) — ÜSLUP ONAYI PAFTASI

Bugünkü yapı resimleri (Z53) kimlik ve üslup eki olarak verilir: aynı yapılar, aynı renkler, yeni açı.
Ekler: `www/gorsel/yapi-TR-1.webp`, `www/gorsel/yapi-TR-2.webp`, `www/gorsel/yapi-TR-3.webp`, `www/gorsel/yapi-TR-4.webp`, `www/gorsel/yapi-TR-5.webp`, `www/gorsel/yapi-TR-6.webp`.
Kesim (onaydan sonra): 1 izo-yapi-TR-1, 2 izo-yapi-TR-2, 3 izo-yapi-TR-3, 4 izo-yapi-TR-4, 5 izo-yapi-TR-5, 6 izo-yapi-TR-6.

```
STYLE FOR THIS SHEET: the same cute, chunky, hand-painted 3D-cartoon look as the six attached pictures (they are the SAME six landmarks drawn for this game from a front three-quarter angle): the same rich colours, materials, level of detail and outline weight, one soft light from the UPPER LEFT. The attached pictures are squashed into squares; use them only to keep each landmark's identity, colours and style. Original art only; do not copy any existing game's artwork.

VIEWPOINT (MOST IMPORTANT): redraw every landmark in a TRUE ISOMETRIC VIEW, like the props of a classic isometric action-RPG: the camera looks down at about 30 degrees and is turned 45 degrees, so each landmark is seen from its CORNER. Two side faces are visible: one face runs from the front corner up and to the LEFT, the other from the front corner up and to the RIGHT. All horizontal lines on the ground and along walls follow the two isometric diagonals (slope 1:2, about 26.6 degrees from horizontal); vertical lines stay perfectly vertical. No perspective convergence (parallel projection).

GROUND BASE: each landmark stands on its own small flat ground patch whose outline is an isometric DIAMOND (a rhombus exactly twice as wide as it is tall), seen in the same isometric view: grass, paving stones, sand or water with a few bushes, like the patches in the attached pictures but diamond-shaped. The patch is part of the object. NO cast shadow outside the patch (the game draws shadows).

Sheet I01: the 6 FAMOUS LANDMARKS OF TURKEY as map props for a cute isometric ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place with its true proportions and distinctive features, so that a child who knows the place recognises it at once.
FRAMING IS CRITICAL: each landmark, including its diamond ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border. The bottom corner of the diamond patch is near the bottom of the 400 px area, centred horizontally. Tall landmarks are tall and narrow, wide ones wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have, small and not exaggerated. Nothing scary.
1. HAGIA SOPHIA, ISTANBUL: a massive, squat Byzantine building with salmon-pink plastered walls, one huge shallow lead-grey central dome flanked by two half-domes, heavy sloping buttresses at its base, four slender pencil-shaped minarets with conical lead caps at the corners (one of them thicker, of red brick). Small golden crescent finials.
2. SELIMIYE MOSQUE, EDIRNE: a grand Ottoman mosque of honey-coloured stone with one very large central dome on eight buttress turrets, ringed by small half-domes; four exceptionally tall, slim, fluted minarets with three balconies and sharp lead cones tightly at the four corners. Small golden crescent finials.
3. GALATA TOWER, ISTANBUL: a stout cylindrical medieval tower of pale grey-beige stone, a ring of small arched windows near the top, a narrow balcony with an iron railing, a tall steep conical slate-grey roof with a thin golden finial, on a tiny diamond of cobblestones.
4. MAIDEN'S TOWER, ISTANBUL: a small white-and-cream tower on a tiny rocky islet in a diamond of blue water: a low square stone building whose roofs are GREY LEAD sheets (NOT red, NOT orange, NOT terracotta anywhere), and rising from it a taller square tower with a balcony, topped by a little grey lead dome with a thin plain mast (no flag).
5. LIBRARY OF CELSUS, EPHESUS: the two-storey marble facade of an ancient Roman library, seen from its corner so the facade runs along one isometric diagonal: a flight of wide steps, eight columns below and eight above in staggered pairs, alternating curved and triangular pediments, three doorways with empty niches between them; warm cream-white weathered marble, a roofless ruin behind the facade.
6. PAMUKKALE TRAVERTINE TERRACES: a snow-white hillside of natural limestone terraces on its diamond base: rows of shallow scallop-edged basins stepping down the slope towards the front corner like a frozen waterfall, each filled with pale turquoise thermal water, white drips on the rims.
Same drawing scale of bricks, tiles and plants in every cell. No text.
```
