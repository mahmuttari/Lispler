# Hayalet Avcıları: ülkeye özel yardımcı bot ve hayaletler (UK01–UK17)

Hazırlandı: 2 Aralık 2026. Kullanıcının isteği: *"Her ülkenin küçük botlarını da o ülkeye has yapalım çeşitlensin, hayaletleri de
aynı şekilde farklılaştıralım, yakaladığında hepsi aynı renk oluyor onu da çeşitlendirelim."*

## Kapsam

- **Yardımcı Bot** (`bot.webp`): Dünya Turu'nda her ülkede o ülkenin sürümü `bot-<kod küçük>.webp`. Aynı küçük robot gövdesi (gri
  metal, uzun siyah saç, dişli ekran yüz, mavi ışıklar, küçük blaster); ülkeye özgü tek bir aksesuar ve renk vurgusu eklenir.
  Not: bot varsayılan olarak `uc-avci.js` içinde kodla kurulan 3D modelle çizilir; ülke resmi 3D kapalıyken (Ayarlar, kare süresi
  korumasıyla kapanma, WebGL yok) kullanılan resim yoludur.
- **Hayaletler**: normal (`hayalet-normal-<kod>`), mini (`hayalet-mini-<kod>`) ve atıcı (`hayalet-atici-<kod>`). Aynı sevimli
  hayalet; gövde tonu ülkeye göre değişir, tek bir küçük aksesuar eklenir. Elit hayaletler ve `boss-<KOD>` zaten ülkeye özgüdür,
  değişmez. Animasyon: ülke sürümü tek resimdir; süzülme, nefes ve vurulma parlaması kodla (`hayaletAnim`) sürer, kare dizisi yoktur.
- **Ölüm rengi**: yalnız kod. Her hayalet kimliğinden tohumlu bir ton (8 tonluk palet; Dünya Turu'nda ülkeye göre döner) alır;
  puf kareleri, duman, parçacıklar ve ölüm pop'u o tonla boyanır (`olumTonu`, `anim.js`).

## Kurallar

- Bayrak, yazı, dinî simge ve yapı, insan yüzü, klişe ya da küçümseyen öğe yok. Aksesuarlar yalnız giyim, dokuma, bitki ve zanaat
  öğeleridir. Renkler bayrak düzeninden değil doğadan ve zanaattan gelir.
- Hayalet gövdesi şeklini korur (kubbe baş, dalgalı etek, iki nokta göz, oval ağız); atıcı, kaşlı ve öfkeli yüzle ayırt edilir; mini,
  yuvarlak ve bebek oranlı. Aksesuar küçük kalır (hayaletin %30'unu geçmez); hayalet okunaklı kalmalıdır.
- Bir ülkenin dört resmi (bot, normal, mini, atıcı) aynı aksesuar ailesini ve tonu paylaşır.

## Ülke tablosu

| Kod | Ülke | Aksesuar (bot ve hayalet) | Gövde tonu | Pafta |
|---|---|---|---|---|
| TR | Türkiye | tepede lale ve dokuma kuşak; çini turkuazı | soft turquoise-blue | UK01 |
| UA | Ukrayna | çiçek tacı ve işlemeli şerit | warm cream | UK01 |
| PL | Polonya | Krakowiak şapkası, çiçekli kurdeleler | sky blue | UK01 |
| DE | Almanya | tüylü dağ şapkası ve askı | light sand beige | UK02 |
| GB | Birleşik Krallık | ekose atkı ve ponponlu bere | moss green | UK02 |
| FR | Fransa | bere ve lavanta | lavender purple | UK02 |
| IT | İtalya | karnaval şapkası, altın şerit | warm teal | UK03 |
| ES | İspanya | karanfil tokası ve fırfır | coral red | UK03 |
| MA | Fas | sivri kapüşon, zellij mozaik süsü | deep tile blue | UK03 |
| DZ | Cezayir | işlemeli kadife kep | dusty sand | UK04 |
| CI | Fildişi Sahili | baskılı baş bağı | sunny orange | UK04 |
| GH | Gana | kente dokuma atkı | golden yellow | UK04 |
| NG | Nijerya | katlı şapka, nakışlı yaka | coral and teal | UK05 |
| CD | Kongo DC | rafya kumaş geometrik desen | earthy brown | UK05 |
| AO | Angola | geometrik baş bağı | ocean teal | UK05 |
| ZA | Güney Afrika | boncuk işi geometrik yaka | bright cobalt blue | UK06 |
| MZ | Mozambik | capulana baş bağı | sea green | UK06 |
| MG | Madagaskar | hasır şapka, kızıl toprak | red-clay terracotta | UK06 |
| TZ | Tanzanya | kanga baş bağı | violet purple | UK07 |
| UG | Uganda | omuz şalı ve pileli kuşak | rose pink | UK07 |
| KE | Kenya | boncuk yaka ve alın bandı | savanna red | UK07 |
| ET | Etiyopya | yeşil-altın bordürlü dokuma şal | warm coffee brown | UK08 |
| SD | Sudan | pamuk omuz örtüsü | pale desert cream | UK08 |
| EG | Mısır | çizgili başlık, lotus rozet | nile turquoise | UK08 |
| YE | Yemen | dokuma kuşak ve yün kep | honey brown | UK09 |
| SA | Suudi Arabistan | hurma lifi şapka, sadu kuşak | sandy gold | UK09 |
| PS | Filistin | çapraz dikiş işleme, zeytin dalı | olive green | UK09 |
| IQ | Irak | kamış şapka, dokuma atkı | date-palm gold | UK10 |
| IR | İran | kilim desenli kep | turquoise | UK10 |
| UZ | Özbekistan | ikat şal ve nakışlı kep | azure blue | UK10 |
| AF | Afganistan | aynalı işleme yaka ve kep | ruby red | UK11 |
| PK | Pakistan | ajrak şalı, boyalı çiçek | marigold yellow | UK11 |
| IN | Hindistan | altın kenarlı ipek şal | blossom pink | UK11 |
| BD | Bangladeş | kantha dikişli atkı, nilüfer | river green-blue | UK12 |
| MM | Myanmar | ipek baş sargısı | orchid purple | UK12 |
| TH | Tayland | ipek kuşak ve orkide | tangerine orange | UK12 |
| MY | Malezya | songket altın dokuma başlık | lagoon teal | UK13 |
| ID | Endonezya | batik desenli başlık | leaf green | UK13 |
| PH | Filipinler | geniş hasır salakot | sky and sand | UK13 |
| VN | Vietnam | koni hasır şapka | golden yellow | UK14 |
| CN | Çin | ipek düğüm kuşağı | lacquer red | UK14 |
| KR | Güney Kore | çok renkli şerit atkı ve kurdele | pastel pink-blue | UK14 |
| JP | Japonya | bohça bezi atkı, kiraz çiçeği | cherry blossom pink | UK15 |
| RU | Rusya | işlemeli başlık, mavi-beyaz desen | snow blue | UK15 |
| CA | Kanada | kürklü şapka, kareli atkı | cream and red | UK15 |
| US | ABD | kovboy şapkası, bandana | desert orange | UK16 |
| MX | Meksika | sombrero, kâğıt süs | magenta pink and teal | UK16 |
| CO | Kolombiya | desenli hasır şapka | emerald green | UK16 |
| PE | Peru | kulaklı örgü kep | terracotta orange | UK17 |
| BR | Brezilya | tropik çiçek tacı | rainforest green | UK17 |
| AR | Arjantin | bere ve boyun bezi | copper gold | UK17 |
