# Hayalet Avcıları: kalkanlı elit hayaletin kalkanı için ChatGPT istem paketi (KL1, KL2)

Hazırlandı: 5 Aralık 2026 (KLK2; kullanıcı: "Kalkanlı hayaletin kalkanı vuruldukça çatlasın, hasarlı görünüşe dönsün, en sonunda parçalara
ayrılıp etrafa saçılsın"). Üretim: `CODEX_ISTEM=CHATGPT-ISTEMI-KALKAN.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamkalkan python3 araclar/codex_gorsel.py KL1 KL2`.
Kesim: `python3 araclar/gorsel_kes.py --ek KL1 KL2` (kalkan hasar kademeleri tek ortak kutuyla kesilir: aynı boyut ve hiza; parçalar aynı ölçekte).
Pafta 1536 × 1024, saydam, 3 sütun × 2 satır (hücre 512 px; sıra: üst 1-2-3, alt 4-5-6). Claude çizmez, yalnız keser.
Oyunda: `elit-kalkan-h0..h3` (kademe, `ey` sayacından), `kalkan-parca-1..8` (kırılınca saçılır). Eski `elit-kalkan` resimsiz yedek zincirinde kalır.

### KL1 — Kalkan: 4 hasar kademesi + 2 parça

Ekler: `www/gorsel/elit-kalkan.webp`.

```
STYLE: match the attached shield exactly: cute, chunky, hand-painted 3D-cartoon look of a premium casual children's game, soft rounded
shapes, clean dark navy outline of even weight, one soft light from the UPPER LEFT. Original art only. The attached picture is the
reference for the shield design (round wooden buckler, steel rim with four golden studs, grey ghost-face emblem in the middle).

Sheet KL1: DAMAGE STAGES OF ONE ROUND SHIELD for a cute children's video game (2D illustrated sprite art). TRANSPARENT background. No ground,
no cast shadows, no text, no numbers, no grid lines, no frames, no hands. The 1536 x 1024 image is an INVISIBLE grid of 3 columns x 2 rows
(each cell 512 px). Each cell holds exactly ONE item centred in its cell with at least 40 px of empty margin.
Cells 1 to 4 are the SAME shield seen from the front, in the SAME size (about 400 px wide), in the SAME position and pose, the same colours,
the same rim, studs and emblem, only the damage changes step by step:
Cell 1: intact, brand new, undamaged, clean and shiny (this is the attached shield redrawn in the same style).
Cell 2: slightly damaged: two or three thin hairline cracks across the wood and one small chip on the steel rim, a little scuffed.
Cell 3: heavily cracked: many deep cracks spreading from the centre across the wood and the emblem, rim dented with notches, one stud missing,
  small gaps where wood splinters stick out.
Cell 4: about to break: shield split by large dark gaps into loose pieces that are still just barely holding together in their round shape,
  rim bent and broken in several places, emblem cracked in half, wood planks hanging, tiny splinters floating, looks ready to fall apart.
Cell 5: ONE separate broken shield FRAGMENT: a wedge-shaped piece of wooden plank with a curved piece of steel rim on its outer edge and jagged
  broken edges. About 220 px big, drawn on its own, not attached to anything.
Cell 6: ONE separate broken shield FRAGMENT: a small piece of the ghost-face emblem on wood with one golden stud and jagged edges.
  About 180 px big, drawn on its own.
```

### KL2 — Kalkan: 6 kırık parça

Ekler: `www/gorsel/elit-kalkan.webp`.

```
STYLE: match the attached shield exactly: cute, chunky, hand-painted 3D-cartoon look of a premium casual children's game, soft rounded
shapes, clean dark navy outline of even weight, one soft light from the UPPER LEFT. Original art only. The attached picture is the
reference for the shield materials (round wooden buckler, steel rim, golden studs, grey ghost-face emblem).

Sheet KL2: BROKEN SHIELD FRAGMENTS for a cute children's video game (2D illustrated sprite art). TRANSPARENT background. No ground, no cast
shadows, no text, no numbers, no grid lines, no frames, no hands. The 1536 x 1024 image is an INVISIBLE grid of 3 columns x 2 rows
(each cell 512 px). Each cell holds exactly ONE separate fragment of a smashed round shield, centred in its cell with at least 60 px of
empty margin, each tilted at a different angle, with jagged broken edges and a few tiny splinters beside it. Nothing is attached to anything.
Cell 1: large wedge of wooden planks with a long curved steel rim piece on one side (about 240 px).
Cell 2: medium piece of wood with two plank lines and a golden stud (about 190 px).
Cell 3: a curved bent strip of the steel rim only, with one golden stud (about 230 px long, thin).
Cell 4: small triangular wooden shard with a splintered edge (about 130 px).
Cell 5: a piece of the grey ghost-face emblem: the ghost's eye and a bit of its body on a wooden chip (about 170 px).
Cell 6: two or three very small wooden splinters and chips lying close together (each about 60 px, whole group about 200 px).
```
