# Hayalet Avcıları: arayüz görselleri için ChatGPT istem paketi

Hazırlandı: 23 Kasım 2026 (oyun 3.19.0). Kullanıcının isteği şuydu: *"oyun arayüzünü zenginleştirelim, karakter
özellikleri daha zengin bir içerikle yazılsın, GPT'ye görselleri yaptırt, oyunun genel durumuna bak, her tarafını
güzelleştir."* Bu paket menü, karakter, mağaza ve oyun sonu ekranlarındaki emoji simgelerin yerine 3D görünümlü simge
ve görseller ürettirir. Üslup, onaylı karakter paftalarıyla (`gorsel/ham3d/D01–D06`) aynıdır. Kodu Evren yazar:
kullanıcının kararı "kodlama için sadece Evren kullan". Resim gelmezse oyun bugünkü emojiyle çalışır.

> **24 Kasım 2026 güncellemesi:** Kullanıcı avcıların **gerçek 3D model** olmasına karar verdi (`UC-BOYUT.md`).
> Avcılar artık kodla kurulan 3D modeller; **yön paftaları (Y01–Y34) İPTAL**, üretilmeyecek. U paftaları (simgeler,
> kartlar, giriş resmi, amblemler) ve N14–N20 animasyon paftaları geçerli; sırayla devam edilir.

## Yerel Claude için iş sırası

0. **İlk iş yön paftalarıdır (Y01–Y34, dosyanın sonunda).** Onları 3D karakter sohbetinde ya da yeni bir sohbette
   (önce `CHATGPT-ISTEMI-3D.md`'deki 3D ANA İSTEM, sonra YÖN İSTEMİ) üret; U ve N paftalarına onlar bitince geç.
1. U paftaları için ChatGPT'de **yeni bir sohbet** aç ve aşağıdaki **ARAYÜZ ANA İSTEMİ**'ni bir kez gönder.
2. Her paftaya üslup referansı olarak **onaylı D paftalarından birini** ekle:
   - U01 için `ham3d/D01.png`, `D02.png` ve `D03.png`;
   - U02 için `ham3d/D04.png`, `D05.png` ve `D06.png`;
   - kalan paftalar için herhangi biri (ör. `D01.png`).
3. Her resmi `gorsel/hamui/<KOD>.png` olarak kaydet (`U01.png` … `U10.png`). Her paftadan sonra commit ve push yap.
   İlerlemeyi `gorsel/hamui/DURUM.md` dosyasına yaz.
4. **U01, U02 ve U09'u kullanıcıya göster; onay gelmeden sonrakine geçme.** Simge paftalarını (U03–U08, U10) toplu
   göstermek yeterli.
5. Kullanıcının karakter kuralları burada da geçerlidir (`ham3d/DURUM.md`):
   - cinsiyetler belirgin: Kinkin, Veryi, Kornet, Kenit, Ponko ve Fanatik erkek; Marli, Güllu, Rani, Beri, Silsen ve
     Serçin kız;
   - açık kostüm yok: kollar en az dirseğe, bacaklar en az dize kadar kapalı;
   - makyaj yok; oranlar genç kahraman oranı.
6. Giriş, şifre, ödeme ve ChatGPT'nin görsel sınırı kullanıcıya bırakılır. Oyun koduna dokunma.

Toplam **51 pafta**: **önce 34 yön paftası (Y01–Y34, en altta, öncelikli)**, sonra 10 arayüz paftası (U01–U10) ve 7 ek
animasyon paftası (N14–N20). Sınır dolarsa ertesi
gün kalınan yerden devam edilir.

---

## ARAYÜZ ANA İSTEMİ (yeni sohbette bir kez)

```
You are the lead UI artist for "Ghost Hunters" (Hayalet Avcıları), a top-down mobile arcade game for ages 13+.
The 12 hunter characters were already redesigned as stylized 3D-rendered characters (I will attach the approved sheets
as style reference). Now we need GAME UI ART in exactly the same style.

STYLE (identical on every sheet)
- Stylized 3D render like a premium casual mobile game: smooth vinyl-toy / soft clay materials, soft studio lighting
  from the top-left, gentle rim light, subtle ambient occlusion, rounded forms, saturated harmonious colors.
- Icons must read clearly at 48 px: one bold central object, chunky silhouette, slight 3/4 view, no tiny details.
- Characters keep EXACTLY the approved designs: same faces, hair, outfits, colors and signature weapons.
  Boys stay boys and girls stay girls; no revealing clothes (sleeves at least to the elbow, legs covered at least to
  the knee), no make-up, confident friendly faces.
- Ghosts in this game are cute-spooky: white or pale-lilac sheet ghosts with big dark eyes, never gory.
- No text, letters, numbers, logos, frames, grid lines or watermarks anywhere. Do not copy any existing game, film
  or brand.

FORMAT
- One PNG per sheet, exactly 1536 x 1024 px (U09: 1024 x 1536), TRANSPARENT background, no ground, no cast shadow.
- Each sheet says its grid. Every subject stays fully inside its cell with at least 24 px empty margin and is
  centered in its cell.

Reply only with the image. Confirm you understood by saying "ready".
```

## Paftalar

Izgara **3 sütun × 2 satır**, hücre 512 × 512; üst satır soldan sağa 1-2-3, alt satır 4-5-6. U09 tek resimdir.

### U01–U02: Kahraman kartları (karakterler ekranı, eylem pozu)

Karakter ayakta değil, **eylem anında**: koşarken, ateş ederken ya da gücünü kullanırken. Silahı elinde. Hücreye sığan,
dinamik, hafif aşağıdan bakan bir kahraman pozu.

```
Sheet U01: hero action poses of six hunters, same 3D style as the attached approved sheets, each holding its signature
weapon. Grid 3 x 2 (512 px cells). Dynamic heroic action, full body, slightly low camera angle, facing right.
Cell 1: Kinkin (boy, blue outfit, brown hair) sprinting forward and firing his silver energy pistol, cyan lightning
        sparks trailing behind his feet
Cell 2: Veryi (boy, brown outfit, dark brown hair) mid-swing with his huge studded war hammer, small shockwave dust
Cell 3: Kornet (boy, purple fluffy body, white skull-like face) raising his crystal staff, three small purple magic
        orbs fanning out from the crystal
Cell 4: Marli (girl, green outfit, brown hair, backpack) aiming her compact crossbow, a few gold coins flying toward her
Cell 5: Kenit (boy, black hooded cloak, glowing red eyes) dashing through a translucent ghost with his small dagger,
        faint shadow trail
Cell 6: Ponko (boy, red shirt, wide cowboy hat) spinning his cowboy revolver and firing, small orange muzzle flash
```

```
Sheet U02: hero action poses of six hunters, same 3D style as the attached approved sheets, each holding its signature
weapon. Grid 3 x 2 (512 px cells). Dynamic heroic action, full body, slightly low camera angle, facing right.
Cell 1: Güllu (girl, pink outfit, golden crown) drawing her tall bow, a glowing arrow ready to fly
Cell 2: Rani (girl, turquoise outfit, black side buns) pulling her slingshot, a small pink healing heart floating
        above her
Cell 3: Beri (girl, red-pink outfit, lollipop beret) throwing candy balls in five directions, standing ankle-deep
        in a small splash of water
Cell 4: Fanatik (boy, white karate gi, red headband, black belt) in a flying spin kick with his red nunchaku,
        swirling wind ring around him
Cell 5: Silsen (girl, green dress, brown hair) twirling her flower flag wand with a daisy on top, eight small daisy balls blooming out
        in a ring
Cell 6: Serçin (girl, mustard outfit, black hair, little beak mask) throwing three striped feathers that curve toward a ghost
```

### U03–U04: Özel güç simgeleri (yuvarlak rozet)

Her biri **yuvarlak bir rozet**: renkli parlak 3D disk, ortasında gücü anlatan tek nesne. Rozet kenarı ince, açık
renkli halka.

```
Sheet U03: six round power badges, same 3D style. Grid 3 x 2 (512 px cells). Each badge: glossy colored disc with
a thin light rim, one bold central object, about 400 px wide.
Cell 1: "Lightning Speed": yellow disc, a winged sneaker with a lightning bolt
Cell 2: "Super Damage": red disc, a cracked boulder bursting with an orange impact star
Cell 3: "Triple Shot": purple disc, three magic orbs fanning out from one point
Cell 4: "Giant Magnet": blue disc, a big red-and-silver horseshoe magnet pulling two gold coins
Cell 5: "Ghost Mode": deep violet disc, a crescent moon with a translucent hooded silhouette
Cell 6: "Rapid Fire": orange disc, a flaming bullet with speed lines
```

```
Sheet U04: six round power badges, same 3D style. Grid 3 x 2 (512 px cells). Each badge: glossy colored disc with
a thin light rim, one bold central object, about 400 px wide.
Cell 1: "Blast Hit": dark red disc, a round cartoon bomb with a lit fuse
Cell 2: "Healing Heart": pink disc, a glowing heart with a small plus sign made of light
Cell 3: "Lollipop Rain": turquoise disc, five small lollipops raining down in a fan
Cell 4: "Tornado Kick": sky-blue disc, a swirling tornado with a red nunchaku inside
Cell 5: "Flower Ring": light-green disc, a ring of eight daisies
Cell 6: "Homing Feathers": amber disc, three striped feathers curving toward a tiny ghost
```

### U05: Geliştirme simgeleri (mağaza → geliştirmeler)

```
Sheet U05: six upgrade icons, same 3D style, no disc behind them. Grid 3 x 2 (512 px cells).
Cell 1: "Speed": a winged running shoe
Cell 2: "Damage": a glowing clenched gauntlet fist with an impact star
Cell 3: "Fire Rate": three bullets with speed lines and a small stopwatch
Cell 4: "Range": a red-and-white target with a glowing arrow line reaching it
Cell 5: "Health": a big glossy red heart with a soft shine
Cell 6: "Magnet": a horseshoe magnet with sparkles
```

### U06: Para birimleri ve ödüller

```
Sheet U06: six currency and reward icons, same 3D style. Grid 3 x 2 (512 px cells).
Cell 1: a small pile of three shiny gold coins with a ghost emblem on the top coin
Cell 2: a big sparkling blue diamond
Cell 3: a glowing green emerald, cut like a gem
Cell 4: a golden trophy cup with two handles and a small ghost on the lid
Cell 5: three medals side by side on ribbons: gold, silver and bronze (no numbers on them)
Cell 6: a wooden treasure chest, lid open, gold coins and a green emerald glowing inside
```

### U07–U08: Menü simgeleri

```
Sheet U07: six menu icons, same 3D style, no disc behind them. Grid 3 x 2 (512 px cells).
Cell 1: "Play": a big glossy green play-triangle button with a tiny ghost peeking from behind
Cell 2: "Characters": two hunter silhouettes standing together (simplified Kinkin and Güllu busts)
Cell 3: "Shop": a small striped shop awning stand with a gold coin on the counter
Cell 4: "Champions": a golden trophy on a small podium
Cell 5: "World Tour": a stylized globe with a red map pin on it
Cell 6: "Online": a globe with two small hunter busts and a signal arc between them
```

```
Sheet U08: six menu icons, same 3D style, no disc behind them. Grid 3 x 2 (512 px cells).
Cell 1: "Friends": two hunter busts side by side, waving
Cell 2: "Account": a round avatar badge with a hunter bust inside and a small key
Cell 3: "Sound": a speaker with sound waves and a small music note
Cell 4: "Language": a speech bubble with a small globe inside
Cell 5: "Achievements": a star-shaped medal on a ribbon
Cell 6: "Settings": a chunky cog wheel
```

### U09: Giriş ekranı kahraman resmi (tek resim, dikey)

```
Image U09: welcome-screen hero art, 1024 x 1536 px portrait, TRANSPARENT background. Same 3D style as the attached
approved sheets. A heroic group of six hunters in the lower two thirds, standing together on nothing (no ground),
facing the viewer in confident poses with their signature weapons: Kinkin in the front center with his energy pistol,
Güllu and Fanatik on either side of him, Kornet, Marli and Serçin slightly behind. Above and behind them, in the upper
third, three cute-spooky sheet ghosts float with surprised faces. Leave the top 20% of the image EMPTY (the game puts
its title there). No text.
```

### U10: Oyun sonu ve olay amblemleri

```
Sheet U10: six game-event emblems, same 3D style. Grid 3 x 2 (512 px cells). No text, letters or numbers.
Cell 1: "Victory": a golden star burst with a laurel wreath and small confetti
Cell 2: "Game Over": a cute ghost holding a broken hunter's flashlight, sad-funny face
Cell 3: "New Record": a red ribbon banner (blank, no text) with a gold star in the middle
Cell 4: "Boss Warning": a menacing big ghost face with a crown, red glow behind it
Cell 5: "Level Up": an upward glowing arrow with sparkles
Cell 6: "Gift": a wrapped present box with a ghost-shaped bow
```

### U11: Alt menü simgeleri (MEN8: Hesap, Ses, Dil, Sıfırla, Geri, Gizlilik)

Kullanıcının isteği (3 Aralık 2026): alt sıradaki düğmelerin simgeleri eski kalmış, 3 boyutlu olsun; Geri düğmesi kalın olsun.
Üslup referansı: `ui-karakterler`, `ui-magaza`, `ui-dunya` (oyundaki onaylı menü simgeleri).
Ekler: `www/gorsel/ui-karakterler.webp`, `www/gorsel/ui-magaza.webp`, `www/gorsel/ui-dunya.webp`

Kesim: `ui-hesap`, `ui-ses`, `ui-dil`, `ui-sifirla`, `ui-geri`, `ui-gizlilik` (en uzun kenar 128 px). `ui-ayar` (dişli) kalır.

```
Sheet U11: six menu icons in exactly the same style as the three attached icons: plump, volumetric, glossy toy-like 3D render
(vinyl / soft clay), soft studio light from the upper left, gentle rim light, rounded chunky forms, saturated harmonious
colors. NO thin outlines, NO flat 2D drawing, NO emoji look. TRANSPARENT background, grid 3 x 2 (512 px cells), no disc or
plate behind the icons, no cast shadow, no text, letters or numbers. Each icon is ONE bold object, centered, about 380 px
wide, with at least 40 px empty margin inside its cell. Must read clearly at 40 px.
Cell 1: "Account": a plump glossy purple shield-shaped badge with a small cute hunter bust (round face, no text) on it and a
  little golden star on top
Cell 2: "Sound": a chunky glossy speaker with two thick sound-wave arcs and one small golden music note
Cell 3: "Language": a plump rounded speech bubble with a small glossy blue-green globe inside it
Cell 4: "Reset": a thick glossy circular refresh arrow (one big arrow bending around nearly 300 degrees, the arrowhead
  chunky), warm orange-gold
Cell 5: "Back": a very thick, chubby, rounded arrow pointing LEFT, glossy bright yellow-gold with a soft highlight, short
  fat shaft and a big chunky arrowhead, seen from the front
Cell 6: "Privacy": a chunky glossy golden padlock with a thick rounded shackle and a small keyhole
```

### U12: Ekran düğmesi simgeleri (MEN8 genişleme: Davet, Ev, Sil, Çıkış, Yedekle, Yedeği yükle)

Kullanıcının isteği (3 Aralık 2026): ana menüdeki uyum düzenlemesi bütün ekranlardaki düğmelere uygulansın; 2B/emoji kalan simgeler 3 boyutlu olsun.
Üslup referansı: `ui-karakterler`, `ui-magaza`, `ui-dunya` (onaylı menü simgeleri; U11 ile aynı çizgi).
Ekler: `www/gorsel/ui-karakterler.webp`, `www/gorsel/ui-magaza.webp`, `www/gorsel/ui-dunya.webp`

Kesim: `ui-davet`, `ui-ev`, `ui-sil`, `ui-cikis`, `ui-yedek`, `ui-yedek-indir` (en uzun kenar 128 px).

```
Sheet U12: six button icons in exactly the same style as the three attached icons: plump, volumetric, glossy toy-like 3D render
(vinyl / soft clay), soft studio light from the upper left, gentle rim light, rounded chunky forms, saturated harmonious
colors. NO thin outlines, NO flat 2D drawing, NO emoji look. TRANSPARENT background, grid 3 x 2 (512 px cells), no disc or
plate behind the icons, no cast shadow, no text, letters or numbers. Each icon is ONE bold object, centered, about 380 px
wide, with at least 40 px empty margin inside its cell. Must read clearly at 40 px.
Cell 1: "Invite": a plump glossy cream envelope with a small red heart seal on the flap, a tiny golden star peeking out
Cell 2: "Home": a chubby little house with a glossy red roof, a round door and a chimney
Cell 3: "Delete": a chunky glossy blue-grey trash bin with a slightly open lid
Cell 4: "Exit": a glossy wooden door standing slightly open with a chunky green arrow pointing out through it
Cell 5: "Backup": a plump glossy sky-blue cloud with a thick golden arrow pointing UP out of it
Cell 6: "Restore": a plump glossy sky-blue cloud with a thick golden arrow pointing DOWN into it
```

### U13: Duraklatma ve oyun sonu düğmeleri (Düğmeler, Reklam, Oyunu bitir)

Kullanıcının isteği (4 Aralık 2026, duraklatma menüsü ekran görüntüsü): "Düğmelerin yanındaki sembolü büyüt." Simge 🎮 emojisiydi;
aynı menüdeki Ses Ayarları ve Menüye Dön 3D simgeli. Aynı yerlerdeki öteki emoji düğmeler (🎬 reklam, 🏁 oyunu bitir) de bu paftada.
Üslup referansı: `ui-ses`, `ui-ev`, `ui-karakterler` (onaylı menü simgeleri).
Ekler: `www/gorsel/ui-ses.webp`, `www/gorsel/ui-ev.webp`, `www/gorsel/ui-karakterler.webp`

Kesim: `ui-dugmeler`, `ui-reklam`, `ui-bitir` (en uzun kenar 128 px); alt sıra boş.

```
Sheet U13: three button icons in exactly the same style as the three attached icons: plump, volumetric, glossy toy-like 3D
render (vinyl / soft clay), soft studio light from the upper left, gentle rim light, rounded chunky forms, saturated harmonious
colors. NO thin outlines, NO flat 2D drawing, NO emoji look. TRANSPARENT background, grid 3 x 2 (512 px cells): the three icons
are in the TOP row, the BOTTOM row is completely EMPTY (transparent). No disc or plate behind the icons, no cast shadow, no text,
letters or numbers. Each icon is ONE bold object, centered in its cell, about 380 px wide, with at least 40 px empty margin.
Must read clearly at 40 px.
Cell 1: "Controls": a chunky glossy purple game controller (rounded gamepad) with a golden plus-shaped D-pad on the left and
  four round colorful buttons on the right, seen slightly from above
Cell 2: "Watch ad": a plump glossy film clapperboard, black and white striped top slightly open, with a small golden play
  triangle on its front
Cell 3: "Finish game": a chunky glossy checkered finish flag (black and white squares) waving on a short golden pole
```

---

## Bulut Claude'un yapacakları (ChatGPT'ye gönderilmez)

`araclar/gorsel_kes.py` paftaları keser, WebP yapar ve `www/gorsel/liste.js`'e ekler. Ad düzeni şöyledir:

| Pafta | Dosya adı | Kullanılan yer |
|---|---|---|
| U01–U02 | `kart-<kar>` | Karakterler ekranındaki kart ve ayrıntı paneli |
| U03–U04 | `guc-<kar>` | Güç rozeti: ayrıntı paneli, oyundaki güç düğmesi |
| U05 | `gel-hiz`, `gel-hasar`, `gel-atis`, `gel-menzil`, `gel-can`, `gel-miknatis` | Mağaza → geliştirmeler |
| U06 | `ui-para`, `ui-elmas`, `ui-zumrut`, `ui-kupa`, `ui-madalya`, `ui-sandik` | Kaynak çubukları, şampiyonlar |
| U07–U08 | `ui-oyna`, `ui-karakterler`, `ui-magaza`, `ui-sampiyon`, `ui-dunya`, `ui-online`, `ui-arkadas`, `ui-hesap`, `ui-ses`, `ui-dil`, `ui-basarim`, `ui-ayar` | Menü düğmeleri |
| U09 | `giris-kahraman` | Giriş ve menü ekranı |
| U11 | `ui-hesap`, `ui-ses`, `ui-dil`, `ui-sifirla`, `ui-geri`, `ui-gizlilik` | Alt menü düğmeleri ve Geri düğmeleri (MEN8; U08'in eski hesap/ses/dil simgelerinin yerine geçer) |
| U12 | `ui-davet`, `ui-ev`, `ui-sil`, `ui-cikis`, `ui-yedek`, `ui-yedek-indir` | Ekran düğmeleri: duraklatma, oyun sonu, hesap, çevrimiçi (MEN8) |
| U13 | `ui-dugmeler`, `ui-reklam`, `ui-bitir` | Duraklatma menüsü, ses ayarları ve oyun sonu düğmeleri (4 Aralık 2026) |
| U10 | `ui-zafer`, `ui-yenilgi`, `ui-rekor`, `ui-boss`, `ui-seviye`, `ui-hediye` | Oyun sonu, boss uyarısı |

Simge yardımcısı (`esyaSimgesiHTML` gibi) resim varsa `<img>`, yoksa bugünkü emojiyi basar. Kod Evren'e yazdırılır,
Claude inceler ve test eder.

---

## Ek animasyon paftaları (N14–N20): ek cephane, güçler, mermiler, olaylar

Kullanıcının isteği (23 Kasım 2026): *"Oyun içi tüm aksiyonlar animasyonlu olsun, ek cephane atışları vs."* Bu paftalar
N01–N13 ile aynı kuraldadır (`CHATGPT-ISTEMI.md` › ANİMASYON İSTEMİ): 3 × 2 ızgara, her hücre bir kare; "üst sıra / alt
sıra" yazan paftada her sıra ayrı 3 karelik animasyondur. **Bu paftalar U paftalarıyla aynı sohbette üretilebilir.**
Üslup referansı olarak `gorsel/ham/N08.png` ve `gorsel/ham/N09.png`'yi ekle (oyundaki efektlerle aynı çizgi). Kayıt:
`gorsel/ham/<KOD>.png` (N01–N13'ün yanına). Sıra: U paftaları bittikten sonra ya da sınır dolarsa ertesi gün.

İlk N paftasından önce bir kez gönder:

```
New task type: ANIMATION SHEETS (codes N14–N20), the same rules as the earlier effect sheets I attach (N08, N09):
1536 x 1024, transparent, 3 x 2 grid of 512 px cells, no text, no shadow, cartoony effect style of the attached sheets.
- Every cell is ONE FRAME. Frames play in cell order. If a sheet says "top row" and "bottom row", each row is a separate
  3-frame animation (cells 1-2-3 and 4-5-6).
- Keep the subject the SAME SIZE and in the SAME PLACE in every frame (same center); only the described motion changes.
- "Loop" animations: the last frame flows smoothly back into the first one.
- Everything stays inside its cell with 24 px empty margin.
Confirm with "ready".
```

### N14 — Şimşek çarpması (tek animasyon, bir kez)

```
Sheet N14: a cartoon lightning strike hitting the ground at the bottom center of the cell, 6 frames played once.
Frame 1: a thin bright line starts at the top of the cell. Frame 2: a jagged yellow-white lightning bolt reaches the
bottom. Frame 3: the bolt is thickest, a round white flash where it hits. Frame 4: the bolt flickers thinner, small
electric sparks jump out sideways at the impact point. Frame 5: only short broken bolt pieces and sparks remain.
Frame 6: a few tiny fading sparks and a small puff of smoke at the bottom.
```

### N15 — Roket: uçuş ve duman izi (üst sıra döngü / alt sıra bir kez)

```
Sheet N15: two 3-frame animations, centered.
Top row (cells 1-3), LOOP: a chunky cartoon toy rocket flying to the RIGHT (nose pointing right), red body, white fins,
small window; the orange-yellow flame at its tail flickers: short, long, medium. Rocket in the same place every frame.
Bottom row (cells 4-6), played once: a round grey-white smoke puff of a rocket trail: cell 4 small and dense, cell 5
bigger and softer, cell 6 large, thin and almost gone.
```

### N16 — Şifa ve görünmezlik (üst sıra / alt sıra, bir kez)

```
Sheet N16: two 3-frame effects played once, centered.
Top row (cells 1-3) "healing": soft pink-green glow rising: cell 1 a small glow ring at the bottom with two tiny hearts,
cell 2 the ring widens, small hearts and plus-shaped sparkles float upward, cell 3 the sparkles reach the top and fade.
Bottom row (cells 4-6) "turning invisible": a swirl of pale-lilac sparkles: cell 4 a dense sparkly cloud, cell 5 the
cloud spreads out into a ring of glitter, cell 6 a few faint sparkles fading.
```

### N17 — Güç açılışı ve güç halesi (üst sıra bir kez / alt sıra döngü)

Oyun bu iki animasyonu her karakterin rengine boyar; bu yüzden **beyaz-açık sarı** çizilir.

```
Sheet N17: two 3-frame animations, centered, drawn in WHITE and PALE YELLOW only (the game tints them per character).
Top row (cells 1-3), played once, "power activation": cell 1 a bright small star flash, cell 2 a big expanding energy
ring with short rays, cell 3 the ring thin and wide, breaking into small sparkles.
Bottom row (cells 4-6), LOOP, "power aura": a flat glowing oval aura seen from slightly above (like a magic circle on the
ground) with small sparkles rising from its edge; the sparkles move up between frames, the oval gently pulses.
```

### N18 — Mermiler (üst sıra / alt sıra, döngü)

```
Sheet N18: two 3-frame LOOPS of small projectiles, centered, flying to the RIGHT.
Top row (cells 1-3) "energy shot": a glowing round cyan-white energy ball with a short tapered tail to the left; the
glow pulses and two tiny sparkles orbit it.
Bottom row (cells 4-6) "bubble shot": a shiny light-blue soap bubble with a white highlight; it wobbles (round, a bit
wide, a bit tall) and the rainbow sheen on it moves.
```

### N19 — Bölüm atlama ve hasar alma (üst sıra / alt sıra, bir kez)

```
Sheet N19: two 3-frame effects played once, centered.
Top row (cells 1-3) "level up": cell 1 a golden upward arrow appears with a small glow, cell 2 the arrow rises with a
burst of golden stars and rays behind it, cell 3 stars spread out and fade, the arrow glowing softly.
Bottom row (cells 4-6) "player hurt": a cartoon impact: cell 4 a small red-white jagged impact star, cell 5 the star
biggest with short red streaks, cell 6 breaking into tiny red sparks. Cartoony, no blood.
```

### N20 — Donma ve çözülme (üst sıra / alt sıra, bir kez)

```
Sheet N20: two 3-frame effects played once, centered, about the size of a small ghost.
Top row (cells 1-3) "freezing": light-blue ice crystals growing from the edges into a rounded translucent ice block
(cell 3: a full ice block shape, empty inside, so the game can draw the ghost behind it).
Bottom row (cells 4-6) "thawing": the ice block cracks (cell 4), breaks into chunks (cell 5), chunks fall and melt
into small drops (cell 6).
```

`araclar/gorsel_kes.py` bu paftaları `an-simsek`, `an-roket`, `an-duman`, `an-sifa`, `an-gorunmez`, `an-guc-patlama`,
`an-guc-aura`, `an-mermi-enerji`, `an-mermi-baloncuk`, `an-seviye`, `an-hasar`, `an-donma`, `an-cozulme` karelerine keser
(tablo `ANIMASYON`). Resim gelene kadar oyun aynı aksiyonları kodla çizilen animasyonla gösterir.

---

## ÖNCELİKLİ: Yön paftaları (Y01–Y34): dört yöne yürüyüş, silah elde

Kullanıcı tanıtım videosunu izledikten sonra şunu dedi (23 Kasım 2026): *"karakter yine tek yönde duruyor; ileri, geri,
aşağı, yukarı yürüyüşü ayrı ayrı olmalıydı. Silah elinde olmalıydı."* A paftalarında karakter hep 3/4 önden, sağa bakar
ve eli boştur. Silahı oyun ayrıca çizdiği için silah elde durmaz, kalçanın yanında havada kalır. Y paftaları bu iki
sorunu çözer: her kostüm üç yönde yürür ve **imza silahı elindedir**. Sola yürüyüşü oyun sağ yürüyüşü aynalayarak yapar.

**Bu paftalar U ve N paftalarından önce üretilir** (kullanıcının gördüğü asıl sorun bu). Her paftaya onaylı D
paftasını ve aynı kostümün A paftasını (`gorsel/ham3d/A..png`) ekle. Kaydetme yeri `gorsel/ham3d/Y01.png` … `Y34.png`.
Y01'i kullanıcıya göster; onay gelmeden devam etme. Sonrakilerde yön, silah ve boy tutarlılığını sen denetle.
Yanlış yöne bakan, silahı elinden düşen ya da boyu değişen kareler varsa paftayı yeniden ürettir.

### YÖN İSTEMİ (Y01'den önce bir kez)

```
New task type: DIRECTION SHEETS for the approved 3D characters (codes Y01–Y34). All style rules still apply, EXCEPT:
the character now HOLDS ITS SIGNATURE WEAPON in the hand in every frame (named in each request).
- Grid: 4 columns x 3 rows, each cell 384 px wide x 341 px tall (whole image 1536 x 1024, transparent).
  Row 1 = cells 1-4, row 2 = cells 5-8, row 3 = cells 9-12. No grid lines.
- Same character, same costume, same size in every frame, exactly as in the attached approved design and animation
  sheets. Feet always on the same baseline, 16 px above the bottom of each cell; body centered in the cell; the whole
  character and weapon fully inside the cell with at least 12 px margin.
- Row 1 (cells 1-4): WALKING TO THE RIGHT, pure side view (profile, facing right). The weapon is held in the front hand,
  pointing right (forward), at chest height, grip clearly inside the closed hand.
- Row 2 (cells 5-8): WALKING DOWN TOWARD THE VIEWER, front view (face and chest toward the camera, seen slightly from
  above). The weapon is held in the right hand (viewer's left side), pointing forward/down toward the viewer.
- Row 3 (cells 9-12): WALKING UP AWAY FROM THE VIEWER, back view (we see the back of the head, hair, backpack or cloak).
  The weapon is held in the right hand (viewer's right side), pointing up/away, partly visible beside the body.
- In every row the 4 frames are a WALK CYCLE loop: right leg forward, legs passing (body slightly up), left leg
  forward, legs passing (body slightly up). The arm without the weapon swings; the weapon arm stays steady.
- The weapon never leaves the hand, never floats, and keeps the same size and design in all 12 frames.
Confirm with "ready".
```

Her pafta isteği: `Sheet Y..: direction sheet for hunter <karakter>, costume "<kostüm>", holding <silah> — design: cell
N of the attached approved sheet D0x; same costume as the attached animation sheet A...` Onaylı D paftasını ve A paftasını
ekle.

| Kod | Karakter | Kostüm | Tasarım hücresi | Elindeki silah |
|---|---|---|---|---|
| Y01 | Kinkin | Mavi (blue outfit, brown hair) | D01 hücre 1 | his silver energy pistol |
| Y02 | Kinkin | Pembe Prenses (pink outfit, golden hair) | D01 hücre 2 | his silver energy pistol |
| Y03 | Kinkin | Altın Efsane (gold outfit, cream hair) | D01 hücre 3 | his silver energy pistol |
| Y04 | Veryi | Klasik (brown outfit, dark brown hair) | D01 hücre 4 | his huge studded war hammer |
| Y05 | Veryi | Asker (green soldier outfit, black hair) | D01 hücre 5 | his huge studded war hammer |
| Y06 | Veryi | Bronz Şampiyon (bronze outfit, golden hair) | D01 hücre 6 | his huge studded war hammer |
| Y07 | Kornet | Mor (purple fluffy body, white skull-like face) | D02 hücre 1 | his crystal staff |
| Y08 | Kornet | Şeker (mint fluffy body) | D02 hücre 2 | his crystal staff |
| Y09 | Kornet | Galaksi Sihirbazı (sky-blue fluffy body, lilac accents) | D02 hücre 3 | his crystal staff |
| Y10 | Marli | Yeşil (green outfit, brown hair, backpack) | D02 hücre 4 | her compact crossbow |
| Y11 | Marli | Mavi (blue outfit, dark hair, backpack) | D02 hücre 5 | her compact crossbow |
| Y12 | Marli | Altın Maceracı (gold outfit, auburn hair, backpack) | D02 hücre 6 | her compact crossbow |
| Y13 | Kenit | Karanlık (black hooded cloak, glowing red eyes) | D03 hücre 1 | his small dagger |
| Y14 | Kenit | Kanlı (dark red hooded cloak) | D03 hücre 2 | his small dagger |
| Y15 | Kenit | Hayalet Lordu (deep purple hooded cloak) | D03 hücre 3 | his small dagger |
| Y16 | Ponko | Kırmızı (red shirt, wide cowboy hat) | D03 hücre 4 | his cowboy revolver |
| Y17 | Ponko | Sarı (orange shirt, cowboy hat) | D03 hücre 5 | his cowboy revolver |
| Y18 | Ponko | Altın Şapka (yellow shirt, golden cowboy hat) | D03 hücre 6 | his cowboy revolver |
| Y19 | Güllu | Pembe (pink outfit, golden crown, bangs) | D04 hücre 1 | her tall bow |
| Y20 | Güllu | Mor (purple outfit, crown) | D04 hücre 2 | her tall bow |
| Y21 | Güllu | Kraliçe (light pink outfit, crown, golden hair) | D04 hücre 3 | her tall bow |
| Y22 | Rani | Turkuaz (turquoise outfit, black side buns) | D04 hücre 4 | her Y-shaped slingshot |
| Y23 | Rani | Limon (lime outfit, black buns) | D04 hücre 5 | her Y-shaped slingshot |
| Y24 | Rani | Pırıltı (yellow outfit, purple buns) | D04 hücre 6 | her Y-shaped slingshot |
| Y25 | Beri | Şeker (red-pink body, purple-white lollipop head) | D05 hücre 1 | her swirly lollipop wand |
| Y26 | Beri | Çikolata (brown body, orange-white lollipop head) | D05 hücre 2 | her swirly lollipop wand |
| Y27 | Beri | Gökkuşağı Lolipop (cyan body, pink-white lollipop head) | D05 hücre 3 | her swirly lollipop wand |
| Y28 | Fanatik | Beyaz Gi (white karate gi, red headband, black belt) | D05 hücre 4 | his red nunchaku |
| Y29 | Fanatik | Kırmızı Gi (red gi, black belt) | D05 hücre 5 | his red nunchaku |
| Y30 | Fanatik | Ejder Ustası (dark navy gi, golden hair) | D05 hücre 6 | his red nunchaku |
| Y31 | Silsen | Bahar (green dress, brown hair) | D06 hücre 1 | her flower flag wand |
| Y32 | Silsen | Lale (red dress, black hair) | D06 hücre 2 | her flower flag wand |
| Y33 | Serçin | Serçe (mustard outfit, black hair, little beak mask) | D06 hücre 3 | her big striped feather |
| Y34 | Serçin | Kanatlı Kedi (orange outfit, cat ears, small white wings) | D06 hücre 4 | her big striped feather |

Örnek istek (Y01):

```
Sheet Y01: direction sheet for hunter Kinkin, costume "Mavi (blue outfit, brown hair)", holding his silver energy pistol — design: cell 1 of the attached approved sheet D01; same costume as the attached animation sheet A01.
```

Bulut Claude'un yapacakları: `gorsel_kes.py` Y paftalarını keser (`k4-<karakter>-<kostüm>-<yön>-<n>`; yön `yan`, `on`,
`arka`; n 1-4), oyun karakterin hareket ve nişan yönüne göre satırı seçer, sola giderken yan satırı aynalar. Ateşte
karakter geri teper ve namlu alevi silahın ucunda çıkar. Mağaza silahı takılıysa mermi ve ses o silahın olur. Y paftası
gelmeyen kostüm bugünkü A kareleriyle oynar.
