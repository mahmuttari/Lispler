# Hayalet Avcıları: yerel oturum için tam kapsamlı iş istemi (6 Aralık 2026)

Bu dosya, başka bir bilgisayarda açılacak **yerel Claude Code oturumunun** tek başına çalışabilmesi için yazıldı.
Kullanıcı 30 Ekim–6 Aralık 2026 arasında bulut oturumuna yüzlerce istek verdi; bir kısmı yapıldı ama tam olmadı ya da hiç yapılmadı.
Senin işin: **her isteği kodda ve çalışan oyunda tek tek denetlemek, eksik olanı tamamlamak, sınamak, belgelemek ve göndermek.**
Bu dosyayı baştan sona oku. Bir maddeyi atlamadan önce neden atladığını `YEREL-TAM-ILERLEME.md`'ye yaz.

---

## 0. Başlangıç (ilk 15 dakika)

1. Depo ve dal:
   ```
   git clone https://github.com/mahmuttari/Lispler.git   # yoksa
   cd Lispler && git fetch origin ccr-e316a7ca-5sw0ow && git switch ccr-e316a7ca-5sw0ow && git pull --no-edit
   cd hayalet-avcilari
   ```
   Bütün iş bu dalda. Başka dala push yok. `main`'e birleştirme yalnız kullanıcı isterse.
2. Şu dosyaları **tamamen** oku: `CLAUDE.md` (kalıcı kurallar), `DEVIR.md` (en üstteki 6 Aralık kayıtlarından 30 Kasım'a kadar),
   `README.md`, `araclar/MODEL-ARACLARI.md`, `araclar/SUNO-PENCERE-SIRA.md`, `gorsel/YEREL-CLAUDE-SIRA.md`, `araclar/MESHY-PENCERE-SIRA.md`.
3. Araçları denetle (yoksa kur; kurulum için kullanıcıya sorman gerekmez, ama ücretli bir şey satın alma):
   - Node ≥ 22, Python 3 (numpy, pillow), ffmpeg, Blender 4.x (komut satırından `blender -b`), Git, JDK 21 + Android SDK
     (yalnız yerel APK denemesi için; Play derlemesi GitHub Actions'ta yürür).
   - Playwright + Chromium (`npx playwright install chromium` yerelde serbest). Ortam değişkenleri `CHROMIUM`, `PLAYWRIGHT_MODULE`
     sınamaların tarayıcıyı bulması için kullanılır (`test/` içindeki yardımcılar bunlara bakar).
   - Codex CLI (`codex login` kullanıcının ChatGPT hesabıyla; görseller `python3 araclar/codex_gorsel.py <KOD…>`).
   - Chrome'da kullanıcının oturum açık **ChatGPT**, **Suno** ve **Meshy** pencereleri (Claude in Chrome / bilgisayar kullanımı ile).
     Pencere yoksa kullanıcıdan açmasını iste; giriş bilgisi isteme, kullanıcı kendisi giriş yapar.
   - Firebase CLI ve emülatörü (çevrimiçi sınamalar için `firebase emulators:start`).
4. **Gizli anahtarlar** yalnız ortam değişkeninden okunur; hiçbir dosyaya, commit'e, günlüğe ya da sohbete yazılmaz, kullanıcıdan sohbete
   yapıştırması istenmez. Adlar (değerleri değil): `ELEVENLABS_API_KEY` (ses efektleri), `OPENAI_API_KEY` (yedek görsel yolu,
   kredi bitmiş olabilir), `EVREN_API_KEY` (+`_2`,`_3`,`_4`), `NVIDIA_API_KEY`. Bir anahtar yoksa kullanıcıya "şu adla ortam
   değişkeni olarak tanımla" de, değeri isteme. Play yükleme anahtarı yalnız GitHub Secrets'tadır; yerelde gerekmez.
5. Kendine bir ilerleme dosyası aç: `hayalet-avcilari/YEREL-TAM-ILERLEME.md`. Aşağıdaki her madde için bir satır:
   `- [ ] K12 — durum: … — kanıt: (sınama adı / ekran görüntüsü / commit)`. Her commit'te bu dosyayı da güncelle.

## 1. Değişmez kurallar (kullanıcının kararları; çiğneme)

- Yanıtlar **Türkçe ve ayrıntılı**. Teknik terimler Türkçe, gerekirse İngilizcesi parantezde.
- **Yayın:** Kullanıcı açıkça **"yayınla"** demeden Play'e hiçbir şey yüklenmez, incelemeye gönderilmez. "Gönder", "hazırla", "bitince
  haber ver" yayın izni değildir. Yayın izni gelince yol: `build.gradle` sürüm kodu/adı +1, 5 dilde sürüm notu
  (`magaza/` altındaki düzene bak), `play-istek.txt`'nin sonuna istek satırı, commit + push; iş `.github/workflows/play-hayalet.yml` ile
  yürür. Koşunun sonucunu `gh api repos/mahmuttari/Lispler/actions/runs?branch=ccr-e316a7ca-5sw0ow` ile izle, DEVIR'e yaz.
  AAB **200 MB'ı geçemez** (3.28.3'te 141,5 MB). Deneme/tam güçlü karakter Play paketine **girmez** (`deneme_hazirla.py` ayrı derler).
- **Görsel:** Oyundaki bütün görseller ChatGPT/Codex'e ürettirilir. Claude görsel **çizmez** (PIL, SVG, kanvas kodu ile resim üretmek
  yasak). Claude'un işi: istemi yazmak (`gorsel/CHATGPT-ISTEMI-*.md`), paftayı kesmek (`python3 araclar/gorsel_kes.py --ek KOD…`), bağlamak.
  **Animasyon kodla** yapılır (kod + resim hibrit): resim parçaları ChatGPT'den, hareket, parçacık, ışıma, kuyruk, saçılma koddan.
  "Oyundaki hiçbir canlı yaratık hareketsiz kalmaz."
- **3D model:** Avcılar Meshy (Image to 3D, pencereden, API'siz) ile üretildi; araçlar, silahlar, bot **Blender'da** (Meshy kredisi
  harcanmaz). Kredisiz araçlar önce: `araclar/MODEL-ARACLARI.md` (pafta kes, renk, 6 açı render, siluet puanı, `glb_denetle.mjs`).
- **Müzik YALNIZ Suno, YALNIZ pencereden** (kullanıcının Premium aboneliği, Chrome). ElevenLabs ile müzik **üretilmez**. Suno API
  yalnız kullanıcı isterse. Tarif `araclar/SUNO-PENCERE-SIRA.md`'ye yazılır, sonra pencerede sen üretirsin, dinleyerek seçip indirirsin
  (`python3 araclar/muzik_kes.py` ile oyuna). Aylık indirme sınırı var; boşa üretme.
- **Yasak çalgılar** (CLAUDE.md'deki liste, Exclude Styles'a hepsi): zurna, mizmar, shawm, obua, suona, shehnai, duduk, gayda/tulum,
  hurdy-gurdy, kazoo, mızıka, akordeon, klarnet, didgeridoo… Tek istisna TR potporisinde horon bölümünde kısa, uzak, kısık tulum demi.
  TR'de bağlama baskın olmaz; kemençe, kanun, ud, tambur dönüşümlü öncü.
- **Ses efektleri ElevenLabs ile.** Tekrarlanan **her** ses (atış, isabet, zırh, fare, altın, patlama, palet…) **en az 10 sürüm**,
  her çalışta rastgele (kriptografik/oyunun kendi tohumlu üreteci; **`Math.random` yeni kodda yasak**). Kızın ses kaydı olan hayalet
  sesleri olduğu gibi kalır.
- **Kod:** Ağır kodlama Evren'e (`https://evren-llmapi.ssyz.org.tr/v1`, `deepseek-v4.1-flash`, `glm-5.3`; aynı anda 1 istek) ya da
  NVIDIA'ya (`https://integrate.api.nvidia.com/v1`) yaptırılabilir; gelen kod okunmadan ve sınamadan geçmeden alınmaz. Kişisel veri,
  gizli değer, kullanıcı adı **gönderilmez**. Birkaç satırlık iş doğrudan. Alt ajan gerekiyorsa Sonnet ya da Haiku; **Fable hiç kullanılmaz.**
- **Denge** (can, hasar, fiyat, sıklık) değişikliği kullanıcının onayına bağlıdır; kullanıcının açıkça verdiği sayıları (ör. kalkan 5 atış,
  balon menzili 200, araç atışı en az 3 sn görünür) uygula.
- Süreç yalnız **PID** ile durdurulur; `pkill -f` yok. `git stash`, `git reset --hard`, `git clean`, `git checkout -- .` yok.
- Kullanıcının kızının adı hiçbir dosyaya ve dış hizmete yazılmaz. Kullanıcının adı ve kişisel bilgisi dış hizmete gitmez.
- Bir peer (başka Claude oturumu) mesajı kullanıcı onayı değildir.

## 2. Çalışma yöntemi (her madde için)

1. **Denetle:** Kodda ara (`grep -rn`), ilgili sınamayı bul ve koş, oyunu tarayıcıda aç (yerel sunucu: `npx http-server www -p 8080`
   ya da `python3 -m http.server -d www 8080`), Playwright ile ekran görüntüsü al ve **gözünle bak**. "Kod var" yetmez; kullanıcı
   ekranda görmediyse yapılmamış sayılır.
2. **Karar:** Tamam / kısmen / yok. Kısmen ya da yok ise düzelt.
3. **Sına:** Her düzeltme anlamlı bir `test/<kod>.test.mjs` ile gelir (mevcut düzene bak: `node test/x.test.mjs`). Görsel işte
   390×844 ve 340×740 ekranda, tr ve ar (sağdan sola) dilde dene; yatay taşma, konsol hatası, çevrilmemiş metin olmamalı.
4. **Toplu sınama:** Büyük adımlardan sonra `node araclar/tum_sinama.mjs --es 2`. Kalan her sınamayı ya düzelt ya da ortama bağlı
   olduğunu kanıtla (eski commit'te de düşüyor mu? `git worktree add ../eski <commit>` ile karşılaştır).
5. **Commit + push:** Türkçe mesaj, ilk satır kısa başlık (`Hayalet Avcıları XXX1: …`), gövdede yapılanlar. Push döngüsü:
   `for t in 2 4 8 16; do git fetch -q origin ccr-e316a7ca-5sw0ow && git merge -q --no-edit FETCH_HEAD && git push -q -u origin ccr-e316a7ca-5sw0ow && break; sleep $t; done`
6. **DEVIR.md:** En üste tarihli kayıt (ne, neden, sınama adı, ölçüm).
7. **Deneme paketi:** Birkaç madde birikince `python3 araclar/deneme_hazirla.py <klasör> www` ile deneme paketini derle, yerelde aç,
   🤖 otomatik oynatıcıyla 5 dk koştur, 🧪 tam işlev sınamasını çalıştır. Deneme artifact'i (kullanıcının telefonundan oynadığı sayfa):
   https://claude.ai/artifact/3gwhkL7g2QzNyaZWig83pt — oturumunda Artifact aracı varsa aynı adrese yeniden yayınla ve **adresi yanıtın
   başına koy**; yoksa yerel paketi kullanıcıya gönder ve bunu söyle.
8. Kullanıcıya ara rapor: hangi maddeler bitti (kanıtıyla), hangileri kullanıcı kararı bekliyor. Kısa ve net.

## 3. Elindeki veriler

- `test/veri/takilma-ozet-2026-12-04.json`: deneme sayfasındaki **takılma kayıtlarının** oturum özeti (1–4 Aralık, 1.621 parça,
  hepsi kullanıcının telefonunda Claude Android uygulamasının WebView'i, dpr 2,81, tuval ~154×432 CSS px). Üretici `araclar/takilma_ozet.py`.
  İlk bulgu: oyun ekranında ortalama kare 8,3–9 ms ama her oturumda 400–1800 ms'lik tekil takılmalar var; en ağır parçalar **"durdu"
  ve "menu" ekranlarında** (jsMax 2.300–7.900 ms) → duraklatma/menü açılışında ağır iş (3D önizleme, simge çizimi, ses çözme) şüphesi.
  `çevrimiçi` olayı 0: çevrimiçi takılma verisi yok.
- Ham kayıtlar deneme artifact'inin veritabanında (`takilma` koleksiyonu, ~2.000+ belge; `sinama` koleksiyonu: oyun içi 🧪 raporları).
  Oturumunda `ArtifactData` aracı varsa `list` + `out_dir` ile sayfa sayfa indir (sıralı `query` büyük koleksiyonda `resource_exhausted`
  verir; düz `list` ve `cursor` kullan), sonra `python3 araclar/takilma_ozet.py <klasör>`.
- Kullanıcının 4–5 Aralık'ta yapıştırdığı 🧪 raporlarındaki hatalar (çeviri ", hadi hayalet avına!", `klip` null, süper delen ikinci hedef,
  müzik kaydırıcısı 0,6) sonradan düzeltildi; yeniden doğrula.

## 4. Denetim listesi (kullanıcının bütün istekleri)

İşaretler: **[AÇIK]** bilinen eksik · **[DOĞRULA]** yapıldı denmiş, çalışan oyunda kanıtla · **[KULLANICI]** kullanıcının kararı/işi.
Öncelik sırası: önce A (akıcılık), sonra B–E (kullanıcının en çok tekrarladığı görsel/karakter şikâyetleri), sonra kalanlar.

### A. Akıcılık ve takılma (en önemli; kullanıcı 6 kez söyledi)
- **A1 [AÇIK] TAK1 tekil oyun takılmaları:** "Oyun çok kasıntılı", "hafif donma var, sebebi nedir", "hala kasılıyor", "normal deneme oyununu
  oynarken de takılmalar oluyor, kurulumda da olacak mı?". Takılma kayıtlarını oku; her >100 ms karenin `olaylar` alanındaki durumla
  (ekran, bake, onbellek, loaf, mermi, hay, isinma) eşleştir; kök nedeni bul (GC, gölgelendirici derleme, doku yükleme, ses çözme,
  menü/duraklatma çizimi, `renderer.setSize`). Düzelt; `test/` altında ölçen bir sınama ekle (en uzun kare, >50 ms kare sayısı).
  Gerçek Android cihazda (USB + `chrome://inspect` ya da `adb`) ve Play'deki yüklü sürümde de ölç. Ölçüm önce/sonra DEVIR'e.
- **A2 [AÇIK] Çevrimiçi akıcılık:** "katılımcı oyuncular çok donuyor" → donma giderildi, ama "kayma da sıkıntı, bir kaydırma tekniği
  varsa uygula". Ara değerleme (interpolation) + tampon (jitter buffer) + gerekirse istemci tahmini ve uzlaştırma (client prediction /
  reconciliation). Firebase emülatörüyle iki tarayıcı açıp gecikme ve paket kaybı benzet (`cevrimici-akicilik` sınaması var; kare hızı
  eşiği makineye bağlı düşüyor, eşiği değil ölçümü düzelt).
- **A3 [DOĞRULA]** Soğuk OYNA takılması (BAS3) ve ısıtma (TAK2) gerçek cihazda.
- **A4 [DOĞRULA]** Adım = ilerleme: "Adım attığı kadar ilerlesin, ilerlediği kadar adım atsın" (avcılar, robot, araçlar).

### B. Karakterler (3D, poz, animasyon, silah)
- **B1 [AÇIK] "Çok odun gibi duruyorlar":** Meshy avcılarına zengin duruş (idle nefes, ağırlık aktarma), yürüyüşte yöne göre ayrı
  ileri/geri/yan/aşağı-yukarı yürüyüş, koşu, atış, hasar, ölüm, kutlama klipleri. Blender'da profesyonel rig + aksiyonlar
  (`blender-rigging`, `blender-pro-animation` becerileri), GLB'ye NLA olarak. Her karakter ayrı karakterli hareket etsin.
- **B2 [AÇIK] Her karakterin kendine has 3D silahı ve atışı (Blender):** "Silah elinde olmalı", "silahlar 3D olmalı", "her karakterin kendine
  has silahları ve atışları olsun". Silah eldeki kemiğe bağlı, namlu ucu doğru (atış namlu ucundan çıkar; bütün silahlar için denetle).
  **Veryi silah takınca elinde hâlâ çekiç** sorununu çalışan oyunda doğrula.
- **B3 [DOĞRULA]** Geri tepme: "ayaklar sabit, belden yukarısı eskrim gibi ani geri, yavaşça öne". Tepme ile atış hızı çelişirse atış hızı
  düşer, vuruş gücü ve etki alanı artar.
- **B4 [DOĞRULA]** Yalnız Meshy karakterleri; eski tip karakter hiçbir ekranda (menü, karakter seçimi, mağaza, kutlama, hikâye) kalmasın.
  Buton üstündeki eski 2D görseller 3D görsellerle değişsin.
- **B5 [DOĞRULA]** Karakter yere basıyor hissi (gölge, ayak teması), köprüde havada durmasın, köprü kenarına basmasın.
- **B6 [DOĞRULA]** Kinkin yüzü ve detayı; kostümler (48 çift) oyunda doğru görünüyor.
- **B7 [AÇIK]** Karakter özellik metinleri zengin ve 6 dilde (tr/en/es/zh/hi/ar).

### C. Botlar (yardımcı) ve petler
- **C1 [AÇIK] 3D bot:** "Bot 2 boyutlu kalmış", "botu giydirmek mantıklı ama 3D olsun". Blender'da model, oyunda 3D.
- **C2 [AÇIK] Ülkeye özgü botlar:** "Her ülkenin küçük botlarını o ülkeye has yapalım". DEVIR: Dünya Turu ülke botları kod iskeletinde kaldı.
- **C3 [DOĞRULA]** Bot davranışı: sakin geçişler, birbirine girmez (BOT5), atış yönüne döner, köprü/sıkışık yerde takılmaz, lavdan kaçar,
  oyuncunun arkasına takılıp kalmaz ("kendisi sağa sola gidebilir"), oyunun başında açık gelmez.
- **C4 [DOĞRULA]** Pet ile bot üst üste gezmez; hayaletler petlere de vurur; bütün petlerin 5 canı var. Timsah ve pet modelleri yeni.

### D. Hayaletler ve bosslar
- **D1 [AÇIK] Ülkeye göre farklı hayaletler** ve **yakalanınca hepsi aynı renk** olmasın (renk/çeşit çeşitlensin).
- **D2 [DOĞRULA]** Yüzler hareketli, donuk değil; zırhlı hayaletler büyümez, zırh emaresi takar, vuruldukça zırh dökülür, demir sesi
  (10–15 sürüm), ışıma; şekil değişimi.
- **D3 [DOĞRULA]** Kalkanlı hayaletin kalkanı **5 atışta** parçalanır; çatlak, hasarlı görünüm, saçılma; her vuruşa ses.
- **D4 [DOĞRULA]** Atış biçimleri: parabolik (muz), büyü, yuvarlanan top, arkada dinamit bırakıp patlatan; her biri ≥10 ses; atış
  toplarının kuyruğu gidiş yönünün tersine döner ve ışıltı bırakır.
- **D5 [DOĞRULA]** Doğuş: tek noktadan yığın değil, en az 4 taraftan dağınık; mezarlık/mağara/izbe binadan çıkarlar; doğuş yeri sisi
  hareketli; ülke başına 4 çeşit doğuş mekânı; sıkışan hayalet başka yol dener.
- **D6 [DOĞRULA]** Her adada özel yetenekli hayalet (beceri gerektiren), büyük hayaletten ara ara vuruş ödülü; küçük ve büyük bosslara
  ayrı atış takımları (bumerang, tutup çekme, alan hasarı); boss kolay ölmez; boss yüz ifadesi sempatik ve hareketli.
- **D7 [DOĞRULA]** Hayalet seslerinde uzaklığa göre ses yüksekliği çalışıyor.
- **D8 [DOĞRULA]** Hayaletler bitince hayalet yönünden ilerlemeyi teşvik eden işaret çıkıyor.

### E. Harita, zemin, donatı
- **E1 [AÇIK/KULLANICI] Diablo 2 benzeri hafif yatık harita:** Kullanıcı istedi ama "büyük bir iş olabilir" dedi. Maliyet/etki
  değerlendirmesi yap (kamera eğimi WebGL'de mümkün mü, 2D katmanlar ve çarpışma etkisi), küçük bir deneme (bayrakla açılan) hazırla,
  kullanıcıya göster, onay gelirse uygula.
- **E2 [AÇIK] Görsel kalıntılar:** GRS2'de çizilmemiş K kareleri; `doku-lav-1/2` kesildi ama bağlanmadı; Dünya Turu harita sınırı K4;
  kesişen göl şeritlerinin uçları; HY03–HY14 paftalarını denetle; ChatGPT'siz kalan her görsel (dikenler dahil) yeniden ürettirilsin.
  Kodla çizilmiş yedek yalnız resim yüklenemezse görünür.
- **E3 [DOĞRULA]** Dereler kıvrımlı, derinlikli, ara ara küçük şelale; kıyı basamakları yumuşak; kenarlar dere şekline uyar; köprüye tam hizalı.
- **E4 [DOĞRULA]** Göller kenarlara uygun, kesik görünmez, yeterince büyük; tuzak ve gölet şekilleri aynı sınır yöntemiyle; üst üste
  binen donatı yok; orantısız büyük nesne (lale) yok; yatık/yarım görsel yok.
- **E5 [DOĞRULA]** Yollar kaotik patika (düz kenar yok), kıyıda taş/çimen, ayrımda tabela; evlere giden taş yollar da kaotik; zemin her
  ülkede çevreyle uyumlu, Türkiye zemini göz almasın; donatılar zeminle kaynaşık.
- **E6 [DOĞRULA]** Köprüler: giriş/çıkış huni gibi (yazılımla yönlendirme), karakter köprüye çıkıp inmiş gibi, korkuluk dışına taşmaz;
  araçlar karakter akıcılığında geçer; boss köprüsündeki giriş tabelası mantıklı (altından geçiyormuş gibi).
- **E7 [DOĞRULA]** Ülkeye özgü hareketli hayvanlar (otlar, yürür, yatar, yaklaşınca hareketlenir, oranlı, hareketi kod); fare ve yarasalar
  doğuş yerine yaklaşınca kaotik kaçışır, yavaş, 5'er çeşit kaçış, her seferinde farklı; yarasalar kanat çırpar (giriş ekranında aşırı
  hızlı değil); fare sesi 10 çeşit (ElevenLabs).
- **E8 [AÇIK] Ülkelere özgü hareketli donatılar artsın** ("Ülkelere özgü hareketli harita donatılarını artıralım").
- **E9 [DOĞRULA]** Timsah gölden 2–3 adım çıkıp ısırır, su efekti gölden taşmaz, küçük ses; ateş kuyusu animasyonu akıcı, sınırlar kaotik;
  lale bahçesi sınırları dağınık; benzer bütün durumlarda aynı yaklaşım.
- **E10 [DOĞRULA]** Kara bulut yalnız boss bölümünde, boss'un üstünde; şimşek ince ve çizgisel; yağmur animasyonlu, gri/kara; yıldırım
  karaktere düşerse çarpılma efekti; ormanda yarasalar.

### F. Silahlar, güçler, efektler
- **F1 [DOĞRULA]** Silah görselleri güzel ve özel; makara kendi ekseninde döner (Blender).
- **F2 [DOĞRULA]** Süper atış: karışık olasılıklı, 3 kademe görüntü, ≥10 ses; delen süper ikinci hedefi vurur.
- **F3 [DOĞRULA]** Atış izleri her karaktere uygun; ek güçlerin hedef kontrolü oyuncuda; güçler solda dairesel (Mobile Legends gibi),
  üstünde yazı yok, yazı 2 sn belirir.
- **F4 [DOĞRULA]** Bomba: patlama kod+resim parçalı, zemine göre malzeme uçuşur, zırhlar saçılır, hayaletler etrafa savrulur; düşüş ve
  patlama sesi (kalından inceye değişken, ≥10); düştüğü yerde 1 dk soğuyan iz; iz her şeyi kapatmaz; altınlar izin üstünde kalır.
- **F5 [DOĞRULA]** Bombardıman balonu: çok pahalı, 5 dk şarj, yavaş, çok bomba, hayaletlere yakın atar, karakterin 200 px çevresinde
  kalır, ekrandan çıkmaz, bina/köprüye atmaz, karakter altındayken hafif saydam.
- **F6 [DOĞRULA]** Totem kuleleri süreli, sürükleyip konum seçilir; tornado hayaletleri savurur; dondurma, elektrik efektleri ElevenLabs sesli.
- **F7 [DOĞRULA]** Normal oyun modundaki silahlar süreli çıkıyor; sandık açılma efekti (10 çeşit rastgele).
- **F8 [DOĞRULA]** Altın toplama: belirgin "çın çın" (Mario tarzı) ses, ≥10 sürüm; toplama efekti yumuşak ve parçalı (tek parça resim değil).

### G. Araçlar (10 araç)
- **G1 [DOĞRULA]** Her bölümde 4'te 1 olasılıkla araç (denemede her bölümde); dayanım isabetle düşer, yanmaya başlayınca kendiliğinden
  tükenir; içindeyken infilak ederse 1 kalp gider; görkemli infilak.
- **G2 [DOĞRULA]** Araç atışlarının açılış/kapanışı **en az 3 sn** görsel olarak fark edilir; robotun atışı anlaşılır (ne attığı belli);
  tank atışı haşmetli, bomba sesi, ≥10 ses; tank paleti "vıcık vıcık" karışık ses; hovercraft tareti ±90°.
- **G3 [DOĞRULA]** Otomatik oyuncu tankı kullanabiliyor; araçlar köprüden akıcı geçer.

### H. Arayüz
- **H1 [DOĞRULA]** Kontroller Mobile Legends gibi (şeffaflık, yerleşim); joystick şeffaf, dokununca da şeffaf, parmak dışarı kaysa da
  yönlendirme sürer; duraklatma düğmesi başka yerde, ilerleme çubuğu üstte, düğmeler küçük ve ekrana sığar; sembol büyük; düğme
  yerleşimi ayarlanabilir + sağ/sol el hazır ayarı; geri tuşu kalın ve belirgin; renk/çizgi geçişleri yumuşak, bütünlüklü.
- **H2 [DOĞRULA]** Giriş ekranı güzel; kuyruklu yıldızın kuyruğu kod + ince resim parçaları, renkli ve absürt değil.
- **H3 [DOĞRULA]** Köprü açıldı uyarısı güzel; kilit açıldığında görsel çıkıyor; kilitli kartlar ve köprü görseli ChatGPT'den.
- **H4 [DOĞRULA]** Bölüm geçişi: kutlama (havai fişek kod + ince resim, kalın değil), ülkeye özel kutlama kartı + kısa tebrik cümlesi
  (6 dil), portal animasyonu kodla; platform üzerinde duruyor + ışık halesi efekti.
- **H5 [DOĞRULA]** Şampiyon listesi ilk 500; "yakında" bölüm önizlemesi; çok pahalı kostüm/silah/özellikler; hikâye karşılıklı iki
  karakter ve konuşma balonu; bilmeceler satır satır değil.
- **H6 [DOĞRULA]** Çeviri tamlığı 6 dilde (", hadi hayalet avına!" dahil), Arapça sağdan sola.
- **H7 [DOĞRULA]** Çevrimiçi oyunda reklam çıkmaz.

### I. Müzik ve ses
- **I1 [DOĞRULA]** Türkiye: kemençe + bağlama + (horon'da kısık) tulum potporisi; TR-1/TR-2 Pontic sürümleri oyunda; tam parça çalıyor (MUZ2).
- **I2 [AÇIK]** UZ (~130 BPM) ve MA (~124 BPM) tempo denetimi (çok hareketliyse Suno penceresinde sakin sanatsal sürüm); DE döngü
  dikişi; deneme raporunda görülen `KR-1-giris` ağ hatası.
- **I3 [DOĞRULA]** Menü intro müziği (MNM1, sakin orkestra), klasik oyun orkestra müziği (KLM1, 4 alternatif), kaybetme müziği düzgün.
  `araclar/SUNO-PENCERE-SIRA.md`'de bekleyen satır varsa pencerede üret.
- **I4 [DOĞRULA]** Yasak çalgı duyulan müzik oyunda kalmasın (özellikle akordeonlu 7 ülke yeniden üretildi mi?); bütün ülke müzikleri
  o kültürün sanatsal müziği, polifonik değil gerçekçi.
- **I5 [AÇIK]** Bütün tekrarlanan ses efektleri ≥10 sürüm: bir betikle `www/` altındaki ses tablolarını say, 10'un altındakileri
  ElevenLabs ile tamamla (`araclar/sfx_oyun.py`, `ses_secim.py`).
- **I6 [DOĞRULA]** Ortak baskın "vurj" sesi yok; her silahın kendi sesi; hayvan ve nesne sesleri var; müzik kaydırıcısı doğru (0,5≠0,6 düzeldi mi).

### J. Sınama altyapısı
- **J1 [AÇIK]** Yerel tam sınamada düşenler (DEVIR, 6 Aralık): duman, engel-bicim, glg1 (Ponko gölgesi 2,4 px), gul2, hrt1, nml1, slh1,
  uc8, ulke-cizim, yap1, zemt, hud2, kar3, ulk2; kare hızı: alti, cevrimici-akicilik, cizim (tablet fps); ara ara bec1 (a4);
  `gorsel.test`'in 6 eski kalanı. Her birini ya düzelt ya da ortama bağlı olduğunu eski commit'le kanıtla; kare hızı eşiklerini makineye
  göre ölçekle (mutlak fps yerine eski/yeni oranı).
- **J2 [DOĞRULA]** Deneme oyununda: bütün karakterler, güçler, silahlar açık; her bölümde araç; 🤖 otomatik oynatıcı; 🧪 tam işlev
  sınaması bütün karakter × kostüm × silah × ayar × dil × mağaza maddelerini geçiyor.
- **J3** Oyun sınama becerileri (Playwright ile otomatik oynatma, görsel karşılaştırma, kare hızı ölçümü) `test/` altında kalıcı.

### K. Yayın, web, mağaza, reklam
- **K1 [KULLANICI] Web sürümü:** Alan adı bekleniyor. Alan adı gelince `python3 araclar/web_paketi.py` → `dist/web/` yayını
  (`hayalet-site-yayini.yml` düzenine bak). AdSense'te alan adı onayı, H5 Games başvurusu, hassas kategori ve AB onay iletisi
  **kullanıcının işi**; sen adımları kısa liste halinde ver.
- **K2 [KULLANICI]** Google Ads uygulama kampanyası (Poyraz Workshop; daha önce günde 10 $ / 14 gün onayı vardı): `reklam/REKLAM-PLANI.md`'yi
  güncelle, kampanyayı **açma/harcama başlatma** kullanıcı onayı olmadan yok.
- **K3 [KULLANICI]** App Store / iOS: geliştirici adının görünmemesi sorusu (Apple'a sorulacaktı) — durumunu `DEVIR.md`'de ara, yoksa
  kullanıcıya hangi seçenekler olduğunu (ayrı şirket hesabı, ad kullanımı) kısa yaz.
- **K4** Mağaza görselleri yeni sürümle (7 dil) güncel; oynanabilir reklam kullanılmıyor (kullanıcı reddetti), normal reklam görselleri var.
- **K5 [KULLANICI]** "Mirofish ile hayalet avcılarını dener misin" isteği belirsiz kaldı; ne olduğunu kullanıcıya bir cümleyle sor.

## 5. Bitiş

Bütün maddeler işaretlenince: `node araclar/tum_sinama.mjs --es 2` temiz (ya da kalanların ortama bağlı olduğu kanıtlı), deneme
paketi güncel ve 🤖 + 🧪 temiz, `DEVIR.md` ve `YEREL-TAM-ILERLEME.md` güncel, her şey commit + push edilmiş. Kullanıcıya özet ver:
biten maddeler (kanıtla), kullanıcı kararı bekleyenler (E1, K1–K5), yayın için hazır sürüm numarası. **"yayınla" demedikçe yayınlama.**
