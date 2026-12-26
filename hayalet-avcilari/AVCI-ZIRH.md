# Avcı zırhları ve nadir eşyalar (AZR), tasarım ve iş bölümü

Başlangıç: 12 Aralık 2026. Kullanıcının isteği: *"Karakterlerin kendi envanterleri olsun her karaktere en az 10 farklı zırh üret bu zırhlar
eskiyip kırılana kadar karakteri atış hasarlarından korusun nadir eşyalar olsun bunlar 5 bölümde bir çıksın devam eden işi bozma zırların
görünüşünü gpt de modelini meshy ai da ürettir kodlamalar için api kullan"*.

## Kullanıcı kararları (seçimli sorular, 12 Aralık)

| Soru | Seçim |
|---|---|
| Kodlama | Claude API (`claude-opus-5-5`); harcama sınırı kullanıcıca yükseltildi |
| Görünüş | Zırh avcının 3B modelinin üstünde GİYİLİ görünür |
| Modeller | 120 zırhın simgesi ChatGPT; Meshy modeli yalnız nadirlere (24) |
| Edinme | Dükkân (altın) + sandıklar; 5 bölümde bir nadir sandık; dükkânda da rastgele çıkar, her zaman çıkmaz ("Diablo mantığı") |
| Nadir eşyalar | Nadir zırh + nadir silah + takı |
| Kırılma | Altınla onarılır, "çok pahalı olsun" |
| Kapsam | Zırh avcıya özel; silahlar bugünkü gibi ortak |

## Kurgu

- Veri `www/avci-zirh-veri.js`: 12 avcı × 10 zırh (01–04 sıradan, 05–08 iyi, 09–10 nadir). İçerik Claude API ile üretildi
  (ad, açıklama, gövde biçimi yelek/plaka/pullu/kapitone, omuzluk, malzeme, 3 renk, amblem).
- Davranış `www/avci-zirh.js` (`HZR`, `avciZirh*`; `zirh*` adları hayalet zırhına ait, kullanılmaz). Kayıt `save.zirhByChar[avcı] =
  { sahip: { id: kalanDayanım }, giyili }`. Yalnız ATIŞ hasarını (`damagePlayer("mermi")`) yutar: kalan − 1, 1,2 sn dokunulmazlık.
  Temas, lav, timsah, boss yakın saldırısı yutulmaz. Sunucu kipinde OLAY 2'nin kaynağına bakılır; protokol değişmez.
- 0'a inen zırh kırılır, çıkarılır, envanterde "kırık" kalır; altınla onarılır.
- Görünüş: sıradan/iyi zırhlar kodla (three.js, avcının `govde` ve `omuz` eklemlerine, `ulkeGiydir` kalıbı), nadirler Meshy modeliyle.
  Simgeler `gorsel/CHATGPT-ISTEMI-AZIRH.md` (AZ01–AZ12) → `www/gorsel/azirh-<id>.webp`.

## Onay bekleyen denge değerleri (varsayılanlar; `HZR` içinde tek yerde)

| Değer | Varsayılan |
|---|---|
| Dayanım (atış) | sıradan 3, iyi 5, nadir 8 (kullanıcının seçtiği öneri) |
| Fiyat (altın) | sıradan 400, iyi 2.000, nadir 15.000 |
| Tam onarım | fiyatın %75'i (eksik dayanımla orantılı) |
| Dükkân stoku | her açılışta 3 yuva, her yuva %60 dolu; kademe %70 / %25 / %5 |
| Normal sandık | %3 zırh (sıradan/iyi) |
| Nadir sandık | 5., 10., 15. … bölüm boss'unda; nadir zırh %50, nadir silah %25, takı %25 |

## Nadir silah ve takı değerleri (AZR4; onay bekleyen varsayılanlar, `HNS` içinde tek yerde, `www/avci-nadir.js`)

| Eşya | Değer |
|---|---|
| ❄️ Buz Kristali | lazer tabanı; atış aralığı ×0,8, hasar ×1,3, hız 760, 1 deler; vurduğu hayaleti 1,5 sn %40 yavaşlatır (sunucu hayaletinde değil) |
| ⚡ Fırtına Tabancası | baloncuk tabanı; aralık ×0,7, hasar ×1,2, hız 520; 140 px içindeki bir hayalete %50 zincir |
| ☄️ Kuyruklu Yıldız | bazuka tabanı; aralık ×1,25, hasar ×2,6, hız 430; 60 px alana %50 |
| Takılar (avcıya özel, biri takılı) | 🍀 altın +%10 · 🧲 çekme yarıçapı +%40 · 🪶 yürüme hızı +%6 · 🧵 zırhın her 4. atış vuruşunda dayanım kaybı yok · 🎯 atış aralığı −%6 · ✨ süper atış olasılığı +%15 |
| Nadir sandık dalları | zırh %50, silah %25, takı %25 (sahip olunan dal atlanır) |

Nadir silahlar dükkânda kilitli ("🔒 Yalnız nadir sandıktan"); görünüş ve ses tabanlarının (efsane kalıbı: renkli bant + parıltı).
Simgeler ChatGPT paftası NE01 → `www/gorsel/nadir-<id>.webp` (`araclar/nadir_esya_kes.py`).

## İş bölümü ve durum

| Kod | İş | Yapan | Durum |
|---|---|---|---|
| AZR1a | çekirdek: veri, kayıt, giyme, yutma, HUD | Claude API | bitti (azr1 11/11) |
| AZR1b | arayüz: 🎒 envanter, karakter kartı, dükkân sekmesi (rastgele stok, onarım) | Claude API | bitti (azr1b 9/9) |
| AZR1c | sandıklar: zırh ganimeti, 5 bölümde bir nadir sandık | Claude API | bitti (azr1c 8/8) |
| AZR2 | 3B giyim (kodla) + önbellek anahtarları | Claude API | bitti (azr2 9/9) |
| AZR3 | nadir zırhların Meshy modelleri (24): ChatGPT girdisi AZN01–24 → Meshy 7.5 (Standart, dokulu, 30 kr) → Remesh 10K → `araclar/poz_kart_cevir.py` (doku 512, kontur 1,8) → `www/model/azirh-<id>.glb` (≈ 0,5 MB, toplam 13 MB, yalnız giyilince yüklenir); takma kodu Claude API | ChatGPT + Meshy (web) + Claude API | bitti (azr3 8/8; önü göğsün önüne dayanır, yassı modeller açılır) |
| AZR4 | nadir silahlar ve takılar | Claude API | bitti (azr4 9/9) |
| AZR5 | çeviriler (en, es, zh, hi, ar) | Claude API | bitti (AZR4 metinleri dahil) |
| AZ01–12 | simge paftaları | ChatGPT (Codex) | bitti |

Ham Meshy çıktıları `gorsel/hammeshy/azirh-<id>-10k.glb` (24 dosya, ≈ 300 MB) commit dışı; depoya alınması kullanıcının kararı.
