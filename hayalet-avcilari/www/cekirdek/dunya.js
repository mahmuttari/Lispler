// SRV1 çekirdek: DOM'suz en küçük OTORİTER simülasyon (sunucuda koşar; istemci yalnız kendi oyuncusunun hareketini tahmin için
// `oyuncuHareket`'i aynen çağırır). Ses, DOM, Date, performance, Math.random YOK: zaman `dt` ile, rastgelelik tohumlu `rng` ile gelir.
//
// KAYNAK: bütün sayılar www/game.js'teki gerçek değerlerdir (satır numaraları 7 Aralık 2026 sürümü; bütünleştirmede
// game.js'in DENGE / CHARACTERS değerleri bu nesneye taşınır, çift kaynak bırakılmaz). Bu ilk adımda oyunun karmaşık kuralları
// (güçler, silahlar, boss, elit, yol bulma, toplanabilir, araç, totem...) TAŞINMADI.
//
// Adım sırası (game.js update() sırasını izler): oyuncu hareketi → hayalet doğumu → hayalet hareketi + temas hasarı → ateş → mermiler.
// d.tick adım sonunda 1 artar: "tick T" = T adım uygulanmış durum.
(function (kok, fabrika) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = fabrika(require('./rng.js'), require('./sabitler.js'), require('./hayalet.js'));
  else { kok.Cekirdek = kok.Cekirdek || {}; kok.Cekirdek.dunya = fabrika(kok.Cekirdek.rng, kok.Cekirdek.sabitler, kok.Cekirdek.hayalet); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (rng, sbt, hy) {
  'use strict';

  var SABITLER_SURUMU = 2; // HIZ1: 2 = yavaşlatılmış hızlar. Sunucu 1'i de tanır (surumAyarla): eski uygulama kendi odasında eski hızla oynar
  var MERMI_DUVAR_MUAF = 48; // SRV-KOK: mermi doğduğu yerden bu kadar px yol almadan duvar/engel onu silmez
  var KURT_UZAK = 900; // SRV-KOK: yolculuk hayaleti en yakın oyuncudan bu kadar px uzaksa sayaç artar
  var KURT_SURE = 8; // SRV-KOK: sayaç bu kadar sn dolunca hayalet oyuncunun yakınına taşınır
  var KURT_YAKIN_ALT = 260; // SRV-KOK
  var KURT_YAKIN_UST = 360; // SRV-KOK
  var KURT_PAY = 24; // SRV-KOK: boş yer yarıçapı / bölge kenar payı

  // ---- SABİTLER (tek yer; birim: px, sn) -------------------------------------------------------------------------------
  function varsayilanSabitler(surum) {
    if (surum !== 1) surum = SABITLER_SURUMU;
    var H = surum === 1 ? 1 : sbt.hizOran; // HIZ1: aşağıdaki hızlar eski değer × H
    return {
      surum: surum,
      tickHz: 30,               // yeni: sunucu simülasyon hızı (oyunda değişken dt; PERFORMANS-PLANI D)
      dunyaW: sbt.dunyaW,       // game.js:7139 game.worldW
      dunyaH: sbt.dunyaH,       // game.js:7140 game.worldH
      kenar: sbt.kenar,         // game.js:8664 / 8714: dünya kenarına en çok bu kadar yaklaşılır
      // oyuncu
      oyuncuYaricap: sbt.oyuncuYaricap, // game.js:7680 player.r
      oyuncuHiz: surum === 1 ? 192 : sbt.avciHiz.normal,           // game.js:7683 player.speed = stats.speed * 60; Kinkin baseSpeed 3.2 (game.js:1484) → 192 px/sn
      oluBolge: sbt.oluBolge,   // game.js:8667 `mag > 0.15`: joystick ölü bölgesi
      oyuncuHp: 3,              // game.js:7678 (ekstra kalp yoksa)
      dokunulmazSn: sbt.dokunulmazSn, // game.js:11030 damagePlayer: invuln = 1.2
      atesBeklemeSn: 0.6,       // Kinkin baseFireDelay 600 ms (game.js:1487)
      canlanmaSn: 6,            // PROTOTİP kuralı (oyunda hayalet olan oyuncu bölüm bitince yeniden doğar; game.js:11043)
      canlanmaDokunulmazSn: 2,  // PROTOTİP
      // mermi (silahsız varsayılan)
      mermiHiz: sbt.mermiHiz,   // game.js:10311 `gun ? gun.speed : 480`
      mermiOmur: sbt.mermiOmur, // game.js:10355 life 1.5 sn
      mermiHasar: 1,            // Kinkin baseDamage 1
      mermiDuvarYaricap: sbt.mermiDuvarYaricap, // game.js:9238 collidesWalls(p.x, p.y, 4)
      mermiVurusPay: sbt.mermiVurusPay, // game.js:9262 `< g.r + 6`
      // hayalet
      hayaletYaricap: sbt.hayaletYaricap, // game.js:9858 ghost r: 22
      bolum: 1,                 // yeni: bölüm (oyunda game.level)
      hayaletHizTaban: 50 * H,      // game.js:9838 50 + level * 6
      hayaletHizBolum: 6 * H,
      hayaletHizTavan: 130 * H,     // DENGE.hayaletHizTavan (game.js:1712)
      hayaletHizRastgele: 20 * H,   // game.js:9843 + Math.random() * 20
      hayaletCanBolumBasi: 3,   // game.js:9830 tier = 1 + floor(level / 3); hp = tier
      dogumAralikBaz: 0.8,      // game.js:8782 max(0.25, 0.8 - level * 0.06) (yolculuk dışı)
      dogumAralikAzalma: 0.06,
      dogumAralikEn: 0.25,
      hayaletEnFazlaBaz: 12,    // game.js:8783 min(40, 12 + level * 4)
      hayaletEnFazlaBolum: 4,
      hayaletEnFazlaTavan: 40,
      kisiArtis: 0.25,          // KIS1: her ek oyuncu için hayalet artışı (game.js KISI_ARTIS ile aynı)
      dogumKenar: 60,           // game.js:9750 margin
      dogumUzaklik: 320,        // game.js:9735 HAYALET_DOGUM_UZAKLIK
      dogumDeneme: 16,          // game.js:9801 deneme < 16
      gezinmeAlt: 0.8,          // game.js:8903 wanderUntil = now + 800 + rnd * 1400 ms
      gezinmeAralik: 1.4,
      aticiEsik: 5,             // SRV10: bu bölümden itibaren atıcı hayalet doğabilir (game.js spawnGhost)
      aticiPay: 0.18,           // SRV10: atıcı doğma olasılığı (game.js spawnGhost)
      erkenAticiEsik: 3,        // SRV10: erken atıcı eşiği (game.js spawnGhost)
      erkenAticiPay: 0.10,      // SRV10: erken atıcı olasılığı (game.js spawnGhost)
      aticiHizCarpan: 0.7,      // SRV10: atıcı hız çarpanı (game.js spawnGhost)
      aticiCanEnAz: 2,          // SRV10: atıcı en az can (game.js spawnGhost)
      atisAralik: 2.4,          // SRV10: atışlar arası sn (game.js hayalet atış bloğu)
      atisIlkAlt: 1.5,          // SRV10: ilk atış gecikmesi alt sınırı (game.js hayalet atış bloğu)
      atisIlkAralik: 1.5,       // SRV10: ilk atış gecikmesi rastgele aralığı (game.js hayalet atış bloğu)
      atisBekle: 0.5,           // SRV10: atış yapılamayan adımda bekleme sn (game.js hayalet atış bloğu)
      atisMenzil: 700,          // SRV10: atış menzili px (game.js hayalet atış bloğu)
      atisEkranPay: 80,         // SRV10: ekran kenarı payı px (game.js hayalet atış bloğu)
      dmermiHiz: 240,           // SRV10: düşman mermisi hızı px/sn (game.js hayalet atış bloğu)
      dmermiOmur: 3,            // SRV10: düşman mermisi ömrü sn (game.js hayalet atış bloğu)
      dmermiVurusPay: 7,        // SRV10: düşman mermisi vuruş payı px (game.js hayalet atış bloğu)
      dmermiTavan: 96,          // SRV10: sunucu koruması, en fazla düşman mermisi
      gorusW: 960,              // SRV10: GORUS gelene dek varsayılan görüş genişliği
      gorusH: 540,              // SRV10: GORUS gelene dek varsayılan görüş yüksekliği
      atEsikParabol: 3,         // SRV12: parabol atış eşiği (game.js DENGE.atis)
      atEsikBuyu: 5,            // SRV12: büyü atış eşiği (game.js DENGE.atis)
      atEsikTop: 7,             // SRV12: yuvarlanan top eşiği (game.js DENGE.atis)
      atEsikDinamit: 9,         // SRV12: dinamitçi eşiği (game.js DENGE.atis)
      atDinamitciYuzde: 15,     // SRV12: dinamitçi yüzdesi (game.js DENGE.atis)
      atTavanParabol: 6,        // SRV12: eşzamanlı parabol tavanı (hayalet-atis.js)
      atTavanBuyu: 10,          // SRV12: eşzamanlı büyü tavanı (hayalet-atis.js)
      atTavanTop: 5,            // SRV12: eşzamanlı top tavanı (hayalet-atis.js)
      atTavanDinamit: 6,        // SRV12: eşzamanlı dinamit tavanı (hayalet-atis.js)
      atisDoluBekle: 0.6,       // SRV12: tavan dolu bekleme sn (hayalet-atis.js)
      parabolUcus: 1.25,        // SRV12: parabol uçuş süresi sn (hayalet-atis.js)
      parabolMin: 110,          // SRV12: parabol en kısa mesafe px (hayalet-atis.js)
      parabolMax: 560,          // SRV12: parabol en uzun mesafe px (hayalet-atis.js)
      parabolYaricap: 40,       // SRV12: parabol patlama yarıçapı px (hayalet-atis.js)
      parabolKenar: 24,         // SRV12: parabol hedef kenar payı px (hayalet-atis.js)
      buyuHiz: 150 * H,             // SRV12: büyü hızı px/sn (hayalet-atis.js)
      buyuOmur: 2.5 / H,            // SRV12: büyü ömrü sn (hayalet-atis.js)
      buyuDonus: 1.5 * H,           // SRV12: büyü dönüş hızı rad/sn (hayalet-atis.js)
      buyuYaricap: 9,           // SRV12: büyü temas yarıçapı px (hayalet-atis.js)
      topHiz: 175,              // SRV12: top hızı px/sn (hayalet-atis.js)
      topOmur: 7,               // SRV12: top ömrü sn (hayalet-atis.js)
      topSeke: 2,               // SRV12: top sekme sayısı (hayalet-atis.js)
      topYaricap: 12,           // SRV12: top yarıçapı px (hayalet-atis.js)
      topCan: 2,                // SRV12: top canı (hayalet-atis.js)
      topAltAdim: 6,            // SRV12: top alt adım px (hayalet-atis.js)
      topKenar: 8,              // SRV12: top duvar kenar payı px (hayalet-atis.js)
      topDuvarCarpan: 0.6,      // SRV12: top duvar yarıçap çarpanı (hayalet-atis.js)
      topTemasCarpan: 0.8,      // SRV12: top temas yarıçap çarpanı (hayalet-atis.js)
      dinFitil: 1.8,            // SRV12: dinamit fitil süresi sn (hayalet-atis.js)
      dinYaricap: 70,           // SRV12: dinamit patlama yarıçapı px (hayalet-atis.js)
      dinBekle: 4.5,            // SRV12: dinamit bekleme sn (hayalet-atis.js)
      dinHayaletHasar: 3,       // SRV12: dinamit hayalet hasarı (hayalet-atis.js)
      dinIlkAlt: 1.2,           // SRV12: dinamit ilk alt gecikme sn (hayalet-atis.js)
      dinIlkAralikMs: 2400,     // SRV12: dinamit ilk aralık ms (hayalet-atis.js)
      dinDoluBekle: 0.8,        // SRV12: dinamit tavan dolu bekleme sn (hayalet-atis.js)
      dmermiYenile: 0.2,        // SRV12: ağ yenileme aralığı sn (hayalet-atis.js)
      itmeSonum: 6,             // SRV13: itme hız sönümü /sn (game.js ITME_SONUM)
      itmeSure: 0.6,            // SRV13: itme en çok bu kadar sürer sn (game.js ITME_SURE)
      itmeSersem: 0.35,         // SRV13: itmenin ilk bu kadar sn'si yapay zekâ hızı 0 (game.js ITME_SERSEM)
      itmeBitisHiz: 20,         // SRV13: bu hızın altında itme biter px/sn (game.js hayaletItmeAdim)
      itmeAltAdim: 6,           // SRV13: itme alt adım px (game.js hayaletItmeAdim)
      bombaItmeUc: 80,          // SRV13: bomba saçılması kenar px (game.js BOMBA_ITME_UC)
      bombaItmeFark: 60,        // SRV13: bomba saçılması merkez farkı px (game.js BOMBA_ITME_FARK)
      roketItmeAna: 140,        // SRV13: füze ana hedef itme px (game.js ROKET_ITME_ANA)
      roketItmeCevre: 110,      // SRV13: füze çevre itme px (game.js ROKET_ITME_CEVRE)
      balonItmeUc: 44,          // SRV13: balon saçılması kenar px (game.js BALON_ITME_UC)
      balonItmeFark: 120,       // SRV13: balon saçılması merkez farkı px (game.js BALON_ITME_FARK)
      itmeKatKucuk: 1.25,       // SRV13: küçük hayalet itme katsayısı (g.r <= 16) (game.js itmeKatsayi)
      itmeKatBoss: 0.25,        // SRV13: boss itme katsayısı (game.js itmeKatsayi)
      // ağ
      girdiKuyrukEnFazla: 8,
      girdiTekrarEnFazla: 6,    // girdi gelmezse son girdi en çok bu kadar tick tekrarlanır, sonra oyuncu durur
      oyuncuHizTavan: 600,      // sunucu koruması, oyun değeri değil
      yolDogumAralikBaz: 0.9, // SRV13
      yolDogumAralikAzalma: 0.05, // SRV13
      yolDogumAralikTaban: 0.3, // SRV13
      yolEnFazlaBaz: 7, // SRV13
      yolEnFazlaTavan: 15, // SRV13
      yolEnFazlaKisiTavan: 22, // KIS1: kalabalıkta aynı anda en çok (telefon akıcılığı); fazlası öldükçe gelir
      yolBaslaUzaklik: 300, // SRV13
      yolYuvaUzaklik: 320, // SRV13
      yolYuvaAgizPay: 16, // SRV13
      yolCikisSure: 0.6, // SRV13
      yolYumusakSure: 1.5, // SRV13
      yolYumusakCarpan: 0.5, // SRV13
      yolErkenHiz1: 32 * H, // SRV13
      yolErkenHiz2: 30 * H, // SRV13
      yolErkenHiz3: 26 * H, // SRV13
      yolErkenHiz4: 44 * H, // SRV13
      yolCanBolgeBol: 2, // SRV13
      yolHizBolgeArti: 0.025, // SRV13
      yolAtesBolgeArti: 0.012, // SRV13
      yolAtesBolum5: 0.18, // SRV13
      yolKenarKirpOran: 0.25, // SRV13
      yolKenarKirpTavan: 80, // SRV13
      atEsikBolgeParabol: 2, // SRV13
      atEsikBolgeBuyu: 3, // SRV13
      atEsikBolgeTop: 4, // SRV13
      atEsikBolgeDinamit: 5, // SRV13
      kasirgaR: 130, // SRV14
      kasirgaDonus: 3.4, // SRV14
      kasirgaCekim: 2.4, // SRV14
      kasirgaYorungeMin: 58, // SRV14
      kasirgaYorungeMax: 92, // SRV14
      totemYavasla: 0.3, // SRV14
      dondurEnUzun: 30, // SRV14
      bossYaricap: 44, bossHizTaban: 38 * H, bossHizBolum: 5 * H, bossHizTavan: 150 * H, // SRV15
      bossAtisBaz: 2.6, bossAtisAzalma: 0.08, bossAtisEnAz: 1.5, bossIlkAtis: 2.0, // SRV15
      bossMermiHiz: 280, bossUcluEsik: 8, bossUcluAci: 0.18, bossMermiOmur: 3, // SRV15
      bossDogumUzaklik: 380, bossDogumKenar: 120, bossDogumDeneme: 30, bossDogumYaricap: 60, bossArenaPay: 220, // SRV15
      bossCanB1: 1, bossCanC1: 55, bossCanB2: 5, bossCanC2: 300, bossCanB3: 10, bossCanC3: 850, // SRV15
      bossCanB4: 20, bossCanC4: 1600, bossCanB5: 30, bossCanC5: 2030, bossCanSonrasi: 25, // SRV15
      bossOyuncuArtis: 0.75, bossTekVurus: 0.06, // SRV15
      bossKalkanEsik1: 0.66, bossKalkanEsik2: 0.33, bossKalkanSn: 3, bossKalkanAzalt: 0.8, // SRV15
      bossKalkanMinyon: 3, bossKalkanMinyonTavan: 6, // SRV15
      bossOfkeEsik: 0.25, bossOfkeHiz: 1.15, bossOfkeAtis: 0.8, bossOfkeAtisEnAz: 1.1, // SRV15
      minyonYaricap: 14, minyonCan: 1, minyonHizTaban: 90 * H, minyonHizBolum: 5 * H, minyonHizTavan: 165 * H, // SRV15
      minyonYolErkenHiz: 55 * H, minyonYolErkenBolum: 3, minyonIlkBekle: 1.5, minyonBekle: 5, minyonAdet: 5, // SRV15
      minyonUzakAlt: 70, minyonUzakAralik: 50, minyonKenar: 40, minyonBosYer: 18, // SRV15
      olumBekleSn: 0.6, canTavan: 20, // SRV15
      bsAc: [0, 2.0, 0.4, 0.18, 0, 0.2, 0.45, 0.15, 2.4], // SRV15
      bsSon: [0, 0.1, 0.3, 0.35, 0.25, 0.3, 0.7, 0.3, 0.2], // SRV15
      bsUyari: [0, 0.8, 0.8, 0.9, 0.6, 1.3, 1.0, 1.0, 0.9], // SRV15
      bsUyariEk: surum === 1 ? null : sbt.bossUyariEk, // HIZ1
      bossSeyrek: surum === 1 ? null : sbt.bossSeyrek, // BSY1
      bsSarmalAralik: 0.2, bsHavuz: 20, bsPaket: 12, // SRV15
      bsKalkanYay: 80 * Math.PI / 180, bsKalkanDonus: 0.8, bsKalkanSure: 8, bsKalkanHak: 3, // SRV15
      bsKalkanUyari: 0.7, bsKalkanSersem: 1.2, // SRV15
      bsYelpazeHiz: 250, bsYelpazeAci: 0.32, bsSarmalHiz: 150, bsSarmalOmur: 3.2, bsSarmalTavan: 70, // SRV15
      bsIlkKucuk: 3.0, bsIlkBuyuk: 3.5, // SRV15
      bsCek: 130, bsCekHiz: 700, bsCekAltAdim: 6, bsCekPay: 12, bsCekEsik: 4, // SRV15
      bsBumYan: 0.3, bsBumYaricap: 14, bsBumOyuncu: 0.6, // SRV15
      bsKancaUcPay: 10, bsKancaYan: 12, bsKancaOyuncu: 0.6, // SRV15
      bsDaireOyuncu: 0.2, // SRV15
      bsAtilisGeri: 20, bsAtilisIleri: 30, bsAtilisYan: 38, bsAtilisOyuncu: 0.4 // SRV15
    };
  }

  // HIZ1: oda ilk katılanın sabit sürümüne göre kurulur (1: eski hızlar, 2: şimdiki). Yalnız boş ve başlamamış dünyada çağrılır.
  function surumTaninir(surum) { return surum === 1 || surum === SABITLER_SURUMU; }
  function surumAyarla(d, surum) {
    if (!surumTaninir(surum)) return false;
    var once = varsayilanSabitler(d.s.surum), y = varsayilanSabitler(surum), k;
    for (k in y) if (y[k] !== once[k] && typeof y[k] !== 'object' || k === 'bsUyariEk') d.s[k] = y[k];
    return true;
  }

  // Sınama/istemci çizimi için küçük engel kümesi (dikdörtgen: game.walls biçimi {x, y, w, h}).
  function varsayilanEngeller() {
    return [
      { x: 500, y: 360, w: 260, h: 40 },
      { x: 1000, y: 640, w: 40, h: 280 },
      { x: 300, y: 800, w: 200, h: 200 },
      { x: 780, y: 140, w: 40, h: 160 }
    ];
  }

  function turet(d) {
    var s = d.s;
    d.dogumAralik = Math.max(s.dogumAralikEn, s.dogumAralikBaz - s.bolum * s.dogumAralikAzalma);
    d.hayaletEnFazla = Math.min(s.hayaletEnFazlaTavan, s.hayaletEnFazlaBaz + s.bolum * s.hayaletEnFazlaBolum);
    d.hayaletCan = 1 + Math.floor(s.bolum / s.hayaletCanBolumBasi);
  }

  // ---- ÇARPIŞMA + HAREKET (istemci tahmini bu işlevleri aynen kullanır; yalnız + - * / sqrt: motorlar arası aynı sonuç) ----
  // game.js engelCarpisir (engeller.js:750), biçimi kurulmamış dikdörtgen kolu: en yakın noktaya uzaklık < r
  function carpisir(engeller, x, y, r) {
    for (var i = 0; i < engeller.length; i++) {
      var o = engeller[i];
      if (x + r <= o.x || x - r >= o.x + o.w || y + r <= o.y || y - r >= o.y + o.h) continue;
      var cx = x < o.x ? o.x : x > o.x + o.w ? o.x + o.w : x, cy = y < o.y ? o.y : y > o.y + o.h ? o.y + o.h : y;
      var dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy < r * r) return true;
    }
    return false;
  }
  // game.js kayarakYuru (8561) sadeleştirilmiş: önce tam adım, olmazsa eksen eksen kayma. (Eğri engelde yüzey normali ile
  // dışarı itme taşınmadı: bu engeller dikdörtgen.) o: {x, y, r}. Yürüdüyse true.
  function kayarakYuru(engeller, o, dx, dy) {
    var nx = o.x + dx, ny = o.y + dy;
    if (!carpisir(engeller, nx, ny, o.r)) { o.x = nx; o.y = ny; return true; }
    var yurudu = false;
    if (!carpisir(engeller, o.x + dx, o.y, o.r)) { o.x += dx; yurudu = true; }
    if (!carpisir(engeller, o.x, o.y + dy, o.r)) { o.y += dy; yurudu = true; }
    return yurudu;
  }
  function kenarKirp(s, o) {
    var k = s.kenar;
    if (o.x < k) o.x = k; else if (o.x > s.dunyaW - k) o.x = s.dunyaW - k;
    if (o.y < k) o.y = k; else if (o.y > s.dunyaH - k) o.y = s.dunyaH - k;
  }

  // Ağdan gelen int8 çubuk (hx, hy ∈ [-128,127]) → hareket vektörü {x, y} (uzunluk ≤ 1) ya da null (ölü bölge).
  // game.js:8661-8671 ile aynı: mag > 0.15 ise hareket; mag > 1 ise birim vektör. HIZ HİLESİ KORUMASI: (127,127) gibi
  // girdi köşegende √2 hızla gidemez, vektör kırpılır.
  var _v = { x: 0, y: 0 };
  function hareketVektoru(s, hx, hy) {
    var x = hx / 127, y = hy / 127;
    var m = Math.sqrt(x * x + y * y);
    if (!(m > s.oluBolge)) return null;
    if (m > 1) { x /= m; y /= m; }
    _v.x = x; _v.y = y;
    return _v;
  }
  // SRV6: çarpışma ızgarası (oyunun gerçek haritasından istemcide kurulur; yarıçap maskeye işlenmiştir, yalnız merkez noktasına bakılır)
  function izgaraOlustur(dunyaW, dunyaH, hucre, veri) {
    if (!(hucre > 0)) return null;
    var sutun = Math.ceil(dunyaW / hucre), satir = Math.ceil(dunyaH / hucre);
    var n = sutun * satir;
    if (!(n > 0)) return null;
    var dizi;
    if (veri) {
      if (veri.length !== n) return null;
      dizi = veri;
    } else {
      dizi = new Uint8Array(n);
    }
    return { hucre: hucre, sutun: sutun, satir: satir, veri: dizi };
  }
  function izgaraDolu(iz, x, y, maske) {
    if (x !== x || y !== y) return true;
    var sx = Math.floor(x / iz.hucre), sy = Math.floor(y / iz.hucre);
    if (sx < 0 || sy < 0 || sx >= iz.sutun || sy >= iz.satir) return true;
    return (iz.veri[sy * iz.sutun + sx] & maske) !== 0;
  }
  function izgaraYuru(iz, o, dx, dy, maske) {
    var n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / iz.hucre));
    var ax = dx / n, ay = dy / n;
    var yurudu = false;
    for (var i = 0; i < n; i++) {
      if (izgaraDolu(iz, o.x, o.y, maske)) {
        o.x += ax; o.y += ay; yurudu = true;
      } else if (!izgaraDolu(iz, o.x + ax, o.y + ay, maske)) {
        o.x += ax; o.y += ay; yurudu = true;
      } else {
        if (!izgaraDolu(iz, o.x + ax, o.y, maske)) { o.x += ax; yurudu = true; }
        if (!izgaraDolu(iz, o.x, o.y + ay, maske)) { o.y += ay; yurudu = true; }
      }
    }
    return yurudu;
  }
  // Oyuncuyu bir adım yürüt (game.js:8656-8720). o: {x, y, r, hiz?, seyirci?, suBagisik?}; engeller: dikdörtgen dizisi ya da Izgara. Dönüş: yürüdü mü.
  function oyuncuHareket(s, engeller, o, hx, hy, dt) {
    var v = hareketVektoru(s, hx, hy);
    if (!v) return false;
    var hiz = (o.hiz > 0) ? o.hiz : s.oyuncuHiz;
    if (o.seyirci) {
      o.x += v.x * hiz * dt;
      o.y += v.y * hiz * dt;
      kenarKirp(s, o);
      return true;
    }
    var yurudu;
    if (engeller && engeller.veri) {
      yurudu = izgaraYuru(engeller, o, v.x * hiz * dt, v.y * hiz * dt, o.suBagisik ? 1 : 3);
    } else {
      yurudu = kayarakYuru(engeller, o, v.x * hiz * dt, v.y * hiz * dt);
    }
    kenarKirp(s, o);
    return yurudu;
  }

  // ---- DÜNYA --------------------------------------------------------------------------------------------------------
  // secenek: { tohum, sabitler: {...üzerine yazılır}, engeller }
  function olustur(secenek) {
    secenek = secenek || {};
    var s = varsayilanSabitler(), k;
    if (secenek.sabitler) for (k in secenek.sabitler) s[k] = secenek.sabitler[k];
    var tohum = secenek.tohum >>> 0;
    var d = {
      s: s, tohum: tohum, r: rng.olustur(tohum), engeller: secenek.engeller || varsayilanEngeller(),
      tick: 0, sure: 0, sonKimlik: 0, dogumSayac: 0, izgara: null, yalnizHareket: false,
      oyun: false, dogumAcik: false, hayaletAcik: false, yol: null, // SRV8: OYUN kipi (hayalet + mermi + temas kararı sunucuda)
      oyuncular: [], hayaletler: [], mermiler: [], olaylar: [],
      dmermiler: [], dmermiYeni: [], dmYenileSayac: 0, // SRV12: yaşayan, doğan ve yenileme sayacı
      yolc: null, yolKip: false, yolDogan: [0,0,0,0,0,0,0,0], // SRV13
      yolAktif: 1, yolBoss: false, yolKopru: 0, yolDis: 0, yolSonYuva: -1, yolKirli: false, // SRV13
      totemler: {}, // SRV14
      yolB: null, bossYenildi: false, bossKirli: false, bs: [], bsSonId: 0, bsKirli: false // SRV15
    };
    turet(d);
    return d;
  }

  function kimlikAl(d) {
    for (var n = 0; n < 65535; n++) {
      d.sonKimlik = d.sonKimlik >= 65535 ? 1 : d.sonKimlik + 1;
      if (!kimlikVar(d, d.sonKimlik)) return d.sonKimlik;
    }
    return 0;
  }
  function kimlikVar(d, id) {
    var i;
    for (i = 0; i < d.oyuncular.length; i++) if (d.oyuncular[i].id === id) return true;
    for (i = 0; i < d.hayaletler.length; i++) if (d.hayaletler[i].id === id) return true;
    for (i = 0; i < d.mermiler.length; i++) if (d.mermiler[i].id === id) return true;
    for (i = 0; i < d.dmermiler.length; i++) if (d.dmermiler[i].id === id) return true; // SRV10
    return false;
  }

  function oyuncuBul(d, id) {
    for (var i = 0; i < d.oyuncular.length; i++) if (d.oyuncular[i].id === id) return d.oyuncular[i];
    return null;
  }

  // Duvarsız bir doğma noktası: merkez çevresinde tohumlu
  function oyuncuYeri(d, o) {
    var s = d.s;
    for (var i = 0; i < 24; i++) {
      var x = s.dunyaW / 2 + d.r.aralik(-160, 160), y = s.dunyaH / 2 + d.r.aralik(-120, 120);
      if (!carpisir(d.engeller, x, y, s.oyuncuYaricap)) { o.x = x; o.y = y; return; }
    }
    o.x = s.dunyaW / 2; o.y = s.dunyaH / 2;
  }

  function oyuncuEkle(d) {
    var s = d.s;
    var o = { id: kimlikAl(d), x: 0, y: 0, r: s.oyuncuYaricap, hp: s.oyuncuHp, olu: false, dokunulmaz: 0, atesBekleme: 0, canlanma: 0, aci: 0, atesTick: -99, hiz: 0, seyirci: false, suBagisik: false, gorunmez: false, hasarsiz: false, mermiHak: 120, gorusW: s.gorusW, gorusH: s.gorusH, maxHp: s.oyuncuHp, canBildi: false, yikik: false, olumSayac: 0, kenit: false, cek: null }; // SRV10 // SRV16
    oyuncuYeri(d, o);
    d.oyuncular.push(o);
    return o.id;
  }
  function oyuncuCikar(d, id) {
    for (var i = 0; i < d.oyuncular.length; i++) if (d.oyuncular[i].id === id) { d.oyuncular.splice(i, 1); if (d.totemler) delete d.totemler[id]; return true; } // SRV14
    return false;
  }

  // SRV6: harita (çarpışma ızgarası), oyuncu hızı/bayrakları ve ışınlama (sunucu/oda.js çağırır)
  function haritaAyarla(d, dunyaW, dunyaH, hucre, veri) {
    if (!(hucre >= 2 && hucre <= 64) || hucre !== Math.floor(hucre)) return false;
    if (!(dunyaW >= 200 && dunyaW <= 16384) || dunyaW !== Math.floor(dunyaW)) return false;
    if (!(dunyaH >= 200 && dunyaH <= 16384) || dunyaH !== Math.floor(dunyaH)) return false;
    var sutun = Math.ceil(dunyaW / hucre), satir = Math.ceil(dunyaH / hucre);
    var n = sutun * satir;
    if (n > 1600000) return false; // ULK1: ülke biçimli haritalar (en büyüğü 9060 × 10268, 8 px hücre)
    if (!veri || veri.length !== n) return false;
    d.s.dunyaW = dunyaW;
    d.s.dunyaH = dunyaH;
    d.izgara = izgaraOlustur(dunyaW, dunyaH, hucre, veri);
    d.yol = null; // SRV8: hayalet yol alanı yeni haritayla yeniden kurulur
    d.yolB = null; // SRV15
    return d.izgara !== null;
  }
  function oyuncuAyar(d, id, hiz, bayrak) {
    var p = oyuncuBul(d, id);
    if (!p) return false;
    var tavan = d.s.oyuncuHizTavan;
    if (hiz !== hiz || hiz === Infinity || hiz === -Infinity) hiz = 0;
    if (hiz < 0) hiz = 0;
    if (hiz > tavan) hiz = tavan;
    p.hiz = hiz;
    p.seyirci = !!(bayrak & 1);
    p.suBagisik = !!(bayrak & 2);
    p.gorunmez = !!(bayrak & 4); // SRV8: hayaletler kovalamaz, değemez (görünmezlik, çalı, ev perdesi)
    p.hasarsiz = !!(bayrak & 8); // SRV8: kovalanır ama temas hasarı almaz (istemcide dokunulmazlık, Kenit gücü)
    p.kasirga = !!(bayrak & 16); // SRV14
    p.kenit = !!(bayrak & 32); // SRV16
    return true;
  }
  function oyuncuIsinla(d, id, x, y) {
    if (x !== x || y !== y || x === Infinity || x === -Infinity || y === Infinity || y === -Infinity) return false;
    var p = oyuncuBul(d, id);
    if (!p) return false;
    var k = d.s.kenar;
    var xMin = k, xMax = d.s.dunyaW - k, yMin = k, yMax = d.s.dunyaH - k;
    if (x < xMin) x = xMin; else if (x > xMax) x = xMax;
    if (y < yMin) y = yMin; else if (y > yMax) y = yMax;
    p.x = x;
    p.y = y;
    return true;
  }

  // Hayalet doğumu: haritanın kenarından rastgele yerler denenir; oyunculara yeterince (320 px) uzak ilk yer, yoksa en uzağı
  // (game.js:9801-9830). Duvar içinde doğmasın: en çok 8 yeniden deneme.
  function oyunculardanUzaklik(d, x, y) {
    var en = Infinity;
    for (var i = 0; i < d.oyuncular.length; i++) {
      var p = d.oyuncular[i];
      if (p.olu) continue;
      var dx = p.x - x, dy = p.y - y, m = Math.sqrt(dx * dx + dy * dy);
      if (m < en) en = m;
    }
    return en === Infinity ? 99999 : en;
  }
  function hayaletDog(d) {
    var s = d.s, m = s.dogumKenar, enIyi = -1, x = m, y = m;
    for (var deneme = 0; deneme < s.dogumDeneme; deneme++) {
      var ax, ay, kenar = d.r.tam(4);
      if (kenar === 0) { ax = m; ay = m + d.r.sonraki() * (s.dunyaH - m * 2); }
      else if (kenar === 1) { ax = s.dunyaW - m; ay = m + d.r.sonraki() * (s.dunyaH - m * 2); }
      else if (kenar === 2) { ax = m + d.r.sonraki() * (s.dunyaW - m * 2); ay = m; }
      else { ax = m + d.r.sonraki() * (s.dunyaW - m * 2); ay = s.dunyaH - m; }
      if (carpisir(d.engeller, ax, ay, s.hayaletYaricap)) continue;
      var u = oyunculardanUzaklik(d, ax, ay);
      if (u > enIyi) { enIyi = u; x = ax; y = ay; }
      if (u >= s.dogumUzaklik) break;
    }
    var hizTaban = Math.min(s.hayaletHizTavan, s.hayaletHizTaban + s.bolum * s.hayaletHizBolum);
    d.hayaletler.push({
      id: kimlikAl(d), x: x, y: y, r: s.hayaletYaricap, hp: d.hayaletCan, maxHp: d.hayaletCan,
      hiz: hizTaban + d.r.sonraki() * s.hayaletHizRastgele, gezAci: 0, gezBitis: 0
    });
  }

  // En yakın canlı oyuncu (game.js enYakinHedef 8348: kareli uzaklık, eşitte ilk bulunan)
  function enYakinHedef(g, oyuncular) {
    var en = null, enD = Infinity;
    for (var i = 0; i < oyuncular.length; i++) {
      var h = oyuncular[i];
      if (h.olu) continue;
      var d2 = (h.x - g.x) * (h.x - g.x) + (h.y - g.y) * (h.y - g.y);
      if (d2 < enD) { enD = d2; en = h; }
    }
    return en;
  }

  function olay(d, t, a, b) { d.olaylar.push({ tur: t, a: a, b: b, tick: d.tick }); }

  function hasarVer(d, p) {
    p.hp--;
    p.dokunulmaz = d.s.dokunulmazSn;
    olay(d, 2, p.id, 0);
    if (p.hp <= 0) {
      p.hp = 0; p.olu = true; p.canlanma = d.s.canlanmaSn; p.dokunulmaz = 0;
      olay(d, 3, p.id, 0);
    }
  }

  // girdiler: { [oyuncuId]: { hx, hy, aci (u16), dugme } } (olmayan oyuncu durur). dt: sabit adım (sn).
  // Yan etkisi yalnız `d`'dir (saf: dış dünya, saat, rastgelelik yok). Aynı d + aynı girdi dizisi → aynı sonuç (ozet ile sınanır).
  function adim(d, girdiler, dt) {
    var s = d.s, i, j, p, g, b;
    d.olaylar.length = 0;
    d.dmermiYeni.length = 0; // SRV10
    d.sure += dt;

    // 1) oyuncular: hareket + zamanlayıcılar (game.js 8656-8730)
    for (i = 0; i < d.oyuncular.length; i++) {
      p = d.oyuncular[i];
      var gi = girdiler && girdiler[p.id];
      if (p.dokunulmaz > 0) p.dokunulmaz = Math.max(0, p.dokunulmaz - dt);
      if (p.atesBekleme > 0) p.atesBekleme -= dt;
      if (p.olu) {
        p.canlanma -= dt;
        if (p.canlanma <= 0) {
          p.olu = false; p.hp = s.oyuncuHp; p.dokunulmaz = s.canlanmaDokunulmazSn; oyuncuYeri(d, p);
          olay(d, 4, p.id, 0);
        }
        continue;
      }
      if (gi) {
        oyuncuHareket(s, d.izgara || d.engeller, p, gi.hx | 0, gi.hy | 0, dt);
        p.aci = gi.aci & 0xffff;
      }
    }

    if (d.yalnizHareket) { d.tick++; return; } // SRV6: oyun odası (kip HAREKET): hayalet, ateş, mermi bugünkü yolda (Firebase/kurucu) kalır
    if (d.oyun) { adimOyun(d, dt); d.tick++; return; } // SRV8: oyun odası (kip OYUN): temel hayalet + oyuncu mermisi + temas kararı sunucuda

    // 2) hayalet doğumu (game.js 8787: spawnTimer -= dt; <= 0 ve sayı < en fazla → doğur)
    d.dogumSayac -= dt;
    if (d.dogumSayac <= 0 && d.hayaletler.length < d.hayaletEnFazla && d.oyuncular.length > 0) {
      hayaletDog(d);
      d.dogumSayac = d.dogumAralik;
    }

    // 3) hayalet hareketi + temas hasarı (game.js 8900-8960; yol bulma/kasırga/itme/elit/boss taşınmadı: düz kovalama + kayma)
    for (i = 0; i < d.hayaletler.length; i++) {
      g = d.hayaletler[i];
      var hedef = enYakinHedef(g, d.oyuncular), tx, ty;
      if (!hedef) { // hedef yok: rastgele dolaşır
        if (!(g.gezBitis > d.sure)) { g.gezAci = d.r.sonraki() * 2 * Math.PI; g.gezBitis = d.sure + s.gezinmeAlt + d.r.sonraki() * s.gezinmeAralik; }
        tx = g.x + Math.cos(g.gezAci) * 200; ty = g.y + Math.sin(g.gezAci) * 200;
      } else { tx = hedef.x; ty = hedef.y; }
      var ddx = tx - g.x, ddy = ty - g.y, dd = Math.sqrt(ddx * ddx + ddy * ddy) || 1;
      kayarakYuru(d.engeller, g, ddx / dd * g.hiz * dt, ddy / dd * g.hiz * dt);
      kenarKirp(s, g);
      for (j = 0; j < d.oyuncular.length; j++) { // oyuncuya değme (game.js 8940: d < g.r + player.r)
        p = d.oyuncular[j];
        if (p.olu || p.dokunulmaz > 0) continue;
        var ex = g.x - p.x, ey = g.y - p.y;
        if (Math.sqrt(ex * ex + ey * ey) < g.r + p.r) hasarVer(d, p);
      }
    }

    // 4) ateş: düğme basılıysa bekleme bitmişse aci yönünde mermi (oyunda otomatik hedefleme; burada yön istemciden gelir)
    for (i = 0; i < d.oyuncular.length; i++) {
      p = d.oyuncular[i];
      var gj = girdiler && girdiler[p.id];
      if (p.olu || !gj || !(gj.dugme & 1) || p.atesBekleme > 1e-9) continue;
      var a = (gj.aci & 0xffff) / 65536 * 2 * Math.PI;
      d.mermiler.push({ id: kimlikAl(d), x: p.x, y: p.y, vx: Math.cos(a) * s.mermiHiz, vy: Math.sin(a) * s.mermiHiz, omur: s.mermiOmur, hasar: s.mermiHasar, sahip: p.id, yeni: true, yol: 0 }); // SRV-KOK
      p.atesBekleme = s.atesBeklemeSn;
      p.atesTick = d.tick;
    }

    // 5) mermiler (game.js 9186-9300): hareket, ömür/duvar, hayalete vurma
    for (i = d.mermiler.length - 1; i >= 0; i--) {
      b = d.mermiler[i];
      if (b.yeni) b.yeni = false; // doğduğu karede ilerlemez (game.js:9190)
      else { b.x += b.vx * dt; b.y += b.vy * dt; b.yol = (b.yol || 0) + Math.sqrt(b.vx * b.vx + b.vy * b.vy) * dt; } // SRV-KOK
      b.omur -= dt;
      if (b.omur <= 0 || ((b.yol || 0) >= MERMI_DUVAR_MUAF && carpisir(d.engeller, b.x, b.y, s.mermiDuvarYaricap)) || b.x < 0 || b.y < 0 || b.x > s.dunyaW || b.y > s.dunyaH) {
        d.mermiler.splice(i, 1);
        continue;
      }
      for (j = d.hayaletler.length - 1; j >= 0; j--) {
        g = d.hayaletler[j];
        var bx = b.x - g.x, by = b.y - g.y;
        if (Math.sqrt(bx * bx + by * by) < g.r + s.mermiVurusPay) {
          g.hp -= b.hasar;
          d.mermiler.splice(i, 1);
          if (g.hp <= 0) { olay(d, 1, g.id, b.sahip); d.hayaletler.splice(j, 1); }
          break;
        }
      }
    }

    d.tick++;
  }

  function oyunAyarla(d, bolum, bayrak) {
    var b = Math.round(Number(bolum));
    if (isNaN(b)) b = 1;
    if (b < 1) b = 1;
    if (b > 200) b = 200;
    var degisti = false;
    if (d.s.bolum !== b) {
      d.s.bolum = b;
      turet(d);
      d.hayaletler.length = 0;
      d.mermiler.length = 0;
      d.dmermiler.length = 0; // SRV10
      d.bossYenildi = false; // SRV15
      d.bossKirli = true; // SRV15
      d.bs.length = 0; // SRV15
      d.bsKirli = true; // SRV15
      d.dogumSayac = 0;
      d.yolc = null; // SRV13
      for (var yi = 0; yi < d.yolDogan.length; yi++) d.yolDogan[yi] = 0; // SRV13
      degisti = true;
    }
    d.yolKip = (bayrak & 4) !== 0; // SRV13
    var yeniDogum = !!(bayrak & 1);
    var yeniHayalet = !!(bayrak & 2);
    if (d.hayaletAcik && !yeniHayalet) {
      for (var yk = 0; yk < d.hayaletler.length; yk++) { // SRV13
        var yg = d.hayaletler[yk]; // SRV13
        if (yg.hp > 0 && yg.bolge > 0) { // SRV13
          d.yolDogan[yg.bolge]--; // SRV13
          if (d.yolDogan[yg.bolge] < 0) d.yolDogan[yg.bolge] = 0; // SRV13
        } // SRV13
      } // SRV13
      d.yolKirli = true; // SRV13
      d.hayaletler.length = 0;
      d.mermiler.length = 0;
      d.dmermiler.length = 0; // SRV10
      d.bossKirli = true; // SRV15
      d.bs.length = 0; // SRV15
      d.bsKirli = true; // SRV15
      degisti = true;
    }
    if (d.dogumAcik !== yeniDogum) degisti = true;
    if (d.hayaletAcik !== yeniHayalet) degisti = true;
    d.dogumAcik = yeniDogum;
    d.hayaletAcik = yeniHayalet;
    return degisti;
  }
  var _hedef = [];
  function hedefler(d) {
    _hedef.length = 0;
    var ps = d.oyuncular;
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i];
      if (!p.olu && !p.seyirci && !p.gorunmez && !p.yikik) _hedef.push(p); // SRV16
    }
    return _hedef;
  }
  function uzaklikOyun(d, x, y) {
    var ps = d.oyuncular;
    var en = Infinity;
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i];
      if (p.olu || p.seyirci || p.yikik) continue; // SRV16
      var dx = p.x - x, dy = p.y - y;
      var dd = dx * dx + dy * dy;
      if (dd < en) en = dd;
    }
    return Math.sqrt(en);
  }
  function hayaletDogOyun(d) {
    var s = d.s;
    var margin = s.dogumKenar;
    var HAYALET_DOGUM_UZAKLIK = s.dogumUzaklik;
    var x = 0, y = 0, enIyi = -1;
    for (var tur = 0; tur < 3; tur++) {
      enIyi = -1;
      for (var deneme = 0; deneme < s.dogumDeneme; deneme++) {
        var ax, ay;
        var side = d.r.tam(4);
        if (side === 0) { ax = margin; ay = margin + d.r.sonraki() * (s.dunyaH - margin * 2); }
        else if (side === 1) { ax = s.dunyaW - margin; ay = margin + d.r.sonraki() * (s.dunyaH - margin * 2); }
        else if (side === 2) { ax = margin + d.r.sonraki() * (s.dunyaW - margin * 2); ay = margin; }
        else { ax = margin + d.r.sonraki() * (s.dunyaW - margin * 2); ay = s.dunyaH - margin; }
        var dd = uzaklikOyun(d, ax, ay);
        if (dd > enIyi) { enIyi = dd; x = ax; y = ay; }
        if (dd >= HAYALET_DOGUM_UZAKLIK) break;
      }
      var bs = hy.bosYer(d.yol, x, y, 24, d.r);
      x = bs.x; y = bs.y;
      if (!hy.yolAcik(d.yol, x, y)) {
        var p2 = hy.yakinYer(d.yol, x, y, 24, d.r);
        if (p2) { x = p2.x; y = p2.y; }
      }
      if (enIyi < HAYALET_DOGUM_UZAKLIK || uzaklikOyun(d, x, y) >= HAYALET_DOGUM_UZAKLIK) break; // FIX5 (game.js spawnGhost)
    }
    var hizTaban = Math.min(s.hayaletHizTavan, s.hayaletHizTaban + s.bolum * s.hayaletHizBolum);
    var speed = hizTaban + d.r.sonraki() * s.hayaletHizRastgele;
    var pay = s.bolum >= s.aticiEsik ? s.aticiPay : (s.bolum >= s.erkenAticiEsik ? s.erkenAticiPay : 0); // SRV10
    var atici = pay > 0 && d.r.sonraki() < pay; // SRV10
    var hp = d.hayaletCan; // SRV10
    var maxHp = d.hayaletCan; // SRV10
    var atisSonraki = 0; // SRV10
    if (atici) { // SRV10
      speed = speed * s.aticiHizCarpan; // SRV10
      hp = Math.max(s.aticiCanEnAz, d.hayaletCan); // SRV10
      maxHp = hp; // SRV10
      atisSonraki = d.sure + s.atisIlkAlt + d.r.sonraki() * s.atisIlkAralik; // SRV10
    } // SRV10
    var id = kimlikAl(d);
    if (!id) return;
    var atisTur = atici ? atisTurSec(s, id, 0) : 0; // SRV12
    var dinamitci = !atici && dinamitciMi(s, id, 0); // SRV12
    var dinBekle = dinamitci ? d.sure + s.dinIlkAlt + (atisHash(id, s.bolum, 3) % s.dinIlkAralikMs) / 1000 : 0; // SRV12
    d.hayaletler.push({
      id: id, x: x, y: y, r: s.hayaletYaricap,
      hp: hp, maxHp: maxHp,
      hiz: speed, gezAci: 0, gezBitis: 0,
      atici: atici, atisSonraki: atisSonraki, // SRV10
      atisTur: atisTur, dinamitci: dinamitci, dinBekle: dinBekle, dinId: 0 // SRV12
    });
  }

  function mermiEkle(d, oyuncuId, m) {
    if (!d.oyun) return false;
    var p = oyuncuBul(d, oyuncuId);
    if (!p || p.olu || p.seyirci) return false;
    if (!m) return false;
    var dx = m.dx, dy = m.dy, aci = m.aci, hiz = m.hiz, omur = m.omur, hasar = m.hasar;
    if (typeof dx !== 'number' || isNaN(dx)) return false;
    if (typeof dy !== 'number' || isNaN(dy)) return false;
    if (typeof aci !== 'number' || isNaN(aci)) return false;
    if (typeof hiz !== 'number' || isNaN(hiz)) return false;
    if (typeof omur !== 'number' || isNaN(omur)) return false;
    if (typeof hasar !== 'number' || isNaN(hasar)) return false;
    if (p.mermiHak < 1) return false;
    p.mermiHak -= 1;
    if (d.mermiler.length >= 400) return false;
    if (dx < -127) dx = -127; else if (dx > 127) dx = 127;
    if (dy < -127) dy = -127; else if (dy > 127) dy = 127;
    if (hiz < 60) hiz = 60; else if (hiz > 1500) hiz = 1500;
    if (omur < 0.02) omur = 0.02; else if (omur > 5.1) omur = 5.1;
    if (hasar < 1 / 64) hasar = 1 / 64; else if (hasar > 250) hasar = 250;
    var a = (aci & 0xffff) / 65536 * 2 * Math.PI;
    d.mermiler.push({
      id: 0, x: p.x + dx, y: p.y + dy,
      vx: Math.cos(a) * hiz, vy: Math.sin(a) * hiz,
      omur: omur, hasar: hasar, sahip: p.id, yeni: true, yol: 0 // SRV-KOK
    });
    return true;
  }
  function hayaletHasar(d, oyuncuId, hayaletId, hasar) {
    if (!d.oyun) return false;
    var p = oyuncuBul(d, oyuncuId);
    if (!p) return false;
    if (typeof hasar !== 'number' || isNaN(hasar) || hasar <= 0) return false;
    if (hasar > 250) hasar = 250;
    var hs = d.hayaletler;
    var idx = -1;
    for (var i = 0; i < hs.length; i++) {
      if (hs[i].id === hayaletId) { idx = i; break; }
    }
    if (idx < 0) return false;
    var g = hs[idx];
    if (g.cikis > 0) return false; // SRV13
    hasar = bossHasarSinirla(d, g, hasar, false); // SRV15
    g.hp -= hasar;
    if (g.hp <= 0) {
      bossOlum(d, g); // SRV15
      olay(d, 1, g.id, oyuncuId);
      hs.splice(idx, 1);
    }
    return true;
  }

  // SRV10: oyuncunun görüş boyutunu ayarlar (200..4096 aralığına kırpılır)
  function gorusAyarla(d, id, w, h) {
    var p = oyuncuBul(d, id);
    if (!p) return false;
    if (typeof w !== 'number' || isNaN(w)) return false;
    if (typeof h !== 'number' || isNaN(h)) return false;
    w = Math.round(w); h = Math.round(h);
    if (w < 200) w = 200; else if (w > 4096) w = 4096;
    if (h < 200) h = 200; else if (h > 4096) h = 4096;
    p.gorusW = w; p.gorusH = h;
    return true;
  }

  // SRV12: düşman mermisi tür adımı; true = sil (diziden çağıran çıkarır)
  function dmAdimTur(d, m, dt) { // SRV12
    var s = d.s; // SRV12
    var t = m.tur; // SRV12
    if (t === 2) { // SRV12
      m.t += dt; // SRV12
      var u = m.t / m.T; if (u > 1) u = 1; // SRV12
      m.x = m.sx + (m.tx - m.sx) * u; // SRV12
      m.y = m.sy + (m.ty - m.sy) * u; // SRV12
      m.omur = m.T - m.t; if (m.omur < 0) m.omur = 0; // SRV12
      if (u < 1) return false; // SRV12
      olay(d, 6, m.id, 3); // SRV12
      dmAlanHasar(d, m.tx, m.ty, s.parabolYaricap, m.id); // SRV12
      return true; // SRV12
    } // SRV12
    if (t === 3) { // SRV12
      m.omur -= dt; // SRV12
      var hs = hedefler(d); // SRV12
      var h = null, en = Infinity; // SRV12
      for (var i = 0; i < hs.length; i++) { // SRV12
        var q = hs[i]; // SRV12
        var ddx = q.x - m.x, ddy = q.y - m.y; // SRV12
        var dd = ddx * ddx + ddy * ddy; // SRV12
        if (dd < en) { en = dd; h = q; } // SRV12
      } // SRV12
      if (h) { // SRV12
        var hedefA = Math.atan2(h.y - m.y, h.x - m.x); // SRV12
        var mevcutA = Math.atan2(m.vy, m.vx); // SRV12
        var fark = hedefA - mevcutA; // SRV12
        while (fark > Math.PI) fark -= Math.PI * 2; // SRV12
        while (fark < -Math.PI) fark += Math.PI * 2; // SRV12
        var lim = s.buyuDonus * dt; // SRV12
        if (fark > lim) fark = lim; else if (fark < -lim) fark = -lim; // SRV12
        var a = mevcutA + fark; // SRV12
        m.vx = Math.cos(a) * s.buyuHiz; // SRV12
        m.vy = Math.sin(a) * s.buyuHiz; // SRV12
      } // SRV12
      m.x += m.vx * dt; // SRV12
      m.y += m.vy * dt; // SRV12
      if (m.omur <= 0 || izgaraDolu(d.izgara, m.x, m.y, 4)) { olay(d, 6, m.id, 5); return true; } // SRV12
      var ps = d.oyuncular; // SRV12
      for (var j = 0; j < ps.length; j++) { // SRV12
        var p = ps[j]; // SRV12
        if (p.olu || p.seyirci || p.gorunmez || p.hasarsiz || p.dokunulmaz > 0) continue; // SRV12
        var ex = p.x - m.x, ey = p.y - m.y; // SRV12
        var rr = p.r + s.buyuYaricap; // SRV12
        if (ex * ex + ey * ey < rr * rr) { // SRV12
          oyuncuVur(d, p, m.id); // SRV16
          return true; // SRV12
        } // SRV12
      } // SRV12
      return false; // SRV12
    } // SRV12
    if (t === 4) { // SRV12
      m.omur -= dt; // SRV12
      var n = Math.ceil(s.topHiz * dt / s.topAltAdim); if (n < 1) n = 1; // SRV12
      var rr2 = s.topYaricap * s.topDuvarCarpan - 4; // SRV12
      for (var k = 0; k < n; k++) { // SRV12
        var nx = m.x + m.vx * dt / n; // SRV12
        var ny = m.y + m.vy * dt / n; // SRV12
        var vurdu = false; // SRV12
        if (nx < s.topKenar || nx > s.dunyaW - s.topKenar || izgaraDolu(d.izgara, nx + (m.vx > 0 ? rr2 : -rr2), m.y, 4)) { m.vx = -m.vx; vurdu = true; } else m.x = nx; // SRV12
        if (ny < s.topKenar || ny > s.dunyaH - s.topKenar || izgaraDolu(d.izgara, m.x, ny + (m.vy > 0 ? rr2 : -rr2), 4)) { m.vy = -m.vy; vurdu = true; } else m.y = ny; // SRV12
        if (vurdu) { // SRV12
          m.seke++; // SRV12
          if (m.seke > s.topSeke) { olay(d, 6, m.id, 5); return true; } // SRV12
          m.yeniden = true; // SRV12
          break; // SRV12
        } // SRV12
      } // SRV12
      if (m.omur <= 0) { olay(d, 6, m.id, 5); return true; } // SRV12
      var ps2 = d.oyuncular; // SRV12
      for (var j2 = 0; j2 < ps2.length; j2++) { // SRV12
        var p2 = ps2[j2]; // SRV12
        if (p2.olu || p2.seyirci || p2.gorunmez || p2.hasarsiz || p2.dokunulmaz > 0) continue; // SRV12
        var ex2 = p2.x - m.x, ey2 = p2.y - m.y; // SRV12
        var rr3 = p2.r + s.topYaricap * s.topTemasCarpan; // SRV12
        if (ex2 * ex2 + ey2 * ey2 < rr3 * rr3) { // SRV12
          oyuncuVur(d, p2, m.id); // SRV16
          return true; // SRV12
        } // SRV12
      } // SRV12
      return false; // SRV12
    } // SRV12
    if (t === 5) { // SRV12
      m.t += dt; // SRV12
      m.omur = s.dinFitil - m.t; if (m.omur < 0) m.omur = 0; // SRV12
      if (m.t >= s.dinFitil) { dmPatlat(d, m, 0); return true; } // SRV12
      return false; // SRV12
    } // SRV12
    return true; // SRV12
  } // SRV12

  // SRV12: düşman mermisini ağ kaydına çevirir
  function dmermiKayit(d, m) { // SRV12
    var s = d.s; // SRV12
    var a, b, omur; // SRV12
    if (m.tur === 2) { // SRV12
      a = m.tx; b = m.ty; omur = m.T - m.t; if (omur < 0.04) omur = 0.04; // SRV12
    } else if (m.tur === 3) { // SRV12
      var t3 = Math.atan2(m.vy, m.vx) / (Math.PI * 2); // SRV12
      t3 -= Math.floor(t3); // SRV12
      a = Math.round(t3 * 65536) & 0xffff; // SRV12
      b = m.hiz; omur = m.omur; // SRV12
    } else if (m.tur === 4) { // SRV12
      var t4 = Math.atan2(m.vy, m.vx) / (Math.PI * 2); // SRV12
      t4 -= Math.floor(t4); // SRV12
      a = Math.round(t4 * 65536) & 0xffff; // SRV12
      b = m.hiz + 4096 * m.hp; omur = m.omur; // SRV12
    } else if (m.tur === 5) { // SRV12
      a = Math.round(m.t * 1000); // SRV12
      b = Math.round(s.dinFitil * 1000); // SRV12
      omur = s.dinFitil - m.t; if (omur < 0.04) omur = 0.04; // SRV12
    } else { // SRV12
      a = m.aci; b = m.hiz; omur = m.omur; // SRV12
    } // SRV12
    return { kimlik: m.id, tur: m.tur, sahip: m.sahip, x: m.x, y: m.y, a: a, b: b, omur: omur }; // SRV12
  } // SRV12

  // SRV10: oyuncunun vurduğu düşman mermisini siler
  function dmermiVur(d, oyuncuId, kimlik, hasar) { // SRV12
    if (!d.oyun) return false; // SRV10
    var p = oyuncuBul(d, oyuncuId); // SRV10
    if (!p) return false; // SRV10
    var m = dmBul(d, kimlik); // SRV12
    if (!m) return false; // SRV12
    var yokEt = !(hasar < 8); // SRV12
    if (m.tur === 4 && !yokEt) { // SRV12
      m.hp -= 1; // SRV12
      if (m.hp > 0) { olay(d, 6, kimlik, 4); return true; } // SRV12
    } // SRV12
    if (m.tur === 5 && !yokEt) { // SRV12
      var i5 = d.dmermiler.indexOf(m); // SRV12
      if (i5 >= 0) d.dmermiler.splice(i5, 1); // SRV12
      dmPatlat(d, m, oyuncuId); // SRV12
      return true; // SRV12
    } // SRV12
    var i = d.dmermiler.indexOf(m); // SRV12
    if (i >= 0) d.dmermiler.splice(i, 1); // SRV12
    olay(d, 6, kimlik, 2); // SRV12
    return true; // SRV12
  } // SRV12
  // SRV12: atış türleri (parabol, büyü, top, dinamit) yardımcıları
  function atisHash(id, bolum, tuz) { // SRV12
    var h = (Math.imul((id | 0) + 0x9e3779b9, 374761393) + Math.imul((bolum | 0) + (tuz | 0) * 977, 668265263)) | 0; // SRV12
    h = Math.imul(h ^ (h >>> 13), 1274126177); // SRV12
    return (h ^ (h >>> 16)) >>> 0; // SRV12
  } // SRV12
  function atisTurSec(s, id, bolge) { // SRV12
    var liste = [0]; // SRV12
    var v = bolge ? bolge : s.bolum; // SRV13
    if (bolge) { // SRV13
      if (v >= s.atEsikBolgeParabol) liste.push(2); // SRV13
      if (v >= s.atEsikBolgeBuyu) liste.push(3); // SRV13
      if (v >= s.atEsikBolgeTop) liste.push(4); // SRV13
    } else { // SRV13
    if (s.bolum >= s.atEsikParabol) liste.push(2); // SRV12
    if (s.bolum >= s.atEsikBuyu) liste.push(3); // SRV12
    if (s.bolum >= s.atEsikTop) liste.push(4); // SRV12
    } // SRV13
    return liste[atisHash(id, s.bolum, 1) % liste.length]; // SRV12
  } // SRV12
  function dinamitciMi(s, id, bolge) { // SRV12
    if (bolge) return bolge >= s.atEsikBolgeDinamit && atisHash(id, s.bolum, 2) % 100 < s.atDinamitciYuzde; // SRV13
    return s.bolum >= s.atEsikDinamit && atisHash(id, s.bolum, 2) % 100 < s.atDinamitciYuzde; // SRV12
  } // SRV12
  function dmSay(d, tur) { // SRV12
    var n = 0, i; // SRV12
    for (i = 0; i < d.dmermiler.length; i++) if (d.dmermiler[i].tur === tur) n++; // SRV12
    return n; // SRV12
  } // SRV12
  function dmBul(d, id) { // SRV12
    var i; // SRV12
    for (i = 0; i < d.dmermiler.length; i++) if (d.dmermiler[i].id === id) return d.dmermiler[i]; // SRV12
    return null; // SRV12
  } // SRV12
  function dmAlanHasar(d, x, y, r, mermiId) { // SRV12
    var ps = d.oyuncular, s = d.s, i, p, dx, dy; // SRV12
    for (i = 0; i < ps.length; i++) { // SRV12
      p = ps[i]; // SRV12
      if (p.olu || p.seyirci || p.gorunmez || p.hasarsiz || p.dokunulmaz > 0) continue; // SRV12
      dx = p.x - x; dy = p.y - y; // SRV12
      if (dx * dx + dy * dy < r * r) { // SRV12
        oyuncuVur(d, p, mermiId); // SRV16
      } // SRV12
    } // SRV12
  } // SRV12
  function dmPatlat(d, m, vuranId) { // SRV12
    var s = d.s, gs = d.hayaletler, i, g, dx, dy; // SRV12
    olay(d, 6, m.id, 3); // SRV12
    for (i = 0; i < gs.length; i++) { // SRV12
      if (gs[i].id === m.sahip) { gs[i].dinBekle = d.sure + s.dinBekle; break; } // SRV12
    } // SRV12
    dmAlanHasar(d, m.x, m.y, s.dinYaricap, m.id); // SRV12
    if (vuranId) { // SRV12
      for (i = gs.length - 1; i >= 0; i--) { // SRV12
        g = gs[i]; // SRV12
        if (g.cikis > 0) continue; // SRV13: yuvadan çıkan hayalet hasar almaz
        dx = g.x - m.x; dy = g.y - m.y; // SRV12
        if (Math.sqrt(dx * dx + dy * dy) < s.dinYaricap + g.r * 0.5) { // SRV12
          g.hp -= s.dinHayaletHasar; // SRV12
          if (g.hp <= 0) { // SRV12
            bossOlum(d, g); // SRV15
            olay(d, 1, g.id, vuranId); // SRV12
            gs.splice(i, 1); // SRV12
          } else { // SRV12
            olay(d, 5, g.id, vuranId); // SRV12
          } // SRV12
        } // SRV12
      } // SRV12
      itmeUygula(d, m.x, m.y, s.dinYaricap, 1, 0); // SRV13: erken patlama hayaletleri iter (SRV12 bilinen sınırı kapandı)
    } // SRV12
  } // SRV12
  function dmAt(d, g, hedefP, tur, dxf, dyf, df) { // SRV12
    var s = d.s, tavan, id, ux, uy, mm, tx, ty, aci, a, m; // SRV12
    if (tur === 2) tavan = s.atTavanParabol; // SRV12
    else if (tur === 3) tavan = s.atTavanBuyu; // SRV12
    else if (tur === 4) tavan = s.atTavanTop; // SRV12
    else return false; // SRV12
    if (dmSay(d, tur) >= tavan) return false; // SRV12
    if (d.dmermiler.length >= s.dmermiTavan) return false; // SRV12
    id = kimlikAl(d); // SRV12
    if (!id) return false; // SRV12
    ux = dxf / df; uy = dyf / df; // SRV12
    if (tur === 2) { // SRV12
      mm = df; // SRV12
      if (mm < s.parabolMin) mm = s.parabolMin; // SRV12
      if (mm > s.parabolMax) mm = s.parabolMax; // SRV12
      tx = Math.round(g.x + ux * mm); // SRV12
      if (tx < s.parabolKenar) tx = s.parabolKenar; // SRV12
      if (tx > s.dunyaW - s.parabolKenar) tx = s.dunyaW - s.parabolKenar; // SRV12
      ty = Math.round(g.y + uy * mm); // SRV12
      if (ty < s.parabolKenar) ty = s.parabolKenar; // SRV12
      if (ty > s.dunyaH - s.parabolKenar) ty = s.dunyaH - s.parabolKenar; // SRV12
      m = { id: id, tur: 2, sahip: g.id, x: g.x, y: g.y, sx: g.x, sy: g.y, tx: tx, ty: ty, t: 0, T: s.parabolUcus, vx: (tx - g.x) / s.parabolUcus, vy: (ty - g.y) / s.parabolUcus, aci: 0, hiz: 0, omur: s.parabolUcus }; // SRV12
    } else if (tur === 3) { // SRV12
      aci = Math.round(Math.atan2(dyf, dxf) / (2 * Math.PI) * 65536) & 0xffff; // SRV12
      a = aci / 65536 * 2 * Math.PI; // SRV12
      m = { id: id, tur: 3, sahip: g.id, x: g.x, y: g.y, vx: Math.cos(a) * s.buyuHiz, vy: Math.sin(a) * s.buyuHiz, aci: aci, hiz: s.buyuHiz, omur: s.buyuOmur }; // SRV12
    } else { // SRV12
      aci = Math.round(Math.atan2(dyf, dxf) / (2 * Math.PI) * 65536) & 0xffff; // SRV12
      a = aci / 65536 * 2 * Math.PI; // SRV12
      m = { id: id, tur: 4, sahip: g.id, x: g.x, y: g.y, vx: Math.cos(a) * s.topHiz, vy: Math.sin(a) * s.topHiz, aci: aci, hiz: s.topHiz, omur: s.topOmur, hp: s.topCan, seke: 0, yeniden: false }; // SRV12
    } // SRV12
    d.dmermiler.push(m); // SRV12
    d.dmermiYeni.push(m); // SRV12
    return true; // SRV12
  } // SRV12
  function dmDinamitBirak(d, g, hedefP) { // SRV12
    var s = d.s, dx, dy, ekranda, id, m; // SRV12
    if (!(g.hp > 0) || g.dinBekle > d.sure) return; // SRV12
    if (g.dinId && dmBul(d, g.dinId)) return; // SRV12
    dx = hedefP.x - g.x; dy = hedefP.y - g.y; // SRV12
    ekranda = Math.abs(dx) < hedefP.gorusW / 2 + s.atisEkranPay && Math.abs(dy) < hedefP.gorusH / 2 + s.atisEkranPay; // SRV12
    if (!ekranda || Math.sqrt(dx * dx + dy * dy) > s.atisMenzil) { g.dinBekle = d.sure + s.atisBekle; return; } // SRV12
    if (dmSay(d, 5) >= s.atTavanDinamit || d.dmermiler.length >= s.dmermiTavan) { g.dinBekle = d.sure + s.dinDoluBekle; return; } // SRV12
    id = kimlikAl(d); // SRV12
    if (!id) return; // SRV12
    m = { id: id, tur: 5, sahip: g.id, x: g.x, y: g.y, vx: 0, vy: 0, aci: 0, hiz: 0, t: 0, omur: s.dinFitil }; // SRV12
    d.dmermiler.push(m); // SRV12
    d.dmermiYeni.push(m); // SRV12
    g.dinId = id; // SRV12
    g.dinBekle = d.sure + s.dinBekle + s.dinFitil; // SRV12
  } // SRV12

  function adimOyun(d, dt) {
    var s = d.s;
    var ps = d.oyuncular;
    var i, j, p, g;
    for (i = 0; i < ps.length; i++) {
      p = ps[i];
      var mh = (p.mermiHak || 0) + 120 * dt; // GZD1: 40/sn ve 48 tavan çoklu namlu + çok yönlü güçte (atış başına 15-24 mermi) tükeniyor, reddedilen mermi vurmuş görünüp hasar vermiyordu
      if (mh > 120) mh = 120;
      p.mermiHak = mh;
      olumAdim(d, p, dt); // SRV16
    }
    if (!d.izgara || !d.hayaletAcik) {
      d.hayaletler.length = 0;
      d.mermiler.length = 0;
      d.dmermiler.length = 0; // SRV10
      return;
    }
    if (!d.yol || d.yol.iz !== d.izgara) {
      d.yol = hy.yolOlustur(d.izgara, s.dunyaW, s.dunyaH);
    }
    if (!d.yolB || d.yolB.iz !== d.izgara) { // SRV15
      d.yolB = hy.yolOlustur(d.izgara, s.dunyaW, s.dunyaH, 8); // SRV15
    } // SRV15
    if (d.yolKip) { // SRV13
      yolDogOyun(d, dt); // SRV13
    } else { // SRV13
    d.dogumSayac -= dt;
    var kisiK = kisiCarpan(d); // KIS1
    var enFazla = kisiK > 1 ? Math.max(d.hayaletEnFazla, Math.min(d.s.hayaletEnFazlaTavan, Math.round(d.hayaletEnFazla * kisiK))) : d.hayaletEnFazla;
    if (d.dogumAcik && d.dogumSayac <= 0 && d.hayaletler.length < enFazla && d.oyuncular.length > 0) {
      hayaletDogOyun(d);
      d.dogumSayac = d.dogumAralik / kisiK;
    }
    } // SRV13
    if (d.dogumSayac < 0) d.dogumSayac = 0;

    totemleriIlerlet(d, dt); // SRV14
    var hs = d.hayaletler; // SRV14
    var minyonVar = false; // SRV15
    for (i = 0; i < hs.length; i++) { if (hs[i].hp > 0 && hs[i].minyon === true) { minyonVar = true; break; } } // SRV15
    for (i = 0; i < hs.length; i++) { // SRV14
      g = hs[i];
      if (g.cikis > 0) { g.cikis = Math.max(0, g.cikis - dt); continue; } // SRV13
      if (g.isBoss) { bossMinyonAdim(d, g, dt, minyonVar); bossEvreAdim(d, g, dt); } // SRV15
      if (g.don > 0) { g.don -= dt; g.itme = null; continue; } // SRV14
      var hedef = hedefler(d);
      var enIyi = Infinity, hedefP = null;
      for (j = 0; j < hedef.length; j++) {
        var hp2 = hedef[j];
        var ddx = hp2.x - g.x, ddy = hp2.y - g.y;
        var dd = ddx * ddx + ddy * ddy;
        if (dd < enIyi) { enIyi = dd; hedefP = hp2; }
      }
      var tx, ty, hedefVar;
      if (hedefP) {
        tx = hedefP.x; ty = hedefP.y; hedefVar = true;
      } else {
        if (!(g.gezBitis > d.sure)) {
          g.gezAci = d.r.sonraki() * 2 * Math.PI;
          g.gezBitis = d.sure + s.gezinmeAlt + d.r.sonraki() * s.gezinmeAralik;
        }
        tx = g.x + Math.cos(g.gezAci) * 200;
        ty = g.y + Math.sin(g.gezAci) * 200;
        hedefVar = false;
      }
      var kp = kasirgaSahibi(d, g); // SRV14
      if (kp) { kasirgaAdim(d, g, kp, dt); g.itme = null; continue; } // SRV14
      if (g.yorunge) g.yorunge = null; // SRV14: hiçbir kasırga tutmuyor, kovalamaya döner
      var itmeAktif = g.itme ? itmeAdim(d, g, dt) : false; // SRV13
      var gHiz = g.hiz; // SRV13
      if (itmeAktif && g.itme.t < s.itmeSersem) gHiz = 0; // SRV13
      if (g.yumusak > 0) { g.yumusak -= dt; gHiz = gHiz * s.yolYumusakCarpan; } // SRV13
      gHiz = gHiz * totemCarpan(d, g); // SRV14
      if (g.isBoss && g.bs && bsKarar(d, g, hedefP, dt)) gHiz = 0; // SRV15
      hy.hareket(g.isBoss ? d.yolB : d.yol, g, tx, ty, hedefVar, gHiz, dt, d.sure, itmeAktif); // SRV15
      for (j = 0; j < ps.length; j++) {
        p = ps[j];
        if (p.olu || p.seyirci || p.gorunmez || p.hasarsiz || (p.dokunulmaz > 0)) continue;
        var tdx = g.x - p.x, tdy = g.y - p.y;
        var tr = g.r + p.r;
        if (tdx * tdx + tdy * tdy < tr * tr) {
          oyuncuVur(d, p, g.id); // SRV16
        }
      }
      if (g.isBoss && hedefP) bossAtis(d, g, hedefP); // SRV15
      if (g.atici && hedefP && g.atisSonraki <= d.sure) { // SRV10
        var dxf = hedefP.x - g.x, dyf = hedefP.y - g.y; // SRV10
        var df = Math.sqrt(dxf * dxf + dyf * dyf) || 1; // SRV10
        var ekranda = Math.abs(dxf) < hedefP.gorusW / 2 + s.atisEkranPay && Math.abs(dyf) < hedefP.gorusH / 2 + s.atisEkranPay; // SRV10
        if (ekranda && df < s.atisMenzil) { // SRV10
          var atTur = g.atisTur || 0; // SRV12
          if (atTur === 0) { // SRV12
            var yeniId = 0; // SRV10
            if (d.dmermiler.length < s.dmermiTavan) yeniId = kimlikAl(d); // SRV10
            if (yeniId !== 0) { // SRV10
              var aciF = Math.atan2(dyf, dxf) / (2 * Math.PI); // SRV10
              aciF = aciF - Math.floor(aciF); // SRV10
              var aci = Math.round(aciF * 65536) & 0xffff; // SRV10
              var aa = aci / 65536 * 2 * Math.PI; // SRV10
              var dm = { id: yeniId, tur: 0, sahip: g.id, x: g.x, y: g.y, vx: Math.cos(aa) * s.dmermiHiz, vy: Math.sin(aa) * s.dmermiHiz, aci: aci, hiz: s.dmermiHiz, omur: s.dmermiOmur }; // SRV10
              d.dmermiler.push(dm); // SRV10
              d.dmermiYeni.push(dm); // SRV10
            } // SRV10
            g.atisSonraki = d.sure + s.atisAralik; // SRV10
          } else { // SRV12
            var oldu = dmAt(d, g, hedefP, atTur, dxf, dyf, df); // SRV12
            g.atisSonraki = d.sure + (oldu ? s.atisAralik : s.atisDoluBekle); // SRV12
          } // SRV12
        } else { // SRV10
          g.atisSonraki = d.sure + s.atisBekle; // SRV10
        } // SRV10
      } // SRV10
      if (!g.atici && g.dinamitci && hedefP) dmDinamitBirak(d, g, hedefP); // SRV12
    }

    yolKurtar(d, dt); // SRV-KOK
    bsAdim(d, dt); // SRV15
    bsIsabet(d, dt); // SRV15
    var dms = d.dmermiler; // SRV10
    for (i = dms.length - 1; i >= 0; i--) { // SRV10
      var dm2 = dms[i]; // SRV10
      if (dm2.tur > 1) { if (dmAdimTur(d, dm2, dt)) dms.splice(i, 1); continue; } // SRV15
      var dn = Math.ceil(dm2.hiz * dt / 8); // SRV10
      if (dn < 1) dn = 1; // SRV10
      var dax = dm2.vx * dt / dn; // SRV10
      var day = dm2.vy * dt / dn; // SRV10
      var dsil = false; // SRV10
      for (var dk = 0; dk < dn; dk++) { // SRV10
        dm2.x += dax; // SRV10
        dm2.y += day; // SRV10
        if (izgaraDolu(d.izgara, dm2.x, dm2.y, 4)) { dsil = true; break; } // SRV10
      } // SRV10
      if (dsil) { dms.splice(i, 1); continue; } // SRV10
      dm2.omur -= dt; // SRV10
      if (dm2.omur <= 0) { dms.splice(i, 1); continue; } // SRV10
      var dvurulan = false; // SRV10
      for (j = 0; j < ps.length; j++) { // SRV10
        p = ps[j]; // SRV10
        if (p.olu || p.seyirci || p.gorunmez || p.hasarsiz || (p.dokunulmaz > 0)) continue; // SRV10
        var dmx = dm2.x - p.x, dmy = dm2.y - p.y; // SRV10
        var dmr = p.r + s.dmermiVurusPay; // SRV10
        if (dmx * dmx + dmy * dmy < dmr * dmr) { // SRV10
          oyuncuVur(d, p, dm2.id); // SRV16
          dms.splice(i, 1); // SRV10
          dvurulan = true; // SRV10
          break; // SRV10
        } // SRV10
      } // SRV10
      if (dvurulan) continue; // SRV10
    } // SRV10

    d.dmYenileSayac -= dt; // SRV12
    var dyenile = d.dmYenileSayac <= 0; // SRV12
    if (dyenile) d.dmYenileSayac = s.dmermiYenile; // SRV12
    for (i = 0; i < d.dmermiler.length; i++) { // SRV12
      var dm3 = d.dmermiler[i]; // SRV12
      if ((dm3.tur === 3 || dm3.tur === 4) && (dyenile || dm3.yeniden) && d.dmermiYeni.indexOf(dm3) < 0) d.dmermiYeni.push(dm3); // SRV12
      if (dm3.tur === 4) dm3.yeniden = false; // SRV12
    } // SRV12

    var ms = d.mermiler;
    for (i = ms.length - 1; i >= 0; i--) {
      var b = ms[i];
      if (b.yeni) {
        b.yeni = false;
      } else {
        var hiz = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        var n = Math.ceil(hiz * dt / 8);
        if (n < 1) n = 1;
        var adimX = b.vx * dt / n;
        var adimY = b.vy * dt / n;
        var adimL = hiz * dt / n; // SRV-KOK
        var sil = false;
        for (var k = 0; k < n; k++) {
          b.x += adimX;
          b.y += adimY;
          b.yol = (b.yol || 0) + adimL; // SRV-KOK
          if (b.yol >= MERMI_DUVAR_MUAF && izgaraDolu(d.izgara, b.x, b.y, 4)) { sil = true; break; } // SRV-KOK
          var vurulan = -1;
          for (var hi = hs.length - 1; hi >= 0; hi--) {
            var gg = hs[hi];
            if (gg.cikis > 0) continue; // SRV13
            var vx = b.x - gg.x, vy = b.y - gg.y;
            var vr = gg.r + s.mermiVurusPay;
            if (vx * vx + vy * vy < vr * vr) { vurulan = hi; break; }
          }
          if (vurulan >= 0) {
            var gv = hs[vurulan];
            if (bossKalkanKarar(gv, b.x, b.y)) { sil = true; break; } // SRV15
            gv.hp -= bossHasarSinirla(d, gv, b.hasar, true); // SRV15
            sil = true;
            if (gv.hp <= 0) {
              bossOlum(d, gv); // SRV15
              olay(d, 1, gv.id, b.sahip);
              hs.splice(vurulan, 1);
            } else {
              olay(d, 5, gv.id, b.sahip);
            }
            break;
          }
        }
        if (sil) { ms.splice(i, 1); continue; }
      }
      b.omur -= dt;
      if (b.omur <= 0) { ms.splice(i, 1); continue; }
      if (b.yeni === false && i < ms.length && ms[i] === b) {
        if ((b.yol || 0) >= MERMI_DUVAR_MUAF && izgaraDolu(d.izgara, b.x, b.y, 4)) { ms.splice(i, 1); continue; } // SRV-KOK
        var v2 = -1;
        for (var hj = hs.length - 1; hj >= 0; hj--) {
          var g2 = hs[hj];
          if (g2.cikis > 0) continue; // SRV15
          var wx = b.x - g2.x, wy = b.y - g2.y;
          var wr = g2.r + s.mermiVurusPay;
          if (wx * wx + wy * wy < wr * wr) { v2 = hj; break; }
        }
        if (v2 >= 0) {
          var g3 = hs[v2];
          if (bossKalkanKarar(g3, b.x, b.y)) { ms.splice(i, 1); continue; } // SRV15
          g3.hp -= bossHasarSinirla(d, g3, b.hasar, true); // SRV15
          ms.splice(i, 1);
          if (g3.hp <= 0) {
            bossOlum(d, g3); // SRV15
            olay(d, 1, g3.id, b.sahip);
            hs.splice(v2, 1);
          } else {
            olay(d, 5, g3.id, b.sahip);
          }
          continue;
        }
      }
    }
  }

  // Ağ anlık görüntüsü için varlık listesi (kimlik sırasına göre değil, dizi sırasıyla: oyuncu, hayalet, mermi)
  function varliklar(d) {
    var r = [], i, p, g, b, f;
    for (i = 0; i < d.oyuncular.length; i++) {
      p = d.oyuncular[i];
      f = (p.olu ? 1 : 0) | ((d.tick - p.atesTick) <= 3 ? 2 : 0) | (p.dokunulmaz > 0 ? 4 : 0);
      r.push({ kimlik: p.id, tur: 1, bayrak: f, x: p.x, y: p.y, can: p.hp });
    }
    for (i = 0; i < d.hayaletler.length; i++) { g = d.hayaletler[i]; r.push({ kimlik: g.id, tur: 2, bayrak: (g.atici ? 2 : 0) | ((g.bolge & 7) << 2) | (g.cikis > 0 ? 32 : 0) | (g.don > 0 ? 64 : 0) | (g.isBoss ? 1 : 0) | (g.minyon ? 128 : 0), x: g.x, y: g.y, can: Math.ceil(g.hp) }); } // SRV15
    if (!d.oyun) for (i = 0; i < d.mermiler.length; i++) { b = d.mermiler[i]; r.push({ kimlik: b.id, tur: 3, bayrak: 0, x: b.x, y: b.y, can: 0 }); } // OYUN kipinde mermi ağa yazılmaz (istemci kendi mermisini tahmin eder)
    return r;
  }

  // ---- DURUM SAĞLAMA TOPLAMI (belirlenimlilik sınaması) --------------------------------------------------------------
  // Float64 bitleri üzerinden FNV-1a ×2 (farklı tohumlar): bir bit bile sapsa değişir. Çıktı 16 onaltılık hane.
  var _tb = new DataView(new ArrayBuffer(8));
  function ozet(d) {
    var h1 = 0x811c9dc5, h2 = 0x01000193 ^ 0x9e3779b9;
    function bayt(b) { h1 = Math.imul(h1 ^ b, 16777619); h2 = Math.imul(h2 + b + 1, 2246822519) ^ (h2 >>> 13); }
    function u32(v) { v = v >>> 0; bayt(v & 255); bayt((v >>> 8) & 255); bayt((v >>> 16) & 255); bayt(v >>> 24); }
    function f64(v) { _tb.setFloat64(0, v); u32(_tb.getUint32(0)); u32(_tb.getUint32(4)); }
    var i;
    u32(d.tick); u32(d.r.yaz()); u32(d.sonKimlik); f64(d.sure); f64(d.dogumSayac);
    u32(d.oyuncular.length);
    for (i = 0; i < d.oyuncular.length; i++) { var p = d.oyuncular[i]; u32(p.id); f64(p.x); f64(p.y); u32(p.hp); u32(p.olu ? 1 : 0); f64(p.dokunulmaz); f64(p.atesBekleme); f64(p.canlanma); u32(p.aci); if (p.canBildi) { u32(p.maxHp); u32(p.yikik ? 1 : 0); f64(p.olumSayac); } if (p.cek) f64(p.cek.kalan); } // SRV16
    u32(d.hayaletler.length);
    for (i = 0; i < d.hayaletler.length; i++) { var g = d.hayaletler[i]; u32(g.id); f64(g.x); f64(g.y); f64(g.hp); f64(g.hiz); if (d.yolc) { u32(g.bolge || 0); f64(g.cikis || 0); } if (g.isBoss) { f64(g.kalkan); f64(g.minyonSayac); u32(g.minyonDurum); } } // SRV15
    if (d.yolc) { for (i = 0; i < d.yolDogan.length; i++) u32(d.yolDogan[i]); } // SRV13
    if (d.bs.length > 0) { for (i = 0; i < d.bs.length; i++) { u32(d.bs[i].id); u32(d.bs[i].k); f64(d.bs[i].t); } } // SRV15
    for (i = 0; i < d.hayaletler.length; i++) { var _g = d.hayaletler[i]; if (_g.don > 0) f64(_g.don); if (_g.yorunge) { u32(_g.yorunge.p); f64(_g.yorunge.a); f64(_g.yorunge.r); f64(_g.yorunge.hedefR); } } // SRV14: yalnız doluysa
    var _tk = []; // SRV14
    for (var _k in d.totemler) if (Object.prototype.hasOwnProperty.call(d.totemler, _k)) _tk.push(_k); // SRV14
    _tk.sort(); // SRV14
    if (_tk.length) u32(_tk.length); // SRV14
    for (i = 0; i < _tk.length; i++) { var _t = d.totemler[_tk[i]]; u32(parseInt(_tk[i], 10)); f64(_t.x); f64(_t.y); f64(_t.aura); f64(_t.kalan); } // SRV14
    u32(d.mermiler.length);
    for (i = 0; i < d.mermiler.length; i++) { var b = d.mermiler[i]; u32(b.id); f64(b.x); f64(b.y); f64(b.omur); u32(b.sahip); }
    u32(d.dmermiler.length); // SRV10
    for (i = 0; i < d.dmermiler.length; i++) { var dm = d.dmermiler[i]; u32(dm.id); f64(dm.x); f64(dm.y); f64(dm.omur); u32(dm.tur || 0); f64(dm.vx); f64(dm.vy); } // SRV12
    return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
  }

  function itmeUygula(d, cx, cy, r, tur, anaKimlik) { // SRV13
    var s = d.s, gs = d.hayaletler, i, g, dx, dy, u, yol, kat, ac, v0, it; // SRV13
    var roket = tur === 2, balon = tur === 3; // SRV13
    for (i = 0; i < gs.length; i++) { // SRV13
      g = gs[i]; // SRV13
      if (tur === 3 && g.isBoss) continue; // SRV15
      dx = g.x - cx; dy = g.y - cy; u = Math.sqrt(dx * dx + dy * dy); // SRV13
      if (roket && g.id === anaKimlik) { // SRV13
        yol = s.roketItmeAna; // SRV13
      } else if (u < r) { // SRV13
        if (roket) yol = Math.min(s.roketItmeCevre, 20 + 90 * (1 - u / r)); // SRV13
        else if (balon) yol = s.balonItmeUc + s.balonItmeFark * (1 - u / r); // SRV13
        else yol = s.bombaItmeUc + s.bombaItmeFark * (1 - u / r); // SRV13
      } else { // SRV13
        continue; // SRV13
      } // SRV13
      if (g.hp <= 0 || g.cikis > 0 || g.don > 0 || g.yorunge) continue; // SRV13
      ac = u < 1 ? d.r.sonraki() * 2 * Math.PI : Math.atan2(dy, dx); // SRV13
      kat = g.isBoss ? s.itmeKatBoss : (g.r <= 16 ? s.itmeKatKucuk : 1); // SRV13
      v0 = yol * kat * s.itmeSonum; // SRV13
      it = g.itme || (g.itme = { vx: 0, vy: 0, t: 0 }); // SRV13
      it.vx = Math.cos(ac) * v0; it.vy = Math.sin(ac) * v0; it.t = 0; // SRV13
    } // SRV13
  } // SRV13
  function itmeAdim(d, g, dt) { // SRV13
    var it = g.itme; // SRV13
    if (!it) return false; // SRV13
    it.t += dt; // SRV13
    var e = Math.exp(-d.s.itmeSonum * dt), k = (1 - e) / d.s.itmeSonum; // SRV13
    var dx = it.vx * k, dy = it.vy * k; // SRV13
    var n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / d.s.itmeAltAdim)); // SRV13
    var i, nx, ny; // SRV13
    for (i = 0; i < n; i++) { // SRV13
      if (dx !== 0) { // SRV13
        nx = g.x + dx / n; // SRV13
        if (!(d.izgara && izgaraDolu(d.izgara, nx, g.y, 1))) g.x = nx; else { it.vx = 0; dx = 0; } // SRV13
      } // SRV13
      if (dy !== 0) { // SRV13
        ny = g.y + dy / n; // SRV13
        if (!(d.izgara && izgaraDolu(d.izgara, g.x, ny, 1))) g.y = ny; else { it.vy = 0; dy = 0; } // SRV13
      } // SRV13
    } // SRV13
    it.vx *= e; it.vy *= e; // SRV13
    if (it.t < d.s.itmeSure && Math.sqrt(it.vx * it.vx + it.vy * it.vy) >= d.s.itmeBitisHiz) return true; // SRV13
    g.itme = null; // SRV13
    return false; // SRV13
  } // SRV13
  function yolculukAyarla(d, y) { // SRV13
    if (d.yolc && d.yolc.kurulum === y.kurulum) return false; // SRV13
    var kopya = {}, k; // SRV13
    for (k in y) kopya[k] = y[k]; // SRV13
    d.yolc = kopya; // SRV13
    for (k = 0; k < 8; k++) d.yolDogan[k] = 0; // SRV13
    d.yolAktif = 1; // SRV13
    d.yolBoss = false; // SRV13
    d.yolKopru = 0; // SRV13
    d.yolDis = 0; // SRV13
    d.yolSonYuva = -1; // SRV13
    d.yolKirli = true; // SRV13
    d.hayaletler.length = 0; // SRV13
    return true; // SRV13
  } // SRV13
  function yolDurumAyarla(d, aktif, bayrak, kopru, dis) { // SRV13
    var degisti = false; // SRV13
    var a = aktif | 0; // SRV13
    if (a < 1) a = 1; // SRV13
    if (a > 7) a = 7; // SRV13
    if (d.yolAktif !== a) { d.yolAktif = a; degisti = true; } // SRV13
    if (d.yolBoss !== !!bayrak) { d.yolBoss = !!bayrak; degisti = true; } // SRV13
    if (d.yolKopru !== (kopru | 0)) { d.yolKopru = kopru | 0; degisti = true; } // SRV13
    if (d.yolDis !== (dis | 0)) { d.yolDis = dis | 0; degisti = true; } // SRV13
    return degisti; // SRV13
  } // SRV13
  function yolSayac(d) { // SRV13
    var dogan = [0,0,0,0,0,0,0], canli = [0,0,0,0,0,0,0]; // SRV13
    var i, g, b; // SRV13
    for (i = 1; i < 8; i++) dogan[i - 1] = d.yolDogan[i] | 0; // SRV13
    for (i = 0; i < d.hayaletler.length; i++) { // SRV13
      g = d.hayaletler[i]; // SRV13
      b = g.bolge | 0; // SRV13
      if (b >= 1 && b <= 7 && g.hp > 0) canli[b - 1]++; // SRV13
    } // SRV13
    return { dogan: dogan, canli: canli }; // SRV13
  } // SRV13
  function yolBolgeBul(d, x, py) { // SRV13
    var y = d.yolc; // SRV13
    if (!y || !y.bolgeler) return 0; // SRV13
    if (y.sinirlar && py !== undefined) { // EGK1: eğik bölme
      var t = Math.max(0, Math.min(127.999, py / d.s.dunyaH * 128)), j = Math.floor(t);
      for (var k = 0; k < 6; k++) if (x < y.sinirlar[k][j] + (y.sinirlar[k][j + 1] - y.sinirlar[k][j]) * (t - j)) return k + 1;
      return 7;
    }
    for (var i = 0; i < y.bolgeler.length && i < 7; i++) { // SRV13
      var b = y.bolgeler[i]; // SRV13
      if (x >= b.zx0 && x < b.zx1) return i + 1; // SRV13: bölge sınırı (zx), doğum aralığı (dx) değil
    } // SRV13
    return 0; // SRV13
  } // SRV13
  function yolYuvaSec(d, z, oyuncular) { // SRV13
    var y = d.yolc; // SRV13
    if (!y || !y.yuvalar) return null; // SRV13
    var s = d.s; // SRV13
    var uygun = [], enUzak = null, enUzakD = -1; // SRV13
    var i, j, yv, agiz, dd, enYakin; // SRV13
    for (i = 0; i < y.yuvalar.length; i++) { // SRV13
      yv = y.yuvalar[i]; // SRV13
      if (yv.bolge !== z || yv.ulasilir === false) continue; // SRV13
      agiz = { x: yv.x, y: yv.y + (yv.r || 32) + s.yolYuvaAgizPay }; // SRV13
      enYakin = Infinity; // SRV13
      for (j = 0; j < oyuncular.length; j++) { // SRV13
        dd = Math.sqrt((agiz.x - oyuncular[j].x) * (agiz.x - oyuncular[j].x) + (agiz.y - oyuncular[j].y) * (agiz.y - oyuncular[j].y)); // SRV13
        if (dd < enYakin) enYakin = dd; // SRV13
      } // SRV13
      if (enYakin >= s.yolYuvaUzaklik) uygun.push(yv); // SRV13
      if (enYakin > enUzakD) { enUzakD = enYakin; enUzak = yv; } // SRV13
    } // SRV13
    var secilebilir = uygun; // SRV13
    if (uygun.length > 1) { // SRV13
      secilebilir = []; // SRV13
      for (i = 0; i < uygun.length; i++) if (uygun[i] !== d.yolSonYuva) secilebilir.push(uygun[i]); // SRV13
    } // SRV13
    if (secilebilir.length) return secilebilir[Math.floor(d.r.sonraki() * secilebilir.length)]; // SRV13
    return enUzak; // SRV13
  } // SRV13
  function yolHayaletKur(d, z, x, y, cikis) { // SRV13
    var s = d.s; // SRV13
    var hizTaban; // SRV13
    if (s.bolum === 1) hizTaban = s.yolErkenHiz1; // SRV13: erken hız tablosu BÖLÜME göre (game.js spawnGhost Y2D)
    else if (s.bolum === 2) hizTaban = s.yolErkenHiz2; // SRV13
    else if (s.bolum === 3) hizTaban = s.yolErkenHiz3; // SRV13
    else if (s.bolum === 4) hizTaban = s.yolErkenHiz4; // SRV13
    else hizTaban = Math.min(s.hayaletHizTavan, s.hayaletHizTaban + s.bolum * s.hayaletHizBolum); // SRV13
    var speed = hizTaban + d.r.sonraki() * s.hayaletHizRastgele; // SRV13
    var atesSans = (s.bolum >= 5 ? s.yolAtesBolum5 : 0) + s.yolAtesBolgeArti * (z - 1); // SRV13
    if (s.bolum <= 2) atesSans = 0; // SRV13
    var atici = atesSans > 0 && d.r.sonraki() < atesSans; // SRV13
    var hp = d.hayaletCan; // SRV13
    var maxHp = d.hayaletCan; // SRV13
    var atisSonraki = 0; // SRV13
    if (atici) { // SRV13
      speed = speed * s.aticiHizCarpan; // SRV13
      hp = Math.max(s.aticiCanEnAz, d.hayaletCan); // SRV13
      maxHp = hp; // SRV13
      atisSonraki = d.sure + s.atisIlkAlt + d.r.sonraki() * s.atisIlkAralik; // SRV13
    } // SRV13
    hp += Math.floor((z - 1) / s.yolCanBolgeBol); // SRV13
    maxHp = hp; // SRV13
    speed = speed * (1 + s.yolHizBolgeArti * (z - 1)); // SRV13
    var id = kimlikAl(d); // SRV13
    if (!id) return; // SRV13
    var atisTur = atici ? atisTurSec(s, id, z) : 0; // SRV13
    var dinamitci = !atici && dinamitciMi(s, id, z); // SRV13
    var dinBekle = dinamitci ? d.sure + s.dinIlkAlt + (atisHash(id, s.bolum, 3) % s.dinIlkAralikMs) / 1000 : 0; // SRV13
    d.hayaletler.push({ // SRV13
      id: id, x: x, y: y, r: s.hayaletYaricap, // SRV13
      hp: hp, maxHp: maxHp, // SRV13
      hiz: speed, gezAci: 0, gezBitis: 0, // SRV13
      atici: atici, atisSonraki: atisSonraki, // SRV13
      atisTur: atisTur, dinamitci: dinamitci, dinBekle: dinBekle, dinId: 0, // SRV13
      bolge: z, cikis: cikis, yumusak: s.yolYumusakSure // SRV13
    }); // SRV13
  } // SRV13
  // KIS1 (22 Ara 2026, kullanıcı: "kişi başına %20-25 artsın"): odadaki her ek oyuncu için çarpan; tek kişide 1
  function kisiCarpan(d) {
    return 1 + d.s.kisiArtis * Math.max(0, Math.min(6, d.oyuncular.length) - 1);
  }
  function yolDogOyun(d, dt) { // SRV13
    if (!d.yolKip || !d.yolc || !d.dogumAcik) return; // SRV13
    var s = d.s; // SRV13
    var y = d.yolc; // SRV13
    var bolum = s.bolum; // SRV13
    var aralik = Math.max(s.yolDogumAralikTaban, s.yolDogumAralikBaz - bolum * s.yolDogumAralikAzalma); // SRV13
    var tavan = Math.min(s.yolEnFazlaTavan, s.yolEnFazlaBaz + bolum); // SRV13
    var kisiK = kisiCarpan(d); // KIS1: tavan ve doğum hızı odadaki kişiyle artar; bölge kotasını kurucu ölçekleyip yollar
    if (kisiK > 1) { tavan = Math.max(tavan, Math.min(s.yolEnFazlaKisiTavan, Math.round(tavan * kisiK))); aralik /= kisiK; }
    var toplam = d.hayaletler.length + d.yolDis; // SRV13
    var z = d.yolAktif; // SRV13
    var i, j, g, p, b; // SRV13
    if (z >= 7) { // SRV13
      if (!d.yolBoss) return; // SRV13
      d.dogumSayac -= dt; // SRV13
      if (d.dogumSayac <= 0 && toplam < Math.floor(tavan / 2)) { // SRV13
        var ar = y.bolgeler[6]; // SRV13
        var ax = ar.dx0 + d.r.sonraki() * (ar.dx1 - ar.dx0); // SRV13
        var ay = s.dogumKenar + d.r.sonraki() * (s.dunyaH - s.dogumKenar * 2); // SRV13
        if (ar.kota > 0) ay = Math.max(s.dogumKenar, Math.min(s.dunyaH - s.dogumKenar, ar.kota - 450 + d.r.sonraki() * 900)); // ULK1: arenanın çevresinde kal
        var bs = hy.bosYer(d.yol, ax, ay, 24, d.r); // SRV13
        yolHayaletKur(d, 7, bs.x, bs.y, 0); // SRV13
        d.dogumSayac = aralik; // SRV13
      } // SRV13
      return; // SRV13
    } // SRV13
    if (z < 1 || z > 6) return; // SRV13
    var zone = y.bolgeler[z - 1]; // SRV13
    if (!zone) return; // SRV13
    var konumlar = hedefler(d); // SRV13
    var basla = false; // SRV13
    for (i = 0; i < konumlar.length; i++) { // SRV13
      p = konumlar[i]; // SRV13
      if (yolBolgeBul(d, p.x, p.y) === z) { basla = true; break; } // SRV13
      if (z === 1) { if (p.x >= zone.zx0 - s.yolBaslaUzaklik) { basla = true; break; } } // SRV13
      else if ((d.yolKopru & (1 << (z - 2))) !== 0) { // SRV13
        var uzak = Math.max(zone.zx0 - p.x, p.x - zone.zx1, 0); // SRV13
        if (y.sinirlar) uzak = yolBolgeBul(d, p.x + 200, p.y) >= z || yolBolgeBul(d, p.x, p.y + 200) >= z || yolBolgeBul(d, p.x, p.y - 200) >= z ? 0 : 1e9; // EGK1
        if (uzak <= s.yolBaslaUzaklik) { basla = true; break; } // SRV13
      } // SRV13
    } // SRV13
    if (!basla) return; // SRV13
    var geride = false; // SRV13
    for (i = 0; i < konumlar.length; i++) { // SRV13
      b = yolBolgeBul(d, konumlar[i].x, konumlar[i].y); // SRV13
      if (b >= 1 && b < z) { geride = true; break; } // SRV13
    } // SRV13
    if (geride) { // SRV13
      var uygunVar = false; // SRV13
      if (y.yuvalar) { // SRV13
        for (i = 0; i < y.yuvalar.length; i++) { // SRV13
          var yv = y.yuvalar[i]; // SRV13
          if (yv.bolge !== z || yv.ulasilir === false) continue; // SRV13
          var agizX = yv.x, agizY = yv.y + (yv.r || 32) + s.yolYuvaAgizPay; // SRV13
          var hepsiUzak = true; // SRV13
          for (j = 0; j < konumlar.length; j++) { // SRV13
            var ddx = agizX - konumlar[j].x, ddy = agizY - konumlar[j].y; // SRV13
            if (Math.sqrt(ddx * ddx + ddy * ddy) < s.yolYuvaUzaklik) { hepsiUzak = false; break; } // SRV13
          } // SRV13
          if (hepsiUzak) { uygunVar = true; break; } // SRV13
        } // SRV13
      } // SRV13
      if (!uygunVar) return; // SRV13
    } // SRV13
    d.dogumSayac -= dt; // SRV13
    if (d.dogumSayac > 0) return; // SRV13
    if (toplam >= tavan) return; // SRV13
    var kota = zone.kota | 0; // SRV13: bölge kaydındaki kota
    if ((d.yolDogan[z] | 0) >= kota) return; // SRV13
    var sec = yolYuvaSec(d, z, konumlar); // SRV13
    var x = 0, yy = 0, cikis = 0; // SRV13
    if (sec) { // SRV13
      d.yolSonYuva = sec; // SRV13
      var r = sec.r || 32; // SRV13
      var aci = Math.PI / 2 + (d.r.sonraki() - 0.5) * 2.2; // SRV13
      var R = r + 16 + d.r.sonraki() * 12; // SRV13
      var bs2 = hy.bosYer(d.yol, sec.x + Math.cos(aci) * R, sec.y + Math.sin(aci) * R, 24, d.r); // SRV13
      x = bs2.x; yy = bs2.y; // SRV13
      cikis = s.yolCikisSure; // SRV13
    } else { // SRV13
      var kirp = Math.min(s.yolKenarKirpTavan, Math.max(1, (zone.dx1 - zone.dx0) * s.yolKenarKirpOran)); // SRV13
      var enIyi = -1, ax2, ay2, dd2, deneme; // SRV13: game.js spawnGhost gibi oyunculara en uzak deneme (en çok dogumDeneme)
      for (deneme = 0; deneme < s.dogumDeneme; deneme++) { // SRV13
        ax2 = d.r.sonraki() < 0.5 ? zone.dx0 + d.r.sonraki() * kirp : zone.dx1 - d.r.sonraki() * kirp; // SRV13
        ay2 = s.dogumKenar + d.r.sonraki() * (s.dunyaH - s.dogumKenar * 2); // SRV13
        if (y.sinirlar && yolBolgeBul(d, ax2, ay2) !== z) continue; // EGK1
        dd2 = uzaklikOyun(d, ax2, ay2); // SRV13
        if (dd2 > enIyi) { enIyi = dd2; x = ax2; yy = ay2; } // SRV13
        if (dd2 >= s.dogumUzaklik) break; // SRV13
      } // SRV13
      var bs3 = hy.bosYer(d.yol, x, yy, 24, d.r); // SRV13
      x = bs3.x; yy = bs3.y; // SRV13
      cikis = 0; // SRV13
    } // SRV13
    yolHayaletKur(d, z, x, yy, cikis); // SRV13
    d.yolDogan[z] = (d.yolDogan[z] | 0) + 1; // SRV13
    d.yolKirli = true; // SRV13
    d.dogumSayac = aralik; // SRV13
  } // SRV13
  // SRV-KOK: yolculukta uzak/ulaşılamaz kalan bölge hayaletini en yakın oyuncunun yakınına (kendi bölgesi içine) taşır
  function yolKurtar(d, dt) { // SRV-KOK
    if (!d.yolKip || !d.yolc || !d.izgara || !d.yol) return; // SRV-KOK
    var s = d.s, gs = d.hayaletler, hs = hedefler(d), i, j, g, p, z, zone, en, enP, dx, dy, dd, x0, x1, aci, R, ux, uy, x, y, bs, yk; // SRV-KOK
    if (!hs.length) return; // SRV-KOK: uygun oyuncu yok, dokunma
    yk = hy.SABIT.KENAR + KURT_PAY; // SRV-KOK
    for (i = 0; i < gs.length; i++) { // SRV-KOK
      g = gs[i]; // SRV-KOK
      if (g.isBoss || g.minyon || g.cikis > 0) continue; // SRV-KOK
      z = g.bolge | 0; // SRV-KOK
      if (z < 1 || z > 6) continue; // SRV-KOK
      en = Infinity; enP = null; // SRV-KOK
      for (j = 0; j < hs.length; j++) { // SRV-KOK
        p = hs[j]; // SRV-KOK
        dx = p.x - g.x; dy = p.y - g.y; dd = dx * dx + dy * dy; // SRV-KOK
        if (dd < en) { en = dd; enP = p; } // SRV-KOK
      } // SRV-KOK
      if (en > KURT_UZAK * KURT_UZAK || izgaraDolu(d.izgara, g.x, g.y, d.yol.maske)) g._kurtSay = (g._kurtSay || 0) + dt; // SRV-KOK
      else { g._kurtSay = 0; continue; } // SRV-KOK
      if (g._kurtSay < KURT_SURE - 1e-6) continue; // SRV-KOK
      zone = d.yolc.bolgeler ? d.yolc.bolgeler[z - 1] : null; // SRV-KOK
      if (!zone) continue; // SRV-KOK
      x0 = typeof zone.zx0 === 'number' ? zone.zx0 : zone.dx0; // SRV-KOK
      x1 = typeof zone.zx1 === 'number' ? zone.zx1 : zone.dx1; // SRV-KOK
      if (!(x1 > x0) || enP.x + KURT_YAKIN_UST < x0 || enP.x - KURT_YAKIN_UST > x1) continue; // SRV-KOK: bölgeye yakın uygun oyuncu yok
      aci = d.r.sonraki() * 2 * Math.PI; // SRV-KOK
      R = KURT_YAKIN_ALT + d.r.sonraki() * (KURT_YAKIN_UST - KURT_YAKIN_ALT); // SRV-KOK
      ux = Math.cos(aci) * R; uy = Math.sin(aci) * R; // SRV-KOK
      x = enP.x + ux; y = enP.y + uy; // SRV-KOK
      if (x < x0 + KURT_PAY || x > x1 - KURT_PAY) x = enP.x - ux; // SRV-KOK: yansıt (uzaklık aynı kalır)
      if (x < x0 + KURT_PAY) x = x0 + KURT_PAY; else if (x > x1 - KURT_PAY) x = x1 - KURT_PAY; // SRV-KOK
      if (y < yk || y > s.dunyaH - yk) y = enP.y - uy; // SRV-KOK
      if (d.yolc.sinirlar) { // EGK1: oyuncunun çevresinde aynı bölgede bir yön ara; yoksa sonraki denemeye bırak
        var tamamE = false;
        for (var de = 0; de < 12 && !tamamE; de++) { x = enP.x + Math.cos(aci + de * 0.5236) * R; y = enP.y + Math.sin(aci + de * 0.5236) * R; tamamE = y > yk && y < s.dunyaH - yk && yolBolgeBul(d, x, y) === z; }
        if (!tamamE) continue;
      }
      bs = hy.bosYer(d.yol, x, y, KURT_PAY, d.r); // SRV-KOK
      g.x = bs.x; g.y = bs.y; // SRV-KOK
      g.cikis = s.yolCikisSure; // SRV-KOK: görünür çıkış
      g._suzul = null; // SRV-KOK
      g._kurtSay = 0; // SRV-KOK
      d.yolKirli = true; // SRV-KOK
    } // SRV-KOK
  } // SRV-KOK
  function dondur(d, kimlik, sureSn) { // SRV14
    var s = d.s, gs = d.hayaletler, i, g, n = 0, sure; // SRV14
    if (!(sureSn > 0)) return 0; // SRV14
    sure = Math.min(sureSn, s.dondurEnUzun); // SRV14
    if (kimlik === 0) { // SRV14
      for (i = 0; i < gs.length; i++) { // SRV14
        g = gs[i]; // SRV14
        if (g.hp > 0) { g.don = Math.max(g.don || 0, sure); g.itme = null; n++; } // SRV14
      } // SRV14
    } else { // SRV14
      for (i = 0; i < gs.length; i++) { // SRV14
        g = gs[i]; // SRV14
        if (g.id === kimlik && g.hp > 0) { g.don = Math.max(g.don || 0, sure); g.itme = null; n++; } // SRV14
      } // SRV14
    } // SRV14
    return n; // SRV14
  }
  function totemAyarla(d, oyuncuId, x, y, aura, sureSn) { // SRV14
    if (!d.totemler) d.totemler = {}; // SRV14
    if (!(sureSn > 0)) { delete d.totemler[oyuncuId]; return; } // SRV14
    if (aura > 400) aura = 400; // SRV14
    d.totemler[oyuncuId] = { x: x, y: y, aura: aura, kalan: sureSn }; // SRV14
  }
  function kasirgaAdim(d, g, p, dt) { // SRV14
    var s = d.s, y = g.yorunge, nx, ny; // SRV14
    if (!y) { // SRV14
      y = g.yorunge = { p: p.id, a: Math.atan2(g.y - p.y, g.x - p.x), r: Math.sqrt((g.x - p.x) * (g.x - p.x) + (g.y - p.y) * (g.y - p.y)) || 1, // SRV14
        hedefR: s.kasirgaYorungeMin + d.r.sonraki() * (s.kasirgaYorungeMax - s.kasirgaYorungeMin) }; // SRV14
    } // SRV14
    y.a += s.kasirgaDonus * dt * (1 + Math.max(0, s.kasirgaR - y.r) / s.kasirgaR); // SRV14
    y.r += (y.hedefR - y.r) * Math.min(1, s.kasirgaCekim * dt); // SRV14
    nx = p.x + Math.cos(y.a) * y.r; ny = p.y + Math.sin(y.a) * y.r; // SRV14
    if (!(d.izgara && izgaraDolu(d.izgara, nx, ny, 1))) { g.x = nx; g.y = ny; } // SRV14
    else { y.a = Math.atan2(g.y - p.y, g.x - p.x); y.r = Math.sqrt((g.x - p.x) * (g.x - p.x) + (g.y - p.y) * (g.y - p.y)) || 1; } // SRV14
  }
  function totemCarpan(d, g) { // SRV14
    var t = d.totemler, k, o, dx, dy; // SRV14
    if (!t) return 1; // SRV14
    for (k in t) { // SRV14
      o = t[k]; // SRV14
      dx = g.x - o.x; dy = g.y - o.y; // SRV14
      if (dx * dx + dy * dy <= o.aura * o.aura) return 1 - d.s.totemYavasla; // SRV14
    } // SRV14
    return 1; // SRV14
  }
  function totemleriIlerlet(d, dt) { // SRV14
    var t = d.totemler, k, o; // SRV14
    if (!t) return; // SRV14
    for (k in t) { // SRV14
      o = t[k]; // SRV14
      o.kalan -= dt; // SRV14
      if (o.kalan <= 0) delete t[k]; // SRV14
    } // SRV14
  }
  function kasirgaSahibi(d, g) { // SRV14
    var s = d.s, ps = d.oyuncular, i, p, dx, dy; // SRV14
    if (g.isBoss) return null; // SRV14: boss kasırgaya yakalanmaz (oyundaki gibi)
    if (g.yorunge) { // SRV14
      for (i = 0; i < ps.length; i++) { // SRV14
        p = ps[i]; // SRV14
        if (p.id === g.yorunge.p && p.kasirga && !p.seyirci && !p.olu) return p; // SRV14
      } // SRV14
    } // SRV14
    for (i = 0; i < ps.length; i++) { // SRV14
      p = ps[i]; // SRV14
      if (!p.kasirga || p.seyirci || p.olu) continue; // SRV14: ölü oyuncunun kasırgası çalışmaz
      dx = g.x - p.x; dy = g.y - p.y; // SRV14
      if (dx * dx + dy * dy < s.kasirgaR * s.kasirgaR) return p; // SRV14
    } // SRV14
    return null; // SRV14
  }
  function bossCanHesapla(s, bolum, insan) { // SRV15
    var L = Math.max(1, Math.floor(bolum || 1)); // SRV15
    var taban; // SRV15
    if (L >= 30) { // SRV15
      taban = s.bossCanC5 + (L - 30) * s.bossCanSonrasi; // SRV15
    } else { // SRV15
      var B = [1, 5, 10, 20, 30]; // SRV15
      var C = [s.bossCanC1, s.bossCanC2, s.bossCanC3, s.bossCanC4, s.bossCanC5]; // SRV15
      var i; // SRV15
      taban = C[0]; // SRV15
      for (i = 1; i < B.length; i++) { // SRV15
        if (L <= B[i]) { // SRV15
          taban = C[i - 1] + (C[i] - C[i - 1]) * (L - B[i - 1]) / (B[i] - B[i - 1]); // SRV15
          break; // SRV15
        } // SRV15
      } // SRV15
    } // SRV15
    var n = Math.max(1, insan | 0 || 1); // SRV15
    return Math.max(1, Math.round(taban * (1 + s.bossOyuncuArtis * (n - 1)))); // SRV15
  } // SRV15
  function bossBul(d) { // SRV15
    var i; // SRV15
    for (i = 0; i < d.hayaletler.length; i++) { // SRV15
      var g = d.hayaletler[i]; // SRV15
      if (g.isBoss && g.hp > 0) return g; // SRV15
    } // SRV15
    return null; // SRV15
  } // SRV15
  function bossDurum(d) { // SRV15
    var g = bossBul(d); // SRV15
    var canli = 0, i; // SRV15
    for (i = 0; i < d.hayaletler.length; i++) { // SRV15
      if (d.hayaletler[i].hp > 0) canli++; // SRV15
    } // SRV15
    if (!g) return { kimlik: 0, can: 0, maxCan: 0, bayrak: d.bossYenildi ? 4 : 0, kalkan: 0, canli: canli }; // SRV15 (Claude: YENILDI boss yokken de)
    var bayrak = 0; // SRV15
    if (g.kalkan > 0) bayrak |= 1; // SRV15
    if (g.ofke) bayrak |= 2; // SRV15
    if (d.bossYenildi) bayrak |= 4; // SRV15
    return { // SRV15
      kimlik: g.id, can: Math.ceil(g.hp), maxCan: g.maxHp, // SRV15
      bayrak: bayrak, kalkan: Math.round(g.kalkan * 20), canli: canli // SRV15
    }; // SRV15
  } // SRV15
  function bossHasarSinirla(d, g, hasar, tavanUygula) { // SRV15
    if (!g.isBoss) return hasar; // SRV15
    if (tavanUygula && hasar > g.maxHp * d.s.bossTekVurus) hasar = g.maxHp * d.s.bossTekVurus; // SRV15
    if (g.kalkan > 0) hasar *= (1 - d.s.bossKalkanAzalt); // SRV15
    return hasar; // SRV15
  } // SRV15
  function bossOlum(d, g) { // SRV15
    if (!g.isBoss) return; // SRV15
    d.bossYenildi = true; // SRV15
    d.bossKirli = true; // SRV15
    d.bs.length = 0; // SRV15
    d.bsKirli = true; // SRV15
  } // SRV15
  function bossDog(d, bayrak, secim, insan) { // SRV15
    var s = d.s; // SRV15
    if (!d.oyun || !d.hayaletAcik || !d.izgara || !d.yol || !d.yolB) return false; // SRV15
    if (bossBul(d)) return false; // SRV15
    if (d.bossYenildi) return false; // SRV15
    var x = 0, y = 0, bs; // SRV15
    if (d.yolKip && d.yolc) { // SRV15
      x = d.yolc.bolgeler[6].zx1 - s.bossArenaPay; // SRV15
      y = s.dunyaH / 2; // SRV15
      var arK = d.yolc.bolgeler[6]; // ULK1: ülke haritasında arenanın kotası arenanın orta y'sini taşır (0 = harita ortası)
      if (arK.kota > 0) { y = arK.kota; x = arK.zx1 - Math.min(s.bossArenaPay, Math.max(90, arK.zx1 - arK.zx0 - 470)); } // ULK1
      bs = hy.bosYer(d.yolB, x, y, s.bossDogumYaricap, d.r, 10); // SRV15
      x = bs.x; y = bs.y; // SRV15
    } else { // SRV15
      var placed = false; // SRV15
      for (var deneme = 0; deneme < s.bossDogumDeneme; deneme++) { // SRV15
        var tx = s.bossDogumKenar + d.r.sonraki() * (s.dunyaW - s.bossDogumKenar * 2); // SRV15
        var ty = s.bossDogumKenar + d.r.sonraki() * (s.dunyaH - s.bossDogumKenar * 2); // SRV15
        if (uzaklikOyun(d, tx, ty) < s.bossDogumUzaklik) continue; // SRV15
        if (izgaraDolu(d.izgara, tx, ty, 10)) continue; // SRV15
        x = tx; y = ty; placed = true; break; // SRV15
      } // SRV15
      if (!placed) { // SRV15
        bs = hy.bosYer(d.yolB, s.dunyaW / 2, 200, s.bossDogumYaricap, d.r, 10); // SRV15
        x = bs.x; y = bs.y; // SRV15
      } // SRV15
    } // SRV15
    var hp = bossCanHesapla(s, s.bolum, insan); // SRV15
    var hiz = Math.min(s.bossHizTavan, s.bossHizTaban + s.bolum * s.bossHizBolum); // SRV15
    var atisAralik = Math.max(s.bossAtisEnAz, s.bossAtisBaz - (s.bolum - 1) * s.bossAtisAzalma) * bossSeyrekKat(s); // SRV15, BSY1
    var buyuk = (bayrak & 1) !== 0; // SRV15
    var id = kimlikAl(d); // SRV15
    if (!id) return false; // SRV15
    var g = { // SRV15
      id: id, x: x, y: y, r: s.bossYaricap, // SRV15
      hp: hp, maxHp: hp, // SRV15
      hiz: hiz, gezAci: 0, gezBitis: 0, // SRV15
      atici: false, atisSonraki: d.sure + s.bossIlkAtis, // SRV15
      atisTur: 0, dinamitci: false, dinBekle: 0, dinId: 0, // SRV15
      isBoss: true, atisAralik: atisAralik, // SRV15
      minyonDurum: 0, minyonSayac: s.minyonIlkBekle, // SRV15
      ev1: false, ev2: false, kalkan: 0, ofke: false, // SRV15
      buyuk: buyuk, secim: secim, // SRV15
      bolge: d.yolKip ? 7 : 0, cikis: 0, yumusak: 0, // SRV15
      bs: null, bk: 0, bkT: 0, bkTel: 0, bka: 0 // SRV15
    }; // SRV15
    d.hayaletler.push(g); // SRV15
    bsKur(d, g); // SRV15
    d.bossKirli = true; // SRV15
    return true; // SRV15
  }
  function minyonDog(d, boss) { // SRV15
    var s = d.s; // SRV15
    var aci = d.r.sonraki() * 2 * Math.PI; // SRV15
    var uzak = s.minyonUzakAlt + d.r.sonraki() * s.minyonUzakAralik; // SRV15
    var x = boss.x + Math.cos(aci) * uzak; // SRV15
    var y = boss.y + Math.sin(aci) * uzak; // SRV15
    x = Math.max(s.minyonKenar, Math.min(s.dunyaW - s.minyonKenar, x)); // SRV15
    y = Math.max(s.minyonKenar, Math.min(s.dunyaH - s.minyonKenar, y)); // SRV15
    var bs = hy.bosYer(d.yol, x, y, s.minyonBosYer, d.r, 3); // SRV15
    x = bs.x; y = bs.y; // SRV15
    var hiz = (d.yolKip && s.bolum <= 3) ? s.minyonYolErkenHiz : Math.min(s.minyonHizTavan, s.minyonHizTaban + s.bolum * s.minyonHizBolum); // SRV15
    var id = kimlikAl(d); // SRV15
    if (!id) return; // SRV15
    d.hayaletler.push({ // SRV15
      id: id, x: x, y: y, r: s.minyonYaricap, // SRV15
      hp: s.minyonCan, maxHp: s.minyonCan, // SRV15
      hiz: hiz, gezAci: 0, gezBitis: 0, // SRV15
      atici: false, atisSonraki: 0, // SRV15
      atisTur: 0, dinamitci: false, dinBekle: 0, dinId: 0, // SRV15
      minyon: true, bolge: boss.bolge, cikis: 0, yumusak: 0 // SRV15
    }); // SRV15
  }
  function bossEvreAdim(d, g, dt) { // SRV15
    var s = d.s; // SRV15 (Claude: s tanımsızdı)
    if (!g.isBoss) return; // SRV15
    if (g.kalkan > 0) { // SRV15
      g.kalkan -= dt; // SRV15
      if (g.kalkan < 0) g.kalkan = 0; // SRV15
      if (g.kalkan === 0) d.bossKirli = true; // SRV15
      return; // SRV15
    } // SRV15
    var oran = g.hp / g.maxHp; // SRV15
    var ac = false; // SRV15
    if (!g.ev1 && oran <= s.bossKalkanEsik1) { g.ev1 = true; ac = true; } // SRV15
    if (!g.ev2 && oran <= s.bossKalkanEsik2) { g.ev2 = true; ac = true; } // SRV15
    if (ac) { // SRV15
      g.kalkan = s.bossKalkanSn; // SRV15
      var n = Math.min(s.bossKalkanMinyonTavan, s.bossKalkanMinyon + Math.floor(s.bolum / 10)); // SRV15
      for (var i = 0; i < n; i++) minyonDog(d, g); // SRV15
      g.minyonDurum = 1; // SRV15
      g.minyonSayac = s.minyonBekle; // SRV15
      d.bossKirli = true; // SRV15
    } // SRV15
    if (!g.ofke && oran < s.bossOfkeEsik) { // SRV15
      g.hiz = Math.min(s.bossHizTavan * s.bossOfkeHiz, g.hiz * s.bossOfkeHiz); // SRV15
      g.atisAralik = Math.max(s.bossOfkeAtisEnAz, g.atisAralik * s.bossOfkeAtis); // SRV15
      g.ofke = true; // SRV15
      d.bossKirli = true; // SRV15
    } // SRV15
  } // SRV15
  function bossMinyonAdim(d, g, dt, minyonVar) { // SRV15
    var s = d.s; // SRV15 (Claude: s tanımsızdı)
    if (!g.isBoss) return; // SRV15
    if (g.minyonDurum === 1 && !minyonVar) { // SRV15
      g.minyonDurum = 0; // SRV15
      g.minyonSayac = s.minyonBekle; // SRV15
    } // SRV15
    if (g.minyonDurum === 0) { // SRV15
      g.minyonSayac -= dt; // SRV15
      if (g.minyonSayac <= 0) { // SRV15
        for (var i = 0; i < s.minyonAdet; i++) minyonDog(d, g); // SRV15
        g.minyonDurum = 1; // SRV15
      } // SRV15
    } // SRV15
  } // SRV15
  function bossAtis(d, g, hedefP) { // SRV15
    var s = d.s; // SRV15 (Claude: s tanımsızdı)
    if (!g.isBoss) return; // SRV15
    if (g.atisSonraki > d.sure) return; // SRV15
    var dxf = hedefP.x - g.x, dyf = hedefP.y - g.y; // SRV15
    var df = Math.sqrt(dxf * dxf + dyf * dyf) || 1; // SRV15
    var ekranda = Math.abs(dxf) < hedefP.gorusW / 2 + s.atisEkranPay && Math.abs(dyf) < hedefP.gorusH / 2 + s.atisEkranPay; // SRV15
    if (ekranda && df < s.atisMenzil) { // SRV15
      var taban = Math.atan2(dyf, dxf); // SRV15
      var farklar = s.bolum >= s.bossUcluEsik ? [-s.bossUcluAci, 0, s.bossUcluAci] : [0]; // SRV15
      for (var i = 0; i < farklar.length; i++) { // SRV15
        bsMermi(d, g.id, g.x, g.y, taban + farklar[i], s.bossMermiHiz, s.bossMermiOmur); // SRV15
      } // SRV15
      g.atisSonraki = d.sure + g.atisAralik; // SRV15
    } else { // SRV15
      g.atisSonraki = d.sure + s.atisBekle; // SRV15
    } // SRV15
  } // SRV15
  function bsMermi(d, sahipId, x, y, aciRad, hiz, omur) { // SRV15
    var s = d.s; // SRV15 (Claude: s tanımsızdı)
    if (d.dmermiler.length >= s.dmermiTavan) return false; // SRV15
    var yeniId = kimlikAl(d); // SRV15
    if (yeniId === 0) return false; // SRV15
    var aciF = aciRad / (2 * Math.PI); // SRV15
    aciF = aciF - Math.floor(aciF); // SRV15
    var aci = Math.round(aciF * 65536) & 0xffff; // SRV15
    var aa = aci / 65536 * 2 * Math.PI; // SRV15
    var dm = { id: yeniId, tur: 1, sahip: sahipId, x: x, y: y, vx: Math.cos(aa) * hiz, vy: Math.sin(aa) * hiz, aci: aci, hiz: hiz, omur: omur }; // SRV15
    d.dmermiler.push(dm); // SRV15
    d.dmermiYeni.push(dm); // SRV15
    return true; // SRV15
  } // SRV15
  function canAyarla(d, id, can, maxCan, neden) { // SRV16
    var p = oyuncuBul(d, id); // SRV16
    if (!p || !d.oyun) return false; // SRV16
    maxCan = Math.round(maxCan); // SRV16
    if (maxCan < 1) maxCan = 1; // SRV16
    if (maxCan > d.s.canTavan) maxCan = d.s.canTavan; // SRV16
    can = Math.round(can); // SRV16
    if (can < 0) can = 0; // SRV16
    if (can > maxCan) can = maxCan; // SRV16
    p.canBildi = true; // SRV16
    p.maxHp = maxCan; // SRV16
    p.hp = can; // SRV16
    if (can > 0) { // SRV16
      p.olumSayac = 0; // SRV16
      if (p.yikik) { p.yikik = false; olay(d, 4, p.id, 0); } // SRV16
    } else { // SRV16
      if (!p.yikik) { p.yikik = true; p.olumSayac = 0; p.cek = null; olay(d, 3, p.id, 0); } // SRV16
    } // SRV16
    return true; // SRV16
  } // SRV16
  function oyuncuVur(d, p, kaynakId) { // SRV16
    if (p.yikik) return false; // SRV16
    p.dokunulmaz = d.s.dokunulmazSn; // SRV16
    olay(d, 2, p.id, kaynakId); // SRV16
    if (p.canBildi) { // SRV16
      p.hp = p.hp - 1; // SRV16
      if (p.hp < 0) p.hp = 0; // SRV16
      if (p.hp === 0) p.olumSayac = d.s.olumBekleSn; // SRV16
    } // SRV16
    return true; // SRV16
  } // SRV16
  function olumAdim(d, p, dt) { // SRV16
    if (p.olumSayac > 0) { // SRV16
      p.olumSayac -= dt; // SRV16
      if (p.olumSayac <= 0) { // SRV16
        p.olumSayac = 0; // SRV16
        if (p.hp === 0 && !p.yikik) { p.yikik = true; p.cek = null; olay(d, 3, p.id, 0); } // SRV16
      } // SRV16
    } // SRV16
  } // SRV16
  function bsUyariSure(s, k) { // SRV16
    var olc = Math.max(0.7, 1 - 0.012 * Math.min(s.bolum, 25)); // SRV16
    return Math.round((Math.max(0.55, s.bsUyari[k] * olc) + (s.bsUyariEk ? s.bsUyariEk[k] : 0)) * 100) / 100; // SRV16, HIZ1
  } // SRV16
  function bsBoyut(s) { // SRV16
    return 1 + Math.min(0.25, 0.01 * s.bolum); // SRV16
  } // SRV16
  function bossSeyrekKat(s) { return (s.bossSeyrek && s.bossSeyrek[s.bolum]) || 1; } // BSY1
  function bsAralik(s, g) { // SRV16
    var iv = g.buyuk ? Math.max(2.2, 3.6 - 0.04 * s.bolum) : Math.max(2.6, 4.2 - 0.05 * s.bolum); // SRV16
    return Math.round(iv * (g.bs.faz >= 2 ? 0.85 : 1) * bossSeyrekKat(s) * 100) / 100; // SRV16, BSY1
  } // SRV16
  function bsEkle(d, k, x, y, a, b, uyari, sahipId, c, t0) { // SRV16
    if (d.bs.length >= 20) return null; // SRV16
    var id = ++d.bsSonId; // SRV16
    if (id > 65535) { d.bsSonId = 1; id = 1; } // SRV16
    var kayit = { k: k, id: id, x: x, y: y, a: a, b: b, t: t0 || 0, d: uyari, c: c ? 1 : 0, sahip: sahipId, n: 0, vuran: {} }; // SRV16
    d.bs.push(kayit); // SRV16
    d.bsKirli = true; // SRV16
    return kayit; // SRV16
  } // SRV16
  function bsKur(d, g) { // SRV16
    var liste; // SRV16
    if (g.buyuk) { // SRV16
      liste = [5, 6, 9]; // SRV16 (Claude: kurulumda evre 0; g.bs henüz yok)
    } else { // SRV16
      liste = []; // SRV16
      var a0 = g.secim & 15; // SRV16
      var a1 = g.secim >> 4; // SRV16
      if (a0 !== 0) liste.push(a0); // SRV16
      if (a1 !== 0) liste.push(a1); // SRV16
    } // SRV16
    g.bs = { n: 0, faz: 0, t: g.buyuk ? 3.5 : 3.0, mesgul: 0, tut: 0, liste: liste, bkHp: g.hp }; // SRV16
    g.bk = 0; // SRV16
    g.bkT = 0; // SRV16
    g.bkTel = 0; // SRV16
    g.bka = 0; // SRV16
  } // SRV16
  function bossKalkanKarar(g, mx, my) { // SRV16
    if (!g.isBoss || !(g.bk > 0) || g.bkTel > 0) return false; // SRV16
    var fark = Math.atan2(my - g.y, mx - g.x) - g.bka; // SRV16
    while (fark > Math.PI) fark -= 2 * Math.PI; // SRV16
    while (fark < -Math.PI) fark += 2 * Math.PI; // SRV16
    return Math.abs(fark) < 80 * Math.PI / 180; // SRV16
  } // SRV16
  function bsListe(d) { // SRV16
    var bk = 0, ba = 0; // SRV16
    var g = bossBul(d); // SRV16
    if (g) { // SRV16
      bk = g.bk + (g.bkTel > 0 ? 4 : 0); // SRV16
      ba = g.bka; // SRV16
    } // SRV16
    var liste = []; // SRV16
    var n = d.bs.length < 12 ? d.bs.length : 12; // SRV16
    for (var i = 0; i < n; i++) { // SRV16
      var k0 = d.bs[i]; // SRV16
      liste.push({ k: k0.k, id: k0.id, x: k0.x, y: k0.y, a: k0.a, b: k0.b, t: k0.t, d: k0.d, c: k0.c }); // SRV16
    } // SRV16
    return { bk: bk, ba: ba, liste: liste }; // SRV16
  } // SRV16
  function bsAtesle(d, g, ad, hedefP) { // SRV16
    var s = d.s, olc = bsBoyut(s), ac, dist, u, R, L, boy, ca, sa, say, i, aci, r, x, y, kombo, topl, sonuc; // SRV16
    if (!hedefP) return null; // SRV16
    ac = Math.atan2(hedefP.y - g.y, hedefP.x - g.x); // SRV16
    dist = Math.sqrt((hedefP.x - g.x) * (hedefP.x - g.x) + (hedefP.y - g.y) * (hedefP.y - g.y)); // SRV16
    if (ad === 1) { // SRV16
      u = bsUyariSure(s, 1); // SRV16
      R = Math.max(160, Math.min(240 * olc, dist + 60)); // SRV16
      sonuc = bsEkle(d, 1, g.x, g.y, ac, R, u, g.id, 0, 0); // SRV16
      if (!sonuc) return null; // SRV16
      return { mesgul: u + 2.0 + 0.1, tut: u }; // SRV16
    } // SRV16
    if (ad === 2 || ad === 9) { // SRV16
      kombo = (ad === 9); // SRV16
      u = bsUyariSure(s, 2); // SRV16
      L = (kombo ? 300 : 270) * (olc > 1.1 ? 1.05 : 1); // SRV16
      sonuc = bsEkle(d, 2, g.x, g.y, ac, L, u, g.id, kombo ? 1 : 0, 0); // SRV16
      if (!sonuc) return null; // SRV16
      topl = u + 0.4 + 0.3; // SRV16
      return { mesgul: topl + (kombo ? bsUyariSure(s, 3) + 0.18 + 0.35 : 0), tut: topl }; // SRV16
    } // SRV16
    if (ad === 3) { // SRV16
      u = bsUyariSure(s, 3); // SRV16
      x = Math.max(60, Math.min(s.dunyaW - 60, hedefP.x)); // SRV16
      y = Math.max(60, Math.min(s.dunyaH - 60, hedefP.y)); // SRV16
      sonuc = bsEkle(d, 3, x, y, 0, 62 * olc, u, g.id, 0, 0); // SRV16
      if (!sonuc) return null; // SRV16
      return { mesgul: u + 0.18 + 0.35, tut: u }; // SRV16
    } // SRV16
    if (ad === 4) { // SRV16
      u = bsUyariSure(s, 4); // SRV16
      sonuc = bsEkle(d, 4, g.x, g.y, ac, 0, u, g.id, 0, 0); // SRV16
      if (!sonuc) return null; // SRV16
      return { mesgul: u + 0.25, tut: u }; // SRV16
    } // SRV16
    if (ad === 5) { // SRV16
      u = bsUyariSure(s, 5); // SRV16
      sonuc = bsEkle(d, 5, g.x, g.y, 0, 175 * olc, u, g.id, 0, 0); // SRV16
      if (!sonuc) return null; // SRV16
      topl = u + 0.2 + 0.3; // SRV16
      return { mesgul: topl, tut: topl }; // SRV16
    } // SRV16
    if (ad === 6) { // SRV16
      boy = 0; // SRV16
      ca = Math.cos(ac); // SRV16
      sa = Math.sin(ac); // SRV16
      while (boy < 430 && !izgaraDolu(d.izgara, g.x + ca * (boy + 14), g.y + sa * (boy + 14), 10)) boy += 14; // SRV16
      if (boy < 130) return null; // SRV16
      u = bsUyariSure(s, 6); // SRV16
      sonuc = bsEkle(d, 6, g.x, g.y, ac, boy - 14, u, g.id, 0, 0); // SRV16
      if (!sonuc) return null; // SRV16
      topl = u + 0.45 + 0.7; // SRV16
      return { mesgul: topl, tut: topl }; // SRV16
    } // SRV16
    if (ad === 7) { // SRV16
      u = bsUyariSure(s, 7); // SRV16
      say = s.bolum >= 10 ? 5 : 4; // SRV16
      for (i = 0; i < say; i++) { // SRV16
        x = hedefP.x; // SRV16
        y = hedefP.y; // SRV16
        if (i > 0) { // SRV16
          aci = d.r.sonraki() * 2 * Math.PI; // SRV16
          r = 60 + d.r.sonraki() * 110; // SRV16
          x += Math.cos(aci) * r; // SRV16
          y += Math.sin(aci) * r; // SRV16
        } // SRV16
        x = Math.max(60, Math.min(s.dunyaW - 60, x)); // SRV16
        y = Math.max(60, Math.min(s.dunyaH - 60, y)); // SRV16
        bsEkle(d, 7, x, y, 0, 52 * olc, u, g.id, 0, -0.3 * i); // SRV16 (Claude: oyundaki gibi dolu havuz yok sayılır)
      } // SRV16
      return { mesgul: u + 0.3 * (say - 1) + 0.15 + 0.3, tut: u }; // SRV16
    } // SRV16
    if (ad === 8) { // SRV16
      u = bsUyariSure(s, 8); // SRV16
      sonuc = bsEkle(d, 8, g.x, g.y, ac, 0, u, g.id, 0, 0); // SRV16
      if (!sonuc) return null; // SRV16
      topl = u + 2.4 + 0.2; // SRV16
      return { mesgul: topl, tut: topl }; // SRV16
    } // SRV16
    if (ad === 10) { // SRV16
      g.bk = 3; // SRV16
      g.bkT = 8; // SRV16
      g.bkTel = 0.7; // SRV16
      g.bka = ac; // SRV16
      g.bs.bkHp = g.hp; // SRV16
      d.bsKirli = true; // SRV16
      return { mesgul: 9, tut: 0.7 }; // SRV16
    } // SRV16
    return null; // SRV16
  } // SRV16
  function aciSar(a) { // SRV16
    while (a > Math.PI) a -= 2 * Math.PI; // SRV16
    while (a < -Math.PI) a += 2 * Math.PI; // SRV16
    return a; // SRV16
  } // SRV16
  function bsKarar(d, g, hedefP, dt) { // SRV16
    var s = d.s; // SRV16
    var bs = g.bs; // SRV16
    if (!bs) return false; // SRV16
    if (g.buyuk) { // SRV16
      var evre = (g.maxHp > 0 ? g.hp / g.maxHp : 1) > 0.66 ? 0 : ((g.maxHp > 0 ? g.hp / g.maxHp : 1) > 0.33 ? 1 : 2); // SRV16
      if (evre !== bs.faz) { // SRV16
        bs.faz = evre; // SRV16
        if (evre === 0) bs.liste = [5, 6, 9]; // SRV16
        else if (evre === 1) bs.liste = [7, 10, 6, 9]; // SRV16
        else bs.liste = [8, 7, 5, 10]; // SRV16
        bs.n = 0; // SRV16
        if (bs.t > 1) bs.t = 1; // SRV16
      } // SRV16
    } // SRV16
    if (g.bk > 0) { // SRV16
      if (g.bkTel > 0) { // SRV16
        g.bkTel = Math.max(0, g.bkTel - dt); // SRV16
      } else if (hedefP) { // SRV16
        var fark = aciSar(Math.atan2(hedefP.y - g.y, hedefP.x - g.x) - g.bka); // SRV16
        var m = 0.8 * dt; // SRV16
        g.bka += Math.max(-m, Math.min(m, fark)); // SRV16
      } // SRV16
      g.bkT -= dt; // SRV16
      var kirildi = false; // SRV16
      if (g.hp < bs.bkHp) { // SRV16
        g.bk = Math.max(0, g.bk - 1); // SRV16
        kirildi = g.bk <= 0; // SRV16
        d.bsKirli = true; // SRV16 (Claude: yalnız hak düşünce)
      } // SRV16
      if (g.bkT <= 0 || kirildi) { // SRV16
        g.bk = 0; // SRV16
        g.bkT = 0; // SRV16
        g.bkTel = 0; // SRV16
        bs.mesgul = 0; // SRV16
        bs.t = bsAralik(s, g); // SRV16
        if (kirildi) bs.tut = 1.2; // SRV16
        d.bsKirli = true; // SRV16 (Claude: her adım değil, kalkan bitince)
      } // SRV16
    } // SRV16
    bs.bkHp = g.hp; // SRV16
    if (bs.tut > 0) { // SRV16
      bs.tut -= dt; // SRV16
      return true; // SRV16
    } // SRV16
    if (bs.mesgul > 0) { // SRV16
      bs.mesgul -= dt; // SRV16
      if (bs.mesgul <= 0) bs.t = bsAralik(s, g); // SRV16
      return false; // SRV16
    } // SRV16
    if (g.bk > 0) return false; // SRV16
    bs.t -= dt; // SRV16
    if (bs.t > 0 || !hedefP) return false; // SRV16
    var i; // SRV16
    for (i = 0; i < bs.liste.length; i++) { // SRV16
      var ad = bs.liste[bs.n % bs.liste.length]; // SRV16
      bs.n++; // SRV16
      var sonuc = bsAtesle(d, g, ad, hedefP); // SRV16
      if (sonuc) { // SRV16
        bs.mesgul = sonuc.mesgul; // SRV16
        bs.tut = sonuc.tut; // SRV16
        g.atisSonraki = Math.max(g.atisSonraki, d.sure + sonuc.tut); // SRV16
        return sonuc.tut > 0; // SRV16
      } // SRV16
    } // SRV16
    bs.t = 0.8; // SRV16
    return false; // SRV16
  } // SRV16
  function bsAdim(d, dt) { // SRV16
    var i, kayit, g, j, u, hedefN, taban, an; // SRV16
    for (i = d.bs.length - 1; i >= 0; i--) { // SRV16
      kayit = d.bs[i]; // SRV16
      g = null; // SRV16
      for (j = 0; j < d.hayaletler.length; j++) { // SRV16
        if (d.hayaletler[j].id === kayit.sahip) { g = d.hayaletler[j]; break; } // SRV16
      } // SRV16
      if (!g || g.hp <= 0) { d.bs.splice(i, 1); d.bsKirli = true; continue; } // SRV16
      if (g.don > 0) continue; // SRV16
      kayit.t += dt; // SRV16
      if (kayit.k === 1) { // SRV16
        if (kayit.t >= kayit.d) { kayit.x = g.x; kayit.y = g.y; } // SRV16
      } else if (kayit.k === 4) { // SRV16
        if (!kayit.n && kayit.t >= kayit.d) { // SRV16
          kayit.n = 1; // SRV16
          for (j = -1; j <= 1; j++) { // SRV16
            bsMermi(d, g.id, kayit.x, kayit.y, kayit.a + j * 0.32, 250, 3); // SRV16
          } // SRV16
        } // SRV16
      } else if (kayit.k === 6) { // SRV16
        if (kayit.t >= kayit.d) { // SRV16
          u = Math.min(1, (kayit.t - kayit.d) / 0.45); // SRV16
          if (u < 1 || !kayit.n) { // SRV16
            g.x = kayit.x + Math.cos(kayit.a) * kayit.b * u; // SRV16
            g.y = kayit.y + Math.sin(kayit.a) * kayit.b * u; // SRV16
            g.itme = null; // SRV16
            g._suzul = null; // SRV16
            g._sikisBasX = g.x; // SRV16
            g._sikisBasY = g.y; // SRV16
            g._sikisSay = 0; // SRV16
            if (u >= 1) kayit.n = 1; // SRV16
          } // SRV16
        } // SRV16
      } else if (kayit.k === 8) { // SRV16
        if (kayit.d <= kayit.t && kayit.t < kayit.d + 2.4 && d.dmermiler.length < 70) { // SRV16
          hedefN = Math.floor((kayit.t - kayit.d) / 0.2) + 1; // SRV16
          while (kayit.n < hedefN) { // SRV16
            taban = kayit.a + kayit.n * 0.5; // SRV16
            for (j = 0; j < 3; j++) { // SRV16
              an = taban + j * 2 * Math.PI / 3; // SRV16
              bsMermi(d, g.id, g.x, g.y, an, 150, 3.2); // SRV16
            } // SRV16
            kayit.n++; // SRV16
          } // SRV16
        } // SRV16
      } // SRV16
      if (kayit.t >= kayit.d + d.s.bsAc[kayit.k] + d.s.bsSon[kayit.k]) { // SRV16 (Claude: s. öneki)
        if (kayit.k === 2 && kayit.c === 1) { // SRV16
          bsEkle(d, 3, kayit.x + Math.cos(kayit.a) * 100, kayit.y + Math.sin(kayit.a) * 100, 0, 85 * bsBoyut(d.s), bsUyariSure(d.s, 3), kayit.sahip); // SRV16
        } // SRV16
        d.bs.splice(i, 1); // SRV16
        d.bsKirli = true; // SRV16
      } // SRV16
    } // SRV16
  } // SRV16
  function bsBumKonum(s, kayit, o) { // SRV16
    var u = (kayit.t - kayit.d) / s.bsAc[1]; // SRV16
    u = u < 0 ? 0 : u > 1 ? 1 : u; // SRV16
    var ileri = kayit.b * (1 - Math.cos(2 * Math.PI * u)) / 2; // SRV16
    var yan = s.bsBumYan * kayit.b * Math.sin(2 * Math.PI * u); // SRV16
    var ca = Math.cos(kayit.a), sa = Math.sin(kayit.a); // SRV16
    o.x = kayit.x + ca * ileri - sa * yan; // SRV16
    o.y = kayit.y + sa * ileri + ca * yan; // SRV16
    return o; // SRV16
  } // SRV16
  function bsVurduMu(s, kayit, px, py, pr, onceki) { // SRV16
    if (!kayit || !kayit.k || kayit.t < kayit.d) return 0; // SRV16
    var e = kayit.t - kayit.d; // SRV16
    var dx, dy, r, u, ca, sa, boyu, yan, uc; // SRV16
    switch (kayit.k) { // SRV16
      case 1: // SRV16
        u = e / s.bsAc[1]; // SRV16
        if (u > 1) return 0; // SRV16
        var bit = u < 0.5 ? 1 : 2; // SRV16
        if (onceki & bit) return 0; // SRV16
        var uc0 = bsBumKonum(s, kayit, { x: 0, y: 0 }); // SRV16
        dx = px - uc0.x; // SRV16
        dy = py - uc0.y; // SRV16
        r = s.bsBumYaricap + pr * s.bsBumOyuncu; // SRV16
        return dx * dx + dy * dy < r * r ? bit : 0; // SRV16
      case 2: // SRV16
        if (e > s.bsAc[2] || (onceki & 1)) return 0; // SRV16
        uc = kayit.b * (e / s.bsAc[2]); // SRV16
        ca = Math.cos(kayit.a); // SRV16
        sa = Math.sin(kayit.a); // SRV16
        dx = px - kayit.x; // SRV16
        dy = py - kayit.y; // SRV16
        boyu = dx * ca + dy * sa; // SRV16
        yan = Math.abs(-dx * sa + dy * ca); // SRV16
        return boyu > 0 && boyu < uc + s.bsKancaUcPay && yan < s.bsKancaYan + pr * s.bsKancaOyuncu ? 1 : 0; // SRV16
      case 3: case 5: case 7: // SRV16
        if (e > s.bsAc[kayit.k] || (onceki & 1)) return 0; // SRV16
        dx = px - kayit.x; // SRV16
        dy = py - kayit.y; // SRV16
        r = kayit.b + pr * s.bsDaireOyuncu; // SRV16
        return dx * dx + dy * dy < r * r ? 1 : 0; // SRV16
      case 6: // SRV16
        if (e > s.bsAc[6] || (onceki & 1)) return 0; // SRV16
        u = e / s.bsAc[6]; // SRV16
        ca = Math.cos(kayit.a); // SRV16
        sa = Math.sin(kayit.a); // SRV16
        dx = px - kayit.x; // SRV16
        dy = py - kayit.y; // SRV16
        boyu = dx * ca + dy * sa; // SRV16
        yan = Math.abs(-dx * sa + dy * ca); // SRV16
        return boyu > -s.bsAtilisGeri && boyu < kayit.b * u + s.bsAtilisIleri && yan < s.bsAtilisYan + pr * s.bsAtilisOyuncu ? 1 : 0; // SRV16
    } // SRV16
    return 0; // SRV16
  } // SRV16
  function bsAlinabilir(p) { // SRV16
    return !p.seyirci && !p.yikik && !p.gorunmez && !p.kenit; // SRV16
  } // SRV16
  function bsCekAdim(d, p, dt) { // SRV16
    if (!p.cek) return; // SRV16
    if (!bsAlinabilir(p)) { p.cek = null; return; } // SRV16
    var adim = Math.min(p.cek.kalan, d.s.bsCekHiz * dt); // SRV16
    var maske = p.suBagisik ? 17 : 19; // SRV16
    while (adim > 0) { // SRV16
      var a = Math.min(adim, d.s.bsCekAltAdim); // SRV16
      var nx = p.x + p.cek.ux * a; // SRV16
      var ny = p.y + p.cek.uy * a; // SRV16
      if (izgaraDolu(d.izgara, nx, ny, maske)) { p.cek = null; return; } // SRV16
      p.x = nx; // SRV16
      p.y = ny; // SRV16
      adim -= a; // SRV16
      p.cek.kalan -= a; // SRV16
    } // SRV16
    if (p.cek.kalan <= 0) p.cek = null; // SRV16
  } // SRV16
  function bsIsabet(d, dt) { // SRV16
    var i, j, p, kayit, bit, onceki, kanca, dx, dy, uz, kalan; // SRV16
    for (i = 0; i < d.oyuncular.length; i++) { // SRV16
      bsCekAdim(d, d.oyuncular[i], dt); // SRV16
    } // SRV16
    if (d.bs.length === 0) return; // SRV16
    for (i = 0; i < d.bs.length; i++) { // SRV16
      kayit = d.bs[i]; // SRV16
      if (kayit.t < kayit.d) continue; // SRV16
      for (j = 0; j < d.oyuncular.length; j++) { // SRV16
        p = d.oyuncular[j]; // SRV16
        if (!bsAlinabilir(p)) continue; // SRV16
        kanca = kayit.k === 2; // SRV16
        if (!kanca && (p.dokunulmaz > 0 || p.hasarsiz)) continue; // SRV16
        onceki = kayit.vuran[p.id] || 0; // SRV16
        bit = bsVurduMu(d.s, kayit, p.x, p.y, p.r, onceki); // SRV16
        if (bit === 0) continue; // SRV16
        kayit.vuran[p.id] = onceki | bit; // SRV16
        if (kanca) { // SRV16
          dx = kayit.x - p.x; // SRV16
          dy = kayit.y - p.y; // SRV16
          uz = Math.sqrt(dx * dx + dy * dy) || 1; // SRV16
          kalan = Math.min(d.s.bsCek, uz - (d.s.bossYaricap + p.r + d.s.bsCekPay)); // SRV16
          if (kalan > d.s.bsCekEsik) p.cek = { kalan: kalan, ux: dx / uz, uy: dy / uz }; // SRV16
          olay(d, 8, p.id, kayit.sahip); // SRV16
        } else { // SRV16
          oyuncuVur(d, p, kayit.sahip); // SRV16
        } // SRV16
      } // SRV16
    } // SRV16
  } // SRV16
  return {
    SABITLER_SURUMU: SABITLER_SURUMU, varsayilanSabitler: varsayilanSabitler, surumTaninir: surumTaninir, surumAyarla: surumAyarla, varsayilanEngeller: varsayilanEngeller,
    carpisir: carpisir, kayarakYuru: kayarakYuru, hareketVektoru: hareketVektoru, oyuncuHareket: oyuncuHareket,
    izgaraOlustur: izgaraOlustur, izgaraDolu: izgaraDolu, izgaraYuru: izgaraYuru, haritaAyarla: haritaAyarla, oyuncuAyar: oyuncuAyar, oyuncuIsinla: oyuncuIsinla,
    olustur: olustur, oyuncuEkle: oyuncuEkle, oyuncuCikar: oyuncuCikar, oyuncuBul: oyuncuBul,
    adim: adim, varliklar: varliklar, ozet: ozet,
    oyunAyarla: oyunAyarla, mermiEkle: mermiEkle, hayaletHasar: hayaletHasar,
    gorusAyarla: gorusAyarla, dmermiVur: dmermiVur, // SRV10
    atisHash: atisHash, atisTurSec: atisTurSec, dinamitciMi: dinamitciMi, dmermiKayit: dmermiKayit, // SRV12
    itmeUygula: itmeUygula, itmeAdim: itmeAdim, // SRV13
    yolculukAyarla: yolculukAyarla, yolDurumAyarla: yolDurumAyarla, yolSayac: yolSayac, yolDogOyun: yolDogOyun, yolBolgeBul: yolBolgeBul, yolYuvaSec: yolYuvaSec, yolHayaletKur: yolHayaletKur, // SRV13
    dondur: dondur, totemAyarla: totemAyarla, kasirgaAdim: kasirgaAdim, kasirgaSahibi: kasirgaSahibi, totemCarpan: totemCarpan, totemleriIlerlet: totemleriIlerlet, // SRV14
    bossCanHesapla: bossCanHesapla, bossBul: bossBul, bossDurum: bossDurum, bossHasarSinirla: bossHasarSinirla, bossOlum: bossOlum, // SRV15
    bossDog: bossDog, minyonDog: minyonDog, // SRV15
    bossEvreAdim: bossEvreAdim, bossMinyonAdim: bossMinyonAdim, bossAtis: bossAtis, bsMermi: bsMermi, // SRV15
    yolKurtar: yolKurtar, // SRV-KOK
    canAyarla: canAyarla, oyuncuVur: oyuncuVur, // SRV16
    bsUyariSure: bsUyariSure, bsBoyut: bsBoyut, bsAralik: bsAralik, bsEkle: bsEkle, bsKur: bsKur, bossKalkanKarar: bossKalkanKarar, bsListe: bsListe, // SRV16
    bsAtesle: bsAtesle, // SRV16
    bsKarar: bsKarar, // SRV16
    bsAdim: bsAdim, // SRV16
    bsVurduMu: bsVurduMu, bsCekAdim: bsCekAdim, bsIsabet: bsIsabet // SRV16
  };
});
