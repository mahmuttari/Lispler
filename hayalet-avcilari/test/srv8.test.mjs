// SRV8: OYUN kipi (hayalet + mermi + temas kararı sunucuda) çekirdek sınaması, tarayıcısız. Bölümler: A protokol v3 (+ E Math.random yokluğu),
// B hayalet yol modülü, C dünya (doğum, kovalama, temas, mermi, sayıların game.js ile eşleşmesi), D oda iletileri.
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

// ---------------- bölüm A ----------------
sina('A1 protokol SURUM 3 ve yeni TUR numaralari', () => {
  assert.equal(P.SURUM, 8); // SRV15: protokol v8
  assert.equal(P.TUR.OLAY, 8);
  assert.equal(P.TUR.HARITA_DURUM, 14);
  assert.equal(P.TUR.ATES, 15);
  assert.equal(P.TUR.VURUS, 16);
  assert.equal(P.TUR.BOLUM, 17);
  assert.equal(P.TUR.OYUN_DURUM, 18);
  assert.equal(P.TUR.GORUNTU, 5);
  assert.equal(P.TUR.HOSGELDIN, 2);
  assert.equal(P.KIP.PROTOTIP, 0);
  assert.equal(P.KIP.HAREKET, 1);
  assert.equal(P.KIP.OYUN, 2);
  const b = P.atesYaz([{ sira: 1, dx: 1, dy: 2, aci: 0, hiz: 10, omur: 1, hasar: 1 }]);
  assert.equal(P.tur(b), P.TUR.ATES);
});

sina('A2 ATES gidis-donus ve sinirlar', () => {
  const giris = [{ sira: 7, dx: -12, dy: 30, aci: 1234, hiz: 200, omur: 1.5, hasar: 2.5 }];
  const b = P.atesYaz(giris);
  assert.equal(b.length, 2 + 11);
  assert.equal(P.tur(b), P.TUR.ATES);
  const c = P.atesOku(b);
  assert.ok(Array.isArray(c));
  assert.equal(c.length, 1);
  assert.equal(c[0].sira, 7);
  assert.equal(c[0].dx, -12);
  assert.equal(c[0].dy, 30);
  assert.equal(c[0].aci, 1234);
  assert.equal(c[0].hiz, 200);
  assert.ok(Math.abs(c[0].omur - 1.5) < 1e-6);
  assert.ok(Math.abs(c[0].hasar - 2.5) < 1e-6);

  const cok = [];
  for (let i = 0; i < 20; i++) cok.push({ sira: i, dx: i, dy: -i, aci: i, hiz: i, omur: 1, hasar: 1 });
  const b20 = P.atesYaz(cok);
  assert.equal(b20.length, 2 + 16 * 11);
  const c20 = P.atesOku(b20);
  assert.equal(c20.length, 16);
  assert.equal(c20[0].sira, 4);
  assert.equal(c20[15].sira, 19);

  const elle = new Uint8Array(2 + 17 * 11);
  elle[0] = P.TUR.ATES;
  elle[1] = 17;
  assert.equal(P.atesOku(elle), null);

  const kisa = new Uint8Array(5);
  kisa[0] = P.TUR.ATES;
  kisa[1] = 1;
  assert.equal(P.atesOku(kisa), null);
});

sina('A3 VURUS BOLUM OYUN_DURUM gidis-donus', () => {
  const v = P.vurusYaz([{ kimlik: 42, hasar: 3 }]);
  assert.equal(P.tur(v), P.TUR.VURUS);
  const vo = P.vurusOku(v);
  assert.equal(vo.length, 1);
  assert.equal(vo[0].kimlik, 42);
  assert.equal(vo[0].hasar, 3);

  const b = P.bolumYaz({ bolum: 5, bayrak: 1 });
  assert.equal(b.length, 3);
  assert.equal(P.tur(b), P.TUR.BOLUM);
  const bo = P.bolumOku(b);
  assert.equal(bo.bolum, 5);
  assert.equal(bo.bayrak, 1);

  const o = P.oyunDurumYaz({ bolum: 9, bayrak: 0 });
  assert.equal(P.tur(o), P.TUR.OYUN_DURUM);
  const oo = P.oyunDurumOku(o);
  assert.equal(oo.bolum, 9);
  assert.equal(oo.bayrak, 0);
});

sina('A4 HOSGELDIN kip alani ve 21 bayt', () => {
  const b = P.hosgeldinYaz({ sabitSurum: 3, kimlik: 11, tohum: 12345, tick: 7, tickHz: 60, goruntuHz: 20, dunyaW: 800, dunyaH: 600, kip: P.KIP.OYUN });
  assert.equal(b.length, 21);
  assert.equal(P.tur(b), P.TUR.HOSGELDIN);
  const o = P.hosgeldinOku(b);
  assert.equal(o.sabitSurum, 3);
  assert.equal(o.kimlik, 11);
  assert.equal(o.tohum, 12345);
  assert.equal(o.tick, 7);
  assert.equal(o.tickHz, 60);
  assert.equal(o.goruntuHz, 20);
  assert.equal(o.dunyaW, 800);
  assert.equal(o.dunyaH, 600);
  assert.equal(o.kip, P.KIP.OYUN);
});

sina('A5 RLE 3 bit gidis-donus ve bozuk girdiler', () => {
  const kucuk = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7]);
  const r1 = P.izgaraKodla(kucuk);
  const c1 = P.izgaraCoz(r1, kucuk.length);
  assert.ok(c1 instanceof Uint8Array);
  assert.deepEqual(Array.from(c1), Array.from(kucuk));

  const uzun = new Uint8Array(70000);
  uzun.fill(5);
  const r2 = P.izgaraKodla(uzun);
  const c2 = P.izgaraCoz(r2, uzun.length);
  assert.ok(c2 instanceof Uint8Array);
  assert.equal(c2.length, 70000);
  assert.equal(c2[0], 5);
  assert.equal(c2[69999], 5);

  const karisik = new Uint8Array(1000);
  for (let i = 0; i < karisik.length; i++) karisik[i] = (i * 3 + 1) % 8;
  const r3 = P.izgaraKodla(karisik);
  const c3 = P.izgaraCoz(r3, karisik.length);
  assert.ok(c3 instanceof Uint8Array);
  assert.deepEqual(Array.from(c3), Array.from(karisik));

  const kesik = r3.slice(0, r3.length - 1);
  assert.equal(P.izgaraCoz(kesik, karisik.length), null);

  assert.equal(P.izgaraCoz(r3, karisik.length + 1), null);
});

sina('E1 kaynak metinlerde yorum disinda Math.random yok', () => {
  const dosyalar = [
    path.join(KOK, 'www', 'cekirdek', 'hayalet.js'),
    path.join(KOK, 'sunucu', 'oda.js'),
  ];
  for (const d of dosyalar) {
    const metin = fs.readFileSync(d, 'utf8');
    const satirlar = metin.split('\n');
    for (let i = 0; i < satirlar.length; i++) {
      const s = satirlar[i];
      const idx = s.indexOf('Math.random(');
      if (idx === -1) continue;
      const once = s.slice(0, idx);
      const yorum = once.indexOf('//') !== -1;
      assert.ok(yorum, d + ' satir ' + (i + 1) + ' yorum disinda Math.random');
    }
  }
});

// ---------------- bölüm B ----------------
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

sina('B1 H.SABIT oyunla ayni', () => {
  assert.equal(H.SABIT.HUC, 20);
  assert.equal(H.SABIT.MENZIL, 50);
  assert.equal(H.SABIT.SONSUZ, 65535);
  assert.equal(H.SABIT.SUZUL_BEKLE, 1.5);
  assert.equal(H.SABIT.SUZUL_HIZ, 70 * SBT.hizOran); // HIZ1
  assert.ok(/const HYOL_HUC = 20;/.test(OYUN));
  assert.ok(/const HYOL_MENZIL = 50;/.test(OYUN));
  assert.ok(/const HYOL_SONSUZ = 65535;/.test(OYUN));
  assert.ok(/const SUZUL_BEKLE = 1\.5;/.test(OYUN));
  assert.ok(/const SUZUL_HIZ = 70 \* HIZ_ORAN;/.test(OYUN));
});

sina('B2 bos izgarada gorus true duvar arkasina false', () => {
  const bos = b_izgara([]);
  const Yb = H.yolOlustur(bos, 1600, 1200);
  assert.equal(H.gorus(Yb, 100, 100, 1500, 1100), true);
  const dolu = b_izgara([{ x0: 780, y0: 300, x1: 820, y1: 900 }]);
  const Yd = H.yolOlustur(dolu, 1600, 1200);
  assert.equal(H.gorus(Yd, 400, 600, 1200, 600), false);
});

sina('B3 alan hedef 0 duvar obur yani uzak', () => {
  const iz = b_izgara([{ x0: 780, y0: 300, x1: 820, y1: 900 }]);
  const Y = H.yolOlustur(iz, 1600, 1200);
  const tx = 400, ty = 600;
  const alan = H.alan(Y, tx, ty, 20);
  const hx = Math.floor(tx / 20), hy = Math.floor(ty / 20);
  assert.equal(alan[hy * Y.nx + hx], 0);
  const ox = Math.floor(860 / 20), oy = Math.floor(600 / 20); // duvarın hemen arkası
  const deger = alan[oy * Y.nx + ox];
  assert.ok(deger !== 65535);
  const duvarsiz = H.alan(H.yolOlustur(b_izgara([]), 1600, 1200), tx, ty, 20)[oy * Y.nx + ox];
  assert.ok(deger > duvarsiz + 5, deger + ' <= ' + duvarsiz + ' + 5'); // duvar dolanılır: yol belirgin biçimde uzar
});

sina('B4 hareket duvari dolanir suzulmez', () => {
  const iz = b_izgara([{ x0: 780, y0: 300, x1: 820, y1: 900 }]);
  const Y = H.yolOlustur(iz, 1600, 1200);
  const g = { x: 600, y: 600, r: 22 };
  const adim = 1 / 30;
  let suzuldu = false;
  for (let i = 0; i < 600; i++) {
    H.hareket(Y, g, 1000, 600, true, 100, adim, 20);
    if (H.dolu(iz, g.x, g.y)) { suzuldu = true; break; }
  }
  assert.equal(suzuldu, false);
  assert.ok(Math.hypot(g.x - 1000, g.y - 600) < 40);
});

sina('B5 suzulme kapali kutudan cikar', () => {
  const k = 40;
  const iz = b_izgara([
    { x0: 500, y0: 500, x1: 700, y1: 500 + k },
    { x0: 500, y0: 700 - k, x1: 700, y1: 700 },
    { x0: 500, y0: 500, x1: 500 + k, y1: 700 },
    { x0: 700 - k, y0: 500, x1: 700, y1: 700 }
  ]);
  const Y = H.yolOlustur(iz, 1600, 1200);
  const g = { x: 600, y: 600, r: 22 };
  const adim = 1 / 30;
  for (let i = 0; i < 300; i++) {
    H.hareket(Y, g, 1000, 600, true, 100, adim, 10);
  }
  assert.ok(Math.hypot(g.x - 1000, g.y - 600) < 60);
});

sina('B6 bosYer duvar ortasindan yakin bos yer', () => {
  const iz = b_izgara([{ x0: 780, y0: 300, x1: 820, y1: 900 }]);
  const Y = H.yolOlustur(iz, 1600, 1200);
  const rng = R.olustur(42);
  const p = H.bosYer(Y, 800, 600, 22, rng);
  assert.equal(H.dolu(iz, p.x, p.y), false);
  assert.ok(Math.hypot(p.x - 800, p.y - 600) < 480);
  const q = H.bosYer(Y, 200, 200, 22, rng);
  assert.equal(q.x, 200);
  assert.equal(q.y, 200);
});

sina('B7 bos izgarada hareket hiz ile orantili', () => {
  const iz = b_izgara([]);
  const Y = H.yolOlustur(iz, 1600, 1200);
  const g = { x: 200, y: 600, r: 22 };
  H.hareket(Y, g, 1500, 600, true, 100, 1, 1);
  const mesafe = Math.hypot(g.x - 200, g.y - 600);
  assert.ok(Math.abs(mesafe - 100) <= 100 * 0.05);
});

// ---------------- bölüm C ----------------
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

sina('C1 oyunla sayi eslesmesi', () => {
  const HYOL_HUC = c_sayi(OYUN, /const HYOL_HUC = (\d+);/);
  const HYOL_MENZIL = c_sayi(OYUN, /const HYOL_MENZIL = (\d+);/);
  const HYOL_SONSUZ = c_sayi(OYUN, /const HYOL_SONSUZ = (\d+);/);
  const SUZUL_BEKLE = c_sayi(OYUN, /const SUZUL_BEKLE = ([\d.]+);/);
  const SUZUL_HIZ = c_sayi(OYUN, /const SUZUL_HIZ = (\d+) \* HIZ_ORAN;/);
  const HAYALET_DOGUM_UZAKLIK = c_sayi(OYUN, /const HAYALET_DOGUM_UZAKLIK = (\d+);/);
  const hizTavan = c_sayi(OYUN, /hayaletHizTavan:\s*(\d+) \* HIZ_ORAN,/);
  const tierIfade = /const tier = 1 \+ Math\.floor\(game\.level \/ (\d+)\);/;
  const tierBol = c_sayi(OYUN, tierIfade);
  const hizIfade = /Math\.min\(DENGE\.hayaletHizTavan, \((\d+) \+ game\.level \* (\d+)\) \* HIZ_ORAN\)/;
  const hizM = OYUN.match(hizIfade);
  assert.ok(hizM, 'hiz ifadesi yok');
  const hizTaban = Number(hizM[1]);
  const hizCarpan = Number(hizM[2]);
  const aralikIfade = /: Math\.max\(([\d.]+), ([\d.]+) - game\.level \* ([\d.]+)\)/; // klasik harita kolu (":"den sonraki; yolculuk kolu ayrı sayılar)
  const arM = OYUN.match(aralikIfade);
  assert.ok(arM, 'dogum araligi ifadesi yok');
  const arMin = Number(arM[1]);
  const arTaban = Number(arM[2]);
  const arCarpan = Number(arM[3]);
  const fazlaIfade = /: Math\.min\((\d+), (\d+) \+ game\.level \* (\d+)\)/;
  const fzM = OYUN.match(fazlaIfade);
  assert.ok(fzM, 'hayalet en fazla ifadesi yok');
  const fzMax = Number(fzM[1]);
  const fzTaban = Number(fzM[2]);
  const fzCarpan = Number(fzM[3]);
  const margin = c_sayi(OYUN, /const margin = (\d+);/);

  assert.equal(HYOL_HUC, 20);
  assert.equal(HYOL_MENZIL, 50);
  assert.equal(HYOL_SONSUZ, 65535);
  assert.equal(SUZUL_BEKLE, 1.5);
  assert.equal(SUZUL_HIZ, 70);
  assert.equal(HAYALET_DOGUM_UZAKLIK, 320);
  assert.equal(hizTavan, 130);
  assert.equal(tierBol, 3);
  assert.equal(hizTaban, 50);
  assert.equal(hizCarpan, 6);
  assert.equal(arMin, 0.25);
  assert.equal(arTaban, 0.8);
  assert.equal(arCarpan, 0.06);
  assert.equal(fzMax, 40);
  assert.equal(fzTaban, 12);
  assert.equal(fzCarpan, 4);
  assert.equal(margin, 60);

  const { d, id } = kur();
  d.s.aticiPay = 0; d.s.erkenAticiPay = 0; // SRV10: atıcı sayıları srv10'da sınanır
  for (let L = 1; L <= 20; L++) {
    D.oyunAyarla(d, L, 3);
    const beklenenAralik = Math.max(arMin, arTaban - arCarpan * L);
    assert.ok(Math.abs(d.dogumAralik - beklenenAralik) < 1e-9, 'aralik L=' + L);
    assert.equal(d.hayaletEnFazla, Math.min(fzMax, fzTaban + fzCarpan * L), 'fazla L=' + L);
    assert.equal(d.hayaletCan, 1 + Math.floor(L / tierBol), 'can L=' + L);
    d.hayaletler.length = 0;
    d.dogumAralik = 0;
    D.adim(d, { [id]: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30);
    assert.equal(d.hayaletler.length, 1, 'dogum L=' + L);
    const h = d.hayaletler[0];
    const hizMin = Math.min(hizTavan, hizTaban + hizCarpan * L) * SBT.hizOran; // HIZ1
    assert.ok(h.hiz >= hizMin - 1e-9 && h.hiz < hizMin + 20 * SBT.hizOran, 'hiz L=' + L + ' ' + h.hiz);
    assert.equal(h.hp, d.hayaletCan, 'hp L=' + L);
    assert.equal(h.maxHp, d.hayaletCan, 'maxHp L=' + L);
    assert.equal(h.r, 22, 'r L=' + L);
  }
});

sina('C2 dogum', () => {
  const { d, id } = kur();
  D.adim(d, { [id]: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30);
  assert.equal(d.hayaletler.length, 1);
  const h = d.hayaletler[0];
  const p = D.oyuncuBul(d, id);
  const dx = h.x - p.x;
  const dy = h.y - p.y;
  const uzaklik = Math.sqrt(dx * dx + dy * dy);
  assert.ok(uzaklik >= 320, 'uzaklik ' + uzaklik);
  const kenar = (v, hedef) => Math.abs(v - hedef) <= 4; // doğduğu adımda bir adım (≤ 2,5 px) yürümüş olur
  const xKenar = kenar(h.x, 60) || kenar(h.x, 1540);
  const yKenar = kenar(h.y, 60) || kenar(h.y, 1140);
  assert.ok(xKenar || yKenar, 'kenar degil ' + h.x + ',' + h.y);

  const k2 = kur();
  D.oyuncuAyar(k2.d, k2.id, 0, 8);
  ilerlet(k2.d, k2.id, 30, null);
  assert.ok(k2.d.hayaletler.length <= k2.d.hayaletEnFazla, 'fazla asildi');
  assert.ok(k2.d.hayaletler.length >= 10, 'az hayalet ' + k2.d.hayaletler.length);
});

sina('C3 dogum kapali', () => {
  const { d, id } = kur();
  D.oyunAyarla(d, 1, 2);
  ilerlet(d, id, 5, null);
  assert.equal(d.hayaletler.length, 0);

  const k2 = kur();
  D.adim(k2.d, { [k2.id]: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30);
  assert.equal(k2.d.hayaletler.length, 1);
  D.oyunAyarla(k2.d, 1, 0);
  D.adim(k2.d, { [k2.id]: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30);
  assert.equal(k2.d.hayaletler.length, 0);
});

sina('C4 kovalama', () => {
  const { d, id } = kur();
  D.oyunAyarla(d, 1, 2);
  d.hayaletler.push({ id: 9001, x: 400, y: 600, r: 22, hp: 1, maxHp: 1, hiz: 80, gezAci: 0, gezBitis: 0 });
  ilerlet(d, id, 2, null);
  const h = d.hayaletler[0];
  assert.ok(h, 'hayalet yok');
  const p = D.oyuncuBul(d, id);
  const dx = h.x - p.x;
  const dy = h.y - p.y;
  const uzaklik = Math.sqrt(dx * dx + dy * dy);
  assert.ok(Math.abs(uzaklik - 240) <= 12, 'uzaklik ' + uzaklik); // 400 px'ten 2 sn × 80 px/sn = 160 px yaklaşır → 240 kalır

  const k2 = kur();
  D.oyunAyarla(k2.d, 1, 2);
  D.oyuncuAyar(k2.d, k2.id, 0, 4);
  k2.d.hayaletler.push({ id: 9001, x: 400, y: 600, r: 22, hp: 1, maxHp: 1, hiz: 80, gezAci: 0, gezBitis: 0 });
  ilerlet(k2.d, k2.id, 2, null);
  const h2 = k2.d.hayaletler[0];
  assert.ok(h2, 'hayalet yok 2');
  const p2 = D.oyuncuBul(k2.d, k2.id);
  const dx2 = h2.x - p2.x;
  const dy2 = h2.y - p2.y;
  const uzaklik2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
  assert.ok(h2.gezBitis > 0, 'gorunmez oyuncuda gezinmeye gecmedi'); // hedef yok: rastgele yöne dolaşır (kovalamaz)
  assert.ok(Math.abs(h2.y - 600) > 1 || uzaklik2 > 400, 'gorunmez oyuncuya dumduz yurudu ' + uzaklik2);
});

sina('C5 temas', () => {
  const { d, id } = kur();
  D.oyunAyarla(d, 1, 2);
  d.hayaletler.push({ id: 9001, x: 810, y: 600, r: 22, hp: 1, maxHp: 1, hiz: 0, gezAci: 0, gezBitis: 0 });
  D.adim(d, { [id]: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30);
  const olaylar = d.olaylar.slice();
  const temas = olaylar.filter((o) => o.tur === 2);
  assert.equal(temas.length, 1, 'temas yok');
  assert.equal(temas[0].a, id);
  assert.equal(temas[0].b, 9001);
  const p = D.oyuncuBul(d, id);
  assert.ok(Math.abs(p.dokunulmaz - 1.2) < 1e-9, 'dokunulmaz ' + p.dokunulmaz);

  const topla = [];
  ilerlet(d, id, 1.0, topla);
  assert.equal(topla.filter((o) => o.tur === 2).length, 0, 'erken ikinci temas');

  const topla2 = [];
  ilerlet(d, id, 0.3, topla2);
  assert.ok(topla2.filter((o) => o.tur === 2).length >= 1, 'gec ikinci temas yok');

  for (const bayrak of [1, 4, 8]) {
    const k = kur();
    D.oyunAyarla(k.d, 1, 2);
    D.oyuncuAyar(k.d, k.id, 0, bayrak);
    k.d.hayaletler.push({ id: 9001, x: 810, y: 600, r: 22, hp: 1, maxHp: 1, hiz: 0, gezAci: 0, gezBitis: 0 });
    const t = [];
    ilerlet(k.d, k.id, 1, t);
    assert.equal(t.filter((o) => o.tur === 2).length, 0, 'bayrak ' + bayrak);
  }
});

sina('C6 mermi vurur', () => {
  const { d, id } = kur();
  D.oyunAyarla(d, 1, 2);
  D.oyuncuAyar(d, id, 0, 4);
  d.hayaletler.push({ id: 9001, x: 1000, y: 600, r: 22, hp: 1, maxHp: 1, hiz: 0, gezAci: 0, gezBitis: 0 });
  const ok = D.mermiEkle(d, id, { dx: 1, dy: 0, aci: 0, hiz: 480, omur: 1.5, hasar: 1 });
  assert.equal(ok, true);
  const topla = [];
  ilerlet(d, id, 1.5, topla);
  const olum = topla.filter((o) => o.tur === 1);
  assert.equal(olum.length, 1, 'olum yok');
  assert.equal(olum[0].a, 9001);
  assert.equal(olum[0].b, id);
  const vurus = (200 - 28) / 480;
  const gecen = olum[0].tick / 30;
  assert.ok(Math.abs(gecen - vurus) <= 0.1, 'vurus zamani ' + gecen);
  assert.equal(d.hayaletler.length, 0);
  assert.equal(d.mermiler.length, 0);

  const k2 = kur();
  D.oyunAyarla(k2.d, 1, 2);
  D.oyuncuAyar(k2.d, k2.id, 0, 4);
  k2.d.hayaletler.push({ id: 9001, x: 1000, y: 600, r: 22, hp: 3, maxHp: 3, hiz: 0, gezAci: 0, gezBitis: 0 });
  D.mermiEkle(k2.d, k2.id, { dx: 1, dy: 0, aci: 0, hiz: 480, omur: 1.5, hasar: 1 });
  const t2 = [];
  ilerlet(k2.d, k2.id, 1.5, t2);
  const vuruldu = t2.filter((o) => o.tur === 5);
  assert.equal(vuruldu.length, 1, 'vuruldu yok');
  assert.equal(vuruldu[0].a, 9001);
  assert.equal(vuruldu[0].b, k2.id);
  assert.equal(k2.d.hayaletler[0].hp, 2);
});

sina('C7 mermi duvari', () => {
  const veri = new Uint8Array(400 * 300);
  for (let y = 0; y < 300; y++) {
    for (let x = 220; x < 230; x++) {
      veri[y * 400 + x] = 5;
    }
  }
  const { d, id } = kur(veri);
  D.oyunAyarla(d, 1, 2);
  D.oyuncuAyar(d, id, 0, 4);
  d.hayaletler.push({ id: 9001, x: 1000, y: 600, r: 22, hp: 1, maxHp: 1, hiz: 0, gezAci: 0, gezBitis: 0 });
  D.mermiEkle(d, id, { dx: 1, dy: 0, aci: 0, hiz: 480, omur: 1.5, hasar: 1 });
  const t = [];
  ilerlet(d, id, 2, t);
  assert.equal(t.filter((o) => o.tur === 1).length, 0, 'duvar gecildi');
  assert.equal(d.mermiler.length, 0, 'mermi silinmedi');

  const veri2 = new Uint8Array(400 * 300);
  for (let y = 0; y < 300; y++) {
    for (let x = 220; x < 230; x++) {
      veri2[y * 400 + x] = 1;
    }
  }
  const k2 = kur(veri2);
  D.oyunAyarla(k2.d, 1, 2);
  D.oyuncuAyar(k2.d, k2.id, 0, 4);
  k2.d.hayaletler.push({ id: 9001, x: 1000, y: 600, r: 22, hp: 1, maxHp: 1, hiz: 0, gezAci: 0, gezBitis: 0 });
  D.mermiEkle(k2.d, k2.id, { dx: 1, dy: 0, aci: 0, hiz: 480, omur: 1.5, hasar: 1 });
  const t2 = [];
  ilerlet(k2.d, k2.id, 2, t2);
  assert.equal(t2.filter((o) => o.tur === 1).length, 1, 'gecmedi');
});

sina('C8 omur', () => {
  const { d, id } = kur();
  D.oyunAyarla(d, 1, 2);
  D.oyuncuAyar(d, id, 0, 4);
  d.hayaletler.push({ id: 9001, x: 1100, y: 600, r: 22, hp: 1, maxHp: 1, hiz: 0, gezAci: 0, gezBitis: 0 });
  D.mermiEkle(d, id, { dx: 1, dy: 0, aci: 0, hiz: 480, omur: 0.2, hasar: 1 });
  const t = [];
  ilerlet(d, id, 1, t);
  assert.equal(t.filter((o) => o.tur === 1).length, 0, 'omur yetmedi ama vurdu');
});

sina('C9 hiz siniri', () => {
  const { d, id } = kur();
  D.oyunAyarla(d, 1, 2);
  D.oyuncuAyar(d, id, 0, 4);
  let sayac = 0;
  for (let i = 0; i < 60; i++) {
    if (D.mermiEkle(d, id, { dx: 1, dy: 0, aci: 0, hiz: 480, omur: 1.5, hasar: 1 })) sayac++;
  }
  assert.equal(sayac, 48, 'ilk kova ' + sayac);
  ilerlet(d, id, 1, null);
  let sayac2 = 0;
  let son = true;
  for (let i = 0; i < 41; i++) {
    const r = D.mermiEkle(d, id, { dx: 1, dy: 0, aci: 0, hiz: 480, omur: 1.5, hasar: 1 });
    if (r) sayac2++;
    if (i === 40) son = r;
  }
  assert.equal(sayac2, 40, 'ikinci kova ' + sayac2);
  assert.equal(son, false, '41. true');
});

sina('C10 hayaletHasar', () => {
  const { d, id } = kur();
  D.oyunAyarla(d, 1, 2);
  d.hayaletler.push({ id: 9001, x: 1000, y: 600, r: 22, hp: 3, maxHp: 3, hiz: 0, gezAci: 0, gezBitis: 0 });
  d.olaylar.length = 0;
  assert.equal(D.hayaletHasar(d, id, 9001, 1.5), true);
  assert.equal(d.hayaletler[0].hp, 1.5);
  assert.equal(d.olaylar.filter((o) => o.tur === 1).length, 0);
  assert.equal(D.hayaletHasar(d, id, 9001, 1.5), true);
  assert.equal(d.olaylar.filter((o) => o.tur === 1).length, 1);
  assert.equal(d.hayaletler.length, 0);
  assert.equal(D.hayaletHasar(d, id, 12345, 1), false);
  d.oyun = false;
  assert.equal(D.hayaletHasar(d, id, 9001, 1), false);
});

sina('C11 oyunAyarla', () => {
  const { d, id } = kur();
  d.hayaletler.push({ id: 9001, x: 1000, y: 600, r: 22, hp: 1, maxHp: 1, hiz: 0, gezAci: 0, gezBitis: 0 });
  D.mermiEkle(d, id, { dx: 1, dy: 0, aci: 0, hiz: 480, omur: 1.5, hasar: 1 });
  assert.equal(D.oyunAyarla(d, 3, 3), true);
  assert.equal(d.hayaletCan, 2);
  assert.equal(d.hayaletler.length, 0);
  assert.equal(d.mermiler.length, 0);
  assert.equal(D.oyunAyarla(d, 3, 3), false);
  D.oyunAyarla(d, 0, 3);
  assert.equal(d.s.bolum, 1);
  D.oyunAyarla(d, 999, 3);
  assert.equal(d.s.bolum, 200);
});

sina('C12 varliklar', () => {
  const { d, id } = kur();
  D.oyunAyarla(d, 1, 2);
  D.oyuncuAyar(d, id, 0, 4);
  d.hayaletler.push({ id: 9001, x: 1000, y: 600, r: 22, hp: 2.5, maxHp: 3, hiz: 0, gezAci: 0, gezBitis: 0 });
  D.mermiEkle(d, id, { dx: 1, dy: 0, aci: 0, hiz: 480, omur: 1.5, hasar: 1 });
  const v = D.varliklar(d);
  assert.equal(v.filter((x) => x.tur === 3).length, 0, 'tur 3 var');
  const h = v.filter((x) => x.tur === 2);
  assert.equal(h.length, 1);
  assert.equal(h[0].kimlik, 9001);
  assert.equal(h[0].can, Math.ceil(2.5));
});

sina('C13 belirlenimlilik', () => {
  function calistir(tohum) {
    const d = D.olustur({ tohum });
    d.oyun = true;
    const id = D.oyuncuEkle(d);
    D.haritaAyarla(d, 1600, 1200, 4, new Uint8Array(400 * 300));
    D.oyuncuIsinla(d, id, 800, 600);
    D.oyunAyarla(d, 1, 3);
    for (let i = 0; i < 600; i++) {
      D.adim(d, { [id]: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30);
    }
    return D.ozet(d);
  }
  const a = calistir(7);
  const b = calistir(7);
  const c = calistir(8);
  assert.equal(a, b);
  assert.notEqual(a, c);
});

// ---------------- bölüm D ----------------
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

sina('D1 katil sonrasi HOSGELDIN kip 2 ve OYUN_DURUM bolum 1 bayrak 0', () => {
  const { oda, kutu } = d_odaKur(2);
  const id = d_katil(oda, 11, 2);
  assert.ok(id !== undefined && id !== null);
  const hos = kutu.filter(k => P.tur(k.u8) === P.TUR.HOSGELDIN);
  assert.equal(hos.length, 1);
  assert.equal(P.hosgeldinOku(hos[0].u8).kip, 2);
  const od = kutu.filter(k => P.tur(k.u8) === P.TUR.OYUN_DURUM);
  assert.equal(od.length, 1);
  const durum = P.oyunDurumOku(od[0].u8);
  assert.equal(durum.bolum, 1);
  assert.equal(durum.bayrak, 0);
});

sina('D2 BOLUM 4 3 iki oyuncuya OYUN_DURUM ve dunya bolum 4', () => {
  const { oda, kutu } = d_odaKur(2);
  const id1 = d_katil(oda, 11, 2);
  const id2 = d_katil(oda, 12, 2);
  kutu.length = 0;
  oda.mesaj(id1, P.bolumYaz({ bolum: 4, bayrak: 3 }));
  const od = kutu.filter(k => P.tur(k.u8) === P.TUR.OYUN_DURUM);
  assert.equal(od.length, 2);
  const idler = new Set(od.map(k => k.id));
  assert.ok(idler.has(id1));
  assert.ok(idler.has(id2));
  for (const k of od) {
    const d = P.oyunDurumOku(k.u8);
    assert.equal(d.bolum, 4);
    assert.equal(d.bayrak, 3);
  }
  assert.equal(oda.dunya.s.bolum, 4);
});

sina('D3 harita BOLUM ISINLA sonrasi GORUNTU tur 2 varlik', () => {
  const { oda, kutu, saatIlerle } = d_odaKur(2);
  const id = d_katil(oda, 11, 2);
  d_haritaYukle(oda, id);
  oda.mesaj(id, P.bolumYaz({ bolum: 1, bayrak: 3 }));
  oda.mesaj(id, P.isinlaYaz({ sira: 1, x: 800, y: 600 }));
  kutu.length = 0;
  for (let i = 0; i < 60; i++) {
    saatIlerle(34);
    oda.ilerle();
  }
  const gor = kutu.filter(k => P.tur(k.u8) === P.TUR.GORUNTU);
  assert.ok(gor.length > 0);
  let bulundu = false;
  for (const k of gor) {
    const g = P.goruntuOku(k.u8);
    if (g.varliklar.some(v => v.tur === 2)) { bulundu = true; break; }
  }
  assert.ok(bulundu);
});

sina('D4 ATES ile olum iki oyuncuya OLAY tur 1 ve tekrar yok sayilir', () => {
  const { oda, kutu, saatIlerle } = d_odaKur(2);
  const id1 = d_katil(oda, 11, 2);
  const id2 = d_katil(oda, 12, 2);
  d_haritaYukle(oda, id1);
  oda.mesaj(id1, P.bolumYaz({ bolum: 1, bayrak: 2 }));
  oda.mesaj(id1, P.isinlaYaz({ sira: 1, x: 800, y: 600 }));
  D.oyuncuAyar(oda.dunya, id1, 0, 4);
  const oy = D.oyuncuBul(oda.dunya, id1);
  oda.dunya.hayaletler.push({ id: 9001, x: oy.x + 150, y: oy.y, r: 22, hp: 1, maxHp: 1, hiz: 0, gezAci: 0, gezBitis: 0 });
  kutu.length = 0;
  oda.mesaj(id1, P.atesYaz([{ sira: 1, dx: 0, dy: 0, aci: 0, hiz: 480, omur: 1.5, hasar: 1 }]));
  for (let i = 0; i < 30; i++) {
    saatIlerle(34);
    oda.ilerle();
  }
  const olaylar = d_olaylar(kutu).filter(o => o.tur === 1);
  const idler = new Set(olaylar.map(o => o.id));
  assert.ok(idler.has(id1));
  assert.ok(idler.has(id2));
  assert.equal(oda.istatistik.ates, 1);
  oda.mesaj(id1, P.atesYaz([{ sira: 1, dx: 0, dy: 0, aci: 0, hiz: 480, omur: 1.5, hasar: 1 }]));
  assert.equal(oda.istatistik.ates, 1);
});

sina('D5 VURUS ile olum ilerle cagirmadan OLAY tur 1', () => {
  const { oda, kutu } = d_odaKur(2);
  const id = d_katil(oda, 11, 2);
  d_haritaYukle(oda, id);
  oda.mesaj(id, P.bolumYaz({ bolum: 1, bayrak: 2 }));
  oda.mesaj(id, P.isinlaYaz({ sira: 1, x: 800, y: 600 }));
  oda.dunya.hayaletler.push({ id: 9001, x: 900, y: 600, r: 22, hp: 2, maxHp: 2, hiz: 0, gezAci: 0, gezBitis: 0 });
  kutu.length = 0;
  oda.mesaj(id, P.vurusYaz([{ kimlik: 9001, hasar: 2 }]));
  const olaylar = d_olaylar(kutu).filter(o => o.tur === 1);
  assert.ok(olaylar.length >= 1);
});

sina('D6 kip 1 odada ATES ve BOLUM yok sayilir', () => {
  const { oda, kutu } = d_odaKur(1);
  const id = d_katil(oda, 11, 1);
  kutu.length = 0;
  oda.mesaj(id, P.atesYaz([{ sira: 1, dx: 0, dy: 0, aci: 0, hiz: 480, omur: 1.5, hasar: 1 }]));
  oda.mesaj(id, P.bolumYaz({ bolum: 4, bayrak: 3 }));
  assert.equal(oda.istatistik.ates, 0);
  assert.equal(oda.istatistik.bolum, 0);
  assert.equal(oda.dunya.oyun, false);
});

console.log(sonuclar.join('\n'));
console.log(`\nSRV8: ${sonuclar.length - basarisiz}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
