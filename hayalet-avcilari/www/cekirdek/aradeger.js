// SRV1 çekirdek: İSTEMCİ tarafı. (a) kendi oyuncun için tahmin + sunucu uzlaştırması, (b) öteki varlıklar için gecikmeli ara değerleme.
// Saat (ms) dışarıdan verilir; Date/performance/Math.random yok.
//
// BÜTÜNLEŞTİRME NOTU (game.js'e bağlanacağı yerler):
//   (b) `AraDegerTampon`, game.js'teki `goruntuEkle(o, x, y, simdi, sik, vx, vy, duruyordu)` (~4895) ve `aradegerle(o, simdi, gecikme)`
//       (~4967) çiftinin yerini alır. Sabit adlar ve değerler oyundakiyle aynıdır (PARAMS). Fark: oyun gönderenin yazım zamanına
//       (damga) ve geliş zamanına göre kendi saat farkını kestirir; burada sunucu tick'i (tick × 1000 / tickHz) zaman çizgisidir.
//   (a) `TahminUzlastirma`, update() içindeki "Oyuncu hareketi" bloğunun (~8656-8720) yerine kendi oyuncusunu sürer.
(function (kok, fabrika) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = fabrika(require('./dunya.js'), require('./protokol.js'));
  else { kok.Cekirdek = kok.Cekirdek || {}; kok.Cekirdek.aradeger = fabrika(kok.Cekirdek.dunya, kok.Cekirdek.protokol); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (dunya, protokol) {
  'use strict';

  // game.js ~600-620'deki sabitlerle aynı ad ve değer (kullanılmayanlar bütünleştirmede bağlanır)
  var PARAMS = {
    ARA_GECIKME_MS: 110,        // istemci görüntüleri en az bu kadar geriden ara değerler
    ARA_GECIKME_TAVAN_MS: 350,  // düzensiz ağda oynatma gecikmesi en çok buna çıkar
    ARA_KOPUK_MS: 600,          // bundan uzun sessizlik aralık ölçüsüne girmez
    ARA_ARALIK_ALT_MS: 80,      // (oyunda: yazım aralığı 100 ms; burada anlık görüntü aralığı 50-66 ms, kullanılmaz)
    ARA_DUZELTME_MS: 110,       // uzlaştırma sapması bu sürede (üstel) erir
    ARA_OTURT_MESAFE: 200,      // bundan büyük sapma eritilmez, doğru yere oturtulur
    GORUNTU_SAYI: 8,            // nesne başına tutulan görüntü
    ILERI_KESTIRIM_MS: 120,     // yeni görüntü gecikirse son hızla en çok bu kadarlık yol ileri kestirilir
    ISINLA_MESAFE: 260          // bundan uzun sıçrama ara değerlenmez, ışınlanır
  };

  // ---- (a) Kendi oyuncunun tahmini ve uzlaştırma -----------------------------------------------------------------------
  // Her sabit adımda: girdi = tahmin.girdi({hx, hy, aci, dugme}) → sıra numarası verir, yerel oyuncu aynı `oyuncuHareket` ile
  // ilerler ve girdi "bekleyen" listesine girer; ağa girdi.sira ile gönderilir.
  // Sunucu anlık görüntüsü gelince: tahmin.uzlastir(x, y, ackSira) → sunucu konumundan başlayıp ack'ten sonraki girdiler yeniden
  // oynatılır; eski ve yeni tahmin arasındaki fark `sapma` olarak tutulur ve ARA_DUZELTME_MS'de erir (görünen = tahmin + sapma).
  function TahminUzlastirma(secenek) {
    this.s = secenek.sabitler; this.engeller = secenek.engeller; this.adimSn = secenek.adimSn || 1 / this.s.tickHz;
    this.o = { x: secenek.x || 0, y: secenek.y || 0, r: this.s.oyuncuYaricap };
    this.sira = 0;                // son verilen girdi sırası (u16 sarmalı)
    this.bekleyen = [];           // ack bekleyen girdiler
    this.sapX = 0; this.sapY = 0; // görsel sapma (px)
    this.sonSapma = 0;            // en son uzlaştırmadaki tahmin hatası (px): hata ayıklama göstergesi
    this.enBuyukSapma = 0;
    this.oturtma = 0;             // büyük sapmada konumun doğru yere oturtulma sayısı
    this.ilk = true;
  }
  TahminUzlastirma.prototype.girdi = function (g, istemciTick) {
    this.sira = (this.sira + 1) & 0xffff;
    var gi = { sira: this.sira, istemciTick: istemciTick & 0xffff, hx: g.hx | 0, hy: g.hy | 0, aci: g.aci & 0xffff, dugme: g.dugme | 0 };
    this.bekleyen.push(gi);
    if (this.bekleyen.length > 120) this.bekleyen.shift(); // sunucu 4 sn yanıt vermediyse sınırsız büyümesin
    dunya.oyuncuHareket(this.s, this.engeller, this.o, gi.hx, gi.hy, this.adimSn);
    return gi;
  };
  TahminUzlastirma.prototype.uzlastir = function (sx, sy, ackSira) {
    var i, b = this.bekleyen;
    // ack'e kadar olanlar işlendi (sarmalı karşılaştırma)
    var k = 0;
    while (k < b.length && protokol.siraFark(b[k].sira, ackSira) <= 0) k++;
    if (k) b.splice(0, k);
    var ox = this.o.x, oy = this.o.y;
    this.o.x = sx; this.o.y = sy;
    for (i = 0; i < b.length; i++) dunya.oyuncuHareket(this.s, this.engeller, this.o, b[i].hx, b[i].hy, this.adimSn);
    if (this.ilk) { this.ilk = false; this.sapX = 0; this.sapY = 0; this.sonSapma = 0; return 0; }
    var ex = ox - this.o.x, ey = oy - this.o.y, e = Math.sqrt(ex * ex + ey * ey);
    this.sonSapma = e;
    if (e > this.enBuyukSapma) this.enBuyukSapma = e;
    if (e > PARAMS.ARA_OTURT_MESAFE) { this.sapX = 0; this.sapY = 0; this.oturtma++; } // ışınlanma/canlanma: yumuşatma yok
    else { this.sapX += ex; this.sapY += ey; }
    return e;
  };
  // Sapmayı erit (çizim karesinde çağrılır; dtMs gerçek geçen süre)
  TahminUzlastirma.prototype.yumusat = function (dtMs) {
    var s = Math.exp(-Math.max(0, dtMs) / PARAMS.ARA_DUZELTME_MS);
    this.sapX *= s; this.sapY *= s;
    if (Math.abs(this.sapX) < 0.05) this.sapX = 0;
    if (Math.abs(this.sapY) < 0.05) this.sapY = 0;
  };
  TahminUzlastirma.prototype.gorunen = function () { return { x: this.o.x + this.sapX, y: this.o.y + this.sapY }; };

  // ---- (b) Gecikmeli ara değerleme tamponu -------------------------------------------------------------------------------
  // Zaman çizgisi: sunucu zamanı = tick × 1000 / tickHz. Geliş zamanı ile sunucu zamanı arasındaki fark (ofset) en küçük örneğe
  // hızlı inen, yukarı yavaş çıkan bir süzgeçle kestirilir; çizim zamanı = şimdi − ofset − gecikme. Gecikme en az ARA_GECIKME_MS,
  // iki anlık görüntü aralığının iki katından ve titreme kestiriminden küçük olamaz, en çok ARA_GECIKME_TAVAN_MS.
  function AraDegerTampon(secenek) {
    secenek = secenek || {};
    this.tickHz = secenek.tickHz || 30;
    this.gecikmeMin = secenek.gecikmeMs || PARAMS.ARA_GECIKME_MS;
    this.gecikme = this.gecikmeMin;
    this.varlik = new Map();      // id → { tur, bayrak, can, ts: [], x: [], y: [], son: sunucuMs, silZaman }
    this.ofset = null; this.titreme = 0; this.aralik = 50; this.sonSunucuMs = -1;
    this.sonTick = -1;
  }
  AraDegerTampon.prototype.ekle = function (g, aliciMs) {
    var sunMs = g.tick * 1000 / this.tickHz, e, i, v, id;
    var fark = aliciMs - sunMs;
    if (this.ofset === null || fark < this.ofset) this.ofset = fark;      // daha hızlı gelen örnek: ofset hemen iner
    else this.ofset += (fark - this.ofset) * 0.02;                         // yukarı yavaş
    this.titreme += (Math.abs(fark - this.ofset) - this.titreme) * 0.1;
    if (this.sonSunucuMs >= 0) this.aralik += ((sunMs - this.sonSunucuMs) - this.aralik) * 0.1;
    this.sonSunucuMs = sunMs; this.sonTick = g.tick;
    var hedef = Math.max(this.gecikmeMin, 2 * this.aralik + 2 * this.titreme);
    this.gecikme = Math.min(PARAMS.ARA_GECIKME_TAVAN_MS, hedef);

    var gorulen = new Set();
    for (i = 0; i < g.varliklar.length; i++) {
      v = g.varliklar[i]; gorulen.add(v.kimlik);
      e = this.varlik.get(v.kimlik);
      if (!e) { e = { tur: v.tur, bayrak: v.bayrak, can: v.can, ts: [], x: [], y: [], silZaman: Infinity }; this.varlik.set(v.kimlik, e); }
      e.tur = v.tur; e.bayrak = v.bayrak; e.can = v.can; e.silZaman = Infinity;
      this._ornek(e, sunMs, v.x, v.y);
    }
    // silinenler: görüntü zamanı o ana gelince kalkar
    for (i = 0; i < g.silinen.length; i++) { e = this.varlik.get(g.silinen[i]); if (e && e.silZaman === Infinity) e.silZaman = sunMs; }
    if (g.anahtar) { // tam liste: içinde olmayan varlıklar silinmiştir
      this.varlik.forEach(function (e2, id2) { if (!gorulen.has(id2) && e2.silZaman === Infinity) e2.silZaman = sunMs; });
    } else if (g.delta) { // delta: listede olmayan varlık DEĞİŞMEMİŞTİR → aynı konumda örnek (hız sıfır kalsın)
      this.varlik.forEach(function (e3, id3) {
        if (!gorulen.has(id3) && e3.silZaman === Infinity) this._ornek(e3, sunMs, e3.x[e3.x.length - 1], e3.y[e3.y.length - 1]);
      }, this);
    }
  };
  AraDegerTampon.prototype._ornek = function (e, ts, x, y) {
    var n = e.ts.length;
    if (n && ts <= e.ts[n - 1]) return; // eski ya da yinelenen görüntü
    e.ts.push(ts); e.x.push(x); e.y.push(y);
    if (e.ts.length > PARAMS.GORUNTU_SAYI) { e.ts.shift(); e.x.shift(); e.y.shift(); }
  };
  // Çizim zamanındaki varlıklar: Map id → {tur, bayrak, can, x, y}. Aynı Map yeniden kullanılmaz (çağıran tutabilir).
  AraDegerTampon.prototype.degerle = function (simdiMs) {
    var cikis = new Map();
    if (this.ofset === null) return cikis;
    var rt = simdiMs - this.ofset - this.gecikme;
    var sil = [];
    this.varlik.forEach(function (e, id) {
      if (rt >= e.silZaman) { if (rt > e.silZaman + 2000) sil.push(id); return; }
      var n = e.ts.length;
      if (!n || rt < e.ts[0]) return; // henüz doğmadı (ilk görüntü zamanı gelmedi)
      var x, y;
      if (rt >= e.ts[n - 1]) {        // yeni görüntü gecikti: son hızla ileri kestirim (üstel sönen), en çok ILERI_KESTIRIM_MS
        x = e.x[n - 1]; y = e.y[n - 1];
        if (n >= 2) {
          var h = Math.max(1, e.ts[n - 1] - e.ts[n - 2]);
          var vx = (e.x[n - 1] - e.x[n - 2]) / h, vy = (e.y[n - 1] - e.y[n - 2]) / h;
          if (Math.sqrt(vx * vx * h * h + vy * vy * h * h) <= PARAMS.ISINLA_MESAFE) {
            var k = PARAMS.ILERI_KESTIRIM_MS * (1 - Math.exp(-(rt - e.ts[n - 1]) / PARAMS.ILERI_KESTIRIM_MS));
            x += vx * k; y += vy * k;
          }
        }
      } else {
        var i = n - 2;
        while (i > 0 && e.ts[i] > rt) i--;
        var t0 = e.ts[i], t1 = e.ts[i + 1], u = (rt - t0) / Math.max(1, t1 - t0);
        var dx = e.x[i + 1] - e.x[i], dy = e.y[i + 1] - e.y[i];
        if (Math.sqrt(dx * dx + dy * dy) > PARAMS.ISINLA_MESAFE) { // ışınlanma: ara değerlenmez
          if (u < 0.5) { x = e.x[i]; y = e.y[i]; } else { x = e.x[i + 1]; y = e.y[i + 1]; }
        } else { x = e.x[i] + dx * u; y = e.y[i] + dy * u; }
      }
      cikis.set(id, { tur: e.tur, bayrak: e.bayrak, can: e.can, x: x, y: y });
    });
    for (var j = 0; j < sil.length; j++) this.varlik.delete(sil[j]);
    return cikis;
  };

  return { PARAMS: PARAMS, TahminUzlastirma: TahminUzlastirma, AraDegerTampon: AraDegerTampon };
});
