# Hayalet Avcıları: zeminle uyum paketi (Z24–Z29, isteğe bağlı Z30–Z31)

Hazırlandı: 28 Kasım 2026. Kullanıcının isteği: *"ChatGPT ile hazırlanmamış görsel kalmasın; dikenler hâlâ eski görsel;
görseller zemin ile uyumlu olmalı; bu uyum için ilave görseller ürettir; promptları Fable hazırlasın."*

Bu dosyanın üç bölümü var:

1. **Denetim:** olağan oyunda (resim yüklü olsa bile) hâlâ kodla çizilen görünür görseller.
2. **ChatGPT paftaları:** Z24–Z29 (altı pafta) ve yalnız gerekirse üretilecek Z30–Z31.
3. **Kodlama notları:** her paftanın hangi ressamda, nasıl kullanılacağı ve pafta gerektirmeyen kod düzeltmeleri.

Pafta kodları `Z` dizisini sürdürür (diskte Z01–Z23 var), kayıt klasörü `gorsel/hamzemin/`. Bu klasörü hem
`ek_hucreler` hem `doku_hucreleri` taradığı için kesicide yeni yol tanımlamak gerekmez. `U` harfi dolu (`hamui/U01–U10`,
`ham/U01–U26`), o yüzden yeni harf açılmadı.

---

## 1. Denetim: olağan oyunda hâlâ kodla çizilenler

Yöntem: `www/game.js` › `render()` çizim sırası baştan sona izlendi; her çağrının gövdesinde `gorsel(...)`,
`animHazir(...)`, `gorselKutuya(...)` dallarına bakıldı. Aşağıda yalnız **resim yüklüyken de kodla çizilen** öğeler var.
Yalnız yedek olarak duran kod çizimleri (resim gelmezse çalışanlar) tabloya alınmadı; onlar 1.3'te özetlendi.

### 1.1 Görsel gerektirenler (öncelik sırasıyla)

| # | Öğe | Dosya : işlev | Bugün nasıl görünüyor | Ne sıklıkta | Gereken |
|---|---|---|---|---|---|
| 1 | **Diken tuzağı** | `engeller.js` : `dikenCiz`, `dikenUclari`, `bicimPlaka` | Düz koyu kırmızı (`#7f1d1d`) kenar bandı; içi `zemin-catlak-tas` dokusu (ChatGPT, bütün temalarda aynı taş) üstüne %35 koyu örtü; sivri uçlar kodla çizilen gri üçgenler (12 birimlik ızgara, çizgisel renk geçişi). `diken-plaka` resmi `liste.js`'te duruyor ama kullanılmıyor | 3. bölümden sonra her haritada 1–3 tuzak (90 × 90 birim), yolculukta ve Dünya Turu'nda da | **Z24** taban dokusu, **Z25** diken öbeği, **Z26–Z28** kenar şeridi |
| 2 | **Klasik temaların göl kıyısı** | `engeller.js` : `suTabani`; `engel-temalari.js` : `hendek`, `sazlikGolet`, `vaha`, `buzGolu`, `sicakSu`, `metalHavuz` | Su ChatGPT dokusu (`tema<n>-su`, tema 5'te `doku-kaplica`). Kıyı kodla: 8 birim genişletilmiş biçim düz renkle dolu, üstünde kod taş örgüsü, kod çimen tutamı ya da kod yuvarlak taşlar; 2 birimlik koyu kenar çizgisi | Çok sık: her haritada birkaç göl | **Z26** kenar şeridi |
| 3 | **Klasik göl süsleri** | `engel-temalari.js` : `sazlikGolet` (nilüfer, kamış), `vaha` → `palmiye`, `buzGolu` (buz parçaları), `metalHavuz` (perçin; `ENGEL_CANLI.yildiz`) | Kodla çizilen yeşil daire dilimi nilüferler, çizgi kamışlar, palmiye yaprakları, beyaz çokgen buz parçaları | Orman, Çöl, Buz ve Uzay göllerinin hepsinde | Nilüfer, kamış, taş: eldeki `dere-sus-1/2/3/4` (kod düzeltmesi). Palmiye, buz parçası, yıldız yansıması: **Z29** |
| 4 | **Dünya Turu gölleri (10 aile)** | `ulke-aileleri.js` : `tasRihtim`, `ciniliHavuz`, `hurmaliVaha`, `sazlikNehir`, `sazlikBirikinti`, `basamakliHavuz`, `lotusKiyisi`, `koiGoleti`, `kutukIskele`, `karoKanal`; `engeller.js` : `suTabani` | **Tamamı kod.** `suTabani` su dokusunu yalnız tema sayıyken alıyor (`typeof _boyaTema === "number"`); Dünya Turu'nda tema ülke kodu (metin) olduğundan su düz mavi renk geçişi. Kıyı, çini, koi, lotus, bambu, iskele, hurma kodla | Dünya Turu'nun 51 ülkesinin her haritasında | Su: eldeki `dere-su` (kod düzeltmesi). Kıyı: **Z27, Z28**. Süsler: **Z29** ve eldeki `dere-sus-*`, `sus-tahta-yol` |
| 5 | **Dünya Turu harita sınırı** | `engeller.js` : `engelResimRessami` (Dünya Turu'nda sınır için `null` döner) → `ulke-aileleri.js` : `avrupaSuru`, `kervansaraySuru`, `kerpicSuru`, `sahelSuru`, `kazikSuru`, `guneyAsyaSuru`, `bambuSuru`, `catiliSur`, `palisatSuru`, `latinSuru` | Haritanın dört kenarında kodla çizilen sur şeridi (düz renk, kod örgüsü, yuvarlak mazgal başları). Klasik temalarda `tema<n>-sinir` resmi var; ailelerde `aile-<A>-sinir` yok | Dünya Turu'nda harita kenarına her gidişte | Önce kod düzeltmesi: eldeki `aile-<A>-duvar` resmi sınırda yan yana döşenir. Beğenilmezse **Z30–Z31** |
| 6 | **Yolculuk geçit nehrinin kıyıları** | `yolculuk.js` : `yolculukGecitCiz` | Su ChatGPT dokusu. Kıyılar kodla: 12 ve 15 birim kalınlığında düz renkli çizgiler (`th.wall`, `th.wallDark`), iç gölge çizgileri, kodla akış çizgileri | Her yolculuk haritasında 6 nehir | **Z26–Z28** kenar şeridi (göl kıyısıyla aynı) |
| 7 | **Avcılar ve yardımcı bot** | `uc-avci.js` (three.js; kutu, silindir, küre parçalarından kodla kurulan modeller); `game.js` : `drawCharacter`, `drawBot` | `ayar3d` varsayılan olarak açık: avcılar ve bot kodla kurulan bloklu 3D modeller. ChatGPT kareleri (`k3-*`, `kar-*`, `bot`) yalnız 3D kapalıyken ya da WebGL yokken görünür | Her an ekranda | **Pafta yok; kullanıcı kararı gerekir** (bkz. 4. bölüm) |
| 8 | **Oyun içi küçük arayüz** | `game.js` : `updateHUD` (`#lives`: ❤️ / 🖤 yazı karakteri), `render` (öteki oyuncunun can çubuğu: düz dikdörtgenler), `botEtiketi` (can çubuğu, "🤖 Bot"), `drawPickup` (güç yıldızının içindeki ikon `fillText` ile); `pet.js` : `petCanCiz` (kodla çizilen kalpler) | Emoji yazı karakterleri ve düz dikdörtgen çubuklar | Sürekli (HUD), sık (çubuklar) | Pafta gerekmez: eldeki `kalp`, `ui-can-cubugu`, `guc-<karakter>` bağlanır (kod düzeltmesi) |
| 9 | **Lav gölü** (kod çizimi değil, uyum sorunu) | `engeller.js` : `lavCanli` | ChatGPT kareleri (`an-lav-1..3`) lavın **dikdörtgen kutusuna** esnetilerek basılıyor; çarpışma biçimi ise leke (`bicimGol`). Resmin kendi kıyısı var, zemine oturmuyor | 5. bölümden sonra her haritada 1–2 | İsteğe bağlı: **Z28** 5–6. hücre (dikişsiz lav dokusu) ve Z26'nın bazalt kenarı |

### 1.2 Kodda kalabilecekler (küçük ışık, iz, parçacık)

| Öğe | Dosya : işlev | Neden kalabilir |
|---|---|---|
| Sudaki beyaz dalga çizgileri | `engeller.js` : `dalgalar` | İnce, hareketli parıltı; dokunun üstünde canlılık |
| Nehir akış çizgileri, şelale dudağı çizgileri, köpük baloncukları | `yolculuk.js` : `yolculukGecitCiz` | İnce efekt (şelalenin kendisi `an-selale-*` resmi) |
| Şimşek eşyasının çarpma kıvılcımı (`spark`) | `game.js` : `drawEffects`, `drawSparkBolt` | 0,5 saniyelik parlama ve zikzak |
| Parçacıklar (4 px kareler), uçan sayılar, ad etiketleri | `game.js` : `render`; `anim-ek.js` : `aePuanlariCiz` | Parçacık ve yazı |
| Düşman mermisinin ışık izi | `game.js` : `dusmanMermiIzi` | İz efekti (merminin gövdesi `atis-*` resmi) |
| Timsahın su halkaları | `timsah.js` : `halka`, `timsahSplashCiz` | İnce halka; istenirse eldeki `su-halka` resmine bağlanır |
| Yer gölgeleri (avcı, pet, duvar, obje, köprü) | `game.js` : `zeminGolgesi`; `engeller.js` : `duvarResmi`, `objeResmi`; `kopru.js` | Gölge |
| Oyuncu çevresindeki ışık halkası, ekran parlaması, sarsıntı | `zemin-katmani.js` : `isikHalkasiCiz`; `anim-ek.js` : `aeEkranEfektleriCiz` | Ekran efekti |
| Yol kenarı benekleri, zemin lekesi maskeleri | `zemin-katmani.js` : `benekCiz`, `lekeTuvali` | Dokular ChatGPT (`zemin-yol-*`, `zemin-*`); kod yalnız maske ve küçük benek |
| İstasyon ışığı | `engeller.js` : `ENGEL_CANLI.isik` | 2–5 px ışık noktası |

### 1.3 Resimle çizilenler (kod yalnız yedek)

Okunan dallara göre şunlar resim yüklüyken ChatGPT görselinden çizilir; kod çizimi yalnız resim yoksa çalışır:

- Zeminler: `tema<n>-zemin`, `aile-<A>-zemin`; yol ve leke dokuları `zemin-*`; süsler `sus-*`, `tabela-*`.
- Duvarlar ve objeler: `tema<n>-duvar`, `-duvar-dikey`, `-buyuk`, `-obje1/2`, `-sinir`; `aile-<A>-duvar`, `-kule`; `ulke-<KOD>-1/2`.
- Hayaletler ve bosslar: `hayalet-*`, `boss-<KOD>` (51 ülke), `an-*` kareleri.
- Köprüler ve geçitler: `kopru-*`, `yol<n>-*`, `yolA-<A>-*`, `gol-kopru-tahta`, `kilit*`, `gecit-*`.
- Yuvalar ve canlılar: `yuva-*`, `an-yuva-sis/duman`, `an-fare-*`, `an-yarasa-*`, `an-timsah*`, `timsah-bakis`.
- Diğer: `cali`, `pet-*`, `bulut*`, `simsek-*`, `donati-*`, mermiler (`mermi-*`, `atis-*`), toplananlar, efekt kareleri.

`liste.js`'te durup oyunda **kullanılmayan** resimler: `diken-plaka`, `tema<n>-gol` (6), `aile-<A>-gol` (10),
`sus-tahta-yol`. Göl resimleri leke biçimine sığmadığı için bırakılmıştı; bu paketle de geri alınmaz.

Denetimin sınırı: menü ve dükkân ekranlarının HTML/CSS'i (R43–R49 paftalarıyla yenilenmişti) satır satır denetlenmedi;
HUD'da yalnız can göstergesine ve boss durum satırına bakıldı. Efektlerin her biri tek tek değil, resim dalının varlığıyla
doğrulandı.

---

## 2. Tasarım: eski taşma sorunu olmadan düzensiz biçime oturtma

Eski `diken-plaka` dikdörtgen bir resimdi; leke biçimine (`bicimPlaka`) uymuyor, komşuya taşıyordu. Yeni düzen üç katman:

1. **Taban dokusu** (opak, iki yönde dikişsiz kare): kod biçimin içine kırparak döşer. Biçim neyse o kadar boyanır.
2. **Tek tek konan parçalar** (saydam): diken öbekleri ve göl süsleri. Kod bunları biçimin **içindeki** noktalara koyar
   (`engelUzaklik(B, x, y)` ile kenardan içeride kalanlara). Parça kesilmez, taşmaz.
3. **Kenar şeridi** (saydam, sağa-sola dikişsiz yatay şerit): kod şeridi biçimin dış hattı boyunca ince dilimlerle
   sarar. Şeridin dış kenarı düzensiz ve saydama söner; vektör kenar ve kırpma izi şeridin altında kalır.

Dikenler için "dikenli dikişsiz doku" **bilerek seçilmedi**: kesicinin kenar harmanlaması (`dikissiz_dikey`) tek tek
nesnelerde çift görüntü bırakıyor, kırpma hattında da yarım diken kalıyor. Onun yerine taban düz doku, dikenler ayrı parça.

Köşe ve uç parçası gerekmiyor: göl ve tuzak biçimleri kapalı eğridir, nehir kıyısı haritanın üstünden altına kesintisiz
iner. Biçimi oluşturan dairelerin kesiştiği sivri girintilere eldeki `sus-kaya` ya da `dere-sus-3` konabilir.

**Şerit kuralı:** şerit eğri boyunca döndürüleceği için **tam tepeden** çizilir, yönlü gölge taşımaz. Bu, ortak Üslup
bloğundaki üç çeyrek açının bilinçli istisnasıdır ve istemlerde açıkça yazılıdır. Şeritte üst kenar **dış** (zemin
tarafı), alt kenar **iç** (su ya da çukur tarafı) kabul edilir.

### Ortak Üslup bloğu

`CHATGPT-ISTEMI-ZEMIN.md`'deki blok aynen kullanılır; aşağıdaki her istemin başında yazılıdır (kopyala-yapıştır hazır).

### Tema ve aile zeminlerinin rengi (oyundaki işlenmiş dokuların ortalaması)

| Zemin | Ortalama renk | Görünüm |
|---|---|---|
| `tema1-zemin` Mor Şato | `#4f3f38` | çatlak, yer yer eksik mor-gri kale taşları; aralarda toprak, yosun, ot, çakıl |
| `tema2-zemin` Yeşil Orman | `#584116` | koyu toprak, çimen ve yosun öbekleri, yaprak yığınları, açıkta kökler |
| `tema3-zemin` Çöl | `#643b18` | oker kum, dalgacıklar, çatlak sert lekeler, dağınık taş ve kuru ot |
| `tema4-zemin` Buz Mağarası | `#394553` | kar yığınları, aralarda koyu mavi buz, donmuş çakıl |
| `tema5-zemin` Volkan | `#484142` | koyu kül, bazalt kayalar, cüruf, sönük turuncu çatlaklar |
| `tema6-zemin` Uzay | `#4c3b53` | çatlaklı koyu mor-gri kaya, soluk toz, küçük leylak kristaller |
| `aile-K-zemin` | `#64652a` | ılıman çayır: çimen, yonca, kır çiçeği, çıplak toprak lekeleri |
| `aile-KS-zemin` | `#6f5d3b` | taşlı yamaç: gri-kahve toprak, yassı taşlar, ot öbekleri |
| `aile-KP-zemin` | `#81562a` | sıcak çöl: açık ince kum, dalgacıklar, kuru ot |
| `aile-SH-zemin` | `#954d23` | kırmızı-kahve toprak, kuru sarı ot öbekleri |
| `aile-SV-zemin` | `#805727` | kuru bozkır: sarı-kahve kuru ot, çatlak toprak |
| `aile-GA-zemin` | `#7e5b1b` | tropik: koyu kırmızı-kahve toprak, yosun, eğrelti |
| `aile-GDA-zemin` | `#6f6415` | çeltik: kısa yeşil ot, alçak çamurlu setler |
| `aile-DA-zemin` | `#685e44` | dağ: koyu arduvaz levhalar, liken, ince ot |
| `aile-KA-zemin` | `#7c5a27` | koyu orman tabanı: çam iğnesi, yosun, kök, kozalak |
| `aile-LA-zemin` | `#696619` | nemli zemin: koyu yeşil yosun, ıslak taşlar, eğrelti |

Sular: `tema1-su` mor-lacivert `#3c1f77`, `tema2-su` koyu yeşil `#073d27`, `tema3-su` turkuaz `#049888`, `tema4-su`
buz mavisi `#0789c1`, tema 5 kaplıca `#7b9c6f`, `tema6-su` mor-mavi `#2637b6`, Dünya Turu `dere-su` `#0faec2`.

Zeminler oyunda koyudur (parlaklık 68 ve 95; klasik temada üstüne %24 karartma). Yeni parçalar bu yüzden **orta-koyu ve
sönük** istenir; kesimde gerekirse ilgili zeminin ortalama parlaklığına çekilir.

---

## 3. Yerel Claude için iş sırası

1. Aynı ChatGPT sohbetinde devam et; yeni sohbetse önce `CHATGPT-ISTEMI-YOLCULUK.md` › **ANA İSTEM**.
2. Üslup referansı her paftada: `gorsel/hamui/U06.png` ve `gorsel/ham3d/D01.png`.
3. Zemin referansı: her paftanın altında yazan `www/gorsel/*.webp` dosyaları (oyundaki işlenmiş, koyultulmuş dokular;
   ham PNG'ler daha açık olduğu için **bunlar** eklenir). Ek sayısı sınıra takılırsa önce `D01.png` çıkarılır.
4. Kayıt: `gorsel/hamzemin/<KOD>.png` (1536 × 1024). Her paftadan sonra commit ve push; ilerleme
   `gorsel/hamzemin/DURUM.md`'ye yazılır. Oyun koduna dokunma.
5. Sıra: **Z25 → Z24 → Z26** (dikenler; kullanıcı önce bunu istedi), sonra **Z27 → Z28 → Z29**. Z30–Z31 yalnız
   bulut oturumu isterse.
6. Z25 ve Z26'yı kullanıcıya göster; onaydan sonra kalanlar toplu.
7. Denetle ve DURUM.md'ye yaz: saydam paftalarda arka plan gerçekten saydam mı; şeritlerin sol ucu sağ ucuna oturuyor mu
   (yan yana üç kopya); opak dokular 3 × 3 döşemede dikiş veriyor mu; hücre sınırı aşılıyor mu.

Ortak kurallar: 1536 × 1024 PNG, 3 × 2 ızgara (512 px hücre); üst satır soldan sağa 1-2-3, alt satır 4-5-6; yazı, harf,
rakam, bayrak, dinî simge yok.

---

## 4. Paftalar

### Z25: diken öbekleri (saydam, 6 tema) — ÖNCE BU

Ekler: `U06.png`, `D01.png`, `www/gorsel/tema1-zemin.webp` … `tema6-zemin.webp`.
Kesim: `tema1-diken` … `tema6-diken` (hücre sırasıyla), en büyük kenar 128 px.

```
STYLE FOR THIS SHEET: the pre-rendered, hand-painted look of a classic isometric action-RPG. Ground seen from a high three-quarter
angle (about 50° looking down), so stones, roots and grass clumps show a little of their side and feel 3D. One soft light from the
UPPER LEFT is baked into everything: lit top-left faces, soft shadows falling to the lower right, ambient occlusion in cracks and
joints. Rich fine detail, muted natural earthy palette (moss green, umber, ochre, slate grey), weathered and slightly gritty.
NOT flat cartoon, NOT glossy, NOT horror or gore: friendly cartoon characters must still look good on top and stay readable.
Do not copy any existing game's artwork; original art only.

Sheet Z25: SPIKE CLUSTERS for floor traps in a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2 (512 px
cells). Each cell holds ONE small cluster of exactly THREE upright spikes standing close together (one taller in the middle-back,
two shorter in front, slightly different heights and tilts), seen from the same high three-quarter angle, light from the UPPER
LEFT. Each spike rises out of a small round socket or cracked collar, and the cluster has one small soft contact shadow under it
(lower right). The cluster fills about 300 x 330 px, centred, at least 40 px clear margin on every side. No ground patch, no
plate, no border, no rim around the cluster: only the three spikes, their sockets and the soft shadow. Dangerous but friendly
and toy-like, NOT gory, no blood. The attached ground images show the six worlds these traps sit on; match each cluster's
material and tone to its world so it looks like it belongs there.
1. Purple Castle: worn STEEL spikes, blue-grey metal with a bright edge highlight and a little rust at the base, sockets of
   purple-grey castle stone
2. Green Forest: sharpened dark WOODEN STAKES with pale cut tips and bark at the base, a little moss, sockets of dark soil
3. Desert: BRONZE spikes with a warm golden sheen and a green patina at the base, sockets of ochre sandstone
4. Ice Cave: clear pale-blue ICE spikes like sharp icicles pointing up, frosty white bases, sockets of packed snow
5. Volcano: glossy black OBSIDIAN shards with a faint orange glow at the base, sockets of dark basalt
6. Space: violet-metal sci-fi spikes with a thin glowing cyan line near the tip, sockets of a dark metal ring
Same cluster size and the same baseline height in every cell. No text.
```

### Z24: tuzak tabanı dokuları (opak, dikişsiz, 6 tema)

Ekler: `U06.png`, `D01.png`, `www/gorsel/tema1-zemin.webp` … `tema6-zemin.webp`.
Kesim: `tema1-diken-taban` … `tema6-diken-taban`, opak, iki yönde dikişsiz, 512 px.

```
STYLE FOR THIS SHEET: the pre-rendered, hand-painted look of a classic isometric action-RPG. Ground seen from a high three-quarter
angle (about 50° looking down), so stones, roots and grass clumps show a little of their side and feel 3D. One soft light from the
UPPER LEFT is baked into everything: lit top-left faces, soft shadows falling to the lower right, ambient occlusion in cracks and
joints. Rich fine detail, muted natural earthy palette (moss green, umber, ochre, slate grey), weathered and slightly gritty.
NOT flat cartoon, NOT glossy, NOT horror or gore: friendly cartoon characters must still look good on top and stay readable.
Do not copy any existing game's artwork; original art only.

Sheet Z24: OPAQUE seamless floor textures for the SUNKEN FLOOR OF A SPIKE TRAP, grid 3 x 2, each cell one full 512 x 512 square
tile that repeats on ALL four sides without any seam (left edge continues into the right edge, top edge into the bottom edge).
No border, no frame, no vignette, no darker edges, no single large feature: an even all-over texture. NO spikes and NO holes in
these tiles (spikes are separate pieces placed on top). Each tile is the same material as its world's ground in the attached
images, but DARKER, lower and more worn, with a faint dusty rust-red tint in the cracks so it reads as a dangerous pit floor.
Calm and low contrast, no bright spots.
1. Purple Castle: dark purple-grey flagstones, tight joints, scratches and a little rust-red dust in the joints
2. Green Forest: dark damp packed earth with fine roots, a few dead leaves pressed flat, reddish-brown clay streaks
3. Desert: hard-packed dark ochre sand with a fine crack pattern and rust-coloured grit in the cracks
4. Ice Cave: dark blue-black ice with fine white scratch lines and frozen-in grit, a faint cold red tint deep in the cracks
5. Volcano: scorched black basalt slab with a fine network of dull dark-red cracks (no bright lava, no glow)
6. Space: dark violet-grey metal floor plating with small rivets, scuffs and a faint dull-red warning tint in the grooves
No text.
```

### Z26: kenar şeritleri, klasik 6 tema (saydam, sağa-sola dikişsiz)

Aynı şerit üç yerde kullanılır: diken çukurunun dudağı, göl kıyısı, yolculuk nehrinin kıyısı.
Ekler: `U06.png`, `D01.png`, `www/gorsel/tema1-zemin.webp` … `tema6-zemin.webp`.
Kesim: `tema1-kenar` … `tema6-kenar`, en büyük kenar 384 px, yatayda dikişsiz.

```
STYLE FOR THIS SHEET: the pre-rendered, hand-painted look of a classic isometric action-RPG. Ground seen from a high three-quarter
angle (about 50° looking down), so stones, roots and grass clumps show a little of their side and feel 3D. One soft light from the
UPPER LEFT is baked into everything: lit top-left faces, soft shadows falling to the lower right, ambient occlusion in cracks and
joints. Rich fine detail, muted natural earthy palette (moss green, umber, ochre, slate grey), weathered and slightly gritty.
NOT flat cartoon, NOT glossy, NOT horror or gore: friendly cartoon characters must still look good on top and stay readable.
Do not copy any existing game's artwork; original art only.

EXCEPTION FOR THIS SHEET (important): these are EDGE STRIPS that the game bends around curved outlines and ROTATES to any angle.
So draw every strip from STRAIGHT ABOVE (90°, flat top view), lit evenly from directly overhead: NO directional cast shadows, NO
lit side and dark side, only soft ambient occlusion between the pieces. Nothing tall and upright (no reeds, no posts, no
plants standing up): everything low and flat as seen from above. Keep the same hand-painted detail and muted palette.

Sheet Z26: six RIM / SHORE STRIPS, TRANSPARENT background, grid 3 x 2 (512 px cells). Each cell holds ONE horizontal strip,
about 470 px long and 110-130 px tall, centred, with clear empty space above and below it. Each strip is the raised lip that
runs around a pond, a river bank or a sunken spike pit in that world.
Rules for every strip:
- It is SEAMLESS LEFT-TO-RIGHT: the left end continues exactly into the right end, so copies placed side by side form one
  endless band with no visible join. The strip runs to the very left and right end with full thickness (no rounded ends, no caps).
- TOP edge = the OUTER side that meets the ground: an irregular, broken, natural silhouette (small stones, soil crumbs, low
  tufts) that fades softly into full transparency, coloured like that world's ground in the attached images so it melts into it.
- MIDDLE = the solid rim body, fully opaque, about half of the strip's height.
- BOTTOM edge = the INNER side that meets the water or the pit: a slightly uneven edge with a thin dark wet shadow line, then
  transparent. No water, no foam, no blue colour painted on it.
- Medium-dark and muted, not brighter than the attached ground images. No single eye-catching piece that would show the repeat.
1. Purple Castle: a coping of worn purple-grey castle stone blocks, dark joints, bits of moss, crumbs of earth on the outer side
2. Green Forest: a mossy earth bank with half-buried rounded stones, exposed fine roots, short flat grass and fallen leaves
3. Desert: a sandy bank with broken ochre sandstone slabs, pebbles and dry flat grass, loose sand drifting to the outer side
4. Ice Cave: a ledge of blue-white ice blocks with packed snow on the outer side and frost crystals
5. Volcano: a bank of dark basalt rocks and cinder with a few dull orange cracks between the rocks
6. Space: a dark violet-grey metal rim of bolted plates with a thin dim cyan light line along it, dust and tiny lilac crystals
   on the outer side
No text.
```

### Z27: kenar şeritleri, Dünya Turu aileleri 1 (K, KS, KP, SH, SV, GA)

Ekler: `U06.png`, `D01.png`, `www/gorsel/aile-K-zemin.webp`, `aile-KS-zemin.webp`, `aile-KP-zemin.webp`,
`aile-SH-zemin.webp`, `aile-SV-zemin.webp`, `aile-GA-zemin.webp`.
Kesim: `aile-K-kenar`, `aile-KS-kenar`, `aile-KP-kenar`, `aile-SH-kenar`, `aile-SV-kenar`, `aile-GA-kenar`; 384 px,
yatayda dikişsiz.

```
STYLE FOR THIS SHEET: the pre-rendered, hand-painted look of a classic isometric action-RPG. Ground seen from a high three-quarter
angle (about 50° looking down), so stones, roots and grass clumps show a little of their side and feel 3D. One soft light from the
UPPER LEFT is baked into everything: lit top-left faces, soft shadows falling to the lower right, ambient occlusion in cracks and
joints. Rich fine detail, muted natural earthy palette (moss green, umber, ochre, slate grey), weathered and slightly gritty.
NOT flat cartoon, NOT glossy, NOT horror or gore: friendly cartoon characters must still look good on top and stay readable.
Do not copy any existing game's artwork; original art only.

EXCEPTION FOR THIS SHEET (important): these are EDGE STRIPS that the game bends around curved outlines and ROTATES to any angle.
So draw every strip from STRAIGHT ABOVE (90°, flat top view), lit evenly from directly overhead: NO directional cast shadows, NO
lit side and dark side, only soft ambient occlusion between the pieces. Nothing tall and upright (no reeds, no posts, no
plants standing up): everything low and flat as seen from above. Keep the same hand-painted detail and muted palette.

Sheet Z27: six RIM / SHORE STRIPS for a world-tour mode, TRANSPARENT background, grid 3 x 2 (512 px cells). Each cell holds ONE
horizontal strip, about 470 px long and 110-130 px tall, centred, with clear empty space above and below it. Each strip is the
shore that runs around a pond or along a river bank in that region.
Rules for every strip:
- It is SEAMLESS LEFT-TO-RIGHT: the left end continues exactly into the right end, so copies placed side by side form one
  endless band with no visible join. The strip runs to the very left and right end with full thickness (no rounded ends, no caps).
- TOP edge = the OUTER side that meets the ground: an irregular, broken, natural silhouette that fades softly into full
  transparency, coloured like that region's ground in the attached images so it melts into it.
- MIDDLE = the solid rim body, fully opaque, about half of the strip's height.
- BOTTOM edge = the INNER side that meets the water: a slightly uneven edge with a thin dark wet shadow line, then transparent.
  No water, no foam, no blue colour painted on it.
- Medium-dark and muted, not brighter than the attached ground images. No single eye-catching piece that would show the repeat.
1. Temperate Europe (green meadow ground): a quay of grey cut-stone blocks with moss in the joints and a small round dark iron
   mooring knob every few blocks; grass creeping over the outer side
2. Anatolia / Middle East (stony hillside ground): a pale marble edge with a border of small plain square glazed tiles, blue
   and white alternating, no patterns or symbols on the tiles; dusty stones on the outer side
3. North Africa (pale desert sand ground): a soft sandy bank, slightly darker wet sand toward the inner side, a few flat dry
   grass tufts and small stones
4. Sahel (red-brown earth ground): a red earth bank with rounded pebbles and flattened dry yellow grass
5. Savanna (dry steppe ground): a cracked dried-mud bank with a few small hoof prints pressed into the mud and dry straw
6. South Asia (dark red-brown tropical soil ground): a stepped sandstone edge, three thin steps going down toward the inner
   side, with a row of tiny pale inlaid diamond shapes on the top step
No text.
```

### Z28: kenar şeritleri, Dünya Turu aileleri 2 (GDA, DA, KA, LA) ve lav dokusu

Ekler: `U06.png`, `D01.png`, `www/gorsel/aile-GDA-zemin.webp`, `aile-DA-zemin.webp`, `aile-KA-zemin.webp`,
`aile-LA-zemin.webp`, `www/gorsel/tema5-zemin.webp`.
Kesim: 1–4. hücre `aile-GDA-kenar`, `aile-DA-kenar`, `aile-KA-kenar`, `aile-LA-kenar` (384 px, yatayda dikişsiz);
5–6. hücre opak doku `doku-lav-1`, `doku-lav-2` (256 px, iki yönde dikişsiz).

```
STYLE FOR THIS SHEET: the pre-rendered, hand-painted look of a classic isometric action-RPG. Ground seen from a high three-quarter
angle (about 50° looking down), so stones, roots and grass clumps show a little of their side and feel 3D. One soft light from the
UPPER LEFT is baked into everything: lit top-left faces, soft shadows falling to the lower right, ambient occlusion in cracks and
joints. Rich fine detail, muted natural earthy palette (moss green, umber, ochre, slate grey), weathered and slightly gritty.
NOT flat cartoon, NOT glossy, NOT horror or gore: friendly cartoon characters must still look good on top and stay readable.
Do not copy any existing game's artwork; original art only.

EXCEPTION FOR CELLS 1-4 (important): these are EDGE STRIPS that the game bends around curved outlines and ROTATES to any angle.
So draw every strip from STRAIGHT ABOVE (90°, flat top view), lit evenly from directly overhead: NO directional cast shadows, NO
lit side and dark side, only soft ambient occlusion between the pieces. Nothing tall and upright (no reeds, no posts, no
plants standing up): everything low and flat as seen from above. Keep the same hand-painted detail and muted palette.

Sheet Z28, grid 3 x 2 (512 px cells).
CELLS 1-4: TRANSPARENT background. Each cell holds ONE horizontal RIM / SHORE STRIP, about 470 px long and 110-130 px tall,
centred, with clear empty space above and below it. Rules for every strip:
- It is SEAMLESS LEFT-TO-RIGHT: the left end continues exactly into the right end, so copies placed side by side form one
  endless band with no visible join. The strip runs to the very left and right end with full thickness (no rounded ends, no caps).
- TOP edge = the OUTER side that meets the ground: an irregular, broken, natural silhouette that fades softly into full
  transparency, coloured like that region's ground in the attached images so it melts into it.
- MIDDLE = the solid rim body, fully opaque, about half of the strip's height.
- BOTTOM edge = the INNER side that meets the water: a slightly uneven edge with a thin dark wet shadow line, then transparent.
  No water, no foam, no blue colour painted on it.
- Medium-dark and muted, not brighter than the attached ground images. No single eye-catching piece that would show the repeat.
1. Southeast Asia (wet green rice-field ground): a green muddy bank with moss and short flat grass, edged on the inner side by
   a low row of short bamboo stakes seen from above (only their round cut tops)
2. East Asia (dark slate mountain ground): a garden-pond edge of smooth rounded grey stones of different sizes with moss
   between them
3. North America (dark forest floor with pine needles): a grassy bank with a line of small grey gravel and a low edging of
   short logs lying flat, pine needles on the outer side
4. Latin America (damp mossy green ground): a cream mortar band set with small square glazed tiles in terracotta red, cobalt
   blue and yellow, plain colours, no patterns or symbols; moss on the outer side
CELLS 5-6: OPAQUE, each one full 512 x 512 square tile that repeats on ALL four sides without any seam, no border, no rocks,
no shore, seen from straight above:
5. molten LAVA surface: glowing orange lava with darker red-brown cooling crust plates drifting on it and thin bright yellow
   cracks between the plates, a few small bubbles; warm but not blinding
6. the SAME lava surface a moment later: the same colours and the same plate sizes, but the plates have shifted and the bright
   cracks run in different places (used to cross-fade with cell 5 so the lava looks alive)
No text.
```

### Z29: göl süsleri (saydam)

Ekler: `U06.png`, `D01.png`, `gorsel/hamek/K02.png` (eldeki dere süsleri; aynı boy ve dil için).
Kesim: `gol-sus-buz` (160), `gol-sus-palmiye` (192), `gol-sus-bambu` (160), `gol-sus-koi` (160), `gol-sus-iskele` (192),
`gol-sus-yildiz` (128).

```
STYLE FOR THIS SHEET: the pre-rendered, hand-painted look of a classic isometric action-RPG. Ground seen from a high three-quarter
angle (about 50° looking down), so stones, roots and grass clumps show a little of their side and feel 3D. One soft light from the
UPPER LEFT is baked into everything: lit top-left faces, soft shadows falling to the lower right, ambient occlusion in cracks and
joints. Rich fine detail, muted natural earthy palette (moss green, umber, ochre, slate grey), weathered and slightly gritty.
NOT flat cartoon, NOT glossy, NOT horror or gore: friendly cartoon characters must still look good on top and stay readable.
Do not copy any existing game's artwork; original art only.

Sheet Z29: small decorations placed ON or AT THE EDGE OF ponds, same size and feeling as the attached stream decoration sheet.
TRANSPARENT background, grid 3 x 2 (512 px cells), one object per cell, centred, at least 40 px clear margin on every side.
No water surface, no ground patch and no background painted under the objects (only the object itself, plus a thin soft ring
of ripples where it touches water, if noted).
1. a group of three flat floating ICE FLOES of different sizes, pale blue-white with darker blue edges, about 300 x 220 px
2. a small PALM seen from above at the three-quarter angle: a short leaning trunk and a crown of green fronds reaching to the
   right, as if leaning over water from the shore, about 320 x 300 px
3. a clump of five or six BAMBOO stalks with a few leaves, green and yellow-green, standing at a shore, about 240 x 320 px
4. two KOI fish seen from directly above, swimming in a gentle curve, one orange-and-white and one white with orange patches,
   slightly under the surface with a soft ring of ripples, about 300 x 220 px
5. a short wooden JETTY seen from directly above, running top to bottom (vertical): weathered planks across, four round post
   tops at the corners, about 150 x 330 px
6. a small cluster of three soft four-pointed STAR GLINTS of different sizes, pale yellow-white with a faint glow, like stars
   reflected on dark water, about 220 x 200 px
Cute, friendly, no text.
```

### Z30–Z31: Dünya Turu harita sınırı şeritleri (yalnız gerekirse)

Önce kod düzeltmesi denenir (5. bölüm, K4). Sınır eldeki `aile-<A>-duvar` resmiyle iyi durmazsa bu iki pafta üretilir.
Ekler: `U06.png`, `D01.png`, ilgili ailelerin `www/gorsel/aile-<A>-duvar.webp` dosyaları (aynı malzeme için) ve
`gorsel/hamyeni/R12.png` (klasik sınır şeridi örneği, 6. hücre).
Kesim: `aile-<A>-sinir`, 512 px, yatayda dikişsiz. Z30: K, KS, KP, SH, SV, GA. Z31: GDA, DA, KA, LA (5–6. hücre boş).

```
STYLE FOR THIS SHEET: the pre-rendered, hand-painted look of a classic isometric action-RPG. Ground seen from a high three-quarter
angle (about 50° looking down), so stones, roots and grass clumps show a little of their side and feel 3D. One soft light from the
UPPER LEFT is baked into everything: lit top-left faces, soft shadows falling to the lower right, ambient occlusion in cracks and
joints. Rich fine detail, muted natural earthy palette (moss green, umber, ochre, slate grey), weathered and slightly gritty.
NOT flat cartoon, NOT glossy, NOT horror or gore: friendly cartoon characters must still look good on top and stay readable.
Do not copy any existing game's artwork; original art only.

Sheet Z30: six straight MAP BORDER WALL strips for a world-tour mode, TRANSPARENT background, grid 3 x 2 (512 px cells). Each
cell holds ONE horizontal wall strip about 480 px long and 150-180 px tall, centred, seen from above with slight depth (the top
face and a little of the front face visible), made of the SAME materials as the matching wall in the attached wall images.
Each strip is SEAMLESS LEFT-TO-RIGHT (the left end continues exactly into the right end; no towers, no gates, no end caps, the
same height along its whole length) and has a regular rhythm of small rounded battlements or post tops along its upper edge.
1. Temperate Europe: grey stone castle wall with rounded battlements
2. Anatolia / Middle East: pale caravanserai stone wall with a band of plain blue glazed tiles, no symbols
3. North Africa: smooth adobe mud-brick wall with stepped battlements and small wooden beam ends
4. Sahel: red-brown mud wall with a zig-zag relief band and short wooden pegs
5. Savanna: a palisade of sharpened wooden stakes tied with rope
6. South Asia: carved red sandstone wall with small domed caps
No text.

Sheet Z31: same format as Z30. Cells 1-4:
1. Southeast Asia: a tall bamboo fence tied with rope
2. East Asia: a white plastered wall with a grey tiled roof cap
3. North America: a log palisade with flat-cut tops
4. Latin America: a colourful plastered wall (warm yellow and terracotta) with a clay tile cap
Cells 5 and 6: leave EMPTY (transparent). No text.
```

---

### Z32: dereyle uyumlu şelale (saydam, iki çeşit × 3 kare)

Kullanıcı (28 Kasım 2026, ekran görüntüsü): *"Şelaleler daha uyumlu olsun dere ile, gerekirse yeni şelaleler üret."* Eski
`an-selale-*` kareleri kendi havuzu, kayaları ve yapraklarıyla ayrı bir sahne; derenin üstüne yapıştırılmış gibi duruyor.
Yeni kare yalnız derenin kendisi: su perdesi, dudak, köpük; yanlar ve üst/alt uçlar saydama söner, kıyıyı oyun çizer.
Ekler: `U06.png`, `www/gorsel/dere-su.webp`.
Kesim: 1–3. hücre `an-selale2-1..3` (A çeşidi, geniş alçak basamak), 4–6. hücre `an-selale3-1..3` (B çeşidi, iki küçük
basamaklı çağlayan); en büyük kenar 256 px.

```
STYLE FOR THIS SHEET: the pre-rendered, hand-painted look of a classic isometric action-RPG, seen from a high three-quarter angle
(about 50° looking down), one soft light from the UPPER LEFT. Rich but clean detail. Do not copy any existing game's artwork.

Sheet Z32: a WATERFALL STEP INSIDE A RIVER for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2 (512 px
cells). The river flows from the TOP of the cell to the BOTTOM. Each cell shows ONLY the water of the river where it drops down one
step: calm river surface at the top flowing to a smooth bright lip, a short curtain of falling water (about one third of the cell
height), a band of white foam and spray where it lands, then calm water again at the bottom. The water must look exactly like the
attached river texture: the same turquoise-blue (#0faec2), the same soft light caustic lines and sparkle, so that it blends into
that texture without a visible seam. IMPORTANT: NO rocks, NO stones, NO plants, NO leaves, NO banks, NO pool rim, NO ground: the game
draws the riverbanks itself. The water band is about 440 px wide, centred; its LEFT and RIGHT edges fade softly to fully transparent
over about 30 px, and its TOP and BOTTOM edges also fade softly to fully transparent over about 40 px, so it can be laid over the
river of any width and curve.
Cells 1, 2, 3: variant A, one wide low drop. Same shape in all three; only the falling water, the foam and the spray move, as three
evenly spaced frames of a seamless loop (frame 3 flows back into frame 1).
Cells 4, 5, 6: variant B, a small cascade of two very low steps one under the other. Same rule: same shape, only water and foam move,
three looping frames.
No text.
```

### Z33: zıplayan balık (saydam, 6 kare)

Kullanıcı (28 Kasım 2026): *"Derede de zıplayan balıklar olsun."* Balık arada bir dereden sıçrar, yay çizip suya geri dalar.
Ekler: `U06.png`, `www/gorsel/dere-su.webp`.
Kesim: `an-balik-1..6` (hücre sırasıyla), en büyük kenar 192 px.

```
STYLE FOR THIS SHEET: the pre-rendered, hand-painted look of a classic isometric action-RPG, seen from a high three-quarter angle
(about 50° looking down), one soft light from the UPPER LEFT. Cute, friendly, toy-like. Do not copy any existing game's artwork.

Sheet Z33: a small JUMPING RIVER FISH, an animation of six frames for a cute top-down ghost-hunting game. TRANSPARENT background,
grid 3 x 2 (512 px cells), frames in reading order. ONE small cheerful golden-orange fish with a white belly and big friendly eyes,
the same fish in every frame. The water spot is the same point in every cell (horizontal centre of the cell, 360 px from the
top). The fish jumps STRAIGHT UP and falls STRAIGHT BACK into the same spot: in every frame the fish stays on the vertical centre line
of the cell, with no left or right travel (the game mirrors the whole animation itself). There is NO river surface and NO ground:
only the fish, its splash and its ripple rings, with the splash and ripples in the turquoise-blue and white of the attached river
texture.
1. small ripple rings at the spot and the fish's nose breaking the surface with a little splash
2. fish rising straight up out of the water, body almost vertical, head up, tail still in a splash, drops flying
3. fish at the top of the jump, about 200 px above the spot, body curved sideways, head starting to turn down, a few drops falling
4. fish falling straight down head first toward the spot, body almost vertical, head down
5. fish diving into the spot with a splash, only the tail visible
6. only widening ripple rings at the spot and a few last drops
The fish is about 150 x 90 px at its largest; every frame keeps at least 40 px clear margin to the cell border. No text.
```

### Z34: leylek yuvası, taban + parçalar (saydam, 6 hücre) — PİLOT

Kullanıcı (28 Kasım 2026): "leylek animasyonunda sadece leylekler üzerinden animasyon sağlansın … leyleğin başı ve kanadı".
Ekler: `U06.png`, `www/gorsel/ulke-PL-2.webp`.
Kesim: 1 pr-ulke-PL-2-taban, 2 pr-ulke-PL-2-govde, 3 pr-ulke-PL-2-bas, 4 pr-ulke-PL-2-kanat-kapali, 5 pr-ulke-PL-2-kanat-on,
6 pr-ulke-PL-2-kanat-arka; hepsi 1. hücrenin ölçeğiyle (taban en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the attached stork-nest object exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same
colours and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only.

Sheet Z34: a STORK NEST PROP SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2
(512 px cells). The game stacks these parts and rotates them, so every part must be a clean separate cut-out at exactly the SAME
SCALE, with nothing else in its cell. No ground beyond the prop's own small grass tufts, NO cast shadow on the ground (the game draws
it), no text, at least 40 px clear margin in every cell.
1. BASE, WITHOUT THE ADULT STORK'S BODY: two wooden poles of different heights with twig nests on top, grass and small white flowers
   at the foot, a small stone; two fluffy white chicks sitting in the lower right nest. In the tall left nest only the adult stork's
   two thin red LEGS stand, ending in a clean cut at the top (the body is a separate part). About 330 x 430 px, centred.
2. The adult white stork's BODY ONLY: plump white oval torso with tail, NO head, NO neck, NO wings, NO legs. Clean rounded stump
   where the neck starts (upper right) so the neck part can overlap it. Drawn at the same place and size it has on top of cell 1.
3. The stork's HEAD AND NECK ONLY: long white S-curved neck, small head, dark eye, long red-orange beak pointing right. The lower end
   of the neck is a rounded stub; that end is the pivot the part turns around. Same place and size as on cell 1.
4. FOLDED WING ONLY (resting): one closed wing lying along the body, white with black flight feathers at the rear tip. The shoulder
   joint is at the upper right end of the part.
5. OPEN NEAR WING ONLY: the same wing spread wide to the LEFT, feathers fanned, white with black flight-feather tips. The shoulder
   joint is a small rounded stub at the RIGHT end of the part; nothing else attached.
6. OPEN FAR WING ONLY: the other wing spread wide to the RIGHT, slightly smaller and a little darker (it is behind the body). The
   shoulder joint is a small rounded stub at the LEFT end of the part.
SCALE IS CRITICAL: all six cells use ONE pixel scale, the one of cell 1. In cell 1 the tall left nest is about 230 px wide. Measured in
that same scale: the body is only about 130 px wide and 80 px tall (clearly SMALLER than the 230 px nest, about half of its width, as in
the attached image where the stork stands on the nest), the head and neck about 90 px tall, the folded wing about 100 px long, each open
wing about 160 px long. Do NOT
enlarge the parts to fill their cells: they will look small in their 512 px cells and that is correct.
Evenly lit parts, no highlights that would look wrong when the part rotates by 40 degrees. No text.
```

### Z35: yel değirmeni, taban + pervane (saydam, 2 hücre dolu) — PİLOT

Kullanıcı (28 Kasım 2026): "… yel değirmeninin pervanesi gibi". Kanatlar oyunda bu parçanın döndürülmesiyle çevrilir.
Ekler: `U06.png`, `www/gorsel/ulke-ES-1.webp`.
Kesim: 1 pr-ulke-ES-1-taban (en büyük kenar 256 px), 2 pr-ulke-ES-1-pervane (aynı ölçek); 3–6 boş.

```
STYLE FOR THIS SHEET: match the attached windmill object exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same
colours and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only.

Sheet Z35: LA MANCHA WINDMILLS SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2
(512 px cells). Only cells 1 and 2 are used; cells 3, 4, 5 and 6 stay completely EMPTY and transparent. No cast shadow on the ground
(the game draws it), no text, at least 40 px clear margin.
1. BASE, WITHOUT ANY SAILS: the same scene as the attached image but both windmills have NO sails and NO sail arms at all. A big
   white round tower with a dark slate conical cap on the left, a small one further back on the right; sandy path, dry yellow grass,
   grey rocks, green bushes on a small ground patch. On the front of each cap only a short wooden axle stub with a round hub is
   visible where the sails will be attached. About 430 x 410 px, centred.
2. ONE SAIL ROTOR ONLY, seen STRAIGHT FROM THE FRONT (a flat, perfectly symmetric X): four identical wooden lattice sails with pale
   cream canvas panels on four arms at exactly 90 degrees to each other, joined by a round wooden hub exactly in the CENTRE of the
   cell. Evenly lit, NO directional highlight, NO shadow, so it still looks right at
   any rotation angle. Nothing else in the cell.
SCALE IS CRITICAL: the rotor must be drawn at the same pixel scale as cell 1, where the big tower is about 190 px wide. In that scale
the arm length is only about 125 px from the hub centre (about 250 px tip to tip, a little bigger than the big tower is wide), as
small as the sails in the attached image. Do NOT enlarge the rotor to fill the cell: it will look small in the 512 px cell and that
is correct.
No text.
```

### Z36: ejder ve ara papağanı, taban + parçalar (saydam, 2 obje x 3 hücre) — PARTİ 1

Kullanıcı (28 Kasım 2026): "tüm animasyonlar mümkün olanları kodlarla sağlayalım, olmayanlarda resimlerin üzerinde oynayan kısımlarda
parça resimlerle sağlayalım". 1. satır Wawel ejderi (alev), 2. satır ara papağanı (iki kanat). Anlam: leylek pilotundaki (Z34) kalıp.
Ekler: `U06.png`, `www/gorsel/ulke-PL-1.webp`, `www/gorsel/ulke-BR-1.webp`.
Kesim: 1 pr-ulke-PL-1-taban, 2 pr-ulke-PL-1-alev, 3 boş; 4 pr-ulke-BR-1-taban, 5 pr-ulke-BR-1-kanat-kapali, 6 pr-ulke-BR-1-kanat-acik;
her satırda taban en büyük kenar 256 px, parçalar o satırın tabanıyla aynı ölçekte.

```
STYLE FOR THIS SHEET: match the two attached objects exactly (a green stone-like dragon statue on a rock, and a scarlet macaw in a jungle
tree): the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight, seen from the same high three-quarter
angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares; keep the true
proportions of the objects as you know them from the pictures.

Sheet Z36: TWO PROPS SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2 (512 px
cells). ROW 1 (cells 1-3) is the dragon, ROW 2 (cells 4-6) is the macaw. The game stacks these parts and moves them, so every part must
be a clean separate cut-out, drawn at exactly the SAME SCALE as the base of its own row, with nothing else in its cell. NO cast shadow
on the ground (the game draws it), no text. FRAMING IS CRITICAL: each base (cells 1 and 4) must fit completely inside the central
380 x 380 px of its 512 px cell, with at least 66 px of empty transparent space on EVERY side (also on the right); nothing may touch or
cross a cell border, and no cell may spill into the next one. If a drawing would be bigger, draw it smaller. Cell 3 stays completely
EMPTY and transparent.
1. DRAGON BASE, WITHOUT ANY FIRE: the same dragon statue on its rock with mossy bushes as in the first attached picture, same pose,
   same open roaring mouth, but NO flame, NO fire glow, NO smoke at all: the open mouth is simply empty (pink-orange mouth inside,
   teeth). About 290 x 340 px, centred in the cell.
2. THE FLAME ONLY: one stream of fire with a bright yellow core and orange-red edges, pointing to the LEFT, wide and rounded at its
   RIGHT end (the end that sits in the dragon's mouth, a clean round edge, this is the pivot) and tapering to a flickering tip at the
   LEFT. Flat even colours, no smoke, no sparks. Drawn straight and horizontal.
3. EMPTY.
4. MACAW BASE, WITHOUT ITS WING: the same jungle tree, toucan, branch, leaves and red heliconia flowers as in the second attached
   picture. The scarlet macaw (white face patch, big pale beak, facing LEFT) sits on the right branch with its feet and its long red
   TAIL as before, but it has NO WING of any kind: not folded, not outlined, no feather rows on its side. Its body is a smooth, plump,
   plain red bird body (head, chest, back and flank in one smooth red shape, like a bird whose wings were erased), because the wing
   is a separate part. About 340 x 330 px, centred in the cell. Everything else in the tree stays exactly as it was.
5. FOLDED WING ONLY (resting): the macaw's closed wing, as it lies along the body: red covert feathers at the top, a yellow band,
   then blue flight feathers pointing down and back. The shoulder joint is at the UPPER end of the part, a small rounded red stub.
6. OPEN WING ONLY: the same wing spread out and raised, feathers fanned like a hand: red at the shoulder, then yellow, then long blue
   flight feathers. The shoulder joint is a small rounded red stub at the LOWER LEFT end of the part; the wing fans out to the upper
   right. Nothing else attached.
SCALE IS CRITICAL: use ONE pixel scale per row, the one of the base in that row. Row 1, measured in the scale of cell 1: the dragon
statue is about 290 px wide and 340 px tall; the flame is only about 85 px long and 45 px tall (less than a fifth of the cell
width). Row 2, measured in the scale of cell 4: the whole base is about 340 px wide; the macaw's body is about 62 px wide and 100 px
tall without its tail; the folded wing is only about 65 px wide and 80 px tall; the open wing is only about 125 px long and 75 px wide.
Relative to the base of its own row: the flame is at most 30 percent of the dragon base's width; the folded wing is about 20 percent and
the open wing about 36 percent of the macaw base's width. Do NOT enlarge the parts to fill their cells: they will look small in
their 512 px cells and that is correct.
Evenly lit parts, no highlights that would look wrong when the part rotates by 30 degrees. No text.
```

### Z37: tavus ve fil, taban + parçalar (saydam, 2 obje x 3 hücre) — PARTİ 1

Kullanıcı (28 Kasım 2026): aynı karar (Z36). 1. satır Hint tavusu (kuyruk), 2. satır fil ailesi (hortum).
Ekler: `U06.png`, `www/gorsel/ulke-IN-2.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1 pr-ulke-IN-2-taban, 2 pr-ulke-IN-2-kuyruk-kapali, 3 pr-ulke-IN-2-kuyruk-acik; 4 pr-ulke-CI-2-taban, 5 pr-ulke-CI-2-hortum,
6 pr-ulke-CI-2-hortum-kalkik; her satırda taban en büyük kenar 256 px, parçalar o satırın tabanıyla aynı ölçekte.

```
STYLE FOR THIS SHEET: match the two attached objects exactly (peacocks by a lotus pond with a sandstone pavilion, and an elephant family
on grass): the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight, seen from the same high
three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares; keep the
true proportions of the objects as you know them from the pictures.

Sheet Z37: TWO PROPS SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2 (512 px
cells). ROW 1 (cells 1-3) is the peacock pond, ROW 2 (cells 4-6) is the elephant family. The game stacks these parts and moves them, so
every part must be a clean separate cut-out, drawn at exactly the SAME SCALE as the base of its own row, with nothing else in its cell.
NO cast shadow on the ground (the game draws it), no text. FRAMING IS CRITICAL: each base (cells 1 and 4) must fit completely inside the
central 380 x 380 px of its 512 px cell, with at least 66 px of empty transparent space on EVERY side (also on the right); nothing may
touch or cross a cell border, and no cell may spill into the next one. If a drawing would be bigger, draw it smaller.
1. PEACOCK POND BASE, WITHOUT THE BIG PEACOCK'S TRAIN: the same scene as the first attached picture: sandstone pavilion with the small
   peacock inside, lotus flowers, lily pads, rocks, green bushes. The big blue peacock stands on its rock at the left, same pose,
   but it has NO long train: only a short rounded rump with a small tuft where the train joins. Everything the long train used to
   cover (the pond water, a lily pad, the rocks and the left edge of the pond) is painted completely, as if the train had never been
   there. About 340 x 330 px, centred in the cell.
2. FOLDED TRAIN ONLY (resting): the big peacock's long train hanging down and back, green and blue with golden-ringed eye spots,
   gently curving, as it hangs in the first attached picture. The joint where it meets the peacock is at the UPPER RIGHT end, a small
   rounded stub.
3. OPEN FAN ONLY: the same train spread into a wide half-circle fan seen from the front, fanned feathers with many golden-ringed blue
   eye spots on green. The joint is a small rounded stub at the BOTTOM CENTRE of the fan (the pivot); the fan opens upward from it.
   Nothing else attached.
4. ELEPHANT BASE, WITHOUT THE BIG ELEPHANT'S TRUNK: the same elephant family on grass as in the second attached picture. The big
   elephant on the left keeps its face, eyes, ears and both tusks, but it has NO trunk: between the tusks its face ends in a short
   rounded nose base (a clean stub about 25 px long). Everything that the hanging trunk used to cover (its chest, legs and the grass,
   and the edge of the baby elephant) is painted completely. The baby and the second adult stay exactly as they were. About 340 x 300
   px, centred in the cell.
5. TRUNK ONLY, HANGING (resting): the big elephant's trunk as it hangs straight down in the second attached picture, wrinkled grey-brown,
   a little curled at the tip. The joint where it meets the face is at the TOP, a round stub (the pivot).
6. TRUNK ONLY, RAISED: the same trunk lifted and curled upward as if trumpeting, tip curled. The joint is a round stub at the BOTTOM
   end of the part. Nothing else attached.
SCALE IS CRITICAL: use ONE pixel scale per row, the one of the base in that row. Row 1, measured in the scale of cell 1: the whole
base is about 340 px wide; the big peacock's body is only about 40 px wide; the folded train is only about 80 px wide and 130 px tall;
the open fan is only about 175 px wide and 105 px tall. Row 2, measured in the scale of cell 4: the whole base is about 340 px wide;
the big elephant's head is about 115 px wide; the hanging trunk is only about 40 px wide and 80 px long; the raised trunk about 52 px
wide and 105 px tall. Relative to the base of its own row: the open fan is at most 50 percent of the pond base's width and the folded train about 23 percent;
the hanging trunk is about 12 percent and the raised trunk about 16 percent of the elephant base's width. Do NOT enlarge the parts to
fill their cells: they will look small in their 512 px cells and that is correct.
Evenly lit parts, no highlights that would look wrong when the part rotates by 30 degrees. No text.
```

### Z40: harita hazine sandığı, taban + kapak ve ganimet simgeleri (saydam, 6 hücre)

Kullanıcı (28 Kasım 2026): "ara ara sandıklar içinden ilave güçler kalpler vs çıksın … silahlar da çıkabilir".
Ekler: `www/gorsel/donati-sandik.webp`, `www/gorsel/donati-fici.webp`.
Kesim: 1 pr-sandik-taban, 2 pr-sandik-kapak, 3 sandik-kapali, 4 sandik-acik (1-4 aynı ölçek; taban en büyük kenar 192 px),
5 pk-esya (128 px), 6 ui-sureli (96 px).

```
STYLE FOR THIS SHEET: match the attached chest and barrel props exactly: the same cute, chunky, hand-painted 3D-cartoon look, the
same colours and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only.
The attached pictures are squashed into squares; keep the true proportions of the objects as you know them from the pictures.

Sheet Z40: a TREASURE CHEST SPLIT INTO ANIMATION PARTS plus two small icons, for a cute top-down ghost-hunting game for children.
TRANSPARENT background, grid 3 x 2 (512 px cells). The game stacks parts and rotates the lid, so every part must be a clean separate
cut-out with nothing else in its cell. NO cast shadow on the ground (the game draws it), no text, no letters, no numbers.
FRAMING IS CRITICAL: every drawing must fit completely inside the central 380 x 380 px of its 512 px cell, with at least 66 px of empty
transparent space on EVERY side (also on the right); nothing may touch or cross a cell border, and no cell may spill into the next
one. If a drawing would be bigger, draw it smaller. Cells 1-4 use ONE pixel scale: the closed chest (cell 3) is about 260 px wide.
1. CHEST BASE WITHOUT THE LID: a sturdy wooden treasure chest body with GOLD bands and gold corner caps (clearly richer than the
   attached plain chest), open at the top, a warm golden glow and a few gold coins visible inside. The back edge is a clean straight
   line where the hinges sit. About 260 px wide.
2. THE LID ONLY: the matching rounded wooden lid with gold bands and a small gold lock plate at its front edge, shown CLOSED-angle
   (as it sits on the chest). The back (hinge) edge is a clean straight line; that edge is the pivot. Same scale as cell 1: the lid is
   exactly as wide as the base in cell 1 (about 260 px) and about 100 px tall.
3. THE WHOLE CHEST CLOSED, one piece (cells 1 + 2 assembled, about 260 px wide), with a tiny sparkle on the lock.
4. THE WHOLE CHEST OPEN AND EMPTY, one piece, same scale as cell 3: lid tilted back about 100 degrees, inside dark and empty, no glow,
   no coins.
5. A small LOOT PARCEL icon: a round cloth pouch tied with a red ribbon, a small star patch on it. About 180 px.
6. A small HOURGLASS BADGE icon: a chunky golden hourglass with blue sand inside a dark round badge with a thin gold rim. About 170 px.
SCALE IS CRITICAL: cells 1-4 share one pixel scale; do NOT enlarge any drawing to fill its cell, the cells are meant to look roomy.
Evenly lit parts, no highlights that would look wrong when the lid rotates by 100 degrees. Friendly and bright, nothing scary.
```

### Z38: penguen ve flamingo, taban + parçalar (saydam, 2 obje x 3 hücre) — PARTİ 2

Kullanıcı (28 Kasım 2026): "tüm animasyonlar mümkün olanları kodlarla sağlayalım, olmayanlarda resimlerin üzerinde oynayan kısımlarda
parça resimlerle sağlayalım". Pafta eşlemesi (benzer boylar birlikte): 1. satır Afrika penguenleri (ulke-ZA-2, iki yüzgeç; resim 256 x 216),
2. satır flamingolar (ulke-KE-2, ortadakinin boyun ve başı; resim 256 x 190). Anlam: leylek pilotundaki (Z34) ve parti 1'deki (Z36/Z37) kalıp.
Ekler: `U06.png`, `www/gorsel/ulke-ZA-2.webp`, `www/gorsel/ulke-KE-2.webp`.
Kesim: 1 pr-ulke-ZA-2-taban, 2 pr-ulke-ZA-2-yuzgec-sol, 3 pr-ulke-ZA-2-yuzgec-sag; 4 pr-ulke-KE-2-taban, 5 pr-ulke-KE-2-boyun, 6 boş;
her satırda taban en büyük kenar 256 px, parçalar o satırın tabanıyla aynı ölçekte.

```
STYLE FOR THIS SHEET: match the two attached objects exactly (three African penguins on a sandy patch, and three pink flamingos in a blue
pond): the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight, seen from the same high three-quarter
angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares; keep the true
proportions of the objects as you know them from the pictures.

Sheet Z38: TWO PROPS SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2 (512 px
cells). ROW 1 (cells 1-3) is the penguins, ROW 2 (cells 4-6) is the flamingo pond. The game stacks these parts and moves them, so every
part must be a clean separate cut-out, drawn at exactly the SAME SCALE as the base of its own row, with nothing else in its cell. NO cast
shadow on the ground (the game draws it), no text. FRAMING IS CRITICAL: each base (cells 1 and 4) must fit completely inside the
central 380 x 380 px of its 512 px cell, with at least 66 px of empty transparent space on EVERY side (also on the right); nothing may
touch or cross a cell border, and no cell may spill into the next one. If a drawing would be bigger, draw it smaller. Cell 6 stays
completely EMPTY and transparent.
1. PENGUIN BASE, WITHOUT THE TALL PENGUIN'S FLIPPERS: the same scene as the first attached picture: three African penguins (pink eye
   patch, black and white) on a sandy patch with rocks and small green succulents. The tall penguin standing at the back centre keeps its
   head, beak, belly with black spots and feet, but it has NO FLIPPERS and NO ARMS at all: its torso is a smooth upright egg shape,
   the black back colour simply wraps around the sides in one continuous smooth surface from the head down to the feet, with no
   arm-shaped bulge, no lighter edge strip, no seam and no outline of a limb on either side (like a penguin whose flippers were
   erased; only the white belly with black spots, the black chest band and the feet are visible). The FRONT-LEFT penguin (the big
   one on the left) also keeps its own flippers untouched, but the tall back one must have none. Everything its flippers used to cover (the rocks, the succulents, the sand and the edge of the
   other penguins) is painted completely. The other two penguins stay exactly as they were. About 340 x 286 px, centred in the cell.
2. LEFT FLIPPER ONLY: the tall penguin's flipper on the LEFT side of the picture, as it hangs down along the body: black on the outside,
   white edge on the inside, slightly curved, rounded tip pointing down. The shoulder joint is at the TOP, a small rounded black stub
   (the pivot).
3. RIGHT FLIPPER ONLY: the flipper on the RIGHT side of the picture, the same size, as it hangs down along the body, the mirror of the
   left one, drawn on its own, not a copy pasted next to it. The shoulder joint is a small rounded black stub at the TOP. Nothing else
   attached.
4. FLAMINGO POND BASE, WITHOUT THE MIDDLE FLAMINGO'S NECK AND HEAD: the same pond as in the second attached picture: blue water with
   ripples and reflections, rocks, tall yellow-green grass tufts, acacia trees and a snowy mountain behind. The three flamingos stand in
   the water; the LEFT one bends down to drink and the TALL one on the right stand exactly as before (both unchanged). The MIDDLE flamingo keeps its pink
   body, wings, legs and reflection, but it has NO neck and NO head: its body ends at the upper left in a short rounded pink neck stub
   (about 15 px long), because the neck is a separate part. Everything the neck and head used to cover (the water, the ripples and the
   reflection behind them) is painted completely. About 340 x 252 px, centred in the cell.
5. NECK AND HEAD ONLY: the middle flamingo's pink S-curved neck with its small head, dark eye and big black-tipped pale beak pointing
   LEFT, standing upright as in the attached picture. The lower end of the neck is a rounded pink stub (the pivot).
6. EMPTY.
SCALE IS CRITICAL: use ONE pixel scale per row, the one of the base in that row. Row 1, measured in the scale of cell 1: the whole base
is about 340 px wide; the tall penguin is about 75 px wide and 130 px tall; each flipper is only about 30 px wide and 85 px long. Row 2,
measured in the scale of cell 4: the whole base is about 340 px wide; each flamingo is only about 50 px wide at the body; the neck with
the head is only about 50 px wide and 60 px tall. Relative to the base of its own row: each flipper is at most 10 percent of the penguin
base's width and 30 percent of its height; the flamingo neck is at most 16 percent of the pond base's width. Do NOT enlarge the parts to
fill their cells: they will look small in their 512 px cells and that is correct.
Evenly lit parts, no highlights that would look wrong when the part rotates by 30 degrees. No text.
```

### Z39: lemur ve kunduz, taban + parçalar (saydam, 2 obje x 3 hücre) — PARTİ 2

Kullanıcı (28 Kasım 2026): aynı karar (Z38). 1. satır halkalı kuyruklu lemurlar (ulke-MG-2, kayadaki lemurun kuyruğu; resim 256 x 233),
2. satır kunduz yuvası (ulke-CA-2, yassı kuyruk; resim 256 x 236).
Ekler: `U06.png`, `www/gorsel/ulke-MG-2.webp`, `www/gorsel/ulke-CA-2.webp`.
Kesim: 1 pr-ulke-MG-2-taban, 2 pr-ulke-MG-2-kuyruk, 3 boş; 4 pr-ulke-CA-2-taban, 5 pr-ulke-CA-2-kuyruk, 6 boş;
her satırda taban en büyük kenar 256 px, parçalar o satırın tabanıyla aynı ölçekte.

```
STYLE FOR THIS SHEET: match the two attached objects exactly (ring-tailed lemurs on mossy rocks, and a beaver on its log lodge by a
stream): the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight, seen from the same high
three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares; keep the
true proportions of the objects as you know them from the pictures.

Sheet Z39: TWO PROPS SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2 (512 px
cells). ROW 1 (cells 1-3) is the lemurs, ROW 2 (cells 4-6) is the beaver. The game stacks these parts and moves them, so every part must
be a clean separate cut-out, drawn at exactly the SAME SCALE as the base of its own row, with nothing else in its cell. NO cast shadow on
the ground (the game draws it), no text. FRAMING IS CRITICAL: each base (cells 1 and 4) must fit completely inside the central
380 x 380 px of its 512 px cell, with at least 66 px of empty transparent space on EVERY side (also on the right); nothing may touch or
cross a cell border, and no cell may spill into the next one. If a drawing would be bigger, draw it smaller. Cells 3 and 6 stay
completely EMPTY and transparent.
1. LEMUR BASE, WITHOUT THE TOP LEMUR'S TAIL: the same scene as the first attached picture: three ring-tailed lemurs, mossy grass, big
   green leaves and rocks. The lemur sitting on top of the big rock (upper right) keeps its face, ears, grey fur, hands and feet, but it
   has NO TAIL: its rump ends in a small rounded fur stub (about 12 px), because the tail is a separate part. Everything the tall
   striped tail used to cover (the green leaves, the rock and the edge of the foliage on the right) is painted completely. The other two
   lemurs keep their own tails exactly as they were. About 340 x 309 px, centred in the cell.
2. THE TAIL ONLY: one long black and white RINGED lemur tail, as the top lemur's tail curves in the attached picture: from its root it
   sweeps up and to the right in a gentle S and ends in a rounded black tip. The root end is a small rounded grey fur stub at the BOTTOM
   (the pivot). Drawn on its own.
3. EMPTY.
4. BEAVER BASE, WITHOUT ITS TAIL: the same scene as the second attached picture: the brown beaver (big white front teeth) lying on its
   log lodge, small waterfall and stream, pine trees, bushes and rocks. The beaver keeps its body, face and paws, but it has NO TAIL: its
   back end ends in a short rounded fur stub (about 14 px) on its right side. Everything the flat tail used to cover (the pine trees, the
   foliage and the logs behind it) is painted completely. About 340 x 313 px, centred in the cell.
5. THE TAIL ONLY: the beaver's flat, oval, paddle-shaped tail with the criss-cross scale pattern, chocolate brown, the long side pointing
   up and to the right. The root end is a small rounded stub at the LOWER LEFT (the pivot).
6. EMPTY.
SCALE IS CRITICAL: use ONE pixel scale per row, the one of the base in that row. Row 1, measured in the scale of cell 1: the whole base
is about 340 px wide; the top lemur's body is about 65 px wide and 100 px tall; the tail is only about 70 px wide and 145 px tall. Row 2,
measured in the scale of cell 4: the whole base is about 340 px wide; the beaver's body is about 125 px wide; the tail is only about
75 px wide and 75 px tall. Relative to the base of its own row: the lemur tail is at most 22 percent of the base's width; the beaver tail
is about 22 percent. Do NOT enlarge the parts to fill their cells: they will look small in their 512 px cells and that is correct.
Evenly lit parts, no highlights that would look wrong when the part rotates by 25 degrees. No text.
```

### Z41: zürafa ve yavru ejder, taban + parçalar (saydam, 2 obje x 3 hücre) — PARTİ 2

Kullanıcı (28 Kasım 2026): aynı karar (Z38). 1. satır zürafalar (ulke-KE-1, uzun zürafanın baş ve boynu; resim 256 x 226),
2. satır yavru ejder (tema5-obje1, iki kanat; resim 256 x 240).
Ekler: `U06.png`, `www/gorsel/ulke-KE-1.webp`, `www/gorsel/tema5-obje1.webp`.
Kesim: 1 pr-ulke-KE-1-taban, 2 pr-ulke-KE-1-bas, 3 boş; 4 pr-tema5-obje1-taban, 5 pr-tema5-obje1-kanat-sol, 6 pr-tema5-obje1-kanat-sag;
her satırda taban en büyük kenar 256 px, parçalar o satırın tabanıyla aynı ölçekte.

```
STYLE FOR THIS SHEET: match the two attached objects exactly (a giraffe and her calf under an acacia tree, and a red baby dragon sitting
on glowing lava eggs in a nest): the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight, seen from the
same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares;
keep the true proportions of the objects as you know them from the pictures.

Sheet Z41: TWO PROPS SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2 (512 px
cells). ROW 1 (cells 1-3) is the giraffes, ROW 2 (cells 4-6) is the baby dragon. The game stacks these parts and moves them, so every
part must be a clean separate cut-out, drawn at exactly the SAME SCALE as the base of its own row, with nothing else in its cell. NO cast
shadow on the ground (the game draws it), no text. FRAMING IS CRITICAL: each base (cells 1 and 4) must fit completely inside the
central 380 x 380 px of its 512 px cell, with at least 66 px of empty transparent space on EVERY side (also on the right); nothing may
touch or cross a cell border, and no cell may spill into the next one. If a drawing would be bigger, draw it smaller. Cell 3 stays
completely EMPTY and transparent.
1. GIRAFFE BASE, WITHOUT THE TALL GIRAFFE'S HEAD AND NECK: the same scene as the first attached picture: the tall giraffe on the left,
   the calf in front of her, the flat-topped acacia tree, grass, a bush and rocks. The tall giraffe keeps her patterned body, legs and
   tail, but she has NO neck and NO head: her body ends at the top of the shoulders in a short, soft, rounded hump (about 20 px, patterned
   like the body, with the start of the brown mane running over it; NOT a flat or sawn-off cut), because the neck is a separate part.
   She stands in the same three-quarter view as in the attached picture, facing right, her whole body clearly visible (shoulder to hoof
   about 125 px), just as large and plump as in the attached picture. Everything the neck and head used to cover (the acacia branches, the leaves
   and the edge of the tree crown behind them) is painted completely. The calf and everything else stay exactly as they were.
   About 340 x 300 px, centred in the cell.
2. NECK AND HEAD ONLY: the tall giraffe's long patterned neck with the brown mane down its back, her head with two small horns
   (ossicones), ears, dark eye and soft muzzle pointing to the RIGHT, as in the attached picture. The lower end of the neck is a
   rounded stub with the same pattern (the pivot). Drawn on its own, standing slightly leaning, not bent. The neck with the head is
   SHORT and sturdy, exactly as tall as the giraffe's body from shoulder to hoof in cell 1 (about 125 px), NOT longer, and the neck
   itself is chunky (about 35 px wide).
3. EMPTY.
4. BABY DRAGON BASE, WITHOUT ITS WINGS: the same scene as the second attached picture: the red baby dragon with cream belly and horns
   sitting on three glowing orange-cracked lava eggs in a straw nest, ringed by purple-grey rocks. The dragon keeps its head, horns,
   body, arms, claws and tail, but it has NO WINGS at all: its back and shoulders are smooth, with only a small rounded red stub on
   each side where a wing joins. Everything the wings used to cover (the rocks and the nest behind them) is painted completely.
   About 340 x 319 px, centred in the cell.
5. LEFT WING ONLY: the dragon's wing on the LEFT side of the picture, spread open and raised exactly as in the attached picture:
   orange membrane with red bones and darker orange edges, three finger-like ribs with a scalloped lower edge. The shoulder joint is
   a small rounded red stub at the LOWER RIGHT end of the part (the pivot); the wing fans out to the upper left.
6. RIGHT WING ONLY: the wing on the RIGHT side of the picture, the same size and the same open pose, the mirror of the left one, drawn
   on its own, not a copy pasted next to it. The shoulder joint is a small rounded red stub at the LOWER LEFT end; the wing fans out to
   the upper right. Nothing else attached.
SCALE IS CRITICAL: use ONE pixel scale per row, the one of the base in that row. Row 1, measured in the scale of cell 1: the whole base
is about 340 px wide; the tall giraffe's body is about 80 px wide; the neck with the head is only about 85 px wide and 125 px tall (a neck of 125 px is the SAME height as the body, shoulder to hoof;
   if the neck comes out taller than the body it is wrong). Row 2,
measured in the scale of cell 4: the whole base is about 340 px wide; the dragon's head is about 70 px wide; the left wing is only about
95 px wide and 85 px tall and the right wing about 80 px wide and 85 px tall. Relative to the base of its own row: the giraffe's neck is at
most 26 percent of the base's width; each dragon wing is at most 28 percent of the base's width. Do NOT enlarge the parts to fill their
cells: they will look small in their 512 px cells and that is correct.
Evenly lit parts, no highlights that would look wrong when the part rotates by 15 degrees. No text.
```

### Z45: girilebilir evler 1 — Mor Şato, Yeşil Orman, Çöl (saydam, 3 ev × taban + açık kapı)

Kullanıcı (28 Kasım 2026): "Bazı evlerin içine girilip çıkılır ev içinden bişiler bulunur" (EV-SARTNAME.md §7).
Ekler: `www/gorsel/tema1-zemin.webp`, `www/gorsel/tema2-zemin.webp`, `www/gorsel/tema3-zemin.webp`, `www/gorsel/donati-fici.webp`, `www/gorsel/ulke-RU-2.webp`.
Kesim: üst satır `pr-ev-tema1-taban`, `pr-ev-tema2-taban`, `pr-ev-tema3-taban` (en büyük kenar 256 px); alt satır `pr-ev-tema1-kapi`, `pr-ev-tema2-kapi`, `pr-ev-tema3-kapi` (her biri üstündeki tabanın ölçeğiyle).

```
STYLE FOR THIS SHEET: match the attached props exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only.

Sheet Z45: THREE SMALL ENTERABLE HOUSES, each with a separate OPEN-DOOR part, for a cute top-down ghost-hunting game for children.
TRANSPARENT background, grid 3 x 2 (512 px cells). TOP ROW = the whole house with its door CLOSED. BOTTOM ROW = ONLY the open doorway
of the house directly above it. No ground beyond a few small tufts at the foot, NO cast shadow (the game draws it), no text, no
letters, no people, at least 40 px clear margin in every cell.
Every house: ONE single small building about 300 px wide and 380 px tall, standing on a flat base line; ONE front door in the LOWER
MIDDLE of the front wall, facing the viewer, clearly visible, about 70 px wide and 110 px tall; friendly and inviting, a warm light
in one small window, nothing scary.
A (cells 1 and 4): a small STONE GUARD COTTAGE with a purple slate roof, mossy castle stones, an arched wooden door.
B (cells 2 and 5): a WOODEN FOREST HUT with a big red mushroom-cap roof, round wooden door.
C (cells 3 and 6): a small ADOBE DESERT HOUSE with a rounded dome roof, blue wooden door.
BOTTOM ROW PARTS: draw ONLY the door frame with the door leaf swung open and a dark warm interior behind it, nothing else of the
house. SAME pixel scale as the house above and at the SAME position inside the cell as the door has in the cell above (so the part
can be laid exactly over the closed door). The part's bottom edge sits on the same base line as the house.
DOOR SIZE MATCH: the dark doorway opening you see into in each part must be exactly as wide and as tall as the closed door leaf in the house above it (about 23 percent of that house's width and about 30 percent of its height), with the door leaf swung open to the SIDE of that opening, and the frame around it as thick as the frame around the closed door. Do not draw the part smaller than the door it replaces.
SCALE IS CRITICAL: do NOT enlarge the door parts to fill their cells; they will look small in their 512 px cells and that is correct.
```

### Z46: girilebilir evler 2 — Buz, Bazalt, Uzay (saydam, 3 ev × taban + açık kapı)

Kullanıcı (28 Kasım 2026): "Bazı evlerin içine girilip çıkılır ev içinden bişiler bulunur" (EV-SARTNAME.md §7).
Ekler: `www/gorsel/tema4-zemin.webp`, `www/gorsel/tema5-zemin.webp`, `www/gorsel/tema6-zemin.webp`, `www/gorsel/ulke-UA-2.webp`.
Kesim: üst satır `pr-ev-tema4-taban`, `pr-ev-tema5-taban`, `pr-ev-tema6-taban` (en büyük kenar 256 px); alt satır `pr-ev-tema4-kapi`, `pr-ev-tema5-kapi`, `pr-ev-tema6-kapi` (her biri üstündeki tabanın ölçeğiyle).

```
STYLE FOR THIS SHEET: match the attached props exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only.

Sheet Z46: THREE SMALL ENTERABLE HOUSES, each with a separate OPEN-DOOR part, for a cute top-down ghost-hunting game for children.
TRANSPARENT background, grid 3 x 2 (512 px cells). TOP ROW = the whole house with its door CLOSED. BOTTOM ROW = ONLY the open doorway
of the house directly above it. No ground beyond a few small tufts at the foot, NO cast shadow (the game draws it), no text, no
letters, no people, at least 40 px clear margin in every cell.
Every house: ONE single small building about 300 px wide and 380 px tall, standing on a flat base line; ONE front door in the LOWER
MIDDLE of the front wall, facing the viewer, clearly visible, about 70 px wide and 110 px tall; friendly and inviting, a warm light
in one small window, nothing scary.
A (cells 1 and 4): an IGLOO of snow blocks with a small wooden door and a tiny chimney.
B (cells 2 and 5): a BASALT STONE HUT with a copper roof and a heavy wooden door, dark volcanic rock.
C (cells 3 and 6): a small rounded SPACE SHELTER DOME, pale metal panels, a round hatch door, one antenna.
BOTTOM ROW PARTS: draw ONLY the door frame with the door leaf swung open and a dark warm interior behind it, nothing else of the
house. SAME pixel scale as the house above and at the SAME position inside the cell as the door has in the cell above (so the part
can be laid exactly over the closed door). The part's bottom edge sits on the same base line as the house.
DOOR SIZE MATCH: the dark doorway opening you see into in each part must be exactly as wide and as tall as the closed door leaf in the house above it (about 23 percent of that house's width and about 30 percent of its height), with the door leaf swung open to the SIDE of that opening, and the frame around it as thick as the frame around the closed door. Do not draw the part smaller than the door it replaces.
SCALE IS CRITICAL: do NOT enlarge the door parts to fill their cells; they will look small in their 512 px cells and that is correct.
```

### Z47: girilebilir evler 3 — Köy, Taş, Kerpiç (saydam, 3 ev × taban + açık kapı)

Kullanıcı (28 Kasım 2026): "Bazı evlerin içine girilip çıkılır ev içinden bişiler bulunur" (EV-SARTNAME.md §7).
Ekler: `www/gorsel/aile-K-zemin.webp`, `www/gorsel/aile-KS-zemin.webp`, `www/gorsel/aile-KP-zemin.webp`, `www/gorsel/ulke-DE-2.webp`, `www/gorsel/ulke-MA-1.webp`.
Kesim: üst satır `pr-ev-K-taban`, `pr-ev-KS-taban`, `pr-ev-KP-taban` (en büyük kenar 256 px); alt satır `pr-ev-K-kapi`, `pr-ev-KS-kapi`, `pr-ev-KP-kapi` (her biri üstündeki tabanın ölçeğiyle).

```
STYLE FOR THIS SHEET: match the attached props exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only.

Sheet Z47: THREE SMALL ENTERABLE HOUSES, each with a separate OPEN-DOOR part, for a cute top-down ghost-hunting game for children.
TRANSPARENT background, grid 3 x 2 (512 px cells). TOP ROW = the whole house with its door CLOSED. BOTTOM ROW = ONLY the open doorway
of the house directly above it. No ground beyond a few small tufts at the foot, NO cast shadow (the game draws it), no text, no
letters, no people, at least 40 px clear margin in every cell.
Every house: ONE single small building about 300 px wide and 380 px tall, standing on a flat base line; ONE front door in the LOWER
MIDDLE of the front wall, facing the viewer, clearly visible, about 70 px wide and 110 px tall; friendly and inviting, a warm light
in one small window, nothing scary.
A (cells 1 and 4): a WHITEWASHED VILLAGE COTTAGE with a red tiled roof and a green wooden door.
B (cells 2 and 5): a FLAT-ROOFED STONE HOUSE of grey-brown hillside stones, wooden door.
C (cells 3 and 6): a FLAT-ROOFED ADOBE HOUSE with wooden roof beams sticking out, carved wooden door.
BOTTOM ROW PARTS: draw ONLY the door frame with the door leaf swung open and a dark warm interior behind it, nothing else of the
house. SAME pixel scale as the house above and at the SAME position inside the cell as the door has in the cell above (so the part
can be laid exactly over the closed door). The part's bottom edge sits on the same base line as the house.
DOOR SIZE MATCH: the dark doorway opening you see into in each part must be exactly as wide and as tall as the closed door leaf in the house above it (about 23 percent of that house's width and about 30 percent of its height), with the door leaf swung open to the SIDE of that opening, and the frame around it as thick as the frame around the closed door. Do not draw the part smaller than the door it replaces.
SCALE IS CRITICAL: do NOT enlarge the door parts to fill their cells; they will look small in their 512 px cells and that is correct.
```

### Z48: girilebilir evler 4 — Kil kulübe, Yurt, Bambu (saydam, 3 ev × taban + açık kapı)

Kullanıcı (28 Kasım 2026): "Bazı evlerin içine girilip çıkılır ev içinden bişiler bulunur" (EV-SARTNAME.md §7).
Ekler: `www/gorsel/aile-SH-zemin.webp`, `www/gorsel/aile-SV-zemin.webp`, `www/gorsel/aile-GA-zemin.webp`, `www/gorsel/ulke-IQ-1.webp`.
Kesim: üst satır `pr-ev-SH-taban`, `pr-ev-SV-taban`, `pr-ev-GA-taban` (en büyük kenar 256 px); alt satır `pr-ev-SH-kapi`, `pr-ev-SV-kapi`, `pr-ev-GA-kapi` (her biri üstündeki tabanın ölçeğiyle).

```
STYLE FOR THIS SHEET: match the attached props exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only.

Sheet Z48: THREE SMALL ENTERABLE HOUSES, each with a separate OPEN-DOOR part, for a cute top-down ghost-hunting game for children.
TRANSPARENT background, grid 3 x 2 (512 px cells). TOP ROW = the whole house with its door CLOSED. BOTTOM ROW = ONLY the open doorway
of the house directly above it. No ground beyond a few small tufts at the foot, NO cast shadow (the game draws it), no text, no
letters, no people, at least 40 px clear margin in every cell.
Every house: ONE single small building about 300 px wide and 380 px tall, standing on a flat base line; ONE front door in the LOWER
MIDDLE of the front wall, facing the viewer, clearly visible, about 70 px wide and 110 px tall; friendly and inviting, a warm light
in one small window, nothing scary.
A (cells 1 and 4): a ROUND MUD HUT with a conical thatched roof, low wooden door.
B (cells 2 and 5): a ROUND FELT TENT (yurt) with a painted wooden door.
C (cells 3 and 6): a BAMBOO HOUSE with a palm-leaf roof, standing directly on the ground, bamboo door.
BOTTOM ROW PARTS: draw ONLY the door frame with the door leaf swung open and a dark warm interior behind it, nothing else of the
house. SAME pixel scale as the house above and at the SAME position inside the cell as the door has in the cell above (so the part
can be laid exactly over the closed door). The part's bottom edge sits on the same base line as the house.
DOOR SIZE MATCH: the dark doorway opening you see into in each part must be exactly as wide and as tall as the closed door leaf in the house above it (about 23 percent of that house's width and about 30 percent of its height), with the door leaf swung open to the SIDE of that opening, and the frame around it as thick as the frame around the closed door. Do not draw the part smaller than the door it replaces.
SCALE IS CRITICAL: do NOT enlarge the door parts to fill their cells; they will look small in their 512 px cells and that is correct.
```

### Z49: girilebilir evler 5 — Çiftlik, Dağ evi, Kütük (saydam, 3 ev × taban + açık kapı)

Kullanıcı (28 Kasım 2026): "Bazı evlerin içine girilip çıkılır ev içinden bişiler bulunur" (EV-SARTNAME.md §7).
Ekler: `www/gorsel/aile-GDA-zemin.webp`, `www/gorsel/aile-DA-zemin.webp`, `www/gorsel/aile-KA-zemin.webp`, `www/gorsel/ulke-KR-1.webp`.
Kesim: üst satır `pr-ev-GDA-taban`, `pr-ev-DA-taban`, `pr-ev-KA-taban` (en büyük kenar 256 px); alt satır `pr-ev-GDA-kapi`, `pr-ev-DA-kapi`, `pr-ev-KA-kapi` (her biri üstündeki tabanın ölçeğiyle).

```
STYLE FOR THIS SHEET: match the attached props exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only.

Sheet Z49: THREE SMALL ENTERABLE HOUSES, each with a separate OPEN-DOOR part, for a cute top-down ghost-hunting game for children.
TRANSPARENT background, grid 3 x 2 (512 px cells). TOP ROW = the whole house with its door CLOSED. BOTTOM ROW = ONLY the open doorway
of the house directly above it. No ground beyond a few small tufts at the foot, NO cast shadow (the game draws it), no text, no
letters, no people, at least 40 px clear margin in every cell.
Every house: ONE single small building about 300 px wide and 380 px tall, standing on a flat base line; ONE front door in the LOWER
MIDDLE of the front wall, facing the viewer, clearly visible, about 70 px wide and 110 px tall; friendly and inviting, a warm light
in one small window, nothing scary.
A (cells 1 and 4): a WOODEN FARMHOUSE with a curved tiled roof, sliding wooden door.
B (cells 2 and 5): a STONE-AND-TIMBER MOUNTAIN CHALET with wide eaves, wooden door.
C (cells 3 and 6): a LOG CABIN with a grass roof, plank door.
BOTTOM ROW PARTS: draw ONLY the door frame with the door leaf swung open and a dark warm interior behind it, nothing else of the
house. SAME pixel scale as the house above and at the SAME position inside the cell as the door has in the cell above (so the part
can be laid exactly over the closed door). The part's bottom edge sits on the same base line as the house.
DOOR SIZE MATCH: the dark doorway opening you see into in each part must be exactly as wide and as tall as the closed door leaf in the house above it (about 23 percent of that house's width and about 30 percent of its height), with the door leaf swung open to the SIDE of that opening, and the frame around it as thick as the frame around the closed door. Do not draw the part smaller than the door it replaces.
SCALE IS CRITICAL: do NOT enlarge the door parts to fill their cells; they will look small in their 512 px cells and that is correct.
```

### Z50: girilebilir evler 6 — Renkli ahşap ev + arama simgesi (saydam, 1 ev × taban + açık kapı, 1 simge)

Kullanıcı (28 Kasım 2026): "Bazı evlerin içine girilip çıkılır ev içinden bişiler bulunur" (EV-SARTNAME.md §7).
Ekler: `www/gorsel/aile-LA-zemin.webp`, `www/gorsel/ulke-CO-2.webp`.
Kesim: 1 pr-ev-LA-taban (en büyük kenar 256 px), 4 pr-ev-LA-kapi (tabanın ölçeğiyle), 2 ui-ev-ara (en büyük kenar 96 px); 3, 5, 6 boş.

```
STYLE FOR THIS SHEET: match the attached props exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only.

Sheet Z50: ONE SMALL ENTERABLE HOUSE with a separate OPEN-DOOR part, plus one small ICON, for a cute top-down ghost-hunting game for children.
TRANSPARENT background, grid 3 x 2 (512 px cells). CELL 1 = the whole house with its door CLOSED. CELL 4 = ONLY the open doorway of the house in cell 1. CELL 2 = the icon. CELLS 3, 5 and 6 stay completely EMPTY and transparent. No ground beyond a few small tufts at the foot, NO cast shadow (the game draws it), no text, no letters, no people, at least 40 px clear margin in every cell.
The house: ONE single small building about 300 px wide and 380 px tall, standing on a flat base line; ONE front door in the LOWER MIDDLE of the front wall, facing the viewer, clearly visible, about 70 px wide and 110 px tall; friendly and inviting, a warm light in one small window, nothing scary.
A (cells 1 and 4): a COLOURFUL WOODEN HOUSE with a corrugated roof and a small porch, wooden door.
B (cell 2): an ICON, not a house: a small house with a magnifying glass over it inside a dark round badge with a thin gold rim, about 220 px.
C (cells 3, 5, 6): EMPTY.
CELL 4 PART: draw ONLY the door frame with the door leaf swung open and a dark warm interior behind it, nothing else of the house. SAME pixel scale as the house in cell 1 and at the SAME position inside the cell as the door has in cell 1 (so the part can be laid exactly over the closed door). The part's bottom edge sits on the same base line as the house.
DOOR SIZE MATCH: the dark doorway opening you see into in the part must be exactly as wide and as tall as the closed door leaf in the house in cell 1 (about 23 percent of that house's width and about 30 percent of its height), with the door leaf swung open to the SIDE of that opening, and the frame around it as thick as the frame around the closed door. Do not draw the part smaller than the door it replaces.
SCALE IS CRITICAL: do NOT enlarge the door part to fill its cell; it will look small in its 512 px cell and that is correct.
```

### Z42: panda ve lama, taban + parçalar (saydam, 2 obje x 3 hücre) — PARTİ 3

Kullanıcı (28 Kasım 2026): aynı karar (Z36). 1. satır pandalar (ulke-CN-1, bambu tutan kol), 2. satır lamalar (ulke-PE-2, büyük lamanın bir kulağı).
Ekler: `U06.png`, `www/gorsel/ulke-CN-1.webp`, `www/gorsel/ulke-PE-2.webp`.
Kesim: 1 pr-ulke-CN-1-taban, 2 pr-ulke-CN-1-kol, 3 boş; 4 pr-ulke-PE-2-taban, 5 pr-ulke-PE-2-kulak, 6 boş;
her satırda taban en büyük kenar 256 px, parçalar o satırın tabanıyla aynı ölçekte.

```
STYLE FOR THIS SHEET: match the two attached objects exactly (a panda with her cub among bamboo, and two llamas with colourful
blankets on grass): the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight, seen from the same high
three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares; keep the
true proportions of the objects as you know them from the pictures.

Sheet Z42: TWO PROPS SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2 (512 px
cells). ROW 1 (cells 1-3) is the pandas, ROW 2 (cells 4-6) is the llamas. The game stacks these parts and moves them, so every part
must be a clean separate cut-out, drawn at exactly the SAME SCALE as the base of its own row, with nothing else in its cell. NO cast
shadow on the ground (the game draws it), no text. FRAMING IS CRITICAL: each base (cells 1 and 4) must fit completely inside the
central 380 x 380 px of its 512 px cell, with at least 66 px of empty transparent space on EVERY side (also on the right); nothing may
touch or cross a cell border, and no cell may spill into the next one. If a drawing would be bigger, draw it smaller. Cells 3 and 6
stay completely EMPTY and transparent.
1. PANDA BASE, WITHOUT THE MOTHER'S EATING ARM: the same scene as the first attached picture: the big panda sitting among the bamboo,
   the sleeping cub in front, rocks, grass. The big panda keeps her head, body, legs and her other arm, but her RIGHT arm (on the
   right side of the picture, the one that holds the bamboo stalk to her mouth) is missing together with the bamboo stalk and the
   leaves it held: her shoulder there is a smooth, rounded black fur shoulder (NOT a sawn-off cut) and her mouth is a plain happy
   smile with no food. Everything the arm and the stalk used to cover (her white chest, belly and the bamboo behind) is painted
   completely. The cub and everything else stay exactly as they were. About 340 x 310 px, centred in the cell.
2. ARM WITH BAMBOO ONLY: that arm, plump black fur, with its paw gripping a short green bamboo stalk that has two fresh leaves
   on it, held up in front of the mouth exactly as in the first attached picture. The shoulder end is a rounded black stub at the
   LOWER RIGHT end of the part (the pivot). Nothing else attached.
3. EMPTY.
4. LLAMA BASE, WITHOUT ONE EAR: the same scene as the second attached picture: the tall cream llama with the colourful blanket and
   tassels, the smaller tan llama beside her, grass, small rocks. The tall llama keeps everything, including her LEFT ear (the one
   on the left of the picture) but her RIGHT ear (the one on the right of the picture, pink inside) is missing: where it sat the
   head is a smooth, fluffy cream crown of fur, as if she had no right ear at all. The small llama stays exactly as it was with
   both ears. About 340 x 300 px, centred in the cell.
5. EAR ONLY: the tall llama's right ear alone: a long, upright, soft cream ear, pink inside, the lower end a small rounded fluffy
   stub (the pivot). Drawn straight and upright, in the same pose it has in the second attached picture.
6. EMPTY.
SCALE IS CRITICAL: use ONE pixel scale per row, the one of the base in that row. Row 1, measured in the scale of cell 1: the whole
base is about 340 px wide; the big panda's head is about 85 px wide; the arm with the bamboo is only about 70 px wide and 85 px tall.
Row 2, measured in the scale of cell 4: the whole base is about 340 px wide; the tall llama's head is about 55 px wide; the ear is
only about 20 px wide and 55 px tall. Relative to the base of its own row: the panda's arm is at most 22 percent of the base's width;
the llama's ear is at most 8 percent of the base's width. Do NOT enlarge the parts to fill their cells: they will look tiny in their
512 px cells and that is correct. THE BASE MUST NOT CONTAIN A COPY OF THE PART: the arm and the ear appear ONLY in their own cells,
never also painted on the base.
Evenly lit parts, no highlights that would look wrong when the part rotates by 50 degrees. No text.
```

### Z43: aksolotl ve kaplan, taban + parçalar (saydam, 2 obje x 3 hücre) — PARTİ 3

Kullanıcı (28 Kasım 2026): aynı karar (Z36). 1. satır aksolotl (ulke-MX-2, iki solungaç demeti), 2. satır kaplan (ulke-BD-2, kuyruk).
Ekler: `U06.png`, `www/gorsel/ulke-MX-2.webp`, `www/gorsel/ulke-BD-2.webp`.
Kesim: 1 pr-ulke-MX-2-taban, 2 pr-ulke-MX-2-solungac-sol, 3 pr-ulke-MX-2-solungac-sag; 4 pr-ulke-BD-2-taban, 5 pr-ulke-BD-2-kuyruk, 6 boş;
her satırda taban en büyük kenar 256 px, parçalar o satırın tabanıyla aynı ölçekte.

```
STYLE FOR THIS SHEET: match the two attached objects exactly (a pink axolotl in a pond with lily pads, and a tiger among mangrove
roots): the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight, seen from the same high
three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares; keep the
true proportions of the objects as you know them from the pictures.

Sheet Z43: TWO PROPS SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2 (512 px
cells). ROW 1 (cells 1-3) is the axolotl pond, ROW 2 (cells 4-6) is the tiger. The game stacks these parts and moves them, so every
part must be a clean separate cut-out, drawn at exactly the SAME SCALE as the base of its own row, with nothing else in its cell. NO
cast shadow on the ground (the game draws it), no text. FRAMING IS CRITICAL: each base (cells 1 and 4) must fit completely inside the
central 380 x 380 px of its 512 px cell, with at least 66 px of empty transparent space on EVERY side (also on the right); nothing may
touch or cross a cell border, and no cell may spill into the next one. If a drawing would be bigger, draw it smaller. Cell 6 stays
completely EMPTY and transparent.
1. AXOLOTL BASE, WITHOUT ITS GILLS: the same scene as the first attached picture: the pink axolotl with its happy face, body, tail and
   little legs floating in the turquoise pond with lily pads, a lotus flower, rocks and leaves. The axolotl has NO feathery gills at
   all: its head is a smooth round pink head with only a small rounded pink bump on each side where the gill bunches grow. The pond
   water and the rocks that the gills used to cover are painted completely. About 340 x 305 px, centred in the cell.
2. LEFT GILL BUNCH ONLY: the three feathery pink-red gill stalks from the left side of the axolotl's head, fanned out to the upper
   LEFT, as in the attached picture. The joint is a small rounded pink stub at the LOWER RIGHT end of the part (the pivot).
3. RIGHT GILL BUNCH ONLY: the three feathery gill stalks of the right side, fanned out to the upper RIGHT, the mirror of the left bunch
   but drawn on its own. The joint is a small rounded pink stub at the LOWER LEFT end of the part (the pivot).
4. TIGER BASE, WITHOUT ITS TAIL: the same scene as the second attached picture: the orange striped tiger standing on a root ledge
   among the mangrove trees, leaf bushes and shallow water with lily pads. The tiger keeps everything, but it has NO tail: its rump
   is smooth and rounded, with only a small rounded orange stub where the tail would join. Everything the tail used to cover (the
   mangrove roots, the water and the leaves) is painted completely. About 340 x 320 px, centred in the cell.
5. TAIL ONLY: the tiger's long orange tail with black stripes and a black tip, hanging down and curving slightly, exactly as in the
   second attached picture. The joint is a small rounded orange stub at the TOP end of the part (the pivot).
6. EMPTY.
SCALE IS CRITICAL: use ONE pixel scale per row, the one of the base in that row. Row 1, measured in the scale of cell 1: the whole base
is about 340 px wide; the axolotl's head is about 85 px wide; each gill bunch is only about 50 px wide and 60 px tall. Row 2, measured
in the scale of cell 4: the whole base is about 340 px wide; the tiger's body is about 95 px long; the tail is only about 28 px wide
and 85 px long. Relative to the base of its own row: each gill bunch is at most 16 percent of the base's width; the tail is at most 9
percent of the base's width. Do NOT enlarge the parts to fill their cells: they will look small in their 512 px cells and that is
correct. THE BASE MUST NOT CONTAIN A COPY OF THE PART: the gills and the tail appear ONLY in their own cells, never also painted on
the base.
Evenly lit parts, no highlights that would look wrong when the part rotates by 25 degrees. No text.
```

### Z44: Komodo ve gelada, taban + parçalar (saydam, 2 obje x 3 hücre) — PARTİ 3

Kullanıcı (28 Kasım 2026): aynı karar (Z36). 1. satır Komodo (ulke-ID-1, büyük kertenkelenin dili), 2. satır geladalar (ulke-ET-2, büyük geladanın kolu).
Ekler: `U06.png`, `www/gorsel/ulke-ID-1.webp`, `www/gorsel/ulke-ET-2.webp`.
Kesim: 1 pr-ulke-ID-1-taban, 2 pr-ulke-ID-1-dil, 3 boş; 4 pr-ulke-ET-2-taban, 5 pr-ulke-ET-2-kol, 6 boş;
her satırda taban en büyük kenar 256 px, parçalar o satırın tabanıyla aynı ölçekte.

```
STYLE FOR THIS SHEET: match the two attached objects exactly (two Komodo dragons on a rock with green bushes, and a gelada baboon
family with big golden manes among rocks): the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight,
seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed
into squares; keep the true proportions of the objects as you know them from the pictures.

Sheet Z44: TWO PROPS SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game. The PNG must have a REAL ALPHA CHANNEL: every
background pixel fully TRANSPARENT (alpha 0), never white, never grey, no checkerboard, no haze, no soft glow around the props. TRANSPARENT
background, grid 3 x 2 (512 px
cells). ROW 1 (cells 1-3) is the Komodo dragons, ROW 2 (cells 4-6) is the gelada family. The game stacks these parts and moves them, so
every part must be a clean separate cut-out, drawn at exactly the SAME SCALE as the base of its own row, with nothing else in its
cell. NO cast shadow on the ground (the game draws it), no text. FRAMING IS CRITICAL: each base (cells 1 and 4) must fit completely
inside the central 380 x 380 px of its 512 px cell, with at least 66 px of empty transparent space on EVERY side (also on the right);
nothing may touch or cross a cell border, and no cell may spill into the next one. If a drawing would be bigger, draw it smaller.
Cells 3 and 6 stay completely EMPTY and transparent.
1. KOMODO BASE, WITHOUT THE BIG DRAGON'S TONGUE: the same scene as the first attached picture: the big Komodo dragon on the rock, the
   smaller one in front, bushes. The big dragon keeps everything, but its mouth is closed in a calm smile and NO tongue is visible:
   a clean closed mouth line only. The small dragon keeps its own tongue exactly as in the attached picture. About 340 x 280 px,
   centred in the cell.
2. TONGUE ONLY: the big dragon's long forked red-pink tongue, pointing to the RIGHT and slightly down, straight. The root end at the
   LEFT is a small rounded stub (the pivot), the forked tip is at the RIGHT. Same pink-red colour as in the attached picture.
3. EMPTY.
4. GELADA BASE, WITHOUT THE BIG GELADA'S LEFT ARM: the same scene as the second attached picture: the big gelada with the golden mane
   and red chest patch, the two young ones, rocks, bushes and grass. The big gelada keeps everything, but his LEFT arm (on the left
   side of the picture, the one that hangs down along his chest) is missing: his shoulder there is smooth, rounded brown fur (NOT a
   sawn-off cut), and the fur of his chest and belly that the arm covered is painted completely. The two young ones stay exactly as
   they were. About 340 x 315 px, centred in the cell.
5. ARM WITH GRASS ONLY: that arm: furry brown, the dark hand holding a small tuft of green grass, hanging down along the body as it
   hangs in the second attached picture. The shoulder end is a rounded furry stub at the TOP of the part (the pivot).
6. EMPTY.
SCALE IS CRITICAL: use ONE pixel scale per row, the one of the base in that row. Row 1, measured in the scale of cell 1: the whole
base is about 340 px wide; the big dragon's head is about 90 px wide; the tongue is only about 50 px long and 14 px tall. Row 2,
measured in the scale of cell 4: the whole base is about 340 px wide; the big gelada's head with mane is about 110 px wide; the arm
with the grass is only about 55 px wide and 105 px tall. Relative to the base of its own row: the tongue is at most 16 percent of the
base's width; the arm is at most 31 percent of the base's width. Do NOT enlarge the parts to fill their cells: they will look small in
their 512 px cells and that is correct. THE BASE MUST NOT CONTAIN A COPY OF THE PART: the tongue and the arm appear ONLY in their own
cells, never also painted on the base.
Evenly lit parts, no highlights that would look wrong when the part rotates by 40 degrees. No text.
```

### Z52: deve başı + hortumsuz fil tabanı (saydam, 2 satır) — PARTİ 3

Kullanıcı (28 Kasım 2026): aynı karar (Z36). 1. satır develer (ulke-SD-2, öndeki devenin başı); 2. satır YALNIZ fil tabanı (ulke-CI-2): bugünkü
tabanda iki hortum pişikti, parça üçüncü gibi duruyordu; yeni tabanda hortum HİÇ yok (hortumsuz çizilmiş yüz). Hortum parçaları yeniden üretilmez.
Ekler: `U06.png`, `www/gorsel/ulke-SD-2.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1 pr-ulke-SD-2-taban, 2 pr-ulke-SD-2-bas, 3 boş; 4 pr-ulke-CI-2-taban (aynı adla, var olanın yerine), 5-6 boş;
her satırda taban en büyük kenar 256 px.

```
STYLE FOR THIS SHEET: match the two attached objects exactly (camels in a desert market with striped tents, and an elephant family on
grass): the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight, seen from the same high
three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares; keep the
true proportions of the objects as you know them from the pictures.

Sheet Z52: TWO PROPS FOR A cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2 (512 px cells). ROW 1 (cells 1-3)
is the camel market split into animation parts, ROW 2 (cells 4-6) is ONLY the elephant scene without any trunk. The game stacks these
parts and moves them, so every part must be a clean separate cut-out, drawn at exactly the SAME SCALE as the base of its own row, with
nothing else in its cell. NO cast shadow on the ground (the game draws it), no text. FRAMING IS CRITICAL: each base (cells 1 and 4)
must fit completely inside the central 380 x 380 px of its 512 px cell, with at least 66 px of empty transparent space on EVERY side
(also on the right); nothing may touch or cross a cell border, and no cell may spill into the next one. If a drawing would be bigger,
draw it smaller. Cells 3, 5 and 6 stay completely EMPTY and transparent.
1. CAMEL MARKET BASE, WITHOUT ONE CAMEL'S HEAD: the same scene as the first attached picture: the striped tents, the three camels with
   their colourful blankets, the baskets and sacks, the sand. The camel resting in the FRONT CENTRE (kneeling, purple blanket, the one
   whose head is near the middle of the picture) keeps its body, hump, blanket and the lower part of its neck, but has NO head: the
   neck ends in a smooth, rounded, tan stub where the head joins (NOT a sawn-off cut). What the head used to cover (the sand, the
   baskets and the camel behind) is painted completely. The other two camels keep their heads. About 340 x 310 px, centred in the cell.
2. HEAD ONLY: that camel's head with its soft muzzle, small ears, big dark eyes with long lashes and the red-orange bridle, in the
   same pose as in the attached picture, mouth closed. The lower end is a rounded tan stub where the neck joins (the pivot).
3. EMPTY.
4. ELEPHANT BASE, WITH NO TRUNK AT ALL: the same elephant family on grass as in the second attached picture, same frame, same size
   and same ground line, but the big elephant on the left is drawn as an elephant WITHOUT A TRUNK: its face is a complete, smooth,
   closed face, with big ears, eyes, both tusks, and a short rounded grey muzzle with two tiny nostril dots and a small mouth below
   the tusks. NOTHING hangs down from the face: no trunk, no trunk stump, no trunk shadow, no sawn-off cut. The chest, front legs and
   grass that the hanging trunk used to cover are painted completely. The baby elephant and the second adult stay exactly as in the
   attached picture, including the baby's own small trunk. About 340 x 300 px, centred in the cell.
5. EMPTY.
6. EMPTY.
SCALE IS CRITICAL: use ONE pixel scale per row. Row 1, measured in the scale of cell 1: the whole base is about 340 px wide; the
camel's head is only about 45 px wide and 60 px tall. Row 2, measured in the scale of cell 4: the whole base is about 340 px wide; the
big elephant's head is about 115 px wide. Relative to the base of its own row: the camel's head is at most 14 percent of the base's
width. Do NOT enlarge the head to fill its cell: it will look small in its 512 px cell and that is correct. THE BASE MUST NOT CONTAIN A
COPY OF THE PART: the camel's head appears ONLY in cell 2, never also painted on the base.
Evenly lit parts, no highlights that would look wrong when the part rotates by 8 degrees. No text.
```

### F01: derede sıçrayan 6 balık türü (saydam, 6 hücre, her hücrede tek balık) — BLK2

Kullanıcı (29 Kasım 2026): "balıkları çeşitlendirelim neden aynı balık zıplasın ayrıca balıklar küçük olsun aşırı büyük olmuş".
Oyun balığı kodla sıçratır (yay, dönüş, halka, damla); resim yalnız tek bir balıktır. Ekler: `www/gorsel/an-balik-1.webp`, `www/gorsel/ulke-ZA-2.webp`.
Kesim: 1-6 balik-tur-1 … balik-tur-6 (hepsi ortak ölçek: en uzun balığa göre en büyük kenar 96 px).

```
STYLE FOR THIS SHEET: match the attached fish picture and the attached prop exactly: the same cute, chunky, hand-painted 3D-cartoon
look, the same colours and outline weight, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed
into squares; keep the true proportions of the objects as you know them from the pictures.

Sheet F01: SIX DIFFERENT SMALL CUTE FISH for a cute ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells).
Every cell holds exactly ONE fish, nothing else: seen from the SIDE, in a gentle leaping pose (body slightly curved like a banana,
tail a little lower than the head), the NOSE POINTS TO THE RIGHT. NO water, NO foam, NO splash, NO drops, NO ripples, NO cast shadow,
NO text, no letters, no numbers. Each fish is a clean separate cut-out.
FRAMING IS CRITICAL: every fish must fit completely inside the central 380 x 380 px of its 512 px cell, with at least 66 px of empty
transparent space on EVERY side (also on the right); nothing may touch or cross a cell border. If a drawing would be bigger, draw it
smaller. The fish are different species and must be easy to tell apart at a glance, by colour and by shape:
1. ORANGE CARP: chubby round orange-gold body, big soft fins, small whiskers.
2. RAINBOW TROUT: slim silver-green body with a pink-red stripe along the side and tiny dark spots.
3. YELLOW-AND-BLACK STRIPED FISH: deep flat body with bold vertical black and yellow bands, tall pointed dorsal fin.
4. BLUE-AND-SILVER FISH: sleek torpedo body, deep blue back fading to a shiny silver belly, forked tail.
5. PINK SALMON: plump pink-coral body, lighter pink belly, slightly hooked jaw, rounded tail.
6. GREEN SPOTTED FISH: olive-green body with many round darker green spots, light yellow belly, wide fan tail.
SCALE IS CRITICAL: same size for all fish: each fish is about 300 px long (nose to tail tip) in its cell, the chubby ones a little
shorter. Do NOT enlarge any drawing to fill its cell: the cells are meant to look roomy. Friendly and bright, nothing scary, big
shiny eyes. Evenly lit, no text.
```

### S01: küçük ahşap ve büyük altın sandık, taban + kapak + açık (saydam, 6 hücre) — SND3

Kullanıcı (29 Kasım 2026): "sandıklar çeşit çeşit irili ufaklı olsun". `orta` türü Z40 görselidir (değişmez).
Ekler: `www/gorsel/pr-sandik-taban.webp`, `www/gorsel/pr-sandik-kapak.webp`, `www/gorsel/sandik-acik.webp`.
Kesim: üst satır `pr-sandik-kucuk-taban`, `pr-sandik-kucuk-kapak`, `sandik-kucuk-acik` (taban en büyük kenar 160 px); alt satır
`pr-sandik-buyuk-taban`, `pr-sandik-buyuk-kapak`, `sandik-buyuk-acik` (taban en büyük kenar 256 px); her satır kendi tabanının ölçeğiyle.

```
STYLE FOR THIS SHEET: match the attached treasure chest parts exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same
outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only.

Sheet S01: TWO TREASURE CHESTS SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game for children. TRANSPARENT background,
grid 3 x 2 (512 px cells). Each ROW is one chest: cell 1 = BASE WITHOUT LID, cell 2 = THE LID ONLY, cell 3 = THE WHOLE CHEST OPEN AND
EMPTY in one piece. The game stacks the lid on the base and rotates it, so every part is a clean separate cut-out with nothing else
in its cell. NO cast shadow on the ground, no text, no letters, no numbers, at least 40 px clear margin in every cell. Within a row
all three cells use ONE pixel scale and the same base line.
TOP ROW, SMALL PLAIN CHEST (about 220 px wide): a humble little wooden box chest, pale planks, rope handles, one simple iron latch,
NO gold. Base: open at the top, dark inside, the back edge a clean straight hinge line. Lid: flat-topped wooden lid, same scale and
place as it sits on the base, back edge straight (that edge is the pivot). Open: lid tilted back about 100 degrees, empty inside.
BOTTOM ROW, BIG GOLDEN CHEST (about 300 px wide): a large rich chest plated in polished gold with dark wood panels, big gold corner
caps and a heavy gold lock plate. Base: open at the top, a warm golden glow and coins visible inside. Lid: tall rounded gold lid with
bands, same scale and place as on the base, back edge straight. Open: lid tilted back about 100 degrees, inside dark and empty.
FRAMING IS CRITICAL: every part, and each OPEN chest together with its raised lid, must fit completely inside the central 420 x 420 px
of its own 512 px cell, with at least 46 px of empty transparent space on EVERY side. Nothing may touch or cross a cell border: the
raised lid of the open chest in the bottom row must NOT reach up into the cell above it. If the open chest is too tall, draw the
whole row smaller.
SCALE IS CRITICAL: do NOT enlarge lids to fill their cells. Evenly lit parts, no highlights that look wrong when the lid rotates.
```

### S02: mücevherli sandık ve iki ganimet simgesi (saydam, 5 hücre dolu) — SND3

Ekler: `www/gorsel/pr-sandik-taban.webp`, `www/gorsel/pr-sandik-kapak.webp`, `www/gorsel/sandik-acik.webp`, `gorsel/hamzemin/S01.png`.
Kesim: üst satır `pr-sandik-mucevher-taban`, `pr-sandik-mucevher-kapak`, `sandik-mucevher-acik` (taban en büyük kenar 288 px); alt
satır `pk-kese` (128 px), `pk-kostum` (128 px), 6. hücre boş.

```
STYLE FOR THIS SHEET: same as S01 (match the attached chest parts; cute, chunky, hand-painted 3D-cartoon, light from the UPPER LEFT).

Sheet S02: ONE JEWELLED TREASURE CHEST SPLIT INTO PARTS plus two small loot icons. TRANSPARENT background, grid 3 x 2 (512 px cells).
NO cast shadow, no text, no letters, no numbers, at least 40 px clear margin in every cell.
TOP ROW, JEWELLED CHEST (about 400 px wide, one pixel scale, same base line): a magnificent chest of deep blue-purple enamel with
gold filigree, set with big round rubies, emeralds and sapphires, a crystal lock. Cell 1 BASE WITHOUT LID: open at the top, a bright
magical glow and gems visible inside, back edge a clean straight hinge line. Cell 2 THE LID ONLY: domed jewelled lid, same scale and
place as on the base, back edge straight (the pivot). Cell 3 THE WHOLE CHEST OPEN AND EMPTY: lid tilted back about 100 degrees.
BOTTOM ROW: cell 4 a small VELVET GEM POUCH, purple with a gold cord, a few blue gems spilling out, about 220 px. Cell 5 a small
FOLDED SPARKLING HERO CAPE on a wooden hanger, bright and festive, about 220 px. Cell 6 empty.
SCALE IS CRITICAL: do NOT enlarge the lid to fill its cell. Friendly and bright, nothing scary.
```

### H13: Dostluk Haritası parçaları ve simgeleri (saydam, 5 hücre dolu) — HRT1

Kullanıcı (29 Kasım 2026): "harita kaotik yırtılmış parçalardan oluşsun". Parçanın içi H10'dan kodla kırpılır; bu pafta yalnız
bölümde bulunan parça nesnesi, HUD simgesi ve fener ışığıdır.
Ekler: `www/gorsel/hikaye-harita.webp`, `gorsel/hamui/U06.png`.
Kesim: üst satır `harita-parca-1`, `harita-parca-2`, `harita-parca-3` (128 px); alt satır `ikon-harita` (128 px), `harita-isik`
(128 px), 6. hücre boş.

```
STYLE FOR THIS SHEET: match the attached Friendship Map painting exactly (the same warm parchment, the same soft painted greens,
sand tones and light-blue sea, the same golden dotted route) and the cute, chunky, hand-painted 3D-cartoon look of the attached UI
sheet. One soft light from the UPPER LEFT. Original art only.

Sheet H13: TORN MAP PIECES AND ICONS for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px
cells), one object per cell, centered, at least 40 px clear margin in every cell. NO cast shadow on the ground, no text, no letters,
no numbers, no flags, no country borders.
TOP ROW, THREE DIFFERENT TORN SCRAPS of the old parchment map, each about 300 px, thick paper seen slightly from above, IRREGULAR
RIPPED EDGES with pale fuzzy paper fibers all around and a soft golden magical glow rim. Cell 1: a scrap with a bit of green coast,
blue sea and a short piece of the golden dotted route. Cell 2: a scrap with a clearly different outline, sandy land and tiny painted
waves. Cell 3: a scrap with yet another outline, little green hills and two snowy mountains.
BOTTOM ROW. Cell 4, a small HUD ICON: the unfolded parchment map with three torn-out pieces missing (holes), bold and readable at
24 px, about 300 px. Cell 5, a small warm GOLDEN LIGHT: a glowing glass lantern globe with a friendly golden flame and soft rays,
about 280 px. Cell 6 empty.
Friendly and bright, nothing scary.
```

### Z53: Türkiye yapıları (6 hücre dolu, saydam) — PİLOT

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-TR-1.webp`, `www/gorsel/ulke-TR-2.webp`.
Kesim: 1 yapi-TR-1, 2 yapi-TR-2, 3 yapi-TR-3, 4 yapi-TR-4, 5 yapi-TR-5, 6 yapi-TR-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z53: 6 FAMOUS LANDMARKS OF TURKEY as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. HAGIA SOPHIA, ISTANBUL: A massive, squat Byzantine building with salmon-pink plastered walls, crowned by one huge shallow lead-grey central dome flanked by two half-domes, with heavy sloping buttresses at its base. Four slender pencil-shaped minarets with conical lead caps stand at the corners, one of them thicker and built of red brick. Small golden crescent finials on the dome and minarets, as on the real building.
2. SELIMIYE MOSQUE, EDIRNE: A grand Ottoman mosque of honey-coloured stone with one very large central dome carried on eight buttress turrets and ringed by small half-domes. Four exceptionally tall, slim, fluted minarets, each with three balconies and a sharp lead cone, stand tightly at the four corners of the domed block. Small golden crescent finials, as on the real building.
3. GALATA TOWER, ISTANBUL: A stout cylindrical medieval tower of pale grey-beige stone, with a ring of small arched windows near the top, a narrow balcony with an iron railing, and a tall, steep conical slate-grey roof ending in a thin golden finial. It stands alone on a tiny patch of cobblestones.
4. MAIDEN'S TOWER, ISTANBUL: A small white-and-cream tower on a tiny rocky islet ringed by blue water: a low square stone building whose roofs are GREY LEAD sheets (NOT red, NOT orange, NOT terracotta tiles anywhere), and rising from it a taller square tower with a balcony, topped by a little grey lead dome with a thin plain mast (no flag).
5. LIBRARY OF CELSUS, EPHESUS: The two-storey marble façade of an ancient Roman library: a flight of wide steps, eight columns below and eight above arranged in staggered pairs, alternating curved and triangular pediments on top, and three doorways with niches between them (the niches empty). Warm cream-white weathered marble, a roofless ruin.
6. PAMUKKALE TRAVERTINE TERRACES: A snow-white hillside of natural limestone terraces: rows of shallow, scallop-edged basins stepping down the slope like a frozen waterfall, each filled with pale turquoise thermal water, with white stalactite-like drips on the rims.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z54: Ukrayna yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-UA-5 = ulke-UA-2 (Saz çatılı köy evi).
Ekler: `www/gorsel/ulke-UA-1.webp`, `www/gorsel/ulke-UA-2.webp`.
Kesim: 1 yapi-UA-1, 2 yapi-UA-2, 3 yapi-UA-3, 4 yapi-UA-4, 5 yapi-UA-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z54: 5 FAMOUS LANDMARKS OF UKRAINE as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. KAMIANETS-PODILSKYI CASTLE: A medieval stone fortress on a rocky bluff: a long curtain wall linking several round and polygonal towers of different heights, each with a tall pointed conical roof of dark red-brown shingles. A stone arched bridge leads to the gate.
2. SAINT SOPHIA CATHEDRAL, KYIV: A white-walled cathedral with green roofs and a cluster of thirteen pear-shaped domes, the central ones gilded and the others green, in Ukrainian baroque style. Beside it stands a tall four-tier bell tower painted sky-blue and white with a golden pear-shaped dome. Small golden Orthodox crosses on the domes, as on the real building.
3. GOLDEN GATE OF KYIV: A reconstructed medieval city gate: a blocky stone-and-brick gatehouse with a tall arched passage, steep earthen ramparts faced with dark timber logs on both sides, wooden battlements, and a small chapel on top with a single golden dome.
4. ODESA OPERA HOUSE: A horseshoe-shaped baroque-revival opera house of pale cream stone: a curved two-storey arcaded façade with columns, a projecting grand entrance portico, and a large low grey-green dome over the auditorium. Rooftop sculpture simplified into small shapes.
5. KHOTYN FORTRESS: A compact stone castle on a river bank with very high walls of pale stone decorated with large red-brick geometric patterns of stepped zigzags, a square gate tower, and round towers with dark conical shingle roofs.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z55: Polonya yapıları (6 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-PL-1.webp`, `www/gorsel/ulke-PL-2.webp`.
Kesim: 1 yapi-PL-1, 2 yapi-PL-2, 3 yapi-PL-3, 4 yapi-PL-4, 5 yapi-PL-5, 6 yapi-PL-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z55: 6 FAMOUS LANDMARKS OF POLAND as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. WAWEL CASTLE, KRAKOW: A hilltop royal castle above red-brick defensive walls: a large Renaissance palace block with pale walls and a steep red-tile roof, round brick bastion towers with conical roofs, and beside it a cluster of three different towers, one with a green baroque helmet and one with a small golden dome.
2. MALBORK CASTLE: An enormous Gothic castle built entirely of red brick on a river bank: long high walls, steep red-tile roofs, stepped gables, square towers and one tall slender main tower, with round corner turrets topped by cones.
3. CLOTH HALL, KRAKOW: A long two-storey Renaissance market hall of cream stone: an arcade along the ground floor, a decorative parapet on top with a row of scalloped crests, and small corner turrets.
4. ST. MARY'S BASILICA, KRAKOW: A tall red-brick Gothic church with two front towers of unequal height: the taller one crowned by a spiky helmet of a central spire ringed by eight small turrets with a gilded crown, the shorter one by a rounded Renaissance cap. Small crosses on the tower tops, as on the real building.
5. THE CRANE GATE, GDANSK: A medieval port crane gate: two massive round red-brick towers joined by a huge overhanging dark wooden hoist housing with a steep roof that leans out over the water.
6. WARSAW BARBICAN: A semicircular red-brick fortified outwork with a ring of battlements, arrow slits and four small round turrets with conical red roofs, and a pointed-arch gate in the middle.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z56: Almanya yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-DE-5 = ulke-DE-2 (Yarım ahşap evler).
Ekler: `www/gorsel/ulke-DE-1.webp`, `www/gorsel/ulke-DE-2.webp`.
Kesim: 1 yapi-DE-1, 2 yapi-DE-2, 3 yapi-DE-3, 4 yapi-DE-4, 5 yapi-DE-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z56: 5 FAMOUS LANDMARKS OF GERMANY as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. BRANDENBURG GATE, BERLIN: A neoclassical sandstone city gate with twelve Doric columns forming five passageways and a heavy flat entablature, and on top a green bronze sculpture of a chariot drawn by four horses. Two small columned gatehouses stand at its sides.
2. NEUSCHWANSTEIN CASTLE: A fairy-tale castle of white limestone on a wooded rock: a tall main block with blue-grey pointed roofs, several slender round turrets with blue cone caps, one tall thin tower, and a red-brick gatehouse in front.
3. COLOGNE CATHEDRAL: A huge dark grey Gothic cathedral with two identical, very tall openwork stone spires side by side on the west front, covered in pointed arches and pinnacles, with flying buttresses along the nave. Small stone finials and crosses, as on the real building.
4. HOLSTEN GATE, LUEBECK: A late-Gothic brick city gate: two fat round towers with tall conical slate roofs, joined by a stepped-gable centre block with an arched passage. Dark red glazed brick with horizontal bands, the whole gate leaning slightly inward.
5. BERLIN TV TOWER: GENERIC SILHOUETTE ONLY: a very tall slim concrete shaft with a silver sphere two-thirds of the way up and a red-and-white striped antenna mast above it.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z57: Birleşik Krallık yapıları (6 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-GB-1.webp`, `www/gorsel/ulke-GB-2.webp`.
Kesim: 1 yapi-GB-1, 2 yapi-GB-2, 3 yapi-GB-3, 4 yapi-GB-4, 5 yapi-GB-5, 6 yapi-GB-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z57: 6 FAMOUS LANDMARKS OF THE UNITED KINGDOM as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. BIG BEN (ELIZABETH TOWER) WITH A PIECE OF THE PALACE OF WESTMINSTER, LONDON: A tall square Gothic-revival clock tower of golden-honey limestone covered in fine vertical tracery, with a large round white clock face in an ornate gilded frame on each of its four sides (hands and tick marks only), a belfry stage above, and a steep dark slate pyramid roof with small gilded dormers and a gilded spire tip. A short piece of the Gothic palace it belongs to is attached at its foot: a three-storey wing of the same golden stone with rows of pointed windows and little pinnacles along the roofline.
2. TOWER BRIDGE, LONDON: Two tall Gothic stone towers with pointed turrets standing in a river, joined by two high-level walkways at the top and by a roadway below whose two halves are raised slightly like a drawbridge. Pale-blue painted suspension chains curve down to the banks.
3. STONEHENGE: A ring of huge upright grey standing stones on grass, some pairs capped by horizontal lintel stones to form doorway-like trilithons, a few stones fallen; weathered and lichen-spotted.
4. EDINBURGH CASTLE: A grey stone fortress sprawling on top of a dark, craggy volcanic rock: a curved half-moon battery wall, a gatehouse, clustered slate-roofed buildings and a square palace tower.
5. TOWER OF LONDON (WHITE TOWER): A square Norman keep of pale stone with four corner turrets, three square and one round, each topped by a small lead onion-shaped cap with a weather vane; rows of small round-arched windows, surrounded by a low battlemented wall.
6. GIANT'S CAUSEWAY: A natural seashore pavement of thousands of dark basalt columns with neat six-sided tops, packed together like giant stepping stones of different heights, rising into a cliff of tall organ-pipe columns, with grey-green sea beside it.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z58: Fransa yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-FR-1 = ulke-FR-1 (Eyfel Kulesi).
Ekler: `www/gorsel/ulke-FR-1.webp`, `www/gorsel/ulke-FR-2.webp`.
Kesim: 1 yapi-FR-2, 2 yapi-FR-3, 3 yapi-FR-4, 4 yapi-FR-5, 5 yapi-FR-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z58: 5 FAMOUS LANDMARKS OF FRANCE as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. ARC DE TRIOMPHE, PARIS: A massive single-arch triumphal arch of pale stone, a heavy block about half as deep as it is wide, with a smaller arch through each side, large sculpted groups on the four piers simplified into bumpy reliefs, and a boxy attic on top.
2. NOTRE-DAME CATHEDRAL, PARIS: A Gothic cathedral with a flat-topped west front: two square towers, three pointed portals, a big round rose window and a gallery of small arches; behind it a long grey lead roof with a slender dark spire and flying buttresses. Small cross on the spire, as on the real building; portal statues simplified.
3. CHATEAU DE CHAMBORD: A French Renaissance château of creamy white stone with four fat round corner towers with grey conical roofs, and a roofline crowded with a forest of ornate chimneys, turrets and lanterns of different shapes.
4. PONT DU GARD: A Roman aqueduct bridge of golden limestone in three tiers of arches: six large arches at the bottom, eleven on the second level and a row of many small arches on top, crossing a shallow river.
5. MONT-SAINT-MICHEL: A rocky tidal island completely covered by a medieval village, ramparts and, at the very top, a Gothic abbey church with a single needle-thin spire, forming one steep pyramid shape rising from flat sand and shallow water. A tiny gilded statue-finial on the spire tip drawn as a small golden point.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z59: İtalya yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-IT-1 = ulke-IT-1 (Kolezyum).
Ekler: `www/gorsel/ulke-IT-1.webp`, `www/gorsel/ulke-IT-2.webp`.
Kesim: 1 yapi-IT-2, 2 yapi-IT-3, 3 yapi-IT-4, 4 yapi-IT-5, 5 yapi-IT-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z59: 5 FAMOUS LANDMARKS OF ITALY as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. LEANING TOWER OF PISA: A cylindrical white-marble bell tower of eight storeys leaning clearly to one side: a blind arcade at the base, six rings of open colonnaded galleries, and a smaller belfry drum on top.
2. RIALTO BRIDGE, VENICE: A single-span white stone arch bridge over a canal, with two rows of arcaded shops climbing in ramps to a taller open archway at the peak, and balustraded stairs on both outer sides.
3. FLORENCE CATHEDRAL: A cathedral clad in white, green and pink marble panels with an enormous eight-sided dome of red terracotta tiles divided by eight white ribs and topped by a white marble lantern with a golden ball and small cross; a tall square marble bell tower stands beside it.
4. TRULLI HOUSES OF ALBEROBELLO: A cluster of small round whitewashed stone huts, each with a tall conical roof of stacked grey limestone slabs ending in a small white pinnacle ball.
5. PANTHEON, ROME: An ancient Roman temple: a deep porch of sixteen tall grey granite columns under a triangular pediment, attached to a huge round brick drum covered by a low stepped concrete dome with a round opening at its centre.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z60: İspanya yapıları (4 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-ES-1 = ulke-ES-2 (Elhamra Aslanlı Avlu), yapi-ES-3 = ulke-ES-1 (Yel değirmenleri).
Ekler: `www/gorsel/ulke-ES-1.webp`, `www/gorsel/ulke-ES-2.webp`.
Kesim: 1 yapi-ES-2, 2 yapi-ES-4, 3 yapi-ES-5, 4 yapi-ES-6 (her biri en büyük kenar 256 px); 5, 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z60: 4 FAMOUS LANDMARKS OF SPAIN as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 5, 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. AQUEDUCT OF SEGOVIA: A towering Roman aqueduct of unmortared grey granite blocks: two tiers of tall, narrow round arches on very slender piers, marching in a straight line across a town square.
2. SAGRADA FAMILIA, BARCELONA: A huge sand-coloured basilica bristling with tall, tapering, spindle-shaped towers like honeycombed corn cobs, their tips decorated with colourful mosaic knobs and small crosses; dripping, cave-like sculpted façades. No lettering on the towers.
3. TORRE DEL ORO, SEVILLE: A twelve-sided riverside watchtower of golden stone with battlements, topped by a smaller twelve-sided second tier and a little round turret with a golden dome.
4. ALCAZAR OF SEGOVIA: A castle perched on a narrow rocky spur like the bow of a ship: a tall rectangular keep ringed with round turrets, and many slender towers with very sharp dark slate witch-hat spires.
5. EMPTY.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z61: Fas yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-MA-3 = ulke-MA-1 (Şefşavan'ın mavi evi).
Ekler: `www/gorsel/ulke-MA-1.webp`, `www/gorsel/ulke-MA-2.webp`.
Kesim: 1 yapi-MA-1, 2 yapi-MA-2, 3 yapi-MA-4, 4 yapi-MA-5, 5 yapi-MA-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z61: 5 FAMOUS LANDMARKS OF MOROCCO as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. AIT BENHADDOU: A fortified earthen village climbing a hill: stacked cubic houses and tall tapering corner towers of red-brown adobe with decorative geometric brickwork at the top, with palm trees and a dry riverbed at its foot.
2. KOUTOUBIA MINARET, MARRAKESH: A tall square minaret of pinkish-red sandstone with a different carved arch pattern on each face, a band of turquoise tiles near the top, battlements, a small lantern tower with a ribbed dome, and a spire of gilded balls of decreasing size.
3. BAB BOU JELOUD (BLUE GATE), FEZ: A monumental city gate with three horseshoe arches, the large central one flanked by two small ones, its whole face covered in cobalt-blue mosaic tilework with interlacing floral patterns, and crenellations on top.
4. HASSAN TOWER, RABAT: A massive unfinished square minaret of red sandstone, each face carved with a different lattice pattern, standing at the edge of a field of stumpy white stone columns of varying heights.
5. MENARA PAVILION, MARRAKESH: A simple two-storey garden pavilion with pale ochre walls and a green-tiled pyramid roof, three arched openings and a balcony, reflected in a large rectangular pool, with snowy mountains behind.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z62: Cezayir yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-DZ-6 = ulke-DZ-2 (Tassili kaya kemerleri).
Ekler: `www/gorsel/ulke-DZ-1.webp`, `www/gorsel/ulke-DZ-2.webp`.
Kesim: 1 yapi-DZ-1, 2 yapi-DZ-2, 3 yapi-DZ-3, 4 yapi-DZ-4, 5 yapi-DZ-5 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z62: 5 FAMOUS LANDMARKS OF ALGERIA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. ARCH OF TRAJAN, TIMGAD: A Roman triumphal arch of golden sandstone with three openings, a tall central arch and two lower side arches, each side arch topped by a niche framed by columns that carry a curved pediment; ruined columns line a paved street.
2. SIDI M'CID BRIDGE, CONSTANTINE: A suspension bridge strung high across a deep rocky gorge between two stone pylon towers, each pierced by a tall arch, with thin cables carrying a slender deck.
3. GHARDAIA, M'ZAB VALLEY: A hill town shaped like a pyramid: hundreds of small cubic houses in pastel pink, sand and sky-blue stacked up a rounded hill, crowned by a single tall tapering tower with four little finger-like points at its top.
4. MARTYRS' MEMORIAL, ALGIERS: GENERIC SILHOUETTE ONLY: three enormous stylised concrete palm leaves leaning together to form a tripod tower, joined near the top by a small cylindrical turret; pale grey concrete on a wide plinth.
5. KETCHAOUA MOSQUE, ALGIERS: A white mosque at the top of a broad flight of steps, with a tall arched portico between two octagonal minarets with small balconies and pointed caps, and a low central dome; Moorish and Byzantine details. Small crescent finials, as on the real building.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z63: Fildişi Sahili yapıları (6 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-CI-1.webp`, `www/gorsel/ulke-CI-2.webp`.
Kesim: 1 yapi-CI-1, 2 yapi-CI-2, 3 yapi-CI-3, 4 yapi-CI-4, 5 yapi-CI-5, 6 yapi-CI-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z63: 6 FAMOUS LANDMARKS OF IVORY COAST as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. BASILICA OF OUR LADY OF PEACE, YAMOUSSOUKRO: GENERIC SILHOUETTE: a vast cream-coloured basilica with a huge ribbed dome on a tall drum topped by a lantern and a cross, fronted by a classical temple porch and embraced by two long curved colonnades around an oval plaza.
2. GOVERNOR'S PALACE, GRAND-BASSAM: A two-storey colonial-era mansion painted pale yellow with wraparound verandas on both floors, slim iron columns, louvred shutters, and an outdoor staircase leading to the first floor.
3. SENUFO VILLAGE HUTS AND GRANARIES: A cluster of round mud huts with tall conical thatched roofs, and between them small raised mud granaries on stone feet with their own little thatch hats; warm red-brown earth.
4. MOSQUE OF KONG: A small Sudano-Sahelian mud mosque: thick buttressed earthen walls and squat conical towers bristling with rows of projecting wooden stakes, smooth hand-plastered ochre clay.
5. LA PYRAMIDE BUILDING, ABIDJAN: GENERIC SILHOUETTE ONLY: a 1970s concrete office building shaped like a tall stepped triangle, wide at the base and narrowing upward, with horizontal balcony bands.
6. LIANA BRIDGE NEAR MAN: A hanging footbridge woven entirely from forest lianas and vines, sagging in a V-shape across a jungle river between two big trees, with a web of thin vines as side netting.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z64: Gana yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-GH-4 = ulke-GH-2 (Kakum kanopi köprüsü).
Ekler: `www/gorsel/ulke-GH-1.webp`, `www/gorsel/ulke-GH-2.webp`.
Kesim: 1 yapi-GH-1, 2 yapi-GH-2, 3 yapi-GH-3, 4 yapi-GH-5, 5 yapi-GH-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z64: 5 FAMOUS LANDMARKS OF GHANA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. INDEPENDENCE ARCH, ACCRA: GENERIC SILHOUETTE ONLY: a single broad, flat-topped concrete triumphal arch with one wide opening, pale cream, standing on a wide parade ground.
2. JAMESTOWN LIGHTHOUSE, ACCRA: A tall tapering lighthouse painted in broad red and white horizontal bands, with a railed gallery and a glass lantern on top, next to a small keeper's house, with fishing canoes below.
3. LARABANGA MOSQUE: A small whitewashed mud mosque in Sudano-Sahelian style: thick tapering buttresses each ending in a pointed cone, two taller pyramidal towers, and rows of dark timber poles sticking out of the walls; a black-painted band along the base.
4. ASANTE TRADITIONAL COURTYARD HOUSE: A traditional Asante courtyard house: four low rooms around an open yard, steep thatched roofs, the lower walls of polished red-orange clay and the upper walls white with bold raised spiral and geometric relief patterns.
5. ADOMI BRIDGE: GENERIC SILHOUETTE ONLY: a steel arch suspension bridge: one big crescent-shaped silver steel truss arch from which the road deck hangs by vertical cables, crossing a wide green river.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z65: Nijerya yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-NG-3 = ulke-NG-1 (Zuma Kayası).
Ekler: `www/gorsel/ulke-NG-1.webp`, `www/gorsel/ulke-NG-2.webp`.
Kesim: 1 yapi-NG-1, 2 yapi-NG-2, 3 yapi-NG-4, 4 yapi-NG-5, 5 yapi-NG-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z65: 5 FAMOUS LANDMARKS OF NIGERIA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. EMIR'S PALACE GATE, KANO: A Hausa earthen palace gate: thick smooth mud walls in ochre with a tall arched gateway, the façade covered in bold painted and moulded geometric interlace patterns in white, green and blue, and the roofline crowned by rows of pointed horn-like pinnacles.
2. NATIONAL THEATRE, LAGOS: GENERIC SILHOUETTE ONLY: a wide round concrete building shaped like a peaked cap or saddle, with a sweeping curved roof rising to a brim-like front and vertical fins all around.
3. ABUJA NATIONAL MOSQUE: GENERIC SILHOUETTE: a large mosque with one big golden dome surrounded by smaller golden domes, and four very tall slim white minarets at the corners, with small crescent finials.
4. NATIONAL CHRISTIAN CENTRE, ABUJA: GENERIC SILHOUETTE: a large modern church of pale stone with tall pointed arches and a slender central spire with a small cross.
5. LEKKI-IKOYI LINK BRIDGE, LAGOS: GENERIC SILHOUETTE ONLY: a cable-stayed road bridge with a single tall pylon and fans of white cables holding the deck over a lagoon.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z66: Kongo DC yapıları (6 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-CD-1.webp`, `www/gorsel/ulke-CD-2.webp`.
Kesim: 1 yapi-CD-1, 2 yapi-CD-2, 3 yapi-CD-3, 4 yapi-CD-4, 5 yapi-CD-5, 6 yapi-CD-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z66: 6 FAMOUS LANDMARKS OF DR CONGO as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. LIMETE TOWER, KINSHASA: GENERIC SILHOUETTE ONLY: a very tall, slender grey concrete tower made of tapering shafts joined by rings, widening slightly to a small platform near the top, above a traffic interchange.
2. MATADI BRIDGE: GENERIC SILHOUETTE ONLY: a long suspension bridge with two tall H-shaped towers, main cables in a deep curve, crossing a wide brown river between steep green hills.
3. KUBA WOVEN-WALL HOUSE: A rectangular house with a pitched palm-thatch roof whose walls are woven mats patterned with bold interlocking geometric diamonds and zigzags in black, cream and brown, like a textile.
4. NOTRE-DAME DU CONGO CATHEDRAL, KINSHASA: A large red-brown brick cathedral with a wide gabled front, tall narrow windows and simple modern-gothic lines, with a small cross on the gable.
5. PEOPLE'S PALACE, KINSHASA: GENERIC SILHOUETTE ONLY: a long, low, symmetrical modern parliament building with a wide colonnaded front, a flat roof and broad ceremonial steps.
6. BOYOMA FALLS WITH WAGENIA FISH-TRAP SCAFFOLDS, KISANGANI: A wide, low river cataract: brown-white rapids tumbling over a ledge of dark rocks across a broad jungle river, with tall tripod scaffolds of lashed wooden poles standing in the rapids and large cone-shaped woven basket fish traps hanging from them into the water.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z67: Angola yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-AO-4 = ulke-AO-1 (Kalandula Şelalesi).
Ekler: `www/gorsel/ulke-AO-1.webp`, `www/gorsel/ulke-AO-2.webp`.
Kesim: 1 yapi-AO-1, 2 yapi-AO-2, 3 yapi-AO-3, 4 yapi-AO-5, 5 yapi-AO-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z67: 5 FAMOUS LANDMARKS OF ANGOLA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. SERRA DA LEBA MOUNTAIN ROAD: GENERIC SILHOUETTE ONLY: a mountain road climbing a steep green escarpment in a tight stack of hairpin bends, each bend held by a curved stone retaining wall, zigzagging from the valley floor to the cliff top.
2. IRON PALACE (PALACIO DE FERRO), LUANDA: A two-storey prefabricated iron pavilion painted yellow, with delicate filigree iron balconies and verandas all round, slim columns and ornate lace-like metal trim along the roofline.
3. KULUMBIMBI RUINS, M'BANZA KONGO: The roofless ruin of a 16th-century stone church: thick rough walls of dark grey-brown stone, a tall rounded arch still standing at one end, grass growing inside.
4. NATIONAL BANK OF ANGOLA BUILDING, LUANDA: GENERIC SILHOUETTE ONLY: a long pink-and-white building facing the bay with a ground-floor arcade of round arches, a row of columns above, and a central drum with a rose-coloured dome.
5. BLACK ROCKS OF PUNGO ANDONGO: A group of gigantic rounded black-grey rock monoliths rising abruptly out of flat green savanna like a herd of stone giants, their sides streaked dark by rain, with small trees at their feet.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z68: Güney Afrika yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-ZA-4 = ulke-ZA-1 (Masa Dağı).
Ekler: `www/gorsel/ulke-ZA-1.webp`, `www/gorsel/ulke-ZA-2.webp`.
Kesim: 1 yapi-ZA-1, 2 yapi-ZA-2, 3 yapi-ZA-3, 4 yapi-ZA-5, 5 yapi-ZA-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z68: 5 FAMOUS LANDMARKS OF SOUTH AFRICA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. NDEBELE PAINTED HOUSE: A small rectangular house with a thatched roof and a low courtyard wall, every wall surface painted with bold symmetrical geometric patterns: black outlines filled with bright blue, red, yellow, green and white, in stepped triangles and chevrons.
2. UNION BUILDINGS, PRETORIA: A long, curved sandstone government building forming a semicircle, with a columned amphitheatre in the centre, two tall domed bell towers where the wings meet the curve, red-tiled roofs, and terraced gardens in front.
3. BO-KAAP HOUSES, CAPE TOWN: A row of small flat-roofed one-storey terraced houses on a sloping cobbled street, each painted a different candy colour (lime green, hot pink, turquoise, orange, yellow) with white trim and a little raised front porch.
4. CASTLE OF GOOD HOPE, CAPE TOWN: A low five-sided fort with thick yellow-ochre walls and five pointed bastions, a moat, and an ornate gateway topped by a small bell tower with a pediment.
5. MOSES MABHIDA STADIUM, DURBAN: GENERIC SILHOUETTE ONLY: an oval white stadium with a tent-like membrane roof hung from one giant white arch that soars lengthwise over the pitch and splits into two legs at one end like the letter Y.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z69: Mozambik yapıları (6 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-MZ-1.webp`, `www/gorsel/ulke-MZ-2.webp`.
Kesim: 1 yapi-MZ-1, 2 yapi-MZ-2, 3 yapi-MZ-3, 4 yapi-MZ-4, 5 yapi-MZ-5, 6 yapi-MZ-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z69: 6 FAMOUS LANDMARKS OF MOZAMBIQUE as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. MAPUTO RAILWAY STATION: A grand railway station with a long symmetrical façade painted mint-green and white, arched windows and wrought-iron verandas, and a large bronze-coloured dome over the central entrance.
2. FORT SAO SEBASTIAO, ISLAND OF MOZAMBIQUE: A huge, low 16th-century coastal fortress of weathered grey-ochre stone on the tip of an island, with pointed bastions jutting into the turquoise sea and a long sloping outer wall.
3. MAKUTI THATCHED HOUSES, ISLAND OF MOZAMBIQUE: Low rectangular Swahili houses with walls of coral stone and lime, and big hipped roofs thickly thatched with woven palm leaves, set among coconut palms.
4. MAPUTO CATHEDRAL: A stark white art-deco concrete cathedral with one tall, slim, stepped central tower rising above the entrance like a rocket, clean vertical lines, and a small cross at the tip.
5. MAPUTO-KATEMBE BRIDGE: GENERIC SILHOUETTE ONLY: a long suspension bridge with two tall concrete towers and a pale deck high above a bay, a ship passing below.
6. IRON HOUSE (CASA DE FERRO), MAPUTO: A two-storey prefabricated house made entirely of grey riveted iron panels, with a balcony on iron columns across the front and a corrugated roof.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z70: Madagaskar yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-MG-2 = ulke-MG-1 (Baobab Caddesi).
Ekler: `www/gorsel/ulke-MG-1.webp`, `www/gorsel/ulke-MG-2.webp`.
Kesim: 1 yapi-MG-1, 2 yapi-MG-3, 3 yapi-MG-4, 4 yapi-MG-5, 5 yapi-MG-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z70: 5 FAMOUS LANDMARKS OF MADAGASCAR as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. QUEEN'S PALACE (ROVA), ANTANANARIVO: A tall rectangular royal palace on a hilltop, encased in grey stone with an arcade of round arches on each level, four square corner towers with pointed roofs, and a steep dark roof, like a stone box with towers.
2. ANDAFIAVARATRA PALACE, ANTANANARIVO: A large brick palace on a square plan with a tower at each of its four corners and arcaded galleries on each floor.
3. MALAGASY HIGHLAND BRICK HOUSE: A tall, narrow two-storey highland house of red brick with a very steep tiled gable roof, a wooden balcony on brick pillars across the upper floor, and small shuttered windows.
4. ZAFIMANIRY CARVED WOODEN HOUSE: A small house of dark hardwood planks joined without nails, with a steep thatched roof, and shutters and a door carved all over with geometric rosettes and lattice patterns.
5. TSINGY DE BEMARAHA STONE FOREST: A forest of razor-sharp grey limestone needles and blades standing close together like a stone hedgehog, with deep cracks between them, a few green trees growing from the gaps and a small rope bridge between two pinnacles.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z71: Tanzanya yapıları (4 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-TZ-1 = ulke-TZ-1 (Kilimanjaro), yapi-TZ-3 = ulke-TZ-2 (Zanzibar kapısı).
Ekler: `www/gorsel/ulke-TZ-1.webp`, `www/gorsel/ulke-TZ-2.webp`.
Kesim: 1 yapi-TZ-2, 2 yapi-TZ-4, 3 yapi-TZ-5, 4 yapi-TZ-6 (her biri en büyük kenar 256 px); 5, 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z71: 4 FAMOUS LANDMARKS OF TANZANIA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 5, 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. HOUSE OF WONDERS, ZANZIBAR: A big white square palace with three tiers of deep verandas carried on rows of slim iron columns all round, and a square clock tower rising from the centre of the front; carved wooden doors.
2. GEREZA FORT, KILWA KISIWANI: A ruined square coral-stone fort on the shore with thick crumbling walls, two round corner towers and a carved doorway, with mangroves and a dhow sailing boat nearby.
3. GREAT MOSQUE RUINS, KILWA KISIWANI: The ruin of a medieval coral-stone mosque: a hall of many small domes and barrel vaults carried on rows of thick pillars and pointed arches, partly roofless, grey and weathered.
4. NYERERE (KIGAMBONI) BRIDGE, DAR ES SALAAM: GENERIC SILHOUETTE ONLY: a cable-stayed bridge with tall white pylons and fans of cables carrying the deck across a creek.
5. EMPTY.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z72: Uganda yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-UG-3 = ulke-UG-2 (Murchison Şelalesi).
Ekler: `www/gorsel/ulke-UG-1.webp`, `www/gorsel/ulke-UG-2.webp`.
Kesim: 1 yapi-UG-1, 2 yapi-UG-2, 3 yapi-UG-4, 4 yapi-UG-5, 5 yapi-UG-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z72: 5 FAMOUS LANDMARKS OF UGANDA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. MAKERERE UNIVERSITY MAIN BUILDING, KAMPALA: A long two-storey white university building with a red tiled roof, rows of arched ground-floor openings, and a square central clock-and-bell tower topped by a small lantern with a blue-green cap.
2. KABAKA'S PALACE, MENGO: A large cream-coloured two-storey palace with a central entrance tower crowned by a dome-like cap, symmetrical wings and arched verandas, set at the end of a long straight avenue.
3. SOURCE OF THE NILE BRIDGE, JINJA: GENERIC SILHOUETTE ONLY: a cable-stayed bridge with two tall white inverted-Y pylons and fans of cables carrying the deck across a wide river.
4. NAMIREMBE CATHEDRAL, KAMPALA: A red-brick hilltop cathedral with a long nave, a low central dome with a small lantern and cross, and round-arched windows; warm brown brick and tiled roofs.
5. UGANDA NATIONAL MOSQUE, KAMPALA: GENERIC SILHOUETTE: a large hilltop mosque with a big coppery-gold central dome and smaller domes, sand-coloured walls with arched arcades, and one very tall freestanding minaret, with small crescent finials.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z73: Kenya yapıları (6 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-KE-1.webp`, `www/gorsel/ulke-KE-2.webp`.
Kesim: 1 yapi-KE-1, 2 yapi-KE-2, 3 yapi-KE-3, 4 yapi-KE-4, 5 yapi-KE-5, 6 yapi-KE-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z73: 6 FAMOUS LANDMARKS OF KENYA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. FORT JESUS, MOMBASA: A massive coastal fort with sloping coral-pink and ochre walls rising straight from the reef, angular bastions and tiny domed lookout turrets at the corners, and an arched gate.
2. KICC TOWER, NAIROBI: GENERIC SILHOUETTE ONLY: a tall cylindrical tower of terracotta-brown concrete with horizontal ribbed bands, topped by a wider saucer-shaped disc, next to a low cone-shaped auditorium like a traditional hut.
3. MOMBASA TUSKS: GENERIC SILHOUETTE ONLY: two pairs of giant white curved elephant tusks made of metal, crossing at their tips to form two pointed arches over a palm-lined avenue, like the letter M.
4. SWAHILI HOUSE, LAMU: A whitewashed coral-stone Swahili town house of two storeys, with a heavily carved dark wooden door, a stone bench beside it, and a shaded rooftop terrace under a palm-thatch roof.
5. MAASAI VILLAGE (MANYATTA): A ring of low loaf-shaped huts plastered with brown mud, with rounded roofs and tiny doorways, enclosed by a circular fence of thorny branches.
6. GEDI RUINS: Ruins of a medieval Swahili town in a forest: roofless coral-stone walls, a pointed-arch palace doorway and a courtyard well, with tree roots gripping the masonry.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z74: Etiyopya yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-ET-1 = ulke-ET-1 (Aksum dikili taşları).
Ekler: `www/gorsel/ulke-ET-1.webp`, `www/gorsel/ulke-ET-2.webp`.
Kesim: 1 yapi-ET-2, 2 yapi-ET-3, 3 yapi-ET-4, 4 yapi-ET-5, 5 yapi-ET-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z74: 5 FAMOUS LANDMARKS OF ETHIOPIA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. ROCK-HEWN CHURCH OF SAINT GEORGE, LALIBELA: A church carved downward out of solid red volcanic rock, standing free inside a deep square pit: the building is a single block shaped like a cross when seen from above, with a flat roof carved with nested crosses, small pointed windows and a narrow trench around it.
2. FASILIDES CASTLE, GONDAR: A castle of rough dark brown basalt: a tall square block with battlements, four round corner towers each capped by a small egg-shaped dome, an outside staircase, and arched wooden balconies.
3. DORZE BAMBOO HOUSE: A very tall beehive-shaped hut woven entirely from bamboo and thatched with leaves, with a rounded projecting porch that makes the front look like an elephant's head with a trunk.
4. HARAR CITY WALL AND GATE: An old city wall of rough honey-coloured stone with a fortified gate: a horseshoe arch between two stubby towers with tooth-like battlements, with whitewashed and green-painted trim.
5. KONSO STONE-WALLED VILLAGE: A hilltop village ringed by concentric dry-stone walls of dark basalt, with round thatched huts whose roof peaks are capped by clay pots, and a few tall plain wooden poles in the square.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z75: Sudan yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-SD-1 = ulke-SD-1 (Meroe piramitleri).
Ekler: `www/gorsel/ulke-SD-1.webp`, `www/gorsel/ulke-SD-2.webp`.
Kesim: 1 yapi-SD-2, 2 yapi-SD-3, 3 yapi-SD-4, 4 yapi-SD-5, 5 yapi-SD-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z75: 5 FAMOUS LANDMARKS OF SUDAN as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. JEBEL BARKAL: A lone flat-topped sandstone mesa with sheer red-brown cliffs and one tall free-standing rock needle at its corner; at its foot the ruins of an ancient temple: rows of broken columns and two ram statues.
2. ROMAN KIOSK, NAQA: A small rectangular roofless sandstone pavilion mixing styles: Egyptian-style doorways with curved cornices, round-arched Roman windows, and columns with leafy capitals; golden-orange stone in the desert.
3. NUBIAN PAINTED HOUSE: A low mud-brick house with smooth plastered walls and a monumental gateway painted white and decorated with bold colourful geometric shapes and moulded reliefs, with small china plates set into the wall as ornaments.
4. WESTERN DEFFUFA, KERMA: A gigantic, eroded, solid mud-brick mass like a man-made cliff, three storeys high with rounded edges and a narrow stairway cut into it, standing alone in the desert.
5. CORAL HOUSES OF SUAKIN: Ruined multi-storey houses of white coral stone on a small island: crumbling walls, projecting wooden lattice bay windows and carved doorways, with the sea all around.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z76: Mısır yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-EG-1 = ulke-EG-1 (Gize piramitleri).
Ekler: `www/gorsel/ulke-EG-1.webp`, `www/gorsel/ulke-EG-2.webp`.
Kesim: 1 yapi-EG-2, 2 yapi-EG-3, 3 yapi-EG-4, 4 yapi-EG-5, 5 yapi-EG-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z76: 5 FAMOUS LANDMARKS OF EGYPT as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. ABU SIMBEL: A temple façade carved straight into a sandstone cliff: four colossal seated statues of a pharaoh flank a small central doorway, with a row of small carved baboons along the top.
2. KARNAK TEMPLE, LUXOR: A forest of gigantic sandstone columns with open-papyrus capitals, their surfaces covered in carvings simplified to abstract texture, with a tall pointed granite obelisk beside them.
3. CITADEL OF QAITBAY, ALEXANDRIA: A cream-white limestone sea fort at the end of a harbour mole: a square three-storey keep with four round corner towers and battlements, inside a lower outer wall with rounded bastions.
4. MOSQUE OF IBN TULUN, CAIRO: A vast square courtyard mosque of red-brown brick with pointed-arch arcades, a decorative crest of linked paper-doll shapes along the walls, a domed fountain in the centre, and a unique minaret with an outside spiral staircase.
5. CAIRO TOWER: GENERIC SILHOUETTE ONLY: a tall slender concrete tower wrapped in an open diamond-lattice shell that flares slightly at the top like a lotus plant, with a round observation deck.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z77: Yemen yapıları (4 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-YE-1 = ulke-YE-2 (Sana kule evleri), yapi-YE-6 = ulke-YE-1 (Ejder kanı ağaçları).
Ekler: `www/gorsel/ulke-YE-1.webp`, `www/gorsel/ulke-YE-2.webp`.
Kesim: 1 yapi-YE-2, 2 yapi-YE-3, 3 yapi-YE-4, 4 yapi-YE-5 (her biri en büyük kenar 256 px); 5, 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z77: 4 FAMOUS LANDMARKS OF YEMEN as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 5, 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. MUD-BRICK TOWERS OF SHIBAM: A dense block of mud-brick tower houses, six to eight storeys tall, packed tightly side by side like a wall of skyscrapers; sandy brown walls with white-plastered top floors and rows of small windows, behind a low city wall.
2. DAR AL-HAJAR ROCK PALACE: A five-storey tower palace perched on top of a tall natural rock pillar, seeming to grow out of it: red-brown stone and brick walls with white gypsum outlines around the windows, coloured-glass fanlights, and a stair winding up the rock.
3. SHAHARAH BRIDGE: A small stone arch footbridge spanning a dizzyingly narrow gorge between two sheer mountain cliffs, with rough stone stairs zigzagging up to it.
4. BAB AL-YEMEN GATE, SANA'A: A monumental city gate in a mud-and-stone wall: a tall arched doorway between two rounded bastion towers, decorated with white gypsum patterns and stepped battlements.
5. EMPTY.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z78: Suudi Arabistan yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-SA-6 = ulke-SA-2 (Fil Kayası).
Ekler: `www/gorsel/ulke-SA-1.webp`, `www/gorsel/ulke-SA-2.webp`.
Kesim: 1 yapi-SA-1, 2 yapi-SA-2, 3 yapi-SA-3, 4 yapi-SA-4, 5 yapi-SA-5 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z78: 5 FAMOUS LANDMARKS OF SAUDI ARABIA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. MASMAK FORT, RIYADH: A square clay-and-mud-brick fort with thick sand-coloured walls, four round tapering corner towers, triangular vent holes and saw-tooth battlements, and a heavy palm-wood gate.
2. NASSIF HOUSE, JEDDAH: A tall coral-stone merchant's house of four to five storeys, whitewashed, its façade covered with large projecting wooden lattice bay windows in brown and teal, with a big old tree in front.
3. AT-TURAIF PALACES, DIRIYAH: A cluster of mud-brick palaces: tall blocky ochre walls with rows of small triangular openings, stepped white-trimmed parapets and narrow shaded alleys, with date palms at the foot.
4. QASR AL-FARID ROCK-CUT MONUMENT, HEGRA: A single enormous sandstone boulder standing alone in the desert, its front face carved into a tall classical façade with four pilasters, a doorway with a triangular pediment and stepped crow-step motifs at the top; the lower part left rough and unfinished.
5. RIJAL ALMAA STONE VILLAGE: A cluster of tall tower houses built of dark slate-like stone, dotted with small windows framed in white quartz and brightly painted shutters, stacked up a green mountain slope.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z79: Filistin yapıları (6 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-PS-1.webp`, `www/gorsel/ulke-PS-2.webp`.
Kesim: 1 yapi-PS-1, 2 yapi-PS-2, 3 yapi-PS-3, 4 yapi-PS-4, 5 yapi-PS-5, 6 yapi-PS-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z79: 6 FAMOUS LANDMARKS OF PALESTINE as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. HISHAM'S PALACE, JERICHO: Ruins of an 8th-century desert palace: rows of slender stone columns and re-erected arches of pale limestone around a courtyard, carved floral stucco panels and low walls, with palm trees.
2. NABLUS CLOCK TOWER: A slender square clock tower of pale limestone in a market square, with a clock face without numerals on each side near the top, small arched openings and a little balcony below a pointed cap.
3. STONE VILLAGE HOUSE AND TERRACES OF BATTIR: A cubic village house of pale limestone with a small dome on its flat roof, an arched doorway and an outside stair, set on hillside farming terraces held by dry-stone walls, with olive trees.
4. TRADITIONAL OLIVE-OIL SOAP WORKSHOP, NABLUS: An old two-storey stone soap workshop of pale limestone with a wide arched doorway and small arched windows; in front of it and seen through the doorway stand tall hollow cone-shaped towers built of stacked white soap bars left to dry, like little white beehive towers, with a few big olive-oil jars beside them.
5. MAR SABA MONASTERY: A fortress-like monastery clinging to the cliff of a desert gorge: massive buttressed sand-coloured walls stepping down the rock face, small blue domes with crosses and two square watchtowers.
6. MURAD CASTLE AT SOLOMON'S POOLS, NEAR BETHLEHEM: A small rectangular stone fort with a crenellated wall, a square tower at each of its four corners and an arched gate, standing beside a huge rectangular stone-lined water reservoir set among pine trees and terraced hills.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z80: Irak yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-IQ-6 = ulke-IQ-1 (Kamış mudhif evi).
Ekler: `www/gorsel/ulke-IQ-1.webp`, `www/gorsel/ulke-IQ-2.webp`.
Kesim: 1 yapi-IQ-1, 2 yapi-IQ-2, 3 yapi-IQ-3, 4 yapi-IQ-4, 5 yapi-IQ-5 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z80: 5 FAMOUS LANDMARKS OF IRAQ as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. ZIGGURAT OF UR: A huge stepped mud-brick platform: a massive sloping lower terrace of tan baked brick with buttressed walls, and three monumental staircases converging at a gate tower at the front; flat desert around.
2. ISHTAR GATE, BABYLON: A tall fortified gate with crenellated towers, completely faced in deep cobalt-blue glazed bricks, decorated with rows of golden-yellow striding bulls and dragon-like creatures and bands of white rosettes.
3. MALWIYA SPIRAL MINARET, SAMARRA: A giant sand-coloured brick tower shaped like a cone, wrapped by a wide spiral ramp that winds five times around the outside up to a small round pavilion at the top.
4. ERBIL CITADEL: A flat-topped oval mound rising high above the city, its rim completely lined with a continuous wall of ochre brick house fronts, with a big arched gate and a ramp leading up.
5. ARCH OF CTESIPHON (TAQ KASRA): The ruin of a Persian palace: one colossal parabolic brick vault, open at the front like a giant tunnel mouth, beside a tall wall of blind arcades in six tiers; warm yellow brick.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z81: İran yapıları (4 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-IR-2 = ulke-IR-1 (Siose Pol), yapi-IR-5 = ulke-IR-2 (Yezd rüzgâr kuleleri).
Ekler: `www/gorsel/ulke-IR-1.webp`, `www/gorsel/ulke-IR-2.webp`.
Kesim: 1 yapi-IR-1, 2 yapi-IR-3, 3 yapi-IR-4, 4 yapi-IR-6 (her biri en büyük kenar 256 px); 5, 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z81: 4 FAMOUS LANDMARKS OF IRAN as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 5, 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. GATE OF ALL NATIONS, PERSEPOLIS: A ruined monumental gateway of grey limestone: two pairs of colossal winged bulls with bearded human heads guarding the openings, and a few very tall fluted columns still standing, on a stone terrace reached by a double staircase.
2. AZADI TOWER, TEHRAN: GENERIC SILHOUETTE ONLY: a white marble tower shaped like an upside-down letter Y: four splayed legs sweeping up into a tall shaft, with a pointed arch between the legs and a turquoise ribbed pattern under the arch.
3. SHEIKH LOTFOLLAH MOSQUE, ISFAHAN: A small mosque without any minaret: a single low dome covered in cream-and-pink tiles with blue arabesques, above a recessed portal lined with deep-blue honeycomb tilework. Tile patterns abstract, no calligraphy.
4. BAM CITADEL: An immense mud-brick citadel: tiers of crenellated adobe walls and dozens of rounded towers climbing a rocky hill to a governor's keep at the top, all in the same warm clay colour.
5. EMPTY.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z82: Özbekistan yapıları (6 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-UZ-1.webp`, `www/gorsel/ulke-UZ-2.webp`.
Kesim: 1 yapi-UZ-1, 2 yapi-UZ-2, 3 yapi-UZ-3, 4 yapi-UZ-4, 5 yapi-UZ-5, 6 yapi-UZ-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z82: 6 FAMOUS LANDMARKS OF UZBEKISTAN as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. REGISTAN, SAMARKAND: A grand madrasa façade facing a square: a huge pointed-arch portal covered in blue, turquoise and gold tile mosaics, flanked by two slender round towers, with a ribbed turquoise dome behind. Abstract geometric and floral tile patterns only, no script, no figures.
2. ARK OF BUKHARA: A fortress on a mound with enormously high, sloping, bulging walls of tan brick with rounded buttress-bastions, and a monumental gate flanked by two towers linked by an arcaded gallery.
3. ITCHAN KALA WALLS, KHIVA: A wavy line of high mud-brick city walls with rounded bastions and crenellations, a twin-towered brick gate with turquoise-capped domes, and behind it a fat, short, unfinished tower entirely banded in turquoise, blue and green glazed tiles.
4. KALYAN MINARET, BUKHARA: A very tall round minaret of honey-coloured baked brick, tapering upward, wrapped in a dozen bands of different geometric brick patterns and one band of turquoise tiles, topped by a lantern gallery of sixteen arches with a projecting cornice.
5. DOMED BAZAAR (TOQI ZARGARON), BUKHARA: A low brick trading hall at a crossroads: one large central dome surrounded by a cluster of many small domes like bubbles, with tall pointed-arch entrances on four sides; plain sandy brick.
6. TASHKENT TV TOWER: GENERIC SILHOUETTE ONLY: a tall lattice-and-concrete tower standing on three inclined legs, with a pod of observation decks halfway up and a long striped antenna.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z83: Afganistan yapıları (6 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-AF-1.webp`, `www/gorsel/ulke-AF-2.webp`.
Kesim: 1 yapi-AF-1, 2 yapi-AF-2, 3 yapi-AF-3, 4 yapi-AF-4, 5 yapi-AF-5, 6 yapi-AF-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z83: 6 FAMOUS LANDMARKS OF AFGHANISTAN as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. HERAT CITADEL: A long citadel on a mound with massive rounded brick towers and high curtain walls of pale ochre fired brick, one tower banded with a pattern of blue glazed tiles.
2. DARUL AMAN PALACE, KABUL: A large neoclassical U-shaped palace of pale stone on a low hill, three storeys of arched windows, with four domed corner towers and a central domed entrance bay; grey-green metal domes.
3. MINARET OF JAM: A solitary, very tall, slender, tapering minaret of yellow baked brick standing in a narrow mountain valley beside a river, on an octagonal base, its surface covered in intricate geometric brick lacework with one band of turquoise glaze. Patterns abstract, no script.
4. ARCH OF BOST (QALA-E-BOST): A lone, tall, slender pointed arch of decorated baked brick standing by itself amid ruins, its surface covered in geometric brick patterns.
5. GREAT MOSQUE OF HERAT: A mosque with a vast courtyard and a towering portal, every surface covered in glittering blue, turquoise and white floral tile mosaics, with two round tiled minarets with small domed tops. Tile patterns abstract, no calligraphy.
6. BAND-E AMIR LAKES: A chain of deep sapphire-blue mountain lakes held back by natural white travertine dams, set between bare pink and ochre cliffs.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z84: Pakistan yapıları (6 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-PK-1.webp`, `www/gorsel/ulke-PK-2.webp`.
Kesim: 1 yapi-PK-1, 2 yapi-PK-2, 3 yapi-PK-3, 4 yapi-PK-4, 5 yapi-PK-5, 6 yapi-PK-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z84: 6 FAMOUS LANDMARKS OF PAKISTAN as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. MINAR-E-PAKISTAN, LAHORE: GENERIC SILHOUETTE ONLY: a tall white tower rising from a base shaped like an opening flower with petals; a fluted tapering shaft with stacked balconies and a small dome on top, on a raised platform.
2. BADSHAHI MOSQUE, LAHORE: A vast red sandstone mosque with three bulbous white marble domes, a huge arched entrance portal, and four tall octagonal red minarets at the corners of the courtyard, each topped by a white marble canopy. Small golden finials, as on the real building.
3. ALAMGIRI GATE, LAHORE FORT: A huge fortress gate with two massive semicircular fluted bastions flanking a tall pointed arch, each bastion crowned by a small domed pavilion and with lotus-petal mouldings at the base; pink-red stone.
4. DERAWAR FORT: A square desert fortress with forty enormous round bastions of red-brown brick standing shoulder to shoulder, each patterned with geometric brickwork bands, rising from sand dunes.
5. MOHENJO-DARO: The excavated ruins of a Bronze Age brick city: a grid of low baked-brick walls and lanes, a large rectangular sunken brick pool with steps, and a rounded brick mound at the top.
6. FAISAL MOSQUE, ISLAMABAD: GENERIC SILHOUETTE: a white mosque shaped like a desert tent, with a faceted eight-sided sloping concrete shell roof and no dome, and four tall needle-thin pencil minarets at the corners with small crescent finials; green hills behind.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z85: Hindistan yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-IN-2 = ulke-IN-1 (Hava Mahal).
Ekler: `www/gorsel/ulke-IN-1.webp`, `www/gorsel/ulke-IN-2.webp`.
Kesim: 1 yapi-IN-1, 2 yapi-IN-3, 3 yapi-IN-4, 4 yapi-IN-5, 5 yapi-IN-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z85: 5 FAMOUS LANDMARKS OF INDIA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. TAJ MAHAL, AGRA: A white marble mausoleum on a square platform: a big onion-shaped central dome with four small domed kiosks around it, a tall pointed-arch recess on each side, and four slim white minarets at the platform corners; a long reflecting pool in front. No script bands.
2. RED FORT, DELHI: A long fortress wall of deep red sandstone with a great gate: two octagonal towers flanking the entrance, a row of small white-domed kiosks and slender red turrets along the top, and scalloped battlements.
3. MYSORE PALACE: A three-storey palace of grey granite with deep-pink marble domes, a five-storey central tower with a gilded dome, and a long façade of scalloped arches and bay windows.
4. HOWRAH BRIDGE, KOLKATA: A huge silvery steel cantilever truss bridge with two tall tower sections and a dense web of girders, with no piers in the water, crossing a wide brown river with small boats.
5. KONARK SUN TEMPLE: A 13th-century stone temple shaped like a giant chariot: a pyramid-roofed hall of dark weathered stone standing on a platform carved with twelve pairs of enormous ornate stone wheels. Wall carvings simplified to abstract texture.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z86: Bangladeş yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-BD-6 = ulke-BD-2 (Sundarbans).
Ekler: `www/gorsel/ulke-BD-1.webp`, `www/gorsel/ulke-BD-2.webp`.
Kesim: 1 yapi-BD-1, 2 yapi-BD-2, 3 yapi-BD-3, 4 yapi-BD-4, 5 yapi-BD-5 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z86: 5 FAMOUS LANDMARKS OF BANGLADESH as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. AHSAN MANZIL (PINK PALACE), DHAKA: A bright pink two-storey riverside palace with white trim, a grand open staircase descending from the upper veranda to the lawn, arcaded verandas, and a large ribbed dome on an octagonal drum in the centre.
2. LALBAGH FORT, DHAKA: A tall three-storey arched Mughal gateway with slender corner turrets topped by small cupolas, set in a long red-brick wall, with a garden in front.
3. SIXTY DOME MOSQUE, BAGERHAT: A long, low, thick-walled mosque of dark red brick with a roof of many small identical domes in rows, four round tapering corner towers with rounded caps, and eleven pointed-arch doorways.
4. NATIONAL PARLIAMENT HOUSE, DHAKA: GENERIC SILHOUETTE ONLY: a monumental fortress-like concrete building of clustered cylinders and blocks, pierced by giant geometric cut-outs (circles, triangles and rectangles), rising from an artificial lake.
5. SOMAPURA MAHAVIHARA RUINS, PAHARPUR: The ruin of a giant ancient brick monastery: a stepped pyramid-like mound of red brick terraces rising in three tiers from a huge square courtyard lined with low cell walls.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z87: Myanmar yapıları (6 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-MM-1.webp`, `www/gorsel/ulke-MM-2.webp`.
Kesim: 1 yapi-MM-1, 2 yapi-MM-2, 3 yapi-MM-3, 4 yapi-MM-4, 5 yapi-MM-5, 6 yapi-MM-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z87: 6 FAMOUS LANDMARKS OF MYANMAR as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. U BEIN BRIDGE, AMARAPURA: A very long, slightly crooked footbridge of weathered dark teak: hundreds of tall thin wooden posts standing in a shallow lake, carrying a narrow plank walkway with a few small roofed rest pavilions.
2. TEMPLES OF BAGAN: A red-brick temple on a square base with receding terraces, rising to a tall, curved, corn-cob-shaped tower with a slim gilded spire, small corner stupas and arched porches; more small pagoda spires in the misty plain behind.
3. MANDALAY PALACE WALLS AND MOAT: A long straight crenellated wall of red brick along a wide moat, with white-edged battlements and bastions carrying tall multi-tiered dark-red-and-gold wooden spire roofs, and a white bridge to the gate.
4. STILT HOUSES OF INLE LAKE: Wooden and bamboo houses standing on tall stilts above calm lake water, with woven bamboo walls, thatch or rusty tin roofs, small ladders and a long narrow canoe tied below.
5. KARAWEIK PALACE, YANGON: GENERIC SILHOUETTE ONLY: a palace-like hall built on the backs of two giant golden mythical birds floating on a lake, their heads raised at the prow, with a multi-tiered golden spire roof on top.
6. HSINBYUME WHITE PAGODA, MINGUN: A brilliant all-white pagoda rising from seven concentric wavy terraces that look like rippling waves or whipped cream, with a slender white-and-gold spire at the centre.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z88: Tayland yapıları (6 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-TH-1.webp`, `www/gorsel/ulke-TH-2.webp`.
Kesim: 1 yapi-TH-1, 2 yapi-TH-2, 3 yapi-TH-3, 4 yapi-TH-4, 5 yapi-TH-5, 6 yapi-TH-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z88: 6 FAMOUS LANDMARKS OF THAILAND as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. WAT ARUN, BANGKOK: A tall central tower shaped like a stepped, tapering corn cob, surrounded by four smaller matching towers, all encrusted with tiny pieces of coloured porcelain forming flower patterns on white, with steep staircases and slim spire tips.
2. GRAND PALACE (CHAKRI MAHA PRASAT), BANGKOK: A long white European-style palace building with arched windows and columns, unexpectedly crowned by three ornate Thai tiered roofs in green and orange tiles, each with a tall slender gilded spire.
3. GIANT SWING, BANGKOK: A towering bright-red wooden frame: two slightly inward-leaning round teak pillars joined at the top by an ornately carved curved crossbar, standing on a white stone base; just the frame, no swing.
4. TRADITIONAL THAI TEAK STILT HOUSE: A dark teak house raised high on stilts, with steep, gently curving gable roofs whose bargeboards end in upturned hooked tips, panelled walls that lean slightly inward, and an open terrace.
5. AYUTTHAYA RUINS (WAT CHAIWATTHANARAM): Brick ruins by a river: a tall central corn-cob tower of weathered red brick on a stepped base, ringed by eight smaller pointed chapel-towers.
6. KO TAPU SEA STACK, PHANG NGA BAY: A tall limestone sea stack shaped like a nail driven into emerald-green water, narrow at the waterline and wider at the top, crowned with bushes, in front of jungle-covered cliffs.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z89: Malezya yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-MY-1 = ulke-MY-1 (Petronas İkiz Kuleleri).
Ekler: `www/gorsel/ulke-MY-1.webp`, `www/gorsel/ulke-MY-2.webp`.
Kesim: 1 yapi-MY-2, 2 yapi-MY-3, 3 yapi-MY-4, 4 yapi-MY-5, 5 yapi-MY-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z89: 5 FAMOUS LANDMARKS OF MALAYSIA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. SULTAN ABDUL SAMAD BUILDING, KUALA LUMPUR: A long two-storey red-brick building with white-banded horseshoe and pointed arches along arcaded verandas, a tall central clock tower with a shiny copper onion dome, and two smaller round stair towers with copper domes.
2. TRADITIONAL MALAY WOODEN HOUSE: A timber house raised on posts with a steep roof with long gables, carved wooden fretwork panels along the eaves, windows with shutters reaching the floor, and a front stair leading to a porch.
3. PUTRA MOSQUE, PUTRAJAYA: GENERIC SILHOUETTE: a mosque built of rose-pink granite with a large pink patterned main dome and smaller domes, standing partly over a lake, with one very tall slim minaret in five tiers and small crescent finials.
4. A FAMOSA GATE, MALACCA: A small, lone, ruined stone gatehouse of dark weathered blocks: a single arched doorway with a plain stone panel above it, at the foot of a green hill.
5. MOUNT KINABALU: A massive granite mountain whose bare grey summit plateau bristles with jagged rock spikes and horns, rising above thick green rainforest and a belt of clouds.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z90: Endonezya yapıları (6 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-ID-1.webp`, `www/gorsel/ulke-ID-2.webp`.
Kesim: 1 yapi-ID-1, 2 yapi-ID-2, 3 yapi-ID-3, 4 yapi-ID-4, 5 yapi-ID-5, 6 yapi-ID-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z90: 6 FAMOUS LANDMARKS OF INDONESIA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. BOROBUDUR: A colossal dark-grey stone monument shaped like a wide, low stepped pyramid: square terraces below, round terraces above carrying rings of bell-shaped perforated stone stupas, and one big bell-shaped stupa at the summit.
2. NATIONAL MONUMENT (MONAS), JAKARTA: GENERIC SILHOUETTE ONLY: a tall slim white marble obelisk rising from a wide square cup-shaped platform, topped by a gilded bronze flame.
3. MINANGKABAU HORNED-ROOF HOUSE (RUMAH GADANG): A long wooden house on stilts with a dramatic multi-tiered roof that sweeps up at both ends into sharp points like buffalo horns, its walls covered in carved and painted floral panels in red, black and gold.
4. TORAJA BOAT-ROOF HOUSE (TONGKONAN): A wooden house on tall piles with an enormous saddle-shaped roof of layered bamboo that curves up high at the front and back like the prow and stern of a boat, the front wall carved and painted with geometric patterns in red, black and white.
5. PRAMBANAN: A group of tall, sharply pointed temple towers of dark volcanic stone, the central one tallest, each a steep stack of ridged tiers with small bell-like finials, on a raised platform.
6. JAM GADANG CLOCK TOWER, BUKITTINGGI: A white four-sided clock tower with a clock face without numerals on each side, standing in a square, uniquely topped with a miniature horned Minangkabau roof.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z91: Filipinler yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-PH-6 = ulke-PH-1 (Çikolata Tepeleri).
Ekler: `www/gorsel/ulke-PH-1.webp`, `www/gorsel/ulke-PH-2.webp`.
Kesim: 1 yapi-PH-1, 2 yapi-PH-2, 3 yapi-PH-3, 4 yapi-PH-4, 5 yapi-PH-5 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z91: 5 FAMOUS LANDMARKS OF THE PHILIPPINES as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. BAHAY KUBO NIPA HUT: A small cube-shaped hut on bamboo stilts with woven bamboo walls, a steep thatched palm-leaf roof, wide windows propped open with sticks, and a bamboo ladder to the door.
2. BANAUE RICE TERRACES: A steep green mountainside carved into dozens of narrow curved rice terraces like a giant staircase, each step edged by a mud-and-stone wall and filled with bright green rice or mirror-like water, with one small thatched hut on stilts with a pyramid roof standing on a terrace.
3. PAOAY CHURCH: A massive coral-stone church whose side walls are propped by enormous stepped scroll-shaped buttresses, with a triangular façade topped by small pinnacles and a cross, and a separate three-storey bell tower like a pagoda; weathered grey-brown.
4. HERITAGE HOUSES OF VIGAN: A row of two-storey Spanish-colonial houses on a cobbled street: thick stone ground floors with big arched doors, and wooden upper floors with long rows of sliding windows glazed with translucent shell panes, under red tile roofs.
5. MARANAO TOROGAN HOUSE: A large wooden royal house on thick tree-trunk posts set on boulders, with a soaring steep roof, and floor beams ending in big wing-like carved prows painted with swirling fern and serpent motifs in bright colours.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z92: Vietnam yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-VN-6 = ulke-VN-1 (Ha Long Körfezi).
Ekler: `www/gorsel/ulke-VN-1.webp`, `www/gorsel/ulke-VN-2.webp`.
Kesim: 1 yapi-VN-1, 2 yapi-VN-2, 3 yapi-VN-3, 4 yapi-VN-4, 5 yapi-VN-5 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z92: 5 FAMOUS LANDMARKS OF VIETNAM as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. JAPANESE COVERED BRIDGE, HOI AN: A short covered wooden bridge with a gently arched roof of dark curved tiles, ochre-pink stone piers over a narrow canal, and a small projecting pavilion on one side.
2. MERIDIAN GATE (NGO MON), HUE: A massive U-shaped stone gate base with five entrances, carrying on top an elegant long wooden pavilion with two tiers of golden-yellow and green glazed tile roofs with upturned corners.
3. ONE PILLAR PAGODA, HANOI: A small square wooden pagoda with a curved tiled roof with upturned corners, balanced on a single stone pillar rising out of a square lotus pond and braced by wooden struts, like a lotus flower on its stem; reached by a little stair.
4. TURTLE TOWER, HANOI: A small three-tiered old stone tower on a tiny grassy islet in a lake: pointed arched openings on the lower floors and a small square top storey with a battlement-like edge; grey mossy stone.
5. DRAGON BRIDGE, DA NANG: GENERIC SILHOUETTE ONLY: a road bridge whose arch is a long golden-yellow steel dragon, its body undulating in three humps along the deck with the head raised at one end.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z93: Çin yapıları (6 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-CN-1.webp`, `www/gorsel/ulke-CN-2.webp`.
Kesim: 1 yapi-CN-1, 2 yapi-CN-2, 3 yapi-CN-3, 4 yapi-CN-4, 5 yapi-CN-5, 6 yapi-CN-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z93: 6 FAMOUS LANDMARKS OF CHINA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. GREAT WALL OF CHINA: A battlemented grey stone-and-brick wall, wide enough to walk on, snaking up and down along steep green mountain ridges, punctuated by square two-storey watchtowers with arched windows.
2. HALL OF SUPREME HARMONY, FORBIDDEN CITY, BEIJING: A grand imperial hall on a three-tiered white marble terrace with balustrades: red walls and columns, and a huge double-eaved hipped roof of golden-yellow glazed tiles with upturned corners.
3. TEMPLE OF HEAVEN, BEIJING: A circular wooden hall with three stacked conical roofs of deep blue glazed tiles, each smaller than the one below, topped by a gilded knob, with red columns, standing on a three-tiered round white marble terrace.
4. FUJIAN TULOU ROUND HOUSE: A huge ring-shaped fortified communal house: a thick, high rammed-earth wall in yellow-brown, three to four storeys, windowless at the bottom, with a single gate, a dark tiled roof all round and an open circular courtyard in the middle.
5. BELL TOWER OF XI'AN: A square brick base pierced by arched passages, carrying a two-storey wooden tower with three tiers of dark green glazed eaves with upturned corners, red columns and a golden knob on top.
6. ZHANGJIAJIE SANDSTONE PILLARS: A cluster of immensely tall, thin sandstone pillars rising straight up like stone skyscrapers, with pine trees clinging to their tops and ledges and soft mist drifting between them.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z94: Güney Kore yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-KR-2 = ulke-KR-1 (Hanok evleri).
Ekler: `www/gorsel/ulke-KR-1.webp`, `www/gorsel/ulke-KR-2.webp`.
Kesim: 1 yapi-KR-1, 2 yapi-KR-3, 3 yapi-KR-4, 4 yapi-KR-5, 5 yapi-KR-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z94: 5 FAMOUS LANDMARKS OF SOUTH KOREA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. GWANGHWAMUN GATE, GYEONGBOKGUNG PALACE, SEOUL: A palace gate: a tall stone base with three arched gateways carrying a two-storey wooden pavilion with wide, gently curved grey-tiled roofs and eaves painted in green, red and blue patterns.
2. CHEOMSEONGDAE OBSERVATORY, GYEONGJU: A small stone tower shaped like a milk bottle: a cylindrical body of grey granite blocks that curves gently inward toward the top, a small square window halfway up, and a square frame of stone beams on top.
3. HWAHONGMUN WATER GATE, HWASEONG FORTRESS, SUWON: A stone city wall crossing a stream on seven stone arches, topped by an elegant wooden pavilion with a curved grey-tiled roof and painted eaves, with battlements on both sides.
4. BULGUKSA TEMPLE, GYEONGJU: A wooden temple hall with a curved grey-tiled roof raised on a high stone terrace, reached by two stone stairways shaped like arched bridges; beside it a very ornate granite pagoda with stairs, railings and an eight-sided top.
5. NAMSAN TOWER, SEOUL: GENERIC SILHOUETTE ONLY: a concrete communications tower on a wooded hilltop with a multi-deck round observation pod and a tall red-and-white antenna.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z95: Japonya yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-JP-2 = ulke-JP-2 (Fuji Dağı).
Ekler: `www/gorsel/ulke-JP-1.webp`, `www/gorsel/ulke-JP-2.webp`.
Kesim: 1 yapi-JP-1, 2 yapi-JP-3, 3 yapi-JP-4, 4 yapi-JP-5, 5 yapi-JP-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z95: 5 FAMOUS LANDMARKS OF JAPAN as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. HIMEJI CASTLE: A brilliant white castle on a stone rampart base: a six-tiered main keep with layered grey-tiled roofs, curved and triangular gables on each level, linked to three smaller white towers.
2. FLOATING TORII GATE OF ITSUKUSHIMA, MIYAJIMA: A giant vermilion-orange wooden gate standing in the sea at high tide: two massive main pillars each braced by two smaller legs, and a double curved top beam with a dark roof ridge.
3. GOLDEN PAVILION (KINKAKU-JI), KYOTO: A three-storey pavilion at the edge of a pond, its top two storeys completely covered in gold leaf, with wide shingled roofs and a small golden bird ornament on top; reflected in the water, with pine trees.
4. KINTAI BRIDGE, IWAKUNI: A wooden footbridge of five consecutive arches leaping across a wide shallow river on four massive boat-shaped stone piers; the three middle arches steep and humped.
5. GASSHO THATCHED FARMHOUSE, SHIRAKAWA-GO: A big farmhouse with an enormously steep, thick thatched A-shaped roof that almost reaches the ground, three rows of small paper-screen windows in the gable end, and a little snow on the roof.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z96: Rusya yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-RU-5 = ulke-RU-2 (Oymalı ahşap izba).
Ekler: `www/gorsel/ulke-RU-1.webp`, `www/gorsel/ulke-RU-2.webp`.
Kesim: 1 yapi-RU-1, 2 yapi-RU-2, 3 yapi-RU-3, 4 yapi-RU-4, 5 yapi-RU-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z96: 5 FAMOUS LANDMARKS OF RUSSIA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. SAINT BASIL'S CATHEDRAL, MOSCOW: Eight onion-domed tower-chapels of red brick with white trim clustered around a taller central tent-roofed spire, each topped by a differently patterned, brightly coloured onion dome: swirled, striped, zigzag and diamond-studded in green, blue, red, yellow and white. Small golden Orthodox crosses on the domes, as on the real building.
2. WINTER PALACE, SAINT PETERSBURG: A very long three-storey baroque palace painted pale sea-green with white columns and golden ornaments, rows of tall arched windows, and a balustraded roofline lined with urns.
3. KIZHI WOODEN CHURCH OF THE TRANSFIGURATION: A tall wooden church built entirely of weathered silver-grey logs, rising in tiers like a pyramid of twenty-two small onion domes of different sizes, each covered in silvery wooden shingles and set on a curved barrel-shaped gable, with the largest dome at the very top; small wooden Orthodox crosses on the domes, as on the real building. It stands on a low grassy lake shore.
4. BOLSHOI THEATRE, MOSCOW: A neoclassical theatre in cream and white with a grand portico of eight tall columns and a triangular pediment, topped by a bronze chariot drawn by four horses.
5. SOYEMBIKA TOWER, KAZAN: A seven-tiered tower of red-brown brick, each tier narrower than the one below (three square, then octagonal), ending in a green spire with a small golden crescent, as on the real building; it leans noticeably to one side.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z97: Kanada yapıları (6 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-CA-1.webp`, `www/gorsel/ulke-CA-2.webp`.
Kesim: 1 yapi-CA-1, 2 yapi-CA-2, 3 yapi-CA-3, 4 yapi-CA-4, 5 yapi-CA-5, 6 yapi-CA-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z97: 6 FAMOUS LANDMARKS OF CANADA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. NIAGARA FALLS (HORSESHOE FALLS): A giant horseshoe-shaped waterfall: a wide curved curtain of green-white water plunging into a cloud of mist, with a small rainbow in the spray and a tiny boat far below.
2. CHATEAU FRONTENAC, QUEBEC CITY: A huge castle-like hotel on a cliff above a river: tall red-brown brick walls, a massive central tower, many round turrets, and steep green copper roofs with rows of dormer windows.
3. CN TOWER, TORONTO: GENERIC SILHOUETTE ONLY: an extremely tall slim concrete tower with a three-winged tapering shaft, a doughnut-shaped pod two-thirds of the way up and a long antenna spire.
4. PEACE TOWER, PARLIAMENT HILL, OTTAWA: A tall slender Gothic-revival clock tower of sandy stone with a clock face without numerals on each side, pointed arches and pinnacles and a steep green copper pyramid roof, attached to a long building with green copper roofs.
5. PEGGY'S COVE LIGHTHOUSE: A classic white octagonal lighthouse tapering upward to a red lantern room, standing alone on huge, smooth, wave-worn granite boulders by the ocean.
6. NOTRE-DAME BASILICA, MONTREAL: A grey limestone Gothic-revival basilica with two tall square twin towers with pinnacles, and three tall pointed arches forming the entrance porch, with small crosses on the towers; niche statues simplified.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z98: ABD yapıları (4 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-US-1 = ulke-US-1 (Özgürlük Heykeli), yapi-US-2 = ulke-US-2 (Büyük Kanyon).
Ekler: `www/gorsel/ulke-US-1.webp`, `www/gorsel/ulke-US-2.webp`.
Kesim: 1 yapi-US-3, 2 yapi-US-4, 3 yapi-US-5, 4 yapi-US-6 (her biri en büyük kenar 256 px); 5, 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z98: 4 FAMOUS LANDMARKS OF THE UNITED STATES as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 5, 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. GOLDEN GATE BRIDGE, SAN FRANCISCO: A long suspension bridge painted orange-red, with two tall art-deco towers with stepped portals, great drooping main cables and vertical suspender ropes, crossing a blue strait with low fog.
2. WHITE HOUSE, WASHINGTON: A white neoclassical mansion with a semicircular columned porch in the middle of its façade, rows of windows with alternating pediments, a balustraded flat roof, a green lawn and a fountain.
3. EMPIRE STATE BUILDING, NEW YORK: GENERIC SILHOUETTE ONLY: a tall grey art-deco skyscraper rising in symmetrical setbacks to a slim stepped crown and a needle mast.
4. WASHINGTON MONUMENT: A plain, very tall four-sided white marble obelisk with a small pyramid tip, standing on a low grassy mound and reflected in a long rectangular pool.
5. EMPTY.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z99: Meksika yapıları (6 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Ekler: `www/gorsel/ulke-MX-1.webp`, `www/gorsel/ulke-MX-2.webp`.
Kesim: 1 yapi-MX-1, 2 yapi-MX-2, 3 yapi-MX-3, 4 yapi-MX-4, 5 yapi-MX-5, 6 yapi-MX-6 (her biri en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z99: 6 FAMOUS LANDMARKS OF MEXICO as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. PYRAMID OF KUKULKAN, CHICHEN ITZA: A square stepped pyramid of pale grey limestone with nine sloping terraces, a wide steep stairway up the middle of each of its four sides, and a small square temple block on the flat top; carved serpent heads at the foot of one stair.
2. PYRAMID OF THE SUN, TEOTIHUACAN: An enormous, broad stepped pyramid of dark volcanic stone with five sloping tiers and one central stairway rising in flights, flat-topped with no building on it, beside a wide ancient avenue.
3. PALACIO DE BELLAS ARTES, MEXICO CITY: A palatial white marble building mixing art nouveau and neoclassical styles: a curved columned entrance front, and a roof of three domes, the central one large, glazed in shimmering orange-to-yellow tiles like fish scales, with a small sculpted finial.
4. CHAPULTEPEC CASTLE, MEXICO CITY: A neoclassical castle on a wooded hilltop: long terraces with black-and-white chequered floors, arcades of round arches, a central lookout tower and grey-white walls.
5. MEXICO CITY METROPOLITAN CATHEDRAL: A wide grey-stone baroque cathedral with two massive bell towers topped by bell-shaped caps with small crosses, a richly carved central portal, and a central dome with a lantern.
6. COLOURFUL HILLSIDE HOUSES OF GUANAJUATO: A steep hillside packed with small cube-shaped houses stacked above one another, each painted a different vivid colour (pink, yellow, orange, blue, green), with narrow stairways between them.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z100: Kolombiya yapıları (4 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-CO-1 = ulke-CO-2 (Balkonlu evler), yapi-CO-6 = ulke-CO-1 (Kokora Vadisi).
Ekler: `www/gorsel/ulke-CO-1.webp`, `www/gorsel/ulke-CO-2.webp`.
Kesim: 1 yapi-CO-2, 2 yapi-CO-3, 3 yapi-CO-4, 4 yapi-CO-5 (her biri en büyük kenar 256 px); 5, 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z100: 4 FAMOUS LANDMARKS OF COLOMBIA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 5, 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. CASTILLO SAN FELIPE DE BARAJAS, CARTAGENA: A sprawling, low, hill-hugging fortress of sloping grey-brown stone walls stacked in angular terraces up a hill, with ramps, parapets and small domed sentry boxes.
2. LAS LAJAS SANCTUARY: A grey-and-white neo-Gothic church with pointed spires built straight out of a canyon wall, joined to the opposite side by a tall two-arched stone bridge over a river far below, with small crosses on the spires.
3. CLOCK TOWER GATE, CARTAGENA: A yellow-ochre city gate with three arched doorways in the old wall, topped by a tall slender octagonal clock tower with a pointed spire; clock faces without numerals.
4. COFFEE-REGION FARMHOUSE (FINCA): A one-storey farmhouse with whitewashed walls, a red clay-tile roof, and a wraparound veranda with brightly painted red and blue wooden railings, posts and doors, hung with flower baskets, among coffee bushes and banana plants.
5. EMPTY.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z101: Peru yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-PE-1 = ulke-PE-1 (Machu Picchu).
Ekler: `www/gorsel/ulke-PE-1.webp`, `www/gorsel/ulke-PE-2.webp`.
Kesim: 1 yapi-PE-2, 2 yapi-PE-3, 3 yapi-PE-4, 4 yapi-PE-5, 5 yapi-PE-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z101: 5 FAMOUS LANDMARKS OF PERU as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. SACSAYHUAMAN WALLS, CUSCO: Three parallel zigzag terrace walls of colossal grey limestone boulders, each stone a different many-cornered shape yet fitted together perfectly without mortar, with a trapezoid doorway.
2. UROS FLOATING REED ISLANDS, LAKE TITICACA: A small floating island made of layered golden reeds, with tiny reed huts with arched roofs, a reed lookout tower, and a reed boat whose two prows curl up into puma heads.
3. Q'ESWACHAKA INCA ROPE BRIDGE: A narrow hanging footbridge woven entirely from golden grass ropes: thick braided floor cables and handrail cables with a web of thin side ropes, sagging across a deep river gorge between stone abutments.
4. CHAN CHAN ADOBE CITY: Long, high, smooth adobe walls of a vast mud city in the desert, decorated with raised friezes of repeating fish, waves and seabirds and with net-like diamond lattice openings.
5. RAINBOW MOUNTAIN (VINICUNCA): A bare mountain ridge striped along its whole length in bands of natural colour (rust red, turquoise, mustard yellow, lavender and white) like a layered cake, under a blue sky.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z102: Brezilya yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-BR-1 = ulke-BR-2 (Şeker Somunu Dağı).
Ekler: `www/gorsel/ulke-BR-1.webp`, `www/gorsel/ulke-BR-2.webp`.
Kesim: 1 yapi-BR-2, 2 yapi-BR-3, 3 yapi-BR-4, 4 yapi-BR-5, 5 yapi-BR-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z102: 5 FAMOUS LANDMARKS OF BRAZIL as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. LAPA ARCHES (CARIOCA AQUEDUCT), RIO DE JANEIRO: A long white aqueduct of two tiers of round arches striding across a city square, with a little yellow tram riding along its top.
2. PELOURINHO HOUSES, SALVADOR: A steep cobbled street lined with tall, narrow colonial town houses, each painted a different pastel colour (blue, yellow, pink, green), with white window frames, wrought-iron balconies and red tile roofs.
3. AMAZON THEATRE, MANAUS: A pink-and-white Renaissance-revival opera house with a columned portico and balcony, crowned by a large dome covered in thousands of glazed tiles in a green, yellow and blue mosaic, with rainforest green around it.
4. NATIONAL CONGRESS, BRASILIA: GENERIC SILHOUETTE ONLY: two slim identical white slab towers standing side by side, joined by a bridge, on a long flat platform that carries two large white bowls, one a dome and the other an upturned saucer.
5. CHURCH OF SAINT FRANCIS OF ASSISI, OURO PRETO: A small baroque church with white walls and grey-gold soapstone trim, two round cylindrical bell towers with onion caps and small crosses, and a curved façade with a carved medallion over the door.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

### Z103: Arjantin yapıları (5 hücre dolu, saydam)

Kullanıcı (29 Kasım 2026): "Haritalardaki her bölmeye o ülkedeki ünlü mimari yapılardan en az birer tane konulsun"; ülke başına 6 ayrı yapı, simgeler gerçekteki gibi, insan ve yazı yok (YAPI-SARTNAME.md).
Yeniden çizilmeyenler (var olan resim kullanılır): yapi-AR-2 = ulke-AR-2 (Caminito renkli evleri).
Ekler: `www/gorsel/ulke-AR-1.webp`, `www/gorsel/ulke-AR-2.webp`.
Kesim: 1 yapi-AR-1, 2 yapi-AR-3, 3 yapi-AR-4, 4 yapi-AR-5, 5 yapi-AR-6 (her biri en büyük kenar 256 px); 6 boş.

```
STYLE FOR THIS SHEET: match the two attached objects exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same rich colours, level of detail and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into squares and are style references only: do not copy what they show.

Sheet Z103: 5 FAMOUS LANDMARKS OF ARGENTINA as map props for a cute top-down ghost-hunting game for children. TRANSPARENT background, grid 3 x 2 (512 px cells); top row left to right is 1-2-3, bottom row 4-5-6. ONE landmark per cell, drawn as a small friendly toy-like model of the real place: simplified, but with its true proportions and the distinctive features listed below, so that a child who knows the place recognises it at once. Each landmark stands on its own small rounded patch of ground (grass, paving stones, sand or water, a few bushes) like the attached objects; the ground patch is part of the object. Cells 6 stay completely EMPTY and transparent.
FRAMING IS CRITICAL: each object, including its ground patch, must fit completely inside the central 400 x 400 px of its 512 px cell, with at least 56 px of empty transparent space on EVERY side; nothing may touch or cross a cell border, and no cell may spill into the next one. Tall landmarks (towers, minarets) are drawn tall and narrow, wide ones (bridges, walls) wide and low; do not stretch anything to fill its cell.
RULES: NO people and no crowds anywhere, no worship scenes. NO text, letters, numerals, inscriptions, calligraphy, signs, logos or flags (clock faces have hands and tick marks only; tile and stone carving is abstract pattern). NO cast shadow outside the ground patch (the game draws it). Nothing scary, nothing damaged beyond what is described. Places of worship are drawn respectfully and accurately as architecture, with the small finials they really have (a crescent, a cross, a spire tip), small and not exaggerated. An entry that starts with GENERIC SILHOUETTE is a modern building: draw only its general recognisable outline, no fine facade detail, no logos, no lighting effects.
1. OBELISK OF BUENOS AIRES: A plain white four-sided obelisk with a pointed pyramid tip and a single tiny window on each side near the top, standing in the middle of a very wide avenue.
2. CASA ROSADA, BUENOS AIRES: A wide, symmetrical Italianate government palace painted salmon-pink, with a central arch linking its two halves, tiers of arched windows and loggias, balconies and a balustraded roof.
3. IGUAZU FALLS: A wide crescent of dozens of separate waterfalls pouring side by side over a two-step basalt cliff into a misty gorge, surrounded by dense green jungle, with a rainbow in the spray.
4. LES ECLAIREURS LIGHTHOUSE, USHUAIA: A small stout conical brick lighthouse painted in three bands, red, white and red, with a black lantern on top, standing on a bare rocky islet in a cold sea with snowy mountains behind.
5. LA POLVORILLA VIADUCT, SALTA: A gently curved steel-trestle railway viaduct on slender lattice piers, very high, crossing a dry, rust-coloured high-mountain gorge, with a small train on top.
6. EMPTY.
Same level of detail and the same drawing scale of bricks, tiles and plants in every cell. No text.
```

## 5. Kodlama notları (görev tanımı için)

### 5.1 Kesici (`araclar/gorsel_kes.py`)

| Pafta | Tablo | Kayıt |
|---|---|---|
| Z24 | `DOKU_PAFTALARI` | `'Z24': [(f'tema{n}-diken-taban', 'iki') for n in range(1, 7)]` |
| Z25 | `EK_PAFTALARI` | `'Z25': [(f'tema{n}-diken', 128) for n in range(1, 7)]` |
| Z26 | `EK_PAFTALARI` | `'Z26': [(f'tema{n}-kenar', 384) for n in range(1, 7)]` |
| Z27 | `EK_PAFTALARI` | `'Z27': [(f'aile-{a}-kenar', 384) for a in ('K', 'KS', 'KP', 'SH', 'SV', 'GA')]` |
| Z28 | `EK_PAFTALARI` + `DOKU_PAFTALARI` | `'Z28': [(f'aile-{a}-kenar', 384) for a in ('GDA', 'DA', 'KA', 'LA')] + [None, None]`; doku: `'Z28': [None, None, None, None, ('doku-lav-1', 'iki'), ('doku-lav-2', 'iki')]` |
| Z29 | `EK_PAFTALARI` | `'Z29': [('gol-sus-buz', 160), ('gol-sus-palmiye', 192), ('gol-sus-bambu', 160), ('gol-sus-koi', 160), ('gol-sus-iskele', 192), ('gol-sus-yildiz', 128)]` |
| Z30, Z31 | `EK_PAFTALARI` | `aile-<A>-sinir`, 512; `YATAY_DIKISSIZ` kümesine eklenir |

Dikkat edilecekler:

- **Ad seçimi bilinçli:** `tema<n>-diken-taban` `tema` ile başladığı için `doku_hucreleri` onu 512 px keser, ama
  `-zemin` ile bitmediği için `zemin_sakinlestir` uygulanmaz. Taban fazla açık gelirse elle bir hedef verilir.
- **Kenar şeritlerinin yatay dikişi:** `YATAY_DIKISSIZ` → `donem_kirp` düzenli desenler (mazgal, kemer) içindir; desenin
  tekrar aralığını arar. Kenar şeritlerinin çoğu düzensizdir (taş, toprak); onlarda dönem araması rastgele bir yer seçer.
  `*-kenar` anahtarları için ayrı küme (`YATAY_HARMAN`) açıp uçları `dikissiz_dikey(serit.transpose(ROTATE_90), 40)` ile
  harmanlamak daha güvenli. Düzenli olanlar (tema 6 metal, KS ve LA çini, GA basamak) `donem_kirp`'e verilebilir.
  Her şerit kesimden sonra üç kopya yan yana dizilip gözle denetlenir.
- **Parlaklık:** şeritler ilgili zeminden belirgin açık gelirse (ortalama parlaklık farkı %15'ten fazla) opak
  piksellerin parlaklığı zeminin ortalamasına çekilir; renk tonuna dokunulmaz.
- `ALFA_ESIK = 40` soluk pikselleri siler; şeridin dışa sönen kenarı fazla kırpılırsa eşik yalnız `*-kenar` için düşürülür.
- Kesimden sonra temiz ağaçta `node test/gorsel.test.mjs`.

### 5.2 Ortak yardımcı: şeridi hat boyunca sarmak

Yeni işlev, `engeller.js` içinde, örneğin `seritSar(ctx, P, im, kalinlik, icPay)`:

- Dış hat noktaları eldeki `kenarNoktalari(P, aralik, b)` ile alınır; her nokta `nx, ny` normalini taşır. `aralik` 3
  birim seçilir (dilim başına dönüş küçük kalır, taşlar kırılmaz). `kenarNoktalari` noktaları y'ye göre sıralıyor;
  sarma için hat sırası gerekir, bu yüzden sıralamasız bir kopyası (ya da parça parça dolaşım) yazılır.
- Her noktada şeridin `aralik` genişliğinde dikey bir dilimi çizilir: kaynak x'i hat boyunca gidilen yolla ilerler ve
  şerit genişliğinde başa sarar; dilim normal yönüne döndürülür, **üst kenarı dışa** bakar. Dilimler 1 birim bindirilir
  (dışbükey yayda aralık kalmasın).
- Ölçü: şerit dünyada 12 birim kalınlıkta çizilir (diken çukurunda 9). Hattın 4 birim dışına, 8 birim içine düşer.
- Sarma bir kez, engelin önbellek tuvaline yapılır (`engelResmi`); kare başına maliyet yoktur.
- **Önbellek payı:** su ve diken önbelleğinin bugün payı yok (tuval tam kutu kadar). Şeridin dışa sönen kısmı kesilmesin
  diye `objePayi` / `duvarPayi` gibi 6 birimlik pay eklenir. Dışa taşan kısım saydama sönen süs olduğundan komşuya
  dikdörtgen resim gibi binmez; çarpışma biçimi değişmez.
- **Kesişen göller:** `icResmi` önbellekteki resmin biçim içini ikinci geçişte yeniden basıyor. Şeridin iç kısmı da
  biçimin içinde olduğundan, komşu gölün suyunun üstüne kıyı basılır. İkinci geçiş için yalnız su katmanı (şeritsiz)
  ayrı tutulmalı.

### 5.3 Ressamlar

**K1. Diken (`dikenCiz`, `dikenUclari`)**
- Tema anahtarı: klasikte `n = o.tema + 1`. Dünya Turu'nda aileye göre eşleme:

  | Aile | Taban ve diken | Kenar |
  |---|---|---|
  | K, DA | tema 1 (taş, çelik) | `aile-<A>-kenar` |
  | KS, KP, GA | tema 3 (kum, bronz) | `aile-<A>-kenar` |
  | SH, SV, KA, GDA | tema 2 (toprak, ahşap kazık) | `aile-<A>-kenar` |
  | LA | tema 5 (bazalt, obsidyen) | `aile-LA-kenar` |

- Sıra: (1) biçimin içi `tema<n>-diken-taban` deseniyle doldurulur (`kirp` + `createPattern`; 512 px doku 96 dünya
  biriminde döşenir); (2) `tema<n>-diken` öbekleri kaydırmalı ızgaraya konur: adım 16 birim, öbek yaklaşık 18 × 20
  birim, yalnız `engelUzaklik(B, x, y) <= -8` olan noktalara (kenar şeridinin altına girmez, biçimden taşmaz), y'ye göre
  sırayla; boy tohumlu olarak ±%12 değişir, **aynalama yok** (ışık sol üstten işli); (3) kenar şeridi `seritSar` ile,
  9 birim kalınlıkta.
- Tehlike okunaklılığı: kırmızı düz bant kalkıyor. Tehlikeyi dikenler, koyu taban ve tabandaki pas kırmızısı verir.
  Deneme sonunda zayıf kalırsa şerit eldeki `gorselRenkli(k, "#b91c1c")` ile hafif kızıla boyanabilir (yeni çizim değil).
- Kod çizimi yalnız üç resimden biri yoksa yedek kalır.

**K2. Klasik göller (`suTabani` ve altı tema ressamı)**
- Kıyı bandı (`doldur(..., 8)`, `tasOrgu`, `cimTutami`, `kayalikKenar`) yerine su dolgusundan sonra
  `seritSar(ctx, B, gorsel("tema<n>-kenar"), 12)`.
- Süsler: nilüfer → `dere-sus-2`; kamış → `dere-sus-1`; `vaha` palmiyesi → `gol-sus-palmiye` (kıyı noktasına, dönmeden;
  hattın sol yarısında yatay aynalanmaz, yalnız sağa eğik durur); buz parçaları → `gol-sus-buz`; `metalHavuz`'un
  `yildiz` canlısı → `gol-sus-yildiz` (bugünkü göz kırpma saydamlığıyla). `sicakSu` buharı zaten `canli-buhar`.
- Süsler `icNoktalar` ile biçimin içine, kıyı süsleri `kenarNoktalari` ile hatta konur; hepsi tek parça, kırpılmaz.

**K3. Dünya Turu gölleri (on aile ressamı)**
- Su: `suTabani` içinde tema metin olduğunda `dere-su` deseni kullanılır (256 px, 256 birim). Pafta gerekmez.
- Kıyı: `seritSar(ctx, B, gorsel("aile-<A>-kenar"), 12)`.
- Süsler: KP hurma → `gol-sus-palmiye`; SH, SV, KA saz → `dere-sus-1`; GDA lotus → `dere-sus-2`, bambu →
  `gol-sus-bambu`; DA nilüfer → `dere-sus-2`, koi → `gol-sus-koi` (tohumlu açıyla döndürülebilir, tepeden çizildi);
  KA iskele → `gol-sus-iskele` (üst kıyıdan suya, dönmeden). K'nin bağlama babaları ve GA'nın kakmaları şeridin içinde.

**K4. Dünya Turu harita sınırı (`engelResimRessami`)**
- Dünya Turu'nda sınır için `null` dönmek yerine `aile-<A>-duvar` resmi `sinirResmi` ile döşenir (klasik temalardaki
  `tema<n>-sinir` gibi; dikey kenarda 90° döner). Duvar resmi uçlu bir parça olduğundan ek yerleri görünebilir.
  Ekran görüntüsüyle bakılır; kötü duruyorsa Z30–Z31 istenir ve anahtar `aile-<A>-sinir` olur.

**K5. Yolculuk nehri (`yolculukGecitCiz`)**
- 12 ve 15 birimlik düz kıyı çizgileri yerine `solBank` ve `sagBank` hatları boyunca kenar şeridi sarılır (klasikte
  `tema<n>-kenar`, Dünya Turu'nda `aile-<A>-kenar`). Hat açık bir eğridir; `egri.merkez + egri.offset(y) ± egri.yari(y)`
  noktalarından 3 birim adımla ve sonlu farkla normal alınır. Sol kıyıda şeridin dışı sola, sağ kıyıda sağa bakar.
- Nehir uzun olduğu için şerit kare başına değil, bölge başına bir kez tuvale sarılıp oradan basılır (bugünkü
  `yolculukGecitDoseme` önbelleği gibi).

**K6. Lav (isteğe bağlı, `lavCiz` / `lavCanli`)**
- `doku-lav-1` biçimin içine desen olarak döşenir; üstüne `doku-lav-2` saydamlığı 0 ile 1 arasında yavaş salınarak
  basılır (yaklaşık 2 saniyelik döngü). Kıyı: `tema5-kenar` bütün temalarda. Böylece lav leke biçimine oturur.
- Bugünkü `an-lav-*` kareleri resim yoksa yedek kalır. Bu adım kullanıcı lavdan şikâyet etmediği için en sona bırakılır.

**K7. Pafta gerektirmeyen arayüz düzeltmeleri**
- `#lives`: ❤️ / 🖤 yerine `kalp` resmi (boş can için aynı resim CSS `grayscale` ve düşük saydamlıkla).
- `petCanCiz`: kod kalpleri yerine `kalp` resmi.
- Öteki oyuncunun ve botun can çubuğu: boss çubuğundaki gibi `ui-can-cubugu` çerçevesi.
- `drawPickup` güç yıldızı: içteki yazı ikon yerine `guc-<karakter>` resmi.

### 5.4 Sınama

- Her tema ve her aile için bir harita ekran görüntüsü: diken, göl, nehir kıyısı; komşu engelle bindirme ve kesik kenar
  olmamalı.
- Çarpışma değişmez: `bicim`, `carpisma`, `pay` alanlarına dokunulmaz; eldeki engel testleri yeşil kalır.
- Başarım: sarma yalnız önbellek kurulurken; `yolculuk-perf` sınamasının süresi artmamalı.
- Kesişen iki göl: ortak alanda kıyı görünmemeli.

---

## 6. Açık sorular

1. **3D avcılar ve bot (denetim #7):** kodla kurulan three.js modelleri, kullanıcının 24 Kasım 2026 kararıyla geldi
   (`UC-BOYUT.md`); "ChatGPT ile hazırlanmamış görsel kalmasın" isteğiyle çelişiyor. ChatGPT 3D model üretemez; seçenek,
   3D'yi kapatıp eldeki ChatGPT karelerine (`k3-*`, `kar-*`, `bot`) dönmek. Karar kullanıcınındır; bu pakette pafta yok.
2. **Şerit yöntemi ilk kez deneniyor.** ChatGPT'nin şeridi gerçekten tam tepeden ve gölgesiz çizip çizmeyeceği, uçların
   birbirine oturup oturmayacağı Z26 gelince görülecek. Olmazsa şerit yerine aynı malzemeden tek tek taş ve tutam
   parçaları istenir ve hatta dönmeden dizilir (bugünkü `kayalikKenar` düzeninin resimli hâli).
3. **Tek şeridin üç işte kullanılması** (çukur, göl, nehir) pafta sayısını azaltmak içindir. Diken çukuru göl kıyısına
   fazla benzerse çukur için ayrı altı şerit (bir pafta) istenebilir.
4. **Dünya Turu'nda taban ve diken eşlemesi** (5.3 K1) varsayımdır; ailelerin kendi tabanı istenirse iki pafta daha gerekir.
5. **Zemin referansı olarak WebP** dosyaları öneriliyor; ChatGPT penceresi WebP ekini kabul etmezse aynı dosyalar PNG'ye
   çevrilip eklenir (içerik değişmez).


### CA01: guguklu saat ve okapi, taban + parça (saydam, 2 obje x 3 hücre) — CAN1

Kullanıcı (3 Aralık 2026): "Oyundaki görsellerde hiçbir canlı yaratık hareketsiz kalmasın; kod ve resim hibrit." 1. satır guguklu saat
(ulke-DE-1, pencereden çıkıp giren guguk kuşu; resim 204 x 256), 2. satır okapi (ulke-CD-1, kulak kıpırdatma; resim 256 x 240).
Ekler: `U06.png`, `www/gorsel/ulke-DE-1.webp`, `www/gorsel/ulke-CD-1.webp`.
Kesim: 1 pr-ulke-DE-1-taban, 2 pr-ulke-DE-1-kus, 3 boş; 4 pr-ulke-CD-1-taban, 5 pr-ulke-CD-1-kulak, 6 boş;
her satırda taban en büyük kenar 256 px, parçalar o satırın tabanıyla aynı ölçekte.

```
STYLE FOR THIS SHEET: match the two attached objects exactly (a wooden cuckoo clock with a little yellow bird in its window, and an okapi
standing on grass in front of a tree): the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight, seen
from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached pictures are squashed into
squares; keep the true proportions of the objects as you know them from the pictures.

Sheet CA01: TWO PROPS SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2 (512 px
cells). ROW 1 (cells 1-3) is the cuckoo clock, ROW 2 (cells 4-6) is the okapi. The game stacks these parts and moves them, so every
part must be a clean separate cut-out, drawn at exactly the SAME SCALE as the base of its own row, with nothing else in its cell. NO cast
shadow on the ground (the game draws it), no text. FRAMING IS CRITICAL: each base (cells 1 and 4) must fit completely inside the
central 380 x 380 px of its 512 px cell, with at least 66 px of empty transparent space on EVERY side (also on the right); nothing may
touch or cross a cell border, and no cell may spill into the next one. If a drawing would be bigger, draw it smaller. Cells 3 and 6 stay
completely EMPTY and transparent.
1. CUCKOO CLOCK BASE WITHOUT THE BIRD: the same wooden cuckoo clock as in the first attached picture (red tiled roof, chimney, two open
   yellow shutters, round clock face, green leaves with red flowers, two pine-cone weights). The little window under the roof is EMPTY:
   show only the dark wooden inside of the small window (a plain dark brown wooden interior, nothing in it), the shutters stay open as
   before. Everything else stays exactly as it was. About 270 x 340 px, centred in the cell.
2. THE CUCKOO BIRD ONLY: the small round yellow-orange cuckoo bird with a little orange beak and a dark eye, facing front-left as in the
   attached picture, drawn complete (full round body and tail tip), sitting upright as if it just popped out of the window. Its flat
   bottom is the pivot. About 60 px wide and 70 px tall in the scale of cell 1.
3. EMPTY.
4. OKAPI BASE WITHOUT ITS RIGHT EAR: the same scene as the second attached picture: the okapi with a reddish-brown body, striped legs,
   white face stripe and big dark eye standing on grass in front of the tree with green leaf clusters, jungle plants and two grey stones.
   The okapi's big RIGHT EAR (the ear on the right side of the picture, the one pointing up and to the right) is missing: the head has
   only a small rounded dark-brown ear base (a short stub, about 14 px wide) where the ear joins. The LEFT ear (the one pointing
   up-left) stays exactly as it was. Everything else (tree, plants, stones, grass) stays exactly the same. About 340 x 320 px, centred
   in the cell.
5. THE OKAPI'S RIGHT EAR ONLY: the large oval ear, pinkish inside with brown outside and a dark rim, pointing up and to the right as in
   the attached picture, drawn alone and complete. Its lower end (where it joins the head) is rounded and is the pivot. About 55 px wide
   and 85 px long in the scale of cell 4.
6. EMPTY.
SCALE IS CRITICAL: use ONE pixel scale per row, the one of the base in that row. Row 1: the whole clock base is about 270 px wide and 340
px tall, the bird only about 60 x 70 px. Row 2: the whole base is about 340 px wide, the ear only about 55 x 85 px. Do NOT enlarge the
parts to fill their cells: they will look small in their 512 px cells and that is correct.
Evenly lit parts, no highlights that would look wrong when the part rotates by 30 degrees. No text.
```

### CA02: dans ejderi ve deve kervanı, taban + parça (saydam, 2 obje x 3 hücre) — CAN1

Kullanıcı (3 Aralık 2026): aynı karar (CA01). 1. satır ejder dansı (ulke-CN-2, kuyruk ucundaki alevli tutam; resim 256 x 228),
2. satır deve kervanı (ulke-UZ-1, öndeki devenin başı ve boynu; resim 256 x 226).
Ekler: `U06.png`, `www/gorsel/ulke-CN-2.webp`, `www/gorsel/ulke-UZ-1.webp`.
Kesim: 1 pr-ulke-CN-2-taban, 2 pr-ulke-CN-2-kuyruk, 3 boş; 4 pr-ulke-UZ-1-taban, 5 pr-ulke-UZ-1-bas, 6 boş;
her satırda taban en büyük kenar 256 px, parçalar o satırın tabanıyla aynı ölçekte.

```
STYLE FOR THIS SHEET: match the two attached objects exactly (a red and yellow Chinese dragon-dance costume held up on poles, and a
camel caravan with a man in a turban walking on sand in front of a turquoise-domed building): the same cute, chunky, hand-painted
3D-cartoon look, the same colours and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT.
Original art only. The attached pictures are squashed into squares; keep the true proportions of the objects as you know them from the
pictures.

Sheet CA02: TWO PROPS SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2 (512 px
cells). ROW 1 (cells 1-3) is the dragon dance, ROW 2 (cells 4-6) is the camel caravan. The game stacks these parts and moves them, so
every part must be a clean separate cut-out, drawn at exactly the SAME SCALE as the base of its own row, with nothing else in its cell.
NO cast shadow on the ground (the game draws it), no text. FRAMING IS CRITICAL: each base (cells 1 and 4) must fit completely inside the
central 380 x 380 px of its 512 px cell, with at least 66 px of empty transparent space on EVERY side (also on the right); nothing may
touch or cross a cell border, and no cell may spill into the next one. If a drawing would be bigger, draw it smaller. Cells 3 and 6 stay
completely EMPTY and transparent.
1. DRAGON BASE WITHOUT THE TAIL TUFT: the same dragon costume as in the first attached picture (golden horned head with open mouth,
   red and yellow scaled body held up on three wooden poles with gold feet). The flaming golden-yellow and orange TAIL TUFT at the right
   end (the curled flame-like tip) is missing: the body simply ends at the right in a rounded red scaled tail stub where the tuft joins.
   Everything else stays exactly as it was. About 340 x 300 px, centred in the cell.
2. THE TAIL TUFT ONLY: the flame-shaped golden-yellow and orange tuft with a small teal-green scale collar at its lower end, drawn alone
   and complete as in the attached picture. Its lower end is the pivot. About 70 px wide and 100 px tall in the scale of cell 1.
3. EMPTY.
4. CAMEL CARAVAN BASE WITHOUT THE FRONT CAMEL'S HEAD AND NECK: the same scene as the second attached picture (man in a blue coat and
   white turban with a stick, a long caravan of camels with colourful saddle blankets and bundles on a sandy track, rocks and shrubs,
   a turquoise-domed building behind). The FIRST camel (the big one in front, right behind the man) has NO neck and NO head: its body
   with the saddle and hump stays, and its shoulders end in a short rounded golden-brown neck stub (about 20 px long). Everything the
   neck and head used to cover (sand, the man's rope and the camels behind) is painted completely. The man, the other camels and all
   the rest stay exactly as they were. About 340 x 300 px, centred in the cell.
5. THE FRONT CAMEL'S NECK AND HEAD ONLY: the long curved golden-brown neck with the head (dark eye, nostril, small ear and the halter
   rope hanging from it), facing LEFT as in the attached picture, drawn alone and complete. Its lower end is a rounded stub and is the
   pivot. About 55 px wide and 100 px tall in the scale of cell 4.
6. EMPTY.
SCALE IS CRITICAL: use ONE pixel scale per row, the one of the base in that row. Row 1: the whole base is about 340 px wide, the tuft
only about 70 x 100 px. Row 2: the whole base is about 340 px wide, the neck with the head only about 55 x 100 px. Do NOT enlarge the
parts to fill their cells: they will look small in their 512 px cells and that is correct.
Evenly lit parts, no highlights that would look wrong when the part rotates by 25 degrees. No text.
```


### CA03: deve kervanı, taban + parça (saydam, tek obje x 3 hücre) — CAN1

CA02'nin deve satırı taban hücresinin sağına taştı (kervan 340 px'ten geniş çizildi); bu pafta yalnız onu, daha küçük ve soldan boşluklu ister.
Tek satır (hücre 1-3): ulke-UZ-1, öndeki devenin başı ve boynu; resim 256 x 226.
Ekler: `U06.png`, `www/gorsel/ulke-UZ-1.webp`.
Kesim: 1 pr-ulke-UZ-1-taban, 2 pr-ulke-UZ-1-bas, 3 boş (tek satır; taban en büyük kenar 256 px, parça tabanla aynı ölçekte).

```
STYLE FOR THIS SHEET: match the attached object exactly (a camel caravan with a man in a blue coat and white turban walking on a sandy
patch in front of a turquoise-domed building): the same cute, chunky, hand-painted 3D-cartoon look, the same colours and outline weight,
seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only. The attached picture is squashed
into a square; keep the true proportions of the object as you know them from the picture.

Sheet CA03: ONE PROP SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2 (512 px
cells); ONLY the cells 1 and 2 (top row) are used, cell 3 and the whole bottom row stay completely EMPTY and transparent. The game
stacks these parts and moves them, so every part must be a clean separate cut-out, drawn at exactly the SAME SCALE as the base, with
nothing else in its cell. NO cast shadow on the ground (the game draws it), no text. FRAMING IS CRITICAL: the base (cell 1) must be
SMALL and fit completely inside the central 320 x 280 px of its 512 px cell, with at least 96 px of empty transparent space on EVERY side
(also on the RIGHT: the last camel must end at least 96 px before the right edge of the cell); nothing may touch or cross a cell
border. If a drawing would be bigger, draw it smaller.
1. CAMEL CARAVAN BASE WITHOUT THE FRONT CAMEL'S HEAD AND NECK: the same scene as the attached picture (the man with a stick, a short
   caravan of THREE camels with colourful saddle blankets and bundles on a sandy track, a few rocks and shrubs, the turquoise-domed
   building behind). The FIRST camel (the big one in front, right behind the man) has NO neck and NO head: its body with the saddle and
   hump stays, and its shoulders end in a short rounded golden-brown neck stub (about 14 px long). Everything the neck and head used to
   cover (sand, the man's rope and the camels behind) is painted completely. The man, the other camels and all the rest stay exactly as
   they were. The whole base is only about 300 px wide and 260 px tall, centred in the cell.
2. THE FRONT CAMEL'S NECK AND HEAD ONLY: the long curved golden-brown neck with the head (dark eye, nostril, small ear and the halter
   rope hanging from it), facing LEFT as in the attached picture, drawn alone and complete. Its lower end is a rounded stub and is the
   pivot. About 45 px wide and 80 px tall in the scale of cell 1.
3. EMPTY.
SCALE IS CRITICAL: the base is only about 300 px wide (it will look small in its 512 px cell and that is correct), the neck with the
head only about 45 x 80 px. Do NOT enlarge anything to fill its cell.
Evenly lit parts, no highlights that would look wrong when the part rotates by 25 degrees. No text.
```


### CA04: dağ gorilleri ve balıkçı, taban + parça (saydam, 2 obje x 3 hücre) — CAN1

Kullanıcı (3 Aralık 2026): aynı karar (CA01). 1. satır dağ gorilleri (ulke-UG-1, sırttaki yavrunun başı; resim 256 x 220),
2. satır sandalda balıkçı (ulke-MM-1, yukarı kaldırdığı balık sepeti; resim 256 x 221).
Ekler: `U06.png`, `www/gorsel/ulke-UG-1.webp`, `www/gorsel/ulke-MM-1.webp`.
Kesim: 1 pr-ulke-UG-1-taban, 2 pr-ulke-UG-1-bas, 3 boş; 4 pr-ulke-MM-1-taban, 5 pr-ulke-MM-1-sepet, 6 boş;
her satırda taban en büyük kenar 256 px, parçalar o satırın tabanıyla aynı ölçekte.

```
STYLE FOR THIS SHEET: match the two attached objects exactly (a family of three cute mountain gorillas in green jungle leaves, and a
boy in a straw hat standing on a wooden boat holding up a bamboo fish trap): the same cute, chunky, hand-painted 3D-cartoon look, the
same colours and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only.
The attached pictures are squashed into squares; keep the true proportions of the objects as you know them from the pictures.

Sheet CA04: TWO PROPS SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2 (512 px
cells). ROW 1 (cells 1-3) is the gorilla family, ROW 2 (cells 4-6) is the boat. The game stacks these parts and moves them, so every
part must be a clean separate cut-out, drawn at exactly the SAME SCALE as the base of its own row, with nothing else in its cell. NO cast
shadow on the ground (the game draws it), no text. FRAMING IS CRITICAL: each base (cells 1 and 4) must be SMALL and fit completely
inside the central 320 x 290 px of its 512 px cell, with at least 96 px of empty transparent space on EVERY side (also on the right);
nothing may touch or cross a cell border, and no cell may spill into the next one. If a drawing would be bigger, draw it smaller.
Cells 3 and 6 stay completely EMPTY and transparent.
1. GORILLA BASE WITHOUT THE TOP BABY'S HEAD: the same scene as the first attached picture: the big silver-back gorilla with a smiling
   face, the baby gorilla on the left in front, jungle leaves and mossy grass. The small baby gorilla that rides on the big gorilla's
   shoulder (upper right) keeps its body, arms and hands resting on the big gorilla's shoulder, but it has NO HEAD: its body ends in a
   short rounded dark-grey neck stub (about 14 px long). Everything the head used to cover (the leaves behind it) is painted
   completely. All other gorillas and the leaves stay exactly as they were. The whole base is about 300 px wide and 260 px tall.
2. THE BABY'S HEAD ONLY: the small round dark-grey baby gorilla head with a happy closed-eyes smile and little round ears, drawn alone and
   complete as in the attached picture. The lower end (neck) is a rounded stub and is the pivot. About 58 px wide and 62 px tall in the
   scale of cell 1.
3. EMPTY.
4. BOAT BASE WITHOUT THE FISH TRAP: the same scene as the second attached picture (the boy in a straw hat and purple skirt standing on
   one leg on the long wooden boat with a paddle, pink water lilies on the water). The big conical bamboo FISH TRAP that he holds up
   in his raised right hand is missing: his hand (the one on the right side of the picture) is open and raised, holding nothing.
   Everything the trap used to cover (the water, the boat edge, the lilies and the background) is painted completely. The whole base is
   about 300 px wide and 270 px tall.
5. THE FISH TRAP ONLY: the conical woven bamboo fish trap (round open rim on top with a small handle ring, wide round open bottom),
   hanging straight down, drawn alone and complete as in the attached picture. The handle ring at the top is the pivot. About 80 px wide
   and 100 px tall in the scale of cell 4.
6. EMPTY.
SCALE IS CRITICAL: use ONE pixel scale per row, the one of the base in that row. Row 1: the whole base is about 300 px wide, the head only
about 58 x 62 px. Row 2: the whole base is about 300 px wide, the trap only about 80 x 100 px. Do NOT enlarge anything to fill its cell:
everything will look small in its 512 px cell and that is correct.
Evenly lit parts, no highlights that would look wrong when the part rotates by 25 degrees. No text.
```
