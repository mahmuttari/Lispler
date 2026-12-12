# Hayalet Avcıları: boss bölümü giriş takı için Meshy model paftası (ZTK1)

Kullanıcı 9 Aralık 2026'da istedi: *"boss bölümüne giriş taglarını 3b üretelim ve köprünün tam karşısına 3b olarak koyalım içinden geçilebilir olsun
meshyai ile yine"*. Seçimleri: "Tek ortak tak" (bütün temalarda aynı model) ve "Taş zafer takı" (sevimli çizgi film taş kemer, tepesinde sevimli
hayalet kabartması, iki yanda turuncu boss bayrakları, korkutucu değil). Pafta oyuna girmez; Meshy girdisidir (`araclar/meshy_girdi.py tak`).
Oyuna Meshy modelinden çekilen arka/ön kareler girer (yolculuk haritasında son köprünün arena tarafı; ayaklar katı, ortasından geçilir).

Üretim (çalışma klasörü `hayalet-avcilari/`):
`CODEX_HOME=~/.codex-chatgpt CODEX_ISTEM=hammeshy/TAK-MODEL-ISTEM.md CODEX_CIKIS=gorsel/hammeshy/pafta python araclar/codex_gorsel.py tak`

### tak

Ekler: `www/gorsel/esya-tava.webp` `www/gorsel/yol3-arena.webp`

```
OBJECT MODEL SHEET (turnaround) for a 3D modeler. The entrance gate of the boss area in a cozy kids ghost-hunting game: after crossing the last bridge the heroes walk THROUGH this arch into the boss arena. Design: a chunky, cute cartoon STONE TRIUMPHAL ARCH with toy-like proportions. Two thick square pillars built from big soft-edged warm light-grey and beige stone blocks, each pillar on a slightly wider stone base; between them ONE wide round-topped archway that is completely OPEN and see-through (empty background visible through it), about as wide as the arch is half tall, clearly wide enough for two kids to walk through side by side. On top a thick rounded stone attic block; in its centre a carved stone relief of a CUTE FRIENDLY CARTOON GHOST (round body, big happy eyes, small smile, tiny waving arms, pale grey-white stone), not scary. A small round stone ball on each top corner. On the OUTER side of each pillar a short sturdy wooden flagpole with a bright ORANGE pennant flag with one simple white star (flags stiff and thick like toy flags, not thin cloth). A few soft green moss tufts at the pillar bases. Overall depth (front to back) about one third of the width, so it looks solid. Friendly and funny, not realistic, not spooky, NO text, NO letters, NO logos, NO skulls. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames, NO shadow on the floor.

LAYOUT: four ORTHOGRAPHIC views (no perspective) of the same arch side by side, left to right: 1) FRONT view looking straight through the archway, 2) SIDE profile at eye level showing the arch's depth (one pillar and its flag in front), 3) BACK view, 4) THREE-QUARTER view from the front-left and slightly above. Exactly the same scale in all four, generous spacing so nothing touches or overlaps. Glossy stylized 3D render look (soft clay/vinyl toy, saturated but soft colours, soft studio light from the upper left), the same render style as the first attached game item icon (style reference only, do not copy it); the second attachment is an older flat 2D gate of the game, use it only as a loose idea for proportions and banners, do not copy its colours or details. Clean simple shapes that a 3D modeler can rebuild.
```
