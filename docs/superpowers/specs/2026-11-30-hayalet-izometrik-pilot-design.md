# Hayalet Avcıları — İzometrik pilot bölüm (Türkiye) — tasarım

Tarih: 30 Kasım 2026 · Durum: taslak (kullanıcı onayı bekliyor) · Dal: `ccr-e316a7ca-5sw0ow`

## 1. Niyet ve neden

Kullanıcı oyunu "Diablo 2 tarzı yatık görünüme" geçirmek istiyor (26 Kasım'daki sözü: "her şey belli bir açı ile ... yürürken
sanki 3 boyutlu bir yerde yürüyormuş gibi"). Oyunun yalnız **yatay** oynanmasını da istiyor. Bütün oyunu birden çevirmeden önce
**tek bir bölüm** bütün görselleriyle bu görünüm için yeniden üretilip yalnız o bölümde denenecek:

> "Mevut önceki son hali bozmadan bir bölümü tüm görselleri ile üretelim yatılığa uygun şekilde sadece o bölümde denene
> açalım önceki sürüm hiç bozulmadan yedekte kalsın" — kullanıcı, 30 Kasım 2026

Görünüm seçimi: **izometrik** (dünya 45° dönük, 2:1 elmas zemin). Kullanıcı eğik kamera / izometrik / tepe görünümlerini
deneme ekran görüntülerinde gördü; izometrik önerisine "İlerle" dedi.

Pilotun amacı karar vermektir: beğenilirse görünüm bütün oyuna (51 ülke, klasik bölümler, menüler) yayılır, sonra "Ülkeler
serisi" (her ülkede 10–20 bölüm, Dünya Turu damgasıyla açılır; kullanıcı kararı B) gelir. Beğenilmezse hiçbir şey kaybolmaz.

## 2. Hedefler

1. Dünya Turu **Türkiye** bölümü (ülke sırası 1, aile `KS`, yolculuk haritası 7200 × 1000, 6 bölge, 6 ünlü yapı) izometrik
   görünümde baştan sona oynanabilir: yürüme, ateş, hayaletler, yuvalar, sandıklar, ev kapısı, köprü kilitleri, boss, bölüm sonu.
2. Bölümün **bütün dik nesneleri** ChatGPT'ye izometrik açıyla yeniden çizdirilir (envanter §6). Zemin dokuları ve zemine
   gömülen küçük süsler izdüşümde doğru görünecek biçimde (tam tepeden, düz) yeniden çizdirilir.
3. **3D avcılar** (ben, bot) izometrik kamera açısıyla çizilir: yürüdükleri yöne ekranda doğru bakarlar.
4. Pilot **yalnız yatay** oynanır; telefon dik tutulursa "telefonu yan çevir" perdesi çıkar.
5. Pilot **ayrı bir deneme sayfasında** (yeni artifact adresi) açılır, doğrudan Türkiye bölümüne girer. Sayfada
   "İzometrik ↔ Bugünkü" karşılaştırma düğmesi bulunur (bugünkü görünüm bugünkü görsellerle).
6. Telefonda akıcı: hedef 60 kare/sn, 4× işlemci yavaşlatmasında bugünkü tepe görünümünden en çok %25 yavaş.

## 3. Hedef dışı

- Öbür 50 ülke, klasik bölümler, ana menü ve öbür ekranların yatay ya da izometrik düzeni.
- Çevrimiçi oyun (pilot sayfasında çevrimiçi kapalı).
- Ülkeler serisi, ilerleme ve devam mantığı.
- Play'e sürüm, mağaza görselleri.
- Hayalet, boss, para, mermi ve efekt görsellerinin yeniden çizimi (her açıdan bakılabilen görseller; olduğu gibi kalır).
- Ses ve müzik.

## 4. Kesin yasaklar (bunlardan biri olursa pilot başarısızdır, çalışsa bile)

- **Bugünkü oyunun davranışı ya da görünümü değişmez.** Play derlemesi (`www/`) pilot kodunu ve pilot görsellerini içermez;
  `www/index.html` pilot dosyası yüklemez. Var olan bütün sınamalar yeşil kalır.
- Var olan bir dosyaya dokunmak gerekirse (ör. 3D kamera açısı) değişiklik **varsayılanda etkisiz** olur ve bunu kanıtlayan
  sınama eklenir.
- Claude görsel çizmez (PIL, SVG, kod çizimi dahil); bütün yeni görseller ChatGPT'dendir (`araclar/codex_gorsel.py`).
- Play'e hiçbir şey yüklenmez; kullanıcının "yayınla" demesi gerekir.
- Gizli anahtar hiçbir dosyaya yazılmaz.

## 5. Kısıtlar ve var olan yapı

- Oyun HTML5 tuval, derlemesiz; dünya koordinatları **değişmez**; izometri çizimde ve girdi yönündedir. Pilot sayfasında
  yalnız iki oyun kuralı sarmalanır: çarpışma ayak izine iner (§9.2) ve "ekranda" denetimleri izometrik ekrana göre yapılır
  (§9.3). Bugünkü oyunda (`www/`) ikisi de olduğu gibi kalır.
- Çizim `game.js` `render()` içinde ~40 katman; katmanlar dünya koordinatında çizer. Kamera `game.camera`, görüş `game.W/H`
  (dünya birimi), temel dönüşüm `dpr × viewScale`.
- Engeller önbellekli çizilir (`engeller.js engelleriCiz`, `o._resim`); zemin 512'lik parçalarda (`zemin-katmani.js`, ZEM-T ile
  adım adım).
- 3D avcılar `uc-avci.js`te Three.js ile pişirilir; kamera `OrthographicCamera`, konum `(0, 110, 60)` (≈47° yukarıdan, önden),
  16 yön (`DIR_SAY`), pişmiş duruş önbelleği.
- Görseller `www/gorsel/*.webp`, liste `gorsel/liste.js` (`GORSEL_LISTESI`), ülke resimleri ülke belli olunca yüklenir (YUK1).
- Kod Codex (GPT) ya da Evren'e yazdırılır; Claude şartname, inceleme, sınama, commit (CLAUDE.md iş bölümü).
- Deneme sayfası artifact olarak yayımlanır (`araclar/deneme_hazirla.py` görselleri pakete gömer).

## 6. Türkiye bölümünün görsel envanteri (ölçüldü, 30 Kasım)

Kamera haritayı gezerken çizimin istediği anahtarlar (89). İzometrik pilotta yeniden çizilecekler:

| Grup | Anahtarlar | Haritada |
|---|---|---|
| Ülke objeleri | `ulke-TR-1`, `ulke-TR-2` | 22 (obje1 5, obje2 17) |
| Ünlü yapılar | `yapi-TR-1` … `yapi-TR-6` (Ayasofya, Selimiye, Galata, Kız Kulesi, Celsus, Pamukkale) | 6 |
| Aile KS duvarı | `aile-KS-duvar`, `aile-KS-kule` | 4 duvar |
| Süsler (donatı) | `donati-balkabagi`, `-cali`, `-fici`, `-mum`, `-orumcek`, `-saman`, `-tabela`, `-tas`, `-yaprak` | 34 |
| Saklanma çalısı | `cali` | 2+ |
| Sandık | `sandik-kapali/acik`, `sandik-kucuk-acik`, `pr-sandik-*` (taban/kapak) | 2 |
| Ev | `pr-ev-KS-taban` | 1 |
| Hayalet yuvaları | `yuva-izbe`, `yuva-kuyu`, `yuva-mezarlik` (+ `an-yuva-duman`, `an-yuva-sis` kalır) | 3 |
| Köprü ve arena | `yolA-KS-kopru-acik`, `yolA-KS-kopru-kapali`, `yolA-KS-arena` | 5 geçit |
| Tabela | `tabela-1`, `tabela-2` | — |
| Şelale, lav | `an-selale2-*`, `an-selale3-*`, `an-lav-*` | — |
| Diken | `tema3-diken`, `tema3-diken-taban` | 9 |
| Zemin (tam tepeden, düz) | `aile-KS-zemin`, `aile-KS-kenar`, `zemin-yol-tas`, `zemin-catlak-tas`, `dere-su`, `yol-nehir-ortak` | — |
| Zemin süsleri (düz çıkartma) | `sus-basamak`, `-cakil`, `-cicek`, `-cimen`, `-cimen-serit`, `-kaya`, `-su-birikintisi`, `-uzun-cimen`, `-yosun`, `dere-sus-1…6` | — |

Kalanlar (yeniden çizilmez): hayalet ve boss resimleri ile animasyonları, `hatira-*`, `an-fare`, `an-yarasa`, para ve UI.

## 7. Yaklaşımlar

| Yaklaşım | Ne | Bedel | Karar |
|---|---|---|---|
| A. Eğik kamera | Dünya dönmez, zemin dikeyde basılır, bugünkü görseller dik durur | En ucuz; ama "Diablo" hissini tam vermez | Kullanıcı izometriği seçti |
| **B. İzometrik, 2B resimler** | Dünya 45° döner (2:1), zemin izdüşümlü, dik nesneler izometrik resimlerle ayak noktasına oturur, derinliğe göre sıralanır | Görsellerin izometrik açıyla yeniden çizimi; girdi çevirisi | **Seçildi** |
| C. Gerçek 3D dünya (Three.js) | Bütün dünya 3D model | ChatGPT 3D model üretmez; bütün içerik baştan; aylar | Reddedildi |

Deneme kanıtı: `S/yatik/` atılacak denemesi (oyunun kendi çizimiyle iki geçiş: izdüşümlü zemin + kaydırılmış dik nesneler)
çalıştı, sayfa hatası yok; izometrik kipte 33 ms/kare (genişletilmiş çizim alanı yüzünden), tepe ve eğikte 16,7 ms.

## 8. Kullanıcının kararları (olduğu gibi)

- Görünüm **izometrik**.
- Oyun **yalnız yatay**.
- Önce **tek bölüm**, bütün görselleriyle yeniden üretilmiş, yalnız o bölümde deneme.
- Bugünkü sürüm (3.22.1, commit `95d3c61` ve Play'deki 62) **hiç bozulmadan yedekte**.
- Sonraki iş: Ülkeler serisi (B: Dünya Turu damgasıyla açılır, ülke başına 10–20 bölüm).

## 9. Tasarım

### 9.1 Yalıtım (bugünkü oyun bozulmaz)

- Pilotun kodu ve görselleri **`hayalet-avcilari/pilot/`** altında: `pilot/izo-*.js`, `pilot/gorsel/*.webp`,
  `pilot/gorsel/liste.js`, `pilot/index.html` (pilot sayfa iskeleti). `www/` altına pilot dosyası girmez; Android derlemesi
  (`www/` kopyalar) pilotu hiç görmez.
- Pilot sayfası bir araçla kurulur (`araclar/pilot_hazirla.py`): `www/` kopyası + `pilot/` dosyaları; `deneme_hazirla.py`
  gibi görselleri pakete gömer; ayrı bir artifact olarak yayımlanır.
- Pilot modülleri oyunun genel işlevlerini **sarmalar** (deneme `yatik-deneme.js` gibi: `render`, `update`,
  `readKeyboardInput`), `game.js`'i değiştirmez.
- Var olan dosyada değişiklik yalnız 3D avcı kamerası için gerekebilir (§9.6); varsayılanı değiştirmeyen bir seçenek olarak.

### 9.2 İzdüşüm

- Dünya → ekran: `M = T(merkez) · Z · S(1, 0.5) · R(45°) · T(−merkez)`; `Z` yakınlaştırma (aşağıda). Merkez avcıdır;
  kamera avcıyı ortalar (oyunun `game.camera`sı oyun mantığında olduğu gibi kalır).
- **Zemin geçişi** M ile çizilir: zemin dokusu, zemin katmanı parçaları (yollar, düz süsler), su, göl, nehir, lav, diken
  tabanı, köprü güvertesi, yanık izi, ayak tozu, efektler.
- **Dik geçiş:** her dik nesne izometrik resmiyle, ayak noktası M ile izdüşürülmüş yere oturtularak, **basılmadan** çizilir;
  sıralama izdüşümlü ayak noktasının ekran y'sine göre (eşitlikte x). Dik nesneler: §6'daki objeler, yapılar, süsler, çalı,
  sandık, ev, yuva, tabela, köprü korkulukları ve kuleleri, hayaletler, boss, paralar, mermiler, bot, avcı.
- **Boy ve ayak izi (kurucu sorusu 1, Claude'un kararı):** bugünkü çarpışma kutuları ayak izi değil, önden resmin ekranda
  kapladığı alandır (`objeKutusuUydur`, boy `OBJE_HEDEF_BOY` tablosundan; avcı ≈68 birim; yalnız ev alttaki %42'yi kullanır).
  Kutu ayak izi sayılsaydı izometrik nesneler iki kat büyürdü (Galata 218 → ≈450). Karar:
  - izometrik resim **bugünkü ekran boyuyla** çizilir (boy tablosu aynen; resim boyuna göre ölçeklenir, taban ortası nesnenin
    ayak noktasına oturur);
  - **pilotta** çarpışma, izometrik resmin taban elmasından çıkarılan **gerçek ayak izidir** (Diablo'daki gibi uzun yapının
    arkasından yürünür). Bu yalnız pilot sayfasında, çarpışma işlevlerini sarmalayarak yapılır; `game.js` ve bugünkü oyun
    değişmez. Ayak izi her resim için kesimde ölçülüp `pilot/gorsel/liste.js`e yazılır (§9.5); ayak izi kutuyu aşamaz.
  - Yolculuk yerleşimi (yapıların, objelerin yerleri) bugünkü kutularla yapılır; ayak izi kutunun içinde kaldığı için yerleşim
    çakışmaz.
- **Harita dışı** koyu sis (Diablo'daki karanlık), mor zemin görünmez.
- **Yakınlaştırma (Z) ve görüş (kullanıcı, 30 Kasım: "Ekran çok kalabalık bence biraz daha uzaktan bakılmalı tuşlar biraz
  küçülmeli"):** yatay telefonda kamera bugünkünden yaklaşık %34 uzakta: görüş ölçeği 0,66 (915 × 412 CSS px ekranda
  ≈1386 × 624 dünya birimi), avcı ekran yüksekliğinin yaklaşık %12'si. Deneme sayfası (sürüm 12) bu ölçekle; pilot bu
  değerden başlar, kesin ayar kurucunun.

### 9.3 Girdi

- Joystick ve klavye **ekran yönüne** göre çalışır: ekran yönü `(sx, sy)` M'nin doğrusal kısmının tersiyle dünya yönüne
  çevrilir, büyüklük korunur. Nişan ve otomatik hedefleme dünya koordinatında kalır.
- **"Ekranda" kuralları izometrik ekrana göre (kurucu sorusu 2, Claude'un kararı):** görüş dışında hasar yok
  (`gorunurPencereDisi`), otomatik nişan (`nearestGhost`), bomba hedefi ve `onScreen` denetimleri bugün dünya eksenli
  `game.camera` dikdörtgenini kullanıyor. Pilotta bunlar sarmalanıp izometrik ekranın dünyadaki karşılığına (dönük dörtgen)
  göre karar verir: oyuncunun gördüğü hayalet vurulur, görmediği vurulmaz. `game.js` değişmez.
- Avcının sağa/sola bakışı ve 3D yönü ekrandaki hareket yönüne göre olur.

### 9.4 Yatay ekran

- Pilot sayfası yalnız yatay: dik tutulunca tam ekran "📱↻ Telefonu yan çevir" perdesi, oyun duraklar.
- HUD, joystick ve çanta yatay telefonda **küçük** (kullanıcı geri bildirimi, aynı gün): bugünkü
  `@media (orientation: landscape) and (min-width: 700px)` kuralı telefonda da tablet boylarını veriyordu (joystick 136,
  çanta 92, güç düğmesi 60 px). Pilotta `(orientation: landscape) and (max-height: 540px)` için joystick 104 px (topuz 40),
  çanta 68 px, güç düğmesi 44 px, kenar payı 18/14 px. Deneme sayfası sürüm 12'de denenen değerler bunlar. Pilot sayfası açılınca doğrudan Türkiye bölümü başlar; bölüm bitince ya da avcı ölünce
  basit bir perde: "Tekrar oyna" ve "Görünüm: İzometrik ↔ Bugünkü".
- **Görünüm değiştirme (kurucu sorusu 3, Claude'un kararı):** canlı geçiş yok. Düğme duraklatma ekranında ve bölüm sonu
  perdesinde durur; basılınca bölüm öbür görünümde **baştan** başlar (iki görsel takımı ve iki 3D önbelleği aynı anda tutulmaz).
- **Başlangıç donanımı (kurucu sorusu 5, Claude'un kararı):** pilot sayfasının kaydı kendine aittir (ayrı artifact adresi,
  ayrı tarayıcı deposu). Avcı Kinkin, bot pilotta ücretsiz yanında (bot da izometrik çizilsin diye), 3 can, yükseltme yok.

### 9.5 Görseller (ChatGPT)

- Yeni istem dosyası `gorsel/CHATGPT-ISTEMI-IZO.md`; paftalar `I01`… Her paftanın başına ortak üslup bloğu:
  klasik izometrik aksiyon RPG'nin önceden işlenmiş, el boyaması görünümü; **standart 2:1 izometrik açı** (kamera 30° yukarıdan,
  45° köşeden); ışık sol üstten; nesne saydam zeminde, tabanı kendi izometrik elmasının üstünde durur, gölge yok (gölgeyi kod
  çizer); bugünkü renk dili (zemin sakin, karakterler okunaklı); hiçbir oyunun adı geçmez.
- Zemin paftası `I01`: dikişsiz tekrarlayan, **tam tepeden** düz dokular (izdüşüm onları izometriğe çevirir).
- Zemin süsleri paftası: tam tepeden düz çıkartmalar.
- Yön gerektirenler (duvar, köprü, arena kapısı): dünya x ekseni boyunca uzanan nesne ekranda sol üstten sağ alta (↘) iner;
  resim bu yönde çizilir. Dünya y ekseni boyunca uzanan duvar için ikinci yön (↙) paftası.
- Kesim: `araclar/gorsel_kes.py` pilot çıktısını `pilot/gorsel/`e yazacak biçimde genişletilir (ya da ayrı `pilot_kes.py`);
  her resmin taban çizgisi ve elmas genişliği ölçülüp `pilot/gorsel/liste.js`e yazılır.
- Pilot anahtarları `izo-` önekli (`izo-ulke-TR-1`, `izo-yapi-TR-6`…); pilot çizici bugünkü anahtarı izo karşılığına çevirir,
  karşılığı yoksa bugünkü resmi kullanır (eksik resim oyunu bozmaz).
- Tahmini pafta sayısı: 8–9 (Ülke objeleri + yapılar 2, duvar/kule/köprü/arena 2, süsler 2, sandık/ev/yuva/tabela 1, zemin 1,
  zemin süsleri 1). Sandık kapağı ve ev için parçalı resimler (taban/kapak) bugünkü SND düzeniyle.
- **Üslup onayı (kurucu sorusu 4, kullanıcının kararı):** "Önce ilk paftayı göster, onaylayınca devam et". İlk pafta `I01`
  Türkiye'nin altı ünlü yapısıdır; kullanıcı onaylamadan öbür paftalar üretilmez. Onay sonrası üslup bloğu ve taban kuralı
  öbür paftalarda aynen kullanılır.

### 9.6 3D avcılar

- Pilotta Three.js kamerası izometrik açıya alınır (≈30° yukarıdan) ve modelin yönü 45° kaydırılır; pişmiş duruş önbelleği
  pilot açısı için ayrı anahtarla tutulur.
- `uc-avci.js`e varsayılanı değiştirmeyen bir "kamera açısı" seçeneği eklenir (yalnız pilot çağırır); var olan 3D sınamaları
  (uc-avci, uc3k, uc8, pis1, gorsel3d) değişmeden yeşil kalır.

### 9.7 Başarım

- İzometrik çizim alanı, ekran köşelerinin dünyadaki karşılıklarından hesaplanır (gereksiz geniş alan yok).
- Dik nesneler kendi önbellekli resimlerinden doğrudan basılır (deneme gibi her nesne için `engelleriCiz` çağrılmaz).
- Zemin parçaları (ZEM-T) izdüşümle çizilir; parçalar adım adım kurulmaya devam eder.
- Ölçüm: haritanın baştan sona gezintisi, 1× ve 4×, kare başına süre; hedef §2.6.

### 9.8 Sınama

- Yeni `test/pilot-izo.test.mjs` (pilot sayfası kurulur, yatay 844 × 390):
  - izdüşüm ve girdi çevirisi gidiş-dönüş tutarlı (dünya → ekran → dünya);
  - ekranda "yukarı" joystick avcıyı ekranda yukarı götürür;
  - derinlik sırası: önde duran nesne arkadakinin üstünde çizilir;
  - pilotta uzun yapının arkasından yürünür (ayak izi çarpışması), ayak izinin içine girilemez; bugünkü sayfada çarpışma aynı;
  - izometrik ekranda görünen hayalet vurulur ve otomatik nişana girer, ekran dışındaki girmez;
  - Türkiye bölümünün bütün izo resimleri yüklü (eksik `izo-` anahtarı yok);
  - dik tutulunca "yan çevir" perdesi, yatayda yok;
  - bölüm baştan sona oynanabilir (otomatik yürüyüşle bölge geçitleri, boss, bölüm sonu) ve sayfa hatası yok.
- Var olan bütün sınamalar yeşil; `www/index.html` pilot dosyası yüklemez (sınama).
- Görsel sınama: `test/gorsel.test.mjs` kurallarının pilot karşılığı (kenara değmeyen, saydam zeminli resimler).

### 9.9 Teslim

- Pilot dosyaları bu dalda commit'lenir (`pilot/`, araçlar, istem dosyası, sınamalar); `www/` değişmez (3D kamera seçeneği
  dışında).
- Pilot sayfası yeni artifact adresinde; bugünkü deneme sayfası (sürüm 11, yatık görünüm düğmeli) olduğu gibi kalır.
- Kullanıcı pilotu dener; karar: yay / düzelt / bırak.

## 10. Kurucuya bırakılanlar

- Yakınlaştırma Z'nin ve izometrik ölçeklerin kesin değerleri (§9.2 hedefleri içinde).
- Pafta düzeni ve sırası, kesim aracının biçimi.
- Pilot sayfasının görsel ayrıntıları (perde, düğme).
- Başarım ayrıntıları (§9.7 hedefleri içinde).
- Codex istemlerinin bölünmesi ve sırası.
