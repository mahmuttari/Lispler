# Meshy penceresi iş sırası (yerel Claude, Chrome; API YOK)

Kullanıcı 3 Aralık 2026'da istedi: *"Yine pencereden API'siz çalışırız."*
Karakterlerin 3B modelleri Chrome'da **meshy.ai web uygulamasıyla** üretilir.
- API anahtarı kullanılmaz.
- Bulut oturumu Meshy'ye bağlanmaz. Gelen GLB'leri oyunun eklem sözleşmesine kendisi çevirir: parçalara böler, malzeme ve göz düğümlerini ekler.
- Oyun koduna (`www/`, `test/`) dokunma. Yalnız `gorsel/hammeshy/` commit edilir: önce `git pull --no-rebase`, sonra push.

## Ön koşul

**Meshy aboneliğini kullanıcı kendisi alır.** Yerel Claude ödeme yapmaz, plan seçmez, kart bilgisi girmez.
- Ücretsiz planda indirme kapalıdır ve modeller CC BY 4.0 lisanslı olur; Play'deki oyunda kullanılamaz.
- En az **Pro** (20 $/ay, 1.000 kredi) gerekir.
- Kalan krediyi ekranın üstünden oku ve her karakterden sonra DURUM'a yaz.

## Girdiler

`hayalet-avcilari/gorsel/meshy-girdi/<kod>/` altında dört görsel var. Hepsi ChatGPT paftasından yalnız kırpılmıştır (`araclar/meshy_girdi.py`):
- `1-on.jpg`
- `2-yan.jpg`
- `3-arka.jpg`
- `4-uc-ceyrek.jpg`

Kodlar ve cinsiyetler:

| Kod | Oyundaki ad | | Kod | Oyundaki ad |
|---|---|---|---|---|
| kinkin | Kinkin (erkek) | | gul | Güllu (kadın) |
| veryi | Veryi (erkek) | | rani | Rani (kadın) |
| kornet | Kornet (erkek, mor kabarık beden) | | beti | Beri (kadın) |
| mark | Marli (kadın) | | fanatik | Fanatik (erkek) |
| kent | Kenit (erkek) | | silsen | Silsen (kadın) |
| ponko | Ponko (erkek) | | sercin | Serçin (kadın) |
| | | | bot | Robot |

## Sıra

1. **PİLOT: yalnız `kinkin`.** Bitince DUR. Commit + push yap, kullanıcıya bildir. Bulut oturumu modeli oyuna bağlayıp kullanıcıya gösterecek.
2. Kullanıcı ve bulut "devam" derse geri kalanlar bu sırayla yapılır: veryi, kornet, mark, kent, ponko, gul, rani, beti, fanatik, silsen, sercin, bot.
3. **Kostüm 2 ve 3: her kostüm ayrı Meshy modeli** (kullanıcının kararı "C", 4 Aralık 2026; 22 kostüm). Dört görünüşlü paftalar `gorsel/hammeshy/pafta/<kod>-<n>.png` (Codex üretti; istemler `gorsel/hammeshy/KOSTUM-ISTEM.md`). Her pafta `meshy_girdi.py` mantığıyla dört görünüşe bölünür ve kostüm 1 ile aynı ayarlarla üretilir. Sıra: önce o karakterin kostüm 1 modeli, sonra -2 ve -3.

## Bir karakterin adımları

1. **Model.** meshy.ai → **Image to 3D**, model **Meshy 7.1**.
   - Ana görsel olarak `1-on.jpg` yükle.
   - **Multi-view** açık olsun. Web arayüzündeki yuvalar Sol / Arka / Sağ diye adlandırılmış; Kinkin pilotunda işe yarayan eşleme:
     **Sağ** yuvası `2-yan.jpg`, **Arka** yuvası `3-arka.jpg`, **Sol** yuvası `4-uc-ceyrek.jpg`. Bütün karakterlerde aynısı.
2. **Ayarlar:**

   | Ayar | Değer |
   |---|---|
   | Model type | **High Detail** |
   | Resolution | **Standard** (ücretli planda Ultra 2K kendiliğinden seçili gelir; Standard'a çevir, 5 kredi az) |
   | Image Enhancement | **kapalı** (görseller temiz) |
   | Pose | **A-Pose** |
   | Texture | **açık** |
   | License | **Private** |

   "Generate" düğmesinde yazan bedel **30 kredi** olmalı. 35'ten fazla yazıyorsa üretme, ayarları yeniden denetle.
3. **Değerlendir.** Sonucu `4-uc-ceyrek.jpg` ve `1-on.jpg` ile yan yana koy:
   - **Yüz:** kalın kaşlar; büyük, kahverengi, parlak gözler; paftadaki gülümseme. Yüz yamuk ya da asimetrik olmamalı.
   - **Saç:** biçimi paftadaki gibi.
   - **Renkler ve giysi katmanları:** paftayla aynı.
   - **Eller:** beş parmak.
   - **Bacaklar:** ayrık, birbirine kaynamamış.

   Kullanıcıya ekran görüntüsünü göster ve onay iste. Beğenilmezse aynı ayarlarla yeniden üret.
   - Karakter başına **en çok 3 deneme** (en çok 90 kredi).
   - Üçü de kötüyse en iyisini al ve DURUM'a not düş.
4. **Remesh** (web uygulamasında ücretsiz; kullanıcı Kinkin'de karşılaştırıp bunu seçti, 3 Aralık 2026):
   - **Quad** (dörtgen) topology;
   - **sabit 7.500 dörtgen** (GLB'de yaklaşık 15 bin üçgen olur);
   - doku korunur.
5. **Rigging** (ücretsiz): **Humanoid**. Meshy iskelet takamazsa (özellikle `bot`, `kornet`) remesh'li modeli iskeletsiz indir ve DURUM'a "iskelet yok" yaz.
6. **İndir:** biçim **GLB**. İskeletli sonucu indir; doku ve iskelet dosyanın içindedir. Hazır animasyon gerekmez, oyunun kendi animasyonları var.
7. **Kaydet:** `hayalet-avcilari/gorsel/hammeshy/<kod>.glb`. Dosya adında yalnız kod olsun.
8. **DURUM:** `hayalet-avcilari/gorsel/hammeshy/DURUM.md` dosyasına bir satır ekle:

   | kod | deneme | harcanan kredi | kalan kredi | iskelet var/yok | üçgen | not |
   |---|---|---|---|---|---|---|

9. **Gönder:** `git pull --no-rebase`, ardından yalnız `gorsel/hammeshy/` dosyalarıyla commit + push.

## Pilottan öğrenilenler (3 Aralık 2026, bulut)

- Kinkin ilk denemede onaylandı (30 kredi). Kullanıcı dörtgen remesh'i seçti (7.500 dörtgen; bu sürümde parmak kemiği yok, el tek kemik). Elde 6 parmak çıktı. Fazla parmağı **bulut, Blender'da** siler (kullanıcının kararı, 3 Aralık 2026)
  (`araclar/blender/meshy_cevir.py`). Yerelde Blender gerekmez; ham GLB'ye dokunma, olduğu gibi gönder.
- Meshy'nin karışık parmak kemikleri sorun değil; oyun kendi animasyonunu kullanır, parmaklar el parçasına katılır.
- Kalan 12 karaktere kullanıcı Kinkin'i oyunda görüp "devam" deyince geçilir.

## Bütçe bekçisi

- Pilotun bütçesi: Kinkin için en çok 90 kredi.
- Pilottan sonra devam izni gelirse, toplam harcama kalan kredinin üstüne çıkacaksa dur ve kullanıcıya sor. Kredi satın almak ya da planı yükseltmek kullanıcının kararıdır.
- Tahmin: 13 karakter, karakter başına ortalama 2–3 deneme, yani 780–1.170 kredi.
  - Pro'nun 1.000 kredisi ortalama 2 denemeye yeter.
  - Daha fazlası için Premium (yaklaşık 40 $/ay, 3.000 kredi) gerekir; bu fiyat Meshy'nin kendi sayfasında değil, üçüncü taraf bir kaynakta görüldü.

## Hayvanlar: timsah ve 3 pet (kullanıcı, 4 Aralık 2026: "Timsah'a da 3 boyutlu bir model yapsın Meshy AI", "petlerin de 3 boyutlularını ürettirelim")

Paftalar bulutta Codex ile üretildi: `gorsel/hammeshy/pafta/{timsah,kedi,kopek,kus}.png` (istemler `gorsel/hammeshy/HAYVAN-MODEL-ISTEM.md`;
tasarım oyundaki 2B resimden). Her pafta soldan sağa ön, sol yan, arka, 3/4: kostüm paftaları gibi `meshy_girdi.py` mantığıyla dört
görünüşe böl (`gorsel/meshy-girdi/<kod>/`).

Sıra: **timsah**, kedi, kopek, kus. Adımlar karakterlerle aynı, şu farklarla:
- **Pose:** A-Pose seçme (hayvan); "None" ya da poz seçeneğini kapalı bırak. Kuş paftada kanatlar yana açık.
- **Remesh:** dörtgen, **sabit 5.000 dörtgen** (hayvanlar ekranda avcıdan küçük).
- **Rigging:** Meshy'nin dört ayaklı (Quadruped) seçeneği varsa onu seç; yoksa iskeletsiz indir. Oyun hayvanı kendi parçalarına
  böler ve kendisi canlandırır, iskelet zorunlu değil. Kuşta iskelet gerekmez.
- **Değerlendir:** yüz paftadaki gibi büyük, parlak, simetrik gözlü; renkler paftayla aynı; bacaklar ayrık (timsah, kedi, köpek dörder bacak).
- **Kaydet:** `gorsel/hammeshy/hayvan-<kod>.glb` (ör. `hayvan-timsah.glb`), DURUM.md'ye satır.
- **Bütçe:** hayvan başına en çok 2 deneme (60 kredi); 4 hayvan en çok 240 kredi. Kalan kredi yetmezse dur ve kullanıcıya sor.

## Dünya Turu ülke botları: Meshy'de YAPILMAZ (kullanıcı kararı "A", 5 Aralık 2026)

- 51 ülke × 30 kredi = 1.530 kredi gerekiyordu, kalan 520. Kullanıcı kredisiz yolu seçti: gövde Bot'un tek Meshy modeli
  (`www/model/avci-bot.glb`) kalır; her ülkenin aksesuarı ve rengi oyun kodunda bu modelin üstüne takılır/boyanır.
- İş bulut oturumunda (oyun kodu). Veri: `6de059cd^` sürümündeki `www/uc-ulke-bot.js` (`ULKE_BOT`: ton + 1–3 aksesuar öğesi),
  `gorsel/ULKEKARAKTER-SARTNAME.md` "Ülke tablosu"; görsel referans `6de059cd^:hayalet-avcilari/www/gorsel/bot-<kod>.webp`.
- Bu pencere (yerel Meshy oturumu) ülke botu için pafta ya da Meshy modeli üretmez.
