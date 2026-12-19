// www/cekirdek/sabitler.js
// TEK KAYNAK: Bu dosya, oyun (game.js, yolculuk.js) ve sunucu çekirdeği (dunya.js) için
// ortak sabitlerin tek kaynağıdır. index.html'de game.js'ten ÖNCE her zaman yüklenir.
// Buradaki bir değeri değiştirmek DENGE DEĞİŞİKLİĞİDİR; hem oyunu hem sunucuyu etkiler.
(function (kok, fabrika) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else { kok.Cekirdek = kok.Cekirdek || {}; kok.Cekirdek.sabitler = fabrika(); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  return Object.freeze({
    dunyaW: 1600,
    dunyaH: 1200,
    kenar: 20,
    oyuncuYaricap: 22,
    oluBolge: 0.15,
    dokunulmazSn: 1.2,
    mermiHiz: 480,
    mermiOmur: 1.5,
    mermiDuvarYaricap: 4,
    mermiVurusPay: 6,
    hayaletYaricap: 22
  });
});
