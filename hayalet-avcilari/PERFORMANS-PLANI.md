# Hayalet Avcıları: performans planı ("Brawl Stars mantığı")

7 Aralık 2026. Kullanıcı: "Online oyun denemesinde bulunduk. Kayıtlarını incele. Brawl Stars en dandik telefonda bile akıcı
oynuyor. Biz neden hala donuyoruz? Brawl Stars gibi biz de aynı mantıkla oyunu derleyelim."

Bu belge kanıtı, yapılanı ve kalan aşamaları (etki, maliyet, risk) toplar. B, C ve motor değişimi **kullanıcı kararıdır**;
uygulanmadı.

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
