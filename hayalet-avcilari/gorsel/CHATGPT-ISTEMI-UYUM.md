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
