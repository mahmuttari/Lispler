// SRV15 (T1): boss protokolü, RLE, maske, boss doğumu/evresi/atışı — tarayıcısız çekirdek sınaması.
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
const sonuclar = []; let basarisiz = 0;
function sina(ad, fn) { try { fn(); sonuclar.push('✓ ' + ad); } catch (e) { basarisiz++; sonuclar.push('✗ ' + ad + ': ' + String(e.message).split('\n')[0]); } }
const S = D.varsayilanSabitler();

function s15_izgara(duvarlar) {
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
  const kimlik = P.izgaraOzet(1600, 1200, 4, veri); // Claude: srv13 yardımcısıyla aynı
  oda.mesaj(id, P.haritaYaz({ kimlik, parca: 0, parcaSayisi: 1, dunyaW: 1600, dunyaH: 1200, hucre: 4, veri: rle }));
  oda.mesaj(id, P.bolumYaz({ bolum: 1, bayrak: 2 })); // Claude: haritalı oyun, doğum kapalı
  return kimlik;
}

function s15_yolculuk() { // Claude: srv13 s13_yolculuk ile aynı kurulum (7200 x 1000, 6 bölge + arena)
  const bolgeler = [];
  for (let z = 1; z <= 6; z++) bolgeler.push({ zx0: (z - 1) * 1000, zx1: z * 1000, dx0: (z - 1) * 1000 + 20, dx1: z * 1000 - 20, kota: 5 });
  bolgeler.push({ zx0: 0, zx1: 7200, dx0: 40, dx1: 7160, kota: 0 });
  const yuvalar = [];
  for (let z = 1; z <= 6; z++) { yuvalar.push({ x: (z - 1) * 1000 + 100, y: 500, r: 20, bolge: z }); yuvalar.push({ x: (z - 1) * 1000 + 900, y: 500, r: 20, bolge: z }); }
  const d = D.olustur({ tohum: 7 });
  d.oyun = true;
  const id = D.oyuncuEkle(d);
  D.haritaAyarla(d, 7200, 1000, 4, new Uint8Array(1800 * 250));
  D.oyuncuIsinla(d, id, 500, 500);
  D.oyunAyarla(d, 1, 6);
  D.yolculukAyarla(d, { kurulum: 1, bolgeler, yuvalar });
  return { d, id };
}
function s15_izgara44(iz) { // Claude: ag-sunucu gibi duvara 44 px'ten yakın hücreye bit 8 (duvar hücresi de)
  const { sutun, satir, veri } = iz, kopya = veri.slice();
  const R = 44 / 4 | 0;
  for (let y = 0; y < satir; y++) for (let x = 0; x < sutun; x++) {
    if (!(kopya[y * sutun + x] & 1)) continue;
    for (let yy = Math.max(0, y - R - 1); yy <= Math.min(satir - 1, y + R + 1); yy++)
      for (let xx = Math.max(0, x - R - 1); xx <= Math.min(sutun - 1, x + R + 1); xx++)
        if ((xx - x) * (xx - x) + (yy - y) * (yy - y) <= (R + 0.5) * (R + 0.5)) veri[yy * sutun + xx] |= 8;
  }
  return iz;
}
function s15_boss(bolum, bayrak, secim, insan, veri) {
  const k = kur(veri);
  D.oyunAyarla(k.d, bolum, 2);
  ilerlet(k.d, k.id, 1 / 30);
  const ok = D.bossDog(k.d, bayrak, secim, insan);
  const g = D.bossBul(k.d);
  return { d: k.d, id: k.id, g, ok };
}
function s15_p(d, id) {
  return d.oyuncular.find(p => p.id === id);
}
function s15_can(d, id, can) {
  D.canAyarla(d, id, can, can, 5);
}
function s15_ilerlet(d, id, sn) {
  const olay = [];
  ilerlet(d, id, sn, olay);
  return olay;
}

// 1. Protokol sabitleri
sina('1 protokol sabitleri', () => {
  assert.equal(P.SURUM, 8);
  assert.equal(P.TUR.BOSS_DOG, 27);
  assert.equal(P.TUR.BOSS_DURUM, 28);
  assert.equal(P.TUR.CAN, 29);
  assert.equal(P.TUR.BSALDIRI, 30);
  assert.equal(P.OLAY.KANCA, 8);
  assert.equal(P.AYAR_BAYRAK.KENIT, 32);
  assert.equal(P.HUCRE.BOSS, 8);
  assert.equal(P.HAYALET_BAYRAK.KUCUK, 128);
});

// 2. RLE
sina('2 RLE kodla/coz ayni', () => {
  const rng = R.olustur ? R.olustur(123) : null;
  const dizi = [];
  if (rng) {
    for (let i = 0; i < 400 * 300; i++) dizi.push(rng.tam(32));
  } else {
    let x = 12345;
    for (let i = 0; i < 400 * 300; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; dizi.push(x & 31); }
  }
  const v = Uint8Array.from(dizi);
  const k = P.izgaraKodla(v);
  const c = P.izgaraCoz(k, v.length);
  assert.ok(c);
  assert.equal(c.length, v.length);
  for (let i = 0; i < v.length; i++) assert.equal(c[i], v[i]);
});
sina('2 RLE tek deger 600000', () => {
  const v = new Uint8Array(600000); v.fill(7);
  const c = P.izgaraCoz(P.izgaraKodla(v), 600000);
  assert.ok(c); assert.equal(c.length, 600000); assert.equal(c[0], 7); assert.equal(c[599999], 7);
});
sina('2 RLE 1 hucre', () => {
  const v = Uint8Array.from([3]);
  const c = P.izgaraCoz(P.izgaraKodla(v), 1);
  assert.ok(c); assert.equal(c[0], 3);
});
sina('2 RLE kosu uzunluklari 8/9/1024/1025', () => {
  for (const n of [8, 9, 1024, 1025]) {
    const v = new Uint8Array(n); v.fill(5);
    const c = P.izgaraCoz(P.izgaraKodla(v), n);
    assert.ok(c, 'n=' + n); assert.equal(c.length, n);
    for (let i = 0; i < n; i++) assert.equal(c[i], 5);
  }
});
sina('2 RLE kesik/fazla/0/600001 null', () => {
  const v = new Uint8Array(100); v.fill(1);
  const k = P.izgaraKodla(v);
  assert.equal(P.izgaraCoz(k.slice(0, k.length - 1), 100), null);
  assert.equal(P.izgaraCoz(k, 99), null);
  assert.equal(P.izgaraCoz(k, 0), null);
  assert.equal(P.izgaraCoz(k, 600001), null);
});
sina('2 RLE deger 8 ile 0 ayri kosu', () => {
  const v = Uint8Array.from([8, 8, 0, 0]);
  const k = P.izgaraKodla(v);
  const c = P.izgaraCoz(k, 4);
  assert.ok(c); assert.equal(c[0], 8); assert.equal(c[1], 8); assert.equal(c[2], 0); assert.equal(c[3], 0);
});

// 3. BOSS_DOG / BOSS_DURUM
sina('3 BOSS_DOG yaz/oku', () => {
  const u8 = P.bossDogYaz({ bolum: 7, bayrak: 1, secim: 0x31, insan: 4 });
  assert.equal(u8.length, 5);
  assert.equal(u8[0], 27);
  const o = P.bossDogOku(u8);
  assert.equal(o.bolum, 7); assert.equal(o.bayrak, 1); assert.equal(o.secim, 0x31); assert.equal(o.insan, 4);
  assert.equal(P.bossDogOku(new Uint8Array(4)), null);
  assert.equal(P.bossDogOku(Uint8Array.from([28, 1, 0, 0, 1])), null);
});
sina('3 BOSS_DOG insan 9 -> 6', () => {
  const u8 = P.bossDogYaz({ bolum: 1, bayrak: 0, secim: 0, insan: 9 });
  assert.equal(P.bossDogOku(u8).insan, 6);
});
sina('3 BOSS_DURUM yaz/oku', () => {
  const u8 = P.bossDurumYaz({ kimlik: 42, can: 100, maxCan: 200, bayrak: 1, kalkan: 60, canli: 7 });
  assert.equal(u8.length, 11);
  assert.equal(u8[0], 28);
  const o = P.bossDurumOku(u8);
  assert.equal(o.kimlik, 42); assert.equal(o.can, 100); assert.equal(o.maxCan, 200);
  assert.equal(o.bayrak, 1); assert.equal(o.kalkan, 60); assert.equal(o.canli, 7);
  assert.equal(P.bossDurumOku(new Uint8Array(10)), null);
});

// 4. hayalet.js maskesi
sina('4 dolu maske', () => {
  const iz = D.izgaraOlustur(1600, 1200, 4, new Uint8Array(400 * 300));
  iz.veri[10 * iz.sutun + 10] = 1;
  iz.veri[20 * iz.sutun + 20] = 8;
  assert.equal(H.dolu(iz, 10 * 4 + 2, 10 * 4 + 2), true);
  assert.equal(H.dolu(iz, 10 * 4 + 2, 10 * 4 + 2, 8), false);
  assert.equal(H.dolu(iz, 20 * 4 + 2, 20 * 4 + 2, 8), true);
  assert.equal(H.dolu(iz, 20 * 4 + 2, 20 * 4 + 2), false);
});
sina('4 yolOlustur maske', () => {
  const iz = D.izgaraOlustur(1600, 1200, 4, new Uint8Array(400 * 300));
  const Y = H.yolOlustur(iz, 1600, 1200, 8);
  assert.equal(Y.maske, 8);
  const Y2 = H.yolOlustur(iz, 1600, 1200);
  assert.equal(Y2.maske, 1);
});

// 5. bossCanHesapla
sina('5 bossCanHesapla', () => {
  assert.equal(D.bossCanHesapla(S, 1, 1), 55);
  assert.equal(D.bossCanHesapla(S, 3, 1), 178);
  assert.equal(D.bossCanHesapla(S, 5, 1), 300);
  assert.equal(D.bossCanHesapla(S, 10, 1), 850);
  assert.equal(D.bossCanHesapla(S, 15, 1), 1225);
  assert.equal(D.bossCanHesapla(S, 30, 1), 2030);
  assert.equal(D.bossCanHesapla(S, 32, 1), 2080);
  assert.equal(D.bossCanHesapla(S, 1, 2), 96);
});

// 6. Klasik dogum
sina('6 klasik dogum', () => {
  const { d, id, g, ok } = s15_boss(1, 0, 0, 1);
  assert.equal(ok, true);
  assert.ok(g);
  assert.equal(g.isBoss, true);
  assert.equal(g.r, 44);
  const p = s15_p(d, id);
  const dx = g.x - p.x, dy = g.y - p.y;
  assert.ok(Math.sqrt(dx * dx + dy * dy) >= 380 - 1e-6);
  assert.equal(D.izgaraDolu(d.izgara, g.x, g.y, 8), false);
  assert.equal(D.bossDog(d, 0, 0, 1), false);
  assert.equal(g.hiz, Math.min(150 * SBT.hizOran, 38 * SBT.hizOran + 5 * SBT.hizOran * 1));
  assert.ok(g.bs);
});
sina('6 hiz bolum 30', () => {
  const { g } = s15_boss(30, 0, 0, 1);
  assert.equal(g.hiz, 150 * SBT.hizOran);
});

// 7. Yolculuk dogumu
sina('7 yolculuk dogumu', () => {
  const k = s15_yolculuk();
  ilerlet(k.d, k.id, 1 / 30);
  D.bossDog(k.d, 0, 0, 1);
  const g = D.bossBul(k.d);
  assert.ok(g);
  assert.equal(g.bolge, 7);
  const b = k.d.yolc.bolgeler[6];
  assert.ok(Math.abs(g.x - (b.zx1 - 220)) < 30, 'x=' + g.x); // bosYer en yakın boş hücreye kaydırabilir
  assert.ok(Math.abs(g.y - k.d.s.dunyaH / 2) < 30, 'y=' + g.y);
});

// 8. Minyon
sina('8 minyon dogum', () => {
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  ilerlet(d, id, 1.6);
  const minyonlar = d.hayaletler.filter(h => h.minyon);
  assert.equal(minyonlar.length, 5);
  for (const m of minyonlar) {
    assert.equal(m.r, 14);
    assert.equal(m.hp, 1);
    assert.equal(m.hiz, Math.min(165 * SBT.hizOran, 90 * SBT.hizOran + 5 * SBT.hizOran * 1));
    const dx = m.x - g.x, dy = m.y - g.y;
    const uzak = Math.sqrt(dx * dx + dy * dy);
    assert.ok(uzak >= 70 - 1 && uzak <= 120 + 1, 'uzak=' + uzak);
  }
});
sina('8 minyon yolculuk bolum<=3 hiz 55', () => {
  const k = s15_yolculuk();
  ilerlet(k.d, k.id, 1 / 30);
  D.bossDog(k.d, 0, 0, 1);
  ilerlet(k.d, k.id, 1.6);
  const m = k.d.hayaletler.find(h => h.minyon);
  assert.ok(m);
  assert.equal(m.hiz, 55 * SBT.hizOran);
});
sina('8 minyon yenilenme', () => {
  const { d, id } = s15_boss(1, 0, 0, 1);
  ilerlet(d, id, 1.6);
  for (const h of d.hayaletler) if (h.minyon) h.hp = 0;
  ilerlet(d, id, 5.2);
  const minyonlar = d.hayaletler.filter(h => h.minyon && h.hp > 0);
  assert.equal(minyonlar.length, 5);
});

// 9. 44 px yol alani
sina('9 boss 60px gecitten gecemez', () => { // Claude: yol planı sınanır (takılınca süzülme bütün hayaletlerde var)
  const duvarlar = [
    { x0: 700, y0: 0, x1: 760, y1: 560 },
    { x0: 700, y0: 640, x1: 760, y1: 1200 },
  ];
  const iz = s15_izgara44(s15_izgara(duvarlar));
  const k = kur(iz.veri);
  D.oyunAyarla(k.d, 1, 2);
  ilerlet(k.d, k.id, 1 / 30);
  D.bossDog(k.d, 0, 0, 1);
  const g = D.bossBul(k.d);
  assert.ok(H.dolu(k.d.izgara, 730, 600, 8), 'gecit boss icin acik');
  assert.ok(!H.dolu(k.d.izgara, 730, 600, 1), 'gecit siradan hayalet icin kapali');
  g.x = 500; g.y = 600;
  D.oyuncuIsinla(k.d, k.id, 1000, 600);
  ilerlet(k.d, k.id, 4.5);
  assert.ok(g.x < 700, 'boss gecide girdi x=' + g.x);
});
sina('9 boss 100px gecitten gecer', () => {
  const duvarlar = [
    { x0: 700, y0: 0, x1: 760, y1: 550 },
    { x0: 700, y0: 650, x1: 760, y1: 1200 },
  ];
  const iz = s15_izgara44(s15_izgara(duvarlar));
  const k = kur(iz.veri);
  D.oyunAyarla(k.d, 1, 2);
  ilerlet(k.d, k.id, 1 / 30);
  D.bossDog(k.d, 0, 0, 1);
  const g = D.bossBul(k.d);
  g.x = 500; g.y = 600;
  D.oyuncuIsinla(k.d, k.id, 1000, 600);
  ilerlet(k.d, k.id, 10 / SBT.hizOran); // HIZ1
  assert.ok(g.x > 760, 'boss gecemedi x=' + g.x);
});

// 10. Duz atis
sina('10 ilk atis >= 2.0 sn', () => {
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  const p = s15_p(d, id);
  D.oyuncuIsinla(d, id, g.x + 100, g.y);
  const ilk = g.atisSonraki;
  assert.ok(ilk >= d.sure + 2.0 - 1e-6);
});
sina('10 atis araligi', () => {
  const { d, id, g } = s15_boss(5, 0, 0, 1);
  assert.ok(Math.abs(g.atisAralik - Math.max(1.5, 2.6 - 0.08 * 4)) < 1e-6);
});
sina('10 mermi hizi 280 ve tur 1', () => {
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  D.oyuncuIsinla(d, id, g.x + 100, g.y);
  g.atisSonraki = 0;
  D.bossAtis(d, g, s15_p(d, id));
  assert.ok(d.dmermiler.length >= 1);
  const m = d.dmermiler[d.dmermiler.length - 1];
  assert.equal(m.tur, 1);
  assert.equal(m.hiz, 280);
});
sina('10 bolum 8 uc mermi', () => {
  const { d, id, g } = s15_boss(8, 0, 0, 1);
  D.oyuncuIsinla(d, id, g.x + 100, g.y);
  g.atisSonraki = 0;
  const once = d.dmermiler.length;
  D.bossAtis(d, g, s15_p(d, id));
  assert.equal(d.dmermiler.length - once, 3);
});
sina('10 gorus disi atis yok', () => {
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  const p = s15_p(d, id); // Claude: dünya 1600 px; görüşü daraltıp uzağa koy
  g.x = 200; g.y = 600; p.x = 1400; p.y = 600; p.gorusW = 400; p.gorusH = 400;
  g.atisSonraki = 0;
  const once = d.dmermiler.length;
  D.bossAtis(d, g, s15_p(d, id));
  assert.equal(d.dmermiler.length, once);
});

// 11. Tek vurus tavani
sina('11 ATES tavani', () => {
  const { d, g } = s15_boss(1, 0, 0, 1);
  const once = g.hp;
  const h = D.bossHasarSinirla(d, g, 50, true);
  assert.ok(Math.abs(h - g.maxHp * 0.06) < 1e-6);
  assert.ok(once - h > 0);
});
sina('11 VURUS tavani yok', () => {
  const { d, g } = s15_boss(1, 0, 0, 1);
  const h = D.bossHasarSinirla(d, g, 5, false);
  assert.equal(h, 5);
});

// 12. Evre kalkani
sina('12 evre kalkani %66', () => {
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  g.hp = g.maxHp * 0.65;
  D.bossEvreAdim(d, g, 1 / 30);
  assert.equal(g.ev1, true);
  assert.ok(g.kalkan > 0);
  const h = D.bossHasarSinirla(d, g, 10, false);
  assert.ok(Math.abs(h - 10 * 0.2) < 1e-6);
  const minyonlar = d.hayaletler.filter(x => x.minyon);
  assert.equal(minyonlar.length, Math.min(6, 3 + Math.floor(1 / 10)));
});
sina('12 kalkan surerken %33 tetiklenmez', () => {
  const { d, g } = s15_boss(1, 0, 0, 1);
  g.hp = g.maxHp * 0.65;
  D.bossEvreAdim(d, g, 1 / 30);
  g.hp = g.maxHp * 0.32;
  D.bossEvreAdim(d, g, 1 / 30);
  assert.equal(g.ev2, false);
  g.kalkan = 0;
  D.bossEvreAdim(d, g, 1 / 30);
  assert.equal(g.ev2, true);
});
sina('12 ofke', () => {
  const { d, g } = s15_boss(1, 0, 0, 1);
  const h0 = g.hiz, a0 = g.atisAralik;
  g.hp = g.maxHp * 0.2;
  D.bossEvreAdim(d, g, 1 / 30);
  assert.equal(g.ofke, true);
  assert.ok(Math.abs(g.hiz - Math.min(150 * 1.15, h0 * 1.15)) < 1e-6);
  assert.ok(Math.abs(g.atisAralik - Math.max(1.1, a0 * 0.8)) < 1e-6);
});

// 13. Olum
sina('13 olum', () => {
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  g.hp = 0;
  D.bossOlum(d, g);
  assert.equal(d.bossYenildi, true);
  assert.equal(d.bs.length, 0);
  const bd = D.bossDurum(d);
  assert.equal(bd.bayrak & 4, 4);
  assert.equal(D.bossDog(d, 0, 0, 1), false);
});

// 14. Oda
sina('14 oda yanlis bolum BOSS_DOG yok sayilir', () => {
  const k = d_odaKur();
  const id = d_katil(k.oda);
  d_haritaYukle(k.oda, id);
  k.saatIlerle(100); k.oda.ilerle(); // Claude: yol alanları (d.yol, d.yolB) ilk adımda kurulur
  k.oda.mesaj(id, P.bossDogYaz({ bolum: 5, bayrak: 0, secim: 0, insan: 1 }));
  const boss = k.oda.dunya.hayaletler.filter(h => h.isBoss);
  assert.equal(boss.length, 0);
});
sina('14 oda saniyede 3. BOSS_DOG atilir', () => {
  const k = d_odaKur();
  const id = d_katil(k.oda);
  d_haritaYukle(k.oda, id);
  k.saatIlerle(100); k.oda.ilerle(); // Claude: yol alanları (d.yol, d.yolB) ilk adımda kurulur
  k.oda.mesaj(id, P.bossDogYaz({ bolum: 1, bayrak: 0, secim: 0, insan: 1 }));
  k.oda.mesaj(id, P.bossDogYaz({ bolum: 1, bayrak: 0, secim: 0, insan: 1 }));
  k.oda.mesaj(id, P.bossDogYaz({ bolum: 1, bayrak: 0, secim: 0, insan: 1 }));
  const boss = k.oda.dunya.hayaletler.filter(h => h.isBoss);
  assert.equal(boss.length, 1);
});
sina('14 oda BOSS_DURUM boss varken >= 4/sn', () => {
  const k = d_odaKur();
  const id = d_katil(k.oda);
  d_haritaYukle(k.oda, id);
  k.saatIlerle(100); k.oda.ilerle(); // Claude: yol alanları (d.yol, d.yolB) ilk adımda kurulur
  k.oda.mesaj(id, P.bossDogYaz({ bolum: 1, bayrak: 0, secim: 0, insan: 1 }));
  k.kutu.length = 0;
  for (let i = 0; i < 30; i++) { k.saatIlerle(1000 / 30); k.oda.ilerle(); }
  const bd = k.kutu.filter(x => P.tur(x.u8) === P.TUR.BOSS_DURUM);
  assert.ok(bd.length >= 4, 'bd=' + bd.length);
});
sina('14 oda BOSS_DURUM boss yokken ~1/sn', () => {
  const k = d_odaKur();
  const id = d_katil(k.oda);
  d_haritaYukle(k.oda, id);
  k.kutu.length = 0;
  for (let i = 0; i < 30; i++) { k.saatIlerle(1000 / 30); k.oda.ilerle(); }
  const bd = k.kutu.filter(x => P.tur(x.u8) === P.TUR.BOSS_DURUM);
  assert.ok(bd.length >= 1 && bd.length <= 2, 'bd=' + bd.length);
});

// 15. GORUNTU
sina('15 GORUNTU boss bit 0, minyon bit 7', () => {
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  ilerlet(d, id, 1.6);
  const v = D.varliklar(d);
  const bossV = v.find(x => x.kimlik === g.id);
  assert.ok(bossV);
  assert.equal(bossV.bayrak & 1, 1);
  const m = d.hayaletler.find(h => h.minyon);
  const mV = v.find(x => x.kimlik === m.id);
  assert.ok(mV);
  assert.equal(mV.bayrak & 128, 128);
});
sina('15 can 255e kirpili', () => {
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  g.hp = 1000;
  const u8 = P.goruntuYaz({ tick: 1, olcek: 5, varliklar: D.varliklar(d) }); // Claude: kırpma kodlamada
  const bossV = P.goruntuOku(u8).varliklar.find(x => x.kimlik === g.id);
  assert.equal(bossV.can, 255);
});


// ---- T2a (EVREN) ----
sina('16 CAN ve BSALDIRI gidis-donus', () => {
  const c = P.canYaz({ can: 3, maxCan: 5, neden: 2 });
  const co = P.canOku(c);
  assert.equal(co.can, 3); assert.equal(co.maxCan, 5); assert.equal(co.neden, 2);
  assert.equal(P.canOku(new Uint8Array(3)), null);
  const liste = [];
  for (let i = 0; i < 12; i++) liste.push({ k: 1 + (i % 8), id: i + 1, x: 100 + i, y: 200 + i, a: -1.5 + i * 0.2, b: 50 + i, t: -0.5 + i * 0.1, d: 0.8, c: i % 2 });
  const u8 = P.bsaldiriYaz({ olcek: 2, bk: 5, ba: -1.2, liste });
  const ok = P.bsaldiriOku(u8);
  assert.ok(ok);
  assert.equal(ok.bk, 5);
  assert.ok(Math.abs(ok.ba - (-1.2)) < 0.02);
  assert.equal(ok.liste.length, 12);
  for (let i = 0; i < 12; i++) {
    const k0 = ok.liste[i];
    assert.equal(k0.k, liste[i].k);
    assert.equal(k0.id, liste[i].id);
    assert.ok(Math.abs(k0.x - liste[i].x) <= 1);
    assert.ok(Math.abs(k0.y - liste[i].y) <= 1);
    assert.ok(Math.abs(k0.a - liste[i].a) < 0.01);
    assert.ok(Math.abs(k0.t - liste[i].t) < 0.02);
  }
  const fazla = liste.concat([{ k: 1, id: 99, x: 0, y: 0, a: 0, b: 0, t: 0, d: 0, c: 0 }]);
  const u8f = P.bsaldiriYaz({ olcek: 2, bk: 0, ba: 0, liste: fazla });
  assert.equal(P.bsaldiriOku(u8f).liste.length, 12);
  const onuc = new Uint8Array(u8.length + 15);
  onuc.set(u8); onuc[5] = 13;
  assert.equal(P.bsaldiriOku(onuc), null);
});

sina('17 CAN gelmeden temas', () => {
  const { d, id } = s15_boss(1, 0, 0, 1);
  const p = s15_p(d, id);
  p.x = 800; p.y = 600;
  const g = d.hayaletler.find(h => h.isBoss);
  g.x = 800; g.y = 640;
  const olay = s15_ilerlet(d, id, 0.5);
  const o2 = olay.filter(o => o.tur === 2 && o.a === id);
  assert.ok(o2.length >= 1, 'OLAY 2 yok');
  assert.equal(p.canBildi, false);
  assert.equal(p.hp, d.s.oyuncuHp);
});

sina('18 CAN (3,3) sonrasi uc temas -> olum', () => {
  const { d, id } = s15_boss(1, 0, 0, 1);
  const p = s15_p(d, id);
  s15_can(d, id, 3);
  assert.equal(p.hp, 3); assert.equal(p.maxHp, 3);
  const g = d.hayaletler.find(h => h.isBoss);
  g.x = 800; g.y = 640;
  p.x = 800; p.y = 600;
  const olay = [];
  for (let i = 0; i < 3; i++) {
    p.dokunulmaz = 0;
    const o = s15_ilerlet(d, id, 0.2);
    for (const x of o) olay.push(x);
  }
  assert.equal(p.hp, 0);
  assert.equal(p.yikik, false);
  assert.ok(p.olumSayac > 0);
  const o2 = s15_ilerlet(d, id, 0.7);
  for (const x of o2) olay.push(x);
  assert.equal(p.yikik, true);
  assert.ok(olay.some(o => o.tur === 3 && o.a === id), 'OLAY 3 yok');
  const n2 = olay.filter(o => o.tur === 2 && o.a === id).length;
  const o3 = s15_ilerlet(d, id, 0.5);
  assert.equal(o3.filter(o => o.tur === 2 && o.a === id).length, 0);
  assert.equal(olay.filter(o => o.tur === 2 && o.a === id).length, n2);
});

sina('19 pencere icinde CAN(1,3) -> olum iptal', () => {
  const { d, id } = s15_boss(1, 0, 0, 1);
  const p = s15_p(d, id);
  s15_can(d, id, 3);
  const g = d.hayaletler.find(h => h.isBoss);
  g.x = 800; g.y = 640;
  p.x = 800; p.y = 600;
  for (let i = 0; i < 3; i++) { p.dokunulmaz = 0; s15_ilerlet(d, id, 0.2); }
  assert.equal(p.hp, 0);
  assert.ok(p.olumSayac > 0);
  s15_can(d, id, 1);
  assert.equal(p.hp, 1);
  assert.equal(p.olumSayac, 0);
  const olay = s15_ilerlet(d, id, 1.0);
  assert.equal(olay.filter(o => o.tur === 3 && o.a === id).length, 0);
  assert.equal(p.yikik, false);
});

sina('20 CAN 0 -> OLAY 3, CAN > 0 -> OLAY 4', () => {
  const { d, id } = s15_boss(1, 0, 0, 1);
  const p = s15_p(d, id);
  s15_can(d, id, 3);
  const olay = [];
  s15_can(d, id, 0);
  for (const o of d.olaylar) olay.push(o);
  assert.equal(p.yikik, true);
  assert.ok(olay.some(o => o.tur === 3 && o.a === id));
  s15_can(d, id, 2);
  assert.equal(p.yikik, false);
  assert.ok(d.olaylar.some(o => o.tur === 4 && o.a === id));
  const g = d.hayaletler.find(h => h.isBoss);
  g.x = 800; g.y = 640;
  p.x = 800; p.y = 600;
  p.dokunulmaz = 0;
  const o2 = s15_ilerlet(d, id, 0.3);
  assert.ok(o2.some(o => o.tur === 2 && o.a === id), 'yeniden hedef olmadi');
});

sina('21 maxCan 99 -> 20, can kirpilir, oda 11. CAN atilir, AYAR 32 -> kenit', () => {
  const { d, id } = s15_boss(1, 0, 0, 1);
  const p = s15_p(d, id);
  D.canAyarla(d, id, 99, 99, 5);
  assert.equal(p.maxHp, 20);
  assert.equal(p.hp, 20);
  D.canAyarla(d, id, 5, 3, 5);
  assert.equal(p.hp, 3);
  assert.equal(p.maxHp, 3);
  const k = d_odaKur();
  const oid = d_katil(k.oda);
  d_haritaYukle(k.oda, oid);
  k.saatIlerle(100); k.oda.ilerle();
  k.kutu.length = 0;
  for (let i = 0; i < 11; i++) {
    k.oda.mesaj(oid, P.canYaz({ can: 2, maxCan: 3, neden: 1 }));
    k.saatIlerle(10);
  }
  const canlar = k.kutu.filter(x => P.tur(x.u8) === P.TUR.CAN);
  assert.ok(canlar.length <= 10, 'can=' + canlar.length);
  const d2 = D.olustur({ tohum: 3 });
  d2.oyun = true;
  const id2 = D.oyuncuEkle(d2);
  D.oyuncuAyar(d2, id2, 200, 32); // Claude: imza (d, id, hiz, bayrak)
  const p2 = s15_p(d2, id2);
  assert.equal(p2.kenit, true);
});

sina('22 kucuk boss: iki vurus turu, ilk 3.0 sn, aralik', () => {
  const { d, id, g } = s15_boss(1, 0, 1 | (3 << 4), 1);
  assert.ok(g);
  assert.equal(g.buyuk, false);
  assert.deepEqual(g.bs.liste, [1, 3]);
  assert.ok(Math.abs(g.bs.t - 3.0) < 1e-9);
  const p = s15_p(d, id);
  g.x = 800; g.y = 600; p.x = 800; p.y = 700;
  const olay = s15_ilerlet(d, id, 3.1);
  assert.ok(d.bs.length >= 1, 'ilk vurus yok');
  assert.equal(d.bs[0].k, 1);
  const ar = D.bsAralik(d.s, g);
  assert.ok(Math.abs(ar - Math.max(2.6, 4.2 - 0.05 * 1) * SBT.bossSeyrek[1]) < 1e-9);
  const b1 = D.bsUyariSure(d.s, 1);
  assert.ok(Math.abs(b1 - Math.max(0.55, 0.8 * Math.max(0.7, 1 - 0.012 * 1)) - SBT.bossUyariEk[1]) < 0.01);
  const b10 = D.bsUyariSure({ bolum: 10, bsUyari: d.s.bsUyari }, 1);
  assert.ok(Math.abs(b10 - Math.max(0.55, 0.8 * Math.max(0.7, 1 - 0.012 * 10))) < 0.01);
  const b25 = D.bsUyariSure({ bolum: 25, bsUyari: d.s.bsUyari }, 1);
  assert.ok(Math.abs(b25 - Math.max(0.55, 0.8 * Math.max(0.7, 1 - 0.012 * 25))) < 0.01);
  const b40 = D.bsUyariSure({ bolum: 40, bsUyari: d.s.bsUyari }, 1);
  assert.ok(Math.abs(b40 - Math.max(0.55, 0.8 * 0.7)) < 0.01);
});

sina('23 kayit boyutlari: bumerang, kanca, yer, halka, meteor', () => {
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  const p = s15_p(d, id);
  g.x = 800; g.y = 600; p.x = 900; p.y = 600;
  const olc = D.bsBoyut(d.s);
  const r1 = D.bsAtesle(d, g, 1, p);
  assert.ok(r1);
  assert.equal(d.bs[d.bs.length - 1].k, 1);
  const R = d.bs[d.bs.length - 1].b;
  assert.ok(R >= 160 && R <= 240 * olc + 1e-6);
  const r2 = D.bsAtesle(d, g, 2, p);
  assert.ok(r2);
  assert.ok(Math.abs(d.bs[d.bs.length - 1].b - 270 * (olc > 1.1 ? 1.05 : 1)) < 1e-6);
  const r9 = D.bsAtesle(d, g, 9, p);
  assert.ok(r9);
  assert.ok(Math.abs(d.bs[d.bs.length - 1].b - 300 * (olc > 1.1 ? 1.05 : 1)) < 1e-6);
  const r3 = D.bsAtesle(d, g, 3, p);
  assert.ok(r3);
  assert.ok(Math.abs(d.bs[d.bs.length - 1].b - 62 * olc) < 1e-6);
  const r5 = D.bsAtesle(d, g, 5, p);
  assert.ok(r5);
  assert.ok(Math.abs(d.bs[d.bs.length - 1].b - 175 * olc) < 1e-6);
  const once = d.bs.length;
  const r7 = D.bsAtesle(d, g, 7, p);
  assert.ok(r7);
  const meteorlar = d.bs.slice(once);
  assert.equal(meteorlar.length, 4);
  for (let i = 0; i < 4; i++) {
    assert.equal(meteorlar[i].k, 7);
    assert.ok(Math.abs(meteorlar[i].t - (-0.3 * i)) < 1e-9);
  }
  const d2 = s15_boss(10, 0, 0, 1);
  const g2 = d2.g, p2 = s15_p(d2.d, d2.id);
  g2.x = 800; g2.y = 600; p2.x = 900; p2.y = 600;
  const once2 = d2.d.bs.length;
  D.bsAtesle(d2.d, g2, 7, p2);
  assert.equal(d2.d.bs.length - once2, 5);
});

sina('24 atilis: bos harita boy, duvar/su durdurur, kisa ise kayit yok, tasima', () => {
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  const p = s15_p(d, id);
  g.x = 400; g.y = 600; p.x = 800; p.y = 600;
  const r = D.bsAtesle(d, g, 6, p);
  assert.ok(r);
  const k0 = d.bs[d.bs.length - 1];
  assert.equal(k0.k, 6);
  assert.ok(k0.b >= 130 - 14 && k0.b <= 430, 'b=' + k0.b);
  const d2 = s15_boss(1, 0, 0, 1);
  const g2 = d2.g, p2 = s15_p(d2.d, d2.id);
  g2.x = 400; g2.y = 600; p2.x = 800; p2.y = 600;
  // Claude: gerçek ızgarada duvarın 44 px çevresi bit 8'dir (s15_izgara44); duvar 700'de → şerit 656'dan önce biter
  const iz = s15_izgara44(s15_izgara([{ x0: 700, y0: 560, x1: 720, y1: 640 }]));
  D.haritaAyarla(d2.d, 1600, 1200, 4, iz.veri);
  const r2 = D.bsAtesle(d2.d, g2, 6, p2);
  assert.ok(r2);
  const k2 = d2.d.bs[d2.d.bs.length - 1];
  assert.ok(k2.b >= 130 && k2.b + 14 <= 656 - 400, 'b=' + k2.b);
  // su (bit 2) da durdurur
  const d5 = s15_boss(1, 0, 0, 1);
  const g5 = d5.g, p5 = s15_p(d5.d, d5.id);
  g5.x = 400; g5.y = 600; p5.x = 800; p5.y = 600;
  const iz5 = s15_izgara([]);
  for (let y = 0; y < iz5.satir; y++) for (let x = 160; x < 166; x++) iz5.veri[y * iz5.sutun + x] = 2;
  D.haritaAyarla(d5.d, 1600, 1200, 4, iz5.veri);
  assert.ok(D.bsAtesle(d5.d, g5, 6, p5));
  const k5 = d5.d.bs[d5.d.bs.length - 1];
  assert.ok(k5.b + 14 <= 640 - 400, 'su b=' + k5.b);
  const d3 = s15_boss(1, 0, 0, 1);
  const g3 = d3.g, p3 = s15_p(d3.d, d3.id);
  g3.x = 400; g3.y = 600; p3.x = 800; p3.y = 600;
  const iz3 = s15_izgara44(s15_izgara([{ x0: 460, y0: 560, x1: 480, y1: 640 }]));
  D.haritaAyarla(d3.d, 1600, 1200, 4, iz3.veri);
  const once3 = d3.d.bs.length;
  const r3 = D.bsAtesle(d3.d, g3, 6, p3);
  assert.equal(r3, null);
  assert.equal(d3.d.bs.length, once3);
  const d4 = s15_boss(1, 0, 0, 1);
  const g4 = d4.g, p4 = s15_p(d4.d, d4.id);
  g4.x = 400; g4.y = 600; p4.x = 800; p4.y = 600;
  const iz4 = s15_izgara44(s15_izgara([{ x0: 700, y0: 560, x1: 720, y1: 640 }]));
  D.haritaAyarla(d4.d, 1600, 1200, 4, iz4.veri);
  const r4 = D.bsAtesle(d4.d, g4, 6, p4);
  assert.ok(r4);
  const k4 = d4.d.bs[d4.d.bs.length - 1];
  const uyari = D.bsUyariSure(d4.d.s, 6);
  k4.t = k4.d + 0.45;
  D.bsAdim(d4.d, 0);
  assert.ok(Math.abs(g4.x - (k4.x + Math.cos(k4.a) * k4.b)) < 1);
  assert.ok(Math.abs(g4.y - (k4.y + Math.sin(k4.a) * k4.b)) < 1);
  assert.ok(uyari > 0);
});

sina('25 tut suresince boss yurumez ve duz atis ertelenir', () => {
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  const p = s15_p(d, id);
  g.x = 800; g.y = 600; p.x = 800; p.y = 700;
  g.bs.t = 0;
  g.bs.tut = 0.5;
  const x0 = g.x, y0 = g.y;
  const atis0 = g.atisSonraki;
  const hedef = { x: p.x, y: p.y };
  const durdu = D.bsKarar(d, g, hedef, 1 / 30);
  assert.equal(durdu, true);
  assert.equal(g.x, x0);
  assert.equal(g.y, y0);
  assert.equal(g.atisSonraki, atis0);
  assert.equal(d.bs.length, 0);
  for (let i = 0; i < 20; i++) D.bsKarar(d, g, hedef, 1 / 30);
  assert.ok(g.bs.tut <= 0);
  assert.equal(d.bs.length, 0);
});

// ---- T2b (EVREN) ----
sina('26 buyuk boss: evre listeleri, kalkan 3 hak / 8 sn, onden ATES soner, arkadan vurur, kirilinca 1,2 sn sersem', () => {
  const { d, id, g } = s15_boss(1, 1, 0, 1);
  assert.ok(g && g.buyuk);
  assert.deepEqual(g.bs.liste, [5, 6, 9]);
  // evre 1: hp <= %66
  g.hp = Math.floor(g.maxHp * 0.6);
  D.bsKarar(d, g, s15_p(d, id), 1 / 30);
  assert.equal(g.bs.faz, 1);
  assert.deepEqual(g.bs.liste, [7, 10, 6, 9]);
  // evre 2: hp <= %33
  g.hp = Math.floor(g.maxHp * 0.3);
  D.bsKarar(d, g, s15_p(d, id), 1 / 30);
  assert.equal(g.bs.faz, 2);
  assert.deepEqual(g.bs.liste, [8, 7, 5, 10]);
  // kalkan ac
  g.bs.mesgul = 0; g.bs.tut = 0; g.bs.t = 0;
  const sonuc = D.bsAtesle(d, g, 10, s15_p(d, id));
  assert.ok(sonuc);
  assert.equal(g.bk, 3);
  assert.equal(g.bkT, 8);
  assert.equal(g.bkTel, 0.7);
  // onden gelen ATES soner, arkadan vurur
  const p = s15_p(d, id);
  const onX = g.x + Math.cos(g.bka) * 100, onY = g.y + Math.sin(g.bka) * 100;
  const arX = g.x - Math.cos(g.bka) * 100, arY = g.y - Math.sin(g.bka) * 100;
  assert.equal(D.bossKalkanKarar(g, onX, onY), false); // Claude: 0,7 sn uyarı (bkTel) sürerken kalkan henüz tutmaz
  g.bkTel = 0;
  assert.equal(D.bossKalkanKarar(g, onX, onY), true);
  assert.equal(D.bossKalkanKarar(g, arX, arY), false);
  // kalkan kirilinca sersem
  g.bkTel = 0;
  g.hp = g.bs.bkHp - 1;
  D.bsKarar(d, g, p, 1 / 30);
  assert.equal(g.bk, 2);
  g.hp = g.bs.bkHp - 1;
  D.bsKarar(d, g, p, 1 / 30);
  assert.equal(g.bk, 1);
  g.hp = g.bs.bkHp - 1;
  D.bsKarar(d, g, p, 1 / 30);
  assert.equal(g.bk, 0);
  assert.ok(Math.abs(g.bs.tut - (1.2 - 1 / 30)) < 1e-9, 'tut=' + g.bs.tut); // Claude: oyundaki gibi aynı karede dt düşülür
});
sina('26 yelpaze 3 mermi 250 px/sn +-0,32; sarmal 0,2 sn 3 kol 150 px/sn 2,4 sn', () => {
  const { d, id, g } = s15_boss(1, 1, 0, 1);
  const p = s15_p(d, id);
  g.bs.mesgul = 0; g.bs.tut = 0;
  const k4 = D.bsEkle(d, 4, g.x, g.y, 0, 0, 0.6, g.id, 0, 0);
  assert.ok(k4);
  k4.t = k4.d;
  D.bsAdim(d, 1 / 30);
  const yelp = d.dmermiler.filter(m => m.sahip === g.id);
  assert.equal(yelp.length, 3);
  for (const m of yelp) {
    assert.ok(Math.abs(m.hiz - 250) < 1e-6);
  }
  // Claude: mermi açısı 16 bit 'aci' olarak tutulur; (-π, π] aralığına çevrilir, nicemleme payı 1e-3
  const acilar = yelp.map(m => { let a = m.aci / 65536 * 2 * Math.PI; if (a > Math.PI) a -= 2 * Math.PI; return a; }).sort((a, b) => a - b);
  assert.ok(Math.abs((acilar[1] - acilar[0]) - 0.32) < 1e-3, 'acilar=' + acilar);
  assert.ok(Math.abs((acilar[2] - acilar[1]) - 0.32) < 1e-3, 'acilar=' + acilar);
  // sarmal
  d.dmermiler.length = 0;
  const k8 = D.bsEkle(d, 8, g.x, g.y, 0, 0, 0.9, g.id, 0, 0);
  assert.ok(k8);
  k8.t = k8.d;
  D.bsAdim(d, 1 / 30);
  const s1 = d.dmermiler.filter(m => m.sahip === g.id);
  assert.equal(s1.length, 3);
  for (const m of s1) assert.ok(Math.abs(m.hiz - 150) < 1e-6);
  // 0,2 sn sonra bir 3 kol daha
  k8.t = k8.d + 0.2;
  D.bsAdim(d, 1 / 30);
  const s2 = d.dmermiler.filter(m => m.sahip === g.id);
  assert.equal(s2.length, 6);
  // 2,4 sn sonra durur
  k8.t = k8.d + 2.4;
  D.bsAdim(d, 1 / 30);
  const s3 = d.dmermiler.filter(m => m.sahip === g.id);
  assert.equal(s3.length, 6);
});
sina('27 kombo: kanca bitince 100 px onde 85*olc yer vurusu; bsListe en cok 12', () => {
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  const p = s15_p(d, id);
  g.bs.mesgul = 0; g.bs.tut = 0;
  const sonuc = D.bsAtesle(d, g, 9, p);
  assert.ok(sonuc);
  const kanca = d.bs.find(k => k.k === 2 && k.c === 1);
  assert.ok(kanca);
  // kanca bitisine kadar ilerlet
  kanca.t = kanca.d + d.s.bsAc[2] + d.s.bsSon[2] + 0.01;
  D.bsAdim(d, 1 / 30);
  const yer = d.bs.find(k => k.k === 3);
  assert.ok(yer, 'kombo yer vurusu yok');
  const olc = D.bsBoyut(d.s);
  const bekX = kanca.x + Math.cos(kanca.a) * 100;
  const bekY = kanca.y + Math.sin(kanca.a) * 100;
  assert.ok(Math.abs(yer.x - bekX) < 1e-6);
  assert.ok(Math.abs(yer.y - bekY) < 1e-6);
  assert.ok(Math.abs(yer.b - 85 * olc) < 1e-6);
  // bsListe en cok 12
  for (let i = 0; i < 20; i++) D.bsEkle(d, 3, 100, 100, 0, 50, 1, g.id, 0, 0);
  const L = D.bsListe(d);
  assert.ok(L.liste.length <= 12);
});
sina('28 oda: vurus varken BSALDIRI >= 4/sn; bitince bir kez bos liste; donmus boss kaydi ilerlemez', () => {
  const k = d_odaKur();
  const id = d_katil(k.oda);
  d_haritaYukle(k.oda, id);
  k.saatIlerle(100); k.oda.ilerle();
  k.oda.mesaj(id, P.bossDogYaz({ bolum: 1, bayrak: 1, secim: 0, insan: 1 }));
  // boss'u atis yapacak sekilde zorla: bs.t = 0
  const d = k.oda.dunya;
  const g = D.bossBul(d);
  assert.ok(g);
  g.bs.t = 0;
  k.kutu.length = 0;
  for (let i = 0; i < 30; i++) { k.saatIlerle(1000 / 30); k.oda.ilerle(); }
  const bs = k.kutu.filter(x => P.tur(x.u8) === P.TUR.BSALDIRI);
  assert.ok(bs.length >= 4, 'bs=' + bs.length);
  // kayitlari temizle -> bir kez bos liste
  d.bs.length = 0; d.bsKirli = true;
  k.kutu.length = 0;
  for (let i = 0; i < 10; i++) { k.saatIlerle(1000 / 30); k.oda.ilerle(); }
  const bos = k.kutu.filter(x => P.tur(x.u8) === P.TUR.BSALDIRI);
  assert.ok(bos.length >= 1);
  const ilk = P.bsaldiriOku(bos[0].u8);
  assert.equal(ilk.liste.length, 0);
  // donmus boss kaydi ilerlemez
  const { d: d2, id: id2, g: g2 } = s15_boss(1, 0, 0, 1);
  g2.bs.mesgul = 0; g2.bs.tut = 0;
  const kayit = D.bsEkle(d2, 3, 400, 400, 0, 60, 0.9, g2.id, 0, 0);
  assert.ok(kayit);
  g2.don = 1;
  const t0 = kayit.t;
  D.bsAdim(d2, 1 / 30);
  assert.equal(kayit.t, t0);
});
sina('29 isabet yer vurusu: uyari bitmeden OLAY 2 yok; bitince OLAY 2 + can -1; ikinci kez vurulmaz; yaricap disi vurulmaz', () => {
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  const p = s15_p(d, id);
  s15_can(d, id, 3);
  p.dokunulmaz = 0;
  // boss'u uzaga koy, kayit oyuncunun ustunde
  g.x = 200; g.y = 200;
  const kayit = D.bsEkle(d, 3, p.x, p.y, 0, 62 * D.bsBoyut(d.s), 0.9, g.id, 0, 0);
  assert.ok(kayit);
  // uyari bitmeden
  d.olaylar.length = 0;
  kayit.t = kayit.d - 0.1;
  D.bsIsabet(d, 1 / 30);
  assert.equal(d.olaylar.filter(o => o.tur === 2).length, 0);
  // uyari bitti
  kayit.t = kayit.d + 0.01;
  d.olaylar.length = 0;
  D.bsIsabet(d, 1 / 30);
  const o2 = d.olaylar.filter(o => o.tur === 2);
  assert.equal(o2.length, 1);
  assert.equal(o2[0].a, id);
  assert.equal(o2[0].b, g.id);
  assert.equal(p.hp, 2);
  // ayni kayittan ikinci kez vurulmaz
  p.dokunulmaz = 0;
  d.olaylar.length = 0;
  D.bsIsabet(d, 1 / 30);
  assert.equal(d.olaylar.filter(o => o.tur === 2).length, 0);
  // yaricap disi
  const { d: d2, id: id2, g: g2 } = s15_boss(1, 0, 0, 1);
  const p2 = s15_p(d2, id2);
  s15_can(d2, id2, 3);
  p2.dokunulmaz = 0;
  g2.x = 200; g2.y = 200;
  const r = 62 * D.bsBoyut(d2.s);
  const disX = 400 + r + 0.2 * p2.r + 5;
  const k2 = D.bsEkle(d2, 3, disX, 400, 0, r, 0.9, g2.id, 0, 0);
  k2.t = k2.d + 0.01;
  d2.olaylar.length = 0;
  D.bsIsabet(d2, 1 / 30);
  assert.equal(d2.olaylar.filter(o => o.tur === 2).length, 0);
});
sina('30 isabet bumerang / halka / meteor / atilis: icinde ve disinda', () => {
  // bumerang: gidis ve donuste ayri ayri vurabilir
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  const p = s15_p(d, id);
  s15_can(d, id, 3);
  p.dokunulmaz = 0;
  g.x = 200; g.y = 200;
  const R = 200;
  const k1 = D.bsEkle(d, 1, g.x, g.y, 0, R, 0.8, g.id, 0, 0);
  // u = 0.25 -> ileri = R*(1-cos(pi/2))/2 = R/2, yan = 0.3*R*sin(pi/2) = 0.3R
  const u = 0.25;
  const ileri = R * (1 - Math.cos(2 * Math.PI * u)) / 2;
  const yan = 0.3 * R * Math.sin(2 * Math.PI * u);
  p.x = g.x + ileri; p.y = g.y + yan;
  k1.t = k1.d + u * d.s.bsAc[1];
  d.olaylar.length = 0;
  D.bsIsabet(d, 1 / 30);
  assert.equal(d.olaylar.filter(o => o.tur === 2).length, 1);
  // donuste (u = 0.75) ayni noktada tekrar vurur (dokunulmazlik bitti)
  p.dokunulmaz = 0;
  const u2 = 0.75;
  const ileri2 = R * (1 - Math.cos(2 * Math.PI * u2)) / 2;
  const yan2 = 0.3 * R * Math.sin(2 * Math.PI * u2);
  p.x = g.x + ileri2; p.y = g.y + yan2;
  k1.t = k1.d + u2 * d.s.bsAc[1];
  d.olaylar.length = 0;
  D.bsIsabet(d, 1 / 30);
  assert.equal(d.olaylar.filter(o => o.tur === 2).length, 1);
  // halka: icinde
  const { d: d2, id: id2, g: g2 } = s15_boss(1, 0, 0, 1);
  const p2 = s15_p(d2, id2);
  s15_can(d2, id2, 3);
  p2.dokunulmaz = 0;
  g2.x = 200; g2.y = 200;
  const rH = 175 * D.bsBoyut(d2.s);
  p2.x = g2.x + rH - 5; p2.y = g2.y;
  const k5 = D.bsEkle(d2, 5, g2.x, g2.y, 0, rH, 0.6, g2.id, 0, 0);
  k5.t = k5.d + 0.01;
  d2.olaylar.length = 0;
  D.bsIsabet(d2, 1 / 30);
  assert.equal(d2.olaylar.filter(o => o.tur === 2).length, 1);
  // halka: disinda
  const { d: d3, id: id3, g: g3 } = s15_boss(1, 0, 0, 1);
  const p3 = s15_p(d3, id3);
  s15_can(d3, id3, 3);
  p3.dokunulmaz = 0;
  g3.x = 200; g3.y = 200;
  const rH3 = 175 * D.bsBoyut(d3.s);
  p3.x = g3.x + rH3 + 0.2 * p3.r + 5; p3.y = g3.y;
  const k5b = D.bsEkle(d3, 5, g3.x, g3.y, 0, rH3, 0.6, g3.id, 0, 0);
  k5b.t = k5b.d + 0.01;
  d3.olaylar.length = 0;
  D.bsIsabet(d3, 1 / 30);
  assert.equal(d3.olaylar.filter(o => o.tur === 2).length, 0);
  // meteor: icinde
  const { d: d4, id: id4, g: g4 } = s15_boss(1, 0, 0, 1);
  const p4 = s15_p(d4, id4);
  s15_can(d4, id4, 3);
  p4.dokunulmaz = 0;
  g4.x = 200; g4.y = 200;
  const rM = 52 * D.bsBoyut(d4.s);
  p4.x = 400; p4.y = 400;
  const k7 = D.bsEkle(d4, 7, p4.x, p4.y, 0, rM, 0.9, g4.id, 0, 0);
  k7.t = k7.d + 0.01;
  d4.olaylar.length = 0;
  D.bsIsabet(d4, 1 / 30);
  assert.equal(d4.olaylar.filter(o => o.tur === 2).length, 1);
  // meteor: disinda
  const { d: d5, id: id5, g: g5 } = s15_boss(1, 0, 0, 1);
  const p5 = s15_p(d5, id5);
  s15_can(d5, id5, 3);
  p5.dokunulmaz = 0;
  g5.x = 200; g5.y = 200;
  const rM5 = 52 * D.bsBoyut(d5.s);
  p5.x = 400 + rM5 + 0.2 * p5.r + 5; p5.y = 400;
  const k7b = D.bsEkle(d5, 7, 400, 400, 0, rM5, 0.9, g5.id, 0, 0);
  k7b.t = k7b.d + 0.01;
  d5.olaylar.length = 0;
  D.bsIsabet(d5, 1 / 30);
  assert.equal(d5.olaylar.filter(o => o.tur === 2).length, 0);
  // atilis: icinde (serit boyunca)
  const { d: d6, id: id6, g: g6 } = s15_boss(1, 0, 0, 1);
  const p6 = s15_p(d6, id6);
  s15_can(d6, id6, 3);
  p6.dokunulmaz = 0;
  g6.x = 200; g6.y = 200;
  const boy = 200;
  p6.x = g6.x + boy * 0.5; p6.y = g6.y;
  const k6 = D.bsEkle(d6, 6, g6.x, g6.y, 0, boy, 1.0, g6.id, 0, 0);
  k6.t = k6.d + 0.3; // Claude: şerit oyundaki gibi ilerler (b * e / 0,45)
  d6.olaylar.length = 0;
  D.bsIsabet(d6, 1 / 30);
  assert.equal(d6.olaylar.filter(o => o.tur === 2).length, 1);
  // atilis: disinda (yana)
  const { d: d7, id: id7, g: g7 } = s15_boss(1, 0, 0, 1);
  const p7 = s15_p(d7, id7);
  s15_can(d7, id7, 3);
  p7.dokunulmaz = 0;
  g7.x = 200; g7.y = 200;
  p7.x = g7.x + 100; p7.y = g7.y + 38 + 0.4 * p7.r + 5;
  const k6b = D.bsEkle(d7, 6, g7.x, g7.y, 0, 200, 1.0, g7.id, 0, 0);
  k6b.t = k6b.d + 0.01;
  d7.olaylar.length = 0;
  D.bsIsabet(d7, 1 / 30);
  assert.equal(d7.olaylar.filter(o => o.tur === 2).length, 0);
});
sina('31 dokunulmazlik: yer vurusu vurmaz ve isaretlenmez; kanca dokunulmazken de tutar', () => {
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  const p = s15_p(d, id);
  s15_can(d, id, 3);
  g.x = 200; g.y = 200;
  const kayit = D.bsEkle(d, 3, p.x, p.y, 0, 62 * D.bsBoyut(d.s), 0.9, g.id, 0, 0);
  kayit.t = kayit.d + 0.01;
  p.dokunulmaz = 1.0;
  d.olaylar.length = 0;
  D.bsIsabet(d, 1 / 30);
  assert.equal(d.olaylar.filter(o => o.tur === 2).length, 0);
  assert.equal(kayit.vuran[p.id] || 0, 0);
  // dokunulmazlik bitince pencere suruyorsa vurur
  p.dokunulmaz = 0;
  d.olaylar.length = 0;
  D.bsIsabet(d, 1 / 30);
  assert.equal(d.olaylar.filter(o => o.tur === 2).length, 1);
  // kanca dokunulmazken de tutar
  const { d: d2, id: id2, g: g2 } = s15_boss(1, 0, 0, 1);
  const p2 = s15_p(d2, id2);
  s15_can(d2, id2, 3);
  g2.x = 200; g2.y = 200;
  p2.x = 450; p2.y = 200;
  p2.dokunulmaz = 1.0;
  const k2 = D.bsEkle(d2, 2, g2.x, g2.y, 0, 270, 0.4, g2.id, 0, 0);
  k2.t = k2.d + 0.38; // Claude: kanca ucu oyundaki gibi ilerler (b * e / 0,4)
  d2.olaylar.length = 0;
  D.bsIsabet(d2, 1 / 30);
  assert.equal(d2.olaylar.filter(o => o.tur === 8).length, 1);
  assert.ok(p2.cek, 'cek yok');
});
sina('32 kanca cekmesi: 250 px -> OLAY 8, ~0,19 sn de 130 px yaklasir; 90 px -> cekilmez ama OLAY 8; can degismez', () => {
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  const p = s15_p(d, id);
  s15_can(d, id, 3);
  p.dokunulmaz = 0;
  g.x = 200; g.y = 200;
  p.x = 450; p.y = 200;
  const k2 = D.bsEkle(d, 2, g.x, g.y, 0, 270, 0.4, g.id, 0, 0);
  k2.t = k2.d + 0.38; // Claude: kanca ucu oyundaki gibi ilerler (b * e / 0,4)
  d.olaylar.length = 0;
  D.bsIsabet(d, 1 / 30);
  assert.equal(d.olaylar.filter(o => o.tur === 8).length, 1);
  assert.ok(p.cek);
  const x0 = p.x;
  // ~0,19 sn ilerlet
  for (let i = 0; i < 6; i++) D.bsIsabet(d, 1 / 30);
  const dx = x0 - p.x;
  assert.ok(dx >= 130 - 6 && dx <= 130 + 6, 'dx=' + dx);
  assert.equal(p.hp, 3);
  // 90 px: cekilmez ama OLAY 8
  const { d: d2, id: id2, g: g2 } = s15_boss(1, 0, 0, 1);
  const p2 = s15_p(d2, id2);
  s15_can(d2, id2, 3);
  p2.dokunulmaz = 0;
  g2.x = 200; g2.y = 200;
  p2.x = g2.x + 44 + p2.r + 12 + 3; p2.y = 200; // Claude: kalan = 3 ≤ 4 → çekilmez (planda 90 px yanlış hesaplanmıştı)
  const k2b = D.bsEkle(d2, 2, g2.x, g2.y, 0, 270, 0.4, g2.id, 0, 0);
  k2b.t = k2b.d + 0.38; // Claude: kanca ucu oyundaki gibi ilerler (b * e / 0,4)
  d2.olaylar.length = 0;
  D.bsIsabet(d2, 1 / 30);
  assert.equal(d2.olaylar.filter(o => o.tur === 8).length, 1);
  assert.equal(p2.cek, null);
  assert.equal(p2.hp, 3);
});
sina('33 cekme engelleri: duvar / su / lav durdurur; suBagisik su gecer', () => {
  // duvar
  const iz1 = s15_izgara([{ x0: 340, y0: 0, x1: 360, y1: 1200 }]);
  const { d, id, g } = s15_boss(1, 0, 0, 1, iz1.veri);
  const p = s15_p(d, id);
  s15_can(d, id, 3);
  p.dokunulmaz = 0;
  g.x = 200; g.y = 200;
  p.x = 450; p.y = 200;
  const k2 = D.bsEkle(d, 2, g.x, g.y, 0, 270, 0.4, g.id, 0, 0);
  k2.t = k2.d + 0.38; // Claude: kanca ucu oyundaki gibi ilerler (b * e / 0,4)
  D.bsIsabet(d, 1 / 30);
  assert.ok(p.cek);
  for (let i = 0; i < 30; i++) D.bsIsabet(d, 1 / 30);
  assert.equal(p.cek, null);
  assert.ok(p.x >= 360, 'duvar gecildi x=' + p.x); // Claude: engelsiz çekme 320'de biterdi
  // su
  const iz2 = s15_izgara([]);
  for (let y = 0; y < iz2.satir; y++) for (let x = 85; x <= 90; x++) iz2.veri[y * iz2.sutun + x] |= 2;
  const { d: d2, id: id2, g: g2 } = s15_boss(1, 0, 0, 1, iz2.veri);
  const p2 = s15_p(d2, id2);
  s15_can(d2, id2, 3);
  p2.dokunulmaz = 0;
  g2.x = 200; g2.y = 200;
  p2.x = 450; p2.y = 200;
  const k2b = D.bsEkle(d2, 2, g2.x, g2.y, 0, 270, 0.4, g2.id, 0, 0);
  k2b.t = k2b.d + 0.38; // Claude: kanca ucu oyundaki gibi ilerler (b * e / 0,4)
  D.bsIsabet(d2, 1 / 30);
  for (let i = 0; i < 30; i++) D.bsIsabet(d2, 1 / 30);
  assert.equal(p2.cek, null);
  assert.ok(p2.x >= 364, 'su gecildi x=' + p2.x);
  // suBagisik su gecer
  const { d: d3, id: id3, g: g3 } = s15_boss(1, 0, 0, 1, iz2.veri);
  const p3 = s15_p(d3, id3);
  s15_can(d3, id3, 3);
  p3.dokunulmaz = 0;
  p3.suBagisik = true;
  g3.x = 200; g3.y = 200;
  p3.x = 450; p3.y = 200;
  const k2c = D.bsEkle(d3, 2, g3.x, g3.y, 0, 270, 0.4, g3.id, 0, 0);
  k2c.t = k2c.d + 0.38; // Claude: kanca ucu oyundaki gibi ilerler (b * e / 0,4)
  D.bsIsabet(d3, 1 / 30);
  for (let i = 0; i < 30; i++) D.bsIsabet(d3, 1 / 30);
  assert.ok(p3.x < 340, 'suBagisik suda durdu x=' + p3.x);
  // lav: suBagisik olsa da durur
  const iz4 = s15_izgara([]);
  for (let y = 0; y < iz4.satir; y++) for (let x = 85; x <= 90; x++) iz4.veri[y * iz4.sutun + x] |= 16;
  const { d: d4, id: id4, g: g4 } = s15_boss(1, 0, 0, 1, iz4.veri);
  const p4 = s15_p(d4, id4);
  s15_can(d4, id4, 3);
  p4.dokunulmaz = 0;
  p4.suBagisik = true;
  g4.x = 200; g4.y = 200;
  p4.x = 450; p4.y = 200;
  const k2d = D.bsEkle(d4, 2, g4.x, g4.y, 0, 270, 0.4, g4.id, 0, 0);
  k2d.t = k2d.d + 0.38; // Claude: kanca ucu oyundaki gibi ilerler (b * e / 0,4)
  D.bsIsabet(d4, 1 / 30);
  for (let i = 0; i < 30; i++) D.bsIsabet(d4, 1 / 30);
  assert.equal(p4.cek, null);
  assert.ok(p4.x >= 364, 'lav gecildi x=' + p4.x);
});
sina('34 vurulamayanlar: seyirci / yikik / gorunmez / kenit -> OLAY 2 ve 8 yok; cekilirken gorunmez olursa cekme kesilir; iki oyuncu ayni halkada birer kez', () => {
  const { d, id, g } = s15_boss(1, 0, 0, 1);
  const p = s15_p(d, id);
  s15_can(d, id, 3);
  g.x = 200; g.y = 200;
  const rH = 175 * D.bsBoyut(d.s);
  p.x = g.x + rH - 5; p.y = g.y;
  const k5 = D.bsEkle(d, 5, g.x, g.y, 0, rH, 0.6, g.id, 0, 0);
  k5.t = k5.d + 0.01;
  for (const alan of ['seyirci', 'yikik', 'gorunmez', 'kenit']) {
    p[alan] = true;
    p.dokunulmaz = 0;
    d.olaylar.length = 0;
    D.bsIsabet(d, 1 / 30);
    assert.equal(d.olaylar.filter(o => o.tur === 2).length, 0, alan);
    p[alan] = false;
  }
  // cekilirken gorunmez olursa cekme kesilir
  const { d: d2, id: id2, g: g2 } = s15_boss(1, 0, 0, 1);
  const p2 = s15_p(d2, id2);
  s15_can(d2, id2, 3);
  p2.dokunulmaz = 0;
  g2.x = 200; g2.y = 200;
  p2.x = 450; p2.y = 200;
  const k2 = D.bsEkle(d2, 2, g2.x, g2.y, 0, 270, 0.4, g2.id, 0, 0);
  k2.t = k2.d + 0.38; // Claude: kanca ucu oyundaki gibi ilerler (b * e / 0,4)
  D.bsIsabet(d2, 1 / 30);
  assert.ok(p2.cek);
  p2.gorunmez = true;
  D.bsIsabet(d2, 1 / 30);
  assert.equal(p2.cek, null);
  // iki oyuncu ayni halkada birer kez
  const { d: d3, id: id3, g: g3 } = s15_boss(1, 0, 0, 1);
  const p3 = s15_p(d3, id3);
  s15_can(d3, id3, 3);
  p3.dokunulmaz = 0;
  const id4 = D.oyuncuEkle(d3);
  D.oyuncuIsinla(d3, id4, 800, 600);
  const p4 = s15_p(d3, id4);
  s15_can(d3, id4, 3);
  p4.dokunulmaz = 0;
  g3.x = 200; g3.y = 200;
  const rH3 = 175 * D.bsBoyut(d3.s);
  p3.x = g3.x + rH3 - 5; p3.y = g3.y;
  p4.x = g3.x + rH3 - 5; p4.y = g3.y;
  const k5b = D.bsEkle(d3, 5, g3.x, g3.y, 0, rH3, 0.6, g3.id, 0, 0);
  k5b.t = k5b.d + 0.01;
  d3.olaylar.length = 0;
  D.bsIsabet(d3, 1 / 30);
  const o2 = d3.olaylar.filter(o => o.tur === 2);
  assert.equal(o2.length, 2);
  assert.equal(o2.filter(o => o.a === id3).length, 1);
  assert.equal(o2.filter(o => o.a === id4).length, 1);
});
sina('35 belirlenim (desenli): buyuk boss, 2 oyuncu, 60 sn -> ayni tohum ayni ozet; farkli tohum farkli', () => {
  function kos(tohum) {
    const d = D.olustur({ tohum });
    d.oyun = true;
    const id1 = D.oyuncuEkle(d);
    const id2 = D.oyuncuEkle(d);
    D.haritaAyarla(d, 1600, 1200, 4, new Uint8Array(400 * 300));
    D.oyuncuIsinla(d, id1, 800, 600);
    D.oyuncuIsinla(d, id2, 900, 600);
    D.oyunAyarla(d, 1, 2);
    D.adim(d, { [id1]: { hx: 0, hy: 0, aci: 0, dugme: 0 }, [id2]: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30);
    D.bossDog(d, 1, 0, 2);
    const g = D.bossBul(d);
    if (g) { g.x = 400; g.y = 400; }
    for (let i = 0; i < 60 * 30; i++) {
      D.adim(d, { [id1]: { hx: 0, hy: 0, aci: 0, dugme: 0 }, [id2]: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30);
    }
    return D.ozet(d);
  }
  const a = kos(7);
  const b = kos(7);
  const c = kos(8);
  assert.equal(a, b);
  assert.notEqual(a, c);
});

if (basarisiz > 0) {
  for (const s of sonuclar) console.log(s);
  process.exit(1);
} else {
  for (const s of sonuclar) console.log(s);
}
