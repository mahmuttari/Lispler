// SRV10 (S3a): atıcı hayalet + düz düşman mermisi sunucuda, tarayıcısız çekirdek sınaması. Bölümler: A protokol v4, B dünya (doğum, atış,
// düşman mermisi, isabet, belirlenimlilik), C game.js sayı eşleşmesi + Math.random yokluğu, D oda iletileri ve bant. Sınamaları EVREN yazdı (T1-T3).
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
sina('A1 SRV10 protokol sabitleri', () => {
  assert.equal(P.SURUM, 8); // SRV15: protokol v8
  assert.equal(P.TUR.DMERMI, 19);
  assert.equal(P.TUR.GORUS, 20);
  assert.equal(P.OLAY.DMERMI_BITTI, 6);
  assert.equal(P.HAYALET_BAYRAK.ATICI, 2);
  assert.equal(P.DMERMI_TUR.DUZ, 0);
  assert.equal(P.DMERMI_TUR.BOSS, 1);
  assert.equal(P.DMERMI_TUR.PARABOL, 2);
  assert.equal(P.DMERMI_TUR.BUYU, 3);
  assert.equal(P.DMERMI_TUR.TOP, 4);
  assert.equal(P.DMERMI_TUR.DINAMIT, 5);
  assert.equal(P.TUR.KATIL, 1);
  assert.equal(P.TUR.HOSGELDIN, 2);
  assert.equal(P.TUR.GORUNTU, 5);
  assert.equal(P.TUR.OLAY, 8);
  assert.equal(P.TUR.HARITA_DURUM, 14);
  assert.equal(P.TUR.ATES, 15);
  assert.equal(P.TUR.VURUS, 16);
  assert.equal(P.TUR.BOLUM, 17);
  assert.equal(P.TUR.OYUN_DURUM, 18);
});

sina('A2 DMERMI gidis-donus', () => {
  const giris = {
    tick: 123456,
    olcek: 5,
    liste: [
      { kimlik: 7, tur: 0, sahip: 3, x: 100.5, y: 200.25, a: 1234, b: 240, omur: 2.5 },
      { kimlik: 9, tur: 1, sahip: 4, x: 0, y: 0, a: 65535, b: 0, omur: 0.04 }
    ]
  };
  const b = P.dmermiYaz(giris);
  assert.equal(b.length, 7 + 14 * 2);
  assert.equal(P.tur(b), 19);
  const c = P.dmermiOku(b);
  assert.ok(c);
  assert.equal(c.tick, 123456);
  assert.equal(c.olcek, 5);
  assert.equal(c.liste.length, 2);
  assert.equal(c.liste[0].kimlik, 7);
  assert.equal(c.liste[0].tur, 0);
  assert.equal(c.liste[0].sahip, 3);
  assert.ok(Math.abs(c.liste[0].x - 100.5) <= 1 / 32);
  assert.ok(Math.abs(c.liste[0].y - 200.25) <= 1 / 32); // SRV10 (Claude): konum u16, eksi değer yok
  assert.equal(c.liste[0].a, 1234);
  assert.equal(c.liste[0].b, 240);
  assert.ok(Math.abs(c.liste[0].omur - 2.5) <= 0.04);
  assert.equal(c.liste[1].kimlik, 9);
  assert.equal(c.liste[1].tur, 1);
  assert.equal(c.liste[1].sahip, 4);
  assert.equal(c.liste[1].a, 65535);
  assert.equal(c.liste[1].b, 0);
  assert.ok(Math.abs(c.liste[1].omur - 0.04) <= 0.04);
});

sina('A3 DMERMI sinirlar ve kirpma', () => {
  const cok = [];
  for (let i = 0; i < 33; i++) cok.push({ kimlik: i, tur: 0, sahip: 1, x: i, y: i, a: i, b: i, omur: 1 });
  const b33 = P.dmermiYaz({ tick: 1, olcek: 5, liste: cok });
  assert.equal(b33.length, 7 + 14 * 32);
  const c33 = P.dmermiOku(b33);
  assert.equal(c33.liste.length, 32);
  assert.equal(c33.liste[0].kimlik, 1);
  assert.equal(c33.liste[31].kimlik, 32);

  const elle = new Uint8Array(7 + 14 * 33);
  elle[0] = 19;
  elle[1] = 5;
  elle[6] = 33;
  assert.equal(P.dmermiOku(elle), null);

  const kisa = new Uint8Array(6);
  kisa[0] = 19;
  assert.equal(P.dmermiOku(kisa), null);

  const eksik = new Uint8Array(7 + 14);
  eksik[0] = 19;
  eksik[1] = 5;
  eksik[6] = 2;
  assert.equal(P.dmermiOku(eksik), null);

  const k = P.dmermiOku(P.dmermiYaz({ tick: 0, olcek: 5, liste: [
    { kimlik: 1, tur: 0, sahip: 1, x: 0, y: 0, a: 70000, b: -5, omur: 0 },
    { kimlik: 2, tur: 0, sahip: 1, x: 0, y: 0, a: 0, b: 0, omur: 20 }
  ] }));
  assert.ok(Math.abs(k.liste[0].omur - 0.04) <= 0.04);
  assert.equal(k.liste[0].a, 65535);
  assert.equal(k.liste[0].b, 0);
  assert.ok(Math.abs(k.liste[1].omur - 10.2) <= 0.04);
});

sina('A4 GORUS gidis-donus', () => {
  const b = P.gorusYaz({ w: 844, h: 390 });
  assert.equal(b.length, 5);
  assert.equal(P.tur(b), 20);
  const c = P.gorusOku(b);
  assert.equal(c.w, 844);
  assert.equal(c.h, 390);

  const kisa = new Uint8Array(4);
  kisa[0] = 20;
  assert.equal(P.gorusOku(kisa), null);

  const k = P.gorusOku(P.gorusYaz({ w: 70000, h: -3 }));
  assert.equal(k.w, 65535);
  assert.equal(k.h, 0);
});

sina('A5 eski iletiler bozulmadi', () => {
  const a = P.atesYaz([{ sira: 1, dx: 1, dy: 2, aci: 0, hiz: 10, omur: 1, hasar: 1 }]);
  assert.equal(P.tur(a), P.TUR.ATES);
  const ao = P.atesOku(a);
  assert.equal(ao.length, 1);
  assert.equal(ao[0].sira, 1);

  const v = P.vurusYaz([{ kimlik: 42, hasar: 3 }]);
  assert.equal(P.tur(v), P.TUR.VURUS);
  const vo = P.vurusOku(v);
  assert.equal(vo.length, 1);
  assert.equal(vo[0].kimlik, 42);

  const bo = P.bolumYaz({ bolum: 3, toplam: 5 });
  assert.equal(P.tur(bo), P.TUR.BOLUM);

  const g = P.goruntuYaz({ tick: 10, olcek: 5, varliklar: [ // SRV10 (Claude): GORUNTU varlık listesiyle
    { kimlik: 1, tur: 1, bayrak: 0, x: 10, y: 20, can: 3 },
    { kimlik: 2, tur: 2, bayrak: 2, x: 30, y: 40, can: 2 }] });
  assert.equal(P.tur(g), P.TUR.GORUNTU);
  const go = P.goruntuOku(g);
  assert.ok(go);
  assert.equal(go.varliklar.length, 2);
  assert.equal(go.varliklar.find((v) => v.kimlik === 2).bayrak, 2);
});

// ---------------- B: dünya (T2) ----------------
function b10at(d, id, hx, hy) { // SRV10
  D.adim(d, { [id]: { hx: hx || 0, hy: hy || 0, aci: 0, dugme: 0 } }, 1 / 30); // SRV10
} // SRV10

function b10hayalet(d, x, y) { // SRV10
  return { id: 9001, x: x, y: y, r: 22, hp: 2, maxHp: 2, hiz: 0, gezAci: 0, gezBitis: 0, atici: true, atisSonraki: 0 }; // SRV10
} // SRV10

sina('B1 bölüm 1-2 atıcı yok', () => { // SRV10
  const { d, id } = kur(); // SRV10
  for (let L = 1; L <= 2; L++) { // SRV10
    D.oyunAyarla(d, L, 3); // SRV10
    for (let i = 0; i < 300; i++) { // SRV10
      d.hayaletler.length = 0; // SRV10
      d.dogumAralik = 0; // SRV10
      b10at(d, id); // SRV10
      assert.equal(d.hayaletler.length, 1, 'dogum L=' + L); // SRV10
      assert.equal(d.hayaletler[0].atici, false, 'atici L=' + L); // SRV10
    } // SRV10
  } // SRV10
}); // SRV10

sina('B2 atıcı oranları', () => { // SRV10
  const { d, id } = kur(); // SRV10
  const paylar = { 3: 0.10, 5: 0.18, 20: 0.18 }; // SRV10
  for (const L in paylar) { // SRV10
    D.oyunAyarla(d, Number(L), 3); // SRV10
    let say = 0; // SRV10
    for (let i = 0; i < 2000; i++) { // SRV10
      d.hayaletler.length = 0; // SRV10
      d.dogumAralik = 0; // SRV10
      b10at(d, id); // SRV10
      if (d.hayaletler[0].atici) say++; // SRV10
    } // SRV10
    const oran = say / 2000; // SRV10
    assert.ok(Math.abs(oran - paylar[L]) <= 0.03, 'oran L=' + L + ' ' + oran); // SRV10
  } // SRV10
}); // SRV10

sina('B3 atıcı alanları', () => { // SRV10
  const { d, id } = kur(); // SRV10
  D.oyunAyarla(d, 6, 3); // SRV10
  const hizMin = Math.min(130, 50 + 6 * 6) * SBT.hizOran; // SRV10
  for (let i = 0; i < 500; i++) { // SRV10
    d.hayaletler.length = 0; // SRV10
    d.dogumAralik = 0; // SRV10
    b10at(d, id); // SRV10
    const h = d.hayaletler[0]; // SRV10
    if (h.atici) { // SRV10
      assert.ok(h.hiz >= 0.7 * hizMin && h.hiz < 0.7 * (hizMin + 20 * SBT.hizOran), 'hiz ' + h.hiz); // SRV10
      assert.equal(h.hp, Math.max(2, d.hayaletCan), 'hp'); // SRV10
      assert.equal(h.maxHp, Math.max(2, d.hayaletCan), 'maxHp'); // SRV10
      const fark = h.atisSonraki - d.sure; // SRV10
      assert.ok(fark >= 1.5 && fark < 3.0, 'atisSonraki ' + fark); // SRV10
    } else { // SRV10
      assert.equal(h.hp, d.hayaletCan, 'hp normal'); // SRV10
      assert.equal(h.atici, false, 'atici normal'); // SRV10
    } // SRV10
  } // SRV10
}); // SRV10

sina('B4 pay 0 atıcı yok', () => { // SRV10
  const { d, id } = kur(); // SRV10
  d.s.aticiPay = 0; // SRV10
  d.s.erkenAticiPay = 0; // SRV10
  D.oyunAyarla(d, 10, 3); // SRV10
  for (let i = 0; i < 300; i++) { // SRV10
    d.hayaletler.length = 0; // SRV10
    d.dogumAralik = 0; // SRV10
    b10at(d, id); // SRV10
    assert.equal(d.hayaletler[0].atici, false, 'atici'); // SRV10
  } // SRV10
}); // SRV10

sina('B5 atış', () => { // SRV10
  const { d, id } = kur(); // SRV10
  D.oyunAyarla(d, 1, 3); // SRV10
  const p = D.oyuncuBul(d, id); // SRV10
  const h = b10hayalet(d, p.x + 300, p.y); // SRV10
  d.hayaletler.push(h); // SRV10
  b10at(d, id); // SRV10
  assert.equal(d.dmermiler.length, 1, 'dmermi'); // SRV10
  assert.equal(d.dmermiYeni.length, 1, 'dmermiYeni'); // SRV10
  const m = d.dmermiler[0]; // SRV10
  const boy = Math.sqrt(m.vx * m.vx + m.vy * m.vy); // SRV10
  assert.ok(Math.abs(boy - 240) < 0.01, 'hiz ' + boy); // SRV10
  const aci = Math.atan2(p.y - h.y, p.x - h.x); // SRV10
  const maci = Math.atan2(m.vy, m.vx); // SRV10
  assert.ok(Math.abs(aci - maci) < 0.001, 'yon'); // SRV10
  assert.equal(m.sahip, h.id, 'sahip'); // SRV10
  assert.ok(Math.abs(m.omur - (3 - 1 / 30)) < 1e-9, 'omur ' + m.omur); // SRV10
  assert.ok(Math.abs(h.atisSonraki - (d.sure + 2.4)) < 0.05, 'atisSonraki'); // SRV10
  b10at(d, id); // SRV10
  assert.equal(d.dmermiYeni.length, 0, 'yeni bos'); // SRV10
}); // SRV10

sina('B6 menzil', () => { // SRV10
  const { d, id } = kur(); // SRV10
  D.oyunAyarla(d, 1, 3); // SRV10
  assert.equal(D.gorusAyarla(d, id, 2000, 2000), true); // SRV10
  const p = D.oyuncuBul(d, id); // SRV10
  const h = b10hayalet(d, p.x + 720, p.y); // SRV10
  d.hayaletler.push(h); // SRV10
  b10at(d, id); // SRV10
  assert.equal(d.dmermiler.length, 0, '720 atmaz'); // SRV10
  assert.ok(Math.abs(h.atisSonraki - (d.sure + 0.5)) < 0.05, 'bekle'); // SRV10
  h.x = p.x + 690; // SRV10
  h.atisSonraki = 0; // SRV10
  b10at(d, id); // SRV10
  assert.equal(d.dmermiler.length, 1, '690 atar'); // SRV10
}); // SRV10

sina('B7 ekran', () => { // SRV10
  const { d, id } = kur(); // SRV10
  D.oyunAyarla(d, 1, 3); // SRV10
  assert.equal(D.gorusAyarla(d, id, 800, 400), true); // SRV10
  const p = D.oyuncuBul(d, id); // SRV10
  const h = b10hayalet(d, p.x + 500, p.y); // SRV10
  d.hayaletler.push(h); // SRV10
  b10at(d, id); // SRV10
  assert.equal(d.dmermiler.length, 0, 'yatay 500 atmaz'); // SRV10
  h.x = p.x + 470; // SRV10
  h.atisSonraki = 0; // SRV10
  b10at(d, id); // SRV10
  assert.equal(d.dmermiler.length, 1, 'yatay 470 atar'); // SRV10
  d.dmermiler.length = 0; // SRV10
  h.x = p.x; // SRV10
  h.y = p.y + 290; // SRV10
  h.atisSonraki = 0; // SRV10
  b10at(d, id); // SRV10
  assert.equal(d.dmermiler.length, 0, 'dikey 290 atmaz'); // SRV10
  h.y = p.y + 270; // SRV10
  h.atisSonraki = 0; // SRV10
  b10at(d, id); // SRV10
  assert.equal(d.dmermiler.length, 1, 'dikey 270 atar'); // SRV10
}); // SRV10

sina('B8 görünmez/seyirci atış yok', () => { // SRV10
  const { d, id } = kur(); // SRV10
  D.oyunAyarla(d, 1, 3); // SRV10
  const p = D.oyuncuBul(d, id); // SRV10
  D.oyuncuAyar(d, id, 0, 4); // SRV10
  const h = b10hayalet(d, p.x + 300, p.y); // SRV10
  d.hayaletler.push(h); // SRV10
  b10at(d, id); // SRV10
  assert.equal(d.dmermiler.length, 0, 'gorunmez atmaz'); // SRV10
  D.oyuncuAyar(d, id, 0, 1); // SRV10
  h.atisSonraki = 0; // SRV10
  b10at(d, id); // SRV10
  assert.equal(d.dmermiler.length, 0, 'seyirci atmaz'); // SRV10
}); // SRV10

sina('B9 isabet', () => { // SRV10
  const { d, id } = kur(); // SRV10
  D.oyunAyarla(d, 1, 3); // SRV10
  const p = D.oyuncuBul(d, id); // SRV10
  d.dmermiler.push({ id: 5001, tur: 0, sahip: 9001, x: p.x - 29, y: p.y, vx: 240, vy: 0, aci: 0, hiz: 240, omur: 3 }); // SRV10
  b10at(d, id); // SRV10
  const ol = d.olaylar.filter((o) => o.tur === 2); // SRV10
  assert.equal(ol.length, 1, 'olay'); // SRV10
  assert.equal(ol[0].a, id, 'a'); // SRV10
  assert.equal(ol[0].b, 5001, 'b'); // SRV10
  assert.equal(d.dmermiler.length, 0, 'silindi'); // SRV10
  assert.ok(Math.abs(p.dokunulmaz - 1.2) < 1e-9, 'dokunulmaz'); // SRV10
  d.dmermiler.push({ id: 5002, tur: 0, sahip: 9001, x: p.x - 10, y: p.y, vx: 240, vy: 0, aci: 0, hiz: 240, omur: 3 }); // SRV10
  b10at(d, id); // SRV10
  assert.equal(d.olaylar.filter((o) => o.tur === 2).length, 0, 'dokunulmaz gecer'); // SRV10
  assert.equal(d.dmermiler.length, 1, 'silinmez'); // SRV10
}); // SRV10

sina('B10 hasarsız geçer', () => { // SRV10
  const { d, id } = kur(); // SRV10
  D.oyunAyarla(d, 1, 3); // SRV10
  const p = D.oyuncuBul(d, id); // SRV10
  D.oyuncuAyar(d, id, 0, 8); // SRV10
  d.dmermiler.push({ id: 5001, tur: 0, sahip: 9001, x: p.x - 10, y: p.y, vx: 240, vy: 0, aci: 0, hiz: 240, omur: 3 }); // SRV10
  b10at(d, id); // SRV10
  assert.equal(d.olaylar.filter((o) => o.tur === 2).length, 0, 'olay yok'); // SRV10
  assert.equal(d.dmermiler.length, 1, 'silinmez'); // SRV10
}); // SRV10

sina('B11 duvar', () => { // SRV10 (Claude): duvar d.izgara.veri'ye yazılır; mermi oyuncunun vuruş payı dışından başlar
  const { d, id } = kur();
  const p = D.oyuncuBul(d, id);
  const iz = d.izgara;
  const cx = Math.floor((p.x + 120) / iz.hucre), cy = Math.floor(p.y / iz.hucre);
  for (let k = -2; k <= 2; k++) for (let c = 0; c < 5; c++) iz.veri[(cy + k) * iz.sutun + cx + c] |= 4; // 20 px kalın duvar (mermi alt adımı 8 px)
  d.dmermiler.push({ id: 5001, tur: 0, sahip: 9001, x: p.x + 60, y: p.y, vx: 240, vy: 0, aci: 0, hiz: 240, omur: 3 });
  const olaylar = [];
  for (let k = 0; k < 15 && d.dmermiler.some((m) => m.id === 5001); k++) { b10at(d, id); for (const o of d.olaylar) olaylar.push(o); }
  assert.equal(d.dmermiler.filter((m) => m.id === 5001).length, 0, 'silindi');
  assert.equal(olaylar.filter((o) => o.tur === 2 || o.tur === 6).length, 0, 'olay yok');
}); // SRV10

sina('B12 ömür', () => { // SRV10
  const { d, id } = kur(); // SRV10
  D.oyunAyarla(d, 1, 3); // SRV10
  const p = D.oyuncuBul(d, id); // SRV10
  d.dmermiler.push({ id: 5001, tur: 0, sahip: 9001, x: p.x - 400, y: p.y - 400, vx: 240, vy: 0, aci: 0, hiz: 240, omur: 3 }); // SRV10
  const x0 = d.dmermiler[0].x; // SRV10
  let adim = 0; // SRV10
  while (d.dmermiler.length > 0 && adim < 200) { b10at(d, id); adim++; } // SRV10
  assert.ok(adim === 90 || adim === 91, 'adim ' + adim); // SRV10
  const yol = 240 * adim / 30; // SRV10
  assert.ok(Math.abs(yol - 720) <= 10, 'yol ' + yol); // SRV10
}); // SRV10

sina('B13 dmermiVur', () => { // SRV10
  const { d, id } = kur(); // SRV10
  D.oyunAyarla(d, 1, 3); // SRV10
  const p = D.oyuncuBul(d, id); // SRV10
  d.dmermiler.push({ id: 5001, tur: 0, sahip: 9001, x: p.x - 400, y: p.y - 400, vx: 240, vy: 0, aci: 0, hiz: 240, omur: 3 }); // SRV10
  assert.equal(D.dmermiVur(d, id, 5001), true); // SRV10
  assert.equal(d.dmermiler.length, 0, 'silindi'); // SRV10
  const ol = d.olaylar.filter((o) => o.tur === 6); // SRV10
  assert.equal(ol.length, 1, 'olay'); // SRV10
  assert.equal(ol[0].a, 5001, 'a'); // SRV10
  assert.equal(ol[0].b, 2, 'b'); // SRV10
  assert.equal(D.dmermiVur(d, id, 9999), false); // SRV10
}); // SRV10

sina('B14 oyunAyarla temizler', () => { // SRV10
  const { d, id } = kur(); // SRV10
  D.oyunAyarla(d, 1, 3); // SRV10
  const p = D.oyuncuBul(d, id); // SRV10
  d.dmermiler.push({ id: 5001, tur: 0, sahip: 9001, x: p.x, y: p.y, vx: 0, vy: 0, aci: 0, hiz: 240, omur: 3 }); // SRV10
  D.oyunAyarla(d, 2, 3); // SRV10
  assert.equal(d.dmermiler.length, 0, 'bolum degisti'); // SRV10
  d.dmermiler.push({ id: 5002, tur: 0, sahip: 9001, x: p.x, y: p.y, vx: 0, vy: 0, aci: 0, hiz: 240, omur: 3 }); // SRV10
  d.hayaletAcik = false; // SRV10
  b10at(d, id); // SRV10
  assert.equal(d.dmermiler.length, 0, 'hayalet kapali'); // SRV10
}); // SRV10

sina('B15 varliklar bayrak', () => { // SRV10
  const { d, id } = kur(); // SRV10
  D.oyunAyarla(d, 1, 3); // SRV10
  const p = D.oyuncuBul(d, id); // SRV10
  d.hayaletler.push(b10hayalet(d, p.x + 100, p.y)); // SRV10
  d.hayaletler.push({ id: 9002, x: p.x + 200, y: p.y, r: 22, hp: 1, maxHp: 1, hiz: 0, gezAci: 0, gezBitis: 0, atici: false, atisSonraki: 0 }); // SRV10
  const v = D.varliklar(d); // SRV10
  const h1 = v.find((x) => x.kimlik === 9001); // SRV10 (Claude): varlık alanı kimlik
  const h2 = v.find((x) => x.kimlik === 9002); // SRV10
  assert.equal(h1.bayrak, 2, 'atici bayrak'); // SRV10
  assert.equal(h2.bayrak, 0, 'normal bayrak'); // SRV10
  assert.equal(v.filter((x) => x.tur === 3).length, 0, 'tur 3 yok'); // SRV10
}); // SRV10

sina('B16 belirlenimlilik', () => { // SRV10
  function kos() { // SRV10
    const { d, id } = kur(); // SRV10
    D.oyunAyarla(d, 8, 3); // SRV10
    let dmermi = 0; // SRV10
    for (let i = 0; i < 900; i++) { // SRV10
      b10at(d, id); // SRV10
      dmermi += d.dmermiYeni.length; // SRV10
    } // SRV10
    return { ozet: D.ozet(d), dmermi: dmermi, d: d }; // SRV10
  } // SRV10
  const a = kos(); // SRV10
  const b = kos(); // SRV10
  assert.equal(a.ozet, b.ozet, 'ozet ayni'); // SRV10
  assert.ok(a.dmermi > 0, 'en az bir dmermi'); // SRV10
  if (a.d.dmermiler.length > 0) { // SRV10
    a.d.dmermiler[0].x += 1; // SRV10
    assert.notEqual(D.ozet(a.d), a.ozet, 'x degisince ozet degisir'); // SRV10
  } // SRV10
}); // SRV10

sina('B17 tavan', () => { // SRV10
  const { d, id } = kur(); // SRV10
  D.oyunAyarla(d, 1, 3); // SRV10
  d.s.dmermiTavan = 2; // SRV10
  const p = D.oyuncuBul(d, id); // SRV10
  d.hayaletler.push(b10hayalet(d, p.x + 100, p.y)); // SRV10
  d.hayaletler.push({ id: 9002, x: p.x + 150, y: p.y, r: 22, hp: 2, maxHp: 2, hiz: 0, gezAci: 0, gezBitis: 0, atici: true, atisSonraki: 0 }); // SRV10
  d.hayaletler.push({ id: 9003, x: p.x + 200, y: p.y, r: 22, hp: 2, maxHp: 2, hiz: 0, gezAci: 0, gezBitis: 0, atici: true, atisSonraki: 0 }); // SRV10
  b10at(d, id); // SRV10
  assert.equal(d.dmermiler.length, 2, 'iki mermi'); // SRV10
  for (const h of d.hayaletler.filter((x) => x.atici)) assert.ok(h.atisSonraki > d.sure, 'atisSonraki ilerledi'); // SRV10 (Claude): doğal doğan sıradan hayalet hariç
}); // SRV10

sina('B18 gorusAyarla', () => { // SRV10
  const { d, id } = kur(); // SRV10
  assert.equal(D.gorusAyarla(d, id, 50, 50), true); // SRV10
  const p = D.oyuncuBul(d, id); // SRV10
  assert.equal(p.gorusW, 200, 'alt sinir'); // SRV10
  assert.equal(p.gorusH, 200, 'alt sinir h'); // SRV10
  assert.equal(D.gorusAyarla(d, id, 9999, 9999), true); // SRV10
  assert.equal(p.gorusW, 4096, 'ust sinir'); // SRV10
  assert.equal(p.gorusH, 4096, 'ust sinir h'); // SRV10
  assert.equal(D.gorusAyarla(d, id, NaN, 100), false); // SRV10
  assert.equal(D.gorusAyarla(d, 9999, 800, 600), false); // SRV10
}); // SRV10

// ---------------- C + D: game.js eşleşmesi, oda, bant (T3) ----------------
sina('C1 atici esik ve payi', () => {
  const m = OYUN.match(/atesSans = \(game\.level >= (\d+) \? ([\d.]+) :/); // SRV10 (Claude): desen atış payı satırına bağlandı
  assert.ok(m, 'atici esik ifadesi yok');
  assert.equal(Number(m[1]), S.aticiEsik);
  assert.equal(Number(m[2]), S.aticiPay);
  assert.equal(S.aticiEsik, 5);
  assert.equal(S.aticiPay, 0.18);
});

sina('C2 erken atici esik ve payi', () => {
  const m = OYUN.match(/atis: \{\s*esik: \{ parabol: (\d+)/); // SRV10 (Claude): DENGE.atis.esik nesne yazımı
  assert.ok(m, 'erkenAticiEsik ifadesi yok');
  assert.equal(Number(m[1]), S.erkenAticiEsik);
  const n = OYUN.match(/erkenAtici:\s*([\d.]+)/);
  assert.ok(n, 'erkenAtici ifadesi yok');
  assert.equal(Number(n[1]), S.erkenAticiPay);
});

sina('C3 atici hiz ve can', () => {
  const m = OYUN.match(/speed: isShooter \? speed \* ([\d.]+)/); // SRV10 (Claude)
  assert.ok(m, 'atici hiz carpani yok');
  assert.equal(Number(m[1]), S.aticiHizCarpan);
  const n = OYUN.match(/hp: isShooter \? Math\.max\((\d+), tier\)/); // SRV10 (Claude)
  assert.ok(n, 'atici can en az yok');
  assert.equal(Number(n[1]), S.aticiCanEnAz);
});

sina('C4 atis zamanlama', () => {
  const m = OYUN.match(/ghost\.fireRate = (\d+)/);
  assert.ok(m, 'fireRate yok');
  assert.equal(Number(m[1]), S.atisAralik * 1000);
  const n = OYUN.match(/nextShot = performance\.now\(\) \+ (\d+) \+ Math\.random\(\) \* (\d+)/); // SRV10 (Claude)
  assert.ok(n, 'ilk atis ifadesi yok');
  assert.equal(Number(n[1]), S.atisIlkAlt * 1000);
  assert.equal(Number(n[2]), S.atisIlkAralik * 1000);
  const k = OYUN.match(/g\.nextShot = now \+ (\d+)/);
  assert.ok(k, 'atisBekle yok');
  assert.equal(Number(k[1]), S.atisBekle * 1000);
});

sina('C5 menzil, ekran payi, hiz, omur', () => {
  const m = OYUN.match(/onScreen && df < (\d+)/); // SRV10 (Claude)
  assert.ok(m, 'menzil yok');
  assert.equal(Number(m[1]), S.atisMenzil);
  const n = OYUN.match(/Math\.abs\(dxf\) < (?:game\.W|mW) \/ 2 \+ (\d+) && Math\.abs\(dyf\)/); // SRV10 (Claude); KMR1: mantık görüşü mW
  assert.ok(n, 'ekran payi yok');
  assert.equal(Number(n[1]), S.atisEkranPay);
  const k = OYUN.match(/const projSpeed = g\.isBoss \? (\d+) : (\d+)/); // SRV10 (Claude)
  assert.ok(k, 'mermi hizi yok');
  assert.equal(Number(k[2]), S.dmermiHiz);
  const l = OYUN.slice(OYUN.indexOf('const projSpeed = g.isBoss')).match(/life: (\d+)/); // SRV10 (Claude): düşman mermisi bloğu
  assert.ok(l, 'omur yok');
  assert.equal(Number(l[1]), S.dmermiOmur);
});

sina('C6 vurus payi ve duvar', () => {
  const m = OYUN.match(/game\.player\.r \+ (\d+)/);
  assert.ok(m, 'vurus payi yok');
  assert.equal(Number(m[1]), S.dmermiVurusPay);
  assert.ok(/collidesWalls\(p\.x, p\.y, 4\)/.test(OYUN), 'duvar denetimi yok');
});

sina('C7 yasakli kaynaklar', () => {
  const dosyalar = ['www/cekirdek/protokol.js', 'www/cekirdek/dunya.js', 'www/cekirdek/hayalet.js', 'sunucu/oda.js'];
  for (const f of dosyalar) {
    const metin = fs.readFileSync(f, 'utf8');
    const satirlar = metin.split('\n');
    for (let i = 0; i < satirlar.length; i++) {
      const s = satirlar[i];
      const kod = s.replace(/\/\/.*$/, ''); // SRV10 (Claude): satır sonu yorumu da kod değildir
      assert.ok(!/Math\.random|Date\.now|performance\.now/.test(kod), f + ':' + (i + 1) + ' yasakli');
    }
  }
});

sina('D1 GORUS ile gorus ayarlanir', () => {
  const { oda } = d_odaKur(2);
  const id = d_katil(oda, 11, 2);
  d_haritaYukle(oda, id);
  oda.mesaj(id, P.gorusYaz({ w: 1000, h: 500 }));
  const oy = D.oyuncuBul(oda.dunya, id);
  assert.equal(oy.gorusW, 1000);
  assert.equal(oy.gorusH, 500);
  assert.equal(oda.istatistik.gorus, 1);
});

sina('D2 atici hayalet DMERMI yayini', () => {
  const { oda, kutu, saatIlerle } = d_odaKur(2);
  const id1 = d_katil(oda, 11, 2);
  const id2 = d_katil(oda, 12, 2);
  d_haritaYukle(oda, id1);
  oda.mesaj(id1, P.bolumYaz({ bolum: 5, bayrak: 2 }));
  oda.mesaj(id1, P.isinlaYaz({ sira: 1, x: 800, y: 600 }));
  const oy = D.oyuncuBul(oda.dunya, id1);
  oda.dunya.hayaletler.push({ id: 9001, x: oy.x + 100, y: oy.y, r: 22, hp: 2, maxHp: 2, hiz: 0, gezAci: 0, gezBitis: 0, atici: true, atisSonraki: 0 });
  kutu.length = 0;
  saatIlerle(100);
  oda.ilerle();
  const dler = d_dmermiler(kutu);
  assert.ok(dler.length >= 2, 'iki oyuncuya DMERMI gitmedi');
  const kayit = dler[0].liste[0];
  assert.equal(dler[0].liste.length, 1);
  assert.equal(kayit.tur, 0);
  assert.equal(kayit.sahip, 9001);
  assert.equal(kayit.b, 240);
  assert.ok(Math.hypot(kayit.x - oy.x - 100, kayit.y - oy.y) <= 10);
});

sina('D3 katilana DMERMI gonderilir', () => {
  const { oda, kutu, saatIlerle } = d_odaKur(2);
  const id1 = d_katil(oda, 11, 2);
  d_haritaYukle(oda, id1);
  oda.mesaj(id1, P.bolumYaz({ bolum: 5, bayrak: 2 }));
  oda.mesaj(id1, P.isinlaYaz({ sira: 1, x: 800, y: 600 }));
  const oy = D.oyuncuBul(oda.dunya, id1);
  oda.dunya.hayaletler.push({ id: 9001, x: oy.x + 100, y: oy.y, r: 22, hp: 2, maxHp: 2, hiz: 0, gezAci: 0, gezBitis: 0, atici: true, atisSonraki: 0 });
  saatIlerle(100);
  oda.ilerle();
  assert.ok(oda.dunya.dmermiler.length >= 1);
  const kim = oda.dunya.dmermiler[0].id;
  kutu.length = 0;
  const id3 = d_katil(oda, 13, 2);
  const dler = d_dmermiler(kutu).filter((o) => o.id === id3);
  assert.ok(dler.length >= 1, 'yeni oyuncuya DMERMI yok');
  assert.ok(dler[0].liste.some(k => k.kimlik === kim));
});

sina('D4 dmermiVur ve reddedilen', () => {
  const { oda, kutu, saatIlerle } = d_odaKur(2);
  const id1 = d_katil(oda, 11, 2);
  d_haritaYukle(oda, id1);
  oda.mesaj(id1, P.bolumYaz({ bolum: 5, bayrak: 2 }));
  oda.mesaj(id1, P.isinlaYaz({ sira: 1, x: 800, y: 600 }));
  const oy = D.oyuncuBul(oda.dunya, id1);
  oda.dunya.hayaletler.push({ id: 9001, x: oy.x + 100, y: oy.y, r: 22, hp: 2, maxHp: 2, hiz: 0, gezAci: 0, gezBitis: 0, atici: true, atisSonraki: 0 });
  saatIlerle(100);
  oda.ilerle();
  const kim = oda.dunya.dmermiler[0].id;
  kutu.length = 0;
  const once = oda.istatistik.vurus;
  oda.mesaj(id1, P.vurusYaz([{ kimlik: kim, hasar: 1 }]));
  assert.ok(!oda.dunya.dmermiler.some(m => m.id === kim));
  const ol = d_olaylar(kutu).filter(o => o.tur === 6);
  assert.ok(ol.length >= 1);
  assert.equal(ol[0].a, kim);
  assert.equal(ol[0].b, 2);
  assert.equal(oda.istatistik.vurus, once + 1);
  const red = oda.istatistik.reddedilenVurus;
  oda.mesaj(id1, P.vurusYaz([{ kimlik: 99999, hasar: 1 }]));
  assert.equal(oda.istatistik.reddedilenVurus, red + 1);
});

sina('D5 surum 3 reddedilir', () => { // SRV10 (Claude): sürüm KATIL'ın 2. baytı; reddet geri çağrısı
  const { oda } = d_odaKur(2);
  const u = P.katilYaz({ sabitSurum: D.SABITLER_SURUMU, karakter: 0, kip: 2, etiket: 11 });
  u[1] = 3;
  let red = null;
  const sonuc = oda.katil('b9', P.katilOku(u), (r) => { red = r; });
  assert.equal(sonuc, null);
  assert.equal(red, P.RED.SURUM);
});

sina('D6 bant', () => {
  const { oda, kutu, saatIlerle } = d_odaKur(2);
  const id1 = d_katil(oda, 11, 2);
  const id2 = d_katil(oda, 12, 2);
  d_haritaYukle(oda, id1);
  oda.mesaj(id1, P.bolumYaz({ bolum: 5, bayrak: 2 }));
  oda.mesaj(id1, P.isinlaYaz({ sira: 1, x: 800, y: 600 }));
  const oy = D.oyuncuBul(oda.dunya, id1);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const rr = 300 + (i % 7) * 50;
    oda.dunya.hayaletler.push({ id: 9000 + i, x: oy.x + Math.cos(a) * rr, y: oy.y + Math.sin(a) * rr, r: 22, hp: 2, maxHp: 2, hiz: 0, gezAci: 0, gezBitis: 0, atici: i < 7, atisSonraki: 0 });
  }
  kutu.length = 0;
  for (let i = 0; i < 30 * 25; i++) { saatIlerle(40); oda.ilerle(); }
  let dmermiBayt = 0, olay6Bayt = 0, tumBayt = 0; // SRV10 (Claude): kutu kaydı { id, u8 }; baytlar iletinin kendisinden sayılır
  for (const k of kutu) {
    if (k.id !== id1 && k.id !== id2) continue;
    const tr = P.tur(k.u8);
    tumBayt += k.u8.length;
    if (tr === P.TUR.DMERMI) dmermiBayt += k.u8.length;
    else if (tr === P.TUR.OLAY) { const o = P.olayOku(k.u8); if (o && o.tur === 6) olay6Bayt += k.u8.length; }
  }
  assert.ok(dmermiBayt > 0, 'DMERMI hiç gitmedi');
  const oyuncuBasina = (dmermiBayt + olay6Bayt) / 2 / 30;
  assert.ok(oyuncuBasina <= 150, 'bant asildi: ' + oyuncuBasina);
  console.log('D6 iniş ' + (tumBayt / 2 / 1024 / 30).toFixed(2) + ' KB/sn/oyuncu; DMERMI + OLAY 6 ' + oyuncuBasina.toFixed(0) + ' B/sn/oyuncu (iniş payı %' + ((dmermiBayt + olay6Bayt) / tumBayt * 100).toFixed(1) + ')');
});

console.log(sonuclar.join('\n'));
console.log(`\nSRV10: ${sonuclar.length - basarisiz}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
