# Hayalet Avcıları: tava için Meshy model paftası (TAV1)

Kullanıcı 9 Aralık 2026'da istedi: *"tava görselini chatgpt de ürettirip meshyia da 3d modelini oluşturt"*, *"animasyonunu da aynı şekilde"*.
Meshy girdisi için tavanın dört görünüşlü paftası; tasarım oyundaki çizimin (`www/tava-cizim.js` `tavaSekilCiz`: koyu gri döküm gövde, açık gri
kenar, kahverengi ahşap sap) oyuncak gibi 3B hâli. Pafta oyuna girmez; oyuna Meshy modelinden çekilen kareler (`esya-tava`) girer.

Üretim (çalışma klasörü `hayalet-avcilari/`):
`CODEX_HOME=~/.codex-chatgpt CODEX_ISTEM=hammeshy/TAVA-MODEL-ISTEM.md CODEX_CIKIS=gorsel/hammeshy/pafta python araclar/codex_gorsel.py tava`

### tava

Ekler: `www/gorsel/esya-bomba.webp`

```
OBJECT MODEL SHEET (turnaround) for a 3D modeler. A legendary frying pan item for a cozy kids ghost-hunting game: the hero bonks a friendly cartoon crocodile with it and the crocodile runs back into the water. Design: a chunky cartoon cast-iron frying pan with toy-like proportions; a round dark charcoal-grey pan body with a slightly lighter matte grey cooking surface inside, a thick rounded light-grey metal rim, a short sturdy warm brown wooden handle (about as long as the pan is wide) with a darker brown rounded end knob, a small golden metal collar where the handle joins the pan, one soft glossy white highlight on the rim. Friendly and funny, not realistic, no logos, no food in the pan. OPAQUE image, plain flat light grey background (#d9d9d9). NO text, NO labels, NO grid, NO frames, NO shadow on the floor.

LAYOUT: four ORTHOGRAPHIC views (no perspective) of the same pan side by side, left to right: 1) TOP view looking straight down into the pan, handle pointing to the right, 2) SIDE profile at eye level, pan lying flat, handle pointing to the right, 3) BOTTOM view of the underside, handle pointing to the left, 4) THREE-QUARTER view from above and in front, handle pointing to the right and slightly towards the viewer. Exactly the same scale in all four, generous spacing so nothing touches or overlaps. Glossy stylized 3D render look (soft clay/vinyl toy, saturated colours, soft studio light from the upper left), the same style as the attached game item icon (style reference only, do not copy it). Clean simple shapes that a 3D modeler can rebuild.
```
