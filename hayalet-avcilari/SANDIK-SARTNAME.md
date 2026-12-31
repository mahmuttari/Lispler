# Hayalet Avcıları — SANDIK ŞARTNAMESİ (SND0 → uygulama SND1)

Hazırlanış: 28 Kasım 2026. H = `/home/user/lispler/hayalet-avcilari`. Dayanak: `H/DENGE-SARTNAME.md` (hedefler H1-H5, uygulanan
`DENGE` sabitleri, game.js:1264), `ekonomi-raporu.md` (**E§n**), kod okuması. Yeni ölçüm yok; beklenen değerler **türetilmiştir**.
Satır numaraları çalışma ağacının bugünkü hâline göredir; bağlayıcı olan yanında yazan işlev/sabit adıdır.
Etiketler: **K0** = karar beklemez; **KA / KB** = §9'daki iki karara bağlı (karar gelmezse **önerilen** uygulanır).

Kullanıcının isteği (kelimesi kelimesine): "Bir de diyalog 2 deki gibi ara ara sandıklar içinden ilave güçler kalpler vs çıksın,
hatta süreli olarak silahlar da çıkabilir satın alınan silahlar oyun içindeki sandıklarda çıksın çantaya girer ama bulundu olan
silahlar tek sefer süreli oladak kullanılır".

**Bağlayıcı sınırlar:** (S1) gücün bölümde açık kalma payı sandık dahil ≤ %25; sandıktan çıkan güç 20 sn beklemeye uyar.
(S2) sandık parası bölüm gelirini en kötü durumda ≤ %10 artırır. (S3) sandık ve anahtar satılmaz, reklamla açılmaz, yalnız
oyunda bulunur; olasılıklar açık yazılır (§3 tablosu oyunda da gösterilir).

## 0. Sabitler (tek nesne; yeni dosya `www/sandik.js` başında, test buradan okur)

| Sabit | Değer | Gerekçe |
|---|---|---|
| `SANDIK.adet` | 2 | "ara ara": bölüm 65-220 sn sürüyor (DENGE §3a) → yaklaşık 30-110 sn'de bir sandık; S2'yi tutan en büyük sayı |
| `SANDIK.boy` | 52 px | bugünkü süs sandık 48 px (`YOLCULUK_DONATI_BOY.sandik`); biraz büyük ki ayırt edilsin |
| `SANDIK.acmaYaricap` | 56 px | oyuncu yarıçapı 22 + sandık yarısı 26 + 8 px pay |
| `SANDIK.acmaSure` | 0,8 sn | yanlışlıkla açmayı önler, çocuk için beklemesi kısa; ilerleme halkası çizilir |
| `SANDIK.paraTaban`, `.paraBolum` | 10, 7 → `10 + 7·L` 💰 | S2: en kötü durumda L5'te %9,8 (§5) |
| `SANDIK.telafiOran` | 0,5 | işe yaramayan ganimet (can dolu, stok dolu, silah zaten var) yarım para olur; boşa gitmez ama S2'yi aşmaz |
| `SANDIK.silahSure` | 45 sn (efsane 30 sn) | bölümün ≈ %20-70'i; güç sürelerinin (6-15 sn) üstünde, çünkü etkisi daha hafif (baloncuk atış ×1,54) |
| `SANDIK.cantaTavan` | 3 (toplam bulunmuş silah) | biriktirme sınırı; doluysa telafi parası |
| `SANDIK.ganimetOmur` | 20 sn | sandıktan çıkan pikabın ömrü (bugün 12 sn; kalp 4 sn) — açan zaten yanında |
| `SANDIK.olasilik` | §3 tablosu | — |

## 1. Nerede, ne sıklıkta (K0)

- **Yalnız yolculuk haritasında:** tek kişilik, Dünya Turu ve yolculuk taşıyan çevrimiçi oda (ayrıca ODA_SURUM ≥ 2, §6). Eski 1600×1200
  haritada sandık **yok** (o harita tohumlu kurulmuyor). `sandikAcik() = yolculukAcik() && (!online.mode || odaSurumu ≥ 2)`.
- **Bölüm başına 2 sandık:** biri 1-3. bölgelerden, biri 4-6. bölgelerden birinde. Bölge seçimi tohumlu:
  `1 + floor(yolculukRastgele(bolum, ulke, 0, 7000) × 3)` ve `4 + floor(yolculukRastgele(bolum, ulke, 0, 7001) × 3)`.
  Başlangıç alanında ve **arenada sandık yok** (boss zaten yıldız + 2 elmas + zümrüt bırakıyor).
- **Konum:** `yolculukDonatilariKur` (yolculuk.js:1057) içinde, süsler yerleştikten **sonra** ayrı geçiş (`yolculukSandiklariKur`);
  böylece bugünkü süs yerleşimi ve tohum sırası (`sayac`) **değişmez**. Aday: bölge kutusunda
  `x = x0 + boy/2 + rnd(7100 + deneme) × (x1 − x0 − boy)`, y aynı biçimde `7500 + deneme`; en çok 300 deneme. Ret kuralları süslerle
  aynı: `yolculukMeydanda`, `yolculukYasakKutu` (koridor, köprü ağzı), geçit ± 140 px, arena kapısı, yuva ağzı < 120 px,
  `cak(…, 8)` (su, duvar, diken, lav), **UST1 `cizCak({x, y, w, h}, "donati", true)`**, öbür süslere < 70 px, öbür sandığa < 400 px.
  300 denemede yer çıkmazsa grubun sıradaki bölgesi denenir. Sonuç `game.sandiklar = [{ i, x, y, bolge, acik: false, ilerleme: 0 }]`.
- **Çarpışma yok:** sandık `game.walls`'a girmez (küçük süsler gibi). Böylece UST1 güvenlik ağı ve yol garantisi sandığı kaldıramaz,
  yol kapanmaz, bot/pet/hayalet yolu değişmez.
- **Bugünkü süs sandık (`donati-sandik`):** yerleşimde tür olarak kalır (tohumlar bozulmasın) ama çizimde `donati-fici` resmi
  kullanılır; haritada kapalı sandık görünen her şey **açılabilir** olur (çocuk süs sandığı açmaya uğraşmasın).
- Yerleşim yalnız bölüm ve ülkeye bağlıdır: her cihazda ve her oyunda aynı yerde. **İçerik** ayrıca oyuna göre değişir (§3).

## 2. Açma (K0)

- Canlı oyuncu sandık merkezine `acmaYaricap` içinde **0,8 sn kesintisiz** durunca açılır; uzaklaşınca ilerleme sıfırlanır. Düğme
  yok. Seyirci (ölü) açamaz; bot ve pet açamaz. Sandık **bir kez** açılır, bölüm boyunca açık kalır.
- Görünüm: kapalıyken hafif parıltı (2 sn dönemli, kodla); ilerlerken sandığın çevresinde dolan halka; açılınca kapak 0,35 sn'de
  menteşesinden ≈ 100° döner (ANM2 parça kalıbı: taban + kapak), ganimet sandığın 34 px altına düşer; açık sandık %85 opaklıkla,
  parıltısız kalır. **Az harekette** (`aeAzHareket()`): parıltı ve dönüş yok, `sandik-acik` resmi anında.
- Ses (var olanlar): açılış `audio.buy()`; ganimet toplanınca pikabın kendi sesi (`pickup/gem/emerald/heart/guc`); süreli silah
  başlarken `audio.levelUp()`, biterken `audio.toast()`.
- İlk sandığa 200 px yaklaşınca bir kez ipucu (`save.sandikIpucu`): "📦 Sandığın yanında dur, açılsın!"

## 3. Ganimet tablosu (K0; efsane satırı KB)

Sandık başına **tek çekiliş**; `Math.random` yok. `r = yolculukRastgele(bolum, ulke, sandik.bolge, "7200|" + i + "|" + tuz)`,
alt seçim `r2` aynı çağrı `7300` ile. **Tuz:** tek kişilikte `save.sandikSayac` (her `startGame`'de +1, kayıtlı); çevrimiçinde
`online.roomId` dizgisi. Böylece 1. bölümü yeniden başlatarak aynı ganimeti almak mümkün olmaz, odadaki herkes aynı içeriği görür.

| Ganimet | Olasılık | Miktar | Dönüşüm kuralı |
|---|---|---|---|
| 💰 Para | **%35** | `10 + 7·L` (L1 17 · L5 45 · L10 80 · L20 150) | — |
| ❤️ Kalp | **%15** | +1 can | tek kişilikte açanın canı tamsa açılış anında yarım paraya döner; çevrimiçinde hep kalp |
| 💎 Elmas | **%12** | 2 (L ≥ 10: 3) | — |
| 🎁 Tek kullanımlık eşya | **%14** | `WEAPONS`'tan biri, stok +1 (yedi tür eşit, `r2`) | toplayanın o stoğu 9 ise yarım para |
| 🔫 Süreli silah | **%10** | `GUNS`'tan biri, çantaya +1 | aşağıda |
| ⭐ Güç yıldızı | **%8** | 1 yıldız | tek kişilikte güç açıksa ya da `DENGE.gucBekleme` (20 sn) dolmadıysa, çevrimiçinde yerde yıldız varsa → **1 elmas** (S1) |
| 💚 Zümrüt | **%6** | 1 (L ≥ 10: 2) | — |

Süreli silah alt tablosu (`r2`; KB-A önerilen): Baloncuk %28 · Lazer %24 · Yeşil Çiftli %20 · Saçmalı Top %14 · Bazuka %10 ·
**efsane %4** (Yıldız Tüfeği %2,5 · Ejder Nefesi %1 · Gökkuşağı %0,5). Sandık başına efsane olasılığı %0,4 → bölüm başına
%0,8 (≈ 125 bölümde bir). KB-B: efsane yok; beş normal silah %30 · %25 · %20 · %15 · %10.
Toplayan o silaha **zaten sahipse** sıradaki sahip olunmayan normal silah verilir; beşi de varsa ya da çanta doluysa yarım para.

Ganimet bir **pikap** olarak düşer (var olan `game.pickups` yolu): `para / kalp / elmas / zumrut / guc` bugünkü türlerdir; iki
yeni tür: `kind: "esya"` (`value` = `Object.keys(WEAPONS)` sırası 0-6) ve `kind: "silah"` (`value` = `Object.keys(GUNS)` sırası 0-7).
Hepsine `life = SANDIK.ganimetOmur`. Stok/sahiplik dönüşümleri **toplama anında**, toplayanın cihazında (`collectPickup`).

## 4. Bulunan süreli silah

- **Kayıt (KA):** `save.bulunanSilah = { anahtar: adet }` — `save.ownedGuns`'a **hiç yazılmaz**, `save.equippedGun` değişmez; yani
  kayıtta "sahip" olunmaz, mağazada "alındı" görünmez. `loadSave`'de `bulunanSilahTemizle` (yalnız bilinen `GUNS` anahtarı, tam
  sayı ≥ 0, toplam ≤ `cantaTavan`). Göç gerekmez (`dengeSurum` değişmez); bulut kaydına kendiliğinden girer.
  - **KA-A (önerilen): kalıcı.** Kullanılana kadar oyunlar arasında çantada durur (kullanıcının sözü: "çantaya girer"). Beklenen
    birikim 0,20 silah/bölüm; medyan oyuncuda (1,55 bölüm/oyun, E§6) ≈ 3 oyunda 1 silah; tavan 3.
  - **KA-B: yalnız o oyun.** Alan `game.bulunanSilah`'ta tutulur, kayda yazılmaz; oyun bitince kullanılmayan kaybolur. Medyan
    oyuncu bulduğu silahların çoğunu (oyun 1-2 bölüm sürdüğü için) kullanamadan yitirir; tavan gerekmez.
- **Çantada görünüm:** `toggleInventory` (game.js:1407) paneline, sahip olunan silahlardan sonra ayrı satır: silah resmi + köşede
  ⏳ rozeti (`ui-sureli`) + "×n" + altında "45 sn". Sahip olunan silahlar bugünkü gibi rozetsiz.
- **Kullanım:** yuvaya dokununca `save.bulunanSilah[k]--` (hemen `persistSave`: çıkıp girerek geri alınamaz),
  `game.sureliSilah = { k, kalan: süre, onceki: game.player.gun }`, `game.player.gun = k`. Süre **oyun saatiyle** (`update`'in
  `dt`'si) azalır; duraklatmada, bölüm geçişinde ve oyuncu seyirciyken azalmaz. Bölümler arasında taşınır; oyun bitince kalan yanar.
- **Aynı anda 1 süreli silah.** Etkinken çantadaki öbür yuvalar (sahip olunanlar dahil) kapalıdır ve "⏳ {sn} sn" yazar; kazayla
  değiştirip süreyi yakmak mümkün olmaz. 🎒 düğmesinde silah resmi + geri sayım halkası; son 5 sn'de yanıp söner (az harekette sabit).
- **Bitince:** `game.player.gun = equippedGun()` (satın alınmış takılı silah, yoksa karakterin kendi silahı); bildirim.
  `equipGun` (1365) ve `startGame`'deki `gun: equippedGun()` (7132) aynen kalır; `nextLevel` oyuncuyu yeniden kuruyorsa etkin
  `sureliSilah.k` geri yazılır (uygulayıcı doğrular).
- **Güç dengesi:** silah çarpanları güçle bugünkü gibi **toplanır** (game.js `dmgCarpani`, `hizCarpani`); yeni çarpan yok.
- **Çevrimiçi:** `player.gun` oda kaydına bugünkü yolla gider (8986); ek alan gerekmez.

## 5. Etki tablosu (bölüm başına beklenen; 2 sandık)

Gelir tabanı = ölçülen toplanan para (E§5a): L1 300 · L5 500 · L10 1.126 · L20 3.514. "Olağan" = canın yarı yarıya dolu olduğu,
başka dönüşüm olmadığı durum (para payı 0,35 + 0,15 × 0,5 × 0,5 = 0,3875); "en kötü" = kalp, eşya ve silahın hepsi yarım paraya
döndüğü durum (0,35 + 0,5 × 0,39 = 0,545).

| | L1 | L5 | L10 | L20 | Sınır |
|---|---|---|---|---|---|
| Para ganimeti (tek) | 17 | 45 | 80 | 150 | — |
| Ek para, olağan | 13 (**%4,4**) | 35 (**%7,0**) | 62 (**%5,5**) | 116 (**%3,3**) | S2 ≤ %10 ✓ |
| Ek para, en kötü | 19 (%6,2) | 49 (**%9,8**) | 87 (%7,7) | 164 (%4,7) | S2 ≤ %10 ✓ |
| Kalp | 0,30 (yarısı işe yarar ≈ 0,15) | aynı | aynı | aynı | boss kalbi 5 bölümde 1 |
| Elmas | 0,48 + dönüşen yıldız ≈ 0,5 | 0,5 | 0,75 | 0,75 | bölüm geliri 8,6 → 35 💎 (E§1b): +%2-6 |
| Zümrüt | 0,12 | 0,12 | 0,24 | 0,24 | bölüm geliri 3,5 → 39 💚: +%1-3 |
| Tek kullanımlık eşya | 0,28 adet (≈ 23 💰 değerinde stok) | aynı | aynı | aynı | para değil; kullanılınca biter |
| Güç yıldızı | 0,16 × ≈ 0,75 = 0,12 → **+1,3 sn** güç | +1,3 sn | +1,3 sn | +1,3 sn | bölüm başına açık kalma +%0,6-1,4 puan; DENGE ≈ %15-20 → **≤ %21,5**, S1 ≤ %25 ✓ |
| Süreli silah | 0,20 × 45 sn = **9 sn** | 9 sn | 9 sn | 9 sn | bölümün %4-13'ü |

**Emek tablosu (DENGE §3b, sandık sonrası; gelir medyan 150 → 157, üst çeyrek 250 → 265, ileri 400 → 428, usta 1.600 → 1.650 💰/dk):**

| Ürün | Fiyat | Medyan | Üst çeyrek | İleri | Usta | H4 hedefi |
|---|---|---|---|---|---|---|
| Kedi | 12.000 | 76 dk (önce 80) | 45 dk | 28 dk | 7,3 dk | medyan ≥ 1 saat ✓ |
| Köpek | 30.000 | 191 dk (200) | 113 dk | 70 dk | 18 dk | — |
| Kuş / Yardımcı Bot | 60.000 | 6,4 sa (6,7) | 3,8 sa (4,0) | 2,3 sa | 36 dk | medyan ≥ 5 sa ✓, üst çeyrek ≥ 3 sa ✓ |
| İkinci Bot | 250.000 | 26,5 sa (27,8) | 15,7 sa | 9,7 sa | 2,5 sa | usta ≥ 2 sa ✓, medyan ≤ 40 sa ✓ |

En kötü durumda bile süreler DENGE değerlerinin en çok %9 altına iner; H4 hedeflerinin hepsi tutar. DNG2 testinin 17. sınaması
sabit gelirle (150/250/1.600) hesap yaptığı için etkilenmez.

## 6. Çevrimiçi (K0; yalnız ODA_SURUM ≥ 2 odalarda)

- **Yerleşim ve içerik:** her cihaz aynı tohumdan (bölüm, ülke, `roomId`) kendisi üretir; ağda taşınmaz.
- **Açık/kapalı bilgisi kurucuda:** `state.sd` — bit maskesi (bit i = i. sandık açık). Kurucu her durum yazımında, yolculuk
  alanlarıyla (`kp, bz, ab, aw`; game.js:4848) birlikte gönderir; bölüm değişince 0. İstemci `st.sd`'den `sandik.acik`'ı kurar;
  kurucu devrinde yeni kurucu son `sd`'yi sürdürür.
- **Kim açar:** yaşayan her oyuncu. İstemcide 0,8 sn dolunca `online.pendingEvents.push({ type: "sandik", pi: i, by: online.uid })`
  (var olan `pi` alanı; **yeni olay alanı gerekmez**). Kurucu ilk geçerli olayda (ya da kendi sayacı dolunca) sandığı açar, ganimeti
  **pikap olarak kendi durumuna** ekler; pikap bugünkü `state.p` eşitlemesiyle herkese gider. Aynı sandık için sonraki olaylar yok sayılır.
- **Ganimet kime:** pikabı toplayana (açan yanında olduğu için çoğunlukla ona). `esya` ve `silah` türleri "değerli" listelerine
  eklenir (game.js:5186 ve 8843): yalnız ilk "aldım" olayı onaylanır, ödül `ald` onayıyla verilir. Para bugünkü kuralıyla.
- **Kural satırı (tek yeni satır,** `firebase/database.rules.json`, `state` içinde `"aw"` satırından sonra):
  `"sd":     { ".validate": "newData.isNumber() && newData.val() >= 0 && newData.val() <= 3" },`
  `state.p.$i.kind` (≤ 20 karakter dizgi) ve `value` (sayı), `events.$eventId.type` ve `pi` bugünkü kurallarla yeterlidir.
- **Eski sürümler:** ODA_SURUM 1 odada `sandikAcik()` yanlıştır: sandık kurulmaz, `sd` yazılmaz, `sandik` olayı gönderilmez.
  Oda ayrımı işi (ayrı yürüyor) eski istemcinin sürüm 2 odaya girmesini engellediği için bilinmeyen pikap türü sorunu doğmaz.

## 7. Görsel gereksinimi (ChatGPT; Claude çizmez)

**Var olanlar yeter:** pikaplar (para, elmas, zümrüt, güç, kalp); `silah-baloncuk/lazer/yesil/pompali/bazuka` (çanta ve silah
pikabı; efsane silahların resmi yoksa bugünkü kod çizimi yedeği, game.js:1374); tek kullanımlık eşya simgeleri (silah çubuğundaki).
**Yetmez:** `ui-sandik` ve `efsane-sandik` arayüz simgeleridir (önden bakış, haritaya uymaz); `donati-sandik` tek parça ve kapalıdır.
**Yeni pafta Z40** (Z36-Z39 animasyon partilerine ayrılı). Aşağıdaki blok `H/gorsel/CHATGPT-ISTEMI-UYUM.md`'ye aynen eklenir:

### Z40: harita hazine sandığı, taban + kapak ve ganimet simgeleri (saydam, 6 hücre)

Kullanıcı (28 Kasım 2026): "ara ara sandıklar içinden ilave güçler kalpler vs çıksın … silahlar da çıkabilir".
Ekler: `www/gorsel/donati-sandik.webp`, `www/gorsel/donati-fici.webp`.
Kesim: 1 pr-sandik-taban, 2 pr-sandik-kapak, 3 sandik-kapali, 4 sandik-acik (1-4 aynı ölçek; taban en büyük kenar 192 px),
5 pk-esya (128 px), 6 ui-sureli (96 px).

```
STYLE FOR THIS SHEET: match the attached chest and barrel props exactly: the same cute, chunky, hand-painted 3D-cartoon look, the
same colours and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only.

Sheet Z40: a TREASURE CHEST SPLIT INTO ANIMATION PARTS plus two small icons, for a cute top-down ghost-hunting game for children.
TRANSPARENT background, grid 3 x 2 (512 px cells). The game stacks parts and rotates the lid, so every part must be a clean separate
cut-out with nothing else in its cell. NO cast shadow on the ground (the game draws it), no text, no letters, no numbers, at least
40 px clear margin in every cell. Cells 1-4 use ONE pixel scale: the chest is about 300 px wide.
1. CHEST BASE WITHOUT THE LID: a sturdy wooden treasure chest body with GOLD bands and gold corner caps (clearly richer than the
   attached plain chest), open at the top, a warm golden glow and a few gold coins visible inside. The back edge is a clean straight
   line where the hinges sit.
2. THE LID ONLY: the matching rounded wooden lid with gold bands and a small gold lock plate at its front edge, shown CLOSED-angle
   (as it sits on the chest). The back (hinge) edge is a clean straight line; that edge is the pivot. Same scale and place as on cell 1.
3. THE WHOLE CHEST CLOSED, one piece (cells 1 + 2 assembled), with a tiny sparkle on the lock.
4. THE WHOLE CHEST OPEN AND EMPTY, one piece: lid tilted back about 100 degrees, inside dark and empty, no glow, no coins.
5. A small LOOT PARCEL icon: a round cloth pouch tied with a red ribbon, a small star patch on it. About 220 px.
6. A small HOURGLASS BADGE icon: a chunky golden hourglass with blue sand inside a dark round badge with a thin gold rim. About 200 px.
Evenly lit parts, no highlights that would look wrong when the lid rotates by 100 degrees. Friendly and bright, nothing scary.
```

Kod tarafı: `araclar/gorsel_kes.py` `PARCA_PAFTALAR`'a Z40; `sandik.js`'te parça verisi ANM2 kalıbıyla
`{ taban: "pr-sandik-taban", parcalar: [{ im: "pr-sandik-kapak", yer: [0, 0], pivot: [0.5, 0.12], en: 1, hareket: "kapakAc" }] }`.
Resimler yüklü değilse yedek: `donati-sandik` (kapalı) ve aynı resim %60 opak (açık); oyun görselsiz de çalışır.

## 8. Uygulama adımları, metinler, test

**Adımlar (dosya: işlev):**
1. `www/sandik.js` (yeni; `index.html`'de `pet.js`'ten sonra, `service-worker.js` önbellek listesine): `SANDIK`, `sandikAcik`,
   `sandikGanimet(i, tuz)` (saf işlev: tür + alt seçim; test bunu çağırır), `sandikGuncelle(dt)`, `sandikAc(i)`, `sandiklariCiz`,
   `sureliSilahGuncelle(dt)`, `sureliSilahBaslat(k)`, `bulunanSilahTemizle`.
2. `www/yolculuk.js: yolculukSandiklariKur(cizCak)` — `yolculukDonatilariKur`'un sonunda çağrılır; süs çiziminde `sandik` → `donati-fici`.
3. `www/game.js`: `defaultSave` (943 çevresi) `bulunanSilah: {}`, `sandikSayac: 0`, `sandikIpucu: false`; `loadSave` temizliği;
   `startGame` (`sandikSayac++`, `game.sureliSilah = null`); `update` (`sandikGuncelle`, `sureliSilahGuncelle`); çizim sırası
   (süslerle aynı katman); `collectPickup` (8856) `esya` ve `silah` dalları + dönüşümler; `drawPickupGovde` (3741) iki yeni tür
   (`pk-esya`; silahta `silah-<k>` + ⏳); `toggleInventory` (1407) bulunan silah satırı; durum yazımı `sd` (4848), durum okuma
   (4990 çevresi: yeni türlere `life = 20`), olay `sandik` (5180 çevresi), değerli listeleri (5186, 8843).
4. `firebase/database.rules.json`: `sd` satırı. 5. Yardım ekranına olasılık tablosu (§3; S3). 6. Sürüm notu.

**Yeni kullanıcı metinleri (Türkçe; çeviri ayrı iş):** "📦 Sandığın yanında dur, açılsın!" · "🎁 {ad} +1" · "🔫 {ad} çantana
girdi! (⏳ {sn} sn)" · "⏳ {ad} başladı: {sn} sn" · "⏳ {ad} bitti" · "Çanta dolu: +{n} 💰" · "Zaten var: +{n} 💰" · "Can dolu: +{n} 💰"
· çanta başlığı "⏳ Bulunan silahlar (tek kullanımlık, süreli)" · yuva "⏳ {sn} sn" · yardım başlığı "📦 Sandıklardan ne çıkar?"
ve §3 tablosunun yedi satırı · yardım notu "Sandıklar satılmaz; yalnız oyunda bulunur."

**Test şartı — `test/snd1.test.mjs`** (kalıp `denge2.test.mjs`; `page.evaluate`):

| # | Sınama | Beklenen |
|---|---|---|
| 1 | yerleşim belirlenimli | aynı bölüm/ülkede iki kurulumda `game.sandiklar` konumları birebir; L1-20 klasik + 5 ülkede hep 2 sandık; biri bölge 1-3, biri 4-6; arenada ve başlangıçta yok |
| 2 | UST1 ve yasak alanlar | hiçbir sandık kutusu duvar/su/diken/lav, köprü ağzı, yuva ağzı (< 120 px) ya da çizilen kutu defteriyle kesişmez; `game.walls` uzunluğu ve süs listesi sandıksız kurulumla aynı |
| 3 | olasılıklar tabloya uyar | `sandikGanimet` 20.000 tuz için: para 35 · kalp 15 · eşya 14 · elmas 12 · silah 10 · güç 8 · zümrüt 6 (her biri ± 1,5 puan); efsane payı silahların %4'ü ± 1,5 (KB-B'de 0) |
| 4 | içerik tohumlu | aynı tuz → aynı sonuç; `Math.random` sahtelense de sonuç değişmez; tuz değişince 1. bölüm ganimeti değişebilir |
| 5 | açma | 0,7 sn'de kapalı, 0,9 sn'de açık; uzaklaşınca ilerleme 0; ikinci kez ganimet yok; seyirci açamaz |
| 6 | para sınırı | `10 + 7·L`: 17 · 45 · 80 · 150; en kötü durum beklenen parası L5'te ≤ 50 |
| 7 | güç beklemesi | güç açıkken ve bitişten 5 sn sonra güç sandığı → elmas; 21 sn sonra → yıldız |
| 8 | kalp ve stok dönüşümleri | can tamken → yarım para; stok 9 iken eşya → yarım para; stok 8 iken → 9 |
| 9 | süreli silah biter | başlat → `player.gun = k`; 44 sn'de sürüyor, 46 sn'de `equippedGun()`'a döner; duraklatmada süre akmaz; bölüm geçişinde sürer |
| 10 | kayıtta "sahip" olmaz | `save.ownedGuns[k]` hiç `true` olmaz; `save.equippedGun` değişmez; kullanınca `bulunanSilah[k]` 1 azalır ve sayfa yenilenince geri gelmez; tavan 3 |
| 11 | sahip olunan silah | Baloncuk sahipken Baloncuk pikabı → sıradaki sahip olunmayan; beşi de varsa yarım para |
| 12 | çevrimiçi sahte durum | kurucu: `sandik` olayı → `sd` biti, `state.p`'de ganimet; ikinci olay yok sayılır. İstemci: `st.sd = 1` → 1. sandık açık; `esya`/`silah` pikabı `ald` onayı gelmeden ödül vermez. ODA_SURUM 1'de `game.sandiklar` boş |
| 13 | eski testler | `yolculuk.test`, `ust1.test`, `pet.test`, `denge2.test`, `cevrimici*.test` değişmeden yeşil |

**Riskler.** (1) *Rastgele ödül ve çocuk:* sandık parayla ya da reklamla açılmaz, anahtar yoktur, olasılıklar oyunda yazılıdır;
bu, ücretli "ganimet kutusu" tartışmasının dışında kalır. Mağaza programlarının rastgele ödüle ilişkin madde ayrıntısı bu
çalışmada **doğrulanmadı**; ileride sandık satışı ya da reklamla açma eklenirse yeniden değerlendirilmelidir. (2) *Efsane tadımı*
(KB-A) pahalı silahların değerini düşürebilir; %0,4 ve 30 sn bunun için küçük tutuldu. (3) *Yeniden başlatarak ganimet arama:*
`sandikSayac` her oyunda değiştiği için 1. bölümde belirli bir ganimeti beklemek olanaksız; yine de 1. bölüm sandıkları ucuz
gelir kaynağıdır (2 sandık ≈ 13 💰), S2 içinde. (4) Beklenen değerler türetilmiştir; SND1 sonrası `olcum.mjs` ile doğrulanmalıdır.

## 9. Kullanıcı kararı (2)

**KA — Bulunan silah çantada kalsın mı?** **A (önerilen):** kullanılana kadar oyunlar arasında kalır; tavan 3; medyan oyuncu ≈ 3
oyunda 1 silah biriktirir. **B:** yalnız bulunduğu oyunda; oyun bitince kaybolur (kayıt alanı yok; 1-2 bölümlük oyunlarda çoğu
kullanılamadan yiter).

**KB — Efsane silahlar da çıksın mı?** **A (önerilen):** evet, çok nadir: sandık başına %0,4 (≈ 125 bölümde bir), 30 sn.
**B:** hayır; yalnız beş normal silah (%30 · %25 · %20 · %15 · %10), 45 sn.
