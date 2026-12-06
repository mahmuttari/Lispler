# YEREL-TAM-ILERLEME (YEREL-TAM-ISTEM.md maddelerinin durumu)

Başlangıç: 6 Aralık 2026, yerel oturum (Windows, 2. bilgisayar), dal `ccr-e316a7ca-5sw0ow`.
Biçim: `- [ ] Kod — durum — kanıt`. [x] = çalışan oyunda kanıtlandı; [~] = kısmen; [ ] = yapılmadı/sırada; [K] = kullanıcı kararı/işi.

## 0. Kurulum
- [x] Dal alındı (9047649), istem dosyası okundu; CLAUDE.md, DEVIR (6–5 Aralık kayıtları), MODEL-ARACLARI okundu.
- [x] Node 24, Python 3.12 (numpy, pillow), ffmpeg 9, Blender 5.3 (`C:/Program Files/Blender Foundation/Blender 5.3`), JDK 21 (`C:/dev/pw/jdk`),
  Playwright + Chromium (`C:/dev/pw`), Firebase CLI, gh — var. Codex CLI kuruldu (0.174), oturum açık.
- [~] Ortam değişkenleri: `EVREN_API_KEY`, `NVIDIA_API_KEY` tanımlı; **`ELEVENLABS_API_KEY` ve `OPENAI_API_KEY` tanımlı değil** (I5 ses
  efektleri için kullanıcının ELEVENLABS_API_KEY'i ortam değişkeni olarak tanımlaması gerekiyor).
- [~] Takılma ham kayıtları (deneme artifact db `takilma`) bu oturumdan okunamadı (artifact başka hesapta: "not found"). Yerine yerel ölçüm
  aracı yazıldı: `araclar/takilma_olc.mjs` (deneme kaydedicisi + 🤖 oynatıcı + CPU yavaşlatma + Chrome izi + örnekleyici profil).

## A. Akıcılık
- [~] A1 TAK1 tekil takılmalar — TAK4 sürüyor. Bulunan ve düzeltilen kök nedenler:
  1. Dünya Turu ekranı ilk açılışta 51 ülke küçük resmini eşzamanlı çizip PNG'ye kodluyordu: 556 ms → 7 ms (toBlob, boşta, ülke resmi istemeden).
  2. "▶ Başla" (Dünya Turu) ve "🔁 Tekrar Oyna" bölümü eşzamanlı yüklüyordu (OYNA BAS2'den beri parçalı): artık parçalı.
  3. Resimler çözülmeden (decode) kayda giriyordu; ilk çizimde ana iş parçacığında eşzamanlı çözülüyordu: artık `img.decode()` sonrası.
  Kanıt: dunya-turu (47), tak1 (15) temiz; ölçüm sınaması test/tak4 (yazılıyor).
- [ ] A2 Çevrimiçi akıcılık (ara değerleme/tampon)
- [ ] A3 BAS3/TAK2 gerçek cihazda (USB cihaz yok: kullanıcı cihazı gerekir)
- [ ] A4 Adım = ilerleme

## B–K
Henüz denetlenmedi (sıra: A → B–E → kalanlar).
