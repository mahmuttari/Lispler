# MGR2: mağara içi açık meydan değil, dar dehlizler ve küçük odalar

Kullanıcı: "Mağaranın içi öyle açık meydan gibi olmasın. Sağa sola fazla gezinemeden küçük küçük dehlizlerden geçiyormuş gibi olmalı."
(Örnek verdiği oyun yalnız yerleşim tarzı içindir; hiçbir varlık/harita kopyalanmaz. Kendi kodumuzla üretilen yerleşim.)

Dosyalar: `hayalet-avcilari/www/magara.js` (yeniden düzenle) ve `hayalet-avcilari/test/mgr1.test.mjs` (yeni yerleşime uyarla).
game.js kancaları DEĞİŞMEZ (magaraOyunBasi, magaraGuncelle, magaraIcinde, magaraPerdede, magaraDisCiz(ctx,"arka"/"on"),
magaraIcZeminCiz, magaraIcOnCiz, magaraPerdeCiz). Dış dünyadaki ağız, giriş (1 sn durma), perde, dünya takası (MAGARA_ALANLAR),
çıkış, erken çıkış (3 sn), `uzaklas`, `ayrildi`, çevrimiçinde kapalı olma, temizlenen mağaraya yeniden girilmemesi AYNEN kalır.
Math.random YOK (magaraRastgele kullan). Yeni Türkçe metin ekleme (i18n'e girmesi gerekir); var olan metinler kullanılabilir:
"👻 Dalga {n}/3" KULLANILMAZ olur, "🗿 Mağara bekçisi geldi!", "✨ Mağara temizlendi! Hazine sandığını aç", "🚪 Çıkış açıldı: tünelden dışarı çık", "🕳️ Mağara temizlendi!" kalır.

## 1. Yerleşim üreticisi (saf fonksiyon, test için MAGARA_TEST'e açılır)
`magaraYerlesim(rnd)` — rnd(anahtar) → [0,1). Döndürür: `{ C, nx, ny, W, H, hucre: Uint8Array(nx*ny) (1 = yürünür), odalar: [...], koridorlar: [...], baslangic, son, cikmazlar }`.
- Hücre C = 64 px. Izgara nx = 44, ny = 30 (dünya 2816 x 1920). Kenardaki 2 hücre hep kaya.
- Oda sayısı 8 (MAGARA.ODA). Oda boyu: genişlik 4–6 hücre, yükseklik 3–5 hücre (256–384 x 192–320 px). Odalar birbirine (1 hücre payla) değmez.
- Başlangıç odası: altta ortada (x ortası ≈ nx/2, alt kenarı ny-3). Tünel noktası başlangıç odasının alt kenarının ortası, 40 px içeride.
- Odalar sırayla yerleştirilir: her yeni oda, var olan odalardan birinin (rnd ile seçilen; son eklenen odaya ağırlık ver ki zincir uzasın) yanına, 3–7 hücre uzağa, 4 yönden birine denenir; ızgaradan taşan / çakışan deneme atlanır (en çok 400 deneme).
- Her yeni oda, bağlandığı odaya KORİDORLA bağlanır: koridor genişliği 2 hücre (128 px), L biçiminde (önce yatay sonra dikey ya da tersi, rnd). Koridor oda merkezlerini birleştirir.
- Ek olarak en çok 1 döngü koridoru (yakın iki oda arası), rnd < 0.5 ise. Böylece çoğunlukla ağaç: çıkmaz odalar olur.
- `son` = başlangıçtan ızgara BFS ile en uzak oda (bekçi odası). `cikmazlar` = tek bağlantılı odalar (başlangıç ve son hariç).
- Ek dar dehliz hissi: koridorların kenarına rnd ile 1 hücrelik girinti/çıkıntı EKLEME (koridor her yerde en az 2 hücre kalsın).
- Kenarda oda bulunamazsa üretici, odaları daha az bularak devam eder (en az 5 oda garanti etmek için gerekiyorsa deneme sayısını artır).

## 2. Duvarlar
`magaraDuvarlarIzgara(Y)` — yürünmez hücreleri dikdörtgenlere birleştirir: her satırda ardışık kaya hücreleri bir şerit; alt alta tamamen aynı x aralıklı şeritler tek dikdörtgende birleşir. Dünyanın tamamı kaplanır (boşluk kalmaz). Çıktı `{x,y,w,h}` dizisi (game.walls biçimi).
Eski oval (MAGARA.OVAL, magaraOval, magaraDuvarlar) kalkar; MAGARA.W/H yerleşimden gelir (2816x1920).

## 3. İçerik
- Kayalar: yalnız 5x4 ve daha büyük odalarda, odanın ortasında değil bir köşeye yakın, en çok 3 tane, duvar kutusu {x-30,y-18,60,36}; kapı/koridor ağzını tıkamasın (koridor hücresine 1 hücreden yakın olmasın). Hiç sığmazsa olmasın.
- Hazine yığınları 4 tane: önce çıkmaz odaların ortasına, kalırsa diğer odalara (başlangıç ve son hariç). İlki elmas da verir (mevcut kural).
- Hayaletler oda oda: başlangıç ve son dışındaki her odaya `2 + floor(L/4)` (en çok 5) hayalet, mağaraya girişte BİR KEZ konur. Üretim: `spawnGhost()` çağrılır, eklenen son hayalet `game.ghosts`'un sonundan alınır, x/y odanın içinde (rnd, hücre merkezleri, duvara çarpmayan; `collidesWalls(x,y,g.r)` ile denetle) bir yere taşınır. Hayaletler UYUR: `g._magUyku = { hiz: g.speed, ates: g.nextShot }`, `g.speed = 0`, `g.nextShot = Infinity`, `g.oda = i`.
- Uyanma: her karede oyuncu bir uyuyan hayaletin odasına girdiğinde (oyuncu oda dikdörtgeninin 1 hücre genişletilmişinin içinde) ya da hayalete 360 px'ten yakın olduğunda, o ODADAKİ bütün hayaletler uyanır (speed ve nextShot = performance.now() + 800 geri). Bir hayalet hasar alırsa (hp < maxHp) kendi odasıyla birlikte uyanır.
- Bekçi: son odanın ortasına mağaraya girişte konur (mevcut bekçi nesnesi: magaraBekci, r 30, size 72, hp BEKCI_CAN), uyur; oyuncu son odaya girince uyanır ve "🗿 Mağara bekçisi geldi!" der.
- Temizlik: mağaraya konan bütün hayaletler ve bekçi ölünce (game.ghosts boş ve kurulum yapıldıysa) mağara temiz; sandık SON odanın ortasına (bekçinin yeri) konur, mesaj ve ses mevcut kurala göre. Dalga sistemi kalkar (MAGARA.DALGA* sabitleri silinir). Dışarıdaki hayalet üreticisi zaten mağarada çalışmıyor.
- Sandık açılınca çıkış açılır (mevcut). Çıkış noktası tünel (başlangıç odası). Ayrıca sandık açıldığında sandığın yanında (son odada) ikinci bir çıkış noktası açılabilir: `ic.cikis2` — oraya da durunca dışarı çıkılır (uzun yolu geri yürümesin). Çizim tünel ışığıyla aynı.

## 4. Çizim
- Girişte bir kez ön çizim: `ic.tuval` = OffscreenCanvas yoksa document.createElement('canvas'), boyu dünyanın YARISI (1408x960), ölçek 0.5 ile çizilir; her karede `ctx.drawImage(ic.tuval, 0, 0, W, H)`.
- Ön çizim içeriği:
  - Taban: koyu kaya rengi (MAGARA_RENK[tur].tas) ile tüm dünya.
  - Kaya dokusu: `mag-ic-<tur>` resmi varsa onun ÜST ŞERİDİNDEN (resmin y 0–20 %, x 10–90 % arası: kaya duvarı) bir desen (createPattern) yapıp tüm dünyaya hafif (globalAlpha .55) bas.
  - Zemin: yürünür hücrelerin hepsini tek path'te (rect'ler) birleştir; `mag-ic-<tur>` resminin ORTASINDAN (x 30–70 %, y 35–75 %) desen ile doldur; resim yoksa MAGARA_RENK[tur].zemin.
  - Duvar kenarı: zemin path'ini kırp (clip) ve kaya hücrelerini shadowBlur 18, shadowColor rgba(0,0,0,.85) ile koyu renkte çiz ki duvar dibinde gölge olsun; ardından zemin kenarına 1 hücre içten rgba(0,0,0,.25) ince bir çizgi.
  - Tünel: başlangıç odasının alt kenarında dışarı açılan koyu bir yarım elips ağız (renk #0b0806) ve hafif ışık.
  - Kayalar ön çizime GİRMEZ (önde/arkada çizim mevcut magaraKayaCiz ile kalır).
- Karanlık: `magaraIcOnCiz` sonunda değil, `magaraPerdeCiz` içinde (ekran uzayı, perde yokken de) mağaradaysa: oyuncunun ekran konumu `P.x - game.camera.x`, `P.y - game.camera.y` (render dünyayı yalnız kamera kadar kaydırır, ölçek yok); radyal gradyan: 0–230 px saydam, 520 px'te rgba(0,0,0,.78), dışı .78 dolu. aeAzHareket'te de aynı (hareketsiz). Perde bu karanlığın üstüne çizilir.
- Hazine, sandık, çıkış ışığı, halka çizimleri mevcut kodla; ikinci çıkış da çizilir.

## 5. MAGARA_TEST
`{ MAGARA, durum, turSec, bolumSayisi, yerlesim: magaraYerlesim, duvarlarIzgara: magaraDuvarlarIzgara }` (duvarlar kalkar).

## 6. Sınama (test/mgr1.test.mjs) uyarla
Kalan maddeler aynı anlamda; şunları değiştir/ekle:
- Girişte `gir.w === 1920` yerine `game.worldW === MAGARA_TEST.MAGARA.W` ve `game.worldW !== disW`.
- YENİ: "yerleşim belirlenimli": aynı rnd ile iki kez magaraYerlesim aynı hucre dizisini verir.
- YENİ: "en az 6 oda, hepsi başlangıçtan yürünerek ulaşılır" (hücre BFS, 4 komşu).
- YENİ: "dehlizler dar: yürünür alan dünyanın %35'inden az ve hiçbir oda 6x5 hücreden büyük değil".
- YENİ: "duvar dikdörtgenleri kaya hücrelerini tam kaplar": her hücre merkezi için collidesWalls-benzeri dikdörtgen içi denetimi = hucre==0.
- YENİ: "hayaletler odalarda uyur, oyuncu odaya girince o oda uyanır": girişten hemen sonra tüm hayaletlerin speed'i 0; oyuncuyu bir hayaletin odasının ortasına ışınla, 0.2 sn adım, o odadakilerin speed > 0, başka bir uzak odadakiler hâlâ 0.
- "üç dalga ve bekçi" maddesi yerine: "bütün odalar ve bekçi temizlenince sandık belirir": döngüde oyuncuyu sırayla her odaya ışınla (her odada 1 sn kal; hayaletlerin hp'sini sıfırla: _yas > 20 kuralı korunur), sonra son odaya; ic.temiz ve bekçi görüldü ve görülen hayalet sayısı >= (oda sayısı-2)*2 + 1.
- "hayaletler oval içinde doğar" yerine "hayaletler duvar içinde değil": hiçbir hayalet collidesWalls(x,y,r) değil.
- Sandık ve çıkış maddeleri aynı (ic.sandik son odada). Tünelden çıkış maddesi aynı; ayrıca ikinci çıkış maddesi: başka bir koşuda değil, aynı koşuda tünel yerine `ic.cikis2`'ye ışınlanıp dışarı çıkıldığını sına (tünel maddesini erken-çıkış bölümünde zaten sınıyoruz).
- Ekran görüntüsü 2-ic.png: oyuncu bir koridorda iken.
