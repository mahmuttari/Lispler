# Model araçları (kredisiz)

3B model işlerinde (araç, avcı, donatı) göz kararı yerine ölçüm kullanılır. Bu araçlar hiçbir dış hizmete bağlanmaz,
kredi harcamaz; ChatGPT/Codex paftasını yalnız keser, ölçer ve dizer (çizim yok).

| Araç | Ne yapar | Örnek |
|---|---|---|
| `araclar/pafta.py kes` | Paftayı görünüşlere böler (TR 3x2: on, yan, arka, ust, on_uc_ceyrek, arka_uc_ceyrek; MS: on, yan, arka, uc_ceyrek) | `python3 araclar/pafta.py kes gorsel/hamblender/TR02.png /tmp/tr02` |
| `araclar/pafta.py renk` | Baskın renkler: hex, pay, **Blender doğrusal RGB** (malzemeye doğrudan yazılır) | `python3 araclar/pafta.py renk gorsel/hamblender/TR02.png --k 8 --gorunus yan` |
| `araclar/pafta.py benzerlik` | İki görüntünün siluet örtüşmesi (IoU) ve en/boy farkı | `python3 araclar/pafta.py benzerlik pafta_on.png render_on.png` |
| `araclar/blender/glb_alti_gorunus.py` | GLB'yi paftanın açılarından render eder (Cycles CPU, ~20 sn) + `oyun` açısı | `blender -b -P araclar/blender/glb_alti_gorunus.py -- www/model/arac-tank.glb /tmp/r oyun=1` |
| `araclar/model_karsilastir.py` | Hepsi bir arada: render → kes → puan → levha (`karsilastirma.png`, `puan.json`, `oyun-90px.png`). Başka Blender çalışıyorsa bekler | `python3 araclar/model_karsilastir.py gorsel/hamblender/TR01.png www/model/arac-tank.glb --cikis /tmp/k` |
| `araclar/meshy_kare.mjs` | **MSH5**: oyunun kendi UcAvci çizimiyle (headless Chromium) her (karakter, kostüm) Meshy modeli için bir durağan kare üretir (şeffaf, ~256 px, WebP) → `www/gorsel/meshy-<model>.webp`, `liste.js` ve `www/gorsel/meshy-kare.js` (yerleşim + namlu ölçüleri). Kredi harcamaz, çizim yoktur (modelin render'ı). **MSH6**: aynı koşuda her model için kare tablosu da üretir (`meshy-atlas-<model>.webp`, 5 yön × 6 kare; WebGL olmayan cihazda avcı yürür, döner, ateş eder). Yeni model/kamera/ışık değişince yeniden çalıştır | `node araclar/meshy_kare.mjs` |
| `araclar/arac_kare.mjs` | **ARC8**: oyunun kendi Arac3D çizimiyle (headless Chromium) her araç türünü 16 gövde yönünde işler; taretli araçta taret ayrı katmandır (nişan yönüne döner). Kareler kırpılıp tek tabloya dizilir (`arac_kare_yaz.py`) → `www/gorsel/arac-kare.webp`, `liste.js` ve `www/gorsel/arac-kare.js` (`ARAC_KARE`). WebGL olmayan cihazda (ya da model yüklenirken) `aracKareCiz` bunu Arac3D ile aynı yere ve ölçeğe basar; tablo tembel yüklenir. Araç modeli, kamera ya da ışık değişince yeniden çalıştır | `node araclar/arac_kare.mjs` |
| `araclar/meshy_girdi.py` | Model paftasını (ön, yan, arka, 3/4) Meshy Multi-view girdisine böler: `gorsel/meshy-girdi/<kod>/1-on…4-uc-ceyrek.jpg`. Avcılar `hamblender/MSnn.png`, hayvanlar (timsah, kedi, kopek, kus) `hammeshy/pafta/<kod>.png` (yalnız adıyla istenince) | `python3 araclar/meshy_girdi.py timsah kedi` |
| `araclar/ses_secim.py` | **SES5**: ses sürümlerinin tayf ölçümü (ağırlık merkezi, tepe frekansı, düzlük, rms); tıslamalı/aykırı sürümü bulup `SES_SECIM`'e yalnız uyumluları yazmak için | `python3 araclar/ses_secim.py pickup hit kill` |
| `araclar/glb_denetle.mjs` | GLB düğüm ağacı, üçgen, KB, malzeme; araç/avcı sözleşmesi denetimi (ihlalde çıkış 1) | `node araclar/glb_denetle.mjs www/model/arac-tank.glb --sozlesme arac --kb 600 --ucgen 25000 --agac` |

Puan okuma: IoU ≥ 0,85 siluet iyi; 0,75–0,85 oran ya da çıkıntı farkı; < 0,75 biçim farklı. `oran_fark_yuzde` artıysa model paftadan geniş.
Pafta üç çeyrek görünüşleri perspektifli, render ortografik: üç çeyrekte 0,75–0,80 normaldir; asıl ölçüt on, yan, arka ve ust.
Karakter paftalarında `--gorunus ms` ve önü `--on -Y` (avcı modellerinde ön -Y).

Akış: modelle → `model_karsilastir.py` → en düşük puanlı görünüşe bak, farkı kapat → yeniden ölç → `glb_denetle.mjs` ile bütçe ve sözleşme.
Sınama: `python3 araclar/test_pafta.py`.

## Avcılar yalnız Meshy (MSH5, 4 Aralık 2026)

Avcılar ve bot yalnız Meshy GLB modelleriyle gösterilir (`www/model/avci-<kod>[-<n>].glb`). Eski Blender avcı modeli (`avci-kinkin-blender.glb`),
Blender avcı üreticileri (`araclar/blender/avci_<kod>.py`; yalnız `avci_ortak.py` kaldı, `meshy_cevir.py` kullanıyor) ve `avci_kostum_uret.py`
silindi; kod iskeletleri (`*Iskelet`, AVCI_KOSTUM, ülke botu giysisi) kaldırıldı. Model yüklenmediyse rig kurulmaz, `UcAvci.ciz` false döner;
`drawCharacter` bu durumda `meshy_kare.mjs`'in ürettiği durağan kareyi basar. Araç/ARC/tank Blender betikleri yerinde.

## Bütün sınamalar

`node araclar/tum_sinama.mjs [--es 2] [--yalniz desen] [--atla desen]`: test/*.test.mjs ve araclar/test_*.py dosyalarının hepsini koşar,
kalanları sonda yük yokken tek başına yeniden dener (süreye duyarlı sınamaları gerçek hatadan ayırır), raporu
`$SCRATCHPAD/tum-sinama.json`'a yazar (kalan dosyaların son 60 satırıyla). Çıkış kodu gerçek kalan varsa 1.
Akış (kullanıcı, 3 Aralık 2026): bütün işler bitince tam sınama → hataları düzelt → düzeltilenleri ve sonra hepsini yeniden sına →
temizse tekrar etme → yayınla.
