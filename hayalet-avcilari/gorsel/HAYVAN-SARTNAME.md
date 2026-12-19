# Hayalet Avcıları: haritalarda gezen hayvanlar ve kaçışan fare/yarasa şartnamesi (HAY1, YUV3)

Hazırlandı: 30 Kasım 2026. Durum: **şartname + istem paketi + pilot görseller hazır; oyun kodu yazılmadı.**

Kullanıcının isteği: *"ChatGPT ile haritalara yeni animasyonlar ekleyelim: her ülkenin kendine has hayvanları hareketli olarak
çayırlarda yürürken, otlarken, yatarken koyalım; hatta bazıları yanına yaklaşınca hareketlensin. Büyüklükleri oranlı olsun.
Hareketleri kod sağlasın (resimli kare kare animasyon kasıyor). Kaçışan fare ve yarasaları da yeniden değerlendir: çok hızlılar,
biraz yavaşlat; kaçışları çeşitlendir, fare ve yarasada en az 5'er çeşit kaçış olsun, her seferinde aynı olduğu asla anlaşılmasın."*

İlgili dosyalar: istemler `gorsel/CHATGPT-ISTEMI-HAYVAN.md`, ham paftalar `gorsel/hamhayvan/`, kesici `araclar/gorsel_kes.py`
(`HAYVAN_PAFTALAR`), kesilmiş parçalar `www/gorsel/hayvan-<tür>-<parça>.webp`, mafsal verisi `www/gorsel/liste.js` → `HAYVAN_PARCA`.

## 1. Özet kararlar

1. **Görsel ChatGPT'den, hareket koddan.** Her türün beş ayrı parça resmi ve bir yatan pozu vardır (tür başına 6 resim). Yürüme,
   otlama, bakınma, ürkme ve kaçma parçaların mafsal çevresinde döndürülmesiyle yapılır; kare kare animasyon paftası yoktur.
2. **42 tür, 51 ülke.** Her ülkeye 1–2 tür; türler ülkeler arasında paylaşılır (manda 7 ülkede, keçi 6 ülkede).
3. **Boylar oranlı ama sıkıştırılmış.** Avcı 70 px; hayvanın boyu `70 × (gerçek boy / 1,3 m)^0,6` (20–150 px arası). Fil 116 px,
   kedi 29 px olur; tam oranlı ölçekte fil 160 px'i aşar, kirpi 8 px kalırdı.
4. **Yalnız görsel ve yerel.** Hayvanlar çarpışmaya, hasara, hayalet davranışına, mermiye, puana, çevrimiçi veriye girmez. Yerleri
   bölüm tohumundan gelir (her cihazda aynı noktada doğar), sonraki hareket her cihazda kendi rastgeleliğiyle yürür.
5. **Fare ve yarasa:** hızlar yaklaşık %40–50 düşer, altışar kaçış biçimi gelir; biçim ve sayıları her kaçışta yeniden çekilir
   (bugün yuva tohumuna bağlı olduğu için aynı yuvada her seferinde aynı kaçış oynuyor: §7.1).

## 2. Ülke → hayvan

Kaynak: `www/ulkeler.js` (51 ülke, rota sırasıyla). Seçim ölçütleri:
- ülkenin simgesi ya da kırsalında tanınan, çayırda görülmesi doğal bir hayvan;
- o ülkenin **obje** olarak zaten taşıdığı hayvan yeniden kullanılmaz (fil ailesi CI, zürafa ve flamingo KE, lemur MG, goril UG,
  gelada ET, deve SD, tavus IN, kaplan BD, komodo ID, panda CN, kunduz CA, aksolotl MX, lama PE, tukan/ara BR, leylek PL, okapi CD,
  penguen ZA): aynı hayvanın iki ayrı ölçekte durması göze batar;
- kutsal sayılan ya da gülünç duruma düşürülmesi incitebilecek hayvan konmaz (Hindistan'da inek ve maymun yok; Tayland fili süssüz,
  yalnız "başını kaldırıp bakar"); domuz yalnız Afrika yaban domuzu olarak Mozambik'te;
- yırtıcı (aslan, kurt, ayı, kaplan) gezen hayvan olarak konmaz: çocuk oyununda avcının yanında dolaşan yırtıcı yanlış okunur.
  Vaşak ve fenek küçük, ürkek ve kaçan hayvanlardır.

| Kod | Ülke | Hayvanlar | Not |
|---|---|---|---|
| TR | Türkiye | Ankara (tiftik) keçisi (`tiftik-kecisi`), Van kedisi (`van-kedisi`) | tiftik keçisi Ankara'nın, Van kedisi Van'ın simgesi |
| UA | Ukrayna | kaz (`kaz`), yaban tavşanı (`tavsan`) |  |
| PL | Polonya | bizon (`bizon`) | Białowieża bizonu; leylek zaten obje |
| DE | Almanya | kızıl sincap (`sincap`), kirpi (`kirpi`) |  |
| GB | Birleşik Krallık | koyun (`koyun`), kirpi (`kirpi`) | kır koyunu ve çit dibi kirpisi |
| FR | Fransa | horoz (`horoz`), at (`at`) | horoz ülkenin simgesi; Camargue atı |
| IT | İtalya | manda (su mandası) (`manda`), eşek (`esek`) | manda (mozzarella sütü), köy eşeği |
| ES | İspanya | vaşak (`vasak`), kınalı keklik (`keklik`) | İber vaşağı, kınalı keklik |
| MA | Fas | keçi (`keci`) | argan ağacına tırmanan keçiler |
| DZ | Cezayir | çöl tilkisi (fenek) (`col-tilkisi`), tek hörgüçlü deve (`deve`) | fenek ülkenin simgesi |
| CI | Fildişi Sahili | cüce su aygırı (`suaygiri`) | cüce su aygırı; fil zaten obje |
| GH | Gana | antilop (springbok tipli) (`antilop`), horoz (`horoz`) |  |
| NG | Nijerya | uzun boynuzlu sığır (`sigir`) |  |
| CD | Kongo DC | gri papağan (`gri-papagan`) |  |
| AO | Angola | antilop (springbok tipli) (`antilop`) | dev samur antilobu simgedir; ortak antilop resmi kullanılır |
| ZA | Güney Afrika | antilop (springbok tipli) (`antilop`), devekuşu (`devekusu`) | springbok ulusal hayvan |
| MZ | Mozambik | Afrika yaban domuzu (`yaban-domuzu`) |  |
| MG | Madagaskar | kara kaplumbağası (`kaplumbaga`) | ışınlı kaplumbağa; lemur zaten obje |
| TZ | Tanzanya | zebra (`zebra`) | Serengeti zebraları |
| UG | Uganda | gri taçlı turna (`tacli-turna`), cüce su aygırı (`suaygiri`) | gri taçlı turna ulusal kuş; goril zaten obje |
| KE | Kenya | zebra (`zebra`), devekuşu (`devekusu`) | zürafa ve flamingo zaten obje |
| ET | Etiyopya | eşek (`esek`), keçi (`keci`) | gelada zaten obje |
| SD | Sudan | uzun boynuzlu sığır (`sigir`) | deve zaten obje |
| EG | Mısır | eşek (`esek`), sığır balıkçılı (`balikcil`) |  |
| YE | Yemen | keçi (`keci`) |  |
| SA | Suudi Arabistan | Arap oriksi (`oriks`), tek hörgüçlü deve (`deve`) | Arap oriksi ulusal hayvan |
| PS | Filistin | ceylan (`ceylan`) | dağ ceylanı |
| IQ | Irak | kınalı keklik (`keklik`), manda (su mandası) (`manda`) | kınalı keklik ulusal kuş; bataklık mandası mudhif evleriyle birlikte |
| IR | İran | ceylan (`ceylan`), kınalı keklik (`keklik`) | ahu (ceylan) ve keklik |
| UZ | Özbekistan | koyun (`koyun`), at (`at`) | Karakul koyunu |
| AF | Afganistan | keçi (`keci`), eşek (`esek`) |  |
| PK | Pakistan | markhor (`markhor`), kınalı keklik (`keklik`) | markhor ulusal hayvan, keklik ulusal kuş |
| IN | Hindistan | benekli geyik (sika / çital) (`geyik`) | benekli geyik (çital); inek ve maymun kutsal sayıldığı için KULLANILMAZ; tavus zaten obje |
| BD | Bangladeş | sığır balıkçılı (`balikcil`), keçi (`keci`) |  |
| MM | Myanmar | manda (su mandası) (`manda`), sığır balıkçılı (`balikcil`) |  |
| TH | Tayland | Asya fili (`fil`) | fil ulusal hayvan: süssüz, saygılı, komik tepki yok |
| MY | Malezya | Malaya tapiri (`tapir`) | Malaya tapiri |
| ID | Endonezya | manda (su mandası) (`manda`), horoz (`horoz`) |  |
| PH | Filipinler | manda (su mandası) (`manda`), horoz (`horoz`) | carabao (manda) ulusal hayvan |
| VN | Vietnam | manda (su mandası) (`manda`), ördek (`ordek`) |  |
| CN | Çin | altın sülün (`sulun`), ördek (`ordek`) | altın sülün; panda zaten obje |
| KR | Güney Kore | saksağan (`saksagan`), turna (kırmızı taçlı) (`turna`) | saksağan ulusal kuş (uğur), turna |
| JP | Japonya | benekli geyik (sika / çital) (`geyik`), turna (kırmızı taçlı) (`turna`) | Nara geyikleri (meraklı yaklaşır), tancho turnası |
| RU | Rusya | mus (sığın) (`mus`), kaz (`kaz`) | mus; ayı gibi yırtıcı konmadı |
| CA | Kanada | mus (sığın) (`mus`), vaşak (`vasak`) | mus, Kanada vaşağı; kunduz zaten obje |
| US | ABD | bizon (`bizon`), çayır köpeği (`cayir-kopegi`) | bizon ulusal memeli, çayır köpeği |
| MX | Meksika | armadillo (`armadillo`), yaban tavşanı (`tavsan`) | armadillo; aksolotl zaten obje |
| CO | Kolombiya | kapibara (`kapibara`) | kapibara (chigüiro) |
| PE | Peru | And kaya horozu (`kaya-horozu`) | And kaya horozu ulusal kuş; lama zaten obje |
| BR | Brezilya | kapibara (`kapibara`), armadillo (`armadillo`) | kapibara, top olan armadillo; tukan zaten obje |
| AR | Arjantin | at (`at`), koyun (`koyun`) | gaucho atı, Patagonya koyunu |

**Klasik temalar (Rastgele mod, game.js `THEMES`):** yalnız çayırı olan temada. Yeşil Orman (2. tema; hava.js'te `tema.orman`):
yaban tavşanı ve kızıl sincap. Öbür beş tema (Mor Şato, Çöl, Buz Mağarası, Volkan, Uzay) çayırsızdır ve bu aşamada hayvansız kalır;
kodda `HAYVAN_TEMA` tablosunda yalnız Yeşil Orman bulunur. İleride istenirse Çöl temasına fenek ve deve eklenebilir (resimleri
bu paketten gelecek).

## 3. Tür ve boy tablosu

"Gerçek boy" ayakta toplam yüksekliktir (baş, boynuz, ibik dahil). Avcının çizim boyu `oyuncuCiz(..., 70, ...)` (game.js, çarpışma
yarıçapı `r: 22`) ve yaklaşık 1,3 m'lik bir çocuk sayıldı. Oyundaki boy = `clamp(round(70 × (boy / 1,3)^0,6), 20, 150)`.
Resimler bu boyun **3 katı** çözünürlükte kesilir (3× ekranda net; `HAYVAN_KAT`).

| Tür (`kod`) | Tip | Gerçek boy (m) | Oyunda (px) | Avcıya oran | Tepki | Pafta | Ülkeler |
|---|---|---|---|---|---|---|---|
| Asya fili (`fil`) | dört ayaklı | 3,0 | 116 | 1,66 | başını kaldırıp bakar | HY06 | TH |
| devekuşu (`devekusu`) | kuş | 2,3 | 99 | 1,41 | kaçar | HY02 | ZA KE |
| mus (sığın) (`mus`) | dört ayaklı | 2,3 | 99 | 1,41 | başını kaldırıp bakar | HY05 | RU CA |
| tek hörgüçlü deve (`deve`) | dört ayaklı | 2,3 | 99 | 1,41 | başını kaldırıp bakar | HY05 | DZ SA |
| at (`at`) | dört ayaklı | 1,9 | 88 | 1,26 | ürker, uzaklaşır | HY04 | FR UZ AR |
| bizon (`bizon`) | dört ayaklı | 1,9 | 88 | 1,26 | başını kaldırıp bakar | HY05 | PL US |
| manda (su mandası) (`manda`) | dört ayaklı | 1,7 | 82 | 1,17 | başını kaldırıp bakar | HY04 | IT IQ MM ID PH VN |
| uzun boynuzlu sığır (`sigir`) | dört ayaklı | 1,6 | 79 | 1,13 | başını kaldırıp bakar | HY04 | NG SD |
| zebra (`zebra`) | dört ayaklı | 1,5 | 76 | 1,09 | kaçar | HY01 | TZ KE |
| turna (kırmızı taçlı) (`turna`) | kuş | 1,5 | 76 | 1,09 | havalanır | HY02 | KR JP |
| Arap oriksi (`oriks`) | dört ayaklı | 1,4 | 73 | 1,04 | ürker, uzaklaşır | HY07 | SA |
| markhor (`markhor`) | dört ayaklı | 1,4 | 73 | 1,04 | ürker, uzaklaşır | HY08 | PK |
| eşek (`esek`) | dört ayaklı | 1,3 | 70 | 1,00 | başını kaldırıp bakar | HY03 | IT ET EG AF |
| benekli geyik (sika / çital) (`geyik`) | dört ayaklı | 1,2 | 67 | 0,96 | merakla yaklaşır | HY01 | IN JP |
| Malaya tapiri (`tapir`) | dört ayaklı | 1,1 | 63 | 0,90 | ürker, uzaklaşır | HY06 | MY |
| antilop (springbok tipli) (`antilop`) | dört ayaklı | 1,1 | 63 | 0,90 | zıplayarak kaçar | HY07 | GH AO ZA |
| cüce su aygırı (`suaygiri`) | dört ayaklı | 1,0 | 60 | 0,86 | ürker, uzaklaşır | HY06 | CI UG |
| gri taçlı turna (`tacli-turna`) | kuş | 1,0 | 60 | 0,86 | havalanır | HY14 | UG |
| ceylan (`ceylan`) | dört ayaklı | 0,9 | 56 | 0,80 | kaçar | HY07 | PS IR |
| keçi (`keci`) | dört ayaklı | 0,85 | 54 | 0,77 | merakla yaklaşır | HY03 | MA ET YE AF BD |
| koyun (`koyun`) | dört ayaklı | 0,8 | 52 | 0,74 | ürker, uzaklaşır | HY03 | GB UZ AR |
| kaz (`kaz`) | kuş | 0,8 | 52 | 0,74 | ürker, uzaklaşır | HY11 | UA RU |
| Ankara (tiftik) keçisi (`tiftik-kecisi`) | dört ayaklı | 0,75 | 50 | 0,71 | ürker, uzaklaşır | HY01 | TR |
| Afrika yaban domuzu (`yaban-domuzu`) | dört ayaklı | 0,75 | 50 | 0,71 | kaçar | HY08 | MZ |
| vaşak (`vasak`) | dört ayaklı | 0,65 | 46 | 0,66 | kaçar | HY09 | ES CA |
| kapibara (`kapibara`) | dört ayaklı | 0,6 | 44 | 0,63 | başını kaldırıp bakar | HY08 | CO BR |
| horoz (`horoz`) | kuş | 0,5 | 39 | 0,56 | ürker, uzaklaşır | HY12 | FR GH ID PH |
| sığır balıkçılı (`balikcil`) | kuş | 0,5 | 39 | 0,56 | havalanır | HY13 | EG BD MM |
| altın sülün (`sulun`) | kuş | 0,45 | 37 | 0,53 | havalanır | HY13 | CN |
| ördek (`ordek`) | kuş | 0,4 | 35 | 0,50 | ürker, uzaklaşır | HY12 | VN CN |
| gri papağan (`gri-papagan`) | kuş | 0,33 | 31 | 0,44 | havalanır | HY14 | CD |
| Van kedisi (`van-kedisi`) | dört ayaklı | 0,3 | 29 | 0,41 | merakla yaklaşır | HY02 | TR |
| çöl tilkisi (fenek) (`col-tilkisi`) | dört ayaklı | 0,3 | 29 | 0,41 | kaçar | HY09 | DZ |
| çayır köpeği (`cayir-kopegi`) | dört ayaklı | 0,3 | 29 | 0,41 | dikilir, sonra yere dalar | HY11 | US |
| kınalı keklik (`keklik`) | kuş | 0,3 | 29 | 0,41 | havalanır | HY12 | ES IQ IR PK |
| And kaya horozu (`kaya-horozu`) | kuş | 0,3 | 29 | 0,41 | havalanır | HY14 | PE |
| yaban tavşanı (`tavsan`) | dört ayaklı | 0,25 | 26 | 0,37 | zıplayarak kaçar | HY10 | UA MX |
| armadillo (`armadillo`) | dört ayaklı | 0,25 | 26 | 0,37 | top olur / kabuğa çekilir | HY10 | MX BR |
| kara kaplumbağası (`kaplumbaga`) | dört ayaklı | 0,25 | 26 | 0,37 | top olur / kabuğa çekilir | HY11 | MG |
| saksağan (`saksagan`) | kuş | 0,25 | 26 | 0,37 | havalanır | HY13 | KR |
| kızıl sincap (`sincap`) | dört ayaklı | 0,2 | 23 | 0,33 | kaçar | HY09 | DE |
| kirpi (`kirpi`) | dört ayaklı | 0,15 | 20 | 0,29 | top olur / kabuğa çekilir | HY10 | DE GB |

Yatan poz ayaktakinin uzunluğunun 0,85'i kadar uzun kesilir (`HAYVAN_YATAN_ORAN`); ChatGPT bütün hayvanı parçalardan küçük çizdiği
için kesici yeniden ölçekler.

## 4. Parça düzeni ve kodla hareket

### 4.1 Parçalar

Hayvan her resimde sağa bakar; sola yürürken `ctx.scale(-1, 1)` ile çevrilir.

| Tip | Parçalar (pafta sütun sırası) | Çizim sırası (arkadan öne) |
|---|---|---|
| D (dört ayaklı) | `govde`, `bas`, `on-bacak`, `arka-bacak`, `kuyruk`, `yatan` | uzak arka bacak, uzak ön bacak, kuyruk, gövde, yakın arka bacak, yakın ön bacak, baş |
| K (kuş) | `govde`, `bas`, `bacak`, `kanat`, `kuyruk`, `yatan` | uzak bacak, kuyruk, gövde, yakın bacak, baş; `kanat` yalnız kanat çırparken gövdenin üstüne |

- Uzak bacaklar aynı resimdir: gövde genişliğinin %7'si kadar öne, %3'ü kadar yukarı kaydırılır, yakın bacağın **ters fazında**
  sallanır. Ayrı resim, koyulaştırma ya da `ctx.filter` yoktur (filtre mobilde pahalıdır).
- Kuşun kapalı kanadı gövde resmine boyalıdır. Açık `kanat` yalnız havalanırken, silkinirken ve uçarken çizilir.
- Gölge: var olan `zeminGolgesi` (GLG1) ayak hizasında bir kez çizilir.

### 4.2 Mafsal verisi (`HAYVAN_PARCA`, liste.js; kesici üretir)

```
HAYVAN_PARCA[tür] = { tip: "D" | "K", boy: <ayakta yükseklik px>, yer: { <parça>: [gx, gy, mx, my] } }
```
- `gx, gy`: parçanın gövdeye tutunduğu nokta, **gövde resminin kutusuna** oranla.
- `mx, my`: parçanın kendi mafsalı, **parça resminin kutusuna** oranla. Parça bu nokta çevresinde döner.
- Çizim: `ctx.translate(gx·gw, gy·gh); ctx.rotate(a); ctx.drawImage(parca, -mx·pw, -my·ph, pw, ph)`; ölçü = `GORSEL_LISTESI`
  boyu / 3.
- Mafsal resimden ölçülür (kesicide `_hayvan_mafsal`): baş-boynun alt %22'sinin ağırlık merkezi, bacağın üst %15'i, kuyruğun sağ üst
  köşesi (kuşta sağ ucu), kanadın sağ alt köşesi. Tutunma noktaları tipin varsayılanıdır (`HAYVAN_TUTUNMA`); bir türde baş ya da
  kuyruk yerine oturmuyorsa yalnız o tür `HAYVAN_TUTUNMA_TUR`'a yazılır ve pafta yeniden kesilir. Oyun kodunda tür başına elle sayı
  **tutulmaz**.

### 4.3 Durumlar

Her hayvanın tek durumu ve o durumda geçen süresi vardır. Geçişler yerel rastgelelikle (`Math.random`; hava.js de böyle) seçilir.

| Durum | Görünüm (kod) | Süre | Sonraki |
|---|---|---|---|
| `yuru` | Bacaklar `±A·sin(φ)`; A = 22° (D), 26° (K); φ hızı = yürüyüş hızı / bacak boyu × 1,6. Gövde `|sin φ|` ile 1–2 px yaylanır, baş −4°…+3° sallanır, kuyruk ±10°. Hız: boy × 0,45 px/sn (kedi 13, zebra 34, fil 52). | 3–7 sn ya da hedefe varınca | `otla` %45, `bak` %25, `yat` %15, `yuru` %15 |
| `otla` | Baş 0,4 sn'de −50°…−60°'ye iner (kuşta −45°…−55°), sonra ±5° genlikle 2,2 Hz "koparma" sallanışı; arada 1–2 kez 0,6 sn başını kaldırıp çiğner. Kuyruk ara sıra 1 kez savrulur. | 4–9 sn | `bak` ya da `yuru` |
| `bak` | Ayakta durur; baş −8°…+12° arasında yavaş döner (iki sinüs toplamı), kulak/kuyruk küçük seğirme, gövde 2,5 sn'lik nefes (%1,5 dikey ölçek). %30 olasılıkla yön değiştirir. | 2–5 sn | `yuru`, `otla` |
| `yat` | Tek resim (`yatan`); 0,35 sn'de ayakta dizilişten yatana geçiş: ayaktaki diziliş dikeyde %70'e ezilirken yatan resim %115'ten %100'e açılır (alfa geçişi). Yatarken %1,5 nefes. | 8–20 sn | kalkış (aynı geçişin tersi) → `bak` |
| `tepki` | Türün tepkisi (§4.4). | türe göre | `bak` ya da geri dönüş |

"Hareketi azalt" tercihinde (`aeAzHareket`) hayvanlar yalnız `bak` ve `yat` durumunda kalır, tepki olarak yalnız başını çevirir;
kaçma, zıplama, havalanma yoktur.

Sürü: aynı gruptaki hayvanlar ortak bir "otlak merkezi"nin 90 px çevresinde hedef seçer; durum saatleri kişiye özel fazla kaydırılır
(hepsi aynı anda başını eğmez). Biri ürkünce 0,1–0,5 sn gecikmeyle komşuları da ürker.

### 4.4 Yaklaşınca tepkiler

Tetik: yerel oyuncu hayvana `tetik` px'ten yakın (boya göre: `90 + boy` px; kedi 119, fil 206) ve hayvan ekrandadır. Koşan oyuncu
(hızı > 120 px/sn) için tetik uzaklığı %30 büyür. Yakındaki silah atışı ve hayalet de (150 px) ürkütür. Tepkiden sonra 6–10 sn
"sakinleşme" süresi vardır; bu sürede yeniden tetiklenmez.

| Tepki | Türler | Hareket |
|---|---|---|
| `kac` | zebra, ceylan, vaşak, fenek, sincap, yaban domuzu, devekuşu | 0,15 sn irkilme (gövde %6 kısalır, baş +15°), sonra oyuncudan uzağa ±35° yönde koşu: hız yürüyüşün 3 katı (en çok 150 px/sn), bacak genliği 34°, 1,8–3 sn; sonunda yavaşlayıp `bak`. Yaban domuzunun kuyruğu dik kalır. |
| `urk` | keçiler, koyun, at, oriks, markhor, tapir, su aygırı, kaz, horoz, ördek | Küçük sıçrama (8–12 px, 0,25 sn), 60–110 px uzağa tırıs (hız × 2), sonra dönüp bakar. Kaz ve horoz kanat açıp 2 kez çırpar. |
| `zipla` | antilop, tavşan | 3–6 sıçrama: her sıçrama 0,35 sn, yay yüksekliği boyun %60'ı, gölge yerde kalır ve küçülür; antilopta dört bacak aynı anda gerilir (pronk). |
| `uc` | turna, taçlı turna, keklik, sülün, saksağan, balıkçıl, gri papağan, kaya horozu | 0,2 sn çömelme, kanat ±55° ve 9 Hz ile çırpar, 1,2–2 sn'de yükselip (gölge ayrılır, resim %20 büyür) ekrandan çıkar ya da 250–400 px ötedeki başka bir çayır noktasına iner. Bacak geriye 60° toplanır. |
| `merak` | geyik, Van kedisi, keçi | Kaçmaz: başını kaldırır, oyuncuya 40 px kalana dek yavaşça yaklaşır, baş hafif yana eğilir (±10°), kuyruk sallanır; oyuncu koşarak gelirse `urk`'e düşer. Geyik durunca bir kez baş eğer. |
| `top` | kirpi, armadillo, kaplumbağa | 0,25 sn'de `yatan` resmine (top / kabuk) geçer, 2–4 sn öyle kalır, hafif titrer (±1 px); oyuncu uzaklaşınca açılır. |
| `aldirmaz` | fil, manda, bizon, mus, deve, eşek, sığır, kapibara | Otlamayı bırakır, başını +12° kaldırıp oyuncuya döner, kulak/kuyruk bir kez sallanır; 2–3 sn sonra işine döner. Hiç kaçmaz. |
| `dal` | çayır köpeği | `yatan` resmine (dikilmiş nöbetçi) geçer, 0,6 sn bakar, sonra 0,3 sn'de yere doğru küçülüp kaybolur; 5–9 sn sonra 60 px ötede belirir. |

Kaçan hayvan duvar, su, köprü ve yola girmez: adım atılacak nokta `hayvanUygun(x, y, r)` ile sınanır; uygun değilse yön ±60°
çevrilir (en çok 3 deneme), olmazsa olduğu yerde `bak`.

## 5. Yerleşim

- **Tohum:** `yolculukRastgele(bolum, ulke, "hayvan", n)` (yolculuk.js; bölüm + ülke + sabit etiket). Rastgele modda ülke `"-"`.
  Doğuş noktaları ve türler her cihazda aynıdır; hareket yereldir ve eşitlenmez.
- **Uygun nokta** (`hayvanUygun(x, y, r)`, r = boyun yarısı + 14 px): `collidesWalls`, `collidesWaters`, `collidesSpikes`,
  `collidesLavas` değil; `koprudeMi` değil ve köprü uçlarına 60 px'ten yakın değil; `zeminKatmaniYolMu` değil (yol ve patika
  üstünde durmaz, yolun 24 px yakınında doğmaz); çalı (`game.calilar`), sandık, ev, yuva, donatı ve ülke objesi kutularına değmez;
  oyuncunun doğuş noktasına 260 px'ten, arena kapısına ve boss alanına 300 px'ten yakın değil; harita kenarına 80 px'ten yakın değil.
- **Çayır şartı:** zemin lekesi kum, taş döşeme ya da kuru çatlak toprak olan noktaya otlayan tür konmaz (leke dokusunun adı
  `zemin-katmani.js` → `lekeleriKur`). Çöl ailelerinde (KP) deve, fenek, oriks ve keçi kumda da durabilir.
- **Yoğunluk:** harita alanının her 1,4 milyon px²'si için 1 grup, en az 1, en çok 6 grup. Grup büyüklüğü türe göre: sürü hayvanı
  (koyun, keçi, zebra, antilop, ceylan, manda, sığır, kaz, ördek, kapibara) 2–4; ötekiler 1–2; fil, mus, bizon, deve 1. Bölüm
  başına en çok **14 hayvan**. Gruplar arası en az 420 px. Ülkenin iki türü varsa gruplar dönüşümlü dağıtılır.
- **Üst üste binme:** hayvanlar birbirine boylarının yarısından fazla yaklaşmaz (hedef seçerken sınanır). Engel arkasında kalma
  olmaz, çünkü engel kutularına girmezler.
- **Çizim katmanı:** `yuvaCanlilariCiz(ctx, "arka")` ile aynı yerde (game.js ≈ 9785, timsah ve çalıdan önce): engellerin ve
  avcıların altında, zemin süslerinin üstünde. Havalanan kuş `"on"` katmanında (≈ 9946) çizilir.

## 6. Başarım bütçesi

- **Görünmeyen hayvan çizilmez ve güncellenmez:** kamera kutusunun 140 px dışındaki hayvanın yalnız durum saati ilerler (konum
  değişmez; ekrana girince hedefine "kaldığı yerden" yürür).
- **En çok 8 hayvan parça parça çizilir.** Ekranda daha fazlası varsa uzaktakiler tek resimle çizilir: `yatan` ya da tür başına
  bir kez `OffscreenCanvas`'a dizilmiş "ayakta" pozu (ilk çizimde kurulur, tür başına 1 tuval).
- **Çizim sayısı:** D hayvanı 7, K hayvanı 5–6 `drawImage`; en kötü durumda 8 × 7 = 56 çağrı. `yat` ve `top` durumunda 1 çağrı.
- **Kare başına ayırma yok:** hayvan nesneleri bölüm kurulurken bir kez oluşturulur; güncelleme ve çizimde dizi, nesne, kapanış
  (closure) ya da metin üretilmez; `save/restore` hayvan başına bir kez, parçalar `setTransform` ile çizilir.
- **Yükleme:** `hayvan-` önekli resimler açılışta **yüklenmez**; bölüm kurulurken yalnız o ülkenin 1–2 türü (6–12 resim, tür başına
  ≈ 35 KB) istenir. Resim gelene kadar hayvan çizilmez (kod çizimi yedeği yok: yokluğu oyunu bozmaz).
- **Hedef:** 14 hayvanlı bölümde kare süresi ortalaması hayvansız ölçüme göre en çok **+0,6 ms** (Moto G sınıfı emülasyon, 4× CPU
  yavaşlatma); bellek artışı en çok 3 MB.

## 7. Fareler ve yarasalar

### 7.1 Bugünkü durum (kod okuması)

| | Yuva fareleri (`www/yuva-canlilar.js`) | Yuva yarasaları (`www/yuva-canlilar.js`) | Gökyüzü sürüsü (`www/hava.js`) |
|---|---|---|---|
| Sayı | yuva başına 3–6 | yuva başına 2–4 | 6–12 sn'de bir 5–9 yarasa (yalnız Yeşil Orman) |
| Tetik | oyuncu yuvaya ≤ 300 px ve yuva ekranda; yuvadan hayalet çıkınca | aynı | zamanlayıcı |
| Hız | 170–330 px/sn, üstüne `0,75 ± 0,25` patlama çarpanı | 150–260 px/sn | 170–240 px/sn (±%10) |
| Süre | 1,6–2,4 sn + 0,35 sn sönme; başlangıç gecikmesi 0–0,3 sn | 1,8–2,6 sn (son 0,5 sn sönme) | ekranı geçene kadar |
| Yol | oyuncudan uzağa ±70°, iki sinüslü yalpa (7–11 ve 13–19 rad/sn; ±0,9 ve ±0,5 rad); duvarda ±90° dönüş (en çok 3) | hep yukarı (dy ≤ −0,35), yana 14–22 px dalga (9–14 rad/sn), 6 px titreme, %35 büyüme | düz çizgi + 10–26 px sinüs; kanat 22 rad/sn |
| Hareketi azalt | düz çizgi, 140 px/sn, 0,8 sn | aynı | — |

Karşılaştırma: avcının hızı `baseSpeed × 60` = 156–216 px/sn (yükseltmeyle +%40'a kadar). Fare en hızlı anında avcının 1,5–2 katı
gidiyor ve 22 px'lik gövdesiyle 2 sn'de ekrandan çıkıyor; göz izleyemiyor.

**"Her seferinde aynı" bulgusu:** bütün kaçış sayıları `yuvaCanliRnd(idx, n)` ile çekiliyor; bu işlev bölüm + ülke + yuva sırasından
üretilen **sabit** bir sayı veriyor. Aynı yuvaya aynı yönden gelindiğinde fareler her kaçışta aynı hızla, aynı gecikmeyle, aynı
yalpayla koşuyor. Üstelik tek bir fare kaçış biçimi ve tek bir yarasa kaçış biçimi var.

### 7.2 Yeni hızlar

| | Bugün | Yeni |
|---|---|---|
| Fare koşu hızı | 170–330 px/sn | **95–150 px/sn** (patlama anında en çok 185) |
| Fare kaçış süresi | 1,6–2,4 sn | 2,4–3,6 sn (yavaşladığı için uzar; sönme 0,5 sn) |
| Fare çizim büyümesi | kaçarken ×1,3 | ×1,15 |
| Yuva yarasası hızı | 150–260 px/sn | **80–135 px/sn** |
| Yuva yarasası süresi | 1,8–2,6 sn | 2,8–4,0 sn (son 0,7 sn sönme) |
| Kanat çırpma (animasyon hızı) | 10 kare/sn | 7 kare/sn |
| Gökyüzü sürüsü | 170–240 px/sn, kanat 22 rad/sn | **105–155 px/sn**, kanat 14–17 rad/sn, sürü içi hız farkı ±%18 |
| Hareketi azalt | 140 px/sn | 90 px/sn |

### 7.3 Fare kaçış biçimleri (6)

| Kod | Ad | Tarif | Kişiye özel sayılar |
|---|---|---|---|
| F1 | zikzak | Oyuncudan uzağa, keskin köşeli zikzak: 0,25–0,5 sn'de bir yön ±35°…±60° kırılır (sinüs değil, parçalı). | kırılma aralığı, açı, ilk kırılma yönü |
| F2 | don-fırla | 0,35–0,9 sn kıpırdamadan durur (yalnız kulak seğirir), sonra dümdüz ve hızlanarak fırlar (ilk 0,3 sn'de 0 → tam hız). | donma süresi, yön ±50° |
| F3 | duvar dibi | En yakın duvar ya da engel kenarına koşar, sonra kenar boyunca 8–12 px uzaktan süzülür; köşede döner. Yakında duvar yoksa F1'e düşer. | saat yönü / tersi, kenar uzaklığı |
| F4 | zıpla-dağıl | 3–5 kısa sıçrama (her biri 26–44 px, 0,22 sn, 6–9 px yay), aralarda 0,12–0,3 sn duraklama; her sıçramada yön ±40° değişir. | sıçrama sayısı, boyu, duraklama |
| F5 | dön-saklan | Yuvanın çevresinde 200°–320° yay çizer (yarıçap yuva r + 20…45 px), sonra yuvanın ağzına dalıp küçülerek kaybolur. | yay yönü, açısı, yarıçapı |
| F6 | peş peşe | Bir "önder" fare F1 ya da F3 ile koşar; 1–2 fare onun izini 0,25–0,45 sn gecikmeyle sürer (tren gibi), sonunda ayrılırlar. | önder seçimi, gecikme, ayrılma anı |

### 7.4 Yarasa kaçış biçimleri (6)

| Kod | Ad | Tarif | Kişiye özel sayılar |
|---|---|---|---|
| Y1 | sarmal | Yuvanın üstünde genişleyen sarmal: yarıçap 10 → 70–120 px, 1,2–1,8 tur, yükselerek. | dönüş yönü, tur sayısı, son yarıçap |
| Y2 | pike | Önce 30–50 px yükselir, sonra oyuncunun başının 25–40 px üstünden geçen bir yayla dalar ve öbür yana yükselip söner (değmez, zarar yok). | geçiş yüksekliği, yay eğriliği |
| Y3 | sekiz | Yatık sekiz (Lissajous 1:2) çizer, genişlik 80–140 px, yükseklik 30–55 px; 1–1,5 döngüden sonra yukarı çıkar. | genişlik, başlangıç fazı, yön |
| Y4 | kesik çırpınış | Dur-kalk: 0,2–0,35 sn hızlı ilerler, 0,1–0,2 sn havada asılı titrer (±4 px), her kalkışta yön ±45° değişir. | adım süresi, açı |
| Y5 | dağıl-toplan | Yuvanın bütün yarasaları önce yıldız gibi dört bir yana 60–90 px açılır, 0,5 sn sonra ortak bir noktada (yuvanın 120 px üstü ±40) toplanıp birlikte uzaklaşır. | açılma açısı, toplanma noktası |
| Y6 | dalgalı yükseliş | Bugünkü biçim, yavaşlatılmış: yukarı ve oyuncudan uzağa, yana 10–18 px dalga. | dalga genliği, frekansı |

### 7.5 "Aynı olduğu anlaşılmasın" kuralları

1. **Kaçış sayıları yerel rastgelelikten çekilir** (`Math.random`; yalnız görsel ve yerel olduğu için çevrimiçi tutarlılığı
   etkilemez). Tohumlu `yuvaCanliRnd` yalnız **doğuş yerinde ve sayıda** kalır. Sınama için `window.YC_TEST = { rnd }` kancası:
   verilirse o işlev kullanılır.
2. **Torba çekilişi:** her yuvanın 6 biçimlik karışık bir torbası vardır; her kaçışta sıradaki biçim "ana biçim" olur, torba
   bitince yeniden karılır ve yeni torbanın ilki bir öncekinin sonuncusuyla aynı olamaz. Aynı biçim aynı yuvada art arda gelmez.
3. **Bir kaçışta karışım:** canlıların %60–70'i ana biçimi, kalanı torbadaki sonraki biçimi oynar (F6 ve Y5 grup biçimidir, tek
   başına seçilemez).
4. **Kişiye özel sayılar** her canlıda ayrı çekilir: hız ±%20, başlangıç gecikmesi 0–0,6 sn, yön sapması, ayna (sol/sağ), boy
   ±%12, ara sıra (%15) yarı yolda bir kez durup arkasına bakma (fare) ya da tek kanat çırpışı atlama (yarasa).
5. **Geri gelişte yer değişir:** canlılar dirilince (`yuvaCanliDirilt`) doğuş noktaları ±14 px ve bakış yönleri yeniden çekilir.
6. **Gökyüzü sürüsü:** yön (soldan/sağdan + üstten çapraz), dizilim (dağınık, V, tek sıra, iki küme) ve yol (sinüs, yay, dalıp
   çıkma) her sürüde ayrı çekilir; aynı dizilim art arda gelmez.
7. Kaçış sesi (`fare-kac`, `yarasa-kac`) perdesi ±%8 oynatılır.

## 8. Kodlama görevleri (sonraki aşama)

Kod Codex ya da Evren'e yazdırılır; inceleme, sınama ve commit Claude'da. **game.js'e yalnız çağrı satırları eklenir.**

| No | Görev | Dosyalar | İşlevler |
|---|---|---|---|
| HAY1-1 | Veri: ülke → türler, tepki, grup büyüklüğü, hız katsayıları, klasik tema tablosu | yeni `www/hayvanlar.js` (index.html'de `yuva-canlilar.js`'ten sonra), `service-worker.js` önbellek listesi | `HAYVAN_ULKE`, `HAYVAN_TUR`, `HAYVAN_TEMA` |
| HAY1-2 | Tembel resim yükleme: `hayvan-` anahtarları açılışta atlanır, istenince yüklenir | `www/gorsel.js` (`gorselYukle`, `gorsel`) | `hayvanResimleriIste(turler)` |
| HAY1-3 | Yerleşim (tohumlu) ve uygunluk sınaması | `www/hayvanlar.js` | `hayvanlariKur()`, `hayvanUygun(x, y, r)`, `hayvanlariSifirla()` |
| HAY1-4 | Durum makinesi ve tepkiler; hareketi azalt | `www/hayvanlar.js` | `hayvanlariGuncelle(dt)`, `hayvanTepki(h, kaynak)` |
| HAY1-5 | Parça çizimi, tek resimli uzak çizim, yat/kalk geçişi, gölge | `www/hayvanlar.js` | `hayvanlariCiz(ctx, "arka" | "on")`, `hayvanParcaCiz`, `hayvanAyaktaTuval(tur)` |
| HAY1-6 | Oyuna bağlama (3 çağrı): bölüm kurulumunda `hayvanlariKur()` (`calilariKur` yanında), `update` içinde `hayvanlariGuncelle(dt)` (`yuvaCanlilariGuncelle` yanında, game.js ≈ 7928), çizimde iki katman (≈ 9785 ve ≈ 9946) | `www/game.js` | — |
| YUV3-1 | Fare/yarasa: yeni hızlar, 6 + 6 biçim, torba çekilişi, yerel rastgelelik, sınama kancası | `www/yuva-canlilar.js` | `yuvaCanliKacir`, `yuvaCanliGuncelle` (biçim başına ayrı küçük işlev: `fareF1…F6`, `yarasaY1…Y6`), `yuvaCanliTorba(st)` |
| YUV3-2 | Gökyüzü sürüsü: hız, dizilim ve yol çeşitleri | `www/hava.js` | `HAVA.yarasaHiz`, `yarasaSurusu` |
| HAY1-7 | Kalan 12 paftayı üret (HY03–HY14), kes, gözle denetle; oturmayan türleri `HAYVAN_TUTUNMA_TUR`'a yaz | `gorsel/hamhayvan/`, `araclar/gorsel_kes.py` | — |

Sınamalar (Playwright + Chromium, öbür sınamaların kalıbıyla; `npm test` yeşil kalmalı):

- `test/hayvan.test.mjs`
  - TR, KE, JP ve Yeşil Orman bölümlerinde `hayvanlariKur` aynı bölümde iki kez çağrılınca aynı yerleri verir; ülkesiz temada boş.
  - Hiçbir hayvan duvar, su, diken, lav, köprü, yol, çalı, sandık, ev ve yuva kutusuna değmez; sayı ≤ 14, grup ≤ 6.
  - 60 sn benzetimde her hayvan en az üç ayrı duruma girer; hiçbir adımda uygun olmayan noktaya basmaz.
  - Oyuncu yanına ışınlanınca türün tepkisi başlar (`kac` uzaklaşır, `merak` yaklaşır, `top` yatan resme geçer, `uc` "on" katmana
    çıkar); sakinleşme süresinde yeniden tetiklenmez.
  - "Hareketi azalt" açıkken konum değişmez.
  - `game.ghosts`, mermiler, puan ve `mpPush` verisi hayvanlı ve hayvansız koşuda aynıdır (yalnız görsel).
  - Resimler: açılışta `hayvan-` isteği yok; bölümde yalnız o ülkenin türleri istenir.
- `test/hayvan-perf.test.mjs`: 14 hayvanlı bölümde 600 kare; ortalama kare süresi farkı ≤ 0,6 ms, %95'lik dilim farkı ≤ 1,5 ms;
  güncelleme ve çizimde ayırma yok (600 karede JS yığını artışı ≤ 200 KB).
- `test/yuv3.test.mjs`
  - Fare anlık hızı ≤ 185 px/sn, yarasa ≤ 135 px/sn (her karede ölçülür); hiçbir fare duvara ya da suya girmez.
  - 60 kaçışta fare için 6, yarasa için 6 biçimin hepsi görülür; aynı yuvada art arda iki kaçışın ana biçimi farklıdır.
  - Aynı yuvada art arda iki kaçışın yol imzası (0,1 sn aralıklı konumlar) farklıdır: ortalama nokta uzaklığı ≥ 12 px.
  - `YC_TEST.rnd` sabitlenince kaçış yinelenebilir (sınamanın kendisi belirlenimli kalır).
  - Var olan `yuv1`, `yuv2`, `hava` sınamaları yeni hızlarla güncellenir.
- Ekran görüntüleri (elle bakılır, `test/fixtures` altına konmaz; scratchpad'e): TR bölümü 390 px genişlik, Türkçe, açık ayar;
  Arapça 340 px genişlik, koyu ayar; yatay 844 × 390. Bakılacaklar: hayvan HUD'ın, joystick'in ve çanta düğmesinin altında
  kalıyor mu, yazıya değiyor mu, boy oranı avcıya göre doğru mu, yön çevirmede (RTL) resim ters dönmüyor mu.

## 9. Pilot sonuçları (30 Kasım 2026)

- Üretilen paftalar: `gorsel/hamhayvan/HY01.png` (tiftik keçisi, zebra, benekli geyik), `HY02.png` (Van kedisi, devekuşu, turna);
  ülkeler Türkiye, Kenya (+ Tanzanya), Japonya (+ Hindistan, Güney Kore). İki pafta da ilk denemede geldi: saydam arka plan, 18 parça,
  parçalar birbirine değmiyor. Codex "bazı parçalar istenen hücre payını aşıyor" notu düştü; kesici hücre çizgisine değil bağlı
  bileşene baktığı için sorun olmadı.
- Kesim: `python3 araclar/gorsel_kes.py --ek HY01 HY02` → 36 resim (toplam ≈ 224 KB), `HAYVAN_PARCA` 6 tür.
- Gözle bulunanlar:
  - Diziliş bütün türlerde okunaklı; yürüme ve otlama pozları doğal duruyor. En iyi oturanlar zebra, geyik, devekuşu, turna.
  - Tiftik keçisinde baş gövdenin biraz önünde ve yukarısında kalıyor (uzun yünlü boyun kökü geniş); `HAYVAN_TUTUNMA_TUR` ile
    `bas` 0,05 kadar geri alınabilir. Van kedisinde arka bacak budu gövdeden dışarı taşıyor; tutunma noktası 0,05 yukarı alınabilir.
  - Yatan pozlar parçalara göre yaklaşık yarı ölçekte çizilmişti; kesici artık uzunluğa göre yeniden ölçekliyor (0,85).
  - Devekuşunun açık kanadı ve turnanın kanadı omuz ucu sağ altta, istendiği gibi; uçuş pozu sınanmadı (kod aşamasında).
  - Parçaların birleşim yerlerinde koyu dış çizgi görünüyor (bacak kökü gövdenin üstünde çizgi yapıyor). Oyundaki boyda (50–100 px)
    rahatsız etmiyor; istenirse sonraki paftalarda "no outline on the pivot end" eklenebilir.
- Önizleme (depoya alınmaz): scratchpad `hay1-onizleme.png`; kesilmiş parçaların yan yana dizilmesiyle yapıldı, çizim yok.
