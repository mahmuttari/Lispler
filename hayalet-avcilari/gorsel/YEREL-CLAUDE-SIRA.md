# Yerel Claude için ChatGPT iş sırası (güncel)

Bulut oturumu ChatGPT'ye erişemez; görselleri Mac'teki Claude ChatGPT'ye ürettirir. Her paketin kendi istem dosyası ve DURUM.md'si
vardır. Bu dosya yalnız **öncelik sırasını** verir. Kullanıcı 25 Kasım 2026'da istedi: *"bakır kahve cezvesi doğru görsel olmalı,
gpt kullan, yerel oturumu kullan"*.

> **Kullanıcının son talimatı (25 Kasım 2026, akşam):** *"GPT yerel oturuma prompt göndereceksin, Chrome ile chat üzerinden yapacak.
> Devam eden işi bozma."* Bu listedeki **bütün** paftalar Chrome'da chatgpt.com sohbetinde ürettirilir. Oyun koduna (`www/`, `test/`)
> dokunulmaz (bulutta Evren görevleri yazılıyor); yalnız PNG ve DURUM.md commit edilir, `git pull --no-rebase` sonra push.

> **EN ÖNCE — MESHY 3B KARAKTER PİLOTU (3 Aralık 2026, kullanıcı: "Yine pencereden API'siz çalışırız"):** Karakterlerin 3B
> modelleri Chrome'da meshy.ai web uygulamasıyla üretilir. Ayrıntılı adımlar, ayarlar ve bütçe sınırları **`araclar/MESHY-PENCERE-SIRA.md`**
> dosyasında. Girdiler `gorsel/meshy-girdi/<kod>/` altında; çıktılar `gorsel/hammeshy/<kod>.glb` ve `DURUM.md`. **Önce yalnız Kinkin**,
> sonra dur ve bildir. Aboneliği kullanıcı kendisi alır; yerel Claude ödeme yapmaz. Oyun koduna dokunma.
>
0. **Z02–Z07 (EN ÖNCE, HEMEN; Z01 yapıldı ve kullanıcı onayladı, 26 Kasım 2026: "zeminleri neden ChatGPT'ye ürettirmiyorsun"):** `CHATGPT-ISTEMI-ZEMIN.md` — zemin süsleri ve yollar ("donatılar zemin
   ile uyum içinde olsun, kenarlarda çimenler kayalarla, zeminde yollar ... harita zeminlerini çevre ile uyumlu hale getirelim").
   Z04: patika ayrımlarına tabelalar (yazısız) ve yol kenarı taş/çimen süsleri ("yollar kaotik, patika gibi olmalı").
   Z05–Z07: bütün harita zeminleri yeniden, istem dosyasındaki **Üslup** bloğuyla (yüksek üç çeyrek açı, sol üstten ışık, el
   boyaması, derinlik hissi; kullanıcı istedi). Üslup bloğu Z01–Z04'e de eklenir.
   Kayıt `gorsel/hamzemin/`. Ardından ülke canlılarının küçük animasyonları R51–R59 (kare düzeni: 1. kare R paftasındaki durağan
   objenin AYNISI, yalnız hareketli parça değişir; aynı boy ve merkez), sonra H02–H09, J02–J12.
0b. **K13 (Z02-Z07 ile aynı öncelikte, kullanıcı istedi 26 Kasım 2026):** `CHATGPT-ISTEMI-EK.md` › K13 kilitli köprü
   yeniden: köprü düz ve dik, kapalıyken ortasında kilitli kapı (eskisi yan yatık duruyordu). Kayıt `gorsel/hamek/K13.png`.
   J02-J12'nin 3. hücresi de artık düz köprü + kilitli kapı (istem dosyası güncellendi).
0c. **K14 (K13'ten hemen sonra, kullanıcı istedi 26 Kasım 2026):** `CHATGPT-ISTEMI-EK.md` › K14 yuvanın fareleri (koşu ve
   bekleme kareleri; "hayaletlerin çıktığı yere yaklaşınca fareler, yarasalar kaçışsın"). Kayıt `gorsel/hamek/K14.png`.
> **TAMAMLANDI (2d2d635, buluta birleşti):** ~~YENİ İŞ (3 Aralık 2026, kullanıcı onayı: "akordeonluları da yeniden üret"):~~ **AKORDEONLU 7 ÜLKE — RU, CO, IT, CA, DE, AR, ZA.** Her ülke için 2 sürüm (giriş + döngü), öncekiyle aynı yol (Suno penceresi; bulutta Suno API kredisi 3,1). İstemden akordeon / bandoneon / konsertina çıkar, DE'de klarnet de çıkar; ezgiyi telli ve yaylı yerel çalgılar taşısın (AR: gitar, charango; CO: tiple, bandola; RU: balalayka, domra; IT: mandolin; CA: keman (fiddle), akustik gitar; DE: keman, zither; ZA: gitar, mbira). Exclude Styles'a CLAUDE.md'deki listenin tamamı. Dinlerken akordeona benzer bir tını kalmışsa o sürümü alma. Flüt önde olan ülkeler (PE, JP, CN, CI, NG, PK) ONAYLANMADI, dokunma. Bitince commit + push; bulut denemeyi günceller.
>
> **TAMAMLANDI (2e281f7, buluta birleşti; sfx2/sfx4 güncellendi, sfx_oyun.py'de lose HARICI):** ~~YENİ İŞ (3 Aralık 2026, kullanıcı: "Kaybetme müziğini değiştir. Daha düzgün bir şey."):~~ **KAYBETME (OYUN BİTTİ) MÜZİĞİ.** Şu an oyunda ElevenLabs'ın 1,9 sn'lik "womp womp" trombon efekti var (`www/sfx/oyun/lose-1.m4a`); kullanıcı beğenmedi. Akordeonlu 7 ülkeyle aynı oturumda yapılabilir.
> - `git pull --no-rebase`. Chrome'da suno.com → Create → **Custom**, **Instrumental açık**. Title: `Hayalet Avcilari - Game Over`.
> - **Style** (olduğu gibi yapıştır): `Short gentle game over jingle for a family-friendly ghost hunting adventure game, soft felt piano melody slowly descending, warm string ensemble swell underneath, a few music-box celesta notes, bittersweet and hopeful rather than tragic, slow tempo around 70 BPM, clear melodic phrase that resolves on a calm final chord with natural reverb tail, polished orchestral video game score, clean mix`
> - **Exclude Styles**: `vocals, singing, choir, trombone, tuba, brass, comedic, cartoon, womp, kazoo, horror, scary, dark, drums, EDM, dubstep, zurna, surnay, mizmar, shawm, oboe, suona, shehnai, piri, hichiriki, duduk, bagpipe, tulum, gaida, hurdy-gurdy, harmonica, accordion, clarinet, didgeridoo, nasal reed, buzzing reed, shrill wind`
> - Bir kez üret (2 sürüm). Suno uzun parça verir; bize yalnız **ilk ezgi cümlesi** lazım. Kullanıcıya iki sürümün ilk ~10 saniyesini dinlet, hangisini istediğini sor. İndirme hakkı yalnız seçilen sürüme.
> - Seçilen sürümden 5-8 saniyelik, ezginin kapanış akoruyla biten bir parça kes; sonuna 0,8-1,2 sn yumuşak kısılma (fade out), baştaki sessizliği at (en çok 30 ms). Ses düzeyi: tepe en çok -1 dBFS, ortalama (RMS) yaklaşık -16/-18 dB. Çıktı AAC m4a, 44,1 kHz, 96 kbps (dosya en çok 120 KB; sınama `test/sfx2.test.mjs`): **`hayalet-avcilari/www/sfx/oyun/lose-1.m4a` dosyasının yerine yaz** (aynı ad; yükleyici ve deneme paketi değişmeden alır). Örnek: `ffmpeg -ss <başlangıç> -t <süre> -i secilen.mp3 -af "silenceremove=start_periods=1:start_threshold=-50dB,afade=t=out:st=<süre-1>:d=1,loudnorm=I=-16:TP=-1" -ar 44100 -c:a aac -b:a 96k lose-1.m4a`.
> - `hayalet-avcilari/araclar/sfx-oyun-kayit.json` → `sesler.lose.surumler[0]` içinde `istem` alanını "Suno: game over jingle (piano, strings, celesta)" yap, `olcum.sure`, `olcum.tepe` (0,35-0,95 arası), `olcum.bas_sessizlik_ms` (< 30) ve `olcum.bayt` değerlerini yeni dosyaya göre güncelle (ffprobe ile). `node hayalet-avcilari/test/sfx2.test.mjs` geçmeli (sfx4'teki lose-1 özetini bulut günceller).
> - Yasak çalgı ya da trombon/komik tını duyulursa o sürümü alma, bir kez yeniden üret.
> - Commit + push (yalnız `www/sfx/oyun/lose-1.m4a` ve `araclar/sfx-oyun-kayit.json`). Oyun koduna dokunma; bulut oturumu sınar ve denemeyi günceller.
>
> **DURUM (3 Aralık 2026): 14 ÜLKE TAMAM (26bc48c…3087a71).** Tarama sonucu: akordeon / bandoneon / konsertina RU, CO, IT, CA, DE (DE'de klarnet de), AR, ZA; flüt önde PE, JP, CN, CI, NG, PK. — ESKİ MADDE: ZURNASIZ İŞİN KAPSAMI GENİŞLEDİ (3 Aralık 2026, kullanıcı: "Başka böyle üflemeli tuhaf çalgı sesleri var, onları da kapat"):** Kalıcı yasak listesi `hayalet-avcilari/CLAUDE.md` → "Yasak çalgılar". Zurna ailesinin yanında suona, shehnai, piri, hichiriki, duduk, gayda/bagpipe her türü, kazoo, mızıka, akordeon, klarnet, didgeridoo da yasak. Yumuşak flüt ailesi (ney, kaval, shakuhachi, quena) yalnız arka planda ve yumuşaksa kalır. Yapılacaklar: (1) Aksiyon 2'nin 50 ülke isteminin HEPSİNİ bu listeye göre tara (yalnız 14 ülke değil). Yasak çalgı geçen her ülkeyi suno-zurnasiz-2026-12 işine ekle. (2) Exclude Styles'a CLAUDE.md'deki listenin tamamını yaz. (3) Kayıt sırasında dinlerken yine tiz ya da vızıltılı üflemeli bir ses duyarsan o sürümü alma, yeniden üret. (4) Bitince taranan ülke listesini ve değişenleri commit mesajına yaz.
>
> **İPTAL (3 Aralık 2026: yerini "zurnasız" yeniden üretim aldı; kullanıcı zurna ve benzeri tiz nefesli/kamışlı çalgıları — zurna, surnay, mizmar, mijwiz, mutbij, halk obuası, gayda/tulum, hurdy-gurdy — bütün müziklerde yasakladı; TR de suno-zurnasiz-2026-12 işinde tulumsuz üretilir) — SUNO TÜRKİYE MODERN SENTEZ ALTERNATİFLERİ (3 Aralık 2026, kullanıcı: "Türkiye müziklerinin biri iyi biri kötü; modern sentez iki alternatif daha üret"; "Eleven Labs ile müzik üretme artık" — yalnız Suno):**
> `git pull --no-rebase`. Chrome'da suno.com → Create → **Custom**, **Instrumental açık**. Title: `Hayalet Avcilari - Turkiye Modern`.
> - **Style** (olduğu gibi yapıştır): `Modern Turkish electronic folk fusion instrumental, driving electronic beat around 112 BPM, punchy synth bass and bright arpeggiated synths, Black Sea kemenche playing a fast catchy melody, baglama saz answering, davul and darbuka layered with electronic drums, joyful energetic video game adventure music, steady groove from start to end, clean modern mix`
> - **Exclude Styles**: `vocals, singing, choir, rap, slow, ballad, sad, ambient, orchestra, zurna, surnay, mizmar, mijwiz, mutbij, oboe, bagpipe, tulum, gaida, hurdy-gurdy, shrill reed`
> - Bir kez üret (Suno 2 sürüm verir); gerekirse bir kez daha (toplam 4 aday). **İndirme hakkı harcama.**
> - Adayları kullanıcıya Suno uygulamasında (aynı hesap) dinlet; şu an oyundaki iki modern sürümle (4d954397…, c9d7a08a…) karşılaştırsın. Hangisi kalsın, hangisi gitsin, hangi yeni aday girsin sor.
> - Seçilenleri tarayıcıda MediaRecorder ile kaydet (audio/webm Opus, 48 kHz, 192 kbps) → `TR-1.webm`, `TR-2.webm` (oyunda kalacak eski sürüm de seçildiyse onun kaydı yerelde `suno_tr_potpori_kayit\` klasöründe).
> - Kullanıcı "oyuna koy" derse: `python3 hayalet-avcilari/araclar/muzik_kes.py isle --kod TR --gorev suno-tr-modern-2026-12 TR-1.webm TR-2.webm`, `node hayalet-avcilari/test/muzik-surum.test.mjs`, commit + push (yalnız `www/muzik/TR-*`, `www/ulke-muzikleri.js`, `araclar/muzik-kayit.json`). Oyun koduna dokunma. Bulut oturumu yayını yapar.
>
> **TAMAMLANDI (7094dde, modern iki sürüm oyunda) — SUNO TÜRKİYE POTPORİSİ DENEMESİ (2 Aralık 2026, kullanıcı: "Türk müziğini kemençe, bağlama ve tulumla karışık hareketli bir potpori müzik yap, deneyelim"; ardından "Suno'yu pencereden kullan"):**
> `git pull --no-rebase`. Chrome'da suno.com → Create → **Custom**, **Instrumental açık**. Title: `Hayalet Avcilari - Turkiye Potpori`.
> - **Style** (olduğu gibi yapıştır): `Upbeat instrumental Turkish folk medley, lively potpourri of Anatolian and Black Sea dance tunes, Black Sea kemenche (small three-string bowed fiddle) leading a fast 7/16 horon section, strummed and plucked baglama saz leading a halay section with davul, tulum (Turkish bagpipe) with buzzing drone leading a Laz dance section, grand finale with kemenche, baglama and tulum in call and response, davul and def frame drum, hand claps, joyful and energetic, around 132 BPM, acoustic traditional live performance, crisp clear mix`
> - **Exclude Styles**: `vocals, singing, choir, synth, EDM, electronic drums, electric guitar, piano, orchestra, slow, ballad, sad, ambient`
> - Suno iki sürüm üretir. **İndirme hakkı harcama:** önce kullanıcıya Suno uygulamasında (aynı hesap) iki sürümü dinlet, hangisini/hangilerini beğendiğini sor.
> - Beğenilen sürümler Aksiyon 2'deki gibi tarayıcıda MediaRecorder ile kaydedilir (audio/webm Opus, 48 kHz, 192 kbps) → `TR-1.webm`, `TR-2.webm`.
> - Yalnız kullanıcı "oyuna koy" derse: `python3 hayalet-avcilari/araclar/muzik_kes.py isle --kod TR --gorev suno-tr-potpori-2026-12 TR-1.webm TR-2.webm`, `node hayalet-avcilari/test/muzik-surum.test.mjs` ve `node hayalet-avcilari/test/muzik.test.mjs`, sonra commit + push (yalnız `www/muzik/TR-*`, `www/ulke-muzikleri.js`, `araclar/muzik-kayit.json`). Oyun koduna dokunma.
> - Bulut oturumunun ElevenLabs denemesi (75 sn, ~117 vuruş/dk) kullanıcıda; karşılaştırma için Suno sürümleri tercih edilirse ElevenLabs denemesi kullanılmaz.
>
> **ZEMİN UYUMU PAFTALARI (Z24-Z29): MAC YAPMASIN.** 28 Kasım 2026'dan beri bulut oturumu bunları Codex CLI ile (ChatGPT görsel aracı, kullanıcının ChatGPT hesabı) doğrudan üretiyor; Z25 geldi. Mac yalnız Suno işlerini yapsın.
>
> **SUNO GERÇEKÇİ DENEME (28 Kasım 2026, kullanıcı onayladı: "önce 2 ülkeyle dene"):** `git pull --no-rebase` sonra `araclar/SUNO-PENCERE-SIRA.md`'deki **yeni (gerçekçi kip) tariflerle yalnız UZ (Özbekistan) ve MA (Fas)** üret: Custom, Instrumental açık, Style ve Exclude Styles metinlerini olduğu gibi yapıştır. **İndirmeden önce** kullanıcıya Suno uygulamasında (aynı hesap) dinlet ve hangi sürümü istediğini sor; yalnız onaylanan tek sürümü indir (ülke başına 1 hak). `muzik_kes.py isle --kod UZ --gorev suno-gercekci-2026-11 <mp3>` (MA için de), sınama, commit + push. Başka ülke üretme/indirme (kalan hak 10; DE düzeltmesiyle birlikte en çok 3 kullanılır).
>
> **SUNO DÜZELTME (28 Kasım 2026):** 50 ülke bitti ve işlendi, teşekkürler. Bir düzeltme var: **DE (Almanya)** döngüsünün ek yeri `test/muzik.test.mjs` sınamasını geçmiyor (akı 183,8 > 150,8; başa dönüşte tık duyulabilir). Suno Library'de DE üretiminin **2. sürümünü** indir (yeni üretim gerekmez, 1 indirme hakkı), `python3 hayalet-avcilari/araclar/muzik_kes.py isle --kod DE --gorev suno-pencere-2026-11 ~/Downloads/DE-2.mp3` ile işle, `node hayalet-avcilari/test/muzik.test.mjs` çalıştır. Ek yeri sınaması geçerse commit + push. Geçmezse aynı tarifle bir kez yeniden üret, yine yalnız 1 sürüm indir. Kalan indirme hakkı 10; bundan fazlasını harcama.
>
> **EN ÖNCE — SUNO MÜZİK (27 Kasım 2026 akşam, kullanıcı Suno aboneliği aldı):** *"Onu Chrome'da pencereden kullanacağız. Şarkıları peş peşe ekleyip hazırlat, tek seferde indirebilirsin. O sanatsal güzel müzikleri hazırla."* Ayrıntılı sıra, Suno alanları (Style / Exclude / Instrumental), indirme sınırı (Pro 20, Premier 60 indirme/ay; ülke başına yalnız 1 sürüm indir) ve indirme sonrası işleme: **`araclar/SUNO-PENCERE-SIRA.md`**. Önce 1 numarayı üret, indir, işle; sorun yoksa kalanı peş peşe sıraya koy. Türkiye listede yok (olduğu gibi kalır). **Kullanıcı 50 ülkenin tarifini tek tek seçti (27 Kasım akşam; araclar/muzik-secimleri.json); sıra dosyası yalnız seçilen tarifleri içerir, 50 şarkı.** K17 ve K18 ChatGPT işleri bundan sonra.
>
> **YENİ (27 Kasım akşam):** **K18** dikey duvar parçaları (6 tema; `CHATGPT-ISTEMI-EK.md` K18) → `gorsel/hamek/K18.png`.
> **YENİ (27 Kasım öğleden sonra):** **K17** karaya çıkan timsah (tam beden yürüme, sudan çıkış, bekleme; `CHATGPT-ISTEMI-EK.md`
> K17) → `gorsel/hamek/K17.png`. Önceki sıra bitti (Y, J, N, K15/K16, H, B, A hepsi geldi ve kesildi/işlendi).
>
> **GÜNCEL SIRA (27 Kasım 2026, kullanıcı: "sana söylediğim yapılmayan ne varsa hepsini yap, kalan hiçbir iş olmasın,
> işi güzelce yönet"):** aşağıdaki sırayla, onay beklemeden, her paftadan sonra commit ve push. Z01–Z23, K13, K14, R51–R59,
> H01–H09, J01–J03 yapıldı.
> 1. **Y01–Y03** harita yerleşim planları (JSON metni, `CHATGPT-ISTEMI-YERLESIM.md`) → `gorsel/hamyerlesim/`
> 2. **J04, J05, J06** Buz, Volkan, Uzay yolculuk parçaları (`CHATGPT-ISTEMI-YOLCULUK.md`) → `gorsel/hamyol/`
> 3. **N14–N20** efekt animasyonları: şimşek, roket ve duman, şifa ve görünmezlik, güç açılışı ve hale, enerji ve baloncuk
>    mermisi, bölüm atlama ve hasar, donma ve çözülme (`CHATGPT-ISTEMI-ARAYUZ.md`) → `gorsel/hamui/`
> 4. **J12**, ardından **J07–J11** Dünya Turu yolculuk parçaları (kapalı köprü artık düz + kilitli kapı; istem güncel)
> 5. **K15, K16** kalan küçük efektler ve parçalar (`CHATGPT-ISTEMI-EK.md`) → `gorsel/hamek/`
> 6. **H10 → H11 → H12** (`CHATGPT-ISTEMI-HIKAYE.md`), **B01–B10**, **A01–A03**

0d. **Y01–Y03 (EN ÖNCE, kullanıcı istedi 27 Kasım 2026: "harita yerleşimlerini de ChatGPT yapsın, mantıklı ve güzel bir
   şekilde"):** `CHATGPT-ISTEMI-YERLESIM.md` — bölge yerleşim planları, ChatGPT'den JSON metni (resim değil). Kayıt
   `gorsel/hamyerlesim/Y01.json` … `Y03.json`; geçerli JSON olduğunu denetle.
1. **H01 (hemen):** `CHATGPT-ISTEMI-HIKAYE.md` › "Hatıra paftaları" › H01 (ülke 1–6; 1. hücre Türkiye'nin **bakır kahve cezvesi**:
   uzun saplı, el dövmesi bakır, köpüklü kahveli küçük cezve; fincan DEĞİL). Kayıt: `gorsel/hamhikaye/H01.png`.
   Kullanıcıya göster, onay gelince devam et.
1b. **R47–R50 (hemen):** `CHATGPT-ISTEMI-YENILEME.md` › G. Eğlenceli giriş ekranı ve H. bölüm geçişi kutlaması (kullanıcı istedi). Kayıt `gorsel/hamyeni/`.
1c. **K12 (hemen):** `CHATGPT-ISTEMI-EK.md` › K12 yuvaların hareketli sisi ve dumanı (kullanıcı istedi: "hayaletlerin çıktığı
   yerlerdeki sisli dumanlı görseller hareketli olsun"). Kayıt: `gorsel/hamek/K12.png`.
2. **K05 (hemen ardından):** `CHATGPT-ISTEMI-EK.md` › K05 kilitli köprü ve açılışı (kullanıcı istedi). Kayıt:
   `gorsel/hamek/K05.png`.
3. **K09–K11:** Yakında/Pamukkale önizlemesi, efsane silahlar, efsane parıltılar (`CHATGPT-ISTEMI-EK.md`, kullanıcı istedi).
3b. **K06–K08:** harita donatıları (`CHATGPT-ISTEMI-EK.md`, kullanıcı istedi).
4. **H02–H09:** kalan hatıra paftaları (aynı dosya). Toplu göstermek yeterli.
5. ~~K03, K04~~ yapıldı (bulut Claude kesti; mor bulutlar griye boyandı).
6. ~~K02 kararı~~ kullanıcı onayladı.
7. **H10–H12, B01–B10, A01–A03:** hikâye resimleri ve animasyonlar (`CHATGPT-ISTEMI-HIKAYE.md`).
8. **J01–J12:** yolculuk paftaları (`CHATGPT-ISTEMI-YOLCULUK.md`).

Her paftadan sonra commit ve push yap (çalışma dalı `ccr-e316a7ca-5sw0ow`); bulut oturumu kesip oyuna bağlar
(`araclar/gorsel_kes.py`: H01–H09 → `hatira-<KOD>`, K01 → `an-carpilma-*`).
9. **R01–R46:** `CHATGPT-ISTEMI-YENILEME.md` — kodla çizilen her şeyin ChatGPT karşılığı (kullanıcı: "senin hazırladığın görsel kalmasın").

**Kalıcı kural (kullanıcı, 25 Kasım 2026):** Oyundaki bütün görseller ChatGPT'ye ürettirilir; kodla çizilmiş görsel kalmaz.
