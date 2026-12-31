#!/usr/bin/env python3
# Ülkeye özel hareketli donatılar (DON3): tek kaynak. 51 ülke × 3 donatı. Bu dosyadan üretilir:
#   gorsel/DONATI-SARTNAME.md (liste + gerekçe), gorsel/CHATGPT-ISTEMI-DONATI.md (17 pafta istemi), www/ulke-canli-donati-veri.js (oyun tablosu).
#   python3 hayalet-avcilari/araclar/donati_veri.py
# Girdi: (ad, tip, boy, gövde, parça, gerekçe). Gövde/parça İngilizce (ChatGPT istemi), ad ve gerekçe Türkçe.
# tip: don (kendi merkezi çevresinde döner), sal (üst-orta noktasından sarkaç), yal (alt-orta noktasından rüzgârda eğilir),
#      bob (suda yüzer, hafif eğilir), yuk (çıkış noktasından yükselip solar), dus (çıkış noktasından düşüp solar),
#      kay (merkez çevresinde yatay gidip gelir),
#      eks (DON4: parça KENDİ ekseni etrafında döner: yatay silindir, düşey eksen; Blender kare dizisi, aşağıda EKS). boy: gövde + parçanın (dinlenme konumunda) birleşik oyun yüksekliği (S 62, M 82, L 106, X 130 px).
import os, json

BOY = {'R': 73, 'S': 62, 'M': 82, 'L': 106, 'X': 130}
SIRA = [  # rota sırası (YUVA_PAFTALAR ile aynı üçlüler)
    ['TR', 'UA', 'PL'], ['DE', 'GB', 'FR'], ['IT', 'ES', 'MA'], ['DZ', 'CI', 'GH'], ['NG', 'CD', 'AO'], ['ZA', 'MZ', 'MG'],
    ['TZ', 'UG', 'KE'], ['ET', 'SD', 'EG'], ['YE', 'SA', 'PS'], ['IQ', 'IR', 'UZ'], ['AF', 'PK', 'IN'], ['BD', 'MM', 'TH'],
    ['MY', 'ID', 'PH'], ['VN', 'CN', 'KR'], ['JP', 'RU', 'CA'], ['US', 'MX', 'CO'], ['PE', 'BR', 'AR'],
]
ULKE_AD = {
    'TR': 'Türkiye', 'UA': 'Ukrayna', 'PL': 'Polonya', 'DE': 'Almanya', 'GB': 'Birleşik Krallık', 'FR': 'Fransa', 'IT': 'İtalya',
    'ES': 'İspanya', 'MA': 'Fas', 'DZ': 'Cezayir', 'CI': 'Fildişi Sahili', 'GH': 'Gana', 'NG': 'Nijerya', 'CD': 'Kongo DC',
    'AO': 'Angola', 'ZA': 'Güney Afrika', 'MZ': 'Mozambik', 'MG': 'Madagaskar', 'TZ': 'Tanzanya', 'UG': 'Uganda', 'KE': 'Kenya',
    'ET': 'Etiyopya', 'SD': 'Sudan', 'EG': 'Mısır', 'YE': 'Yemen', 'SA': 'Suudi Arabistan', 'PS': 'Filistin', 'IQ': 'Irak',
    'IR': 'İran', 'UZ': 'Özbekistan', 'AF': 'Afganistan', 'PK': 'Pakistan', 'IN': 'Hindistan', 'BD': 'Bangladeş', 'MM': 'Myanmar',
    'TH': 'Tayland', 'MY': 'Malezya', 'ID': 'Endonezya', 'PH': 'Filipinler', 'VN': 'Vietnam', 'CN': 'Çin', 'KR': 'Güney Kore',
    'JP': 'Japonya', 'RU': 'Rusya', 'CA': 'Kanada', 'US': 'ABD', 'MX': 'Meksika', 'CO': 'Kolombiya', 'PE': 'Peru', 'BR': 'Brezilya',
    'AR': 'Arjantin',
}
# Ülkenin zaten taşıdığı canlı süs (tekrarlanmaz): ENGEL_CANLI (www/ulke-objeleri-*.js)
MEVCUT = {'TR': 'balon', 'PL': 'ejder alevi', 'DE': 'guguk', 'ES': 'pervane (yel değirmeni)', 'MA': 'fener', 'AO': 'şelale', 'UG': 'şelale',
          'KE': 'flamingo', 'CA': 'yaprak', 'JP': 'yaprak', 'PK': 'yaprak', 'MX': 'papel picado', 'BR': 'teleferik', 'AF': 'uçurtma',
          'MY': 'ışık', 'VN': 'fener', 'CN': 'ejder dansı', 'RU': 'duman'}

# DON4: 'eks' donatıların Blender kare dizisi: (kod, n) -> (kare sayısı, dönüş simetrisi). Kareler donati-<kod>-<n>-parca-k<i>.webp;
# kare dizisi dönüşün 1/simetri kadarını kaplar (3 özdeş kepçe: 1/3). Betik: araclar/blender/donati_<ad>.py. Yüklenmezse eski tek resim sabit durur.
EKS = {('UA', 1): (10, 1), ('MA', 2): (12, 1), ('GB', 2): (8, 3), ('YE', 2): (12, 1)}

D = {}
def d(kod, *girdi): D[kod] = list(girdi)

d('TR',
  ('Su değirmeni', 'don', 'L', 'a small old stone-and-timber watermill house on a stream bank, its side wall has an empty wooden axle stub', 'a wooden water wheel with eight paddles, seen face-on', 'Anadolu dere değirmeni; balon zaten var'),
  ('Köy çeşmesi', 'dus', 'S', 'a stone village street fountain with a small spout and a little basin, no inscription', 'one single blue water droplet (teardrop shape) with a tiny highlight', 'sokak çeşmesi, dinî yapı değil'),
  ('Çaydanlık', 'yuk', 'S', 'a two-tier Turkish teapot on a small stone and iron stove, spout open', 'a soft white puff of steam', 'demlik ve buhar, çay kültürü'))
d('UA',
  ('Çıkrıklı kuyu', 'eks', 'M', 'a small wooden roofed well with an empty axle bracket under the roof', 'a wooden rope drum with a coil of rope and a little crank handle, seen face-on', 'köy kuyusu makarası'),
  ('Ayçiçeği', 'yal', 'M', 'a small wooden plank fence segment with a mound of soil and green leaves at its foot', 'one tall sunflower on a leafy green stem, base of the stem at the bottom of the picture', 'ülkenin tarla bitkisi'),
  ('Asılı çömlekler', 'sal', 'M', 'a woven wattle fence with a short wooden crossbar holding a small iron hook', 'three clay jugs hanging in a row from a short rope bar, symmetric left to right', 'çit kazığında kil çömlek'))
d('PL',
  ('Kömür ocağı', 'yuk', 'M', 'a round earthen charcoal kiln mound in a forest clearing with an open chimney hole on top', 'a soft grey puff of smoke', 'orman kömür ocağı'),
  ('Tuz madeni çıkrığı', 'don', 'M', 'a wooden A-frame headframe over a small shaft mouth, an empty axle bracket at the top', 'a big wooden winch wheel with rope grooves, seen face-on', 'tuz madeni sarma çarkı'),
  ('Mantar dizisi', 'sal', 'M', 'a wooden drying rack with a crossbar and a small iron hook, ferns at its foot', 'long strings of dried mushrooms and herb bundles hanging from a cord, symmetric left to right', 'orman mantarı kurutma'))
d('DE',
  ('Oluk çarkı', 'don', 'S', 'a Black Forest wooden water flume trough on stone legs with an empty axle stub in its side', 'a small wooden paddle wheel, seen face-on', 'Kara Orman su oluğu'),
  ('Maden vagonu', 'kay', 'R', 'a long straight railway track seen exactly from the side (horizontal rail, sleeper ends below it) with a wooden buffer stop at both ends', 'a small wooden ore cart on four wheels, filled with grey stones, side view', 'maden raylı vagon'),
  ('Asma tabela', 'sal', 'M', 'a curly wrought-iron bracket mounted on a wooden post with a hook at the end of the arm', 'a plain blank wooden hanging sign with two short chains, symmetric left to right, NO writing', 'yarı ahşap ev tabelası, yazısız'))
d('GB',
  ('Kanal teknesi', 'bob', 'M', 'a small canal-side water patch (an oval of calm green water) with stone edge, mooring posts and reeds', 'a narrowboat in red and green with a little chimney, side view, floating (no people)', 'dar kanal teknesi'),
  ('Rüzgâr ölçer', 'eks', 'M', 'a white weather-station mast with a small cabin box at its foot and an empty axle at the top', 'a cup anemometer: three small cups on three arms, seen from the front and slightly above', 'hava istasyonu'),
  ('Çiçek sepeti', 'sal', 'M', 'a black cast-iron lamp post with a curved bracket arm and a hook', 'a round hanging flower basket full of pink and white flowers, symmetric left to right', 'asma çiçek sepeti'))
d('FR',
  ('Yel değirmeni', 'don', 'X', 'a small stone windmill tower with a round cap roof, an empty axle at the front of the cap', 'four wooden windmill sails (lattice blades) in a cross, seen face-on', 'moulin, Fransız kırı'),
  ('Bahçe çeşmesi', 'dus', 'M', 'a garden fountain: stone pedestal with a spout and a round basin', 'one single blue water droplet (teardrop shape) with a tiny highlight', 'bahçe çeşmesi'),
  ('Ekmek fırını', 'yuk', 'M', 'a little stone bread oven house with a small chimney, a warm glowing oven mouth', 'a soft white puff of steam', 'taş fırın buharı'))
d('IT',
  ('Kanal kayığı', 'bob', 'S', 'a small oval patch of calm canal water with a stone edge and two striped wooden mooring poles', 'a small empty wooden rowing boat with two oars resting inside, floating', 'Venedik tipi kayık'),
  ('Çamaşır ipi', 'sal', 'M', 'a rustic ochre wall corner with a rope line holding a pulley and a hook, wooden shutters', 'a rope with a few plain coloured cloths and towels hung to dry, symmetric left to right, no patterns of flags', 'sokak çamaşır ipi'),
  ('Meydan çeşmesi', 'dus', 'M', 'a stone piazza fountain with a carved bowl, a spout and a round basin, no figures, no inscription', 'one single blue water droplet (teardrop shape) with a tiny highlight', 'meydan çeşmesi'))
d('ES',
  ('Asma saksı', 'sal', 'M', 'a whitewashed patio wall with blue shutters and an iron bracket with a hook', 'a hanging terracotta pot full of red geraniums on three chains, symmetric left to right', 'avlu duvarı saksısı'),
  ('Liman teknesi', 'bob', 'M', 'a small oval patch of calm harbour water with a stone quay edge, a bollard and a coil of rope', 'a small blue-and-white wooden fishing boat with a short mast, floating (no people)', 'balıkçı teknesi'),
  ('Hurma ağacı', 'yal', 'L', 'a terracotta-coloured stone planter in the sand with some small stones', 'a tall date palm tree with a feathery crown, trunk base at the bottom of the picture', 'Akdeniz palmiyesi'))
d('MA',
  ('Kova kuyusu', 'sal', 'M', 'a clay-and-stone desert well with a wooden frame and a rope hook on top', 'a hanging leather water bucket on a short rope, symmetric left to right', 'çöl kuyusu kovası'),
  ('Çömlek çarkı', 'eks', 'S', 'a low wooden potter stand with a stone base and an empty round axle pin on top', 'a round potter wheel disc with a half-shaped clay pot on top, seen from slightly above', 'çömlekçi çarkı'),
  ('Asılı halı', 'sal', 'M', 'a clay wall with a wooden beam and two hooks', 'a woven rug with geometric patterns hanging to dry, symmetric left to right, no writing', 'asılı kilim, geometrik desen'))
d('DZ',
  ('Vaha çarkı', 'don', 'M', 'a small clay irrigation channel with a wooden frame post and an empty axle bracket', 'a wooden paddle wheel with a ring of small clay pots, seen face-on', 'vaha su çarkı'),
  ('Su testisi', 'sal', 'M', 'a wooden tripod of three poles tied at the top with a hook', 'a clay water jar in a rope net hanging on a rope, symmetric left to right', 'çöl testisi'),
  ('Kaynak damlası', 'dus', 'S', 'a rock spring: a small rock overhang with a tiny stone basin underneath, green moss', 'one single blue water droplet (teardrop shape) with a tiny highlight', 'vaha kaynağı'))
d('CI',
  ('Lagün pirogu', 'bob', 'M', 'a small oval patch of calm lagoon water with wooden mooring stakes and reeds', 'a slim wooden dugout canoe with a small paddle inside, floating (no people)', 'lagün kano'),
  ('Kakao meyvesi', 'sal', 'M', 'a cacao tree trunk with a thick branch stub holding a hook', 'two big ribbed yellow-orange cacao pods hanging on short stalks, symmetric left to right', 'kakao bahçesi'),
  ('Hindistan cevizi', 'yal', 'L', 'a sandy mound with a few small stones and sea grass', 'a coconut palm with a leaning trunk and a crown of long fronds with some coconuts, trunk base at the bottom', 'kıyı palmiyesi'))
d('GH',
  ('Dokuma mekiği', 'kay', 'S', 'a wooden strip-weaving loom frame with colourful woven strip under the beam and a straight wooden track', 'a small wooden thread bobbin (shuttle) with coloured yarn, side view', 'kente dokuma tezgâhı'),
  ('Palm yağı ocağı', 'yuk', 'M', 'a clay cooking stove with a big round pot and a small chimney vent', 'a soft white puff of steam', 'yağ kazanı buharı'),
  ('Kabak çıngırak', 'sal', 'S', 'a bamboo pole with a crossbar and a hook beside a mud-brick wall corner', 'a string of dried gourds and seed pods, a rustic wind chime, symmetric left to right', 'kabak rüzgâr çanı'))
d('NG',
  ('Soğutma küpü', 'dus', 'S', 'a large unglazed clay water cooling pot on a stand, a wet dark patch on its belly, a small spout at the bottom', 'one single blue water droplet (teardrop shape) with a tiny highlight', 'kil testi soğutucu'),
  ('Pamuk bitkisi', 'yal', 'M', 'a clay planter ring with brown soil and some dry leaves', 'a cotton plant with green leaves and open white cotton bolls, base of the stem at the bottom', 'pamuk tarlası'),
  ('Eğirme çıkrığı', 'don', 'M', 'a simple wooden spinning stand with an empty axle pin and a basket of cotton wool beside it', 'a big wooden spoked spinning wheel with a rope band, seen face-on', 'pamuk çıkrığı'))
d('CD',
  ('Rafya palmiyesi', 'yal', 'L', 'a muddy bank mound with a few stones and ferns', 'a raffia palm with huge arching fronds, base of the stem at the bottom', 'yağmur ormanı palmiyesi'),
  ('Balık tütsüleme', 'yuk', 'M', 'a wooden smoking rack with fish-shaped slats over a small clay fire pit, a thatched cover', 'a soft grey puff of smoke', 'nehir balığı tütsüsü'),
  ('Sarmaşıklar', 'sal', 'L', 'a thick rain-forest tree trunk with a heavy branch stub', 'a bunch of long hanging liana vines with leaves, symmetric left to right', 'sarkan sarmaşık'))
d('AO',
  ('Balıkçı teknesi', 'bob', 'M', 'a small oval patch of calm bay water with a wooden jetty post and a rope', 'a small blue wooden fishing boat with a sail pole, floating (no people)', 'Atlantik kıyısı'),
  ('Yel pompası', 'don', 'L', 'a tall steel-lattice windpump tower with a small water tank at its foot and an empty axle at the top', 'a multi-blade metal windpump rotor wheel, seen face-on', 'çiftlik yel pompası'),
  ('Deniz kabuğu çanı', 'sal', 'S', 'a driftwood pole with a crossbar and a hook, some sand and starfish at its foot', 'a string of seashells, a wind chime, symmetric left to right', 'deniz kabuğu çanı'))
d('ZA',
  ('Maden tekerleği', 'don', 'X', 'a tall steel lattice mine headframe tower with a small shed, an empty axle at the top', 'a big steel pulley sheave wheel with spokes, seen face-on', 'altın madeni sarma kulesi'),
  ('Karoo yel pompası', 'don', 'L', 'a tall wooden-and-steel windmill pump tower with a round water reservoir at its foot', 'a multi-blade metal windpump rotor wheel, seen face-on', 'Karoo çiftlik pompası'),
  ('Izgara dumanı', 'yuk', 'S', 'a round stone barbecue grill pit with a grate and glowing coals, no food', 'a soft grey puff of smoke', 'braai ızgarası'))
d('MZ',
  ('Ağ çerçevesi', 'sal', 'M', 'two wooden poles with a crossbar on a sandy shore with driftwood, an iron hook at the crossbar', 'a fishing net with floats drying and swaying, symmetric left to right', 'balık ağı kurutma'),
  ('Sahil sandalı', 'bob', 'S', 'a small oval patch of turquoise shallow water with palm-wood mooring stakes', 'a small wooden sailing dhow canoe with a triangular sail, floating (no people)', 'Hint Okyanusu sandalı'),
  ('Kaju ağacı', 'yal', 'L', 'a sandy red-earth mound with some small stones', 'a cashew tree with a round crown and a few yellow-red cashew apples, trunk base at the bottom', 'kaju bahçesi'))
d('MG',
  ('Gezgin palmiyesi', 'yal', 'L', 'a red-earth mound with small stones and green ferns', 'a traveller palm: a big flat fan of long banana-like leaves on a short trunk, base at the bottom', 'ravenala'),
  ('Denge kanolu', 'bob', 'M', 'a small oval patch of calm water with reeds and a wooden pole', 'a slim wooden outrigger canoe with a small sail, floating (no people)', 'yan şamandıralı piroga'),
  ('Rafya sepetleri', 'sal', 'M', 'a thatched wooden pole stand with a crossbar and a hook, red soil at its foot', 'three woven raffia baskets of different sizes hanging from a rope, symmetric left to right', 'rafya dokuma'))
d('TZ',
  ('Sisal çıkrığı', 'don', 'M', 'a wooden frame stand with an empty axle pin next to a bundle of sisal fibre', 'a wooden rope-twisting wheel with spokes, seen face-on', 'sisal ip yapımı'),
  ('Zanzibar dau', 'bob', 'M', 'a small oval patch of turquoise water with a coral-stone edge and a mooring post', 'a wooden dhow with a big triangular lateen sail, floating (no people)', 'dau yelkenlisi'),
  ('Kütük arı kovanı', 'sal', 'M', 'a big acacia tree trunk with a strong branch stub holding a hook', 'a hollow log beehive hanging horizontally from two ropes, symmetric left to right', 'asılı kütük kovan'))
d('UG',
  ('Papirüs kayığı', 'bob', 'S', 'a small oval patch of calm lake water with papyrus reeds and a wooden post', 'a small boat made of papyrus reed bundles, floating (no people)', 'Victoria Gölü kamış kayığı'),
  ('Muz bitkisi', 'yal', 'L', 'a red-earth mound with a little mulch and small stones', 'a banana plant with huge green leaves and a hanging bunch of green bananas, base at the bottom', 'muz bahçesi'),
  ('Nehir çarkı', 'don', 'M', 'a small wooden stream channel with stone sides and an empty axle stub', 'a wooden water wheel with paddles, seen face-on', 'dere su çarkı'))
d('KE',
  ('Kamp ateşi', 'yuk', 'S', 'a ring of stones around a small wood fire with a clay pot, flames and glowing coals', 'a soft grey puff of smoke', 'savan kamp ateşi'),
  ('Semafor kolu', 'sal', 'M', 'an old railway signal post made of wood and iron with a pivot pin and a small station hut', 'a red-and-white railway semaphore arm board, symmetric around its centre', 'eski tren istasyonu'),
  ('Lamu kayığı', 'bob', 'M', 'a small oval patch of turquoise water with a coral-stone edge and a mooring post', 'a small wooden sailing boat with a patched sail, floating (no people)', 'kıyı yelkenlisi'))
d('ET',
  ('Kahve cezvesi', 'yuk', 'S', 'a small charcoal brazier on a grass mat with a round black clay coffee pot (jebena) with a long neck', 'a soft white puff of steam', 'jebena kahve'),
  ('Kuyu makarası', 'don', 'M', 'a stone-ringed highland well with a wooden frame and an empty axle bracket', 'a small wooden rope pulley wheel with a rope groove, seen face-on', 'dağ kuyusu'),
  ('Asılı sepet', 'sal', 'M', 'a round thatched hut wall corner with a wooden beam and a hook', 'a colourful round woven basket with a lid hanging on a cord, symmetric left to right', 'dokuma sepet'))
d('SD',
  ('Nil yelkenlisi', 'bob', 'M', 'a small oval patch of calm brown river water with reeds and a mud bank edge', 'a small Nile sailing boat with a tall triangular sail, floating (no people)', 'Nil teknesi'),
  ('Su testisi', 'sal', 'M', 'a mud-brick wall corner with a wooden beam and a hook', 'a clay water jar hanging in a rope net, symmetric left to right', 'kerpiç duvar testisi'),
  ('Hurma yaprağı', 'yal', 'L', 'a sandy mound with small stones and dry grass', 'a date palm with a crown of feathery fronds and date bunches, trunk base at the bottom', 'vaha hurması'))
d('EG',
  ('Sakiye', 'don', 'L', 'a mud-brick pit house with an irrigation channel and an empty wooden axle on its roof post', 'a large wooden waterwheel (sakiye) with small pots around its rim, seen face-on', 'Nil sakiyesi'),
  ('Papirüs bitkisi', 'yal', 'M', 'a muddy bank mound with a few stones', 'a clump of papyrus plants with tall stems and feathery tops, base at the bottom', 'Nil kıyısı bitkisi'),
  ('Şaduf', 'sal', 'M', 'a mud-brick pillar by a small water channel with a wooden pivot pin on top', 'a long wooden shaduf lever pole with a bucket at one end and a mud counterweight at the other, symmetric around its centre', 'Nil sulama kolu'))
d('YE',
  ('Ejder kanı ağacı', 'yal', 'L', 'a rocky mound of grey stones and dry grass', 'a dragon blood tree: thick trunk with a wide umbrella-shaped crown, base at the bottom', 'Sokotra ağacı'),
  ('Taraça makarası', 'eks', 'M', 'a terraced stone well house with a wooden frame and an empty axle bracket', 'a small wooden rope pulley wheel with a rope groove, seen face-on', 'dağ taraçası kuyusu'),
  ('Boş salıncak', 'sal', 'M', 'a strong wooden A-frame stand with a top beam and two hooks, sand and grass', 'an empty rope swing with a small wooden seat board, symmetric left to right', 'köy salıncağı'))
d('SA',
  ('Kahve dellesi', 'yuk', 'S', 'a small coals brazier on a woven mat with a big brass coffee pot (dallah) with a long spout', 'a soft white puff of steam', 'Arap kahvesi'),
  ('Rüzgâr türbini', 'don', 'L', 'a slim white wind-turbine mast with a small box at the top and an empty hub', 'three white turbine blades from a hub, seen face-on', 'küçük çöl rüzgâr türbini'),
  ('Deri kırba', 'sal', 'S', 'a rough wooden tripod of three poles tied at the top with a hook, sand', 'a leather water skin hanging on a rope, symmetric left to right', 'deri su kırbası'))
d('PS',
  ('Zeytin dalı', 'yal', 'M', 'a dry-stone terrace wall corner with a mound of earth', 'a young olive tree with silvery leaves and a few green olives, base at the bottom', 'zeytin bahçesi'),
  ('Zeytin taşı', 'don', 'M', 'a stone oil-press basin with a short central wooden post and an empty axle', 'a big round stone millstone disc with a worn edge, seen slightly from above', 'zeytinyağı değirmeni'),
  ('Taş çeşme', 'dus', 'S', 'a stone wall spring fountain with a spout and a small trough', 'one single blue water droplet (teardrop shape) with a tiny highlight', 'köy çeşmesi'))
d('IQ',
  ('Su dolabı', 'don', 'L', 'a clay-brick river bank block with a water channel and an empty wooden axle', 'a big wooden river waterwheel (noria) with paddles, seen face-on', 'Fırat su dolabı'),
  ('Kamış kayığı', 'bob', 'M', 'a small oval patch of calm marsh water with tall reeds around it', 'a long dark tar-sealed reed boat with a high curved bow, floating (no people)', 'bataklık kayığı'),
  ('Tandır dumanı', 'yuk', 'M', 'a round clay bread oven (tandoor) with a chimney opening on top, glowing mouth', 'a soft white puff of steam', 'ekmek tandırı'))
d('IR',
  ('Rüzgâr çarkı', 'don', 'L', 'a stack of mud-brick walls with vertical slots forming a windmill house, an empty vertical axle on top', 'a vertical-axis windmill rotor with eight reed-mat sails, seen from slightly above', 'Nashtifan değirmeni'),
  ('Nar ağacı', 'yal', 'M', 'a blue-tiled garden bed edge with soil', 'a pomegranate tree with red fruits and small leaves, base of the stem at the bottom', 'İran bahçesi'),
  ('Asılı halı', 'sal', 'M', 'a mud wall with a wooden beam and two hooks', 'a woven carpet with an abstract geometric pattern hanging, symmetric left to right, no writing', 'halı kurutma'))
d('UZ',
  ('İpek çıkrığı', 'don', 'M', 'a wooden silk-reeling stand with an empty axle pin and a basket of cocoons', 'a wooden reel wheel with a spool of silk thread, seen face-on', 'ipek bükme'),
  ('Dut ağacı', 'yal', 'L', 'a mud-brick edged garden bed with soil and grass', 'a mulberry tree with a round green crown, trunk base at the bottom', 'dut ağacı'),
  ('Kavun ipi', 'sal', 'M', 'a mud-brick house corner with a wooden beam and a hook', 'a rope hung with elongated melons drying in the air, symmetric left to right', 'kavun kurutma'))
d('AF',
  ('Dere değirmeni', 'don', 'M', 'a small stone mill hut over a mountain stream with an empty axle stub on its wall', 'a small horizontal-style wooden mill wheel with paddles, seen face-on', 'dağ değirmeni'),
  ('Halı tezgâhı', 'kay', 'S', 'a wooden carpet loom frame with a bright carpet strip and a straight wooden rail', 'a small wooden carpet beater comb tool, side view', 'halı dokuma'),
  ('Kuru meyve ipi', 'sal', 'M', 'a mud-brick wall corner with a wooden beam and a hook', 'a rope strung with dried apricots and grapes hanging, symmetric left to right', 'kuru meyve'))
d('PK',
  ('Çay ocağı', 'yuk', 'S', 'a small roadside tea stand: a clay stove with a dented kettle and a stack of cups, no sign', 'a soft white puff of steam', 'çay molası buharı'),
  ('Rüzgâr çarkı', 'don', 'S', 'a painted wooden stick standing in a flower pot with soil', 'a paper pinwheel with four bright blades, seen face-on', 'kağıt pervane'),
  ('Kayısı ipi', 'sal', 'M', 'a stone terrace house corner with a wooden beam and a hook', 'a rope strung with orange apricots drying, symmetric left to right', 'Hunza kayısı kurutma'))
d('IN',
  ('Balık ağı kolu', 'sal', 'L', 'a wooden pier with a big wooden frame and a pivot pin on top, over water', 'a cantilever fishing net lift: a long wooden pole with a square net hanging from its end, symmetric around its centre', 'Kochi sepet ağı'),
  ('Su çarkı', 'don', 'M', 'a brick irrigation well with a channel and an empty axle bracket', 'a wooden Persian-wheel with small pots, seen face-on', 'sulama çarkı'),
  ('Mango ağacı', 'yal', 'L', 'a mud mound with grass and a few small stones', 'a mango tree with a round dark green crown and some yellow mangoes, trunk base at the bottom', 'mango ağacı'))
d('BD',
  ('Nehir teknesi', 'bob', 'M', 'a small oval patch of muddy river water with reeds and a bamboo pole', 'a wooden country boat with a patched brown sail, floating (no people)', 'Delta teknesi'),
  ('Jüt demeti', 'sal', 'M', 'a bamboo frame with a crossbar and a hook beside a straw hut corner', 'bundles of golden jute fibre hanging to dry, symmetric left to right', 'jüt kurutma'),
  ('Bambu çanı', 'sal', 'S', 'a bamboo pole stand with a crossbar and a hook beside a banana plant', 'a wind chime of hollow bamboo tubes of different lengths, symmetric left to right', 'bambu rüzgâr çanı'))
d('MM',
  ('Inle kayığı', 'bob', 'M', 'a small oval patch of calm lake water with floating water hyacinth and a bamboo pole', 'a slim long wooden lake boat with a curved bow, floating (no people)', 'göl teknesi'),
  ('Dönen şemsiye', 'don', 'S', 'a bamboo stand with a small wooden pin on top in a pot with soil', 'a round painted paper parasol seen from above with a pattern of flowers, spokes visible', 'kâğıt şemsiye'),
  ('Yüzen bahçe', 'bob', 'M', 'a small oval patch of calm lake water with bamboo poles holding the garden in place', 'a floating garden bed of green tomato plants with red tomatoes, floating', 'Inle yüzen bahçeleri'))
d('TH',
  ('Uzun kuyruk', 'bob', 'M', 'a small oval patch of calm canal water with wooden stilts and a rope', 'a slim long-tail wooden boat with a long propeller pole at the back, floating (no people)', 'kanal teknesi'),
  ('Hindistan cevizi', 'yal', 'L', 'a sandy mound with a few small stones and sea grass', 'a coconut palm with a crown of long fronds and coconuts, trunk base at the bottom', 'kıyı palmiyesi'),
  ('Tarla çarkı', 'don', 'M', 'a bamboo pole in a rice paddy bank with an empty axle pin', 'a wind spinner made of shiny plastic bottle halves in a circle, seen face-on', 'pirinç tarlası spinner'))
d('MY',
  ('Bambu çıngırak', 'sal', 'S', 'a wooden stilt house porch corner with a beam and a hook', 'a wind chime of hollow bamboo tubes and coconut shell, symmetric left to right', 'kampung evi çanı'),
  ('Kauçuk damlası', 'dus', 'S', 'a rubber tree trunk with a diagonal cut, a small spout and a tiny cup below it', 'one single white latex droplet (teardrop shape) with a tiny highlight', 'kauçuk sağımı'),
  ('Satay buharı', 'yuk', 'S', 'a small charcoal grill stand with a grate and glowing coals, no food', 'a soft grey puff of smoke', 'sokak ızgarası'))
d('ID',
  ('Bambu oluk', 'dus', 'M', 'a bamboo water pipe on a wooden support above a stone basin in a rice terrace edge', 'one single blue water droplet (teardrop shape) with a tiny highlight', 'sulama bambusu'),
  ('Phinisi', 'bob', 'M', 'a small oval patch of turquoise harbour water with a wooden quay edge and a bollard', 'a traditional wooden phinisi schooner with two tall masts and sails, floating (no people)', 'phinisi teknesi'),
  ('Batik kazanı', 'yuk', 'S', 'a small wooden hut stand with a copper pot over a clay stove with a short chimney', 'a soft white puff of steam', 'batik boyama kazanı'))
d('PH',
  ('Bangka', 'bob', 'M', 'a small oval patch of turquoise shallow water with bamboo mooring poles', 'a slim wooden outrigger boat with two bamboo arms and floats, floating (no people)', 'bangka teknesi'),
  ('Kabuk çan', 'sal', 'S', 'a bamboo pole with a crossbar and a hook beside a nipa hut wall', 'a wind chime of many flat translucent shell discs (capiz) on strings, symmetric left to right', 'capiz kabuk çanı'),
  ('Bambu çarkı', 'don', 'M', 'a rice terrace stone edge with a bamboo channel and an empty axle post', 'a big bamboo water wheel with bamboo tubes, seen face-on', 'bambu su çarkı'))
d('VN',
  ('Sepet tekne', 'bob', 'S', 'a small oval patch of calm river water with reeds and a bamboo pole', 'a small round woven basket boat (coracle) with a short oar, floating (no people)', 'sepet tekne'),
  ('Bambu korusu', 'yal', 'L', 'a mossy stone mound with grass and a few small stones', 'a clump of tall green bamboo stalks with leaves, base at the bottom', 'bambu gövdesi'),
  ('Çorba kazanı', 'yuk', 'S', 'a small street cooking stand: a big pot on a charcoal stove with tiny stools beside, no sign', 'a soft white puff of steam', 'sokak mutfağı buharı'))
d('CN',
  ('Rüzgâr çarkı', 'don', 'S', 'a bamboo pole planted in a mound of soil with grass', 'a bright paper pinwheel with six blades, seen face-on', 'bambu uçlu çark'),
  ('Bambu sal', 'bob', 'M', 'a small oval patch of misty calm river water with rocks and a bamboo pole', 'a small bamboo raft of five poles tied together with a little pole, floating (no people)', 'bambu sal'),
  ('Çay demliği', 'yuk', 'S', 'a low wooden tea table with a clay teapot, a small stove and cups', 'a soft white puff of steam', 'çay buharı'))
d('KR',
  ('Dere değirmeni', 'don', 'M', 'a small thatched watermill house with a wooden trough and an empty axle stub', 'a wooden water wheel with paddles, seen face-on', 'dere değirmeni'),
  ('Hurma ipi', 'sal', 'M', 'a hanok house eaves corner (tiled roof edge) with a wooden beam and a hook', 'a string of orange dried persimmons hanging in rows, symmetric left to right', 'kurutulmuş hurma'),
  ('Jeju kayığı', 'bob', 'S', 'a small oval patch of dark sea water with black volcanic stones and a post', 'a small wooden fishing boat with a little cabin, floating (no people)', 'ada balıkçı teknesi'))
d('JP',
  ('Bambu darbe', 'sal', 'S', 'a mossy stone water basin with a bamboo spout and a wooden stand with a pivot pin, a garden', 'a tilting bamboo water tube on a pivot, symmetric around its centre', 'shishi-odoshi bambu'),
  ('Cam çan', 'sal', 'S', 'a wooden house eave corner with a beam and a hook', 'a small round glass wind chime with a plain paper strip, symmetric left to right, no writing', 'cam rüzgâr çanı'),
  ('Sıcak su', 'yuk', 'M', 'a small stone-rimmed hot-spring pool surrounded by rocks and a tiny wooden bucket, no people', 'a soft white puff of steam', 'sıcak su buharı'))
d('RU',
  ('Kızak', 'kay', 'S', 'a short snowy slope track with two wooden poles at both ends and snow', 'an empty small wooden sled with curved runners, side view', 'kar kızağı'),
  ('Huş ağacı', 'yal', 'L', 'a snowy mound with a few stones and dry grass', 'a white birch tree with a black-striped trunk and a crown of yellow leaves, base at the bottom', 'huş ağacı'),
  ('Yel değirmeni', 'don', 'L', 'a wooden octagonal log windmill house with an empty axle at the front of the cap', 'four wooden windmill sails in a cross, seen face-on', 'ahşap değirmen'))
d('CA',
  ('Şurup kovası', 'dus', 'S', 'a maple tree trunk with a metal spout and a small bucket hanging under it', 'one single golden maple-sap droplet (teardrop shape) with a tiny highlight', 'akçaağaç şurubu'),
  ('Göl kanosu', 'bob', 'M', 'a small oval patch of calm lake water with a wooden dock edge and a pine log', 'a classic red wooden canoe with two paddles resting inside, floating (no people)', 'göl kanosu'),
  ('Kabin ocağı', 'yuk', 'M', 'a small log cabin with a stone chimney and a woodpile', 'a soft grey puff of smoke', 'kütük kabin bacası'))
d('US',
  ('Çiftlik yel pompası', 'don', 'L', 'a tall wooden-and-steel windmill pump tower with a wooden water trough at its foot', 'a multi-blade metal windmill rotor wheel, seen face-on', 'Orta Batı yel pompası'),
  ('Vapur çarkı', 'don', 'L', 'the stern of a small white riverboat hull on a wooden pier with an empty axle at the back', 'a big red wooden paddle wheel, seen face-on', 'Mississippi nehir vapuru'),
  ('Sundurma salıncağı', 'sal', 'M', 'a white wooden porch frame with a top beam and two hooks', 'a wooden porch swing bench on two chains, empty, symmetric left to right', 'sundurma salıncağı'))
d('MX',
  ('Trajinera', 'bob', 'M', 'a small oval patch of calm canal water with flowers floating and a wooden pole', 'a flat colourful wooden canal boat with a flower arch (no writing), floating (no people)', 'Xochimilco teknesi'),
  ('Hamak', 'sal', 'M', 'two thick wooden posts connected by a top beam in a sandy yard', 'a woven rope hammock in white and blue, empty, symmetric left to right', 'Yucatán hamağı'),
  ('Agave', 'yal', 'M', 'a rocky dry-earth mound with small stones', 'a blue agave plant with thick pointed fleshy leaves, base at the bottom', 'agave tarlası'))
d('CO',
  ('Frailejón', 'yal', 'M', 'a high-moor mound with grass and small stones', 'a frailejón plant: a woolly silver rosette of leaves on a short furry trunk, base at the bottom', 'páramo bitkisi'),
  ('Balkon saksısı', 'sal', 'M', 'a colourful pastel balcony railing corner with a wooden beam and a hook', 'a hanging pot full of bright flowers on chains, symmetric left to right', 'balkon çiçekleri'),
  ('Kahve ezme çarkı', 'don', 'M', 'a wooden coffee-pulping stand with a hopper, a sack of beans and an empty axle', 'a cast-iron crank wheel with a handle, seen face-on', 'kahve çiftliği'))
d('PE',
  ('Totora kayığı', 'bob', 'M', 'a small oval patch of calm mountain-lake water with totora reeds and a pole', 'a reed boat made of totora bundles with a curved upturned bow, floating (no people)', 'Titicaca kayığı'),
  ('Dokuma çerçevesi', 'kay', 'S', 'a wooden weaving frame with a colourful woven band on a straight stick', 'a small wooden weaving shuttle stick with yarn, side view', 'And dokuması'),
  ('Ichu otu', 'yal', 'M', 'a stony high-plateau mound with a few small stones', 'a tuft of tall golden puna grass with fine blades, base at the bottom', 'yayla otu'))
d('BR',
  ('Nehir teknesi', 'bob', 'M', 'a small oval patch of brown river water with a wooden dock edge and floating plants', 'a wide wooden Amazon river boat with a small roof, floating (no people)', 'Amazon teknesi'),
  ('Kamış değirmeni', 'don', 'L', 'a small old stone sugar-mill house with an empty axle stub on its wall and a water channel', 'a big wooden water wheel with paddles, seen face-on', 'şeker kamışı değirmeni'),
  ('Buriti palmiyesi', 'yal', 'L', 'a red-earth mound with tufts of grass and small stones', 'a buriti palm with a crown of big fan-shaped fronds, trunk base at the bottom', 'palmiye'))
d('AR',
  ('Mate suyu', 'yuk', 'S', 'a small clay stove with a kettle and a gourd cup with a metal straw on a wooden stump', 'a soft white puff of steam', 'mate hazırlığı'),
  ('Pampa otu', 'yal', 'M', 'a flat earth mound with a few small stones', 'a big tuft of pampas grass with tall silvery feathery plumes, base at the bottom', 'pampa otu'),
  ('Buz kütlesi', 'bob', 'M', 'a small oval patch of cold glacial milky-blue water with grey rocks on its edge', 'a small floating iceberg chunk with a white top and blue sides, floating', 'buzul gölü'))

assert set(D) == set(ULKE_AD), set(ULKE_AD) ^ set(D)
for k, v in D.items(): assert len(v) == 3, k
TIPLER = {'don', 'eks', 'sal', 'yal', 'bob', 'yuk', 'dus', 'kay'}
for k, v in D.items():
    for g in v: assert g[1] in TIPLER and g[2] in BOY, (k, g[0])
for (k, n) in EKS: assert D[k][n - 1][1] == 'eks', (k, n)
assert {(k, n + 1) for k, v in D.items() for n, g in enumerate(v) if g[1] == 'eks'} == set(EKS)

KOK = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
# Gövdede magenta noktanın yeri (kesici bu noktayı bulup siler; parçanın bağlanacağı nokta)
NOKTA = {
    'don': 'the exact axle or hub position where the CENTRE of the part will sit',
    'sal': 'the exact hook or bracket tip where the TOP-CENTRE of the hanging part will attach',
    'yal': 'the exact spot where the BOTTOM-CENTRE of the plant will stand (in the middle of the base)',
    'bob': 'the exact centre of the water surface where the part will float',
    'yuk': 'the exact chimney, spout or opening where the BOTTOM-CENTRE of the part will start to rise',
    'dus': 'the exact spout or drip point where the TOP-CENTRE of the part will start to fall',
    'kay': 'the exact middle of the straight track where the CENTRE of the part will move to and fro',
    'eks': 'the exact axle or hub position where the CENTRE of the part will sit',
}
PARCA_KURAL = {
    'don': 'seen face-on and perfectly symmetric around its own centre, so that the middle of the drawing is its rotation centre',
    'sal': 'hanging straight down, symmetric left to right around its vertical axis, with its attachment point at the TOP-CENTRE of the drawing',
    'yal': 'upright and symmetric enough left to right, with the BOTTOM-CENTRE of the drawing being its root',
    'bob': 'drawn in its natural floating pose, its centre at the middle of the drawing',
    'yuk': 'a soft round shape with its BOTTOM-CENTRE as the starting point',
    'dus': 'with its TOP-CENTRE as the starting point',
    'kay': 'side view, its centre at the middle of the drawing',
    'eks': 'seen from the side or from above, its centre at the middle of the drawing',
}
TIP_AD = {'don': 'döner', 'sal': 'sarkaç gibi sallanır', 'yal': 'rüzgârda eğilir', 'bob': 'suda yüzer ve sallanır', 'yuk': 'yükselip solar',
          'dus': 'düşüp solar', 'kay': 'gidip gelir', 'eks': 'kendi ekseni etrafında döner (Blender kareleri)'}


def sartname():
    s = ['# Hayalet Avcıları: ülkeye özel hareketli donatılar şartnamesi (DON3)', '',
         'Hazırlandı: 2 Aralık 2026. Kullanıcının isteği: *"Ülkelere özgü hareketli harita donatılarını artıralım."*', '',
         'İlgili dosyalar: istemler `gorsel/CHATGPT-ISTEMI-DONATI.md` (bu dosyanın tablosundan `araclar/donati_veri.py` ile üretilir), ham paftalar',
         '`gorsel/hamdonati/DN01…DN17.png`, kesici `araclar/gorsel_kes.py` (`DONATI_PAFTALAR`), kesilmiş resimler',
         '`www/gorsel/donati-<kod küçük>-<1..3>-govde.webp` ve `-parca.webp`, oyun kodu `www/ulke-canli-donati.js` (yerleşim, hareket, çizim) ve',
         '`www/ulke-canli-donati-veri.js` (bu tablonun oyun karşılığı), sınama `test/don3.test.mjs`.', '',
         '## 1. Kararlar', '',
         '1. **51 ülke × 3 donatı = 153 donatı, 306 resim** (her donatı 1 sabit gövde + 1 hareketli parça), 17 pafta (DN01–DN17, paftada 3 ülke).',
         '2. **Görsel ChatGPT\'den, hareket koddan.** Gövde sabit durur; parça mafsal noktasında kodla döner, sallanır, yüzer, yükselir ya da düşer.',
         '   Yedi hareket türü: **döner** (don), **sarkaç** (sal), **rüzgârda eğilir** (yal), **suda yüzer** (bob), **yükselip solar** (yuk),',
         '   **düşüp solar** (dus), **gidip gelir** (kay). Hareket türü tablodadır; parçanın mafsalı türle belirlidir (aşağıda §3).',
         '3. **Yalnız görsel.** Donatı çarpışmaz, hayalet doğurmaz, ağ alanı yoktur. Yer bölüm + ülke tohumundan gelir (her cihazda aynı), hareketin',
         '   fazı da tohumludur. Her bölgede ülkenin üç donatısından 2-4 adet durur; yürüme koridoru, köprü ağzı, yuva, ev, sandık, göl, duvar, süs ve',
         '   çizilen kutularla çakışmaz. Resim yüklenmemişse donatı hiç çizilmez (kod yedeği yok). Az hareket ayarında hareket durur.',
         '4. **İçerik kuralı (kullanıcı kararı gereği):** insan, bayrak, yazı, logo, dinî ya da kutsal yapı, silah YOK; klişe ya da küçümseyen öğe YOK.',
         '   Bu yüzden tapınak, cami, kilise, pagoda, dua çarkı, çan kulesi çanı, kutsal hayvan/çiçek (lotus, inek), totem, ölü günü süsü, kayıkçı',
         '   (gondolcu), sepetçi gibi insanlar listede yoktur. Tekne ve salıncak boştur. Tabela ve halı yazısız ve desenlidir.',
         '5. **Çakışmama:** ülkenin mevcut canlı süsü (ENGEL_CANLI) tekrarlanmaz: ' + ', '.join(f'{k} ({v})' for k, v in MEVCUT.items()) + '.',
         '   Hayvanlar ayrı sistemdir (`www/hayvanlar.js`); donatılarda hayvan çizilmez.',
         '6. **Boy:** gövde + parçanın (dinlenme konumunda, mafsal noktasına oturmuş) birleşik oyun yüksekliği S 62, M 82, L 106, X 130 px (avcı 70 px).',
         '   Resim bunun 3 katı çözünürlükte kesilir (3× ekranda net); parça gövdeyle aynı ölçek oranıyla kesilir. Damla resmi oyunda yarı boyuna indirilir.', '',
         '## 2. Ülke → 3 donatı', '', '| Kod | Ülke | Donatı | Hareket | Boy | Gövde + parça | Gerekçe | Pafta |', '|---|---|---|---|---|---|---|---|']
    for p, uc in enumerate(SIRA):
        for kod in uc:
            for n, (ad, tip, boy, gv, pc, ger) in enumerate(D[kod], 1):
                s.append(f'| {kod} | {ULKE_AD[kod]} | {n}. {ad} | {tip} ({TIP_AD[tip]}) | {boy} | {gv} → {pc} | {ger} | DN{p + 1:02d} |')
    s += ['', '## 3. Mafsal kuralı (kesici otomatik uygular)', '',
          '- **Gövde hücresinde** parçanın bağlanacağı yer **düz saf macenta (#FF00FF) yuvarlak bir noktayla** (~14 px) işaretlenir. Bu nokta bir teknik',
          '  kayıt işaretidir: kesici noktayı bulur, konumunu `liste.js` → `DONATI_PARCA`\'ya yazar ve noktayı çevre renkle siler. Oyunda macenta görünmez.',
          '- **Parça hücresinde** parça kendi mafsalına göre çizilir: `don` merkezinden, `sal` üst-orta noktasından, `yal` alt-orta noktasından,',
          '  `bob`/`kay` merkezinden; `yuk` alt-orta, `dus` üst-orta noktasından başlar. Kesici parçanın sınır kutusunu alır, mafsal bu kutunun',
          '  yukarıdaki noktasıdır.', '',
          '## 4. Kod görevleri', '',
          '1. `araclar/gorsel_kes.py`: `DONATI_PAFTALAR` (DN01–DN17), hücre kesimi (6 sütun × 3 satır, 256 × 341), macenta nokta, `liste.js`.',
          '2. `www/gorsel.js`: `donati-<kod>-<n>-govde|parca` anahtarları ülke resmi gibi tembel yüklenir.',
          '3. `www/ulke-canli-donati.js`: yerleşim (`ulkeDonatiKur`, `yolculuk.js` sonunda tek satır), çizim (`ulkeDonatiCiz`, `game.js`\'te iki satır).',
          '4. `test/don3.test.mjs`: 51 × 3 resim var, bölge başına ≥ 2 donatı, koridoru kapatmaz, belirlenim, az hareket, çizim sayısı.', '']
    s += ['## 5. DON4: eksen denetimi ve "eks" türü (2 Aralık 2026)', '',
          'Kullanıcı (telefonda, Dünya Turu bölüm 2, çıkrıklı kuyu): *"Makara kendi ekseni etrafında dönmüyor, komple makara dönüyor; Blender ile yapabilirsin."*',
          'Sorun: `don` türü parçayı ekran düzleminde döndürür; bu yalnız yüzü bize dönük tekerlek, çark ve pervane için doğrudur. ChatGPT bazı parçaları',
          'yandan (silindirin ekseni ekran düzleminde) ya da üstten çizmişti. Denetimde 35 `don` parçasının hepsine tek tek bakıldı.', '',
          '**Yanlış eksenli bulunan 4 donatı (tür `eks` yapıldı, Blender kare dizisi):**', '',
          '| Donatı | Neden yanlış | Düzeltme (betik) |', '|---|---|---|',
          '| UA-1 Çıkrıklı kuyu | ip makarası YANDAN çizilmiş: silindirin ekseni yatay, ekran düzleminde döndürülünce takla atıyor | silindir kendi yatay ekseni etrafında döner, ip sarımları kayar, kol daire çizer (`araclar/blender/donati_ua1_makara.py`, 10 kare) |',
          '| MA-2 Çömlek çarkı | çark ve çömlek yukarıdan 3/4 bakışla (elips) çizilmiş, düşey eksenli: elips ekran düzleminde döndürülünce çömlek devriliyor | çark düşey eksen etrafında döner; çarktaki ışınsal oluklar ve çömleğin sarmal şeridi dönüşü gösterir (`donati_ma2_comlek_carki.py`, 12 kare) |',
          '| GB-2 Rüzgâr ölçer | kepçeli anemometre düşey eksenli ve yandan çizilmiş: ekran düzleminde döndürülünce direk ve taban savruluyor | üç kepçe düşey eksen etrafında döner, taban sabit (`donati_gb2_ruzgar_olcer.py`, 8 kare = 1/3 tur, simetri 3) |',
          '| YE-2 Taraça makarası | ip bandı göbeği ortadan kesiyor (silindir yandan, göbek karşıdan): ekran düzleminde döndürülünce ip bandı pervane gibi savruluyor | iki flanşlı, oluğunda ip sarılı, delikli göbekli makara yatay ekseni etrafında döner (`donati_ye2_makara.py`, 10 kare) |', '',
          '**Doğru bulunup olduğu gibi bırakılan 31 `don` parçası** (yüzü bize dönük tekerlek, çark, pervane, dönen disk; ekran düzleminde döndürmek doğru): '
          'TR-1, PL-2, DE-1, FR-1, DZ-1, NG-3, AO-2, ZA-1, ZA-2, TZ-1, UG-3, ET-2, EG-1, SA-2, PS-2 (kaba taş, hafif yukarıdan ama yüzü karşıda), IQ-1, '
          'IR-1 (düşey eksenli ama neredeyse tam üstten: dönüş çevrimdir), UZ-1, AF-1, PK-2, IN-2, MM-2 (şemsiye tam üstten), TH-3, PH-3, CN-1, KR-1, RU-3, '
          'US-1, US-2, CO-3, BR-2.', '',
          '**Teknik:** `eks` parçası ekran düzleminde döndürülmez; `donati-<kod>-<n>-parca-k<i>` kareleri zamandan seçilir (tek `drawImage`), hız `don` formülü '
          '× 2 (10-12 karelik dizi `don` yavaşlığında takılır görünürdü). Kareler tam yüklenmemişse ya da yoksa eski tek parça resmi SABİT çizilir. '
          'Kare dizisi dönüşün 1/simetri kadarını kaplar (EKS tablosu, `araclar/donati_veri.py`). Kareler `araclar/blender/` betikleriyle üretilir '
          '(`blender -b -P araclar/blender/donati_<ad>.py`), `araclar/donati_kare_ekle.py` `liste.js`\'e yalnız ekler. Sınama: `test/don4.test.mjs`.', '']
    return '\n'.join(s)


def istem():
    A = ['# Hayalet Avcıları: ülkeye özel hareketli donatılar için ChatGPT istem paketi (DN01–DN17)', '',
         'Hazırlandı: 2 Aralık 2026. Kullanıcının isteği: *"Ülkelere özgü hareketli harita donatılarını artıralım."*', '',
         'Tasarım, ülke başına 3 donatı listesi ve gerekçe: `gorsel/DONATI-SARTNAME.md`. Bu dosya `araclar/donati_veri.py` ile üretilir; elle düzenleme.', '',
         '## Kurallar', '',
         '- Bütün donatı görselleri ChatGPT\'den gelir; Claude çizmez, yalnız paftayı keser. Hareketi kod verir.',
         '- Pafta 1536 × 1024, saydam. **6 sütun × 3 satır** (hücre 256 × 341 px). Her satır bir ülke, her ülke 3 donatı, her donatı iki hücre:',
         '  sütunlar 1-2 birinci donatı (gövde, parça), 3-4 ikinci, 5-6 üçüncü. Gövde sabit nesnedir; parça onun hareketli parçasıdır.',
         '- Gövde hücresinde parçanın bağlanacağı yerde **düz saf macenta (#FF00FF) yuvarlak bir nokta** (~14 px) bulunur (teknik kayıt işareti;',
         '  kesici onu bulup siler). Parça gövdeye takılı çizilmez: gövde parçasız çizilir, nokta boş mafsalın yerini gösterir.',
         '- Parçalar gövdeyle **aynı ölçekte** çizilir (parça gövdenin üstünde ne kadar duracaksa o kadar büyük); gövde + parça birleşince hücreye',
         '  (yaklaşık 240 × 320 px) sığacak kadar küçük tutulur.',
         '- Bakış üstten 3/4 (yüksek), ışık sol üstten, gölge ve zemin yok (gövdenin kendi küçük tabanı hariç), yazı yok, bayrak yok, insan yok.',
         '- Codex bazı sözcükleri işlev tarifi sanıp reddedebilir; istemlerde yalnız "2D illustrated sprite art for a cute children\'s video game" dili kullanılır.', '',
         '## Üretim (bulut, Codex)', '', '```',
         'CODEX_ISTEM=CHATGPT-ISTEMI-DONATI.md CODEX_CIKIS=<kök>/hayalet-avcilari/gorsel/hamdonati \\', '  python3 araclar/codex_gorsel.py DN01 DN02', '```', '',
         'Ham paftalar `gorsel/hamdonati/<KOD>.png`. Codex aynı anda tek istek alır: paftalar sırayla üretilir.', '',
         '## Kesim', '',
         '`python3 araclar/gorsel_kes.py --ek DN01` (tablo: `DONATI_PAFTALAR`). Kesici macenta noktayı bulur; hücreleri bağlı bileşenlerle ayırır;',
         'gövde + parça birleşik yüksekliğini boy tablosunun 3 katına getirecek oranla ikisini birlikte küçültür; çıktı `donati-<kod küçük>-<n>-govde.webp` ve `-parca.webp`.', '',
         '## Paftalar', '']
    for p, uc in enumerate(SIRA):
        kod = f'DN{p + 1:02d}'
        A += [f'### {kod}: {", ".join(ULKE_AD[k] for k in uc)} (saydam, 3 satır × 6 hücre)', '']
        for sat, k in enumerate(uc, 1):
            A.append(f'Satır {sat}, {ULKE_AD[k]} ({k}): ' + '; '.join(f'{n}. {g[0]} ({g[1]})' for n, g in enumerate(D[k], 1)) + '.')
        ek = [f'`www/gorsel/ulke-{k}-1.webp`' for k in uc] + [f'`www/gorsel/yuva-{k.lower()}-1.webp`' for k in uc]
        A += ['', 'Ekler: ' + ', '.join(ek) + '.', '',
              'Kesim: ' + '; '.join(f'{sat}. satır `donati-{k.lower()}-{{1,2,3}}-{{govde,parca}}`' for sat, k in enumerate(uc, 1)) + '.', '']
        satirlar = []
        for sat, k in enumerate(uc, 1):
            satirlar.append(f'ROW {sat} ({ULKE_AD[k]}), cells left to right:')
            for n, (ad, tip, boy, gv, pc, ger) in enumerate(D[k], 1):
                c1, c2 = 2 * n - 1, 2 * n
                satirlar.append(f'   cell {c1}: BODY of the item "{ad}": {gv}. Drawn WITHOUT the moving part. A flat pure magenta (#FF00FF) round dot of about 14 px '
                                f'marks {NOKTA[tip]}.')
                satirlar.append(f'   cell {c2}: the MOVING PART alone: {pc}; {PARCA_KURAL[tip]}. No magenta in this cell.')
        A += ['```',
              'STYLE FOR THIS SHEET: match the attached game art exactly: the same cute, chunky, hand-painted 3D-cartoon look of a premium casual\n'
              'children\'s game, soft rounded shapes, clean dark outline of even weight, saturated but slightly moody colours, one soft light from\n'
              'the UPPER LEFT. The first three attached pictures are scenery of the country of each row and the last three are existing haunted\n'
              'spots in the same style: copy their rendering, scale and mood. All pictures are squashed into squares; do not copy their objects.\n'
              'Original art only: no existing game\'s, film\'s or brand\'s characters.', '',
              f'Sheet {kod}: ANIMATED COUNTRY PROPS for a cute children\'s video game (2D illustrated sprite art). Each prop is made of two separate\n'
              'pictures: a fixed BODY and one MOVING PART that the game later rotates, swings, floats, lifts or drops by code. TRANSPARENT\n'
              'background. No ground plane, NO cast shadows, no text, no letters, no numbers, no signs with writing, no flags, no logos, no people,\n'
              'no animals, no grid lines, no frames, no arrows. No religious buildings, no graves, no weapons.', '',
              'LAYOUT (very important: the sheet is cut by a machine). The 1536 x 1024 image is an INVISIBLE grid of 6 COLUMNS x 3 ROWS (each cell\n'
              '256 px wide and 341 px tall). Each ROW is ONE country with 3 props; each prop uses TWO neighbouring cells (body first, then moving\n'
              'part). Every item is ONE single connected object, centred in its cell, with at least 16 px of empty transparent space on every side.\n'
              'Items never touch, never overlap and never cross into a neighbouring cell. 18 items in total, nothing else. The body and its part are\n'
              'drawn at the SAME SCALE as if assembled, and each body fills its cell height about 80 percent. A body has its own small natural base\n'
              '(a few stones, grass tufts, sand or soil attached to it).', '', '\n'.join(satirlar), '```', '']
    return '\n'.join(A)


def js_veri():
    L = ['// Üretilen dosya: araclar/donati_veri.py (gorsel/DONATI-SARTNAME.md tablosunun oyun karşılığı). Elle düzenleme.',
         '// Ülke kodu → 3 donatı: ad, hareket türü (tip), gövdenin oyundaki yüksekliği (boy, px); tip "eks" ise + kare sayısı, dönüş simetrisi. Resimler donati-<kod küçük>-<n>-govde|parca.webp.',
         'const ULKE_DONATI_VERI = {']
    for uc in SIRA:
        for k in uc:
            L.append(f'  {k}: [' + ', '.join(f'["{g[0]}", "{g[1]}", {BOY[g[2]]}' + (f', {EKS[(k, n)][0]}, {EKS[(k, n)][1]}' if g[1] == 'eks' else '') + ']' for n, g in enumerate(D[k], 1)) + '],')
    L.append('};')
    return '\n'.join(L) + '\n'


if __name__ == '__main__':
    open(os.path.join(KOK, 'gorsel', 'DONATI-SARTNAME.md'), 'w', encoding='utf-8').write(sartname())
    open(os.path.join(KOK, 'gorsel', 'CHATGPT-ISTEMI-DONATI.md'), 'w', encoding='utf-8').write(istem())
    open(os.path.join(KOK, 'www', 'ulke-canli-donati-veri.js'), 'w', encoding='utf-8').write(js_veri())
    from collections import Counter
    print(Counter(g[1] for v in D.values() for g in v))
