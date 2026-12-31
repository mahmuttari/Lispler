# Hayalet Avcıları: giriş ekranı posteri

Kullanıcı (3 Aralık 2026): "Bu giriş ekranına güzel bir poster yap. Arkada hayaletler, yeni yaptığımız o modeller, bu
karakterler arasında güzel bir ilişki varmış gibi bir görüntü."

Poster giriş ekranının arka planı olur. Başlık ("HAYALET AVCILARI"), konuşma balonu, BAŞLA ve Dil düğmeleri HTML olarak
üstüne basılır; bu yüzden resimde **hiç yazı yok**, üstte başlığa, altta düğmelere boş ve koyu alan bırakılır.
Telefon için dikey (PST1), tablet ve geniş ekran için yatay (PST2) iki sürüm üretilir.
Üretim: `CODEX_ISTEM=CHATGPT-ISTEMI-POSTER.md CODEX_CIKIS=gorsel/hamposter CODEX_BOYUT="1024x1536 (portrait)" python3 araclar/codex_gorsel.py PST1`
(PST2 için `CODEX_BOYUT="1536x1024 (landscape)"`). Çıktı `gorsel/hamposter/PST1.png`, `PST2.png`; oyuna `www/gorsel/giris-poster-dikey.webp`
ve `giris-poster-yatay.webp` olarak girer.

Karakter kuralları (`ham3d/DURUM.md`): Kinkin, Veryi, Kornet ve Fanatik erkek; Güllu ve Rani kız. Açık kostüm yok, makyaj yok,
genç kahraman oranları.

### PST1

Ekler: `gorsel/hamposter/ref-avcilar.png`, `gorsel/hamposter/ref-hayaletler.png`

```
A heartwarming movie-poster style illustration for the title screen of a cute children's ghost-hunting game. OPAQUE full-bleed image, vertical (portrait) composition. NO text, NO letters, NO logo, NO title anywhere in the image.

CHARACTERS: the six young ghost hunters from the first attached reference sheet, drawn as the SAME glossy stylized 3D figures (soft clay/vinyl toy look, big friendly eyes, chunky proportions). Keep each one's exact outfit and colours, left to right in the sheet: 1) Güllu, a girl with brown bob hair, small gold crown, magenta jacket, holding a wooden bow; 2) Kornet, a fluffy purple cloud-like creature with a white skull-mask face; 3) Kinkin, a boy with spiky brown hair, blue jumpsuit, holding a small flashlight (he is the leader, slightly larger and in the centre); 4) Fanatik, a boy with black hair, red headband, white karate gi with black belt; 5) Rani, a girl with black hair in two round buns, teal jacket; 6) Veryi, a boy with brown hair, brown jacket and green cargo trousers. Girls and boys clearly distinguishable, fully clothed, no makeup.

GHOSTS: the cute ghosts from the second reference sheet (round lavender ghosts, a dark smoky shadow ghost with a golden laurel, a mint healer ghost with hearts, a teal ghost wearing a helmet, a white ghost carrying a glowing lantern), plus a few more small lavender ghosts.

RELATIONSHIP (most important): the hunters and ghosts are playful friendly rivals, like one big mischievous family, NOT enemies. Show warm little interactions: a small lavender ghost peeking over Kinkin's shoulder and making a funny face while Kinkin grins; the white lantern ghost lighting the path for the group; a ghost sitting on top of Kornet's fluffy head; Fanatik and a helmeted ghost doing a mock karate stand-off, both smiling; the mint ghost giving Rani a little heart; Güllu aiming a toy arrow with a suction cup at a giggling ghost; Veryi high-fiving a mini ghost. Everyone looks happy and adventurous.

SETTING: magical moonlit night, big glowing lavender full moon, starry violet sky, misty purple hills with pine silhouettes and a small distant castle with warm lit windows. Rich purple / indigo palette with warm golden lantern and flashlight light on the characters.

LAYOUT for a phone screen: top 28% is mostly calm sky (moon, a few faint ghosts) and kept free for a title overlay; the group of hunters and ghosts fills the middle band (roughly 30% to 70% of the height), full bodies visible, feet on a gentle hilltop; the bottom 28% fades smoothly into very dark indigo (#0c0618) with no important detail, for buttons. Soft cinematic lighting, high detail, polished game key-art quality, cheerful not scary.
```

### PST2

Ekler: `gorsel/hamposter/ref-avcilar.png`, `gorsel/hamposter/ref-hayaletler.png`

```
A heartwarming movie-poster style illustration for the title screen of a cute children's ghost-hunting game. OPAQUE full-bleed image, wide horizontal (landscape) composition. NO text, NO letters, NO logo, NO title anywhere in the image.

CHARACTERS: the six young ghost hunters from the first attached reference sheet, drawn as the SAME glossy stylized 3D figures (soft clay/vinyl toy look, big friendly eyes, chunky proportions). Keep each one's exact outfit and colours, left to right in the sheet: 1) Güllu, a girl with brown bob hair, small gold crown, magenta jacket, holding a wooden bow; 2) Kornet, a fluffy purple cloud-like creature with a white skull-mask face; 3) Kinkin, a boy with spiky brown hair, blue jumpsuit, holding a small flashlight (he is the leader, slightly larger and in the centre); 4) Fanatik, a boy with black hair, red headband, white karate gi with black belt; 5) Rani, a girl with black hair in two round buns, teal jacket; 6) Veryi, a boy with brown hair, brown jacket and green cargo trousers. Girls and boys clearly distinguishable, fully clothed, no makeup.

GHOSTS: the cute ghosts from the second reference sheet (round lavender ghosts, a dark smoky shadow ghost with a golden laurel, a mint healer ghost with hearts, a teal ghost wearing a helmet, a white ghost carrying a glowing lantern), plus a few more small lavender ghosts.

RELATIONSHIP (most important): the hunters and ghosts are playful friendly rivals, like one big mischievous family, NOT enemies. Show warm little interactions: a small lavender ghost peeking over Kinkin's shoulder and making a funny face while Kinkin grins; the white lantern ghost lighting the path for the group; a ghost sitting on top of Kornet's fluffy head; Fanatik and a helmeted ghost doing a mock karate stand-off, both smiling; the mint ghost giving Rani a little heart; Güllu aiming a toy arrow with a suction cup at a giggling ghost; Veryi high-fiving a mini ghost. Everyone looks happy and adventurous.

SETTING: magical moonlit night, big glowing lavender full moon on the right, starry violet sky, misty purple hills with pine silhouettes and a small distant castle with warm lit windows. Rich purple / indigo palette with warm golden lantern and flashlight light on the characters.

LAYOUT for a wide screen: the centre column (middle 40% of the width) is where the title and buttons will be overlaid, so keep it calmer: open sky at the top centre, and the group arranged in a wide arc across the lower-middle with Kinkin near the centre but the busiest interactions on the left and right thirds. The bottom 18% fades smoothly into very dark indigo (#0c0618). Full bodies visible. Soft cinematic lighting, high detail, polished game key-art quality, cheerful not scary.
```
