# Harita yaması (HDZ1, 1. aşama)

Haritalar tohumla üretilmeye devam eder. Elle yapılan düzenlemeler (taşı, sil, ekle) bir **yama** olarak üretimden
SONRA uygulanır. Modül: `www/harita-yama.js` (`window.HaritaYama`). 2. aşamadaki düzenleyici (`harita-duzenle.html`)
bu API'yi kullanacak.

## Ne zaman uygulanır

`game.js` bölüm kurulumunda (`startGameAdim`, `nextLevelAdim`) harita, su, diken, lav üretilip oyuncu konduktan sonra,
hayalet/bot yol ızgaraları, zemin katmanı ve ilk çizim ısıtması kurulmadan önce `HaritaYama.bolumKuruldu()` çağrılır.
Değişen engel dizileri (`walls`, `waters`, `spikes`, `lavas`) yeni bir diziyle değiştirilir: dizinin kimliğine bakan
önbellekler (engel sütunları, hayalet ve bot ızgaraları, sunucu harita imzası) kendiliğinden yenilenir. `game` içinde
aynı diziyi tutan alanlar (`_kopruSular`, `_caliSular`) da yeni diziye çevrilir. Ardından `engelTuvalleriBirak()` ve
`engelBicimleriniKur()` yeniden çalışır.

Yama sonrası avcı bir engelin içinde kalırsa `ensurePlayerSafe()` onu en yakın boş yere iter. Bölge kotaları
(`bolgeKota`) ve köprü kilitleri (`kopruAcik`) değiştirilmez. Köprü koridoruna (köprü ve iki ucu; köprüsü bilinmeyen
geçitte bütün nehir şeridi) ve arena kapısına taşınan ya da eklenen nesne atlanır. Başka nesnelerle üst üste gelmek
serbesttir. Düzenleyici API'de reddin sebebi `HaritaYama.sonRed` alanındadır: `'kilitli'` ya da `'gecit'`. Taşınan veya eklenen yuvanın bölgesi ve ulaşılırlığı (`ulasilir`) yeniden hesaplanır.

Yama yoksa `bolumKuruldu()` hiçbir nesneye dokunmaz: harita önceki ile birebir aynıdır.

## Harita anahtarı

`haritaYamaAnahtari()` iki biçimden birini döndürür:

- Dünya Turu: `tur-<ÜLKEKODU>`, örneğin `tur-TR`. Her ülke tek bir haritadır; ileride ülke içinde bölüm olursa `-<n>` eklenir.
- Klasik oyun: `bolum-<level>`.

## Türler (`HaritaYama.turler`)

Her kayıtta şu alanlar bulunur:

- `tur`, `ad`
- `dizi()` (alıcı), `kimlik(o)`
- konum: `al(o)` ve `ver(o, x, y)` (dikdörtgenlerde merkez), `boyut(o)`
- yetenekler: `silinebilir`, `tasinabilir`, `kopyalanabilir`, `kilitli`
- `ekle(katalogOgesi, x, y, olcek)`, `onbellekTemizle(o)`

| tür | dizi | durum |
|---|---|---|
| duvar | `walls` (sınır, yuva, süs, ev, yapı kutuları hariç; ülke objeleri `tur: obje1/obje2`) | düzenlenebilir |
| yapi | `walls` içinde `anahtar` alanlı ünlü yapılar | düzenlenebilir |
| su | `waters` (geçit hariç) | düzenlenebilir |
| diken | `spikes` | düzenlenebilir |
| lav | `lavas` | düzenlenebilir |
| yuva | `yuvalar` (+ çarpışma kutusu `walls` içinde) | düzenlenebilir |
| donati | `_yolculukDonatilar` (+ büyük süsün çarpışma kutusu) | düzenlenebilir |
| canli | `_ulkeDonatilar` (ülkeye özgü hareketli donatılar, çarpışmasız) | düzenlenebilir |
| sandik | `sandiklar` | düzenlenebilir (ekleme: bölümün ilk sandığının kopyası) |
| ev | `ev` (+ `ev.duvar`); market de bir evdir (`ev.market`) | düzenlenebilir (haritada tek ev) |
| hayvan | `HY.liste` (hayvanlar.js) | düzenlenebilir (liste olarak saklanır, aşağıya bak) |
| cali | `calilar` (çalı / ülke çimi) | düzenlenebilir |
| sinir | ilk 4 duvar (dış sınır) | kilitli |
| gecit | geçit nehirleri | kilitli |
| kopru | `kopruler` (yolculuk geçitleri) | kilitli |
| dogus | avcı doğuş noktası | kilitli |
| tak | boss arenası takı | kilitli |
| arena | boss arenası girişi | kilitli |
| portal | bölüm portalı | kilitli |
| timsah, balik | `timsahlar`, `baliklar` | kilitli, salt liste |

Kilitli türler değişmez: `tasi`, `sil` ve `ekle` bu türlerde `false` / `null` döner.

### HDZ2a eklemeleri

- `canli`: ülkeye özgü hareketli donatılar (`ulke-canli-donati.js`, `game._ulkeDonatilar`). Çarpışmasızdır, yalnız görseldir. Katalog `udonati-<KOD>-<n>` (grup `Hareketli objeler`). Taşınınca çizim kutusu ve bölgesi yeniden hesaplanır.
- `hayvan`: `hayvanlar.js` (`HY.liste`). Hayvanlar bölümün ilk karesinde `hayvanlariKur()` ile yerleşir. Yer duvarlara, suya ve zemin yollarına bağlı olduğu için sıra kimliği kararlı değildir. Bu yüzden hayvan düzenlemesi `tasi/sil/ekle` yerine bütün liste olarak saklanır: `ayar.hayvan = [[kod, x, y, grup], ...]`. `hayvanlariKur` sarılır; kurulumdan hemen sonra bu liste kurulur. Bölüm kurulumunda (`bolumKuruldu`) hayvanlar kurulmaz. Katalog `hayvan-<kod>` (grup `Hayvanlar`, ülkenin `HAYVAN_ULKE` türleri).
- Yuva canlıları (`yuva-canlilar.js`, `YC.durumlar`) ayrı tür değildir, yuvaya bağlıdır. Yuva taşınınca ya da silinince durumu silinir; fareler ve yarasalar yeni yerde yeniden kurulur.
- `sandik` ekleme: katalog `sandik` (grup `Sandık`). Yeni sandık, bu bölümde oyunun kurduğu ilk sandığın kopyasıdır. Bölümde sandık yoksa eklenemez.
- `ev` ekleme: katalog `ev` ya da `market` (grup `Binalar`). Haritada tek ev olur, önce var olan silinmelidir. Yeni ev, bu bölümde oyunun kurduğu evin kopyasıdır; yoksa `yolculukEvKur()` denenir. Kapı ve çarpışma `evGeometri` ile yeni yere göre kurulur. `market` eklenince `ev.market = true` ve `ev.marketK = marketAnahtari()` olur; kapıda beklenince mağaza ve satılık araçlar (MRK-A1) açılır.

### BS2: bordür, kültürel sembol, 3B obje

- Kaynak: `www/gorsel/bs-katalog.js` (`BS_KATALOG`, yalnız düzenleyicide yüklenir), resimler `gorsel/<gorsel>.webp`, modeller `model/bs-<gorsel>.glb` (hangileri var: `model/bs-liste.json` `{modeller: [...]}`).
- Türler `game._bsOgeler` dizisinde (her bölüm kurulumunda boşalır, yalnız yamadan gelir). Konum kutu merkezidir.
  - `bordur` (katalog `bord-XX-nn`): çarpışma yok, avcının altında çizilir. `aci` 0/90/180/270; 90/270'te kutu döner.
  - `sembol` (katalog `semb-XX-nn`): tabanda elips çarpışma (genişliğin %60'ı × yüksekliğin %20'si, `walls` içinde yan yana disklerle), y'ye göre sıralı.
  - `obje3b` (katalog `bord-`/`semb-`, modeli olan): sembol gibi çarpışır; `aci` 0–345 (15° adım).
  - Ortak alanlar: `olcek` (0.4–2.5), `ayna`.
- `ekle` kaydı ek alan taşır: `{"tur": "obje3b", "katalog": "semb-TR-11", "x": 900, "y": 600, "olcek": 1.2, "aci": 45, "ayna": true, "tohum": 3}`. Alanı olmayan eski yamalar aynen çalışır.
- Çizim: `harita-yama.js` global `render()`'ı sarar (ilk `bolumKuruldu`'da). Render'dan sonra önce bordürler, sonra sembol/3B objeler taban y'sine göre çizilir. Avcının altında/arkasında kalan öğeler avcı kutusu kırpılarak çizilir (game.js'te ayrı katman kancası yok).
- `www/obje-3d.js` (`window.Obje3D`): three.js tembel. Her (model, açı) için bir kez 256 px sprite üretir ve önbelleğe alır; kare başına WebGL çizimi yapılmaz. Model gelene kadar 2B resim gösterilir. Olay: `obje-3d-hazir`; resim olayı: `bs-resim`.
- API: `ayarla(tur, kimlik, {olcek, aci, ayna})`, `bsAra(metin)` (tüm ülkelerde ada göre), `bs3bToplam` (3B sprite ile çizim sayacı).
- Katalog: ülke gruplarına `Yol bordürleri`, `Kültürel semboller`, `3B objeler` (modeli varsa) eklenir. Yalnız seçili ülkenin resimleri istenir; resmi yüklenemeyen öğe gösterilmez.
- Düzenleyici: Ölçek kaydırıcısı, Ayna, `90° döndür` (bordür), açı kaydırıcısı ve ⟲/⟳ (3B), Q/E ile döndürme (bordür 90°, 3B 15°), seçili 3B objede döndürme tutamacı. Seçili bordürle Shift+sürükle çizgi boyunca bordür dizer; tek Geri al ile kalkar.

Sınama: `node test/bs2.test.mjs`.

## Kimlik kuralı

Kimlik, o türün üretim sırasındaki indeksidir. Tohumlu üretim her cihazda aynı olduğu için kararlıdır.

- Liste ilk kez istendiğinde ya da yama uygulanmadan hemen önce her nesneye `_hk` alanı verilir. Silme ve taşıma bu kimliğe göre yapılır.
- Eklenen nesnelerin kimliği `e<tohum>` biçimindedir; `tohum` yamadaki `ekle[].tohum` alanından gelir.
- Geçersiz kimlik ya da tür sessizce atlanır.

## Yama biçimi (JSON, sürüm 1)

```json
{
  "surum": 1,
  "anahtar": "tur-TR",
  "tasi": [{ "tur": "duvar", "kimlik": 3, "x": 1200, "y": 400 }],
  "sil": [{ "tur": "donati", "kimlik": 7 }],
  "ekle": [{ "tur": "duvar", "katalog": "ulke-TR-1", "x": 2000, "y": 500, "olcek": 1, "tohum": 1 }],
  "ayar": {}
}
```

- Konumlar dünya birimidir (dikdörtgenlerde merkez) ve dünya sınırı içine kırpılır.
- Uygulama sırası: taşı, sil, ekle.
- Rastgelelik yoktur.

## Kaynaklar

Öncelik sırasıyla:

1. `localStorage["hyama:<anahtar>"]` (düzenleyici önizlemesi). Yalnız çevrimdışı oyunda okunur.
2. `www/harita-yama/<anahtar>.json`. Hangi anahtarların dosyası olduğu `www/harita-yama/liste.json`
   (`{"anahtarlar": [...]}`) ile bilinir. Liste oturumda bir kez çekilir; boşsa ya da yoksa başka istek yapılmaz.

Yama, bölüm kurulumunun başında (`HaritaYama.onden()`) önden çekilir. Bir bölüm kurulunca sıradaki haritanın yaması da
önden istenir; böylece portal ve iris sırasında hazır olur. Zamanında gelmezse bölüm yamasız kurulur, oyun takılmaz.
Sınamada `await HaritaYama.onden("tur-TR")` ile önceden ısıtılabilir.

## Çevrimiçi kararı

Çevrimiçi oyunda yama **kapalıdır**. `online.mode` varken `bolumKuruldu`, `onden` ve düzenleme işlevleri hiçbir şey
yapmaz. Gerekçe:

- Her istemci haritayı kendisi kurar (`clientApplyLevelAdim`, aynı tohum).
- Sunucu ızgarası `ag-sunucu.js` B bölümünde kurucunun `game.walls`'undan kurulur.
- Dosya yaması önden çekmeyle zamanında gelmeyebilir; konuklarda gecikirse kurucuyla konuğun haritası ayrışır (duvarın içinde hayalet, sunucu ile istemci çarpışma farkı).

Aynı sonucu garanti etmek için yamayı oda kurulmadan bekletmek gerekir; bu 2. aşamaya bırakıldı.

## API (`window.HaritaYama`)

- `anahtar()`: şu anki harita anahtarı (`haritaYamaAnahtari()` ile aynı).
- `turler`: tür kaydı.
- `nesneler()`: bütün nesneler `{tur, kimlik, ref, x, y, w, h, kilitli}`, çizim sırasıyla.
- `bul(x, y)`: o noktadaki en üstteki nesne.
- `tasi(tur, kimlik, x, y)` / `sil(tur, kimlik)`: sonucu `true` / `false`.
- `ekle(tur, katalog, x, y, olcek)`: sonucu `{tur, kimlik}` ya da `null`.
- `yamaAl()`: şu anki düzenlemelerin JSON nesnesi. `kaydet()` bunu localStorage'a yazar.
- `yamaUygula(json)`: yamayı şu anki haritaya ekler.
- `sifirla()`: yerel yamayı ve düzenlemeleri siler. Ekrandaki harita bir sonraki kurulumda yamasız gelir.
- `katalog(ulkeKodu)`: `[{grup, ulke?, ogeler: [{katalog, ad, tur, onizle(ctx, w, h)}]}]`.
  - Ülkeye özgü gruplar (`ulke` alanlı): `Ülke objeleri` (`ulke-XX-n`), `Binalar` (`YAPILAR`), `Hayalet yuvaları`, `Çalı/Çim`.
  - Tema bağımsız gruplar: `Doğa`, `Köy`, `Ürkünç` (süs objeleri), `Su/Lav/Diken`, `Genel`.
  - `onizle` oyunun resmini (`gorsel()`) küçük tuvale çizer; resim yoksa renkli yedek çizer.
- `kaynak()`: son uygulanan yamanın kaynağı: `"yerel"`, `"dosya"` ya da `""`.
- `onden(anahtar?)`: dosya yamasını önden çeker (Promise).
- `devreDisi`: `true` iken yama uygulanmaz (sınama için).

## Yerel düzenleyici sunucusu (`araclar/harita-duzenleyici.mjs`)

`node araclar/harita-duzenleyici.mjs` sunucuyu açar ve `http://127.0.0.1:8765/harita-duzenle.html` adresini yazar; tarayıcıyı da açar (Windows: `start`). Port doluysa bir sonraki denenir. `--port N` portu seçer, `--acma` tarayıcıyı açmaz. Bağımlılık yoktur, yalnız 127.0.0.1'den dinler. `www`'yi doğru türle sunar (`.glb` dahil).

- `GET /harita-yama/__sunucu` → `{"ok": true}`. Düzenleyici sunucuyla açıldığını böyle anlar.
- `POST /harita-yama/kaydet` `{anahtar, yama}` → `www/harita-yama/<anahtar>.json` yazılır, `liste.json` güncellenir.
  - Anahtar yalnız `^(tur-[A-Z]{2}(-[0-9]+)?|bolum-[0-9]+)$`; yama `surum: 1` olmalı.
  - Boş yama (taşı, sil, ekle ve ayar boş) dosyayı siler ve anahtarı listeden çıkarır.
- `www` dışına çıkan yol 403, başka POST yolu 404, bozuk gövde 400 döner.

Sınama: `node test/hdz2a.test.mjs`.
