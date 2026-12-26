// Hayalet Avcıları: VSL1 — menü ve karakter ayrıntısı önizlemesinde takılı envanter silahı elde görünür
// (eskiden önizleme silahı çizime hiç geçirmiyordu; Veryi silah takınca menüde hâlâ çekiçle duruyordu).
// Çalıştırma: node test/onizleme-silah.test.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const PW = process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(PW).href);
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const sonuclar = [];
async function sina(ad, fn) { try { await fn(); sonuclar.push(`✓ ${ad}`); } catch (e) { sonuclar.push(`✗ ${ad}: ${e.message.split('\n')[0]}`); } }

const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const hatalar = [];
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'tr-TR' });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('hayaletAvcilariDil', 'tr'); localStorage.setItem('hayaletAvcilariLastSeenVersion', '9.9.9'); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1');
  });
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(`http://127.0.0.1:${sunucu.address().port}/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof refreshMenu === 'function' && typeof canliOnizleme === 'function', null, { timeout: 30000 });
  // drawCharacter çağrılarının silah değiştirgesini (11.) kaydet
  await p.evaluate(() => {
    const asil = window.drawCharacter; window.__silahlar = [];
    window.drawCharacter = function (...a) { if (a[0] && a[0].canvas && a[0].canvas.classList && a[0].canvas.classList.contains('canli-onizleme')) window.__silahlar.push({ k: a[1], g: a[10] || '' }); return asil.apply(this, a); };
    const gr = document.getElementById('kinkin-greeter'); if (gr) gr.remove(); showScreen('screen-menu'); // karşılama ekranı menüyü örter
    save.unlockedChars.veryi = true; save.selectedChar = 'veryi'; save.ownedGuns = save.ownedGuns || {};
  });
  const bekleCizim = async () => { await p.evaluate(() => { window.__silahlar = []; }); await p.waitForFunction(() => window.__silahlar.some((s) => s.k === 'veryi'), null, { timeout: 8000 }); return p.evaluate(() => window.__silahlar.filter((s) => s.k === 'veryi').map((s) => s.g)); };

  await sina('silah takılı değilken menüde karakterin kendi silahı (boş anahtar)', async () => {
    await p.evaluate(() => { equipGun(''); refreshMenu(); });
    const g = await bekleCizim(); assert.ok(g.every((x) => x === ''), JSON.stringify(g));
  });
  await sina('Veryi baloncuk takınca menü önizlemesi baloncukla çizilir', async () => {
    await p.evaluate(() => { save.ownedGuns.baloncuk = true; equipGun('baloncuk'); refreshMenu(); });
    const g = await bekleCizim(); assert.ok(g.length && g.every((x) => x === 'baloncuk'), JSON.stringify(g));
  });
  await sina('silah menü yenilenmeden değişince önizleme yeni silaha geçer', async () => {
    await p.evaluate(() => { save.ownedGuns.lazer = true; equipGun('lazer'); });
    const g = await bekleCizim(); assert.ok(g.length && g[g.length - 1] === 'lazer', JSON.stringify(g));
  });
  await sina('3D açıkken Veryi teçhizatı silah anahtarıyla kurulur (çekiç değil)', async () => {
    const uc = await p.evaluate(() => !!(window.UcAvci && window.UcAvci.hazir));
    if (!uc) return; // WebGL yoksa kare tablosu yolu: silah ayrı çizilmez
    await p.waitForFunction(() => { const m = window.UcAvci._test && window.UcAvci._test.modelSay && window.UcAvci._test.modelSay('veryi', save.selectedCostume.veryi || 0, 'lazer'); return m && m.parca > 0; }, null, { timeout: 20000 });
  });
  fs.mkdirSync(path.join(process.env.CIKTI || '/tmp', '.'), { recursive: true });
  if (process.env.CIKTI) await p.screenshot({ path: path.join(process.env.CIKTI, 'onizleme-silah.png') });
  await sina('sayfa hatası yok', async () => { assert.deepEqual(hatalar, [], [...new Set(hatalar)].slice(0, 3).join(' | ')); });
} finally {
  await b.close(); sunucu.close();
  for (const s of sonuclar) console.log(s);
  const k = sonuclar.filter((s) => s.startsWith('✗')).length;
  console.log(k ? `KALDI: ${k}` : `TAMAM: ${sonuclar.length} sınama`);
  if (k) process.exitCode = 1;
}
