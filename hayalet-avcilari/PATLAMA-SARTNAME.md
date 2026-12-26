# PTL0 şartnamesi: bomba ve füze gerçek animasyonla, patlamada saçılma

Kullanıcı (kelimesi kelimesine): "Bu ilave güçlerle ilgili de mesela bomba füze bunlar gerçek animasyonlarla çalışsın ve
hayaletlerde patlama etkisi ile saçılma etkisi oluştursun devam eden işi bozma bunu da yap". H = `hayalet-avcilari`.
İki parça: **A** = `www/anim-ek.js` (yalnız görsel), **B** = `www/game.js` (oynanış, ağ). Hasar, yarıçap, fiyat, stok DEĞİŞMEZ.

## 0. Koddan çıkan bugünkü durum (satırlar `www/game.js`)

- Bomba (`useWeapon` :1659-1695): oyuncunun ayağında ANINDA patlar; r = 200, 10 hasar. Tek kişilikte ve kurucuda zaten itme var:
  `detourVx/Vy = 320·(1 − d/r)`, `detourTime = 0.4` (:1679-1682) → merkezde en çok 320 × 0,4 = **128 px**, sabit hızla, birden durur.
  İstemcide `areaDmg {x,y,r,dmg,by}` gider (:1664); kurucunun işleyicisi (:5202-5214) yalnız hasar verir, **itme yok**.
- Roket (:1769-1802, `updateEffects` :1851-1913): 720 px/sn düz uçuş, isabette 25 hasar; ayrıca **r = 110 içinde 12 sıçrama hasarı**
  ve itme (ana hedef 360 × 0,45 = 162 px; çevre 300·(1 − d/110) × 0,4 ≤ 120 px). İstemcinin `rocketShot`'ını kurucu gerçek roket
  olarak oynatır (:5218-5243) → itme orada zaten uygulanıyor.
- İtme `detour*` alanlarını kullanır; bunlar hayaletin engel dolanma alanlarıdır (:7818-7878), BFS/kaçış onu ezer (:7822-7836),
  donmuş hayalet hareket bloğuna hiç girmez (:7722-7729). Yani "saçılma" bugün yarım: sönümsüz, görselsiz, çevrimiçinde eksik.
- Görsel: `esya-bomba`, `esya-roket`, `an-patlama-1..3`, `an-duman-1..3`, `an-roket-1..3` VAR. `aeBombaVurus` = parlama 0,25 + sarsıntı (0,25; 6).
- Ağ kuralı (`firebase/database.rules.json` :117-133): olay alanları `type, by, x, y, r, dmg, gi, pi, duration`; başkası reddedilir.
  Oyuncu düğümünde `gc` 0-255 sayı (:56), bugün bit 0 güç, bit 1 kasırga (`gucuGonder` :4814-4822).

## 1. Bomba

| Sabit | Değer | Gerekçe |
|---|---|---|
| `BOMBA_R` | 200 | değişmez (WEAPONS açıklaması, `areaDmg.r`) |
| `BOMBA_HASAR` | 10 | değişmez |
| `BOMBA_MENZIL` | 260 px | 390 px genişlikte ekranın içinde kalır; r = 200 ile oyuncunun dibi de çoğu atışta kapsanır |
| `BOMBA_UCUS` | 0,40 sn | 260 px'te 650 px/sn; göz izler, panik düğmesi hissi bozulmaz |
| `BOMBA_FITIL` | 0,20 sn | yere değiş + iki kırmızı nabız; toplam gecikme 0,60 sn |
| `BOMBA_YAY` | 60 + 0,1·mesafe, en çok 90 px | görsel yükseklik: `z(u) = 4·YAY·u·(1−u)` |

- **Hedef seçimi** (`bombaHedefSec(px, py)`, kurucu ve istemcide aynı kod): adaylar = oyuncunun kendi noktası + ekrandaki
  (`gorunurPencereDisi` değil) ve `BOMBA_MENZIL` içindeki her hayaletin konumu. Puan = o noktanın 200 px'indeki hayalet sayısı;
  eşitlikte oyuncuya yakın olan. Oyuncunun kendi noktası aday olduğu için vurulan sayı bugünkünden AZ OLAMAZ. Hiç hayalet yoksa
  bakış yönünde (`player.facing`) 140 px; nokta duvar içindeyse (`collidesWalls(x, y, 10)`) 20 px'lik adımlarla geri çekilir.
- **Akış:** `useWeapon` stoğu hemen düşer → `game.effects.push({type:"bomba", x0,y0,x1,y1, t:0})` → uçuş (0,40) → yere değer →
  fitil (0,20) → `bombaPatlat(e)`: bugünkü hasar döngüsü `(e.x1, e.y1)` merkezli + §4 itme + §3 görsel + `audio.bomba()`.
- **Oyuncuya zarar: yok** (bugün de yok). Bomba havadayken oyuncu ölürse yine patlar (stok harcandı).
- **Farklar:** merkez oyuncu değil seçilen nokta; 0,60 sn gecikme; `showFloat("💣 n")` patlama anında.

## 2. Füze

Yörünge, hız (720), isabet koşulu, 25 + 12 hasar, r = 110 aynen kalır. Eklenenler:
- Kalkış: namluda 0,12 sn parlama + roket 0,6 → 1,0 ölçekle belirir (`aeRoketKalkis`); çizimde ±2 px sinüs yalpa (konum değişmez).
- İz: var olan 40 ms'lik duman (`aeRoketGuncelle`) + her 60 ms'de 1 kıvılcım; az harekette yalnız duman.
- Çarpma: §3 patlaması `r = 110`, `tur = "roket"`; sarsıntı (0,15; 3), ekran parlaması yok.
- Alan etkisi: hasar DEĞİŞMEDEN, var olan itme §4 sistemine taşınır: ana hedef `ROKET_ITME_ANA = 140 px`, çevre
  `ROKET_ITME_CEVRE = 110 px` üst sınırla (bugünkü 162 / 120'nin biraz altı: sönümlü itme aynı yolu daha kısa sürede alır).

## 3. Patlama görseli (r = oyun yarıçapı; kare dizisi kalır, Ç sınıfı)

| Katman | Zaman (sn) | Ne | Az hareket |
|---|---|---|---|
| yerel parlama | 0-0,08 | `lighter` radyal beyaz-sarı, yarıçap 0,6r | yok |
| ekran parlaması + sarsıntı | 0-0,25 | yalnız KENDİ bomban: `aeBombaVurus`; roket (0,15; 3) | yok (işlevler zaten keser) |
| kare dizisi `patlama` | 0-0,60 | `animEfektEkle("kare", …, {boyut: 2r})`, bugünkü gibi | kalır |
| şok halkası | 0-0,45 | bugünkü `boom` efekti: yarıçap 0 → r (tam yarıçapı gösterir), çizgi 6 → 1 px | kalır |
| enkaz | 0-0,8 | bomba 10, roket 6 parça; hız 140-300 px/sn, yerçekimi 600, dönen 3×5 px koyu turuncu | yok |
| duman | 0,15-1,05 | 4 (roket 2) `duman` karesi, merkezden 0,3r açıkta, boyut 60-90, 20 px/sn yükselir | 1 tane |
| yerde iz | 0-6 | koyu elips 0,45r × 0,30r, alfa 0,35; son 1 sn'de söner; varlıkların ALTINDA | kalır |

Bütçe: `PATLAMA_ENCOK = 3` tam katmanlı patlama; fazlası yalnız kare dizisi + halka. Üst sınırlar: enkaz 30, duman 12, iz 4
(en eski düşer). Tam patlama başına en çok 18 çizim çağrısı → kare başı en çok 54. Görünüm dışındaki patlama (`aeEkranda` değil)
çizilmez, yalnız izi kaydedilir. Bomba uçuşu: `esya-bomba` resmi, `(x, y − z)`'de, 540° döner, ölçek `1 + 0,25·sin(πu)`,
yerde gölge elipsi (z büyüdükçe küçülür); fitilde iki nabız (ölçek 1 → 1,15) ve kırmızı ton. Az harekette dönme ve nabız yok.

## 4. Saçılma (itme): yalnız kurucuda ve tek kişilikte konum değiştirir, hasar vermez

| Sabit | Değer | Gerekçe |
|---|---|---|
| `ITME_SONUM` | 6 /sn | `v(t) = v0·e^(−6t)`; yolun %95'i 0,5 sn'de; birden durma yok |
| `ITME_YOL_BOMBA` | 24 + 104·(1 − d/200) px | merkezde 128 px = bugünkü en çok değer; kenarda 24 px (görünür ama küçük) |
| `ITME_YOL_ROKET` | ana 140; çevre 20 + 90·(1 − d/110) | bugünkü 162 / 120'nin altında |
| `ITME_SURE` | 0,6 sn ya da hız < 20 px/sn | sonra kayıt silinir |
| `ITME_SERSEM` | 0,25 sn | bu sürede yapay zekâ hızı 0 (kısa sersemleme); ayrı donma yok |
| `ITME_KATSAYI` | küçük (r 14) 1,25 · normal (r 22) 1,0 · boss (r 44) 0,25 | boss kaymaz gibi dursun ama tepki versin |

- Başlangıç hızı `v0 = yol · ITME_SONUM`, yön merkezden dışa (d < 1 ise rastgele açı). Kayıt: `g.itme = {vx, vy, t}`; `detour*`
  alanlarına YAZILMAZ (:1679-1682, :1886-1888, :1901-1903 kaldırılır) → dolanma mantığı ile karışmaz.
- **Adım** (`hayaletItmeAdim(g, dt)`, hayalet güncellemesinde yapay zekâ hareketinden ÖNCE): hareketin kendi kalıbı (:7841-7845)
  eksen eksen: `collidesWalls(nx, g.y, g.r)` değilse x, sonra y. Tıkanan eksenin hızı 0 yapılır (sekme yok). Hayalet hangi engele
  giremiyorsa (duvar, obje, su, kapalı geçit, bölge sınırı) itmeyle de giremez, çünkü AYNI sınama kullanılır; kenarda durur.
- **Dönüş:** itme bitince `g.itme = null`, `g.detourTime = 0`, `g._kacisT = 0`; takılma sayaçları (:7847-7878'deki "tıkalı"
  dalları) itme süresince işletilmez. Hayalet kaldığı yerden kovalamaya döner.
- **İtilmeyenler:** donmuş (`frozenUntil > now`: hasar alır, yerinde kalır), kasırga yörüngesindeki (`kasirgaYorunge`),
  ölmek üzere olan (hasar sonrası `hp ≤ 0`: `killGhost`, ölüm izi `ghostFade` merkezden dışa 300 px/sn savrulur: `e.savrul`).
  Yuvadan yeni çıkan hayalet olağan itilir; duvar sınaması yuvaya geri sokmaz.
- **Görsel (A):** itilen hayalet 0,25 sn itme yönünde ez-uzat (1,25 × 0,85 → 1), 80 ms beyaz parıltı; az harekette yok.
- **Denge (±%5):** hasar, yarıçap ve en çok yer değiştirme (128 px) bugünkü tek kişilik değerle aynı ya da altında; değişen
  0,60 sn'lik gecikme ve merkezin kalabalığa kayması. Bölüm süresi 65-204 sn ve tabanını doğum hızı belirliyor (DENGE-SARTNAME
  §1); bölümde 2 bomba → en çok 1,2 sn gecikme = %0,6-1,8. Çevrimiçinde istemcinin bombasına itme eklenir (bugün yok): hayalet
  en çok 128 px uzaklaşır, 60-100 px/sn ile 1,3-2 sn'de döner; hasar aynı olduğundan öldürme süresi değişmez. Ölçüm: `test/ptl1` madde 9.

## 5. Öbür eşyalar: bu işte dokunulmaz

Şimşek, dondurma, kasırga, görünmezlik, ilk yardım: oynanış ve görsel AYNEN. Tek temas: donmuş hayalet itilmez (§4) ve
kasırgadaki hayalet itilmez. Küçük görsel ek önerilmez (hepsinin kendi kare efekti var: `simsek`, `donma`, `kasirga`, `gorunmez`, `sifa`).

## 6. Çevrimiçi

- **Bomba, istemci:** hedefi kendi seçer, uçuşu ve fitili yerelde oynatır; PATLAMA ANINDA `{type:"areaDmg", x:x1, y:y1, r:200,
  dmg:10, by}` yollar (alanlar bugünkü; yeni alan YOK, kural değişmez). Yerelde görsel + `vurduklarim` kaydı bugünkü gibi.
- **Kurucu** (`areaDmg` işleyicisi :5202): hasar bugünkü; `ev.r === BOMBA_R` ise ayrıca `hayaletItmeUygula(ev.x, ev.y, 200, "bomba")`.
  (:5020'deki `r: 90` güç patlaması itme almaz.) Gönderenin konumundan `BOMBA_MENZIL + 80` px'ten uzak merkez o sınıra çekilir.
- **Füze:** değişiklik yok; kurucu roketi oynattığı için §4 itmesi kendiliğinden kurucuda uygulanır.
- **Öbür oyuncular:** itilen hayaletleri konum eşitlemesiyle görürler. Patlamayı görmeleri için `gc` bit alanı genişler:
  bit 2 = "bomba havada" (0,6 sn), bit 3 = "roket attı" (0,3 sn). Kural zaten `gc ≤ 255`; satır değişmez. İzleyen taraf
  yükselen kenarda `bombaHedefSec(rp.x, rp.y)` ile hedefi YEREL hesaplar ve yalnız görseli oynatır (hasar, itme yok).
- `ODA_SURUM` artmaz: yeni olay türü ve alan yok; eski istemci bit 2-3'ü yok sayar.

## 7. Görsel gereksinimi

Var olanlar yeter: uçan bomba `esya-bomba`, roket `an-roket-*`, patlama `an-patlama-*`, duman `an-duman-*`; enkaz, halka, iz, parlama
kodla. **Z51 zorunlu değil.** İstenirse (kod çizimi yedek kalır) UYUM.md'ye eklenecek blok:

### Z51: bomba ve patlama parçaları (saydam, 6 hücre) — İSTEĞE BAĞLI

Kullanıcı (28 Kasım 2026): "bomba füze bunlar gerçek animasyonlarla çalışsın". Kod çizimi yedektir.
Ekler: `U06.png`, `www/gorsel/esya-bomba.webp`.
Kesim: 1 pt-bomba (128), 2 pt-bomba-kizgin (128), 3 pt-iz (192), 4 pt-enkaz-1 (48), 5 pt-enkaz-2 (48), 6 pt-halka (256).

```
STYLE FOR THIS SHEET: match the attached bomb icon exactly: cute, chunky, hand-painted 3D-cartoon look, thin dark outline, one soft
light from the UPPER LEFT. Original art only.

Sheet Z51: BOMB AND EXPLOSION PARTS for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2 (512 px cells), one
object per cell, centred, at least 60 px clear margin, no ground, no cast shadow, no text.
1. A round black cartoon bomb with a short fuse and a tiny spark, evenly lit so it can spin in the air. About 300 px.
2. The same bomb at the same size and position, glowing hot red-orange from inside, fuse almost burnt, spark bigger.
3. A scorch mark seen from above: a soft irregular dark soot stain, darker in the middle, fading to fully transparent at the edge,
   flat on the ground (an ellipse about 380 x 250 px). No flames.
4. One small chunk of charred debris with a glowing orange edge, about 120 px.
5. A different small chunk of debris, about 120 px.
6. A thin bright shock-wave ring seen from the same high angle (an ellipse, 400 x 280 px), white-yellow, soft glow, empty inside.
No text.
```

Kesim tarifi: `gorsel_kes.py` `EK_PAFTALAR['Z51'] = [('pt-bomba',128),('pt-bomba-kizgin',128),('pt-iz',192),('pt-enkaz-1',48),
('pt-enkaz-2',48),('pt-halka',256)]`; kaynak `gorsel/hamzemin/Z51.png`. Üretim: `python3 araclar/codex_gorsel.py Z51` → `python3 araclar/gorsel_kes.py --ek Z51`.
A parçası `gorsel("pt-…")` varsa onu, yoksa kod çizimini kullanır.

## 8. Uygulama

**Parça A (`anim-ek.js`; imzalar SABİT, game.js bunları çağırır; hepsi `now = performance.now()` varsayılanlı):**
- `aeBombaAt(x0, y0, x1, y1, ucus = 0.40, fitil = 0.20, now)` → `{ patlamaAni }`; yalnız görsel kayıt.
- `aeBombalariCiz(ctx, now)`: havadaki ve fitildeki bombalar (varlık katmanında).
- `aePatlamaEkle(x, y, r, tur = "bomba", kendi = true, now)`: §3 katmanları; `kendi` ise ekran parlaması + sarsıntı.
- `aePatlamaZeminCiz(ctx, now)` (izler; varlıkların altında) · `aePatlamaCiz(ctx, now)` (parlama, enkaz, duman; üstünde).
- `aeItmeBasla(g, nx, ny, guc01, now)` → `g._aeItme`; `aeItmeDonusum(g, now)` → `{ sx, sy, aci, parla }` ya da `null`.
- `aeRoketKalkis(x, y, aci, now)`; `aeRoketGuncelle`'ye kıvılcım. `aePatlamaSayac()` → `{ patlama, enkaz, duman, iz, bomba }`.
- `aeBombaVurus` kalır (içeriği aynı), `aePatlamaEkle` içinden çağrılır.

**Parça B (`game.js`):**
1. Sabitler (§1, §4) `KASIRGA_*` sabitlerinin yanına. 2. `bombaHedefSec(px, py)`. 3. `useWeapon` "bomba": anında patlama yerine
`game.effects`'e `bomba` kaydı + `aeBombaAt`. 4. `updateEffects`: `bomba` dalı (süre dolunca `bombaPatlat(e)`; istemcide `areaDmg`
burada yollanır). 5. `hayaletItmeUygula(cx, cy, r, tur, anaHedef)` ve `hayaletItmeAdim(g, dt)`; `detour` itmeleri kaldırılır.
6. Roket patlaması (:1880-1911) yeni itmeyi ve `aePatlamaEkle(…, 110, "roket")`'i çağırır; kalkışta `aeRoketKalkis`.
7. `areaDmg` işleyicisi (:5202): itme + merkez sınırı. 8. `gucuGonder` (:4818): bit 2-3; alıcı tarafta (:5327-5338 deseni) görsel.
9. Hayalet çiziminde `aeItmeDonusum`; çizim sırasına `aePatlamaZeminCiz`, `aeBombalariCiz`, `aePatlamaCiz`.

**Test (`test/ptl1.test.mjs`, Playwright, `aki1.test.mjs` düzeni):**
1. A, çizim sayımı: tek `aePatlamaEkle` → sayaç `{patlama 1, enkaz 10, duman ≤ 4, iz 1}`; 5 patlama → tam katmanlı en çok 3, enkaz ≤ 30, iz ≤ 4.
2. A, az hareket: enkaz 0, parlama ve sarsıntı ofseti 0, `aeItmeDonusum` `null`; kare dizisi ve iz var.
3. B: bomba kullanılır → 0,3 sn'de hiçbir hayaletin canı düşmemiş, `game.effects`'te `bomba`; 0,7 sn'de patlamış.
4. Hedef: 3'lü küme 180 px ötede, tek hayalet dipte → merkez kümede; menzil dışı kümede merkez ≤ 260 px.
5. Hasar aynı: r = 200 içindeki her hayalet tam 10 kaybeder, dışındaki 0; roket 25 + çevre 12.
6. İtme: merkeze 20 px'teki hayalet 0,6 sn'de 100-130 px, 190 px'teki 20-35 px uzaklaşır; boss aynı yerde bunun ×0,25'i (±%15).
7. Duvar: hayaletin arkasında duvar varken hiçbir karede `collidesWalls(g.x, g.y, g.r)` doğru olmaz; donmuş hayalet yer değiştirmez.
8. Dönüş: patlamadan 2 sn sonra itilen hayalet oyuncuya yaklaşıyor (uzaklık azalıyor), `g.itme` boş.
9. Çevrimiçi (iki sayfa, `cevrimici.test.mjs` düzeni): istemci bomba atar → `pendingEvents`'te patlama anında `areaDmg` (yalnız
   izinli alanlar); kurucuda hayalet hem hasar alır hem itilir; kurucu `gc` bit 2'yi görür ve görsel oynatır.
10. Bütçe: 3 patlama + 30 hayalet sahnesinde 120 karelik ortalama kare süresi, patlamasız sahnenin en çok +2 ms'si; `pageerror` yok.

## Karar verilemeyen tek konu (öneriyle)

Öbür oyuncuların patlamayı görmesi: önerim `gc` bit 2-3 (kural ve oda sürümü değişmez, konum izleyende yerel hesaplanır; birkaç
on piksel sapabilir). Tam konum istenirse olay kurucudan geri yayımlanmalı: yeni düğüm + kural satırı + `ODA_SURUM` 3 gerekir.
