// SRV13 (T1): yolculuk doğumu, itme çekirdeği, erken dinamit, oda/istemci köprüsü — tarayıcısız çekirdek sınaması.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const P = require(path.join(KOK, 'www/cekirdek/protokol.js'));
const D = require(path.join(KOK, 'www/cekirdek/dunya.js'));
const H = require(path.join(KOK, 'www/cekirdek/hayalet.js'));
const R = require(path.join(KOK, 'www/cekirdek/rng.js'));
const { Oda } = require(path.join(KOK, 'sunucu/oda.js'));
const OYUN = fs.readFileSync(path.join(KOK, 'www/game.js'), 'utf8');
const sonuclar = []; let basarisiz = 0;
function sina(ad, fn) { try { fn(); sonuclar.push('✓ ' + ad); } catch (e) { basarisiz++; sonuclar.push('✗ ' + ad + ': ' + String(e.message).split('\n')[0]); } }
const S = D.varsayilanSabitler();
function b_izgara(duvarlar) {
  const iz = D.izgaraOlustur(1600, 1200, 4, new Uint8Array(400 * 300));
  for (const d of duvarlar) {
    const x0 = Math.max(0, Math.floor(d.x0 / 4));
    const y0 = Math.max(0, Math.floor(d.y0 / 4));
    const x1 = Math.min(iz.sutun - 1, Math.floor((d.x1 - 1) / 4));
    const y1 = Math.min(iz.satir - 1, Math.floor((d.y1 - 1) / 4));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        iz.veri[y * iz.sutun + x] = 5;
      }
    }
  }
  return iz;
}
function kur(veri) {
  const d = D.olustur({ tohum: 7 });
  d.oyun = true;
  const id = D.oyuncuEkle(d);
  const izgara = veri || new Uint8Array(400 * 300);
  D.haritaAyarla(d, 1600, 1200, 4, izgara);
  D.oyuncuIsinla(d, id, 800, 600);
  D.oyunAyarla(d, 1, 3);
  return { d, id };
}
function ilerlet(d, id, sn, topla) {
  const adim = Math.round(sn * 30);
  for (let i = 0; i < adim; i++) {
    D.adim(d, { [id]: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30);
    if (topla) for (const o of d.olaylar) topla.push(o);
  }
}
function c_sayi(metin, kalip) {
  const m = metin.match(kalip);
  assert.ok(m, 'kalip bulunamadi: ' + kalip);
  return Number(m[1]);
}
function d_odaKur(kip = 2, tohum = 5) {
  const kutu = [];
  let saat = 0;
  const oda = new Oda({
    kimlik: 'T',
    tohum,
    gonder: (id, u8) => kutu.push({ id, u8 }),
    zamanlayici: { kur: () => 1, kaldir: () => {} },
    simdi: () => saat,
  });
  return {
    oda,
    kutu,
    saatIlerle: (ms) => { saat += ms; },
    saatAl: () => saat,
  };
}
function d_katil(oda, etiket = 11, kip = 2) {
  return oda.katil('b1', P.katilOku(P.katilYaz({ sabitSurum: D.SABITLER_SURUMU, karakter: 0, kip, etiket })), () => {});
}
function d_olaylar(kutu) {
  return kutu.filter(k => P.tur(k.u8) === P.TUR.OLAY).map(k => ({ id: k.id, ...P.olayOku(k.u8) }));
}
function d_haritaYukle(oda, id) {
  const veri = new Uint8Array(400 * 300);
  const rle = P.izgaraKodla(veri);
  const kimlik = P.izgaraOzet(1600, 1200, 4, veri);
  oda.mesaj(id, P.haritaYaz({ kimlik, parca: 0, parcaSayisi: 1, dunyaW: 1600, dunyaH: 1200, hucre: 4, veri: rle }));
  return kimlik;
}

function d_dmermiler(kutu) { // SRV10 (Claude): oda kutusundaki DMERMI paketleri
  return kutu.filter((k) => P.tur(k.u8) === P.TUR.DMERMI).map((k) => ({ id: k.id, ...P.dmermiOku(k.u8) }));
}

// ---------------- SRV13 yardımcıları ----------------
function s13_yolculuk(kurulum) {
  const bolgeler = [];
  for (let z = 1; z <= 6; z++) {
    bolgeler.push({ zx0: (z - 1) * 1000, zx1: z * 1000, dx0: (z - 1) * 1000 + 20, dx1: z * 1000 - 20, kota: 5 });
  }
  bolgeler.push({ zx0: 0, zx1: 7200, dx0: 40, dx1: 7160, kota: 0 });
  const yuvalar = [];
  for (let z = 1; z <= 6; z++) {
    yuvalar.push({ x: (z - 1) * 1000 + 100, y: 500, r: 20, bolge: z });
    yuvalar.push({ x: (z - 1) * 1000 + 900, y: 500, r: 20, bolge: z });
  }
  return { kurulum, bolgeler, yuvalar };
}
function s13_kur(bolum, bayrak) {
  const d = D.olustur({ tohum: 7 });
  d.oyun = true;
  const id = D.oyuncuEkle(d);
  D.haritaAyarla(d, 7200, 1000, 4, new Uint8Array(1800 * 250));
  D.oyuncuIsinla(d, id, 500, 500);
  D.oyunAyarla(d, bolum, bayrak);
  D.yolculukAyarla(d, s13_yolculuk(1));
  return { d, id };
}
function s13_adim(d, id, sn) {
  const adim = Math.round(sn * 30);
  for (let i = 0; i < adim; i++) {
    D.adim(d, { [id]: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30);
  }
}

// ---------------- 1-17 ----------------

sina('1 yolculukYaz/yolculukOku gidiş-dönüş', () => {
  const y = s13_yolculuk(1234);
  const u8 = P.yolculukYaz(y);
  const o = P.yolculukOku(u8);
  assert.ok(o);
  assert.equal(o.kurulum, 1234);
  assert.equal(o.bolgeler.length, 7);
  assert.equal(o.yuvalar.length, y.yuvalar.length);
  assert.equal(o.bolgeler[0].zx0, 0);
  assert.equal(o.bolgeler[6].dx1, 7160);
});

sina('2 yolculukOku bozuk girdi null', () => {
  assert.equal(P.yolculukOku(new Uint8Array([21])), null);
  const y = s13_yolculuk(1);
  const u8 = P.yolculukYaz(y);
  assert.equal(P.yolculukOku(u8.slice(0, u8.length - 1)), null);
  const cok = s13_yolculuk(1);
  for (let i = 0; i < 70; i++) cok.yuvalar.push({ x: 0, y: 0, r: 1, bolge: 1 });
  assert.equal(P.yolculukOku(P.yolculukYaz(cok)).yuvalar.length, 64); // Claude: yazıcı 64'e kırpar
  const elle = new Uint8Array(4 + 70 + 65 * 7); elle[0] = 21; elle[3] = 65; // Claude: elle yazılmış yuvaSay 65 reddedilir
  assert.equal(P.yolculukOku(elle), null);
  const kotu = s13_yolculuk(1);
  kotu.yuvalar[0].bolge = 9;
  assert.equal(P.yolculukOku(P.yolculukYaz(kotu)), null);
});

sina('3 yolDurumYaz/yolDurumOku gidiş-dönüş', () => {
  const u8 = P.yolDurumYaz({ aktif: 3, bayrak: 1, kopru: 5, dis: 200 });
  const o = P.yolDurumOku(u8);
  assert.ok(o);
  assert.equal(o.aktif, 3);
  assert.equal(o.bayrak, 1);
  assert.equal(o.kopru, 5);
  assert.equal(o.dis, 200);
  assert.equal(P.yolDurumOku(new Uint8Array([22])), null);
});

sina('4 yolSayacYaz/yolSayacOku gidiş-dönüş', () => {
  const s = { dogan: [1, 2, 3, 4, 5, 6, 7], canli: [7, 6, 5, 4, 3, 2, 1] };
  const o = P.yolSayacOku(P.yolSayacYaz(s));
  assert.ok(o);
  assert.deepEqual(o.dogan, s.dogan);
  assert.deepEqual(o.canli, s.canli);
  assert.equal(P.yolSayacOku(new Uint8Array([23])), null);
});

sina('5 OYUN_BAYRAK ve HAYALET_BAYRAK sabitleri', () => {
  assert.equal(P.OYUN_BAYRAK.DOGUM, 1);
  assert.equal(P.OYUN_BAYRAK.HAYALET, 2);
  assert.equal(P.OYUN_BAYRAK.YOLCULUK, 4);
  assert.equal(P.HAYALET_BAYRAK.BOSS, 1);
  assert.equal(P.HAYALET_BAYRAK.ATICI, 2);
  assert.equal(P.HAYALET_BAYRAK.BOLGE_KAYDIR, 2);
  assert.equal(P.HAYALET_BAYRAK.BOLGE_MASKE, 28);
  assert.equal(P.HAYALET_BAYRAK.CIKIS, 32);
});

sina('6 yolculukAyarla ilk çağrı true, aynı kurulum false', () => {
  const { d } = s13_kur(1, 7);
  assert.equal(d.yolc !== null, true);
  assert.equal(d.yolKip, true);
  assert.equal(D.yolculukAyarla(d, s13_yolculuk(1)), false);
  assert.equal(D.yolculukAyarla(d, s13_yolculuk(2)), true);
});

sina('7 yolDurumAyarla değişim tespiti', () => {
  const { d } = s13_kur(1, 7);
  assert.equal(D.yolDurumAyarla(d, 2, 1, 0, 0), true);
  assert.equal(D.yolDurumAyarla(d, 2, 1, 0, 0), false);
  assert.equal(D.yolDurumAyarla(d, 9, 1, 0, 0), true);
  assert.equal(d.yolAktif, 7);
});

sina('8 yolSayac canlı sayımı', () => {
  const { d } = s13_kur(1, 7);
  d.hayaletler.push({ id: 100, x: 100, y: 500, r: 16, hp: 3, hiz: 10, bolge: 1, cikis: 0, yumusak: 0, atici: false });
  d.hayaletler.push({ id: 101, x: 1100, y: 500, r: 16, hp: 3, hiz: 10, bolge: 2, cikis: 0, yumusak: 0, atici: false });
  d.hayaletler.push({ id: 102, x: 1200, y: 500, r: 16, hp: 0, hiz: 10, bolge: 2, cikis: 0, yumusak: 0, atici: false });
  const s = D.yolSayac(d);
  assert.equal(s.canli[0], 1);
  assert.equal(s.canli[1], 1);
  assert.equal(s.canli[2], 0);
});

sina('9 yolDogOyun bölge 1 doğumu', () => {
  const { d, id } = s13_kur(1, 7);
  d.dogumAcik = true;
  D.oyuncuIsinla(d, id, 500, 500);
  s13_adim(d, id, 1 / 30); // Claude: çıkış (0,6 sn) ve yumuşak başlangıç (1,5 sn) doğumdan hemen sonra denetlenir
  assert.ok(d.hayaletler.length > 0, 'hayalet doğmadı');
  const g = d.hayaletler[0];
  assert.equal(g.bolge, 1);
  assert.ok(g.cikis > 0);
  assert.ok(g.yumusak > 0);
  assert.ok(d.yolDogan[1] >= 1);
});

sina('10 yolDogOyun bölge 2 köprü kapalıyken doğmaz', () => {
  const { d, id } = s13_kur(1, 7);
  d.dogumAcik = true;
  D.yolDurumAyarla(d, 2, 0, 0, 0);
  D.oyuncuIsinla(d, id, 500, 500);
  s13_adim(d, id, 3);
  assert.equal(d.hayaletler.length, 0);
});

sina('11 yolDogOyun bölge 2 köprü açıkken doğar', () => {
  const { d, id } = s13_kur(1, 7);
  d.dogumAcik = true;
  D.yolDurumAyarla(d, 2, 0, 1, 0);
  D.oyuncuIsinla(d, id, 800, 500); // Claude: köprü açıkken doğum için bölge 2'ye en çok 300 px (game.js yolculukSpawnGuncelle)
  s13_adim(d, id, 3);
  assert.ok(d.hayaletler.length > 0);
  assert.equal(d.hayaletler[0].bolge, 2);
});

sina('12 yolDogOyun arena boss yokken doğmaz', () => {
  const { d, id } = s13_kur(1, 7);
  d.dogumAcik = true;
  D.yolDurumAyarla(d, 7, 0, 0, 0);
  D.oyuncuIsinla(d, id, 500, 500);
  s13_adim(d, id, 3);
  assert.equal(d.hayaletler.length, 0);
});

sina('13 cikis süresince hayalet yürümez', () => {
  const { d, id } = s13_kur(1, 7);
  d.dogumAcik = true;
  D.oyuncuIsinla(d, id, 500, 500);
  s13_adim(d, id, 3);
  assert.ok(d.hayaletler.length > 0);
  const g = d.hayaletler[0];
  const x0 = g.x, y0 = g.y;
  g.cikis = 0.6;
  D.adim(d, { [id]: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30);
  assert.equal(g.x, x0);
  assert.equal(g.y, y0);
});

sina('14 itmeUygula bomba yakın hayaleti iter', () => {
  const { d } = s13_kur(1, 7);
  const g = { id: 200, x: 500, y: 500, r: 16, hp: 3, hiz: 10, bolge: 1, cikis: 0, yumusak: 0, atici: false, itme: null };
  d.hayaletler.push(g);
  D.itmeUygula(d, 500, 500, 40, 1, 0);
  assert.ok(g.itme);
  assert.ok(g.itme.vx !== 0 || g.itme.vy !== 0);
});

sina('15 itmeUygula roket ana kimlik 140', () => {
  const { d } = s13_kur(1, 7);
  const g = { id: 201, x: 500, y: 500, r: 16, hp: 3, hiz: 10, bolge: 1, cikis: 0, yumusak: 0, atici: false, itme: null };
  d.hayaletler.push(g);
  D.itmeUygula(d, 500, 500, 40, 2, 201);
  assert.ok(g.itme);
  const hiz = Math.sqrt(g.itme.vx * g.itme.vx + g.itme.vy * g.itme.vy);
  assert.ok(hiz > 100);
});

sina('16 itmeAdim sönüm ve bitiş', () => {
  const { d } = s13_kur(1, 7);
  const g = { id: 202, x: 500, y: 500, r: 16, hp: 3, hiz: 10, bolge: 1, cikis: 0, yumusak: 0, atici: false, itme: { vx: 100, vy: 0, t: 0 } };
  d.hayaletler.push(g);
  const aktif = D.itmeAdim(d, g, 1 / 30);
  assert.equal(aktif, true);
  assert.ok(g.itme);
  assert.ok(g.itme.t > 0);
  g.itme.t = 0.7;
  assert.equal(D.itmeAdim(d, g, 1 / 30), false);
  assert.equal(g.itme, null);
});

sina('17 oda YOLCULUK ve YOL_DURUM iletileri', () => {
  const { oda, kutu } = d_odaKur();
  const id = d_katil(oda);
  d_haritaYukle(oda, id);
  oda.mesaj(id, P.yolculukYaz(s13_yolculuk(42)));
  oda.mesaj(id, P.yolDurumYaz({ aktif: 2, bayrak: 0, kopru: 1, dis: 0 }));
  assert.ok(oda.istatistik.yolculuk >= 1);
  assert.ok(oda.istatistik.yolDurum >= 1);
});

for (const s of sonuclar) console.log(s);
console.log(basarisiz === 0 ? 'TÜMÜ GEÇTİ' : basarisiz + ' BAŞARISIZ');
process.exit(basarisiz === 0 ? 0 : 1);
