// Hayalet Avcıları — AGP1: çevrimiçi oyunda sunucu gecikmesi (ping) üst bilgi şeridinde görünür.
// Çalıştırma: node test/agp1.test.mjs   (PLAYWRIGHT_MODULE ve CHROMIUM ortam değişkenleri)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
const KOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WWW = path.join(KOK, 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.glb': 'model/gltf-binary', '.opus': 'audio/ogg' };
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
async function sayfaAc(en, boy) {
  const ctx = await b.newContext({ viewport: { width: en, height: boy }, deviceScaleFactor: 1, hasTouch: true });
  const p = await ctx.newPage();
  const hatalar = [];
  p.on('pageerror', (e) => hatalar.push(e.stack || e.message));
  await p.addInitScript(() => { localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick|workers\.dev|oyundar\.net/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => window.AgSunucu && typeof window.AgSunucu._pingGoster === 'function');
  return { p, ctx, hatalar };
}

await sina('a) kaynak: index.html, style.css, ag-sunucu.js', async () => {
  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(WWW, 'style.css'), 'utf8');
  const js = fs.readFileSync(path.join(WWW, 'ag-sunucu.js'), 'utf8');
  assert.ok(/id="ag-ping"/.test(html), 'id="ag-ping" yok');
  assert.ok(/<div class="ag-ping" id="ag-ping" hidden><\/div>/.test(html), 'hidden ile başlamıyor');
  // en üst satırda: hud-right'ın ilk .hud-sira'sında, duraklat düğmesinden önce
  const sagIdx = html.indexOf('<div class="hud-right">');
  const pingIdx = html.indexOf('id="ag-ping"');
  const durIdx = html.indexOf('class="pause-btn"');
  assert.ok(sagIdx >= 0 && pingIdx > sagIdx && durIdx > pingIdx, '#ag-ping hud-right içinde duraklat düğmesinden önce değil');
  assert.ok(/\.ag-ping\s*\{/.test(css), '.ag-ping yok');
  assert.ok(/\.ag-ping\[hidden\]/.test(css), '.ag-ping[hidden] yok');
  assert.ok(/\.ag-ping\.iyi/.test(css) && /\.ag-ping\.orta/.test(css) && /\.ag-ping\.kotu/.test(css), 'renk sınıfları yok');
  assert.ok(/AGP1/.test(js), 'AGP1 yorumu yok');
  assert.ok(/setInterval\(pingGoster,\s*1000\)/.test(js), 'setInterval(pingGoster, 1000) yok');
  const agp1 = js.slice(js.indexOf('AGP1'));
  assert.ok(!/Math\.random/.test(agp1), 'AGP1 bloğunda Math.random var');
});

await sina('b) _pingSinif sınırları', async () => {
  const { p, ctx } = await sayfaAc(844, 390);
  const r = await p.evaluate(() => {
    const f = window.AgSunucu._pingSinif;
    return [f(0), f(80), f(81), f(160), f(161), f(900)];
  });
  assert.deepEqual(r, ['iyi', 'iyi', 'orta', 'orta', 'kotu', 'kotu']);
  await ctx.close();
});

await sina('c) tek oyunculu: hidden', async () => {
  const { p, ctx } = await sayfaAc(844, 390);
  const hidden = await p.evaluate(() => { window.AgSunucu._pingGoster(); return document.getElementById('ag-ping').hidden; });
  assert.equal(hidden, true);
  await ctx.close();
});

await sina('d) sahte bağlı durum: metin ve sınıf', async () => {
  const { p, ctx } = await sayfaAc(844, 390);
  const r1 = await p.evaluate(() => {
    const AG = window.AgSunucu; AG.durum = 'bagli'; AG.pingOrt = 42.4;
    AG._pingGoster();
    const el = document.getElementById('ag-ping');
    return { hidden: el.hidden, text: el.textContent, cls: el.className };
  });
  assert.equal(r1.hidden, false);
  assert.equal(r1.text, '📶 42 ms');
  assert.ok(r1.cls.split(/\s+/).includes('iyi'));
  const r2 = await p.evaluate(() => {
    const AG = window.AgSunucu; AG.pingOrt = 120; AG._pingGoster();
    const el = document.getElementById('ag-ping');
    return { text: el.textContent, cls: el.className };
  });
  assert.equal(r2.text, '📶 120 ms');
  assert.ok(r2.cls.split(/\s+/).includes('orta'));
  const r3 = await p.evaluate(() => {
    const AG = window.AgSunucu; AG.pingOrt = 250; AG._pingGoster();
    const el = document.getElementById('ag-ping');
    return { text: el.textContent, cls: el.className };
  });
  assert.equal(r3.text, '📶 250 ms');
  assert.ok(r3.cls.split(/\s+/).includes('kotu'));
  await ctx.close();
});

await sina('e) bağlantı düşünce hidden', async () => {
  const { p, ctx } = await sayfaAc(844, 390);
  const hidden = await p.evaluate(() => {
    const AG = window.AgSunucu; AG.durum = 'bagli'; AG.pingOrt = 50; AG._pingGoster();
    AG.durum = 'baglaniyor'; AG._pingGoster();
    return document.getElementById('ag-ping').hidden;
  });
  assert.equal(hidden, true);
  await ctx.close();
});

await sina('f) görünürlük 844x390', async () => {
  const { p, ctx } = await sayfaAc(844, 390);
  const r = await p.evaluate(() => {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById('screen-game').classList.add('active');
    const AG = window.AgSunucu; AG.durum = 'bagli'; AG.pingOrt = 55; AG._pingGoster();
    const b = document.getElementById('ag-ping').getBoundingClientRect();
    return { w: b.width, top: b.top, bottom: b.bottom };
  });
  assert.ok(r.w > 0, 'width > 0 değil');
  assert.ok(r.top < 60, `top < 60 değil (${r.top})`); // en üst satır
  assert.ok(r.bottom <= 390, 'bottom <= 390 değil');
  await ctx.close();
});

await sina('g) sayfa hatası yok', async () => {
  const { ctx, hatalar } = await sayfaAc(844, 390);
  assert.equal(hatalar.length, 0, hatalar.join(' | '));
  await ctx.close();
});

for (const s of sonuclar) console.log(s);
await b.close();
sunucu.close();
const bas = sonuclar.filter(s => s.startsWith('✗')).length;
console.log(`agp1: ${sonuclar.length - bas}/${sonuclar.length}`);
if (bas) process.exit(1);
