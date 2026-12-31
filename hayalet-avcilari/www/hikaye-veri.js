/* ============================================================
   HAYALET AVCILARI — DÜNYA TURU HİKÂYESİ: METİNLER (3.21.0)
   Yazar: ChatGPT. Kaynak: hikaye-taslaklari/chatgpt/ (araclar/hikaye_derle.py üretir; elle düzenleme).
   Şartname: HIKAYE.md. Bu dosya yalnız veri içerir; kurallar ve arayüz hikaye.js'te.
   Satır: { k: "anlatici" | "gezgin" | "arkadas" | "katilan", m: metin }. Cümle içinde avcı adı geçmez.
   ============================================================ */
// Katılış sırası (gezgin listeden çıkarılır) ve katılış ülkelerinin rota sırası
const HIKAYE_AVCI_SIRASI = ["kinkin", "veryi", "kornet", "mark", "kent", "ponko", "gul", "rani", "beti", "fanatik", "silsen", "sercin"];
const HIKAYE_KATILIS_ULKE = [3,  7,  11,  15,  19,  23,  27,  31,  35,  39,  43];
// Ödül
const HIKAYE_BILMECE_PARA = 100, HIKAYE_BILMECE_ELMAS = 2;

const HIKAYE_KATILIS = {
  kinkin: [
    { k: "katilan", m: t("Vızz! Bir şey mi dedin? Fren sesinden duyamadım!") },
    { k: "gezgin", m: t("Dünyayı dolaşacağım, dedim. Sen hep böyle hızlı mısın?") },
    { k: "katilan", m: t("İlk hayaletimi bisikletle kovaladığım günden beri! Bir saniye... Dünya turu mu dedin?") },
    { k: "gezgin", m: t("Evet! Önden koşup yolunu kaybetmiş hayaletleri bulmaya var mısın?") },
    { k: "katilan", m: t("Varım! Bağcıklarım sıkı, enerji tabancam dolu. İlk durağa kadar yarışalım mı?") },
    { k: "gezgin", m: t("Olur da önce şu freni biraz yağlayalım. Kulaklarım hâlâ çınlıyor!") },
  ],
  veryi: [
    { k: "katilan", m: t("Hele dur, şu çekici bir yere koyayım da rahat rahat konuşalım.") },
    { k: "gezgin", m: t("Of! Yer titredi. Bunu bütün gün tek elle mi taşıyorsun?") },
    { k: "katilan", m: t("Eh, dedemin demirci dükkânında büyüdüm. Alıştım artık. Ver, çantanı da alayım.") },
    { k: "gezgin", m: t("Yalnız ben dünyayı dolaşmaya gidiyorum. O çantayı epey taşıman gerekecek!") },
    { k: "katilan", m: t("Biraz yavaş yürürüm. Sana uyarsa yolun yarısında çanta bende, yarısında sende.") },
    { k: "gezgin", m: t("Anlaştık. Çekiç de yolun tamamında sende kalsın!") },
  ],
  kornet: [
    { k: "katilan", m: t("Şşş... Şu uzaktaki minik hayalete el sallar mısın?") },
    { k: "gezgin", m: t("Hangi tarafa? Şu an tek görebildiğim kabarık mor tüyler.") },
    { k: "katilan", m: t("Ah, pardon. Şöyle yanıma geç. Şimdi kristal asamın ucundan bak.") },
    { k: "gezgin", m: t("Aa, o da iki eliyle birden el sallıyor! Kim bilir kaç tanesini görmeden geçtim.") },
    { k: "katilan", m: t("Dilersen ben de geleyim. Sihirle en uzaktakini bile bulurum. İlk selamı sen verirsin.") },
    { k: "gezgin", m: t("Seve seve! Bak, hâlâ sallıyor. Gidip biraz sohbet edelim mi?") },
  ],
  mark: [
    { k: "katilan", m: t("Dur dur dur! O haritanın köşesinde az önce bir şey parladı. Hazine mi arıyorsun?") },
    { k: "gezgin", m: t("Haritada saklı hatıraları arıyorum. Ufacık bir parıltıyı nasıl gördün?") },
    { k: "katilan", m: t("Hazine avcısıyım! Bir para yere düşerken daha sesini duymadan kaparım. Çantamı açsana.") },
    { k: "gezgin", m: t("Pusula, üç harita... Geri kalan her şey yeniyor galiba?") },
    { k: "katilan", m: t("Yedek pusulayı saymazsak evet. Beni de yanına alırsan sandviçlerin yarısı senin!") },
    { k: "gezgin", m: t("Gel tabii! Yalnız şu peynirlinin altından bir harita daha çıktı.") },
  ],
  kent: [
    { k: "katilan", m: t("Şu hayaletin yanına biraz otursak olur mu?") },
    { k: "gezgin", m: t("Olur. Az önce evini sordum. Başını eğip öylece kaldı.") },
    { k: "katilan", m: t("Ben de öyle yapmıştım. Hayaletlerin dünyasında kaybolduğumda.") },
    { k: "gezgin", m: t("Oradan geri dönmeyi başaran tek çocuk sen misin? Nasıl yardım edebiliriz ona?") },
    { k: "katilan", m: t("Önce biraz yanında kalalım. Sonra ben de sizinle gelirim. Dönüş yolunu birlikte ararız.") },
    { k: "gezgin", m: t("Tamam. Bak, sana yer açtı bile.") },
  ],
  ponko: [
    { k: "katilan", m: t("Selam yolcu! Şu koca şapkanın altına bir de sen sığarsın. Biraz gölge ister misin?") },
    { k: "gezgin", m: t("Sağ ol! Aa, burada bir hayalet de varmış.") },
    { k: "katilan", m: t("Bizim kasabadan beri peşimde. Şerif oldum olalı ilk kez biri şapkamın altında uyukluyor.") },
    { k: "gezgin", m: t("Belki de evinin yolunu arıyordur. Dünyayı dolaşıp kaybolanlara yardım edeceğiz. Gelir misin?") },
    { k: "katilan", m: t("Şerif yıldızımı bir parlatayım, hemen çıkalım! Haydi bakalım, ufaklık uyanmış mı?") },
    { k: "gezgin", m: t("Yok, hâlâ horluyor. Şapkanı sıkı tut da rüzgâr keyfini bozmasın!") },
  ],
  gul: [
    { k: "katilan", m: t("Senden küçük bir ricam var. Tacımı bir an tutar mısın?") },
    { k: "gezgin", m: t("Tabii. Şu yayını omzuna asana kadar mı?") },
    { k: "katilan", m: t("Evet, yayın kirişi hep tacıma takılıyor. Sarayda tahtta otururken böyle bir derdim yoktu.") },
    { k: "gezgin", m: t("Peki, hiç özlüyor musun tahtını?") },
    { k: "katilan", m: t("Bazen. Özellikle de oturacak yer bulamayınca! Söylesene, yolculuğa bir okçu daha katılabilir mi?") },
    { k: "gezgin", m: t("Memnuniyetle! Al bakalım tacını. Şimdi de ben haritayı açayım, ilk hatırayı kim görecek?") },
  ],
  rani: [
    { k: "katilan", m: t("Biraz mola versek mi? Peşinden gelen minik hayaletin gözleri kapanıyor.") },
    { k: "gezgin", m: t("Yoruldu mu acaba? Oysa ayakları yere bile değmiyor.") },
    { k: "katilan", m: t("Sen de yüzerken yere basmıyorsun. Yorulmuyor musun?") },
    { k: "gezgin", m: t("Hem de nasıl! İyi ki fark ettin. Bizimle gelip ona göz kulak olur musun?") },
    { k: "katilan", m: t("Olurum! Şifalı kalbim ikinize de yeter. Sen de otur bakayım, biraz su iç.") },
    { k: "gezgin", m: t("Sağ ol. Yalnız biraz daha kısık sesle konuşalım. Omzumda uyuyakaldı.") },
  ],
  beti: [
    { k: "katilan", m: t("Şıp şıp şıp... Ay, dur! Sana sarılmadan önce biraz süzüleyim.") },
    { k: "gezgin", m: t("Gölün içinden mi geldin? Bir de... Burnuma çilek kokusu mu geliyor?") },
    { k: "katilan", m: t("Evet, ikisine de evet! Şeker fabrikasında bugün çilekli şeker yaptık. Berem bile çilek kokuyor!") },
    { k: "gezgin", m: t("Şu lolipoplu bere mi? Peki, gölden geçerken şeker topların erimedi mi?") },
    { k: "katilan", m: t("Onları başımın üstünde taşıdım! Ben de seninle geleyim mi? Hayaletleri tatlı tatlı uğurlarız.") },
    { k: "gezgin", m: t("Gel! Bir dahaki gölde şekerleri ben taşırım. Sen de rahat rahat yüzersin.") },
  ],
  fanatik: [
    { k: "katilan", m: t("Bir, iki, üç... Nunçakuyu çevir, dur ve eğil!") },
    { k: "gezgin", m: t("Seni alkışlayan şu hayaletler de mi ders alıyor?") },
    { k: "katilan", m: t("Onlar seyirci. Dağdaki ustam siyah kuşağımı verdiğinde bile bu kadar alkış almamıştım!") },
    { k: "gezgin", m: t("Bir kez daha yapsana. Bu sefer ben de deneyeyim.") },
    { k: "katilan", m: t("Önce denge. Tek ayak üstünde dur, derin bir nefes al... İstersen yol boyunca çalışırız.") },
    { k: "gezgin", m: t("Demek sen de geliyorsun! Peki, öbür ayağımı ne zaman yere koyabilirim?") },
  ],
  silsen: [
    { k: "katilan", m: t("Yüzüne ılık bir esinti geldi mi? Asamın ucundaki papatya yine baharı erkenden getirdi.") },
    { k: "gezgin", m: t("Geldi! Bir de taze çimen kokusu... O papatya ne zamandır orada?") },
    { k: "katilan", m: t("O kadar uzun zaman oldu ki unuttum. Bir tek yaprağı bile solmadı.") },
    { k: "gezgin", m: t("Şu haritaya da bir koklatsak mı? Zavallının bütün renkleri solmuş.") },
    { k: "katilan", m: t("Deneyelim! Ben de sizinle gelirim. Çiçek toplarım hayaletlere değince nasıl ışıldıyorlar, görürsün.") },
    { k: "gezgin", m: t("Bak, haritanın üstüne bir arı kondu. Galiba papatyanı biraz daha yaklaştırman gerekecek!") },
  ],
  sercin: [
    { k: "katilan", m: t("Sonunda buldum seni! Rüzgâr büyük bir yolculuktan söz etti, serçeler de yolunu tarif etti.") },
    { k: "gezgin", m: t("Şu üçü mü? Az önce başımın üstünde dönüp duruyorlardı. Ne dediler?") },
    { k: "katilan", m: t("Biri sağa git dedi, biri sola. En küçüğü de gagamla gösteririm deyip önüme düştü!") },
    { k: "gezgin", m: t("İyi ki onu dinlemişsin! Sen de gökyüzünden bize yol gösterir misin?") },
    { k: "katilan", m: t("Elbette! Ben rüzgârla yarışırken tüylerim de en iyi saklanan hayaleti bile bulur.") },
    { k: "gezgin", m: t("O zaman havalanalım! Dur, küçük serçe yine bir şey söylüyor. Bu kez nereye gidiyoruz?") },
  ],
};

const HIKAYE_ULKE = {
  TR: { // 1. Türkiye
    hatira: { ad: t("Bakır Kahve Cezvesi"), simge: "☕", not: t("El yapımı uzun saplı küçük bakır kap; kısık ateşte bol köpüklü kahve pişirmek için kullanılır.") },
    sahne: [
      { k: "anlatici", m: t("Sabah güneşi peri bacalarının tepelerine vuruyor, bahçede rengârenk laleler sallanıyor.") },
      { k: "gezgin", m: t("İstanbul'da eski bir sandıkta bulduğum bu Dostluk Haritası öyle silik ki...") },
      { k: "gezgin", m: t("Hah, işte yolun başlangıcı! Şu küçücük peri bacasını az kalsın leke sanacaktım.") },
      { k: "gezgin", m: t("Peki, evini bulamayan bunca hayalete tek başıma nasıl yol göstereceğim?") },
    ],
  },
  UA: { // 2. Ukrayna
    hatira: { ad: t("Ahşap Sopilka Flütü"), simge: "🎶", not: t("İnce ahşaptan oyulan, üzerindeki deliklere parmak basılarak neşeli halk ezgileri çalınan geleneksel flüt.") },
    sahne: [
      { k: "anlatici", m: t("Ayçiçeği tarlasının öte ucunda saman çatılı beyaz evler sıralanıyor.") },
      { k: "gezgin", m: t("Şu minik hayalete bak! O da ayçiçekleri gibi yüzünü güneşe dönmüş.") },
      { k: "gezgin", m: t("Sen de mi sıcacık bir ışık arıyorsun? Hani akşamları evinin penceresinden sızan...") },
    ],
  },
  PL: { // 3. Polonya
    hatira: { ad: t("Baltık Kehribar Taşı"), simge: "💎", not: t("Milyonlarca yıllık çam reçinesinin taşlaşmasıyla oluşan, güneş gibi parlayan sıcak sarı süs taşı.") },
    sahne: [
      { k: "anlatici", m: t("Bir leylek, Wawel ejderinin heykeli üzerinden süzülüp çatıdaki yuvasına konuyor.") },
      { k: "arkadas", m: t("Bunca çatı arasından kendi yuvasını nasıl da buldu, gördün mü?") },
      { k: "gezgin", m: t("Ben hâlâ ejderhanın ağzına bakıyordum. Ateş püskürtecek mi diye...") },
      { k: "arkadas", m: t("Öyleyse sen ejderhayı izle, ben de leyleğin peşine takılan şu küçük hayaleti!") },
    ],
  },
  DE: { // 4. Almanya
    hatira: { ad: t("Düğümlü Tuzlu Brezel"), simge: "🍞", not: t("Düğüm biçiminde kıvrılıp iri tuz serpilerek fırınlanan, dışı çıtır içi yumuşak geleneksel çörek.") },
    sahne: [
      { k: "anlatici", m: t("Guguklu saat evinin tahta kuşu ötünce sesi ahşap çatkılı evlerin arasında yankılanıyor.") },
      { k: "gezgin", m: t("Kuş ötünce şu hayaletin nasıl sıçradığını gördün mü? Zaten havadaydı, bir karış daha yükseldi!") },
      { k: "arkadas", m: t("Gördüm de... Az önceki o gurultu da mı saatten geldi?") },
      { k: "gezgin", m: t("Yok, o benim karnımdı. Fırından gelen kokuyu almadın mı?") },
    ],
  },
  GB: { // 5. Birleşik Krallık
    hatira: { ad: t("Çiçekli Çay Kutusu"), simge: "🍵", not: t("Beş çayı geleneğinde kokulu yaprakları taze tutmak için kullanılan, çiçek desenli küçük metal kutu.") },
    sahne: [
      { k: "anlatici", m: t("Saat kulesinin çanı ağır ağır çalarken sisin içinde kırmızı telefon kulübeleri beliriyor.") },
      { k: "arkadas", m: t("Şu kulübeden hayaletlerin evini arasak ya! Adresi sorar, hemen yola çıkarız.") },
      { k: "gezgin", m: t("Olur, ben adresi yazarım. Sen hangi numarayı çevireceksin?") },
      { k: "arkadas", m: t("Şey... Haritanın arkasına hiç baktık mı?") },
    ],
  },
  FR: { // 6. Fransa
    hatira: { ad: t("Tereyağlı Çıtır Kruvasan"), simge: "🥐", not: t("İncecik hamur katlarının tereyağıyla sarılıp hilal biçiminde fırınlanmasıyla yapılan mis kokulu çörek.") },
    sahne: [
      { k: "anlatici", m: t("Haritanın bir ucunda Eyfel Kulesi bulutlara uzanıyor, öbür ucunda mor lavanta tarlaları var.") },
      { k: "gezgin", m: t("Ne güzel kokuyor şu lavantalar! Sence bir hayalet kokuları takip ederek evini bulabilir mi?") },
      { k: "arkadas", m: t("Belki de. Bak, şu ufaklık burnunu havaya dikip doğruca fırına gitti.") },
      { k: "gezgin", m: t("Ya evi orası ya da o da sıcak tereyağı kokusunu aldı!") },
    ],
  },
  IT: { // 7. İtalya
    hatira: { ad: t("Venedik Karnaval Maskesi"), simge: "🎭", not: t("Kâğıt hamurundan elde biçimlendirilip parlak boyalar ve yaldızla süslenen geleneksel yüz maskesi.") },
    sahne: [
      { k: "anlatici", m: t("Roma'da Kolezyum'un kemerleri gün batımında kızarırken Venedik'te iskeleye bir gondol yanaşıyor.") },
      { k: "arkadas", m: t("Gondola binip şarkı söylesek hayaletler de bize eşlik eder mi dersin?") },
      { k: "gezgin", m: t("Deneyelim! La la laaa... Dur, o incecik ses senden mi çıktı?") },
      { k: "arkadas", m: t("Ben daha ağzımı açmadım ki! Gondolun ucuna bak, üçü birden söylüyor!") },
    ],
  },
  ES: { // 8. İspanya
    hatira: { ad: t("Boyalı El Yelpazesi"), simge: "💃", not: t("Sıcak günlerde serinlemek için açılıp kapanan, ince ahşap çıtalı ve el boyamalı geleneksel yelpaze.") },
    sahne: [
      { k: "anlatici", m: t("La Mancha'da yel değirmenleri dönüyor, Elhamra'nın Aslanlı Çeşmesi'nde sular şırıldıyor.") },
      { k: "gezgin", m: t("Bir an şu değirmeni kollarını sallayan bir dev sandım!") },
      { k: "arkadas", m: t("İyi de sana gerçekten el sallayan birini görmedin mi?") },
      { k: "gezgin", m: t("Aa, kanadın ucunda bir hayalet var! Her turda bir merhaba!") },
    ],
  },
  MA: { // 9. Fas
    hatira: { ad: t("Deri Babuş Terliği"), simge: "👞", not: t("Yumuşak deriden elde dikilen, ucu hafif sivri ve çarşı yürüyüşlerinde çok rahat giyilen geleneksel terlik.") },
    sahne: [
      { k: "anlatici", m: t("Şefşavan'ın masmavi sokaklarında çarşı fenerleri taş basamaklara benek benek ışık düşürüyor.") },
      { k: "arkadas", m: t("Yer mavi, duvarlar mavi... Şu hayalet hâlâ gökyüzünde olduğunu sanıyor galiba.") },
      { k: "gezgin", m: t("Nereden anladın?") },
      { k: "arkadas", m: t("Tezgâhtaki beyaz kediyi gösterip “O bulut niye miyavlıyor?” diye sordu!") },
    ],
  },
  DZ: { // 10. Cezayir
    hatira: { ad: t("Kristal Kum Çiçeği"), simge: "🌹", not: t("Çöl kumları ile tuzlu suların yüzyıllar içinde taç yaprak biçiminde oluşturduğu doğal mineral kümesi.") },
    sahne: [
      { k: "anlatici", m: t("Sahra'nın altın rengi kumulları boyunca esen rüzgâr, Tassili n'Ajjer'in kaya kemerlerinden geçiyor.") },
      { k: "gezgin", m: t("Demin arkamızda iki sıra ayak izi vardı. Rüzgâr hepsini silmiş bile!") },
      { k: "arkadas", m: t("Neyse ki şu koca kemer hâlâ yerinde. Gölgesinde biraz durabilir miyiz?") },
      { k: "gezgin", m: t("Olur. Ben de ayakkabılarıma dolan yarım çölü boşaltırım!") },
    ],
  },
  CI: { // 11. Fildişi Sahili
    hatira: { ad: t("Boncuklu Kabak Çıngırağı"), simge: "🎊", not: t("Kurutulmuş su kabağının üstüne renkli boncuk ağı geçirilerek yapılan, sallandıkça ritim tutan çalgı.") },
    sahne: [
      { k: "anlatici", m: t("Kakao ağaçlarının gövdelerinden iri meyveler sarkıyor, uzaktaki açıklıktan bir fil ailesi geçiyor.") },
      { k: "arkadas", m: t("Bak, hepsi birden durdu. Arkadaki yavru fili mi bekliyorlar?") },
      { k: "gezgin", m: t("Evet, yavru da adımlarını hızlandırdı. Biz de biraz yavaşlasak mı?") },
      { k: "arkadas", m: t("Şu geriden gelen minik hayalet için mi? Gel bakalım, aramızda sana da yer var!") },
    ],
  },
  GH: { // 12. Gana
    hatira: { ad: t("Oware Oyun Taşları"), simge: "🎲", not: t("Oyulmuş tahta çukurlarda iki kişiyle oynanan geleneksel zekâ oyununun pürüzsüz tohum taşları.") },
    sahne: [
      { k: "anlatici", m: t("Kente tezgâhında mekik gidip geliyor, Kakum'da asma köprü ağaç tepelerinin arasında sallanıyor.") },
      { k: "gezgin", m: t("Buradan her yeri görebiliyorum! Biraz uzansam şu küçük buluta bile dokunacağım.") },
      { k: "arkadas", m: t("Bir dakika, sen hiç kıkırdayan bir bulut duydun mu?") },
      { k: "gezgin", m: t("Aa, hayaletmiş! Köprü sallandıkça o da bizimle birlikte sallanıyor!") },
    ],
  },
  NG: { // 13. Nijerya
    hatira: { ad: t("Çivit Boyalı Kumaş"), simge: "🎀", not: t("Doğal bitkisel boyayla bağlanıp renklendirilen, dalga ve yıldız desenli geleneksel pamuklu parça.") },
    sahne: [
      { k: "anlatici", m: t("Ufukta Zuma Kayası yükselirken sokaklarda konuşan davulların sesi yankılanıyor.") },
      { k: "arkadas", m: t("Dinle, davulun sesi bir inceliyor, bir kalınlaşıyor. Sanki bize bir şey soruyor!") },
      { k: "gezgin", m: t("Hadi cevap verelim. Ben el çırpayım, sen de ayaklarınla ritim tut.") },
      { k: "arkadas", m: t("Ayaklarım çoktan sohbete başladı bile! Duyuyor musun?") },
    ],
  },
  CD: { // 14. Kongo DC
    hatira: { ad: t("Likembe Parmak Piyanosu"), simge: "🎹", not: t("Küçük ahşap kutu üstüne dizilmiş metal şeritlerin başparmakla tınlatıldığı taşınabilir çalgı.") },
    sahne: [
      { k: "anlatici", m: t("Ormanda yapraklar hışırdıyor, Kongo Nehri'nde ağaç gövdelerinden oyulmuş kayıklar süzülüyor.") },
      { k: "gezgin", m: t("Çalıların arasından bir çift çizgili bacak geçti. Az kalsın hayalet sanıyordum!") },
      { k: "arkadas", m: t("O bir okapi! Bak, kocaman kulakları da göründü.") },
      { k: "gezgin", m: t("Peki, o iki kulağın arasından bize el sallayan kim?") },
    ],
  },
  AO: { // 15. Angola
    hatira: { ad: t("Düşünen Tahta Heykelcik"), simge: "🗿", not: t("Avuç içine sığan, başını ellerine yaslamış bilge figürlü geleneksel ahşap oyma heykelcik.") },
    sahne: [
      { k: "anlatici", m: t("Kalandula Şelalesi köpük köpük çağlıyor, kurak topraklarda bin yıl yaşayabilen welwitschia yetişiyor.") },
      { k: "arkadas", m: t("Şelaleden yüzüme su serpilince bütün yorgunluğum geçti! Sen ne sayıyorsun öyle?") },
      { k: "gezgin", m: t("Şu bitkinin yapraklarını. On ikiye geldim, gerisini karıştırdım.") },
      { k: "arkadas", m: t("Bir de diplerine bak. Hepsi iki yaprakmış! Uçları şerit şerit ayrılmış.") },
    ],
  },
  ZA: { // 16. Güney Afrika
    hatira: { ad: t("Kırmızı Rooibos Çayı"), simge: "🌿", not: t("Yalnız güney dağlarında yetişen kırmızı çalı yapraklarından yapılan, kafeinsiz ve bal kokulu çay kesesi.") },
    sahne: [
      { k: "anlatici", m: t("Masa Dağı'nın dümdüz tepesini bulutlar örtmüş, kumsalda Afrika penguenleri paytak paytak yürüyor.") },
      { k: "arkadas", m: t("Şu smokinli misafirlere bak! Galiba yemeğe davetliler.") },
      { k: "gezgin", m: t("Masa da hazır. Bulutlar örtüyü bile sermiş!") },
      { k: "arkadas", m: t("Aaa, hepsi denize daldı! Anlaşılan balığı kendileri tutacaklar.") },
    ],
  },
  MZ: { // 17. Mozambik
    hatira: { ad: t("Piri Piri Biberi"), simge: "🌶️", not: t("Küçücük boyuna rağmen yemeklere güçlü bir tat ve neşe katan, güneşte kurutulmuş kırmızı biber.") },
    sahne: [
      { k: "anlatici", m: t("Denizden esen rüzgâr dau teknelerinin üçgen yelkenlerini şişiriyor, kıyıda kaju dalları sallanıyor.") },
      { k: "gezgin", m: t("Şu sarı meyvenin ucunda sallanan şey bana pek tanıdık geldi.") },
      { k: "arkadas", m: t("Çantadaki kavrulmuş kajulara mı benzettin?") },
      { k: "gezgin", m: t("Evet! Baksana, ağaçta öyle yetişiyormuş. Ben hep meyvenin içinde sanırdım!") },
    ],
  },
  MG: { // 18. Madagaskar
    hatira: { ad: t("Siyah Vanilya Çubuğu"), simge: "🌱", not: t("Orkide çiçeğinin olgunlaşıp güneşte kurutulmuş, tatlılara eşsiz koku veren koyu renkli meyve çubuğu.") },
    sahne: [
      { k: "anlatici", m: t("Baobab Caddesi'nde kalın gövdeler göğe uzanıyor, dalların arasında çizgili kuyruklar sallanıyor.") },
      { k: "arkadas", m: t("Bu ağaçları kim ters dikmiş böyle? Kökleri havada!") },
      { k: "gezgin", m: t("Dur, şu lemurun baktığı açıdan bir bak. Dizlerini biraz bük, başını eğ...") },
      { k: "arkadas", m: t("Hah, şimdi ağaçlar düzeldi. Ama sen baş aşağı duruyorsun!") },
    ],
  },
  TZ: { // 19. Tanzanya
    hatira: { ad: t("Tingatinga Küçük Tablo"), simge: "🎨", not: t("Parlak boyalar ve benekli fırça darbeleriyle neşeli doğa sahneleri çizen geleneksel küçük tablo.") },
    sahne: [
      { k: "anlatici", m: t("Kilimanjaro'nun karlı tepesi güneşte parlıyor, Zanzibar'ın ahşap kapılarını ince oymalar süslüyor.") },
      { k: "gezgin", m: t("Şu sıcakta dağın tepesinden bir avuç kar alabilsem...") },
      { k: "arkadas", m: t("Avucunu aç bakayım. Biraz sola... Tamam, kıpırdama!") },
      { k: "gezgin", m: t("Çektiğin fotoğrafa bak! Dağın tamamı avucuma sığmış!") },
    ],
  },
  UG: { // 20. Uganda
    hatira: { ad: t("Mutuba Kabuk Kumaşı"), simge: "🍂", not: t("İncir ağacının kabuğu tahta tokmakla dövülüp yumuşatılarak yapılan, tarçın renkli geleneksel örtü.") },
    sahne: [
      { k: "anlatici", m: t("Sisli ormanda dağ gorilleri dinleniyor, Murchison Şelalesi'nde sular dar bir geçitten gürleyerek akıyor.") },
      { k: "arkadas", m: t("Şşş... Yavru gorilin gözleri kapanıyor. Sessizce geçelim.") },
      { k: "gezgin", m: t("Ben sessizim de karnım biraz acıktı galiba.") },
      { k: "arkadas", m: t("Demin o gurultu senden mi geldi? Ben hâlâ şelaleyi duyuyorum sanıyordum!") },
    ],
  },
  KE: { // 21. Kenya
    hatira: { ad: t("Oyma Sabuntaşı Figürü"), simge: "💠", not: t("Yumuşak doğal taşın elde yontulup pürüzsüzce parlatılmasıyla yapılan, avuç içi boyunda taş süs.") },
    sahne: [
      { k: "anlatici", m: t("Zürafalar akasyaların en üst dallarına uzanıyor, göl kıyısı binlerce flamingodan pespembe görünüyor.") },
      { k: "arkadas", m: t("Keşke şu zürafa bize de söylese tepeden neler gördüğünü. Belki kayıp hayaleti görmüştür.") },
      { k: "gezgin", m: t("Sanırım ben de gördüm. Şu tek ayak üstünde durana bak.") },
      { k: "arkadas", m: t("Hangisi? Hepsi öyle... Ha, suyun bir karış üstünde duran mı?") },
    ],
  },
  ET: { // 22. Etiyopya
    hatira: { ad: t("Kavrulmuş Kahve Çekirdeği"), simge: "🌰", not: t("Yüksek yaylalardaki ağaçlardan toplanıp mis kokusu çıkana dek tavada kavrulan aromatik kahve taneleri.") },
    sahne: [
      { k: "anlatici", m: t("Aksum'un eski dikili taşları göğe yükseliyor, yaylada yeleli gelada maymunları avuç avuç ot topluyor.") },
      { k: "gezgin", m: t("Haritanın şu köşesi yine ışıldıyor. Bir de öyle güzel kokuyor ki...") },
      { k: "arkadas", m: t("Kavurma kokusu mu? Az önce bir tavada kahve kavuruyorlardı.") },
      { k: "gezgin", m: t("Evet, aynı koku! Dur, haritayı katlayınca daha da güçleniyor.") },
    ],
  },
  SD: { // 23. Sudan
    hatira: { ad: t("Kurutulmuş Karkade Çiçeği"), simge: "🌺", not: t("Sıcak ya da soğuk demlendiğinde yakut rengi alan, ekşimsi ve ferahlatıcı kurutulmuş çiçek yaprakları.") },
    sahne: [
      { k: "anlatici", m: t("Meroe piramitlerinin gölgeleri kızıl kumlara düşüyor, deve pazarından çan sesleri geliyor.") },
      { k: "arkadas", m: t("Şu piramidin gölgesinde oturup buz gibi bir içecek hayal etmek serbest mi?") },
      { k: "gezgin", m: t("Bana da bir bardak hayal et! Bak, kumdaki ışıltılı izler de o gölgeye gidiyor.") },
      { k: "arkadas", m: t("O zaman üç bardak olsun. İzlerin sahibi orada tek başına oturuyor.") },
    ],
  },
  EG: { // 24. Mısır
    hatira: { ad: t("Papirüs Çizim Rulosu"), simge: "📜", not: t("Nehir kıyısındaki sazların şeritler hâlinde preslenip kurutulmasıyla yapılan, el boyamalı eski tip kâğıt.") },
    sahne: [
      { k: "anlatici", m: t("Gize piramitlerinin önünde Sfenks ufka bakıyor, Nil'de beyaz yelkenli felukalar süzülüyor.") },
      { k: "arkadas", m: t("Sfenks dile gelip bize bir bilmece sorsa ne sorardı dersin?") },
      { k: "gezgin", m: t("Yelkeni şişiririm, saçını dağıtırım, haritanı uçururum. Neyim ben?") },
      { k: "arkadas", m: t("Rüzgâr! Çabuk, sen de haritanın öbür ucunu tut!") },
    ],
  },
  YE: { // 25. Yemen
    hatira: { ad: t("Altın Sidr Balı"), simge: "🍯", not: t("Dağ vadilerindeki hünnap ağaçlarının çiçeklerinden toplanan, yoğun kıvamlı ve mis kokulu altın bal.") },
    sahne: [
      { k: "anlatici", m: t("Sokotra'da ejder kanı ağaçları şemsiye gibi açılıyor, Sana'nın kule evlerini beyaz desenler süslüyor.") },
      { k: "gezgin", m: t("Ağaçları dev birer şemsiye, evleri de kat kat pasta. Hangi gezegene geldik biz?") },
      { k: "arkadas", m: t("Hele şu pencerenin kenarına bak. Sanki biri kremayla çiçekler çizmiş!") },
      { k: "gezgin", m: t("Şimdi anladım şu küçük hayaletin pencere önünde kaşıkla ne beklediğini.") },
    ],
  },
  SA: { // 26. Suudi Arabistan
    hatira: { ad: t("Sadu Dokuma Şeridi"), simge: "🐪", not: t("Çöl yaşamının geometrik desenlerini taşıyan, koyun yününden el tezgâhında dokunmuş renkli şerit.") },
    sahne: [
      { k: "anlatici", m: t("Hurma bahçelerinin serin gölgesinden çıkınca karşımıza El-Ula'nın dev Fil Kayası çıkıyor.") },
      { k: "arkadas", m: t("Rüzgâr kayayı öyle güzel yontmuş ki filin hortumunu bile seçebiliyorum!") },
      { k: "gezgin", m: t("Ben de görüyorum. Yalnız az önce kulağını oynattı sanki.") },
      { k: "arkadas", m: t("Aaa, o kulağıymış gibi duran küçük bir hayalet! Şimdi de hortumuna kayıyor!") },
    ],
  },
  PS: { // 27. Filistin
    hatira: { ad: t("Nablus Doğal Sabunu"), simge: "🛁", not: t("Saf bitkisel yağın büyük kazanlarda pişirilip kalıplara dökülerek kurutulmasıyla yapılan beyaz sabun.") },
    sahne: [
      { k: "anlatici", m: t("Asırlık zeytin ağaçlarının yaprakları gümüş gibi parlıyor, Hayat Ağacı mozaiği güneşte ışıldıyor.") },
      { k: "gezgin", m: t("Ben burada bir sürü minik yeşil taş görüyorum. Ağacı görebildin mi?") },
      { k: "arkadas", m: t("Birkaç adım geri gel de yanımdan bak.") },
      { k: "gezgin", m: t("Aa, ben koca ağacın tek bir yaprağına bakıyormuşum!") },
    ],
  },
  IQ: { // 28. Irak
    hatira: { ad: t("Çivi Yazılı Tablet"), simge: "📝", not: t("Islak nehir kiline ince bir kamış ucuyla basılarak hazırlanan, avuç içi büyüklüğünde kil yazı levhası.") },
    sahne: [
      { k: "anlatici", m: t("Su kıyısında kamıştan mudhif evleri yükseliyor, ahşap şenaşil balkonlar sokaklara gölge düşürüyor.") },
      { k: "arkadas", m: t("Şu koca evi kamışları büküp bağlayarak yapmışlar. Tek bir çivi bile yok!") },
      { k: "gezgin", m: t("Üstelik eskiden burada kamış ucuyla ıslak kile hikâyeler yazarlarmış.") },
      { k: "arkadas", m: t("Bizim yolculuğu da öyle yazsak kaç sepet kil gerekir dersin?") },
    ],
  },
  IR: { // 29. İran
    hatira: { ad: t("Altın Safran Şişesi"), simge: "🌸", not: t("Mor çiçeklerin incecik kırmızı liflerinin elle toplanıp kurutulduğu, yemeklere altın rengi veren baharat.") },
    sahne: [
      { k: "anlatici", m: t("Siose Pol Köprüsü'nün kemerleri suya yansıyor, Yezd'in rüzgâr kuleleri evlere serinlik taşıyor.") },
      { k: "gezgin", m: t("Dışarıda yaprak kıpırdamıyor. İçerideki bu serin esinti nereden geliyor?") },
      { k: "arkadas", m: t("Şu kuleler yukarıda esen rüzgârı yakalayıp aşağıya gönderiyor.") },
      { k: "gezgin", m: t("Birazını da haritanın altına göndermişler. Çabuk, öbür ucunu tut!") },
    ],
  },
  UZ: { // 30. Özbekistan
    hatira: { ad: t("Turkuaz Seramik Kâse"), simge: "🔵", not: t("Çarkta şekillendirildikten sonra doğal bitki külü sırlamasıyla parlak maviye boyanan geleneksel çay kâsesi.") },
    sahne: [
      { k: "anlatici", m: t("İpek Yolu'nda kervan çanları tınlıyor, kavun pazarından bal gibi tatlı bir koku yayılıyor.") },
      { k: "arkadas", m: t("Şu kavun pazarını gözlerim kapalı bile bulurum!") },
      { k: "gezgin", m: t("Kokuyu takip ederek mi?") },
      { k: "arkadas", m: t("O da olur. Ben karnımı dinliyordum. Yaklaştıkça daha çok gurulduyor!") },
    ],
  },
  AF: { // 31. Afganistan
    hatira: { ad: t("Lacivert Lapis Taşı"), simge: "🔷", not: t("İçinde altın benekler parlayan, derin gökyüzü mavisiyle binlerce yıldır süslemede kullanılan doğal taş.") },
    sahne: [
      { k: "anlatici", m: t("Tepede rengârenk uçurtmalar süzülüyor, aşağıdaki bahçelerde kırmızı narlar dalları eğiyor.") },
      { k: "gezgin", m: t("Şu beyaz uçurtmanın ipi nereye kadar uzanıyor, görebiliyor musun?") },
      { k: "arkadas", m: t("İpi yok ki! Hem sen hiç el sallayan uçurtma gördün mü?") },
      { k: "gezgin", m: t("Bir hayaletmiş! Hadi tepeye çıkalım, belki oradan bizi de görür.") },
    ],
  },
  PK: { // 32. Pakistan
    hatira: { ad: t("Pembe Kaya Tuzu"), simge: "💖", not: t("Eski deniz yataklarından çıkarılan, mineraller sayesinde uçuk pembe renk alan doğal kristal tuz parçası.") },
    sahne: [
      { k: "anlatici", m: t("Çiçek resimleriyle süslü kamyonlar zillerini şıngırdatarak geçiyor, Hunza Vadisi kayısı kokuyor.") },
      { k: "arkadas", m: t("Keşke çantalarımızı da şu kamyonlar gibi süslesek!") },
      { k: "gezgin", m: t("Benimkine kocaman bir kayısı resmi isterim. Seninkine ne çizelim?") },
      { k: "arkadas", m: t("Kayısıyı almak için senin çantana uzanan bir el!") },
    ],
  },
  IN: { // 33. Hindistan
    hatira: { ad: t("Bilek Dans Zilleri"), simge: "🔔", not: t("Klasik danslarda her adımda neşeli ritim tutan, kalın ipe dizilmiş küçücük pirinç çanlar.") },
    sahne: [
      { k: "anlatici", m: t("Hawa Mahal'in pembe cephesindeki minik pencerelerden esen rüzgâr, lotus göletinde dalgacıklar yaratıyor.") },
      { k: "gezgin", m: t("Bak, iki tavus kuşu aynı anda kuyruklarını açtı!") },
      { k: "arkadas", m: t("İkincisine iyi bak. Ayakları havada olmasın?") },
      { k: "gezgin", m: t("Suyun üstündeki yansımasıymış! Bir dalga geldi, bütün renkler birbirine karıştı.") },
    ],
  },
  BD: { // 34. Bangladeş
    hatira: { ad: t("Altın Jüt Sepeti"), simge: "👜", not: t("Nehir ovalarında yetişen parlak bitki liflerinin elde örülmesiyle yapılan, hafif ve dayanıklı küçük sepet.") },
    sahne: [
      { k: "anlatici", m: t("Sokaklarda el boyaması rikşaların zilleri çalıyor, Sundarbans'ta bir Bengal kaplanı sessizce suya giriyor.") },
      { k: "arkadas", m: t("Şu rikşanın arkasına da bir kaplan çizmişler!") },
      { k: "gezgin", m: t("Hani uzaktan selam verdiğimiz kaplan vardı ya, ona benziyor mu?") },
      { k: "arkadas", m: t("Tıpatıp! Yalnız bunun geldiğini zilinden anlıyorsun.") },
    ],
  },
  MM: { // 35. Myanmar
    hatira: { ad: t("Lake Bambu Kâsesi"), simge: "🍚", not: t("İncecik örülmüş bambunun ağaç özüyle kat kat cilalanıp ince desenlerle kazındığı tüy gibi hafif kâse.") },
    sahne: [
      { k: "anlatici", m: t("Inle Gölü'nde balıkçılar bir bacaklarıyla kürek çekiyor, kıyıda renkli Pathein şemsiyeleri kuruyor.") },
      { k: "arkadas", m: t("Tek ayak üstünde durup öbür bacağınla kürek çekmek nasıl bir şey acaba?") },
      { k: "gezgin", m: t("Şurada, çimenlerin üstünde bir dene. İstersen kolumu tut.") },
      { k: "arkadas", m: t("İyi ki söyledin. Daha ayağımı kaldırırken sana tutundum!") },
    ],
  },
  TH: { // 36. Tayland
    hatira: { ad: t("Örgü Rattan Topu"), simge: "⚽", not: t("İnce palmiye şeritlerinden delikli örülen, ayakla havada sektirilerek oynanan geleneksel oyun topu.") },
    sahne: [
      { k: "anlatici", m: t("Yüzen pazarda meyve yüklü kayıklar yan yana süzülüyor, kıyıdaki yolda renkli tuk-tuklar vızır vızır geçiyor.") },
      { k: "gezgin", m: t("Az önce buram buram mango kokuyordu. Hani, nerede o tezgâh?") },
      { k: "arkadas", m: t("Şu köprünün altından geçiyor!") },
      { k: "gezgin", m: t("İlk kez bir meyve almak için tezgâhın peşinden koşacağım!") },
    ],
  },
  MY: { // 37. Malezya
    hatira: { ad: t("Ahşap Gasing Topacı"), simge: "🌀", not: t("Sert ağaçtan yontulan ve ip sarılıp fırlatıldığında dakikalarca dengede dönen geleneksel oyun topacı.") },
    sahne: [
      { k: "anlatici", m: t("Petronas İkiz Kuleleri'nin camlarında bulutlar geziniyor, yağmur ormanında dev bir Rafflesia açmış.") },
      { k: "arkadas", m: t("Şu çiçeğin büyüklüğüne bak! Neredeyse açık bir şemsiye kadar!") },
      { k: "gezgin", m: t("Peki, kokusu nasıl? Yaklaşıp koklamaya değer mi?") },
      { k: "arkadas", m: t("Rüzgâr birazdan senin tarafına döner. Bence olduğun yerden de bir adım geri çekil!") },
    ],
  },
  ID: { // 38. Endonezya
    hatira: { ad: t("Bambu Angklung Çalgısı"), simge: "🎋", not: t("Farklı boydaki bambu boruların el hareketiyle sallanarak berrak bir nota çıkardığı geleneksel çalgı.") },
    sahne: [
      { k: "anlatici", m: t("Pirinç terasları yamaçtan basamak basamak iniyor, Komodo ejderleri güneşin altında ağır ağır ilerliyor.") },
      { k: "gezgin", m: t("Şu küçük bulutu tam altı kere saydım.") },
      { k: "arkadas", m: t("Altı mı? Gökyüzünde bir tane var!") },
      { k: "gezgin", m: t("Bir de aşağı bak. Pirinç tarlalarının suyunda her basamakta bir tane daha var!") },
    ],
  },
  PH: { // 39. Filipinler
    hatira: { ad: t("Sedef Rüzgâr Çanı"), simge: "🐚", not: t("İncecik doğal istiridye kabuklarının iplere dizilerek rüzgâr estikçe hafifçe tınladığı geleneksel süs.") },
    sahne: [
      { k: "anlatici", m: t("Çikolata Tepeleri sıra sıra uzanıyor, rengârenk jeepneyler korna çalarak geçiyor.") },
      { k: "arkadas", m: t("Çikolata Tepeleri deyince insan şöyle bir lokma tadına bakmak istiyor!") },
      { k: "gezgin", m: t("Şu hayalet de öyle galiba. Bak, ağzını kocaman açtı!") },
      { k: "arkadas", m: t("Buradan bakınca sanki tepenin ucunu ısırıyor. Gel, tam durduğum yerden bak!") },
    ],
  },
  VN: { // 40. Vietnam
    hatira: { ad: t("Metal Phin Süzgeci"), simge: "🥛", not: t("Bardağın üstüne oturtulup ince öğütülmüş kahveyi damla damla süzen, avuç içi boyunda demleme aracı.") },
    sahne: [
      { k: "anlatici", m: t("Ha Long Körfezi'nin yeşil adacıklarını sis sararken Hoi An'da ipek fenerler yanıyor.") },
      { k: "gezgin", m: t("Şu küçük hayalet her fenerin altında durup yukarı bakıyor.") },
      { k: "arkadas", m: t("Belki evinin kapısında da böyle bir fener asılıydı.") },
      { k: "gezgin", m: t("Bak, bizi yanına çağırıyor! Galiba en sevdiğini buldu.") },
    ],
  },
  CN: { // 41. Çin
    hatira: { ad: t("Ahşap Boncuklu Abaküs"), simge: "🔢", not: t("Çerçeve içindeki çubuklara dizili tahta boncukları kaydırarak hızlıca hesap yapmaya yarayan geleneksel araç.") },
    sahne: [
      { k: "anlatici", m: t("Pandalar bambu filizlerini kıtır kıtır kemirirken meydanda ejder dansı başlıyor.") },
      { k: "arkadas", m: t("Şu panda gölgede öyle güzel esnedi ki benim de gözlerim kapandı.") },
      { k: "gezgin", m: t("Davullar çalmaya başlayınca uykun açıldı mı bari?") },
      { k: "arkadas", m: t("Hem de nasıl! Şimdi de ayaklarımı yerinde tutamıyorum!") },
    ],
  },
  KR: { // 42. Güney Kore
    hatira: { ad: t("Katlı Kâğıt Ttakji"), simge: "🎴", not: t("İki kare kâğıdın katlanıp iç içe geçirilmesiyle yapılan, yere vurup ters çevirmeye dayalı oyun kartı.") },
    sahne: [
      { k: "anlatici", m: t("Kıvrık çatılı hanok evlerinin avlularında sıra sıra toprak kimçi küpleri var.") },
      { k: "gezgin", m: t("Az önce şu küplerden biri mi kıkırdadı?") },
      { k: "arkadas", m: t("Soldan üçüncüsünün arkasına bak. İki küçük göz bizi gözetliyor.") },
      { k: "gezgin", m: t("Demek saklambaç oynuyoruz! Gözlerimi kapatıyorum. Bir, iki, üç...") },
    ],
  },
  JP: { // 43. Japonya
    hatira: { ad: t("Origami Kâğıt Turnası"), simge: "🐦", not: t("Hiç makas ve yapıştırıcı kullanmadan tek bir kare kâğıdın katlanmasıyla yapılan, umut simgesi küçük kuş.") },
    sahne: [
      { k: "anlatici", m: t("Uzakta Fuji Dağı'nın karlı tepesi görünüyor, kiraz ağaçlarından pembe çiçekler dökülüyor.") },
      { k: "arkadas", m: t("Başıma kaç tane çiçek yaprağı kondu? Sayabilir misin?") },
      { k: "gezgin", m: t("Altı, yedi... Dur, ikisi uçtu. Şimdi de üç tane daha kondu!") },
      { k: "arkadas", m: t("Boş ver, sen de gel! İkimize de yetecek kadar yağıyor.") },
    ],
  },
  RU: { // 44. Rusya
    hatira: { ad: t("Hohloma Ahşap Kaşığı"), simge: "🥄", not: t("Siyah zemin üstüne altın ve kırmızı meyve desenleri işlenip fırınlanarak parlatılan geleneksel tahta kaşık.") },
    sahne: [
      { k: "anlatici", m: t("Ahşap izbanın ince oymalı penceresi önünde boy boy matruşka bebekleri gülümsüyor.") },
      { k: "gezgin", m: t("Bir bebek daha! Tıpkı bizim harita gibi. Açtıkça içinden yeni bir sır çıkıyor.") },
      { k: "arkadas", m: t("Ya en küçüğünden de minik bir hayalet çıkıp bize el sallarsa?") },
      { k: "gezgin", m: t("O zaman haritayı biraz daha yakına tutarız. O da görsün!") },
    ],
  },
  CA: { // 45. Kanada
    hatira: { ad: t("Taş İnukşuk Figürü"), simge: "⛰️", not: t("Kuzey ovalarında yolculara yön göstermek için üst üste dengelenen taşlardan esinlenen küçük figür.") },
    sahne: [
      { k: "anlatici", m: t("Okyanusun öte yanında, Kanada'nın kızıl akçaağaçları arasında kunduzlar baraj kuruyor.") },
      { k: "arkadas", m: t("Şu kunduz koca dalı tek başına nasıl taşıyacak?") },
      { k: "gezgin", m: t("Bak, öbür ucundan da arkadaşı tuttu. Şimdi ikisi birden çekiyor!") },
      { k: "arkadas", m: t("İyi ki yetişti! Az daha ben de dereye giriyordum.") },
    ],
  },
  US: { // 46. ABD
    hatira: { ad: t("Cep Boyu Mızıka"), simge: "🎵", not: t("Nefes alıp vererek çalınan, cepte taşınacak kadar küçük ve neşeli ezgiler çıkaran metal çalgı.") },
    sahne: [
      { k: "anlatici", m: t("Özgürlük Heykeli'nin meşalesi güneşte parlıyor, batıda Büyük Kanyon'un kızıl kayaları uzanıyor.") },
      { k: "gezgin", m: t("O meşaleyi görünce bizim fener geldi aklıma. Acaba daha ne kadar yolumuz var?") },
      { k: "arkadas", m: t("Kanyona doğru seslenip soralım mı?") },
      { k: "gezgin", m: t("Bu koca kanyonda sesimizin yankısı yarın sabah anca döner!") },
    ],
  },
  MX: { // 47. Meksika
    hatira: { ad: t("Renkli Alebrije Figürü"), simge: "🦎", not: t("Hafif ağaçtan oyulup parlak nokta ve çizgilerle süslenen, hayal gücü ürünü sevimli halk sanatı figürü.") },
    sahne: [
      { k: "anlatici", m: t("Pazarın üstünde renkli papel picado süsleri uçuşuyor, gölette ajoloteler yüzüyor.") },
      { k: "arkadas", m: t("Şu pembe ajolote bana mı gülümsüyor, yoksa yüzü hep mi böyle?") },
      { k: "gezgin", m: t("Hep böyle. Ama bir de dönüp bizimkilere bak!") },
      { k: "arkadas", m: t("Aa, bütün ekip aynı onun gibi gülümsüyor!") },
    ],
  },
  CO: { // 48. Kolombiya
    hatira: { ad: t("Wayuu Örgü Kesesi"), simge: "👝", not: t("Parlak iplerle tığ işi dokunan, doğadan esinlenen geometrik desenli küçük el kesesi.") },
    sahne: [
      { k: "anlatici", m: t("Kokora Vadisi'nde mum palmiyeleri sise uzanıyor, Cartagena'nın balkonlarından çiçekler sarkıyor.") },
      { k: "gezgin", m: t("Hani bir şarkı dinleyip yola çıkacaktık?") },
      { k: "arkadas", m: t("Öyle demiştik ama dinle! Karşı balkondan bir gitar daha katıldı.") },
      { k: "gezgin", m: t("Peki, haritayı geri katlıyorum. Şu ikisi bir de düet yapsın bakalım!") },
    ],
  },
  PE: { // 49. Peru
    hatira: { ad: t("And Kamış Flütü"), simge: "🎼", not: t("Yan yana bağlanmış farklı boydaki kamış borulara üflenerek dağ rüzgârı gibi ses çıkaran çalgı.") },
    sahne: [
      { k: "anlatici", m: t("Machu Picchu'nun taş terasları arasından bulutlar geçiyor, patikanın kıyısında lamalar otluyor.") },
      { k: "arkadas", m: t("Şu lama sanki bize bakıp “Buraya kadar nefesiniz yetti mi?” diye soruyor.") },
      { k: "gezgin", m: t("Bir... saniye... Cevap vereceğim.") },
      { k: "arkadas", m: t("Acele etme. O daha ilk lokmasını çiğniyor!") },
    ],
  },
  BR: { // 50. Brezilya
    hatira: { ad: t("Pandeiro El Tefi"), simge: "🥁", not: t("Kenarındaki metal zillerle ritme neşe katan, tek elle çalınan geleneksel samba çalgısı.") },
    sahne: [
      { k: "anlatici", m: t("Amazon'da tukanlar ve ara papağanları ötüşüyor, kıyıda Şeker Somunu Dağı yükseliyor.") },
      { k: "arkadas", m: t("Şu kuşların renklerine bak! Gökkuşağı buraya tatile gelmiş olmalı.") },
      { k: "gezgin", m: t("Bizim haritaya da uğramış galiba. Şu kadarcık bir yer kaldı renksiz!") },
      { k: "arkadas", m: t("Parmağını biraz çeker misin? Aa, son durağımız!") },
    ],
  },
  AR: { // 51. Arjantin
    hatira: { ad: t("Oyma Mate Kabağı"), simge: "🏺", not: t("Kurutulmuş küçük su kabağından yapılan, metal kamışıyla dostlar arasında paylaşılan bitki çayı kabı.") },
    sahne: [
      { k: "anlatici", m: t("Caminito'nun rengârenk evleri güneşle aydınlanıyor, güneyde Perito Moreno Buzulu masmavi parlıyor.") },
      { k: "gezgin", m: t("Son durağımızdayız! Bak, haritada dünyanın ucundaki deniz feneri bile görünüyor.") },
      { k: "arkadas", m: t("Bir de arkana bak. İstanbul'da o sandığı açarken kaç kişiydin?") },
      { k: "gezgin", m: t("Yalnızdım. Şimdi on ikiyiz! Haydi, Dostluk Feneri'ni birlikte yakalım!") },
    ],
  },
};

const HIKAYE_BILMECE = [
  {
    soru: t("Kızıl gövdemle ocağa yaklaşınca,\nİçimde koyu bir koku kabarır,\nMisafire sıcak neşe sunarım."),
    secenek: [t("Baltık Kehribar Taşı"), t("Bakır Kahve Cezvesi"), t("Düğümlü Tuzlu Brezel")],
    dogru: 1,
    bolum: [t("İstanbul'da eski bir sandıkta bulduğumuz silik Dostluk Haritası'nın bir köşesi renkleniverdi."), t("Kâğıdın üstünde titrek harflerle bir soru belirdi: “Beni duyan var mı?”"), t("“Duyuyoruz!” diye seslenince yanımızdaki küçük hayaletin yüzü aydınlandı."), t("Meğer hayaletler hiç de kötü değilmiş, sadece evlerinin yolunu kaybetmiş yalnız ruhlarmış."), t("Peki, eskiden evlerinin yolunu nasıl buluyorlardı?")],
  },
  {
    soru: t("Katlı dururken bir çubuğum,\nBileğini sallayınca kanatlanırım,\nYüzüne tatlı meltem taşırım."),
    secenek: [t("Tereyağlı Çıtır Kruvasan"), t("Venedik Karnaval Maskesi"), t("Boyalı El Yelpazesi")],
    dogru: 2,
    bolum: [t("Haritadaki boyalı yelpaze açıldı, kıvrımlarından yıldızlı bir gökyüzü çıktı."), t("Küçük hayalet, göğü bir uçtan öbürüne saran incecik ışığı görünce “İşte bizim yolumuz!” dedi."), t("Eskiden her gece o ışığın peşine takılıp evlerine dönerlermiş."), t("“Şimdiyse rüzgâr nereye eserse oraya gidiyoruz, bazen de dönüp dolaşıp aynı ağaca geliyoruz!”"), t("Tam o sırada ışığın bir ucunda uzun, ince bir gölge belirdi.")],
  },
  {
    soru: t("Avucunda otururum, telim yok,\nİnce dillerime dokununca öterim,\nYol boyu neşeli ezgiler yayarım."),
    secenek: [t("Likembe Parmak Piyanosu"), t("Oware Oyun Taşları"), t("Düşünen Tahta Heykelcik")],
    dogru: 0,
    bolum: [t("Likembenin son notası çınlarken gölge, haritanın ta güneyinde bir kuleye dönüştü."), t("“Şu minicik kule mi bütün göğü aydınlatıyordu?”"), t("“Buradan bakınca sen de miniciksin!” dedi küçük hayalet, iyice yükseğe süzülüp."), t("Dünyanın ucundaki bu kulenin adı Dostluk Feneri'ymiş, ışığı da yıllardır sönükmüş."), t("Acaba nasıl bir fırtına söndürmüştü o koca feneri?")],
  },
  {
    soru: t("İnce bir dal gibiyim, ağaç değilim,\nDondurmaya girince yüzler güler,\nBurnuna sıcak rayiha taşırım."),
    secenek: [t("Kırmızı Rooibos Çayı"), t("Siyah Vanilya Çubuğu"), t("Tingatinga Küçük Tablo")],
    dogru: 1,
    bolum: [t("Haritada öyle bir fırtına koptu ki dalgalar neredeyse kulenin tepesine ulaştı."), t("Oysa fener hâlâ pırıl pırıldı!"), t("Derken insanlar birbirlerine selam vermeyi, yiyeceklerini paylaşmayı, oturup dert dinlemeyi unutmuş."), t("Unutulan her küçük iyilikle fenerin alevi biraz daha küçülmüş, sonunda da sönmüş."), t("Küçük hayalet usulca sordu: “Yeniden yakmak için bir kibrit yeter mi dersiniz?”")],
  },
  {
    soru: t("Suya yakın saplardan doğarım,\nSarılarak taşınır, açılınca düzleşirim,\nÜstümde kadim öyküler yaşar."),
    secenek: [t("Oyma Sabuntaşı Figürü"), t("Altın Sidr Balı"), t("Papirüs Çizim Rulosu")],
    dogru: 2,
    bolum: [t("Papirüs rulosu açılınca üstünde fenerin kocaman cam küresini gördük."), t("Yanında bir kibrit resmi vardı, üstü de güzelce çizilmişti."), t("“Peki ya biraz sihir?” dedik, bu kez de üstü çizili bir sihirli değnek belirdi."), t("Cam küreyi ancak dünyanın dört bir yanında biriktirdiğimiz neşeli anıların sıcaklığı yakabilirmiş."), t("Tam o sırada birimiz sırt çantasını çıkarıp şaşkın şaşkın içine baktı.")],
  },
  {
    soru: t("Küp biçiminde, solgun dururum,\nSuyun altında ellerinde köpürürüm,\nGiderken tertemiz koku bırakırım."),
    secenek: [t("Nablus Doğal Sabunu"), t("Altın Safran Şişesi"), t("Turkuaz Seramik Kâse")],
    dogru: 0,
    bolum: [t("“Çanta sıcacık! İçine kim sıcak ekmek koydu?”"), t("“Kimse! Çantayı topladığımız hatıralar ısıtıyor. Bak, Nablus sabunu bile soba gibi!”"), t("Her hatırada bir ezginin, bir oyunun, bir dokumanın ya da bir lokma tatlının kıvılcımı saklıymış."), t("O anıları hatırlayıp gülümsedikçe haritada kıtaları birbirine bağlayan altın çizgiler parladı."), t("Çizgiler tam ortada buluştu, aralarında el yazısıyla yazılmış küçük bir not belirdi.")],
  },
  {
    soru: t("Tek başıma sessizce beklerim,\nAyakların yere vurdukça şıngırdarım,\nMüzik başlayınca hiç durmam."),
    secenek: [t("Pembe Kaya Tuzu"), t("Bilek Dans Zilleri"), t("Altın Jüt Sepeti")],
    dogru: 1,
    bolum: [t("“Kimse tek başına bütün dünyayı dolaşamaz,” diye okuduk hep bir ağızdan."), t("Altına minicik harflerle bir satır daha eklenmişti: “Hele bu feneri tek başına hiç yakamaz!”"), t("Birimiz parmağını haritadaki kuleye koyunca tepesinde bir yıldız yandı."), t("Sırayla hepimiz denedik, her seferinde ilk yıldızın yanına bir yenisi eklendi."), t("Son yıldızdan uzanan mavi çizgi karayı geçip okyanusa dalınca hepimiz haritaya eğildik.")],
  },
  {
    soru: t("Tek ayağımda hiç sendelemem,\nSavrulunca vızıldayarak raks ederim,\nYorulunca usulca yana yatarım."),
    secenek: [t("Örgü Rattan Topu"), t("Bambu Angklung Çalgısı"), t("Ahşap Gasing Topacı")],
    dogru: 2,
    bolum: [t("Mavi çizgi okyanusları aşarken kulağımıza rüzgârın uğultusu arasında tanıdık bir ezgi geldi."), t("“Bu, geçen gün likembeyle çaldığımız parça değil mi?”"), t("Arkamıza bir döndük, hayaletler peşimize takılmış, hep bir ağızdan o ezgiyi mırıldanıyorlar!"), t("Artık rüzgâr estikçe sağa sola savrulmuyor, yanımızda ışıl ışıl süzülüyorlardı."), t("Küçük hayalet birden şarkıyı kesip haritayı gösterdi: “Şu kıyı neden hâlâ karanlık?”")],
  },
  {
    soru: t("Başta dümdüz bir sayfaydım,\nKıvrımlarla kanatlı bir biçim aldım,\nHafif bir nefesle masada kayarım."),
    secenek: [t("Origami Kâğıt Turnası"), t("Ahşap Boncuklu Abaküs"), t("Hohloma Ahşap Kaşığı")],
    dogru: 0,
    bolum: [t("Haritanın neredeyse tamamı ışıl ışıldı, yalnızca en güneydeki buzlu kıyı karanlıkta kalmıştı."), t("Kâğıt turna kanatlarını açınca altından fenerin cam küresini gösteren bir çizim çıktı."), t("Kürenin çevresinde el izleri vardı, sayınca gördük ki hepimize birer tane düşüyordu."), t("Hepimiz aynı anda cama dokununca hatıralardaki kıvılcımlar birleşip tek bir alev olacakmış."), t("İyi de o upuzun kıyının neresinde bulacaktık feneri?")],
  },
  {
    soru: t("Ufak deliklerimden rüzgâr geçer,\nSadece havan yeter, başka araç gerekmez,\nYolda bile tatlı melodi kurarım."),
    secenek: [t("Renkli Alebrije Figürü"), t("Cep Boyu Mızıka"), t("Pandeiro El Tefi")],
    dogru: 1,
    bolum: [t("Mızıkanın son notasıyla birlikte Dostluk Haritası'nın son parçası da canlandı!"), t("Arjantin'in en güneyinde, dalgaların köpük köpük dağıldığı kayalıkların üstünde bir deniz feneri belirdi."), t("Küçük hayalet sevinçle bir takla attı: “Bu kez yolu ben göstereceğim!”"), t("Çantamızda dünyanın dört bir yanından topladığımız hatıralar, dilimizde hayaletlerin şarkısı vardı."), t("Dostluk Feneri'ni hep birlikte yakmak için dünyanın ucuna doğru yola koyulduk.")],
  },
];

const HIKAYE_FINAL = [
  { k: "anlatici", m: t("Arjantin'in buz gibi güney rüzgârı uğuldarken on iki dost, deniz fenerinin son basamağını da çıkıyor.") },
  { k: "gezgin", m: t("Hatıraları kürenin çevresine dizdik mi? Güzel, şimdi herkes bir elini cama koysun. Bir, iki...") },
  { k: "arkadas", m: t("Dur, bana da biraz yer açın! Hah, şimdi oldu. Üç!") },
  { k: "anlatici", m: t("Kıvılcımlar birleşiyor, Dostluk Feneri'nden göğe uzanan altın ışıkta hayaletler evlerine süzülüyor.") },
  { k: "arkadas", m: t("İyi ki beraber geldik! Tek başına hem yolu şaşırırdın hem de atıştırmalıkları kiminle paylaşırdın?") },
  { k: "gezgin", m: t("Düşünsene, o sandığı açtığımda bir harita buldum diye sevinmiştim. Meğer on bir dost bulacakmışım!") },
  { k: "anlatici", m: t("Kahkahalar dinerken uzaklardan tanıdık bir ses geliyor: “Beni duyuyor musunuz? Eve geldim!”") },
];
