// SRV-KOK: sunucu kökü — engel kenarında mermi muafiyeti ve yolculuk hayaleti kurtarma (tarayıcısız çekirdek sınaması).
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const D = require(path.join(KOK, 'www/cekirdek/dunya.js'));
const sonuclar = []; let basarisiz = 0;
function sina(ad, fn) { try { fn(); sonuclar.push('✓ ' + ad); } catch (e) { basarisiz++; sonuclar.push('✗ ' + ad + ': ' + String(e.message).split('\n')[0]); } }
const S = D.varsayilanSabitler();
const DT = 1 / 30;
const BOS = { hx: 0, hy: 0, aci: 0, dugme: 0 };
const ATES = { hx: 0, hy: 0, aci: 0, dugme: 1 };

function adimla(d, id, n, girdi, olaylar) {
  for (let i = 0; i < n; i++) {
    D.adim(d, { [id]: girdi || BOS }, DT);
    if (olaylar) for (const o of d.olaylar) olaylar.push(o);
  }
}
function dikdortgen(veri, sutun, x0, y0, x1, y1) {
  for (let y = Math.floor(y0 / 4); y <= Math.floor((y1 - 1) / 4); y++) {
    for (let x = Math.floor(x0 / 4); x <= Math.floor((x1 - 1) / 4); x++) veri[y * sutun + x] = 5;
  }
}
function hayalet(id, x, y, ek) {
  return Object.assign({ id, x, y, r: S.hayaletYaricap, hp: 3, maxHp: 3, hiz: 0, gezAci: 0, gezBitis: 0, atici: false, atisSonraki: 0, atisTur: 0, dinamitci: false, dinBekle: 0, dinId: 0, bolge: 1, cikis: 0, yumusak: 0 }, ek || {});
}
function uzak(g, x, y) { return Math.hypot(g.x - x, g.y - y); }

// ---- (a) mermi: temel kip (engel dikdörtgenleri) ----
function a_kur(engeller, gx) {
  const d = D.olustur({ tohum: 3, engeller });
  const id = D.oyuncuEkle(d);
  D.oyuncuIsinla(d, id, 500, 500);
  d.dogumSayac = 1e9;
  const g = { id: 900, x: gx, y: 500, r: S.hayaletYaricap, hp: 1, maxHp: 1, hiz: 0, gezAci: 0, gezBitis: 0 };
  d.hayaletler.push(g);
  return { d, id, g };
}
// ---- (a) mermi: OYUN kipi (ızgara + mermiEkle) ----
function o_kur(gx) {
  const d = D.olustur({ tohum: 3 });
  d.oyun = true;
  const id = D.oyuncuEkle(d);
  const veri = new Uint8Array(400 * 300);
  dikdortgen(veri, 400, 480, 450, 900, 550);
  D.haritaAyarla(d, 1600, 1200, 4, veri);
  D.oyuncuIsinla(d, id, 500, 500);
  D.oyunAyarla(d, 1, 2);
  const g = hayalet(900, gx, 500, { hp: 1, maxHp: 1, bolge: 0 });
  d.hayaletler.push(g);
  return { d, id, g };
}
const MERMI = { dx: 0, dy: 0, aci: 0, hiz: 480, omur: 1, hasar: 1 };

sina('a1 engel içindeki oyuncunun mermisi ilk 48 px engelden geçip hayaleti vurur', () => {
  assert.ok(S.mermiHiz / 30 < 48);
  const { d, id } = a_kur([{ x: 480, y: 450, w: 300, h: 100 }], 540);
  const ol = [];
  adimla(d, id, 1, ATES, ol);
  assert.equal(d.mermiler.length, 1, 'mermi doğduğu yerde engelde silindi');
  adimla(d, id, 3, BOS, ol);
  assert.equal(d.hayaletler.length, 0, 'hayalet ölmedi');
  assert.ok(ol.some(o => o.tur === 1 && o.a === 900));
});

sina('a2 48 px sonra engel mermiyi siler', () => {
  const { d, id, g } = a_kur([{ x: 480, y: 450, w: 400, h: 100 }], 640);
  adimla(d, id, 1, ATES);
  adimla(d, id, 2, BOS);
  assert.equal(d.mermiler.length, 1, '32 px içinde silinmemeli');
  adimla(d, id, 4, BOS);
  assert.equal(d.mermiler.length, 0, '48 px sonra silinmeli');
  assert.equal(d.hayaletler.length, 1);
  assert.equal(g.hp, 1);
});

sina('a3 mermiEkle mermisi ızgara duvarında ilk 48 px geçip vurur', () => {
  const { d, id } = o_kur(540);
  assert.equal(D.mermiEkle(d, id, MERMI), true);
  const ol = [];
  adimla(d, id, 4, BOS, ol);
  assert.equal(d.hayaletler.length, 0, 'hayalet ölmedi');
  assert.ok(ol.some(o => o.tur === 1 && o.a === 900));
});

sina('a4 mermiEkle mermisini 48 px sonra ızgara duvarı siler', () => {
  const { d, id, g } = o_kur(700);
  assert.equal(D.mermiEkle(d, id, MERMI), true);
  adimla(d, id, 2, BOS);
  assert.equal(d.mermiler.length, 1, '16 px içinde silinmemeli');
  adimla(d, id, 6, BOS);
  assert.equal(d.mermiler.length, 0, '48 px sonra silinmeli');
  assert.equal(g.hp, 1);
});

// ---- (b)-(e) yolculuk hayaleti kurtarma ----
function y_yolculuk() {
  const bolgeler = [{ zx0: 0, zx1: 3000, dx0: 20, dx1: 2980, kota: 5 }];
  for (let z = 2; z <= 6; z++) {
    const x0 = 3000 + (z - 2) * 700;
    bolgeler.push({ zx0: x0, zx1: x0 + 700, dx0: x0 + 20, dx1: x0 + 680, kota: 5 });
  }
  bolgeler.push({ zx0: 6500, zx1: 7200, dx0: 6520, dx1: 7160, kota: 0 });
  return { kurulum: 1, bolgeler, yuvalar: [] };
}
function y_kur(tohum, veri, px) {
  const d = D.olustur({ tohum });
  d.oyun = true;
  const id = D.oyuncuEkle(d);
  D.haritaAyarla(d, 7200, 1000, 4, veri || new Uint8Array(1800 * 250));
  D.oyuncuIsinla(d, id, px, 500);
  D.oyunAyarla(d, 1, 6);
  D.yolculukAyarla(d, y_yolculuk());
  return { d, id };
}
function b_kos(tohum) {
  const { d, id } = y_kur(tohum, null, 500);
  const g = hayalet(900, 2000, 500);
  d.hayaletler.push(g);
  adimla(d, id, 210);
  const yedi = { x: g.x, y: g.y, cikis: g.cikis };
  d.yolKirli = false;
  adimla(d, id, 30);
  return { d, g, yedi };
}

sina('b uzak bölge hayaleti 8 sn sonra oyuncunun 260-360 px yakınına taşınır', () => {
  const { d, g, yedi } = b_kos(7);
  assert.equal(yedi.x, 2000, '7 sn\'de taşınmamalı');
  assert.equal(yedi.y, 500);
  assert.equal(yedi.cikis, 0);
  const u = uzak(g, 500, 500);
  assert.ok(u >= 260 - 1e-6 && u <= 360 + 1e-6, 'uzaklık ' + u);
  assert.ok(g.x >= 0 && g.x < 3000, 'bölge dışında');
  assert.ok(Math.abs(g.cikis - S.yolCikisSure) < 1e-9);
  assert.equal(g._kurtSay, 0);
  assert.equal(g._suzul, null);
  assert.equal(d.yolKirli, true);
});

sina('c dolu hücredeki hayalet 8 sn sonra taşınır', () => {
  const veri = new Uint8Array(1800 * 250);
  dikdortgen(veri, 1800, 450, 0, 1600, 1000);
  const { d, id } = y_kur(7, veri, 300);
  const g = hayalet(900, 1100, 500);
  d.hayaletler.push(g);
  adimla(d, id, 210);
  assert.equal(g.cikis, 0, '7 sn\'de taşınmamalı');
  assert.ok(D.izgaraDolu(d.izgara, g.x, g.y, 1));
  assert.ok(g._kurtSay > 6.9);
  adimla(d, id, 30);
  assert.ok(g.cikis > 0, 'taşınmadı');
  assert.ok(!D.izgaraDolu(d.izgara, g.x, g.y, 1), 'dolu yere taşındı');
  assert.ok(uzak(g, 300, 500) < 900);
});

sina('d boss, minyon ve cikis > 0 hayalet taşınmaz', () => {
  const { d, id } = y_kur(7, null, 500);
  const boss = hayalet(901, 2000, 500, { r: S.bossYaricap, isBoss: true, minyonDurum: 2, minyonSayac: 99, kalkan: 0, ev1: true, ev2: true, ofke: true, atisAralik: 2, atisSonraki: 1e9, bs: null, bk: 0, bkT: 0, bkTel: 0, bka: 0 });
  const minyon = hayalet(902, 2200, 800, { r: S.minyonYaricap, minyon: true });
  const cik = hayalet(903, 2500, 500, { cikis: 100 });
  d.hayaletler.push(boss, minyon, cik);
  adimla(d, id, 300);
  assert.equal(boss.x, 2000); assert.equal(boss.y, 500);
  assert.equal(minyon.x, 2200); assert.equal(minyon.y, 800);
  assert.equal(cik.x, 2500); assert.equal(cik.y, 500);
  assert.ok(!(boss._kurtSay > 0));
  assert.ok(!(minyon._kurtSay > 0));
  assert.ok(!(cik._kurtSay > 0));
});

sina('e aynı tohumla iki koşu aynı sonucu verir', () => {
  const k1 = b_kos(11), k2 = b_kos(11);
  assert.equal(k1.g.x, k2.g.x);
  assert.equal(k1.g.y, k2.g.y);
  assert.equal(D.ozet(k1.d), D.ozet(k2.d));
});

for (const s of sonuclar) console.log(s);
console.log(basarisiz === 0 ? 'TÜMÜ GEÇTİ' : basarisiz + ' BAŞARISIZ');
process.exit(basarisiz === 0 ? 0 : 1);
