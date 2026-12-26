import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

// SLS7: Online oyunda öbür oyuncunun görsel atışı artık ses de çalıyor mu? (uzaktakiAtislar içinde audio.fire,
// konum kazancı > 0 ve son öbür-oyuncu sesinden ≥ 90 ms geçtiyse; carp 0.05–0.95 arası). Kaynak kodda
// audio.fire(gunKey, carp) ve _uzakAtisSesSon var mı; yakın/uzak/kısma davranışı doğru mu sınanır.
// Çalıştırma: node test/sls7.test.mjs

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const sonuclar = [];
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); }
}

const tarayici = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await tarayici.newPage({ viewport: { width: 384, height: 711 }, deviceScaleFactor: 2.8125 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof uzaktakiAtislar === 'function' && typeof audio === 'object' && typeof audio.fire === 'function');
  await p.waitForTimeout(1500);

  // a) Kaynak denetimi
  const sesKaynak = fs.readFileSync(path.join(WWW, 'ses-sentez.js'), 'utf8');
  const oyunKaynak = fs.readFileSync(path.join(WWW, 'game.js'), 'utf8');
  sina('a1) ses-sentez.js: audio.fire = function (gunKey, carp)', () => {
    assert.ok(sesKaynak.includes('audio.fire = function (gunKey, carp)'), 'audio.fire imzası bulunamadı');
  });
  sina('a2) game.js: _uzakAtisSesSon tanımlı', () => {
    assert.ok(oyunKaynak.includes('_uzakAtisSesSon'), '_uzakAtisSesSon bulunamadı');
  });
  sina('a3) game.js: uzaktakiAtislar gövdesinde audio.fire( çağrısı', () => {
    const i = oyunKaynak.indexOf('function uzaktakiAtislar');
    assert.ok(i >= 0, 'uzaktakiAtislar bulunamadı');
    const son = oyunKaynak.indexOf('\nfunction ', i + 10);
    const govde = oyunKaynak.slice(i, son < 0 ? undefined : son);
    assert.ok(govde.includes('audio.fire('), 'uzaktakiAtislar gövdesinde audio.fire( yok');
  });

  // Oyunu başlat ve audio.fire'ı sarmala
  await p.evaluate(() => {
    online.mode = null;
    startGame();
    window.__ates = [];
    const asil = audio.fire.bind(audio);
    audio.fire = function (gunKey, carp) {
      if (carp !== undefined) window.__ates.push([gunKey, carp]); // yalnız öbür oyuncu kaynaklı (kendi atışımız carp vermez)
      return asil(gunKey, carp);
    };
  });
  await p.waitForTimeout(3000);

  // b) Yakın öbür oyuncu: atış sesi çalmalı, carp 0.05–0.95 arası
  const yakin = await p.evaluate(async () => {
    // Hayalet yoksa bekle
    const bekle = async (ms) => new Promise((r) => setTimeout(r, ms));
    let deneme = 0;
    while ((!game.ghosts || game.ghosts.length === 0) && deneme < 120) { await bekle(50); deneme++; }
    if (!game.ghosts || game.ghosts.length === 0) return { hata: 'hayalet yok' };
    const g = game.ghosts[0];
    g.x = game.player.x + 80;
    g.y = game.player.y;
    online.remotePlayers = { u1: { charKey: 'kinkin', costumeIdx: 0, x: game.player.x + 60, y: game.player.y, facing: 0, dead: false, sonAtis: 0 } };
    window.__ates.length = 0;
    const bas = performance.now();
    for (let i = 0; i < 60; i++) {
      const simdi = performance.now();
      uzaktakiAtislar(0.016, simdi);
      await bekle(50);
      if (window.__ates.length > 0) break;
    }
    return { ates: window.__ates.slice(), gecen: performance.now() - bas };
  });
  sina('b1) yakın öbür oyuncu atışı ses çaldı', () => {
    assert.ok(!yakin.hata, yakin.hata || '');
    assert.ok(yakin.ates.length >= 1, `hiç ses çağrısı yok (geçen ${yakin.gecen} ms)`);
  });
  sina('b2) carp 0<carp<1 ve 0.05≤carp≤0.95', () => {
    assert.ok(yakin.ates.length >= 1, 'ses çağrısı yok');
    for (const [, carp] of yakin.ates) {
      assert.ok(typeof carp === 'number' && carp > 0 && carp < 1, `carp uçta/geçersiz: ${carp}`);
      assert.ok(carp >= 0.05 && carp <= 0.95, `carp aralık dışı: ${carp}`);
    }
  });

  // c) Uzak öbür oyuncu: konum kazancı 0 → ses yok
  const uzak = await p.evaluate(async () => {
    const bekle = async (ms) => new Promise((r) => setTimeout(r, ms));
    if (!game.ghosts || game.ghosts.length === 0) return { hata: 'hayalet yok' };
    const g = game.ghosts[0];
    const rx = game.player.x + 1500;
    g.x = rx + 40;
    g.y = game.player.y;
    online.remotePlayers = { u2: { charKey: 'kinkin', costumeIdx: 0, x: rx, y: game.player.y, facing: 0, dead: false, sonAtis: 0 } };
    window.__ates.length = 0;
    const bas = performance.now();
    while (performance.now() - bas < 2000) {
      uzaktakiAtislar(0.016, performance.now());
      await bekle(50);
    }
    return { ates: window.__ates.slice() };
  });
  sina('c) uzak öbür oyuncu ses çalmadı (kazanç 0)', () => {
    assert.ok(!uzak.hata, uzak.hata || '');
    assert.equal(uzak.ates.length, 0, `uzaktan ${uzak.ates.length} ses çağrısı geldi`);
  });

  // d) Kısma: 90 ms içinde en çok bir öbür-oyuncu sesi
  const kis = await p.evaluate(async () => {
    const bekle = async (ms) => new Promise((r) => setTimeout(r, ms));
    if (!game.ghosts || game.ghosts.length === 0) return { hata: 'hayalet yok' };
    const g = game.ghosts[0];
    g.x = game.player.x + 80;
    g.y = game.player.y;
    online.remotePlayers = { u3: { charKey: 'kinkin', costumeIdx: 0, x: game.player.x + 60, y: game.player.y, facing: 0, dead: false, sonAtis: 0 } };
    window.__ates.length = 0;
    const simdi = performance.now();
    for (let i = 0; i < 10; i++) {
      online.remotePlayers.u3.sonAtis = 0;
      uzaktakiAtislar(0.016, simdi);
    }
    return { ates: window.__ates.slice() };
  });
  sina('d) 90 ms içinde en çok bir öbür-oyuncu sesi', () => {
    assert.ok(!kis.hata, kis.hata || '');
    assert.ok(kis.ates.length <= 1, `kısma çalışmadı: ${kis.ates.length} ses`);
  });

  // e) Temizle
  await p.evaluate(() => { online.remotePlayers = {}; });
  sina('e) sayfa hatası yok', () => {
    assert.equal(hatalar.length, 0, hatalar.join(' | '));
  });
} finally {
  await tarayici.close();
  sunucu.close();
}
console.log(sonuclar.join('\n'));
const basarisiz = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`\n${sonuclar.length - basarisiz}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
