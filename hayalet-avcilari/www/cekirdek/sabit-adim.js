// SRV1 çekirdek: sabit adım biriktiricisi (PERFORMANS-PLANI.md Aşama D).
// Gerçek geçen süreyi biriktirir; simülasyon her zaman aynı adımla (varsayılan 1/30 sn) ilerler, çizim ara değer katsayısı
// (alfa) ile iki adım arasını boyar. Kare başına en çok `enFazlaAdim` yakalama adımı atılır; geri kalan süre atılır
// (ölüm sarmalı olmasın: sekme arka plandan dönünce yüzlerce adım koşulmaz). Saat dışarıdan verilir (Date/performance yok).
(function (kok, fabrika) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else { kok.Cekirdek = kok.Cekirdek || {}; kok.Cekirdek.sabitAdim = fabrika(); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var EPS = 1e-9;

  // secenek: { adim: 1/30, enFazlaAdim: 5, enBuyukKare: 0.25 (tek kareden en çok bu kadar sn biriktirilir) }
  function olustur(secenek) {
    secenek = secenek || {};
    var adim = secenek.adim > 0 ? secenek.adim : 1 / 30;
    var enFazla = secenek.enFazlaAdim > 0 ? secenek.enFazlaAdim | 0 : 5;
    var enBuyuk = secenek.enBuyukKare > 0 ? secenek.enBuyukKare : 0.25;
    var s = { adim: adim, birikim: 0, alfa: 0, toplamAdim: 0, dusenAdim: 0 };
    // dt: gerçek geçen süre (sn). Dönüş: bu karede koşulacak adım sayısı. s.alfa ∈ [0,1): kalan kesir (çizim ara değeri).
    s.ilerle = function (dt) {
      if (!(dt > 0)) dt = 0;
      if (dt > enBuyuk) dt = enBuyuk;
      s.birikim += dt;
      var n = Math.floor(s.birikim / adim + EPS);
      if (n > enFazla) { // yakalama sınırı: fazlası atılır
        s.dusenAdim += n - enFazla;
        n = enFazla;
        s.birikim = (s.birikim % adim);
      }
      s.birikim -= n * adim;
      if (s.birikim < 0) s.birikim = 0;
      s.alfa = Math.min(1, s.birikim / adim);
      s.toplamAdim += n;
      return n;
    };
    s.sifirla = function () { s.birikim = 0; s.alfa = 0; };
    return s;
  }

  return { olustur: olustur };
});
