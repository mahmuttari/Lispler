# Görev MGR1: mağaralar (yeni dosya `hayalet-avcilari/www/magara.js`)

Kullanıcı (20 Aralık 2026): "Bazen bazı bölümlerde mağaralar olsun. Mağaraya girince farklı bir yere geçiş yapılsın. Mağara
içindeki hayaletleri temizlesin. Orada ganimetler bulsun."

YALNIZ yeni dosya `hayalet-avcilari/www/magara.js` yaz (eski metin boş, yeni = dosyanın tamamı). game.js'e ve başka dosyaya
DOKUNMA: bağlantıları (çağrıları) Claude elle ekleyecek; aşağıda hangi işlevlerin nereden çağrılacağı yazıyor.
Üslup ekteki `kule.js` gibi: dosya başında Türkçe açıklama bloğu, sabitler nesnesi, düz `function` bildirimleri (modül yok),
Math.random YOK (belirlenimli: tohum için `yolculukRastgele(bolum, ulke, bolge, anahtar)` var, [0,1) döner), her dış işlev
`typeof x === "function"` ile denetlenerek çağrılır.

## Oyunun hazır parçaları (genel kapsamda, game.js ve diğer dosyalardan)

- `game`: { running, paused, player, ghosts[], projectiles[], pickups[], walls[], waters[], spikes[], lavas[], particles[], effects[],
  enemyProjectiles[], worldW, worldH, camera{x,y}, mantikKamera{x,y}, level, dunyaTuru, bot, bot2, pet, W, H, ctx, devamBekliyor,
  levelTransitioning, evPerde, _aracIci, menude }. `game.player`: { x, y, r, dead, hp, maxHp, facing, invisibleUntil, invuln }.
- `online.mode`: çevrimdışıda falsy. MAĞARA YALNIZ ÇEVRİMDIŞIDA VAR: `online.mode` doluysa hiçbir şey kurma/çizme/güncelleme.
- Duvar nesnesi: `{ x, y, w, h }` dikdörtgen (dünya px). `engelCarpisir`/`collidesWalls(x,y,r)` bunları okur. Duvarlara başka alan gerekmez.
- `spawnGhost()`: argümansız çağrılınca game.ghosts'a haritanın kenarına yakın, oyuncudan uzak bir hayalet ekler (duvardaysa en yakın boş
  yere çeker). Hayalet alanları: { x, y, r, speed, hp, maxHp, size }.
- `totemYerBul(px, py, r)`: (px,py) çevresinde engelsiz bir nokta {x,y} ya da null.
- `freeSpot(x, y, r)`: en yakın boş nokta {x,y}.
- `gorsel(anahtar)`: yüklü resim (HTMLImageElement, naturalWidth/naturalHeight) ya da null (henüz yok). Resim yoksa kod yedeği çiz.
- `showToast(metin)`, `t(metin, {degisken})` (çeviri; `{n}` gibi yer tutucular), `showFloat(metin, x, y)` (uçan yazı),
  `audio.click()`, `audio.buy()`, `audio.levelUp()` (varsa çağır).
- `aeAzHareket()`: true ise az hareket kipi (geçiş perdesi kısa/yok, nabız animasyonu yok).
- `turUlkesi()`: Dünya Turu'nda ülke nesnesi ({ aile: "K"|"KS"|"KP"|"SH"|"SV"|"GA"|"GDA"|"DA"|"KA"|"LA", ... }) ya da null.
- `LEVEL_THEMES` (6 tema) ve `getTheme()`: tema sırası `LEVEL_THEMES.indexOf(getTheme())` → 0 Mor Şato, 1 Yeşil Orman, 2 Çöl,
  3 Buz Mağarası, 4 Volkan, 5 Uzay.
- `yolculukUlkeKodu()`: ülke kodu ya da "-".
- Hazine sandığı: `sandikCiz(ctx, s, simdi)` bir sandığı çizer; `s = { x, y, i: 3, bolge: 77, tur: "sandik", acik: false, acZaman: 0,
  ilerleme: 0 }` (i 3 büyük/mücevherli sandık türü verir). Açılınca `s.acik = true; s.acZaman = performance.now();` ve ganimet için
  `_sandikGanimetDusur(s)` çağrılır (game.pickups'a pikaplar ekler, dönüş dizisi). `SANDIK.acmaSure` (sn) duruş süresi.
- Para pikabı: `game.pickups.push({ x, y, kind: "para", value: n })`; elmas: `{ x, y, kind: "elmas", value: 1 }`.
- `game.player` canlı ve `!game.player.dead` iken oyuncu hareket eder; çizim ve güncellemenin geri kalanını game.js yapar.

## Kurallar ve sabitler

```
const MAGARA = {
  ILK: 3, ARALIK: 3,          // 3, 6, 9, 12 … bölümlerde bir mağara ağzı (Dünya Turu'nda aynı sıra numarası)
  W: 2304, H: 1536,           // mağara iç dünyasının boyu (iç resim 1536x1024'ün 1,5 katı)
  OVAL: { cx: 0.5, cy: 0.52, rx: 0.385, ry: 0.355 }, // yürünebilir oval (dünya boyuna oran)
  AGIZ_BOY: 230,              // ağız resminin dünyadaki uzun kenarı (px)
  GIRIS_YARICAP: 46, GIRIS_SURE: 1.0, // ağzın önündeki noktaya bu kadar yakın bu kadar sn durunca girilir
  PERDE: 0.55,                // sn, kararma geçişi (az harekette 0)
  CIKIS_YARICAP: 60, CIKIS_ERKEN: 3, // tünel noktası; erken çıkış girişten 3 sn sonra serbest
  DALGA: [ ... ],             // 3 dalga; hayalet sayısı bölüme göre: dalga i için 3 + i*2 + floor(level/3) (en çok 9)
  DALGA_ARA: 1.2,             // sn, bir dalgada iki doğum arası
  BEKCI_CAN: (L) => 10 + 2 * L, // son dalganın sonunda tek büyük "mağara bekçisi" (isBoss DEĞİL)
  KAYA: 5,                    // iç oval içinde 5 kaya sütunu
  HAZINE: 4,                  // 4 kırılan hazine yığını (dokununca kırılır)
  HAZINE_PARA: (L) => 6 + L,  // yığın başına 3 para pikabı, her biri bu değer; yığınlardan biri ayrıca 1 elmas
};
```

Türler: `MAGARA_TURLER = ["kristal", "buz", "lav", "maden", "orman"]`. Tür seçimi: Dünya Turu'nda aile → K,KA: buz; DA,LA: lav;
KS,KP,SH: maden; SV,GA,GDA: orman; yoksa kristal. Klasik temada: 0 kristal, 1 orman, 2 maden, 3 buz, 4 lav, 5 kristal.

Resim anahtarları (yoksa kod yedeği): `mag-ic-<tur>` (iç oda, 1536x1024, dünyaya W x H gerilir), `mag-agiz-<tur>`, `mag-kaya-<tur>`,
`mag-hazine-<tur>`, `mag-hazine-kirik`.

## Durum

`let _mag = null;` → { anahtar, oyuncu, agiz: { x, y, w, h, nokta:{x,y}, tur } | null, temiz: bool (bu bölümde temizlendi),
ilerleme: sn, ic: null | İÇ DURUM, perde: null | { yon: "gir"|"cik", kalan, sure, ozet? } }.
Anahtar: `${game.level}|${game.dunyaTuru ? 1 : 0}|${turUlkesi() ? yolculukUlkeKodu() : "-"}` ve oyuncu (`_mag.oyuncu !== game.player`
olunca sıfırla). Anahtar yalnız mağara DIŞINDAYKEN hesaplanır (içerideyken worldW/walls değişiktir).

## İşlevler (hepsi genel kapsamda)

1. `magaraOyunBasi()`: startGame başında çağrılır. İçerideysek dünyayı GERİ YÜKLEMEDEN `_mag = null` (yeni oyun dünyayı kendisi kurar).
2. `magaraIcinde()`: `!!(_mag && _mag.ic)`.
3. `magaraBolumSayisi(lv)`: lv >= ILK && (lv - ILK) % ARALIK === 0 ise true.
4. Ağız kurulumu (tembel, `magaraGuncelle` içinden, anahtar değişince): bölüm mağaralıysa ağız yeri: aday (worldW * 0.5, worldH * 0.3),
   olmazsa (worldW*0.35, worldH*0.7), (worldW*0.65, worldH*0.7); `totemYerBul(x, y, 70)`; boyut resmin oranından (yoksa 230x190),
   `nokta` = ağız resminin alt-ortası + 18 px aşağı. Ağız çarpışmaya girmez.
5. `magaraGuncelle(dt)`: her karede update() başında çağrılır (çevrimdışı). Sıra:
   - online.mode, !game.player ya da !game.running ise dön.
   - perde varsa ilerlet; yarıda (kalan <= sure/2) dünyayı değiştir (gir/çık); bitince perde = null. Az harekette perde yok, anında değiş.
   - Dışarıda: ağız varsa ve !temiz ve oyuncu canlı, araçta değil (`!game._aracIci`), `!game.levelTransitioning`, `!game.evPerde`:
     noktaya uzaklık < GIRIS_YARICAP ise ilerleme += dt; GIRIS_SURE'yi geçince giriş perdesi başlar. İlk yaklaşımda (200 px) bir kez
     ipucu `showToast(t("🕳️ Mağaraya gir: önünde dur!"))` (bölüm başına bir kez).
   - İçeride: dalga yöneticisi (aşağıda), hazine yığınlarına dokunma, sandık açma, çıkış noktası.
6. Dünya değiştirme (gir): şu alanları `_mag.ic.disari`'ya sakla ve mağarayınkilerle değiştir:
   `worldW, worldH, walls, waters, spikes, lavas, kopruler, _kopruSular, kopruAcik, timsahlar, calilar, _caliSular, baliklar, ghosts,
   pickups, projectiles, enemyProjectiles, effects, yuvalar, sandiklar, ev, _yolculukDuzen, _yolculukDonatilar` (dizi alanları yeni boş
   dizi; `ev`, `_yolculukDuzen`, `_yolculukDonatilar` null; `kopruAcik` []). Ayrıca oyuncunun x, y'si ve kamera (x,y kopyası)
   saklanır. `game.ghostsCaught` saklanır, çıkışta geri konur. Oyuncu tünel noktasına (oval alt kenarının 70 px yukarısı) konur,
   facing = -PI/2; bot, bot2 ve pet varsa oyuncunun 50-70 px yanına (`freeSpot`) taşınır (eski yerleri saklanır). Kamera oyuncuya
   ortalanır (`game.camera.x = player.x - game.W/2` vb., dünya sınırına kıstırılmış; `mantikKamera` da aynı).
   Mağara duvarları: ovalın dışını dolduran yatay şeritler: her 24 px'lik satır bandı için oval o satırda [xl, xr] ise
   {x:0, y, w:xl, h:24} ve {x:xr, y, w:W-xr, h:24}; ovalin hiç geçmediği üst/alt bantlar tam genişlik. Bant hesabında satırın
   ovale en dar yerini kullan (iki uçtan küçük olanı) ki boşluk kalmasın. Kayalar: KAYA adet, oval içinde belirlenimli yerlerde
   (merkez ve tünel çevresinden 260 px uzak, birbirinden 220 px uzak; tohumla dene), her biri {x: kx-36, y: ky-22, w:72, h:44} duvar
   + çizim kaydı. Hazine yığınları: HAZINE adet, oval kenarına yakın (oval yarıçaplarının %80'i), birbirinden uzak, belirlenimli.
7. Dalga yöneticisi: `ic.dalga` 0'dan başlar; her dalgada sayı kadar `spawnGhost()` DALGA_ARA aralıkla; dalganın hepsi doğup
   `game.ghosts` boşalınca sonraki dalga (araya 1,5 sn ve `showToast(t("👻 Dalga {n}/3", { n }))`). 3. dalga bitince bekçi:
   `freeSpot(oval merkez x, oval üst kısmı)` yerde `{ x, y, r: 30, speed: 45 + L*2 (en çok 90), hp, maxHp: hp, size: 72, magaraBekci: true,
   nextSound: performance.now() + 1500 }` game.ghosts'a; `showToast(t("🗿 Mağara bekçisi geldi!"))`. Bekçi de ölüp game.ghosts boşalınca
   `ic.temiz = true`, sandık oval merkezinde belirir (`ic.sandik = { x, y, i: 3, bolge: 77, tur: "sandik", acik:false, acZaman:0, ilerleme:0 }`),
   `showToast(t("✨ Mağara temizlendi! Hazine sandığını aç"))`, `audio.levelUp()`.
   Oyuncu ölürse (player.dead) dalga yöneticisi durur (oyun kendi ölüm/devam akışını yürütür).
8. Sandık açma: oyuncu sandığa 60 px'ten yakın SANDIK.acmaSure (yoksa 0.8) sn durunca `acik = true`, `acZaman`, `audio.buy()`,
   `_sandikGanimetDusur(ic.sandik)` (varsa). Açılınca `ic.cikisAcik = true` ve `showToast(t("🚪 Çıkış açıldı: tünelden dışarı çık"))`.
9. Hazine yığını: oyuncu 44 px'ten yakınsa kırılır (bir kez): 3 para pikabı (çevresinde 30-50 px, belirlenimli açılar), ilk yığın ayrıca
   1 elmas; `showFloat("💰", x, y - 30)`, `audio.buy()`; kırık hâli çizilir.
10. Çıkış: `ic.cikisAcik` ise ya da girişten bu yana CIKIS_ERKEN sn geçtiyse ve dalgalar daha başlamadıysa değil… KURAL: erken çıkış
    serbest (girişten CIKIS_ERKEN sn sonra), ama temizlenmeden çıkılırsa mağara durumu atılır (yeniden girilebilir, baştan başlar).
    Oyuncu tünel noktasına CIKIS_YARICAP'tan yakın ve tünele doğru (aşağı) yürüyorsa (ya da sadece yakınsa) çıkış perdesi başlar.
    Dünya geri yüklenir: saklanan alanlar geri konur; oyuncu ağız noktasının 40 px altına (freeSpot ile) konur, facing PI/2;
    bot/pet oyuncunun yanına; kamera oyuncuya ortalanır. Temizlendiyse `_mag.temiz = true` ve `showToast(t("🕳️ Mağara temizlendi!"))`.
    Mağaradaki toplanmamış pikaplar kaybolur. Çıkışta mağaradan kalan hayaletler atılır.
11. Çizim:
    - `magaraDisCiz(ctx, kip)`: dışarıdaki ağız; kip "arka": oyuncu ağzın alt kenarından aşağıdaysa (player.y >= ağız alt) çiz;
      kip "on": oyuncu ağzın alt kenarından yukarıdaysa çiz (oyuncu arkasında kalır). Resim yoksa kod yedeği: kahverengi-gri tepe (elips)
      ve koyu kemer. Temiz değilse ağız önünde nabızlı sarı ışık (az harekette sabit); ilerleme > 0 ise noktanın üstünde dolan halka
      (sandık halkası gibi: siyah yarı saydam taban + sarı yay). Temizse ışık yok, üstte küçük "✓".
    - `magaraIcZeminCiz(ctx)`: dünya uzayında (kamera ötelemesi uygulanmış ctx) iç oda resmi 0,0,W,H; yoksa kod yedeği: koyu taş
      rengi doldurma + açık renkli oval zemin + alt ortada açık tünel. Ardından hazine yığınları (resim `mag-hazine-<tur>` 64 px boy,
      kırıksa `mag-hazine-kirik`, yedek: sarı/mor küçük elmaslar), sandık (`sandikCiz`, varsa; açma halkası için `ic.sandik.ilerleme`),
      çıkış açıksa tünel noktasında nabızlı yeşil-beyaz ışık ve küçük "⬇" oku.
    - `magaraIcOnCiz(ctx)`: kayalar (resim `mag-kaya-<tur>`, 110 px uzun kenar, alt-orta kaya kaydının alt kenarında; yedek: gri yuvarlak taş).
      Basit derinlik: kaya alt kenarı oyuncunun y'sinden aşağıdaysa bu çağrıda çiz; değilse `magaraIcZeminCiz` sonunda çizilmiş olsun
      (yani kayalar iki yerde de kontrol edilir: zemin çiziminde "oyuncunun gerisindekiler", ön çizimde "önündekiler").
    - `magaraPerdeCiz(ctx)`: ekran uzayında perde: siyah doldurma, alfa = 1 - |kalan - sure/2| / (sure/2); ortada içerideyken
      girişte "🕳️" ve `t("Mağaraya giriliyor…")`, çıkışta `t("Dışarı çıkılıyor…")` (beyaz, kalın, koyu dış hat; ev perdesi gibi).
12. Sınama için `window.MAGARA_TEST = { MAGARA, durum: () => _mag, turSec, bolumSayisi: magaraBolumSayisi, duvarlar: magaraDuvarlar }`
    (duvarlar(W,H,OVAL) şerit listesini döner, saf işlev).

Yazı/simge metinlerini `t()` ile ver. Kısa ve okunur yaz; gereksiz soyutlama yok. Dosya ~400-500 satır.
