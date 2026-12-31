// SRV14 (T3): protokol v7, itme/dondurma/totem/kasırga — tarayıcısız çekirdek sınaması. // SRV14
import assert from 'node:assert/strict'; // SRV14
import fs from 'node:fs'; // SRV14
import path from 'node:path'; // SRV14
import { fileURLToPath } from 'node:url'; // SRV14
import { createRequire } from 'node:module'; // SRV14
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); // SRV14
const require = createRequire(import.meta.url); // SRV14
const P = require(path.join(KOK, 'www/cekirdek/protokol.js')); // SRV14
const D = require(path.join(KOK, 'www/cekirdek/dunya.js')); // SRV14
const { Oda } = require(path.join(KOK, 'sunucu/oda.js')); // SRV14
const sonuclar = []; let basarisiz = 0; // SRV14
function sina(ad, fn) { try { fn(); sonuclar.push('✓ ' + ad); } catch (e) { basarisiz++; sonuclar.push('✗ ' + ad + ': ' + String(e.message).split('\n')[0]); } } // SRV14
function s14_kur(bayrak) { // SRV14
  const d = D.olustur({ tohum: 7 }); // SRV14
  d.oyun = true; // SRV14
  const id = D.oyuncuEkle(d); // SRV14
  D.haritaAyarla(d, 1600, 1200, 4, new Uint8Array(400 * 300)); // SRV14
  D.oyuncuIsinla(d, id, 800, 600); // SRV14
  D.oyunAyarla(d, 1, bayrak); // SRV14
  return { d, id }; // SRV14
} // SRV14
let s14_sira = 9000; // SRV14
const s14_S = D.varsayilanSabitler(); // SRV14
function s14_hayalet(d, x, y) { // SRV14
  const h = { id: ++s14_sira, x, y, r: s14_S.hayaletYaricap, hp: 100, maxHp: 100, hiz: 60, gezAci: 0, gezBitis: 0, atici: false, atisSonraki: 0, atisTur: 0, dinamitci: false, dinBekle: 0, dinId: 0, bolge: 0, cikis: 0 }; // SRV14
  d.hayaletler.push(h); // SRV14
  return h; // SRV14
} // SRV14
function s14_adim(d, id, sn) { // SRV14
  const adim = Math.round(sn * 30); // SRV14
  for (let i = 0; i < adim; i++) { // SRV14
    D.adim(d, { [id]: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30); // SRV14
  } // SRV14
} // SRV14
function s14_itmeYol(d, h) { // SRV14: yalnız itme adımları (kovalama yok), alınan yol
  const x0 = h.x, y0 = h.y; // SRV14
  for (let i = 0; i < 40 && h.itme; i++) D.itmeAdim(d, h, 1 / 30); // SRV14
  return Math.hypot(h.x - x0, h.y - y0); // SRV14
} // SRV14
function s14_oyuncu(d, id) { return d.oyuncular.find((p) => p.id === id); } // SRV14
function s14_bayrak(d, h) { return D.varliklar(d).find((v) => v.kimlik === h.id).bayrak; } // SRV14
function s14_odaKur() { // SRV14
  const kutu = []; // SRV14
  let saat = 0; // SRV14
  const oda = new Oda({ kimlik: 'T', tohum: 5, gonder: (id, u8) => kutu.push({ id, u8 }), zamanlayici: { kur: () => 1, kaldir: () => {} }, simdi: () => saat }); // SRV14
  return { oda, kutu, saatIlerle: (ms) => { saat += ms; } }; // SRV14
} // SRV14
function s14_katil(oda) { // SRV14
  return oda.katil('b1', P.katilOku(P.katilYaz({ sabitSurum: D.SABITLER_SURUMU, karakter: 0, kip: 2, etiket: 11 })), () => {}); // SRV14
} // SRV14

sina('1. protokol SURUM 7 ve ITME/DONDUR/TOTEM gidiş-dönüş', () => { // SRV14
  assert.equal(P.SURUM, 8); // SRV15: protokol v8 (SRV14: 7)
  const i = P.itmeOku(P.itmeYaz({ tur: 2, x: 100, y: 200, r: 300, ana: 42 })); // SRV14
  assert.deepEqual(i, { tur: 2, x: 100, y: 200, r: 300, ana: 42 }); // SRV14
  assert.equal(P.itmeOku(P.itmeYaz({ tur: 4, x: 0, y: 0, r: 0, ana: 0 })), null); // SRV14
  const dd = P.dondurOku(P.dondurYaz({ kimlik: 7, sure: 1500 })); // SRV14
  assert.deepEqual(dd, { kimlik: 7, sure: 1500 }); // SRV14
  const t = P.totemOku(P.totemYaz({ x: 10, y: 20, aura: 300, sure: 5 })); // SRV14
  assert.deepEqual(t, { x: 10, y: 20, aura: 300, sure: 5 }); // SRV14
  assert.equal(P.AYAR_BAYRAK.KASIRGA, 16); // SRV14
  assert.equal(P.HAYALET_BAYRAK.DONUK, 64); // SRV14
}); // SRV14

sina('2. ITME bomba: r içindeki itilir, dışındaki itilmez', () => { // SRV14
  const { d, id } = s14_kur(3); // SRV14
  const h1 = s14_hayalet(d, 800 + 100, 600); // SRV14
  const h2 = s14_hayalet(d, 800 + 300, 600); // SRV14
  D.itmeUygula(d, 800, 600, 200, 1, 0); // SRV14
  const m1 = s14_itmeYol(d, h1); // SRV14: kenarda 80, merkezde 140; 100 px'te ≈ 110 × (1 − e^−3,5)
  const m2 = s14_itmeYol(d, h2); // SRV14
  assert.ok(m1 > 80 && m1 < 140, 'bomba itme ' + m1); // SRV14
  assert.ok(m2 < 1, 'dışı itilmemeli ' + m2); // SRV14
}); // SRV14

sina('3. ITME roket: ana 140, çevre ≤ 110', () => { // SRV14
  const { d, id } = s14_kur(3); // SRV14
  const ana = s14_hayalet(d, 800 + 100, 600); // SRV14
  const cevre = s14_hayalet(d, 800, 600 + 100); // SRV14
  D.itmeUygula(d, 800, 600, 200, 2, ana.id); // SRV14
  const ma = s14_itmeYol(d, ana); // SRV14
  const mc = s14_itmeYol(d, cevre); // SRV14
  assert.ok(ma > 120 && ma < 160, 'roket ana ' + ma); // SRV14
  assert.ok(mc <= 110, 'roket çevre ' + mc); // SRV14
}); // SRV14

sina('4. ITME balon: 44-164', () => { // SRV14
  const { d, id } = s14_kur(3); // SRV14
  const h = s14_hayalet(d, 800 + 100, 600); // SRV14
  D.itmeUygula(d, 800, 600, 200, 3, 0); // SRV14
  const m = s14_itmeYol(d, h); // SRV14
  assert.ok(m > 44 && m < 164, 'balon ' + m); // SRV14
}); // SRV14

sina('5. DONDUR tek hayalet: sabit, temas/atış yok, bayrak 64', () => { // SRV14
  const { d, id } = s14_kur(3); // SRV14
  const h = s14_hayalet(d, 800 + 200, 600); // SRV14
  D.dondur(d, h.id, 1); // SRV14
  const x0 = h.x, y0 = h.y; // SRV14
  s14_adim(d, id, 0.5); // SRV14
  assert.equal(h.x, x0); // SRV14
  assert.equal(h.y, y0); // SRV14
  assert.ok((s14_bayrak(d, h) & 64) !== 0, 'DONUK biti'); // SRV14
  s14_adim(d, id, 1); // SRV14
  assert.ok(h.x !== x0 || h.y !== y0, 'süre bitince yürümeli'); // SRV14
}); // SRV14

sina('6. DONDUR kimlik 0: hepsi donar', () => { // SRV14
  const { d, id } = s14_kur(3); // SRV14
  const a = s14_hayalet(d, 700, 600); // SRV14
  const b = s14_hayalet(d, 900, 600); // SRV14
  D.dondur(d, 0, 1); // SRV14
  const ax = a.x, bx = b.x; // SRV14
  s14_adim(d, id, 0.5); // SRV14
  assert.equal(a.x, ax); // SRV14
  assert.equal(b.x, bx); // SRV14
}); // SRV14

sina('7. Donmuş hayalet itilmez; itme sırasında donarsa itme biter', () => { // SRV14
  const { d, id } = s14_kur(3); // SRV14
  const h = s14_hayalet(d, 800 + 100, 600); // SRV14
  D.dondur(d, h.id, 1); // SRV14
  D.itmeUygula(d, 800, 600, 200, 1, 0); // SRV14
  assert.ok(!h.itme, 'donmuş hayalet itilmemeli'); // SRV14
  const { d: d2, id: id2 } = s14_kur(3); // SRV14
  const h2 = s14_hayalet(d2, 800 + 100, 600); // SRV14
  D.itmeUygula(d2, 800, 600, 200, 1, 0); // SRV14
  D.dondur(d2, h2.id, 1); // SRV14
  assert.equal(h2.itme, null); // SRV14
}); // SRV14

sina('8. Süre sigortası: 60 sn istenir, en çok 30 sn', () => { // SRV14
  const { d } = s14_kur(3); // SRV14
  const h = s14_hayalet(d, 900, 600); // SRV14
  D.dondur(d, 0, 60); // SRV14
  assert.ok(h.don <= 30 && h.don > 29, 'don ' + h.don); // SRV14
}); // SRV14

sina('9. Kasırga: < 130 px hayalet yörüngeye girer, temas yok; bayrak kalkınca kovalar', () => { // SRV14
  const { d, id } = s14_kur(3); // SRV14
  const o = s14_oyuncu(d, id); // SRV14
  assert.equal(D.oyuncuAyar(d, id, 0, 16), true); // SRV14: AYAR bayrağı 16 = kasırga
  assert.equal(o.kasirga, true); // SRV14
  const hp0 = o.hp; // SRV14
  const h = s14_hayalet(d, 800 + 100, 600); // SRV14
  s14_adim(d, id, 1.5); // SRV14
  const m = Math.hypot(h.x - o.x, h.y - o.y); // SRV14
  assert.ok(h.yorunge, 'yörüngede olmalı'); // SRV14
  assert.ok(m >= 57 && m <= 93, 'yörünge ' + m); // SRV14
  assert.equal(o.hp, hp0, 'temas etmemeli'); // SRV14
  D.oyuncuAyar(d, id, 0, 0); // SRV14
  s14_adim(d, id, 0.2); // SRV14
  assert.equal(h.yorunge, null); // SRV14
}); // SRV14

sina('10. Kasırga ölü oyuncuda çalışmaz', () => { // SRV14
  const { d, id } = s14_kur(3); // SRV14
  D.oyuncuAyar(d, id, 0, 16); // SRV14
  const o = s14_oyuncu(d, id); // SRV14
  o.olu = true; o.hp = 0; o.canlanma = 99; // SRV14
  const h = s14_hayalet(d, 800 + 100, 600); // SRV14
  s14_adim(d, id, 0.2); // SRV14
  assert.ok(!h.yorunge, 'ölü oyuncunun kasırgası tutmamalı'); // SRV14
}); // SRV14

sina('11. Totem: aura içinde hız × 0,7, dışında tam; süre bitince kalkar; oyuncu çıkınca silinir', () => { // SRV14
  const yol = (totem) => { // SRV14: hayalet oyuncudan 300 px uzakta, ona doğru yürür
    const { d, id } = s14_kur(3); // SRV14
    if (totem) D.totemAyarla(d, id, 1100, 600, 200, 5); // SRV14
    const h = s14_hayalet(d, 1100, 600); // SRV14
    s14_adim(d, id, 0.5); // SRV14
    return Math.hypot(h.x - 1100, h.y - 600); // SRV14
  }; // SRV14
  const serbest = yol(false), yavas = yol(true); // SRV14
  assert.ok(serbest > 10, 'serbest ' + serbest); // SRV14
  assert.ok(yavas > serbest * 0.6 && yavas < serbest * 0.8, 'aura içinde × 0,7: ' + yavas + ' / ' + serbest); // SRV14
  const { d, id } = s14_kur(3); // SRV14
  D.totemAyarla(d, id, 800, 600, 200, 1); // SRV14
  s14_adim(d, id, 1.2); // SRV14
  assert.equal(d.totemler[id], undefined); // SRV14
  D.totemAyarla(d, id, 800, 600, 200, 5); // SRV14
  D.oyuncuCikar(d, id); // SRV14
  assert.equal(d.totemler[id], undefined); // SRV14
}); // SRV14

sina('12. Oda hız sınırı: ITME 21. ileti atılır', () => { // SRV14
  const { oda, kutu } = s14_odaKur(); // SRV14
  const id = s14_katil(oda); // SRV14
  oda.dunya.oyun = true; // SRV14
  for (let i = 0; i < 21; i++) { // SRV14
    oda.mesaj(id, P.itmeYaz({ tur: 1, x: 100, y: 100, r: 100, ana: 0 })); // SRV14
  } // SRV14
  assert.equal(oda.istatistik.itme, 20); // SRV14
}); // SRV14

sina('13. Belirlenim: aynı tohum, aynı ileti sırası → aynı ozet', () => { // SRV14
  function kos() { // SRV14
    s14_sira = 9000; // SRV14: hayalet kimlikleri iki koşuda aynı olsun
    const { d, id } = s14_kur(3 | 16); // SRV14
    s14_hayalet(d, 800 + 100, 600); // SRV14
    D.totemAyarla(d, id, 800, 600, 200, 5); // SRV14
    D.itmeUygula(d, 800, 600, 200, 1, 0); // SRV14
    s14_adim(d, id, 0.5); // SRV14
    return JSON.stringify(D.ozet(d)); // SRV14
  } // SRV14
  assert.equal(kos(), kos()); // SRV14
}); // SRV14

sina('14. Oda DONDUR ve TOTEM iletileri dünyaya işlenir', () => { // SRV14
  const { oda } = s14_odaKur(); // SRV14
  const id = s14_katil(oda); // SRV14
  oda.dunya.oyun = true; // SRV14
  const h = s14_hayalet(oda.dunya, 500, 500); // SRV14
  oda.mesaj(id, P.dondurYaz({ kimlik: h.id, sure: 2000 })); // SRV14
  assert.ok(h.don > 1.9 && h.don <= 2, 'don ' + h.don); // SRV14
  oda.mesaj(id, P.totemYaz({ x: 300, y: 400, aura: 140, sure: 180 })); // SRV14
  assert.deepEqual(oda.dunya.totemler[id], { x: 300, y: 400, aura: 140, kalan: 18 }); // SRV14
  oda.mesaj(id, P.totemYaz({ x: 0, y: 0, aura: 0, sure: 0 })); // SRV14
  assert.equal(oda.dunya.totemler[id], undefined); // SRV14
}); // SRV14

sina('15. Kasırga yörüngesi sunucuda Math.random kullanmaz (çekirdek kaynağı)', () => { // SRV14
  const k = fs.readFileSync(path.join(KOK, 'www/cekirdek/dunya.js'), 'utf8'); // SRV14
  const kod = k.split('\n').map((s) => s.replace(/\/\/.*$/, '')).join('\n'); // SRV14: yorumlar dışarıda
  assert.ok(!/Math\.random|Date\.now|performance\./.test(kod)); // SRV14
}); // SRV14

for (const s of sonuclar) console.log(s); // SRV14
console.log(basarisiz === 0 ? 'TÜMÜ GEÇTİ' : basarisiz + ' BAŞARISIZ'); // SRV14
process.exit(basarisiz === 0 ? 0 : 1); // SRV14
