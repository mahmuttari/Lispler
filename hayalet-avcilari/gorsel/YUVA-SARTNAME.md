# Hayalet Avcıları: ülkeye özel hayalet yuvaları şartnamesi (YUV4)

Hazırlandı: 1 Aralık 2026. Kullanıcının isteği: *"Hayaletlerin çıktığı mekanları her ülkeye özel olarak çeşitlendir, 4'er adet olacak
şekilde, GPT ile; bana sormadan istediğin şekilde yapabilirsin."*

İlgili dosyalar: istemler `gorsel/CHATGPT-ISTEMI-YUVA.md`, ham paftalar `gorsel/hamyuva/YV01…YV17.png`, kesici `araclar/gorsel_kes.py`
(`YUVA_PAFTALAR`), kesilmiş resimler `www/gorsel/yuva-<kod küçük>-<1..4>.webp`, oyun kodu `www/yolculuk.js`
(`yolculukYuvaTurleri`), sınama `test/yuv4.test.mjs`.

## 1. Kararlar

1. **51 ülke × 4 yuva = 204 resim**, 17 pafta (YV01–YV17, paftada 3 ülke × 4 yuva, sıra rota sırasıdır).
2. **Tür adı `<kod küçük>-<n>`** (ör. `tr-1`). Dünya Turu'nda bir bölgenin 4 yuvası o ülkenin 4 türünden tohumlu karışıkla çekilir;
   bölgedeki 4 yuva mümkün olduğunca 4 FARKLI türdür. Resim yüklenmemişse eski genel türlere (`mezarlik`, `izbe`, `kuyu`, `magara`,
   `kovuk`) düşülür. Klasik mod (Dünya Turu dışı) değişmez.
3. **Yalnız görünüm değişir:** yuvanın çarpışması, ağzı (`yolculukYuvaAgzi`), canlıları ve hayalet doğuşu aynı kalır. Resimler
   tembel yüklenir (ülke resmi gibi): `yuva-<kod>-<n>` anahtarı ülkeye bağlıdır.
4. **İçerik kuralı (kullanıcı kararı gereği):** dinî yapı, gerçek mezar ya da türbe, kutsal mekan, bayrak, yazı, logo, gerçek kişi YOK;
   kültürü küçümseyen klişe YOK. Yalnız mimari, doğa ve günlük yaşam öğeleri. Bu yüzden: tapınak, cami, kilise, pagoda, torii, taş
   fener (tapınak bahçesi çağrışımı), piramit, mezarlık, kutsal inek/maymun, ruh evi (spirit house), kervansaray anıtı, Machu Picchu
   gibi arkeolojik ve dinî alanlar listede yoktur. Savaş ya da yoksulluk çağrışımı yapan çizim de yoktur.
5. **Çeşitlilik ölçütü:** her ülkenin 4 yuvası birbirinden farklı bir YAPI TÜRÜdür (ör. ev/kulübe + ağaç kovuğu + yer altı/su (kuyu, maden,
   mağara) + araç ya da donatı); yalnızca ağaç kovuğu ya da yalnızca kulübe ülkeleri doldurmaz. Ülkenin kendi coğrafyasından gelir
   (çöl kerpiç evi, kazıklı kulübe, buz mağarası, mercan mağarası…). Baobab, banyan, zeytin gibi ağaçlar birkaç ülkede tekrar eder; bu
   doğal yayılışlarıdır, her biri o ülkenin renk ve malzemesiyle çizilir.
6. **Hayalet ağzı:** her resimde alt ortada okunaklı karanlık bir açıklık vardır; yuva resmi bugünkü gibi merkez ± 1,1 r kutuya
   sığdırılır, ağız noktası `y + r + 16` olarak aynı kalır.

## 2. Ülke → 4 yuva

| Kod | Ülke | 1 | 2 | 3 | 4 | Pafta |
|---|---|---|---|---|---|---|
| TR | Türkiye | Taş değirmen harabesi | Peri bacası mağara evi | Zeytin ağacı kovuğu | Yayla ahşap kulübesi | YV01 |
| UA | Ukrayna | Saman çatılı kulübe | Ahşap yel değirmeni | Kiler tümseği | Meşe kovuğu | YV01 |
| PL | Polonya | Orman avcı kulübesi | Tuz madeni ağzı | Dev kütük kovuğu | Çatılı taş kuyu | YV01 |
| DE | Almanya | Yarı ahşap ahır | Su değirmeni | Kara Orman kütüğü | Maden galerisi ağzı | YV02 |
| GB | Birleşik Krallık | Çoban taş kulübesi | Kireç fırını kemeri | Meşe kovuğu | Maden makine dairesi | YV02 |
| FR | Fransa | Güvercinlik kulesi | Şarap mahzeni girişi | Taş kuru-duvar kulübe | Kestane kovuğu | YV02 |
| IT | İtalya | Trullo taş kulübe | Kayıkhane | Mermer ocağı ağzı | Taş ekmek fırını | YV03 |
| ES | İspanya | Tepe mağara evi | Beyaz yel değirmeni | Mantar meşesi kovuğu | Taş sarnıç | YV03 |
| MA | Fas | Kerpiç kale kulesi | Argan ağacı kovuğu | Çöl taş kuyusu | Çömlek fırını | YV03 |
| DZ | Cezayir | Kerpiç çöl evi | Kaya kemeri mağarası | Vaha kuyusu | Hurma kütüğü kovuğu | YV04 |
| CI | Fildişi Sahili | Yuvarlak kerpiç kulübe | Dev kök ağacı kovuğu | Kakao kurutma kulübesi | Kazıklı lagün kulübesi | YV04 |
| GH | Gana | Baobab kovuğu | Çinko çatılı kerpiç ev | Kano barınağı | El kazısı maden kuyusu | YV04 |
| NG | Nijerya | Kil tahıl ambarı | Iroko ağacı kovuğu | Kazıklı su evi | Granit kaya sığınağı | YV05 |
| CD | Kongo DC | Rafya çatılı kulübe | Yağmur ormanı ağacı kovuğu | Ağaç üstü gözetleme evi | Nehir mağarası | YV05 |
| AO | Angola | Baobab kovuğu | Eski fener kulesi | Kıyı kaya kemeri | Kahve deposu | YV05 |
| ZA | Güney Afrika | Maden kuyu kulesi | Alınlıklı çiftlik ambarı | Yuvarlak otlu kulübe | Granit kaya mağarası | YV06 |
| MZ | Mozambik | Batık dhow teknesi | Palmiye çatılı kulübe | Kaju ağacı kovuğu | Kıyı mercan mağarası | YV06 |
| MG | Madagaskar | Baobab kovuğu | Tsingy kaya mağarası | Kırmızı yayla evi | Gezgin palmiyesi kulübesi | YV06 |
| TZ | Tanzanya | Kopje kaya mağarası | Akasya kovuğu | Mercan taşı harabe ev | Sisal deposu | YV07 |
| UG | Uganda | Papirüs kulübesi | İncir ağacı kovuğu | Çay deposu | Şelale arkası mağara | YV07 |
| KE | Kenya | Şemsiye akasya kovuğu | Lav tüpü mağarası | Eski tren istasyonu barakası | Mercan kaya mağarası | YV07 |
| ET | Etiyopya | Tukul kulübe | Tüf kaya mağarası | Kahve ormanı kovuğu | Dağ taş ağılı | YV08 |
| SD | Sudan | Kubbeli kerpiç ev | Nil sandalı enkazı | Çöl kaya sığınağı | Kuru akasya kovuğu | YV08 |
| EG | Mısır | Kerpiç güvercin kulesi | Sakiye kuyusu | Taş ocağı ağzı | Nil kayık barınağı | YV08 |
| YE | Yemen | Kerpiç kule ev | Taraça taş kulübe | Ejder kanı ağacı kovuğu | Kayalık sarnıç | YV09 |
| SA | Suudi Arabistan | Necd kerpiç evi | Hurma bahçesi kuyusu | Volkanik kaya mağarası | Mercan taşı kıyı evi | YV09 |
| PS | Filistin | Taş tarla kulübesi | Zeytin ağacı kovuğu | Yamaç mağara evi | Taş yağ değirmeni | YV09 |
| IQ | Irak | Kamış bataklık evi | Kerpiç köy evi | Tuğla fırını | Nehir su dolabı | YV10 |
| IR | İran | Kanat kuyusu | Rüzgâr kuleli ev | Buz evi | Konik kaya oyma ev | YV10 |
| UZ | Özbekistan | Kerpiç kale kapısı | Kubbeli sarnıç | Yarım yurt | Dut ağacı kovuğu | YV10 |
| AF | Afganistan | Kerpiç avlulu çiftlik | Dağ çoban sığınağı | Fıstık ağacı kovuğu | Kaya oyma mağara ev | YV11 |
| PK | Pakistan | Kerpiç köy evi | Tuğla fırını | Karakurum taş kulübesi | Banyan ağacı kovuğu | YV11 |
| IN | Hindistan | Basamaklı kuyu | Çay deposu | Kerala tekne barınağı | Mango ağacı kovuğu | YV11 |
| BD | Bangladeş | Kazıklı bambu ev | Batık nehir teknesi | Mangrov kökü kovuğu | Jüt deposu | YV12 |
| MM | Myanmar | Tik kazıklı ev | Göl üstü kulübe | Tik kütüğü kovuğu | Kireçtaşı mağara ağzı | YV12 |
| TH | Tayland | Kazıklı ahşap ev | Nehir üstü kulübe | Kireçtaşı ada mağarası | Dev incir kökleri | YV12 |
| MY | Malezya | Kampung kazıklı evi | Mangrov kökü kovuğu | Kalay madeni galerisi | Kireçtaşı tepe mağarası | YV13 |
| ID | Endonezya | Eğri çatılı ambar | Bambu kulübe | Lav mağarası | Batık phinisi teknesi | YV13 |
| PH | Filipinler | Nipa kulübesi | Balete ağacı kovuğu | Taraça tarla kulübesi | Mercan koyu mağarası | YV13 |
| VN | Vietnam | Kazıklı ahşap ev | Karst kaya mağarası | Gölet kulübesi | Bambu korusu kovuğu | YV14 |
| CN | Çin | Dairesel toprak ev | Bambu korusu kulübesi | Karst mağarası | Çay taraçası taş kulübe | YV14 |
| KR | Güney Kore | Hanok harabesi | Çömlekli taş kiler | Çam ağacı kovuğu | Ada taş kulübesi | YV14 |
| JP | Japonya | Eski çay evi | Bambu korusu kovuğu | Saman çatılı çiftlik evi | Sıcak su evi harabesi | YV15 |
| RU | Rusya | Ahşap izba | Huş ağacı kovuğu | Kütük banya | Buz mağarası | YV15 |
| CA | Kanada | Kütük av kulübesi | Buz balıkçı kulübesi | Devasa sedir kovuğu | Maden galerisi ağzı | YV15 |
| US | ABD | Kırmızı ahşap ambar | Altın madeni kapısı | Sekoya kütüğü kovuğu | Fırtına kileri kapakları | YV16 |
| MX | Meksika | Kerpiç hacienda harabesi | Cenote çukuru | Gümüş madeni galerisi | Dev kaktüs kovuğu | YV16 |
| CO | Kolombiya | Kahve çiftliği evi | Balmumu palmiyesi kovuğu | Bulut ormanı mağarası | Nehir üstü kulübe | YV16 |
| PE | Peru | Kerpiç yayla evi | Totora kamış kulübe | Taş ağıl barınağı | Bulut ormanı kovuğu | YV17 |
| BR | Brezilya | Nehir üstü kazıklı ev | Sumaúma ağacı kovuğu | Şeker değirmeni harabesi | Kireçtaşı mağara ağzı | YV17 |
| AR | Arjantin | Kerpiç puesto | Buzul mağarası | Vagon barınağı | Rüzgâr pompası | YV17 |

## 3. Ülke başına gerekçe (kısa)

- **Türkiye (TR):** Ege yel değirmeni, Kapadokya peri bacası (doğal kaya, dinî değil), Akdeniz zeytini ve Karadeniz yaylası: dört bölge.
- **Ukrayna (UA):** dört ayrı yapı türü: saman çatılı kulübe, ahşap yel değirmeni, kiler tümseği, meşe kovuğu; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Polonya (PL):** dört ayrı yapı türü: orman avcı kulübesi, tuz madeni ağzı, dev kütük kovuğu, çatılı taş kuyu; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Almanya (DE):** dört ayrı yapı türü: yarı ahşap ahır, su değirmeni, kara orman kütüğü, maden galerisi ağzı; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Birleşik Krallık (GB):** dört ayrı yapı türü: çoban taş kulübesi, kireç fırını kemeri, meşe kovuğu, maden makine dairesi; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Fransa (FR):** dört ayrı yapı türü: güvercinlik kulesi, şarap mahzeni girişi, taş kuru-duvar kulübe, kestane kovuğu; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **İtalya (IT):** dört ayrı yapı türü: trullo taş kulübe, kayıkhane, mermer ocağı ağzı, taş ekmek fırını; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **İspanya (ES):** dört ayrı yapı türü: tepe mağara evi, beyaz yel değirmeni, mantar meşesi kovuğu, taş sarnıç; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Fas (MA):** dört ayrı yapı türü: kerpiç kale kulesi, argan ağacı kovuğu, çöl taş kuyusu, çömlek fırını; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Cezayir (DZ):** dört ayrı yapı türü: kerpiç çöl evi, kaya kemeri mağarası, vaha kuyusu, hurma kütüğü kovuğu; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Fildişi Sahili (CI):** dört ayrı yapı türü: yuvarlak kerpiç kulübe, dev kök ağacı kovuğu, kakao kurutma kulübesi, kazıklı lagün kulübesi; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Gana (GH):** dört ayrı yapı türü: baobab kovuğu, çinko çatılı kerpiç ev, kano barınağı, el kazısı maden kuyusu; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Nijerya (NG):** dört ayrı yapı türü: kil tahıl ambarı, iroko ağacı kovuğu, kazıklı su evi, granit kaya sığınağı; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Kongo DC (CD):** dört ayrı yapı türü: rafya çatılı kulübe, yağmur ormanı ağacı kovuğu, ağaç üstü gözetleme evi, nehir mağarası; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Angola (AO):** dört ayrı yapı türü: baobab kovuğu, eski fener kulesi, kıyı kaya kemeri, kahve deposu; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Güney Afrika (ZA):** dört ayrı yapı türü: maden kuyu kulesi, alınlıklı çiftlik ambarı, yuvarlak otlu kulübe, granit kaya mağarası; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Mozambik (MZ):** dört ayrı yapı türü: batık dhow teknesi, palmiye çatılı kulübe, kaju ağacı kovuğu, kıyı mercan mağarası; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Madagaskar (MG):** dört ayrı yapı türü: baobab kovuğu, tsingy kaya mağarası, kırmızı yayla evi, gezgin palmiyesi kulübesi; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Tanzanya (TZ):** dört ayrı yapı türü: kopje kaya mağarası, akasya kovuğu, mercan taşı harabe ev, sisal deposu; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Uganda (UG):** dört ayrı yapı türü: papirüs kulübesi, i̇ncir ağacı kovuğu, çay deposu, şelale arkası mağara; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Kenya (KE):** dört ayrı yapı türü: şemsiye akasya kovuğu, lav tüpü mağarası, eski tren istasyonu barakası, mercan kaya mağarası; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Etiyopya (ET):** dört ayrı yapı türü: tukul kulübe, tüf kaya mağarası, kahve ormanı kovuğu, dağ taş ağılı; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Sudan (SD):** dört ayrı yapı türü: kubbeli kerpiç ev, nil sandalı enkazı, çöl kaya sığınağı, kuru akasya kovuğu; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Mısır (EG):** Güvercin kulesi, sakiye, taş ocağı ve kayık barınağı; piramit, tapınak ve mezar bilerek dışarıda.
- **Yemen (YE):** dört ayrı yapı türü: kerpiç kule ev, taraça taş kulübe, ejder kanı ağacı kovuğu, kayalık sarnıç; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Suudi Arabistan (SA):** dört ayrı yapı türü: necd kerpiç evi, hurma bahçesi kuyusu, volkanik kaya mağarası, mercan taşı kıyı evi; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Filistin (PS):** Tarla kulübesi, zeytin ağacı, yamaç mağara evi ve taş yağ değirmeni; kutsal alan ve siyasi simge yok.
- **Irak (IQ):** dört ayrı yapı türü: kamış bataklık evi, kerpiç köy evi, tuğla fırını, nehir su dolabı; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **İran (IR):** Kanat, rüzgâr kulesi ve buz evi İran'a özgü, günlük yaşam ve su mühendisliği öğeleri; dinî yapı yok.
- **Özbekistan (UZ):** dört ayrı yapı türü: kerpiç kale kapısı, kubbeli sarnıç, yarım yurt, dut ağacı kovuğu; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Afganistan (AF):** dört ayrı yapı türü: kerpiç avlulu çiftlik, dağ çoban sığınağı, fıstık ağacı kovuğu, kaya oyma mağara ev; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Pakistan (PK):** dört ayrı yapı türü: kerpiç köy evi, tuğla fırını, karakurum taş kulübesi, banyan ağacı kovuğu; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Hindistan (IN):** Basamaklı kuyu (laik su yapısı), çay deposu, Kerala tekne barınağı, mango ağacı; inek, maymun ve tapınak yok.
- **Bangladeş (BD):** dört ayrı yapı türü: kazıklı bambu ev, batık nehir teknesi, mangrov kökü kovuğu, jüt deposu; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Myanmar (MM):** dört ayrı yapı türü: tik kazıklı ev, göl üstü kulübe, tik kütüğü kovuğu, kireçtaşı mağara ağzı; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Tayland (TH):** Kazıklı ahşap ev, nehir kulübesi, kireçtaşı ada mağarası, incir kökleri; tapınak ve ruh evi yok.
- **Malezya (MY):** dört ayrı yapı türü: kampung kazıklı evi, mangrov kökü kovuğu, kalay madeni galerisi, kireçtaşı tepe mağarası; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Endonezya (ID):** dört ayrı yapı türü: eğri çatılı ambar, bambu kulübe, lav mağarası, batık phinisi teknesi; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Filipinler (PH):** dört ayrı yapı türü: nipa kulübesi, balete ağacı kovuğu, taraça tarla kulübesi, mercan koyu mağarası; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Vietnam (VN):** dört ayrı yapı türü: kazıklı ahşap ev, karst kaya mağarası, gölet kulübesi, bambu korusu kovuğu; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Çin (CN):** dört ayrı yapı türü: dairesel toprak ev, bambu korusu kulübesi, karst mağarası, çay taraçası taş kulübe; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Güney Kore (KR):** dört ayrı yapı türü: hanok harabesi, çömlekli taş kiler, çam ağacı kovuğu, ada taş kulübesi; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Japonya (JP):** Terk edilmiş çay evi, bambu korusu, kayabuki çiftlik evi ve sıcak su evi harabesi; tapınak, torii ve taş fener bilerek dışarıda.
- **Rusya (RU):** dört ayrı yapı türü: ahşap izba, huş ağacı kovuğu, kütük banya, buz mağarası; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Kanada (CA):** dört ayrı yapı türü: kütük av kulübesi, buz balıkçı kulübesi, devasa sedir kovuğu, maden galerisi ağzı; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **ABD (US):** dört ayrı yapı türü: kırmızı ahşap ambar, altın madeni kapısı, sekoya kütüğü kovuğu, fırtına kileri kapakları; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Meksika (MX):** dört ayrı yapı türü: kerpiç hacienda harabesi, cenote çukuru, gümüş madeni galerisi, dev kaktüs kovuğu; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Kolombiya (CO):** dört ayrı yapı türü: kahve çiftliği evi, balmumu palmiyesi kovuğu, bulut ormanı mağarası, nehir üstü kulübe; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Peru (PE):** Kerpiç yayla evi, Titicaca totora ada kulübesi, taş ağıl, bulut ormanı; Machu Picchu gibi arkeolojik alan yok.
- **Brezilya (BR):** dört ayrı yapı türü: nehir üstü kazıklı ev, sumaúma ağacı kovuğu, şeker değirmeni harabesi, kireçtaşı mağara ağzı; hepsi ülkenin kırsal mimarisi ya da doğasından.
- **Arjantin (AR):** dört ayrı yapı türü: kerpiç puesto, buzul mağarası, vagon barınağı, rüzgâr pompası; hepsi ülkenin kırsal mimarisi ya da doğasından.

## 4. Kod görevleri

1. `araclar/gorsel_kes.py`: `YUVA_PAFTALAR = {'YV01': ['TR', 'UA', 'PL'], …}`, hücre bazlı kesim, uzun kenar 256 px, `liste.js` girdisi.
2. `www/gorsel.js`: `yuva-<kod>-<n>` anahtarları ülke resmi gibi tembel yüklenir (`_ULKE_TEMBEL`).
3. `www/yolculuk.js`: `yolculukYuvaTurleri()` Dünya Turu'nda ülkenin 4 türünü (resim yüklüyse) döndürür; yuva yerleşiminde bölgedeki 4 yuva
   tohumlu karışıkla farklı türlere dağıtılır; resim yoksa eski genel türler.
4. `test/yuv4.test.mjs`: 51 ülke × 4 resim var, bölgede farklı tür, düşüş, belirlenim.
