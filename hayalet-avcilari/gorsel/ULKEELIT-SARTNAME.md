# Hayalet Avcıları: ülkeye özel elit hayaletler (küçük boss'lar; EL01–EL26)

Hazırlandı: 2 Aralık 2026 (KAR2). Kullanıcının isteği: Dünya Turu'ndaki her ülkenin küçük boss'ları (elit hayaletler) o ülkeye has olsun.

## Kapsam

- Sekiz elit tür (`www/elit-hayalet.js`, `ELIT_TUR`): kalkanlı, ışınlanan, bölünen, çağıran, atılgan, aynalı, gölge, şifacı.
  Her ülke için sekiz resim: `elit-<tür>-<kod küçük>.webp` (51 ülke × 8 = 408 resim, uzun kenar 192 px).
- Dünya Turu'nda o ülkenin resmi listede varsa o seçilir, yoksa genel `elit-<tür>`; klasik oyun değişmez. Totem (`elit-totem`),
  bölünenin küçüğü (`elit-bolunen-mini`), kalkan ve işaret bindirmeleri (`elit-kalkan`, `elit-isaret`) genel kalır.
- Her elit, o ülkenin KAR1 hayaletinin gövde tonunu ve aksesuar ailesini taşır (`gorsel/ULKEKARAKTER-SARTNAME.md`), ama sıradan hayaletten
  belirgin biçimde iri, tehditkâr ve farklıdır; yeteneği bakınca anlaşılır; altın defne halesi (mevcut elitlerdeki gibi) her elitte vardır.

## Yetenek görünümleri

- **Kalkanlı** (`kalkanli`): a big, sturdy ghost in the body tone with fierce slanted eyes, wearing a rounded armour cap and a chest plate crafted from the materials and patterns of the accessory family, and holding a big rounded shield-plate in front of its body covered with the same woven or embroidered pattern (pattern only: no emblem, no letters, no flag)..
- **Işınlanan** (`isinlanan`): a big ghost in the body tone, half dissolving into a swirl of bright sparkles and glittering light dust at its hem and shoulders, with four-pointed star glints around it and a mischievous grin, plus the accessory..
- **Bölünen** (`bolunen`): a big ghost in the body tone whose body has a bright glowing jagged zigzag CRACK down the middle (as if it is about to burst into two), two slightly different halves, a startled-angry face, plus the accessory..
- **Çağıran** (`cagiran`): a big hooded ghost in the body tone holding a tall carved wooden staff topped with a small totem made from the accessory family motifs (woven, beaded or plant forms, no religious symbol, no human face), with a green-glowing swirl of summoning light around the staff..
- **Atılgan** (`atilgan`): a big ghost in the body tone leaning hard forward as if about to dash, with two curved horns, a furious face, bold motion speed-lines and puffs of dust behind it, plus the accessory worn on the head or neck..
- **Aynalı** (`ayna`): a big ghost with a glossy polished MIRROR-LIKE body: silvery chrome surface strongly tinted with the body tone, bright white reflections and streaks of light, a calm smug face, plus the accessory..
- **Gölge** (`golge`): a big ghost whose body is very dark (deep charcoal and the body tone only as a faint rim glow), wrapped in swirling dark smoke and wisps, with glowing eyes in the body tone, plus the accessory in muted colours..
- **Şifacı** (`sifaci`): a big kind-faced ghost in a soft body tone mixed with fresh green, a glowing GREEN healing light around it and a green clover glow on the chest, little floating hearts or green sparkles, plus the accessory..

## Kurallar

- Bayrak, yazı, dinî simge ve yapı, gerçek silah, insan yüzü, klişe ya da küçümseyen öğe yok. Aksesuarlar yalnız giyim, dokuma, bitki ve
  zanaat öğeleridir; kalkan yalnız desenli bir zırh levhasıdır (amblem, yazı ya da bayrak yok); asa ve totem yalnız dokuma, boncuk ve bitki motifidir.
- Renkler bayrak düzeninden değil doğadan ve zanaattan gelir (KAR1 ile aynı gövde tonu).
- Pafta 1536 × 1024, saydam arka plan; 4 sütun × 4 satır (hücre 384 × 256). Her ülke 2 satır × 4 sütun, sıra `ELIT_TUR` sırası:
  üst satır kalkanlı, ışınlanan, bölünen, çağıran; alt satır atılgan, aynalı, gölge, şifacı. Bir pafta 2 ülke; 51 ülke 26 paftadır,
  EL26 tek ülkelidir (yalnız üst iki satır).
- Her elit tek parça, hücresinin ortasında, her kenarda en az 20 px boşluk; öğeler birbirine değmez.

## Ülke tablosu

| Kod | Ülke | Aksesuar ailesi | Gövde tonu | Pafta |
|---|---|---|---|---|
| TR | Türkiye | tepede lale ve dokuma kuşak; çini turkuazı | soft turquoise-blue | EL01 |
| UA | Ukrayna | çiçek tacı ve işlemeli şerit | warm cream | EL01 |
| PL | Polonya | Krakowiak şapkası, çiçekli kurdeleler | sky blue | EL02 |
| DE | Almanya | tüylü dağ şapkası ve askı | light sand beige | EL02 |
| GB | Birleşik Krallık | ekose atkı ve ponponlu bere | moss green | EL03 |
| FR | Fransa | bere ve lavanta | lavender purple | EL03 |
| IT | İtalya | karnaval şapkası, altın şerit | warm teal | EL04 |
| ES | İspanya | karanfil tokası ve fırfır | coral red | EL04 |
| MA | Fas | sivri kapüşon, zellij mozaik süsü | deep tile blue | EL05 |
| DZ | Cezayir | işlemeli kadife kep | dusty sand | EL05 |
| CI | Fildişi Sahili | baskılı baş bağı | sunny orange | EL06 |
| GH | Gana | kente dokuma atkı | golden yellow | EL06 |
| NG | Nijerya | katlı şapka, nakışlı yaka | coral and teal | EL07 |
| CD | Kongo DC | rafya kumaş geometrik desen | earthy brown | EL07 |
| AO | Angola | geometrik baş bağı | ocean teal | EL08 |
| ZA | Güney Afrika | boncuk işi geometrik yaka | bright cobalt blue | EL08 |
| MZ | Mozambik | capulana baş bağı | sea green | EL09 |
| MG | Madagaskar | hasır şapka, kızıl toprak | red-clay terracotta | EL09 |
| TZ | Tanzanya | kanga baş bağı | violet purple | EL10 |
| UG | Uganda | omuz şalı ve pileli kuşak | rose pink | EL10 |
| KE | Kenya | boncuk yaka ve alın bandı | savanna red | EL11 |
| ET | Etiyopya | yeşil-altın bordürlü dokuma şal | warm coffee brown | EL11 |
| SD | Sudan | pamuk omuz örtüsü | pale desert cream | EL12 |
| EG | Mısır | çizgili başlık, lotus rozet | nile turquoise | EL12 |
| YE | Yemen | dokuma kuşak ve yün kep | honey brown | EL13 |
| SA | Suudi Arabistan | hurma lifi şapka, sadu kuşak | sandy gold | EL13 |
| PS | Filistin | çapraz dikiş işleme, zeytin dalı | olive green | EL14 |
| IQ | Irak | kamış şapka, dokuma atkı | date-palm gold | EL14 |
| IR | İran | kilim desenli kep | turquoise | EL15 |
| UZ | Özbekistan | ikat şal ve nakışlı kep | azure blue | EL15 |
| AF | Afganistan | aynalı işleme yaka ve kep | ruby red | EL16 |
| PK | Pakistan | ajrak şalı, boyalı çiçek | marigold yellow | EL16 |
| IN | Hindistan | altın kenarlı ipek şal | blossom pink | EL17 |
| BD | Bangladeş | kantha dikişli atkı, nilüfer | river green-blue | EL17 |
| MM | Myanmar | ipek baş sargısı | orchid purple | EL18 |
| TH | Tayland | ipek kuşak ve orkide | tangerine orange | EL18 |
| MY | Malezya | songket altın dokuma başlık | lagoon teal | EL19 |
| ID | Endonezya | batik desenli başlık | leaf green | EL19 |
| PH | Filipinler | geniş hasır salakot | sky and sand | EL20 |
| VN | Vietnam | koni hasır şapka | golden yellow | EL20 |
| CN | Çin | ipek düğüm kuşağı | lacquer red | EL21 |
| KR | Güney Kore | çok renkli şerit atkı ve kurdele | pastel pink-blue | EL21 |
| JP | Japonya | bohça bezi atkı, kiraz çiçeği | cherry blossom pink | EL22 |
| RU | Rusya | işlemeli başlık, mavi-beyaz desen | snow blue | EL22 |
| CA | Kanada | kürklü şapka, kareli atkı | cream and red | EL23 |
| US | ABD | kovboy şapkası, bandana | desert orange | EL23 |
| MX | Meksika | sombrero, kâğıt süs | magenta pink and teal | EL24 |
| CO | Kolombiya | desenli hasır şapka | emerald green | EL24 |
| PE | Peru | kulaklı örgü kep | terracotta orange | EL25 |
| BR | Brezilya | tropik çiçek tacı | rainforest green | EL25 |
| AR | Arjantin | bere ve boyun bezi | copper gold | EL26 |
