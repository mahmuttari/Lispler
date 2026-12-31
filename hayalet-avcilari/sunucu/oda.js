// SRV1 sunucu: SAĞLAYICIDAN BAĞIMSIZ oda mantığı. Node (ws), Cloudflare Durable Object ya da başka bir ortam bu sınıfı çağırır.
// Dışarıdan verilenler: gonder(kimlik, Uint8Array), zamanlayici { kur(fn, ms) → tutamak, kaldir(tutamak) }, simdi() → ms.
// Oda: oyuncu katıl/ayrıl, girdi kuyruğu (sınırlı), 30 Hz otoriter simülasyon (www/cekirdek/dunya.js), 15-20 Hz anlık görüntü
// yayını (delta + anahtar kare), boş oda kapanır. Date, Math.random, setInterval KULLANMAZ.
'use strict';

var Dunya = require('../www/cekirdek/dunya.js');
var Protokol = require('../www/cekirdek/protokol.js');
var SabitAdim = require('../www/cekirdek/sabit-adim.js');
var Rng = require('../www/cekirdek/rng.js');

var DELTA_TEKRAR = 3;        // değişen varlık bu kadar anlık görüntü boyunca gönderilir (art arda 2 kayba dayanır)
var ANAHTAR_ARALIK = 20;     // her 20 anlık görüntüde bir tam liste (≈ 1 sn)
var EN_COK_OYUNCU = 6;
var ZAMAN_ASIMI_MS = 10000;  // bu kadar sessiz kalan oyuncu atılır
var ISINLA_PENCERE_MS = 1000;
var ISINLA_PENCERE_EN_FAZLA = 90;
var HARITA_EN_FAZLA_BAYT = 262144;
var HARITA_EN_FAZLA_HUCRE = 1600000; // ULK1
var HARITA_ASGARI_HUCRE = 2;
var HARITA_ASGARI_ARALIK_MS = 1000;

// secenek: { kimlik, gonder, baglan, zamanlayici, simdi, kapaninca, tohum, goruntuHz (varsayılan 20), delta (varsayılan true),
//            sabitler: {...}, engeller, enFazlaOyuncu, cikinca (oyuncu odadan çıktı/atıldı: (kimlik) → sağlayıcı bağlantıyı kapatsın) }
function Oda(secenek) {
  this.kimlik = String(secenek.kimlik || 'oda');
  this.gonder = secenek.gonder;
  this.zamanlayici = secenek.zamanlayici;
  this.simdi = secenek.simdi;
  this.kapaninca = secenek.kapaninca || function () {};
  this.baglan = secenek.baglan || function () {};   // (oyuncuKimligi, baglantiAnahtari): HOSGELDIN'den önce sağlayıcı eşlemesini kursun
  this.cikinca = secenek.cikinca || function () {}; // 8 Ara: zaman aşımıyla atılan oyuncunun bağlantısı açık kalıyordu (Cloudflare'de süre faturası)
  this.enFazlaOyuncu = secenek.enFazlaOyuncu || EN_COK_OYUNCU;
  var tohum = secenek.tohum !== undefined ? secenek.tohum >>> 0 : Rng.tohumdan(this.kimlik);
  this.dunya = Dunya.olustur({ tohum: tohum, sabitler: secenek.sabitler, engeller: secenek.engeller });
  this.tickHz = this.dunya.s.tickHz;
  this.goruntuHz = secenek.goruntuHz || 20;
  this.delta = secenek.delta !== false;
  this.sabit = SabitAdim.olustur({ adim: 1 / this.tickHz, enFazlaAdim: 5, enBuyukKare: 0.25 });
  this.olcek = Protokol.olcekBit(this.dunya.s.dunyaW, this.dunya.s.dunyaH);
  this.oyuncular = new Map();   // kimlik → { girdiler: [], enSon: sira, nSira: bool, borc, sonGirdi, tekrar, sonMesajMs }
  this.sonZaman = null;
  this.tutamak = null;
  this.kapandi = false;
  this.goruntuIndeks = 0;       // gönderilen anlık görüntü sayısı
  this.sonGoruntuSlot = 0;
  this.degisim = new Map();     // varlık kimliği → { imza, idx (son değişim anlık görüntü indeksi) }
  this.silinenler = [];         // { kimlik, idx }
  this.haritaKimlik = 0;
  this.haritaZaman = null;
  this.anahtarZorla = false;
  this.istatistik = { goruntu: 0, goruntuBayt: 0, gonderilenBayt: 0, gonderilenIleti: 0, alinanIleti: 0, alinanBayt: 0, reddedilenGirdi: 0, atlananGirdi: 0, tekrarlananGirdi: 0, adim: 0, dusenAdim: 0, isinla: 0, reddedilenIsinla: 0, harita: 0, reddedilenHarita: 0, ates: 0, reddedilenAtes: 0, vurus: 0, reddedilenVurus: 0, bolum: 0, gorus: 0, dmermi: 0, yolculuk: 0, yolDurum: 0, yolSayac: 0, itme: 0, dondur: 0, totem: 0, bossDog: 0, bossDurum: 0, can: 0, bsaldiri: 0 }; // SRV15
  this.kip = 0;                 // SRV8: 0 prototip, 1 hareket, 2 oyun (ilk katılan belirler; HOSGELDIN'de bildirilir)
}

Oda.prototype._gonder = function (kimlik, u8) {
  this.istatistik.gonderilenBayt += u8.length; this.istatistik.gonderilenIleti++;
  this.gonder(kimlik, u8);
};

// Katıl: { sabitSurum, surum, karakter }. Dönüş: oyuncu kimliği ya da null (reddedildi; RED iletisi o kimliğe gönderilemez, bu yüzden
// çağıran `reddet` geri çağrısını alır).
Oda.prototype.katil = function (baglantiAnahtari, katilIleti, reddet) {
  if (this.kapandi) { if (reddet) reddet(Protokol.RED.GECERSIZ); return null; }
  // HIZ1: boş ve başlamamış oda ilk katılanın hız sürümünü alır; eski uygulamalar güncellenene dek eski hızla oynamayı sürdürür
  if (katilIleti && this.oyuncular.size === 0 && this.dunya.tick === 0 && katilIleti.sabitSurum !== this.dunya.s.surum) Dunya.surumAyarla(this.dunya, katilIleti.sabitSurum);
  if (!katilIleti || katilIleti.surum !== Protokol.SURUM || katilIleti.sabitSurum !== this.dunya.s.surum) { if (reddet) reddet(Protokol.RED.SURUM); return null; }
  if (this.oyuncular.size >= this.enFazlaOyuncu) { if (reddet) reddet(Protokol.RED.DOLU); return null; }
  if (this.oyuncular.size === 0 && this.dunya.tick === 0) {
    var kip = katilIleti.kip === 1 ? 1 : katilIleti.kip === 2 ? 2 : 0;
    this.kip = kip;
    this.dunya.yalnizHareket = (kip === 1);
    this.dunya.oyun = (kip === 2);
  }
  var id = Dunya.oyuncuEkle(this.dunya);
  var etiket = (katilIleti && katilIleti.etiket !== undefined) ? katilIleti.etiket : 0;
  this.oyuncular.set(id, { baglanti: baglantiAnahtari, etiket: etiket, girdiler: [], enSon: null, sonIsl: 0, borc: 0, sonGirdi: { hx: 0, hy: 0, aci: 0, dugme: 0 }, tekrar: 0, sonMesajMs: this.simdi(), isinlaPencere: 0, isinlaSay: 0, harita: null, atesSon: null, vurusPencere: 0, vurusSay: 0 });
  this.baglan(id, baglantiAnahtari);
  this._gonder(id, Protokol.hosgeldinYaz({ sabitSurum: this.dunya.s.surum, kimlik: id, tohum: this.dunya.tohum, tick: this.dunya.tick, tickHz: this.tickHz,
    goruntuHz: this.goruntuHz, dunyaW: this.dunya.s.dunyaW, dunyaH: this.dunya.s.dunyaH, kip: this.kip || 0 }));
  this._anahtarGonder(id); // yeni katılana hemen tam liste
  this._gonder(id, Protokol.haritaDurumYaz(this.haritaKimlik));
  this._gonder(id, this._oyunDurumIleti());
  this._gonder(id, Protokol.bossDurumYaz(Dunya.bossDurum(this.dunya))); // SRV15
  if (this.dunya.dmermiler.length > 0) this._dmermiGonder(this.dunya.dmermiler, id); // SRV10
  this._listeYayinla();
  if (this.sonZaman === null) { this.sonZaman = this.simdi(); this.tutamak = this.zamanlayici.kur(this.ilerle.bind(this), Math.floor(1000 / this.tickHz / 2)); }
  return id;
};

Oda.prototype.ayril = function (id) {
  if (!this.oyuncular.delete(id)) return;
  Dunya.oyuncuCikar(this.dunya, id);
  this.cikinca(id);
  if (this.oyuncular.size === 0) this.kapat();
  else this._listeYayinla();
};

Oda.prototype.kapat = function () {
  if (this.kapandi) return;
  this.kapandi = true;
  if (this.tutamak !== null) { this.zamanlayici.kaldir(this.tutamak); this.tutamak = null; }
  this.kapaninca(this);
};

// Bir ileti geldi (u8: Uint8Array)
Oda.prototype.mesaj = function (id, u8) {
  var o = this.oyuncular.get(id);
  if (!o || this.kapandi) return;
  this.istatistik.alinanIleti++; this.istatistik.alinanBayt += u8.length;
  o.sonMesajMs = this.simdi();
  var t = Protokol.tur(u8);
  if (t === Protokol.TUR.GIRDI) this._girdiAl(o, Protokol.girdiOku(u8));
  else if (t === Protokol.TUR.PING) { var ms = Protokol.pingOku(u8); if (ms !== null) this._gonder(id, Protokol.pongYaz(ms, this.dunya.tick)); }
  else if (t === Protokol.TUR.AYRIL) this.ayril(id);
  else if (t === Protokol.TUR.AYAR) this._ayarAl(o, id, Protokol.ayarOku(u8));
  else if (t === Protokol.TUR.ISINLA) this._isinlaAl(o, id, Protokol.isinlaOku(u8));
  else if (t === Protokol.TUR.HARITA) this._haritaAl(o, id, Protokol.haritaOku(u8));
  else if (t === Protokol.TUR.ATES) this._atesAl(o, id, Protokol.atesOku(u8));
  else if (t === Protokol.TUR.VURUS) this._vurusAl(o, id, Protokol.vurusOku(u8));
  else if (t === Protokol.TUR.BOLUM) this._bolumAl(o, id, Protokol.bolumOku(u8));
  else if (t === Protokol.TUR.GORUS) this._gorusAl(o, id, Protokol.gorusOku(u8)); // SRV10
  else if (t === Protokol.TUR.YOLCULUK) this._yolculukAl(o, id, Protokol.yolculukOku(u8)); // SRV13
  else if (t === Protokol.TUR.YOL_DURUM) this._yolDurumAl(o, id, Protokol.yolDurumOku(u8)); // SRV13
  else if (t === Protokol.TUR.ITME) this._itmeAl(o, id, Protokol.itmeOku(u8)); // SRV14
  else if (t === Protokol.TUR.DONDUR) this._dondurAl(o, id, Protokol.dondurOku(u8)); // SRV14
  else if (t === Protokol.TUR.TOTEM) this._totemAl(o, id, Protokol.totemOku(u8)); // SRV14
  else if (t === Protokol.TUR.BOSS_DOG) this._bossDogAl(o, id, Protokol.bossDogOku(u8)); // SRV15
  else if (t === Protokol.TUR.CAN) this._canAl(o, id, Protokol.canOku(u8)); // SRV15
}; // SRV15

Oda.prototype._ayarAl = function (o, id, a) {
  if (!a) return;
  Dunya.oyuncuAyar(this.dunya, id, a.hiz, a.bayrak);
};

Oda.prototype._isinlaAl = function (o, id, a) {
  if (!a) return;
  if (o.enSon !== null && Protokol.siraFark(a.sira, o.enSon) <= 0) return;
  var simdi = this.simdi();
  if (simdi - o.isinlaPencere >= ISINLA_PENCERE_MS) { o.isinlaPencere = simdi; o.isinlaSay = 0; }
  if (o.isinlaSay >= ISINLA_PENCERE_EN_FAZLA) { this.istatistik.reddedilenIsinla++; return; }
  o.isinlaSay++;
  if (!Dunya.oyuncuIsinla(this.dunya, id, a.x, a.y)) { this.istatistik.reddedilenIsinla++; return; }
  o.girdiler.length = 0;
  o.enSon = a.sira;
  o.sonIsl = a.sira;
  o.borc = 0;
  o.tekrar = this.dunya.s.girdiTekrarEnFazla;
  o.sonGirdi = { hx: 0, hy: 0, aci: o.sonGirdi.aci, dugme: 0 };
  this.istatistik.isinla++;
};

Oda.prototype._haritaAl = function (o, id, h) {
  if (!h) return;
  if (!this.dunya.yalnizHareket && !this.dunya.oyun) { this.istatistik.reddedilenHarita++; return; }
  if (h.kimlik === 0) { this.istatistik.reddedilenHarita++; o.harita = null; return; }
  if (h.kimlik === this.haritaKimlik) return;
  var sutun = Math.ceil(h.dunyaW / h.hucre);
  var satir = Math.ceil(h.dunyaH / h.hucre);
  if (h.hucre < HARITA_ASGARI_HUCRE || sutun * satir > HARITA_EN_FAZLA_HUCRE) { this.istatistik.reddedilenHarita++; o.harita = null; return; }
  var t = o.harita;
  if (!t || t.kimlik !== h.kimlik || t.parcaSayisi !== h.parcaSayisi || t.dunyaW !== h.dunyaW || t.dunyaH !== h.dunyaH || t.hucre !== h.hucre) {
    t = o.harita = { kimlik: h.kimlik, parcaSayisi: h.parcaSayisi, dunyaW: h.dunyaW, dunyaH: h.dunyaH, hucre: h.hucre, parcalar: {}, toplam: 0, sayi: 0 };
  }
  if (t.parcalar[h.parca]) return;
  t.parcalar[h.parca] = h.veri;
  t.toplam += h.veri.length;
  t.sayi++;
  if (t.toplam > HARITA_EN_FAZLA_BAYT) { this.istatistik.reddedilenHarita++; o.harita = null; return; }
  if (t.sayi < t.parcaSayisi) return;
  var tampon = new Uint8Array(t.toplam);
  var off = 0;
  for (var i = 0; i < t.parcaSayisi; i++) {
    var p = t.parcalar[i];
    if (!p) { this.istatistik.reddedilenHarita++; o.harita = null; return; }
    tampon.set(p, off); off += p.length;
  }
  var veri = Protokol.izgaraCoz(tampon, sutun * satir);
  if (!veri || Protokol.izgaraOzet(h.dunyaW, h.dunyaH, h.hucre, veri) !== h.kimlik) { this.istatistik.reddedilenHarita++; o.harita = null; return; }
  var simdi = this.simdi();
  if (this.haritaZaman !== null && simdi - this.haritaZaman < HARITA_ASGARI_ARALIK_MS) { this.istatistik.reddedilenHarita++; o.harita = null; return; }
  if (!Dunya.haritaAyarla(this.dunya, h.dunyaW, h.dunyaH, h.hucre, veri)) { this.istatistik.reddedilenHarita++; o.harita = null; return; }
  this.haritaKimlik = h.kimlik;
  this.haritaZaman = simdi;
  this.olcek = Protokol.olcekBit(h.dunyaW, h.dunyaH);
  this.anahtarZorla = true;
  var u8 = Protokol.haritaDurumYaz(this.haritaKimlik);
  this.oyuncular.forEach(function (oo, oid) { this._gonder(oid, u8); }, this);
  this.istatistik.harita++;
  o.harita = null;
};

Oda.prototype._oyunDurumIleti = function () {
  return Protokol.oyunDurumYaz({ bolum: this.dunya.s.bolum, bayrak: (this.dunya.dogumAcik ? 1 : 0) | (this.dunya.hayaletAcik ? 2 : 0) });
};

Oda.prototype._oyunDurumYayinla = function () {
  var u8 = this._oyunDurumIleti();
  var it = this.oyuncular.keys();
  var r = it.next();
  while (!r.done) { this._gonder(r.value, u8); r = it.next(); }
};

Oda.prototype._olaylariBosalt = function () {
  var olaylar = this.dunya.olaylar;
  for (var i = 0; i < olaylar.length; i++) this._olayYayinla(olaylar[i]);
  olaylar.length = 0;
};

Oda.prototype._atesAl = function (o, id, liste) {
  if (!liste || !this.dunya.oyun) return;
  for (var i = 0; i < liste.length; i++) {
    var m = liste[i];
    if (o.atesSon !== null && Protokol.siraFark(m.sira, o.atesSon) <= 0) continue;
    o.atesSon = m.sira;
    if (Dunya.mermiEkle(this.dunya, id, m)) this.istatistik.ates++;
    else this.istatistik.reddedilenAtes++;
  }
};

Oda.prototype._vurusAl = function (o, id, liste) {
  if (!liste || !this.dunya.oyun) return;
  var simdi = this.simdi();
  if (simdi - o.vurusPencere >= 1000) { o.vurusPencere = simdi; o.vurusSay = 0; }
  for (var i = 0; i < liste.length; i++) {
    var v = liste[i];
    if (o.vurusSay >= 240) { this.istatistik.reddedilenVurus++; continue; }
    o.vurusSay++;
    if (Dunya.hayaletHasar(this.dunya, id, v.kimlik, v.hasar)) this.istatistik.vurus++; // SRV10
    else if (Dunya.dmermiVur(this.dunya, id, v.kimlik, v.hasar)) this.istatistik.vurus++; // SRV12
    else this.istatistik.reddedilenVurus++; // SRV10
  }
  this._olaylariBosalt();
};

Oda.prototype._bolumAl = function (o, id, b) {
  if (!b || !this.dunya.oyun) return;
  if (Dunya.oyunAyarla(this.dunya, b.bolum, b.bayrak)) {
    this.istatistik.bolum++;
    this.anahtarZorla = true;
    this._oyunDurumYayinla();
  }
};

Oda.prototype._yolculukAl = function (o, id, y) { // SRV13
  if (!y || !this.dunya.oyun) return; // SRV13
  var sn = Math.floor(this.dunya.sure); // SRV13: oyuncu başına en çok 2 ileti / sn (dünya saati)
  if (o.yolcSn !== sn) { o.yolcSn = sn; o.yolcAdet = 0; } // SRV13
  if (o.yolcAdet >= 2) return; // SRV13
  o.yolcAdet++; // SRV13
  if (Dunya.yolculukAyarla(this.dunya, y)) this.istatistik.yolculuk++; // SRV13
}; // SRV13
Oda.prototype._yolDurumAl = function (o, id, y) { // SRV13
  if (!y) return; // SRV13
  var sn = Math.floor(this.dunya.sure); // SRV13: oyuncu başına en çok 10 ileti / sn
  if (o.ydSn !== sn) { o.ydSn = sn; o.ydAdet = 0; } // SRV13
  if (o.ydAdet >= 10) return; // SRV13
  o.ydAdet++; // SRV13
  if (Dunya.yolDurumAyarla(this.dunya, y.aktif, y.bayrak, y.kopru, y.dis)) this.istatistik.yolDurum++; // SRV13
}; // SRV13
Oda.prototype._itmeAl = function (o, id, m) { // SRV14
  if (!m || !this.dunya.oyun) return; // SRV14
  var sn = Math.floor(this.dunya.sure); // SRV14: oyuncu başına en çok 20 ileti / sn (dünya saati)
  if (o.itmeSn !== sn) { o.itmeSn = sn; o.itmeAdet = 0; } // SRV14
  if (o.itmeAdet >= 20) return; // SRV14
  o.itmeAdet++; // SRV14
  var r = m.r; // SRV14
  if (r > 400) r = 400; // SRV14
  Dunya.itmeUygula(this.dunya, m.x, m.y, r, m.tur, m.ana); // SRV14
  this.istatistik.itme++; // SRV14
}; // SRV14
Oda.prototype._dondurAl = function (o, id, m) { // SRV14
  if (!m || !this.dunya.oyun) return; // SRV14
  var sn = Math.floor(this.dunya.sure); // SRV14: oyuncu başına en çok 60 ileti / sn (dünya saati)
  if (o.dondurSn !== sn) { o.dondurSn = sn; o.dondurAdet = 0; } // SRV14
  if (o.dondurAdet >= 60) return; // SRV14
  o.dondurAdet++; // SRV14
  Dunya.dondur(this.dunya, m.kimlik, m.sure / 1000); // SRV14
  this.istatistik.dondur++; // SRV14
}; // SRV14
Oda.prototype._totemAl = function (o, id, m) { // SRV14
  if (!m || !this.dunya.oyun) return; // SRV14
  var sn = Math.floor(this.dunya.sure); // SRV14: oyuncu başına en çok 5 ileti / sn (dünya saati)
  if (o.totemSn !== sn) { o.totemSn = sn; o.totemAdet = 0; } // SRV14
  if (o.totemAdet >= 5) return; // SRV14
  o.totemAdet++; // SRV14
  Dunya.totemAyarla(this.dunya, id, m.x, m.y, m.aura, m.sure / 10); // SRV14
  this.istatistik.totem++; // SRV14
}; // SRV14
Oda.prototype._yolSayacYayinla = function () { // SRV13
  var d = this.dunya; // SRV13
  if (!d.yolc) return; // SRV13
  if (!d.yolKirli && this.istatistik.adim - (d.yolSonYayin | 0) < 30) return; // yolSonYayin ilk yayına dek tanımsız // SRV13
  var u8 = Protokol.yolSayacYaz(Dunya.yolSayac(d)); // SRV13
  this.oyuncular.forEach(function (o, id) { this._gonder(id, u8); }, this); // SRV13
  d.yolKirli = false; // SRV13
  d.yolSonYayin = this.istatistik.adim; // SRV13
  this.istatistik.yolSayac++; // SRV13
}; // SRV13
Oda.prototype._gorusAl = function (o, id, g) { // SRV10
  if (!g) return; // SRV10
  if (Dunya.gorusAyarla(this.dunya, id, g.w, g.h)) this.istatistik.gorus++; // SRV10
}; // SRV10

Oda.prototype._dmermiGonder = function (liste, hedefKimlik) { // SRV10
  var kayitlar = []; // SRV10
  for (var i = 0; i < liste.length; i++) { // SRV10
    var m = liste[i]; // SRV10
    kayitlar.push(Dunya.dmermiKayit(this.dunya, m)); // SRV12
  } // SRV10
  for (var j = 0; j < kayitlar.length; j += 32) { // SRV10
    var dilim = kayitlar.slice(j, j + 32); // SRV10
    var u8 = Protokol.dmermiYaz({ tick: this.dunya.tick, olcek: this.olcek, liste: dilim }); // SRV10
    if (hedefKimlik !== undefined) this._gonder(hedefKimlik, u8); // SRV10
    else this.oyuncular.forEach(function (o, kid) { this._gonder(kid, u8); }, this); // SRV10
    this.istatistik.dmermi += dilim.length; // SRV10
  } // SRV10
}; // SRV10

// Girdi kuyruğu: yalnız yeni sıra numaraları alınır (yinelenenler yok sayılır), kuyruk sınırlı (taşan eski girdi atılır).
// Bir tick'te en çok BİR girdi işlenir: saniyede yüzlerce girdi yollayan istemci hızlanamaz.
Oda.prototype._girdiAl = function (o, liste) {
  if (!liste) return;
  var en = this.dunya.s.girdiKuyrukEnFazla;
  for (var i = 0; i < liste.length; i++) {
    var g = liste[i];
    if (o.enSon !== null && Protokol.siraFark(g.sira, o.enSon) <= 0) continue; // eski/yinelenen
    o.enSon = g.sira;
    o.girdiler.push(g);
    while (o.girdiler.length > en) { var atilan = o.girdiler.shift(); o.sonIsl = atilan.sira; this.istatistik.reddedilenGirdi++; }
  }
};

// Bir simülasyon adımı için oyuncunun girdisini seç: kuyruktan bir tane; yoksa son girdi tekrarlanır ve "borç" yazılır; sonradan
// gelen gecikmiş girdi borç kadar atlanır (zaten tekrarla karşılandı): işlenen adım sayısı geçen tick sayısını aşamaz.
Oda.prototype._girdiSec = function (o) {
  while (o.borc > 0 && o.girdiler.length > 0) {
    var a = o.girdiler.shift(); o.borc--; o.sonIsl = a.sira; o.sonGirdi = a; o.tekrar = 0; this.istatistik.atlananGirdi++;
  }
  if (o.girdiler.length > 0) { var g = o.girdiler.shift(); o.sonIsl = g.sira; o.sonGirdi = g; o.tekrar = 0; return g; }
  this.istatistik.tekrarlananGirdi++;
  if (o.tekrar < this.dunya.s.girdiTekrarEnFazla) {
    o.tekrar++; if (o.borc < 4) o.borc++;
    return o.sonGirdi;
  }
  return { hx: 0, hy: 0, aci: o.sonGirdi.aci, dugme: 0 }; // uzun sessizlik: dur
};

// Zamanlayıcı bunu sık sık (tick aralığının yarısında) çağırır; gerçek geçen süre sabit adımlara bölünür.
Oda.prototype.ilerle = function () {
  if (this.kapandi) return;
  var simdi = this.simdi();
  var n = this.sabit.ilerle((simdi - this.sonZaman) / 1000);
  this.sonZaman = simdi;
  this.istatistik.dusenAdim = this.sabit.dusenAdim;
  var dt = 1 / this.tickHz;
  for (var k = 0; k < n; k++) {
    var girdiler = {};
    this.oyuncular.forEach(function (o, id) { girdiler[id] = this._girdiSec(o); }, this);
    Dunya.adim(this.dunya, girdiler, dt);
    this.istatistik.adim++;
    var olaylar = this.dunya.olaylar;
    for (var i = 0; i < olaylar.length; i++) this._olayYayinla(olaylar[i]);
    if (this.dunya.dmermiYeni.length > 0) { this._dmermiGonder(this.dunya.dmermiYeni); this.dunya.dmermiYeni.length = 0; } // SRV10
    this._yolSayacYayinla(); // SRV13
    this._bossDurumYayinla(); // SRV15
    this._bsaldiriYayinla(); // SRV15
    this._goruntuZamani();
  }
  // zaman aşımı
  var simdi2 = simdi, atilacak = [];
  this.oyuncular.forEach(function (o, id) { if (simdi2 - o.sonMesajMs > ZAMAN_ASIMI_MS) atilacak.push(id); });
  for (var j = 0; j < atilacak.length; j++) this.ayril(atilacak[j]);
};

Oda.prototype._olayYayinla = function (e) {
  var u8 = Protokol.olayYaz(e);
  this.oyuncular.forEach(function (o, id) { this._gonder(id, u8); }, this);
};

// 30 Hz simülasyonda 20 Hz yayın: tick × goruntuHz / tickHz tamsayı kısmı arttıkça bir görüntü (aralıklar 1-2 tick)
Oda.prototype._goruntuZamani = function () {
  var slot = Math.floor(this.dunya.tick * this.goruntuHz / this.tickHz);
  if (slot === this.sonGoruntuSlot) return;
  this.sonGoruntuSlot = slot;
  this._yayinla();
};

function imza(v) { return v.x + '|' + v.y + '|' + v.can + '|' + v.bayrak; }

Oda.prototype._ack = function () {
  var a = [];
  this.oyuncular.forEach(function (o, id) { a.push({ kimlik: id, sira: o.sonIsl }); });
  return a;
};

Oda.prototype._yayinla = function () {
  var idx = ++this.goruntuIndeks, anahtar = (idx % ANAHTAR_ARALIK) === 1 || !this.delta || this.anahtarZorla;
  this.anahtarZorla = false;
  var tum = Dunya.varliklar(this.dunya), secilen = [], i, v, kuantum;
  var bit = this.olcek, canli = new Set();
  for (i = 0; i < tum.length; i++) {
    v = tum[i]; canli.add(v.kimlik);
    // imza kuantumlanmış konum üzerinden: ağda aynı görünen iki durum "değişmedi" sayılır
    kuantum = { x: Math.round(v.x * (1 << bit)), y: Math.round(v.y * (1 << bit)), can: v.can, bayrak: v.bayrak };
    var im = imza(kuantum), kayit = this.degisim.get(v.kimlik);
    if (!kayit) { this.degisim.set(v.kimlik, { imza: im, idx: idx }); }
    else if (kayit.imza !== im) { kayit.imza = im; kayit.idx = idx; }
    if (anahtar || idx - this.degisim.get(v.kimlik).idx < DELTA_TEKRAR) secilen.push(v);
  }
  // kaybolan varlıklar
  var silinen = [];
  this.degisim.forEach(function (k, id) { if (!canli.has(id)) { this.silinenler.push({ kimlik: id, idx: idx }); this.degisim.delete(id); } }, this);
  this.silinenler = this.silinenler.filter(function (s) { return idx - s.idx < DELTA_TEKRAR; });
  if (!anahtar) for (i = 0; i < this.silinenler.length; i++) silinen.push(this.silinenler[i].kimlik);
  var u8 = Protokol.goruntuYaz({ tick: this.dunya.tick, delta: !anahtar, anahtar: anahtar, olcek: bit, ack: this._ack(), silinen: silinen, varliklar: secilen });
  this.istatistik.goruntu++; this.istatistik.goruntuBayt += u8.length;
  this.oyuncular.forEach(function (o, id) { this._gonder(id, u8); }, this);
};

// Yeni katılana hemen tam liste (yayını beklemesin)
Oda.prototype._anahtarGonder = function (id) {
  var u8 = Protokol.goruntuYaz({ tick: this.dunya.tick, delta: false, anahtar: true, olcek: this.olcek, ack: this._ack(), silinen: [], varliklar: Dunya.varliklar(this.dunya) });
  this._gonder(id, u8);
};

Oda.prototype._listeYayinla = function () {
  var dizi = [];
  this.oyuncular.forEach(function (o, id) { dizi.push({ kimlik: id, etiket: o.etiket !== undefined ? o.etiket : 0 }); });
  var u8 = Protokol.listeYaz(dizi);
  this.oyuncular.forEach(function (o, id) { this._gonder(id, u8); }, this);
};

Oda.prototype._bossDogAl = function (o, id, m) { // SRV15
  if (!m || !this.dunya.oyun) return; // SRV15
  if (m.bolum !== this.dunya.s.bolum) return; // SRV15
  var sn = Math.floor(this.dunya.sure); // SRV15
  if (o.bdSn !== sn) { o.bdSn = sn; o.bdAdet = 0; } // SRV15
  if (o.bdAdet >= 2) return; // SRV15
  o.bdAdet++; // SRV15
  if (Dunya.bossDog(this.dunya, m.bayrak, m.secim, m.insan)) this.istatistik.bossDog++; // SRV15
}; // SRV15
Oda.prototype._bossDurumYayinla = function () { // SRV15
  var d = this.dunya; // SRV15
  if (this.bossSonYayin === undefined) this.bossSonYayin = 0; // SRV15
  if (this.bossSonCanli === undefined) this.bossSonCanli = -1; // SRV15
  if (!d.oyun) return; // SRV15 (Claude: yalnız OYUN kipinde)
  var durum = Dunya.bossDurum(d); // SRV15
  var canli = durum.canli; // SRV15
  var bossVar = durum.kimlik !== 0; // SRV15
  var gecen = this.istatistik.adim - this.bossSonYayin; // SRV15
  var yayinla = false; // SRV15
  if (d.bossKirli) yayinla = true; // SRV15
  else if (canli !== this.bossSonCanli) yayinla = true; // SRV15
  else if (bossVar && gecen >= 6) yayinla = true; // SRV15
  else if (!bossVar && gecen >= 30) yayinla = true; // SRV15
  if (!yayinla) return; // SRV15
  var u8 = Protokol.bossDurumYaz(durum); // SRV15
  this.oyuncular.forEach(function (o, oid) { this._gonder(oid, u8); }, this); // SRV15
  d.bossKirli = false; // SRV15
  this.bossSonYayin = this.istatistik.adim; // SRV15
  this.bossSonCanli = canli; // SRV15
  this.istatistik.bossDurum++; // SRV15
}; // SRV15
Oda.prototype._canAl = function (o, id, m) { // SRV16
  if (!m || !this.dunya.oyun) return; // SRV16
  var sn = Math.floor(this.dunya.sure); // SRV16
  if (o.canSn !== sn) { o.canSn = sn; o.canAdet = 0; } // SRV16
  if (o.canAdet >= 10) return; // SRV16
  o.canAdet++; // SRV16
  if (Dunya.canAyarla(this.dunya, id, m.can, m.maxCan, m.neden)) this.istatistik.can++; // SRV16
  this._olaylariBosalt(); // SRV16
}; // SRV16
Oda.prototype._bsaldiriYayinla = function () { // SRV16
  var d = this.dunya; // SRV16
  if (this.bsSonYayin === undefined) this.bsSonYayin = 0; // SRV16
  var L = Dunya.bsListe(d); // SRV16 (Claude: bk / ba bsListe çıktısından)
  var etkin = L.liste.length > 0 || L.bk > 0; // SRV16
  if (!d.bsKirli && !(etkin && this.istatistik.adim - this.bsSonYayin >= 6)) return; // SRV16
  var u8 = Protokol.bsaldiriYaz({ olcek: this.olcek, bk: L.bk, ba: L.ba, liste: L.liste }); // SRV16
  this.oyuncular.forEach(function (o, id) { this._gonder(id, u8); }, this); // SRV16
  d.bsKirli = false; // SRV16
  this.bsSonYayin = this.istatistik.adim; // SRV16
  this.istatistik.bsaldiri++; // SRV16
}; // SRV16
Oda.prototype.ozet = function () { return Dunya.ozet(this.dunya); };
Oda.prototype.oyuncuSayisi = function () { return this.oyuncular.size; };

module.exports = { Oda: Oda, DELTA_TEKRAR: DELTA_TEKRAR, ANAHTAR_ARALIK: ANAHTAR_ARALIK, EN_COK_OYUNCU: EN_COK_OYUNCU };
