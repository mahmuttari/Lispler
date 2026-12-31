// SRV1 çekirdek: İKİLİ ağ protokolü (DataView, küçük-uçlu). Sağlayıcıdan bağımsız: yalnız Uint8Array üretir/okur.
// Her ileti: [tür u8] + gövde. Sürüm: HOSGELDIN/KATIL iletilerinde SURUM (protokol) ve sabitler sürümü taşınır.
//
//  KATIL      c→s  [1][surum u8][sabitSurum u16][karakter u8][kip u8][etiket u32]  = 10 bayt (eski 5..9 bayt: kip=0, etiket=0)
//  HOSGELDIN  s→c  [2][surum u8][sabitSurum u16][kimlik u16][tohum u32][tick u32][tickHz u8][goruntuHz u8][dunyaW u16][dunyaH u16][kip u8] = 21 bayt
//  AYRIL      c→s  [3]
//  GIRDI      c→s  [4][n u8] n×{ sira u16, istemciTick u16, hx i8, hy i8, aci u16, dugme u8 }  (son n girdi: kayba karşı yinelenir)
//  GORUNTU    s→c  [5][bayrak u8][tick u32][ackN u8][silN u8][varN u16] ackN×{kimlik u16, sira u16} silN×{kimlik u16}
//                  varN×{ kimlik u16, tur u8, bayrak u8, x u16, y u16, can u8 }
//                  bayrak: bit0 = delta, bit1 = anahtar (tam liste), bit4-7 = konum ölçeği (x = q / 2^olcek)
//  PING       c→s  [6][istemciMs u32]
//  PONG       s→c  [7][istemciMs u32][tick u32]
//  OLAY       s→c  [8][tur u8][a u16][b u16][tick u32]
//  RED        s→c  [9][kod u8]
//  LISTE      s→c  [10][n u8] n×{ kimlik u16, etiket u32 }
//  AYAR       c→s  [11][hiz16 u16][bayrak u8]  hiz (px/sn) = hiz16 / 16 ; bayrak bit0 = SEYIRCI, bit1 = SU_BAGISIK, bit2 = GORUNMEZ, bit3 = HASARSIZ
//  ISINLA     c→s  [12][sira u16][x f32][y f32]  = 11 bayt
//  HARITA     c→s  [13][kimlik u32][parca u8][parcaSayisi u8][dunyaW u16][dunyaH u16][hucre u8][veri ...]  başlık 12 bayt, veri en çok 3000 bayt
//  HARITA_DURUM s→c [14][kimlik u32]  (0 = sunucuda harita yok)
//  SRV8 (SURUM 3, OYUN kipi: hayalet + mermi + temas kararı sunucuda):
//  ATES       c→s  [15][n u8] n×{ sira u16, dx i8, dy i8, aci u16, hiz u16, omur u8 (sn × 50), hasar u16 (× 64) }  (düz mermi; dx, dy: namlunun oyuncuya göre yeri)
//  VURUS      c→s  [16][n u8] n×{ kimlik u16, hasar u16 (× 64) }  (özel silah / güç hasarı bildirimi; sunucu sınırlar)
//  BOLUM      c→s  [17][bolum u8][bayrak u8]  bayrak bit0 = DOGUM (hayalet doğsun), bit1 = HAYALET (hayaletler sunucuda)
//  OYUN_DURUM s→c  [18][bolum u8][bayrak u8]  (değişince ve katılınca)
//  OLAY türleri: 1 HAYALET_OLDU (a hayalet, b öldüren oyuncu), 2 OYUNCU_VURULDU (a oyuncu, b hayalet), 5 HAYALET_VURULDU (a hayalet, b vuran), 6 DMERMI_BITTI (a düşman mermisi kimliği, b neden: 1 oyuncuya değdi, 2 oyuncu vurdu, 3 patladı/indi, 4 can düştü (mermi yaşıyor), 5 söndü/ufalandı) // SRV12
//  DMERMI     s→c  [19][olcek u8][tick u32][n u8] n×{ kimlik u16, tur u8, sahip u16, x u16, y u16, a u16, b u16, omur u8 }  (x, y: konumKodla(v, olcek); a, b ham u16; omur = sn × 25) // SRV10
//  DMERMI a, b tür başına: DUZ(0)/BUYU(3) a = açı (2π = 65536), b = hız px/sn; PARABOL(2) x, y = yer izdüşümü, a = hedef x, b = hedef y, omur = kalan uçuş sn // SRV12
//  TOP(4) a = açı, b = hız + 4096 × can (hız = b & 4095, can = b >> 12); DINAMIT(5) a = geçen fitil (ms), b = toplam fitil (ms), omur = kalan fitil // SRV12
//  Sunucu BUYU ve TOP kayıtlarını aynı kimlikle yeniden yollayabilir (güncelleme); VURUS kimliği düşman mermisi ise hasar KODDUR: < 8 mermi vuruşu, ≥ 8 yok et // SRV12
//  GORUS      c→s  [20][w u16][h u16]  = 5 bayt // SRV10
//  Harita hücresi 3 bit: bit0 duvar (oyuncu/hayalet yarıçapı işlenmiş), bit1 su, bit2 mermi duvarı (4 px yarıçap)
(function (kok, fabrika) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else { kok.Cekirdek = kok.Cekirdek || {}; kok.Cekirdek.protokol = fabrika(); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var LE = true;
  var SURUM = 8; // SRV15
  var TUR = { KATIL: 1, HOSGELDIN: 2, AYRIL: 3, GIRDI: 4, GORUNTU: 5, PING: 6, PONG: 7, OLAY: 8, RED: 9,
    LISTE: 10, AYAR: 11, ISINLA: 12, HARITA: 13, HARITA_DURUM: 14, ATES: 15, VURUS: 16, BOLUM: 17, OYUN_DURUM: 18, DMERMI: 19, GORUS: 20, YOLCULUK: 21, YOL_DURUM: 22, YOL_SAYAC: 23, ITME: 24, DONDUR: 25, TOTEM: 26, BOSS_DOG: 27, BOSS_DURUM: 28, CAN: 29, BSALDIRI: 30 }; // SRV15
  var VARLIK = { OYUNCU: 1, HAYALET: 2, MERMI: 3 };
  var DUGME = { ATES: 1 };
  var OLAY = { HAYALET_OLDU: 1, OYUNCU_VURULDU: 2, OYUNCU_OLDU: 3, OYUNCU_CANLANDI: 4, HAYALET_VURULDU: 5, DMERMI_BITTI: 6, KANCA: 8 }; // SRV15
  var RED = { SURUM: 1, DOLU: 2, GECERSIZ: 3 };
  var KIP = { PROTOTIP: 0, HAREKET: 1, OYUN: 2 };
  var AYAR_BAYRAK = { SEYIRCI: 1, SU_BAGISIK: 2, GORUNMEZ: 4, HASARSIZ: 8, KASIRGA: 16, KENIT: 32 }; // SRV15
  var HUCRE = { DUVAR: 1, SU: 2, MERMI: 4, BOSS: 8, LAV: 16 }; // SRV15
  var OYUN_BAYRAK = { DOGUM: 1, HAYALET: 2, YOLCULUK: 4 }; // SRV13
  var ATES_EN_COK = 16, ATES_BOY = 11, VURUS_EN_COK = 32;
  var HAYALET_BAYRAK = { BOSS: 1, ATICI: 2, BOLGE_KAYDIR: 2, BOLGE_MASKE: 28, CIKIS: 32, DONUK: 64, KUCUK: 128 }; // SRV15
  var BOSS_BAYRAK = { KALKAN: 1, OFKE: 2, YENILDI: 4 }; // SRV15
  var BOSS_DOG_BAYRAK = { BUYUK: 1 }; // SRV15
  var CAN_NEDEN = { HASAR: 1, IYILESME: 2, IADE: 3, DOGUS: 4, ESITLEME: 5 }; // SRV15
  var DMERMI_TUR = { DUZ: 0, BOSS: 1, PARABOL: 2, BUYU: 3, TOP: 4, DINAMIT: 5 }; // SRV10
  var DMERMI_EN_COK = 32, DMERMI_BASLIK = 7, DMERMI_BOY = 14; // SRV10
  var DMERMI_NEDEN = { DEGDI: 1, VURULDU: 2, PATLADI: 3, CAN: 4, SONDU: 5 }; // SRV12
  var HARITA_BASLIK = 12;
  var HARITA_PARCA_EN_COK = 3000;
  var IZGARA_EN_COK = 1600000; // ULK1
  var GIRDI_EN_COK = 8;          // bir iletideki en çok girdi
  var GIRDI_BOY = 9;
  var VARLIK_BOY = 9;
  var GORUNTU_BASLIK = 10;
  var BAYRAK = { OLU: 1, ATES: 2, DOKUNULMAZ: 4 }; // oyuncu varlığı; hayalet: bit0 = boss (ilerisi için)

  function tur(u8) { return u8.length ? u8[0] : 0; }

  // x = q / 2^olcek: dünyanın büyük kenarı 16 bite sığacak en büyük ikinin kuvveti (1600 px → 32: 1/32 px çözünürlük)
  function olcekBit(dunyaW, dunyaH) {
    var m = Math.max(dunyaW, dunyaH), b = 0;
    while (b < 15 && m * Math.pow(2, b + 1) <= 65535) b++;
    return b;
  }
  function konumKodla(v, bit) {
    var q = Math.round(v * (1 << bit));
    return q < 0 ? 0 : q > 65535 ? 65535 : q;
  }
  function aciKodla(rad) { // radyan → u16 (2π = 65536)
    var t = rad / (2 * Math.PI);
    t -= Math.floor(t);
    return Math.round(t * 65536) & 0xffff;
  }
  function aciCoz(u16) { return u16 / 65536 * 2 * Math.PI; }
  function sayiKirp(v, alt, ust) { v = Math.round(v); return v < alt ? alt : v > ust ? ust : v; }
  // u16 sıra numarası, sarmalı karşılaştırma: a, b'den yeniyse > 0
  function siraFark(a, b) { return ((a - b) << 16) >> 16; }

  function katilYaz(o) {
    var u = new Uint8Array(10), v = new DataView(u.buffer);
    u[0] = TUR.KATIL; u[1] = SURUM; v.setUint16(2, o.sabitSurum | 0, LE); u[4] = (o.karakter | 0) & 255;
    u[5] = (o.kip | 0) & 255; v.setUint32(6, o.etiket >>> 0, LE);
    return u;
  }
  function katilOku(u) {
    if (u.length < 5) return null;
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength);
    var kip = 0, etiket = 0;
    if (u.length >= 10) { kip = u[5]; etiket = v.getUint32(6, LE); }
    return { surum: u[1], sabitSurum: v.getUint16(2, LE), karakter: u[4], kip: kip, etiket: etiket };
  }

  function hosgeldinYaz(o) {
    var u = new Uint8Array(21), v = new DataView(u.buffer);
    u[0] = TUR.HOSGELDIN; u[1] = SURUM; v.setUint16(2, o.sabitSurum | 0, LE); v.setUint16(4, o.kimlik, LE);
    v.setUint32(6, o.tohum >>> 0, LE); v.setUint32(10, o.tick >>> 0, LE);
    u[14] = o.tickHz; u[15] = o.goruntuHz; v.setUint16(16, o.dunyaW, LE); v.setUint16(18, o.dunyaH, LE);
    u[20] = (o.kip | 0) & 255;
    return u;
  }
  function hosgeldinOku(u) {
    if (u.length < 20) return null;
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength);
    return { surum: u[1], sabitSurum: v.getUint16(2, LE), kimlik: v.getUint16(4, LE), tohum: v.getUint32(6, LE), tick: v.getUint32(10, LE),
      tickHz: u[14], goruntuHz: u[15], dunyaW: v.getUint16(16, LE), dunyaH: v.getUint16(18, LE),
      kip: u.length >= 21 ? u[20] : 0 };
  }

  function ayrilYaz() { return new Uint8Array([TUR.AYRIL]); }

  // liste: [{ sira, istemciTick, hx, hy, aci (u16), dugme }], en yeni sonda
  function girdiYaz(liste) {
    var n = Math.min(liste.length, GIRDI_EN_COK), ilk = liste.length - n;
    var u = new Uint8Array(2 + n * GIRDI_BOY), v = new DataView(u.buffer);
    u[0] = TUR.GIRDI; u[1] = n;
    for (var i = 0; i < n; i++) {
      var g = liste[ilk + i], o = 2 + i * GIRDI_BOY;
      v.setUint16(o, g.sira & 0xffff, LE); v.setUint16(o + 2, g.istemciTick & 0xffff, LE);
      v.setInt8(o + 4, sayiKirp(g.hx, -128, 127)); v.setInt8(o + 5, sayiKirp(g.hy, -128, 127));
      v.setUint16(o + 6, g.aci & 0xffff, LE); u[o + 8] = g.dugme & 255;
    }
    return u;
  }
  function girdiOku(u) {
    if (u.length < 2) return null;
    var n = u[1];
    if (n > GIRDI_EN_COK || u.length < 2 + n * GIRDI_BOY) return null;
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength), r = [];
    for (var i = 0; i < n; i++) {
      var o = 2 + i * GIRDI_BOY;
      r.push({ sira: v.getUint16(o, LE), istemciTick: v.getUint16(o + 2, LE), hx: v.getInt8(o + 4), hy: v.getInt8(o + 5),
        aci: v.getUint16(o + 6, LE), dugme: u[o + 8] });
    }
    return r;
  }

  // g: { tick, delta, anahtar, olcek, ack: [{kimlik, sira}], silinen: [kimlik], varliklar: [{kimlik, tur, bayrak, x, y, can}] }
  // x, y dünya birimi (px); olcek yoksa 5 (1/32). Dönüş: Uint8Array
  function goruntuYaz(g) {
    var bit = g.olcek === undefined ? 5 : g.olcek;
    var ack = g.ack || [], sil = g.silinen || [], var_ = g.varliklar || [];
    var boy = GORUNTU_BASLIK + ack.length * 4 + sil.length * 2 + var_.length * VARLIK_BOY;
    var u = new Uint8Array(boy), v = new DataView(u.buffer), o = 0, i;
    u[0] = TUR.GORUNTU; u[1] = (g.delta ? 1 : 0) | (g.anahtar ? 2 : 0) | ((bit & 15) << 4);
    v.setUint32(2, g.tick >>> 0, LE); u[6] = ack.length; u[7] = sil.length; v.setUint16(8, var_.length, LE);
    o = GORUNTU_BASLIK;
    for (i = 0; i < ack.length; i++, o += 4) { v.setUint16(o, ack[i].kimlik, LE); v.setUint16(o + 2, ack[i].sira & 0xffff, LE); }
    for (i = 0; i < sil.length; i++, o += 2) v.setUint16(o, sil[i], LE);
    for (i = 0; i < var_.length; i++, o += VARLIK_BOY) {
      var e = var_[i];
      v.setUint16(o, e.kimlik, LE); u[o + 2] = e.tur; u[o + 3] = e.bayrak & 255;
      v.setUint16(o + 4, konumKodla(e.x, bit), LE); v.setUint16(o + 6, konumKodla(e.y, bit), LE);
      u[o + 8] = sayiKirp(e.can, 0, 255);
    }
    return u;
  }
  function goruntuOku(u) {
    if (u.length < GORUNTU_BASLIK || u[0] !== TUR.GORUNTU) return null;
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength);
    var bit = u[1] >> 4, k = 1 / (1 << bit);
    var nAck = u[6], nSil = u[7], nVar = v.getUint16(8, LE);
    if (u.length < GORUNTU_BASLIK + nAck * 4 + nSil * 2 + nVar * VARLIK_BOY) return null;
    var g = { tick: v.getUint32(2, LE), delta: !!(u[1] & 1), anahtar: !!(u[1] & 2), olcek: bit, ack: [], silinen: [], varliklar: [] };
    var o = GORUNTU_BASLIK, i;
    for (i = 0; i < nAck; i++, o += 4) g.ack.push({ kimlik: v.getUint16(o, LE), sira: v.getUint16(o + 2, LE) });
    for (i = 0; i < nSil; i++, o += 2) g.silinen.push(v.getUint16(o, LE));
    for (i = 0; i < nVar; i++, o += VARLIK_BOY) {
      g.varliklar.push({ kimlik: v.getUint16(o, LE), tur: u[o + 2], bayrak: u[o + 3], x: v.getUint16(o + 4, LE) * k, y: v.getUint16(o + 6, LE) * k, can: u[o + 8] });
    }
    return g;
  }

  function atesYaz(liste) {
    var n = Math.min(liste.length, ATES_EN_COK), ilk = liste.length - n;
    var u = new Uint8Array(2 + n * ATES_BOY), v = new DataView(u.buffer);
    u[0] = TUR.ATES; u[1] = n;
    for (var i = 0; i < n; i++) {
      var a = liste[ilk + i], o = 2 + i * ATES_BOY;
      v.setUint16(o, a.sira & 0xffff, LE);
      v.setInt8(o + 2, sayiKirp(a.dx, -127, 127));
      v.setInt8(o + 3, sayiKirp(a.dy, -127, 127));
      v.setUint16(o + 4, a.aci & 0xffff, LE);
      v.setUint16(o + 6, sayiKirp(a.hiz, 0, 65535), LE);
      u[o + 8] = sayiKirp(a.omur * 50, 1, 255);
      v.setUint16(o + 9, sayiKirp(a.hasar * 64, 1, 65535), LE);
    }
    return u;
  }
  function atesOku(u) {
    if (u.length < 2) return null;
    var n = u[1];
    if (n > ATES_EN_COK || u.length < 2 + n * ATES_BOY) return null;
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength), cikis = [];
    for (var i = 0; i < n; i++) {
      var o = 2 + i * ATES_BOY;
      cikis.push({
        sira: v.getUint16(o, LE),
        dx: v.getInt8(o + 2),
        dy: v.getInt8(o + 3),
        aci: v.getUint16(o + 4, LE),
        hiz: v.getUint16(o + 6, LE),
        omur: u[o + 8] / 50,
        hasar: v.getUint16(o + 9, LE) / 64
      });
    }
    return cikis;
  }
  function vurusYaz(liste) {
    var n = Math.min(liste.length, VURUS_EN_COK), ilk = liste.length - n;
    var u = new Uint8Array(2 + n * 4), v = new DataView(u.buffer);
    u[0] = TUR.VURUS; u[1] = n;
    for (var i = 0; i < n; i++) {
      var h = liste[ilk + i], o = 2 + i * 4;
      v.setUint16(o, h.kimlik & 0xffff, LE);
      v.setUint16(o + 2, sayiKirp(h.hasar * 64, 1, 65535), LE);
    }
    return u;
  }
  function vurusOku(u) {
    if (u.length < 2) return null;
    var n = u[1];
    if (n > VURUS_EN_COK || u.length < 2 + n * 4) return null;
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength), cikis = [];
    for (var i = 0; i < n; i++) {
      var o = 2 + i * 4;
      cikis.push({ kimlik: v.getUint16(o, LE), hasar: v.getUint16(o + 2, LE) / 64 });
    }
    return cikis;
  }
  function bolumYaz(o) {
    var u = new Uint8Array(3);
    u[0] = TUR.BOLUM;
    u[1] = sayiKirp(o.bolum, 0, 255);
    u[2] = sayiKirp(o.bayrak, 0, 255);
    return u;
  }
  function bolumOku(u) {
    if (u.length < 3) return null;
    return { bolum: u[1], bayrak: u[2] };
  }
  function oyunDurumYaz(o) {
    var u = new Uint8Array(3);
    u[0] = TUR.OYUN_DURUM;
    u[1] = sayiKirp(o.bolum, 0, 255);
    u[2] = sayiKirp(o.bayrak, 0, 255);
    return u;
  }
  function oyunDurumOku(u) {
    if (u.length < 3) return null;
    return { bolum: u[1], bayrak: u[2] };
  }
  function dmermiYaz(o) { // SRV10
    var liste = o.liste || []; // SRV10
    var n = Math.min(liste.length, DMERMI_EN_COK), ilk = liste.length - n; // SRV10
    var u = new Uint8Array(DMERMI_BASLIK + n * DMERMI_BOY), v = new DataView(u.buffer); // SRV10
    u[0] = TUR.DMERMI; u[1] = o.olcek === undefined ? 5 : (o.olcek & 15); // SRV10
    v.setUint32(2, o.tick >>> 0, LE); u[6] = n; // SRV10
    for (var i = 0; i < n; i++) { // SRV10
      var m = liste[ilk + i], p = DMERMI_BASLIK + i * DMERMI_BOY; // SRV10
      v.setUint16(p, m.kimlik & 0xffff, LE); // SRV10
      u[p + 2] = m.tur & 255; // SRV10
      v.setUint16(p + 3, m.sahip & 0xffff, LE); // SRV10
      v.setUint16(p + 5, konumKodla(m.x, u[1]), LE); // SRV10
      v.setUint16(p + 7, konumKodla(m.y, u[1]), LE); // SRV10
      v.setUint16(p + 9, sayiKirp(m.a, 0, 65535), LE); // SRV10
      v.setUint16(p + 11, sayiKirp(m.b, 0, 65535), LE); // SRV10
      u[p + 13] = sayiKirp(m.omur * 25, 1, 255); // SRV10
    } // SRV10
    return u; // SRV10
  } // SRV10
  function dmermiOku(u) { // SRV10
    if (u.length < DMERMI_BASLIK || u[0] !== TUR.DMERMI) return null; // SRV10
    var n = u[6]; // SRV10
    if (n > DMERMI_EN_COK || u.length < DMERMI_BASLIK + n * DMERMI_BOY) return null; // SRV10
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength); // SRV10
    var bit = u[1] & 15, k = 1 / (1 << bit); // SRV10
    var cikis = { tick: v.getUint32(2, LE), olcek: bit, liste: [] }; // SRV10
    for (var i = 0; i < n; i++) { // SRV10
      var p = DMERMI_BASLIK + i * DMERMI_BOY; // SRV10
      cikis.liste.push({ // SRV10
        kimlik: v.getUint16(p, LE), // SRV10
        tur: u[p + 2], // SRV10
        sahip: v.getUint16(p + 3, LE), // SRV10
        x: v.getUint16(p + 5, LE) * k, // SRV10
        y: v.getUint16(p + 7, LE) * k, // SRV10
        a: v.getUint16(p + 9, LE), // SRV10
        b: v.getUint16(p + 11, LE), // SRV10
        omur: u[p + 13] / 25 // SRV10
      }); // SRV10
    } // SRV10
    return cikis; // SRV10
  } // SRV10
  function gorusYaz(o) { // SRV10
    var u = new Uint8Array(5), v = new DataView(u.buffer); // SRV10
    u[0] = TUR.GORUS; // SRV10
    v.setUint16(1, sayiKirp(o.w, 0, 65535), LE); // SRV10
    v.setUint16(3, sayiKirp(o.h, 0, 65535), LE); // SRV10
    return u; // SRV10
  } // SRV10
  function gorusOku(u) { // SRV10
    if (u.length < 5 || u[0] !== TUR.GORUS) return null; // SRV10
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength); // SRV10
    return { w: v.getUint16(1, LE), h: v.getUint16(3, LE) }; // SRV10
  } // SRV10
  function pingYaz(ms) { var u = new Uint8Array(5); u[0] = TUR.PING; new DataView(u.buffer).setUint32(1, ms >>> 0, LE); return u; }
  function pingOku(u) { return u.length >= 5 ? new DataView(u.buffer, u.byteOffset, u.byteLength).getUint32(1, LE) : null; }
  function pongYaz(ms, tick) { var u = new Uint8Array(9), v = new DataView(u.buffer); u[0] = TUR.PONG; v.setUint32(1, ms >>> 0, LE); v.setUint32(5, tick >>> 0, LE); return u; }
  function pongOku(u) {
    if (u.length < 9) return null;
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength);
    return { ms: v.getUint32(1, LE), tick: v.getUint32(5, LE) };
  }
  function olayYaz(o) {
    var u = new Uint8Array(10), v = new DataView(u.buffer);
    u[0] = TUR.OLAY; u[1] = o.tur; v.setUint16(2, o.a | 0, LE); v.setUint16(4, o.b | 0, LE); v.setUint32(6, o.tick >>> 0, LE);
    return u;
  }
  function olayOku(u) {
    if (u.length < 10) return null;
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength);
    return { tur: u[1], a: v.getUint16(2, LE), b: v.getUint16(4, LE), tick: v.getUint32(6, LE) };
  }
  function redYaz(kod) { return new Uint8Array([TUR.RED, kod]); }

  // LISTE: [{ kimlik, etiket }]
  function listeYaz(liste) {
    var n = liste.length > 255 ? 255 : liste.length;
    var u = new Uint8Array(2 + n * 6), v = new DataView(u.buffer);
    u[0] = TUR.LISTE; u[1] = n;
    for (var i = 0; i < n; i++) {
      var o = 2 + i * 6;
      v.setUint16(o, liste[i].kimlik, LE); v.setUint32(o + 2, liste[i].etiket >>> 0, LE);
    }
    return u;
  }
  function listeOku(u) {
    if (u.length < 2) return null;
    var n = u[1];
    if (u.length < 2 + n * 6) return null;
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength), r = [];
    for (var i = 0; i < n; i++) {
      var o = 2 + i * 6;
      r.push({ kimlik: v.getUint16(o, LE), etiket: v.getUint32(o + 2, LE) });
    }
    return r;
  }

  // AYAR: { hiz, bayrak }
  function ayarYaz(o) {
    var u = new Uint8Array(4), v = new DataView(u.buffer);
    var h = Math.round((o.hiz || 0) * 16);
    h = h < 0 ? 0 : h > 65535 ? 65535 : h;
    u[0] = TUR.AYAR; v.setUint16(1, h, LE); u[3] = (o.bayrak | 0) & 255; // SRV14
    return u;
  }
  function ayarOku(u) {
    if (u.length < 4) return null;
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength);
    return { hiz: v.getUint16(1, LE) / 16, bayrak: u[3] };
  }

  // ISINLA: { sira, x, y }
  function isinlaYaz(o) {
    var u = new Uint8Array(11), v = new DataView(u.buffer);
    u[0] = TUR.ISINLA; v.setUint16(1, o.sira & 0xffff, LE); v.setFloat32(3, o.x, LE); v.setFloat32(7, o.y, LE);
    return u;
  }
  function isinlaOku(u) {
    if (u.length < 11) return null;
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength);
    var x = v.getFloat32(3, LE), y = v.getFloat32(7, LE);
    if (!isFinite(x) || !isFinite(y)) return null;
    return { sira: v.getUint16(1, LE), x: x, y: y };
  }

  // HARITA: { kimlik, parca, parcaSayisi, dunyaW, dunyaH, hucre, veri }
  function haritaYaz(o) {
    var veri = o.veri || new Uint8Array(0);
    var u = new Uint8Array(HARITA_BASLIK + veri.length), v = new DataView(u.buffer);
    u[0] = TUR.HARITA; v.setUint32(1, o.kimlik >>> 0, LE); u[5] = o.parca & 255; u[6] = o.parcaSayisi & 255;
    v.setUint16(7, o.dunyaW, LE); v.setUint16(9, o.dunyaH, LE); u[11] = o.hucre & 255;
    u.set(veri, HARITA_BASLIK);
    return u;
  }
  function haritaOku(u) {
    if (u.length < HARITA_BASLIK) return null;
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength);
    var parca = u[5], parcaSayisi = u[6];
    if (parcaSayisi === 0 || parca >= parcaSayisi) return null;
    var veri = u.slice(HARITA_BASLIK);
    if (veri.length > HARITA_PARCA_EN_COK) return null;
    return { kimlik: v.getUint32(1, LE), parca: parca, parcaSayisi: parcaSayisi,
      dunyaW: v.getUint16(7, LE), dunyaH: v.getUint16(9, LE), hucre: u[11], veri: veri };
  }

  function haritaDurumYaz(kimlik) {
    var u = new Uint8Array(5), v = new DataView(u.buffer);
    u[0] = TUR.HARITA_DURUM; v.setUint32(1, kimlik >>> 0, LE);
    return u;
  }
  function haritaDurumOku(u) {
    if (u.length < 5) return null;
    return new DataView(u.buffer, u.byteOffset, u.byteLength).getUint32(1, LE);
  }

  // FNV-1a 32 bit: her charCodeAt için önce alt bayt sonra üst bayt
  function etiketUret(metin) {
    var h = 0x811c9dc5, s = String(metin), i, c;
    for (i = 0; i < s.length; i++) {
      c = s.charCodeAt(i);
      h = Math.imul(h ^ (c & 255), 16777619);
      h = Math.imul(h ^ ((c >>> 8) & 255), 16777619);
    }
    h = h >>> 0;
    return h === 0 ? 1 : h;
  }

  function izgaraOzet(dunyaW, dunyaH, hucre, veri) {
    var h = 0x811c9dc5, i;
    h = Math.imul(h ^ (dunyaW & 255), 16777619);
    h = Math.imul(h ^ ((dunyaW >>> 8) & 255), 16777619);
    h = Math.imul(h ^ (dunyaH & 255), 16777619);
    h = Math.imul(h ^ ((dunyaH >>> 8) & 255), 16777619);
    h = Math.imul(h ^ (hucre & 255), 16777619);
    for (i = 0; i < veri.length; i++) h = Math.imul(h ^ (veri[i] & 255), 16777619);
    h = h >>> 0;
    return h === 0 ? 1 : h;
  }

  // RLE: art arda aynı değerli (0..31) L >= 1 hücre. m = L - 1. // SRV15
  function izgaraKodla(veri) { // SRV15
    var parcalar = [], i = 0, n = veri.length;
    while (i < n) {
      var deger = veri[i] & 31, L = 1;
      while (i + L < n && (veri[i + L] & 31) === deger) L++;
      var m = L - 1;
      parcalar.push((deger & 31) | ((m & 3) << 5) | (m > 3 ? 0x80 : 0));
      var kalan = Math.floor(m / 4);
      while (kalan > 0) {
        parcalar.push((kalan & 127) | (kalan > 127 ? 0x80 : 0));
        kalan = Math.floor(kalan / 128);
      }
      i += L;
    }
    return new Uint8Array(parcalar);
  }

  function izgaraCoz(u, hucreSayisi) { // SRV15
    if (hucreSayisi < 1 || hucreSayisi > IZGARA_EN_COK) return null;
    var cikis = new Uint8Array(hucreSayisi);
    var i = 0, o = 0, n = u.length;
    while (i < n) {
      var b = u[i++];
      var deger = b & 31;
      var m = (b >>> 5) & 3;
      if (b & 0x80) {
        var kaydir = 2, devam = true;
        while (devam) {
          if (i >= n) return null;
          var kb = u[i++];
          m += (kb & 127) * Math.pow(2, kaydir);
          kaydir += 7;
          devam = !!(kb & 0x80);
          if (kaydir > 34) return null;
        }
      }
      var L = m + 1;
      if (o + L > hucreSayisi) return null;
      for (var j = 0; j < L; j++) cikis[o++] = deger;
    }
    if (o !== hucreSayisi) return null;
    return cikis;
  }

  function u16Yaz(u, o, v) { v = sayiKirp(v || 0, 0, 65535); u[o] = v & 255; u[o + 1] = v >> 8; return o + 2; } // SRV13: küçük-uçlu (LE)
  function u16Oku(u, o) { return u[o] | (u[o + 1] << 8); } // SRV13
  var YOL_SINIR_BAYT = 6 * 129 * 2; // EGK1: YOLCULUK iletisinin isteğe bağlı eki (eğik bölme sınırları)
  function yolculukYaz(o) { // SRV13
    var yuvalar = o.yuvalar || [];
    var bolgeler = o.bolgeler || [];
    var n = Math.min(yuvalar.length, 64); // SRV13: okuyucu 64'ten çoğunu reddeder
    var sn = o.sinirlar && o.sinirlar.length === 6 ? YOL_SINIR_BAYT : 0; // EGK1
    var u = new Uint8Array(4 + 7 * 10 + n * 7 + sn);
    var o2 = 0;
    u[o2++] = TUR.YOLCULUK;
    o2 = u16Yaz(u, o2, o.kurulum);
    u[o2++] = sayiKirp(n, 0, 255);
    for (var i = 0; i < 7; i++) {
      var b = bolgeler[i] || {};
      o2 = u16Yaz(u, o2, b.zx0);
      o2 = u16Yaz(u, o2, b.zx1);
      o2 = u16Yaz(u, o2, b.dx0);
      o2 = u16Yaz(u, o2, b.dx1);
      o2 = u16Yaz(u, o2, b.kota);
    }
    for (var j = 0; j < n; j++) {
      var y = yuvalar[j] || {};
      o2 = u16Yaz(u, o2, y.x);
      o2 = u16Yaz(u, o2, y.y);
      u[o2++] = sayiKirp(y.r, 0, 255);
      u[o2++] = sayiKirp(y.bolge, 0, 255);
    }
    if (sn) for (var a = 0; a < 6; a++) for (var c = 0; c < 129; c++) o2 = u16Yaz(u, o2, o.sinirlar[a][c]); // EGK1
    return u;
  }
  function yolculukOku(u) { // SRV13
    if (!u || u.length < 4) return null;
    if (u[0] !== TUR.YOLCULUK) return null;
    var kurulum = u16Oku(u, 1); // SRV13: [21][kurulum u16][yuvaSay u8]
    var n = u[3];
    if (n > 64) return null;
    var ek = u.length === 4 + 7 * 10 + n * 7 + YOL_SINIR_BAYT; // EGK1
    if (!ek && u.length !== 4 + 7 * 10 + n * 7) return null;
    var o = 4;
    var bolgeler = [];
    for (var i = 0; i < 7; i++) {
      var b = {};
      b.zx0 = u16Oku(u, o); o += 2;
      b.zx1 = u16Oku(u, o); o += 2;
      b.dx0 = u16Oku(u, o); o += 2;
      b.dx1 = u16Oku(u, o); o += 2;
      b.kota = u16Oku(u, o); o += 2;
      bolgeler.push(b);
    }
    var yuvalar = [];
    for (var j = 0; j < n; j++) {
      var y = {};
      y.x = u16Oku(u, o); o += 2;
      y.y = u16Oku(u, o); o += 2;
      y.r = u[o++];
      y.bolge = u[o++];
      if (y.bolge < 1 || y.bolge > 7) return null;
      yuvalar.push(y);
    }
    var son = { kurulum: kurulum, bolgeler: bolgeler, yuvalar: yuvalar };
    if (ek) { son.sinirlar = []; for (var a = 0; a < 6; a++) { var dz = []; for (var c = 0; c < 129; c++) { dz.push(u16Oku(u, o)); o += 2; } son.sinirlar.push(dz); } } // EGK1
    return son;
  }
  function yolDurumYaz(o) { // SRV13
    var u = new Uint8Array(5);
    u[0] = TUR.YOL_DURUM;
    u[1] = sayiKirp(o.aktif, 0, 255);
    u[2] = sayiKirp(o.bayrak, 0, 255);
    u[3] = sayiKirp(o.kopru, 0, 255);
    u[4] = sayiKirp(o.dis, 0, 255);
    return u;
  }
  function yolDurumOku(u) { // SRV13
    if (!u || u.length !== 5) return null;
    if (u[0] !== TUR.YOL_DURUM) return null;
    if (u[1] < 1 || u[1] > 7) return null;
    return { aktif: u[1], bayrak: u[2], kopru: u[3], dis: u[4] };
  }
  function yolSayacYaz(o) { // SRV13
    var dogan = o.dogan || [];
    var canli = o.canli || [];
    var u = new Uint8Array(1 + 7 * 3);
    var o2 = 0;
    u[o2++] = TUR.YOL_SAYAC;
    for (var i = 0; i < 7; i++) {
      o2 = u16Yaz(u, o2, dogan[i]);
      u[o2++] = sayiKirp(canli[i], 0, 255);
    }
    return u;
  }
  function yolSayacOku(u) { // SRV13
    if (!u || u.length !== 1 + 7 * 3) return null;
    if (u[0] !== TUR.YOL_SAYAC) return null;
    var o = 1;
    var dogan = [];
    var canli = [];
    for (var i = 0; i < 7; i++) {
      dogan.push(u16Oku(u, o)); o += 2;
      canli.push(u[o++]);
    }
    return { dogan: dogan, canli: canli };
  }
  function itmeYaz(o) { // SRV14
    var u = new Uint8Array(10), v = new DataView(u.buffer);
    u[0] = TUR.ITME;
    u[1] = sayiKirp(o.tur, 0, 255);
    v.setUint16(2, sayiKirp(o.x, 0, 65535), LE);
    v.setUint16(4, sayiKirp(o.y, 0, 65535), LE);
    v.setUint16(6, sayiKirp(o.r, 0, 65535), LE);
    v.setUint16(8, sayiKirp(o.ana, 0, 65535), LE);
    return u;
  }
  function itmeOku(u) { // SRV14
    if (!u || u.length < 10) return null;
    if (u[0] !== TUR.ITME) return null;
    var tur = u[1];
    if (tur < 1 || tur > 3) return null;
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength);
    return { tur: tur, x: v.getUint16(2, LE), y: v.getUint16(4, LE), r: v.getUint16(6, LE), ana: v.getUint16(8, LE) };
  }
  function dondurYaz(o) { // SRV14
    var u = new Uint8Array(5), v = new DataView(u.buffer);
    u[0] = TUR.DONDUR;
    v.setUint16(1, sayiKirp(o.kimlik, 0, 65535), LE);
    v.setUint16(3, sayiKirp(o.sure, 0, 65535), LE);
    return u;
  }
  function dondurOku(u) { // SRV14
    if (!u || u.length < 5) return null;
    if (u[0] !== TUR.DONDUR) return null;
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength);
    return { kimlik: v.getUint16(1, LE), sure: v.getUint16(3, LE) };
  }
  function totemYaz(o) { // SRV14
    var u = new Uint8Array(9), v = new DataView(u.buffer);
    u[0] = TUR.TOTEM;
    v.setUint16(1, sayiKirp(o.x, 0, 65535), LE);
    v.setUint16(3, sayiKirp(o.y, 0, 65535), LE);
    v.setUint16(5, sayiKirp(o.aura, 0, 65535), LE);
    v.setUint16(7, sayiKirp(o.sure, 0, 65535), LE);
    return u;
  }
  function totemOku(u) { // SRV14
    if (!u || u.length < 9) return null;
    if (u[0] !== TUR.TOTEM) return null;
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength);
    return { x: v.getUint16(1, LE), y: v.getUint16(3, LE), aura: v.getUint16(5, LE), sure: v.getUint16(7, LE) };
  }
  function bossDogYaz(o) { // SRV15
    var u = new Uint8Array(5);
    u[0] = TUR.BOSS_DOG;
    u[1] = sayiKirp(o.bolum, 0, 255);
    u[2] = sayiKirp(o.bayrak, 0, 255);
    u[3] = sayiKirp(o.secim, 0, 255);
    u[4] = sayiKirp(o.insan, 1, 6); // Claude: sözleşme 1..6
    return u;
  }
  function bossDogOku(u8) { // SRV15
    if (!u8 || u8.length !== 5) return null;
    if (u8[0] !== TUR.BOSS_DOG) return null;
    return { bolum: u8[1], bayrak: u8[2], secim: u8[3], insan: u8[4] < 1 ? 1 : (u8[4] > 6 ? 6 : u8[4]) }; // Claude: 1..6
  }
  function bossDurumYaz(o) { // SRV15
    var u = new Uint8Array(11);
    u[0] = TUR.BOSS_DURUM;
    u16Yaz(u, 1, o.kimlik);
    u16Yaz(u, 3, o.can);
    u16Yaz(u, 5, o.maxCan);
    u[7] = sayiKirp(o.bayrak, 0, 255);
    u[8] = sayiKirp(o.kalkan, 0, 255);
    u16Yaz(u, 9, o.canli);
    return u;
  }
  function bossDurumOku(u8) { // SRV15
    if (!u8 || u8.length !== 11) return null;
    return {
      kimlik: u16Oku(u8, 1),
      can: u16Oku(u8, 3),
      maxCan: u16Oku(u8, 5),
      bayrak: u8[7],
      kalkan: u8[8],
      canli: u16Oku(u8, 9)
    };
  }
  function canYaz(o) { // SRV16
    var u = new Uint8Array(4); // SRV16
    u[0] = TUR.CAN; // SRV16
    u[1] = sayiKirp(o.can, 0, 255); // SRV16
    u[2] = sayiKirp(o.maxCan, 0, 255); // SRV16
    u[3] = sayiKirp(o.neden, 0, 255); // SRV16
    return u; // SRV16
  } // SRV16
  function canOku(u) { // SRV16
    if (u.length !== 4 || u[0] !== TUR.CAN) return null; // SRV16
    return { can: u[1], maxCan: u[2], neden: u[3] }; // SRV16
  } // SRV16
  function bsaldiriYaz(o) { // SRV16
    var liste = o.liste || []; // SRV16
    var n = Math.min(liste.length, 12); // SRV16
    var u = new Uint8Array(6 + n * 15), v = new DataView(u.buffer); // SRV16
    u[0] = TUR.BSALDIRI; // SRV16
    u[1] = o.olcek & 255; // SRV16
    u[2] = o.bk & 255; // SRV16
    v.setInt16(3, sayiKirp(o.ba * 100, -32768, 32767), true); // SRV16
    u[5] = n; // SRV16
    for (var i = 0; i < n; i++) { // SRV16
      var m = liste[i], p = 6 + i * 15; // SRV16
      u[p] = m.k & 255; // SRV16
      v.setUint16(p + 1, m.id & 0xffff, true); // SRV16
      v.setUint16(p + 3, konumKodla(m.x, o.olcek), true); // SRV16
      v.setUint16(p + 5, konumKodla(m.y, o.olcek), true); // SRV16
      v.setInt16(p + 7, sayiKirp(m.a * 1000, -32768, 32767), true); // SRV16
      v.setUint16(p + 9, sayiKirp(m.b, 0, 65535), true); // SRV16
      v.setInt16(p + 11, sayiKirp(m.t * 100, -32768, 32767), true); // SRV16
      u[p + 13] = sayiKirp(m.d * 100, 0, 255); // SRV16
      u[p + 14] = m.c ? 1 : 0; // SRV16
    } // SRV16
    return u; // SRV16
  } // SRV16
  function bsaldiriOku(u) { // SRV16
    if (u.length < 6 || u[0] !== TUR.BSALDIRI) return null; // SRV16
    var n = u[5]; // SRV16
    if (n > 12 || u.length < 6 + n * 15) return null; // SRV16
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength); // SRV16
    var bit = u[1] & 255, k = 1 / (1 << bit); // SRV16
    var cikis = { bk: u[2], ba: v.getInt16(3, true) / 100, liste: [] }; // SRV16
    for (var i = 0; i < n; i++) { // SRV16
      var p = 6 + i * 15; // SRV16
      cikis.liste.push({ // SRV16
        k: u[p], // SRV16
        id: v.getUint16(p + 1, true), // SRV16
        x: v.getUint16(p + 3, true) * k, // SRV16
        y: v.getUint16(p + 5, true) * k, // SRV16
        a: v.getInt16(p + 7, true) / 1000, // SRV16
        b: v.getUint16(p + 9, true), // SRV16
        t: v.getInt16(p + 11, true) / 100, // SRV16
        d: u[p + 13] / 100, // SRV16
        c: u[p + 14] // SRV16
      }); // SRV16
    } // SRV16
    return cikis; // SRV16
  } // SRV16
  return {
    SURUM: SURUM, TUR: TUR, VARLIK: VARLIK, DUGME: DUGME, OLAY: OLAY, RED: RED, BAYRAK: BAYRAK,
    KIP: KIP, AYAR_BAYRAK: AYAR_BAYRAK, HUCRE: HUCRE, OYUN_BAYRAK: OYUN_BAYRAK, ATES_EN_COK: ATES_EN_COK, VURUS_EN_COK: VURUS_EN_COK,
    HAYALET_BAYRAK: HAYALET_BAYRAK, DMERMI_TUR: DMERMI_TUR, DMERMI_EN_COK: DMERMI_EN_COK, DMERMI_BASLIK: DMERMI_BASLIK, DMERMI_BOY: DMERMI_BOY, DMERMI_NEDEN: DMERMI_NEDEN, // SRV12
    atesYaz: atesYaz, atesOku: atesOku, vurusYaz: vurusYaz, vurusOku: vurusOku, bolumYaz: bolumYaz, bolumOku: bolumOku,
    oyunDurumYaz: oyunDurumYaz, oyunDurumOku: oyunDurumOku,
    dmermiYaz: dmermiYaz, dmermiOku: dmermiOku, gorusYaz: gorusYaz, gorusOku: gorusOku, // SRV10
    HARITA_BASLIK: HARITA_BASLIK, HARITA_PARCA_EN_COK: HARITA_PARCA_EN_COK,
    GIRDI_EN_COK: GIRDI_EN_COK, VARLIK_BOY: VARLIK_BOY, GORUNTU_BASLIK: GORUNTU_BASLIK,
    tur: tur, olcekBit: olcekBit, aciKodla: aciKodla, aciCoz: aciCoz, siraFark: siraFark,
    katilYaz: katilYaz, katilOku: katilOku, hosgeldinYaz: hosgeldinYaz, hosgeldinOku: hosgeldinOku, ayrilYaz: ayrilYaz,
    girdiYaz: girdiYaz, girdiOku: girdiOku, goruntuYaz: goruntuYaz, goruntuOku: goruntuOku,
    pingYaz: pingYaz, pingOku: pingOku, pongYaz: pongYaz, pongOku: pongOku, olayYaz: olayYaz, olayOku: olayOku, redYaz: redYaz,
    listeYaz: listeYaz, listeOku: listeOku, ayarYaz: ayarYaz, ayarOku: ayarOku,
    isinlaYaz: isinlaYaz, isinlaOku: isinlaOku,
    haritaYaz: haritaYaz, haritaOku: haritaOku, haritaDurumYaz: haritaDurumYaz, haritaDurumOku: haritaDurumOku,
    etiketUret: etiketUret, izgaraOzet: izgaraOzet, izgaraKodla: izgaraKodla, izgaraCoz: izgaraCoz,
    yolculukYaz: yolculukYaz, yolculukOku: yolculukOku, yolDurumYaz: yolDurumYaz, yolDurumOku: yolDurumOku, yolSayacYaz: yolSayacYaz, yolSayacOku: yolSayacOku, // SRV13
    itmeYaz: itmeYaz, itmeOku: itmeOku, dondurYaz: dondurYaz, dondurOku: dondurOku, totemYaz: totemYaz, totemOku: totemOku, // SRV14
    BOSS_BAYRAK: BOSS_BAYRAK, BOSS_DOG_BAYRAK: BOSS_DOG_BAYRAK, CAN_NEDEN: CAN_NEDEN, bossDogYaz: bossDogYaz, bossDogOku: bossDogOku, bossDurumYaz: bossDurumYaz, bossDurumOku: bossDurumOku, // SRV15
    canYaz: canYaz, canOku: canOku, bsaldiriYaz: bsaldiriYaz, bsaldiriOku: bsaldiriOku // SRV16
  };
});
