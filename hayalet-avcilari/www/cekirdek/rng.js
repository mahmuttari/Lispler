// SRV1 çekirdek: tohumlu, belirlenimli rastgele sayı üreteci (mulberry32).
// Tarayıcıda klasik <script> (window.Cekirdek.rng), Node'da require, Cloudflare Workers'ta import: aynı dosya.
// Math.random, Date, performance YOK: tohum dışarıdan verilir. Yalnız tamsayı işlemleri ve tek bölme kullanıldığı için
// sonuç her motorda (V8, JavaScriptCore, SpiderMonkey) birebir aynıdır.
(function (kok, fabrika) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else { kok.Cekirdek = kok.Cekirdek || {}; kok.Cekirdek.rng = fabrika(); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // Metinden (oda kimliği gibi) 32 bit tohum üretir (xmur3 benzeri karma).
  function tohumdan(metin) {
    var h = 1779033703 ^ metin.length;
    for (var i = 0; i < metin.length; i++) {
      h = Math.imul(h ^ metin.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
  }

  // Durumu dışa aktarılıp geri yüklenebilir üreteç: yaz() → uint32, yukle(uint32).
  function olustur(tohum) {
    var a = tohum >>> 0;
    function sonraki() { // [0, 1)
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      sonraki: sonraki,
      tam: function (n) { return Math.floor(sonraki() * n); },          // [0, n)
      aralik: function (alt, ust) { return alt + sonraki() * (ust - alt); },
      yaz: function () { return a >>> 0; },
      yukle: function (d) { a = d >>> 0; }
    };
  }

  return { olustur: olustur, tohumdan: tohumdan };
});
