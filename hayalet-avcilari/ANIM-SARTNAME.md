# ANM2 şartnamesi: canlı objelerde kare yerine kod + parça resim

Kullanıcı (28 Kasım 2026): "leylek animasyonunda sadece leylekler üzerinden animasyon sağlansın … mümkün olanları kodlarla …
olmayanlarda parça resimlerle … leyleğin başı ve kanadı, yel değirmeninin pervanesi gibi". H = `hayalet-avcilari`.
Kanıt dosyaları (inceleme panoları, ölçümler): scratchpad `anim-plan/` → `p-PL.png`, `p-ES1.png`, `p-u1..4.png`, `p-a1..6.png`,
`fark.txt`, `fark-ulke.txt`, `kullanim.txt`. Kural: görseli yalnız ChatGPT üretir; animasyon yalnız görseldir (harita, çarpışma, ağ aynı).

## 1. Teşhis: koyu dikdörtgen ve "bütün nesne kıpırdıyor"

**Koyu dikdörtgen kare kalıntısı DEĞİL; kodun zemin gölgesi.** Ölçüm: `ulke-PL-2.webp` ve `an-ulke-PL-2-1..3.webp`'te piksellerin
%45–51'i tam saydam (alfa 0), alfa 1–60 yalnız %4–5 (kenar yumuşatması), dört köşe alfa 0; resimde dikdörtgen yok.
- `www/engeller.js:918-927` (`objeResmi`): gölge, yarıçapı `w*0.78` olan radyal geçişle `fillRect(-w/2,-w/2,w,w)` olarak boyanıyor.
  Kutunun kenar ortası merkezden `0.5w` uzakta = geçişin 0,64'ü → alfa `0.2*(1-(0.641-0.55)/0.45)` ≈ **0,16**; köşede 0,04.
  Yani geçiş sıfıra inmeden kutu kenarında kesiliyor: %16 siyah, keskin kenarlı dikdörtgen. Dolu objelerde resmin arkasında
  kalıyor; leylekte resmin yarısı boş (iki ince direk) olduğu için görünüyor. Kutu resmin en-boyuna uydurulduğundan
  (`objeKutusuUydur`, :361) dikdörtgen neredeyse resim kadar.
- **En küçük düzeltme (:921):** `w * 0.78` → `w * 0.5`, duraklar `0 → 0.22`, `0.6 → 0.16`, `1 → 0`. Geçiş kutu kenarında tam
  sıfıra iner, dikdörtgen kalmaz; bütün objelere uygulanır. (İsteğe bağlı, §4: parçalı objede `golge` alanıyla ayak izine iki küçük elips.)
- Not: oyunu çalıştırıp piksel almadım; teşhis kod okuması + alfa ölçümüne dayanır. Kabul testi madde 6 bunu pikselle sınar.

**Bütün nesnenin kıpırdaması üç ayrı nedenden:**
1. `engeller.js:1344-1346`: önce durağan önbellek (`resimCiz`), sonra canlı kare **üstüne** basılıyor; alttaki silinmiyor.
   Durağan `ulke-PL-2` (198×256, koyu kanatlı leylek) ile `an-ulke-PL-2-1` (186×256, beyaz leylek) FARKLI çizimler
   (aynı boya getirince güçlü fark %46) → pencerede çift görüntü.
2. `objeAnimCiz` (:1273-1283) kareyi durağanın hedef dikdörtgenine geriyor: 186→198 px, yatayda %6,5 esneme.
3. ChatGPT kareleri hareketsiz yerde de aynı değil: leylekte hareket bölgesi DIŞINDA piksellerin %78'i hafif (>12), %12'si güçlü
   (>48) değişiyor; 18 objede bölge dışı hafif fark %31–78 (`fark-ulke.txt`). Kareden otomatik parça ayırmak bu yüzden olmaz.

## 2. Sınıflandırma (80 anahtar; K = yalnız kod, P = parça resim + kod, Ç = kare dizisi kalır)

### 2.1 Canlı ülke objeleri (18): hepsi P. "Bölge" = hareketin kare içindeki kutusu (0-1), `fark-ulke.txt`

| Ö | Anahtar | Canlı | Parçalar (taban hariç) | Hareket bölgesi | Kod eki (K) |
|---|---|---|---|---|---|
| 1 | ulke-PL-2 | leylek | gövde, baş+boyun, ön kanat kapalı/açık, arka kanat | x0-0.68 y0-0.28 | — (pilot, Z34) |
| 1 | ulke-ES-1 | yel değirmeni (bugün canlı değil) | pervane (iki değirmende aynı parça) | iki göbek çevresi | — (pilot, Z35) |
| 2 | ulke-PL-1 | Wawel ejderi | alev (ağız pivotu, ölçek 0.6→1.25) | x0-0.95 y0.07-0.38 | kıvılcım parçacığı |
| 2 | ulke-BR-1 | ara papağanı | iki kanat (leylek kalıbı) | x0.36-1 y0.12-0.55 | — |
| 2 | ulke-IN-2 | tavus | açık kuyruk yelpazesi (kök pivotu, ölçek 0.35→1) | x0-0.33 y0.33-0.96 | — |
| 2 | ulke-CI-2 | fil | hortum (ağız pivotu, +35°) | x0.21-0.78 y0-0.58 | su fıskiyesi parçacığı |
| 3 | ulke-ZA-2 | penguen | iki yüzgeç (omuz pivotu) | x0.23-0.77 y0-0.56 | — |
| 3 | ulke-MG-2 | lemur | kuyruk (kök pivotu, ±18°) | x0.65-1 y0-0.48 | — |
| 3 | ulke-KE-1 | zürafa | baş+boyun (boyun kökü, −8°) | x0.16-0.59 y0-0.43 | — |
| 3 | ulke-KE-2 | flamingo | ortadakinin boyun+başı (+55° eğilme) | x0.26-0.61 y0.33-0.95 | su halkası |
| 3 | ulke-CA-2 | kunduz | kuyruk (kök, +25° kalk-vur) | x0.62-0.94 y0.20-0.56 | sıçrama damlası |
| 3 | tema5-obje1 | yavru ejder | iki kanat (±10°) | x0.04-0.96 y0.12-0.52 | burun dumanı pufu |
| 4 | ulke-CN-1 | panda | kol+bambu (omuz pivotu) | x0.45-0.77 y0.38-0.79 | — |
| 4 | ulke-PE-2 | lama | kulak (kök, 0→−50°) | x0.12-0.57 y0-0.32 | — |
| 4 | ulke-MX-2 | aksolotl | solungaç çifti (ölçek 1→1.15) | x0.25-0.91 y0.24-0.62 | kabarcık parçacığı |
| 4 | ulke-BD-2 | kaplan | kuyruk (alan %3) | x0.23-0.42 y0.38-0.62 | — |
| 5 | ulke-ID-1 | Komodo | dil (ağız pivotu, ölçekX 0→1; alan %1) | x0.82-0.95 y0.17-0.32 | — |
| 5 | ulke-ET-2 | gelada | kol+ot (omuz) | x0.25-0.79 y0-0.75 | — |
| 5 | ulke-SD-2 | deve | öndeki devenin başı (±4° çiğneme; alan %1) | x0.43-0.58 y0.54-0.68 | — |

(19 satır: ES-1 bugün `an-` karesi olmayan yeni canlı; 18 anahtar + ES-1.) Hepsinde taban ChatGPT'den YENİDEN gerekir: hareketli
kısım tabanın üstüne boyalı ve durağan ile kare 1 aynı çizim değil (güçlü fark %10–59).

### 2.2 Öbür 62 anahtar

| Sınıf | Anahtarlar | Nasıl / neden |
|---|---|---|
| **K** (19) | hayalet-suzul | kare 1 + ez-uzat (sy 1±0.04, sx ∓0.03, T 0,86 sn, pivot alt-orta) + ±1,5 px süzülme; göz kırpma için kare 4, 3–5 sn'de 0,12 sn |
| | boss-bekle | kare 1 + ölçek 1±0.03 (T 0,75 sn) + kırmızı hale alfası |
| | fare-bekle; timsah-cik, timsah-dur | nefes ölçeği 1±0.04; son ikisi zaten tek kare (animasyon değil) |
| | elmas, zumrut | fark yalnız pırıltıda (güçlü %3): kare 1 sabit + kodla gezen pırıltı |
| | mermi-enerji, mermi-baloncuk, mermi-yildiz, roket | kare 1 + ölçek/alfa titremesi (±%6–8, T 0,3 sn) + kod iz parçacığı |
| | guc-aura, efsane-aura, gorunmez-parilti, mucevher-parilti | kare 1 + alfa/ölçek nabzı, yavaş dönme (elips halkada dönme yok) + kod pırıltısı |
| | yuva-sis, yuva-duman | kare 1 + ±6 px kayma, ölçek 1±0.05, alfa nabzı (T 3 sn); dumanda iki kopya çapraz geçiş |
| | lav | kare 1 sabit + `lavCanli` kabarcığı + parlama nabzı (bugün 4 kare/sn'de bütün göl kıpırdıyor: fark %23–44) |
| | hikaye-fener | fark yalnız fener camında: kare 1 + kare 6 alfa çapraz geçişi + kod ışık hüzmesi |
| **P** (2) | menu-hayalet, hikaye-hayalet | sallanan kol parçası + gövdeye süzülme; yalnız menü/hikâye, düşük öncelik |
| **Ç** (41) | hayalet-puf, atici-saldiri, boss-kukre, boss-inis, boss-yenilgi, timsah, hayalet-dogus, hayalet-sarj | tek seferlik, biçim değiştiren diziler |
| | vurus, patlama, buz, duman, sifa, gorunmez, guc-patlama, seviye, seviye-atla, hasar, hasar-patlama, donma, cozulme, kalp-topla, yildiz-topla, toplama-halka, simsek, carpilma, havai-fisek, hikaye-parilti, kopru-in | 0,2–0,8 sn'lik efekt; her kare ayrı biçim (fark %85–99), hareketsiz kısım yok |
| | para | çevrilen iki yüz (hayalet/yıldız); 16 px, kullanıcı da kare saydı |
| | kedi, kopek, kus, yarasa, fare-kos, timsah-yuru | yürüyüş/kanat döngüsü, nesne zaten yer değiştiriyor, ekranda 14–40 px |
| | kasirga, selale, selale2, selale3, balik | akış/girdap dokusu kare ister; şelalede yalnız su bandı değişir (Z32 böyle tasarlandı) |

Yan bulgular: `balik`, `selale2`, `selale3` kareleri `liste.js`'te var ama `www/*.js`'te başvuru bulamadım; `timsah.js:525`
`timsah-isir` karesi istiyor, dosyası yok (yedeğe düşer).

## 3. Pilot tasarımı

Ortak: parça resmi anahtarı `pr-<obje>-<parça>`. Konum ve pivotlar **taban resminin hedef dikdörtgenine** göre 0-1
(`_objeYerlesim.kayit[0]`); aşağıdaki sayılar bugünkü resimlerden okunmuş BAŞLANGIÇ değerleridir, Z34/Z35 kesilince kesicinin
yazdığı `PARCA_YER` ile değiştirilir, pivotlar gözle bir kez ayarlanır. `e(u) = sin²(πu)` (0→1→0), `u` = pencere ilerlemesi.

### 3.1 ulke-PL-2 (leylek)

- **Taban:** YENİ (`pr-ulke-PL-2-taban`): iki direk, iki yuva, çimen, yavrular, büyük yuvada leyleğin yalnız bacakları. Bugünkü
  `ulke-PL-2` kalır (yedek ve oyun dışı kullanım).
- **Katman sırası (alttan üste):** gölge → taban → kanat-arka → gövde → baş → kanat-kapalı | kanat-ön.

| Parça | Yer (taban 0-1, parça pivotunun oturduğu nokta) | Pivot (parça içinde 0-1) | Hareket |
|---|---|---|---|
| govde | 0.27, 0.19 | 0.5, 0.9 (bacak üstü) | sy = 1 + 0.03·e(u) (kabarma) |
| bas (baş+boyun+gaga) | 0.31, 0.13 (boyun kökü) | 0.25, 0.95 | açı = −14°·e(u) + 3°·sin(12πu)·e(u) (geri atıp gaga takırdatır) |
| kanat-kapali | 0.25, 0.16 (omuz) | 0.8, 0.15 | yalnız u<0.12 ve u>0.88; alfa 1→0 çapraz geçiş |
| kanat-on (açık) | 0.25, 0.16 | 0.9, 0.85 (omuz ucu) | açı = +8° − 40°·e(u) + 6°·sin(6πu)·e(u); ölçek 0.6+0.4·e(u) |
| kanat-arka (açık) | 0.30, 0.15 | 0.1, 0.85 | ön kanadın aynası, genlik ×0.8, alfa e(u) |

- **Dinlenme pozu:** taban + gövde + baş (0°) + kanat-kapalı. Bu birleşim durağan önbellektir (A).
- **Pencere:** bugünkü tohumlu dönem aynen (4–8 sn, `objeAnimKare`'deki `periyot`/`faz`); pencere süresi 0,625 → **1,6 sn**.
  `CANLI_SES["ulke-PL-2"] = "leylek"` pencere başında bir kez (bugünkü `canliObjeSesi` değişmez; `k` = obje anahtarı).
- **Az hareket:** pencere hiç açılmaz, yalnız A çizilir; ses bugünkü 6–10 sn'lik tohumlu yolla sürer.
- **Yedek:** `pr-ulke-PL-2-*`'den biri bile yoksa obje eski durağan `ulke-PL-2` ile çizilir, canlı hareket yok; `an-ulke-PL-2-*`
  kareleri ÇİZİLMEZ (silinebilir; önce §6 testi).
- **Önbellek ve bütçe:** A = engel önbelleği (`engelResmi`, kare başı 1 `drawImage`). B = gölge + yalnız taban; pencere ilk
  açıldığında engel başına bir kez kurulur (`o._resim.taban`). Pencerede: B + 4 parça = 5 `drawImage`; aynı karede en çok 3 obje
  (bugünkü `animSayaci < 3`) → en çok +12. Parça resimleri `gorselKucuk` ile hedef boyuta önceden küçültülür.

### 3.2 ulke-ES-1 (yel değirmeni)

- **Taban:** YENİ (`pr-ulke-ES-1-taban`): iki değirmen PERVANESİZ (göbek mili görünür), yol, kayalar, çalılar. Bugünkü resimde
  kanatlar gövdenin üstüne boyalı; otomatik ayrılamaz.
- **Parça:** tek `pr-ulke-ES-1-pervane` (dört kafesli kanat + göbek, tam karşıdan, düz ışık). Pivot parça merkezi (0.5, 0.5).

| Örnek | Yer (taban 0-1) | Çap (taban genişliğine oran) | Faz |
|---|---|---|---|
| büyük değirmen | 0.30, 0.32 | 0.50 | tohum |
| küçük değirmen | 0.77, 0.405 | 0.30 | tohum + 0,7 rad |

- **Hareket:** sürekli dönme, açı(t) = faz + ∫ω; ω = 0,5 rad/sn (tur ≈ 12,6 sn); tohumlu pencerede (süre 2,4 sn) esinti:
  ω = 0,5 + 1,1·e(u). Katman: gölge → taban → pervaneler. `ezme: [0.94, 1]` (değirmen hafif yandan; gerekmezse 1).
- **Dinlenme pozu:** yok (sürekli). Önbellek = gölge + taban; kare başı 1 + 2 `drawImage` (dönmeli). `OBJE_DOGAL_BOY` 200 →
  anıt, tekrarlanmaz: ekranda en çok bir tane. Sürekli parça `animSayaci` sınırına sayılmaz.
- **Ses:** `CANLI_SES`'te kayıt yok; eklenmez (istenirse "ruzgar" ayrı iş).
- **Az hareket:** pervaneler sabit açıda (faz) önbelleğe gömülür; canlı çizim yok. **Yedek:** parça yoksa eski `ulke-ES-1`.

## 4. Veri biçimi ve uygulama adımları (`www/engeller.js`)

```js
// yer/pivot 0-1; hareket: (u, t, o) => ({ aci, sx, sy, alfa }) ; u pencere dışı null
const OBJE_PARCA = {
  "ulke-PL-2": { taban: "pr-ulke-PL-2-taban", sure: 1.6, parcalar: [
    { im: "pr-ulke-PL-2-kanat-arka", yer: [0.30, 0.15], pivot: [0.1, 0.85], en: 0.30, hareket: "kanatArka", dinlenme: false },
    { im: "pr-ulke-PL-2-govde", yer: [0.27, 0.19], pivot: [0.5, 0.9], en: 0.22, hareket: "kabar" },
    { im: "pr-ulke-PL-2-bas", yer: [0.31, 0.13], pivot: [0.25, 0.95], en: 0.20, hareket: "leylekBas" },
    { im: "pr-ulke-PL-2-kanat-kapali", yer: [0.25, 0.16], pivot: [0.8, 0.15], en: 0.18, hareket: "kapali" },
    { im: "pr-ulke-PL-2-kanat-on", yer: [0.25, 0.16], pivot: [0.9, 0.85], en: 0.30, hareket: "kanatOn", dinlenme: false } ] },
  "ulke-ES-1": { taban: "pr-ulke-ES-1-taban", sure: 2.4, surekli: true, parcalar: [
    { im: "pr-ulke-ES-1-pervane", yer: [0.30, 0.32], pivot: [0.5, 0.5], en: 0.50, hareket: "pervane", ezme: [0.94, 1] },
    { im: "pr-ulke-ES-1-pervane", yer: [0.77, 0.405], pivot: [0.5, 0.5], en: 0.30, hareket: "pervane", faz: 0.7, ezme: [0.94, 1] } ] },
};
```
`en` = parça genişliği / taban genişliği (kesici aynı ölçekle kestiği için `GORSEL_LISTESI` boyutlarından da hesaplanabilir;
tabloda yazılı değer önceliklidir). İsteğe bağlı `golge: [[cx, cy, rx, ry], …]` verilirse kutu gölgesi yerine bu elipsler.

1. `objeResmi` (:915): gölge düzeltmesi (§1). Sonra `P = objeParcaHazir(k)` (tablo var VE taban + bütün parça resimleri yüklü):
   varsa `im = taban`, hedef dikdörtgen tabandan; ardından `dinlenme !== false` parçaları dinlenme dönüşümüyle (u = null)
   aynı tuvale çiz. Az harekette sürekli parçalar da sabit açıyla buraya. `P` yoksa bugünkü yol (eski durağan).
2. Yeni `objeParcaDurum(o, zaman)`: `objeAnimKare`'nin tohum/dönem hesabı (ortak yardımcıya al), süre `P.sure`; dönüş `u` (0-1)
   ya da `null`; az harekette hep `null`. `surekli` objede pencere dışı da "canlı" sayılır (u = null, t akar).
3. Yeni `objeParcaCiz(ctx, o, P, u, zaman)`: `q = _objeYerlesim.kayit[0]`; B önbelleğini (`o._resim.taban`) bas; her parça için
   `translate(o.x+q[0]+yer[0]*q[2], o.y+q[1]+yer[1]*q[3]) → scale(ezme) → rotate(aci) → scale(sx,sy) → drawImage(im, -pivot[0]*w, -pivot[1]*h, w, h)`.
4. `engelleriCiz` döngüsü (:1344-1347): parçalı obje canlıysa `resimCiz` YERİNE `objeParcaCiz`; değilse `resimCiz` (A).
   `objeAnimKare` parçalı objede `null` döner (kare dizisi kapanır). `canliObjeSesi(o, canli ? anahtar : null, …)` aynı.
5. `objePayi`: açık kanat ve pervane taban dikdörtgeninden taşabilir; canlı çizim önbellek dışı olduğundan pay yalnız dinlenme
   pozunu kapsar. ZEM3A solması (`ctx.globalAlpha`) parça çizimine de aynen uygulanır (aynı blokta).
6. Dışa aktar (:1354): `OBJE_PARCA, objeParcaHazir, objeParcaDurum, objeParcaCiz`. Çarpışma kutusu, `o.w/o.h`, ağ: dokunulmaz.
7. `araclar/gorsel_kes.py`: yeni `PARCA_PAFTALAR` (aşağıda) ve `parca_paftalari(liste)`; `--ek Z34 Z35` ile seçilir.

## 5. ChatGPT istem blokları (CHATGPT-ISTEMI-UYUM.md'ye, Z33'ten sonra aynen)

### Z34: leylek yuvası, taban + parçalar (saydam, 6 hücre) — PİLOT

Kullanıcı (28 Kasım 2026): "leylek animasyonunda sadece leylekler üzerinden animasyon sağlansın … leyleğin başı ve kanadı".
Ekler: `U06.png`, `www/gorsel/ulke-PL-2.webp`.
Kesim: 1 pr-ulke-PL-2-taban, 2 pr-ulke-PL-2-govde, 3 pr-ulke-PL-2-bas, 4 pr-ulke-PL-2-kanat-kapali, 5 pr-ulke-PL-2-kanat-on,
6 pr-ulke-PL-2-kanat-arka; hepsi 1. hücrenin ölçeğiyle (taban en büyük kenar 256 px).

```
STYLE FOR THIS SHEET: match the attached stork-nest object exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same
colours and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only.

Sheet Z34: a STORK NEST PROP SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2
(512 px cells). The game stacks these parts and rotates them, so every part must be a clean separate cut-out at exactly the SAME
SCALE, with nothing else in its cell. No ground beyond the prop's own small grass tufts, NO cast shadow on the ground (the game draws
it), no text, at least 40 px clear margin in every cell.
1. BASE, WITHOUT THE ADULT STORK'S BODY: two wooden poles of different heights with twig nests on top, grass and small white flowers
   at the foot, a small stone; two fluffy white chicks sitting in the lower right nest. In the tall left nest only the adult stork's
   two thin red LEGS stand, ending in a clean cut at the top (the body is a separate part). About 330 x 430 px, centred.
2. The adult white stork's BODY ONLY: plump white oval torso with tail, NO head, NO neck, NO wings, NO legs. Clean rounded stump
   where the neck starts (upper right) so the neck part can overlap it. Drawn at the same place and size it has on top of cell 1.
3. The stork's HEAD AND NECK ONLY: long white S-curved neck, small head, dark eye, long red-orange beak pointing right. The lower end
   of the neck is a rounded stub; that end is the pivot the part turns around. Same place and size as on cell 1.
4. FOLDED WING ONLY (resting): one closed wing lying along the body, white with black flight feathers at the rear tip. The shoulder
   joint is at the upper right end of the part.
5. OPEN NEAR WING ONLY: the same wing spread wide to the LEFT, feathers fanned, white with black flight-feather tips. The shoulder
   joint is a small rounded stub at the RIGHT end of the part; nothing else attached.
6. OPEN FAR WING ONLY: the other wing spread wide to the RIGHT, slightly smaller and a little darker (it is behind the body). The
   shoulder joint is a small rounded stub at the LEFT end of the part.
Evenly lit parts, no highlights that would look wrong when the part rotates by 40 degrees. No text.
```

### Z35: yel değirmeni, taban + pervane (saydam, 2 hücre dolu) — PİLOT

Kullanıcı (28 Kasım 2026): "… yel değirmeninin pervanesi gibi". Kanatlar oyunda bu parçanın döndürülmesiyle çevrilir.
Ekler: `U06.png`, `www/gorsel/ulke-ES-1.webp`.
Kesim: 1 pr-ulke-ES-1-taban (en büyük kenar 256 px), 2 pr-ulke-ES-1-pervane (aynı ölçek); 3–6 boş.

```
STYLE FOR THIS SHEET: match the attached windmill object exactly: the same cute, chunky, hand-painted 3D-cartoon look, the same
colours and outline weight, seen from the same high three-quarter angle, one soft light from the UPPER LEFT. Original art only.

Sheet Z35: LA MANCHA WINDMILLS SPLIT INTO ANIMATION PARTS for a cute top-down ghost-hunting game. TRANSPARENT background, grid 3 x 2
(512 px cells). Only cells 1 and 2 are used; cells 3, 4, 5 and 6 stay completely EMPTY and transparent. No cast shadow on the ground
(the game draws it), no text, at least 40 px clear margin.
1. BASE, WITHOUT ANY SAILS: the same scene as the attached image but both windmills have NO sails and NO sail arms at all. A big
   white round tower with a dark slate conical cap on the left, a small one further back on the right; sandy path, dry yellow grass,
   grey rocks, green bushes on a small ground patch. On the front of each cap only a short wooden axle stub with a round hub is
   visible where the sails will be attached. About 430 x 410 px, centred.
2. ONE SAIL ROTOR ONLY, seen STRAIGHT FROM THE FRONT (a flat, perfectly symmetric X): four identical wooden lattice sails with pale
   cream canvas panels on four arms at exactly 90 degrees to each other, joined by a round wooden hub exactly in the CENTRE of the
   cell. Arm length about 190 px from the hub centre. Evenly lit, NO directional highlight, NO shadow, so it still looks right at
   any rotation angle. Nothing else in the cell.
No text.
```

**Kesim tarifi (`gorsel_kes.py`, yeni):** `PARCA_PAFTALAR = {'Z34': ('ulke-PL-2', ['taban','govde','bas','kanat-kapali','kanat-on',
'kanat-arka'], 256), 'Z35': ('ulke-ES-1', ['taban','pervane',None,None,None,None], 256)}`. Kaynak `gorsel/hamzemin/<KOD>.png`
(`codex_gorsel.py` oraya koyar). Her hücre `soluklari_sil` + kendi dolu kutusuna kırpılır; ölçek TEK: `256 / max(taban kutusu)`
bütün hücrelere. Çıktı `www/gorsel/pr-<obje>-<parça>.webp` (kalite 88). Kesici ayrıca her parçanın hücre içi kutu merkezini taban
kutusuna oranlayıp `liste.js`'e `PARCA_YER = {"pr-ulke-PL-2-bas": [x, y], …}` yazar (ChatGPT parçayı "yerinde" çizdiyse ilk
yerleşim hazır gelir; sapma olursa `OBJE_PARCA.yer` elle düzeltilir). Pervanede boş hücre denetimi: 3–6 doluysa uyarı.
**GORSEL_LISTESI kayıtları** (boyutları kesici yazar): `pr-ulke-PL-2-taban`, `-govde`, `-bas`, `-kanat-kapali`, `-kanat-on`,
`-kanat-arka`; `pr-ulke-ES-1-taban`, `-pervane`. Üretim: `python3 araclar/codex_gorsel.py Z34 Z35` → `python3 araclar/gorsel_kes.py --ek Z34 Z35`.
Not: `codex_gorsel.py` `www/gorsel/` eklerini 384×384 RGB'ye çevirir (oran bozulur, zemin siyah); üslup başvurusu için yeterli.

## 6. Pilot kabul testi (`test/anm1.test.mjs`)

Dikkat: bu dosya bugün VAR ve başka bir işi sınıyor (ANM1: toplanabilir, mermi pop'u, roket izi; 134 satır). Aşağıdakiler ona
yeni bölüm olarak eklenir; ayrı dosya istenirse `test/anm2.test.mjs`. Düzen aynı: yerel http + Playwright, 390×844.
`drawImage` kaynağını kaydeden sarmalayıcı bağlamla, `tema: "PL", tur: "obje2"` ve `tema: "ES", tur: "obje1"` engelleriyle:
1. Pencere içi (`objeParcaCiz(ctx, o, P, 0.5, t)`): kaynaklar = 1 taban önbelleği + yalnız `pr-ulke-PL-2-*`; taban BİR kez.
2. Hiçbir çağrıda `an-ulke-PL-2-*` (ve `an-ulke-ES-1-*`) kaynağı yok; parçalı objede `objeAnimKare` `null`.
3. Pencere dışı: obje başına tek `drawImage` (A). ES-1'de 1 + 2.
4. Yalnız parça oynar: u = 0.2 ve u = 0.5 çizimlerinde taban dikdörtgeninin alt %60'ının piksel özeti AYNI, üst-sol leylek
   bölgesi FARKLI. ES-1'de iki farklı `t` için göbek çevresi farklı, alt yarı aynı.
5. Parça yokken yedek: `GORSEL`'den bir `pr-` anahtarı silinince eski `ulke-PL-2` çizilir, parça ve kare çizimi yok, hata yok.
6. Dikdörtgen yok: `objeResmi` çıktısında çarpışma kutusunun dört kenar orta noktasında, resmin saydam olduğu yerde alfa ≤ 2.
7. Az hareket (`animAzHareket` açık): `objeParcaDurum` `null`; ES-1'de de yalnız 1 `drawImage`; `canliObjeSesi` yolu hata vermez.
8. Yalnız görsel: çizimden önce/sonra `o.x, o.y, o.w, o.h` ve `engelCarpisir` sonucu aynı; `pageerror` listesi boş.
Ayrıca gözle: TR/390 px Polonya ve İspanya bölümünde ekran görüntüsü; `test/gor2.test.mjs` yeşil kalır.

## 7. Yaygınlaştırma

| Parti | İçerik | Pafta |
|---|---|---|
| 0 | gölge düzeltmesi (§1) + pilot Z34, Z35 + test | 2 |
| 1 | PL-1, BR-1, IN-2, CI-2 (obje başına taban + en çok 2 parça = 3 hücre, paftada 2 obje) | 2 |
| 2 | ZA-2, MG-2, KE-1, KE-2, CA-2, tema5-obje1 | 3 |
| 3 | CN-1, PE-2, MX-2, BD-2, ID-1, ET-2, SD-2 (son üçü tek pafta: 2'şer hücre) | 3 |
| 4 | K sınıfı 19 anahtar: resim yok, yalnız kod; sıra: lav, hayalet-suzul, mücevherler, mermiler, auralar, sis/duman, fener | 0 |
| 5 | menu-hayalet, hikaye-hayalet kol parçaları (isteğe bağlı) | 1 |

Toplam tahmin: **10 pafta** canlı objeler (2 pilot + 8), isteğe bağlı +1; K için pafta yok. Her partide: istem bloğu → üretim →
kesim → `OBJE_PARCA` satırı → pivot ayarı → o objenin `an-<obje>-1..3` karelerinin `ANIMASYON`/`liste.js`'ten çıkarılması.
Parti 4 bittiğinde 54 kare (18 obje × 3) + K sınıfının 50 küsur karesi paketten düşer.

## Kullanıcıya sorular (öneriyle)

1. **Parçası henüz gelmemiş 16 canlı objede bugünkü kare dizisi kalsın mı?** Öneri: hemen KAPATILSIN (durağan resim + ses);
   çünkü çift görüntü, %6'ya varan esneme ve bütün nesnenin kıpırdaması hepsinde var. Partiler geldikçe parçalı hâliyle açılır.
2. **Değirmen pervanesi sürekli mi dönsün?** Öneri: sürekli ve yavaş (tur ≈ 12,6 sn), 4–8 sn'de bir kısa esintiyle hızlansın;
   öbür canlılar gibi yalnız pencerede dönerse dur-kalk yapay görünür. Az harekette sabit.
