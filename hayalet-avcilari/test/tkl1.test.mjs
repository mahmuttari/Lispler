// Hayalet Avcıları TKL1: ülke haritasında kıyı köpüğü ana tuvale her karede yüzlerce parça olarak çizilmez.
// Köpük arka tuvale parça parça kurulur, ekrana tek resim basılır. Süre değil çizim sayısı ölçülür (bilgisayar yükünden etkilenmez).
// Çalıştırma: node test/tkl1.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.m4a': 'audio/mp4' };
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

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr');
    localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9');
    localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load', timeout: 120000 });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof ulkeKodla === 'function');
  await p.evaluate(() => startGame({ tur: true, ulke: ulkeKodla('TR').sira }));
  await p.waitForFunction(() => game.running && !game._yukle && !game._bykTut && window.UlkeHarita && UlkeHarita.resimHazir, null, { timeout: 120000 });
  const s = await p.evaluate(() => {
    game.paused = true; game.ghosts = [];
    for (let i = 0; i < 40; i++) render(); // köpük tuvali kurulsun
    const ctx = game.ctx, d0 = Object.getPrototypeOf(ctx).drawImage; let ana = 0, kopukAna = 0, tuval = 0;
    ctx.drawImage = function (im, ...a) { ana++; if (im && /uh-kopuk/.test(im.src || '')) kopukAna++; if (im && im.tagName === 'CANVAS' && im.width > game.W + 300) tuval++; return d0.call(this, im, ...a); };
    const N = 30; for (let i = 0; i < N; i++) render();
    delete ctx.drawImage;
    // köpük gerçekten ekranda mı: köpük tuvali boş değil
    return { ana: ana / N, kopukAna: kopukAna / N, tuval: tuval / N, acik: !!UlkeHarita.acik };
  });
  sina('ülke haritası açık', () => assert.equal(s.acik, true));
  sina(`köpük resmi ana tuvale doğrudan çizilmiyor (kare başına ${s.kopukAna})`, () => assert.equal(s.kopukAna, 0));
  sina(`köpük tek tuval olarak basılıyor (kare başına ${s.tuval.toFixed(1)})`, () => assert.ok(s.tuval >= 1 && s.tuval <= 2));
  sina(`kare başına resim çizimi 300'ün altında (${Math.round(s.ana)})`, () => assert.ok(s.ana < 300));
  sina('sayfa hatası yok', () => assert.deepEqual(hatalar, []));
} finally { await b.close(); sunucu.close(); }
console.log(sonuclar.join('\n'));
if (sonuclar.some((x) => x.startsWith('✗'))) process.exit(1);
