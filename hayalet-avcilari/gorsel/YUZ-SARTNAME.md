# Hayalet Avcıları: hayalet yüz ifadeleri (YZ01–YZ13)

Hazırlandı: 2 Aralık 2026 (YUZ1). Kullanıcının isteği: *"Hayaletlerin yüzleri böyle donuk olmasın, daha hareketli olsun hayaletler."*
İki katman: (A) kodla canlılık (yöne dönme, ez-uzat, eğilme, vurulma tepkisi, atıcıda ateş öncesi şişme, sallanma, etek izi: `www/hayalet-yuz.js`);
(B) bu paftalar: şekil 0 (temel) hayaletlerin iki yüz karesi.

## Kapsam

- Her satır (51 ülke + klasik) × {normal, mini, atıcı} × {kırpma, acı} = 52 × 6 = **312 resim**. Anahtarlar: klasikte `hayalet-<tür>-kirp` / `-aci`,
  Dünya Turu'nda `hayalet-<tür>-<kod küçük>-kirp` / `-aci` (ASCII: "kırp" → kirp, "acı" → aci). Şekil 1-2 (s1/s2) hayaletlerde ifade karesi yok.
- **Kırpma:** gözler kapalı (kısa yay çizgisi), ağız ve kaşlar aynı. Oyunda her hayalette 2,5-6 sn'de bir 120 ms (kimlikten tohumlu, belirlenimli).
- **Acı:** gözler kocaman yuvarlak, ağız geniş yuvarlak "O", varsa kaşlar şaşkın yukarı kalkık. Vurulunca 250 ms.
- Gövde, renk, aksesuar, boyut ve konum örnek resimle BİREBİR aynıdır (resim kodla örneğin yerine geçer: ek drawImage yok); yalnız yüz değişir.
  Örnek = oyunda görünen resim (klasik atıcıda kare animasyonunun 1. karesi `an-atici-saldiri-1`).
- Ülke resimleri tembel yüklenir (`gorsel.js _ULKE_TEMBEL`); uzun kenar 160 px.

## Kurallar

- Bayrak, yazı, dinî simge ve yapı, silah, insan yüzü yok; örnekteki aksesuar aynen kalır (yeni öğe eklenmez; gözyaşı, ter, yıldız, kıvılcım yok).
- Pafta 1536 × 1024, saydam; **6 sütun × 4 satır** (hücre 256 × 256). Her satır bir ülke (ya da klasik); sütunlar: normal-kırpma, normal-acı, mini-kırpma, mini-acı,
  atıcı-kırpma, atıcı-acı. 13 pafta × 4 satır = 52 satır = 51 ülke + klasik (YZ13 son satırı klasik). Üç tür aynı yükseklikte çizilir (mini'nin oyundaki küçüklüğü kodla).
- Her resim tek parça, hücresinin ortasında, her kenarda en az 20 px boşluk, öğeler birbirine değmez.

## Ülke tablosu

| Kod | Ülke | Aksesuar ailesi | Gövde tonu | Pafta |
|---|---|---|---|---|
| TR | Türkiye | tepede lale ve dokuma kuşak; çini turkuazı | soft turquoise-blue | YZ01 |
| UA | Ukrayna | çiçek tacı ve işlemeli şerit | warm cream | YZ01 |
| PL | Polonya | Krakowiak şapkası, çiçekli kurdeleler | sky blue | YZ01 |
| DE | Almanya | tüylü dağ şapkası ve askı | light sand beige | YZ01 |
| GB | Birleşik Krallık | ekose atkı ve ponponlu bere | moss green | YZ02 |
| FR | Fransa | bere ve lavanta | lavender purple | YZ02 |
| IT | İtalya | karnaval şapkası, altın şerit | warm teal | YZ02 |
| ES | İspanya | karanfil tokası ve fırfır | coral red | YZ02 |
| MA | Fas | sivri kapüşon, zellij mozaik süsü | deep tile blue | YZ03 |
| DZ | Cezayir | işlemeli kadife kep | dusty sand | YZ03 |
| CI | Fildişi Sahili | baskılı baş bağı | sunny orange | YZ03 |
| GH | Gana | kente dokuma atkı | golden yellow | YZ03 |
| NG | Nijerya | katlı şapka, nakışlı yaka | coral and teal | YZ04 |
| CD | Kongo DC | rafya kumaş geometrik desen | earthy brown | YZ04 |
| AO | Angola | geometrik baş bağı | ocean teal | YZ04 |
| ZA | Güney Afrika | boncuk işi geometrik yaka | bright cobalt blue | YZ04 |
| MZ | Mozambik | capulana baş bağı | sea green | YZ05 |
| MG | Madagaskar | hasır şapka, kızıl toprak | red-clay terracotta | YZ05 |
| TZ | Tanzanya | kanga baş bağı | violet purple | YZ05 |
| UG | Uganda | omuz şalı ve pileli kuşak | rose pink | YZ05 |
| KE | Kenya | boncuk yaka ve alın bandı | savanna red | YZ06 |
| ET | Etiyopya | yeşil-altın bordürlü dokuma şal | warm coffee brown | YZ06 |
| SD | Sudan | pamuk omuz örtüsü | pale desert cream | YZ06 |
| EG | Mısır | çizgili başlık, lotus rozet | nile turquoise | YZ06 |
| YE | Yemen | dokuma kuşak ve yün kep | honey brown | YZ07 |
| SA | Suudi Arabistan | hurma lifi şapka, sadu kuşak | sandy gold | YZ07 |
| PS | Filistin | çapraz dikiş işleme, zeytin dalı | olive green | YZ07 |
| IQ | Irak | kamış şapka, dokuma atkı | date-palm gold | YZ07 |
| IR | İran | kilim desenli kep | turquoise | YZ08 |
| UZ | Özbekistan | ikat şal ve nakışlı kep | azure blue | YZ08 |
| AF | Afganistan | aynalı işleme yaka ve kep | ruby red | YZ08 |
| PK | Pakistan | ajrak şalı, boyalı çiçek | marigold yellow | YZ08 |
| IN | Hindistan | altın kenarlı ipek şal | blossom pink | YZ09 |
| BD | Bangladeş | kantha dikişli atkı, nilüfer | river green-blue | YZ09 |
| MM | Myanmar | ipek baş sargısı | orchid purple | YZ09 |
| TH | Tayland | ipek kuşak ve orkide | tangerine orange | YZ09 |
| MY | Malezya | songket altın dokuma başlık | lagoon teal | YZ10 |
| ID | Endonezya | batik desenli başlık | leaf green | YZ10 |
| PH | Filipinler | geniş hasır salakot | sky and sand | YZ10 |
| VN | Vietnam | koni hasır şapka | golden yellow | YZ10 |
| CN | Çin | ipek düğüm kuşağı | lacquer red | YZ11 |
| KR | Güney Kore | çok renkli şerit atkı ve kurdele | pastel pink-blue | YZ11 |
| JP | Japonya | bohça bezi atkı, kiraz çiçeği | cherry blossom pink | YZ11 |
| RU | Rusya | işlemeli başlık, mavi-beyaz desen | snow blue | YZ11 |
| CA | Kanada | kürklü şapka, kareli atkı | cream and red | YZ12 |
| US | ABD | kovboy şapkası, bandana | desert orange | YZ12 |
| MX | Meksika | sombrero, kâğıt süs | magenta pink and teal | YZ12 |
| CO | Kolombiya | desenli hasır şapka | emerald green | YZ12 |
| PE | Peru | kulaklı örgü kep | terracotta orange | YZ13 |
| BR | Brezilya | tropik çiçek tacı | rainforest green | YZ13 |
| AR | Arjantin | bere ve boyun bezi | copper gold | YZ13 |
| GENEL | Klasik oyun | aksesuarsız genel hayalet | the exact soft lilac-purple of the attached generic ghosts | YZ13 |
