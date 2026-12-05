# Hayalet Avcıları

Hayalet yakalama oyunu (Poyraz Workshop). Oyun HTML5 canvas'tır (`www/`), Android'e **Capacitor 8** ile paketlenir.
Çevrimiçi oda, şampiyonlar listesi ve bulut yedeği Firebase (`hayalet-avcilari` projesi) üzerindedir; Google ile
giriş `@codetrix-studio/capacitor-google-auth`, reklamlar `@capacitor-community/admob` eklentisiyle yapılır.

| | |
|---|---|
| Paket | `com.poyrazworkshop.hayaletavcilari` |
| Sürüm | 3.19.0 (versionCode 57) — 3D görünümlü karakterler ve silahlar: ChatGPT'de baştan tasarlandı (kullanıcı onayladı), her kostümde nefes, yürüyüş ve atış kareleri; karakter hedefe ya da yürüdüğü yöne döner (aşağıda "3D görünümlü karakterler"); 23 Kasım 2026'da kullanıcının onayıyla ("gönder") üretime %100 yüklendi ve incelemeye gönderildi (koşu 45190221846; AAB koşu 45139625645, commit 534056e; incelemedeki 3.18.0 (56)'nın yerini aldı); mağaza görselleri 7 dilde yeni karakterlerle. Önceki: 3.18.0 (versionCode 56) — ChatGPT ile yeni çizimler (hayaletler, petler, silahlar, eşyalar), kod animasyonları ve yeni kasırga (hayaletleri içine çekip döndürür, savurur): hayaletler süzülür, göz kırpar, doğarken belirir, vurulunca parlar, puf diye dağılır; boss yukarıdan iner; paralar döner, mücevherler parıldar, toplayınca halka açılır (aşağıda "3.18.0: animasyonlar"); 22 Kasım 2026'da kullanıcının onayıyla ("gönder") üretime %100 yüklendi ve incelemeye gönderildi (koşu 45064056595; AAB koşu 45057582753, commit 71c5bbd; yayındaki 3.17.0 (55)'in yerini aldı); yeni mağaza simgesi 7 dilde yüklendi. Önceki: 3.17.0 (versionCode 55) — ormanda yarasalar, boss'un tepesinde şimşekli fırtına bulutu (aşağıda "3.17.0: yarasalar ve fırtına bulutu"); 3.16.2'nin ödüllü 2× parasını da taşır (3.16.2 gönderilmedi); 4 Kasım 2026'da kullanıcının onayıyla ("gönder") üretime %100 yüklendi ve incelemeye gönderildi (koşu 41870132061; AAB koşu 41869190255, commit 6d2181a; yayındaki 3.16.1 (53)'ün yerini aldı). Önceki: 3.16.2 (versionCode 54) — ödüllü "2× para" ve biraz daha sık geçiş reklamı (aşağıda "3.16.2: reklam geliri"); 4 Kasım 2026, henüz Play'e gönderilmedi. Önceki: 3.16.1 (versionCode 53) — Şampiyonlar listesi ilk 500 (aşağıda "3.16.1: ilk 500 şampiyon"); 4 Kasım 2026'da kullanıcının onayıyla ("Gönder") üretime %100 yüklendi ve incelemeye gönderildi (koşu 41761530427; AAB koşu 41760721364, commit 2b3b741; incelemedeki 3.16.0 (52)'nin yerini aldı). Önceki: 3.16.0 (versionCode 52) — yeni arayüz: düğmeler, kontroller, göstergeler, pencereler ve yazı tipleri (aşağıda "3.16.0: yeni arayüz"); 3 Kasım 2026'da kullanıcının isteğiyle ("hemen de yayına al sormadan") üretime %100 yüklendi ve incelemeye gönderildi (koşu 41612662626; AAB koşu 41612222942, commit 51ef12c; incelemedeki 3.15.1 (51)'in yerini aldı). Önceki: 3.15.1 (versionCode 51) — oyun içinden Ses Ayarları'na girip çıkınca oyun duraklatılmış kalıyordu (aşağıda "3.15.1: ayarlardan dönüş"); hayaletler petlere de vurur, her petin 5 canı var (aşağıda "3.15.1: petlerin canı", 2 Kasım 2026); 3 Kasım 2026'da kullanıcının onayıyla ("Gönder yayın %100 olsun kademeli yayın yapma") üretime %100 yüklendi ve incelemeye gönderildi (koşu 41600441361; AAB koşu 41506791514, commit 2c12b57; üretimdeki 3.15.0 (50)'nin yerini aldı). Önceki: 3.15.0 (versionCode 50; 49 3.14.2'de kullanıldı, 3.14.2'nin ses tamponu düzeltmesini de taşır); 28 Ekim 2026'da kullanıcının onayıyla ("Olur onaylıyorum gönder") üretime yüklendi ve incelemeye gönderildi (koşu 40743241084; AAB koşu 40742598740, commit 1a6f2fd); 3.15.0 kuralları aynı gün yayınlandı (koşu 40742252252) — Dünya Turu'nda reklamla devam, sudaki timsahlar, sallanan ip köprüler, petler, çalıda saklanma ve bunların çevrimiçi oyunu (aşağıda "3.15.0: reklamla devam", "3.15.0: timsahlar", "3.15.0: ip köprüler", "3.15.0: petler", "3.15.0: çalı, hayaletin doğduğu yer, çevrimiçi"); 27 Ekim 2026, henüz Play'e gönderilmedi. Önceki: 3.14.1 (versionCode 48) — son inceleme ve sınama düzeltmeleri (aşağıda "3.14.1: düzeltmeler"); 25 Ekim 2026'da kullanıcının onayıyla ("gönder") üretime yüklendi ve incelemeye gönderildi (koşu 40218892928; 3.14.0 (47)'nin yerini aldı). Önceki: 3.14.0 (versionCode 47) — Dünya Turu (51 ülke, geleneksel kıyafetli bosslar, pasaport), ülke müzikleri, hiç sıkmayan reklam sıklığı (aşağıda "3.14.0: Dünya Turu" ve "3.14.0: ülke müzikleri"); 3.13.1'in reklam içerik sınırını da taşır (3.13.1 (46) Play'e gönderilmedi). 24 Ekim 2026'da kullanıcının onayıyla ("Kalan işleri de yap") üretime yüklendi ve incelemeye gönderildi (koşu 40122638806; üretimdeki 3.13.0 (45)'in yerini aldı); mağaza metni ve görseller 7 dilde 3.14.0'a göre (7 kare, yedincisi Dünya Turu; tanıtım görselinin alt yazısında "🌍 Dünyayı gez", koşu 40125211194). Dünya Turu odasının kuralları aynı gün yayınlandı (koşu 40122381332). Önceki: 3.13.0 (versionCode 45) — arkadaşlar ve oyuna davet, yeni engeller, online tur sıralaması ve kupa; 24 Ekim 2026'da kullanıcının onayıyla ("Evet, gönder") üretime yüklendi ve incelemeye gönderildi (koşu 40063254710; üretimdeki 3.12.2 (44)'ün yerini aldı); mağaza görselleri de 3.13.0'a göre yenilendi (7 dil, 6 kare: yeni engeller, kupa, Arkadaşlar; koşu 40064955789). Kurallar (arkadaş düğümleri, `av`, 3.12.2'nin `maxPlayers` 2–6'sı, 3.12.0 dizini) 24 Ekim 2026'da GitHub'dan yayınlandı (koşu 40066828973): [`firebase/README.md` › Yayınlama](firebase/README.md#yayınlama) |
| Diller | Türkçe, English, Español, 简体中文, हिन्दी, العربية (sağdan sola) |
| Play'e yayın | [`magaza/PLAY-YAYIN.md`](magaza/PLAY-YAYIN.md) |
| Gizlilik / hesap silme | `app/hayalet-avcilari/` → https://hayalet-avcilari.web.app (Firebase Hosting, [`site/`](site/README.md); Play'e verilen adres) ve GitHub Pages kopyası |
| Google Ads reklamı | [`reklam/REKLAM-PLANI.md`](reklam/REKLAM-PLANI.md) — 6 dilde metin ve görsel, sahibin adının görünmemesi koşulu; 28 Ekim 2026'da önce ücretsiz kanallar seçildi, sonra Google reklamı da verilmesine karar verildi (ad yalnız ⓘ sayfasında); kurulum [`reklam/GOOGLE-ADS-KURULUM.md`](reklam/GOOGLE-ADS-KURULUM.md) |
| Tanıtım (ücretsiz kanallar) | [`sosyal/SOSYAL-PLAN.md`](sosyal/SOSYAL-PLAN.md) — YouTube Shorts, TikTok, Reels: dikey tanıtım videosu (tr, en), Poyraz Workshop profil görselleri, paylaşım metinleri |
| Firebase kuralları | [`firebase/`](firebase/README.md) — RTDB + Firestore kuralları, yol yol gerekçe, emülatör testi. 3.10.2'den beri Firebase anonim giriş: oda, kodlu yedek ve skor `auth.uid`'e bağlı. 3.10.3 geçişi kapatır (girişsiz ve `u_` kimlikli yazım reddedilir) |
| Reklam | AdMob, yalnız Android uygulaması — aşağıda "Reklamlar (AdMob)" |
| Play Games | Play Oyun Hizmetleri v2 (3.10.4), yalnız Android — aşağıda "Google Play Oyun Hizmetleri" |
| Play paketi | 3.10.1'den itibaren CI (`hayalet-android.yml`) derler; `dist/HayaletAvcilari-play.aab` 3.10.0 (36) olarak kaldı. Geçişi kapatan kurallar 20 Ekim 2026'da yayınlandı ([`firebase/README.md` › Yayınlama](firebase/README.md#yayınlama)); 3.12.0 (42; çevrimiçi oyun yenilendi) 22 Ekim 2026'da kullanıcının isteğiyle ("Derle ve yayınla") `claude/beautiful-feynman-pxwdju` dalından derlendi (koşu 39836917452, Poyraz Workshop yükleme anahtarı) ve Play'e gönderildi (koşu 39837609373); 3.12.1 (43; biri ölünce donma düzeltmesi) 23 Ekim 2026'da aynı daldan derlendi (koşu 39944259051) ve incelemedeki 3.12.0'ın yerine Play'e gönderildi (koşu 39960541073); 3.12.2 (44; 6 kişilik oda) aynı gün aynı daldan derlendi (koşu 39971239015) ve incelemedeki 3.12.1'in yerine Play'e gönderildi (koşu 39975579074); 3.13.0 (45; arkadaşlar, engeller, tur sıralaması) aynı daldan son inceleme düzeltmeleriyle derlendi (koşu 40040731793, commit 950117c) ve 24 Ekim 2026'da 3.12.2'nin yerine Play'e gönderildi (koşu 40063254710); 3.14.0 (47; Dünya Turu, ülke müzikleri, reklam sıklığı ve içerik sınırı) aynı daldan son inceleme düzeltmeleriyle derlendi (koşu 40122349542, commit 20fbc66) ve aynı gün 3.13.0'ın yerine Play'e gönderildi (koşu 40122638806); 3.14.1 (48; son inceleme düzeltmeleri, oda kurucusundaki cızırtı) aynı daldan derlendi (koşu 40217723472, commit 84f7176) ve 25 Ekim 2026'da 3.14.0'ın yerine Play'e gönderildi (koşu 40218892928); 3.14.2 (49; ses tamponu) aynı daldan derlendi (koşu 40277139526, commit 0a456dd) ve 26 Ekim 2026'da 3.14.1'in yerine Play'e gönderildi (koşu 40277498947) |
| Denemelik APK | `dist/HayaletAvcilari.apk` (aynı anahtarla imzalı; Play sürümü üstüne kurulmaz, önce kaldırılır) |

## Reklamlar (AdMob)

`www/reklam.js` (3.10.1). AdMob hesabı `pub-2417242373034448` (mahmuttari@gmail.com):

| | |
|---|---|
| Uygulama kimliği | `ca-app-pub-2417242373034448~4177766696` (`AndroidManifest.xml` › `APPLICATION_ID`) |
| Geçiş ("Oyun bitti gecis") | `ca-app-pub-2417242373034448/5331066264` — yalnız tek kişilik oyunun bitti ekranında, aşağıdaki "Sıklık" kurallarıyla |
| Sıklık (3.14.0) | Kullanıcının isteği: *"Hiç sıkmayacak şekilde yapalım."* Geçiş reklamı oyun sırasında, çevrimiçi turdan sonra ve sevinç anında (yeni en yüksek bölüm, dünya turu bitişi) yok. Yeni oyuncuya ilk 5 oyun ve ilk 10 dk oyun süresi boyunca yok. 45 sn'den kısa oyundan sonra yok. İki reklam arası en az 6 dk **oyun** süresi (menüde beklemek sayılmaz); saatte en çok 4. Ödüllü reklamı izleyenin sayacı sıfırlanır. Sayaçlar `save.reklam`'da kalıcıdır (`reklam.js` › `gecisUygunMu`, `test/reklam.test.mjs`). Dayanak: AdMob geçiş reklamını doğal duraklarda ve aşırı sıklık olmadan önerir, sayı vermez ([AdMob: interstitial](https://developers.google.cn/admob/cpp/interstitial?hl=en), [AdMob yardım](https://support.google.com/admob/answer/7311435/)) |
| Ödüllü ("Zumrut odullu") | `ca-app-pub-2417242373034448/6612358344` — oyun bitti ekranında "🎬 Reklam izle: +10 💚", oyun başına bir kez; 3.15.0'dan beri Dünya Turu'nda "🎬 Reklam izle, devam et" de bu birimle (oyun başına en çok 3) |
| AB onayı | AdMob › Gizlilik ve mesajlaşma › "Hayalet Avcıları AB tüzüğü mesajı" (en + tr + es); gerektiğinde menüde 🔒 Gizlilik |
| İçerik derecesi | En çok **G** (genel izleyici): `initialize({ maxAdContentRating: "General" })`, 3.13.1'den beri — aşağıda "3.13.1: reklam içerik sınırı" |

Oyun sırasında reklam yok. Web/PWA sürümünde eklenti olmadığı için reklam kodu hiçbir şey yapmaz. AdMob uygulaması
Play'de yayınlanınca AdMob › Uygulamalar › "Mağaza ekle" ile Play girişine bağlanmalı; o zamana kadar "sınırlı reklam
sunumu" geçerlidir.

## Google Play Oyun Hizmetleri

`www/playgames.js` + yerel eklenti `android/app/src/main/java/.../PlayGamesPlugin.java` (3.10.4,
`play-services-games-v2`). Açılışta otomatik giriş (`MainActivity` › `PlayGamesSdk.initialize`); oturum yoksa skor ve
başarım gönderilmez, Şampiyonlar ekranındaki "🎮 Play Games skor tablosu" / "🎖 Başarımlar" düğmeleri girişi ister.
Düğmeler web/PWA'da görünmez.

| | |
|---|---|
| Oyun projesi | Play Console › Play Oyun Hizmetleri › "Ghost Hunters", proje kimliği `247289107945` (= Firebase'in Cloud projesi `hayalet-avcilari`; `strings.xml` › `game_services_project_id`). 20 Ekim 2026'da yayınlandı |
| Kimlik bilgileri | Android ×2: Play uygulama imzası (`C4:23:85:…:A9:1A`, yeni yüklemeler) ve yükleme anahtarı (`D0:88:A0:…:56:99`, CI APK'ları). OAuth istemcileri Firebase'in Google ile Giriş için açtıklarıdır; aynı paket+SHA-1 başka bulut projesine kaydedilemez |
| Skor tablosu | "Şampiyonlar" `CgkI6avRnJkHEAIQAg` — `scoreFor()` (bölüm×1000 + hayalet×10 + para), büyük olan önde, üst sınır 9 999 999 (Firestore kuralıyla aynı) |
| Başarımlar | Çırak Avcı (bölüm 5, 10 XP) `…BQ`, Usta Avcı (10, 20) `…Bg`, Hayalet Uzmanı (25, 40) `…Aw`, Efsane Avcı (50, 80) `…Bw`, Hayalet Fırtınası (tek oyunda 500 hayalet, 50) `…BA` — önek `CgkI6avRnJkHEAIQ` |
| Diller | en-US (varsayılan), tr-TR, es-ES, es-419, zh-CN, hi-IN, ar |

Başarımlar Console › Hedefler › "Başarıları içe aktar" ile ZIP'ten (AchievementsMetadata/Localizations/IconsMappings
CSV + 512 px simgeler) yüklendi. Yeni başarım ya da skor tablosu: Console'da ekle → "Kaynakları al"daki kimliği
`playgames.js` › `PLAY_GAMES`'e yaz → Play Games › Yayınlama. Not: eski `com.hayaletavcilari.oyun` kaydının (MARFEN
hesabı) yayınlanmamış PGS projesi bu bulut projesini tuttuğu için 20 Ekim 2026'da silindi.

## Kaynak

Kaynak, elimizdeki tek kopya olan `HayaletAvcilari.apk` (3.9.0, `com.hayaletavcilari.oyun`, debug imzalı) içinden
çıkarıldı: `assets/public` → `www/`, simge ve açılış görselleri → `android/app/src/main/res/`. Android projesi
`npx cap add android` ile yeniden üretildi; özgün projedeki ayarlar (dokunmatik ekran zorunlu değil, uyarlanabilir
simge) aynen taşındı.

## 3.9.1 düzeltmesi: hayalet engelin içinde

Belirti: bazı hayaletler engelin (tuğla blok) içinde kalıyor, hareket etmiyor, mermiler engele çarptığı için
vurulamıyor; bölüm "boss öldü ve bütün hayaletler bitti" şartına bağlı olduğundan **bölüm bitmiyordu**.

Nedenler (`www/game.js`):
1. Boss'un minik hayaletleri boss'un çevresinde rastgele doğuyor, 8 denemede boş yer bulamazsa engelin içinde kalıyordu
   (boss engel kenarındayken %12'ye yakın).
2. Boss 30 denemede yer bulamazsa sabit bir noktaya konuyordu; orası engel olabiliyordu.
3. Fanatik karakterinin itme gücü hayaletleri engel denetimi yapmadan 25 px itiyor, engelin içine gömüyordu.
4. Engellerin yerleşimi oyuncunun o anki konumuna bağlıydı: çevrimiçi oyunda host ile katılanın haritası farklı
   çıkıyor, katılanın ekranında hayalet engelin içinde görünüyor ve mermisi engele çarpıyordu. Yeni oyun da önceki
   turun son konumuna göre kuruluyordu.

Düzeltme: `freeSpot()` engelin içindeki noktaya en yakın boş yeri halka halka arar; doğma, boss ve minikler bunu
kullanır. İtme yalnız boş yere yapılır. Güvenlik ağı olarak hareket edemeyen ve engelin içinde kalan hayalet en yakın
boş yere çıkarılır. Çevrimiçi oyunda ve yeni oyunun başında engel yerleşimi dünya merkezine göre kurulur.

Test: `node hayalet-avcilari/test/engel.test.mjs` (Playwright + Chromium). Eski kodda başarısız olur (uzun oyunda
3.208 karede gömülü hayalet), yeni kodda geçer.

## 3.11.0: Silsen, Serçin, envanter ve Bot

Fikirler ve çizimler bir çocuk oyuncudan geldi (defter sayfaları). `www/game.js`:

- **Silsen** (💚 25): çiçekli damalı bayrak, papatya mermisi; gücü "Çiçek Halkası" 8 yöne atar. **Serçin** (💚 30): gaga
  burun, uzun saç, tüy mermisi; gücü "Güdümlü Tüyler" (`steerHoming`). Serçin'in **Kanatlı Kedi** kostümü (💎 8)
  kostüm nesnesindeki `ears`/`wings` bayraklarıyla çizilir — kostümler artık yalnız renk değil, biçim de taşıyabilir.
- **Envanter** (`GUNS`, `save.ownedGuns`, `save.equippedGun`): Mağaza › 🔫 Silahlar'dan alınan 5 kalıcı silah bütün
  karakterlerde ortak; oyunda 🎒 düğmesi (`toggleInventory`) karakterin kendi silahı ile alınanlar arasında değiştirir.
  Silah mermi biçimini, hızını, atış aralığını (`delayMul`), hasarı (`dmgMul`) ve desenini (`spread`, `twin`, `pierce`)
  belirler; karakter yükseltmeleri ve güçler üstüne eklenir.
- **Bot** (`spawnBot`, `updateBot`, `damageBot`, `drawBot`): yalnız tek kişilik oyunda; oyuncuyu izler, en yakın
  hayalete ateş eder, hayaletler ona zarar vermez. Oyuncu ona dokununca (`botaDokun`, klavyede B) 2,5 sn ona ateş eder;
  yenilince içinden 1 kalp çıkar, her bölüm başında yeniden gelir.
- Çevrimiçi oyunda Bot yoktur ve takılı silah odaya senkronlanmaz (diğer oyuncular karakterin kendi silahını görür);
  bu yüzden Firebase kuralları değişmedi. Senkrona alan eklenirse önce `firebase/database.rules.json` güncellenmeli.
- Eski kayıtlar (kodlu/Google yedeği dahil) yeni karakter ve silah alanlarını `loadSave()` varsayılanlarıyla alır.

## 3.12.0: çevrimiçi oyun yeniden yazıldı

Şikâyet: "Online oyun donuyor, hiç oynanmıyor." Firebase emülatöründe iki tarayıcıyla ölçüldü (CPU 4 kat yavaş,
60 ms gecikme, 20 sn oyun; ölçüm düzeni `test/cevrimici.test.mjs`'in öncüsü):

| | 3.11.0 | 3.12.0 |
|---|---|---|
| Host kare hızı / %95 kare süresi | 55,7 fps / 33 ms | 59,2 fps / 17 ms |
| Katılanın ekranında hayalet sıçraması | sn'de 6,2, ortalama 541 px | yok (en büyük adım 2–3 px) |
| Oyun sırasında oda listesinin yeniden çizimi (katılan) | sn'de 31,5 | yok |
| Oyun döngüsü (host) | 2 (oyun iki kez açılıyordu) | 1 |
| Katılanın önüne konan 1 para | — | bir kez sayıldı, host'ta silindi |

Nedenler ve düzeltmeler (`www/game.js` › `// ====== ONLINE / LOBİ ======`):

1. **Hayaletin kimliği dizideki sırasıydı** (`state.g[].i`): bir hayalet ölünce arkasındakilerin hepsi bir öncekinin
   yerine geçiyor, ekranda yüzlerce piksel sıçrıyordu; vuruş ve para olayları da yanlış hayalete/paraya gidebiliyordu.
   Artık host her hayalete, paraya ve düşman mermisine kalıcı kimlik verir (`kimlik()`); alan adı aynı kaldı.
2. **Oda listesi dinleyicisi oyun boyunca açık kalıyordu** ve bütün `rooms` düğümünü (başka odaların 10 Hz durumu
   dahil) dinliyordu. Artık yalnız liste ekranında ve yalnız son dakikada görülen lobileri sorgular
   (`orderByChild("lastSeen")`, kurallarda `.indexOn`); oyundaki odanın `lastSeen`'i 0'dır.
3. **Host'ta oyun iki kez açılıyordu** (BAŞLAT ve oda dinleyicisi): iki oyun döngüsü, iki kat iş. Artık her
   `startGame` numaralı tek döngü açar; joystick ve ekran boyutu dinleyicileri de bir kez eklenir.
4. **Yazımlar birikiyordu:** host her 100 ms'de bütün durumu `set` ediyordu, yavaş ağda kuyruk büyüyordu. Artık bir
   yazım bitmeden yenisi gönderilmez, durum `update` ile yazılır, paralar yalnız değişince, oyuncu kaydında yalnız
   değişen alanlar gider; uygulama arka plandayken yazılmaz.
5. **İstemcide hareket:** görüntüler 110 ms geriden ara değerlenir (`goruntuEkle`, `aradegerle`); yeni görüntü
   gecikirse en çok 160 ms ileri kestirilir, 260 px'ten büyük sıçrama ışınlanır.
6. **Oda tek dinleyiciyle izleniyordu:** her konum yazımında bütün oda (durum dahil) işleniyordu. Artık `hostUid`,
   `status`, `players` ve (istemcide) `state` ayrı dinlenir.
7. **Oyun bitmiyordu:** herkes hayalet olunca da oyun sürüyordu. Artık host turu bitirir (`turuBitir`, status
   "lobby"), herkeste sonuç ekranı açılır, kazançlar ve şampiyonlar listesi yazılır, "🎮 Lobiye Dön" ile yeni tur
   kurulur. Hayalet olan oyuncu sonraki bölümde yeniden doğar (`yenidenDog`).
8. **Host çıkınca oda siliniyordu** (herkesin oyunu kapanıyor, kazançları gidiyordu). Artık yalnız kendi kaydı silinir,
   en eski oyuncu host olur (`maybeBecomeNewHost`) ve hayaletlerin yapay zekâsını kurup oyunu sürdürür (`hostOl`).
9. **Duraklat host'u dondurunca herkes donuyordu.** Çevrimiçi oyunda ⏸ menüsü oyunu durdurmaz; menüde oda kodu da
   yazar. Host'tan 2,5 sn görüntü gelmezse katılanlarda "⏳ Host bekleniyor…" şeridi çıkar.
10. **Lobide oda listeden 60 sn sonra kayboluyordu** (host `lastSeen` yenilemiyordu): host lobideyken 15 sn'de bir
    yeniler; zamanlar sunucu saatidir.

Yenilikler: lobide oda kodu (dokununca kopyalanır), Oda Listesi › **🔑 Kodla Katıl** (oyun sürerken de katılınır),
hayaletler en yakın canlı oyuncuyu kovalar (eskiden yalnız host'u), istemcinin öldürdüğü hayalet ona sayılır (eskiden
katılanın yakaladığı hep 0'dı), Rani, Fanatik ve Kasırga katılanda da çalışır, diğer oyuncuların atışları ve nişanı
görünür, HUD'da takım listesi (ad, can, 👑 host), oyuncu gelince/gidince bildirim. Roket hedef yokken çeviri işlevini
gölgelediği için hata veriyordu (`const t`), düzeldi; başka sürümden gelen bilinmeyen karakter çizimi çökertmez.

Veri düzeni ve izinler değişmedi; kurallara yalnız `rooms/.indexOn` eklendi (yayınlanmasa da çalışır). 3.11.0 ile
aynı odada oynanır (ayrıntı: [`firebase/README.md`](firebase/README.md) › rooms › Sürüm uyumu).

Test: `cd hayalet-avcilari/firebase && npm run test:cevrimici` (emülatör + Playwright; 13 sınama).

## 3.12.1: biri ölünce donma

Şikâyet: "Multiplayer oyunda oyunculardan birisi ölünce oyun donuyor." Emülatörde iki tarayıcıyla (CPU 4 kat yavaş)
ölçüldü: konuk ölünce kurucu 58 → 12,8 fps, konuk 59 → 1,8 fps; host ölünce 2,7 ve 4,6 fps, kare 0,4–0,9 sn. `render()`'ın
JS süresi yalnız 2,4 → 4–6 ms'ye çıkıyordu: zaman tuvalin boyanmasında gidiyordu.

Kök neden: hayalet olan oyuncu (kendi ekranında ve diğer oyuncuların ekranında) `ctx.filter = "hue-rotate(180deg)
brightness(1.3)"` ile çiziliyordu. Tuval filtresi karakterin onlarca çizim işleminin her birine ayrı uygulanır. Yalnız filtre
etkisizleştirilince ölümden sonra da 46–51 fps sürdü. Aynı sınıftan Bot'un vuruş parlaması (`brightness(2.2)`) tek kişilik
oyunu parlama süresince 1,6 fps'e düşürüyordu (Bot'u vururken takılma).

Düzeltme: hayalet görüntüsü karakter/kostüm başına bir kez ayrı tuvale çizilip `source-atop` ile mavi tona boyanır, her karede
tek `drawImage` ile süzülerek basılır (`hayaletGorunumu`, `hayaletOyuncuCiz`); Bot parlaması filtresiz beyaz ışık.
`game.js`'te `ctx.filter` kalmadı. Test: `node hayalet-avcilari/test/cizim.test.mjs` (Firebase'siz; eski kodda hayalet 0,3 fps,
vurulan Bot 1,3 fps) ve `test:cevrimici`'deki "biri hayalet olunca oyun akar" (eski kodda 3,5–4,5 fps, yenide ~60 fps).

## 3.12.2: 6 kişilik oda

İstek: "Multiplayer 6 kişi olunabilsin, zaten bazen 6 kişiyiz." Kurallarda `maxPlayers` sınırı 2–5'ten 2–6'ya çıktı,
Oda Kur ekranına 6 eklendi ve varsayılan oldu (önceden de en büyük değer varsayılandı). Veri düzeni değişmedi: 3.12.1
ve öncesi 6 kişilik odaya katılır, kendisi en çok 5 kişilik kurar. Zorluk oyuncu sayısıyla değişmiyor (önceden de öyle).
Kurallar konsolda yayınlanmadan 3.12.2 oyuncuya ulaşırsa Oda Kur yine çalışır: sunucu 6'yı reddedince `submitCreateRoom`
odayı 5 kişilik kurar (varsayılan 6 olduğu için bu olmasa her oda kurma reddedilirdi).

Ölçüm (`CPU=4` ile `test/alti.test.mjs` düzeni, emülatör; ölçülen iki cihazın işlemcisi 4 kat yavaş, ekran yoğunluğu 2;
40 ms gecikme; test makinesi 4 çekirdek; ilk çalıştırmalar):

| | 2 kişi | 2 kişi + odaya girmeyen 4 meşgul tarayıcı | 6 kişi |
|---|---|---|---|
| Kurucu: kare/sn, %95 kare | 55,8 · 33 ms | 49,5 · 33 ms | 38,2 · 50 ms |
| Konuk: kare/sn, %95 kare, saniyede durum | 57,3 · 17 ms · 10 | 52,9 · 33 ms · 9,8 | 39 · 50 ms · 9,3 |
| Biri hayalet olunca (kurucu · hayalet konuk) | 46,4 · 51,7 | 40,1 · 50,2 | 38,5 · 41,8 |
| WebSocket KB/sn, kurucu (gelen · giden) | 3,7 · 9,4 | — | 8,4 · 7,0 |
| WebSocket KB/sn, konuk (gelen · giden) | 11,1 · 1,5 | — | 13,4 · 1,4 |

Düşüşün bir kısmı test makinesinin altı tarayıcıyı birden çalıştırmasından (ortadaki sütun), kalanı ekranda dört karakter
daha çizilmesinden gelir: ayrı ölçümde `drawCharacter` saniyede 99 → 221 kez çağrıldı, `render`'ın JS süresi kare başına
1,8 → 3,1 ms oldu; oyuncu listesi dinleyicisi (`oyuncularDegisti`, saniyede 60 kez) yalnız 6,5 ms/sn tuttu. Ağ yükü
küçük: 6 kişilik bir saatlik oyunda bütün oyuncuların indirdiği toplam yaklaşık 0,27 GB (Blaze'de ayda ilk 10 GB ücretsiz;
emülatörde ölçüldü, üretim aynı protokolü kullanır, TLS ek yükü hariç).

4 katta altı tarayıcı test makinesinin 4 çekirdeğini paylaştığı için sonuç çalıştırmadan çalıştırmaya oynuyor (kurucu
26–41 kare/sn). Biri hayalet olunca düşüş görülen çalıştırmalarda, kimsenin ölmediği karşılaştırma çalıştırmasında da
aynı pencerede aynı düşüş ölçüldü (25,6 kare/sn): düşüş ölümden değil, makine yükünden ve artan hayalet sayısından. Test
bu yüzden `cevrimici.test.mjs` gibi 2 katta sınar: üç çalıştırmada kurucu 33–53, konuk 48–53 kare/sn, hayalet sıçraması yok.

Test: `cd hayalet-avcilari/firebase && npm run test:alti` (10 sınama: eski kurallarla oda 5 kişilik kurulur, Oda Kur'da
2–6 ve 6 seçili, altıncı oyuncu katılır, lobi 6/6, altısı aynı oyunda, kare hızı, hayalet sıçraması, ağ ölçümü, biri
hayalet olunca akış, sayfa hatası). Eski kodda eski kurallarla oda kurulamaz, düğmeler 2–5, oda 5 kişilik ve altıncı
oyuncu "Oda dolu" alır. Kural testine "2, 5, 6 kabul; 1, 7 ve '6' ret",
dil testine 6 kişilik lobi ve takım göstergesi (her dilde 390 ve 340 px) eklendi.

## 3.13.0: arkadaşlar

İstek: "Arkadaş ekleme olsun, arkadaşları oyuna davet etme olsun." Tasarım:
`docs/superpowers/specs/2026-10-23-hayalet-arkadaslar-design.md`; plan: `docs/superpowers/plans/2026-10-23-hayalet-arkadaslar.md`.
Mantık ve ekranlar `www/arkadaslar.js`'te; sunucu kodu yok, tutarlılığı Realtime Database kuralları sağlar.

- **Ekleme:** Arkadaşlar ekranındaki (ana menüde 🌐 Online Oyna'nın yanında rozetli 👫) 6 karakterli kodla (`#K7MP2Q`;
  oda kodu alfabesi, `crypto.getRandomValues`) ya da lobide oyuncunun yanındaki ➕ ile istek gider; karşı taraf
  ✓ Kabul, ✕ Reddet ya da 🚫 Engelle der. Karşı taraf beni önceden eklemişse istek yerine onunki kabul edilir. 🔄 yeni
  kod eskisini siler (eski kodla istek gelmez).
- **Davet:** lobide ve çevrimiçi oyunun ⏸ Menü'sünde 📨 Davet et. Davet edilen hangi ekranda olursa olsun üstteki
  şeritten Katıl der; tek kişilik oyun sürüyorsa onayla biter, kazançlar kasaya girer. Davet 5 dk geçerli, aynı
  arkadaşa 30 sn'de bir gönderilir; telefon bildirimi (push) yok, davet yalnız oyun açıkken gelir.
- **Çevrimiçi durum:** 🟢 menüde (`on`), 🎮 odada (`room`), ⚪ çevrimdışı (`off`: bağlantı kopunca `onDisconnect`
  ile, uygulama arka plandayken oyun yazar). Yalnız arkadaşlar görür; içinde ad, karakter, kostüm ve durum var, oda
  kodu yok.

Veri düzeni (yol yol kurallar: [`firebase/README.md`](firebase/README.md) › `friendCodes`, `users`, `presence`):

| Düğüm | İçerik | Okuyan |
|---|---|---|
| `friendCodes/{KOD}` | `{uid, name}` | Kodu bilen girişli kullanıcı, yalnız o kod; liste okunamaz |
| `users/{uid}` | `code`, `friends`, `requests`, `sent`, `invites`, `blocks` | Yalnız sahibi |
| `presence/{uid}` | `{name, charKey, costumeIdx, state, at}` | Sahibi ve arkadaş listesindekiler |

Kabul iki tarafın arkadaş kaydını tek çok yollu `update()` ile yazar; kural karşı tarafın isteğinin gerçekten var
olduğunu denetler (`root` yazımdan önceki veridir). Engel listesini sahibinden başkası okuyamaz ama kurallar okur:
engellenen istek ve davet gönderemez, ona yalnız "İstek gönderilemedi" denir. Davet yalnız arkadaştan ve davet edenin
oyuncusu olduğu odaya yazılır. Kuralların sayamadığını oyun sayar: en çok 50 arkadaş, gösterilen en yeni 30 istek ve
10 davet. Hesabı Sil önce başkalarındaki izleri (arkadaşların listesindeki kayıt, gönderilen istek ve davetler;
sunucudaki `users/{uid}` okunarak), sonra kendi düğümlerini, en son Firebase hesabını siler; çevrimdışıyken durur
("⚠ Bağlanılamadı, yeniden dene"), çünkü hesap gittikten sonra o kayıtları kimse silemez. Beni engelleyenin engel
listesindeki adım kalır: o kaydı yalnız sahibi yazar (yazabilen engeli de kaldırırdı); gizlilik ve hesap silme sayfaları
bunu söyler, e-postayla silinir. Arkadaşlık Firebase kimliğine bağlıdır: Google ile giriş yapan cihaz
değiştirince de arkadaşlarını bulur; girişsiz oyuncuya ekran Google girişini önerir. Kurallar konsolda yayınlanmadan
3.13.0 oyuncuya ulaşırsa Arkadaşlar ekranı ve davet penceresi "⚠ Arkadaşlar şu an kullanılamıyor" der, lobide ➕
çizilmez; oda, yedek ve skor etkilenmez.

Test: `cd hayalet-avcilari/firebase && npm test` (kural testinin "arkadaşlar" bölümü 9 sınama: kod, istek, kabul,
çıkar, engel, davet, çevrimiçi durum, hesap silme, şema; her işlem izinli ve izinsiz yoldan) ve `npm run test:arkadas`
(emülatörde Ayşe, Bora, Cem ile adsız ve kuralsız oyuncu; 28 sınama: veri katmanı, açılışta çevrimiçi durum,
Arkadaşlar ekranı, lobi, davet penceresi, davet şeridi, arka plan, ad değişikliği, hesap silme, kurallar yokken). Dil testine dolu arkadaş listesi,
davet penceresi, menü ve oyun üstünde davet şeridi eklendi (her dilde 390 ve 340 px). `cevrimici.test` ve `alti.test`
oyun başlamadan bütün oyuncuları karşılıklı arkadaş yapıp birbirinin çevrimiçi durumunu görmelerini bekler; kare hızı ve
ağ ölçümleri bu dinleyiciler açıkken alınır. Ölçüm (2 kat yavaş işlemci, 6 kişi): kurucu 51,7 kare/sn (%95 kare 33 ms),
konuk 48,1 (34 ms), biri hayaletken 47,4 ve 53,7; 3.12.2 aralığında.

Son incelemede (taze inceleyici, bütün dal) bulunan ve düzeltilenler; her biri önce kırmızı veren bir sınamayla:

- **Açılışta ⚪ kalma:** dinleyici adı ilk yüklemeye geri çağrıdan sonra giriyordu; arkadaş listesinin ilk anlık
  görüntüsünde `durumumuYaz` erken dönüyor, arkadaşı olan oyuncu uygulamayı açınca önceki oturumun `onDisconnect`'inden
  kalan ⚪ ile görünüyor ve davet edilemiyordu. Artık ad geri çağrıdan önce girer; sayfa yeniden açılınca arkadaş 🟢 görür.
- **Davet penceresi her konum yazımında çiziliyordu:** pencere açıkken oyuncu kaydındaki her alan değişimi (oyunda oyuncu
  başına saniyede 10 yazım) listeyi baştan kuruyordu. Artık yalnız biri gelip gidince çizilir (20 konum yazımında 20 → 0).
- **Hesap silme izleri eksik kalabiliyordu:** izler dinleyicinin o an yüklediğinden kuruluyordu (ilk yükleme gelmeden
  silinirse ya da istekler en yeni 30'la sınırlıyken arkadaşın listesinde ad kalıyordu). Artık sunucudaki kayıttan kurulur.
- **Gizlilik ve hesap silme metni:** gönderilen istek ve davetin alıcıya göründüğü, sizi engelleyenin listesinde adınızın
  kaldığı yazılmamıştı (sayfa "yalnız anonim kimlik kalır" diyordu); iki sayfa iki dilde düzeltildi. `firebase/README`'deki
  "buna karşı yeni kod var" da daraltıldı: yeni kod yalnız kodla gelen istekleri keser.

Ertelenen küçük bulgular (kullanıcıya sunuldu): Google'dan çıkışta eski kimliğin durumu bağlantı kapanana dek 🟢 kalır,
kimlik değişirken kurulum yarışı, tek taraflı kayıtta arkadaşın hep ⚪ görünmesi, karakter/kostüm değişince durumun
güncellenmemesi, ⏸ Menü'deki 📨'nin menü açıkken güncellenmemesi, test kapsamı (sağdan sola ad, ölü bağlantı).

Yayın sırası:
1. **Kurallar:** 24 Ekim 2026'da GitHub'dan yayınlandı (`firebase/yayin-istek.txt` › `yayinla`, koşu 40066828973;
   geri okunan kurallar depodakiyle aynı). Yayın arkadaş düğümlerini, tur sıralamasının `av` alanını, 3.12.2'nin
   `maxPlayers` 2–6 değişikliğini ve 3.12.0 dizinini birlikte getirdi ([`firebase/README.md` ›
   Yayınlama](firebase/README.md#yayınlama)).
2. **Gizlilik politikası ve hesap silme sayfası:** 24 Ekim 2026'da kullanıcının onayıyla `main`'e birleştirildi ve
   GitHub Pages'te yayında.
3. **Uygulama 3.13.0 (45):** CI derledi (koşu 40040731793); 24 Ekim 2026'da kullanıcının onayıyla Play'e gönderildi
   (koşu 40063254710).
4. **Play Console › Veri güvenliği:** "Kişiler" ve "Diğer işlemler" satırları 24 Ekim 2026'da API ile yazıldı
   (`play-istek.txt` › `veriguvenligi uygula`, koşu 40070106334; [`magaza/veri-guvenligi.csv`](magaza/veri-guvenligi.csv),
   yanıtlar [`magaza/aciklamalar.md`](magaza/aciklamalar.md) › Veri güvenliği formu ile aynı).

## 3.13.0: engeller

İstek: "Suların, duvarların, bütün engel objelerin şekilleri dikdörtgen. Daha güzel formlarda yapalım; duvarlar kale
gibi olabilir, hayaletlere uygun, ürkünç, çocuklara uygun objeler eklenebilir." İşaretli ekran görüntüsündeki dileğe
göre kenarlar eğri, yay ve daire biçimli. Tasarım: `docs/superpowers/specs/2026-10-23-hayalet-engeller-design.md`;
plan: `docs/superpowers/plans/2026-10-23-hayalet-engeller.md`.

- **Harita üretimi değişmedi:** engellerin yeri, boyutu ve yerleşimdeki çakışma denetimleri eskisi gibi dikdörtgenle.
  `buildWalls/buildWaters/buildHazards` sonunda `engelBicimleriniKur()` her engele dikdörtgenin içinde kalan bir
  **biçim** ekler: daire, elips ve yuvarlak köşeli kutu parçalarının birleşimi. Biçim ve bütün süsler tohumlu
  rastgeleyle (xorshift32; tohum bölüm, tür, sıra ve dikdörtgenden FNV-1a) çizilir: her cihazda aynı harita ve resim.
- **Kılık:** başka bir iç blokla kesişen blok duvardır (üst üste binenler tek kale bütünü olur); diğerleri sırayla
  duvar, 1. obje, 2. obje (`(i + bölüm) % 3`); dört kenar harita sınırıdır.
- **Çarpışma biçimi izler** (`engelCarpisir`): duvarda ön yüz dahil, objede biçimin 3 px, dikende 2,5 px büyütülmüşü,
  su ve lavda biçimin kendisi (kıyı yürünür). Açılan köşeden geçilir, mermi eğri duvara çarpar; `freeSpot` biçime
  değmeyen yer bulur.
- **Her tema kendi setiyle** (`www/engel-temalari.js`):
  Mor Şato (kale, mezarlık, balkabağı tarlası, hendek) · Yeşil Orman (kütük çit, ürkünç ağaçlar, mantar halkası,
  sazlıklı gölet) · Çöl (kum taşı harabe, kaktüs bahçesi, mumya lahdi, vaha) · Buz Mağarası (buz kalesi, kardan adam,
  buz kristalleri, buz kıyılı göl) · Volkan (bazalt kaya, ejderha yuvası, alev ruhlu kayalar, sıcak su) · Uzay (uzay
  istasyonu, göktaşı, düşmüş UFO, metal kıyılı havuz). Diken plakası ve lav bütün temalarda ortak. Su her temada mavi,
  kıyısı temaya göre.
- **Canlı katman:** dalga, lav ve üst hattından yükselen alevler, mum alevi, kovukta göz kırpma, ateş böceği, kristal
  parıltısı, buhar kabarcığı, gülen alev ruhu, yanıp sönen ışıklar, yıldız yansıması (`ENGEL_CANLI`).

Çizim (`www/engeller.js`): her engel ilk görüldüğünde kendi tuvaline bir kez çizilir (ölçek
`min(min(dpr, 2) × viewScale, 2)`; ekran dönünce ya da tablet boyunda yeniden), `render` tek `engelleriCiz(ctx)`
çağırır. Ölçek 2'de bütün engellerin resmi bölüm başına 5,3–8,4 MB (1–30. bölümler). İlk denemede kare hızı
%20 düştü; taranma ölçümünde neden her karedeki kırpma yolu (tek su 4 kat yavaş işlemcide ~11 ms) ve kesirli konuma
ölçekli basılan resimlerdi. Kırpma kaldırıldı (dalgalar ve lav çatlakları biçimin iç satır aralıklarına, kesişen
gölün ikinci geçişi hazır maskeli resimle, lav parlaması hazır gölge resmiyle); resimler telefonda piksele hizalı
1:1 basılıyor (~10 kat ucuz, bulanıklık yok). Sonuç (`cizim.test`, 4 kat yavaş işlemci, ekran yoğunluğu 2): kare
hızı eskisiyle aynı ya da daha iyi (aynı makinede sırayla: hayaletli sahne 44,8 → 47,7 kare/sn); yavaşlatmasız
ölçümde en kalabalık Uzay bölümünde tam kare 1,8–1,9 ms, engeller ~1,2 ms.

Onaylı taslaktan gelen bir hata düzeltildi: `kenarNoktalari` biçimin dışına kaydırılmış kenarda (b ≥ 2) hiç nokta
döndürmüyordu; sazlık göletin kamışları, lav kıyısının taşları ve vaha palmiyeleri o yüzden çizilmiyordu. Kapsama
kuralı (çarpışma alanının içi boyalı, biçimin kıyı/kenar payıyla birlikte dışı saydam) için ağaç, kaktüs, lahit,
kardan adam ve kristaller yamadaki boşluğa göre boylanır ve yamanın 8 px ötesinde kırpılır; ağaçlar taslaktakinden
biraz kısa.

Test: `test/engel-bicim.test.mjs` (17 sınama: biçim dikdörtgende, çarpışma biçimi izler, kılık kuralı, iki sayfada
aynı biçim ve aynı resim, `freeSpot`, 6 tema, kapsama, ekran dönmesi ve tablet ölçeği, bölüm geçişi; son incelemeden
kayarak yürüme, gerçek uzaklık, önbellek ısınması ve ölçek değişince yeniden ısınma, mezar taşı oyması; sayfa hatası;
`--ekran <klasör>` ile her tema için katalog ve TR 390 / AR 340 px oyun içi görüntüler). Kapsama ayrıca son hâliyle
bir kerelik geniş taramayla 6 tema × 40 tohumda (7 088 resim, taşma yok) denetlendi. `engel.test`, `cizim.test`,
`dil.test` değişmeden geçer; emülatörde `cevrimici.test` 17/17, `alti.test` 11/11 (6 kişi, 2 kat yavaş işlemci:
kurucu 48,2, konuk 46,3 kare/sn; 3.12.2 ölçümleri 33–53 ve 48–53).

Son incelemede (taze inceleyici, bütün dal) bulunan ve düzeltilenler; her biri önce kırmızı veren bir sınamayla:

- **Eğri engele takılma:** hareket eksen eksen denendiği için oyuncu eğri kıyıda ve sınırın mazgal başlarında
  duruyordu (sınıra hafifçe bastırarak koşarken serbest yürüyüşün %6–11'i). Artık engele değen adım yüzey boyunca kayar
  (`kayarakYuru`: hedef, uzaklık alanının eğimi yönünde batma kadar dışarı itilir; adım uzamaz, olmazsa eski eksen
  eksen deneme). Sınırda %96–99, gölde %93–100; 1–6. bölümlerin engellerine 4 096 açılı yaklaşımda takılma %43,3 →
  %2,4 (eski dikdörtgen engellerde %23,1). Bot da aynı yardımcıyla yürür, göle takılıp ışınlanmaz.
- **Görünmez duvar:** elipsin işaretli uzaklığı `(k − 1) × min(rx, ry)` uzun eksende yarıya iniyordu; oyuncu
  yarıçapında (22 px) suya ve kayaya gerçekte 21 px uzaktayken çarpıyordu. Eğimle bölünmüş yaklaşım `k(k − 1) / |∇k|`
  ile 1–12. bölümlerin 98 elipsli engelinde en çok 2,3 px, içeri girme yok. Kıyı süsleri biraz yer değiştirdiği için geniş
  kapsama taraması yinelendi (7 088 resim, taşma yok).
- **İlk çizim sıçraması:** engel resmi ilk görüldüğü karede çiziliyordu; 4 kat yavaş işlemcide (telefon ölçeği)
  haritada gezinirken 2–4 kare 100–233 ms sürüyordu. Artık bölüm başından itibaren her karede, kameraya en yakından
  başlayarak hazırlanır (en az bir engel, sonra karenin engel işi 6 ms'yi bulana kadar). Isınmadan sonra gezinmede en
  uzun kare 33 ms (dikdörtgen sürümle aynı); bedeli bölüm başındaki ilk saniye (60 karede ortalama 17 → 22 ms).
- **Mezar taşında hilal:** taslaktaki hilal oyma spec §3.8'e (dinî sembol yok) aykırıydı; yerine küçük yarasa.

Ertelenen küçük bulgular (kullanıcıya sunuldu): sınır şeridinde çarpışma parça sayısı, göz kırpmada `lineCap`
sızıntısı, kesişen göllerde dalga dikişi, kenar süslerinin paydan taşıp düz kesilmesi (lavın sağı), tuval oluşturulamayınca
geri çekilme, tura etiketsiz `av`, son ölen oyuncuda cihazların ayrışabileceği dar pencere, bir hayaletin iki oyuncuya
sayılabilmesi (3.12.0'dan beri), kural yokken konsol günlüğü, kullanılmayan tema alanları.

## 3.13.0: tur sıralaması ve kupa

Bildirim: "Multiplayer'da herkese 1. sıra dedi; herkesin kendi hayalet avına göre sıraya koysun, birinciye kupa
versin." Neden: tur sonu ekranı yerel Şampiyonlar listesindeki sırayı yazıyordu (`addLeaderboardEntry`); liste aynı adı
tek kayıtta tuttuğu için çoğu cihazda sıra 0 çıkıyor, herkese "🥇 1. SIRA! Şampiyonsun!" yazıyordu.

- Her oyuncu kendi yakaladığı hayalet sayısını (`game.totalCaught`, son vuruşu yapan sayar) oda kaydına `av` olarak
  yazar: değişince, en çok 400 ms'de bir, konum yazımından ayrı (kural reddederse konum eşitlemesi bozulmaz).
- Tur sonu ekranında odanın sıralaması: ad, hayalet sayısı, 🥇🥈🥉 ve 4.–6.; eşitlikte sıra paylaşılır (1, 1, 3) ve
  kimliğe göre dizilir. Tur herkes hayalet olduktan 2,5 sn sonra bittiği için sayılar o an oturmuştur ve cihazlar aynı
  listeyi görür; son ölen oyuncunun sayısı uçan mermiyle o 2,5 sn'nin sonunda değişirse cihazlar ayrışabilir (son
  incelemenin ertelenen küçük bulgusu). Sayısı gelmeyen oyuncu (eski sürüm) sona "?" ile yazılır, sıralamaya girmez;
  sayısı bilinen tek oyuncu kalırsa sıra yazısı da madalya da gösterilmez (yalnız sayılar).
- Kupa: birinci (berabereyse hepsi) `save.kupa`'ya +1 alır; en az 2 sayılı oyuncu ve en az 1 hayalet şartıyla (tek
  başına oda kurup kupa toplanamaz). Kupa sayısı kayıtla birlikte yedeğe girer, ana menüde 💰💎💚'nin yanında 🏆 ile
  görünür. Tek kişilik oyunun sonuç ekranı değişmedi; çevrimiçi skor yine Şampiyonlar listesine eklenir.
- Kural: `players/$uid/av` 0–100000 arası sayı. Konsolda yayınlanmadan 3.13.0 oyuncuya ulaşırsa yazım reddedilir,
  sıralamada başkalarının sayısı "?" görünür ve kupa verilmez; oyun etkilenmez.

Test: `test/siralama.test.mjs` (9 sınama: sıralama ve eşitlik, kupa kuralı, birinci/ikinci/berabere/4. sıra ekranı,
kupanın kaydı ve menüde görünmesi, tek kişilik oyun değişmez, sayısı bilinen tek oyuncuda madalya yok, ad HTML olarak
işlenmez); `cevrimici.test.mjs`'e üç
oyunculu turda her cihazda aynı sıra ve kupa yalnız birinciye, `av` kuralı (metin, eksi ve 100001 ret; 9 kabul) ve iki
kişide berabere birinci eklendi; dil testinde 6 kişilik tur sonu (her dilde 390 ve 340 px).

## 3.13.1: reklam içerik sınırı

Bildirim (24 Ekim 2026, ekran görüntüsüyle): oyun bitti ekranındaki geçiş reklamında müstehcen görselli bir yapay zekâ
sohbet uygulaması tanıtılıyordu — "Bu reklam çıkmasın." Neden: `reklamBaslat()` AdMob'u seçeneksiz başlatıyordu; uygulama
reklam içerik derecesine hiçbir sınır koymuyordu.

- `initialize({ maxAdContentRating: "General" })`: Google'ın derecelendirmesinde yalnız **G** (genel izleyici: aileler ve
  çocuklar dahil herkes) reklamlar istenir. **PG** (ebeveyn rehberliği, ör. çizgi film şiddeti), **T** (genç: sosyal ağlar,
  korkutucu görüntü…) ve **MA** (yetişkin: cinsel içerik, kumar, alkol, silah) dereceli reklamlar gelmez. Eklenti
  (`@capacitor-community/admob` 8.2.1, `AdMob.java`) dereceyi `MobileAds.initialize`'dan önce `RequestConfiguration`'a
  yazar; geçiş ve ödüllü reklam istekleri initialize'dan sonra gelir. Eklenti yalnız tam `"General"` yazımını tanır,
  başka yazım hata vermeden "belirtilmedi"ye düşer.
- Bedeli: uygun reklam azalır, doluluk ve gelir düşebilir. Ödüllü reklam yüklenemezse "🎬 Reklam izle" düğmesi görünmez
  (önceden de böyleydi). Doluluk çok düşerse bir üst basamak `"ParentalGuidance"` (PG) olur.
- Çocuklara yönelik etiket (`tagForChildDirectedTreatment`) konmadı: Play'de hedef kitle 13 ve üzeri, oyun "çocuklara
  hitap ediyor" diye beyan edilmedi; etiket bu beyanla çelişir.
- Uygulama ayarı yalnız 3.13.1'i kuran cihazlarda geçerlidir. Eski sürümlere de hemen uygulanan ayar AdMob konsolundadır
  (Engelleme denetimleri: en yüksek reklam içerik derecesi G, hassas kategoriler, belli bir uygulamanın ya da tek bir
  reklamın engellenmesi); hesaba girişle yapılır, AdMob API'si engelleme ayarlarını yönetmez.

Test: `test/reklam.test.mjs` (sahte AdMob eklentisi, 5 sınama: initialize bir kez, derece `"General"`, reklam istekleri
initialize'dan sonra, geçiş ve ödüllü reklam yine yüklenir, sayfa hatası yok); düzeltmeden önce derece sınaması düştü.
Sürüm notu: 3.13.0 incelemedeyken gönderilebileceği için 3.13.0'ın satırlarını da taşır; mağaza notu İspanyolcada 500'ü
aşmasın diye 👥 (3.12.2) satırı çıktı (tr 450, en 453, es 490, zh 179, hi 454, ar 404).

## 3.15.1: ayarlardan dönüş

Kullanıcı bildirimi (29 Ekim 2026): *"Ayarlara girip çıktığında oyun duruyor. İkinci defa ayarlara girip çıkman
gerekiyor."* Duraklatınca iki ekran açıktır: oyun ekranı ve üstünde ⏸ menüsü. `openSoundSettings` dönülecek ekran olarak
yalnız ilk açık ekranı (oyun ekranı) hatırlıyordu; "✓ TAMAM"da ⏸ menüsü kayboluyor, `game.paused` açık kalıyor, "▶ Devam"
görünmüyordu (çevrimiçinde `game.menude` açık kalıp oyuncu yürüyemiyordu). Artık açılırken açık olan bütün ekranlar
hatırlanır, kapanınca hepsine dönülür. Sınama `test/ayarlar.test.mjs` (düzeltmeden önce 4 sınama kırmızıydı): ⏸ → Ses
Ayarları → TAMAM → ⏸ menüsü görünür → bir kez Devam → oyun akar; art arda iki kez; ana menüden açılınca ana menüye dönüş.
Sürüm notuna "🛠️ Ayarlardan dönünce oyun artık durmuyor." satırı eklendi (3.15.0'ın satırlarıyla; en uzun es 491/500).

## 3D görünümlü karakterler (hazırlık, 23 Kasım 2026)

Kullanıcının isteği: *"Yerel oturumu kullanarak ChatGPT ile karakterleri mevcut görünümlerinden esinlenerek tamamen baştan
oluşturt, 3D olsun oyun, animasyonlu bir duruşları olsun, hareketleri, atışları animasyonlu olsun, kodlama için sadece
Evren kullan."* Seçim: 3D görünümlü (2.5D; ChatGPT 3D model üretemez). İstemler `gorsel/CHATGPT-ISTEMI-3D.md`
(D01–D06 tasarım, A01–A34 kostüm animasyonları, W1–W3 silahlar), paftalar `gorsel/ham3d/`. Altyapı kodu Evren'e
(opencode, GLM 5.3) yazdırıldı, Claude inceledi ve test etti: `gorsel_kes.py` (karakterler3d, silahlar3d),
`gorsel.js` (karakter3dKare: atış 8/7, yürüyüş 1-4, nefes 5-6; karakter3dCiz, silah3dCiz, namluAlevi), `game.js`
(drawCharacter, drawCharWeapon, drawGunShape, drawGunInHand kancaları), `test/gorsel3d.test.mjs` (13 sınama). Paftalar
gelene kadar oyun KS karakterleriyle çalışır.
*(MSH5, 4 Aralık 2026: bu yol kaldırıldı. Avcılar yalnız Meshy modelidir; karakter3dKare/karakter3dCiz, kod çizimi, ChatGPT karakter kareleri ve kodla silah çizimi yok; 3D çizilmezse durağan Meshy karesi: `araclar/meshy_kare.mjs`, `test/msh5.test.mjs`.)*
**Tamamlandı (23 Kasım 2026, 3.19.0):** yerel Claude 43 paftanın hepsini üretti (D01–D06 kullanıcı onaylı, A01–A34,
W1–W3) ve kareleri Evren'le bağladı (272 karakter karesi, 16 silah; görseller toplam 7,1 MB). Kareler yandan, sağa
dönük çizildiği için karakter ve silahı sola bakarken birlikte yatay aynalanır (Evren): ateşte hedefe, yoksa yürüdüğü
yöne bakar, dururken son yönde kalır (`game.player.bakisSol`; çevrimiçi oyuncular için yerel hesap, ağ biçimi aynı).
`test/gorsel3d.test.mjs` 18 sınama. Mağaza görselleri 7 dilde yeni karakterlerle yeniden üretildi.

## 3.18.0: animasyonlar

Kullanıcının isteği (22 Kasım 2026): *"Devam eden işi bozmadan animasyonlar ekleyebilirsin; GPT'de oluşturup statik
olmak zorunda değil, kendin önerilerde de bulunabilirsin."* İki katman:

1. **Kod animasyonları (bu sürüm, `www/anim.js`).** Yalnız görüntü: hayaletin konumu, canı, yarıçapı, oyun kuralları ve
   çevrimiçi eşitleme değişmez; hayalet nesnesine yalnız `__` önekli görsel alanlar eklenir.
   - Hayalet: yerinde süzülme (±2,5 px, her hayalet kendi ritminde), alt kenarda dalga, hafif nefes; 2,6–5,2 sn arayla
     göz kırpma; doğarken küçükten büyüyerek belirme ve altında mor girdap; vurulunca 0,16 sn beyaz parlama ve basılma
     (hangi silah, hangi oyuncu olursa olsun; kasırgada en çok 220 ms'de bir).
   - Ölüm: solan iz uzayıp incelir, çevresine duman topakları ve parıltılar dağılır ("puf").
   - Atıcı hayalet ve boss: atıştan 0,45 sn önce ağzın önünde büyüyen küre (atış zamanını bilen cihazda).
   - Boss: yukarıdan iner, yere değince kırmızı dalga; taç hafifçe sallanır.
   - Para döner (arka yüzde simge yok), elmas ve zümrüt parıldar; toplayınca renkli halka ve yıldızlar.
   - Avcı dururken çok hafif nefes alır (ayak hizası sabit).
   - **Kasırga yenilendi** (kullanıcı: *"tornado efekti çok güzel olsun, hayaletleri savura savura yok etsin veya
     hasar versin"*): oyuncunun çevresinde iki hortum döner, yerde rüzgâr halkası, havada yaprak ve toz uçuşur.
     130 px içindeki hayalet (boss hariç) içine çekilir, 58–92 px yarıçapta oyuncunun çevresinde takla atarak döner,
     saniyede 3 can kaybeder, temas hasarı veremez ve ateş edemez; ölünce dönerek dışarı savrulur. Boss yakalanmaz,
     yerinde saniyede 8 can kaybeder. Kasırga bitince hayalet kaldığı yerden kovalar. Yörünge yalnız host ve tek
     kişilik oyunda konumu değiştirir (çevrimiçi duruma yazılmaz); istemcide hasar host'a gider, dönme yerel çizilir.
     Mağaza açıklaması: "8 sn kasırga: yakındaki hayaletleri içine çeker, döndürür, savurur." `test/kasirga.test.mjs`
     (11 sınama).
   - "Hareketi azalt" tercihinde süzülme, dalga, düşüş, dönme ve nefes yok; parlama ve göz kırpma kalır.
2. **ChatGPT görselleri (bu sürüm, `www/gorsel.js`).** `araclar/gorsel_kes.py` gelen paftaları (`gorsel/ham/`) 3×2
   düzene göre keser, soluk pikselleri (alfa < 40) siler, kırpar, en çok 96–256 px'e küçültür, WebP'ye çevirir
   (`www/gorsel/*.webp`, liste `www/gorsel/liste.js`; 27 görsel, ~160 KB). Atıcı hayaletin yanındaki küre silinir (sol
   yarı aynalanır; mermiyi oyun çizer). Her çizim işlevi önce resmi dener, yoksa bugünkü kod çizimi: hayaletler (normal,
   atıcı, mini, boss; can kademesi ve donma rengi resmin rengi değiştirilerek, vurulma parlaması beyaz siluetle; Dünya
   Turu bossu kostümüyle kod çizimi), para, elmas, zümrüt, kalp, güç yıldızı, beş silah, kedi/köpek/kuş, yarasa, fırtına
   bulutu, çalı ve silah çubuğu ile dükkândaki eşya simgeleri. Karakterler bağlı değil: K paftalarında silah ele gömülü;
   oyunda silahı kod çizer. **Karakterler (KS1–KS6, elleri boş):** `kar-<anahtar>-<kostüm>`; resim aynı karakterin
   kod çiziminin boyunda ve ayak hizasında çizilir (`karakterKodKutusu`: kod çizimi bir kez görünmez tuvale çizilip
   dikey kapsamı ölçülür), silahı kod çizer (envanter silahı, karakterin silahı; Kenit'te bıçak). Yürürken bacak bölümü
   (alttan yukarı dolu genişliğin %30 arttığı satıra kadar) eksenden ikiye ayrılıp sırayla kaldırılır; Kenit'in cüppesi
   tek parça. Bot kod çiziminde.
   **Kare kare animasyonlar (N01–N13):** `an-<ad>-<n>`; bir animasyonun kareleri aynı birleşik kutudan kesilir, ilk
   karenin dolu alanı gövde kutusu olarak `ANIM_GOVDE`'ye yazılır (`animGovdeCiz` gövdeyi oyun kutusuna oturtur, küre,
   ses halkası, duman gibi efektler dışa taşar). Bağlananlar: normal hayalet süzülme döngüsü (can kademesi rengiyle),
   ölüm "puf"u (boss için yenilgi; Dünya Turu bossu kodla), atıcının saldırısı (şarja göre), boss bekleme ve kükreme,
   para dönmesi, elmas ve zümrüt parıltısı, vuruş kıvılcımı, bomba patlaması, buz patlaması, kasırga hortumu, kedi ve
   köpek yürüyüşü, kuş ve yarasa kanadı, timsah (dalga, gözler, baş, kapma, batış; sola atılan aynalanır), kalp ve
   güç yıldızı toplama. Bir animasyonun bütün kareleri yüklenmeden kullanılmaz; yoksa kod animasyonu (anim.js).
   **Tema dokuları (T1–T6):** paftanın zemin ve su hücresi kenar çizgisi kırpılıp dikişsiz yapılır (yarım kaydırılmış
   kopya kenarlarda, asıl resim ortada, aradaki bant yumuşak geçişle) ve 512 px WebP olur (`tema<n>-zemin`, `tema<n>-su`;
   oyunda 256 birimlik döşeme). Zemin: Dünya Turu zemini gibi desen ekranın piksel ölçeğinde bir kez hazırlanır, piksele
   hizalı döşenir ve yalnız ekrandaki alan boyanır (her karede yeniden ölçeklenen desen 4× yavaş işlemcide kare hızını
   30'un altına düşürüyordu); karartma (%24) dokuya gömülü. Su: `suTabani` engelin teması için dokuyu kullanır, doku
   sonradan yüklenirse su önbelleği yeniden çizilir. Gelmeyen temada eski düz renk, ızgara ve mavi su. Volkan'ın su
   hücresi lav olarak çizildiği için kullanılmaz (Volkan'da lav ayrı, can yakan tuzak; su lav gibi görünmesin). Duvarlar ve
   objeler kod çizimiyle kalır (çarpışma biçimine oturan, derinlikli çizimler).
   **Dünya Turu bossları (U01–U26):** her paftanın 3. ve 6. hücresi ülkenin kıyafetli bossu (`boss-<KOD>`; hangi
   hücrenin hangi ülke olduğu `CHATGPT-ISTEMI.md`'den okunur). O ülkenin resmi varsa boss resimden, yoksa bugünkü
   kıyafet kod çizimi. Ülke objeleri bağlanmaz (engel; çarpışma biçimi kod çizimine göre). 51 ülkenin hepsi resimli.
   **Menü arka planı (A1):** ay ışığında şato; ana menü ve açılış ekranında (`menu-arka.webp`, 768 px, ~20 KB). Resim
   yüklenemezse eski renk geçişleri görünür.
   **Uygulama simgesi (I1):** kullanıcının kararıyla ("geç", 22 Kasım 2026) yeni simge: `araclar/simge_uret.py`
   Android simgelerini (kare, yuvarlak, uyarlanabilir katmanlar), açılış resimlerini, web simgelerini ve Play mağaza
   simgesini (`magaza/play/simge-512.png`) üretir. Mağaza simgesi Play'e sürümle birlikte, "gönder" onayıyla gider. Timsah, köprü ve oyuncu ruhu
   kendi kod animasyonlarıyla kalır (kare kare paftaları gelince). `test/gorsel.test.mjs` (29 sınama: liste ve disk aynı,
   boyutlar, her işlev resimle ve resimsiz, renk kademesi, eşya simgeleri, kare süresi).
3. **ChatGPT kare kare animasyonları (sonra).** `gorsel/CHATGPT-ISTEMI.md` → "Animasyon paftaları" (N01–N13): hayalet
   süzülme ve yok olma, atıcı saldırısı, boss bekleme/kükreme/yenilgi, para dönmesi, mücevher parıltısı, vuruş ve bomba
   patlaması, buz ve kasırga, pet yürüyüşü, kanat çırpma, timsah, toplama patlamaları. Asıl 45 paftadan sonra üretilir;
   gelen animasyon buradaki kod animasyonunun yerini alır, gelmeyenin yerine kod animasyonu çalışır. Karakterlere kare
   kare çizim istenmez (özgün tasarım): yürüyüş onaylı resmin bacakları ayrılarak kodla yapılır.

Sınama: `node hayalet-avcilari/test/anim.test.mjs` (16 sınama: doğuş, süzülme genliği, vurulma, göz kırpma sıklığı,
solan iz, şarj, boss inişi ve tek dalga, para dönmesi, toplama halkası ve liste tavanı, nefes, oyun ekranı, yalnız görsel
alanlar, 40 hayalet + 20 parada kare süresi < 12 ms, oyun durumu değişmez, hareketi azalt). `ulke-cizim.test.mjs`'teki
boss renk sınaması inişi bitmiş boss ile yapılır; `sampiyon.test.mjs` yumuşak kaydırmayı en çok 4 sn bekler (yavaş
makinede 800 ms yetmiyordu; animasyonla ilgisi yok).

## 3.17.0: yarasalar ve fırtına bulutu

Kullanıcının isteği (4 Kasım 2026): *"Oyuna mantıklı bir şeyler ekleyelim. Güncellemenin bir bahanesi olsun. Yani eğlence
amaçlı bir şeyler ekleyelim. Mesela yarasalar uçuşsun ormanda. Arada şimşek çakan bulutlar gezinsin. Bosun üzerinde."*
Yeni dosya `www/hava.js`; yalnız görsel ve ses, oyunu değiştirmez.
- **Yarasalar:** Yeşil Orman bölümlerinde 6–12 sn'de bir 5–9 yarasalık sürü, görüşün bir yanından öbürüne dalgalanarak
  uçar (kanat çırpar, kırmızı gözler). Çıkarken kısa cıvıltı.
- **Fırtına bulutu:** Uzay dışındaki bölümlerde ve Dünya Turu'nda 22–38 sn'de bir görüşte süzülür, 2,6–5,5 sn'de bir
  şimşek çakar. Şimşek dallı çizgi, hafif ekran parlaması (en çok %16) ve gecikmeli gök gürültüsüdür (`audio.noise`).
- **Boss gelince:** bulut hemen çıkar, boss'un tepesine yerleşir ve onu izler. 1,6–3,2 sn'de bir şimşek boss'un
  çevresine iner. Boss yenilince bulut çekip gider.
- "Hareketi azalt" tercihinde ekran parlaması yok. Çevrimiçinde her cihaz kendi gökyüzünü çizer; boss herkeste aynı
  yerde olduğu için bulut da aynı yerde.
- **Çevrimiçinde reklam:** kullanıcı sordu: *"Online oyunda reklam çıkmaması gerek… İnsanlar reklam çıktı diye sıkıntı
  yaşamasın."* Kendiliğinden çıkan geçiş reklamı çevrimiçinde zaten yoktu (`gecisUygunMu`). Sunulan üç seçenekten
  kullanıcı **B**'yi seçti: çevrimiçi turun sonuç ekranında ödüllü düğmeler (+10 💚, 2× 💰) gizlenir, basılsa da reklam
  açılmaz (`reklam.cevrimiciSonuc`). Böylece reklam izleyen biri yeni turu kaçırmaz, arkadaşları beklemez. Çevrimiçi
  Dünya Turu'nda "Reklam izle, diril" kalır: oyuncu zaten ölü, izleyici konumunda. `test/reklam.test.mjs` 30 sınama.
- Sürüm notu: 🦇 satırı başa; 3.15.0'dan beri yayında olan 🌉 ve 🌿 satırları 500 sınırı için çıktı.
- Sınama `test/hava.test.mjs` (10): orman / şato / uzay, boss'un tepesi ve izleme, şimşek sıklığı ve yeri, boss sonrası,
  zarar yok, çizim, hareketi azalt.

## 3.16.2: reklam geliri

Kullanıcı AdMob'da son 7 günün düşük olduğunu gösterdi (80 istek, 5 gösterim, ₺0,72). Neden: az oyuncu ve 3.14.0'dan
beri bilerek seyrek geçiş reklamı. Sunulan dört seçenekten kullanıcı *"2 ve 3"* dedi:
- **2 — "🎬 Reklam izle: 2× 💰"** (oyun bitti ekranı, `btn-reklam-ikikat`, `odulluIzle('para')`). Sonuna kadar izleyene
  o oyunda kazanılan para (bölüm bonusu dahil) bir kez daha verilir; ekrandaki "Kazanılan para" iki katına çıkar.
  - Oyun başına bir kez. Zümrüt düğmesi ayrı durur; aynı yüklü ödüllü reklamı paylaşırlar, biri izlenince öteki reklam
    yeniden yüklenince çıkar.
  - Para kazanılmayan oyunda düğme yok. Yarıda kapatılan reklam ödül vermez.
- **3 — geçiş reklamı biraz daha sık:** yeni oyuncuya ilk 5 oyun → 3; iki reklam arası 6 dk → 4 dk oyun süresi. Öteki
  kurallar aynı: yalnız tek kişilik oyun sonunda, en az 45 sn'lik oyun, ilk 10 dk yok, saatte en çok 4, rekor ve tur
  bitişinde yok.
- Sürüm notunda 🎬 satırı reklamla devamı ve 2× parayı birlikte söyler (500 sınırı; en uzun es 497/500).
- Sınama `test/reklam.test.mjs` (28): sıklık sınırları yeni değerlerle; 2× düğmesi, yarıda kapatma, tam izleme, oyun başına
  bir kez, parasız oyun.

## 3.16.1: ilk 500 şampiyon

Kullanıcının isteği (4 Kasım 2026): *"Şampiyon listesi ilk 500 göstersin."*
- `LEADERBOARD_MAX` 10 → 500 (çevrimiçi ve bu cihazdaki liste).
- **Çevrimiçi sorgu değişti.** Eskiden son 200 kayıt tarihe göre alınıp içinden ilk 10 seçiliyordu. Bu yüzden eski
  yüksek skorlar listeye giremiyordu ve aynı isimden en son kayıt kalıyordu. Artık Firestore'dan skora göre azalan
  (eşitlikte belge adına göre) sayfa sayfa okunur; her isimden en yüksek skor kalır.
  - Sayfa 300 belge, en çok 6 sayfa (1800 okuma); 500 farklı avcıya ulaşınca ya da kayıt bitince durur.
  - 4 Kasım'da 226 kayıt vardı, yani bir açılış 1 sayfa okuyor. Firestore'un otomatik tek alan dizini yetiyor; imleçli
    sayfalama canlı veritabanında denendi.
  - Ara sayfada hata olursa o ana kadar bulunanlar gösterilir.
- Kendi satırı ilk 10'da değilse listenin başında "📍 Senin sıran: N" düğmesi çıkar, dokununca satırına kaydırır.
- Liste yüklenirken "📱 Bu Cihaz" seçilirse geç gelen çevrimiçi yanıt artık yerel listenin üstüne yazmaz
  (`sampiyonIstegi`).
- Sürüm notunda 🎨 satırı "Yeni görünüm ve 🏆 ilk 500 şampiyon listesi" oldu (500 sınırı; en uzun es 496/500).
- Sınama `test/sampiyon.test.mjs` (9): sahte Firestore'da 700 avcı × 2 kayıt; sıralama, tekilleştirme, imleç, 500 satır,
  "Senin sıran", sekme yarışı, yerel liste 500.

## 3.16.0: yeni arayüz

Kullanıcının isteği (3 Kasım 2026): *"Oyun arayüzünü, kontrolleri, tuşları, tüm arayüzü daha profesyonel hale getir, çok
gelişigüzel; hemen de yayına al sormadan."* Oyunun kendisi (çizim, kurallar) değişmedi; yalnız arayüz katmanı.
- **Tasarım belirteçleri** (`style.css` başı, `:root`): zemin, yüzey, çizgi, metin, altın, mor, yeşil renkleri; köşe ve
  gölge. Bütün ekranlar aynı değerleri kullanır.
- **Yazı tipleri** `www/fonts/` (SIL OFL 1.1, lisans dosyaları yanında; GENEL-KONULAR/Takasla'daki kopyalar): başlık ve
  düğmede Baloo 2, metinde Nunito, Arapçada Baloo Bhaijaan 2; Hintçe ve Çince sistem yazı tipi. Oyun içi ad etiketleri
  de Nunito. Toplam 174 KB.
- **Düğmeler:** tek yükseklik ölçeği (48 / 58 px), ortalı simge ve yazı. Birincil mor, ana eylem yeşil, ikincil cam
  (`.btn-geri`: Geri, Ses Ayarları, Menüye Dön, Oyunu bitir, Odadan Ayrıl). Pencerelerde ve alt ekranlarda alt alta,
  eşit genişlikte. Ana menüde kısayollar iki eşit sütun; yatay telefonda menü iki sütun (solda avcı, sağda düğmeler) ve
  kaymadan sığar.
- **Oyun içi:** göstergeler aynı yükseklikte hap, çentik ve yuvarlak köşelerden içeride (`env(safe-area-inset-*)`).
  Duraklat düğmesi çizilmiş simge. Joystick halka, iç çember ve yön çentikleri; dokununca altın renge döner (`.aktif`).
  Cephane ve 🎒 düğmeleri cam kare, sayaç altın rozet.
- **Arka plan:** kayan emoji deseni yerine durağan seyrek yıldızlar. Başlık düz altın, gölgeli (emojiler boyanmaz).
- **Bildirim (toast):** sol üst göstergelerin altında. Ekran ya da duraklat açılınca kapanır (`eskiToastuKapat`);
  eskiden "Bot seninle savaşıyor" yazısı duraklat ve ayar pencerelerinin üstünde kalıyordu.
- **Mağaza sekmeleri** tek kutuda; sığmazsa satırlar eşit genişlikte dolar.
- **Sürüm notu:** "🎨 Yeni görünüm…" satırı başa; 500 karakter sınırı için 🛠️ (ayarlardan dönüş) satırı çıktı (en uzun
  es 495/500).
- Sınama `test/arayuz.test.mjs` (9): yazı tipleri, menü düzeni, bildirim, joystick, duraklat düğmesi ve penceresi, yatay
  menü (tr 844×390, ar 740×360). `test/dil.test.mjs` bütün ekranlarda taşma ve çeviri denetimini sürdürür. Çizim hızı
  (`cizim.test.mjs`) eski ve yeni arayüzde aynı ölçüldü.

## 3.15.1: petlerin canı

Kullanıcının istekleri (2 Kasım 2026): *"Hayaletler petlere de vursun, köpeklerin 5 canı olsun."*, ardından *"Bütün
petlerin 5 canı olsun."*
- Her petin 5 canı var (`PETLER.<tür>.can`; mağaza kartında ❤️ ile yazar).
- Hayalete değince ve düşman mermisi çarpınca 1 can gider, boss 2. Sonra 1,2 sn dokunulmaz (`PET_KORUMA`), yanıp söner.
  Köpeğin sersemlettiği hayalet ısırmaz. Canı eksik petin başında kalpler görünür.
- Can bitince pet bayılır: görünmez, saldırmaz, 15 sn sonra (`PET_DIRILME`) oyuncunun yanında tam canla döner. Her
  bölümde tam canla başlar.
- Çevrimiçinde petin canı kendi cihazında sayılır; istemcide pete çarpan mermi kurucuya `mermi` olayıyla bildirilir.
  Bayılan pet odaya `pet: ""` yazılır, ötekiler onu görmez.
- Sürüm notunda pet satırı: "Hayaletler de onlara vurur; her petin 5 canı var." (es'de köprü satırı kısaldı, 479/500).
- Sınama `test/pet.test.mjs` (26 sınama; 8'i yeni).

## 3.15.0: çalı, hayaletin doğduğu yer, çevrimiçi

Kullanıcının istekleri (28 Ekim 2026): *"Saklanma yeri"* (seçenekler sunuldu, "Çalı" seçildi), *"Hayaletler üzerimize
doğuyor bir anda can gidiyor, hayalet belli bir mesafede doğabilsin"*, *"Timsahlar boşa da ısırık atsın"* ("isteğe
bağlı" = rastgele), *"Online oyunda da çalışsın"* (petler görünsün, saklanma yeri, reklamla devam, timsah ve köprü ortak).

- **Çalı** (`www/cali.js`, `test/cali.test.mjs`): her bölümde 3 çalı, yerleri bölüm tohumundan; duvar, su, lav, köprü ve
  başka çalıya değmez. İçine giren saklanır ("🌿 Saklandın!"): hayaletler onu kovalamaz, değse de mermisi çarpsa da can
  gitmez (görünmez gücüyle aynı yol), o da ateş etmez. En çok 5 sn; sonra 8 sn çalılar saklamaz. Erken çıkan saklandığı
  sürenin oranında bekler (1 sn → 1,6 sn): girip çıkarak sınırsız saklanılmaz. Çalıda yalnız gözleri ve kalan süre
  halkası görünür.
- **Hayaletin doğduğu yer** (`spawnGhost`, `HAYALET_DOGUM_UZAKLIK`): kenarda 16 yer denenir; bütün canlı oyunculara (kurucu
  öbürlerini de bilir) en az 320 px uzak ilk yer, yoksa en uzağı. Boss da bütün oyunculardan 380 px uzakta doğar.
  Denemelerde `freeSpot` yalnız seçilen yere uygulanır (her denemede aramak altı kişilik odada kare hızını düşürdü).
- **Boşa ısırık** (`timsah.js`): süs timsahı %45 olasılıkla gözlerden sonra ağzını açıp kapatır; kimseye zarar vermez.
- **Çevrimiçi** (`test/cevrimici-ek.test.mjs`, emülatörde 9/9): oyuncu kaydına ayrı bir yazımla `pet`, `px`, `py`
  (pet türü ve konumu), `gz` (çalıda saklanıyor) ve `tm` (timsahlarım, kısa metin) gider (`ekleriGonder`). Kural
  yayınlanmamış bir veritabanı bu yazımı reddederse konum yazımı etkilenmez, 30 sn denenmez.
  - Öbür oyuncuların petleri görünür (`uzakPetleriCiz`), saklanan oyuncu çalıda göz olarak görünür ve kurucunun
    hayaletleri onu kovalamaz.
  - Timsahlar ortak: her oyuncunun timsahı herkeste görünür, ısırık yalnız kendi oyuncusuna. Süs ve boşa ısırık yalnız
    kurucuda doğar (kendinin ve öbürlerinin yakınındaki göllerde). Köprüler zaten herkeste aynı (bölüm tohumu).
  - Dünya Turu odasında hayalet olan oyuncuda "🎬 Reklam izle, diril (n/3)" düğmesi; ödülde en yakın boş noktada canları
    dolu dirilir, aynı 3 hak.
- **Firebase kuralları**: `players/$uid` altına `pet` (≤ 10 harf), `px`, `py`, `gz` (sayı), `tm` (≤ 200 harf) eklendi
  (`firebase/database.rules.json`, `kurallar.test` 32/32). Yalnız ekleme; eski sürümleri etkilemez. **Yayınlanması
  gerekir** (`firebase/yayin-istek.txt` › `yayinla`); yayınlanmadan 3.15.0'ın çevrimiçi ekleri görünmez, oyun çalışır.

## 3.15.0: petler

Kullanıcının isteği (28 Ekim 2026): *"Saldırabilen pet ekleyelim karakterlerin yanına kedi köpek kuş gibi."* Kod
`www/pet.js`, sınama `test/pet.test.mjs`; tanımlar `PETLER` nesnesinde.

| Pet | Fiyat | Saldırı | Özelliği |
|---|---|---|---|
| 🐱 Kedi | 💰 300 | 1 hasar, 0,55 sn'de bir | çevik (oyuncu hızının 1,15 katı) |
| 🐶 Köpek | 💰 600 | 2 hasar, 1 sn'de bir | hayaleti 0,6 sn sersemletir |
| 🐦 Kuş | 💰 900 | 1 hasar, 0,7 sn'de bir | uçar: duvar ve su engel değil |

- Mağaza › 🐾 Petler: alınan pet hemen yanına alınır; "Yanına al" / "Bırak" ile değiştirilir (`save.ownedPets`,
  `save.pet`). Aynı anda bir pet.
- Pet oyuncunun baktığı yönün 56 px gerisinden izler. Oyuncuya 260 px'ten yakın bir hayalet varsa ona koşar ve saldırır.
  Hasar her 6 bölümde +1 artar. 650 px'ten uzakta kalan ya da 2 sn takılan pet oyuncunun yanına ışınlanır.
- Hayaletler petlere zarar vermez, petler ölmez (3.15.1'de değişti: aşağıda "3.15.1: petlerin canı"). Her bölümde pet
  oyuncunun yanında başlar (Bot gibi).
- Çevrimiçinde de her oyuncunun peti kendi cihazında koşar; vuruşu mermi gibi kurucuya gider (`uzaktanVur`). Başka
  oyuncuların peti görünmez (konumu odaya yazılmaz). Köpeğin sersemletmesi istemcide yok (hayaletin durumu kurucuda).
- Sürüm notu ve mağaza notu: 500 karakter sınırı için 3.15.0 notundan Dünya Turu satırı da çıktı; notta yalnız 3.15.0'ın
  dört yeniliği var.

## 3.15.0: ip köprüler

Kullanıcı dört seçenekten (Tarzan ipi, salıncak, sallanan ip köprü, sarmaşık) "Sallanan ip köprü"yü seçti (28 Ekim 2026).
Kod `www/kopru.js`, sınama `test/kopru.test.mjs`; ayarlar `KOPRU` nesnesinde.

- Her bölümde en çok 2 köprü; göl ve yön bölüm tohumundan seçilir (çevrimiçinde herkeste aynı; 20 bölümün en az 16'sında
  köprü var). Köprü gölün ortasından geçer, iki ucu kıyıdan 30 px dışarıda karadadır; uçlar duvar, diken, lav ve başka
  göle değmez.
- Köprünün şeridinde (orta çizgiye 18 px'ten yakın) su engel sayılmaz, yürüyerek karşıya geçilir; şeritten çıkan suya
  takılır. Köprü hep hafifçe sallanır, üstünde duranın altında daha çok.
- Suyun üstünde hareketsiz kalan sayaç biriktirir (yürümek eritir): 1 sn'de "🌉 Köprü sallanıyor!", 2 sn'de "💦 Suya
  düştün!". Yandan bir timsah çıkar; oyuncu 1,6 sn suda çırpınır (yürüyemez, belinden aşağısı suda çizilir), timsah
  1,25 sn'de ısırır (1 can), sonra oyuncu en yakın köprü ucuna çıkar. Beri çırpınmaz, yüzüp kaçabilir.
- Köprüdeki ve köprü ucundaki oyuncuya kıyı timsahı saldırmaz: köprüde kural düşmedir.
- Mağaza notu 500 karakteri aşmasın diye 3.15.0 notundan Dünya Turu'nun 🛂 ve 🎵 satırları çıktı.

## 3.15.0: timsahlar

Kullanıcının isteği (28 Ekim 2026): *"Sulardan timsah çıksın suyun yanında duranı bazen ısırsın."* Kod `www/timsah.js`,
sınama `test/timsah.test.mjs`; ayarlar `TIMSAH` nesnesinde.

- Kıyıda (oyuncunun kenarı ile su arası 60 px'ten az) 1,2 sn duran oyuncuya saniyede %50 olasılıkla en yakın kıyıda bir
  timsah çıkar. Önce 0,9 sn kabarcık ve sarı gözler (kaçma payı), sonra 0,35 sn ağzı açık atılış ve ısırık: oyuncu hâlâ
  96 px içindeyse 1 can gider ("🐊 Timsah ısırdı!"), sonra batar. İki saldırı arası en az 5 sn.
- Hayalet olan (çevrimiçi ölen), görünmez ya da hasar korumasındaki oyuncuyu ısırmaz; "Reklam izle, devam et" penceresi
  açıkken saldırmaz. Suyun içinden geçen Beri de kıyıda sayılır.
- Süs: 5–9 sn'de bir, ekranda görünen bir gölde timsah gözleri 2,4 sn su yüzüne çıkar (zarar vermez).
- Durum oyun süresiyle ilerler (duraklatınca durur), yeni bölümde sıfırlanır. Her oyuncu kendi timsahlarını görür;
  çevrimiçinde timsah yalnız kendi oyuncusunu ısırır. Maliyet: güncelleme kare başına ~0,001 ms, çizim ~0,03 ms.

## 3.15.0: reklamla devam

Kullanıcının isteği (27 Ekim 2026): *"Dünya turunda devam etmek için reklam izle koyalım 3 defa reklam izleyerek 3 can
yenileme hakkı olsun başka olmasın."*

- Tek kişilik Dünya Turu'nda canlar bitince oyun durur, "💔 Canların bitti!" penceresi açılır: "🎬 Reklam izle, devam et"
  ya da "🏁 Oyunu bitir". Ödüllü reklamı sonuna kadar izleyenin canları dolar (3 ❤️), 3 sn hasar almaz, düşman mermileri
  silinir; kaldığı ülkede, yakaladığı hayaletler ve boss sayacıyla sürdürür.
- Oyun başına en çok 3 kez (`TUR_DEVAM_HAKKI`); "Kalan hak: n/3". Başka devam yolu (zümrütle, parayla) yok. Dördüncü
  ölümde oyun her zamanki gibi biter. Yeni oyun ("Tekrar Oyna" dahil) 3 hakla başlar.
- Reklam yarıda kapanırsa ya da gösterilemezse can gelmez, hak harcanmaz, pencere yeniden açılır; yeni reklam yüklenene
  kadar düğme bekler. Reklam yüklü değilken (web, onay yok, ağ yok) pencere açılmaz, oyun biter.
- Çevrimiçi turda ve normal oyunda yok (çevrimiçinde ölen hayalet olur). İzleme zümrüt vermez; geçiş reklamı sayacı
  (`save.reklam.sure`) sıfırlanır.
- Kod: `www/dunya-turu.js` › "Reklamla devam", `www/reklam.js` › `reklamDevamIzle`; sınama `test/reklam.test.mjs`
  (pencere, yarıda kapanan reklam, can dolması, 3 hak sınırı, Oyunu bitir, reklamsız ve normal oyun).

## 3.14.2: ses tamponu

Kullanıcı bildirimi (26 Ekim 2026): cızırtı çevrimdışı oyunda da çıkıyor; "sürekli hışırtı", Samsung telefonda.
3.14.1'in düzeltmesi yalnız kurucunun öteki oyuncular için çaldığı vuruş seslerini kaldırmıştı.

- **Elenenler (ölçüm):** tek oyunculu oyunda çıkışa analizör (390 × 844, 4 kat işlemci yavaşlatması): normal 1. ve 15.
  bölüm, Kenya ve Kenya bossu; tepe en çok 0,51, 1'e ulaşan örnek yok, saniyede 5–25 ses. Müzik dosyalarında (102)
  en yüksek tepe 0,728; efekt örnekleri −6,2 / −11,1 dB. Kırpılma yok. Sürekli çalan tek kaynak müzik döngüsü.
- **Ayırt eden gözlem:** çevrimiçi odada aynı müziği çalan istemcide cızırtı yoktu, kurucuda vardı; tek oyunculu oyun da
  kurucu gibi bütün benzetimi yürütür. Sorun müzik dosyasını değil cihazın yükünü izliyor.
- **Neden (Chromium kaynağından):** Android'de varsayılan "interactive" ipucu ses tamponunu donanımınki kadar küçük
  kurar (`media/base/audio_latency.cc` › `GetInteractiveBufferSize`; ör. 192 kare ≈ 4 ms). İşleyici bu sürede tamponu
  dolduramazsa çıkış kesilir; sürekli müzikte bu bir cızırtı olarak duyulur. "balanced" ipucu Android'de 2 × 10 ms
  = 20 ms kurar (`GetRtcBufferSize`); efektler ~16 ms geç duyulur. "playback" Android'de güç tasarruflu yola geçer, atış
  sesleri için fazla gecikir.
- **Düzeltme:** `audio.init` ses bağlamını `{ latencyHint: "balanced" }` ile kurar. Sınama: `ses.test` (önce seçeneksiz
  kurulduğu görüldü, kırmızı).
- **Doğrulanamayan:** kesilme bu kapsayıcıda üretilemedi. Linux'ta iki ipucu da 10 ms kurar; ses iş parçacığı gerçek
  zaman önceliğiyle (SCHED_RR) çalışır. Öncelik kaldırılıp tek çekirdekte 2 işlemci yükü ve kare başına 12 ms ana iş
  parçacığı yüküyle de `playoutStats` hiç kesilme saymadı. Sonucu Samsung'da kullanıcı duyacak.
- **Tam takım:** 17 adımın 16'sı ilk koşuda geçti; `alti --tur`un "istemcide hayalet sıçramaz" sınaması takımın yükü
  altında (kurucu 44 fps, %95 kare 50 ms) 33 px'le düştü, tek başına yeniden koşunca 12 px'le geçti (bilinen ortam
  duyarlılığı; 3.14.1'de düzeltme olmadan da düşmüştü).
- **Ayrıca ölçülen (değişmedi):** Opus 48 kb/sn kodlaması özgün Suno parçasında olmayan 18–20 kHz enerjisi ekliyor
  (özgüne göre +18…+22 dB; TR, KE, JP) ve 10–20 kHz'i gürültüyle dolduruyor (özgünün en sessiz karelerinde +1,8…+3 dB).
  96 kb/sn'de bu +0,4…+0,7 dB'ye iner ama müzik klasörü ~21 MB olur (sınır 14 MB). Müzikler yeniden elden geçirilirken
  bit hızı yeniden düşünülecek.

## 3.14.1: düzeltmeler

3.14.0'ın son incelemesinde ertelenen küçük bulgular ve sınama boşlukları (24 Ekim 2026; kullanıcı: "müzikleri bu
şekilde gönder, sonra güncelleriz"). Müzikler değişmedi.

- **Oda kurucusunda cızırtı** (kullanıcı bildirimi, 25 Ekim 2026): kurucu öteki oyuncuların her vuruşu için de 220 Hz
  kare dalga çalıyordu (`applyHostEvent`). 6 kişilik Kenya odasında ölçüm (`alti.test` düzeninde, oyuncular sürekli
  ateş ederken, çıkışa analizör): kurucuda 8 sn'de ~200 vuruş sesi, istemcilerin ~100 ms'lik olay paketleri yüzünden
  29 ikili, 6 üçlü aynı anda başlıyor (aynı frekans, aynı faz: genlikler toplanır), tepe 0,47; istemcide 45 ses, hiç
  üst üste yok, tepe 0,26. Ses yığılması (kırpılma) ve müzik elendi: kırpılan örnek yok, müzik yeniden başlamıyor.
  Kurucu artık öteki oyuncuların vuruşlarını sessiz uygular, vuruş sesini vuranın cihazı çalar: kurucuda 34 ses, üst
  üste yok, tepe 0,29 (istemci 0,30). Yakalama sesleri değişmedi (herkesin yakaladığını duyar; tepeye etkisi yok).
- **Müzik:** oyun bitip hemen yeni oyun başlayınca eski müzik 0,05 sn'de susar (eskiden 0,8 sn'lik sönmesi yenisinin
  altında sürüyordu; `turMuzigiSondur` sönmekte olan kaynağı daha kısa kesmeyle yeniden kısar). Damga ya da uçak
  sırasında ses kapatılıp açılırsa biten ülkenin döngüsü başlamaz: damga anında müzik yok, uçakta sıradaki ülkenin
  müziği (`turMuzikUlkesi`).
- **Çevrimiçi geçiş:** istemci de kurucu gibi damgayı ülke bitince görür (`st.lt` 0 → 1), 1,8 sn sonra uçak ve sıradaki
  ülkenin teaser'ı; bölüm kurucunun durumuyla değişir, damga ve müzik tekrarlanmaz. Geçiş görülmediyse (ortadan
  katılma, kaybolan durum) damga eskisi gibi bölüm değişince basılır. Geçişin ortasında host olan istemcide tur
  takılmaz (`hostOl` geçişi bırakır; damga ikinci kez basılmaz).
- **Duraklatma:** uçak sırasında duraklatılan oyunda bölüm duraklatma ekranının arkasında değişmez (`turSonra`
  süresi dolsa da devamı bekler).
- **Reklam:** oyun sonu reklamı 800 ms sonra yalnız oyun bitti ekranı hâlâ açıksa gösterilir; hızlı "Tekrar Oyna"da
  yeni oyunun üstüne gelmez, hak sonraki oyun sonuna kalır.
- **Karışık sürüm:** eski sürümlü kurucu 52, 53… bölümü oynarken istemci de aynı bölümde (aynı harita); ülke AR kalır,
  tamamlanma ödülü 51. ülkede sınırlı.
- **Sınamalar:** `ses.test` (kurucu öteki oyuncunun vuruşunu sessiz uygular), `muzik.test` (hızlı yeniden başlatma, geçişte ses kapat-aç), `dunya-turu.test` (istemci geçişi, host
  olma, duraklatma iki aşamada, karışık sürüm haritası ve ödülü), `reklam.test` (hızlı Tekrar Oyna), `dil.test` (her
  dilde en uzun boss duyurusu), `cevrimici.test` (tur odasında host değişimi; 51. ülke: iki tarafta AR damgası, tur
  tamamlandı, oda lobiye ve 1. ülkeye).

## 3.14.0: Dünya Turu

İstek (24 Ekim 2026): her ülkenin kültürünü ve mimarisini yansıtan bölümlerle, tek kişilik ve çevrimiçi oynanan bir ülke
serisi; en kalabalık 50 ülke, İsrail yok, Filistin var; bosslar ülkenin geleneksel kıyafetini giysin. Tasarım
[`docs/superpowers/specs/2026-10-24-hayalet-ulkeler-design.md`](../docs/superpowers/specs/2026-10-24-hayalet-ulkeler-design.md),
plan [`docs/superpowers/plans/2026-10-24-hayalet-ulkeler.md`](../docs/superpowers/plans/2026-10-24-hayalet-ulkeler.md).

- **Rota:** 51 ülke, Türkiye (1) → Arjantin (51); Avrupa 1–8, Afrika 9–24, Asya 25–44, Amerika 45–51. Bölüm numarası
  ülkenin sırasıdır. Veri `www/ulkeler.js` (ad, aile, iki obje, palet, kostüm).
- **Görseller:** 10 bölge ailesinin duvar, su ve zemin ressamları `www/ulke-aileleri.js` (K, KS, KP, SH, SV, GA, GDA, DA,
  KA, LA); ülkelerin iki objesi `www/ulke-objeleri-{avrupa,afrika,asya,amerika}.js`; 51 boss kostümü `www/kostumler.js`.
  Engeller 3.13.0'daki gibi önbellekten çizilir; zemin her karede tek desen dolgusudur.
- **İçerik kuralları:** dinî yapı, sembol ve giysi; bayrak; sınır gösteren harita; silah; insan; savaş, siyaset ve kan
  yok. Objelerde insan gerekiyorsa kıyafetli sevimli hayalet ya da hayvan konur; boss da hayalettir, yalnız kıyafet çizilir.
- **Akış:** menüde 🌍 Dünya Turu → ülke listesi ve 🛂 Pasaport. Ülke geçilince damga basılır (ilk damgada +3 💎) ve
  sıradaki ülke açılır; uçak geçişi, ülke tanıtımı ve ülkenin müziği gelir. 51. ülkeden sonra tur tamamlanır.
- **Çevrimiçi:** Oda Kur'da "Oyun türü" Normal ya da Dünya Turu; Dünya Turu odası açılmış ülkelerden biriyle başlar.
  İstemciler ülke geçişini ev sahibinin durumundaki bölüm numarasından (`state.lvl`) alır: damga, müzik ve tanıtım ev
  sahibiyle aynı akıştadır. Odanın `level` düğümü turun başlangıç ve devam ülkesidir (tur bitince ev sahibi yazar).
  Oyun sürerken katılan, katıldığı ülkeden önceki ülkelerin damgasını ve ödülünü almaz; ülkesini, tanıtımını ve
  müziğini (teaser'sız) ev sahibinin ilk durumu belirler. Kural: `rooms/$id/tur` boolean, `level` yalnız ev sahibince 1–1000. Kurallar yayınlanmadan
  Dünya Turu odası kurulamaz ("⚠ Dünya Turu odası şu an kurulamıyor"); normal oda `tur` alanı taşımaz, etkilenmez.
- **Reklam sıklığı** (istek: "insan psikolojisine en uygun, hiç sıkmayacak şekilde"; `www/reklam.js`): ilk 5 oyunda ve
  ilk 10 dk oyun süresinde geçiş reklamı yok; 45 sn'den kısa oyundan sonra yok; iki geçiş reklamı arasında en az 6 dk
  oyun süresi; saatte en çok 4; çevrimiçi oyunda ve kutlama ekranında yok; kendi isteğiyle ödüllü reklam izleyenin
  sayacı yeniden başlar.
- **Kare hızı:** doğrulamada zemin deseninin kesirli kamera konumunda çift doğrusal süzgeçle tarandığı bulundu (kamera
  kayarken kare süresi iki katı). `turZeminCiz` deseni her karede cihaz pikseline hizalar (engel resimlerindeki `bas()`
  gibi; en çok yarım cihaz pikseli kayar). Kamera kayarken tek kişilik FR/KE/JP 21–24 → 44–50 fps (işlemci 4 kat
  yavaş); 6 kişilik Kenya odasında kurucu 21,7 → 44,9 fps (işlemci 2 kat yavaş, müzik çalarken). Son incelemede
  tablette (tuval ölçeği dpr × 1,35 = 1,35 ya da 2,7) ve kesirli dpr'li telefonda hizanın tutmadığı bulundu: desen
  tuvali `engelOlcegi()`'nde (en çok 2, yukarı yuvarlanmış) kuruluyordu. Desen artık çizilen tuvalin kendi ölçeğinde
  kurulur (bir desen pikseli bir cihaz pikseli); tablette zeminli kare hızı zeminsizle aynı: dpr 1'de 23 → 45, dpr 2'de
  7 → 14 fps (işlemci 4 kat yavaş).
- **Ekran denetimi:** 51 ülke × katalog, iki oyun içi görüntü (TR 390 px, AR 340 px) ve boss. KS ailesinin zemininde iki
  üst üste kare ve halkadan oluşan sekiz köşeli yıldız dinî bir işarete (Rub el-Hizb) benzediği için lale çinisiyle
  değiştirildi.

Testler: `test/ulkeler.test.mjs`, `test/dunya-turu.test.mjs`, `test/ulke-cizim.test.mjs [--ekran <klasör>]`
(ressam kapsaması, biçim içi boyalı / dışı saydam, zemin hizası 51 ülke × 5 ölçek: telefon 1, 2, 1,33; tablet 1,35,
2,7), `test/cizim.test.mjs` (Dünya Turu FR, KE, JP kamera kayarken, müzik çalarken; tablette dpr 1 ve 2'de zeminli /
zeminsiz kare hızı), `test/reklam.test.mjs`, emülatörde `firebase/test/kurallar.test.mjs`,
`test/cevrimici.test.mjs` (Dünya Turu odası), `test/alti.test.mjs --tur` (6 kişilik Kenya odası).

## 3.14.0: ülke müzikleri

İstek: "SUNO'yu kullanarak her ülke için birkaç sn'lik teaser giriş müziği ve arka planda 30 sn'de bir başa saran
kültürel bir oyun polifonik müziği ekleyelim"; "müzikler maceracı, hareketli tarzda olmalı". Tasarım
[`docs/superpowers/specs/2026-10-24-hayalet-ulke-muzikleri-design.md`](../docs/superpowers/specs/2026-10-24-hayalet-ulke-muzikleri-design.md).

- **Oyunda:** ülkeye varışta ~5 sn giriş, ardından ~30 sn'lik döngü bölüm boyunca başa sarar (Web Audio `loop`,
  `loopStart`/`loopEnd`; ek yeri kesim hattında hazırlanır). Ses Ayarları'nda 🎵 Müzik kaydırıcısı (varsayılan %60).
  Çalar `www/muzik.js`, kayıtlar `www/ulke-muzikleri.js` (üretilir, elle düzenlenmez), dosyalar `www/muzik/<KOD>-giris.ogg`
  ve `<KOD>-dongu.ogg` (102 dosya, ~11 MB). Ölçümde müzik kare hızına yük getirmedi (ses iş parçacıkları ~%1,6 çekirdek).
- **Kaynak:** Suno, sunoapi.org üzerinden (`GENEL-KONULAR/suno/suno.mjs`), model V6, sözsüz. İstek metinleri
  `araclar/muzik-istekleri.json`: ülkenin türü ve çalgıları (ek spec §6) + ortak kalıp; dinî tür, marş ve kılıçlı dans
  yok, sanatçı ve eser adı yazılmaz.
- **Üretim** (GENEL-KONULAR kökünden; istek başına ~12 kredi, iki parça):
  `node suno/suno.mjs sarki --sozsuz --model V6 --sure 120 --baslik "Hayalet Avcilari <KOD>" --stil "<stil>" --olumsuz "<olumsuz>" --cikis <klasör>`
- **Kesim:** `python3 hayalet-avcilari/araclar/muzik_kes.py isle --kod <KOD> --gorev <görev> --kredi <kalan> [--sec 1|2] <parça1.mp3> <parça2.mp3>`
  (iki parçayı ölçer; ek yeri ve tempo sabitliği puanı yüksek olanı seçer, `--sec` ile değiştirilir; -18 LUFS; teaser, döngü ve kayıt yazılır).
  Sınama: `python3 hayalet-avcilari/araclar/muzik_kes.py --sina`, `node hayalet-avcilari/test/muzik.test.mjs`.
- **Gözden geçirme:** ilk 32 ülke 1. kalıpla ("cheerful adventure…"), son 19 ülke kullanıcının "maceracı, hareketli"
  isteğinden sonra 2. kalıpla ("upbeat energetic adventure…, playful and heroic, driving rhythm"; olumsuza "sad,
  melancholic, sentimental…") üretildi. Türkiye ("biraz fazla duygusal") 24 Ekim 2026'da 2. kalıpla ve kavalın yerine
  zurnayla yenilendi. Ötekiler kullanıcının dinleme sayfasındaki (claude.ai) "Yenilensin" işaretiyle, kalan krediyle
  (152,5 ≈ 12 ülke) sonraki sürümde yenilenir.
- **Hak notu:** Suno Kullanım Koşulları (yürürlük 3 Eylül 2026) onaylı kanaldan indirilmeyen çıktının ticari
  kullanımına izin vermez; sunoapi.org onaylı kanal değildir ve oyun reklamlı olduğu için kullanım ticaridir. Kullanıcı
  bu bilgiyle 24 Ekim 2026'da "sunoapi.org ile ben üreteyim" seçeneğini seçti; risk kullanıcıdadır. Müzikler ileride
  suno.com'da ya da lisanslı bir serviste aynı istek metinleriyle yeniden üretilirse yalnız `www/muzik/` ve
  `ulke-muzikleri.js` değişir (ek spec §10).

## Diller

Kaynak dil Türkçedir. Metinler kodda Türkçe yazılır ve `t("…")` ile çevrilir (`www/i18n.js`); `{ad}` gibi yer
tutucular `t(metin, { ad: … })` ile doldurulur. Sözlükler `www/i18n/<dil>.js` dosyalarındadır, anahtar Türkçe metnin
kendisidir. `index.html`'deki sabit metinler açılışta `dilUygula()` ile çevrilir; iç biçimli metinler `data-i18n-html`
ile işaretlenir. Dil ilk açılışta telefonun dilinden seçilir (desteklenmeyen dilde İngilizce), menüdeki **🌐 Dil**
düğmesiyle değiştirilir. Arapçada sayfa `dir="rtl"` olur. Android simge adı `res/values-<dil>/strings.xml`'de.

Yeni ya da değişen bir metin için:
```sh
node hayalet-avcilari/araclar/anahtarlar.mjs            # çevrilecek bütün anahtarlar
node hayalet-avcilari/araclar/sozluk.mjs denetle         # eksik anahtar, yer tutucu, HTML etiketi denetimi
node hayalet-avcilari/test/dil.test.mjs                  # her dilde bütün ekranlar: çevrilmemiş metin, taşma, hata
node hayalet-avcilari/araclar/magaza-gorsel.mjs          # Play ekran görüntüleri ve tanıtım görseli (her dil)
```
Mağaza metinleri: Türkçe `magaza/aciklamalar.md`, diğerleri `magaza/diller/<play-dili>.md` (en-US, es-ES, es-419,
zh-CN, hi-IN, ar); görseller `magaza/play/` ve `magaza/play/<play-dili>/`.

## Derleme

Node 22, JDK 21, Android SDK 36:
```sh
cd hayalet-avcilari && npm ci && npx cap sync android
cd android && echo "sdk.dir=$ANDROID_HOME" > local.properties
./gradlew bundleRelease assembleRelease
```
`android/keystore.properties` varsa paketler yükleme anahtarıyla imzalanır (`storeFile`, `storePassword`, `keyAlias`,
`keyPassword`). Bu dosya ve `.jks` depoya **alınmaz**. Yükleme anahtarı kullanıcıya ayrıca verildi; kaybolursa Play
Console'dan "yükleme anahtarını sıfırla" istenir (Play App Signing açık olduğu için uygulama kaybolmaz).

### GitHub üzerinden (NetcadDevelop/DWG Office Zip düzeni)

`.github/workflows/hayalet-android.yml` her değişiklikte derler. GitHub › Settings › Secrets and variables › Actions'ta
şu iki secret varsa yükleme anahtarıyla **imzalı AAB** derlenir ve `HayaletAvcilari-aab` artifact'ı (surum.txt ile) olur:

| Secret | Değer |
|---|---|
| `HAYALET_KEYSTORE_BASE64` | `hayaletavcilari-upload.jks` dosyasının base64'ü (Mac: `base64 -i hayaletavcilari-upload.jks \| pbcopy`) |
| `HAYALET_KEYSTORE_PASSWORD` | yükleme anahtarının parolası (anahtarla birlikte verilen OKU-BENI.txt'te) |

`play-istek.txt`'ye `yukle uygula` yazılıp gönderilince `play-hayalet.yml` AAB'yi o artifact'tan alır (versionCode
eşleşmeli) ve Play'e yükler; artifact yoksa depodaki `dist/HayaletAvcilari-play.aab` kullanılır. Yani yeni sürüm için:
`versionCode` +1 → push → derleme biter → `play-istek.txt`'ye `yukle uygula` → onayla `yukle yayinla uygula`.
