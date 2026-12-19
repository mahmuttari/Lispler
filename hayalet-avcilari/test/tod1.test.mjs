// Hayalet Avcıları — TOD1: Dünya Turu nesne ödülleri (harita parçası 100+20n 💰 + ceil(n/10) 💎, her 10.da +5 💎; fener 3000 💰 + 15 💎; hatıra 25+5n 💰), yalnız ilk kez.
// Çalıştırma: node test/tod1.test.mjs   (PLAYWRIGHT_MODULE ve CHROMIUM ortam değişkenleri)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sonuclar = [];
async function sina(ad, fn) { try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }
const sunucu = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/') u = '/index.html';
  const dosya = path.join(WWW, u);
  if (!dosya.startsWith(WWW)) { res.writeHead(403); res.end(); return; }
  fs.readFile(dosya, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TUR[path.extname(dosya)] || 'application/octet-stream' }); res.end(d); });
});
await new Promise((r) => sunucu.listen(0, '127.0.0.1', r));
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
async function sayfaAc() {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const hatalar = [];
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|workers\.dev|oyundar\.net/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof damgaBas === 'function' && typeof hikayeHatiraTopla === 'function' && typeof turHaritaOdulu === 'function');
  return { p, ctx, hatalar };
}

const { p, ctx, hatalar } = await sayfaAc();
const tablo = await p.evaluate(() => {
  const h = [], ha = [];
  for (let n = 1; n <= 51; n++) { h.push(turHaritaOdulu(n)); ha.push(turHatiraOdulu(n)); }
  return { h, ha, son: ULKE_SAYISI };
});
await sina('a) harita ödülü artar: 1. ülke 120 💰 1 💎, 10. 300 💰 6 💎, 11. 320 💰 2 💎, 50. 1100 💰 10 💎, 51. fener 3000 💰 15 💎', () => {
  assert.equal(tablo.son, 51);
  assert.deepEqual(tablo.h[0], { para: 120, elmas: 1 });
  assert.deepEqual(tablo.h[9], { para: 300, elmas: 6 });
  assert.deepEqual(tablo.h[10], { para: 320, elmas: 2 });
  assert.deepEqual(tablo.h[49], { para: 1100, elmas: 10 });
  assert.deepEqual(tablo.h[50], { para: 3000, elmas: 15 });
  for (let i = 1; i < 50; i++) assert.ok(tablo.h[i].para > tablo.h[i - 1].para, 'para artmalı');
});
await sina('b) toplamlar: harita 33.500 💰 + 190 💎 (fener dahil), hatıra 7.905 💰', () => {
  assert.equal(tablo.h.reduce((a, o) => a + o.para, 0), 33500);
  assert.equal(tablo.h.reduce((a, o) => a + o.elmas, 0), 190);
  assert.equal(tablo.ha.reduce((a, o) => a + o.para, 0), 7905);
  assert.ok(tablo.ha.every((o, i) => o.elmas === 0 && o.para === 25 + 5 * (i + 1)));
});
const d = await p.evaluate(() => {
  save.dunyaTuru = { acik: 1, damgalar: {}, bitti: 0 }; save.para = 0; save.elmas = 0;
  const u10 = ulkeSirada(10), u51 = ulkeSirada(51);
  const a = damgaBas(u10.kod); const p1 = save.para, e1 = save.elmas;
  const b = damgaBas(u10.kod); const p2 = save.para, e2 = save.elmas;
  const c = damgaBas(u51.kod); const p3 = save.para, e3 = save.elmas;
  const kayit = JSON.parse(localStorage.getItem(SAVE_KEY));
  return { a, p1, e1, b, p2, e2, c, p3, e3, kp: kayit.para, ke: kayit.elmas };
});
await sina('c) damga: 10. ülke +300 💰 +9 💎 (3 damga + 1 + 5), ikinci kez ödül yok, fener +3000 💰 +18 💎, kayda yazıldı', () => {
  assert.deepEqual(d.a, { yeni: true, odul: { para: 300, elmas: 9 } }); assert.equal(d.p1, 300); assert.equal(d.e1, 9);
  assert.deepEqual(d.b, { yeni: false, odul: null }); assert.equal(d.p2, 300); assert.equal(d.e2, 9);
  assert.deepEqual(d.c, { yeni: true, odul: { para: 3000, elmas: 18 } }); assert.equal(d.p3, 3300); assert.equal(d.e3, 27);
  assert.equal(d.kp, 3300); assert.equal(d.ke, 27);
});
const h = await p.evaluate(() => {
  const k = hikayeKayit(); const u = ulkeSirada(7);
  delete k.hatiralar[u.kod]; save.para = 100;
  game.hatira = { kod: u.kod, x: 0, y: 0, simge: '🎁', ad: 'Deneme' };
  hikayeHatiraTopla(); const p1 = save.para; const toast1 = document.getElementById('toast').textContent;
  game.hatira = { kod: u.kod, x: 0, y: 0, simge: '🎁', ad: 'Deneme' };
  hikayeHatiraTopla(); const p2 = save.para;
  return { p1, p2, toast1, var: typeof hikayeKayit().hatiralar[u.kod] === 'number' };
});
await sina('d) hatıra: 7. ülke ilk toplanışta +60 💰 ve bildirimde, ikinci toplanış ödülsüz', () => {
  assert.equal(h.p1, 160, JSON.stringify(h)); assert.equal(h.p2, 160, JSON.stringify(h)); assert.ok(h.var, JSON.stringify(h));
  assert.ok(h.toast1.includes('🎁') && h.toast1.includes('+60 💰'), h.toast1);
});
await sina('e) yeni kodda Math.random yok', () => {
  for (const f of ['www/dunya-turu.js', 'www/hikaye.js']) {
    const satirlar = fs.readFileSync(path.join(KOK, f), 'utf8').split('\n').filter((s) => s.includes('TOD1') || s.includes('turHaritaOdulu') || s.includes('turHatiraOdulu') || s.includes('turOdulYazi'));
    assert.ok(satirlar.length > 0, f);
    assert.ok(!satirlar.some((s) => s.includes('Math.random')), f);
  }
});
await sina('f) sayfa hatası yok', () => { assert.deepEqual(hatalar, []); });
await ctx.close();

for (const s of sonuclar) console.log(s);
await b.close();
sunucu.close();
const bas = sonuclar.filter(s => s.startsWith('✗')).length;
console.log(`tod1: ${sonuclar.length - bas}/${sonuclar.length}`);
if (bas) process.exit(1);
