# Hayalet Avcıları: ülkeye özel hareketli donatılar şartnamesi (DON3)

Hazırlandı: 2 Aralık 2026. Kullanıcının isteği: *"Ülkelere özgü hareketli harita donatılarını artıralım."*

İlgili dosyalar: istemler `gorsel/CHATGPT-ISTEMI-DONATI.md` (bu dosyanın tablosundan `araclar/donati_veri.py` ile üretilir), ham paftalar
`gorsel/hamdonati/DN01…DN17.png`, kesici `araclar/gorsel_kes.py` (`DONATI_PAFTALAR`), kesilmiş resimler
`www/gorsel/donati-<kod küçük>-<1..3>-govde.webp` ve `-parca.webp`, oyun kodu `www/ulke-canli-donati.js` (yerleşim, hareket, çizim) ve
`www/ulke-canli-donati-veri.js` (bu tablonun oyun karşılığı), sınama `test/don3.test.mjs`.

## 1. Kararlar

1. **51 ülke × 3 donatı = 153 donatı, 306 resim** (her donatı 1 sabit gövde + 1 hareketli parça), 17 pafta (DN01–DN17, paftada 3 ülke).
2. **Görsel ChatGPT'den, hareket koddan.** Gövde sabit durur; parça mafsal noktasında kodla döner, sallanır, yüzer, yükselir ya da düşer.
   Yedi hareket türü: **döner** (don), **sarkaç** (sal), **rüzgârda eğilir** (yal), **suda yüzer** (bob), **yükselip solar** (yuk),
   **düşüp solar** (dus), **gidip gelir** (kay). Hareket türü tablodadır; parçanın mafsalı türle belirlidir (aşağıda §3).
3. **Yalnız görsel.** Donatı çarpışmaz, hayalet doğurmaz, ağ alanı yoktur. Yer bölüm + ülke tohumundan gelir (her cihazda aynı), hareketin
   fazı da tohumludur. Her bölgede ülkenin üç donatısından 2-4 adet durur; yürüme koridoru, köprü ağzı, yuva, ev, sandık, göl, duvar, süs ve
   çizilen kutularla çakışmaz. Resim yüklenmemişse donatı hiç çizilmez (kod yedeği yok). Az hareket ayarında hareket durur.
4. **İçerik kuralı (kullanıcı kararı gereği):** insan, bayrak, yazı, logo, dinî ya da kutsal yapı, silah YOK; klişe ya da küçümseyen öğe YOK.
   Bu yüzden tapınak, cami, kilise, pagoda, dua çarkı, çan kulesi çanı, kutsal hayvan/çiçek (lotus, inek), totem, ölü günü süsü, kayıkçı
   (gondolcu), sepetçi gibi insanlar listede yoktur. Tekne ve salıncak boştur. Tabela ve halı yazısız ve desenlidir.
5. **Çakışmama:** ülkenin mevcut canlı süsü (ENGEL_CANLI) tekrarlanmaz: TR (balon), PL (ejder alevi), DE (guguk), ES (pervane (yel değirmeni)), MA (fener), AO (şelale), UG (şelale), KE (flamingo), CA (yaprak), JP (yaprak), PK (yaprak), MX (papel picado), BR (teleferik), AF (uçurtma), MY (ışık), VN (fener), CN (ejder dansı), RU (duman).
   Hayvanlar ayrı sistemdir (`www/hayvanlar.js`); donatılarda hayvan çizilmez.
6. **Boy:** gövde + parçanın (dinlenme konumunda, mafsal noktasına oturmuş) birleşik oyun yüksekliği S 62, M 82, L 106, X 130 px (avcı 70 px).
   Resim bunun 3 katı çözünürlükte kesilir (3× ekranda net); parça gövdeyle aynı ölçek oranıyla kesilir. Damla resmi oyunda yarı boyuna indirilir.

## 2. Ülke → 3 donatı

| Kod | Ülke | Donatı | Hareket | Boy | Gövde + parça | Gerekçe | Pafta |
|---|---|---|---|---|---|---|---|
| TR | Türkiye | 1. Su değirmeni | don (döner) | L | a small old stone-and-timber watermill house on a stream bank, its side wall has an empty wooden axle stub → a wooden water wheel with eight paddles, seen face-on | Anadolu dere değirmeni; balon zaten var | DN01 |
| TR | Türkiye | 2. Köy çeşmesi | dus (düşüp solar) | S | a stone village street fountain with a small spout and a little basin, no inscription → one single blue water droplet (teardrop shape) with a tiny highlight | sokak çeşmesi, dinî yapı değil | DN01 |
| TR | Türkiye | 3. Çaydanlık | yuk (yükselip solar) | S | a two-tier Turkish teapot on a small stone and iron stove, spout open → a soft white puff of steam | demlik ve buhar, çay kültürü | DN01 |
| UA | Ukrayna | 1. Çıkrıklı kuyu | eks (kendi ekseni etrafında döner (Blender kareleri)) | M | a small wooden roofed well with an empty axle bracket under the roof → a wooden rope drum with a coil of rope and a little crank handle, seen face-on | köy kuyusu makarası | DN01 |
| UA | Ukrayna | 2. Ayçiçeği | yal (rüzgârda eğilir) | M | a small wooden plank fence segment with a mound of soil and green leaves at its foot → one tall sunflower on a leafy green stem, base of the stem at the bottom of the picture | ülkenin tarla bitkisi | DN01 |
| UA | Ukrayna | 3. Asılı çömlekler | sal (sarkaç gibi sallanır) | M | a woven wattle fence with a short wooden crossbar holding a small iron hook → three clay jugs hanging in a row from a short rope bar, symmetric left to right | çit kazığında kil çömlek | DN01 |
| PL | Polonya | 1. Kömür ocağı | yuk (yükselip solar) | M | a round earthen charcoal kiln mound in a forest clearing with an open chimney hole on top → a soft grey puff of smoke | orman kömür ocağı | DN01 |
| PL | Polonya | 2. Tuz madeni çıkrığı | don (döner) | M | a wooden A-frame headframe over a small shaft mouth, an empty axle bracket at the top → a big wooden winch wheel with rope grooves, seen face-on | tuz madeni sarma çarkı | DN01 |
| PL | Polonya | 3. Mantar dizisi | sal (sarkaç gibi sallanır) | M | a wooden drying rack with a crossbar and a small iron hook, ferns at its foot → long strings of dried mushrooms and herb bundles hanging from a cord, symmetric left to right | orman mantarı kurutma | DN01 |
| DE | Almanya | 1. Oluk çarkı | don (döner) | S | a Black Forest wooden water flume trough on stone legs with an empty axle stub in its side → a small wooden paddle wheel, seen face-on | Kara Orman su oluğu | DN02 |
| DE | Almanya | 2. Maden vagonu | kay (gidip gelir) | R | a long straight railway track seen exactly from the side (horizontal rail, sleeper ends below it) with a wooden buffer stop at both ends → a small wooden ore cart on four wheels, filled with grey stones, side view | maden raylı vagon | DN02 |
| DE | Almanya | 3. Asma tabela | sal (sarkaç gibi sallanır) | M | a curly wrought-iron bracket mounted on a wooden post with a hook at the end of the arm → a plain blank wooden hanging sign with two short chains, symmetric left to right, NO writing | yarı ahşap ev tabelası, yazısız | DN02 |
| GB | Birleşik Krallık | 1. Kanal teknesi | bob (suda yüzer ve sallanır) | M | a small canal-side water patch (an oval of calm green water) with stone edge, mooring posts and reeds → a narrowboat in red and green with a little chimney, side view, floating (no people) | dar kanal teknesi | DN02 |
| GB | Birleşik Krallık | 2. Rüzgâr ölçer | eks (kendi ekseni etrafında döner (Blender kareleri)) | M | a white weather-station mast with a small cabin box at its foot and an empty axle at the top → a cup anemometer: three small cups on three arms, seen from the front and slightly above | hava istasyonu | DN02 |
| GB | Birleşik Krallık | 3. Çiçek sepeti | sal (sarkaç gibi sallanır) | M | a black cast-iron lamp post with a curved bracket arm and a hook → a round hanging flower basket full of pink and white flowers, symmetric left to right | asma çiçek sepeti | DN02 |
| FR | Fransa | 1. Yel değirmeni | don (döner) | X | a small stone windmill tower with a round cap roof, an empty axle at the front of the cap → four wooden windmill sails (lattice blades) in a cross, seen face-on | moulin, Fransız kırı | DN02 |
| FR | Fransa | 2. Bahçe çeşmesi | dus (düşüp solar) | M | a garden fountain: stone pedestal with a spout and a round basin → one single blue water droplet (teardrop shape) with a tiny highlight | bahçe çeşmesi | DN02 |
| FR | Fransa | 3. Ekmek fırını | yuk (yükselip solar) | M | a little stone bread oven house with a small chimney, a warm glowing oven mouth → a soft white puff of steam | taş fırın buharı | DN02 |
| IT | İtalya | 1. Kanal kayığı | bob (suda yüzer ve sallanır) | S | a small oval patch of calm canal water with a stone edge and two striped wooden mooring poles → a small empty wooden rowing boat with two oars resting inside, floating | Venedik tipi kayık | DN03 |
| IT | İtalya | 2. Çamaşır ipi | sal (sarkaç gibi sallanır) | M | a rustic ochre wall corner with a rope line holding a pulley and a hook, wooden shutters → a rope with a few plain coloured cloths and towels hung to dry, symmetric left to right, no patterns of flags | sokak çamaşır ipi | DN03 |
| IT | İtalya | 3. Meydan çeşmesi | dus (düşüp solar) | M | a stone piazza fountain with a carved bowl, a spout and a round basin, no figures, no inscription → one single blue water droplet (teardrop shape) with a tiny highlight | meydan çeşmesi | DN03 |
| ES | İspanya | 1. Asma saksı | sal (sarkaç gibi sallanır) | M | a whitewashed patio wall with blue shutters and an iron bracket with a hook → a hanging terracotta pot full of red geraniums on three chains, symmetric left to right | avlu duvarı saksısı | DN03 |
| ES | İspanya | 2. Liman teknesi | bob (suda yüzer ve sallanır) | M | a small oval patch of calm harbour water with a stone quay edge, a bollard and a coil of rope → a small blue-and-white wooden fishing boat with a short mast, floating (no people) | balıkçı teknesi | DN03 |
| ES | İspanya | 3. Hurma ağacı | yal (rüzgârda eğilir) | L | a terracotta-coloured stone planter in the sand with some small stones → a tall date palm tree with a feathery crown, trunk base at the bottom of the picture | Akdeniz palmiyesi | DN03 |
| MA | Fas | 1. Kova kuyusu | sal (sarkaç gibi sallanır) | M | a clay-and-stone desert well with a wooden frame and a rope hook on top → a hanging leather water bucket on a short rope, symmetric left to right | çöl kuyusu kovası | DN03 |
| MA | Fas | 2. Çömlek çarkı | eks (kendi ekseni etrafında döner (Blender kareleri)) | S | a low wooden potter stand with a stone base and an empty round axle pin on top → a round potter wheel disc with a half-shaped clay pot on top, seen from slightly above | çömlekçi çarkı | DN03 |
| MA | Fas | 3. Asılı halı | sal (sarkaç gibi sallanır) | M | a clay wall with a wooden beam and two hooks → a woven rug with geometric patterns hanging to dry, symmetric left to right, no writing | asılı kilim, geometrik desen | DN03 |
| DZ | Cezayir | 1. Vaha çarkı | don (döner) | M | a small clay irrigation channel with a wooden frame post and an empty axle bracket → a wooden paddle wheel with a ring of small clay pots, seen face-on | vaha su çarkı | DN04 |
| DZ | Cezayir | 2. Su testisi | sal (sarkaç gibi sallanır) | M | a wooden tripod of three poles tied at the top with a hook → a clay water jar in a rope net hanging on a rope, symmetric left to right | çöl testisi | DN04 |
| DZ | Cezayir | 3. Kaynak damlası | dus (düşüp solar) | S | a rock spring: a small rock overhang with a tiny stone basin underneath, green moss → one single blue water droplet (teardrop shape) with a tiny highlight | vaha kaynağı | DN04 |
| CI | Fildişi Sahili | 1. Lagün pirogu | bob (suda yüzer ve sallanır) | M | a small oval patch of calm lagoon water with wooden mooring stakes and reeds → a slim wooden dugout canoe with a small paddle inside, floating (no people) | lagün kano | DN04 |
| CI | Fildişi Sahili | 2. Kakao meyvesi | sal (sarkaç gibi sallanır) | M | a cacao tree trunk with a thick branch stub holding a hook → two big ribbed yellow-orange cacao pods hanging on short stalks, symmetric left to right | kakao bahçesi | DN04 |
| CI | Fildişi Sahili | 3. Hindistan cevizi | yal (rüzgârda eğilir) | L | a sandy mound with a few small stones and sea grass → a coconut palm with a leaning trunk and a crown of long fronds with some coconuts, trunk base at the bottom | kıyı palmiyesi | DN04 |
| GH | Gana | 1. Dokuma mekiği | kay (gidip gelir) | S | a wooden strip-weaving loom frame with colourful woven strip under the beam and a straight wooden track → a small wooden thread bobbin (shuttle) with coloured yarn, side view | kente dokuma tezgâhı | DN04 |
| GH | Gana | 2. Palm yağı ocağı | yuk (yükselip solar) | M | a clay cooking stove with a big round pot and a small chimney vent → a soft white puff of steam | yağ kazanı buharı | DN04 |
| GH | Gana | 3. Kabak çıngırak | sal (sarkaç gibi sallanır) | S | a bamboo pole with a crossbar and a hook beside a mud-brick wall corner → a string of dried gourds and seed pods, a rustic wind chime, symmetric left to right | kabak rüzgâr çanı | DN04 |
| NG | Nijerya | 1. Soğutma küpü | dus (düşüp solar) | S | a large unglazed clay water cooling pot on a stand, a wet dark patch on its belly, a small spout at the bottom → one single blue water droplet (teardrop shape) with a tiny highlight | kil testi soğutucu | DN05 |
| NG | Nijerya | 2. Pamuk bitkisi | yal (rüzgârda eğilir) | M | a clay planter ring with brown soil and some dry leaves → a cotton plant with green leaves and open white cotton bolls, base of the stem at the bottom | pamuk tarlası | DN05 |
| NG | Nijerya | 3. Eğirme çıkrığı | don (döner) | M | a simple wooden spinning stand with an empty axle pin and a basket of cotton wool beside it → a big wooden spoked spinning wheel with a rope band, seen face-on | pamuk çıkrığı | DN05 |
| CD | Kongo DC | 1. Rafya palmiyesi | yal (rüzgârda eğilir) | L | a muddy bank mound with a few stones and ferns → a raffia palm with huge arching fronds, base of the stem at the bottom | yağmur ormanı palmiyesi | DN05 |
| CD | Kongo DC | 2. Balık tütsüleme | yuk (yükselip solar) | M | a wooden smoking rack with fish-shaped slats over a small clay fire pit, a thatched cover → a soft grey puff of smoke | nehir balığı tütsüsü | DN05 |
| CD | Kongo DC | 3. Sarmaşıklar | sal (sarkaç gibi sallanır) | L | a thick rain-forest tree trunk with a heavy branch stub → a bunch of long hanging liana vines with leaves, symmetric left to right | sarkan sarmaşık | DN05 |
| AO | Angola | 1. Balıkçı teknesi | bob (suda yüzer ve sallanır) | M | a small oval patch of calm bay water with a wooden jetty post and a rope → a small blue wooden fishing boat with a sail pole, floating (no people) | Atlantik kıyısı | DN05 |
| AO | Angola | 2. Yel pompası | don (döner) | L | a tall steel-lattice windpump tower with a small water tank at its foot and an empty axle at the top → a multi-blade metal windpump rotor wheel, seen face-on | çiftlik yel pompası | DN05 |
| AO | Angola | 3. Deniz kabuğu çanı | sal (sarkaç gibi sallanır) | S | a driftwood pole with a crossbar and a hook, some sand and starfish at its foot → a string of seashells, a wind chime, symmetric left to right | deniz kabuğu çanı | DN05 |
| ZA | Güney Afrika | 1. Maden tekerleği | don (döner) | X | a tall steel lattice mine headframe tower with a small shed, an empty axle at the top → a big steel pulley sheave wheel with spokes, seen face-on | altın madeni sarma kulesi | DN06 |
| ZA | Güney Afrika | 2. Karoo yel pompası | don (döner) | L | a tall wooden-and-steel windmill pump tower with a round water reservoir at its foot → a multi-blade metal windpump rotor wheel, seen face-on | Karoo çiftlik pompası | DN06 |
| ZA | Güney Afrika | 3. Izgara dumanı | yuk (yükselip solar) | S | a round stone barbecue grill pit with a grate and glowing coals, no food → a soft grey puff of smoke | braai ızgarası | DN06 |
| MZ | Mozambik | 1. Ağ çerçevesi | sal (sarkaç gibi sallanır) | M | two wooden poles with a crossbar on a sandy shore with driftwood, an iron hook at the crossbar → a fishing net with floats drying and swaying, symmetric left to right | balık ağı kurutma | DN06 |
| MZ | Mozambik | 2. Sahil sandalı | bob (suda yüzer ve sallanır) | S | a small oval patch of turquoise shallow water with palm-wood mooring stakes → a small wooden sailing dhow canoe with a triangular sail, floating (no people) | Hint Okyanusu sandalı | DN06 |
| MZ | Mozambik | 3. Kaju ağacı | yal (rüzgârda eğilir) | L | a sandy red-earth mound with some small stones → a cashew tree with a round crown and a few yellow-red cashew apples, trunk base at the bottom | kaju bahçesi | DN06 |
| MG | Madagaskar | 1. Gezgin palmiyesi | yal (rüzgârda eğilir) | L | a red-earth mound with small stones and green ferns → a traveller palm: a big flat fan of long banana-like leaves on a short trunk, base at the bottom | ravenala | DN06 |
| MG | Madagaskar | 2. Denge kanolu | bob (suda yüzer ve sallanır) | M | a small oval patch of calm water with reeds and a wooden pole → a slim wooden outrigger canoe with a small sail, floating (no people) | yan şamandıralı piroga | DN06 |
| MG | Madagaskar | 3. Rafya sepetleri | sal (sarkaç gibi sallanır) | M | a thatched wooden pole stand with a crossbar and a hook, red soil at its foot → three woven raffia baskets of different sizes hanging from a rope, symmetric left to right | rafya dokuma | DN06 |
| TZ | Tanzanya | 1. Sisal çıkrığı | don (döner) | M | a wooden frame stand with an empty axle pin next to a bundle of sisal fibre → a wooden rope-twisting wheel with spokes, seen face-on | sisal ip yapımı | DN07 |
| TZ | Tanzanya | 2. Zanzibar dau | bob (suda yüzer ve sallanır) | M | a small oval patch of turquoise water with a coral-stone edge and a mooring post → a wooden dhow with a big triangular lateen sail, floating (no people) | dau yelkenlisi | DN07 |
| TZ | Tanzanya | 3. Kütük arı kovanı | sal (sarkaç gibi sallanır) | M | a big acacia tree trunk with a strong branch stub holding a hook → a hollow log beehive hanging horizontally from two ropes, symmetric left to right | asılı kütük kovan | DN07 |
| UG | Uganda | 1. Papirüs kayığı | bob (suda yüzer ve sallanır) | S | a small oval patch of calm lake water with papyrus reeds and a wooden post → a small boat made of papyrus reed bundles, floating (no people) | Victoria Gölü kamış kayığı | DN07 |
| UG | Uganda | 2. Muz bitkisi | yal (rüzgârda eğilir) | L | a red-earth mound with a little mulch and small stones → a banana plant with huge green leaves and a hanging bunch of green bananas, base at the bottom | muz bahçesi | DN07 |
| UG | Uganda | 3. Nehir çarkı | don (döner) | M | a small wooden stream channel with stone sides and an empty axle stub → a wooden water wheel with paddles, seen face-on | dere su çarkı | DN07 |
| KE | Kenya | 1. Kamp ateşi | yuk (yükselip solar) | S | a ring of stones around a small wood fire with a clay pot, flames and glowing coals → a soft grey puff of smoke | savan kamp ateşi | DN07 |
| KE | Kenya | 2. Semafor kolu | sal (sarkaç gibi sallanır) | M | an old railway signal post made of wood and iron with a pivot pin and a small station hut → a red-and-white railway semaphore arm board, symmetric around its centre | eski tren istasyonu | DN07 |
| KE | Kenya | 3. Lamu kayığı | bob (suda yüzer ve sallanır) | M | a small oval patch of turquoise water with a coral-stone edge and a mooring post → a small wooden sailing boat with a patched sail, floating (no people) | kıyı yelkenlisi | DN07 |
| ET | Etiyopya | 1. Kahve cezvesi | yuk (yükselip solar) | S | a small charcoal brazier on a grass mat with a round black clay coffee pot (jebena) with a long neck → a soft white puff of steam | jebena kahve | DN08 |
| ET | Etiyopya | 2. Kuyu makarası | don (döner) | M | a stone-ringed highland well with a wooden frame and an empty axle bracket → a small wooden rope pulley wheel with a rope groove, seen face-on | dağ kuyusu | DN08 |
| ET | Etiyopya | 3. Asılı sepet | sal (sarkaç gibi sallanır) | M | a round thatched hut wall corner with a wooden beam and a hook → a colourful round woven basket with a lid hanging on a cord, symmetric left to right | dokuma sepet | DN08 |
| SD | Sudan | 1. Nil yelkenlisi | bob (suda yüzer ve sallanır) | M | a small oval patch of calm brown river water with reeds and a mud bank edge → a small Nile sailing boat with a tall triangular sail, floating (no people) | Nil teknesi | DN08 |
| SD | Sudan | 2. Su testisi | sal (sarkaç gibi sallanır) | M | a mud-brick wall corner with a wooden beam and a hook → a clay water jar hanging in a rope net, symmetric left to right | kerpiç duvar testisi | DN08 |
| SD | Sudan | 3. Hurma yaprağı | yal (rüzgârda eğilir) | L | a sandy mound with small stones and dry grass → a date palm with a crown of feathery fronds and date bunches, trunk base at the bottom | vaha hurması | DN08 |
| EG | Mısır | 1. Sakiye | don (döner) | L | a mud-brick pit house with an irrigation channel and an empty wooden axle on its roof post → a large wooden waterwheel (sakiye) with small pots around its rim, seen face-on | Nil sakiyesi | DN08 |
| EG | Mısır | 2. Papirüs bitkisi | yal (rüzgârda eğilir) | M | a muddy bank mound with a few stones → a clump of papyrus plants with tall stems and feathery tops, base at the bottom | Nil kıyısı bitkisi | DN08 |
| EG | Mısır | 3. Şaduf | sal (sarkaç gibi sallanır) | M | a mud-brick pillar by a small water channel with a wooden pivot pin on top → a long wooden shaduf lever pole with a bucket at one end and a mud counterweight at the other, symmetric around its centre | Nil sulama kolu | DN08 |
| YE | Yemen | 1. Ejder kanı ağacı | yal (rüzgârda eğilir) | L | a rocky mound of grey stones and dry grass → a dragon blood tree: thick trunk with a wide umbrella-shaped crown, base at the bottom | Sokotra ağacı | DN09 |
| YE | Yemen | 2. Taraça makarası | eks (kendi ekseni etrafında döner (Blender kareleri)) | M | a terraced stone well house with a wooden frame and an empty axle bracket → a small wooden rope pulley wheel with a rope groove, seen face-on | dağ taraçası kuyusu | DN09 |
| YE | Yemen | 3. Boş salıncak | sal (sarkaç gibi sallanır) | M | a strong wooden A-frame stand with a top beam and two hooks, sand and grass → an empty rope swing with a small wooden seat board, symmetric left to right | köy salıncağı | DN09 |
| SA | Suudi Arabistan | 1. Kahve dellesi | yuk (yükselip solar) | S | a small coals brazier on a woven mat with a big brass coffee pot (dallah) with a long spout → a soft white puff of steam | Arap kahvesi | DN09 |
| SA | Suudi Arabistan | 2. Rüzgâr türbini | don (döner) | L | a slim white wind-turbine mast with a small box at the top and an empty hub → three white turbine blades from a hub, seen face-on | küçük çöl rüzgâr türbini | DN09 |
| SA | Suudi Arabistan | 3. Deri kırba | sal (sarkaç gibi sallanır) | S | a rough wooden tripod of three poles tied at the top with a hook, sand → a leather water skin hanging on a rope, symmetric left to right | deri su kırbası | DN09 |
| PS | Filistin | 1. Zeytin dalı | yal (rüzgârda eğilir) | M | a dry-stone terrace wall corner with a mound of earth → a young olive tree with silvery leaves and a few green olives, base at the bottom | zeytin bahçesi | DN09 |
| PS | Filistin | 2. Zeytin taşı | don (döner) | M | a stone oil-press basin with a short central wooden post and an empty axle → a big round stone millstone disc with a worn edge, seen slightly from above | zeytinyağı değirmeni | DN09 |
| PS | Filistin | 3. Taş çeşme | dus (düşüp solar) | S | a stone wall spring fountain with a spout and a small trough → one single blue water droplet (teardrop shape) with a tiny highlight | köy çeşmesi | DN09 |
| IQ | Irak | 1. Su dolabı | don (döner) | L | a clay-brick river bank block with a water channel and an empty wooden axle → a big wooden river waterwheel (noria) with paddles, seen face-on | Fırat su dolabı | DN10 |
| IQ | Irak | 2. Kamış kayığı | bob (suda yüzer ve sallanır) | M | a small oval patch of calm marsh water with tall reeds around it → a long dark tar-sealed reed boat with a high curved bow, floating (no people) | bataklık kayığı | DN10 |
| IQ | Irak | 3. Tandır dumanı | yuk (yükselip solar) | M | a round clay bread oven (tandoor) with a chimney opening on top, glowing mouth → a soft white puff of steam | ekmek tandırı | DN10 |
| IR | İran | 1. Rüzgâr çarkı | don (döner) | L | a stack of mud-brick walls with vertical slots forming a windmill house, an empty vertical axle on top → a vertical-axis windmill rotor with eight reed-mat sails, seen from slightly above | Nashtifan değirmeni | DN10 |
| IR | İran | 2. Nar ağacı | yal (rüzgârda eğilir) | M | a blue-tiled garden bed edge with soil → a pomegranate tree with red fruits and small leaves, base of the stem at the bottom | İran bahçesi | DN10 |
| IR | İran | 3. Asılı halı | sal (sarkaç gibi sallanır) | M | a mud wall with a wooden beam and two hooks → a woven carpet with an abstract geometric pattern hanging, symmetric left to right, no writing | halı kurutma | DN10 |
| UZ | Özbekistan | 1. İpek çıkrığı | don (döner) | M | a wooden silk-reeling stand with an empty axle pin and a basket of cocoons → a wooden reel wheel with a spool of silk thread, seen face-on | ipek bükme | DN10 |
| UZ | Özbekistan | 2. Dut ağacı | yal (rüzgârda eğilir) | L | a mud-brick edged garden bed with soil and grass → a mulberry tree with a round green crown, trunk base at the bottom | dut ağacı | DN10 |
| UZ | Özbekistan | 3. Kavun ipi | sal (sarkaç gibi sallanır) | M | a mud-brick house corner with a wooden beam and a hook → a rope hung with elongated melons drying in the air, symmetric left to right | kavun kurutma | DN10 |
| AF | Afganistan | 1. Dere değirmeni | don (döner) | M | a small stone mill hut over a mountain stream with an empty axle stub on its wall → a small horizontal-style wooden mill wheel with paddles, seen face-on | dağ değirmeni | DN11 |
| AF | Afganistan | 2. Halı tezgâhı | kay (gidip gelir) | S | a wooden carpet loom frame with a bright carpet strip and a straight wooden rail → a small wooden carpet beater comb tool, side view | halı dokuma | DN11 |
| AF | Afganistan | 3. Kuru meyve ipi | sal (sarkaç gibi sallanır) | M | a mud-brick wall corner with a wooden beam and a hook → a rope strung with dried apricots and grapes hanging, symmetric left to right | kuru meyve | DN11 |
| PK | Pakistan | 1. Çay ocağı | yuk (yükselip solar) | S | a small roadside tea stand: a clay stove with a dented kettle and a stack of cups, no sign → a soft white puff of steam | çay molası buharı | DN11 |
| PK | Pakistan | 2. Rüzgâr çarkı | don (döner) | S | a painted wooden stick standing in a flower pot with soil → a paper pinwheel with four bright blades, seen face-on | kağıt pervane | DN11 |
| PK | Pakistan | 3. Kayısı ipi | sal (sarkaç gibi sallanır) | M | a stone terrace house corner with a wooden beam and a hook → a rope strung with orange apricots drying, symmetric left to right | Hunza kayısı kurutma | DN11 |
| IN | Hindistan | 1. Balık ağı kolu | sal (sarkaç gibi sallanır) | L | a wooden pier with a big wooden frame and a pivot pin on top, over water → a cantilever fishing net lift: a long wooden pole with a square net hanging from its end, symmetric around its centre | Kochi sepet ağı | DN11 |
| IN | Hindistan | 2. Su çarkı | don (döner) | M | a brick irrigation well with a channel and an empty axle bracket → a wooden Persian-wheel with small pots, seen face-on | sulama çarkı | DN11 |
| IN | Hindistan | 3. Mango ağacı | yal (rüzgârda eğilir) | L | a mud mound with grass and a few small stones → a mango tree with a round dark green crown and some yellow mangoes, trunk base at the bottom | mango ağacı | DN11 |
| BD | Bangladeş | 1. Nehir teknesi | bob (suda yüzer ve sallanır) | M | a small oval patch of muddy river water with reeds and a bamboo pole → a wooden country boat with a patched brown sail, floating (no people) | Delta teknesi | DN12 |
| BD | Bangladeş | 2. Jüt demeti | sal (sarkaç gibi sallanır) | M | a bamboo frame with a crossbar and a hook beside a straw hut corner → bundles of golden jute fibre hanging to dry, symmetric left to right | jüt kurutma | DN12 |
| BD | Bangladeş | 3. Bambu çanı | sal (sarkaç gibi sallanır) | S | a bamboo pole stand with a crossbar and a hook beside a banana plant → a wind chime of hollow bamboo tubes of different lengths, symmetric left to right | bambu rüzgâr çanı | DN12 |
| MM | Myanmar | 1. Inle kayığı | bob (suda yüzer ve sallanır) | M | a small oval patch of calm lake water with floating water hyacinth and a bamboo pole → a slim long wooden lake boat with a curved bow, floating (no people) | göl teknesi | DN12 |
| MM | Myanmar | 2. Dönen şemsiye | don (döner) | S | a bamboo stand with a small wooden pin on top in a pot with soil → a round painted paper parasol seen from above with a pattern of flowers, spokes visible | kâğıt şemsiye | DN12 |
| MM | Myanmar | 3. Yüzen bahçe | bob (suda yüzer ve sallanır) | M | a small oval patch of calm lake water with bamboo poles holding the garden in place → a floating garden bed of green tomato plants with red tomatoes, floating | Inle yüzen bahçeleri | DN12 |
| TH | Tayland | 1. Uzun kuyruk | bob (suda yüzer ve sallanır) | M | a small oval patch of calm canal water with wooden stilts and a rope → a slim long-tail wooden boat with a long propeller pole at the back, floating (no people) | kanal teknesi | DN12 |
| TH | Tayland | 2. Hindistan cevizi | yal (rüzgârda eğilir) | L | a sandy mound with a few small stones and sea grass → a coconut palm with a crown of long fronds and coconuts, trunk base at the bottom | kıyı palmiyesi | DN12 |
| TH | Tayland | 3. Tarla çarkı | don (döner) | M | a bamboo pole in a rice paddy bank with an empty axle pin → a wind spinner made of shiny plastic bottle halves in a circle, seen face-on | pirinç tarlası spinner | DN12 |
| MY | Malezya | 1. Bambu çıngırak | sal (sarkaç gibi sallanır) | S | a wooden stilt house porch corner with a beam and a hook → a wind chime of hollow bamboo tubes and coconut shell, symmetric left to right | kampung evi çanı | DN13 |
| MY | Malezya | 2. Kauçuk damlası | dus (düşüp solar) | S | a rubber tree trunk with a diagonal cut, a small spout and a tiny cup below it → one single white latex droplet (teardrop shape) with a tiny highlight | kauçuk sağımı | DN13 |
| MY | Malezya | 3. Satay buharı | yuk (yükselip solar) | S | a small charcoal grill stand with a grate and glowing coals, no food → a soft grey puff of smoke | sokak ızgarası | DN13 |
| ID | Endonezya | 1. Bambu oluk | dus (düşüp solar) | M | a bamboo water pipe on a wooden support above a stone basin in a rice terrace edge → one single blue water droplet (teardrop shape) with a tiny highlight | sulama bambusu | DN13 |
| ID | Endonezya | 2. Phinisi | bob (suda yüzer ve sallanır) | M | a small oval patch of turquoise harbour water with a wooden quay edge and a bollard → a traditional wooden phinisi schooner with two tall masts and sails, floating (no people) | phinisi teknesi | DN13 |
| ID | Endonezya | 3. Batik kazanı | yuk (yükselip solar) | S | a small wooden hut stand with a copper pot over a clay stove with a short chimney → a soft white puff of steam | batik boyama kazanı | DN13 |
| PH | Filipinler | 1. Bangka | bob (suda yüzer ve sallanır) | M | a small oval patch of turquoise shallow water with bamboo mooring poles → a slim wooden outrigger boat with two bamboo arms and floats, floating (no people) | bangka teknesi | DN13 |
| PH | Filipinler | 2. Kabuk çan | sal (sarkaç gibi sallanır) | S | a bamboo pole with a crossbar and a hook beside a nipa hut wall → a wind chime of many flat translucent shell discs (capiz) on strings, symmetric left to right | capiz kabuk çanı | DN13 |
| PH | Filipinler | 3. Bambu çarkı | don (döner) | M | a rice terrace stone edge with a bamboo channel and an empty axle post → a big bamboo water wheel with bamboo tubes, seen face-on | bambu su çarkı | DN13 |
| VN | Vietnam | 1. Sepet tekne | bob (suda yüzer ve sallanır) | S | a small oval patch of calm river water with reeds and a bamboo pole → a small round woven basket boat (coracle) with a short oar, floating (no people) | sepet tekne | DN14 |
| VN | Vietnam | 2. Bambu korusu | yal (rüzgârda eğilir) | L | a mossy stone mound with grass and a few small stones → a clump of tall green bamboo stalks with leaves, base at the bottom | bambu gövdesi | DN14 |
| VN | Vietnam | 3. Çorba kazanı | yuk (yükselip solar) | S | a small street cooking stand: a big pot on a charcoal stove with tiny stools beside, no sign → a soft white puff of steam | sokak mutfağı buharı | DN14 |
| CN | Çin | 1. Rüzgâr çarkı | don (döner) | S | a bamboo pole planted in a mound of soil with grass → a bright paper pinwheel with six blades, seen face-on | bambu uçlu çark | DN14 |
| CN | Çin | 2. Bambu sal | bob (suda yüzer ve sallanır) | M | a small oval patch of misty calm river water with rocks and a bamboo pole → a small bamboo raft of five poles tied together with a little pole, floating (no people) | bambu sal | DN14 |
| CN | Çin | 3. Çay demliği | yuk (yükselip solar) | S | a low wooden tea table with a clay teapot, a small stove and cups → a soft white puff of steam | çay buharı | DN14 |
| KR | Güney Kore | 1. Dere değirmeni | don (döner) | M | a small thatched watermill house with a wooden trough and an empty axle stub → a wooden water wheel with paddles, seen face-on | dere değirmeni | DN14 |
| KR | Güney Kore | 2. Hurma ipi | sal (sarkaç gibi sallanır) | M | a hanok house eaves corner (tiled roof edge) with a wooden beam and a hook → a string of orange dried persimmons hanging in rows, symmetric left to right | kurutulmuş hurma | DN14 |
| KR | Güney Kore | 3. Jeju kayığı | bob (suda yüzer ve sallanır) | S | a small oval patch of dark sea water with black volcanic stones and a post → a small wooden fishing boat with a little cabin, floating (no people) | ada balıkçı teknesi | DN14 |
| JP | Japonya | 1. Bambu darbe | sal (sarkaç gibi sallanır) | S | a mossy stone water basin with a bamboo spout and a wooden stand with a pivot pin, a garden → a tilting bamboo water tube on a pivot, symmetric around its centre | shishi-odoshi bambu | DN15 |
| JP | Japonya | 2. Cam çan | sal (sarkaç gibi sallanır) | S | a wooden house eave corner with a beam and a hook → a small round glass wind chime with a plain paper strip, symmetric left to right, no writing | cam rüzgâr çanı | DN15 |
| JP | Japonya | 3. Sıcak su | yuk (yükselip solar) | M | a small stone-rimmed hot-spring pool surrounded by rocks and a tiny wooden bucket, no people → a soft white puff of steam | sıcak su buharı | DN15 |
| RU | Rusya | 1. Kızak | kay (gidip gelir) | S | a short snowy slope track with two wooden poles at both ends and snow → an empty small wooden sled with curved runners, side view | kar kızağı | DN15 |
| RU | Rusya | 2. Huş ağacı | yal (rüzgârda eğilir) | L | a snowy mound with a few stones and dry grass → a white birch tree with a black-striped trunk and a crown of yellow leaves, base at the bottom | huş ağacı | DN15 |
| RU | Rusya | 3. Yel değirmeni | don (döner) | L | a wooden octagonal log windmill house with an empty axle at the front of the cap → four wooden windmill sails in a cross, seen face-on | ahşap değirmen | DN15 |
| CA | Kanada | 1. Şurup kovası | dus (düşüp solar) | S | a maple tree trunk with a metal spout and a small bucket hanging under it → one single golden maple-sap droplet (teardrop shape) with a tiny highlight | akçaağaç şurubu | DN15 |
| CA | Kanada | 2. Göl kanosu | bob (suda yüzer ve sallanır) | M | a small oval patch of calm lake water with a wooden dock edge and a pine log → a classic red wooden canoe with two paddles resting inside, floating (no people) | göl kanosu | DN15 |
| CA | Kanada | 3. Kabin ocağı | yuk (yükselip solar) | M | a small log cabin with a stone chimney and a woodpile → a soft grey puff of smoke | kütük kabin bacası | DN15 |
| US | ABD | 1. Çiftlik yel pompası | don (döner) | L | a tall wooden-and-steel windmill pump tower with a wooden water trough at its foot → a multi-blade metal windmill rotor wheel, seen face-on | Orta Batı yel pompası | DN16 |
| US | ABD | 2. Vapur çarkı | don (döner) | L | the stern of a small white riverboat hull on a wooden pier with an empty axle at the back → a big red wooden paddle wheel, seen face-on | Mississippi nehir vapuru | DN16 |
| US | ABD | 3. Sundurma salıncağı | sal (sarkaç gibi sallanır) | M | a white wooden porch frame with a top beam and two hooks → a wooden porch swing bench on two chains, empty, symmetric left to right | sundurma salıncağı | DN16 |
| MX | Meksika | 1. Trajinera | bob (suda yüzer ve sallanır) | M | a small oval patch of calm canal water with flowers floating and a wooden pole → a flat colourful wooden canal boat with a flower arch (no writing), floating (no people) | Xochimilco teknesi | DN16 |
| MX | Meksika | 2. Hamak | sal (sarkaç gibi sallanır) | M | two thick wooden posts connected by a top beam in a sandy yard → a woven rope hammock in white and blue, empty, symmetric left to right | Yucatán hamağı | DN16 |
| MX | Meksika | 3. Agave | yal (rüzgârda eğilir) | M | a rocky dry-earth mound with small stones → a blue agave plant with thick pointed fleshy leaves, base at the bottom | agave tarlası | DN16 |
| CO | Kolombiya | 1. Frailejón | yal (rüzgârda eğilir) | M | a high-moor mound with grass and small stones → a frailejón plant: a woolly silver rosette of leaves on a short furry trunk, base at the bottom | páramo bitkisi | DN16 |
| CO | Kolombiya | 2. Balkon saksısı | sal (sarkaç gibi sallanır) | M | a colourful pastel balcony railing corner with a wooden beam and a hook → a hanging pot full of bright flowers on chains, symmetric left to right | balkon çiçekleri | DN16 |
| CO | Kolombiya | 3. Kahve ezme çarkı | don (döner) | M | a wooden coffee-pulping stand with a hopper, a sack of beans and an empty axle → a cast-iron crank wheel with a handle, seen face-on | kahve çiftliği | DN16 |
| PE | Peru | 1. Totora kayığı | bob (suda yüzer ve sallanır) | M | a small oval patch of calm mountain-lake water with totora reeds and a pole → a reed boat made of totora bundles with a curved upturned bow, floating (no people) | Titicaca kayığı | DN17 |
| PE | Peru | 2. Dokuma çerçevesi | kay (gidip gelir) | S | a wooden weaving frame with a colourful woven band on a straight stick → a small wooden weaving shuttle stick with yarn, side view | And dokuması | DN17 |
| PE | Peru | 3. Ichu otu | yal (rüzgârda eğilir) | M | a stony high-plateau mound with a few small stones → a tuft of tall golden puna grass with fine blades, base at the bottom | yayla otu | DN17 |
| BR | Brezilya | 1. Nehir teknesi | bob (suda yüzer ve sallanır) | M | a small oval patch of brown river water with a wooden dock edge and floating plants → a wide wooden Amazon river boat with a small roof, floating (no people) | Amazon teknesi | DN17 |
| BR | Brezilya | 2. Kamış değirmeni | don (döner) | L | a small old stone sugar-mill house with an empty axle stub on its wall and a water channel → a big wooden water wheel with paddles, seen face-on | şeker kamışı değirmeni | DN17 |
| BR | Brezilya | 3. Buriti palmiyesi | yal (rüzgârda eğilir) | L | a red-earth mound with tufts of grass and small stones → a buriti palm with a crown of big fan-shaped fronds, trunk base at the bottom | palmiye | DN17 |
| AR | Arjantin | 1. Mate suyu | yuk (yükselip solar) | S | a small clay stove with a kettle and a gourd cup with a metal straw on a wooden stump → a soft white puff of steam | mate hazırlığı | DN17 |
| AR | Arjantin | 2. Pampa otu | yal (rüzgârda eğilir) | M | a flat earth mound with a few small stones → a big tuft of pampas grass with tall silvery feathery plumes, base at the bottom | pampa otu | DN17 |
| AR | Arjantin | 3. Buz kütlesi | bob (suda yüzer ve sallanır) | M | a small oval patch of cold glacial milky-blue water with grey rocks on its edge → a small floating iceberg chunk with a white top and blue sides, floating | buzul gölü | DN17 |

## 3. Mafsal kuralı (kesici otomatik uygular)

- **Gövde hücresinde** parçanın bağlanacağı yer **düz saf macenta (#FF00FF) yuvarlak bir noktayla** (~14 px) işaretlenir. Bu nokta bir teknik
  kayıt işaretidir: kesici noktayı bulur, konumunu `liste.js` → `DONATI_PARCA`'ya yazar ve noktayı çevre renkle siler. Oyunda macenta görünmez.
- **Parça hücresinde** parça kendi mafsalına göre çizilir: `don` merkezinden, `sal` üst-orta noktasından, `yal` alt-orta noktasından,
  `bob`/`kay` merkezinden; `yuk` alt-orta, `dus` üst-orta noktasından başlar. Kesici parçanın sınır kutusunu alır, mafsal bu kutunun
  yukarıdaki noktasıdır.

## 4. Kod görevleri

1. `araclar/gorsel_kes.py`: `DONATI_PAFTALAR` (DN01–DN17), hücre kesimi (6 sütun × 3 satır, 256 × 341), macenta nokta, `liste.js`.
2. `www/gorsel.js`: `donati-<kod>-<n>-govde|parca` anahtarları ülke resmi gibi tembel yüklenir.
3. `www/ulke-canli-donati.js`: yerleşim (`ulkeDonatiKur`, `yolculuk.js` sonunda tek satır), çizim (`ulkeDonatiCiz`, `game.js`'te iki satır).
4. `test/don3.test.mjs`: 51 × 3 resim var, bölge başına ≥ 2 donatı, koridoru kapatmaz, belirlenim, az hareket, çizim sayısı.

## 5. DON4: eksen denetimi ve "eks" türü (2 Aralık 2026)

Kullanıcı (telefonda, Dünya Turu bölüm 2, çıkrıklı kuyu): *"Makara kendi ekseni etrafında dönmüyor, komple makara dönüyor; Blender ile yapabilirsin."*
Sorun: `don` türü parçayı ekran düzleminde döndürür; bu yalnız yüzü bize dönük tekerlek, çark ve pervane için doğrudur. ChatGPT bazı parçaları
yandan (silindirin ekseni ekran düzleminde) ya da üstten çizmişti. Denetimde 35 `don` parçasının hepsine tek tek bakıldı.

**Yanlış eksenli bulunan 4 donatı (tür `eks` yapıldı, Blender kare dizisi):**

| Donatı | Neden yanlış | Düzeltme (betik) |
|---|---|---|
| UA-1 Çıkrıklı kuyu | ip makarası YANDAN çizilmiş: silindirin ekseni yatay, ekran düzleminde döndürülünce takla atıyor | silindir kendi yatay ekseni etrafında döner, ip sarımları kayar, kol daire çizer (`araclar/blender/donati_ua1_makara.py`, 10 kare) |
| MA-2 Çömlek çarkı | çark ve çömlek yukarıdan 3/4 bakışla (elips) çizilmiş, düşey eksenli: elips ekran düzleminde döndürülünce çömlek devriliyor | çark düşey eksen etrafında döner; çarktaki ışınsal oluklar ve çömleğin sarmal şeridi dönüşü gösterir (`donati_ma2_comlek_carki.py`, 12 kare) |
| GB-2 Rüzgâr ölçer | kepçeli anemometre düşey eksenli ve yandan çizilmiş: ekran düzleminde döndürülünce direk ve taban savruluyor | üç kepçe düşey eksen etrafında döner, taban sabit (`donati_gb2_ruzgar_olcer.py`, 8 kare = 1/3 tur, simetri 3) |
| YE-2 Taraça makarası | ip bandı göbeği ortadan kesiyor (silindir yandan, göbek karşıdan): ekran düzleminde döndürülünce ip bandı pervane gibi savruluyor | iki flanşlı, oluğunda ip sarılı, delikli göbekli makara yatay ekseni etrafında döner (`donati_ye2_makara.py`, 10 kare) |

**Doğru bulunup olduğu gibi bırakılan 31 `don` parçası** (yüzü bize dönük tekerlek, çark, pervane, dönen disk; ekran düzleminde döndürmek doğru): TR-1, PL-2, DE-1, FR-1, DZ-1, NG-3, AO-2, ZA-1, ZA-2, TZ-1, UG-3, ET-2, EG-1, SA-2, PS-2 (kaba taş, hafif yukarıdan ama yüzü karşıda), IQ-1, IR-1 (düşey eksenli ama neredeyse tam üstten: dönüş çevrimdir), UZ-1, AF-1, PK-2, IN-2, MM-2 (şemsiye tam üstten), TH-3, PH-3, CN-1, KR-1, RU-3, US-1, US-2, CO-3, BR-2.

**Teknik:** `eks` parçası ekran düzleminde döndürülmez; `donati-<kod>-<n>-parca-k<i>` kareleri zamandan seçilir (tek `drawImage`), hız `don` formülü × 2 (10-12 karelik dizi `don` yavaşlığında takılır görünürdü). Kareler tam yüklenmemişse ya da yoksa eski tek parça resmi SABİT çizilir. Kare dizisi dönüşün 1/simetri kadarını kaplar (EKS tablosu, `araclar/donati_veri.py`). Kareler `araclar/blender/` betikleriyle üretilir (`blender -b -P araclar/blender/donati_<ad>.py`), `araclar/donati_kare_ekle.py` `liste.js`'e yalnız ekler. Sınama: `test/don4.test.mjs`.

## DON6 (29 Ara 2026): hareket nesnenin gerçek işleyişine uyar

Kullanıcı: "Maden arabasının animasyonu çok mantıksız, rayın eksenine dik gidip geliyor." 153 donatı yeniden denetlendi. Tür (`don`, `kay`, `sal`…) yetmeyen donatıların hareketi `www/ulke-canli-donati.js` içindeki `ULKE_DONATI_OZEL` tablosundadır; tablodaki yer ve mafsal, `DONATI_PARCA` değerinin yerine yalnız çizimde geçer (yerleşim değişmez).

- DE-2: gövde artık yandan görünen düz ray (540 px); araba rayın üstünde gider, uçta durur, `donati-de-2-teker` yol/yarıçap kadar döner. Boy 73 (`R`).
- EG-3 ve IN-1 kaldıraçtır: `-kol` mafsalda döner, `-kova`, `-agirlik`, `-ag` ucunda dik asılı kalır.
- Yön: `ULKE_DONATI_YON`; düzgün dönen: `ULKE_DONATI_DUZGUN`; sarıp salan makara: `ULKE_DONATI_VINC`; damlanın kaybolduğu su yüzeyi: `ULKE_DONATI_DAMLA`; gövdesi kıpırdamayan ağaç: `ULKE_DONATI_GOVDE`.
- Yeni `kay` donatısında gövdenin yolu ile parçanın bakışı aynı düzlemde olmalı (ikisi de tam yandan).
