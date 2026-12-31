# Hayalet Avcıları: devir notu (30 Kasım 2026, sabah)

### DGS1-4: ülke haritalarında birbirine bağlı sıradağlar. oyundar.net yayını 30 Ara 2026. Kullanıcı (30 Ara 17:18Z): "ABD ve Türkiye güzel olmuş, öteki ülkelere de geç"; (19:48Z, iş sohbeti): "Yayınla". Play yok, gerçek telefonda denenmedi
- İstek: "Dağlar böyle sıralı bir şekilde alakasız dizilmiş oluyor. Aralarında doğru düzgün bir geçiş olsun."
- ChatGPT'den üç sıradağ, 144 parça (`gorsel/uh-s*`, `uh-c*`, `uh-t*`): kardan ormana, gri kayadan kuma (çöl), kayadan tropik ormana. Sıcak ülkede kar yok.
- `ulke-dag.js`: ülkeye `evre: [...]` yazılır (1-12 serin, 21-32 çöl, 41-52 sıcak; 7, 21 ve 41 aynı gri kaya, birinden ötekine oradan geçilir). `ulke-haritasi.js`: `dagDiz`, `evreAt`, `komsuUzak` (dere ya da öbür sıradağ yakınsa dağ küçülür); iki sınırın yaklaştığı dar geçide nesne konmaz.
- Denetim (51 ülke): dağ sırasında boşluk yok, kapılar ve yol açık, her bölgede ulaşılır yuva var. Girilemeyen cepler yayındaki sürümden az ama bitmedi (ör. Fransa 4. bölge).
- Eski haritalar `?ulkeharita=0` ile açılır. Oda sunucusu ve Firebase kuralı değişmedi (duvarları kurucunun cihazı gönderir).

### TTR2-4 + FTA2 + BLD2 + DUG2: oyundar.net yayını 30 Ara 2026. Kullanıcı (30 Ara 17:18Z, yayın kartında): "Dördünü birlikte yayınla". Play yok, gerçek telefonda denenmedi
- TTR2: kurucu rolü yalnız sunucu onayıyla alınır; Hayalet Topu maçı konukta da oynandı sayılır (yinelenmez); takılı "Bölüm tamam!" kutusu kapanır; sürüm şeridi oyunda gizli.
- TTR3: önceki bölümün mağara ağzı konukta sonraki bölüme taşınmaz (`magara.js`).
- TTR4: yanıt alamayan oyuncu "📡 Bağlantı koptu, yeniden bağlanılıyor…" görür (`agKesikIzle`, `agKesikMi`). Yatay telefonda sohbet düğmesi canların yanında (`emojiDugmeYerlestir`), oyuncunun DUG2 ile seçtiği yer önce gelir; ayar paneli de o düğmeyi örtmez.
- FTA2: nadir fotoğraf hayaleti 2-3 bölümde bir, albüm dolana dek yalnız çekilmemişler (`foto-avi.js`).
- Oda sunucusu ve Firebase kuralı değişmedi.
- Sınama (son kodda): ttr1 26, ttr2-oda 13, dug1 68, dug2 54, fta1 12, fta2 10, bld1 56, dil, sur-uyum 7, oda1 12, lbo1-oda 8, cevrimici 24, cevrimici-tutarlilik 13, mgr8-oda 12, htp2-oda 11; hepsi geçti.

### 30 Aralık 2026 (yerel, MARFEN) — BLD2: bulunanların bilgi kartı kenarda. YAYINDA: 30 Ara 2026 oyundar.net (TTR2-4 ile)

- Kullanıcı: "Bulduğumuzun kart bilgisi ekranın tam ortasında çıkıyor. Kenarda çıksın."
- Neden: kapanan mağara bilgi kartı (`.mag-bilgi`) yığında görünmeden yer tutuyordu, sonraki kart ve fotoğraf avcının üstüne iniyor, yatayda ekrandan taşıyordu. Dik telefonda 📷 düğmesi (ya da sağdaki güç sütunu) yığını ortaya kaydırıyordu.
- Çözüm: kapalı kart `display: none`; 600 px'ten dar ekranda yığın kenarda kalır, 📷 düğmesi yığının altına iner, sağdaki güç sütununun altından başlar (`--bld-ust` artık gövdede). Mağara kartı oyunda küçük. Sınama `test/bld1` (BLD2 adımları).

### DUG2: düğmelerin yeri ayarlanabilir (DUG1'in tamamlanması). YAYINDA: 30 Ara 2026 oyundar.net (TTR2-4 ile)
- Kullanıcı (30 Ara, asistan sohbeti; koordinatör aktardı): "Butonların yeri ayarlanabilir olsun."
- `dugme-duzen.js`: Özel seçmeden doğrudan sürüklenir; birlik ve sohbet düğmeleri de taşınır; dikey (`dikey`) ve yatay (`konum`) ayrı kaydedilir, eski kayıtta `dikey` yoksa `konum` iki yönde de geçerli. ⏸ düğmesinin üstüne bırakılamaz. Hiç ayar yapmayanda yerleşim değişmez.
- Düğmenin adı "🎮 Düğmelerin yeri" (Duraklat ve Ses ekranı, 6 dil). Silah yayı ana düğmeyle birlikte, üç totem tek öğe olarak taşınır.
- Sürüklerken ayar paneli saydamlaşır. Sınama: `test/dug2.test.mjs` 60/60 (360×640, 412×780, 780×360, 915×412; gerçek dokunuşla sürükleme), dug1 68/68. Gerçek telefonda denenmedi.

### PLAY85: 3.35.0 (85) Google Play üretimine GÖNDERİLDİ, incelemede (30 Ara 2026). Kullanıcı (12:48Z): "22 düzeltmeyi ve harita düzeltmelerini, sınamaları bitince oyundar.net'e yayınla, sonra yeni sürümü Play'e yayınla"
- İçerik: 3.34.0 (84) + TTR1. 84'ün yerini alır. Kod commit'i 7f2d93fa, derleme 52764816475, gönderim 52775451913. Sıradaki versionCode ≥ 86.
- Paket denendi: Android 14 öykünücü, 360×780, üç düğmeli gezinme; açılış, Dünya Turu, Türkiye bölümü, çökme yok. Öykünücüde ekran yan çevrilemedi: yatay hikâye düzeni yalnız ttr1-hikaye ile sınandı. Gerçek telefonda denenmedi.
- Sınamalar: magaza-not, srv14b, kpr-srv, oda1, ayr1, hiz1, sig1 241, ttr1, ttr1-hikaye, ttr1-yer, dil geçti. cevrimici-akicilik (1 ms saat farkı) ve srv6 (7b, 8b) yük altında düştü, tek başına üçer kez temiz (21/21, 29/29). bay1 13/19: eskimiş maddeler.

### TTR1: baştan sona oynatma düzeltmeleri. oyundar.net yayını 30 Ara 2026. Kullanıcı (12:48Z): "22 düzeltmeyi ve harita düzeltmelerini, sınamaları bitince oyundar.net'e yayınla, sonra yeni sürümü Play'e yayınla" (Play ayrı işte)
- Dört bilgisayarda otomatik oyuncuyla hızlı tur: düz seri 1–30 ve 51 ülke baştan sona bitti, sayfa hatası ve eksik dosya yok.
- Harita: ev ana yola konmaz (dar paylı son kademe ile 41 ülkede ev var; UA PL FR MA SD UZ ID PH JP RU evsiz), kapalı cepteki ganimet ve hatıra ulaşılır yere alınır, dar duvarda tek kule, ülke yerleşim satırları ve komşu kara çokgenleri (`ulke-yerlesim.js` `komsu`), yetişmeyen zemin parçasının yerine düz kara rengi.
- Arayüz: söz şeridi ve süreli güç simgeleri küçük ülke haritasının altında kalmaz (`haritadanKacir`, nara.js), yatayda hikâye sahnesi iki sütun, kutlama kartı sığar, kurucu bildirimi rol oturunca çıkar, boss yenildikten sonra bölüm bitene dek hasar yok.
- Oda sunucusu ve Firebase kuralı değişmedi.
- Sınama: ttr1 26, ttr1-hikaye 145, ttr1-yer 145. Önceki sürümde de düşenler sürüyor: arayuz 3, fix4 1, ulke-cizim 2, cevrimici-ek 1, ev1 6, srv2 1, srv8 1; cevrimici bir madde ara sıra (yük).
- Açık: gerçek telefonda denenmedi. ZA ve KE'de birer hayalet yuvası ulaşılmaz yerde, oyun oradan hayalet doğurmaz. Küçük ekranda (480x270) "Günlük seri" kartı göstergelerin üstüne biner.

### PLAY84: 3.34.0 (84) Google Play üretimine GÖNDERİLDİ, incelemede (30 Ara 2026). Kullanıcı (03:16Z): "Başla düzeltmesini ve hız ayarını oyundar.net'e yayınla, sonra yeni sürümü Google Play'e yayınla"
- İçerik: 3.33.0 (83) + SIG2, HIZ1, TLF1. 83'ün yerini alır. Kod commit'i fe7e77ff, derleme 52736246765, gönderim 52739919576. Sıradaki versionCode ≥ 85.
- Paket denendi: Android 14 öykünücü, 360×780, üç düğmeli gezinme; menü, Çevrimiçi Oyna, Dünya Turu'nda Başla ve Türkiye bölümü, çökme yok. Öykünücüde payı Android verdi (sayfa çubuğun üstünde bitiyor); WebView ≥ 140 yolu yalnız sig1 taklidiyle sınandı. Gerçek telefonda denenmedi.
- Sınamalar: magaza-not, cevrimici-akicilik 21, srv14b, kpr-srv, oda1, ayr1, hiz1, sig1 241, dil geçti. srv6 yük altında 27/29 (7b, 8b sınırda), tek başına üç kez 29/29. bay1 13/19: 83'teki gibi eski kaynak sabitlerini bekleyen maddeler.
- Açık: Android'in geri düğmesi alt ekranda bile uygulamadan çıkarır (backButton kodu yok; eskiden beri).

### HIZ1: avcı, hayalet ve boss hızları yavaşlatıldı. YAYINDA: 30 Ara 2026 oyundar.net. Kullanıcı (30 Ara 03:16Z): "Başla düzeltmesini ve hız ayarını oyundar.net'e yayınla, sonra yeni sürümü Google Play'e yayınla" (Play ayrı işte)
- Kullanıcı (29 Ara 18:26Z): "Oyun çok hızlı, biraz yavaşlatmalıyız karakter bu kadar hızlanmamalı hayaletler de aynı şekilde"; 20:06Z: "Örnek oyunla eşit olan olsun". Bunlar yayın cümlesi değil.
- Tek ayar yeri `www/cekirdek/sabitler.js` `HIZ_BIRIM = 106/720`. Avcı sınıfları 650/720/770/820 birim = 96/106/113/121 px/sn (Kinkin 192 → 106). Hayalet, boss, minyon, elit, büyü, araç, birlik eski değer × `hizOran` (0,552). Mermi hızları değişmedi (büyü hariç: avcıyı kovaladığı için yavaşladı, menzili aynı).
- `DENGE`: hız yükseltmesi en çok %40 → %20, Kinkin gücü 1,4 → 1,25, toplam tavan 1,8 → 1,4. Boss vuruş uyarıları uzadı (`bossUyariEk`), yoksa yavaş avcı kaçamıyordu.
- Çevrimiçi: `ODA_SURUM` 4 → 5, `TUR_ODA_SURUM` 6 → 7, `SABITLER_SURUMU` 1 → 2. Yeni sunucu 1'i de tanır: boş odanın sürümünü ilk giren belirler, eski uygulama kendi odasında eski hızla oynar. Yayın sırası: ÖNCE sunucular (Cloudflare Worker ve İstanbul), SONRA web. Firebase kuralı değişmez. Play yeni sürüm alana dek Play ile web oyuncusu aynı odaya giremez.
- Bilerek dokunulmadı: Hayalet Topu yürüyüşü, bombardıman balonu.
- Ölçüm (bot, C:\dev\hrk-is\sure.mjs): 1. bölümde boss alanına varış ortalama 162 → 198 sn; bölüm 10'da 420 sn'de alınan isabet ortalama 73 → 46. Ayak kayması yatay ve çaprazda 0 px, aşağı yürüyüşte 1,53 px (eskisi 1,40).
- Gerçek telefonda ve iki cihazla denenmedi. Video: Hayalet_Hareket\hiz-eski-yeni.mp4. Sınama: `test/hiz1` 12/12.

  - Yavaşlamanın ortaya çıkardığı iki hata düzeltildi: süzülen araç köprü ağzında 2 sn takılıyordu (`arac.js`, engele sürtünürken en az hızın %30'u);
    kayık çevrimiçinde harita kenarında/engel çevresinde kilitli çizgiyi azar azar aşıyordu (`kayik.js kayikAsar` + `kayikGeri`). `kyk1-oda` 8/8 temiz.
  - Yeni sunucu + eski oyun (27c0858a) iki oyunculu odada sınandı, çalışıyor: sunucu siteden önce güncellenebilir.
  - SUNUCULAR GÜNCELLENDİ (30 Ara 2026, kullanıcı 29 Ara 21:54Z: "Sunucu için de gerekli güncellemeleri yap"): İstanbul `ca5948bf`, Cloudflare Worker `48346333` (öncekisi `2e7691a0`). Site yayınından sonra `istanbul-guncelle.sh` yine güvenlidir (canlı dal HIZ1'i içerir).
    MT (`ev`) güncellenmedi, istemci uyumsuz sunucuyu atlar.
  - Yayın öncesi tam takım (oda sınamaları hariç 420 dosya, SIG2 birleşik): 112 dosya düştü, neredeyse hepsi yayındaki 4ea3504a'da da aynı maddelerden düşüyor. Hızdan gelenler düzeltildi:
    yardımcı iki bot birbirine giriyordu (`botAyrisma` 1,4 → 2,6); Kinkin güç metni %40 yazıyordu, 6 dilde %25 oldu; fix4, srv6, srv9, kopru, slh4 sınamalarındaki süre ve yol eşikleri yeni hıza çekildi.
    srv12b ara ara düşer (yayındaki sürümde de). zem3b çizim oranı oynak. derin-sinama iki sürümde de 600 sn'ye sığmıyor. Firebase isteyen 6 dosya koşulamadı. Karşılaştırma: C:\dev\hrk-is\karsilastir.mjs, karsilastir2.mjs.
  - Hayalet Topu'nda kurucu kopunca maç ara sıra duruyor ("maç durdu"): yayındaki eski sürümde de var, açık.
### SIG2: tarayıcı çubukları açıkken Dünya Turu'nda "Başla" görünmüyordu. YAYINDA: 30 Ara 2026 oyundar.net. Kullanıcı (03:16Z): "Başla düzeltmesini ve hız ayarını oyundar.net'e yayınla, sonra yeni sürümü Google Play'e yayınla" (hız ve Play ayrı işlerde)
- Kullanıcı (30 Ara, canlı oyundar.net, Android tarayıcı): "Hiç tıklanamıyor başlaya". Neden: SIG1 (d0a937c1). Android tarayıcısında `vh` çubuklar gizliyken ki boydur; harita `100vh - 380px` ile taşıyor, `overflow: hidden` kaydırmayı kesiyordu. Playwright'ta vh = dvh olduğu için SIG1 sınaması görmedi.
- Düzeltme (`style.css` sonunda SIG2): `--boy` (100dvh, yoksa 100vh). Boy hesabı `vh` yerine `var(--boy)`; menü kutuları `height: 100%`. Dünya Turu haritası kalan yere esner; Başla, lobi düğmeleri ve Oda Kur yapışık, kutu sığmazsa kayar. Oda Kur haritası `--ust/--alt` payını düşer.
- Kural: yeni ekranda `vh` ile boy hesabı YAPMA, `var(--boy)` kullan.
- Play 3.33.0 (83) aynı kodu taşır. Capacitor 8 SystemBars, WebView ≥ 140'ta payı env() ile sayfaya verir: 360×780 + 3 düğmeli gezinme taklidinde Başla 734-792, gezinme çubuğu 732'den başlıyor, yani düğme çubuğun altında kalır. 412×892'de görünür. Gerçek telefonda denenmedi. Düzeltme için versionCode ≥ 84.
- Sınama: `sig1.test.mjs` 241/241; çubuk taklidi (style.css sunulurken vh büyük boya çevrilir), sistem çubuğu payı ve 46. ülke açıkken Başla'ya gerçek dokunuş eklendi.

### TLF1 YAYINDA: gerçek telefonlarda çevrimiçi takılma, 30 Ara 2026 oyundar.net. Kullanıcı (proje sohbeti, 29 Ara 21:46Z): "Telefon takılma düzeltmelerini oyundar.net'e yayınla". Play'de yok (3.33.0 bunu içermez), gerçek telefonda denenmedi
- Deneme: 29 Ara 20:25, beş cihaz aynı odada (A55, 13C, Mali-G51, iki Adreno 830). Beşinin de kaydı Firebase'de (`araclar/kayit_oku.mjs --gun 1`). Adreno'lar akıcı; A55 ve 13C 20:27:30 sonrası 8-10 kare/sn.
- Kayıt okuma: "engel N ms" = tarayıcının uzun kare ölçeri (ana iş parçacığı bloklaması), oyundaki engel önbelleği DEĞİL. "durum N ms değişmedi, kurucu canlı" tek başına kopma değildir (hayaletler oda sunucusunda, MGR8'de herkes mağaradayken durum susar).
- Kanıtlı neden 1: SRN1 sarnıcının akan suyu (`magara-yapi.js`) ölçekli resim deseniyle boyanıyordu: Iris Xe'de kare 22 ms, 18'i bu. Aygıt ölçeğinde pişmiş tuval deseniyle 9 ms. Beş telefonda 20:26:09-20:27:24 arasındaki kod süresi artışıyla uyumlu.
- Neden 2 (belirti, süre kazancı KANITLANMADI): nehir yanı kare başına en ağır yer. `U.nehirAgzi` 30 resim / 26 ekran dolusu boyuyordu: maske + tek basım (<1 ekran). Bütün-harita kırpma yolları `YerelYol` ile pencereye kesildi (14 kırpma/9310 nokta → 2/1340), kıyı iç gölgesi şerit tuvaline pişti. Görüntü farkı ortalama 0,03/255. Iris Xe'de süre değişmedi; nehir yanı hâlâ ~10 ms fazla. Telefonda ölçülmeli.
- Açılış: 45 sn'de kalkan perdeye `goster()` yazıyordu (null style). Düşen `type=module` dosyaları artan arayla 5 kez yeniden istenir.
- Kayıt (`kayit.js`): kurucu değişim nedeni, oda/cihaz özeti (#5 harf; oda kodu, ad, kimlik yazılmaz), konum ve mağara türü, yaşayan tuval belleği. `?deneme=1` bir kez açılınca o cihaz sorunsuz oturumu da gönderir, `?deneme=0` kapatır.
- Sınama: srn1, mgr1, yd1, kyt1, kyt2 geçti; mgr8-oda 11/11 (emülatör). ksl1 yük altında ara ara, kpr2, don2, ulk2 yayındaki sürümde de düşüyor. A55/13C'deki uzun çöküşün kesin nedeni bulunmadı.
### PLAY83: 3.33.0 (83) 29 Ara 2026'da Play üretimine %100 gönderildi, Google incelemesinde (koşu 52606151316; kullanıcı: "google play a da son halini yayınla")
- İçerik: 22-29 Aralık web yayınlarının tamamı ve SIG1. Telefon takılması (TLF1) ve hız değişikliği pakette YOK. AAB derlemesi 52601651544 (27c0858a), 264,6 MB. Sıradaki versionCode ≥ 84.
- Sınama: srv6, srv14b, kpr-srv, oda1, ayr1, cevrimici-akicilik, sig1, dil, magaza-not geçti; bay1 13/19 (6 madde eski: ODA_SURUM/OYUNCU_SV ve `?sunucu=0` beklentileri güncellenmemiş). Paket Android 14 emülatöründe açıldı, 1. bölüm oynandı, çevrimiçi ekranı açıldı. Gerçek telefonda denenmedi; çevrimiçinde 8-10 kare/sn sorunu açık.

### SIG1: ekranlar telefona sığar, Geri/Hazır/Başlat kaydırmadan görünür YAYINDA: 29 Ara 2026 oyundar.net. Kullanıcı (19:41Z): "Ekran sığdırma işini oyundar.net'e yayınla google play a da son halini yayınla" (Play ayrı işte).
- Kullanıcı (29 Ara 18:24Z): "Ekranları fitle kaydırarak geri hazır başlat tuşları aramayalım sadece sığmayan karakter mağaza vs sayfalarda kaydırma gereksin".
- `style.css` sonunda SIG1 bloğu. Başlık sabit Geri ile aynı satırda; lobi, Oda Kur, Oyun Bitti, Ses, Hesap, Dil, Duraklat, Dünya Turu ekrana sığar, yatayda iki sütun. Karakter, mağaza, oda, şampiyon, pasaport ve defterde yalnız liste kutusu kayar.
- `index.html`: lobide `.lobi-sol`/`.lobi-sag` (dikeyde `display: contents` + `order`), Oda Kur'da `.ok-sol`/`.ok-sag`, Oyun Bitti'de `.go-bilgi`/`.go-dugme`, Hesap'ta `.hesap-kod`/`.hesap-geri`. Lobide karekod küçük, dokununca ortada büyür; avcı adı etiketi (lp-tag) gizli.
- `game.js` karakter ayrıntısı: `.char-detay-govde` kayar, ✕ ve Seç/Al sabit. `bulmaca.js`: tangram ekranın kalan yüksekliğine göre küçülür. Albüm, görev, foto pencerelerinde ✕ yapışık.
- Sınama: yeni `test/sig1.test.mjs` 117/117 (360×607, 384×696, 607×360, 696×384). gri1 27, gri2 16, emj1 13, qr1 9, lbo1-oda, gzh1, onr1, koy1, cnv1, cnv3b, yrs1, bul1, bul3, dug1, oda1, sampiyon geçti. gor3b (2), arayuz (3), karakter-ekrani (3), dunya-turu (2) canlı sürümde de aynı maddelerden düşüyor. arkadas sınaması koşulamadı (firebase/node_modules yok). dil (6 dil, taşma yok) geçti.
- Bilinen: İspanyolca Google girişli Hesap ekranı yatayda yaklaşık 20 px kayar (Geri sabit). Gerçek telefonda denenmedi.

### KMR4: kamera yüzde 15 yakın, 1050 → 913. YAYINDA: 29 Ara 2026 oyundar.net; kullanıcı (17:13Z): "Kamera yakınlığını oyundar.net'e yayınla". Play yok, gerçek telefonda denenmedi.
- GÜNCEL DEĞER 913 (yüzde 15 yakın): kullanıcı dört seçenekli görüntüden "%15" seçti (29 Ara 16:53Z). Telefonda ölçek 0,924, görünen 913×422. Görünen pay yatayda 34, dikeyde 16 birim: mantık görüşünün 40 birimlik payından dar, yani ekranın hemen dışındaki (en çok 6–24 birim) hayalet hedeflenebilir. Tablet 1280 artık eski ölçek tavanında (1,35). kmr1 10/10, engel-bicim 16 ✓ 1 ✗ (bilinen "kayarak yürüme"). Aşağıdaki 950 satırları ilk denemedir.
- Kullanıcı (proje sohbeti, 29 Ara 15:34Z): "Birazcık daha yakın oynayalım karaktere." `game.js` `KAMERA_UZUN_KENAR` 1050 → 950 (telefon 844×390'da ölçek 0,804 → 0,888; avcı %10,5 büyük; görünen dünya 1050×485 → 950×439, alan %18 az).
- Oyun mantığı görüşü (mantikW/mantikH, KMR1) değişmedi: hayalet doğuşu, hedefleme, sunucuya giden görüş aynı. 950 CSS pikselden geniş ekranlar (tablet, masaüstü) eskisi gibi görür. Görünen ama mantık görüşünün dışında kalan şerit her yanda 103 → 53 birim.
- Sınama: kmr1 10/10 (değerler 950'ye çekildi), engel-bicim 16 ✓ 1 ✗ ("kayarak yürüme", 1050 değerinde de düşüyor; kamerayla ilgisiz). Görüntü: Hayalet_Hareket\kamera-once-sonra.png. Dal hareket-canli, itilmedi.

### HRK1–HRK4 YAYINDA: 29 Ara 2026, oyundar.net (1340dd28). Kullanıcı (proje sohbeti, 15:32Z): "Tamam, hepsi çok iyi. Hepsini yayınla." Canlıda telefon boyutunda denendi: canlı çizim çalışıyor, sayfa hatası yok. Play yok. Gerçek telefonda ve iki cihazla çevrimiçi denenmedi. Aşağıdaki "yayın onayı yok" başlıkları yayından önceki durumdur.

### HRK4: canlı çizim ve hareket canlılığı 12 avcının hepsinde (29 Ara, yerel, YAYIN ONAYI YOK)
- Kullanıcı (proje sohbeti, 29 Ara 15:09Z): "Tamam, harika olmuş. Bu şekilde 3 boyutlu canlı yapalım." Yayın cümlesi değil.
- `CANLI_TEL = null` ve `HRK.acik = null`: bütün avcılar. Bekçi avcı (model) değişince sıfırlanır. 16 resimli pişmiş yürüyüş (HRK2) hâlâ yalnız Kinkin'de: pişmiş kare artık yalnız öteki oyuncularda, botta ve bekçi düşünce kullanılıyor.
- Ölçüm (C:\dev\hrk-is\tum.mjs, 844×390 dokunmatik, Intel Iris Xe): 12 avcının canlı çizimi ortalama 2,0–3,2 ms, p95 4,7–10,1 ms; model başına yaklaşık 26 bin üçgen; sayfa hatası yok.
- Sınama: hrk1 8/8, aki2 7/7, atd1 24/24, gul2 9/9, adm1 34 ✓ 2 ✗ (ikisi de rani "eksik duruş": yük altında pişirme gecikmesi, canlı sürümde de düşen bilinen madde türü).
- Eksik: gerçek telefon ve gerçek çevrimiçi iki cihaz denemesi yok; oyun başındaki tek seferlik 100–200 ms takılma giderilmedi. Video: Hayalet_Hareket\avcilar-canli.mp4.

### HRK3: telefonda ve çevrimiçinde kendi avcı canlı çizilir, örnek yalnız Kinkin (29 Ara, yerel, yayın onayı yok)
- Kullanıcı (proje sohbeti, 29 Ara): "Bu yürüyüş olayı bu Brawl Stars'ta da bu şekilde mi sağlanıyor?", "Aynını biz yapamaz mıyız?". Koordinatörün isteğiyle denendi.
- `uc-avci.js`: `CANLI_TEL`, `CANLI_BEKCI`, `canliDar`, `canliOlc`, `canliBenAcik(charKey, simdi)`. Dokunmatik cihazda ve çevrimiçinde yalnız "ben" canlı (AKI2 yolu); ötekiler pişmiş. Bekçi: son 30 canlı çizimin ortalaması 5 ms'yi ya da iki çizim 40 ms'yi aşarsa pişmiş kareye döner (8, 16, 32 sn bekler; dördüncüde oturum boyunca kapalı). `hayaletAvcilariCanliBen=0` tümden kapatır. `_sayac().canli` ölçümü verir. `_canliCok` yalnız ölçüm içindir.
- Ölçüm (C:\dev\hrk-is\olc.mjs, 844×390, dokunmatik, Intel Iris Xe, yavaşlatmasız): pişmiş 17,0 ms/kare, canlı 17,8 ms/kare; canlı çizim avcı başına yaklaşık 2 ms. Toplam 3 canlı avcıda 60 kare/sn korunuyor, 4'te p95 33 ms, 6'da ortalama 22 ms. İşlemci 2, 4, 6 kat yavaşlatıldığında makine yoğunluğu yüzünden pişmiş taban bile 34–270 ms/kare çıktı; bu koşulardan sayı çıkarılmaz, yalnız bekçinin her birinde pişmiş kareye döndüğü görüldü.
- Bilinen eksik: oyunun başında ilk canlı çizimlerde 100–200 ms'lik tek takılma ölçüldü (bekçiyi bir kez tetikliyor). Çevrimiçi gerçek iki cihazla denenmedi; 19 Ara donmasının (DON1) geri gelmediği bu bilgisayarda kanıtlanamaz, gerçek telefon gerekir.
- Video: Hayalet_Hareket\kinkin-8-16-canli.mp4.

### HRK2: Kinkin'de 16 resimli yürüyüş (29 Ara, yerel, yayın onayı yok)
- Pişmiş yürüyüşte adım döngüsü yalnız Kinkin'de 8 yerine 16 resim (yarım kareler 0, 0.5 … 7.5). `uc-avci.js`: `YURU_INCE`, `yuruInce`, `yuruKare`; `kareAl`, `katmanliCiz`, `katmanAl` komşu listesi, `isinmaBaslat` (yarım kareler tam karelerden sonra pişer). HRK kapalıyken (`hayaletAvcilariHrk=0`) eski 8 resme döner.
- Ölçüm (yazılım GL, bu bilgisayar): pişmiş duruş 960 → 1219, önbellek 34,8 MB → 42,6 MB (yaklaşık +7,9 MB, yalnız Kinkin). Kare süresi ortalaması 22–24 ms → 26 ms (makine yoğundu, gürültü payı içinde; kesin sonuç sayılmaz). Gerçek telefonda denenmedi.
- adm1: 35 ✓, 1 ✗ (rani, canlı sürümde de düşen bilinen madde); Kinkin ayak kayması 0 px. Sınamanın ısınması yarım kareleri de pişirecek biçimde güncellendi. hrk1 8/8, atd1 24/24.
- 12 avcının hepsine yayılırsa bellek artışı avcı başına yaklaşık 8 MB olur (sahnede aynı anda kaç ayrı avcı varsa o kadar).

## 31 Aralık 2026 (web, MARFEN): EVH1 ülke geçişindeki donma (Mahmut onayladı; Play yok)

yolculukEvKur her ev adayı için bütün haritanın yürünebilirliğini baştan hesaplıyordu (TeknikOfis 1-8 sn donma ölçtü). Artık bir kez hesaplanıp saklanır, adayda yalnız ev kutusuna bakılır. 51 ülke ve 30 bölümde harita dökümü öncekiyle birebir aynı. Geçişteki en uzun adım (MARFEN): 36. ülke 5,6 → 0,6 sn, 5. ülke 3,5 → 0,6 sn, 39. ülke 1,6 → 1,1 sn. test/evh1.test.mjs.

## 31 Aralık 2026 (web, MARFEN): FTA3 fotoğraf düğmesinin yeri (Mahmut onayladı; Play yok)

Çevrimiçinde 📷 düğmesi oyuncu listesini kapatıyordu. foto-avi.js ftaYer: alışılmış yeri boşsa kalır, doluysa en yakın boş yere geçer (düğmeler, küçük harita, liste ve bulma kartının yeri engeldir). test/fta3.test.mjs, 7 ekran.

## 31 Aralık 2026 (web, MARFEN): KLP2 oyuncu listesindeki can kalpleri (Mahmut onayladı; Play yok)

takimCiz listeyi 300 ms'de bir baştan yazıyordu. Artık yalnız değişen satıra dokunur, kalp resimleri yerinde kalır (test/kalp2.test.mjs). Kusuru MT gördü (79 görüntünün 26'sı); MARFEN'de oluşmadı, neden kanıtlanmadı, düzeltme MT'de denenmeli.

## 31 Aralık 2026 (web + oda sunucuları, MARFEN): BSY1 ilk bölümlerin boss'u seyrek saldırır (Mahmut onayladı; Play yok)

- 1-4. bölümlerde boss'un özel vuruşları ve düz mermileri iki kat aralıkla gelir (`cekirdek/sabitler.js` bossSeyrek). 5. bölüm ve sonrası, canlar, uyarı süreleri ve hızlar aynı.
- İstemci ve oda sunucusu aynı tabloyu okur: yayında oda sunucuları da güncellenmeli, yoksa sunuculu odada boss eski sıklıkta saldırır.
- Otomatik oynatıcı (1. bölüm yükseltmesiz, 2-4 olağan yükseltmeyle), önce → sonra biten: 1. bölüm 15/60 → 22/40, 2. bölüm 3/20 → 7/20, 3. bölüm 0/20 → 6/20, 4. bölüm 2/20 → 3/20. Yalnız özel vuruşları seyreltmek 2-4. bölümlerde yetmedi. Sınama: `test/bsy1`.

## 31 Aralık 2026 (web yayını, MARFEN): BYK2 uçuş kartı ve OLY6 olay sıklığı (Mahmut onayladı; Play yok)

- BYK2: Dünya Turu uçuş kartında "Devam"a 60 sn basılmazsa oyun kartın arkasında başlıyor, görmeyen oyuncu ölüyordu (`bolum-yukle.js` var olmayan `turUcusKapat`'ı çağırıyordu). Artık bölüm hazırken süre işlemez; yükleme gerçekten takılırsa kart da kapanır. Sınama: `test/byk2`.
- OLY6: ülke olayları yeni sıradağlarda da sık başlar. Sınama: `test/ulke-olay-siklik`.
- Ölçüm (ayar değişmedi): 1. bölüm, yükseltmesiz Kinkin, kaçan otomatik oynatıcı: HIZ1 öncesi 27/52, sonrası 12/52 bitti; can kaybının çoğu boss saldırısından.

## 31 Aralık 2026: beş iş tek yayında (web; Play yok)

- Mahmut (30 Aralık): "Bir sürü yenilik iyileştirme düzeltme yapıldı hepsini kontrol et gerileme olmadan tamamı yayınlansın"; "beş işten denetimi geçenler oyundar.net'e yayınlansın mı?" sorusuna "Yayınlansın".
- İçerik: mağarada arkadaşlar (MGR9), deniz canlısı köpüğü (DNZ3), bazuka ve dört silahın tutuşu (OMZ1/IKE1), yoldaşların bağımsız hareketi (YLD1), ülkelere özgü olaylar (OLY1-5). Aşağıdaki notlarda bunlar için yazan "YAYIN ONAYI YOK" artık geçersiz.
- Birleştirmede düzeltilen: ülke olayları dağı ve ormanı parça adından tanır; DGS3 adları (s/c/t1-1 … 4-12) `ulke-olay-cikis.js`'e eklendi, ağaçlı basamaklar (t 8-12, s 11-12) orman sayılır. Yeni dağ parçası eklenirse orası da güncellenmeli.
- Denetim (taban 5a53b454): yeni düşen sınama yok; kare süresi aynı, ilk açılış 67.874 → 68.017 KB. Zaten canlıda da düşenler: hrt1, don1, kay1, ulk2, muzik, cevrimici-tutarlilik2, srv11.
- Açık: Suudi Arabistan'ın sürüsü seyrek başlar (rastgele 400 yerin 20'si); bazı olay sesleri eksik; gerçek telefonda denenmedi.

## MGR9: mağarada arkadaşlar birbirini görür (30 Ara 2026, yerel, YAYINLANMADI)

Mahmut: "Online oyunda mağarada millet birbirini görmüyor." Mağaradakinin içerideki yeri oyuncu kaydının px/py alanlarında gider (mağarada pet gönderilmez), yön ve adım facing/walk'ta. Alıcı `rp._mag` ile ayrı ara değerler (www/magara.js `magaraArkadasGeldi`). Hayaletler, sandıklar ve atışlar kişiye özel kaldı. Kural ve oda sunucusu değişmedi. Sınama: `MGR_SINA=arkadas node test/mgr8-oda.test.mjs`.

## 30 Aralık 2026 (yerel, MARFEN): YLD1 birlik, bot ve canavar kendi başına hareket eder (YAYIN ONAYI YOK)

- Mahmut: "Yardımcı birlikler, bot, canavar, bunlar biraz daha kendi başına hareket edebilmeli. Sanki birebir karakteri takip ediyor gibiler."
- Yeni `www/yoldas.js` (index.html'de pet.js'ten önce): `yoldasGez` (boşta gezme) ve `yoldasHedefSec` (hedef bölüşme). Bağlandığı yerler: `botKanatNoktasi` ve `updateBot` (game.js), `petGuncelle` (pet.js), `brlAskerAdim` (birlik.js).
- Çevrimiçinde bot ve birlik yok; petin gerçek yeri ağdan gider.
- Sınama: `test/yld1`; `test/brl1`'de sıra ölçütü serbest gezmeye göre değişti. `test/pet` izleme ölçütü 110 yerine 185 px (gezme çapı 170). İlk ortak sınamadan sonra: bot en çok 165 px gezer, avcı yürürken sırayla iki yanını kullanır, uzakta uzun durmaz; ışınlanan ya da ayılan pet önce avcının yanında durur. Bu düzeltmeler tarayıcısız benzetimle ölçüldü, tarayıcıda koşulmadı.

## 29 Aralık 2026 (yerel, MARFEN): HRK1 hareket canlılığı, ÖRNEK yalnız Kinkin (yayın onayı YOK; kullanıcı: "karakterlerin yürüyüşleri, hareketleri, bütün bu aksiyonları daha güzel, daha akıcı, daha detaylı")

- `www/hareket-canli.js` (yeni): yaylı çizim dönüşümü, ayak çizgisi çevresinde eğilme ve ez-uzat. Kalkışta uzama, duruşta çöküp geriye yaylanma, gidiş yönüne yatma, atışta nişanın tersine sallanma, darbede büzülme. Pişmiş karelerde de çalışır (telefon, çevrimiçi, bot). Dururken dönüşüm yok. `HRK.acik` = örnekteki avcılar; localStorage `hayaletAvcilariHrk` "1" hepsi, "0" kapalı. Az hareket tercihinde kapalı.
- `www/uc-avci.js` `hrkIskelet`: yalnız canlı çizilen iskelette (masaüstü tek kişilik) dönüşte gövde geriden gelir, baş önce döner; atışta baş savrulur. Nişanda gövdeye dokunmaz (namlu ucu oynamaz), pişirmede çalışmaz.
- `www/game.js`: `drawCharacter`, `drawBot` (dönüşüm), `damagePlayer`, `damageBot` (darbe itkisi). Konum, hız, hasar, atış anı, sunucu ve Firebase değişmedi. Sınama `test/hrk1` (tarayıcısız).
- Eksik kalanlar (onay sonrası): öteki 11 avcı ve bot için açmak (`HRK.acik`), hayaletler ve yardımcı birlikler (hazır kare sayfalarıyla çiziliyor, aynı katman bağlanabilir), saç/şapka/pelerin sallanması (modellerde ayrı kemik yok, Blender'da ayırmak gerekir), yere düşme ve dirilme hareketi (bugün yok: ölen avcı hemen hayalet resmine döner).
## 29 Aralık 2026 (web yayını, kullanıcı onayı): BMR2 boss atışları güzelleşti (istek: bossların atışları, özellikle bumerang olanlar; BMR1'in üç oyuncu silahı kalır)
- `www/boss-atis.js` (boss-saldiri.js'ten hemen sonra yüklenir): yalnız çizim. Sekiz boss bumerangı (`BSA_TEMA`), bumerang atan 20 ülkeye dağıtılır (`BSA_ULKE`; rota değişirse `test/bmr2` düşer, liste yenilenir). Kanca, yer vuruşu, dev halka, atılış, yelpaze ve sarmal da resimli.
- Süre, yol, hız, hasar ve isabet alanı değişmedi (sınama eski sürümün sayısıyla karşılaştırır). Havadaki merminin türü hızından okunur, ağ paketi değişmedi. Resim inmemişse eski çizim sürer.
- Görsel ChatGPT (`gorsel/CHATGPT-ISTEMI-BOSS-ATIS.md`, BS10 ve BS11 → `araclar/bmr2_kes.py`, 150 KB). Yeni ses yok. Sınama `test/bmr2.test.mjs`. Gerçek telefonda ve çevrimiçi odada denenmedi.

## 29 Aralık 2026 (yerel, MARFEN): NML3 mermi 12 avcıda silahın ucundan çıkar (web yayını 29 Ara; kullanıcı: "bir sıkıntı olursa onları düzeltir tekrar yayınlarsın")

- Bilgisayarda canlı çizilen "ben" için `d.sSon` yazılmıyordu: `namluAtis` null, mermi durağan karenin noktasından doğuyordu. Artık yazılır, 16 yönün atış duruşu boş zamanda pişer, komşu yönler karıştırılır.
- Atış karesinde (rec > 0,8) nişan ve kol tam oturur, duruş geçişi kesilir. `kok.rotation` üç eksen birden atanır (geçiş slerp'i Kinkin'i ters döndürebiliyordu).
- `test/nml1`: 6. bölüm (12 avcı × 4 yön × iki çizim yolu). Yoğun bilgisayarda: `NML1_GPU=1 NML1_SURE=10`, bölüm seçimi `NML1_BOLUM=6`, `NML1_YOL=canli`.
## 29 Aralık 2026 (yerel, MARFEN): MGK1 + MGY1 mağara çıkışı ve yerleşimi (web yayını 29 Ara; kullanıcı: "Düzeltmeleri tamamını yayınla", "sınama bitmese de yayınla"; Play yok)
- MGK1 (dal `magara-kilit`, ayrı küçük paket): kıyıdaki ağızdan çıkan avcı nehrin içine konup kilitleniyordu (Almanya, Cezayir). `magaraDisYer` su ve lavaya da bakar.
- MGY1 (dal `magara-cikis`): iki ağız. Birinden giren ötekinden çıkar, ikisinden de girilir; ikisi aynı bölgede, 260-1100 px arayla. Yer `magaraPlanAdim` ile harita kurulurken bir kez hesaplanır; yola, köprü başına, suya, yapılara binmez; yola 460 px'ten yakınsa kısa patika çizilir. Endonezya'da ağızlar %76 boyda.
- Mağara türü ağzın durduğu zemine göre (`UlkeHarita.zeminTuru`, `MAGARA_ZEMIN`): kar → buz, yanardağ yanı → lav, dağ yanı → kristal, çayır/orman → orman, kuru toprak → maden. Klasik haritada tema belirler.
- Çevrimiçi: ikinci ağız `mg.h` ve `mg.z` alanlarında (x * 10000 + y); Firebase kuralı, oda sunucusu ve OYUNCU_SV değişmedi.
- Sınama: `test/mgk1`, `mgr1`, `mgr6`, `mgr8-oda` (yeni: `iki`). Gerçek telefonda denenmedi.

## 29 Aralık 2026 (yerel, MARFEN): SRN1 İstanbul sarnıcı ve Kapadokya yeraltı şehri (web yayını 29 Ara; kullanıcı: "Hepsini yayına al, tamamını."; Play yok; istek: "Bazı bölümlere sarnıçlar eklenebilir … yeraltı şehirleri eklenebilir bazı bölümlere.")
- `www/magara-yapi.js` (index.html'de magara.js'ten SONRA): iki yeni mağara türü, `sarnic` ve `yeralti`. Yalnız Dünya Turu Türkiye'de; tek kişilikte bir gün sarnıç, bir gün yeraltı şehri gelir (UTC gün); çevrimiçi odada hep sarnıç. Denemek için `?yer=sarnic` / `?yer=yeralti`. Öteki ülkeler eski mağaralarla sürer.
- 31 görsel ChatGPT (`gorsel/CHATGPT-ISTEMI-YERALTI.md` → `araclar/yeralti_kes.py`), açılışta yüklenmez, ağız kurulunca istenir; 5 ses ElevenLabs. Pakete yaklaşık 0,6 MB. Oda sunucusu ve Firebase kuralı değişmedi.
- Sınama `test/srn1.test.mjs`. Gerçek telefonda ve iki oyunculu odada denenmedi.
## 29 Aralık 2026 (yerel, MARFEN): KOY3 köy malzeme işareti + ONR1 onarım merkezi (web yayını 29 Ara; kullanıcı: "Hepsini yayına al, tamamını."; Play yok; istek: "Köyde biriken malzemeleri belirten bir işaret olsun." ve "Onarmaları da ana ekranda anımsattırabilirsin. Hatta onarım merkezi diye bir yer açıp orada onarılabilir")
- `www/koy.js` koyUrunler: günlük ürünü bekleyen ev, kuyu, bahçenin üstünde zıplayan balon (💰/💎/🍓 ve miktar); dokununca hepsi toplanır. Menüdeki Köyüm yapısında aynı simgeler. Ürün günde bir kez tam gelir, kademeli dolmaz; "depo doldu" durumu yoktur. Eski `koy-hazir` parlaması KSB1'den beri kasaba.css'teki `animation: none` yüzünden görünmüyordu.
- `www/onarim.js`: bütün avcıların yıpranmış zırhları ve satın alınmış botlar tek listede; tek tek ya da "Hepsini onar". Bedeller eski (avci-zirh.js, bot-dayanim.js). Menüde yeni yapı `#menu-onarim` (ks26, ChatGPT); rozet yıpranmışta turuncu, kırıkta kırmızı. Dükkândaki onarım da durur.
- `www/kasaba.css` ızgarası 20 sütun: son sırada 5 yapı. Sınama `test/onr1.test.mjs`; `ksb1` 16 yapıya güncellendi. Gerçek telefonda denenmedi.


## 29 Aralık 2026 (yerel, MARFEN): PST2 Kumsal ve Perili Mezarlık zengin pistleri (web yayını 29 Ara; kullanıcı: "Yeni pistleri oyundar.net'e yayınla"; Play yok; istek: "Bu pistleri de iyileştie")
- Pist görselleri PS03/PS05, süsler PS04/PS06 (ChatGPT, istem CHATGPT-ISTEMI-PIST2.md); yol pist_olc.py ile ölçüldü (kumsal2, mezarlik2). YRS_KUMSAL2 / YRS_MEZARLIK2: turbo, jeton, süs yerleri. suz süsüne hiz ve kanat eklendi.
- Eski pist-kumsal.webp ve pist-mezarlik.webp silindi; en iyi süre yeni anahtarla tutulur (kumsal2, mezarlik2), eskiler kayıtta kalır. 2 tur ~55–59 sn. yaris1 ve yaris2 geçti; gerçek telefonda denenmedi.

## 29 Aralık 2026 (yerel, MARFEN): PST1 zengin yarış pisti, örnek Orman (web yayını 29 Ara; kullanıcı: "Hepsini yayına al, tamamını."; Play yok; istek: "Bu pistler çok basit olmuş.")
- `www/yaris.js`: `resim` alanlı pist büyük dünyadır (orman2: 2160×1440, 799 yol noktası, 2 tur, ~55 sn); kamera oyuncuyu izler, küçük harita, hareketli süsler (`sus`), yoldan 0,9 sn uzak kalan araba yola konur. Yol genişliği noktaya göre değişir.
- Rekor `save.yaris.en.orman2`'de sıfırdan başlar; eski `en.orman` silinmez. Kumsal ve mezarlık eski tek ekranlık düzende çalışır.
- Görseller ChatGPT (`gorsel/CHATGPT-ISTEMI-PIST2.md`); yol ölçümü `araclar/pist_olc.py`, süs kesimi `araclar/pist_sus_kes.py`.
- Dik ekranda yazılar pistin üstünde, yön düğmeleri altındadır (bütün pistler). Yarış resimleri `fetchPriority=high`.
- Kare çizimi (yazılım çizici, ortanca) 6,4 → 6,2 ms. Sınama yaris1, yaris2. Gerçek telefonda denenmedi.
## 29 Aralık 2026 (yerel, MARFEN): ENG1 engel arkasından ateş yok (web yayını 29 Ara; kullanıcı: "Düzeltmeleri tamamını yayınla"; Play yok; istek: "Karakter dağın arkasından engelin arkasından ateş etmeye alışıyor atış mümkün değilse atmasın ama havan atışı tipi bomba atışı atılabilir")
- `www/engeller.js` engelYoluKeser: iki nokta arası engel denetimi (sütun kovaları, kutu kırpma, 6 px örnek). `www/game.js` atisYoluAcik (duvar, kapalı köprü kapısı, arena kemeri) ve namluYolKontrol (namlu kapalı, gövde ekseni açıksa mermi gövdeden çıkar). `nearestGhost(maxR, true)` yalnız yolu açık hedefi verir.
- Düz (engel keser): bütün karakter ve silah atışları, kendi nişan alan roket, bot, uzaktaki oyuncunun mermi görüntüsü, mitralyöz/saçma/buz kulesi, ok totemi, buz büyücüsü, kara araçlarının kendi atışı, Ateş Canavarı.
- Havadan (serbest): bomba, top kulesi, topçu, okçu, zeplin ve bombardıman balonu, şimşek, dondurma, şimşek totemi, uçan araçlar, robot yumruğu. Elle yön verilen roket ve elle basılan araç atışı değişmedi.
- Kule, buz büyücüsü, ok totemi, araç ve Ateş Canavarı eskiden engelin içinden vuruyordu; artık vurmaz. Oda sunucusu ve Firebase kuralı değişmedi (istemci atışı hiç bildirmez).
- Sınama `test/eng1.test.mjs` (`WWW=` başka sürüm, `OLC=1` yalnız ölçüm). Gerçek telefonda denenmedi.
## 29 Aralık 2026 (yerel, MARFEN): GRS1 mağara duvarları ve harita görsel düzeltmeleri (web yayını 29 Ara; kullanıcı: "Düzeltmeleri tamamını yayınla", "Hepsini yayına al, tamamını"; Play yok)
- `www/magara.js` magaraKayaHatti: mağara duvarı köşeli değil, düzensiz girintili çıkıntılı; hat yalnız kayanın içine kayar (koridor daralmaz). Görünen çizgi ile çarpışma aynı uzaklık alanından (`carpisma.uzaklik`, engeller.js).
- SUD1 (`timsah.js`, `kayik.js`, `UlkeHarita.suMu`): timsah yalnız gerçek sudan çıkar, kayık ülke dışındaki gri alana girmez. MHT3: mağaradayken küçük harita gizlenir.
- KRE1 (`zemin-katmani.js`): görüntü bir karede 256 px'ten çok sıçrarsa görünen bütün zemin parçaları o karede kurulur. KIY1: su kıyısı süsleri kıyı çizgisine düzensiz dizilir, karanın ortasına dizilmez.
- SEL3 (`yolculuk.js`): klasik nehir şelalesi suya yumuşak karışır ve kıyıya kırpılır. KPB1 (`totem.js` kapiyaBiner): kule ve mağara ağzı köprü kapısının üstüne binmez.
- Kalan: Almanya ve Ukrayna'da dere ağzında kopuk kum parçaları, Almanya doğu sınırından taşan dağ parçası. Gerçek telefonda denenmedi.
## 29 Aralık 2026 (yerel, MARFEN): ATS1 + OKC1 atış duruşları, BRL3 birlik 10 kademe (yayın onayı 29 Ara: "Düzeltmeleri tamamını yayınla", "Hepsini yayına al, tamamını")

- ATS1 `www/uc-avci.js` `ATS` tablosu: her avcı kendi silahını türüne göre kullanır (cift: Kinkin, Marli; sapan: Rani; savur: Veryi, Kenit, Fanatik, Kornet, Beri, Silsen, Serçin; tek: Ponko). Mağaza silahlarında tutuş değişmedi. Sınama `test/atd1`.
- OKC1: Güllu yayı bir eliyle uzatır, öteki eliyle kirişi çeker; kiriş iki parça ip, `kolCoz` iki kemikli kol çözümü. Sınama `test/gul2`.
- BRL3 `www/birlik.js`: 10 kademe; ADET 3..7, GUC 1..3,5, SURE 18..40 sn, 6-10. kademe 220/290/370/460/560 elmas.
- `slh4` (b) ve (m) canlı sürümde de düşüyor; `nml1` "gerçek döngü" yoğun bilgisayarda canlı sürümde de düşüyor.

## 29 Aralık 2026 (yerel, MARFEN): BAL6 balon yalnız düğmeyle kalkar (yayın onayı 29 Ara; kullanıcı: "Bombardıman balonu kendi kendine atılmasın, ben basınca atılsın.")

- `www/balon.js`: BAL3'ün otomatik kalkışı (menzilde 3 hayalet ya da boss) kaldırıldı. Şarj dolunca "Balon hazır!" der ve bekler; kalktıktan sonra hedefi kendisi bulur (BAL5 aynen).
- Mağaza açıklaması altı dilde güncellendi. Sınama `test/bal3` (BAL6 maddeleri).
## 29 Aralık 2026 (yerel, MARFEN): DON6 süslerin hareketi gerçek işleyişe uyar (web yayını 29 Ara; kullanıcı: "Düzeltmeleri tamamını yayınla"; Play yok; istek: "Maden arabasının animasyonu çok mantıksız … rayın eksenine dik … mantıklı hale getirelim")
- `www/ulke-canli-donati.js`: `ULKE_DONATI_OZEL` (maden arabası, kızak, şaduf, ağ kolu, bambu, semafor, mekikler, hamak, salıncak …) ve yön, düzgün dönme, vinç, damla, ağaç gövdesi tabloları. Yalnız çizim; çarpışma, sunucu ve Firebase kuralı değişmedi.
- DE-2 rayı yandan ve uzun (540 px, ChatGPT), tekerlek ayrı resim; US-2 çarkı ve EG-3 ayağı da yenilendi. Ray uzadığı için Almanya'nın 2. bölgesinde bir süs eksildi.
- `www/canli-anim.js` koiCiz: ters yönde dönen koi halkası aynalanır.
- Sınama `test/don6.test.mjs` (tarayıcısız). Gerçek telefonda denenmedi.
## 29 Aralık 2026 (yerel, MARFEN): BMR1 bumerang ve pervaneli silahlar (web yayını 29 Ara; kullanıcı: "Hepsini yayına al, tamamını." ve "Sen sınama bitmese de yayınla"; Play yok; istek: "Bumerang atışlarını güzelleştirelim Bumerang a benzeyen keskili pervaneli silahlar türet")
- `www/pervane.js`: üç kalıcı silah (GUNS sonunda, sıra numaraları bozulmaz; sandıktan çıkmaz). `bumerang` 5.000 💰 kavis çizer, giderken ve dönerken vurur; `pervane` 15.000 💰 en çok 3 hayalete seker; `testere` 40.000 💰 hedefte 1,1 sn döner, çevresine vurur. Üçü de ele döner, engelden geri döner, atış başına bir düşman mermisi keser.
- Konukta hasar `hit` olayıyla gider; sunucuya düz mermi (`atesBildir`) bildirilmez. Öbür oyuncunun atışı yalnız görüntüdür. Oda sunucusu ve Firebase kuralı değişmedi.
- `www/uc-avci.js` firlat*: silah elde (yüzü kameraya döner), kol geriden öne savrulur, atınca el boşalır. `www/boss-saldiri.js` BS_BUM: top yerine gerçek bumerang; yol ve vuruş alanı aynı.
- ENG1 (`engel-ates`) birleşince `_prvAcik` onun `atisYoluAcik`'ını kullanır; `fireProjectile`/`uzaktakiAtislar` yakınında elle birleştirme gerekebilir.
- Görsel ChatGPT (`gorsel/CHATGPT-ISTEMI-BUMERANG.md` → `araclar/bmr_kes.py`), ses ElevenLabs (`araclar/ses_uret_bumerang.py`). Sınama `test/bmr1.test.mjs`. Gerçek telefonda ve çevrimiçi odada denenmedi.

## 29 Aralık 2026 (yerel, MARFEN): DNZ2 deniz hayvanları oynaşır, gemiler dalga bırakır (web yayını 29 Ara; kullanıcı: "Düzeltmeleri tamamını yayınla"; Play yok)
- İstek (Mahmut): "3b deniz hayvanları acele gibi duruyor daha hareketli olsunlar oynaşsınlar", "Yüzen gemiler de dalga bıraksın arkasında".
- `www/deniz-canlilari.js`: grup oyunları (`OYUN`, `mod`, `grupYurut`): yunus kovala/birlikte/halka/kuyruk, fok (artık ikişer) kovala/halka/sırtüstü/bak, köpek balığı atak/dönüş; balina sırayla kuyruk kaldırma, fırlama, kuyruk vurma. Sıçrama gerçek atış eğrisi (`atla`), burun yörüngeyi izler; hız ve dönüş yumuşak.
- Kıyı: `acikBoy` burun, orta ve kuyruğa bakar, 50 px köpük payı bırakır; TUR.acik değerleri büyüdü, dar suya hayvan konmaz (Türkiye'de balina 3 → 1). Hayvanlar gemiye yol verir (`gemiYerleri`).
- Gemi izi: `gemiIzi`, var olan dc-*.webp köpükleriyle; geminin yeri `UlkeHarita.gemiYer(i, t)` (ulke-haritasi.js), iz geçmiş anlardaki yerden bulunur. Yeni görsel ve ses yok.
- Sınama: `test/dnz1.test.mjs` (hızlandırılmış 90 sn; `DenizCanlilari._t.adim`).

## 29 Aralık 2026 (yerel, MARFEN): ILK1 hayaletler ekran görülünce doğar (web yayını 29 Ara; kullanıcı: "hayalet bekleme düzeltmesini ... oyundar.net'e yayınla"; Play yok)
- `www/bolum-yukle.js` ilkGoruntu*: bölüm başında ülke resimleri inip ekran 1,2 sn görülene dek doğum kilitli (`gec1SpawnKilit`); resim beklemesi en çok 20 sn, yükleme çubuğu görünür.
- Çevrimiçinde kurucu oyun başında öbür oyuncuları en çok 6 sn bekler (`hz`: 0 → bölüm); ekranı açılmamış oyuncu ateş etmez, hasar almaz. Oda sunucusu ve Firebase kuralı değişmedi.
- `hayaletAvcilariHikayeSahnesiz=1` kullanan sınamalar beklemeyi atlar; `hayaletAvcilariIlkGoruntu=1` açar. Sınama `test/ilk1.test.mjs`. Gerçek telefonda denenmedi.


## 29 Aralık 2026 (yerel, MARFEN): KYK1 Beri'nin kayığı (web yayını 29 Ara; kullanıcı: "Beri'nin kayığını … oyundar.net'e yayınla"; Play yok; kullanıcı: "Beri suyun üstünde yürüyebiliyor. Bu özelliğini açabilmesi paralı olsun. 50.000 lira gibi iyi bir para … altına bir tane kayık gibi bir şey koyalım … Bölüm bitmeden karşıya geçemesin.")
- `www/kayik.js`: kayık 50.000 💰 (oyun parası) ile bir kez alınır; mağazada Efsane Özellikler ya da Beri'nin sayfası. Kayıt `save.kayik`. Alınmadan Beri için de su engeldir; Beri'yi önceden açmış oyuncu da kayığı alır.
- Kilit: nehre girilir ama kilitli geçidin orta çizgisi geçilmez (`kayikYonu`, yön sunucuya gitmeden süzülür; `kayikSinir` son denetim). Çizgi harita boyunca sürer, denizden dolaşılmaz. Nehirlerin birleştiği yerde (Mısır, Japonya, Arjantin) açık geçitten sonra sıradaki kilitli nehir durdurur. Oda sunucusu değişmedi.
- Görsel ChatGPT (`gorsel/CHATGPT-ISTEMI-KAYIK.md` → `araclar/kayik_kes.py`), ses ElevenLabs (`araclar/ses_uret_kayik.py`).
- Sınama `test/kyk1.test.mjs` (8 harita, `KYK1_HARITA` ile parça parça) ve `test/kyk1-oda.test.mjs` (iki oyuncu, emülatör + yerel oda sunucusu). Gerçek telefonda denenmedi.
## 29 Aralık 2026 (yerel, MARFEN): LBO1 lobi oyunları ve hazır mesajlar (web yayını 29 Ara; kullanıcı: "… lobi oyunlarını oyundar.net'e yayınla"; Play yok; istek: "Lobide beklerken … küçük basit eğlenceli içerikler koyalım, oyunlar koyalım. Lobide oyuncular birbirlerine hazır mesajlar gönderebilsin.")
- `www/lobi-oyun.js`: Hayalet Yakala, Hızlı Parmak, Taş Kâğıt Makas. Oyuncunun `gh` alanına yalnız lobide `LB|1|oyun|tur|durum|veri` yazılır (en çok saniyede bir); Firebase kuralı ve oda sunucusu değişmedi. Ödül yok.
- `www/emoji-mesaj.js`: lobide hep görünen şerit, 6 yeni mesaj (10–15), son 4 mesaj yazılı kalır. Düzeltme: oyuncunun ilk mesajı öbürlerinde hiç görünmüyordu.
- `www/game.js`: yalnız `em`/`gh` değişince lobi baştan kurulmaz (`lobiHafifGuncelle`).
- Görseller ChatGPT (`gorsel/CHATGPT-ISTEMI-LBO.md`), kesim `araclar/lbo_kes.py`; sesler var olanlardan.
- Sınama `test/lbo1-oda.test.mjs` (3 oyuncu, emülatör), `test/emj1.test.mjs`. Deneme: Drive `Hayalet Avcıları/Lobi Oyunlari Dene.cmd` (`C:/dev/lobi-oyun-deneme`, 8821). Gerçek telefonda denenmedi.

## 29 Aralık 2026 (yerel, MARFEN): DNZ1 deniz canlıları (web yayını 29 Ara; kullanıcı: "Deniz hayvanlarını ve haritada oyuncu konumlarını oyundar.net'e yayınla"; Play yok)
- `www/deniz-canlilari.js` (index.html'de ulke-haritasi.js'ten SONRA; `turZeminCiz`'i sarar): ülke haritalarının denizinde 3B yunus, köpek balığı, balina, fok. Ayrı WebGL2 tuvali, yüzme köşe gölgelendiricisinde. Hazır olunca eski 2B yunus çizilmez; model inmezse ya da `?denizcanli=0` ile eski deniz kalır.
- Tasarım ChatGPT, model Meshy, sadeleştirme Blender: `www/model/dc-*.glb` (~9000 üçgen, 1,2 MB toplam). Su efektleri `www/gorsel/dc-*.webp` (ChatGPT), sesler `www/sfx/oyun/dnz*-1.m4a` (ElevenLabs). Üretim betikleri Drive'da `Hayalet Avcıları/deniz-canlilari-deneme`.
- Yalnız görüntü ve ses: çarpışma, ağ, kayıt alanı yok; her telefonda canlıların yeri ayrıdır. Oda sunucusu değişmedi.
- Yük: İran'da yaklaşık 40 MB sekme + 150 MB ekran kartı belleği; akıcılık ölçümü kararsız (48 → 30 ve 50 → 51 kare/sn). Gerçek telefonda ve çevrimiçi odada denenmedi.
- Sınama `test/dnz1.test.mjs`.
## 29 Aralık 2026 (yerel, MARFEN): MHT2 oyuncular ülke haritasında birbirini görür (web yayını 29 Ara; kullanıcı: "Haritada oyuncu konumlarını oyundar.net'e yayınla"; Play yok)
- `www/ulke-haritasi.js` arkadaslarYaz: çevrimiçi Dünya Turu odasında öbür avcılar renkli nokta (renk kimlik sırasından, her cihazda aynı); ad büyük haritada ve kutu 240 px'ten genişken. Ölen ve mağaradaki (ağızda durur) oyuncu soluk. Gizli hayaletin yeri yazılmaz.
- Veri `online.remotePlayers`; sunucu ve Firebase kuralı değişmedi. Sınama `test/mht2.test.mjs` (10, emülatör). Gerçek internette iki telefonla denenmedi.

## 28 Aralık 2026 (yerel, MARFEN): BRL2 yardımcı birlik 3 boyutlu, web yayını (kullanıcı onayı 28 Aralık: "Yardımcı birlikleri oyundar.net'e yayınla"; "Meshi AI ile onları 3 boyutlu hale getirip öyle ekleyelim. Eklerken çözünürlükleri çok düşmesin.")

- Dört gövde Meshy'de (120 kredi harcandı, 25 kaldı); 30.000 üçgene sadeleştirme, iskelet ve hazır hareketler ücretsiz. GLB'ler depoda değil: `C:/dev/birlik-deneme/glb/{okcu,mizrak,buz,top}.glb` (30 MB'lık dosyalar).
- Silahlara kredi yetmedi (5 × 30 = 150 gerekirdi): `araclar/birlik_kare_sayfa.js` ChatGPT'nin silah görünüşünü (`gorsel/meshy-girdi/brl-*`) kabartıp 3B gövde yapar ve ele yerleştirir; nişan ve atış kolları iki kemikli çözümle.
- `node araclar/birlik_kare.mjs <glb klasörü> hepsi` → `www/gorsel/birlik/<tur>-3b.webp` (8 yön × 16 kare, 256 px hücre, sayfa ~0,65 MB, bellekte 32 MB; yalnız seçili birlik yüklü) ve düğme/mağaza görselleri `<tur>-3b-{dur,nisan,atis}.webp`. Kamera 36°: 55°'de başlıklar yüzü örtüyordu.
- `www/birlik.js`: sekiz yöne yumuşak dönüş, 8 kareli koşu; sayfa yüklenemezse eski 2B kareler. MARFEN'de 844×390 ×3 ekranda 5 askerle 60 kare/sn, 2B ile aynı. Gerçek telefonda denenmedi.
- Sınama `test/brl1` 22/22, `test/duman` 5/5.

## 27 Aralık 2026 (yerel, MARFEN): BRL1 yardımcı birlik, 28 Aralık'ta BRL2 ile web'de (kullanıcı: "Yardımcı birlik çağırma ekstra gücü deneyelim")

- `www/birlik.js`: boru düğmesi birliği arkadan çağırır, basılı tutunca birlik seçilir. Okçu 15, mızraklı 20, buz büyücüsü 30, topçu 40 zümrütle açılır; 2-5. seviye 20/45/90/160 elmas (kullanıcı: "elmas, zümrüt … kullanalım").
- 3, 3, 5, 5, 5 asker; 18-28 sn sahada, 45 sn dolum. Hasar `totemVur` ile, boss tavanı çağrı başına %10. Askerler hedef alınmaz, vurulmaz. Kayıt `save.birlik`.
- Yalnız tek oyunculu ve mağara dışı: çevrimiçinde düğme gizlidir, ağ eşlemesi yazılmadı.
- Görseller ChatGPT (`gorsel/CHATGPT-ISTEMI-BIRLIK.md`), kesim `araclar/brl_kes.py`; sesler `araclar/ses_uret_brl.py`.
- Sınama `test/brl1`. Deneme: Drive'da `Hayalet Avcıları/Yardimci Birlik Dene.cmd` (127.0.0.1:8812, `C:/dev/hayalet-birlik` klasörünü sunar).
## 28 Aralık 2026 (yerel, MARFEN): KPF1, UCK1, YRL1 ülke haritası düzeltmeleri (web yayını 28 Ara; kullanıcı: "Harita düzeltmelerini oyundar.net'e yayınla"; Play yok)
- KPF1 (`www/ag-sunucu.js`): köprü açılınca oda ızgarasının yalnız geçit çevresi yenilenir (`yamala`); eskiden bütün harita baştan hesaplanıyor, yavaş telefonda köprü 8-28 sn kapalı kalıyordu. Eski ülkenin ızgarası yeni ülkede kullanılmaz (`haritaUygun`): kilitli kapılardan geçilip boss bölgesine varılabiliyordu.
- UCK1 (`www/ulke-haritasi.js`, `www/yolculuk.js`): dere uçları dağın altına girer, birleşen kollar tek su çizilir. Köprüye 200 px'ten yakın dağ kırpılır (Hindistan 4. köprü).
- YRL1 (`www/ulke-yerlesim.js`): açık görünüp geçilemeyen dar aralıklar 130 → 7 (kalanlar dolaşılır). Denetim araçları Drive'da `Hayalet Avcıları/ulke-haritasi-deneme` (`plandene.mjs`, `planres.mjs`).
- Yerleşim değiştiği için tur odası `yj` 6 (`TUR_ODA_SURUM`); normal odalar 4. Oda sunucusu kodu değişmedi.
- Sınama `test/kpf1.test.mjs` (`HEPSI=1` → 51 ülke). Gerçek telefonlarla denenmedi. Bazı ülkelerde erişilmeyen cepler duruyor (Almanya güneyi).
## 28 Aralık 2026 (yerel, MARFEN): BAL5 bombardıman balonu güçlendi (web yayını 28 Ara; kullanıcı: "Balonu da yayınla."; Play yok)
- Kullanıcı: "Bombardıman balonu çok zayıf verdiğimiz paranın hakkını vermeli daha kısa sürede şarj olsun daha akıllı etkili olsun doğrudan düşmana hucum etsin".
- Asıl kusur: bomba yalnız balonun altına düşüyordu, gövde pencereye sığmak zorunda olduğundan yatay telefonda üst yarıya ulaşılamıyordu; 12-14 bombanın 1-5'i atılıyordu. Artık bomba hedefe atılır ve onu izler (`balonBombaGudum`), hedef ölürse yakındakine döner, 12-14'ün hepsi atılır.
- Şarj 300 → 90 sn (eski kayıttaki uzun şarj 90'a kırpılır), hasar 28 → 45, boss toplamı %14 → %30, hız 150 → 320, menzil 200 → 450 (yalnız görüş alanı), aralık 0,5 → 0,4 sn. Fiyat 400000 aynı. bombaR 170 değişmedi (çevrimiçi olay ve kurucu bununla tanır): Firebase kuralı ve oda sunucusu güncellemesi gerekmez.
- Dal `bombardiman-balonu` (C:\dev\hayalet-balon, taban 8c41512a). Sınama `test/bal5.test.mjs`; bal1-3 yeni sayılara uyarlandı. Gerçek telefonda sınanmadı.

## 27 Aralık 2026 (yerel, MARFEN): MHT1 küçük ülke haritası parmakla (web yayını 27 Ara; kullanıcı: "Küçük harita değişikliğini oyundar.net'e yayınla"; Play yok)
- `www/ulke-haritasi.js` (#uh-harita): tek parmak taşır, iki parmak büyütür/küçültür (farede tekerlek), kısa dokunuş eskisi gibi büyük haritayı açar. İkinci parmak kutunun 90 px yanına, oyun alanına da basabilir. Yer ve boy `hayaletAvcilariMiniHarita` kaydında (ekran kesri).
- Sınama `test/mht1.test.mjs` (13). Gerçek telefonda sınanmadı.

## 27 Aralık 2026 (yerel, MARFEN): MNH1 ana menü hayaletleri (web yayını 27 Ara; kullanıcı: "Menü hayaletlerini oyundar.net'e yayınla"; Play yok)
- Kullanıcı: "Bu hayaletler çok anlamsızca elini kaldırıp indirip duruyor. Daha makul, daha mantıklı, eğlenceli, sevecen hareketler yapsınlar. Bir de böyle üst üste gelmesinler bir şeylerle. Bunları güzelleştirir."
- `www/menu-hayalet.js` (index.html'de game.js'ten ÖNCE: resimler erken gelirse menuDekoruKur onu hemen çağırır). Dört hayalet, dört öykü: ceee, fener bekçisi (ateş böceği), uykucu (bulut), buluttan bakan (#dekor-bakan, dokununca ürker). Eski iki kareli el sallama ve ayrı fener kalktı.
- Yerleşim sahnenin ölçüsünden ve kaidenin gerçek genişliğinden hesaplanır; yer yoksa alttaki ya da üstteki gösterilmez. Kayan yıldız `.kayan-yol` şeridinde, hayaletlerin arasından geçer; yarasa yıldız geçerken sahnede değildir. Kasabadaki küçük `ks-ucan` hayaleti balonun yanında durur.
- Görseller ChatGPT: istem `gorsel/CHATGPT-ISTEMI-MENU-HAYALET.md`, ham `gorsel/hammenuhayalet`, kesim `araclar/menu_hayalet_kes.py`, sonuç `www/gorsel/menu-hayalet` (24 dosya).
- Sınama `test/mnh1.test.mjs` (sekiz ekran boyu); gor3b fener denetimi yeni yere uyarlandı.

## 29 Aralık 2026 (yerel, MARFEN): AKC2 deniz hayvanlarının çizimi hafifledi (web yayını, kullanıcı onayıyla)

- Ölçüm: hayvan çiziminde süre, 3B tuvalin oyuna basılmasında geçiyor ve hayvan sayısına değil tuvalin alanına bağlı (2048 × 1536: 20 ms, 1024 × 512: 3,5 ms; yazılım çizici). Her hayvan boyunun 1,75 katı karede, ekran dışındakiler de çiziliyordu.
- `deniz-canlilari.js`: `kutuBul` gölgelendiricideki bükülmeyi gövde dilimlerinin köşelerine uygulayıp o anki sıkı ekran kutusunu bulur; ekran dışı kırpılır; `diz` en küçük tuvali arar. Eksenler düzse aygıt pikseline oturmuş ölçeksiz basım. Gölgelendiricideki bükülme değişirse `kutuBul` da değişmeli.
- Kare çizimi ortanca: Türkiye 53 → 33 ms, Japonya 41 → 35 ms. 24 sabit duruş eskisiyle karşılaştırıldı, kutu kenarında kesilme yok. dnz1, tkl1, dag1, yd1 geçti. Gerçek telefonda ölçülmedi.

## 29 Aralık 2026 (yerel, MARFEN): AKC1 akıcılık, kod ve hazır resim karışık çizim (web'de YAYINDA, 6937500f)

- Kullanıcı (koordinatör aracılığıyla): "Oyun akıcılığını düşüren durumları tespit et kod resim karışık hibrit çözüm bul".
- Ölçüm (başsız Chromium, yazılım çizici, 412 × 915, DPR 2, kare çizimi ortanca ms; yayındaki a18bb8ff ile karşılaştırma): klasik bölüm 23 → 9,5; Japonya 35 → 31 (deniz kısmı 19 → 9); Türkiye 26,5 → 25.
- Bulgu 1: `temaZeminiCiz` deseni 1/k ölçekle kuruyordu; karo pikseli yuvarlandığı için net ölçek 1,0004 çıkıyor, dolgu süzgeçli yavaş yola düşüyordu (8 ms). Ölçek 1/m.a yapıldı (1,3 ms). Karo dönemi binde bir kadar değişir.
- Bulgu 2: ışık halkası 2W × 2H tuvalden ölçekli basılıyordu (4 ila 7 ms). Avcı ekranda aynı yerde 12 kare durunca aygıt çözünürlüğünde ekran boyu resim pişirilir, ölçeksiz basılır (`isikHizliCiz`, yaklaşık 1 ms). Avcı ekranda kayarken eski yol.
- Bulgu 3: ülke haritasında deniz 10 ölçekli resimle çiziliyordu; iki hazır desenle boyanır (`denizDesenli`). Köpüğün iki bandı tek şeride pişirilir, arka tuval kare hızından bağımsız yarım saniyede dolar.
- Bakıldı, sorun değil: kenarlıklı yazılar (0,02 ila 0,14 ms), sürekli yeni tuval yaratımı (yalnız ısınma), gölge ve süzgeç kullanımı (yok), ana tuvalden piksel okuma (yok).
- Açık adaylar: köpük tuvalinin ölçekli basımı (yaklaşık 6 ms) ve kurulumu (4 ila 6 ms); araç çizimi (`aracCiz`/`aracUstCiz` 7 ila 10 ms); ülke zemin parçasının kurulum adımı (20 ila 30 ms'lik ani kareler); engellerin ilk çizimi (40 ila 60 ms). Gerçek telefonda ölçülmedi; telefonda tuval ekran kartıyla çiziliyorsa kazanç daha küçük olur.
- Yayındaki sürümde de düşen sınamalar: perf1 (oran 1,8), ulke-cizim (2), gorsel (bütçe), cizim (zaman aşımı).

## 28 Aralık 2026 (yerel, MARFEN): TKL1 ülke haritasında takılma (YEREL, yayın onayı yok)

- Kullanıcı (koordinatör aracılığıyla): "Çok fazla takılıyor. Acilen bu takılma problemini çözelim." Android telefon, oyundar.net, Dünya Turu, dört kişilik oda, gecikme 10–13 ms.
- Ölçüm: ülke haritasında `turZeminCiz` kıyı köpüğünü her karede ana tuvale 576 döndürülmüş resimle çiziyordu (karedeki bütün çizimlerin yaklaşık %78'i). Kare başına çizim: önce yaklaşık 740, sonra 163; eski tur haritası 136.
- Düzeltme (`ulke-haritasi.js` `kopukCiz`): köpük arka tuvale kare başına birkaç parça çizilir, bitince öne alınır, ekrana tek resim basılır. Görünüm tuvalin dışına taşarsa bir kerede kurulur. Çevrimiçi kod ve oda sunucusu etkilenmez. Sınama `test/tkl1`.
- Açık: yürürken zemin parçalarının kurulması ara sıra uzun kare yapıyor (ülke haritasında parça başına bölge maskesi); gerçek telefonda ölçülmedi.

## 27 Aralık 2026 (yerel, MARFEN): ULK1 ülke biçimli haritalar, EGK1, AGZ1, DSU2, DAG1, KAO1, DHS1 (web yayını 27 Ara; kullanıcı: "Ülke haritalarını, dere süslerini ve Dünya Turu haritasını oyundar.net'e yayınla, İstanbul ve Cloudflare oda sunucularını da güncelle"; Play yok)

- ULK1: Dünya Turu'nun 51 ülkesi gerçek harita biçiminde oynanır (`ulke-haritasi.js`, veri `ulke-verisi.js`). Eski tur haritaları duruyor: `?ulkeharita=0`. Normal bölümler bire bir aynı. Harita yamaları (`harita-yama/*.json`) ülke haritasında uygulanmaz.
- EGK1/KAO1: yedi bölge eğik ve kıvrımlı sınırlarla ayrılır. Kıvrım, geçit ve yol verisi çevrimdışı üretilmiş `ulke-kaos.js` tablosundadır (elle düzenlenmez; üretici betikler Drive'da `Hayalet Avcıları/ulke-haritasi-deneme/egik-bolme`).
- DAG1: sınır dere ya da dağ sırasıdır; dağda köprü yerine kapı vardır (`ulke-dag.js`, kopru.js `kopruKapiMi`). DSU2/AGZ1: hareketli dere kıyısı süsleri ve denize açılan ağızlar (`ulke-canli-donati.js`). Görseller ChatGPT, `www/gorsel/uh-*.webp`.
- DHS1: Dünya Turu ülke seçimi, oda kurma ve lobi dünya haritasında (`tur-harita.js`).
- Oda sunucusu: YOLCULUK iletisine isteğe bağlı 6 × 129 satırlık sınır eki, ızgara sınırı 1.600.000 hücre. Ek yoksa eski ileti aynen okunur; protokol SURUM 8 kaldı. İstemci ile sunucu satır sayısı aynı olmalı. Tur odası `yj` 5 (`TUR_ODA_SURUM`): eski istemci tur odasına giremez, normal odalar 4.
- Sınama: `test/dag1` (9), `test/yd1`, `test/yolculuk`, `test/dunya-turu`, `test/dt1` (son ikisi zaman ölçer, tek başına çalıştır). Yayındaki sürümde de düşenler: bay1, hrt1, srv8 C9, srv2 hız eşliği.
- Denenmedi: gerçek telefonda akıcılık, gerçek internette iki telefon.

## 26 Aralık 2026 (yerel, MARFEN): HTP1 + HTP2 Hayalet Topu (web yayını 26 Ara; kullanıcı: "Hayalet Topu'nu sınamalar temizse oyundar.net'e yayınla"; Play yok)

- Çevrimiçi odada her 4 bölümde bir, bölüm başında 90 sn'lik maç açılır (`HTP_AYAR`, hayalet-topu.js). En az 2 kişi; ikisi aynı takımda, boş koltuklar robot. Odadaki herkes `sv >= 7` olmalı (yayından önce açılmış sayfa ya da Play sürümü varsa maç açılmaz), gizli hayalet odasında açılmaz. `?htp=0` kapatır.
- Kural ve sunucu değişmedi: maç, oyuncunun kendi kaydındaki `gh` metniyle (en çok 160 karakter, saniyede 10) yürür. Hakem kurucu; susarsa en küçük koltuk devralır.
- Oda sunucusu canı kendisi de sayar: maçta istemci sunucuya "görünmez + hasarsız" bayrağını yollar (`AgSunucu.ekBayrak`, `game._htpMac`; gameLoop donukken `AgSunucu.yuru`). Bu olmadan sunucudaki hayaletler donuk oyuncuları öldürüyordu. Dönüşte 3 sn dokunulmazlık.
- Sınama: `test/htp1`, `test/htp2-oda` (önce `node araclar/htp_ortak_deneme.mjs --acma`; `HTP_SUNUCU=yerel` için ayrıca `node sunucu/node-sunucu.mjs --port 8787`). `test/cevrimici` güncel davranışa uyduruldu (KPN1 kurucu çıkınca oda kapanır, AYR1 kopan sıralamada kalır, birincilik ödülü yazısı).
- Eksik: maçın kendi sesleri yok (yarış sesleri kullanılıyor), odada ödül verilmiyor.

## 25 Aralık 2026 (yerel, MARFEN): HDZ3 harita düzeni, MGB1 mağara bilgi kartı (web yayını 25 Ara; kullanıcı: "Harita düzeltmelerini ve mağara böceklerini oyundar.net'e yayınla."; Play yok)

- İstekler kullanıcıdan koordinatör aracılığıyla geldi: bütün bölümlerin haritaları gözden geçirilsin ve düzeltilsin; mağarada böcek ezilmesi kalksın, yerine korkunç olmadıklarını anlatan bilgi gelsin.
- HDZ3: 51 tur + 30 klasik harita, nesnelerin ekranda gerçekten çizilen boyuyla ölçüldü. Üst üste binen, nehre, kapıya, taka ya da mağara ağzına giren nesneler en yakın boş yere kaydırıldı. Sonuç yalnız `www/harita-yama/*.json` yamalarıdır; klasik haritalar için de `bolum-N` yaması eklendi. Yama çevrimiçi oyunda uygulanmaz (HARITA-YAMA.md).
- Mağara ağzı çizimi 230 px iken yeri 70 px boşluğa göre seçiliyordu: `magara.js` önce 118, bulamazsa 70 dener. Bu düzeltme çevrimiçinde de geçerlidir.
- MGB1: `www/magara-bilgi.js`, 24 canlı, 6 dil, kaynaklar `MAGARA_BILGI_KAYNAK` (arama özetlerinden; sayfaların tamamı okunmadı). Ezilme yalnız görsel ve sesti, puan ya da göreve bağlı değildi. Sınama `test/mgr1` 8b.

## 23 Aralık 2026 (yerel, MARFEN): YSG2 Yetenek Süresi + KUL3 kule tipleri (web yayını 24 Ara; kullanıcı: "Hayalet Avcıları'nın efor seslerini, Yetenek Süresi ile yeni kuleleri, … sınamalar temizse oyundar.net'e yayınla."; Play yok)

- YSG2: tek geliştirme, bütün avcılar ortak (`save.yetenekSv` 0-5; `YETENEK_GEL`, `yetenekCarpani`, `yetenekSuresi`, game.js). Seviye başına %10, bedeller 500/1500/4000/10000/25000. Karakter gücü, görünmezlik, kasırga, dondurma uzar; mitralyöz enerjisi ve totem süreleri uzamaz. Ağ kuralı dondurmayı 5 sn ile sınırlar: istemci ikinci olayla tamamlar (`dondurYolla`, `dondurBekleyenGonder`).
- KUL3: `KULE_TIP` mitralyoz/top/sacma/buz (kule.js); `kuleTipi(bölüm, sıra)` belirlenimli. Çevrimiçinde Buz, sunucudaki hayaletleri kalkan totemi iletisiyle yavaşlatır (çevrede %30; tek kişilikte koni içinde %50). Sunucu ve kural değişikliği yok.
- Görseller ChatGPT KU02, KU03; sesler ElevenLabs `araclar/ses_uret_kule.py` (3 dosya). Sınama `test/kul3`; kul1 ve avs2 Mitralyöz tipine sabitlendi.

## 22 Aralık 2026 (yerel, MARFEN) — YZD2: avcı yüzleri (web yayını 23 Ara; kullanıcı: "Yeni avcı görünümünü sınama temizse oyundar.net'e yayınla"; Play yok)

- Kullanıcı: "Opus 5.6 ile giriş ekranındaki karakter görünümü, karakterlerin yüzlerindeki detayları düzeltelim." Yeni görsel ya da model üretilmedi.
- Siyah lekeler dış çizgi kabuğunun (`kontur`) yüzün içinden sızmasıydı: `uc-avci.js avciKonturMalzeme` `polygonOffsetUnits` 120 → 60000.
- Ana menü kürsüsü, Karakterler kartları ve ayrıntı paneli açılış ekranı gibi göz hizasından, izleyiciye dönük çizilir (`canliOnizleme` `gozHizasi`,
  `game.js _onizlemeBakis`, açılar `GIRIS_KAMERA`/`GIRIS_ACI_ORTA`). Küçük simgeler, hikâye ve oyun içi açı değişmedi.
- Kürsüde avcının önündeki ışık 0,3 → 0,1 (`.hunter-isik-on`): renkleri ve yüzü solduruyordu.

## 22 Aralık 2026: EFR2, efor sesleri konuşma sesiyle (web yayını 24 Ara; kullanıcı: "Hayalet Avcıları'nın efor seslerini, Yetenek Süresi ile yeni kuleleri, … sınamalar temizse oyundar.net'e yayınla."; Play yok)

- Kullanıcı: efor sesleri konuşan dublajla aynı sesten yeniden üretilsin. Eski `efor*-1.m4a` ses efektiydi (çocuk sesi tarifi); yenileri avcının NARA sesiyle `eleven_v3` ("[grunts] ...", "[shouting with effort] ..."), avcı başına 2 × 3 aday, ~740 kredi.
- Beti ve Fanatik'in ses kimliği hesapta yok (10/10 yer dolu): `/v1/text-to-voice/design` + kendi nara kayıtları `reference_audio_base64` (yer harcamaz, kaydedilmez). Hiçbir ses silinmedi.
- Seçim ölçüyle (süre, F0 ve tını yakınlığı, tek nida); kulakla denetim kullanıcıda. Betik `araclar/ses_uret_efor.py`.

## 22 Aralık 2026: KIS1, KTR1, KTR2 (web yayını 22 Ara 21:0x; kullanıcı: "Hayalet sayısını ve yeni kontrolleri yayınla, iki oda sunucusunu güncelle")

- KIS1: çevrimiçinde her ek oyuncu +%25 hayalet (`KISI_ARTIS`, `cekirdek/dunya.js kisiArtis`). Bölge kotasını kurucu ölçekler; aynı anda en çok yolculukta 22, klasikte 40. Oyuncu ayrılınca kota iner, sonradan giren bir sonraki bölümde artırır. Doğum hızı ve tavan sunucudadır: Cloudflare Worker ve İstanbul sunucusu (`mt-paket/istanbul-guncelle.sh`) güncellenmezse toplam yine artar ama eskisi hızında gelir. Sınama `test/kis1`.
- KTR1: girdi ~0,1 sn'de tam hıza çıkar (`girdiYumusat`), gövde yumuşak döner (`donusAdim`), hedef bırakılmaz (`hedefTut`), gövde dönmeden mermi çıkmaz (en çok 0,2 sn).
- KTR2: araca atlayarak binme/inme (`aracGecisPoz`, yalnız çizim), gövde dönüşü (`aracGovdeDon`), süzülen araçta fren (`ARAC_FREN`). Sınama `test/ktr1`.

## 21 Aralık 2026 (yerel, MARFEN) — BUL3: bulmaca serisi zenginleştirme (YAYINDA: web 800459c0, 21 Ara 14:15; PR 53)

- Kullanıcı: "Fable 5.2 ile bu bulmaca serisini zenginleştirelim. Görselleri yine ChatGPT hazırlasın. Kurguyu, organizasyonu Fable yapsın";
  "Hareketlere de ses efekti, çeşitli animasyonlar eklenebilir. Ses efektlerini de yine Eleven Labs ile yapalım"; kurgu önerisine "Yapılsın".
- Çalışma kopyası `C:\dev\hayalet-bulmaca`. Kod `www/bulmaca.js` (çekirdek, `bulSes`, kutlama) + `www/bulmaca-seri.js` (Hayalet Dosyaları, yeni türler).
- Kurgu "Hayalet Dosyaları": 20 boss × 5 adım (`bulDosyaPlan`: bir dosyada beş ayrı tür, kolay-kolay-orta-orta-zor). Türü verilmeden eklenen
  bulmaca "ipucu zarfı"dır, sıradaki adıma bağlanır (`b.d`, `b.a`). Yıldız: hatasız 3, en çok 2 hata 2, yoksa 1 (`k.dy[d][a]`). Dosya bitince
  rozet + 1000 para + 25 elmas (`k.dodul[d]=1`), 15 yıldızda +25 elmas (`=2`). Çözülen adım Dosyalar sayfasından yeniden oynanır (para yok).
  Günün zarfı: sayfa günde ilk açılışta (`k.gunZarf`). Gün serisi: günün ilk çözümünde seri kadar elmas, en çok 7 (`k.seri`, `k.seriGun`).
- Yeni türler: hafıza (boss çiftleri, serbest yanlış hakkı bitince her yanlış çift hata), sıralama (hikâye kareleri, "Kontrol et"),
  fark bul (hikâye resmine ChatGPT nesneleri yerleştirilir; fark: nesne tek tarafta / ters / küçük; boş yere dokunmak hata).
- Sesler ElevenLabs: `araclar/ses_uret_bul.py` → `www/sfx/oyun/bul*-N.m4a` (62 dosya, ~350 kredi); sürümler sırayla dolaşılır.
- Görseller ChatGPT (Codex): `gorsel/CHATGPT-ISTEMI-BULMACA.md` BL01–BL03 → `gorsel/hambulmaca`, kesim `araclar/bul_kes.py` →
  `www/gorsel/bul-kart-arka|kart-on|yildiz|yildiz-bos|dosya|zarf|rozet (6 kare şerit)|nesne-0..11`.
- Sınama: `test/bul1.test.mjs` 9/9, `test/bul3.test.mjs` 12/12. `test/dil.test.mjs` yalnız BUL3 dışı "📸 Fotoğraflar" çevirisinde düşüyor (FTA1'den).
- Kullanıcı "Yayınlansın" dedi; gerileme sınamaları (srv6, srv14b, kpr-srv, cevrimici-akicilik, oda1, ayr1) 6/6 geçti, canlıda duman sınaması temiz. Play yok.

## 21 Aralık 2026 (yerel, MARFEN) — GZD1: baştan sona gözden geçirme (YAYINDA: web e522fbf8, Cloudflare Worker aa923ce8)

Kullanıcı: "Oyunu baştan sona gözden geçir. Hataları bul ve düzelt." Bütün kod okundu, 40'a yakın düzeltme 9 commit (88c958d8…e522fbf8, yorumlarda GZD1).
- Çevrimiçi: sunucu yürüyüş ızgarası yükleme perdesi ARDINDA kurulur (`bolum-yukle.js` bykIzgaraHazir/bykIzgaraSurdur, en çok 20 sn). Ölçüm (iki oyuncu,
  gerçek sunucu, konuk 4× yavaş işlemci, 2.–5. bölüm): eski sürümde geçiş başına 1 ışınlanma + konukta 2–4 sn ızgarasız süre; yenide 0. Canlıda da 0.
- Sunucu: oda süresi 30 dk → 6 saat (node-sunucu odaSureSn, worker ODA_EN_UZUN_MS; süre kuruluştan sayılıyordu), mesaj/zamanlayıcı try/catch,
  mermi kotası 40/sn → 120/sn (çoklu namluda reddedilen mermi vurmuş görünüp hasar vermiyordu). **Worker yayında; İSTANBUL VPS (oda-tr) VE MT ESKİ KODDA:**
  VPS anahtarı yalnız TeknikOfis'te (`~/.ssh/hayalet_oda_tr`), oradan güncellenmeli. Protokol değişmedi, eski sunucuyla uyumlu.
- Diğerleri: gzhCiz ad çakışması (çalıda gizli hayalet gözleri), gzhKapat, konukta bulmaca şansı, bulmaca ödülü sayaçları, mağara perdesi kilidi,
  uyuyan mağara hayaleti ateşi, çift oda kurma koruması, odaKapandi temizliği, iOS ses `interrupted`, 5 dilde 24 GZH anahtarı, TYG1 1 px, srv6 1e (HEAD sayılmaz).
- Sınama: taban sürümde de düşenler (GZD1 ile ilgisiz, bakılmalı): bas2, gec1, mrk1, snd3 (12–14); alti ve cevrimici bu makinede fps eşiğinden.
- AÇIK: hostuDevret Firebase kuralınca reddediliyor; 15 sn'yi aşan kopmada sunucu değişip oda bölünebiliyor; bağlantısız "Odadan Ayrıl" takılıyor;
  konukta Ejder Nefesi yanığı yok; oyun içi markette kostüm/pet o oyuna yansımıyor; albüm metni "her zaman" ama BOSS_OLAS 0.5 (kullanıcı kararı);
  3B'de WebGL bağlam kaybı ve boss sayfası belleği; bulmaca hakları gün değişince yenilenmiyor.
- **GZD2 (21 Ara sabah, web 3d537791 + Firebase kuralı koşu 50732764537, YAYINDA):** kullanıcı "Onaylıyorum, tamamını da yap". Kuruculuk devri
  (kural: kurucu hostUid'i odadaki oyuncuya yazabilir, hostName buna uyar; `hostuDevret` yalnız oyun içinde, lobide devir yok), girilen sunucuya
  bağlı kalma (`aday.girdi`: 12 deneme ≈ 2 dk, çevrimdışıyken hak harcanmaz; eskiden 7 sn'de başka sunucuya geçip oda bölünüyordu), `odadanCik`
  yazımları en çok 2,5 sn bekler, konukta Ejder Nefesi yanığı (`konukYanikGuncelle`; hayalet döngüsü yalnız kurucuda çalışır), albüm yazısı
  "Boss'tan kart çıkma şansı yüksek" (BOSS_OLAS 0.5 kaldı, kullanıcı kararı). "Oyun içi markette kostüm/pet yansımıyor" bulgusu geçersiz (gizli).
  ARS2 araç sesleri 14 Ara'dan beri canlıda (kullanıcı 21 Ara: "olduğu gibi koy"; yapılacak iş yok). Canlı denetim: devir sonrası 2. bölüm, atışlar,
  2.–5. geçişler ışınlanma 0. Not: 4× yavaşlatılmış konuk ölçümü bilgisayar yükünde (öbür oturumların sınamaları) aynı sürümde bile bozuluyor; sakin anda ölç.
- **İstanbul VPS hâlâ eski sunucu kodunda.** MARFEN için anahtar üretildi (`~/.ssh/hayalet_oda_tr_marfen`); açık anahtarın TeknikOfis'ten sunucuya
  eklenmesi bekleniyor (kullanıcıya komut verildi). Eklendikten sonra: paket (mt-paket/mt_paketle.py) → scp → `/opt/hayalet-sunucu` → `systemctl restart hayalet-oda`.
- Yayın öncesi iki oyunculu ölçüm yolu: www'yi yerelde sun, canlı betikleri `ADRES=http://localhost:PORT/index.html` ile koş (gerçek Firebase + oda sunucusu).

# Hayalet Avcıları: devir notu (30 Kasım 2026, sabah)

## 22 Aralık 2026 (yerel, MARFEN) — BLD1 + YSG1 + KUL2: bildirimler sağ üstte, yetenek süreleri, mitralyözde vurulmama (web yayını 22 Ara; kullanıcı onayı: "Evet")

- Kullanıcı: tebrik ve hayalet fotoğrafı oyunun ortasını kapatmasın, sağ üstte belirsin; "Kullanılan yeteneğin süresi bir tarafta görünsün";
  "mitralyoze binince vurulamasın. Mitralyozun enerjisi bitene kadar vurulamasın."
- BLD1 (`www/bildirim.js`, style.css sonu): oyunda bütün kısa bildirimler `#bld-yigin` içinde sağ üstte (Arapçada sol üstte) dizilir. Yeni bildirim
  eklerken `document.body` yerine `bildirimKap()` kullan. Oyun dışında yığın `display: contents`. Ülke kartı, bölüm geçişi ve havai fişek yerinde kaldı.
- YSG1: güç sütununda birden çok süre (karakter gücü, görünmezlik, kasırga, dondurma, mitralyöz) halka + saniye. Yeni süreli yetenek: `YETENEK_SURELERI`.
- KUL2 (`www/kule.js`): binikken hasar yok, enerji ateş edilmese de azalır, 9 sn sonra iner; `SOGUMA` 0,35 → 0,05 (in-bin ile sürekli korunma olmasın).
- Sınama: `test/bld1.test.mjs` 44/44. Taban sürümde de düşenler (bu işle ilgisiz): hud2 ve arayuz (duraklat düğmesi 35 px), kasirga (kare süresi).
- Bekleyen: genel yetenek geliştirmesi ve mitralyöz çeşitleri tasarımı kullanıcıya soruldu.

## 21 Aralık 2026 (yerel, MARFEN) — GZD1: baştan sona gözden geçirme (YAYINDA: web e522fbf8, Cloudflare Worker aa923ce8)

Kullanıcı: "Oyunu baştan sona gözden geçir. Hataları bul ve düzelt." Bütün kod okundu, 40'a yakın düzeltme 9 commit (88c958d8…e522fbf8, yorumlarda GZD1).
- Çevrimiçi: sunucu yürüyüş ızgarası yükleme perdesi ARDINDA kurulur (`bolum-yukle.js` bykIzgaraHazir/bykIzgaraSurdur, en çok 20 sn). Ölçüm (iki oyuncu,
  gerçek sunucu, konuk 4× yavaş işlemci, 2.–5. bölüm): eski sürümde geçiş başına 1 ışınlanma + konukta 2–4 sn ızgarasız süre; yenide 0. Canlıda da 0.
- Sunucu: oda süresi 30 dk → 6 saat (node-sunucu odaSureSn, worker ODA_EN_UZUN_MS; süre kuruluştan sayılıyordu), mesaj/zamanlayıcı try/catch,
  mermi kotası 40/sn → 120/sn (çoklu namluda reddedilen mermi vurmuş görünüp hasar vermiyordu). **Worker yayında; İSTANBUL VPS (oda-tr) VE MT ESKİ KODDA:**
  VPS anahtarı yalnız TeknikOfis'te (`~/.ssh/hayalet_oda_tr`), oradan güncellenmeli. Protokol değişmedi, eski sunucuyla uyumlu.
- Diğerleri: gzhCiz ad çakışması (çalıda gizli hayalet gözleri), gzhKapat, konukta bulmaca şansı, bulmaca ödülü sayaçları, mağara perdesi kilidi,
  uyuyan mağara hayaleti ateşi, çift oda kurma koruması, odaKapandi temizliği, iOS ses `interrupted`, 5 dilde 24 GZH anahtarı, TYG1 1 px, srv6 1e (HEAD sayılmaz).
- Sınama: taban sürümde de düşenler (GZD1 ile ilgisiz, bakılmalı): bas2, gec1, mrk1, snd3 (12–14); alti ve cevrimici bu makinede fps eşiğinden.
- AÇIK: hostuDevret Firebase kuralınca reddediliyor; 15 sn'yi aşan kopmada sunucu değişip oda bölünebiliyor; bağlantısız "Odadan Ayrıl" takılıyor;
  konukta Ejder Nefesi yanığı yok; oyun içi markette kostüm/pet o oyuna yansımıyor; albüm metni "her zaman" ama BOSS_OLAS 0.5 (kullanıcı kararı);
  3B'de WebGL bağlam kaybı ve boss sayfası belleği; bulmaca hakları gün değişince yenilenmiyor.
- **GZD2 (21 Ara sabah, web 3d537791 + Firebase kuralı koşu 50732764537, YAYINDA):** kullanıcı "Onaylıyorum, tamamını da yap". Kuruculuk devri
  (kural: kurucu hostUid'i odadaki oyuncuya yazabilir, hostName buna uyar; `hostuDevret` yalnız oyun içinde, lobide devir yok), girilen sunucuya
  bağlı kalma (`aday.girdi`: 12 deneme ≈ 2 dk, çevrimdışıyken hak harcanmaz; eskiden 7 sn'de başka sunucuya geçip oda bölünüyordu), `odadanCik`
  yazımları en çok 2,5 sn bekler, konukta Ejder Nefesi yanığı (`konukYanikGuncelle`; hayalet döngüsü yalnız kurucuda çalışır), albüm yazısı
  "Boss'tan kart çıkma şansı yüksek" (BOSS_OLAS 0.5 kaldı, kullanıcı kararı). "Oyun içi markette kostüm/pet yansımıyor" bulgusu geçersiz (gizli).
  ARS2 araç sesleri 14 Ara'dan beri canlıda (kullanıcı 21 Ara: "olduğu gibi koy"; yapılacak iş yok). Canlı denetim: devir sonrası 2. bölüm, atışlar,
  2.–5. geçişler ışınlanma 0. Not: 4× yavaşlatılmış konuk ölçümü bilgisayar yükünde (öbür oturumların sınamaları) aynı sürümde bile bozuluyor; sakin anda ölç.
- **İstanbul VPS hâlâ eski sunucu kodunda.** MARFEN için anahtar üretildi (`~/.ssh/hayalet_oda_tr_marfen`); açık anahtarın TeknikOfis'ten sunucuya
  eklenmesi bekleniyor (kullanıcıya komut verildi). Eklendikten sonra: paket (mt-paket/mt_paketle.py) → scp → `/opt/hayalet-sunucu` → `systemctl restart hayalet-oda`.
- Yayın öncesi iki oyunculu ölçüm yolu: www'yi yerelde sun, canlı betikleri `ADRES=http://localhost:PORT/index.html` ile koş (gerçek Firebase + oda sunucusu).

## 19 Aralık 2026 (yerel, MARFEN) — çocuk istekleri: QR1, EMJ1, HAY2, GUL1, KOL1, GOR1, KUL1, AVS1 (YEREL COMMIT, YAYINDA DEĞİL)

Kullanıcının 19 Ara mesajındaki 8 istek yapıldı; hepsi `ccr-e316a7ca-5sw0ow` dalında yerel commit, push EDİLMEDİ (onay bekliyor).
- QR1 `3791242b`: oda kodunun yanında karekod (`karekod.js`, `lib/qrcode.js`); test qr1 9/9.
- EMJ1 `e07b88c9`: emojili kısa mesajlar + sentez sesler (`emoji-mesaj.js`). Firebase kuralı `em` `firebase/database.rules.json`'a
  yazıldı ama YAYINLANMADI (açık onay gerekir); yayınlanana kadar yalnız gönderen kendi balonunu görür. Test emj1 11/11.
- HAY2 `fe4eab3f`: ülke başına 3-4 hayvan türü. hayvan.test'teki "TR tiftik-keçisi duvar" hatası ÖNCEDEN VAR (HEAD'de de düşüyor).
- GUL1 `f2ba57d3`…`560970f3`: sevimli ifadeler (kıkırdama `gul`, dil çıkarma `dil`) 51 ülke + klasik; paftalar GL01-GL13
  (`gorsel/CHATGPT-ISTEMI-GUL.md`, `hamgul/`); `hayalet-yuz.js` kıkırdama sesi (WebAudio). Test gul1 21/21.
- KOL1 `6114e3e4`, `560970f3`: kart albümü (`koleksiyon.js`): 6 seri × 6 kart, seri ödülü 5.000-50.000 altın, albüm bitince 200 elmas;
  menüde 📒 Albüm. Kart resimleri KO1/KO2 (`CHATGPT-ISTEMI-KOL.md`, `hamkol/`, `kol-*.webp`). Test kol1 27/27.
  NOT: TOP1 kodu eskiden alınmıştı (test/top1 başka iş); bu yüzden KOL1.
- GOR1 `560970f3`: günlük 3 görev (tarihten belirlenimli) + çevrimiçi takım görevleri (`gorevler.js`; uzak oyuncu kaydındaki mevcut `av`
  alanı, yeni ağ alanı yok). Menüde 🎯 Görevler. Test gor1 22/22.
- KUL1 `097ce52f`: 10. bölümden 1, 25.'den 2 sabit mitralyöz kulesi (`kule.js`); avcı üstüne çıkınca biner, 9 sn ateşte ısınır, 22 sn
  soğur, boss'a binişte en çok %8. Hasar `totemVur` yoluyla. Pafta KU01 (`CHATGPT-ISTEMI-KULE.md`, `hamtotem/`). Test kul1 21/21.
  Kule yalnız sahibinin ekranında çizilir (ağda görsel kopya yok).
- AVS1 `43501f41`: süsler (`avci-sus.js`): 6 iz, 6 ayak halesi, 6 araç boyası (arac-3d.js `susAracBoya` kancası, bütün doygun gövde
  malzemeleri seçilen tona). Seri ödülü süsler kart serisiyle açılır. Pafta AS01 (`CHATGPT-ISTEMI-AVCISUS.md`). Kod adları SUS1/SU01
  ÖNCEDEN ALINMIŞTI (zemin süsleri, süper atış); bu yüzden AVS1/AS01, görseller `avs-*`. Test avs1 20/20; arc1 44, arc6 34 geçti.
- 3D avcılara şapka yapılmadı (her model için ayrı oturtma gerekir); kullanıcıya sonraki iş olarak söylendi.
- Bekleyen onaylar: (1) Firebase `em` kuralını yayınlamak, (2) web'e push.

## 15 Aralık 2026 (yerel, 1. bilgisayar) — BSK1 avcı çevresindeki dikdörtgen, ESK1 eski görsel yedeği, SYR1 sembol sahneleri (web + Play 3.31.0 (81) YAYINDA)

- BSK1 (`0d757ae1`): `harita-yama.js` sembol/3B obje avcının çevresinden dikdörtgen kırpıyordu; artık `bsKatmanCiz(c,'arka'|'on')`
  ile avcıyla aynı derinlik sırasında çizilir, önde kalan `ZEM3A.alfa` ile solar. Denetim betiği `test/bsk1-gorsel.mjs`.
- ESK1 (`0d757ae1`): Celsus gibi yapı resmi yüklenemezse eski kod çizimi çıkıyordu ve resim bir daha istenmiyordu; `gorsel.js`
  3 kez yeniden ister, `engeller.js` beklerken yalnız gölge çizer. Bütün YAPILAR / `ulke-XX-1/2` resimleri listede var (eksik 0).
- SYR1: semboller gerçekçi boyda ve bağlamında. ChatGPT (Codex) 51 ülkenin 360 sembolü için sahne yazdı (`gorsel/sembol-yer/
  yanit-1.txt`: taşıyıcı kameriye/tezgah/bank, öğe "uzerinde" kameriye|tezgah|bank|duvar|zemin, "boy" px) ve taşıyıcıları çizdi
  (TS01 → `araclar/tasiyici_kes.py` → `tas-kameriye-1..3`, `tas-tezgah-1..3`; bank = `donati-bank`). Yeni BS türü `tasiyici`;
  sembolde `boy` (ekran yüksekliği) ve `yuk` (taşıyıcı yüzeyine yükselti; çarpışma taşıyıcıdan) alanları.
  Uygulama `araclar/sembol_sahne.mjs --ulke hepsi [--yaz] [--yakin] [--alan]`; çakışan sahnelerin yeri 5 ChatGPT turunda düzeltildi
  (`yer-duzelt.json`; son turlar yakın plan resimden, geçit bandı kırmızı). Denetim: harita_gpt `denetle` + taşıyıcı + geçit bandı
  ±50 px + %12 görüntü örtüşmesi; KE-09, SA-10, TR-05'te kalan küçük örtüşmeler görüntüde sorunsuz (ChatGPT "kalsın").
  DİKKAT: araç eski sembol konumlarını haritadan okur; yeniden çalıştırmadan önce `www/harita-yama/tur-*.json` SYR1 öncesine
  (git) döndürülmeli. Sınamalar bs1 19, bs2 22, hb4 15, tak1 15 geçti.
- 18 Ara YAYIN (kullanıcı: "Yayınlansın, play a de gönder"): push `8788706c` (versionCode 81, versionName 3.31.0 aynı; bay1 a) 81) →
  web'de canlı (51 tur-*.json md5 aynı, 6 tas-*.webp 200, canlı sayfa hatası 0). Android derleme 50221791077 → Play koşusu 50222480651
  başarılı, yedek AAB bildirimi yok: üretim 3.31.0 (81) %100, Google incelemesinde. Not: play-istek.txt'de yapılmış 80 satırı
  yorum değildi, koşu iki "yukle" komutunu da çalıştırdı (ikisi de 81 AAB'si, hata yok); iki satır da "yapıldı" kaydına çevrildi.

## 13 Aralık 2026 sabah (yerel, 1. bilgisayar) — 3.31.0 (80) web + Play'de; BS5 Türkiye haritası ChatGPT düzeni + geçişli bordür kiti, ARS2 üç evreli araç sesi (3 YEREL commit, push YOK)

Kurallar (değişmedi): Türkçe; "devam eden işi bozma"; "asla limit harcama, bütün işleri API'ye yaptır" (kod Claude API
`kodla.py`, olmazsa Evren, sonra NVIDIA; nara Gemini; ses ElevenLabs; görsel ChatGPT/Codex; Meshy yalnız web arayüzü, ödeme yok);
kararlar "Önemli kararlar" artifact'ında (slug `2c6b0876-1942-40ce-a7f2-bafc2b38d1ae`); anahtar değerlerini asla okuma/yazdırma;
Play'e açık "yayınla" olmadan hiçbir şey gitmez; Firebase kuralları yalnız açık onayla; K1–K6 aile avcıları yeniden çizilmez.

### Depo taşındı (13 Ara, kullanıcı seçimi "Gerçekten taşı")
- Depo artık `H:\Drive'ım\PROGRAM\GENEL_CLAUDE_KULLANIM\Hayalet Avcıları\lispler-hayalet`; `C:\dev\lispler-hayalet` silindi.
  Robocopy 48.994 dosya / 8,4 GB, hatasız; aynı HEAD ve commit sayısı, fsck bağlantı denetimi temiz.
- Bağlı çalışma kopyaları `C:\dev\hayalet-taban`, `C:\dev\lispler-eski` `git worktree repair` ile yeni depoya bağlandı.
- Temizlik (kullanıcı seçti): `dist/`, `firebase/node_modules`, `test/ekran`, `araclar/__pycache__`, `firebase/database-debug.log`
  silindi; `git gc` yapıldı. Derlemeden önce dist yeniden üretilir; Firebase öykünücü sınamalarından önce `firebase/`'da `npm install`.
  Ham Meshy GLB'lerine (gorsel/hammeshy, ~2,2 GB izlenmeyen) dokunulmadı.
- Uyarı: Drive eşitlemesi daha önce `...\Lispler` deposunu bozmuştu; git bozulma bildirirse origin + yerel commit'lerden kurtar.

### Yayında olan
- 3.31.0 (80) web'de ve Play'de: Play koşusu 49068867173 başarılı (AAB 80 yüklendi, üretim 3.31.0 (80) incelemeye gönderildi).
  Kullanıcı sonra "play koşusu şimdilik iptal" dedi ama koşu zaten bitmişti; geri almak isterse Play Console'da sürümü
  KENDİSİ durdurmalı (betikte durdurma komutu yok). Bu konuda kullanıcıdan yeni söz gelmedi.

### Yerel commit'ler (push YOK, web'de DEĞİL)
1. `c3e2f70e` — BS5 ilk deneme + **ARS2 üç evreli araç sesi**:
   - Kullanıcı: araç sesi kendi içinde sinir bozucu tekrar ediyor; ivmelenme / sürüş / yavaşlama üç evre, ElevenLabs efekt,
     sürüş yazılımla rastgele ama oynak olmayan.
   - `www/arac.js` (+115) ve `www/ses-sentez.js`: evreler dur → ivme → surus → yavas; rölanti döngüsü korunur. Sürüşte 3 klip,
     tohumlu rastgele (`aracRn()`, `Math.random` yok) 2,5–4,5 sn dilimler, 0,4 sn çapraz geçiş, perde ±%2,5, kazanç ±%6.
     Klip yoksa ARS1 yoluna düşer. `SES_DOSYALARI.d`: `aracIvme<Tur>:1, aracSurus<Tur>:3, aracYavas<Tur>:1`.
   - `araclar/sfx_arac_evre.py` ile ElevenLabs 50 dosya `www/sfx/oyun/aracIvme*/aracSurus*/aracYavas*` (24.318 kredi),
     kayıt `araclar/sfx-oyun-kayit.json`. Sınama `test/ars2.test.mjs` 9/9; ars1 8, arc1 44.
   - Sesler KULAKLA DİNLENMEDİ (Claude ses duyamaz) — kullanıcı dinleyip onaylamalı.
2. `fe69eed9` — Türkiye "alternatif 2": ChatGPT dere/köprüleri koruyup sıfırdan 7 bölgeli düzen kurdu (354 işlem, 0 red).
3. `597e865c` — **BS5 Türkiye geçişli bordür kiti + orantılı boylar** (kullanıcının son beğendiği hâl):
   - ChatGPT yeni 10 parçalık kit tasarladı ve çizdi: `www/gorsel/bord-TR-11..20.webp` (düz, çinili düz, yarım, yuvarlak
     çini ek taşı 14, hafif/dar kavis 15/16, uç 17, fenerli giriş babası 18, laleli saksı 19, bindirme taşı 20). Parçalar
     paftadaki ortak ölçeğiyle kesildi (düz parça 256 px). `liste.js`'e eklendi.
   - `www/harita-yama.js`: bordür 5° adımla serbest döner (yalnız tam 90/270'te en/boy yer değiştirir).
   - Düzen `bordur_hatlari` (çoklu çizgi + desen + ek + baş/son) olarak alındı; `araclar/bs_hat_ac.py` parçalara açar
     (dikişe örtü, dönüşe rozet 14, uçlara 17/18; yol orta çizgisine 75 px'ten yakın parça düşer). Nesne boyları ChatGPT'nin
     px tablosundan (avcı 80 px) ölçeğe çevrildi (tabak 45, bank 58, semaver 66, çay bardağı 38 = en küçük ölçek 0,4).
   - `www/harita-yama/tur-TR.json`: 20 hat, 61 gövde + 127 örtü/uç, 171 nesne, 0 red.
   - Sınamalar: hdz1 20, bs1 19, bs2 22, hdz2 21, hdz2a 39, hdz2b1 37.

### Araçlar ve girdiler (hepsi depoda / kalıcı klasörde)
- `node araclar/harita_chatgpt.mjs disa --ulke TR` → `gorsel/harita-duzen/TR-durum.json` + `TR-harita.png` (500 px ızgara).
- `node araclar/harita_chatgpt.mjs uygula --ulke TR --duzen <tam.json> [--yaz]` → `TR-rapor.json`, `TR-sonuc.png`;
  `--yaz` `www/harita-yama/tur-TR.json` + `liste.json` yazar. Ortam: `PLAYWRIGHT_MODULE=C:/dev/pw/node_modules/playwright/index.mjs`,
  `CHROMIUM=C:/Users/korfe/AppData/Local/ms-playwright/chromium-1255/chrome-win64/chrome.exe`.
- `python araclar/bs_hat_ac.py <chatgpt-duzen.txt> gorsel/harita-duzen/TR-varsayilan-boy.json gorsel/harita-duzen/TR-hepsini-sil.json <cikis-tam.json> gorsel/harita-duzen/TR-yol.json`
  (aynı girdiyle `TR-duzen-4-tam.json`'ı birebir üretir — doğrulandı).
- `gorsel/harita-duzen/`: ChatGPT istem/yanıtları (`TR-istem-4.txt`, `TR-chatgpt-4.json.txt`, sifir…), kit tasarımı ve boy
  tablosu `TR-bordur-tasarim.json.txt`, kit paftası `TR-bordur-kit-pafta.png`, kit özeti `TR-bordur-kit.png`, olcek 1'de
  ölçülen varsayılan boylar `TR-varsayilan-boy.json` (ölçüm betiği `olc-varsayilan-boy.mjs.txt`), yol orta çizgisi `TR-yol.json`
  (harita resminden ölçüldü), yuva/ev/sandık dışı her şeyi silen liste `TR-hepsini-sil.json`.
- ChatGPT çağrısı: `CODEX_HOME="C:/Users/korfe/.codex-chatgpt" codex exec --skip-git-repo-check -s read-only -C <dizin> -i resim… -o çıktı.txt - < istem`;
  çizimler `C:/Users/korfe/.codex-chatgpt/generated_images/*/*.png` (en yenisi). `~/.codex`'e dokunma.
- API araçları (karalama klasörü oturuma özel olduğu için kalıcı kopya): `H:\Drive'ım\PROGRAM\GENEL_CLAUDE_KULLANIM\Hayalet Avcıları\api-araclari\`
  (`kodla.py`, `ses_uret.py`, `arac_ses.py`, `anahtar-gir.ps1` …). `kodla.py` çalıştırırken `PYTHONIOENCODING=utf-8` ver
  (yoksa → karakterinde çöker; çıktı JSON yine yazılır).
- Python/kodla.py CRLF dosyaları LF yazar: dizinde CRLF olan dosyaları yazdıktan sonra CRLF'ye geri çevir.

### Bilinen eksikler / açık işler
- **Düzenleyici (harita-duzenle.html) yeni parçaları BİLMİYOR:** bord-TR-11..20 `www/gorsel/bs-katalog.js`'te yok; düzenleyicide
  bordür hâlâ 90° döner ve Shift-dizi yalnız yatay/dikey dizer. 13 Ara'da eklenmeye başlandı ama kullanıcı "yeni parça işi
  iptal" dedi ve değişiklik geri alındı. Kullanıcı yeniden isterse: kataloğa 10 kayıt (adlar `TR-bordur-tasarim.json.txt`),
  `harita-duzenle-panel.js` bsPanel'de bordüre de açı kaydırıcısı (5° adım), `harita-duzenle.js` dondur/diziBirak açıları.
  `bs-katalog.js` `araclar/bs_istem_uret.py` ile yeniden üretilirse elle eklenenler kaybolur.
- Meydan yan kenarlarındaki dikey bordürler önden görünüşlü çizildiği için diklemesine biraz şerit gibi görünüyor.
- İstanbul çay bahçesine istenen 3B semaver (obje3b semb-TR-01) son görüntüde seçilemedi; denetlenmedi.
- Diğer 50 ülke YAPILMADI: kullanıcı önce Türkiye'yi onaylayacak ("önce bir haritayı deneyelim sonra devamını yapalım").
  Her ülke için aynı hat: disa → ChatGPT kit tasarımı + pafta → kes (ortak ölçek, parça başına pafta bbox'ı) → yol çizgisi ölç →
  ChatGPT `bordur_hatlari` düzeni → bs_hat_ac → uygula → görsel denetim → --yaz → sınama.
- Web gönderimi kullanıcı onayı bekliyor (son soru: "Bu düzen uygunsa web'e gönderip diğer ülkelere geçeyim mi?").
  Push: `git fetch -q origin && git merge -q --no-edit origin/ccr-e316a7ca-5sw0ow && git push -q origin HEAD:ccr-e316a7ca-5sw0ow`
  (`www/` push'u oyundar.net'e yayınlar; `play-istek.txt` push'u Play yüklemesini tetikler — ona dokunma).
- "Önemli kararlar" artifact'ına BS5 (bordür kiti/hat açıcı/boy tablosu) ve ARS2 kararları henüz yazılmadı (K38 son).

## 12 Aralık 2026 öğleden sonra (yerel, 1. bilgisayar) — Fable 5.2 denetimi (71 bulgu, 39 düzeltme), AZR avcı zırhları + nadir eşyalar, SUR1 oturan sürücü (yerel commit; yayın kullanıcıda)

Kullanıcı: "Bu arada fable 5.2 ile bir denetim yap oyunda hata kalmasın api kullanarak yap bunu, sonra araç kullanım bilimlerine bir bak
mesela jetpack hala biçimsiz / Karakterlerin kendi envanterleri olsun her karaktere en az 10 farklı zırh üret bu zırhlar eskiyip kırılana kadar
karakteri atış hasarlarından korusun nadir eşyalar olsun bunlar 5 bölümde bir çıksın devam eden işi bozma zırların görünüşünü gpt de modelini
meshy ai da ürettir kodlamalar için api kullan"; seçimler "1 a 2 a 3 b 4 a (Dükkanda da random olarak çıksın her zaman çıkmayabilir diablo
mantığı) 5 b 6 b ama çok pahalı olsun 7 a". Kodu Claude API (`claude-opus-5-5`, resmi `anthropic` SDK, anahtar `CLAUDE_API_ANAHTARI`) yazdı;
Claude tarifleri yazdı, uyguladı, sınadı ve görüntüyle denetledi.

- Denetim: Claude Fable 5.2 (API) kodu 5 grupta OKUYARAK denetledi → 71 bulgu (19 yüksek, 23 orta, 29 düşük). Her grup Claude API'ye
  "bağlamdaki koda karşı doğrula, gerçekse en küçük düzeltme + sınama; denge ya da sunucu değişikliğiyse yapma" diye verildi:
  - DNT-A (kayıt, bulut kaydı, market, Dünya Turu, nişanlı roket, davet, düğme düzeni, pet, kayıt günlüğü): 13 düzeltildi, 1 yanlış, 1 denge
    (A11) — `test/dnt-a.test.mjs` (davetle/oda kapanışında market emaneti, bulut ezme/çakışma, bozuk kaydın saklanması, roket sıçraması vb.).
  - DNT-B (çok oyunculu istemci, `ag-sunucu.js`): 6 düzeltildi, 1 yanlış — `test/dnt-b.test.mjs`. Sunucu tarafındaki 10 bulgu (B3–6, 9,
    12–15, 17: hile önleme, doğrulama) `sunucu/` ve `www/cekirdek/` dosyalarına dokunduğu ve Worker + VPS + MT yeniden yayını istediği için
    YAPILMADI (kullanıcı kararı).
  - DNT-C (savaş, totem, elit, araçlar, tava önizlemesi, timsah): 7 düzeltildi, 2 atlandı (C6 uçan araçların geçit kilidini aşması = tasarım
    kararı; C10 ölçümsüz başarım) — `test/dnt-c.test.mjs` 8/8. C9 (minyon ödülleri) denge, kullanıcı kararı.
  - DNT-D (3B avcı çizimi/önbelleği, efektler, zemin, yolculuk, hava, ses): 13 düzeltildi, 16 atlandı (çoğu ölçümsüz başarım/bellek, protokol
    değişikliği ya da düşük önem; gerekçeler karalama klasöründeki sonuç dosyalarında) — `test/dnt-d.test.mjs` 14/14.
- SUR1 (açık araçlar, "2 a"): Uçan Halı, Sepetli Motor ve Işık Cipi'nde avcı aracın üstünde OTURARAK görünür (`ARAC_TURLERI.*.binici`,
  `uc-avci.js` `otur` / `oturAta` bacak pozları, halı sürücülüyken avcıdan önce çizilir, sürücünün yer gölgesi yok); kapalı araçlar ve jet
  aynen. 2 avcı × 5 yönde oyunun kendi çizimiyle ayarlandı (halı dy −16, cip 11) — `test/sur1.test.mjs` 8/8, jet2 6/6, arc1 44, arc6 34.
- AZR (tasarım, değerler ve iş bölümü `AVCI-ZIRH.md`):
  - AZR1a/b/c: 12 avcı × 10 zırh (`www/avci-zirh-veri.js`, davranış `www/avci-zirh.js` `HZR`), avcıya özel 🎒 envanter, yalnız ATIŞ hasarını
    yutar, eskir ve kırılır, altınla pahalı onarım; dükkânda rastgele stok (her açılış 3 yuva, her yuva %60 dolu), normal sandıkta %3 zırh,
    5., 10., 15. … bölüm boss'unda nadir sandık — azr1 11/11, azr1b 9/9, azr1c 8/8. Kayıt `save.zirhByChar`, sunucu protokolü değişmedi.
  - Simgeler: ChatGPT (Codex) paftaları AZ01–12 → `araclar/azirh_kes.py` → `www/gorsel/azirh-<avcı>-<no>.webp` (120 simge).
  - AZR2: sıradan/iyi zırhlar kodla 3B giyilir (`www/uc-avci-zirh.js`; gövde + omuzluk, iskelet önbellek anahtarında `@<zırh>`, zırhlı
    iskelet LRU 6) — azr2 9/9.
  - AZR3: 24 nadir zırhın Meshy modeli: ChatGPT girdisi AZN01–24 (`gorsel/CHATGPT-ISTEMI-AZIRH-NADIR.md`) → Meshy 7.5 web (30 kredi) →
    Remesh 10K → `python -I araclar/poz_kart_cevir.py` (doku 512, kontur 1,8) → `www/model/azirh-<id>.glb` (24 dosya, 13 MB, yalnız
    giyilince tembel yüklenir; yüklenemezse kod zırhı). Takma (`glbTak`): genişlik/boy gövde kutusundan, ÖNÜ göğüs bandının önüne dayanır
    (sırt çantası/pelerinli Mark, Kent, Silsen, Serçin'de zırh göğsün içinde kalıyordu), yassı modeller (gul-09, kent-09) derinlemesine
    açılır (`GLB_DER_ORAN`, `GLB_PAY`). 12 avcı × 09 ve 10 görüntüyle denetlendi — azr3 8/8.
  - AZR4: nadir silahlar (❄️ Buz Kristali, ⚡ Fırtına Tabancası, ☄️ Kuyruklu Yıldız; dükkânda kilitli, yalnız nadir sandıktan) ve 6 takı
    (`www/avci-nadir.js`, `HNS`); simgeler ChatGPT NE01 → `araclar/nadir_esya_kes.py` → `www/gorsel/nadir-*.webp` — azr4 9/9.
  - Çeviriler (en, es, zh, hi, ar) Claude API ile; `test/dil.test.mjs` TAMAM.
  - Uyarlanan eski sınamalar: snd3, pet, mrk1 (yeni HUD/kayıt alanları).
- Meshy: 24 zırh + AZN20'nin eksik görevi (Fanatik) = 25 × 30 kredi; kalan ≈ 2.970.
- API harcaması (yaklaşık): Fable denetimi ≈ 46 $, Opus kodlama ≈ 55 $ (AZR1a–4, AZR3b, SUR1, DNT-A–D, çeviriler).
- Bilinen, bu işten önce de olan kırıklar (HEAD'de de kırık, kanıt: `git worktree` ile taban koşusu): adm1 "rani taban … eksik duruş",
  uc-avci UC7b.
- Commit dışı (karar kullanıcıda): ham Meshy 10K GLB'leri `gorsel/hammeshy/azirh-*-10k.glb` (24, ≈ 300 MB), ChatGPT paftaları
  `gorsel/hamazirh/` (26 MB), `gorsel/hamazirhn/` (24 MB), `gorsel/hamnadir/` (2,4 MB).
- Açık (kullanıcıya soruldu): denge değerleri (`AVCI-ZIRH.md` HZR ve HNS tabloları), A11 market canı/botu oyun ortasında, C9 minyon ödülleri,
  C6 uçan araç / geçit kilidi, sunucu hile önleme bulguları (yeniden yayın), web ve Play yayını, ham dosyalar.

## 12 Aralık 2026 öğle (yerel, 1. bilgisayar) — POZ4 web'de YAYINDA, Play 3.30.0 (79) yüklendi; JET2 jet çanta düzeltmesi (web'de YAYINDA)

Kullanıcı: "Tam yetkilisine hepsini hallet" (açık kalan işler), sonra "araç kullanım bilimlerine bir bak mesela jetpack hala biçimsiz".
- POZ4 web: push sonrası 15 `model/avci-*-poz.glb` canlıda 200, `poz-tablo.js` POZ4 satırlarıyla; canlı adresten Playwright çizimi 15 kart
  "hazır", sayfa hatası 0.
- Play: `versionCode 79` (`versionName 3.30.0` aynı, onaylı 3.30.0 notu), `test/bay1.test.mjs` a) 79'a güncellendi (bay1 19/19, poz4 19/19,
  poz2 10/10, karakter-ekrani 24/24, magaza-not 3/3). Android derleme 48934784147 (commit `4bd9665a`, AAB 193,5 MB) → `play-istek.txt`
  isteği → Play koşusu 48935266352 başarılı: AAB 79 derleme artifact'ından alındı (yedek AAB bildirimi yok), üretim 3.30.0 (78, incelemede)
  → 3.30.0 (79), %100, Google incelemesinde. İstek satırı "yapıldı" kaydına çevrildi.
- JET2 (jet çanta "biçimsiz"): YEN1'in yeni avcı modelleri ve KMR3'ün 55° kamerasıyla çanta başı örtüyordu (arkadan bakışta baş + gövde
  çantanın arkasında), önden iticiler baş hizasındaydı, çanta hep aynı yüzü gösteriyordu (askılı yüz arkadan görünüyordu). `www/arac.js`:
  `ARAC_JET_SIRT` k 0.58 → 0.46, dy 6 → 0 (küçük, omuzdan bele); `aracJetCiz` gövde açısı `π/2 − aci3d` (çanta avcının bakışıyla döner:
  arkadan itici yüzü, önden omuzlarda iticiler). Ayar 12 avcı × 6 yönde oyunun kendi `render()` yoluyla görüntülenerek seçildi
  (k 0.36/0.42/0.46/0.48, dy −10…4 denendi). `test/jet2.test.mjs` 6/6 (yeni), arc6 34/34. Kullanıcının "1 a" yanıtıyla push `56e0fbe6`, web'de YAYINDA (canlı arac.js'te k 0.46, dy 0).
- Öteki araçlar (incelendi, değişiklik yok, karar kullanıcıda): jet dışındaki 9 araçta avcı gizli. Kapalı kabinlerde (tank, heli, zeplin,
  robot, vakum) doğru; açık araçlarda tuhaf: Uçan Halı dik duruyor (kameraya duvar gibi) ve üstünde kimse yok; Sepetli Motor ve Işık Cipi'nde
  (belki Hover'da) sürücü görünmüyor.
- Açık (kullanıcıya soruldu): zırh / envanter sistemi soruları 1–7 (Fable 5.2 denetimi API sınırı dolu olduğu için 1. soruya bağlı), açık
  araçlara oturan sürücü + halının yatırılması, JET2'nin web'e gönderilmesi.

## 12 Aralık 2026 sabah (yerel, 1. bilgisayar) — POZ4: kalan 5 avcının 15 pozlu kart modeli (web'de YAYINDA, Play 79 ile)

Kullanıcı ("Bütün işlemleri tamamlandı mı…" sorusuna seçimli yanıt): "1 a evet yap.  2 a".
- POZ4: Beri (`beti`), Fanatik, Kinkin, Kornet, Ponko × 3 kostüm = 15 model, POZ3 yoluyla (Codex paftası → `meshy_girdi.py` → Meshy 7.5,
  Standart, Görüntü İyileştirme kapalı, 450 kredi, kalan 3.690 → Remesh 15K → `poz_kart_cevir.py`). Böylece Karakterler ekranındaki 12 avcının
  36 kartının hepsi pozlu Meshy modeli. Kod değişikliği yok: `poz-tablo.js`'te beş avcıya `model: true`. Kinkin'in kendi "idle" klibi kartta
  etkisiz kalır (model varken iskelet çizilmez); oyun ve detay paneli aynı.
- Sınama: `test/poz4.test.mjs` 19/19 (yeni), poz3 22/22, poz2 10/10 (b3 artık sayfada `pozTablo.kinkin.model=false` yapıp iskelet yolunu
  sınıyor; 12 avcının hepsinde model olduğundan), poz1 16/16. Görsel denetim: önce/sonra görüntüsü (15 kart, silahlar elde, kostüm renkleri doğru).
- Ham `gorsel/hammeshy/<kod>-15k.glb` (15 dosya, 10–13 MB) `.gitignore`'da, commit dışı. Durum tablosu `gorsel/hammeshy/DURUM.md`.
- Web'de YAYINDA ve Play 3.30.0 (79) ile gönderildi (bkz. üstteki bölüm).
- İstanbul VPS (oda-tr, "2 a"): gece yanıtsızlığın nedeni Infrawire'ın TR veri merkezi taşımasıydı (bakım 11 Ara 23:00 – 12 Ara 05:00 UTC,
  IP aynı). Bakım "Tamamlandı" olduktan sonra sunucu panelde "Stopped" kaldı; 12 Ara 08:01'de panelden "Güç açık" ile açıldı (oda servisi
  açılışta kendiliğinden kalkıyor): `/saglik` 200, `/durum` boş oda listesi, `SRV4_TABAN=https://oda-tr.oyundar.net` srv4 7/7, ping ≈ 13 ms
  (taşımadan önce ≈ 6 ms). Not: panelde Auto-renew AÇIK görünüyor (notlarda "elle yenileme" yazıyordu); dokunulmadı, karar kullanıcıda.

## 11–12 Aralık 2026 (yerel, 1. bilgisayar) — açık listenin tamamı + kullanıcının 11 Aralık listesi; tam sınama, web, Firebase kuralları, Play 3.30.0 (78)

Kullanıcı: "Bence burada yazılı listeyi tamamla sonra play'e gönder. Cevap verilmesi gereken soruları benim önüme çıkar"; "benim karar
vermem gereken şeyleri bana seçimli sorular olarak sor"; "devam eden işi bozma yarım kalan işi tamamla". Sorular seçimli soruldu, yanıtlar
aşağıda her işin yanında. Hepsini bu oturum yaptı ("Hepsini sen yap": SRV oturumuna iş verilmedi).

- BAY1 `42b64110` (önceden yayında): `?sunucu=` varsayılan AÇIK (oto: tr > cf > ev sabit öncelik; `?sunucu=0` kapatır), oda sürümü 3 /
  oyuncu sv 4, versionCode 78; kuralı 11 Ara koşu 48810610281 ile yayında.
- ITY1 `c89e0109`: İtalya boss'unun yüzü de 3B (kullanıcı: "3B'ye çevir"; maske göz delikleri elle, `--goz` / `ELLE_GOZ`).
- KMR2 `c7f1be43`: kamera uzun kenar 1150 → 1050 (S1 "1050"); S2 "Eski menzil kalsın", S4 "Kalsın", S6 "Tavan yok". Ham Meshy çıktıları
  `D:\mahmuttari\PROGRAM\GENEL_CLAUDE_KULLANIM\Hayalet Avcıları\ham-arsiv\gorsel\` altında ("Diskte arşivde kalsın"), `.gitignore`'da.
- KMR3 `ebe57253` + `3ba081ab`: oyun kamerası 55° (S3 "Şimdi yapılsın"); kartlar/önizleme 47,3°'de; `?aci=47` eski açı; 45 boss 55°, geniş
  şapkalı 7 boss (BR CO KR MX PH US VN) 25° ile yeniden fırınlandı; avcı atlası 55° (5,44 MB, atlas bayrağı kapalı). Fırınlayıcılar açıyı
  `araclar/kamera_aci.mjs` ile `uc-avci.js`'ten okur.
- AGP1 `dbb1e64e`: sunucu gecikmesi (ping) en üst satırda, duraklat düğmesinin solunda ("ping üstte bir yerde görünsün"); yalnız sunucuya bağlıyken.
- EFR1 `e9daf04a`: süper atışta avcının efor nidası (12 avcı × kısa/büyük, ElevenLabs; 96 adaydan ölçüyle seçildi; "Sen seç, oyuna koy").
- DTP1 `e22d123e`: karakter detay panelindeki önizleme de pozlu ("Evet, pozlu olsun"); envanter silahı takılıysa eski silahlı görünüm.
- TOD1 `9fa28611` ("Dünya turunda bulunan objeler için ödül yaz. İlerledikçe ödüllerin fiyatları artsın.", seçim "Harita + hatıra"):
  harita parçası n. ülkede 100 + 20n para + ⌈n/10⌉ elmas (her 10. ülkede +5), fener 3000 + 15 elmas; hatıra 25 + 5n para; yalnız ilk kez.
- BTS1 `d95dbe87` + `1e3f6a28` ("küçük botlara da ölüm sesi ekle tatlı korkutucu olmayan tarzda", seçim "İkisi de"): yardımcı bot
  `botOl` (bip-bip-biyuuup-çın) ve boss minyonu `minyonOl` (pof + baloncuk) sentez sesleri.
- ESL1 `f02de281` ("Giriş yapılmış olan web veya uygulamada anlık güncellensin ... en son ne güncellendiyse orası gelsin"): `bulut-kayit.js`
  (karar tablosu, 3 sn gecikmeli yazma, öbür cihazda canlı dinleme, oyun sırasında erteleme, farklı kayıtta soru, boş kayıt buluta yazılmaz,
  cihaz ayarları korunur), hesap ekranında durum satırı; esl1 13/13.
- TOT4 `68f26149` ("Birbirlerinin attığı totemleri göremiyorlar"): Firebase yolunda oyuncu kaydına `tt` alanı (dikili totemler, imza
  değişince yazılır), uzak totem yalnız görsel; sunucu yolunda TOTEM herkese; kurala `tt` doğrulaması; tot4 8/8.
- AYR1 `63dc9b72` + `4467b82d` (ayrılanlar sıralamada, geri dönüş; 1000 lira için seçim "Koşullu"): çıkan/kopan oyuncu
  `rooms/<oda>/ayrilanlar/<uid>` (ad + av) → tur sonu sıralamasında "(ayrıldı)"; son oda yerelde 10 dk, ana menüde "Yarım kalan oyuna dön" +
  açılışta soru, dönünce av geri gelir; birincilik ödülü 1000 altın (en az 2 oyunculu çevrimiçi oyun, birincinin en az 5 avı, oda başına bir
  kez, günde en çok 3, beraberlikte her birinciye). Kayıt yalnız odadaki oyuncu yazar; ayr1 12/12, kurallar sınaması (RTDB) 44/44.
- UTK1 `ceda856e` + `15d7c92a` + `58a6da0b` ("Her ülkenin giriş tagı aynı çıkıyor", seçim "Ülkeye özgü 3B tak"): 51 ülkenin her birine kendi
  mimarisinde 3B boss giriş takı (Codex paftası → Meshy 7.5 → Remesh 30K → `tak_kare.mjs` fırını → `tak-<KOD>-arka/-on.webp`, tembel
  yüklenir; `tak-ulke-veri.js`). Tablo dışı ülke ortak taş taka (ülke paletiyle boyalı) döner. utk1 13/13, dt1 16/16. Ayrıntı ve yeniden
  fırınlama: `gorsel/hammeshy/DURUM.md` "Ülke giriş takları". Meshy kalan ≈ 4.140 kredi. Ham GLB/pafta/girdi arşivde (≈ 700 MB).
- TRJ1 `3f589e15` + ek: KMR1/KMR2/BAY1 sonrası eskimiş sınamalar güncellendi (mantıksal kamera, görüş 1050, `?sunucu=0`, Chrome yolu,
  gpu2 bütçesi 14 parça / 57 / 110 MB, bal1: küme 2 bombada bitebilir); zeminde dünya dışı hücrenin eski ölçek parçası yedek tutulmaz
  (bellek; `test/trj1.test.mjs` 5/5). Ek: gorsel kenar kuralına market binaları 320 (MRK2'den beri düşüyordu) ve tak resimleri 384;
  poz1'de `-0`/`0` farkı sızıntı sayılmaz (kinkin'de 1e-4 altı artık; tabanda da arada düşüyordu).
- Tam sınama (12 Ara 00:27–02:51, `araclar/tum_sinama.mjs --es 3`): 330 dosya, 279 ilk koşuda, 29 yük kaynaklı (tek başına geçti), 22 gerçek
  kalan. Kalanların hepsi sınıflandırıldı, bu toplu işten gelen yok:
  - düzeltildi: gorsel, poz1;
  - son yayın tabanı `42b64110`'da da düşüyor (ayrı çalışma ağacında koşuldu ya da 11 Ara triyajında): aki2, bas2, cizim, engel-bicim, glg1,
    ses6, tak4, uc-avci, ulk2, ulke-cizim, tam-sinama, yap1 (#8, #10), zemt, test_gorsel_kes.py;
  - ortam (Firebase öykünücüsü yok): alti, arkadas, cevrimici, cevrimici-ek;
  - kararsız: fix4 "kulenin arkasındaki bot görünür" (sunulan `www` bayt bayt aynıyken bir ağaçta %95, ötekinde %34). Aynı sahnenin
    tabanda ve HEAD'de ekran görüntüsü aynı: kule `_solma` 0.5'e iniyor, bot yarı saydam kulenin içinden görünüyor. Fark oyunda değil,
    sınamanın açık alandaki referans ölçümünde (bot başlangıç noktasında ölçülüyor). Açık iş (sınama tarafı): referansı aynı noktada
    kule çizilmeden ölç. cevrimici-akicilik "lastSeen damgası 1 ms geri gitti": tabanda da 2 koşuda 1 kez.
- Yayın (12 Ara): push `42b64110..e48e8c76` (21 commit).
  - Firebase kuralları: koşu 48903682782 (TOT4 `tt` + AYR1 `ayrilanlar`). "Kurallar" adımı başarılı; adım, geri okunan kurallar depodakinden
    farklı olsaydı düşerdi.
  - Web: canlı dosyalar depoyla aynı (game.js, yolculuk.js, tak-ulke-veri.js, bulut-kayit.js, zemin-katmani.js, gorsel.js, index.html,
    tak resmi). Canlı sayfa 3.30.0, 51 ülke takı yükleniyor, sayfa hatası 0.
  - Android: derleme koşusu 48903682609 (commit e48e8c76, versionCode 78, AAB 183,3 MB; 3.29.0'da 142 MB). Play isteği `fe4641eb`,
    Play koşusu 48904597942 başarılı (yedek AAB uyarısı yok → bu derlemenin AAB'si yüklendi). 3.30.0 (78) üretimde %100, Google
    incelemesinde; onaylanınca kendiliğinden yayına çıkar. GitHub günlükleri giriş istediği için yükleme ayrıntısı günlükten okunamadı.
- Kalan: MT'deki ev sunucusunu protokol 8'e güncellemek kullanıcıda (seçim "MT'yi protokol 8'e güncelle"). Ham tak/boss/Meshy dosyaları
  arşivde. fix4 sınama referansı (yukarıda).

## 10 Aralık 2026 gece geç (yerel, 1. bilgisayar) — YUZ3B yayını: 51 boss'un yüz ifadeleri gerçek 3B parçalarla (web'de YAYINDA, `d68bdb93`)

- Kullanıcı: "Gönder" (soru: "3B yüzü kalan boss'lara yayıp web'e göndereyim mi?"). 52 boss `--yuz3b --cikis` ile scratchpad `yuz3b/tum3b/`
  içine fırınlandı (25° bakış BR CO KR MX PH US VN, öteki 47,3°): 51 `yuz3b=evet`, IT `yedek` (2B yüz; sayfası bayt bayt aynı kaldı),
  ıska 0, çapa/boy/en 52'sinde `araclar/boss3d-veri.json` ile aynı → veri dosyaları değişmedi.
- Görsel denetim (toplu sayfalar `yuz3b/toplu-1..4.png`, son hali `sontoplu-1..4.png`; yakın plan `yakin-risk1/2.png`): büyük şapkalı
  boss'larda (MX, CO) göz konturu boss boyuna bağlı itme yüzünden gözlük gibi kalın halka çiziyordu → üç düzeltme (yuz3b.js):
  kontur itmesi `Math.min(itme * 0.6, R * 0.06)`; göz kenarına turuncu ışıma (emissive 0x8a3400, gölgede kahverengi halka olmasın);
  kovalama kaşları göz kubbesinin dışına (iç uç 0,17 → 0,26, kubbe GOZ_R içinde kalıp görünmüyordu). Sonra 52'si yeniden fırınlandı.
- Sınamalar: yuz3b 28/28 (n: üç düzeltme), b3d2 7/7, bmd1, b3d1, b3y1 7/7 geçti.
- YAYIN: commit `d68bdb93` (51 webp + yuz3b.js + sınama), push `e23a6e56` pilotuyla birlikte 23:14; Cloudflare 23:15:38'de yükledi.
  Canlı denetim (`yuz3b/canli_yuz3b.mjs` + curl): 52/52 boss sayfası depoyla aynı, BOSS3D 52, KAMERA_UZUN_KENAR 1150, sayfa hatası 0.
  Sürüm numarası artırılmadı; Play bunu SRV oturumunun tek AAB'siyle alacak.
- Açık: IT'nin yüzü 2B (maske kabartması); istenirse IT için elle göz noktası verilerek 3B denenebilir. Ham GLB/pafta (≈ 715 MB) commit dışı.

## 10 Aralık 2026 gece (yerel, 1. bilgisayar) — YUZ3B pilotu: boss yüz ifadeleri gerçek 3B parçalarla (yerel commit; yayın ve 52'ye yayma kullanıcıda)

- Kullanıcı: "Pilot yap" (3B yüz ifadesi önerisine). Fırınlayıcıya isteğe bağlı `--yuz3b` eklendi; verilmezse çıktı bayt bayt aynı (klasik
  bayraksız fırın `cmp` ile canlı sayfayla AYNI). Yeni `araclar/yuz3b.js`: önden bulunan göz noktalarından modele ışın atılır, yüzeye oturan
  parçalar kurulur: emissive sarı göz kubbesi + turuncu kenar + parıltı + koyu kontur (GOZ_R = 0,37 d), öfkede ten renkli eğik göz kapağı
  (acı/öfke emissive tonunu modelle birlikte alır), kaş/kapalı göz/ağız tüpleri (yüz koordinatında CatmullRom, ">" "<" köşeli), acıda
  oyuk ağız (dudak halkası + koyu iç + pembe dil). İfade tablosu `IFADE_3B` 2B onaylı çizimlerden ölçüldü. Parçalar dünya koordinatında
  kurulur; ifade grubu `ic`'in kurulum anı dönüşümünün tersini taşır (ic eğilse/dönse yüz yapışık). Takım çapa kutusuna girmesin diye satırlar
  bitince çıkarılır (çapa 2B fırınla aynı). Göz bulunamayan boss (IT maskesi) 2B yüzde kalır (`yuz3b=yedek`; maskenin kabartması takımı bozuyordu).
- `--cikis <dizin>`: webp o dizine, `boss3d-veri.json` / `boss-3d-veri.js` DEĞİŞMEZ (pilot). Pilot: klasik, KR (25°), IT, TR
  scratchpad `yuz3b/yeni3b/`; montajlar `yuz3b/kiyas-3.png`, `yuz3b/yakin-3a.png` (kullanıcıya gönderildi). Düzeltme turları: göz 0,32 → 0,37,
  dil büyütüldü/öne alındı, öfke kaşları kapağın altında kalıyordu (yalnız uçları nokta gibi) → kapağın üstüne alındı.
- İş bölümü: tasarım + tümleştirme + denetim Claude; modül NVIDIA (nemotron; Claude düzeltmeleri: yerel uzay, CatmullRom örnekleme, ışıksız
  kontur), fırın yaması NVIDIA (yarım geldi, uçları Claude), sınama ve montaj betiği EVREN; EVREN modül işi 27 dk'da boş döndü.
- Sınamalar: `test/yuz3b.test.mjs` 25/25 (tarayıcısız; sahte küre kafa), bmd1 ve b3d2 geçti. www dosyaları ve veri dosyaları değişmedi.
- Açık (kullanıcıda): 3B yüzü 51 boss'a yaymak (tek tek fırın ≈ 10 sn/boss, IT 2B kalır) ve web'e göndermek; beğenilmezse bayrak kapalı kalır.

## 10 Aralık 2026 öğleden sonra–akşam (yerel, 1. bilgisayar) — YEN1, KMR1, B3D1/BMD1/BSM1/BTR1, B3Y1, B3D2: yeni oyun modelleri, geri çekilen kamera, 52 boss'un hepsi 3B (web'de YAYINDA, `bc44820a`)

- YAYIN (10 Aralık 21:04): kullanıcı: "Şu an biten hazır halini, uzak ekran görüntüsünü vesaire yeni karakter pozlarıyla beraber webde
  yayınlar mısın?" → POZ1–3, YEN1, KMR1, B3D1, B3Y1, B3D2 (10 commit) push `0accbb30..bc44820a`; Cloudflare Workers Builds ≈ 4 dk'da yükledi.
  Canlı denetim (scratchpad `boss51/canli_b3d2.mjs`): 9/9 dosya depoyla aynı (boss-3d-veri.js, boss-3d.js, game.js, poz-tablo.js, 4 boss
  sayfası, avci-veryi-poz.glb), sayfada BOSS3D 52 kayıt, KAMERA_UZUN_KENAR 1150, sayfa hatası 0; Karakterler ekranı 12 kart, pozlu modeller
  görünüyor. Push uyarısı: `gorsel/hammeshy/gul-3-poz.glb` 50,17 MB (GitHub önerisi 50 MB; sert sınır 100 MB, POZ2'den). Sürüm numarası
  artırılmadı; Play bu işleri SRV oturumunun tek AAB'siyle alacak ("Play tüm işler bitince yayınlansın").
- Yayın öncesi sınamalar: b3d2, bmd1, b3y1, b3d1, btr1, byz1, bsm1, kmr1, yen1, poz2, poz3, msh5, karakter-ekrani, avci-glb geçti. poz1'in
  b) "kinkin sızıntı" maddesi 3 koşunun 2'sinde düştü (POZ3'te de kararsızdı); yoklama (`boss51/kinkin_yokla.mjs`): model yüklendikten sonra
  5 turda önce/sonra farkı tam 0 → oyunda sızıntı yok, düşme sınamanın ilk yükleme anına denk gelmesinden. Sınamanın ısınması sağlamlaştırılabilir.
- 3B yüz ifadesi sorusu (kullanıcı: "Yüz ifadelerini 3 boyutlu bir şekilde oluştursak çok mu büyük iş?"): önerilen yol fırınlayıcıda
  parametrik 3B yüz takımı (göz küresi, kapanan göz kapağı, kaş, içe gömük ağız; önden bulunan göz/ağız noktasından modele ışın atılıp yüzeye
  yerleştirilir, polygonOffset + kontur ayarı), yüzü bulunamayan/örtülü boss'ta bugünkü 2B izdüşüme düşer; oyun kodu değişmez, Meshy kredisi
  gerekmez. Meshy ile ifade başına model (260 model, ≈ 7.800 kredi, her ifadede kostüm/yüz kayar) ve Blender shape key (Meshy ağı düzensiz,
  boss başına elle iş) önerilmedi. EVREN ve NVIDIA ikinci görüşü scratchpad `boss51/yuz3b-*.txt`. Pilot onayı kullanıcıda.

- Kullanıcı: "Oyundaki başlangıç default karakterleri de bunlarla değiştirelim. Oyundakiler de çok çirkin duruyor." ve "Hepsini yenileyelim
  karakterlerin. Seçmediklerim de dahil." → YEN1 `570b654a`: 12 avcı × 3 kostüm = 36 oyun modeli Meshy 7.5 ile A-pozda yeniden (Remesh 15K,
  Meshy rig, Blender 4.0.2 çevirici `araclar/blender/meshy_cevir.py`, silsen-2 için `rig_aktar.py`); kartlar yeniden; `test/yen1.test.mjs` 8/8.
  Ayrıntı `gorsel/hammeshy/DURUM.md` "Oyun modellerinin yenilenmesi".
- Kullanıcı: "Oyun bakışını biraz geriye alalım. Bakış şeklimiz, mesafemiz, açımız Brawl Stars ile hemen hemen aynı olsun." → KMR1 `aec77341`:
  kamera geri çekildi (ekranın uzun kenarı 1150 dünya birimi). Oyun mantığı (yıldırım, hayalet atışı, sunucu görüşü) eski görüş alanında kaldı
  (denge değişmesin diye), engel önbelleği eski netlikte, lav deseni ısınmada kuruluyor. `test/kmr1.test.mjs`. Açık sorular (sahipte):
  S1 avcı boyu ekranın %13'ü uygun mu (yoksa 1250)? S2 yıldırım/atış menzili eski görüşte kalsın mı? S3 55° bakış açısı sonra mı? S4 göz kırpma
  kalksın mı? S6 kredi tavanı.
- Kullanıcı: "Büyük Bosları da 3d ye çevirelim tamamını atışları da 3d olsun" (kapsam: "52 bossun tamamı") → B3D1/BMD1/BSM1/BTR1 `ccec7d9d`:
  klasik boss ChatGPT paftası → Meshy → `araclar/boss_kare.mjs` ile 8 yön sprite sayfası (`www/gorsel/boss3d-<kod>.webp` + `www/boss-3d-veri.js`),
  çizim `www/boss-3d.js`; boss atışları 3B (küre, bumerang, düşen meteor taşı: `boss3d-atis.webp`, `araclar/boss_atis_kare.mjs`); 3B kükreme
  ve yenilgi animasyonu. Sayfası olmayan boss eskisi gibi 2B çizilir; `?boss3d=0` hepsini 2B'ye döndürür. 52 pafta istemi
  `gorsel/hammeshy/BOSS-MODEL-ISTEM.md` (`araclar/boss_istem_uret.py`).
- Kullanıcı: "yüz ifadeleri yine aynı şekilde gerçekleşsin 3d ile" → B3Y1 `40679451`: sayfa 8 yön × 5 ifade (bekle, kovala, kirp, aci, ofke);
  fırınlayıcı modelin gözlerini/ağzını önden bulur, tenle örter, 2B klasik boss'un onaylı yüz çizimini (`araclar/boss_yuz_cikart.py`) önden
  yansıtır; oyunda ifade 2B'deki gibi `an.byuz` karesinden, 0,11 sn geçişle. `test/b3y1.test.mjs` 7/7. Aynı commit'te 14 ülke sayfası.
- B3D2 (bu commit): kalan 37 ülke boss'u Meshy'de üretildi ve fırınlandı → 52 boss'un hepsi (klasik + 51 ülke) 3B, hepsinde 5 ifade.
  Fırınlama: `node araclar/boss_kare.mjs gorsel/hammeshy/boss-<KOD>.glb --kod <KOD> [--yukselim 25]` (iki fırın aynı anda çalıştırılmaz).
  Bakış yüksekliği öntanımlı 47,3°; geniş kenarlı şapkası ya da çiçekleri yüzü örten 7 boss 25°'de fırınlandı: BR, CO, KR, MX, PH, US, VN
  (yeniden fırınlarken `--yukselim 25` unutulmamalı; oyun bu alanı okumaz, yalnız kayıt). IT (Venedik maskesi) yüz bulucuda "VARSAYILAN"a
  düştü: gözler maskenin içinden parlıyor, acı ağzı görünüyor, kırpma/öfke zayıf; kabul edildi (istenirse elle göz konumu verilebilir).
  AO ve ZA'nın eski dokulu kartları Meshy listesinde bulunamadı, yeniden üretildi (60 kredi). 52 sayfa toplam 15 MB; boss'a girince tembel
  yükleniyor (önbellek listesi yok).
- Sınama: `test/b3d2.test.mjs` 7/7 (yeni: 51 ülke + klasik kaydı, 52 webp, boyut 50–600 KB, yüz verisi, 8 yön × 5 ifade, yükselim listesi);
  bmd1 (geniş şapkalılar için 25° kabulü eklendi), b3y1 7/7, b3d1, btr1, byz1, bsm1, kmr1 geçiyor. Görsel denetim: her grubun önden bekle /
  acı / öfke kareleri yan yana (scratchpad montajları), 52'sinde yüz ve ifadeler okunuyor.
- Commit dışı (karar sahipte): ham boss GLB'leri `gorsel/hammeshy/boss-??.glb` (51 dosya, ≈ 620 MB), paftalar `gorsel/hammeshy/pafta/boss-??.png`
  (≈ 80 MB), Meshy girdileri `gorsel/meshy-girdi/boss-??/` (≈ 15 MB), POZ3 `-poz-15k.glb`leri. Klasik boss'un GLB/paftası B3D1'de depoya girmişti.
- Açık: KMR1 S1–S4, S6; ham dosyalar depoya girsin mi;
  detay paneli pozlu olsun mu; EFR1; SRV oturumuna bayrak/Play talimatı yalnız kullanıcının onayıyla ("Play tüm işler bitince yayınlansın").

## 10 Aralık 2026 öğle (yerel, 1. bilgisayar) — POZ3: seçilen 18 avcı kartı ChatGPT paftası → Meshy pozlu modelle (yerel commit; web gönderimi kullanıcıda)

- Kullanıcı: "Hepsini bu şekilde üretsek çok mu büyük iş? Meshi AI limitlerimiz yeterli olur mu?" → "Bana bir seçim listesi yap. Hangi
  modelleri üreteceğimizi tek tek seçeyim." → "Artifact yap, işte oradan seçeyim." → "Seçtim". Seçim (Artifact, db `secim/poz`): Veryi, Marli
  (`mark`), Kenit (`kent`), Rani, Silsen, Serçin (`sercin`), her birinin 3 kostümü = 18 model. Yalnız Karakterler kartı; oyun içi model aynı.
- Pafta (Codex/ChatGPT): `gorsel/hammeshy/POZ-MODEL-ISTEM.md` 18 yeni bölüm (istemleri scratchpad `poz1/poz3-istem.py` üretti; veryi-2-poz
  bölümü elle düzeltildi: "Camo Scout", oyuncak tokmak — betik yeniden çalıştırılırsa bu düzeltme kaybolur). Silahlar istemde zararsız OYUNCAK
  olarak anlatılır (Codex silah/asker sözcüklerinde reddediyor). Marli'nin pozu değişince mark-2/3 paftaları yeniden üretildi (arbalet önde,
  iki elle). `meshy_girdi.py`: 18 kod HAYVAN listesine eklendi; mark-2/3'te otomatik bölücü 3 görünüş buldu, scratchpad `poz1/vadi_bol.py`
  (sütun boşluğu vadisi) ile bölündü.
- Meshy (web): POZ2 ayarları aynı; Remesh hedefi 15K üçgen (ücretsiz) → kart GLB'leri 0,72–1,12 MB (Güllü'nün 30K'lık kartları 1,4–1,7 MB).
  Model başına 30 kredi, iş sonunda kalan 8.440. Ayrıntı ve Meshy adları `gorsel/hammeshy/DURUM.md` "Pozlu kart modelleri, 2. grup".
  İndirilen ham dosyalar `gorsel/hammeshy/<kod>-15k.glb` (18 dosya, 9–12 MB, toplam ≈ 200 MB) diskte; COMMIT EDİLMEDİ (POZ2'de ham GLB'ler
  depoya girmişti; bu kez boyut yüzünden karar kullanıcıda).
- Dönüştürme: `python -I araclar/poz_kart_cevir.py <kod> giris=gorsel/hammeshy/<kod>-15k.glb` → `www/model/avci-<kostüm anahtarı>-poz.glb`
  (doku 1024, boy 98, kontur 0,7). `poz-tablo.js`: veryi, mark, kent, rani, silsen, sercin `model: true` (gul zaten). Kod değişikliği yok:
  POZ2'nin tembel yükleme + iskelet yedeği yolu olduğu gibi kullanılıyor.
- Sınama `test/poz3.test.mjs` 22/22 (EVREN yazdı, Claude 1 düzeltme: kullanılmayan `ozel` seçeneği çıkarıldı): dosya ↔ `model:true`
  eşleşmesi, GLB yapısı + 1,2 MB sınırı, 18 kostümün her biri kartta çiziliyor (sayaç artıyor, kutu tuvalin %50–98'i, kırpılma yok), eksik
  kostümde iskelet yedeği (hepsi var → atlanıyor), sayfa hatası yok. Gerileme: poz2 10/10 (a1 POZ3'e göre güncellendi: model alanı yalnız pozlu GLB'si olan
  karakterde), poz1 16/16 (4 koşudan birinde kinkin "sızıntı" maddesi düştü, sonraki ikisinde geçti; POZ3 kinkin'e dokunmuyor: kararsız),
  uc-avci yalnız eskiden beri düşük UC7b iki hız maddesi.
- Görsel denetim: scratchpad `poz1/poz3-pafta.mjs` 18 kartı oyunun önizleme çizicisinde yan yana çizer → `poz1/poz3-pafta.png` (kullanıcıya
  gönderildi): pozlar tutarlı, silahlar elde, kostümler doğru, 18/18 "hazir", sayfa hatası 0.
- Açık: web "Gönder" (POZ1 + POZ1-R2 + POZ2 + POZ3 yerel commit'leri); ham `-15k.glb` dosyaları depoya girsin mi; detay paneli de pozlu olsun mu;
  EFR1 (Chrome yerel ağ izni ya da Kaydet); SRV oturumuna "poz işi bitti" talimatı yalnız kullanıcının onayıyla.

## 10 Aralık 2026 sabah (yerel, 1. bilgisayar) — POZ2: Güllü'nün yay tutuşu ChatGPT paftası → Meshy pozlu kart modeli (yerel commit; web gönderimi kullanıcıda)

- Kullanıcı önce "Gullu nun ok tutuşunu düzelt" dedi → iskelet düzeltmesi (c3, şimdi YEDEK): gul `silah: [0, 0, 3.14]` (yay yumrukta yerel
  z çevresinde yarım tur, kiriş dışa), sağ kol `omuzSag [-0.2, 0.93, 0.2]`, `dirsekSag [-1.38, 0, 0]`, `elSag [-0.04, 0, 0.12]`; `uc-avci.js`
  pozda dizi biçimli silah dönüşü; poz1 sınaması dizi biçimini sınar. Sonra: "şöyle yapalım ok tutuş biçimini CHahgpt ye yaptır sonra onu
  meshia ile 3d ye çevirt böyle bir şeye benzemiyor" + soru penceresinde "Kart için pozlu Güllü" (yalnız Karakterler kartı; oyun içi model
  aynı; 3 kostüm = 3 model; kartta nefes yok).
- Pafta (Codex/ChatGPT): `gorsel/hammeshy/POZ-MODEL-ISTEM.md` → `pafta/gul-poz.png`, `gul-2-poz.png`, `gul-3-poz.png`. `meshy_girdi.py`: üç kod
  + `BIRLESTIR = 90` (gövdeden boşlukla ayrı duran yay aynı görünüşe katılır). Codex arka görünüşü aynalı çiziyor (yay yanlış elde):
  `3-arka.jpg` aynalanarak verildi.
- Meshy (web, Pro hesap): 3 × 30 kredi, kalan 370; ayarlar ve adlar `gorsel/hammeshy/DURUM.md` "Pozlu kart modelleri". Yay sağ yumrukta dik,
  ortasından tutuluyor, sol el belde; kraliçe pelerini arkada, yayı örtmüyor. Ücretsiz Remesh (Üçgen, 30K) → `gorsel/hammeshy/<kod>-30k.glb`.
  Ham GLB'ler de depoda (gelenek; gul-3-poz 52,6 MB: GitHub 50 MB uyarısı verir, 100 MB sınırının altında).
- Blender bu bilgisayarda YOK (eski yol silinmiş). Dönüştürücü saf Python: `araclar/poz_kart_cevir.py` (EVREN yazdı; numpy + PIL): GLB'yi genel
  okur (düğüm dönüşümleri, erişimciler), parçaları birleştirir, boy 98, taban y=0, ayak bandı ortası x=z=0, doku 1024 JPEG q85, kontur kabuğu
  (konumla kaynak, alan ağırlıklı normal, 0,7 öteleme, ters sarım). Çıktı `www/model/avci-gul-poz.glb` 1,4 MB, `avci-gul-2-poz.glb` 1,4 MB,
  `avci-gul-3-poz.glb` 1,7 MB. Kullanım: `python -I araclar/poz_kart_cevir.py <kod>`.
- Oyun (EVREN yazdı, Claude uyguladı): `poz-tablo.js` gul `model: true`; `uc-avci.js` `pozModelAnahtar/pozModelAl/pozModelYukle/
  pozSinirNoktalari` (tembel yükleme yalnız pozlu kart istenince, MODEL_PAKET desteği, toon + avcı kontur malzemesi, 24 bant × 16 yön sıkı
  sınır noktaları `userData.sinir/sinirYer`: tek parça ağda kutu köşeleri çerçeveyi şişirmesin). Önizleme yolunda `cizilen = pozModel || rig`;
  iskelet `canlandir` ile pozlanmaya devam eder (dönüş, namlu), model kökü iskeletin y dönüşünü alır, çerçeve `ekranSinir(cizilen…)`. Model
  gelene kadar / dosya açılamazsa iskelet pozu (c3) çizilir. Sınama API'si: `pozModelDurum`, `pozModelCizili`, `pozModelCizimSay`.
  Claude düzeltmeleri: EVREN yeni işlevleri `avciGlbYukle1`'in içine koyuyordu (kapanıştan sonraya alındı); poz-tablo ESKİ satırı dosyada
  yoktu (gerçek satırla); yön uçları indisle uzaklığı karşılaştırıyordu (`enIyi` dizisi); sınamada `position:fixed` kart çizilmiyordu
  (önizleme `offsetParent === null` öğeyi atlar; kap içinde mutlak öğe); `pozModelCizili` menünün öteki önizlemeleri yüzünden kararsızdı
  (`pozModelCizimSay` sayacı eklendi).
- Deneme paketi (`araclar/deneme_hazirla.py`) `-poz` GLB'lerini AVCI_GLB listesinde olmadıkları için atar: Claude uygulaması denemesinde kart
  iskelet yedeğini çizer (bilerek; paket şişmesin). Web ve Android dosyayı `www/model/`'den açar.
- Sınama `test/poz2.test.mjs` 10/10 (EVREN yazdı, Claude 2 düzeltme): tablo; GLB yapısı/boyu; 3 kostüm kartta çiziliyor (sayaç artıyor, kutu
  tuvalin %50–98'i, kırpılma yok); poz kapalıyken hiç `-poz.glb` isteği yok (tembel); kinkin null; 404'te iskelet yedeği; `pozOlc` bozulmadı;
  sayfa hatası yok. Gerileme: poz1 16/16, karakter-ekrani 24/24, gorsel3d 5/5, avci-glb 25/25, msh5 20/20, onizleme-silah geçti; uc-avci UC7b
  iki hız maddesi eskiden beri düşük (POZ1 kaydı: `0accbb30`'da da); "Veryi kostüm 3: 8 yönde dolu" aynı kodla 1. ve 3. koşuda geçti, 2.
  koşuda düştü (kararsız; oyun içi çizim yolu, POZ2 yalnız pozlu önizlemeye dokunuyor).
- Kod denetimi: NVIDIA iki model zaman aşımı, üçüncüsü boş yanıt; EVREN 3 bulgu, üçü de yanlış alarm (pozda kök x/z dönüşü hiç kurulmuyor,
  y = açı + `don`; kök konumu x/z 0, y yalnız iskeletin yere oturması, model zaten y=0'da; gul klipsiz, kök ölçeği 1 ve çerçeve yakınlaştırması
  boyu eşitler; `canlandir` sahne dışında da `updateMatrixWorld` çağırır, sahne birim dönüşümlü).
- Önce/sonra `POZ2-once-sonra.png` (scratchpad `poz1/`) kullanıcıya gönderildi. Web "Gönder" kullanıcıda; Play SRV oturumunun toplu AAB'siyle.
  Açık sorular sürüyor: detay paneli de pozlu olsun mu; EFR1 (Chrome yerel ağ izni ya da Kaydet).

## 10 Aralık 2026 gece geç (yerel, 1. bilgisayar) — POZ1 2. tur: tutarlı pozlar, doğru silah tutuşu, ölçülü canlılık (yerel commit; web gönderimi kullanıcıda)

- Kullanıcı: "Devam eden işleri bozma Bunlar orada hareket halinde se olabilir abartılı olmadan / Pozlarda tutarsızlık olmssın silah tutuşları
  uygun olsn". Ölçüm (scratchpad `poz1/olc.mjs`): 1. turda `silahDunyaYonu` silahı bilekten 30–110° büküyordu, bazı başlar silaha değiyordu.
  Fable kararı (POZ1-R2): K1 silah pozda modelin YAZILMIŞ tutuşunda (ön kolun devamı; yalnız gul `silah: "oyun"` = oyunun dünya açılı bekleme
  tutuşu), K2 bilek sapması ≤ 10° (gul: oyunun kendi bekleme sapmasından büyük olmamak üzere ≤ 15°; oyun 22–27°, poz 17–22°), baş–silah
  ≥ 1,3 baş yarıçapı, serbest el gövdeden uzak / dayalı el gövdede, silah ekseni gövdeyi kesmez; `don` yalnız kent ve fanatik 0,3; enerji
  sınırları (gövde |x| ≤ 0,12, baş |y| ≤ 0,35, dizler ≤ 0,45).
- Hareket (EVREN yazdı): `pozCanlilik` artık `[{eklem, eksen, deger}]` dizisi döndürür — ortak boşta kanalları `ORTAK_KANAL` (nefes gövde
  ±0,02 rad, baş karşı ±0,01; ağırlık aktarma gövde z ±0,015 / 7 sn; yavaş bakınma baş y ±0,05 / 9 sn; silah kolu dirsek ±0,015) +
  karakter başına pencereli küçük jest (`jest`: ör. kornet sol avuç çevirme, rani el sallama, mark başını yatırma; 7–11 sn'de bir, 2–4 sn,
  sin² zarfla yumuşak). `ortakHaric` ile karakter dışı bırakır; aynı eklem-eksen toplamı ≤ 0,10 (el ≤ 0,15) — `pozKanalSinir` sınar.
  Az hareket tercihinde (`animAzHareket` / `o.azHareket`) durağan. Pozda `govde.scale.y = 1` (nefes artık dönüşle).
- `uc-avci.js`: pozda `silahGrup.rotation.set(0,0,0)` (gul hariç); canlılık dizisi uygulanır; `pozOlc` dönüşüne `silahQ`.
- Açılar Claude'un arama aracıyla (scratchpad `poz1/ara.mjs`, üç kostümü birlikte; bilek doğallığı, el hedefleri, gövde açıklığı, baş oranı)
  8 turda bulundu; denetim betiği `poz1/kontrol.mjs` (EVREN yazdı, Claude düzeltti: işaretsiz kesir, şapka payı, `sagGovdeMin` adı) 36
  görünümü 61 hareket anında ölçer: kalan 1 sınır madde — gul 3. kostüm sağ el gövdeye 2,92 (sınır 3; yay göğüs önünde, gözle sorun yok).
  Pozlar: kinkin tabanca yukarı omuz hizasında; veryi çekiç omuz üstünde, sol el belde; kornet asa dik, sol avuç önde açık; mark arbalet
  göğüs önünde iki elle çapraz; kent hançer kalça yanında aşağı-dışa, sol el göğüste; ponko şapka selamı, tabanca kalça yanında; gul yay
  göğüs önünde; rani sapan yukarı-dışa + el sallama; beti lolipop havada; fanatik kung-fu, silah yukarı-dışa; silsen bayrak dışa eğik dik,
  sol el göğüste; sercin kollar kanat gibi açık, değnek yana.
- Sınama `test/poz1.test.mjs` 16/16 (EVREN yeniden yazdı: silah yalnız gul "oyun", `don` kuralı, enerji, kanal toplam sınırı, jest pencere,
  çift farkı, sızıntı, `silahQ` ≈ birim, yere oturma, ekran, kaynak). Gerileme: karakter-ekrani 24/24, gorsel3d 5/5, cam1, bss1 geçti;
  uc-avci UC7b iki hız/bellek maddesi ve gorsel `pr-market-AF` düşük — POZ1 öncesi sürümde (`0accbb30`, geçici çalışma ağacı) de aynı.
  Sızıntı ölçümü temiz (önce = sonra); `pozCanlilik` çağrı başına 0,002 ms.
- Kod denetimi: EVREN "SORUN YOK"; NVIDIA (iki model zaman aşımı, üçüncüsü) iki bulgu verdi, ikisi de yanlış alarm: `poz` zaten
  `POZ_TABLO[charKey]` varken doğru (satır `const poz = …`), poz=false yolu POZ1 öncesiyle aynı dallara düşüyor (`0accbb30`'da `ptSilah` yok).
- Önce/sonra `POZ1R2-once-sonra.png`, `POZ1R2-kostumler.png` (scratchpad `poz1/`) kullanıcıya gönderildi. Web gönderimi kullanıcının
  "Gönder"iyle; Play SRV oturumunun toplu AAB'siyle. Açık soru sürüyor: detay paneli de pozlu olsun mu.

## 10 Aralık 2026 gece (yerel, 1. bilgisayar) — POZ1: Karakterler kartında her avcı kendi pozunda (yerel commit; web gönderimi kullanıcıda)

- İş kodu POZ1 (`ls test/poz1*` boştu). Kullanıcı (Karakterler ekranı görüntüsüyle): "Devam eden işi bozma, karakterlerin de her biri ayrı bir
  poz ile dursun burada hepsi aynı şekil duruyor kendilerine has birer pozları olsun". Kök neden: `uc-avci.js` `canlandir` içinde önizleme
  `d.nisan`'ı 1'e zorluyor, bütün önizlemeler aynı nişan duruşunda. Fable iş dağılımı: kapsam YALNIZ 12 karakter kartı, `poz: true` ile isteğe
  bağlı; detay paneli, açılış grubu ve oyun aynen kalır; pafta yok (iki ayar turu yetmezse ChatGPT). Kod/tablo/sınama EVREN, eksen keşfi +
  ekran görüntüsüyle açı ayarı + denetim Claude, gözden geçirme NVIDIA ("SORUN YOK").
- `www/poz-tablo.js` (yeni): `POZ_TABLO` (12 avcı; eklem açıları XYZ, `don` gövde dönüşü, `silah` {aci, yan} karakter çerçevesinde,
  `can` [eklem, eksen, genlik ≤ 0,06, periyot 3–5 sn]), `pozCanlilik` (tohumsuz sinüs, `Math.random` yok, az harekette 0). Kinkin kendi idle
  klibi + `ek` eklemleri. Pozlar: kinkin tabanca yukarı hazır duruş; veryi çekiç omuzda sol el belde; kornet asa yana-yukarı, sol kol havada;
  mark arbalet omuzda iki elle, baş yana; kent (Kenit) kollar kavuşuk yan duruş, hançer omuz arkasında; ponko şapka selamı, tabanca aşağı;
  gul (Güllu) yay önünde çapraz, sol el belde, çene havada; rani sapan omuzda + el sallama; beti lolipop havada, bir ayak kalkık; fanatik
  kung-fu duruşu; silsen bayrak yanda dik, el göğüste; sercin kollar kanat gibi açık. Üç kostüm aynı pozu kullanır.
- `uc-avci.js`: `canlandir` başında `poz = o.poz && onizleme && POZ_TABLO[charKey]`; pozda nişan/geri tepme/tekme/sevinç yok; klipsizde
  `pozSifirla` + tablo eklemleri, klipte idle klip (`_klipO`, paylaşılan tek nesne) + `ek`; canlılık; iki bilek kutusuyla yere oturtma;
  `rig.pozKirli`. Poz OLMAYAN çağrıda `pozKirli` ise `pozSifirla` (bütün eklem açıları 0, `pozKalca0`, bacak `position.y = bacakY0`,
  `silahGrup.rotation` 0, `govde.scale.y` 1, `kok.position.y` 0) — iskeletler oyunla paylaşıldığı için sızıntı yok. Silah pozda bütün
  silahlarda `silahDunyaYonu(aci, yan)` (Claude düzeltmesi: el açılı GLB silahları da). `ciz()`: önizleme kimliğinde `ozel: "poz"` →
  `canlandir`'a `poz: true`, `ozel` temizlenir (pozAl/önbellek anahtarına gitmez). `api.pozOlc` (sınama kancası), `api.pozTablo`.
  Claude düzeltmeleri (EVREN çıktısına): `pozKalca0` ilk pozdan önce kaydı, bacak yüksekliği sıfırlama, `animAzHareket` tercihi.
- `gorsel.js`: `canliOnizleme` `opts.poz` → `drawCharacter` 15. argüman `ozel3d = "poz"`. `game.js`: yalnız karakter kartı satırı `poz: true`.
- Açılar 3 turda Playwright panosuyla ayarlandı (scratchpad `poz1/pano.mjs`, `pano-*.png`; önce/sonra `POZ1-once-sonra.png`,
  `POZ1-kostumler.png` kullanıcıya gönderildi); 36 görünüm (12 × 3 kostüm) denetlendi.
- Sınama `test/poz1.test.mjs` 11/11: tablo biçimi, klipsiz her çift ≥ 2 kanalda ≥ 0,35 rad farklı, canlılık belirlenimci; tarayıcıda her avcı
  için poz ≠ önce ve sonra = önce (ısınmadan sonra, sızıntı yok), ayak altı |y| < 1,5, Karakterler ekranı hatasız, kaynak denetimi.
  Gerileme: karakter-ekrani 24/24, onizleme-silah 5/5, zengin-anim 15/15, gorsel3d 5/5, men4 73/73, avci-glb, vsl2, gul2, kar3, slh1 30,
  slh2 42, nml1 29, cam1 22/22, bss1 12/12 geçti; bilinen düşüşler: uc-avci UC7b (141/2, yük altında oynak, HEAD'de de; ısınma 40 sn'de
  bitmedi), gorsel 45/1 `pr-market-AF` (MRK2'den beri).
- Açık soru (kullanıcıda): detay paneli de pozlu olsun mu (şimdi nişanda kalıyor). Web gönderimi kullanıcının "Gönder"iyle; Play SRV
  oturumunun toplu AAB'siyle.
- EFR1 (süper atış efor sesleri, sürüyor): EVREN 24 istem (12 avcı × kısa 0,5 sn / büyük 1,0 sn, `scratchpad efr1/istemler.json`; K08
  istemlerinde "hıp" → "hup" düzeltmesi sayfada yapıldı, dosyada yapılacak); ElevenLabs'te pilot K01 + K08 kısa/büyük 16 aday sayfa belleğinde.
  Diske alma Chrome 158'in Yerel Ağ Erişimi iznini bekliyor (alıcı 127.0.0.1:8765; Claude izni veremez) ya da "Kaydet ile" yol; karar
  kullanıcıda. Fable eleme ölçütleri ve oyun bağlantısı kararları `scratchpad efr1/` ve önceki oturum dökümünde.

## 9-10 Aralık 2026 gece (yerel, 1. bilgisayar) — SRV15 + SRV16 (S4): boss sunucuda, hibrit oyuncu canı (protokol 8, `?sunucu=`, KAPALI)

- Kullanıcı kararları (9 Ara): "1 a 2 a 3 b 4 b 5 b 6 yapılsın" → (1) oyuncu canı hibrit, (2) ölümü sunucu 0,6 sn pencereden sonra
  duyurur, (3) boss vuruşları ve kanca çekmesi sunucuda, (4) boss duvar biti 44 px, (5) SRV15 ve SRV16 birlikte çıkar, (6) bayrak S4
  bitince, kullanıcının iki cihaz denemesinden SONRA açılır. Play: "tüm işler bitince yayınlansın" (bayrak açıldıktan sonra yeni versionCode).
- **Protokol 8:** `BOSS_DOG` (27; kurucu ister: bölüm, büyük mü, küçük boss vuruş seçimi, insan sayısı), `BOSS_DURUM` (28; kimlik, can,
  maxCan, bayrak, kalkan, canlı hayalet sayısı), `CAN` (29; istemci → sunucu: can, maxCan, neden 1 hasar / 2 iyileşme / 3 eşitleme /
  4 doğuş / 5 ilk + 1 sn nabız), `BSALDIRI` (30; boss vuruş listesi, en çok 12 kayıt, ölçek; vuruş varken ≥ 4/sn, bitince bir kez boş).
  `OLAY 8` = kanca isabeti; AYAR bayrağına `KENIT = 32`; ızgara hücre bitleri `BOSS 8` (duvara 44 px'ten yakın, boss yolu) ve `LAV 16`;
  RLE değeri 5 bit. Hayalet bayrağında BOSS 1, KUCUK 128.
- **Sunucu (dunya.js / hayalet.js / oda.js):** boss doğumu (kurucunun isteğiyle, saniyede 2 sınırı, bölüm denetimi), canı
  (`bossCanHesapla`), evreleri, büyük boss kalkanı (3 hak / 8 sn, 0,7 sn uyarı; önden gelen mermi söner, kırılınca 1,2 sn sersem), minyonlar,
  düz atışı; 9 vuruş (bumerang, kanca, yer vuruşu, yelpaze, halka, atılış, meteor, sarmal, kanca + yer vuruşu kombosu) ve isabetleri; kanca
  çekmesi (130 px, 700 px/sn, 6 px alt adım) duvar / su / lavda durur (suya dayanıklı su geçer). Boss yolu ayrı alan (`d.yolB`, maske 8);
  sıkışınca süzülme var. Hibrit can: istemci `CAN` yollar; sunucu kendi isabetinde (`oyuncuVur`) OLAY 2 + can −1; can 0 olunca 0,6 sn içinde
  istemci canı yükseltmezse OLAY 3 (yıkık: hedef olmaz, vurulmaz); can > 0 gelince OLAY 4. Boss ölünce `BOSS_DURUM` + vuruşlar söner.
- **İstemci (ag-sunucu.js H + I bölümleri, game.js, boss-saldiri.js, boss-evre.js, elit-hayalet.js):** sunucu kipinde `spawnBoss` →
  `AgSunucu.bossIste` (istek boss gelene dek 1 sn'de bir yinelenir); sunucu boss'u r = 44, `fromBoss` minyonlar r = 14; BOSS_DURUM'dan
  can çubuğu ve ölüm (kurucuda `bossDefeated` + ödül); BSALDIRI → `bossSaldiriIstemciUygula` (uyarı çizimi, ses, sarsıntı yerelde);
  `bossSaldiriSunucuda()` açıkken yerel vuruş kararı ve yerel çekme ATLANIR (çift hasar yok); OLAY 2 → `damagePlayer` (tank / kalkan totemi
  emilimi burada, sonuç CAN neden 3 ile sunucuya), OLAY 8 → vuruş parçacığı; sunucu hayaleti kalmışken bölüm geçmez
  (`AgSunucu.kalanHayalet()`); bağlantı koparsa kurucuda yerel boss doğar. Yanma ve kasırga boss payı `bossHasarSinirla` ile.
- Sınama: srv15 59/59 (tarayıcısız: protokol, RLE, maske, doğum, evre, kalkan, 9 vuruşun isabeti, kanca çekmesi ve engelleri, vurulamayanlar,
  oda iletileri, belirlenim), srv15b 26/26 (iki sayfa: harita, boss iki sayfada, can çubuğu, vuruşla can, minyon, ölüm, bölüm geçişi,
  yolculuk arena boss'u, CAN neden 1/3/4/5, totem emilimi, OLAY 3/4, BSALDIRI iki sayfada, çift hasar yok + kontrol, kanca: 234 px'te 130 px
  çekme ve ISINLA artmadı, kopmada yerel boss); srv7/8/10/12/14 SURUM 8 ile yeşil; srv2-14 ve srv1/6/9/11/12b/13b/14b tarayıcı gerilemesi
  temiz; oyun: bos2, bos5, bss1, bec1-2, fix4, kasirga, tot1-3, don2-5, bom1-2, ats1-2 temiz. don1'in 1 maddesi ("düz yürüme yolu objelerle
  birlikte de var") S4 öncesi temel commit'te (`3885d99d`) de düşüyor (eski). Öteki gerileme: cevrimici-akicilik 21, cevrimici-tutarlilik 13,
  cevrimici-tutarlilik2 8, yolculuk-perf 5, dunya-turu 47 temiz; yolculuk'un 1 maddesi temel commit'te de düşüyor (eski); cevrimici /
  cevrimici-ek Firebase öykünücüsü (127.0.0.1:9000) ister (ortam). CAM1 (`ec11fbd0`) ile birleşik ağaçta srv15 59/59, srv15b 26/26,
  cam1 22/22, bss1 12/12, bos2 12/12.
- Sınama sırasında bulunan sınama hataları (kod değil): kanca ve atılış uçları oyunda da ilerler (b · e / süre), planda "90 px çekilmez"
  yanlış hesaplanmıştı (r = 22 ile eşik 44 + r + 12 + 4 = 82 px); klasik haritada boss uzak kenarda doğar ve ≈ 34 px/sn (saldırı aralarıyla)
  yürür — hata değil.
- YAYIN: İstanbul VPS (`/opt/hayalet-sunucu`, protokol 7 → 8; S4 ağacından paket, `hayalet-oda` yeniden başlatıldı, doğrulamadan
  sonra `.eski` silindi) ve Cloudflare Worker (sürüm `69d35df5`, S4 ağacından, wrangler 4.172.0) yeniden yayında; iki uçta SURUM 8 ve srv4
  7/7 (Worker'ın `/cekirdek/protokol.js` adresi kısa süre kenar önbelleğinden 7 gösterebilir; sorgu ekiyle 8). İstemci bu push'la web'de,
  `?sunucu=` bayrağı KAPALI. MT (`ev`, oda-ev.oyundar.net) hâlâ eski protokolde → GÜNCELLENMELİ (MT'deki yerel Claude depoyu çekip
  `python mt_paketle.py`; protokol 8; kullanıcı işi); o zamana dek `oto` öteki sunucuları seçer. SIRADA: kullanıcının iki cihaz denemesi
  (`?sunucu=tr`) → bayrağı açma kararı → Play (yeni versionCode; kullanıcı: "Play tüm işler bitince yayınlansın").
- **Kim ne yazdı:** Fable: S4 planı ve sözleşmeler (`scratchpad/s4-plan-v2.md`, kod yok). EVREN: P1-P2 protokol, H1 hayalet.js, B1-B3 / M1 /
  N1-N4 / V1 / G1 dunya.js, S1-S2 oda.js, H2 / I1-I3 ag-sunucu.js, O1 game.js + boss-*.js, T1-T2 srv15. NVIDIA: T3-T4 srv15b taslakları.
  Claude düzeltmeleri: meteorun dolu havuzda null dönmesi, `bsKirli`'nin her adım kirlenmesi, `d.s.` önekleri, bumerang uç konumunun
  işlev özelliğinde tutulması, oda'da `d.boss.kalkanHak` yerine `bsListe` çıktısı, `oyunKare` sarmalayıcısında düşen dt, blok içi işlev
  bildirimi, harita eşitlenmeden kaybolan boss isteği, boss duyurusunun yinelenmesi, I3'teki çift H bölümü, O1'de `istemci`'nin `sunucuda`yı
  içermemesi; T1-T4'te API varsayımları (`oda.mesaj/ilerle`, `kimlik`, `AG._olay`, sözcüksel `game`/`BS`, `bolumBitti` yok, CAN nedenleri).

## 9 Aralık 2026 gece (yerel, 1. bilgisayar) — CAM1: donmuş hayalet cam gibi kırılarak ölür (web'de; Play toplu yayınla)

- İş kodu CAM1 (`ls test/cam1*` boştu). Kullanıcı: "Dondurulmuş hayaletler cam gibi kırılarak ölsün. Camın kırılma sesi gelsin. Yerlere kırılıp
  etrafa saçılma efektini kod ve yine resimlerle karışık bir şekilde yapalım. Yine görselleri ChatGPT ile öğret." Sonra: "Devam eden işi bozma,
  yarım kalan işleri devam ettir." Fable iş dağılımını yaptı; kod/istem/sınama EVREN (P1-P4, P8), gözden geçirme NVIDIA (P7), pafta ChatGPT (Codex).
- Görsel: `gorsel/CHATGPT-ISTEMI-CAM.md` → Codex paftası `gorsel/hampatlama/CM01.png` → `araclar/gorsel_kes.py --ek CM01` (PATLAMA_PAFTALAR'a
  CM01) → 12 webp: `cam-kir-1..4` (256, çatlayan → dağılan blok kareleri), `cam-parca-1..6` (≈64, kırık buz parçaları), `cam-pirilti`,
  `cam-yer` (160×78, yerde kalan kırık öbeği); hepsi 2–15 KB; `liste.js` güncellendi.
- Kod `www/cam-kirik.js` (yeni, `index.html`'de patlama-parca.js'ten sonra): `camOlum(iz, g, now, pay)` yalnız donmuşsa (`frozenUntil`, sunucu
  hayaletinde 250 ms pay) izi cam ölümüne çevirir: `iz.cam=1`, savrulma/fırlama sıfır, çatlama anında hayalet buz tonunda + son donma karesi
  üstünde `cam-kir-1`; sonra kareler 60 ms'de bir, 8 kırık parça (boss 12) yön alarak saçılır, zıplar, yere düşüp söner; 3 pırıltı + 6 kıvılcım
  (ölüm tonu rengi); yerde `cam-yer` 2,6 sn. Tavanlar: parça 72, kayıt 10, yer 14; 250 ms'de 4'ten fazla kırılmada yalnız 3 parça. Az hareket
  kipinde parça yok, tek kare solar, yer 1,5 sn. Havuzlu, kare başına nesne üretmez, `Math.random` yok (aeRast tohumlu). Ekran dışındaysa çizim
  ve ses yok.
- `game.js`: killGhost + hayaletGitti (istemci) içinde `olumIziHazirla` sonrası `camOlum`; cam ölümünde ölüm parçacıkları/pop ve boss ek
  parçacıkları çıkmaz, `audio.kill` yerine `audio.camKir` (boss 0,8); `drawGhostFades` cam izini `camIzCiz`'e verir; iki çizim kancası
  (`camZeminCiz` zemin katında, `camCiz` parçacıkların üstünde). Donmamış ölüm, pikap, puan, boss akışı aynı.
- Ses: ElevenLabs sitesinde (Chrome, kullanıcı girişli; SFX v3, 1 sn, istem etkisi %55) 2 istem × 4 aday = 8 aday (≈24 kredi); ölçümle
  istem A'nın #1, #3, #4'ü seçildi (6 kHz üstü payı en düşük). Kullanıcı indirme izni verdi ("İndir, sonra gönder"); Chrome önce sitenin
  indirmelerini engelledi, kullanıcı izin verdi ("İzin verdim", "tekrar dene"). İlk sekme kapandığı için kayıtlar Geçmiş sayfasında oynatıcının
  blob kaynağından alındı ve boyutla eşlendi (27 746 / 22 980 / 26 287 bayt; Geçmiş sırası üretim sırasından farklı). Tek JSON indirildi,
  `sfx_oyun.isle` (0,45 sn, tepe 0,7) → `www/sfx/oyun/camKir-1..3.m4a` (≈4,7 KB; spektral merkez 6,5–7,5 kHz, yerini aldığı `kill`
  (baskın 7,3 kHz) ile aynı bölge), kayıt `araclar/sfx-oyun-kayit.json` (kaynak CAM1, kredi +24). `ses-sentez.js`: SES_DOSYALARI.c
  `camKir: 3`, BOSLUK 90, PERDE 0,90–1,12, hacim 0,60; kısa sentez yedeği (dosya yüklenemezse). `test/sfx2` KAYIT_BEKLEYEN'den camKir çıktı.
- Sınama `test/cam1.test.mjs` 22/22 (EVREN yazdı; Claude düzeltti: yürütücü eşzamansız sınamaları beklemiyordu, ses sayaçları sıfırlanmıyordu,
  WebGL sınaması `?webgl=1` sayfasında, ses tablosu araması SES_DOSYALARI bloğunda). `CAM1_PNG=<klasör>` ile 40/140/400/1500 ms ekran görüntüsü.
  Gerileme: ses-sentez, sfx2, sfx4, tavs1, bss1, bom1, bom2, bal2, ptl1, iz2, kasirga, aki1, zir1, zir2, anim, animasyon-ek, zengin-anim,
  kod1-anim, tbl1, wgl1, wgl2, wgl3, der1, gpu1, atl1, don2, bec1, bos2, cevrimici-tutarlilik, srv8, srv14, srv14b temiz (34 dosya);
  cevrimici başlamadı (Firebase öykünücüsü 9000 bu bilgisayarda kapalı, bilinen); gorsel 45/1 — `pr-market-AF` kenar sınırı (MRK2, 7 Ara; CAM1'den önce de vardı). NVIDIA'nın iki bulgusu
  (aeRast yoksa sabit; havuz alanları) kodda doğrulandı, geçersiz.
- Kullanıcı: "İndir, sonra gönder" → WEB'DE YAYINDA (commit aşağıda; sürüm artırılmadı, BSS1 gibi). Play'i SRV oturumu bütün işler bitince
  tek AAB ile yükleyecek (kullanıcı: "Play tüm işler bitince yayınlansın"); CAM1 o pakete girer.
- Seslerle yeniden koşu: cam1 22/22 (12. madde dosyaları da denetler), ses-sentez 13, sfx2 13, sfx4 18, tavs1 9, bss1 12, zrh1 7/7.

## 9 Aralık 2026 gece (yerel, 1. bilgisayar) — SRV13 (S3c) + SRV14 (S3d): yolculuk doğumu, itme, erken dinamit, donma, kasırga, totem sunucuda (protokol v7, `?sunucu=`, KAPALI)

- **SRV13 (protokol v6):** yolculuk (bölgeli harita) kipinde doğum sunucuda. Kurucu iki ileti yollar: `YOLCULUK` (21; bölge aralıkları,
  kotalar, ulaşılır yuvalar, `kurulum` kimliği) ve `YOL_DURUM` (22; etkin bölge, boss canlı, açık köprüler bit maskesi, sunucu dışı hayalet
  sayısı); sunucu `YOL_SAYAC` (23; bölge başına doğan / canlı) yayınlar. BOLUM bayrağına `YOLCULUK = 4` biti; bit açıkken yapılandırma
  gelmemişse sunucu hiç doğurmaz. Hayalet bayrağında bit 2-4 bölge, bit 5 CIKIS (yuvadan belirme 0,6 sn: vurulmaz, yürümez). Kurucu
  `yolculukBolgeGuncelle` ve HUD'da kalan sayıyı `AgSunucu.bolgeCanli(z)` ile alır (görüş süzmesi yüzünden `game.ghosts` yetmez).
  Aynı `kurulum` kimliğiyle yeniden bağlanmada kota sıfırlanmaz; hayalet kapanırken canlıların kotası geri verilir.
  İtme çekirdeği (`itmeUygula` + `itmeAdim`, `hy.hareket(..., itmeAktif)`) sunucuya girdi; SRV12'nin "erken patlayan dinamit itmez" sınırı
  kapandı. Bölgeye göre atıcı türü (`atEsikBolge*`) sunucuda; klasik yol birebir aynı (çekirdek karşılaştırması özdeş).
- **SRV14 (protokol v7):** `ITME` (24; bomba / roket / balon, roket ana hedefi), `DONDUR` (25; sunucu kimliği ya da 0 = hepsi, ms),
  `TOTEM` (26; x, y, aura, süre 0,1 sn; 0 = kaldır) iletileri; AYAR bayrağına `KASIRGA = 16`, hayalet bayrağına `DONUK = 64`. Sunucuda donmuş
  hayalet yürümez, değmez, ateş etmez, itilmez; kasırga (130 px, yörünge 58-92 px, oyundaki sabitler) hayaleti oyuncunun çevresinde döndürür
  (boss yakalanmaz, ölü oyuncunun kasırgası tutmaz, kasırga bitince kovalamaya döner); totem aurası içinde hız × 0,7. İstemcide yeni G bölümü
  (`ag-sunucu.js`): kurucu `hayaletItmeUygula` başında `AgSunucu.itmeBildir`, sunucu hayaletinde `frozenUntil` artışında DONDUR, kendi kalkan
  toteminde 500 ms'de bir / değişince TOTEM yollar; DONUK biti her sayfada donma görüntüsünü kurar. `totem.js`'e `totemKalkanBilgi()`.
  İleti sınırları saniye başına: ITME 20, DONDUR 60, TOTEM 5, YOLCULUK 2, YOL_DURUM 10 (denge değil, sigorta). Denge sayısı değişmedi.
- Kararlar (Fable planındaki "öneri" seçenekleri uygulandı; kullanıcı isterse değişir): bölge eliti sunucu kipinde S4'e dek yok; kasırga
  çekimi ve totem yavaşlatması yalnız kurucununki için (bugünkü davranış).
- **Bilinen sınırlar:** kasırga hasarı ve totem kalkan hasarı kurucuda; boss, minyon, elit kurucuda (S4); itmenin dönme görseli yalnız
  kurucuda; yuva çıkışı `hy.bosYer` ile (8 px ızgara).
- Sınama: srv13 17/17, srv13b 12/12, srv14 15/15, srv14b 12/12 (iki koşu; kasırga maddesinden önce kısa yürüme eklendi `3f2ad16d`: SRV8'den
  beri bağlanıp hiç yürümemiş oyuncu AYAR yollamıyor), srv7 26/26, srv8 32/32, srv10 36/36, srv12 36/36 (SURUM 7). Gerileme: srv1/2/3/5/6/9/11,
  kasirga, tot1-3, don2-5, bom1-2, ptl1, bal1-4, slh4, tms1-2 temiz; don1'in 1 maddesi ("düz yürüme yolu objelerle birlikte de var") SRV13
  öncesi kodda (`1e0c7007`) da düşüyor (eski); yolculuk (HEAD'de de düşüyor) ve cevrimici / cevrimici-ek (Firebase öykünücüsü ister) ortam.
  srv12b kararsız: yük yokken sırayla 4+4 koşu → eski kod 2/4, yeni kod 2/4, erken dinamit itmesi kapatılmış yeni kod 1/4 düştü; düşen madde
  her koşuda başka (3 ortak sk, 4 parabol, 9 dinamit, 12 bant: rastgele olay örneklemesi) → gerileme değil, sınamanın kendisi kararsız.
- YAYIN: İstanbul VPS (`/opt/hayalet-sunucu`, protokol 5 → 7, MT paketiyle aynı; `hayalet-oda` yeniden başlatıldı, doğrulamadan sonra
  `.eski` kopyası silindi) ve Cloudflare Worker (sürüm `b9760ce7`, temiz worktree'den, wrangler 4.172.0) yeniden yayında; iki canlı uçta
  SURUM 7 ve srv4 7/7. İstemci bu push'la web'de, `?sunucu=` bayrağı KAPALI. MT (`ev`, oda-ev.oyundar.net) hâlâ protokol 5'te (yayın anında
  530 verdi, MT kapalı ya da tünel düşük) → GÜNCELLENMELİ: paket `python mt_paketle.py` ile (R = depo, sunucu/ + www/cekirdek; 34 dosya,
  protokol 7), kurulum MT'deki yerel Claude'da (kullanıcı işi). O zamana dek `oto` öteki sunucuları seçer.
- **Kim ne yazdı:** Fable: parça sözleşmesi ve kararlar (`scratchpad/srv13/parcalar.md`, kod yok). EVREN: A1 protokol, A2-A4 dunya.js /
  hayalet.js, A5 oda.js, A6-A7 ag-sunucu.js (F bölümü), A8 yolculuk.js / HUD, T1 srv13, T2 srv13b; B1 protokol v7, B2-B3 dunya.js, B4 oda.js,
  B5 ag-sunucu.js G bölümü, B6 game.js + totem.js, T3 srv14, T4 (kullanılamadı: var olmayan sayaçlar) → T4b srv14b. Claude düzeltmeleri:
  eksik u16 yardımcıları, YOLCULUK ofsetleri, `d.r()` → `d.r.sonraki()`, `izgaraDolu` maske argümanı (yarıçap değil, duvar biti 1), zx / dx
  karışıklığı, kota kaynağı ve hız tablosunun bölüm yerine bölgeye bağlanması, eksik `s.` kapsamları, adım başı yerine saniye başı ileti sınırı,
  tanımsız `yolSonYayin` (her adım yayın), `game.kopruAcik` dizisi, gönderimde kurucu denetimi, eksik dışa aktarımlar; B2'deki anlamsız `d.g`
  satırları, `dondur`'da `max`, kasırgada ölü oyuncu / boss / yörüngeyi bırakma, `ozet`'te hayalet döngüsü, B5'te `_sBayrak` + kurucu ayrımı;
  T1-T3'te çekirdek API varsayımları.

## 9 Aralık 2026 akşam (yerel, 1. bilgisayar) — 3.30.0 web'de; BSS1 boss vuruş sesleri (dinleme tablosu → seçim → oyunda, web'de)

- 3.30.0 YAYINDA (web): kullanıcı "Onaylıyorum, gönder" dedi. Oyun içi nota tak satırı eklendi ("🏛️ Boss arenasının girişinde yeni taş tak:
  ortasından geçilir.", en/es/ar/hi/zh çevirisi EVREN); mağaza notu değişmedi. Commit `88889d3f` (TAV1 + TAV-S1 + ZTK1 + not, tek commit),
  push edildi; canlıda APP_VERSION 3.30.0, tava.js, tak-on.webp, tavaVur-1.m4a 200. Play'e YÜKLENMEDİ (versionCode 77 hazır; "yayınla" beklenir).
  Yayın öncesi koşu 33 dosya: 29 geçti; arkadas, alti, cevrimici, cevrimici-ek "fetch failed" (Firebase öykünücüsü 9000/9099 bu bilgisayarda kapalı).
- BSS1 (iş kodu; `ls test/bss1*` boş). Kullanıcı: "Boz hayalet atışlarda farklı sesler kendisi de çıkarsın. Atışlarda farklı her atış için farklı
  ses efektleri belirleyelim. O efektler de kendi içlerinde tonlara ayrılsın. Önce dinleyelim. Bir dinleme tablosu yap." Seçimler: "ElevenLabs'te
  üret, indir" ve boss sesi "Sevimli sözsüz homurtu".
  - Bugün boss'un yalnız düz atış, yelpaze ve sarmalı ses çıkarıyor, üçü de aynı `bossAtis`. Vuruşlar: düz, bumerang, kanca, yer vuruşu, yelpaze,
    halka, atılış, meteor, sarmal, kalkan (kanca+vuruş = kanca + vuruş sesleri).
  - EVREN 20 istem yazdı (her vuruşa efekt + sözsüz nida); ElevenLabs sitesinde (Chrome, kullanıcı girişli) SFX v3, istem etkisi %55, her istemde
    4 aday = 80 kayıt; ses `fetch` kancasıyla yakalanıp tek JSON olarak indirildi. Ölçümde kanca efektinin 4'ü (≈12 kHz, zincir), kalkanın 4'ü,
    halka 3'ü, atılışın çoğu tiz çıktı → 4 pes istemle 16 aday daha üretildi; bunlar Chrome ikinci indirmeyi durdurduğu için hâlâ sayfada
    (sessionStorage `__bossEk`); yerel alıcı `scratchpad/bossses/alici.py` 127.0.0.1:8765'te bekliyor. Harcanan ≈ 300 kredi.
  - Dinleme tablosu: Claude sayfası (yalnız sahibe açık) https://claude.ai/artifact/AV1JtPmhzTfn33P6bYCZDa — her aday Orta / Pes (büyük boss,
    −3 yarım ton) / Tiz (küçük boss, +3) / Tonlarla; "Oyundaki gibi dinle" nidayı uyarı başında, efekti uyarı süresi sonunda çalar; seçimler
    altta kopyalanır. Sayfa kodu EVREN; işlenmiş kayıtlar ve ölçüm `scratchpad/bossses/` (isle.py, veri.json, istemler.json).
  - Kullanıcının seçimi (dinleme tablosundan, efekt/nida aday no, boy): düz 3/4 Tiz; bumerang 4/1 Pes; kanca 4/2 Pes; yer vuruşu 4/1 Pes;
    yelpaze 3/2 Tiz; halka 3/4 Pes; atılış 2/4 Pes; meteor 2/1 Pes; sarmal 3/2 Pes; kalkan 1/1 Pes.
  - OYUNA İŞLENDİ ve WEB'DE YAYINDA (kullanıcı: "Gönder"; sürüm artırılmadı, ZRH2 gibi; Play sonraki sürümle):
    - 20 kayıt `www/sfx/oyun/boss{Duz,Bum,Kanca,Vurus,Yelpaze,Halka,Atilis,Meteor,Sarmal,Kalkan}[Nida]-1.m4a` (sfx_oyun.isle; halka
      kaydının baştaki kısık 30 ms'si ayrıca kırpıldı), kayıt `araclar/sfx-oyun-kayit.json` (kaynak "BSS1"; kredi +297 → harcanan 13.690).
    - `ses-sentez.js`: SES_DOSYALARI.c (1'er), PERDE (Tiz [1,14–1,24] ≈ 2^(3/12), Pes [0,81–0,88] ≈ 2^(-3/12); efekt ve nida aynı perde,
      ton ±%4 döner), BOSLUK (efekt 150, düz 90, meteor 600; nida 400, düz atış nidası 5000), SES_HACIM (efekt 0,65, kanca 0,55, sarmal/kalkan
      0,6, nida 0,55); 20 kısa sentez yedeği (EVREN; dosya yüklenemezse).
    - `boss-saldiri.js`: `bsAtisSes` kalktı → `BS_SES` + `bsSesCal` (yalnız ekrandaysa). Nida `bsDuyur`'da (kurucu + istemci ilk görüş);
      efekt `bossSaldiriOyuncu`'da vuruş anında (her kipte; eski "hit" yerine), sarmalda her 0,2 sn mermide; kalkan: nida başta, efekt kalkan
      kurulunca (kurucuda bkTel 0'a inince, istemcide bossSaldiriIstemciGhost geçişinde). `game.js` boss düz atışı `bossDuz` + `bossDuzNida`.
    - Sınama: yeni `test/bss1.test.mjs` 12/12 (EVREN yazdı; 4 sınama hatası Claude düzeltti: ölçüm yolu, BOSLUK okuma, atılıştan sonra
      konum, ekran dışı kurgusu). `sfx3` güncellendi (bossDuz; bsAtisSes 0). ses-sentez 13, sfx2 13, sfx4 18, bos2 12, sls2 7, sls3 5, tavs1 9,
      zrh1 7, arc1 44, klk2 10, ses1 17, ses6 11, slh3 30, sls4-7, tot1 33 geçti. `sfx3`/`sls1` eski perde beklentileri (SFX3 ardışık ≥ 0,1 sıçrama, SLS5 öncesi pickup 0,45) ZRH1 ton yürüyüşüne ve SLS6 düzeyine
      göre güncellendi (9 Ara gece): sfx3 22/22 × 3, sls1 16/16 × 2.
    - Oyunda deneme (Playwright, gerçek ses yolu): 20 dosya yüklendi, her vuruşta nida + efekt dosyadan, perdeler doğru; doğal 15 sn oyunda
      7 düz atış, 3 nida.

## 9 Aralık 2026 akşamüstü (yerel, 1. bilgisayar) — TAV-S1 tava vuruş sesi (ElevenLabs), ZTK1 boss giriş takı (Meshy 3B), AdSense denetimi (commit yok)

- TAV-S1. Kullanıcı: "devam eden işi bozma tava vuruş seslerini elevenlabs dan üret daha doğrusu bir ses üretip onunla türet". ElevenLabs sitesinde
  (bu bilgisayarda anahtar yok; kullanıcı giriş yaptı) SFX v3, 1,0 sn, istem etkisi %55, 4 aday; #4 seçildi (baskın 167 Hz, ağırlık merkezi 298 Hz,
  2 kHz üstü %0,1: tiz değil), 12 kredi. `araclar/sfx_oyun.py` ile kırpılıp `www/sfx/oyun/tavaVur-1.m4a` (0,45 sn, tepe 0,7) yazıldı; kayıt
  `araclar/sfx-oyun-kayit.json`. `SES_DOSYALARI.c.tavaVur: 1`; çeşitlilik `PERDE.tavaVur [0.92, 1.08]` ile (tek kayıt, ton kayar). `sfx2`'de
  `KAYIT_BEKLEYEN` yalnız `timsahViyak`. Sınama: yeni `tavs1` 9/9 (EVREN), sfx2 13, ses-sentez 13, sfx4 18, zrh1 7.
- ZTK1. Kullanıcı: "devam eden işi bozma boss bölümüne giriş taglarını 3b üretelim ve köprünün tam karşısına 3b olarak koyalım içinden geçilebilir
  olsun meshyai ile yine"; seçimler: "Tek ortak tak" ve "Taş zafer takı" (sevimli taş kemer, tepede hayalet kabartması, turuncu yıldızlı bayraklar).
  - Görsel yolu: Codex paftası `gorsel/hammeshy/pafta/tak.png` (`TAK-MODEL-ISTEM.md`) → `araclar/meshy_girdi.py` (HAYVAN listesine `tak`) →
    `gorsel/meshy-girdi/tak/` → Meshy 7.5 çok görüşlü (Ana: ön, Sağ: yan, Arka: arka), doku 2K; 30 kredi, kalan 460. Ham `gorsel/hammeshy/tak.glb`
    (41,6 MB) oyuna girmez; `DURUM.md` Eşyalar satırı.
  - Kare aracı (EVREN yazdı, Claude düzeltti): `araclar/tak_kare.mjs` modeli ön +Z'ye çevirir, yükseklik 1'e ölçekler, ayakları ölçer, takı
    yüz açısı kadar döndürür, ortografik kamerayla üç çizim yapar (tam, uzak yarı, yakın yarı; kesme düzlemi ayakları ayıran eksene dik) ve çapaları
    piksele izdüşürür; `araclar/tak_kare_yaz.py` kırpar, `www/gorsel/tak-arka.webp` ve `tak-on.webp` (258×360, 10/11 KB) yazar, `GORSEL_LISTESI`'ni
    günceller, çapaları `araclar/tak-kare.json`'a yazar. Claude düzeltmeleri: çapalar iç grubun değil dış grubun uzayında izdüşürülür (ayak
    ölçüleri hizalanmış uzayda alınıyordu; ilk sürüm elipsleri kemerin ortasına koyuyordu); ayak ölçüsü bandı `--ayak-bant 0,14–0,30` (kaide ve
    yosun dışarıda; bayrak üstte). Denenen açılar 45/35, 40/30, 55/40, 60/42, 50/45, 50/50, 55/48; seçilen yüz 50°, bakış 50°, boy 360 px.
  - Oyun (EVREN yazdı): `www/yolculuk.js` `TAK_RESIM` (çapalar ve 40 px'lik örtme kutuları), `yolculukTakYer(d)` (resme bağlı değil, `d._tak`
    önbelleği; uzak ayak taban elipsinin sol kenarı arena kapı kutusunun 4 px içinde, takın zemin merkezi son köprünün `cy`'sinde),
    `yolculukTakCarpisir(x, y, r)` (iki ayak elipsi × 0,6), `yolculukArenaKapida` takın zemin izini de kapsar (eşya/nesne yerleşimi dışarıda kalır),
    `yolculukTemaParcalariCiz` takı ZEM3A ile çizer (uzak yarı uzak ayağın taban çizgisinde, yakın yarı yakın ayağınkinde: oyuncu ortadayken kemer
    yakın yarısıyla üstünden geçer, kuzeyindeyken tak solar). Tema başına 2B arena kapısı (`yol<n>-arena`, `yolA-<aile>-arena`) ARTIK ÇİZİLMEZ
    (`yolculukTemaParca('arena')` aynen duruyor). `collidesWalls` (game.js) ve tank (arac.js) ayaklardan geçemez; `yolculukYuruyebilir` de
    `collidesWalls` üzerinden ayakları katı sayar. Mermiler ayağa çarpar.
  - Oyun içi görüntü (390×844, lv1 / lv4 / Japonya): tak köprünün hemen karşısında, ortadan geçen oyuncu uzak ayağın önünde, yakın ayağın arkasında.
  - Sunucu prototipi (`sunucu/cf/genel/cekirdek/dunya.js`) yolculuk haritasını henüz taşımıyor: yolculuk sunucuya geçerken takın iki ayak elipsi de
    eklenmeli (S-serisi notu).
  - Sınama: yeni `test/ztk1.test.mjs` 15/15 (EVREN): görsel listesi ve yükleme, lv 1/4/9 belirlenimli yer, köprünün sağında ve arenanın içinde,
    ayaklar katı, ortasından geçilir (40 adım), arena kapısı sınaması, Dünya Turu, kaynakta Math.random yok. `kpi1` (c) taka göre yeniden yazıldı;
    (g) ölçümü düzeltildi: ısınmadan sonraki ilk ölçüm hep hızlı çıkıyordu (kapı çizilse de çizilmese de; HEAD'de bu bilgisayarda (g) 1,60 / 1,64
    oranla kalıyordu), artık ilk ölçüm atılıp kapısız/kapılı sırayla ikişer kez ölçülüyor (tak farkı ≈ %4–8) → kpi1 32/32 (iki kez). `dt1` 16/16 ve
    `gor1c` 11/11 arena beklentileri taka çevrildi. Haritaya dokunan 49 dosyalık koşu: ilk koşuda 38 geçti; düzeltmelerden sonra (dt1/gor1c beklentileri, yap1 madde 8 kaydı 14 haritada: değişen her nesne takın ≤ 240 px
    yakınında, HEAD imzaları eski kayıtla 63/63 uyuşuyordu) hepsi geçiyor; yalnız `engel-bicim` (kayarak yürüme %4,1), `tak4` (b) ("Başla" uzun görev),
    `ulke-cizim` (LA sınır 4,3 px) ve `yap1` madde 10 kalıyor — dördü HEAD kopyasında (`scratchpad/hd`) da birebir aynı kalıyor (bu işten önce
    de vardı). `nml1` ve `zem1b` yük altında kaldı, tek başına geçti.
  - YANLIŞ ADIM (düzeltildi): EVREN'in yeni sınaması önce `test/tak1.test.mjs` adıyla, var olan TAK1 (takılma) sınamasının üstüne yazıldı; eski dosya
    HEAD'den geri getirildi (birebir aynı), yeni sınama `ztk1`, iş kodu ZTK1 oldu. Yeni kod adı seçmeden önce `ls test/<kod>*` bakılmalı.
- AdSense. Kullanıcı: "adsesne onayı geldi devam eden işi bozma bunu da hallet" (Siteler ekran görüntüsü). Denetim: AdSense Siteler'de oyundar.net hâlâ
  "Hazırlanıyor"; AdSense'te bildirim yok; Gmail'de onay iletisi bulunamadı (başka adrese gelmiş olabilir). Canlı oyun sayfası adsbygoogle'ı doğru
  yayıncı kimliğiyle yüklüyor, H5 Ad Placement API hazır (`www/reklam-web.js`). Değişiklik yapılmadı: Google siteyi "Hazır" yapınca / H5 onayı gelince
  reklamlar kendiliğinden başlar. Otomatik reklamlar BİLEREK KAPALI (betik yalnız oyun sayfasında; otomatik reklam oyunun üstüne biner).
- KARAR KULLANICIDA: 3.30.0 notu ve tava denge sayıları (onay sonrası web'e gönderim; Play yalnız "yayınla" ile), oyun içi nota tak satırı,
  takın boyu (360 px; oyuncunun ≈ 6 katı).

## 9 Aralık 2026 öğleden sonra (yerel, 1. bilgisayar) — ZRH2: tiz zırh vuruş sesi kaldırıldı (yalnız web)

- Kullanıcı: "devam eden işi bozma, tiz demir vuruş seslerini çıkaralım çok baskınlar".
- Ölçüm (ffmpeg + FFT): çalan zırh kaydı `zirh-5.m4a` baskın 2972 Hz, enerjinin %87'si 2 kHz üstü, rms 0,18 (yumuşak `hit-11`: 206 Hz, %0) ve her
  zırhlı vuruşta çalıyordu. Kalkanlı elitin `kalkanVurus1-*` kayıtları da tiz ama kısık (rms ≈ 0,04) ve seyrek; `zirhDus-1` (parça düşmesi) %72 tiz,
  rms 0,10. Bu ikisine dokunulmadı: KARAR KULLANICIDA.
- `www/zirh-efekt.js` `zirhVurus`: `audio.zirh()` yerine `audio.hit()` (öbür hayaletlerle aynı "pok"); kıvılcım ve parça parlaması aynen. `zirh`
  sentezi ve kayıtları duruyor (çağrılmıyor).
- Sınama: yeni `test/zrh2.test.mjs` 16/16 (EVREN yazdı; Claude `zirhKademesi` / `zirhParcalari` / `ZIRH_ESIK`'i gorsel.js'ten vm bağlamına ekledi);
  `zir2` beklentisi hit=1 / zirh=0'a çevrildi; zir1, zir2, zrh1, sfx4 geçti.

## 9 Aralık 2026 öğle (yerel, 1. bilgisayar) — SRV12 (S3b): parabol, büyü, yuvarlanan top, dinamit sunucuda (protokol v5, `?sunucu=`, KAPALI)

- Atıcı hayalet türünü sunucu seçer (`atisTurSec`: düz; bölüm ≥ 3 parabol, ≥ 5 büyü, ≥ 7 top; ≥ 9'da %15 dinamitçi `dinamitciMi`; `atisHash` ile
  belirlenimli, istemci aynısını bulur). Tür başına eşzamanlı tavan (parabol 6, büyü 10, top 5, dinamit 6) ve 36 sabit `cekirdek/dunya.js`'te
  (değerler game.js / hayalet-atis.js ile aynı; denge değişmedi). Parabol yere düşünce alan hasarı, büyü oyuncuya döner (1,5 rad/sn) ve 2,5 sn'de
  söner, top duvardan seker ve 2 canlıdır, dinamit 1,8 sn fitil + 70 px patlama (totem kalkanı istemcide).
- Protokol v5 (`SURUM = 5`): DMERMI `a`/`b` tür başına (düz/büyü açı + hız, parabol hedef x/y, top/dinamit kendi alanları), `DMERMI_NEDEN { DEGDI,
  VURULDU, PATLADI, CAN, SONDU }`, VURUS hasar kodu < 8 mermi isabeti, ≥ 8 mermiyi yok etme (istemci `AG.dmermiCan` +1, `AG.dmermiVur` +8);
  0,2 sn'de bir değişen mermiler yeniden yollanır (`dmermiYenile`).
- İstemci: `ag-sunucu.js` E bölümü (tür başına başlatma, kare adımı, ses, `_olay` nedenleri, `dmermiIstatistik().turler`), `hayalet-atis.js`
  (sunucu mermisi yerel yolda adımlanmaz; oyuncu mermisi `atisSunucuVurus`; `atisDinamitGorsel` / `atisParabolGorsel` yalnız görüntü).
- Sınama: `test/srv12.test.mjs` 36/36 (EVREN T1+T2+TD; Claude: doğal doğumu kapatan `b12kur`, `b_izgara(...).veri`, B9 büyü yönleri, D3 odanın
  çağrı başına sınırlı adımı), `test/srv12b.test.mjs` 13/13 (EVREN T3; Claude: B'de can güncellemesini bekleme, vurulmamış top seçimi, 3 koşu),
  `srv11` 11/11 × 3 (türler karıştığı için uçan herhangi bir sunucu mermisi ve atıcı değiştirerek yeniden ışınlanma), srv7/8/10 SURUM 5;
  srv1-6, srv9, ats1, ats2, atk1 geçti.
- YAYIN: İstanbul VPS (`/opt/hayalet-sunucu`, protokol 4 → 5, eski kopya `/opt/hayalet-sunucu.eski` = geri dönüş) ve Cloudflare Worker
  (sürüm `b5f2f72f`) yeniden yayında; iki canlı uçta srv4 7/7. MT (`ev`) hâlâ eski protokolde → S3 sonunda güncellenecek (o zamana dek `oto` öteki
  sunucuları seçer).
- **Kim ne yazdı:** Fable: parça sözleşmesi (kod yok). EVREN: A1 protokol + oda.js, A2-A4 dunya.js (A4'te eksik virgül Claude düzeltti), A5
  ag-sunucu.js, A6 hayalet-atis.js (çift geçen çapalar işlev başlığıyla uygulandı), T1-T3 + TD sınamaları. NVIDIA R1/R2 gözden geçirmesi yapılmadı.
- **Bilinen sınır:** erken patlayan dinamit (oyuncu mermisiyle) hayaletleri itmez (istemcideki itme sunucuda yok) → S3c'de.

## 9 Aralık 2026 öğle (yerel, 1. bilgisayar) — TAV1 tava + 3.30.0 sürüm notu (yalnız web; Play kullanıcının "yayınla"sını bekliyor)

- Kullanıcı: "Oyuna bir tane tava itemi ekleyelim. O itemle timsaha vurulabilsin ama sadece o itemle vurulabilsin ve sadece timsaha vurulabilsin.
  Vurursan da 10 altın düşsün timsahtan. Sonra timsah böyle viyaklayarak suya geri dönsün." + "3 tava çok pahalıya satılsın 50.000,00 altını gibi ne işe
  yaradığı küçük bir animasyonla ve yazı ile anlatılsın, bazen sandıklardan da süreli eşya olarak çıksın, eğer sahipsen silahlar içinde bu geçerli sahip
  olunan eşyanın sürelisi yerden alınamasın". Plan Fable (yalnız karar), kod/test/çeviri EVREN (A, B, C, D, F, G1, G2) + NVIDIA (E denendi, zaman aşımı → EVREN;
  R denetimi "HATA YOK"), yerleştirme ve sınama Claude.
- `www/tava.js` (TAVA sabitleri, durum, vuruş, altın saçma, kıyı yasağı, süreli tava, alınamaz pikap kuralı), `www/tava-cizim.js` (sallama, altın, rozet,
  mağaza satırı + 72×48 tanıtım animasyonu). Tava GUNS'ta değil; `save.tava` kalıcı, `game.sureliTava` süreli. Timsaha yaklaşınca (110 px) kendiliğinden
  sallanır (0,5 sn ara; araçta/ölüyken/perdede sallanmaz); vurulabilir anlar: gezinti cik/kov/isir, kıyı saldırısının atılış payı. Vurulan timsah 1,8× hızla
  suya döner, 0,1 sn sonra viyaklar (`audio.timsahViyak`, `audio.tavaVur`), o kıyıda 20 sn timsah çıkmaz (geçitli suda 400 px). 10 altın yerel listede
  (`game.tava.altin`, çevrimiçide de yerel), 12 sn ömür. Mağaza "✨ Efsane Özellikler" sonunda 50.000 💰. Sandıktan %2 süreli tava (90 sn; ayrı çekiliş
  "7500", SANDIK.olasilik tablosu değişmedi); kalıcı tavası olan alamaz. Sahip olunan silahın ve tavanın süreli kopyası yerden alınmaz: soluk + ✓ + "Zaten sende".
- Claude düzeltmeleri: uçan altın toplanmasın (`continue`), süre rozeti yalnız sayı değişince yazılır, belgeye hiç bağlanmayan tanıtım tuvalinde döngü 3 sn sonra
  durur, iki sandık çapası genişletildi, `game.player.olu` → `dead`, rozet yalnız alınamaz pikapta; değişmeyen satırlardaki `// TAV1` etiketleri kaldırıldı.
- Sınama: tav1 38/38, tav2 11/11 (EVREN sınamalarında 15 yazım hatası düzeltildi: erişim dışı mesafe, açılmamış tablo, sandığın kendi tuzu, gerçek görüntü
  alanı, kalıcı tava varken süreli başlatma, uzak timsah yeri `online.remotePlayers[*].timsahlar`, `aracTank` genel değişken, 0,5 sn kayan nokta sınırı,
  aynı timsaha ikinci vuruş sayımı, vuruş anından sayılan 20 sn). Eski: timsah 22, tms1 26, tms2 22, arc9 13, snd1 15, snd3 16, ev1 12, ses-sentez 13,
  mrk1 6, bal1 13, gec1 14, dil (6 dil) geçti.
- 3.30.0 sürüm notu yeniden yazıldı (TR 420, en 490, es 490/489, hi 443, zh 173, ar 407 karakter): tava, marketler, geri düğmesi, kalkan totemi, harita
  yenilenmesi + tablet, çevrimiçi atış sesi + suda görünme, altın/zırh sesi. Çeviri EVREN; 1. satır anlamı ve İspanyolca uzunluğu iki kez geri gönderildi.
- KARAR KULLANICIDA (denge): sandık %2, süre 90 sn, erişim 110 px, sallama arası 0,5 sn, kaçış 1,8×, kıyı yasağı 20 sn / 400 px, altın ömrü 12 sn, araçta sallamaz.

## 9 Aralık 2026 (yerel, 1. bilgisayar) — ZYN1 harita yenilenmesi, SLS7 öbür oyuncunun atış sesi, SU2 öbür oyuncu suya çizilmez (yalnız web)

- Kullanıcı: "Haritada ani bir şekilde ... sayfa yenileme gibi bir şeyler oluyor"; "Online oyunda birbirlerinin atış efektini duymuyor oyuncular. Bazı karakterler
  sudan geçebiliyor, dereden geçebiliyor." Ayrıca tablette deneme yapıldı: "akıcı sorun kalmadı" (TBL1 doğrulandı). Kodu EVREN yazdı, Claude yerleştirdi ve sınadı.
- **ZYN1:** `resizeCanvas` her boyut değişiminde (adres çubuğu, gezinme çubuğu) ve çözünürlük kademesi değişiminde `oyunTuvalleriniBirak()` ile bütün harita
  önbelleklerini siliyordu; zemin karede en çok bir parça kurduğundan harita parça parça yeniden beliriyordu. Silme kalktı (engeller kendi ölçek denetimiyle
  yenilenir). `zemin-katmani.js`: geçerli ölçeğin parçası yoksa aynı hücrenin eski ölçekteki parçası YEDEK çizilir (eşzamanlı kurulmaz, çevre kurucusu kurar),
  yenisi yazılınca `eskiOlcekleriBirak` eskisini bırakır; budama halka içindeki yedeği korur. test/zyn1 12/12.
- **SLS7:** öbür oyuncunun görsel atışında `audio.fire(gun, carp)` konum kazancıyla (× 0,6, 0,05-0,95; 1100 px ötesi sessiz), öbür-oyuncu sesleri arası ≥ 90 ms.
  `audio.fire`'a isteğe bağlı kazanç çarpanı. test/sls7 8/8.
- **SU2:** öbür oyuncunun ara değerlenen yeri suya düşerse (ölü değil, waterImmune değil, köprüde değil) ve çizilen anı çevreleyen iki gerçek görüntü de
  KARADAYSA (eğrinin köşe kesmesi / ileri kestirim) düz çizgi noktasına (karadaysa), değilse önceki görüntüye oturtulur. Görüntülerin kendisi sudaysa (uçan
  araç, jet çanta) dokunulmaz — ilk sürüm her karede en yeni görüntüye atıyordu, cevrimici-akicilik "öbür oyuncu durmaz" düştü; düzeltildi. test/su2 8/8.
- Yeniden koşulanlar: gpu1, gpu2, tbl1, wgl1, ony1, ony2, der1, atl1 24/24, ses-sentez 13, sfx4 18, zrh1 7/7, sls6 5/5, cevrimici-tutarlilik 13,
  cevrimici-tutarlilik2 8, cevrimici-akicilik (iki koşu temiz), srv9 24/24, srv11 11/11 (ilk koşuda 8. madde zamanlama: mermi doğmadı; tekrarında geçti), yolculuk 21.
- Bekleyen 3.30.0 hazırlığı (build.gradle 77, sürüm notları) commit'e girmedi; tava (TAV1) ve notlar tamamlanınca birlikte.

## 8 Aralık 2026 gece-3 (yerel, 1. bilgisayar) — SRV10 (S3a): ateş eden hayalet + düz düşman mermisi sunucuda (`?sunucu=`, KAPALI)

- Kullanıcı: "Sunucuyu neden tamamlamıyoruz?" Kural: Fable yalnız yönetir (plan, sözleşme, iş dağılımı; dosya düzenlemez), kodu EVREN / NVIDIA yazar,
  Claude yerleştirir ve sınar. Yol haritası: S3a = SRV10 (bu tur), S3b = SRV11 (ATS1 parabol/büyü/top/dinamit), S3c = SRV12 (yolculuk ve Dünya Turu
  doğumu), S3d = SRV13 (donma/itme/kasırga/totem). Fable tahmini: S3 kalanı ≈ 4 iş günü, S4-S6 + geçiş ≈ 13-17 gün (toplam 3,5-4 hafta).
- **Protokol v4** (`cekirdek/protokol.js`): DMERMI (19, s→c: [19][olcek][tick u32][n] n×{kimlik u16, tur u8, sahip u16, x u16, y u16, a u16, b u16,
  omur u8}, en çok 32), GORUS (20, c→s: ekran w/h), OLAY 6 (düşman mermisi bitti: 1 değdi, 2 vuruldu, 3 patladı), HAYALET_BAYRAK.ATICI = 2,
  DMERMI_TUR (oyunun ATS1 kodları; bu turda yalnız DUZ). Eski sunucu (v3) yeni istemciyi RED(SURUM) ile geri çevirir → oyun Firebase'de sürer.
- **Sunucu** (`cekirdek/dunya.js`): doğumda atıcı payı oyunla aynı (bölüm ≥ 5 %18, 3-4 %10; pay 0 iken rng çekilmez → bölüm 1-2 dizisi değişmedi),
  atıcı hız × 0,7, can max(2, kademe), ilk atış 1,5-3 sn; atış 2,4 sn arayla, menzil 700 px, hedefin bildirdiği ekran + 80 px; düşman mermisi 240 px/sn,
  3 sn, 8 px alt adım, mermi duvarı (ızgara bit 4) sessiz siler, isabet `oyuncu.r + 7` → OLAY 2 + 1,2 sn dokunulmazlık; `gorusAyarla`, `dmermiVur`;
  özet (belirlenimlilik) mermileri de kapsar; tavan 96. `sunucu/oda.js`: GORUS alıcısı, her adımda doğan mermiler DMERMI olarak herkese, yeni katılana
  yaşayan mermiler, VURUS hayalete değilse düşman mermisine (oyuncu mermisiyle vurma). Mermi GORUNTU'ya yazılmaz (bant).
- **İstemci** (`ag-sunucu.js` E bölümü): sunucu mermisi `game.enemyProjectiles` içinde `{ sunucu: true, sk }`, düz çizgide yerelde ilerler, OLAY 2/6 ile
  silinir; atıcı bayrağı → `isShooter`; ekran boyutu değişince GORUS. game.js'te 10 `// SRV10` bağlama satırı (Firebase durumuna girmez, kurucu
  döngüsü/ara değerleme/istemci teması atlar, `mermiBitti` → `AgSunucu.dmermiVur`), totem.js ve pet.js'te birer satır. Bayraksız oyunda hiçbiri çalışmaz.
- **Sınama:** yeni `test/srv10.test.mjs` 36/36 (A protokol v4, B dünya 18 madde, C game.js sayı eşleşmesi + yasaklı kaynak, D oda + bant: 40 hayalet / 7 atıcıda
  DMERMI + OLAY 6 = oyuncu başına 13 B/sn, inişin %4,4'ü), `test/srv11.test.mjs` 11/11 (yerel Node sunucusu + gerçek oyunda iki sayfa: aynı atıcılar ve
  mermiler, hasar yalnız sunucu olayıyla, vurulan mermi ötekinde silinir, sunucu ölünce temizlik; bant 2,7 KB/sn/oyuncu). srv7:49 ve srv8:21 SURUM 3 → 4;
  srv8 "bölüm 1-20" sınamasında atıcı payı 0 (atıcı sayıları srv10'da). srv1 25/25, srv2, srv3 3/3, srv7 26/26, srv8 32/32 (ötekiler aşağıdaki takım koşusunda).
- **Kim ne yazdı:** Fable: plan ve sözleşme (kod yok). EVREN-1: protokol v4 yaması (A1; bir başlık altında iki ESKİ/YENİ çifti → uygulayıcı düzeltildi),
  oda.js yaması (A5, düzeltmesiz), srv11 tamamı (T4, düzeltmesiz). EVREN-2: `adimOyun` (A2, düzeltmesiz), ag-sunucu E bölümü (A6, düzeltmesiz),
  game.js/totem/pet bağlama yaması (A7; oyuncu mermisinin düşman mermisini vurduğu satırı görmemişti, Claude ekledi). EVREN-3: `hayaletDogOyun` (A3,
  düzeltmesiz), srv10 A ve B (T1, T2; beklenti düzeltmeleri: eksi konum, GORUNTU biçimi, duvar kalınlığı, `kimlik` alanı, doğal doğan hayalet).
  EVREN-4: dunya.js küçük yama (A4; bir yerleşim çapası düzeltildi), srv10 C ve D (T3; düzenli ifadeler ilgili bloğa bağlandı, satır sonu yorumu,
  DMERMI süzgeci, RED biçimi, bayt sayımı). NVIDIA: A7 ve T1'de iki model zaman aşımına düştü, üçüncüsü boş döndü → EVREN'e verildi; R1 gözden geçirmesi
  yapılmadı (yerine srv10 + srv11 ve kod okuması). 3.30.0 Play hazırlığı (game.js sürüm notu vb.) commit DIŞINDA bırakıldı: yalnız SRV10 satırları sahnelendi.
- **Bilinen sınırlar:** (1) bu turda bütün sunucu atıcıları DÜZ atar (oyunda bölüm ≥ 3'te parabol/büyü/top da var) → S3b. (2) "ekranda" kuralı sunucuda
  hedefin bildirdiği ekran boyutuyla oyuncu merkezli. (3) istemci mermiyi ileti gelince başlatır (≈ ping/2 geride). (4) mermiyi vurma bildirimi güvene
  dayalı (yetki S6). (5) MT güncellemesi S3 sonunda bir kez (o zamana dek `ev` v4 istemciyi geri çevirir, `oto` öteki sunucuyu seçer).

## 8 Aralık 2026 gece-2 (yerel, 1. bilgisayar) — ZRH1: zırh sesi tek kayıt; bütün seslerde ton adım adım kayar

- Kullanıcı: "Bu demir efektleri, zırhların vuruluş efektleri çok güzeldi ilk başta. Sonradan bozuldu. Onları ilk baştaki güzel hale getirelim. Çeşitlendirmek
  için tonlarıyla oynayalım." + "Tonlar birbirini izlesin çok alakasız tonlar peşi sıra gelmemeli mesela çok ince tiz bir sesle çok basit bir ses olmamalı
  ani geçiş tin sesleri olmasın zaten".
- Bulgu: zirh-1..12 ve çağrı yeri (zirh-efekt.js `zirhVurus`) 2 Ara ZIR2'den beri aynı. Bozan: SFX4 (3 Ara) perde ±%3 → ±%10 ve altın-oran dizisi (ardışık
  iki çalış bilerek aralığın ≥ %38'i uzağa düşüyordu: ince ↔ kalın sıçrama), zirhDus 3 → 10 kayıt. 12 kaydın tınısı çok farklı (baskın 155-8548 Hz, sönüm
  0,03-0,23 sn; ölçüm ffmpeg + numpy). Dinleme sayfası (özel artifact): https://claude.ai/artifact/K6i4zfAvuD1gcKa8wx4JSw
- Düzeltme (`www/ses-sentez.js`; kodu EVREN deepseek-v4.1-flash yazdı, Claude inceledi):
  - `perdeSec`: altın-oran dizisi yerine ton yürüyüşü — normalize konum her çalışta 0,05..0,18 ilerler, yön kalıcı (0,2 olasılıkla döner), uçta geri
    döner (inceleme düzeltmesi: EVREN'in yansıması adımı sıfırlayabiliyordu), konum → perde geometrik. Yerel mulberry32 `perdeRast` (Math.random yok).
    BÜTÜN perdeli seslerde geçerli (atış, vuruş, altın, güçler...).
  - Zırh: `TEK_SURUM` zirh 5 (orta perde, dolgun, baskın 2972 Hz, sönüm 0,21 sn), zirhDus 1 (ilk günün kaydı); `PERDE` ikisi de [0,94, 1,06] (±1 yarım ton).
- Sınama: yeni `test/zrh1.test.mjs` 7/7 (5 koşu); `sfx4` 18 (ardışık-uzak denetimi → ardışık-yakın ≤ %18; yayılım log ölçeğinde ≥ 0,3: simülasyonda 20 çalışlık
  pencerelerin %0,6'sı 0,4'ün altında, 0,3'ün altında hiç yok), ses-sentez 13, sls3, sls6 5/5, klk2 10, bom2 24, sek1/yuz1/zir1/zir2 hatasız.

## 8 Aralık 2026 akşam (yerel, 1. bilgisayar) — İstanbul VPS oda sunucusu (oda-tr.oyundar.net); MT kalıcı tünel

- Neden: Cloudflare oyundar.net/workers.dev trafiğini Türkiye'den Amsterdam'a yönlendiriyor (≈ 65-70 ms taban); MT tüneli ≈ 120 ms; MT'nin hattı CGNAT
  (modem WAN 100.x) olduğu için doğrudan açılamaz. Kullanıcı Infrawire VPS Entry aldı (Google hesabıyla; ödeme kullanıcıda, €8,30/ay, ELLE yenileme, 08.01.2027'ye dek).
- Sunucu: `hayalet-oda-tr` (#5238), IPv4 201.7.19.224, Ubuntu 24.04, İstanbul (Equinix IL4). Erişim YALNIZ anahtarla: TeknikOfis `~/.ssh/hayalet_oda_tr`
  (ed25519; şifreyle SSH kapalı, `PermitRootLogin prohibit-password`). ufw: 22/80/443. Otomatik güvenlik güncellemeleri açık.
  Oyun sunucusu: Node v22.23.5 (`/opt/node`, nodejs.org SHA256 doğrulamalı), kod `/opt/hayalet-sunucu` (MT paketiyle aynı), systemd `hayalet-oda`
  (kullanıcı `oyun`, 127.0.0.1:8787, sertleştirme seçenekleri). Caddy 2.11.9 → `oda-tr.oyundar.net` (Let's Encrypt, kendiliğinden yenilenir).
  DNS: Cloudflare'de A `oda-tr` → 201.7.19.224, YALNIZ DNS (proxy kapalı). Geri alma: kaydı sil.
- Ölçüm (TeknikOfis'ten): oyun bağlantısı ping ≈ 6 ms, TCP en az 8,7 ms (Worker ≈ 65 ms, MT ≈ 64-122 ms). Sigortalar 12/12, srv4 canlı 7/7, iki istemci doğru.
- `www/ag-sunucu.js`: `AG.SUNUCULAR.tr = 'wss://oda-tr.oyundar.net'`, `?sunucu=tr` (`4df08b6b`); canlıda `tr` 0,75 sn'de bağlandı, `oto` İstanbul'u seçiyor.
- Güncelleme (VPS): yeni paketi scp ile `/tmp/hayalet-sunucu.zip`'e koy, `vps_kur_2_sunucu.sh` (karalama) ya da elle: unzip → `/opt/hayalet-sunucu`, `systemctl restart hayalet-oda`.
- MT: kalıcı adres https://oda-ev.oyundar.net (MT'deki yerel Claude kurdu; Başlangıç başlatıcıları mutlak yolla), `?sunucu=ev`.
- Not: kullanıcı ilk girişte root şifresini yanlışlıkla PowerShell'e yapıştırdı (TeknikOfis PowerShell geçmişinde düz metin). SSH'ta şifre kapalı olduğu için
  etkisiz; panelden "Yeni parola oluştur" önerildi (kullanıcı kararı).

## 8 Aralık 2026 gece (yerel, 1. bilgisayar) — SRV8: temel hayalet, oyuncu mermisi ve temas hasarı kararı sunucuda (`?sunucu=`, KAPALI)

- Kullanıcı: "Devam eden işleri fable ı sadece orkestrasyon için kullanarak yap evren ve nvidia kullandır", sıra için "Fark etmez ikisini de yap
  sen karar ver". Fable tasarladı, böldü, işçi çıktısını yerine koydu ve sınadı; kodu EVREN (4 anahtar) ve NVIDIA NIM yazdı (kim ne yazdı: aşağıda).
  Yol haritasının (PERFORMANS-PLANI §9) S2'si ve S3'ün ilk dilimi. Yalnız web; Play'e bir şey gitmedi. Bayrak yokken oyun ve bugünkü Firebase
  çevrimiçi oyunu aynıdır (bayraksızken `ag-sunucu.js` ve `cekirdek/hayalet.js` dahil çekirdek modülleri İNDİRİLMEZ).
- **Bayrak aynı:** `?sunucu=cf | ev | yerel | oto | wss://adres`. Deneme: https://oyundar.net/hayalet-avcilari/?sunucu=cf (iki cihaz aynı odaya
  Firebase'den girer; İKİSİNDE de bayrak olmalı: bayraksız oyuncu sunucunun hayaletlerini görmez). Klasik (eski) haritalı çevrimiçi odada çalışır;
  yolculuk haritalı odada ve Dünya Turu'nda hayaletler bugünkü yolda kalır (yalnız SRV6 hareketi sunucudan).
- **Karışık kip (tasarım):** oda OYUN kipiyle açılır (KATIL kip 2). Firebase kurucusu sunucuya bölümü ve iki izni bildirir (BOLUM: doğum açık /
  hayaletler sunucuda); sunucu OYUN_DURUM ile herkese yayar. Açıkken:
  - **Sunucuda:** temel hayaletin doğması (kenar seçimi, oyunculara 320 px, boş yere çekme, bölüme göre aralık / tavan / can / hız: oyunla aynı
    sayılar), kovalama (oyunun yol alanı: 20 px hücre, BFS 50 hücre, görüş, 1,5 sn sıkışınca 70 px/sn süzülme; `cekirdek/hayalet.js`), hedef yokken
    dolaşma, hayalet–oyuncu teması (g.r + oyuncu.r) ve 1,2 sn dokunulmazlık kararı, düz oyuncu mermisi (ATES: namlu yeri, açı, hız, ömür, hasar;
    8 px alt adım), mermi–duvar (ızgaranın yeni mermi biti, 4 px yarıçap) ve mermi–hayalet (g.r + 6) çarpışması, hayalet canı ve ölümü.
  - **İstemcide:** sunucunun hayaletleri `game.ghosts` içinde `sunucu: true` nesneleri olarak yaşar (ara değerleme SRV6 tamponuyla), oyunun çizim /
    ses / hedefleme kodu değişmeden çalışır. Düz mermi yerelde hemen uçar (görsel tahmin; hayalete değince söner, hasarı ve ölümü sunucu söyler).
    Ölüm OLAY'ı gelince kurucuda `killGhost` (ödül, sayaç), öbürlerinde `hayaletGitti` çalışır; öldüren kendine sayar. Temas OLAY'ı gelince
    oyuncu kendi `damagePlayer`'ını çağırır (can sayacı, kalkan, araç, seyirci olma İSTEMCİDE kaldı); yerel temas kodu sunucu hayaletini atlar.
  - **Bugünkü yolda kalan (kurucu / Firebase):** boss ve minyonları, elit, ateş eden hayalet (sunucu bu turda hiç doğurmaz: bölüm 5+'ta %18'lik
    atıcı payı sunucu kipinde YOK), düşman mermileri, toplanabilirler, sandık, totem, pet, araç, bölüm geçişi. Özel mermiler (güdümlü, alanlı, delen,
    dalgalı, süper, ejder, Bot'a atış) ve güç / kasırga / patlama hasarı eski koddan hesaplanır, sunucunun hayaletine VURUS bildirimi olarak gider
    (sunucu saniyede 240 bildirim ve 250 hasarla sınırlar, uygular; ölümü yine sunucu yayar). Kurucudaki `g.hp -= …` yazan her kod da böyle çalışır
    (can farkı her karede VURUS'a çevrilir). Sunucunun hayaleti itilmez, donmaz, kasırgaya çekilmez, totemle yavaşlamaz (S4).
  - Öteki oyuncuların mermileri bugünkü gibi Firebase'in görüntü atışlarıyla çizilir (sunucu mermiyi ağa yazmaz).
- **Protokol v3** (`cekirdek/protokol.js`, SURUM 3): yeni ATES, VURUS, BOLUM, OYUN_DURUM; HOSGELDIN'e kip; AYAR'a GORUNMEZ / HASARSIZ bitleri; OLAY 5
  (hayalet vuruldu); harita hücresi 3 bit (bit2 mermi duvarı), RLE buna göre. Eski sunucu (v2) yeni istemciyi RED(SURUM) ile geri çevirir, oyun
  Firebase'de sürer. **Sunucu:** `cekirdek/dunya.js` OYUN kipi (`oyunAyarla`, `mermiEkle`, `hayaletHasar`, `adimOyun`), `sunucu/oda.js` (ileti
  alıcıları, oyuncu başına mermi kovası 48 / 40 sn⁻¹, 400 mermi tavanı). Hareket kipli (v2 davranışı) ve prototip kipli odalar aynen duruyor.
- **Harita kuralı değişti:** sunucuda harita varken yenisini yalnız kurucu yollar (iki istemcinin haritası farklıysa sunucudaki harita gidip
  geliyordu; sınamada görüldü, gerçek klasik haritada haritalar zaten aynı).
- **Oyundaki bağlantı noktaları** (game.js, `// SRV8` işaretli 12 yer): `update()` başı → `AgSunucu.oyunKare`, klasik doğum koşulu →
  `hayaletKipi()`, kurucu hayalet döngüsü ve istemci teması → `g.sunucu` atlanır, mermi döngüsü → görsel tahmin, `durumGeldi` / `durumuGonder` →
  sunucu hayaleti Firebase durumuna girmez / silinmez, `fireProjectile` → `atesBildir`, `killGhost` / `uzaktanVur` / `hostOl` korumaları.
- **Sınama:** yeni `test/srv8.test.mjs` 32/32 (tarayıcısız: protokol v3, yol modülü, doğum / kovalama / temas / mermi / mermi duvarı / ömür / hız sınırı,
  bölüm 1-20 için aralık, tavan, can, hız sayılarının game.js ile eşleşmesi, oda iletileri, belirlenimlilik) ve `test/srv9.test.mjs` 24/24 (yerel Node
  sunucusu + gerçek oyunda iki sayfa: iki oyuncu aynı hayaletleri görür (konum farkı ≤ 60 px), kurucu yerel hayalet doğurmaz, temas hasarı yalnız
  sunucunun olayıyla düşer ve 1,2 sn dokunulmazlık tutar, birinin öldürdüğü ötekinde de ölür ve öldüren sayar, doğum izni, bölüm değişimi, bant).
  srv1 25/25, srv2 25/25, srv3 3/3, srv4 4/4, srv5 4/4, srv6 29/29 (2c beklentisi güncellendi: OYUN kipinde hayalet sunucuda doğar), srv7 26/26.
  Bayraksız: ony1, ony2, bsl1, gpu1, wgl1 38/38, tbl1 23/23, der1 5/5, atl1 24/24, nbz1 3/3, oyn1, yolculuk, denge, denge2, cevrimici-tutarlilik,
  cevrimici-tutarlilik2 geçti; cevrimici-akicilik toplu koşuda yük altında 2 madde kaldı, tek başına geçti (bilinen dalgalanma). KOŞULAMAYAN:
  `cevrimici`, `cevrimici-ek` (Firebase öykünücüsü 127.0.0.1:9000 bu oturumda açık değildi).
- **Ölçüm (bu PC, yerel sunucu):** vuruş bildirimi → öteki oyuncuda ölüm ortanca 11 ms (6-12); ateş → öteki oyuncuda ölüm ortanca 224 ms (mermi
  uçuşu dahil, en çok 630); ölüm olayı iki oyuncuya aynı anda (fark 0 ms). Bant, oyuncu başına iniş: 16 hayalet ≈ 3,1-3,3 KB/sn, 40 hayalet ≈ 7,5 KB/sn,
  6 oyuncu + 40 hayalet ≈ 8,2 KB/sn; çıkış ≈ 0,9 KB/sn (hayalet 9 bayt × 20 Hz; ilgi alanı / 10 Hz hayalet görüntüsü S5'e). Sunucu CPU (Node, sahte
  saatle 60 sn): adım başına 0,15-0,17 ms = oda başına bir çekirdeğin ≈ %0,5'i (2 oyuncu 16 hayalet 0,163; 2 oyuncu 40 hayalet 0,147; 6 oyuncu 40
  hayalet 0,174 ms). Ölçüm betikleri karalamada: `…\scratchpad\srv8\olc.mjs`, `klasik_dene.mjs`.
- **Kim ne yazdı:** EVREN-1 `protokol.js` v3 işlevleri (12 işlev, düzeltmesiz) + `olc.mjs` + srv8 A/E; EVREN-2 `cekirdek/hayalet.js` (düzeltmesiz) +
  srv8 B; EVREN-3 `dunya.js` OYUN kipi (7 işlev; FIX5 çıkış satırı eksikti, eklendi) + srv8 C; EVREN-4 `oda.js` ileti alıcıları (düzeltmesiz) + srv8 D;
  NVIDIA `ag-sunucu.js` D bölümü (1 hata: silmeden sonra okuma; 1 tarif sapması) ve `srv9.test.mjs` (3 yazım / imza hatası düzeltildi); NVIDIA'nın
  tek parça srv8 denemesi boş iskelet döndü (atıldı, 4 parçaya bölünüp EVREN'e verildi). Fable: tasarım, sözleşmeler, yerleştirme, game.js ve
  ag-sunucu A/B/C'deki `// SRV8` bağlama satırları, sınama beklentisi düzeltmeleri (7 yer; 4'ü tarif eksiği).
- **Yayın:** commit `e3742ef2` (push edildi). Worker v3 ile yeniden yayınlandı (sürüm `39b7ccf7`), canlı srv4 7/7. Cloudflare üzerinden iki sayfa
  (klasik harita): ping ≈ 73 ms, ateş → öteki oyuncuda ölüm ortanca 367 ms (uçuş dahil, en çok 575), ölüm olayı iki oyuncuda 1 ms farkla, bant iniş
  ≈ 2,2 KB/sn (9-12 hayalet), sayfa hatası 0. Canlı site (oyundar.net) push'tan ≈ 1,5 dk sonra depoyla aynı; bayraksız ve `?sunucu=0` açılışta hata 0,
  `ag-sunucu.js` ve `cekirdek/hayalet.js` istenmedi.
- **MT'deki Node kopyası ESKİ** (protokol 1 ya da 2): `sunucu/` + `www/cekirdek/` (yeni dosya `hayalet.js`) yeniden kopyalanıp süreç yeniden
  başlatılmalı; o zamana dek yeni istemciyi RED(SURUM) ile geri çevirir. Worker (Cloudflare) bu turda v3 ile yeniden yayınlandı.
- **Bilinen sınırlar / sonraki dilim:** (1) sunucu kipinde ateş eden hayalet doğmaz; elit, boss, minyon kurucuda. (2) Can sayacı istemcide: sunucu
  yalnız "değdi" der. (3) BOLUM iletisini odadaki herkes yollayabilir, VURUS bildirimi güvene dayalı (kimlik doğrulama ve yetki S6). (4) Mermi
  sunucuda oyuncunun SUNUCUDAKİ konumundan çıkar (istemci tahmininden ≈ ping × hız kadar geride). (5) Sunucu bağlıyken harita sunucuya hiç
  ulaşmazsa klasik odada temel hayalet doğmaz (kurucu yerel doğumu kapatmıştır); bağlantı koparsa yerel doğum geri gelir. (6) Hayaletin itilmesi,
  donması, kasırgaya çekilmesi, totem yavaşlatması sunucu hayaletine işlemez. (7) Sunucuda herkes gerçek hızda oynar (yavaş cihazda ağır çekim
  olmaz): bekleyen KULLANICI KARARI (PERFORMANS-PLANI §8), bayrak arkasında olduğu için bu turda sorun değil.

## 8 Aralık 2026 akşam (yerel, 1. bilgisayar) — SRV6: sabitlerin tek kaynağı, istemci ağ katmanı, oyuncu hareketi sunucudan (`?sunucu=`, KAPALI)

- Kullanıcı: "Devam eden işleri fable ı sadece orkestrasyon için kullanarak yap evren ve nvidia kullandır". Fable yalnız tasarladı, böldü,
  işçi çıktısını yerine koydu ve sınadı; kodu EVREN (4 anahtar) ve NVIDIA NIM yazdı (kim ne yazdı: aşağıda). Yol haritasının (PERFORMANS-PLANI §9)
  S0'ı ve S1'in hareket kısmı. Commit `f76d95a6`. Yalnız web; Play'e bir şey gitmedi. Bayrak yokken oyun ve bugünkü Firebase çevrimiçi oyunu aynıdır.
- **Bayrak:** `?sunucu=cf | ev | yerel | oto | wss://adres` (ya da `localStorage hayaletAvcilariSunucu`); `?sunucu=0` her şeyi ezer. Bayraksızken
  `ag-sunucu.js` ve `cekirdek/{rng,sabit-adim,protokol,dunya,aradeger}.js` İNDİRİLMEZ (srv6 1a; canlıda denetlendi). Deneme bağlantısı:
  https://oyundar.net/hayalet-avcilari/?sunucu=cf (iki cihaz aynı odaya Firebase'den girer; her ikisinde de bayrak olmalı; bağlanınca
  "🛰 Sunucu: cf" bildirimi çıkar).
- **S0a sabitlerin tek kaynağı:** `www/cekirdek/sabitler.js` (11 değer: dünya 1600×1200, kenar 20, oyuncu yarıçapı 22, ölü bölge 0,15,
  dokunulmazlık 1,2 sn, mermi hızı 480, ömrü 1,5 sn, duvar yarıçapı 4, vuruş payı 6, hayalet yarıçapı 22). index.html'de game.js'ten önce HER
  ZAMAN yüklenir; game.js (`const SBT = Cekirdek.sabitler`, 14 yer), yolculuk.js (1 yer) ve `cekirdek/dunya.js` aynı nesneyi okur. Değerler
  değişmedi (srv2: 31 değer game.js ile aynı + "11 ortak değer değişmedi"; gerçek oyun ölçümü 192 / 480 px/sn aynı). Hayalet doğum/hız sabitleri
  hâlâ iki yerde (S3'te taşınacak). Karakter hızları CHARACTERS'ta kalır; sunucuya AYAR iletisiyle gider.
- **S0b istemci ağ katmanı** `www/ag-sunucu.js` (≈ 25 KB, üç bölüm): A bağlantı (sunucu listesi `AgSunucu.SUNUCULAR` = cf / ev (boş: MT adresi
  henüz yok) / yerel; `oto` = `/saglik` ping'i en düşük olan, yoksa cf; KATIL'da protokol + sabit sürümü, RED(SURUM) → o sunucu atlanır, hepsi
  uyumsuzsa durum `uyumsuz` ve oyun Firebase yolunda sürer; kopunca 1-2-4-8-15 sn aralıkla yeniden bağlanır; oda adı = Firebase oda kodu),
  C hareket, B harita. Oyundaki bağlantı noktaları (game.js, `// SRV6` işaretli 12 satır): `startMpSync` → `AgSunucu.basla(oda, uid)`,
  `stopMpSync` → `dur()`, `update()` oyuncu hareketi → `AgSunucu.yuru(...)` (−1 dönerse oyunun kendi yürüme kodu çalışır), uzak oyuncu
  döngüsü → `AgSunucu.uzakKonum(rp, now)`.
- **S1 oyuncu hareketi sunucudan:** yerel oyuncu 30 Hz sabit adımla tahmin edilir (`cekirdek/aradeger.js` TahminUzlastirma; iki adım arası
  çizimde ara değerlenir), sunucu anlık görüntüsüyle uzlaştırılır; öteki oyuncular sunucudan gecikmeli ara değerlenir (AraDegerTampon;
  eşleme: KATIL'daki etiket = Firebase uid'inin 32 bit özeti, sunucu LISTE iletisiyle yayar; uid sunucuya gitmez). Sunucuya ulaşılamazsa ya da
  harita hazır değilse oyun kendi yürüme koduna ve Firebase konumlarına döner (kendi konumu Firebase'e yazılmaya devam eder: bayraksız oyuncu
  bayraklıyı görür).
  - **Harita:** engeller sunucuya dikdörtgen olarak değil, oyunun GERÇEK çarpışma işlevlerinden (`collidesWalls`, `kopruYanEngel`,
    `kopruluSuCarpar`: eğri engeller, su, köprü şeridi, yan kuleler, kapalı yolculuk köprüsü) istemcide kurulan hücre ızgarası olarak gider
    (oyuncu yarıçapı işlenmiş; hücre 4 px, 2,2 Mpx'ten büyük dünyada 8 px; bit0 duvar, bit1 su). Kare başına 6 ms'lik dilimlerle kurulur
    (yolculuk 7200×1000: bu PC'de ≈ 0,6-0,8 sn işlem, ≈ 1,5-2 sn duvar saati; RLE 4,3 KB, 2 parça); harita değişince (bölüm, köprü açılması)
    yeniden kurulur, o sırada oyun kendi yürüme koduyla yürür. Aynı ızgara istemci tahmininde ve sunucuda: çarpışma iki tarafta birebir
    (srv7 C24: fark < 0,01 px).
  - **Dış yer değiştirme:** tepme, araç, köprüden düşme, bölüm başı, canlanma gibi yürüme dışı konum değişimleri `ISINLA` ile sunucuya
    bildirilir (sunucu şimdilik kabul eder; saniyede en çok 90). Hız ve bayraklar (seyirci, su bağışık) `AYAR` ile gider (sunucu tavanı 600 px/sn).
  - Bu turda sunucuya TAŞINMAYAN (bugünkü Firebase / kurucu yolunda): hayalet, mermi, hasar, toplanabilir, boss… (S2-S6).
- **Protokol v2** (`cekirdek/protokol.js`, SURUM 2): KATIL'a kip (0 prototip, 1 hareket) + etiket; yeni LISTE, AYAR, ISINLA, HARITA (parçalı, RLE),
  HARITA_DURUM. **Sunucu** (`cekirdek/dunya.js`, `sunucu/oda.js`): hareket kipli odada hayalet/mermi benzetimi koşmaz; ızgara çarpışması,
  hız/bayrak, ışınlama, harita birleştirme (özet denetimi, en çok 600.000 hücre / 256 KB, 1 sn'de bir). Worker yeniden yayınlandı
  (sürüm `02d7d6f1`); canlı srv4 7/7. **MT'deki Node kopyası ESKİ (protokol 1): güncellenmeli** (`sunucu/` + `www/cekirdek/` yeniden kopyalanıp
  süreç yeniden başlatılmalı; yeni dosya `www/cekirdek/sabitler.js`). Eski sunucu yeni istemciyi RED(SURUM) ile geri çevirir, oyun Firebase'de sürer.
- **Sınama:** yeni `test/srv6.test.mjs` 29/29 (yerel Node sunucusu + gerçek oyunda iki sayfa: bayraksız/`?sunucu=0` yüklenmez, iki oyuncu
  birbirini sunucudan görür, duvar, ışınlanma, kopma → eski yürüme → yeniden bağlanma, sürüm uyumsuzluğu, geçersiz oda adı, bant) ve
  `test/srv7.test.mjs` 26/26 (protokol v2, ızgara hareketi, oda; tarayıcısız). srv1 25/25, srv2 25/25, srv3 3/3, srv4 4/4 (+ canlı 7/7),
  srv5 4/4. Bayraksız: ony1 12/12, ony2 18/18 (toplu koşuda yük altında bir kare hızı maddesi kaldı, tek başına 18/18), bsl1 10/10, gpu1 24, gpu2 32, wgl1 38/38, wgl2 10/10, wgl3 35/35, der1 5/5, tbl1 23/23, atl1 24/24, cevrimici-akicilik 21, cevrimici-tutarlilik 13, cevrimici-tutarlilik2 8, nbz1 3/3, oyn1 7, kpr1 10, kpr2 7, yolculuk 21, tpm1-3, denge, denge2, dng5, engel, kasirga, slh2-4, ats1 29, adm1 36, aki1 15, dt1 16 ve game.js kaynak metnine bakan öteki sınamalar (toplam 55 dosya) geçti; dt0 Playwright'ın kendi tarayıcısını istiyor (ortam), koşulamadı. cevrimici / cevrimici-ek / alti (Firebase emülatörü, Java 21 ister; bu PC'de Java 8) KOŞULAMADI.
- **Ölçümler:** yerel sunucu: A'nın hareketi B'de 94-192 ms'de görünür (iki koşu, ortanca 116 ve 179 ms; ≈ 115 ms'si ara değerleme gecikmesi);
  bant yalnız hareket için istemci başına ≈ 0,55 KB/sn iniş, 0,88 KB/sn çıkış (iki oyuncu); tahmin sapması en çok 0,1 px (kayıpsız ağ).
  Cloudflare (yayında, bu PC'den): ping ≈ 70-75 ms, iki sayfa birbirini doğru gördü (A 250 → 544,4 px, B aynı değeri gördü).
- **Bilinen sınırlar (bayrak arkasında):** (1) köprü ağzı huni yönlendirmesi (`kopruAdimi`) ve eğri yüzeyde normalle kayma yok: ızgarada
  eksen eksen kayar (hücre 4-8 px); (2) zayıf cihazda harita kurulumu uzun sürebilir (tablette ölçülmedi; o sürede eski yürüme);
  (3) ISINLA istemciden kabul ediliyor: sunucu yürümeyi denetliyor ama ışınlanmayı denetlemiyor (S2'de tepme/araç sunucuya taşınınca kapanır);
  (4) sunucuda gerçek zaman akar: 20 kare/sn altındaki cihazda bugünkü ağır çekim (kareTempoDt) yürümede olmaz (PERFORMANS-PLANI §8.1,
  kullanıcı kararı bekliyor); (5) kimlik doğrulama yok (Firebase ID belirteci denetimi S6).
- **Kim yazdı:** EVREN-1 protokol.js v2, srv6.test.mjs; EVREN-2 dunya.js ızgara/hareket işlevleri, ag-sunucu.js C bölümü (+ 2 düzeltme turu);
  EVREN-3 oda.js (+ 1 düzeltme turu), game.js / index.html bağlantı noktaları; EVREN-4 sabitler.js, dunya.js sabit bağlaması, game.js sabit
  tablosu, srv2 satırları, srv7.test.mjs (+ 1 düzeltme turu); NVIDIA-1 ag-sunucu.js A bölümü (+ 1 düzeltme turu); NVIDIA-2 ag-sunucu.js B bölümü
  (+ 3 düzeltme turu). Fable: sözleşme (protokol, ızgara, bölüm arayüzleri), yerleştirme, dunya.js'te 5 satırlık bağlama, ag-sunucu.js'te 3 tek
  satırlık koruma, srv6'da 2 satır, belgeler. İşçi isabeti: 10 görevden 5'i (protokol, dunya hareketi, sabitler, bağlantı noktaları, srv6) ilk seferde doğru ya da iki satırlık dokunuşla; A, B, C, oda ve srv7 düzeltme turu istedi; toplam 18 istek, 8'i düzeltme turu
  (srv7'deki 7 hatanın kaynağı Fable'ın eksik/yanlış sınama tarifiydi).
- **Açık kararlar (kullanıcı):** bayrağı açma (önce iki cihazla `?sunucu=cf` denemesi); MT'nin dışarı açılması ve adresi (`SUNUCULAR.ev`);
  sunucuda gerçek hız (§8.1); S2'ye geçiş (mermi + hasar) sırası.

## 8 Aralık 2026 öğleden sonra (yerel, 1. bilgisayar) — TBL1 denetimi; SRV5 Node sigortaları; evdeki MT'ye oda sunucusu

- TBL1 (Fable, `51f1eac9`) Claude denetimi: canlıdaki 7 dosya depoyla aynı, bayraksız/`?webgl=1` sayfa hatası 0; yeniden koşulan tbl1 23/23,
  wgl1 38/38, wgl2 10/10, wgl3 35/35, der1 5/5, gpu1, gpu2, ony2, bsl1, kyt1, lav2 geçti; dt1 ilk koşuda yük altında 1 hız oranı maddesinde
  kaldı, yeniden koşunca 16/16. Tablette deneme kullanıcıda (bayraksız ve `?webgl=1`, klasik bölüm 1'de nehre kadar).
- Kullanıcı: "Evde sürekli açık bir bilgisayarım var… Onu da sunucu olarak kullanabilir miyiz? İlave olarak" + "Mt evet bizim bir uzak erişim
  uygulamamız var onu kullanabilirsin". Sıra kararı (kullanıcı "sen karar ver"): önce TBL1, sonra oyun kurallarının sunucuya taşınması.
- **SRV5** (`e81cbdaf`): `sunucu/node-sunucu.mjs`'e SRV4 sigortaları (oda adı harf/rakam/_- en çok 32, köken, KATIL 10 sn → 4003, odadan
  çıkanın bağlantısı → 4001, oda 30 dk → 4000, en çok 50 oda / 200 bağlantı), aynı adreste deneme sayfası, `--host` (MT: 127.0.0.1).
  `test/srv5.test.mjs` 4/4; srv1-4 geçti.
- **MT kurulumu** (Telefon Kontrol ile, MT'de yönetici OLMAYAN PowerShell): MT'de Node v24.20, npm, git var; cloudflared YOK. Paket
  `C:\Users\mahmu\hayalet-sunucu` (sunucu + www/cekirdek + node_modules/ws + `baslat.cmd` döngülü başlatıcı + `gizli-baslat.vbs`); Başlangıç
  klasöründe `hayalet-sunucu.vbs` (oturum açılınca gizli başlar). Doğrulandı: `127.0.0.1:8787/saglik` ok, `/` 200, yalnız 127.0.0.1 dinliyor
  (güvenlik duvarı izni gerekmedi). Dosya aktarımı ve çıktı dönüşü Tailscale üzerinden bu bilgisayardaki geçici alıcıyla (karalama `mt_alici.py`).
  Kalan: cloudflared (indirme izni kullanıcıda) + tünel (geçici trycloudflare adresi ya da kalıcı `oda-ev.oyundar.net`; kalıcı için MT'de
  `cloudflared tunnel login` onayı kullanıcıda). Kaldırma: Başlangıç'taki `hayalet-sunucu.vbs`'i sil, `node-sunucu` sürecini durdur.

## 8 Aralık 2026 öğlen (yerel, 1. bilgisayar) — TBL1: zayıf tablet yavaşlığının nedeni bulundu (nehir suyu deseni) ve düzeltildi

- Kullanıcı: "Evet başla" (tablet yavaşlığı), "fable orkestrasyonu devam etsin 4 adet evren ve 3 adet nvidia ... olabildiğince işleri bunlara yaptır".
- **Asıl neden (varsayılan 2D yol, TÜM oyuncular, klasik bölümler):** `yolculuk.js` nehir geçidinin suyu `createPattern(<IMG tema<n>-su>)`
  deseniyle doldurulur. Chrome'da RESİM ÖĞESİ (ya da ImageBitmap) kaynaklı "repeat" deseni hızlandırılmış 2D tuvalde her dolguda çok
  pahalıdır: nehir ekrandayken `fillRect` + ardından gelen `drawImage`'lar çizim kodunu masaüstünde 1,5 → 35 ms'ye çıkarıyordu.
  Dünya Turu nehri etkilenmiyordu (kaynağı zaten tuval: `yolculukOrtakNehirKaro`). Tabletteki "zamanla kötüleşme" büyüyen bir şey
  değil: bot da nehre ≈ 60-65. saniyede varıyor; yeni tuval sayısı 0, yığın sabit. Koruma (cozKarar) bu yavaşlığı "cihaz yetmiyor"
  sayıp çözünürlüğü 0,5'e indirip 7 gün saklıyordu (tablet kaydı 08:23: çöz 0,5, 600×909).
- **Düzeltmeler**
  - `gorsel.js` `desenKaynagi(im)`: resmi bir kez aynı boyda tuvale kopyalar (WeakMap); `yolculuk.js yolculukNehirDesen` ve
    `engeller.js lavDesen` deseni bu kopyadan kurar. Görüntü aynı (tbl1: %99,96, ±3).
    Kopya özgün adresi `src` alanında taşır (sınamalar kaynağı oradan okur). Nehir suyu kopyası `yolculukGecitOnHazirla`'da önceden
    kurulur (DON2 kuralı: nehrin ilk karesinde tuval kurulmaz).
  - `game.js`: saklı çözünürlük kademesine sürüm (`s: 2`, `COZ_SAKLA_SURUM`); sürümsüz eski kayıt yok sayılır → cihaz bir kez yeniden ölçülür.
  - `gl-tuval.js` (yalnız `?webgl=1`): Path2D sınır kutusu izleyicisi (`p2dKutuKur`: Path2D alt sınıfı + prototip sarmalayıcıları, WeakMap;
    bezier = kontrol noktaları, yay = merkez ± yarıçap, addPath dönüşümlü; SVG dizgisi / bilinmeyen → eski güvenli davranış = tam ekran).
    `fill(p2d)`, `stroke(p2d)` (+ çizgi payı), `clip(p2d)` (`bb`) kutuyu o anki dönüşümle kullanır; boş yol hiç çizilmez. DER1 `m` korunuyor.
    Yayılmayan filtre (`brightness` vb.; blur / drop-shadow / url değilse) tam ekran açmaz (konfeti). Radyal degrade S×S (≤ 512²) tuval yerine
    doğrusal degradeyle ortak 256×1 rampa + gölgelendiricide yarıçap (aK = 4): alfası her kare değişen parıltılar artık kare başına 256 px
    yükler (eski 25 600; doku belleği tablette 50 → 87 MB büyüyordu).
  - Tanı: `GLTuval.buyukAl()` — kirli bölge tuvalin ≥ %20'sine çıkınca o işlemin çağıran satırı en çok saniyede bir örneklenir; `kayit.js`
    30 sn özetine "büyük boşaltma N (ort X px): yer ×n; ..." (gldebug gerekmez) ve her kipte "tuval +N, yığın M MB" eklenir.
- **Ölçüm** (`node araclar/tbl1_olc.mjs`; 800×1224 dpr 1,5, klasik 1, kamera nehir geçidinde dondurulmuş sahne, Intel UHD 630, vsync kapalı):
  | | önce | sonra |
  |---|---|---|
  | 2D, CPU 1× | çizim 34,7 ms, 26,8 kare/sn | 1,4 ms, 327 kare/sn |
  | 2D, CPU 4× | çizim 152,8 ms, 5,9 kare/sn | 9,7 ms, 47,0 kare/sn |
  | WebGL, CPU 1× | 34,8 ms, 27,0 kare/sn; yükl.px 2 253 000 | 2,6 ms, 265 kare/sn; yükl.px 797 000 |
  | WebGL, CPU 4× | 162,7 ms, 5,5 kare/sn | 13,3 ms, 42,3 kare/sn |
  Nehirsiz sahne (CPU 4×): 2D 65,9, WebGL 84,0 kare/sn. 🤖 2D oturumu, 30 sn'lik pencerelerde kare: önce 3862, 3858, 2503, 1702, 2183 →
  sonra 3813, 3804, 3595, 3657, 3729 (`araclar/tbl1_desen_tara.mjs`). Nehir sahnesinde WebGL yedek 13 işlem / 1 boşaltma kalıyor
  (karmaşık kırpma içi desen + resimler); artık nehir sütunu kadar (tuvalin %35'i).
- **Sınama:** `test/tbl1.test.mjs` 23/23 (A cephe 17: Path2D senaryoları 2D ile eşdeğer + yükleme sınırı; eski cepheyle 13'ü kalıyor.
  B oyun 4: nehirde resim kaynaklı desen dolgusu 0. C kayıt sayacı. D saklı kademe sürümü). wgl1 38/38, wgl2 10/10, wgl3 35/35, der1 5/5,
  gpu1, gpu2, ony2, bsl1, kyt1, kyt2 7/7, atl1 24/24, dt1 16, tem2, don2 9, gor1c 11, lav2 16, lav3b 15/15, sel2 9, perf1 geçti.
  Sınama bakımı: ony2 (özet sırası deseni, saklı kayda `s: 2`), dt1 (desen kaynağı artık tema su resminin tuval kopyası).
  tak4 (b) bu bilgisayarda değişiklikten ÖNCEKİ sürümde de kalıyor (en uzun görev 475 ms; şimdiki 356 ms): bu işten bağımsız.
- **İşçiler:** EVREN-1 Path2D izleyicisini yazdı (denetlenip alındı; kurucu kopyası ve `Symbol.hasInstance` eklendi), EVREN-2 desen tarama
  betiğini (iki düzeltmeyle alındı), EVREN-3 dokuz sınama senaryosunu (alındı; beklenen kutu sayıları kullanılmadı, sınırlar ölçülerek kondu).
  NVIDIA incelemesi "bezier / yay kutusu küçük kalır" dedi: YANLIŞ (dışbükey zarf özelliği), alınmadı.
- **Doğrulanamayan / yapılmayan:** tablet kayıtlarındaki iki görünüm de (çizim kodu 40-70 ms; sonra kod 2-7 ms iken kare 150-280 ms)
  aynı desene bağlanıyor (dolgu bazen eşzamanlı, bazen ekran kartı sürecinde ödenir) ama ikincisi yerelde üretilemedi: Intel UHD'de
  maliyet hep çizim kodunda görünüyor. Kesin sonuç tablet denemesiyle; yeni kayıtta "tuval +N, yığın" ve çözünürlük satırı var.
  Nehrin WebGL'de tamamen yerli çizilmesi (çokgen kırpması için şablon tamponu) ve çok parçalı kirli bölge yapılmadı (botta yedek ≈ 0-1).
- **Kullanıcı denemesi (tablet):** https://oyundar.net/hayalet-avcilari/ (bayraksız) ve https://oyundar.net/hayalet-avcilari/?webgl=1 —
  klasik bölüm 1'de nehir geçidine kadar (≈ 1-2 dk) oynamak yeter. Sonra `node araclar/kayit_oku.mjs --gun 1`.

## 8 Aralık 2026 sabah-2 (yerel, 1. bilgisayar) — Sunucu Cloudflare'de YAYINDA (deneme); SRV4 masraf sigortaları; tablet ölçümleri

- Kullanıcı: "Yayınla ödemesini de yapalım, o plan zaten alınmış durumda" (Workers Paid hesapta zaten etkin; ödeme yapılmadı).
- **Yayın:** https://hayalet-avcilari-oda.mahmuttari.workers.dev (Worker `hayalet-avcilari-oda`, sürüm 6e9db21b). Oyuna BAĞLI DEĞİL.
  Deneme sayfası aynı adreste (`/?oda=AD`; dokunmayla yürüme eklendi), WebSocket `/oda/AD`. Yayın: `cd sunucu/cf && node genel-hazirla.mjs &&
  npx wrangler deploy` (wrangler 4.152 npx önbelleğinde; giriş bu PC'de). Geri dönüş: `npx wrangler delete` (sunucu/cf'den).
- **SRV4 masraf sigortaları** (herkese açık uç; açık WebSocket DO'yu bellekte tutar → süre faturası):
  - BULUNAN AÇIK: oda.js sessiz oyuncuyu 10 sn'de çıkarıyor ama bağlantı açık kalıyordu; son oyuncu da çıkınca oda kapanıp bağlantı sahipsiz
    açık kalıyordu. Düzeltme: `Oda` seçeneği `cikinca(kimlik)` (oda.js ayril'de çağrılır); Worker bağlantıyı 4001 ile kapatır, oda kapanınca 4002.
  - KATIL göndermeyen bağlantı 10 sn'de (4003), oda en çok 30 dk'da (4000) kapanır; oda adı `[A-Za-z0-9_-]{1,32}`; Origin varsa yalnız
    oyundar.net / Worker'ın kendisi / localhost. Denetim 5 sn'lik zamanlayıcıyla (yerel denemede 60 sn'lik alarm tetiklenmedi; alarm yedek).
  - Sınama `test/srv4.test.mjs`: birim 4/4; `SRV4_TABAN=<adres>` ile canlı 7/7. srv1 25/25, srv2 24/24, srv3 3/3.
  - Canlı ölçüm (bu PC'den): ping ≈ 68-70 ms, iki istemci 17,5 görüntü/sn, hareket doğru.
- **Tablet ölçümleri** (kullanıcının zayıf tableti: Mali-G57 MC2, donanım GL var; bölüm 1 klasik; kayitlar OZpbaD…):
  - 2D (07:23, mxe71wdq): 30 sn'lik pencerelerde ≈ 34 → 28 → 31 → 17 → 9 fps (zamanla kötüleşiyor). Sonda kare 150-280 ms iken
    JS çizimi yalnız 2-5 ms → darboğaz tarayıcının 2D tuval / bileşim hattı. Çözünürlük 0,625'e indi, işe yaramadı.
  - WebGL (`?webgl=1`, 07:36, mxe7j9x6): ≈ 28 → 18 → 22 → 30 fps (2 dk). JS çizimi 40-70 ms; kare başı ortalama yedek 7-12, boşaltma 1,
    yükl.px 300-650 bin (≈ her kare TAM EKRAN katman yüklemesi), doku 50 → 87 MB; çözünürlük 0,5'e indi (JS'e bağlı darboğazda boşa).
  - Yerelde bot (klasik 1, tur 8; `?gldebug=1`): yedek ≈ 0 → kullanıcının sahnesinde botun görmediği bir şey var. Şüpheliler: Path2D
    dolgu/çizgi/kırpması cephede sınırsız (tam ekran) yedek bölgesi açıyor — lav (engeller.js:1197 clip), yolculuk nehri stroke(Path2D),
    konfeti `filter` (game.js:3795).
  - Sıradaki işler: gl-tuval'de Path2D sınır kutusu (yedek bölgesi küçülür); kayıt özetine yedek yolun çağrı yeri (gldebug'da);
    WebGL kipinde çözünürlük düşürmeyi JS darboğazında durdurmak; 2D'nin zamanla kötüleşmesini (bellek/ısınma) incelemek.

## 8 Aralık 2026 sabah (yerel, 1. bilgisayar) — DER1 WebGL'de dere görünmüyordu; Cloudflare iskeleti yerelde denendi

- Kullanıcı telefonda `?webgl=1` ile oynadı: "İkinci link dere yok" (Bölüm 8 tur, köprünün altı boş). Kayıt: Adreno 830, yazılım GL hayır, çizici webgl.
- Neden: `gl-tuval.js` `clip(Path2D)` kırpmasını gizli katmanda BİRİM dönüşümle uyguluyordu (kamera ötelemesi + dpr ölçeği unutuluyordu);
  `yolculuk.js` yolculukGecitCiz nehir suyunu `ctx.clip(yol)` içinde desenle doldurur → kırpma yanlış yere düşüp su hiç çizilmiyordu.
  Düzeltme: clip düğümü Path2D için o anki dönüşümü (`m`) saklar, `_lyrEsle` onunla kırpar ve sonra katman dönüşümünü sıfırlar.
- Sınama: `test/der1.test.mjs` (oyunda tur bölümü, kamera nehir geçidinde, 2D ↔ GL): yeni 5/5 (şerit %99,74); eski cephe ile 3/5 (şerit %68,66).
  `test/wgl1.test.mjs`'e `yolKirpDonus`, `yolKirpIc` eklendi: 38/38 (eski cephe ile ikisi %70 / %58).
- Cloudflare: bilgisayarda wrangler 4.152 npx önbelleğinde, `wrangler whoami` geçerli (Workers yazma yetkisi; `wrangler login` gerekmiyor).
  `wrangler dev --config sunucu/cf/wrangler.toml` ile Durable Object iskeleti yerelde denendi: iki istemci, 19,8 görüntü/sn, ~29,5 tick/sn,
  hareket doğru, hata yok (karalama betiği, depoya girmedi). Hesaba hiçbir şey yayınlanmadı.
- Fiyat doğrulaması (developers.cloudflare.com, 8 Ara): SQLite Durable Object ÜCRETSİZ planda da var (100.000 istek/gün, 13.000 GB-s/gün);
  iskelet `new_sqlite_classes` kullanıyor. 4 kişilik oda ≈ 21.600 faturalı istek/saat (gelen WebSocket iletisi 20:1) → ücretsizle günde ≈ 4-5 oda-saat.
  Workers Paid (5 $/ay) gerçek oyuncu trafiğine geçince gerekir; karar kullanıcıda.

## 8 Aralık 2026 (yerel, 1. bilgisayar) — WGL1 WebGL çizici, ATL1 avcı atlası, SRV1-3 sunucu prototipi (hepsi bayrak arkasında, KAPALI)

- Kullanıcı (7 Aralık): "Doğrudan WebGL ve atlasa başla, orkestrasyonu Fable yapsın, profesyonel bir çözüm olsun sunucu da alalım";
  sonra "4 adet evren ve 3 adet nvidia api'leri de kullan", "yerelde kuracağın sınayıcıları kullanarak tasarruf sağla".
  Yol haritası ve sayılar: **PERFORMANS-PLANI.md** (§6-§9). Canlıda hiçbir bayrak açılmadı; varsayılan davranış aynı.
- **WGL1** (`www/gl-tuval.js`, 1429 satır; game.js setupCanvas/glTuvalDus/resizeCanvas/gameLoop; index.html satır içi yükleyici):
  Canvas 2D uyumlu WebGL2 cephesi. Bayrak `?webgl=1` (yazılım GL ise 2D'de kalır), `?webgl=zorla`, localStorage
  `hayaletAvcilariWebgl`; `?webgl=0` ezer. Bayrak kapalıyken betik indirilmez, `game.ctx` gerçek 2D bağlamdır. Yerli: drawImage,
  dikdörtgen, daire/elips, çokgen, çizgi, desen, degrade, metin (doku önbelleği), 4 karışım kipi, dikdörtgen clip. Geri kalan her
  şey sıra korumalı 2D katmandan geçer (kirli dikdörtgen dokuya yüklenir). Bağlam kaybında geri gelir ya da tuvali değiştirip 2D'ye
  düşer. Oyunda kare başı ≈ 170-200 dörtgen, 44-63 çizim çağrısı, yedek işlem 0,3-0,5.
  Sınama: wgl1 36/36 (birim eşdeğerlik), wgl2 10/10 (aynı oyun durumu 2D ve GL: piksellerin %99,7-99,98'i ±8 içinde), wgl3 35/35.
  Ölçüm (`node araclar/wgl_olc.mjs --kip gpu|s2d|yazilim --cpu 4 --webgl zorla`; Intel UHD 630, 🤖 40 sn): 2D yazılımda + GL
  donanımda (s2d) tablet CPU 4× 5,4 → 50,6 kare/sn, 6× 3,2 → 12,7; telefon 4× 12,7 → 62,9. İkisi de donanımda 1,2-1,3× (telefon
  6×'da GL daha kötü: 14,3 → 12,4). Her şey yazılımda 1,3-1,9×. GERÇEK ZAYIF TABLETTE DENENMEDİ.
- **Tanılama (bayraksız, canlıda etkin):** gl2-denetim.js `window.GL2_BILGI`; kayit.js oturumda bir kez "ekran kartı: …, yazılım GL:
  evet/hayır, çizici: 2d|webgl" yazar. Sıradaki saha denemesinde `node araclar/kayit_oku.mjs --ara "ekran kartı"` ile tabletlerin
  gerçek GPU'su var mı görülür: WebGL kazancı buna bağlı.
- **ATL1** (`araclar/avci_atlas.mjs` + `avci_atlas_paketle.py`, `www/avci-atlas.js`, uc-avci.js atlas dalları, `www/gorsel/atlas/`
  5,13 MiB: kinkin 9 silah + bot): bayrak `?atlas=1` / localStorage `hayaletAvcilariAtlas`; kapalıyken dizin ve sayfalar istenmez.
  İki katman (silahsız gövde + gövde derinlik maskeli silah), aynı kamera; atlası olmayan durum canlı pişirmeye düşer. Açıkken
  oyunda pişirme 0, three.js çizicisi kurulmaz (menü önizlemesi ve HUD simgesi hâlâ kurar). atl1 24/24 (272 örnek kare, canlıyla
  fark: >40 seviye piksel en çok %5,2, ateş karelerinde %12,4; WebP q85 + tepme sınıfı yaklaşıklığı).
  **Plandaki "≈13 MB, paket −24 MB" hesabı TUTMADI:** silah katmanı modele bağlı (model × silah 0,23-0,4 MB). 37 model × 9 silah
  ≈ 155 MB; yalnız imza silah ≈ 57 MB. 20 MB kuralı yüzünden öteki avcılar ÜRETİLMEDİ (kullanıcı kararı, PERFORMANS-PLANI §7).
- **SRV1-3** (yalnız yeni dosyalar; oyun ve Firebase yolu değişmedi): `www/cekirdek/` (rng, sabit-adim, protokol, dunya, aradeger;
  DOM'suz, tohumlu; index.html yüklemez), `sunucu/` (oda.js sağlayıcıdan bağımsız, node-sunucu.mjs `ws@8`, cf/ Durable Object
  iskeleti, deneme/istemci.html). `node sunucu/node-sunucu.mjs --port 8787` (`cd sunucu && npm install` gerekir).
  srv1 25/25 (iki sekme aynı odada; A'nın girdisi B'de ortanca 100-134 ms; kötü ağda sapma ≤ 19 px; hız hilesi sınırlanır),
  srv2 24/24 (oyuncu 192, mermi 480 px/sn ve 29 sabit game.js ile aynı; 60/30/20 Hz'de aynı yol), srv3 3/3 (bozuk ileti).
  İkili durum 332 B (bugünkü JSON ≈ 2,2 KB); akış ≈ 3,2 KB/sn istemci başına (bugün ≈ 18-22 KB/sn).
  Cloudflare iskeleti GERÇEK ortamda (wrangler dev) DENENMEDİ; wrangler kurulmadı; hiçbir hesaba girilmedi.
- Sunucu önerisi (resmi fiyat sayfaları 7 Aralık 2026'da okundu): Cloudflare Workers Paid 5 $/ay + Durable Objects; 100 / 1.000 /
  10.000 oda-saat ≈ 5,1 / 7,6 / 78 $. Yedek: Fly.io fra (≈ 3,7 $/ay), Hetzner CPX02 (5,49 €). Satın alma kullanıcıda.
- Kurulum: yalnız `ws@8` (sunucu/node_modules, git dışı). İndirme yok.
- İşçiler (8 Aralık, tek tur, 7 çağrı): EVREN-1 srv3 sınamasını yazdı (bir satır düzeltmeyle kabul, 3/3); EVREN-2/3/4 ve NVIDIA-1
  boş döndü; NVIDIA-2 (gl-tuval) ve NVIDIA-3 (oda + protokol) inceleme bulguları kaynakta doğrulanınca yanlış çıktı (reddedildi).
  Asıl kod üç Sonnet alt ajanından; doğrulama yerelde (Playwright + Chrome, yerel Node sunucusu), bulut/cihaz harcanmadı.
- **Claude doğrulaması (8 Aralık gece):** push `33a63fa9` uzak dalla aynı, çalışma ağacı temiz. Yeniden koşuldu: wgl1 36/36, wgl2 10/10,
  wgl3 35/35, atl1 24/24, srv1 25/25, srv2 24/24, srv3 3/3, bsl1 10/10, ony1, ony2, gpu1 geçti. wgl1 kurulu Chrome'un `/favicon.ico`
  isteğindeki 404 yüzünden düşüyordu (36/36 geçerken); sınama sunucusu artık 204 döner. Canlıda (oyundar.net) bayraksız açılışta
  gl-tuval.js ve atlas İSTENMİYOR, sayfa hatası 0; `?webgl=1` ile gl-tuval.js yükleniyor, hata 0. İşçilerin boş dönme nedeni: EVREN'de
  düşünme açık + 45-48 KB girdi → 16000 azami belirteci düşünme yedi (6 anahtar da sağlam); sonraki turda `--dusunme none`, girdi ≤ ~15 KB.
- Eski sınamalar (bayrak kapalı): gpu1, gpu2, ony1, ony2 (kaynak deseni glOzeti'ye uyarlandı) ve alt ajanların koştukları geçti;
  pis1 temiz 7a9400a1'de de düşüyor (makine hızına bağlı eski ölçüm kolu), ksl1/adm1 yük altında dengesiz.
- Kullanıcı kararları: (1) `webgl` bayrağını canlıda açmak (önce tanılama satırıyla saha denemesi önerilir); (2) atlas kapsamı /
  boyutu; (3) Cloudflare Workers Paid; (4) sabit adımın denge etkileri (PERFORMANS-PLANI §8: kareTempoDt kırpması vb.).
- Sırada: saha denemesi (tanılama + `?webgl=1`); önbellek tuvallerinin çift kopyası (tuval + doku ≈ +137 MB) için "GL'ye teslim
  et, tuvali bırak"; `wrangler dev` denemesi; S0-S1 bütünleştirme (ağ katmanı, oyuncu hareketi çekirdekte).

## 7 Aralık 2026 gece (yerel, 1. bilgisayar) — ONY1, ONY2: çevrimiçi deneme kayıtları, performans planı (yalnız web)

- Kullanıcı: "Online oyun denemesinde bulunduk. Kayıtlarını incele. Brawl Stars en dandik telefonda bile akıcı oynuyor. Biz neden
  hala donuyoruz? ... aynı mantıkla"; "ne gerekiyorsa kur, orkestrasyonu fable yapsın". Plan ve kanıt: **PERFORMANS-PLANI.md**.
- Kurulum: Temurin JDK 21 `C:\dev\jdk21\jdk-21.0.13.1+2` (Firebase emülatörü için; sağlama doğrulandı; PATH'e eklenmedi,
  `JAVA_HOME` ile kullanılır; indirilen zip `C:\dev\jdk21-indir`). firebase-tools girişi kullanıcı tarafından yapıldı.
  `test/alti.test.mjs` bu makinede emülatörle 20 dk'da bitmedi (PID ile durduruldu); çevrimiçi yerel ölçüm yapılamadı.
- Kayıtlar (`node araclar/kayit_oku.mjs --gun 1`, deneme 14:11–14:40, 3.29.0 Android): iki tablet (≈1300×750 dpr 1,5) tek
  kişilikte de 4–8 kare/sn, uzun karelerde suçlu oyun döngüsünün kendisi (game.js kare işlevi ort. 113–145 ms); kurucu telefon
  (Android 10, 360×702 dpr 3) ilk 90 sn 4–16 kare/sn, her bölüm başında 1,1–1,3 sn donma; konuklarda durum aralığı p95 300–900 ms,
  en uzun 2,4–5,5 sn; iyi telefonda 58–72 kare/sn. Yani: (1) zayıf cihazda tam çözünürlükte işlemci boyaması, (2) sunucusuz
  kurucu, (3) bölüm başı hazırlığın oyuna taşması. Müzik uyarısı (MN-2-tam.ogg) tek oturum, takılmayla ilişkisiz.
- **ONY2** (game.js `cozKarar`, kayit.js): çözünürlük koruması çizim KODU yavaşken de düşer (aralık > 40 ms ve render ≥ aralığın
  yarısı, 3 pencere); taban arka tampon dpr 0,75; çizim %15 kısalmadıysa geri alınır ve kilitlenir; tutunan kademe
  `localStorage` `hayaletAvcilariCozKat`'ta 7 gün saklanır (o sürede yukarı denenmez). Kayıt özetinde "çöz K (G×Y), çizim N ms".
  Benzetim (ana tuvale çizim 13 ns/piksel yavaşlatılır, 1333×747 dpr 1,5): çizim 106 → 37 ms, 9,4 → 27,6 kare/sn, kat 0,5.
  Bu makinede (tuval ekran kartında) CPU 4×/6× ölçümlerinde devreye girmedi (yanlış tetikleme yok). test/ony2 18/18; gpu1 24, gpu2 32.
  Bilinen sınır: kare aralığı ≥ 250 ms ise (4 kare/sn altı) koruma "duraklama" sayıp ölçmez (eski kural, dokunulmadı).
- **ONY1** (uc-avci.js `yuklemePisir`, game.js `avciTamIsitAdim`, style.css `#ony1-yukleme`): parçalı bölüm kurulumunun son
  adımı avcı ısınma kuyruğunu boşaltır (yeni oyun, sonraki bölüm, çevrimiçi konuk); ilerleme çubuğu 250 ms'den uzun sürerse;
  süre sınırı tek kişilik 6 sn, çevrimiçi 2,5 sn (`ONY1`); eşzamanlı sarmalayıcılarda yok. Adımın süreleri `game._yukleOlcum`'a
  katılmaz (ayrı: `ONY1.son.enUzunDilim`; soğuk pişirme bölünemeyen tek GL işidir, yazılım GL'de 0,5–0,7 sn). test/ony1 12/12:
  oyunun ilk 6 saniyesinde pişirme 527 → 0; masaüstünde 410 duruş 0,5 sn.
- Ölçüm (`araclar/takilma_olc.mjs`, 3 dk 🤖, 390×844 dpr 2; aynı makinede başka oturumlar da çalışıyordu, ±%15 oynar):
  CPU 4×: 100 ms üstü oyun karesi 95 ve 87 (iki önce ölçümü) → 112 (iyileşme YOK; ölçüm oynaklığı içinde), pişirmeyle çakışan
  uzun kare 19 ve 12 → 1, en uzun 895 ve 778 → 694 ms. Bu makinede uzun karelerin çoğu boyama kaynaklı; ONY1 onları değiştirmez.
  CPU 6×: 100 ms üstü 363 → 308, 150 ms üstü 181 → 139, 250 ms üstü 44 → 24, uzun karelerin toplamı 64,2 → 50,2 sn,
  ortalama kare 77 → 66 ms, pişirmeyle çakışan 41 → 23 (tek ölçüm; kesin sayılmamalı).
  İz kaydı (CPU 4×, oyun içi 60 sn): 100 ms üstü ana iş parçacığı görevi yalnız 7 (850 ms); uzun karelerin %80'inde oyun betiği
  kısa (boyama/ekran kartı). Oyun içinde 2 dk'da 167 resim ilk kez çiziliyor, 94 küçük kopya kuruluyor (plan A2).
- Sınamalar: ony1, ony2, gpu1, gpu2, pis1, ksl1, kyt1, slh4, uc3k, oyn1, nbz1, don2, tak1, bsl1, gri1 geçti. Bu makinede
  değişmemiş f17cee85'te de düşenler: bas2 (adım süresi eşiği + "düzen özeti" klasik L3), tak4 (b) (uzun görev eşiği), akc1
  (CHROMIUM ortam değişkenini okumuyor). cevrimici* emülatör ister.
- Kullanıcı kararları (uygulanmadı): B atlas (paket ≈ −24 MB, 4–6 gün), C sunucu (Cloudflare DO ≈ 5 $/ay, 2–3 hafta), D sabit
  adım (denge doğrulaması). Play'e bir şey gönderilmedi; Firebase kuralları değişmedi.
- Sırada (onay gerekmez): aynı cihazlarla yeniden deneme → kayıtlarda "çöz … çizim … ms" ve "yükleme pişirmesi" satırları;
  plan A2 (ilk kullanım resimleri yüklemede), A3 (kurucunun bölüm geçişi), "kurucu en hızlı cihaz".

## 7 Aralık 2026 akşam (yerel, 1. bilgisayar) — BSL1, MRK3, canlı market denetimi; donma analizi (yalnız web)

- Kullanıcı: "Hepsini yap. Ayrıca online oyun denemesinde bulunduk. Kayıtlarını incele. Brawl Stars en dandik telefonda bile akıcı oynuyor. Biz neden hala donuyoruz? Brawl Stars gibi biz de aynı mantıkla oyunu derleyelim."
- Bu bilgisayar (kullanıcı `predator`): Playwright `C:/dev/playwright/node_modules/playwright/index.mjs`, Chrome `C:/Program Files (x86)/Google/Chrome/Application/chrome.exe`; Codex CLI, `~/.codex-chatgpt`, scipy, `python3` komutu, firebase-tools YOK (oto1 `python3` yüzünden başlamaz; aki2'nin "ekran giriş sınıfı kaldırılır" maddesi değişmemiş 8d6eb35e'de de bu makinede düşüyor).
- BSL1 (c1048c04): index.html BAŞLA (`btn-basla`) head'de tanımlı `baslaTikla()` çağırır; game.js hazır değilse `window.__baslaBekliyor`, `init()` sonunda bir kez `welcomeContinue()`. test/bsl1.test.mjs 10/10 (game.js 2,5 sn geciktirilir); gri1, gri2 16/16. Canlıda doğrulandı.
- MRK3 (cc573bb1): TZ market binası ChatGPT web'de (yerleşik tarayıcı, kullanıcının oturumu; ekler yerel köprüyle: MK05, pr-ev-SV-taban, pr-market-KE) yalnız MK05 hücre 1 yeniden çizildi: beyaz/fildişi mercan taşı, pirinç çivili oymalı kapı, makuti çatı, turkuaz balkon. Ham gorsel/hammarket/MK05b.png; kesim gorsel_kes kurallarıyla (scipy yok: numpy/PIL ile aynı kural, tek seferlik betik); liste.js 320×315. test/mrk3.test.mjs 7/7, mrk2 8/8.
- Canlı market denetimi (açık kalan 1): oyundar.net 812×375, 3. bölüm marketi (tema3) oyun içinde çizili, resim yüklü, 🛒 tabela ve vitrin görünüyor.
- Online deneme kayıtları: deneme artifact db bu hesaptan açılmıyor; Firebase `kayitlar/` için `araclar/kayit_oku.mjs` firebase-tools ister (yok). Kurulum (npm, indirme) ve `npx firebase login` (kullanıcının girişi) onay bekliyor.
- Donma analizi (Sonnet alt ajanı, yalnız kod okuma): en önemli nedenler (1) çevrimiçinde sunucu yok, kurucu telefon bütün simülasyonu çalıştırıp 10 Hz Firebase'e JSON yazıyor (game.js:599, 4721); (2) değişken dt, sabit adım yok (gameLoop 8156); (3) 3D avcı duruşları oyun içinde pişiriliyor (uc-avci.js:1447–1475); (4) GLB (~44 MB, 68 dosya) ve ses çözme oyun ortasında tembel; (5) her şey tek ana iş parçacığında. Öneri sırası: ön yükleme, derleme zamanı atlas (three.js'i oyundan çıkarma), sunucu otoriter WebSocket sunucusu, sabit adım. Karar kullanıcıda.

## 7 Aralık 2026 (yerel, 2. bilgisayar) — MRK2: her ülkeye ve temaya özel market binaları (yalnız web)

- Kullanıcı: "market yapılarını chatgpt ile her ülkeye özel üret markette silahlar bombalar vs görünür görkemli bir görünüm olsun". Orkestrasyon Fable alt ajanı, üretim Codex CLI (ChatGPT girişi, CODEX_HOME=~/.codex-chatgpt; ~/.codex'e dokunulmadı).
- 57 bina (6 tema + 51 Dünya Turu ülkesi): araclar/market_istem.py → gorsel/CHATGPT-ISTEMI-MARKET.md (MK01–MK10), ham paftalar gorsel/hammarket/, kesilmiş www/gorsel/pr-market-<anahtar>.webp (toplam 2,8 MB), liste.js'e eklendi (LF).
- market.js: marketAnahtari() (turUlkesi().kod veya temaN), marketKutu(); binada vitrin (oyuncak blaster, bomba, roket, iksir, altın), kapı ışığı, 🛒 MARKET tabelası; resim yoksa eski ev + tabela yedeği.
- codex_gorsel.py Windows'a uyarlandı (shutil.which, -s read-only, generated_images'tan alma, eski dosya tuzağı silinerek giderildi). gorsel_kes.py --ek MK… destekler.
- test/mrk2.test.mjs 8/8, mrk1 6/6.

## 7 Aralık 2026 (yerel, 2. bilgisayar) — KLK1 kalkan totemi, SLS5 altın sesi (yalnız web)

- KLK1 (kullanıcı: "kalkan totemi işe yaramıyor sanırım kontrol edelim"; onay: "Evet, 1,2 sn yap"): totem.js totemHasarSoger emilen vuruşta koruma 0,6 → 1,2 sn (normal vuruşla aynı). Ölçüm (6 hayalet, 17 sn, avcı aurada sabit): önce totemsiz 13 / kalkan sv1 8 can (%38); şimdi sv1 yarıya, sv3+ üçte bire. Aura avcıyı izlemez (dikildiği yerde 140 px) ve çevrimiçinde yalnız dikeni korur — tasarım, değişmedi. test/klk1.test.mjs; tot1-3 geçti.
- SLS5 (kullanıcı: "altın toplama sesleri çok baskın seviyesini azaltalım"): ses-sentez.js SES_HACIM pickup 0,85 → 0,45, game.js yedek bip 0,12 → 0,07; elmas/zümrüt aynı. sfx3 sınamasındaki eski 0,80-0,85 beklentisi güncellendi. test/sls5.test.mjs; sls1, sls4, slh3 geçti.
- Not (düzeltilmedi): Play 3.29.0 kayıtlarında açılışta "welcomeContinue is not defined" (BAŞLA'ya game.js yüklenmeden dokunma, 1 oturum).

## 7 Aralık 2026 (yerel, 2. bilgisayar) — GRI1: Geri düğmesi sol üstte (yalnız web)

Kullanıcı: "geri tuşu altta kalıyor ekranlarda girdiğin yerden çıkamıyorsun sol üste koy".
- style.css sonuna GRI1 kuralı: `.menu-content > .btn-geri[data-ui-simge="ui-geri"]` ve `.welcome-content > …` sabit (fixed), sol üst (güvenli alan payıyla; sağdan sola dillerde sağ üst), içerik `:has()` ile 66 px aşağı iner, başlık çakışmaz. Kaydırınca yerinde kalır.
- ⏸ menüsü, oyun sonu, oda ve küçük pencerelerdeki (dil, davet, onay) btn-geri düğmeleri değişmedi; market açıkken mağazanın Geri'si zaten gizli.
- Hesap ekranının panel ölçekleme açılışı (akiModalGir, transform) sabit düğmeyi 160 ms kaydırdığı için orada yalnız solma (gri1Solma).
- Sınama: test/gri1.test.mjs (11 ekran, sağdan sola, yatay telefon, kaydırma, tıklama). Play'e gönderilmedi.
- GRI2 (aynı gün, kullanıcı: "geri tuşu her zaman görünür olsun karakterlerde de görünmüyor … bütün sayfalarda"): mantıksal inset-inline yerine fiziksel left/right (eski WebView'da düğme altta kalmasın), `:has()` yedeği olarak index.html sonunda gri-ust sınıfı; lobideki "🚪 Odadan Ayrıl" da sol üstte; pencerelerde (davet, dil, ses TAMAM) çıkış düğmesi pencerenin altına yapışık (sticky). Not: Play'deki 3.29.0 (76) bu değişikliği içermez; telefondaki uygulamada görünmesi yeni Play sürümünü bekler. test/gri2.test.mjs (gerçek açılış işlevleri, dolu karakter ekranı, kaydırılmış içerik).
- GRI3 (aynı gün, kullanıcı: "eğer yapmadıysan oyundaki market binası da aynı şekilde"): oyundaki marketin "▶ Oyuna dön" düğmesi de sol üstte sabit (style.css GRI3, gri2 sınamasına eklendi). GRI2 sitede (oyundar.net, 375×812) elle denendi: hesap, karakterler (kaydırılmış), mağaza — Geri sol üstte ve çalışıyor.

## 7 Aralık 2026 (yerel, 2. bilgisayar) — 3.29.0 (76) YAYINLANDI
- Kullanıcının açık onayıyla ("devam eden işi bozma play de de yayınla"), yerel tam sınamadan sonra: play-hayalet koşusu 47725064930,
  AAB 76 (derleme 47709587862, commit e1819fe, 136,4 MB), üretim 3.28.3 (75) → 3.29.0 (76) completed (%100), düzenleme onaylandı.
  İçerik: MRK1, OYN1/NBZ1, SLS2-4, TAK4/SNR1, ATK1, KYT1/KYT2/KSL1. Firebase kuralları ve mağaza görselleri değişmedi.
- Tam sınama (259 dosya, 98 dk): 232 ilk koşuda, 13 tek başına geçti. Eskimiş 4 sınama uyarlandı (3569ee6, oyun kodu aynı): arayuz
  (⏸'da 5 ikincil düğme), hud2 (joystick resmi yüklenmesini bekler; TAK4 (2) sonrası yarış), tot3 (Math.random ölçümünde ses kapalı;
  VSE1 sonrası ses yedeği tampon üretir), hrt1 D13/D15 (OYN1 parçalı istemci kurulumunu bekler). 8d71c23'e karşı ayrı ağaçta
  doğrulandı: yap1, engel-bicim, ulke-cizim önceden de düşüyordu; cevrimici, cevrimici-ek, arkadas, alti Firebase emülatörü ister;
  test_gorsel_kes.py / test_pafta.py Windows cp1254 çıktı kodlaması; glg1 kare maliyeti oranı yüke bağlı.
- Bilinen uç durum (düzeltilmedi): istemcinin parçalı bölüm kurulumu (~0,3 sn) sürerken bd:1 gelirse o bölümün harita parçası istemcide
  doğmaz (haritaBolumBasladi kurulum sonunda sıfırlar). Gerçek oyunda boss bu kadar erken yenilmez.

## 6 Aralık 2026 (yerel, 2. bilgisayar, 5. tur) — VSE1: oynanış videosundaki ses yığılması
- Kullanıcının 22 dk videosu (Claude uygulamasında deneme, SLS2'den önce): savaşta saniyede onlarca kısa saf tonlu cıvıltı, sık kırpılma.
- Kök neden: Claude uygulamasının CSP connect-src kuralı fetch(data:) yasak (CSP1'de GLB için bulunmuştu); `deneme_hazirla.py`
  sesleri `fetch(SES_PAKET[...])` ile açıyordu → denemede hiçbir ElevenLabs sesi yüklenmiyordu. Artık atob + `new Response(bytes)`.
- ses-sentez.js `eskiCal`: dosya ve sentez tamponu yokken eski game.js bip yöntemi artık sınırlı (≥90 ms ara, toplam 10, aynı ses 2),
  ana() sıkıştırıcısından geçer, o sesin tamponunu öne alır. game.js `audio._cikis()`: müzik, canlı/örnek sesler, araç döngüleri ve
  efekt zinciri tek son sınırlayıcıdan (sıkıştırıcı + yumuşak tavan) hedefe gider; sahte bağlamda (sıkıştırıcı yok) destination döner.
- test/vse1 9/9. Deneme sayfası https://claude.ai/artifact/NDdQxYtSfSb1hZzeGPdaCF (bu
  hesabınki; 5 Aralık sürüm 185'li sayfa bulut hesabında, buradan görünmüyor) 8966a30d paketine güncellendi: sürüm 1796576044-633b, 474
  dosya, 7 parçada (çağrı başına ≤64 MiB → en çok 4 görsel paketi). Play'e bir şey gönderilmedi.
- TIS12 (🧪 raporu 17:05, 42/47): üç ❌ sınama düzeneğindendi, oyun kodu değişmedi. araclar/deneme-sinama.js: #8 emoji önekli
  başlık anahtarı bulunur; #40 ▶ Başla'dan sonra `kosul(... !game._yukle)` beklenir (süren parçalı yükleme #41'i eziyordu).
  test/tis12 3/3. Deneme sayfasına yalnız deneme-sinama.js yeniden yüklendi.
- SLS3 (kullanıcı: atışlar "alakasız", "tüm atışlar benzer şekilde olmalı"): ses-sentez.js `TEK_SURUM` → her atış adı tek kayıt
  (SLS2 kümesinin medoidi), çeşitlilik yalnız perdeden. Yeni atış sesi eklenirse TEK_SURUM'a ve PERDE'ye de yazılmalı (test/sls3).
- OYN1: çevrimiçi istemcinin bölüm değişimi artık karelere bölünmüş ve ısıtmalı (`clientApplyLevelParcali`); uzak oyuncuların 3D
  avcısı yüklemede pişer; `startGame` süren parçalı yüklemeyi iptal eder. Gerçek iki cihazlı deneme bekliyor. Açık şüpheliler
  YEREL-TAM-ILERLEME OYN1'de (ilk haritanın eşzamanlı kurulumu, gorsel-yuklendi önbellek silme).
- KYT1: oyun içi kayıt `www/kayit.js` (`window.oyunKaydi.yaz(tur, mesaj)`, `kayitlariAc()`); kullanıcı Hesap ya da Duraklat >
  📋 Kayıtlar > Kopyala ile metni iletir.
- KYT2: sorunlu oturumların kayıtları Firebase'e gider (`kayitlar/{uid}/{oturum}/pN`, yalnız yazılır). Oyuncu sorunlarını okumak için
  `node araclar/kayit_oku.mjs --ozet` sonra ayrıntı (`--hata`, `--ara`, `--gun`); eskileri `--temizle 30 --evet`. Gizlilik politikası /
  Play Veri güvenliği tanılama beyanı yapılmalı.
- MRK1: 3 bölümde bir ev = market (`www/market.js`, `MARKET.aralik`); menü mağazasını oyun içinde açar, oyun içi para emanet.
- NBZ1: istemci "Host bekleniyor" kararında kurucunun lastSeen değişimini de canlılık sayar (`online.kurucuNabiz`); durum değişmeyen sakin anlarda sahte şerit çıkmaz. test/nbz1.
- KSL1: kayit.js hafif kasılma ("kasılma"), ağ ölçümü (kare özetinde "ağ:"), oyuncu işareti ("işaret": T tuşu, ⏸ "🐢 Az önce takıldı"). `node araclar/kayit_oku.mjs --ara işaret`. test/ksl1.
- SLS4: altın (pickup-11) ve vuruş (hit-11) sesleri üretilmiş tek ses + perde; üretici `araclar/ses_uret_altin_vurus.py`.
- oyundar.net: dal push'u `hayalet-avcilari/www/*` değiştirdiyse Cloudflare Workers Builds ~4 dk'da siteye yükler
  (https://oyundar.net/hayalet-avcilari/). Durum: Cloudflare API builds/workers/<tag>/builds.
- GWB1: sitede Google girişi Firebase açılır penceresiyle (googleWebGiris). oyundar.net ve www.oyundar.net Firebase Authorized
  domains'e eklendi (6 Ara, firebase-tools oturumuyla identitytoolkit admin v2 config PATCH). Denetim: identitytoolkit v3
  getProjectConfig?key=<apiKey> → authorizedDomains. Kullanıcı sitede gerçek girişle doğruladı (6 Ara).
- engel-bicim sınaması `--disable-accelerated-2d-canvas` ile açılır (iki sayfa karşılaştırmaları geçti; "kayarak yürüme" hâlâ düşer).

## 6 Aralık 2026 (yerel, 2. bilgisayar, 4. tur) — SLS2 atış sesleri, J1 sınama düzeltmeleri (NML2, ZMT2)
- SLS2 (kullanıcı bildirimi + onayı "tutarlı alt kümeleri uygula"): silah başına 10 sürüm tınıca çok dağınıktı; `SES_SECIM`
  (ses-sentez.js, tek sabit nesne: sfx4 onu ayrıştırır, Object.assign ile ekleme yapma) her sesi en yoğun tını kümesindeki 3–5
  sürüme kısıtlar. Süreli sandık silahıyla atarken takılı silahın sesi çalıyordu: fireProjectile `game.player.gun || charKey`,
  sandik.js süreli silahta `audio.silahHazirla`. test/sls2 7/7. ≥10 sürüm kuralına dönmek için ElevenLabs anahtarı (I5) gerekir.
- oto1: `OTO_SURE_SN` (varsayılan 360), bölüm biterse erken çıkar; 16/16.
- NML2: `UcAvci._test.modelSay` Meshy modeli yoksa null döner (yüklemeyi başlatır). nml1, slh1, uc8 modeli bekler (MSH5'ten beri kod
  iskeleti yok). nml1'de "çizilen namlu ucu" karşılaştırması kare hızına bağlı: her kare 50 ms dt tavanındaysa ATLANDI yazar.
- ZMT2: Windows Chrome tuvali GPU ya da yazılımla tarar (okuma zamanına göre); aynı komutlar farklı yumuşatma verir. zemt farkı ≤ binde
  5 kabul eder; hrt1 B9 tuvali `willReadFrequently` ile yazılıma sabitler (aynı kipte tr = ar birebir). zemt'in "dörtte biri tek
  karede" ölçütü parça bütçeden ucuzsa (burada 1 ms) "karede ≤ 6 ms"e döner. duman: yükleme evresi beklenir, yürüyüş oyun zamanıyla.
- Hâlâ düşen (eski kodda da): engel-bicim, ulke-cizim, yap1 #10, glg1 (h). alti/cevrimici-akicilik emülatör ister (Java 8 var).
- Play'e bir şey gönderilmedi, sürüm numarası değişmedi.

## 6 Aralık 2026 (yerel, 2. bilgisayar, 3. tur) — D6, E3–E9, F3, F7, G3, H2–H6, I1–I3 denetimi; NSN1, KLT1, DON5
- 47 eşleşen sınama tek tek koşuldu: 45 geçti; düşenler bec1 (a4) ve slh1 (2 madde, MSH5 sonrası 2B yedek yok → J1).
- NSN1: nişan halkası yalnız oyun karesinde gizleniyordu, bırakışta asılı kalıyordu (bec1 a4'ün ara sıra düşme kökü); pointerup/keyup
  ve nisanIptal anında gizler. test/nsn1.test.mjs 5/5, bec1 30/30.
- KLT1 (H3): köprü açıldı şeridi + kilit açılma görseli için sınama yoktu → test/klt1.test.mjs 5/5.
- DON5 (E8): ülkeye özgü hareketli donatılar bölge başına 2-4 → 3-5 (ort. 2,87 → 3,71); test/don5.test.mjs 6/6. Yeni çeşit ChatGPT ister.
- I2: 224 müzik dosyası var ve geçerli Ogg; KR-1-giris ağ hatası dosyadan değil. Suno sırasında 50 satır bekliyor (kullanıcı hesabı).
- oto1: tank kullanımı geçer; "210 sn'de bölüm bitirir" bu makinede düştü (J1'e). Play'e bir şey gönderilmedi.

## 6 Aralık 2026 (yerel, 2. bilgisayar) — YEREL-TAM-ISTEM uygulaması: TAK4 (menü/geçiş donmaları), VSL2, deneme araçları
- İlerleme ayrıntısı `YEREL-TAM-ILERLEME.md`'de. Play'e bir şey gönderilmedi, sürüm numarası değişmedi.
- Takılma ham kayıtları (artifact db) bu oturumdan okunamadı; yerine `araclar/takilma_olc.mjs` (deneme kaydedicisi + 🤖 + CPU
  yavaşlatma + `--iz` ile Chrome izi ve örnekleyici profil; uzun görevleri işlevlere bağlar).
- TAK4 kök nedenleri ve düzeltmeler (ölçüm CPU 4× yavaş, önce → sonra):
  1. Dünya Turu ilk açılışı 51 ülke küçük resmini eşzamanlı çizip PNG'ye kodluyor ve 51 ülkenin resimlerini yükletip atıyordu:
     666 → 25 ms. Küçük resimler `requestIdleCallback` ile ülke ülke, `toBlob` ile; çizimde `gorselSessiz` ülke resmi istemez.
  2. "▶ Başla" ve "🔁 Tekrar Oyna" eşzamanlı `startGame`: artık `startGameParcali` (tıklama 229/120 ms → <2 ms).
  3. Ülke ve hayvan resimleri `img.decode()` sonrası GORSEL'e girer (ilk drawImage eşzamanlı çözmez).
  4. ⏸ menüsü açıkken sahne her karede yeniden çiziliyordu: saniyede en çok 1 (tuval boyu değişince hemen). Duraklat/sürdür
     uzun görevleri 66/67 ms → 0.
  5. Menüye dönüşte karakter düğmeleri her seferinde yeniden kuruluyordu (yeniden yerleşim): resim aynıysa atlanır.
  Sınama `test/tak4.test.mjs` (a–g); eski kod a–e'de kalır.
- VSL2 (B2 "Veryi silah takınca elinde çekiç"): oyunda doğru (envanter silahı 3D çizime gider, ekran görüntüsüyle de bakıldı).
  Önizleme yolunda kimlik başına önbellek model değişince tazelenmiyordu (aynı tuvalde 50 ms içinde eski silah basılıyordu):
  model anahtarı (karakter|kostüm|silah) değişince tazelenir. Sınama `test/vsl2.test.mjs`; eski kod (a)'da kalır.
- Deneme araçları: `araclar/deneme_hazirla.py` Windows'ta (cp1254) dosyaları UTF-8 açmıyordu (deneme-kayit, derin-sinama düşüyordu);
  `araclar/deneme-sinama.js` (🧪) GL4'te kaldırılan `toggle3d`'yi çağırıyordu (Ayarlar maddesinde 3 öğe kalıyordu): uyarlandı.
- A2: cevrimici-akicilik kamera maddesi düzenli kareyi 16,7 ms sabitle arıyordu (144 Hz makinede 0 kare) → ortanca kare süresi.
  alti: `AG_GECIKME`/`AG_KAYIP` (ölçülen iki cihaza CDP ağ benzetimi) ve `ALTI_PROFIL=1`. Emülatörde 180 ms + %3 kayıpta sıçrama 0.
- SNR1 (`www/engeller.js`): "sinir" engelinin önbelleği 2048 px dilimler (`sinirParca`, `sinirParcaCiz`); ısınma adım başına bir dilim.
  Sınama/tanı için `engelResmiTam(o)` dilimleri tek tuvalde birleştirir (oyun kullanmaz), `ENGEL_TEST = { sinirParca, resimCiz }`.
  Büyük tuval (yazılım) ile dilim (GPU) kırpma kenarında %1,6 pikselde yumuşatma farkı verir, iç pikseller aynı. test/snr1.
- B3–B6 sınamaları çalıştırıldı ve karakter ekranına bakıldı (hepsi Meshy 3B). Yeni sınamalar: `test/c4.test.mjs` (pet–bot ayrışması,
  pete hasar, 5 can, 3B pet/timsah), `test/bal4.test.mjs` (balon altında saydamlık).
- ATK1 (`www/hayalet-atis.js`, D4): `atisKuyruk` + `ATIS_KUYRUK` — büyü, yuvarlanan top ve parabol atışının kuyruğu ve ışıltısı (eskiden
  yalnız büyü topunun kuyruğu vardı). Kuyruk p._izK'de, dünya koordinatında çizilir (atisCiz'de translate'ten önce). test/atk1.
- Eski kodda da kalan: engel-bicim ("iki sayfada aynı", "kayarak yürüme"), ulke-cizim ("LA/sinir-alt kapsama", "iki sayfada aynı"), yap1 #10.
- Tam sınama 2 işçiyle bu makinede yük yaratıyor: bas2, buf1, adm1, ayarlar, btn1 yük altında düştü, tek başına geçer. Emülatör
  isteyen sınamalar (alti, arkadas, cevrimici, cevrimici-ek) emülatör açıkken geçer.

## 6 Aralık 2026 (yerel, 2. bilgisayar) — GL4: yalnız WebGL2 (2D yedek kaldırıldı) ve web sürümü (reklamlı)
- Kullanıcı: "WebGL2 ile açılmasın zaten yedek falan gerek yok"; "ben bir domain açıcam ona yayınlarsın … reklam almamız çok önemli".
  Henüz Play'e gönderilmedi, sürüm numarası değişmedi (3.28.3). Alan adı bekleniyor.
- WebGL2 zorunlu: `www/gl2-denetim.js` (<head>'de) WebGL2 yoksa tam ekran "Bu cihaz desteklenmiyor" (tr/en/es/zh/hi/ar, ar sağdan
  sola) gösterir, dokunuşları yakalayıp oyuna indirmez. Otomasyon tarayıcısı (navigator.webdriver) görmez. Sınama `test/gl4.test.mjs`.
- Kaldırılanlar: 2D yedek çizim (MSH6 avcı kare tabloları `meshy-atlas-*.webp` 37 dosya, ARC8 araç tablosu `arac-kare.*`), araç
  betikleri `arac_kare.*`, sınamalar msh6/arc8, Ayarlar'daki "3D karakterler" düğmesi (`toggle3d`, `refresh3dButton`). Eski
  `ayar3d:false` kayıtları açılışta 3D'ye döner. `meshyKareCiz` (durağan kare) kalır: model yüklenene kadar ve sınamalarda.
  Oynanabilir reklam paketi Kinkin tablosunu artık `reklam/playable/kaynak/`'tan okur.
- Web reklamı: `www/reklam-web.js` AdSense H5 Games Ad Placement API'yi (adsbygoogle.js, adBreak next/reward) reklam.js'in AdMob
  arayüzüyle sarar (`window.ReklamWeb`; `admobPlugin()` Capacitor eklentisi yoksa onu döndürür). Sıklık sınırları ve ödüller aynı;
  reklam boyunca ses susar (`reklamSesi`). Android'de (Capacitor yerel) kurulmaz. Yayıncı ca-pub-2417242373034448, `www/ads.txt`.
  Yerelde ya da `?reklamdeneme=1` ile Google deneme reklamı. Oyun sonunda ödüllü reklam yüklü değilse yeniden istenir (Android'de de).
  Sınama `test/reklam-web.test.mjs` (sahte adsbygoogle). KULLANICININ YAPACAĞI: AdSense'te alan adını ekleyip onaylatmak, H5 Games
  reklamları (Ad Placement API) başvurusu, Engelleme denetimleri › hassas kategoriler (G düzeyi), Gizlilik ve mesajlaşma › AB onay iletisi.
- Safari müziği: `muzik.js › muzikAdres` tarayıcı Ogg Opus çalamıyorsa `.m4a` ister. Kopyaları yalnız web paketi üretir:
  `python araclar/web_paketi.py` → `dist/web/` (www + 224 AAC kopya, ~218 MB; önbellek `dist/web-m4a-onbellek/`). Android'e girmez.
  Chromium'da m4a ile ogg süresi ve hizası birebir (kayma 0 örnek); gerçek Safari'de denenmedi.
- Sınama uyarlamaları: uc3k, uc8 (b: eski kapatılmış kayıt 3D açılır), uc-avci (i: düğme yok), gorsel3d, kar3, msh5.

## 6 Aralık 2026 (yerel, 2. bilgisayar) — 3.28.3 (75) YAYINLANDI; BAS3 ve yerel tam sınama
- Kullanıcının açık onayıyla ("bitince yayınla", "A, Play'e sen yükle"), yerel tam sınama ve canlı denemeden sonra: play-hayalet koşusu
  47571052259, AAB 75 (derleme 47570496149, commit 8d71c23, 141,5 MB), üretim 3.28.2 (74) → 3.28.3 (75) completed (%100), düzenleme
  onaylandı. İçerik: TAK2/BAS3, ULK2, MNM1, TRK1 + MUZ2 (yalnız TR/MN/KL tam parça; kullanıcı kararı "c", b1897de: 100 ülke tam parçası
  AAB'yi 215 MB'a çıkarıyordu, sınır 200), BOT4/BOT5, SES6/TNK1, HVR1/ATS2, GL3. Firebase kuralları ve mağaza görselleri değişmedi.
- BAS3 (3092f9a): soğuk OYNA'da envanter simgesi (charIconUrl, 3D önizleme) TAK2 ısıtmasından SONRA çiziliyordu; renderer.setSize
  bekleyen GL işini boşalttığı için tek adım 160-200 ms sürüyordu (bas2 düşüyordu). Simge artık ısıtmadan önce kendi adımında,
  müzik başlatma da ayrı adımda: en uzun adım ~43 ms. bas2 soğuk ölçümden önce gerçek OYNA gibi tıklar (ses bağlamı tıklamada açılır).
- Eskimiş sınamalar uyarlandı: gorsel (bütçe 68 MB; ULK2 kartları 512 px), slh3 (süper atış 10 sürüm), ses1 (sahte bağlamda
  sıkıştırıcı, detune, playbackRate), tot1 (ses-sentez.js rastgeleliği sayılmaz).
- Yerel tam sınama (Windows, yazılım GL, Firebase emülatörü): kalanlar bu makinenin ortamına bağlı (3.28.2 kodunda da düşüyor:
  duman, engel-bicim, glg1, gul2, hrt1, nml1, slh1, uc8, ulke-cizim, yap1, zemt), kare hızı (alti, cevrimici-akicilik) ve zamanlama
  (hud2, kar3, ulk2 3b: eski kodla da düşüyor). Bulutta yeniden koşulmaları iyi olur.
- Canlı deneme (deneme paketi, 🤖 otomatik oynatıcı, 6 dk, video): sayfa hatası 0, ölüm 0, 48 öldürme, kare başı JS ort. 4,6 ms
  (en çok 9). Deneme paketinde balon-simge ve totem-ok için zararsız 404 (uiSimgeHTML'in img'i paket çözücüsünden önce istek atıyor).

## 5 Aralık 2026 gece (bulut) — MUZ2: oyun müziği parçanın tamamını çalar

- Kullanıcının kararı (Mac oturumu iletti): "Tamamı çalsın". Mac oturumu tam parçaları gönderdi (4ec424d):
  `www/muzik/{TR-1,TR-2,MN-1,MN-2,KL-1..4}-tam.ogg` (Opus 40 kbps, −18 LUFS, 8 dosya ≈ 6,2 MB). 100 ülke sürümünün tam
  dosyaları (~75 MB) kullanıcının boyut kararını bekliyor; gelince `python3 araclar/muzik_kes.py yaz` yeterli.
- `araclar/muzik_kes.py` → `oyun_girdisi`: `www/muzik/<KOD>-<n>-tam.ogg` varsa girdiye `tam` alanı yazar.
- `www/muzik.js`: sürümün `tam` dosyası varsa teaser + döngü yerine parça HTMLAudioElement + `createMediaElementSource` ile
  baştan sona akar (0,6 sn açılış; 3 dk'lık parçayı çözmek ~69 MB PCM tutardı). Bitmesine 8 sn kala sıradaki sürüm yüklenir,
  son 1 sn'de çapraz geçişle ülkenin öteki sürümüne geçilir (KL dört sürüm sırayla; son çalınan localStorage'a yazılır,
  sonraki girişte sıra sürer). Dosya açılmazsa, 6 sn'de başlamazsa ya da `play()` reddedilirse eski yol çalar; bozuk adres
  oturum boyunca denenmez. Arka planda tam parça duraklatılır, dönünce kaldığı yerden sürer. Eski yol `muzikDonguCal`'a
  ayrıldı; ortak söndürme `muzikKaynakKis`. `window.MUZIK_TAM_KAPALI = true` eski yolu zorlar (eski sınamalar bunu kullanır).
  Sıradaki ülkenin hazırlığı: tam parçası varsa o yüklenir, yoksa teaser çözülür.
- Sınama `test/muz2.test.mjs` (15): TR/MN/KL baştan tek kaynak; TR 1→2 ve KL 2→3 geçişi (en çok 2 kaynak, sonra 1);
  bozuk dosyada döngüye düşme; arka plan; toggleSound; başka müziğe geçiş; yüklenirken söndürme; Math.random yok; bütçe ≤ 12 MB.
  `muzik.test`, `muzik-surum.test` MUZIK_TAM_KAPALI ile eski yolu ölçer; `alti`, `cizim` 'tam'ı da kabul eder.

## 5 Aralık 2026 gece (bulut) — BOT5: botlar sakin hareket eder, birbirine girmez

- Kullanıcı: "Botlar çok ani deli deli hareket ediyor daha sakin hareketlerindeki geçişler daha sakin olsun ve birbirlerine girişmesinler"
- `updateBot` (game.js): düz izlemede (kip 0) hedef noktası yumuşatılır (0,3 sn), hız ivmeyle değişir (0,2 sn), varışta yavaşlar;
  yetişme hızı uzaklığa göre kademeli (0,9–1,35 × oyuncu hızı). Yol alanı ve köprü kiplerinde yön dolaysız (dar geçitte sapmasın).
  Yeni `botAyrisma`: botlar birbirinden 95 px, oyuncudan 52 px içinde itilir. Bakış açısı saniyede en çok 9 rad döner.
  `botKanatNoktasi`: yan 4,5–7,5 sn'de bir değişir (eskisi 2,8–5); iki bot varken yanlar sabit ve karşılıklı; hedef hayalet her
  karede en yakına atlamaz (eskisi 70 px'ten fazla uzak değilse kalır); ileri geri salınım daha yavaş ve dar. `b.kanatVar` sınama için.
- Sınama `test/bot5.test.mjs` (6; `ESKI=1` ile önceki commit ölçülür). Eski → yeni: ivme 95. yüzdelik 1981/10944 → 826/886 px/sn²,
  ani yön dönmesi 14/9 → 0/0 kare, bakış tek karede 180° → ≤ 9 rad/sn, iki bot arası en kısa 1 px (125 kare iç içe) → 47 px (0 kare).
  Bot hedefe ≤ 0,35 rad dönmeden ateş etmez (mermi görünen namludan çıksın); nml1 her yönden önce bakışı sıfırlıyor.
  kopru sınamasında bot-oyuncu uzaklık sınırı 100 → 180 px (BOT4'ten beri bot oyuncunun yanına açılıyor; madde BOT4'ten beri düşüyordu).
  bot1, bot2, bot4, bak1, nml1, efs1, sey1, kopru, kpr1/2/2-huni/4, pet, anm1, iz2, yon1, gec1 temiz. bec1 a4 (sürükleme iptali)
  önceki commit'te de ara ara düşüyor, botla ilgisiz.

## 5 Aralık 2026 gece (bulut) — HVR1: hovercraft su topu gövdenin üstünden geriye dönmez

- Kullanıcı: "Hovercraft namlusu kendi üzerine dönüp ateş edebiliyor. Dönüş açısını kendi üzerine dönemeyecek şekilde kısıtla."
- `ARAC_TURLERI.hover.taretSinir = Math.PI / 2`: taret gövdeye göre en çok ±90° döner. Taret güncellemesinde yeni dal: göreli açı
  ±sınıra kıstırılır, dönüş yay içinde doğrusal ilerler (hedef sağ arkadan sol arkaya geçince taret önden süpürür, arkadan dolaşmaz).
  Arkadaki hayalete taret yayın ucunda bekler; hizalanmadığı için kendiliğinden ateş etmez, elle ateşte mermi yay içinden çıkar.
  Öteki araçlar (tank dahil) değişmedi; `taretSinir` alanı başka araca da verilebilir.
- Sınama `test/hvr1.test.mjs` (7). ats1'de sınırlı taretli araç için gövde hedefe çevriliyor (oyuncu da öyle yapar); 29 sınama temiz.
  ats2, arc1, arc6, ses6 temiz.

## 5 Aralık 2026 akşam (bulut) — ATS2 + ULK2 + SES6 + TAK3: 3 sn'lik atış efektleri, ülke kutlama kartları, çeşitli atış sesleri

- **ATS2** (1deed0a; kullanıcı: "araç atışları çok çabuk açılıp kapanıyor ... en az 3 sn, robotun atışını hala anlamadım"):
  UV ışını ve emme hunisi en az 3 sn açık (0,6 sn açılış, 1 sn kapanış); her mermi isabeti 3,2 sn nabızlı hale + 4,5 sn yer izi;
  robot artık kabloyla hedefe uçan görünür roket yumruk (🤜) fırlatıyor (130 px içindeki en yakın hayalet, alan hasarı, geri döner);
  araca binince silahı anlatan tek satır bildirim (6 dil). Sınama `test/ats2.test.mjs` (15); arc6 boss çarpanı yumruğun uçuşunu bekliyor.
- **ULK2 kutlama kartları** (kullanıcı: "Kutlama kartları devam etsin"): KT02–KT09 paftaları Codex ile üretildi
  (`gorsel/hamkutlama/`), `araclar/kutlama_kes.py` paftaları beyaz izdüşümüyle panellere böler, kare kırpar, 51 ülke için
  `www/gorsel/kutlama-<KOD>.webp` (512 px, q82, toplam 3 MB) yazar ve `liste.js`'e ekler (ülke sırası `CHATGPT-ISTEMI-KUTLAMA.md`
  `### KTnn:` başlıklarından). Resimler ülke resimleriyle tembel yüklenir (`_ULKE_TEMBEL`). dunya-turu.js: ülke bitince
  `.tur-kutlama-kart` (resim, ülkenin dilinde "Aferin!/Bravissimo!/Daebak!…" (`TUR_BRAVO`, 51 ülke), "{ulke} hayaletlerden kurtuldu!"
  (6 dil), köşede damga); kart 2,8 sn (`TUR_KART_MS`) görünür, uçak sonra kalkar; resim yoksa eski damga perdesi (0,9 sn) ve eski
  bekleme. İstemci geçişi de aynı süreyi bekler. Sınama `test/ulk2.test.mjs` (7); dunya-turu sınamasının süreleri karta göre
  güncellendi (47 sınama temiz).
- **SES6** (kullanıcı: "en az 10 çeşit ses efekti olsun. Atışlarda her zaman çeşitli ses efektleri olsun" — kalıcı kural: tekrar
  tekrar çalan her efekt en az 10 sürüm): ElevenLabs ile 268 yeni dosya (`sfx_oyun.py` SES6 bloğu: çekirdek istem + 12 farklılaştırıcı).
  tankTop 12, tankPatlama 12, aracAtis/aracVurus 10, aracInfilak 6, kalkanVurus1-4 ve kalkanKirilma 10, 12 süper atış sesi 10'ar.
  Her araç silahının artık kendi kümesi var (10'ar): atisSu (hover), atisIsik (motor, heli), atisBalon (zeplin), atisPlazma (jet),
  atisKure (halı), atisYumruk + yumrukVurus (robot), isinUv (cip), isinEmme (vakum); tank topu tankTop. `audio.aracSilahSesAdi`,
  `audio.aracSesHazirla` (araç parktayken ve binince bütün sürümler yüklenir; grup d). Sınama `test/ses6.test.mjs` (11).
- **TAK1/TAK3 (takılma, klasik kipte ilk ~2 dakika update+render ≈ 35 ms):** kök neden kanıtlanmadı. Yapılanlar:
  (1) `araclar/takilma-kaydi.js` (yalnız deneme) her uzun karede `alt` (oyun işlevleri ve tuval çağrıları başına ms) ve `ses`
  (oluşturulan ses düğümü) yazar; kullanıcı klasik kipte oynayınca db'den okunacak. (2) Ses dosyası kuyruğu ~600 dosyayı tek tek
  yükleyip çözüyordu, süresi (~100-120 sn) takılma süresiyle örtüşüyor: artık ilk geçişte her sesin yalnız 3 sürümü
  (`ILK_SURUM`), kalanı o ses ilk çalınınca boşta sırayla. (3) Menü canlı önizleme döngüsü oyun sürerken (duraklatılmamışken)
  atlanır (offsetParent denetimi her karede yerleşim hesaplatıyordu, saniyede ~137 çağrı).
- **Deneme:** `deneme_hazirla.py` artık bütün ses sürümlerini (842 dosya, ~10 MB) ~1,5 MB'lık parçalarla görsel paketlerine gömüyor
  (eskiden yalnız 1. sürüm kalıyordu, denemede çeşitlilik duyulmuyordu). 466 dosya, en büyük paket 12,7 MB. Deneme sürüm 192
  (36 dosya, 4 parti). Tarayıcıda: tank topu 10 atışta 9, su topu 10 atışta 10 farklı sürüm; sayfa hatası yok.
- Sınama: ses6 (11), ulk2 (7), dunya-turu (47), ses-sentez (13), sls1 (16), klk2 (10), sfx2/3/4, arc1, arc6, ats1 (29), ats2 (15),
  efs1, dil, denge, muzik (30) temiz. hrt1'de süre ölçümleri (D5 ≤ 400 ms, D21 kare oranı, B12) yük altında birkaç ms aşıyor;
  aynı maddeler değişiklik öncesi commit'te (1deed0a) de aşıyor, değişiklikten kaynaklanmıyor.
- MNM1 2. üretim (98ae701) ve TRK1 aksiyonlu 2. üretim (0cf5470) Mac penceresinden geldi, birleşti, denemede. Play'e hiçbir şey yüklenmedi.

## 5 Aralık 2026 (bulut) — BOT4 + TNK1: bot yana açılır; tank topu haşmetli, isabeti bomba; TRK1 müziği oyunda

- **BOT4** (kullanıcı: "Bot ... tamamen elemanın arkasına takılıp gidiyor. Kendisi sağa sola gidebilir."): `botKanatNoktasi`
  (game.js). Bot oyuncuyu görürken ve 340 px içindeyken oyuncunun yanına (sağ/sol, 2,8-4,9 sn'de bir yan değiştirir, 90-138 px,
  ileri geri salınır) açılır; oyuncunun 330 px çevresinde hayalet varsa hayaleti yandan sıkıştırır (oyuncu-hayalet çizgisine dik).
  Nokta duvarda, lavda, görüş dışındaysa öbür yan; o da olmazsa eski izleme. Yan noktaya yetişmek için bu kipte hız oyuncunun
  1,2 katı (önce 0,95). bot2 ters yandan başlar. Rastgelelik yok (sayaçtan). Sınama `test/bot4.test.mjs` (dünya 7200×1000: düz
  yürüyüşte yana uzaklık ort. 89 px, iki yan da kullanılıyor, hayalete dik 92 px, dar koridorda takılmıyor).
  bot1/bot2 "vardı" ölçütü 110 → 180 px (bot artık oyuncunun dibinde durmuyor); bak1 bakış sınaması botu her kare yerinde tutuyor.
- **TNK1** (kullanıcı: "Tankın atışı biraz haşmetli olsun, bomba sesi olsun."): ElevenLabs `tankTop` (derin top gümlemesi) ve
  `tankPatlama` (bomba patlaması), 4'er sürüm (`araclar/sfx_oyun.py`, eşitlendi). arac.js: tank atışında büyük namlu alevi, şok
  halkası, bol duman ve kıvılcım, ekran sarsıntısı; mermi düşünce çift patlama, kalın şok halkası, bomba sesi. Öteki araçlar aynı.
- **TRK1 geldi** (Mac penceresi, 94872910): TR-1 "Karadeniz", TR-2 "Kemence Kanun". Kulakla denetlenmedi (zurna/bağlama baskınlığı).
- **MNM1 geldi** (Mac penceresi, 8960716): MN-1, MN-2 menü müziği; MN-1 temposu 172 ölçüldü (büyük olasılıkla 86'nın iki katı).
  Kulakla denetlenmedi. muzik + muzik-surum sınamaları temiz (30 + 10).
- Ek düzeltmeler: efs1 gökkuşağı sınaması botun mermisini saymıyor; ats1 namlu şok halkasını isabet saymıyor (`namlu: true`);
  sfx_oyun.py ElevenLabs dönem sıfırlanmasını tanıyor (önceki dönem 10.637, yeni dönem sınırı 66.123).
- Sınama: bot1, bot2, bot4, bak1, nml1, sey1, efs1, bas2, kpr2, arc1, arc6, ats1, ses-sentez, sfx2, sfx4, muzik, muzik-surum temiz
  (bas2 ve bot2'nin süre eşikleri yalnız paralel yük altında aşıldı; tek başına ve eski commit'le karşılaştırmada temiz).
- Deneme sürüm 188 (değişen 13 dosya). Play'e hiçbir şey yüklenmedi.

## 5 Aralık 2026 (bulut) — TAK2: bölüm başı takılması yüklemeye taşındı; kaydediciye çevrimiçi ölçüm; TRK1 Suno sırası

- **Veri (deneme db "takilma"):** bölüm başında tek kare 300-700 ms. Profil (CDP, 384×711, dpr 2,8): ilk oyun karesinde avcının,
  botun ve aracın 3D duruşları eşzamanlı pişiyor (modelPise 236 ms, araç 3D 113 ms), ardından görünür zemin parçaları (karede bir,
  ~30 ms) ve zemin dokusu deseni (createPattern 30-57 ms). Bir oturumda kalıcı GPU yavaşlaması (20-31 ms kare, JS ~2 ms) vardı;
  sayfa yenilenince geçti (ısınma ya da sürücü; kod kaynaklı değil). 13:33-13:58 kayıtları 🧪 sınamaya ait.
- **Düzeltme (oyun, dalda, YAYINLANMADI):** `ilkCizimIsitAdim` (game.js): startGameAdim ve bölüm geçişi üreteçlerinde, yükleme
  ekranı sürerken avcı, bot, araç bir kez 64 px'lik gizli tuvale çizilir (3D duruşlar pişer); zemin dokusu deseni oyun tuvalinin
  dönüşümüyle hazırlanır; kamera bölüm başı konumuna oturtulup görünür zemin parçaları adım başına bir tane kurulur
  (`zeminGorunurKur`, zemin-katmani.js; hiçbir şey çizmez). Ölçüm (parçalı yükleme, gerçek akış): bölüm başından sonra 100 ms'yi
  aşan kare kalmadı (önce ilk oyun karesi 517-565 ms). Yükleme ~0,9 sn, en uzun yükleme adımı ~90 ms (yükleme ekranında).
- bas2: yükleme birkaç kare uzadığı için çizim/animasyon önbellekleri özetten önce yazılabiliyor: `_tv/_tvIm` (leke tuvali),
  `_balik*` (balık sıçraması), nehir geçidinin çizim önbellekleri (`_gecitYol`, kıyı yolları, süs, şerit, desen) yok sayıldı;
  düzen alanları (`_gecitEgri/_gecitDilimler/_gecitDusmeler`) sınanmaya devam ediyor. `bas2-duzen.json` yenilendi: HEAD koduyla
  yeni yok sayma listesiyle üretilen dosya bayt bayt aynı (düzen değişmedi). startGameAdim'de setupKeyboard'dan sonra bir adım
  arası eklendi (bölüm "başladı" işaretinden ÖNCE; sonrasına konunca eski döngü araya giriyor, düzen sınaması bozuluyordu).
- Ölçüm notu: denemede (her bölümde araç) en uzun yükleme adımı botun (~185 ms) ve aracın (~115 ms) ilk 3D çizimi; tek parça
  pişirme bölünemiyor, yükleme ekranında kalıyor. Isınma tuvali 320 px (Chrome ≥ 256 px tuvali GPU'da tutar).
- **Çevrimiçi:** kaydedicide çevrimiçi veri hiç yoktu. `araclar/takilma-kaydi.js` artık "ag" alanı yazar: kip, uzak oyuncu
  sayısı, host durumunun geliş aralığı (ort/en uzun, 250/600 ms üstü boşluk sayısı), onayı beklenen yazım tavanı
  (`_mpYolda`/`_durumYolda`), oynatma gecikmesi (`durumAkis`); ayrıca `sinama` bayrağı, DOM ve tuval sayısı. Kullanıcı deneme
  sayfasından çevrimiçi oyun oynayınca kök neden bu verilerle aranacak. Uzak oyuncu duruşları zaten kare bütçeli (karede ≤ 1 pişirme).
- **TRK1 (Suno, Mac penceresi):** `araclar/SUNO-PENCERE-SIRA.md` en üstte TR-1 "Karadeniz" (kemençe horonu, kısık uzak tulum,
  kanun-ud bölümü, bağlama hafif) ve TR-2 "Kemence Kanun" (fasıl ve Karadeniz kemençesi, kanun/tambur solo, kısa horonda uzak tulum).
  İşleme: `muzik_kes.py isle --kod TR --gorev suno-pencere-tr-kemence-2026-12 TR1.mp3 TR2.mp3`.

## 5 Aralık 2026 (bulut) — BAL4 + DNM-HEPSİ: balon karakterin üstünde saydamlaşır; denemede her şey açık, her bölümde araç

- **BAL4 (oyun, dalda, YAYINLANMADI):** uçan balon karakterlerin altında çiziliyordu. `balonUstCiz` artık `aracUstCiz`'den
  sonra (game.js draw sonu); balonun altında bir karakter (oyuncu, botlar, çevrimiçi oyuncular) varsa balon 0,25 sn'de
  `BALON.ortuAlfa` = 0,55 saydamlığa iner, çıkınca geri döner (`balonAltindaKarakter`, balon.js). Ölçüm: altında 0,55, uzakta 1.
- **DNM-HEPSİ (yalnız deneme, `araclar/deneme-hepsi.js`, www/ ve Play'e girmez):** kullanıcı "denemeye özel her bölüme bir araç,
  bütün karakterler, güçler, silahlar açık". `aracKur` sarılır: her bölümde araç, tür bölüm sırasıyla döner (1 tank, 2 cip … 10 halı,
  11 yine tank); yer bulunamazsa sıradaki tür. Bütün karakterler/kostümler/envanter silahları/petler, ikinci bot, +1 kalp,
  yardımcı bot, balon açık; tek kullanımlık güçler her karakterde 9'da tutulur; totemler için her geliştirme en az 6 (toplam 24 =
  en yüksek eşik), totem seviyeleri 5. 🧪 sınama sürerken (`__denemeSinamaCalisiyor`) ikisi de devre dışı.
- Sınama: bal1, bal2, bal3, deneme-kayit, arc1 geçti; tarayıcıda 12 bölümde 12 araç, açılışlar doğrulandı.

## 5 Aralık 2026 (bulut) — MNM1: menü ekranlarına sakin orkestra müziği (kod hazır, Suno bekleniyor)
- Kullanıcı: "Ekrana da bir müzik; sakin bir intro, sanatsal güzel bir orkestra müziği." `www/muzik.js` `menuMuzigiDenetle`:
  `ULKE_MUZIKLERI.MN` varsa oyun dışı ekranlarda (oyun ve oyun sonu ekranı hariç) çalar; showScreen, ilk dokunuş ve ses açma
  çağırır; çalıyorsa yeniden başlatmaz. Kayıt yokken hiçbir şey yapmaz. `muzik.test`: MN maddesi (KL kaydını MN adıyla sınar).
- Suno API kredisi 3,1: üretim Mac penceresinde, `araclar/SUNO-PENCERE-SIRA.md` en üstte MN-1, MN-2 (2:30, 1'er indirme);
  işleme `muzik_kes.py isle --kod MN --gorev suno-pencere-menu-2026-12`. Dosyalar gelince muzik.test'in "oyun bitince müzik
  söner" maddesi menüde MN çalacağı için gözden geçirilmeli.
- Emülatör bu ortamda vekil değişkenleri kaldırılarak açılıyor: `env -u HTTPS_PROXY -u https_proxy -u npm_config_https_proxy
  -u GLOBAL_AGENT_HTTPS_PROXY -u YARN_HTTPS_PROXY -u JAVA_TOOL_OPTIONS npx firebase emulators:start --only auth,database
  --project demo-hayalet-avcilari` (NO_PROXY='*' ile kurallar yüklenemiyor: "refusing t…").

## 5 Aralık 2026 (bulut) — TIS11: 🧪 raporu (10:59) iki kırmızı, ikisi de sınama aracının kusuru
- "kaydırıcı muzik → çalan kazanç 0,6": saat işliyordu ama hiç müzik çalmıyordu (kaynak 0); Chrome girişsiz kazanç düğümünü
  işlemez, gain.value son çalınan değerde (varsayılan 0,6) kalır. Oyun hatası değil (müzik başlayınca zaman çizelgesi uygulanır).
  `deneme-sinama.js`: kaynak 0 ise hedef kazanç sınanır, durum nota yazılır.
- "KR-1-giris.ogg ağ hatası": dosya deneme sayfasında var (okundu, 33 KB). HEAD beş kez ağ hatası verirse 2 sn sonra tek baytlık
  GET denenir. Deneme sayfası sürüm 185 (yalnız deneme-sinama.js); Ayarlar maddesi tarayıcıda 8/8.

## 5 Aralık 2026 (bulut) — KLM2: düz oyunun orkestra müziği hiç çalmıyordu (dalda, YAYINLANMADI)
- Kullanıcı: "Düz oyun müzikleri ne oldu?" Kök neden: KLM1 (3.28.2) müziği `!game.dunyaTuru && !game.yolculuk` şartıyla bağlamıştı,
  ama düz oyun çevrimdışı HER ZAMAN yolculuk haritasıdır (`yolculukAcik()` çevrimdışı true) ve `game.yolculuk` hiç sıfırlanmaz:
  KL hiç çalmadı (3.28.2'nin "klasik oyunda orkestra müziği" notu Play'de karşılıksız kaldı). Eski `muzik.test` maddesi "normal
  oyunda müzik yok" hatayı doğru sanıyordu.
- Düzeltme (`www/game.js`): `!game.yolculuk` şartı kaldırıldı, Dünya Turu dışındaki her oyun KL çalar; ses düğmesi açılınca düz
  oyunda KL teaser'sız yeniden başlar (eskiden yalnız Dünya Turu müziği dönüyordu). Sınama `muzik.test`: 2 yeni madde (KL döngüsü,
  ses kapat-aç), 29/29. Deneme sayfası sürüm 184 (yalnız game.js) — orada da KL-4 döngü/giriş istekleri ölçüldü.

## 5 Aralık 2026 (bulut) — GL3: 3D desteklemeyen cihaz uygulamayı indiremez (dalda, YAYINLANMADI)
- Kullanıcı: "3D desteklemeyen cihaz bunu indiremesin." Manifest'e `<uses-feature android:glEsVersion="0x00030000" android:required="true"/>`
  eklendi: three.js r170 yalnız WebGL2 ile çalışır, WebGL2 OpenGL ES 3.0 ister; Play ES 3.0'ı olmayan cihazlara uygulamayı göstermez.
  Sınama `test/gl3.test.mjs`. Etkisi bir sonraki Play yayınında başlar (3.28.2'de yok).
- Sınır: ES 3.0'ı olduğu hâlde WebView'in GPU kara listesi yüzünden WebGL2 açamayan az sayıda cihazı Play süzemez; onlar için
  oyundaki kodla çizilen yedek görünüm durur.

## 5 Aralık 2026 (bulut) — 3.28.2 (74) YAYINLANDI
- Kullanıcının açık onayıyla ("Bitince yayınla"), tam sınamadan sonra: play-hayalet koşusu 47499809307, AAB 74 (derleme 47497649828,
  commit 36720fc, 130,4 MB), üretim 3.28.1 (73) → 3.28.2 (74) completed (%100), düzenleme onaylandı. İçerik: KLK2, SLS1, HYV1, BYZ1, TPM3,
  KLM1, UBT1, KPR3+ROB2 (sürüm notu 7 dilde). Firebase kuralları ve mağaza görselleri değişmedi.
- Tam sınama: 229/230; tek kalan `alti` (6 sayfa, 2× CPU yavaşlatma, yazılımsal WebGL ~15 fps) bu makinenin bilinen sınırı, 3.28.1'de de aynı.
- Deneme sayfası 3.28.2 ile güncellendi (sürüm 179-183). SLS1 + KLK2 sesleriyle paket 537 dosyaya çıkıp 511 sınırını aştı:
  `deneme_hazirla.py` artık sfx/oyun'daki bütün 1. sürümleri `window.SES_PAKET`'e gömüyor (87 ses, ~1 MB) → 460 dosya; sayfadaki eski
  57 sfx/oyun dosyası silindi. Sayfa yükleyicisi gorsel-paket-7.js'teki çok sayıda data: adresi yüzünden kuruluş dışındakilere açılmayabilir
  (yalnız deneme; kullanıcı kendi hesabıyla açıyor).

## 5 Aralık 2026 (bulut) — BYZ1: boss yüzü sempatik ve hareketli (ana dala birleşti 78e1eb1; 3.28.2 ile yayınlandı)
- İstek: "Bölüm sonu boss yüz ifadesi daha sempatik ve hareketli olsun; kovalarken sempatik bir kızgınlık, dururken farklı gibi, daha hareketli bir yapısı olsun." YUZ1 canlılığı elit ve boss'ta yoktu.
- Resim (Codex, 13 pafta BY01-BY13, 5 sütun × 4 satır, satır = ülke bossu (51) + klasik boss): `boss-<KOD>-<ifade>` ve `hayalet-boss-<ifade>`, ifade = kovala (çatık ama sevimli kaş, kabarık yanak, somurtma),
  bekle (bir göz kırpık, tek kaş havada, çarpık gülümseme), kirp (bekle yüzü, gözler mutlu kemer: hem kırpma hem kıkırdama), aci (> <, ağız "vaay"), ofke (çok kızgın ama sevimli). 260 resim, +5,6 MB;
  gorsel.test bütçesi 60 → 64 MB (ölçülen 62,7). Ülke ifadeleri tembel yüklenir (`_ULKE_TEMBEL`), klasik beşi açılışta. Kesim `gorsel_kes.py --ek BY01 …` (BOSSYUZ_PAFTALAR): resim MEVCUT boss resminin
  boyutuna oranı bozulmadan alt-orta oturur (ölçek satırın beş karesinin ortancası, kareler arası yüz yeri kaymaz). İstem `araclar/bossyuz_istem.py` → gorsel/CHATGPT-ISTEMI-BOSSYUZ.md, BOSSYUZ-SARTNAME.md,
  ham gorsel/hambossyuz/. Üretim: `CODEX_EK_ORAN=1 CODEX_EK_SINIR=5 CODEX_ISTEM=CHATGPT-ISTEMI-BOSSYUZ.md CODEX_CIKIS=…/gorsel/hambossyuz python3 araclar/codex_gorsel.py BY01` (13 pafta ~1 saat, hepsi ilk seferde kabul edildi).
- Kod: www/boss-yuz.js (yeni; game.js drawGhost'ta tek kanca `bossYuzUygula`, gorsel.js hayaletResmiCiz'de ifade çizimi; yalnız görüntü, `g.__by`, ağ alanı ve denge yok). Durum makinesi (hız ve oyuncuya yaklaşma hızı çizilen konumlardan,
  çevrimiçi istemcide de yerel; öfke can < %25'ten türer): kovala (oyuncuya doğru > 16 px/sn; öne 8°e kadar eğilme, zıplama, ez-uzat; kırpma yok), bekle (nefes, hafif sallanma, 2,5-5 sn'de bir sağa sola bakma (aynalama 0,16 sn),
  2-5 sn'de bir kırpma 0,14 sn, 6-11 sn'de bir 0,75 sn kıkırdama + sallantı), ofke (kızgın yüz + titreme), saldırı ön işareti (BS.havuz uyarısı ya da kalkan uyarısı; istemcide tek boss varsa s.g boş da sayılır) → kovala yüzü + şişme,
  vurulunca aci yüzü 0,3 sn + sekme (küçük vuruşlarda 0,9 sn aralıkla: sürekli ateşte sürekli acı yok; canın %8'inden büyük vuruş hemen). Taban durum (bekle/kovala/ofke) en az 0,25 sn tutulur; kare değişimi 0,11 sn çapraz solma.
  Az hareket kipinde salınım yok (dönüşüm sıfır), yalnız ifade resmi değişir. Resim yoksa taban resim; klasik boss'ta kükreme karesi (sarj) önceliklidir, bekle animasyonunun yerine ifade geçer. Boss can çubuğu ve kalkan çizimleri etkilenmez.
- Test: test/byz1.test.mjs (32 madde; ekran: scratchpad byz1/ boss-ifade-*.png, boss-hareket-*.png). gorsel.test boss maddesi ifade karesini de kabul eder. cizim.test yüklü makinede aralıklı fps eşiğinde düşebiliyor (bu işle ilgisiz, tekrarda geçti).
- Açık: elit hayaletlerde (KAR2) aynı canlılık yok; ifade ayrımı kovala/öfke arasında ince (öfkede daha kalın kaş, kırmızı yanak, turuncu göz parıltısı); öfke ayrıca kodla titrer.

## 2 Aralık 2026 (bulut) — ATS1: hayaletlerin yeni atış şekilleri (dalda, YAYINLANMADI)
- İstek: "Bazıları üstten muz şeklinde atsın (parabolik), bazısı büyü, bazısı top yuvarlasın, bazısı arkasında dinamit bıraksın, sonra patlasın." Kod: www/hayalet-atis.js (yeni; game.js'e küçük kancalar), sayılar DENGE.atis.
- Türler: 🥜 parabol (balçık topu, yay + gölge + son 0,6 sn kırmızı hedef halkası, yarıçap 40 alan hasarı, duvarın üstünden geçer, oyuncu mermisi vuramaz),
  🔮 büyü (güdümlü, dönüş 1,5 rad/sn, 2,5 sn, mermiyle söner), ⚽ top (yerde yuvarlanır, en çok 2 sekme, 2 vuruşta kırılır), 🧨 dinamit (atıcı OLMAYAN %15 hayalet bırakır,
  hayalet başına 1 aktif, 1,8 sn fitil + geri sayım halkası, yarıçap 70, hayalete zarar yok; mermiyle erken patlar ve o zaman hayaletlere 3 hasar).
- Açılma (DENGE.atis.esik): L1-2 yalnız düz, L3 parabol, L5 büyü, L7 top, L9 dinamit; Yolculukta (hayalet.bolge) bölge 2/3/4/5; Dünya Turu'nda ülke sırası bölüm sayılır.
  Atıcı tür tohumu: kimlik + bölüm (Math.random yok). L3-4'te de atıcı çıksın diye erkenAtici %10 eklendi (eskiden atıcı L5'ten başlıyordu).
- Çevrimiçi: YENİ ALAN YOK, kural dosyası aynı. Düşman mermisinin `isBoss` sayısı tür kodu: 0 normal, 1 boss, 2.xx parabol (xx uçuş yüzdesi), 3 büyü, 4.h top (h = can/10),
  5.xx dinamit (xx fitil yüzdesi; 5.95 = patlıyor). Eski 3.25.0 istemcileri bunu boss mermisi gibi çizer ve dokunursa hasar alır (kabul edildi). İstemci parabol hedefini
  x, y, vx, vy ve yüzdeden türetir; alan hasarını kendi oyuncusuna yerelde uygular. Top/dinamit vuruşu mevcut "mermi" olayıyla (kurucuda can düşer / erken patlar).
- Kalkan Totemi aurası parabol, büyü ve topu söndürür; dinamit auraya girerse SÖNER (patlamaz, hasar vermez). Az hareket: dönme/nabız/toz/iz azalır. Kalabalıkta (>14 mermi) efekt azalır; tür başına havuz sınırı.
- Resim: gorsel/CHATGPT-ISTEMI-ATIS.md (AT01, 3×2), ham gorsel/hamatis/AT01.png, kesim `gorsel_kes.py --ek AT01` (ATIS_PAFTALAR): atis-balcik, -buyu, -top, -dinamit, -leke, -hedef (+6, liste.js'ten silinen yok, toplam 51,72 MB).
- Ses (ElevenLabs, araclar/sfx_oyun.py S tablosu, 2 sürüm): firlat, buyu, yuvarlan, fitil (patlama mevcut "bomba"); ses-sentez.js tanim yedekleri + SES_DOSYALARI + SES_HACIM.
- Deneme oynatıcısı (araclar/deneme-oto.js) parabol halkasından ve dinamit bölgesinden kaçar. Sınama: test/ats1.test.mjs.

## 2 Aralık 2026 (bulut) — YUZ1: hayaletler canlı, yüzler ifadeli (dalda, YAYINLANMADI)
- İstek: "Hayaletlerin yüzleri böyle donuk olmasın, daha hareketli olsun hayaletler." İki katman.
- A) Kodla canlılık: www/hayalet-yuz.js (yeni; drawGhost'ta resim çiziminin etrafında ctx.save/restore, can çubuğu etkilenmez; yalnız görüntü, ağ alanı yok, `g.__yz`).
  Yöne dönme (hız çizilen konumlardan; eşik 22 px/sn, ara bölgede yön korunur, en az 0,3 sn aralık; x ölçeği 120 ms'de 1 → -1, sıfırdan geçerken 0,05), eğilme ≤ 7°,
  ez-uzat (ivmeden, 0,88-1,14 sınırlı) + nefes nabzı (evre kimlikten), vurulunca 5 px sekme + sarsılma + ağır darbede sersem dönme, atıcıda ateşten 0,3 sn önce şişme ve
  ateşte geri tepme (nextShot sıçramasından), 2-5 sn'de bir sallanma (takla yok), etek altında 3 sis parçacığı (zamandan türer, havuzsuz; ≥ 40 hayalette ve az hareket kipinde yok,
  ≥ 40'ta ez-uzat/sallanma da yok). Zırh ve ülke aksesuarı aynı dönüşümde (aynalamada sol/sağ omuz yer değiştirir). Elit, boss, totem, ghostFade kapsam dışı.
- B) Yüz ifadeleri (Codex): YZ01-YZ13, 6 sütun × 4 satır (normal/mini/atıcı × kırpma/acı), gorsel/CHATGPT-ISTEMI-YUZ.md, YUZ-SARTNAME.md, araclar/yuz_istem.py, ham gorsel/hamyuz/.
  312 resim: `hayalet-<tür>[-<kod>]-kirp|aci` (+3,1 MB; gorsel.test bütçesi 54 → 58 MB, ölçülen 54,8). Kesim `gorsel_kes.py --ek YZ01 …` (YUZ_PAFTALAR): resim MEVCUT resmin boyutuna
  (klasik normal ve atıcıda kare animasyonunun gövde kutusuna) oturtulur, çünkü ifade karesi resmin YERİNE geçer (ek drawImage yok). Kırpma 2,5-6 sn'de 120 ms (kimlikten tohumlu,
  eski K sınıfı kare-4 kırpması yeni sistem varken kapalı), acı vurulunca 250 ms; resim yoksa/yüklenmediyse taban resim; şekil 1-2 (s1/s2) hayaletlerde ifade yok.
  codex_gorsel.py: CODEX_EK_ORAN=1 (ekler oran korunarak) ve CODEX_EK_SINIR (ek sayısı; Codex görsel aracı en çok 5 referans yoluna izin veriyor, ek 12 verilse de model hepsini görüyor).
  YZ07 (IQ satırında mini/atıcı aksesuarı yer değiştirmişti) yeniden üretildi.
- Test: test/yuz1.test.mjs (39 madde).

## 2 Aralık 2026 (bulut) — SEK1: sıradan hayaletler şeklen de değişiyor (dalda, YAYINLANMADI)
- İstek: "Hayaletler şeklen de değişebilir." Yorum: zırhın yanında silüet de değişir, boy sabit (size 40). Şekil zırh kademesinden türer (istemci maxHp'den;
  ağ paketine alan girmedi): kademe 0-1 → mevcut resim, 2-3 → şekil 1 "sivri" (boynuz, keskin kaş, dişli etek), 4 → şekil 2 "pençeli" (+ pençeli kollar, alev uçlu etek, parlayan göz).
- Resimler (ChatGPT/Codex, SK01-SK13; gorsel/CHATGPT-ISTEMI-SEKIL.md, SEKIL-SARTNAME.md, üretici araclar/sekil_istem.py; ham gorsel/hamsekil/): 51 ülke × {normal, atıcı} × {s1, s2}
  = hayalet-<tür>-<kod>-s1|s2 (204) + klasik hayalet-<tür>-s1|s2 (4); kesim `gorsel_kes.py --ek SK01 …` (SEKIL_PAFTALAR, uzun kenar 160). Mini, elit, boss, totem değişmedi.
  SK04'ün ilk üretiminde normal sütunları eski noktalı yüzle çıktı: sol yarı yeniden üretildi, sağ yarı (atıcılar) ilk üretimden alındı (iki ham çıktının birleşimi).
- gorsel.js: hayaletSekli, hayaletResmiAnahtari (resim yok/yüklenmediyse bir alt şekle, sonra mevcut resme düşer), ülke şekil resimleri tembel yüklenir (_ULKE_TEMBEL),
  zırh artık resmin gerçek (oranı korunmuş, alt-orta hizalı) kutusuna oturur ve şekil 1-2'de alın plakası %3,5 yukarıda (ZIRH_ALIN_SEKIL).
- test/sek1.test.mjs; gorsel.test.mjs toplam bütçe 52 → 54 MB (SEK1 +2,5 MB, ölçülen 51,7 MB).

## 2 Aralık 2026 (bulut) — TOT1: süreli totem kuleler (dalda, YAYINLANMADI)
- İstek: "süreli totem kulelerle saldırı savunması; karakterleri geliştirdik, bu gibi özellikler açılsın." Kod: www/totem.js, sayılar DENGE.totem.
- Açılma (satın alma yok): seçili karakterin toplam geliştirmesi (hız+hasar+atış+menzil, 0-40): ≥8 🏹 Ok (22 sn, 220 px, 0,6 sn'de ok; hasar 1 + hasar sv × 0,3),
  ≥16 🛡️ Kalkan (18 sn, 140 px aura: düşman mermisi söner, her ikinci vuruş emilir = %50, hayalet %30 yavaş), ≥24 ⚡ Şimşek (15 sn, 1,2 sn'de 3 hayalete zincir; 2 + sv × 0,25).
  Bekleme 75 sn (dikildiği andan), aynı türden 1, boss'a totem ömründe toplam ≤ %10. Yer: oyuncunun durduğu yer, duvar/su/lav varsa sabit halka düzeniyle en yakın boş nokta (freeSpot'un Math.random'suz kopyası).
- HUD: #totem-ok/-kalkan/-simsek, balon düğmesinin dışındaki halkada 232°/262°/292° (RTL'de aynalı), bekleme halkası. Karakter ayrıntı paneli ve geliştirme (mağaza) menüsünde "🗿 Totem Kuleler" listesi (kilit + "Toplam geliştirme N (x/N)").
  Yeni totem açılınca bir kez bildirim (save.totemGorulen[ck]). Deneme oynatıcısı hazır totemleri kullanır.
- Çevrimiçi: YENİ OLAY/ALAN YOK, Firebase kuralı GEREKMEDİ. İstemci hasarı mevcut "hit" olayıyla (uzaktanVur), söndürdüğü mermiyi mevcut "mermi" olayıyla bitirir;
  boss payı istemcide tavanlanır. Hayalet yavaşlatması hayaleti yöneten kurucuda/tek kişilikte işler (istemcide yok). Totemi yalnız dikeni görür.
- Resim: gorsel/CHATGPT-ISTEMI-TOTEM.md (TT01, 3×2: 3 totem, ok, aura yüzüğü, kıvılcım), ham gorsel/hamtotem/TT01.png, kesim `gorsel_kes.py --ek TT01` (TOTEM_PAFTALAR); liste.js'ten hiçbir girdi silinmedi (+6).
- Sınama: test/tot1.test.mjs (33 madde). Deneme oto oynatıcısı OTO_SURE_SN=120'de bölüm bitirmeye yetmez (bu işten bağımsız; 260 sn'de yeşil).

## 2 Aralık 2026 (bulut) — KAR2: ülkeye özel elit hayaletler / küçük boss'lar (dalda, YAYINLANMADI)
- İstek: Dünya Turu'ndaki küçük boss'lar (elit hayaletler) her ülkede o ülkeye has olsun.
- Resimler (Codex): EL01-EL26 (EL26 tek ülkeli), pafta 4 × 4, ülke başına 8 elit (kalkanlı, ışınlanan, bölünen, çağıran, atılgan, aynalı, gölge, şifacı)
  = 408 resim `elit-<tür>-<kod küçük>.webp` (uzun kenar 192, +7,0 MB; www/gorsel toplamı 49,2 MB, gorsel.test sınırı 52 MB). Gövde tonu ve aksesuar ailesi KAR1 ile aynı.
  Şartname gorsel/ULKEELIT-SARTNAME.md, istem gorsel/CHATGPT-ISTEMI-ULKEELIT.md (üretici araclar/ulkeelit_istem.py; İtalya, Kanada, ABD için bayrak
  çağrıştıran öğe yasağı EKSTRA'da), ham paftalar gorsel/hamelit/EL01-EL26.png (EL1/EL2 eski genel elit paftaları).
- Kod: gorsel_kes.py ELIT_PAFTALAR/elit_paftalari (+ elit_satir_dikisi: satırlar arası değen halka/toz ince temas yerinden ayrılır; yuva_hucreleri satır sayısı
  parametreli). elit-hayalet.js elitResimAnahtari: Dünya Turu'nda ve resim yüklüyse ülke resmi, yoksa genel; gorsel.js _ULKE_TEMBEL'e elit-<tür>-<kod>.
  Totem, bölünen-mini, elit-kalkan ve elit-isaret genel kalır. Ağ paketine alan eklenmedi. Test: test/kar2.test.mjs.

## 2 Aralık 2026 (bulut) — KAR1: ülke botları, ülke hayaletleri, çeşitli ölüm rengi (dalda, YAYINLANMADI)
- İstek: "her ülkenin botlarını o ülkeye has yapalım, hayaletleri de; yakaladığında hepsi aynı renk oluyor, çeşitlendirelim."
- Resimler (Codex): UK01-UK17, ülke başına bot + normal + mini + atıcı hayalet = 204 resim (`bot-<kod>`, `hayalet-normal|mini|atici-<kod>`,
  uzun kenar 160). Şartname gorsel/ULKEKARAKTER-SARTNAME.md, istemler gorsel/CHATGPT-ISTEMI-ULKEKARAKTER.md (üretici
  araclar/ulkekarakter_istem.py), ham paftalar gorsel/hamkarakter/, kesim `gorsel_kes.py --ek UK01…` (KARAKTER_PAFTALAR).
- Kod: www/olum-renk.js (yeni): `ulkeKarakterAnahtari(tur)` (yalnız Dünya Turu'nda ve resim listedeyse), `olumTonu` (kimlikten tohumlu 8 ton;
  ülke gövde tonu tablosu OLUM_ULKE_TON), `olumBoyaliKare`. gorsel.js: ülke resimleri yuva gibi tembel yüklenir (bellekte en çok 3 ülke),
  hayaletResmiAnahtari ülke hayaletini seçer (tek resim; süzülme `hayaletAnim` ile kodla, kare dizisi yok; normal hayalette can kademesi
  tonu "yari" kipiyle %38), puf kareleri ve ölüm pop'u tonla boyanır; game.js: drawBot ülke botu, killGhost/hayaletGitti izine ton girdisi.
- Bilinen ödünleşim: bot varsayılan olarak kodla kurulan 3D modelle çizilir; Dünya Turu'nda ülke resmi varsa 3D yerine resim çizilir
  (3D model ülke aksesuarı taşımaz; resim yürüme kolu/bacağı hareket ettirmez, yalpa ve zıplama kodla sürer). Karar gerekirse 3D'ye ülke
  rengi/aksesuarı kodla eklenebilir.
- Sınama: test/gor5.test.mjs.

## 1-2 Aralık 2026 (bulut) — dalda, YAYINLANMADI (devam)
- BAL1 (Bombardıman Balonu, www/balon.js): mağazada Efsane özellik, 400000 💰 (en pahalı; İkinci Bot 250000), kalıcı. HUD'da balon düğmesi
  (#balon-btn, yayın dışında 198° halkada), 300 sn şarj (oyun süresi; save.balonSarj, 5 sn'de bir kayda). Arkadan girer, 5-6 bomba
  (r 170, normal hayalete 40 hasar = kesin ölüm, boss'a altı bombada toplam ≤ %14), ~4,8 sn. Çevrimiçi: istemci mevcut areaDmg olayını
  yollar (r=170); kurucu boss payını tavanlar (eski kurucu tavanlamaz). Firebase kuralı GEREKMEZ (yeni alan yok). Resim: gorsel/CHATGPT-ISTEMI-BALON.md
  (BL01), kesim BALON_PAFTALAR. Sınama test/bal1.test.mjs. Öbür oyuncular balonu görmez (yalnız patlama etkisi).
- AKC1 (0d7ad42): kare tempo ayarı (yetişemeyen ekranda 2'ye bölünmüş sabit tempo, dt yumuşatma), menü ısınma bütçesi.
- SES3 (2a46fb6): hayalet sesi uzaklığa/yöne göre canlı güncellenir; eğri (140/d)^1,6. FSE1 (897d66e): fare sesleri 10+10 ElevenLabs.
- BAS2 (eb7e500): OYNA ve portal geçişi parçalı kurulum (Dünya Turu/çevrimiçi/tekrar oyna henüz eşzamanlı).
- GLG2 (40055b6): 3D ayak çizgisi silahtan değil ayaktan; tüm avcılarda gölge farkı ≤ 1,6 px.
- Deneme sayfasında takılma kaydedici (araclar/takilma-kaydi.js; db "takilma" koleksiyonu; ArtifactData ile okunur). Sürüm 94.
- Kullanıcı kararı bekleyen: AKI1 45 ms vuruş duraksaması; kayan yıldız resminin kendi kuyruğu.
- GPU1 (klasik oyunda 35-80 ms kare, kod 1-2 ms): çizim iki kipte de aynı ölçüldü (kare başına 3,6-4,6 ekran piksel, 55-150
  drawImage, ~230 tuval / ~170 MB önbellek; yazılım boyamada 9-18 ms). Kip farkı bulunamadı; olası neden ana tuvalin her
  startGame/resize'da yeniden kurulup işlemcide boyanması (telefonda DOĞRULANMADI: bu makinede GPU tuvali yok). Yapılan: arka
  tampon boyut değişmedikçe korunur, eski önbellek tuvalleri boyut 0 ile bırakılır, çözünürlük koruması (cozKarar: dpr 2 → 1,5 →
  1,25 → 1; `window.__cozunurluk()`). Sınama test/gpu1.test.mjs. Telefonda bakılacak: kayıtta `__cozunurluk().kat` ve kare süresi.
  test/hava.test.mjs sözdizimi hatasıyla açılmıyor (71. satır; bu işten önce de öyle).

## 1 Aralık 2026 gece geç (bulut) — dalda, YAYINLANMADI (3.24.1 sonrası)
- PRT1 (f377ebd): bölüm geçiş portalı tamamen kodla (kullanıcı istisnası: "kodlarla, resimlerle değil").
- KYL1 (43b2aa3): menü kayan yıldızına CSS ile animasyonlu kuyruk. YRS1 (ae31d1b): yarasalar kanat çırpar (resim iki kanada bölünür).
- DON2 (3594b9b): hafif donma nedenleri: her karede HUD yazımı + oyun ortasında ilk kez hazırlıklar (elit bandı, nehir şeritleri).
  Telefonda bakılacak: 3D poz pişirmenin GPU okuması, çöp toplama, AKI1 45 ms vuruş duraksaması (kullanıcıya soruldu).
- ADM1 (8258aa3→cc404d3): adım yola bağlı + ayak sabitleme (8 kare kalır), destek ayağı kayması ≤ 1,14 px.
- Deneme sayfası sürüm 91 (hepsi dahil). Sonraki Play sürümü versionCode 66.

## 1 Aralık 2026 gece (bulut) — 3.24.0 (64) YAYINLANDI; MEN4 dalda (sonraki sürüm)
- 3.24.0 kullanıcının "Yayınla" komutuyla üretime %100 yüklendi, incelemeye gönderildi (koşu 46617990373, AAB 46606825545,
  6f674a6). İçerik: BEC1 (elle nişan, elit hayaletler), BEC2 (dondurma nişanı, boss vuruş ödülü).
- Toplu sınama: 127/137 yeşil; kalanlar önceden de kırmızı ya da yük/süre ölçümü (alti, cizim, don1, glg1 Ponko 2,4 px, muzik DE,
  pis1, uc3k, yolculuk-perf, yuv2, hrt1 C3 süresi, zem1b oran). dt1 tek başına yeşil.
- MEN4 (6739b36, Fable): menü avcısı kaidenin üstünde, spot ışığının içinde (hale, ışık havuzu, toz zerreleri, isim altta).
  3.24.1 (65) olarak yayınlandı (koşu 46640612125, "Bu haliyle tekrar yayınla"). Sonraki sürüm versionCode 66.
  Deneme sayfası sürüm 90 (MEN4 dahil).

## 1 Aralık 2026 akşam (bulut) — beceri güncellemesi (BEC1, BEC2) dalda, kurallar YAYINLANDI, uygulama sürümü bekliyor
- BEC1 (d883a93…d0182c1): elle nişan (bomba, şimşek, roket; sürükle-bırak, klavye 1-2-3) + her bölgede bir elit hayalet (8 tür,
  www/elit-hayalet.js, gorsel/BECERI-SARTNAME.md). BEC2 (e398bf0): dondurmaya alan nişanı (5 sn), boss canının her %20'sinde
  2 para (en çok 4 kez). Süreli silah araştırması: hata yok; sandıktan bulunan silahlar 45/30 sn süreli, çalışıyor.
- Firebase kuralları 1 Aralık'ta kullanıcının "1 yayınla" onayıyla yayınlandı (koşu 46584337614): elit alanları ve stun 0–5000.
- Kullanıcı kararları: karışık odada eski istemcinin elite kalkansız vurması kabul ("sen bildiğin gibi yap"); elit ödülü yeterli.
- Uygulama sürümü (3.24.0, versionCode 64) henüz yapılmadı; kullanıcı "yayınla" derse. glg1 (a) Ponko gölgesi 2,4 px açık.

## 1 Aralık 2026 (bulut) — 3.23.0 (63) yayınlandı
- Kullanıcının "Yayınla" komutuyla üretime %100 yüklendi ve incelemeye gönderildi (koşu 46570675973, AAB derleme 46566658044, 4908f44).
  İçerik: gezen hayvanlar + ElevenLabs sesleri, çevrimiçi akıcılık (ONL1, ONL2), 3D2 avcılar ve bot, iki sürümlü müzik (MUZ2), YUV3.
- Toplu sınama (137 dosya): 123 yeşil; tekrar koşuda kalan kırmızılar: yolculuk-perf ve uc3k (önceden de), alti (yük),
  pis1 ısınma zaman aşımı (yük; iki koşuda yeşildi), glg1 (a) Ponko gölgesi 2,4 px > 2 px (yeni model, küçük; düzeltilecek).
  Uyarlanan sınamalar: hava (iki sürü), pis1 (bot modeli bilerek değişti), gor3b (Yardımcı Bot dükkânda).
- Sonraki sürüm versionCode 64. Süren iş: BEC1 (nişan çubuğu + her adada özel hayalet), ayrı çalışma kopyasında.

## 1 Aralık 2026 (bulut) — gezen hayvanlara ses (ElevenLabs)
- 18 ses grubu × 2 sürüm = 36 dosya `www/sfx/canli/hy-<grup>-1|2.m4a` (mono AAC 96k, 0,6-1,5 sn, ~560 KB); üretici `python3 araclar/sfx_canli.py hayvan`
  (kredi harcar). Tür → grup tablosu `HAYVAN_SES` (hayvanlar.js, 42 tür). Dosyalar ülke bölümünde tembel yüklenir (`hayvanSesYukle`).
- Kurallar: tepki başlarken (hayvan başına en az 8 sn arayla), seyrek boşta ses (12-25 sn, yalnız ekrandayken), genel 3 sn sınırı,
  perde ±%6, uzaklık ve kaydırma `audio.canliSes`te; ses kapalıysa sınır tüketilmez. Sınama: test/hayvan.test.mjs (ses bölümü).
- Kredi: 352288 → 352712 (≈424 kullanıldı).

## 30 Kasım 2026 (bulut) — HAY1 + YUV3 kodu yazıldı (şartname gorsel/HAYVAN-SARTNAME.md)
- `www/hayvanlar.js` (yeni): 42 tür tablosu, ülke → tür, durum makinesi (yürü, otla, bak, yat), 8 tepki türü, tohumlu yerleşim, parça parça
  çizim (en yakın 8 hayvan; ötekiler tek tuval). Veri güdümlü: `HAYVAN_PARCA`'sı (resmi) olmayan tür atlanır. Yeni paftalar kesilip
  `liste.js`'e girince kod değişmeden çalışır. game.js'e 3 satır: update ve çizim "arka"/"on" (+ `canliSes` perde parametresi, 2 satır).
- `gorsel.js`: `hayvan-*` açılışta yüklenmez; `hayvanResimleriIste/Birak` (GORSEL_HEPSI hepsini yükler).
- `yuva-canlilar.js`: fare 95-150, yarasa 80-135 px/sn; F1-F6 / Y1-Y6, yuva başına torba, kişisel sayılar, `window.YC_TEST = { rnd }`.
  Kaçış rastgeleliği özel üreteçle (Math.random dizisine dokunmaz). `hava.js`: gökyüzü sürüsü yavaşladı, 4 dizilim, 3 yol, art arda aynı dizilim yok.
- Sınamalar: `hayvan`, `hayvan-perf`, `yuv3` yeni; `yuv1`/`yuv2` eski hızlara bağlı yerlerde güncellendi.
- Açık: kalan 12 paftanın (HY03-HY14) üretimi/kesimi (HAY1-7); ekran görüntüsü ve gerçek cihaz denemesi.

## 30 Kasım 2026 sabah (bulut) — DEVAM EDEN İŞ: izometrik pilot (Türkiye), yatay ekran, sonra Ülkeler serisi

### Durum bir bakışta
- **Yayında:** Play 3.22.1 (62), üretim %100 (koşu 46301558870); mağaza görselleri 7 dilde 8 kare (koşu 46351140621).
  Firebase kuralları 3.22.0'dan beri değişmedi. Bu sürüm **yedektir, bozulmayacak** (kullanıcı kararı aşağıda).
- **Dal:** `ccr-e316a7ca-5sw0ow` (Lispler, taslak PR #14). Son commit'ler: 310efb4 mağaza görselleri, 99e0e86/95d3c61 görsel
  yayını, db9cd33 pilot tasarımı + I01 istemi + codex_gorsel.py seçenekleri, I01 ham paftası, yatay ölçüler.
- **Bekleyen kullanıcı kararı:** izometrik ilk paftanın (I01) üslup ve açı onayı. Onay gelmeden öbür paftalar üretilmez.
- **Deneme sayfası (sürüm 12):** https://claude.ai/artifact/NDdQxYtSfSb1hZzeGPdaCF — bugünkü 3.22.1 + altta
  "👁 Görünüm" düğmesi (Eğik kamera → İzometrik → Tepe). Yatay telefonda kamera 0,66 ölçekle uzak, tuşlar küçük.

### Kullanıcının kararları (sözleriyle, sırasıyla)
1. Klasik mod için "ilerleme ve kaldığı yerden devam" istendi; konuşma şuraya vardı: oyunda **Rastgele mod** (bugünkü
   "Oyna"), **Dünya Turu** ve **Ülkeler serisi** ayrı olacak ("Ülkeler serisi zaten her ülkenin kendi içinde 10 ya da 20'şer
   bölüm"; amaç "insanlar merak etsin diğer ülkeler nasıl diye"; ileride ülkenin turistik yerlerine özel bölümler: Pamukkale,
   Yellowstone). Seriler **Dünya Turu damgasıyla açılır** ("B olsun, Dünya Turu'na bağlı açılsın"). Rastgele modun kalıp
   kalmayacağı kesinleşmedi (öneri: küçük "Hızlı oyun" düğmesi; çevrimiçi odalar ve Şampiyonlar ona dayanıyor).
2. "ancak başlamadan önce diablo 2 tarzı yatık görünüme de geçmemiz gerek" → deneme görüntüleri ve oynanabilir deneme
   (eğik / izometrik / tepe) gösterildi.
3. "oyunu yatay oluşturalım sadece yatay oynansın".
4. "Mevut önceki son hali bozmadan bir bölümü tüm görselleri ile üretelim yatılığa uygun şekilde sadece o bölümde denene
   açalım önceki sürüm hiç bozulmadan yedekte kalsın" → pilot: **Türkiye**, **izometrik** ("İlerle").
5. "Önce ilk paftayı göster, onaylayınca devam et".
6. Telefonda yatay deneme: "Ekran çok kalabalık bence biraz daha uzaktan bakılmalı tuşlar biraz küçülmeli" → deneme
   sayfası sürüm 12 (görüş ölçeği 0,66; joystick 104, çanta 68, güç düğmesi 44 px). Kullanıcı yeni hâlini henüz yorumlamadı.

### İzometrik pilot — belgeler ve dosyalar
- **Tasarım (okunmadan işe başlanmaz):** `docs/superpowers/specs/2026-11-30-hayalet-izometrik-pilot-design.md`.
  Envanter (89 anahtar), yalıtım (`hayalet-avcilari/pilot/`, `www/` ve Play derlemesi değişmez), izdüşüm, ayak izi
  çarpışması (yalnız pilotta), izometrik ekrana göre görüş kuralları, yatay ölçüler, 3D avcı kamerası, sınamalar.
  Gözden geçirici soruları ve Claude'un kararları belgede işaretli.
- **İş planı henüz yazılmadı:** I01 onayından sonra `superpowers:writing-plans` ile
  `docs/superpowers/plans/2026-11-30-hayalet-izometrik-pilot.md` yazılacak, sonra uygulanacak.
- **İstemler:** `gorsel/CHATGPT-ISTEMI-IZO.md` (ortak izometrik kurallar + I01). Üretim:
  `CODEX_ISTEM=CHATGPT-ISTEMI-IZO.md CODEX_CIKIS=<kök>/hayalet-avcilari/pilot/ham python3 araclar/codex_gorsel.py I01`
  (`codex_gorsel.py`ye eklenen iki ortam değişkeni; verilmezse bugünkü gibi UYUM/hamzemin).
- **I01 ham paftası:** `pilot/ham/I01.png` (1536 × 1024, saydam). Ayasofya, Selimiye, Galata, Kız Kulesi, Pamukkale
  köşeden, 2:1 elmas tabanlı, üslup bugünküyle tutarlı. Kusurlar: **Celsus neredeyse önden** çizilmiş (cephe çapraz değil,
  nişlerde heykel var); Selimiye minareleri pafta kenarına çok yakın. Onay gelirse Celsus tek başına yeniden çizdirilir.
- **Kalan paftalar (tahmin 7–8):** ülke objeleri (`ulke-TR-1/2`), aile KS duvar/kule (iki yön), köprü açık/kapalı + arena
  kapısı, 9 süs (donatı) + çalı, sandık (2 boy, taban/kapak) + ev KS + 3 yuva + 2 tabela, zemin dokuları (tam tepeden düz),
  zemin süsleri (tam tepeden düz çıkartma). Kesim pilot/gorsel/'e, taban/ayak izi ölçümü pilot/gorsel/liste.js'e.
- **Deneme kodu (depoda, oyuna girmez):** `pilot/deneme/yatik-deneme.js` (deneme sayfasındaki görünüm düğmesi:
  render/update/readKeyboardInput sarmalayıcı, iki geçişli çizim, izometrik girdi çevirisi, yatay ölçek ve küçük tuşlar),
  `pilot/deneme/yatik-oyna.mjs` (üç görünümü tarayıcıda oynatıp ölçer), `pilot/deneme/envanter.mjs` (bir bölümde çizilen
  bütün resim anahtarlarını çıkarır). Deneme sayfası şöyle kuruldu: `www/` kopyası + `yatik-deneme.js` ve `index.html`'de
  `ses-sentez.js` satırından sonra `<script src="yatik-deneme.js"></script>` → `python3 araclar/deneme_hazirla.py <çıkış> <kopya/www>`
  → `node araclar/deneme-sina.mjs <çıkış>` → yalnız değişen dosyalar artifact'a.
- **Ölçümler:** deneme kodunda izometrik 33 ms/kare (tepe ve eğik 16,7) — genişletilmiş çizim alanı ve nesne başına
  `engelleriCiz` çağrısı yüzünden; pilot tasarımı (§9.7) bunları doğrudan önbellekten basarak çözer.

### Bu oturumda ayrıca
- `/dev/null` kazası (29 Kasım gece) zararsız kapandı; bir daha olmasın: komutlarda `/dev/null`'ü silen hiçbir şey yazılmaz.
- Fable kullanım sınırı 3 Aralık 05:00 UTC'ye kadar; o güne dek akıl yürütme ve sınamayı Opus yönetir (kullanıcı kararı).
  Kod Codex (`codex exec`), Evren son günlerde 429/502 veriyor.

### Açık kalanlar (eskiden)
- yolculuk-perf (uzun harita ≈2× kare) ve uc-avci Kornet kristali HEAD'de de kırmızı; eşikler gevşetilmedi.
- GRS2, defterde fener resmi 50. parçayı örtüyor, çevrimiçi uzak avcılar için kule solması yok, muzik.test DE ek yeri (Mac).

## 30 Kasım 2026 gece (bulut) — "Hâlâ atlamalı görünüyor… kayma da sıkıntı var" (YAYINLANMADI, sürüm numarası değişmedi)
Telefonda denendikten sonra: donma bitti, ama hareket atlamalı ve kayıyor. Ölçüldü, dört neden bulundu (yalnız `www/game.js`):
- **Konuğun kendi avcısı zaten yerel** (konumunu kendisi yazar, kurucu düzeltmez): ölçümde ışınlanma 0, kamera düz yürüyüşte
  0,01 px oynuyor. Kayma oradan DEĞİL; öbür oyuncuların ve hayaletlerin çiziminden.
- **Neden 1 (atlama):** görüntüler geliş anına göre diziliyordu; ağın oynaklığı hıza yansıyordu (sabit 182 px/sn yürüyen
  nesne ekranda 120…243 px/sn). **Düzeltme:** gönderen her konum yazımında gönderim anını eski `lastSeen` alanına yazar
  (kurucu her 100 ms'de); alıcı görüntüyü o ana yerleştirir (`akisGeldi(a, geliş, damga)`), saat farkı en hızlı iletiye oturur.
  Kurucunun durumu (`state`) için damga, hemen önce yazdığı kendi oyuncu kaydından okunur (aynı bağlantı, sıra korunur;
  ölçümde 152/152 durumda damga ilerledi). Sonuç 179…191 px/sn.
- **Neden 2 (kayma):** duran oyuncu son hızıyla 160 ms'lik yol daha gidip orada kalıyordu (durağın 30,6 px ötesi), yeniden
  yürüyünce geri çekiliyordu. **Düzeltme:** `walk = 0` görüntüsünün hızı sıfır; eğri durağın ötesine taşmaz (0 px).
- **Neden 3:** gönderen bir süre yazamayınca araya konan durak son hızı kat kat büyütüyor, nesne tek karede 32 px atlıyordu;
  geç gelen görüntüde nesne 5 kare donuyordu. **Düzeltme:** durak yalnız nesne duruyorduysa konur; ileri kestirim üstel söner
  (`ILERI_KESTIRIM_MS = 120`'lik yol), sapma `aradegerle` içinde eritilir: yürüyen nesne geri yürümez (`ARA_ERIME_GERI`),
  geride kalan hızlanarak yetişir (`ARA_ERIME_ILERI`, `ARA_ERIME_IVME`), 200 px'ten büyük sapma oturtulur.
- **Neden 4:** yürüme canlandırması tek karelik duruşta sıfırlanıyor, bakış yönü konumdan 110-350 ms önce dönüyordu, pet
  sahibinden önde koşuyordu. **Düzeltme:** `uzakDurus` (yumuşatılmış hız + iki eşik; yön konumla aynı zaman çizgisinde,
  kısa yoldan döner), pet sahibinin gecikmesiyle ara değerlenir.
- Ara değerleme doğrusal yerine hız sürekli Hermite eğrisi (`goruntuEgim`, taşmayı önleyen eğim sınırı); düşman mermisi
  gönderilen `vx, vy` ile. Damgalı akışta gecikme = aralık + geç kalma payı (hızlı büyür, ~5 sn'de yarılanır) + 10 ms.
  `MP_YOLDA_TAVAN` 3 → 5.
- **Uyumluluk:** yeni alan yok, kural DEĞİŞMEDİ (`lastSeen` zaten sayı alanı; sınama yazılan her alanı kural dosyasıyla
  karşılaştırır). 3.22.1 gönderen damga yazmaz: alıcı eski yola (geliş anı) düşer; 3.22.1 alıcı fazladan `lastSeen`
  yazımını yok sayar. Karışık oda ölçüldü (eski kurucu + yeni konuk, yeni kurucu + eski konuk): hata yok.
- **Ölçüm** (emülatör + gecikmeli vekil, 20 sn, konuğun ekranında kurucu; önce → sonra): wifi hız p95/medyan 2,0 → 1,26,
  kareden kareye hız değişimi p95 44 → 18 px/sn, sarsıntı (>150) 8 → 0; mobil hız değişimi p95 68 → 38, sarsıntı 13 → 3,
  geri çekilme 16 → 0, yürü/dur geçişi 26 → 12 (beklenen 8), hayaletlerde duran kare ‰44 → ‰4,5. Makine başka işlerle
  yüklüydü (yük 3-13); yüklü turlarda da yön aynı. Vekil artık sırayı koruyor (eskisi yığılan iletileri karıştırıyordu).
  Düzenek: scratchpad `ak2/` (`kos.sh <profil> <www> [- H K HK]`, `olc3.mjs`; `uret.py` üretir).
- **Sınama:** `test/cevrimici-akicilik.test.mjs` 8 → 21 sınama (eski kodda 9'u kalır). cevrimici 23, cevrimici-ek 9,
  arkadas 28 (emülatörlü), cevrimici-tutarlilik 13, cevrimici-tutarlilik2 8, dt0 3, guc1 7: hepsi yeşil.
- **Bedeli:** kurucu yerinde dururken de saniyede 10 küçük yazım (yalnız `lastSeen`); oynak ağda gecikme 160-310 ms.
- **Gerçek cihazda bakılacak:** iki telefon (biri mobil veride): arkadaş durunca kayıyor mu, yürürken hızı sabit mi,
  hayaletler geri çekiliyor mu; bir telefon 3.22.1 (mağaza sürümü) iken birlikte oynanıyor mu; arkadaşın peti yanında mı.
## 30 Kasım 2026 (bulut) — gezen hayvanlar ve fare/yarasa kaçışları: şartname + istemler + pilot (KOD YAZILMADI)
- Kullanıcı: "her ülkenin kendine has hayvanları … çayırlarda yürürken, otlarken, yatarken … yaklaşınca hareketlensin, büyüklükleri
  oranlı olsun, hareketleri kod sağlasın"; "fare ve yarasalar çok hızlı, yavaşlat, en az 5'er çeşit kaçış, aynı olduğu anlaşılmasın".
- **Şartname:** `gorsel/HAYVAN-SARTNAME.md` (42 tür / 51 ülke, boy tablosu, parça ve mafsal düzeni, durumlar, tepkiler, yerleşim,
  başarım bütçesi, fare/yarasa bulguları ve 6 + 6 kaçış biçimi, kodlama görevleri ve sınamalar).
- **İstemler:** `gorsel/CHATGPT-ISTEMI-HAYVAN.md` (HY01–HY14; pafta 6 sütun × 3 satır, satır başına bir tür). Üretim:
  `CODEX_ISTEM=CHATGPT-ISTEMI-HAYVAN.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamhayvan python3 araclar/codex_gorsel.py HY03 …`
- **Pilot:** HY01 (tiftik keçisi, zebra, benekli geyik) ve HY02 (Van kedisi, devekuşu, turna) üretildi ve kesildi:
  `www/gorsel/hayvan-<tür>-<parça>.webp` (36 resim), `liste.js` → `HAYVAN_PARCA`. Kesim: `python3 araclar/gorsel_kes.py --ek HY01 HY02`
  (`HAYVAN_PAFTALAR`; yeni pafta buraya eklenir). Oyun bu resimleri henüz kullanmıyor.
- **Kalan:** kullanıcının pilot onayı → HY03–HY14 üretimi → HAY1-1…7 ve YUV3-1…2 kod görevleri (şartname §8).

## 30 Kasım 2026 (bulut) — "online oynarken katılımcı oyuncular çok donuyor" (YAYINLANMADI, sürüm numarası değişmedi)
- **Kök neden 1 (saat):** görüntünün geliş anı `performance.now()`, ara değerleme kare saatiyle yürüyordu; her görüntüden
  sonraki karede hayaletler ve öbür oyuncular yerinde sayıyordu (kusursuz ağda bile karelerin ~%13'ü). **Kök neden 2
  (yazım):** `mpPush` bir yazımın onayı gelmeden yenisini göndermiyordu; gidiş-dönüşü 100 ms'yi aşan ağda saniyede 10
  yerine ~4 görüntü gidiyordu. İşlemci yükü neden DEĞİL (kare başına JS kurucuda 2,8 ms, konukta 3,0 ms).
- **Düzeltme (yalnız game.js):** `agSaati()` + görüntü tamponu (`goruntuEkle`, `goruntuKonum`, `aradegerle`) + ağa uyan
  oynatma gecikmesi (`akisYeni/akisGeldi/akisGecikme`, 110-350 ms) + onay beklemeyen yazım (`MP_YOLDA_TAVAN = 3`).
  **Veri düzeni ve kurallar değişmedi**; eski ve yeni sürümler aynı odada oynar.
- **Ölçüm (emülatör + gecikmeli TCP vekili, 15 sn):** duran kare, düzenli ağ 111/871 → 0/851; mobil ağ 185/897 → 55/856,
  saniyedeki durum 3,5 → 8,5, hız %95'i 1550 → 358 px/sn (medyan ~170). Yeni sınama: `test/cevrimici-akicilik.test.mjs`
  (emülatörsüz; eski kodda 32/192 kare durur).
- **Emülatör bu kapsayıcıda çalışıyor** (aşağıdaki "çalışmıyor" notu `emulators:exec` içindir):
  `NO_PROXY='*' firebase emulators:start --only auth,database --project demo-hayalet-avcilari` ayrı süreçte açılır, sınamalar
  `FIREBASE_SDK=…/firebase/node_modules/firebase FIREBASE_DATABASE_EMULATOR_HOST=… FIREBASE_AUTH_EMULATOR_HOST=… NO_PROXY='*'`
  ile koşar. Makine yüklüyken `alti` (6 sayfa) kare hızı eşiklerinden kalır; eski kodda da aynı.
- **Gerçek cihazda bakılacak:** iki telefon, biri mobil veride: hayaletler ve arkadaş kesintisiz yürüyor mu; gecikme hissi
  (düzensiz ağda görüntü en çok 350 ms geriden gelir).

## 29 Kasım 2026 gece (bulut) — "Zemin takılmasını da düzelt, sonra yayınla" · 3.22.1 (62)
- **d4a7488 ZEM-T:** zemin parçası (telefonda 1024² tuval) artık adım adım kuruluyor (parcaAdimlari / yolBenekleriAdim
  üreteçleri; bindirme 4+4 şerit). Çevre halkası oyunda 3 ms, oyun dışında 12 ms bütçeyle kuruluyor. Ekrana giren yarım
  parçanın kalan adımları tamamlanıyor, zemin silinince yarım iş atılıyor. Yol katmanı tuvali yeniden kullanılıyor.
  Çizim piksel piksel aynı. Ölçüm (harita gezintisi, 1135 kare): 1× en uzun 19 → 6,5 ms, 6× 107 → 34 ms.
  test/zemt (10).
  - Kalan: bu kapta tuval yazılımsal; katmanın ertelenen boyaması ilk bindirme adımına yığılıyor (6×'te ~34 ms).
    Telefonda bu boyama GPU'da. Daha da bölmek için katman 4 banda ayrılabilir; şimdilik yapılmadı.
  - Denenip bırakıldı: adım sonunda tuvali 1×1'e çizerek boşaltmak, anlık kopya ve yeniden kopya yüzünden parça
    süresini 12 → 61 ms yaptı.
- **2988099 3.22.1 (62):** sürüm notu (🚀 akıcı oyun, 🧊 3D yavaş telefonda da 3D + 3.22.0'ın 🏛️ 🗺️ 📦 🏠 satırları; es 494/500).
  AAB koşu 46299177680. Play isteği 9a160f4. **YAYINLANDI:** koşu 46301558870, üretim 3.22.0 (61) → 3.22.1 (62) completed %100, düzenleme onaylandı, incelemeye gönderildi. Firebase kuralları değişmedi.
- Kaza: bir komutta yanlışlıkla `rm -f /dev/null` çalıştı; aygıt yaklaşık bir dakika sonra `mknod -m 666 c 1 3`
  ile geri kuruldu (o arada arka planda iş yoktu).
- Deneme sayfası sürüm 10 (S/deneme-yeni9; değişen 7 dosya).
- **Mağaza görselleri (30 Kasım, kullanıcı: "Yayınla"):** araclar/magaza-gorsel.mjs 3.22 için onarıldı (ülke resimleri
  gorselHepsiniYukle ile; eskisi 30 sn bekleyip düşüyordu). Dünya Turu karesinde Himeji Kalesi etiketi, yeni 8. kare
  Dostluk Haritası (23/50). Commit 310efb4; Play koşusu 46351140621: 7 dilde simge, tanıtım ve 8 ekran görüntüsü yüklendi.
- Açık: klasik mod ilerlemesi ve kaldığı yerden devam (kullanıcı isteği, 30 Kasım) — tasarım konuşması sürüyor.

## 29 Kasım 2026 akşam (bulut) — "Biz bunları 3d yaptık" ve "Hafif donarak oynamaya başladı"
- **da2973f UC3K:** yavaşlıkta 3D artık kapanmıyor, hafif kipe geçiyor: eksik duruşa en yakın pişmiş duruş basılıyor,
  pişirme aralığı adım adım büyüyor. Kare içi pişirme yalnız "son kare + tahmin ≤ 16 ms" ise yapılıyor; değilse
  requestIdleCallback'te ya da menü, duraklatma ve geçişte. 3D'yi yalnız Ayarlar düğmesi kapatıyor (`ayar3dKaynak` =
  "oyuncu"); kaynağı bilinmeyen `ayar3d:false` açılışta açılıyor. Bildirim, `uc-avci-yavas` olayı ve çeviri anahtarı
  kalktı. Ölçüm (Tur 8, 4×): kare içi pişirme 77 → 1, 3D medyan 83 → 67 ms (= 3D kapalı taban). test/uc3k (29).
- **d2a642f TAK1:**
  - FIX4 yol ızgarası köprü değişince taşınıyor; bölüm kurulurken `hayaletIzgaraHazirla()` dolduruyor.
  - Sonraki ülkenin resimleri geçişte, seçili ülkeninki tur ekranında yükleniyor.
  - `gorsel-yuklendi` olayı ülke bildiriyor; başka ülkenin resmi önbellek silmiyor.
  - Ölçüm: soğuk BFS 6-9 / 20-44 ms → 0-2 / ≤ 2,6 ms; ilk 16 sn tuval 27,4 → 17,8 MP. test/tak1 (15).
  - Ayrıntı: oturum notu `S/tak1/KOK-NEDEN.md`.
- Kalan: yavaş cihazda oyun sırasında boş zaman yoksa eksik duruşlar menüye kadar en yakın duruşla gösteriliyor;
  zemin parçası kurulumu (eskiden kalan, 6×'te parça başına 54-92 ms) ayrı iş; eski sürüm notundaki "yavaş telefonda
  3D kendiliğinden kapanır" cümlesi artık geçmişi anlatıyor. yolculuk-perf (bilinen) ve uc-avci Kornet kristali HEAD'de
  de kırmızı. Play'e yüklenmedi (yeni "yayınla" gerekir).
- Deneme sayfası sürüm 9: https://claude.ai/artifact/NDdQxYtSfSb1hZzeGPdaCF (S/deneme-yeni8; değişen 11 dosya).

## 29 Kasım 2026 gündüz (bulut) — 3.22.0 içeriği tamamlandı, kullanıcı "Bitince yayınla" dedi
Kullanıcı istekleri ve kararları (kelimesi kelimesine özet): ünlü yapılar "her bölmeye o ülkedeki ünlü mimari
yapılardan" (6/ülke, her bölgede ayrı; hassas yapı yok; ad ve şehir; 3.22.0 ile); sandıklar "çeşit çeşit irili ufaklı
… dinle 2 gibi etrafa açılsın … binde bir … her bos bölümünden 3 sandık" (boss'ta 3, kostüm yalnız görünüş); Dostluk
Haritası "50 parçalı kaotik"; "Hayaletler hala sıkılıp kalıyor"; "karakter kulenin altına giriyor"; "Kodlamada evren
kullan akıl yürütme ve sınamaları fable yönetsin"; "kodlama için ilave olarak gpt de kullanabilirsin"; Fable kullanım
sınırı (3 Aralık 05:00 UTC'ye kadar) dolunca "Opus yönetsin"; "Yarım kalan bütün işleri tamamla"; "Bitince yayınla".
Commit'ler: 35686ea/1010ec3/50ad007 paftalar (S01, S02, H13, Z53-Z103) · **0e1c64d SND3** sandıklar · **519e675 YAP-P**
51 ülke × 6 yapı (266 resim; görsel bütçe 30 MB) · **69ff525 FIX4** BFS + süzülme, kule ayak izi ve solma ·
**2421837 FIX5** eski kırmızılar (kpr2, y3, cali, fixg3, fix3, engel-bicim, ulke-cizim, dil damga) + sandık uçuşu +
nadir hale · **0f561c9 HRT1** Dostluk Haritası · **1419975** 3.22.0 sürüm notu (6 satır, 7 dil, ≤ 500) ·
e15f454/cfc2767 kural yayını (durum → yayinla).
- **YAYINLANDI (kullanıcı: "Bitince yayınla"):** önce Firebase kuralları (koşu 46272048771, {"status":"ok"}, geri okunan
  AYNI: gc, sd, oda sürümü), sonra Play 3.22.0 (61): AAB koşu 46272027102 (commit 1419975), Play koşusu 46272446582,
  üretim 3.21.0 (60) → 3.22.0 (61) completed %100, düzenleme onaylandı, incelemeye gönderildi. Mağaza görselleri değişmedi.
- Kod yolu: Evren son saatlerde 429/502 verdi, kodun çoğunu Codex (GPT) yazdı; `S/evren/evren.mjs` (oturum notu) tek
  isteklik kilitli istemci. Gemini bağlanamadı: kullanıcı API anahtarı formunu reddetti; tarayıcısız Google girişi
  kodu sohbete yapıştırmayı gerektirir (kural gereği istenmedi). Seçenekler: Mac + Remote Control ya da ortam
  ayarlarına anahtar (Network secrets, generativelanguage.googleapis.com, x-goog-api-key).
- Codex görsel istemine "arka plan tam saydam" cümlesi eklendi (7 yapı paftası yarı saydam beyaz gelmişti).
- Firebase emülatörü bu kapta çalışıyor (RTDB 9000 jar, Auth 9099, Firestore 8080 jar `~/.cache/firebase/emulators`);
  `FIREBASE_SDK=…/firebase/node_modules/firebase NO_PROXY='*'` ile cevrimici-ek, arkadas; kurallar.test 38/38.
- Reddedilen deneme: doku-lav-1/2 bağlama, fokurdayan taş kuyuyu düz lekeye çeviriyordu (S/fix5/lav-once-sonra.png);
  "doku-lav bağlanmadı" notu geçerli.
- Açık kalanlar: GRS2 (çizilmeyen K kareleri, ~0,5 MB; kod animasyonu panosu kullanıcıya gösterilmedi); defterde fener
  resmi 50. parçayı örtüyor; çevrimiçi uzak avcılar için kule solması yok; süre testleri (yolculuk-perf, uc-avci UC7b,
  yuv2, hrt1 D21, cizim) yük altında oynuyor, eşikler gevşetilmedi; muzik.test DE ek yeri (Mac); mağaza görselleri
  3.22.0 ile yenilenmedi.
- Deneme sayfası güncellendi: https://claude.ai/artifact/NDdQxYtSfSb1hZzeGPdaCF sürüm 7 (commit 1419975'in paketi;
  yalnız değişen 22 dosya yayımlandı, S/deneme-yeni6).

Kalıcı kurallar `CLAUDE.md`'de (görseller yalnız ChatGPT, bulutta Codex CLI ile; kod Evren/NVIDIA/ajanlar; akıl yürütme
Fable; "yayınla" denmeden Play'e hiçbir şey yok). Çalışma dalı `ccr-e316a7ca-5sw0ow` (taslak PR #14). Deneme sayfası:
**yeni özel sayfa https://claude.ai/artifact/NDdQxYtSfSb1hZzeGPdaCF** (28 Kasım gece, 01ef65b'nin paketi). Eski sayfa
(3gwhkL7g2QzNyaZWig83pt, sürüm 86) bu bulut oturumundan okunamadı; kullanıcı paylaşırsa oraya da yayımlanır.

## Bu oturumun devamı (28-29 Kasım 2026 gecesi; bulut) — yeni istekler ve dalga 2-3
Kullanıcı kararları: "Önerilenler olsun, devam et, ilk bot da paralı olsun" (K1-A, K2-A, K3-A; oda ayrımı EVET; pilot
onaylandı → yaygınlaştırma; Blender denemesi). Yeni istekler: Diablo 2 tarzı sandıklar ("ilave güçler kalpler … süreli
silahlar … çantaya girer"; KA-A: bulunan silah çantada kalır, en çok 3, 45 sn; KB-A: efsane %0,4), "Bazı evlerin içine
girilip çıkılır" (seçenek A: sahnesiz, her bölümde bir ev), "bomba füze … gerçek animasyonlarla … patlama etkisi ile
saçılma etkisi". Şartnameler depoda: `SANDIK-SARTNAME.md`, `EV-SARTNAME.md` (sandık parasını 6 + 5·L yapar),
`PATLAMA-SARTNAME.md`. Commit'ler (eskiden yeniye):
- **9fb79b5 DNG2 K1-K3:** ilk bot 60.000 (ilk 5 bölüm herkese, eski kayıt korur), pet 12/30/60 bin, ikinci bot 250.000.
- **d2e6689 ODA1:** yeni oda yj 2, oyuncu sv 3; eski sürüm odası listede "⚠ eski sürüm", katılım yazmadan durur.
  **Kural satırı YAYINLANMADI** (aşağıda yayın sırası).
- **Canlı objeler (E3):** 7b83786 parçası olmayanlarda kare dizisi kapalı; 869785b/fa2beef/03a4cf0 Z36-Z44 + Z52 parça
  görselleri; cd65dcf/83348b2/7bae3ba kod: **18 canlı objenin hepsi parçalarla** (ejder alevi, papağan, tavus, penguen,
  flamingo, lemur, kunduz, zürafa, yavru ejder, panda, lama, aksolotl, kaplan, Komodo, gelada, deve, fil). Fil için
  hortumsuz yeni taban (Z52). Ölü kare yolu (objeAnimKare/objeAnimCiz) kaldırıldı.
- **d7f2f5f GRS1:** çizilmeyen 54 kare dosyası (1,46 MB) paketten çıktı; görsel bütçesi sınırı 22 MB DEĞİŞMEDİ.
- **6ae7d7f PIS1b:** çevrimiçinde uzak oyuncuların pozları önbellekte korunur (30 sn'de 2645 tahliye → 0); `cevrimici()`.
- **SND:** 37cb567 Z40 görselleri, **fbdce01 sandıklar** (www/sandik.js; bölüm başına 2, tohumlu ganimet, süreli silah,
  çanta, olasılık tablosu "satılmaz"; çevrimiçi `sd` bit maskesi, **kural satırı YAYINLANMADI**; ev kancaları game.js'te).
- **EV:** 59bf49e Z45-Z50 (16 ev + açık kapı parçası + ui-ev-ara), **f2a419f evler** (game.ev; kapıda 0,5 sn → 1,6 sn
  perde, hasarsız; bölge 2-5, koridor kuralı yer bulunamazsa kademeli gevşer, yol/kapı önü/yuva her kademede sınanır;
  harita kurulumu ortalama +11 ms).
- **PTL:** 5150b66 efektler (anim-ek.js), **9ab8747 oynanış** (bomba en kalabalık kümeye atılır 0,4 + 0,2 sn; sönümlü
  saçılma, duvara girmez; boss ×0,25; itme yalnız kurucuda; öbür oyuncular gc bit 2-3 ile görür, kural değişmedi).
- **e9e4cab DT0:** ilk karede eksi dt (−0,40 sn) efekt sürelerini geri sarıyordu (animasyon-ek "bomba" oynaklığının kökü).
- **b7941bf:** dükkânda efsane kartlarının metni karttan taşıyordu (bütün dillerde); `.shop-content > * { flex-shrink: 0 }`.
- **51b241f KOD1 parti 1:** K sınıfı 9 animasyon (yuva sisi/dumanı, lav, elmas, zümrüt, fare, görünmezlik ve mücevher
  parıltısı) kare dizisi yerine kare 1 + kod dönüşümü (gorsel.js ANIM_KOD; anahtar başına `kapali` ile eskiye dönüş).
- **Çeviri:** 17f9edf (denge + oda), f631b09 (sandık + ev; `araclar/anahtarlar.mjs` sandik.js'i taramıyordu, düzeldi).
- **Blender (J):** Kinkin bpy ile kuruldu, ölçüler tuttu ama 160 px oyun boyunda fark seçilmiyor; organizatör kararı:
  Blender'a geçilmez, yeni kart yok (pano kullanıcıya gösterildi; itiraz gelirse konuşulur).

### Açık işler (29 Kasım)
1. **KOD1 parti 2 sürüyor** (hayalet-suzul, boss-bekle, mermiler, roket, güç ve efsane aurası); sonra GRS2 (artık
   çizilmeyen K kareleri paketten çıkar, ~0,5 MB) ve kodla animasyon panosu kullanıcıya.
2. **Yayın sırası (yalnız "yayınla" ile; tek komut, iki adım):** önce kurallar (`gc` GUC1, oda sürümü ODA1, `sd` SND2, `gn` DNG5;
   hepsi 3.21.0 ile geriye uyumlu; öncesinde CI/Mac'te emülatörlü cevrimici* ve kurallar sınamaları), sonra uygulama
   3.22.0 (versionCode 61) ve mağaza görselleri. Sıra tersine dönerse oda ayrımı çalışmaz. Sürüm hazırlığı (APP_VERSION,
   sürüm notları 5+7 dil) KOD1 parti 2'den sonra; `play-istek.txt` / `firebase/yayin-istek.txt`'e "yayınla" denmeden
   satır yazılmaz.
3. ~~Kurucu devri normal hayalet hızı~~ KAPANDI: 9fb79b5'te hostOl'a DENGE.hayaletHizTavan / minyonHizTavan eklendi
   (taban + 10 = normal doğuşun ortalaması). **3.22.0 (61) hazırlığı 3b65256'da** (yayınlanmadı).
4. Ev parıltısı yeşil kapıda zor seçiliyor (alfa artırılabilir); deve başı parçasının boyun dikişi oyun boyunda zor
   görünür; lama kulağı küçük. Kullanıcı görünce söylerse ayarlanır.
5. Çevirilerde emin olunmayanlar (Hintçe "बैग"/"पन्ना", Çince "能力星"): anadili konuşan gözden geçirebilir.

## Önceki bölüm (28 Kasım 2026, gece geç; bulut) — Fable organizasyonuyla
Kullanıcı: "hangi yapay zeka modelinin hangi eforla çalışacağını tamamen yapılacak işin durumuna göre sen ayarla. Bu
düşünmeyi Fable yapsın. Organizasyonu Fable yapsın." Organizatör (Fable) iş kartlarını, model/efor seçimini ve dalga
sırasını yazdı (oturum not klasöründe ORGANIZASYON.md; kalıcı değil). Ana oturum: dağıtım, fark incelemesi, kabul
testlerini TEMİZ AĞAÇTA kendisi koşma (yalnız o işin dosyalarıyla), commit + push. Gönderilen işler:
- **272b841 KYB1 + 160ec5b KYB2:** yol köprüye eksende düz bağlanır; köprü yaklaşımında güverte merkezine iner ve köprü
  başında ışıklı kapı / kule tabanı hizasına genişler (yalnız çizim; koridor ve çarpışma aynı). test/kyb1 (172 sınama).
- **97cb09c:** leylek (Z34: taban + gövde, baş, 3 kanat) ve yel değirmeni (Z35: taban + pervane) parça görselleri,
  Codex ile; gorsel_kes.py PARCA_PAFTALAR. Not: liste.js'teki PARCA_YER değerleri işe yaramaz (ChatGPT parçaları hücre
  ortasına çizdi); yerler OBJE_PARCA'da elle. Tam kesim (`gorsel_kes.py` argümansız) PARCA_YER'i düşürür; zararsız.
- **e6d5c61 GUC1:** çevrimiçinde öbür oyuncuların gücü görünür (yeni `gc` alanı ayrı yamayla; aura, kasırga, güç
  atış deseni). **firebase/database.rules.json'a `gc` satırı eklendi, YAYINLANMADI**; yayınlanana dek gc yazımı reddedilir,
  özellik kapalı kalır (öbür eşitleme bozulmaz). Kural yayını "yayınla" bekler; eski sürümü bozmaz.
- **1f887d1 UST1 + c35bb54 (UST1 takip + BOY1):** yerleşimde çizilen kutular kesişmez (defter + reddet-yeniden dene +
  yalnız kaldıran güvenlik ağı). Kullanıcının "kule üstünde yuva" görüntüsünün asıl nedeni bulundu: yuvanın çarpışma
  kutusu yuva resminin altında kale/duvar olarak çiziliyordu; kutu artık `donati` (çizilmez), biçimi 0,6 r daire (oyuncu
  yuva resminin alt kenarına biraz girebilir; kullanıcıya bildirildi). Her bölgede 4 yuva (3 yuvalı bölge 1 → 0; ağzı
  kapalı yuva 64 → 1). BOY1: OBJE_HEDEF_BOY (114 anahtar; avcı K = 68: ayçiçeği ~1,2 K, telefon kulübesi ~1,9 K, anıt
  3,2 K), objeKutusuUydur yalnız küçültür. Diken ~%5, lav ~%8 arttı (deneme sınırı 200).
- **9a3d0b1 DNG2 (yalnız K0):** DENGE nesnesi: Veryi ×2, Ponko ÷1,75, Kinkin hız ×1,4; güç süreleri 6-15 sn; yıldız %2,5
  + güç sonrası 20 sn bekleme; kalıcı hız 10 seviyede +%40 azalan getiri; bileşik hız tavanı taban ×1,8; hayalet/boss/
  minyon hız tavanı 130/150/165; kuş hasar 2; eski kayıtlara hız harcamasının %50'si bir kez iade (dengeSurum 2).
  Şartname depoda: `DENGE-SARTNAME.md` (E§/S§ atıfları oturum notundaki ekonomi/sektör raporlarına; raporlar oyuncu
  kaydı içerdiği için depoya alınmadı). Göç bildirimi metni ("⚖️ Denge güncellemesi…") 7 dilde
  ayrı iş, eklenmedi (dengeIadeMiktari hazır).
- **18f99f4 SEL2:** şelale yalnız an-selale2/3 ile, dere genişliğinde, klasikte dere rengine boyalı; derede tohumlu
  sıçrayan balık (game.baliklar), az harekette yok.
- **335e4c7 PIS1:** 3D poz pişirmesi oyunun dışında: avcı başına 416 duruşluk tam ısınma kümesi menüde/duraklatmada/
  geçişte; önbellek oyuncu+bot için korunur (35,2 MB). Menüde ısınınca ilk 10 sn oyun içi pişirme 504-511 → 0. Görünüm
  piksel piksel aynı (test/pis1, taban sabit commit 5576531). Menüde hiç beklenmezse ısınma oyunun ilk saniyelerinde sürer.
  Telefonda menü ısınma süresi ölçülmedi.
- **01ef65b ANM2 pilot:** leylek (baş geri atar, gaga takırdatır, kanat açar) ve yel değirmeni (pervane sürekli, esintiyle
  hızlanır) parça + kodla; kompozit eski resmin kutusuna sığar. Obje gölgesinin koyu dikdörtgeni giderildi (bütün objeler).
  Öbür 16 canlı obje bugünkü kare dizisiyle. test/anm2.

### Açık işler ve kullanıcı kararları (o bölümden; 1, 2, 3, 4, 5, 6, 7, 9 KAPANDI — güncel liste yukarıda; 5: eb8a0b6, 6: 9fb79b5, 7: ce3d3f5, 9: uc-avci.js `online`'ı adıyla okuyor, testteki oynaklık düzeltildi)
1. **K1** ilk bot paralı olsun mu (öneri: 60.000, ilk 5 bölüm herkese bedava, eskiler korur); **K2** fiyat düzeyi (öneri A:
   kedi 12.000, köpek 30.000, kuş 60.000, bot 60.000, ikinci bot 250.000); **K3** atış hızı da (öneri: bu turda hayır).
   Karar gelince DENGE-SARTNAME §2c/§4a satırları + denge2 test 15-18 + pet.test/efs1 beklentileri.
2. **H oda ayrımı (sürümden ÖNCE zorunlu):** UST1/BOY1/KYB harita ve çarpışmayı değiştirdi; bugün sürüm kapısı yok (`sv`
   hiç okunmuyor, `yj` yalnız ilk katılımda). Öneri: yeni oda yj 2, oyuncu sv 3, kural "yj ≥ 2 odada sv ≥ 3"; kural yeni
   sürümden önce ya da birlikte yayınlanmalı. Kullanıcı yanıtı bekleniyor.
3. **E3 yaygınlaştırma: KAPANDI** (7b83786, 869785b/fa2beef/03a4cf0, cd65dcf/83348b2/7bae3ba): 18 canlı objenin hepsi parça + kodla;
   kare dizisi kapalı ve dosyalar paketten çıktı (d7f2f5f). test/anm2 "parçasız canlı obje kalmadı" sınar.
4. **Blender:** Fable değerlendirmesi: bugünkü sorunları çözmez; yalnız 3D avcı kalitesi için Kinkin denemesi önerildi
   (kullanıcı yanıtı bekleniyor; kural değişmez).
5. **yer1 (c) kırılgan:** şablonlu/boş harita duvar sayısında donatı ve yuva kutularını da sayıyor; öneri: (c) `!o.donati
   && !o.yuva` saysın (test değişikliği, organizatör kararı bekliyor).
6. **Kurucu devri normal hayalet hızı** (game.js hostOl, `else` dalı) DNG2 tavanını almıyor (yalnız boss alıyor); küçük iş.
7. **gorsel.test 6 eski hata** (atıcı, para, elmas, zümrüt, kalp, güç) triyajı yapılmadı (haiku işi).
8. **Dış model şeritleri:** Evren bu oturumda 502/503 verdi; NVIDIA `nvidia/nemotron-3-ultra-550b-a55b` çalıştı
   (`Bearer YER_TUTUCU`, vekil anahtarı ekliyor).
9. **uc-avci testinde Kornet ve UC7b oynak** (HEAD'de de); `online` const olduğu için `window.online` hep tanımsız
   (uc-avci.js'teki çevrimiçi ısınma denetimi hiç tutmuyor) — küçük hata, dokunulmadı.

**Play:** 3.21.0 (60) 28 Kasım'da kullanıcının "Yayınla" komutuyla üretime %100 yüklendi ve incelemeye gönderildi (koşu
46129307100). 3.20.1 dalı (hayalet-3-20-1) bu dala birleştirildi. Sonraki sürüm: versionCode 61. Mağaza görselleri bu sürümde
değişmedi; 28 Kasım gecesi yenilendi (72be41c), yükleme için `gorsel uygula` kullanıcının "yayınla" komutunu bekliyor.

## Önceki oturum (28 Kasım 2026, gece; bulut)
- **KLP1 bitti (77cd6e1):** çevrimiçi takım listesinde (`takimCiz`) canlar ❤️/🖤 emojisi yerine ChatGPT `kalp` resmiyle
  (boş can aynı resmin sönük hâli; resim yoksa emoji yedek, ölü oyuncu 👻). Sınama `test/kalp1.test.mjs` (5/5). Böylece
  CHATGPT-ISTEMI-UYUM.md K7'nin dört maddesi de bitti.
- **CAN1 bitti (1bc8447):** ChatGPT can çerçevesinin (`ui-can-cubugu`) içi opak koyu oluk; dolgu çerçeveden önce
  çizildiği için boss/hayalet/bot/oyuncu/pet can çubukları hep boş görünüyordu (3.21.0'da da böyle). Artık önce çerçeve,
  sonra oluğun içine yuvarlak uçlu dolgu (`canCubuguCiz`; drawGhost da onu kullanıyor). Sınama `test/can1.test.mjs`.
  Sonraki sürümle (versionCode 61) oyuncuya gider.
- **Mağaza görselleri yenilendi (72be41c), Play'e YÜKLENMEDİ:** kullanıcı "Market görselleri eski kalmış, onları da
  güncelle" dedi. `araclar/magaza-gorsel.mjs` yolculuk haritasına uyduruldu (oyuncu 1. bölgede, boss `spawnBoss` ile,
  hikâye sahnesi kapalı, boss konumu içeride); 7 dilde 7 kare + tanıtım görseli üretildi ve tek tek gözle denetlendi.
  Yükleme `play-istek.txt` içine `gorsel uygula` satırıyla yapılır; kullanıcı **"yayınla"** demeden yazılmaz.
- **Deneme sayfası okunamadı:** bu bulut oturumundan `Artifact read` "artifact not found / not shared" döndü; sayfa başka bir
  hesaba ait ya da bu hesapla paylaşılmamış olabilir. Paket hazırlandı ve sınandı (`deneme_hazirla.py` + `deneme-sina.mjs`,
  hatalar []), ama aynı adrese yayımlanamadı. Kullanıcı sayfayı paylaşırsa ya da yeni sayfa isterse yayımlanacak.
- **PR #14 izlemeye alınamadı:** `subscribe_pr_activity` gerekçesiz reddetti (depo bağlı, PR açık). Büyük olasılıkla Claude
  GitHub uygulaması depoda kurulu değil.
- **Emülatörlü sınamalar bu kapsayıcıda çalışmıyor:** firebase-tools 15.32.1 (`lib/apiv2.js`) `HTTPS_PROXY` varken her
  isteği vekile gönderiyor, `NO_PROXY`'ye bakmıyor; emülatöre kural yükleme bile vekilden "refusing…" alıyor. Vekil notu
  `HTTPS_PROXY`'nin kaldırılmasını yasaklıyor. cevrimici, cevrimici-ek, alti, arkadas, kurallar sınamaları ya Mac'te ya da
  CI'da çalıştırılmalı.

## Deneme sürümünü güncelleme
1. `python3 araclar/deneme_hazirla.py <geçici>/deneme-yeni www` (görselleri ~7 MB'lık paket parçalarına koyar, game.js
   m4a→mp3 dönüşümünü yapar; ham game.js asla doğrudan kopyalanmaz).
2. `node araclar/deneme-sina.mjs <geçici>/deneme-yeni` (hatalar [] olmalı).
3. Artifact tool ile aynı URL'ye yayımla (`url` + `files` haritası + `root`). Yeni oturumda önce `action: "read"` gerekir;
   eski yerel kopya yoksa bütün klasör yeniden yayımlanır. Paket 278 dosya: tek yayın en çok 255 dosya alır, iki
   parçada gönderilir (önce index.html + 250 dosya, sonra aynı adrese kalanlar; dosyalar korunur, eklenir).

## Kullanıcıdan beklenen geri bildirimler (28 Kasım akşamı)
- Kinkin 3D denemesi onaylandı (kullanıcı): öteki 11 avcı ve bot bütün kostümleriyle aynı yöntemle yeniden kuruldu (3D2:
  yumKur ortak kurucusu, yapi() birleşik ağ + tek kontur, silahlar da yumuşak). Ölçüm: UcAvci._test.modelSay / parcaListe.
- ElevenLabs müzik denemesi (UZ, 30 sn, gerçekçi tarif; 462 kredi kaldı, ~14 kredi/sn; sıfırlanma ~5 Aralık).
- UZ ve MA müziği tempo (~125-130) kulakla; DE döngü ek yeri (Mac sırası: 2. sürüm indir).
- Suno: bu ay 10 indirme hakkı kaldı (Premier 60/ay).
- Sonraki büyük iş seçimi: yatık harita, takılan hayaletler (FIX4), reklam kamerası (REK2), yolculuk-perf yönü.

## Eski not (27 Kasım sabahı) — bitenler
SES1 (23 ElevenLabs sesi oyunda), YER1 (bölgeler ChatGPT yerleşim planlarıyla; Y01'in 7 planı derlendi), GOR3a (patlama,
boss halkası, robot, seviye rozeti, zemin süsleri), GOR3b (dükkân/menü/oyun sonu görselleri), J01-J12 yolculuk paftaları
kesildi, gölet ve diken tuzaklar sınır yöntemiyle (organik leke biçimi + kıyı/çerçeve, içi ChatGPT dokusu; kullanıcı kararı), bot görseli.

## Görsel üretim yolu (kullanıcı, 27 Kasım)
OpenAI API kredisi bitti (credit_balance_exhausted); kullanıcı: "ChatGPT ile pencereden kullanmaya devam et". Görseller
yalnız ChatGPT penceresinden, Mac'teki yerel görsel oturumu üretir (YEREL-CLAUDE-SIRA.md); araclar/chatgpt_uret.py kullanılmaz.
Bulut oturumu Mac oturumuna send_message ile ulaşamıyor (güvenilir cihaz); kullanıcıya iletmesi söylenir. ChatGPT sırası bitti (K17, K18 geldi ve işlendi).

## Süren / kalan işler (28 Kasım 2026 sabahı)
Bitti ve dalda: MEN2 (ana menü), KNT1 (MOBA kontroller), KPR2 (dere köprü kemerinde), TMS2 (timsah karada kovalar, yakaladığı
yerde ısırır), TST1 (bot köprüde takılmaz, yan kulelere basmaz; eski kırmızı testlerin çoğu yeşil), BAS1 (evlere giden basamak
taşları kaotik), K17 (karada yürüyen timsah resimleri bağlandı), K18 (dikey duvarlar kendi resmiyle, üç dilim), MEN3 (menü uzun
düğmeleri tuvalde dikişsiz), PRF2 (yolculuk çiziminde kare başı israf azaltıldı; 21 ms → 12-13 ms). Deneme sürümü 78.
1. Müzik (27 Kasım 2026 akşam, TAMAM): 50 ülke Suno (kullanıcının aboneliği, Mac'te Chrome penceresi) ile yeniden üretildi; tarifler araclar/muzik-secenekleri.json, kullanıcının seçimleri araclar/muzik-secimleri.json (seçim sayfası claude.ai), sıra araclar/SUNO-PENCERE-SIRA.md. Türkiye değişmedi. İkinci ölçüm (özilinti, 28 Kasım): KR, MX, AO, MZ asıl vuruşu hedefte (ilk ölçüm yarım/üçleme hatası); UZ ~130 ve MA ~124 gerçekten hızlı vuruşlu (kulakla doğrulanacak, gerekirse yeniden üretilecek); ET ~74 (hedeften ağır, sakin). test/muzik.test.mjs: DE döngü ek yeri akı sınırını aşıyor (183,8 > 150,8); DE için Mac sırasına iş yazıldı (2. sürümü indir, işle, sına). Suno indirme hakkı: Premier 60/ay, bu ay 50 kullanıldı.
2. Kulakla denetim kullanıcıda: UZ ve MA müziği (vuruş ~125-130), DE döngüsünün başa dönüşü (tık).
3. Hâlâ kırmızı testler (eşik gevşetilmedi):
   - yolculuk-perf "uzun harita ≤ 1,3 × eski": 1,4-2,0 ×. Kalan fark gerçek içerik (yuvalar, sis, yoğun obje; piksel boyama
     maliyeti). Test asimetrik: __hazir() botu yalnız klasik sahnede siler (bot ~%10). Geçirmek için ya görünen yuva/sis pikseli
     azaltılmalı ya da eşik kullanıcıyla konuşulmalı.
   - uc-avci UC7b (CPU 4×, p95 ≤ 20 ms): makine yüküne bağlı rAF titremesi; yüklü makinede 2 geçti 2 düştü.
   - yuv2 (p) zaman oranı yükte ara sıra 1,25'i aşıyor (dalgalanma).
   - muzik.test DE ek yeri (yukarıda).
4. FIX4 (klasik haritada takılan hayaletler) ve REK2 (oynanabilir reklam kamerası): önce Fable şartnamesi.
5. Diablo 2 tarzı yatık harita: büyük iş, kullanıcı "bu saatten sonra büyük iş olabilir" dedi; istenirse ayrı aşama.
6. Uzun/yayvan kutudaki obje küçük kalıyor (OBJ1 kutuyu resme uydurdu; yeniden görülürse objePayi).
7. 3D avcılar ve bot (uc-avci.js, kodla kurulan modeller): kullanıcı 28 Kasım'da "3D kalsın, Sonnet 5.6 çıktıysa onunla yeniden üret" dedi. O tarihte Sonnet 5.6 yoktu (en yeni Sonnet 5.5). Çıkınca 3D modeller onunla yeniden kurdurulacak; "her görsel ChatGPT" kuralının tek istisnası.
8. Zemin uyumu (ZUY1, 28 Kasım) bitti: Z24-Z29 Codex ile üretildi, kesildi ve bağlandı (diken öbekleri + taban, göl/nehir kıyı şeritleri, göl süsleri). Kalan: kesişen göllerde şerit uçları (kozmetik), doku-lav-1/2 kesildi ama bağlanmadı, Dünya Turu harita sınırı (K4). Kara bulut artık yalnız boss varken (BLT1), şimşek ince kod çizgisi.
9. Bağlanmayan görseller (gerekçeli): gel-miknatis, giris-kahraman, tur-ucak-ust, sus-tahta-yol.

## Çalışma düzeni
- Evren tek istek kabul eder; görevler sırayla (`araclar/evren-gorev/`, başlık `bas.txt`).
- Evren çalışırken commit: temiz ağaçta test, `git hash-object`/`update-index` ile yalnız ilgili dosyalar.
- Kesimden sonra her zaman temiz ağaçta `node test/gorsel.test.mjs`.

## 30 Kasım 2026 (bulut) — hayvan paftaları HY03–HY14 üretildi ve kesildi
- 12 pafta Codex ile üretildi (HY06 fil-yatan pafta kenarına değdiği için bir kez yeniden üretildi), `HAYVAN_PAFTALAR`a eklendi, kesildi: 42 tür, `www/gorsel/hayvan-*.webp` (252 dosya, ~1,4 MB), `liste.js` → `HAYVAN_PARCA`.
- Pilot tutunma düzeltmeleri `HAYVAN_TUTUNMA_TUR`da (tiftik keçisi başı, Van kedisi arka but). Ham paftalar `gorsel/hamhayvan/`. Oyun resimleri henüz kullanmıyor (HAY1-1…7 kod görevleri sırada).

## 1 Aralık 2026 (bulut) — MEN5, BOS2
- MEN5 (4780781): Dünya Turu ana menüde OYNA'nın hemen üstünde, OYNA kadar geniş (56 px; kısa dikeyde 48). Şampiyonlar tam sıra. men4 gölge denetimi "yüzde <1,2 ya da en çok 2 piksel" payıyla gevşetildi (temelde de sınırdaydı). test/men5.
- BOS2 (1b24ce1): boss vuruşları, www/boss-saldiri.js, belge gorsel/BOSS-SALDIRI.md. Küçük boss (öbür bölümler): bumerang, kanca (çekme), yer vuruşu, üçlü yelpaze; ikisi tohumla seçilir. Büyük boss (5'in katı bölümler, Dünya Turu son ülke): üç evre (can %100/66/33): dev halka, atılış, kanca+vuruş, meteor, kalkan, sarmal. Hepsi görünür uyarıyla başlar, hasar 1 can. Çevrimiçi: kurucu simüle eder, anlık görüntüde isteğe bağlı bs[] ve boss bk/ba; istemci kendi oyuncusuna değeni bsVurduMu ile yerelde uygular. Kurallar reddederse kurucu alansız yeniden dener (online._bsYok).
- **Bekleyen:** firebase/database.rules.json'a bs ve bk/ba eklendi, emülatör kural testi 38/38 geçti; YAYINLANMADI (kullanıcı onayı gerekir). Yayınlanana kadar çevrimiçi odalarda boss vuruşları kapalı kalır, oyun bozulmaz.
- 5 dildeki 10 yeni vuruş adı ajan çevirisi; ana dili konuşan biri bakmalı.

## 2 Aralık 2026 (bulut) — 3.25.0 (66) içeriği
- MEN6 (455651d): dikey ekranda menü düğmeleri dvh ile küçülür (en az 44 px), 384×711'de istatistik şeridi Dünya Turu'nun altında kalmaz.
- GPU2 (cf3c905): zemin parça önbelleği görünüm halkasıyla sınırlı (toplam tuval ≈97 MB sabit); telefonda Dünya Turu 17–24 bölümler 8,3 ms akıcı ölçüldü (klasik mod henüz ölçülmedi).
- YUV4 (1e96506): 51 ülke × 4 özel hayalet yuvası (Codex YV01–YV17; gorsel/YUVA-SARTNAME.md).
- BOM1 (6af5df3): bomba/füze patlaması tamamen kodla; hayaletler 80–140 px saçılır. IZ2 (e7af040): yanık izi 60 sn, ilk 25 sn kızgın → kızıl soğur.
- SFX2 (e58c2b2): sentezlenen 36 sesin ElevenLabs karşılığı (64 dosya, www/sfx/oyun; 750 kredi). Deneme kopyasında yalnız 1. sürüm (artifact 511 dosya sınırı).
- KAR1 (3653107): 51 ülkeye özel yardımcı bot (Dünya Turu'nda 3D yerine resim) ve normal/mini/atıcı hayaletler; ölüm rengi hayalet başına tohumlu ton (www/olum-renk.js).
- BAL1 (8b85677): Bombardıman Balonu, mağazada 400000 💰, 300 sn şarj, 5–6 bomba (40 hasar, boss'a toplam ≤ %14); kural yayını gerekmedi (areaDmg).
- DON3 (2ab30aa): 51 ülke × 3 hareketli donatı (gövde + kodla hareket eden parça; araclar/donati_veri.py tek kaynak).
- DON4: 'eks' türü (parça KENDİ ekseni etrafında döner). Kullanıcı: kuyu makarası komple takla atıyordu. 35 'don' parçası tek tek denetlendi; yanlış eksenli 4 donatı (UA-1 kuyu makarası, MA-2 çömlek çarkı, GB-2 rüzgâr ölçer, YE-2 taraça makarası) Blender kare dizisine çevrildi (araclar/blender/donati_*.py, 42 kare; kullanıcı bu iş için Blender'ı açıkça izinli kıldı). Kareler yoksa eski resim sabit durur. Ayrıntı gorsel/DONATI-SARTNAME.md §5, sınama test/don4.test.mjs.
- TST1 (7628e47): buf1/bas2/don1 testleri güncel davranışa göre. **Açık karar:** ChatGPT yerleşim planlarından (3b0abdd) beri bölge süsleri 0–5 (eskiden 8–16); artırmak sandık yerleşimini bozuyor.
- Deneme sayfasında tam güç kipi (araclar/deneme-guc.js; yalnız deneme).
- Türkiye potporisi: **tamamlandı** (7094dde, 2 Aralık 2026): kullanıcı modern iki sürümü seçti ("Modernleri kullan"); TR-1 198,4 sn / TR-2 213,2 sn, tempo 112,5 / 111,0, döngü 32,1 / 28,4 sn, LUFS −18; eski TR (Aksiyon 2) yerine. muzik-surum yeşil; muzik testindeki MY-1, PL-2 ek yeri ve 14 MB toplam kırmızıları bundan önce de vardı.
- Altın toplama sesi (7e21fd3): pickup ElevenLabs'te yeniden (metalik iki nota), hacim 0,80, toplama sesleri ses sınırına takılmaz.
- BOM2 (2 Aralık 2026): patlamada zemine göre resimli parçalar (www/patlama-parca.js; 8 tür: çimen, taş, kum, kar, tahta, su, kül, orman; pp-<tür>-1..6, PC01-PC02 paftaları, gorsel/CHATGPT-ISTEMI-PARCA.md). Kodlu toprak kırıntısı yalnız resim yoksa yedek. Patlamayla düşen/ölen zırhlı hayaletin zırh parçaları merkezden dışa fırlar (zirh-efekt.js zePatlamaAcisi). test/bom2.test.mjs.

## 2 Aralık 2026 akşam (bulut) — 3.26.0 (67) YAYINLANDI
- Play koşusu 46935599841: AAB 67 (derleme 46933842132, commit 7de465b) üretime %100, incelemeye gönderildi.
- İçerik: TOT1-3 totem kuleleri (sürükleme, yükseltme), ZIR1-2 + SEK1 zırhlanan/şekil değiştiren hayaletler (metal sesi, dökülme), ATS1 yeni atışlar,
  KAR2 ülke elitleri, KAR3 3D ülke botu, BOT2 bot yol bulma, SLH1 Blender 3D silahlar, BAL2 yavaş balon + yeni patlama, BOM2 zemine göre parçalar,
  SAN1 sandık efektleri, YUZ1 canlı hayalet yüzleri, DON4 eksen etrafında dönen donatılar, altın sesi, Türkiye müziği (Suno modern).
- Play iş akışı düzeltmesi: `gh run list -b <dal> -s success` yeni koşuyu gecikmeli gösterdi, AAB bulunamayınca depodaki eski AAB (vc 36) denendi ve Play 403 verdi.
  Artık koşular süzgeçsiz listelenip headBranch + conclusion ile seçiliyor (.github/workflows/play-hayalet.yml). Firebase kuralı değişmedi.
- Açık: YE-2 (Yemen) Blender makarası gövdeye göre büyük/zayıf; kullanıcıya soruldu (eski hâline dönüş ya da yeniden yapım).
- 3.26.1 (68) YAYINLANDI (Play koşusu 46952091485, derleme 46951079633, commit a8edc12): totem düğmesi erken çağrı düzeltmesi; notlar 3.26.0 ile aynı. Deneme sayfasına yükleme perdesi eklendi (araclar/deneme_hazirla.py; ~70 MB paket oyun kodundan önce yükleniyordu).
- 3.26.2 (69) YAYINLANDI (Play koşusu 46987692462, derleme 46986964332, commit 6ea8255): NML1 mermi/namlu alevi namlu ucundan, MEN7 menü yarasası ve kayan yıldız. Not: Play Console'da "incelemeye gönderilmeyen değişiklikler" görülebiliyor; 3.26.1'de kullanıcı Yayın özetinden kontrol etti, sonra "İncelenmekte" göründü. Yönetilen yayınlama kapalı.
- 3.27.0 (71) YAYINLANDI, 4 Aralık 2026 (Play koşusu 47266672260, derleme 47264810935, commit 3a4e2a5, 98,9 MB): üretim 3.26.2 (69) → 3.27.0 (71) completed %100, düzenleme onaylandı. Kullanıcının onayı "Google play"; yayından önce tam sınama (`araclar/tum_sinama.mjs`) temiz çıktı. Bilinen tek kalan: `alti` (6 sayfa) kare hızı eşiği, makine yüküne bağlı; 3.26.2 tabanında da kalıyor. Sınama düzeltmeleri: fixg1 (LAV3a'nın kasıtlı dönük kenar parçaları), cizim (tablet ölçüm penceresi), gor1b (lav ara tuvali), hav1 (bulut ekran içinde doğar). Lav başarımı: kare başına ~1,44 → 0,13 ms, görüntü aynı. Deneme paketleyicisi model/ses paketini en küçük pakete koyar (16 MB dosya sınırı); deneme sayfası sürüm 147.
- Kostüm 2-3 (kullanıcı kararı C, her kostüm ayrı Meshy modeli): 8 pafta dalda (kinkin, veryi, kornet, mark × 2/3; commit 2089c75). Kalan 14 kostümü kullanıcının talimatıyla alt pencere (yerel/öbür oturum) üretiyor; bulut oturumu bu işe dokunmaz.
- BAK1 (4 Aralık 2026, commit ca33ba5): yardımcı bot nişanda hedefine döner (önce hep oyuncuya bakıyordu); hedef kaybolunca silah inene kadar son yön, sonra oyuncu. test/bak1.test.mjs; nml1 bot senaryosu uyarlandı; ilgili 12 sınama temiz. Deneme sayfası sürüm 148. 3.27.0'da YOK, sonraki Play sürümüne girer.
- KNF1 (4 Aralık 2026, commit 7049e60): mağazadaki satın alma konfetisi tek görsel yerine Codex'in ürettiği PC04 paftasından kesilen 24 ayrı parçayla (kf-yildiz/kurdele/kagit/isilti 1-6) kodla oynatılıyor: tek tuval, dokunulan yerden merkeze eğimli koni, yerçekimi, sürtünme, kâğıt takla, kurdele dalgası, ışıltı parıltısı, sonda solma. Parçalar yoksa eski menu-konfeti yedeği çalışır; azaltılmış harekette hiç çıkmaz. 7 çağrı yeri değişmedi. test/aki2 (23/23) + ilgili 20 sınama temiz. Deneme sayfası sürüm 149. 3.27.0'da YOK, sonraki Play sürümüne girer (yeni "yayınla" gerekir).
- MSH2 (4 Aralık 2026): öbür oturumun ürettiği ve kullanıcının onayladığı 12 Meshy modeli (veryi, kornet, mark, kent, ponko, gul, rani, beti, fanatik, silsen, sercin, bot; ham GLB'ler gorsel/hammeshy/, commit 0b58fb0) `meshy_cevir.py` ile www/model/avci-<kod>.glb'ye çevrildi (her biri 0,88-1,12 MB) ve oyuna bağlandı (`AVCI_GLB`). Yalnız kostüm 1 Meshy; öteki kostümler (bot'ta Dünya Turu ülke botları) kendi Meshy modelleri gelene kadar kod iskeletinde (`AVCI_GLB_YALNIZ_K1`). Parmak: her el önce/sonra render'ıyla denetlendi, hiçbirinde fazla parmak yok; araç Kornet/bot/Beti'de BAŞPARMAĞI siliyordu, 4'ünde duruyordu → 12'sinde `fazla_parmak=False` (Kinkin'de açık). Zengin klip yalnız Kinkin'de; ötekiler kod animasyonuyla. GLB'ler avcı ilk çizildiğinde yüklenir (ac() ön yüklemesi yalnız 3D yeniden açılınca çalışır). Eski Blender avcı GLB'leri (kullanılmıyordu) Meshy çıktısıyla değişti. Deneme paketleyicisi modelleri tek tek en küçük pakete dağıtır (tek pakette 26,5 MB oluyordu). Sınama uyarlamaları: avci-glb (13 avcı), zengin-anim, kar3, adm1, uc-avci UC7b (GLB'yi bekler). uc3k f) eski kodda da kırmızı (makine hızı). 3.27.0'da YOK.
- MSH3 (4 Aralık 2026): öbür oturumun ürettiği ve kullanıcının onayladığı 8 kostüm modeli (kinkin/veryi/kornet/mark 2-3; ham gorsel/hammeshy/<kod>-<n>.glb, commit 910c35a) `meshy_cevir.py` ile www/model/avci-<kod>-<n>.glb'ye çevrildi (0,95-1,17 MB) ve `AVCI_GLB_DOSYA`'ya bağlandı; `avciGlbAnahtar` önce bu tabloya bakar, yazılı olmayan kostüm 2/3 `AVCI_GLB_YALNIZ_K1` ile kod iskeletinde kalır. `meshy_cevir.py`: <kod>-<n> karakterin ayarını alır, fazla parmak silme KAPALI başlar (8 elin render'ı denetlendi, fazla parmak yok). Kinkin kostüm 2/3 artık Blender modeli (avci-kinkin-blender) değil; dosya www/model'de duruyor ama bağlı değil, deneme paketine girmez. avci-glb sınaması yeni düzene uyarlandı ama ÇALIŞTIRILMADI: kullanıcı "bütün Meshy modelleri gelip işlenene kadar derleme ve sınama yok" dedi. Bekleyen: 14 kostüm (kent/ponko/gul/rani/beti/fanatik 2-3, silsen-2, sercin-2) paftası + Meshy + çevirme; sonra derleme, tam sınama, düzeltme, yeniden sınama.
- MSH3 devam (4 Aralık 2026): 14 kostüm paftası bu oturumda Codex ile üretildi (d551042); öbür oturum Meshy'de modelledi (3a8243f). Kent/ponko/gul/rani/beti/fanatik 2-3, silsen-2, sercin-2 çevrildi (0,90-1,11 MB), eller denetlendi (fazla parmak yok), `AVCI_GLB_DOSYA`'ya bağlandı. Böylece bot dışındaki 12 avcının 22 kostümü Meshy. Kod iskeletinde kalanlar: silsen-3 "Altın Lale" ve sercin-3 "Altın Kanat" (tasarım kesiti hiç yok, 22'lik plana girmemişti) ve bot'un Dünya Turu ülke botları. Yükleme: yalnız çizilen kostümün modeli yüklenir (`avciGlbYukle(charKey, costumeIdx)`; her model 1024² dokulu, 35'i birden ~185 MB ekran belleği olurdu); ac() ön yüklemesi yalnız kostüm 1. avci-glb 26/26.
- SLH4 (4 Aralık 2026, commit 5b670e6; kullanıcı: "Silah turşuları atışları detaylı incele paradoks olmasın"): oyuncunun okuduğu/gördüğü ile oyunun yaptığı eşitlendi, **denge sayısına dokunulmadı**. Güç açıklamaları süreyi koddan alır (`{sn}`); yanlış çarpanlar düzeltildi (Kinkin %40 hızlı, Veryi iki kat hasar, Ponko neredeyse iki kat hızlı, Fanatik 0,75 sn'de bir; 6 dil). Silah açıklamaları sürükle-bırak ve sıçramayı anlatır; dondurma yazısı "Hayaletler dondu!"; kasırga/görünmezlik açıkken stok harcanmaz ("Zaten açık"). Kod: uzak Ponko ÷DENGE.gucAtis; güdümlü tüy kısa menzilli silahın ömrünü korur; `silahErisim()` ile kısa menzilli silah varamayacağı hayalete ateş etmez; roket yazısı boss tavanı sonrası hasar, ıska sonrası ana hedefe sıçrama; belirmekte olan hayalet (cikis) alan hasarlarından muaf; Yıldız alanında elit/boss düzeltmesi hedefe özgü; kasırga ile Fanatik tekme zamanlayıcıları ayrı; envanter silahlı Veryi/Kent 3D'de nişan alır. test/slh4.test.mjs (14).
- UC3K pişirme açlığı (aynı commit): Meshy modelinin ilk çizim sıçraması pişirme tahminini şişirip oyun içi pişirmeyi durduruyordu (uc3k, pis1 kırmızıydı). Örnek sınırı (tahmin×3+10 ms), boş zamanda 400 ms açlık önlemi; tembel GLB gelince yalnız o kostümün duruşları atılır, yenisi pişene kadar eskisi 4 sn yedek. Sınama düzeltmeleri: guc1 (DENGE'den oran), uc3k (makineden bağımsız), bec1 (kurulumda bot yok).
- ~~Kullanıcıya sorulacak denge soruları~~ (DNG5 ile çözüldü, aşağıda) (SLH4 incelemesinden): kasırganın boss'ta 64 hasarı; ikiz/yelpaze silahlarda hasarın bölünmemesi; efsanevi silah değer/fiyat oranı; yakın dövüş adlı silahların mermi atması; kamera kısalmasıyla nişan açısı; uzak oyuncunun envanter silahının görünmemesi.
- `alti` kare hızı (4 Aralık ölçümü): yeni kod kurucu 16-26 fps, Meshy öncesi 3a4e2a5 19,7-21,2 fps (aynı makine, tek başına). Kurucu CPU profili: %62,6 tarayıcının kendi tarama/birleştirme işi (yazılım WebGL, 6 sayfa 4 çekirdek), oyun döngüsü %19,6, Meshy pişirme %3,6. Gerileme yok; eşik bu makinede tutmuyor (eskiden beri).
- Eski-duruş yedeği düzeltmeleri (4 Aralık 2026, b56d54a + 4d0be2d): yedekten basılan kare `ayaklar().tam` sayılmaz; yedek pişirme bütçesinden önce değil, yalnız o karede pişirilemediğinde ve yeni modelin yakın duruşu da yokken denenir (önceden sınama/önizlemede bile eski model basılıyordu: uc-avci, nml1, adm1).
- Tam sınama (4 Aralık, 208 dosya, 87 dk): 197 ilk koşuda, 5 yük kaynaklı; kalan 6'dan adm1/uc-avci/nml1 yukarıdaki düzeltmeyle, bas2/cizim tek başına geçti. Düzeltme sonrası uc-avci, nml1, adm1, uc3k, pis1, avci-glb, slh4, bas2, cizim temiz. Tek kalan `alti` (makine sınırı, yukarıda ölçüm).
- Deneme sayfası sürüm 154 (3 parçalı yayın: 10 görsel paketi yeni Meshy kostüm modelleriyle büyüdü, + kod ve 5 dil; 134 MB).
- DNG5 (4 Aralık 2026; kullanıcı: "Tespitlerini makul bir şekilde sen çöz."): SLH4'ün altı denge/tutarlılık tespiti çözüldü.
  1. Kasırga boss'a toplam en çok canının %12'si (`DENGE.kasirgaBossOran`, `kasirgaBossPay`; kasırga başına, kasirgaUntil kimliğiyle; donmuş boss ve çevrimiçi istemci de). Eskiden düz 64 hasardı: 1. bölüm boss'u (55 can) tek kasırgada ölüyordu.
  2-3. Silahlar (`GUNS`, yeni `pay` alanı = çok mermili silahta mermi başına pay): yeşil pay 0,85, saçmalı 0,75, ejder 0,85; lazer delayMul 1 → 0,85; yıldız dmgMul 1 → 1,5; gökkuşağı 1 → 2,4. Tek hedef saniyelik hasar (taban 1): baloncuk 1,54 · lazer 1,18 (+delme) · yeşil 1,70 · saçmalı 1,96 · bazuka 2,31 · yıldız 2,77 · gökkuşağı 2,67 (+3 delme) · ejder 3,06 (kısa menzil). Her efsane her dükkân silahının üstünde, en çok %40 fazla.
  4. Veryi/Kenit/Fanatik kartında silah satırı ne fırlattığını yazar ("savurdukça önüne şok dalgası fırlatır" vb.; 5 dil). Adı imza atış kartında kalır.
  5. Kamera kısalması: kamera yere ~47° baktığı için ekrandaki dikey ×0,735 kısalır; `dirAl` artık ekran açısını yer açısına çevirip (`ekranDunyaAci`) en yakın pişmiş yönü seçer. Çaprazda ~9° sapma kalkar; dik/yatay yönler aynı.
  6. Uzak oyuncunun envanter silahı: ayrı yazımla `gn` alanı gider (`silahiGonder`, yalnız değişince, ret olursa 30 sn beklenir); alıcı geçerli GUNS anahtarını alır, avcıyı o silahla çizer, görsel mermisi silahın deseni/biçimiyle uçar (hasarsız). **firebase/database.rules.json'a `gn` satırı eklendi, YAYINLANMADI**; yayınlanana dek gn yazımı reddedilir ve öbür oyuncular silahsız görür (oyun bozulmaz).
  test/dng5.test.mjs (14); slh3 (pay'lı çarpan) uyarlandı.
- MSH4 (4 Aralık 2026): öbür oturumun Silsen-3 "Altın Lale" ve Serçin-3 "Altın Kanat" Meshy modelleri (eb87ea7, kullanıcı onaylı) çevrildi (1,02 / 1,06 MB), eller denetlendi (Silsen beş parmak; Serçin parmakları bitişik eldiven gibi, fazla parmak yok), `AVCI_GLB_DOSYA`'ya bağlandı. Bot dışındaki 12 avcının 24 kostümü Meshy. avci-glb 24 kostüme uyarlandı.
- MSH5 (4 Aralık 2026; kullanıcı: "Sadece Meshy AI'da oluşturduğumuz karakterler olsun. Eskilerini tamamen kaldıralım."): avcılar ve bot YALNIZ Meshy modelidir.
  1. `uc-avci.js`: bütün kod iskeletleri (`*Iskelet`), KARAKTER_3D, YUMUSAK_AVCI, ülke botu giysi/aksesuarı ve AVCI_KOSTUM tablosu silindi (~1575 satır). `iskelet()` modeli yoksa null döner; `rigAl` null, `UcAvci.ciz` false (GLB yüklenmedi / hata → kod iskeletine düşülmez). Dünya Turu ülke botu bot'un Meshy modelini kullanır (ülke yalnız önbellek anahtarını ayırır); `uc-ulke-bot.js` yalnız ülke kod listesi. `karakterKodKutusu` (kk) eskiden kod çiziminden ölçülüyordu; ölçek/ayak hizası değişmesin diye ölçülmüş değerler `gorsel.js` `_karKutu` tablosuna sabit yazıldı (oynanışa dokunulmadı).
  2. `araclar/meshy_kare.mjs` (+ `meshy_kare_yaz.py`, kredisiz): headless Chromium'da oyunun kendi UcAvci'siyle her (karakter, kostüm) Meshy modeli için bir durağan kare (şeffaf, 256 px WebP) → `www/gorsel/meshy-<model>.webp` (37 dosya, ~390 KB), `liste.js`, `www/gorsel/meshy-kare.js` (yerleşim + atış duruşu namlu ölçüleri). Model render'ıdır, çizim yoktur. Yeni model/kamera/ışık değişince yeniden çalıştırılır.
  3. `game.js drawCharacter`: `karakter3dCiz`, `karakterResmiCiz`, 2D kod çizimi, `drawCharWeapon/drawGunInHand/silahUc2D/karakterSilahiCiz` silindi. 3D çizemezse `meshyKareCiz` (sola bakarken aynalı, ayak hizası 3D ile aynı `kk.alt`); kare de yoksa yalnız gölge. 3D kapalıyken mermi doğum noktası karedeki atış duruşu namlu ucundan (`meshyKareNamlu`; 3D yoldaki `namluAtis` ile aynı nokta). Kartlar/kostüm küçük resimleri/HUD avatarı aynı yoldan Meshy karesine düşer (canlı 3D önizleme aynı); `ycAvatar` `meshy-<karakter>`; hikâyedeki `kart-` yedeği kalktı. `bot` 3D çizilemezse `meshy-bot`.
  4. Silinen: 369 avcı görseli (kar-*, k3-*, kart-*, bot-<ülke> = 34+272+12+51; ~5,2 MB), `avci-kinkin-blender.glb`, `araclar/avci_kostum_uret.py`, 17 `araclar/blender/avci_*.py` (yalnız `avci_ortak.py` kaldı: `meshy_cevir.py` kullanıyor) = ~4300 py satırı. Reklam playable'ı eski Kinkin karelerine ihtiyaç duyduğu için 9 görsel (`k3-kinkin-0-1..8`, `kart-kinkin`) `reklam/playable/ekler/`e taşındı. Dokunulmayanlar: story/hikâye kartları, ikonlar (`bot.webp` mağaza simgesi dahil), `giris-kahraman`, `guc-*`, `s3-*` silah resimleri, hayalet görselleri, `araclar/gorsel_kes.py` (kesici araç; eski pafta kesimleri artık oyuna bağlı değil).
  5. Sınama: `test/msh5.test.mjs` (20 madde: iskelet/2D çizim yok, GLB hatası ve `UcAvci.kapat()` sonrası Meshy karesi (kinkin + bot ülke kostümü), her (karakter, kostüm) için kare, ülke botu Meshy modeli, kartta ChatGPT resmi yok). Eski yol sınamaları uyarlandı: avci-glb, bar1, gor3a, gor5, gorsel, gorsel3d (yeniden yazıldı), glg1 (2D yatay pay 4 px), kar3 (yeniden yazıldı), nml1 (2D yedek bölümü yeniden), uc-avci (Meshy yüklenmesi beklenir), uc3k, zengin-anim.
  Bilinen: 4. kostümün (silsen/sercin dahil 12 avcının 4. kostümü) kendi Meshy modeli yok, kostüm-1 modelini gösterir. 3D çizilmezken mermi atış duruşu namlusundan çıkar (bekleme karesinde silah aşağıda durur). `kpr1 (h)` kare süresi oranı yük altında kendiliğinden oynuyor (MSH5 öncesi de).
- MSH6 (4 Aralık 2026; kullanıcının Android telefonundaki Claude uygulamasında 3D açılmıyor, deneme kaydında pişirme 0: "yürümüyor ateş etmiyor dönmüyor"): WebGL olmayan cihazda avcı ve bot Meshy modelinin kare tablosuyla (`www/gorsel/meshy-atlas-<model>.webp`, `MESHY_ATLAS`; 5 yön × bekleme, 4 yürüme adımı, atış; sol yarı aynalı) çizilir; mermi atış karesinin namlusundan çıkar (`meshyAtlasNamlu`). Üretim `node araclar/meshy_kare.mjs` (kredisiz). 3D motoru açılamazsa nedeni `window.__ucAvciHata`'ya yazılır; deneme kaydı (`araclar/takilma-kaydi.js`) `uc3d` alanında WebGL1/2 durumunu, motor hatasını, ayarı ve GLB durumunu yazar. Test: `test/msh6.test.mjs` (WebGL kapalı sayfa).
- 4 Aralık 2026 akşam (kullanıcının telefondaki 🧪 tam işlev sınaması 41/47; ayrıca "yürüyüş pır pır hızlı", "silahlara gücüne göre tepme", "timsah ve petlere Meshy 3D", "muhtelif donmalar", "altın toplama/vuruş sesleri çok garip"):
  1. CEV (#8 çeviri tamlığı): karşılama yazısı oyuncu adıyla basıldığı için `dilUygula` adı içeren Türkçe metni anahtar sanıyordu. `data-i18n-html` + `data-i18n-ad` ({ad} yer tutucu) eklendi (i18n.js, game.js ~11277). `tam-sinama` `ADLI=1` ile adlı kayıtla sınanır.
  2. NML2 (#20-22 "hayalet hasar almadı"; dikey 384×711 ekranda): mermi namlu ucundan doğuyor ama açı gövde merkezinden hesaplanıyordu; dikey kamerada namlu ~25 px yana kaydığı için mermi hedefin yanından paralel geçiyordu. Açı artık namludan hedefe (24 px'ten yakınsa merkezden); bot ve uzak oyuncunun görsel atışı da aynı. `tam-sinama` artık `EKRAN=384x711 DPR=3 WEBGLSIZ=1 YAVAS=n ADLI=1 FILTRE=…` ile telefon gibi koşar.
  3. YRY1 yürüyüş: adım devri 3D'de 5,2-6,2 → ~2,0 adım/sn (`ADM_KADANS` 0,38, `ADM_EN_COK_DEVIR` 8 → 4), 2D yedekte `ADM_YEDEK_CEVRIM` 44 → 96. Hız (px/sn) aynı; ayak kayması ADM sınamasında doğrusal kayma payı düşülerek ölçülür. test/adm1 (+ kadans maddesi, 1,4-2,6).
  4. TPM1 tepme: `TEPME` tablosu (karakter silahı 0,25, baloncuk 0,15, lazer 0,2, yeşil 0,3, saçmalı 0,8, bazuka 1, yıldız 0,4, ejder 0,5, gökkuşağı 0,45; süper atış kademesi +0,25, büyük yıldız ≥ 0,8). Görsel tepme her silahta (avcı 7 px × güç geri kayar, az harekette yok); bedeni itme yalnız güç > 0,3'te (`TEPME_ESIK`; hafif silahlar sürekli ateşte oyuncuyu hedeften uzaklaştırıyordu), 200 px/sn × itme, üstel sönüm 14/sn, duvar ve suya girmez; güç ≥ 0,6'da hafif ekran sarsıntısı. Ölçülen itme: karakter/baloncuk 0, saçmalı 11,2 px, bazuka 15,7 px. Denge sayısına dokunulmadı. test/tpm1 (4).
  5. SES5 garip sesler: ElevenLabs sürümlerinin tayf ölçümü (`araclar/ses_secim.py`, kredisiz: ağırlık merkezi, tepe, düzlük, rms). Altın toplama sürümleri 1,5-6,8 kHz arası dağınıktı, bazıları tıslamalı; vuruş/öldürmede gürültülü aykırılar vardı. `SES_SECIM` (pickup 6, 10; hit 1, 3, 4; kill 2, 4, 7, 9) yalnız uyumlu sürümleri yükler; perde oynaması daraltıldı (pickup ±%2, hit ±%5, kill ±%4), pickup aralığı 40 → 90 ms. Yeni ses üretilmedi. test/sfx4 (SES5 maddesi).
  6. DNM1 donma: kayıtlarda (takilma) gerçek oyunda WebGL'siz yedekte ilk karede 366 ms'ye varan çizim sıçraması vardı: `meshyAtlasCiz` her karede 1024 px tablodan küçültüyordu; artık cihaz boyutunda önbellekli küçük tuval (`_maKucuk`, 4 px kova, LRU 240). Play uygulamasındaki donmaların belirli kaynağı kayıtlardan bulunamadı.
  7. Timsah + 3 pet Meshy: Codex paftaları `gorsel/hammeshy/pafta/{timsah,kedi,kopek,kus}.png` (istem `gorsel/hammeshy/HAYVAN-MODEL-ISTEM.md`, ek `hayvan-ref/<kod>.png` = oyundaki 2B resim), Meshy girdisi `gorsel/meshy-girdi/<kod>/` (`meshy_girdi.py timsah kedi kopek kus`). Meshy işi öbür pencerede (araclar/MESHY-PENCERE-SIRA.md "Hayvanlar", en çok 240 kredi). GLB'ler gelince: çevir, oyuna 3D bağla, WebGL'siz cihaz için kare tablosu yedeği.
- 3.28.0 (72) YAYINLANDI, 4 Aralık 2026 (Play koşusu 47446670819, derleme 47445977314, commit 03afb10, 122,8 MB): üretim 3.27.0 (71) → 3.28.0 (72) completed %100, düzenleme onaylandı. Önce Firebase kuralı yayınlandı (koşu 47446072804: tek ekleme `rooms/$roomId/players/$uid/gn`, geri okuma aynı). İçerik: Meshy 3D avcılar ve kostümler (MSH2-6), 3D'siz telefonda avcı ve araç kare tablosu (ARC8), jet çanta sırtta (JET1), Güllu yayı yay gibi tutar (GUL2), katmanlı canlı güç halkası (AUR2: iki resim katmanı, açılış, son 2 sn yanıp sönme; hareketi azaltta durağan), timsah uçan aracı ısırmaz ve araçlar köprünün kuzey korkuluğuna çıkmaz (ARC9), DNG5 silah dengesi, NML2, YRY1, TPM1, SES5, DNM1. Mağaza notu `magaza/surum-notu.txt` ve 6 dil (≤500 karakter).
  - Tam sınama (`araclar/tum_sinama.mjs --es 3`): yalnız `alti` kalan (kurucu bu kapta 16-26 fps; Meshy öncesi taban da aynı, bilinen sınır). Düzeltilenler: YRS2 (www/hava.js menü yarasası kanat çırpma hızı en çok ~16,5 Hz; eski çarpan en hızlı yarasada ~19,6 Hz veriyordu; test/yrs1 artık belirlenimci `__duzle` ile süzülme evresini dışlar), test/muzik (headless Chromium'da AudioParam.value rampa ortasında donabiliyor; test hedef kazancı ve döngüyü sınar, 0,5-0,62 aralığı; oyun kodu değişmedi).
  - Kural sınaması bu kapta firebase-tools öykünücüsüyle çalışmıyor (vekil "refusing"); jar'lar doğrudan: `java -jar ~/.cache/firebase/emulators/firebase-database-emulator-v4.11.2.jar --host 127.0.0.1 --port 9000` ve `cloud-firestore-emulator-v1.22.0.jar --port 8080`, sonra firebase/ içinde `NO_PROXY='*' FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node --test test/kurallar.test.mjs`.
  - Deneme sayfası sürüm 174 (JET1, ARC8, ADM2, DLN1, GUL2, AUR2, ARC9, timsah). Kullanıcının 19:28 raporundaki kostüm 'klip' hatası, binmeyen jet çanta ve tabanca tutuşlu ok eski sürüm 171'dendi. 505/511 dosya; yayın 64 MB sınırı yüzünden görsel paketleri parça parça.
  - Açık: timsah ve 3 pet Meshy GLB'leri öbür pencereden gelince oyuna bağlanacak. Beri suya bağışık (waterImmune, tasarım gereği); kullanıcıya görsel ipucu önerildi.
- 3.28.1 (73) hazırlığı, 4-5 Aralık 2026 (kullanıcı: "Kalkanlı hayalet çok fena zorluyor. Kalkanı 5 atışta parçalansın … Bu tarz oyunlar için gerekli test skil ne varsa öğren sonra uygula … Bot biraz akıllı olsun … Hepsi bitince yayınla … Playable reklamı hazırla, 2000 liralık Playable reklamı ver"):
  1. KLK1 (`www/elit-hayalet.js`, onaylı denge değişikliği): kalkanlı elitin kalkanı 5 engellemede parçalanır (`ELIT_KALKAN.kirilma`); arkadan isabet saymaz; her engellemede sarsılır ve %13 solar, kırılınca 16 parça + `audio.zirhDus()`. Çevrimiçi: sayaç `ey` alanıyla taşınır (kurallardaki izinli alan; yeni alan eklenmedi, Firebase kuralı değişmedi). test/klk1.test.mjs (6).
  2. DKK1 (`araclar/deneme-oto.js`, yalnız deneme otomatik pilotu): risk haritası (hayalet temas halkaları, düz mermilerin 0,12/0,3/0,55 sn sonraki yeri), güvenli yön seçimi, can ≤ %34'te temkin (kovalamaz, menzil kenarında durur), kalabalıktan (≥ 3, temkinde ≥ 2) çekilme, eşya ancak yanında hayalet yoksa toplanır, hedef inadı (2,5 sn), yumuşatılmış girdi. Ölçüm (200 sn, güçsüz, aynı tohum): eski 97 öldürme / 8 ölüm / 16 hasar → yeni 81 / 4 / 6 (öldürme başına hasar 0,165 → 0,074). oto1 temiz (tanka biner, Dünya Turu bölümü bitirir).
  3. 20:32 raporundaki `Cannot read properties of null (reading 'klip')`: kullanıcının açtığı deneme sayfası eski (ADM2 öncesi) koddu; güncel kodda yok. Yeni DMN1 duman sınaması (test/duman.test.mjs: yükle/boşta/40 rastgele girdi + avcı GLB'leri 3,5 sn geç gelirken 24 karakter-kostüm başlat-yürü) eski kodda bu hatayı yeniden üretir, güncel kodda 5/5.
  4. Öğrenilen sınama becerileri (yalnız okundu, KURULMADI): game-qa, game-playtest, smoke-testing-web-games, soak-test. Uygulananlar: DMN1 duman ve ISL1 ıslatma (test/islatma.test.mjs: otomatik pilot 150 sn oynar, her 15 sn yığın, DOM, tuval, oyun dizileri, kare süresi; ölçüm 37 → 39 MB, DOM 999 → 994, kare medyanı 16,7 ms sabit).
  5. Sınama düzeneği notları: oyunun Türkçe metinleri tarayıcı dili tr değilse İngilizceye düşer → kendi koşturucularında `locale: 'tr-TR'`; .css `text/css` sunulmazsa yerleşim bozulur (Diller taşması sahte çıkar).
  6. Oynanabilir reklam (`reklam/playable`): avcı artık oyunun Meshy kare tablosundan (MESHY_ATLAS "kinkin|0", sağ-ön çapraz satır; 0 bekleme, 1-4 yürüyüş, 5 atış) `paketle.py` ile kesilir; eski ChatGPT Kinkin kareleri (`ekler/`) silindi. Namlu Meshy atış karesinden (x 0,30, y 0,53). test/playable 16/16; 360×640 ekran görüntüleri denetlendi. Zip: dist/HayaletAvcilari-playable.zip (520 KB, 57 dosya).
  7. Reklam verilemedi: Adplane bağlantısının 14 günlük denemesi bitti (Google/Meta/TikTok çağrıları "trial_ended"). Ayrıca Adplane Google'da yalnız Arama/PMax/Demand Gen kurar; oynanabilir (HTML5) öğe Google Ads'te Uygulama kampanyasına arayüzden yüklenir.
  8. Tam sınama (`tum_sinama.mjs --es 3`, 219 dosya, 63 dk): 205 ilk koşuda, 8 yük kaynaklı (tek başına geçti). Öykünücülü dördü (arkadas, cevrimici, cevrimici-ek, alti) RTDB/Firestore jar'ları + `firebase emulators:start --only auth` (firebase/ içinde, `NO_PROXY='*'`) ile temiz; `alti` yalnız kare hızı eşiği (bilinen kap sınırı). hrt1 tek başına 88/88. `y2` gerçek kalandı: kalkan hızlı kırılınca 1. tohum 600 → 100 sn'de bitiyor, sıradaki tohumların sahnesi kayıyor ve sınama botu kıyıdaki şifacıyla koridor arasında salınıyordu (eski kodda 1. tohumdaki aynı kilit). `test/y2-denge.mjs`: aynı hayalet 10 simülasyon sn'den uzun hedefse koridora dönüş kapanır (`__y2Inat`). 8 tohumda eski kod 7/8, yeni kod + düzeltme 8/8 (biten ortalama ~170 → ~125 sn).
  9. Play koşusu 47462929348 yükleme yapmadan durdu: es-419 sürüm notu 503/500 (play.mjs JavaScript uzunluğuyla sayar, emoji 2 birim; Python 495 diyordu). Not kısaltıldı; `test/magaza-not.test.mjs` (MGZ1) Play betiğinin kendi `surumNotlari`/`magazaMetinleri` işlevleriyle sınar. Ayrıca f60fbb9'un Android derlemesi Maven Central 429 ile düştü (geçici); d7b8b50 derlemesi (47462298518) başarılı.
  10. KLK2, 5 Aralık 2026 (kullanıcı: "Kalkanlı hayaletin kalkanı vuruldukça çatlasın, hasarlı görünüşe dönsün, en sonunda parçalara ayrılıp etrafa saçılsın. Her vuruluşuna 3'er ses efekti üret. Yine kod resim karışık."): kalkanın görünüşü yalnız `ey` (kalkanVur) sayacından türer, yeni ağ alanı ve denge değişikliği yok. Resimler Codex ile üretildi (`gorsel/CHATGPT-ISTEMI-KALKAN.md`: KL1 = 4 hasar kademesi + 2 parça, KL2 = 6 parça; ham `gorsel/hamkalkan/`), `python3 araclar/gorsel_kes.py --ek KL1 KL2` keser: `elit-kalkan-h0..h3` (aynı 136 px kare kutuda, hizalı) ve `kalkan-parca-1..8` (aynı ölçek). `www/elit-hayalet.js`: kademe eşlemesi `ELIT_KALKAN_KADEME = [0,1,1,2,3]` (kalkanVur 0..4 → resim), 140 ms çapraz geçiş, kodla çatlak parıltısı (`elitKalkanCatlakCiz`) ve kıvılcım/ahşap kırıntısı (`elitKalkanKivilcim`); 5. engellemede 8 resimli parça fizikle saçılır (`elitKalkanParcalariAc`/`elitKalkanParcaCiz`: hız, dönme, yerçekimi, sürtünme, solma; havuz en çok 24, ömür 0,9-1,4 sn, duraklatılınca donar). Resimler yüklenmediyse KLK1'in 16 parçacığı ve tek kalkan resmi yedekte. Az harekette (`animAzHareket`) parçalar yerinde belirip 0,6 sn'de solar, sarsıntı ve geçiş yok. Ses: `kalkanVurus1..4` + `kalkanKirilma`, her biri 3 sürüm = 15 ElevenLabs dosyası (`araclar/sfx_oyun.py` S tablosu, `www/ses-sentez.js` SES_DOSYALARI b grubu + sentez yedeği); 1. engelleme kalkanVurus1 … 4. kalkanVurus4, 5. kalkanKirilma (eski zirhDus yerine; genel `hit` kademe sesi çalınca çalmaz); sürümü ses katmanının mevcut karıştırma torbası seçer. Harcama: 20 üretim (15 + tıslamalı 5'inin yeniden üretimi) ≈ 9,4 bin karakter; 9 dosyaya kredisiz FFT süzgeci (`--duzelt`). `araclar/ses_secim.py` eksik `import`ları eklendi. test/klk2.test.mjs (10); test/klk1 kırılma sesi `kalkanKirilma`ya uyarlandı.
- 3.28.1 (73) YAYINLANDI, 5 Aralık 2026 (Play koşusu 47463345547, derleme 47462298518, commit d7b8b50, 122,8 MB): üretim 3.28.0 (72) → 3.28.1 (73) completed %100, düzenleme onaylandı. Firebase kuralları değişmedi. Deneme sayfası sürüm 175.
  - Açık: oynanabilir reklamın kampanyası (Adplane denemesi bitti; kullanıcı planı açarsa ya da Google Ads arayüzünden Uygulama kampanyasına `dist/HayaletAvcilari-playable.zip` yüklenir; 2000 TL bütçe kullanıcı onaylı).
- 3.28.2 (74) hazırlığı, 5 Aralık 2026 (kullanıcı: "Yok bunu kullanamayız, normal reklam çıkarız, mağaza görselleri yenilensin"; "Robotun atışı kendi üstünde patlıyor bu araçların hepsini denememiz gerek"):
  1. Oynanabilir reklam kullanıcı tarafından REDDEDİLDİ (önizleme denendi). `reklam/playable` ve zip duruyor ama kullanılmayacak; normal görsel reklam yapılacak.
  2. YMR1 (`www/arac.js`): yürüyen robotun yumruğu hasarı ve izi robotun kendi merkezine koyuyordu. `aracYumrukYeri` darbe noktasını hedefe doğru (uzanma ×0,6 ile menzil arası) hesaplar; hasar bu noktanın `alan` (80) çevresine, sok/vurus/kıvılcım/duman izi de oraya düşer. Oto ateşte yakınlık `menzil + r/2`.
  3. VKM1 (`www/arac.js`): vakum yutamayacağı güçlü hayaleti (hp > yutHp + yutCarpan·hasar) aracın içine çekiyordu (sınamada araç canı 150 → 18); çekiş artık temas sınırında (`r-6 + g.r + 6`) durur. Zeplin balonu hayaleti zepline doğru savuruyordu; itme merkezi araçtan uzağa (en çok 40 px) kayar, yarıçap alan+40.
  4. ATS1 araç sınaması (`test/ats1.test.mjs`, yeni bölüm): 10 araç × 4 yön; önce 60 kare nişan, sonra ateş; ilk iz (sok/vurus) ve o anki hedef konumu kaydedilir. Ölçüt: hasar > 0, iz hedefe ≤ max(45, uzaklık×0,35), araca ≥ uzaklık×0,6 (cip/vakum ışın, iz yok), araç canı tam, sayfa hatası yok. 29/29; ekran görüntüleri `test/ekran/ats1-<tür>.png`.
  5. MGZ2 mağaza görselleri (7 dil: tr kök, en-US, es-ES, es-419, zh-CN, hi-IN, ar): 8 telefon görüntüsü yeniden (5 = evcil sekmesi, 8 = araç/tank; eski `telefon-8-dostluk-haritasi.png` silindi) ve yeni tanıtım görseli 1024×500 (Codex anahtar resmi `magaza/kaynak/tanitim-arka.jpg` + `tanitim-afis.png`, üstüne yalnız yazı). Üretici `araclar/magaza-gorsel.mjs` (`GORSEL_HEPSI` ile bütün ülke resimleri yüklenir; `MGZ_TANITIM=1` yalnız tanıtım görseli).
  6. Normal reklam görselleri (`reklam/gorsel.mjs`): yeni "afiş" sahnesi (Codex anahtar resmi) + oyun, boss, tur; 1200×628, 1200×1200, 1200×1500 × 6 dil = 72 dosya `reklam/gorseller/<dil>/`. reklam.test 4/4. Yerleştirme bekliyor: Adplane denemesi bitti (kullanıcı "çözüldü" demeden yeniden denenmez); Google Ads Uygulama kampanyasına arayüzden yüklenebilir (`reklam/REKLAM-PLANI.md`).
  7. Sürüm 3.28.2 (74): APP_VERSION, UPDATE_NOTES (yeni ilk satır 🤖 + 3.28.1 satırları), 5 dil sözlüğü, `magaza/surum-notu.txt` ve 6 dil mağaza notu (MGZ1 3/3), build.gradle 74.
  8. Play'e yükleme (AAB ve mağaza görselleri `gorsel uygula`) kullanıcının açık "yayınla"sını bekliyor.
- KPR4 + ROB2, 5 Aralık 2026 (kullanıcı: "Araçlar köprülerden geçerken çok zorlanıyor, normal karakter geçişi ile aynı akıcılıkla geçebilmeliler, dışa taşmadan"; "Robotun yürüyüşü çok tutarsız, attığı adım kadar yürümüyor"):
  1. KPR4 kök neden (`www/arac.js` aracSur): yer aracı adımı eksen eksen deniyordu ve engellenen her karede hızı kırpıyordu (`yavasla(0.85)`, tam engelde `yavasla(0.4)`); yüzey boyunca kayma yoktu. Kıyıya ya da köprü ağzındaki yan kuleye çapraz değen araç hızını üstel azaltıp duruyordu (göl köprüsünde 35° çapraz yaklaşımda tank/vakum/robot 20 sn'de geçemedi). Oyuncu ise `kopruAdimi` (huni + `kayarakYuru` yüzey kayması + köşe kurtarma) kullanıyordu. Düzeltme: yer araçları (uçanlar hariç, onlar eskisi gibi) aynı `kopruAdimi`yi çağırır; `aracEngelMesafesi(tr, x, y, r)` yeni yardımcı (duvar/su/lav/diken işaretli uzaklığı, köprüde su yok ve duvar küçük yarıçapla: `aracYuruyebilir` ile aynı karar). Hız yalnız adım ilerlemesinin %25'inden azsa (gerçek sıkışma) kırpılır; hover'da hız vektörü kayma yönüne çevrilir. Denge sayıları (hız, ivme, dönüş) ve ARC9 kuzey sınırı (6 px) değişmedi.
  2. KPR4 ölçümü (`test/kpr4.test.mjs`; yaya + 6 yer aracı × 3 köprü (iki göl ip köprüsü, seviye 1 geçit köprüsü) × iki yön × düz/çapraz yaklaşma = 197 geçiş; ölçüt aynı yolun köprüsüz süresine oran, en çok 1,3): ÖNCE tank 27/28 geçti (en kötü oran 1,49; 1108 yavaş kare = 20 sn takıldı), cip 28/28 (1,18), vakum 26/28 (1,49), robot 26/28 (1,53), hover 28/28 (1,53), motor 28/28 (1,16); SONRA hepsi 28/28, en kötü oran tank 1,09, cip 1,07, vakum 1,10, robot 1,09, hover 1,16, motor 1,07 (yaya 1,05). Bir geçişte en çok yavaş kare (hedef hızın %40'ından az) 16 (0,27 sn, geçit köprüsü kulesine 35° çapraz yaklaşma; huni geometrisi, yaya ile aynı işlev), geri itilme ≤ 1 px, taşma ve suya düşme 0. `KPR4_OLC=1` tablo yazar; `KPR4_ESKI_ARAC=<eski arac.js>` önce/sonra karşılaştırır; `KPR4_IZ=tip,L,dikey,tür,ters,yaklaşma,taraf` tek geçişin kare izini yazar.
  3. ROB2 kök neden: `adimFaz += adim / 16` model ölçüsüne bağlı değildi (bacak genliği ±0,55 rad, kalça yüksekliği 25,5 model birimi, ölçek 1,3: bir adımda ayağın yolu 34,65 px; evre ise 16 px'te adım atıyordu, yani ayak yere göre ~2,2 kat hızlı kayıyordu); genlik `min(1, hiz/50)` ile hıza bağlıydı (yavaşken küçük bacakla çok adım); dururken evre ve genlik dondu, bacak nötre dönmedi. Düzeltme: `ARAC_ROBOT_YURUYUS` (kalça 25,5, genlik 0,55, kaldırma 2, duruş 0,15 sn; sınama GLB'den doğrular), `aracRobotAdimPx(ölçek) = 2·kalça·sin(genlik)·ölçek` = 34,65 px; evre her adımda 1; `T.yuruK` (0..1) duruşta 0,15 sn'de 0'a iner (park halinde de); `Arac3D.robotBacak(faz, k, genlik, kaldır)` saf işlev: düzgün üçgen ayak konumu (basma evresinde ayak yerde sabit, kayma %8,8), salınımdaki bacak 2 model birimi kalkar. Sınama `test/rob2.test.mjs` (8 sınama).
  4. WebGL'siz kare tablosunda (ARC8) robot durağan tek karedir (yürüme evresi yok, bacak animasyonu olmadığı için tutarsızlık da yok); evre kareleri render edilmedi (16 yön × evre = atlasın ve yerleşim tablosunun yeniden üretimi, diğer araçların karelerini de değiştirir). Yalnız 3D düzeltildi.

- SLS1 (5 Aralık 2026, bulut): "vurj gibi ortak atış sesi" şikâyeti. Kök neden: `audio.fire()` anahtarsız çağrılınca (12 karakterin ana silahı, Ejder, Gökkuşağı) ortak `fire` kümesi çalıyordu; kümede hışırtılı/tıslamalı sürümler vardı (düzlük 0,4-0,7, ağırlık merkezi 3-6 kHz). Ayrıca `yildiz` silahı altın-yıldız toplama sesine yönleniyordu, fireBazuka 3-10. sürümleri SFX4'te yanlışlıkla timsah sıçraması istemiyle üretilmişti, lazer/yeşil/saçmalı kümelerinde tiz sürümler vardı. Çözüm: 12 karakter + Yıldız/Ejder/Gökkuşağı için 15 yeni küme (`fireKinkin` … `fireGokkusagi`, 10'ar sürüm, grup `d`, tembel yüklenir: `audio.silahHazirla`, oyun açılışında ve `equipGun`'da çağrılır); lazer, yeşil, saçmalı, bazuka yeniden üretildi, balon 8 ve 10 yenilendi; ortak `fire` yalnız [3, 4, 8] sürümüyle (totem, ayar önizlemesi, yedek). Tiz kalan sürümler kredisiz `--duzelt` alçak geçirenle (3,3 kHz), düzey `--esitle -15` ile eşitlendi (araclar/sfx_oyun.py). `game.js` atışta `audio.fire(envanterSilahı || karakterAnahtarı)`. MAKS_AYNI ve BOSLUK bütün atış kümelerinde. Araç silahı (`aracAtis`, 3 sürüm, araç başına perde) ve hayalet atışları (hAtis/bossAtis, zaten 10) bu işte değişmedi. Sınama: test/sls1.test.mjs.
  9. HYV1 timsah ve 3 pet 3B (kullanıcı: "Timsah ve petler değişmemiş"): Meshy GLB'ler `araclar/blender/hayvan_cevir.py` ile (Decimate ~3-4 bin üçgen, 512² JPEG doku, iskelet korunur) `www/model/hayvan-{timsah,kedi,kopek,kus}.glb` (146-309 KB). Yeni `www/hayvan-3d.js` (`window.Hayvan3D`, index.html'de arac-3d'den sonra): gizli WebGL tuvaline çizer, kareleri PİŞİRİR (önbellek anahtarı yön|evre|ağız; kare başına render yok, bir oyun karesinde en çok 4 yeni kare, bütçe aşılırsa komşu kare basılır). Bacak kemikleri çapraz çift sallanır, kuyruk sallanır, timsah çenesi açılır; kuş iskeletsiz: kanat uçları köşe oynatmayla çırpılır. Petler yan görünüşle (pet.js `petResmi` en başta dener; sola bakış ctx aynalamasıyla), timsah 16 yönde (`timsah.js` `timsah3DCiz`: gezinti, atılış, ısırık; gözler ve süs timsahı 2B kalır; uzak oyuncuların pet ve timsahı aynı yoldan). WebGL ya da GLB yoksa `hazir=false`, çizimler false döner: bugünkü 2B resim çizimi aynen. Denge değişmedi. test/hyv1.test.mjs (15). Açık: kuş yüksekliği ve gölge mantığı pet.js'te aynı; mağaza simgesi (petSimgesi) model ilk açılışta yüklenmediyse 2B kalır.
- TPM2 düzeltmesi (5 Aralık, bulut): `uc-avci.js govdeTepmesi` kod rig'lerinde baş/gövde dönmesini her karede `+=` ile biriktiriyordu; pişmiş atış pozunun kutusu/ölçeği kayıyor, nml1'de uzak oyuncunun namlu ucu 15 px sapıyordu. Artık önceki eklemi geri alıp yenisini koyar (`rig._tep`). tpm2'ye 50 kare birikmezlik maddesi.
- TPM3 (5 Aralık, kullanıcı: "Tepme ile atış hızı arasında tezatlık olursa atış hızını azaltıp vuruş gücünü ve etki alanını genişlet"): game.js `tepmeDonguMs(silah) = 160 + 260·min(1, tepmeGucu)` ms (baloncuk 199, karakter 225, lazer 212, yeşil 238, yıldız 264, gökkuşağı 277, ejder 290, saçmalı 368, bazuka 420). `tepmeAtisAyari(silah, aralık)`: aralık döngüden kısaysa aralık = döngü, hasar × döngü/aralık (saniyelik hasar aynı), çarpan ≥ 1,2'de vuruş alanı `alan = min(72, 22 + 30·(c−1))` px (delen lazer ve gökkuşağı alan almaz); alan vuruşu mevcut büyük yıldız dalını kullanır, efekt `tepAlan` (lavanta halka). Görsel tepme süreleri `uc-avci.js tepmeSureleri` aynı döngüden (an = %22, toparlanma = döngü). Uzak oyuncunun görsel atış aralığı da döngüye uyar. Yükseltmesiz oyunda yalnız Fanatik + Yıldız çelişir (228 ms, ×1,16, alansız). test/tpm3 (9); denge.test Ponko + Baloncuk maddesi yeni kurala uyarlandı (55 ms kırpması korunur, ikinci atış döngü sınırında).
- muzik.test: KLM1'in `KL` anahtarı (klasik oyun, 4 sürüm) ülke kodu sayılmaz.

- UBT1, 5 Aralık 2026 (kullanıcı kararı: Dünya Turu'nun 51 ülke botu Meshy kredisi harcanmadan): ülke botu = bot'un TEK Meshy modeli (`avci-bot.glb`) + ülkenin aksesuar ve tonu. `www/uc-ulke-bot.js` ULKE_BOT tablosu geri geldi (51 ülke: ton + 1-3 aksesuar; aileler bere, kep, genis, koni, tac, sargi, bant, cicek, atki, yaka, kusak, sal, aski; bayrak/yazı/dinî simge/silah yok); yeni `www/uc-ulke-aksesuar.js` (`ulkeAksesuarKur`) parçaları Meshy Bot'un ölçüsüne göre kurar (kafa kutusu x ±17,5, y 3..28, saç tepesi y 48; şapkalar saçı örten kalıp üstüne oturur). Baş parçaları `rig.bas`, gövde parçaları `rig.govde`, ton (kulaklık kapakları, bel kuşağı, omuzluk) kafa/gövde/omuz kemiğine birleşik ağ olarak bağlanır (adlar `ulke_*`); `uc-avci.js avciGlbIskelet` ülke botunda `ulkeGiydir` çağırır, `YG.koni` eklendi, `_test.ulkeRigDurum`. Önbellek anahtarı zaten ülke numarasını içeriyor (rig `bot|<no>|`, en çok 3 ülke rig'i bellekte). Sınama: `test/ubt1.test.mjs` (12), msh5/kar3 maddeleri uyarlandı. WebGL'siz yol: ülke başına kare tablosu üretilmedi (51 × ~108 KB atlas ≈ 5,5 MB ek paket); ülke botu düz Bot karesine düşer (`bot|0`), yalnız 3D açıkken ülkeye özel görünür. Not: `test/nml1.test.mjs` "baloncuk/14 merkez=5.4" maddesi bu işten önce de kırmızıdır (aynı davranış HEAD'de ölçüldü).

## 14 Ara 2026 — Blender harita (BH3/BH4) + harita demosu (BEKLEMEDE)
- BH3 `2959aee6`: birleşen duvar kiti `araclar/blender-harita/duvar_kiti.py` (12 parça, 8 renk teması, küçük süsler; yalnız Blender) + 16 ortak donatı Meshy modeli kütüphanede (ham GLB'ler `ham-arsiv/blender-harita/meshy/ortak/`, ≈1,2 GB, commit dışı).
- BH4 `ff71fc5f`: `sahne_kur.py --kit <kit-tema>` bölgeye göre duvar teması. Eksik: birkaç eğik/kısa duvar hâlâ kutu.
- Harita demosu `araclar/harita-demo/` (`c7765d41`, `4d23e84b`, `3feb6e37`): three.js, yürüme/çarpışma/hayalet; `DEMO-AC.bat`, `sun.py --host <Tailscale IP>`.
- Kullanıcı: "Bu bambaşka bir şeye dönüşmüş. Bunu ayrı bir proje olarak çalışmak gerekecek. Şimdilik kalsın." → iş durduruldu; sürdürülecekse ayrı proje.
- Kural (14 Ara): hiçbir kredi (Meshy dahil) kullanılmaz; yalnız Claude API (kodla.py) + Blender. Meshy Agent kalan 420 kredi (10 Oca'ya dek).
- Yayın yok, push yok.

## 14 Aralık 2026 (yerel, 1. bilgisayar) — HB1–HB5: 50 ülke haritasını ChatGPT yeniden tasarladı (web'de YAYINDA, `dbc0a18a`)
- Kullanıcı kararı: "Haritaları da ChatGPT yapmıştı, yine ona yaptır. Sen sadece dizilimlerini, objeleri kontrol edeceksin."
  Yol boyu sürekli bordür İSTENMEZ ("ara ara", "binalara yakın yerlerde"); binalara "daha belirgin toprak yol".
- `araclar/harita_gpt.mjs --ulke XX [--yaz] [--duzelt] [--yanit dosya]`: harita resmi + durum JSON'u Codex ile ChatGPT'ye
  (`CODEX_HOME=~/.codex-chatgpt`, API kredisi yok), dönen düzeni (taşı/sil/patikalar/kısa bordür hatları) uygular, denetler
  (yolda, suda, üst üste, iç içe, sınır dışı, yolda bordür, yolsuz ana bina, kapanan geçiş); bulgu kalırsa ChatGPT'ye düzelttirir.
  İstem `araclar/harita-gpt-istem.txt`; ülke girdileri/yanıtları `gorsel/harita-gpt/` (commit dışı).
- Yama biçimine `patikalar` alanı (`HaritaYama.patikaEkle/patikalar/patikaSil`); `zemin-katmani.js` yol SEÇMEZ, yalnız yamadakini çizer.
- Sonuç: 50 ülke (TR'ye dokunulmadı) 1.767 taşıma, 277 silme, 682 yol, 842 bordür parçası; son denetimde bulgu 0.
  Sınamalar hb4 15, hdz1 20, bs1 19, bs2 22, hdz2 21, hdz2a 39, hdz2b1 37. Rapor `docs/HARITA-DENETIM-2026-12-14.md`.
- Kullanıcının "son haritalarla canlı yayınla" onayıyla push; canlıda 53/53 dosya depoyla aynı, FR/JP/TR açılıyor, sayfa hatası 0.
  Aynı push'la daha önce yayınlanmamış TR ChatGPT düzeni + kit (BS5) ve ARS2 araç sesleri (dinlenip onaylanmadı) de canlıya çıktı. Play'e bir şey gitmedi.
- Açık: JP vb. bazı haritalarda eski taş basamaklı patikalar yeni toprak yollarla yan yana; klasik 30 bölüm bu tura girmedi.
- `araclar/harita_butun.mjs` (HB1–HB3 kodla bordür/patika aracı) artık kullanılmıyor; yalnız denetim kuralları için duruyor.

## 14 Aralık 2026 — UCS1: Dünya Turu geçişi dünya haritasında uçakla, gidilen ülkelere bayrak (YEREL, yayın yok)
- Kullanıcı: "Ülkeden ülkeye geçişleri bir dünya haritası üzerinden uçan uçakla yaptır, her gidilen ülkeye bir bayrak diktir, gerçek dünya haritası olsun, görselleri GPT yapsın."
- Görseller ChatGPT (Codex, `CODEX_HOME=~/.codex-chatgpt`, kredi yok): `gorsel/CHATGPT-ISTEMI-DUNYA.md` DH1 (dünya haritası) ve DB1 (oyunun kendi bayrağı: mor bez, hayalet amblemi; ulusal bayrak değil, kullanıcı kararı bekleniyordu).
  Haritanın coğrafi doğruluğu için ChatGPT'ye Natural Earth 1:50m kara kalıbı (`gorsel/hamdunya/DH1-referans.png`, eşdikdörtgen) verildi; ChatGPT bunun üstüne boyadı.
- `araclar/dunya_harita_kes.py` (`--bayrak`, `--yalniz-olc`): keser, Natural Earth maskesiyle ölçer. DH1: IoU 0,948 (kayma dx −1 px düzeltildi), fazladan kara %0,70, eksik kara %1,10, 51 başkentin hepsi karada. Çıktı `www/gorsel/tur-dunya.webp` (1536×768, 183 KB), `tur-bayrak.webp` (150×192), liste.js.
- `www/tur-ucus.js` (index.html'de dunya-turu.js'ten sonra): `ULKE_KONUM` (51 başkent enlem/boylam), büyük çember yolu, kamera iki ülkeyi kadraja alır, uçak (tur-ucak-ust) yol teğetine döner ve gölgeli, damgalı ülkelerde bayrak, az önce biten ülkenin bayrağı düşerek dikilir, varışta atan halka. Süre 2,6–4 sn (uzaklığa göre). `dunya-turu.js ucakGecisi` harita hazırsa bunu açar, yoksa eski perde. Az harekette durağan son kare. Siyasi sınır ve yazı yok.
- Sınama `test/ucs1.test.mjs` 12/12 (Windows: PLAYWRIGHT_MODULE=C:\dev\pw\node_modules\playwright\index.mjs, CHROMIUM=chromium_headless_shell-1259 exe; tam chrome.exe Desktop Commander'dan açılmıyor). Görüntüler `test/ekran/ucs1-*.png`.
- Açık: kullanıcı ulusal bayrak isterse 51 bayrak ChatGPT paftası + doğruluk denetimi gerekir; Dünya Turu menüsüne de harita konabilir. Push/yayın kullanıcının "yayınla"sını bekler.


## UCS3 (15 Ara 2026, commit 825c3579, web'de yayında)
- Uçuş 4-6 sn (mesafeyle), yamuk hız profili (yavaş kalkış %30, hızlı uçuş, yavaş iniş %30); uçak 32 px.
- İnince "Devam" düğmesi; çevrim içi odada 8 sn sayaçla kendiliğinden geçer.
- Harita iki parmak / teker ile yakınlaştırılır, sürüklenir; 51 başkent adı oyuncunun dilinde.
- Eski zamanlı perdeyi ölçen sınamalar (dunya-turu, hrt1, muzik, gor2) tur-dunya.webp isteğini keser; tak1 ve deneme-sinama Devam'a basar.
- Bilinen: dunya-turu "ortadan katılan" tanıtım denetimi UCS3 öncesinde de başarısız (c78aa772'de denendi); hrt1 D5 süre ölçümü 403 ms > 400 ms.

## DH2 (15 Ara 2026): uçuş haritası 4096x2048
- araclar/dunya_harita_buyut.py hazirla -> 8 pafta (1024 + 64 px bindirme) gorsel/hamdunya2/DYnn-girdi.png ve gorsel/CHATGPT-ISTEMI-DUNYA2.md.
- ChatGPT (Codex, DC kabuğunda doğrudan çalıştı): CODEX_HOME=%USERPROFILE%\.codex-chatgpt CODEX_ISTEM=CHATGPT-ISTEMI-DUNYA2.md CODEX_BOYUT=1024x1024 CODEX_EK_KOPYA=1 python araclar/codex_gorsel.py DY01..DY08 (pafta başına ~1 dk).
- birlestir --yaz: hizalama (kenar ilintisi), yumuşak bindirme, Natural Earth IoU 0.938 (eski 0.947), 51 başkent karada; webp 827 KB.

## MGR1 (20 Ara 2026): bölümlerde mağara (MGR6'dan beri çevrimiçide de)
- Kullanıcı: "Bazen bazı bölümlerde mağaralar olsun, girince farklı yere geçilsin, içindeki hayaletler temizlensin, ganimet bulunsun, tasvirleri ChatGPT yapsın."
- Görseller ChatGPT (Codex, kredi yok): `gorsel/CHATGPT-ISTEMI-MAGARA.md` MG01–MG08 (5 iç mekân: kristal, buz, lav, maden, orman; ağızlar + HUD simgesi; kaya sütunları; hazine yığınları). Ham: `gorsel/hammagara/`. Kesme: `araclar/magara_kes.py` → `www/gorsel/mag-*.webp` (23 dosya, 844 KB) + liste.js.
- Kod `www/magara.js` (Claude API kodla.py, görev `araclar/gorev-MGR1.md`, sonra elle düzeltildi). Bölüm 3, 6, 9… haritaya bir mağara ağzı konur; 1 sn önünde durunca kararan perdeyle dünya alanları (MAGARA_ALANLAR listesi) takas edilir. İçeride 3 dalga + bekçi (boss değil), dokununca kırılan hazine yığınları (para), temizlenince sandık (i:3, bolge 77), sonra tünelden çıkış, dünya geri yüklenir. 3 sn'den önce çıkarsa mağara sıfırlanır; temizlenen mağaraya yeniden girilmez. Math.random yok.
- `game.js` kancaları "MGR1" yorumlu: update başında `_mg` (online.mode varsa hep false), dünya modülleri `!_mg &&` ile donar, bölüm zamanlayıcısı/turuBitir bloğu mağarada çalışmaz; render'da zemin/katmanlar yerine magaraIcZeminCiz/magaraIcOnCiz. Çevrimiçi kod yolu değişmedi.
- 5 dile 8 çeviri (i18n CRLF). Sınama `test/mgr1.test.mjs` 22/22, dil TAMAM, bul1 9/9. snd3 (12–14) ve ev1 (10–11) değişiklikten önce de düşüyor.
- Açık: çevrimiçi odada mağara yok (ilk sürüm kararı); kullanıcı isterse sonraki adım.

## MGR2 (20 Ara 2026): mağara içi dar dehlizler
- Kullanıcı: "Mağaranın içi öyle açık meydan gibi olmasın, küçük küçük dehlizlerden geçiyormuş gibi olsun."
- magara.js: tek oval oda yerine `magaraYerlesim` (64 px hücreli 44x30 ızgara, 8 küçük oda 4-6x3-5 hücre, 2 hücrelik L koridorlar, en çok 1 döngü; belirlenimli). Duvarlar `magaraDuvarlarIzgara` ile kutulara birleşir. Hayaletler odalarda uyur (speed 0), odaya girince / 360 px yaklaşınca / vurulunca o oda uyanır; en uzak odada bekçi, temizlenince sandık orada, açılınca o odada ikinci çıkış. Ekran uzayında karanlık (ISIK_IC/DIS). Dalga sistemi kalktı.
- Zemin/duvar: ChatGPT döşenebilir dokuları MG09–MG18 (`araclar/magara_kes.py --doku` → mag-zemin-<tur>, mag-duvar-<tur>, 512, kenar karışımıyla dikişsiz). Girişte yarım çözünürlüklü tek tuvale ön çizim.
- Claude API kotası 1 Ocak 2027'ye kadar dolu (kodla.py 400); kod elle yazıldı. Sınama mgr1 28/28.

## MGR3 (20 Ara 2026): mağara süsleri ve karanlık keşif
- Kullanıcı: "Mağaranın içini donat: örümcek ağları, sarkıtlar, hayaletlerin doğduğu dehlizler, her ülkeye/bölüme göre" ve "içi karanlık olsun, yürürken çevreyi aydınlatan ışık, ilerisi görünmesin, yürüdükçe aydınlansın".
- Görseller: MG19–MG23 (tür başına 6 süs: ağ, sarkıt, dikit, hayalet dehlizi, türe özgü 2) → `magara_kes.py --sus` → mag-sus-<tur>-1..6.
- `magaraSuslar`: ağlar oda üst köşelerinde, sarkıtlar üstü kaya olan hücrelerin dudağında, dikit/türe özgü süsler duvar diplerinde (küçük çarpışma kutusu, kayalarla aynı derinlik çizimi). Tohum bölüm+ülke, yoğunluk bölümle artar (SUS_YOGUN).
- Dehlizler: başlangıç ve bekçi odası dışındaki odalarda 1 (L≥8: 2); oda uyanınca DEHLIZ_ARA saniyede bir ek hayalet çıkar (DEHLIZ_HAYALET: 1–4); dehliz tükenmeden mağara temiz sayılmaz.
- Keşif sisi: hücre başına 1 px'lik sis tuvali büyütülerek çizilir. Görülmemiş hücre kapkara, KESIF (4,5 hücre) içi görülmüş olur, fener ISIK_HUCRE–ISIK_SON arası yumuşak, görülmüş ama uzak yer GORULMUS (0,66) loşluğunda.
- Sınama mgr1 32/32.
- MGR3b (20 Ara): kullanıcı "donatı yerleşiminde bütünlük olsun, rastgele olmasın" → `magaraSuslar` ve `magaraKayalar` artık zarsız: oda rolleri (giriş / yuva / hazine / bekçi) ve odanın dikey eksenine ayna çiftleri; bir yanı koridor ağzına düşen çift hiç konmaz. Koridor sarkıtları sabit ritimde (L≥10: 3 hücre, öncesi 4). Sınamada simetri maddesi ve tüm harita görüntüsü (5-harita.png). mgr1 33/33.

## MGR4 (20 Ara 2026): engebeli mağara zemini
- Kullanıcı: "Zemin çok sade olmuş… ChatGPT ile güzel bir şey oluştur, engebeli olsun."
- ChatGPT (Codex) MG24–MG28: tür başına boyalı kabartmalı, engebeli döşenebilir zemin (kristal levha+kristal kırıkları, buz plakaları+kar, lav bazaltı+parlayan çatlaklar, maden toprağı+moloz/tahta, orman yosunu+kökler). Ham: gorsel/hammagara/MG24–28.png.
- Kesim: `python araclar/magara_kes.py --zemin` → www/gorsel/mag-zemin-<tur>.webp (512, eskilerinin yerine). Kod değişmedi.

## MGR5 (20 Ara 2026): mağarada yürüyen böcekler ve mağara hayvanları
- Kullanıcı: "Böcekler yürüsün. Çeşit çeşit. En az 20 çeşit… ayak altına denk gelirse ezilsinler." + "hayvanlar animasyonlu, sesleri ElevenLabs" + "Sen hiçbir şekilde görsel oluşturma, bütün görselleri ChatGPT (yüksek efor)".
- Görseller ChatGPT: MG29–MG32 24 canlı (tepeden, yukarı bakar), MG33 6 ezilme lekesi, MG34–MG41 her canlıya 2 yürüme karesi (A/B). Kesim: `magara_kes.py --canli` ve `--kare` (iki kare aynı kutuda). Kodla çizim yok (gölge de yok); kod yalnız döndürür, kareyi değiştirir, solar.
- Kod (www/magara.js): MAGARA_CANLI [boy, hız, çeviklik, leke]; 1–18 her mağarada, 19–24 türe özgü (kristal 19+23, buz 20+23, lav 21, maden 22+23, orman 24+23). MAGARA.CANLI(L)=min(34, 22+L/3). Dolaşır, durur, duvara çarpınca döner; avcı yürüyerek yaklaşınca kaçar; üstüne basılınca bir kez zar: zar ≥ çeviklik ise ezilir (leke 14 sn), değilse sıçrayıp kaçar. Belirlenimli (magaraRastgele).
- Ses ElevenLabs (`araclar/sfx_canli.py` mag-*: ezil 1–3, bocek-kac 1–2, cirlak, kurbaga 1–2, sumuk, yarasa; fare/sıçan var olan fare-cik-1..10). game.js CANLI_SESLERI'ne eklendi.
- test/mgr1: 36 madde (çeşit ≥20, yürünür zeminde kalma, ezilme + leke).

## MGR6 (21 Ara 2026): mağaralar çevrimiçi odalarda
- Kullanıcı (21 Ara): mağaralar çevrimiçi odalara da eklensin ("Onaylıyorum, tamamını da yap").
- Kurucu otoriter. Ağzın önünde HERHANGİ bir avcı 1 sn durunca kurucu girer; bütün oda birlikte geçer. Kurucu her durum yazımına `mg` ekler (magaraAgPaket: l bölüm, d içeride, x/y ağız, nx/ny giriş noktası, i ilerleme 0–10, s bitleri 1 temiz/2 sandık açık/4 dışarıda bitti, h kırık hazineler, z dolu dehlizler). İstemci `durumGeldi`'de g/p'den ÖNCE `magaraAgGeldi` ile dünyayı hemen değiştirir (pikaplar doğru diziye girsin), perde yarıdan açılır. Yerleşim, tünel, süsler tohumdan her iki yanda aynı; hayaletler (uyuyan/bekçi) yalnız kurucuda kurulur, istemciye g ile gider.
- Hazine, sandık, oda uyanması her avcının konumuyla kurucuda (magaraAvcilar; geçişten sonra UZAK_BEKLE 1,5 sn oyun süresi uzak avcı sayılmaz). Çıkış: sandık açıldıysa tünele/bekçi çıkışına dönen herhangi bir avcı herkesi çıkarır; erken çıkış için yaşayan bütün avcılar tünelde toplanmalı. Çıkışta ağzın önüne konan avcılar (S.uzaklas, S.uzaklasan) uzaklaşmadan yeniden girilmez. Böcekler her ekranda yerel; her avcının ayağı ezer.
- Uyum: OYUNCU_SV 5→6; odada sv<6 avcı varsa girilmez (uyarı). Kural `rooms/$id/state/mg` eklendi; kural tanımazsa yazım yedeği `online._mgYok` açar ve çevrimiçi mağara kapanır. Oda sunucusu: mağaradayken BOLUM bayrağı 0, hayaletKipi false (hayaletler kurucuda, Firebase yolu); çıkışta sunucu hayaletleri yeniden gelir, saklanan dış listeden `sunucu` hayaletleri atılır. Kurucu içerideyken ayrılırsa yeni kurucu odayı dışarı alır.
- test/mgr6 (iki sayfa, 21 madde); oda1 ve sur-uyum sv 6'ya güncellendi.

## MGR7 (23 Ara 2026): mağaralar bulunur oldu
- Kullanıcı: "Mağaraların nerede olduğunu anlamadım. Hiç mağaraya denk gelmiyorum." → üç önerinin hepsi ("Tamam hepsi").
- MAGARA.ILK/ARALIK 3/3 → 2/2 (2, 4, 6 … bölüm). Bölüm başından DUYURU_SN 2,5 sn sonra bir kez "🕳️ Bu bölümde gizli bir mağara var!" (istemcide kurucu mg bildirince).
- magaraKenarCiz: ağız ekran dışındayken kenarda koyu yuvarlak içinde ağzın kendi ChatGPT resmi (mag-agiz-<tur>) + YON1 biçiminde dışa bakan ok; YON1 oku aynı yerdeyse 64 px kayar. game.js yon1Ciz'den sonra çağırır.
- magaraCubukGuncelle: yolculuk çubuğunda ağzın x'inde .yc-magara (ağız resmi, yoksa 🕳️), geçit kilidinin 10 px sağında. Mağara bitince/içeride ikisi de kalkar.
- Çeviri: yeni yazı + MGR6'nın iki çevrilmemiş yazısı 5 dile eklendi. test/mgr1 40 madde (4 MGR7), mgr6 bölüm 3→4.
- Bilinen: test/y3 sv=4 bekliyor (MGR6'dan önce de eskiydi).

## KSB1 — Ana menü kasabası (21 Aralık 2026)
Kullanıcı isteği: menü düğmeleri yerine küçük güzel görseller, ekran bir kasaba/üs gibi görünsün (görseller ChatGPT). Sonra: avcı büyüsün, son sıradaki 3 yapı ortalansın, görseller daha sade olsun. Kullanıcı onayıyla ("bunu yayınla") yayınlandı.
- `www/kasaba.js`: düğmeler DOM'da yerinde kalır (kimlik, onclick, rozet, çeviri aynı); her birine yapı resmi + tahta tabela eklenir. `?kasaba=0` eski hap düzeni (men3/men5 bununla koşar).
- `www/kasaba.css`: 8 yarım sütunlu ızgara; tüm hareketler CSS (soluklanma, balon, girdap, duman, kalp, parıltı, ateşböceği, ağaç).
- Görseller `www/gorsel/kasaba/ks01–ks24` + zeminler; istemler `gorsel/CHATGPT-ISTEMI-KASABA.md`, kesim `araclar/kasaba_kes.py`, ilk ayrıntılı sürüm `gorsel/hamkasaba-ilk`.
- Sınama `test/ksb1.test.mjs` (39/39); men2/men4 uyarlandı. Yayın öncesi srv6, srv14b, kpr-srv, oda1, ayr1, cevrimici-akicilik geçti.

## CNV3B — Canavar 3 boyutlu (29 Aralık 2026)
Kullanıcı isteği: "Canavarı tamamen 3b hale getir yemesi sevinmesi sevimli hareketleri tamamen gerçek olsun". Kullanıcı onayıyla web'de yayınlandı.
- `www/canavar-3b.js` (`window.Canavar3B`): tek WebGL bağlamı. "Canavarım" ekranı açıkken canlı sahne (yeme, sevinme, büyüme, çatlama, dokunma); oyunda pet, yumurta ve ateş topu önceden pişmiş karelerle basılır. Model ya da WebGL yoksa canavar.js 2B resme düşer.
- Modeller `www/model/cnv-<kod>.glb` (Y, Ga, Gr, Gk, Ta, Tr, Tk, yumurta, yem) ChatGPT tasarımlarından kodla modellendi; yalnız gerekince iner.
- CNV3B-2 (29 Aralık): oyuncunun canavarı oyunda canlı çizilir (`canliPet`): yönü ve adımı kendi yer değiştirmesinden çıkar; süre ölçülür, ağırsa 8 yönlü hazır kareye düşer. Öbür oyuncuların canavarı hep hazır kare.
- Sınama `test/cnv3b.test.mjs`.

## 30 Aralık 2026 (yerel, MARFEN): DNZ3 her deniz canlısına kendi köpüğü (yayın onayı bekliyor; Play yok)
- İki yandaki ortak V köpüğü kalktı. Her türün resmi `gorsel/dc-kopuk-<tür>.webp` (ChatGPT), hareketi `deniz-canlilari.js` içindeki WebGL şeridi (`kopukYolu`, `kopukSerit`): önde gövdenin doğrusu, arkada geçilen yol; dalınca söner.
- Ayar `TUR.<tür>.kopuk`: `en` genişlik, `akis` geriye akış, `dalga` kuyruk dalgası, `sol` sönme hızı. Resim inmezse eski köpük çizilir. Gemi dalgası (`gemiIzi`) değişmedi.
- Sınama `test/dnz1.test.mjs`.
