# Hayalet Avcıları: performans planı ("Brawl Stars mantığı")

7 Aralık 2026. Kullanıcı: "Online oyun denemesinde bulunduk. Kayıtlarını incele. Brawl Stars en dandik telefonda bile akıcı
oynuyor. Biz neden hala donuyoruz? Brawl Stars gibi biz de aynı mantıkla oyunu derleyelim."

Bu belge kanıtı, yapılanı ve kalan aşamaları (etki, maliyet, risk) toplar. **8 Aralık güncellemesi: kullanıcı WebGL, atlas ve
sunucuya karar verdi; yapılanlar, düzeltilen hesaplar ve yol haritası §6-§9'da (§3 B ve C'deki sayılar eskidir).**

## 1. Kanıt: 7 Aralık çevrimiçi denemesinin kayıtları

Kaynak: `node araclar/kayit_oku.mjs --gun 1` (Firebase `kayitlar/`, 25 oturum; deneme 14:11–14:40, sürüm 3.29.0, Android
uygulaması). Oyuncu kimlikleri burada yazılmaz; oturum kimliği yeter.

| Cihaz (oturum) | Rol | Kare/sn | Uzun karede game.js kare işlevi (ort.) | Not |
|---|---|---|---|---|
| Android 14 tablet, 1333×747 dpr 1,5 (`mxd6h0n6`) | konuk | 7 | 113 ms (140 örnek) | 30 sn'de 229 kare, hepsi 50 ms üstü |
| Android 12 tablet, 1280×754 dpr 1,5 (`mxd6hhv6`, `mxd6ttuw`, `mxd73qge`) | konuk, tur, **tek kişilik** | 8 / 4 / 6 | 145 / 136 / 133 ms | tek kişilikte de aynı: ağ değil |
| Android 10 telefon, 360×702 dpr 3 (`mxd67fb8`) | **kurucu** | ilk 90 sn 4–16, sonra 25–40 | 59 ms | her bölüm başında 1,1–1,3 sn donma + 47 kare 150 ms üstü |
| Android 16 orta sınıf telefon (`mxd6ak25`) | konuk | 28–58 | 52 ms (yalnız uzun karelerde) | bölüm kurulumu 3,5–4,7 sn |
| Android 17 üst sınıf telefon (`mxd67167`) | konuk | 72 | — | sorun yok |

Çıkarımlar (ağırlık sırasıyla):

1. **Zayıf cihazda karenin kendisi pahalı (asıl neden).** İki tablette oyun tek kişilikte de 6–8 kare/sn. Uzun kare kayıtlarının
   hepsinde suçlu `game.js:FrameRequestCallback` (oyun döngüsü) 100–145 ms; ağ olayı, pişirme ya da yükleme değil. Konuk
   simülasyon çalıştırmaz, yani süre çizimdedir. Arka tampon ≈ 2000×1120 piksel; tuval işlemcide boyanınca her `drawImage`
   kodun içinde piksel sayısıyla orantılı sürer. Çözünürlük koruması (`cozKarar`, GPU1) "kod yavaşsa çözünürlüğe dokunma"
   dediği için bu cihazlarda hiç devreye girmedi. → **ONY2 ile düzeltildi** (aşağıda).
2. **Kurucu zayıfsa herkes takılır (mimari).** Sunucu yok: kurucu telefon bütün simülasyonu çalıştırır ve durumu saniyede 10 kez
   Firebase'e yazar. Kurucu 4–25 kare/sn'deyken konuklarda durum geliş aralığı p95 300–900 ms, en uzun 2,4–5,5 sn ("durum 4117
   ms değişmedi, kurucu canlı"); her bölüm geçişinde kurucunun kurulumu sırasında herkes 2–5 sn bekler. İyi telefondaki konuk
   bile bunu "donma" olarak görür (tampon boş 200–900 kare / 30 sn). → Aşama C.
3. **Bölüm başı yükleme oyunun içine taşıyor.** Kurucuda her bölümün ilk 30 saniyesinde 47 kare 150 ms üstü; konuklarda bölüm
   kurulumu 3,5–15 sn. Yerel ölçüm (aşağıda): oyun başında 416 avcı duruşu pişmemiş kalıyor ve oyun sırasında pişiyor. →
   **ONY1 ile düzeltildi**; kalanı Aşama A2/B.
4. Müzik (`MN-2-tam.ogg` 6 sn'de başlamadı): tek oturum (6 Aralık, deneme cihazı, oyun başlamadan); kare kaydı yok, takılmayla
   ilişkisi görülmedi. Tam parçalar `<audio>` ile akar, ana iş parçacığında çözülmez.
5. Önceki kod incelemesinin maddeleri: (1) sunucusuz kurucu — **doğrulandı**; (2) değişken dt — kayıtlarda etkisi görülmedi
   (ikincil); (3) oyun içi pişirme — **doğrulandı ama boş zamanda** (kare içinde değil); (4) tembel GLB/ses — kısmen (ses ana iş
   parçacığında çözülmüyor); (5) tek iş parçacığı — doğru, asıl yük çizim.

Yerel ölçüm (`araclar/takilma_olc.mjs`, 390×844 dpr 2, 🤖 3 dk): sonuçlar DEVIR.md'nin ONY1/ONY2 bölümünde. Not: bu makinede
tuval ekran kartında boyanır; tabletlerdeki işlemci boyaması yerelde ancak benzetimle sınanabildi (`test/ony2.test.mjs` i).

## 2. Yapılanlar (7 Aralık 2026, yalnız web)

- **ONY2 — çözünürlük koruması çizim kodu yavaşken de çalışır.** Ortanca kare aralığı > 40 ms ve `render()` süresi aralığın
  yarısından fazlaysa 3 pencerede (≈ 4,5 sn) bir kademe düşer (1 → 0,75 → 0,625 → 0,5; arka tampon dpr'si en az 0,75). Düşüş
  çizimi en az %15 kısaltmadıysa geri alınır ve yol kilitlenir. Tutunan kademe cihazda 7 gün saklanır (sonraki açılış doğrudan o
  kademeyle başlar). Benzetim (işlemci boyaması, tablet boyu): çizim 106 → 37 ms, 9,4 → 27,6 kare/sn. Kayıt özetine
  "çöz 0.5 (999×560), çizim 37 ms" eklendi: sonraki denemede gerçek cihazda doğrulanır.
- **ONY1 — avcı duruşları yükleme sırasında pişer.** Parçalı bölüm kurulumunun son adımı ısınma kuyruğunu boşaltır (ilerleme
  çubuğu; tek kişilikte en çok 6 sn, çevrimiçinde 2,5 sn). Oyunun ilk 6 saniyesinde pişirme: 527 → 0.
  Yerel 3 dk ölçümde (ekran kartında boyanan tuval) toplam uzun kare sayısı CPU 4×'te değişmedi (87–95 → 112, oynaklık
  içinde), CPU 6×'da 250 ms üstü kare 44 → 24; pişirmeyle çakışan uzun kare 12–19 → 1. Gerçek kazanç cihazda ölçülmeli.

## 3. Aşamalar

### A. Oyun ortasında yükleme / çözme / pişirme yok
- **A1 (yapıldı, ONY1):** avcı duruşları.
- **A2 (öneri, onay gerekmez; 1–2 gün):** kalan ilk kullanım işleri yükleme ekranına. Ölçüm (2 dk oyun, CPU 4×): oyun içinde
  167 resim ilk kez çiziliyor (17 MB çözülmüş piksel), 94 küçük kopya kuruluyor; 100 ms üstü 67 karenin 21'i böyle bir karede.
  Yöntem: bölümün kullanacağı resim anahtarları (hayalet, boss, efekt kareleri, toplanabilirler) kurulumda listelenir, yükleme
  adımında `decode()` + küçük kopya hazırlanır. Araç, timsah, pet GLB'leri bölümde varsa kurulumda yüklenir.
  Etki: bölüm başındaki ilk 30 sn'deki takılmalar. Risk: düşük; yükleme 0,5–2 sn uzar.
- **A3 (öneri):** kurucunun bölüm geçişi (1,1–1,3 sn tek kare) parçalı kurulumun kalan eşzamanlı adımları bulunup bölünür.

### B. Derleme zamanı kare tablosu (atlas) — **kullanıcı kararı**
Avcı, bot, kostüm ve araç duruşları derleme aracıyla (mevcut pişirme kodu, Playwright'ta) WebP atlasa yazılır; oyundan three.js,
GLTFLoader ve canlı pişirme çıkar.
- Sayılar: bir avcı 416 duruş (16 yön × [yürüme 8 + boşta 4] × nişanlı/nişansız + ateş 32), duruş ≈ 70×82 px →
  avcı başına ≈ 2,4 Mpx (2048×1200 atlas), WebP ≈ 0,2–0,35 MB, bellekte ≈ 10 MB (bugünkü pişmiş önbellek 7–10 MB: aynı).
- Silah ayrı katman olmalı: bugün her (avcı, kostüm, silah) üçlüsü ayrı kümedir; 37 avcı modeli × 9 silah tek parça pişirilirse
  ≈ 330 atlas ≈ 80–110 MB olur. Silah eldeki bağlantı noktasına basılan ayrı karelerle (silah başına ≈ 0,1 MB) çözülürse:
  37 × 0,3 + 17 × 0,1 ≈ **13 MB**.
- Paket: çıkan 37 avcı GLB'si 36 MB + three.js/GLTFLoader ≈ 1 MB; giren ≈ 13 MB → **≈ 24 MB küçülür** (160 MB → ≈ 136 MB).
  Araç (10 GLB) ve hayvan (4 GLB) 6 MB; ayrı adımda.
- Etki: pişirme süresi 0 (yükleme pişirmesi, boş zaman pişirmesi, WebGL bağlamı ve GPU geri okuması kalkar), açılışta 0,7 MB
  daha az betik; zayıf cihazda en büyük kazanç bellek baskısının azalması (ikinci GL bağlamı yok).
- Maliyet: 4–6 gün (araç, silah katmanı, ülke botu aksesuarları, menü önizlemesi). Risk: orta. Görünüş birebir aynı kalmalı
  (piksel karşılaştırmalı sınama); menüdeki canlı 3D önizleme ya atlastan oynar ya da three.js yalnız menüde tembel yüklenir.
  Yeni karakter/kostüm eklemek derleme adımı ister.
- Karar: (1) tam atlas (three.js oyundan çıkar), (2) yalnız oyun içi atlas, menüde 3D kalır (paket ≈ 12 MB büyür, risk düşük),
  (3) yapma (ONY1 yeter).

### C. Sunucu otoriter gerçek zamanlı ağ — **kullanıcı kararı (hesap, para, altyapı)**
Simülasyon sunucuda 15–20 Hz; istemciler yalnız girdi gönderir, durumu ara değerleyerek çizer. Kurucu telefonun hızı kimseyi
etkilemez; bölüm geçişinde kimse beklemez; hile zorlaşır.
- Seçenek 1: **Cloudflare Durable Objects + WebSocket** (oda başına bir nesne; oyundar.net zaten Cloudflare'de). Workers Paid
  5 $/ay taban; dahil kota: ayda 1 milyon istek, 400.000 GB-sn. Bir oda (128 MB) açık kaldığı sürece ≈ 0,128 GB-sn/sn tüketir:
  ayda ≈ 870 oda-saat dahil, sonrası ≈ 0,006 $/oda-saat. WebSocket iletileri 20:1 sayılır. Küçük ölçekte ≈ 5 $/ay.
  (Fiyatlar karar anında Cloudflare sayfasından doğrulanmalı.)
- Seçenek 2: kiralık küçük sunucu (Fly.io / Hetzner, ≈ 4–6 $/ay sabit), Node WebSocket. Bölge tek; bakım bizde.
- Seçenek 3: Firebase'de kal, yalnız iyileştir: kurucu seçimi en hızlı cihaza (lobide kare hızı ölçülür), durum paketini küçült.
  Para yok; kurucu bağımlılığı sürer.
- Maliyet (1 ve 2): 2–3 hafta. `update()` içindeki oyun kuralları (≈ 4.000 satır: hayalet YZ, boss, çarpışma, toplanabilir)
  DOM'suz çalışacak biçimde ayrılmalı; 259 sınamanın çevrimiçi olanları yeniden yazılır. Risk: yüksek (denge birebir korunmalı,
  eski sürümlerle oda uyumu, Firebase kuralları). Tek kişilik oyun yerelde kalır.
- Ara adım (öneri, para yok, 1 gün): **kurucu en hızlı cihaz olsun** + kurucunun bölüm kurulumu sırasında durum yazımı sürsün.

### D. Sabit adımlı simülasyon
`update(dt)` sabit 1/60 sn adımlarla, çizim ara değerlemeli. Etki: yavaş karede fizik sıçramaz, çevrimiçi tutarlılık artar; kare
hızını artırmaz. C için ön koşul. Maliyet: 2–3 gün; risk: orta-yüksek (**denge**: dt'ye bağlı bütün süreler, hız sınırları ve
`kareTempoDt` kırpması yeniden doğrulanmalı). Kullanıcı onayı gerekir. C yapılmayacaksa öncelik düşük.

### E. Nesne havuzu, çöp azaltma
- Durum gönderimi her 100 ms'de hayalet başına yeni nesne + `JSON.stringify(p)`; alımda `Map`/dizi yeniden kurulur. Havuz ve
  yeniden kullanılan diziler: 1 gün, risk düşük. Kayıtlarda çöp toplama kaynaklı takılma ayrıca görülmedi (yığın 40–58 MB);
  beklenen etki küçük.
- İkili paket (JSON yerine tampon) Firebase RTDB ile anlamsız (RTDB JSON saklar); C ile birlikte gelir.

## 4. Yerel motora (Godot / Unity) taşıma
Oyun ≈ 55.000 satır JavaScript (game.js 12.000), 79 betik, 3.800 resim, 259 sınama dosyası ve Capacitor kabuğundan oluşuyor.
Taşıma, kuralların (hayaletler, bosslar, 51 ülke, market, sandık, hikâye, çevrimiçi) GDScript/C#'ta yeniden yazılması, bütün
sınamaların yeniden kurulması ve web sürümünün (oyundar.net) ya bırakılması ya da ayrı dışa aktarılması demektir: tek kişiyle
3–5 ay, bu sürede yeni içerik durur. Şimdi önerilmiyor, çünkü kayıtlardaki donmanın nedenleri motorla değil üç somut şeyle
ilgili: zayıf cihazda tam çözünürlükte işlemci boyaması (ONY2), sunucusuz ağ (C) ve oyun içine taşan hazırlık işleri (A, B).
Bunlar bugünkü kodda haftalar içinde çözülür. ONY2 + A + B + C sonrasında zayıf tabletlerde hâlâ 30 kare/sn altı ölçülürse
ara seçenek çizimi Canvas 2D'den WebGL'e (PixiJS benzeri toplu çizim) almaktır (2–3 hafta, kurallar aynı kalır); motor değişimi
ondan sonra düşünülür.

## 5. Önerilen sıra
1. ONY2 + ONY1 canlıda → aynı cihazlarla yeniden deneme, kayıtlarda "çöz … çizim … ms" satırlarına bakılır.
2. A2, A3 ve "kurucu en hızlı cihaz" (onay gerekmez / küçük).
3. B kararı (paket −24 MB, 4–6 gün).
4. C kararı (≈ 5 $/ay, 2–3 hafta) — çevrimiçi akıcılığın kalıcı çözümü.

## 6. 8 Aralık 2026: karar ve yapılanlar ("Doğrudan WebGL ve atlasa başla ... sunucu da alalım")

Hepsi bayrak arkasında ve varsayılan KAPALI; canlı oyunun davranışı değişmedi. Açmak kullanıcı kararıdır.

### 6.1 Çizim ekran kartında: GLTuval (WGL1) — yapıldı, bayrak `?webgl=1`
- Mimari: hazır kütüphane yok; Canvas 2D API'siyle uyumlu, oyuna özel WebGL2 toplu çizim cephesi (`www/gl-tuval.js`). Gerekçe:
  55 bin satır anlık kip `ctx.*` kodu PixiJS benzeri sahne grafiğine ancak yeniden yazılarak taşınır; cephe ile bütün çizim
  işlevleri değişmeden çalışır, 2D yolu yedek olarak aynen kalır, yerli olmayan işlemler sıra korumalı 2D katmandan geçer.
- Görsel eşdeğerlik: aynı oyun durumu iki çiziciyle çizilir; piksellerin %99,7-99,98'i kanal başına ±8 içinde (10 sahne). Fark
  yalnız dönmüş/kesirli sprite ve metin kenarlarında (cephe kenar yumuşatması yapmaz).
- Ölçüm (başsız Chrome, Intel UHD 630, 🤖 40 sn, 4 tekrar ortancası; makine paylaşımlı, gürültü büyük):

| Kip | Ekran | CPU | 2D kare/sn | GL kare/sn | 100 ms üstü kare (2D → GL) |
|---|---|---|---|---|---|
| 2D yazılımda, GL donanımda | tablet 1333×747 dpr 1,5 | 4× | 5,4 | 50,6 | 200 → 19 |
| 2D yazılımda, GL donanımda | tablet | 6× | 3,2 | 12,7 | |
| 2D yazılımda, GL donanımda | telefon 390×844 dpr 2 | 4× | 12,7 | 62,9 | 100 → 13 |
| ikisi de donanımda | tablet | 4× | 40,8 | 52,5 | 26 → 19 |
| ikisi de donanımda | telefon | 6× | 14,3 | 12,4 (daha kötü) | |
| her şey yazılımda (SwiftShader) | tablet | 4× | 6,2 | 9,0 | |
| her şey yazılımda | tablet | 6× | 3,2 | 6,1 | |

- Sonuç: kazanç, cihazda 2D tuval işlemcide boyanırken WebGL'in gerçek GPU'da çalışmasına bağlı (3-9×). GPU'su hiç yoksa kazanç
  küçük (1,3-1,9×); bu yüzden `?webgl=1` yazılım GL'de kendiliğinden 2D'de kalır. Sahadaki tabletlerin hangi durumda olduğu
  BİLİNMİYOR: canlıdaki yeni tanılama satırı ("ekran kartı: …, yazılım GL: …") bunu sıradaki denemede söyler.
- Bilinen eksikler: önbellek tuvallerinin çift kopyası (tuval + doku; kötü durumda ≈ +137 MB), MAX_TEXTURE_SIZE'ı aşan kaynak
  yedek yola düşer, kenar yumuşatma yok, putImageData yok.
- **TBL1 (8 Aralık, zayıf tablet Mali-G57 kaydı):** yavaşlığın asıl nedeni çizici türü değil, klasik bölüm nehir suyunun RESİM kaynaklı
  deseniydi (2D ve WebGL'de aynı: nehir sahnesi CPU 4× 5,9 / 5,5 kare/sn → 47 / 42). Düzeltildi (`desenKaynagi`). Cephede Path2D sınır
  kutusu (nehirde yüklenen katman 2,25 M → 0,80 M px), yayılmayan filtre, 256×1 radyal rampa. Kural: her kare kullanılan desen
  `createPattern(<tuval>)` ile kurulur, resim öğesiyle değil (tarama: `node araclar/tbl1_desen_tara.mjs`). Kalan: nehir WebGL'de hâlâ
  yedek yolda (çokgen kırpması; şablon tamponu ister), tablette yeniden ölçüm.

### 6.2 Atlas (ATL1) — araç ve bir avcı yapıldı, bayrak `?atlas=1`; kapsam kullanıcı kararı (§7)
- `node araclar/avci_atlas.mjs` oyunun kendi pişirme koduyla iki katman üretir (silahsız gövde + gövde derinlik maskeli silah).
  Üretilen: kinkin (9 silah) 4,22 MB + bot 0,91 MB = 5,13 MiB. Bayrak açıkken oyunda pişirme 0, three.js çizicisi kurulmaz.
- §3 B'deki hesap YANLIŞ çıktı: silah katmanı modelden bağımsız paylaşılamıyor (aynı karakterin kostümleri arasında bile
  piksellerin %20-60'ı farklı). Gerçek: gövde ≈ 1,2-1,3 MB/model, silah ≈ 0,33 MB/(model × silah).

### 6.3 Sunucu otoriter ağ (SRV1-3) — çekirdek ve yerel prototip yapıldı; oyuna bağlanmadı
- `www/cekirdek/` (tohumlu üreteç, sabit adım 1/30, ikili protokol, en küçük otoriter dünya, tahmin + ara değerleme) ve `sunucu/`
  (sağlayıcıdan bağımsız oda, Node WebSocket sunucusu, Durable Object iskeleti). İki tarayıcı sekmesi aynı odada: srv1 25/25.
- Birimler korunuyor: oyuncu 192 px/sn, mermi 480 px/sn ve 29 sabit game.js ile aynı (srv2). Bant: ≈ 3,2 KB/sn (bugün 18-22).

## 7. Atlas kapsamı: kullanıcı kararı

| Seçenek | Atlas | Net paket (GLB'ler çıkarılabilirse) | Not |
|---|---|---|---|
| 37 model × 9 silah | ≈ 155 MB | ≈ +117 MB | önerilmez |
| 37 model × yalnız imza silah | ≈ 57 MB | ≈ +19 MB | öteki silahlar canlı pişirmeye düşer (three.js kalır) |
| imza silah + q70 + düşük çözünürlükte yerel çizim | ≈ 18-20 MB (tahmin) | ≈ −18 MB | görünüş kaybı; denenmedi |
| yalnız en çok oynanan birkaç avcı + bot | ≈ 5-15 MB | + o kadar | three.js ve GLB'ler kalır |
| atlası bırak, ONY1 yükleme pişirmesi yeter | 0 | 0 | WebGL cephesi atlassız da çalışır |

GLB'ler ve three.js ancak menü önizlemesi, HUD simgesi, araç ve hayvanlar da atlastan çizilirse çıkarılabilir (ayrı iş).

## 8. Sabit adımın denge etkileri: kullanıcı onayı ister (uygulanmadı)
1. `kareTempoDt` dt'yi 0,05 sn'ye kırpıyor: 20 kare/sn altındaki cihazda oyun bugün yavaş çekim akıyor (7 kare/sn tablette ≈ %35
   hız). Sunucuda herkes gerçek hızda akar: zayıf cihazdaki oyuncu için oyun fiilen zorlaşır.
2. Ateş aralığı 30 Hz'de 33,3 ms katına yuvarlanır (650 → 667 ms, ≈ −%2,6 atış hızı); kalan biriktirilerek giderilebilir.
3. Mermi adımı 30 Hz'de 16 px (60 Hz'de 8): kenar vuruşları ve doğduğu karede ilerlemeyen mermi ≈ 8 px menzil farkı.
4. `update()` içindeki ≈ 100 `now` / 20 `performance.now()` kullanımı sim zamanına, `Math.random` çağrıları tohumlu üretece
   taşınmalı; çağrı sırası değişir, eski davranışla ancak istatistiksel karşılaştırma yapılabilir.

## 9. Sunucu sağlayıcısı (resmi fiyat sayfaları, 7 Aralık 2026) ve yol haritası

Varsayım: oda = 4 oyuncu, 20 girdi/sn, 20 Hz anlık görüntü. Oda-saat = bir odanın bir saat açık kalması.

| Sağlayıcı | Aylık taban | 100 oda-saat | 1.000 | 10.000 | Not |
|---|---|---|---|---|---|
| Cloudflare Workers Paid + Durable Objects | 5 $ | ≈ 5,1 $ | ≈ 7,6 $ | ≈ 78 $ | bakım yok, site zaten orada; sürekli uyanık oda süre faturası öder |
| Fly.io shared-cpu-1x 512 MB | ≈ 3,7 $ | ≈ 4 $ | ≈ 6,6 $ | ≈ 36 $ | Türkiye bölgesi yok (fra); ölçekleme bizde |
| Hetzner CPX02 (Helsinki) | 5,49 € | 5,49 € | 5,49 € | ≈ 17 € | TLS, güncelleme, izleme bizde |
| Colyseus Cloud | 15 $ | 15 $ | 15 $ | ? | çerçeveye bağımlılık |

Kaynaklar: developers.cloudflare.com/durable-objects/platform/pricing, /workers/platform/pricing, docs.fly.io/about/pricing,
hetzner.com/cloud/regular-performance, colyseus.io/pricing. Doğrulanamayan: DO'da 30 Hz `setInterval` kararlılığı, DO'nun Türkiye'ye
göre konumu ve gecikmesi (yer ipucu garantisiz), Fly/Hetzner için oda başına makine kapasitesi (tahmin).

Öneri: **Cloudflare Workers Paid (5 $/ay)**. Çekirdek ve oda sağlayıcıdan bağımsız; gecikme kötü çıkarsa aynı kod Node ile
Fly/Hetzner'e taşınır. Kullanıcının adımları: (1) Cloudflare panelinde Workers & Pages > Plans > Workers Paid; (2) bu bilgisayarda
`wrangler login` (ilk yayın için). Prototip ve `wrangler dev` denemesi için ikisi de gerekmez.
8 Ara doğrulaması: SQLite Durable Object ücretsiz planda da var (100.000 istek/gün, 13.000 GB-s/gün; iskelet `new_sqlite_classes`).
4 kişilik oda ≈ 21.600 faturalı istek/saat → ücretsizle günde ≈ 4-5 oda-saat: deneme ve yayın provası için yeter. Bu bilgisayarda wrangler girişi
zaten var (`wrangler whoami` geçerli); `wrangler dev` denemesi geçti.
8 Ara: Workers Paid hesapta zaten etkin (kullanıcı). Prototip yayında: https://hayalet-avcilari-oda.mahmuttari.workers.dev (oyuna bağlı değil;
masraf sigortaları SRV4). Bu PC'den ping ≈ 70 ms.

Yol haritası (bayrak `?sunucu=…`, varsayılan kapalı; lobi/eşleşme Firebase'de kalır, oyun içi trafik WebSocket'e geçer):
- S0 (2-3 gün): ağ katmanı, sabitlerin tek kaynağı, `wrangler dev` denemesi.
- S1-S2 (≈ 1,5 hafta): oyuncu hareketi + tahmin/uzlaştırma, mermi ve hasar; harita verisi (duvar, su, köprü) sunucuya.
- S3 (4-5 gün) hayalet YZ ve yol bulma; S4 (3-4 gün) boss ve elit; S5 (4-5 gün) toplanabilir, sandık, totem, balon, araç, pet, bot;
  S6 (2-3 gün) bölüm geçişi, canlanma, bitiş. Kimlik: Firebase ID belirteci sunucuda JWKS ile doğrulanır.
- Toplam 20-26 iş günü (4-5 hafta; §3 C'deki 2-3 hafta iyimserdi).

İlerleme (8 Ara akşam, SRV6, `f76d95a6`; ayrıntı DEVIR.md):
- **S0 TAMAM:** ağ katmanı `www/ag-sunucu.js` (yalnız `?sunucu=cf|ev|yerel|oto|wss://adres` ile yüklenir; sunucu listesi, ping ile seçim, yeniden bağlanma,
  sürüm uyumu; oda adı = Firebase oda kodu), sabitlerin tek kaynağı `www/cekirdek/sabitler.js` (11 hareket/mermi değeri; hayalet doğum/hız sabitleri S3'te).
- **S1 hareket kısmı TAMAM (bayrak arkasında):** yerel oyuncu tahmin + uzlaştırma, öteki oyuncular sunucudan ara değerleme; harita engelleri oyunun gerçek
  çarpışmasından kurulan hücre ızgarasıyla (4-8 px; duvar, su, köprü, yan kule, kapalı köprü) sunucuya gider, çarpışma iki tarafta birebir. Yürüme dışı yer
  değiştirmeler (tepme, araç, düşme, bölüm başı) ISINLA ile bildirilir (sunucu şimdilik kabul eder). Protokol v2.
- Ölçüm: yerelde A → B görünme gecikmesi ortanca 91-151 ms (6 koşu; ≈ 115 ms'si ara değerleme), bant yalnız hareket için istemci başına ≈ 0,55 KB/sn iniş +
  0,88 KB/sn çıkış (2 oyuncu); Cloudflare ping ≈ 70-75 ms; harita kurulumu yolculukta ≈ 0,6-0,8 sn işlem (6 ms/kare dilimli), RLE 4,3 KB.
- **Kalan S1-S2:** mermi ve hasar (bugün Firebase/kurucu yolunda); tepme/araç/düşmenin sunucuda hesaplanması (ISINLA güveni kalkar); köprü ağzı huni
  yönlendirmesi ve eğri yüzeyde kayma (ızgara yerine biçimlerin sunucuya taşınması); zayıf tablette harita kurulum süresi ölçümü. S3-S6 değişmedi.
- MT'deki Node kopyası protokol 1'de: güncellenene kadar yeni istemciyi RED(SURUM) ile geri çevirir (oyun Firebase yolunda sürer).

İlerleme (8 Ara gece, SRV8; ayrıntı DEVIR.md):
- **S2 TAMAM (bayrak arkasında), S3'ün ilk dilimi:** klasik haritalı çevrimiçi odada temel hayaletin doğması, yol bulması (oyunun yol alanı, süzülme),
  kovalaması; düz oyuncu mermisi (ATES), mermi–duvar / mermi–hayalet çarpışması, hayalet canı ve ölümü, hayalet–oyuncu teması ve dokunulmazlık kararı
  sunucuda. İstemci sunucunun hayaletlerini ara değerler, kendi mermisini görsel olarak tahmin eder, ölüm ve temas OLAY'larını ses / efekt / ödül / can
  koduna bağlar. Protokol v3 (ATES, VURUS, BOLUM, OYUN_DURUM, 3 bitlik harita hücresi).
- Ölçüm (yerel): vuruş bildirimi → ötekinde ölüm ≈ 11 ms + ağ; ateş → ötekinde ölüm ortanca 224 ms (uçuş dahil); bant oyuncu başına iniş 16 hayalette
  ≈ 3,2 KB/sn, 40 hayalette ≈ 7,5 KB/sn; sunucu CPU oda başına adımda ≈ 0,16 ms (bir çekirdeğin ≈ %0,5'i).
- **SRV10 (S3a) TAMAM (bayrak arkasında, 8 Ara gece):** ateş eden hayalet (oyunla aynı paylar) ve düz düşman mermisi sunucuda; protokol v4 (DMERMI, GORUS,
  OLAY 6). Bant: düşman mermisi + olayları oyuncu başına ≈ 13 B/sn (40 hayalet, 7 atıcı). srv10 36/36, srv11 11/11.
- **Kalan S3:** S3b ATS1 türleri (parabol, büyü, top, dinamit) sunucuda; S3c yolculuk haritası ve Dünya Turu doğumu (yuvalar, bölge kotaları);
  S3d itme / donma / kasırga / totem etkileri.
  **S4:** boss, minyon, elit; oyuncu canının sunucuda tutulması; özel mermilerin (güdümlü, alanlı, delen, süper) sunucuda benzetimi (bugün VURUS bildirimi).
  **S5:** toplanabilir, sandık, totem, balon, araç, pet, bot; hayalet görüntüsünde ilgi alanı / 10 Hz. **S6:** bölüm geçişi, canlanma, bitiş; kimlik
  doğrulama ve BOLUM / VURUS yetkisi. Kalan iş tahmini değişmedi (S3 kalanı 2-3 gün, S4-S6 ≈ 10-12 gün).
- Bekleyen kullanıcı kararı: sunucuda herkes gerçek hızda oynar (yavaş cihazda ağır çekim olmaz; §8).

Çizim tarafında kalan: saha denemesi → bayrak kararı (1 gün); önbellek tuvallerini GL'ye teslim (2-3 gün); kenar yumuşatma ve
kalan yedek yollar (1-2 gün); atlas kapsamı kararına göre üretim ve menü önizlemesi (3-6 gün).

## 10. 11–12 Aralık 2026: sunucu varsayılan açık, geniş görüşün bellek payı

- BAY1 (`42b64110`): çevrimiçi oyun varsayılan olarak oda sunucusunda (oto: İstanbul VPS > Cloudflare > ev; `?sunucu=0` eski Firebase eşler arası yolu).
  Kullanıcı: "Hemen şimdi". Ping en üst satırda (AGP1).
- KMR2/KMR3: görüş uzun kenarı 1050 dünya birimi, oyun kamerası 55°. Zemin halkası telefonda 12 → en çok 14 parçaya çıktı (≈ %10 bellek);
  `test/gpu2.test.mjs` bütçeleri buna göre 14 parça / 57 / 110 MB (TRJ1). Görüş dünyadan büyük olabildiğinde dünya dışı hücrelerin eski ölçek
  parçaları artık yedek tutulmuyor (bellek sızıntısı; `test/trj1.test.mjs`).
- UTK1 ülke takları tembel yüklenir (ülke başına 2 × ≈ 25 KB webp, ülke resim önbelleği 3 ülkeyle sınırlı); açılış yükü değişmedi.
