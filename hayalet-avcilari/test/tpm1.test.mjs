// Hayalet Avcıları TPM1: silah tepmesi (kullanıcı, 4 Aralık 2026: "silahlara gücüne göre tepme ekleyelim"). Atış avcıyı nişanın tersine
// iter; itme silahın gücüyle orantılı (bazuka > saçmalı > karakter atışı > baloncuk), süper atışta artar; duvar geçilmez.
// Çalıştırma: node test/tpm1.test.mjs   (Playwright + Chromium; ağ gerekmez)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [];
const sina = (ad, fn) => { try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } };
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const p = await b.newPage({ viewport: { width: 844, height: 390 } });
const hatalar = []; p.on('pageerror', (e) => hatalar.push(e.message));
await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
await p.waitForFunction(() => typeof startGame === 'function' && typeof tepmeVer === 'function', null, { timeout: 30000 });
await p.evaluate(() => startGame({}));
await p.waitForFunction(() => typeof game !== 'undefined' && !!game && !!game.player, null, { timeout: 20000 });
await p.waitForTimeout(800);
const r = await p.evaluate(() => {
  game.paused = true;
  const P = game.player; let t = performance.now();
  const yer = () => { // duvarsız, susuz bir yer
    for (let y = 200; y < game.worldH - 200; y += 37) for (let x = 200; x < game.worldW - 200; x += 41) {
      let bos = true; for (let d = -60; d <= 60 && bos; d += 10) if (collidesWalls(x + d, y, P.r + 4) || kopruluSuCarpar(x + d, y, P.r + 4)) bos = false;
      if (bos) return { x, y };
    } return null;
  };
  const o = yer();
  const olc = (gun, sup) => {
    P.x = o.x; P.y = o.y; P.tepVx = 0; P.tepVy = 0; game.ghosts = []; game.projectiles = [];
    P.gun = gun; const g = { x: P.x + 150, y: P.y, r: 22, speed: 0, hp: 9999, maxHp: 9999, size: 40 }; game.ghosts.push(g);
    const asil = window.superKarar; window.superKarar = () => sup || null;
    try { fireProjectile(g); } finally { window.superKarar = asil; }
    const x0 = o.x; game.ghosts = [];
    for (let i = 0; i < 60; i++) { t += 1000 / 60; update(1 / 60, t); }
    return Math.round((x0 - P.x) * 10) / 10;
  };
  const sonuc = { yer: o, ates: {} };
  for (const g of ['', 'baloncuk', 'pompali', 'bazuka']) sonuc.ates[g || 'karakter'] = olc(g, null);
  sonuc.ates.superKarakter = olc('', { kademe: 3, carpan: 2, tur: 'zincir', anahtar: P.charKey });
  // duvar: hemen arkasında duvar varken bazuka avcıyı duvarın içine itmez
  // hemen üstünde duvar olan bir nokta: aşağıdaki hayalete ateş edilir, tepme yukarı (duvara) iter
  let d = null;
  for (let y = 300; y < game.worldH - 300 && !d; y += 9) for (let x = 300; x < game.worldW - 300 && !d; x += 23)
    if (!collidesWalls(x, y, P.r) && collidesWalls(x, y - 6, P.r) && !kopruluSuCarpar(x, y, P.r)) d = { x, y };
  if (d) {
    P.x = d.x; P.y = d.y; P.tepVx = 0; P.tepVy = 0; P.gun = 'bazuka';
    const g = { x: P.x, y: P.y + 150, r: 22, speed: 0, hp: 9999, maxHp: 9999, size: 40 }; game.ghosts = [g];
    fireProjectile(g); game.ghosts = [];
    for (let i = 0; i < 60; i++) { t += 1000 / 60; update(1 / 60, t); }
    sonuc.duvar = { d, icinde: collidesWalls(P.x, P.y, P.r), y: P.y };
  }
  return sonuc;
});
sina('boş yer bulundu', () => assert.ok(r.yer, 'yer yok'));
sina(`bazuka en güçlü, saçmalı top ikinci, hafif silah itmez, süper atış iter: ${JSON.stringify(r.ates)}`, () => {
  const a = r.ates;
  assert.ok(a.bazuka >= 10 && a.bazuka <= 20, 'bazuka ' + a.bazuka);
  assert.ok(a.pompali >= 7 && a.pompali < a.bazuka, 'pompali ' + a.pompali);
  // hafif silah fiziksel itmez (dururken sürekli ateş avcıyı kaydırıp hedefi menzilden çıkarmasın); yalnız görsel sıçrama
  assert.ok(Math.abs(a.karakter) < 0.5 && Math.abs(a.baloncuk) < 0.5, 'hafif silah itti ' + a.karakter + ' ' + a.baloncuk);
  assert.ok(a.superKarakter >= 8, 'süper atış ' + a.superKarakter);
});
sina('duvarın önündeyken tepme avcıyı duvara sokmaz', () => { assert.ok(r.duvar, 'duvar dibi bulunamadı'); assert.equal(r.duvar.icinde, false, JSON.stringify(r.duvar)); });
sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
await b.close(); sunucu.close();
for (const s of sonuclar) console.log(s);
const k = sonuclar.filter((s) => s.startsWith('✗')).length;
console.log(`${sonuclar.length - k} ✓ / ${k} ✗`); process.exit(k ? 1 : 0);
