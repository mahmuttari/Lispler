# Hayalet Avcıları: beceri gerektiren oynanış (BEC1) şartnamesi

Kullanıcı (1 Aralık 2026): *"Oyun tekdüze, hep aynı hayaletlerle geçiyor. Beceri gerektiren hâle sokmalı: ilave güçlerin hedef
kontrolünü oyuncuya vermeli; hayaletlerin bazıları gelişmiş olmalı; her adaya (köprüyle geçilen her bölge) özel yetenekli bir
hayalet koyup onunla savaşmayı beceri gerektiren hâle sokmalı."*

Kapsam dışı: yeni para kazanımı, seri ya da liderlik tablosu değişikliği, boss kuralları (değişmez). Görseller yalnız ChatGPT'den
(`CHATGPT-ISTEMI-ELIT.md`); hareket ve uyarı çizgileri kodla. Kod: `www/nisan.js`, `www/elit-hayalet.js`; game.js'e yalnız kanca.

## (a) Elle nişan alma (ilave güçler)

- **Varsayılan aynıdır:** düğmeye **dokununca** bugünkü otomatik hedef (çocuklar için). Hiçbir şey zorunlu hâle gelmez.
- **Sürükle-bırak (MOBA tarzı):** güç düğmesine basılıp parmak 14 px'ten fazla kayarsa nişan kipi açılır. Düğmenin üstünde halka ve
  parmağı izleyen nokta; oyun alanında **önizleme** (yön çizgisi ya da alan dairesi) çizilir. **Bırakınca** atılır; parmak halkanın
  ortasına (14 px içine) geri getirilirse **iptal** (stok harcanmaz). Oyun durmaz. Başka parmakla yürümeye devam edilir.
- **Masaüstü:** fareyle düğmeden sürükleme aynı çalışır. Klavye: **1-2-3** = görünen silah yuvaları; tuşu **basılı tutunca** (200 ms)
  nişan fare imlecinin dünyadaki yerine gider, bırakınca atılır; **Esc** ya da sağ tık iptal; kısa basış = otomatik hedef.
- **Hangi güç hangi tür** (stok harcama ve hasar değerleri bugünküyle aynıdır, çevrimiçi olay türleri değişmez):

  | Güç | Tür | Elle nişan | Dokunuş (otomatik) |
  |---|---|---|---|
  | 💣 Bomba | **alan** | atış noktası seçilir (en çok 260 px; sürükleme boyu ile orantılı), 200 px'lik daire önizlenir | bugünkü akıllı hedef |
  | 🚀 Roket | **yön** | düz uçar, yolundaki ilk hayalete çarpar (hayalet yarıçapı + 14 px; 700 px'e kadar); çarpmazsa menzil sonunda patlar (çevre hasarı) | en yakın hayalete güdümlü |
  | ⚡ Şimşek | **alan** | seçilen noktada **odaklı yıldırım**: 150 px içine **6 hasar** (otomatikte ekrandaki hepsine 3) | ekrandaki hepsine 3 |
  | ❄️ Dondurma, 🌪️ Kasırga, ❤️ İlk Yardım, 🕵 Görünmezlik | **kendine** | nişan yok (sürükleme yok sayılır) | bugünkü |

  Beceri ödülü: elle nişan doğru yapılınca otomatikten iyidir (şimşekte tek noktaya 6, roketle kalkanın arkasından vuruş), yanlışsa
  boşa gider. Çevrimiçinde istemci aynı olayları gönderir (`areaDmg` x,y,r,dmg; roket çarpınca `rocketShot` gi): kural değişmez.

## (b) Gelişmiş (elit) hayaletler: 8 tür

Her elit **adıyla ve simgesiyle** doğuşta bir bant gösterir ("⚔ ELİT: Kalkanlı"), üstünde ince bir **altın taç halkası** ve adı
taşır; canı normalden çok (aşağıda). **Ödül yalnız var olan para ve elmas** (yeni kazanım türü yok): ekstra `para = 12 + 4 × maxHp`,
**1 elmas**, bölüm 4+ **%40 zümrüt** (tohumlu); normal düşüşler de sürer.
Kural: ateş etmez; yeteneği **bir tane**, **görünür bir uyarıyla** başlar, karşı hamlesi vardır.

| # | Tür (anahtar) | Yetenek | Uyarı (okunur işaret) | Karşı hamle (adil oyun) |
|---|---|---|---|---|
| 1 | 🛡 Kalkanlı (`kalkanli`) | Önü kalkanlı; **önden gelen mermiyi** söndürür. Kalkan oyuncuya 1,4 rad/sn döner | Büyük yuvarlak kalkan (resimli), mermi sönerken kıvılcım | Çevresinde dönüp **arkadan** vur; bomba/şimşek/roket kalkanı yok sayar |
| 2 | ✨ Işınlanan (`isinlanan`) | 4 sn'de bir oyuncunun yakınına **ışınlanır** | 0,9 sn önce varış yerinde **hayalet işareti** (mor rün halkası); işaret üstünde bekleyene temas hasarı | İşaretten çekil; ışınlandıktan sonra 0,6 sn şaşkın (vurulabilir, hareketsiz) |
| 3 | 💥 Bölünen (`bolunen`) | Ölünce **iki küçük** hayalete bölünür (yarım can, hızlı) | Gövdesinde çatlak çizgisi, can çubuğunda bölme tiki | Alan gücü (bomba) küçüklerin hepsini toplar; ayrı ayrı hedefle |
| 4 | 🗿 Çağıran (`cagiran`) | **Totemi** dikili durdukça 3,5 sn'de bir minik hayalet çağırır (en çok 3) | Totem parlar, çağırmadan 0,5 sn önce gövde şişer | **Totemi** (5 can, kıpırdamaz) yık: çağırma biter |
| 5 | 🐗 Atılgan (`atilgan`) | Oyuncuya doğru **kızgın atılış** (fire ok-çizgisi) | 1 sn **hazırlık çizgisi** (kırmızı şerit, hedef yönü kilitlenir), atılış 0,7 sn, sonra **1,2 sn sersem** | Yana kay: kilit yön değişmez. Sersemde 2 kat hasar alır |
| 6 | 🪞 Aynalı (`ayna`) | Parlarken (2,5 sn açık / 3 sn kapalı) **mermileri geri yansıtır** (yavaş düşman mermisi) | Gövde beyaz-gümüş parlar, halka çizgisi; parlamadan 0,6 sn önce titrer | Parlarken ateş etme alanından çık, yansıyan mermiden kaç; **bomba, roket, şimşek** yansımaz; kapalıyken vur |
| 7 | 🌫 Gölge (`golge`) | 3 sn'de bir **3 sn görünmez** olur: yalnız yer **gölgesi** görünür, mermiyi geçirir | Kaybolmadan önce 0,5 sn solma; gölge yerde beliriyor | Görünmezken bomba/roket/şimşek **gölgeye** nişan al (yalnız elle nişanla akıllıca); görünürken mermi |
| 8 | 💚 Şifacı (`sifaci`) | **Şifa halkası** (150 px): içindeki hayaletler 2 sn'de 1 can yeniler; oyuncudan 220 px uzak durmaya çalışır | Yeşil yarı saydam halka yerde, hayaletlerde artı işareti | Şifacı kırılgandır (4 can); halka içindeki grubu **alan gücüyle** ya da şifacıyı önce vur |

**Ölçekleme:** `can = ⌈temel × (1 + 0,12 × bölüm)⌉ + bölge`, `hız = temel × (1 + 0,02 × bölüm) × zorluk.hiz(bölge)`. Temel can: kalkanlı 6,
ışınlanan 5, bölünen 6, çağıran 5, atılgan 5, aynalı 7, gölge 6, şifacı 4; temel hız: 52, 48, 50, 44, 54, 46, 50, 56 px/sn (bölüm 1'de normal
hayaletten yavaş ya da eşit; yetenek uyarısı oyuncuya zaman verir). Elit **kota içinde bir doğumdur** (yeni hayalet eklenmez; "hayalet sayısı aynı
kalır" kuralı); bölge temizlenmesi için elit de ölmelidir. Çağıranın totemi ve çağırdığı minikler kotaya girmez ve bölge temizliğini beklemez.

## (c) Yerleşim

- **Her bölgede tam bir elit** (yolculuk haritası: bölge 1-6; boss arenasında elit yok, boss kuralları aynı). Elit, bölge kotasının
  **%45'inci doğumudur** (bölgeye girince bir süre sonra, boss öncesi tadımlık değil).
- **Tür seçimi tohumludur:** `yolculukRastgele(bölüm, ülke, bölge)` ile bölüm+ülke+bölgeye bağlı; her cihaz aynı seçimi bulur.
  **Zorluk basamağı:** bölge 1-2 → kolay küme (kalkanlı, bölünen, atılgan); bölge 3-4 → orta (ışınlanan, çağıran, şifacı);
  bölge 5-6 → zor (aynalı, gölge). Küme içinde tohumla karıştırılır, bir bölümde **tür tekrarlanmaz** (art arda aynı tür olmaz).
- **Klasik harita:** yolculuk açık değilse (yalnız eski çevrimiçi oda) bölüm başına **bir elit**, kotanın %50'sinde, tür `bölüm`e göre
  tohumlu döner. Dünya Turu aynı kuralla çalışır (ülke kodu tohuma girer).

## (d) Çevrimiçi eşitleme ve uyumluluk

- **Kurucu yönetir:** elit seçimi, yetenek zamanlayıcıları, ışınlanma, bölünme, totem ve yansıma yalnız kurucu (ve tek kişilik) tarafında
  çalışır. Rastgelelik `Math.random` değil, `elitRnd(kimlik, n)` karma işlevidir; aynı tohum aynı sonucu verir (test: kurucu ve
  istemci türü, zamanlayıcıyı ve uyarı evresini aynı hesaplar).
- **Anlık görüntü** (`state.g[]` ayrı, isteğe bağlı dört alan): `el` (tür 1-8, 9 totem, 10 bölünenin küçüğü), `ef` (evre), `ex`/`ey` (kalkan ve atılış
  açısı ×100 ya da ışınlanma işaretinin konumu). İstemci bunlardan **yalnız çizer** ve kendi mermisini kalkan/yansıma/görünmezlik kuralıyla
  **kendisi süzer** (kurucu da kendi mermisini aynı işlevle süzer; sersem atılganda 2 kat hasar). Alan güçleri (bomba, şimşek, roket sıçraması) süzülmez.
  Yansıma: kurucuda doğrudan, istemcide `yansit` olayıyla (gi, x, y; mevcut alanlar) yavaş bir düşman mermisi doğar.
- **Eski 3.23.x istemci:** yeni alanlar yoksayılır, hayalet sıradan görünür (çökmez). Eski istemci kalkan/yansımayı bilmediği için elite süzülmeden
  vurur (yalnız karışık odada elit kolaylaşır); eski kurucu zaten elit üretmez, `yansit` olayını yoksayar.
  **Realtime Database kuralları** `g/$i` altında bilinmeyen alanı reddeder: `el`, `ef`, `ex`, `ey` `firebase/database.rules.json`'a eklendi
  (**yayın kullanıcı onayı gerektirir**). Kural yayınlanmadan yazım reddedilirse kurucu alansız yeniden dener, tutarsa o odada **elit yok**
  (`online._elYok`; canlı elitler sıradan hayalete döner, totemler silinir); oyun çökmez, odadaki kimse tutarsız elit görmez.
- Yeni olay türü yalnız `yansit`; nişanlı güçler `areaDmg`/`rocketShot`/`hit` ile çalışır.
