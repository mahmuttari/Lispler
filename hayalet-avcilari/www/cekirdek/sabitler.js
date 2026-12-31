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
  // HIZ1 (kullanıcı, 29 Aralık 2026: "Oyun çok hızlı, biraz yavaşlatmalıyız", "Örnek oyunla eşit olan olsun"): BÜTÜN yürüme hızları
  // buradan ayarlanır. Avcılar dört sınıftır (örnek oyunun birimi); HIZ_BIRIM bir birimin px/sn karşılığıdır. Daha hızlı ya da yavaş
  // oyun için YALNIZ HIZ_BIRIM değişir: avcı, hayalet, boss, minyon, elit, araç, birlik ve güdümlü büyü birlikte ölçeklenir.
  // hizOran = yeni / eski hız (eski Kinkin 192 px/sn). Değer değişirse dunya.js SABITLER_SURUMU ve game.js ODA_SURUM da artırılır.
  var HIZ_BIRIM = 106 / 720;
  var HIZ_SINIF = { yavas: 650, normal: 720, hizli: 770, cokHizli: 820 };
  return Object.freeze({
    hizOran: HIZ_BIRIM * HIZ_SINIF.normal / 192,
    avciHiz: Object.freeze({ // px/sn
      yavas: HIZ_BIRIM * HIZ_SINIF.yavas, normal: HIZ_BIRIM * HIZ_SINIF.normal,
      hizli: HIZ_BIRIM * HIZ_SINIF.hizli, cokHizli: HIZ_BIRIM * HIZ_SINIF.cokHizli
    }),
    // Boss vuruşlarının ek uyarı süresi (sn; bum, kanca, vuruş, yelpaze, halka, atılış, meteor, sarmal): yavaşlayan avcı da kaçabilsin
    bossSeyrek: Object.freeze([1, 2, 2, 2, 2]), // BSY1 (31 Aralık 2026, Mahmut: "ilk bölümlerin boss saldırılarını da seyrelt"): bölüm -> boss'un vuruş ve düz mermi aralığının katı; listede olmayan bölüm 1. Can değişmez
    bossUyariEk: Object.freeze([0, 0.1, 0.1, 0.3, 0, 0.55, 0.2, 0.25, 0]),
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
