# Hayalet Avcıları — EV ŞARTNAMESİ (EV0 → uygulama EV1) — SANDIK-SARTNAME'nin EKİ

Hazırlanış: 28 Kasım 2026. Burada yalnız **fark** yazılıdır; ganimet tablosu, tuz, pikap türleri, süreli silah, çevrimiçi akış ve
riskler için `SANDIK-SARTNAME.md` (**SND§n**) geçerlidir. Kararlar verilmiş: sahnesiz gir-çık, her bölümde 1 ev, KA = A, KB = A.
Kullanıcı: "Bazı evlerin içine girilip çıkılır ev içinden bişiler bulunur". Beklenen değerler **türetilmiştir** (ölçüm yok).

## 0. Sabitler (`www/sandik.js`, `SANDIK` nesnesine eklenir / değişir)

| Sabit | Değer | Gerekçe |
|---|---|---|
| `SANDIK.paraTaban`, `.paraBolum` | **10, 7 → 6, 5** (`6 + 5·L`) | bölümde 2 çekiliş 3'e çıktı; S2 (≤ +%10) korunur (§4) |
| `SANDIK.telafiOran` | **0,5 → 0,25** | en kötü durum payını 0,545'ten 0,4475'e indirir; böylece para ganimeti küçülmeden S2 tutar |
| `SANDIK.evParaKat` | 1,5 | "evden çıkan sandıktan biraz zengin" (EV-KAPSAM önerisi); yalnız para satırına uygulanır |
| `SANDIK.evBoy` | 2,4 avcı boyu ≈ 163 px yükseklik (ev başına tablo, §7) | BOY1 ev sınıfı 2,2-2,6; bugünkü ev objeleri 136-190 px |
| `SANDIK.evTetik` | 34 px (kapı noktasına) | oyuncu yarıçapı 22 + 12 px pay; kapıya gerçekten gelmek gerekir |
| `SANDIK.evBekleme` | 0,5 sn | yanından geçerken yanlışlıkla girmeyi önler; sandıktan (0,8) kısa çünkü ardından perde var |
| `SANDIK.evPerde` | 1,6 sn (az harekette 0) | "içeride arıyor" hissi; EV-KAPSAM 1-2 sn |
| `SANDIK.evKapiBosluk` | kapı önünde 44 px yarıçaplı yürünebilir daire | çıkış ve ganimet için yer |
| `SANDIK.evSandikUzak` | 300 px | ev ile sandık aynı ekrana yığılmasın |

## 1. Hangi ev (K0)

16 ev: klasik 6 tema + Dünya Turu'nun 10 duvar ailesi. Anahtar `ev-tema<n>` / `ev-<AİLE>`; seçim `turUlkesi()` varsa ülkenin
ailesi, yoksa `(bölüm − 1) % 6`.

| Anahtar | Ev tarifi | Anahtar | Ev tarifi |
|---|---|---|---|
| ev-tema1 Mor Şato | taş bekçi kulübesi, mor arduvaz çatı | ev-KP sıcak çöl | düz damlı kerpiç ev, ahşap kirişler |
| ev-tema2 Yeşil Orman | mantar çatılı ahşap orman kulübesi | ev-SH kırmızı toprak | yuvarlak kerpiç kulübe, konik saz çatı |
| ev-tema3 Çöl | kubbeli kerpiç ev | ev-SV kuru bozkır | ahşap kapılı keçe çadır (yurt) |
| ev-tema4 Buz Mağarası | kar kaplı iglo, ahşap kapı | ev-GA tropik | bambu ev, palmiye yaprağı çatı |
| ev-tema5 Volkan | bazalt taş kulübe, bakır çatı | ev-GDA çeltik | ahşap çiftlik evi, kıvrık kiremit çatı |
| ev-tema6 Uzay | küçük kubbe barınak, yuvarlak kapı | ev-DA dağ | taş-ahşap dağ evi, geniş saçak |
| ev-K ılıman çayır | beyaz badanalı, kırmızı kiremitli köy evi | ev-KA koyu orman | kütük kulübe, çim çatı |
| ev-KS taşlı yamaç | düz çatılı taş ev | ev-LA nemli zemin | renkli ahşap ev, oluklu çatı, küçük veranda |

**Dünya Turu'nun 11 ev objesi (AR-2, CO-2, DE-2, IQ-1, IQ-2, IT-2, KR-1, MA-1, RU-2, UA-2, YE-2): yalnız üslup başvurusu**
(istemde "Ekler"); girilebilir ev **değildir**. Gerekçe: (1) `engeller.js`'in obje sistemindedirler ve o dosyaya dokunulmuyor;
(2) çoğu birleşik resimdir (ev dizisi, gondol, kayık), tek kapı noktası ve ayrı "açık kapı" parçası yok; (3) yalnız 10 ülkede
varlar, aile evi 51 ülkenin hepsini kapsar; (4) yerleri ülke objesi kuralıyla seçilir, kapı önü boşluğu güvencesi yok.
Ayırt etme: girilebilir evin kapısında kodla çizilen yumuşak parıltı ve ilk karşılaşmada ipucu (§8).

## 2. Yerleşim (K0)

- **Bölüm başına tam 1 ev**, 2-5. bölgelerden birinde: `2 + floor(yolculukRastgele(bolum, ulke, 0, 7002) × 4)`. Başlangıç alanı,
  1. ve 6. bölge ile arena hariç (1. bölge açılış kalabalığı, 6. bölge arena kapısı). Sandık sayısı değişmez (2).
- **Ne zaman:** `yolculukHaritaKur` içinde, `yolculukYoluGarantile()` (yolculuk.js:941) çağrısından **sonra** `yolculukEvKur(cizCak)`.
  Böylece yol garantisi ve UST1 güvenlik ağı evi kaldıramaz, o iki işleve dokunulmaz; evden önceki bütün yerleşim birebir aynı kalır.
- **Kutu:** resim kutusu `w × h` (§7 tablosundaki hedef boydan; en-boy oranı resimden). **Çarpışma** yalnız ayak izi:
  `{ t: "k", x: 0,08·w, y: 0,50·h, w: 0,84·w, h: 0,42·h, rr: 10 }`. `game.walls`'a büyük süs kalıbıyla girer:
  `{ x, y, w, h, donati: true, ev: true, aile: "yama", derinlik: 0, tohum: 1, bicim, carpisma }` — `donati` işareti sayesinde
  `engeller.js` kutuyu çizmez, yalnız çarpışmada kullanır (bugünkü davranış; dosya değişmez).
- **Aday:** bölge kutusunda tohumlu (`7600 + deneme`, `7700 + deneme`), en çok 400 deneme; sonra seçilen bölgeden başlayarak 2-5.
  bölgeler sırayla; en son 40 px'lik ızgara taraması. Ret kuralları: SND§1'dekilerin hepsi (meydan, `yolculukYasakKutu`, geçit ± 140,
  yuva ağzı < 160 px, `cak(…, 12)`, **UST1 `cizCak(resim kutusu, "obje", false, çarpışma kutusu)`**), ayrıca: süslere < 40 px,
  sandıklara < `evSandikUzak`, kapı önü dairesi `yolculukYuruyebilir` değil, kapı önünden bölgenin giriş noktasına
  `yolculukBolgedeUlasir` yok, ev konunca `yolculukYolVarMi(başlangıç, arena)` (köprüler açık varsayılarak) yanlış.
  Kabul edilen ev çizilen kutu defterine de yazılır.
- Sonuç `game.sandiklar[2] = { i: 2, tur: "ev", anahtar, x, y, w, h, kapi: { x, y }, bolge, acik: false, ilerleme: 0 }`.

## 3. Kapı tetikleyicisi ve perde (K0)

- **Kapı noktası:** resimde 0-1 koordinat (§7 tablosu; varsayılan `[0,50, 0,94]`). Canlı oyuncu kapı noktasına `evTetik` içinde
  `evBekleme` boyunca durunca girer; halka kapının üstünde dolar. Bir kez girilir; seyirci, bot ve pet giremez.
- **Perde (1,6 sn):** oyuncu çizilmez; ekran kenarlardan %55 kararır (kod), ortada `ui-ev-ara` simgesi (yoksa "🏠🔎") ve
  "İçeride arıyor…" metni; kapıda açık kapı parçası hemen görünür. **Az harekette perde yok:** kararma ve bekleme atlanır,
  ganimet anında düşer, yalnız bildirim çıkar.
- **Perdedeki oyuncu:** hareket edemez, ateş etmez, **hasar almaz**, hayaletler onu **hedeflemez** (Görünmezlik eşyasının kullandığı
  alan ve yol; süre `evPerde + 0,4 sn`). Gerekçe: girdi kilitliyken hasar almak çocuk için haksızdır; bölümde tek sefer ve 2 sn
  olduğu için kötüye kullanılamaz. Dünya durmaz (hayaletler, sayaçlar, süreli silah süresi akar; güç süresi de akar).
- **Çıkış:** oyuncu kapı noktasının 28 px altında, aşağı bakarak belirir; ganimet pikabı kapının 48 px altına düşer (`ganimetOmur` 20 sn).
- **Girilmiş ev:** `pr-ev-*-kapi` parçası kalıcı çizilir (açık, içi karanlık kapı), parıltı söner.
- **Ses (var olan):** girişte `audio.click()`, çıkışta `audio.buy()`; ganimet sesleri pikabın kendi sesi.

## 4. Ganimet ve bütçe (K0)

Ev = **tek çekiliş, aynı tablo** (SND§3; olasılıklar, alt tablolar, dönüşümler, 20 sn güç beklemesi, süreli silah kuralları aynen);
tohum çağrısında sandık sırası `i = 2`. Tek fark: sonuç **para** ise miktar `round(1,5 × (6 + 5·L))`. Efsane silah evde de %0,4.

Bölüm başına 3 çekiliş (2 sandık + ev); para ağırlığı 2 + 1,5 = 3,5. Olağan pay 0,35 + 0,15 × 0,5 × 0,25 = 0,36875; en kötü pay
0,35 + 0,25 × 0,39 = 0,4475. Gelir tabanı SND§5 ile aynı (L1 300 · L5 500 · L10 1.126 · L20 3.514).

| | L1 | L5 | L10 | L20 | Sınır |
|---|---|---|---|---|---|
| Para ganimeti: sandık / ev | 11 / 17 | 31 / 47 | 56 / 84 | 106 / 159 | — |
| Ek para, olağan | 14 (**%4,7**) | 40 (**%8,0**) | 72 (**%6,4**) | 137 (**%3,9**) | S2 ≤ %10 ✓ |
| Ek para, en kötü | 17 (%5,7) | 49 (**%9,7**) | 88 (%7,8) | 166 (%4,7) | S2 ≤ %10 ✓ |
| Kalp | 0,45 (yarısı işe yarar) | aynı | aynı | aynı | — |
| Elmas / zümrüt | 0,78 / 0,18 | aynı | 1,14 / 0,36 | aynı | bölüm gelirinin +%2-9'u |
| Tek kullanımlık eşya | 0,42 adet | aynı | aynı | aynı | — |
| Güç yıldızı | 0,24 × ≈ 0,75 = 0,18 → **+2,0 sn** | +2,0 sn | +2,0 sn | +2,0 sn | açık kalma +%0,9-2,7 puan; DENGE ≈ %15-20 → **≤ %22,7**, S1 ≤ %25 ✓ |
| Süreli silah | 0,30 × 45 sn = 13,5 sn | aynı | aynı | aynı | efsane: bölüm başına %1,2 (≈ 83 bölümde bir) |

Emek tablosu (gelir: medyan 157, üst çeyrek 268, ileri 432, usta 1.662 💰/dk): Kedi 76 / 45 / 28 / 7,2 dk · Kuş ve Bot 6,4 / 3,7 /
2,3 sa / 36 dk · İkinci Bot 26,5 / 15,5 / 9,6 / 2,5 sa. SND§5 ile en çok 0,2 saat fark; DENGE H4 hedeflerinin hepsi tutar.

## 5. Çevrimiçi (K0; ODA_SURUM ≥ 2)

- **Yeni alan yok.** Ev, `state.sd` maskesinin **2. biti** (değer 4). Kural satırı SND§6'daki yerine şöyle yazılır:
  `"sd":     { ".validate": "newData.isNumber() && newData.val() >= 0 && newData.val() <= 255" },`
- **Kim girebilir:** yaşayan her oyuncu. İstemci `evBekleme` dolunca kendi perdesini **hemen** başlatır ve
  `{ type: "sandik", pi: 2, by: online.uid }` gönderir. Kurucu ilk geçerli olayda biti yazar ve ganimeti kapı önüne pikap olarak
  ekler; sonraki olaylar yok sayılır (aynı anda giren ikinci oyuncu perdeyi görür, ek ganimet çıkmaz).
- **Ganimet kime:** pikabı toplayana (SND§6 kuralı; `esya`/`silah` için `ald` onayı).
- **Öbür oyuncular:** girenin avatarını kapıda sabit görür (konum değişmez), bit gelince kapı açık çizilir; ek eşitleme yok.
  Hasarsızlık giren oyuncunun kendi cihazında uygulanır (bugünkü Görünmezlik ve Hayalet Modu yolu); kurucuda girenin konumu
  hedef listesinden çıkmadığı için hayaletler kapıya yönelebilir ama hasar veremez.

## 6. Bot, pet, hayaletler (K0)

Bot ve pet bugünkü kodla çalışır: oyuncu kapıda sabit durduğu için yanında bekler, menzildeki hayalete saldırmayı sürdürür
(bot 240 px, pet tasması 260 px). Tek kişilikte hayaletler perdedeki oyuncuyu hedeflemez (Görünmezlik davranışı); pet ve bot
bugünkü kurallarıyla hasar alabilir. Perde bitince 0,4 sn daha dokunulmazlık sürer.

## 7. Görsel (ChatGPT; Z45-Z50, 6 pafta; `H/gorsel/CHATGPT-ISTEMI-UYUM.md`'ye, Z40'tan sonra)

Her paftada **3 ev, sütun sütun**: üst satır taban (kapısı kapalı ev), alt satır aynı evin **açık kapı parçası**. Pilot dersleri
isteme yazıldı: parça tabanla aynı ölçekte, saydam zemin, ortak taban çizgisi, parça tabandaki yerinde. Z50'de 2 ev + arama simgesi.

| Pafta | Sütun A | Sütun B | Sütun C | Ekler (üslup) |
|---|---|---|---|---|
| Z45 | ev-tema1 | ev-tema2 | ev-tema3 | `tema1/2/3-zemin.webp`, `donati-fici.webp`, `ulke-RU-2.webp` |
| Z46 | ev-tema4 | ev-tema5 | ev-tema6 | `tema4/5/6-zemin.webp`, `ulke-UA-2.webp` |
| Z47 | ev-K | ev-KS | ev-KP | `aile-K/KS/KP-zemin.webp`, `ulke-DE-2.webp`, `ulke-MA-1.webp` |
| Z48 | ev-SH | ev-SV | ev-GA | `aile-SH/SV/GA-zemin.webp`, `ulke-IQ-1.webp` |
| Z49 | ev-GDA | ev-DA | ev-KA | `aile-GDA/DA/KA-zemin.webp`, `ulke-KR-1.webp` |
| Z50 | ev-LA | ui-ev-ara (üst hücre; alt boş) | boş | `aile-LA-zemin.webp`, `ulke-CO-2.webp` |

### Z45: girilebilir evler 1 — Mor Şato, Yeşil Orman, Çöl (saydam, 3 ev × taban + açık kapı)

Kullanıcı (28 Kasım 2026): "Bazı evlerin içine girilip çıkılır ev içinden bişiler bulunur".
Kesim: üst satır `pr-ev-tema1-taban`, `pr-ev-tema2-taban`, `pr-ev-tema3-taban` (en büyük kenar 256 px); alt satır
`pr-ev-tema1-kapi`, `pr-ev-tema2-kapi`, `pr-ev-tema3-kapi` (her biri üstündeki tabanın ölçeğiyle).

```
STYLE FOR THIS SHEET: match the attached props exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same colours and
outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only.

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
SCALE IS CRITICAL: do NOT enlarge the door parts to fill their cells; they will look small in their 512 px cells and that is correct.
```

**Z46-Z50:** aynı blok aynen; yalnız `Sheet Zxx` numarası ve A/B/C satırları değişir (kesim adları tablodaki anahtarlarla):
- Z46 — A: `an IGLOO of snow blocks with a small wooden door and a tiny chimney.` B: `a BASALT STONE HUT with a copper roof and a heavy wooden door, dark volcanic rock.` C: `a small rounded SPACE SHELTER DOME, pale metal panels, a round hatch door, one antenna.`
- Z47 — A: `a WHITEWASHED VILLAGE COTTAGE with a red tiled roof and a green wooden door.` B: `a FLAT-ROOFED STONE HOUSE of grey-brown hillside stones, wooden door.` C: `a FLAT-ROOFED ADOBE HOUSE with wooden roof beams sticking out, carved wooden door.`
- Z48 — A: `a ROUND MUD HUT with a conical thatched roof, low wooden door.` B: `a ROUND FELT TENT (yurt) with a painted wooden door.` C: `a BAMBOO HOUSE with a palm-leaf roof, standing directly on the ground, bamboo door.`
- Z49 — A: `a WOODEN FARMHOUSE with a curved tiled roof, sliding wooden door.` B: `a STONE-AND-TIMBER MOUNTAIN CHALET with wide eaves, wooden door.` C: `a LOG CABIN with a grass roof, plank door.`
- Z50 — A: `a COLOURFUL WOODEN HOUSE with a corrugated roof and a small porch, wooden door.` B (yalnız 2. hücre; 5. hücre boş): `an ICON, not a house: a small house with a magnifying glass over it inside a dark round badge with a thin gold rim, about 220 px.` C: boş.

**Kesim ve kayıtlar.** `araclar/gorsel_kes.py` `PARCA_PAFTALAR`'a sütun düzeni:
`'Z45': {'sutun': [('ev-tema1', ['taban', 'kapi'], 256), ('ev-tema2', ['taban', 'kapi'], 256), ('ev-tema3', ['taban', 'kapi'], 256)]}`
(Z46-Z49 aynı kalıp; Z50: `[('ev-LA', ['taban', 'kapi'], 256)]` + `'tek': {1: ('ui-ev-ara', 96)}`). Taban hücreye sığmamışsa
`tasmayi_tabana_kat` uygulanır; parça tabanın ölçeğiyle kesilir. `GORSEL_LISTESI`'ne 33 anahtar: `pr-ev-<k>-taban`,
`pr-ev-<k>-kapi` (16 ev) ve `ui-ev-ara`. Resim yoksa o bölümde ev **kurulmaz** (oyun evsiz çalışır; sandıklar etkilenmez).

**Hedef boy ve kapı noktası** (görsel işçisi kesimden sonra ölçüp doldurur; kodda `SANDIK.evler[k] = { boy, kapi: [x, y], kapiYer: [x, y], kapiEn }`):

| Ev | Hedef boy (avcı boyu → px) | Kapı noktası (0-1) | Kapı parçası yeri (0-1) ve eni | Ev | Hedef boy | Kapı noktası | Parça yeri ve eni |
|---|---|---|---|---|---|---|---|
| ev-tema1 | 2,4 → 163 | | | ev-KP | 2,4 → 163 | | |
| ev-tema2 | 2,4 → 163 | | | ev-SH | 2,2 → 150 | | |
| ev-tema3 | 2,4 → 163 | | | ev-SV | 2,2 → 150 | | |
| ev-tema4 | 2,2 → 150 | | | ev-GA | 2,4 → 163 | | |
| ev-tema5 | 2,4 → 163 | | | ev-GDA | 2,6 → 177 | | |
| ev-tema6 | 2,2 → 150 | | | ev-DA | 2,6 → 177 | | |
| ev-K | 2,6 → 177 | | | ev-KA | 2,4 → 163 | | |
| ev-KS | 2,4 → 163 | | | ev-LA | 2,6 → 177 | | |

## 8. Uygulama, metinler, test

**Adımlar (dosya: işlev; SND2 işlevlerine ek):**
1. `www/sandik.js`: `SANDIK` yeni sabitler + `evler` tablosu; `sandikGanimet(i, tuz)` → `i === 2` için para katsayısı;
   `sandikGuncelle(dt)` → `tur === "ev"` dalı (kapı noktası, `evBekleme`, perde durumu `game.evPerde = { kalan }`);
   `sandikAc(2)` → ganimet kapı önüne; `sandiklariCiz` → `evCiz(ctx, kip)` (büyük süslerle aynı katman sırası: oyuncu evin
   arkasındayken ev üstte) + kapı parıltısı + açık kapı parçası; yeni `evPerdeCiz(ctx)` (kararma, simge, metin).
2. `www/yolculuk.js`: yeni `yolculukEvKur(cizCak)`; `yolculukHaritaKur`'da 941. satırdan sonra tek çağrı. Başka işlev değişmez.
3. `www/game.js`: oyuncu çizimi ve girdi (`game.evPerde` varken atla), hasar ve hedefleme (Görünmezlik alanını kur), HUD üstüne
   `evPerdeCiz`; olay `sandik` dalı `pi === 2`'yi de kabul eder; `sd` okuma/yazma 3 bit.
4. `firebase/database.rules.json`: `sd` sınırı `<= 255`. 5. Yardım ekranındaki olasılık başlığı "📦 Sandıklardan ve evlerden ne çıkar?".

**Yeni metinler (Türkçe):** "🏠 Kapıya gel, içeri gir!" (ilk karşılaşma ipucu, `save.evIpucu`) · "İçeride arıyor…" · "🏠 Evi aradın!"
· "Bu ev zaten arandı" · yardım notu "Her bölümde bir eve girilebilir; kapısı parlar."

**Test şartı — `test/ev1.test.mjs`** (kalıp `snd1.test.mjs`):

| # | Sınama | Beklenen |
|---|---|---|
| 1 | her haritada tam 1 ev | L1-20 klasik + 10 ailenin birer ülkesinde `game.sandiklar.filter(tur === "ev").length === 1`; bölge 2-5; arenada ve başlangıçta değil |
| 2 | belirlenimli | aynı bölüm/ülkede iki kurulumda ev konumu ve anahtarı birebir |
| 3 | UST1 bozulmaz | ev resim kutusu hiçbir çizilen kutuyla, suyla, dikenle, lavla, yuvayla kesişmez; evden önceki `game.walls`, süsler ve sandıklar evsiz kurulumla birebir aynı; `ust1.test` değişmeden yeşil |
| 4 | kapıya yürünebilir, yol kapanmaz | kapı önü `yolculukYuruyebilir`; başlangıç → kapı önü ve başlangıç → arena yolu var (`yolculukYolVarMi`, köprüler açık) |
| 5 | tetik ve bir kez | 0,4 sn'de girmez, 0,6 sn'de girer; perde 1,6 sn; çıkış kapının 28 px altında; ikinci girişte ganimet yok; seyirci giremez |
| 6 | perdede hasarsız | perde boyunca hayalet teması ve düşman mermisi can düşürmez; ateş edilmez; hayalet hedefi oyuncu değil |
| 7 | az harekette anlık | `aeAzHareket()` doğruyken perde süresi 0, ganimet aynı karede |
| 8 | ganimet tabloya uyar | `sandikGanimet(2, tuz)` 20.000 tuzda SND§3 oranları ± 1,5 puan; para `round(1,5 × (6 + 5·L))`: 17 · 47 · 84 · 159 |
| 9 | bütçe sınırı | sabitlerden hesap: en kötü ek para L1/L5/L10/L20 ≤ 17 / 49 / 88 / 166 ve gelirin ≤ %10'u; güç yıldızı beklentisi ≤ 0,24/bölüm |
| 10 | çevrimiçi sahte durum | kurucu: `{ type: "sandik", pi: 2 }` → `sd & 4`, kapı önünde pikap; ikinci olay yok sayılır. İstemci: `st.sd = 4` → ev açık çizilir. ODA_SURUM 1'de ev yok |
| 11 | görselsiz çalışma | `pr-ev-*` yokken ev kurulmaz, sandıklar ve `snd1.test` etkilenmez |

`snd1.test`'in 6. sınamasındaki para değerleri bu ekle değişir: sandık `6 + 5·L` = 11 · 31 · 56 · 106.

## 9. Karara bağlanamayan tek konu (öneriyle)

Evli 10 Dünya Turu ülkesinde haritada hem girilemeyen ev objesi hem girilebilir aile evi birlikte görünür. **Öneri:** bu sürümde
kapı parıltısı + ilk karşılaşma ipucuyla yetin; oynanınca karışıklık görülürse o 10 ülkede ülke ev objesi yerine ülkenin öbür
objesi yerleştirilir (ayrı iş, `engeller.js` partileri bittikten sonra).
