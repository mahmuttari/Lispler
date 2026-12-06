# YEREL-TAM-ILERLEME (YEREL-TAM-ISTEM.md maddelerinin durumu)

Başlangıç: 6 Aralık 2026, yerel oturum (Windows, 2. bilgisayar), dal `ccr-e316a7ca-5sw0ow`.
Biçim: `- [ ] Kod — durum — kanıt`. [x] = çalışan oyunda kanıtlandı; [~] = kısmen; [ ] = yapılmadı/sırada; [K] = kullanıcı kararı/işi.
"Kod denetimi" = Explore ajanının salt okunur taraması (dosya:satır ve sınama adları); çalışan oyunda ayrıca bakılanlar ayrıca yazılı.

## 0. Kurulum
- [x] Dal alındı (9047649), istem dosyası okundu; CLAUDE.md, DEVIR (6–5 Aralık kayıtları), MODEL-ARACLARI okundu.
- [x] Node 24, Python 3.12 (numpy, pillow), ffmpeg 9, Blender 5.3 (`C:/Program Files/Blender Foundation/Blender 5.3`), JDK 21 (`C:/dev/pw/jdk`),
  Playwright + Chromium (`C:/dev/pw`), Firebase CLI, gh — var. Codex CLI kuruldu (0.174), oturum açık. `python3` komutu yoktu:
  Python312 klasörüne `python3.exe` kopyası kondu (sınamalar `python3` çağırıyor).
- [~] Ortam değişkenleri: `EVREN_API_KEY`, `NVIDIA_API_KEY` tanımlı; **`ELEVENLABS_API_KEY` ve `OPENAI_API_KEY` tanımlı değil** (I5 ses
  efektleri için kullanıcının ELEVENLABS_API_KEY'i ortam değişkeni olarak tanımlaması gerekiyor).
- [~] Takılma ham kayıtları (deneme artifact db `takilma`) bu oturumdan okunamadı (artifact başka hesapta: "not found"). Yerine yerel ölçüm
  aracı yazıldı: `araclar/takilma_olc.mjs` (deneme kaydedicisi + 🤖 oynatıcı + CPU yavaşlatma + Chrome izi + örnekleyici profil).
- [x] Deneme araçları Windows'ta çalışır: `deneme_hazirla.py` UTF-8 (deneme-kayit, derin-sinama geçer); 🧪 `deneme-sinama.js` GL4'e
  uyarlandı (toggle3d yok). derin-sinama: bütün maddeler ✅, 6 dil × 2 genişlik temiz.

## A. Akıcılık
- [~] A1 TAK1 tekil takılmalar — TAK4 (iki commit). Düzeltilen kök nedenler (CPU 4× yavaş ölçüm):
  1. Dünya Turu ilk açılışı (51 küçük resim eşzamanlı çizim + PNG kodlama + 51 ülke resmi yükleme): 666 → 25 ms.
  2. "▶ Başla" / "🔁 Tekrar Oyna" eşzamanlı yükleme → parçalı (tıklama 229/120 ms → <2 ms).
  3. Resimler çözülmeden kayda giriyordu → `img.decode()` sonrası.
  4. ⏸ menüsünde her kare tam çizim → saniyede en çok 1 (duraklat/sürdür uzun görevi 66/67 ms → 0).
  5. Menüye dönüşte karakter düğmeleri yeniden kuruluyordu → resim aynıysa atlanır (menü dönüşü JS ~300 → ~100 ms; OYNA en uzun
     görev 119 → 58 ms).
  Kanıt: test/tak4 (a–g) 8/8; eski kod a–e'de kalır. dunya-turu 47/47, tak1 15/15, men8.
  Sırada: bas2 "ılık OYNA" en uzun adım ~420–480 ms (eski kodda da; eşik 80), oyun içi engel önbellek ısıtması (`onbellegiIsit`,
  diken desenleri), çok büyük "sinir" önbellek tuvalleri (14400×60), 3D pişirmede GPU geri okuması. Gerçek Android cihazda ölçüm
  yapılamadı (USB cihaz yok).
- [ ] A2 Çevrimiçi akıcılık — ara değerleme ve titreşim tamponu kodda VAR (`akisGeldi`, `akisGecikme`, `aradegerle`, `ARA_GECIKME_MS`).
  Sırada: emülatörle iki tarayıcı gecikme/kayıp ölçümü; `cevrimici-akicilik` "düzenli ağda hayalet durmaz (45/410 kare durdu)"
  tam sınamada düştü (yük altında), ölçüm düzeltilecek.
- [K] A3 BAS3/TAK2 gerçek cihazda (USB cihaz yok: kullanıcının cihazı gerekir). Masaüstünde bas2 soğuk OYNA: yeni 162 ms, eski 954 ms.
- [x] A4 Adım = ilerleme — kodda: oyuncu, bot, pet, uzak oyuncular, araçlar (arac.js adimFaz/paletFaz) gidilen yola göre adım atar.
  Sınama adm1 (tam sınamada "kinkin taban 192 px/sn" düştü; eski kodda da).

## B. Karakterler
- [ ] B1 "Odun gibi" — zengin Blender rig/aksiyonları: büyük iş, sırada (Blender).
- [x] B2 Veryi + envanter silahı — oyunda doğru: lazer/bazuka takılınca elde o silah, çıkarınca Veryi'nin çekici (ekran görüntüsü +
  test/vsl2 (b)). Önizlemede aynı tuvalde silah değişince 50 ms eski silah basılıyordu: VSL2 ile düzeldi (test/vsl2 (a), eski kodda kalır).
  onizleme-silah 5/5. Gövde GLB'lerinde gömülü çekiç yok (çekiç ayrı `silah-k-veryi.glb`).
- [ ] B3–B6 — sırada.
- [x] B7 Karakter özellik metinleri — 12 karakter × 5 alan = 60 metin; en/es/zh/hi/ar'da hepsi var (i18n denetimi).

## C. Botlar ve petler (kod denetimi)
- [ ] C1 3D bot (Blender) · [ ] C2 Ülkeye özgü botlar — sırada.
- [~] C3 Bot davranışı — sakin geçiş/BOT5 (bot5), atış yönüne dönme (bak1), köprü/sıkışık (bot2), lavdan kaçma (bot1), yanlara açılma
  (bot4) VAR. "Oyunun başında açık gelmez": `botGerekli()` ilk 5 bölümde (DENGE.botDeneme) ve Dünya Turu'nda botu bedava açıyor; satın
  alınmadıkça sonra kapalı. İstek "baştan kapalı" ise farklı → **kullanıcıya sorulacak** (denge değişikliği onay ister).
- [~] C4 Pet — hayalet pete vurur, bütün petler 5 can (pet.test) VAR; pet–bot ayrışması kodda var (`botPetAyir`), sınaması yok.

## D. Hayaletler ve bosslar (kod denetimi)
- [ ] D1 Ülkeye göre hayaletler / renk çeşitliliği — sırada.
- [~] D2 Zırh — büyümez (zir1), kademe emaresi, vuruldukça dökülür (zir2), demir sesi 12 sürüm VAR; ışıma yalnız vuruşta (kalıcı değil).
- [x] D3 Kalkan 5 önden vuruşta kırılır, çatlak kademeleri, 8 parça saçılma, her vuruşa 10 sürüm ses (klk1, klk2).
- [~] D4 Atış biçimleri — parabol/büyü/top/dinamit ve 10'ar ses VAR; kuyruk yalnız büyü topunda; davranış sınaması yok.
- [~] D5 Doğuş — 4 kenar / bölge başına 4 yuva (mezarlık, mağara, izbe, kovuk, kuyu), sis, sıkışınca başka yol (kay1, sis1, yuv4, fix1)
  VAR; "bina" doğuşu yok (izbe en yakını).
- [ ] D6 — sırada.
- [x] D7 Uzaklığa göre ses (ses2, ses3). [x] D8 İlerleme işareti (yon1).

## E. Harita (kod denetimi)
- [K] E1 Diablo benzeri yatık harita — maliyet/deneme kullanıcıya sunulacak.
- [ ] E2–E6, E8, E9 — sırada.
- [~] E7 Hayvanlar/fare/yarasa — hareketli hayvanlar, 6 kaçış çeşidi, fare sesi 10+10 VAR; yarasa kaçış sesi 1 dosya.
- [x] E10 Hava — bulut yalnız boss'ta, ince şimşek, yağmur, çarpılma (hava, hav1). Ulaşılamaz gezgin bulut kodu kalıntı.

## F. Silahlar, güçler (kod denetimi)
- [ ] F1, F3, F7 — sırada.
- [x] F2 Süper atış — 20 profil × 3 kademe, delen ikinci hedef, 12 ses × 10 sürüm (slh3; derin-sinama madde 5: 60/60).
- [~] F4 Bomba — zemine göre parça (bom2), savrulma (bom1), sesler 10'ar VAR; **yanık izi 10 sn** (BAL3 ile kısaltılmış; istek 1 dk;
  iz2 sınaması 10 sn'yi doğruluyor) → kullanıcıya sorulacak.
- [x] F5 Balon — 300 sn şarj, 200 px, ekrandan çıkmaz, bina/köprüye atmaz (bal1, bal3); altındayken saydamlık kodda (sınaması yok).
- [x] F6 Totemler süreli + sürüklenir (tot1–3), kasırga (kasirga).
- [~] F8 Altın sesi — 10 dosya var ama SES5 (kullanıcı isteği) çalmayı 2 sürüme kısıtlıyor; istekle çelişki → kullanıcıya sorulacak.

## G. Araçlar (kod denetimi)
- [x] G1 %25 olasılık, yanınca tükenir, içindeyken 1 kalp (arc1, arc6).
- [~] G2 Atış etkisi ≥3 sn (ats2), tank sesi 12, hover ±90° (hvr1) VAR; palet "vıcık vıcık" sesi tek dosya (çeşit yok).
- [ ] G3 — sırada.

## H. Arayüz (kod denetimi)
- [x] H1 Kontroller — şeffaf joystick, parmak kayınca sürer (hud2), sağ/sol düzen (dug1).
- [ ] H2–H6 — sırada.
- [x] H7 Çevrimiçinde reklam yok (reklam.test).

## I. Ses ve müzik
- [ ] I1–I4 — sırada.
- [K] I5 10'dan az sürümlü sesler: click 3, toast 2, buy 2, araç sesleri (rolanti, yuru, palet, paletB, alarm, bin, in) 1'er, aracInfilak 6;
  boss/bossDie/unlock/levelUp/win/lose bilerek 1; kucuk/buyuk-hayalet 1'er; hikâye sesleri 1'er; hayvan sesleri 1–2. ElevenLabs
  gerekiyor: **ELEVENLABS_API_KEY ortam değişkeni yok.**
- [x] I6 Müzik kaydırıcısı (varsayılan 0.6, muzik.test).

## J, K
- [ ] J1–J3 — sırada.
- [K] K3 Apple satıcı adı — kayıt yok; seçenekler kullanıcıya sunulacak. [K] K5 "Mirofish" nedir — sorulacak.

## Math.random (kod denetimi)
- Yeni kodda yasak. Mevcut gerçek çağrılar başlıca game.js (~72, spawnGhost dahil), anim-ek.js 9, timsah.js ~6, hava.js 6,
  ses-sentez.js 6, anim.js ~4; diğer dosyalardaki tekil eşleşmelerin çoğu "Math.random yok" yorumu. Bu oturumda eklenen kodda yok.

## Commit'ler
- 49c52105 TAK4: menü ve geçiş donmaları (Dünya Turu açılışı, Başla/Tekrar Oyna, resim çözme)
- (bu commit) TAK4 (2) + VSL2 + deneme araçları
