# Boss vuruşları (BOS2)

Kod: `www/boss-saldiri.js` (game.js'e yalnız kancalar). Sınama: `node test/bos2.test.mjs [--ekran klasör]`.
Boss kuralları (arena, can, ödül, BEC2 vuruş ödülü, normal mermi) değişmez; vuruşlar bunların üstüne eklenir. Hasar her zaman 1 can.

## Küçük / büyük boss
Oyunda boss türü yoktu (her bölümde bir boss, can 8 + 4·bölüm). Ayrım: `bossBuyukMu(bölüm)`.
- **Büyük boss:** bölüm 5'in katı (5, 10, 15 …) ve Dünya Turu'nun son ülkesi.
- **Küçük boss:** öbür bütün bölüm boss'ları (klasik harita, yolculuk arenası, Dünya Turu ülke boss'ları).

## Küçük boss: dört vuruştan ikisi (bölüm + ülke tohumuyla, her cihazda aynı)
| Vuruş | Uyarı | Karşı hamle |
|---|---|---|
| 🪃 Bumerang | boss'ta dönen büyüyen bumerang + bütün gidiş-dönüş yolu soluk noktalarla | yoldan çekil; dönüşte öbür yandan gelir |
| 🪝 Kanca (tutup çekme) | 0,8 sn uzayan nişan çizgisi ve uç halkası | yana adım at; tutarsa hasarsız ~130 px çeker (duvara/suya/lava girmez) |
| 💢 Yer vuruşu | oyuncunun yerinde dolan daire (0,9 sn) | daireden çık |
| 🎯 Üçlü yelpaze | üç ok çizgisi (0,6 sn), sonra üç mermi | aradan ya da yandan geç |

## Büyük boss: canın %100 / %66 / %33'ünde evre değişir, vuruşlar sırayla döner
- Evre 1: dev halka, atılış, kanca + vuruş. Evre 2: meteor yağmuru, kalkan, atılış, kanca + vuruş. Evre 3: sarmal, meteor, halka, kalkan.
| Vuruş | Uyarı | Karşı hamle |
|---|---|---|
| ⭕ Dev halka | boss'tan dolan genişleyen halka (1,3 sn) | halkanın dışına koş |
| 💨 Atılış | boss'tan hedefe uzanan şerit (1 sn), şerit duvarda biter | şeritten yana çık; atılış sonrası boss şaşırır |
| ☄️ Meteor yağmuru | 4-5 daire, 0,3 sn arayla (1 sn dolar) | sıradaki dairelerden uzak dur |
| 🪝 + 💢 Kanca + vuruş | kanca çizgisi, ardından boss'un önünde yer vuruşu dairesi | kancayı kaçır; çekildiysen daireden çık |
| 🌀 Sarmal | boss çevresinde dönen üç kol (0,9 sn), sonra yavaş üç kollu mermi | kollar arası güvenli koridor |
| 🛡 Kalkan | kalkan belirir (0,7 sn henüz süzmez) | arkadan vur ya da güç/alan hasarı kullan; üç can düşüşünde kırılır, boss şaşırır |

Zorluk bölümle ölçeklenir: uyarı süresi 1 → 0,7 katına iner (en az 0,55 sn), alan %25'e kadar büyür, vuruş aralığı kısalır.
Telegraf renkleri ülke/bölüme göre (hsl); mermiler mevcut `atis-boss` görselini kullanır.

## Çevrimiçi
Kurucu simüle eder (Math.random yok: `elitRnd` karması, zaman dt ile). Anlık görüntüde isteğe bağlı `bs[]` (vuruşlar) ve boss'ta `bk/ba` (kalkan).
İstemci uyarıları kurucu durumundan çizer; KENDİ oyuncusuna değen vuruşu ve çekmeyi aynı saf işlevle (`bsVurduMu`) yerelde uygular
(düşman mermisinde olduğu gibi). Eski istemci alanları yoksayar: uyarı görmez, bölgesel hasar almaz. Kurallar alanları reddederse
kurucu alansız yeniden dener ve o odada boss vuruşu kapanır (`online._bsYok`). `firebase/database.rules.json` yayında güncellenmeli.
Hareketi azalt açıkken sarsıntı ve uyarı nabzı yoktur.
