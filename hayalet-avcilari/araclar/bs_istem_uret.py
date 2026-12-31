#!/usr/bin/env python3
# BS1 (kullanıcı: "ChatGPT ile her ülke için yirmişer adet yol bordürü ve kültürel çeşitli semboller üret ve harita düzenleyicinin
# kütüphanesine koy"): ülke başına 20 öğe = 10 yol bordürü parçası + 10 kültürel sembol, ülke başına TEK pafta (5 sütun × 4 satır).
# 51 ülke = BS01-BS51 (pafta kodu = BS + sıra). Ülke kodları ve sırası kutlama_istem_uret.py SAHNE ile aynı (cim_istem_uret.py gibi).
# Çıktı: gorsel/CHATGPT-ISTEMI-BS.md ve www/gorsel/bs-katalog.js (window.BS_KATALOG). Resmi ChatGPT çizer; kesim araclar/bs_kes.py.
# Üretim: CODEX_ISTEM=CHATGPT-ISTEMI-BS.md CODEX_CIKIS=gorsel/hambs python3 araclar/codex_gorsel.py BS01 ...
# Kesim: python3 araclar/bs_kes.py BS01 ...
import json, os
K = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
# (kod, ülke, bordür malzemesi, semboller 'İngilizce:Türkçe|...'; '*' ile başlayan sembol meshy:true — 3B'ye en uygun, tek parça)
ULKE = [
 ('TR', 'Turkey', 'warm limestone and turquoise Iznik tile accents',
  '*copper tea samovar:Semaver|tulip-shaped tea glass on a saucer:İnce belli çay bardağı|tray of sesame simit bread rings:Simit tepsisi|blue-white Iznik tile plate:İznik tabağı|long-necked saz lute:Bağlama|rolled kilim rug:Kilim|copper coffee pot cezve:Cezve|box of Turkish delight:Lokum kutusu|colorful mosaic glass lamp:Mozaik lamba|open backgammon board:Tavla'),
 ('UA', 'Ukraine', 'whitewashed stone with blue and yellow painted folk ornament and woven willow wattle',
  '*painted clay jug:Toprak testi|embroidered rushnyk towel:İşlemeli havlu|bandura string instrument:Bandura|tall sunflower:Ayçiçeği|bowl of varenyky dumplings:Varenik kasesi|round korovai bread:Korovay ekmeği|Petrykivka painted plate:Petrikivka tabağı|woven willow basket:Söğüt sepet|set of painted wooden spoons:Tahta kaşık takımı|bound wheat sheaf:Buğday demeti'),
 ('PL', 'Poland', 'red brick with grey granite cobble edging',
  '*Boleslawiec polka-dot ceramic teapot:Bolesławiec demliği|plate of pierogi:Pierogi tabağı|colorful wycinanki paper cutout:Wycinanki kâğıt oyması|polished amber stone:Kehribar taşı|obwarzanek bread ring:Obwarzanek simidi|carved Zakopane wooden chest:Zakopane sandığı|red accordion:Akordeon|crate of red apples:Elma kasası|basket of forest mushrooms:Mantar sepeti|decorated Torun gingerbread:Toruń zencefilli kurabiyesi'),
 ('DE', 'Germany', 'grey basalt cobblestone and dark half-timber beams',
  '*carved wooden cuckoo clock:Guguklu saat|soft pretzel:Bretzel|slice of Black Forest cake:Kara Orman pastası|wooden toy train:Tahta oyuncak tren|plate of sausage with mustard:Sosis tabağı|potted edelweiss:Edelweiss saksısı|half-timbered house miniature:Fachwerk ev maketi|lidded stoneware jug:Kapaklı taş sürahi|decorated Schultuete school cone:Okul külahı|iced gingerbread heart cookie:Zencefilli kalp kurabiye'),
 ('GB', 'United Kingdom', 'red brick with black cast-iron railings and clipped boxwood',
  '*red telephone box miniature:Kırmızı telefon kulübesi|red pillar post box:Kırmızı posta kutusu|teapot with teacup:Çaydanlık ve fincan|fish and chips in a paper cone:Fish and chips külahı|black umbrella:Şemsiye|scone with jam and cream:Reçelli çörek|red double-decker bus toy:Çift katlı otobüs oyuncağı|bowler hat:Melon şapka|folded tartan wool blanket:Ekose battaniye|cricket bat and ball:Kriket sopası ve topu'),
 ('FR', 'France', 'pale cream limestone with dark green wrought iron',
  'Eiffel Tower miniature:Eyfel Kulesi maketi|basket of baguettes:Baget sepeti|plate of croissants:Kruvasan tabağı|red beret:Bere|cheese board:Peynir tahtası|lavender bunch:Lavanta demeti|box of macarons:Makaron kutusu|bistro table with two chairs:Kafe masası|bicycle with front basket:Sepetli bisiklet|*copper cooking pot:Bakır tencere'),
 ('IT', 'Italy', 'warm travertine with terracotta brick caps',
  '*espresso moka pot:Moka demliği|pizza on a wooden peel:Pizza küreği|bowl of pasta:Makarna kasesi|gelato cone:Dondurma külahı|gondola miniature:Gondol maketi|mandolin:Mandolin|olive oil cruet:Zeytinyağı şişesi|potted lemon tree:Limon ağacı saksısı|scooter toy:Skuter oyuncağı|Murano glass vase:Murano cam vazo'),
 ('ES', 'Spain', 'sandy stone with blue and white azulejo tiles',
  'Valencian paella pan:Paella tavası|folding flamenco fan:Yelpaze|Spanish guitar:İspanyol gitarı|pair of castanets:Kastanyet|cured ham leg on a stand:Jamón ayağı|cup of churros with chocolate:Churros kabı|*clay botijo water jug:Botijo testisi|potted olive tree:Zeytin ağacı saksısı|crate of oranges:Portakal kasası|La Mancha windmill miniature:La Mancha yel değirmeni'),
 ('MA', 'Morocco', 'ochre rammed earth with green zellige tile trim',
  '*clay tagine pot:Tajin|silver mint tea pot:Nane çaydanlığı|pierced brass lantern:Pirinç fener|round leather pouf:Deri puf|pair of babouche slippers:Babuç terlik|zellige tile fountain miniature:Zellige çeşme|tray of spice cones:Baharat konisi tepsisi|rolled Berber rug:Berberi halısı|painted ceramic bowl:Boyalı seramik kâse|bowl of dates:Hurma kasesi'),
 ('DZ', 'Algeria', 'sun-baked sandstone with white plaster and blue trim',
  '*couscous steamer pot:Kuskus tenceresi|stack of kesra flatbread:Kesra ekmeği|painted Kabyle pottery jug:Kabil testisi|Kabyle silver brooch with coral:Kabil gümüş broşu|mandole lute:Mandol|potted young date palm:Hurma fidanı|plate of makroud pastries:Makrut tatlısı|Tuareg leather bag:Tuareg deri çanta|engraved brass tray:Pirinç tepsi|palm-fiber basket:Hurma lifi sepet'),
 ('CI', 'Ivory Coast', 'red laterite stone with woven raffia accents',
  '*djembe drum:Cembe davulu|basket of cocoa pods:Kakao meyvesi sepeti|plate of alloco fried plantain:Alloko tabağı|bowl of attieke:Atyeke kasesi|Korhogo painted cloth with geometric motifs:Korhogo kumaşı|raffia hand fan:Rafya yelpaze|pineapple:Ananas|woven market basket:Örgü pazar sepeti|calabash bowl:Su kabağı kâse|carved Senufo wooden stool:Senufo taburesi'),
 ('GH', 'Ghana', 'red laterite blocks with kente-pattern painted trim',
  '*carved Ashanti wooden stool:Aşanti taburesi|rolled kente cloth:Kente kumaşı|bowl of fufu with soup:Fufu kasesi|talking drum:Konuşan davul|pile of cocoa pods:Kakao meyveleri|carved adinkra stamp:Adinkra mührü|pot of jollof rice:Jollof pilavı tenceresi|beaded bracelet:Boncuk bilezik|oware board game:Oware oyunu|cone of fried plantain:Kızarmış muz külahı'),
 ('NG', 'Nigeria', 'red laterite brick with indigo adire-pattern painted caps',
  '*clay water pot:Toprak su küpü|folded indigo adire cloth:Adire kumaşı|gele headwrap fabric:Gele başlık|shekere gourd rattle:Şekere|bowl of pounded yam:Döğme yam kasesi|suya skewers on a plate:Suya şişleri|embroidered agbada robe on a hanger:Agbada kaftanı|coral bead necklace:Mercan boncuk kolye|jar of chin-chin snacks:Çinçin kavanozu|groundnut pyramid:Yer fıstığı piramidi'),
 ('CD', 'DR Congo', 'dark volcanic stone with bamboo pole edging',
  '*likembe thumb piano:Likembe|Kuba raffia cloth:Kuba kumaşı|pot of pondu cassava leaves:Pondu tenceresi|chikwangue cassava bread bundle:Şikvang manyok ekmeği|carved wooden stool:Oymalı tabure|banana bunch:Muz salkımı|woven fishing basket:Örgü balık sepeti|coffee bean sack:Kahve çuvalı|rumba guitar:Rumba gitarı|jar of red palm oil:Hurma yağı kavanozu'),
 ('AO', 'Angola', 'red sandstone with whitewashed colonial trim',
  '*muamba stew pot:Muamba tenceresi|marimba:Marimba|hungu musical bow:Hungu yayı|welwitschia plant:Velviçya bitkisi|bowl of funge:Funge kasesi|baobab tree miniature:Baobab ağacı|folded pano fabric:Pano kumaşı|sisal basket:Sisal sepet|wire toy car:Telden oyuncak araba|palm leaf hand fan:Palmiye yelpaze'),
 ('ZA', 'South Africa', 'sandstone with colourful Ndebele geometric painted trim',
  '*three-legged potjie pot:Potjie tenceresi|potted king protea flower:Protea saksısı|vuvuzela horn:Vuvuzela|Ndebele beaded necklace:Ndebele boncuk kolye|rooibos tea pot:Rooibos çaydanlığı|braai grill:Braai mangalı|biltong on a board:Biltong tahtası|Zulu woven basket:Zulu sepeti|rugby ball:Ragbi topu|Table Mountain miniature:Masa Dağı maketi'),
 ('MZ', 'Mozambique', 'coral stone with whitewashed lime and palm-wood posts',
  '*jar of piri-piri chili sauce:Piri piri kavanozu|folded capulana fabric:Kapulana kumaşı|timbila xylophone:Timbila|Makonde ebony bowl:Makonde abanoz kâse|bowl of cashew nuts:Kaju kasesi|green coconut:Hindistan cevizi|dhow sailboat miniature:Dau yelkenlisi|woven straw hat:Hasır şapka|pot of matapa cassava leaves:Matapa tenceresi|basket of pao bread rolls:Pão ekmeği sepeti'),
 ('MG', 'Madagascar', 'grey granite with red laterite and raffia twine',
  '*valiha tube zither:Valiha|bundle of vanilla pods:Vanilya çubukları|raffia basket:Rafya sepet|folded lamba scarf:Lamba şalı|bowl of rice with laoka:Laokalı pilav kasesi|Antaimoro flower paper:Antaimoro kâğıdı|potted traveller palm:Yolcu palmiyesi|pile of colorful gemstones:Değerli taş yığını|lychee bunch:Liçi salkımı|carved rosewood box:Gül ağacı kutu'),
 ('TZ', 'Tanzania', 'coral rag stone with carved dark wood and brass studs',
  '*carved Zanzibar door miniature:Zanzibar kapısı maketi|Tingatinga painting of flowers:Tinga tinga tablosu|folded kanga fabric:Kanga kumaşı|baskets of cloves and cinnamon:Baharat sepetleri|Mount Kilimanjaro miniature:Kilimanjaro maketi|bao board game:Bao oyunu|bowl of ugali:Ugali kasesi|tanzanite gemstone:Tanzanit taşı|stack of chapati:Çapati yığını|carved ebony walking stick:Abanoz baston'),
 ('UG', 'Uganda', 'red murram brick with papyrus reed edging',
  '*engoma drum:Engoma davulu|bunch of matoke plantains:Matoke muzu|folded bark cloth:Ağaç kabuğu kumaşı|rolex chapati egg roll:Rolex dürüm|adungu bow harp:Adungu arpı|lidded woven basket:Kapaklı örgü sepet|coffee branch with red cherries:Kahve dalı|gomesi dress on a hanger:Gomesi elbisesi|papyrus mat:Papirüs hasır|clay cooking pot:Toprak tencere'),
 ('KE', 'Kenya', 'grey stone with red and blue Maasai beadwork trim',
  '*carved soapstone bowl:Sabuntaşı kâse|Maasai beaded collar:Masai boncuk yaka|kiondo sisal bag:Kiondo çanta|folded red shuka blanket:Şuka battaniye|nyama choma grill:Nyama choma ızgarası|plate of ugali and sukuma wiki:Sukuma tabağı|basket of tea leaves:Çay yaprağı sepeti|matatu minibus toy:Matatu minibüs oyuncağı|acacia tree miniature:Akasya ağacı|plate of mandazi:Mandazi tabağı'),
 ('ET', 'Ethiopia', 'dark basalt with colourful woven basket-pattern trim',
  '*jebena clay coffee pot:Cebena kahve demliği|woven mesob basket table:Mesob sepeti|injera platter:İnjera tabağı|krar lyre:Krar|tray of small coffee cups:Kahve fincanı tepsisi|folded habesha cloth:Habeşa kumaşı|masenqo one-string fiddle:Masenko|teff sheaf:Tef demeti|coffee roasting pan:Kahve kavurma tavası|jar of berbere spice:Berbere baharatı'),
 ('SD', 'Sudan', 'sand-coloured mud brick with white lime plaster',
  '*jabana coffee pot:Cabana kahve demliği|folded tobe fabric:Tobe kumaşı|bowl of ful medames:Ful kasesi|stack of kisra bread:Kisra ekmeği|jug of karkade hibiscus drink:Karkade sürahisi|pieces of gum arabic:Arap zamkı|angareeb rope bed:Angarib yatağı|basket of dates:Hurma sepeti|tanbur lyre:Tanbur lir|clay zir water jar:Zir su küpü'),
 ('EG', 'Egypt', 'sandstone blocks with carved papyrus-column details',
  '*pyramid miniature:Piramit maketi|papyrus painting of lotus flowers:Papirüs resmi|bowl of koshari:Koşari kasesi|felucca sailboat:Felucca yelkenlisi|alabaster vase:Kaymaktaşı vazo|tarboush hat:Tarbuş|darbuka drum:Darbuka|basket of baladi bread:Ayş baladi ekmeği|potted blue lotus:Nilüfer saksısı|engraved copper tray:Bakır tepsi'),
 ('YE', 'Yemen', 'honey-brown stone with white gypsum window trim',
  '*Sanaa tower house miniature:Sana kule evi maketi|sack of Mocha coffee beans:Muha kahvesi çuvalı|jar of sidr honey:Sidr balı kavanozu|bint al-sahn honey cake:Bint es-sahn tatlısı|stone saltah pot:Selta taş çömleği|qamariya stained glass window:Kameriye penceresi|qanbus lute:Kanbus udu|Tihama straw sun hat:Tihame hasır şapkası|silver filigree box:Gümüş telkari kutu|dragon blood tree:Ejder kanı ağacı'),
 ('SA', 'Saudi Arabia', 'cream sandstone with Najdi triangle-pattern trim',
  '*dallah coffee pot:Dallah|set of finjan cups:Fincan seti|platter of dates:Hurma tabağı|plate of kabsa rice:Kabsa tabağı|Al Sadu woven cushion:Sadu minderi|palm frond basket:Hurma yaprağı sepet|ornate perfume bottle:Ud parfüm şişesi|desert tent miniature:Çöl çadırı|carved Najdi wooden door:Necd kapısı|date palm:Hurma ağacı'),
 ('PS', 'Palestine', 'pale limestone with olive-wood caps',
  '*Hebron blown glass vase:El Halil cam vazo|clay olive oil jar:Zeytinyağı küpü|bowl of zaatar:Zahter kasesi|tatreez embroidered cushion:Tatriz minderi|maqluba pot:Maklube tenceresi|tray of knafeh:Künefe tepsisi|olive tree:Zeytin ağacı|stack of Nablus olive oil soap:Nablus sabunu|painted ceramic plate:Boyalı seramik tabak|crate of Jaffa oranges:Yafa portakal kasası'),
 ('IQ', 'Iraq', 'yellow brick with turquoise glazed tile caps',
  '*mudhif reed house miniature:Mudhif kamış evi|plate of kleicha date cookies:Kliça kurabiyesi|Iraqi oud:Irak udu|tray of istikan tea glasses:İstikan çay tepsisi|basket of samoon bread:Samun ekmeği|pot of dolma:Dolma tenceresi|blue glazed brick panel with rosettes:Mavi çini pano|ancient clay jar:Kil küp|mashoof reed boat:Meşhuf kayığı|bowl of fresh figs:İncir kasesi'),
 ('IR', 'Iran', 'beige brick with blue and turquoise Persian tile inlay',
  '*khatam inlaid wooden box:Hatemkâri kutu|rolled Persian carpet:İran halısı|tar lute:Tar|saffron rice with tahdig:Tahdig pilavı|bowl of pistachios:Antep fıstığı kasesi|qalamkar printed cloth:Kalemkâr kumaş|minakari enamel plate:Mineli tabak|tea glass with nabat sugar stick:Nabat şekerli çay|badgir windcatcher miniature:Rüzgâr kulesi maketi|box of gaz nougat:Gez helvası kutusu'),
 ('UZ', 'Uzbekistan', 'sand brick with cobalt-blue majolica tile trim',
  '*plov kazan cauldron:Pilav kazanı|suzani embroidery:Suzani işlemesi|stamped non bread:Non ekmeği|blue Rishtan ceramic bowl:Rişton seramik kâse|embroidered doppi cap:Doppi takke|folded atlas ikat silk:Atlas ipek kumaş|dutar lute:Dutar|ripe melon:Kavun|teapot with piala cups:Çaynek ve piyale|carved wooden column miniature:Oymalı ahşap sütun'),
 ('AF', 'Afghanistan', 'rough fieldstone with lapis-blue painted caps',
  '*Istalif blue pottery jug:İstalif testisi|rubab lute:Rebab|rolled Afghan carpet:Afgan halısı|plate of Kabuli pulao:Kabili pilav tabağı|naan flatbread:Nan ekmeği|lapis lazuli stone:Lacivert taşı|paper kite:Uçurtma|bowl of dried apricots:Kuru kayısı kasesi|pakol wool cap:Pakol şapka|mantu steamer:Mantı buharlığı'),
 ('PK', 'Pakistan', 'red sandstone with Multani blue and white tile trim',
  '*truck art painted kettle:Süslü çaydanlık|Multani blue pottery vase:Multan mavi vazosu|folded ajrak shawl:Acrak şalı|embroidered khussa shoes:Hussa ayakkabı|pot of biryani:Biryani tenceresi|plate of jalebi:Celebi tatlısı|kulhar clay tea cup:Kulhar çay bardağı|colorful truck art toy:Süslü kamyon oyuncağı|rilli patchwork quilt:Rilli yorganı|basket of mangoes:Mango sepeti'),
 ('IN', 'India', 'pink sandstone with carved jali lattice caps',
  '*pair of tabla drums:Tabla|sitar:Sitar|chai kettle with glasses:Çay ocağı|round masala spice box:Baharat kutusu|patang kite:Patang uçurtma|auto rickshaw toy:Riksha oyuncağı|thali plate:Thali tabağı|block-printed fabric:Blok baskı kumaş|embroidered jutti shoes:Cutti ayakkabı|plate of samosas:Samosa tabağı'),
 ('BD', 'Bangladesh', 'red clay brick with jute rope edging',
  '*clay water pot:Toprak çömlek|jute bag:Jüt çanta|nakshi kantha quilt:Nakşi kantha yorganı|ektara one-string lute:Ektara|folded jamdani fabric:Camdani kumaş|clay cup of mishti doi:Mişti doi kabı|bowl of rosogolla:Rosogolla tatlısı|shapla water lily:Şapla nilüferi|plate of pitha cakes:Pitha keki|painted rickshaw art panel:Rikşa sanatı panosu'),
 ('MM', 'Myanmar', 'red brick with gilded teak wood caps',
  '*lacquerware box:Lake kutu|thanaka log with grinding stone:Tanaka odunu|folded longyi fabric:Longyi kumaşı|bowl of mohinga:Mohinga kasesi|saung harp:Saung arpı|paper parasol:Kâğıt şemsiye|bowl of lahpet tea leaf salad:Lahpet salatası|chinlone rattan ball:Çinlon topu|carved teak cart:Tik ağacı araba|jade stone:Yeşim taşı'),
 ('TH', 'Thailand', 'white stone with red and gold lacquered caps',
  '*tuk-tuk toy:Tuk tuk oyuncağı|plate of pad thai:Pad thai tabağı|mango sticky rice:Mangolu yapışkan pilav|Bo Sang paper umbrella:Bo Sang şemsiyesi|ranat xylophone:Ranat ksilofon|sticky rice basket:Yapışkan pilav sepeti|longtail boat miniature:Uzun kuyruklu tekne|benjarong porcelain jar:Bencarong porseleni|potted orchid:Orkide saksısı|triangle cushion:Üçgen yastık'),
 ('MY', 'Malaysia', 'grey granite with Peranakan pastel tile trim',
  '*rantang tiffin carrier:Rantang sefertası|wau bulan kite:Vau uçurtma|folded songket fabric:Songket kumaşı|nasi lemak packet:Nasi lemak paketi|satay skewers:Satay şişleri|gasing spinning top:Gasing topacı|two mugs of teh tarik:Teh tarik bardakları|kompang frame drum:Kompang def|pitcher plant:Testi bitkisi|durian fruit:Durian'),
 ('ID', 'Indonesia', 'volcanic andesite stone with carved teak trim',
  '*kendang drum:Kendang davulu|folded batik cloth:Batik kumaş|angklung:Angklung|plate of nasi goreng:Nasi goreng|tumpeng rice cone:Tumpeng pilav konisi|becak toy:Becak oyuncağı|rattan chair:Rattan sandalye|jamu herbal bottles:Camu bitki şişeleri|jar of krupuk crackers:Kerupuk kavanozu|tongkonan house miniature:Tongkonan evi'),
 ('PH', 'Philippines', 'white coral stone with capiz shell inlay',
  '*jeepney toy:Cipni oyuncağı|capiz shell window panel:Kapiz pencere|banig woven mat:Banig hasırı|glass of halo-halo:Halo halo|pot of adobo:Adobo tenceresi|sungka board game:Sungka oyunu|bahay kubo hut miniature:Bahay kubo kulübesi|salakot hat:Salakot şapka|bandurria:Banduria|bowl of calamansi:Kalamansi kasesi'),
 ('VN', 'Vietnam', 'grey stone with red lacquer and bamboo edging',
  '*phin coffee filter on a cup:Fin kahve süzgeci|non la conical hat:Non la şapka|bowl of pho:Pho kasesi|banh mi sandwich:Banh mi|dan bau monochord:Dan bau|ao dai on a hanger:Ao dai|Hoi An silk lantern:Hoi An feneri|round basket boat:Sepet kayık|square banh chung cake:Banh chung keki|bowl of dragon fruit:Ejder meyvesi kasesi'),
 ('CN', 'China', 'grey brick with red-lacquer posts and green glazed tile caps',
  '*Yixing clay teapot:Yixing demliği|red paper lantern:Kırmızı fener|bamboo steamer with dumplings:Buharlıkta mantı|folding silk fan:İpek yelpaze|guzheng zither:Guzheng|bowl of noodles with chopsticks:Erişte kasesi|blue and white porcelain vase:Mavi beyaz porselen vazo|red Chinese knot:Kırmızı Çin düğümü|wooden abacus:Abaküs|box of mooncakes:Ay keki kutusu'),
 ('KR', 'South Korea', 'pale granite with dark hanok wood beams',
  '*onggi clay jar:Onggi küpü|bowl of kimchi:Kimçi kasesi|stone bowl of bibimbap:Bibimbap kasesi|gayageum zither:Gayageum|hanbok on a hanger:Hanbok|yut board game:Yut oyunu|hanok house miniature:Hanok maketi|celadon vase:Seladon vazo|norigae tassel:Norigae püskülü|plate of tteok rice cakes:Tteok pirinç keki'),
 ('JP', 'Japan', 'grey granite with dark cedar wood and bamboo fence trim',
  '*cast iron tetsubin teapot:Tetsubin demliği|sushi plate:Suşi tabağı|bento box:Bento kutusu|wagasa paper umbrella:Vagasa şemsiye|bonsai tree:Bonsai|shamisen:Şamisen|kendama toy:Kendama|furoshiki wrapped bundle:Furoşiki bohça|bowl of ramen:Ramen kasesi|pair of geta sandals:Geta takunyası'),
 ('RU', 'Russia', 'grey granite with carved painted wood trim',
  '*Gzhel blue-white teapot:Gjel çaydanlığı|balalaika:Balalayka|Khokhloma painted bowl:Hohloma kasesi|bowl of pelmeni:Pelmeni kasesi|stack of blini:Blini|pair of valenki felt boots:Valenki keçe çizme|ushanka fur hat:Uşanka şapka|birch bark box:Huş kabuğu kutu|Pavlovo Posad floral shawl:Pavlovo Posad şalı|izba wooden house miniature:İzba maketi'),
 ('CA', 'Canada', 'grey granite with split-rail cedar timber',
  '*maple syrup jug:Akçaağaç şurubu sürahisi|wooden canoe:Kano|hockey stick and puck:Hokey sopası ve diski|bowl of poutine:Poutine|knitted tuque:Ponponlu bere|pair of snowshoes:Kar ayakkabısı|log cabin miniature:Kütük kulübe|red maple leaves:Kırmızı akçaağaç yaprakları|plate of butter tarts:Tereyağlı tart|inukshuk stone cairn:İnukşuk taş yığını'),
 ('US', 'United States', 'concrete curb with white picket fence and red brick',
  '*retro jukebox:Jukebox|hot dog:Sosisli sandviç|baseball glove and ball:Beyzbol eldiveni|cowboy hat:Kovboy şapkası|apple pie:Elmalı turta|rural mailbox:Posta kutusu|yellow taxi toy:Sarı taksi oyuncağı|banjo:Banjo|popcorn bucket:Patlamış mısır kovası|stack of pancakes:Pankek yığını'),
 ('MX', 'Mexico', 'pink cantera stone with Talavera tile trim',
  '*stone molcajete:Molcajete havanı|sombrero:Sombrero|star pinata:Pinyata|plate of tacos:Taco tabağı|pair of maracas:Marakas|Talavera vase:Talavera vazo|papel picado paper banner:Papel picado süsü|potted nopal cactus:Nopal kaktüsü|folded sarape blanket:Sarape battaniye|basket of corn tortillas:Tortilla sepeti'),
 ('CO', 'Colombia', 'light stone with colourful painted colonial trim',
  '*chiva bus toy:Çiva otobüsü oyuncağı|sombrero vueltiao:Vueltiao şapkası|Wayuu mochila bag:Vayuu çantası|plate of arepas:Arepa tabağı|cup of Colombian coffee:Kolombiya kahvesi fincanı|emerald gemstone:Zümrüt|Quindio wax palm miniature:Balmumu palmiyesi|tiple guitar:Tiple gitarı|bandeja paisa plate:Bandeja paisa|basket of tropical fruits:Tropik meyve sepeti'),
 ('PE', 'Peru', 'fitted Inca stone blocks',
  '*Chulucanas ceramic pot:Chulucanas çömleği|chullo knit hat:Çullo bere|charango:Çarango|bowl of ceviche:Ceviche kasesi|colorful Andean woven textile:Dokuma kumaş|basket of native potatoes:Patates sepeti|siku pan flute:Siku flütü|totora reed boat:Totora kamış kayığı|cajon box drum:Kahon|purple corn cobs:Mor mısır'),
 ('BR', 'Brazil', 'black and white wave-pattern Portuguese mosaic pavement stones',
  '*soccer ball:Futbol topu|acai bowl:Açaí kasesi|pandeiro tambourine:Pandeiro|pot of feijoada:Feijoada tenceresi|green coconut with a straw:Hindistan cevizi suyu|pair of flip-flops:Parmak arası terlik|tray of brigadeiros:Brigadeiro tepsisi|basket of pao de queijo:Peynirli ekmek sepeti|striped hammock:Hamak|Sugarloaf Mountain miniature:Şeker Tepesi maketi'),
 ('AR', 'Argentina', 'light granite with black wrought iron and terracotta',
  '*mate gourd with bombilla:Mate kabağı|plate of empanadas:Empanada tabağı|bandoneon:Bandoneon|asado grill:Asado ızgarası|jar of dulce de leche:Dulce de leche kavanozu|box of alfajores:Alfajor kutusu|woven poncho:Panço|fileteado ornament panel:Fileteado süs panosu|tango shoes:Tango ayakkabısı|bowl of chimichurri:Chimichurri kasesi'),
]
BORDUR = [
 ('straight curb segment', 'Düz bordür'), ('curved curb segment', 'Kavisli bordür'), ('corner piece', 'Köşe parçası'),
 ('end cap', 'Bitiş başlığı'), ('low wall segment', 'Alçak duvar'), ('fence segment', 'Çit parçası'),
 ('hedge or planted border', 'Çalı bordürü'), ('bollard or short post', 'Kısa direk'), ('street lamp', 'Sokak lambası'),
 ('gate pillar', 'Kapı ayağı'),
]
SEMBOL = {}
for k, _, _, s in ULKE:
    liste = []
    for x in s.split('|'):
        en, tr = x.lstrip('*').split(':')
        liste.append((en.strip(), tr.strip(), x.startswith('*')))
    SEMBOL[k] = liste
assert len(ULKE) == 51 and len({u[0] for u in ULKE}) == 51
for k, l in SEMBOL.items():
    assert len(l) == 10 and sum(m for _, _, m in l) == 1, k
    assert len({t for _, t, _ in l} | {t for _, t in BORDUR}) == 20, k
BAS = '''# Hayalet Avcıları: ülkeye özgü yol bordürleri ve kültürel semboller (BS1) için ChatGPT / Codex istem paketi

Kullanıcı: "ChatGPT ile her ülke için yirmişer adet yol bordürü ve kültürel çeşitli semboller üret ve harita düzenleyicinin
kütüphanesine koy". Bu dosyayı `araclar/bs_istem_uret.py` üretir (elle düzenleme; betiği değiştir). Ülke başına TEK pafta,
5 sütun × 4 satır = 20 hücre: 1-10 yol bordürü parçaları, 11-20 kültürel semboller. Kesim `araclar/bs_kes.py`
(`www/gorsel/bord-<KOD>-01..10.webp`, `semb-<KOD>-01..10.webp`); katalog `www/gorsel/bs-katalog.js`.

'''
CERCEVE = ('ONE image 1536x1024, pure flat white #FFFFFF background (no gradient, no shadow on the background), 20 cells in a '
           '5 columns x 4 rows grid separated by white gutters ~24 px and a white outer margin, no frames, no captions, no text, '
           'no numbers. Rows 1-2 (cells 1-10): modular ROAD BORDER / path edging pieces typical of {ad}, made of {mal}, each a '
           'separate object seen from the same 3/4 top-down game camera, sized to fill ~80% of its cell width. Rows 3-4 '
           '(cells 11-20): 10 different everyday CULTURAL symbol objects of {ad} (crafts, food stall props, instruments, '
           'architecture miniatures, plants, toys, household items), everyday, positive, culturally neutral, recognizable; '
           'strictly NO people, NO faces, NO flags, NO religious items or buildings, NO weapons, NO text/letters, NO animals '
           'except as small pattern motifs. Style: premium casual mobile game, soft cel shading, 3 px dark outline #1a1030, '
           'light from top-left, no ground patch, no cast shadow, each object fully inside its cell, same scale and camera in '
           'every cell. Do not copy any existing game, film or brand.')
out = [BAS]
katalog = {}
for s, (k, ad, mal, _) in enumerate(ULKE, 1):
    kod = f'BS{s:02d}'
    satir = [f'- Cell {i + 1} (row {i // 5 + 1}, column {i % 5 + 1}): {en}, {mal}.' for i, (en, _) in enumerate(BORDUR)]
    satir += [f'- Cell {i + 11} (row {(i + 10) // 5 + 1}, column {(i + 10) % 5 + 1}): {en}.' for i, (en, _, _) in enumerate(SEMBOL[k])]
    out.append(f'### {kod}: {k} — {ad}\n\n```\nSheet {kod} ({ad}): ' + CERCEVE.format(ad=ad, mal=mal) + '\n' + '\n'.join(satir) + '\n```\n')
    katalog[k] = ([{'ad': tr, 'tur': 'bordur', 'gorsel': f'bord-{k}-{i + 1:02d}', 'meshy': False} for i, (_, tr) in enumerate(BORDUR)] +
                  [{'ad': tr, 'tur': 'sembol', 'gorsel': f'semb-{k}-{i + 1:02d}', 'meshy': m} for i, (_, tr, m) in enumerate(SEMBOL[k])])
os.makedirs(f'{K}/gorsel', exist_ok=True)
os.makedirs(f'{K}/www/gorsel', exist_ok=True)
open(f'{K}/gorsel/CHATGPT-ISTEMI-BS.md', 'w', encoding='utf-8').write('\n'.join(out))
open(f'{K}/www/gorsel/bs-katalog.js', 'w', encoding='utf-8').write(
    '// BS1: harita düzenleyici kütüphanesi için ülke bordür/sembol kataloğu; araclar/bs_istem_uret.py üretir (elle düzenleme).\n'
    'window.BS_KATALOG = ' + json.dumps(katalog, ensure_ascii=False) + ';\n')
print(len(ULKE), 'ülke,', len(ULKE), 'pafta,', len(ULKE) * 20, 'öğe')
