# YEREL-TAM-ILERLEME (YEREL-TAM-ISTEM.md maddelerinin durumu)

Başlangıç: 6 Aralık 2026, yerel oturum (Windows, 2. bilgisayar), dal `ccr-e316a7ca-5sw0ow`.
Biçim: `- [ ] Kod — durum — kanıt`. [x] = çalışan oyunda kanıtlandı; [~] = kısmen; [ ] = yapılmadı/sırada; [K] = kullanıcı kararı/işi.
"Kod denetimi" = Explore ajanının salt okunur taraması (dosya:satır ve sınama adları); çalışan oyunda ayrıca bakılanlar ayrıca yazılı.

## 0. Kurulum
- [x] Dal alındı (9047649), istem dosyası okundu; CLAUDE.md, DEVIR (6–5 Aralık kayıtları), MODEL-ARACLARI okundu.
- [x] Node 24, Python 3.12 (numpy, pillow), ffmpeg 9, Blender 5.3 (`C:/Program Files/Blender Foundation/Blender 5.3`), JDK 21 (`C:/dev/pw/jdk`),
  Playwright + Chromium (`C:/dev/pw`), Firebase CLI, gh — var. Codex CLI kuruldu (0.174), oturum açık. `python3` komutu yoktu:
  Python312 klasörüne `python3.exe` kopyası kondu (sınamalar `python3` çağırıyor).
- [~] Ortam değişkenleri: `EVREN_API_KEY`, `NVIDIA_API_KEY` tanımlı; **`ELEVENLABS_API_KEY` ve `OPENAI_API_KEY` tanımlı değil** (I5 ses
  efektleri için kullanıcının ELEVENLABS_API_KEY'i ortam değişkeni olarak tanımlaması gerekiyor).
- [~] Takılma ham kayıtları (deneme artifact db `takilma`) bu oturumdan okunamadı (artifact başka hesapta: "not found"). Yerine yerel ölçüm
  aracı yazıldı: `araclar/takilma_olc.mjs` (deneme kaydedicisi + 🤖 oynatıcı + CPU yavaşlatma + Chrome izi + örnekleyici profil).
- [x] Deneme araçları Windows'ta çalışır: `deneme_hazirla.py` UTF-8 (deneme-kayit, derin-sinama geçer); 🧪 `deneme-sinama.js` GL4'e
  uyarlandı (toggle3d yok). derin-sinama: bütün maddeler ✅, 6 dil × 2 genişlik temiz.

## A. Akıcılık
- [~] A1 TAK1 tekil takılmalar — TAK4 (iki commit). Düzeltilen kök nedenler (CPU 4× yavaş ölçüm):
  1. Dünya Turu ilk açılışı (51 küçük resim eşzamanlı çizim + PNG kodlama + 51 ülke resmi yükleme): 666 → 25 ms.
  2. "▶ Başla" / "🔁 Tekrar Oyna" eşzamanlı yükleme → parçalı (tıklama 229/120 ms → <2 ms).
  3. Resimler çözülmeden kayda giriyordu → `img.decode()` sonrası.
  4. ⏸ menüsünde her kare tam çizim → saniyede en çok 1 (duraklat/sürdür uzun görevi 66/67 ms → 0).
  5. Menüye dönüşte karakter düğmeleri yeniden kuruluyordu → resim aynıysa atlanır (menü dönüşü JS ~300 → ~100 ms; OYNA en uzun
     görev 119 → 58 ms).
  Kanıt: test/tak4 (a–g) 8/8; eski kod a–e'de kalır. dunya-turu 47/47, tak1 15/15, men8.
  6. SNR1 (harita/obje kod iyileştirmesi): dünya kenarı şeridi tek 14400×60 px önbellek tuvaliydi (bir kerede 22–52 ms; mobil GPU doku
     sınırını aşıyordu) → 2048 px dilimler, ısınmada adım başına bir dilim, yalnız görünen dilimler basılır. En pahalı dilim 8–15 ms.
     Oyun içi ölçüm (3 dk, CPU 4×, 🤖): >100 ms karelerde engelleriCiz 309 → 71 ms, uzun görevlerde render 688 → 427 ms.
     Sınama test/snr1 (a–e; eski kodda kalır); engel-bicim ve ulke-cizim `engelResmiTam` ile uyarlandı.
  bas2 makine boşken 8/8 (soğuk 41 ms, ılık 48 ms; tam sınamada yük altında düşmüştü). Sırada: timsahın ilk 3D pişirmesi (~80 ms, CPU 4×), menüde ilk karakter önizlemesi
  (drawCharacter ~150 ms), 3D pişirmede GPU geri okuması. Gerçek Android cihazda ölçüm
  yapılamadı (USB cihaz yok).
- [~] A5 ONY1/ONY2 (7 Aralık 2026 gece; çevrimiçi deneme kayıtları, PERFORMANS-PLANI.md): tabletlerde 4–8 kare/sn'nin nedeni tam
  çözünürlükte işlemci boyaması → ONY2 çözünürlük koruması çizim kodu yavaşken de düşer (benzetimde 9,4 → 27,6 kare/sn; gerçek
  cihazda doğrulanmadı, sonraki denemenin kayıtlarına "çöz/çizim" yazılır). ONY1 avcı duruşları yüklemede pişer (oyunun ilk 6
  sn'sinde pişirme 527 → 0; CPU 6× 250 ms üstü kare 44 → 24). test/ony1 12/12, ony2 18/18. Açık: A2/A3 (plan), B/C/D [K].
- [x] A2 Çevrimiçi akıcılık — ara değerleme ve titreşim tamponu kodda VAR (`akisGeldi`, `akisGecikme`, `aradegerle`, `ARA_GECIKME_MS`);
  oynak ağ/gecikme/kesinti benzetimleri `cevrimici-akicilik` (21 madde) geçer. Ölçüm düzeltmesi: kamera titreme maddesi "düzenli kare"yi
  16,7 ms sabitle arıyordu; 144 Hz ekranlı bu makinede hiç kare bulunmuyordu → ortanca kare süresinden ölçülür (eşik değişmedi).
  Firebase emülatöründe (RTDB 9000 + Auth 9099) gerçek çok tarayıcılı ölçüm: cevrimici, cevrimici-ek (9), arkadas, alti geçer.
  alti'ye kötü mobil ağ seçeneği eklendi (`AG_GECIKME`, `AG_KAYIP`, CDP ağ benzetimi): 180 ms gecikme + %3 paket kaybında istemcide
  hayalet sıçraması 0 (en büyük adım 7–10 px), saniyede ~10 durum, 6 oyuncu CPU 2× yavaşken 38 fps. `ALTI_PROFIL=1` ölüm sonrası profil
  verir: bir koşuda görülen 17 fps düşüşü yinelenmedi (51,7 fps), zamanın çoğu altı tarayıcının paylaştığı yerel çizim (makine çekişmesi).
- [K] A3 BAS3/TAK2 gerçek cihazda (USB cihaz yok: kullanıcının cihazı gerekir). Masaüstünde bas2 soğuk OYNA: yeni 162 ms, eski 954 ms.
- [x] A4 Adım = ilerleme — kodda: oyuncu, bot, pet, uzak oyuncular, araçlar (arac.js adimFaz/paletFaz) gidilen yola göre adım atar.
  Sınama adm1 (tam sınamada "kinkin taban 192 px/sn" düştü; eski kodda da).

## B. Karakterler
- [ ] B1 "Odun gibi" — zengin Blender rig/aksiyonları: büyük iş, sırada (Blender).
- [x] B2 Veryi + envanter silahı — oyunda doğru: lazer/bazuka takılınca elde o silah, çıkarınca Veryi'nin çekici (ekran görüntüsü +
  test/vsl2 (b)). Önizlemede aynı tuvalde silah değişince 50 ms eski silah basılıyordu: VSL2 ile düzeldi (test/vsl2 (a), eski kodda kalır).
  onizleme-silah 5/5. Gövde GLB'lerinde gömülü çekiç yok (çekiç ayrı `silah-k-veryi.glb`).
- [x] B3–B6 — tpm1 4/4, tpm2 10/10, tpm3 9/9 (B3); msh5 20/20 ve karakter ekranı görüntüsü: bütün kartlar Meshy 3B, eski 2B
  karakter resmi yok (B4); glg1 9/10 (yalnız (h) gölge maliyet oranı, eski kodda da); yuz1 39/39, kpr1 10/10, kopru 18/18,
  kpr2-huni 20/20 (B5/B6); kostüm 48/48 derin-sinama 2. maddede.
- [x] B7 Karakter özellik metinleri — 12 karakter × 5 alan = 60 metin; en/es/zh/hi/ar'da hepsi var (i18n denetimi).

## C. Botlar ve petler (kod denetimi)
- [x] C1 3D bot — bot Meshy 3B modelle (`www/model/avci-bot.glb`, UcAvci; durağan yedek meshy-bot karesi), msh5 20/20 (9 Ara gece yeniden koşuldu).
- [x] C2 Ülkeye özgü botlar — UBT1: 51 ülke, tek bot modeli + ülke aksesuarı ve tonu (`uc-ulke-bot.js`, `uc-ulke-aksesuar.js`; bayrak/yazı/dinî simge/silah yok), ubt1 12/12.
- [~] C3 Bot davranışı — sakin geçiş/BOT5 (bot5), atış yönüne dönme (bak1), köprü/sıkışık (bot2), lavdan kaçma (bot1), yanlara açılma
  (bot4) VAR. "Oyunun başında açık gelmez": `botGerekli()` ilk 5 bölümde (DENGE.botDeneme) ve Dünya Turu'nda botu bedava açıyor; satın
  alınmadıkça sonra kapalı. İstek "baştan kapalı" ise farklı → **kullanıcıya sorulacak** (denge değişikliği onay ister).
- [x] C4 Pet — test/c4.test.mjs 6/6: bütün petler 5 can; aynı noktadaki bot–pet ayrılır; 8 sn oyunda üst üste kare 0/≈1100
  (kedi, köpek, kuş); hayalet 1, patron 2, mermi 1 can düşürür, can bitince bayılır; üç pet ve timsah Meshy 3B modelle çizilir.

## D. Hayaletler ve bosslar (kod denetimi)
- [x] D1 Ülkeye göre hayaletler / renk çeşitliliği — KAR1: Dünya Turu'nda 51 ülkenin normal/mini/atıcı hayalet resimleri (`hayalet-<tür>-<kod>`, tembel yükleme)
  + elit ülke resimleri; ölüm/yakalanma rengi hayalet başına tohumlu ton, ülke tonu tabanı (`olum-renk.js`) — kar2 8/8, kar3 5/5, ulkeler 11/11, hyv1 15/15 (9 Ara gece).
- [~] D2 Zırh — büyümez (zir1), kademe emaresi, vuruldukça dökülür (zir2), demir sesi 12 sürüm VAR; ışıma yalnız vuruşta (kalıcı değil).
- [x] D3 Kalkan 5 önden vuruşta kırılır, çatlak kademeleri, 8 parça saçılma, her vuruşa 10 sürüm ses (klk1, klk2).
- [x] D4 Atış biçimleri — parabol/büyü/top/dinamit ve 10'ar ses VAR. ATK1: yuvarlanan top ve parabol atışına da kuyruk +
  ışıltı (ortak `atisKuyruk`, Math.random yok); kuyruk gidişin tersine uzanır, yön değişince döner. test/atk1.test.mjs 6/6.
- [~] D5 Doğuş — 4 kenar / bölge başına 4 yuva (mezarlık, mağara, izbe, kovuk, kuyu), sis, sıkışınca başka yol (kay1, sis1, yuv4, fix1)
  VAR; "bina" doğuşu yok (izbe en yakını).
- [x] D6 Özel hayalet + boss — bölge başına bir elit (bec1 30/30), boss vuruş ödülü (bec2), boss atış takımı: bumerang, kanca,
  yer vuruşu, yelpaze, halka, atılış, meteor, sarmal, kalkan (bos2), evre kalkanı + hasar sınırı (bos5: kolay ölmez), boss yüzü canlı
  (byz1), 51 ülke × 8 elit resmi (kar2). Hepsi 6 Ara koşusunda geçti.
- [x] D7 Uzaklığa göre ses (ses2, ses3). [x] D8 İlerleme işareti (yon1).

## E. Harita (kod denetimi)
- [K] E1 Diablo benzeri yatık harita — maliyet/deneme kullanıcıya sunulacak.
- [x] E3 Dereler — kıvrımlı geçit nehri (yd1), şelale + balık (sel2, blk2), köprü kemerine hizalı (kpr2). Geçti.
- [x] E4 Göller/nesneler — göl boyu ve kapsama (fix3), üst üste binme yok (ust1, sus1), kıyı ChatGPT resmi (zuy1), dağınık sınır (lav3a).
- [x] E5 Yollar — organik patika (zem2a), kenar kaosu + çatal tabelası (zem2b), evlere kaotik taş (bas1), eğik tabela yok (fixg3).
- [x] E6 Köprüler — huni (kpr2-huni), araçlar akıcı (kpr4), arena kapısı (kpi1), kopru, kpr1. Geçti.
- [x] E8 Hareketli donatılar ARTTI (DON5): bölge başına 2-4 → 3-5; ortalama 2,87 → 3,71 (51 ülke, 306 bölge), binme/engel yok,
  yerleşim 4,7 → 7,8 ms. test/don5.test.mjs 6/6; don3, don4, lav3b, yolculuk-perf, bas2, perf1 geçer. Yeni ÇEŞİT için ChatGPT
  resmi gerekir (kullanıcıya soruldu).
- [x] E9 Timsah karaya 2-3 adım + ısırma (tms1, tms2, timsah), ateş kuyusu akıcı + kaotik lav + dağınık lale sınırı (lav2, lav3a).
- [~] E2 Görsel kalıntılar — ChatGPT'den yeni resim üretimi gerektirir; kod tarafı denetlenmedi (sırada).
- [~] E7 Hayvanlar/fare/yarasa — hareketli hayvanlar, 6 kaçış çeşidi, fare sesi 10+10 VAR; yarasa kaçış sesi 1 dosya.
- [x] E10 Hava — bulut yalnız boss'ta, ince şimşek, yağmur, çarpılma (hava, hav1). Ulaşılamaz gezgin bulut kodu kalıntı.

## F. Silahlar, güçler (kod denetimi)
- [x] F1 Silahlar — Blender GLB silahları ve imza silahları (slh2 geçti); slh1 MSH5'e uyarlandı (NML2: model gelmeden çizim yok,
  gelince dolu ve silah GLB'si yüklenir) → 30/30. Makara dönüşü don4 geçti.
- [x] F3 Güçler — kenarda dairesel simge, yazı kısa (buf1), düğmeler eylem düğmesi çevresinde (btn1), MOBA düzeni (knt1), elle
  nişan (bec1). NSN1: nişan halkası bırakışta asılı kalıyordu (bec1 a4'ün ara sıra düşmesi) → düzeltildi, test/nsn1.test.mjs 5/5.
- [x] F7 Süreli silah gerçek döngüde biter (bec2), sandık açılma 10 kodlu efekt (san1), çeşitli sandıklar (snd3). Geçti.
- [x] F2 Süper atış — 20 profil × 3 kademe, delen ikinci hedef, 12 ses × 10 sürüm (slh3; derin-sinama madde 5: 60/60).
- [~] F4 Bomba — zemine göre parça (bom2), savrulma (bom1), sesler 10'ar VAR; **yanık izi 10 sn** (BAL3 ile kısaltılmış; istek 1 dk;
  iz2 sınaması 10 sn'yi doğruluyor) → kullanıcıya sorulacak.
- [x] F5 Balon — 300 sn şarj, 200 px, ekrandan çıkmaz, bina/köprüye atmaz (bal1, bal3); altındayken saydamlık: test/bal4.test.mjs 7/7 (0,25 sn'de 0,55'e iner/döner, bot da
  tetikler, ölü oyuncu tetiklemez, ardındaki oyuncu seçilir).
- [x] F6 Totemler süreli + sürüklenir (tot1–3), kasırga (kasirga).
- [x] F8 Altın sesi — 10 dosya var; SLS2'de (kullanıcı onayı, 6 Aralık: "tutarlı alt kümeleri uygula") pickup tını kümesi tutarlı
  2 sürüme (6, 10) sabitlendi. ≥10 sürüm kuralı için ElevenLabs ile aynı tınıda yeniden üretim I5'e bağlı.

## G. Araçlar (kod denetimi)
- [x] G1 %25 olasılık, yanınca tükenir, içindeyken 1 kalp (arc1, arc6).
- [~] G2 Atış etkisi ≥3 sn (ats2), tank sesi 12, hover ±90° (hvr1) VAR; palet "vıcık vıcık" sesi tek dosya (çeşit yok).
- [x] G3 Otomatik oynatıcı tanka biner, sürer, ateş eder, patlatmaz (oto1: tankBin 2, tankAtes 7); araçlar köprüden akıcı (kpr4).
  oto1 bölüm bitirme maddesi J1'de makine hızından bağımsızlaştırıldı (OTO_SURE_SN, varsayılan 360 sn; bölüm biterse erken
  çıkar): 360 sn koşuda 16/16, bölüm 261. sn'de bitti.

## H. Arayüz (kod denetimi)
- [x] H1 Kontroller — şeffaf joystick, parmak kayınca sürer (hud2), sağ/sol düzen (dug1).
- [x] H2 Giriş ekranı — kayan yıldız kod kuyruğu (kyl1), hibrit kuyruk + yarasa hızı (men7). Geçti.
- [x] H3 Köprü açıldı — KLT1 (yeni test/klt1.test.mjs 5/5): şeritte ChatGPT köprü resmi + metin, 1,9 sn'de kapanır; kilit-acik
  resmi büyüyüp söner (1,4 sn); kilitli geçit kararmış simge + rozet (bar1).
- [x] H4 Bölüm geçişi — kutlama/portal/iris/başlık kartı (gec1), kodla portal (prt1), havai fişek (fsk1), ülke kutlama kartı (ulk2).
- [x] H5 Şampiyonlar ilk 500 (sampiyon), hikâye iki avcı + balon (hik2). Geçti.
- [x] H6 Çeviri — dil.test: en, es, zh, hi, ar, tr bütün ekranlar çevrili, taşma ve sayfa hatası yok.
- [x] H7 Çevrimiçinde reklam yok (reklam.test).

## I. Ses ve müzik
- [x] I1 TR-1/TR-2 oyunda, tam parça çalar (muz2, muzik, muzik-surum geçti).
- [~] I2 224 müzik dosyasının hepsi var ve geçerli Ogg (KR-1-giris dahil): rapordaki ağ hatası dosyadan değil. Tempo: UZ-1 142,5,
  UZ-2 72 (yarım ölçü ≈144), MA 128/127 BPM; "çok hareketli mi" dinleme kararı → kullanıcı / Suno.
- [x] I3 Menü ve klasik müzik kayıtlı (muzik). [K] SUNO-PENCERE-SIRA.md'de 50 satır "bekliyor": kullanıcının Suno hesabı ve aylık
  indirme hakkı gerekir → kullanıcıya soruldu.
- [K] I4 Yasak çalgı — Exclude listelerinde akordeon/tulum/zurna vb. var; yeniden üretimi dinleyerek doğrulamak kullanıcı işi.
- [K] I5 10'dan az sürümlü sesler: click 3, toast 2, buy 2, araç sesleri (rolanti, yuru, palet, paletB, alarm, bin, in) 1'er, aracInfilak 6;
  boss/bossDie/unlock/levelUp/win/lose bilerek 1; kucuk/buyuk-hayalet 1'er; hikâye sesleri 1'er; hayvan sesleri 1–2. ElevenLabs
  gerekiyor: **ELEVENLABS_API_KEY ortam değişkeni yok.**
- [x] I6 Müzik kaydırıcısı (varsayılan 0.6, muzik.test).
- [x] I7 Atış sesi karışıklığı (kullanıcı bildirimi, 6 Aralık) — SLS2: iki kök neden. (1) Silah başına 10 sürüm birbirinden çok farklı
  tınıda (log ağırlık merkezi, düzlük, 8 bant enerjisi ile ölçüldü); kullanıcı onayıyla her ses en yoğun tını kümesindeki 3–5
  sürüme kısıtlandı (SES_SECIM: 20 silah + hayalet/boss atışı, roket, araç atışları, 4 süper atış). (2) Süreli (sandık) silahla
  atarken takılı silahın sesi çalıyordu: fireProjectile game.player.gun'u kullanır, sandık süreli silahın seslerini önceden
  yükler. test/sls2.test.mjs 7/7; sls1, ses6 alt kümeye uyarlandı.
- [x] I8 Oynanış videosundaki ses sorunu (kullanıcı, 6 Aralık: 22 dk ekran kaydı, Claude uygulamasındaki deneme) — VSE1. Videoda:
  savaşta saniyede onlarca kısa (80–150 ms) saf tonlu 600–4700 Hz cıvıltı (gem 1500/2000, pickup 1100, kill 700→1100 imzaları),
  dakikada bir 1,0'a dayanan tepe (226 kırpılmış örnek), müzik KL-1-dongu (temiz). Kök neden: Claude uygulamasının CSP connect-src
  kuralı fetch(data:) yasak; deneme paketi ElevenLabs seslerini SES_PAKET'ten fetch(data:) ile açıyordu → HİÇBİR ses dosyası
  yüklenmedi (CSP taklitli yerel sunucuda doğrulandı: "Failed to fetch"). Sentez tamponu da hazır değilken play() eski game.js
  bip/kayma yöntemine sınırsız ve sıkıştırıcısız düşüyordu. Düzeltmeler: (1) deneme_hazirla.py data: adresini atob + ağsız
  Response ile açar (CSP'li sunucuda 842 girdi açıldı, gem/kill/tankTop 3 sürüm yüklendi); (2) eski yedek efekt arası (≥90 ms),
  toplam ses (10) ve aynı ses (2) sınırına uyar, ana() sıkıştırıcısından geçer, o sesin sentez tamponunu öne alır; (3) müzik +
  bütün efektler ortak son sınırlayıcıdan (sıkıştırıcı −6 dB 20:1 + yumuşak tavan ≤0,92) çıkar. test/vse1.test.mjs 9/9; ses,
  ses1–3, ses6, ses-sentez, sfx2–4, sls1–2, hikaye-ses geçti. Deneme sayfası (bu hesap, NDdQxYtSfSb1hZzeGPdaCF) kullanıcı onayıyla 8966a30d paketine güncellendi:
  sürüm 1796576044-633b, 474 dosya; 103 eski müzik + yatik-deneme.js + 12 kart resmi kaldırıldı.
- [x] TIS12 Deneme sayfası 🧪 raporu (6 Ara 17:05, 42/47): üç ❌ de sınama düzeneğindendi. #8 Çeviri: hikâye defterinin
  çalışma anında yazılan "🧑‍🤝‍🧑 Yol arkadaşları" / "🎁 Hatıralar" başlıkları (t() ile, anahtar 5 dilde var) emoji öneki yüzünden
  çevrilmemiş sayılıyordu → baştaki harf olmayan önek atılıp anahtar aranır. #40 Dünya Turu oyunu: ▶ Başla TAK4'ten beri kare kare
  yüklüyor (startGameParcali); madde beklemeden denetliyordu → kosul ile _yukle bitişi beklenir. #41 bölüm sonu: #40'tan süren
  yükleme #41'in sahnesini eziyordu (yerelde yeniden üretildi: gec1 hiç başlamadı); #40 düzelince kutlama → uçak → 3. ülke geçti.
  test/tis12.test.mjs 3/3; Playwright'ta "Dünya Turu|Çeviri" maddeleri 4/4. Oyun kodu değişmedi.
- [x] SLS3 (kullanıcı, çevrimiçi deneme: "kinkin'in ilk silahının atışları çok alakasız ses efektleri çıkarıyor … sadece tonları
  değişecekti"; "tüm atışlar benzer şekilde olmalı"): SLS2'nin 3-5 sürümlük kümeleri bile ayrı çalgılardı. ses-sentez.js TEK_SURUM:
  bütün atışlar (15 karakter silahı, 6 envanter silahı + ortak fire, araç/tank, hayalet/boss atışı, fırlatma, büyü, roket, 5 süper
  atış; 42 ad) tek kayıttan çalar, yalnız perde oynar (PERDE ±%8-12; aracAtis, tankTop, super* için aralık eklendi). Kayıt, SLS2
  kümesinin tınıca en ortadaki sürümü (8 bant enerji izi + merkez + düzlük medoidi; Kinkin → fireKinkin-2). Öteki sürümler yüklenmez.
  test/sls3 5/5; ses6, sfx2, sfx4, sls1 tek sürüme uyarlandı; ses, ses1–3, ses6, ses-sentez, sfx2–4, sls1–2, vse1, hikaye-ses geçti.
- [x] OYN1 (kullanıcı, çevrimiçi deneme: "oyunda ağırlaşmalar oluyor, ekranda harita aniden yükleniyor"): istemci yeni bölümü
  Firebase iletisinin içinde tek seferde ve ısıtmasız kuruyordu (clientApplyLevel: buildWalls, zeminKatmaniKur); kurucu aynı işi
  nextLevelAdim ile karelere bölüp zemin parçalarını, desenini ve 3D avcıları önden pişiriyordu. İstemcide ilk kareler zemin parçası
  ve duvar tuvali kurarken takılıyor, harita parça parça beliriyordu. Artık durumGeldi ve turDurumGeldi clientApplyLevelParcali
  kullanır (buildWallsAdim, zeminKatmaniKurAdim, ilkCizimIsitAdim; görev ≤10 ms). ilkCizimIsitAdim uzaktaki oyuncuların avcısını da
  önden çizer (önceden ilk çizimde pişiyordu). startGame süren parçalı yüklemeyi iptal eder (eski yükleme yeni oyunu ezmesin).
  test/oyn1 7/7; bas2, tak1, tak4, y3, cevrimici-akicilik, cevrimici-tutarlilik(2), dunya-turu geçti. cevrimici ve cevrimici-ek
  Firebase emülatörü (127.0.0.1:9000) istediği için bu makinede koşulamadı. İki cihazla gerçek çevrimiçi deneme yapılmadı.
  Kalan şüpheliler (dokunulmadı): istemci ilk haritayı startGame ile eşzamanlı kurar ve kurucu ileri bölümdeyse hemen yeniden kurar;
  Dünya Turu'nda ülke resimleri gelince gorsel-yuklendi bütün zemin/engel önbelleğini siler (geç yeniden çizim).
- [x] KYT1 (kullanıcı: "oyun içinde hataları ve süreçleri kaydeden bir kayıt mekanizması olacaktı"): www/kayit.js (head'de, ilk
  betiklerden). Yakalanmamış hata ve söz reddi, yüklenemeyen dosya, console.error/warn; ekran geçişleri, oyun başı/sonu, duraklatma,
  parçalı yüklemelerin süresi ve en uzun görevi, çevrimiçi oda/oyun olayları, "Host bekleniyor" şeridi, kurucudan 1,5 sn'den uzun
  durum boşluğu; oyun sürerken 150 ms'den uzun kare (bölüm/kip/yükleme bağlamıyla) ve 30 sn'lik kare özeti. Cihazda (localStorage,
  600 satır) kalır, sunucuya gitmez; oyun içi bildirimler kayda girmez (yedek kodu, oyuncu adları). Hesap ekranında ve Duraklat
  penceresinde 📋 Kayıtlar: Kopyala / Paylaş / Temizle. 5 dilde çeviri. test/kyt1 10/10. Önceki deneme sayfası takılma kaydedici
  (araclar/takilma-kaydi.js) ve 🧪 sonuç kaydı sayfanın veri deposu tanımlı olmadığı için hiçbir yere yazamıyordu (db_query: not_declared).
- [x] KYT2 (kullanıcı: "sen o kayıtları okuyabileceğin bir sistem kur hataları oyuncuların yaşadığı sorunları kayıtlardan okuyabil"):
  www/kayit.js sorunlu oturumları Firebase RTDB'ye yazar: kayitlar/{anonim uid}/{oturum}/p0..p59 = { z, v: sürüm, l: ≤15000 karakter
  satır metni, b: cihaz başlığı (UA, ekran, web/android, dil; yalnız p0) }. Yalnız oturumda hata/uyarı/takılma/ağ satırı olunca
  gönderilir (oturumun baştan tüm satırları, sonra 60 sn'de bir ve arka plana alınınca); sorunsuz tek kişilik oturum gönderilmez.
  Başka siteden gelemeyen dosya (reklam, Firebase SDK) yeni "dış" türüdür, tek başına göndertmez (reklam engelleyici). Otomasyonda
  (navigator.webdriver) gönderilmez. Kural (firebase/database.rules.json kayitlar): yalnız kendi uid'ine yazma, okuma kuralı yok
  (yalnız yönetici), şema/boyut sınırlı; 6 Ara 2026'da dağıtıldı, canlı = yerel doğrulandı; canlıda anonim kimlikle sınandı (kendi
  yazımı izin, okuma/başkası/fazla alan red). Okuma: `node araclar/kayit_oku.mjs` (seçenekler: --ozet, --gun N, --hata, --ara METİN,
  --surum S, --uid/--oturum, --temizle GÜN [--evet], --sil uid/oturum --evet); firebase-tools oturum belirtecini kullanır, yazdırmaz.
  En sık hataları oturum sayısıyla listeler. Uçtan uca canlı deneme yapıldı, deneme kaydı ve deneme anonim hesapları silindi.
  test/kyt2 7/7, kurallar.test.mjs'e kayitlar testleri eklendi (emülatör Java 21 ister, makinede Java 8: çalıştırılamadı).
  Gizlilik: oyuncuların tanı kayıtları toplanıyor; gizlilik politikası ve Play Veri güvenliği formunda "Uygulama etkinliği /
  tanılama (kilitlenme kayıtları, tanılama)" beyan edilmeli (kullanıcıya bildirildi).
- [x] MRK1 (kullanıcı: "3 bölümde bir market bulalım haritada orada geliştirme ve silah cephane satın alınabilsin"): www/market.js.
  3., 6., 9. … bölümde haritanın girilebilir evi (EV2 yerleşimi aynen) market olur: cephesinde kapının üstünde "🛒 MARKET" tabelası,
  yaklaşınca bir kez ipucu, kapıda 0,5 sn durunca menü mağazası oyunun üstünde açılır (yalnız Güçler, Cephane, Silahlar; fiyatlar
  aynı, denge değişmedi). Bu oyunda toplanan para da harcanır: açılışta oyun içi para kasaya emanet, kapanışta harcanmayanı geri
  döner (harcama önce oyun içi paradan). Tek kişilikte oyun duraklar; çevrimiçinde durmaz, marketteyken avcı görünmez ve hasar almaz.
  Alınan geliştirme o anki oyuna fark kadar yansır, silah kuşanılınca hemen geçer, cephane çubuğu yenilenir. Kapıdan uzaklaşıp
  dönünce yeniden girilir; o bölümde evin ganimeti yok. Geri tuşu marketi kapatır; oyun biterken market açıksa önce kapanır.
  Sarılanlar: yolculukEvKur, _evGuncelle, evCiz, goToMenu, endGame, quitToMenu, startGame (mevcut kod değişmedi). 5 dilde çeviri.
  test/mrk1 6/6; bas2 düzen özetine market işareti çalışma anı alanı olarak eklendi (8/8). ev1, snd1, snd3, san1, kyt1/2, oyn1 geçer.
  hrt1 (D5/D13/D15) ve tot3 (7: Math.random) market olmadan da başarısız (önceden var olan, dokunulmadı). Çevrimiçi istemcide
  market elle denenmedi. Ev yerleşemeyen haritada (görsel kaydı yoksa) market de çıkmaz.
- [x] NBZ1 (kullanıcı: "denedik, kayıtları kontrol et, hataları bul düzelt", 7 Aralık 2026): kayıtlarda istemcide 2-16 sn "Host bekleniyor" (bölüm sonu, kurucu dururken; markette 16,5 sn). Neden: kurucunun durumu değişmeyince Firebase olay göndermiyor, şerit yalnız durum gelişine bakıyordu. Düzeltme: kurucunun oyuncu kaydındaki lastSeen (her 100 ms yazılır) nabız sayılır (`online.kurucuNabiz`, game.js `oyuncularDegisti`/`hostBeklemeGostergesi`); kayit.js boşluk satırı kurucu canlıysa "süreç" olarak yazar. JS hatası yok; telefon kurucuda bölüm kurulurken 258-283 ms tek kare takılma (dokunulmadı). Sınama: test/nbz1.test.mjs 3/3.
- [x] KSL1 (kullanıcı: "bazen hafif kasılmalar takılmalar oluyor bunları nasıl tespit", 7 Aralık 2026): www/kayit.js. Göreli kare eşiği (olağan karenin 3 katı, en az 25 ms) "kasılma" satırı (30 sn'de en çok 5) + nedeni (long-animation-frame betiği/çizim, yoksa longtask; son 3 sn'deki olay); 150 ms üstü takılma satırına da neden eklenir. Çevrimiçinde 30 sn özetine durum aralığı ort/p95/en uzun, kurucu kaydı aralığı, tampon boş kare, sıçrama sayısı/en büyük px. T tuşu ve ⏸ menüsünde "🐢 Az önce takıldı" son 5 sn dökümünü "işaret" satırına yazar (acil: oturum gönderilir). Kasılma tek başına oturumu sorunlu saymaz; 30 sn'de 3+ kasılma/sıçrama sayar. kayit_oku.mjs yeni türleri sayar. Sınama: test/ksl1 8/8. Not: test/bas2 "soğuk OYNA" eşiği eski kodla da makine yüküne göre yarı yarıya aşılıyor (önceden var).
- [x] SLS4 (kullanıcı: "altın toplama efekti çok kötü daha güzel bir ses belirleyip tonu ile çeşitlendirelim, bot atış sesi de
  öyle"): ElevenLabs'ın 10 altın kaydı birbirinden çok farklıydı (pickup 6 ve 10 sırayla çalıyordu). Botun atışının kendi sesi yok;
  duyulan, bot mermisi hayalete değince çalan hit sesiydi (hit 1/3/4: üç ayrı çalgı). araclar/ses_uret_altin_vurus.py iki temiz
  ses üretir (rastgelelik yok): pickup-11 "ba-ding" (Si5→Mi6 çan, düzlük 0,012) ve hit-11 yumuşak "pok" (520→190 Hz, düzlük 0,002).
  Tek sürüm çalar (TEK_SURUM), çeşitlilik perdeden: altın ±%7, vuruş ±%10. sfx3/sfx4/sls3 sınamaları yeni karara göre güncellendi;
  test/sls4 6/6. Kullanıcının sitede dinlemesi bekleniyor; beğenilmezse üretici betikteki notalar/zarf değiştirilir.
- [x] GWB1 (kullanıcı: "sitede google ile giriş mümkün olamaz mı?"): web'de Capacitor GoogleAuth eklentisi yok, oyun "bu cihazda
  kullanılamıyor" diyordu. Artık eklenti yoksa Firebase Auth açılır penceresi (googleWebGiris: anonim hesap linkWithPopup ile
  yükseltilir, kullanılmış Google hesabına signInWithCredential ile geçilir); FIREBASE_CONFIG'e authDomain eklendi; iptal, engellenen
  pencere ve yetkisiz alan adı için 5 dilde ileti; hata kodu oyun kaydına yazılır (e-posta yazılmaz). test/gwb1 6/6.
  Kullanıcının isteğiyle ("sen ekle") oyundar.net ve www.oyundar.net Firebase Authorized domains'e eklendi (firebase-tools
  oturumu + identitytoolkit admin v2 config PATCH updateMask=authorizedDomains; herkese açık getProjectConfig ile doğrulandı);
  Google sağlayıcısı açık, firebaseapp.com/__/auth/handler 200. Kullanıcı 6 Ara'da sitede gerçek Google girişiyle denedi: çalıştı.

- [x] 3.29.0 (76) YAYINLANDI (7 Aralık 2026, "devam eden işi bozma play de de yayınla"): play-hayalet 47725064930, AAB 76 (derleme 47709587862, e1819fe), üretim 3.28.3 (75) → 3.29.0 (76) completed. Tam sınama sonrası eskimiş sınamalar uyarlandı: arayuz, hud2, tot3, hrt1 (3569ee6); ayrıntı DEVIR.
- [x] GRI1 (7 Aralık 2026, yalnız web): ekranlardaki "⬅ Geri" sol üstte sabit (sağdan sola sağ üst); test/gri1.test.mjs.
- [x] GRI2 (7 Aralık 2026, yalnız web): Geri her zaman görünür — fiziksel konum, :has yedeği, lobi "Odadan Ayrıl" sol üst, pencerelerde yapışık çıkış; test/gri2.test.mjs.
- [x] GRI3 (7 Aralık 2026, yalnız web): oyundaki marketin "▶ Oyuna dön" düğmesi sol üstte.
- [x] KLK1 (7 Aralık 2026, yalnız web, kullanıcı onaylı): kalkan totemi emilen vuruşta 1,2 sn koruma — hasar gerçekten yarıya / üçte bire; test/klk1.test.mjs.
- [x] SLS5 (7 Aralık 2026, yalnız web): altın toplama sesi 0,85 → 0,45; test/sls5.test.mjs.
- [x] MRK2 (7 Aralık 2026, yalnız web): 57 ülke/tema market binası (ChatGPT/Codex), vitrinde silah-bomba-iksir; test/mrk2.test.mjs.
  Canlı sitede (oyundar.net, 812×375) 3. bölüm marketi oyun içinde gözle doğrulandı (tema3 resmi yüklü, tabela, vitrin) — 7 Ara akşam, 1. bilgisayar.
- [x] BSL1 (7 Aralık 2026, yalnız web): BAŞLA'ya game.js yüklenmeden dokunulunca "welcomeContinue is not defined" yok; dokunuş bekletilir, init sonunda bir kez çalışır; test/bsl1.test.mjs 10/10. Canlıda doğrulandı.
- [x] MRK3 (7 Aralık 2026, yalnız web): Tanzanya market binası beyaz mercan taşı (pembemsi kil yerine), ChatGPT web + gorsel/hammarket/MK05b.png; test/mrk3.test.mjs 7/7, mrk2 8/8.
- [K] Online deneme kayıtları (Firebase `kayitlar/`) 1. bilgisayarda okunamadı: firebase-tools kurulu değil + Firebase girişi yok; kurulum/giriş kullanıcı onayı bekliyor.
- [K] Donma / "Brawl Stars mantığı" planı kullanıcıya sunuldu (sunucu otoriter ağ, derleme zamanı atlas, ön yükleme, sabit adım); karar bekleniyor.

## J, K
- [~] J1 Tüm sınamalar — eşleşen 47 sınama + J1 koşusu. Düzeltilen/uyarlanan (hepsi tek tek yeniden koşuldu):
  - nml1: MSH5'ten beri rig yalnız Meshy GLB'den; sınama model gelmeden modelSay çağırıp çöküyordu → modelSay null döner,
    sınama bekler; ateş duruşu beklemesi süreye bağlı (10 sn). Gerçek döngüde her kare 50 ms dt tavanındaysa (bu makine) kare
    hızına bağlı "çizilen namlu ucu" karşılaştırması açıkça ATLANDI yazılır; mermi ↔ görünen namlu ucu sıkı kalır.
  - slh1: MSH5 davranışına uyarlandı → 30/30. uc8 (c): ısınma kuyruğu Meshy modeli gelmeden kurulmaz → model beklenir → 8/8.
  - zemt: eski kodda (9047649a) da düşüyordu. (1) Piksel farkı mantık değil tarama farkı: aynı komutlar okuma zamanına göre
    GPU/yazılımla taranır (her parça hemen okununca altısı da binde 1,2–2,4 farklı) → fark ≤ binde 5 kabul. (2) "Dörtte biri tek
    karede" ölçütü parçanın bütçeden (3 ms) pahalı olduğunu varsayar; burada parça 1 ms → asıl amaç (karede ≤ 6 ms) denetlenir. 10/10.
  - hrt1 B9: ar ile tr tuvali aynı kipte birebir aynı; GPU ile yazılım arasında harita küçültmesi %12 farklı → tuval yazılım
    taramasına sabitlendi, ölçüt birebir aynılık kaldı.
  - duman: yükleme evresi (TAK2) ve 50 ms dt tavanı 450 ms duvar saatini yiyordu → yükleme beklenir, 450 ms oyun zamanı yürünür.
  - Eski kodda da kalan: engel-bicim, ulke-cizim, yap1 #10, glg1 (h) gölge oranı 1,57. Emülatör isteyen alti ve
    cevrimici-akicilik bu makinede koşulamadı (yalnız Java 8).
- [x] J2 Deneme oyunu doğrulaması: `tam-sinama` 45/47 geçti, 0 düştü, 2 atlandı (madde 1–2 BSL1 sonrası BAŞLA seçicisi;
  madde 26 TAK4 parçalı başlatma yüzünden oyunun gerçekten başlamasını 6 sn bekliyor); `oto1` 16/16 (tank çıkışı tanısı için
  `aracOyuncuyuGeriVer` yığını kaydediliyor; yeniden koşuda düşme olmadı).
- [x] J3 Sınama becerileri `test/` altında kalıcı: otomatik oynatma `oto1` + `araclar/deneme-oto.js`, tam işlev `tam-sinama`
  + `araclar/deneme-sinama.js`, görsel karşılaştırma `gorsel`/`gorsel3d`, kare hızı `cizim`/`alti`/`cevrimici-akicilik`.
- [K] K3 Apple satıcı adı — kayıt yok; seçenekler kullanıcıya sunulacak. [K] K5 "Mirofish" nedir — sorulacak.

## Math.random (kod denetimi)
- Yeni kodda yasak. Mevcut gerçek çağrılar başlıca game.js (~72, spawnGhost dahil), anim-ek.js 9, timsah.js ~6, hava.js 6,
  ses-sentez.js 6, anim.js ~4; diğer dosyalardaki tekil eşleşmelerin çoğu "Math.random yok" yorumu. Bu oturumda eklenen kodda yok.

## Commit'ler
- 49c52105 TAK4: menü ve geçiş donmaları (Dünya Turu açılışı, Başla/Tekrar Oyna, resim çözme)
- 5de614e2 TAK4 (2) + VSL2 + deneme araçları
- 11178b6c AKS3: çevrimiçi akıcılık ölçümü (A2)
- (bu commit) SNR1: dünya kenarı şeridi dilimlendi
- VSE1: videodaki ses yığılması (deneme paketi CSP, sınırlı eski yedek, ortak son sınırlayıcı)
- (bu commit) ONY1 + ONY2: yükleme pişirmesi, çizim kodu yavaşken çözünürlük koruması, PERFORMANS-PLANI.md

## 8 Aralık 2026 — WebGL çizici, atlas, sunucu prototipi (bayraklar kapalı)
- [x] WGL1 — Canvas 2D uyumlu WebGL2 cephesi `?webgl=1` arkasında — wgl1 36/36, wgl2 10/10, wgl3 35/35; ölçüm PERFORMANS-PLANI §6.1; 8 Ara: wgl1 favicon 404'ü giderildi, canlıda bayraksız gl-tuval.js istenmiyor (Claude denetimi)
- [x] SRV6 — sabitlerin tek kaynağı (cekirdek/sabitler.js) + istemci ağ katmanı (ag-sunucu.js, `?sunucu=cf|ev|yerel|oto|wss://…`, KAPALI) + oyuncu hareketi sunucudan (tahmin/uzlaştırma, ara değerleme, çarpışma ızgarası); protokol v2; Worker yeniden yayında; MT güncellenmeli — srv6 29/29, srv7 26/26, srv1-5 geçti (f76d95a6)
- [x] SRV8 — OYUN kipi (bayrak `?sunucu=…`, KAPALI): temel hayalet (doğum, yol alanı, kovalama), düz oyuncu mermisi, mermi–duvar/hayalet çarpışması, hayalet canı/ölümü ve temas hasarı kararı sunucuda; özel silah/güç hasarı VURUS bildirimiyle; elit, boss, atıcı, toplanabilir bugünkü yolda; protokol v3; Worker yeniden yayında; MT güncellenmeli — srv8 32/32, srv9 24/24, srv1-7 geçti (e3742ef2)
- [x] TAV1 — tava: timsaha kendiliğinden vurur, 10 altın, viyak + kaçış, kıyıda 20 sn yasak; mağazada 50.000; sandıktan %2 süreli (90 sn); sahip olunan silah/tavanın süreli kopyası alınmaz — tav1 38/38, tav2 11/11
- [K] TAV1 denge sayıları (sandık %2, 90 sn, 110 px, 0,5 sn, 1,8×, 20 sn / 400 px, altın 12 sn)
- [x] TAV-S1 — tava vuruş sesi ElevenLabs'te tek kayıt (4 adaydan #4: baskın 167 Hz, 2 kHz üstü %0,1), çeşitlilik perdeden (0,92–1,08) — tavs1 9/9, sfx2, ses-sentez, sfx4, zrh1
- [x] ZTK1 — boss giriş takı: Meshy 3B model → iki kare (tak-arka / tak-on, 258×360), son köprünün tam karşısında; ayaklar katı (oyuncu, tank, mermi), ortasından geçilir, kemer oyuncunun üstünden geçer; tema başına 2B arena kapısı artık çizilmez — ztk1 15/15, kpi1 32/32 (ölçüm sırası düzeltildi), dt1 16/16, gor1c 11/11, yap1 kaydı 14 haritada güncellendi
- [x] 3.30.0 web yayını (88889d3f): TAV1, TAV-S1, ZTK1; oyun içi nota tak satırı (5 dil, EVREN); Play bekliyor ("yayınla")
- [x] BSS1 boss vuruş sesleri: dinleme tablosundan seçilen 20 kayıt oyunda (vuruş başına nida + efekt, Tiz/Pes perde, ton ±%4) — bss1 12/12, sfx3 güncel
- [x] BSS1 web'e gönderildi (kullanıcı: "Gönder"; sürüm artırılmadı, Play sonraki sürümle)
- [x] CAM1 — donmuş hayalet cam gibi kırılarak ölür: ChatGPT paftası CM01 (12 webp) + kod parçacıkları (çatlama, saçılma, zıplama, yerde kırık öbeği), camKir sesi (ElevenLabs 3 kayıt, istem A #1/#3/#4) — cam1 22/22, ses-sentez, sfx2, sfx4; web'de (kullanıcı: "İndir, sonra gönder"), Play toplu yayınla
- [x] POZ1 — Karakterler kartında her avcı kendi pozunda (poz-tablo.js, 12 avcı, 3 kostüm; yalnız kartlar, oyun/detay paneli aynı; sızıntısız pozSifirla) — poz1 11/11, NVIDIA SORUN YOK; yerel commit, web gönderimi kullanıcıda
- [x] POZ1-R2 — pozlarda tutarlılık + yazılmış silah tutuşu (gul oyunun tutuşu) + ölçülü canlılık (ortak boşta kanalları + pencereli jest, toplam ≤ 0,10 rad); kontrol.mjs 36 görünüm × 61 an, 1 sınır madde (gul k2 sağ el 2,92/3) — poz1 16/16; yerel commit, web gönderimi kullanıcıda
- [x] POZ2 — Güllü kartta yay tutan Meshy pozlu modeli (ChatGPT paftası → Meshy 3 kostüm, 90 kredi, kalan 370; `araclar/poz_kart_cevir.py`;
  tembel yükleme, iskelet pozu yedek) — `test/poz2.test.mjs` 10/10, poz1 16/16, karakter-ekrani 24/24. Not: bu bilgisayarda Blender YOK
  (0. bölümdeki yol 2. bilgisayarın); GLB işleri saf Python + Meshy Remesh ile.
- [x] POZ3 — seçilen 18 avcı kartı (Veryi, Marli, Kenit, Rani, Silsen, Serçin × 3 kostüm) ChatGPT paftası → Meshy pozlu modelle (Remesh 15K,
  kart GLB 0,72–1,12 MB; poz-tablo.js model:true; kod değişikliği yok) — `test/poz3.test.mjs` 22/22; ham `-15k.glb`ler commit dışı (karar kullanıcıda)
- [x] POZ4 — kalan 5 avcı (Beri, Fanatik, Kinkin, Kornet, Ponko × 3 kostüm = 15 model; kullanıcı: "1 a evet yap") aynı yolla: 12 avcının 36
  kartının hepsi pozlu Meshy modeli (kart GLB 0,73–0,98 MB; 450 kredi, kalan 3.690) — `test/poz4.test.mjs` 19/19; poz2 b3 bayrak kapatılarak
  iskelet yolunu sınar (10/10), poz3 22/22, poz1 16/16; web'de YAYINDA, Play 3.30.0 (79) %100 incelemede (koşu 48935266352)
- [x] JET2 — jet çanta küçültüldü ve omuzdan bele indirildi (k 0.46, dy 0), gövdesi avcının bakışıyla döner (π/2 − aci3d); 12 avcı × 6 yön
  görüntüyle seçildi — `test/jet2.test.mjs` 6/6, arc6 34/34; web'de YAYINDA (push `56e0fbe6`, kullanıcı "1 a")
- [x] DNT-A–D — Claude Fable 5.2 (API) kod denetimi: 71 bulgu; Claude API doğruladı ve düzeltti: 39 düzeltildi, 2 yanlış, 18 atlandı
  (ölçümsüz başarım/bellek, protokol), 2 denge (A11, C9), 10 sunucu bulgusu yapılmadı (yeniden yayın ister) — dnt-a, dnt-b, dnt-c 8/8, dnt-d 14/14
- [x] SUR1 — açık araçlarda (halı, motor, cip) avcı oturarak görünür; halı sürücünün altında yatay, jet aynen — sur1 8/8, jet2 6/6, arc6 34
- [x] AZR1a/b/c — 12 avcı × 10 zırh, avcıya özel 🎒 envanter, yalnız atış hasarını yutar, eskir/kırılır, pahalı onarım, dükkânda rastgele
  stok, sandık %3, 5 bölümde bir nadir sandık — azr1 11/11, azr1b 9/9, azr1c 8/8; 120 simge ChatGPT (AZ01–12)
- [x] AZR2 — sıradan/iyi zırhlar kodla 3B giyilir (`uc-avci-zirh.js`) — azr2 9/9
- [x] AZR3 — 24 nadir zırh Meshy modeli (ChatGPT AZN01–24 → Meshy 7.5 → Remesh 10K → `poz_kart_cevir.py`; `www/model/azirh-*.glb` 13 MB,
  tembel yükleme); önü göğsün önüne dayanır, yassı modeller açılır; 12 avcı × 09/10 görüntüyle denetlendi — azr3 8/8
- [x] AZR4 — nadir silahlar (Buz Kristali, Fırtına, Kuyruklu Yıldız) ve 6 takı (`avci-nadir.js`, simgeler NE01) — azr4 9/9; çeviriler 5 dil, dil TAMAM
- [K] AZR denge değerleri (HZR, HNS), A11, C9, C6, sunucu hile önleme bulguları, ham Meshy/pafta dosyaları, web ve Play yayını
- [x] YEN1 — 12 avcının 36 oyun modeli Meshy 7.5 ile yenilendi (A-poz, Remesh 15K, Meshy rig, Blender çevirici + rig aktarma; kartlar yeniden) — `test/yen1.test.mjs` 8/8
- [x] KMR1 — kamera geri çekildi (uzun kenar 1150 dünya birimi; oyun mantığı eski görüşte) — `test/kmr1.test.mjs`; S1–S4, S6 yanıtlandı (KMR2/KMR3)
- [x] B3D1/BMD1/BSM1/BTR1 — klasik boss 3B sayfa (ChatGPT paftası → Meshy → 8 yön), boss atışları 3B (küre, bumerang, meteor taşı), 3B kükreme ve
  yenilgi; 2B yedek `?boss3d=0` — b3d1, bmd1, bsm1, btr1
- [x] B3Y1 — 3B boss'ta 2B yüz ifadeleri (bekle/kovala/kırp/acı/öfke, 0,11 sn geçiş); 14 ülke sayfası — `test/b3y1.test.mjs` 7/7
- [x] B3D2 — kalan 37 ülke boss'u da 3B: 52 boss'un hepsi (klasik + 51 ülke) 8 yön × 5 ifade; BR, CO, KR, MX, PH, US, VN 25° bakışla (geniş şapka);
  IT yüzü varsayılan konumda (maske) — `test/b3d2.test.mjs` 7/7, bmd1; ham GLB/pafta/girdi commit dışı (karar kullanıcıda); POZ1–B3D2 web'de
  YAYINDA `bc44820a` (10 Ara 21:04, canlı denetim 9/9, BOSS3D 52, sayfa hatası 0)
- [x] YUZ3B — 3B yüz ifadesi (parametrik göz/kapak/kaş/ağız takımı fırınlayıcıda, `--yuz3b`, 2B izdüşüm yedek): 51 boss 3B yüzlü, IT 2B kalır; yuz3b 28/28; web'de YAYINDA `d68bdb93` (10 Ara 23:15, canlı 52/52 aynı, sayfa hatası 0); Play SRV'nin tek AAB'siyle
- [x] EFR1 — süper atışta avcının efor nidası (12 avcı × kısa/büyük, ElevenLabs; 96 adaydan ölçüyle seçildi; kullanıcı: "Sen seç, oyuna koy") `e9daf04a`
- [x] BAY1 — sunucu bayrağı varsayılan açık (oto tr > cf > ev, `?sunucu=0` kapatır), oda sürümü 3 / sv 4, versionCode 78; kural yayında (koşu 48810610281) `42b64110`
- [x] ITY1 — İtalya boss'unun yüzü de 3B (maske göz delikleri elle) `c89e0109`
- [x] KMR2 — kamera 1150 → 1050 (S1); S2 eski menzil, S4 kalsın, S6 tavan yok; ham Meshy çıktıları diskte arşivde `c7f1be43`
- [x] KMR3 — oyun kamerası 55° (S3), 45 boss 55° + 7 geniş şapkalı 25° yeniden fırınlandı, avcı atlası 55° `ebe57253`, `3ba081ab`
- [x] AGP1 — ping en üst satırda, duraklat düğmesinin solunda `dbb1e64e`
- [x] DTP1 — karakter detay paneli de pozlu `e22d123e`
- [x] TOD1 — Dünya Turu nesne ödülleri ülkeyle artar (harita parçası 100+20n para + elmas, hatıra 25+5n) `9fa28611`
- [x] BTS1 — yardımcı bot ve boss minyonuna tatlı ölüm sesi — bts1 6/6 `d95dbe87`, `1e3f6a28`
- [x] ESL1 — giriş yapılmış cihazlar arasında kayıt anlık eşitlenir (bulut-kayit.js) — esl1 13/13 `f02de281`
- [x] TOT4 — çevrimiçi oyuncular birbirinin totemini görür (tt alanı + kural) — tot4 8/8 `68f26149`
- [x] AYR1 — ayrılanlar sıralamada, geri dönüş (10 dk), koşullu birincilik ödülü 1000 altın; kural — ayr1 12/12, kurallar 44/44 `63dc9b72`, `4467b82d`
- [x] UTK1 — 51 ülkeye özgü 3B boss giriş takı (Codex paftası → Meshy → fırın), tembel yüklenir — utk1 13/13, dt1 16/16 `ceda856e`, `15d7c92a`, `58a6da0b`
- [x] TRJ1 — KMR1/KMR2/BAY1 sonrası eskimiş sınamalar; zeminde dünya dışı eski ölçek parçası yedek kalmaz — trj1 5/5, bal1 22/22 `3f589e15`; ek: gorsel kenar kuralı (market 320, tak 384), poz1 -0/0 `e8780ad9`
- [x] 3.30.0 (78) yayını (12 Ara): web canlı (e48e8c76, sayfa hatası 0), Firebase kuralları TOT4+AYR1 (koşu 48903682782), Play üretim %100 incelemede (AAB derleme 48903682609, 183,3 MB; Play koşusu 48904597942) — tam sınama 330 dosya, kalanlar sınıflandırıldı (DEVIR.md)
- [ ] fix4 sınaması: bot görünürlük referansını aynı noktada kule çizilmeden ölç (oyunda gerileme yok, ekran görüntüleri aynı)
- [ ] MT ev sunucusu protokol 8 güncellemesi (kullanıcıda)
- [x] ZYN1 — haritanın parça parça yeniden belirmesi: boyut/kademe değişiminde önbellek silinmiyor, eski ölçek parçası yedek çiziliyor — zyn1 12/12
- [x] SLS7 — çevrimiçide öbür oyuncunun atışı konum kazancıyla duyulur — sls7 8/8
- [x] SU2 — öbür oyuncu ekranda suyun üstünden kaymaz (yalnız eğri köşe kesmesinde düzeltilir; uçan araç/jet çanta etkilenmez) — su2 8/8, cevrimici-akicilik temiz
- [x] SRV12 — S3b: parabol, büyü, yuvarlanan top, dinamit atıcıları sunucuda; protokol v5; `?sunucu=`, KAPALI; Worker + İstanbul VPS yeniden yayında, MT güncellenmeli — srv12 36/36, srv12b 13/13, srv11 11/11, srv4 canlı 7/7 (iki uç)
- [x] SRV13 — S3c: yolculuk (bölgeli harita) doğumu, itme, erken dinamit itmesi sunucuda; protokol v6; `?sunucu=`, KAPALI — srv13 17/17, srv13b 12/12
- [x] SRV14 — S3d: donma, kasırga, kalkan totemi sunucuda; protokol v7; `?sunucu=`, KAPALI; Worker (b9760ce7) + İstanbul VPS yeniden yayında, MT güncellenmeli — srv14 15/15, srv14b 12/12, srv4 canlı 7/7 (iki uç); srv12b eski kodda da kararsız
- [x] SRV15+SRV16 — S4: boss (doğum, evre, kalkan, minyon, 9 vuruş, kanca çekmesi) sunucuda, hibrit oyuncu canı; protokol v8; `?sunucu=`, KAPALI; Worker (69d35df5) + İstanbul VPS yeniden yayında, MT güncellenmeli — srv15 59/59, srv15b 26/26, srv4 canlı 7/7 (iki uç); bayrak iki cihaz denemesinden sonra açılacak
- [x] ZRH2 — zırhlı hayalete vuruşta tiz demir sesi (`audio.zirh`) kaldırıldı, yumuşak hit çalar — zrh2 16/16, zir2, zrh1, sfx4
- [x] TBL1 — tablette kullanıcı denedi: "akıcı sorun kalmadı" (9 Ara)
- [x] SRV10 — S3a: ateş eden hayalet + düz düşman mermisi sunucuda (protokol v4: DMERMI, GORUS, OLAY 6; bayrak KAPALI) — srv10 36/36, srv11 11/11
- [x] ZRH1 — zırh sesi tek kayıt (zirh 5, zirhDus 1, ton ±1 yarım ton); bütün seslerde ton adım adım kayar (altın-oran sıçraması kalktı) — zrh1 7/7, sfx4 18, ses-sentez 13
- [x] SLS6 — altın toplama sesi 0,45 → 0,25, tekrar aralığı 90 → 120 ms, yedek bip 0,07 → 0,04 (8 Ara: "hala çok baskın") — sls6 5/5
- [x] VPS1 — İstanbul VPS oda sunucusu oda-tr.oyundar.net (Infrawire, Node + Caddy + systemd, yalnız anahtar), ?sunucu=tr / oto — ping ≈ 6 ms, srv4 canlı 7/7
- [x] SRV5 — Node oda sunucusuna sigortalar + deneme sayfası + --host; evdeki MT'ye kuruldu (127.0.0.1:8787), tünel kalan — srv5 4/4
- [x] SRV4 — sunucu masraf sigortaları (atılan oyuncunun bağlantısı kapanır, katılmayan 10 sn, oda 30 dk, oda adı/köken sınırı) — srv4 4/4 + canlı 7/7
- [x] DER1 — WebGL cephesinde clip(Path2D) dönüşümü unutuluyordu, yolculuk deresi görünmüyordu (telefonda bulundu) — der1 5/5, wgl1 38/38
- [x] TBL1 — zayıf tablet yavaşlığı: klasik bölüm nehir suyu deseni resim öğesinden kuruluyordu (Chrome'da her dolgu çok pahalı; nehir sahnesi CPU 4× 5,9 → 47 kare/sn), `desenKaynagi`; saklı çözünürlük kademesi sürümü; WebGL cephesinde Path2D sınır kutusu (yükl.px 2,25 M → 0,80 M), yayılmayan filtre, 256×1 radyal rampa, büyük boşaltma tanısı — tbl1 23/23, wgl1 38/38, wgl2 10/10, wgl3 35/35, der1 5/5; TABLETTE DENENMEDİ
- [x] Tanılama — kayıtlara "ekran kartı / yazılım GL / çizici" satırı (canlıda etkin) — wgl3
- [~] ATL1 — atlas aracı + kinkin ve bot (5,13 MiB) `?atlas=1` arkasında — atl1 24/24; öteki avcılar 20 MB kuralı yüzünden üretilmedi
- [~] SRV1-3 — simülasyon çekirdeği, ikili protokol, Node oda sunucusu, iki sekmeli prototip — srv1 25/25, srv2 24/24, srv3 3/3; oyuna bağlanmadı; 8 Ara: Cloudflare'de YAYINDA (deneme) https://hayalet-avcilari-oda.mahmuttari.workers.dev
- [K] `webgl` bayrağını canlıda açma; atlas kapsamı (§7); Cloudflare Workers Paid 5 $/ay (§9); sabit adımın denge etkileri (§8)
