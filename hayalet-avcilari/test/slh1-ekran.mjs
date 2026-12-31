// SLH1: mağaza silah sekmesinin ekran görüntüsü (yeni beş simge + efsaneler). node test/slh1-ekran.mjs <klasör>
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/node22/lib/node_modules/playwright/index.mjs').href);
const CIKTI = process.argv[2];
fs.mkdirSync(CIKTI, { recursive: true });
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webp': 'image/webp', '.glb': 'model/gltf-binary' };
const sunucu = http.createServer((q, r) => {
  const f = path.join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const adres = `http://127.0.0.1:${sunucu.address().port}/index.html`;
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
const hatalar = [];
for (const [dil, en, boy, ad] of [['tr', 390, 844, 'magaza-tr-390'], ['ar', 340, 800, 'magaza-ar-340']]) {
  const p = await b.newPage({ viewport: { width: en, height: boy }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => hatalar.push(e.message));
  await p.addInitScript((d) => { localStorage.setItem('hayaletAvcilariDil', d); localStorage.setItem('hayaletAvcilariHikayeSahnesiz', '1'); }, dil);
  await p.route(/gstatic\.com|googleapis|firebase|googlesyndication|doubleclick/, (r) => r.abort());
  await p.goto(adres, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof startGame === 'function' && typeof openShop === 'function');
  await p.evaluate(() => { localStorage.setItem(VERSION_KEY, APP_VERSION); save.playerName = save.playerName || 'Deniz'; save.para = 99999; save.elmas = 999; openShop(); showShopTab('guns'); });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(CIKTI, `${ad}.png`) });
  // aşağı kaydırıp efsaneler
  await p.evaluate(() => { const c = document.getElementById('shop-content'); if (c) { c.scrollTop = c.scrollHeight; } window.scrollTo(0, document.body.scrollHeight); });
  await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(CIKTI, `${ad}-alt.png`) });
  await p.close();
}
await b.close();
sunucu.close();
console.log(hatalar.length ? `HATA: ${hatalar.join(' | ')}` : 'sayfa hatası yok');
