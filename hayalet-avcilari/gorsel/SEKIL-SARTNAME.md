# Hayalet Avcıları: sıradan hayaletlerin şekil kademeleri (SK01–SK13)

Hazırlandı: 2 Aralık 2026 (SEK1). Kullanıcının isteği: *"Hayaletler şeklen de değişebilir."* Yorum: sıradan hayaletler (normal ve atıcı)
güçlendikçe zırhın yanında silüetleri de değişir; boyları sabit kalır (size 40).

## Kapsam

- **Şekil 0** = mevcut resim (zırh kademesi 0-1). **Şekil 1 "sivri"** (zırh 2-3): iki küçük koni boynuz (başın üst sol ve üst sağ köşesinde;
  tepe ortası ülke aksesuarı ve zırh alını için boş), daha keskin kaşlar, küçük sivri dişli sırıtış, dişli (zikzak) etek. **Şekil 2 "pençeli"**
  (zırh 4): şekil 1 + gövdeye yapışık iki kısa pençeli kol, alev dilli etek uçları, parlayan gözler.
- Gövde tonu ve ülke aksesuarı aynı kalır (aynı hayaletin güçlenmiş hâli). Gövde (kubbe baş, göz-ağız yeri, göğüs) mevcut resimle aynı
  boyut ve konumda kalır: zırh parçaları kodla aynı göreli yerlere oturur. Boynuz yüksekliğe en çok %12 ekler; kollar gövde dışına en çok %8 taşar.
- Resimler: Dünya Turu'nda `hayalet-<normal|atici>-<kod>-s1` / `-s2` (51 ülke × 2 tür × 2 şekil = 204), klasikte `hayalet-normal-s1`, `-s2`,
  `hayalet-atici-s1`, `-s2` (4). Toplam 208 resim, uzun kenar 160 px. Mini, elit, boss ve totem değişmez.
- Ülke resimleri tembel yüklenir (`gorsel.js _ULKE_TEMBEL`). Seçim `hayaletResmiAnahtari`'nda zırh kademesinden: 0-1 → şekil 0, 2-3 → s1, 4 → s2;
  resim yoksa ya da yüklenmediyse bir alt şekle, sonra mevcut resme düşer. Ağ paketine alan girmez (istemci maxHp'den türetir).

## Kurallar

- Bayrak, yazı, dinî simge ve yapı, silah yok; bayrak çağrıştıran motif yok (hilal, yıldız, akçaağaç, üç renkli kurdele, daire…). Boynuzlar düz koni:
  hilal çağrışımı vermez. Ülke başına ayrıca yasak cümlesi istemde yazılıdır.
- Pafta 1536 × 1024, saydam; 4 sütun × 4 satır (hücre 384 × 256). Her satır bir ülke (ya da klasik); sütunlar: normal-s1, normal-s2, atıcı-s1, atıcı-s2.
  13 pafta × 4 satır = 52 satır = 51 ülke + klasik (SK13 son satırı klasik).
- Her resim tek parça, hücresinin ortasında, her kenarda en az 25 px boşluk, öğeler birbirine değmez.

## Ülke tablosu

| Kod | Ülke | Aksesuar ailesi | Gövde tonu | Pafta |
|---|---|---|---|---|
| TR | Türkiye | tepede lale ve dokuma kuşak; çini turkuazı | soft turquoise-blue | SK01 |
| UA | Ukrayna | çiçek tacı ve işlemeli şerit | warm cream | SK01 |
| PL | Polonya | Krakowiak şapkası, çiçekli kurdeleler | sky blue | SK01 |
| DE | Almanya | tüylü dağ şapkası ve askı | light sand beige | SK01 |
| GB | Birleşik Krallık | ekose atkı ve ponponlu bere | moss green | SK02 |
| FR | Fransa | bere ve lavanta | lavender purple | SK02 |
| IT | İtalya | karnaval şapkası, altın şerit | warm teal | SK02 |
| ES | İspanya | karanfil tokası ve fırfır | coral red | SK02 |
| MA | Fas | sivri kapüşon, zellij mozaik süsü | deep tile blue | SK03 |
| DZ | Cezayir | işlemeli kadife kep | dusty sand | SK03 |
| CI | Fildişi Sahili | baskılı baş bağı | sunny orange | SK03 |
| GH | Gana | kente dokuma atkı | golden yellow | SK03 |
| NG | Nijerya | katlı şapka, nakışlı yaka | coral and teal | SK04 |
| CD | Kongo DC | rafya kumaş geometrik desen | earthy brown | SK04 |
| AO | Angola | geometrik baş bağı | ocean teal | SK04 |
| ZA | Güney Afrika | boncuk işi geometrik yaka | bright cobalt blue | SK04 |
| MZ | Mozambik | capulana baş bağı | sea green | SK05 |
| MG | Madagaskar | hasır şapka, kızıl toprak | red-clay terracotta | SK05 |
| TZ | Tanzanya | kanga baş bağı | violet purple | SK05 |
| UG | Uganda | omuz şalı ve pileli kuşak | rose pink | SK05 |
| KE | Kenya | boncuk yaka ve alın bandı | savanna red | SK06 |
| ET | Etiyopya | yeşil-altın bordürlü dokuma şal | warm coffee brown | SK06 |
| SD | Sudan | pamuk omuz örtüsü | pale desert cream | SK06 |
| EG | Mısır | çizgili başlık, lotus rozet | nile turquoise | SK06 |
| YE | Yemen | dokuma kuşak ve yün kep | honey brown | SK07 |
| SA | Suudi Arabistan | hurma lifi şapka, sadu kuşak | sandy gold | SK07 |
| PS | Filistin | çapraz dikiş işleme, zeytin dalı | olive green | SK07 |
| IQ | Irak | kamış şapka, dokuma atkı | date-palm gold | SK07 |
| IR | İran | kilim desenli kep | turquoise | SK08 |
| UZ | Özbekistan | ikat şal ve nakışlı kep | azure blue | SK08 |
| AF | Afganistan | aynalı işleme yaka ve kep | ruby red | SK08 |
| PK | Pakistan | ajrak şalı, boyalı çiçek | marigold yellow | SK08 |
| IN | Hindistan | altın kenarlı ipek şal | blossom pink | SK09 |
| BD | Bangladeş | kantha dikişli atkı, nilüfer | river green-blue | SK09 |
| MM | Myanmar | ipek baş sargısı | orchid purple | SK09 |
| TH | Tayland | ipek kuşak ve orkide | tangerine orange | SK09 |
| MY | Malezya | songket altın dokuma başlık | lagoon teal | SK10 |
| ID | Endonezya | batik desenli başlık | leaf green | SK10 |
| PH | Filipinler | geniş hasır salakot | sky and sand | SK10 |
| VN | Vietnam | koni hasır şapka | golden yellow | SK10 |
| CN | Çin | ipek düğüm kuşağı | lacquer red | SK11 |
| KR | Güney Kore | çok renkli şerit atkı ve kurdele | pastel pink-blue | SK11 |
| JP | Japonya | bohça bezi atkı, kiraz çiçeği | cherry blossom pink | SK11 |
| RU | Rusya | işlemeli başlık, mavi-beyaz desen | snow blue | SK11 |
| CA | Kanada | kürklü şapka, kareli atkı | cream and red | SK12 |
| US | ABD | kovboy şapkası, bandana | desert orange | SK12 |
| MX | Meksika | sombrero, kâğıt süs | magenta pink and teal | SK12 |
| CO | Kolombiya | desenli hasır şapka | emerald green | SK12 |
| PE | Peru | kulaklı örgü kep | terracotta orange | SK13 |
| BR | Brezilya | tropik çiçek tacı | rainforest green | SK13 |
| AR | Arjantin | bere ve boyun bezi | copper gold | SK13 |
| GENEL | Klasik oyun | aksesuarsız genel hayalet | the exact soft lilac-purple of the attached generic ghosts | SK13 |
