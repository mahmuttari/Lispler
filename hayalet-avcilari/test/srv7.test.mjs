import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Rng = require('../www/cekirdek/rng.js'), P = require('../www/cekirdek/protokol.js'), D = require('../www/cekirdek/dunya.js'), A = require('../www/cekirdek/aradeger.js');
const { Oda } = require('../sunucu/oda.js');
const fs = require('node:fs');
const path = require('node:path');

const sonuclar = []; let basarisiz = 0;
function sina(ad, fn) { try { fn(); sonuclar.push('✓ ' + ad); } catch (e) { basarisiz++; sonuclar.push('✗ ' + ad + ': ' + String(e.message).split('\n')[0]); } }

const odaKur = (secenek = {}) => {
  let t = 0, tik = null, kapandi = 0; const alinan = new Map();
  const oda = new Oda({ kimlik: 'sinama', simdi: () => t, zamanlayici: { kur: (f) => { tik = f; return 1; }, kaldir: () => { tik = null; } }, tohum: 4242,
    gonder: (id, u8) => { if (!alinan.has(id)) alinan.set(id, []); alinan.get(id).push(u8); }, kapaninca: () => { kapandi++; }, ...secenek });
  return { oda, alinan, ilerle: (ms) => { for (let x = 0; x < ms / 16; x++) { t += 16; if (tik) tik(); } }, saatAt: (ms) => { t += ms; }, kapandi: () => kapandi };
};

function katil(k, opts = {}) {
  let red = null;
  const id = k.oda.katil({}, P.katilOku(P.katilYaz({ sabitSurum: D.SABITLER_SURUMU, karakter: 0, kip: P.KIP.HAREKET, etiket: 123, ...opts })), (kod) => { red = kod; });
  return { id, red: () => red };
}

function haritaGonder(k, id, W, H, hucre, veri) {
  const rle = P.izgaraKodla(veri);
  const kimlik = P.izgaraOzet(W, H, hucre, veri);
  const EN = P.HARITA_PARCA_EN_COK;
  const n = Math.max(1, Math.ceil(rle.length / EN));
  for (let i = 0; i < n; i++) {
    const bas = i * EN, son = Math.min(rle.length, bas + EN);
    k.oda.mesaj(id, P.haritaYaz({ kimlik, parca: i, parcaSayisi: n, dunyaW: W, dunyaH: H, hucre, veri: rle.subarray(bas, son) }));
  }
  return kimlik;
}

function duzIzgara(W, H, hucre) { return new Uint8Array(Math.ceil(W / hucre) * Math.ceil(H / hucre)); }
function dikdortgenDoldur(veri, sutun, hucre, x0, y0, x1, y1, bit) {
  const s0 = Math.floor(x0 / hucre), s1 = Math.ceil(x1 / hucre);
  const r0 = Math.floor(y0 / hucre), r1 = Math.ceil(y1 / hucre);
  for (let r = r0; r < r1; r++) for (let s = s0; s < s1; s++) {
    const cx = (s + 0.5) * hucre, cy = (r + 0.5) * hucre;
    if (cx >= x0 && cx < x1 && cy >= y0 && cy < y1) veri[r * sutun + s] |= bit;
  }
}

// A. Protokol v2
sina('A1 SURUM=3 ve KATIL gidis-donus', () => {
  assert.equal(P.SURUM, 8); // SRV15: protokol v8
  for (const etiket of [0, 1, 123, 0xfffffffe]) {
    const u8 = P.katilYaz({ sabitSurum: D.SABITLER_SURUMU, karakter: 7, kip: P.KIP.HAREKET, etiket });
    assert.equal(u8.length, 10);
    const o = P.katilOku(u8);
    assert.equal(o.sabitSurum, D.SABITLER_SURUMU);
    assert.equal(o.karakter, 7);
    assert.equal(o.kip, P.KIP.HAREKET);
    assert.equal(o.etiket, etiket);
  }
  const eski = P.katilOku(new Uint8Array([1, 1, 7, 0, 3]));
  assert.equal(eski.kip, 0);
  assert.equal(eski.etiket, 0);
});

sina('A2 LISTE/AYAR/ISINLA/HARITA/HARITA_DURUM gidis-donus', () => {
  const liste = P.listeYaz([{ kimlik: 1, etiket: 111 }, { kimlik: 2, etiket: 222 }]);
  const lo = P.listeOku(liste);
  assert.equal(lo.length, 2);
  assert.equal(lo[0].kimlik, 1); assert.equal(lo[1].kimlik, 2);
  assert.equal(lo[0].etiket, 111); assert.equal(lo[1].etiket, 222);

  const ayar = P.ayarYaz({ hiz: 388.8, bayrak: 2 });
  const ao = P.ayarOku(ayar);
  assert.ok(Math.abs(ao.hiz - 388.8) <= 1 / 32);
  assert.equal(ao.bayrak, 2);
  for (let b = 0; b <= 3; b++) { const o = P.ayarOku(P.ayarYaz({ hiz: 192, bayrak: b })); assert.equal(o.bayrak, b); }

  const isinla = P.isinlaYaz({ sira: 5, x: 500.5, y: 300.25 });
  const io = P.isinlaOku(isinla);
  assert.equal(io.sira, 5);
  assert.ok(Object.is(io.x, Math.fround(500.5)));
  assert.ok(Object.is(io.y, Math.fround(300.25)));
  assert.equal(P.isinlaOku(P.isinlaYaz({ sira: 1, x: NaN, y: 0 })), null);
  assert.equal(P.isinlaOku(P.isinlaYaz({ sira: 1, x: 0, y: Infinity })), null);

  const veri = new Uint8Array([1, 2, 3, 4, 5]);
  const h = P.haritaYaz({ kimlik: 42, parca: 0, parcaSayisi: 1, dunyaW: 1600, dunyaH: 1200, hucre: 4, veri });
  const ho = P.haritaOku(h);
  assert.equal(ho.kimlik, 42);
  assert.equal(ho.dunyaW, 1600);
  assert.equal(ho.dunyaH, 1200);
  assert.equal(ho.hucre, 4);
  assert.deepEqual(Array.from(ho.veri), [1, 2, 3, 4, 5]);
  veri[0] = 99;
  assert.equal(ho.veri[0], 1);

  const hd = P.haritaDurumYaz(77);
  const hdo = P.haritaDurumOku(hd);
  assert.equal(hdo, 77);

  const ornekler = [
    [P.listeYaz([{ kimlik: 1, etiket: 111 }]), P.listeOku],
    [P.ayarYaz({ hiz: 192, bayrak: 0 }), P.ayarOku],
    [P.isinlaYaz({ sira: 1, x: 0, y: 0 }), P.isinlaOku],
    [P.haritaDurumYaz(1), P.haritaDurumOku],
    [P.haritaYaz({ kimlik: 1, parca: 0, parcaSayisi: 1, dunyaW: 1600, dunyaH: 1200, hucre: 4, veri: new Uint8Array(0) }), P.haritaOku],
  ];
  for (const [u8, fn] of ornekler) {
    for (let n = 0; n < u8.length; n++) {
      const r = fn(u8.subarray(0, n));
      assert.equal(r, null);
    }
  }
});

sina('A3 haritaOku sinirlar', () => {
  const veri = new Uint8Array([1, 2, 3]);
  assert.equal(P.haritaOku(P.haritaYaz({ kimlik: 1, parca: 0, parcaSayisi: 0, dunyaW: 100, dunyaH: 100, hucre: 4, veri })), null);
  assert.equal(P.haritaOku(P.haritaYaz({ kimlik: 1, parca: 2, parcaSayisi: 2, dunyaW: 100, dunyaH: 100, hucre: 4, veri })), null);
  const buyuk = new Uint8Array(3001);
  assert.equal(P.haritaOku(P.haritaYaz({ kimlik: 1, parca: 0, parcaSayisi: 1, dunyaW: 100, dunyaH: 100, hucre: 4, veri: buyuk })), null);
});

sina('A4 etiketUret', () => {
  const a = P.etiketUret('a'), b = P.etiketUret('b');
  assert.equal(P.etiketUret('a'), a);
  assert.notEqual(a, b);
  assert.ok(Number.isInteger(a) && a >= 1 && a <= 0xffffffff);
  const r = Rng.olustur(123);
  for (let i = 0; i < 200; i++) {
    const s = 'm' + r.tam(1e9);
    const e = P.etiketUret(s);
    assert.ok(e >= 1 && e <= 0xffffffff);
  }
});

sina('A5 izgaraKodla/izgaraCoz', () => {
  const r = Rng.olustur(777);
  for (let i = 0; i < 300; i++) {
    const boy = 1 + r.tam(5000);
    const veri = new Uint8Array(boy);
    let j = 0;
    while (j < boy) {
      const uz = 1 + r.tam(600);
      const deger = r.tam(4);
      for (let k = 0; k < uz && j < boy; k++) veri[j++] = deger;
    }
    const kod = P.izgaraKodla(veri);
    const geri = P.izgaraCoz(kod, boy);
    assert.ok(geri);
    assert.deepEqual(Array.from(geri), Array.from(veri));
  }
  const tek = new Uint8Array(600000);
  const kod = P.izgaraKodla(tek);
  assert.ok(kod.length <= 4);
  const geri = P.izgaraCoz(kod, 600000);
  assert.ok(geri);
  assert.equal(geri.length, 600000);
  assert.equal(geri[0], 0);

  // bozuk: son bayti kesilmis, kosu sayisi > 1
  const v2 = new Uint8Array([1, 1, 2, 2, 3, 3]);
  const k2 = P.izgaraKodla(v2);
  assert.ok(k2.length > 1);
  assert.equal(P.izgaraCoz(k2.subarray(0, k2.length - 1), v2.length), null);
  assert.equal(P.izgaraCoz(k2, v2.length + 1), null);
  assert.equal(P.izgaraCoz(k2, 0), null);
  assert.equal(P.izgaraCoz(k2, 600001), null);
});

sina('A6 izgaraOzet', () => {
  const v = new Uint8Array(100);
  const a = P.izgaraOzet(100, 100, 4, v);
  assert.notEqual(a, 0);
  const v2 = v.slice(); v2[50] = 1;
  assert.notEqual(P.izgaraOzet(100, 100, 4, v2), a);
  assert.notEqual(P.izgaraOzet(200, 100, 4, v), a);
  assert.notEqual(P.izgaraOzet(100, 200, 4, v), a);
  assert.notEqual(P.izgaraOzet(100, 100, 8, v), a);
});

// B. Dunya
sina('B7 izgaraOlustur/izgaraDolu', () => {
  assert.equal(D.izgaraOlustur(100, 100, 4, new Uint8Array(10)), null);
  const g = D.izgaraOlustur(100, 100, 4, new Uint8Array(625));
  assert.ok(g);
  assert.equal(D.izgaraDolu(g, -1, 0), true);
  assert.equal(D.izgaraDolu(g, 0, -1), true);
  assert.equal(D.izgaraDolu(g, 1000, 0), true);
  assert.equal(D.izgaraDolu(g, NaN, 0), true);
});

sina('B8 duvar', () => {
  const W = 1600, H = 1200, hucre = 4;
  const sutun = Math.ceil(W / hucre);
  const veri = duzIzgara(W, H, hucre);
  dikdortgenDoldur(veri, sutun, hucre, 800, 0, 840, 1200, 1);
  const d = D.dunyaOlustur ? D.dunyaOlustur({ W, H, hucre, veri }) : null;
  // fallback: use haritaAyarla
  let dunya;
  if (d) dunya = d; else {
    dunya = D.dunyaOlustur ? D.dunyaOlustur() : null;
  }
  // Use Oda to build world reliably
  const k = odaKur();
  const { id } = katil(k);
  haritaGonder(k, id, W, H, hucre, veri);
  k.ilerle(1100);
  const o = k.oda.dunya.oyuncular.find(x => x.id === id);
  assert.ok(o);
  o.x = 700; o.y = 600;
  for (let i = 0; i < 120; i++) {
    k.oda.mesaj(id, P.girdiYaz([{ sira: i + 1, istemciTick: i, hx: 127, hy: 0, aci: 0, dugme: 0 }]));
    k.ilerle(1000 / 30);
  }
  assert.ok(o.x < 800, 'x<800, x=' + o.x);
  assert.ok(o.x > 790, 'x>790, x=' + o.x);
});

sina('B9 kayma', () => {
  const W = 1600, H = 1200, hucre = 4;
  const sutun = Math.ceil(W / hucre);
  const veri = duzIzgara(W, H, hucre);
  dikdortgenDoldur(veri, sutun, hucre, 800, 0, 840, 1200, 1);
  const k = odaKur();
  const { id } = katil(k);
  haritaGonder(k, id, W, H, hucre, veri);
  k.ilerle(1100);
  const o = k.oda.dunya.oyuncular.find(x => x.id === id);
  o.x = 700; o.y = 600;
  for (let i = 0; i < 60; i++) {
    k.oda.mesaj(id, P.girdiYaz([{ sira: i + 1, istemciTick: i, hx: 127, hy: 127, aci: 0, dugme: 0 }]));
    k.ilerle(1000 / 30);
  }
  assert.ok(o.x < 800);
  assert.ok(o.y > 700, 'y=' + o.y);
});

sina('B10 icinde kalan kurtulur', () => {
  const W = 1600, H = 1200, hucre = 4;
  const sutun = Math.ceil(W / hucre);
  const veri = duzIzgara(W, H, hucre);
  dikdortgenDoldur(veri, sutun, hucre, 800, 0, 840, 1200, 1);
  const k = odaKur();
  const { id } = katil(k);
  haritaGonder(k, id, W, H, hucre, veri);
  k.ilerle(1100);
  const o = k.oda.dunya.oyuncular.find(x => x.id === id);
  o.x = 820; o.y = 600;
  for (let i = 0; i < 20; i++) {
    k.oda.mesaj(id, P.girdiYaz([{ sira: i + 1, istemciTick: i, hx: -127, hy: 0, aci: 0, dugme: 0 }]));
    k.ilerle(1000 / 30);
  }
  assert.ok(o.x < 800, 'x=' + o.x);
});

sina('B11 su', () => {
  const W = 1600, H = 1200, hucre = 4;
  const sutun = Math.ceil(W / hucre);
  const veri = duzIzgara(W, H, hucre);
  dikdortgenDoldur(veri, sutun, hucre, 400, 0, 500, 1200, 2);
  const k = odaKur();
  const { id } = katil(k);
  haritaGonder(k, id, W, H, hucre, veri);
  k.ilerle(1100);
  const o = k.oda.dunya.oyuncular.find(x => x.id === id);
  o.x = 300; o.y = 600; o.suBagisik = false;
  for (let i = 0; i < 60; i++) {
    k.oda.mesaj(id, P.girdiYaz([{ sira: i + 1, istemciTick: i, hx: 127, hy: 0, aci: 0, dugme: 0 }]));
    k.ilerle(1000 / 30);
  }
  assert.ok(o.x < 400, 'x=' + o.x);

  o.x = 300; o.y = 600; o.suBagisik = true;
  for (let i = 0; i < 60; i++) {
    k.oda.mesaj(id, P.girdiYaz([{ sira: 100 + i, istemciTick: i, hx: 127, hy: 0, aci: 0, dugme: 0 }]));
    k.ilerle(1000 / 30);
  }
  assert.ok(o.x > 500, 'x=' + o.x);

  o.x = 700; o.y = 600; o.seyirci = true;
  for (let i = 0; i < 60; i++) {
    k.oda.mesaj(id, P.girdiYaz([{ sira: 200 + i, istemciTick: i, hx: 127, hy: 0, aci: 0, dugme: 0 }]));
    k.ilerle(1000 / 30);
  }
  assert.ok(o.x > 800, 'x=' + o.x);
});

sina('B12 hiz', () => {
  const s = D.varsayilanSabitler();
  const o = { x: 100, y: 100, r: 22, hiz: 300 };
  for (let i = 0; i < 30; i++) D.oyuncuHareket(s, [], o, 127, 0, 1 / 30);
  assert.ok(Math.abs(o.x - 400) < 1e-6, 'x=' + o.x);
  o.x = 100; o.hiz = 0;
  for (let i = 0; i < 30; i++) D.oyuncuHareket(s, [], o, 127, 0, 1 / 30);
  assert.ok(Math.abs(o.x - (100 + s.oyuncuHiz)) < 1e-6, 'x=' + o.x);

  const d = D.olustur({ tohum: 1, engeller: [] });
  const id = D.oyuncuEkle(d);
  D.oyuncuAyar(d, id, 5000, 0);
  assert.equal(D.oyuncuBul(d, id).hiz, d.s.oyuncuHizTavan);
  D.oyuncuAyar(d, id, 192, 3);
  const ob = D.oyuncuBul(d, id);
  assert.equal(ob.seyirci, true);
  assert.equal(ob.suBagisik, true);
  assert.equal(D.oyuncuAyar(d, 999999, 192, 0), false);
});

sina('B13 oyuncuIsinla', () => {
  const k = odaKur();
  const { id } = katil(k);
  const d = k.oda.dunya;
  const o = d.oyuncular.find(x => x.id === id);
  D.oyuncuIsinla(d, id, -50, 99999);
  assert.ok(o.x >= 0 && o.x <= d.s.dunyaW);
  assert.ok(o.y >= 0 && o.y <= d.s.dunyaH);
  const ox = o.x, oy = o.y;
  const r = D.oyuncuIsinla(d, id, NaN, 0);
  assert.equal(r, false);
  assert.equal(o.x, ox); assert.equal(o.y, oy);
});

sina('B14 haritaAyarla', () => {
  const k = odaKur();
  const d = k.oda.dunya;
  assert.equal(D.haritaAyarla(d, 100, 100, 1, new Uint8Array(10000)), false);
  assert.equal(D.haritaAyarla(d, 100, 100, 65, new Uint8Array(4)), false);
  assert.equal(D.haritaAyarla(d, 100, 100, 3.5, new Uint8Array(4)), false);
  assert.equal(D.haritaAyarla(d, 100, 100, 4, new Uint8Array(10)), false);
  assert.equal(D.haritaAyarla(d, 100, 100, 4, new Uint8Array(600001)), false);
  const ok = D.haritaAyarla(d, 200, 200, 4, new Uint8Array(2500));
  assert.equal(ok, true);
  assert.equal(d.s.dunyaW, 200);
});

sina('B15 belirlenimlilik', () => {
  const W = 800, H = 600, hucre = 4;
  const sutun = Math.ceil(W / hucre);
  const veri = duzIzgara(W, H, hucre);
  dikdortgenDoldur(veri, sutun, hucre, 400, 0, 420, 600, 1);
  const k1 = odaKur(); const { id: id1 } = katil(k1);
  haritaGonder(k1, id1, W, H, hucre, veri); k1.ilerle(1100);
  const k2 = odaKur(); const { id: id2 } = katil(k2);
  haritaGonder(k2, id2, W, H, hucre, veri); k2.ilerle(1100);
  const o1 = k1.oda.dunya.oyuncular.find(x => x.id === id1);
  const o2 = k2.oda.dunya.oyuncular.find(x => x.id === id2);
  o1.x = 100; o1.y = 100; o2.x = 100; o2.y = 100;
  const r = Rng.olustur(999);
  const girdiler = [];
  for (let i = 0; i < 400; i++) girdiler.push({ sira: i + 1, istemciTick: i, hx: r.tam(256) - 128, hy: r.tam(256) - 128, aci: 0, dugme: 0 });
  for (const g of girdiler) {
    const u8 = P.girdiYaz([g]);
    k1.oda.mesaj(id1, u8); k2.oda.mesaj(id2, u8);
    k1.ilerle(1000 / 30); k2.ilerle(1000 / 30);
  }
  assert.ok(Object.is(o1.x, o2.x), 'x ' + o1.x + ' vs ' + o2.x);
  assert.ok(Object.is(o1.y, o2.y), 'y ' + o1.y + ' vs ' + o2.y);
});

// C. Oda
sina('C16 HAREKET vs PROTOTIP', () => {
  const k = odaKur();
  const { id } = katil(k);
  k.ilerle(5000);
  assert.equal(k.oda.dunya.hayaletler.length, 0);
  assert.equal(k.oda.dunya.mermiler.length, 0);
  assert.equal(k.oda.dunya.yalnizHareket, true);

  const k2 = odaKur();
  const { id: id2 } = katil(k2, { kip: 0 });
  k2.ilerle(5000);
  assert.ok(k2.oda.dunya.hayaletler.length > 0);
});

sina('C17 LISTE', () => {
  const k = odaKur();
  const { id: a } = katil(k, { etiket: 111 });
  const { id: b } = katil(k, { etiket: 222 });
  k.ilerle(100);
  const la = k.alinan.get(a).filter(u => P.tur(u) === P.TUR.LISTE);
  const lb = k.alinan.get(b).filter(u => P.tur(u) === P.TUR.LISTE);
  assert.ok(la.length > 0 && lb.length > 0);
  const sonA = P.listeOku(la[la.length - 1]);
  const sonB = P.listeOku(lb[lb.length - 1]);
  assert.equal(sonA.length, 2);
  assert.equal(sonB.length, 2);
  const etiketler = sonA.map(x => x.etiket).sort();
  assert.deepEqual(etiketler, [111, 222]);
  k.oda.ayril(b);
  k.ilerle(100);
  const la2 = k.alinan.get(a).filter(u => P.tur(u) === P.TUR.LISTE);
  const sonA2 = P.listeOku(la2[la2.length - 1]);
  assert.equal(sonA2.length, 1);
});

sina('C18 HARITA_DURUM ve harita kabul', () => {
  const k = odaKur();
  const { id } = katil(k);
  k.ilerle(50);
  const hd = k.alinan.get(id).filter(u => P.tur(u) === P.TUR.HARITA_DURUM);
  assert.ok(hd.length > 0);
  assert.equal(P.haritaDurumOku(hd[hd.length - 1]), 0);

  const W = 1600, H = 1200, hucre = 4;
  const sutun = Math.ceil(W / hucre);
  const veri = duzIzgara(W, H, hucre);
  dikdortgenDoldur(veri, sutun, hucre, 800, 0, 840, 1200, 1);
  const kimlik = haritaGonder(k, id, W, H, hucre, veri);
  k.ilerle(1100);
  assert.equal(k.oda.haritaKimlik, kimlik);
  assert.ok(k.oda.dunya.izgara);
  const hd2 = k.alinan.get(id).filter(u => P.tur(u) === P.TUR.HARITA_DURUM);
  assert.equal(P.haritaDurumOku(hd2[hd2.length - 1]), kimlik);
  assert.equal(k.oda.istatistik.harita, 1);

  const { id: id2 } = katil(k);
  k.ilerle(50);
  const hd3 = k.alinan.get(id2).filter(u => P.tur(u) === P.TUR.HARITA_DURUM);
  assert.ok(hd3.length > 0);
  assert.equal(P.haritaDurumOku(hd3[hd3.length - 1]), kimlik);
});

sina('C19 cok parcali harita', () => {
  const k = odaKur();
  const { id } = katil(k);
  const W = 7200, H = 1000, hucre = 8;
  const sutun = Math.ceil(W / hucre), satir = Math.ceil(H / hucre);
  const veri = new Uint8Array(sutun * satir);
  const r = Rng.olustur(555);
  for (let i = 0; i < veri.length; i++) if (r.sonraki() < 0.3) veri[i] = 1;
  const rle = P.izgaraKodla(veri);
  assert.ok(rle.length > 3000, 'rle=' + rle.length);
  const kimlik = haritaGonder(k, id, W, H, hucre, veri);
  k.ilerle(1100);
  assert.equal(k.oda.haritaKimlik, kimlik);
  assert.equal(k.oda.dunya.s.dunyaW, 7200);
});

sina('C20 ret', () => {
  const k = odaKur();
  const { id } = katil(k);
  const W = 1600, H = 1200, hucre = 4;
  const veri = duzIzgara(W, H, hucre);
  const kimlik = P.izgaraOzet(W, H, hucre, veri);
  const rle = P.izgaraKodla(veri);
  const EN = P.HARITA_PARCA_EN_COK;
  const n = Math.max(1, Math.ceil(rle.length / EN));
  for (let i = 0; i < n; i++) {
    const bas = i * EN, son = Math.min(rle.length, bas + EN);
    k.oda.mesaj(id, P.haritaYaz({ kimlik: (kimlik + 1) >>> 0, parca: i, parcaSayisi: n, dunyaW: W, dunyaH: H, hucre, veri: rle.subarray(bas, son) }));
  }
  k.ilerle(1100);
  assert.equal(k.oda.haritaKimlik, 0);
  assert.ok(k.oda.istatistik.reddedilenHarita > 0);

  const once = k.oda.istatistik.reddedilenHarita;
  for (let i = 0; i < n; i++) {
    const bas = i * EN, son = Math.min(rle.length, bas + EN);
    k.oda.mesaj(id, P.haritaYaz({ kimlik: 0, parca: i, parcaSayisi: n, dunyaW: W, dunyaH: H, hucre, veri: rle.subarray(bas, son) }));
  }
  k.ilerle(1100);
  assert.ok(k.oda.istatistik.reddedilenHarita > once);

  const k2 = odaKur();
  const { id: id2 } = katil(k2, { kip: P.KIP.PROTOTIP });
  for (let i = 0; i < n; i++) {
    const bas = i * EN, son = Math.min(rle.length, bas + EN);
    k2.oda.mesaj(id2, P.haritaYaz({ kimlik, parca: i, parcaSayisi: n, dunyaW: W, dunyaH: H, hucre, veri: rle.subarray(bas, son) }));
  }
  k2.ilerle(1100);
  assert.equal(k2.oda.haritaKimlik, 0);

  const k3 = odaKur();
  const { id: id3 } = katil(k3);
  const kimlik3 = haritaGonder(k3, id3, W, H, hucre, veri);
  assert.notEqual(kimlik3, 0);
  const veri2 = duzIzgara(W, H, hucre); veri2[0] = 1;
  const rle2 = P.izgaraKodla(veri2);
  const kimlik2 = P.izgaraOzet(W, H, hucre, veri2);
  const n2 = Math.max(1, Math.ceil(rle2.length / EN));
  const redOnce = k3.oda.istatistik.reddedilenHarita;
  for (let i = 0; i < n2; i++) {
    const bas = i * EN, son = Math.min(rle2.length, bas + EN);
    k3.oda.mesaj(id3, P.haritaYaz({ kimlik: kimlik2, parca: i, parcaSayisi: n2, dunyaW: W, dunyaH: H, hucre, veri: rle2.subarray(bas, son) }));
  }
  assert.equal(k3.oda.haritaKimlik, kimlik3);
  assert.ok(k3.oda.istatistik.reddedilenHarita > redOnce);
  k3.ilerle(1100);
  const kimlik3b = haritaGonder(k3, id3, W, H, hucre, veri2);
  assert.equal(k3.oda.haritaKimlik, kimlik3b);
});

sina('C21 ISINLA', () => {
  const k = odaKur();
  const { id } = katil(k);
  const o = k.oda.dunya.oyuncular.find(x => x.id === id);
  for (let i = 1; i <= 3; i++) {
    k.oda.mesaj(id, P.girdiYaz([{ sira: i, istemciTick: i, hx: 0, hy: 0, aci: 0, dugme: 0 }]));
  }
  k.oda.mesaj(id, P.isinlaYaz({ sira: 4, x: 500.5, y: 300.25 }));
  assert.ok(Object.is(o.x, Math.fround(500.5)), 'x=' + o.x);
  assert.ok(Object.is(o.y, Math.fround(300.25)), 'y=' + o.y);
  k.ilerle(100);
  const gor = k.alinan.get(id).filter(u => P.tur(u) === P.TUR.GORUNTU);
  assert.ok(gor.length > 0);
  const go = P.goruntuOku(gor[gor.length - 1]);
  const kendi = go.ack.find(a => a.kimlik === id);
  assert.ok(kendi);
  assert.ok(P.siraFark(kendi.sira, 4) >= 0, 'sira=' + kendi.sira);

  const ox = o.x, oy = o.y;
  k.oda.mesaj(id, P.isinlaYaz({ sira: 2, x: 100, y: 100 }));
  assert.equal(o.x, ox); assert.equal(o.y, oy);
});

sina('C22 ISINLA seli', () => {
  const k = odaKur();
  const { id } = katil(k);
  for (let i = 1; i <= 200; i++) {
    k.oda.mesaj(id, P.isinlaYaz({ sira: i, x: 100 + i, y: 100 }));
  }
  assert.equal(k.oda.istatistik.isinla, 90);
  assert.equal(k.oda.istatistik.reddedilenIsinla, 110);
});

sina('C23 AYAR', () => {
  const k = odaKur();
  const { id } = katil(k);
  const o = k.oda.dunya.oyuncular.find(x => x.id === id);
  o.x = 100; o.y = 100;
  k.oda.mesaj(id, P.ayarYaz({ hiz: 300, bayrak: 0 }));
  let sira = 1;
  for (let i = 0; i < 30; i++) {
    k.oda.mesaj(id, P.girdiYaz([{ sira: sira++, istemciTick: i, hx: 127, hy: 0, aci: 0, dugme: 0 }]));
    k.ilerle(32);
  }
  for (let i = 0; i < 10; i++) {
    k.oda.mesaj(id, P.girdiYaz([{ sira: sira++, istemciTick: 30 + i, hx: 0, hy: 0, aci: 0, dugme: 0 }]));
    k.ilerle(32);
  }
  k.ilerle(300);
  const yol = o.x - 100;
  assert.ok(yol >= 290 && yol <= 325, 'yol=' + yol);

  o.x = 100;
  k.oda.mesaj(id, P.ayarYaz({ hiz: 60000, bayrak: 0 }));
  for (let i = 0; i < 30; i++) {
    k.oda.mesaj(id, P.girdiYaz([{ sira: sira++, istemciTick: 100 + i, hx: 127, hy: 0, aci: 0, dugme: 0 }]));
    k.ilerle(32);
  }
  for (let i = 0; i < 10; i++) {
    k.oda.mesaj(id, P.girdiYaz([{ sira: sira++, istemciTick: 130 + i, hx: 0, hy: 0, aci: 0, dugme: 0 }]));
    k.ilerle(32);
  }
  k.ilerle(300);
  const yol2 = o.x - 100;
  assert.ok(yol2 <= 600 * (30 / 30) + 25, 'yol2=' + yol2);
});

sina('C24 istemci-sunucu tutarliligi', () => {
  const k = odaKur();
  const { id } = katil(k);
  const W = 1600, H = 1200, hucre = 4;
  const sutun = Math.ceil(W / hucre);
  const veri = duzIzgara(W, H, hucre);
  dikdortgenDoldur(veri, sutun, hucre, 800, 0, 840, 1200, 1);
  haritaGonder(k, id, W, H, hucre, veri);
  k.ilerle(1100);
  const o = k.oda.dunya.oyuncular.find(x => x.id === id);
  const t = new A.TahminUzlastirma({ sabitler: D.varsayilanSabitler(), engeller: D.izgaraOlustur(W, H, hucre, veri.slice()), adimSn: 1 / 30 });
  t.o.x = Math.fround(700); t.o.y = Math.fround(600); t.sira = 1;
  k.oda.mesaj(id, P.isinlaYaz({ sira: 1, x: t.o.x, y: t.o.y }));
  for (let i = 0; i < 90; i++) {
    const gi = t.girdi({ hx: 127, hy: 60, aci: 0, dugme: 0 }, i);
    k.oda.mesaj(id, P.girdiYaz([gi]));
    k.ilerle(32);
  }
  for (let i = 0; i < 10; i++) {
    const gi = t.girdi({ hx: 0, hy: 0, aci: 0, dugme: 0 }, 90 + i);
    k.oda.mesaj(id, P.girdiYaz([gi]));
    k.ilerle(32);
  }
  k.ilerle(500);
  const dx = Math.abs(o.x - t.o.x), dy = Math.abs(o.y - t.o.y);
  assert.ok(dx < 0.01, 'dx=' + dx);
  assert.ok(dy < 0.01, 'dy=' + dy);
  assert.ok(t.o.x < 800, 't.o.x=' + t.o.x);
});

sina('C25 eski surum KATIL', () => {
  const k = odaKur();
  let red = null;
  const u8 = P.katilYaz({ sabitSurum: D.SABITLER_SURUMU, karakter: 0, kip: P.KIP.HAREKET, etiket: 0 });
  u8[1] = 1;
  const id = k.oda.katil({}, u8, (kod) => { red = kod; });
  assert.equal(id, null);
  assert.equal(red, P.RED.SURUM);
});

sina('C26 Math.random yok', () => {
  const dosyalar = [];
  const kok = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const gez = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) gez(p);
      else if (e.name.endsWith('.js')) dosyalar.push(p);
    }
  };
  const agSunucu = path.join(kok, 'www', 'ag-sunucu.js');
  if (fs.existsSync(agSunucu)) dosyalar.push(agSunucu);
  const cekirdek = path.join(kok, 'www', 'cekirdek');
  if (fs.existsSync(cekirdek)) gez(cekirdek);
  const oda = path.join(kok, 'sunucu', 'oda.js');
  if (fs.existsSync(oda)) dosyalar.push(oda);
  for (const f of dosyalar) {
    const icerik = fs.readFileSync(f, 'utf8');
    const satirlar = icerik.split('\n');
    for (const satir of satirlar) {
      const idx = satir.indexOf('//');
      const kod = idx >= 0 ? satir.slice(0, idx) : satir;
      assert.ok(!kod.includes('Math.random('), f + ': ' + satir);
    }
  }
});

console.log(sonuclar.join('\n'));
console.log(`\nSRV7: ${sonuclar.length - basarisiz}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
