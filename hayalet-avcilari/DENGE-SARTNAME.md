# Hayalet Avcıları — DENGE ŞARTNAMESİ (DNG2, hedef sürüm 3.22.0)

Hazırlanış: 28 Kasım 2026. Dayanaklar: `ekonomi-raporu.md` (kısaca **E§n**), `sektor-raporu.md` (**S§n**), kod okuması.
Yeni ölçüm yapılmadı; "sonrası" sütunları **tahmindir** ve öyle işaretlidir.
Satır numaraları çalışma ağacının 28 Kasım 19:20 hâline göredir (rapordaki HEAD satırlarından yaklaşık +43 kaymış);
bağlayıcı olan satır değil, yanında yazan **sabit/işlev adıdır**. Etiketler: **K0** = karar beklemez, hemen uygulanır;
**K1/K2/K3** = §5'teki karara bağlı (iki seçeneğin değeri de yazılı; karar gelmezse **önerilen** uygulanır).

Kullanıcının isteği (kelimesi kelimesine): "Bu bonuslar çok aşırı etkiliyor. Hızlanmalar makul bir şekilde artsın. Hızlanma
geliştirmeleri de yine makul bir şekilde artmalı. Bot ve petler çok pahalı olsun. Bunları alabilmek için çok fazla emek verilsin."

## 1. Hedefler (dört istek → ölçülebilir hedef)

**Gelir ölçeği (bütün "emek" hesaplarının birimi).** Ölçülen toplanan para hızları (E§5a, yolculuk haritası) ve gerçek
kayıtlar (E§6) birleştirilerek dört oyuncu profili tanımlandı:

| Profil | 💰/dk | Dayanak |
|---|---|---|
| Medyan oyuncu | **150** | L1 sv0 ölçümü 146 💰/dk; 1 Kasım sonrası oyunların %74'ü 1. bölümde bitiyor, medyan oyun 98 💰 |
| Üst çeyrek | **250** | p75 oyun 242 💰 (L2-3); 146 (L1 sv0) ile 419 (L5 sv5) arası ara değer — **tahmin** |
| İleri (≈p90) | **400** | L5 sv5 ölçümü 419 → hız değişikliği sonrası ≈ 400 (§3) |
| Usta | **1.600** | L20 sv10 ölçümü 1.764 → sonrası ≈ 1.620 (§3) |

Günlük oyun süresi ölçütü: arcade medyanı ≈ 13 dk/gün, günde ≈ 4 oturum (S§1.2). "Bir anlamlı ödül ≈ 13 dk oyun" (S çıkarım E).

| # | İstek | Hedef | Bugün | Dayanak |
|---|---|---|---|---|
| H1 | "Bonuslar çok aşırı etkiliyor" | Güç açıkken anlık hasar/atış çarpanı **≤ ×2,0**, atış hızı çarpanı **≤ ×1,75**; güçlü etkiler **6-10 sn**, hafif etkiler **≤ 12 sn**, mıknatıs 15 sn; bir bölümde gücün açık kaldığı süre **≤ %25** | Veryi ×3 (ölçüm ×2,14), Ponko ÷3 (ölçüm ×3,04); 8-20 sn; L20'de bölüm başına ≈ 12 yıldız → güç neredeyse hep açık | E§3, E§5c; S§2.1 (güçlü etkiler 10 sn), S§2.4 (Energy Drink 3 kat → 2 kat) |
| H2 | "Hızlanmalar makul artsın" | Geçici hız **×1,4**, 10 sn | ×2,0, 15 sn | S§2.4-2.5 (geçici hız +%20-28), S§3.4 (bölüm içi tavan +%50) |
| H3 | "Hızlanma geliştirmeleri makul artsın" | 10 seviyede toplam **+%40**, azalan getiri (6,6,5,5,4,4,3,3,2,2); geçici × kalıcı bileşik tavan **taban × 1,8**; Kinkin sv0'ın ortalama hayalete hız oranı her bölümde **≥ 1,2** | sv başına sabit +24 px/sn → sv10'da **+%125**; güçle birlikte ×4,5 (864 px/sn); L20 b6'da sv0 oranı 0,95 | E§4; S§3.1-3.2 (kalıcı hız +%10…+%60), S§3.5 (sert/yumuşak tavan), S§3.6 (azalan getiri) |
| H4 | "Bot ve petler çok pahalı, çok emek" | İlk pet: medyan oyuncuya **≥ 1 saat**; en pahalı pet ve bot: medyana **≥ 5 saat**, üst çeyreğe **≥ 3 saat**; İkinci Bot: ustaya bile **≥ 2 saat**, medyana **≤ 40 saat** (üst sınır) | Kedi 300 💰 = medyana 2 dk; ilk bot bedava; İkinci Bot 100.000 | E§2f-2g, E§7.9, E§7.11; S§4.4 (40 saatlik açılma tepki topladı, %75 indirildi), S§4.6 (fiyat merdiveni 140 kat) |
| H5 | Çocuk oyuncu: erken tempo bozulmasın | İlk 5 bölümde hiçbir şey zorlaşmaz; ucuz basamaklar (50-800 💰 yükseltmeler) aynen kalır | — | E§6 (oyunların %98'i ≤ 5. bölümde bitiyor), S§5.1 (sürekli küçük başarı), S§4.1 (S eğrisi: başta hızlı) |

Bölüm süresi hedefi değişmez: 1-3,5 dk (ölçüm sv5-sv10: 65-204 sn; S çıkarım A ile uyumlu). Bölüm süresinin tabanı doğum
hızıdır (E§7.2), bu şartname ona dokunmaz.

## 2. Değişiklik tablosu

Öneri: bütün yeni sayılar `game.js`'te `CHAR_POWERS`'ın hemen üstüne konacak tek bir `const DENGE = {…}` nesnesinde toplanır
(test oradan okur, §7). Aşağıdaki "yeni" değerler o nesnenin alanlarıdır.

### 2a. Güçler (H1, H2)

| Etiket | Yer | Sabit | Eski → Yeni | Gerekçe | Beklenen etki |
|---|---|---|---|---|---|
| K0 | game.js:1260 `CHAR_POWERS.kinkin.duration` | süre | 15000 → **10000** | H2 | hız gücü bölümün ≤ %15'i |
| K0 | game.js:7431 `speedMul` | Kinkin hız çarpanı | 2.0 → **`DENGE.gucHiz` = 1.4**, sonra tavan (2b) | S§2.4-2.5 | 192 → 269 px/sn (eski 384) |
| K0 | game.js:1261 `veryi.duration` | süre | 12000 → **10000** | S§2.1 | — |
| K0 | game.js:8837 `dmgCarpani += 3 - 1` | Veryi hasar | ×3 → **×2** (`+= DENGE.gucHasar - 1`, 2) | E§5c ×2,14; S§2.4 | öldürme hızı kat ortalaması ≈ ×1,6 (can 1-8 için atış sayısı oranı), en çok ×2,0 |
| K0 | game.js:1265 `ponko.duration` | süre | 12000 → **10000** | S§2.1 | — |
| K0 | game.js:7968 `hizCarpani += 3 - 1` | Ponko atış | ÷3 → **÷1,75** (`+= DENGE.gucAtis - 1`, 1.75) | E§5c ×3,04 | doymuş sahnede ×1,75; 60 ms alt sınır aynen |
| K0 | game.js:1262 `kornet.duration` | Üçlü Atış | 15000 → **12000** (3 mermi aynen) | hafif etki | — |
| K0 | game.js:1268 `beti.duration` | Lolipop (5 mermi) | 15000 → **10000** (desen aynen) | kalabalıkta 5 vuruş: güçlü sınıf | — |
| K0 | game.js:1270 `silsen.duration` | Çiçek Halkası | 12000 → **10000** (8 yön aynen) | aynı | — |
| K0 | game.js:1271 `sercin.duration` | Güdümlü Tüyler | 15000 → **12000** | hafif etki | — |
| K0 | game.js:1266 `gul.duration` | Patlama Vuruşu | 15000 → **12000** (90 px, hasar aynen) | hafif etki | — |
| K0 | game.js:1264 `kent.duration` | Hayalet Modu (yenilmezlik) | 8000 → **6000** | S§2.1 (6-10 sn), kodun kendi notu "kısa, OP" | — |
| K0 | game.js:1267 `rani.duration` | Şifa Kalbi | 18000 → **12000** (5 sn aralık aynen) | 3 can = tam iyileşme | güç başına en çok **2** can (eski 3) |
| K0 | game.js:1269 `fanatik.duration`; game.js:7831 ve 7909 `pulseTimer >= 0.5` (tek kişilik ve çevrimiçi kopya; ikisi birlikte) | Tornado Tekme | 12000 → **8000**; darbe aralığı 0,5 → **0,75 sn** | alan hasarı sınırsız hedef | hayalet başı 2·hasar/sn → 1,33·hasar/sn |
| K0 | game.js:1263 `mark.duration`; game.js:8117 `magnetR` | Dev Mıknatıs | 20000 → **15000**; yarıçap 5000 → **600 px** (hız 420 aynen) | E§7.8: toplama oranı %43-69 → mıknatıs geliri ≈ 2 katına çıkarıyor | hâlâ ekranın tamamını çeker (görüş yarısı 422 px), haritanın tamamını değil |
| K0 | game.js:8713 `Math.random() < 0.04` (iki dal) | güç yıldızı olasılığı | %4 → **%2,5** (`DENGE.gucDusme`) | H1: L20'de ≈ 12 yıldız/bölüm | L20'de ≈ 4-5 yıldız/bölüm |
| K0 | game.js:8713 tek kişilik dalı + `getActivePower` (1291) | yeni: bekleme | güç bittikten sonra **20 sn** normal hayaletten yıldız düşmez (`DENGE.gucBekleme` = 20000; bitiş anı `game.gucBitis`'e yazılır; yalnız tek kişilik) | H1: açık kalma ≤ %25 | döngü ≈ 10 sn güç + 20 sn bekleme + ≈ 30 sn şans → açık kalma ≈ %15-20 (türetilmiş) |
| K0 | game.js:8663 boss yıldızı | — | **değişmez** (boss her zaman 1 yıldız; beklemeye bakılmaz) | boss ödülü "anlamlı an" | — |

### 2b. Hız (H3)

| Etiket | Yer | Sabit | Eski → Yeni | Gerekçe | Beklenen etki |
|---|---|---|---|---|---|
| K0 | game.js:6586 `computeStats` → `speed` | kalıcı hız | `c.baseSpeed + u.speed * 0.4` → **`c.baseSpeed * (1 + DENGE.hizYuzde[min(sv,10)] / 100)`**, `hizYuzde = [0, 6, 12, 17, 22, 26, 30, 33, 36, 38, 40]` | S§3.2 (HoloCure +%60/10 sv), S§3.1 (+%10), S§3.6 | Kinkin: 192 · 203,5 · 215,0 · 224,6 · 234,2 · **241,9** (sv5) · 249,6 · 255,4 · 261,1 · 265,0 · **268,8** (sv10). Eski sv5 312, sv10 432 |
| K0 | game.js:7431-7433 | bileşik tavan | yok → kullanılan hız **`min(player.speed × speedMul, CHARACTERS[charKey].baseSpeed × 60 × DENGE.hizTavan)`**, `hizTavan = 1.8` | S§3.5 (Dota sert kırpma; LoL sınırı tabanın %17-51 üstü) | Kinkin güçle: sv0 268,8 · sv5 338,7 · sv6+ **345,6** (tavan). Eski en çok 864 |
| K0 | game.js:2129 `UPGRADES.speed.costs` | fiyat | **değişmez** (50…24.000; toplam 48.750) | erken basamak ucuz kalır (H5); S§3.2: HoloCure +%60 için 130.650 | sv1 = 50 💰 = medyan oyunun yarısı |
| K0 | game.js:8559 `hizTaban` | hayalet hızı tavanı | `50 + L·6` → **`min(130, 50 + L·6)`** (L ≥ 14'te sabit; yolculuk erken bölüm tablosu aynen) | E§7.7, E§4: oyuncu tavanı 432 → 269 inince oran korunmalı | ortalama hayalet en çok 140 (b6: 157,5; arena 161): Kinkin sv0 oranı ≥ **1,22**, sv10 ≥ 1,71; Veryi sv0 ≥ 0,99 |
| K0 | game.js:8425 ve 4956 (kurucu devri) | boss hızı | `38 + L·5` → **`min(150, 38 + L·5)`** (L ≥ 23'te sabit) | aynı | Kinkin sv0 boss'tan her bölümde hızlı |
| K0 | game.js:8453 `minyonHiz` | minyon hızı | `90 + L·5` → **`min(165, 90 + L·5)`** (L ≥ 15'te sabit) | E§4: L20 minyon 190 ≈ Kinkin sv0 192 | oran ≥ 1,16 |
| K3 | game.js:6588 `fireDelay` | atış hızı yükseltmesi | **A (önerilen): değişmez.** B: `round(taban × (1 − 0,05·sv))`, alt sınır 250 ms | §5 K3 | B'de Kinkin sv10 150 → 300 ms |

Bot (oyuncu hızı × 0,95), pet (× 1,0-1,25) ve seyirci (× 1,4) `player.speed`'i kullandığı için kendiliğinden yeni eğriye uyar;
ayrıca değişiklik gerekmez. Karakter ekranındaki hız çubuğu (6072, `karakterStatEnBuyuk`) `computeStats`'tan okur.

### 2c. Fiyatlar (H4)

| Etiket | Yer | Sabit | Eski → Yeni | Gerekçe | Beklenen etki |
|---|---|---|---|---|---|
| K2 | pet.js:20 `PETLER.kedi.cost` | Kedi | 300 → **12.000** (B: 30.000) | H4; E§7.11 | medyan 80 dk |
| K2 | pet.js:21 `PETLER.kopek.cost` | Köpek | 600 → **30.000** (B: 75.000) | H4 | medyan 200 dk |
| K2 | pet.js:22 `PETLER.kus.cost` | Kuş | 900 → **60.000** (B: 150.000) | H4 | medyan 400 dk |
| K0 | pet.js:22 `PETLER.kus.hasar`, `.ara` | Kuşun gücü | hasar 1 → **2**, aralık 0,7 → **0,8 sn** | E§7.11: en pahalı pet en zayıftı (1,43 hasar/sn) | hasar/sn: Kedi 1,82 < Köpek 2,00 (+sersemletme) < Kuş **2,50** (+uçar): fiyat sırası = güç sırası |
| K1+K2 | game.js:6299 listesine yeni satır, `save.bot1` | 🤖 Yardımcı Bot (ilk bot) | bedava → **A (önerilen): 60.000 💰** (K2-B: 150.000); `DENGE.botDeneme = 5`: ilk 5 bölümde herkese bedava gelir. **B: bedava kalır** | §5 K1 | A: medyan 400 dk |
| K1 | game.js:9003 `spawnBot` | botun doğması | koşulsuz → **A:** `if (save.bot1 \|\| game.level <= DENGE.botDeneme)` bot kurulur; aksi `game.bot = null`. İkinci bot: `save.extraBot && save.bot1`. Dünya Turu'nda `game.level` ülke sırası olduğundan orada bot **her zaman** gelir (koşula `\|\| game.dunyaTuru` eklenir). **B:** değişmez | H5: oyunların %98'i ≤ 5. bölüm (E§6) | A: 6. bölümden itibaren bot yalnız satın alanlarda |
| K1 | game.js:9057 `dmg: 1 + floor(L/5)` | bot hasarı | **A: değişmez** (paralı ürünün değeri). **B:** `1 + floor(L/10)` | E§7.5: L20'de bot 6,67 hasar/sn = sv0 Kinkin'in 4 katı | B: L20'de 4,0 hasar/sn |
| K2 | game.js:6299 `extraBot.cost` | İkinci Bot | 100.000 → **250.000** (B: 500.000); K1-A'da düğme `save.bot1` yokken kapalı ("Önce Yardımcı Bot") | H4 | usta 156 dk, medyan 27,8 saat |
| K0 | game.js:6300 `extraHeart.cost` | Fazladan Kalp | **değişmez** (80.000) | istek kapsamı dışı | — |
| K0 | game.js:8700-8710, 8655 | hayalet/boss parası, bölüm bonusu | **değişmez** | Gelir tarafına dokunmak gerekmedi: ucuz basamaklar (50-800) medyan gelirle 1-8 oyunda alınıyor; pahalı ürünler bilerek uzak | — |

Mağaza düğmesi (K1-A): 6312-6330'daki efsane özellik döngüsüne `{ key: "bot1", ad: "🤖 Yardımcı Bot", desc: "6. bölümden
sonra da yanında savaşır. (İlk 5 bölümde herkese gelir.)", cost: DENGE.bot1Fiyat }` satırı `extraBot`'tan **önce** eklenir;
metinler dört dilde çevrilir. 6. bölüme botsuz giren oyuncuya bir kez kısa bildirim: "🤖 Bot burada ayrılıyor. Mağazadan
kalıcı alabilirsin."

## 3. Etki tablosu

### 3a. Bölüm süresi ve gelir (yolculuk, Kinkin, bot açık; "öncesi" = E§5a ölçümü, "sonrası" = tahmin)

Tahmin yöntemi: `T' = T + 0,5 × (T − doğum tabanı − boss süresi) × (eski hız / yeni hız − 1)`; yani tabanın üstündeki sürenin
yarısı yürüyüş sayıldı. Hız oranı sv5'te 312/241,9 = 1,29, sv10'da 432/268,8 = 1,61. 💰/dk = eski × T/T'. Güç değişikliklerinin
doğal oyundaki etkisi ölçümde ×1,00-1,11 olduğu için (E§5c) süreye katılmadı. Belirsizlik ≈ ±%15; n = 1 ölçüme dayanır.

| L | sv | Süre öncesi (sn) | Süre sonrası (sn) | 💰/dk öncesi | 💰/dk sonrası | Not |
|---|---|---|---|---|---|---|
| 1 | 0 | 122,9 | 122,9 | 146 | 146 | değişmez (H5) |
| 1 | 5 | 87,9 | ≈ 94 | 164 | ≈ 153 | |
| 1 | 10 | 71,5 | ≈ 80 | 228 | ≈ 204 | |
| 5 | 0 | 345,2 | 345,2 | 226 | 226 | değişmez; deneme botu 5. bölümde hâlâ var |
| 5 | 5 | 69,9 | ≈ 73 | 419 | ≈ 400 | |
| 5 | 10 | 65,4 | ≈ 72 | 362 | ≈ 330 | |
| 10 | 0 | 280,0 | 280 (bot varsa) | 389 | 389 | K1-A'da botsuz sv0: belirgin daha uzun (bot bu noktada toplam hasarın ≈ %71'i) — bkz. §4d |
| 10 | 5 | 93,6 | ≈ 100 | 704 | ≈ 660 | bot payı ≈ %20 (4 / 20 hasar/sn) |
| 10 | 10 | 72,6 | ≈ 80 | 894 | ≈ 810 | |
| 20 | 0 | bitmedi (≥ 14 dk) | bitmez; biraz kısalır | 308 | ≈ 308 | hayalet tavanı 180 → 140: oran 1,07 → 1,37 |
| 20 | 5 | 203,6 | ≈ 219 | 1.158 | ≈ 1.080 | hayalet tavanı kaçmayı kolaylaştırır (süreye katılmadı) |
| 20 | 10 | 113,2 | ≈ 123 | 1.764 | ≈ 1.620 | |

Oyuncu/hayalet hız oranı (b1 ortalaması; öncesi → sonrası): L1 sv10 10,3 → 6,4 · L5 sv5 3,47 → 2,69 · L10 sv5 2,60 → 2,02 ·
L10 sv10 3,60 → 2,24 · L20 sv0 1,07 → 1,37 · L20 sv10 2,40 → 1,92. Yükseltmenin etkisi kalır ama sv0-sv10 makası ×2,25'ten ×1,4'e iner.

### 3b. Emek: "kaç dakika / kaç oyun" (K2-A önerilen fiyatlarla; parantezde K2-B)

| Ürün | Fiyat A (B) | Medyan 150 💰/dk | Üst çeyrek 250 | İleri 400 | Usta 1.600 | Medyan oyun (98 💰) | Gün (13 dk/gün, medyan) |
|---|---|---|---|---|---|---|---|
| Kedi | 12.000 (30.000) | 80 dk (200) | 48 dk (120) | 30 dk | 7,5 dk | 122 (306) | 6 (15) |
| Köpek | 30.000 (75.000) | 200 dk (500) | 120 dk (300) | 75 dk | 19 dk | 306 (765) | 15 (38) |
| Kuş | 60.000 (150.000) | 6,7 sa (16,7) | 4,0 sa (10) | 2,5 sa | 38 dk | 612 (1.531) | 31 (77) |
| Yardımcı Bot (K1-A) | 60.000 (150.000) | 6,7 sa (16,7) | 4,0 sa (10) | 2,5 sa | 38 dk | 612 (1.531) | 31 (77) |
| İkinci Bot | 250.000 (500.000) | 27,8 sa (**55,6**) | 16,7 sa (33,3) | 10,4 sa | 2,6 sa | 2.551 (5.102) | 128 (256) |
| Hız sv1-5 (değişmez) | 1.550 | 10 dk | 6 dk | 4 dk | 1 dk | 16 | 1 |
| Hız sv6-10 (değişmez) | 47.200 | 5,2 sa | 3,1 sa | 2,0 sa | 30 dk | 482 | 24 |
| Bir karakter, 4 yükseltme sv5 | 7.285 | 49 dk | 29 dk | 18 dk | 4,6 dk | 74 | 4 |

Öncesi: Kedi 300 💰 = medyana 2 dk; Kuş 900 💰 = 6 dk; ilk bot 0; İkinci Bot medyana 11,1 saat. Ödüllü "2× 💰" reklamını her
oyunda izleyen oyuncuda süreler yarıya iner (E§1c). K2-B'de İkinci Bot medyan oyuncuya 55,6 saat eder; bu, tepki toplayıp
%75 indirilen 40 saatlik örneğin (S§4.4) üstündedir.

### 3c. Güçlerin bölümdeki payı (türetilmiş)

| | Öncesi | Sonrası |
|---|---|---|
| L1 beklenen yıldız/bölüm | ≈ 3,2 (E§3) | ≈ 1,4 + boss'unki |
| L20 beklenen yıldız/bölüm | ≈ 12 | ≈ 4-5 |
| L20'de gücün açık kalma payı (sv5, 204 sn) | ≈ %70-90 (12 yıldız × 12-15 sn) | ≈ %15-20 |
| En güçlü anlık çarpan | atış ×3, hasar ×3, hız ×2 | atış ×1,75, hasar ×2, hız ×1,4 |

## 4. Geçiş

**4a. Kayıtlı oyuncular (K0; "var olan işi bozmasın").** `loadSave` (game.js:968-1002) içinde bir kerelik göç; `defaultSave`'e
(940-944) `bot1: false`, `dengeSurum: 2` eklenir. Kayıt **var** ve `data.dengeSurum` **yoksa** (eski oyuncu):
- Alınmış petler (`ownedPets`), seçili pet, İkinci Bot (`extraBot`), Fazladan Kalp, bütün yükseltme seviyeleri **aynen korunur**; hiçbir şey geri alınmaz, fark istenmez.
- K1-A ise `merged.bot1 = true`: eski oyuncu bugüne kadar bedava kullandığı botu kalıcı olarak korur ("kurucu oyuncu hakkı").
- **Hız iadesi:** hız etkisi küçüldüğü için her karakterde hıza harcanan paranın **%50'si** iade edilir: `Σ UPGRADES.speed.costs[0 … sv−1] × 0,5`, yarım değer yukarı yuvarlanır (sv10 karakter başına 24.375 💰; sv5 için 775 💰). Seviye düşürülmez.
- `merged.dengeSurum = 2` yazılır; iade ikinci açılışta yinelenmez. İlk menüde tek bildirim: "⚖️ Denge güncellemesi: hız yükseltmelerin için {n} 💰 iade edildi; botun ve petlerin seninle."
- Yeni kurulumda (`raw` yok) `bot1 = false`, `dengeSurum = 2`, iade yok.
- K3-B seçilirse aynı kural atış hızına da uygulanır (sv10 başına 30.150 💰).

**4b. Çevrimiçi (karışık sürümlü odalar).** Yeni olay türü ya da alan **yok**; veritabanı kuralları değişmez.
- *Yalnız oyuncunun kendi cihazında etkili:* yürüme hızı ve tavanı, Veryi/Ponko çarpanları, mermi desenleri, güç süreleri, Rani, Fanatik, mıknatıs, pet hasarı, bütün fiyatlar. Vuruş hasarı istemcide hesaplanıp `hit` olayıyla (game.js:5230) gider, kurucu olduğu gibi uygular (5089-5092).
- *Kurucuda etkili:* güç yıldızı olasılığı (8713; çevrimiçinde 20 sn bekleme yok, "yerde yıldız yokken" kuralı aynen), hayalet/boss/minyon hız tavanları (8559, 8425, 4956, 8453). Odadaki herkes kurucunun sürümündeki kuralı yaşar; durum eşitlemesi konum taşıdığı için uyumsuzluk çıkmaz.
- *Adalet:* güncellememiş oyuncu aynı odada eski çarpanlarla (hız ×2, hasar ×3, sv10 432 px/sn) oynar; çökme ya da eşitleme hatası olmaz, yalnız geçici üstünlük olur. Play'de güncelleme yayıldıkça kapanır; ek kod önerilmez (kurucunun hasarı kırpması eski istemcilerde görüntü/sayı tutarsızlığı doğurur).
- Bot çevrimiçinde zaten yok (9006): K1 çevrimiçini etkilemez.

**4c. Çocuk oyuncu ve erken tempo (H5).** Oyunların %74'ü 1. bölümde, %98'i ≤ 5. bölümde bitiyor (E§6). Bu bölümlerde: bot
herkese gelir (deneme), sv0 hız aynı, hayalet hızları aynı, ilk yükseltmeler 50-75 💰 (medyan oyunla 1 oyunda alınır) aynı;
güçler kısalır ama kaybolmaz. Pet ve bot "uzun hedef"e dönüşür; aradaki basamakları sv6-8 yükseltmeler (1.600-9.600) ve
envanter silahları (200-1.200) doldurur.

**4d. Riskler.**
1. *Botsuz 6+ bölüm (K1-A):* yükseltmesiz oyuncuda bot toplam hasarın büyük kısmıdır ve sv0 boss savaşı botla bile 97-193 sn sürdü (E§7.1). 6. bölüme gelen oyuncu ortalama ≥ 1.500 💰 biriktirmiş olur (L1-L3 medyanları 70 + 384 + 729), yani sv3-4 alabilir; yine de 3.22.0 sonrası ilk iş 6-10. bölümlerin botsuz ölçümüdür.
2. *Reklam baskısı:* fiyat arttıkça ödüllü "2× 💰" daha çekici olur. Oyun başına 1 sınırı korunur; mağazaya "reklam izle" düğmesi **eklenmez**. Gerçek parayla satış yok; çocuklara yönelik mağaza programlarının reklam kurallarına ilişkin madde ayrıntısı bu çalışmada **doğrulanmadı**.
3. *Mağaza yorumları:* fiyat artışı eski oyuncuda tepki doğurabilir; 4a'daki koruma ve iade bunun içindir. Sürüm notuna (game.js:490 çevresi) açık bir satır yazılır.
4. *Hayal kırıklığı (S§3.8):* sv9-10 hız artışı +%2'dir (≈ 4 px/sn) ve 12.000-24.000 💰 tutar; mağazada seviye yanında "+%2" yazılması önerilir (K0, yalnız metin).

## 5. Kullanıcı kararı gereken konular (en çok 3)

**K1 — Bugün bedava olan ilk bot paralı olsun mu?**
- **A (önerilen):** Yardımcı Bot 60.000 💰; ilk 5 bölümde herkese bedava; eski oyuncular botu kalıcı korur. Sonuç: yeni oyuncunun oyunlarının %98'i etkilenmez; 6+ bölümde bot medyana 6,7 saat, üst çeyreğe 4 saat emek.
- **B:** İlk bot bedava kalır; hasarı `1 + ⌊L/10⌋` olur (L20'de 6,67 → 4,0 hasar/sn); "pahalı bot" yalnız İkinci Bot'tur (250.000 💰). Sonuç: kimse bir şey kaybetmez, ama "bot için çok emek" isteği yalnız ikinci botta karşılanır.

**K2 — "Çok pahalı" hangi düzey?**
- **A (önerilen):** Kedi 12.000 · Köpek 30.000 · Kuş 60.000 · Bot 60.000 · İkinci Bot 250.000. Medyan oyuncu: 1,3 sa · 3,3 sa · 6,7 sa · 6,7 sa · 27,8 sa (günde 13 dk ile 6 · 15 · 31 · 31 · 128 gün).
- **B (sert):** 30.000 · 75.000 · 150.000 · 150.000 · 500.000. Medyan: 3,3 sa · 8,3 sa · 16,7 sa · 16,7 sa · 55,6 sa (15 · 38 · 77 · 77 · 256 gün); İkinci Bot 40 saatlik uyarı eşiğini aşar.

**K3 — "Hızlanma geliştirmeleri" atış hızı yükseltmesini de kapsıyor mu?**
- **A (önerilen):** Bu turda yalnız yürüme hızı. Atış hızı (sv10'da her karakter 150 ms; Kinkin'de ×4) ölçümle ayrı turda ele alınır; çünkü hasar/sn eğrisini değiştirmek bölüm sürelerini yeniden ölçmeyi gerektirir.
- **B:** Atış hızı da ılımlılaşır: `taban × (1 − 0,05·sv)`, alt sınır 250 ms → Kinkin sv10 150 → 300 ms (×4 → ×2), hasar/sn 73,3 → 36,7; harcananın %50'si iade (sv10 başına 30.150 💰). Sonuç: sv10 oyuncuda bölümler belirgin uzar (tahmin edilemedi, ölçüm gerekir).

## 6. Etiket özeti

- **K0 (hemen):** 2a'nın tamamı; 2b'nin ilk altı satırı; Kuşun gücü; Fazladan Kalp ve gelir sabitlerinin değişmemesi; 4a göçü ve hız iadesi; 4d-4 metni; §7 testi; var olan testlerin güncellenmesi.
- **K1:** `save.bot1`, `spawnBot` koşulu, mağaza satırı, bot hasarı formülü, 6. bölüm bildirimi, göçte `bot1 = true`.
- **K2:** beş fiyat (pet × 3, bot, ikinci bot).
- **K3:** `fireDelay` formülü ve atış hızı iadesi.

## 7. DNG2 testinin şartı — `test/denge2.test.mjs`

Kalıp `test/denge.test.mjs` ile aynı (yerel sunucu, Playwright + Chromium 844×390, `sina(ad, fn)`, `page.evaluate`). Her
değer sayfadaki `DENGE`, `CHAR_POWERS`, `PETLER`, `UPGRADES`, `computeStats`, `save`, `game` üzerinden okunur.

| # | Test adı | Okunan | Beklenen |
|---|---|---|---|
| 1 | `güç süreleri` | `CHAR_POWERS[k].duration` | kinkin 10000 · veryi 10000 · kornet 12000 · mark 15000 · kent 6000 · ponko 10000 · gul 12000 · rani 12000 · beti 10000 · fanatik 8000 · silsen 10000 · sercin 12000; hiçbiri > 15000 |
| 2 | `güç çarpanları sınırda` | `DENGE.gucHiz`, `.gucHasar`, `.gucAtis` | 1,4 · 2 · 1,75; sınır: hız ≤ 1,5, hasar ≤ 2, atış ≤ 1,8 |
| 3 | `Veryi gücü mermi hasarını 2 katına çıkarır` | `P.damage = 10`, güç açık, `fireProjectile` → `projectiles[0].dmg` | 20; Bazuka ile 40 (toplanır: 1 + 1 + 2) |
| 4 | `Ponko gücü gecikmeyi 1,75'e böler` | `P.fireDelay = 700`, silahsız; `update` ile 390 ms ve 410 ms | 390 ms'de ikinci atış yok, 410 ms'de var |
| 5 | `Veryi: can 1-8 için atış sayısı oranı` | taban hasar 2, `ceil(can/2) / ceil(can/4)` (sayfadaki çarpanla) | ortalama ≤ 1,8; en büyük ≤ 2,0 |
| 6 | `hız eğrisi` | `computeStats('kinkin').speed × 60`, sv 0…10 | 192 · 203,5 · 215,0 · 224,6 · 234,2 · 241,9 · 249,6 · 255,4 · 261,1 · 265,0 · 268,8 (±0,1); kesin artan; artışlar artmıyor |
| 7 | `hız yükseltmesinin toplamı` | 12 karakterin hepsinde sv10 / sv0 | 1,40 (±0,005); sınır ≤ 1,45 |
| 8 | `geçici hız ve bileşik tavan` | Kinkin, güç açık, `inputDir = (1,0)`, engelsiz sahne, 1 sn'lik `update` toplam yer değiştirmesi | sv0: 268,8 px (±%2); sv5: 338,7; sv10: 345,6; hiçbir sv'de > taban × 1,8 |
| 9 | `hayalet hızı tavanı` | `game.level = 40` iken doğan 50 hayaletin `speed`'i; boss ve minyon | hayalet ≤ (130 + 20) × 1,15 = 172,5; boss = 150; minyon = 165; Kinkin sv0 (192) hepsinden hızlı |
| 10 | `erken bölümler değişmedi` | L1-L5 hayalet hız aralığı (yolculuk açık) | E§4 tablosu: L1 32-52 · L5 80-100 (bölge çarpanı öncesi) |
| 11 | `güç yıldızı olasılığı` | `Math.random` sabitlenir; normal hayalet `killGhost` | 0,03 → yıldız yok; 0,02 → var (güç kapalı, bekleme dışı) |
| 12 | `güç bitince 20 sn yıldız yok` | güç süresi bitirilir; +5 sn ve +21 sn'de `killGhost` (rastgele 0) | +5 sn: yok; +21 sn: var; boss her durumda 1 yıldız |
| 13 | `mıknatıs yarıçapı` | Marli gücü açık; 500 px ve 700 px'teki para pikabı, 0,5 sn `update` | 500 px'teki yaklaşır, 700 px'teki yerinde |
| 14 | `Rani en çok 2 can` · `Fanatik darbe aralığı` | güç süresince `update`; can artışı ve darbe sayısı | 12 sn'de +2 can; 8 sn'de 10 darbe (8 / 0,75, aşağı yuvarlı; ±1) |
| 15 | `pet fiyatları güç sırasında` | `PETLER[k].cost`, `hasar / ara` | K2-A: 12000 < 30000 < 60000; hasar/sn 1,82 < 2,00 < 2,50 (fiyat ve güç aynı sırada) |
| 16 | `bot fiyatları` | `DENGE.bot1Fiyat`, efsane listesindeki `extraBot` maliyeti (mağaza düğmesi metninden) | K1-A/K2-A: 60000 ve 250000; `bot1` yokken İkinci Bot düğmesi kapalı |
| 17 | `emek alt ve üst sınırı` | fiyat / (150, 250, 1.600 💰/dk; sabitler testte yazılı) | Kedi/150 ≥ 60 dk; Kuş/150 ≥ 300 dk; Kuş/250 ≥ 180 dk; Bot/150 ≥ 300 dk; İkinci Bot/1.600 ≥ 120 dk; İkinci Bot/150 ≤ 2.400 dk (40 saat) |
| 18 | `deneme botu` (K1-A) | yeni kayıt (`bot1 = false`): `startGame()` → `game.bot`; `game.level = 5; nextLevel()` → `game.bot`; `bot1 = true` ile aynı; Dünya Turu; çevrimiçi | L1: var; L6: yok; `bot1` ile L6: var; Dünya Turu'nda var; çevrimiçi: yok (eski kural) |
| 19 | `eski kayıt göçü` | `localStorage`'a `dengeSurum`'suz kayıt (Kinkin hız sv10, para 1.000, `ownedPets.kedi`, `extraBot`) yazıp sayfayı aç | para 25.375; sv hâlâ 10; kedi ve ikinci bot duruyor; `bot1 = true`; `dengeSurum = 2`; sayfa yenilenince para yine 25.375 |
| 20 | `yeni kayıt` | boş `localStorage` | `bot1 = false`, `dengeSurum = 2`, para 0 |
| 21 | `ucuz basamaklar aynı` | `UPGRADES.*.costs` | dört dizi bugünkü değerleriyle birebir (E§2a) |

**Var olan testlerde güncellenecek yerler (K0):** `denge.test.mjs:106-117` (Veryi + Bazuka 50 → **40**; Ponko testi 60 ms
kırpması nedeniyle aynen geçer); `pet.test.mjs:53-67` (kedi 300 / kuş 900 varsayımı → yeni fiyatlar; kuş 3 sn'de ≥ 3 hasar
koşulu yeni değerle de sağlanır); `efs1.test.mjs:320-340` (ikinci bot artık `bot1` de ister). `computeStats` / `player.speed`
kullanan `y2-denge.mjs`, `yolculuk.test.mjs`, `yd1.test.mjs`, `akis-duzeltme.test.mjs` koşulup hız varsayımları gözden
geçirilir. Bütün test takımı yeşil olmadan sürüm çıkmaz. Yayından sonra `olcum.mjs` ile §3a tablosu yeniden ölçülür (ayrı iş).

## 8. Kapsam dışı bırakılan gözlemler (bilgi)

Hasar yükseltmesinin üst seviyeleri (E§7.4), menzilin görüş penceresinde kesilmesi (E§7.3), zümrüt olasılığının tavansızlığı
(E§7.12), boss savaşında otomatik nişan (E§7.1), bot üzerinden kalp (E§7.15) bu isteğin kapsamında değildir; dokunulmadı.
