// Hayalet Avcıları — BDY1 (kullanıcı: "Botun canı düşebilsin. Düşünce bozulsun. Canı düştükçe daha yavaş hareket etsin. Sonra tamir
// etmek için para harcansın."): satın alınmış botun kalıcı dayanıklılığı, yavaşlama, bozulma ve mağazada tamir.
// Çalıştırma: node test/bdy1.test.mjs   (Playwright + Chromium gerekir)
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
let basarisiz = 0;
function sina(ad, fn) {
  try { fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { basarisiz++; sonuclar.push(`✗ ${ad}: ${String(e.message).split('\n')[0]}`); }
}
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const hatalar = [];
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
await p.addInitScript(() => {
  localStorage.setItem('hayaletAvcilariDil', 'tr');
  localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
  localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
});
await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
await p.goto(adres, { waitUntil: 'load' });
await p.waitForFunction(() => typeof startGame === 'function' && typeof botTemasHasar === 'function' && typeof botTamirSatiri === 'function', null, { timeout: 60000 });
const s = await p.evaluate(async () => {
  const o = {};
  try {
    save.bot1 = true; save.extraBot = false; save.botDayan = { b1: 100, b2: 100 }; save.para = 10000;
    if (game.running) endGame(false);
    startGame(); game.ghosts = []; game.spawnTimer = 1e9; game.bossSpawnTimer = 1e9;
    const b = game.bot;
    o.botVar = !!b;
    o.hiz100 = botHizCarpan(b);
    const g = { x: b.x + 5, y: b.y, r: 20 };
    botTemasHasar(g); botTemasHasar(g); // ikinci bekleme süresinde sayılmaz
    o.d1 = save.botDayan.b1;
    for (let i = 0; i < 30; i++) { b._bdyT = 0; botTemasHasar(g); }
    o.d0 = save.botDayan.b1; o.bozuk = botBozukMu(b); o.hiz0 = botHizCarpan(b);
    const x0 = b.x, y0 = b.y; game.player.x += 300;
    for (let i = 0; i < 20; i++) updateBot(0.05, performance.now(), b);
    o.kipirdamadi = b.x === x0 && b.y === y0;
    save.botDayan.b1 = 50; o.hiz50 = botHizCarpan(b);
    save.botDayan.b1 = 0;
    endGame(false); startGame();
    o.bozukGelmedi = !game.bot;
    const satir = botTamirSatiri();
    o.bedel = botTamirBedeli('b1');
    satir.querySelector('button').click();
    o.tamir = save.botDayan.b1; o.para = save.para;
    o.geriGeldi = !!game.bot;
    o.deneme = (() => { save.bot1 = false; return botDayanimEtkin(game.bot || {}); })();
    save.bot1 = true;
  } catch (e) { o.hata = String(e && e.stack || e); }
  finally { if (game.running) endGame(false); }
  return o;
});
sina('a) hayalet değince dayanıklılık düşer, bekleme süresinde iki kez düşmez', () => { assert.equal(s.hata, undefined, s.hata); assert.ok(s.botVar); assert.equal(s.d1, 94); });
sina('b) sıfırda bot bozulur, durur', () => { assert.equal(s.d0, 0); assert.ok(s.bozuk); assert.equal(s.hiz0, 0); assert.ok(s.kipirdamadi); });
sina('c) hasar aldıkça yavaşlar', () => { assert.equal(s.hiz100, 1); assert.ok(s.hiz50 > 0.6 && s.hiz50 < 0.8, String(s.hiz50)); });
sina('d) bozuk bot oyuna gelmez; tamir parayla, sonra geri gelir', () => { assert.ok(s.bozukGelmedi); assert.equal(s.bedel, 3000); assert.equal(s.tamir, 100); assert.equal(s.para, 7000); assert.ok(s.geriGeldi); });
sina('e) satın alınmamış (deneme) bot yıpranmaz', () => assert.equal(s.deneme, false));
sina('f) sayfa hatası yok', () => assert.equal(hatalar.length, 0, hatalar.slice(0, 2).join(' | ')));
await b.close(); sunucu.close();
for (const x of sonuclar) console.log(x);
console.log(basarisiz ? `BDY1: ${sonuclar.length - basarisiz}/${sonuclar.length} — BAŞARISIZ` : `BDY1: ${sonuclar.length}/${sonuclar.length} geçti`);
process.exit(basarisiz ? 1 : 0);
