// SRV2: çekirdeğin (www/cekirdek) sağlayıcıdan bağımsız birim sınamaları + mevcut oyunla sayısal karşılaştırma.
//   1) protokol: tohumlu rastgele iletilerle gidiş-dönüş, bayt boyutları, JSON ile kıyas
//   2) belirlenimlilik: aynı tohum + girdi dizisi → aynı özet; farklı tohum → farklı; rng durum yükleme
//   3) sabit adım: 60 / 30 / 20 Hz ve düzensiz kare hızlarında 5 sn sonra konum aynı (birim/sn korunur)
//   4) game.js KAYNAK METNİNDEN çıkarılan değerler ile çekirdek sabitleri (tablo)
//   5) gerçek oyundan ölçüm (Playwright; PLAYWRIGHT_MODULE yoksa atlanır): oyuncu, hayalet, mermi hızı, çekirdekle karşılaştırma
//   6) yeni kodda Math.random yok
// Çalıştırma: node test/srv2.test.mjs   (5 için: PLAYWRIGHT_MODULE=… CHROMIUM=… ile)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const require = createRequire(import.meta.url);
const Rng = require('../www/cekirdek/rng.js');
const SabitAdim = require('../www/cekirdek/sabit-adim.js');
const P = require('../www/cekirdek/protokol.js');
const D = require('../www/cekirdek/dunya.js');
const Sbt = require('../www/cekirdek/sabitler.js');
const V = Sbt.avciHiz.normal, O = Sbt.hizOran; // HIZ1: Kinkin hızı ve eski → yeni hız oranı
const A = require('../www/cekirdek/aradeger.js');

const sonuclar = [];
let basarisiz = 0;
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${String(e.message).split('\n')[0]}`); }
}
const f1 = (v) => (Math.round(v * 10) / 10).toString();
const f3 = (v) => (Math.round(v * 1000) / 1000).toString();

// ================= 1) protokol =================
{
  const r = Rng.olustur(12345);
  const ri = (a, b) => a + r.tam(b - a + 1);
  sina('protokol: GIRDI gidiş-dönüş (300 rastgele ileti, 1-8 girdi, sıra no sarmalı dahil)', () => {
    for (let k = 0; k < 300; k++) {
      const n = ri(1, 8), liste = [];
      for (let i = 0; i < n; i++) liste.push({ sira: ri(0, 65535), istemciTick: ri(0, 65535), hx: ri(-128, 127), hy: ri(-128, 127), aci: ri(0, 65535), dugme: ri(0, 255) });
      const u = P.girdiYaz(liste);
      assert.equal(u.length, 2 + 9 * n);
      assert.deepEqual(P.girdiOku(u), liste);
    }
    // 8'den çok girdi: son 8'i yazılır
    const uzun = Array.from({ length: 12 }, (_, i) => ({ sira: i, istemciTick: i, hx: 0, hy: 0, aci: 0, dugme: 0 }));
    assert.equal(P.girdiOku(P.girdiYaz(uzun)).length, 8);
    assert.equal(P.girdiOku(P.girdiYaz(uzun))[7].sira, 11);
  });
  sina('protokol: GORUNTU gidiş-dönüş (konum hatası ≤ 1/64 px, can/bayrak/kimlik/ack/silinen birebir)', () => {
    for (let k = 0; k < 300; k++) {
      const nV = ri(0, 60), v = [];
      for (let i = 0; i < nV; i++) v.push({ kimlik: ri(1, 65535), tur: ri(1, 3), bayrak: ri(0, 255), x: r.aralik(0, 1600), y: r.aralik(0, 1200), can: ri(0, 255) });
      const ack = Array.from({ length: ri(0, 6) }, () => ({ kimlik: ri(1, 65535), sira: ri(0, 65535) }));
      const sil = Array.from({ length: ri(0, 10) }, () => ri(1, 65535));
      const g = { tick: ri(0, 4294967295), delta: r.sonraki() < 0.5, anahtar: r.sonraki() < 0.5, olcek: 5, ack, silinen: sil, varliklar: v };
      const u = P.goruntuYaz(g), o = P.goruntuOku(u);
      assert.equal(u.length, P.GORUNTU_BASLIK + 4 * ack.length + 2 * sil.length + 9 * v.length);
      assert.equal(o.tick, g.tick); assert.equal(o.delta, g.delta); assert.equal(o.anahtar, g.anahtar); assert.equal(o.olcek, 5);
      assert.deepEqual(o.ack, ack); assert.deepEqual(o.silinen, sil);
      for (let i = 0; i < nV; i++) {
        const a = v[i], b = o.varliklar[i];
        assert.equal(b.kimlik, a.kimlik); assert.equal(b.tur, a.tur); assert.equal(b.bayrak, a.bayrak); assert.equal(b.can, a.can);
        assert.ok(Math.abs(b.x - a.x) <= 1 / 64 + 1e-9 && Math.abs(b.y - a.y) <= 1 / 64 + 1e-9, `konum ${a.x} → ${b.x}`);
      }
    }
  });
  sina('protokol: dünya boyutundan konum ölçeği (1600×1200 → 1/32 px; 8000 → 1/8 px; 65535 üstü yok)', () => {
    assert.equal(P.olcekBit(1600, 1200), 5); assert.equal(P.olcekBit(7200, 1000), 3); assert.equal(P.olcekBit(100, 100), 9);
    const bit = P.olcekBit(7200, 1000), o = P.goruntuOku(P.goruntuYaz({ tick: 1, olcek: bit, varliklar: [{ kimlik: 1, tur: 1, bayrak: 0, x: 7199.9, y: 999.9, can: 3 }] }));
    assert.ok(Math.abs(o.varliklar[0].x - 7199.9) <= 1 / 16 + 1e-9);
  });
  sina('protokol: KATIL, HOSGELDIN, PING, PONG, OLAY, RED, AYRIL gidiş-dönüş; sarmalı sıra farkı; açı kodlama', () => {
    assert.deepEqual(P.katilOku(P.katilYaz({ sabitSurum: 7, karakter: 3 })), { surum: P.SURUM, sabitSurum: 7, karakter: 3, kip: 0, etiket: 0 });
    const h = { sabitSurum: 1, kimlik: 4242, tohum: 4000000000, tick: 99, tickHz: 30, goruntuHz: 20, dunyaW: 1600, dunyaH: 1200 };
    assert.deepEqual(P.hosgeldinOku(P.hosgeldinYaz(h)), { surum: P.SURUM, ...h, kip: 0 });
    assert.equal(P.pingOku(P.pingYaz(123456)), 123456);
    assert.deepEqual(P.pongOku(P.pongYaz(77, 88)), { ms: 77, tick: 88 });
    assert.deepEqual(P.olayOku(P.olayYaz({ tur: 1, a: 5, b: 6, tick: 7 })), { tur: 1, a: 5, b: 6, tick: 7 });
    assert.equal(P.tur(P.redYaz(2)), P.TUR.RED); assert.equal(P.tur(P.ayrilYaz()), P.TUR.AYRIL);
    assert.ok(P.siraFark(5, 3) > 0 && P.siraFark(3, 5) < 0 && P.siraFark(1, 65535) > 0 && P.siraFark(65535, 1) < 0 && P.siraFark(7, 7) === 0);
    for (let k = 0; k < 100; k++) { const a = r.aralik(-10, 10); const q = P.aciKodla(a), b = P.aciCoz(q); const d = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); assert.ok(d <= Math.PI / 65536 + 1e-9, `açı ${a}`); }
    // bozuk ileti: okuyucular null döner, atmaz
    assert.equal(P.girdiOku(new Uint8Array([4])), null); assert.equal(P.girdiOku(new Uint8Array([4, 9])), null); assert.equal(P.goruntuOku(new Uint8Array(3)), null);
  });
  // bayt boyutları + JSON ile kıyas
  const ornek = (nP, nG, nM) => {
    const v = [];
    for (let i = 0; i < nP; i++) v.push({ kimlik: 1 + i, tur: 1, bayrak: 0, x: 100 + i * 50.5, y: 600.25, can: 3 });
    for (let i = 0; i < nG; i++) v.push({ kimlik: 100 + i, tur: 2, bayrak: 0, x: 50 + i * 71.3, y: 40 + i * 33.7, can: 1 });
    for (let i = 0; i < nM; i++) v.push({ kimlik: 500 + i, tur: 3, bayrak: 0, x: 300 + i * 20.1, y: 300 + i * 11.9, can: 0 });
    return v;
  };
  const tam = P.goruntuYaz({ tick: 1, anahtar: true, olcek: 5, ack: [1, 2, 3, 4].map((k) => ({ kimlik: k, sira: 9 })), varliklar: ornek(4, 20, 10) });
  const bos = P.goruntuYaz({ tick: 1, delta: true, olcek: 5, ack: [1, 2, 3, 4].map((k) => ({ kimlik: k, sira: 9 })), varliklar: ornek(4, 0, 0) });
  const girdi1 = P.girdiYaz([{ sira: 1, istemciTick: 1, hx: 1, hy: 1, aci: 1, dugme: 0 }]).length, girdi3 = P.girdiYaz([1, 2, 3].map((s) => ({ sira: s, istemciTick: s, hx: 1, hy: 1, aci: 1, dugme: 0 }))).length;
  // oyundaki bugünkü JSON durumu (game.js durumuGonder ~4720: hayalet başına 9 alan, düşman mermisi başına 6 alan, + lvl/bd/bt/lt)
  const jsonDurum = (nG, nE) => JSON.stringify({
    g: Array.from({ length: nG }, (_, i) => ({ i: 1000 + i, x: 123 + i * 7, y: 456 + i * 3, hp: 2, maxHp: 2, size: 40, isBoss: 0, isShooter: i % 5 === 0 ? 1 : 0, frozen: 0 })),
    e: Array.from({ length: nE }, (_, i) => ({ i: 5000 + i, x: 200 + i * 9, y: 300 + i * 5, vx: -120, vy: 90, isBoss: 0 })), lvl: 7, bd: 0, bt: 0, lt: 0
  }).length;
  const js20 = jsonDurum(20, 6), js10 = jsonDurum(10, 3);
  globalThis.__srv2Boyut = { tam: tam.length, bos: bos.length, girdi1, girdi3, js20, js10 };
  sina(`protokol bayt boyutları: GIRDI ${girdi1} B (1 girdi) / ${girdi3} B (3 girdi); GORUNTU tam (4 oyuncu+20 hayalet+10 mermi) ${tam.length} B, delta boş ${bos.length} B; oyundaki JSON durum (20 hayalet + 6 düşman mermisi) ≈ ${js20} B, 10+3 ≈ ${js10} B`, () => {
    assert.equal(girdi1, 11); assert.equal(girdi3, 29); assert.equal(tam.length, 10 + 16 + 34 * 9); assert.ok(tam.length < js20 / 3, 'ikili JSON\'un üçte birinden küçük');
  });
}

// ================= 2) belirlenimlilik =================
// Not: srv1 bu işlevin birebir kopyasını TARAYICIDA koşturur ve özetleri karşılaştırır.
function senaryo(Dunya, RngM, tohum, tickSayisi, adimSayisiBildir) {
  const d = Dunya.olustur({ tohum, sabitler: { bolum: 3 } });
  const gr = RngM.olustur(tohum ^ 0x5eed);
  const idler = [Dunya.oyuncuEkle(d), Dunya.oyuncuEkle(d), Dunya.oyuncuEkle(d)];
  const ozetler = [], tutuk = {};
  let ateslenen = 0, olay = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (let t = 0; t < tickSayisi; t++) {
    const girdiler = {};
    for (const id of idler) {
      const g = tutuk[id] && gr.sonraki() < 0.7 ? tutuk[id] : { hx: gr.tam(256) - 128, hy: gr.tam(256) - 128, aci: gr.tam(65536), dugme: gr.sonraki() < 0.5 ? 1 : 0 };
      tutuk[id] = g; girdiler[id] = g;
    }
    const m0 = d.mermiler.length;
    Dunya.adim(d, girdiler, 1 / 30);
    ateslenen += Math.max(0, d.mermiler.length - m0);
    for (const o of d.olaylar) olay[o.tur]++;
    if ((t + 1) % 100 === 0) ozetler.push(Dunya.ozet(d));
  }
  return { ozetler, son: Dunya.ozet(d), ateslenen, olay, hayalet: d.hayaletler.length, tick: d.tick, rngDurum: d.r.yaz() };
}
globalThis.__srv2Senaryo = senaryo;
{
  const a = senaryo(D, Rng, 777, 1800), b = senaryo(D, Rng, 777, 1800), c = senaryo(D, Rng, 778, 1800);
  sina(`belirlenimlilik: aynı tohum + girdi dizisi → iki koşuda aynı özet (${a.ozetler.length} ara özet + son ${a.son}); farklı tohum farklı`, () => {
    assert.deepEqual(a.ozetler, b.ozetler); assert.equal(a.son, b.son); assert.notEqual(a.son, c.son);
  });
  sina(`belirlenimlilik: senaryo kodu gerçekten çalıştırıyor (60 sn: ateş ${a.ateslenen}, hayalet öldü ${a.olay[1]}, oyuncu vuruldu ${a.olay[2]}, öldü ${a.olay[3]}, canlandı ${a.olay[4]}, sonda hayalet ${a.hayalet})`, () => {
    assert.ok(a.ateslenen > 30 && a.olay[1] > 0 && a.olay[2] > 0, JSON.stringify(a.olay));
  });
  sina('rng: durum yaz/yükle ile akış kaldığı yerden sürer; tohumdan() kararlı; [0,1) aralığı', () => {
    const r1 = Rng.olustur(42), x = []; for (let i = 0; i < 10; i++) x.push(r1.sonraki());
    const d = r1.yaz(), y = []; for (let i = 0; i < 10; i++) y.push(r1.sonraki());
    const r2 = Rng.olustur(1); r2.yukle(d); const z = []; for (let i = 0; i < 10; i++) z.push(r2.sonraki());
    assert.deepEqual(y, z); assert.notDeepEqual(x, y);
    assert.equal(Rng.tohumdan('ABCD'), Rng.tohumdan('ABCD')); assert.notEqual(Rng.tohumdan('ABCD'), Rng.tohumdan('ABCE'));
    const r3 = Rng.olustur(7); for (let i = 0; i < 10000; i++) { const v = r3.sonraki(); assert.ok(v >= 0 && v < 1); }
    assert.equal(Rng.olustur(1).sonraki(), 0.6270739405881613); // mulberry32 bilinen ilk çıktı (motorlar arası aynı)
  });
  sina('dünya: bir oyuncu ölünce canlanır, hasar 1,2 sn dokunulmazlıkla sınırlı, yeni oyuncu kimliği benzersiz', () => {
    const d = D.olustur({ tohum: 5, engeller: [] });
    const id = D.oyuncuEkle(d), id2 = D.oyuncuEkle(d); assert.notEqual(id, id2);
    const p = D.oyuncuBul(d, id);
    d.hayaletler.push({ id: 900, x: p.x, y: p.y, r: 22, hp: 1, maxHp: 1, hiz: 0, gezAci: 0, gezBitis: 0 });
    D.adim(d, {}, 1 / 30); assert.equal(p.hp, 2); assert.ok(p.dokunulmaz > 1.1);
    for (let i = 0; i < 20; i++) D.adim(d, {}, 1 / 30); assert.equal(p.hp, 2); // 0,67 sn: dokunulmaz
    for (let i = 0; i < 60; i++) D.adim(d, {}, 1 / 30); assert.ok(p.hp <= 1);   // 1,2 sn geçti: yeniden vurur
  });
}

// ================= 3) sabit adım =================
const adimSonuc = {};
{
  const kos = (ad, dtler) => {
    const d = D.olustur({ tohum: 9, engeller: [], sabitler: { dunyaW: 8000, hayaletEnFazlaBaz: 0, hayaletEnFazlaBolum: 0, hayaletEnFazlaTavan: 0 } });
    const id = D.oyuncuEkle(d), p = D.oyuncuBul(d, id), x0 = p.x;
    const sa = SabitAdim.olustur({ adim: 1 / 30, enFazlaAdim: 5 });
    let oyunX = x0, gecen = 0; // oyundaki gibi değişken dt (kareTempoDt kırpması 0,05): aynı süre
    let adim = 0;
    for (const dt of dtler) {
      const n = sa.ilerle(dt);
      for (let i = 0; i < n; i++) { D.adim(d, { [id]: { hx: 127, hy: 0, aci: 0, dugme: 0 } }, 1 / 30); adim++; }
      oyunX += V * Math.min(0.05, dt); gecen += dt;
    }
    adimSonuc[ad] = { adim, dx: p.x - x0, hiz: (p.x - x0) / (adim / 30), sure: gecen, oyunDx: oyunX - x0 };
  };
  const seri = (hz) => Array.from({ length: Math.round(5 * hz) }, () => 1 / hz);
  kos('60 Hz', seri(60)); kos('30 Hz', seri(30)); kos('20 Hz', seri(20));
  { // düzensiz: 4-60 ms rastgele kareler, toplam tam 5,0 sn
    const r = Rng.olustur(2026), dt = []; let top = 0;
    while (top < 5) { let v = r.aralik(0.004, 0.06); if (top + v > 5) v = 5 - top; dt.push(v); top += v; }
    kos('düzensiz', dt);
  }
  const ad = Object.keys(adimSonuc);
  sina('sabit adım: ' + ad.map((k) => `${k}: ${adimSonuc[k].adim} adım, Δx ${f1(adimSonuc[k].dx)} px, ${f1(adimSonuc[k].hiz)} px/sn`).join(' | '), () => {
    for (const k of ad) {
      const s = adimSonuc[k];
      assert.ok(s.adim === 149 || s.adim === 150, `${k}: ${s.adim} adım`);          // 5 sn × 30 Hz (kalan kesir bir sonraki karede)
      assert.ok(Math.abs(s.hiz - V) < 1e-6, `${k}: ${s.hiz} px/sn`);              // birim/sn korunur
      assert.ok(Math.abs(s.dx - 5 * V) <= V / 30 + 1e-6, `${k}: Δx ${s.dx}`);       // 5 sn'lik yol ± bir adım
    }
    const dxler = ad.map((k) => adimSonuc[k].dx);
    assert.ok(Math.max(...dxler) - Math.min(...dxler) <= V / 30 + 1e-6, 'kare hızları arası fark en çok bir adım');
  });
  sina('sabit adım: yakalama sınırı (tek karede 2 sn gecikme → en çok 5 adım, kalan atılır) ve 0,25 sn tek kare kırpması', () => {
    const sa = SabitAdim.olustur({ adim: 1 / 30, enFazlaAdim: 5, enBuyukKare: 0.25 });
    assert.equal(sa.ilerle(2), 5); assert.ok(sa.dusenAdim >= 2); assert.ok(sa.alfa >= 0 && sa.alfa < 1);
    assert.equal(sa.ilerle(0), 0);
    assert.equal(sa.ilerle(-1), 0); assert.equal(sa.ilerle(NaN), 0);
    const sb = SabitAdim.olustur({ adim: 1 / 30 }); let t = 0; for (let i = 0; i < 300; i++) t += sb.ilerle(1 / 60); assert.ok(t === 149 || t === 150, 't=' + t);
    const sc = SabitAdim.olustur({ adim: 1 / 30 }); sc.ilerle(1 / 60); assert.ok(Math.abs(sc.alfa - 0.5) < 1e-6);
  });
}

// ================= 4) game.js kaynak metninden karşılaştırma =================
const OYUN = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
const S = D.varsayilanSabitler();
const tablo = [];
{
  const al = (re, ad) => { const m = re.exec(OYUN); if (!m) throw new Error(`game.js'te bulunamadı: ${ad}`); return m; };
  const spawnGovde = OYUN.slice(OYUN.indexOf('function spawnGhost'), OYUN.indexOf('function spawnGhost') + 9000);
  const kinkin = al(/kinkin: \{\s*name: "Kinkin",[\s\S]*?baseSpeed: SBT\.avciHiz\.(\w+) \/ 60,[^\n]*\n\s*baseDamage: ([\d.]+),\s*baseFireDelay: (\d+),/, 'Kinkin');
  const hizCarpan = al(/speed: stats\.speed \* (\d+)/, 'stats.speed * 60');
  const hizYuzde0 = al(/hizYuzde: \[(\d+),/, 'hizYuzde');
  const satir = (ad, oyun, cek, birim, kaynak) => tablo.push({ ad, oyun, cek, birim, kaynak, esit: Math.abs(oyun - cek) < 1e-9 });
  satir('oyuncu yürüme hızı (Kinkin)', Sbt.avciHiz[kinkin[1]] / 60 * Number(hizCarpan[1]) * (1 + Number(hizYuzde0[1]) / 100), S.oyuncuHiz, 'px/sn', 'sabitler.js avciHiz.normal');
  satir('oyuncu yarıçapı', (al(/r: SBT\.oyuncuYaricap,\s*hp: save\.extraHeart/, 'oyuncu r'), Sbt.oyuncuYaricap), S.oyuncuYaricap, 'px', 'player.r');
  satir('oyuncu ölü bölge', (al(/if \(mag > SBT\.oluBolge && \(isSpectator/, 'ölü bölge'), Sbt.oluBolge), S.oluBolge, '', 'mag > 0.15');
  satir('oyuncu dokunulmazlığı', (al(/game\.player\.hp--;\s*game\.player\.invuln = SBT\.dokunulmazSn/, 'invuln'), Sbt.dokunulmazSn), S.dokunulmazSn, 'sn', 'damagePlayer');
  satir('dünya kenarı payı', (al(/game\.player\.x = Math\.max\(SBT\.kenar, Math\.min\(game\.worldW - SBT\.kenar/, 'kenar'), Sbt.kenar), S.kenar, 'px', 'hayalet kipi kenar kırpması');
  satir('ateş aralığı (Kinkin)', Number(kinkin[3]) / 1000, S.atesBeklemeSn, 'sn', 'baseFireDelay 600 ms');
  satir('mermi hasarı (Kinkin)', Number(kinkin[2]), S.mermiHasar, '', 'baseDamage');
  satir('mermi hızı (silahsız)', (al(/const speed = gun \? gun\.speed : SBT\.mermiHiz;/, 'mermi hız'), Sbt.mermiHiz), S.mermiHiz, 'px/sn', 'fireProjectile');
  satir('mermi ömrü', (al(/life: \(gun && gun\.life\) \|\| \(homing \? [\d.]+ : SBT\.mermiOmur\)/, 'mermi ömür'), Sbt.mermiOmur), S.mermiOmur, 'sn', 'fireProjectile');
  satir('mermi duvar yarıçapı', (al(/collidesWalls\(p\.x, p\.y, SBT\.mermiDuvarYaricap\)/, 'mermi duvar'), Sbt.mermiDuvarYaricap), S.mermiDuvarYaricap, 'px', 'mermi döngüsü');
  satir('mermi vuruş payı (g.r + …)', (al(/Math\.hypot\(p\.x - g\.x, p\.y - g\.y\) < g\.r \+ SBT\.mermiVurusPay\) \{\s*let _elitPd/, 'vuruş payı'), Sbt.mermiVurusPay), S.mermiVurusPay, 'px', 'hayalete vurma');
  satir('hayalet yarıçapı', (al(/x, y, r: SBT\.hayaletYaricap,\s*speed: isShooter/, 'hayalet r'), Sbt.hayaletYaricap), S.hayaletYaricap, 'px', 'spawnGhost');
  const hizSatir = al(/Math\.min\(DENGE\.hayaletHizTavan, \((\d+) \+ game\.level \* (\d+)\) \* HIZ_ORAN\)/, 'hayalet hız');
  satir('hayalet taban hızı sabiti', Number(hizSatir[1]) * O, S.hayaletHizTaban, 'px/sn', '50 + L × 6');
  satir('hayalet hızı bölüm çarpanı', Number(hizSatir[2]) * O, S.hayaletHizBolum, 'px/sn/bölüm', '');
  satir('hayalet hız tavanı', Number(al(/hayaletHizTavan:\s*(\d+) \* HIZ_ORAN,/, 'hız tavanı')[1]) * O, S.hayaletHizTavan, 'px/sn', 'DENGE');
  satir('hayalet hız rastgeleliği', Number(al(/const speed = hizTaban \+ Math\.random\(\) \* (\d+) \* HIZ_ORAN/, 'hız rnd')[1]) * O, S.hayaletHizRastgele, 'px/sn', '+ rnd × 20');
  satir('hayalet canı (bölüm başına kademe)', Number(al(/const tier = 1 \+ Math\.floor\(game\.level \/ (\d+)\)/, 'tier')[1]), S.hayaletCanBolumBasi, 'bölüm', 'hp = 1 + ⌊L/3⌋');
  const dg = al(/Math\.max\(0\.25, ([\d.]+) - game\.level \* ([\d.]+)\)/, 'doğum aralığı');
  satir('doğum aralığı tabanı', Number(dg[1]), S.dogumAralikBaz, 'sn', '0.8 − L × 0.06 (en az 0.25)');
  satir('doğum aralığı azalması', Number(dg[2]), S.dogumAralikAzalma, 'sn/bölüm', '');
  const ef = al(/Math\.min\((\d+), (\d+) \+ game\.level \* (\d+)\);/, 'en fazla hayalet');
  satir('en fazla hayalet tavanı', Number(ef[1]), S.hayaletEnFazlaTavan, '', 'min(40, 12 + L × 4)');
  satir('en fazla hayalet tabanı', Number(ef[2]), S.hayaletEnFazlaBaz, '', '');
  satir('en fazla hayalet bölüm çarpanı', Number(ef[3]), S.hayaletEnFazlaBolum, '', '');
  satir('doğum kenar payı', Number(/const margin = (\d+);/.exec(spawnGovde)[1]), S.dogumKenar, 'px', 'spawnGhost margin');
  satir('doğum uzaklığı (oyuncuya)', Number(al(/const HAYALET_DOGUM_UZAKLIK = (\d+);/, 'doğum uzaklığı')[1]), S.dogumUzaklik, 'px', '');
  satir('doğum deneme sayısı', Number(/for \(let deneme = 0; deneme < (\d+); deneme\+\+\)/.exec(spawnGovde)[1]), S.dogumDeneme, '', '');
  const wd = al(/g\.wanderUntil = now \+ (\d+) \+ Math\.random\(\) \* (\d+)/, 'dolaşma');
  satir('dolaşma süresi tabanı', Number(wd[1]) / 1000, S.gezinmeAlt, 'sn', '800 ms + rnd × 1400 ms');
  satir('dolaşma süresi aralığı', Number(wd[2]) / 1000, S.gezinmeAralik, 'sn', '');
  const dw = al(/worldW: SBT\.dunyaW,\s*worldH: SBT\.dunyaH,/, 'dünya');
  satir('dünya genişliği (klasik harita)', (dw, Sbt.dunyaW), S.dunyaW, 'px', 'game.worldW (yolculukta 7200 × 1000)');
  satir('dünya yüksekliği (klasik harita)', (dw, Sbt.dunyaH), S.dunyaH, 'px', '');
  sina('sabitler.js: 11 ortak değer değişmedi', () => { const { hizOran, avciHiz, bossUyariEk, bossSeyrek, ...ortak } = Sbt; assert.deepEqual(ortak, { dunyaW: 1600, dunyaH: 1200, kenar: 20, oyuncuYaricap: 22, oluBolge: 0.15, dokunulmazSn: 1.2, mermiHiz: 480, mermiOmur: 1.5, mermiDuvarYaricap: 4, mermiVurusPay: 6, hayaletYaricap: 22 }); });
  const bas = tablo.filter((t) => !t.esit);
  globalThis.__srv2Tablo = tablo;
  sina(`kaynak metni karşılaştırması: ${tablo.length} değerin ${tablo.length - bas.length}'i game.js ile aynı`, () => { assert.deepEqual(bas.map((t) => `${t.ad}: oyun ${t.oyun} ≠ çekirdek ${t.cek}`), []); });
  sina('oyuncu hız hilesi koruması: köşegen (127,127) ve (-128,-128) hızı ayarlı hızı aşmaz; ölü bölge 0,15', () => {
    for (const [hx, hy] of [[127, 127], [-128, -128], [127, -128], [90, 90], [-128, 0], [0, 127]]) {
      const o = { x: 4000, y: 600, r: 22 }, s = { ...S, dunyaW: 8000 };
      D.oyuncuHareket(s, [], o, hx, hy, 1 / 30);
      assert.ok(Math.hypot(o.x - 4000, o.y - 600) <= V / 30 + 1e-9, `(${hx},${hy}) adım ${Math.hypot(o.x - 4000, o.y - 600)}`);
    }
    const o = { x: 100, y: 100, r: 22 }; D.oyuncuHareket(S, [], o, 15, 0, 1 / 30); assert.equal(o.x, 100); // 15/127 = 0,118 < 0,15
    D.oyuncuHareket(S, [], o, 20, 0, 1 / 30); assert.ok(o.x > 100); // 0,157 > 0,15: analog: hız ∝ eğim
  });
  sina('duvar çarpışması: dikdörtgen engelden geçilmez, eksen eksen kayar, dünya kenarında durur', () => {
    const eng = [{ x: 500, y: 0, w: 40, h: 1200 }];
    const o = { x: 440, y: 600, r: 22 };
    for (let i = 0; i < 60; i++) D.oyuncuHareket(S, eng, o, 127, 60, 1 / 30);
    assert.ok(o.x <= 500 - 22 + 1e-6, 'x ' + o.x); assert.ok(o.y > 600 + 100 * O, 'duvar boyunca kaydı: y ' + o.y);
    const k = { x: 100, y: 100, r: 22 }; for (let i = 0; i < 100; i++) D.oyuncuHareket(S, [], k, -127, -127, 1 / 30);
    assert.equal(k.x, S.kenar); assert.equal(k.y, S.kenar);
  });
}


// ================= 4b) oda.js süreç içi (sahte saat; ağ yok) =================
const odaOlc = {};
{
  const { Oda } = require('../sunucu/oda.js');
  const odaKur = (secenek = {}) => {
    let t = 0, tik = null, kapandi = 0;
    const alinan = new Map();
    const oda = new Oda({ kimlik: 'sinama', simdi: () => t, zamanlayici: { kur: (f) => { tik = f; return 1; }, kaldir: () => { tik = null; } }, tohum: 4242,
      gonder: (id, u8) => { if (!alinan.has(id)) alinan.set(id, []); alinan.get(id).push(u8); }, kapaninca: () => { kapandi++; }, ...secenek });
    const k = { oda, alinan, ilerle: (ms) => { for (let x = 0; x < ms / 16; x++) { t += 16; if (tik) tik(); } }, saatAt: (ms) => { t += ms; }, kapandi: () => kapandi, tikVar: () => tik !== null };
    k.katil = (sabitSurum = D.SABITLER_SURUMU) => { let red = 0; const id = oda.katil({}, P.katilOku(P.katilYaz({ sabitSurum, karakter: 0 })), (kod) => { red = kod; }); return { id, red }; };
    return k;
  };
  // 1) delta açık/kapalı bayt karşılaştırması (aynı tohum, 4 oyuncu: ikisi durur, ikisi yürür, 30 sn)
  const kos = (delta) => {
    const k = odaKur({ delta });
    const ids = [0, 1, 2, 3].map(() => k.katil().id);
    let sira = 0;
    for (let ms = 0; ms < 30000; ms += 32) {
      sira = (sira + 1) & 0xffff;
      const yon = Math.floor(ms / 2000) % 4;
      for (const [i, id] of ids.entries()) {
        const hx = i < 2 ? 0 : [127, 0, -127, 0][yon], hy = i < 2 ? 0 : [0, 127, 0, -127][yon];
        k.oda.mesaj(id, P.girdiYaz([{ sira, istemciTick: sira, hx, hy, aci: 0, dugme: 0 }]));
      }
      k.ilerle(32);
    }
    const st = k.oda.istatistik;
    return { bSn: st.goruntuBayt / 30, gSn: st.goruntu / 30, ort: st.goruntuBayt / st.goruntu, hayalet: k.oda.dunya.hayaletler.length, ozet: k.oda.ozet() };
  };
  const dAcik = kos(true), dKapali = kos(false);
  odaOlc.delta = { acik: dAcik, kapali: dKapali };
  sina(`oda.js delta: 4 oyuncu (2 durur, 2 yürür) + hayaletler, 30 sn: delta AÇIK ${f1(dAcik.bSn)} B/sn (${f1(dAcik.ort)} B/görüntü), KAPALI ${f1(dKapali.bSn)} B/sn (${f1(dKapali.ort)} B/görüntü); ${f1(dAcik.gSn)} görüntü/sn; aynı girdiyle aynı dünya özeti`, () => {
    assert.ok(dAcik.gSn >= 19 && dAcik.gSn <= 21, 'görüntü/sn ' + dAcik.gSn); assert.equal(dAcik.ozet, dKapali.ozet); assert.ok(dAcik.bSn < dKapali.bSn, 'delta kazanç yok');
  });
  // 2) girdi seli: saniyede binlerce girdi → işlenen adım sayısı geçen tick sayısını aşamaz
  {
    const k = odaKur(), { id } = k.katil(); const p = D.oyuncuBul(k.oda.dunya, id);
    k.oda.dunya.engeller.length = 0; k.oda.dunya.s.dunyaW = 20000; p.x = 10000;
    const x0 = p.x; let sira = 0;
    for (let ms = 0; ms < 3000; ms += 16) {
      const liste = []; for (let j = 0; j < 8; j++) liste.push({ sira: ++sira & 0xffff, istemciTick: 0, hx: 127, hy: 0, aci: 0, dugme: 0 });
      for (let n = 0; n < 6; n++) { k.oda.mesaj(id, P.girdiYaz(liste.map((g) => ({ ...g, sira: ++sira & 0xffff })))); }
      k.ilerle(16);
    }
    const adim = k.oda.istatistik.adim, dx = p.x - x0;
    odaOlc.sel = { adim, dx, reddedilen: k.oda.istatistik.reddedilenGirdi };
    sina(`oda.js girdi seli: 3 sn'de ${sira} girdi (≈ ${Math.round(sira / 3)}/sn) → ${adim} adım işlendi, yol ${f1(dx)} px ≤ ${f1(adim * V / 30)} (adım sayısı × adım boyu); ${k.oda.istatistik.reddedilenGirdi} girdi kuyruktan atıldı`, () => {
      assert.ok(dx <= adim * V / 30 + 1e-6 && dx > 0, `dx ${dx}`); assert.ok(adim <= 91 + 1, 'adım ' + adim);
    });
  }
  // 3) girdi kesilirse son girdi en çok 6 tick tekrarlanır, sonra oyuncu durur
  {
    const k = odaKur(), { id } = k.katil(); const p = D.oyuncuBul(k.oda.dunya, id); k.oda.dunya.engeller.length = 0; k.oda.dunya.s.dunyaW = 20000; p.x = 10000;
    k.oda.mesaj(id, P.girdiYaz([{ sira: 1, istemciTick: 1, hx: 127, hy: 0, aci: 0, dugme: 0 }]));
    const x0 = p.x; k.ilerle(300); const d1 = p.x - x0; k.ilerle(1500); // 10 sn sessizlik zaman aşımına yakın: oyuncu atılmasın diye mesaj atıyoruz
    sina(`oda.js girdi kesilince: 1 girdi + sessizlik → oyuncu ${f1(d1)} px gitti (≤ 7 adım = ${f1(7 * V / 30)}), sonra durdu`, () => { assert.ok(d1 <= 7 * V / 30 + 1e-6 && d1 > 0); assert.equal(p.x - x0, d1); });
  }
  // 4) yaşam döngüsü: RED(SURUM), RED(DOLU), zaman aşımı, boş oda kapanır
  {
    const k = odaKur();
    const kotu = k.katil(99), a = [];
    for (let i = 0; i < 6; i++) a.push(k.katil());
    const dolu = k.katil();
    sina(`oda.js katılma: yanlış sabit sürümü RED(${kotu.red}=SURUM), 7. oyuncu RED(${dolu.red}=DOLU), ilk 6 katıldı`, () => { assert.equal(kotu.red, P.RED.SURUM); assert.equal(kotu.id, null); assert.equal(dolu.red, P.RED.DOLU); assert.ok(a.every((x) => x.id)); assert.equal(k.oda.oyuncuSayisi(), 6); });
    for (let i = 0; i < 5; i++) k.oda.ayril(a[i].id);
    const sure = k.kapandi();
    sina('oda.js: 5 oyuncu ayrılınca oda sürer; zaman aşımında (10 sn sessizlik) son oyuncu atılır ve oda kapanır, zamanlayıcı durur', () => {
      assert.equal(sure, 0); assert.ok(k.tikVar());
      k.saatAt(11000); k.ilerle(16);
      assert.equal(k.oda.oyuncuSayisi(), 0); assert.equal(k.kapandi(), 1); assert.ok(!k.tikVar());
    });
  }
}

// ================= çekirdek ölçümleri (sim içinde, oyunla aynı biçimde) =================
const cekOlc = {};
{
  // oyuncu: 1 sn düz yürüyüş (30 adım)
  const d = D.olustur({ tohum: 3, engeller: [], sabitler: { dunyaW: 8000, hayaletEnFazlaBaz: 0, hayaletEnFazlaBolum: 0, hayaletEnFazlaTavan: 0 } });
  const id = D.oyuncuEkle(d), p = D.oyuncuBul(d, id), x0 = p.x;
  for (let i = 0; i < 30; i++) D.adim(d, { [id]: { hx: 127, hy: 0, aci: 0, dugme: 0 } }, 1 / 30);
  cekOlc.oyuncu = p.x - x0;
  // hayalet: oyuncu dururken, açık alanda 1 sn kovalama (hız = g.hiz)
  const d2 = D.olustur({ tohum: 3, engeller: [], sabitler: { dunyaW: 8000, hayaletEnFazlaBaz: 0, hayaletEnFazlaBolum: 0, hayaletEnFazlaTavan: 0 } });
  const id2 = D.oyuncuEkle(d2), p2 = D.oyuncuBul(d2, id2);
  d2.hayaletler.push({ id: 900, x: p2.x + 600, y: p2.y, r: 22, hp: 1, maxHp: 1, hiz: 56, gezAci: 0, gezBitis: 0 });
  const gx0 = d2.hayaletler[0].x;
  for (let i = 0; i < 30; i++) D.adim(d2, {}, 1 / 30);
  cekOlc.hayalet = gx0 - d2.hayaletler[0].x; cekOlc.hayaletHiz = 56;
  // mermi: ateş + 15 adım (ilk adım doğduğu karede durur)
  const d3 = D.olustur({ tohum: 3, engeller: [], sabitler: { dunyaW: 8000, hayaletEnFazlaBaz: 0, hayaletEnFazlaBolum: 0, hayaletEnFazlaTavan: 0 } });
  const id3 = D.oyuncuEkle(d3), p3 = D.oyuncuBul(d3, id3);
  D.adim(d3, { [id3]: { hx: 0, hy: 0, aci: 0, dugme: 1 } }, 1 / 30);
  const b = d3.mermiler[0], bx0 = b.x, hizB = Math.hypot(b.vx, b.vy);
  for (let i = 0; i < 14; i++) D.adim(d3, { [id3]: { hx: 0, hy: 0, aci: 0, dugme: 0 } }, 1 / 30);
  cekOlc.mermiHiz = hizB; cekOlc.mermiYol = b.x - bx0; cekOlc.mermiAdim = 14;
  // ilk spawn hız aralığı (bölüm 1: 56 + [0, 20))
  const d4 = D.olustur({ tohum: 11, engeller: [] }); D.oyuncuEkle(d4);
  for (let i = 0; i < 400; i++) D.adim(d4, {}, 1 / 30);
  const hizlar = d4.hayaletler.map((g) => g.hiz); cekOlc.hizAraligi = [Math.min(...hizlar), Math.max(...hizlar)];
  sina(`çekirdek ölçümü: oyuncu ${f1(cekOlc.oyuncu)} px/sn, hayalet kovalama ${f1(cekOlc.hayalet)} px/sn (g.hiz ${cekOlc.hayaletHiz}), mermi ${f1(cekOlc.mermiHiz)} px/sn (14 adımda ${f1(cekOlc.mermiYol)} px); doğan hayalet hızları ${f1(cekOlc.hizAraligi[0])}-${f1(cekOlc.hizAraligi[1])} (beklenen ${f1(56 * O)}-${f1(76 * O)})`, () => {
    assert.ok(Math.abs(cekOlc.oyuncu - V) < 1e-6); assert.ok(Math.abs(cekOlc.hayalet - 56) < 1e-6);
    assert.ok(Math.abs(cekOlc.mermiHiz - 480) < 1e-6); assert.ok(Math.abs(cekOlc.mermiYol - 480 / 30 * 14) < 1e-6);
    assert.ok(cekOlc.hizAraligi[0] >= 56 * O - 1e-9 && cekOlc.hizAraligi[1] < 76 * O && hizlar.length >= 8, hizlar.length + ' hayalet');
  });
}

// ================= 5) gerçek oyundan ölçüm =================
const oyunOlc = {};
const PW = process.env.PLAYWRIGHT_MODULE;
if (PW) {
  const { chromium } = await import(pathToFileURL(PW).href);
  const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.glb': 'model/gltf-binary' };
  const sunucu = http.createServer((q, r) => {
    const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
    if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  let b = null;
  try {
    b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--enable-unsafe-swiftshader'] });
    const p = await b.newPage({ viewport: { width: 1333, height: 747 } });
    const hatalar = []; p.on('pageerror', (e) => hatalar.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
    await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
    await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
    await p.waitForFunction(() => typeof startGame === 'function' && typeof cozKarar === 'function', null, { timeout: 30000 });
    await p.evaluate(() => startGameParcali());
    await p.waitForFunction(() => game.running && !game._yukle, null, { timeout: 120000 });
    const o = await p.evaluate(() => {
      const out = { yolculuk: typeof yolculukAcik === 'function' && yolculukAcik(), dunya: [game.worldW, game.worldH], level: game.level };
      const temiz = () => { game.paused = false; game._hitStopUntil = 0; game.walls = []; game.waters = []; game.ghosts = []; game.projectiles = []; game.enemyProjectiles = []; game.particles = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9; game.player.invuln = 1e9; game.player.hp = game.player.maxHp; game.inputDir = { x: 0, y: 0 }; };
      let now = performance.now();
      const kos = (n, dt) => { for (let i = 0; i < n; i++) { now += dt * 1000; update(dt, now); } };
      // oyuncu: 1 sn, farklı dt'lerle (hepsi aynı px/sn olmalı: oyun dt'ye göre ilerler)
      out.oyuncu = {};
      for (const [ad, dt] of [['60', 1 / 60], ['30', 1 / 30], ['20', 1 / 20]]) {
        temiz(); game.player.x = 400; game.player.y = 600; const x0 = game.player.x; game.inputDir = { x: 1, y: 0 };
        kos(Math.round(1 / dt), dt); out.oyuncu[ad] = game.player.x - x0; game.inputDir = { x: 0, y: 0 };
      }
      out.oyuncuHiz = game.player.speed; out.oyuncuR = game.player.r;
      // köşegen: oyun (1,1) girdisini birim vektöre kırpar
      temiz(); game.player.x = 400; game.player.y = 400; game.inputDir = { x: 1, y: 1 }; kos(30, 1 / 30); out.kosegen = Math.hypot(game.player.x - 400, game.player.y - 400); game.inputDir = { x: 0, y: 0 };
      // hayalet kovalama (açık alan; hedef duruyor)
      out.hayalet = {};
      for (const [ad, dt] of [['60', 1 / 60], ['30', 1 / 30], ['20', 1 / 20]]) {
        temiz(); game.player.x = 400; game.player.y = 600; spawnGhost(); const g = game.ghosts[0]; g.cikis = 0; g.x = 1000; g.y = 600; game.ghosts = [g];
        const x0 = g.x; kos(Math.round(1 / dt), dt); out.hayalet[ad] = { yol: x0 - g.x, hiz: g.speed }; out.hayaletR = g.r; out.hayaletHp = g.hp;
      }
      // mermi: fireProjectile → hız, ömür, 14 adımlık yol
      temiz(); game.player.x = 400; game.player.y = 600; spawnGhost(); const gh = game.ghosts[0]; gh.cikis = 0; gh.x = 900; gh.y = 600; gh.speed = 0; game.ghosts = [gh];
      game.player.gun = ''; fireProjectile(gh); const m = game.projectiles[0];
      out.mermiHiz = Math.hypot(m.vx, m.vy); out.mermiOmur = m.life; out.mermiHasar = m.dmg; const mx0 = m.x, my0 = m.y;
      kos(15, 1 / 30); out.mermiYol = Math.hypot(m.x - mx0, m.y - my0); // ilk güncelleme doğduğu karede ilerletmez (yeni bayrağı): 15 adım = 14 hareket
      // kareTempoDt kırpması
      out.kareTempo = [kareTempoDt(0.02), kareTempoDt(0.0333), kareTempoDt(0.1), kareTempoDt(0.5)];
      return out;
    });
    Object.assign(oyunOlc, o, { hatalar });
    sina(`gerçek oyun (harita: ${o.yolculuk ? 'yolculuk ' + o.dunya.join('×') : 'klasik'}, bölüm ${o.level}): oyuncu ${f1(o.oyuncu['60'])}/${f1(o.oyuncu['30'])}/${f1(o.oyuncu['20'])} px/sn (dt 1/60, 1/30, 1/20), köşegen girdi ${f1(o.kosegen)}; hayalet ${f1(o.hayalet['30'].yol)} px/sn (g.speed ${f1(o.hayalet['30'].hiz)}; dt 1/60: ${f1(o.hayalet['60'].yol)}/${f1(o.hayalet['60'].hiz)}, 1/20: ${f1(o.hayalet['20'].yol)}/${f1(o.hayalet['20'].hiz)}); mermi ${f1(o.mermiHiz)} px/sn`, () => {
      for (const k of ['60', '30', '20']) assert.ok(Math.abs(o.oyuncu[k] - cekOlc.oyuncu) < 0.01, `oyuncu dt ${k}: ${o.oyuncu[k]} ≠ çekirdek ${cekOlc.oyuncu}`);
      assert.ok(Math.abs(o.kosegen - cekOlc.oyuncu) < 0.01, 'köşegen');
      for (const k of ['60', '30', '20']) assert.ok(Math.abs(o.hayalet[k].yol - o.hayalet[k].hiz) < 0.01, `hayalet dt ${k}: ${o.hayalet[k].yol} ≠ ${o.hayalet[k].hiz}`);
      assert.ok(Math.abs(o.mermiHiz - cekOlc.mermiHiz) < 1e-6 && Math.abs(o.mermiYol - cekOlc.mermiYol) < 1e-6, `mermi ${o.mermiHiz}/${o.mermiYol} ≠ çekirdek ${cekOlc.mermiHiz}/${cekOlc.mermiYol}`);
      assert.equal(o.oyuncuR, S.oyuncuYaricap); assert.equal(o.hayaletR, S.hayaletYaricap); assert.equal(o.mermiOmur, S.mermiOmur);
    });
    sina('gerçek oyun: sayfa hatası yok', () => assert.deepEqual(hatalar, []));
  } catch (e) {
    sina('gerçek oyundan ölçüm çalıştırılamadı', () => { throw e; });
  } finally {
    if (b) await b.close();
    sunucu.close();
  }
} else {
  sonuclar.push('- gerçek oyundan ölçüm ATLANDI (PLAYWRIGHT_MODULE yok)');
}

// ================= 6) yeni kodda Math.random yok =================
{
  const yasak = 'Math' + '.random';
  const dosyalar = [];
  const gez = (dizin, uzanti) => { for (const a of fs.readdirSync(dizin, { withFileTypes: true })) { if (a.name === 'node_modules' || a.name === '.wrangler') continue; const y = path.join(dizin, a.name); if (a.isDirectory()) gez(y, uzanti); else if (uzanti.test(a.name)) dosyalar.push(y); } };
  gez(path.join(WWW, 'cekirdek'), /\.js$/); gez(path.join(KOK, 'sunucu'), /\.(m?js|html)$/);
  dosyalar.push(path.join(KOK, 'test', 'srv1.test.mjs'), path.join(KOK, 'test', 'srv2.test.mjs'));
  const yorumsuz = (m) => m.replace(/^\s*\/\/.*$/gm, '').replace(/([^:'"`])\/\/.*$/gm, '$1');
  sina(`${dosyalar.length} yeni dosyada ${yasak} yok; çekirdekte Date/performance/window/document/zamanlayıcı kullanımı yok`, () => {
    for (const f of dosyalar) { if (!fs.existsSync(f)) continue; assert.ok(!yorumsuz(fs.readFileSync(f, 'utf8')).includes(yasak), `${f} içinde ${yasak}`); }
    for (const f of fs.readdirSync(path.join(WWW, 'cekirdek')).map((x) => path.join(WWW, 'cekirdek', x))) {
      const m = yorumsuz(fs.readFileSync(f, 'utf8'));
      for (const k of [/Date/, /performance/, /window/, /document/, /setTimeout/, /setInterval/]) assert.ok(!k.test(m), `${path.basename(f)}: ${k}`);
    }
  });
  sina('çekirdek dosyaları LF ve UTF-8 (CRLF yok)', () => {
    for (const f of [...dosyalar, path.join(WWW, 'cekirdek', 'rng.js')]) { if (!fs.existsSync(f)) continue; assert.ok(!fs.readFileSync(f, 'utf8').includes('\r'), `CRLF: ${f}`); }
  });
}

// ================= çıktı =================
console.log(sonuclar.join('\n'));
console.log('\nKARŞILAŞTIRMA TABLOSU (game.js kaynak metni ↔ çekirdek sabitleri)');
console.log('| parametre | game.js | çekirdek | birim | oyundaki yer |');
for (const t of tablo) console.log(`| ${t.ad} | ${t.oyun} | ${t.cek} | ${t.birim} | ${t.kaynak} ${t.esit ? '' : ' << FARK'}|`);
if (oyunOlc.oyuncu) {
  console.log('\nGERÇEK OYUN ÖLÇÜMÜ (update() doğrudan, açık alan)');
  console.log(`| ölçüm | gerçek oyun | çekirdek |\n| oyuncu px/sn (dt 1/60, 1/30, 1/20) | ${f3(oyunOlc.oyuncu['60'])} / ${f3(oyunOlc.oyuncu['30'])} / ${f3(oyunOlc.oyuncu['20'])} | ${f3(cekOlc.oyuncu)} |`);
  console.log(`| hayalet px/sn, dt 1/60 · 1/30 · 1/20 (yol / g.speed) | ${['60', '30', '20'].map((k) => f3(oyunOlc.hayalet[k].yol) + '/' + f3(oyunOlc.hayalet[k].hiz)).join(' · ')} | yol = g.hiz (${cekOlc.hayaletHiz}/${cekOlc.hayaletHiz}) |`);
  console.log(`| mermi px/sn | ${f3(oyunOlc.mermiHiz)} | ${f3(cekOlc.mermiHiz)} |`);
  console.log(`| mermi: ateşten sonra 14 hareket adımında yol (px) | ${f3(oyunOlc.mermiYol)} | ${f3(cekOlc.mermiYol)} |`);
  console.log(`| kareTempoDt(0.02, 0.0333, 0.1, 0.5) | ${oyunOlc.kareTempo.map(f3).join(', ')} | sabit 1/30 |`);
}
console.log(`\nBAYT: ${JSON.stringify(globalThis.__srv2Boyut)}`);
const toplam = sonuclar.filter((s) => /^[✓✗]/.test(s)).length;
console.log(`\nSRV2: ${toplam - basarisiz}/${toplam} geçti`);
process.exit(basarisiz ? 1 : 0);
