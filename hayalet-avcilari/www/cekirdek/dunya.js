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

  var SABITLER_SURUMU = 1;

  // ---- SABİTLER (tek yer; birim: px, sn) -------------------------------------------------------------------------------
  function varsayilanSabitler() {
    return {
      surum: SABITLER_SURUMU,
      tickHz: 30,               // yeni: sunucu simülasyon hızı (oyunda değişken dt; PERFORMANS-PLANI D)
      dunyaW: sbt.dunyaW,       // game.js:7139 game.worldW
      dunyaH: sbt.dunyaH,       // game.js:7140 game.worldH
      kenar: sbt.kenar,         // game.js:8664 / 8714: dünya kenarına en çok bu kadar yaklaşılır
      // oyuncu
      oyuncuYaricap: sbt.oyuncuYaricap, // game.js:7680 player.r
      oyuncuHiz: 192,           // game.js:7683 player.speed = stats.speed * 60; Kinkin baseSpeed 3.2 (game.js:1484) → 192 px/sn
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
      hayaletHizTaban: 50,      // game.js:9838 50 + level * 6
      hayaletHizBolum: 6,
      hayaletHizTavan: 130,     // DENGE.hayaletHizTavan (game.js:1712)
      hayaletHizRastgele: 20,   // game.js:9843 + Math.random() * 20
      hayaletCanBolumBasi: 3,   // game.js:9830 tier = 1 + floor(level / 3); hp = tier
      dogumAralikBaz: 0.8,      // game.js:8782 max(0.25, 0.8 - level * 0.06) (yolculuk dışı)
      dogumAralikAzalma: 0.06,
      dogumAralikEn: 0.25,
      hayaletEnFazlaBaz: 12,    // game.js:8783 min(40, 12 + level * 4)
      hayaletEnFazlaBolum: 4,
      hayaletEnFazlaTavan: 40,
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
      // ağ
      girdiKuyrukEnFazla: 8,
      girdiTekrarEnFazla: 6,    // girdi gelmezse son girdi en çok bu kadar tick tekrarlanır, sonra oyuncu durur
      oyuncuHizTavan: 600       // sunucu koruması, oyun değeri değil
    };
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
      dmermiler: [], dmermiYeni: [] // SRV10: yaşayan ve bu adımda doğan düşman mermileri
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
    var o = { id: kimlikAl(d), x: 0, y: 0, r: s.oyuncuYaricap, hp: s.oyuncuHp, olu: false, dokunulmaz: 0, atesBekleme: 0, canlanma: 0, aci: 0, atesTick: -99, hiz: 0, seyirci: false, suBagisik: false, gorunmez: false, hasarsiz: false, mermiHak: 48, gorusW: s.gorusW, gorusH: s.gorusH }; // SRV10
    oyuncuYeri(d, o);
    d.oyuncular.push(o);
    return o.id;
  }
  function oyuncuCikar(d, id) {
    for (var i = 0; i < d.oyuncular.length; i++) if (d.oyuncular[i].id === id) { d.oyuncular.splice(i, 1); return true; }
    return false;
  }

  // SRV6: harita (çarpışma ızgarası), oyuncu hızı/bayrakları ve ışınlama (sunucu/oda.js çağırır)
  function haritaAyarla(d, dunyaW, dunyaH, hucre, veri) {
    if (!(hucre >= 2 && hucre <= 64) || hucre !== Math.floor(hucre)) return false;
    if (!(dunyaW >= 200 && dunyaW <= 16384) || dunyaW !== Math.floor(dunyaW)) return false;
    if (!(dunyaH >= 200 && dunyaH <= 16384) || dunyaH !== Math.floor(dunyaH)) return false;
    var sutun = Math.ceil(dunyaW / hucre), satir = Math.ceil(dunyaH / hucre);
    var n = sutun * satir;
    if (n > 600000) return false;
    if (!veri || veri.length !== n) return false;
    d.s.dunyaW = dunyaW;
    d.s.dunyaH = dunyaH;
    d.izgara = izgaraOlustur(dunyaW, dunyaH, hucre, veri);
    d.yol = null; // SRV8: hayalet yol alanı yeni haritayla yeniden kurulur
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
      d.mermiler.push({ id: kimlikAl(d), x: p.x, y: p.y, vx: Math.cos(a) * s.mermiHiz, vy: Math.sin(a) * s.mermiHiz, omur: s.mermiOmur, hasar: s.mermiHasar, sahip: p.id, yeni: true });
      p.atesBekleme = s.atesBeklemeSn;
      p.atesTick = d.tick;
    }

    // 5) mermiler (game.js 9186-9300): hareket, ömür/duvar, hayalete vurma
    for (i = d.mermiler.length - 1; i >= 0; i--) {
      b = d.mermiler[i];
      if (b.yeni) b.yeni = false; // doğduğu karede ilerlemez (game.js:9190)
      else { b.x += b.vx * dt; b.y += b.vy * dt; }
      b.omur -= dt;
      if (b.omur <= 0 || carpisir(d.engeller, b.x, b.y, s.mermiDuvarYaricap) || b.x < 0 || b.y < 0 || b.x > s.dunyaW || b.y > s.dunyaH) {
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
      d.dogumSayac = 0;
      degisti = true;
    }
    var yeniDogum = !!(bayrak & 1);
    var yeniHayalet = !!(bayrak & 2);
    if (d.hayaletAcik && !yeniHayalet) {
      d.hayaletler.length = 0;
      d.mermiler.length = 0;
      d.dmermiler.length = 0; // SRV10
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
      if (!p.olu && !p.seyirci && !p.gorunmez) _hedef.push(p);
    }
    return _hedef;
  }
  function uzaklikOyun(d, x, y) {
    var ps = d.oyuncular;
    var en = Infinity;
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i];
      if (p.olu || p.seyirci) continue;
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
    d.hayaletler.push({
      id: id, x: x, y: y, r: s.hayaletYaricap,
      hp: hp, maxHp: maxHp,
      hiz: speed, gezAci: 0, gezBitis: 0,
      atici: atici, atisSonraki: atisSonraki // SRV10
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
      omur: omur, hasar: hasar, sahip: p.id, yeni: true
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
    g.hp -= hasar;
    if (g.hp <= 0) {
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

  // SRV10: oyuncunun vurduğu düşman mermisini siler
  function dmermiVur(d, oyuncuId, kimlik) {
    if (!d.oyun) return false;
    var p = oyuncuBul(d, oyuncuId);
    if (!p) return false;
    for (var i = 0; i < d.dmermiler.length; i++) {
      if (d.dmermiler[i].id === kimlik) {
        d.dmermiler.splice(i, 1);
        olay(d, 6, kimlik, 2);
        return true;
      }
    }
    return false;
  }
  function adimOyun(d, dt) {
    var s = d.s;
    var ps = d.oyuncular;
    var i, j, p, g;
    for (i = 0; i < ps.length; i++) {
      p = ps[i];
      var mh = (p.mermiHak || 0) + 40 * dt;
      if (mh > 48) mh = 48;
      p.mermiHak = mh;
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
    d.dogumSayac -= dt;
    if (d.dogumAcik && d.dogumSayac <= 0 && d.hayaletler.length < d.hayaletEnFazla && d.oyuncular.length > 0) {
      hayaletDogOyun(d);
      d.dogumSayac = d.dogumAralik;
    }
    if (d.dogumSayac < 0) d.dogumSayac = 0;

    var hs = d.hayaletler;
    for (i = 0; i < hs.length; i++) {
      g = hs[i];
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
      hy.hareket(d.yol, g, tx, ty, hedefVar, g.hiz, dt, d.sure);
      for (j = 0; j < ps.length; j++) {
        p = ps[j];
        if (p.olu || p.seyirci || p.gorunmez || p.hasarsiz || (p.dokunulmaz > 0)) continue;
        var tdx = g.x - p.x, tdy = g.y - p.y;
        var tr = g.r + p.r;
        if (tdx * tdx + tdy * tdy < tr * tr) {
          p.dokunulmaz = s.dokunulmazSn;
          olay(d, 2, p.id, g.id);
        }
      }
      if (g.atici && hedefP && g.atisSonraki <= d.sure) { // SRV10
        var dxf = hedefP.x - g.x, dyf = hedefP.y - g.y; // SRV10
        var df = Math.sqrt(dxf * dxf + dyf * dyf) || 1; // SRV10
        var ekranda = Math.abs(dxf) < hedefP.gorusW / 2 + s.atisEkranPay && Math.abs(dyf) < hedefP.gorusH / 2 + s.atisEkranPay; // SRV10
        if (ekranda && df < s.atisMenzil) { // SRV10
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
        } else { // SRV10
          g.atisSonraki = d.sure + s.atisBekle; // SRV10
        } // SRV10
      } // SRV10
    }

    var dms = d.dmermiler; // SRV10
    for (i = dms.length - 1; i >= 0; i--) { // SRV10
      var dm2 = dms[i]; // SRV10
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
          p.dokunulmaz = s.dokunulmazSn; // SRV10
          olay(d, 2, p.id, dm2.id); // SRV10
          dms.splice(i, 1); // SRV10
          dvurulan = true; // SRV10
          break; // SRV10
        } // SRV10
      } // SRV10
      if (dvurulan) continue; // SRV10
    } // SRV10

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
        var sil = false;
        for (var k = 0; k < n; k++) {
          b.x += adimX;
          b.y += adimY;
          if (izgaraDolu(d.izgara, b.x, b.y, 4)) { sil = true; break; }
          var vurulan = -1;
          for (var hi = hs.length - 1; hi >= 0; hi--) {
            var gg = hs[hi];
            var vx = b.x - gg.x, vy = b.y - gg.y;
            var vr = gg.r + s.mermiVurusPay;
            if (vx * vx + vy * vy < vr * vr) { vurulan = hi; break; }
          }
          if (vurulan >= 0) {
            var gv = hs[vurulan];
            gv.hp -= b.hasar;
            sil = true;
            if (gv.hp <= 0) {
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
        if (izgaraDolu(d.izgara, b.x, b.y, 4)) { ms.splice(i, 1); continue; }
        var v2 = -1;
        for (var hj = hs.length - 1; hj >= 0; hj--) {
          var g2 = hs[hj];
          var wx = b.x - g2.x, wy = b.y - g2.y;
          var wr = g2.r + s.mermiVurusPay;
          if (wx * wx + wy * wy < wr * wr) { v2 = hj; break; }
        }
        if (v2 >= 0) {
          var g3 = hs[v2];
          g3.hp -= b.hasar;
          ms.splice(i, 1);
          if (g3.hp <= 0) {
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
    for (i = 0; i < d.hayaletler.length; i++) { g = d.hayaletler[i]; r.push({ kimlik: g.id, tur: 2, bayrak: g.atici ? 2 : 0, x: g.x, y: g.y, can: Math.ceil(g.hp) }); } // SRV10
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
    for (i = 0; i < d.oyuncular.length; i++) { var p = d.oyuncular[i]; u32(p.id); f64(p.x); f64(p.y); u32(p.hp); u32(p.olu ? 1 : 0); f64(p.dokunulmaz); f64(p.atesBekleme); f64(p.canlanma); u32(p.aci); }
    u32(d.hayaletler.length);
    for (i = 0; i < d.hayaletler.length; i++) { var g = d.hayaletler[i]; u32(g.id); f64(g.x); f64(g.y); f64(g.hp); f64(g.hiz); }
    u32(d.mermiler.length);
    for (i = 0; i < d.mermiler.length; i++) { var b = d.mermiler[i]; u32(b.id); f64(b.x); f64(b.y); f64(b.omur); u32(b.sahip); }
    u32(d.dmermiler.length); // SRV10
    for (i = 0; i < d.dmermiler.length; i++) { var dm = d.dmermiler[i]; u32(dm.id); f64(dm.x); f64(dm.y); f64(dm.omur); } // SRV10
    return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
  }

  return {
    SABITLER_SURUMU: SABITLER_SURUMU, varsayilanSabitler: varsayilanSabitler, varsayilanEngeller: varsayilanEngeller,
    carpisir: carpisir, kayarakYuru: kayarakYuru, hareketVektoru: hareketVektoru, oyuncuHareket: oyuncuHareket,
    izgaraOlustur: izgaraOlustur, izgaraDolu: izgaraDolu, izgaraYuru: izgaraYuru, haritaAyarla: haritaAyarla, oyuncuAyar: oyuncuAyar, oyuncuIsinla: oyuncuIsinla,
    olustur: olustur, oyuncuEkle: oyuncuEkle, oyuncuCikar: oyuncuCikar, oyuncuBul: oyuncuBul,
    adim: adim, varliklar: varliklar, ozet: ozet,
    oyunAyarla: oyunAyarla, mermiEkle: mermiEkle, hayaletHasar: hayaletHasar,
    gorusAyarla: gorusAyarla, dmermiVur: dmermiVur // SRV10
  };
});
