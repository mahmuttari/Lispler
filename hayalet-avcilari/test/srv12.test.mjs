// SRV12 (S3b): atış türleri (parabol, büyü, yuvarlanan top, dinamit) sunucuda, tarayıcısız çekirdek sınaması. Bölümler: A protokol v5,
// B dünya (tür seçimi, atış, mermi adımı, vuruş, ağ kaydı), C game.js sayı eşleşmesi + Math.random yokluğu, D oda iletileri ve bant. Sınamaları EVREN yazdı (Claude birleştirdi).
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
const SBT = require(path.join(KOK, 'www/cekirdek/sabitler.js')); // HIZ1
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

// ---------------- A: protokol v4 (T1) ----------------

// ---------------- A + B: protokol v5 ve çekirdek atış türleri (T1) ----------------
const ATIS = fs.readFileSync(path.join(KOK, 'www/hayalet-atis.js'), 'utf8'); // SRV12
function b12hash() { // SRV12
  const m = ATIS.match(/function atisHash\([\s\S]*?\n\}/); // SRV12
  assert.ok(m, 'atisHash bulunamadi'); // SRV12
  return new Function('return ' + m[0])(); // SRV12
} // SRV12
function b12kur(v) { const r = kur(v); r.d.dogumKapali = true; return r; } // SRV12 (Claude): doğal doğum kapalı
function b12hayalet(x, y, tur) { // SRV12
  return { id: 9001, x: x, y: y, r: 22, hp: 2, maxHp: 2, hiz: 0, gezAci: 0, gezBitis: 0, atici: true, atisTur: tur || 0, atisSonraki: 0, dinamitci: false, dinBekle: 0, dinId: 0 }; // SRV12
} // SRV12
function b12mermi(id, tur, x, y, vx, vy) { // SRV12
  return { id: id, tur: tur, sahip: 9001, x: x, y: y, vx: vx || 0, vy: vy || 0, aci: 0, hiz: 0, omur: 3 }; // SRV12
} // SRV12
function b12olaylar(d, tur) { // SRV12
  return d.olaylar.filter(function (o) { return o.tur === tur; }); // SRV12
} // SRV12
function b12adim(d, id) { // SRV12
  if (d.dogumKapali) d.dogumAcik = false; // SRV12 (Claude)
  D.adim(d, { [id]: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30); // SRV12
} // SRV12

sina('A1 protokol v5', () => { // SRV12
  assert.equal(P.SURUM, 8); // SRV15: protokol v8
  assert.deepEqual(P.DMERMI_NEDEN, { DEGDI: 1, VURULDU: 2, PATLADI: 3, CAN: 4, SONDU: 5 }); // SRV12
  assert.equal(P.TUR.DMERMI, 19); // SRV12
  assert.equal(P.TUR.GORUS, 20); // SRV12
}); // SRV12

sina('A2 DMERMI gidis-donus', () => { // SRV12
  const kayitlar = [ // SRV12
    { kimlik: 1, tur: 2, sahip: 2, x: 10, y: 20, a: 300, b: 400, omur: 1.0 }, // SRV12
    { kimlik: 2, tur: 3, sahip: 2, x: 10, y: 20, a: 1234, b: 150, omur: 2.0 }, // SRV12
    { kimlik: 3, tur: 4, sahip: 2, x: 10, y: 20, a: 1234, b: 175 + 4096 * 2, omur: 5.0 }, // SRV12
    { kimlik: 4, tur: 5, sahip: 2, x: 10, y: 20, a: 500, b: 1800, omur: 1.3 }, // SRV12
  ]; // SRV12
  for (const k of kayitlar) { // SRV12
    const o = P.dmermiOku(P.dmermiYaz({ tick: 1, olcek: 5, liste: [k] })).liste[0]; // SRV12
    assert.equal(o.tur, k.tur); // SRV12
    assert.equal(o.a, k.a); // SRV12
    assert.equal(o.b, k.b); // SRV12
  } // SRV12
  const top = P.dmermiOku(P.dmermiYaz({ tick: 1, olcek: 5, liste: [kayitlar[2]] })).liste[0]; // SRV12
  assert.equal(top.b & 4095, 175); // SRV12
  assert.equal(top.b >> 12, 2); // SRV12
}); // SRV12

sina('B1 atisHash esit', () => { // SRV12
  const oyunHash = b12hash(); // SRV12
  for (let id = 1; id <= 1000; id++) { // SRV12
    for (const bolum of [1, 5, 9]) { // SRV12
      for (const tuz of [1, 2, 3]) { // SRV12
        assert.equal(D.atisHash(id, bolum, tuz), oyunHash(id, bolum, tuz)); // SRV12
      } // SRV12
    } // SRV12
  } // SRV12
}); // SRV12

sina('B2 atisTurSec', () => { // SRV12
  const oyunHash = b12hash(); // SRV12
  const say = {}; // SRV12
  for (let id = 1; id <= 4000; id++) { // SRV12
    const t = D.atisTurSec({ bolum: 1, atEsikParabol: 3, atEsikBuyu: 5, atEsikTop: 7 }, id); // SRV12
    assert.equal(t, 0); // SRV12
    const t2 = D.atisTurSec({ bolum: 2, atEsikParabol: 3, atEsikBuyu: 5, atEsikTop: 7 }, id); // SRV12
    assert.equal(t2, 0); // SRV12
  } // SRV12
  const s3 = { bolum: 3, atEsikParabol: 3, atEsikBuyu: 5, atEsikTop: 7 }; // SRV12
  for (let id = 1; id <= 4000; id++) { // SRV12
    const t = D.atisTurSec(s3, id); // SRV12
    assert.ok(t === 0 || t === 2); // SRV12
    say[t] = (say[t] || 0) + 1; // SRV12
  } // SRV12
  assert.ok(Math.abs(say[0] / 4000 - 0.5) < 0.05); // SRV12
  assert.ok(Math.abs(say[2] / 4000 - 0.5) < 0.05); // SRV12
  const s5 = { bolum: 5, atEsikParabol: 3, atEsikBuyu: 5, atEsikTop: 7 }; // SRV12
  const say5 = {}; // SRV12
  for (let id = 1; id <= 4000; id++) { // SRV12
    const t = D.atisTurSec(s5, id); // SRV12
    say5[t] = (say5[t] || 0) + 1; // SRV12
  } // SRV12
  for (const t of [0, 2, 3]) assert.ok(Math.abs(say5[t] / 4000 - 1 / 3) < 0.05); // SRV12
  for (const bolum of [7, 12]) { // SRV12
    const s = { bolum: bolum, atEsikParabol: 3, atEsikBuyu: 5, atEsikTop: 7 }; // SRV12
    const sy = {}; // SRV12
    for (let id = 1; id <= 4000; id++) { // SRV12
      const t = D.atisTurSec(s, id); // SRV12
      sy[t] = (sy[t] || 0) + 1; // SRV12
    } // SRV12
    for (const t of [0, 2, 3, 4]) assert.ok(Math.abs(sy[t] / 4000 - 0.25) < 0.05); // SRV12
  } // SRV12
  for (const bolum of [3, 5, 7, 9]) { // SRV12
    const s = { bolum: bolum, atEsikParabol: 3, atEsikBuyu: 5, atEsikTop: 7 }; // SRV12
    const liste = [0]; // SRV12
    if (bolum >= 3) liste.push(2); // SRV12
    if (bolum >= 5) liste.push(3); // SRV12
    if (bolum >= 7) liste.push(4); // SRV12
    for (let id = 1; id <= 2000; id++) { // SRV12
      assert.equal(D.atisTurSec(s, id), liste[oyunHash(id, bolum, 1) % liste.length]); // SRV12
    } // SRV12
  } // SRV12
}); // SRV12

sina('B3 dinamitciMi', () => { // SRV12
  const oyunHash = b12hash(); // SRV12
  const s8 = { bolum: 8, atEsikDinamit: 9, atDinamitciYuzde: 15 }; // SRV12
  for (let id = 1; id <= 4000; id++) assert.equal(D.dinamitciMi(s8, id), false); // SRV12
  const s9 = { bolum: 9, atEsikDinamit: 9, atDinamitciYuzde: 15 }; // SRV12
  let n = 0; // SRV12
  for (let id = 1; id <= 4000; id++) { // SRV12
    const v = D.dinamitciMi(s9, id); // SRV12
    if (v) n++; // SRV12
    assert.equal(v, oyunHash(id, 9, 2) % 100 < 15); // SRV12
  } // SRV12
  assert.ok(Math.abs(n / 4000 - 0.15) < 0.03); // SRV12
}); // SRV12

sina('B4 dogum', () => { // SRV12
  const { d, id } = kur(); // SRV12
  D.oyunAyarla(d, 9, 3); // SRV12
  let din = false, atici = false; // SRV12
  for (let i = 0; i < 300; i++) { // SRV12
    d.hayaletler.length = 0; // SRV12
    d.dogumAcik = true; // SRV12
    d.dogumSayac = 0; // SRV12
    D.adim(d, { [id]: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30); // SRV12
    const g = d.hayaletler[d.hayaletler.length - 1]; // SRV12
    if (!g) continue; // SRV12
    assert.equal(g.atisTur, g.atici ? D.atisTurSec(d.s, g.id) : 0); // SRV12
    assert.equal(g.dinamitci, !g.atici && D.dinamitciMi(d.s, g.id)); // SRV12
    if (g.atici) atici = true; // SRV12
    if (g.dinamitci) { // SRV12
      din = true; // SRV12
      const f = g.dinBekle - d.sure; // SRV12
      assert.ok(f >= 1.2 - 0.05 && f < 3.6); // SRV12
    } // SRV12
  } // SRV12
  assert.ok(din && atici); // SRV12
  const d1 = D.olustur({ tohum: 42 }); d1.oyun = true; D.oyuncuEkle(d1); D.haritaAyarla(d1); D.oyuncuIsinla(d1, 1, 800, 600); D.oyunAyarla(d1, 9, 3); // SRV12
  const d2 = D.olustur({ tohum: 42 }); d2.oyun = true; D.oyuncuEkle(d2); D.haritaAyarla(d2); D.oyuncuIsinla(d2, 1, 800, 600); D.oyunAyarla(d2, 9, 3); // SRV12
  d2.s.atEsikParabol = 999; d2.s.atEsikBuyu = 999; d2.s.atEsikTop = 999; d2.s.atEsikDinamit = 999; // SRV12
  for (let i = 0; i < 300; i++) { // SRV12
    d1.hayaletler.length = 0; d2.hayaletler.length = 0; // SRV12
    d1.dogumAcik = true; d1.dogumSayac = 0; // SRV12
    d2.dogumAcik = true; d2.dogumSayac = 0; // SRV12
    D.adim(d1, { 1: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30); // SRV12
    D.adim(d2, { 1: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30); // SRV12
    const a = d1.hayaletler[d1.hayaletler.length - 1]; // SRV12
    const b = d2.hayaletler[d2.hayaletler.length - 1]; // SRV12
    if (!a || !b) continue; // SRV12
    assert.equal(a.x, b.x); assert.equal(a.y, b.y); assert.equal(a.hiz, b.hiz); assert.equal(a.atici, b.atici); // SRV12
  } // SRV12
}); // SRV12

sina('B5 parabol', () => { // SRV12
  const { d, id } = b12kur(); // SRV12
  D.oyunAyarla(d, 1, 3); // SRV12
  const p = D.oyuncuBul(d, id); // SRV12
  const h = b12hayalet(p.x + 300, p.y, 2); // SRV12
  d.hayaletler.push(h); // SRV12
  b12adim(d, id); // SRV12
  assert.equal(d.dmermiler.length, 1); // SRV12
  const m = d.dmermiler[0]; // SRV12
  assert.equal(m.tur, 2); // SRV12
  assert.ok(Math.abs(m.tx - p.x) <= 1); // SRV12
  assert.ok(Math.abs(m.ty - p.y) <= 1); // SRV12
  assert.equal(m.T, 1.25); // SRV12
  assert.equal(d.dmermiYeni.length, 1); // SRV12
  const atisAni = d.sure; // SRV12
  let indi = -1; // SRV12
  for (let k = 0; k < 60; k++) { // SRV12
    d.olaylar.length = 0; // SRV12
    b12adim(d, id); // SRV12
    if (d.dmermiler.length === 0) { indi = k + 1; break; } // SRV12
  } // SRV12
  assert.ok(indi === 37 || indi === 38); // SRV12
  const o6 = b12olaylar(d, 6); // SRV12
  const o2 = b12olaylar(d, 2); // SRV12
  assert.equal(o6.length, 1); assert.equal(o6[0].b, 3); // SRV12
  assert.equal(o2.length, 1); assert.equal(o2[0].a, id); // SRV12
  assert.ok(Math.abs(p.dokunulmaz - 1.2) < 1e-9); // SRV12
  assert.ok(Math.abs(h.atisSonraki - (atisAni + 2.4)) < 0.05); // SRV12
}); // SRV12

sina('B6 parabol menzil', () => { // SRV12
  const { d, id } = b12kur(); // SRV12
  D.oyunAyarla(d, 1, 3); // SRV12
  const p = D.oyuncuBul(d, id); // SRV12
  const h = b12hayalet(p.x + 50, p.y, 2); // SRV12
  d.hayaletler.push(h); // SRV12
  b12adim(d, id); // SRV12
  const m = d.dmermiler[0]; // SRV12
  assert.ok(Math.abs(m.tx - (h.x - 110)) <= 1); // SRV12
  d.dmermiler.length = 0; d.dmermiYeni.length = 0; // SRV12
  D.gorusAyarla(d, id, 2000, 2000); // SRV12
  D.oyuncuIsinla(d, id, h.x - 690, h.y); // SRV12
  h.atisSonraki = 0; // SRV12
  b12adim(d, id); // SRV12
  const m2 = d.dmermiler[0]; // SRV12
  assert.ok(Math.abs(m2.tx - (h.x - 560)) <= 1); // SRV12
  d.dmermiler.length = 0; d.dmermiYeni.length = 0; // SRV12
  h.x = 300; // SRV12
  D.oyuncuIsinla(d, id, 10, h.y); // SRV12
  h.atisSonraki = 0; // SRV12
  b12adim(d, id); // SRV12
  assert.equal(d.dmermiler[0].tx, 24); // SRV12
}); // SRV12

sina('B7 parabol alani', () => { // SRV12
  const topla = (dd, ii, mid, n) => { const t = []; for (let k = 0; k < n; k++) { b12adim(dd, ii); for (const o of dd.olaylar) t.push(o); if (!dd.dmermiler.some(m => m.id === mid)) break; } return t; }; // SRV12
  const { d, id } = b12kur(); // SRV12
  D.oyunAyarla(d, 1, 3); // SRV12
  const p = D.oyuncuBul(d, id); // SRV12
  const h = b12hayalet(p.x + 300, p.y, 2); // SRV12
  d.hayaletler.push(h); // SRV12
  b12adim(d, id); // SRV12
  const mid = d.dmermiler[0].id; // SRV12
  D.oyuncuIsinla(d, id, p.x + 39, p.y); // SRV12
  const t1 = topla(d, id, mid, 60); // SRV12
  assert.ok(t1.filter(o => o.tur === 2).length >= 1); // SRV12
  const { d: d2, id: id2 } = b12kur(); // SRV12
  D.oyunAyarla(d2, 1, 3); // SRV12
  const p2 = D.oyuncuBul(d2, id2); // SRV12
  const h2 = b12hayalet(p2.x + 300, p2.y, 2); // SRV12
  d2.hayaletler.push(h2); // SRV12
  b12adim(d2, id2); // SRV12
  const mid2 = d2.dmermiler[0].id; // SRV12
  D.oyuncuIsinla(d2, id2, p2.x + 41, p2.y); // SRV12
  const t2 = topla(d2, id2, mid2, 60); // SRV12
  assert.equal(t2.filter(o => o.tur === 2).length, 0); // SRV12
  assert.ok(t2.filter(o => o.tur === 6 && o.b === 3).length >= 1); // SRV12
  const { d: d3, id: id3 } = b12kur(b_izgara([{ x0: 900, y0: 0, x1: 920, y1: 1200 }]).veri); // SRV12
  D.oyunAyarla(d3, 1, 3); // SRV12
  const p3 = D.oyuncuBul(d3, id3); // SRV12
  const h3 = b12hayalet(p3.x + 300, p3.y, 2); // SRV12
  d3.hayaletler.push(h3); // SRV12
  b12adim(d3, id3); // SRV12
  const mid3 = d3.dmermiler[0].id; // SRV12
  const t3 = topla(d3, id3, mid3, 60); // SRV12
  assert.ok(t3.filter(o => o.tur === 6 && o.b === 3).length >= 1); // SRV12
}); // SRV12

sina('B8 parabol yol', () => { // SRV12
  const { d, id } = b12kur(); // SRV12
  D.oyunAyarla(d, 1, 3); // SRV12
  const p = D.oyuncuBul(d, id); // SRV12
  const h = b12hayalet(p.x + 300, p.y, 2); // SRV12
  d.hayaletler.push(h); // SRV12
  b12adim(d, id); // SRV12
  const id2 = D.oyuncuEkle(d); // SRV12
  D.oyuncuIsinla(d, id2, p.x + 150, p.y); // SRV12
  for (let k = 0; k < 60 && d.dmermiler.length; k++) b12adim(d, id); // SRV12
  assert.equal(b12olaylar(d, 2).filter(function (o) { return o.a === id2; }).length, 0); // SRV12
  const { d: d2, id: id3 } = b12kur(); // SRV12
  D.oyunAyarla(d2, 1, 3); // SRV12
  const p2 = D.oyuncuBul(d2, id3); // SRV12
  D.oyuncuAyar(d2, id3, 0, 8); // SRV12
  const h2 = b12hayalet(p2.x + 300, p2.y, 2); // SRV12
  d2.hayaletler.push(h2); // SRV12
  b12adim(d2, id3); // SRV12
  for (let k = 0; k < 60 && d2.dmermiler.length; k++) b12adim(d2, id3); // SRV12
  assert.equal(b12olaylar(d2, 2).length, 0); // SRV12
}); // SRV12

sina('B9 buyu', () => { // SRV12
  const { d, id } = b12kur(); // SRV12
  D.oyunAyarla(d, 1, 3); // SRV12
  const p = D.oyuncuBul(d, id); // SRV12
  const m = b12mermi(5001, 3, p.x - 700, p.y, S.buyuHiz, 0); // SRV12
  m.hiz = S.buyuHiz; m.omur = S.buyuOmur; // SRV12
  d.dmermiler.push(m); // SRV12
  let adim = 0; // SRV12
  for (let k = 0; k < 200; k++) { // SRV12
    const boy = Math.sqrt(m.vx * m.vx + m.vy * m.vy); // SRV12
    assert.ok(Math.abs(boy - S.buyuHiz) < 0.01); // SRV12
    d.olaylar.length = 0; // SRV12
    b12adim(d, id); // SRV12
    adim++; // SRV12
    if (b12olaylar(d, 6).some(function (o) { return o.b === 5; })) break; // SRV12
  } // SRV12
  assert.ok(Math.abs(adim - S.buyuOmur * 30) <= 1, 'adim ' + adim); // SRV12
  const { d: d2, id: id2 } = b12kur(); // SRV12
  D.oyunAyarla(d2, 1, 3); // SRV12
  const p2 = D.oyuncuBul(d2, id2); // SRV12
  const m2 = b12mermi(5002, 3, p2.x + 200, p2.y, S.buyuHiz, 0); // SRV12
  m2.hiz = S.buyuHiz; m2.omur = S.buyuOmur; // SRV12
  d2.dmermiler.push(m2); // SRV12
  b12adim(d2, id2); // SRV12
  const a0 = Math.atan2(m2.vy, m2.vx); // SRV12
  D.oyuncuIsinla(d2, id2, p2.x + 200, p2.y + 300); // SRV12
  b12adim(d2, id2); // SRV12
  const a1 = Math.atan2(m2.vy, m2.vx); // SRV12
  let fark = a1 - a0; // SRV12
  while (fark > Math.PI) fark -= 2 * Math.PI; // SRV12
  while (fark < -Math.PI) fark += 2 * Math.PI; // SRV12
  assert.ok(Math.abs(fark) <= S.buyuDonus / 30 + 1e-6); // SRV12
  const { d: d3, id: id3 } = b12kur(b_izgara([{ x0: 900, y0: 0, x1: 920, y1: 1200 }]).veri); // SRV12
  D.oyunAyarla(d3, 1, 3); // SRV12
  const p3 = D.oyuncuBul(d3, id3); // SRV12
  const m3 = b12mermi(5003, 3, p3.x + 150, p3.y, -S.buyuHiz, 0); // SRV12 (Claude): duvara (900-920) doğru
  m3.hiz = S.buyuHiz; m3.omur = S.buyuOmur; // SRV12
  d3.dmermiler.push(m3); // SRV12
  let sondu = false; // SRV12
  for (let k = 0; k < 120; k++) { // SRV12
    d3.olaylar.length = 0; // SRV12
    b12adim(d3, id3); // SRV12
    if (b12olaylar(d3, 6).some(function (o) { return o.b === 5; })) { sondu = true; break; } // SRV12
  } // SRV12
  assert.ok(sondu); // SRV12
  const { d: d4, id: id4 } = b12kur(); // SRV12
  D.oyunAyarla(d4, 1, 3); // SRV12
  const p4 = D.oyuncuBul(d4, id4); // SRV12
  const m4 = b12mermi(5004, 3, p4.x + 20, p4.y, -S.buyuHiz, 0); // SRV12 (Claude): oyuncuya doğru, temas yarıçapı içinde
  m4.hiz = S.buyuHiz; m4.omur = S.buyuOmur; // SRV12
  d4.dmermiler.push(m4); // SRV12
  b12adim(d4, id4); // SRV12
  assert.ok(b12olaylar(d4, 2).length >= 1); // SRV12
  assert.equal(d4.dmermiler.length, 0); // SRV12
}); // SRV12

sina('B10 buyu hedefi', () => { // SRV12
  const { d, id } = b12kur(); // SRV12
  D.oyunAyarla(d, 1, 3); // SRV12
  const p = D.oyuncuBul(d, id); // SRV12
  D.oyuncuAyar(d, id, 0, 1); // SRV12
  const id2 = D.oyuncuEkle(d); // SRV12
  D.oyuncuIsinla(d, id2, p.x + 100, p.y + 300); // SRV12
  const m = b12mermi(5001, 3, p.x + 100, p.y, 150, 0); // SRV12
  m.hiz = 150; m.omur = 2.5; // SRV12
  d.dmermiler.push(m); // SRV12
  b12adim(d, id); // SRV12
  assert.ok(m.vy > 0); // SRV12
}); // SRV12

sina('B11 top', () => { // SRV12
  const { d, id } = b12kur(); // SRV12
  D.oyunAyarla(d, 1, 3); // SRV12
  const p = D.oyuncuBul(d, id); // SRV12
  const m = b12mermi(5001, 4, p.x + 100, p.y, 175, 0); // SRV12
  m.hiz = 175; m.omur = 7; m.hp = 2; m.seke = 0; m.yeniden = false; // SRV12
  d.dmermiler.push(m); // SRV12
  let sekti = false; // SRV12
  for (let k = 0; k < 200; k++) { // SRV12
    d.dmermiYeni.length = 0; // SRV12
    b12adim(d, id); // SRV12
    if (m.seke === 1) { // SRV12
      assert.ok(m.vx < 0); // SRV12
      assert.ok(d.dmermiYeni.indexOf(m) >= 0); // SRV12
      sekti = true; break; // SRV12
    } // SRV12
  } // SRV12
  assert.ok(sekti); // SRV12
  const { d: d2, id: id2 } = b12kur(); // SRV12
  D.oyunAyarla(d2, 1, 3); // SRV12
  const p2 = D.oyuncuBul(d2, id2); // SRV12
  const m2 = b12mermi(5002, 4, p2.x + 100, p2.y, 175, 0); // SRV12
  m2.hiz = 175; m2.omur = 7; m2.hp = 2; m2.seke = 0; m2.yeniden = false; // SRV12
  d2.dmermiler.push(m2); // SRV12
  let sondu = false; // SRV12
  for (let k = 0; k < 400; k++) { // SRV12
    d2.olaylar.length = 0; // SRV12
    b12adim(d2, id2); // SRV12
    if (b12olaylar(d2, 6).some(function (o) { return o.b === 5; })) { sondu = true; break; } // SRV12
  } // SRV12
  assert.ok(sondu); // SRV12
  const { d: d3, id: id3 } = b12kur(); // SRV12
  D.oyunAyarla(d3, 1, 3); // SRV12
  const p3 = D.oyuncuBul(d3, id3); // SRV12
  const m3 = b12mermi(5003, 4, 8, p3.y, -175, 0); // SRV12
  m3.hiz = 175; m3.omur = 7; m3.hp = 2; m3.seke = 0; m3.yeniden = false; // SRV12
  d3.dmermiler.push(m3); // SRV12
  b12adim(d3, id3); // SRV12
  assert.ok(m3.vx > 0); // SRV12
  const { d: d4, id: id4 } = b12kur(); // SRV12
  D.oyunAyarla(d4, 1, 3); // SRV12
  d4.s.topSeke = 999; // SRV12
  const p4 = D.oyuncuBul(d4, id4); // SRV12
  p4.gorunmez = true; // SRV12
  const m4 = b12mermi(5004, 4, 100, p4.y, 175, 0); // SRV12
  m4.hiz = 175; m4.omur = 7; m4.hp = 2; m4.seke = 0; m4.yeniden = false; // SRV12
  d4.dmermiler.push(m4); // SRV12
  let adim = 0; // SRV12
  for (let k = 0; k < 400; k++) { // SRV12
    d4.olaylar.length = 0; // SRV12
    b12adim(d4, id4); // SRV12
    adim++; // SRV12
    if (b12olaylar(d4, 6).some(function (o) { return o.b === 5; })) break; // SRV12
  } // SRV12
  assert.ok(adim >= 209 && adim <= 211); // SRV12
  const { d: d5, id: id5 } = b12kur(); // SRV12
  D.oyunAyarla(d5, 1, 3); // SRV12
  const p5 = D.oyuncuBul(d5, id5); // SRV12
  const m5 = b12mermi(5005, 4, p5.x + 15, p5.y, 175, 0); // SRV12
  m5.hiz = 175; m5.omur = 7; m5.hp = 2; m5.seke = 0; m5.yeniden = false; // SRV12
  d5.dmermiler.push(m5); // SRV12
  b12adim(d5, id5); // SRV12
  assert.ok(b12olaylar(d5, 2).length >= 1); // SRV12
}); // SRV12

sina('B12 top vurusu', () => { // SRV12
  const { d, id } = b12kur(); // SRV12
  D.oyunAyarla(d, 1, 3); // SRV12
  const p = D.oyuncuBul(d, id); // SRV12
  const m = b12mermi(5001, 4, p.x + 400, p.y + 400, 175, 0); // SRV12
  m.hiz = 175; m.omur = 7; m.hp = 2; m.seke = 0; m.yeniden = false; // SRV12
  d.dmermiler.push(m); // SRV12
  assert.equal(D.dmermiVur(d, id, 5001, 1), true); // SRV12
  assert.equal(m.hp, 1); // SRV12
  assert.ok(d.dmermiler.indexOf(m) >= 0); // SRV12
  assert.ok(b12olaylar(d, 6).some(function (o) { return o.a === 5001 && o.b === 4; })); // SRV12
  d.olaylar.length = 0; // SRV12
  assert.equal(D.dmermiVur(d, id, 5001, 1), true); // SRV12
  assert.equal(d.dmermiler.length, 0); // SRV12
  assert.ok(b12olaylar(d, 6).some(function (o) { return o.b === 2; })); // SRV12
  const m2 = b12mermi(5002, 4, p.x + 400, p.y + 400, 175, 0); // SRV12
  m2.hiz = 175; m2.omur = 7; m2.hp = 2; m2.seke = 0; m2.yeniden = false; // SRV12
  d.dmermiler.push(m2); // SRV12
  d.olaylar.length = 0; // SRV12
  assert.equal(D.dmermiVur(d, id, 5002, 8), true); // SRV12
  assert.equal(d.dmermiler.length, 0); // SRV12
  assert.ok(b12olaylar(d, 6).some(function (o) { return o.b === 2; })); // SRV12
  const m3 = b12mermi(5003, 0, p.x + 400, p.y + 400, 240, 0); // SRV12
  d.dmermiler.push(m3); // SRV12
  assert.equal(D.dmermiVur(d, id, 5003), true); // SRV12
  assert.equal(d.dmermiler.length, 0); // SRV12
}); // SRV12

sina('B13 tavan', () => { // SRV12
  const { d, id } = b12kur(); // SRV12
  D.oyunAyarla(d, 1, 3); // SRV12
  const p = D.oyuncuBul(d, id); // SRV12
  for (let i = 0; i < 7; i++) { // SRV12
    const h = b12hayalet(p.x + 300, p.y, 2); // SRV12
    h.id = 9000 + i; // SRV12
    d.hayaletler.push(h); // SRV12
  } // SRV12
  b12adim(d, id); // SRV12
  assert.equal(d.dmermiler.length, 6); // SRV12
  assert.ok(Math.abs(d.hayaletler[6].atisSonraki - (d.sure + 0.6)) < 0.05); // SRV12
  const { d: d2, id: id2 } = b12kur(); // SRV12
  D.oyunAyarla(d2, 1, 3); // SRV12
  const p2 = D.oyuncuBul(d2, id2); // SRV12
  for (let i = 0; i < 11; i++) { // SRV12
    const h = b12hayalet(p2.x + 300, p2.y, 3); // SRV12
    h.id = 9000 + i; // SRV12
    d2.hayaletler.push(h); // SRV12
  } // SRV12
  b12adim(d2, id2); // SRV12
  assert.equal(d2.dmermiler.length, 10); // SRV12
  const { d: d3, id: id3 } = b12kur(); // SRV12
  D.oyunAyarla(d3, 1, 3); // SRV12
  const p3 = D.oyuncuBul(d3, id3); // SRV12
  for (let i = 0; i < 6; i++) { // SRV12
    const h = b12hayalet(p3.x + 300, p3.y, 4); // SRV12
    h.id = 9000 + i; // SRV12
    d3.hayaletler.push(h); // SRV12
  } // SRV12
  b12adim(d3, id3); // SRV12
  assert.equal(d3.dmermiler.length, 5); // SRV12
}); // SRV12

sina('B14 dinamit', () => { // SRV12
  const { d, id } = b12kur(); // SRV12
  D.oyunAyarla(d, 9, 3); // SRV12
  const p = D.oyuncuBul(d, id); // SRV12
  const h = b12hayalet(p.x + 50, p.y, 0); // SRV12
  h.atici = false; h.dinamitci = true; h.dinBekle = 0; // SRV12
  d.hayaletler.push(h); // SRV12
  b12adim(d, id); // SRV12
  const dm = d.dmermiler.filter(function (m) { return m.tur === 5; }); // SRV12
  assert.equal(dm.length, 1); // SRV12
  assert.equal(dm[0].x, h.x); assert.equal(dm[0].y, h.y); // SRV12
  assert.equal(dm[0].vx, 0); assert.equal(dm[0].vy, 0); // SRV12
  assert.equal(h.dinId, dm[0].id); // SRV12
  assert.ok(Math.abs(h.dinBekle - (d.sure + 6.3)) < 0.05); // SRV12
  b12adim(d, id); // SRV12
  assert.equal(d.dmermiler.filter(function (m) { return m.tur === 5; }).length, 1); // SRV12
  let pat = -1; // SRV12
  for (let k = 0; k < 80; k++) { // SRV12
    d.olaylar.length = 0; // SRV12
    b12adim(d, id); // SRV12
    if (b12olaylar(d, 6).some(function (o) { return o.b === 3; })) { pat = k + 1; break; } // SRV12
  } // SRV12
  assert.ok(pat >= 51 && pat <= 54); // SRV12
  assert.ok(b12olaylar(d, 2).length >= 1); // SRV12
  assert.ok(Math.abs(h.dinBekle - (d.sure + 4.5)) < 0.05); // SRV12
}); // SRV12

sina('B15 dinamit erken', () => { // SRV12
  const { d, id } = b12kur(); // SRV12
  D.oyunAyarla(d, 9, 3); // SRV12
  const p = D.oyuncuBul(d, id); // SRV12
  const h = b12hayalet(p.x + 40, p.y, 0); // SRV12
  h.atici = false; h.dinamitci = true; h.dinBekle = 0; // SRV12
  d.hayaletler.push(h); // SRV12
  const h2 = b12hayalet(h.x + 50, h.y, 0); // SRV12
  h2.id = 9002; h2.hp = 2; h2.maxHp = 2; h2.atici = false; // SRV12
  d.hayaletler.push(h2); // SRV12
  const h3 = b12hayalet(h.x + 50, h.y + 40, 0); // SRV12
  h3.id = 9003; h3.hp = 5; h3.maxHp = 5; h3.atici = false; // SRV12
  d.hayaletler.push(h3); // SRV12
  const h4 = b12hayalet(h.x + 90, h.y, 0); // SRV12
  h4.id = 9004; h4.hp = 2; h4.maxHp = 2; h4.atici = false; // SRV12
  d.hayaletler.push(h4); // SRV12
  b12adim(d, id); // SRV12
  const dm = d.dmermiler.filter(function (m) { return m.tur === 5; })[0]; // SRV12
  d.olaylar.length = 0; // SRV12
  p.dokunulmaz = 0; // SRV12
  assert.equal(D.dmermiVur(d, id, dm.id, 1), true); // SRV12
  assert.ok(b12olaylar(d, 6).some(function (o) { return o.b === 3; })); // SRV12
  assert.ok(b12olaylar(d, 1).some(function (o) { return o.a === 9002 && o.b === id; })); // SRV12
  assert.ok(b12olaylar(d, 5).some(function (o) { return o.a === 9003; })); // SRV12
  assert.equal(h3.hp, 2); // SRV12
  assert.equal(h4.hp, 2); // SRV12
  assert.ok(b12olaylar(d, 2).length >= 1); // SRV12
  const { d: d2, id: id2 } = b12kur(); // SRV12
  D.oyunAyarla(d2, 9, 3); // SRV12
  const p2 = D.oyuncuBul(d2, id2); // SRV12
  const h5 = b12hayalet(p2.x + 40, p2.y, 0); // SRV12
  h5.atici = false; h5.dinamitci = true; h5.dinBekle = 0; // SRV12
  d2.hayaletler.push(h5); // SRV12
  b12adim(d2, id2); // SRV12
  const dm2 = d2.dmermiler.filter(function (m) { return m.tur === 5; })[0]; // SRV12
  d2.olaylar.length = 0; // SRV12
  assert.equal(D.dmermiVur(d2, id2, dm2.id, 8), true); // SRV12
  assert.ok(b12olaylar(d2, 6).some(function (o) { return o.b === 2; })); // SRV12
  assert.equal(b12olaylar(d2, 2).length, 0); // SRV12
}); // SRV12

sina('B16 dinamit kosullari', () => { // SRV12
  const { d, id } = b12kur(); // SRV12
  D.oyunAyarla(d, 9, 3); // SRV12
  const p = D.oyuncuBul(d, id); // SRV12
  const h = b12hayalet(p.x + 720, p.y, 0); // SRV12
  h.atici = false; h.dinamitci = true; h.dinBekle = 0; // SRV12
  d.hayaletler.push(h); // SRV12
  b12adim(d, id); // SRV12
  assert.equal(d.dmermiler.filter(function (m) { return m.tur === 5; }).length, 0); // SRV12
  assert.ok(Math.abs(h.dinBekle - (d.sure + 0.5)) < 0.05); // SRV12
  const { d: d2, id: id2 } = b12kur(); // SRV12
  D.oyunAyarla(d2, 9, 3); // SRV12
  const p2 = D.oyuncuBul(d2, id2); // SRV12
  for (let i = 0; i < 6; i++) { // SRV12
    const mm = b12mermi(6000 + i, 5, p2.x + 400, p2.y + 400, 0, 0); // SRV12
    mm.t = 0; mm.omur = 1.8; // SRV12
    d2.dmermiler.push(mm); // SRV12
  } // SRV12
  const h2 = b12hayalet(p2.x + 200, p2.y, 0); // SRV12
  h2.atici = false; h2.dinamitci = true; h2.dinBekle = 0; // SRV12
  d2.hayaletler.push(h2); // SRV12
  b12adim(d2, id2); // SRV12
  assert.equal(d2.dmermiler.filter(function (m) { return m.tur === 5; }).length, 6); // SRV12
  assert.ok(Math.abs(h2.dinBekle - (d2.sure + 0.8)) < 0.05); // SRV12
  const { d: d3, id: id3 } = b12kur(); // SRV12
  D.oyunAyarla(d3, 9, 3); // SRV12
  const p3 = D.oyuncuBul(d3, id3); // SRV12
  const h3 = b12hayalet(p3.x + 200, p3.y, 0); // SRV12
  h3.atici = false; h3.dinamitci = true; h3.dinBekle = 0; h3.hp = 0; // SRV12
  d3.hayaletler.push(h3); // SRV12
  b12adim(d3, id3); // SRV12
  assert.equal(d3.dmermiler.filter(function (m) { return m.tur === 5; }).length, 0); // SRV12
}); // SRV12

sina('B17 yenileme', () => { // SRV12
  const { d, id } = b12kur(); // SRV12
  D.oyunAyarla(d, 1, 3); // SRV12
  const p = D.oyuncuBul(d, id); // SRV12
  const mb = b12mermi(5001, 3, 100, p.y, 150, 0); // SRV12
  mb.hiz = 150; mb.omur = 2.5; // SRV12
  const mt = b12mermi(5002, 4, 100, p.y + 100, 175, 0); // SRV12
  mt.hiz = 175; mt.omur = 7; mt.hp = 2; mt.seke = 0; mt.yeniden = false; // SRV12
  const md = b12mermi(5003, 0, 100, p.y + 200, 240, 0); // SRV12
  const mp = b12mermi(5004, 2, 100, p.y + 300, 0, 0); // SRV12
  mp.sx = mp.x; mp.sy = mp.y; mp.tx = mp.x + 100; mp.ty = mp.y; mp.t = 0; mp.T = 1.25; // SRV12
  const mdn = b12mermi(5005, 5, 100, p.y + 400, 0, 0); // SRV12
  mdn.t = 0; mdn.omur = 1.8; // SRV12
  d.dmermiler.push(mb, mt, md, mp, mdn); // SRV12
  let nb = 0, nt = 0, nd = 0, np = 0, ndn = 0; // SRV12
  for (let k = 0; k < 30; k++) { // SRV12
    d.dmermiYeni.length = 0; // SRV12
    b12adim(d, id); // SRV12
    if (d.dmermiYeni.indexOf(mb) >= 0) nb++; // SRV12
    if (d.dmermiYeni.indexOf(mt) >= 0) nt++; // SRV12
    if (d.dmermiYeni.indexOf(md) >= 0) nd++; // SRV12
    if (d.dmermiYeni.indexOf(mp) >= 0) np++; // SRV12
    if (d.dmermiYeni.indexOf(mdn) >= 0) ndn++; // SRV12
  } // SRV12
  assert.ok(nb >= 4 && nb <= 6); // SRV12
  assert.ok(nt >= 4 && nt <= 6); // SRV12
  assert.equal(nd, 0); // SRV12
  assert.equal(np, 0); // SRV12
  assert.equal(ndn, 0); // SRV12
}); // SRV12

sina('B18 dmermiKayit', () => { // SRV12
  const { d, id } = b12kur(); // SRV12
  D.oyunAyarla(d, 1, 3); // SRV12
  const p = D.oyuncuBul(d, id); // SRV12
  const mp = b12mermi(5001, 2, 100, 100, 0, 0); // SRV12
  mp.sx = 100; mp.sy = 100; mp.tx = 300; mp.ty = 400; mp.t = 0.5; mp.T = 1.25; // SRV12
  const kp = D.dmermiKayit(d, mp); // SRV12
  assert.equal(kp.a, 300); assert.equal(kp.b, 400); // SRV12
  assert.ok(Math.abs(kp.omur - 0.75) < 1e-9); // SRV12
  const mb = b12mermi(5002, 3, 100, 100, 150, 0); // SRV12
  mb.hiz = 150; mb.omur = 2.0; // SRV12
  const kb = D.dmermiKayit(d, mb); // SRV12
  const aci = kb.a / 65536 * 2 * Math.PI; // SRV12
  assert.ok(Math.abs(aci - Math.atan2(mb.vy, mb.vx)) < 0.001); // SRV12
  assert.equal(kb.b, 150); // SRV12
  const mt = b12mermi(5003, 4, 100, 100, 175, 0); // SRV12
  mt.hiz = 175; mt.omur = 5; mt.hp = 2; mt.seke = 0; mt.yeniden = false; // SRV12
  const kt = D.dmermiKayit(d, mt); // SRV12
  assert.equal(kt.b, 175 + 4096 * 2); // SRV12
  const mdn = b12mermi(5004, 5, 100, 100, 0, 0); // SRV12
  mdn.t = 0.5; mdn.omur = 1.3; // SRV12
  const kdn = D.dmermiKayit(d, mdn); // SRV12
  assert.equal(kdn.a, 500); assert.equal(kdn.b, 1800); // SRV12
  assert.ok(Math.abs(kdn.omur - 1.3) < 1e-9); // SRV12
  const md = b12mermi(5005, 0, 100, 100, 240, 0); // SRV12
  md.aci = 1234; md.hiz = 240; md.omur = 2; // SRV12
  const kd = D.dmermiKayit(d, md); // SRV12
  assert.equal(kd.a, 1234); assert.equal(kd.b, 240); // SRV12
}); // SRV12

sina('B19 belirlenimlilik', () => { // SRV12
  function kos(tohum) { // SRV12
    const d = D.olustur({ tohum: tohum }); d.oyun = true; // SRV12
    const id = D.oyuncuEkle(d); // SRV12
    D.haritaAyarla(d, 1600, 1200, 4, new Uint8Array(400 * 300)); // SRV12
    D.oyuncuIsinla(d, id, 800, 600); // SRV12
    D.oyunAyarla(d, 12, 3); // SRV12
    const turler = {}; // SRV12
    for (let k = 0; k < 1800; k++) { // SRV12
      D.adim(d, { [id]: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30); // SRV12
      for (const m of d.dmermiYeni) turler[m.tur] = true; // SRV12
    } // SRV12
    return { ozet: D.ozet(d), turler: turler, d: d }; // SRV12
  } // SRV12
  let r = null; // SRV12
  for (const tohum of [7, 8, 9, 10]) { // SRV12
    const a = kos(tohum); // SRV12
    if (a.turler[2] && a.turler[3] && a.turler[4] && a.turler[5]) { r = a; break; } // SRV12
  } // SRV12
  assert.ok(r, 'turler'); // SRV12
  const b = kos(7); // SRV12
  const a = kos(7); // SRV12
  assert.equal(a.ozet, b.ozet); // SRV12
  const canli = r.d.dmermiler[0]; // SRV12
  if (canli) { // SRV12
    const eski = r.d.ozet; // SRV12
    canli.vx += 1; // SRV12
    assert.notEqual(D.ozet(r.d), eski); // SRV12
  } // SRV12
}); // SRV12

sina('B20 temizlik', () => { // SRV12
  const { d, id } = b12kur(); // SRV12
  D.oyunAyarla(d, 9, 3); // SRV12
  const p = D.oyuncuBul(d, id); // SRV12
  const h = b12hayalet(p.x + 200, p.y, 0); // SRV12
  h.atici = false; h.dinamitci = true; h.dinBekle = 0; // SRV12
  d.hayaletler.push(h); // SRV12
  b12adim(d, id); // SRV12
  assert.ok(d.dmermiler.length > 0); // SRV12
  D.oyunAyarla(d, 1, 3); // SRV12
  assert.equal(d.dmermiler.length, 0); // SRV12
  const { d: d2, id: id2 } = b12kur(); // SRV12
  D.oyunAyarla(d2, 9, 3); // SRV12
  const p2 = D.oyuncuBul(d2, id2); // SRV12
  const h2 = b12hayalet(p2.x + 200, p2.y, 0); // SRV12
  h2.atici = false; h2.dinamitci = true; h2.dinBekle = 0; // SRV12
  d2.hayaletler.push(h2); // SRV12
  b12adim(d2, id2); // SRV12
  d2.hayaletler.length = 0; // SRV12
  for (let k = 0; k < 60; k++) b12adim(d2, id2); // SRV12
  assert.equal(d2.dmermiler.filter(function (m) { return m.tur === 5; }).length, 0); // SRV12
}); // SRV12

// ---------------- C + D: sabitler, istemci korumaları, oda (T2) ----------------
sina('C1 DENGE.atis.esik', () => { // SRV12
  const m = OYUN.match(/esik: \{ parabol: (\d+), buyu: (\d+), top: (\d+), dinamit: (\d+)/); // SRV12
  assert.ok(m, 'DENGE.atis.esik yok'); // SRV12
  assert.equal(Number(m[1]), S.atEsikParabol); // SRV12
  assert.equal(Number(m[2]), S.atEsikBuyu); // SRV12
  assert.equal(Number(m[3]), S.atEsikTop); // SRV12
  assert.equal(Number(m[4]), S.atEsikDinamit); // SRV12
});

sina('C2 dinamitci ve tavan', () => { // SRV12
  const m = OYUN.match(/dinamitci: ([\d.]+)/); // SRV12
  assert.ok(m, 'dinamitci yok'); // SRV12
  assert.equal(S.atDinamitciYuzde, Math.round(Number(m[1]) * 100)); // SRV12
  const n = OYUN.match(/tavan: \{ parabol: (\d+), buyu: (\d+), top: (\d+), dinamit: (\d+)/); // SRV12
  assert.ok(n, 'tavan yok'); // SRV12
  assert.equal(Number(n[1]), S.atTavanParabol); // SRV12
  assert.equal(Number(n[2]), S.atTavanBuyu); // SRV12
  assert.equal(Number(n[3]), S.atTavanTop); // SRV12
  assert.equal(Number(n[4]), S.atTavanDinamit); // SRV12
});

sina('C3 parabol sabitleri', () => { // SRV12
  const m = OYUN.match(/parabol: \{ ucus: ([\d.]+), tepe: \d+, min: (\d+), max: (\d+), yaricap: (\d+)/); // SRV12
  assert.ok(m, 'parabol yok'); // SRV12
  assert.equal(Number(m[1]), S.parabolUcus); // SRV12
  assert.equal(Number(m[2]), S.parabolMin); // SRV12
  assert.equal(Number(m[3]), S.parabolMax); // SRV12
  assert.equal(Number(m[4]), S.parabolYaricap); // SRV12
  assert.ok(/Math\.max\(24, Math\.min\(game\.worldW - 24/.test(ATIS), 'parabolKenar yok'); // SRV12
  assert.equal(S.parabolKenar, 24); // SRV12
}); // SRV12

sina('C4 buyu sabitleri', () => { // SRV12
  const m = OYUN.match(/buyu: \{ hiz: (\d+) \* HIZ_ORAN, omur: ([\d.]+) \/ HIZ_ORAN, donus: ([\d.]+) \* HIZ_ORAN, yaricap: (\d+)/); // SRV12
  assert.ok(m, 'buyu yok'); // SRV12
  assert.equal(Number(m[1]) * SBT.hizOran, S.buyuHiz); // SRV12
  assert.equal(Number(m[2]) / SBT.hizOran, S.buyuOmur); // SRV12
  assert.equal(Number(m[3]) * SBT.hizOran, S.buyuDonus); // SRV12
  assert.equal(Number(m[4]), S.buyuYaricap); // SRV12
});

sina('C5 top sabitleri', () => { // SRV12
  const m = OYUN.match(/top: \{ hiz: (\d+), omur: ([\d.]+), seke: (\d+), yaricap: (\d+), can: (\d+)/); // SRV12
  assert.ok(m, 'top yok'); // SRV12
  assert.equal(Number(m[1]), S.topHiz); // SRV12
  assert.equal(Number(m[2]), S.topOmur); // SRV12
  assert.equal(Number(m[3]), S.topSeke); // SRV12
  assert.equal(Number(m[4]), S.topYaricap); // SRV12
  assert.equal(Number(m[5]), S.topCan); // SRV12
  assert.ok(/c\.hiz \* dt \/ 6/.test(ATIS), 'topAltAdim yok'); // SRV12
  assert.equal(S.topAltAdim, 6); // SRV12
  assert.ok(/nx < 8/.test(ATIS), 'topKenar yok'); // SRV12
  assert.equal(S.topKenar, 8); // SRV12
  assert.ok(/c\.yaricap \* 0\.6/.test(ATIS), 'topDuvarCarpan yok'); // SRV12
  assert.equal(S.topDuvarCarpan, 0.6); // SRV12
  assert.ok(/c\.yaricap \* 0\.8/.test(ATIS), 'topTemasCarpan yok'); // SRV12
  assert.equal(S.topTemasCarpan, 0.8); // SRV12
});

sina('C6 dinamit sabitleri', () => { // SRV12
  const m = OYUN.match(/dinamit: \{ fitil: ([\d.]+), yaricap: (\d+), bekle: ([\d.]+), tut: [\d.]+, hayaletHasar: (\d+)/); // SRV12
  assert.ok(m, 'dinamit yok'); // SRV12
  assert.equal(Number(m[1]), S.dinFitil); // SRV12
  assert.equal(Number(m[2]), S.dinYaricap); // SRV12
  assert.equal(Number(m[3]), S.dinBekle); // SRV12
  assert.equal(Number(m[4]), S.dinHayaletHasar); // SRV12
  assert.ok(/now \+ 1200 \+ \(atisHash\(kimlik\(g\), game\.level, 3\) % 2400\)/.test(ATIS), 'dinIlk yok'); // SRV12
  assert.equal(S.dinIlkAlt * 1000, 1200); // SRV12
  assert.equal(S.dinIlkAralikMs, 2400); // SRV12
  assert.ok(/g\._dinBekle = now \+ 800/.test(ATIS), 'dinDoluBekle yok'); // SRV12
  assert.equal(S.dinDoluBekle * 1000, 800); // SRV12
  assert.ok(/!atisAtildi \? 600/.test(OYUN), 'atisDoluBekle yok'); // SRV12
  assert.equal(S.atisDoluBekle * 1000, 600); // SRV12
}); // SRV12

sina('C7 cekirdek ve odada rastgele saat yok', () => { // SRV12
  const dosyalar = ['www/cekirdek/protokol.js', 'www/cekirdek/dunya.js', 'www/cekirdek/hayalet.js', 'sunucu/oda.js']; // SRV12
  for (const f of dosyalar) { // SRV12
    const t = fs.readFileSync(f, 'utf8').split('\n').map(s => s.replace(/\s\/\/.*$/, '')).filter(s => !/^\s*\/\//.test(s)).join('\n'); // SRV12
    assert.ok(!/Math\.random|Date\.now|performance\.now/.test(t), f + ' rastgele/saat'); // SRV12
  } // SRV12
}); // SRV12

sina('C8 istemci sunucu mermisi korumalari', () => { // SRV12
  assert.ok(/istemci && !p\.sunucu/.test(ATIS), 'atisGuncelle korumasi yok'); // SRV12
  assert.ok(/!p\.tur \|\| p\.sunucu/.test(ATIS), 'atisHostOl korumasi yok'); // SRV12
  assert.ok(/if \(ep\.sunucu\) return atisSunucuVurus\(ep\)/.test(ATIS), 'atisOyuncuMermisi korumasi yok'); // SRV12
  const i = ATIS.indexOf('function atisDinamitGorsel'); // SRV12
  const dg = ATIS.slice(i, ATIS.indexOf('\n}', i) + 2); // SRV12
  assert.ok(dg.length > 0 && !/atisAlanHasari|damagePlayer/.test(dg), 'atisDinamitGorsel hasar'); // SRV12
  const j = ATIS.indexOf('function atisParabolGorsel'); // SRV12
  const pg = ATIS.slice(j, ATIS.indexOf('\n}', j) + 2); // SRV12
  assert.ok(pg.length > 0 && !/atisAlanHasari|damagePlayer/.test(pg), 'atisParabolGorsel hasar'); // SRV12
}); // SRV12

sina('D1 surum 4 reddedilir', () => { // SRV12
  const { oda } = d_odaKur(2); // SRV12
  const u = P.katilYaz({ sabitSurum: D.SABITLER_SURUMU, karakter: 0, kip: 2, etiket: 11 }); // SRV12
  u[1] = 4; // SRV12
  let red = null; // SRV12
  const sonuc = oda.katil('b9', P.katilOku(u), (r) => { red = r; }); // SRV12
  assert.equal(sonuc, null); // SRV12
  assert.equal(red, P.RED.SURUM); // SRV12
});

sina('D2 atisTur 2 parabol DMERMI', () => { // SRV12
  const { oda, kutu, saatIlerle } = d_odaKur(2); // SRV12
  const id1 = d_katil(oda, 11, 2); // SRV12
  const id2 = d_katil(oda, 12, 2); // SRV12
  d_haritaYukle(oda, id1); // SRV12
  oda.mesaj(id1, P.bolumYaz({ bolum: 5, bayrak: 2 })); // SRV12
  oda.mesaj(id1, P.isinlaYaz({ sira: 1, x: 800, y: 600 })); // SRV12
  const oy = D.oyuncuBul(oda.dunya, id1); // SRV12
  oda.dunya.hayaletler.push({ id: 9001, x: oy.x + 200, y: oy.y, r: 22, hp: 2, maxHp: 2, hiz: 0, gezAci: 0, gezBitis: 0, atici: true, atisTur: 2, atisSonraki: 0 }); // SRV12
  kutu.length = 0; // SRV12
  saatIlerle(100); // SRV12
  oda.ilerle(); // SRV12
  const dler = d_dmermiler(kutu); // SRV12
  assert.ok(dler.length >= 2, 'iki oyuncuya DMERMI gitmedi'); // SRV12
  const kayit = dler[0].liste[0]; // SRV12
  assert.equal(kayit.tur, 2); // SRV12
  assert.ok(Math.abs(kayit.a - oy.x) <= 1, 'a hedef x'); // SRV12
  assert.ok(Math.abs(kayit.b - oy.y) <= 1, 'b hedef y'); // SRV12
  assert.ok(kayit.omur <= 1.25, 'omur'); // SRV12
}); // SRV12

sina('D3 katilana guncelleme ve dinamit', () => { // SRV12
  const { oda, kutu, saatIlerle } = d_odaKur(2); // SRV12
  const id1 = d_katil(oda, 11, 2); // SRV12
  d_haritaYukle(oda, id1); // SRV12
  oda.mesaj(id1, P.bolumYaz({ bolum: 5, bayrak: 2 })); // SRV12
  oda.mesaj(id1, P.isinlaYaz({ sira: 1, x: 800, y: 600 })); // SRV12
  const oy = D.oyuncuBul(oda.dunya, id1); // SRV12
  oda.dunya.hayaletler.push({ id: 9001, x: oy.x + 200, y: oy.y, r: 22, hp: 2, maxHp: 2, hiz: 0, gezAci: 0, gezBitis: 0, atici: true, atisTur: 2, atisSonraki: 0 }); // SRV12
  saatIlerle(100); // SRV12
  oda.ilerle(); // SRV12
  const m0 = oda.dunya.dmermiler[0]; // SRV12
  const kim = m0.id; // SRV12
  const ax = m0.tx; // SRV12
  const bx = m0.ty; // SRV12
  for (let k = 0; k < 15; k++) { saatIlerle(34); oda.ilerle(); } // SRV12 (Claude): oda bir çağrıda en çok birkaç adım yetişir
  kutu.length = 0; // SRV12
  const id3 = d_katil(oda, 13, 2); // SRV12
  const dler = d_dmermiler(kutu).filter((o) => o.id === id3); // SRV12
  assert.ok(dler.length >= 1, 'yeni oyuncuya DMERMI yok'); // SRV12
  const k2 = dler[0].liste.find(k => k.kimlik === kim); // SRV12
  assert.ok(k2, 'ayni kimlik yok'); // SRV12
  assert.equal(k2.a, ax); // SRV12
  assert.equal(k2.b, bx); // SRV12
  assert.ok(k2.omur < 0.9, 'omur azalmadi'); // SRV12
  oda.dunya.dmermiler.push({ id: 9100, tur: 5, sahip: 9001, x: oy.x, y: oy.y, vx: 0, vy: 0, aci: 0, hiz: 0, t: 0.6, omur: 1.2 }); // SRV12
  kutu.length = 0; // SRV12
  const id4 = d_katil(oda, 14, 2); // SRV12
  const d4 = d_dmermiler(kutu).filter((o) => o.id === id4); // SRV12
  const k5 = d4[0].liste.find(k => k.kimlik === 9100); // SRV12
  assert.ok(k5, 'dinamit kaydi yok'); // SRV12
  assert.ok(Math.abs(k5.a - 600) <= 40, 'dinamit a'); // SRV12
  assert.equal(k5.b, 1800); // SRV12
}); // SRV12

sina('D4 top vurus ve yok etme', () => { // SRV12
  const { oda, kutu, saatIlerle } = d_odaKur(2); // SRV12
  const id1 = d_katil(oda, 11, 2); // SRV12
  d_haritaYukle(oda, id1); // SRV12
  oda.mesaj(id1, P.bolumYaz({ bolum: 5, bayrak: 2 })); // SRV12
  oda.mesaj(id1, P.isinlaYaz({ sira: 1, x: 800, y: 600 })); // SRV12
  oda.dunya.dmermiler.push({ id: 9200, tur: 4, sahip: 9001, x: 100, y: 100, vx: 175, vy: 0, aci: 0, hiz: 175, omur: 7, hp: 2, seke: 0, yeniden: false }); // SRV12
  kutu.length = 0; // SRV12
  const once = oda.istatistik.vurus; // SRV12
  oda.mesaj(id1, P.vurusYaz([{ kimlik: 9200, hasar: 1 }])); // SRV12
  assert.ok(oda.dunya.dmermiler.some(m => m.id === 9200), 'top yasamali'); // SRV12
  const ol = d_olaylar(kutu).filter(o => o.tur === 6 && o.a === 9200); // SRV12
  assert.ok(ol.length >= 1); // SRV12
  assert.equal(ol[0].b, 4); // SRV12
  assert.equal(oda.istatistik.vurus, once + 1); // SRV12
  kutu.length = 0; // SRV12
  oda.mesaj(id1, P.vurusYaz([{ kimlik: 9200, hasar: 8 }])); // SRV12
  assert.ok(!oda.dunya.dmermiler.some(m => m.id === 9200), 'top yok olmali'); // SRV12
  const ol2 = d_olaylar(kutu).filter(o => o.tur === 6 && o.a === 9200); // SRV12
  assert.ok(ol2.length >= 1); // SRV12
  assert.equal(ol2[0].b, 2); // SRV12
});

sina('D5 buyu guncelleme tekrari', () => { // SRV12
  const { oda, kutu, saatIlerle } = d_odaKur(2); // SRV12
  const id1 = d_katil(oda, 11, 2); // SRV12
  d_haritaYukle(oda, id1); // SRV12
  oda.mesaj(id1, P.bolumYaz({ bolum: 5, bayrak: 2 })); // SRV12
  oda.mesaj(id1, P.isinlaYaz({ sira: 1, x: 800, y: 600 })); // SRV12
  oda.dunya.dmermiler.push({ id: 9300, tur: 3, sahip: 9001, x: 100, y: 100, vx: 150, vy: 0, aci: 0, hiz: 150, omur: 2.5 }); // SRV12
  kutu.length = 0; // SRV12
  for (let i = 0; i < 50; i++) { saatIlerle(40); oda.ilerle(); } // SRV12
  const dler = d_dmermiler(kutu).filter((o) => o.id === id1); // SRV12
  const n = dler.reduce((s, o) => s + o.liste.filter(k => k.kimlik === 9300).length, 0); // SRV12
  assert.ok(n >= 8, 'buyu guncellemesi az: ' + n); // SRV12
});

sina('D6 bant', () => { // SRV12
  const { oda, kutu, saatIlerle } = d_odaKur(2); // SRV12
  const id1 = d_katil(oda, 11, 2); // SRV12
  const id2 = d_katil(oda, 12, 2); // SRV12
  d_haritaYukle(oda, id1); // SRV12
  oda.mesaj(id1, P.bolumYaz({ bolum: 12, bayrak: 2 })); // SRV12
  oda.mesaj(id1, P.isinlaYaz({ sira: 1, x: 800, y: 600 })); // SRV12
  const oy = D.oyuncuBul(oda.dunya, id1); // SRV12
  const turler = [0, 2, 3, 4]; // SRV12
  for (let i = 0; i < 40; i++) { // SRV12
    const a = (i / 40) * Math.PI * 2; // SRV12
    const rr = 300 + (i % 7) * 50; // SRV12
    const h = { id: 9000 + i, x: oy.x + Math.cos(a) * rr, y: oy.y + Math.sin(a) * rr, r: 22, hp: 2, maxHp: 2, hiz: 0, gezAci: 0, gezBitis: 0, atici: i < 8, atisSonraki: 0 }; // SRV12
    if (i < 8) h.atisTur = turler[i % 4]; // SRV12
    if (i >= 8 && i < 12) h.dinamitci = true; // SRV12
    oda.dunya.hayaletler.push(h); // SRV12
  } // SRV12
  kutu.length = 0; // SRV12
  for (let i = 0; i < 30 * 25; i++) { saatIlerle(40); oda.ilerle(); } // SRV12
  const bayt = {}; // SRV12
  let dmBayt = 0; // SRV12
  for (const k of kutu) { // SRV12
    bayt[k.id] = (bayt[k.id] || 0) + k.u8.length; // SRV12
    if (P.tur(k.u8) === P.TUR.DMERMI) dmBayt += k.u8.length; // SRV12
  } // SRV12
  const toplam = Object.values(bayt).reduce((s, v) => s + v, 0); // SRV12
  for (const id of Object.keys(bayt)) assert.ok(bayt[id] / 30 <= 700, 'bant asildi ' + id + ': ' + (bayt[id] / 30)); // SRV12
  console.log('D6 toplam ' + (toplam / 1024 / 30).toFixed(2) + ' KB/sn, DMERMI pay ' + (dmBayt / toplam * 100).toFixed(1) + '%'); // SRV12
});

console.log(sonuclar.join('\n'));
console.log(`\nSRV12: ${sonuclar.length - basarisiz}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
